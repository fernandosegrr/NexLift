import { Check, X } from 'lucide-react';
import { Portal } from '../../components/ui/Portal';

// Cápsula Liquid Glass sobre la barra inferior.
export default function RestTimerPill({ restTimer }) {
    if (restTimer.secondsLeft === null) return null;
    return (
        <Portal>
        <div className="workout-timer">
            <div
                className={`workout-timer-pill liquid-surface${restTimer.isDone ? ' workout-timer-pill--done' : ''}`}
                data-liquid-lens="pill"
            >
                {restTimer.isDone ? (
                    <>
                        <Check size={16} strokeWidth={3} aria-hidden />
                        <span className="font-bold text-sm">¡Listo para la siguiente serie!</span>
                    </>
                ) : (
                    <>
                        <button
                            type="button"
                            onClick={() => restTimer.adjust(-15)}
                            aria-label="Restar 15 segundos"
                            className="px-2 py-1 text-[11px] font-bold rounded-full bg-white/10 hover:bg-white/20 active:scale-90 tabular-nums"
                        >
                            -15s
                        </button>
                        <span className="font-bold text-lg tabular-nums leading-none" role="timer">
                            {Math.floor(restTimer.secondsLeft / 60)}:{String(restTimer.secondsLeft % 60).padStart(2, '0')}
                        </span>
                        <button
                            type="button"
                            onClick={() => restTimer.adjust(30)}
                            aria-label="Sumar 30 segundos"
                            className="px-2 py-1 text-[11px] font-bold rounded-full bg-white/10 hover:bg-white/20 active:scale-90 tabular-nums"
                        >
                            +30s
                        </button>
                    </>
                )}
                <button
                    type="button"
                    onClick={restTimer.stop}
                    aria-label="Cerrar temporizador de descanso"
                    className="p-2 min-w-[40px] min-h-[40px] rounded-full hover:bg-white/10 transition-colors active:scale-90 flex items-center justify-center"
                >
                    <X size={16} />
                </button>
            </div>
        </div>
        </Portal>
    );
}
