// Everything the user can do to the rows of the form.
import { useCallback, useState } from 'react';
import { api } from '../../services/api';

export function useSetEditing({ sets, setSets, isAlreadyLogged, isUnilateral, currentExercise, phase, suggestion, toast }) {
    const updateSet = useCallback((index, field, value) => {
        if (isAlreadyLogged) return;
        // Solo rellena datos — NO marca completed ni arranca descanso.
        // Completar es exclusivo del botón ✓ (toggleComplete).
        if ((field === 'weight' || field === 'reps' || field === 'weightR' || field === 'repsR')
            && value && parseFloat(value) < 0) return;
        setSets(prev => {
            const updated = [...prev];
            updated[index] = { ...updated[index], [field]: value };
            return updated;
        });
    }, [isAlreadyLogged, setSets]);

    // Modal RIR obligatorio al marcar serie completa sin RIR
    const [rirPrompt, setRirPrompt] = useState(null); // { index } | null

    const markSetCompleted = useCallback((index, withRir = null) => {
        if (isAlreadyLogged) return;
        setSets(prev => {
            const updated = [...prev];
            const cur = updated[index];
            if (!cur) return prev;
            updated[index] = {
                ...cur,
                completed: true,
                ...(withRir != null ? { rir: withRir } : {})
            };
            return updated;
        });
        if (navigator.vibrate) navigator.vibrate(50);
    }, [isAlreadyLogged, setSets]);

    const toggleComplete = useCallback((index) => {
        if (isAlreadyLogged) return;
        const s = sets[index];
        if (!s) return;
        if (s.completed) {
            // Desmarcar: no pide RIR
            setSets(prev => {
                const updated = [...prev];
                updated[index] = { ...updated[index], completed: false };
                return updated;
            });
            return;
        }
        if (!s.weight || !s.reps) {
            toast.error('Pon peso y reps antes de marcar la serie');
            return;
        }
        if (isUnilateral && (!s.weightR || !s.repsR)) {
            toast.error('Completa ambos lados (izq y der)');
            return;
        }
        // RIR obligatorio: si no lo eligió, abrimos pregunta
        if (s.rir == null) {
            setRirPrompt({ index });
            return;
        }
        markSetCompleted(index);
    }, [isAlreadyLogged, isUnilateral, toast, sets, markSetCompleted, setSets]);

    const answerRirPrompt = useCallback((rir) => {
        if (!rirPrompt) return;
        const { index } = rirPrompt;
        setRirPrompt(null);
        markSetCompleted(index, rir);
    }, [rirPrompt, markSetCompleted]);

    const setRIR = useCallback((index, rir) => {
        if (isAlreadyLogged) return;
        updateSet(index, 'rir', rir);
    }, [isAlreadyLogged, updateSet]);

    // Las sugerencias (entre sesiones e intra-sesión) se muestran en el chip "Sugerido"
    // de cada fila para aplicarlas en 1 toque sin rellenar ni bloquear series vacías.

    const applySetSuggestion = useCallback((index, sug) => {
        if (isAlreadyLogged || !sug) return;
        setSets(prev => {
            const next = [...prev];
            if (!next[index] || next[index].completed) return prev;
            const filled = {
                ...next[index],
                weight: String(sug.weight),
                reps: String(sug.reps)
            };
            if (isUnilateral) {
                filled.weightR = String(sug.weight);
                filled.repsR = String(sug.reps);
            }
            next[index] = filled;
            return next;
        });
        toast.success(`${sug.weight} kg × ${sug.reps}`);
        if (currentExercise?.id) {
            api.logSuggestionApplied(currentExercise.id, sug.weight, sug.reps, phase).catch(() => {});
        }
    }, [isAlreadyLogged, isUnilateral, toast, currentExercise, phase, setSets]);

    const copyWeightToAll = useCallback(() => {
        if (isAlreadyLogged || !sets[0]?.weight) return;
        setSets(prev => prev.map(s => (s.completed ? s : {
            ...s,
            weight: prev[0].weight,
            ...(isUnilateral && prev[0].weightR ? { weightR: prev[0].weightR } : {})
        })));
        toast.success('Peso copiado a las series pendientes');
    }, [isAlreadyLogged, sets, toast, isUnilateral, setSets]);

    const applySuggestion = useCallback(() => {
        if (isAlreadyLogged || !suggestion) return;
        const emptyCount = sets.filter(s => !s.weight && !s.reps).length;
        if (emptyCount === 0) {
            toast.info('No hay series vacías que rellenar');
            return;
        }
        const w = suggestion.weight.toString();
        const r = suggestion.reps.toString();
        setSets(prev => prev.map(s => {
            if (s.weight || s.reps) return s;
            const next = { ...s, weight: w, reps: r };
            if (isUnilateral) { next.weightR = w; next.repsR = r; }
            return next;
        }));
        toast.success(emptyCount === 1 ? 'Sugerencia aplicada' : `Sugerencia en ${emptyCount} series`);
        api.logSuggestionApplied(currentExercise.id, suggestion.weight, suggestion.reps, phase).catch(() => {});
    }, [isAlreadyLogged, suggestion, isUnilateral, toast, currentExercise, phase, sets, setSets]);

    return { updateSet, toggleComplete, setRIR, rirPrompt, setRirPrompt, answerRirPrompt, applySetSuggestion, copyWeightToAll, applySuggestion };
}
