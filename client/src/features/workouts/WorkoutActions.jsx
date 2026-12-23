import { ArrowRight, Save, Trophy } from 'lucide-react';

export default function WorkoutActions({ saving, isAlreadyLogged, hasValidSets, currentIndex, total, canFinish, onPrimary, onSkip, onFinish }) {
    return (
        <div className="mt-6 mb-4 space-y-2.5">
            <button
                type="button"
                onClick={onPrimary}
                disabled={saving || (!isAlreadyLogged && !hasValidSets)}
                data-liquid-lens={!isAlreadyLogged && hasValidSets ? 'pill' : undefined}
                className={`w-full py-4 rounded-full font-bold text-lg flex items-center justify-center gap-3 transition-all active:scale-[0.98] ${isAlreadyLogged
                    ? 'liquid-surface workout-pill-btn text-[var(--text-primary)]'
                    : saving
                        ? 'liquid-surface liquid-cta-primary opacity-80 cursor-wait'
                        : hasValidSets
                            ? 'liquid-surface liquid-cta-primary hover:brightness-110'
                            : 'bg-[var(--bg-card)] text-[var(--text-secondary)] opacity-50 cursor-not-allowed border border-[var(--border)] shadow-none'
                    }`}
            >
                {saving ? (
                    <>
                        <div className="animate-spin h-5 w-5 border-2 border-white/30 border-t-white rounded-full" />
                        <span>Guardando...</span>
                    </>
                ) : isAlreadyLogged ? (
                    currentIndex < total - 1 ? (
                        <>
                            <span>Siguiente ejercicio</span>
                            <ArrowRight size={22} />
                        </>
                    ) : (
                        <>
                            <Trophy size={22} />
                            <span>Finalizar</span>
                        </>
                    )
                ) : (
                    <>
                        <Save size={20} strokeWidth={2.5} />
                        <span>
                            {currentIndex < total - 1
                                ? 'Guardar y seguir'
                                : 'Guardar y finalizar'}
                        </span>
                    </>
                )}
            </button>

            {!isAlreadyLogged && !saving && (
                <button
                    type="button"
                    onClick={onSkip}
                    className="w-full py-3 rounded-2xl font-semibold text-sm text-[var(--text-secondary)] border border-[var(--border)] bg-[var(--bg-card)] hover:border-orange-500/40 hover:text-orange-400 transition-all active:scale-[0.98]"
                >
                    Saltar este ejercicio
                </button>
            )}

            {canFinish && !saving && (
                <button
                    type="button"
                    onClick={() => {
                        if (window.confirm('¿Terminar el entrenamiento con lo que ya hiciste?')) {
                            onFinish();
                        }
                    }}
                    className="w-full py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-white transition-colors"
                >
                    Terminar día con lo registrado
                </button>
            )}
        </div>
    );
}
