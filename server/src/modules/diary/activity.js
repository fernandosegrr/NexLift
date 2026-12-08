import { civilDayOfWeek, shiftTrainingCivilDate } from '../../generated/training.cjs';
import { mexicoCityDateStr, parseCdmxDateRangeQuery } from '../../logic.js';
import { diaryNutrition } from './meal.js';
import { DiaryError } from './validation.js';
import {
    computeAdaptiveTdee,
    computeDailyEnergyEstimate,
    computeMacros,
    driReferenceKcal,
    estimateStepsMetrics,
    estimateWalkActivity,
    estimateWorkoutBurn,
} from './energyEngine.js';

export const mondayOf = date => shiftTrainingCivilDate(date, -((civilDayOfWeek(date) + 6) % 7));
const positive = value => Number.isFinite(value) && value > 0;
const round1 = value => Math.round(value * 10) / 10;
const round2 = value => Math.round(value * 100) / 100;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const cdmxNoonUtc = date => new Date(`${date}T18:00:00.000Z`);

export const ageOn = (birthDate, day) => {
    if (!birthDate) return null;
    const birthday = new Date(birthDate).toISOString().slice(0, 10);
    const age = Number(day.slice(0, 4)) - Number(birthday.slice(0, 4)) - Number(day.slice(5) < birthday.slice(5));
    return age >= 0 && age <= 125 ? age : null;
};

export function referenceKcal(age, weight, profile) {
    return driReferenceKcal(age, weight, profile);
}

const STRENGTH_BURN_ACTIVITY = 'strength_burn';
const WALK_ACTIVITY = 'caminata';
const cardioTitles = {
    caminadora: 'Caminadora',
    caminata: 'Caminata',
    bici: 'Bicicleta',
    eliptica: 'Elíptica',
    otro: 'Otro cardio',
};

const treadmill = (segment, older) => {
    if (!positive(segment.speed) || typeof segment.incline !== 'number' || !Number.isFinite(segment.incline) || segment.incline < 0) return null;
    if (segment.incline !== 0) return null; // inclinaciones > 0 usan ACSM en sessionEnergy
    // Older adults: comparable moderate pace on level ground, 1719060.
    if (older) return segment.speed >= 4.5 && segment.speed <= 5.2 ? 5.3 : null;
    if (segment.speed > 8.9) return null; // velocidades > 8.9 km/h usan ACSM en sessionEnergy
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
    if (age == null || age < 14 || !positive(weight) || !segments.length) return null;
    if (kind === WALK_ACTIVITY) {
        let total = 0;
        for (const row of segments) {
            if (!positive(row.durationMin) || !positive(row.speed)) return null;
            const distanceKm = (row.speed * row.durationMin) / 60;
            total += estimateWalkActivity({
                distanceKm,
                durationMin: row.durationMin,
                inclinePct: row.incline ?? 0,
                weightKg: weight,
            }).calories;
        }
        return Math.round(total);
    }
    const older = age >= 60;
    const fixed = older ? { strength: 4.3, bici: 5.3, eliptica: 3.0 } : { strength: 3.5, bici: 6.8, eliptica: 5.0 };
    let metMin = 0;
    let extraAcsmKcal = 0;
    for (const row of segments) {
        if (!positive(row.durationMin)) return null;
        if (kind === 'caminadora' && positive(row.speed) && typeof row.incline === 'number' && Number.isFinite(row.incline) && (row.incline > 0 || row.speed > 8.9)) {
            const distanceKm = (row.speed * row.durationMin) / 60;
            extraAcsmKcal += estimateWalkActivity({
                distanceKm,
                durationMin: row.durationMin,
                inclinePct: clamp(row.incline, 0, 30),
                weightKg: weight,
            }).calories;
            continue;
        }
        const met = kind === 'caminadora' ? treadmill(row, older) : fixed[kind];
        if (!positive(met)) return null;
        metMin += met * row.durationMin;
    }
    return Math.round(metMin * (older ? 2.7 : 3.5) * weight / 200 + extraAcsmKcal);
}

function parseJsonNote(note) {
    if (typeof note !== 'string' || !note.trim().startsWith('{')) return null;
    try {
        const parsed = JSON.parse(note);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch {
        return null;
    }
}

function extractWalkMeta(row, weightKg, profile) {
    const first = row.segments?.[0];
    const parsed = parseJsonNote(first?.note);
    const durationMin = row.segments?.reduce((sum, s) => sum + (positive(s.durationMin) ? s.durationMin : 0), 0) || null;
    const speedKmh = positive(first?.speed) ? round2(first.speed) : null;
    const distanceKm = positive(parsed?.distanceKm)
        ? round2(parsed.distanceKm)
        : (durationMin && speedKmh ? round2((speedKmh * durationMin) / 60) : null);
    const inclinePct = Number.isFinite(first?.incline) ? round1(first.incline) : 0;
    const computed = distanceKm && durationMin
        ? estimateWalkActivity({
            distanceKm,
            durationMin,
            inclinePct,
            weightKg: weightKg || profile?.weightKg || 75,
            heightCm: profile?.heightCm || 172,
            equation: profile?.equation || 'male',
        })
        : null;
    return {
        distanceKm,
        durationMin,
        inclinePct,
        speedKmh: speedKmh ?? computed?.speedKmh ?? null,
        paceMinPerKm: positive(parsed?.paceMinPerKm) ? round2(parsed.paceMinPerKm) : computed?.paceMinPerKm ?? null,
        paceLabel: parsed?.paceLabel || computed?.paceLabel || 'Caminata',
        estimatedSteps: positive(parsed?.steps) ? Math.round(parsed.steps) : computed?.estimatedSteps ?? null,
        addedToSteps: Boolean(parsed?.addedToSteps),
        customCalories: Boolean(parsed?.customCalories),
    };
}

function sessionsIn(logs, cardio, contextFor, profile) {
    const sessions = new Map();
    const regularCardio = cardio.filter(row => row.activity !== STRENGTH_BURN_ACTIVITY);

    for (const row of logs) {
        const date = mexicoCityDateStr(row.date);
        const { age, weight } = contextFor(date);
        const durationMin = positive(row.durationMin) ? row.durationMin : null;
        const effectiveAge = age ?? profile?.age ?? null;
        const effectiveWeight = weight || profile?.weightKg || null;
        const durationKcal = age != null && age < 14 ? null : sessionEnergy('strength', [row], effectiveAge, effectiveWeight);
        const repBurn = estimateWorkoutBurn([row], { weightKg: effectiveWeight || 75 }).exercises[0];
        sessions.set('strength:' + row.id, {
            id: row.id,
            date,
            type: 'strength',
            title: row.exerciseNameSnapshot,
            muscleGroup: row.muscleGroupSnapshot ?? null,
            durationMin,
            kcal: durationKcal,
            repBurn: repBurn?.totalReps > 0 ? repBurn : null,
            effectiveKcal: durationKcal ?? (repBurn?.totalReps > 0 ? repBurn.totalKcal : null),
        });
    }

    for (const row of regularCardio) {
        const date = mexicoCityDateStr(row.date);
        const { age, weight } = contextFor(date);
        const segments = row.segments ?? [];
        const durationMin = segments.length > 0 && segments.every(segment => positive(segment.durationMin))
            ? segments.reduce((sum, segment) => sum + segment.durationMin, 0)
            : null;
        const effectiveAge = age ?? profile?.age ?? null;
        const effectiveWeight = weight || profile?.weightKg || null;
        let kcal = age != null && age < 14 ? null : sessionEnergy(row.activity, segments, effectiveAge, effectiveWeight);
        let walkMeta = null;
        let title = cardioTitles[row.activity] ?? 'Cardio';
        if (row.activity === WALK_ACTIVITY) {
            walkMeta = extractWalkMeta(row, effectiveWeight, profile);
            if (row.note) title = row.note;
            if (walkMeta.customCalories && positive(row.calories)) {
                kcal = Math.round(row.calories);
            } else if (kcal == null && positive(row.calories)) {
                kcal = Math.round(row.calories);
            } else if (kcal == null && walkMeta.distanceKm && walkMeta.durationMin) {
                kcal = estimateWalkActivity({
                    distanceKm: walkMeta.distanceKm,
                    durationMin: walkMeta.durationMin,
                    inclinePct: walkMeta.inclinePct,
                    weightKg: effectiveWeight || 75,
                    heightCm: profile?.heightCm || 172,
                    equation: profile?.equation || 'male',
                }).calories;
            }
        }
        const effectiveKcal = kcal ?? (row.activity === WALK_ACTIVITY && positive(row.calories) ? Math.round(row.calories) : null);
        sessions.set('cardio:' + row.id, {
            id: row.id,
            date,
            type: 'cardio',
            activity: row.activity,
            title,
            durationMin,
            kcal,
            effectiveKcal,
            walkMeta,
            removable: row.activity === WALK_ACTIVITY,
        });
    }

    return [...sessions.values()];
}

async function readActivityRange(db, userId, from, to, profile = null) {
    const date = parseCdmxDateRangeQuery(from, to);
    const dated = { userId, date };
    const byDate = [{ date: 'desc' }, { id: 'desc' }];
    const [user, weightBefore, weights, logs, cardio] = await Promise.all([
        db.user.findUnique({ where: { id: userId }, select: { birthDate: true } }),
        db.bodyLog.findFirst({
            where: { userId, date: { lt: date.gte }, weight: { gt: 0 } },
            select: { weight: true, bodyFat: true, bmr: true, bmi: true, date: true },
            orderBy: byDate,
        }),
        db.bodyLog.findMany({
            where: { ...dated, weight: { gt: 0 } },
            select: { date: true, weight: true, bodyFat: true, bmr: true, bmi: true },
            orderBy: byDate,
        }),
        db.workoutLog.findMany({
            where: dated,
            select: {
                id: true,
                date: true,
                durationMin: true,
                exerciseNameSnapshot: true,
                muscleGroupSnapshot: true,
                isUnilateralSnapshot: true,
                sets: {
                    select: { setNumber: true, weight: true, reps: true, rpe: true, completed: true, weightRight: true, repsRight: true },
                    orderBy: { setNumber: 'asc' },
                },
            },
            orderBy: byDate,
        }),
        db.cardioSession.findMany({
            where: dated,
            select: {
                id: true,
                date: true,
                activity: true,
                note: true,
                calories: true,
                segments: {
                    select: { durationMin: true, incline: true, speed: true, note: true },
                    orderBy: [{ order: 'asc' }, { id: 'asc' }],
                },
            },
            orderBy: byDate,
        }),
    ]);
    const weightDays = new Map();
    const latestBodyOnOrBefore = weights[0] ?? weightBefore ?? null;
    for (const row of weights) {
        const key = mexicoCityDateStr(row.date);
        if (!weightDays.has(key)) weightDays.set(key, row.weight);
    }
    const contextFor = day => ({
        age: ageOn(user?.birthDate, day),
        weight: [...weightDays].find(([key]) => key <= day)?.[1] ?? weightBefore?.weight ?? null,
    });
    const strengthBurnRows = cardio.filter(row => row.activity === STRENGTH_BURN_ACTIVITY);
    return {
        user,
        latestBodyOnOrBefore,
        contextFor,
        weightDays,
        logs,
        strengthBurnRows,
        sessions: sessionsIn(logs, cardio, contextFor, profile),
    };
}

export async function readUserProfileContext(db, userId, date, profile = null, options = {}) {
    const dateRange = parseCdmxDateRangeQuery(date, date);
    const [user, latestBody, activeRoutine, trainingProfile, anyEntry] = await Promise.all([
        db.user.findUnique({ where: { id: userId }, select: { birthDate: true, firstName: true } }),
        db.bodyLog.findFirst({
            where: { userId, weight: { gt: 0 }, date: { lt: dateRange.lt } },
            orderBy: [{ date: 'desc' }, { id: 'desc' }],
            select: { weight: true, bodyFat: true, muscleMass: true, bmr: true, bmi: true, date: true },
        }),
        db.routine.findFirst({
            where: { userId, isActive: true },
            select: { name: true, source: true, days: { select: { isRestDay: true } } },
        }),
        db.trainingProfile.findUnique({ where: { userId }, select: { goal: true, daysPerWeek: true } }),
        db.diaryEntry.findFirst({ where: { day: { userId } }, select: { id: true } }),
    ]);

    const age = ageOn(user?.birthDate, date) ?? profile?.age ?? null;
    const latestWeightKg = latestBody?.weight ?? profile?.weightKg ?? null;
    const latestBodyFatPct = latestBody?.bodyFat ?? profile?.bodyFatPct ?? null;
    const latestBmr = latestBody?.bmr ?? null;
    let inferredHeightCm = null;
    if (positive(latestBody?.weight) && positive(latestBody?.bmi)) {
        const h = Math.round(Math.sqrt(latestBody.weight / latestBody.bmi) * 100);
        if (h >= 120 && h <= 220) inferredHeightCm = h;
    }
    const routineTrainingDays = activeRoutine?.source === 'ai'
        ? (trainingProfile?.daysPerWeek ?? null)
        : (activeRoutine?.days?.length
            ? activeRoutine.days.filter(d => !d.isRestDay).length
            : trainingProfile?.daysPerWeek ?? null);

    return {
        firstName: user?.firstName ?? null,
        birthDate: user?.birthDate ? new Date(user.birthDate).toISOString().slice(0, 10) : null,
        age,
        latestWeightKg,
        latestWeightDate: latestBody?.date ? mexicoCityDateStr(latestBody.date) : null,
        latestBodyFatPct,
        latestBmr,
        inferredHeightCm,
        heightCm: profile?.heightCm ?? inferredHeightCm ?? null,
        routineName: activeRoutine?.name ?? null,
        routineTrainingDays,
        hasDiaryHistory: Boolean(anyEntry),
        aiAvailable: Boolean(options.aiAvailable),
        photoAiAvailable: Boolean(options.photoAiAvailable),
    };
}

export async function diaryActivity(db, userId, date, profile, options = {}) {
    const { contextFor, sessions, logs, strengthBurnRows } = await readActivityRange(db, userId, date, date, profile);
    const { age, weight } = contextFor(date);
    const effectiveAge = age ?? profile?.age ?? null;
    const effectiveWeight = weight ?? profile?.weightKg ?? null;
    const informationOnly = age != null && age < 14;
    const isYouthGuidance = effectiveAge != null && effectiveAge >= 14 && effectiveAge < 19;

    // Investigación biomecánica automática por repeticiones y peso de hoy
    const autoWorkoutBurn = estimateWorkoutBurn(logs, { weightKg: effectiveWeight || 75 });
    const savedBurnRow = strengthBurnRows[0] ?? null;
    const savedBurnMeta = savedBurnRow ? parseJsonNote(savedBurnRow.note) : null;

    // Combinar notas guardadas solo si provienen de investigación IA; si el guardado previo fue
    // biomecánico determinista, mostrar siempre el cálculo actualizado y avisar si cambió.
    const savedIsAi = savedBurnMeta?.source === 'ai';
    const savedPerExerciseMap = new Map(
        savedIsAi && Array.isArray(savedBurnMeta?.perExercise)
            ? savedBurnMeta.perExercise.map(item => [item.workoutLogId, item])
            : [],
    );
    const mergedExercises = autoWorkoutBurn.exercises.map(ex => {
        const saved = savedPerExerciseMap.get(ex.workoutLogId);
        if (!saved) return ex;
        return {
            ...ex,
            kcalPerRep: saved.kcalPerRep,
            totalKcal: saved.totalKcal,
            biomechanicsNote: saved.biomechanicsNote || ex.biomechanicsNote,
            source: 'ai',
        };
    });

    const savedCalories = savedBurnRow?.calories != null ? Math.round(savedBurnRow.calories) : null;
    const strengthApplied = savedCalories != null && savedBurnMeta?.appliedToBudget !== false;
    const currentSignature = `${autoWorkoutBurn.exercisesCount}:${autoWorkoutBurn.totalSets}:${autoWorkoutBurn.totalReps}`;
    const savedSignature = savedBurnMeta?.signature ?? null;
    const signatureChanged = savedSignature
        ? savedSignature !== currentSignature
        : (savedIsAi
            ? (Array.isArray(savedBurnMeta?.perExercise) && autoWorkoutBurn.exercisesCount > savedBurnMeta.perExercise.length)
            : (savedCalories != null && autoWorkoutBurn.exercisesCount > 0 && Math.abs(autoWorkoutBurn.totalKcal - savedCalories) >= 5));
    const isOutdated = savedCalories != null
        && savedBurnMeta?.source !== 'manual'
        && autoWorkoutBurn.exercisesCount > 0
        && signatureChanged;
    const workoutBurn = {
        ...autoWorkoutBurn,
        exercises: mergedExercises,
        source: savedIsAi ? 'ai' : (savedBurnMeta?.source === 'manual' ? 'manual' : autoWorkoutBurn.source),
        summary: savedIsAi && savedBurnMeta?.summary ? savedBurnMeta.summary : autoWorkoutBurn.summary,
        savedCalories,
        autoTotalKcal: autoWorkoutBurn.totalKcal,
        isOutdated,
        appliedToBudget: strengthApplied,
        savedId: savedBurnRow?.id ?? null,
        effectiveKcal: savedCalories ?? autoWorkoutBurn.totalKcal,
    };

    const walkKcal = sessions
        .filter(s => s.type === 'cardio' && s.activity === WALK_ACTIVITY)
        .reduce((sum, s) => sum + (s.effectiveKcal || 0), 0);
    const otherCardioKcal = sessions
        .filter(s => s.type === 'cardio' && s.activity !== WALK_ACTIVITY)
        .reduce((sum, s) => sum + (s.effectiveKcal || 0), 0);
    const cardioKcal = Math.round(walkKcal + otherCardioKcal);
    const strengthKcal = strengthApplied ? savedCalories : 0;
    const totalBurnedKcal = Math.round(cardioKcal + strengthKcal);

    const includeInBudget = profile?.includeActivityInTarget === true;
    const baseTargetKcal = options.goalKcal ?? profile?.estimate?.baseTargetKcal ?? null;
    const consumedKcal = Number.isFinite(options.consumedKcal) ? options.consumedKcal : 0;
    const hasEntries = Boolean(options.hasEntries);
    const activityBonusKcal = includeInBudget ? totalBurnedKcal : 0;
    const adjustedTargetKcal = baseTargetKcal != null ? Math.round(baseTargetKcal + activityBonusKcal) : null;
    const remainingKcal = adjustedTargetKcal != null ? Math.round(adjustedTargetKcal - consumedKcal) : null;

    let status = 'no_goal';
    if (adjustedTargetKcal != null) {
        if (!hasEntries) status = 'empty';
        else if (consumedKcal > adjustedTargetKcal * 1.04) status = 'over';
        else if (consumedKcal >= adjustedTargetKcal * 0.92) status = 'on_target';
        else status = 'under';
    }

    const stepsMetrics = estimateStepsMetrics(options.steps, {
        weightKg: effectiveWeight || 75,
        heightCm: profile?.heightCm || 172,
        equation: profile?.equation || 'male',
    });

    return {
        informationOnly,
        isYouthGuidance,
        ageKnown: effectiveAge != null,
        referenceKcal: referenceKcal(effectiveAge, effectiveWeight, profile),
        sessions,
        workoutBurn,
        burnedToday: {
            strengthKcal,
            strengthSuggestedKcal: autoWorkoutBurn.totalKcal,
            strengthApplied,
            walkKcal: Math.round(walkKcal),
            cardioKcal,
            totalKcal: totalBurnedKcal,
            includeInBudget,
        },
        budget: {
            baseTargetKcal,
            activityBonusKcal,
            adjustedTargetKcal,
            consumedKcal: Math.round(consumedKcal),
            remainingKcal,
            status,
            exceededByKcal: remainingKcal != null && remainingKcal < 0 ? Math.abs(remainingKcal) : 0,
        },
        stepsMetrics,
        aiAvailable: Boolean(options.aiAvailable),
    };
}

export async function diaryTrends(db, userId, date, options = {}) {
    const windowDays = [7, 14, 30].includes(Number(options.days)) ? Number(options.days) : 7;
    const from = windowDays === 7 ? mondayOf(date) : shiftTrainingCivilDate(date, -(windowDays - 1));
    const to = windowDays === 7 ? shiftTrainingCivilDate(from, 6) : date;
    const adaptiveFrom = shiftTrainingCivilDate(to, -27) < from ? shiftTrainingCivilDate(to, -27) : from;

    const [activity, days, prefs] = await Promise.all([
        readActivityRange(db, userId, adaptiveFrom, to),
        db.diaryDay.findMany({
            where: { userId, date: { gte: adaptiveFrom, lte: to } },
            select: {
                date: true,
                steps: true,
                entries: { select: { grams: true, baseGrams: true, kcal: true, protein: true, carbs: true, fat: true } },
            },
        }),
        db.diaryPreferences?.findUnique?.({ where: { userId }, select: { kcal: true, protein: true, energyProfile: true } }) ?? null,
    ]);
    const dayRows = new Map(days.map(row => [row.date, row]));
    const countWindowDays = windowDays;

    const summarizeDay = day => {
        const row = dayRows.get(day);
        const daySessions = activity.sessions.filter(session => session.date === day);
        const hasStrength = daySessions.some(session => session.type === 'strength');
        const cardioSessionsCount = daySessions.filter(session => session.type === 'cardio').length;
        const sessionCount = (hasStrength ? 1 : 0) + cardioSessionsCount;
        const steps = row?.steps ?? null;
        return {
            date: day,
            intake: row?.entries.length ? diaryNutrition(row.entries) : null,
            sessions: sessionCount || steps != null ? sessionCount : null,
            minutes: daySessions.length && daySessions.every(session => session.durationMin != null)
                ? daySessions.reduce((sum, session) => sum + session.durationMin, 0)
                : null,
            steps,
            weight: activity.weightDays.get(day) ?? null,
        };
    };

    const windowSeries = Array.from({ length: countWindowDays }, (_, index) =>
        summarizeDay(shiftTrainingCivilDate(from, index)),
    );
    const adaptiveDays = Array.from({ length: 28 }, (_, index) =>
        summarizeDay(shiftTrainingCivilDate(to, index - 27)),
    );

    const energyProfile = prefs?.energyProfile ?? null;
    const estimate = energyProfile?.estimate ?? null;
    const age = ageOn(activity.user?.birthDate, to) ?? energyProfile?.age ?? null;
    const adaptiveTdee = computeAdaptiveTdee({
        days: adaptiveDays,
        bmr: estimate?.bmr ?? activity.latestBodyOnOrBefore?.bmr ?? null,
        currentTargetKcal: prefs?.kcal ?? estimate?.baseTargetKcal ?? null,
        goal: energyProfile?.goal ?? 'maintain',
        isYouth: age != null && age < 19,
    });
    const ewmaByDate = new Map((adaptiveTdee.ewmaSeries ?? []).map(point => [point.date, point.ewma]));

    return {
        from,
        to,
        daysCount: countWindowDays,
        goalKcal: prefs?.kcal ?? estimate?.baseTargetKcal ?? null,
        proteinGoal: prefs?.protein ?? estimate?.proteinG ?? null,
        adaptiveTdee,
        days: windowSeries.map(row => ({
            ...row,
            ewmaWeight: ewmaByDate.get(row.date) ?? null,
        })),
    };
}

export async function updateDuration(db, userId, date, type, id, body, profile = null) {
    const { durationMin } = body ?? {};
    if (!['strength', 'cardio'].includes(type) || !/^[\w-]{1,160}$/.test(id) ||
        (!(type === 'strength' && durationMin === null) && (!Number.isFinite(durationMin) || durationMin < .1 || durationMin > 1440))) {
        throw new DiaryError('Revisa la duración de la sesión.');
    }
    const dayRow = await db.diaryDay?.findUnique?.({ where: { userId_date: { userId, date } }, select: { closed: true } });
    if (dayRow?.closed) throw new DiaryError('Reabre el día para registrar cambios.', 409);

    const where = { id, userId, date: parseCdmxDateRangeQuery(date, date) };
    if (type === 'strength') {
        const result = await db.workoutLog.updateMany({ where, data: { durationMin } });
        if (result.count !== 1) throw new DiaryError('Sesión no encontrada.', 404);
        return;
    }
    const session = await db.cardioSession.findFirst({ where, include: { segments: { orderBy: [{ order: 'asc' }, { id: 'asc' }] } } });
    if (!session) throw new DiaryError('Sesión no encontrada.', 404);
    if (!session.segments.length) {
        await db.cardioSession.update({ where: { id }, data: { segments: { create: { durationMin } } } });
        return;
    }
    if (session.activity === WALK_ACTIVITY) {
        const first = session.segments[0];
        const meta = parseJsonNote(first?.note) ?? {};
        const distanceKm = positive(meta.distanceKm)
            ? meta.distanceKm
            : (positive(first?.speed) && positive(first?.durationMin) ? round2((first.speed * first.durationMin) / 60) : null);
        if (distanceKm) {
            const ctx = await readUserProfileContext(db, userId, date, profile);
            const computed = estimateWalkActivity({
                distanceKm,
                durationMin,
                inclinePct: Number.isFinite(first?.incline) ? first.incline : 0,
                weightKg: ctx.latestWeightKg || profile?.weightKg || 75,
                heightCm: profile?.heightCm || ctx.heightCm || 172,
                equation: profile?.equation || 'male',
            });
            const nextMeta = JSON.stringify({
                ...meta,
                distanceKm: computed.distanceKm,
                steps: computed.estimatedSteps,
                paceMinPerKm: computed.paceMinPerKm,
                paceLabel: computed.paceLabel,
            });
            await db.cardioSession.update({
                where: { id },
                data: {
                    ...(meta.customCalories ? {} : { calories: computed.calories }),
                    segments: {
                        update: {
                            where: { id: first.id },
                            data: {
                                durationMin: computed.durationMin,
                                speed: computed.speedKmh,
                                note: nextMeta,
                            },
                        },
                    },
                },
            });
            if (meta.addedToSteps && positive(meta.steps)) {
                const day = await db.diaryDay?.findUnique?.({ where: { userId_date: { userId, date } } });
                if (day && day.steps != null) {
                    const delta = Math.round(computed.estimatedSteps) - Math.round(meta.steps);
                    const nextSteps = clamp((day.steps ?? 0) + delta, 0, 250000);
                    await db.diaryDay.update({ where: { id: day.id }, data: { steps: nextSteps } });
                }
            }
            return;
        }
    }
    const complete = session.segments.every(segment => positive(segment.durationMin));
    const total = session.segments.reduce((sum, segment) => sum + segment.durationMin, 0);
    await db.cardioSession.update({
        where: { id },
        data: {
            segments: {
                update: session.segments.map(segment => ({
                    where: { id: segment.id },
                    data: { durationMin: durationMin * (complete ? segment.durationMin / total : 1 / session.segments.length) },
                })),
            },
        },
    });
}

export async function createWalkSession(db, userId, date, input, profile) {
    const ctx = await readUserProfileContext(db, userId, date, profile);
    const weightKg = ctx.latestWeightKg || profile?.weightKg || 75;
    const heightCm = profile?.heightCm || ctx.heightCm || 172;
    const equation = profile?.equation || 'male';
    const computed = estimateWalkActivity({
        distanceKm: input.distanceKm,
        durationMin: input.durationMin,
        inclinePct: input.inclinePct,
        weightKg,
        heightCm,
        equation,
    });
    const calories = input.customCalories ?? computed.calories;
    const distLabel = computed.distanceKm >= 1
        ? `${computed.distanceKm} km`
        : `${Math.round(computed.distanceKm * 1000)} m`;
    const title = input.label || `Caminata · ${distLabel} en ${computed.durationMin} min`;
    const segmentMeta = JSON.stringify({
        distanceKm: computed.distanceKm,
        steps: computed.estimatedSteps,
        paceMinPerKm: computed.paceMinPerKm,
        paceLabel: computed.paceLabel,
        addedToSteps: input.addToSteps,
        customCalories: input.customCalories != null,
    });

    await db.cardioSession.create({
        data: {
            userId,
            activity: WALK_ACTIVITY,
            date: cdmxNoonUtc(date),
            note: title,
            calories,
            segments: {
                create: [{
                    order: 0,
                    durationMin: computed.durationMin,
                    speed: computed.speedKmh,
                    incline: computed.inclinePct,
                    note: segmentMeta,
                }],
            },
        },
    });

    if (input.addToSteps) {
        const currentDay = await db.diaryDay.findUnique({ where: { userId_date: { userId, date } } });
        const nextSteps = Math.min(250000, (currentDay?.steps ?? 0) + computed.estimatedSteps);
        await db.diaryDay.upsert({
            where: { userId_date: { userId, date } },
            create: { userId, date, waterMl: 0, steps: nextSteps, notes: '', supplements: [], closed: false },
            update: { steps: nextSteps },
        });
    }
    return { ...computed, calories, title };
}

export async function deleteWalkSession(db, userId, date, id, { subtractSteps = true } = {}) {
    if (!/^[\w-]{1,160}$/.test(id)) throw new DiaryError('Sesión inválida.');
    const where = { id, userId, activity: WALK_ACTIVITY, date: parseCdmxDateRangeQuery(date, date) };
    const session = await db.cardioSession.findFirst({ where, include: { segments: true } });
    if (!session) throw new DiaryError('Caminata no encontrada.', 404);
    const meta = parseJsonNote(session.segments?.[0]?.note);
    await db.cardioSession.delete({ where: { id: session.id } });
    if (subtractSteps && meta?.addedToSteps && positive(meta?.steps)) {
        const day = await db.diaryDay.findUnique({ where: { userId_date: { userId, date } } });
        if (day && positive(day.steps)) {
            const nextSteps = Math.max(0, day.steps - Math.round(meta.steps));
            await db.diaryDay.update({ where: { id: day.id }, data: { steps: nextSteps } });
        }
    }
}

export async function saveStrengthBurn(db, userId, date, input) {
    const range = parseCdmxDateRangeQuery(date, date);
    const existing = await db.cardioSession.findFirst({
        where: { userId, activity: STRENGTH_BURN_ACTIVITY, date: range },
        orderBy: [{ date: 'desc' }, { id: 'desc' }],
    });
    if (input.calories === null) {
        if (existing) await db.cardioSession.delete({ where: { id: existing.id } });
        return;
    }
    const existingLogs = await db.workoutLog?.findMany?.({
        where: { userId, date: range },
        select: { sets: { where: { completed: true }, select: { id: true, reps: true } } },
    }) ?? [];
    const totalSets = existingLogs.reduce((sum, row) => sum + (row.sets?.length || 0), 0);
    const totalReps = existingLogs.reduce((sum, row) => sum + (row.sets?.reduce((rs, s) => rs + (Number(s.reps) || 0), 0) || 0), 0);
    const metaNote = JSON.stringify({
        source: input.source,
        appliedToBudget: input.appliedToBudget,
        summary: input.summary,
        perExercise: input.perExercise,
        signature: `${existingLogs.length}:${totalSets}:${totalReps}`,
    });
    if (existing) {
        await db.cardioSession.update({
            where: { id: existing.id },
            data: { calories: input.calories, note: metaNote },
        });
    } else {
        await db.cardioSession.create({
            data: {
                userId,
                activity: STRENGTH_BURN_ACTIVITY,
                date: cdmxNoonUtc(date),
                calories: input.calories,
                note: metaNote,
            },
        });
    }
}

export async function researchStrengthWorkout(db, userId, date, profile, provider) {
    const [{ logs }, ctx] = await Promise.all([
        readActivityRange(db, userId, date, date, profile),
        readUserProfileContext(db, userId, date, profile),
    ]);
    const weightKg = ctx.latestWeightKg || profile?.weightKg || 75;
    const baseline = estimateWorkoutBurn(logs, { weightKg });
    if (!baseline.exercisesCount) return baseline;
    if (!provider) return baseline;

    try {
        const response = await provider({
            baseline: {
                totalKcal: baseline.totalKcal,
                totalReps: baseline.totalReps,
                totalVolumeKg: baseline.totalVolumeKg,
                exercises: baseline.exercises.map(ex => ({
                    workoutLogId: ex.workoutLogId,
                    exerciseName: ex.exerciseName,
                    muscleGroup: ex.muscleGroup,
                    tierLabel: ex.tierLabel,
                    setsCount: ex.setsCount,
                    totalReps: ex.totalReps,
                    avgWeightKg: ex.avgWeightKg,
                    maxWeightKg: ex.maxWeightKg,
                    avgRir: ex.avgRir,
                    baselineKcalPerRep: ex.kcalPerRep,
                    baselineTotalKcal: ex.totalKcal,
                })),
            },
            userMetrics: { weightKg, heightCm: ctx.heightCm, age: ctx.age },
        });
        const ai = response?.data;
        if (!ai || !Array.isArray(ai.exercises)) return baseline;
        const aiById = new Map(ai.exercises.map(item => [item.workoutLogId, item]));
        const refinedExercises = baseline.exercises.map(ex => {
            const match = aiById.get(ex.workoutLogId);
            if (!match || !Number.isFinite(match.totalKcal) || !Number.isFinite(match.kcalPerRep)) return ex;
            const minKcal = Math.max(1, Math.round(ex.totalKcal * 0.65));
            const maxKcal = Math.max(minKcal + 2, Math.round(ex.totalKcal * 1.35));
            const totalKcal = clamp(Math.round(match.totalKcal), minKcal, maxKcal);
            const kcalPerRep = ex.totalReps > 0 ? round2(totalKcal / ex.totalReps) : 0;
            const note = typeof match.biomechanicsNote === 'string' && match.biomechanicsNote.trim()
                ? match.biomechanicsNote.trim().slice(0, 340)
                : ex.biomechanicsNote;
            return { ...ex, totalKcal, kcalPerRep, biomechanicsNote: note };
        });
        const totalKcal = refinedExercises.reduce((sum, ex) => sum + ex.totalKcal, 0);
        const avgKcalPerRep = baseline.totalReps > 0 ? round2(totalKcal / baseline.totalReps) : 0;
        return {
            ...baseline,
            source: 'ai',
            model: response.model || null,
            totalKcal,
            avgKcalPerRep,
            summary: typeof ai.summary === 'string' && ai.summary.trim() ? ai.summary.trim().slice(0, 580) : baseline.summary,
            exercises: refinedExercises,
        };
    } catch {
        return baseline;
    }
}

export async function estimateEnergyWithAi(db, userId, date, survey, provider) {
    const ctx = await readUserProfileContext(db, userId, date, null);
    const baseline = computeDailyEnergyEstimate(survey, { routineName: ctx.routineName });
    if (!provider) return baseline;

    try {
        const response = await provider({
            survey: {
                equation: survey.equation,
                age: survey.age,
                weightKg: survey.weightKg,
                heightCm: survey.heightCm,
                bodyFatPct: survey.bodyFatPct,
                level: survey.level,
                goal: survey.goal,
                pace: survey.pace,
                trainingDaysPerWeek: survey.trainingDaysPerWeek,
                sessionMinutes: survey.sessionMinutes,
                extraCardio: survey.extraCardio,
                sleepHours: survey.sleepHours,
                notes: survey.notes,
                includeActivityInTarget: survey.includeActivityInTarget,
            },
            baseline,
            context: { routineName: ctx.routineName, latestBmr: ctx.latestBmr },
        });
        const ai = response?.data;
        if (!ai || !Number.isFinite(ai.targetKcal)) return baseline;
        const safetyFloor = baseline.isYouthGuidance
            ? Math.max(1550, Math.round(baseline.bmr * 1.12))
            : Math.max(survey.equation === 'female' ? 1250 : 1450, Math.round(baseline.bmr * 1.05));
        const referenceMaintenance = survey.includeActivityInTarget ? baseline.neatTdee : baseline.weeklyAvgTdee;
        const youthCapFloor = baseline.isYouthGuidance && survey.goal === 'cut'
            ? Math.round((referenceMaintenance - 280) / 10) * 10
            : 0;
        const minAllowed = Math.max(safetyFloor, youthCapFloor, Math.round(baseline.baseTargetKcal * 0.90));
        const maxAllowed = Math.round(baseline.baseTargetKcal * 1.10);
        const targetKcal = Math.round(clamp(ai.targetKcal, minAllowed, maxAllowed) / 10) * 10;
        const fallbackMacros = computeMacros(targetKcal, {
            weightKg: survey.weightKg,
            bodyFatPct: survey.bodyFatPct,
            heightCm: survey.heightCm,
            equation: survey.equation,
            goal: survey.goal,
            age: survey.age,
        });
        const proteinG = Number.isFinite(ai.proteinG)
            ? clamp(Math.round(ai.proteinG), Math.round(fallbackMacros.proteinG * 0.85), Math.round(fallbackMacros.proteinG * 1.2))
            : fallbackMacros.proteinG;
        const fatG = Number.isFinite(ai.fatG)
            ? clamp(Math.round(ai.fatG), Math.round(fallbackMacros.fatG * 0.8), Math.round(fallbackMacros.fatG * 1.25))
            : fallbackMacros.fatG;
        const carbsG = Math.max(baseline.isYouthGuidance ? 110 : 80, Math.round((targetKcal - proteinG * 4 - fatG * 9) / 4));
        const deltaKcal = targetKcal - referenceMaintenance;
        const trainingDayTargetKcal = survey.includeActivityInTarget
            ? Math.round((targetKcal + baseline.avgTrainingSessionKcal) / 10) * 10
            : targetKcal;
        return {
            ...baseline,
            source: 'ai',
            model: response.model || null,
            deltaKcal,
            baseTargetKcal: targetKcal,
            targetKcal,
            trainingDayTargetKcal,
            rangeMin: Math.max(safetyFloor, targetKcal - 100),
            rangeMax: targetKcal + 100,
            proteinG,
            carbsG,
            fatG,
            summary: typeof ai.summary === 'string' && ai.summary.trim() ? ai.summary.trim().slice(0, 1100) : baseline.summary,
            tips: Array.isArray(ai.tips) && ai.tips.length >= 2
                ? ai.tips.slice(0, 4).map(t => String(t).trim().slice(0, 300)).filter(Boolean)
                : baseline.tips,
        };
    } catch {
        return baseline;
    }
}
