import { useCallback, useEffect, useRef } from 'react';
import { api } from '../../services/api';

// Returns the snapshot the screen must update whenever it loads rows that were
// already completed, so they are not taken for rows completed just now.
export function useRestOnSetCompletion({ sets, currentExercise, restTimer, exercises, currentIndex }) {
    // Descanso entre SERIES del mismo ejercicio: se dispara al marcar una serie
    // como completada (no al terminar el ejercicio completo). El timer visual es
    // la fuente principal; el push de respaldo se pide al backend en paralelo,
    // sin bloquear la UI si falla (no es crítico, solo un aviso de refuerzo).
    const triggerSetCompleted = useCallback(() => {
        if (!currentExercise) return;
        restTimer.start(currentExercise.restSeconds || 90);
        // Si esta era la última serie de este ejercicio, el descanso que empieza
        // ahora es en realidad para el ejercicio SIGUIENTE — el recordatorio debe
        // mencionar ese, no el actual (ej. terminar búlgaras y que avise "sigue con
        // femoral", no "sigue con búlgaras").
        const isLastSet = sets.every(s => s.completed);
        const nextExercise = isLastSet ? exercises[currentIndex + 1] : null;
        api.scheduleRestReminder(currentExercise.id, nextExercise?.name).catch(() => {});
    }, [currentExercise, restTimer, sets, exercises, currentIndex]);

    // Detecta cuándo una fila pasa a completada para disparar triggerSetCompleted.
    // Esto NO puede hacerse leyendo una variable seteada dentro del updater de
    // setSets(prev => ...) e inspeccionada justo después de llamarlo — React no
    // ejecuta ese updater de forma síncrona en ese punto, lo difiere a la fase de
    // render, así que esa variable seguiría teniendo su valor inicial. Comparar
    // contra el snapshot anterior en un efecto, que sí corre después de que React
    // confirma el estado nuevo, es la forma correcta.
    const prevSetsSnapshotRef = useRef({ exerciseId: null, sets: [] });
    useEffect(() => {
        const snapshot = prevSetsSnapshotRef.current;
        if (currentExercise && snapshot.exerciseId === currentExercise.id) {
            const justCompletedSomeSet = sets.some((s, i) => !snapshot.sets[i]?.completed && s.completed);
            if (justCompletedSomeSet) triggerSetCompleted();
        }
        prevSetsSnapshotRef.current = { exerciseId: currentExercise?.id ?? null, sets };
    }, [sets, currentExercise, triggerSetCompleted]);
    return prevSetsSnapshotRef;
}
