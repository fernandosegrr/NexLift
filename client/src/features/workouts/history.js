// What the past sessions of an exercise say about today's one.
import { computeHypertrophySuggestion, computeWorkoutSuggestion, resolveWeightIncrement } from '../../utils/smartLoading';
import { mexicoCityDateStr } from '../../utils/dates';
import { effectiveSet, estimate1RM, roundWeight } from './form';

// Deriva mejor anterior + sugerencia + sesiones de goal a partir de un array de
// historial ya cargado (DESC). Extraída para reusar el caché de fetchDay sin un
// GET /history extra por cada cambio de ejercicio.
export function deriveHistoryDerived(history, targetReps, muscleGroup, phase, exerciseName) {
    const sessions = (history || []).filter(s => Array.isArray(s?.sets) && s.sets.length > 0);
    if (sessions.length === 0) {
        return { previousBest: null, suggestion: null, goalSessions: [], lastSession: null };
    }

    const allSets = sessions.flatMap(s => s.sets).filter(Boolean);
    if (allSets.length === 0) {
        return { previousBest: null, suggestion: null, goalSessions: [], lastSession: null };
    }
    const previousBest = allSets.reduce(
        (b, s) => (estimate1RM(s) > estimate1RM(b) ? s : b),
        allSets[0]
    );

    // Comparativa = sesión ANTERIOR a hoy (DESC). Si sessions[0] es de hoy
    // (recién guardado o reabierto), usamos la siguiente — si no, se "compara"
    // consigo misma y el delta siempre sale 0 / vacío.
    const todayKey = mexicoCityDateStr();
    const priorSessions = sessions.filter(
        s => mexicoCityDateStr(new Date(s.date)) !== todayKey
    );
    const prior = priorSessions[0] || null;
    const lastSession = prior
        ? {
            date: prior.date,
            sets: [...(prior.sets || [])].sort((a, b) => (a.setNumber || 0) - (b.setNumber || 0))
        }
        : null;

    // S1 (entre sesiones): anclar en la sesión pasada, NO en un log parcial de hoy
    // (misma regla que GET /api/shortcuts/next-set). Si solo hay datos de hoy, cae a eso.
    const increment = resolveWeightIncrement(muscleGroup, exerciseName);
    const anchorSessions = priorSessions.length > 0 ? priorSessions : sessions;
    const raw = computeWorkoutSuggestion(anchorSessions, targetReps, increment, phase);
    const suggestion = (raw && phase === 'deload')
        ? { ...raw, weight: roundWeight(raw.weight * 0.9, increment, raw.weight) }
        : raw;

    // goalPlanner espera ASC (regresión lineal: más viejo primero)
    const goalSessions = sessions.slice().reverse().map(s => {
        const validSets = s.sets.map(effectiveSet).filter(x => x.weight > 0 && x.reps > 0);
        const bestSet = validSets.reduce(
            (b, x) => (estimate1RM(x) > estimate1RM(b) ? x : b),
            validSets[0]
        );
        return {
            date: s.date,
            best1RM: validSets.length ? estimate1RM(bestSet) : 0,
            weight: bestSet?.weight,
            reps: bestSet?.reps,
            sets: validSets
        };
    });

    return { previousBest, suggestion, goalSessions, lastSession };
}

export function deriveHypertrophyHistory(history, targetReps, muscleGroup, phase, exerciseName, loadConfig = null) {
    const sessions = (history || []).filter(s => Array.isArray(s?.sets) && s.sets.length > 0);
    if (sessions.length === 0) {
        return { previousBest: null, suggestion: null, goalSessions: [], lastSession: null };
    }

    const allSets = sessions.flatMap(s => s.sets).filter(Boolean);
    if (allSets.length === 0) {
        return { previousBest: null, suggestion: null, goalSessions: [], lastSession: null };
    }
    const previousBest = allSets.reduce(
        (b, s) => (estimate1RM(s) > estimate1RM(b) ? s : b),
        allSets[0]
    );

    const todayKey = mexicoCityDateStr();
    const priorSessions = sessions.filter(
        s => mexicoCityDateStr(new Date(s.date)) !== todayKey
    );
    const prior = priorSessions[0] || null;
    const lastSession = prior
        ? {
            date: prior.date,
            sets: [...(prior.sets || [])].sort((a, b) => (a.setNumber || 0) - (b.setNumber || 0))
        }
        : null;

    const anchorSessions = priorSessions.length > 0 ? priorSessions : sessions;
    const suggestion = computeHypertrophySuggestion(anchorSessions, targetReps, {
        muscleGroup,
        exerciseName,
        phase,
        config: loadConfig
    });

    const goalSessions = sessions.slice().reverse().map(s => {
        const validSets = s.sets.map(effectiveSet).filter(x => x.weight > 0 && x.reps > 0);
        const bestSet = validSets.reduce(
            (b, x) => (estimate1RM(x) > estimate1RM(b) ? x : b),
            validSets[0]
        );
        return {
            date: s.date,
            best1RM: validSets.length ? estimate1RM(bestSet) : 0,
            weight: bestSet?.weight,
            reps: bestSet?.reps,
            sets: validSets
        };
    });

    return { previousBest, suggestion, goalSessions, lastSession };
}
