import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getQueue, getQueueStorageError, removeQueueItem, subscribeQueueChange, updateQueueItem } from '../../services/offlineQueue';
import { readDrafts, subscribeDraftChange } from '../../services/workoutDrafts';
import { replayOfflineQueue } from '../../services/api';
import OperationStatus from './OperationStatus';
import OfflineStorageStatus from './OfflineStorageStatus';
import { syncReason } from '../../services/offlineSync';

const labels = {
    pending: 'Pendiente de sincronizar', syncing: 'Sincronizando', synced: 'Sincronizado y confirmado',
    temporary_error: 'Error temporal', paused: 'Pausado: requiere sesión', blocked: 'Bloqueado: requiere revisión', conflict: 'Conflicto: requiere revisión'
};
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
    const needsReview = pending.some(item => ['blocked', 'conflict', 'paused'].includes(item.status));
    const syncing = pending.some(item => item.status === 'syncing');
    const temporary = pending.some(item => item.status === 'temporary_error');
    if (!state.error && !pending.length) return null;
    const handleRetryItem = (item) => {
        if (!item.legacy) {
            updateQueueItem(item.id, { status: 'pending', nextRetryAt: null });
        }
        void replayOfflineQueue().catch(() => setState(readState(user?.id)));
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
                    : needsReview ? 'Datos locales bloqueados o en conflicto: requieren revisión'
                    : syncing ? 'Sincronizando: esperando confirmación'
                    : temporary ? 'Error temporal: datos locales conservados'
                    : `${pending.length} registros locales pendientes de confirmar`}
            </summary>
            {state.error && <p role="alert" className="mt-2 text-red-400">{state.error}</p>}
            {!!pending.length && <p className="mt-2">Guardado local no significa guardado en el servidor. Los bloqueos y conflictos requieren revisión; no se reenviarán automáticamente.</p>}
            <ul className="space-y-2 mt-2">
                {pending.map(item => (
                    <li key={item.id}>
                        <strong>{labels[item.status] || 'Requiere revisión'}</strong> · {item.originalDay || 'Legacy'} · {item.op || 'registro'}
                        <p>{syncReason(item)}</p>
                        {item.nextRetryAt && <p>Próxima consulta: {new Date(item.nextRetryAt).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' })} (CDMX)</p>}
                        {item.remote && <details><summary>Ver versiones conservadas</summary><pre className="overflow-auto whitespace-pre-wrap">{JSON.stringify({ local: item.payload, remote: item.remote }, null, 2)}</pre></details>}
                        <div className="flex gap-3 mt-1">
                            {!item.legacy && ['blocked', 'conflict', 'temporary_error', 'paused'].includes(item.status) && (
                                <button type="button" className="underline text-[var(--primary)]" onClick={() => handleRetryItem(item)}>
                                    Reintentar
                                </button>
                            )}
                            <button type="button" className="underline text-red-400" onClick={() => handleDiscardItem(item)}>
                                Descartar
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
            <div className="flex flex-wrap gap-3 mt-3">
                {!!(state.items.length || state.legacyItems.length || state.drafts.length) && <button type="button" className="underline" onClick={() => download({ ownerId: user.id, operations: [...state.items, ...state.legacyItems], drafts: state.drafts }, 'nexlift-datos-locales.json')}>Exportar mis datos locales</button>}
                {pending.some(item => ['temporary_error', 'pending', 'paused'].includes(item.status)) && <button type="button" className="underline" onClick={() => { void replayOfflineQueue().catch(() => setState(readState(user?.id))); }}>Comprobar estado sin sobrescribir</button>}
            </div>
        </details>
    );
}
