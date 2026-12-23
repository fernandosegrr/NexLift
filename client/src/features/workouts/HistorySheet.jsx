import { History, X } from 'lucide-react';
import { Portal } from '../../components/ui/Portal';
import { storedRpeToFormRir } from '../../generated/training.js';

export default function HistorySheet({ history, exerciseName, onClose }) {
    return (
        <Portal>
        <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end animate-fade-in"
            onClick={onClose}
        >
            <div
                className="workout-sheet liquid-surface w-full max-h-[80vh] rounded-t-3xl overflow-hidden flex flex-col animate-slide-up"
                data-liquid-lens="sheet"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center justify-between p-5 border-b border-[var(--border)]">
                    <div>
                        <h3 className="font-bold text-lg text-[var(--text-primary)]">Historial</h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">{exerciseName}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 bg-[var(--bg-dark)] rounded-full hover:bg-[var(--border)] transition-colors active:scale-90"
                    >
                        <X size={20} className="text-[var(--text-secondary)]" />
                    </button>
                </div>

                <div className="p-4 overflow-y-auto overscroll-contain">
                    {history.length === 0 ? (
                        <div className="text-center py-16 flex flex-col items-center">
                            <History size={48} className="text-[var(--border)] mb-4" />
                            <p className="text-[var(--text-secondary)] font-medium">No hay registros previos</p>
                        </div>
                    ) : (
                        <div className="space-y-4 pb-8">
                            {history.map((log, i) => (
                                <div key={i} className="bg-[var(--bg-dark)]/50 p-4 rounded-2xl border border-[var(--border)]">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-sm font-bold text-[var(--text-secondary)] capitalize">
                                            {new Date(log.date).toLocaleDateString('es-ES', {
                                                weekday: 'short', day: 'numeric', month: 'short'
                                            })}
                                        </span>
                                        {i === 0 && (
                                            <span className="text-[10px] uppercase tracking-wider bg-[var(--primary)]/20 text-[var(--primary)] px-2 py-0.5 rounded-full font-bold">
                                                Último
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex gap-2 flex-wrap">
                                        {log.sets.map((s, j) => {
                                            const hasRight = s.repsRight != null || s.weightRight != null;
                                            const rir = storedRpeToFormRir(s.rpe);
                                            return (
                                                <div key={j} className="bg-[var(--bg-card)] px-3 py-1.5 rounded-lg border border-[var(--border)] flex items-baseline gap-1 shadow-sm">
                                                    {hasRight ? (
                                                        <span className="font-bold text-[var(--text-primary)] text-sm">
                                                            <span className="text-orange-400 text-[10px]">I </span>{s.weight}×{s.reps}
                                                            <span className="text-[var(--border)] mx-1">·</span>
                                                            <span className="text-orange-400 text-[10px]">D </span>{s.weightRight ?? s.weight}×{s.repsRight ?? s.reps}
                                                        </span>
                                                    ) : (
                                                        <>
                                                            <span className="font-bold text-[var(--text-primary)]">{s.weight}</span>
                                                            <span className="text-[10px] text-[var(--text-secondary)]">kg</span>
                                                            <span className="text-[var(--border)] mx-0.5">/</span>
                                                            <span className="font-bold text-[var(--text-primary)]">{s.reps}</span>
                                                            <span className="text-[10px] text-[var(--text-secondary)]">reps</span>
                                                        </>
                                                    )}
                                                    {rir != null && (
                                                        <span className="text-[9px] text-[var(--primary)] ml-1 font-bold">RIR{rir}</span>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
        </Portal>
    );
}
