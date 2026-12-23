import { useEffect, useRef, useState } from 'react';
import { api } from '../../services/api';
import { deriveHypertrophyHistory } from './history';

// Hook para gestión de historial de ejercicio (mejor marca previa + sugerencia).
// `preloadedHistory`: si el padre ya trajo el historial en batch (fetchDay), se
// usa directo y se evita un round-trip. Si es undefined, hace fetch propio
// (p.ej. tras invalidar el caché al guardar).
export function useExerciseHistory(exerciseId, targetReps, muscleGroup, phase, exerciseName, preloadedHistory, loadConfig = null) {
    const [previousBest, setPreviousBest] = useState(null);
    const [suggestion, setSuggestion] = useState(null);
    const [loading, setLoading] = useState(false);
    const [goalSessions, setGoalSessions] = useState([]);
    const [lastSession, setLastSession] = useState(null);
    const currentRequestRef = useRef(null);

    useEffect(() => {
        // Reset derived remote history when the selected exercise changes, never the workout draft.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPreviousBest(null);
        setSuggestion(null);
        setGoalSessions([]);
        setLastSession(null);
        if (!exerciseId) return;

        const requestId = Symbol(exerciseId);
        currentRequestRef.current = requestId;

        function apply(history) {
            if (currentRequestRef.current !== requestId) return;
            const derived = deriveHypertrophyHistory(history, targetReps, muscleGroup, phase, exerciseName, loadConfig);
            setPreviousBest(derived.previousBest);
            setSuggestion(derived.suggestion);
            setGoalSessions(derived.goalSessions);
            setLastSession(derived.lastSession);
            setLoading(false);
        }

        // Caché del día disponible (incluso array vacío = "sin historial, no refetch")
        if (preloadedHistory !== undefined) {
            setLoading(false);
            apply(preloadedHistory);
            return;
        }

        setLoading(true);
        (async () => {
            try {
                const history = await api.getExerciseHistory(exerciseId);
                apply(history);
            } catch {
                if (currentRequestRef.current === requestId) {
                    setPreviousBest(null);
                    setSuggestion(null);
                    setGoalSessions([]);
                    setLastSession(null);
                    setLoading(false);
                }
            }
        })();
        return () => { if (currentRequestRef.current === requestId) currentRequestRef.current = null; };
    }, [exerciseId, targetReps, muscleGroup, phase, exerciseName, preloadedHistory, loadConfig]);

    return { previousBest, suggestion, loading, goalSessions, lastSession };
}
