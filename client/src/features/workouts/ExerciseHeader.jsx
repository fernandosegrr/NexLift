import { AlertTriangle, ChevronLeft, ChevronRight, SlidersHorizontal, Target } from 'lucide-react';
import { PHASE_BANNER } from './phaseBanner';

export default function ExerciseHeader({ currentExercise, currentIndex, total, phase, pendingSync, isAlreadyLogged, isUnilateral, resolvedLoadStep, goalTarget, onSelect, onToggleUnilateral, onConfigureLoadStep }) {
    return (
        <div className="workout-title-panel">
            <div className="flex items-center justify-between gap-2 mb-1">
                <button
                    type="button"
                    onClick={() => onSelect(currentIndex - 1)}
                    disabled={currentIndex === 0}
                    aria-label="Ejercicio anterior"
                    className="workout-pill-btn liquid-surface p-2 min-w-[44px] min-h-[44px] text-[var(--text-primary)] disabled:opacity-25 flex items-center justify-center active:scale-90 transition-transform"
                    data-liquid-lens="pill"
                >
                    <ChevronLeft size={21} />
                </button>
                <h1 className="workout-title flex-1 min-w-0">
                    {currentExercise?.name || 'Ejercicio'}
                </h1>
                <button
                    type="button"
                    onClick={() => onSelect(currentIndex + 1)}
                    disabled={currentIndex === total - 1}
                    aria-label="Ejercicio siguiente"
                    className="workout-pill-btn liquid-surface p-2 min-w-[44px] min-h-[44px] text-[var(--text-primary)] disabled:opacity-25 flex items-center justify-center active:scale-90 transition-transform"
                    data-liquid-lens="pill"
                >
                    <ChevronRight size={21} />
                </button>
            </div>
            <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2.5">
                {currentIndex + 1} / {total}
                <span className="mx-1.5 opacity-40">·</span>
                Meta {currentExercise?.targetSets}×{currentExercise?.targetReps}
            </p>

            {!!currentExercise?.note && (
                <div className="mx-1 mb-2 text-left bg-[var(--primary)]/10 border border-[var(--primary)]/25 rounded-xl px-3 py-2 flex gap-2">
                    <span className="text-sm shrink-0" aria-hidden>💡</span>
                    <p className="text-xs text-[var(--text-primary)]/90 leading-snug font-medium">
                        {currentExercise.note}
                    </p>
                </div>
            )}

            {pendingSync && (
                <div className="flex justify-center mb-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--warning)] bg-[var(--warning)]/10 px-3 py-1.5 rounded-full border border-[var(--warning)]/30">
                        <AlertTriangle size={12} aria-hidden />
                        <span>Guardado local — pendiente</span>
                    </div>
                </div>
            )}

            <div className="flex items-center justify-center gap-2 flex-wrap">
                <button
                    type="button"
                    disabled={isAlreadyLogged}
                    onClick={onToggleUnilateral}
                    aria-pressed={isUnilateral}
                    data-liquid-lens="pill"
                    className={`workout-pill-btn liquid-surface min-h-[44px] px-4 py-1.5 text-xs font-bold transition-transform active:scale-95 disabled:opacity-50 ${isUnilateral
                        ? 'text-orange-300'
                        : 'text-[var(--text-primary)]/90'
                    }`}
                >
                    <span>{isUnilateral ? 'Unilateral' : 'Bilateral'}</span>
                </button>
                {currentExercise && (
                    <button
                        type="button"
                        disabled={isAlreadyLogged}
                        onClick={onConfigureLoadStep}
                        aria-label="Configurar salto de peso"
                        data-liquid-lens="pill"
                        className="workout-pill-btn liquid-surface min-h-[44px] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)]/90 inline-flex items-center gap-1.5 transition-transform active:scale-95 disabled:opacity-50"
                    >
                        <SlidersHorizontal size={13} className="text-[var(--primary)]" aria-hidden />
                        <span>
                            {resolvedLoadStep.source === 'available-loads'
                                ? `Placas (${resolvedLoadStep.availableLoads.length})`
                                : `±${resolvedLoadStep.step} kg`}
                        </span>
                    </button>
                )}
                {goalTarget && !goalTarget.planExhausted && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--primary)] bg-[var(--primary)]/10 border border-[var(--primary)]/25 px-2.5 py-1.5 rounded-full">
                        <Target size={12} aria-hidden />
                        {goalTarget.achieved
                            ? 'Objetivo ✓'
                            : `${goalTarget.weight}kg×${goalTarget.reps} · s${goalTarget.week}/${goalTarget.totalWeeks}`}
                    </span>
                )}
                {phase && PHASE_BANNER[phase] && (
                    <span className={`text-[10px] font-bold px-2.5 py-1.5 rounded-full border ${PHASE_BANNER[phase].wrapperClass} ${PHASE_BANNER[phase].titleClass}`}>
                        {PHASE_BANNER[phase].title}
                    </span>
                )}
            </div>
        </div>
    );
}
