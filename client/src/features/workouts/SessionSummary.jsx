import { Trophy } from 'lucide-react';

export default function SessionSummary({ summary, onHome }) {
    return (
        <div className="min-h-[calc(100vh-80px)] max-w-lg mx-auto px-4 py-8 animate-fade-in">
            <div className="text-center mb-6">
                <div className="w-20 h-20 mx-auto bg-[var(--success)]/20 rounded-full flex items-center justify-center mb-4 ring-4 ring-[var(--success)]/10">
                    <Trophy size={40} className="text-[var(--success)]" />
                </div>
                <h2 className="text-2xl font-black text-[var(--text-primary)] mb-1">¡Entrenamiento listo!</h2>
                <p className="text-[var(--text-secondary)] text-sm capitalize">{summary.dayName}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-5">
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3 text-center">
                    <p className="text-2xl font-black text-[var(--success)] tabular-nums">{summary.doneCount}</p>
                    <p className="text-[10px] text-[var(--text-secondary)] uppercase">Hechos</p>
                </div>
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3 text-center">
                    <p className="text-2xl font-black text-orange-400 tabular-nums">{summary.skippedCount}</p>
                    <p className="text-[10px] text-[var(--text-secondary)] uppercase">Saltados</p>
                </div>
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3 text-center">
                    <p className="text-lg font-black text-[var(--primary)] tabular-nums leading-tight">
                        {Math.round(summary.totalVolume).toLocaleString('es')}
                    </p>
                    <p className="text-[10px] text-[var(--text-secondary)] uppercase">kg×reps</p>
                </div>
            </div>

            <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl divide-y divide-[var(--border)] mb-6">
                {summary.rows.map(row => (
                    <div key={row.id} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="font-semibold text-sm truncate">{row.name}</p>
                            {row.status === 'done' && row.setsCount != null && (
                                <p className="text-[11px] text-[var(--text-secondary)]">
                                    {row.setsCount} serie{row.setsCount === 1 ? '' : 's'}
                                    {row.volume != null ? ` · ${Math.round(row.volume).toLocaleString('es')} kg×r` : ''}
                                </p>
                            )}
                            {row.status === 'done' && row.setsCount == null && (
                                <p className="text-[11px] text-[var(--text-secondary)]">Completado hoy</p>
                            )}
                        </div>
                        <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full shrink-0 ${
                            row.status === 'done'
                                ? 'bg-[var(--success)]/15 text-[var(--success)]'
                                : row.status === 'skipped'
                                    ? 'bg-orange-500/15 text-orange-400'
                                    : 'bg-[var(--bg-dark)] text-[var(--text-secondary)]'
                        }`}>
                            {row.status === 'done' ? 'Hecho' : row.status === 'skipped' ? 'Saltado' : 'Pendiente'}
                        </span>
                    </div>
                ))}
            </div>

            <button
                type="button"
                onClick={onHome}
                className="w-full py-4 rounded-2xl font-bold text-lg bg-[var(--primary)] text-[var(--on-primary)] shadow-xl active:scale-[0.98]"
            >
                Volver al inicio
            </button>
        </div>
    );
}
