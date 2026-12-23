// Exactly-once delivery of work saved without signal. The client's operationId
// is the primary key of whatever it creates, so a repeated request finds its own
// row instead of writing a second one. Edits are compared by content. No schema
// change: rows created here are ordinary WorkoutLog / RestLog rows.
import { sanitizeSets, sanitizeWorkoutLogBody, mexicoCityDayBounds } from '../logic.js';
import { recalcPRForExercise } from './personalRecords.js';
import { withWorkoutTransaction, lockOwnedExercise, lockOwnedWorkout, WorkoutRequestError } from './workoutTransaction.js';

const OPERATION_ID = /^[A-Za-z0-9._-]{8,64}$/;
const OLDEST = Date.parse('2020-01-01T00:00:00Z');
// The previous endpoint stamped its own arrival time. An identical session this
// close to the original save is that same save, even across CDMX midnight.
const TWIN_WINDOW_MS = 6 * 60 * 60 * 1000;
const include = { sets: { orderBy: { setNumber: 'asc' } }, exercise: true };
const setData = (set, index) => ({
    setNumber: index + 1, weight: set.weight, reps: set.reps, rpe: set.rpe,
    weightRight: set.weightRight ?? null, repsRight: set.repsRight ?? null, completed: set.completed
});

const invalid = message => new WorkoutRequestError(400, message, 'SYNC_INVALID', 'not_committed');
function refused(status, message, code, details) {
    return Object.assign(new WorkoutRequestError(status, message, code, 'not_committed'), { details });
}
const idInUse = () => refused(409, 'Operation identifier already in use.', 'SYNC_ID_IN_USE');

export function sameStoredSets(expected, stored) {
    const fields = ['weight', 'reps', 'rpe', 'weightRight', 'repsRight'];
    return expected.length === stored.length && expected.every((set, i) =>
        !!set && fields.every(field => (set[field] ?? null) === (stored[i][field] ?? null))
        && (set.completed !== false) === (stored[i].completed !== false));
}

export function parseSyncRequest(body, now = new Date()) {
    if (!body || typeof body !== 'object') throw invalid('Body inválido');
    const { operationId, kind } = body;
    if (typeof operationId !== 'string' || !OPERATION_ID.test(operationId)) throw invalid('operationId inválido');
    if (!['create', 'update', 'rest'].includes(kind)) throw invalid('kind inválido');
    const at = typeof body.performedAt === 'string' ? Date.parse(body.performedAt) : NaN;
    if (!Number.isFinite(at) || at < OLDEST) throw invalid('performedAt inválido');
    // A phone with a fast clock must not create sessions in the future.
    const base = { operationId, kind, performedAt: new Date(Math.min(at, now.getTime())), force: body.force === true };
    if (kind === 'rest') return { ...base, note: body.note ? String(body.note).slice(0, 2000) : 'Día de descanso' };
    if (kind === 'create') {
        const parsed = sanitizeWorkoutLogBody(body);
        if (parsed.error) throw invalid(parsed.error);
        return { ...base, ...parsed.clean };
    }
    if (typeof body.logId !== 'string' || !body.logId || body.logId.length > 64) throw invalid('Required: logId');
    const parsed = sanitizeSets(body.sets);
    if (parsed.error) throw invalid(parsed.error);
    // What the device saw before editing. Only compared, never written.
    const baseSets = Array.isArray(body.baseSets) && body.baseSets.length <= 50 ? body.baseSets : null;
    return { ...base, logId: body.logId, sets: parsed.sets, baseSets };
}

const found = async (operation, message) => {
    try { return await operation(); }
    catch (error) {
        if (error instanceof WorkoutRequestError && error.status === 404) throw refused(404, message, 'SYNC_TARGET_MISSING');
        throw error;
    }
};

async function applyRest(tx, userId, input) {
    const own = await tx.restLog.findUnique({ where: { id: input.operationId } });
    if (own) {
        if (own.userId !== userId) throw idInUse();
        return { status: 200, state: 'replayed', restLog: own };
    }
    const { start, end } = mexicoCityDayBounds(input.performedAt);
    const sameDay = await tx.restLog.findFirst({ where: { userId, date: { gte: start, lt: end } }, orderBy: { date: 'asc' } });
    if (sameDay) return { status: 200, state: 'deduplicated', restLog: sameDay };
    const restLog = await tx.restLog.create({ data: { id: input.operationId, userId, date: input.performedAt, note: input.note } });
    return { status: 201, state: 'applied', restLog };
}

async function applyCreate(tx, userId, input) {
    const own = await tx.workoutLog.findUnique({ where: { id: input.operationId }, include });
    if (own) {
        if (own.userId !== userId) throw idInUse();
        return { status: 200, state: 'replayed', workoutLog: own };
    }
    const exercise = await found(() => lockOwnedExercise(tx, input.exerciseId, userId), 'Exercise not found or unauthorized');
    const at = input.performedAt.getTime();
    const { start, end } = mexicoCityDayBounds(input.performedAt);
    const nearby = await tx.workoutLog.findMany({ where: { exerciseId: input.exerciseId, date: {
        gte: new Date(Math.min(start.getTime(), at - TWIN_WINDOW_MS)), lt: new Date(Math.max(end.getTime(), at + TWIN_WINDOW_MS))
    } }, include, orderBy: [{ date: 'asc' }, { id: 'asc' }] });
    const twin = nearby.find(log => sameStoredSets(input.sets, log.sets));
    if (twin) return { status: 200, state: 'deduplicated', workoutLog: twin };
    const other = nearby.find(log => log.date >= start && log.date < end);
    if (other && !input.force) {
        throw refused(409, 'There is a different session for this exercise on that day.', 'SYNC_CONFLICT', { workoutLog: other });
    }
    const workoutLog = await tx.workoutLog.create({ data: {
        id: input.operationId, exerciseId: input.exerciseId, date: input.performedAt, notes: input.notes,
        sets: { create: input.sets.map(setData) }
    }, include });
    await recalcPRForExercise(tx, exercise.name, userId);
    return { status: 201, state: 'applied', workoutLog };
}

async function applyUpdate(tx, userId, input, guardSession) {
    const log = await found(() => lockOwnedWorkout(tx, input.logId, userId), 'Workout log not found or unauthorized');
    const current = await tx.workoutLog.findUnique({ where: { id: log.id }, include });
    if (sameStoredSets(input.sets, current.sets)) return { status: 200, state: 'replayed', workoutLog: current };
    if (!input.force && !(input.baseSets && sameStoredSets(input.baseSets, current.sets))) {
        throw refused(409, 'The session changed after it was edited on this device.', 'SYNC_CONFLICT', { workoutLog: current });
    }
    await guardSession(tx, log, userId);
    await tx.setLog.deleteMany({ where: { workoutLogId: log.id } });
    await tx.setLog.createMany({ data: input.sets.map((set, i) => ({ ...setData(set, i), workoutLogId: log.id })) });
    await recalcPRForExercise(tx, log.exercise.name, userId);
    return { status: 200, state: 'applied', workoutLog: await tx.workoutLog.findUnique({ where: { id: log.id }, include }) };
}

export async function runWorkoutSync(prisma, userId, input, { guardSession }) {
    const deliver = () => withWorkoutTransaction(prisma, userId, tx => input.kind === 'rest' ? applyRest(tx, userId, input)
        : input.kind === 'create' ? applyCreate(tx, userId, input) : applyUpdate(tx, userId, input, guardSession),
    { maxAttempts: 6 });
    try { return await deliver(); }
    catch (error) {
        // A concurrent delivery of this operation committed first and this one
        // was rolled back; a fresh snapshot now finds that row.
        if (error?.code !== 'P2002') throw error;
        return deliver();
    }
}
