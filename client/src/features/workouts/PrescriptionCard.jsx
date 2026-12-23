import { Sparkles } from 'lucide-react';
import { storedRpeToFormRir } from '../../generated/training.js';
import { estimate1RM } from './form';
import { PHASE_BANNER } from './phaseBanner';
import WarmupCalculator from './WarmupCalculator';

// Prescripción unificada arriba de la serie 1.
export default function PrescriptionCard({ isAlreadyLogged, suggestion, suggestionByIndex, lastSession, previousBest, phase, resolvedLoadStep, onApplySet, onApplyAll }) {
    if (isAlreadyLogged || !(suggestion || Object.values(suggestionByIndex).some(s => s?.source === 'intra') || lastSession || previousBest)) return null;
    const intraEntry = Object.entries(suggestionByIndex).find(([, val]) => val?.source === 'intra');
    const activePresc = intraEntry ? { index: Number(intraEntry[0]), ...intraEntry[1] } : suggestion ? { index: 0, ...suggestion } : null;
    return (
        <section className="mb-3 bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-3 space-y-2">
            {activePresc ? (
                <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--primary)] uppercase tracking-wide">
                            <Sparkles size={12} aria-hidden />
                            <span>{activePresc.source === 'intra' ? `Siguiente (Serie ${activePresc.index + 1})` : 'Prescripción de hoy'}</span>
                        </div>
                        <p className="text-base font-extrabold text-[var(--text-primary)] tabular-nums mt-0.5">
                            {activePresc.source === 'intra'
                                ? `Objetivo: ${activePresc.weight} kg × ${activePresc.reps}`
                                : `Sugerido: ${activePresc.weight} kg × ${activePresc.reps}`}
                        </p>
                        {activePresc.rationale && (
                            <p className="text-xs text-[var(--text-secondary)] leading-snug mt-0.5">
                                {activePresc.rationale}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => activePresc.source === 'intra' ? onApplySet(activePresc.index, activePresc) : onApplyAll()}
                        className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--primary)]/15 border border-[var(--primary)]/35 text-xs font-bold text-[var(--primary)] active:scale-95 transition-transform"
                    >
                        {activePresc.source === 'intra' ? `Aplicar S${activePresc.index + 1}` : 'Aplicar'}
                    </button>
                </div>
            ) : null}

            <details className="group border-t border-[var(--border)]/70 pt-2">
                <summary className="cursor-pointer flex items-center justify-between text-xs text-[var(--text-secondary)] font-semibold select-none min-h-[34px] list-none [&::-webkit-details-marker]:hidden">
                    <span>Última sesión, mejor marca y calentamiento</span>
                    <span className="text-[10px] opacity-80 group-open:hidden">ver más</span>
                </summary>
                <div className="pt-2 space-y-2">
                    {phase && PHASE_BANNER[phase] && (
                        <p className={`text-xs ${PHASE_BANNER[phase].descClass}`}>
                            {PHASE_BANNER[phase].desc}
                        </p>
                    )}
                    {lastSession?.sets?.length > 0 && (
                        <div className="bg-[var(--bg-dark)]/60 border border-[var(--border)] rounded-xl px-3 py-2">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--text-secondary)] mb-1.5">
                                Última sesión
                                <span className="font-medium normal-case tracking-normal ml-1 opacity-80">
                                    · {new Date(lastSession.date).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}
                                </span>
                            </p>
                            <div className="flex gap-1.5 flex-wrap">
                                {lastSession.sets.map((s, idx) => {
                                    const rir = storedRpeToFormRir(s.rpe);
                                    const unilateralLabel = s.weightRight != null || s.repsRight != null
                                        ? `I ${s.weight}×${s.reps} · D ${s.weightRight ?? s.weight}×${s.repsRight ?? s.reps}`
                                        : `${s.weight}×${s.reps}`;
                                    return (
                                        <span
                                            key={idx}
                                            className="text-[11px] font-mono font-semibold bg-[var(--bg-card)] border border-[var(--border)] px-2 py-1 rounded-lg tabular-nums"
                                        >
                                            {unilateralLabel}{rir != null ? ` · RIR${rir}` : ''}
                                        </span>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                    {previousBest && (
                        <div className="flex items-center justify-between text-xs bg-[var(--bg-dark)]/40 border border-[var(--border)] rounded-xl px-3 py-2">
                            <span className="text-[var(--text-secondary)] font-semibold">Mejor marca histórica</span>
                            <span className="font-bold tabular-nums text-[var(--text-primary)]">{previousBest.weight} kg × {previousBest.reps}</span>
                        </div>
                    )}
                    <WarmupCalculator
                        workingWeight={suggestion?.weight || lastSession?.sets?.[0]?.weight || 0}
                        base1RM={(suggestion || previousBest) ? estimate1RM(suggestion || previousBest) : 0}
                        increment={resolvedLoadStep.step}
                        availableLoads={resolvedLoadStep.availableLoads}
                    />
                </div>
            </details>
        </section>
    );
}
