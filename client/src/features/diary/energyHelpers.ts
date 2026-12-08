// Cálculos tipados en cliente para vista previa instantánea (60fps) al capturar caminatas, pasos
// y presupuesto energético diario. El servidor calcula y valida la cifra autoritativa al guardar.

export interface WalkPreviewInput {
    distanceKm: number | string;
    durationMin: number | string;
    inclinePct?: number | string;
    weightKg?: number | null;
    heightCm?: number | null;
    equation?: 'male' | 'female' | string | null;
}

export interface WalkMetricsPreview {
    distanceKm: number;
    durationMin: number;
    inclinePct: number;
    speedKmh: number;
    paceMinPerKm: number;
    paceLabel: string;
    estimatedSteps: number;
    calories: number;
}

export interface StepsMetricsPreview {
    distanceKm: number;
    activeKcal: number;
}

export interface StepsContext {
    weightKg?: number | null;
    heightCm?: number | null;
    equation?: 'male' | 'female' | string | null;
}

export type EnergyGoal = 'cut' | 'recomp' | 'maintain' | 'bulk' | 'performance' | string | null | undefined;
export type CalorieBudgetStatus = 'no_goal' | 'empty' | 'under' | 'on_target' | 'over';
export type MealId = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export function defaultMealForTime(now: Date = new Date()): MealId {
    let hour = now.getHours();
    try {
        const parts = new Intl.DateTimeFormat('en-US', {
            hour: '2-digit',
            hour12: false,
            timeZone: 'America/Mexico_City',
        }).formatToParts(now);
        const raw = Number(parts.find(part => part.type === 'hour')?.value);
        if (Number.isFinite(raw)) hour = raw % 24;
    } catch {
        // Fallback a hora local del dispositivo
    }
    if (hour >= 5 && hour < 12) return 'breakfast';
    if (hour >= 12 && hour < 18) return 'lunch';
    return 'dinner';
}

export interface CalorieBudgetSummary {
    baseTargetKcal: number | null;
    activityBonusKcal: number;
    adjustedTargetKcal: number | null;
    consumedKcal: number;
    remainingKcal: number | null;
    status: CalorieBudgetStatus;
    exceededByKcal: number;
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
    return Math.round(value * 10) / 10;
}

function round2(value: number): number {
    return Math.round(value * 100) / 100;
}

export function previewWalkMetrics(input: WalkPreviewInput): WalkMetricsPreview | null {
    const dist = Number(input.distanceKm);
    const mins = Number(input.durationMin);
    if (!Number.isFinite(dist) || dist < 0.05 || dist > 100 || !Number.isFinite(mins) || mins < 1 || mins > 720) {
        return null;
    }
    const rawIncline = Number(input.inclinePct ?? 0);
    const incline = Number.isFinite(rawIncline) ? clamp(rawIncline, 0, 30) : 0;
    const rawBw = Number(input.weightKg ?? 75);
    const bw = Number.isFinite(rawBw) && rawBw > 0 ? clamp(rawBw, 35, 220) : 75;
    const rawHeight = Number(input.heightCm ?? 172);
    const height = Number.isFinite(rawHeight) && rawHeight > 0 ? clamp(rawHeight, 120, 225) : 172;

    const speedKmh = round2(dist / (mins / 60));
    const paceMinPerKm = round2(mins / dist);
    const isRunning = speedKmh >= 7.5;
    const baseStrideM = isRunning
        ? (height * 0.64) / 100
        : (height * (input.equation === 'female' ? 0.413 : 0.415)) / 100;
    const speedAdj = isRunning
        ? clamp(0.86 + (speedKmh - 7.5) * 0.035, 0.85, 1.35)
        : clamp(0.78 + speedKmh * 0.055, 0.85, 1.18);
    const estimatedSteps = Math.max(10, Math.round((dist * 1000) / (baseStrideM * speedAdj)));

    const speedMPerMin = (speedKmh * 1000) / 60;
    const grade = incline / 100;
    const vo2 = isRunning
        ? 3.5 + 0.2 * speedMPerMin + 0.9 * speedMPerMin * grade
        : 3.5 + 0.1 * speedMPerMin + 1.8 * speedMPerMin * grade;
    const calories = Math.max(1, Math.round(((vo2 * bw) / 1000) * 5 * mins));

    let paceLabel = 'Paso moderado';
    if (speedKmh < 3.4) paceLabel = 'Paseo suave';
    else if (speedKmh < 4.9) paceLabel = 'Paso moderado';
    else if (speedKmh < 6.4) paceLabel = 'Caminata rápida';
    else if (speedKmh < 7.5) paceLabel = 'Paso energético';
    else paceLabel = 'Trote / carrera';

    return {
        distanceKm: round2(dist),
        durationMin: round1(mins),
        inclinePct: round1(incline),
        speedKmh,
        paceMinPerKm,
        paceLabel,
        estimatedSteps,
        calories,
    };
}

export function previewStepsMetrics(steps: number | string | null | undefined, context: StepsContext = {}): StepsMetricsPreview | null {
    const count = Number(steps);
    if (!Number.isFinite(count) || count <= 0) return null;
    const rawBw = Number(context.weightKg ?? 75);
    const bw = Number.isFinite(rawBw) && rawBw > 0 ? clamp(rawBw, 35, 220) : 75;
    const rawHeight = Number(context.heightCm ?? 172);
    const height = Number.isFinite(rawHeight) && rawHeight > 0 ? clamp(rawHeight, 120, 225) : 172;
    const strideM = (height * (context.equation === 'female' ? 0.413 : 0.415)) / 100;
    return {
        distanceKm: round2((count * strideM) / 1000),
        activeKcal: Math.round(count * 0.04 * (bw / 75)),
    };
}

export function formatPace(minPerKm: number | null | undefined): string {
    if (typeof minPerKm !== 'number' || !Number.isFinite(minPerKm) || minPerKm <= 0) return '—';
    const whole = Math.floor(minPerKm);
    const secs = Math.round((minPerKm - whole) * 60);
    if (secs === 60) return `${whole + 1}:00 min/km`;
    return `${whole}:${String(secs).padStart(2, '0')} min/km`;
}

export function computeBudgetState(
    baseTargetKcal: number | null | undefined,
    activityBonusKcal: number,
    consumedKcal: number,
    hasEntries: boolean,
    goal: EnergyGoal = null,
): CalorieBudgetSummary {
    const base = typeof baseTargetKcal === 'number' && Number.isFinite(baseTargetKcal) && baseTargetKcal > 0
        ? Math.round(baseTargetKcal)
        : null;
    const bonus = Number.isFinite(activityBonusKcal) && activityBonusKcal > 0 ? Math.round(activityBonusKcal) : 0;
    const consumed = Number.isFinite(consumedKcal) && consumedKcal > 0 ? Math.round(consumedKcal) : 0;
    const adjusted = base != null ? base + bonus : null;
    const remaining = adjusted != null ? adjusted - consumed : null;

    // Margen sensible al objetivo: en déficit prioriza no pasarse (+4%), en volumen permite algo más arriba (+8%) sin pasarse corto
    const lowerRatio = goal === 'bulk' || goal === 'performance' ? 0.94 : 0.92;
    const upperRatio = goal === 'bulk' || goal === 'performance' ? 1.08 : 1.04;

    let status: CalorieBudgetStatus = 'no_goal';
    if (adjusted != null) {
        if (!hasEntries) status = 'empty';
        else if (consumed > adjusted * upperRatio) status = 'over';
        else if (consumed >= adjusted * lowerRatio) status = 'on_target';
        else status = 'under';
    }

    return {
        baseTargetKcal: base,
        activityBonusKcal: bonus,
        adjustedTargetKcal: adjusted,
        consumedKcal: consumed,
        remainingKcal: remaining,
        status,
        exceededByKcal: remaining != null && remaining < 0 ? Math.abs(remaining) : 0,
    };
}
