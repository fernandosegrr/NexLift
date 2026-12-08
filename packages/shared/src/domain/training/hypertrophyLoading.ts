import { effectiveWorkoutSet, parseRepRange } from './smartLoading.js';
import type { EffectiveSmartSet, LegacySmartPhase, LegacySmartSet, RepRange, SmartPhase, SmartSession } from './smartLoading.js';

/**
 * Motor V2 de carga sugerida para hipertrofia basada en evidencia:
 * - Doble progresión dinámica (Helms / RP) respetando el rango real de la rutina.
 * - Proximidad al fallo RIR 0–3 como zona productiva (Robinson et al. 2024):
 *   RIR 0 dentro del rango NO fuerza back-off ni reducciones encadenadas.
 * - Escalones reales por aparato: placas configuradas (`availableLoads`), paso
 *   explícito (`increment`: 4 kg máquinas, 5 kg barra discos 2.5×2, 7 kg poleas,
 *   2.3 kg poleas con placas decimales en kg), inferencia automática desde el
 *   historial (con ajuste a placas ya observadas) y respaldo realista en kg.
 * - Proyección de aterrizaje (Epley conservador) para saltos grandes de máquina/polea:
 *   extiende reps antes de saltar si la siguiente placa te sacaría del rango efectivo.
 */

export interface LoadEquipmentConfig {
    readonly equipment?: string | null;
    readonly increment?: number | null;
    readonly availableLoads?: readonly number[] | null;
}

export interface HypertrophySession extends SmartSession {
    readonly date?: string | Date | null;
}

export type LoadStepSource = 'available-loads' | 'configured' | 'history-inferred' | 'equipment-default';

export interface ResolvedLoadStep {
    readonly step: number;
    readonly source: LoadStepSource;
    readonly availableLoads: readonly number[];
    readonly observedLoads?: readonly number[];
    readonly isDecimalCableStack?: boolean;
}

export interface HypertrophyInterOptions {
    readonly muscleGroup?: string | null;
    readonly exerciseName?: string;
    readonly phase?: LegacySmartPhase;
    readonly config?: LoadEquipmentConfig | null;
    readonly now?: string | Date | number | null;
}

export interface HypertrophyIntraOptions {
    readonly lo?: number | null;
    readonly hi?: number | null;
    readonly muscleGroup?: string | null;
    readonly exerciseName?: string;
    readonly phase?: LegacySmartPhase;
    readonly config?: LoadEquipmentConfig | null;
    readonly historySessions?: readonly HypertrophySession[] | null;
}

export interface HypertrophySuggestion {
    readonly weight: number;
    readonly reps: number;
    readonly rationale: string;
    readonly basedOn: number;
    readonly phase: SmartPhase;
    readonly source: 'inter' | 'intra';
    readonly stepUsed: number;
    readonly stepSource: LoadStepSource;
    readonly projectedLandingReps?: number | null;
}

const COMMERCIAL_CABLE_UNIT_KG = 0.45359237;
const STEP_SMALL_CABLE_KG = 2.3;
const STEP_MED_CABLE_KG = 4.5;
const STEP_LARGE_CABLE_KG = 6.8;

const METRIC_GYM_STEPS = [1, 1.25, 2, 2.5, 3, 4, 5, 6, 7, 7.5, 8, 10] as const;
const LIGHT_DUMBBELL_OR_ISOLATION_RE = /mancuerna|dumbbell|elevaci[oó]n(?:es)?\s+lateral|elev\.\s*lateral|p[aá]jaro|vuelo|face\s*pull|curl\s+(?:de\s+)?b[ií]ceps|curl\s+martillo|curl\s+concentrado|curl\s+predicador|patada|copa|mu[ñn]eca|antebrazo|encogimiento/i;
const CABLE_OR_PULLEY_RE = /polea|cable|cruces|jal[oó]n|pull\s*over|copa|rompecr[aá]neos|extensi[oó]n\s+(?:de\s+)?tr[ií]ceps|elev.*lateral/i;
const BARBELL_OR_HEAVY_MACHINE_RE = /barra|barbell|sentadilla|press\s+de\s+banca|banca|peso\s+muerto|deadlift|hip\s*thrust|prensa|hack|smith|hammer|extensi[oó]n\s+de\s+cu[aá]|femoral|aductores|remo\s+m[aá]quina|remo\s+con\s+barra/i;

function round1(n: number): number {
    return Math.round(n * 10) / 10;
}

function round2(n: number): number {
    return Math.round(n * 100) / 100;
}

function isDecimalCableStep(step: number): boolean {
    return Math.abs(step - STEP_SMALL_CABLE_KG) <= 0.08
        || Math.abs(step - 2.27) <= 0.05
        || Math.abs(step - STEP_MED_CABLE_KG) <= 0.08
        || Math.abs(step - 4.54) <= 0.05
        || Math.abs(step - STEP_LARGE_CABLE_KG) <= 0.08;
}

/**
 * Detecta placas comerciales etiquetadas en kg con decimales de fábrica
 * (2.3, 4.5, 6.8, 9.1, 11.3, 13.6, 15.9, 18.1, 20.4, 22.7 kg...).
 */
function looksLikeDecimalCablePlate(weight: number): boolean {
    if (!Number.isFinite(weight) || weight <= 0) return false;
    const units = weight / COMMERCIAL_CABLE_UNIT_KG;
    const nearest5 = Math.round(units / 5) * 5;
    if (nearest5 <= 0) return false;
    const expectedKg = nearest5 * COMMERCIAL_CABLE_UNIT_KG;
    const frac = Math.abs(weight - Math.round(weight));
    const isNotIntegerOrHalf = frac > 0.05 && Math.abs(frac - 0.5) > 0.05;
    return isNotIntegerOrHalf && Math.abs(weight - expectedKg) <= 0.22;
}

function snapDecimalCablePlate(targetKg: number): number {
    const units = targetKg / COMMERCIAL_CABLE_UNIT_KG;
    const nearest5 = Math.max(5, Math.round(units / 5) * 5);
    return round1(nearest5 * COMMERCIAL_CABLE_UNIT_KG);
}

function cleanPhase(phase: LegacySmartPhase | undefined): SmartPhase {
    if (!phase) return null;
    if (typeof phase === 'object') return phase.phase ?? null;
    return phase;
}

function parseTimestamp(value: string | Date | number | null | undefined): number | null {
    if (value == null) return null;
    const ms = value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
}

function daysBetween(older: string | Date | number | null | undefined, newer: string | Date | number | null | undefined): number | null {
    const a = parseTimestamp(older);
    const b = parseTimestamp(newer);
    if (a == null || b == null) return null;
    return Math.max(0, Math.floor((b - a) / (24 * 60 * 60 * 1000)));
}

function snapToStandardStep(diff: number, isDecimalCableStack: boolean): number | null {
    // Solo aceptar saltos decimales de polea comercial (2.3, 4.5, 6.8 kg) cuando
    // el historial usa placas impresas con esa serie decimal en kg; en máquinas
    // con placas enteras y pesa magnética (+2.3 kg) preservamos el salto base (4, 5, 7 kg).
    if (isDecimalCableStack) {
        if (Math.abs(diff - STEP_SMALL_CABLE_KG) <= 0.2) return STEP_SMALL_CABLE_KG;
        if (Math.abs(diff - STEP_MED_CABLE_KG) <= 0.25) return STEP_MED_CABLE_KG;
        if (Math.abs(diff - STEP_LARGE_CABLE_KG) <= 0.16) return STEP_LARGE_CABLE_KG;
    }
    for (const candidate of METRIC_GYM_STEPS) {
        if (Math.abs(diff - candidate) <= 0.15) return candidate;
    }
    return null;
}

interface HistoryStepAnalysis {
    readonly step: number | null;
    readonly observedLoads: readonly number[];
    readonly isDecimalCableStack: boolean;
}

function analyzeHistoryLoads(sessions: readonly HypertrophySession[] | null | undefined): HistoryStepAnalysis {
    if (!sessions || sessions.length === 0) {
        return { step: null, observedLoads: [], isDecimalCableStack: false };
    }

    const weightFreq = new Map<number, number>();
    const recentSessionTops: number[] = [];

    for (const session of sessions.slice(0, 20)) {
        let sessMax = 0;
        for (const raw of session?.sets ?? []) {
            const eff = effectiveWorkoutSet(raw);
            if (eff.weight > 0 && eff.reps > 0) {
                const w = round2(eff.weight);
                weightFreq.set(w, (weightFreq.get(w) ?? 0) + 1);
                if (w > sessMax) sessMax = w;
            }
        }
        if (sessMax > 0) recentSessionTops.push(sessMax);
    }

    if (weightFreq.size === 0) {
        return { step: null, observedLoads: [], isDecimalCableStack: false };
    }

    const allUnique = [...weightFreq.keys()].sort((a, b) => a - b);
    const maxW = allUnique[allUnique.length - 1]!;

    // Placas reales observadas del equipo (>= 25% del máximo para incluir back-offs reales)
    const observedLoads = allUnique.filter(w => w >= maxW * 0.25);

    // Detectar si esta polea usa placas con incrementos decimales en kg (2.3, 4.5, 6.8, 9.1, 11.3...)
    let decimalPlateHits = 0;
    let totalWeightHits = 0;
    for (const [w, freq] of weightFreq.entries()) {
        totalWeightHits += freq;
        if (looksLikeDecimalCablePlate(w)) decimalPlateHits += freq;
    }
    const isDecimalCableStack = totalWeightHits >= 2 && decimalPlateHits / totalWeightHits >= 0.45;

    // Para inferir el salto principal, enfocarse en pesos de trabajo (>= 50% del máximo).
    // En máquinas con placas enteras y pesa adicional (+2.3 kg), aislar las placas base
    // para que un +2.3 intermedio (ej. 75.3 entre 73 y 80) no oculte el salto real de 7 kg o 4 kg.
    const rawWorking = allUnique.filter(w => w >= maxW * 0.5);
    const metricBaseWorking = !isDecimalCableStack
        ? rawWorking.filter(w => Math.abs(w - Math.round(w)) <= 0.05 || Math.abs((w * 2) % 2 - 1) <= 0.05)
        : [];
    const workingWeights = metricBaseWorking.length >= 2 && metricBaseWorking.length >= rawWorking.length * 0.5
        ? metricBaseWorking
        : rawWorking;
    if (workingWeights.length < 2) {
        return { step: isDecimalCableStack ? STEP_SMALL_CABLE_KG : null, observedLoads, isDecimalCableStack };
    }

    // Ponderar cada diferencia entre placas consecutivas por la frecuencia real de uso
    // (así una sola sesión rara con 137.5 kg no vence a 10 sesiones usando saltos de 10 kg).
    const scores = new Map<number, number>();
    for (let i = 1; i < workingWeights.length; i++) {
        const wPrev = workingWeights[i - 1]!;
        const wCurr = workingWeights[i]!;
        const diff = round2(wCurr - wPrev);
        if (diff < 0.8 || diff > 15) continue;
        const snapped = snapToStandardStep(diff, isDecimalCableStack);
        if (snapped != null) {
            const pairSupport = Math.min(weightFreq.get(wPrev) ?? 1, weightFreq.get(wCurr) ?? 1);
            const score = 1 + Math.min(3, pairSupport) * 0.5;
            scores.set(snapped, (scores.get(snapped) ?? 0) + score);
        }
    }

    if (isDecimalCableStack && scores.has(STEP_SMALL_CABLE_KG)) {
        scores.set(STEP_SMALL_CABLE_KG, (scores.get(STEP_SMALL_CABLE_KG) ?? 0) + 1.2);
    }

    if (scores.size === 0) {
        return { step: isDecimalCableStack ? STEP_SMALL_CABLE_KG : null, observedLoads, isDecimalCableStack };
    }

    let bestStep: number | null = null;
    let bestScore = -1;
    for (const [step, score] of scores.entries()) {
        if (score > bestScore + 0.01 || (Math.abs(score - bestScore) <= 0.01 && bestStep != null && step < bestStep)) {
            bestScore = score;
            bestStep = step;
        }
    }

    return {
        step: bestStep,
        observedLoads,
        isDecimalCableStack: isDecimalCableStack || (bestStep != null && isDecimalCableStep(bestStep)),
    };
}

export function resolveExerciseLoadStep(params: {
    readonly muscleGroup?: string | null;
    readonly exerciseName?: string;
    readonly config?: LoadEquipmentConfig | null;
    readonly sessions?: readonly HypertrophySession[] | null;
    readonly currentWeight?: number | null;
}): ResolvedLoadStep {
    const { exerciseName = '', config, sessions, currentWeight } = params;
    const rawLoads = Array.isArray(config?.availableLoads)
        ? [...new Set(config!.availableLoads.map(Number).filter(n => Number.isFinite(n) && n > 0).map(round2))].sort((a, b) => a - b)
        : [];

    if (rawLoads.length > 0) {
        const diffs: number[] = [];
        for (let i = 1; i < rawLoads.length; i++) diffs.push(round2(rawLoads[i]! - rawLoads[i - 1]!));
        const fallbackInc = config?.increment != null && Number.isFinite(config.increment) && config.increment > 0
            ? round2(config.increment)
            : 5;
        const medianStep = diffs.length > 0
            ? diffs.sort((a, b) => a - b)[Math.floor(diffs.length / 2)]!
            : fallbackInc;
        return {
            step: medianStep,
            source: 'available-loads',
            availableLoads: rawLoads,
            observedLoads: rawLoads,
            isDecimalCableStack: isDecimalCableStep(medianStep),
        };
    }

    const history = analyzeHistoryLoads(sessions);

    if (config?.increment != null && Number.isFinite(config.increment) && config.increment > 0) {
        const inc = round2(config.increment);
        return {
            step: inc,
            source: 'configured',
            availableLoads: [],
            observedLoads: history.observedLoads,
            isDecimalCableStack: isDecimalCableStep(inc),
        };
    }

    if (history.step != null) {
        return {
            step: history.step,
            source: 'history-inferred',
            availableLoads: [],
            observedLoads: history.observedLoads,
            isDecimalCableStack: history.isDecimalCableStack,
        };
    }

    const equip = (config?.equipment || '').toLowerCase();
    const explicitDumbbell = /\b(dumbbell|mancuerna)\b/.test(equip);
    const explicitCable = /\b(cable|polea|pulley)\b/.test(equip);
    const explicitBarbellOrMachine = /\b(barbell|barra|machine|m[aá]quina|smith|hammer|plate)\b/.test(equip);

    const hasExplicitNameCable = /\b(polea|cable|pulley|jal[oó]n|pulldown|pull\s*over|cruces|face\s*pull)\b/i.test(exerciseName);
    const hasDumbbellName = /\b(mancuerna|mancuernas|dumbbell|db)\b/i.test(exerciseName);
    const isCable = explicitCable || (!explicitDumbbell && !explicitBarbellOrMachine && (hasExplicitNameCable || (!hasDumbbellName && CABLE_OR_PULLEY_RE.test(exerciseName))));
    const isDumbbell = explicitDumbbell
        || (!explicitCable && !explicitBarbellOrMachine && (hasDumbbellName || (LIGHT_DUMBBELL_OR_ISOLATION_RE.test(exerciseName) && !BARBELL_OR_HEAVY_MACHINE_RE.test(exerciseName) && !isCable)));
    const refWeight = currentWeight != null && currentWeight > 0
        ? currentWeight
        : history.observedLoads.length > 0
            ? history.observedLoads[history.observedLoads.length - 1]!
            : null;
    const hasHalfKg = refWeight != null && Math.abs((refWeight * 2) % 2 - 1) < 0.05;
    const isDecimalCurrent = refWeight != null && looksLikeDecimalCablePlate(refWeight);

    if (isCable && (isDecimalCurrent || (refWeight != null && refWeight <= 35))) {
        return {
            step: isDecimalCurrent ? STEP_SMALL_CABLE_KG : 2.5,
            source: 'equipment-default',
            availableLoads: [],
            observedLoads: history.observedLoads,
            isDecimalCableStack: isDecimalCurrent,
        };
    }

    if (isDumbbell || (refWeight != null && refWeight < 20 && !BARBELL_OR_HEAVY_MACHINE_RE.test(exerciseName))) {
        return {
            step: isDecimalCurrent ? STEP_SMALL_CABLE_KG : hasHalfKg ? 2.5 : 2,
            source: 'equipment-default',
            availableLoads: [],
            observedLoads: history.observedLoads,
            isDecimalCableStack: isDecimalCurrent,
        };
    }

    // Gimnasio comercial: barra con discos mínimos de 2.5 kg × 2 lados = 5 kg,
    // y base inicial de 5 kg para máquinas/poleas pesadas hasta configurar 4/7 kg o inferirlo del historial.
    return {
        step: 5,
        source: 'equipment-default',
        availableLoads: [],
        observedLoads: history.observedLoads,
        isDecimalCableStack: false,
    };
}

/**
 * Busca una placa previamente observada en el historial real del equipo
 * cuando el usuario no configuró `availableLoads` manuales, evitando sugerir
 * pesos fantasma como `54.3 kg` o `8.6 kg` cuando ya usó `54 kg` u `11.3 kg`.
 */
function findObservedNeighbor(
    current: number,
    direction: 'up' | 'down',
    resolved: ResolvedLoadStep,
): number | null {
    // Si el usuario configuró explícitamente `increment`, respetar ese salto exacto salvo que coincida con placa observada cercana
    if (resolved.source === 'configured') return null;
    const observed = resolved.observedLoads;
    if (!observed || observed.length < 2) return null;

    const minDelta = Math.max(0.8, resolved.step * 0.45);
    const maxDelta = Math.max(resolved.step * 1.45, resolved.step + 2.5);

    if (direction === 'up') {
        const candidates = observed.filter(w => w - current >= minDelta && w - current <= maxDelta);
        if (!candidates.length) return null;
        return candidates.reduce(
            (best, w) => (Math.abs((w - current) - resolved.step) < Math.abs((best - current) - resolved.step) ? w : best),
            candidates[0]!,
        );
    }

    const candidates = observed.filter(w => current - w >= minDelta && current - w <= maxDelta);
    if (!candidates.length) return null;
    return candidates.reduce(
        (best, w) => (Math.abs((current - w) - resolved.step) < Math.abs((current - best) - resolved.step) ? w : best),
        candidates[0]!,
    );
}

export function stepUpLoad(current: number, resolved: ResolvedLoadStep): number | null {
    if (resolved.availableLoads.length > 0) {
        const next = resolved.availableLoads.find(w => w > current + 0.01);
        return next ?? null;
    }
    const observedNext = findObservedNeighbor(current, 'up', resolved);
    if (observedNext != null) return observedNext;

    const rawNext = current + resolved.step;
    if (resolved.isDecimalCableStack || isDecimalCableStep(resolved.step)) {
        return snapDecimalCablePlate(rawNext);
    }
    return round2(rawNext);
}

export function stepDownLoad(current: number, resolved: ResolvedLoadStep): number | null {
    if (resolved.availableLoads.length > 0) {
        for (let i = resolved.availableLoads.length - 1; i >= 0; i--) {
            if (resolved.availableLoads[i]! < current - 0.01) return resolved.availableLoads[i]!;
        }
        return null;
    }
    const observedPrev = findObservedNeighbor(current, 'down', resolved);
    if (observedPrev != null) return observedPrev;

    const rawPrev = current - resolved.step;
    if (rawPrev <= 0) return null;
    if (resolved.isDecimalCableStack || isDecimalCableStep(resolved.step)) {
        const snapped = snapDecimalCablePlate(rawPrev);
        return snapped < current - 0.01 ? snapped : round1(rawPrev);
    }
    return round2(rawPrev);
}

export function deloadLoad(current: number, resolved: ResolvedLoadStep): number {
    const target = current * 0.88;
    if (resolved.availableLoads.length > 0) {
        const lower = resolved.availableLoads.filter(w => w < current - 0.01);
        if (!lower.length) return current;
        return lower.reduce((best, w) => (Math.abs(w - target) < Math.abs(best - target) ? w : best), lower[0]!);
    }
    if (resolved.source !== 'configured' && resolved.observedLoads && resolved.observedLoads.length >= 2) {
        const lower = resolved.observedLoads.filter(w => w < current - 0.01 && w >= current * 0.72);
        if (lower.length > 0) {
            return lower.reduce((best, w) => (Math.abs(w - target) < Math.abs(best - target) ? w : best), lower[0]!);
        }
    }
    const stepsDown = Math.max(1, Math.round((current * 0.12) / resolved.step));
    const rawCandidate = current - stepsDown * resolved.step;
    if (rawCandidate <= 0) return current;
    if (resolved.isDecimalCableStack || isDecimalCableStep(resolved.step)) {
        const snapped = snapDecimalCablePlate(rawCandidate);
        return snapped < current - 0.01 ? snapped : round1(rawCandidate);
    }
    return round2(rawCandidate);
}

/**
 * Estima reps realistas al subir al siguiente escalón (Epley conservador),
 * apuntando a dejar ~1 RIR al estrenar carga nueva.
 */
export function projectLandingReps(weight: number, reps: number, rir: number | null, nextWeight: number): number {
    if (weight <= 0 || nextWeight <= 0 || reps <= 0) return 0;
    const conservativeRir = rir != null && Number.isFinite(rir) ? Math.min(Math.max(0, rir), 2) : 1;
    const effectiveReps = Math.min(reps + conservativeRir, 30);
    const e1rm = weight * (1 + effectiveReps / 30);
    const maxAtNext = 30 * (e1rm / nextWeight - 1);
    return Math.max(0, Math.round(maxAtNext - 1));
}

function repsNeededForLanding(weight: number, nextWeight: number, targetLandingReps: number, hi: number): number {
    if (weight <= 0 || nextWeight <= 0) return hi + 2;
    const neededE1rm = nextWeight * (1 + (targetLandingReps + 1) / 30);
    const neededTotalReps = Math.ceil(30 * (neededE1rm / weight - 1)) - 1;
    return Math.max(hi + 1, Math.min(hi + 6, neededTotalReps));
}

function extractWorkingSets(session: SmartSession | undefined, lo: number): {
    readonly weight: number;
    readonly bestReps: number;
    readonly minReps: number;
    readonly bestRir: number | null;
    readonly minRir: number | null;
    readonly setsAtWeight: readonly EffectiveSmartSet[];
} | null {
    if (!session?.sets?.length) return null;
    const positive = session.sets
        .filter(s => s && s.completed !== false)
        .map(effectiveWorkoutSet)
        .filter(s => s.weight > 0 && s.reps > 0);
    if (!positive.length) return null;

    // Ignorar singles/doubles de fuerza aislados (1-2 reps) cuando la rutina es de hipertrofia (lo > 3)
    // y existen otras series de trabajo reales (>= 3 reps)
    const nonEgo = lo > 3 ? positive.filter(s => s.reps >= 3) : positive;
    const base = nonEgo.length > 0 ? nonEgo : positive;

    // Filtrar calentamientos obvios (< 72% del peso máximo de la sesión)
    const maxW = Math.max(...base.map(s => s.weight));
    const main = base.filter(s => s.weight >= maxW * 0.72);
    const pool = main.length > 0 ? main : base;

    // Si hay series reales con RIR <= 3 y otras muy ligeras RIR >= 4, descartar las de calentamiento
    const intense = pool.filter(s => s.rir == null || Number(s.rir) <= 3);
    const workPool = intense.length > 0 ? intense : pool;

    const topWeight = Math.max(...workPool.map(s => s.weight));
    const setsAtWeight = workPool.filter(s => Math.abs(s.weight - topWeight) < 0.01);
    const bestReps = Math.max(...setsAtWeight.map(s => s.reps));
    const minReps = Math.min(...setsAtWeight.map(s => s.reps));

    const rirs = setsAtWeight
        .map(s => (s.rir != null && Number.isFinite(Number(s.rir)) ? Number(s.rir) : null))
        .filter((v): v is number => v != null);
    const minRir = rirs.length ? Math.min(...rirs) : null;

    // RIR de la mejor serie en reps (si hay empate, el más holgado)
    const bestSets = setsAtWeight.filter(s => s.reps === bestReps);
    const bestSetRirs = bestSets
        .map(s => (s.rir != null && Number.isFinite(Number(s.rir)) ? Number(s.rir) : null))
        .filter((v): v is number => v != null);
    const bestRir = bestSetRirs.length ? Math.max(...bestSetRirs) : null;

    return { weight: round2(topWeight), bestReps, minReps, bestRir, minRir, setsAtWeight };
}

/**
 * Sugerencia entre sesiones basada en fundamentos de hipertrofia:
 * respeta el rango real de la rutina, usa escalones reales de equipo (incluyendo
 * placas observadas y torres en libras), proyecta el aterrizaje de reps al siguiente
 * peso y considera descansos/outliers sin recortes irrealistas.
 */
export function computeHypertrophySuggestion(
    sessions: readonly HypertrophySession[] | null | undefined,
    targetReps: unknown,
    options: HypertrophyInterOptions = {},
): HypertrophySuggestion | null {
    if (!sessions || sessions.length === 0) return null;
    const range: RepRange = parseRepRange(targetReps);
    const { lo, hi } = range;
    const phase = cleanPhase(options.phase);

    let latestIdx = -1;
    let latest: ReturnType<typeof extractWorkingSets> = null;
    for (let i = 0; i < sessions.length; i++) {
        const candidate = extractWorkingSets(sessions[i], lo);
        if (candidate) {
            latestIdx = i;
            latest = candidate;
            break;
        }
    }
    if (!latest) return null;

    let prev: ReturnType<typeof extractWorkingSets> = null;
    let prevSession: HypertrophySession | undefined;
    for (let i = latestIdx + 1; i < sessions.length; i++) {
        const candidate = extractWorkingSets(sessions[i], lo);
        if (candidate) {
            prev = candidate;
            prevSession = sessions[i];
            break;
        }
    }
    const stepInfo = resolveExerciseLoadStep({
        muscleGroup: options.muscleGroup,
        exerciseName: options.exerciseName,
        config: options.config,
        sessions,
        currentWeight: latest.weight,
    });

    const nowRef = options.now ?? Date.now();
    const gapDays = daysBetween(sessions[latestIdx]?.date, nowRef);
    const prevGapDays = prevSession ? daysBetween(prevSession.date, sessions[latestIdx]?.date) : null;

    const make = (weight: number, reps: number, rationale: string, projectedLandingReps: number | null = null): HypertrophySuggestion => ({
        weight: round2(weight),
        reps: Math.max(1, Math.round(reps)),
        rationale,
        basedOn: sessions.length,
        phase,
        source: 'inter',
        stepUsed: stepInfo.step,
        stepSource: stepInfo.source,
        projectedLandingReps,
    });

    // 1. Descarga planificada: baja ~12% al escalón real del equipo (nunca .5 kg ficticios)
    if (phase === 'deload') {
        const w = deloadLoad(latest.weight, stepInfo);
        return make(
            w,
            lo,
            `Semana de descarga: baja a ${w} kg × ${lo} reps con técnica limpia (RIR 3–4).`,
        );
    }

    // 2. Pausa larga (retención de fuerza basada en evidencia):
    //    - > 42 días (6+ semanas): retoma 1 escalón abajo salvo que el paso sea >22% del peso o la última sesión haya sido muy holgada (RIR >= 3)
    //    - 15–42 días (2–6 semanas): la fuerza se conserva bien; consolida mismo peso antes de subir
    if (gapDays != null && gapDays > 42) {
        const wasVeryEasy = latest.bestRir != null && latest.bestRir >= 3;
        const candidateDown = wasVeryEasy ? null : stepDownLoad(latest.weight, stepInfo);
        const dropRatio = candidateDown != null ? (latest.weight - candidateDown) / latest.weight : 1;
        const w = candidateDown != null && dropRatio <= 0.22 ? candidateDown : latest.weight;
        return make(
            w,
            lo,
            w < latest.weight
                ? `Llevas ${gapDays} días sin registrar este ejercicio: retoma con ${w} kg × ${lo} reps (RIR 2–3) para readaptarte sin fatiga excesiva.`
                : `Llevas ${gapDays} días sin registrar este ejercicio: retoma con ${w} kg × ${lo} reps controladas (RIR 2–3).`,
        );
    }
    if (gapDays != null && gapDays > 14) {
        const targetR = Math.max(lo, Math.min(hi, latest.bestReps));
        return make(
            latest.weight,
            targetR,
            `Pasaron ${gapDays} días desde la última sesión: consolida ${latest.weight} kg × ${targetR} reps antes de subir carga.`,
        );
    }

    // 3. Protección contra día malo aislado (molestia/prisa): última sesión >15% más ligera que la penúltima reciente
    if (prev && prev.weight > 0 && latest.weight < prev.weight * 0.85 && (prevGapDays == null || prevGapDays <= 14)) {
        const resumeWeight = prev.weight;
        const resumeReps = Math.max(lo, Math.min(hi, prev.minReps));
        return make(
            resumeWeight,
            resumeReps,
            `La última sesión (${latest.weight} kg) fue atípicamente ligera frente a tu referencia previa (${prev.weight} kg): retoma ${resumeWeight} kg × ${resumeReps} si te sientes recuperado.`,
        );
    }

    // 4. Sobrecarga excesiva persistente: 2 sesiones seguidas debajo del suelo del rango con esfuerzo alto
    const latestBelowHard = latest.bestReps < lo && (latest.minRir == null || latest.minRir <= 1);
    const prevBelowHard = prev != null
        && Math.abs(prev.weight - latest.weight) < 0.01
        && prev.bestReps < lo
        && (prev.minRir == null || prev.minRir <= 1);
    if (latestBelowHard && prevBelowHard) {
        const down = stepDownLoad(latest.weight, stepInfo);
        const dropRatio = down != null ? (latest.weight - down) / latest.weight : 1;
        if (down != null && dropRatio <= 0.28) {
            return make(
                down,
                lo,
                `Dos sesiones seguidas por debajo de ${lo} reps con ${latest.weight} kg: ajusta a ${down} kg × ${lo} para volver al rango efectivo de hipertrofia.`,
            );
        }
    }

    // 5. Doble Progresión Dinámica (hipertrofia): evaluar desbloqueo al siguiente escalón real
    const allHitTop = latest.setsAtWeight.every(s => s.reps >= hi);
    const allAtOrAboveFloor = latest.setsAtWeight.every(s => s.reps >= lo);
    const topSetWithReserve = latest.bestReps >= hi && (latest.bestRir == null || latest.bestRir >= 1);
    const topSetExceeded = latest.bestReps >= hi + 1;

    const readyToStepUp = phase === 'accumulation'
        ? (allHitTop || (topSetWithReserve && latest.minReps >= Math.max(lo, hi - 1)))
        : phase === 'intensification'
            ? (allHitTop || (latest.bestReps >= hi && allAtOrAboveFloor))
            : (allHitTop || topSetExceeded || (topSetWithReserve && allAtOrAboveFloor));

    if (readyToStepUp) {
        const nextWeight = stepUpLoad(latest.weight, stepInfo);
        if (nextWeight == null) {
            const nextReps = latest.bestReps + 1;
            return make(
                latest.weight,
                nextReps,
                `Ya estás en la placa máxima configurada (${latest.weight} kg): progresa a ${nextReps} reps o agrega una serie.`,
            );
        }

        const jumpRatio = (nextWeight - latest.weight) / latest.weight;
        const landing = projectLandingReps(latest.weight, latest.bestReps, latest.bestRir, nextWeight);
        // Para saltos grandes (>15%, ej. poleas de 7 kg en pesos bajos), exige aterrizar al menos en max(5, lo - 1)
        const minSafeLanding = Math.max(5, jumpRatio > 0.15 ? lo - 1 : lo);

        if (landing >= minSafeLanding || latest.bestReps >= hi + 6 || jumpRatio <= 0.1) {
            const suggestedReps = lo === hi ? lo : Math.max(lo, Math.min(hi - 1, Math.max(lo, landing)));
            const delta = round2(nextWeight - latest.weight);
            const rationale = landing < lo
                ? `Dominaste ${latest.weight} kg × ${latest.bestReps}: sube +${delta} kg a ${nextWeight} kg y apunta al suelo de ${suggestedReps} reps (aterrizaje estimado ~${Math.max(1, landing)} reps).`
                : `Dominaste ${latest.weight} kg × ${latest.bestReps}: sube +${delta} kg a ${nextWeight} kg (aterrizaje estimado ~${suggestedReps} reps).`;
            return make(
                nextWeight,
                suggestedReps,
                rationale,
                landing,
            );
        }

        // El siguiente escalón de la máquina/polea es demasiado grande todavía → extender reps en el peso actual
        const needed = repsNeededForLanding(latest.weight, nextWeight, minSafeLanding, hi);
        const bump = latest.bestRir != null && latest.bestRir >= 3 ? 2 : 1;
        const targetR = Math.min(needed, Math.max(latest.bestReps + bump, hi + 1));
        const delta = round2(nextWeight - latest.weight);
        const pct = Math.round(jumpRatio * 100);
        return make(
            latest.weight,
            targetR,
            `El siguiente escalón (${nextWeight} kg, +${delta} kg / +${pct}%) aún te sacaría del rango: consolida ${latest.weight} kg × ${targetR} reps antes de subir.`,
            landing,
        );
    }

    // 6. Progresión de repeticiones en la carga actual
    if (latest.bestReps >= hi && !allAtOrAboveFloor) {
        const targetR = Math.min(hi, Math.max(lo, latest.minReps + 1));
        return make(
            latest.weight,
            targetR,
            `Tu mejor serie llegó a ${latest.bestReps} reps, pero bajaste de ${lo} en otra serie: mantén ${latest.weight} kg y sube las series posteriores a ${targetR}+ reps.`,
        );
    }

    if (latest.bestReps < lo) {
        const targetR = Math.min(lo, latest.bestReps + 1);
        return make(
            latest.weight,
            targetR,
            `Última referencia ${latest.weight} kg × ${latest.bestReps} (bajo el rango ${lo}–${hi}): mantén el peso y busca ${targetR} reps limpias.`,
        );
    }

    const bump = latest.bestRir != null && latest.bestRir >= 3 ? 2 : 1;
    const targetR = Math.min(hi, latest.bestReps + bump);
    const rirNote = latest.bestRir != null ? ` (RIR ${latest.bestRir})` : '';
    return make(
        latest.weight,
        targetR,
        `Última sesión ${latest.weight} kg × ${latest.bestReps}${rirNote}: mantén el peso y busca ${targetR} reps.`,
    );
}

/**
 * Autorregulación intra-sesión realista para hipertrofia:
 * - RIR 0 dentro del rango mantiene el mismo peso (asumiendo caída normal de fatiga).
 * - Solo compara caída de reps/RIR entre series del MISMO peso (nunca contra series de aproximación).
 * - Solo sugiere bajar 1 escalón real del aparato si caíste claramente debajo de `lo` o tras fatiga severa acumulada.
 * - Si empezaste demasiado ligero en Serie 1 (RIR >= 3 al techo), sugiere calibrar +1 escalón hoy.
 */
export function suggestHypertrophyNextSet(
    completedToday: readonly LegacySmartSet[] | null | undefined,
    options: HypertrophyIntraOptions = {},
): HypertrophySuggestion | null {
    if (!completedToday || completedToday.length === 0) return null;
    const lo = options.lo ?? 8;
    const hi = options.hi ?? 12;
    const phase = cleanPhase(options.phase);

    const parsed = completedToday
        .map(s => ({
            weight: round2(Number(s.weight) || 0),
            reps: Math.round(Number(s.reps) || 0),
            rir: s.rir != null && s.rir !== '' && Number.isFinite(Number(s.rir)) ? Number(s.rir) : null,
        }))
        .filter(s => s.weight > 0 && s.reps > 0);

    const sets = parsed.filter(
        (s): s is { readonly weight: number; readonly reps: number; readonly rir: number } => s.rir != null,
    );
    if (!sets.length || sets.length !== parsed.length) return null;

    const first = sets[0]!;
    const last = sets[sets.length - 1]!;
    // Medir fatiga únicamente entre series realizadas con el MISMO peso actual (no contra rampas de calentamiento)
    const sameWeightSets = sets.filter(s => Math.abs(s.weight - last.weight) < 0.01);
    const firstAtSame = sameWeightSets[0]!;
    const rirDrop = sameWeightSets.length >= 2 ? firstAtSame.rir - last.rir : 0;
    const repDrop = sameWeightSets.length >= 2 ? firstAtSame.reps - last.reps : 0;

    const stepInfo = resolveExerciseLoadStep({
        muscleGroup: options.muscleGroup,
        exerciseName: options.exerciseName,
        config: options.config,
        sessions: options.historySessions,
        currentWeight: last.weight,
    });

    const make = (weight: number, reps: number, rationale: string): HypertrophySuggestion => ({
        weight: round2(weight),
        reps: Math.max(1, Math.round(reps)),
        rationale,
        basedOn: sets.length,
        phase,
        source: 'intra',
        stepUsed: stepInfo.step,
        stepSource: stepInfo.source,
    });

    // 1. Serie 1 claramente muy ligera (calibración en el mismo día)
    if (sets.length === 1 && first.rir >= 3 && first.reps >= hi && phase !== 'deload') {
        const nextW = stepUpLoad(first.weight, stepInfo);
        if (nextW != null) {
            const landing = projectLandingReps(first.weight, first.reps, first.rir, nextW);
            if (landing >= lo) {
                const targetR = lo === hi ? lo : Math.max(lo, Math.min(hi, landing));
                return make(
                    nextW,
                    targetR,
                    `Serie 1 muy cómoda (${first.weight} kg × ${first.reps} a RIR ${first.rir}): puedes subir a ${nextW} kg × ${targetR} hoy.`,
                );
            }
        }
    }

    // 2. Peso excesivo hoy: caíste por debajo del mínimo del rango (reps < lo).
    //    Si solo faltó 1 rep en Serie 1 dentro de zona hipertrófica (>= 5 reps), mantén la carga;
    //    si caíste 2+ reps bajo `lo`, bajaste de 5 reps al fallo o ya llevas >=2 series cortas, baja 1 escalón real.
    if (last.reps < lo) {
        const missedByOneHypertrophy = last.reps === lo - 1 && last.reps >= 5 && sameWeightSets.length === 1;
        if (missedByOneHypertrophy) {
            return make(
                last.weight,
                lo,
                `Quedaste a 1 rep del mínimo (${last.reps} de ${lo}): mantén ${last.weight} kg y busca ${lo} reps limpias.`,
            );
        }
        const down = stepDownLoad(last.weight, stepInfo);
        const dropRatio = down != null ? (last.weight - down) / last.weight : 1;
        if (down != null && dropRatio <= 0.32) {
            return make(
                down,
                lo,
                `Bajaste del rango (${last.reps} < ${lo} reps): reduce 1 escalón a ${down} kg × ${lo} para mantener estímulo efectivo.`,
            );
        }
        return make(last.weight, lo, `Mantén ${last.weight} kg y apunta a completar al menos ${lo} reps limpias.`);
    }

    // 3. Fatiga local severa acumulada (>=2 series al MISMO peso, última a RIR 0 en el límite inferior con caída >= 3 reps)
    if (sameWeightSets.length >= 2 && last.rir <= 0 && last.reps <= lo && repDrop >= 3) {
        const down = stepDownLoad(last.weight, stepInfo);
        const dropRatio = down != null ? (last.weight - down) / last.weight : 1;
        if (down != null && dropRatio <= 0.32) {
            const targetR = Math.min(hi, lo + 1);
            return make(
                down,
                targetR,
                `Caída fuerte de fatiga (-${repDrop} reps hasta RIR 0): baja 1 escalón a ${down} kg × ${targetR} para no perder calidad.`,
            );
        }
    }

    // 4. RIR 0 dentro del rango: normal en hipertrofia → mantener mismo peso, esperar caída natural de ~1 rep
    if (last.rir <= 0) {
        const expectedReps = Math.max(lo, last.reps - 1);
        return make(
            last.weight,
            expectedReps,
            `Serie al fallo dentro del rango: mantén ${last.weight} kg y busca ${expectedReps} reps limpias.`,
        );
    }

    // 5. Zona óptima de hipertrofia (RIR 1–2): series rectas consistentes en el mismo peso
    if (last.rir === 1 || rirDrop >= 2) {
        const expectedReps = Math.max(lo, last.reps - (rirDrop >= 2 ? 1 : 0));
        return make(
            last.weight,
            expectedReps,
            `Zona productiva (RIR ${last.rir}): mantén ${last.weight} kg y apunta a ${expectedReps} reps.`,
        );
    }

    if (last.rir === 2) {
        const expectedReps = Math.max(lo, last.reps);
        return make(
            last.weight,
            expectedReps,
            `Buen control (RIR 2): mantén ${last.weight} kg × ${expectedReps} reps.`,
        );
    }

    // 6. RIR >= 3 dentro del rango: en descarga consolida; en acumulación empuja +1 rep controlada
    if (phase === 'deload') {
        const targetDeloadReps = Math.min(hi, Math.max(lo, last.reps));
        return make(
            last.weight,
            targetDeloadReps,
            `Descarga controlada (RIR ${last.rir}): mantén ${last.weight} kg × ${targetDeloadReps} reps sin forzar.`,
        );
    }
    const pushed = Math.max(lo, Math.min(Math.max(hi, last.reps + 1), last.reps + 1));
    return make(
        last.weight,
        pushed,
        last.reps < hi
            ? `Serie cómoda (RIR ${last.rir}): mantén ${last.weight} kg y empuja a ${pushed} reps.`
            : `En el techo (${last.reps} reps) con RIR ${last.rir}: mantén ${last.weight} kg × ${pushed} hoy y sube carga la próxima sesión.`,
    );
}
