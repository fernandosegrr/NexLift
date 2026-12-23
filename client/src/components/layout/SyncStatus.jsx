import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getQueue, getQueueStorageError, removeQueueItem, subscribeQueueChange, updateQueueItem } from '../../services/offlineQueue';
import { readDrafts, subscribeDraftChange } from '../../services/workoutDrafts';
import { replayOfflineQueue, sendQueuedWrite } from '../../services/api';
import OperationStatus from './OperationStatus';
import OfflineStorageStatus from './OfflineStorageStatus';
import { syncReason, needsDecision, isWaiting } from '../../services/offlineSync';

const labels = {
    pending: 'Pendiente de sincronizar', syncing: 'Sincronizando', synced: 'Sincronizado y confirmado',
    temporary_error: 'Error temporal', paused: 'Pausado: requiere sesión', blocked: 'Bloqueado: requiere revisión', conflict: 'Conflicto: requiere revisión'
};
const operations = { logWorkout: 'entrenamiento', updateWorkoutSession: 'edición', logRestDay: 'descanso' };
function confirmation(item) {
    if (item.legacy) return 'Estos datos se guardaron sin cuenta asociada. ¿Son tuyos? Se enviarán con tu cuenta.';
    if (item.status === 'conflict') {
        return item.op === 'updateWorkoutSession'
            ? 'Se reemplazarán las series que hay ahora en el servidor por las de este dispositivo. ¿Continuar?'
            : 'El servidor ya tiene otra sesión de este ejercicio ese día. Se guardará como una segunda sesión. ¿Continuar?';
    }
    return 'Si borraste esa sesión o ya la volviste a registrar, mejor descártala. ¿Enviar?';
}
const status = item => !item.legacy && !needsDecision(item) && ['blocked', 'conflict'].includes(item.status) ? labels.pending
    : labels[item.status] || 'Requiere revisión';
function readState(ownerId) {
    try {
        const all = getQueue({ includeSynced: true });
        const drafts = readDrafts();
        return {
            items: all.filter(item => !item.legacy && item.ownerId === ownerId),
            legacyItems: all.filter(item => item.legacy && (item.ownerId == null || item.ownerId === ownerId)),
            drafts: drafts.filter(draft => !draft.legacy && draft.ownerId === ownerId),
            error: getQueueStorageError()
        };
    } catch (error) { return { items: [], legacyItems: [], drafts: [], error: error.message }; }
}
function download(data, name) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function SyncStatus() {
    return <><OfflineStorageStatus /><OperationStatus /><LegacySyncStatus /></>;
}
function LegacySyncStatus() {
    const { user } = useAuth();
    const [state, setState] = useState(() => readState(user?.id));
    useEffect(() => {
        const refresh = () => setState(readState(user?.id));
        refresh();
        const unsubscribe = subscribeQueueChange(refresh);
        const unsubscribeDraft = subscribeDraftChange(refresh);
        window.addEventListener('storage', refresh);
        return () => { unsubscribe(); unsubscribeDraft(); window.removeEventListener('storage', refresh); };
    }, [user?.id]);
    const pending = [...state.items.filter(item => item.status !== 'synced'), ...state.legacyItems];
    const needsReview = pending.some(item => item.status === 'paused' || (needsDecision(item) && !isWaiting(item)));
    const syncing = pending.some(item => item.status === 'syncing');
    const temporary = pending.some(item => item.status === 'temporary_error');
    if (!state.error && !pending.length) return null;
    const refreshAfter = promise => { void promise.catch(() => {}).finally(() => setState(readState(user?.id))); };
    const handleRetryItem = (item) => {
        updateQueueItem(item.id, { nextRetryAt: null });
        refreshAfter(replayOfflineQueue({ resumeAuth: true }));
    };
    const handleSendItem = (item) => {
        if (!window.confirm(confirmation(item))) return;
        refreshAfter(sendQueuedWrite(item.id, { force: item.status === 'conflict' }));
    };
    const handleDiscardItem = (item) => {
        if (!window.confirm('¿Descartar este elemento local pendiente? Los cambios no guardados se perderán.')) return;
        removeQueueItem(item.id);
        setState(readState(user?.id));
    };
    return (
        <details className="mb-3 border border-[var(--border)] rounded-xl p-3 text-xs">
            <summary className="cursor-pointer" aria-live="polite">
                {state.error ? 'Error de almacenamiento: revisa tus datos'
                    : needsReview ? 'Hay datos sin enviar que necesitan tu decisión'
                    : syncing ? 'Sincronizando: esperando confirmación'
                    : temporary ? 'Sin confirmar todavía: se reintentará automáticamente'
                    : `${pending.length} registros pendientes de enviar`}
            </summary>
            {state.error && <p role="alert" className="mt-2 text-red-400">{state.error}</p>}
            {!!pending.length && <p className="mt-2">Guardado en este dispositivo. Se envía solo al volver la conexión, sin duplicarse; los conflictos esperan tu decisión.</p>}
            <ul className="space-y-2 mt-2">
                {pending.map(item => (
                    <li key={item.id}>
                        <strong>{status(item)}</strong> · {item.originalDay || 'Sin fecha'} · {operations[item.op] || 'registro'}
                        <p>{syncReason(item)}</p>
                        {item.nextRetryAt && <p>Próximo intento: {new Date(item.nextRetryAt).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' })} (CDMX)</p>}
                        {item.remote && <details><summary>Ver versiones conservadas</summary><pre className="overflow-auto whitespace-pre-wrap">{JSON.stringify({ local: item.payload, remote: item.remote }, null, 2)}</pre></details>}
                        <div className="flex gap-4 mt-1">
                            {needsDecision(item) && !isWaiting(item) && (
                                <button type="button" className="min-h-11 underline text-[var(--primary)]" onClick={() => handleSendItem(item)}>
                                    {item.status === 'conflict' && !item.legacy ? 'Enviar de todos modos' : 'Enviar'}
                                </button>
                            )}
                            {!needsDecision(item) && ['temporary_error', 'paused'].includes(item.status) && (
                                <button type="button" className="min-h-11 underline text-[var(--primary)]" onClick={() => handleRetryItem(item)}>
                                    Reintentar
                                </button>
                            )}
                            <button type="button" className="min-h-11 underline text-red-400" onClick={() => handleDiscardItem(item)}>
                                Descartar
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
            <div className="flex flex-wrap gap-3 mt-3">
                {!!(state.items.length || state.legacyItems.length || state.drafts.length) && <button type="button" className="underline" onClick={() => download({ ownerId: user.id, operations: [...state.items, ...state.legacyItems], drafts: state.drafts }, 'nexlift-datos-locales.json')}>Exportar mis datos locales</button>}
                {pending.some(item => !needsDecision(item)) && <button type="button" className="underline" onClick={() => refreshAfter(replayOfflineQueue({ resumeAuth: true }))}>Enviar pendientes ahora</button>}
            </div>
        </details>
    );
}
