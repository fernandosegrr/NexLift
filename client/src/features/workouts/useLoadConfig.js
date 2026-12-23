// Plate steps per exercise and the dialog that edits them.
import { useCallback, useState } from 'react';
import { api } from '../../services/api';
import { canonicalExerciseKey } from '../../utils/exerciseName';

export function useLoadConfig({ currentExercise, exercises, userId, toast }) {
    const [configByExerciseId, setConfigByExerciseId] = useState({});
    const [showLoadStepModal, setShowLoadStepModal] = useState(false);
    const [savingLoadConfig, setSavingLoadConfig] = useState(false);

    const handleSaveLoadConfig = useCallback(async ({ increment, availableLoads }) => {
        if (!currentExercise?.id) return;
        setSavingLoadConfig(true);
        const prev = configByExerciseId[currentExercise.id];
        const payload = {
            directMuscle: prev?.directMuscle ?? null,
            secondaryMuscles: Array.isArray(prev?.secondaryMuscles) ? prev.secondaryMuscles : [],
            indirectWeight: prev?.indirectWeight ?? 0.5,
            equipment: prev?.equipment ?? null,
            increment,
            availableLoads
        };
        const canonKey = canonicalExerciseKey(currentExercise.name);
        const applyConfigLocally = (savedObj) => {
            setConfigByExerciseId(curr => {
                const next = { ...curr, [currentExercise.id]: savedObj };
                for (const ex of exercises) {
                    if (canonicalExerciseKey(ex.name) === canonKey) next[ex.id] = savedObj;
                }
                return next;
            });
            try {
                localStorage.setItem(`nexlift_load_step:${userId}:${canonKey}`, JSON.stringify(savedObj));
            } catch { /* ignore */ }
        };
        try {
            const saved = await api.saveExerciseLoadConfig(currentExercise.id, payload);
            applyConfigLocally(saved);
            setShowLoadStepModal(false);
            toast.success(
                availableLoads.length
                    ? `Placas guardadas (${availableLoads.length} cargas)`
                    : increment != null
                        ? `Salto actualizado a ±${increment} kg`
                        : 'Salto automático activado'
            );
        } catch (err) {
            if (err?.status === 404 || err?.isNetworkError) {
                applyConfigLocally(payload);
                setShowLoadStepModal(false);
                toast.success(
                    availableLoads.length
                        ? `Placas guardadas en este dispositivo (${availableLoads.length})`
                        : increment != null
                            ? `Salto guardado a ±${increment} kg`
                            : 'Salto automático activado'
                );
            } else {
                toast.error(err?.message || 'No se pudo guardar el salto de peso');
            }
        } finally {
            setSavingLoadConfig(false);
        }
    }, [currentExercise?.id, currentExercise?.name, configByExerciseId, toast, userId, exercises]);

    return { configByExerciseId, setConfigByExerciseId, showLoadStepModal, setShowLoadStepModal, savingLoadConfig, handleSaveLoadConfig };
}
