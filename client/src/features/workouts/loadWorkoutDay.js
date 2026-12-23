// The routine day with the history and plate steps of every exercise, or null.
import { api } from '../../services/api';
import { canonicalExerciseKey } from '../../utils/exerciseName';

export async function loadWorkoutDay(dayId, ownerId) {
    const routines = await api.getRoutines();
    for (const routine of routines) {
        const day = (routine.days || []).find(d => d.id === dayId);
        if (!day) continue;

        const exercises = Array.isArray(day.exercises) ? day.exercises : [];

        // Batch de historiales y configs reales sin 404 por ejercicio
        const [pairs, remoteLoadConfigs] = await Promise.all([
            Promise.all(
                exercises.map(async (ex) => {
                    try {
                        const h = await api.getExerciseHistory(ex.id);
                        return [ex.id, Array.isArray(h) ? h : []];
                    } catch {
                        return [ex.id, []];
                    }
                })
            ),
            api.getExerciseLoadConfigs().catch(() => ({ configs: {}, byName: {} })),
        ]);
        const map = Object.fromEntries(pairs);
        const resolvedConfigs = Object.fromEntries(exercises.map((ex) => {
            const nameKey = ex.name?.trim().toLowerCase();
            const remoteCfg = remoteLoadConfigs?.configs?.[ex.id] || (nameKey ? remoteLoadConfigs?.byName?.[nameKey] : null);
            if (remoteCfg) return [ex.id, remoteCfg];
            try {
                const canonKey = canonicalExerciseKey(ex.name);
                const scoped = localStorage.getItem(`nexlift_load_step:${ownerId}:${canonKey}`)
                    || localStorage.getItem(`nexlift_load_step:${ex.id}`);
                return [ex.id, scoped ? JSON.parse(scoped) : null];
            } catch {
                return [ex.id, null];
            }
        }));
        return {
            configs: resolvedConfigs,
            day: { exercises, dayName: day.dayName || '', phase: routine.phase || null, historyByExerciseId: map },
        };
    }
    return null;
}
