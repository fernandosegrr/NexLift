// Load step, record to beat and the suggestion shown on each pending row.
import { useMemo } from 'react';
import { formRirToStoredRpe } from '../../generated/training.js';
import { parseRepRange, resolveExerciseLoadStep, suggestHypertrophyNextSet } from '../../utils/smartLoading';
import { mexicoCityDateStr } from '../../utils/dates';
import { effectiveSet, estimate1RM } from './form';

export function useSetSuggestions({ sets, currentExercise, isAlreadyLogged, isUnilateral, phase, currentLoadConfig, preloadedHistory, lastSession, suggestion }) {
    // Autorregulación intra-sesión: con series de HOY (RIR en todas) sugiere la siguiente
    const { lo: repLo, hi: repHi } = useMemo(
        () => parseRepRange(currentExercise?.targetReps),
        [currentExercise?.targetReps]
    );
    const activeRefWeight = useMemo(() => {
        const w0 = parseFloat(sets[0]?.weight);
        if (Number.isFinite(w0) && w0 > 0) return w0;
        const lastW = Number(lastSession?.sets?.[0]?.weight);
        return Number.isFinite(lastW) && lastW > 0 ? lastW : null;
    }, [sets, lastSession]);

    const resolvedLoadStep = useMemo(
        () => resolveExerciseLoadStep({
            muscleGroup: currentExercise?.muscleGroup,
            exerciseName: currentExercise?.name,
            config: currentLoadConfig,
            sessions: preloadedHistory,
            currentWeight: activeRefWeight,
        }),
        [currentExercise?.muscleGroup, currentExercise?.name, currentLoadConfig, preloadedHistory, activeRefWeight]
    );

    const priorBestScore = useMemo(() => {
        if (!Array.isArray(preloadedHistory) || preloadedHistory.length === 0) return null;
        const todayKey = mexicoCityDateStr();
        const priorSets = preloadedHistory
            .filter(s => s && s.date && mexicoCityDateStr(new Date(s.date)) !== todayKey)
            .flatMap(s => s.sets || [])
            .filter(Boolean);
        if (!priorSets.length) return null;
        return priorSets.reduce((best, s) => Math.max(best, estimate1RM(s)), 0);
    }, [preloadedHistory]);

    // Sugerencia por fila:
    // - Antes de completar ninguna: S1…Sn muestran la sugerencia entre sesiones (V2 hipertrofia)
    // - Tras completar con RIR: la siguiente incompleta usa autorregulación realista de hoy
    const suggestionByIndex = useMemo(() => {
        if (isAlreadyLogged || !currentExercise) return {};
        const completedToday = [];
        const map = {};
        let anyCompleted = false;

        for (let i = 0; i < sets.length; i++) {
            const s = sets[i];
            if (s.completed && s.weight && s.reps) {
                anyCompleted = true;
                const eff = effectiveSet({
                    weight: s.weight,
                    reps: s.reps,
                    weightRight: isUnilateral && s.weightR !== '' ? s.weightR : null,
                    repsRight: isUnilateral && s.repsR !== '' ? s.repsR : null,
                    rir: s.rir,
                    rpe: formRirToStoredRpe(s.rir)
                });
                completedToday.push({
                    weight: eff.weight,
                    reps: eff.reps,
                    rir: s.rir
                });
            }
        }

        if (!anyCompleted) {
            if (suggestion) {
                for (let i = 0; i < sets.length; i++) {
                    if (!sets[i].completed) map[i] = suggestion;
                }
            }
            return map;
        }

        for (let i = 0; i < sets.length; i++) {
            const s = sets[i];
            if (s.completed) continue;
            const sug = suggestHypertrophyNextSet(completedToday, {
                lo: repLo,
                hi: repHi,
                muscleGroup: currentExercise.muscleGroup,
                exerciseName: currentExercise.name,
                phase: phase,
                config: currentLoadConfig,
                historySessions: preloadedHistory
            });
            if (sug) map[i] = sug;
            break;
        }
        return map;
    }, [sets, isAlreadyLogged, isUnilateral, currentExercise, repLo, repHi, phase, currentLoadConfig, preloadedHistory, suggestion]);

    return { resolvedLoadStep, priorBestScore, suggestionByIndex };
}
