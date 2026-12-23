import { ArrowLeft, History } from 'lucide-react';

export default function WorkoutTopBar({ dayName, exercises, currentIndex, completedExerciseIds, skippedExerciseIds, onBack, onSelect, onHistory }) {
    return (
        <div className="workout-topbar liquid-surface" data-liquid-lens="bar">
            <button type="button" onClick={onBack} aria-label="Volver" className="workout-topbar-btn">
                <ArrowLeft size={19} />
            </button>
            <div className="flex flex-col items-center min-w-0 px-2">
                <span className="text-[10px] font-bold text-[var(--text-primary)]/85 uppercase tracking-widest truncate max-w-[12rem]">
                    {dayName}
                </span>
                <div className="flex gap-0.5 mt-0.5 items-center" role="tablist" aria-label="Ejercicios del día">
                    {exercises.map((ex, i) => {
                        const done = completedExerciseIds.includes(ex.id);
                        const skipped = skippedExerciseIds.includes(ex.id);
                        return (
                        <button
                            key={ex.id || i}
                            type="button"
                            role="tab"
                            aria-selected={i === currentIndex}
                            aria-label={`Ejercicio ${i + 1}: ${ex.name}${done ? ' (completado)' : skipped ? ' (saltado)' : ''}`}
                            onClick={() => onSelect(i)}
                            className={`min-h-[24px] min-w-[24px] flex items-center justify-center rounded-full transition-all active:scale-90 ${
                                i === currentIndex ? 'px-1' : ''
                            }`}
                        >
                            <span className={`rounded-full block transition-all ${
                                i === currentIndex ? 'w-5 h-2 bg-[#e2d4ff] shadow-[0_0_8px_rgba(226,212,255,0.55)]'
                                : done ? 'w-2 h-2 bg-[var(--success)]'
                                : skipped ? 'w-2 h-2 bg-orange-500/70'
                                : 'w-2 h-2 bg-white/25'
                            }`} />
                        </button>
                        );
                    })}
                </div>
            </div>
            <button type="button" onClick={onHistory} aria-label="Historial del ejercicio" className="workout-topbar-btn text-[var(--text-primary)]/85">
                <History size={19} />
            </button>
        </div>
    );
}
