import { useCallback, useState } from 'react';
import { usePreparedDraft } from '../../storage/usePreparedDraft';
import { indexedStorageEnabled } from '../../storage/runtime';

// Drafts are account/day scoped. Legacy and earlier-day drafts remain available
// for explicit recovery in the synchronization panel; they are never auto-loaded.
export function useWorkoutPersistence(dayId, ownerId) {
    const store = usePreparedDraft('workout', dayId, ownerId);
    const [initial] = useState(() => {
        try { return { data: store.load() || {}, error: null }; }
        catch (error) { return { data: {}, error: error.message }; }
    });
    const [workoutData, setWorkoutData] = useState(initial.data.workoutData || {});
    const [sessionBases, setSessionBases] = useState(initial.data.sessionBases || {});
    const [dayContext, setDayContext] = useState(initial.data.dayContext || null);
    const [exerciseModes, setExerciseModes] = useState(initial.data.exerciseModes || {});
    const [completedExerciseIds, setCompletedExerciseIds] = useState(initial.data.completedExerciseIds || []);
    const [skippedExerciseIds, setSkippedExerciseIds] = useState(initial.data.skippedExerciseIds || []);
    const [persistenceError, setPersistenceError] = useState(initial.error);
    const saveToStorage = useCallback(async (data, completed, skipped = []) => {
        try {
            if (initial.error) throw new Error(initial.error);
            await store.save({ workoutData: data, completedExerciseIds: completed, skippedExerciseIds: skipped, sessionBases,
                ...(indexedStorageEnabled ? { dayContext, exerciseModes } : {}) });
            setPersistenceError(null);
            return true;
        } catch (error) {
            setPersistenceError(`No se pudo guardar el borrador: ${error.message}. Copia tus datos antes de salir.`);
            return false;
        }
    }, [store, initial.error, sessionBases, dayContext, exerciseModes]);
    return { workoutData, setWorkoutData, completedExerciseIds, setCompletedExerciseIds,
        skippedExerciseIds, setSkippedExerciseIds, saveToStorage,
        persistenceError, originalDay: store.originalDay, sessionBases, setSessionBases, dayContext, setDayContext, exerciseModes, setExerciseModes };
}
