import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { Portal } from '../../components/ui/Portal';

const PRESETS = [
    { step: 2, label: '2 kg', hint: 'Mancuernas' },
    { step: 2.27, label: '2.3 kg', hint: 'Polea (5 lb)' },
    { step: 4, label: '4 kg', hint: 'Máquina' },
    { step: 5, label: '5 kg', hint: 'Barra (2.5×2)' },
    { step: 7, label: '7 kg', hint: 'Polea grande' },
    { step: 10, label: '10 kg', hint: 'Prensa / hack' },
];

const SOURCE_TEXT = {
    'available-loads': 'Placas exactas configuradas',
    configured: 'Salto configurado para este ejercicio',
    'history-inferred': 'Detectado automáticamente de tu historial',
    'equipment-default': 'Valor por defecto según tipo de ejercicio',
};

export default function LoadStepDialog({ exerciseName, initialConfig, resolvedStep, saving, onSave, onClose }) {
    const [increment, setIncrement] = useState(
        initialConfig?.increment != null ? String(initialConfig.increment) : String(resolvedStep?.step ?? 5),
    );
    const [loadsText, setLoadsText] = useState(
        Array.isArray(initialConfig?.availableLoads) && initialConfig.availableLoads.length > 0
            ? initialConfig.availableLoads.join(', ')
            : '',
    );
    const [error, setError] = useState('');

    function submit(e) {
        e.preventDefault();
        setError('');
        const rawLoads = loadsText
            .split(/[,;\s]+/)
            .map(s => s.trim())
            .filter(Boolean);
        let availableLoads = [];
        if (rawLoads.length > 0) {
            const parsed = rawLoads.map(Number);
            if (parsed.some(n => !Number.isFinite(n) || n <= 0 || n > 1000)) {
                setError('Revisa las placas: usa solo números positivos en kg (ej. 14, 21, 28, 35).');
                return;
            }
            availableLoads = [...new Set(parsed.map(n => Math.round(n * 100) / 100))].sort((a, b) => a - b);
            if (availableLoads.length > 100) {
                setError('Máximo 100 placas por ejercicio.');
                return;
            }
        }

        const incVal = increment.trim() === '' ? null : Number(increment);
        if (incVal != null && (!Number.isFinite(incVal) || incVal < 0.25 || incVal > 50)) {
            setError('Escribe un salto entre 0.25 y 50 kg.');
            return;
        }
        if (incVal == null && availableLoads.length === 0) {
            setError('Elige un salto en kg o escribe las placas disponibles.');
            return;
        }
        onSave({ increment: incVal, availableLoads });
    }

    return (
        <Portal>
            <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
                onClick={onClose}
            >
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="load-step-title"
                    className="workout-sheet liquid-surface w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col animate-slide-up"
                    data-liquid-lens="sheet"
                    onClick={e => e.stopPropagation()}
                >
                    <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
                        <div className="min-w-0">
                            <h3 id="load-step-title" className="font-bold text-base text-[var(--text-primary)] flex items-center gap-2">
                                <SlidersHorizontal size={16} className="text-[var(--primary)] shrink-0" aria-hidden />
                                Salto de peso real
                            </h3>
                            <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">{exerciseName}</p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Cerrar"
                            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center bg-[var(--bg-dark)]/70 rounded-full text-[var(--text-secondary)]"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <form onSubmit={submit} className="p-4 space-y-4">
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                            {SOURCE_TEXT[resolvedStep?.source] || 'Ajusta el incremento real de esta barra, polea o máquina para que los pesos sugeridos existan en tu gimnasio.'}
                        </p>

                        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Saltos frecuentes">
                            {PRESETS.map(p => {
                                const active = loadsText.trim() === '' && Math.abs(Number(increment) - p.step) < 0.01;
                                return (
                                    <button
                                        key={p.step}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => { setIncrement(String(p.step)); setLoadsText(''); setError(''); }}
                                        className={`min-h-[52px] rounded-2xl px-2 py-2 border text-center transition-all active:scale-95 ${
                                            active
                                                ? 'bg-[var(--primary)]/20 border-[var(--primary)] text-[var(--text-primary)]'
                                                : 'bg-[var(--bg-dark)]/55 border-[var(--border)] text-[var(--text-secondary)]'
                                        }`}
                                    >
                                        <span className="block text-sm font-black tabular-nums text-[var(--text-primary)]">±{p.label}</span>
                                        <span className="block text-[10px] opacity-80">{p.hint}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <label className="block space-y-1.5">
                            <span className="text-xs font-semibold text-[var(--text-primary)]">Salto personalizado (kg)</span>
                            <input
                                type="number"
                                inputMode="decimal"
                                step="any"
                                min="0.25"
                                max="50"
                                value={increment}
                                onChange={e => setIncrement(e.target.value)}
                                placeholder="Ej. 4, 5, 7"
                                className="w-full min-h-[46px] rounded-xl bg-[var(--bg-dark)]/70 border border-[var(--border)] px-3 text-base text-[var(--text-primary)] tabular-nums"
                            />
                        </label>

                        <label className="block space-y-1.5">
                            <span className="text-xs font-semibold text-[var(--text-primary)]">
                                Placas exactas de la polea o máquina <span className="font-normal text-[var(--text-secondary)]">(opcional)</span>
                            </span>
                            <input
                                type="text"
                                value={loadsText}
                                onChange={e => setLoadsText(e.target.value)}
                                placeholder="Ej. 14, 21, 28, 35, 42, 49"
                                className="w-full min-h-[46px] rounded-xl bg-[var(--bg-dark)]/70 border border-[var(--border)] px-3 text-sm text-[var(--text-primary)] tabular-nums"
                            />
                            <span className="block text-[11px] text-[var(--text-secondary)]">
                                Si escribes las placas exactas, las sugerencias solo usarán esos pesos.
                            </span>
                        </label>

                        {error && <p role="alert" className="text-xs text-red-400 font-medium">{error}</p>}

                        <div className="flex gap-2 pt-1">
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => onSave({ increment: null, availableLoads: [] })}
                                className="flex-1 min-h-[46px] rounded-full border border-[var(--border)] bg-[var(--bg-dark)]/60 text-xs font-bold text-[var(--text-secondary)] active:scale-95"
                            >
                                Automático
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="flex-[1.5] min-h-[46px] rounded-full liquid-surface liquid-cta-primary text-sm font-bold active:scale-95"
                            >
                                {saving ? 'Guardando…' : 'Guardar salto'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </Portal>
    );
}
