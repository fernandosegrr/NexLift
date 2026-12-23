import { useEffect } from 'react';
import { api, operationsEnabled } from '../../services/api';
import { findTodayLog } from './form';

export function useRemoteCommitRefresh({ exercises, setHistoryByExerciseId, setTodayLogId, currentExerciseIdRef }) {
    // Algo en cola llegó al servidor con la pantalla abierta: el historial en
    // memoria no lo tiene y el ejercicio se vería vacío.
    useEffect(() => {
        if (operationsEnabled || !exercises.length) return undefined;
        let live = true;
        const refresh = async () => {
            const pairs = await Promise.all(exercises.map(async ex =>
                [ex.id, await api.getExerciseHistory(ex.id).catch(() => null)]));
            if (!live) return;
            const fresh = Object.fromEntries(pairs.filter(([, history]) => Array.isArray(history)));
            setHistoryByExerciseId(prev => ({ ...prev, ...fresh }));
            // Si el formulario abierto ya existe en el servidor, guardar lo edita.
            const log = findTodayLog(fresh[currentExerciseIdRef.current]);
            if (log) setTodayLogId(log.id);
        };
        window.addEventListener('nexlift-remote-commit', refresh);
        return () => { live = false; window.removeEventListener('nexlift-remote-commit', refresh); };
    }, [exercises, setHistoryByExerciseId, setTodayLogId, currentExerciseIdRef]);
}
