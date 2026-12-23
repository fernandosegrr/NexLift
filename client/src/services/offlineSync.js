// Delivery of work saved on this device. POST /workouts/sync is idempotent on
// the queued item's id and keeps its original time, so repeating a request after
// a lost response, a crash or a second tab cannot write twice. Conflicts are
// decided by the server from content; the device never overwrites on its own.
import { mexicoCityDateStr } from '../utils/dates.js';
import { getQueue, getSessionIdentity, enqueueWrite, updateQueueItem, adoptLegacyItem } from './offlineQueue.js';

const OPERATIONS = ['logWorkout', 'updateWorkoutSession', 'logRestDay'];
let running = false;
let retryTimer;
const inFlight = new Set();
const reasons = {
    unknown_owner: 'Guardado por una versión anterior, sin cuenta asociada. Envíalo solo si estos datos son tuyos.',
    manual: 'Se envió con la versión anterior y no hubo respuesta. Al tocar "Enviar", si ya está en el servidor no se duplica.',
    waiting: 'Espera a que se resuelva el envío anterior del mismo ejercicio.',
    offline: 'Sin conexión: se enviará automáticamente.',
    server_outdated: 'El servidor todavía no admite este envío; se reintentará.',
    auth: 'Sincronización pausada: inicia sesión con la cuenta propietaria.',
    session_changed: 'La sesión cambió durante el envío. Los datos permanecen vinculados a su propietario.',
    invalid_receipt: 'La respuesta no confirma los datos enviados. Se conserva la operación para revisión.',
    validation: 'El servidor rechazó los datos. Se conservan para revisión.',
    conflict: 'El servidor ya tiene otra versión de esta sesión. Revisa antes de enviar.',
    target_missing: 'El ejercicio o la sesión ya no existe en el servidor. Exporta los datos antes de descartar.',
    unsupported: 'La operación no se reconoce. Los datos se conservan para revisión.'
};

const dependencyId = item => item.dependsOn ?? item.remote?.localOperationId ?? null;
const byId = () => new Map(getQueue({ includeSynced: true }).map(item => [item.id, item]));
function waitsFor(item, items) {
    const previous = items.get(dependencyId(item));
    return !!previous && previous.status !== 'synced';
}

// What the app never put on the wire cannot exist on the server. What the
// previous version did send might, and may have been deleted since: ask first.
export function canSendAutomatically(item) {
    if (item.legacy || item.status === 'synced' || !OPERATIONS.includes(item.op)) return false;
    if (item.approved) return true;
    if (item.protocol === 2) return !['blocked', 'conflict'].includes(item.status);
    return !item.mutationDispatched && !['validation', 'unknown_owner', 'unsupported'].includes(item.reason);
}
export function needsDecision(item) {
    return !!item.legacy || (item.status !== 'synced' && !canSendAutomatically(item));
}
export function isWaiting(item) {
    return !item.legacy && !!dependencyId(item) && waitsFor(item, byId());
}
export function syncReason(item) {
    if (item.status !== 'synced' && !item.legacy) {
        if (dependencyId(item) && waitsFor(item, byId())) return reasons.waiting;
        if (item.protocol !== 2 && item.mutationDispatched && !item.approved) return reasons.manual;
        if (canSendAutomatically(item) && ['pending', 'blocked', 'conflict'].includes(item.status)) return 'Pendiente de sincronizar';
    }
    return reasons[item.reason] || item.lastError || 'Pendiente de sincronizar';
}

function sameSession(identity) {
    const current = getSessionIdentity();
    return current?.ownerId === identity?.ownerId && current?.token === identity?.token;
}
function problem(reason, status = 'blocked', extra = {}) {
    return Object.assign(new Error(reasons[reason] || reason), { reason, syncStatus: status, ...extra });
}
export function equivalentSets(local, remote) {
    if (!Array.isArray(local) || !Array.isArray(remote) || local.length !== remote.length) return false;
    const fields = ['weight', 'reps', 'rpe', 'weightRight', 'repsRight', 'completed'];
    if ([...local, ...remote].some(set => !set || typeof set !== 'object')) return false;
    const ordered = [...remote].sort((a, b) => (a.setNumber ?? 0) - (b.setNumber ?? 0));
    return local.every((set, i) => fields.every(field => {
        const expected = field === 'completed' ? (set[field] ?? true) : (set[field] ?? null);
        const actual = field === 'completed' ? ordered[i][field] : (ordered[i][field] ?? null);
        return actual === expected;
    }));
}

async function request(url, identity, options = {}) {
    if (!sameSession(identity)) throw problem('session_changed', 'paused');
    let res;
    try {
        res = await fetch(url, {
            ...options, cache: 'no-store',
            signal: AbortSignal.timeout(15000),
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${identity.token}` }
        });
    } catch (cause) {
        throw Object.assign(new Error('Error temporal de red; los datos se conservan.'), { isNetworkError: true, cause });
    }
    if (!sameSession(identity)) throw problem('session_changed', 'paused');
    let body;
    try { body = await res.json(); } catch { body = undefined; }
    if (!sameSession(identity)) throw problem('session_changed', 'paused');
    if (!res.ok) {
        throw Object.assign(new Error(`HTTP ${res.status}: se conserva la operación.`), {
            status: res.status, retryAfter: res.headers.get('Retry-After'), remote: body
        });
    }
    return { body, status: res.status };
}

function classify(item, error) {
    const attempts = (item.attempts || 0) + 1;
    const base = { attempts, lastError: error.message, nextRetryAt: null };
    if (error.remote !== undefined) base.remote = error.remote;
    if (error.syncStatus) return { ...base, status: error.syncStatus, reason: error.reason };
    if (error.status === 401) return { ...base, status: 'paused', reason: 'auth' };
    const code = error.remote?.code;
    // The server rolled back because the account was busy: repeat later.
    const busy = error.status === 409 && ['WORKOUT_CONFLICT', 'WORKOUT_OUTCOME_UNKNOWN'].includes(code);
    if (error.status === 409 && !busy) return { ...base, status: 'conflict', reason: 'conflict' };
    // A plain 404 means this server has no sync route (rollback or mid-deploy).
    const outdated = error.status === 404 && code !== 'SYNC_TARGET_MISSING';
    const transient = busy || outdated || error.isNetworkError
        || error.status === 408 || error.status === 429 || error.status >= 500;
    if (!transient) return { ...base, status: 'blocked', reason: error.status === 404 ? 'target_missing' : 'validation' };
    // No attempt limit: a session must still arrive after a long outage.
    let retryAt = Date.now() + Math.min(300000, 5000 * 2 ** Math.min(attempts - 1, 6));
    if (error.retryAfter) {
        const seconds = Number(error.retryAfter);
        const deadline = Number.isFinite(seconds) ? Date.now() + Math.max(0, seconds) * 1000 : Date.parse(error.retryAfter);
        if (Number.isFinite(deadline)) retryAt = Math.max(retryAt, deadline);
    }
    const reason = outdated ? 'server_outdated' : error.isNetworkError ? 'offline' : null;
    return { ...base, status: 'temporary_error', reason, nextRetryAt: retryAt };
}

function syncRequest(item, items, force) {
    const base = { operationId: item.id, performedAt: new Date(item.timestamp).toISOString(),
        ...(force || item.force ? { force: true } : {}) };
    const { payload } = item;
    if (item.op === 'logRestDay') return { ...base, kind: 'rest', note: payload.note };
    // A second save made before the first one arrived edits what it created.
    const previous = items.get(dependencyId(item));
    const created = previous?.status === 'synced' ? previous.receipt?.workoutLog?.id : null;
    if (created) return { ...base, kind: 'update', logId: created, sets: payload.sets, baseSets: previous.payload.sets };
    if (item.op === 'logWorkout') {
        return { ...base, kind: 'create', exerciseId: payload.exerciseId, sets: payload.sets, notes: payload.notes };
    }
    return { ...base, kind: 'update', logId: payload.logId, sets: payload.sets, baseSets: payload.baseSets };
}

function assertReceipt(item, sent, body, status) {
    const rest = sent.kind === 'rest';
    const log = rest ? body?.restLog : body?.workoutLog;
    const date = new Date(log?.date);
    const created = body?.status === 'applied' && sent.kind !== 'update';
    let valid = body?.operationId === item.id && ['applied', 'replayed', 'deduplicated'].includes(body.status)
        && status === (created ? 201 : 200)
        && typeof log?.id === 'string' && log.id.length > 0
        && typeof log.date === 'string' && Number.isFinite(date.getTime());
    if (rest) valid &&= log.userId === item.ownerId;
    else if (valid) {
        // A replayed create may have been edited on the server since.
        if (body.status !== 'replayed') valid = equivalentSets(sent.sets, log.sets);
        valid &&= sent.kind === 'update' ? log.id === sent.logId : log.exerciseId === sent.exerciseId;
    }
    // The original day must be kept. The server only pulls a fast phone clock back.
    const skew = Date.parse(sent.performedAt) - date.getTime();
    if (valid && created) valid = mexicoCityDateStr(date) === item.originalDay || (skew >= 0 && skew < 6 * 60 * 60 * 1000);
    if (!valid) throw problem('invalid_receipt', 'blocked', { remote: body });
}

// The journal must say "sent" before the first network byte leaves.
async function deliver(apiUrl, queued, identity, { force = false } = {}) {
    const items = byId();
    const item = updateQueueItem(queued.id, { status: 'syncing', mutationDispatched: true, protocol: 2,
        approved: false, dependsOn: dependencyId(queued) });
    const sent = syncRequest(item, items, force);
    const { body, status } = await request(`${apiUrl}/workouts/sync`, identity, { method: 'POST', body: JSON.stringify(sent) });
    assertReceipt(item, sent, body, status);
    updateQueueItem(item.id, { status: 'synced', receipt: body, confirmedAt: Date.now(), reason: null, force: false, nextRetryAt: null });
    return body;
}

function sameTarget(item, op, payload) {
    const today = mexicoCityDateStr();
    if (op === 'logRestDay') return item.op === op && item.originalDay === today;
    if (op === 'logWorkout') return item.op === op && item.payload?.exerciseId === payload.exerciseId && item.originalDay === today;
    return item.id === payload.logId || (item.op === op && item.payload?.logId === payload.logId);
}

// A foreground save: stored first, then sent once. Anything that goes wrong
// leaves it queued and replayQueue delivers it.
export async function submitWorkoutWrite(apiUrl, op, payload, context = {}) {
    const identity = getSessionIdentity();
    if (!identity) throw problem('auth', 'paused');
    if (context.ownerId && context.ownerId !== identity.ownerId) throw problem('session_changed', 'paused');
    const earlier = getQueue()
        .filter(item => !item.legacy && item.ownerId === identity.ownerId && sameTarget(item, op, payload)).at(-1);
    let item = enqueueWrite(op, payload, { ownerId: identity.ownerId, timestamp: Date.now(), dependsOn: earlier?.id });
    const queuedResult = () => {
        const current = getQueue({ includeSynced: true }).find(candidate => candidate.id === item.id) || item;
        if (current.status === 'synced') return { ...current.receipt, syncStatus: 'synced', operationId: item.id };
        return { queued: true, syncStatus: current.status, operationId: item.id,
            ...(current.status === 'pending' && !earlier ? {} : { reason: syncReason(current) }) };
    };
    if (globalThis.navigator?.onLine === false) return queuedResult();
    if (earlier) { // keep the order: the earlier save goes first
        await replayQueue(apiUrl);
        return queuedResult();
    }
    inFlight.add(item.id);
    const send = async () => {
        try {
            // Another tab may have delivered it while this one waited for the lock.
            const current = getQueue().find(candidate => candidate.id === item.id);
            if (!current || current.status !== 'pending') return queuedResult();
            // Saving while looking at the session replaces it, as it always has.
            const body = await deliver(apiUrl, current, identity, { force: op === 'updateWorkoutSession' });
            return { ...body, syncStatus: 'synced', operationId: item.id };
        } catch (error) {
            if (error.isStorageError) throw error;
            const current = getQueue().find(candidate => candidate.id === item.id) || item;
            item = updateQueueItem(item.id, classify(current, error));
            scheduleRetry(apiUrl);
            return { queued: true, syncStatus: item.status, operationId: item.id, reason: syncReason(item) };
        } finally { inFlight.delete(item.id); }
    };
    if (globalThis.navigator?.locks) return navigator.locks.request('nexlift-offline-replay', {}, send);
    return send();
}

function scheduleRetry(apiUrl) {
    clearTimeout(retryTimer);
    const ownerId = getSessionIdentity()?.ownerId;
    const items = byId();
    const mine = getQueue().filter(item => !item.legacy && item.ownerId === ownerId);
    if (mine.some(item => item.status === 'paused')) return; // waits for a new session
    const times = mine.filter(item => item.status === 'temporary_error' && item.nextRetryAt
        && canSendAutomatically(item) && !waitsFor(item, items)).map(item => item.nextRetryAt);
    if (times.length) {
        retryTimer = setTimeout(() => { void replayQueue(apiUrl).catch(() => {}); },
            Math.min(2147483647, Math.max(1000, Math.min(...times) - Date.now())));
    }
}

export async function replayQueue(apiUrl, { onItemFailed, resumeAuth = false } = {}) {
    if (running || !getSessionIdentity() || globalThis.navigator?.onLine === false) return;
    running = true;
    try {
        const run = async () => {
            const identity = getSessionIdentity();
            if (!identity) return;
            for (const { id } of getQueue()) {
                if (!sameSession(identity)) break;
                const items = byId(); // an earlier delivery may have released this one
                const item = items.get(id);
                if (!item || item.legacy || item.ownerId !== identity.ownerId) continue;
                if (inFlight.has(item.id) || !canSendAutomatically(item) || waitsFor(item, items)) continue;
                if (item.status === 'paused' && !resumeAuth) break;
                if (item.nextRetryAt > Date.now()) continue;
                try {
                    await deliver(apiUrl, item, identity);
                    globalThis.window?.dispatchEvent?.(new Event('nexlift-remote-commit'));
                } catch (error) {
                    if (error.isStorageError) throw error;
                    const current = getQueue().find(candidate => candidate.id === id) || item;
                    const failed = updateQueueItem(id, classify(current, error));
                    try { onItemFailed?.(failed, error); } catch { /* callback cannot lose data */ }
                    // Without network or session the rest would fail the same way;
                    // a rejected or conflicting session must not hold the others.
                    if (error.isNetworkError || failed.status === 'paused') break;
                }
            }
        };
        // Shared with foreground saves so one tab sends at a time.
        if (globalThis.navigator?.locks) {
            await navigator.locks.request('nexlift-offline-replay', { ifAvailable: true }, lock => lock ? run() : undefined);
        } else await run();
    } finally { running = false; scheduleRetry(apiUrl); }
}

// What the person already saved and is still on its way, so the form shows it
// instead of an empty one that would later replace it.
export function pendingSave({ exerciseId, logId = null }) {
    const ownerId = getSessionIdentity()?.ownerId;
    const today = mexicoCityDateStr();
    let queue;
    try { queue = getQueue(); } catch { return null; } // unreadable storage is reported elsewhere
    const item = queue.filter(candidate => !candidate.legacy && candidate.ownerId === ownerId
        && canSendAutomatically(candidate)
        && (candidate.op === 'logWorkout' ? candidate.payload?.exerciseId === exerciseId && candidate.originalDay === today
            : candidate.op === 'updateWorkoutSession' && !!logId && candidate.payload?.logId === logId)).at(-1);
    return item ? { date: new Date(item.timestamp).toISOString(), sets: item.payload.sets } : null;
}

// The person asked for this one: ambiguous, rejected, conflicting or ownerless.
export async function sendQueuedItem(apiUrl, id, { force = false } = {}) {
    const identity = getSessionIdentity();
    if (!identity) throw problem('auth', 'paused');
    let item = getQueue().find(candidate => candidate.id === id);
    if (item?.legacy) item = OPERATIONS.includes(item.op) ? adoptLegacyItem(id, identity.ownerId) : null;
    if (!item || item.ownerId !== identity.ownerId) return false;
    updateQueueItem(item.id, { status: 'pending', reason: null, approved: true, force, nextRetryAt: null });
    await replayQueue(apiUrl, { resumeAuth: true });
    return true;
}

// The person deleted this session: queued writes for it must not bring it back.
export function dropQueuedForSession(logId) {
    const ownerId = getSessionIdentity()?.ownerId;
    const targets = new Set([logId]);
    for (const item of getQueue({ includeSynced: true })) {
        if (item.legacy || item.ownerId !== ownerId) continue;
        const related = targets.has(item.id) || targets.has(item.payload?.logId) || targets.has(dependencyId(item))
            || item.receipt?.workoutLog?.id === logId;
        if (!related) continue;
        targets.add(item.id);
        if (item.status !== 'synced') updateQueueItem(item.id, { status: 'synced', reason: 'deleted' });
    }
}
