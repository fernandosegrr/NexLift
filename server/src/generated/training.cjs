// GENERATED from TypeScript by npm run build:typed; do not edit.
"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
function rirToStoredRpe(rir) {
  return { kind: "stored-rpe", value: 10 - rir.value };
}
function storedRpeToRir(rpe) {
  return { kind: "inferred-rir", value: 10 - rpe.value };
}
function formRirToStoredRpe(rir) {
  return rir == null ? null : rirToStoredRpe({ value: rir }).value;
}
function storedRpeToFormRir(rpe) {
  return rpe == null ? null : storedRpeToRir({ value: rpe }).value;
}
function shortcutFloat(value) {
  if (typeof value === "symbol")
    throw new TypeError("Cannot convert a Symbol value to a string");
  return parseFloat(String(value));
}
function convertLegacyShortcutRir(rawRir) {
  return rawRir != null && Number.isFinite(shortcutFloat(rawRir)) ? 10 - shortcutFloat(rawRir) : null;
}
function parseLegacyShortcutEffort(body) {
  const invalid = { state: "invalid", error: "RIR inválido (usa 0-4, reps en recámara)" };
  const hasRir = body.rir != null && String(body.rir).trim() !== "";
  const hasRpe = body.rpe != null && String(body.rpe).trim() !== "";
  if (hasRir) {
    const rawRir = shortcutFloat(body.rir);
    if (!Number.isFinite(rawRir) || rawRir < 0 || rawRir > 4)
      return invalid;
    return { state: "interpreted", context: "legacy-shortcut", interpretation: "explicit-rir", rawRir, storedRpe: 10 - rawRir };
  }
  if (hasRpe) {
    const parsed = shortcutFloat(body.rpe);
    if (!Number.isFinite(parsed))
      return invalid;
    if (parsed >= 0 && parsed <= 4)
      return { state: "interpreted", context: "legacy-shortcut", interpretation: "legacy-rpe-as-rir", rawRir: parsed, storedRpe: 10 - parsed };
    if (parsed >= 6 && parsed <= 10)
      return { state: "interpreted", context: "legacy-shortcut", interpretation: "stored-rpe", rawRir: 10 - parsed, storedRpe: parsed };
    return invalid;
  }
  return { state: "interpreted", context: "legacy-shortcut", interpretation: "missing-default", rawRir: 0, storedRpe: 10 };
}
function parseCanonicalWorkoutEffort(set) {
  for (const field of ["rpe", "rir"]) {
    const value = set[field];
    if (value === void 0 || field === "rpe" && value === null)
      continue;
    if (typeof value !== "number" || !Number.isFinite(value) || !Number.isInteger(value))
      return { state: "invalid", field, message: `Invalid ${field}` };
  }
  if (set.rir !== void 0) {
    const rir = set.rir;
    if (typeof rir !== "number" || rir < 0 || rir > 4)
      return { state: "invalid", field: "rir", message: "rir must be an integer from 0 to 4" };
    if (set.rpe !== void 0 && set.rpe !== 10 - rir)
      return { state: "invalid", field: "rpe", message: "rir and rpe conflict" };
    return { state: "interpreted", context: "canonical-workout", storedRpe: 10 - rir };
  }
  if (typeof set.rpe === "number")
    return { state: "interpreted", context: "canonical-workout", storedRpe: set.rpe };
  return { state: "missing", context: "canonical-workout", storedRpe: set.rpe === null ? null : void 0 };
}
function cappedEpley1RM(weight, reps) {
  const w = Number(weight) || 0;
  let r = Number(reps) || 0;
  if (w <= 0 || r <= 0)
    return 0;
  if (r === 1)
    return w;
  if (r > 36)
    r = 36;
  return w * (1 + r / 30);
}
function personalRecordEpley1RM(weightKg, repetitions) {
  return repetitions > 1 && repetitions < 37 ? weightKg * (1 + repetitions / 30) : weightKg;
}
function selectHistoricalPersonalRecord(logs) {
  let best = null;
  for (const log of logs) {
    for (const s of log.sets) {
      const candidates = [{ w: s.weight, r: s.reps }];
      if (s.weightRight != null || s.repsRight != null) {
        candidates.push({ w: s.weightRight ?? s.weight, r: s.repsRight ?? s.reps });
      }
      for (const c of candidates) {
        const w = Number(c.w) || 0;
        const r = Number(c.r) || 0;
        if (w <= 0 || r <= 0)
          continue;
        const est = personalRecordEpley1RM(w, r);
        if (!best || est > best.est1RM)
          best = { weight: w, reps: r, est1RM: est, date: log.date };
      }
    }
  }
  return best;
}
function abstain(mode, reason) {
  return { recommendation: null, explanation: { mode, rule: "abstain", reason } };
}
function allHaveKnownRir(sets) {
  return !sets.some((s) => s.rir == null || !Number.isFinite(s.rir));
}
function weightGrid(increment, base) {
  return Math.abs(base % increment) < 0.01 ? increment : 0.5;
}
function legacyArithmeticNumber(value) {
  if (typeof value === "object" && value !== null || typeof value === "function") {
    const exotic = Reflect.get(value, Symbol.toPrimitive);
    if (exotic != null) {
      if (typeof exotic !== "function")
        throw new TypeError("Cannot convert object to primitive value");
      const primitive = Reflect.apply(exotic, value, ["number"]);
      if (Object(primitive) === primitive)
        throw new TypeError("Cannot convert object to primitive value");
      return legacyArithmeticNumber(primitive);
    }
    for (const key of ["valueOf", "toString"]) {
      const method = Reflect.get(value, key);
      if (typeof method !== "function")
        continue;
      const primitive = Reflect.apply(method, value, []);
      if (Object(primitive) !== primitive)
        return legacyArithmeticNumber(primitive);
    }
    throw new TypeError("Cannot convert object to primitive value");
  }
  if (typeof value === "bigint")
    throw new TypeError("Cannot mix BigInt and other types, use explicit conversions");
  return Number(value);
}
function adjustRepRangeForPhase(lo, hi, phase) {
  if (phase === "intensification") {
    const newLo = Math.max(1, Math.round(lo * 0.5));
    return { lo: newLo, hi: Math.max(newLo, Math.round(hi * 0.5)) };
  }
  if (phase === "accumulation") {
    return { lo, hi: Math.round(hi * 1.5) };
  }
  return { lo, hi };
}
function parseRepRange(targetReps) {
  const nums = String(targetReps || "").match(/\d+/g);
  if (!nums)
    return { lo: 8, hi: 12 };
  const a = parseInt(nums[0], 10);
  const b = nums[1] ? parseInt(nums[1], 10) : a;
  return { lo: Math.min(a, b), hi: Math.max(a, b) };
}
const LEGS_NAME_RE = /sentadilla|prensa|hack|femoral|cuadr[ií]cep|aductor|abductor|gemelo|pantorrilla|zancada|b[uú]lgara|hip\s*thrust|peso\s*muerto|deadlift|\bleg\b|extensi[oó]n(es)?\s+de\s+cu[aá]/i;
function resolveWeightIncrement(muscleGroup, exerciseName = "") {
  if (muscleGroup === "Piernas" || muscleGroup === "legs")
    return 5;
  if (!muscleGroup && LEGS_NAME_RE.test(exerciseName || ""))
    return 5;
  return 2.5;
}
function effectiveWorkoutSet(set) {
  const w = Number(set.weight) || 0;
  const r = Number(set.reps) || 0;
  const hasRight = set.weightRight != null || set.repsRight != null;
  const wR = set.weightRight != null ? Number(set.weightRight) : w;
  const rR = set.repsRight != null ? Number(set.repsRight) : r;
  const rir = set.rpe != null ? storedRpeToRir({ value: legacyArithmeticNumber(set.rpe) }).value : set.rir != null ? set.rir : null;
  return {
    weight: hasRight ? Math.min(w, wR) : w,
    reps: hasRight ? Math.min(r, rR) : r,
    rir
  };
}
function roundWorkoutWeight(w, increment, base) {
  const grid = Math.abs(base % increment) < 0.01 ? increment : 0.5;
  return Math.round(w / grid) * grid;
}
function pickWorkReference(working, lo) {
  if (!working || working.length === 0)
    return null;
  const nonEgo = lo > 3 ? working.filter((s) => s.reps >= 3) : working;
  const baseWorking = nonEgo.length > 0 ? nonEgo : working;
  const maxW = Math.max(...baseWorking.map((s) => s.weight));
  const main = baseWorking.filter((s) => s.weight >= maxW * 0.75);
  const pool = main.length > 0 ? main : baseWorking;
  const topWeight = Math.max(...pool.map((s) => s.weight));
  const atTopWeight = pool.filter((s) => Math.abs(s.weight - topWeight) < 0.01);
  const hasHeavyTopSet = atTopWeight.some((s) => s.rir != null && Number(s.rir) <= 1);
  let refWeight;
  if (hasHeavyTopSet) {
    refWeight = topWeight;
  } else {
    let candidates = pool.filter((s) => s.reps >= lo);
    if (candidates.length === 0) {
      const maxReps = Math.max(...pool.map((s) => s.reps));
      candidates = pool.filter((s) => s.reps === maxReps);
    }
    if (candidates.length === 0)
      candidates = pool;
    refWeight = Math.max(...candidates.map((s) => s.weight));
  }
  const sameWeight = pool.filter((s) => Math.abs(s.weight - refWeight) < 0.01);
  const refReps = Math.max(...sameWeight.map((s) => s.reps));
  const knownRir = sameWeight.map((s) => s.rir).filter((v) => v != null);
  const rir = knownRir.length ? Math.min(...knownRir.map(legacyArithmeticNumber)) : null;
  const minReps = Math.min(...sameWeight.map((s) => s.reps));
  return { weight: refWeight, reps: refReps, minReps, rir, setsAtWeight: sameWeight };
}
function evaluateWorkoutSuggestion(sessions, targetReps, increment, phase = null) {
  if (!sessions || sessions.length === 0)
    return abstain("inter", "empty-history");
  const resolvedPhase = phase && typeof phase === "object" ? phase.phase ?? null : phase ?? null;
  const parsedRange = parseRepRange(targetReps);
  const { lo, hi } = adjustRepRangeForPhase(parsedRange.lo, parsedRange.hi, resolvedPhase);
  const working = (sessions[0].sets || []).map(effectiveWorkoutSet).filter((s) => s.weight > 0 && s.reps > 0);
  if (working.length === 0)
    return abstain("inter", "no-positive-work");
  const ref = pickWorkReference(working, lo);
  if (!ref)
    return abstain("inter", "no-reference");
  const { weight: refWeight, reps: refReps, minReps, rir, setsAtWeight } = ref;
  const allHitTop = setsAtWeight.every((s) => s.reps >= hi);
  const topSetPassed = setsAtWeight.find((s) => s.reps >= hi && s.rir != null && Number(s.rir) <= 1);
  let weight, reps, rationale;
  let rule;
  if (topSetPassed || allHitTop) {
    rule = topSetPassed && !allHitTop ? "top-set-passed" : "all-hit-top";
    weight = roundWorkoutWeight(refWeight + increment, increment, refWeight);
    reps = lo;
    if (topSetPassed && !allHitTop) {
      rationale = `Top Set superado (${refWeight}kg × ${topSetPassed.reps} a RIR ${topSetPassed.rir}): sube a ${weight}kg y reinicia en ${lo}.`;
    } else {
      rationale = setsAtWeight.length > 1 ? `Todas las series a ${refWeight}kg llegaron a ≥${hi} reps: sube a ${weight}kg y reinicia en ${lo}.` : `Alcanzaste ${refReps} reps con ${refWeight}kg (tope del rango): sube a ${weight}kg y reinicia en ${lo}.`;
    }
  } else if (refReps >= hi) {
    rule = "equalize-reps";
    weight = refWeight;
    reps = Math.min(hi, minReps + 1);
    rationale = `La mejor serie fue ${refWeight}kg × ${refReps}, pero no todas llegaron a ${hi}: mantén ${weight}kg y apunta a ${reps} en todas.`;
  } else {
    rule = refReps < lo ? "below-range-hold" : "progress-reps";
    const bump = rir != null && rir >= 3 ? 2 : 1;
    weight = refWeight;
    reps = Math.min(hi, refReps + bump);
    if (refReps < lo) {
      rationale = rir != null ? `Trabajo de referencia ${refWeight}kg × ${refReps} (RIR ${rir}), por debajo del rango ${lo}–${hi}: mantén el peso y apunta a ${reps} reps.` : `Trabajo de referencia ${refWeight}kg × ${refReps}, por debajo del rango ${lo}–${hi}: mantén el peso y apunta a ${reps} reps.`;
    } else {
      rationale = rir != null ? `Hiciste ${refWeight}kg × ${refReps} (RIR ${rir}): mantén el peso y apunta a ${reps} reps.` : `Hiciste ${refWeight}kg × ${refReps}: mantén el peso y apunta a ${reps} reps.`;
    }
  }
  if (weight <= 0 || reps <= 0)
    return abstain("inter", "nonpositive-result");
  return {
    recommendation: { weight, reps, rationale, basedOn: sessions.length, phase: resolvedPhase },
    explanation: {
      mode: "inter",
      rule,
      range: { lo, hi },
      historyCount: sessions.length,
      usedSessionIndex: 0,
      positiveSetCount: working.length,
      reference: { weight: refWeight, reps: refReps, minReps, rir, setsAtWeight: setsAtWeight.length },
      increment,
      rawWeight: topSetPassed || allHitTop ? refWeight + increment : refWeight,
      roundingGrid: topSetPassed || allHitTop ? weightGrid(increment, refWeight) : null,
      weightDelta: weight - refWeight,
      resultWeight: weight,
      limitations: ["first-session-only", "caller-order", "completed-not-filtered"]
    }
  };
}
function evaluateNextSetFromToday(completedToday, optsOrTargetReps = {}, legacyIncrement = 2.5, legacyPhase = null) {
  if (!completedToday || completedToday.length === 0)
    return abstain("intra", "empty-today");
  let lo = 8, hi = 12, increment = 2.5;
  let phase = null;
  if (typeof optsOrTargetReps === "string") {
    const parsed = parseRepRange(optsOrTargetReps);
    lo = parsed.lo;
    hi = parsed.hi;
    increment = typeof legacyIncrement === "number" ? legacyIncrement : 2.5;
    phase = legacyPhase && typeof legacyPhase === "object" ? legacyPhase.phase ?? null : legacyPhase ?? null;
  } else if (optsOrTargetReps && typeof optsOrTargetReps === "object") {
    lo = optsOrTargetReps.lo ?? 8;
    hi = optsOrTargetReps.hi ?? 12;
    increment = optsOrTargetReps.increment ?? 2.5;
    phase = optsOrTargetReps.phase ?? null;
  }
  const sets = completedToday.map((s) => ({
    weight: Number(s.weight) || 0,
    reps: Number(s.reps) || 0,
    rir: s.rir != null && s.rir !== "" ? Number(s.rir) : null
  })).filter((s) => s.weight > 0 && s.reps > 0);
  if (!sets.length)
    return abstain("intra", "no-positive-work");
  if (!allHaveKnownRir(sets))
    return abstain("intra", "missing-finite-rir");
  const knownSets = sets;
  const range = adjustRepRangeForPhase(lo, hi, phase);
  const adjLo = range.lo;
  const adjHi = range.hi;
  const last = knownSets[knownSets.length - 1];
  const first = knownSets[0];
  const minRir = Math.min(...knownSets.map((s) => s.rir));
  const avgRir = knownSets.reduce((a, s) => a + s.rir, 0) / sets.length;
  const rirDrop = first.rir - last.rir;
  const repDrop = first.reps - last.reps;
  let weight = last.weight;
  let reps = last.reps;
  let rationale;
  let rule;
  let rawWeight = last.weight;
  let roundingGrid = null;
  if (sets.length === 1 && first.rir <= 0) {
    rule = "first-failure-backoff";
    const rawBackoff = first.weight * 0.875;
    rawWeight = rawBackoff;
    roundingGrid = weightGrid(increment, first.weight);
    const roundedBackoff = roundWorkoutWeight(rawBackoff, increment, first.weight);
    weight = roundedBackoff < first.weight ? Math.max(increment > 0 ? increment : 0.5, roundedBackoff) : roundWorkoutWeight(Math.max(0.5, first.weight - Math.max(increment, 0.5)), increment, first.weight);
    reps = first.reps < adjHi ? Math.min(adjHi, Math.max(adjLo, first.reps + 2)) : first.reps + 1;
    rationale = `Top Set al fallo (RIR 0) → Back-off Set (-12.5%): ${weight} kg × ${reps} reps.`;
  } else if (last.rir <= 0 || last.reps < adjLo) {
    rule = last.rir <= 0 ? "last-failure-step" : "below-range-step";
    rawWeight = Math.max(0, last.weight - increment);
    roundingGrid = weightGrid(increment, last.weight);
    const stepped = roundWorkoutWeight(Math.max(0, last.weight - increment), increment, last.weight);
    weight = stepped < last.weight ? Math.max(increment > 0 ? increment : 0.5, stepped) : roundWorkoutWeight(Math.max(0.5, last.weight - Math.max(increment, 0.5)), increment, last.weight);
    reps = Math.min(adjHi, Math.max(adjLo, last.reps));
    rationale = last.rir <= 0 ? `Hoy RIR ${last.rir} en alguna serie → baja a ${weight} kg × ${reps}.` : `Reps bajo el rango ${adjLo}–${adjHi} → baja a ${weight} kg × ${reps}.`;
  } else if (last.rir === 1 || rirDrop >= 2 || repDrop >= 2 && last.rir <= 2) {
    rule = "fatigue-hold";
    weight = last.weight;
    reps = Math.min(adjHi, Math.max(adjLo, last.reps));
    rationale = `Fatiga de hoy (RIR min ${minRir}) → mantén ${weight} kg × ${reps}.`;
  } else if (avgRir >= 2.5 && minRir >= 2 && last.reps >= adjLo) {
    rule = "comfortable-reps";
    weight = last.weight;
    const bump = avgRir >= 3 ? 2 : 1;
    reps = Math.min(adjHi, last.reps + bump);
    if (reps > last.reps) {
      rationale = `Series de hoy cómodas (RIR min ${minRir}) → ${weight} kg × ${reps} (+${reps - last.reps} rep).`;
    } else {
      rationale = `Techo del rango ${adjLo}–${adjHi} con RIR alto → mantén ${weight} kg × ${reps}; la próxima sesión sube peso.`;
    }
  } else {
    rule = "neutral-hold";
    weight = last.weight;
    reps = Math.min(adjHi, Math.max(adjLo, last.reps));
    rationale = `Según series de hoy (RIR min ${minRir}) → ${weight} kg × ${reps}.`;
  }
  if (weight <= 0 || reps <= 0)
    return abstain("intra", "nonpositive-result");
  return {
    recommendation: { weight, reps, rationale, phase, source: "intra" },
    explanation: {
      mode: "intra",
      rule,
      range: { lo: adjLo, hi: adjHi },
      positiveSetCount: sets.length,
      first: { ...first },
      last: { ...last },
      minRir,
      avgRir,
      rirDrop,
      repDrop,
      increment,
      rawWeight,
      roundingGrid,
      resultWeight: weight,
      weightDelta: weight - last.weight,
      fallbackStep: roundingGrid != null && (rule === "first-failure-backoff" ? !(roundWorkoutWeight(rawWeight, increment, first.weight) < first.weight) : !(roundWorkoutWeight(rawWeight, increment, last.weight) < last.weight)),
      limitations: ["caller-order", "caller-completion-filter", "rir-required"]
    }
  };
}
function computeWorkoutSuggestion(sessions, targetReps, increment, phase = null) {
  return evaluateWorkoutSuggestion(sessions, targetReps, increment, phase).recommendation;
}
function suggestNextSetFromToday(completedToday, optsOrTargetReps = {}, legacyIncrement = 2.5, legacyPhase = null) {
  return evaluateNextSetFromToday(completedToday, optsOrTargetReps, legacyIncrement, legacyPhase).recommendation;
}
const LB_TO_KG = 0.45359237;
const STEP_5LB_KG = 2.27;
const STEP_10LB_KG = 4.54;
const STEP_15LB_KG = 6.8;
const METRIC_GYM_STEPS = [1, 1.25, 2, 2.5, 3, 4, 5, 6, 7, 7.5, 8, 10];
const LIGHT_DUMBBELL_OR_ISOLATION_RE = /mancuerna|dumbbell|elevaci[oó]n(?:es)?\s+lateral|elev\.\s*lateral|p[aá]jaro|vuelo|face\s*pull|curl\s+(?:de\s+)?b[ií]ceps|curl\s+martillo|curl\s+concentrado|curl\s+predicador|patada|copa|mu[ñn]eca|antebrazo|encogimiento/i;
const CABLE_OR_PULLEY_RE = /polea|cable|cruces|jal[oó]n|pull\s*over|copa|rompecr[aá]neos|extensi[oó]n\s+(?:de\s+)?tr[ií]ceps|elev.*lateral/i;
const BARBELL_OR_HEAVY_MACHINE_RE = /barra|barbell|sentadilla|press\s+de\s+banca|banca|peso\s+muerto|deadlift|hip\s*thrust|prensa|hack|smith|hammer|extensi[oó]n\s+de\s+cu[aá]|femoral|aductores|remo\s+m[aá]quina|remo\s+con\s+barra/i;
function round1(n) {
  return Math.round(n * 10) / 10;
}
function round2(n) {
  return Math.round(n * 100) / 100;
}
function isPoundStackStep(step) {
  return Math.abs(step - STEP_5LB_KG) <= 0.08 || Math.abs(step - 2.3) <= 0.05 || Math.abs(step - STEP_10LB_KG) <= 0.08 || Math.abs(step - 4.5) <= 0.05 || Math.abs(step - STEP_15LB_KG) <= 0.08;
}
function looksLikePoundConvertedWeight(weight) {
  if (!Number.isFinite(weight) || weight <= 0)
    return false;
  const lbs = weight / LB_TO_KG;
  const nearest5Lb = Math.round(lbs / 5) * 5;
  if (nearest5Lb <= 0)
    return false;
  const expectedKg = nearest5Lb * LB_TO_KG;
  const frac = Math.abs(weight - Math.round(weight));
  const isNotIntegerOrHalf = frac > 0.05 && Math.abs(frac - 0.5) > 0.05;
  return isNotIntegerOrHalf && Math.abs(weight - expectedKg) <= 0.22;
}
function snapPoundLoad(targetKg) {
  const lbs = targetKg / LB_TO_KG;
  const nearest5Lb = Math.max(5, Math.round(lbs / 5) * 5);
  return round1(nearest5Lb * LB_TO_KG);
}
function cleanPhase(phase) {
  if (!phase)
    return null;
  if (typeof phase === "object")
    return phase.phase ?? null;
  return phase;
}
function parseTimestamp(value) {
  if (value == null)
    return null;
  const ms = value instanceof Date ? value.getTime() : typeof value === "number" ? value : Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}
function daysBetween(older, newer) {
  const a = parseTimestamp(older);
  const b = parseTimestamp(newer);
  if (a == null || b == null)
    return null;
  return Math.max(0, Math.floor((b - a) / (24 * 60 * 60 * 1e3)));
}
function snapToStandardStep(diff, isPoundStack) {
  if (isPoundStack) {
    if (Math.abs(diff - STEP_5LB_KG) <= 0.2)
      return STEP_5LB_KG;
    if (Math.abs(diff - STEP_10LB_KG) <= 0.25)
      return STEP_10LB_KG;
    if (Math.abs(diff - STEP_15LB_KG) <= 0.16)
      return STEP_15LB_KG;
  }
  for (const candidate of METRIC_GYM_STEPS) {
    if (Math.abs(diff - candidate) <= 0.15)
      return candidate;
  }
  return null;
}
function analyzeHistoryLoads(sessions) {
  if (!sessions || sessions.length === 0) {
    return { step: null, observedLoads: [], isPoundStack: false };
  }
  const weightFreq = /* @__PURE__ */ new Map();
  for (const session of sessions.slice(0, 20)) {
    for (const raw of session?.sets ?? []) {
      const eff = effectiveWorkoutSet(raw);
      if (eff.weight > 0 && eff.reps > 0) {
        const w = round2(eff.weight);
        weightFreq.set(w, (weightFreq.get(w) ?? 0) + 1);
      }
    }
  }
  if (weightFreq.size === 0) {
    return { step: null, observedLoads: [], isPoundStack: false };
  }
  const allUnique = [...weightFreq.keys()].sort((a, b) => a - b);
  const maxW = allUnique[allUnique.length - 1];
  const observedLoads = allUnique.filter((w) => w >= maxW * 0.25);
  let poundWeightHits = 0;
  let totalWeightHits = 0;
  for (const [w, freq] of weightFreq.entries()) {
    totalWeightHits += freq;
    if (looksLikePoundConvertedWeight(w))
      poundWeightHits += freq;
  }
  const isPoundStack = totalWeightHits >= 2 && poundWeightHits / totalWeightHits >= 0.45;
  const rawWorking = allUnique.filter((w) => w >= maxW * 0.5);
  const metricBaseWorking = !isPoundStack ? rawWorking.filter((w) => Math.abs(w - Math.round(w)) <= 0.05 || Math.abs(w * 2 % 2 - 1) <= 0.05) : [];
  const workingWeights = metricBaseWorking.length >= 2 && metricBaseWorking.length >= rawWorking.length * 0.5 ? metricBaseWorking : rawWorking;
  if (workingWeights.length < 2) {
    return { step: isPoundStack ? STEP_5LB_KG : null, observedLoads, isPoundStack };
  }
  const scores = /* @__PURE__ */ new Map();
  for (let i = 1; i < workingWeights.length; i++) {
    const wPrev = workingWeights[i - 1];
    const wCurr = workingWeights[i];
    const diff = round2(wCurr - wPrev);
    if (diff < 0.8 || diff > 15)
      continue;
    const snapped = snapToStandardStep(diff, isPoundStack);
    if (snapped != null) {
      const pairSupport = Math.min(weightFreq.get(wPrev) ?? 1, weightFreq.get(wCurr) ?? 1);
      const score = 1 + Math.min(3, pairSupport) * 0.5;
      scores.set(snapped, (scores.get(snapped) ?? 0) + score);
    }
  }
  if (isPoundStack && scores.has(STEP_5LB_KG)) {
    scores.set(STEP_5LB_KG, (scores.get(STEP_5LB_KG) ?? 0) + 1.2);
  }
  if (scores.size === 0) {
    return { step: isPoundStack ? STEP_5LB_KG : null, observedLoads, isPoundStack };
  }
  let bestStep = null;
  let bestScore = -1;
  for (const [step, score] of scores.entries()) {
    if (score > bestScore + 0.01 || Math.abs(score - bestScore) <= 0.01 && bestStep != null && step < bestStep) {
      bestScore = score;
      bestStep = step;
    }
  }
  return {
    step: bestStep,
    observedLoads,
    isPoundStack: isPoundStack || bestStep != null && isPoundStackStep(bestStep)
  };
}
function resolveExerciseLoadStep(params) {
  const { exerciseName = "", config, sessions, currentWeight } = params;
  const rawLoads = Array.isArray(config?.availableLoads) ? [...new Set(config.availableLoads.map(Number).filter((n) => Number.isFinite(n) && n > 0).map(round2))].sort((a, b) => a - b) : [];
  if (rawLoads.length > 0) {
    const diffs = [];
    for (let i = 1; i < rawLoads.length; i++)
      diffs.push(round2(rawLoads[i] - rawLoads[i - 1]));
    const fallbackInc = config?.increment != null && Number.isFinite(config.increment) && config.increment > 0 ? round2(config.increment) : 5;
    const medianStep = diffs.length > 0 ? diffs.sort((a, b) => a - b)[Math.floor(diffs.length / 2)] : fallbackInc;
    return {
      step: medianStep,
      source: "available-loads",
      availableLoads: rawLoads,
      observedLoads: rawLoads,
      isPoundStack: isPoundStackStep(medianStep)
    };
  }
  const history = analyzeHistoryLoads(sessions);
  if (config?.increment != null && Number.isFinite(config.increment) && config.increment > 0) {
    const inc = round2(config.increment);
    return {
      step: inc,
      source: "configured",
      availableLoads: [],
      observedLoads: history.observedLoads,
      isPoundStack: isPoundStackStep(inc)
    };
  }
  if (history.step != null) {
    return {
      step: history.step,
      source: "history-inferred",
      availableLoads: [],
      observedLoads: history.observedLoads,
      isPoundStack: history.isPoundStack
    };
  }
  const equip = (config?.equipment || "").toLowerCase();
  const isCable = equip.includes("polea") || equip.includes("cable") || CABLE_OR_PULLEY_RE.test(exerciseName);
  const isDumbbell = equip.includes("mancuerna") || equip.includes("dumbbell") || LIGHT_DUMBBELL_OR_ISOLATION_RE.test(exerciseName) && !BARBELL_OR_HEAVY_MACHINE_RE.test(exerciseName) && !isCable;
  const refWeight = currentWeight != null && currentWeight > 0 ? currentWeight : history.observedLoads.length > 0 ? history.observedLoads[history.observedLoads.length - 1] : null;
  const hasHalfKg = refWeight != null && Math.abs(refWeight * 2 % 2 - 1) < 0.05;
  const isPoundCurrent = refWeight != null && looksLikePoundConvertedWeight(refWeight);
  if (isCable && (isPoundCurrent || refWeight != null && refWeight <= 35)) {
    return {
      step: isPoundCurrent ? STEP_5LB_KG : 2.5,
      source: "equipment-default",
      availableLoads: [],
      observedLoads: history.observedLoads,
      isPoundStack: isPoundCurrent
    };
  }
  if (isDumbbell || refWeight != null && refWeight < 20 && !BARBELL_OR_HEAVY_MACHINE_RE.test(exerciseName)) {
    return {
      step: isPoundCurrent ? STEP_5LB_KG : hasHalfKg ? 2.5 : 2,
      source: "equipment-default",
      availableLoads: [],
      observedLoads: history.observedLoads,
      isPoundStack: isPoundCurrent
    };
  }
  return {
    step: 5,
    source: "equipment-default",
    availableLoads: [],
    observedLoads: history.observedLoads,
    isPoundStack: false
  };
}
function findObservedNeighbor(current, direction, resolved) {
  if (resolved.source === "configured")
    return null;
  const observed = resolved.observedLoads;
  if (!observed || observed.length < 2)
    return null;
  const minDelta = Math.max(0.8, resolved.step * 0.45);
  const maxDelta = Math.max(resolved.step * 1.45, resolved.step + 2.5);
  if (direction === "up") {
    const candidates2 = observed.filter((w) => w - current >= minDelta && w - current <= maxDelta);
    if (!candidates2.length)
      return null;
    return candidates2.reduce((best, w) => Math.abs(w - current - resolved.step) < Math.abs(best - current - resolved.step) ? w : best, candidates2[0]);
  }
  const candidates = observed.filter((w) => current - w >= minDelta && current - w <= maxDelta);
  if (!candidates.length)
    return null;
  return candidates.reduce((best, w) => Math.abs(current - w - resolved.step) < Math.abs(current - best - resolved.step) ? w : best, candidates[0]);
}
function stepUpLoad(current, resolved) {
  if (resolved.availableLoads.length > 0) {
    const next = resolved.availableLoads.find((w) => w > current + 0.01);
    return next ?? null;
  }
  const observedNext = findObservedNeighbor(current, "up", resolved);
  if (observedNext != null)
    return observedNext;
  const rawNext = current + resolved.step;
  if (resolved.isPoundStack || isPoundStackStep(resolved.step)) {
    return snapPoundLoad(rawNext);
  }
  return round2(rawNext);
}
function stepDownLoad(current, resolved) {
  if (resolved.availableLoads.length > 0) {
    for (let i = resolved.availableLoads.length - 1; i >= 0; i--) {
      if (resolved.availableLoads[i] < current - 0.01)
        return resolved.availableLoads[i];
    }
    return null;
  }
  const observedPrev = findObservedNeighbor(current, "down", resolved);
  if (observedPrev != null)
    return observedPrev;
  const rawPrev = current - resolved.step;
  if (rawPrev <= 0)
    return null;
  if (resolved.isPoundStack || isPoundStackStep(resolved.step)) {
    const snapped = snapPoundLoad(rawPrev);
    return snapped < current - 0.01 ? snapped : round1(rawPrev);
  }
  return round2(rawPrev);
}
function deloadLoad(current, resolved) {
  const target = current * 0.88;
  if (resolved.availableLoads.length > 0) {
    const lower = resolved.availableLoads.filter((w) => w < current - 0.01);
    if (!lower.length)
      return current;
    return lower.reduce((best, w) => Math.abs(w - target) < Math.abs(best - target) ? w : best, lower[0]);
  }
  if (resolved.source !== "configured" && resolved.observedLoads && resolved.observedLoads.length >= 2) {
    const lower = resolved.observedLoads.filter((w) => w < current - 0.01 && w >= current * 0.72);
    if (lower.length > 0) {
      return lower.reduce((best, w) => Math.abs(w - target) < Math.abs(best - target) ? w : best, lower[0]);
    }
  }
  const stepsDown = Math.max(1, Math.round(current * 0.12 / resolved.step));
  const rawCandidate = current - stepsDown * resolved.step;
  if (rawCandidate <= 0)
    return current;
  if (resolved.isPoundStack || isPoundStackStep(resolved.step)) {
    const snapped = snapPoundLoad(rawCandidate);
    return snapped < current - 0.01 ? snapped : round1(rawCandidate);
  }
  return round2(rawCandidate);
}
function projectLandingReps(weight, reps, rir, nextWeight) {
  if (weight <= 0 || nextWeight <= 0 || reps <= 0)
    return 0;
  const conservativeRir = rir != null && Number.isFinite(rir) ? Math.min(Math.max(0, rir), 2) : 1;
  const effectiveReps = Math.min(reps + conservativeRir, 30);
  const e1rm = weight * (1 + effectiveReps / 30);
  const maxAtNext = 30 * (e1rm / nextWeight - 1);
  return Math.max(0, Math.round(maxAtNext - 1));
}
function repsNeededForLanding(weight, nextWeight, targetLandingReps, hi) {
  if (weight <= 0 || nextWeight <= 0)
    return hi + 2;
  const neededE1rm = nextWeight * (1 + (targetLandingReps + 1) / 30);
  const neededTotalReps = Math.ceil(30 * (neededE1rm / weight - 1)) - 1;
  return Math.max(hi + 1, Math.min(hi + 6, neededTotalReps));
}
function extractWorkingSets(session, lo) {
  if (!session?.sets?.length)
    return null;
  const positive = session.sets.map(effectiveWorkoutSet).filter((s) => s.weight > 0 && s.reps > 0);
  if (!positive.length)
    return null;
  const nonEgo = lo > 3 ? positive.filter((s) => s.reps >= 3) : positive;
  const base = nonEgo.length > 0 ? nonEgo : positive;
  const maxW = Math.max(...base.map((s) => s.weight));
  const main = base.filter((s) => s.weight >= maxW * 0.72);
  const pool = main.length > 0 ? main : base;
  const intense = pool.filter((s) => s.rir == null || Number(s.rir) <= 3);
  const workPool = intense.length > 0 ? intense : pool;
  const topWeight = Math.max(...workPool.map((s) => s.weight));
  const setsAtWeight = workPool.filter((s) => Math.abs(s.weight - topWeight) < 0.01);
  const bestReps = Math.max(...setsAtWeight.map((s) => s.reps));
  const minReps = Math.min(...setsAtWeight.map((s) => s.reps));
  const rirs = setsAtWeight.map((s) => s.rir != null && Number.isFinite(Number(s.rir)) ? Number(s.rir) : null).filter((v) => v != null);
  const minRir = rirs.length ? Math.min(...rirs) : null;
  const bestSets = setsAtWeight.filter((s) => s.reps === bestReps);
  const bestSetRirs = bestSets.map((s) => s.rir != null && Number.isFinite(Number(s.rir)) ? Number(s.rir) : null).filter((v) => v != null);
  const bestRir = bestSetRirs.length ? Math.max(...bestSetRirs) : null;
  return { weight: round2(topWeight), bestReps, minReps, bestRir, minRir, setsAtWeight };
}
function computeHypertrophySuggestion(sessions, targetReps, options = {}) {
  if (!sessions || sessions.length === 0)
    return null;
  const range = parseRepRange(targetReps);
  const { lo, hi } = range;
  const phase = cleanPhase(options.phase);
  const latest = extractWorkingSets(sessions[0], lo);
  if (!latest)
    return null;
  const prev = sessions.length >= 2 ? extractWorkingSets(sessions[1], lo) : null;
  const stepInfo = resolveExerciseLoadStep({
    muscleGroup: options.muscleGroup,
    exerciseName: options.exerciseName,
    config: options.config,
    sessions,
    currentWeight: latest.weight
  });
  const nowRef = options.now ?? Date.now();
  const gapDays = daysBetween(sessions[0]?.date, nowRef);
  const prevGapDays = sessions.length >= 2 ? daysBetween(sessions[1]?.date, nowRef) : null;
  const make = (weight, reps, rationale, projectedLandingReps = null) => ({
    weight: round2(weight),
    reps: Math.max(1, Math.round(reps)),
    rationale,
    basedOn: sessions.length,
    phase,
    source: "inter",
    stepUsed: stepInfo.step,
    stepSource: stepInfo.source,
    projectedLandingReps
  });
  if (phase === "deload") {
    const w = deloadLoad(latest.weight, stepInfo);
    return make(w, lo, `Semana de descarga: baja a ${w} kg × ${lo} reps con técnica limpia (RIR 3–4).`);
  }
  if (gapDays != null && gapDays > 42) {
    const wasVeryEasy = latest.bestRir != null && latest.bestRir >= 3;
    const candidateDown = wasVeryEasy ? null : stepDownLoad(latest.weight, stepInfo);
    const dropRatio = candidateDown != null ? (latest.weight - candidateDown) / latest.weight : 1;
    const w = candidateDown != null && dropRatio <= 0.22 ? candidateDown : latest.weight;
    return make(w, lo, w < latest.weight ? `Llevas ${gapDays} días sin registrar este ejercicio: retoma con ${w} kg × ${lo} reps (RIR 2–3) para readaptarte sin fatiga excesiva.` : `Llevas ${gapDays} días sin registrar este ejercicio: retoma con ${w} kg × ${lo} reps controladas (RIR 2–3).`);
  }
  if (gapDays != null && gapDays > 14) {
    const targetR2 = Math.max(lo, Math.min(hi, latest.bestReps));
    return make(latest.weight, targetR2, `Pasaron ${gapDays} días desde la última sesión: consolida ${latest.weight} kg × ${targetR2} reps antes de subir carga.`);
  }
  if (prev && prev.weight > 0 && latest.weight < prev.weight * 0.85 && (prevGapDays == null || prevGapDays <= 14)) {
    const resumeWeight = prev.weight;
    const resumeReps = Math.max(lo, Math.min(hi, prev.minReps));
    return make(resumeWeight, resumeReps, `La última sesión (${latest.weight} kg) fue atípicamente ligera frente a tu referencia previa (${prev.weight} kg): retoma ${resumeWeight} kg × ${resumeReps} si te sientes recuperado.`);
  }
  const latestBelowHard = latest.bestReps < lo && (latest.minRir == null || latest.minRir <= 1);
  const prevBelowHard = prev != null && Math.abs(prev.weight - latest.weight) < 0.01 && prev.bestReps < lo && (prev.minRir == null || prev.minRir <= 1);
  if (latestBelowHard && prevBelowHard) {
    const down = stepDownLoad(latest.weight, stepInfo);
    const dropRatio = down != null ? (latest.weight - down) / latest.weight : 1;
    if (down != null && dropRatio <= 0.28) {
      return make(down, lo, `Dos sesiones seguidas por debajo de ${lo} reps con ${latest.weight} kg: ajusta a ${down} kg × ${lo} para volver al rango efectivo de hipertrofia.`);
    }
  }
  const allHitTop = latest.setsAtWeight.every((s) => s.reps >= hi);
  const allAtOrAboveFloor = latest.setsAtWeight.every((s) => s.reps >= lo);
  const topSetWithReserve = latest.bestReps >= hi && (latest.bestRir == null || latest.bestRir >= 1);
  const topSetExceeded = latest.bestReps >= hi + 1;
  const readyToStepUp = phase === "accumulation" ? allHitTop || topSetWithReserve && latest.minReps >= Math.max(lo, hi - 1) : phase === "intensification" ? allHitTop || latest.bestReps >= hi && allAtOrAboveFloor : allHitTop || topSetExceeded || topSetWithReserve && allAtOrAboveFloor;
  if (readyToStepUp) {
    const nextWeight = stepUpLoad(latest.weight, stepInfo);
    if (nextWeight == null) {
      const nextReps = latest.bestReps + 1;
      return make(latest.weight, nextReps, `Ya estás en la placa máxima configurada (${latest.weight} kg): progresa a ${nextReps} reps o agrega una serie.`);
    }
    const jumpRatio = (nextWeight - latest.weight) / latest.weight;
    const landing = projectLandingReps(latest.weight, latest.bestReps, latest.bestRir, nextWeight);
    const minSafeLanding = Math.max(5, jumpRatio > 0.15 ? lo - 1 : lo);
    if (landing >= minSafeLanding || latest.bestReps >= hi + 6 || jumpRatio <= 0.1) {
      const suggestedReps = lo === hi ? lo : Math.max(lo, Math.min(hi - 1, Math.max(lo, landing)));
      const delta2 = round2(nextWeight - latest.weight);
      return make(nextWeight, suggestedReps, `Dominaste ${latest.weight} kg × ${latest.bestReps}: sube +${delta2} kg a ${nextWeight} kg (aterrizaje estimado ~${suggestedReps} reps).`, landing);
    }
    const needed = repsNeededForLanding(latest.weight, nextWeight, minSafeLanding, hi);
    const bump2 = latest.bestRir != null && latest.bestRir >= 3 ? 2 : 1;
    const targetR2 = Math.min(needed, Math.max(latest.bestReps + bump2, hi + 1));
    const delta = round2(nextWeight - latest.weight);
    const pct = Math.round(jumpRatio * 100);
    return make(latest.weight, targetR2, `El siguiente escalón (${nextWeight} kg, +${delta} kg / +${pct}%) aún te sacaría del rango: consolida ${latest.weight} kg × ${targetR2} reps antes de subir.`, landing);
  }
  if (latest.bestReps >= hi && !allAtOrAboveFloor) {
    const targetR2 = Math.min(hi, Math.max(lo, latest.minReps + 1));
    return make(latest.weight, targetR2, `Tu mejor serie llegó a ${latest.bestReps} reps, pero bajaste de ${lo} en otra serie: mantén ${latest.weight} kg y sube las series posteriores a ${targetR2}+ reps.`);
  }
  if (latest.bestReps < lo) {
    const targetR2 = Math.min(lo, latest.bestReps + 1);
    return make(latest.weight, targetR2, `Última referencia ${latest.weight} kg × ${latest.bestReps} (bajo el rango ${lo}–${hi}): mantén el peso y busca ${targetR2} reps limpias.`);
  }
  const bump = latest.bestRir != null && latest.bestRir >= 3 ? 2 : 1;
  const targetR = Math.min(hi, latest.bestReps + bump);
  const rirNote = latest.bestRir != null ? ` (RIR ${latest.bestRir})` : "";
  return make(latest.weight, targetR, `Última sesión ${latest.weight} kg × ${latest.bestReps}${rirNote}: mantén el peso y busca ${targetR} reps.`);
}
function suggestHypertrophyNextSet(completedToday, options = {}) {
  if (!completedToday || completedToday.length === 0)
    return null;
  const lo = options.lo ?? 8;
  const hi = options.hi ?? 12;
  const phase = cleanPhase(options.phase);
  const parsed = completedToday.map((s) => ({
    weight: round2(Number(s.weight) || 0),
    reps: Math.round(Number(s.reps) || 0),
    rir: s.rir != null && s.rir !== "" && Number.isFinite(Number(s.rir)) ? Number(s.rir) : null
  })).filter((s) => s.weight > 0 && s.reps > 0);
  if (!parsed.length || parsed.some((s) => s.rir == null))
    return null;
  const sets = parsed;
  const first = sets[0];
  const last = sets[sets.length - 1];
  const sameWeightSets = sets.filter((s) => Math.abs(s.weight - last.weight) < 0.01);
  const firstAtSame = sameWeightSets[0];
  const rirDrop = sameWeightSets.length >= 2 ? firstAtSame.rir - last.rir : 0;
  const repDrop = sameWeightSets.length >= 2 ? firstAtSame.reps - last.reps : 0;
  const stepInfo = resolveExerciseLoadStep({
    muscleGroup: options.muscleGroup,
    exerciseName: options.exerciseName,
    config: options.config,
    sessions: options.historySessions,
    currentWeight: last.weight
  });
  const make = (weight, reps, rationale) => ({
    weight: round2(weight),
    reps: Math.max(1, Math.round(reps)),
    rationale,
    basedOn: sets.length,
    phase,
    source: "intra",
    stepUsed: stepInfo.step,
    stepSource: stepInfo.source
  });
  if (sets.length === 1 && first.rir >= 3 && first.reps >= hi && phase !== "deload") {
    const nextW = stepUpLoad(first.weight, stepInfo);
    if (nextW != null) {
      const landing = projectLandingReps(first.weight, first.reps, first.rir, nextW);
      if (landing >= lo) {
        const targetR = lo === hi ? lo : Math.max(lo, Math.min(hi, landing));
        return make(nextW, targetR, `Serie 1 muy cómoda (${first.weight} kg × ${first.reps} a RIR ${first.rir}): puedes subir a ${nextW} kg × ${targetR} hoy.`);
      }
    }
  }
  if (last.reps < lo) {
    const missedByOneHypertrophy = last.reps === lo - 1 && last.reps >= 5 && sameWeightSets.length === 1;
    if (missedByOneHypertrophy) {
      return make(last.weight, lo, `Quedaste a 1 rep del mínimo (${last.reps} de ${lo}): mantén ${last.weight} kg y busca ${lo} reps limpias.`);
    }
    const down = stepDownLoad(last.weight, stepInfo);
    const dropRatio = down != null ? (last.weight - down) / last.weight : 1;
    if (down != null && dropRatio <= 0.32) {
      return make(down, lo, `Bajaste del rango (${last.reps} < ${lo} reps): reduce 1 escalón a ${down} kg × ${lo} para mantener estímulo efectivo.`);
    }
    return make(last.weight, lo, `Mantén ${last.weight} kg y apunta a completar al menos ${lo} reps limpias.`);
  }
  if (sameWeightSets.length >= 2 && last.rir <= 0 && last.reps <= lo && repDrop >= 3) {
    const down = stepDownLoad(last.weight, stepInfo);
    const dropRatio = down != null ? (last.weight - down) / last.weight : 1;
    if (down != null && dropRatio <= 0.32) {
      const targetR = Math.min(hi, lo + 1);
      return make(down, targetR, `Caída fuerte de fatiga (-${repDrop} reps hasta RIR 0): baja 1 escalón a ${down} kg × ${targetR} para no perder calidad.`);
    }
  }
  if (last.rir <= 0) {
    const expectedReps = Math.max(lo, last.reps - 1);
    return make(last.weight, expectedReps, `Serie al fallo dentro del rango: mantén ${last.weight} kg y busca ${expectedReps} reps limpias.`);
  }
  if (last.rir === 1 || rirDrop >= 2) {
    const expectedReps = Math.max(lo, last.reps - (rirDrop >= 2 ? 1 : 0));
    return make(last.weight, expectedReps, `Zona productiva (RIR ${last.rir}): mantén ${last.weight} kg y apunta a ${expectedReps} reps.`);
  }
  if (last.rir === 2) {
    return make(last.weight, Math.min(hi, Math.max(lo, last.reps)), `Buen control (RIR 2): mantén ${last.weight} kg × ${Math.min(hi, Math.max(lo, last.reps))} reps.`);
  }
  const pushed = Math.min(hi, last.reps + 1);
  return make(last.weight, pushed, pushed > last.reps ? `Serie cómoda (RIR ${last.rir}): mantén ${last.weight} kg y empuja a ${pushed} reps.` : `En el techo (${hi} reps) con RIR ${last.rir}: mantén ${last.weight} kg × ${hi} hoy y sube carga la próxima sesión.`);
}
const TRAINING_TIMEZONE = "America/Mexico_City";
const civilFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TRAINING_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});
const offsetFormatter = new Intl.DateTimeFormat("en-US", { timeZone: TRAINING_TIMEZONE, timeZoneName: "shortOffset" });
function trainingCivilDate(instant) {
  return civilFormatter.format(instant instanceof Date ? instant : new Date(instant));
}
function trainingUtcOffsetMinutes(instant) {
  const part = offsetFormatter.formatToParts(instant).find((p) => p.type === "timeZoneName")?.value || "GMT-6";
  const match = part.match(/GMT([+-])(\d+)(?::(\d+))?/);
  if (!match)
    return -360;
  const sign = match[1] === "-" ? -1 : 1;
  return sign * (parseInt(match[2], 10) * 60 + (match[3] ? parseInt(match[3], 10) : 0));
}
function civilDayOfWeek(dateStr) {
  return (/* @__PURE__ */ new Date(`${dateStr}T12:00:00Z`)).getUTCDay();
}
function shiftTrainingCivilDate(dateStr, days) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !Number.isInteger(days))
    throw new RangeError("Invalid civil date/day count");
  const anchor = /* @__PURE__ */ new Date(`${dateStr}T12:00:00Z`);
  if (!Number.isFinite(anchor.getTime()) || anchor.toISOString().slice(0, 10) !== dateStr)
    throw new RangeError("Invalid civil date");
  anchor.setUTCDate(anchor.getUTCDate() + days);
  return anchor.toISOString().slice(0, 10);
}
function lastTrainingCivilDays(n, instant) {
  if (!Number.isInteger(n) || n < 0)
    throw new RangeError("Invalid civil day count");
  const today = trainingCivilDate(instant), days = [];
  for (let i = n - 1; i >= 0; i--)
    days.push(shiftTrainingCivilDate(today, -i));
  return days;
}
function legacyTrainingDayBounds(instant) {
  const dateStr = trainingCivilDate(instant), offsetMin = trainingUtcOffsetMinutes(instant);
  const sign = offsetMin <= 0 ? "-" : "+", abs = Math.abs(offsetMin);
  const offsetStr = `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
  const start = /* @__PURE__ */ new Date(`${dateStr}T00:00:00${offsetStr}`);
  return { start, end: new Date(start.getTime() + 864e5), dateStr };
}
function civilMidnight(dateStr) {
  const utc = (/* @__PURE__ */ new Date(`${dateStr}T00:00:00Z`)).getTime();
  let candidate = utc;
  for (let i = 0; i < 4; i++) {
    const next = utc - trainingUtcOffsetMinutes(new Date(candidate)) * 6e4;
    if (next === candidate)
      return new Date(next);
    candidate = next;
  }
  throw new RangeError("CDMX midnight did not resolve");
}
function trainingCivilDayBounds(instant) {
  const dateStr = trainingCivilDate(instant);
  return { start: civilMidnight(dateStr), end: civilMidnight(shiftTrainingCivilDate(dateStr, 1)), dateStr };
}
function trainingCivilWeek(instant) {
  const dateStr = trainingCivilDate(instant), weekday = civilDayOfWeek(dateStr);
  const startDay = shiftTrainingCivilDate(dateStr, -((weekday + 6) % 7));
  return { startDay, endDayExclusive: shiftTrainingCivilDate(startDay, 7) };
}
function addTrainingLoad(total, s, policy) {
  const pdf = policy === "legacy-pdf-zero-fallback";
  const w = pdf ? Number(s.weight) || 0 : Number(s.weight || 0);
  const r = pdf ? Number(s.reps) || 0 : Number(s.reps || 0);
  total += w * r;
  if (policy === "recorded-sides") {
    total += Number(s.weightRight || 0) * Number(s.repsRight || 0);
  } else if (policy !== "left-only" && (s.weightRight != null || s.repsRight != null)) {
    total += pdf ? (Number(s.weightRight) || w) * (Number(s.repsRight) || r) : Number(s.weightRight ?? s.weight ?? 0) * Number(s.repsRight ?? s.reps ?? 0);
  }
  return total;
}
function trainingLoadVolume(sets, policy) {
  let total = 0;
  for (const s of sets)
    total = addTrainingLoad(total, s, policy);
  return total;
}
function trainingSessionLoadSummary(sessions) {
  let total = 0, sets = 0;
  for (const session of sessions)
    for (const s of session.sets || []) {
      total = addTrainingLoad(total, s, "inherit-missing-right");
      sets++;
    }
  return { volume: total, sets };
}
function getActiveTrainingBlock(blocks) {
  const started = (blocks || []).filter((b) => b.startedAt != null);
  if (!started.length)
    return null;
  return started.reduce((latest, b) => b.startedAt && latest.startedAt && b.startedAt.getTime() > latest.startedAt.getTime() ? b : latest, started[0]);
}
function elapsedWeekInBlock(block, now) {
  if (!block?.startedAt)
    return null;
  const daysSince = Math.floor((now.getTime() - block.startedAt.getTime()) / 864e5);
  return Math.floor(daysSince / 7) + 1;
}
function routinePhaseStatusAt(routine, now) {
  const activeBlock = getActiveTrainingBlock(routine.blocks || []);
  if (activeBlock)
    return { isDeload: activeBlock.phase === "deload", source: "block", phase: activeBlock.phase, block: activeBlock };
  if (routine.adaptiveDeloadUntil && routine.adaptiveDeloadUntil.getTime() > now.getTime()) {
    return { isDeload: true, source: "adaptive", phase: "deload", until: routine.adaptiveDeloadUntil };
  }
  return { isDeload: false, source: null, phase: null };
}
const STOPWORDS = /* @__PURE__ */ new Set(["de", "del", "la", "el", "los", "las", "en", "o", "u", "y", "a", "con", "al", "para", "una", "un"]);
const MUSCLE_WORDS = /* @__PURE__ */ new Set([
  "biceps",
  "triceps",
  "pecho",
  "pectoral",
  "pectorales",
  "espalda",
  "dorsal",
  "dorsales",
  "hombro",
  "hombros",
  "deltoides",
  "pierna",
  "piernas",
  "cuadriceps",
  "cuadricep",
  "femoral",
  "femorales",
  "gluteo",
  "gluteos",
  "gemelo",
  "gemelos",
  "pantorrilla",
  "pantorrillas",
  "core",
  "abdomen",
  "abdominales",
  "abs",
  "trapecio",
  "trapecios",
  "antebrazo",
  "antebrazos",
  "aductor",
  "aductores",
  "abductor",
  "abductores"
]);
function stripMuscleParentheticals(s) {
  return s.replace(/\(([^)]*)\)/g, (_, inner) => {
    const words = inner.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[\s,/]+/).filter(Boolean);
    const allMuscle = words.length > 0 && words.every((w) => MUSCLE_WORDS.has(w));
    return allMuscle ? " " : ` ${inner} `;
  });
}
const SYNONYMS = {
  elev: "elevacion",
  elevaciones: "elevacion",
  elevacion: "elevacion",
  lateral: "lateral",
  laterales: "lateral",
  lat: "lateral",
  ext: "extension",
  extension: "extension",
  extensiones: "extension",
  flex: "flexion",
  flexion: "flexion",
  flexiones: "flexion",
  curls: "curl",
  curl: "curl",
  cruce: "cruce",
  cruces: "cruce",
  maq: "maquina",
  maquina: "maquina",
  mancuerna: "mancuerna",
  mancuernas: "mancuerna",
  post: "posterior",
  posterior: "posterior",
  ant: "anterior",
  anterior: "anterior",
  unilat: "unilateral",
  unilateral: "unilateral",
  bilat: "bilateral",
  bilateral: "bilateral",
  pierna: "pierna",
  piernas: "pierna",
  inverso: "inverso",
  inversos: "inverso",
  sentado: "sentado",
  sentada: "sentado"
};
function normalizeExerciseName(name) {
  return stripMuscleParentheticals(name || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/^[a-z]?\d+[.):\-\s]+/i, "").replace(/[()'"´`.,;/]/g, " ").replace(/\s+/g, " ").trim();
}
function canonicalExerciseKey(name) {
  const tokens = normalizeExerciseName(name).split(" ").filter((t) => t && !STOPWORDS.has(t)).map((t) => SYNONYMS[t] || t);
  return tokens.join(" ");
}
function isSameExercise(a, b) {
  return canonicalExerciseKey(a) === canonicalExerciseKey(b);
}
function effectiveSet(set) {
  const w = parseFloat(`${set.weight}`);
  const r = parseInt(`${set.reps}`);
  if (!w || !r)
    return null;
  const hasRight = set.weightRight != null || set.repsRight != null;
  const weight = hasRight ? Math.min(w, parseFloat(`${set.weightRight ?? w}`)) : w;
  const reps = hasRight ? Math.min(r, parseInt(`${set.repsRight ?? r}`)) : r;
  return { weight, reps };
}
function groupTrainingHistory(history, dayKey) {
  const pending = /* @__PURE__ */ new Map();
  (history || []).forEach((workout) => {
    const rawName = workout.exercise?.name;
    if (!rawName)
      return;
    const key = canonicalExerciseKey(rawName);
    if (!key)
      return;
    let g = pending.get(key);
    if (!g) {
      g = { names: /* @__PURE__ */ new Set(), muscleGroup: null, byDate: {} };
      pending.set(key, g);
    }
    g.names.add(rawName);
    if (!g.muscleGroup && workout.exercise?.muscleGroup)
      g.muscleGroup = workout.exercise.muscleGroup;
    const dateKey = dayKey(workout.date);
    (workout.sets || []).forEach((set) => {
      const eff = effectiveSet(set);
      if (!eff)
        return;
      (g.byDate[dateKey] || (g.byDate[dateKey] = [])).push(eff);
    });
  });
  const groups = /* @__PURE__ */ new Map();
  for (const [key, g] of pending) {
    const sessions = Object.keys(g.byDate).sort().map((dateKey) => {
      const sets = g.byDate[dateKey];
      let best = { weight: 0, reps: 0, rm: 0 };
      for (const s of sets) {
        const rm = cappedEpley1RM(s.weight, s.reps);
        if (rm > best.rm)
          best = { weight: s.weight, reps: s.reps, rm };
      }
      return { date: dateKey, best1RM: best.rm, weight: best.weight, reps: best.reps, sets };
    });
    groups.set(key, { names: g.names, muscleGroup: g.muscleGroup, sessions });
  }
  return groups;
}
function best1RMRecent(sessions, n = 3) {
  if (!sessions || !sessions.length)
    return 0;
  const recent = sessions.slice(-n);
  return Math.max(0, ...recent.map((s) => s.best1RM || 0));
}
function bestOneRepMaxForTarget(sessions, targetReps, n = 3) {
  if (!sessions || !sessions.length)
    return 0;
  const maxEligibleReps = (Number(targetReps) || 1) + 1;
  const eligible = [];
  for (const s of sessions) {
    const daySets = s.sets && s.sets.length ? s.sets : [{ weight: s.weight, reps: s.reps }];
    const bestEligibleRM = Math.max(0, ...daySets.filter((x) => Number(x.reps) <= maxEligibleReps).map((x) => cappedEpley1RM(x.weight, x.reps)));
    if (bestEligibleRM > 0)
      eligible.push(bestEligibleRM);
  }
  const recent = eligible.slice(-n);
  return recent.length ? Math.max(...recent) : 0;
}
function detectPlateau(sessions, { minSessions = 4, windowSize = 6 } = {}) {
  if (!sessions || sessions.length < minSessions) {
    return { isPlateaued: false, sessionsConsidered: sessions?.length || 0, olderBest1RM: 0, recentBest1RM: 0 };
  }
  const sampleWindow = sessions.slice(-Math.min(windowSize, sessions.length));
  const splitAt = Math.floor(sampleWindow.length / 2);
  const olderHalf = sampleWindow.slice(0, splitAt);
  const recentHalf = sampleWindow.slice(splitAt);
  const olderBest1RM = Math.max(0, ...olderHalf.map((s) => s.best1RM || 0));
  const recentBest1RM = Math.max(0, ...recentHalf.map((s) => s.best1RM || 0));
  return {
    isPlateaued: recentBest1RM <= olderBest1RM,
    sessionsConsidered: sampleWindow.length,
    olderBest1RM,
    recentBest1RM
  };
}
function detectPlateauForExercise(workoutLogs) {
  const byDay = /* @__PURE__ */ new Map();
  for (const log of workoutLogs) {
    const dayKey = trainingCivilDate(log.date);
    let best = byDay.get(dayKey) || 0;
    for (const set of log.sets) {
      const eff = effectiveWorkoutSet(set);
      if (eff.weight <= 0 || eff.reps <= 0)
        continue;
      const rm = personalRecordEpley1RM(eff.weight, eff.reps);
      if (rm > best)
        best = rm;
    }
    byDay.set(dayKey, best);
  }
  const sessions = [...byDay.keys()].sort().map((day) => ({ best1RM: byDay.get(day) || 0 }));
  return detectPlateau(sessions).isPlateaued;
}
function linearRegression(dataPoints) {
  if (!dataPoints || dataPoints.length < 2)
    return { slope: 0, r2: 0 };
  const n = dataPoints.length;
  const sumX = dataPoints.reduce((sum, p) => sum + p.x, 0);
  const sumY = dataPoints.reduce((sum, p) => sum + p.y, 0);
  const sumXY = dataPoints.reduce((sum, p) => sum + p.x * p.y, 0);
  const sumX2 = dataPoints.reduce((sum, p) => sum + p.x * p.x, 0);
  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0)
    return { slope: 0, r2: 0 };
  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;
  const yMean = sumY / n;
  const ssTotal = dataPoints.reduce((sum, p) => sum + Math.pow(p.y - yMean, 2), 0);
  const ssResidual = dataPoints.reduce((sum, p) => sum + Math.pow(p.y - (slope * p.x + intercept), 2), 0);
  const r2 = ssTotal > 0 ? 1 - ssResidual / ssTotal : 0;
  return { slope, r2 };
}
exports.adjustRepRangeForPhase = adjustRepRangeForPhase;
exports.best1RMRecent = best1RMRecent;
exports.bestOneRepMaxForTarget = bestOneRepMaxForTarget;
exports.canonicalExerciseKey = canonicalExerciseKey;
exports.cappedEpley1RM = cappedEpley1RM;
exports.civilDayOfWeek = civilDayOfWeek;
exports.computeHypertrophySuggestion = computeHypertrophySuggestion;
exports.computeWorkoutSuggestion = computeWorkoutSuggestion;
exports.convertLegacyShortcutRir = convertLegacyShortcutRir;
exports.deloadLoad = deloadLoad;
exports.detectPlateau = detectPlateau;
exports.detectPlateauForExercise = detectPlateauForExercise;
exports.effectiveWorkoutSet = effectiveWorkoutSet;
exports.elapsedWeekInBlock = elapsedWeekInBlock;
exports.evaluateNextSetFromToday = evaluateNextSetFromToday;
exports.evaluateWorkoutSuggestion = evaluateWorkoutSuggestion;
exports.formRirToStoredRpe = formRirToStoredRpe;
exports.getActiveTrainingBlock = getActiveTrainingBlock;
exports.groupTrainingHistory = groupTrainingHistory;
exports.isSameExercise = isSameExercise;
exports.lastTrainingCivilDays = lastTrainingCivilDays;
exports.legacyTrainingDayBounds = legacyTrainingDayBounds;
exports.linearRegression = linearRegression;
exports.normalizeExerciseName = normalizeExerciseName;
exports.parseCanonicalWorkoutEffort = parseCanonicalWorkoutEffort;
exports.parseLegacyShortcutEffort = parseLegacyShortcutEffort;
exports.parseRepRange = parseRepRange;
exports.personalRecordEpley1RM = personalRecordEpley1RM;
exports.pickWorkReference = pickWorkReference;
exports.projectLandingReps = projectLandingReps;
exports.resolveExerciseLoadStep = resolveExerciseLoadStep;
exports.resolveWeightIncrement = resolveWeightIncrement;
exports.rirToStoredRpe = rirToStoredRpe;
exports.roundWorkoutWeight = roundWorkoutWeight;
exports.routinePhaseStatusAt = routinePhaseStatusAt;
exports.selectHistoricalPersonalRecord = selectHistoricalPersonalRecord;
exports.shiftTrainingCivilDate = shiftTrainingCivilDate;
exports.stepDownLoad = stepDownLoad;
exports.stepUpLoad = stepUpLoad;
exports.storedRpeToFormRir = storedRpeToFormRir;
exports.storedRpeToRir = storedRpeToRir;
exports.suggestHypertrophyNextSet = suggestHypertrophyNextSet;
exports.suggestNextSetFromToday = suggestNextSetFromToday;
exports.trainingCivilDate = trainingCivilDate;
exports.trainingCivilDayBounds = trainingCivilDayBounds;
exports.trainingCivilWeek = trainingCivilWeek;
exports.trainingLoadVolume = trainingLoadVolume;
exports.trainingSessionLoadSummary = trainingSessionLoadSummary;
exports.trainingUtcOffsetMinutes = trainingUtcOffsetMinutes;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidHJhaW5pbmcuY2pzIiwic291cmNlcyI6WyIuLi8uLi8uLi9ub2RlX21vZHVsZXMvQG5leGxpZnQvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL2VmZm9ydC5qcyIsIi4uLy4uLy4uL25vZGVfbW9kdWxlcy9AbmV4bGlmdC9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvcGVyZm9ybWFuY2UuanMiLCIuLi8uLi8uLi9ub2RlX21vZHVsZXMvQG5leGxpZnQvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL3BlcnNvbmFsUmVjb3Jkcy5qcyIsIi4uLy4uLy4uL25vZGVfbW9kdWxlcy9AbmV4bGlmdC9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvc21hcnRMb2FkaW5nLmpzIiwiLi4vLi4vLi4vbm9kZV9tb2R1bGVzL0BuZXhsaWZ0L3NoYXJlZC9kaXN0L2RvbWFpbi90cmFpbmluZy9oeXBlcnRyb3BoeUxvYWRpbmcuanMiLCIuLi8uLi8uLi9ub2RlX21vZHVsZXMvQG5leGxpZnQvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL2NhbGVuZGFyLmpzIiwiLi4vLi4vLi4vbm9kZV9tb2R1bGVzL0BuZXhsaWZ0L3NoYXJlZC9kaXN0L2RvbWFpbi90cmFpbmluZy92b2x1bWUuanMiLCIuLi8uLi8uLi9ub2RlX21vZHVsZXMvQG5leGxpZnQvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL21lc29jeWNsZXMuanMiLCIuLi8uLi8uLi9ub2RlX21vZHVsZXMvQG5leGxpZnQvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL2V4ZXJjaXNlSWRlbnRpdHkuanMiLCIuLi8uLi8uLi9ub2RlX21vZHVsZXMvQG5leGxpZnQvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL3Byb2dyZXNzLmpzIl0sInNvdXJjZXNDb250ZW50IjpbImV4cG9ydCBmdW5jdGlvbiByaXJUb1N0b3JlZFJwZShyaXIpIHtcbiAgICByZXR1cm4geyBraW5kOiAnc3RvcmVkLXJwZScsIHZhbHVlOiAxMCAtIHJpci52YWx1ZSB9O1xufVxuZXhwb3J0IGZ1bmN0aW9uIHN0b3JlZFJwZVRvUmlyKHJwZSkge1xuICAgIHJldHVybiB7IGtpbmQ6ICdpbmZlcnJlZC1yaXInLCB2YWx1ZTogMTAgLSBycGUudmFsdWUgfTtcbn1cbi8qKiBOdWxsYWJsZSBmb3JtIGFkYXB0ZXJzIHByZXNlcnZlIGFic2VuY2UgYW5kIHRoZSBleGlzdGluZyBhcml0aG1ldGljIGV4YWN0bHkuXG4gKiBUaGV5IGRvIG5vdCBjbGFtcCBpbXBvcnRlZCBoaXN0b3JpY2FsIHZhbHVlcyB0byB0b2RheSdzIFVJIGJ1dHRvbnMuICovXG5leHBvcnQgZnVuY3Rpb24gZm9ybVJpclRvU3RvcmVkUnBlKHJpcikge1xuICAgIHJldHVybiByaXIgPT0gbnVsbCA/IG51bGwgOiByaXJUb1N0b3JlZFJwZSh7IGtpbmQ6ICd1c2VyLXJpcicsIHZhbHVlOiByaXIgfSkudmFsdWU7XG59XG5leHBvcnQgZnVuY3Rpb24gc3RvcmVkUnBlVG9Gb3JtUmlyKHJwZSkge1xuICAgIHJldHVybiBycGUgPT0gbnVsbCA/IG51bGwgOiBzdG9yZWRScGVUb1Jpcih7IGtpbmQ6ICdzdG9yZWQtcnBlJywgdmFsdWU6IHJwZSB9KS52YWx1ZTtcbn1cbi8vIHBhcnNlRmxvYXQgcGVyZm9ybXMgVG9TdHJpbmcgd2l0aCB0aGUgc3RyaW5nIGhpbnQuIFN0cmluZyhTeW1ib2wpIGhhcyBhXG4vLyBzcGVjaWFsIGV4ZW1wdGlvbiB0aGF0IHBhcnNlRmxvYXQgZG9lcyBub3Q6IHByZXNlcnZlIHRoYXQgVHlwZUVycm9yIHRvby5cbmZ1bmN0aW9uIHNob3J0Y3V0RmxvYXQodmFsdWUpIHtcbiAgICBpZiAodHlwZW9mIHZhbHVlID09PSAnc3ltYm9sJylcbiAgICAgICAgdGhyb3cgbmV3IFR5cGVFcnJvcignQ2Fubm90IGNvbnZlcnQgYSBTeW1ib2wgdmFsdWUgdG8gYSBzdHJpbmcnKTtcbiAgICByZXR1cm4gcGFyc2VGbG9hdChTdHJpbmcodmFsdWUpKTtcbn1cbi8qKiBVbmJvdW5kZWQgaGlzdG9yaWNhbCBoZWxwZXI7IE5PVCB0aGUgU2hvcnRjdXQgcmVxdWVzdCB2YWxpZGF0b3IuICovXG5leHBvcnQgZnVuY3Rpb24gY29udmVydExlZ2FjeVNob3J0Y3V0UmlyKHJhd1Jpcikge1xuICAgIHJldHVybiByYXdSaXIgIT0gbnVsbCAmJiBOdW1iZXIuaXNGaW5pdGUoc2hvcnRjdXRGbG9hdChyYXdSaXIpKSA/IDEwIC0gc2hvcnRjdXRGbG9hdChyYXdSaXIpIDogbnVsbDtcbn1cbi8qKiBFeGFjdCBsZWdhY3kgbG9nLXNldCBwb2xpY3k6IHBlcm1pc3NpdmUgcGFyc2VGbG9hdCwgcmlyIHByaW9yaXR5LCBnYXAgKDQsNilcbiAqIHJlamVjdGVkLCBtaXNzaW5nID0+IFJJUjAvUlBFMTAuIE5vIG1vZGVybiBBUEkgb3IgYmFja3VwIG1heSB1c2UgdGhpcyBwYXJzZXIuICovXG5leHBvcnQgZnVuY3Rpb24gcGFyc2VMZWdhY3lTaG9ydGN1dEVmZm9ydChib2R5KSB7XG4gICAgY29uc3QgaW52YWxpZCA9IHsgc3RhdGU6ICdpbnZhbGlkJywgZXJyb3I6ICdSSVIgaW52w6FsaWRvICh1c2EgMC00LCByZXBzIGVuIHJlY8OhbWFyYSknIH07XG4gICAgY29uc3QgaGFzUmlyID0gYm9keS5yaXIgIT0gbnVsbCAmJiBTdHJpbmcoYm9keS5yaXIpLnRyaW0oKSAhPT0gJyc7XG4gICAgY29uc3QgaGFzUnBlID0gYm9keS5ycGUgIT0gbnVsbCAmJiBTdHJpbmcoYm9keS5ycGUpLnRyaW0oKSAhPT0gJyc7XG4gICAgaWYgKGhhc1Jpcikge1xuICAgICAgICBjb25zdCByYXdSaXIgPSBzaG9ydGN1dEZsb2F0KGJvZHkucmlyKTtcbiAgICAgICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUocmF3UmlyKSB8fCByYXdSaXIgPCAwIHx8IHJhd1JpciA+IDQpXG4gICAgICAgICAgICByZXR1cm4gaW52YWxpZDtcbiAgICAgICAgcmV0dXJuIHsgc3RhdGU6ICdpbnRlcnByZXRlZCcsIGNvbnRleHQ6ICdsZWdhY3ktc2hvcnRjdXQnLCBpbnRlcnByZXRhdGlvbjogJ2V4cGxpY2l0LXJpcicsIHJhd1Jpciwgc3RvcmVkUnBlOiAxMCAtIHJhd1JpciB9O1xuICAgIH1cbiAgICBpZiAoaGFzUnBlKSB7XG4gICAgICAgIGNvbnN0IHBhcnNlZCA9IHNob3J0Y3V0RmxvYXQoYm9keS5ycGUpO1xuICAgICAgICBpZiAoIU51bWJlci5pc0Zpbml0ZShwYXJzZWQpKVxuICAgICAgICAgICAgcmV0dXJuIGludmFsaWQ7XG4gICAgICAgIGlmIChwYXJzZWQgPj0gMCAmJiBwYXJzZWQgPD0gNClcbiAgICAgICAgICAgIHJldHVybiB7IHN0YXRlOiAnaW50ZXJwcmV0ZWQnLCBjb250ZXh0OiAnbGVnYWN5LXNob3J0Y3V0JywgaW50ZXJwcmV0YXRpb246ICdsZWdhY3ktcnBlLWFzLXJpcicsIHJhd1JpcjogcGFyc2VkLCBzdG9yZWRScGU6IDEwIC0gcGFyc2VkIH07XG4gICAgICAgIGlmIChwYXJzZWQgPj0gNiAmJiBwYXJzZWQgPD0gMTApXG4gICAgICAgICAgICByZXR1cm4geyBzdGF0ZTogJ2ludGVycHJldGVkJywgY29udGV4dDogJ2xlZ2FjeS1zaG9ydGN1dCcsIGludGVycHJldGF0aW9uOiAnc3RvcmVkLXJwZScsIHJhd1JpcjogMTAgLSBwYXJzZWQsIHN0b3JlZFJwZTogcGFyc2VkIH07XG4gICAgICAgIHJldHVybiBpbnZhbGlkO1xuICAgIH1cbiAgICByZXR1cm4geyBzdGF0ZTogJ2ludGVycHJldGVkJywgY29udGV4dDogJ2xlZ2FjeS1zaG9ydGN1dCcsIGludGVycHJldGF0aW9uOiAnbWlzc2luZy1kZWZhdWx0JywgcmF3UmlyOiAwLCBzdG9yZWRScGU6IDEwIH07XG59XG4vKiogdjEgcmVxdWVzdCByZXByZXNlbnRhdGlvbiwgTk9UIGZ1bGwgU2V0TG9nIHZhbGlkYXRpb24uIFRoZSBleGlzdGluZyBzYW5pdGl6ZXJcbiAqIHN0aWxsIGVuZm9yY2VzIHN0b3JlZCByYW5nZSAwLi4xMCBhbmQgbWFuZGF0b3J5IGVmZm9ydCBmb3IgcG9zaXRpdmUgd29yay5cbiAqIE5vIHNvdXJjZSBwYXJhbWV0ZXI6IHNvdXJjZT1zaG9ydGN1dCBjYW5ub3QgYWN0aXZhdGUgbGVnYWN5IGludGVycHJldGF0aW9uLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlQ2Fub25pY2FsV29ya291dEVmZm9ydChzZXQpIHtcbiAgICBmb3IgKGNvbnN0IGZpZWxkIG9mIFsncnBlJywgJ3JpciddKSB7XG4gICAgICAgIGNvbnN0IHZhbHVlID0gc2V0W2ZpZWxkXTtcbiAgICAgICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQgfHwgKGZpZWxkID09PSAncnBlJyAmJiB2YWx1ZSA9PT0gbnVsbCkpXG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgaWYgKHR5cGVvZiB2YWx1ZSAhPT0gJ251bWJlcicgfHwgIU51bWJlci5pc0Zpbml0ZSh2YWx1ZSkgfHwgIU51bWJlci5pc0ludGVnZXIodmFsdWUpKVxuICAgICAgICAgICAgcmV0dXJuIHsgc3RhdGU6ICdpbnZhbGlkJywgZmllbGQsIG1lc3NhZ2U6IGBJbnZhbGlkICR7ZmllbGR9YCB9O1xuICAgIH1cbiAgICBpZiAoc2V0LnJpciAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIGNvbnN0IHJpciA9IHNldC5yaXI7XG4gICAgICAgIGlmICh0eXBlb2YgcmlyICE9PSAnbnVtYmVyJyB8fCByaXIgPCAwIHx8IHJpciA+IDQpXG4gICAgICAgICAgICByZXR1cm4geyBzdGF0ZTogJ2ludmFsaWQnLCBmaWVsZDogJ3JpcicsIG1lc3NhZ2U6ICdyaXIgbXVzdCBiZSBhbiBpbnRlZ2VyIGZyb20gMCB0byA0JyB9O1xuICAgICAgICBpZiAoc2V0LnJwZSAhPT0gdW5kZWZpbmVkICYmIHNldC5ycGUgIT09IDEwIC0gcmlyKVxuICAgICAgICAgICAgcmV0dXJuIHsgc3RhdGU6ICdpbnZhbGlkJywgZmllbGQ6ICdycGUnLCBtZXNzYWdlOiAncmlyIGFuZCBycGUgY29uZmxpY3QnIH07XG4gICAgICAgIHJldHVybiB7IHN0YXRlOiAnaW50ZXJwcmV0ZWQnLCBjb250ZXh0OiAnY2Fub25pY2FsLXdvcmtvdXQnLCBzdG9yZWRScGU6IDEwIC0gcmlyIH07XG4gICAgfVxuICAgIC8vIE5hcnJvdyB1bmtub3duIGluZGVwZW5kZW50bHk7IHRoZSBsb29wIGFib3ZlIHByZXNlcnZlcyBlcnJvciBwcmVjZWRlbmNlLlxuICAgIGlmICh0eXBlb2Ygc2V0LnJwZSA9PT0gJ251bWJlcicpXG4gICAgICAgIHJldHVybiB7IHN0YXRlOiAnaW50ZXJwcmV0ZWQnLCBjb250ZXh0OiAnY2Fub25pY2FsLXdvcmtvdXQnLCBzdG9yZWRScGU6IHNldC5ycGUgfTtcbiAgICByZXR1cm4geyBzdGF0ZTogJ21pc3NpbmcnLCBjb250ZXh0OiAnY2Fub25pY2FsLXdvcmtvdXQnLCBzdG9yZWRScGU6IHNldC5ycGUgPT09IG51bGwgPyBudWxsIDogdW5kZWZpbmVkIH07XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD1lZmZvcnQuanMubWFwIiwiLyoqXG4gKiBIaXN0b3JpY2FsIGhpc3RvcnkvZ29hbCBlc3RpbWF0ZSwgaW4ga2cuIFRoaXMgaXMgTk9UIHRoZSBwZXJzaXN0ZWQgUFIgcG9saWN5LlxuICogTnVtYmVyIGNvZXJjaW9uIGFuZCB8fCAwIGRlbGliZXJhdGVseSBwcmVzZXJ2ZSBsZWdhY3kgSlMgY2FsbGVycyAoaW5jbHVkaW5nXG4gKiBudWxsL3VuZGVmaW5lZCk7IGlucHV0cyBhcmUgdW5rbm93biBiZWNhdXNlIHRoaXMgYm91bmRhcnkgYWxyZWFkeSBjb2VyY2VzLlxuICogT25lIHJlcCByZXR1cm5zIHdlaWdodDsgPjM2IHJlcHMgYXJlIGNhcHBlZCBhdCAzNjsgbm8gcm91bmRpbmcvdG9sZXJhbmNlLlxuICogRmluaXRlIG5vbm5lZ2F0aXZlIHRyYWluaW5nIGlucHV0cyBwcm9kdWNlIGZpbml0ZSByZXN1bHRzIHdpdGhpbiBBUEkgbGltaXRzLlxuICogTmFOIGJlY29tZXMgMDsgaW5maW5pdGllcyBhbmQgTnVtYmVyIGNvbnZlcnNpb24gZXhjZXB0aW9ucyByZW1haW4gaGlzdG9yaWNhbC5cbiAqIEFuIGVzdGltYXRlIGlzIG5vdCBhIG1lYXN1cmVkIG1heGltdW0gb3IgYSBwaHlzaW9sb2dpY2FsIGd1YXJhbnRlZS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNhcHBlZEVwbGV5MVJNKHdlaWdodCwgcmVwcykge1xuICAgIGNvbnN0IHcgPSBOdW1iZXIod2VpZ2h0KSB8fCAwO1xuICAgIGxldCByID0gTnVtYmVyKHJlcHMpIHx8IDA7XG4gICAgaWYgKHcgPD0gMCB8fCByIDw9IDApXG4gICAgICAgIHJldHVybiAwO1xuICAgIGlmIChyID09PSAxKVxuICAgICAgICByZXR1cm4gdztcbiAgICBpZiAociA+IDM2KVxuICAgICAgICByID0gMzY7XG4gICAgcmV0dXJuIHcgKiAoMSArIHIgLyAzMCk7XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD1wZXJmb3JtYW5jZS5qcy5tYXAiLCIvKiogUGVyc2lzdGVkIFBSIHBvbGljeSwgbm90IGNhcHBlZCBoaXN0b3J5L1NtYXJ0IExvYWRpbmcgb3IgUERGIHBvbGljeS5cbiAqIENhbGxlciBoYXMgY29lcmNlZCBwb3NpdGl2ZSB3b3JrLiAxPHJlcHM8MzcgZXh0cmFwb2xhdGVzOyBhbGwgb3RoZXIgcmVwc1xuICogcmV0dXJuIGxvYWQuIE5vIHJvdW5kaW5nIG9yIGVwc2lsb24uIERlY2ltYWwgbGVnYWN5IHJlcHMgcmVtYWluIGNvbXBhdGlibGUuICovXG5leHBvcnQgZnVuY3Rpb24gcGVyc29uYWxSZWNvcmRFcGxleTFSTSh3ZWlnaHRLZywgcmVwZXRpdGlvbnMpIHtcbiAgICByZXR1cm4gKHJlcGV0aXRpb25zID4gMSAmJiByZXBldGl0aW9ucyA8IDM3KSA/IHdlaWdodEtnICogKDEgKyByZXBldGl0aW9ucyAvIDMwKSA6IHdlaWdodEtnO1xufVxuLyoqIEl0ZXJhdGUgZXhhY3RseSBpbiBjYWxsZXIgb3JkZXIsIGxlZnQgYmVmb3JlIHJpZ2h0LCBzdHJpY3QgPiByZXRhaW5zIGZpcnN0XG4gKiBiaW5hcnkgdGllLiBSaWdodCBudWxsaXNoIGZpZWxkcyBpbmhlcml0IGxlZnQ7IHplcm8gcmVtYWlucyB6ZXJvLiBjb21wbGV0ZWRcbiAqIGlzIGRlbGliZXJhdGVseSBub3QgYSBmaWx0ZXIuIENhbGxlciBhbG9uZSBzZWxlY3RzIGF1dGhvcml6ZWQgaGlzdG9yeSBhbmRcbiAqIHBlcnNpc3RzIHRoZSByZXN1bHQgaW5zaWRlIGl0cyBTUUwgdHJhbnNhY3Rpb24uIE8oc2V0cyksIE8oMSkgZXh0cmEgc3RhdGUuICovXG5leHBvcnQgZnVuY3Rpb24gc2VsZWN0SGlzdG9yaWNhbFBlcnNvbmFsUmVjb3JkKGxvZ3MpIHtcbiAgICBsZXQgYmVzdCA9IG51bGw7XG4gICAgZm9yIChjb25zdCBsb2cgb2YgbG9ncykge1xuICAgICAgICBmb3IgKGNvbnN0IHMgb2YgbG9nLnNldHMpIHtcbiAgICAgICAgICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSBbeyB3OiBzLndlaWdodCwgcjogcy5yZXBzIH1dO1xuICAgICAgICAgICAgaWYgKHMud2VpZ2h0UmlnaHQgIT0gbnVsbCB8fCBzLnJlcHNSaWdodCAhPSBudWxsKSB7XG4gICAgICAgICAgICAgICAgY2FuZGlkYXRlcy5wdXNoKHsgdzogcy53ZWlnaHRSaWdodCA/PyBzLndlaWdodCwgcjogcy5yZXBzUmlnaHQgPz8gcy5yZXBzIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgZm9yIChjb25zdCBjIG9mIGNhbmRpZGF0ZXMpIHtcbiAgICAgICAgICAgICAgICBjb25zdCB3ID0gTnVtYmVyKGMudykgfHwgMDtcbiAgICAgICAgICAgICAgICBjb25zdCByID0gTnVtYmVyKGMucikgfHwgMDtcbiAgICAgICAgICAgICAgICBpZiAodyA8PSAwIHx8IHIgPD0gMClcbiAgICAgICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICAgICAgY29uc3QgZXN0ID0gcGVyc29uYWxSZWNvcmRFcGxleTFSTSh3LCByKTtcbiAgICAgICAgICAgICAgICBpZiAoIWJlc3QgfHwgZXN0ID4gYmVzdC5lc3QxUk0pXG4gICAgICAgICAgICAgICAgICAgIGJlc3QgPSB7IHdlaWdodDogdywgcmVwczogciwgZXN0MVJNOiBlc3QsIGRhdGU6IGxvZy5kYXRlIH07XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3Q7XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD1wZXJzb25hbFJlY29yZHMuanMubWFwIiwiaW1wb3J0IHsgc3RvcmVkUnBlVG9SaXIgfSBmcm9tICcuL2VmZm9ydC5qcyc7XG5mdW5jdGlvbiBhYnN0YWluKG1vZGUsIHJlYXNvbikge1xuICAgIHJldHVybiB7IHJlY29tbWVuZGF0aW9uOiBudWxsLCBleHBsYW5hdGlvbjogeyBtb2RlLCBydWxlOiAnYWJzdGFpbicsIHJlYXNvbiB9IH07XG59XG5mdW5jdGlvbiBhbGxIYXZlS25vd25SaXIoc2V0cykge1xuICAgIHJldHVybiAhc2V0cy5zb21lKHMgPT4gcy5yaXIgPT0gbnVsbCB8fCAhTnVtYmVyLmlzRmluaXRlKHMucmlyKSk7XG59XG5mdW5jdGlvbiB3ZWlnaHRHcmlkKGluY3JlbWVudCwgYmFzZSkge1xuICAgIHJldHVybiAoTWF0aC5hYnMoYmFzZSAlIGluY3JlbWVudCkgPCAwLjAxKSA/IGluY3JlbWVudCA6IDAuNTtcbn1cbi8qKiBFQ01BU2NyaXB0IFRvUHJpbWl0aXZlKG51bWJlcikgdGhlbiBUb051bWJlciwgZm9yIHRoZSBvbGQgc3VidHJhY3Rpb24gYW5kXG4gKiBNYXRoLm1pbiBib3VuZGFyaWVzLiBOdW1iZXIoQmlnSW50KSBpcyBwZXJtaXNzaXZlOyBhcml0aG1ldGljIHdhcyBub3QuIE5vXG4gKiBub3JtYWxpemF0aW9uIG9mIHJhdyByaXIgaXMgcGVyZm9ybWVkIGJ5IGVmZmVjdGl2ZVdvcmtvdXRTZXQuICovXG5mdW5jdGlvbiBsZWdhY3lBcml0aG1ldGljTnVtYmVyKHZhbHVlKSB7XG4gICAgaWYgKCh0eXBlb2YgdmFsdWUgPT09ICdvYmplY3QnICYmIHZhbHVlICE9PSBudWxsKSB8fCB0eXBlb2YgdmFsdWUgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgY29uc3QgZXhvdGljID0gUmVmbGVjdC5nZXQodmFsdWUsIFN5bWJvbC50b1ByaW1pdGl2ZSk7XG4gICAgICAgIGlmIChleG90aWMgIT0gbnVsbCkge1xuICAgICAgICAgICAgaWYgKHR5cGVvZiBleG90aWMgIT09ICdmdW5jdGlvbicpXG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IFR5cGVFcnJvcignQ2Fubm90IGNvbnZlcnQgb2JqZWN0IHRvIHByaW1pdGl2ZSB2YWx1ZScpO1xuICAgICAgICAgICAgY29uc3QgcHJpbWl0aXZlID0gUmVmbGVjdC5hcHBseShleG90aWMsIHZhbHVlLCBbJ251bWJlciddKTtcbiAgICAgICAgICAgIGlmIChPYmplY3QocHJpbWl0aXZlKSA9PT0gcHJpbWl0aXZlKVxuICAgICAgICAgICAgICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ0Nhbm5vdCBjb252ZXJ0IG9iamVjdCB0byBwcmltaXRpdmUgdmFsdWUnKTtcbiAgICAgICAgICAgIHJldHVybiBsZWdhY3lBcml0aG1ldGljTnVtYmVyKHByaW1pdGl2ZSk7XG4gICAgICAgIH1cbiAgICAgICAgZm9yIChjb25zdCBrZXkgb2YgWyd2YWx1ZU9mJywgJ3RvU3RyaW5nJ10pIHtcbiAgICAgICAgICAgIGNvbnN0IG1ldGhvZCA9IFJlZmxlY3QuZ2V0KHZhbHVlLCBrZXkpO1xuICAgICAgICAgICAgaWYgKHR5cGVvZiBtZXRob2QgIT09ICdmdW5jdGlvbicpXG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICBjb25zdCBwcmltaXRpdmUgPSBSZWZsZWN0LmFwcGx5KG1ldGhvZCwgdmFsdWUsIFtdKTtcbiAgICAgICAgICAgIGlmIChPYmplY3QocHJpbWl0aXZlKSAhPT0gcHJpbWl0aXZlKVxuICAgICAgICAgICAgICAgIHJldHVybiBsZWdhY3lBcml0aG1ldGljTnVtYmVyKHByaW1pdGl2ZSk7XG4gICAgICAgIH1cbiAgICAgICAgdGhyb3cgbmV3IFR5cGVFcnJvcignQ2Fubm90IGNvbnZlcnQgb2JqZWN0IHRvIHByaW1pdGl2ZSB2YWx1ZScpO1xuICAgIH1cbiAgICBpZiAodHlwZW9mIHZhbHVlID09PSAnYmlnaW50JylcbiAgICAgICAgdGhyb3cgbmV3IFR5cGVFcnJvcignQ2Fubm90IG1peCBCaWdJbnQgYW5kIG90aGVyIHR5cGVzLCB1c2UgZXhwbGljaXQgY29udmVyc2lvbnMnKTtcbiAgICByZXR1cm4gTnVtYmVyKHZhbHVlKTtcbn1cbi8vIEFqdXN0YSBlbCByYW5nbyBkZSByZXBzIG9iamV0aXZvIHNlZ8O6biBsYSBmYXNlIGRlbCBibG9xdWUgYWN0aXZvIChzaSBoYXkgdW5vKS5cbi8vIE5PIG1vZGlmaWNhIGVsIHJhbmdvIGd1YXJkYWRvIGRlbCBlamVyY2ljaW8sIHNvbG8gZWwgdXNhZG8gcGFyYSBFU1RBIHN1Z2VyZW5jaWE6XG4vLyBpbnRlbnNpZmljYWNpw7NuIGxvIHJlZHVjZSBhIGxhIG1pdGFkIChtw6FzIHBlc28sIG1lbm9zIHJlcHMpLFxuLy8gYWN1bXVsYWNpw7NuIHN1YmUgZWwgdGVjaG8gNTAlIChtw6FzIHJlcHMgYW50ZXMgZGUgc3ViaXIgcGVzbykuIERlc2NhcmdhL1xuLy8gcGVyc29uYWxpemFkby9zaW4gYmxvcXVlIGFjdGl2bzogcmFuZ28gc2luIGNhbWJpb3MuXG5leHBvcnQgZnVuY3Rpb24gYWRqdXN0UmVwUmFuZ2VGb3JQaGFzZShsbywgaGksIHBoYXNlKSB7XG4gICAgaWYgKHBoYXNlID09PSAnaW50ZW5zaWZpY2F0aW9uJykge1xuICAgICAgICBjb25zdCBuZXdMbyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQobG8gKiAwLjUpKTtcbiAgICAgICAgcmV0dXJuIHsgbG86IG5ld0xvLCBoaTogTWF0aC5tYXgobmV3TG8sIE1hdGgucm91bmQoaGkgKiAwLjUpKSB9O1xuICAgIH1cbiAgICBpZiAocGhhc2UgPT09ICdhY2N1bXVsYXRpb24nKSB7XG4gICAgICAgIHJldHVybiB7IGxvLCBoaTogTWF0aC5yb3VuZChoaSAqIDEuNSkgfTtcbiAgICB9XG4gICAgcmV0dXJuIHsgbG8sIGhpIH07XG59XG5leHBvcnQgZnVuY3Rpb24gcGFyc2VSZXBSYW5nZSh0YXJnZXRSZXBzKSB7XG4gICAgY29uc3QgbnVtcyA9IFN0cmluZyh0YXJnZXRSZXBzIHx8ICcnKS5tYXRjaCgvXFxkKy9nKTtcbiAgICBpZiAoIW51bXMpXG4gICAgICAgIHJldHVybiB7IGxvOiA4LCBoaTogMTIgfTtcbiAgICBjb25zdCBhID0gcGFyc2VJbnQobnVtc1swXSwgMTApO1xuICAgIGNvbnN0IGIgPSBudW1zWzFdID8gcGFyc2VJbnQobnVtc1sxXSwgMTApIDogYTtcbiAgICByZXR1cm4geyBsbzogTWF0aC5taW4oYSwgYiksIGhpOiBNYXRoLm1heChhLCBiKSB9O1xufVxuLy8gSW5jcmVtZW50byBkZSBjYXJnYTogNWtnIHBpZXJuYXMsIDIuNWtnIHJlc3RvLiBTaSBtdXNjbGVHcm91cCBmYWx0YSwgaW5maWVyZVxuLy8gcG9yIG5vbWJyZSAobWlzbWEgUkVHRVggcXVlIHNlcnZlci9zcmMvbG9naWMuanMpLlxuY29uc3QgTEVHU19OQU1FX1JFID0gL3NlbnRhZGlsbGF8cHJlbnNhfGhhY2t8ZmVtb3JhbHxjdWFkcltpw61dY2VwfGFkdWN0b3J8YWJkdWN0b3J8Z2VtZWxvfHBhbnRvcnJpbGxhfHphbmNhZGF8Ylt1w7pdbGdhcmF8aGlwXFxzKnRocnVzdHxwZXNvXFxzKm11ZXJ0b3xkZWFkbGlmdHxcXGJsZWdcXGJ8ZXh0ZW5zaVtvw7Ndbihlcyk/XFxzK2RlXFxzK2N1W2HDoV0vaTtcbmV4cG9ydCBmdW5jdGlvbiByZXNvbHZlV2VpZ2h0SW5jcmVtZW50KG11c2NsZUdyb3VwLCBleGVyY2lzZU5hbWUgPSAnJykge1xuICAgIC8vICdQaWVybmFzJyAoY2Fuw7NuaWNvIEVTKSBvICdsZWdzJyAoY2F0w6Fsb2dvIGNsaWVudGUgZW4gaW5nbMOpcylcbiAgICBpZiAobXVzY2xlR3JvdXAgPT09ICdQaWVybmFzJyB8fCBtdXNjbGVHcm91cCA9PT0gJ2xlZ3MnKVxuICAgICAgICByZXR1cm4gNTtcbiAgICBpZiAoIW11c2NsZUdyb3VwICYmIExFR1NfTkFNRV9SRS50ZXN0KGV4ZXJjaXNlTmFtZSB8fCAnJykpXG4gICAgICAgIHJldHVybiA1O1xuICAgIHJldHVybiAyLjU7XG59XG4vLyBFbiB1bmlsYXRlcmFsIHVzYSBlbCBsYWRvIGTDqWJpbCAoZWwgcXVlIGxpbWl0YSBsYSBwcm9ncmVzacOzbikuXG5leHBvcnQgZnVuY3Rpb24gZWZmZWN0aXZlV29ya291dFNldChzZXQpIHtcbiAgICBjb25zdCB3ID0gTnVtYmVyKHNldC53ZWlnaHQpIHx8IDA7XG4gICAgY29uc3QgciA9IE51bWJlcihzZXQucmVwcykgfHwgMDtcbiAgICBjb25zdCBoYXNSaWdodCA9IHNldC53ZWlnaHRSaWdodCAhPSBudWxsIHx8IHNldC5yZXBzUmlnaHQgIT0gbnVsbDtcbiAgICBjb25zdCB3UiA9IHNldC53ZWlnaHRSaWdodCAhPSBudWxsID8gTnVtYmVyKHNldC53ZWlnaHRSaWdodCkgOiB3O1xuICAgIGNvbnN0IHJSID0gc2V0LnJlcHNSaWdodCAhPSBudWxsID8gTnVtYmVyKHNldC5yZXBzUmlnaHQpIDogcjtcbiAgICBjb25zdCByaXIgPSBzZXQucnBlICE9IG51bGwgPyBzdG9yZWRScGVUb1Jpcih7IGtpbmQ6ICdzdG9yZWQtcnBlJywgdmFsdWU6IGxlZ2FjeUFyaXRobWV0aWNOdW1iZXIoc2V0LnJwZSkgfSkudmFsdWUgOiAoc2V0LnJpciAhPSBudWxsID8gc2V0LnJpciA6IG51bGwpO1xuICAgIHJldHVybiB7XG4gICAgICAgIHdlaWdodDogaGFzUmlnaHQgPyBNYXRoLm1pbih3LCB3UikgOiB3LFxuICAgICAgICByZXBzOiBoYXNSaWdodCA/IE1hdGgubWluKHIsIHJSKSA6IHIsXG4gICAgICAgIHJpclxuICAgIH07XG59XG5leHBvcnQgZnVuY3Rpb24gcm91bmRXb3Jrb3V0V2VpZ2h0KHcsIGluY3JlbWVudCwgYmFzZSkge1xuICAgIGNvbnN0IGdyaWQgPSAoTWF0aC5hYnMoYmFzZSAlIGluY3JlbWVudCkgPCAwLjAxKSA/IGluY3JlbWVudCA6IDAuNTtcbiAgICByZXR1cm4gTWF0aC5yb3VuZCh3IC8gZ3JpZCkgKiBncmlkO1xufVxuLyoqXG4gKiBTZXJpZSBkZSBUUkFCQUpPIGRlIGxhIMO6bHRpbWEgc2VzacOzbiAobm8gc2luZ2xlIGRlIHRvcGUgbmkgZHJvcCBzZXQpLlxuICogSW5jbHV5ZSBwcm90ZWNjacOzbiBjb250cmEgU2luZ2xlcy9Eb3VibGVzIChyZXBzIDwgMykgY3VhbmRvIGxvID4gMy5cbiAqIExhIHBvbMOtdGljYSBoaXN0w7NyaWNhIGNvbXBsZXRhIGVzdMOhIGVuIGRvY3MvVFJBSU5JTkctU01BUlQtTE9BRElORy5tZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBpY2tXb3JrUmVmZXJlbmNlKHdvcmtpbmcsIGxvKSB7XG4gICAgaWYgKCF3b3JraW5nIHx8IHdvcmtpbmcubGVuZ3RoID09PSAwKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAvLyBQcm90ZWNjacOzbiBjb250cmEgU2luZ2xlcy9Eb3VibGVzIChFZ28gTGlmdGluZyk6IGlnbm9yYSBzZXJpZXMgZGUgMSBvIDIgcmVwc1xuICAgIC8vIGEgbWVub3MgcXVlIGVsIHJhbmdvIG9iamV0aXZvIGRlIGxhIHJ1dGluYSBzZWEgZXhwbMOtY2l0YW1lbnRlIGRlIGZ1ZXJ6YSBtw6F4aW1hIChsbyA8PSAzKS5cbiAgICBjb25zdCBub25FZ28gPSBsbyA+IDMgPyB3b3JraW5nLmZpbHRlcihzID0+IHMucmVwcyA+PSAzKSA6IHdvcmtpbmc7XG4gICAgY29uc3QgYmFzZVdvcmtpbmcgPSBub25FZ28ubGVuZ3RoID4gMCA/IG5vbkVnbyA6IHdvcmtpbmc7XG4gICAgY29uc3QgbWF4VyA9IE1hdGgubWF4KC4uLmJhc2VXb3JraW5nLm1hcChzID0+IHMud2VpZ2h0KSk7XG4gICAgY29uc3QgbWFpbiA9IGJhc2VXb3JraW5nLmZpbHRlcihzID0+IHMud2VpZ2h0ID49IG1heFcgKiAwLjc1KTtcbiAgICBjb25zdCBwb29sID0gbWFpbi5sZW5ndGggPiAwID8gbWFpbiA6IGJhc2VXb3JraW5nO1xuICAgIC8vIFNpIGV4aXN0ZSB1biBUb3AgU2V0IHBlc2FkbyBkZSBhbHRhIGludGVuc2lkYWQgKFJJUiA8PSAxIC8gUlBFID49IDkpIGFsIHBlc28gbcOheGltb1xuICAgIC8vIGRlbCBwb29sIHbDoWxpZG8sIGFuY2xhciBlbiBlc2UgcGVzbyBwYXJhIHF1ZSB1biBCYWNrLW9mZiBzZXQgbm8gbG8gZWNsaXBzZS5cbiAgICBjb25zdCB0b3BXZWlnaHQgPSBNYXRoLm1heCguLi5wb29sLm1hcChzID0+IHMud2VpZ2h0KSk7XG4gICAgY29uc3QgYXRUb3BXZWlnaHQgPSBwb29sLmZpbHRlcihzID0+IE1hdGguYWJzKHMud2VpZ2h0IC0gdG9wV2VpZ2h0KSA8IDAuMDEpO1xuICAgIGNvbnN0IGhhc0hlYXZ5VG9wU2V0ID0gYXRUb3BXZWlnaHQuc29tZShzID0+IHMucmlyICE9IG51bGwgJiYgTnVtYmVyKHMucmlyKSA8PSAxKTtcbiAgICBsZXQgcmVmV2VpZ2h0O1xuICAgIGlmIChoYXNIZWF2eVRvcFNldCkge1xuICAgICAgICByZWZXZWlnaHQgPSB0b3BXZWlnaHQ7XG4gICAgfVxuICAgIGVsc2Uge1xuICAgICAgICBsZXQgY2FuZGlkYXRlcyA9IHBvb2wuZmlsdGVyKHMgPT4gcy5yZXBzID49IGxvKTtcbiAgICAgICAgaWYgKGNhbmRpZGF0ZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgICAgICBjb25zdCBtYXhSZXBzID0gTWF0aC5tYXgoLi4ucG9vbC5tYXAocyA9PiBzLnJlcHMpKTtcbiAgICAgICAgICAgIGNhbmRpZGF0ZXMgPSBwb29sLmZpbHRlcihzID0+IHMucmVwcyA9PT0gbWF4UmVwcyk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGNhbmRpZGF0ZXMubGVuZ3RoID09PSAwKVxuICAgICAgICAgICAgY2FuZGlkYXRlcyA9IHBvb2w7XG4gICAgICAgIHJlZldlaWdodCA9IE1hdGgubWF4KC4uLmNhbmRpZGF0ZXMubWFwKHMgPT4gcy53ZWlnaHQpKTtcbiAgICB9XG4gICAgY29uc3Qgc2FtZVdlaWdodCA9IHBvb2wuZmlsdGVyKHMgPT4gTWF0aC5hYnMocy53ZWlnaHQgLSByZWZXZWlnaHQpIDwgMC4wMSk7XG4gICAgY29uc3QgcmVmUmVwcyA9IE1hdGgubWF4KC4uLnNhbWVXZWlnaHQubWFwKHMgPT4gcy5yZXBzKSk7XG4gICAgY29uc3Qga25vd25SaXIgPSBzYW1lV2VpZ2h0Lm1hcChzID0+IHMucmlyKS5maWx0ZXIodiA9PiB2ICE9IG51bGwpO1xuICAgIGNvbnN0IHJpciA9IGtub3duUmlyLmxlbmd0aCA/IE1hdGgubWluKC4uLmtub3duUmlyLm1hcChsZWdhY3lBcml0aG1ldGljTnVtYmVyKSkgOiBudWxsO1xuICAgIGNvbnN0IG1pblJlcHMgPSBNYXRoLm1pbiguLi5zYW1lV2VpZ2h0Lm1hcChzID0+IHMucmVwcykpO1xuICAgIHJldHVybiB7IHdlaWdodDogcmVmV2VpZ2h0LCByZXBzOiByZWZSZXBzLCBtaW5SZXBzLCByaXIsIHNldHNBdFdlaWdodDogc2FtZVdlaWdodCB9O1xufVxuLyoqXG4gKiBTdWdlcmVuY2lhIHBvciBUb3AgU2V0ICsgQmFjay1vZmYgLyBEb2JsZSBQcm9ncmVzacOzbi4gYHNlc3Npb25zYCBvcmRlbmFkbyBERVNDIHBvciBmZWNoYS5cbiAqIC0gRGVzYmxvcXVlYSBpbmNyZW1lbnRvIGRlIHBlc28gc2kgZWwgVG9wIFNldCBhbGNhbnrDsyA+PSBoaSByZXBzIGNvbiBSSVIgPD0gMSAoUlBFIDktMTApLFxuICogICBvIHNpIHRvZGFzIGxhcyBzZXJpZXMgYWwgcGVzbyBkZSB0cmFiYWpvIGFsY2FuemFyb24gPj0gaGkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZVdvcmtvdXRTdWdnZXN0aW9uKHNlc3Npb25zLCB0YXJnZXRSZXBzLCBpbmNyZW1lbnQsIHBoYXNlID0gbnVsbCkge1xuICAgIGlmICghc2Vzc2lvbnMgfHwgc2Vzc2lvbnMubGVuZ3RoID09PSAwKVxuICAgICAgICByZXR1cm4gYWJzdGFpbignaW50ZXInLCAnZW1wdHktaGlzdG9yeScpO1xuICAgIGNvbnN0IHJlc29sdmVkUGhhc2UgPSAocGhhc2UgJiYgdHlwZW9mIHBoYXNlID09PSAnb2JqZWN0JykgPyAocGhhc2UucGhhc2UgPz8gbnVsbCkgOiAocGhhc2UgPz8gbnVsbCk7XG4gICAgY29uc3QgcGFyc2VkUmFuZ2UgPSBwYXJzZVJlcFJhbmdlKHRhcmdldFJlcHMpO1xuICAgIGNvbnN0IHsgbG8sIGhpIH0gPSBhZGp1c3RSZXBSYW5nZUZvclBoYXNlKHBhcnNlZFJhbmdlLmxvLCBwYXJzZWRSYW5nZS5oaSwgcmVzb2x2ZWRQaGFzZSk7XG4gICAgY29uc3Qgd29ya2luZyA9IChzZXNzaW9uc1swXS5zZXRzIHx8IFtdKVxuICAgICAgICAubWFwKGVmZmVjdGl2ZVdvcmtvdXRTZXQpXG4gICAgICAgIC5maWx0ZXIocyA9PiBzLndlaWdodCA+IDAgJiYgcy5yZXBzID4gMCk7XG4gICAgaWYgKHdvcmtpbmcubGVuZ3RoID09PSAwKVxuICAgICAgICByZXR1cm4gYWJzdGFpbignaW50ZXInLCAnbm8tcG9zaXRpdmUtd29yaycpO1xuICAgIGNvbnN0IHJlZiA9IHBpY2tXb3JrUmVmZXJlbmNlKHdvcmtpbmcsIGxvKTtcbiAgICBpZiAoIXJlZilcbiAgICAgICAgcmV0dXJuIGFic3RhaW4oJ2ludGVyJywgJ25vLXJlZmVyZW5jZScpO1xuICAgIGNvbnN0IHsgd2VpZ2h0OiByZWZXZWlnaHQsIHJlcHM6IHJlZlJlcHMsIG1pblJlcHMsIHJpciwgc2V0c0F0V2VpZ2h0IH0gPSByZWY7XG4gICAgY29uc3QgYWxsSGl0VG9wID0gc2V0c0F0V2VpZ2h0LmV2ZXJ5KHMgPT4gcy5yZXBzID49IGhpKTtcbiAgICBjb25zdCB0b3BTZXRQYXNzZWQgPSBzZXRzQXRXZWlnaHQuZmluZChzID0+IHMucmVwcyA+PSBoaSAmJiBzLnJpciAhPSBudWxsICYmIE51bWJlcihzLnJpcikgPD0gMSk7XG4gICAgbGV0IHdlaWdodCwgcmVwcywgcmF0aW9uYWxlO1xuICAgIGxldCBydWxlO1xuICAgIGlmICh0b3BTZXRQYXNzZWQgfHwgYWxsSGl0VG9wKSB7XG4gICAgICAgIHJ1bGUgPSB0b3BTZXRQYXNzZWQgJiYgIWFsbEhpdFRvcCA/ICd0b3Atc2V0LXBhc3NlZCcgOiAnYWxsLWhpdC10b3AnO1xuICAgICAgICB3ZWlnaHQgPSByb3VuZFdvcmtvdXRXZWlnaHQocmVmV2VpZ2h0ICsgaW5jcmVtZW50LCBpbmNyZW1lbnQsIHJlZldlaWdodCk7XG4gICAgICAgIHJlcHMgPSBsbztcbiAgICAgICAgaWYgKHRvcFNldFBhc3NlZCAmJiAhYWxsSGl0VG9wKSB7XG4gICAgICAgICAgICByYXRpb25hbGUgPSBgVG9wIFNldCBzdXBlcmFkbyAoJHtyZWZXZWlnaHR9a2cgw5cgJHt0b3BTZXRQYXNzZWQucmVwc30gYSBSSVIgJHt0b3BTZXRQYXNzZWQucmlyfSk6IHN1YmUgYSAke3dlaWdodH1rZyB5IHJlaW5pY2lhIGVuICR7bG99LmA7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICByYXRpb25hbGUgPSBzZXRzQXRXZWlnaHQubGVuZ3RoID4gMVxuICAgICAgICAgICAgICAgID8gYFRvZGFzIGxhcyBzZXJpZXMgYSAke3JlZldlaWdodH1rZyBsbGVnYXJvbiBhIOKJpSR7aGl9IHJlcHM6IHN1YmUgYSAke3dlaWdodH1rZyB5IHJlaW5pY2lhIGVuICR7bG99LmBcbiAgICAgICAgICAgICAgICA6IGBBbGNhbnphc3RlICR7cmVmUmVwc30gcmVwcyBjb24gJHtyZWZXZWlnaHR9a2cgKHRvcGUgZGVsIHJhbmdvKTogc3ViZSBhICR7d2VpZ2h0fWtnIHkgcmVpbmljaWEgZW4gJHtsb30uYDtcbiAgICAgICAgfVxuICAgIH1cbiAgICBlbHNlIGlmIChyZWZSZXBzID49IGhpKSB7XG4gICAgICAgIHJ1bGUgPSAnZXF1YWxpemUtcmVwcyc7XG4gICAgICAgIHdlaWdodCA9IHJlZldlaWdodDtcbiAgICAgICAgcmVwcyA9IE1hdGgubWluKGhpLCBtaW5SZXBzICsgMSk7XG4gICAgICAgIHJhdGlvbmFsZSA9IGBMYSBtZWpvciBzZXJpZSBmdWUgJHtyZWZXZWlnaHR9a2cgw5cgJHtyZWZSZXBzfSwgcGVybyBubyB0b2RhcyBsbGVnYXJvbiBhICR7aGl9OiBtYW50w6luICR7d2VpZ2h0fWtnIHkgYXB1bnRhIGEgJHtyZXBzfSBlbiB0b2Rhcy5gO1xuICAgIH1cbiAgICBlbHNlIHtcbiAgICAgICAgcnVsZSA9IHJlZlJlcHMgPCBsbyA/ICdiZWxvdy1yYW5nZS1ob2xkJyA6ICdwcm9ncmVzcy1yZXBzJztcbiAgICAgICAgY29uc3QgYnVtcCA9IChyaXIgIT0gbnVsbCAmJiByaXIgPj0gMykgPyAyIDogMTtcbiAgICAgICAgd2VpZ2h0ID0gcmVmV2VpZ2h0O1xuICAgICAgICByZXBzID0gTWF0aC5taW4oaGksIHJlZlJlcHMgKyBidW1wKTtcbiAgICAgICAgaWYgKHJlZlJlcHMgPCBsbykge1xuICAgICAgICAgICAgcmF0aW9uYWxlID0gcmlyICE9IG51bGxcbiAgICAgICAgICAgICAgICA/IGBUcmFiYWpvIGRlIHJlZmVyZW5jaWEgJHtyZWZXZWlnaHR9a2cgw5cgJHtyZWZSZXBzfSAoUklSICR7cmlyfSksIHBvciBkZWJham8gZGVsIHJhbmdvICR7bG994oCTJHtoaX06IG1hbnTDqW4gZWwgcGVzbyB5IGFwdW50YSBhICR7cmVwc30gcmVwcy5gXG4gICAgICAgICAgICAgICAgOiBgVHJhYmFqbyBkZSByZWZlcmVuY2lhICR7cmVmV2VpZ2h0fWtnIMOXICR7cmVmUmVwc30sIHBvciBkZWJham8gZGVsIHJhbmdvICR7bG994oCTJHtoaX06IG1hbnTDqW4gZWwgcGVzbyB5IGFwdW50YSBhICR7cmVwc30gcmVwcy5gO1xuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgcmF0aW9uYWxlID0gcmlyICE9IG51bGxcbiAgICAgICAgICAgICAgICA/IGBIaWNpc3RlICR7cmVmV2VpZ2h0fWtnIMOXICR7cmVmUmVwc30gKFJJUiAke3Jpcn0pOiBtYW50w6luIGVsIHBlc28geSBhcHVudGEgYSAke3JlcHN9IHJlcHMuYFxuICAgICAgICAgICAgICAgIDogYEhpY2lzdGUgJHtyZWZXZWlnaHR9a2cgw5cgJHtyZWZSZXBzfTogbWFudMOpbiBlbCBwZXNvIHkgYXB1bnRhIGEgJHtyZXBzfSByZXBzLmA7XG4gICAgICAgIH1cbiAgICB9XG4gICAgaWYgKHdlaWdodCA8PSAwIHx8IHJlcHMgPD0gMClcbiAgICAgICAgcmV0dXJuIGFic3RhaW4oJ2ludGVyJywgJ25vbnBvc2l0aXZlLXJlc3VsdCcpO1xuICAgIHJldHVybiB7IHJlY29tbWVuZGF0aW9uOiB7IHdlaWdodCwgcmVwcywgcmF0aW9uYWxlLCBiYXNlZE9uOiBzZXNzaW9ucy5sZW5ndGgsIHBoYXNlOiByZXNvbHZlZFBoYXNlIH0sXG4gICAgICAgIGV4cGxhbmF0aW9uOiB7IG1vZGU6ICdpbnRlcicsIHJ1bGUsIHJhbmdlOiB7IGxvLCBoaSB9LCBoaXN0b3J5Q291bnQ6IHNlc3Npb25zLmxlbmd0aCxcbiAgICAgICAgICAgIHVzZWRTZXNzaW9uSW5kZXg6IDAsIHBvc2l0aXZlU2V0Q291bnQ6IHdvcmtpbmcubGVuZ3RoLFxuICAgICAgICAgICAgcmVmZXJlbmNlOiB7IHdlaWdodDogcmVmV2VpZ2h0LCByZXBzOiByZWZSZXBzLCBtaW5SZXBzLCByaXIsIHNldHNBdFdlaWdodDogc2V0c0F0V2VpZ2h0Lmxlbmd0aCB9LFxuICAgICAgICAgICAgaW5jcmVtZW50LCByYXdXZWlnaHQ6IHRvcFNldFBhc3NlZCB8fCBhbGxIaXRUb3AgPyByZWZXZWlnaHQgKyBpbmNyZW1lbnQgOiByZWZXZWlnaHQsXG4gICAgICAgICAgICByb3VuZGluZ0dyaWQ6IHRvcFNldFBhc3NlZCB8fCBhbGxIaXRUb3AgPyB3ZWlnaHRHcmlkKGluY3JlbWVudCwgcmVmV2VpZ2h0KSA6IG51bGwsXG4gICAgICAgICAgICB3ZWlnaHREZWx0YTogd2VpZ2h0IC0gcmVmV2VpZ2h0LCByZXN1bHRXZWlnaHQ6IHdlaWdodCxcbiAgICAgICAgICAgIGxpbWl0YXRpb25zOiBbJ2ZpcnN0LXNlc3Npb24tb25seScsICdjYWxsZXItb3JkZXInLCAnY29tcGxldGVkLW5vdC1maWx0ZXJlZCddIH0gfTtcbn1cbi8qKlxuICogQXV0b3JyZWd1bGFjacOzbiBJTlRSQS1zZXNpw7NuOiBzdWdpZXJlIGxhIHNpZ3VpZW50ZSBzZXJpZSBtaXJhbmRvIFRPREFTIGxhc1xuICogc2VyaWVzIGNvbXBsZXRhZGFzIEhPWSBkZWwgbWlzbW8gZWplcmNpY2lvLiBSZXF1aWVyZSBSSVIgZW4gY2FkYSB1bmEuXG4gKiBBIGRpZmVyZW5jaWEgZGUgY29tcHV0ZVdvcmtvdXRTdWdnZXN0aW9uIChlbnRyZSBzZXNpb25lcyksIFPDjSBwdWVkZSBiYWphciBwZXNvLlxuICpcbiAqIFNpIGxhIFNlcmllIDEgKFRvcCBTZXQpIHNlIHJlZ2lzdHJhIGFsIGZhbGxvIGFic29sdXRvIChSSVIgPT09IDAgLyBSUEUgPT09IDEwKSxcbiAqIGNhbGN1bGEgYXV0b23DoXRpY2FtZW50ZSB1biBCYWNrLW9mZiBTZXQgKC0xMi41JSBkZSBwZXNvKSBhcHVudGFuZG8gYWwgdGVjaG9cbiAqIGRlbCByYW5nbyAoKzEgbyArMiByZXBzIHJlc3BlY3RvIGFsIFRvcCBTZXQpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVOZXh0U2V0RnJvbVRvZGF5KGNvbXBsZXRlZFRvZGF5LCBvcHRzT3JUYXJnZXRSZXBzID0ge30sIGxlZ2FjeUluY3JlbWVudCA9IDIuNSwgbGVnYWN5UGhhc2UgPSBudWxsKSB7XG4gICAgaWYgKCFjb21wbGV0ZWRUb2RheSB8fCBjb21wbGV0ZWRUb2RheS5sZW5ndGggPT09IDApXG4gICAgICAgIHJldHVybiBhYnN0YWluKCdpbnRyYScsICdlbXB0eS10b2RheScpO1xuICAgIGxldCBsbyA9IDgsIGhpID0gMTIsIGluY3JlbWVudCA9IDIuNTtcbiAgICBsZXQgcGhhc2UgPSBudWxsO1xuICAgIGlmICh0eXBlb2Ygb3B0c09yVGFyZ2V0UmVwcyA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgY29uc3QgcGFyc2VkID0gcGFyc2VSZXBSYW5nZShvcHRzT3JUYXJnZXRSZXBzKTtcbiAgICAgICAgbG8gPSBwYXJzZWQubG87XG4gICAgICAgIGhpID0gcGFyc2VkLmhpO1xuICAgICAgICBpbmNyZW1lbnQgPSB0eXBlb2YgbGVnYWN5SW5jcmVtZW50ID09PSAnbnVtYmVyJyA/IGxlZ2FjeUluY3JlbWVudCA6IDIuNTtcbiAgICAgICAgcGhhc2UgPSAobGVnYWN5UGhhc2UgJiYgdHlwZW9mIGxlZ2FjeVBoYXNlID09PSAnb2JqZWN0JykgPyAobGVnYWN5UGhhc2UucGhhc2UgPz8gbnVsbCkgOiAobGVnYWN5UGhhc2UgPz8gbnVsbCk7XG4gICAgfVxuICAgIGVsc2UgaWYgKG9wdHNPclRhcmdldFJlcHMgJiYgdHlwZW9mIG9wdHNPclRhcmdldFJlcHMgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIGxvID0gb3B0c09yVGFyZ2V0UmVwcy5sbyA/PyA4O1xuICAgICAgICBoaSA9IG9wdHNPclRhcmdldFJlcHMuaGkgPz8gMTI7XG4gICAgICAgIGluY3JlbWVudCA9IG9wdHNPclRhcmdldFJlcHMuaW5jcmVtZW50ID8/IDIuNTtcbiAgICAgICAgcGhhc2UgPSBvcHRzT3JUYXJnZXRSZXBzLnBoYXNlID8/IG51bGw7XG4gICAgfVxuICAgIGNvbnN0IHNldHMgPSBjb21wbGV0ZWRUb2RheVxuICAgICAgICAubWFwKHMgPT4gKHtcbiAgICAgICAgd2VpZ2h0OiBOdW1iZXIocy53ZWlnaHQpIHx8IDAsXG4gICAgICAgIHJlcHM6IE51bWJlcihzLnJlcHMpIHx8IDAsXG4gICAgICAgIHJpcjogcy5yaXIgIT0gbnVsbCAmJiBzLnJpciAhPT0gJycgPyBOdW1iZXIocy5yaXIpIDogbnVsbFxuICAgIH0pKVxuICAgICAgICAuZmlsdGVyKHMgPT4gcy53ZWlnaHQgPiAwICYmIHMucmVwcyA+IDApO1xuICAgIGlmICghc2V0cy5sZW5ndGgpXG4gICAgICAgIHJldHVybiBhYnN0YWluKCdpbnRyYScsICduby1wb3NpdGl2ZS13b3JrJyk7XG4gICAgLy8gUklSIG9ibGlnYXRvcmlvIGVuIFRPREFTIGxhcyBzZXJpZXMgZGUgaG95IHVzYWRhcyBwYXJhIGVsIGPDoWxjdWxvXG4gICAgaWYgKCFhbGxIYXZlS25vd25SaXIoc2V0cykpXG4gICAgICAgIHJldHVybiBhYnN0YWluKCdpbnRyYScsICdtaXNzaW5nLWZpbml0ZS1yaXInKTtcbiAgICBjb25zdCBrbm93blNldHMgPSBzZXRzO1xuICAgIGNvbnN0IHJhbmdlID0gYWRqdXN0UmVwUmFuZ2VGb3JQaGFzZShsbywgaGksIHBoYXNlKTtcbiAgICBjb25zdCBhZGpMbyA9IHJhbmdlLmxvO1xuICAgIGNvbnN0IGFkakhpID0gcmFuZ2UuaGk7XG4gICAgY29uc3QgbGFzdCA9IGtub3duU2V0c1trbm93blNldHMubGVuZ3RoIC0gMV07XG4gICAgY29uc3QgZmlyc3QgPSBrbm93blNldHNbMF07XG4gICAgY29uc3QgbWluUmlyID0gTWF0aC5taW4oLi4ua25vd25TZXRzLm1hcChzID0+IHMucmlyKSk7XG4gICAgY29uc3QgYXZnUmlyID0ga25vd25TZXRzLnJlZHVjZSgoYSwgcykgPT4gYSArIHMucmlyLCAwKSAvIHNldHMubGVuZ3RoO1xuICAgIGNvbnN0IHJpckRyb3AgPSBmaXJzdC5yaXIgLSBsYXN0LnJpcjtcbiAgICBjb25zdCByZXBEcm9wID0gZmlyc3QucmVwcyAtIGxhc3QucmVwcztcbiAgICBsZXQgd2VpZ2h0ID0gbGFzdC53ZWlnaHQ7XG4gICAgbGV0IHJlcHMgPSBsYXN0LnJlcHM7XG4gICAgbGV0IHJhdGlvbmFsZTtcbiAgICBsZXQgcnVsZTtcbiAgICBsZXQgcmF3V2VpZ2h0ID0gbGFzdC53ZWlnaHQ7XG4gICAgbGV0IHJvdW5kaW5nR3JpZCA9IG51bGw7XG4gICAgaWYgKHNldHMubGVuZ3RoID09PSAxICYmIGZpcnN0LnJpciA8PSAwKSB7XG4gICAgICAgIHJ1bGUgPSAnZmlyc3QtZmFpbHVyZS1iYWNrb2ZmJztcbiAgICAgICAgLy8gU2VyaWUgMSAoVG9wIFNldCkgYWwgZmFsbG8gYWJzb2x1dG8gKFJJUiAwIC8gUlBFIDEwKSDihpIgQmFjay1vZmYgU2V0ICgtMTIuNSUsIGVudHJlIDEwLTE1JSlcbiAgICAgICAgY29uc3QgcmF3QmFja29mZiA9IGZpcnN0LndlaWdodCAqIDAuODc1O1xuICAgICAgICByYXdXZWlnaHQgPSByYXdCYWNrb2ZmO1xuICAgICAgICByb3VuZGluZ0dyaWQgPSB3ZWlnaHRHcmlkKGluY3JlbWVudCwgZmlyc3Qud2VpZ2h0KTtcbiAgICAgICAgY29uc3Qgcm91bmRlZEJhY2tvZmYgPSByb3VuZFdvcmtvdXRXZWlnaHQocmF3QmFja29mZiwgaW5jcmVtZW50LCBmaXJzdC53ZWlnaHQpO1xuICAgICAgICB3ZWlnaHQgPSByb3VuZGVkQmFja29mZiA8IGZpcnN0LndlaWdodFxuICAgICAgICAgICAgPyBNYXRoLm1heChpbmNyZW1lbnQgPiAwID8gaW5jcmVtZW50IDogMC41LCByb3VuZGVkQmFja29mZilcbiAgICAgICAgICAgIDogcm91bmRXb3Jrb3V0V2VpZ2h0KE1hdGgubWF4KDAuNSwgZmlyc3Qud2VpZ2h0IC0gTWF0aC5tYXgoaW5jcmVtZW50LCAwLjUpKSwgaW5jcmVtZW50LCBmaXJzdC53ZWlnaHQpO1xuICAgICAgICByZXBzID0gZmlyc3QucmVwcyA8IGFkakhpXG4gICAgICAgICAgICA/IE1hdGgubWluKGFkakhpLCBNYXRoLm1heChhZGpMbywgZmlyc3QucmVwcyArIDIpKVxuICAgICAgICAgICAgOiBmaXJzdC5yZXBzICsgMTtcbiAgICAgICAgcmF0aW9uYWxlID0gYFRvcCBTZXQgYWwgZmFsbG8gKFJJUiAwKSDihpIgQmFjay1vZmYgU2V0ICgtMTIuNSUpOiAke3dlaWdodH0ga2cgw5cgJHtyZXBzfSByZXBzLmA7XG4gICAgfVxuICAgIGVsc2UgaWYgKGxhc3QucmlyIDw9IDAgfHwgbGFzdC5yZXBzIDwgYWRqTG8pIHtcbiAgICAgICAgcnVsZSA9IGxhc3QucmlyIDw9IDAgPyAnbGFzdC1mYWlsdXJlLXN0ZXAnIDogJ2JlbG93LXJhbmdlLXN0ZXAnO1xuICAgICAgICByYXdXZWlnaHQgPSBNYXRoLm1heCgwLCBsYXN0LndlaWdodCAtIGluY3JlbWVudCk7XG4gICAgICAgIHJvdW5kaW5nR3JpZCA9IHdlaWdodEdyaWQoaW5jcmVtZW50LCBsYXN0LndlaWdodCk7XG4gICAgICAgIC8vIFNlcmllIHN1YnNlY3VlbnRlIGFsIGZhbGxvIG8gcG9yIGRlYmFqbyBkZWwgc3VlbG8gZGVsIHJhbmdvOiBiYWphIHVuIGluY3JlbWVudG9cbiAgICAgICAgY29uc3Qgc3RlcHBlZCA9IHJvdW5kV29ya291dFdlaWdodChNYXRoLm1heCgwLCBsYXN0LndlaWdodCAtIGluY3JlbWVudCksIGluY3JlbWVudCwgbGFzdC53ZWlnaHQpO1xuICAgICAgICB3ZWlnaHQgPSBzdGVwcGVkIDwgbGFzdC53ZWlnaHRcbiAgICAgICAgICAgID8gTWF0aC5tYXgoaW5jcmVtZW50ID4gMCA/IGluY3JlbWVudCA6IDAuNSwgc3RlcHBlZClcbiAgICAgICAgICAgIDogcm91bmRXb3Jrb3V0V2VpZ2h0KE1hdGgubWF4KDAuNSwgbGFzdC53ZWlnaHQgLSBNYXRoLm1heChpbmNyZW1lbnQsIDAuNSkpLCBpbmNyZW1lbnQsIGxhc3Qud2VpZ2h0KTtcbiAgICAgICAgcmVwcyA9IE1hdGgubWluKGFkakhpLCBNYXRoLm1heChhZGpMbywgbGFzdC5yZXBzKSk7XG4gICAgICAgIHJhdGlvbmFsZSA9IGxhc3QucmlyIDw9IDBcbiAgICAgICAgICAgID8gYEhveSBSSVIgJHtsYXN0LnJpcn0gZW4gYWxndW5hIHNlcmllIOKGkiBiYWphIGEgJHt3ZWlnaHR9IGtnIMOXICR7cmVwc30uYFxuICAgICAgICAgICAgOiBgUmVwcyBiYWpvIGVsIHJhbmdvICR7YWRqTG994oCTJHthZGpIaX0g4oaSIGJhamEgYSAke3dlaWdodH0ga2cgw5cgJHtyZXBzfS5gO1xuICAgIH1cbiAgICBlbHNlIGlmIChsYXN0LnJpciA9PT0gMSB8fCByaXJEcm9wID49IDIgfHwgKHJlcERyb3AgPj0gMiAmJiBsYXN0LnJpciA8PSAyKSkge1xuICAgICAgICBydWxlID0gJ2ZhdGlndWUtaG9sZCc7XG4gICAgICAgIC8vIEZhdGlnYTogbWlzbW8gcGVzbywgbm8gZW1wdWphciByZXBzXG4gICAgICAgIHdlaWdodCA9IGxhc3Qud2VpZ2h0O1xuICAgICAgICByZXBzID0gTWF0aC5taW4oYWRqSGksIE1hdGgubWF4KGFkakxvLCBsYXN0LnJlcHMpKTtcbiAgICAgICAgcmF0aW9uYWxlID0gYEZhdGlnYSBkZSBob3kgKFJJUiBtaW4gJHttaW5SaXJ9KSDihpIgbWFudMOpbiAke3dlaWdodH0ga2cgw5cgJHtyZXBzfS5gO1xuICAgIH1cbiAgICBlbHNlIGlmIChhdmdSaXIgPj0gMi41ICYmIG1pblJpciA+PSAyICYmIGxhc3QucmVwcyA+PSBhZGpMbykge1xuICAgICAgICBydWxlID0gJ2NvbWZvcnRhYmxlLXJlcHMnO1xuICAgICAgICAvLyBDw7Ntb2RvOiBtaXNtbyBwZXNvLCArMS8rMiByZXBzIChkb2JsZSBwcm9ncmVzacOzbiBpbnRyYS1zZXNpw7NuIOKAlCBubyBjbG9uYXIgbGEgc2VyaWUgYW50ZXJpb3IpXG4gICAgICAgIHdlaWdodCA9IGxhc3Qud2VpZ2h0O1xuICAgICAgICBjb25zdCBidW1wID0gYXZnUmlyID49IDMgPyAyIDogMTtcbiAgICAgICAgcmVwcyA9IE1hdGgubWluKGFkakhpLCBsYXN0LnJlcHMgKyBidW1wKTtcbiAgICAgICAgaWYgKHJlcHMgPiBsYXN0LnJlcHMpIHtcbiAgICAgICAgICAgIHJhdGlvbmFsZSA9IGBTZXJpZXMgZGUgaG95IGPDs21vZGFzIChSSVIgbWluICR7bWluUmlyfSkg4oaSICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9ICgrJHtyZXBzIC0gbGFzdC5yZXBzfSByZXApLmA7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICAvLyBZYSBlbiBlbCB0ZWNobyBkZWwgcmFuZ28gY29uIFJJUiBhbHRvOiBsYSBzdWJpZGEgZGUgcGVzbyBlcyBlbnRyZSBzZXNpb25lc1xuICAgICAgICAgICAgcmF0aW9uYWxlID0gYFRlY2hvIGRlbCByYW5nbyAke2FkakxvfeKAkyR7YWRqSGl9IGNvbiBSSVIgYWx0byDihpIgbWFudMOpbiAke3dlaWdodH0ga2cgw5cgJHtyZXBzfTsgbGEgcHLDs3hpbWEgc2VzacOzbiBzdWJlIHBlc28uYDtcbiAgICAgICAgfVxuICAgIH1cbiAgICBlbHNlIHtcbiAgICAgICAgcnVsZSA9ICduZXV0cmFsLWhvbGQnO1xuICAgICAgICAvLyBOZXV0cm8gKFJJUiB+Mik6IG1pc21vIHBlc287IHNpIGHDum4gbm8gbGxlZ2FzIGFsIHRlY2hvLCBwaWRlIGFsIG1lbm9zIGxhc3QucmVwc1xuICAgICAgICB3ZWlnaHQgPSBsYXN0LndlaWdodDtcbiAgICAgICAgcmVwcyA9IE1hdGgubWluKGFkakhpLCBNYXRoLm1heChhZGpMbywgbGFzdC5yZXBzKSk7XG4gICAgICAgIHJhdGlvbmFsZSA9IGBTZWfDum4gc2VyaWVzIGRlIGhveSAoUklSIG1pbiAke21pblJpcn0pIOKGkiAke3dlaWdodH0ga2cgw5cgJHtyZXBzfS5gO1xuICAgIH1cbiAgICBpZiAod2VpZ2h0IDw9IDAgfHwgcmVwcyA8PSAwKVxuICAgICAgICByZXR1cm4gYWJzdGFpbignaW50cmEnLCAnbm9ucG9zaXRpdmUtcmVzdWx0Jyk7XG4gICAgcmV0dXJuIHsgcmVjb21tZW5kYXRpb246IHsgd2VpZ2h0LCByZXBzLCByYXRpb25hbGUsIHBoYXNlLCBzb3VyY2U6ICdpbnRyYScgfSxcbiAgICAgICAgZXhwbGFuYXRpb246IHsgbW9kZTogJ2ludHJhJywgcnVsZSwgcmFuZ2U6IHsgbG86IGFkakxvLCBoaTogYWRqSGkgfSwgcG9zaXRpdmVTZXRDb3VudDogc2V0cy5sZW5ndGgsXG4gICAgICAgICAgICBmaXJzdDogeyAuLi5maXJzdCB9LCBsYXN0OiB7IC4uLmxhc3QgfSwgbWluUmlyLCBhdmdSaXIsIHJpckRyb3AsIHJlcERyb3AsXG4gICAgICAgICAgICBpbmNyZW1lbnQsIHJhd1dlaWdodCwgcm91bmRpbmdHcmlkLCByZXN1bHRXZWlnaHQ6IHdlaWdodCwgd2VpZ2h0RGVsdGE6IHdlaWdodCAtIGxhc3Qud2VpZ2h0LFxuICAgICAgICAgICAgZmFsbGJhY2tTdGVwOiByb3VuZGluZ0dyaWQgIT0gbnVsbCAmJiAocnVsZSA9PT0gJ2ZpcnN0LWZhaWx1cmUtYmFja29mZidcbiAgICAgICAgICAgICAgICA/ICEocm91bmRXb3Jrb3V0V2VpZ2h0KHJhd1dlaWdodCwgaW5jcmVtZW50LCBmaXJzdC53ZWlnaHQpIDwgZmlyc3Qud2VpZ2h0KVxuICAgICAgICAgICAgICAgIDogIShyb3VuZFdvcmtvdXRXZWlnaHQocmF3V2VpZ2h0LCBpbmNyZW1lbnQsIGxhc3Qud2VpZ2h0KSA8IGxhc3Qud2VpZ2h0KSksXG4gICAgICAgICAgICBsaW1pdGF0aW9uczogWydjYWxsZXItb3JkZXInLCAnY2FsbGVyLWNvbXBsZXRpb24tZmlsdGVyJywgJ3Jpci1yZXF1aXJlZCddIH0gfTtcbn1cbi8qKiBTdGFibGUgcHVibGljIHByb2plY3Rpb25zLiBFeHBsYW5hdGlvbnMgcmVtYWluIGludGVybmFsIGFuZCBhcmUgbmV2ZXIgYWRkZWRcbiAqIHRvIFVJIERUT3MsIHBlcnNpc3RlZCBzdWdnZXN0aW9ucywgb3BlcmF0aW9ucywgcmVjZWlwdHMgb3IgcmVxdWVzdCBoYXNoZXMuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVdvcmtvdXRTdWdnZXN0aW9uKHNlc3Npb25zLCB0YXJnZXRSZXBzLCBpbmNyZW1lbnQsIHBoYXNlID0gbnVsbCkge1xuICAgIHJldHVybiBldmFsdWF0ZVdvcmtvdXRTdWdnZXN0aW9uKHNlc3Npb25zLCB0YXJnZXRSZXBzLCBpbmNyZW1lbnQsIHBoYXNlKS5yZWNvbW1lbmRhdGlvbjtcbn1cbmV4cG9ydCBmdW5jdGlvbiBzdWdnZXN0TmV4dFNldEZyb21Ub2RheShjb21wbGV0ZWRUb2RheSwgb3B0c09yVGFyZ2V0UmVwcyA9IHt9LCBsZWdhY3lJbmNyZW1lbnQgPSAyLjUsIGxlZ2FjeVBoYXNlID0gbnVsbCkge1xuICAgIHJldHVybiBldmFsdWF0ZU5leHRTZXRGcm9tVG9kYXkoY29tcGxldGVkVG9kYXksIG9wdHNPclRhcmdldFJlcHMsIGxlZ2FjeUluY3JlbWVudCwgbGVnYWN5UGhhc2UpLnJlY29tbWVuZGF0aW9uO1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9c21hcnRMb2FkaW5nLmpzLm1hcCIsImltcG9ydCB7IGVmZmVjdGl2ZVdvcmtvdXRTZXQsIHBhcnNlUmVwUmFuZ2UgfSBmcm9tICcuL3NtYXJ0TG9hZGluZy5qcyc7XG5jb25zdCBMQl9UT19LRyA9IDAuNDUzNTkyMzc7XG5jb25zdCBTVEVQXzVMQl9LRyA9IDIuMjc7XG5jb25zdCBTVEVQXzEwTEJfS0cgPSA0LjU0O1xuY29uc3QgU1RFUF8xNUxCX0tHID0gNi44O1xuY29uc3QgTUVUUklDX0dZTV9TVEVQUyA9IFsxLCAxLjI1LCAyLCAyLjUsIDMsIDQsIDUsIDYsIDcsIDcuNSwgOCwgMTBdO1xuY29uc3QgTElHSFRfRFVNQkJFTExfT1JfSVNPTEFUSU9OX1JFID0gL21hbmN1ZXJuYXxkdW1iYmVsbHxlbGV2YWNpW2/Ds11uKD86ZXMpP1xccytsYXRlcmFsfGVsZXZcXC5cXHMqbGF0ZXJhbHxwW2HDoV1qYXJvfHZ1ZWxvfGZhY2VcXHMqcHVsbHxjdXJsXFxzKyg/OmRlXFxzKyk/Yltpw61dY2Vwc3xjdXJsXFxzK21hcnRpbGxvfGN1cmxcXHMrY29uY2VudHJhZG98Y3VybFxccytwcmVkaWNhZG9yfHBhdGFkYXxjb3BhfG11W8Oxbl1lY2F8YW50ZWJyYXpvfGVuY29naW1pZW50by9pO1xuY29uc3QgQ0FCTEVfT1JfUFVMTEVZX1JFID0gL3BvbGVhfGNhYmxlfGNydWNlc3xqYWxbb8OzXW58cHVsbFxccypvdmVyfGNvcGF8cm9tcGVjclthw6FdbmVvc3xleHRlbnNpW2/Ds11uXFxzKyg/OmRlXFxzKyk/dHJbacOtXWNlcHN8ZWxldi4qbGF0ZXJhbC9pO1xuY29uc3QgQkFSQkVMTF9PUl9IRUFWWV9NQUNISU5FX1JFID0gL2JhcnJhfGJhcmJlbGx8c2VudGFkaWxsYXxwcmVzc1xccytkZVxccytiYW5jYXxiYW5jYXxwZXNvXFxzK211ZXJ0b3xkZWFkbGlmdHxoaXBcXHMqdGhydXN0fHByZW5zYXxoYWNrfHNtaXRofGhhbW1lcnxleHRlbnNpW2/Ds11uXFxzK2RlXFxzK2N1W2HDoV18ZmVtb3JhbHxhZHVjdG9yZXN8cmVtb1xccyttW2HDoV1xdWluYXxyZW1vXFxzK2NvblxccytiYXJyYS9pO1xuZnVuY3Rpb24gcm91bmQxKG4pIHtcbiAgICByZXR1cm4gTWF0aC5yb3VuZChuICogMTApIC8gMTA7XG59XG5mdW5jdGlvbiByb3VuZDIobikge1xuICAgIHJldHVybiBNYXRoLnJvdW5kKG4gKiAxMDApIC8gMTAwO1xufVxuZnVuY3Rpb24gaXNQb3VuZFN0YWNrU3RlcChzdGVwKSB7XG4gICAgcmV0dXJuIE1hdGguYWJzKHN0ZXAgLSBTVEVQXzVMQl9LRykgPD0gMC4wOFxuICAgICAgICB8fCBNYXRoLmFicyhzdGVwIC0gMi4zKSA8PSAwLjA1XG4gICAgICAgIHx8IE1hdGguYWJzKHN0ZXAgLSBTVEVQXzEwTEJfS0cpIDw9IDAuMDhcbiAgICAgICAgfHwgTWF0aC5hYnMoc3RlcCAtIDQuNSkgPD0gMC4wNVxuICAgICAgICB8fCBNYXRoLmFicyhzdGVwIC0gU1RFUF8xNUxCX0tHKSA8PSAwLjA4O1xufVxuZnVuY3Rpb24gbG9va3NMaWtlUG91bmRDb252ZXJ0ZWRXZWlnaHQod2VpZ2h0KSB7XG4gICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUod2VpZ2h0KSB8fCB3ZWlnaHQgPD0gMClcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGxicyA9IHdlaWdodCAvIExCX1RPX0tHO1xuICAgIGNvbnN0IG5lYXJlc3Q1TGIgPSBNYXRoLnJvdW5kKGxicyAvIDUpICogNTtcbiAgICBpZiAobmVhcmVzdDVMYiA8PSAwKVxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgZXhwZWN0ZWRLZyA9IG5lYXJlc3Q1TGIgKiBMQl9UT19LRztcbiAgICAvLyBEZWJlIHRlbmVyIHBhcnRlIGRlY2ltYWwgbm8tZW50ZXJhIG5pIC41IChlai4gMi4zLCA0LjUsIDYuOCwgOS4xLCAxMS4zLCAxMy42LCAxNS45LCAxOC4xLCAyMC40LCAyMi43Li4uKVxuICAgIGNvbnN0IGZyYWMgPSBNYXRoLmFicyh3ZWlnaHQgLSBNYXRoLnJvdW5kKHdlaWdodCkpO1xuICAgIGNvbnN0IGlzTm90SW50ZWdlck9ySGFsZiA9IGZyYWMgPiAwLjA1ICYmIE1hdGguYWJzKGZyYWMgLSAwLjUpID4gMC4wNTtcbiAgICByZXR1cm4gaXNOb3RJbnRlZ2VyT3JIYWxmICYmIE1hdGguYWJzKHdlaWdodCAtIGV4cGVjdGVkS2cpIDw9IDAuMjI7XG59XG5mdW5jdGlvbiBzbmFwUG91bmRMb2FkKHRhcmdldEtnKSB7XG4gICAgY29uc3QgbGJzID0gdGFyZ2V0S2cgLyBMQl9UT19LRztcbiAgICBjb25zdCBuZWFyZXN0NUxiID0gTWF0aC5tYXgoNSwgTWF0aC5yb3VuZChsYnMgLyA1KSAqIDUpO1xuICAgIHJldHVybiByb3VuZDEobmVhcmVzdDVMYiAqIExCX1RPX0tHKTtcbn1cbmZ1bmN0aW9uIGNsZWFuUGhhc2UocGhhc2UpIHtcbiAgICBpZiAoIXBoYXNlKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBpZiAodHlwZW9mIHBoYXNlID09PSAnb2JqZWN0JylcbiAgICAgICAgcmV0dXJuIHBoYXNlLnBoYXNlID8/IG51bGw7XG4gICAgcmV0dXJuIHBoYXNlO1xufVxuZnVuY3Rpb24gcGFyc2VUaW1lc3RhbXAodmFsdWUpIHtcbiAgICBpZiAodmFsdWUgPT0gbnVsbClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgbXMgPSB2YWx1ZSBpbnN0YW5jZW9mIERhdGUgPyB2YWx1ZS5nZXRUaW1lKCkgOiB0eXBlb2YgdmFsdWUgPT09ICdudW1iZXInID8gdmFsdWUgOiBEYXRlLnBhcnNlKHZhbHVlKTtcbiAgICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKG1zKSA/IG1zIDogbnVsbDtcbn1cbmZ1bmN0aW9uIGRheXNCZXR3ZWVuKG9sZGVyLCBuZXdlcikge1xuICAgIGNvbnN0IGEgPSBwYXJzZVRpbWVzdGFtcChvbGRlcik7XG4gICAgY29uc3QgYiA9IHBhcnNlVGltZXN0YW1wKG5ld2VyKTtcbiAgICBpZiAoYSA9PSBudWxsIHx8IGIgPT0gbnVsbClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIE1hdGgubWF4KDAsIE1hdGguZmxvb3IoKGIgLSBhKSAvICgyNCAqIDYwICogNjAgKiAxMDAwKSkpO1xufVxuZnVuY3Rpb24gc25hcFRvU3RhbmRhcmRTdGVwKGRpZmYsIGlzUG91bmRTdGFjaykge1xuICAgIC8vIFNvbG8gYWNlcHRhciBwYXNvcyBlbiBsaWJyYXMgKDUgbGIgPSAyLjI3IGtnLCAxMCBsYiA9IDQuNTQga2csIDE1IGxiID0gNi44IGtnKVxuICAgIC8vIGN1YW5kbyBsYSB0b3JyZS9wb2xlYSByZWFsbWVudGUgb3BlcmEgZW4gbGlicmFzIGNvbnZlcnRpZGFzOyBlbiBtw6FxdWluYXMgbcOpdHJpY2FzXG4gICAgLy8gY29uIHBlc2EgbWFnbsOpdGljYSBhZGljaW9uYWwgKCsyLjMga2cpIHByZXNlcnZhbW9zIGVsIHNhbHRvIHByaW5jaXBhbCBkZSBsYXMgcGxhY2FzICg0LCA1LCA3IGtnKS5cbiAgICBpZiAoaXNQb3VuZFN0YWNrKSB7XG4gICAgICAgIGlmIChNYXRoLmFicyhkaWZmIC0gU1RFUF81TEJfS0cpIDw9IDAuMilcbiAgICAgICAgICAgIHJldHVybiBTVEVQXzVMQl9LRztcbiAgICAgICAgaWYgKE1hdGguYWJzKGRpZmYgLSBTVEVQXzEwTEJfS0cpIDw9IDAuMjUpXG4gICAgICAgICAgICByZXR1cm4gU1RFUF8xMExCX0tHO1xuICAgICAgICBpZiAoTWF0aC5hYnMoZGlmZiAtIFNURVBfMTVMQl9LRykgPD0gMC4xNilcbiAgICAgICAgICAgIHJldHVybiBTVEVQXzE1TEJfS0c7XG4gICAgfVxuICAgIGZvciAoY29uc3QgY2FuZGlkYXRlIG9mIE1FVFJJQ19HWU1fU1RFUFMpIHtcbiAgICAgICAgaWYgKE1hdGguYWJzKGRpZmYgLSBjYW5kaWRhdGUpIDw9IDAuMTUpXG4gICAgICAgICAgICByZXR1cm4gY2FuZGlkYXRlO1xuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbn1cbmZ1bmN0aW9uIGFuYWx5emVIaXN0b3J5TG9hZHMoc2Vzc2lvbnMpIHtcbiAgICBpZiAoIXNlc3Npb25zIHx8IHNlc3Npb25zLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICByZXR1cm4geyBzdGVwOiBudWxsLCBvYnNlcnZlZExvYWRzOiBbXSwgaXNQb3VuZFN0YWNrOiBmYWxzZSB9O1xuICAgIH1cbiAgICBjb25zdCB3ZWlnaHRGcmVxID0gbmV3IE1hcCgpO1xuICAgIGNvbnN0IHJlY2VudFNlc3Npb25Ub3BzID0gW107XG4gICAgZm9yIChjb25zdCBzZXNzaW9uIG9mIHNlc3Npb25zLnNsaWNlKDAsIDIwKSkge1xuICAgICAgICBsZXQgc2Vzc01heCA9IDA7XG4gICAgICAgIGZvciAoY29uc3QgcmF3IG9mIHNlc3Npb24/LnNldHMgPz8gW10pIHtcbiAgICAgICAgICAgIGNvbnN0IGVmZiA9IGVmZmVjdGl2ZVdvcmtvdXRTZXQocmF3KTtcbiAgICAgICAgICAgIGlmIChlZmYud2VpZ2h0ID4gMCAmJiBlZmYucmVwcyA+IDApIHtcbiAgICAgICAgICAgICAgICBjb25zdCB3ID0gcm91bmQyKGVmZi53ZWlnaHQpO1xuICAgICAgICAgICAgICAgIHdlaWdodEZyZXEuc2V0KHcsICh3ZWlnaHRGcmVxLmdldCh3KSA/PyAwKSArIDEpO1xuICAgICAgICAgICAgICAgIGlmICh3ID4gc2Vzc01heClcbiAgICAgICAgICAgICAgICAgICAgc2Vzc01heCA9IHc7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHNlc3NNYXggPiAwKVxuICAgICAgICAgICAgcmVjZW50U2Vzc2lvblRvcHMucHVzaChzZXNzTWF4KTtcbiAgICB9XG4gICAgaWYgKHdlaWdodEZyZXEuc2l6ZSA9PT0gMCkge1xuICAgICAgICByZXR1cm4geyBzdGVwOiBudWxsLCBvYnNlcnZlZExvYWRzOiBbXSwgaXNQb3VuZFN0YWNrOiBmYWxzZSB9O1xuICAgIH1cbiAgICBjb25zdCBhbGxVbmlxdWUgPSBbLi4ud2VpZ2h0RnJlcS5rZXlzKCldLnNvcnQoKGEsIGIpID0+IGEgLSBiKTtcbiAgICBjb25zdCBtYXhXID0gYWxsVW5pcXVlW2FsbFVuaXF1ZS5sZW5ndGggLSAxXTtcbiAgICAvLyBQbGFjYXMgcmVhbGVzIG9ic2VydmFkYXMgZGVsIGVxdWlwbyAoPj0gMjUlIGRlbCBtw6F4aW1vIHBhcmEgaW5jbHVpciBiYWNrLW9mZnMgcmVhbGVzKVxuICAgIGNvbnN0IG9ic2VydmVkTG9hZHMgPSBhbGxVbmlxdWUuZmlsdGVyKHcgPT4gdyA+PSBtYXhXICogMC4yNSk7XG4gICAgLy8gRGV0ZWN0YXIgc2kgZXN0YSBtw6FxdWluYS9wb2xlYSB1c2EgcGVzb3MgY29udmVydGlkb3MgZGUgbGlicmFzICg1IGxiID0gMi4yNyBrZylcbiAgICBsZXQgcG91bmRXZWlnaHRIaXRzID0gMDtcbiAgICBsZXQgdG90YWxXZWlnaHRIaXRzID0gMDtcbiAgICBmb3IgKGNvbnN0IFt3LCBmcmVxXSBvZiB3ZWlnaHRGcmVxLmVudHJpZXMoKSkge1xuICAgICAgICB0b3RhbFdlaWdodEhpdHMgKz0gZnJlcTtcbiAgICAgICAgaWYgKGxvb2tzTGlrZVBvdW5kQ29udmVydGVkV2VpZ2h0KHcpKVxuICAgICAgICAgICAgcG91bmRXZWlnaHRIaXRzICs9IGZyZXE7XG4gICAgfVxuICAgIGNvbnN0IGlzUG91bmRTdGFjayA9IHRvdGFsV2VpZ2h0SGl0cyA+PSAyICYmIHBvdW5kV2VpZ2h0SGl0cyAvIHRvdGFsV2VpZ2h0SGl0cyA+PSAwLjQ1O1xuICAgIC8vIFBhcmEgaW5mZXJpciBlbCBzYWx0byBwcmluY2lwYWwsIGVuZm9jYXJzZSBlbiBwZXNvcyBkZSB0cmFiYWpvICg+PSA1MCUgZGVsIG3DoXhpbW8pLlxuICAgIC8vIEVuIG3DoXF1aW5hcyBtw6l0cmljYXMgcXVlIGEgdmVjZXMgdXNhbiBwZXNhIG1hZ27DqXRpY2EgYWRpY2lvbmFsICgrMi4zIGtnKSwgYWlzbGFyIGxhcyBwbGFjYXMgYmFzZVxuICAgIC8vIHBhcmEgcXVlIHVuICsyLjMgaW50ZXJtZWRpbyAoZWouIDc1LjMgZW50cmUgNzMgeSA4MCkgbm8gb2N1bHRlIGVsIHNhbHRvIHJlYWwgZGUgNyBrZyBvIDQga2cuXG4gICAgY29uc3QgcmF3V29ya2luZyA9IGFsbFVuaXF1ZS5maWx0ZXIodyA9PiB3ID49IG1heFcgKiAwLjUpO1xuICAgIGNvbnN0IG1ldHJpY0Jhc2VXb3JraW5nID0gIWlzUG91bmRTdGFja1xuICAgICAgICA/IHJhd1dvcmtpbmcuZmlsdGVyKHcgPT4gTWF0aC5hYnModyAtIE1hdGgucm91bmQodykpIDw9IDAuMDUgfHwgTWF0aC5hYnMoKHcgKiAyKSAlIDIgLSAxKSA8PSAwLjA1KVxuICAgICAgICA6IFtdO1xuICAgIGNvbnN0IHdvcmtpbmdXZWlnaHRzID0gbWV0cmljQmFzZVdvcmtpbmcubGVuZ3RoID49IDIgJiYgbWV0cmljQmFzZVdvcmtpbmcubGVuZ3RoID49IHJhd1dvcmtpbmcubGVuZ3RoICogMC41XG4gICAgICAgID8gbWV0cmljQmFzZVdvcmtpbmdcbiAgICAgICAgOiByYXdXb3JraW5nO1xuICAgIGlmICh3b3JraW5nV2VpZ2h0cy5sZW5ndGggPCAyKSB7XG4gICAgICAgIHJldHVybiB7IHN0ZXA6IGlzUG91bmRTdGFjayA/IFNURVBfNUxCX0tHIDogbnVsbCwgb2JzZXJ2ZWRMb2FkcywgaXNQb3VuZFN0YWNrIH07XG4gICAgfVxuICAgIC8vIFBvbmRlcmFyIGNhZGEgZGlmZXJlbmNpYSBlbnRyZSBwbGFjYXMgY29uc2VjdXRpdmFzIHBvciBsYSBmcmVjdWVuY2lhIHJlYWwgZGUgdXNvXG4gICAgLy8gKGFzw60gdW5hIHNvbGEgc2VzacOzbiByYXJhIGNvbiAxMzcuNSBrZyBubyB2ZW5jZSBhIDEwIHNlc2lvbmVzIHVzYW5kbyBzYWx0b3MgZGUgMTAga2cpLlxuICAgIGNvbnN0IHNjb3JlcyA9IG5ldyBNYXAoKTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHdvcmtpbmdXZWlnaHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHdQcmV2ID0gd29ya2luZ1dlaWdodHNbaSAtIDFdO1xuICAgICAgICBjb25zdCB3Q3VyciA9IHdvcmtpbmdXZWlnaHRzW2ldO1xuICAgICAgICBjb25zdCBkaWZmID0gcm91bmQyKHdDdXJyIC0gd1ByZXYpO1xuICAgICAgICBpZiAoZGlmZiA8IDAuOCB8fCBkaWZmID4gMTUpXG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgY29uc3Qgc25hcHBlZCA9IHNuYXBUb1N0YW5kYXJkU3RlcChkaWZmLCBpc1BvdW5kU3RhY2spO1xuICAgICAgICBpZiAoc25hcHBlZCAhPSBudWxsKSB7XG4gICAgICAgICAgICBjb25zdCBwYWlyU3VwcG9ydCA9IE1hdGgubWluKHdlaWdodEZyZXEuZ2V0KHdQcmV2KSA/PyAxLCB3ZWlnaHRGcmVxLmdldCh3Q3VycikgPz8gMSk7XG4gICAgICAgICAgICBjb25zdCBzY29yZSA9IDEgKyBNYXRoLm1pbigzLCBwYWlyU3VwcG9ydCkgKiAwLjU7XG4gICAgICAgICAgICBzY29yZXMuc2V0KHNuYXBwZWQsIChzY29yZXMuZ2V0KHNuYXBwZWQpID8/IDApICsgc2NvcmUpO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8vIFNpIGVzIHRvcnJlIGVuIGxpYnJhcyB5IGNhc2kgdG9kb3MgbG9zIHBlc29zIHNvbiBtw7psdGlwbG9zIGRlIDUgbGIgKDIuMjcga2cpLCBkYXIgYXBveW8gZGlyZWN0b1xuICAgIGlmIChpc1BvdW5kU3RhY2sgJiYgc2NvcmVzLmhhcyhTVEVQXzVMQl9LRykpIHtcbiAgICAgICAgc2NvcmVzLnNldChTVEVQXzVMQl9LRywgKHNjb3Jlcy5nZXQoU1RFUF81TEJfS0cpID8/IDApICsgMS4yKTtcbiAgICB9XG4gICAgaWYgKHNjb3Jlcy5zaXplID09PSAwKSB7XG4gICAgICAgIHJldHVybiB7IHN0ZXA6IGlzUG91bmRTdGFjayA/IFNURVBfNUxCX0tHIDogbnVsbCwgb2JzZXJ2ZWRMb2FkcywgaXNQb3VuZFN0YWNrIH07XG4gICAgfVxuICAgIGxldCBiZXN0U3RlcCA9IG51bGw7XG4gICAgbGV0IGJlc3RTY29yZSA9IC0xO1xuICAgIGZvciAoY29uc3QgW3N0ZXAsIHNjb3JlXSBvZiBzY29yZXMuZW50cmllcygpKSB7XG4gICAgICAgIGlmIChzY29yZSA+IGJlc3RTY29yZSArIDAuMDEgfHwgKE1hdGguYWJzKHNjb3JlIC0gYmVzdFNjb3JlKSA8PSAwLjAxICYmIGJlc3RTdGVwICE9IG51bGwgJiYgc3RlcCA8IGJlc3RTdGVwKSkge1xuICAgICAgICAgICAgYmVzdFNjb3JlID0gc2NvcmU7XG4gICAgICAgICAgICBiZXN0U3RlcCA9IHN0ZXA7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgICAgc3RlcDogYmVzdFN0ZXAsXG4gICAgICAgIG9ic2VydmVkTG9hZHMsXG4gICAgICAgIGlzUG91bmRTdGFjazogaXNQb3VuZFN0YWNrIHx8IChiZXN0U3RlcCAhPSBudWxsICYmIGlzUG91bmRTdGFja1N0ZXAoYmVzdFN0ZXApKSxcbiAgICB9O1xufVxuZXhwb3J0IGZ1bmN0aW9uIHJlc29sdmVFeGVyY2lzZUxvYWRTdGVwKHBhcmFtcykge1xuICAgIGNvbnN0IHsgZXhlcmNpc2VOYW1lID0gJycsIGNvbmZpZywgc2Vzc2lvbnMsIGN1cnJlbnRXZWlnaHQgfSA9IHBhcmFtcztcbiAgICBjb25zdCByYXdMb2FkcyA9IEFycmF5LmlzQXJyYXkoY29uZmlnPy5hdmFpbGFibGVMb2FkcylcbiAgICAgICAgPyBbLi4ubmV3IFNldChjb25maWcuYXZhaWxhYmxlTG9hZHMubWFwKE51bWJlcikuZmlsdGVyKG4gPT4gTnVtYmVyLmlzRmluaXRlKG4pICYmIG4gPiAwKS5tYXAocm91bmQyKSldLnNvcnQoKGEsIGIpID0+IGEgLSBiKVxuICAgICAgICA6IFtdO1xuICAgIGlmIChyYXdMb2Fkcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IGRpZmZzID0gW107XG4gICAgICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcmF3TG9hZHMubGVuZ3RoOyBpKyspXG4gICAgICAgICAgICBkaWZmcy5wdXNoKHJvdW5kMihyYXdMb2Fkc1tpXSAtIHJhd0xvYWRzW2kgLSAxXSkpO1xuICAgICAgICBjb25zdCBmYWxsYmFja0luYyA9IGNvbmZpZz8uaW5jcmVtZW50ICE9IG51bGwgJiYgTnVtYmVyLmlzRmluaXRlKGNvbmZpZy5pbmNyZW1lbnQpICYmIGNvbmZpZy5pbmNyZW1lbnQgPiAwXG4gICAgICAgICAgICA/IHJvdW5kMihjb25maWcuaW5jcmVtZW50KVxuICAgICAgICAgICAgOiA1O1xuICAgICAgICBjb25zdCBtZWRpYW5TdGVwID0gZGlmZnMubGVuZ3RoID4gMFxuICAgICAgICAgICAgPyBkaWZmcy5zb3J0KChhLCBiKSA9PiBhIC0gYilbTWF0aC5mbG9vcihkaWZmcy5sZW5ndGggLyAyKV1cbiAgICAgICAgICAgIDogZmFsbGJhY2tJbmM7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBzdGVwOiBtZWRpYW5TdGVwLFxuICAgICAgICAgICAgc291cmNlOiAnYXZhaWxhYmxlLWxvYWRzJyxcbiAgICAgICAgICAgIGF2YWlsYWJsZUxvYWRzOiByYXdMb2FkcyxcbiAgICAgICAgICAgIG9ic2VydmVkTG9hZHM6IHJhd0xvYWRzLFxuICAgICAgICAgICAgaXNQb3VuZFN0YWNrOiBpc1BvdW5kU3RhY2tTdGVwKG1lZGlhblN0ZXApLFxuICAgICAgICB9O1xuICAgIH1cbiAgICBjb25zdCBoaXN0b3J5ID0gYW5hbHl6ZUhpc3RvcnlMb2FkcyhzZXNzaW9ucyk7XG4gICAgaWYgKGNvbmZpZz8uaW5jcmVtZW50ICE9IG51bGwgJiYgTnVtYmVyLmlzRmluaXRlKGNvbmZpZy5pbmNyZW1lbnQpICYmIGNvbmZpZy5pbmNyZW1lbnQgPiAwKSB7XG4gICAgICAgIGNvbnN0IGluYyA9IHJvdW5kMihjb25maWcuaW5jcmVtZW50KTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHN0ZXA6IGluYyxcbiAgICAgICAgICAgIHNvdXJjZTogJ2NvbmZpZ3VyZWQnLFxuICAgICAgICAgICAgYXZhaWxhYmxlTG9hZHM6IFtdLFxuICAgICAgICAgICAgb2JzZXJ2ZWRMb2FkczogaGlzdG9yeS5vYnNlcnZlZExvYWRzLFxuICAgICAgICAgICAgaXNQb3VuZFN0YWNrOiBpc1BvdW5kU3RhY2tTdGVwKGluYyksXG4gICAgICAgIH07XG4gICAgfVxuICAgIGlmIChoaXN0b3J5LnN0ZXAgIT0gbnVsbCkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgc3RlcDogaGlzdG9yeS5zdGVwLFxuICAgICAgICAgICAgc291cmNlOiAnaGlzdG9yeS1pbmZlcnJlZCcsXG4gICAgICAgICAgICBhdmFpbGFibGVMb2FkczogW10sXG4gICAgICAgICAgICBvYnNlcnZlZExvYWRzOiBoaXN0b3J5Lm9ic2VydmVkTG9hZHMsXG4gICAgICAgICAgICBpc1BvdW5kU3RhY2s6IGhpc3RvcnkuaXNQb3VuZFN0YWNrLFxuICAgICAgICB9O1xuICAgIH1cbiAgICBjb25zdCBlcXVpcCA9IChjb25maWc/LmVxdWlwbWVudCB8fCAnJykudG9Mb3dlckNhc2UoKTtcbiAgICBjb25zdCBpc0NhYmxlID0gZXF1aXAuaW5jbHVkZXMoJ3BvbGVhJykgfHwgZXF1aXAuaW5jbHVkZXMoJ2NhYmxlJykgfHwgQ0FCTEVfT1JfUFVMTEVZX1JFLnRlc3QoZXhlcmNpc2VOYW1lKTtcbiAgICBjb25zdCBpc0R1bWJiZWxsID0gZXF1aXAuaW5jbHVkZXMoJ21hbmN1ZXJuYScpIHx8IGVxdWlwLmluY2x1ZGVzKCdkdW1iYmVsbCcpXG4gICAgICAgIHx8IChMSUdIVF9EVU1CQkVMTF9PUl9JU09MQVRJT05fUkUudGVzdChleGVyY2lzZU5hbWUpICYmICFCQVJCRUxMX09SX0hFQVZZX01BQ0hJTkVfUkUudGVzdChleGVyY2lzZU5hbWUpICYmICFpc0NhYmxlKTtcbiAgICBjb25zdCByZWZXZWlnaHQgPSBjdXJyZW50V2VpZ2h0ICE9IG51bGwgJiYgY3VycmVudFdlaWdodCA+IDBcbiAgICAgICAgPyBjdXJyZW50V2VpZ2h0XG4gICAgICAgIDogaGlzdG9yeS5vYnNlcnZlZExvYWRzLmxlbmd0aCA+IDBcbiAgICAgICAgICAgID8gaGlzdG9yeS5vYnNlcnZlZExvYWRzW2hpc3Rvcnkub2JzZXJ2ZWRMb2Fkcy5sZW5ndGggLSAxXVxuICAgICAgICAgICAgOiBudWxsO1xuICAgIGNvbnN0IGhhc0hhbGZLZyA9IHJlZldlaWdodCAhPSBudWxsICYmIE1hdGguYWJzKChyZWZXZWlnaHQgKiAyKSAlIDIgLSAxKSA8IDAuMDU7XG4gICAgY29uc3QgaXNQb3VuZEN1cnJlbnQgPSByZWZXZWlnaHQgIT0gbnVsbCAmJiBsb29rc0xpa2VQb3VuZENvbnZlcnRlZFdlaWdodChyZWZXZWlnaHQpO1xuICAgIGlmIChpc0NhYmxlICYmIChpc1BvdW5kQ3VycmVudCB8fCAocmVmV2VpZ2h0ICE9IG51bGwgJiYgcmVmV2VpZ2h0IDw9IDM1KSkpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHN0ZXA6IGlzUG91bmRDdXJyZW50ID8gU1RFUF81TEJfS0cgOiAyLjUsXG4gICAgICAgICAgICBzb3VyY2U6ICdlcXVpcG1lbnQtZGVmYXVsdCcsXG4gICAgICAgICAgICBhdmFpbGFibGVMb2FkczogW10sXG4gICAgICAgICAgICBvYnNlcnZlZExvYWRzOiBoaXN0b3J5Lm9ic2VydmVkTG9hZHMsXG4gICAgICAgICAgICBpc1BvdW5kU3RhY2s6IGlzUG91bmRDdXJyZW50LFxuICAgICAgICB9O1xuICAgIH1cbiAgICBpZiAoaXNEdW1iYmVsbCB8fCAocmVmV2VpZ2h0ICE9IG51bGwgJiYgcmVmV2VpZ2h0IDwgMjAgJiYgIUJBUkJFTExfT1JfSEVBVllfTUFDSElORV9SRS50ZXN0KGV4ZXJjaXNlTmFtZSkpKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBzdGVwOiBpc1BvdW5kQ3VycmVudCA/IFNURVBfNUxCX0tHIDogaGFzSGFsZktnID8gMi41IDogMixcbiAgICAgICAgICAgIHNvdXJjZTogJ2VxdWlwbWVudC1kZWZhdWx0JyxcbiAgICAgICAgICAgIGF2YWlsYWJsZUxvYWRzOiBbXSxcbiAgICAgICAgICAgIG9ic2VydmVkTG9hZHM6IGhpc3Rvcnkub2JzZXJ2ZWRMb2FkcyxcbiAgICAgICAgICAgIGlzUG91bmRTdGFjazogaXNQb3VuZEN1cnJlbnQsXG4gICAgICAgIH07XG4gICAgfVxuICAgIC8vIEdpbW5hc2lvIGNvbWVyY2lhbDogYmFycmEgY29uIGRpc2NvcyBtw61uaW1vcyBkZSAyLjUga2cgw5cgMiBsYWRvcyA9IDUga2csXG4gICAgLy8geSBiYXNlIGluaWNpYWwgZGUgNSBrZyBwYXJhIG3DoXF1aW5hcy9wb2xlYXMgcGVzYWRhcyBoYXN0YSBjb25maWd1cmFyIDQvNyBrZyBvIGluZmVyaXJsbyBkZWwgaGlzdG9yaWFsLlxuICAgIHJldHVybiB7XG4gICAgICAgIHN0ZXA6IDUsXG4gICAgICAgIHNvdXJjZTogJ2VxdWlwbWVudC1kZWZhdWx0JyxcbiAgICAgICAgYXZhaWxhYmxlTG9hZHM6IFtdLFxuICAgICAgICBvYnNlcnZlZExvYWRzOiBoaXN0b3J5Lm9ic2VydmVkTG9hZHMsXG4gICAgICAgIGlzUG91bmRTdGFjazogZmFsc2UsXG4gICAgfTtcbn1cbi8qKlxuICogQnVzY2EgdW5hIHBsYWNhIHByZXZpYW1lbnRlIG9ic2VydmFkYSBlbiBlbCBoaXN0b3JpYWwgcmVhbCBkZWwgZXF1aXBvXG4gKiBjdWFuZG8gZWwgdXN1YXJpbyBubyBjb25maWd1csOzIGBhdmFpbGFibGVMb2Fkc2AgbWFudWFsZXMsIGV2aXRhbmRvIHN1Z2VyaXJcbiAqIHBlc29zIGZhbnRhc21hIGNvbW8gYDU0LjMga2dgIG8gYDguNiBrZ2AgY3VhbmRvIHlhIHVzw7MgYDU0IGtnYCB1IGAxMS4zIGtnYC5cbiAqL1xuZnVuY3Rpb24gZmluZE9ic2VydmVkTmVpZ2hib3IoY3VycmVudCwgZGlyZWN0aW9uLCByZXNvbHZlZCkge1xuICAgIC8vIFNpIGVsIHVzdWFyaW8gY29uZmlndXLDsyBleHBsw61jaXRhbWVudGUgYGluY3JlbWVudGAsIHJlc3BldGFyIGVzZSBzYWx0byBleGFjdG8gc2Fsdm8gcXVlIGNvaW5jaWRhIGNvbiBwbGFjYSBvYnNlcnZhZGEgY2VyY2FuYVxuICAgIGlmIChyZXNvbHZlZC5zb3VyY2UgPT09ICdjb25maWd1cmVkJylcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgY29uc3Qgb2JzZXJ2ZWQgPSByZXNvbHZlZC5vYnNlcnZlZExvYWRzO1xuICAgIGlmICghb2JzZXJ2ZWQgfHwgb2JzZXJ2ZWQubGVuZ3RoIDwgMilcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgbWluRGVsdGEgPSBNYXRoLm1heCgwLjgsIHJlc29sdmVkLnN0ZXAgKiAwLjQ1KTtcbiAgICBjb25zdCBtYXhEZWx0YSA9IE1hdGgubWF4KHJlc29sdmVkLnN0ZXAgKiAxLjQ1LCByZXNvbHZlZC5zdGVwICsgMi41KTtcbiAgICBpZiAoZGlyZWN0aW9uID09PSAndXAnKSB7XG4gICAgICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSBvYnNlcnZlZC5maWx0ZXIodyA9PiB3IC0gY3VycmVudCA+PSBtaW5EZWx0YSAmJiB3IC0gY3VycmVudCA8PSBtYXhEZWx0YSk7XG4gICAgICAgIGlmICghY2FuZGlkYXRlcy5sZW5ndGgpXG4gICAgICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgICAgcmV0dXJuIGNhbmRpZGF0ZXMucmVkdWNlKChiZXN0LCB3KSA9PiAoTWF0aC5hYnMoKHcgLSBjdXJyZW50KSAtIHJlc29sdmVkLnN0ZXApIDwgTWF0aC5hYnMoKGJlc3QgLSBjdXJyZW50KSAtIHJlc29sdmVkLnN0ZXApID8gdyA6IGJlc3QpLCBjYW5kaWRhdGVzWzBdKTtcbiAgICB9XG4gICAgY29uc3QgY2FuZGlkYXRlcyA9IG9ic2VydmVkLmZpbHRlcih3ID0+IGN1cnJlbnQgLSB3ID49IG1pbkRlbHRhICYmIGN1cnJlbnQgLSB3IDw9IG1heERlbHRhKTtcbiAgICBpZiAoIWNhbmRpZGF0ZXMubGVuZ3RoKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gY2FuZGlkYXRlcy5yZWR1Y2UoKGJlc3QsIHcpID0+IChNYXRoLmFicygoY3VycmVudCAtIHcpIC0gcmVzb2x2ZWQuc3RlcCkgPCBNYXRoLmFicygoY3VycmVudCAtIGJlc3QpIC0gcmVzb2x2ZWQuc3RlcCkgPyB3IDogYmVzdCksIGNhbmRpZGF0ZXNbMF0pO1xufVxuZXhwb3J0IGZ1bmN0aW9uIHN0ZXBVcExvYWQoY3VycmVudCwgcmVzb2x2ZWQpIHtcbiAgICBpZiAocmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBuZXh0ID0gcmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHMuZmluZCh3ID0+IHcgPiBjdXJyZW50ICsgMC4wMSk7XG4gICAgICAgIHJldHVybiBuZXh0ID8/IG51bGw7XG4gICAgfVxuICAgIGNvbnN0IG9ic2VydmVkTmV4dCA9IGZpbmRPYnNlcnZlZE5laWdoYm9yKGN1cnJlbnQsICd1cCcsIHJlc29sdmVkKTtcbiAgICBpZiAob2JzZXJ2ZWROZXh0ICE9IG51bGwpXG4gICAgICAgIHJldHVybiBvYnNlcnZlZE5leHQ7XG4gICAgY29uc3QgcmF3TmV4dCA9IGN1cnJlbnQgKyByZXNvbHZlZC5zdGVwO1xuICAgIGlmIChyZXNvbHZlZC5pc1BvdW5kU3RhY2sgfHwgaXNQb3VuZFN0YWNrU3RlcChyZXNvbHZlZC5zdGVwKSkge1xuICAgICAgICByZXR1cm4gc25hcFBvdW5kTG9hZChyYXdOZXh0KTtcbiAgICB9XG4gICAgcmV0dXJuIHJvdW5kMihyYXdOZXh0KTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBzdGVwRG93bkxvYWQoY3VycmVudCwgcmVzb2x2ZWQpIHtcbiAgICBpZiAocmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBmb3IgKGxldCBpID0gcmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgICAgICAgIGlmIChyZXNvbHZlZC5hdmFpbGFibGVMb2Fkc1tpXSA8IGN1cnJlbnQgLSAwLjAxKVxuICAgICAgICAgICAgICAgIHJldHVybiByZXNvbHZlZC5hdmFpbGFibGVMb2Fkc1tpXTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gICAgY29uc3Qgb2JzZXJ2ZWRQcmV2ID0gZmluZE9ic2VydmVkTmVpZ2hib3IoY3VycmVudCwgJ2Rvd24nLCByZXNvbHZlZCk7XG4gICAgaWYgKG9ic2VydmVkUHJldiAhPSBudWxsKVxuICAgICAgICByZXR1cm4gb2JzZXJ2ZWRQcmV2O1xuICAgIGNvbnN0IHJhd1ByZXYgPSBjdXJyZW50IC0gcmVzb2x2ZWQuc3RlcDtcbiAgICBpZiAocmF3UHJldiA8PSAwKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBpZiAocmVzb2x2ZWQuaXNQb3VuZFN0YWNrIHx8IGlzUG91bmRTdGFja1N0ZXAocmVzb2x2ZWQuc3RlcCkpIHtcbiAgICAgICAgY29uc3Qgc25hcHBlZCA9IHNuYXBQb3VuZExvYWQocmF3UHJldik7XG4gICAgICAgIHJldHVybiBzbmFwcGVkIDwgY3VycmVudCAtIDAuMDEgPyBzbmFwcGVkIDogcm91bmQxKHJhd1ByZXYpO1xuICAgIH1cbiAgICByZXR1cm4gcm91bmQyKHJhd1ByZXYpO1xufVxuZXhwb3J0IGZ1bmN0aW9uIGRlbG9hZExvYWQoY3VycmVudCwgcmVzb2x2ZWQpIHtcbiAgICBjb25zdCB0YXJnZXQgPSBjdXJyZW50ICogMC44ODtcbiAgICBpZiAocmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBsb3dlciA9IHJlc29sdmVkLmF2YWlsYWJsZUxvYWRzLmZpbHRlcih3ID0+IHcgPCBjdXJyZW50IC0gMC4wMSk7XG4gICAgICAgIGlmICghbG93ZXIubGVuZ3RoKVxuICAgICAgICAgICAgcmV0dXJuIGN1cnJlbnQ7XG4gICAgICAgIHJldHVybiBsb3dlci5yZWR1Y2UoKGJlc3QsIHcpID0+IChNYXRoLmFicyh3IC0gdGFyZ2V0KSA8IE1hdGguYWJzKGJlc3QgLSB0YXJnZXQpID8gdyA6IGJlc3QpLCBsb3dlclswXSk7XG4gICAgfVxuICAgIGlmIChyZXNvbHZlZC5zb3VyY2UgIT09ICdjb25maWd1cmVkJyAmJiByZXNvbHZlZC5vYnNlcnZlZExvYWRzICYmIHJlc29sdmVkLm9ic2VydmVkTG9hZHMubGVuZ3RoID49IDIpIHtcbiAgICAgICAgY29uc3QgbG93ZXIgPSByZXNvbHZlZC5vYnNlcnZlZExvYWRzLmZpbHRlcih3ID0+IHcgPCBjdXJyZW50IC0gMC4wMSAmJiB3ID49IGN1cnJlbnQgKiAwLjcyKTtcbiAgICAgICAgaWYgKGxvd2VyLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgIHJldHVybiBsb3dlci5yZWR1Y2UoKGJlc3QsIHcpID0+IChNYXRoLmFicyh3IC0gdGFyZ2V0KSA8IE1hdGguYWJzKGJlc3QgLSB0YXJnZXQpID8gdyA6IGJlc3QpLCBsb3dlclswXSk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgY29uc3Qgc3RlcHNEb3duID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZCgoY3VycmVudCAqIDAuMTIpIC8gcmVzb2x2ZWQuc3RlcCkpO1xuICAgIGNvbnN0IHJhd0NhbmRpZGF0ZSA9IGN1cnJlbnQgLSBzdGVwc0Rvd24gKiByZXNvbHZlZC5zdGVwO1xuICAgIGlmIChyYXdDYW5kaWRhdGUgPD0gMClcbiAgICAgICAgcmV0dXJuIGN1cnJlbnQ7XG4gICAgaWYgKHJlc29sdmVkLmlzUG91bmRTdGFjayB8fCBpc1BvdW5kU3RhY2tTdGVwKHJlc29sdmVkLnN0ZXApKSB7XG4gICAgICAgIGNvbnN0IHNuYXBwZWQgPSBzbmFwUG91bmRMb2FkKHJhd0NhbmRpZGF0ZSk7XG4gICAgICAgIHJldHVybiBzbmFwcGVkIDwgY3VycmVudCAtIDAuMDEgPyBzbmFwcGVkIDogcm91bmQxKHJhd0NhbmRpZGF0ZSk7XG4gICAgfVxuICAgIHJldHVybiByb3VuZDIocmF3Q2FuZGlkYXRlKTtcbn1cbi8qKlxuICogRXN0aW1hIHJlcHMgcmVhbGlzdGFzIGFsIHN1YmlyIGFsIHNpZ3VpZW50ZSBlc2NhbMOzbiAoRXBsZXkgY29uc2VydmFkb3IpLFxuICogYXB1bnRhbmRvIGEgZGVqYXIgfjEgUklSIGFsIGVzdHJlbmFyIGNhcmdhIG51ZXZhLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcHJvamVjdExhbmRpbmdSZXBzKHdlaWdodCwgcmVwcywgcmlyLCBuZXh0V2VpZ2h0KSB7XG4gICAgaWYgKHdlaWdodCA8PSAwIHx8IG5leHRXZWlnaHQgPD0gMCB8fCByZXBzIDw9IDApXG4gICAgICAgIHJldHVybiAwO1xuICAgIGNvbnN0IGNvbnNlcnZhdGl2ZVJpciA9IHJpciAhPSBudWxsICYmIE51bWJlci5pc0Zpbml0ZShyaXIpID8gTWF0aC5taW4oTWF0aC5tYXgoMCwgcmlyKSwgMikgOiAxO1xuICAgIGNvbnN0IGVmZmVjdGl2ZVJlcHMgPSBNYXRoLm1pbihyZXBzICsgY29uc2VydmF0aXZlUmlyLCAzMCk7XG4gICAgY29uc3QgZTFybSA9IHdlaWdodCAqICgxICsgZWZmZWN0aXZlUmVwcyAvIDMwKTtcbiAgICBjb25zdCBtYXhBdE5leHQgPSAzMCAqIChlMXJtIC8gbmV4dFdlaWdodCAtIDEpO1xuICAgIHJldHVybiBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKG1heEF0TmV4dCAtIDEpKTtcbn1cbmZ1bmN0aW9uIHJlcHNOZWVkZWRGb3JMYW5kaW5nKHdlaWdodCwgbmV4dFdlaWdodCwgdGFyZ2V0TGFuZGluZ1JlcHMsIGhpKSB7XG4gICAgaWYgKHdlaWdodCA8PSAwIHx8IG5leHRXZWlnaHQgPD0gMClcbiAgICAgICAgcmV0dXJuIGhpICsgMjtcbiAgICBjb25zdCBuZWVkZWRFMXJtID0gbmV4dFdlaWdodCAqICgxICsgKHRhcmdldExhbmRpbmdSZXBzICsgMSkgLyAzMCk7XG4gICAgY29uc3QgbmVlZGVkVG90YWxSZXBzID0gTWF0aC5jZWlsKDMwICogKG5lZWRlZEUxcm0gLyB3ZWlnaHQgLSAxKSkgLSAxO1xuICAgIHJldHVybiBNYXRoLm1heChoaSArIDEsIE1hdGgubWluKGhpICsgNiwgbmVlZGVkVG90YWxSZXBzKSk7XG59XG5mdW5jdGlvbiBleHRyYWN0V29ya2luZ1NldHMoc2Vzc2lvbiwgbG8pIHtcbiAgICBpZiAoIXNlc3Npb24/LnNldHM/Lmxlbmd0aClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgcG9zaXRpdmUgPSBzZXNzaW9uLnNldHNcbiAgICAgICAgLm1hcChlZmZlY3RpdmVXb3Jrb3V0U2V0KVxuICAgICAgICAuZmlsdGVyKHMgPT4gcy53ZWlnaHQgPiAwICYmIHMucmVwcyA+IDApO1xuICAgIGlmICghcG9zaXRpdmUubGVuZ3RoKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAvLyBJZ25vcmFyIHNpbmdsZXMvZG91YmxlcyBkZSBmdWVyemEgYWlzbGFkb3MgKDEtMiByZXBzKSBjdWFuZG8gbGEgcnV0aW5hIGVzIGRlIGhpcGVydHJvZmlhIChsbyA+IDMpXG4gICAgLy8geSBleGlzdGVuIG90cmFzIHNlcmllcyBkZSB0cmFiYWpvIHJlYWxlcyAoPj0gMyByZXBzKVxuICAgIGNvbnN0IG5vbkVnbyA9IGxvID4gMyA/IHBvc2l0aXZlLmZpbHRlcihzID0+IHMucmVwcyA+PSAzKSA6IHBvc2l0aXZlO1xuICAgIGNvbnN0IGJhc2UgPSBub25FZ28ubGVuZ3RoID4gMCA/IG5vbkVnbyA6IHBvc2l0aXZlO1xuICAgIC8vIEZpbHRyYXIgY2FsZW50YW1pZW50b3Mgb2J2aW9zICg8IDcyJSBkZWwgcGVzbyBtw6F4aW1vIGRlIGxhIHNlc2nDs24pXG4gICAgY29uc3QgbWF4VyA9IE1hdGgubWF4KC4uLmJhc2UubWFwKHMgPT4gcy53ZWlnaHQpKTtcbiAgICBjb25zdCBtYWluID0gYmFzZS5maWx0ZXIocyA9PiBzLndlaWdodCA+PSBtYXhXICogMC43Mik7XG4gICAgY29uc3QgcG9vbCA9IG1haW4ubGVuZ3RoID4gMCA/IG1haW4gOiBiYXNlO1xuICAgIC8vIFNpIGhheSBzZXJpZXMgcmVhbGVzIGNvbiBSSVIgPD0gMyB5IG90cmFzIG11eSBsaWdlcmFzIFJJUiA+PSA0LCBkZXNjYXJ0YXIgbGFzIGRlIGNhbGVudGFtaWVudG9cbiAgICBjb25zdCBpbnRlbnNlID0gcG9vbC5maWx0ZXIocyA9PiBzLnJpciA9PSBudWxsIHx8IE51bWJlcihzLnJpcikgPD0gMyk7XG4gICAgY29uc3Qgd29ya1Bvb2wgPSBpbnRlbnNlLmxlbmd0aCA+IDAgPyBpbnRlbnNlIDogcG9vbDtcbiAgICBjb25zdCB0b3BXZWlnaHQgPSBNYXRoLm1heCguLi53b3JrUG9vbC5tYXAocyA9PiBzLndlaWdodCkpO1xuICAgIGNvbnN0IHNldHNBdFdlaWdodCA9IHdvcmtQb29sLmZpbHRlcihzID0+IE1hdGguYWJzKHMud2VpZ2h0IC0gdG9wV2VpZ2h0KSA8IDAuMDEpO1xuICAgIGNvbnN0IGJlc3RSZXBzID0gTWF0aC5tYXgoLi4uc2V0c0F0V2VpZ2h0Lm1hcChzID0+IHMucmVwcykpO1xuICAgIGNvbnN0IG1pblJlcHMgPSBNYXRoLm1pbiguLi5zZXRzQXRXZWlnaHQubWFwKHMgPT4gcy5yZXBzKSk7XG4gICAgY29uc3QgcmlycyA9IHNldHNBdFdlaWdodFxuICAgICAgICAubWFwKHMgPT4gKHMucmlyICE9IG51bGwgJiYgTnVtYmVyLmlzRmluaXRlKE51bWJlcihzLnJpcikpID8gTnVtYmVyKHMucmlyKSA6IG51bGwpKVxuICAgICAgICAuZmlsdGVyKCh2KSA9PiB2ICE9IG51bGwpO1xuICAgIGNvbnN0IG1pblJpciA9IHJpcnMubGVuZ3RoID8gTWF0aC5taW4oLi4ucmlycykgOiBudWxsO1xuICAgIC8vIFJJUiBkZSBsYSBtZWpvciBzZXJpZSBlbiByZXBzIChzaSBoYXkgZW1wYXRlLCBlbCBtw6FzIGhvbGdhZG8pXG4gICAgY29uc3QgYmVzdFNldHMgPSBzZXRzQXRXZWlnaHQuZmlsdGVyKHMgPT4gcy5yZXBzID09PSBiZXN0UmVwcyk7XG4gICAgY29uc3QgYmVzdFNldFJpcnMgPSBiZXN0U2V0c1xuICAgICAgICAubWFwKHMgPT4gKHMucmlyICE9IG51bGwgJiYgTnVtYmVyLmlzRmluaXRlKE51bWJlcihzLnJpcikpID8gTnVtYmVyKHMucmlyKSA6IG51bGwpKVxuICAgICAgICAuZmlsdGVyKCh2KSA9PiB2ICE9IG51bGwpO1xuICAgIGNvbnN0IGJlc3RSaXIgPSBiZXN0U2V0Umlycy5sZW5ndGggPyBNYXRoLm1heCguLi5iZXN0U2V0UmlycykgOiBudWxsO1xuICAgIHJldHVybiB7IHdlaWdodDogcm91bmQyKHRvcFdlaWdodCksIGJlc3RSZXBzLCBtaW5SZXBzLCBiZXN0UmlyLCBtaW5SaXIsIHNldHNBdFdlaWdodCB9O1xufVxuLyoqXG4gKiBTdWdlcmVuY2lhIGVudHJlIHNlc2lvbmVzIGJhc2FkYSBlbiBmdW5kYW1lbnRvcyBkZSBoaXBlcnRyb2ZpYTpcbiAqIHJlc3BldGEgZWwgcmFuZ28gcmVhbCBkZSBsYSBydXRpbmEsIHVzYSBlc2NhbG9uZXMgcmVhbGVzIGRlIGVxdWlwbyAoaW5jbHV5ZW5kb1xuICogcGxhY2FzIG9ic2VydmFkYXMgeSB0b3JyZXMgZW4gbGlicmFzKSwgcHJveWVjdGEgZWwgYXRlcnJpemFqZSBkZSByZXBzIGFsIHNpZ3VpZW50ZVxuICogcGVzbyB5IGNvbnNpZGVyYSBkZXNjYW5zb3Mvb3V0bGllcnMgc2luIHJlY29ydGVzIGlycmVhbGlzdGFzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUh5cGVydHJvcGh5U3VnZ2VzdGlvbihzZXNzaW9ucywgdGFyZ2V0UmVwcywgb3B0aW9ucyA9IHt9KSB7XG4gICAgaWYgKCFzZXNzaW9ucyB8fCBzZXNzaW9ucy5sZW5ndGggPT09IDApXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHJhbmdlID0gcGFyc2VSZXBSYW5nZSh0YXJnZXRSZXBzKTtcbiAgICBjb25zdCB7IGxvLCBoaSB9ID0gcmFuZ2U7XG4gICAgY29uc3QgcGhhc2UgPSBjbGVhblBoYXNlKG9wdGlvbnMucGhhc2UpO1xuICAgIGNvbnN0IGxhdGVzdCA9IGV4dHJhY3RXb3JraW5nU2V0cyhzZXNzaW9uc1swXSwgbG8pO1xuICAgIGlmICghbGF0ZXN0KVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBwcmV2ID0gc2Vzc2lvbnMubGVuZ3RoID49IDIgPyBleHRyYWN0V29ya2luZ1NldHMoc2Vzc2lvbnNbMV0sIGxvKSA6IG51bGw7XG4gICAgY29uc3Qgc3RlcEluZm8gPSByZXNvbHZlRXhlcmNpc2VMb2FkU3RlcCh7XG4gICAgICAgIG11c2NsZUdyb3VwOiBvcHRpb25zLm11c2NsZUdyb3VwLFxuICAgICAgICBleGVyY2lzZU5hbWU6IG9wdGlvbnMuZXhlcmNpc2VOYW1lLFxuICAgICAgICBjb25maWc6IG9wdGlvbnMuY29uZmlnLFxuICAgICAgICBzZXNzaW9ucyxcbiAgICAgICAgY3VycmVudFdlaWdodDogbGF0ZXN0LndlaWdodCxcbiAgICB9KTtcbiAgICBjb25zdCBub3dSZWYgPSBvcHRpb25zLm5vdyA/PyBEYXRlLm5vdygpO1xuICAgIGNvbnN0IGdhcERheXMgPSBkYXlzQmV0d2VlbihzZXNzaW9uc1swXT8uZGF0ZSwgbm93UmVmKTtcbiAgICBjb25zdCBwcmV2R2FwRGF5cyA9IHNlc3Npb25zLmxlbmd0aCA+PSAyID8gZGF5c0JldHdlZW4oc2Vzc2lvbnNbMV0/LmRhdGUsIG5vd1JlZikgOiBudWxsO1xuICAgIGNvbnN0IG1ha2UgPSAod2VpZ2h0LCByZXBzLCByYXRpb25hbGUsIHByb2plY3RlZExhbmRpbmdSZXBzID0gbnVsbCkgPT4gKHtcbiAgICAgICAgd2VpZ2h0OiByb3VuZDIod2VpZ2h0KSxcbiAgICAgICAgcmVwczogTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChyZXBzKSksXG4gICAgICAgIHJhdGlvbmFsZSxcbiAgICAgICAgYmFzZWRPbjogc2Vzc2lvbnMubGVuZ3RoLFxuICAgICAgICBwaGFzZSxcbiAgICAgICAgc291cmNlOiAnaW50ZXInLFxuICAgICAgICBzdGVwVXNlZDogc3RlcEluZm8uc3RlcCxcbiAgICAgICAgc3RlcFNvdXJjZTogc3RlcEluZm8uc291cmNlLFxuICAgICAgICBwcm9qZWN0ZWRMYW5kaW5nUmVwcyxcbiAgICB9KTtcbiAgICAvLyAxLiBEZXNjYXJnYSBwbGFuaWZpY2FkYTogYmFqYSB+MTIlIGFsIGVzY2Fsw7NuIHJlYWwgZGVsIGVxdWlwbyAobnVuY2EgLjUga2cgZmljdGljaW9zKVxuICAgIGlmIChwaGFzZSA9PT0gJ2RlbG9hZCcpIHtcbiAgICAgICAgY29uc3QgdyA9IGRlbG9hZExvYWQobGF0ZXN0LndlaWdodCwgc3RlcEluZm8pO1xuICAgICAgICByZXR1cm4gbWFrZSh3LCBsbywgYFNlbWFuYSBkZSBkZXNjYXJnYTogYmFqYSBhICR7d30ga2cgw5cgJHtsb30gcmVwcyBjb24gdMOpY25pY2EgbGltcGlhIChSSVIgM+KAkzQpLmApO1xuICAgIH1cbiAgICAvLyAyLiBQYXVzYSBsYXJnYSAocmV0ZW5jacOzbiBkZSBmdWVyemEgYmFzYWRhIGVuIGV2aWRlbmNpYSk6XG4gICAgLy8gICAgLSA+IDQyIGTDrWFzICg2KyBzZW1hbmFzKTogcmV0b21hIDEgZXNjYWzDs24gYWJham8gc2Fsdm8gcXVlIGVsIHBhc28gc2VhID4yMiUgZGVsIHBlc28gbyBsYSDDumx0aW1hIHNlc2nDs24gaGF5YSBzaWRvIG11eSBob2xnYWRhIChSSVIgPj0gMylcbiAgICAvLyAgICAtIDE14oCTNDIgZMOtYXMgKDLigJM2IHNlbWFuYXMpOiBsYSBmdWVyemEgc2UgY29uc2VydmEgYmllbjsgY29uc29saWRhIG1pc21vIHBlc28gYW50ZXMgZGUgc3ViaXJcbiAgICBpZiAoZ2FwRGF5cyAhPSBudWxsICYmIGdhcERheXMgPiA0Mikge1xuICAgICAgICBjb25zdCB3YXNWZXJ5RWFzeSA9IGxhdGVzdC5iZXN0UmlyICE9IG51bGwgJiYgbGF0ZXN0LmJlc3RSaXIgPj0gMztcbiAgICAgICAgY29uc3QgY2FuZGlkYXRlRG93biA9IHdhc1ZlcnlFYXN5ID8gbnVsbCA6IHN0ZXBEb3duTG9hZChsYXRlc3Qud2VpZ2h0LCBzdGVwSW5mbyk7XG4gICAgICAgIGNvbnN0IGRyb3BSYXRpbyA9IGNhbmRpZGF0ZURvd24gIT0gbnVsbCA/IChsYXRlc3Qud2VpZ2h0IC0gY2FuZGlkYXRlRG93bikgLyBsYXRlc3Qud2VpZ2h0IDogMTtcbiAgICAgICAgY29uc3QgdyA9IGNhbmRpZGF0ZURvd24gIT0gbnVsbCAmJiBkcm9wUmF0aW8gPD0gMC4yMiA/IGNhbmRpZGF0ZURvd24gOiBsYXRlc3Qud2VpZ2h0O1xuICAgICAgICByZXR1cm4gbWFrZSh3LCBsbywgdyA8IGxhdGVzdC53ZWlnaHRcbiAgICAgICAgICAgID8gYExsZXZhcyAke2dhcERheXN9IGTDrWFzIHNpbiByZWdpc3RyYXIgZXN0ZSBlamVyY2ljaW86IHJldG9tYSBjb24gJHt3fSBrZyDDlyAke2xvfSByZXBzIChSSVIgMuKAkzMpIHBhcmEgcmVhZGFwdGFydGUgc2luIGZhdGlnYSBleGNlc2l2YS5gXG4gICAgICAgICAgICA6IGBMbGV2YXMgJHtnYXBEYXlzfSBkw61hcyBzaW4gcmVnaXN0cmFyIGVzdGUgZWplcmNpY2lvOiByZXRvbWEgY29uICR7d30ga2cgw5cgJHtsb30gcmVwcyBjb250cm9sYWRhcyAoUklSIDLigJMzKS5gKTtcbiAgICB9XG4gICAgaWYgKGdhcERheXMgIT0gbnVsbCAmJiBnYXBEYXlzID4gMTQpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0UiA9IE1hdGgubWF4KGxvLCBNYXRoLm1pbihoaSwgbGF0ZXN0LmJlc3RSZXBzKSk7XG4gICAgICAgIHJldHVybiBtYWtlKGxhdGVzdC53ZWlnaHQsIHRhcmdldFIsIGBQYXNhcm9uICR7Z2FwRGF5c30gZMOtYXMgZGVzZGUgbGEgw7psdGltYSBzZXNpw7NuOiBjb25zb2xpZGEgJHtsYXRlc3Qud2VpZ2h0fSBrZyDDlyAke3RhcmdldFJ9IHJlcHMgYW50ZXMgZGUgc3ViaXIgY2FyZ2EuYCk7XG4gICAgfVxuICAgIC8vIDMuIFByb3RlY2Npw7NuIGNvbnRyYSBkw61hIG1hbG8gYWlzbGFkbyAobW9sZXN0aWEvcHJpc2EpOiDDumx0aW1hIHNlc2nDs24gPjE1JSBtw6FzIGxpZ2VyYSBxdWUgbGEgcGVuw7psdGltYSByZWNpZW50ZVxuICAgIGlmIChwcmV2ICYmIHByZXYud2VpZ2h0ID4gMCAmJiBsYXRlc3Qud2VpZ2h0IDwgcHJldi53ZWlnaHQgKiAwLjg1ICYmIChwcmV2R2FwRGF5cyA9PSBudWxsIHx8IHByZXZHYXBEYXlzIDw9IDE0KSkge1xuICAgICAgICBjb25zdCByZXN1bWVXZWlnaHQgPSBwcmV2LndlaWdodDtcbiAgICAgICAgY29uc3QgcmVzdW1lUmVwcyA9IE1hdGgubWF4KGxvLCBNYXRoLm1pbihoaSwgcHJldi5taW5SZXBzKSk7XG4gICAgICAgIHJldHVybiBtYWtlKHJlc3VtZVdlaWdodCwgcmVzdW1lUmVwcywgYExhIMO6bHRpbWEgc2VzacOzbiAoJHtsYXRlc3Qud2VpZ2h0fSBrZykgZnVlIGF0w61waWNhbWVudGUgbGlnZXJhIGZyZW50ZSBhIHR1IHJlZmVyZW5jaWEgcHJldmlhICgke3ByZXYud2VpZ2h0fSBrZyk6IHJldG9tYSAke3Jlc3VtZVdlaWdodH0ga2cgw5cgJHtyZXN1bWVSZXBzfSBzaSB0ZSBzaWVudGVzIHJlY3VwZXJhZG8uYCk7XG4gICAgfVxuICAgIC8vIDQuIFNvYnJlY2FyZ2EgZXhjZXNpdmEgcGVyc2lzdGVudGU6IDIgc2VzaW9uZXMgc2VndWlkYXMgZGViYWpvIGRlbCBzdWVsbyBkZWwgcmFuZ28gY29uIGVzZnVlcnpvIGFsdG9cbiAgICBjb25zdCBsYXRlc3RCZWxvd0hhcmQgPSBsYXRlc3QuYmVzdFJlcHMgPCBsbyAmJiAobGF0ZXN0Lm1pblJpciA9PSBudWxsIHx8IGxhdGVzdC5taW5SaXIgPD0gMSk7XG4gICAgY29uc3QgcHJldkJlbG93SGFyZCA9IHByZXYgIT0gbnVsbFxuICAgICAgICAmJiBNYXRoLmFicyhwcmV2LndlaWdodCAtIGxhdGVzdC53ZWlnaHQpIDwgMC4wMVxuICAgICAgICAmJiBwcmV2LmJlc3RSZXBzIDwgbG9cbiAgICAgICAgJiYgKHByZXYubWluUmlyID09IG51bGwgfHwgcHJldi5taW5SaXIgPD0gMSk7XG4gICAgaWYgKGxhdGVzdEJlbG93SGFyZCAmJiBwcmV2QmVsb3dIYXJkKSB7XG4gICAgICAgIGNvbnN0IGRvd24gPSBzdGVwRG93bkxvYWQobGF0ZXN0LndlaWdodCwgc3RlcEluZm8pO1xuICAgICAgICBjb25zdCBkcm9wUmF0aW8gPSBkb3duICE9IG51bGwgPyAobGF0ZXN0LndlaWdodCAtIGRvd24pIC8gbGF0ZXN0LndlaWdodCA6IDE7XG4gICAgICAgIGlmIChkb3duICE9IG51bGwgJiYgZHJvcFJhdGlvIDw9IDAuMjgpIHtcbiAgICAgICAgICAgIHJldHVybiBtYWtlKGRvd24sIGxvLCBgRG9zIHNlc2lvbmVzIHNlZ3VpZGFzIHBvciBkZWJham8gZGUgJHtsb30gcmVwcyBjb24gJHtsYXRlc3Qud2VpZ2h0fSBrZzogYWp1c3RhIGEgJHtkb3dufSBrZyDDlyAke2xvfSBwYXJhIHZvbHZlciBhbCByYW5nbyBlZmVjdGl2byBkZSBoaXBlcnRyb2ZpYS5gKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvLyA1LiBEb2JsZSBQcm9ncmVzacOzbiBEaW7DoW1pY2EgKGhpcGVydHJvZmlhKTogZXZhbHVhciBkZXNibG9xdWVvIGFsIHNpZ3VpZW50ZSBlc2NhbMOzbiByZWFsXG4gICAgY29uc3QgYWxsSGl0VG9wID0gbGF0ZXN0LnNldHNBdFdlaWdodC5ldmVyeShzID0+IHMucmVwcyA+PSBoaSk7XG4gICAgY29uc3QgYWxsQXRPckFib3ZlRmxvb3IgPSBsYXRlc3Quc2V0c0F0V2VpZ2h0LmV2ZXJ5KHMgPT4gcy5yZXBzID49IGxvKTtcbiAgICBjb25zdCB0b3BTZXRXaXRoUmVzZXJ2ZSA9IGxhdGVzdC5iZXN0UmVwcyA+PSBoaSAmJiAobGF0ZXN0LmJlc3RSaXIgPT0gbnVsbCB8fCBsYXRlc3QuYmVzdFJpciA+PSAxKTtcbiAgICBjb25zdCB0b3BTZXRFeGNlZWRlZCA9IGxhdGVzdC5iZXN0UmVwcyA+PSBoaSArIDE7XG4gICAgY29uc3QgcmVhZHlUb1N0ZXBVcCA9IHBoYXNlID09PSAnYWNjdW11bGF0aW9uJ1xuICAgICAgICA/IChhbGxIaXRUb3AgfHwgKHRvcFNldFdpdGhSZXNlcnZlICYmIGxhdGVzdC5taW5SZXBzID49IE1hdGgubWF4KGxvLCBoaSAtIDEpKSlcbiAgICAgICAgOiBwaGFzZSA9PT0gJ2ludGVuc2lmaWNhdGlvbidcbiAgICAgICAgICAgID8gKGFsbEhpdFRvcCB8fCAobGF0ZXN0LmJlc3RSZXBzID49IGhpICYmIGFsbEF0T3JBYm92ZUZsb29yKSlcbiAgICAgICAgICAgIDogKGFsbEhpdFRvcCB8fCB0b3BTZXRFeGNlZWRlZCB8fCAodG9wU2V0V2l0aFJlc2VydmUgJiYgYWxsQXRPckFib3ZlRmxvb3IpKTtcbiAgICBpZiAocmVhZHlUb1N0ZXBVcCkge1xuICAgICAgICBjb25zdCBuZXh0V2VpZ2h0ID0gc3RlcFVwTG9hZChsYXRlc3Qud2VpZ2h0LCBzdGVwSW5mbyk7XG4gICAgICAgIGlmIChuZXh0V2VpZ2h0ID09IG51bGwpIHtcbiAgICAgICAgICAgIGNvbnN0IG5leHRSZXBzID0gbGF0ZXN0LmJlc3RSZXBzICsgMTtcbiAgICAgICAgICAgIHJldHVybiBtYWtlKGxhdGVzdC53ZWlnaHQsIG5leHRSZXBzLCBgWWEgZXN0w6FzIGVuIGxhIHBsYWNhIG3DoXhpbWEgY29uZmlndXJhZGEgKCR7bGF0ZXN0LndlaWdodH0ga2cpOiBwcm9ncmVzYSBhICR7bmV4dFJlcHN9IHJlcHMgbyBhZ3JlZ2EgdW5hIHNlcmllLmApO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGp1bXBSYXRpbyA9IChuZXh0V2VpZ2h0IC0gbGF0ZXN0LndlaWdodCkgLyBsYXRlc3Qud2VpZ2h0O1xuICAgICAgICBjb25zdCBsYW5kaW5nID0gcHJvamVjdExhbmRpbmdSZXBzKGxhdGVzdC53ZWlnaHQsIGxhdGVzdC5iZXN0UmVwcywgbGF0ZXN0LmJlc3RSaXIsIG5leHRXZWlnaHQpO1xuICAgICAgICAvLyBQYXJhIHNhbHRvcyBncmFuZGVzICg+MTUlLCBlai4gcG9sZWFzIGRlIDcga2cgZW4gcGVzb3MgYmFqb3MpLCBleGlnZSBhdGVycml6YXIgYWwgbWVub3MgZW4gbWF4KDUsIGxvIC0gMSlcbiAgICAgICAgY29uc3QgbWluU2FmZUxhbmRpbmcgPSBNYXRoLm1heCg1LCBqdW1wUmF0aW8gPiAwLjE1ID8gbG8gLSAxIDogbG8pO1xuICAgICAgICBpZiAobGFuZGluZyA+PSBtaW5TYWZlTGFuZGluZyB8fCBsYXRlc3QuYmVzdFJlcHMgPj0gaGkgKyA2IHx8IGp1bXBSYXRpbyA8PSAwLjEpIHtcbiAgICAgICAgICAgIGNvbnN0IHN1Z2dlc3RlZFJlcHMgPSBsbyA9PT0gaGkgPyBsbyA6IE1hdGgubWF4KGxvLCBNYXRoLm1pbihoaSAtIDEsIE1hdGgubWF4KGxvLCBsYW5kaW5nKSkpO1xuICAgICAgICAgICAgY29uc3QgZGVsdGEgPSByb3VuZDIobmV4dFdlaWdodCAtIGxhdGVzdC53ZWlnaHQpO1xuICAgICAgICAgICAgcmV0dXJuIG1ha2UobmV4dFdlaWdodCwgc3VnZ2VzdGVkUmVwcywgYERvbWluYXN0ZSAke2xhdGVzdC53ZWlnaHR9IGtnIMOXICR7bGF0ZXN0LmJlc3RSZXBzfTogc3ViZSArJHtkZWx0YX0ga2cgYSAke25leHRXZWlnaHR9IGtnIChhdGVycml6YWplIGVzdGltYWRvIH4ke3N1Z2dlc3RlZFJlcHN9IHJlcHMpLmAsIGxhbmRpbmcpO1xuICAgICAgICB9XG4gICAgICAgIC8vIEVsIHNpZ3VpZW50ZSBlc2NhbMOzbiBkZSBsYSBtw6FxdWluYS9wb2xlYSBlcyBkZW1hc2lhZG8gZ3JhbmRlIHRvZGF2w61hIOKGkiBleHRlbmRlciByZXBzIGVuIGVsIHBlc28gYWN0dWFsXG4gICAgICAgIGNvbnN0IG5lZWRlZCA9IHJlcHNOZWVkZWRGb3JMYW5kaW5nKGxhdGVzdC53ZWlnaHQsIG5leHRXZWlnaHQsIG1pblNhZmVMYW5kaW5nLCBoaSk7XG4gICAgICAgIGNvbnN0IGJ1bXAgPSBsYXRlc3QuYmVzdFJpciAhPSBudWxsICYmIGxhdGVzdC5iZXN0UmlyID49IDMgPyAyIDogMTtcbiAgICAgICAgY29uc3QgdGFyZ2V0UiA9IE1hdGgubWluKG5lZWRlZCwgTWF0aC5tYXgobGF0ZXN0LmJlc3RSZXBzICsgYnVtcCwgaGkgKyAxKSk7XG4gICAgICAgIGNvbnN0IGRlbHRhID0gcm91bmQyKG5leHRXZWlnaHQgLSBsYXRlc3Qud2VpZ2h0KTtcbiAgICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChqdW1wUmF0aW8gKiAxMDApO1xuICAgICAgICByZXR1cm4gbWFrZShsYXRlc3Qud2VpZ2h0LCB0YXJnZXRSLCBgRWwgc2lndWllbnRlIGVzY2Fsw7NuICgke25leHRXZWlnaHR9IGtnLCArJHtkZWx0YX0ga2cgLyArJHtwY3R9JSkgYcO6biB0ZSBzYWNhcsOtYSBkZWwgcmFuZ286IGNvbnNvbGlkYSAke2xhdGVzdC53ZWlnaHR9IGtnIMOXICR7dGFyZ2V0Un0gcmVwcyBhbnRlcyBkZSBzdWJpci5gLCBsYW5kaW5nKTtcbiAgICB9XG4gICAgLy8gNi4gUHJvZ3Jlc2nDs24gZGUgcmVwZXRpY2lvbmVzIGVuIGxhIGNhcmdhIGFjdHVhbFxuICAgIGlmIChsYXRlc3QuYmVzdFJlcHMgPj0gaGkgJiYgIWFsbEF0T3JBYm92ZUZsb29yKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldFIgPSBNYXRoLm1pbihoaSwgTWF0aC5tYXgobG8sIGxhdGVzdC5taW5SZXBzICsgMSkpO1xuICAgICAgICByZXR1cm4gbWFrZShsYXRlc3Qud2VpZ2h0LCB0YXJnZXRSLCBgVHUgbWVqb3Igc2VyaWUgbGxlZ8OzIGEgJHtsYXRlc3QuYmVzdFJlcHN9IHJlcHMsIHBlcm8gYmFqYXN0ZSBkZSAke2xvfSBlbiBvdHJhIHNlcmllOiBtYW50w6luICR7bGF0ZXN0LndlaWdodH0ga2cgeSBzdWJlIGxhcyBzZXJpZXMgcG9zdGVyaW9yZXMgYSAke3RhcmdldFJ9KyByZXBzLmApO1xuICAgIH1cbiAgICBpZiAobGF0ZXN0LmJlc3RSZXBzIDwgbG8pIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0UiA9IE1hdGgubWluKGxvLCBsYXRlc3QuYmVzdFJlcHMgKyAxKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGF0ZXN0LndlaWdodCwgdGFyZ2V0UiwgYMOabHRpbWEgcmVmZXJlbmNpYSAke2xhdGVzdC53ZWlnaHR9IGtnIMOXICR7bGF0ZXN0LmJlc3RSZXBzfSAoYmFqbyBlbCByYW5nbyAke2xvfeKAkyR7aGl9KTogbWFudMOpbiBlbCBwZXNvIHkgYnVzY2EgJHt0YXJnZXRSfSByZXBzIGxpbXBpYXMuYCk7XG4gICAgfVxuICAgIGNvbnN0IGJ1bXAgPSBsYXRlc3QuYmVzdFJpciAhPSBudWxsICYmIGxhdGVzdC5iZXN0UmlyID49IDMgPyAyIDogMTtcbiAgICBjb25zdCB0YXJnZXRSID0gTWF0aC5taW4oaGksIGxhdGVzdC5iZXN0UmVwcyArIGJ1bXApO1xuICAgIGNvbnN0IHJpck5vdGUgPSBsYXRlc3QuYmVzdFJpciAhPSBudWxsID8gYCAoUklSICR7bGF0ZXN0LmJlc3RSaXJ9KWAgOiAnJztcbiAgICByZXR1cm4gbWFrZShsYXRlc3Qud2VpZ2h0LCB0YXJnZXRSLCBgw5psdGltYSBzZXNpw7NuICR7bGF0ZXN0LndlaWdodH0ga2cgw5cgJHtsYXRlc3QuYmVzdFJlcHN9JHtyaXJOb3RlfTogbWFudMOpbiBlbCBwZXNvIHkgYnVzY2EgJHt0YXJnZXRSfSByZXBzLmApO1xufVxuLyoqXG4gKiBBdXRvcnJlZ3VsYWNpw7NuIGludHJhLXNlc2nDs24gcmVhbGlzdGEgcGFyYSBoaXBlcnRyb2ZpYTpcbiAqIC0gUklSIDAgZGVudHJvIGRlbCByYW5nbyBtYW50aWVuZSBlbCBtaXNtbyBwZXNvIChhc3VtaWVuZG8gY2HDrWRhIG5vcm1hbCBkZSBmYXRpZ2EpLlxuICogLSBTb2xvIGNvbXBhcmEgY2HDrWRhIGRlIHJlcHMvUklSIGVudHJlIHNlcmllcyBkZWwgTUlTTU8gcGVzbyAobnVuY2EgY29udHJhIHNlcmllcyBkZSBhcHJveGltYWNpw7NuKS5cbiAqIC0gU29sbyBzdWdpZXJlIGJhamFyIDEgZXNjYWzDs24gcmVhbCBkZWwgYXBhcmF0byBzaSBjYcOtc3RlIGNsYXJhbWVudGUgZGViYWpvIGRlIGBsb2AgbyB0cmFzIGZhdGlnYSBzZXZlcmEgYWN1bXVsYWRhLlxuICogLSBTaSBlbXBlemFzdGUgZGVtYXNpYWRvIGxpZ2VybyBlbiBTZXJpZSAxIChSSVIgPj0gMyBhbCB0ZWNobyksIHN1Z2llcmUgY2FsaWJyYXIgKzEgZXNjYWzDs24gaG95LlxuICovXG5leHBvcnQgZnVuY3Rpb24gc3VnZ2VzdEh5cGVydHJvcGh5TmV4dFNldChjb21wbGV0ZWRUb2RheSwgb3B0aW9ucyA9IHt9KSB7XG4gICAgaWYgKCFjb21wbGV0ZWRUb2RheSB8fCBjb21wbGV0ZWRUb2RheS5sZW5ndGggPT09IDApXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGxvID0gb3B0aW9ucy5sbyA/PyA4O1xuICAgIGNvbnN0IGhpID0gb3B0aW9ucy5oaSA/PyAxMjtcbiAgICBjb25zdCBwaGFzZSA9IGNsZWFuUGhhc2Uob3B0aW9ucy5waGFzZSk7XG4gICAgY29uc3QgcGFyc2VkID0gY29tcGxldGVkVG9kYXlcbiAgICAgICAgLm1hcChzID0+ICh7XG4gICAgICAgIHdlaWdodDogcm91bmQyKE51bWJlcihzLndlaWdodCkgfHwgMCksXG4gICAgICAgIHJlcHM6IE1hdGgucm91bmQoTnVtYmVyKHMucmVwcykgfHwgMCksXG4gICAgICAgIHJpcjogcy5yaXIgIT0gbnVsbCAmJiBzLnJpciAhPT0gJycgJiYgTnVtYmVyLmlzRmluaXRlKE51bWJlcihzLnJpcikpID8gTnVtYmVyKHMucmlyKSA6IG51bGwsXG4gICAgfSkpXG4gICAgICAgIC5maWx0ZXIocyA9PiBzLndlaWdodCA+IDAgJiYgcy5yZXBzID4gMCk7XG4gICAgaWYgKCFwYXJzZWQubGVuZ3RoIHx8IHBhcnNlZC5zb21lKHMgPT4gcy5yaXIgPT0gbnVsbCkpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHNldHMgPSBwYXJzZWQ7XG4gICAgY29uc3QgZmlyc3QgPSBzZXRzWzBdO1xuICAgIGNvbnN0IGxhc3QgPSBzZXRzW3NldHMubGVuZ3RoIC0gMV07XG4gICAgLy8gTWVkaXIgZmF0aWdhIMO6bmljYW1lbnRlIGVudHJlIHNlcmllcyByZWFsaXphZGFzIGNvbiBlbCBNSVNNTyBwZXNvIGFjdHVhbCAobm8gY29udHJhIHJhbXBhcyBkZSBjYWxlbnRhbWllbnRvKVxuICAgIGNvbnN0IHNhbWVXZWlnaHRTZXRzID0gc2V0cy5maWx0ZXIocyA9PiBNYXRoLmFicyhzLndlaWdodCAtIGxhc3Qud2VpZ2h0KSA8IDAuMDEpO1xuICAgIGNvbnN0IGZpcnN0QXRTYW1lID0gc2FtZVdlaWdodFNldHNbMF07XG4gICAgY29uc3QgcmlyRHJvcCA9IHNhbWVXZWlnaHRTZXRzLmxlbmd0aCA+PSAyID8gZmlyc3RBdFNhbWUucmlyIC0gbGFzdC5yaXIgOiAwO1xuICAgIGNvbnN0IHJlcERyb3AgPSBzYW1lV2VpZ2h0U2V0cy5sZW5ndGggPj0gMiA/IGZpcnN0QXRTYW1lLnJlcHMgLSBsYXN0LnJlcHMgOiAwO1xuICAgIGNvbnN0IHN0ZXBJbmZvID0gcmVzb2x2ZUV4ZXJjaXNlTG9hZFN0ZXAoe1xuICAgICAgICBtdXNjbGVHcm91cDogb3B0aW9ucy5tdXNjbGVHcm91cCxcbiAgICAgICAgZXhlcmNpc2VOYW1lOiBvcHRpb25zLmV4ZXJjaXNlTmFtZSxcbiAgICAgICAgY29uZmlnOiBvcHRpb25zLmNvbmZpZyxcbiAgICAgICAgc2Vzc2lvbnM6IG9wdGlvbnMuaGlzdG9yeVNlc3Npb25zLFxuICAgICAgICBjdXJyZW50V2VpZ2h0OiBsYXN0LndlaWdodCxcbiAgICB9KTtcbiAgICBjb25zdCBtYWtlID0gKHdlaWdodCwgcmVwcywgcmF0aW9uYWxlKSA9PiAoe1xuICAgICAgICB3ZWlnaHQ6IHJvdW5kMih3ZWlnaHQpLFxuICAgICAgICByZXBzOiBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHJlcHMpKSxcbiAgICAgICAgcmF0aW9uYWxlLFxuICAgICAgICBiYXNlZE9uOiBzZXRzLmxlbmd0aCxcbiAgICAgICAgcGhhc2UsXG4gICAgICAgIHNvdXJjZTogJ2ludHJhJyxcbiAgICAgICAgc3RlcFVzZWQ6IHN0ZXBJbmZvLnN0ZXAsXG4gICAgICAgIHN0ZXBTb3VyY2U6IHN0ZXBJbmZvLnNvdXJjZSxcbiAgICB9KTtcbiAgICAvLyAxLiBTZXJpZSAxIGNsYXJhbWVudGUgbXV5IGxpZ2VyYSAoY2FsaWJyYWNpw7NuIGVuIGVsIG1pc21vIGTDrWEpXG4gICAgaWYgKHNldHMubGVuZ3RoID09PSAxICYmIGZpcnN0LnJpciA+PSAzICYmIGZpcnN0LnJlcHMgPj0gaGkgJiYgcGhhc2UgIT09ICdkZWxvYWQnKSB7XG4gICAgICAgIGNvbnN0IG5leHRXID0gc3RlcFVwTG9hZChmaXJzdC53ZWlnaHQsIHN0ZXBJbmZvKTtcbiAgICAgICAgaWYgKG5leHRXICE9IG51bGwpIHtcbiAgICAgICAgICAgIGNvbnN0IGxhbmRpbmcgPSBwcm9qZWN0TGFuZGluZ1JlcHMoZmlyc3Qud2VpZ2h0LCBmaXJzdC5yZXBzLCBmaXJzdC5yaXIsIG5leHRXKTtcbiAgICAgICAgICAgIGlmIChsYW5kaW5nID49IGxvKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0UiA9IGxvID09PSBoaSA/IGxvIDogTWF0aC5tYXgobG8sIE1hdGgubWluKGhpLCBsYW5kaW5nKSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuIG1ha2UobmV4dFcsIHRhcmdldFIsIGBTZXJpZSAxIG11eSBjw7Ntb2RhICgke2ZpcnN0LndlaWdodH0ga2cgw5cgJHtmaXJzdC5yZXBzfSBhIFJJUiAke2ZpcnN0LnJpcn0pOiBwdWVkZXMgc3ViaXIgYSAke25leHRXfSBrZyDDlyAke3RhcmdldFJ9IGhveS5gKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cbiAgICAvLyAyLiBQZXNvIGV4Y2VzaXZvIGhveTogY2HDrXN0ZSBwb3IgZGViYWpvIGRlbCBtw61uaW1vIGRlbCByYW5nbyAocmVwcyA8IGxvKS5cbiAgICAvLyAgICBTaSBzb2xvIGZhbHTDsyAxIHJlcCBlbiBTZXJpZSAxIGRlbnRybyBkZSB6b25hIGhpcGVydHLDs2ZpY2EgKD49IDUgcmVwcyksIG1hbnTDqW4gbGEgY2FyZ2E7XG4gICAgLy8gICAgc2kgY2HDrXN0ZSAyKyByZXBzIGJham8gYGxvYCwgYmFqYXN0ZSBkZSA1IHJlcHMgYWwgZmFsbG8gbyB5YSBsbGV2YXMgPj0yIHNlcmllcyBjb3J0YXMsIGJhamEgMSBlc2NhbMOzbiByZWFsLlxuICAgIGlmIChsYXN0LnJlcHMgPCBsbykge1xuICAgICAgICBjb25zdCBtaXNzZWRCeU9uZUh5cGVydHJvcGh5ID0gbGFzdC5yZXBzID09PSBsbyAtIDEgJiYgbGFzdC5yZXBzID49IDUgJiYgc2FtZVdlaWdodFNldHMubGVuZ3RoID09PSAxO1xuICAgICAgICBpZiAobWlzc2VkQnlPbmVIeXBlcnRyb3BoeSkge1xuICAgICAgICAgICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIGxvLCBgUXVlZGFzdGUgYSAxIHJlcCBkZWwgbcOtbmltbyAoJHtsYXN0LnJlcHN9IGRlICR7bG99KTogbWFudMOpbiAke2xhc3Qud2VpZ2h0fSBrZyB5IGJ1c2NhICR7bG99IHJlcHMgbGltcGlhcy5gKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBkb3duID0gc3RlcERvd25Mb2FkKGxhc3Qud2VpZ2h0LCBzdGVwSW5mbyk7XG4gICAgICAgIGNvbnN0IGRyb3BSYXRpbyA9IGRvd24gIT0gbnVsbCA/IChsYXN0LndlaWdodCAtIGRvd24pIC8gbGFzdC53ZWlnaHQgOiAxO1xuICAgICAgICBpZiAoZG93biAhPSBudWxsICYmIGRyb3BSYXRpbyA8PSAwLjMyKSB7XG4gICAgICAgICAgICByZXR1cm4gbWFrZShkb3duLCBsbywgYEJhamFzdGUgZGVsIHJhbmdvICgke2xhc3QucmVwc30gPCAke2xvfSByZXBzKTogcmVkdWNlIDEgZXNjYWzDs24gYSAke2Rvd259IGtnIMOXICR7bG99IHBhcmEgbWFudGVuZXIgZXN0w61tdWxvIGVmZWN0aXZvLmApO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBtYWtlKGxhc3Qud2VpZ2h0LCBsbywgYE1hbnTDqW4gJHtsYXN0LndlaWdodH0ga2cgeSBhcHVudGEgYSBjb21wbGV0YXIgYWwgbWVub3MgJHtsb30gcmVwcyBsaW1waWFzLmApO1xuICAgIH1cbiAgICAvLyAzLiBGYXRpZ2EgbG9jYWwgc2V2ZXJhIGFjdW11bGFkYSAoPj0yIHNlcmllcyBhbCBNSVNNTyBwZXNvLCDDumx0aW1hIGEgUklSIDAgZW4gZWwgbMOtbWl0ZSBpbmZlcmlvciBjb24gY2HDrWRhID49IDMgcmVwcylcbiAgICBpZiAoc2FtZVdlaWdodFNldHMubGVuZ3RoID49IDIgJiYgbGFzdC5yaXIgPD0gMCAmJiBsYXN0LnJlcHMgPD0gbG8gJiYgcmVwRHJvcCA+PSAzKSB7XG4gICAgICAgIGNvbnN0IGRvd24gPSBzdGVwRG93bkxvYWQobGFzdC53ZWlnaHQsIHN0ZXBJbmZvKTtcbiAgICAgICAgY29uc3QgZHJvcFJhdGlvID0gZG93biAhPSBudWxsID8gKGxhc3Qud2VpZ2h0IC0gZG93bikgLyBsYXN0LndlaWdodCA6IDE7XG4gICAgICAgIGlmIChkb3duICE9IG51bGwgJiYgZHJvcFJhdGlvIDw9IDAuMzIpIHtcbiAgICAgICAgICAgIGNvbnN0IHRhcmdldFIgPSBNYXRoLm1pbihoaSwgbG8gKyAxKTtcbiAgICAgICAgICAgIHJldHVybiBtYWtlKGRvd24sIHRhcmdldFIsIGBDYcOtZGEgZnVlcnRlIGRlIGZhdGlnYSAoLSR7cmVwRHJvcH0gcmVwcyBoYXN0YSBSSVIgMCk6IGJhamEgMSBlc2NhbMOzbiBhICR7ZG93bn0ga2cgw5cgJHt0YXJnZXRSfSBwYXJhIG5vIHBlcmRlciBjYWxpZGFkLmApO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8vIDQuIFJJUiAwIGRlbnRybyBkZWwgcmFuZ286IG5vcm1hbCBlbiBoaXBlcnRyb2ZpYSDihpIgbWFudGVuZXIgbWlzbW8gcGVzbywgZXNwZXJhciBjYcOtZGEgbmF0dXJhbCBkZSB+MSByZXBcbiAgICBpZiAobGFzdC5yaXIgPD0gMCkge1xuICAgICAgICBjb25zdCBleHBlY3RlZFJlcHMgPSBNYXRoLm1heChsbywgbGFzdC5yZXBzIC0gMSk7XG4gICAgICAgIHJldHVybiBtYWtlKGxhc3Qud2VpZ2h0LCBleHBlY3RlZFJlcHMsIGBTZXJpZSBhbCBmYWxsbyBkZW50cm8gZGVsIHJhbmdvOiBtYW50w6luICR7bGFzdC53ZWlnaHR9IGtnIHkgYnVzY2EgJHtleHBlY3RlZFJlcHN9IHJlcHMgbGltcGlhcy5gKTtcbiAgICB9XG4gICAgLy8gNS4gWm9uYSDDs3B0aW1hIGRlIGhpcGVydHJvZmlhIChSSVIgMeKAkzIpOiBzZXJpZXMgcmVjdGFzIGNvbnNpc3RlbnRlcyBlbiBlbCBtaXNtbyBwZXNvXG4gICAgaWYgKGxhc3QucmlyID09PSAxIHx8IHJpckRyb3AgPj0gMikge1xuICAgICAgICBjb25zdCBleHBlY3RlZFJlcHMgPSBNYXRoLm1heChsbywgbGFzdC5yZXBzIC0gKHJpckRyb3AgPj0gMiA/IDEgOiAwKSk7XG4gICAgICAgIHJldHVybiBtYWtlKGxhc3Qud2VpZ2h0LCBleHBlY3RlZFJlcHMsIGBab25hIHByb2R1Y3RpdmEgKFJJUiAke2xhc3QucmlyfSk6IG1hbnTDqW4gJHtsYXN0LndlaWdodH0ga2cgeSBhcHVudGEgYSAke2V4cGVjdGVkUmVwc30gcmVwcy5gKTtcbiAgICB9XG4gICAgaWYgKGxhc3QucmlyID09PSAyKSB7XG4gICAgICAgIHJldHVybiBtYWtlKGxhc3Qud2VpZ2h0LCBNYXRoLm1pbihoaSwgTWF0aC5tYXgobG8sIGxhc3QucmVwcykpLCBgQnVlbiBjb250cm9sIChSSVIgMik6IG1hbnTDqW4gJHtsYXN0LndlaWdodH0ga2cgw5cgJHtNYXRoLm1pbihoaSwgTWF0aC5tYXgobG8sIGxhc3QucmVwcykpfSByZXBzLmApO1xuICAgIH1cbiAgICAvLyA2LiBSSVIgPj0gMyBkZW50cm8gZGVsIHJhbmdvOiBtaXNtbyBwZXNvLCBlbXB1amFyICsxIHJlcCBjb250cm9sYWRhIGhhY2lhIGVsIHRlY2hvXG4gICAgY29uc3QgcHVzaGVkID0gTWF0aC5taW4oaGksIGxhc3QucmVwcyArIDEpO1xuICAgIHJldHVybiBtYWtlKGxhc3Qud2VpZ2h0LCBwdXNoZWQsIHB1c2hlZCA+IGxhc3QucmVwc1xuICAgICAgICA/IGBTZXJpZSBjw7Ntb2RhIChSSVIgJHtsYXN0LnJpcn0pOiBtYW50w6luICR7bGFzdC53ZWlnaHR9IGtnIHkgZW1wdWphIGEgJHtwdXNoZWR9IHJlcHMuYFxuICAgICAgICA6IGBFbiBlbCB0ZWNobyAoJHtoaX0gcmVwcykgY29uIFJJUiAke2xhc3QucmlyfTogbWFudMOpbiAke2xhc3Qud2VpZ2h0fSBrZyDDlyAke2hpfSBob3kgeSBzdWJlIGNhcmdhIGxhIHByw7N4aW1hIHNlc2nDs24uYCk7XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD1oeXBlcnRyb3BoeUxvYWRpbmcuanMubWFwIiwiLyoqIENpdmlsIENETVggcmVhZGluZ3MgYXJlIGRpc3RpbmN0IGZyb20gZWxhcHNlZCBkdXJhdGlvbnMgYW5kIFVUQyBpbnN0YW50cy5cbiAqIE5vIGNsb2NrIGhlcmU6IGFkYXB0ZXJzIHN1cHBseSBub3cuIExlZ2FjeSBib3VuZHMgcmVtYWluIHRoZSB3cml0ZSBwb2xpY3kuICovXG5leHBvcnQgY29uc3QgVFJBSU5JTkdfVElNRVpPTkUgPSAnQW1lcmljYS9NZXhpY29fQ2l0eSc7XG5jb25zdCBjaXZpbEZvcm1hdHRlciA9IG5ldyBJbnRsLkRhdGVUaW1lRm9ybWF0KCdlbi1DQScsIHtcbiAgICB0aW1lWm9uZTogVFJBSU5JTkdfVElNRVpPTkUsIHllYXI6ICdudW1lcmljJywgbW9udGg6ICcyLWRpZ2l0JywgZGF5OiAnMi1kaWdpdCdcbn0pO1xuY29uc3Qgb2Zmc2V0Rm9ybWF0dGVyID0gbmV3IEludGwuRGF0ZVRpbWVGb3JtYXQoJ2VuLVVTJywgeyB0aW1lWm9uZTogVFJBSU5JTkdfVElNRVpPTkUsIHRpbWVab25lTmFtZTogJ3Nob3J0T2Zmc2V0JyB9KTtcbmV4cG9ydCBmdW5jdGlvbiB0cmFpbmluZ0NpdmlsRGF0ZShpbnN0YW50KSB7XG4gICAgcmV0dXJuIGNpdmlsRm9ybWF0dGVyLmZvcm1hdChpbnN0YW50IGluc3RhbmNlb2YgRGF0ZSA/IGluc3RhbnQgOiBuZXcgRGF0ZShpbnN0YW50KSk7XG59XG5leHBvcnQgZnVuY3Rpb24gdHJhaW5pbmdVdGNPZmZzZXRNaW51dGVzKGluc3RhbnQpIHtcbiAgICBjb25zdCBwYXJ0ID0gb2Zmc2V0Rm9ybWF0dGVyLmZvcm1hdFRvUGFydHMoaW5zdGFudCkuZmluZChwID0+IHAudHlwZSA9PT0gJ3RpbWVab25lTmFtZScpPy52YWx1ZSB8fCAnR01ULTYnO1xuICAgIGNvbnN0IG1hdGNoID0gcGFydC5tYXRjaCgvR01UKFsrLV0pKFxcZCspKD86OihcXGQrKSk/Lyk7XG4gICAgaWYgKCFtYXRjaClcbiAgICAgICAgcmV0dXJuIC0zNjA7XG4gICAgY29uc3Qgc2lnbiA9IG1hdGNoWzFdID09PSAnLScgPyAtMSA6IDE7XG4gICAgcmV0dXJuIHNpZ24gKiAocGFyc2VJbnQobWF0Y2hbMl0sIDEwKSAqIDYwICsgKG1hdGNoWzNdID8gcGFyc2VJbnQobWF0Y2hbM10sIDEwKSA6IDApKTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBjaXZpbERheU9mV2VlayhkYXRlU3RyKSB7XG4gICAgcmV0dXJuIG5ldyBEYXRlKGAke2RhdGVTdHJ9VDEyOjAwOjAwWmApLmdldFVUQ0RheSgpO1xufVxuZXhwb3J0IGZ1bmN0aW9uIHNoaWZ0VHJhaW5pbmdDaXZpbERhdGUoZGF0ZVN0ciwgZGF5cykge1xuICAgIGlmICghL15cXGR7NH0tXFxkezJ9LVxcZHsyfSQvLnRlc3QoZGF0ZVN0cikgfHwgIU51bWJlci5pc0ludGVnZXIoZGF5cykpXG4gICAgICAgIHRocm93IG5ldyBSYW5nZUVycm9yKCdJbnZhbGlkIGNpdmlsIGRhdGUvZGF5IGNvdW50Jyk7XG4gICAgY29uc3QgYW5jaG9yID0gbmV3IERhdGUoYCR7ZGF0ZVN0cn1UMTI6MDA6MDBaYCk7XG4gICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUoYW5jaG9yLmdldFRpbWUoKSkgfHwgYW5jaG9yLnRvSVNPU3RyaW5nKCkuc2xpY2UoMCwgMTApICE9PSBkYXRlU3RyKVxuICAgICAgICB0aHJvdyBuZXcgUmFuZ2VFcnJvcignSW52YWxpZCBjaXZpbCBkYXRlJyk7XG4gICAgYW5jaG9yLnNldFVUQ0RhdGUoYW5jaG9yLmdldFVUQ0RhdGUoKSArIGRheXMpO1xuICAgIHJldHVybiBhbmNob3IudG9JU09TdHJpbmcoKS5zbGljZSgwLCAxMCk7XG59XG5leHBvcnQgZnVuY3Rpb24gbGFzdFRyYWluaW5nQ2l2aWxEYXlzKG4sIGluc3RhbnQpIHtcbiAgICBpZiAoIU51bWJlci5pc0ludGVnZXIobikgfHwgbiA8IDApXG4gICAgICAgIHRocm93IG5ldyBSYW5nZUVycm9yKCdJbnZhbGlkIGNpdmlsIGRheSBjb3VudCcpO1xuICAgIGNvbnN0IHRvZGF5ID0gdHJhaW5pbmdDaXZpbERhdGUoaW5zdGFudCksIGRheXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gbiAtIDE7IGkgPj0gMDsgaS0tKVxuICAgICAgICBkYXlzLnB1c2goc2hpZnRUcmFpbmluZ0NpdmlsRGF0ZSh0b2RheSwgLWkpKTtcbiAgICByZXR1cm4gZGF5cztcbn1cbi8qKiBIaXN0b3JpY2FsIHF1ZXJ5L3dyaXRlIGNvbXBhdGliaWxpdHkuIE1heSBiZSB3cm9uZyBvbiBhIDIzLzI1LWhvdXIgZGF5LlxuICogRGVsaWJlcmF0ZWx5IG5hbWVkLCBuZXZlciBzaWxlbnRseSBzdWJzdGl0dXRlZCBpbiBvcGVyYXRpb25zIG9yIGhhc2hlcy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBsZWdhY3lUcmFpbmluZ0RheUJvdW5kcyhpbnN0YW50KSB7XG4gICAgY29uc3QgZGF0ZVN0ciA9IHRyYWluaW5nQ2l2aWxEYXRlKGluc3RhbnQpLCBvZmZzZXRNaW4gPSB0cmFpbmluZ1V0Y09mZnNldE1pbnV0ZXMoaW5zdGFudCk7XG4gICAgY29uc3Qgc2lnbiA9IG9mZnNldE1pbiA8PSAwID8gJy0nIDogJysnLCBhYnMgPSBNYXRoLmFicyhvZmZzZXRNaW4pO1xuICAgIGNvbnN0IG9mZnNldFN0ciA9IGAke3NpZ259JHtTdHJpbmcoTWF0aC5mbG9vcihhYnMgLyA2MCkpLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKGFicyAlIDYwKS5wYWRTdGFydCgyLCAnMCcpfWA7XG4gICAgY29uc3Qgc3RhcnQgPSBuZXcgRGF0ZShgJHtkYXRlU3RyfVQwMDowMDowMCR7b2Zmc2V0U3RyfWApO1xuICAgIHJldHVybiB7IHN0YXJ0LCBlbmQ6IG5ldyBEYXRlKHN0YXJ0LmdldFRpbWUoKSArIDg2NDAwMDAwKSwgZGF0ZVN0ciB9O1xufVxuZnVuY3Rpb24gY2l2aWxNaWRuaWdodChkYXRlU3RyKSB7XG4gICAgY29uc3QgdXRjID0gbmV3IERhdGUoYCR7ZGF0ZVN0cn1UMDA6MDA6MDBaYCkuZ2V0VGltZSgpO1xuICAgIGxldCBjYW5kaWRhdGUgPSB1dGM7XG4gICAgLy8gQ0RNWCB0cmFuc2l0aW9ucyBvY2N1cnJlZCBhZnRlciBtaWRuaWdodC4gUmVzb2x2ZSBvZmZzZXQgYXQgbWlkbmlnaHQgaXRzZWxmLFxuICAgIC8vIGluZGVwZW5kZW50bHkgZm9yIGJvdGggZGF0ZXM7IG5ldmVyIGFkZCAyNGggdG8gYSBsb2NhbCBtaWRuaWdodC5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgICBjb25zdCBuZXh0ID0gdXRjIC0gdHJhaW5pbmdVdGNPZmZzZXRNaW51dGVzKG5ldyBEYXRlKGNhbmRpZGF0ZSkpICogNjAwMDA7XG4gICAgICAgIGlmIChuZXh0ID09PSBjYW5kaWRhdGUpXG4gICAgICAgICAgICByZXR1cm4gbmV3IERhdGUobmV4dCk7XG4gICAgICAgIGNhbmRpZGF0ZSA9IG5leHQ7XG4gICAgfVxuICAgIHRocm93IG5ldyBSYW5nZUVycm9yKCdDRE1YIG1pZG5pZ2h0IGRpZCBub3QgcmVzb2x2ZScpO1xufVxuZXhwb3J0IGZ1bmN0aW9uIHRyYWluaW5nQ2l2aWxEYXlCb3VuZHMoaW5zdGFudCkge1xuICAgIGNvbnN0IGRhdGVTdHIgPSB0cmFpbmluZ0NpdmlsRGF0ZShpbnN0YW50KTtcbiAgICByZXR1cm4geyBzdGFydDogY2l2aWxNaWRuaWdodChkYXRlU3RyKSwgZW5kOiBjaXZpbE1pZG5pZ2h0KHNoaWZ0VHJhaW5pbmdDaXZpbERhdGUoZGF0ZVN0ciwgMSkpLCBkYXRlU3RyIH07XG59XG4vKiogTW9uZGF5Li5TdW5kYXkgYm91bmRzLCBpbmNsdWRpbmcgU3VuZGF5cyBhbmQgeWVhci9tb250aCBjcm9zc2luZ3MuICovXG5leHBvcnQgZnVuY3Rpb24gdHJhaW5pbmdDaXZpbFdlZWsoaW5zdGFudCkge1xuICAgIGNvbnN0IGRhdGVTdHIgPSB0cmFpbmluZ0NpdmlsRGF0ZShpbnN0YW50KSwgd2Vla2RheSA9IGNpdmlsRGF5T2ZXZWVrKGRhdGVTdHIpO1xuICAgIGNvbnN0IHN0YXJ0RGF5ID0gc2hpZnRUcmFpbmluZ0NpdmlsRGF0ZShkYXRlU3RyLCAtKCh3ZWVrZGF5ICsgNikgJSA3KSk7XG4gICAgcmV0dXJuIHsgc3RhcnREYXksIGVuZERheUV4Y2x1c2l2ZTogc2hpZnRUcmFpbmluZ0NpdmlsRGF0ZShzdGFydERheSwgNykgfTtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWNhbGVuZGFyLmpzLm1hcCIsImZ1bmN0aW9uIGFkZFRyYWluaW5nTG9hZCh0b3RhbCwgcywgcG9saWN5KSB7XG4gICAgY29uc3QgcGRmID0gcG9saWN5ID09PSAnbGVnYWN5LXBkZi16ZXJvLWZhbGxiYWNrJztcbiAgICBjb25zdCB3ID0gcGRmID8gTnVtYmVyKHMud2VpZ2h0KSB8fCAwIDogTnVtYmVyKHMud2VpZ2h0IHx8IDApO1xuICAgIGNvbnN0IHIgPSBwZGYgPyBOdW1iZXIocy5yZXBzKSB8fCAwIDogTnVtYmVyKHMucmVwcyB8fCAwKTtcbiAgICB0b3RhbCArPSB3ICogcjtcbiAgICBpZiAocG9saWN5ID09PSAncmVjb3JkZWQtc2lkZXMnKSB7XG4gICAgICAgIHRvdGFsICs9IE51bWJlcihzLndlaWdodFJpZ2h0IHx8IDApICogTnVtYmVyKHMucmVwc1JpZ2h0IHx8IDApO1xuICAgIH1cbiAgICBlbHNlIGlmIChwb2xpY3kgIT09ICdsZWZ0LW9ubHknICYmIChzLndlaWdodFJpZ2h0ICE9IG51bGwgfHwgcy5yZXBzUmlnaHQgIT0gbnVsbCkpIHtcbiAgICAgICAgdG90YWwgKz0gcGRmID8gKE51bWJlcihzLndlaWdodFJpZ2h0KSB8fCB3KSAqIChOdW1iZXIocy5yZXBzUmlnaHQpIHx8IHIpXG4gICAgICAgICAgICA6IE51bWJlcihzLndlaWdodFJpZ2h0ID8/IHMud2VpZ2h0ID8/IDApICogTnVtYmVyKHMucmVwc1JpZ2h0ID8/IHMucmVwcyA/PyAwKTtcbiAgICB9XG4gICAgcmV0dXJuIHRvdGFsO1xufVxuZXhwb3J0IGZ1bmN0aW9uIHRyYWluaW5nTG9hZFZvbHVtZShzZXRzLCBwb2xpY3kpIHtcbiAgICBsZXQgdG90YWwgPSAwO1xuICAgIGZvciAoY29uc3QgcyBvZiBzZXRzKVxuICAgICAgICB0b3RhbCA9IGFkZFRyYWluaW5nTG9hZCh0b3RhbCwgcywgcG9saWN5KTtcbiAgICByZXR1cm4gdG90YWw7XG59XG5leHBvcnQgZnVuY3Rpb24gdHJhaW5pbmdTZXNzaW9uTG9hZFN1bW1hcnkoc2Vzc2lvbnMpIHtcbiAgICAvLyBLZWVwIHNlcXVlbnRpYWwgYWRkaXRpb24gYWNyb3NzIHNlc3Npb25zIChkbyBub3Qgc3VtIHBlci1zZXNzaW9uIHN1YnRvdGFscykuXG4gICAgbGV0IHRvdGFsID0gMCwgc2V0cyA9IDA7XG4gICAgZm9yIChjb25zdCBzZXNzaW9uIG9mIHNlc3Npb25zKVxuICAgICAgICBmb3IgKGNvbnN0IHMgb2Ygc2Vzc2lvbi5zZXRzIHx8IFtdKSB7XG4gICAgICAgICAgICB0b3RhbCA9IGFkZFRyYWluaW5nTG9hZCh0b3RhbCwgcywgJ2luaGVyaXQtbWlzc2luZy1yaWdodCcpO1xuICAgICAgICAgICAgc2V0cysrO1xuICAgICAgICB9XG4gICAgcmV0dXJuIHsgdm9sdW1lOiB0b3RhbCwgc2V0cyB9O1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9dm9sdW1lLmpzLm1hcCIsImV4cG9ydCBmdW5jdGlvbiBnZXRBY3RpdmVUcmFpbmluZ0Jsb2NrKGJsb2Nrcykge1xuICAgIGNvbnN0IHN0YXJ0ZWQgPSAoYmxvY2tzIHx8IFtdKS5maWx0ZXIoYiA9PiBiLnN0YXJ0ZWRBdCAhPSBudWxsKTtcbiAgICBpZiAoIXN0YXJ0ZWQubGVuZ3RoKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gc3RhcnRlZC5yZWR1Y2UoKGxhdGVzdCwgYikgPT4gKGIuc3RhcnRlZEF0ICYmIGxhdGVzdC5zdGFydGVkQXQgJiYgYi5zdGFydGVkQXQuZ2V0VGltZSgpID4gbGF0ZXN0LnN0YXJ0ZWRBdC5nZXRUaW1lKCkgPyBiIDogbGF0ZXN0KSwgc3RhcnRlZFswXSk7XG59XG5leHBvcnQgZnVuY3Rpb24gZWxhcHNlZFdlZWtJbkJsb2NrKGJsb2NrLCBub3cpIHtcbiAgICBpZiAoIWJsb2NrPy5zdGFydGVkQXQpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGRheXNTaW5jZSA9IE1hdGguZmxvb3IoKG5vdy5nZXRUaW1lKCkgLSBibG9jay5zdGFydGVkQXQuZ2V0VGltZSgpKSAvIDg2NDAwMDAwKTtcbiAgICByZXR1cm4gTWF0aC5mbG9vcihkYXlzU2luY2UgLyA3KSArIDE7XG59XG5leHBvcnQgZnVuY3Rpb24gcm91dGluZVBoYXNlU3RhdHVzQXQocm91dGluZSwgbm93KSB7XG4gICAgY29uc3QgYWN0aXZlQmxvY2sgPSBnZXRBY3RpdmVUcmFpbmluZ0Jsb2NrKHJvdXRpbmUuYmxvY2tzIHx8IFtdKTtcbiAgICBpZiAoYWN0aXZlQmxvY2spXG4gICAgICAgIHJldHVybiB7IGlzRGVsb2FkOiBhY3RpdmVCbG9jay5waGFzZSA9PT0gJ2RlbG9hZCcsIHNvdXJjZTogJ2Jsb2NrJywgcGhhc2U6IGFjdGl2ZUJsb2NrLnBoYXNlLCBibG9jazogYWN0aXZlQmxvY2sgfTtcbiAgICBpZiAocm91dGluZS5hZGFwdGl2ZURlbG9hZFVudGlsICYmIHJvdXRpbmUuYWRhcHRpdmVEZWxvYWRVbnRpbC5nZXRUaW1lKCkgPiBub3cuZ2V0VGltZSgpKSB7XG4gICAgICAgIHJldHVybiB7IGlzRGVsb2FkOiB0cnVlLCBzb3VyY2U6ICdhZGFwdGl2ZScsIHBoYXNlOiAnZGVsb2FkJywgdW50aWw6IHJvdXRpbmUuYWRhcHRpdmVEZWxvYWRVbnRpbCB9O1xuICAgIH1cbiAgICByZXR1cm4geyBpc0RlbG9hZDogZmFsc2UsIHNvdXJjZTogbnVsbCwgcGhhc2U6IG51bGwgfTtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPW1lc29jeWNsZXMuanMubWFwIiwiY29uc3QgU1RPUFdPUkRTID0gbmV3IFNldChbJ2RlJywgJ2RlbCcsICdsYScsICdlbCcsICdsb3MnLCAnbGFzJywgJ2VuJywgJ28nLCAndScsICd5JywgJ2EnLCAnY29uJywgJ2FsJywgJ3BhcmEnLCAndW5hJywgJ3VuJ10pO1xuLy8gR3J1cG9zIG11c2N1bGFyZXM6IGN1YW5kbyBhcGFyZWNlbiBFTlRSRSBQQVLDiU5URVNJUyBzb24gdW5hIGFjbGFyYWNpw7NuXG4vLyByZWR1bmRhbnRlIChcImN1cmwgbWFydGlsbG8gKGLDrWNlcHMpXCIpIHkgZGViZW4gaWdub3JhcnNlLiBGdWVyYSBkZSBwYXLDqW50ZXNpc1xuLy8gc8OtIHB1ZWRlbiBzZXIgcGFydGUgZGVsIG5vbWJyZSAoXCJjdXJsIGZlbW9yYWxcIiksIGFzw60gcXVlIE5PIHNlIHRvY2FuIGFow60uXG5jb25zdCBNVVNDTEVfV09SRFMgPSBuZXcgU2V0KFtcbiAgICAnYmljZXBzJywgJ3RyaWNlcHMnLCAncGVjaG8nLCAncGVjdG9yYWwnLCAncGVjdG9yYWxlcycsICdlc3BhbGRhJywgJ2RvcnNhbCcsICdkb3JzYWxlcycsXG4gICAgJ2hvbWJybycsICdob21icm9zJywgJ2RlbHRvaWRlcycsICdwaWVybmEnLCAncGllcm5hcycsICdjdWFkcmljZXBzJywgJ2N1YWRyaWNlcCcsXG4gICAgJ2ZlbW9yYWwnLCAnZmVtb3JhbGVzJywgJ2dsdXRlbycsICdnbHV0ZW9zJywgJ2dlbWVsbycsICdnZW1lbG9zJywgJ3BhbnRvcnJpbGxhJywgJ3BhbnRvcnJpbGxhcycsXG4gICAgJ2NvcmUnLCAnYWJkb21lbicsICdhYmRvbWluYWxlcycsICdhYnMnLCAndHJhcGVjaW8nLCAndHJhcGVjaW9zJywgJ2FudGVicmF6bycsICdhbnRlYnJhem9zJyxcbiAgICAnYWR1Y3RvcicsICdhZHVjdG9yZXMnLCAnYWJkdWN0b3InLCAnYWJkdWN0b3JlcycsXG5dKTtcbi8vIFF1aXRhIGxvcyBwYXLDqW50ZXNpcyBjdXlvIGNvbnRlbmlkbyBlcyBzb2xvIHVuIGdydXBvIG11c2N1bGFyIChhY2xhcmFjacOzbikuXG4vLyBFbCByZXN0byBkZSBwYXLDqW50ZXNpcyAoZXF1aXBhbWllbnRvLCB2YXJpYW50ZSkgc2UgY29uc2VydmEgc2luIGxvcyBzw61tYm9sb3MuXG5mdW5jdGlvbiBzdHJpcE11c2NsZVBhcmVudGhldGljYWxzKHMpIHtcbiAgICByZXR1cm4gcy5yZXBsYWNlKC9cXCgoW14pXSopXFwpL2csIChfLCBpbm5lcikgPT4ge1xuICAgICAgICBjb25zdCB3b3JkcyA9IGlubmVyLnRvTG93ZXJDYXNlKCkubm9ybWFsaXplKCdORkQnKS5yZXBsYWNlKC9bzIAtza9dL2csICcnKVxuICAgICAgICAgICAgLnNwbGl0KC9bXFxzLC9dKy8pLmZpbHRlcihCb29sZWFuKTtcbiAgICAgICAgY29uc3QgYWxsTXVzY2xlID0gd29yZHMubGVuZ3RoID4gMCAmJiB3b3Jkcy5ldmVyeSh3ID0+IE1VU0NMRV9XT1JEUy5oYXModykpO1xuICAgICAgICByZXR1cm4gYWxsTXVzY2xlID8gJyAnIDogYCAke2lubmVyfSBgO1xuICAgIH0pO1xufVxuLy8gU2luw7NuaW1vcyAvIGFicmV2aWF0dXJhcyAvIHBsdXJhbGVzIOKGkiBmb3JtYSBjYW7Ds25pY2EuIENvbnNlcnZhZG9yIGEgcHJvcMOzc2l0by5cbmNvbnN0IFNZTk9OWU1TID0ge1xuICAgIGVsZXY6ICdlbGV2YWNpb24nLCBlbGV2YWNpb25lczogJ2VsZXZhY2lvbicsIGVsZXZhY2lvbjogJ2VsZXZhY2lvbicsXG4gICAgbGF0ZXJhbDogJ2xhdGVyYWwnLCBsYXRlcmFsZXM6ICdsYXRlcmFsJywgbGF0OiAnbGF0ZXJhbCcsXG4gICAgZXh0OiAnZXh0ZW5zaW9uJywgZXh0ZW5zaW9uOiAnZXh0ZW5zaW9uJywgZXh0ZW5zaW9uZXM6ICdleHRlbnNpb24nLFxuICAgIGZsZXg6ICdmbGV4aW9uJywgZmxleGlvbjogJ2ZsZXhpb24nLCBmbGV4aW9uZXM6ICdmbGV4aW9uJyxcbiAgICBjdXJsczogJ2N1cmwnLCBjdXJsOiAnY3VybCcsXG4gICAgY3J1Y2U6ICdjcnVjZScsIGNydWNlczogJ2NydWNlJyxcbiAgICBtYXE6ICdtYXF1aW5hJywgbWFxdWluYTogJ21hcXVpbmEnLFxuICAgIG1hbmN1ZXJuYTogJ21hbmN1ZXJuYScsIG1hbmN1ZXJuYXM6ICdtYW5jdWVybmEnLFxuICAgIHBvc3Q6ICdwb3N0ZXJpb3InLCBwb3N0ZXJpb3I6ICdwb3N0ZXJpb3InLFxuICAgIGFudDogJ2FudGVyaW9yJywgYW50ZXJpb3I6ICdhbnRlcmlvcicsXG4gICAgdW5pbGF0OiAndW5pbGF0ZXJhbCcsIHVuaWxhdGVyYWw6ICd1bmlsYXRlcmFsJyxcbiAgICBiaWxhdDogJ2JpbGF0ZXJhbCcsIGJpbGF0ZXJhbDogJ2JpbGF0ZXJhbCcsXG4gICAgcGllcm5hOiAncGllcm5hJywgcGllcm5hczogJ3BpZXJuYScsXG4gICAgaW52ZXJzbzogJ2ludmVyc28nLCBpbnZlcnNvczogJ2ludmVyc28nLFxuICAgIHNlbnRhZG86ICdzZW50YWRvJywgc2VudGFkYTogJ3NlbnRhZG8nLFxufTtcbi8vIE5vcm1hbGl6YWNpw7NuIGxpZ2VyYSBwYXJhIG1vc3RyYXIvY29tcGFyYXIgZGUgZm9ybWEgYsOhc2ljYTpcbi8vIG1pbsO6c2N1bGFzLCBzaW4gdGlsZGVzLCBzaW4gcHJlZmlqbyBkZSBvcmRlbiAoXCJBMS5cIiwgXCIxKVwiKSwgcHVudHVhY2nDs24g4oaSIGVzcGFjaW8uXG5leHBvcnQgZnVuY3Rpb24gbm9ybWFsaXplRXhlcmNpc2VOYW1lKG5hbWUpIHtcbiAgICByZXR1cm4gc3RyaXBNdXNjbGVQYXJlbnRoZXRpY2FscyhuYW1lIHx8ICcnKVxuICAgICAgICAudG9Mb3dlckNhc2UoKVxuICAgICAgICAubm9ybWFsaXplKCdORkQnKS5yZXBsYWNlKC9bzIAtza9dL2csICcnKSAvLyBxdWl0YSB0aWxkZXNcbiAgICAgICAgLnJlcGxhY2UoL15bYS16XT9cXGQrWy4pOlxcLVxcc10rL2ksICcnKSAvLyBwcmVmaWpvIGRlIG9yZGVuOiBcImExLlwiLCBcIjEpXCIsIFwiMyAtIFwiXG4gICAgICAgIC5yZXBsYWNlKC9bKCknXCLCtGAuLDsvXS9nLCAnICcpIC8vIHB1bnR1YWNpw7NuIOKGkiBlc3BhY2lvXG4gICAgICAgIC5yZXBsYWNlKC9cXHMrL2csICcgJylcbiAgICAgICAgLnRyaW0oKTtcbn1cbi8vIENsYXZlIGNhbsOzbmljYSByb2J1c3RhIHBhcmEgQUdSVVBBUiB2YXJpYW50ZXMgZGVsIG1pc21vIGVqZXJjaWNpby5cbi8vIFF1aXRhIHJlbGxlbm8geSB1bmlmaWNhIHNpbsOzbmltb3MvcGx1cmFsZXMuIE5vIHJlb3JkZW5hIHRva2VucyBwYXJhIG5vXG4vLyBmdXNpb25hciBtb3ZpbWllbnRvcyBkaXN0aW50b3MgcG9yIGFjY2lkZW50ZS5cbmV4cG9ydCBmdW5jdGlvbiBjYW5vbmljYWxFeGVyY2lzZUtleShuYW1lKSB7XG4gICAgY29uc3QgdG9rZW5zID0gbm9ybWFsaXplRXhlcmNpc2VOYW1lKG5hbWUpXG4gICAgICAgIC5zcGxpdCgnICcpXG4gICAgICAgIC5maWx0ZXIodCA9PiB0ICYmICFTVE9QV09SRFMuaGFzKHQpKVxuICAgICAgICAubWFwKHQgPT4gU1lOT05ZTVNbdF0gfHwgdCk7XG4gICAgcmV0dXJuIHRva2Vucy5qb2luKCcgJyk7XG59XG4vLyDCv1NvbiBlbCBtaXNtbyBlamVyY2ljaW8gKHBvciBub21icmUpP1xuZXhwb3J0IGZ1bmN0aW9uIGlzU2FtZUV4ZXJjaXNlKGEsIGIpIHtcbiAgICByZXR1cm4gY2Fub25pY2FsRXhlcmNpc2VLZXkoYSkgPT09IGNhbm9uaWNhbEV4ZXJjaXNlS2V5KGIpO1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9ZXhlcmNpc2VJZGVudGl0eS5qcy5tYXAiLCJpbXBvcnQgeyBjYW5vbmljYWxFeGVyY2lzZUtleSB9IGZyb20gJy4vZXhlcmNpc2VJZGVudGl0eS5qcyc7XG5pbXBvcnQgeyBjYXBwZWRFcGxleTFSTSBhcyBlcGxleTFSTSB9IGZyb20gJy4vcGVyZm9ybWFuY2UuanMnO1xuaW1wb3J0IHsgcGVyc29uYWxSZWNvcmRFcGxleTFSTSB9IGZyb20gJy4vcGVyc29uYWxSZWNvcmRzLmpzJztcbmltcG9ydCB7IGVmZmVjdGl2ZVdvcmtvdXRTZXQgfSBmcm9tICcuL3NtYXJ0TG9hZGluZy5qcyc7XG5pbXBvcnQgeyB0cmFpbmluZ0NpdmlsRGF0ZSB9IGZyb20gJy4vY2FsZW5kYXIuanMnO1xuZnVuY3Rpb24gZWZmZWN0aXZlU2V0KHNldCkge1xuICAgIGNvbnN0IHcgPSBwYXJzZUZsb2F0KGAke3NldC53ZWlnaHR9YCk7XG4gICAgY29uc3QgciA9IHBhcnNlSW50KGAke3NldC5yZXBzfWApO1xuICAgIGlmICghdyB8fCAhcilcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgaGFzUmlnaHQgPSBzZXQud2VpZ2h0UmlnaHQgIT0gbnVsbCB8fCBzZXQucmVwc1JpZ2h0ICE9IG51bGw7XG4gICAgY29uc3Qgd2VpZ2h0ID0gaGFzUmlnaHQgPyBNYXRoLm1pbih3LCBwYXJzZUZsb2F0KGAke3NldC53ZWlnaHRSaWdodCA/PyB3fWApKSA6IHc7XG4gICAgY29uc3QgcmVwcyA9IGhhc1JpZ2h0ID8gTWF0aC5taW4ociwgcGFyc2VJbnQoYCR7c2V0LnJlcHNSaWdodCA/PyByfWApKSA6IHI7XG4gICAgcmV0dXJuIHsgd2VpZ2h0LCByZXBzIH07XG59XG4vLyBBZ3J1cGEgZWwgaGlzdG9yaWFsIGRlIHdvcmtvdXRzIHBvciBlamVyY2ljaW8gQ0FOw5NOSUNPIChjb25zb2xpZGFuZG8gdmFyaWFudGVzXG4vLyBkZSBub21icmUpLiBEZXZ1ZWx2ZSB1biBNYXA6IGNsYXZlIGNhbsOzbmljYSAtPiB7IG5hbWVzLCBtdXNjbGVHcm91cCwgc2Vzc2lvbnMgfVxuLy8gZG9uZGUgc2Vzc2lvbnMgPSBbeyBkYXRlLCBiZXN0MVJNLCB3ZWlnaHQsIHJlcHMgfV0gb3JkZW5hZGFzIHBvciBmZWNoYSAoYXNjKS5cbi8vIFVuYSBcInNlc2nDs25cIiBlcyB1biBkw61hIGxvY2FsIGRpc3RpbnRvIChubyBzZSBwYXJ0ZSB1bmEgc2VzacOzbiBub2N0dXJuYSBlbiBkb3MpLlxuZXhwb3J0IGZ1bmN0aW9uIGdyb3VwVHJhaW5pbmdIaXN0b3J5KGhpc3RvcnksIGRheUtleSkge1xuICAgIGNvbnN0IHBlbmRpbmcgPSBuZXcgTWFwKCk7XG4gICAgKGhpc3RvcnkgfHwgW10pLmZvckVhY2god29ya291dCA9PiB7XG4gICAgICAgIGNvbnN0IHJhd05hbWUgPSB3b3Jrb3V0LmV4ZXJjaXNlPy5uYW1lO1xuICAgICAgICBpZiAoIXJhd05hbWUpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGNvbnN0IGtleSA9IGNhbm9uaWNhbEV4ZXJjaXNlS2V5KHJhd05hbWUpO1xuICAgICAgICBpZiAoIWtleSlcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgbGV0IGcgPSBwZW5kaW5nLmdldChrZXkpO1xuICAgICAgICBpZiAoIWcpIHtcbiAgICAgICAgICAgIGcgPSB7IG5hbWVzOiBuZXcgU2V0KCksIG11c2NsZUdyb3VwOiBudWxsLCBieURhdGU6IHt9IH07XG4gICAgICAgICAgICBwZW5kaW5nLnNldChrZXksIGcpO1xuICAgICAgICB9XG4gICAgICAgIGcubmFtZXMuYWRkKHJhd05hbWUpO1xuICAgICAgICBpZiAoIWcubXVzY2xlR3JvdXAgJiYgd29ya291dC5leGVyY2lzZT8ubXVzY2xlR3JvdXApXG4gICAgICAgICAgICBnLm11c2NsZUdyb3VwID0gd29ya291dC5leGVyY2lzZS5tdXNjbGVHcm91cDtcbiAgICAgICAgY29uc3QgZGF0ZUtleSA9IGRheUtleSh3b3Jrb3V0LmRhdGUpO1xuICAgICAgICAod29ya291dC5zZXRzIHx8IFtdKS5mb3JFYWNoKHNldCA9PiB7XG4gICAgICAgICAgICBjb25zdCBlZmYgPSBlZmZlY3RpdmVTZXQoc2V0KTtcbiAgICAgICAgICAgIGlmICghZWZmKVxuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIChnLmJ5RGF0ZVtkYXRlS2V5XSB8fCAoZy5ieURhdGVbZGF0ZUtleV0gPSBbXSkpLnB1c2goZWZmKTtcbiAgICAgICAgfSk7XG4gICAgfSk7XG4gICAgY29uc3QgZ3JvdXBzID0gbmV3IE1hcCgpO1xuICAgIGZvciAoY29uc3QgW2tleSwgZ10gb2YgcGVuZGluZykge1xuICAgICAgICBjb25zdCBzZXNzaW9ucyA9IE9iamVjdC5rZXlzKGcuYnlEYXRlKS5zb3J0KCkubWFwKGRhdGVLZXkgPT4ge1xuICAgICAgICAgICAgY29uc3Qgc2V0cyA9IGcuYnlEYXRlW2RhdGVLZXldO1xuICAgICAgICAgICAgbGV0IGJlc3QgPSB7IHdlaWdodDogMCwgcmVwczogMCwgcm06IDAgfTtcbiAgICAgICAgICAgIGZvciAoY29uc3QgcyBvZiBzZXRzKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qgcm0gPSBlcGxleTFSTShzLndlaWdodCwgcy5yZXBzKTtcbiAgICAgICAgICAgICAgICBpZiAocm0gPiBiZXN0LnJtKVxuICAgICAgICAgICAgICAgICAgICBiZXN0ID0geyB3ZWlnaHQ6IHMud2VpZ2h0LCByZXBzOiBzLnJlcHMsIHJtIH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4geyBkYXRlOiBkYXRlS2V5LCBiZXN0MVJNOiBiZXN0LnJtLCB3ZWlnaHQ6IGJlc3Qud2VpZ2h0LCByZXBzOiBiZXN0LnJlcHMsIHNldHMgfTtcbiAgICAgICAgfSk7XG4gICAgICAgIGdyb3Vwcy5zZXQoa2V5LCB7IG5hbWVzOiBnLm5hbWVzLCBtdXNjbGVHcm91cDogZy5tdXNjbGVHcm91cCwgc2Vzc2lvbnMgfSk7XG4gICAgfVxuICAgIHJldHVybiBncm91cHM7XG59XG4vLyAxUk0gXCJhY3R1YWxcIiByb2J1c3RvOiBlbCBtZWpvciBkZSBsYXMgw7psdGltYXMgTiBzZXNpb25lcyAoZXZpdGEgcXVlIHVuIG1hbCBkw61hXG4vLyBodW5kYSBlbCBwdW50byBkZSBwYXJ0aWRhIG8gcXVlIHVuIHBpY28gYW50aWd1byBsbyBpbmZsZSkuIMOac2FsbyBwYXJhIHRlbmRlbmNpYXNcbi8vIGdlbmVyYWxlcyAocC4gZWouIGxhIHBlbmRpZW50ZSBkZSBwcm9ncmVzbyk7IHBhcmEganV6Z2FyIHNpIHNlIENVTVBMScOTIHVuYSBtZXRhXG4vLyBjb25jcmV0YSB1c2EgYmVzdE9uZVJlcE1heEZvclRhcmdldCwgcXVlIGVzIG3DoXMgY29uc2VydmFkb3IuXG5leHBvcnQgZnVuY3Rpb24gYmVzdDFSTVJlY2VudChzZXNzaW9ucywgbiA9IDMpIHtcbiAgICBpZiAoIXNlc3Npb25zIHx8ICFzZXNzaW9ucy5sZW5ndGgpXG4gICAgICAgIHJldHVybiAwO1xuICAgIGNvbnN0IHJlY2VudCA9IHNlc3Npb25zLnNsaWNlKC1uKTtcbiAgICByZXR1cm4gTWF0aC5tYXgoMCwgLi4ucmVjZW50Lm1hcChzID0+IHMuYmVzdDFSTSB8fCAwKSk7XG59XG4vLyAxUk0gXCJjZXJjYW5vIGEgbGEgbWV0YVwiOiBlbCBtZWpvciBFcGxleSBlbnRyZSBzZXJpZXMgY29uIHJlcHMgPD0gdGFyZ2V0UmVwcyArIDEsXG4vLyBkZSBsYXMgw7psdGltYXMgTiBzZXNpb25lcyBxdWUgU8ONIHRlbmdhbiB1bmEgc2VyaWUgYXPDrSBkZSBjZXJjYW5hIGFsIG9iamV0aXZvLlxuLy9cbi8vIFBvciBxdcOpOiBlbCBFcGxleSBkZSB1bmEgc2VyaWUgc3VibcOheGltYSBkZSBtdWNoYXMgcmVwcyAocC4gZWouIDEwMGtnIHg3KSBwdWVkZVxuLy8gc3VwZXJhciBlbiB0ZW9yw61hIGVsIGRlIHVuIGludGVudG8gcmVhbCBjZXJjYW5vIGFsIG3DoXhpbW8gKHAuIGVqLiAxMTVrZyB4MSByZWFsLFxuLy8gYSBSUEUgMTApIHNvbG8gcG9ycXVlIGxhIGbDs3JtdWxhIGV4dHJhcG9sYSBtdWNobyBtw6FzIGxlam9zLiBTaSBlc2Egc2VyaWUgZGUgN1xuLy8gcmVwcyBvY3VycmnDsyBlbCBtaXNtbyBkw61hIHF1ZSB1biBpbnRlbnRvIHJlYWwgZGUgMSByZXAsIHRvbWFyIFwiZWwgbWVqb3IgRXBsZXlcbi8vIGRlbCBkw61hXCIgc2UgcXVlZGEgY29uIGxhIGV4dHJhcG9sYWNpw7NuIGVuIHZleiBkZWwgZGF0byByZWFsLiBMaW1pdGFyIGxhcyBzZXJpZXNcbi8vIGVsZWdpYmxlcyBhIGxhcyBjZXJjYW5hcyBlbiByZXBzIGFsIG9iamV0aXZvIGV2aXRhIGVzZSBmYWxzbyBwb3NpdGl2byB5IGhhY2UgcXVlXG4vLyBcImN1bXBsaWRvXCIgc29sbyBkZXBlbmRhIGRlIGVzZnVlcnpvcyBnZW51aW5hbWVudGUgY2VyY2Fub3MgYSBlc2EgZXhpZ2VuY2lhLlxuLy8gU2VzaW9uZXMgc2luIG5pbmd1bmEgc2VyaWUgZWxlZ2libGUgZXNlIGTDrWEgbm8gY3VlbnRhbiBjb21vIGV2aWRlbmNpYSAobmkgYVxuLy8gZmF2b3IgbmkgZW4gY29udHJhKSBwYXJhIGVzdGEgbWV0YS5cbmV4cG9ydCBmdW5jdGlvbiBiZXN0T25lUmVwTWF4Rm9yVGFyZ2V0KHNlc3Npb25zLCB0YXJnZXRSZXBzLCBuID0gMykge1xuICAgIGlmICghc2Vzc2lvbnMgfHwgIXNlc3Npb25zLmxlbmd0aClcbiAgICAgICAgcmV0dXJuIDA7XG4gICAgY29uc3QgbWF4RWxpZ2libGVSZXBzID0gKE51bWJlcih0YXJnZXRSZXBzKSB8fCAxKSArIDE7XG4gICAgY29uc3QgZWxpZ2libGUgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHMgb2Ygc2Vzc2lvbnMpIHtcbiAgICAgICAgY29uc3QgZGF5U2V0cyA9IChzLnNldHMgJiYgcy5zZXRzLmxlbmd0aCkgPyBzLnNldHMgOiBbeyB3ZWlnaHQ6IHMud2VpZ2h0LCByZXBzOiBzLnJlcHMgfV07XG4gICAgICAgIGNvbnN0IGJlc3RFbGlnaWJsZVJNID0gTWF0aC5tYXgoMCwgLi4uZGF5U2V0cy5maWx0ZXIoeCA9PiBOdW1iZXIoeC5yZXBzKSA8PSBtYXhFbGlnaWJsZVJlcHMpLm1hcCh4ID0+IGVwbGV5MVJNKHgud2VpZ2h0LCB4LnJlcHMpKSk7XG4gICAgICAgIGlmIChiZXN0RWxpZ2libGVSTSA+IDApXG4gICAgICAgICAgICBlbGlnaWJsZS5wdXNoKGJlc3RFbGlnaWJsZVJNKTtcbiAgICB9XG4gICAgY29uc3QgcmVjZW50ID0gZWxpZ2libGUuc2xpY2UoLW4pO1xuICAgIHJldHVybiByZWNlbnQubGVuZ3RoID8gTWF0aC5tYXgoLi4ucmVjZW50KSA6IDA7XG59XG4vLyBQbGF0ZWF1OiBsYSBtZWpvciBtYXJjYSBkZSBsYSBtaXRhZCByZWNpZW50ZSBkZSBsYSB2ZW50YW5hIG5vIFNVUEVSQSBhIGxhIGRlIGxhXG4vLyBtaXRhZCBhbnRpZ3VhICh1biBlbXBhdGUgY3VlbnRhIGNvbW8gZXN0YW5jYW1pZW50bywgbm8gY29tbyBwcm9ncmVzbykuIFZlbnRhbmEgPVxuLy8gw7psdGltYXMgbWluKHdpbmRvd1NpemUsIGNvdW50KSBzZXNpb25lczsgc3BsaXQgZmxvb3IvY2VpbCAoNi0+MyszLCA1LT4yKzMsIDQtPjIrMikuXG4vLyBSZXF1aWVyZSA+PW1pblNlc3Npb25zIHNlc2lvbmVzIHRvdGFsZXMgcGFyYSB0ZW5lciBzZcOxYWwgKHNpIG5vLCBpc1BsYXRlYXVlZD1mYWxzZSkuXG5leHBvcnQgZnVuY3Rpb24gZGV0ZWN0UGxhdGVhdShzZXNzaW9ucywgeyBtaW5TZXNzaW9ucyA9IDQsIHdpbmRvd1NpemUgPSA2IH0gPSB7fSkge1xuICAgIGlmICghc2Vzc2lvbnMgfHwgc2Vzc2lvbnMubGVuZ3RoIDwgbWluU2Vzc2lvbnMpIHtcbiAgICAgICAgcmV0dXJuIHsgaXNQbGF0ZWF1ZWQ6IGZhbHNlLCBzZXNzaW9uc0NvbnNpZGVyZWQ6IHNlc3Npb25zPy5sZW5ndGggfHwgMCwgb2xkZXJCZXN0MVJNOiAwLCByZWNlbnRCZXN0MVJNOiAwIH07XG4gICAgfVxuICAgIGNvbnN0IHNhbXBsZVdpbmRvdyA9IHNlc3Npb25zLnNsaWNlKC1NYXRoLm1pbih3aW5kb3dTaXplLCBzZXNzaW9ucy5sZW5ndGgpKTtcbiAgICBjb25zdCBzcGxpdEF0ID0gTWF0aC5mbG9vcihzYW1wbGVXaW5kb3cubGVuZ3RoIC8gMik7XG4gICAgY29uc3Qgb2xkZXJIYWxmID0gc2FtcGxlV2luZG93LnNsaWNlKDAsIHNwbGl0QXQpO1xuICAgIGNvbnN0IHJlY2VudEhhbGYgPSBzYW1wbGVXaW5kb3cuc2xpY2Uoc3BsaXRBdCk7XG4gICAgY29uc3Qgb2xkZXJCZXN0MVJNID0gTWF0aC5tYXgoMCwgLi4ub2xkZXJIYWxmLm1hcChzID0+IHMuYmVzdDFSTSB8fCAwKSk7XG4gICAgY29uc3QgcmVjZW50QmVzdDFSTSA9IE1hdGgubWF4KDAsIC4uLnJlY2VudEhhbGYubWFwKHMgPT4gcy5iZXN0MVJNIHx8IDApKTtcbiAgICByZXR1cm4ge1xuICAgICAgICBpc1BsYXRlYXVlZDogcmVjZW50QmVzdDFSTSA8PSBvbGRlckJlc3QxUk0sXG4gICAgICAgIHNlc3Npb25zQ29uc2lkZXJlZDogc2FtcGxlV2luZG93Lmxlbmd0aCxcbiAgICAgICAgb2xkZXJCZXN0MVJNLFxuICAgICAgICByZWNlbnRCZXN0MVJNXG4gICAgfTtcbn1cbi8qKiBDYWxsZXIgY2hvb3NlcyBJRC9uYW1lIGdyb3VwaW5nIGFuZCBTUUwgc2FtcGxlV2luZG93LiBFbXB0eSBjaXZpbCBkYXlzIGFuZFxuICogaW5jb21wbGV0ZSBzZXRzIGNvdW50IGJ5IGNvbXBhdGliaWxpdHk7IHRoaXMgaXMgbm90IGEgZmF0aWd1ZSBkaWFnbm9zaXMuICovXG5leHBvcnQgZnVuY3Rpb24gZGV0ZWN0UGxhdGVhdUZvckV4ZXJjaXNlKHdvcmtvdXRMb2dzKSB7XG4gICAgY29uc3QgYnlEYXkgPSBuZXcgTWFwKCk7XG4gICAgZm9yIChjb25zdCBsb2cgb2Ygd29ya291dExvZ3MpIHtcbiAgICAgICAgY29uc3QgZGF5S2V5ID0gdHJhaW5pbmdDaXZpbERhdGUobG9nLmRhdGUpO1xuICAgICAgICBsZXQgYmVzdCA9IGJ5RGF5LmdldChkYXlLZXkpIHx8IDA7XG4gICAgICAgIGZvciAoY29uc3Qgc2V0IG9mIGxvZy5zZXRzKSB7XG4gICAgICAgICAgICBjb25zdCBlZmYgPSBlZmZlY3RpdmVXb3Jrb3V0U2V0KHNldCk7XG4gICAgICAgICAgICBpZiAoZWZmLndlaWdodCA8PSAwIHx8IGVmZi5yZXBzIDw9IDApXG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICBjb25zdCBybSA9IHBlcnNvbmFsUmVjb3JkRXBsZXkxUk0oZWZmLndlaWdodCwgZWZmLnJlcHMpO1xuICAgICAgICAgICAgaWYgKHJtID4gYmVzdClcbiAgICAgICAgICAgICAgICBiZXN0ID0gcm07XG4gICAgICAgIH1cbiAgICAgICAgYnlEYXkuc2V0KGRheUtleSwgYmVzdCk7XG4gICAgfVxuICAgIGNvbnN0IHNlc3Npb25zID0gWy4uLmJ5RGF5LmtleXMoKV0uc29ydCgpLm1hcChkYXkgPT4gKHsgYmVzdDFSTTogYnlEYXkuZ2V0KGRheSkgfHwgMCB9KSk7XG4gICAgcmV0dXJuIGRldGVjdFBsYXRlYXUoc2Vzc2lvbnMpLmlzUGxhdGVhdWVkO1xufVxuZXhwb3J0IGZ1bmN0aW9uIGxpbmVhclJlZ3Jlc3Npb24oZGF0YVBvaW50cykge1xuICAgIGlmICghZGF0YVBvaW50cyB8fCBkYXRhUG9pbnRzLmxlbmd0aCA8IDIpXG4gICAgICAgIHJldHVybiB7IHNsb3BlOiAwLCByMjogMCB9O1xuICAgIGNvbnN0IG4gPSBkYXRhUG9pbnRzLmxlbmd0aDtcbiAgICBjb25zdCBzdW1YID0gZGF0YVBvaW50cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgcC54LCAwKTtcbiAgICBjb25zdCBzdW1ZID0gZGF0YVBvaW50cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgcC55LCAwKTtcbiAgICBjb25zdCBzdW1YWSA9IGRhdGFQb2ludHMucmVkdWNlKChzdW0sIHApID0+IHN1bSArIHAueCAqIHAueSwgMCk7XG4gICAgY29uc3Qgc3VtWDIgPSBkYXRhUG9pbnRzLnJlZHVjZSgoc3VtLCBwKSA9PiBzdW0gKyBwLnggKiBwLngsIDApO1xuICAgIGNvbnN0IGRlbm9taW5hdG9yID0gbiAqIHN1bVgyIC0gc3VtWCAqIHN1bVg7XG4gICAgaWYgKGRlbm9taW5hdG9yID09PSAwKVxuICAgICAgICByZXR1cm4geyBzbG9wZTogMCwgcjI6IDAgfTtcbiAgICBjb25zdCBzbG9wZSA9IChuICogc3VtWFkgLSBzdW1YICogc3VtWSkgLyBkZW5vbWluYXRvcjtcbiAgICBjb25zdCBpbnRlcmNlcHQgPSAoc3VtWSAtIHNsb3BlICogc3VtWCkgLyBuO1xuICAgIGNvbnN0IHlNZWFuID0gc3VtWSAvIG47XG4gICAgY29uc3Qgc3NUb3RhbCA9IGRhdGFQb2ludHMucmVkdWNlKChzdW0sIHApID0+IHN1bSArIE1hdGgucG93KHAueSAtIHlNZWFuLCAyKSwgMCk7XG4gICAgY29uc3Qgc3NSZXNpZHVhbCA9IGRhdGFQb2ludHMucmVkdWNlKChzdW0sIHApID0+IHN1bSArIE1hdGgucG93KHAueSAtIChzbG9wZSAqIHAueCArIGludGVyY2VwdCksIDIpLCAwKTtcbiAgICBjb25zdCByMiA9IHNzVG90YWwgPiAwID8gMSAtIChzc1Jlc2lkdWFsIC8gc3NUb3RhbCkgOiAwO1xuICAgIHJldHVybiB7IHNsb3BlLCByMiB9O1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9cHJvZ3Jlc3MuanMubWFwIl0sIm5hbWVzIjpbImNhbmRpZGF0ZXMiLCJ0YXJnZXRSIiwiZGVsdGEiLCJidW1wIiwiZXBsZXkxUk0iXSwibWFwcGluZ3MiOiI7O0FBQU8sU0FBUyxlQUFlLEtBQUs7QUFDaEMsU0FBTyxFQUFFLE1BQU0sY0FBYyxPQUFPLEtBQUssSUFBSSxNQUFLO0FBQ3REO0FBQ08sU0FBUyxlQUFlLEtBQUs7QUFDaEMsU0FBTyxFQUFFLE1BQU0sZ0JBQWdCLE9BQU8sS0FBSyxJQUFJLE1BQUs7QUFDeEQ7QUFHTyxTQUFTLG1CQUFtQixLQUFLO0FBQ3BDLFNBQU8sT0FBTyxPQUFPLE9BQU8sZUFBZSxFQUFvQixPQUFPLElBQUcsQ0FBRSxFQUFFO0FBQ2pGO0FBQ08sU0FBUyxtQkFBbUIsS0FBSztBQUNwQyxTQUFPLE9BQU8sT0FBTyxPQUFPLGVBQWUsRUFBc0IsT0FBTyxJQUFHLENBQUUsRUFBRTtBQUNuRjtBQUdBLFNBQVMsY0FBYyxPQUFPO0FBQzFCLE1BQUksT0FBTyxVQUFVO0FBQ2pCLFVBQU0sSUFBSSxVQUFVLDJDQUEyQztBQUNuRSxTQUFPLFdBQVcsT0FBTyxLQUFLLENBQUM7QUFDbkM7QUFFTyxTQUFTLHlCQUF5QixRQUFRO0FBQzdDLFNBQU8sVUFBVSxRQUFRLE9BQU8sU0FBUyxjQUFjLE1BQU0sQ0FBQyxJQUFJLEtBQUssY0FBYyxNQUFNLElBQUk7QUFDbkc7QUFHTyxTQUFTLDBCQUEwQixNQUFNO0FBQzVDLFFBQU0sVUFBVSxFQUFFLE9BQU8sV0FBVyxPQUFPLDJDQUEwQztBQUNyRixRQUFNLFNBQVMsS0FBSyxPQUFPLFFBQVEsT0FBTyxLQUFLLEdBQUcsRUFBRSxLQUFJLE1BQU87QUFDL0QsUUFBTSxTQUFTLEtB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
