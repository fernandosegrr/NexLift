import { useEffect, useState } from 'react';
import { operationRuntime, operationsEnabled } from '../../services/api';
import { hasPendingWrite, subscribeQueueChange } from '../../services/offlineQueue';

export function usePendingSync({ currentExercise, ownerId, todayLogId, currentExerciseIdRef }) {
    // P3: ¿el ejercicio actual tiene una escritura offline pendiente de
    // sincronizar? Se re-evalúa al cambiar de ejercicio y cuando la cola cambia
    // (se encola algo nuevo al guardar sin red, o el replay la vacía al volver
    // la conexión) — nunca un poll, vía suscripción de offlineQueue.js.
    const [pendingSync, setPendingSync] = useState(false);
    useEffect(() => {
        // Sin ejercicio no hay nada pendiente.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (!currentExercise) { setPendingSync(false); return undefined; }
        const refresh = () => {
            try { setPendingSync(hasPendingWrite(currentExercise.id)); } catch { setPendingSync(true); }
            if (operationsEnabled) void operationRuntime().store.list(ownerId, { includeHistory: false }).then(items => {
                if (currentExerciseIdRef.current === currentExercise.id) setPendingSync(hasPendingWrite(currentExercise.id)
                    || items.some(item => !['confirmed', 'resolved_preserved'].includes(item.status) && (item.payload.exerciseId === currentExercise.id || item.payload.logId === todayLogId)));
            }).catch(() => setPendingSync(true));
        };
        refresh();
        const old = subscribeQueueChange(refresh);
        const next = operationsEnabled ? operationRuntime().store.subscribe(refresh) : () => {};
        return () => { old(); next(); };
    }, [currentExercise, ownerId, todayLogId, currentExerciseIdRef]);
    return pendingSync;
}
