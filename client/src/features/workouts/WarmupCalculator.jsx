import { useState } from 'react';
import { Percent } from 'lucide-react';
import { roundWeight } from './form';

// Guía de calentamiento — puramente informativa, parte del peso de trabajo
// objetivo (o respaldo proporcional al 1RM estimado) redondeado al escalón real.
const RAMP_STEPS = [
    { pct: 0.5, reps: 6 },
    { pct: 0.7, reps: 4 },
    { pct: 0.85, reps: 2 }
];

function snapWarmupWeight(rawWeight, increment, availableLoads = []) {
    if (!Number.isFinite(rawWeight) || rawWeight <= 0) return 0;
    if (Array.isArray(availableLoads) && availableLoads.length > 0) {
        return availableLoads.reduce((best, w) => (Math.abs(w - rawWeight) < Math.abs(best - rawWeight) ? w : best), availableLoads[0]);
    }
    return roundWeight(rawWeight, increment, rawWeight);
}

export default function WarmupCalculator({ workingWeight, base1RM, increment, availableLoads = [] }) {
    const [customPct, setCustomPct] = useState('70');

    const anchorWeight = workingWeight > 0 ? workingWeight : (base1RM ? base1RM * 0.78 : 0);
    if (!anchorWeight) return null;

    const pctNum = parseFloat(customPct);
    const customWeight = pctNum > 0
        ? snapWarmupWeight(anchorWeight * (pctNum / 100), increment, availableLoads)
        : null;

    return (
        <details className="text-[10px] text-[var(--text-secondary)] bg-[var(--bg-card)] rounded-2xl border border-[var(--border)]">
            <summary className="p-2.5 min-h-[40px] cursor-pointer flex items-center gap-1 select-none">
                <Percent size={11} className="text-[var(--primary)]" />
                <span className="font-bold text-[var(--primary)]">Calculadora de calentamiento</span>
                <span className="ml-auto text-[9px] opacity-75">sobre {Math.round(anchorWeight * 10) / 10} kg</span>
            </summary>
            <div className="px-2.5 pb-3 space-y-2.5">
                <div className="flex gap-2 pt-1">
                    {RAMP_STEPS.map(({ pct, reps }) => (
                        <div key={pct} className="flex-1 flex flex-col items-center gap-0.5 bg-[var(--bg-dark)]/50 rounded-lg px-2 py-1.5">
                            <span className="text-[9px] uppercase tracking-wide">{Math.round(pct * 100)}%</span>
                            <span className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                                {snapWarmupWeight(anchorWeight * pct, increment, availableLoads)}kg
                            </span>
                            <span className="text-[9px]">× {reps}</span>
                        </div>
                    ))}
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-[var(--border)]">
                    <span>Serie a</span>
                    <input
                        type="number"
                        inputMode="numeric"
                        value={customPct}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => setCustomPct(e.target.value)}
                        className="w-12 bg-[var(--bg-dark)]/50 rounded px-1 py-0.5 text-center text-[var(--text-primary)] font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-[var(--primary)]/50"
                    />
                    <span>% =</span>
                    <span className="font-bold text-[var(--text-primary)] tabular-nums">
                        {customWeight != null ? `${customWeight}kg` : '—'}
                    </span>
                </div>
            </div>
        </details>
    );
}
