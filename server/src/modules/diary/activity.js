import { civilDayOfWeek, shiftTrainingCivilDate } from '../../generated/training.cjs';
import { mexicoCityDateStr, parseCdmxDateRangeQuery } from '../../logic.js';
import { diaryNutrition } from './meal.js';
import { DiaryError } from './validation.js';

export const mondayOf = date => shiftTrainingCivilDate(date, -((civilDayOfWeek(date) + 6) % 7));
const positive = value => Number.isFinite(value) && value > 0;
export const ageOn = (birthDate, day) => {
    if (!birthDate) return null;
    const birthday = new Date(birthDate).toISOString().slice(0, 10);
    const age = Number(day.slice(0, 4)) - Number(birthday.slice(0, 4)) - Number(day.slice(5) < birthday.slice(5));
    return age >= 0 && age <= 125 ? age : null;
};

// DRI for Energy (2023), for adults 19+; each row is [constant, age, height cm, weight kg].
const equations = {
    male: {
        inactive: [753.07, -10.83, 6.50, 14.10], low: [581.47, -10.83, 8.30, 14.94],
        active: [1004.82, -10.83, 6.52, 15.91], very: [-517.88, -10.83, 15.61, 19.11],
    },
    female: {
        inactive: [584.90, -7.01, 5.72, 11.71], low: [575.77, -7.01, 6.60, 12.14],
        active: [710.25, -7.01, 6.54, 12.34], very: [511.83, -7.01, 9.07, 12.56],
    },
};
export function referenceKcal(age, weight, profile) {
    if (age == null || age < 19 || !positive(weight) || !profile) return null;
    const [base, years, height, mass] = equations[profile.equation][profile.level];
    return Math.round(base + years * age + height * profile.heightCm + mass * weight);
}

const cardioTitles = { caminadora: 'Caminadora', bici: 'Bicicleta', eliptica: 'Elíptica', otro: 'Otro cardio' };
const treadmill = (segment, older) => {
    if (!positive(segment.speed) || segment.incline !== 0) return null;
    // Older adults: comparable moderate pace on level ground, 1719060.
    if (older) return segment.speed >= 4.5 && segment.speed <= 5.2 ? 5.3 : null;
    if (segment.speed > 8.9) return null;
    if (segment.speed >= 8.0) return 8.3;
    if (segment.speed >= 7.2) return 6.8;
    if (segment.speed >= 6.4) return 5.8;
    if (segment.speed >= 5.6) return 4.8;
    if (segment.speed >= 4.8) return 3.8;
    if (segment.speed >= 4.0) return 3.5;
    if (segment.speed >= 3.2) return 3.0;
    if (segment.speed >= 1.9) return 2.8;
    return segment.speed >= 1.6 ? 2.3 : 2.1;
};

export function sessionEnergy(kind, segments, age, weight) {
    if (age == null || age < 19 || !positive(weight) || !segments.length) return null;
    const older = age >= 60;
    const fixed = older ? { strength: 4.3, bici: 5.3, eliptica: 3.0 } : { strength: 3.5, bici: 6.8, eliptica: 5.0 };
    let metMin = 0;
    for (const row of segments) {
        const met = kind === 'caminadora' ? treadmill(row, older) : fixed[kind];
        if (!positive(row.durationMin) || !positive(met)) return null;
        metMin += met * row.durationMin;
    }
    return Math.round(metMin * (older ? 2.7 : 3.5) * weight / 200);
}

function sessionsIn(logs, cardio, contextFor) {
    const sessions = new Map();
    const add = (row, type, title, kind, segments) => {
        const date = mexicoCityDateStr(row.date);
        const { age, weight } = contextFor(date);
        const durationMin = segments.length > 0 && segments.every(segment => positive(segment.durationMin))
            ? segments.reduce((sum, segment) => sum + segment.durationMin, 0) : null;
        sessions.set(type + ':' + row.id, { id: row.id, date, type, title, durationMin, kcal: sessionEnergy(kind, segments, age, weight) });
    };
    for (const row of logs) add(row, 'strength', row.exerciseNameSnapshot, 'strength', [row]);
    for (const row of cardio) add(row, 'cardio', cardioTitles[row.activity] ?? 'Cardio', row.activity, row.segments);
    return [...sessions.values()];
}

async function readActivityRange(db, userId, from, to) {
    const date = parseCdmxDateRangeQuery(from, to);
    const dated = { userId, date };
    const byDate = [{ date: 'desc' }, { id: 'desc' }];
    const [user, weightBefore, weights, logs, cardio] = await Promise.all([
        db.user.findUnique({ where: { id: userId }, select: { birthDate: true } }),
        db.bodyLog.findFirst({ where: { userId, date: { lt: date.gte }, weight: { gt: 0 } },
            select: { weight: true, date: true }, orderBy: byDate }),
        db.bodyLog.findMany({ where: { ...dated, weight: { gt: 0 } }, select: { date: true, weight: true }, orderBy: byDate }),
        db.workoutLog.findMany({ where: dated, select: { id: true, date: true, durationMin: true, exerciseNameSnapshot: true }, orderBy: byDate }),
        db.cardioSession.findMany({ where: dated, select: { id: true, date: true, activity: true, segments: {
            select: { durationMin: true, incline: true, speed: true }, orderBy: [{ order: 'asc' }, { id: 'asc' }],
        } }, orderBy: byDate }),
    ]);
    const weightDays = new Map();
    for (const row of weights) {
        const key = mexicoCityDateStr(row.date);
        if (!weightDays.has(key)) weightDays.set(key, row.weight);
    }
    const contextFor = day => ({ age: ageOn(user?.birthDate, day), weight: [...weightDays].find(([key]) => key <= day)?.[1] ?? weightBefore?.weight });
    return { contextFor, weightDays, sessions: sessionsIn(logs, cardio, contextFor) };
}

export async function diaryActivity(db, userId, date, profile) {
    const { contextFor, sessions } = await readActivityRange(db, userId, date, date);
    const { age, weight } = contextFor(date);
    return {
        informationOnly: age != null && age < 19,
        ageKnown: age != null,
        referenceKcal: referenceKcal(age, weight, profile),
        sessions,
    };
}

export async function diaryTrends(db, userId, date) {
    const from = mondayOf(date);
    const to = shiftTrainingCivilDate(from, 6);
    const [activity, days] = await Promise.all([
        readActivityRange(db, userId, from, to),
        db.diaryDay.findMany({ where: { userId, date: { gte: from, lte: to } }, select: {
            date: true, steps: true, entries: { select: { grams: true, baseGrams: true, kcal: true, protein: true, carbs: true, fat: true } },
        } }),
    ]);
    const dayRows = new Map(days.map(row => [row.date, row]));
    return { from, to, days: Array.from({ length: 7 }, (_, index) => {
        const day = shiftTrainingCivilDate(from, index);
        const row = dayRows.get(day);
        const sessions = activity.sessions.filter(session => session.date === day);
        const steps = row?.steps ?? null;
        return {
            date: day,
            intake: row?.entries.length ? diaryNutrition(row.entries) : null,
            sessions: sessions.length || steps != null ? sessions.length : null,
            minutes: sessions.length && sessions.every(session => session.durationMin != null)
                ? sessions.reduce((sum, session) => sum + session.durationMin, 0) : null,
            steps,
            weight: activity.weightDays.get(day) ?? null,
        };
    }) };
}

export async function updateDuration(db, userId, date, type, id, body) {
    const { durationMin } = body ?? {};
    if (!['strength', 'cardio'].includes(type) || !/^[\w-]{1,160}$/.test(id) ||
        (!(type === 'strength' && durationMin === null) && (!Number.isFinite(durationMin) || durationMin < .1 || durationMin > 1440))) {
        throw new DiaryError('Revisa la duración de la sesión.');
    }
    const where = { id, userId, date: parseCdmxDateRangeQuery(date, date) };
    if (type === 'strength') {
        const result = await db.workoutLog.updateMany({ where, data: { durationMin } });
        if (result.count !== 1) throw new DiaryError('Sesión no encontrada.', 404);
        return;
    }
    const session = await db.cardioSession.findFirst({ where, include: { segments: true } });
    if (!session) throw new DiaryError('Sesión no encontrada.', 404);
    if (!session.segments.length) {
        await db.cardioSession.update({ where: { id }, data: { segments: { create: { durationMin } } } });
        return;
    }
    const complete = session.segments.every(segment => positive(segment.durationMin));
    const total = session.segments.reduce((sum, segment) => sum + segment.durationMin, 0);
    await db.cardioSession.update({ where: { id }, data: {
        segments: { update: session.segments.map(segment => ({ where: { id: segment.id },
            data: { durationMin: durationMin * (complete ? segment.durationMin / total : 1 / session.segments.length) } })) },
    } });
}
