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
const COMMERCIAL_CABLE_UNIT_KG = 0.45359237;
const STEP_SMALL_CABLE_KG = 2.3;
const STEP_MED_CABLE_KG = 4.5;
const STEP_LARGE_CABLE_KG = 6.8;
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
function isDecimalCableStep(step) {
  return Math.abs(step - STEP_SMALL_CABLE_KG) <= 0.08 || Math.abs(step - 2.27) <= 0.05 || Math.abs(step - STEP_MED_CABLE_KG) <= 0.08 || Math.abs(step - 4.54) <= 0.05 || Math.abs(step - STEP_LARGE_CABLE_KG) <= 0.08;
}
function looksLikeDecimalCablePlate(weight) {
  if (!Number.isFinite(weight) || weight <= 0)
    return false;
  const units = weight / COMMERCIAL_CABLE_UNIT_KG;
  const nearest5 = Math.round(units / 5) * 5;
  if (nearest5 <= 0)
    return false;
  const expectedKg = nearest5 * COMMERCIAL_CABLE_UNIT_KG;
  const frac = Math.abs(weight - Math.round(weight));
  const isNotIntegerOrHalf = frac > 0.05 && Math.abs(frac - 0.5) > 0.05;
  return isNotIntegerOrHalf && Math.abs(weight - expectedKg) <= 0.22;
}
function snapDecimalCablePlate(targetKg) {
  const units = targetKg / COMMERCIAL_CABLE_UNIT_KG;
  const nearest5 = Math.max(5, Math.round(units / 5) * 5);
  return round1(nearest5 * COMMERCIAL_CABLE_UNIT_KG);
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
function snapToStandardStep(diff, isDecimalCableStack) {
  if (isDecimalCableStack) {
    if (Math.abs(diff - STEP_SMALL_CABLE_KG) <= 0.2)
      return STEP_SMALL_CABLE_KG;
    if (Math.abs(diff - STEP_MED_CABLE_KG) <= 0.25)
      return STEP_MED_CABLE_KG;
    if (Math.abs(diff - STEP_LARGE_CABLE_KG) <= 0.16)
      return STEP_LARGE_CABLE_KG;
  }
  for (const candidate of METRIC_GYM_STEPS) {
    if (Math.abs(diff - candidate) <= 0.15)
      return candidate;
  }
  return null;
}
function analyzeHistoryLoads(sessions) {
  if (!sessions || sessions.length === 0) {
    return { step: null, observedLoads: [], isDecimalCableStack: false };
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
    return { step: null, observedLoads: [], isDecimalCableStack: false };
  }
  const allUnique = [...weightFreq.keys()].sort((a, b) => a - b);
  const maxW = allUnique[allUnique.length - 1];
  const observedLoads = allUnique.filter((w) => w >= maxW * 0.25);
  let decimalPlateHits = 0;
  let totalWeightHits = 0;
  for (const [w, freq] of weightFreq.entries()) {
    totalWeightHits += freq;
    if (looksLikeDecimalCablePlate(w))
      decimalPlateHits += freq;
  }
  const isDecimalCableStack = totalWeightHits >= 2 && decimalPlateHits / totalWeightHits >= 0.45;
  const rawWorking = allUnique.filter((w) => w >= maxW * 0.5);
  const metricBaseWorking = !isDecimalCableStack ? rawWorking.filter((w) => Math.abs(w - Math.round(w)) <= 0.05 || Math.abs(w * 2 % 2 - 1) <= 0.05) : [];
  const workingWeights = metricBaseWorking.length >= 2 && metricBaseWorking.length >= rawWorking.length * 0.5 ? metricBaseWorking : rawWorking;
  if (workingWeights.length < 2) {
    return { step: isDecimalCableStack ? STEP_SMALL_CABLE_KG : null, observedLoads, isDecimalCableStack };
  }
  const scores = /* @__PURE__ */ new Map();
  for (let i = 1; i < workingWeights.length; i++) {
    const wPrev = workingWeights[i - 1];
    const wCurr = workingWeights[i];
    const diff = round2(wCurr - wPrev);
    if (diff < 0.8 || diff > 15)
      continue;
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
    isDecimalCableStack: isDecimalCableStack || bestStep != null && isDecimalCableStep(bestStep)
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
      isDecimalCableStack: isDecimalCableStep(medianStep)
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
      isDecimalCableStack: isDecimalCableStep(inc)
    };
  }
  if (history.step != null) {
    return {
      step: history.step,
      source: "history-inferred",
      availableLoads: [],
      observedLoads: history.observedLoads,
      isDecimalCableStack: history.isDecimalCableStack
    };
  }
  const equip = (config?.equipment || "").toLowerCase();
  const explicitDumbbell = /\b(dumbbell|mancuerna)\b/.test(equip);
  const explicitCable = /\b(cable|polea|pulley)\b/.test(equip);
  const explicitBarbellOrMachine = /\b(barbell|barra|machine|m[aá]quina|smith|hammer|plate)\b/.test(equip);
  const hasExplicitNameCable = /\b(polea|cable|pulley|jal[oó]n|pulldown|pull\s*over|cruces|face\s*pull)\b/i.test(exerciseName);
  const hasDumbbellName = /\b(mancuerna|mancuernas|dumbbell|db)\b/i.test(exerciseName);
  const isCable = explicitCable || !explicitDumbbell && !explicitBarbellOrMachine && (hasExplicitNameCable || !hasDumbbellName && CABLE_OR_PULLEY_RE.test(exerciseName));
  const isDumbbell = explicitDumbbell || !explicitCable && !explicitBarbellOrMachine && (hasDumbbellName || LIGHT_DUMBBELL_OR_ISOLATION_RE.test(exerciseName) && !BARBELL_OR_HEAVY_MACHINE_RE.test(exerciseName) && !isCable);
  const refWeight = currentWeight != null && currentWeight > 0 ? currentWeight : history.observedLoads.length > 0 ? history.observedLoads[history.observedLoads.length - 1] : null;
  const hasHalfKg = refWeight != null && Math.abs(refWeight * 2 % 2 - 1) < 0.05;
  const isDecimalCurrent = refWeight != null && looksLikeDecimalCablePlate(refWeight);
  if (isCable && (isDecimalCurrent || refWeight != null && refWeight <= 35)) {
    return {
      step: isDecimalCurrent ? STEP_SMALL_CABLE_KG : 2.5,
      source: "equipment-default",
      availableLoads: [],
      observedLoads: history.observedLoads,
      isDecimalCableStack: isDecimalCurrent
    };
  }
  if (isDumbbell || refWeight != null && refWeight < 20 && !BARBELL_OR_HEAVY_MACHINE_RE.test(exerciseName)) {
    return {
      step: isDecimalCurrent ? STEP_SMALL_CABLE_KG : hasHalfKg ? 2.5 : 2,
      source: "equipment-default",
      availableLoads: [],
      observedLoads: history.observedLoads,
      isDecimalCableStack: isDecimalCurrent
    };
  }
  return {
    step: 5,
    source: "equipment-default",
    availableLoads: [],
    observedLoads: history.observedLoads,
    isDecimalCableStack: false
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
  if (resolved.isDecimalCableStack || isDecimalCableStep(resolved.step)) {
    return snapDecimalCablePlate(rawNext);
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
  if (resolved.isDecimalCableStack || isDecimalCableStep(resolved.step)) {
    const snapped = snapDecimalCablePlate(rawPrev);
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
  if (resolved.isDecimalCableStack || isDecimalCableStep(resolved.step)) {
    const snapped = snapDecimalCablePlate(rawCandidate);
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
  const positive = session.sets.filter((s) => s && s.completed !== false).map(effectiveWorkoutSet).filter((s) => s.weight > 0 && s.reps > 0);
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
  let latestIdx = -1;
  let latest = null;
  for (let i = 0; i < sessions.length; i++) {
    const candidate = extractWorkingSets(sessions[i], lo);
    if (candidate) {
      latestIdx = i;
      latest = candidate;
      break;
    }
  }
  if (!latest)
    return null;
  let prev = null;
  let prevSession;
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
    currentWeight: latest.weight
  });
  const nowRef = options.now ?? Date.now();
  const gapDays = daysBetween(sessions[latestIdx]?.date, nowRef);
  const prevGapDays = prevSession ? daysBetween(prevSession.date, sessions[latestIdx]?.date) : null;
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
      const rationale = landing < lo ? `Dominaste ${latest.weight} kg × ${latest.bestReps}: sube +${delta2} kg a ${nextWeight} kg y apunta al suelo de ${suggestedReps} reps (aterrizaje estimado ~${Math.max(1, landing)} reps).` : `Dominaste ${latest.weight} kg × ${latest.bestReps}: sube +${delta2} kg a ${nextWeight} kg (aterrizaje estimado ~${suggestedReps} reps).`;
      return make(nextWeight, suggestedReps, rationale, landing);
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
  const sets = parsed.filter((s) => s.rir != null);
  if (!sets.length || sets.length !== parsed.length)
    return null;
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
    const expectedReps = Math.max(lo, last.reps);
    return make(last.weight, expectedReps, `Buen control (RIR 2): mantén ${last.weight} kg × ${expectedReps} reps.`);
  }
  if (phase === "deload") {
    const targetDeloadReps = Math.min(hi, Math.max(lo, last.reps));
    return make(last.weight, targetDeloadReps, `Descarga controlada (RIR ${last.rir}): mantén ${last.weight} kg × ${targetDeloadReps} reps sin forzar.`);
  }
  const pushed = Math.max(lo, Math.min(Math.max(hi, last.reps + 1), last.reps + 1));
  return make(last.weight, pushed, last.reps < hi ? `Serie cómoda (RIR ${last.rir}): mantén ${last.weight} kg y empuja a ${pushed} reps.` : `En el techo (${last.reps} reps) con RIR ${last.rir}: mantén ${last.weight} kg × ${pushed} hoy y sube carga la próxima sesión.`);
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidHJhaW5pbmcuY2pzIiwic291cmNlcyI6WyIuLi8uLi8uLi9wYWNrYWdlcy9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvZWZmb3J0LmpzIiwiLi4vLi4vLi4vcGFja2FnZXMvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL3BlcmZvcm1hbmNlLmpzIiwiLi4vLi4vLi4vcGFja2FnZXMvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL3BlcnNvbmFsUmVjb3Jkcy5qcyIsIi4uLy4uLy4uL3BhY2thZ2VzL3NoYXJlZC9kaXN0L2RvbWFpbi90cmFpbmluZy9zbWFydExvYWRpbmcuanMiLCIuLi8uLi8uLi9wYWNrYWdlcy9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvaHlwZXJ0cm9waHlMb2FkaW5nLmpzIiwiLi4vLi4vLi4vcGFja2FnZXMvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL2NhbGVuZGFyLmpzIiwiLi4vLi4vLi4vcGFja2FnZXMvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL3ZvbHVtZS5qcyIsIi4uLy4uLy4uL3BhY2thZ2VzL3NoYXJlZC9kaXN0L2RvbWFpbi90cmFpbmluZy9tZXNvY3ljbGVzLmpzIiwiLi4vLi4vLi4vcGFja2FnZXMvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL2V4ZXJjaXNlSWRlbnRpdHkuanMiLCIuLi8uLi8uLi9wYWNrYWdlcy9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvcHJvZ3Jlc3MuanMiXSwic291cmNlc0NvbnRlbnQiOlsiZXhwb3J0IGZ1bmN0aW9uIHJpclRvU3RvcmVkUnBlKHJpcikge1xuICAgIHJldHVybiB7IGtpbmQ6ICdzdG9yZWQtcnBlJywgdmFsdWU6IDEwIC0gcmlyLnZhbHVlIH07XG59XG5leHBvcnQgZnVuY3Rpb24gc3RvcmVkUnBlVG9SaXIocnBlKSB7XG4gICAgcmV0dXJuIHsga2luZDogJ2luZmVycmVkLXJpcicsIHZhbHVlOiAxMCAtIHJwZS52YWx1ZSB9O1xufVxuLyoqIE51bGxhYmxlIGZvcm0gYWRhcHRlcnMgcHJlc2VydmUgYWJzZW5jZSBhbmQgdGhlIGV4aXN0aW5nIGFyaXRobWV0aWMgZXhhY3RseS5cbiAqIFRoZXkgZG8gbm90IGNsYW1wIGltcG9ydGVkIGhpc3RvcmljYWwgdmFsdWVzIHRvIHRvZGF5J3MgVUkgYnV0dG9ucy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBmb3JtUmlyVG9TdG9yZWRScGUocmlyKSB7XG4gICAgcmV0dXJuIHJpciA9PSBudWxsID8gbnVsbCA6IHJpclRvU3RvcmVkUnBlKHsga2luZDogJ3VzZXItcmlyJywgdmFsdWU6IHJpciB9KS52YWx1ZTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBzdG9yZWRScGVUb0Zvcm1SaXIocnBlKSB7XG4gICAgcmV0dXJuIHJwZSA9PSBudWxsID8gbnVsbCA6IHN0b3JlZFJwZVRvUmlyKHsga2luZDogJ3N0b3JlZC1ycGUnLCB2YWx1ZTogcnBlIH0pLnZhbHVlO1xufVxuLy8gcGFyc2VGbG9hdCBwZXJmb3JtcyBUb1N0cmluZyB3aXRoIHRoZSBzdHJpbmcgaGludC4gU3RyaW5nKFN5bWJvbCkgaGFzIGFcbi8vIHNwZWNpYWwgZXhlbXB0aW9uIHRoYXQgcGFyc2VGbG9hdCBkb2VzIG5vdDogcHJlc2VydmUgdGhhdCBUeXBlRXJyb3IgdG9vLlxuZnVuY3Rpb24gc2hvcnRjdXRGbG9hdCh2YWx1ZSkge1xuICAgIGlmICh0eXBlb2YgdmFsdWUgPT09ICdzeW1ib2wnKVxuICAgICAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdDYW5ub3QgY29udmVydCBhIFN5bWJvbCB2YWx1ZSB0byBhIHN0cmluZycpO1xuICAgIHJldHVybiBwYXJzZUZsb2F0KFN0cmluZyh2YWx1ZSkpO1xufVxuLyoqIFVuYm91bmRlZCBoaXN0b3JpY2FsIGhlbHBlcjsgTk9UIHRoZSBTaG9ydGN1dCByZXF1ZXN0IHZhbGlkYXRvci4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb252ZXJ0TGVnYWN5U2hvcnRjdXRSaXIocmF3UmlyKSB7XG4gICAgcmV0dXJuIHJhd1JpciAhPSBudWxsICYmIE51bWJlci5pc0Zpbml0ZShzaG9ydGN1dEZsb2F0KHJhd1JpcikpID8gMTAgLSBzaG9ydGN1dEZsb2F0KHJhd1JpcikgOiBudWxsO1xufVxuLyoqIEV4YWN0IGxlZ2FjeSBsb2ctc2V0IHBvbGljeTogcGVybWlzc2l2ZSBwYXJzZUZsb2F0LCByaXIgcHJpb3JpdHksIGdhcCAoNCw2KVxuICogcmVqZWN0ZWQsIG1pc3NpbmcgPT4gUklSMC9SUEUxMC4gTm8gbW9kZXJuIEFQSSBvciBiYWNrdXAgbWF5IHVzZSB0aGlzIHBhcnNlci4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwYXJzZUxlZ2FjeVNob3J0Y3V0RWZmb3J0KGJvZHkpIHtcbiAgICBjb25zdCBpbnZhbGlkID0geyBzdGF0ZTogJ2ludmFsaWQnLCBlcnJvcjogJ1JJUiBpbnbDoWxpZG8gKHVzYSAwLTQsIHJlcHMgZW4gcmVjw6FtYXJhKScgfTtcbiAgICBjb25zdCBoYXNSaXIgPSBib2R5LnJpciAhPSBudWxsICYmIFN0cmluZyhib2R5LnJpcikudHJpbSgpICE9PSAnJztcbiAgICBjb25zdCBoYXNScGUgPSBib2R5LnJwZSAhPSBudWxsICYmIFN0cmluZyhib2R5LnJwZSkudHJpbSgpICE9PSAnJztcbiAgICBpZiAoaGFzUmlyKSB7XG4gICAgICAgIGNvbnN0IHJhd1JpciA9IHNob3J0Y3V0RmxvYXQoYm9keS5yaXIpO1xuICAgICAgICBpZiAoIU51bWJlci5pc0Zpbml0ZShyYXdSaXIpIHx8IHJhd1JpciA8IDAgfHwgcmF3UmlyID4gNClcbiAgICAgICAgICAgIHJldHVybiBpbnZhbGlkO1xuICAgICAgICByZXR1cm4geyBzdGF0ZTogJ2ludGVycHJldGVkJywgY29udGV4dDogJ2xlZ2FjeS1zaG9ydGN1dCcsIGludGVycHJldGF0aW9uOiAnZXhwbGljaXQtcmlyJywgcmF3UmlyLCBzdG9yZWRScGU6IDEwIC0gcmF3UmlyIH07XG4gICAgfVxuICAgIGlmIChoYXNScGUpIHtcbiAgICAgICAgY29uc3QgcGFyc2VkID0gc2hvcnRjdXRGbG9hdChib2R5LnJwZSk7XG4gICAgICAgIGlmICghTnVtYmVyLmlzRmluaXRlKHBhcnNlZCkpXG4gICAgICAgICAgICByZXR1cm4gaW52YWxpZDtcbiAgICAgICAgaWYgKHBhcnNlZCA+PSAwICYmIHBhcnNlZCA8PSA0KVxuICAgICAgICAgICAgcmV0dXJuIHsgc3RhdGU6ICdpbnRlcnByZXRlZCcsIGNvbnRleHQ6ICdsZWdhY3ktc2hvcnRjdXQnLCBpbnRlcnByZXRhdGlvbjogJ2xlZ2FjeS1ycGUtYXMtcmlyJywgcmF3UmlyOiBwYXJzZWQsIHN0b3JlZFJwZTogMTAgLSBwYXJzZWQgfTtcbiAgICAgICAgaWYgKHBhcnNlZCA+PSA2ICYmIHBhcnNlZCA8PSAxMClcbiAgICAgICAgICAgIHJldHVybiB7IHN0YXRlOiAnaW50ZXJwcmV0ZWQnLCBjb250ZXh0OiAnbGVnYWN5LXNob3J0Y3V0JywgaW50ZXJwcmV0YXRpb246ICdzdG9yZWQtcnBlJywgcmF3UmlyOiAxMCAtIHBhcnNlZCwgc3RvcmVkUnBlOiBwYXJzZWQgfTtcbiAgICAgICAgcmV0dXJuIGludmFsaWQ7XG4gICAgfVxuICAgIHJldHVybiB7IHN0YXRlOiAnaW50ZXJwcmV0ZWQnLCBjb250ZXh0OiAnbGVnYWN5LXNob3J0Y3V0JywgaW50ZXJwcmV0YXRpb246ICdtaXNzaW5nLWRlZmF1bHQnLCByYXdSaXI6IDAsIHN0b3JlZFJwZTogMTAgfTtcbn1cbi8qKiB2MSByZXF1ZXN0IHJlcHJlc2VudGF0aW9uLCBOT1QgZnVsbCBTZXRMb2cgdmFsaWRhdGlvbi4gVGhlIGV4aXN0aW5nIHNhbml0aXplclxuICogc3RpbGwgZW5mb3JjZXMgc3RvcmVkIHJhbmdlIDAuLjEwIGFuZCBtYW5kYXRvcnkgZWZmb3J0IGZvciBwb3NpdGl2ZSB3b3JrLlxuICogTm8gc291cmNlIHBhcmFtZXRlcjogc291cmNlPXNob3J0Y3V0IGNhbm5vdCBhY3RpdmF0ZSBsZWdhY3kgaW50ZXJwcmV0YXRpb24uICovXG5leHBvcnQgZnVuY3Rpb24gcGFyc2VDYW5vbmljYWxXb3Jrb3V0RWZmb3J0KHNldCkge1xuICAgIGZvciAoY29uc3QgZmllbGQgb2YgWydycGUnLCAncmlyJ10pIHtcbiAgICAgICAgY29uc3QgdmFsdWUgPSBzZXRbZmllbGRdO1xuICAgICAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCB8fCAoZmllbGQgPT09ICdycGUnICYmIHZhbHVlID09PSBudWxsKSlcbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICBpZiAodHlwZW9mIHZhbHVlICE9PSAnbnVtYmVyJyB8fCAhTnVtYmVyLmlzRmluaXRlKHZhbHVlKSB8fCAhTnVtYmVyLmlzSW50ZWdlcih2YWx1ZSkpXG4gICAgICAgICAgICByZXR1cm4geyBzdGF0ZTogJ2ludmFsaWQnLCBmaWVsZCwgbWVzc2FnZTogYEludmFsaWQgJHtmaWVsZH1gIH07XG4gICAgfVxuICAgIGlmIChzZXQucmlyICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgY29uc3QgcmlyID0gc2V0LnJpcjtcbiAgICAgICAgaWYgKHR5cGVvZiByaXIgIT09ICdudW1iZXInIHx8IHJpciA8IDAgfHwgcmlyID4gNClcbiAgICAgICAgICAgIHJldHVybiB7IHN0YXRlOiAnaW52YWxpZCcsIGZpZWxkOiAncmlyJywgbWVzc2FnZTogJ3JpciBtdXN0IGJlIGFuIGludGVnZXIgZnJvbSAwIHRvIDQnIH07XG4gICAgICAgIGlmIChzZXQucnBlICE9PSB1bmRlZmluZWQgJiYgc2V0LnJwZSAhPT0gMTAgLSByaXIpXG4gICAgICAgICAgICByZXR1cm4geyBzdGF0ZTogJ2ludmFsaWQnLCBmaWVsZDogJ3JwZScsIG1lc3NhZ2U6ICdyaXIgYW5kIHJwZSBjb25mbGljdCcgfTtcbiAgICAgICAgcmV0dXJuIHsgc3RhdGU6ICdpbnRlcnByZXRlZCcsIGNvbnRleHQ6ICdjYW5vbmljYWwtd29ya291dCcsIHN0b3JlZFJwZTogMTAgLSByaXIgfTtcbiAgICB9XG4gICAgLy8gTmFycm93IHVua25vd24gaW5kZXBlbmRlbnRseTsgdGhlIGxvb3AgYWJvdmUgcHJlc2VydmVzIGVycm9yIHByZWNlZGVuY2UuXG4gICAgaWYgKHR5cGVvZiBzZXQucnBlID09PSAnbnVtYmVyJylcbiAgICAgICAgcmV0dXJuIHsgc3RhdGU6ICdpbnRlcnByZXRlZCcsIGNvbnRleHQ6ICdjYW5vbmljYWwtd29ya291dCcsIHN0b3JlZFJwZTogc2V0LnJwZSB9O1xuICAgIHJldHVybiB7IHN0YXRlOiAnbWlzc2luZycsIGNvbnRleHQ6ICdjYW5vbmljYWwtd29ya291dCcsIHN0b3JlZFJwZTogc2V0LnJwZSA9PT0gbnVsbCA/IG51bGwgOiB1bmRlZmluZWQgfTtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWVmZm9ydC5qcy5tYXAiLCIvKipcbiAqIEhpc3RvcmljYWwgaGlzdG9yeS9nb2FsIGVzdGltYXRlLCBpbiBrZy4gVGhpcyBpcyBOT1QgdGhlIHBlcnNpc3RlZCBQUiBwb2xpY3kuXG4gKiBOdW1iZXIgY29lcmNpb24gYW5kIHx8IDAgZGVsaWJlcmF0ZWx5IHByZXNlcnZlIGxlZ2FjeSBKUyBjYWxsZXJzIChpbmNsdWRpbmdcbiAqIG51bGwvdW5kZWZpbmVkKTsgaW5wdXRzIGFyZSB1bmtub3duIGJlY2F1c2UgdGhpcyBib3VuZGFyeSBhbHJlYWR5IGNvZXJjZXMuXG4gKiBPbmUgcmVwIHJldHVybnMgd2VpZ2h0OyA+MzYgcmVwcyBhcmUgY2FwcGVkIGF0IDM2OyBubyByb3VuZGluZy90b2xlcmFuY2UuXG4gKiBGaW5pdGUgbm9ubmVnYXRpdmUgdHJhaW5pbmcgaW5wdXRzIHByb2R1Y2UgZmluaXRlIHJlc3VsdHMgd2l0aGluIEFQSSBsaW1pdHMuXG4gKiBOYU4gYmVjb21lcyAwOyBpbmZpbml0aWVzIGFuZCBOdW1iZXIgY29udmVyc2lvbiBleGNlcHRpb25zIHJlbWFpbiBoaXN0b3JpY2FsLlxuICogQW4gZXN0aW1hdGUgaXMgbm90IGEgbWVhc3VyZWQgbWF4aW11bSBvciBhIHBoeXNpb2xvZ2ljYWwgZ3VhcmFudGVlLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY2FwcGVkRXBsZXkxUk0od2VpZ2h0LCByZXBzKSB7XG4gICAgY29uc3QgdyA9IE51bWJlcih3ZWlnaHQpIHx8IDA7XG4gICAgbGV0IHIgPSBOdW1iZXIocmVwcykgfHwgMDtcbiAgICBpZiAodyA8PSAwIHx8IHIgPD0gMClcbiAgICAgICAgcmV0dXJuIDA7XG4gICAgaWYgKHIgPT09IDEpXG4gICAgICAgIHJldHVybiB3O1xuICAgIGlmIChyID4gMzYpXG4gICAgICAgIHIgPSAzNjtcbiAgICByZXR1cm4gdyAqICgxICsgciAvIDMwKTtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXBlcmZvcm1hbmNlLmpzLm1hcCIsIi8qKiBQZXJzaXN0ZWQgUFIgcG9saWN5LCBub3QgY2FwcGVkIGhpc3RvcnkvU21hcnQgTG9hZGluZyBvciBQREYgcG9saWN5LlxuICogQ2FsbGVyIGhhcyBjb2VyY2VkIHBvc2l0aXZlIHdvcmsuIDE8cmVwczwzNyBleHRyYXBvbGF0ZXM7IGFsbCBvdGhlciByZXBzXG4gKiByZXR1cm4gbG9hZC4gTm8gcm91bmRpbmcgb3IgZXBzaWxvbi4gRGVjaW1hbCBsZWdhY3kgcmVwcyByZW1haW4gY29tcGF0aWJsZS4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwZXJzb25hbFJlY29yZEVwbGV5MVJNKHdlaWdodEtnLCByZXBldGl0aW9ucykge1xuICAgIHJldHVybiAocmVwZXRpdGlvbnMgPiAxICYmIHJlcGV0aXRpb25zIDwgMzcpID8gd2VpZ2h0S2cgKiAoMSArIHJlcGV0aXRpb25zIC8gMzApIDogd2VpZ2h0S2c7XG59XG4vKiogSXRlcmF0ZSBleGFjdGx5IGluIGNhbGxlciBvcmRlciwgbGVmdCBiZWZvcmUgcmlnaHQsIHN0cmljdCA+IHJldGFpbnMgZmlyc3RcbiAqIGJpbmFyeSB0aWUuIFJpZ2h0IG51bGxpc2ggZmllbGRzIGluaGVyaXQgbGVmdDsgemVybyByZW1haW5zIHplcm8uIGNvbXBsZXRlZFxuICogaXMgZGVsaWJlcmF0ZWx5IG5vdCBhIGZpbHRlci4gQ2FsbGVyIGFsb25lIHNlbGVjdHMgYXV0aG9yaXplZCBoaXN0b3J5IGFuZFxuICogcGVyc2lzdHMgdGhlIHJlc3VsdCBpbnNpZGUgaXRzIFNRTCB0cmFuc2FjdGlvbi4gTyhzZXRzKSwgTygxKSBleHRyYSBzdGF0ZS4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZWxlY3RIaXN0b3JpY2FsUGVyc29uYWxSZWNvcmQobG9ncykge1xuICAgIGxldCBiZXN0ID0gbnVsbDtcbiAgICBmb3IgKGNvbnN0IGxvZyBvZiBsb2dzKSB7XG4gICAgICAgIGZvciAoY29uc3QgcyBvZiBsb2cuc2V0cykge1xuICAgICAgICAgICAgY29uc3QgY2FuZGlkYXRlcyA9IFt7IHc6IHMud2VpZ2h0LCByOiBzLnJlcHMgfV07XG4gICAgICAgICAgICBpZiAocy53ZWlnaHRSaWdodCAhPSBudWxsIHx8IHMucmVwc1JpZ2h0ICE9IG51bGwpIHtcbiAgICAgICAgICAgICAgICBjYW5kaWRhdGVzLnB1c2goeyB3OiBzLndlaWdodFJpZ2h0ID8/IHMud2VpZ2h0LCByOiBzLnJlcHNSaWdodCA/PyBzLnJlcHMgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGMgb2YgY2FuZGlkYXRlcykge1xuICAgICAgICAgICAgICAgIGNvbnN0IHcgPSBOdW1iZXIoYy53KSB8fCAwO1xuICAgICAgICAgICAgICAgIGNvbnN0IHIgPSBOdW1iZXIoYy5yKSB8fCAwO1xuICAgICAgICAgICAgICAgIGlmICh3IDw9IDAgfHwgciA8PSAwKVxuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICBjb25zdCBlc3QgPSBwZXJzb25hbFJlY29yZEVwbGV5MVJNKHcsIHIpO1xuICAgICAgICAgICAgICAgIGlmICghYmVzdCB8fCBlc3QgPiBiZXN0LmVzdDFSTSlcbiAgICAgICAgICAgICAgICAgICAgYmVzdCA9IHsgd2VpZ2h0OiB3LCByZXBzOiByLCBlc3QxUk06IGVzdCwgZGF0ZTogbG9nLmRhdGUgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdDtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXBlcnNvbmFsUmVjb3Jkcy5qcy5tYXAiLCJpbXBvcnQgeyBzdG9yZWRScGVUb1JpciB9IGZyb20gJy4vZWZmb3J0LmpzJztcbmZ1bmN0aW9uIGFic3RhaW4obW9kZSwgcmVhc29uKSB7XG4gICAgcmV0dXJuIHsgcmVjb21tZW5kYXRpb246IG51bGwsIGV4cGxhbmF0aW9uOiB7IG1vZGUsIHJ1bGU6ICdhYnN0YWluJywgcmVhc29uIH0gfTtcbn1cbmZ1bmN0aW9uIGFsbEhhdmVLbm93blJpcihzZXRzKSB7XG4gICAgcmV0dXJuICFzZXRzLnNvbWUocyA9PiBzLnJpciA9PSBudWxsIHx8ICFOdW1iZXIuaXNGaW5pdGUocy5yaXIpKTtcbn1cbmZ1bmN0aW9uIHdlaWdodEdyaWQoaW5jcmVtZW50LCBiYXNlKSB7XG4gICAgcmV0dXJuIChNYXRoLmFicyhiYXNlICUgaW5jcmVtZW50KSA8IDAuMDEpID8gaW5jcmVtZW50IDogMC41O1xufVxuLyoqIEVDTUFTY3JpcHQgVG9QcmltaXRpdmUobnVtYmVyKSB0aGVuIFRvTnVtYmVyLCBmb3IgdGhlIG9sZCBzdWJ0cmFjdGlvbiBhbmRcbiAqIE1hdGgubWluIGJvdW5kYXJpZXMuIE51bWJlcihCaWdJbnQpIGlzIHBlcm1pc3NpdmU7IGFyaXRobWV0aWMgd2FzIG5vdC4gTm9cbiAqIG5vcm1hbGl6YXRpb24gb2YgcmF3IHJpciBpcyBwZXJmb3JtZWQgYnkgZWZmZWN0aXZlV29ya291dFNldC4gKi9cbmZ1bmN0aW9uIGxlZ2FjeUFyaXRobWV0aWNOdW1iZXIodmFsdWUpIHtcbiAgICBpZiAoKHR5cGVvZiB2YWx1ZSA9PT0gJ29iamVjdCcgJiYgdmFsdWUgIT09IG51bGwpIHx8IHR5cGVvZiB2YWx1ZSA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICBjb25zdCBleG90aWMgPSBSZWZsZWN0LmdldCh2YWx1ZSwgU3ltYm9sLnRvUHJpbWl0aXZlKTtcbiAgICAgICAgaWYgKGV4b3RpYyAhPSBudWxsKSB7XG4gICAgICAgICAgICBpZiAodHlwZW9mIGV4b3RpYyAhPT0gJ2Z1bmN0aW9uJylcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdDYW5ub3QgY29udmVydCBvYmplY3QgdG8gcHJpbWl0aXZlIHZhbHVlJyk7XG4gICAgICAgICAgICBjb25zdCBwcmltaXRpdmUgPSBSZWZsZWN0LmFwcGx5KGV4b3RpYywgdmFsdWUsIFsnbnVtYmVyJ10pO1xuICAgICAgICAgICAgaWYgKE9iamVjdChwcmltaXRpdmUpID09PSBwcmltaXRpdmUpXG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IFR5cGVFcnJvcignQ2Fubm90IGNvbnZlcnQgb2JqZWN0IHRvIHByaW1pdGl2ZSB2YWx1ZScpO1xuICAgICAgICAgICAgcmV0dXJuIGxlZ2FjeUFyaXRobWV0aWNOdW1iZXIocHJpbWl0aXZlKTtcbiAgICAgICAgfVxuICAgICAgICBmb3IgKGNvbnN0IGtleSBvZiBbJ3ZhbHVlT2YnLCAndG9TdHJpbmcnXSkge1xuICAgICAgICAgICAgY29uc3QgbWV0aG9kID0gUmVmbGVjdC5nZXQodmFsdWUsIGtleSk7XG4gICAgICAgICAgICBpZiAodHlwZW9mIG1ldGhvZCAhPT0gJ2Z1bmN0aW9uJylcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IHByaW1pdGl2ZSA9IFJlZmxlY3QuYXBwbHkobWV0aG9kLCB2YWx1ZSwgW10pO1xuICAgICAgICAgICAgaWYgKE9iamVjdChwcmltaXRpdmUpICE9PSBwcmltaXRpdmUpXG4gICAgICAgICAgICAgICAgcmV0dXJuIGxlZ2FjeUFyaXRobWV0aWNOdW1iZXIocHJpbWl0aXZlKTtcbiAgICAgICAgfVxuICAgICAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdDYW5ub3QgY29udmVydCBvYmplY3QgdG8gcHJpbWl0aXZlIHZhbHVlJyk7XG4gICAgfVxuICAgIGlmICh0eXBlb2YgdmFsdWUgPT09ICdiaWdpbnQnKVxuICAgICAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdDYW5ub3QgbWl4IEJpZ0ludCBhbmQgb3RoZXIgdHlwZXMsIHVzZSBleHBsaWNpdCBjb252ZXJzaW9ucycpO1xuICAgIHJldHVybiBOdW1iZXIodmFsdWUpO1xufVxuLy8gQWp1c3RhIGVsIHJhbmdvIGRlIHJlcHMgb2JqZXRpdm8gc2Vnw7puIGxhIGZhc2UgZGVsIGJsb3F1ZSBhY3Rpdm8gKHNpIGhheSB1bm8pLlxuLy8gTk8gbW9kaWZpY2EgZWwgcmFuZ28gZ3VhcmRhZG8gZGVsIGVqZXJjaWNpbywgc29sbyBlbCB1c2FkbyBwYXJhIEVTVEEgc3VnZXJlbmNpYTpcbi8vIGludGVuc2lmaWNhY2nDs24gbG8gcmVkdWNlIGEgbGEgbWl0YWQgKG3DoXMgcGVzbywgbWVub3MgcmVwcyksXG4vLyBhY3VtdWxhY2nDs24gc3ViZSBlbCB0ZWNobyA1MCUgKG3DoXMgcmVwcyBhbnRlcyBkZSBzdWJpciBwZXNvKS4gRGVzY2FyZ2EvXG4vLyBwZXJzb25hbGl6YWRvL3NpbiBibG9xdWUgYWN0aXZvOiByYW5nbyBzaW4gY2FtYmlvcy5cbmV4cG9ydCBmdW5jdGlvbiBhZGp1c3RSZXBSYW5nZUZvclBoYXNlKGxvLCBoaSwgcGhhc2UpIHtcbiAgICBpZiAocGhhc2UgPT09ICdpbnRlbnNpZmljYXRpb24nKSB7XG4gICAgICAgIGNvbnN0IG5ld0xvID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChsbyAqIDAuNSkpO1xuICAgICAgICByZXR1cm4geyBsbzogbmV3TG8sIGhpOiBNYXRoLm1heChuZXdMbywgTWF0aC5yb3VuZChoaSAqIDAuNSkpIH07XG4gICAgfVxuICAgIGlmIChwaGFzZSA9PT0gJ2FjY3VtdWxhdGlvbicpIHtcbiAgICAgICAgcmV0dXJuIHsgbG8sIGhpOiBNYXRoLnJvdW5kKGhpICogMS41KSB9O1xuICAgIH1cbiAgICByZXR1cm4geyBsbywgaGkgfTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBwYXJzZVJlcFJhbmdlKHRhcmdldFJlcHMpIHtcbiAgICBjb25zdCBudW1zID0gU3RyaW5nKHRhcmdldFJlcHMgfHwgJycpLm1hdGNoKC9cXGQrL2cpO1xuICAgIGlmICghbnVtcylcbiAgICAgICAgcmV0dXJuIHsgbG86IDgsIGhpOiAxMiB9O1xuICAgIGNvbnN0IGEgPSBwYXJzZUludChudW1zWzBdLCAxMCk7XG4gICAgY29uc3QgYiA9IG51bXNbMV0gPyBwYXJzZUludChudW1zWzFdLCAxMCkgOiBhO1xuICAgIHJldHVybiB7IGxvOiBNYXRoLm1pbihhLCBiKSwgaGk6IE1hdGgubWF4KGEsIGIpIH07XG59XG4vLyBJbmNyZW1lbnRvIGRlIGNhcmdhOiA1a2cgcGllcm5hcywgMi41a2cgcmVzdG8uIFNpIG11c2NsZUdyb3VwIGZhbHRhLCBpbmZpZXJlXG4vLyBwb3Igbm9tYnJlIChtaXNtYSBSRUdFWCBxdWUgc2VydmVyL3NyYy9sb2dpYy5qcykuXG5jb25zdCBMRUdTX05BTUVfUkUgPSAvc2VudGFkaWxsYXxwcmVuc2F8aGFja3xmZW1vcmFsfGN1YWRyW2nDrV1jZXB8YWR1Y3RvcnxhYmR1Y3RvcnxnZW1lbG98cGFudG9ycmlsbGF8emFuY2FkYXxiW3XDul1sZ2FyYXxoaXBcXHMqdGhydXN0fHBlc29cXHMqbXVlcnRvfGRlYWRsaWZ0fFxcYmxlZ1xcYnxleHRlbnNpW2/Ds11uKGVzKT9cXHMrZGVcXHMrY3VbYcOhXS9pO1xuZXhwb3J0IGZ1bmN0aW9uIHJlc29sdmVXZWlnaHRJbmNyZW1lbnQobXVzY2xlR3JvdXAsIGV4ZXJjaXNlTmFtZSA9ICcnKSB7XG4gICAgLy8gJ1BpZXJuYXMnIChjYW7Ds25pY28gRVMpIG8gJ2xlZ3MnIChjYXTDoWxvZ28gY2xpZW50ZSBlbiBpbmdsw6lzKVxuICAgIGlmIChtdXNjbGVHcm91cCA9PT0gJ1BpZXJuYXMnIHx8IG11c2NsZUdyb3VwID09PSAnbGVncycpXG4gICAgICAgIHJldHVybiA1O1xuICAgIGlmICghbXVzY2xlR3JvdXAgJiYgTEVHU19OQU1FX1JFLnRlc3QoZXhlcmNpc2VOYW1lIHx8ICcnKSlcbiAgICAgICAgcmV0dXJuIDU7XG4gICAgcmV0dXJuIDIuNTtcbn1cbi8vIEVuIHVuaWxhdGVyYWwgdXNhIGVsIGxhZG8gZMOpYmlsIChlbCBxdWUgbGltaXRhIGxhIHByb2dyZXNpw7NuKS5cbmV4cG9ydCBmdW5jdGlvbiBlZmZlY3RpdmVXb3Jrb3V0U2V0KHNldCkge1xuICAgIGNvbnN0IHcgPSBOdW1iZXIoc2V0LndlaWdodCkgfHwgMDtcbiAgICBjb25zdCByID0gTnVtYmVyKHNldC5yZXBzKSB8fCAwO1xuICAgIGNvbnN0IGhhc1JpZ2h0ID0gc2V0LndlaWdodFJpZ2h0ICE9IG51bGwgfHwgc2V0LnJlcHNSaWdodCAhPSBudWxsO1xuICAgIGNvbnN0IHdSID0gc2V0LndlaWdodFJpZ2h0ICE9IG51bGwgPyBOdW1iZXIoc2V0LndlaWdodFJpZ2h0KSA6IHc7XG4gICAgY29uc3QgclIgPSBzZXQucmVwc1JpZ2h0ICE9IG51bGwgPyBOdW1iZXIoc2V0LnJlcHNSaWdodCkgOiByO1xuICAgIGNvbnN0IHJpciA9IHNldC5ycGUgIT0gbnVsbCA/IHN0b3JlZFJwZVRvUmlyKHsga2luZDogJ3N0b3JlZC1ycGUnLCB2YWx1ZTogbGVnYWN5QXJpdGhtZXRpY051bWJlcihzZXQucnBlKSB9KS52YWx1ZSA6IChzZXQucmlyICE9IG51bGwgPyBzZXQucmlyIDogbnVsbCk7XG4gICAgcmV0dXJuIHtcbiAgICAgICAgd2VpZ2h0OiBoYXNSaWdodCA/IE1hdGgubWluKHcsIHdSKSA6IHcsXG4gICAgICAgIHJlcHM6IGhhc1JpZ2h0ID8gTWF0aC5taW4ociwgclIpIDogcixcbiAgICAgICAgcmlyXG4gICAgfTtcbn1cbmV4cG9ydCBmdW5jdGlvbiByb3VuZFdvcmtvdXRXZWlnaHQodywgaW5jcmVtZW50LCBiYXNlKSB7XG4gICAgY29uc3QgZ3JpZCA9IChNYXRoLmFicyhiYXNlICUgaW5jcmVtZW50KSA8IDAuMDEpID8gaW5jcmVtZW50IDogMC41O1xuICAgIHJldHVybiBNYXRoLnJvdW5kKHcgLyBncmlkKSAqIGdyaWQ7XG59XG4vKipcbiAqIFNlcmllIGRlIFRSQUJBSk8gZGUgbGEgw7psdGltYSBzZXNpw7NuIChubyBzaW5nbGUgZGUgdG9wZSBuaSBkcm9wIHNldCkuXG4gKiBJbmNsdXllIHByb3RlY2Npw7NuIGNvbnRyYSBTaW5nbGVzL0RvdWJsZXMgKHJlcHMgPCAzKSBjdWFuZG8gbG8gPiAzLlxuICogTGEgcG9sw610aWNhIGhpc3TDs3JpY2EgY29tcGxldGEgZXN0w6EgZW4gZG9jcy9UUkFJTklORy1TTUFSVC1MT0FESU5HLm1kLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcGlja1dvcmtSZWZlcmVuY2Uod29ya2luZywgbG8pIHtcbiAgICBpZiAoIXdvcmtpbmcgfHwgd29ya2luZy5sZW5ndGggPT09IDApXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIC8vIFByb3RlY2Npw7NuIGNvbnRyYSBTaW5nbGVzL0RvdWJsZXMgKEVnbyBMaWZ0aW5nKTogaWdub3JhIHNlcmllcyBkZSAxIG8gMiByZXBzXG4gICAgLy8gYSBtZW5vcyBxdWUgZWwgcmFuZ28gb2JqZXRpdm8gZGUgbGEgcnV0aW5hIHNlYSBleHBsw61jaXRhbWVudGUgZGUgZnVlcnphIG3DoXhpbWEgKGxvIDw9IDMpLlxuICAgIGNvbnN0IG5vbkVnbyA9IGxvID4gMyA/IHdvcmtpbmcuZmlsdGVyKHMgPT4gcy5yZXBzID49IDMpIDogd29ya2luZztcbiAgICBjb25zdCBiYXNlV29ya2luZyA9IG5vbkVnby5sZW5ndGggPiAwID8gbm9uRWdvIDogd29ya2luZztcbiAgICBjb25zdCBtYXhXID0gTWF0aC5tYXgoLi4uYmFzZVdvcmtpbmcubWFwKHMgPT4gcy53ZWlnaHQpKTtcbiAgICBjb25zdCBtYWluID0gYmFzZVdvcmtpbmcuZmlsdGVyKHMgPT4gcy53ZWlnaHQgPj0gbWF4VyAqIDAuNzUpO1xuICAgIGNvbnN0IHBvb2wgPSBtYWluLmxlbmd0aCA+IDAgPyBtYWluIDogYmFzZVdvcmtpbmc7XG4gICAgLy8gU2kgZXhpc3RlIHVuIFRvcCBTZXQgcGVzYWRvIGRlIGFsdGEgaW50ZW5zaWRhZCAoUklSIDw9IDEgLyBSUEUgPj0gOSkgYWwgcGVzbyBtw6F4aW1vXG4gICAgLy8gZGVsIHBvb2wgdsOhbGlkbywgYW5jbGFyIGVuIGVzZSBwZXNvIHBhcmEgcXVlIHVuIEJhY2stb2ZmIHNldCBubyBsbyBlY2xpcHNlLlxuICAgIGNvbnN0IHRvcFdlaWdodCA9IE1hdGgubWF4KC4uLnBvb2wubWFwKHMgPT4gcy53ZWlnaHQpKTtcbiAgICBjb25zdCBhdFRvcFdlaWdodCA9IHBvb2wuZmlsdGVyKHMgPT4gTWF0aC5hYnMocy53ZWlnaHQgLSB0b3BXZWlnaHQpIDwgMC4wMSk7XG4gICAgY29uc3QgaGFzSGVhdnlUb3BTZXQgPSBhdFRvcFdlaWdodC5zb21lKHMgPT4gcy5yaXIgIT0gbnVsbCAmJiBOdW1iZXIocy5yaXIpIDw9IDEpO1xuICAgIGxldCByZWZXZWlnaHQ7XG4gICAgaWYgKGhhc0hlYXZ5VG9wU2V0KSB7XG4gICAgICAgIHJlZldlaWdodCA9IHRvcFdlaWdodDtcbiAgICB9XG4gICAgZWxzZSB7XG4gICAgICAgIGxldCBjYW5kaWRhdGVzID0gcG9vbC5maWx0ZXIocyA9PiBzLnJlcHMgPj0gbG8pO1xuICAgICAgICBpZiAoY2FuZGlkYXRlcy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICAgIGNvbnN0IG1heFJlcHMgPSBNYXRoLm1heCguLi5wb29sLm1hcChzID0+IHMucmVwcykpO1xuICAgICAgICAgICAgY2FuZGlkYXRlcyA9IHBvb2wuZmlsdGVyKHMgPT4gcy5yZXBzID09PSBtYXhSZXBzKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoY2FuZGlkYXRlcy5sZW5ndGggPT09IDApXG4gICAgICAgICAgICBjYW5kaWRhdGVzID0gcG9vbDtcbiAgICAgICAgcmVmV2VpZ2h0ID0gTWF0aC5tYXgoLi4uY2FuZGlkYXRlcy5tYXAocyA9PiBzLndlaWdodCkpO1xuICAgIH1cbiAgICBjb25zdCBzYW1lV2VpZ2h0ID0gcG9vbC5maWx0ZXIocyA9PiBNYXRoLmFicyhzLndlaWdodCAtIHJlZldlaWdodCkgPCAwLjAxKTtcbiAgICBjb25zdCByZWZSZXBzID0gTWF0aC5tYXgoLi4uc2FtZVdlaWdodC5tYXAocyA9PiBzLnJlcHMpKTtcbiAgICBjb25zdCBrbm93blJpciA9IHNhbWVXZWlnaHQubWFwKHMgPT4gcy5yaXIpLmZpbHRlcih2ID0+IHYgIT0gbnVsbCk7XG4gICAgY29uc3QgcmlyID0ga25vd25SaXIubGVuZ3RoID8gTWF0aC5taW4oLi4ua25vd25SaXIubWFwKGxlZ2FjeUFyaXRobWV0aWNOdW1iZXIpKSA6IG51bGw7XG4gICAgY29uc3QgbWluUmVwcyA9IE1hdGgubWluKC4uLnNhbWVXZWlnaHQubWFwKHMgPT4gcy5yZXBzKSk7XG4gICAgcmV0dXJuIHsgd2VpZ2h0OiByZWZXZWlnaHQsIHJlcHM6IHJlZlJlcHMsIG1pblJlcHMsIHJpciwgc2V0c0F0V2VpZ2h0OiBzYW1lV2VpZ2h0IH07XG59XG4vKipcbiAqIFN1Z2VyZW5jaWEgcG9yIFRvcCBTZXQgKyBCYWNrLW9mZiAvIERvYmxlIFByb2dyZXNpw7NuLiBgc2Vzc2lvbnNgIG9yZGVuYWRvIERFU0MgcG9yIGZlY2hhLlxuICogLSBEZXNibG9xdWVhIGluY3JlbWVudG8gZGUgcGVzbyBzaSBlbCBUb3AgU2V0IGFsY2FuesOzID49IGhpIHJlcHMgY29uIFJJUiA8PSAxIChSUEUgOS0xMCksXG4gKiAgIG8gc2kgdG9kYXMgbGFzIHNlcmllcyBhbCBwZXNvIGRlIHRyYWJham8gYWxjYW56YXJvbiA+PSBoaS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlV29ya291dFN1Z2dlc3Rpb24oc2Vzc2lvbnMsIHRhcmdldFJlcHMsIGluY3JlbWVudCwgcGhhc2UgPSBudWxsKSB7XG4gICAgaWYgKCFzZXNzaW9ucyB8fCBzZXNzaW9ucy5sZW5ndGggPT09IDApXG4gICAgICAgIHJldHVybiBhYnN0YWluKCdpbnRlcicsICdlbXB0eS1oaXN0b3J5Jyk7XG4gICAgY29uc3QgcmVzb2x2ZWRQaGFzZSA9IChwaGFzZSAmJiB0eXBlb2YgcGhhc2UgPT09ICdvYmplY3QnKSA/IChwaGFzZS5waGFzZSA/PyBudWxsKSA6IChwaGFzZSA/PyBudWxsKTtcbiAgICBjb25zdCBwYXJzZWRSYW5nZSA9IHBhcnNlUmVwUmFuZ2UodGFyZ2V0UmVwcyk7XG4gICAgY29uc3QgeyBsbywgaGkgfSA9IGFkanVzdFJlcFJhbmdlRm9yUGhhc2UocGFyc2VkUmFuZ2UubG8sIHBhcnNlZFJhbmdlLmhpLCByZXNvbHZlZFBoYXNlKTtcbiAgICBjb25zdCB3b3JraW5nID0gKHNlc3Npb25zWzBdLnNldHMgfHwgW10pXG4gICAgICAgIC5tYXAoZWZmZWN0aXZlV29ya291dFNldClcbiAgICAgICAgLmZpbHRlcihzID0+IHMud2VpZ2h0ID4gMCAmJiBzLnJlcHMgPiAwKTtcbiAgICBpZiAod29ya2luZy5sZW5ndGggPT09IDApXG4gICAgICAgIHJldHVybiBhYnN0YWluKCdpbnRlcicsICduby1wb3NpdGl2ZS13b3JrJyk7XG4gICAgY29uc3QgcmVmID0gcGlja1dvcmtSZWZlcmVuY2Uod29ya2luZywgbG8pO1xuICAgIGlmICghcmVmKVxuICAgICAgICByZXR1cm4gYWJzdGFpbignaW50ZXInLCAnbm8tcmVmZXJlbmNlJyk7XG4gICAgY29uc3QgeyB3ZWlnaHQ6IHJlZldlaWdodCwgcmVwczogcmVmUmVwcywgbWluUmVwcywgcmlyLCBzZXRzQXRXZWlnaHQgfSA9IHJlZjtcbiAgICBjb25zdCBhbGxIaXRUb3AgPSBzZXRzQXRXZWlnaHQuZXZlcnkocyA9PiBzLnJlcHMgPj0gaGkpO1xuICAgIGNvbnN0IHRvcFNldFBhc3NlZCA9IHNldHNBdFdlaWdodC5maW5kKHMgPT4gcy5yZXBzID49IGhpICYmIHMucmlyICE9IG51bGwgJiYgTnVtYmVyKHMucmlyKSA8PSAxKTtcbiAgICBsZXQgd2VpZ2h0LCByZXBzLCByYXRpb25hbGU7XG4gICAgbGV0IHJ1bGU7XG4gICAgaWYgKHRvcFNldFBhc3NlZCB8fCBhbGxIaXRUb3ApIHtcbiAgICAgICAgcnVsZSA9IHRvcFNldFBhc3NlZCAmJiAhYWxsSGl0VG9wID8gJ3RvcC1zZXQtcGFzc2VkJyA6ICdhbGwtaGl0LXRvcCc7XG4gICAgICAgIHdlaWdodCA9IHJvdW5kV29ya291dFdlaWdodChyZWZXZWlnaHQgKyBpbmNyZW1lbnQsIGluY3JlbWVudCwgcmVmV2VpZ2h0KTtcbiAgICAgICAgcmVwcyA9IGxvO1xuICAgICAgICBpZiAodG9wU2V0UGFzc2VkICYmICFhbGxIaXRUb3ApIHtcbiAgICAgICAgICAgIHJhdGlvbmFsZSA9IGBUb3AgU2V0IHN1cGVyYWRvICgke3JlZldlaWdodH1rZyDDlyAke3RvcFNldFBhc3NlZC5yZXBzfSBhIFJJUiAke3RvcFNldFBhc3NlZC5yaXJ9KTogc3ViZSBhICR7d2VpZ2h0fWtnIHkgcmVpbmljaWEgZW4gJHtsb30uYDtcbiAgICAgICAgfVxuICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgIHJhdGlvbmFsZSA9IHNldHNBdFdlaWdodC5sZW5ndGggPiAxXG4gICAgICAgICAgICAgICAgPyBgVG9kYXMgbGFzIHNlcmllcyBhICR7cmVmV2VpZ2h0fWtnIGxsZWdhcm9uIGEg4omlJHtoaX0gcmVwczogc3ViZSBhICR7d2VpZ2h0fWtnIHkgcmVpbmljaWEgZW4gJHtsb30uYFxuICAgICAgICAgICAgICAgIDogYEFsY2FuemFzdGUgJHtyZWZSZXBzfSByZXBzIGNvbiAke3JlZldlaWdodH1rZyAodG9wZSBkZWwgcmFuZ28pOiBzdWJlIGEgJHt3ZWlnaHR9a2cgeSByZWluaWNpYSBlbiAke2xvfS5gO1xuICAgICAgICB9XG4gICAgfVxuICAgIGVsc2UgaWYgKHJlZlJlcHMgPj0gaGkpIHtcbiAgICAgICAgcnVsZSA9ICdlcXVhbGl6ZS1yZXBzJztcbiAgICAgICAgd2VpZ2h0ID0gcmVmV2VpZ2h0O1xuICAgICAgICByZXBzID0gTWF0aC5taW4oaGksIG1pblJlcHMgKyAxKTtcbiAgICAgICAgcmF0aW9uYWxlID0gYExhIG1lam9yIHNlcmllIGZ1ZSAke3JlZldlaWdodH1rZyDDlyAke3JlZlJlcHN9LCBwZXJvIG5vIHRvZGFzIGxsZWdhcm9uIGEgJHtoaX06IG1hbnTDqW4gJHt3ZWlnaHR9a2cgeSBhcHVudGEgYSAke3JlcHN9IGVuIHRvZGFzLmA7XG4gICAgfVxuICAgIGVsc2Uge1xuICAgICAgICBydWxlID0gcmVmUmVwcyA8IGxvID8gJ2JlbG93LXJhbmdlLWhvbGQnIDogJ3Byb2dyZXNzLXJlcHMnO1xuICAgICAgICBjb25zdCBidW1wID0gKHJpciAhPSBudWxsICYmIHJpciA+PSAzKSA/IDIgOiAxO1xuICAgICAgICB3ZWlnaHQgPSByZWZXZWlnaHQ7XG4gICAgICAgIHJlcHMgPSBNYXRoLm1pbihoaSwgcmVmUmVwcyArIGJ1bXApO1xuICAgICAgICBpZiAocmVmUmVwcyA8IGxvKSB7XG4gICAgICAgICAgICByYXRpb25hbGUgPSByaXIgIT0gbnVsbFxuICAgICAgICAgICAgICAgID8gYFRyYWJham8gZGUgcmVmZXJlbmNpYSAke3JlZldlaWdodH1rZyDDlyAke3JlZlJlcHN9IChSSVIgJHtyaXJ9KSwgcG9yIGRlYmFqbyBkZWwgcmFuZ28gJHtsb33igJMke2hpfTogbWFudMOpbiBlbCBwZXNvIHkgYXB1bnRhIGEgJHtyZXBzfSByZXBzLmBcbiAgICAgICAgICAgICAgICA6IGBUcmFiYWpvIGRlIHJlZmVyZW5jaWEgJHtyZWZXZWlnaHR9a2cgw5cgJHtyZWZSZXBzfSwgcG9yIGRlYmFqbyBkZWwgcmFuZ28gJHtsb33igJMke2hpfTogbWFudMOpbiBlbCBwZXNvIHkgYXB1bnRhIGEgJHtyZXBzfSByZXBzLmA7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICByYXRpb25hbGUgPSByaXIgIT0gbnVsbFxuICAgICAgICAgICAgICAgID8gYEhpY2lzdGUgJHtyZWZXZWlnaHR9a2cgw5cgJHtyZWZSZXBzfSAoUklSICR7cmlyfSk6IG1hbnTDqW4gZWwgcGVzbyB5IGFwdW50YSBhICR7cmVwc30gcmVwcy5gXG4gICAgICAgICAgICAgICAgOiBgSGljaXN0ZSAke3JlZldlaWdodH1rZyDDlyAke3JlZlJlcHN9OiBtYW50w6luIGVsIHBlc28geSBhcHVudGEgYSAke3JlcHN9IHJlcHMuYDtcbiAgICAgICAgfVxuICAgIH1cbiAgICBpZiAod2VpZ2h0IDw9IDAgfHwgcmVwcyA8PSAwKVxuICAgICAgICByZXR1cm4gYWJzdGFpbignaW50ZXInLCAnbm9ucG9zaXRpdmUtcmVzdWx0Jyk7XG4gICAgcmV0dXJuIHsgcmVjb21tZW5kYXRpb246IHsgd2VpZ2h0LCByZXBzLCByYXRpb25hbGUsIGJhc2VkT246IHNlc3Npb25zLmxlbmd0aCwgcGhhc2U6IHJlc29sdmVkUGhhc2UgfSxcbiAgICAgICAgZXhwbGFuYXRpb246IHsgbW9kZTogJ2ludGVyJywgcnVsZSwgcmFuZ2U6IHsgbG8sIGhpIH0sIGhpc3RvcnlDb3VudDogc2Vzc2lvbnMubGVuZ3RoLFxuICAgICAgICAgICAgdXNlZFNlc3Npb25JbmRleDogMCwgcG9zaXRpdmVTZXRDb3VudDogd29ya2luZy5sZW5ndGgsXG4gICAgICAgICAgICByZWZlcmVuY2U6IHsgd2VpZ2h0OiByZWZXZWlnaHQsIHJlcHM6IHJlZlJlcHMsIG1pblJlcHMsIHJpciwgc2V0c0F0V2VpZ2h0OiBzZXRzQXRXZWlnaHQubGVuZ3RoIH0sXG4gICAgICAgICAgICBpbmNyZW1lbnQsIHJhd1dlaWdodDogdG9wU2V0UGFzc2VkIHx8IGFsbEhpdFRvcCA/IHJlZldlaWdodCArIGluY3JlbWVudCA6IHJlZldlaWdodCxcbiAgICAgICAgICAgIHJvdW5kaW5nR3JpZDogdG9wU2V0UGFzc2VkIHx8IGFsbEhpdFRvcCA/IHdlaWdodEdyaWQoaW5jcmVtZW50LCByZWZXZWlnaHQpIDogbnVsbCxcbiAgICAgICAgICAgIHdlaWdodERlbHRhOiB3ZWlnaHQgLSByZWZXZWlnaHQsIHJlc3VsdFdlaWdodDogd2VpZ2h0LFxuICAgICAgICAgICAgbGltaXRhdGlvbnM6IFsnZmlyc3Qtc2Vzc2lvbi1vbmx5JywgJ2NhbGxlci1vcmRlcicsICdjb21wbGV0ZWQtbm90LWZpbHRlcmVkJ10gfSB9O1xufVxuLyoqXG4gKiBBdXRvcnJlZ3VsYWNpw7NuIElOVFJBLXNlc2nDs246IHN1Z2llcmUgbGEgc2lndWllbnRlIHNlcmllIG1pcmFuZG8gVE9EQVMgbGFzXG4gKiBzZXJpZXMgY29tcGxldGFkYXMgSE9ZIGRlbCBtaXNtbyBlamVyY2ljaW8uIFJlcXVpZXJlIFJJUiBlbiBjYWRhIHVuYS5cbiAqIEEgZGlmZXJlbmNpYSBkZSBjb21wdXRlV29ya291dFN1Z2dlc3Rpb24gKGVudHJlIHNlc2lvbmVzKSwgU8ONIHB1ZWRlIGJhamFyIHBlc28uXG4gKlxuICogU2kgbGEgU2VyaWUgMSAoVG9wIFNldCkgc2UgcmVnaXN0cmEgYWwgZmFsbG8gYWJzb2x1dG8gKFJJUiA9PT0gMCAvIFJQRSA9PT0gMTApLFxuICogY2FsY3VsYSBhdXRvbcOhdGljYW1lbnRlIHVuIEJhY2stb2ZmIFNldCAoLTEyLjUlIGRlIHBlc28pIGFwdW50YW5kbyBhbCB0ZWNob1xuICogZGVsIHJhbmdvICgrMSBvICsyIHJlcHMgcmVzcGVjdG8gYWwgVG9wIFNldCkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZU5leHRTZXRGcm9tVG9kYXkoY29tcGxldGVkVG9kYXksIG9wdHNPclRhcmdldFJlcHMgPSB7fSwgbGVnYWN5SW5jcmVtZW50ID0gMi41LCBsZWdhY3lQaGFzZSA9IG51bGwpIHtcbiAgICBpZiAoIWNvbXBsZXRlZFRvZGF5IHx8IGNvbXBsZXRlZFRvZGF5Lmxlbmd0aCA9PT0gMClcbiAgICAgICAgcmV0dXJuIGFic3RhaW4oJ2ludHJhJywgJ2VtcHR5LXRvZGF5Jyk7XG4gICAgbGV0IGxvID0gOCwgaGkgPSAxMiwgaW5jcmVtZW50ID0gMi41O1xuICAgIGxldCBwaGFzZSA9IG51bGw7XG4gICAgaWYgKHR5cGVvZiBvcHRzT3JUYXJnZXRSZXBzID09PSAnc3RyaW5nJykge1xuICAgICAgICBjb25zdCBwYXJzZWQgPSBwYXJzZVJlcFJhbmdlKG9wdHNPclRhcmdldFJlcHMpO1xuICAgICAgICBsbyA9IHBhcnNlZC5sbztcbiAgICAgICAgaGkgPSBwYXJzZWQuaGk7XG4gICAgICAgIGluY3JlbWVudCA9IHR5cGVvZiBsZWdhY3lJbmNyZW1lbnQgPT09ICdudW1iZXInID8gbGVnYWN5SW5jcmVtZW50IDogMi41O1xuICAgICAgICBwaGFzZSA9IChsZWdhY3lQaGFzZSAmJiB0eXBlb2YgbGVnYWN5UGhhc2UgPT09ICdvYmplY3QnKSA/IChsZWdhY3lQaGFzZS5waGFzZSA/PyBudWxsKSA6IChsZWdhY3lQaGFzZSA/PyBudWxsKTtcbiAgICB9XG4gICAgZWxzZSBpZiAob3B0c09yVGFyZ2V0UmVwcyAmJiB0eXBlb2Ygb3B0c09yVGFyZ2V0UmVwcyA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgbG8gPSBvcHRzT3JUYXJnZXRSZXBzLmxvID8/IDg7XG4gICAgICAgIGhpID0gb3B0c09yVGFyZ2V0UmVwcy5oaSA/PyAxMjtcbiAgICAgICAgaW5jcmVtZW50ID0gb3B0c09yVGFyZ2V0UmVwcy5pbmNyZW1lbnQgPz8gMi41O1xuICAgICAgICBwaGFzZSA9IG9wdHNPclRhcmdldFJlcHMucGhhc2UgPz8gbnVsbDtcbiAgICB9XG4gICAgY29uc3Qgc2V0cyA9IGNvbXBsZXRlZFRvZGF5XG4gICAgICAgIC5tYXAocyA9PiAoe1xuICAgICAgICB3ZWlnaHQ6IE51bWJlcihzLndlaWdodCkgfHwgMCxcbiAgICAgICAgcmVwczogTnVtYmVyKHMucmVwcykgfHwgMCxcbiAgICAgICAgcmlyOiBzLnJpciAhPSBudWxsICYmIHMucmlyICE9PSAnJyA/IE51bWJlcihzLnJpcikgOiBudWxsXG4gICAgfSkpXG4gICAgICAgIC5maWx0ZXIocyA9PiBzLndlaWdodCA+IDAgJiYgcy5yZXBzID4gMCk7XG4gICAgaWYgKCFzZXRzLmxlbmd0aClcbiAgICAgICAgcmV0dXJuIGFic3RhaW4oJ2ludHJhJywgJ25vLXBvc2l0aXZlLXdvcmsnKTtcbiAgICAvLyBSSVIgb2JsaWdhdG9yaW8gZW4gVE9EQVMgbGFzIHNlcmllcyBkZSBob3kgdXNhZGFzIHBhcmEgZWwgY8OhbGN1bG9cbiAgICBpZiAoIWFsbEhhdmVLbm93blJpcihzZXRzKSlcbiAgICAgICAgcmV0dXJuIGFic3RhaW4oJ2ludHJhJywgJ21pc3NpbmctZmluaXRlLXJpcicpO1xuICAgIGNvbnN0IGtub3duU2V0cyA9IHNldHM7XG4gICAgY29uc3QgcmFuZ2UgPSBhZGp1c3RSZXBSYW5nZUZvclBoYXNlKGxvLCBoaSwgcGhhc2UpO1xuICAgIGNvbnN0IGFkakxvID0gcmFuZ2UubG87XG4gICAgY29uc3QgYWRqSGkgPSByYW5nZS5oaTtcbiAgICBjb25zdCBsYXN0ID0ga25vd25TZXRzW2tub3duU2V0cy5sZW5ndGggLSAxXTtcbiAgICBjb25zdCBmaXJzdCA9IGtub3duU2V0c1swXTtcbiAgICBjb25zdCBtaW5SaXIgPSBNYXRoLm1pbiguLi5rbm93blNldHMubWFwKHMgPT4gcy5yaXIpKTtcbiAgICBjb25zdCBhdmdSaXIgPSBrbm93blNldHMucmVkdWNlKChhLCBzKSA9PiBhICsgcy5yaXIsIDApIC8gc2V0cy5sZW5ndGg7XG4gICAgY29uc3QgcmlyRHJvcCA9IGZpcnN0LnJpciAtIGxhc3QucmlyO1xuICAgIGNvbnN0IHJlcERyb3AgPSBmaXJzdC5yZXBzIC0gbGFzdC5yZXBzO1xuICAgIGxldCB3ZWlnaHQgPSBsYXN0LndlaWdodDtcbiAgICBsZXQgcmVwcyA9IGxhc3QucmVwcztcbiAgICBsZXQgcmF0aW9uYWxlO1xuICAgIGxldCBydWxlO1xuICAgIGxldCByYXdXZWlnaHQgPSBsYXN0LndlaWdodDtcbiAgICBsZXQgcm91bmRpbmdHcmlkID0gbnVsbDtcbiAgICBpZiAoc2V0cy5sZW5ndGggPT09IDEgJiYgZmlyc3QucmlyIDw9IDApIHtcbiAgICAgICAgcnVsZSA9ICdmaXJzdC1mYWlsdXJlLWJhY2tvZmYnO1xuICAgICAgICAvLyBTZXJpZSAxIChUb3AgU2V0KSBhbCBmYWxsbyBhYnNvbHV0byAoUklSIDAgLyBSUEUgMTApIOKGkiBCYWNrLW9mZiBTZXQgKC0xMi41JSwgZW50cmUgMTAtMTUlKVxuICAgICAgICBjb25zdCByYXdCYWNrb2ZmID0gZmlyc3Qud2VpZ2h0ICogMC44NzU7XG4gICAgICAgIHJhd1dlaWdodCA9IHJhd0JhY2tvZmY7XG4gICAgICAgIHJvdW5kaW5nR3JpZCA9IHdlaWdodEdyaWQoaW5jcmVtZW50LCBmaXJzdC53ZWlnaHQpO1xuICAgICAgICBjb25zdCByb3VuZGVkQmFja29mZiA9IHJvdW5kV29ya291dFdlaWdodChyYXdCYWNrb2ZmLCBpbmNyZW1lbnQsIGZpcnN0LndlaWdodCk7XG4gICAgICAgIHdlaWdodCA9IHJvdW5kZWRCYWNrb2ZmIDwgZmlyc3Qud2VpZ2h0XG4gICAgICAgICAgICA/IE1hdGgubWF4KGluY3JlbWVudCA+IDAgPyBpbmNyZW1lbnQgOiAwLjUsIHJvdW5kZWRCYWNrb2ZmKVxuICAgICAgICAgICAgOiByb3VuZFdvcmtvdXRXZWlnaHQoTWF0aC5tYXgoMC41LCBmaXJzdC53ZWlnaHQgLSBNYXRoLm1heChpbmNyZW1lbnQsIDAuNSkpLCBpbmNyZW1lbnQsIGZpcnN0LndlaWdodCk7XG4gICAgICAgIHJlcHMgPSBmaXJzdC5yZXBzIDwgYWRqSGlcbiAgICAgICAgICAgID8gTWF0aC5taW4oYWRqSGksIE1hdGgubWF4KGFkakxvLCBmaXJzdC5yZXBzICsgMikpXG4gICAgICAgICAgICA6IGZpcnN0LnJlcHMgKyAxO1xuICAgICAgICByYXRpb25hbGUgPSBgVG9wIFNldCBhbCBmYWxsbyAoUklSIDApIOKGkiBCYWNrLW9mZiBTZXQgKC0xMi41JSk6ICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9IHJlcHMuYDtcbiAgICB9XG4gICAgZWxzZSBpZiAobGFzdC5yaXIgPD0gMCB8fCBsYXN0LnJlcHMgPCBhZGpMbykge1xuICAgICAgICBydWxlID0gbGFzdC5yaXIgPD0gMCA/ICdsYXN0LWZhaWx1cmUtc3RlcCcgOiAnYmVsb3ctcmFuZ2Utc3RlcCc7XG4gICAgICAgIHJhd1dlaWdodCA9IE1hdGgubWF4KDAsIGxhc3Qud2VpZ2h0IC0gaW5jcmVtZW50KTtcbiAgICAgICAgcm91bmRpbmdHcmlkID0gd2VpZ2h0R3JpZChpbmNyZW1lbnQsIGxhc3Qud2VpZ2h0KTtcbiAgICAgICAgLy8gU2VyaWUgc3Vic2VjdWVudGUgYWwgZmFsbG8gbyBwb3IgZGViYWpvIGRlbCBzdWVsbyBkZWwgcmFuZ286IGJhamEgdW4gaW5jcmVtZW50b1xuICAgICAgICBjb25zdCBzdGVwcGVkID0gcm91bmRXb3Jrb3V0V2VpZ2h0KE1hdGgubWF4KDAsIGxhc3Qud2VpZ2h0IC0gaW5jcmVtZW50KSwgaW5jcmVtZW50LCBsYXN0LndlaWdodCk7XG4gICAgICAgIHdlaWdodCA9IHN0ZXBwZWQgPCBsYXN0LndlaWdodFxuICAgICAgICAgICAgPyBNYXRoLm1heChpbmNyZW1lbnQgPiAwID8gaW5jcmVtZW50IDogMC41LCBzdGVwcGVkKVxuICAgICAgICAgICAgOiByb3VuZFdvcmtvdXRXZWlnaHQoTWF0aC5tYXgoMC41LCBsYXN0LndlaWdodCAtIE1hdGgubWF4KGluY3JlbWVudCwgMC41KSksIGluY3JlbWVudCwgbGFzdC53ZWlnaHQpO1xuICAgICAgICByZXBzID0gTWF0aC5taW4oYWRqSGksIE1hdGgubWF4KGFkakxvLCBsYXN0LnJlcHMpKTtcbiAgICAgICAgcmF0aW9uYWxlID0gbGFzdC5yaXIgPD0gMFxuICAgICAgICAgICAgPyBgSG95IFJJUiAke2xhc3QucmlyfSBlbiBhbGd1bmEgc2VyaWUg4oaSIGJhamEgYSAke3dlaWdodH0ga2cgw5cgJHtyZXBzfS5gXG4gICAgICAgICAgICA6IGBSZXBzIGJham8gZWwgcmFuZ28gJHthZGpMb33igJMke2FkakhpfSDihpIgYmFqYSBhICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9LmA7XG4gICAgfVxuICAgIGVsc2UgaWYgKGxhc3QucmlyID09PSAxIHx8IHJpckRyb3AgPj0gMiB8fCAocmVwRHJvcCA+PSAyICYmIGxhc3QucmlyIDw9IDIpKSB7XG4gICAgICAgIHJ1bGUgPSAnZmF0aWd1ZS1ob2xkJztcbiAgICAgICAgLy8gRmF0aWdhOiBtaXNtbyBwZXNvLCBubyBlbXB1amFyIHJlcHNcbiAgICAgICAgd2VpZ2h0ID0gbGFzdC53ZWlnaHQ7XG4gICAgICAgIHJlcHMgPSBNYXRoLm1pbihhZGpIaSwgTWF0aC5tYXgoYWRqTG8sIGxhc3QucmVwcykpO1xuICAgICAgICByYXRpb25hbGUgPSBgRmF0aWdhIGRlIGhveSAoUklSIG1pbiAke21pblJpcn0pIOKGkiBtYW50w6luICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9LmA7XG4gICAgfVxuICAgIGVsc2UgaWYgKGF2Z1JpciA+PSAyLjUgJiYgbWluUmlyID49IDIgJiYgbGFzdC5yZXBzID49IGFkakxvKSB7XG4gICAgICAgIHJ1bGUgPSAnY29tZm9ydGFibGUtcmVwcyc7XG4gICAgICAgIC8vIEPDs21vZG86IG1pc21vIHBlc28sICsxLysyIHJlcHMgKGRvYmxlIHByb2dyZXNpw7NuIGludHJhLXNlc2nDs24g4oCUIG5vIGNsb25hciBsYSBzZXJpZSBhbnRlcmlvcilcbiAgICAgICAgd2VpZ2h0ID0gbGFzdC53ZWlnaHQ7XG4gICAgICAgIGNvbnN0IGJ1bXAgPSBhdmdSaXIgPj0gMyA/IDIgOiAxO1xuICAgICAgICByZXBzID0gTWF0aC5taW4oYWRqSGksIGxhc3QucmVwcyArIGJ1bXApO1xuICAgICAgICBpZiAocmVwcyA+IGxhc3QucmVwcykge1xuICAgICAgICAgICAgcmF0aW9uYWxlID0gYFNlcmllcyBkZSBob3kgY8OzbW9kYXMgKFJJUiBtaW4gJHttaW5SaXJ9KSDihpIgJHt3ZWlnaHR9IGtnIMOXICR7cmVwc30gKCske3JlcHMgLSBsYXN0LnJlcHN9IHJlcCkuYDtcbiAgICAgICAgfVxuICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgIC8vIFlhIGVuIGVsIHRlY2hvIGRlbCByYW5nbyBjb24gUklSIGFsdG86IGxhIHN1YmlkYSBkZSBwZXNvIGVzIGVudHJlIHNlc2lvbmVzXG4gICAgICAgICAgICByYXRpb25hbGUgPSBgVGVjaG8gZGVsIHJhbmdvICR7YWRqTG994oCTJHthZGpIaX0gY29uIFJJUiBhbHRvIOKGkiBtYW50w6luICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9OyBsYSBwcsOzeGltYSBzZXNpw7NuIHN1YmUgcGVzby5gO1xuICAgICAgICB9XG4gICAgfVxuICAgIGVsc2Uge1xuICAgICAgICBydWxlID0gJ25ldXRyYWwtaG9sZCc7XG4gICAgICAgIC8vIE5ldXRybyAoUklSIH4yKTogbWlzbW8gcGVzbzsgc2kgYcO6biBubyBsbGVnYXMgYWwgdGVjaG8sIHBpZGUgYWwgbWVub3MgbGFzdC5yZXBzXG4gICAgICAgIHdlaWdodCA9IGxhc3Qud2VpZ2h0O1xuICAgICAgICByZXBzID0gTWF0aC5taW4oYWRqSGksIE1hdGgubWF4KGFkakxvLCBsYXN0LnJlcHMpKTtcbiAgICAgICAgcmF0aW9uYWxlID0gYFNlZ8O6biBzZXJpZXMgZGUgaG95IChSSVIgbWluICR7bWluUmlyfSkg4oaSICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9LmA7XG4gICAgfVxuICAgIGlmICh3ZWlnaHQgPD0gMCB8fCByZXBzIDw9IDApXG4gICAgICAgIHJldHVybiBhYnN0YWluKCdpbnRyYScsICdub25wb3NpdGl2ZS1yZXN1bHQnKTtcbiAgICByZXR1cm4geyByZWNvbW1lbmRhdGlvbjogeyB3ZWlnaHQsIHJlcHMsIHJhdGlvbmFsZSwgcGhhc2UsIHNvdXJjZTogJ2ludHJhJyB9LFxuICAgICAgICBleHBsYW5hdGlvbjogeyBtb2RlOiAnaW50cmEnLCBydWxlLCByYW5nZTogeyBsbzogYWRqTG8sIGhpOiBhZGpIaSB9LCBwb3NpdGl2ZVNldENvdW50OiBzZXRzLmxlbmd0aCxcbiAgICAgICAgICAgIGZpcnN0OiB7IC4uLmZpcnN0IH0sIGxhc3Q6IHsgLi4ubGFzdCB9LCBtaW5SaXIsIGF2Z1JpciwgcmlyRHJvcCwgcmVwRHJvcCxcbiAgICAgICAgICAgIGluY3JlbWVudCwgcmF3V2VpZ2h0LCByb3VuZGluZ0dyaWQsIHJlc3VsdFdlaWdodDogd2VpZ2h0LCB3ZWlnaHREZWx0YTogd2VpZ2h0IC0gbGFzdC53ZWlnaHQsXG4gICAgICAgICAgICBmYWxsYmFja1N0ZXA6IHJvdW5kaW5nR3JpZCAhPSBudWxsICYmIChydWxlID09PSAnZmlyc3QtZmFpbHVyZS1iYWNrb2ZmJ1xuICAgICAgICAgICAgICAgID8gIShyb3VuZFdvcmtvdXRXZWlnaHQocmF3V2VpZ2h0LCBpbmNyZW1lbnQsIGZpcnN0LndlaWdodCkgPCBmaXJzdC53ZWlnaHQpXG4gICAgICAgICAgICAgICAgOiAhKHJvdW5kV29ya291dFdlaWdodChyYXdXZWlnaHQsIGluY3JlbWVudCwgbGFzdC53ZWlnaHQpIDwgbGFzdC53ZWlnaHQpKSxcbiAgICAgICAgICAgIGxpbWl0YXRpb25zOiBbJ2NhbGxlci1vcmRlcicsICdjYWxsZXItY29tcGxldGlvbi1maWx0ZXInLCAncmlyLXJlcXVpcmVkJ10gfSB9O1xufVxuLyoqIFN0YWJsZSBwdWJsaWMgcHJvamVjdGlvbnMuIEV4cGxhbmF0aW9ucyByZW1haW4gaW50ZXJuYWwgYW5kIGFyZSBuZXZlciBhZGRlZFxuICogdG8gVUkgRFRPcywgcGVyc2lzdGVkIHN1Z2dlc3Rpb25zLCBvcGVyYXRpb25zLCByZWNlaXB0cyBvciByZXF1ZXN0IGhhc2hlcy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlV29ya291dFN1Z2dlc3Rpb24oc2Vzc2lvbnMsIHRhcmdldFJlcHMsIGluY3JlbWVudCwgcGhhc2UgPSBudWxsKSB7XG4gICAgcmV0dXJuIGV2YWx1YXRlV29ya291dFN1Z2dlc3Rpb24oc2Vzc2lvbnMsIHRhcmdldFJlcHMsIGluY3JlbWVudCwgcGhhc2UpLnJlY29tbWVuZGF0aW9uO1xufVxuZXhwb3J0IGZ1bmN0aW9uIHN1Z2dlc3ROZXh0U2V0RnJvbVRvZGF5KGNvbXBsZXRlZFRvZGF5LCBvcHRzT3JUYXJnZXRSZXBzID0ge30sIGxlZ2FjeUluY3JlbWVudCA9IDIuNSwgbGVnYWN5UGhhc2UgPSBudWxsKSB7XG4gICAgcmV0dXJuIGV2YWx1YXRlTmV4dFNldEZyb21Ub2RheShjb21wbGV0ZWRUb2RheSwgb3B0c09yVGFyZ2V0UmVwcywgbGVnYWN5SW5jcmVtZW50LCBsZWdhY3lQaGFzZSkucmVjb21tZW5kYXRpb247XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD1zbWFydExvYWRpbmcuanMubWFwIiwiaW1wb3J0IHsgZWZmZWN0aXZlV29ya291dFNldCwgcGFyc2VSZXBSYW5nZSB9IGZyb20gJy4vc21hcnRMb2FkaW5nLmpzJztcbmNvbnN0IENPTU1FUkNJQUxfQ0FCTEVfVU5JVF9LRyA9IDAuNDUzNTkyMzc7XG5jb25zdCBTVEVQX1NNQUxMX0NBQkxFX0tHID0gMi4zO1xuY29uc3QgU1RFUF9NRURfQ0FCTEVfS0cgPSA0LjU7XG5jb25zdCBTVEVQX0xBUkdFX0NBQkxFX0tHID0gNi44O1xuY29uc3QgTUVUUklDX0dZTV9TVEVQUyA9IFsxLCAxLjI1LCAyLCAyLjUsIDMsIDQsIDUsIDYsIDcsIDcuNSwgOCwgMTBdO1xuY29uc3QgTElHSFRfRFVNQkJFTExfT1JfSVNPTEFUSU9OX1JFID0gL21hbmN1ZXJuYXxkdW1iYmVsbHxlbGV2YWNpW2/Ds11uKD86ZXMpP1xccytsYXRlcmFsfGVsZXZcXC5cXHMqbGF0ZXJhbHxwW2HDoV1qYXJvfHZ1ZWxvfGZhY2VcXHMqcHVsbHxjdXJsXFxzKyg/OmRlXFxzKyk/Yltpw61dY2Vwc3xjdXJsXFxzK21hcnRpbGxvfGN1cmxcXHMrY29uY2VudHJhZG98Y3VybFxccytwcmVkaWNhZG9yfHBhdGFkYXxjb3BhfG11W8Oxbl1lY2F8YW50ZWJyYXpvfGVuY29naW1pZW50by9pO1xuY29uc3QgQ0FCTEVfT1JfUFVMTEVZX1JFID0gL3BvbGVhfGNhYmxlfGNydWNlc3xqYWxbb8OzXW58cHVsbFxccypvdmVyfGNvcGF8cm9tcGVjclthw6FdbmVvc3xleHRlbnNpW2/Ds11uXFxzKyg/OmRlXFxzKyk/dHJbacOtXWNlcHN8ZWxldi4qbGF0ZXJhbC9pO1xuY29uc3QgQkFSQkVMTF9PUl9IRUFWWV9NQUNISU5FX1JFID0gL2JhcnJhfGJhcmJlbGx8c2VudGFkaWxsYXxwcmVzc1xccytkZVxccytiYW5jYXxiYW5jYXxwZXNvXFxzK211ZXJ0b3xkZWFkbGlmdHxoaXBcXHMqdGhydXN0fHByZW5zYXxoYWNrfHNtaXRofGhhbW1lcnxleHRlbnNpW2/Ds11uXFxzK2RlXFxzK2N1W2HDoV18ZmVtb3JhbHxhZHVjdG9yZXN8cmVtb1xccyttW2HDoV1xdWluYXxyZW1vXFxzK2NvblxccytiYXJyYS9pO1xuZnVuY3Rpb24gcm91bmQxKG4pIHtcbiAgICByZXR1cm4gTWF0aC5yb3VuZChuICogMTApIC8gMTA7XG59XG5mdW5jdGlvbiByb3VuZDIobikge1xuICAgIHJldHVybiBNYXRoLnJvdW5kKG4gKiAxMDApIC8gMTAwO1xufVxuZnVuY3Rpb24gaXNEZWNpbWFsQ2FibGVTdGVwKHN0ZXApIHtcbiAgICByZXR1cm4gTWF0aC5hYnMoc3RlcCAtIFNURVBfU01BTExfQ0FCTEVfS0cpIDw9IDAuMDhcbiAgICAgICAgfHwgTWF0aC5hYnMoc3RlcCAtIDIuMjcpIDw9IDAuMDVcbiAgICAgICAgfHwgTWF0aC5hYnMoc3RlcCAtIFNURVBfTUVEX0NBQkxFX0tHKSA8PSAwLjA4XG4gICAgICAgIHx8IE1hdGguYWJzKHN0ZXAgLSA0LjU0KSA8PSAwLjA1XG4gICAgICAgIHx8IE1hdGguYWJzKHN0ZXAgLSBTVEVQX0xBUkdFX0NBQkxFX0tHKSA8PSAwLjA4O1xufVxuLyoqXG4gKiBEZXRlY3RhIHBsYWNhcyBjb21lcmNpYWxlcyBldGlxdWV0YWRhcyBlbiBrZyBjb24gZGVjaW1hbGVzIGRlIGbDoWJyaWNhXG4gKiAoMi4zLCA0LjUsIDYuOCwgOS4xLCAxMS4zLCAxMy42LCAxNS45LCAxOC4xLCAyMC40LCAyMi43IGtnLi4uKS5cbiAqL1xuZnVuY3Rpb24gbG9va3NMaWtlRGVjaW1hbENhYmxlUGxhdGUod2VpZ2h0KSB7XG4gICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUod2VpZ2h0KSB8fCB3ZWlnaHQgPD0gMClcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHVuaXRzID0gd2VpZ2h0IC8gQ09NTUVSQ0lBTF9DQUJMRV9VTklUX0tHO1xuICAgIGNvbnN0IG5lYXJlc3Q1ID0gTWF0aC5yb3VuZCh1bml0cyAvIDUpICogNTtcbiAgICBpZiAobmVhcmVzdDUgPD0gMClcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGV4cGVjdGVkS2cgPSBuZWFyZXN0NSAqIENPTU1FUkNJQUxfQ0FCTEVfVU5JVF9LRztcbiAgICBjb25zdCBmcmFjID0gTWF0aC5hYnMod2VpZ2h0IC0gTWF0aC5yb3VuZCh3ZWlnaHQpKTtcbiAgICBjb25zdCBpc05vdEludGVnZXJPckhhbGYgPSBmcmFjID4gMC4wNSAmJiBNYXRoLmFicyhmcmFjIC0gMC41KSA+IDAuMDU7XG4gICAgcmV0dXJuIGlzTm90SW50ZWdlck9ySGFsZiAmJiBNYXRoLmFicyh3ZWlnaHQgLSBleHBlY3RlZEtnKSA8PSAwLjIyO1xufVxuZnVuY3Rpb24gc25hcERlY2ltYWxDYWJsZVBsYXRlKHRhcmdldEtnKSB7XG4gICAgY29uc3QgdW5pdHMgPSB0YXJnZXRLZyAvIENPTU1FUkNJQUxfQ0FCTEVfVU5JVF9LRztcbiAgICBjb25zdCBuZWFyZXN0NSA9IE1hdGgubWF4KDUsIE1hdGgucm91bmQodW5pdHMgLyA1KSAqIDUpO1xuICAgIHJldHVybiByb3VuZDEobmVhcmVzdDUgKiBDT01NRVJDSUFMX0NBQkxFX1VOSVRfS0cpO1xufVxuZnVuY3Rpb24gY2xlYW5QaGFzZShwaGFzZSkge1xuICAgIGlmICghcGhhc2UpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGlmICh0eXBlb2YgcGhhc2UgPT09ICdvYmplY3QnKVxuICAgICAgICByZXR1cm4gcGhhc2UucGhhc2UgPz8gbnVsbDtcbiAgICByZXR1cm4gcGhhc2U7XG59XG5mdW5jdGlvbiBwYXJzZVRpbWVzdGFtcCh2YWx1ZSkge1xuICAgIGlmICh2YWx1ZSA9PSBudWxsKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBtcyA9IHZhbHVlIGluc3RhbmNlb2YgRGF0ZSA/IHZhbHVlLmdldFRpbWUoKSA6IHR5cGVvZiB2YWx1ZSA9PT0gJ251bWJlcicgPyB2YWx1ZSA6IERhdGUucGFyc2UodmFsdWUpO1xuICAgIHJldHVybiBOdW1iZXIuaXNGaW5pdGUobXMpID8gbXMgOiBudWxsO1xufVxuZnVuY3Rpb24gZGF5c0JldHdlZW4ob2xkZXIsIG5ld2VyKSB7XG4gICAgY29uc3QgYSA9IHBhcnNlVGltZXN0YW1wKG9sZGVyKTtcbiAgICBjb25zdCBiID0gcGFyc2VUaW1lc3RhbXAobmV3ZXIpO1xuICAgIGlmIChhID09IG51bGwgfHwgYiA9PSBudWxsKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcigoYiAtIGEpIC8gKDI0ICogNjAgKiA2MCAqIDEwMDApKSk7XG59XG5mdW5jdGlvbiBzbmFwVG9TdGFuZGFyZFN0ZXAoZGlmZiwgaXNEZWNpbWFsQ2FibGVTdGFjaykge1xuICAgIC8vIFNvbG8gYWNlcHRhciBzYWx0b3MgZGVjaW1hbGVzIGRlIHBvbGVhIGNvbWVyY2lhbCAoMi4zLCA0LjUsIDYuOCBrZykgY3VhbmRvXG4gICAgLy8gZWwgaGlzdG9yaWFsIHVzYSBwbGFjYXMgaW1wcmVzYXMgY29uIGVzYSBzZXJpZSBkZWNpbWFsIGVuIGtnOyBlbiBtw6FxdWluYXNcbiAgICAvLyBjb24gcGxhY2FzIGVudGVyYXMgeSBwZXNhIG1hZ27DqXRpY2EgKCsyLjMga2cpIHByZXNlcnZhbW9zIGVsIHNhbHRvIGJhc2UgKDQsIDUsIDcga2cpLlxuICAgIGlmIChpc0RlY2ltYWxDYWJsZVN0YWNrKSB7XG4gICAgICAgIGlmIChNYXRoLmFicyhkaWZmIC0gU1RFUF9TTUFMTF9DQUJMRV9LRykgPD0gMC4yKVxuICAgICAgICAgICAgcmV0dXJuIFNURVBfU01BTExfQ0FCTEVfS0c7XG4gICAgICAgIGlmIChNYXRoLmFicyhkaWZmIC0gU1RFUF9NRURfQ0FCTEVfS0cpIDw9IDAuMjUpXG4gICAgICAgICAgICByZXR1cm4gU1RFUF9NRURfQ0FCTEVfS0c7XG4gICAgICAgIGlmIChNYXRoLmFicyhkaWZmIC0gU1RFUF9MQVJHRV9DQUJMRV9LRykgPD0gMC4xNilcbiAgICAgICAgICAgIHJldHVybiBTVEVQX0xBUkdFX0NBQkxFX0tHO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGNhbmRpZGF0ZSBvZiBNRVRSSUNfR1lNX1NURVBTKSB7XG4gICAgICAgIGlmIChNYXRoLmFicyhkaWZmIC0gY2FuZGlkYXRlKSA8PSAwLjE1KVxuICAgICAgICAgICAgcmV0dXJuIGNhbmRpZGF0ZTtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG59XG5mdW5jdGlvbiBhbmFseXplSGlzdG9yeUxvYWRzKHNlc3Npb25zKSB7XG4gICAgaWYgKCFzZXNzaW9ucyB8fCBzZXNzaW9ucy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgcmV0dXJuIHsgc3RlcDogbnVsbCwgb2JzZXJ2ZWRMb2FkczogW10sIGlzRGVjaW1hbENhYmxlU3RhY2s6IGZhbHNlIH07XG4gICAgfVxuICAgIGNvbnN0IHdlaWdodEZyZXEgPSBuZXcgTWFwKCk7XG4gICAgY29uc3QgcmVjZW50U2Vzc2lvblRvcHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHNlc3Npb24gb2Ygc2Vzc2lvbnMuc2xpY2UoMCwgMjApKSB7XG4gICAgICAgIGxldCBzZXNzTWF4ID0gMDtcbiAgICAgICAgZm9yIChjb25zdCByYXcgb2Ygc2Vzc2lvbj8uc2V0cyA/PyBbXSkge1xuICAgICAgICAgICAgY29uc3QgZWZmID0gZWZmZWN0aXZlV29ya291dFNldChyYXcpO1xuICAgICAgICAgICAgaWYgKGVmZi53ZWlnaHQgPiAwICYmIGVmZi5yZXBzID4gMCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHcgPSByb3VuZDIoZWZmLndlaWdodCk7XG4gICAgICAgICAgICAgICAgd2VpZ2h0RnJlcS5zZXQodywgKHdlaWdodEZyZXEuZ2V0KHcpID8/IDApICsgMSk7XG4gICAgICAgICAgICAgICAgaWYgKHcgPiBzZXNzTWF4KVxuICAgICAgICAgICAgICAgICAgICBzZXNzTWF4ID0gdztcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAoc2Vzc01heCA+IDApXG4gICAgICAgICAgICByZWNlbnRTZXNzaW9uVG9wcy5wdXNoKHNlc3NNYXgpO1xuICAgIH1cbiAgICBpZiAod2VpZ2h0RnJlcS5zaXplID09PSAwKSB7XG4gICAgICAgIHJldHVybiB7IHN0ZXA6IG51bGwsIG9ic2VydmVkTG9hZHM6IFtdLCBpc0RlY2ltYWxDYWJsZVN0YWNrOiBmYWxzZSB9O1xuICAgIH1cbiAgICBjb25zdCBhbGxVbmlxdWUgPSBbLi4ud2VpZ2h0RnJlcS5rZXlzKCldLnNvcnQoKGEsIGIpID0+IGEgLSBiKTtcbiAgICBjb25zdCBtYXhXID0gYWxsVW5pcXVlW2FsbFVuaXF1ZS5sZW5ndGggLSAxXTtcbiAgICAvLyBQbGFjYXMgcmVhbGVzIG9ic2VydmFkYXMgZGVsIGVxdWlwbyAoPj0gMjUlIGRlbCBtw6F4aW1vIHBhcmEgaW5jbHVpciBiYWNrLW9mZnMgcmVhbGVzKVxuICAgIGNvbnN0IG9ic2VydmVkTG9hZHMgPSBhbGxVbmlxdWUuZmlsdGVyKHcgPT4gdyA+PSBtYXhXICogMC4yNSk7XG4gICAgLy8gRGV0ZWN0YXIgc2kgZXN0YSBwb2xlYSB1c2EgcGxhY2FzIGNvbiBpbmNyZW1lbnRvcyBkZWNpbWFsZXMgZW4ga2cgKDIuMywgNC41LCA2LjgsIDkuMSwgMTEuMy4uLilcbiAgICBsZXQgZGVjaW1hbFBsYXRlSGl0cyA9IDA7XG4gICAgbGV0IHRvdGFsV2VpZ2h0SGl0cyA9IDA7XG4gICAgZm9yIChjb25zdCBbdywgZnJlcV0gb2Ygd2VpZ2h0RnJlcS5lbnRyaWVzKCkpIHtcbiAgICAgICAgdG90YWxXZWlnaHRIaXRzICs9IGZyZXE7XG4gICAgICAgIGlmIChsb29rc0xpa2VEZWNpbWFsQ2FibGVQbGF0ZSh3KSlcbiAgICAgICAgICAgIGRlY2ltYWxQbGF0ZUhpdHMgKz0gZnJlcTtcbiAgICB9XG4gICAgY29uc3QgaXNEZWNpbWFsQ2FibGVTdGFjayA9IHRvdGFsV2VpZ2h0SGl0cyA+PSAyICYmIGRlY2ltYWxQbGF0ZUhpdHMgLyB0b3RhbFdlaWdodEhpdHMgPj0gMC40NTtcbiAgICAvLyBQYXJhIGluZmVyaXIgZWwgc2FsdG8gcHJpbmNpcGFsLCBlbmZvY2Fyc2UgZW4gcGVzb3MgZGUgdHJhYmFqbyAoPj0gNTAlIGRlbCBtw6F4aW1vKS5cbiAgICAvLyBFbiBtw6FxdWluYXMgY29uIHBsYWNhcyBlbnRlcmFzIHkgcGVzYSBhZGljaW9uYWwgKCsyLjMga2cpLCBhaXNsYXIgbGFzIHBsYWNhcyBiYXNlXG4gICAgLy8gcGFyYSBxdWUgdW4gKzIuMyBpbnRlcm1lZGlvIChlai4gNzUuMyBlbnRyZSA3MyB5IDgwKSBubyBvY3VsdGUgZWwgc2FsdG8gcmVhbCBkZSA3IGtnIG8gNCBrZy5cbiAgICBjb25zdCByYXdXb3JraW5nID0gYWxsVW5pcXVlLmZpbHRlcih3ID0+IHcgPj0gbWF4VyAqIDAuNSk7XG4gICAgY29uc3QgbWV0cmljQmFzZVdvcmtpbmcgPSAhaXNEZWNpbWFsQ2FibGVTdGFja1xuICAgICAgICA/IHJhd1dvcmtpbmcuZmlsdGVyKHcgPT4gTWF0aC5hYnModyAtIE1hdGgucm91bmQodykpIDw9IDAuMDUgfHwgTWF0aC5hYnMoKHcgKiAyKSAlIDIgLSAxKSA8PSAwLjA1KVxuICAgICAgICA6IFtdO1xuICAgIGNvbnN0IHdvcmtpbmdXZWlnaHRzID0gbWV0cmljQmFzZVdvcmtpbmcubGVuZ3RoID49IDIgJiYgbWV0cmljQmFzZVdvcmtpbmcubGVuZ3RoID49IHJhd1dvcmtpbmcubGVuZ3RoICogMC41XG4gICAgICAgID8gbWV0cmljQmFzZVdvcmtpbmdcbiAgICAgICAgOiByYXdXb3JraW5nO1xuICAgIGlmICh3b3JraW5nV2VpZ2h0cy5sZW5ndGggPCAyKSB7XG4gICAgICAgIHJldHVybiB7IHN0ZXA6IGlzRGVjaW1hbENhYmxlU3RhY2sgPyBTVEVQX1NNQUxMX0NBQkxFX0tHIDogbnVsbCwgb2JzZXJ2ZWRMb2FkcywgaXNEZWNpbWFsQ2FibGVTdGFjayB9O1xuICAgIH1cbiAgICAvLyBQb25kZXJhciBjYWRhIGRpZmVyZW5jaWEgZW50cmUgcGxhY2FzIGNvbnNlY3V0aXZhcyBwb3IgbGEgZnJlY3VlbmNpYSByZWFsIGRlIHVzb1xuICAgIC8vIChhc8OtIHVuYSBzb2xhIHNlc2nDs24gcmFyYSBjb24gMTM3LjUga2cgbm8gdmVuY2UgYSAxMCBzZXNpb25lcyB1c2FuZG8gc2FsdG9zIGRlIDEwIGtnKS5cbiAgICBjb25zdCBzY29yZXMgPSBuZXcgTWFwKCk7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCB3b3JraW5nV2VpZ2h0cy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCB3UHJldiA9IHdvcmtpbmdXZWlnaHRzW2kgLSAxXTtcbiAgICAgICAgY29uc3Qgd0N1cnIgPSB3b3JraW5nV2VpZ2h0c1tpXTtcbiAgICAgICAgY29uc3QgZGlmZiA9IHJvdW5kMih3Q3VyciAtIHdQcmV2KTtcbiAgICAgICAgaWYgKGRpZmYgPCAwLjggfHwgZGlmZiA+IDE1KVxuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgIGNvbnN0IHNuYXBwZWQgPSBzbmFwVG9TdGFuZGFyZFN0ZXAoZGlmZiwgaXNEZWNpbWFsQ2FibGVTdGFjayk7XG4gICAgICAgIGlmIChzbmFwcGVkICE9IG51bGwpIHtcbiAgICAgICAgICAgIGNvbnN0IHBhaXJTdXBwb3J0ID0gTWF0aC5taW4od2VpZ2h0RnJlcS5nZXQod1ByZXYpID8/IDEsIHdlaWdodEZyZXEuZ2V0KHdDdXJyKSA/PyAxKTtcbiAgICAgICAgICAgIGNvbnN0IHNjb3JlID0gMSArIE1hdGgubWluKDMsIHBhaXJTdXBwb3J0KSAqIDAuNTtcbiAgICAgICAgICAgIHNjb3Jlcy5zZXQoc25hcHBlZCwgKHNjb3Jlcy5nZXQoc25hcHBlZCkgPz8gMCkgKyBzY29yZSk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgaWYgKGlzRGVjaW1hbENhYmxlU3RhY2sgJiYgc2NvcmVzLmhhcyhTVEVQX1NNQUxMX0NBQkxFX0tHKSkge1xuICAgICAgICBzY29yZXMuc2V0KFNURVBfU01BTExfQ0FCTEVfS0csIChzY29yZXMuZ2V0KFNURVBfU01BTExfQ0FCTEVfS0cpID8/IDApICsgMS4yKTtcbiAgICB9XG4gICAgaWYgKHNjb3Jlcy5zaXplID09PSAwKSB7XG4gICAgICAgIHJldHVybiB7IHN0ZXA6IGlzRGVjaW1hbENhYmxlU3RhY2sgPyBTVEVQX1NNQUxMX0NBQkxFX0tHIDogbnVsbCwgb2JzZXJ2ZWRMb2FkcywgaXNEZWNpbWFsQ2FibGVTdGFjayB9O1xuICAgIH1cbiAgICBsZXQgYmVzdFN0ZXAgPSBudWxsO1xuICAgIGxldCBiZXN0U2NvcmUgPSAtMTtcbiAgICBmb3IgKGNvbnN0IFtzdGVwLCBzY29yZV0gb2Ygc2NvcmVzLmVudHJpZXMoKSkge1xuICAgICAgICBpZiAoc2NvcmUgPiBiZXN0U2NvcmUgKyAwLjAxIHx8IChNYXRoLmFicyhzY29yZSAtIGJlc3RTY29yZSkgPD0gMC4wMSAmJiBiZXN0U3RlcCAhPSBudWxsICYmIHN0ZXAgPCBiZXN0U3RlcCkpIHtcbiAgICAgICAgICAgIGJlc3RTY29yZSA9IHNjb3JlO1xuICAgICAgICAgICAgYmVzdFN0ZXAgPSBzdGVwO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJldHVybiB7XG4gICAgICAgIHN0ZXA6IGJlc3RTdGVwLFxuICAgICAgICBvYnNlcnZlZExvYWRzLFxuICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBpc0RlY2ltYWxDYWJsZVN0YWNrIHx8IChiZXN0U3RlcCAhPSBudWxsICYmIGlzRGVjaW1hbENhYmxlU3RlcChiZXN0U3RlcCkpLFxuICAgIH07XG59XG5leHBvcnQgZnVuY3Rpb24gcmVzb2x2ZUV4ZXJjaXNlTG9hZFN0ZXAocGFyYW1zKSB7XG4gICAgY29uc3QgeyBleGVyY2lzZU5hbWUgPSAnJywgY29uZmlnLCBzZXNzaW9ucywgY3VycmVudFdlaWdodCB9ID0gcGFyYW1zO1xuICAgIGNvbnN0IHJhd0xvYWRzID0gQXJyYXkuaXNBcnJheShjb25maWc/LmF2YWlsYWJsZUxvYWRzKVxuICAgICAgICA/IFsuLi5uZXcgU2V0KGNvbmZpZy5hdmFpbGFibGVMb2Fkcy5tYXAoTnVtYmVyKS5maWx0ZXIobiA9PiBOdW1iZXIuaXNGaW5pdGUobikgJiYgbiA+IDApLm1hcChyb3VuZDIpKV0uc29ydCgoYSwgYikgPT4gYSAtIGIpXG4gICAgICAgIDogW107XG4gICAgaWYgKHJhd0xvYWRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgZGlmZnMgPSBbXTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCByYXdMb2Fkcy5sZW5ndGg7IGkrKylcbiAgICAgICAgICAgIGRpZmZzLnB1c2gocm91bmQyKHJhd0xvYWRzW2ldIC0gcmF3TG9hZHNbaSAtIDFdKSk7XG4gICAgICAgIGNvbnN0IGZhbGxiYWNrSW5jID0gY29uZmlnPy5pbmNyZW1lbnQgIT0gbnVsbCAmJiBOdW1iZXIuaXNGaW5pdGUoY29uZmlnLmluY3JlbWVudCkgJiYgY29uZmlnLmluY3JlbWVudCA+IDBcbiAgICAgICAgICAgID8gcm91bmQyKGNvbmZpZy5pbmNyZW1lbnQpXG4gICAgICAgICAgICA6IDU7XG4gICAgICAgIGNvbnN0IG1lZGlhblN0ZXAgPSBkaWZmcy5sZW5ndGggPiAwXG4gICAgICAgICAgICA/IGRpZmZzLnNvcnQoKGEsIGIpID0+IGEgLSBiKVtNYXRoLmZsb29yKGRpZmZzLmxlbmd0aCAvIDIpXVxuICAgICAgICAgICAgOiBmYWxsYmFja0luYztcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHN0ZXA6IG1lZGlhblN0ZXAsXG4gICAgICAgICAgICBzb3VyY2U6ICdhdmFpbGFibGUtbG9hZHMnLFxuICAgICAgICAgICAgYXZhaWxhYmxlTG9hZHM6IHJhd0xvYWRzLFxuICAgICAgICAgICAgb2JzZXJ2ZWRMb2FkczogcmF3TG9hZHMsXG4gICAgICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBpc0RlY2ltYWxDYWJsZVN0ZXAobWVkaWFuU3RlcCksXG4gICAgICAgIH07XG4gICAgfVxuICAgIGNvbnN0IGhpc3RvcnkgPSBhbmFseXplSGlzdG9yeUxvYWRzKHNlc3Npb25zKTtcbiAgICBpZiAoY29uZmlnPy5pbmNyZW1lbnQgIT0gbnVsbCAmJiBOdW1iZXIuaXNGaW5pdGUoY29uZmlnLmluY3JlbWVudCkgJiYgY29uZmlnLmluY3JlbWVudCA+IDApIHtcbiAgICAgICAgY29uc3QgaW5jID0gcm91bmQyKGNvbmZpZy5pbmNyZW1lbnQpO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgc3RlcDogaW5jLFxuICAgICAgICAgICAgc291cmNlOiAnY29uZmlndXJlZCcsXG4gICAgICAgICAgICBhdmFpbGFibGVMb2FkczogW10sXG4gICAgICAgICAgICBvYnNlcnZlZExvYWRzOiBoaXN0b3J5Lm9ic2VydmVkTG9hZHMsXG4gICAgICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBpc0RlY2ltYWxDYWJsZVN0ZXAoaW5jKSxcbiAgICAgICAgfTtcbiAgICB9XG4gICAgaWYgKGhpc3Rvcnkuc3RlcCAhPSBudWxsKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBzdGVwOiBoaXN0b3J5LnN0ZXAsXG4gICAgICAgICAgICBzb3VyY2U6ICdoaXN0b3J5LWluZmVycmVkJyxcbiAgICAgICAgICAgIGF2YWlsYWJsZUxvYWRzOiBbXSxcbiAgICAgICAgICAgIG9ic2VydmVkTG9hZHM6IGhpc3Rvcnkub2JzZXJ2ZWRMb2FkcyxcbiAgICAgICAgICAgIGlzRGVjaW1hbENhYmxlU3RhY2s6IGhpc3RvcnkuaXNEZWNpbWFsQ2FibGVTdGFjayxcbiAgICAgICAgfTtcbiAgICB9XG4gICAgY29uc3QgZXF1aXAgPSAoY29uZmlnPy5lcXVpcG1lbnQgfHwgJycpLnRvTG93ZXJDYXNlKCk7XG4gICAgY29uc3QgZXhwbGljaXREdW1iYmVsbCA9IC9cXGIoZHVtYmJlbGx8bWFuY3Vlcm5hKVxcYi8udGVzdChlcXVpcCk7XG4gICAgY29uc3QgZXhwbGljaXRDYWJsZSA9IC9cXGIoY2FibGV8cG9sZWF8cHVsbGV5KVxcYi8udGVzdChlcXVpcCk7XG4gICAgY29uc3QgZXhwbGljaXRCYXJiZWxsT3JNYWNoaW5lID0gL1xcYihiYXJiZWxsfGJhcnJhfG1hY2hpbmV8bVthw6FdcXVpbmF8c21pdGh8aGFtbWVyfHBsYXRlKVxcYi8udGVzdChlcXVpcCk7XG4gICAgY29uc3QgaGFzRXhwbGljaXROYW1lQ2FibGUgPSAvXFxiKHBvbGVhfGNhYmxlfHB1bGxleXxqYWxbb8OzXW58cHVsbGRvd258cHVsbFxccypvdmVyfGNydWNlc3xmYWNlXFxzKnB1bGwpXFxiL2kudGVzdChleGVyY2lzZU5hbWUpO1xuICAgIGNvbnN0IGhhc0R1bWJiZWxsTmFtZSA9IC9cXGIobWFuY3Vlcm5hfG1hbmN1ZXJuYXN8ZHVtYmJlbGx8ZGIpXFxiL2kudGVzdChleGVyY2lzZU5hbWUpO1xuICAgIGNvbnN0IGlzQ2FibGUgPSBleHBsaWNpdENhYmxlIHx8ICghZXhwbGljaXREdW1iYmVsbCAmJiAhZXhwbGljaXRCYXJiZWxsT3JNYWNoaW5lICYmIChoYXNFeHBsaWNpdE5hbWVDYWJsZSB8fCAoIWhhc0R1bWJiZWxsTmFtZSAmJiBDQUJMRV9PUl9QVUxMRVlfUkUudGVzdChleGVyY2lzZU5hbWUpKSkpO1xuICAgIGNvbnN0IGlzRHVtYmJlbGwgPSBleHBsaWNpdER1bWJiZWxsXG4gICAgICAgIHx8ICghZXhwbGljaXRDYWJsZSAmJiAhZXhwbGljaXRCYXJiZWxsT3JNYWNoaW5lICYmIChoYXNEdW1iYmVsbE5hbWUgfHwgKExJR0hUX0RVTUJCRUxMX09SX0lTT0xBVElPTl9SRS50ZXN0KGV4ZXJjaXNlTmFtZSkgJiYgIUJBUkJFTExfT1JfSEVBVllfTUFDSElORV9SRS50ZXN0KGV4ZXJjaXNlTmFtZSkgJiYgIWlzQ2FibGUpKSk7XG4gICAgY29uc3QgcmVmV2VpZ2h0ID0gY3VycmVudFdlaWdodCAhPSBudWxsICYmIGN1cnJlbnRXZWlnaHQgPiAwXG4gICAgICAgID8gY3VycmVudFdlaWdodFxuICAgICAgICA6IGhpc3Rvcnkub2JzZXJ2ZWRMb2Fkcy5sZW5ndGggPiAwXG4gICAgICAgICAgICA/IGhpc3Rvcnkub2JzZXJ2ZWRMb2Fkc1toaXN0b3J5Lm9ic2VydmVkTG9hZHMubGVuZ3RoIC0gMV1cbiAgICAgICAgICAgIDogbnVsbDtcbiAgICBjb25zdCBoYXNIYWxmS2cgPSByZWZXZWlnaHQgIT0gbnVsbCAmJiBNYXRoLmFicygocmVmV2VpZ2h0ICogMikgJSAyIC0gMSkgPCAwLjA1O1xuICAgIGNvbnN0IGlzRGVjaW1hbEN1cnJlbnQgPSByZWZXZWlnaHQgIT0gbnVsbCAmJiBsb29rc0xpa2VEZWNpbWFsQ2FibGVQbGF0ZShyZWZXZWlnaHQpO1xuICAgIGlmIChpc0NhYmxlICYmIChpc0RlY2ltYWxDdXJyZW50IHx8IChyZWZXZWlnaHQgIT0gbnVsbCAmJiByZWZXZWlnaHQgPD0gMzUpKSkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgc3RlcDogaXNEZWNpbWFsQ3VycmVudCA/IFNURVBfU01BTExfQ0FCTEVfS0cgOiAyLjUsXG4gICAgICAgICAgICBzb3VyY2U6ICdlcXVpcG1lbnQtZGVmYXVsdCcsXG4gICAgICAgICAgICBhdmFpbGFibGVMb2FkczogW10sXG4gICAgICAgICAgICBvYnNlcnZlZExvYWRzOiBoaXN0b3J5Lm9ic2VydmVkTG9hZHMsXG4gICAgICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBpc0RlY2ltYWxDdXJyZW50LFxuICAgICAgICB9O1xuICAgIH1cbiAgICBpZiAoaXNEdW1iYmVsbCB8fCAocmVmV2VpZ2h0ICE9IG51bGwgJiYgcmVmV2VpZ2h0IDwgMjAgJiYgIUJBUkJFTExfT1JfSEVBVllfTUFDSElORV9SRS50ZXN0KGV4ZXJjaXNlTmFtZSkpKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBzdGVwOiBpc0RlY2ltYWxDdXJyZW50ID8gU1RFUF9TTUFMTF9DQUJMRV9LRyA6IGhhc0hhbGZLZyA/IDIuNSA6IDIsXG4gICAgICAgICAgICBzb3VyY2U6ICdlcXVpcG1lbnQtZGVmYXVsdCcsXG4gICAgICAgICAgICBhdmFpbGFibGVMb2FkczogW10sXG4gICAgICAgICAgICBvYnNlcnZlZExvYWRzOiBoaXN0b3J5Lm9ic2VydmVkTG9hZHMsXG4gICAgICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBpc0RlY2ltYWxDdXJyZW50LFxuICAgICAgICB9O1xuICAgIH1cbiAgICAvLyBHaW1uYXNpbyBjb21lcmNpYWw6IGJhcnJhIGNvbiBkaXNjb3MgbcOtbmltb3MgZGUgMi41IGtnIMOXIDIgbGFkb3MgPSA1IGtnLFxuICAgIC8vIHkgYmFzZSBpbmljaWFsIGRlIDUga2cgcGFyYSBtw6FxdWluYXMvcG9sZWFzIHBlc2FkYXMgaGFzdGEgY29uZmlndXJhciA0Lzcga2cgbyBpbmZlcmlybG8gZGVsIGhpc3RvcmlhbC5cbiAgICByZXR1cm4ge1xuICAgICAgICBzdGVwOiA1LFxuICAgICAgICBzb3VyY2U6ICdlcXVpcG1lbnQtZGVmYXVsdCcsXG4gICAgICAgIGF2YWlsYWJsZUxvYWRzOiBbXSxcbiAgICAgICAgb2JzZXJ2ZWRMb2FkczogaGlzdG9yeS5vYnNlcnZlZExvYWRzLFxuICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBmYWxzZSxcbiAgICB9O1xufVxuLyoqXG4gKiBCdXNjYSB1bmEgcGxhY2EgcHJldmlhbWVudGUgb2JzZXJ2YWRhIGVuIGVsIGhpc3RvcmlhbCByZWFsIGRlbCBlcXVpcG9cbiAqIGN1YW5kbyBlbCB1c3VhcmlvIG5vIGNvbmZpZ3Vyw7MgYGF2YWlsYWJsZUxvYWRzYCBtYW51YWxlcywgZXZpdGFuZG8gc3VnZXJpclxuICogcGVzb3MgZmFudGFzbWEgY29tbyBgNTQuMyBrZ2AgbyBgOC42IGtnYCBjdWFuZG8geWEgdXPDsyBgNTQga2dgIHUgYDExLjMga2dgLlxuICovXG5mdW5jdGlvbiBmaW5kT2JzZXJ2ZWROZWlnaGJvcihjdXJyZW50LCBkaXJlY3Rpb24sIHJlc29sdmVkKSB7XG4gICAgLy8gU2kgZWwgdXN1YXJpbyBjb25maWd1csOzIGV4cGzDrWNpdGFtZW50ZSBgaW5jcmVtZW50YCwgcmVzcGV0YXIgZXNlIHNhbHRvIGV4YWN0byBzYWx2byBxdWUgY29pbmNpZGEgY29uIHBsYWNhIG9ic2VydmFkYSBjZXJjYW5hXG4gICAgaWYgKHJlc29sdmVkLnNvdXJjZSA9PT0gJ2NvbmZpZ3VyZWQnKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBvYnNlcnZlZCA9IHJlc29sdmVkLm9ic2VydmVkTG9hZHM7XG4gICAgaWYgKCFvYnNlcnZlZCB8fCBvYnNlcnZlZC5sZW5ndGggPCAyKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBtaW5EZWx0YSA9IE1hdGgubWF4KDAuOCwgcmVzb2x2ZWQuc3RlcCAqIDAuNDUpO1xuICAgIGNvbnN0IG1heERlbHRhID0gTWF0aC5tYXgocmVzb2x2ZWQuc3RlcCAqIDEuNDUsIHJlc29sdmVkLnN0ZXAgKyAyLjUpO1xuICAgIGlmIChkaXJlY3Rpb24gPT09ICd1cCcpIHtcbiAgICAgICAgY29uc3QgY2FuZGlkYXRlcyA9IG9ic2VydmVkLmZpbHRlcih3ID0+IHcgLSBjdXJyZW50ID49IG1pbkRlbHRhICYmIHcgLSBjdXJyZW50IDw9IG1heERlbHRhKTtcbiAgICAgICAgaWYgKCFjYW5kaWRhdGVzLmxlbmd0aClcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICByZXR1cm4gY2FuZGlkYXRlcy5yZWR1Y2UoKGJlc3QsIHcpID0+IChNYXRoLmFicygodyAtIGN1cnJlbnQpIC0gcmVzb2x2ZWQuc3RlcCkgPCBNYXRoLmFicygoYmVzdCAtIGN1cnJlbnQpIC0gcmVzb2x2ZWQuc3RlcCkgPyB3IDogYmVzdCksIGNhbmRpZGF0ZXNbMF0pO1xuICAgIH1cbiAgICBjb25zdCBjYW5kaWRhdGVzID0gb2JzZXJ2ZWQuZmlsdGVyKHcgPT4gY3VycmVudCAtIHcgPj0gbWluRGVsdGEgJiYgY3VycmVudCAtIHcgPD0gbWF4RGVsdGEpO1xuICAgIGlmICghY2FuZGlkYXRlcy5sZW5ndGgpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIHJldHVybiBjYW5kaWRhdGVzLnJlZHVjZSgoYmVzdCwgdykgPT4gKE1hdGguYWJzKChjdXJyZW50IC0gdykgLSByZXNvbHZlZC5zdGVwKSA8IE1hdGguYWJzKChjdXJyZW50IC0gYmVzdCkgLSByZXNvbHZlZC5zdGVwKSA/IHcgOiBiZXN0KSwgY2FuZGlkYXRlc1swXSk7XG59XG5leHBvcnQgZnVuY3Rpb24gc3RlcFVwTG9hZChjdXJyZW50LCByZXNvbHZlZCkge1xuICAgIGlmIChyZXNvbHZlZC5hdmFpbGFibGVMb2Fkcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IG5leHQgPSByZXNvbHZlZC5hdmFpbGFibGVMb2Fkcy5maW5kKHcgPT4gdyA+IGN1cnJlbnQgKyAwLjAxKTtcbiAgICAgICAgcmV0dXJuIG5leHQgPz8gbnVsbDtcbiAgICB9XG4gICAgY29uc3Qgb2JzZXJ2ZWROZXh0ID0gZmluZE9ic2VydmVkTmVpZ2hib3IoY3VycmVudCwgJ3VwJywgcmVzb2x2ZWQpO1xuICAgIGlmIChvYnNlcnZlZE5leHQgIT0gbnVsbClcbiAgICAgICAgcmV0dXJuIG9ic2VydmVkTmV4dDtcbiAgICBjb25zdCByYXdOZXh0ID0gY3VycmVudCArIHJlc29sdmVkLnN0ZXA7XG4gICAgaWYgKHJlc29sdmVkLmlzRGVjaW1hbENhYmxlU3RhY2sgfHwgaXNEZWNpbWFsQ2FibGVTdGVwKHJlc29sdmVkLnN0ZXApKSB7XG4gICAgICAgIHJldHVybiBzbmFwRGVjaW1hbENhYmxlUGxhdGUocmF3TmV4dCk7XG4gICAgfVxuICAgIHJldHVybiByb3VuZDIocmF3TmV4dCk7XG59XG5leHBvcnQgZnVuY3Rpb24gc3RlcERvd25Mb2FkKGN1cnJlbnQsIHJlc29sdmVkKSB7XG4gICAgaWYgKHJlc29sdmVkLmF2YWlsYWJsZUxvYWRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgZm9yIChsZXQgaSA9IHJlc29sdmVkLmF2YWlsYWJsZUxvYWRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICAgICAgICBpZiAocmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHNbaV0gPCBjdXJyZW50IC0gMC4wMSlcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHNbaV07XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICAgIGNvbnN0IG9ic2VydmVkUHJldiA9IGZpbmRPYnNlcnZlZE5laWdoYm9yKGN1cnJlbnQsICdkb3duJywgcmVzb2x2ZWQpO1xuICAgIGlmIChvYnNlcnZlZFByZXYgIT0gbnVsbClcbiAgICAgICAgcmV0dXJuIG9ic2VydmVkUHJldjtcbiAgICBjb25zdCByYXdQcmV2ID0gY3VycmVudCAtIHJlc29sdmVkLnN0ZXA7XG4gICAgaWYgKHJhd1ByZXYgPD0gMClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgaWYgKHJlc29sdmVkLmlzRGVjaW1hbENhYmxlU3RhY2sgfHwgaXNEZWNpbWFsQ2FibGVTdGVwKHJlc29sdmVkLnN0ZXApKSB7XG4gICAgICAgIGNvbnN0IHNuYXBwZWQgPSBzbmFwRGVjaW1hbENhYmxlUGxhdGUocmF3UHJldik7XG4gICAgICAgIHJldHVybiBzbmFwcGVkIDwgY3VycmVudCAtIDAuMDEgPyBzbmFwcGVkIDogcm91bmQxKHJhd1ByZXYpO1xuICAgIH1cbiAgICByZXR1cm4gcm91bmQyKHJhd1ByZXYpO1xufVxuZXhwb3J0IGZ1bmN0aW9uIGRlbG9hZExvYWQoY3VycmVudCwgcmVzb2x2ZWQpIHtcbiAgICBjb25zdCB0YXJnZXQgPSBjdXJyZW50ICogMC44ODtcbiAgICBpZiAocmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBsb3dlciA9IHJlc29sdmVkLmF2YWlsYWJsZUxvYWRzLmZpbHRlcih3ID0+IHcgPCBjdXJyZW50IC0gMC4wMSk7XG4gICAgICAgIGlmICghbG93ZXIubGVuZ3RoKVxuICAgICAgICAgICAgcmV0dXJuIGN1cnJlbnQ7XG4gICAgICAgIHJldHVybiBsb3dlci5yZWR1Y2UoKGJlc3QsIHcpID0+IChNYXRoLmFicyh3IC0gdGFyZ2V0KSA8IE1hdGguYWJzKGJlc3QgLSB0YXJnZXQpID8gdyA6IGJlc3QpLCBsb3dlclswXSk7XG4gICAgfVxuICAgIGlmIChyZXNvbHZlZC5zb3VyY2UgIT09ICdjb25maWd1cmVkJyAmJiByZXNvbHZlZC5vYnNlcnZlZExvYWRzICYmIHJlc29sdmVkLm9ic2VydmVkTG9hZHMubGVuZ3RoID49IDIpIHtcbiAgICAgICAgY29uc3QgbG93ZXIgPSByZXNvbHZlZC5vYnNlcnZlZExvYWRzLmZpbHRlcih3ID0+IHcgPCBjdXJyZW50IC0gMC4wMSAmJiB3ID49IGN1cnJlbnQgKiAwLjcyKTtcbiAgICAgICAgaWYgKGxvd2VyLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgIHJldHVybiBsb3dlci5yZWR1Y2UoKGJlc3QsIHcpID0+IChNYXRoLmFicyh3IC0gdGFyZ2V0KSA8IE1hdGguYWJzKGJlc3QgLSB0YXJnZXQpID8gdyA6IGJlc3QpLCBsb3dlclswXSk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgY29uc3Qgc3RlcHNEb3duID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZCgoY3VycmVudCAqIDAuMTIpIC8gcmVzb2x2ZWQuc3RlcCkpO1xuICAgIGNvbnN0IHJhd0NhbmRpZGF0ZSA9IGN1cnJlbnQgLSBzdGVwc0Rvd24gKiByZXNvbHZlZC5zdGVwO1xuICAgIGlmIChyYXdDYW5kaWRhdGUgPD0gMClcbiAgICAgICAgcmV0dXJuIGN1cnJlbnQ7XG4gICAgaWYgKHJlc29sdmVkLmlzRGVjaW1hbENhYmxlU3RhY2sgfHwgaXNEZWNpbWFsQ2FibGVTdGVwKHJlc29sdmVkLnN0ZXApKSB7XG4gICAgICAgIGNvbnN0IHNuYXBwZWQgPSBzbmFwRGVjaW1hbENhYmxlUGxhdGUocmF3Q2FuZGlkYXRlKTtcbiAgICAgICAgcmV0dXJuIHNuYXBwZWQgPCBjdXJyZW50IC0gMC4wMSA/IHNuYXBwZWQgOiByb3VuZDEocmF3Q2FuZGlkYXRlKTtcbiAgICB9XG4gICAgcmV0dXJuIHJvdW5kMihyYXdDYW5kaWRhdGUpO1xufVxuLyoqXG4gKiBFc3RpbWEgcmVwcyByZWFsaXN0YXMgYWwgc3ViaXIgYWwgc2lndWllbnRlIGVzY2Fsw7NuIChFcGxleSBjb25zZXJ2YWRvciksXG4gKiBhcHVudGFuZG8gYSBkZWphciB+MSBSSVIgYWwgZXN0cmVuYXIgY2FyZ2EgbnVldmEuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwcm9qZWN0TGFuZGluZ1JlcHMod2VpZ2h0LCByZXBzLCByaXIsIG5leHRXZWlnaHQpIHtcbiAgICBpZiAod2VpZ2h0IDw9IDAgfHwgbmV4dFdlaWdodCA8PSAwIHx8IHJlcHMgPD0gMClcbiAgICAgICAgcmV0dXJuIDA7XG4gICAgY29uc3QgY29uc2VydmF0aXZlUmlyID0gcmlyICE9IG51bGwgJiYgTnVtYmVyLmlzRmluaXRlKHJpcikgPyBNYXRoLm1pbihNYXRoLm1heCgwLCByaXIpLCAyKSA6IDE7XG4gICAgY29uc3QgZWZmZWN0aXZlUmVwcyA9IE1hdGgubWluKHJlcHMgKyBjb25zZXJ2YXRpdmVSaXIsIDMwKTtcbiAgICBjb25zdCBlMXJtID0gd2VpZ2h0ICogKDEgKyBlZmZlY3RpdmVSZXBzIC8gMzApO1xuICAgIGNvbnN0IG1heEF0TmV4dCA9IDMwICogKGUxcm0gLyBuZXh0V2VpZ2h0IC0gMSk7XG4gICAgcmV0dXJuIE1hdGgubWF4KDAsIE1hdGgucm91bmQobWF4QXROZXh0IC0gMSkpO1xufVxuZnVuY3Rpb24gcmVwc05lZWRlZEZvckxhbmRpbmcod2VpZ2h0LCBuZXh0V2VpZ2h0LCB0YXJnZXRMYW5kaW5nUmVwcywgaGkpIHtcbiAgICBpZiAod2VpZ2h0IDw9IDAgfHwgbmV4dFdlaWdodCA8PSAwKVxuICAgICAgICByZXR1cm4gaGkgKyAyO1xuICAgIGNvbnN0IG5lZWRlZEUxcm0gPSBuZXh0V2VpZ2h0ICogKDEgKyAodGFyZ2V0TGFuZGluZ1JlcHMgKyAxKSAvIDMwKTtcbiAgICBjb25zdCBuZWVkZWRUb3RhbFJlcHMgPSBNYXRoLmNlaWwoMzAgKiAobmVlZGVkRTFybSAvIHdlaWdodCAtIDEpKSAtIDE7XG4gICAgcmV0dXJuIE1hdGgubWF4KGhpICsgMSwgTWF0aC5taW4oaGkgKyA2LCBuZWVkZWRUb3RhbFJlcHMpKTtcbn1cbmZ1bmN0aW9uIGV4dHJhY3RXb3JraW5nU2V0cyhzZXNzaW9uLCBsbykge1xuICAgIGlmICghc2Vzc2lvbj8uc2V0cz8ubGVuZ3RoKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBwb3NpdGl2ZSA9IHNlc3Npb24uc2V0c1xuICAgICAgICAuZmlsdGVyKHMgPT4gcyAmJiBzLmNvbXBsZXRlZCAhPT0gZmFsc2UpXG4gICAgICAgIC5tYXAoZWZmZWN0aXZlV29ya291dFNldClcbiAgICAgICAgLmZpbHRlcihzID0+IHMud2VpZ2h0ID4gMCAmJiBzLnJlcHMgPiAwKTtcbiAgICBpZiAoIXBvc2l0aXZlLmxlbmd0aClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgLy8gSWdub3JhciBzaW5nbGVzL2RvdWJsZXMgZGUgZnVlcnphIGFpc2xhZG9zICgxLTIgcmVwcykgY3VhbmRvIGxhIHJ1dGluYSBlcyBkZSBoaXBlcnRyb2ZpYSAobG8gPiAzKVxuICAgIC8vIHkgZXhpc3RlbiBvdHJhcyBzZXJpZXMgZGUgdHJhYmFqbyByZWFsZXMgKD49IDMgcmVwcylcbiAgICBjb25zdCBub25FZ28gPSBsbyA+IDMgPyBwb3NpdGl2ZS5maWx0ZXIocyA9PiBzLnJlcHMgPj0gMykgOiBwb3NpdGl2ZTtcbiAgICBjb25zdCBiYXNlID0gbm9uRWdvLmxlbmd0aCA+IDAgPyBub25FZ28gOiBwb3NpdGl2ZTtcbiAgICAvLyBGaWx0cmFyIGNhbGVudGFtaWVudG9zIG9idmlvcyAoPCA3MiUgZGVsIHBlc28gbcOheGltbyBkZSBsYSBzZXNpw7NuKVxuICAgIGNvbnN0IG1heFcgPSBNYXRoLm1heCguLi5iYXNlLm1hcChzID0+IHMud2VpZ2h0KSk7XG4gICAgY29uc3QgbWFpbiA9IGJhc2UuZmlsdGVyKHMgPT4gcy53ZWlnaHQgPj0gbWF4VyAqIDAuNzIpO1xuICAgIGNvbnN0IHBvb2wgPSBtYWluLmxlbmd0aCA+IDAgPyBtYWluIDogYmFzZTtcbiAgICAvLyBTaSBoYXkgc2VyaWVzIHJlYWxlcyBjb24gUklSIDw9IDMgeSBvdHJhcyBtdXkgbGlnZXJhcyBSSVIgPj0gNCwgZGVzY2FydGFyIGxhcyBkZSBjYWxlbnRhbWllbnRvXG4gICAgY29uc3QgaW50ZW5zZSA9IHBvb2wuZmlsdGVyKHMgPT4gcy5yaXIgPT0gbnVsbCB8fCBOdW1iZXIocy5yaXIpIDw9IDMpO1xuICAgIGNvbnN0IHdvcmtQb29sID0gaW50ZW5zZS5sZW5ndGggPiAwID8gaW50ZW5zZSA6IHBvb2w7XG4gICAgY29uc3QgdG9wV2VpZ2h0ID0gTWF0aC5tYXgoLi4ud29ya1Bvb2wubWFwKHMgPT4gcy53ZWlnaHQpKTtcbiAgICBjb25zdCBzZXRzQXRXZWlnaHQgPSB3b3JrUG9vbC5maWx0ZXIocyA9PiBNYXRoLmFicyhzLndlaWdodCAtIHRvcFdlaWdodCkgPCAwLjAxKTtcbiAgICBjb25zdCBiZXN0UmVwcyA9IE1hdGgubWF4KC4uLnNldHNBdFdlaWdodC5tYXAocyA9PiBzLnJlcHMpKTtcbiAgICBjb25zdCBtaW5SZXBzID0gTWF0aC5taW4oLi4uc2V0c0F0V2VpZ2h0Lm1hcChzID0+IHMucmVwcykpO1xuICAgIGNvbnN0IHJpcnMgPSBzZXRzQXRXZWlnaHRcbiAgICAgICAgLm1hcChzID0+IChzLnJpciAhPSBudWxsICYmIE51bWJlci5pc0Zpbml0ZShOdW1iZXIocy5yaXIpKSA/IE51bWJlcihzLnJpcikgOiBudWxsKSlcbiAgICAgICAgLmZpbHRlcigodikgPT4gdiAhPSBudWxsKTtcbiAgICBjb25zdCBtaW5SaXIgPSByaXJzLmxlbmd0aCA/IE1hdGgubWluKC4uLnJpcnMpIDogbnVsbDtcbiAgICAvLyBSSVIgZGUgbGEgbWVqb3Igc2VyaWUgZW4gcmVwcyAoc2kgaGF5IGVtcGF0ZSwgZWwgbcOhcyBob2xnYWRvKVxuICAgIGNvbnN0IGJlc3RTZXRzID0gc2V0c0F0V2VpZ2h0LmZpbHRlcihzID0+IHMucmVwcyA9PT0gYmVzdFJlcHMpO1xuICAgIGNvbnN0IGJlc3RTZXRSaXJzID0gYmVzdFNldHNcbiAgICAgICAgLm1hcChzID0+IChzLnJpciAhPSBudWxsICYmIE51bWJlci5pc0Zpbml0ZShOdW1iZXIocy5yaXIpKSA/IE51bWJlcihzLnJpcikgOiBudWxsKSlcbiAgICAgICAgLmZpbHRlcigodikgPT4gdiAhPSBudWxsKTtcbiAgICBjb25zdCBiZXN0UmlyID0gYmVzdFNldFJpcnMubGVuZ3RoID8gTWF0aC5tYXgoLi4uYmVzdFNldFJpcnMpIDogbnVsbDtcbiAgICByZXR1cm4geyB3ZWlnaHQ6IHJvdW5kMih0b3BXZWlnaHQpLCBiZXN0UmVwcywgbWluUmVwcywgYmVzdFJpciwgbWluUmlyLCBzZXRzQXRXZWlnaHQgfTtcbn1cbi8qKlxuICogU3VnZXJlbmNpYSBlbnRyZSBzZXNpb25lcyBiYXNhZGEgZW4gZnVuZGFtZW50b3MgZGUgaGlwZXJ0cm9maWE6XG4gKiByZXNwZXRhIGVsIHJhbmdvIHJlYWwgZGUgbGEgcnV0aW5hLCB1c2EgZXNjYWxvbmVzIHJlYWxlcyBkZSBlcXVpcG8gKGluY2x1eWVuZG9cbiAqIHBsYWNhcyBvYnNlcnZhZGFzIHkgdG9ycmVzIGVuIGxpYnJhcyksIHByb3llY3RhIGVsIGF0ZXJyaXphamUgZGUgcmVwcyBhbCBzaWd1aWVudGVcbiAqIHBlc28geSBjb25zaWRlcmEgZGVzY2Fuc29zL291dGxpZXJzIHNpbiByZWNvcnRlcyBpcnJlYWxpc3Rhcy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVIeXBlcnRyb3BoeVN1Z2dlc3Rpb24oc2Vzc2lvbnMsIHRhcmdldFJlcHMsIG9wdGlvbnMgPSB7fSkge1xuICAgIGlmICghc2Vzc2lvbnMgfHwgc2Vzc2lvbnMubGVuZ3RoID09PSAwKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCByYW5nZSA9IHBhcnNlUmVwUmFuZ2UodGFyZ2V0UmVwcyk7XG4gICAgY29uc3QgeyBsbywgaGkgfSA9IHJhbmdlO1xuICAgIGNvbnN0IHBoYXNlID0gY2xlYW5QaGFzZShvcHRpb25zLnBoYXNlKTtcbiAgICBsZXQgbGF0ZXN0SWR4ID0gLTE7XG4gICAgbGV0IGxhdGVzdCA9IG51bGw7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzZXNzaW9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBjYW5kaWRhdGUgPSBleHRyYWN0V29ya2luZ1NldHMoc2Vzc2lvbnNbaV0sIGxvKTtcbiAgICAgICAgaWYgKGNhbmRpZGF0ZSkge1xuICAgICAgICAgICAgbGF0ZXN0SWR4ID0gaTtcbiAgICAgICAgICAgIGxhdGVzdCA9IGNhbmRpZGF0ZTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgfVxuICAgIGlmICghbGF0ZXN0KVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBsZXQgcHJldiA9IG51bGw7XG4gICAgbGV0IHByZXZTZXNzaW9uO1xuICAgIGZvciAobGV0IGkgPSBsYXRlc3RJZHggKyAxOyBpIDwgc2Vzc2lvbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgY2FuZGlkYXRlID0gZXh0cmFjdFdvcmtpbmdTZXRzKHNlc3Npb25zW2ldLCBsbyk7XG4gICAgICAgIGlmIChjYW5kaWRhdGUpIHtcbiAgICAgICAgICAgIHByZXYgPSBjYW5kaWRhdGU7XG4gICAgICAgICAgICBwcmV2U2Vzc2lvbiA9IHNlc3Npb25zW2ldO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICB9XG4gICAgY29uc3Qgc3RlcEluZm8gPSByZXNvbHZlRXhlcmNpc2VMb2FkU3RlcCh7XG4gICAgICAgIG11c2NsZUdyb3VwOiBvcHRpb25zLm11c2NsZUdyb3VwLFxuICAgICAgICBleGVyY2lzZU5hbWU6IG9wdGlvbnMuZXhlcmNpc2VOYW1lLFxuICAgICAgICBjb25maWc6IG9wdGlvbnMuY29uZmlnLFxuICAgICAgICBzZXNzaW9ucyxcbiAgICAgICAgY3VycmVudFdlaWdodDogbGF0ZXN0LndlaWdodCxcbiAgICB9KTtcbiAgICBjb25zdCBub3dSZWYgPSBvcHRpb25zLm5vdyA/PyBEYXRlLm5vdygpO1xuICAgIGNvbnN0IGdhcERheXMgPSBkYXlzQmV0d2VlbihzZXNzaW9uc1tsYXRlc3RJZHhdPy5kYXRlLCBub3dSZWYpO1xuICAgIGNvbnN0IHByZXZHYXBEYXlzID0gcHJldlNlc3Npb24gPyBkYXlzQmV0d2VlbihwcmV2U2Vzc2lvbi5kYXRlLCBzZXNzaW9uc1tsYXRlc3RJZHhdPy5kYXRlKSA6IG51bGw7XG4gICAgY29uc3QgbWFrZSA9ICh3ZWlnaHQsIHJlcHMsIHJhdGlvbmFsZSwgcHJvamVjdGVkTGFuZGluZ1JlcHMgPSBudWxsKSA9PiAoe1xuICAgICAgICB3ZWlnaHQ6IHJvdW5kMih3ZWlnaHQpLFxuICAgICAgICByZXBzOiBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHJlcHMpKSxcbiAgICAgICAgcmF0aW9uYWxlLFxuICAgICAgICBiYXNlZE9uOiBzZXNzaW9ucy5sZW5ndGgsXG4gICAgICAgIHBoYXNlLFxuICAgICAgICBzb3VyY2U6ICdpbnRlcicsXG4gICAgICAgIHN0ZXBVc2VkOiBzdGVwSW5mby5zdGVwLFxuICAgICAgICBzdGVwU291cmNlOiBzdGVwSW5mby5zb3VyY2UsXG4gICAgICAgIHByb2plY3RlZExhbmRpbmdSZXBzLFxuICAgIH0pO1xuICAgIC8vIDEuIERlc2NhcmdhIHBsYW5pZmljYWRhOiBiYWphIH4xMiUgYWwgZXNjYWzDs24gcmVhbCBkZWwgZXF1aXBvIChudW5jYSAuNSBrZyBmaWN0aWNpb3MpXG4gICAgaWYgKHBoYXNlID09PSAnZGVsb2FkJykge1xuICAgICAgICBjb25zdCB3ID0gZGVsb2FkTG9hZChsYXRlc3Qud2VpZ2h0LCBzdGVwSW5mbyk7XG4gICAgICAgIHJldHVybiBtYWtlKHcsIGxvLCBgU2VtYW5hIGRlIGRlc2NhcmdhOiBiYWphIGEgJHt3fSBrZyDDlyAke2xvfSByZXBzIGNvbiB0w6ljbmljYSBsaW1waWEgKFJJUiAz4oCTNCkuYCk7XG4gICAgfVxuICAgIC8vIDIuIFBhdXNhIGxhcmdhIChyZXRlbmNpw7NuIGRlIGZ1ZXJ6YSBiYXNhZGEgZW4gZXZpZGVuY2lhKTpcbiAgICAvLyAgICAtID4gNDIgZMOtYXMgKDYrIHNlbWFuYXMpOiByZXRvbWEgMSBlc2NhbMOzbiBhYmFqbyBzYWx2byBxdWUgZWwgcGFzbyBzZWEgPjIyJSBkZWwgcGVzbyBvIGxhIMO6bHRpbWEgc2VzacOzbiBoYXlhIHNpZG8gbXV5IGhvbGdhZGEgKFJJUiA+PSAzKVxuICAgIC8vICAgIC0gMTXigJM0MiBkw61hcyAoMuKAkzYgc2VtYW5hcyk6IGxhIGZ1ZXJ6YSBzZSBjb25zZXJ2YSBiaWVuOyBjb25zb2xpZGEgbWlzbW8gcGVzbyBhbnRlcyBkZSBzdWJpclxuICAgIGlmIChnYXBEYXlzICE9IG51bGwgJiYgZ2FwRGF5cyA+IDQyKSB7XG4gICAgICAgIGNvbnN0IHdhc1ZlcnlFYXN5ID0gbGF0ZXN0LmJlc3RSaXIgIT0gbnVsbCAmJiBsYXRlc3QuYmVzdFJpciA+PSAzO1xuICAgICAgICBjb25zdCBjYW5kaWRhdGVEb3duID0gd2FzVmVyeUVhc3kgPyBudWxsIDogc3RlcERvd25Mb2FkKGxhdGVzdC53ZWlnaHQsIHN0ZXBJbmZvKTtcbiAgICAgICAgY29uc3QgZHJvcFJhdGlvID0gY2FuZGlkYXRlRG93biAhPSBudWxsID8gKGxhdGVzdC53ZWlnaHQgLSBjYW5kaWRhdGVEb3duKSAvIGxhdGVzdC53ZWlnaHQgOiAxO1xuICAgICAgICBjb25zdCB3ID0gY2FuZGlkYXRlRG93biAhPSBudWxsICYmIGRyb3BSYXRpbyA8PSAwLjIyID8gY2FuZGlkYXRlRG93biA6IGxhdGVzdC53ZWlnaHQ7XG4gICAgICAgIHJldHVybiBtYWtlKHcsIGxvLCB3IDwgbGF0ZXN0LndlaWdodFxuICAgICAgICAgICAgPyBgTGxldmFzICR7Z2FwRGF5c30gZMOtYXMgc2luIHJlZ2lzdHJhciBlc3RlIGVqZXJjaWNpbzogcmV0b21hIGNvbiAke3d9IGtnIMOXICR7bG99IHJlcHMgKFJJUiAy4oCTMykgcGFyYSByZWFkYXB0YXJ0ZSBzaW4gZmF0aWdhIGV4Y2VzaXZhLmBcbiAgICAgICAgICAgIDogYExsZXZhcyAke2dhcERheXN9IGTDrWFzIHNpbiByZWdpc3RyYXIgZXN0ZSBlamVyY2ljaW86IHJldG9tYSBjb24gJHt3fSBrZyDDlyAke2xvfSByZXBzIGNvbnRyb2xhZGFzIChSSVIgMuKAkzMpLmApO1xuICAgIH1cbiAgICBpZiAoZ2FwRGF5cyAhPSBudWxsICYmIGdhcERheXMgPiAxNCkge1xuICAgICAgICBjb25zdCB0YXJnZXRSID0gTWF0aC5tYXgobG8sIE1hdGgubWluKGhpLCBsYXRlc3QuYmVzdFJlcHMpKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGF0ZXN0LndlaWdodCwgdGFyZ2V0UiwgYFBhc2Fyb24gJHtnYXBEYXlzfSBkw61hcyBkZXNkZSBsYSDDumx0aW1hIHNlc2nDs246IGNvbnNvbGlkYSAke2xhdGVzdC53ZWlnaHR9IGtnIMOXICR7dGFyZ2V0Un0gcmVwcyBhbnRlcyBkZSBzdWJpciBjYXJnYS5gKTtcbiAgICB9XG4gICAgLy8gMy4gUHJvdGVjY2nDs24gY29udHJhIGTDrWEgbWFsbyBhaXNsYWRvIChtb2xlc3RpYS9wcmlzYSk6IMO6bHRpbWEgc2VzacOzbiA+MTUlIG3DoXMgbGlnZXJhIHF1ZSBsYSBwZW7Dumx0aW1hIHJlY2llbnRlXG4gICAgaWYgKHByZXYgJiYgcHJldi53ZWlnaHQgPiAwICYmIGxhdGVzdC53ZWlnaHQgPCBwcmV2LndlaWdodCAqIDAuODUgJiYgKHByZXZHYXBEYXlzID09IG51bGwgfHwgcHJldkdhcERheXMgPD0gMTQpKSB7XG4gICAgICAgIGNvbnN0IHJlc3VtZVdlaWdodCA9IHByZXYud2VpZ2h0O1xuICAgICAgICBjb25zdCByZXN1bWVSZXBzID0gTWF0aC5tYXgobG8sIE1hdGgubWluKGhpLCBwcmV2Lm1pblJlcHMpKTtcbiAgICAgICAgcmV0dXJuIG1ha2UocmVzdW1lV2VpZ2h0LCByZXN1bWVSZXBzLCBgTGEgw7psdGltYSBzZXNpw7NuICgke2xhdGVzdC53ZWlnaHR9IGtnKSBmdWUgYXTDrXBpY2FtZW50ZSBsaWdlcmEgZnJlbnRlIGEgdHUgcmVmZXJlbmNpYSBwcmV2aWEgKCR7cHJldi53ZWlnaHR9IGtnKTogcmV0b21hICR7cmVzdW1lV2VpZ2h0fSBrZyDDlyAke3Jlc3VtZVJlcHN9IHNpIHRlIHNpZW50ZXMgcmVjdXBlcmFkby5gKTtcbiAgICB9XG4gICAgLy8gNC4gU29icmVjYXJnYSBleGNlc2l2YSBwZXJzaXN0ZW50ZTogMiBzZXNpb25lcyBzZWd1aWRhcyBkZWJham8gZGVsIHN1ZWxvIGRlbCByYW5nbyBjb24gZXNmdWVyem8gYWx0b1xuICAgIGNvbnN0IGxhdGVzdEJlbG93SGFyZCA9IGxhdGVzdC5iZXN0UmVwcyA8IGxvICYmIChsYXRlc3QubWluUmlyID09IG51bGwgfHwgbGF0ZXN0Lm1pblJpciA8PSAxKTtcbiAgICBjb25zdCBwcmV2QmVsb3dIYXJkID0gcHJldiAhPSBudWxsXG4gICAgICAgICYmIE1hdGguYWJzKHByZXYud2VpZ2h0IC0gbGF0ZXN0LndlaWdodCkgPCAwLjAxXG4gICAgICAgICYmIHByZXYuYmVzdFJlcHMgPCBsb1xuICAgICAgICAmJiAocHJldi5taW5SaXIgPT0gbnVsbCB8fCBwcmV2Lm1pblJpciA8PSAxKTtcbiAgICBpZiAobGF0ZXN0QmVsb3dIYXJkICYmIHByZXZCZWxvd0hhcmQpIHtcbiAgICAgICAgY29uc3QgZG93biA9IHN0ZXBEb3duTG9hZChsYXRlc3Qud2VpZ2h0LCBzdGVwSW5mbyk7XG4gICAgICAgIGNvbnN0IGRyb3BSYXRpbyA9IGRvd24gIT0gbnVsbCA/IChsYXRlc3Qud2VpZ2h0IC0gZG93bikgLyBsYXRlc3Qud2VpZ2h0IDogMTtcbiAgICAgICAgaWYgKGRvd24gIT0gbnVsbCAmJiBkcm9wUmF0aW8gPD0gMC4yOCkge1xuICAgICAgICAgICAgcmV0dXJuIG1ha2UoZG93biwgbG8sIGBEb3Mgc2VzaW9uZXMgc2VndWlkYXMgcG9yIGRlYmFqbyBkZSAke2xvfSByZXBzIGNvbiAke2xhdGVzdC53ZWlnaHR9IGtnOiBhanVzdGEgYSAke2Rvd259IGtnIMOXICR7bG99IHBhcmEgdm9sdmVyIGFsIHJhbmdvIGVmZWN0aXZvIGRlIGhpcGVydHJvZmlhLmApO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8vIDUuIERvYmxlIFByb2dyZXNpw7NuIERpbsOhbWljYSAoaGlwZXJ0cm9maWEpOiBldmFsdWFyIGRlc2Jsb3F1ZW8gYWwgc2lndWllbnRlIGVzY2Fsw7NuIHJlYWxcbiAgICBjb25zdCBhbGxIaXRUb3AgPSBsYXRlc3Quc2V0c0F0V2VpZ2h0LmV2ZXJ5KHMgPT4gcy5yZXBzID49IGhpKTtcbiAgICBjb25zdCBhbGxBdE9yQWJvdmVGbG9vciA9IGxhdGVzdC5zZXRzQXRXZWlnaHQuZXZlcnkocyA9PiBzLnJlcHMgPj0gbG8pO1xuICAgIGNvbnN0IHRvcFNldFdpdGhSZXNlcnZlID0gbGF0ZXN0LmJlc3RSZXBzID49IGhpICYmIChsYXRlc3QuYmVzdFJpciA9PSBudWxsIHx8IGxhdGVzdC5iZXN0UmlyID49IDEpO1xuICAgIGNvbnN0IHRvcFNldEV4Y2VlZGVkID0gbGF0ZXN0LmJlc3RSZXBzID49IGhpICsgMTtcbiAgICBjb25zdCByZWFkeVRvU3RlcFVwID0gcGhhc2UgPT09ICdhY2N1bXVsYXRpb24nXG4gICAgICAgID8gKGFsbEhpdFRvcCB8fCAodG9wU2V0V2l0aFJlc2VydmUgJiYgbGF0ZXN0Lm1pblJlcHMgPj0gTWF0aC5tYXgobG8sIGhpIC0gMSkpKVxuICAgICAgICA6IHBoYXNlID09PSAnaW50ZW5zaWZpY2F0aW9uJ1xuICAgICAgICAgICAgPyAoYWxsSGl0VG9wIHx8IChsYXRlc3QuYmVzdFJlcHMgPj0gaGkgJiYgYWxsQXRPckFib3ZlRmxvb3IpKVxuICAgICAgICAgICAgOiAoYWxsSGl0VG9wIHx8IHRvcFNldEV4Y2VlZGVkIHx8ICh0b3BTZXRXaXRoUmVzZXJ2ZSAmJiBhbGxBdE9yQWJvdmVGbG9vcikpO1xuICAgIGlmIChyZWFkeVRvU3RlcFVwKSB7XG4gICAgICAgIGNvbnN0IG5leHRXZWlnaHQgPSBzdGVwVXBMb2FkKGxhdGVzdC53ZWlnaHQsIHN0ZXBJbmZvKTtcbiAgICAgICAgaWYgKG5leHRXZWlnaHQgPT0gbnVsbCkge1xuICAgICAgICAgICAgY29uc3QgbmV4dFJlcHMgPSBsYXRlc3QuYmVzdFJlcHMgKyAxO1xuICAgICAgICAgICAgcmV0dXJuIG1ha2UobGF0ZXN0LndlaWdodCwgbmV4dFJlcHMsIGBZYSBlc3TDoXMgZW4gbGEgcGxhY2EgbcOheGltYSBjb25maWd1cmFkYSAoJHtsYXRlc3Qud2VpZ2h0fSBrZyk6IHByb2dyZXNhIGEgJHtuZXh0UmVwc30gcmVwcyBvIGFncmVnYSB1bmEgc2VyaWUuYCk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QganVtcFJhdGlvID0gKG5leHRXZWlnaHQgLSBsYXRlc3Qud2VpZ2h0KSAvIGxhdGVzdC53ZWlnaHQ7XG4gICAgICAgIGNvbnN0IGxhbmRpbmcgPSBwcm9qZWN0TGFuZGluZ1JlcHMobGF0ZXN0LndlaWdodCwgbGF0ZXN0LmJlc3RSZXBzLCBsYXRlc3QuYmVzdFJpciwgbmV4dFdlaWdodCk7XG4gICAgICAgIC8vIFBhcmEgc2FsdG9zIGdyYW5kZXMgKD4xNSUsIGVqLiBwb2xlYXMgZGUgNyBrZyBlbiBwZXNvcyBiYWpvcyksIGV4aWdlIGF0ZXJyaXphciBhbCBtZW5vcyBlbiBtYXgoNSwgbG8gLSAxKVxuICAgICAgICBjb25zdCBtaW5TYWZlTGFuZGluZyA9IE1hdGgubWF4KDUsIGp1bXBSYXRpbyA+IDAuMTUgPyBsbyAtIDEgOiBsbyk7XG4gICAgICAgIGlmIChsYW5kaW5nID49IG1pblNhZmVMYW5kaW5nIHx8IGxhdGVzdC5iZXN0UmVwcyA+PSBoaSArIDYgfHwganVtcFJhdGlvIDw9IDAuMSkge1xuICAgICAgICAgICAgY29uc3Qgc3VnZ2VzdGVkUmVwcyA9IGxvID09PSBoaSA/IGxvIDogTWF0aC5tYXgobG8sIE1hdGgubWluKGhpIC0gMSwgTWF0aC5tYXgobG8sIGxhbmRpbmcpKSk7XG4gICAgICAgICAgICBjb25zdCBkZWx0YSA9IHJvdW5kMihuZXh0V2VpZ2h0IC0gbGF0ZXN0LndlaWdodCk7XG4gICAgICAgICAgICBjb25zdCByYXRpb25hbGUgPSBsYW5kaW5nIDwgbG9cbiAgICAgICAgICAgICAgICA/IGBEb21pbmFzdGUgJHtsYXRlc3Qud2VpZ2h0fSBrZyDDlyAke2xhdGVzdC5iZXN0UmVwc306IHN1YmUgKyR7ZGVsdGF9IGtnIGEgJHtuZXh0V2VpZ2h0fSBrZyB5IGFwdW50YSBhbCBzdWVsbyBkZSAke3N1Z2dlc3RlZFJlcHN9IHJlcHMgKGF0ZXJyaXphamUgZXN0aW1hZG8gfiR7TWF0aC5tYXgoMSwgbGFuZGluZyl9IHJlcHMpLmBcbiAgICAgICAgICAgICAgICA6IGBEb21pbmFzdGUgJHtsYXRlc3Qud2VpZ2h0fSBrZyDDlyAke2xhdGVzdC5iZXN0UmVwc306IHN1YmUgKyR7ZGVsdGF9IGtnIGEgJHtuZXh0V2VpZ2h0fSBrZyAoYXRlcnJpemFqZSBlc3RpbWFkbyB+JHtzdWdnZXN0ZWRSZXBzfSByZXBzKS5gO1xuICAgICAgICAgICAgcmV0dXJuIG1ha2UobmV4dFdlaWdodCwgc3VnZ2VzdGVkUmVwcywgcmF0aW9uYWxlLCBsYW5kaW5nKTtcbiAgICAgICAgfVxuICAgICAgICAvLyBFbCBzaWd1aWVudGUgZXNjYWzDs24gZGUgbGEgbcOhcXVpbmEvcG9sZWEgZXMgZGVtYXNpYWRvIGdyYW5kZSB0b2RhdsOtYSDihpIgZXh0ZW5kZXIgcmVwcyBlbiBlbCBwZXNvIGFjdHVhbFxuICAgICAgICBjb25zdCBuZWVkZWQgPSByZXBzTmVlZGVkRm9yTGFuZGluZyhsYXRlc3Qud2VpZ2h0LCBuZXh0V2VpZ2h0LCBtaW5TYWZlTGFuZGluZywgaGkpO1xuICAgICAgICBjb25zdCBidW1wID0gbGF0ZXN0LmJlc3RSaXIgIT0gbnVsbCAmJiBsYXRlc3QuYmVzdFJpciA+PSAzID8gMiA6IDE7XG4gICAgICAgIGNvbnN0IHRhcmdldFIgPSBNYXRoLm1pbihuZWVkZWQsIE1hdGgubWF4KGxhdGVzdC5iZXN0UmVwcyArIGJ1bXAsIGhpICsgMSkpO1xuICAgICAgICBjb25zdCBkZWx0YSA9IHJvdW5kMihuZXh0V2VpZ2h0IC0gbGF0ZXN0LndlaWdodCk7XG4gICAgICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQoanVtcFJhdGlvICogMTAwKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGF0ZXN0LndlaWdodCwgdGFyZ2V0UiwgYEVsIHNpZ3VpZW50ZSBlc2NhbMOzbiAoJHtuZXh0V2VpZ2h0fSBrZywgKyR7ZGVsdGF9IGtnIC8gKyR7cGN0fSUpIGHDum4gdGUgc2FjYXLDrWEgZGVsIHJhbmdvOiBjb25zb2xpZGEgJHtsYXRlc3Qud2VpZ2h0fSBrZyDDlyAke3RhcmdldFJ9IHJlcHMgYW50ZXMgZGUgc3ViaXIuYCwgbGFuZGluZyk7XG4gICAgfVxuICAgIC8vIDYuIFByb2dyZXNpw7NuIGRlIHJlcGV0aWNpb25lcyBlbiBsYSBjYXJnYSBhY3R1YWxcbiAgICBpZiAobGF0ZXN0LmJlc3RSZXBzID49IGhpICYmICFhbGxBdE9yQWJvdmVGbG9vcikge1xuICAgICAgICBjb25zdCB0YXJnZXRSID0gTWF0aC5taW4oaGksIE1hdGgubWF4KGxvLCBsYXRlc3QubWluUmVwcyArIDEpKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGF0ZXN0LndlaWdodCwgdGFyZ2V0UiwgYFR1IG1lam9yIHNlcmllIGxsZWfDsyBhICR7bGF0ZXN0LmJlc3RSZXBzfSByZXBzLCBwZXJvIGJhamFzdGUgZGUgJHtsb30gZW4gb3RyYSBzZXJpZTogbWFudMOpbiAke2xhdGVzdC53ZWlnaHR9IGtnIHkgc3ViZSBsYXMgc2VyaWVzIHBvc3RlcmlvcmVzIGEgJHt0YXJnZXRSfSsgcmVwcy5gKTtcbiAgICB9XG4gICAgaWYgKGxhdGVzdC5iZXN0UmVwcyA8IGxvKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldFIgPSBNYXRoLm1pbihsbywgbGF0ZXN0LmJlc3RSZXBzICsgMSk7XG4gICAgICAgIHJldHVybiBtYWtlKGxhdGVzdC53ZWlnaHQsIHRhcmdldFIsIGDDmmx0aW1hIHJlZmVyZW5jaWEgJHtsYXRlc3Qud2VpZ2h0fSBrZyDDlyAke2xhdGVzdC5iZXN0UmVwc30gKGJham8gZWwgcmFuZ28gJHtsb33igJMke2hpfSk6IG1hbnTDqW4gZWwgcGVzbyB5IGJ1c2NhICR7dGFyZ2V0Un0gcmVwcyBsaW1waWFzLmApO1xuICAgIH1cbiAgICBjb25zdCBidW1wID0gbGF0ZXN0LmJlc3RSaXIgIT0gbnVsbCAmJiBsYXRlc3QuYmVzdFJpciA+PSAzID8gMiA6IDE7XG4gICAgY29uc3QgdGFyZ2V0UiA9IE1hdGgubWluKGhpLCBsYXRlc3QuYmVzdFJlcHMgKyBidW1wKTtcbiAgICBjb25zdCByaXJOb3RlID0gbGF0ZXN0LmJlc3RSaXIgIT0gbnVsbCA/IGAgKFJJUiAke2xhdGVzdC5iZXN0UmlyfSlgIDogJyc7XG4gICAgcmV0dXJuIG1ha2UobGF0ZXN0LndlaWdodCwgdGFyZ2V0UiwgYMOabHRpbWEgc2VzacOzbiAke2xhdGVzdC53ZWlnaHR9IGtnIMOXICR7bGF0ZXN0LmJlc3RSZXBzfSR7cmlyTm90ZX06IG1hbnTDqW4gZWwgcGVzbyB5IGJ1c2NhICR7dGFyZ2V0Un0gcmVwcy5gKTtcbn1cbi8qKlxuICogQXV0b3JyZWd1bGFjacOzbiBpbnRyYS1zZXNpw7NuIHJlYWxpc3RhIHBhcmEgaGlwZXJ0cm9maWE6XG4gKiAtIFJJUiAwIGRlbnRybyBkZWwgcmFuZ28gbWFudGllbmUgZWwgbWlzbW8gcGVzbyAoYXN1bWllbmRvIGNhw61kYSBub3JtYWwgZGUgZmF0aWdhKS5cbiAqIC0gU29sbyBjb21wYXJhIGNhw61kYSBkZSByZXBzL1JJUiBlbnRyZSBzZXJpZXMgZGVsIE1JU01PIHBlc28gKG51bmNhIGNvbnRyYSBzZXJpZXMgZGUgYXByb3hpbWFjacOzbikuXG4gKiAtIFNvbG8gc3VnaWVyZSBiYWphciAxIGVzY2Fsw7NuIHJlYWwgZGVsIGFwYXJhdG8gc2kgY2HDrXN0ZSBjbGFyYW1lbnRlIGRlYmFqbyBkZSBgbG9gIG8gdHJhcyBmYXRpZ2Egc2V2ZXJhIGFjdW11bGFkYS5cbiAqIC0gU2kgZW1wZXphc3RlIGRlbWFzaWFkbyBsaWdlcm8gZW4gU2VyaWUgMSAoUklSID49IDMgYWwgdGVjaG8pLCBzdWdpZXJlIGNhbGlicmFyICsxIGVzY2Fsw7NuIGhveS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHN1Z2dlc3RIeXBlcnRyb3BoeU5leHRTZXQoY29tcGxldGVkVG9kYXksIG9wdGlvbnMgPSB7fSkge1xuICAgIGlmICghY29tcGxldGVkVG9kYXkgfHwgY29tcGxldGVkVG9kYXkubGVuZ3RoID09PSAwKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBsbyA9IG9wdGlvbnMubG8gPz8gODtcbiAgICBjb25zdCBoaSA9IG9wdGlvbnMuaGkgPz8gMTI7XG4gICAgY29uc3QgcGhhc2UgPSBjbGVhblBoYXNlKG9wdGlvbnMucGhhc2UpO1xuICAgIGNvbnN0IHBhcnNlZCA9IGNvbXBsZXRlZFRvZGF5XG4gICAgICAgIC5tYXAocyA9PiAoe1xuICAgICAgICB3ZWlnaHQ6IHJvdW5kMihOdW1iZXIocy53ZWlnaHQpIHx8IDApLFxuICAgICAgICByZXBzOiBNYXRoLnJvdW5kKE51bWJlcihzLnJlcHMpIHx8IDApLFxuICAgICAgICByaXI6IHMucmlyICE9IG51bGwgJiYgcy5yaXIgIT09ICcnICYmIE51bWJlci5pc0Zpbml0ZShOdW1iZXIocy5yaXIpKSA/IE51bWJlcihzLnJpcikgOiBudWxsLFxuICAgIH0pKVxuICAgICAgICAuZmlsdGVyKHMgPT4gcy53ZWlnaHQgPiAwICYmIHMucmVwcyA+IDApO1xuICAgIGNvbnN0IHNldHMgPSBwYXJzZWQuZmlsdGVyKChzKSA9PiBzLnJpciAhPSBudWxsKTtcbiAgICBpZiAoIXNldHMubGVuZ3RoIHx8IHNldHMubGVuZ3RoICE9PSBwYXJzZWQubGVuZ3RoKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBmaXJzdCA9IHNldHNbMF07XG4gICAgY29uc3QgbGFzdCA9IHNldHNbc2V0cy5sZW5ndGggLSAxXTtcbiAgICAvLyBNZWRpciBmYXRpZ2Egw7puaWNhbWVudGUgZW50cmUgc2VyaWVzIHJlYWxpemFkYXMgY29uIGVsIE1JU01PIHBlc28gYWN0dWFsIChubyBjb250cmEgcmFtcGFzIGRlIGNhbGVudGFtaWVudG8pXG4gICAgY29uc3Qgc2FtZVdlaWdodFNldHMgPSBzZXRzLmZpbHRlcihzID0+IE1hdGguYWJzKHMud2VpZ2h0IC0gbGFzdC53ZWlnaHQpIDwgMC4wMSk7XG4gICAgY29uc3QgZmlyc3RBdFNhbWUgPSBzYW1lV2VpZ2h0U2V0c1swXTtcbiAgICBjb25zdCByaXJEcm9wID0gc2FtZVdlaWdodFNldHMubGVuZ3RoID49IDIgPyBmaXJzdEF0U2FtZS5yaXIgLSBsYXN0LnJpciA6IDA7XG4gICAgY29uc3QgcmVwRHJvcCA9IHNhbWVXZWlnaHRTZXRzLmxlbmd0aCA+PSAyID8gZmlyc3RBdFNhbWUucmVwcyAtIGxhc3QucmVwcyA6IDA7XG4gICAgY29uc3Qgc3RlcEluZm8gPSByZXNvbHZlRXhlcmNpc2VMb2FkU3RlcCh7XG4gICAgICAgIG11c2NsZUdyb3VwOiBvcHRpb25zLm11c2NsZUdyb3VwLFxuICAgICAgICBleGVyY2lzZU5hbWU6IG9wdGlvbnMuZXhlcmNpc2VOYW1lLFxuICAgICAgICBjb25maWc6IG9wdGlvbnMuY29uZmlnLFxuICAgICAgICBzZXNzaW9uczogb3B0aW9ucy5oaXN0b3J5U2Vzc2lvbnMsXG4gICAgICAgIGN1cnJlbnRXZWlnaHQ6IGxhc3Qud2VpZ2h0LFxuICAgIH0pO1xuICAgIGNvbnN0IG1ha2UgPSAod2VpZ2h0LCByZXBzLCByYXRpb25hbGUpID0+ICh7XG4gICAgICAgIHdlaWdodDogcm91bmQyKHdlaWdodCksXG4gICAgICAgIHJlcHM6IE1hdGgubWF4KDEsIE1hdGgucm91bmQocmVwcykpLFxuICAgICAgICByYXRpb25hbGUsXG4gICAgICAgIGJhc2VkT246IHNldHMubGVuZ3RoLFxuICAgICAgICBwaGFzZSxcbiAgICAgICAgc291cmNlOiAnaW50cmEnLFxuICAgICAgICBzdGVwVXNlZDogc3RlcEluZm8uc3RlcCxcbiAgICAgICAgc3RlcFNvdXJjZTogc3RlcEluZm8uc291cmNlLFxuICAgIH0pO1xuICAgIC8vIDEuIFNlcmllIDEgY2xhcmFtZW50ZSBtdXkgbGlnZXJhIChjYWxpYnJhY2nDs24gZW4gZWwgbWlzbW8gZMOtYSlcbiAgICBpZiAoc2V0cy5sZW5ndGggPT09IDEgJiYgZmlyc3QucmlyID49IDMgJiYgZmlyc3QucmVwcyA+PSBoaSAmJiBwaGFzZSAhPT0gJ2RlbG9hZCcpIHtcbiAgICAgICAgY29uc3QgbmV4dFcgPSBzdGVwVXBMb2FkKGZpcnN0LndlaWdodCwgc3RlcEluZm8pO1xuICAgICAgICBpZiAobmV4dFcgIT0gbnVsbCkge1xuICAgICAgICAgICAgY29uc3QgbGFuZGluZyA9IHByb2plY3RMYW5kaW5nUmVwcyhmaXJzdC53ZWlnaHQsIGZpcnN0LnJlcHMsIGZpcnN0LnJpciwgbmV4dFcpO1xuICAgICAgICAgICAgaWYgKGxhbmRpbmcgPj0gbG8pIHtcbiAgICAgICAgICAgICAgICBjb25zdCB0YXJnZXRSID0gbG8gPT09IGhpID8gbG8gOiBNYXRoLm1heChsbywgTWF0aC5taW4oaGksIGxhbmRpbmcpKTtcbiAgICAgICAgICAgICAgICByZXR1cm4gbWFrZShuZXh0VywgdGFyZ2V0UiwgYFNlcmllIDEgbXV5IGPDs21vZGEgKCR7Zmlyc3Qud2VpZ2h0fSBrZyDDlyAke2ZpcnN0LnJlcHN9IGEgUklSICR7Zmlyc3QucmlyfSk6IHB1ZWRlcyBzdWJpciBhICR7bmV4dFd9IGtnIMOXICR7dGFyZ2V0Un0gaG95LmApO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIC8vIDIuIFBlc28gZXhjZXNpdm8gaG95OiBjYcOtc3RlIHBvciBkZWJham8gZGVsIG3DrW5pbW8gZGVsIHJhbmdvIChyZXBzIDwgbG8pLlxuICAgIC8vICAgIFNpIHNvbG8gZmFsdMOzIDEgcmVwIGVuIFNlcmllIDEgZGVudHJvIGRlIHpvbmEgaGlwZXJ0csOzZmljYSAoPj0gNSByZXBzKSwgbWFudMOpbiBsYSBjYXJnYTtcbiAgICAvLyAgICBzaSBjYcOtc3RlIDIrIHJlcHMgYmFqbyBgbG9gLCBiYWphc3RlIGRlIDUgcmVwcyBhbCBmYWxsbyBvIHlhIGxsZXZhcyA+PTIgc2VyaWVzIGNvcnRhcywgYmFqYSAxIGVzY2Fsw7NuIHJlYWwuXG4gICAgaWYgKGxhc3QucmVwcyA8IGxvKSB7XG4gICAgICAgIGNvbnN0IG1pc3NlZEJ5T25lSHlwZXJ0cm9waHkgPSBsYXN0LnJlcHMgPT09IGxvIC0gMSAmJiBsYXN0LnJlcHMgPj0gNSAmJiBzYW1lV2VpZ2h0U2V0cy5sZW5ndGggPT09IDE7XG4gICAgICAgIGlmIChtaXNzZWRCeU9uZUh5cGVydHJvcGh5KSB7XG4gICAgICAgICAgICByZXR1cm4gbWFrZShsYXN0LndlaWdodCwgbG8sIGBRdWVkYXN0ZSBhIDEgcmVwIGRlbCBtw61uaW1vICgke2xhc3QucmVwc30gZGUgJHtsb30pOiBtYW50w6luICR7bGFzdC53ZWlnaHR9IGtnIHkgYnVzY2EgJHtsb30gcmVwcyBsaW1waWFzLmApO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGRvd24gPSBzdGVwRG93bkxvYWQobGFzdC53ZWlnaHQsIHN0ZXBJbmZvKTtcbiAgICAgICAgY29uc3QgZHJvcFJhdGlvID0gZG93biAhPSBudWxsID8gKGxhc3Qud2VpZ2h0IC0gZG93bikgLyBsYXN0LndlaWdodCA6IDE7XG4gICAgICAgIGlmIChkb3duICE9IG51bGwgJiYgZHJvcFJhdGlvIDw9IDAuMzIpIHtcbiAgICAgICAgICAgIHJldHVybiBtYWtlKGRvd24sIGxvLCBgQmFqYXN0ZSBkZWwgcmFuZ28gKCR7bGFzdC5yZXBzfSA8ICR7bG99IHJlcHMpOiByZWR1Y2UgMSBlc2NhbMOzbiBhICR7ZG93bn0ga2cgw5cgJHtsb30gcGFyYSBtYW50ZW5lciBlc3TDrW11bG8gZWZlY3Rpdm8uYCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIGxvLCBgTWFudMOpbiAke2xhc3Qud2VpZ2h0fSBrZyB5IGFwdW50YSBhIGNvbXBsZXRhciBhbCBtZW5vcyAke2xvfSByZXBzIGxpbXBpYXMuYCk7XG4gICAgfVxuICAgIC8vIDMuIEZhdGlnYSBsb2NhbCBzZXZlcmEgYWN1bXVsYWRhICg+PTIgc2VyaWVzIGFsIE1JU01PIHBlc28sIMO6bHRpbWEgYSBSSVIgMCBlbiBlbCBsw61taXRlIGluZmVyaW9yIGNvbiBjYcOtZGEgPj0gMyByZXBzKVxuICAgIGlmIChzYW1lV2VpZ2h0U2V0cy5sZW5ndGggPj0gMiAmJiBsYXN0LnJpciA8PSAwICYmIGxhc3QucmVwcyA8PSBsbyAmJiByZXBEcm9wID49IDMpIHtcbiAgICAgICAgY29uc3QgZG93biA9IHN0ZXBEb3duTG9hZChsYXN0LndlaWdodCwgc3RlcEluZm8pO1xuICAgICAgICBjb25zdCBkcm9wUmF0aW8gPSBkb3duICE9IG51bGwgPyAobGFzdC53ZWlnaHQgLSBkb3duKSAvIGxhc3Qud2VpZ2h0IDogMTtcbiAgICAgICAgaWYgKGRvd24gIT0gbnVsbCAmJiBkcm9wUmF0aW8gPD0gMC4zMikge1xuICAgICAgICAgICAgY29uc3QgdGFyZ2V0UiA9IE1hdGgubWluKGhpLCBsbyArIDEpO1xuICAgICAgICAgICAgcmV0dXJuIG1ha2UoZG93biwgdGFyZ2V0UiwgYENhw61kYSBmdWVydGUgZGUgZmF0aWdhICgtJHtyZXBEcm9wfSByZXBzIGhhc3RhIFJJUiAwKTogYmFqYSAxIGVzY2Fsw7NuIGEgJHtkb3dufSBrZyDDlyAke3RhcmdldFJ9IHBhcmEgbm8gcGVyZGVyIGNhbGlkYWQuYCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLy8gNC4gUklSIDAgZGVudHJvIGRlbCByYW5nbzogbm9ybWFsIGVuIGhpcGVydHJvZmlhIOKGkiBtYW50ZW5lciBtaXNtbyBwZXNvLCBlc3BlcmFyIGNhw61kYSBuYXR1cmFsIGRlIH4xIHJlcFxuICAgIGlmIChsYXN0LnJpciA8PSAwKSB7XG4gICAgICAgIGNvbnN0IGV4cGVjdGVkUmVwcyA9IE1hdGgubWF4KGxvLCBsYXN0LnJlcHMgLSAxKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIGV4cGVjdGVkUmVwcywgYFNlcmllIGFsIGZhbGxvIGRlbnRybyBkZWwgcmFuZ286IG1hbnTDqW4gJHtsYXN0LndlaWdodH0ga2cgeSBidXNjYSAke2V4cGVjdGVkUmVwc30gcmVwcyBsaW1waWFzLmApO1xuICAgIH1cbiAgICAvLyA1LiBab25hIMOzcHRpbWEgZGUgaGlwZXJ0cm9maWEgKFJJUiAx4oCTMik6IHNlcmllcyByZWN0YXMgY29uc2lzdGVudGVzIGVuIGVsIG1pc21vIHBlc29cbiAgICBpZiAobGFzdC5yaXIgPT09IDEgfHwgcmlyRHJvcCA+PSAyKSB7XG4gICAgICAgIGNvbnN0IGV4cGVjdGVkUmVwcyA9IE1hdGgubWF4KGxvLCBsYXN0LnJlcHMgLSAocmlyRHJvcCA+PSAyID8gMSA6IDApKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIGV4cGVjdGVkUmVwcywgYFpvbmEgcHJvZHVjdGl2YSAoUklSICR7bGFzdC5yaXJ9KTogbWFudMOpbiAke2xhc3Qud2VpZ2h0fSBrZyB5IGFwdW50YSBhICR7ZXhwZWN0ZWRSZXBzfSByZXBzLmApO1xuICAgIH1cbiAgICBpZiAobGFzdC5yaXIgPT09IDIpIHtcbiAgICAgICAgY29uc3QgZXhwZWN0ZWRSZXBzID0gTWF0aC5tYXgobG8sIGxhc3QucmVwcyk7XG4gICAgICAgIHJldHVybiBtYWtlKGxhc3Qud2VpZ2h0LCBleHBlY3RlZFJlcHMsIGBCdWVuIGNvbnRyb2wgKFJJUiAyKTogbWFudMOpbiAke2xhc3Qud2VpZ2h0fSBrZyDDlyAke2V4cGVjdGVkUmVwc30gcmVwcy5gKTtcbiAgICB9XG4gICAgLy8gNi4gUklSID49IDMgZGVudHJvIGRlbCByYW5nbzogZW4gZGVzY2FyZ2EgY29uc29saWRhOyBlbiBhY3VtdWxhY2nDs24gZW1wdWphICsxIHJlcCBjb250cm9sYWRhXG4gICAgaWYgKHBoYXNlID09PSAnZGVsb2FkJykge1xuICAgICAgICBjb25zdCB0YXJnZXREZWxvYWRSZXBzID0gTWF0aC5taW4oaGksIE1hdGgubWF4KGxvLCBsYXN0LnJlcHMpKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIHRhcmdldERlbG9hZFJlcHMsIGBEZXNjYXJnYSBjb250cm9sYWRhIChSSVIgJHtsYXN0LnJpcn0pOiBtYW50w6luICR7bGFzdC53ZWlnaHR9IGtnIMOXICR7dGFyZ2V0RGVsb2FkUmVwc30gcmVwcyBzaW4gZm9yemFyLmApO1xuICAgIH1cbiAgICBjb25zdCBwdXNoZWQgPSBNYXRoLm1heChsbywgTWF0aC5taW4oTWF0aC5tYXgoaGksIGxhc3QucmVwcyArIDEpLCBsYXN0LnJlcHMgKyAxKSk7XG4gICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIHB1c2hlZCwgbGFzdC5yZXBzIDwgaGlcbiAgICAgICAgPyBgU2VyaWUgY8OzbW9kYSAoUklSICR7bGFzdC5yaXJ9KTogbWFudMOpbiAke2xhc3Qud2VpZ2h0fSBrZyB5IGVtcHVqYSBhICR7cHVzaGVkfSByZXBzLmBcbiAgICAgICAgOiBgRW4gZWwgdGVjaG8gKCR7bGFzdC5yZXBzfSByZXBzKSBjb24gUklSICR7bGFzdC5yaXJ9OiBtYW50w6luICR7bGFzdC53ZWlnaHR9IGtnIMOXICR7cHVzaGVkfSBob3kgeSBzdWJlIGNhcmdhIGxhIHByw7N4aW1hIHNlc2nDs24uYCk7XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD1oeXBlcnRyb3BoeUxvYWRpbmcuanMubWFwIiwiLyoqIENpdmlsIENETVggcmVhZGluZ3MgYXJlIGRpc3RpbmN0IGZyb20gZWxhcHNlZCBkdXJhdGlvbnMgYW5kIFVUQyBpbnN0YW50cy5cbiAqIE5vIGNsb2NrIGhlcmU6IGFkYXB0ZXJzIHN1cHBseSBub3cuIExlZ2FjeSBib3VuZHMgcmVtYWluIHRoZSB3cml0ZSBwb2xpY3kuICovXG5leHBvcnQgY29uc3QgVFJBSU5JTkdfVElNRVpPTkUgPSAnQW1lcmljYS9NZXhpY29fQ2l0eSc7XG5jb25zdCBjaXZpbEZvcm1hdHRlciA9IG5ldyBJbnRsLkRhdGVUaW1lRm9ybWF0KCdlbi1DQScsIHtcbiAgICB0aW1lWm9uZTogVFJBSU5JTkdfVElNRVpPTkUsIHllYXI6ICdudW1lcmljJywgbW9udGg6ICcyLWRpZ2l0JywgZGF5OiAnMi1kaWdpdCdcbn0pO1xuY29uc3Qgb2Zmc2V0Rm9ybWF0dGVyID0gbmV3IEludGwuRGF0ZVRpbWVGb3JtYXQoJ2VuLVVTJywgeyB0aW1lWm9uZTogVFJBSU5JTkdfVElNRVpPTkUsIHRpbWVab25lTmFtZTogJ3Nob3J0T2Zmc2V0JyB9KTtcbmV4cG9ydCBmdW5jdGlvbiB0cmFpbmluZ0NpdmlsRGF0ZShpbnN0YW50KSB7XG4gICAgcmV0dXJuIGNpdmlsRm9ybWF0dGVyLmZvcm1hdChpbnN0YW50IGluc3RhbmNlb2YgRGF0ZSA/IGluc3RhbnQgOiBuZXcgRGF0ZShpbnN0YW50KSk7XG59XG5leHBvcnQgZnVuY3Rpb24gdHJhaW5pbmdVdGNPZmZzZXRNaW51dGVzKGluc3RhbnQpIHtcbiAgICBjb25zdCBwYXJ0ID0gb2Zmc2V0Rm9ybWF0dGVyLmZvcm1hdFRvUGFydHMoaW5zdGFudCkuZmluZChwID0+IHAudHlwZSA9PT0gJ3RpbWVab25lTmFtZScpPy52YWx1ZSB8fCAnR01ULTYnO1xuICAgIGNvbnN0IG1hdGNoID0gcGFydC5tYXRjaCgvR01UKFsrLV0pKFxcZCspKD86OihcXGQrKSk/Lyk7XG4gICAgaWYgKCFtYXRjaClcbiAgICAgICAgcmV0dXJuIC0zNjA7XG4gICAgY29uc3Qgc2lnbiA9IG1hdGNoWzFdID09PSAnLScgPyAtMSA6IDE7XG4gICAgcmV0dXJuIHNpZ24gKiAocGFyc2VJbnQobWF0Y2hbMl0sIDEwKSAqIDYwICsgKG1hdGNoWzNdID8gcGFyc2VJbnQobWF0Y2hbM10sIDEwKSA6IDApKTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBjaXZpbERheU9mV2VlayhkYXRlU3RyKSB7XG4gICAgcmV0dXJuIG5ldyBEYXRlKGAke2RhdGVTdHJ9VDEyOjAwOjAwWmApLmdldFVUQ0RheSgpO1xufVxuZXhwb3J0IGZ1bmN0aW9uIHNoaWZ0VHJhaW5pbmdDaXZpbERhdGUoZGF0ZVN0ciwgZGF5cykge1xuICAgIGlmICghL15cXGR7NH0tXFxkezJ9LVxcZHsyfSQvLnRlc3QoZGF0ZVN0cikgfHwgIU51bWJlci5pc0ludGVnZXIoZGF5cykpXG4gICAgICAgIHRocm93IG5ldyBSYW5nZUVycm9yKCdJbnZhbGlkIGNpdmlsIGRhdGUvZGF5IGNvdW50Jyk7XG4gICAgY29uc3QgYW5jaG9yID0gbmV3IERhdGUoYCR7ZGF0ZVN0cn1UMTI6MDA6MDBaYCk7XG4gICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUoYW5jaG9yLmdldFRpbWUoKSkgfHwgYW5jaG9yLnRvSVNPU3RyaW5nKCkuc2xpY2UoMCwgMTApICE9PSBkYXRlU3RyKVxuICAgICAgICB0aHJvdyBuZXcgUmFuZ2VFcnJvcignSW52YWxpZCBjaXZpbCBkYXRlJyk7XG4gICAgYW5jaG9yLnNldFVUQ0RhdGUoYW5jaG9yLmdldFVUQ0RhdGUoKSArIGRheXMpO1xuICAgIHJldHVybiBhbmNob3IudG9JU09TdHJpbmcoKS5zbGljZSgwLCAxMCk7XG59XG5leHBvcnQgZnVuY3Rpb24gbGFzdFRyYWluaW5nQ2l2aWxEYXlzKG4sIGluc3RhbnQpIHtcbiAgICBpZiAoIU51bWJlci5pc0ludGVnZXIobikgfHwgbiA8IDApXG4gICAgICAgIHRocm93IG5ldyBSYW5nZUVycm9yKCdJbnZhbGlkIGNpdmlsIGRheSBjb3VudCcpO1xuICAgIGNvbnN0IHRvZGF5ID0gdHJhaW5pbmdDaXZpbERhdGUoaW5zdGFudCksIGRheXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gbiAtIDE7IGkgPj0gMDsgaS0tKVxuICAgICAgICBkYXlzLnB1c2goc2hpZnRUcmFpbmluZ0NpdmlsRGF0ZSh0b2RheSwgLWkpKTtcbiAgICByZXR1cm4gZGF5cztcbn1cbi8qKiBIaXN0b3JpY2FsIHF1ZXJ5L3dyaXRlIGNvbXBhdGliaWxpdHkuIE1heSBiZSB3cm9uZyBvbiBhIDIzLzI1LWhvdXIgZGF5LlxuICogRGVsaWJlcmF0ZWx5IG5hbWVkLCBuZXZlciBzaWxlbnRseSBzdWJzdGl0dXRlZCBpbiBvcGVyYXRpb25zIG9yIGhhc2hlcy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBsZWdhY3lUcmFpbmluZ0RheUJvdW5kcyhpbnN0YW50KSB7XG4gICAgY29uc3QgZGF0ZVN0ciA9IHRyYWluaW5nQ2l2aWxEYXRlKGluc3RhbnQpLCBvZmZzZXRNaW4gPSB0cmFpbmluZ1V0Y09mZnNldE1pbnV0ZXMoaW5zdGFudCk7XG4gICAgY29uc3Qgc2lnbiA9IG9mZnNldE1pbiA8PSAwID8gJy0nIDogJysnLCBhYnMgPSBNYXRoLmFicyhvZmZzZXRNaW4pO1xuICAgIGNvbnN0IG9mZnNldFN0ciA9IGAke3NpZ259JHtTdHJpbmcoTWF0aC5mbG9vcihhYnMgLyA2MCkpLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKGFicyAlIDYwKS5wYWRTdGFydCgyLCAnMCcpfWA7XG4gICAgY29uc3Qgc3RhcnQgPSBuZXcgRGF0ZShgJHtkYXRlU3RyfVQwMDowMDowMCR7b2Zmc2V0U3RyfWApO1xuICAgIHJldHVybiB7IHN0YXJ0LCBlbmQ6IG5ldyBEYXRlKHN0YXJ0LmdldFRpbWUoKSArIDg2NDAwMDAwKSwgZGF0ZVN0ciB9O1xufVxuZnVuY3Rpb24gY2l2aWxNaWRuaWdodChkYXRlU3RyKSB7XG4gICAgY29uc3QgdXRjID0gbmV3IERhdGUoYCR7ZGF0ZVN0cn1UMDA6MDA6MDBaYCkuZ2V0VGltZSgpO1xuICAgIGxldCBjYW5kaWRhdGUgPSB1dGM7XG4gICAgLy8gQ0RNWCB0cmFuc2l0aW9ucyBvY2N1cnJlZCBhZnRlciBtaWRuaWdodC4gUmVzb2x2ZSBvZmZzZXQgYXQgbWlkbmlnaHQgaXRzZWxmLFxuICAgIC8vIGluZGVwZW5kZW50bHkgZm9yIGJvdGggZGF0ZXM7IG5ldmVyIGFkZCAyNGggdG8gYSBsb2NhbCBtaWRuaWdodC5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgICBjb25zdCBuZXh0ID0gdXRjIC0gdHJhaW5pbmdVdGNPZmZzZXRNaW51dGVzKG5ldyBEYXRlKGNhbmRpZGF0ZSkpICogNjAwMDA7XG4gICAgICAgIGlmIChuZXh0ID09PSBjYW5kaWRhdGUpXG4gICAgICAgICAgICByZXR1cm4gbmV3IERhdGUobmV4dCk7XG4gICAgICAgIGNhbmRpZGF0ZSA9IG5leHQ7XG4gICAgfVxuICAgIHRocm93IG5ldyBSYW5nZUVycm9yKCdDRE1YIG1pZG5pZ2h0IGRpZCBub3QgcmVzb2x2ZScpO1xufVxuZXhwb3J0IGZ1bmN0aW9uIHRyYWluaW5nQ2l2aWxEYXlCb3VuZHMoaW5zdGFudCkge1xuICAgIGNvbnN0IGRhdGVTdHIgPSB0cmFpbmluZ0NpdmlsRGF0ZShpbnN0YW50KTtcbiAgICByZXR1cm4geyBzdGFydDogY2l2aWxNaWRuaWdodChkYXRlU3RyKSwgZW5kOiBjaXZpbE1pZG5pZ2h0KHNoaWZ0VHJhaW5pbmdDaXZpbERhdGUoZGF0ZVN0ciwgMSkpLCBkYXRlU3RyIH07XG59XG4vKiogTW9uZGF5Li5TdW5kYXkgYm91bmRzLCBpbmNsdWRpbmcgU3VuZGF5cyBhbmQgeWVhci9tb250aCBjcm9zc2luZ3MuICovXG5leHBvcnQgZnVuY3Rpb24gdHJhaW5pbmdDaXZpbFdlZWsoaW5zdGFudCkge1xuICAgIGNvbnN0IGRhdGVTdHIgPSB0cmFpbmluZ0NpdmlsRGF0ZShpbnN0YW50KSwgd2Vla2RheSA9IGNpdmlsRGF5T2ZXZWVrKGRhdGVTdHIpO1xuICAgIGNvbnN0IHN0YXJ0RGF5ID0gc2hpZnRUcmFpbmluZ0NpdmlsRGF0ZShkYXRlU3RyLCAtKCh3ZWVrZGF5ICsgNikgJSA3KSk7XG4gICAgcmV0dXJuIHsgc3RhcnREYXksIGVuZERheUV4Y2x1c2l2ZTogc2hpZnRUcmFpbmluZ0NpdmlsRGF0ZShzdGFydERheSwgNykgfTtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWNhbGVuZGFyLmpzLm1hcCIsImZ1bmN0aW9uIGFkZFRyYWluaW5nTG9hZCh0b3RhbCwgcywgcG9saWN5KSB7XG4gICAgY29uc3QgcGRmID0gcG9saWN5ID09PSAnbGVnYWN5LXBkZi16ZXJvLWZhbGxiYWNrJztcbiAgICBjb25zdCB3ID0gcGRmID8gTnVtYmVyKHMud2VpZ2h0KSB8fCAwIDogTnVtYmVyKHMud2VpZ2h0IHx8IDApO1xuICAgIGNvbnN0IHIgPSBwZGYgPyBOdW1iZXIocy5yZXBzKSB8fCAwIDogTnVtYmVyKHMucmVwcyB8fCAwKTtcbiAgICB0b3RhbCArPSB3ICogcjtcbiAgICBpZiAocG9saWN5ID09PSAncmVjb3JkZWQtc2lkZXMnKSB7XG4gICAgICAgIHRvdGFsICs9IE51bWJlcihzLndlaWdodFJpZ2h0IHx8IDApICogTnVtYmVyKHMucmVwc1JpZ2h0IHx8IDApO1xuICAgIH1cbiAgICBlbHNlIGlmIChwb2xpY3kgIT09ICdsZWZ0LW9ubHknICYmIChzLndlaWdodFJpZ2h0ICE9IG51bGwgfHwgcy5yZXBzUmlnaHQgIT0gbnVsbCkpIHtcbiAgICAgICAgdG90YWwgKz0gcGRmID8gKE51bWJlcihzLndlaWdodFJpZ2h0KSB8fCB3KSAqIChOdW1iZXIocy5yZXBzUmlnaHQpIHx8IHIpXG4gICAgICAgICAgICA6IE51bWJlcihzLndlaWdodFJpZ2h0ID8/IHMud2VpZ2h0ID8/IDApICogTnVtYmVyKHMucmVwc1JpZ2h0ID8/IHMucmVwcyA/PyAwKTtcbiAgICB9XG4gICAgcmV0dXJuIHRvdGFsO1xufVxuZXhwb3J0IGZ1bmN0aW9uIHRyYWluaW5nTG9hZFZvbHVtZShzZXRzLCBwb2xpY3kpIHtcbiAgICBsZXQgdG90YWwgPSAwO1xuICAgIGZvciAoY29uc3QgcyBvZiBzZXRzKVxuICAgICAgICB0b3RhbCA9IGFkZFRyYWluaW5nTG9hZCh0b3RhbCwgcywgcG9saWN5KTtcbiAgICByZXR1cm4gdG90YWw7XG59XG5leHBvcnQgZnVuY3Rpb24gdHJhaW5pbmdTZXNzaW9uTG9hZFN1bW1hcnkoc2Vzc2lvbnMpIHtcbiAgICAvLyBLZWVwIHNlcXVlbnRpYWwgYWRkaXRpb24gYWNyb3NzIHNlc3Npb25zIChkbyBub3Qgc3VtIHBlci1zZXNzaW9uIHN1YnRvdGFscykuXG4gICAgbGV0IHRvdGFsID0gMCwgc2V0cyA9IDA7XG4gICAgZm9yIChjb25zdCBzZXNzaW9uIG9mIHNlc3Npb25zKVxuICAgICAgICBmb3IgKGNvbnN0IHMgb2Ygc2Vzc2lvbi5zZXRzIHx8IFtdKSB7XG4gICAgICAgICAgICB0b3RhbCA9IGFkZFRyYWluaW5nTG9hZCh0b3RhbCwgcywgJ2luaGVyaXQtbWlzc2luZy1yaWdodCcpO1xuICAgICAgICAgICAgc2V0cysrO1xuICAgICAgICB9XG4gICAgcmV0dXJuIHsgdm9sdW1lOiB0b3RhbCwgc2V0cyB9O1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9dm9sdW1lLmpzLm1hcCIsImV4cG9ydCBmdW5jdGlvbiBnZXRBY3RpdmVUcmFpbmluZ0Jsb2NrKGJsb2Nrcykge1xuICAgIGNvbnN0IHN0YXJ0ZWQgPSAoYmxvY2tzIHx8IFtdKS5maWx0ZXIoYiA9PiBiLnN0YXJ0ZWRBdCAhPSBudWxsKTtcbiAgICBpZiAoIXN0YXJ0ZWQubGVuZ3RoKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gc3RhcnRlZC5yZWR1Y2UoKGxhdGVzdCwgYikgPT4gKGIuc3RhcnRlZEF0ICYmIGxhdGVzdC5zdGFydGVkQXQgJiYgYi5zdGFydGVkQXQuZ2V0VGltZSgpID4gbGF0ZXN0LnN0YXJ0ZWRBdC5nZXRUaW1lKCkgPyBiIDogbGF0ZXN0KSwgc3RhcnRlZFswXSk7XG59XG5leHBvcnQgZnVuY3Rpb24gZWxhcHNlZFdlZWtJbkJsb2NrKGJsb2NrLCBub3cpIHtcbiAgICBpZiAoIWJsb2NrPy5zdGFydGVkQXQpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGRheXNTaW5jZSA9IE1hdGguZmxvb3IoKG5vdy5nZXRUaW1lKCkgLSBibG9jay5zdGFydGVkQXQuZ2V0VGltZSgpKSAvIDg2NDAwMDAwKTtcbiAgICByZXR1cm4gTWF0aC5mbG9vcihkYXlzU2luY2UgLyA3KSArIDE7XG59XG5leHBvcnQgZnVuY3Rpb24gcm91dGluZVBoYXNlU3RhdHVzQXQocm91dGluZSwgbm93KSB7XG4gICAgY29uc3QgYWN0aXZlQmxvY2sgPSBnZXRBY3RpdmVUcmFpbmluZ0Jsb2NrKHJvdXRpbmUuYmxvY2tzIHx8IFtdKTtcbiAgICBpZiAoYWN0aXZlQmxvY2spXG4gICAgICAgIHJldHVybiB7IGlzRGVsb2FkOiBhY3RpdmVCbG9jay5waGFzZSA9PT0gJ2RlbG9hZCcsIHNvdXJjZTogJ2Jsb2NrJywgcGhhc2U6IGFjdGl2ZUJsb2NrLnBoYXNlLCBibG9jazogYWN0aXZlQmxvY2sgfTtcbiAgICBpZiAocm91dGluZS5hZGFwdGl2ZURlbG9hZFVudGlsICYmIHJvdXRpbmUuYWRhcHRpdmVEZWxvYWRVbnRpbC5nZXRUaW1lKCkgPiBub3cuZ2V0VGltZSgpKSB7XG4gICAgICAgIHJldHVybiB7IGlzRGVsb2FkOiB0cnVlLCBzb3VyY2U6ICdhZGFwdGl2ZScsIHBoYXNlOiAnZGVsb2FkJywgdW50aWw6IHJvdXRpbmUuYWRhcHRpdmVEZWxvYWRVbnRpbCB9O1xuICAgIH1cbiAgICByZXR1cm4geyBpc0RlbG9hZDogZmFsc2UsIHNvdXJjZTogbnVsbCwgcGhhc2U6IG51bGwgfTtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPW1lc29jeWNsZXMuanMubWFwIiwiY29uc3QgU1RPUFdPUkRTID0gbmV3IFNldChbJ2RlJywgJ2RlbCcsICdsYScsICdlbCcsICdsb3MnLCAnbGFzJywgJ2VuJywgJ28nLCAndScsICd5JywgJ2EnLCAnY29uJywgJ2FsJywgJ3BhcmEnLCAndW5hJywgJ3VuJ10pO1xuLy8gR3J1cG9zIG11c2N1bGFyZXM6IGN1YW5kbyBhcGFyZWNlbiBFTlRSRSBQQVLDiU5URVNJUyBzb24gdW5hIGFjbGFyYWNpw7NuXG4vLyByZWR1bmRhbnRlIChcImN1cmwgbWFydGlsbG8gKGLDrWNlcHMpXCIpIHkgZGViZW4gaWdub3JhcnNlLiBGdWVyYSBkZSBwYXLDqW50ZXNpc1xuLy8gc8OtIHB1ZWRlbiBzZXIgcGFydGUgZGVsIG5vbWJyZSAoXCJjdXJsIGZlbW9yYWxcIiksIGFzw60gcXVlIE5PIHNlIHRvY2FuIGFow60uXG5jb25zdCBNVVNDTEVfV09SRFMgPSBuZXcgU2V0KFtcbiAgICAnYmljZXBzJywgJ3RyaWNlcHMnLCAncGVjaG8nLCAncGVjdG9yYWwnLCAncGVjdG9yYWxlcycsICdlc3BhbGRhJywgJ2RvcnNhbCcsICdkb3JzYWxlcycsXG4gICAgJ2hvbWJybycsICdob21icm9zJywgJ2RlbHRvaWRlcycsICdwaWVybmEnLCAncGllcm5hcycsICdjdWFkcmljZXBzJywgJ2N1YWRyaWNlcCcsXG4gICAgJ2ZlbW9yYWwnLCAnZmVtb3JhbGVzJywgJ2dsdXRlbycsICdnbHV0ZW9zJywgJ2dlbWVsbycsICdnZW1lbG9zJywgJ3BhbnRvcnJpbGxhJywgJ3BhbnRvcnJpbGxhcycsXG4gICAgJ2NvcmUnLCAnYWJkb21lbicsICdhYmRvbWluYWxlcycsICdhYnMnLCAndHJhcGVjaW8nLCAndHJhcGVjaW9zJywgJ2FudGVicmF6bycsICdhbnRlYnJhem9zJyxcbiAgICAnYWR1Y3RvcicsICdhZHVjdG9yZXMnLCAnYWJkdWN0b3InLCAnYWJkdWN0b3JlcycsXG5dKTtcbi8vIFF1aXRhIGxvcyBwYXLDqW50ZXNpcyBjdXlvIGNvbnRlbmlkbyBlcyBzb2xvIHVuIGdydXBvIG11c2N1bGFyIChhY2xhcmFjacOzbikuXG4vLyBFbCByZXN0byBkZSBwYXLDqW50ZXNpcyAoZXF1aXBhbWllbnRvLCB2YXJpYW50ZSkgc2UgY29uc2VydmEgc2luIGxvcyBzw61tYm9sb3MuXG5mdW5jdGlvbiBzdHJpcE11c2NsZVBhcmVudGhldGljYWxzKHMpIHtcbiAgICByZXR1cm4gcy5yZXBsYWNlKC9cXCgoW14pXSopXFwpL2csIChfLCBpbm5lcikgPT4ge1xuICAgICAgICBjb25zdCB3b3JkcyA9IGlubmVyLnRvTG93ZXJDYXNlKCkubm9ybWFsaXplKCdORkQnKS5yZXBsYWNlKC9bzIAtza9dL2csICcnKVxuICAgICAgICAgICAgLnNwbGl0KC9bXFxzLC9dKy8pLmZpbHRlcihCb29sZWFuKTtcbiAgICAgICAgY29uc3QgYWxsTXVzY2xlID0gd29yZHMubGVuZ3RoID4gMCAmJiB3b3Jkcy5ldmVyeSh3ID0+IE1VU0NMRV9XT1JEUy5oYXModykpO1xuICAgICAgICByZXR1cm4gYWxsTXVzY2xlID8gJyAnIDogYCAke2lubmVyfSBgO1xuICAgIH0pO1xufVxuLy8gU2luw7NuaW1vcyAvIGFicmV2aWF0dXJhcyAvIHBsdXJhbGVzIOKGkiBmb3JtYSBjYW7Ds25pY2EuIENvbnNlcnZhZG9yIGEgcHJvcMOzc2l0by5cbmNvbnN0IFNZTk9OWU1TID0ge1xuICAgIGVsZXY6ICdlbGV2YWNpb24nLCBlbGV2YWNpb25lczogJ2VsZXZhY2lvbicsIGVsZXZhY2lvbjogJ2VsZXZhY2lvbicsXG4gICAgbGF0ZXJhbDogJ2xhdGVyYWwnLCBsYXRlcmFsZXM6ICdsYXRlcmFsJywgbGF0OiAnbGF0ZXJhbCcsXG4gICAgZXh0OiAnZXh0ZW5zaW9uJywgZXh0ZW5zaW9uOiAnZXh0ZW5zaW9uJywgZXh0ZW5zaW9uZXM6ICdleHRlbnNpb24nLFxuICAgIGZsZXg6ICdmbGV4aW9uJywgZmxleGlvbjogJ2ZsZXhpb24nLCBmbGV4aW9uZXM6ICdmbGV4aW9uJyxcbiAgICBjdXJsczogJ2N1cmwnLCBjdXJsOiAnY3VybCcsXG4gICAgY3J1Y2U6ICdjcnVjZScsIGNydWNlczogJ2NydWNlJyxcbiAgICBtYXE6ICdtYXF1aW5hJywgbWFxdWluYTogJ21hcXVpbmEnLFxuICAgIG1hbmN1ZXJuYTogJ21hbmN1ZXJuYScsIG1hbmN1ZXJuYXM6ICdtYW5jdWVybmEnLFxuICAgIHBvc3Q6ICdwb3N0ZXJpb3InLCBwb3N0ZXJpb3I6ICdwb3N0ZXJpb3InLFxuICAgIGFudDogJ2FudGVyaW9yJywgYW50ZXJpb3I6ICdhbnRlcmlvcicsXG4gICAgdW5pbGF0OiAndW5pbGF0ZXJhbCcsIHVuaWxhdGVyYWw6ICd1bmlsYXRlcmFsJyxcbiAgICBiaWxhdDogJ2JpbGF0ZXJhbCcsIGJpbGF0ZXJhbDogJ2JpbGF0ZXJhbCcsXG4gICAgcGllcm5hOiAncGllcm5hJywgcGllcm5hczogJ3BpZXJuYScsXG4gICAgaW52ZXJzbzogJ2ludmVyc28nLCBpbnZlcnNvczogJ2ludmVyc28nLFxuICAgIHNlbnRhZG86ICdzZW50YWRvJywgc2VudGFkYTogJ3NlbnRhZG8nLFxufTtcbi8vIE5vcm1hbGl6YWNpw7NuIGxpZ2VyYSBwYXJhIG1vc3RyYXIvY29tcGFyYXIgZGUgZm9ybWEgYsOhc2ljYTpcbi8vIG1pbsO6c2N1bGFzLCBzaW4gdGlsZGVzLCBzaW4gcHJlZmlqbyBkZSBvcmRlbiAoXCJBMS5cIiwgXCIxKVwiKSwgcHVudHVhY2nDs24g4oaSIGVzcGFjaW8uXG5leHBvcnQgZnVuY3Rpb24gbm9ybWFsaXplRXhlcmNpc2VOYW1lKG5hbWUpIHtcbiAgICByZXR1cm4gc3RyaXBNdXNjbGVQYXJlbnRoZXRpY2FscyhuYW1lIHx8ICcnKVxuICAgICAgICAudG9Mb3dlckNhc2UoKVxuICAgICAgICAubm9ybWFsaXplKCdORkQnKS5yZXBsYWNlKC9bzIAtza9dL2csICcnKSAvLyBxdWl0YSB0aWxkZXNcbiAgICAgICAgLnJlcGxhY2UoL15bYS16XT9cXGQrWy4pOlxcLVxcc10rL2ksICcnKSAvLyBwcmVmaWpvIGRlIG9yZGVuOiBcImExLlwiLCBcIjEpXCIsIFwiMyAtIFwiXG4gICAgICAgIC5yZXBsYWNlKC9bKCknXCLCtGAuLDsvXS9nLCAnICcpIC8vIHB1bnR1YWNpw7NuIOKGkiBlc3BhY2lvXG4gICAgICAgIC5yZXBsYWNlKC9cXHMrL2csICcgJylcbiAgICAgICAgLnRyaW0oKTtcbn1cbi8vIENsYXZlIGNhbsOzbmljYSByb2J1c3RhIHBhcmEgQUdSVVBBUiB2YXJpYW50ZXMgZGVsIG1pc21vIGVqZXJjaWNpby5cbi8vIFF1aXRhIHJlbGxlbm8geSB1bmlmaWNhIHNpbsOzbmltb3MvcGx1cmFsZXMuIE5vIHJlb3JkZW5hIHRva2VucyBwYXJhIG5vXG4vLyBmdXNpb25hciBtb3ZpbWllbnRvcyBkaXN0aW50b3MgcG9yIGFjY2lkZW50ZS5cbmV4cG9ydCBmdW5jdGlvbiBjYW5vbmljYWxFeGVyY2lzZUtleShuYW1lKSB7XG4gICAgY29uc3QgdG9rZW5zID0gbm9ybWFsaXplRXhlcmNpc2VOYW1lKG5hbWUpXG4gICAgICAgIC5zcGxpdCgnICcpXG4gICAgICAgIC5maWx0ZXIodCA9PiB0ICYmICFTVE9QV09SRFMuaGFzKHQpKVxuICAgICAgICAubWFwKHQgPT4gU1lOT05ZTVNbdF0gfHwgdCk7XG4gICAgcmV0dXJuIHRva2Vucy5qb2luKCcgJyk7XG59XG4vLyDCv1NvbiBlbCBtaXNtbyBlamVyY2ljaW8gKHBvciBub21icmUpP1xuZXhwb3J0IGZ1bmN0aW9uIGlzU2FtZUV4ZXJjaXNlKGEsIGIpIHtcbiAgICByZXR1cm4gY2Fub25pY2FsRXhlcmNpc2VLZXkoYSkgPT09IGNhbm9uaWNhbEV4ZXJjaXNlS2V5KGIpO1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9ZXhlcmNpc2VJZGVudGl0eS5qcy5tYXAiLCJpbXBvcnQgeyBjYW5vbmljYWxFeGVyY2lzZUtleSB9IGZyb20gJy4vZXhlcmNpc2VJZGVudGl0eS5qcyc7XG5pbXBvcnQgeyBjYXBwZWRFcGxleTFSTSBhcyBlcGxleTFSTSB9IGZyb20gJy4vcGVyZm9ybWFuY2UuanMnO1xuaW1wb3J0IHsgcGVyc29uYWxSZWNvcmRFcGxleTFSTSB9IGZyb20gJy4vcGVyc29uYWxSZWNvcmRzLmpzJztcbmltcG9ydCB7IGVmZmVjdGl2ZVdvcmtvdXRTZXQgfSBmcm9tICcuL3NtYXJ0TG9hZGluZy5qcyc7XG5pbXBvcnQgeyB0cmFpbmluZ0NpdmlsRGF0ZSB9IGZyb20gJy4vY2FsZW5kYXIuanMnO1xuZnVuY3Rpb24gZWZmZWN0aXZlU2V0KHNldCkge1xuICAgIGNvbnN0IHcgPSBwYXJzZUZsb2F0KGAke3NldC53ZWlnaHR9YCk7XG4gICAgY29uc3QgciA9IHBhcnNlSW50KGAke3NldC5yZXBzfWApO1xuICAgIGlmICghdyB8fCAhcilcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgaGFzUmlnaHQgPSBzZXQud2VpZ2h0UmlnaHQgIT0gbnVsbCB8fCBzZXQucmVwc1JpZ2h0ICE9IG51bGw7XG4gICAgY29uc3Qgd2VpZ2h0ID0gaGFzUmlnaHQgPyBNYXRoLm1pbih3LCBwYXJzZUZsb2F0KGAke3NldC53ZWlnaHRSaWdodCA/PyB3fWApKSA6IHc7XG4gICAgY29uc3QgcmVwcyA9IGhhc1JpZ2h0ID8gTWF0aC5taW4ociwgcGFyc2VJbnQoYCR7c2V0LnJlcHNSaWdodCA/PyByfWApKSA6IHI7XG4gICAgcmV0dXJuIHsgd2VpZ2h0LCByZXBzIH07XG59XG4vLyBBZ3J1cGEgZWwgaGlzdG9yaWFsIGRlIHdvcmtvdXRzIHBvciBlamVyY2ljaW8gQ0FOw5NOSUNPIChjb25zb2xpZGFuZG8gdmFyaWFudGVzXG4vLyBkZSBub21icmUpLiBEZXZ1ZWx2ZSB1biBNYXA6IGNsYXZlIGNhbsOzbmljYSAtPiB7IG5hbWVzLCBtdXNjbGVHcm91cCwgc2Vzc2lvbnMgfVxuLy8gZG9uZGUgc2Vzc2lvbnMgPSBbeyBkYXRlLCBiZXN0MVJNLCB3ZWlnaHQsIHJlcHMgfV0gb3JkZW5hZGFzIHBvciBmZWNoYSAoYXNjKS5cbi8vIFVuYSBcInNlc2nDs25cIiBlcyB1biBkw61hIGxvY2FsIGRpc3RpbnRvIChubyBzZSBwYXJ0ZSB1bmEgc2VzacOzbiBub2N0dXJuYSBlbiBkb3MpLlxuZXhwb3J0IGZ1bmN0aW9uIGdyb3VwVHJhaW5pbmdIaXN0b3J5KGhpc3RvcnksIGRheUtleSkge1xuICAgIGNvbnN0IHBlbmRpbmcgPSBuZXcgTWFwKCk7XG4gICAgKGhpc3RvcnkgfHwgW10pLmZvckVhY2god29ya291dCA9PiB7XG4gICAgICAgIGNvbnN0IHJhd05hbWUgPSB3b3Jrb3V0LmV4ZXJjaXNlPy5uYW1lO1xuICAgICAgICBpZiAoIXJhd05hbWUpXG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIGNvbnN0IGtleSA9IGNhbm9uaWNhbEV4ZXJjaXNlS2V5KHJhd05hbWUpO1xuICAgICAgICBpZiAoIWtleSlcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgbGV0IGcgPSBwZW5kaW5nLmdldChrZXkpO1xuICAgICAgICBpZiAoIWcpIHtcbiAgICAgICAgICAgIGcgPSB7IG5hbWVzOiBuZXcgU2V0KCksIG11c2NsZUdyb3VwOiBudWxsLCBieURhdGU6IHt9IH07XG4gICAgICAgICAgICBwZW5kaW5nLnNldChrZXksIGcpO1xuICAgICAgICB9XG4gICAgICAgIGcubmFtZXMuYWRkKHJhd05hbWUpO1xuICAgICAgICBpZiAoIWcubXVzY2xlR3JvdXAgJiYgd29ya291dC5leGVyY2lzZT8ubXVzY2xlR3JvdXApXG4gICAgICAgICAgICBnLm11c2NsZUdyb3VwID0gd29ya291dC5leGVyY2lzZS5tdXNjbGVHcm91cDtcbiAgICAgICAgY29uc3QgZGF0ZUtleSA9IGRheUtleSh3b3Jrb3V0LmRhdGUpO1xuICAgICAgICAod29ya291dC5zZXRzIHx8IFtdKS5mb3JFYWNoKHNldCA9PiB7XG4gICAgICAgICAgICBjb25zdCBlZmYgPSBlZmZlY3RpdmVTZXQoc2V0KTtcbiAgICAgICAgICAgIGlmICghZWZmKVxuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIChnLmJ5RGF0ZVtkYXRlS2V5XSB8fCAoZy5ieURhdGVbZGF0ZUtleV0gPSBbXSkpLnB1c2goZWZmKTtcbiAgICAgICAgfSk7XG4gICAgfSk7XG4gICAgY29uc3QgZ3JvdXBzID0gbmV3IE1hcCgpO1xuICAgIGZvciAoY29uc3QgW2tleSwgZ10gb2YgcGVuZGluZykge1xuICAgICAgICBjb25zdCBzZXNzaW9ucyA9IE9iamVjdC5rZXlzKGcuYnlEYXRlKS5zb3J0KCkubWFwKGRhdGVLZXkgPT4ge1xuICAgICAgICAgICAgY29uc3Qgc2V0cyA9IGcuYnlEYXRlW2RhdGVLZXldO1xuICAgICAgICAgICAgbGV0IGJlc3QgPSB7IHdlaWdodDogMCwgcmVwczogMCwgcm06IDAgfTtcbiAgICAgICAgICAgIGZvciAoY29uc3QgcyBvZiBzZXRzKSB7XG4gICAgICAgICAgICAgICAgY29uc3Qgcm0gPSBlcGxleTFSTShzLndlaWdodCwgcy5yZXBzKTtcbiAgICAgICAgICAgICAgICBpZiAocm0gPiBiZXN0LnJtKVxuICAgICAgICAgICAgICAgICAgICBiZXN0ID0geyB3ZWlnaHQ6IHMud2VpZ2h0LCByZXBzOiBzLnJlcHMsIHJtIH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByZXR1cm4geyBkYXRlOiBkYXRlS2V5LCBiZXN0MVJNOiBiZXN0LnJtLCB3ZWlnaHQ6IGJlc3Qud2VpZ2h0LCByZXBzOiBiZXN0LnJlcHMsIHNldHMgfTtcbiAgICAgICAgfSk7XG4gICAgICAgIGdyb3Vwcy5zZXQoa2V5LCB7IG5hbWVzOiBnLm5hbWVzLCBtdXNjbGVHcm91cDogZy5tdXNjbGVHcm91cCwgc2Vzc2lvbnMgfSk7XG4gICAgfVxuICAgIHJldHVybiBncm91cHM7XG59XG4vLyAxUk0gXCJhY3R1YWxcIiByb2J1c3RvOiBlbCBtZWpvciBkZSBsYXMgw7psdGltYXMgTiBzZXNpb25lcyAoZXZpdGEgcXVlIHVuIG1hbCBkw61hXG4vLyBodW5kYSBlbCBwdW50byBkZSBwYXJ0aWRhIG8gcXVlIHVuIHBpY28gYW50aWd1byBsbyBpbmZsZSkuIMOac2FsbyBwYXJhIHRlbmRlbmNpYXNcbi8vIGdlbmVyYWxlcyAocC4gZWouIGxhIHBlbmRpZW50ZSBkZSBwcm9ncmVzbyk7IHBhcmEganV6Z2FyIHNpIHNlIENVTVBMScOTIHVuYSBtZXRhXG4vLyBjb25jcmV0YSB1c2EgYmVzdE9uZVJlcE1heEZvclRhcmdldCwgcXVlIGVzIG3DoXMgY29uc2VydmFkb3IuXG5leHBvcnQgZnVuY3Rpb24gYmVzdDFSTVJlY2VudChzZXNzaW9ucywgbiA9IDMpIHtcbiAgICBpZiAoIXNlc3Npb25zIHx8ICFzZXNzaW9ucy5sZW5ndGgpXG4gICAgICAgIHJldHVybiAwO1xuICAgIGNvbnN0IHJlY2VudCA9IHNlc3Npb25zLnNsaWNlKC1uKTtcbiAgICByZXR1cm4gTWF0aC5tYXgoMCwgLi4ucmVjZW50Lm1hcChzID0+IHMuYmVzdDFSTSB8fCAwKSk7XG59XG4vLyAxUk0gXCJjZXJjYW5vIGEgbGEgbWV0YVwiOiBlbCBtZWpvciBFcGxleSBlbnRyZSBzZXJpZXMgY29uIHJlcHMgPD0gdGFyZ2V0UmVwcyArIDEsXG4vLyBkZSBsYXMgw7psdGltYXMgTiBzZXNpb25lcyBxdWUgU8ONIHRlbmdhbiB1bmEgc2VyaWUgYXPDrSBkZSBjZXJjYW5hIGFsIG9iamV0aXZvLlxuLy9cbi8vIFBvciBxdcOpOiBlbCBFcGxleSBkZSB1bmEgc2VyaWUgc3VibcOheGltYSBkZSBtdWNoYXMgcmVwcyAocC4gZWouIDEwMGtnIHg3KSBwdWVkZVxuLy8gc3VwZXJhciBlbiB0ZW9yw61hIGVsIGRlIHVuIGludGVudG8gcmVhbCBjZXJjYW5vIGFsIG3DoXhpbW8gKHAuIGVqLiAxMTVrZyB4MSByZWFsLFxuLy8gYSBSUEUgMTApIHNvbG8gcG9ycXVlIGxhIGbDs3JtdWxhIGV4dHJhcG9sYSBtdWNobyBtw6FzIGxlam9zLiBTaSBlc2Egc2VyaWUgZGUgN1xuLy8gcmVwcyBvY3VycmnDsyBlbCBtaXNtbyBkw61hIHF1ZSB1biBpbnRlbnRvIHJlYWwgZGUgMSByZXAsIHRvbWFyIFwiZWwgbWVqb3IgRXBsZXlcbi8vIGRlbCBkw61hXCIgc2UgcXVlZGEgY29uIGxhIGV4dHJhcG9sYWNpw7NuIGVuIHZleiBkZWwgZGF0byByZWFsLiBMaW1pdGFyIGxhcyBzZXJpZXNcbi8vIGVsZWdpYmxlcyBhIGxhcyBjZXJjYW5hcyBlbiByZXBzIGFsIG9iamV0aXZvIGV2aXRhIGVzZSBmYWxzbyBwb3NpdGl2byB5IGhhY2UgcXVlXG4vLyBcImN1bXBsaWRvXCIgc29sbyBkZXBlbmRhIGRlIGVzZnVlcnpvcyBnZW51aW5hbWVudGUgY2VyY2Fub3MgYSBlc2EgZXhpZ2VuY2lhLlxuLy8gU2VzaW9uZXMgc2luIG5pbmd1bmEgc2VyaWUgZWxlZ2libGUgZXNlIGTDrWEgbm8gY3VlbnRhbiBjb21vIGV2aWRlbmNpYSAobmkgYVxuLy8gZmF2b3IgbmkgZW4gY29udHJhKSBwYXJhIGVzdGEgbWV0YS5cbmV4cG9ydCBmdW5jdGlvbiBiZXN0T25lUmVwTWF4Rm9yVGFyZ2V0KHNlc3Npb25zLCB0YXJnZXRSZXBzLCBuID0gMykge1xuICAgIGlmICghc2Vzc2lvbnMgfHwgIXNlc3Npb25zLmxlbmd0aClcbiAgICAgICAgcmV0dXJuIDA7XG4gICAgY29uc3QgbWF4RWxpZ2libGVSZXBzID0gKE51bWJlcih0YXJnZXRSZXBzKSB8fCAxKSArIDE7XG4gICAgY29uc3QgZWxpZ2libGUgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHMgb2Ygc2Vzc2lvbnMpIHtcbiAgICAgICAgY29uc3QgZGF5U2V0cyA9IChzLnNldHMgJiYgcy5zZXRzLmxlbmd0aCkgPyBzLnNldHMgOiBbeyB3ZWlnaHQ6IHMud2VpZ2h0LCByZXBzOiBzLnJlcHMgfV07XG4gICAgICAgIGNvbnN0IGJlc3RFbGlnaWJsZVJNID0gTWF0aC5tYXgoMCwgLi4uZGF5U2V0cy5maWx0ZXIoeCA9PiBOdW1iZXIoeC5yZXBzKSA8PSBtYXhFbGlnaWJsZVJlcHMpLm1hcCh4ID0+IGVwbGV5MVJNKHgud2VpZ2h0LCB4LnJlcHMpKSk7XG4gICAgICAgIGlmIChiZXN0RWxpZ2libGVSTSA+IDApXG4gICAgICAgICAgICBlbGlnaWJsZS5wdXNoKGJlc3RFbGlnaWJsZVJNKTtcbiAgICB9XG4gICAgY29uc3QgcmVjZW50ID0gZWxpZ2libGUuc2xpY2UoLW4pO1xuICAgIHJldHVybiByZWNlbnQubGVuZ3RoID8gTWF0aC5tYXgoLi4ucmVjZW50KSA6IDA7XG59XG4vLyBQbGF0ZWF1OiBsYSBtZWpvciBtYXJjYSBkZSBsYSBtaXRhZCByZWNpZW50ZSBkZSBsYSB2ZW50YW5hIG5vIFNVUEVSQSBhIGxhIGRlIGxhXG4vLyBtaXRhZCBhbnRpZ3VhICh1biBlbXBhdGUgY3VlbnRhIGNvbW8gZXN0YW5jYW1pZW50bywgbm8gY29tbyBwcm9ncmVzbykuIFZlbnRhbmEgPVxuLy8gw7psdGltYXMgbWluKHdpbmRvd1NpemUsIGNvdW50KSBzZXNpb25lczsgc3BsaXQgZmxvb3IvY2VpbCAoNi0+MyszLCA1LT4yKzMsIDQtPjIrMikuXG4vLyBSZXF1aWVyZSA+PW1pblNlc3Npb25zIHNlc2lvbmVzIHRvdGFsZXMgcGFyYSB0ZW5lciBzZcOxYWwgKHNpIG5vLCBpc1BsYXRlYXVlZD1mYWxzZSkuXG5leHBvcnQgZnVuY3Rpb24gZGV0ZWN0UGxhdGVhdShzZXNzaW9ucywgeyBtaW5TZXNzaW9ucyA9IDQsIHdpbmRvd1NpemUgPSA2IH0gPSB7fSkge1xuICAgIGlmICghc2Vzc2lvbnMgfHwgc2Vzc2lvbnMubGVuZ3RoIDwgbWluU2Vzc2lvbnMpIHtcbiAgICAgICAgcmV0dXJuIHsgaXNQbGF0ZWF1ZWQ6IGZhbHNlLCBzZXNzaW9uc0NvbnNpZGVyZWQ6IHNlc3Npb25zPy5sZW5ndGggfHwgMCwgb2xkZXJCZXN0MVJNOiAwLCByZWNlbnRCZXN0MVJNOiAwIH07XG4gICAgfVxuICAgIGNvbnN0IHNhbXBsZVdpbmRvdyA9IHNlc3Npb25zLnNsaWNlKC1NYXRoLm1pbih3aW5kb3dTaXplLCBzZXNzaW9ucy5sZW5ndGgpKTtcbiAgICBjb25zdCBzcGxpdEF0ID0gTWF0aC5mbG9vcihzYW1wbGVXaW5kb3cubGVuZ3RoIC8gMik7XG4gICAgY29uc3Qgb2xkZXJIYWxmID0gc2FtcGxlV2luZG93LnNsaWNlKDAsIHNwbGl0QXQpO1xuICAgIGNvbnN0IHJlY2VudEhhbGYgPSBzYW1wbGVXaW5kb3cuc2xpY2Uoc3BsaXRBdCk7XG4gICAgY29uc3Qgb2xkZXJCZXN0MVJNID0gTWF0aC5tYXgoMCwgLi4ub2xkZXJIYWxmLm1hcChzID0+IHMuYmVzdDFSTSB8fCAwKSk7XG4gICAgY29uc3QgcmVjZW50QmVzdDFSTSA9IE1hdGgubWF4KDAsIC4uLnJlY2VudEhhbGYubWFwKHMgPT4gcy5iZXN0MVJNIHx8IDApKTtcbiAgICByZXR1cm4ge1xuICAgICAgICBpc1BsYXRlYXVlZDogcmVjZW50QmVzdDFSTSA8PSBvbGRlckJlc3QxUk0sXG4gICAgICAgIHNlc3Npb25zQ29uc2lkZXJlZDogc2FtcGxlV2luZG93Lmxlbmd0aCxcbiAgICAgICAgb2xkZXJCZXN0MVJNLFxuICAgICAgICByZWNlbnRCZXN0MVJNXG4gICAgfTtcbn1cbi8qKiBDYWxsZXIgY2hvb3NlcyBJRC9uYW1lIGdyb3VwaW5nIGFuZCBTUUwgc2FtcGxlV2luZG93LiBFbXB0eSBjaXZpbCBkYXlzIGFuZFxuICogaW5jb21wbGV0ZSBzZXRzIGNvdW50IGJ5IGNvbXBhdGliaWxpdHk7IHRoaXMgaXMgbm90IGEgZmF0aWd1ZSBkaWFnbm9zaXMuICovXG5leHBvcnQgZnVuY3Rpb24gZGV0ZWN0UGxhdGVhdUZvckV4ZXJjaXNlKHdvcmtvdXRMb2dzKSB7XG4gICAgY29uc3QgYnlEYXkgPSBuZXcgTWFwKCk7XG4gICAgZm9yIChjb25zdCBsb2cgb2Ygd29ya291dExvZ3MpIHtcbiAgICAgICAgY29uc3QgZGF5S2V5ID0gdHJhaW5pbmdDaXZpbERhdGUobG9nLmRhdGUpO1xuICAgICAgICBsZXQgYmVzdCA9IGJ5RGF5LmdldChkYXlLZXkpIHx8IDA7XG4gICAgICAgIGZvciAoY29uc3Qgc2V0IG9mIGxvZy5zZXRzKSB7XG4gICAgICAgICAgICBjb25zdCBlZmYgPSBlZmZlY3RpdmVXb3Jrb3V0U2V0KHNldCk7XG4gICAgICAgICAgICBpZiAoZWZmLndlaWdodCA8PSAwIHx8IGVmZi5yZXBzIDw9IDApXG4gICAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICBjb25zdCBybSA9IHBlcnNvbmFsUmVjb3JkRXBsZXkxUk0oZWZmLndlaWdodCwgZWZmLnJlcHMpO1xuICAgICAgICAgICAgaWYgKHJtID4gYmVzdClcbiAgICAgICAgICAgICAgICBiZXN0ID0gcm07XG4gICAgICAgIH1cbiAgICAgICAgYnlEYXkuc2V0KGRheUtleSwgYmVzdCk7XG4gICAgfVxuICAgIGNvbnN0IHNlc3Npb25zID0gWy4uLmJ5RGF5LmtleXMoKV0uc29ydCgpLm1hcChkYXkgPT4gKHsgYmVzdDFSTTogYnlEYXkuZ2V0KGRheSkgfHwgMCB9KSk7XG4gICAgcmV0dXJuIGRldGVjdFBsYXRlYXUoc2Vzc2lvbnMpLmlzUGxhdGVhdWVkO1xufVxuZXhwb3J0IGZ1bmN0aW9uIGxpbmVhclJlZ3Jlc3Npb24oZGF0YVBvaW50cykge1xuICAgIGlmICghZGF0YVBvaW50cyB8fCBkYXRhUG9pbnRzLmxlbmd0aCA8IDIpXG4gICAgICAgIHJldHVybiB7IHNsb3BlOiAwLCByMjogMCB9O1xuICAgIGNvbnN0IG4gPSBkYXRhUG9pbnRzLmxlbmd0aDtcbiAgICBjb25zdCBzdW1YID0gZGF0YVBvaW50cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgcC54LCAwKTtcbiAgICBjb25zdCBzdW1ZID0gZGF0YVBvaW50cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgcC55LCAwKTtcbiAgICBjb25zdCBzdW1YWSA9IGRhdGFQb2ludHMucmVkdWNlKChzdW0sIHApID0+IHN1bSArIHAueCAqIHAueSwgMCk7XG4gICAgY29uc3Qgc3VtWDIgPSBkYXRhUG9pbnRzLnJlZHVjZSgoc3VtLCBwKSA9PiBzdW0gKyBwLnggKiBwLngsIDApO1xuICAgIGNvbnN0IGRlbm9taW5hdG9yID0gbiAqIHN1bVgyIC0gc3VtWCAqIHN1bVg7XG4gICAgaWYgKGRlbm9taW5hdG9yID09PSAwKVxuICAgICAgICByZXR1cm4geyBzbG9wZTogMCwgcjI6IDAgfTtcbiAgICBjb25zdCBzbG9wZSA9IChuICogc3VtWFkgLSBzdW1YICogc3VtWSkgLyBkZW5vbWluYXRvcjtcbiAgICBjb25zdCBpbnRlcmNlcHQgPSAoc3VtWSAtIHNsb3BlICogc3VtWCkgLyBuO1xuICAgIGNvbnN0IHlNZWFuID0gc3VtWSAvIG47XG4gICAgY29uc3Qgc3NUb3RhbCA9IGRhdGFQb2ludHMucmVkdWNlKChzdW0sIHApID0+IHN1bSArIE1hdGgucG93KHAueSAtIHlNZWFuLCAyKSwgMCk7XG4gICAgY29uc3Qgc3NSZXNpZHVhbCA9IGRhdGFQb2ludHMucmVkdWNlKChzdW0sIHApID0+IHN1bSArIE1hdGgucG93KHAueSAtIChzbG9wZSAqIHAueCArIGludGVyY2VwdCksIDIpLCAwKTtcbiAgICBjb25zdCByMiA9IHNzVG90YWwgPiAwID8gMSAtIChzc1Jlc2lkdWFsIC8gc3NUb3RhbCkgOiAwO1xuICAgIHJldHVybiB7IHNsb3BlLCByMiB9O1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9cHJvZ3Jlc3MuanMubWFwIl0sIm5hbWVzIjpbImNhbmRpZGF0ZXMiLCJ0YXJnZXRSIiwiZGVsdGEiLCJidW1wIiwiZXBsZXkxUk0iXSwibWFwcGluZ3MiOiI7O0FBQU8sU0FBUyxlQUFlLEtBQUs7QUFDaEMsU0FBTyxFQUFFLE1BQU0sY0FBYyxPQUFPLEtBQUssSUFBSSxNQUFLO0FBQ3REO0FBQ08sU0FBUyxlQUFlLEtBQUs7QUFDaEMsU0FBTyxFQUFFLE1BQU0sZ0JBQWdCLE9BQU8sS0FBSyxJQUFJLE1BQUs7QUFDeEQ7QUFHTyxTQUFTLG1CQUFtQixLQUFLO0FBQ3BDLFNBQU8sT0FBTyxPQUFPLE9BQU8sZUFBZSxFQUFvQixPQUFPLElBQUcsQ0FBRSxFQUFFO0FBQ2pGO0FBQ08sU0FBUyxtQkFBbUIsS0FBSztBQUNwQyxTQUFPLE9BQU8sT0FBTyxPQUFPLGVBQWUsRUFBc0IsT0FBTyxJQUFHLENBQUUsRUFBRTtBQUNuRjtBQUdBLFNBQVMsY0FBYyxPQUFPO0FBQzFCLE1BQUksT0FBTyxVQUFVO0FBQ2pCLFVBQU0sSUFBSSxVQUFVLDJDQUEyQztBQUNuRSxTQUFPLFdBQVcsT0FBTyxLQUFLLENBQUM7QUFDbkM7QUFFTyxTQUFTLHlCQUF5QixRQUFRO0FBQzdDLFNBQU8sVUFBVSxRQUFRLE9BQU8sU0FBUyxjQUFjLE1BQU0sQ0FBQyxJQUFJLEtBQUssY0FBYyxNQUFNLElBQUk7QUFDbkc7QUFHTyxTQUFTLDBCQUEwQixNQUFNO0FBQzVDLFFBQU0sVUFBVSxFQUFFLE9BQU8sV0FBVyxPQUFPLDJDQUEwQztBQUNyRixRQUFNLFNBQVMsS0FBSyxPQUFPLFFBQVEsT0FBTyxLQUFLLEdBQUcsRUFBRSxLQUFJLE1BQU87QUFDL0QsUUFBTSxTQUFTLEtBQUssT0FBTyxRQUFRLE9BQU8sS0FBSyxHQUFHLEVBQUUsS0FBSSxNQUFPO0FBQy9ELE1BQUksUUFBUTtBQUNSLFVBQU0sU0FBUyxjQUFjLEtBQUssR0FBRztBQUNyQyxRQUFJLENBQUMsT0FBTyxTQUFTLE1BQU0sS0FBSyxTQUFTLEtBQUssU0FBUztBQUNuRCxhQUFPO0FBQ1gsV0FBTyxFQUFFLE9BQU8sZUFBZSxTQUFTLG1CQUFtQixnQkFBZ0IsZ0JBQWdCLFFBQVEsV0FBVyxLQUFLLE9BQU07QUFBQSxFQUM3SDtBQUNBLE1BQUksUUFBUTtBQUNSLFVBQU0sU0FBUyxjQUFjLEtBQUssR0FBRztBQUNyQyxRQUFJLENBQUMsT0FBTyxTQUFTLE1BQU07QUFDdkIsYUFBTztBQUNYLFFBQUksVUFBVSxLQUFLLFVBQVU7QUFDekIsYUFBTyxFQUFFLE9BQU8sZUFBZSxTQUFTLG1CQUFtQixnQkFBZ0IscUJBQXFCLFFBQVEsUUFBUSxXQUFXLEtBQUssT0FBTTtBQUMxSSxRQUFJLFVBQVUsS0FBSyxVQUFVO0FBQ3pCLGFBQU8sRUFBRSxPQUFPLGVBQWUsU0FBUyxtQkFBbUIsZ0JBQWdCLGNBQWMsUUFBUSxLQUFLLFFBQVEsV0FBVyxPQUFNO0FBQ25JLFdBQU87QUFBQSxFQUNYO0FBQ0EsU0FBTyxFQUFFLE9BQU8sZUFBZSxTQUFTLG1CQUFtQixnQkFBZ0IsbUJBQW1CLFFBQVEsR0FBRyxXQUFXLEdBQUU7QUFDMUg7QUFJTyxTQUFTLDRCQUE0QixLQUFLO0FBQzdDLGFBQVcsU0FBUyxDQUFDLE9BQU8sS0FBSyxHQUFHO0FBQ2hDLFVBQU0sUUFBUSxJQUFJLEtBQUs7QUFDdkIsUUFBSSxVQUFVLFVBQWMsVUFBVSxTQUFTLFVBQVU7QUFDckQ7QUFDSixRQUFJLE9BQU8sVUFBVSxZQUFZLENBQUMsT0FBTyxTQUFTLEtBQUssS0FBSyxDQUFDLE9BQU8sVUFBVSxLQUFLO0FBQy9FLGFBQU8sRUFBRSxPQUFPLFdBQVcsT0FBTyxTQUFTLFdBQVcsS0FBSyxHQUFFO0FBQUEsRUFDckU7QUFDQSxNQUFJLElBQUksUUFBUSxRQUFXO0FBQ3ZCLFVBQU0sTUFBTSxJQUFJO0FBQ2hCLFFBQUksT0FBTyxRQUFRLFlBQVksTUFBTSxLQUFLLE1BQU07QUFDNUMsYUFBTyxFQUFFLE9BQU8sV0FBVyxPQUFPLE9BQU8sU0FBUyxxQ0FBb0M7QUFDMUYsUUFBSSxJQUFJLFFBQVEsVUFBYSxJQUFJLFFBQVEsS0FBSztBQUMxQyxhQUFPLEVBQUUsT0FBTyxXQUFXLE9BQU8sT0FBTyxTQUFTLHVCQUFzQjtBQUM1RSxXQUFPLEVBQUUsT0FBTyxlQUFlLFNBQVMscUJBQXFCLFdBQVcsS0FBSyxJQUFHO0FBQUEsRUFDcEY7QUFFQSxNQUFJLE9BQU8sSUFBSSxRQUFRO0FBQ25CLFdBQU8sRUFBRSxPQUFPLGVBQWUsU0FBUyxxQkFBcUIsV0FBVyxJQUFJLElBQUc7QUFDbkYsU0FBTyxFQUFFLE9BQU8sV0FBVyxTQUFTLHFCQUFxQixXQUFXLElBQUksUUFBUSxPQUFPLE9BQU8sT0FBUztBQUMzRztBQy9ETyxTQUFTLGVBQWUsUUFBUSxNQUFNO0FBQ3pDLFFBQU0sSUFBSSxPQUFPLE1BQU0sS0FBSztBQUM1QixNQUFJLElBQUksT0FBTyxJQUFJLEtBQUs7QUFDeEIsTUFBSSxLQUFLLEtBQUssS0FBSztBQUNmLFdBQU87QUFDWCxNQUFJLE1BQU07QUFDTixXQUFPO0FBQ1gsTUFBSSxJQUFJO0FBQ0osUUFBSTtBQUNSLFNBQU8sS0FBSyxJQUFJLElBQUk7QUFDeEI7QUNoQk8sU0FBUyx1QkFBdUIsVUFBVSxhQUFhO0FBQzFELFNBQVEsY0FBYyxLQUFLLGNBQWMsS0FBTSxZQUFZLElBQUksY0FBYyxNQUFNO0FBQ3ZGO0FBS08sU0FBUywrQkFBK0IsTUFBTTtBQUNqRCxNQUFJLE9BQU87QUFDWCxhQUFXLE9BQU8sTUFBTTtBQUNwQixlQUFXLEtBQUssSUFBSSxNQUFNO0FBQ3RCLFlBQU0sYUFBYSxDQUFDLEVBQUUsR0FBRyxFQUFFLFFBQVEsR0FBRyxFQUFFLE1BQU07QUFDOUMsVUFBSSxFQUFFLGVBQWUsUUFBUSxFQUFFLGFBQWEsTUFBTTtBQUM5QyxtQkFBVyxLQUFLLEVBQUUsR0FBRyxFQUFFLGVBQWUsRUFBRSxRQUFRLEdBQUcsRUFBRSxhQUFhLEVBQUUsS0FBSSxDQUFFO0FBQUEsTUFDOUU7QUFDQSxpQkFBVyxLQUFLLFlBQVk7QUFDeEIsY0FBTSxJQUFJLE9BQU8sRUFBRSxDQUFDLEtBQUs7QUFDekIsY0FBTSxJQUFJLE9BQU8sRUFBRSxDQUFDLEtBQUs7QUFDekIsWUFBSSxLQUFLLEtBQUssS0FBSztBQUNmO0FBQ0osY0FBTSxNQUFNLHVCQUF1QixHQUFHLENBQUM7QUFDdkMsWUFBSSxDQUFDLFFBQVEsTUFBTSxLQUFLO0FBQ3BCLGlCQUFPLEVBQUUsUUFBUSxHQUFHLE1BQU0sR0FBRyxRQUFRLEtBQUssTUFBTSxJQUFJLEtBQUk7QUFBQSxNQUNoRTtBQUFBLElBQ0o7QUFBQSxFQUNKO0FBQ0EsU0FBTztBQUNYO0FDN0JBLFNBQVMsUUFBUSxNQUFNLFFBQVE7QUFDM0IsU0FBTyxFQUFFLGdCQUFnQixNQUFNLGFBQWEsRUFBRSxNQUFNLE1BQU0sV0FBVyxTQUFRO0FBQ2pGO0FBQ0EsU0FBUyxnQkFBZ0IsTUFBTTtBQUMzQixTQUFPLENBQUMsS0FBSyxLQUFLLE9BQUssRUFBRSxPQUFPLFFBQVEsQ0FBQyxPQUFPLFNBQVMsRUFBRSxHQUFHLENBQUM7QUFDbkU7QUFDQSxTQUFTLFdBQVcsV0FBVyxNQUFNO0FBQ2pDLFNBQVEsS0FBSyxJQUFJLE9BQU8sU0FBUyxJQUFJLE9BQVEsWUFBWTtBQUM3RDtBQUlBLFNBQVMsdUJBQXVCLE9BQU87QUFDbkMsTUFBSyxPQUFPLFVBQVUsWUFBWSxVQUFVLFFBQVMsT0FBTyxVQUFVLFlBQVk7QUFDOUUsVUFBTSxTQUFTLFFBQVEsSUFBSSxPQUFPLE9BQU8sV0FBVztBQUNwRCxRQUFJLFVBQVUsTUFBTTtBQUNoQixVQUFJLE9BQU8sV0FBVztBQUNsQixjQUFNLElBQUksVUFBVSwwQ0FBMEM7QUFDbEUsWUFBTSxZQUFZLFFBQVEsTUFBTSxRQUFRLE9BQU8sQ0FBQyxRQUFRLENBQUM7QUFDekQsVUFBSSxPQUFPLFNBQVMsTUFBTTtBQUN0QixjQUFNLElBQUksVUFBVSwwQ0FBMEM7QUFDbEUsYUFBTyx1QkFBdUIsU0FBUztBQUFBLElBQzNDO0FBQ0EsZUFBVyxPQUFPLENBQUMsV0FBVyxVQUFVLEdBQUc7QUFDdkMsWUFBTSxTQUFTLFFBQVEsSUFBSSxPQUFPLEdBQUc7QUFDckMsVUFBSSxPQUFPLFdBQVc7QUFDbEI7QUFDSixZQUFNLFlBQVksUUFBUSxNQUFNLFFBQVEsT0FBTyxDQUFBLENBQUU7QUFDakQsVUFBSSxPQUFPLFNBQVMsTUFBTTtBQUN0QixlQUFPLHVCQUF1QixTQUFTO0FBQUEsSUFDL0M7QUFDQSxVQUFNLElBQUksVUFBVSwwQ0FBMEM7QUFBQSxFQUNsRTtBQUNBLE1BQUksT0FBTyxVQUFVO0FBQ2pCLFVBQU0sSUFBSSxVQUFVLDZEQUE2RDtBQUNyRixTQUFPLE9BQU8sS0FBSztBQUN2QjtBQU1PLFNBQVMsdUJBQXVCLElBQUksSUFBSSxPQUFPO0FBQ2xELE1BQUksVUFBVSxtQkFBbUI7QUFDN0IsVUFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLLEdBQUcsQ0FBQztBQUM5QyxXQUFPLEVBQUUsSUFBSSxPQUFPLElBQUksS0FBSyxJQUFJLE9BQU8sS0FBSyxNQUFNLEtBQUssR0FBRyxDQUFDLEVBQUM7QUFBQSxFQUNqRTtBQUNBLE1BQUksVUFBVSxnQkFBZ0I7QUFDMUIsV0FBTyxFQUFFLElBQUksSUFBSSxLQUFLLE1BQU0sS0FBSyxHQUFHLEVBQUM7QUFBQSxFQUN6QztBQUNBLFNBQU8sRUFBRSxJQUFJLEdBQUU7QUFDbkI7QUFDTyxTQUFTLGNBQWMsWUFBWTtBQUN0QyxRQUFNLE9BQU8sT0FBTyxjQUFjLEVBQUUsRUFBRSxNQUFNLE1BQU07QUFDbEQsTUFBSSxDQUFDO0FBQ0QsV0FBTyxFQUFFLElBQUksR0FBRyxJQUFJLEdBQUU7QUFDMUIsUUFBTSxJQUFJLFNBQVMsS0FBSyxDQUFDLEdBQUcsRUFBRTtBQUM5QixRQUFNLElBQUksS0FBSyxDQUFDLElBQUksU0FBUyxLQUFLLENBQUMsR0FBRyxFQUFFLElBQUk7QUFDNUMsU0FBTyxFQUFFLElBQUksS0FBSyxJQUFJLEdBQUcsQ0FBQyxHQUFHLElBQUksS0FBSyxJQUFJLEdBQUcsQ0FBQyxFQUFDO0FBQ25EO0FBR0EsTUFBTSxlQUFlO0FBQ2QsU0FBUyx1QkFBdUIsYUFBYSxlQUFlLElBQUk7QUFFbkUsTUFBSSxnQkFBZ0IsYUFBYSxnQkFBZ0I7QUFDN0MsV0FBTztBQUNYLE1BQUksQ0FBQyxlQUFlLGFBQWEsS0FBSyxnQkFBZ0IsRUFBRTtBQUNwRCxXQUFPO0FBQ1gsU0FBTztBQUNYO0FBRU8sU0FBUyxvQkFBb0IsS0FBSztBQUNyQyxRQUFNLElBQUksT0FBTyxJQUFJLE1BQU0sS0FBSztBQUNoQyxRQUFNLElBQUksT0FBTyxJQUFJLElBQUksS0FBSztBQUM5QixRQUFNLFdBQVcsSUFBSSxlQUFlLFFBQVEsSUFBSSxhQUFhO0FBQzdELFFBQU0sS0FBSyxJQUFJLGVBQWUsT0FBTyxPQUFPLElBQUksV0FBVyxJQUFJO0FBQy9ELFFBQU0sS0FBSyxJQUFJLGFBQWEsT0FBTyxPQUFPLElBQUksU0FBUyxJQUFJO0FBQzNELFFBQU0sTUFBTSxJQUFJLE9BQU8sT0FBTyxlQUFlLEVBQXNCLE9BQU8sdUJBQXVCLElBQUksR0FBRyxHQUFHLEVBQUUsUUFBUyxJQUFJLE9BQU8sT0FBTyxJQUFJLE1BQU07QUFDbEosU0FBTztBQUFBLElBQ0gsUUFBUSxXQUFXLEtBQUssSUFBSSxHQUFHLEVBQUUsSUFBSTtBQUFBLElBQ3JDLE1BQU0sV0FBVyxLQUFLLElBQUksR0FBRyxFQUFFLElBQUk7QUFBQSxJQUNuQztBQUFBLEVBQ1I7QUFDQTtBQUNPLFNBQVMsbUJBQW1CLEdBQUcsV0FBVyxNQUFNO0FBQ25ELFFBQU0sT0FBUSxLQUFLLElBQUksT0FBTyxTQUFTLElBQUksT0FBUSxZQUFZO0FBQy9ELFNBQU8sS0FBSyxNQUFNLElBQUksSUFBSSxJQUFJO0FBQ2xDO0FBTU8sU0FBUyxrQkFBa0IsU0FBUyxJQUFJO0FBQzNDLE1BQUksQ0FBQyxXQUFXLFFBQVEsV0FBVztBQUMvQixXQUFPO0FBR1gsUUFBTSxTQUFTLEtBQUssSUFBSSxRQUFRLE9BQU8sT0FBSyxFQUFFLFFBQVEsQ0FBQyxJQUFJO0FBQzNELFFBQU0sY0FBYyxPQUFPLFNBQVMsSUFBSSxTQUFTO0FBQ2pELFFBQU0sT0FBTyxLQUFLLElBQUksR0FBRyxZQUFZLElBQUksT0FBSyxFQUFFLE1BQU0sQ0FBQztBQUN2RCxRQUFNLE9BQU8sWUFBWSxPQUFPLE9BQUssRUFBRSxVQUFVLE9BQU8sSUFBSTtBQUM1RCxRQUFNLE9BQU8sS0FBSyxTQUFTLElBQUksT0FBTztBQUd0QyxRQUFNLFlBQVksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLE9BQUssRUFBRSxNQUFNLENBQUM7QUFDckQsUUFBTSxjQUFjLEtBQUssT0FBTyxPQUFLLEtBQUssSUFBSSxFQUFFLFNBQVMsU0FBUyxJQUFJLElBQUk7QUFDMUUsUUFBTSxpQkFBaUIsWUFBWSxLQUFLLE9BQUssRUFBRSxPQUFPLFFBQVEsT0FBTyxFQUFFLEdBQUcsS0FBSyxDQUFDO0FBQ2hGLE1BQUk7QUFDSixNQUFJLGdCQUFnQjtBQUNoQixnQkFBWTtBQUFBLEVBQ2hCLE9BQ0s7QUFDRCxRQUFJLGFBQWEsS0FBSyxPQUFPLE9BQUssRUFBRSxRQUFRLEVBQUU7QUFDOUMsUUFBSSxXQUFXLFdBQVcsR0FBRztBQUN6QixZQUFNLFVBQVUsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLE9BQUssRUFBRSxJQUFJLENBQUM7QUFDakQsbUJBQWEsS0FBSyxPQUFPLE9BQUssRUFBRSxTQUFTLE9BQU87QUFBQSxJQUNwRDtBQUNBLFFBQUksV0FBVyxXQUFXO0FBQ3RCLG1CQUFhO0FBQ2pCLGdCQUFZLEtBQUssSUFBSSxHQUFHLFdBQVcsSUFBSSxPQUFLLEVBQUUsTUFBTSxDQUFDO0FBQUEsRUFDekQ7QUFDQSxRQUFNLGFBQWEsS0FBSyxPQUFPLE9BQUssS0FBSyxJQUFJLEVBQUUsU0FBUyxTQUFTLElBQUksSUFBSTtBQUN6RSxRQUFNLFVBQVUsS0FBSyxJQUFJLEdBQUcsV0FBVyxJQUFJLE9BQUssRUFBRSxJQUFJLENBQUM7QUFDdkQsUUFBTSxXQUFXLFdBQVcsSUFBSSxPQUFLLEVBQUUsR0FBRyxFQUFFLE9BQU8sT0FBSyxLQUFLLElBQUk7QUFDakUsUUFBTSxNQUFNLFNBQVMsU0FBUyxLQUFLLElBQUksR0FBRyxTQUFTLElBQUksc0JBQXNCLENBQUMsSUFBSTtBQUNsRixRQUFNLFVBQVUsS0FBSyxJQUFJLEdBQUcsV0FBVyxJQUFJLE9BQUssRUFBRSxJQUFJLENBQUM7QUFDdkQsU0FBTyxFQUFFLFFBQVEsV0FBVyxNQUFNLFNBQVMsU0FBUyxLQUFLLGNBQWMsV0FBVTtBQUNyRjtBQU1PLFNBQVMsMEJBQTBCLFVBQVUsWUFBWSxXQUFXLFFBQVEsTUFBTTtBQUNyRixNQUFJLENBQUMsWUFBWSxTQUFTLFdBQVc7QUFDakMsV0FBTyxRQUFRLFNBQVMsZUFBZTtBQUMzQyxRQUFNLGdCQUFpQixTQUFTLE9BQU8sVUFBVSxXQUFhLE1BQU0sU0FBUyxPQUFTLFNBQVM7QUFDL0YsUUFBTSxjQUFjLGNBQWMsVUFBVTtBQUM1QyxRQUFNLEVBQUUsSUFBSSxHQUFFLElBQUssdUJBQXVCLFlBQVksSUFBSSxZQUFZLElBQUksYUFBYTtBQUN2RixRQUFNLFdBQVcsU0FBUyxDQUFDLEVBQUUsUUFBUSxDQUFBLEdBQ2hDLElBQUksbUJBQW1CLEVBQ3ZCLE9BQU8sT0FBSyxFQUFFLFNBQVMsS0FBSyxFQUFFLE9BQU8sQ0FBQztBQUMzQyxNQUFJLFFBQVEsV0FBVztBQUNuQixXQUFPLFFBQVEsU0FBUyxrQkFBa0I7QUFDOUMsUUFBTSxNQUFNLGtCQUFrQixTQUFTLEVBQUU7QUFDekMsTUFBSSxDQUFDO0FBQ0QsV0FBTyxRQUFRLFNBQVMsY0FBYztBQUMxQyxRQUFNLEVBQUUsUUFBUSxXQUFXLE1BQU0sU0FBUyxTQUFTLEtBQUssYUFBWSxJQUFLO0FBQ3pFLFFBQU0sWUFBWSxhQUFhLE1BQU0sT0FBSyxFQUFFLFFBQVEsRUFBRTtBQUN0RCxRQUFNLGVBQWUsYUFBYSxLQUFLLE9BQUssRUFBRSxRQUFRLE1BQU0sRUFBRSxPQUFPLFFBQVEsT0FBTyxFQUFFLEdBQUcsS0FBSyxDQUFDO0FBQy9GLE1BQUksUUFBUSxNQUFNO0FBQ2xCLE1BQUk7QUFDSixNQUFJLGdCQUFnQixXQUFXO0FBQzNCLFdBQU8sZ0JBQWdCLENBQUMsWUFBWSxtQkFBbUI7QUFDdkQsYUFBUyxtQkFBbUIsWUFBWSxXQUFXLFdBQVcsU0FBUztBQUN2RSxXQUFPO0FBQ1AsUUFBSSxnQkFBZ0IsQ0FBQyxXQUFXO0FBQzVCLGtCQUFZLHFCQUFxQixTQUFTLFFBQVEsYUFBYSxJQUFJLFVBQVUsYUFBYSxHQUFHLGFBQWEsTUFBTSxvQkFBb0IsRUFBRTtBQUFBLElBQzFJLE9BQ0s7QUFDRCxrQkFBWSxhQUFhLFNBQVMsSUFDNUIsc0JBQXNCLFNBQVMsa0JBQWtCLEVBQUUsaUJBQWlCLE1BQU0sb0JBQW9CLEVBQUUsTUFDaEcsY0FBYyxPQUFPLGFBQWEsU0FBUywrQkFBK0IsTUFBTSxvQkFBb0IsRUFBRTtBQUFBLElBQ2hIO0FBQUEsRUFDSixXQUNTLFdBQVcsSUFBSTtBQUNwQixXQUFPO0FBQ1AsYUFBUztBQUNULFdBQU8sS0FBSyxJQUFJLElBQUksVUFBVSxDQUFDO0FBQy9CLGdCQUFZLHNCQUFzQixTQUFTLFFBQVEsT0FBTyw4QkFBOEIsRUFBRSxZQUFZLE1BQU0saUJBQWlCLElBQUk7QUFBQSxFQUNySSxPQUNLO0FBQ0QsV0FBTyxVQUFVLEtBQUsscUJBQXFCO0FBQzNDLFVBQU0sT0FBUSxPQUFPLFFBQVEsT0FBTyxJQUFLLElBQUk7QUFDN0MsYUFBUztBQUNULFdBQU8sS0FBSyxJQUFJLElBQUksVUFBVSxJQUFJO0FBQ2xDLFFBQUksVUFBVSxJQUFJO0FBQ2Qsa0JBQVksT0FBTyxPQUNiLHlCQUF5QixTQUFTLFFBQVEsT0FBTyxTQUFTLEdBQUcsMkJBQTJCLEVBQUUsSUFBSSxFQUFFLCtCQUErQixJQUFJLFdBQ25JLHlCQUF5QixTQUFTLFFBQVEsT0FBTywwQkFBMEIsRUFBRSxJQUFJLEVBQUUsK0JBQStCLElBQUk7QUFBQSxJQUNoSSxPQUNLO0FBQ0Qsa0JBQVksT0FBTyxPQUNiLFdBQVcsU0FBUyxRQUFRLE9BQU8sU0FBUyxHQUFHLGdDQUFnQyxJQUFJLFdBQ25GLFdBQVcsU0FBUyxRQUFRLE9BQU8sK0JBQStCLElBQUk7QUFBQSxJQUNoRjtBQUFBLEVBQ0o7QUFDQSxNQUFJLFVBQVUsS0FBSyxRQUFRO0FBQ3ZCLFdBQU8sUUFBUSxTQUFTLG9CQUFvQjtBQUNoRCxTQUFPO0FBQUEsSUFBRSxnQkFBZ0IsRUFBRSxRQUFRLE1BQU0sV0FBVyxTQUFTLFNBQVMsUUFBUSxPQUFPLGNBQWE7QUFBQSxJQUM5RixhQUFhO0FBQUEsTUFBRSxNQUFNO0FBQUEsTUFBUztBQUFBLE1BQU0sT0FBTyxFQUFFLElBQUksR0FBRTtBQUFBLE1BQUksY0FBYyxTQUFTO0FBQUEsTUFDMUUsa0JBQWtCO0FBQUEsTUFBRyxrQkFBa0IsUUFBUTtBQUFBLE1BQy9DLFdBQVcsRUFBRSxRQUFRLFdBQVcsTUFBTSxTQUFTLFNBQVMsS0FBSyxjQUFjLGFBQWEsT0FBTTtBQUFBLE1BQzlGO0FBQUEsTUFBVyxXQUFXLGdCQUFnQixZQUFZLFlBQVksWUFBWTtBQUFBLE1BQzFFLGNBQWMsZ0JBQWdCLFlBQVksV0FBVyxXQUFXLFNBQVMsSUFBSTtBQUFBLE1BQzdFLGFBQWEsU0FBUztBQUFBLE1BQVcsY0FBYztBQUFBLE1BQy9DLGFBQWEsQ0FBQyxzQkFBc0IsZ0JBQWdCLHdCQUF3QjtBQUFBLElBQUM7QUFBQSxFQUFFO0FBQzNGO0FBVU8sU0FBUyx5QkFBeUIsZ0JBQWdCLG1CQUFtQixDQUFBLEdBQUksa0JBQWtCLEtBQUssY0FBYyxNQUFNO0FBQ3ZILE1BQUksQ0FBQyxrQkFBa0IsZUFBZSxXQUFXO0FBQzdDLFdBQU8sUUFBUSxTQUFTLGFBQWE7QUFDekMsTUFBSSxLQUFLLEdBQUcsS0FBSyxJQUFJLFlBQVk7QUFDakMsTUFBSSxRQUFRO0FBQ1osTUFBSSxPQUFPLHFCQUFxQixVQUFVO0FBQ3RDLFVBQU0sU0FBUyxjQUFjLGdCQUFnQjtBQUM3QyxTQUFLLE9BQU87QUFDWixTQUFLLE9BQU87QUFDWixnQkFBWSxPQUFPLG9CQUFvQixXQUFXLGtCQUFrQjtBQUNwRSxZQUFTLGVBQWUsT0FBTyxnQkFBZ0IsV0FBYSxZQUFZLFNBQVMsT0FBUyxlQUFlO0FBQUEsRUFDN0csV0FDUyxvQkFBb0IsT0FBTyxxQkFBcUIsVUFBVTtBQUMvRCxTQUFLLGlCQUFpQixNQUFNO0FBQzVCLFNBQUssaUJBQWlCLE1BQU07QUFDNUIsZ0JBQVksaUJBQWlCLGFBQWE7QUFDMUMsWUFBUSxpQkFBaUIsU0FBUztBQUFBLEVBQ3RDO0FBQ0EsUUFBTSxPQUFPLGVBQ1IsSUFBSSxRQUFNO0FBQUEsSUFDWCxRQUFRLE9BQU8sRUFBRSxNQUFNLEtBQUs7QUFBQSxJQUM1QixNQUFNLE9BQU8sRUFBRSxJQUFJLEtBQUs7QUFBQSxJQUN4QixLQUFLLEVBQUUsT0FBTyxRQUFRLEVBQUUsUUFBUSxLQUFLLE9BQU8sRUFBRSxHQUFHLElBQUk7QUFBQSxFQUM3RCxFQUFNLEVBQ0csT0FBTyxPQUFLLEVBQUUsU0FBUyxLQUFLLEVBQUUsT0FBTyxDQUFDO0FBQzNDLE1BQUksQ0FBQyxLQUFLO0FBQ04sV0FBTyxRQUFRLFNBQVMsa0JBQWtCO0FBRTlDLE1BQUksQ0FBQyxnQkFBZ0IsSUFBSTtBQUNyQixXQUFPLFFBQVEsU0FBUyxvQkFBb0I7QUFDaEQsUUFBTSxZQUFZO0FBQ2xCLFFBQU0sUUFBUSx1QkFBdUIsSUFBSSxJQUFJLEtBQUs7QUFDbEQsUUFBTSxRQUFRLE1BQU07QUFDcEIsUUFBTSxRQUFRLE1BQU07QUFDcEIsUUFBTSxPQUFPLFVBQVUsVUFBVSxTQUFTLENBQUM7QUFDM0MsUUFBTSxRQUFRLFVBQVUsQ0FBQztBQUN6QixRQUFNLFNBQVMsS0FBSyxJQUFJLEdBQUcsVUFBVSxJQUFJLE9BQUssRUFBRSxHQUFHLENBQUM7QUFDcEQsUUFBTSxTQUFTLFVBQVUsT0FBTyxDQUFDLEdBQUcsTUFBTSxJQUFJLEVBQUUsS0FBSyxDQUFDLElBQUksS0FBSztBQUMvRCxRQUFNLFVBQVUsTUFBTSxNQUFNLEtBQUs7QUFDakMsUUFBTSxVQUFVLE1BQU0sT0FBTyxLQUFLO0FBQ2xDLE1BQUksU0FBUyxLQUFLO0FBQ2xCLE1BQUksT0FBTyxLQUFLO0FBQ2hCLE1BQUk7QUFDSixNQUFJO0FBQ0osTUFBSSxZQUFZLEtBQUs7QUFDckIsTUFBSSxlQUFlO0FBQ25CLE1BQUksS0FBSyxXQUFXLEtBQUssTUFBTSxPQUFPLEdBQUc7QUFDckMsV0FBTztBQUVQLFVBQU0sYUFBYSxNQUFNLFNBQVM7QUFDbEMsZ0JBQVk7QUFDWixtQkFBZSxXQUFXLFdBQVcsTUFBTSxNQUFNO0FBQ2pELFVBQU0saUJBQWlCLG1CQUFtQixZQUFZLFdBQVcsTUFBTSxNQUFNO0FBQzdFLGFBQVMsaUJBQWlCLE1BQU0sU0FDMUIsS0FBSyxJQUFJLFlBQVksSUFBSSxZQUFZLEtBQUssY0FBYyxJQUN4RCxtQkFBbUIsS0FBSyxJQUFJLEtBQUssTUFBTSxTQUFTLEtBQUssSUFBSSxXQUFXLEdBQUcsQ0FBQyxHQUFHLFdBQVcsTUFBTSxNQUFNO0FBQ3hHLFdBQU8sTUFBTSxPQUFPLFFBQ2QsS0FBSyxJQUFJLE9BQU8sS0FBSyxJQUFJLE9BQU8sTUFBTSxPQUFPLENBQUMsQ0FBQyxJQUMvQyxNQUFNLE9BQU87QUFDbkIsZ0JBQVkscURBQXFELE1BQU0sU0FBUyxJQUFJO0FBQUEsRUFDeEYsV0FDUyxLQUFLLE9BQU8sS0FBSyxLQUFLLE9BQU8sT0FBTztBQUN6QyxXQUFPLEtBQUssT0FBTyxJQUFJLHNCQUFzQjtBQUM3QyxnQkFBWSxLQUFLLElBQUksR0FBRyxLQUFLLFNBQVMsU0FBUztBQUMvQyxtQkFBZSxXQUFXLFdBQVcsS0FBSyxNQUFNO0FBRWhELFVBQU0sVUFBVSxtQkFBbUIsS0FBSyxJQUFJLEdBQUcsS0FBSyxTQUFTLFNBQVMsR0FBRyxXQUFXLEtBQUssTUFBTTtBQUMvRixhQUFTLFVBQVUsS0FBSyxTQUNsQixLQUFLLElBQUksWUFBWSxJQUFJLFlBQVksS0FBSyxPQUFPLElBQ2pELG1CQUFtQixLQUFLLElBQUksS0FBSyxLQUFLLFNBQVMsS0FBSyxJQUFJLFdBQVcsR0FBRyxDQUFDLEdBQUcsV0FBVyxLQUFLLE1BQU07QUFDdEcsV0FBTyxLQUFLLElBQUksT0FBTyxLQUFLLElBQUksT0FBTyxLQUFLLElBQUksQ0FBQztBQUNqRCxnQkFBWSxLQUFLLE9BQU8sSUFDbEIsV0FBVyxLQUFLLEdBQUcsNkJBQTZCLE1BQU0sU0FBUyxJQUFJLE1BQ25FLHNCQUFzQixLQUFLLElBQUksS0FBSyxhQUFhLE1BQU0sU0FBUyxJQUFJO0FBQUEsRUFDOUUsV0FDUyxLQUFLLFFBQVEsS0FBSyxXQUFXLEtBQU0sV0FBVyxLQUFLLEtBQUssT0FBTyxHQUFJO0FBQ3hFLFdBQU87QUFFUCxhQUFTLEtBQUs7QUFDZCxXQUFPLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSSxDQUFDO0FBQ2pELGdCQUFZLDBCQUEwQixNQUFNLGNBQWMsTUFBTSxTQUFTLElBQUk7QUFBQSxFQUNqRixXQUNTLFVBQVUsT0FBTyxVQUFVLEtBQUssS0FBSyxRQUFRLE9BQU87QUFDekQsV0FBTztBQUVQLGFBQVMsS0FBSztBQUNkLFVBQU0sT0FBTyxVQUFVLElBQUksSUFBSTtBQUMvQixXQUFPLEtBQUssSUFBSSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQ3ZDLFFBQUksT0FBTyxLQUFLLE1BQU07QUFDbEIsa0JBQVksa0NBQWtDLE1BQU0sT0FBTyxNQUFNLFNBQVMsSUFBSSxNQUFNLE9BQU8sS0FBSyxJQUFJO0FBQUEsSUFDeEcsT0FDSztBQUVELGtCQUFZLG1CQUFtQixLQUFLLElBQUksS0FBSywwQkFBMEIsTUFBTSxTQUFTLElBQUk7QUFBQSxJQUM5RjtBQUFBLEVBQ0osT0FDSztBQUNELFdBQU87QUFFUCxhQUFTLEtBQUs7QUFDZCxXQUFPLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSSxDQUFDO0FBQ2pELGdCQUFZLGdDQUFnQyxNQUFNLE9BQU8sTUFBTSxTQUFTLElBQUk7QUFBQSxFQUNoRjtBQUNBLE1BQUksVUFBVSxLQUFLLFFBQVE7QUFDdkIsV0FBTyxRQUFRLFNBQVMsb0JBQW9CO0FBQ2hELFNBQU87QUFBQSxJQUFFLGdCQUFnQixFQUFFLFFBQVEsTUFBTSxXQUFXLE9BQU8sUUFBUSxRQUFPO0FBQUEsSUFDdEUsYUFBYTtBQUFBLE1BQUUsTUFBTTtBQUFBLE1BQVM7QUFBQSxNQUFNLE9BQU8sRUFBRSxJQUFJLE9BQU8sSUFBSSxNQUFLO0FBQUEsTUFBSSxrQkFBa0IsS0FBSztBQUFBLE1BQ3hGLE9BQU8sRUFBRSxHQUFHLE1BQUs7QUFBQSxNQUFJLE1BQU0sRUFBRSxHQUFHLEtBQUk7QUFBQSxNQUFJO0FBQUEsTUFBUTtBQUFBLE1BQVE7QUFBQSxNQUFTO0FBQUEsTUFDakU7QUFBQSxNQUFXO0FBQUEsTUFBVztBQUFBLE1BQWMsY0FBYztBQUFBLE1BQVEsYUFBYSxTQUFTLEtBQUs7QUFBQSxNQUNyRixjQUFjLGdCQUFnQixTQUFTLFNBQVMsMEJBQzFDLEVBQUUsbUJBQW1CLFdBQVcsV0FBVyxNQUFNLE1BQU0sSUFBSSxNQUFNLFVBQ2pFLEVBQUUsbUJBQW1CLFdBQVcsV0FBVyxLQUFLLE1BQU0sSUFBSSxLQUFLO0FBQUEsTUFDckUsYUFBYSxDQUFDLGdCQUFnQiw0QkFBNEIsY0FBYztBQUFBLElBQUM7QUFBQSxFQUFFO0FBQ3ZGO0FBR08sU0FBUyx5QkFBeUIsVUFBVSxZQUFZLFdBQVcsUUFBUSxNQUFNO0FBQ3BGLFNBQU8sMEJBQTBCLFVBQVUsWUFBWSxXQUFXLEtBQUssRUFBRTtBQUM3RTtBQUNPLFNBQVMsd0JBQXdCLGdCQUFnQixtQkFBbUIsQ0FBQSxHQUFJLGtCQUFrQixLQUFLLGNBQWMsTUFBTTtBQUN0SCxTQUFPLHlCQUF5QixnQkFBZ0Isa0JBQWtCLGlCQUFpQixXQUFXLEVBQUU7QUFDcEc7QUMxVUEsTUFBTSwyQkFBMkI7QUFDakMsTUFBTSxzQkFBc0I7QUFDNUIsTUFBTSxvQkFBb0I7QUFDMUIsTUFBTSxzQkFBc0I7QUFDNUIsTUFBTSxtQkFBbUIsQ0FBQyxHQUFHLE1BQU0sR0FBRyxLQUFLLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLEdBQUcsRUFBRTtBQUNwRSxNQUFNLGlDQUFpQztBQUN2QyxNQUFNLHFCQUFxQjtBQUMzQixNQUFNLDhCQUE4QjtBQUNwQyxTQUFTLE9BQU8sR0FBRztBQUNmLFNBQU8sS0FBSyxNQUFNLElBQUksRUFBRSxJQUFJO0FBQ2hDO0FBQ0EsU0FBUyxPQUFPLEdBQUc7QUFDZixTQUFPLEtBQUssTUFBTSxJQUFJLEdBQUcsSUFBSTtBQUNqQztBQUNBLFNBQVMsbUJBQW1CLE1BQU07QUFDOUIsU0FBTyxLQUFLLElBQUksT0FBTyxtQkFBbUIsS0FBSyxRQUN4QyxLQUFLLElBQUksT0FBTyxJQUFJLEtBQUssUUFDekIsS0FBSyxJQUFJLE9BQU8saUJBQWlCLEtBQUssUUFDdEMsS0FBSyxJQUFJLE9BQU8sSUFBSSxLQUFLLFFBQ3pCLEtBQUssSUFBSSxPQUFPLG1CQUFtQixLQUFLO0FBQ25EO0FBS0EsU0FBUywyQkFBMkIsUUFBUTtBQUN4QyxNQUFJLENBQUMsT0FBTyxTQUFTLE1BQU0sS0FBSyxVQUFVO0FBQ3RDLFdBQU87QUFDWCxRQUFNLFFBQVEsU0FBUztBQUN2QixRQUFNLFdBQVcsS0FBSyxNQUFNLFFBQVEsQ0FBQyxJQUFJO0FBQ3pDLE1BQUksWUFBWTtBQUNaLFdBQU87QUFDWCxRQUFNLGFBQWEsV0FBVztBQUM5QixRQUFNLE9BQU8sS0FBSyxJQUFJLFNBQVMsS0FBSyxNQUFNLE1BQU0sQ0FBQztBQUNqRCxRQUFNLHFCQUFxQixPQUFPLFFBQVEsS0FBSyxJQUFJLE9BQU8sR0FBRyxJQUFJO0FBQ2pFLFNBQU8sc0JBQXNCLEtBQUssSUFBSSxTQUFTLFVBQVUsS0FBSztBQUNsRTtBQUNBLFNBQVMsc0JBQXNCLFVBQVU7QUFDckMsUUFBTSxRQUFRLFdBQVc7QUFDekIsUUFBTSxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxRQUFRLENBQUMsSUFBSSxDQUFDO0FBQ3RELFNBQU8sT0FBTyxXQUFXLHdCQUF3QjtBQUNyRDtBQUNBLFNBQVMsV0FBVyxPQUFPO0FBQ3ZCLE1BQUksQ0FBQztBQUNELFdBQU87QUFDWCxNQUFJLE9BQU8sVUFBVTtBQUNqQixXQUFPLE1BQU0sU0FBUztBQUMxQixTQUFPO0FBQ1g7QUFDQSxTQUFTLGVBQWUsT0FBTztBQUMzQixNQUFJLFNBQVM7QUFDVCxXQUFPO0FBQ1gsUUFBTSxLQUFLLGlCQUFpQixPQUFPLE1BQU0sUUFBTyxJQUFLLE9BQU8sVUFBVSxXQUFXLFFBQVEsS0FBSyxNQUFNLEtBQUs7QUFDekcsU0FBTyxPQUFPLFNBQVMsRUFBRSxJQUFJLEtBQUs7QUFDdEM7QUFDQSxTQUFTLFlBQVksT0FBTyxPQUFPO0FBQy9CLFFBQU0sSUFBSSxlQUFlLEtBQUs7QUFDOUIsUUFBTSxJQUFJLGVBQWUsS0FBSztBQUM5QixNQUFJLEtBQUssUUFBUSxLQUFLO0FBQ2xCLFdBQU87QUFDWCxTQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssT0FBTyxJQUFJLE1BQU0sS0FBSyxLQUFLLEtBQUssSUFBSyxDQUFDO0FBQ2xFO0FBQ0EsU0FBUyxtQkFBbUIsTUFBTSxxQkFBcUI7QUFJbkQsTUFBSSxxQkFBcUI7QUFDckIsUUFBSSxLQUFLLElBQUksT0FBTyxtQkFBbUIsS0FBSztBQUN4QyxhQUFPO0FBQ1gsUUFBSSxLQUFLLElBQUksT0FBTyxpQkFBaUIsS0FBSztBQUN0QyxhQUFPO0FBQ1gsUUFBSSxLQUFLLElBQUksT0FBTyxtQkFBbUIsS0FBSztBQUN4QyxhQUFPO0FBQUEsRUFDZjtBQUNBLGFBQVcsYUFBYSxrQkFBa0I7QUFDdEMsUUFBSSxLQUFLLElBQUksT0FBTyxTQUFTLEtBQUs7QUFDOUIsYUFBTztBQUFBLEVBQ2Y7QUFDQSxTQUFPO0FBQ1g7QUFDQSxTQUFTLG9CQUFvQixVQUFVO0FBQ25DLE1BQUksQ0FBQyxZQUFZLFNBQVMsV0FBVyxHQUFHO0FBQ3BDLFdBQU8sRUFBRSxNQUFNLE1BQU0sZUFBZSxDQUFBLEdBQUkscUJBQXFCLE1BQUs7QUFBQSxFQUN0RTtBQUNBLFFBQU0sYUFBYSxvQkFBSSxJQUFHO0FBRTFCLGFBQVcsV0FBVyxTQUFTLE1BQU0sR0FBRyxFQUFFLEdBQUc7QUFFekMsZUFBVyxPQUFPLFNBQVMsUUFBUSxDQUFBLEdBQUk7QUFDbkMsWUFBTSxNQUFNLG9CQUFvQixHQUFHO0FBQ25DLFVBQUksSUFBSSxTQUFTLEtBQUssSUFBSSxPQUFPLEdBQUc7QUFDaEMsY0FBTSxJQUFJLE9BQU8sSUFBSSxNQUFNO0FBQzNCLG1CQUFXLElBQUksSUFBSSxXQUFXLElBQUksQ0FBQyxLQUFLLEtBQUssQ0FBQztBQUFBLE1BR2xEO0FBQUEsSUFDSjtBQUFBLEVBR0o7QUFDQSxNQUFJLFdBQVcsU0FBUyxHQUFHO0FBQ3ZCLFdBQU8sRUFBRSxNQUFNLE1BQU0sZUFBZSxDQUFBLEdBQUkscUJBQXFCLE1BQUs7QUFBQSxFQUN0RTtBQUNBLFFBQU0sWUFBWSxDQUFDLEdBQUcsV0FBVyxLQUFJLENBQUUsRUFBRSxLQUFLLENBQUMsR0FBRyxNQUFNLElBQUksQ0FBQztBQUM3RCxRQUFNLE9BQU8sVUFBVSxVQUFVLFNBQVMsQ0FBQztBQUUzQyxRQUFNLGdCQUFnQixVQUFVLE9BQU8sT0FBSyxLQUFLLE9BQU8sSUFBSTtBQUU1RCxNQUFJLG1CQUFtQjtBQUN2QixNQUFJLGtCQUFrQjtBQUN0QixhQUFXLENBQUMsR0FBRyxJQUFJLEtBQUssV0FBVyxRQUFPLEdBQUk7QUFDMUMsdUJBQW1CO0FBQ25CLFFBQUksMkJBQTJCLENBQUM7QUFDNUIsMEJBQW9CO0FBQUEsRUFDNUI7QUFDQSxRQUFNLHNCQUFzQixtQkFBbUIsS0FBSyxtQkFBbUIsbUJBQW1CO0FBSTFGLFFBQU0sYUFBYSxVQUFVLE9BQU8sT0FBSyxLQUFLLE9BQU8sR0FBRztBQUN4RCxRQUFNLG9CQUFvQixDQUFDLHNCQUNyQixXQUFXLE9BQU8sT0FBSyxLQUFLLElBQUksSUFBSSxLQUFLLE1BQU0sQ0FBQyxDQUFDLEtBQUssUUFBUSxLQUFLLElBQUssSUFBSSxJQUFLLElBQUksQ0FBQyxLQUFLLElBQUksSUFDL0YsQ0FBQTtBQUNOLFFBQU0saUJBQWlCLGtCQUFrQixVQUFVLEtBQUssa0JBQWtCLFVBQVUsV0FBVyxTQUFTLE1BQ2xHLG9CQUNBO0FBQ04sTUFBSSxlQUFlLFNBQVMsR0FBRztBQUMzQixXQUFPLEVBQUUsTUFBTSxzQkFBc0Isc0JBQXNCLE1BQU0sZUFBZSxvQkFBbUI7QUFBQSxFQUN2RztBQUdBLFFBQU0sU0FBUyxvQkFBSSxJQUFHO0FBQ3RCLFdBQVMsSUFBSSxHQUFHLElBQUksZUFBZSxRQUFRLEtBQUs7QUFDNUMsVUFBTSxRQUFRLGVBQWUsSUFBSSxDQUFDO0FBQ2xDLFVBQU0sUUFBUSxlQUFlLENBQUM7QUFDOUIsVUFBTSxPQUFPLE9BQU8sUUFBUSxLQUFLO0FBQ2pDLFFBQUksT0FBTyxPQUFPLE9BQU87QUFDckI7QUFDSixVQUFNLFVBQVUsbUJBQW1CLE1BQU0sbUJBQW1CO0FBQzVELFFBQUksV0FBVyxNQUFNO0FBQ2pCLFlBQU0sY0FBYyxLQUFLLElBQUksV0FBVyxJQUFJLEtBQUssS0FBSyxHQUFHLFdBQVcsSUFBSSxLQUFLLEtBQUssQ0FBQztBQUNuRixZQUFNLFFBQVEsSUFBSSxLQUFLLElBQUksR0FBRyxXQUFXLElBQUk7QUFDN0MsYUFBTyxJQUFJLFVBQVUsT0FBTyxJQUFJLE9BQU8sS0FBSyxLQUFLLEtBQUs7QUFBQSxJQUMxRDtBQUFBLEVBQ0o7QUFDQSxNQUFJLHVCQUF1QixPQUFPLElBQUksbUJBQW1CLEdBQUc7QUFDeEQsV0FBTyxJQUFJLHNCQUFzQixPQUFPLElBQUksbUJBQW1CLEtBQUssS0FBSyxHQUFHO0FBQUEsRUFDaEY7QUFDQSxNQUFJLE9BQU8sU0FBUyxHQUFHO0FBQ25CLFdBQU8sRUFBRSxNQUFNLHNCQUFzQixzQkFBc0IsTUFBTSxlQUFlLG9CQUFtQjtBQUFBLEVBQ3ZHO0FBQ0EsTUFBSSxXQUFXO0FBQ2YsTUFBSSxZQUFZO0FBQ2hCLGFBQVcsQ0FBQyxNQUFNLEtBQUssS0FBSyxPQUFPLFFBQU8sR0FBSTtBQUMxQyxRQUFJLFFBQVEsWUFBWSxRQUFTLEtBQUssSUFBSSxRQUFRLFNBQVMsS0FBSyxRQUFRLFlBQVksUUFBUSxPQUFPLFVBQVc7QUFDMUcsa0JBQVk7QUFDWixpQkFBVztBQUFBLElBQ2Y7QUFBQSxFQUNKO0FBQ0EsU0FBTztBQUFBLElBQ0gsTUFBTTtBQUFBLElBQ047QUFBQSxJQUNBLHFCQUFxQix1QkFBd0IsWUFBWSxRQUFRLG1CQUFtQixRQUFRO0FBQUEsRUFDcEc7QUFDQTtBQUNPLFNBQVMsd0JBQXdCLFFBQVE7QUFDNUMsUUFBTSxFQUFFLGVBQWUsSUFBSSxRQUFRLFVBQVUsY0FBYSxJQUFLO0FBQy9ELFFBQU0sV0FBVyxNQUFNLFFBQVEsUUFBUSxjQUFjLElBQy9DLENBQUMsR0FBRyxJQUFJLElBQUksT0FBTyxlQUFlLElBQUksTUFBTSxFQUFFLE9BQU8sT0FBSyxPQUFPLFNBQVMsQ0FBQyxLQUFLLElBQUksQ0FBQyxFQUFFLElBQUksTUFBTSxDQUFDLENBQUMsRUFBRSxLQUFLLENBQUMsR0FBRyxNQUFNLElBQUksQ0FBQyxJQUN6SCxDQUFBO0FBQ04sTUFBSSxTQUFTLFNBQVMsR0FBRztBQUNyQixVQUFNLFFBQVEsQ0FBQTtBQUNkLGFBQVMsSUFBSSxHQUFHLElBQUksU0FBUyxRQUFRO0FBQ2pDLFlBQU0sS0FBSyxPQUFPLFNBQVMsQ0FBQyxJQUFJLFNBQVMsSUFBSSxDQUFDLENBQUMsQ0FBQztBQUNwRCxVQUFNLGNBQWMsUUFBUSxhQUFhLFFBQVEsT0FBTyxTQUFTLE9BQU8sU0FBUyxLQUFLLE9BQU8sWUFBWSxJQUNuRyxPQUFPLE9BQU8sU0FBUyxJQUN2QjtBQUNOLFVBQU0sYUFBYSxNQUFNLFNBQVMsSUFDNUIsTUFBTSxLQUFLLENBQUMsR0FBRyxNQUFNLElBQUksQ0FBQyxFQUFFLEtBQUssTUFBTSxNQUFNLFNBQVMsQ0FBQyxDQUFDLElBQ3hEO0FBQ04sV0FBTztBQUFBLE1BQ0gsTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsZ0JBQWdCO0FBQUEsTUFDaEIsZUFBZTtBQUFBLE1BQ2YscUJBQXFCLG1CQUFtQixVQUFVO0FBQUEsSUFDOUQ7QUFBQSxFQUNJO0FBQ0EsUUFBTSxVQUFVLG9CQUFvQixRQUFRO0FBQzVDLE1BQUksUUFBUSxhQUFhLFFBQVEsT0FBTyxTQUFTLE9BQU8sU0FBUyxLQUFLLE9BQU8sWUFBWSxHQUFHO0FBQ3hGLFVBQU0sTUFBTSxPQUFPLE9BQU8sU0FBUztBQUNuQyxXQUFPO0FBQUEsTUFDSCxNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixnQkFBZ0IsQ0FBQTtBQUFBLE1BQ2hCLGVBQWUsUUFBUTtBQUFBLE1BQ3ZCLHFCQUFxQixtQkFBbUIsR0FBRztBQUFBLElBQ3ZEO0FBQUEsRUFDSTtBQUNBLE1BQUksUUFBUSxRQUFRLE1BQU07QUFDdEIsV0FBTztBQUFBLE1BQ0gsTUFBTSxRQUFRO0FBQUEsTUFDZCxRQUFRO0FBQUEsTUFDUixnQkFBZ0IsQ0FBQTtBQUFBLE1BQ2hCLGVBQWUsUUFBUTtBQUFBLE1BQ3ZCLHFCQUFxQixRQUFRO0FBQUEsSUFDekM7QUFBQSxFQUNJO0FBQ0EsUUFBTSxTQUFTLFFBQVEsYUFBYSxJQUFJLFlBQVc7QUFDbkQsUUFBTSxtQkFBbUIsMkJBQTJCLEtBQUssS0FBSztBQUM5RCxRQUFNLGdCQUFnQiwyQkFBMkIsS0FBSyxLQUFLO0FBQzNELFFBQU0sMkJBQTJCLDREQUE0RCxLQUFLLEtBQUs7QUFDdkcsUUFBTSx1QkFBdUIsNkVBQTZFLEtBQUssWUFBWTtBQUMzSCxRQUFNLGtCQUFrQiwwQ0FBMEMsS0FBSyxZQUFZO0FBQ25GLFFBQU0sVUFBVSxpQkFBa0IsQ0FBQyxvQkFBb0IsQ0FBQyw2QkFBNkIsd0JBQXlCLENBQUMsbUJBQW1CLG1CQUFtQixLQUFLLFlBQVk7QUFDdEssUUFBTSxhQUFhLG9CQUNYLENBQUMsaUJBQWlCLENBQUMsNkJBQTZCLG1CQUFvQiwrQkFBK0IsS0FBSyxZQUFZLEtBQUssQ0FBQyw0QkFBNEIsS0FBSyxZQUFZLEtBQUssQ0FBQztBQUNyTCxRQUFNLFlBQVksaUJBQWlCLFFBQVEsZ0JBQWdCLElBQ3JELGdCQUNBLFFBQVEsY0FBYyxTQUFTLElBQzNCLFFBQVEsY0FBYyxRQUFRLGNBQWMsU0FBUyxDQUFDLElBQ3REO0FBQ1YsUUFBTSxZQUFZLGFBQWEsUUFBUSxLQUFLLElBQUssWUFBWSxJQUFLLElBQUksQ0FBQyxJQUFJO0FBQzNFLFFBQU0sbUJBQW1CLGFBQWEsUUFBUSwyQkFBMkIsU0FBUztBQUNsRixNQUFJLFlBQVksb0JBQXFCLGFBQWEsUUFBUSxhQUFhLEtBQU07QUFDekUsV0FBTztBQUFBLE1BQ0gsTUFBTSxtQkFBbUIsc0JBQXNCO0FBQUEsTUFDL0MsUUFBUTtBQUFBLE1BQ1IsZ0JBQWdCLENBQUE7QUFBQSxNQUNoQixlQUFlLFFBQVE7QUFBQSxNQUN2QixxQkFBcUI7QUFBQSxJQUNqQztBQUFBLEVBQ0k7QUFDQSxNQUFJLGNBQWUsYUFBYSxRQUFRLFlBQVksTUFBTSxDQUFDLDRCQUE0QixLQUFLLFlBQVksR0FBSTtBQUN4RyxXQUFPO0FBQUEsTUFDSCxNQUFNLG1CQUFtQixzQkFBc0IsWUFBWSxNQUFNO0FBQUEsTUFDakUsUUFBUTtBQUFBLE1BQ1IsZ0JBQWdCLENBQUE7QUFBQSxNQUNoQixlQUFlLFFBQVE7QUFBQSxNQUN2QixxQkFBcUI7QUFBQSxJQUNqQztBQUFBLEVBQ0k7QUFHQSxTQUFPO0FBQUEsSUFDSCxNQUFNO0FBQUEsSUFDTixRQUFRO0FBQUEsSUFDUixnQkFBZ0IsQ0FBQTtBQUFBLElBQ2hCLGVBQWUsUUFBUTtBQUFBLElBQ3ZCLHFCQUFxQjtBQUFBLEVBQzdCO0FBQ0E7QUFNQSxTQUFTLHFCQUFxQixTQUFTLFdBQVcsVUFBVTtBQUV4RCxNQUFJLFNBQVMsV0FBVztBQUNwQixXQUFPO0FBQ1gsUUFBTSxXQUFXLFNBQVM7QUFDMUIsTUFBSSxDQUFDLFlBQVksU0FBUyxTQUFTO0FBQy9CLFdBQU87QUFDWCxRQUFNLFdBQVcsS0FBSyxJQUFJLEtBQUssU0FBUyxPQUFPLElBQUk7QUFDbkQsUUFBTSxXQUFXLEtBQUssSUFBSSxTQUFTLE9BQU8sTUFBTSxTQUFTLE9BQU8sR0FBRztBQUNuRSxNQUFJLGNBQWMsTUFBTTtBQUNwQixVQUFNQSxjQUFhLFNBQVMsT0FBTyxPQUFLLElBQUksV0FBVyxZQUFZLElBQUksV0FBVyxRQUFRO0FBQzFGLFFBQUksQ0FBQ0EsWUFBVztBQUNaLGFBQU87QUFDWCxXQUFPQSxZQUFXLE9BQU8sQ0FBQyxNQUFNLE1BQU8sS0FBSyxJQUFLLElBQUksVUFBVyxTQUFTLElBQUksSUFBSSxLQUFLLElBQUssT0FBTyxVQUFXLFNBQVMsSUFBSSxJQUFJLElBQUksTUFBT0EsWUFBVyxDQUFDLENBQUM7QUFBQSxFQUMxSjtBQUNBLFFBQU0sYUFBYSxTQUFTLE9BQU8sT0FBSyxVQUFVLEtBQUssWUFBWSxVQUFVLEtBQUssUUFBUTtBQUMxRixNQUFJLENBQUMsV0FBVztBQUNaLFdBQU87QUFDWCxTQUFPLFdBQVcsT0FBTyxDQUFDLE1BQU0sTUFBTyxLQUFLLElBQUssVUFBVSxJQUFLLFNBQVMsSUFBSSxJQUFJLEtBQUssSUFBSyxVQUFVLE9BQVEsU0FBUyxJQUFJLElBQUksSUFBSSxNQUFPLFdBQVcsQ0FBQyxDQUFDO0FBQzFKO0FBQ08sU0FBUyxXQUFXLFNBQVMsVUFBVTtBQUMxQyxNQUFJLFNBQVMsZUFBZSxTQUFTLEdBQUc7QUFDcEMsVUFBTSxPQUFPLFNBQVMsZUFBZSxLQUFLLE9BQUssSUFBSSxVQUFVLElBQUk7QUFDakUsV0FBTyxRQUFRO0FBQUEsRUFDbkI7QUFDQSxRQUFNLGVBQWUscUJBQXFCLFNBQVMsTUFBTSxRQUFRO0FBQ2pFLE1BQUksZ0JBQWdCO0FBQ2hCLFdBQU87QUFDWCxRQUFNLFVBQVUsVUFBVSxTQUFTO0FBQ25DLE1BQUksU0FBUyx1QkFBdUIsbUJBQW1CLFNBQVMsSUFBSSxHQUFHO0FBQ25FLFdBQU8sc0JBQXNCLE9BQU87QUFBQSxFQUN4QztBQUNBLFNBQU8sT0FBTyxPQUFPO0FBQ3pCO0FBQ08sU0FBUyxhQUFhLFNBQVMsVUFBVTtBQUM1QyxNQUFJLFNBQVMsZUFBZSxTQUFTLEdBQUc7QUFDcEMsYUFBUyxJQUFJLFNBQVMsZUFBZSxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDMUQsVUFBSSxTQUFTLGVBQWUsQ0FBQyxJQUFJLFVBQVU7QUFDdkMsZUFBTyxTQUFTLGVBQWUsQ0FBQztBQUFBLElBQ3hDO0FBQ0EsV0FBTztBQUFBLEVBQ1g7QUFDQSxRQUFNLGVBQWUscUJBQXFCLFNBQVMsUUFBUSxRQUFRO0FBQ25FLE1BQUksZ0JBQWdCO0FBQ2hCLFdBQU87QUFDWCxRQUFNLFVBQVUsVUFBVSxTQUFTO0FBQ25DLE1BQUksV0FBVztBQUNYLFdBQU87QUFDWCxNQUFJLFNBQVMsdUJBQXVCLG1CQUFtQixTQUFTLElBQUksR0FBRztBQUNuRSxVQUFNLFVBQVUsc0JBQXNCLE9BQU87QUFDN0MsV0FBTyxVQUFVLFVBQVUsT0FBTyxVQUFVLE9BQU8sT0FBTztBQUFBLEVBQzlEO0FBQ0EsU0FBTyxPQUFPLE9BQU87QUFDekI7QUFDTyxTQUFTLFdBQVcsU0FBUyxVQUFVO0FBQzFDLFFBQU0sU0FBUyxVQUFVO0FBQ3pCLE1BQUksU0FBUyxlQUFlLFNBQVMsR0FBRztBQUNwQyxVQUFNLFFBQVEsU0FBUyxlQUFlLE9BQU8sT0FBSyxJQUFJLFVBQVUsSUFBSTtBQUNwRSxRQUFJLENBQUMsTUFBTTtBQUNQLGFBQU87QUFDWCxXQUFPLE1BQU0sT0FBTyxDQUFDLE1BQU0sTUFBTyxLQUFLLElBQUksSUFBSSxNQUFNLElBQUksS0FBSyxJQUFJLE9BQU8sTUFBTSxJQUFJLElBQUksTUFBTyxNQUFNLENBQUMsQ0FBQztBQUFBLEVBQzFHO0FBQ0EsTUFBSSxTQUFTLFdBQVcsZ0JBQWdCLFNBQVMsaUJBQWlCLFNBQVMsY0FBYyxVQUFVLEdBQUc7QUFDbEcsVUFBTSxRQUFRLFNBQVMsY0FBYyxPQUFPLE9BQUssSUFBSSxVQUFVLFFBQVEsS0FBSyxVQUFVLElBQUk7QUFDMUYsUUFBSSxNQUFNLFNBQVMsR0FBRztBQUNsQixhQUFPLE1BQU0sT0FBTyxDQUFDLE1BQU0sTUFBTyxLQUFLLElBQUksSUFBSSxNQUFNLElBQUksS0FBSyxJQUFJLE9BQU8sTUFBTSxJQUFJLElBQUksTUFBTyxNQUFNLENBQUMsQ0FBQztBQUFBLElBQzFHO0FBQUEsRUFDSjtBQUNBLFFBQU0sWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU8sVUFBVSxPQUFRLFNBQVMsSUFBSSxDQUFDO0FBQzFFLFFBQU0sZUFBZSxVQUFVLFlBQVksU0FBUztBQUNwRCxNQUFJLGdCQUFnQjtBQUNoQixXQUFPO0FBQ1gsTUFBSSxTQUFTLHVCQUF1QixtQkFBbUIsU0FBUyxJQUFJLEdBQUc7QUFDbkUsVUFBTSxVQUFVLHNCQUFzQixZQUFZO0FBQ2xELFdBQU8sVUFBVSxVQUFVLE9BQU8sVUFBVSxPQUFPLFlBQVk7QUFBQSxFQUNuRTtBQUNBLFNBQU8sT0FBTyxZQUFZO0FBQzlCO0FBS08sU0FBUyxtQkFBbUIsUUFBUSxNQUFNLEtBQUssWUFBWTtBQUM5RCxNQUFJLFVBQVUsS0FBSyxjQUFjLEtBQUssUUFBUTtBQUMxQyxXQUFPO0FBQ1gsUUFBTSxrQkFBa0IsT0FBTyxRQUFRLE9BQU8sU0FBUyxHQUFHLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxHQUFHLEdBQUcsR0FBRyxDQUFDLElBQUk7QUFDOUYsUUFBTSxnQkFBZ0IsS0FBSyxJQUFJLE9BQU8saUJBQWlCLEVBQUU7QUFDekQsUUFBTSxPQUFPLFVBQVUsSUFBSSxnQkFBZ0I7QUFDM0MsUUFBTSxZQUFZLE1BQU0sT0FBTyxhQUFhO0FBQzVDLFNBQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFlBQVksQ0FBQyxDQUFDO0FBQ2hEO0FBQ0EsU0FBUyxxQkFBcUIsUUFBUSxZQUFZLG1CQUFtQixJQUFJO0FBQ3JFLE1BQUksVUFBVSxLQUFLLGNBQWM7QUFDN0IsV0FBTyxLQUFLO0FBQ2hCLFFBQU0sYUFBYSxjQUFjLEtBQUssb0JBQW9CLEtBQUs7QUFDL0QsUUFBTSxrQkFBa0IsS0FBSyxLQUFLLE1BQU0sYUFBYSxTQUFTLEVBQUUsSUFBSTtBQUNwRSxTQUFPLEtBQUssSUFBSSxLQUFLLEdBQUcsS0FBSyxJQUFJLEtBQUssR0FBRyxlQUFlLENBQUM7QUFDN0Q7QUFDQSxTQUFTLG1CQUFtQixTQUFTLElBQUk7QUFDckMsTUFBSSxDQUFDLFNBQVMsTUFBTTtBQUNoQixXQUFPO0FBQ1gsUUFBTSxXQUFXLFFBQVEsS0FDcEIsT0FBTyxPQUFLLEtBQUssRUFBRSxjQUFjLEtBQUssRUFDdEMsSUFBSSxtQkFBbUIsRUFDdkIsT0FBTyxPQUFLLEVBQUUsU0FBUyxLQUFLLEVBQUUsT0FBTyxDQUFDO0FBQzNDLE1BQUksQ0FBQyxTQUFTO0FBQ1YsV0FBTztBQUdYLFFBQU0sU0FBUyxLQUFLLElBQUksU0FBUyxPQUFPLE9BQUssRUFBRSxRQUFRLENBQUMsSUFBSTtBQUM1RCxRQUFNLE9BQU8sT0FBTyxTQUFTLElBQUksU0FBUztBQUUxQyxRQUFNLE9BQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLE9BQUssRUFBRSxNQUFNLENBQUM7QUFDaEQsUUFBTSxPQUFPLEtBQUssT0FBTyxPQUFLLEVBQUUsVUFBVSxPQUFPLElBQUk7QUFDckQsUUFBTSxPQUFPLEtBQUssU0FBUyxJQUFJLE9BQU87QUFFdEMsUUFBTSxVQUFVLEtBQUssT0FBTyxPQUFLLEVBQUUsT0FBTyxRQUFRLE9BQU8sRUFBRSxHQUFHLEtBQUssQ0FBQztBQUNwRSxRQUFNLFdBQVcsUUFBUSxTQUFTLElBQUksVUFBVTtBQUNoRCxRQUFNLFlBQVksS0FBSyxJQUFJLEdBQUcsU0FBUyxJQUFJLE9BQUssRUFBRSxNQUFNLENBQUM7QUFDekQsUUFBTSxlQUFlLFNBQVMsT0FBTyxPQUFLLEtBQUssSUFBSSxFQUFFLFNBQVMsU0FBUyxJQUFJLElBQUk7QUFDL0UsUUFBTSxXQUFXLEtBQUssSUFBSSxHQUFHLGFBQWEsSUFBSSxPQUFLLEVBQUUsSUFBSSxDQUFDO0FBQzFELFFBQU0sVUFBVSxLQUFLLElBQUksR0FBRyxhQUFhLElBQUksT0FBSyxFQUFFLElBQUksQ0FBQztBQUN6RCxRQUFNLE9BQU8sYUFDUixJQUFJLE9BQU0sRUFBRSxPQUFPLFFBQVEsT0FBTyxTQUFTLE9BQU8sRUFBRSxHQUFHLENBQUMsSUFBSSxPQUFPLEVBQUUsR0FBRyxJQUFJLElBQUssRUFDakYsT0FBTyxDQUFDLE1BQU0sS0FBSyxJQUFJO0FBQzVCLFFBQU0sU0FBUyxLQUFLLFNBQVMsS0FBSyxJQUFJLEdBQUcsSUFBSSxJQUFJO0FBRWpELFFBQU0sV0FBVyxhQUFhLE9BQU8sT0FBSyxFQUFFLFNBQVMsUUFBUTtBQUM3RCxRQUFNLGNBQWMsU0FDZixJQUFJLE9BQU0sRUFBRSxPQUFPLFFBQVEsT0FBTyxTQUFTLE9BQU8sRUFBRSxHQUFHLENBQUMsSUFBSSxPQUFPLEVBQUUsR0FBRyxJQUFJLElBQUssRUFDakYsT0FBTyxDQUFDLE1BQU0sS0FBSyxJQUFJO0FBQzVCLFFBQU0sVUFBVSxZQUFZLFNBQVMsS0FBSyxJQUFJLEdBQUcsV0FBVyxJQUFJO0FBQ2hFLFNBQU8sRUFBRSxRQUFRLE9BQU8sU0FBUyxHQUFHLFVBQVUsU0FBUyxTQUFTLFFBQVEsYUFBWTtBQUN4RjtBQU9PLFNBQVMsNkJBQTZCLFVBQVUsWUFBWSxVQUFVLENBQUEsR0FBSTtBQUM3RSxNQUFJLENBQUMsWUFBWSxTQUFTLFdBQVc7QUFDakMsV0FBTztBQUNYLFFBQU0sUUFBUSxjQUFjLFVBQVU7QUFDdEMsUUFBTSxFQUFFLElBQUksR0FBRSxJQUFLO0FBQ25CLFFBQU0sUUFBUSxXQUFXLFFBQVEsS0FBSztBQUN0QyxNQUFJLFlBQVk7QUFDaEIsTUFBSSxTQUFTO0FBQ2IsV0FBUyxJQUFJLEdBQUcsSUFBSSxTQUFTLFFBQVEsS0FBSztBQUN0QyxVQUFNLFlBQVksbUJBQW1CLFNBQVMsQ0FBQyxHQUFHLEVBQUU7QUFDcEQsUUFBSSxXQUFXO0FBQ1gsa0JBQVk7QUFDWixlQUFTO0FBQ1Q7QUFBQSxJQUNKO0FBQUEsRUFDSjtBQUNBLE1BQUksQ0FBQztBQUNELFdBQU87QUFDWCxNQUFJLE9BQU87QUFDWCxNQUFJO0FBQ0osV0FBUyxJQUFJLFlBQVksR0FBRyxJQUFJLFNBQVMsUUFBUSxLQUFLO0FBQ2xELFVBQU0sWUFBWSxtQkFBbUIsU0FBUyxDQUFDLEdBQUcsRUFBRTtBQUNwRCxRQUFJLFdBQVc7QUFDWCxhQUFPO0FBQ1Asb0JBQWMsU0FBUyxDQUFDO0FBQ3hCO0FBQUEsSUFDSjtBQUFBLEVBQ0o7QUFDQSxRQUFNLFdBQVcsd0JBQXdCO0FBQUEsSUFDckMsYUFBYSxRQUFRO0FBQUEsSUFDckIsY0FBYyxRQUFRO0FBQUEsSUFDdEIsUUFBUSxRQUFRO0FBQUEsSUFDaEI7QUFBQSxJQUNBLGVBQWUsT0FBTztBQUFBLEVBQzlCLENBQUs7QUFDRCxRQUFNLFNBQVMsUUFBUSxPQUFPLEtBQUssSUFBRztBQUN0QyxRQUFNLFVBQVUsWUFBWSxTQUFTLFNBQVMsR0FBRyxNQUFNLE1BQU07QUFDN0QsUUFBTSxjQUFjLGNBQWMsWUFBWSxZQUFZLE1BQU0sU0FBUyxTQUFTLEdBQUcsSUFBSSxJQUFJO0FBQzdGLFFBQU0sT0FBTyxDQUFDLFFBQVEsTUFBTSxXQUFXLHVCQUF1QixVQUFVO0FBQUEsSUFDcEUsUUFBUSxPQUFPLE1BQU07QUFBQSxJQUNyQixNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxJQUFJLENBQUM7QUFBQSxJQUNsQztBQUFBLElBQ0EsU0FBUyxTQUFTO0FBQUEsSUFDbEI7QUFBQSxJQUNBLFFBQVE7QUFBQSxJQUNSLFVBQVUsU0FBUztBQUFBLElBQ25CLFlBQVksU0FBUztBQUFBLElBQ3JCO0FBQUEsRUFDUjtBQUVJLE1BQUksVUFBVSxVQUFVO0FBQ3BCLFVBQU0sSUFBSSxXQUFXLE9BQU8sUUFBUSxRQUFRO0FBQzVDLFdBQU8sS0FBSyxHQUFHLElBQUksOEJBQThCLENBQUMsU0FBUyxFQUFFLHFDQUFxQztBQUFBLEVBQ3RHO0FBSUEsTUFBSSxXQUFXLFFBQVEsVUFBVSxJQUFJO0FBQ2pDLFVBQU0sY0FBYyxPQUFPLFdBQVcsUUFBUSxPQUFPLFdBQVc7QUFDaEUsVUFBTSxnQkFBZ0IsY0FBYyxPQUFPLGFBQWEsT0FBTyxRQUFRLFFBQVE7QUFDL0UsVUFBTSxZQUFZLGlCQUFpQixRQUFRLE9BQU8sU0FBUyxpQkFBaUIsT0FBTyxTQUFTO0FBQzVGLFVBQU0sSUFBSSxpQkFBaUIsUUFBUSxhQUFhLE9BQU8sZ0JBQWdCLE9BQU87QUFDOUUsV0FBTyxLQUFLLEdBQUcsSUFBSSxJQUFJLE9BQU8sU0FDeEIsVUFBVSxPQUFPLGtEQUFrRCxDQUFDLFNBQVMsRUFBRSwwREFDL0UsVUFBVSxPQUFPLGtEQUFrRCxDQUFDLFNBQVMsRUFBRSw4QkFBOEI7QUFBQSxFQUN2SDtBQUNBLE1BQUksV0FBVyxRQUFRLFVBQVUsSUFBSTtBQUNqQyxVQUFNQyxXQUFVLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLE9BQU8sUUFBUSxDQUFDO0FBQzFELFdBQU8sS0FBSyxPQUFPLFFBQVFBLFVBQVMsV0FBVyxPQUFPLDJDQUEyQyxPQUFPLE1BQU0sU0FBU0EsUUFBTyw2QkFBNkI7QUFBQSxFQUMvSjtBQUVBLE1BQUksUUFBUSxLQUFLLFNBQVMsS0FBSyxPQUFPLFNBQVMsS0FBSyxTQUFTLFNBQVMsZUFBZSxRQUFRLGVBQWUsS0FBSztBQUM3RyxVQUFNLGVBQWUsS0FBSztBQUMxQixVQUFNLGFBQWEsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxPQUFPLENBQUM7QUFDMUQsV0FBTyxLQUFLLGNBQWMsWUFBWSxxQkFBcUIsT0FBTyxNQUFNLCtEQUErRCxLQUFLLE1BQU0sZ0JBQWdCLFlBQVksU0FBUyxVQUFVLDRCQUE0QjtBQUFBLEVBQ2pPO0FBRUEsUUFBTSxrQkFBa0IsT0FBTyxXQUFXLE9BQU8sT0FBTyxVQUFVLFFBQVEsT0FBTyxVQUFVO0FBQzNGLFFBQU0sZ0JBQWdCLFFBQVEsUUFDdkIsS0FBSyxJQUFJLEtBQUssU0FBUyxPQUFPLE1BQU0sSUFBSSxRQUN4QyxLQUFLLFdBQVcsT0FDZixLQUFLLFVBQVUsUUFBUSxLQUFLLFVBQVU7QUFDOUMsTUFBSSxtQkFBbUIsZUFBZTtBQUNsQyxVQUFNLE9BQU8sYUFBYSxPQUFPLFFBQVEsUUFBUTtBQUNqRCxVQUFNLFlBQVksUUFBUSxRQUFRLE9BQU8sU0FBUyxRQUFRLE9BQU8sU0FBUztBQUMxRSxRQUFJLFFBQVEsUUFBUSxhQUFhLE1BQU07QUFDbkMsYUFBTyxLQUFLLE1BQU0sSUFBSSx1Q0FBdUMsRUFBRSxhQUFhLE9BQU8sTUFBTSxpQkFBaUIsSUFBSSxTQUFTLEVBQUUsZ0RBQWdEO0FBQUEsSUFDN0s7QUFBQSxFQUNKO0FBRUEsUUFBTSxZQUFZLE9BQU8sYUFBYSxNQUFNLE9BQUssRUFBRSxRQUFRLEVBQUU7QUFDN0QsUUFBTSxvQkFBb0IsT0FBTyxhQUFhLE1BQU0sT0FBSyxFQUFFLFFBQVEsRUFBRTtBQUNyRSxRQUFNLG9CQUFvQixPQUFPLFlBQVksT0FBTyxPQUFPLFdBQVcsUUFBUSxPQUFPLFdBQVc7QUFDaEcsUUFBTSxpQkFBaUIsT0FBTyxZQUFZLEtBQUs7QUFDL0MsUUFBTSxnQkFBZ0IsVUFBVSxpQkFDekIsYUFBYyxxQkFBcUIsT0FBTyxXQUFXLEtBQUssSUFBSSxJQUFJLEtBQUssQ0FBQyxJQUN6RSxVQUFVLG9CQUNMLGFBQWMsT0FBTyxZQUFZLE1BQU0sb0JBQ3ZDLGFBQWEsa0JBQW1CLHFCQUFxQjtBQUNoRSxNQUFJLGVBQWU7QUFDZixVQUFNLGFBQWEsV0FBVyxPQUFPLFFBQVEsUUFBUTtBQUNyRCxRQUFJLGNBQWMsTUFBTTtBQUNwQixZQUFNLFdBQVcsT0FBTyxXQUFXO0FBQ25DLGFBQU8sS0FBSyxPQUFPLFFBQVEsVUFBVSw0Q0FBNEMsT0FBTyxNQUFNLG9CQUFvQixRQUFRLDJCQUEyQjtBQUFBLElBQ3pKO0FBQ0EsVUFBTSxhQUFhLGFBQWEsT0FBTyxVQUFVLE9BQU87QUFDeEQsVUFBTSxVQUFVLG1CQUFtQixPQUFPLFFBQVEsT0FBTyxVQUFVLE9BQU8sU0FBUyxVQUFVO0FBRTdGLFVBQU0saUJBQWlCLEtBQUssSUFBSSxHQUFHLFlBQVksT0FBTyxLQUFLLElBQUksRUFBRTtBQUNqRSxRQUFJLFdBQVcsa0JBQWtCLE9BQU8sWUFBWSxLQUFLLEtBQUssYUFBYSxLQUFLO0FBQzVFLFlBQU0sZ0JBQWdCLE9BQU8sS0FBSyxLQUFLLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLEdBQUcsS0FBSyxJQUFJLElBQUksT0FBTyxDQUFDLENBQUM7QUFDM0YsWUFBTUMsU0FBUSxPQUFPLGFBQWEsT0FBTyxNQUFNO0FBQy9DLFlBQU0sWUFBWSxVQUFVLEtBQ3RCLGFBQWEsT0FBTyxNQUFNLFNBQVMsT0FBTyxRQUFRLFdBQVdBLE1BQUssU0FBUyxVQUFVLDRCQUE0QixhQUFhLCtCQUErQixLQUFLLElBQUksR0FBRyxPQUFPLENBQUMsWUFDakwsYUFBYSxPQUFPLE1BQU0sU0FBUyxPQUFPLFFBQVEsV0FBV0EsTUFBSyxTQUFTLFVBQVUsNkJBQTZCLGFBQWE7QUFDckksYUFBTyxLQUFLLFlBQVksZUFBZSxXQUFXLE9BQU87QUFBQSxJQUM3RDtBQUVBLFVBQU0sU0FBUyxxQkFBcUIsT0FBTyxRQUFRLFlBQVksZ0JBQWdCLEVBQUU7QUFDakYsVUFBTUMsUUFBTyxPQUFPLFdBQVcsUUFBUSxPQUFPLFdBQVcsSUFBSSxJQUFJO0FBQ2pFLFVBQU1GLFdBQVUsS0FBSyxJQUFJLFFBQVEsS0FBSyxJQUFJLE9BQU8sV0FBV0UsT0FBTSxLQUFLLENBQUMsQ0FBQztBQUN6RSxVQUFNLFFBQVEsT0FBTyxhQUFhLE9BQU8sTUFBTTtBQUMvQyxVQUFNLE1BQU0sS0FBSyxNQUFNLFlBQVksR0FBRztBQUN0QyxXQUFPLEtBQUssT0FBTyxRQUFRRixVQUFTLHlCQUF5QixVQUFVLFNBQVMsS0FBSyxVQUFVLEdBQUcsMENBQTBDLE9BQU8sTUFBTSxTQUFTQSxRQUFPLHlCQUF5QixPQUFPO0FBQUEsRUFDN007QUFFQSxNQUFJLE9BQU8sWUFBWSxNQUFNLENBQUMsbUJBQW1CO0FBQzdDLFVBQU1BLFdBQVUsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksT0FBTyxVQUFVLENBQUMsQ0FBQztBQUM3RCxXQUFPLEtBQUssT0FBTyxRQUFRQSxVQUFTLDBCQUEwQixPQUFPLFFBQVEsMEJBQTBCLEVBQUUsMEJBQTBCLE9BQU8sTUFBTSx1Q0FBdUNBLFFBQU8sU0FBUztBQUFBLEVBQzNNO0FBQ0EsTUFBSSxPQUFPLFdBQVcsSUFBSTtBQUN0QixVQUFNQSxXQUFVLEtBQUssSUFBSSxJQUFJLE9BQU8sV0FBVyxDQUFDO0FBQ2hELFdBQU8sS0FBSyxPQUFPLFFBQVFBLFVBQVMscUJBQXFCLE9BQU8sTUFBTSxTQUFTLE9BQU8sUUFBUSxtQkFBbUIsRUFBRSxJQUFJLEVBQUUsNkJBQTZCQSxRQUFPLGdCQUFnQjtBQUFBLEVBQ2pMO0FBQ0EsUUFBTSxPQUFPLE9BQU8sV0FBVyxRQUFRLE9BQU8sV0FBVyxJQUFJLElBQUk7QUFDakUsUUFBTSxVQUFVLEtBQUssSUFBSSxJQUFJLE9BQU8sV0FBVyxJQUFJO0FBQ25ELFFBQU0sVUFBVSxPQUFPLFdBQVcsT0FBTyxTQUFTLE9BQU8sT0FBTyxNQUFNO0FBQ3RFLFNBQU8sS0FBSyxPQUFPLFFBQVEsU0FBUyxpQkFBaUIsT0FBTyxNQUFNLFNBQVMsT0FBTyxRQUFRLEdBQUcsT0FBTyw0QkFBNEIsT0FBTyxRQUFRO0FBQ25KO0FBUU8sU0FBUywwQkFBMEIsZ0JBQWdCLFVBQVUsSUFBSTtBQUNwRSxNQUFJLENBQUMsa0JBQWtCLGVBQWUsV0FBVztBQUM3QyxXQUFPO0FBQ1gsUUFBTSxLQUFLLFFBQVEsTUFBTTtBQUN6QixRQUFNLEtBQUssUUFBUSxNQUFNO0FBQ3pCLFFBQU0sUUFBUSxXQUFXLFFBQVEsS0FBSztBQUN0QyxRQUFNLFNBQVMsZUFDVixJQUFJLFFBQU07QUFBQSxJQUNYLFFBQVEsT0FBTyxPQUFPLEVBQUUsTUFBTSxLQUFLLENBQUM7QUFBQSxJQUNwQyxNQUFNLEtBQUssTUFBTSxPQUFPLEVBQUUsSUFBSSxLQUFLLENBQUM7QUFBQSxJQUNwQyxLQUFLLEVBQUUsT0FBTyxRQUFRLEVBQUUsUUFBUSxNQUFNLE9BQU8sU0FBUyxPQUFPLEVBQUUsR0FBRyxDQUFDLElBQUksT0FBTyxFQUFFLEdBQUcsSUFBSTtBQUFBLEVBQy9GLEVBQU0sRUFDRyxPQUFPLE9BQUssRUFBRSxTQUFTLEtBQUssRUFBRSxPQUFPLENBQUM7QUFDM0MsUUFBTSxPQUFPLE9BQU8sT0FBTyxDQUFDLE1BQU0sRUFBRSxPQUFPLElBQUk7QUFDL0MsTUFBSSxDQUFDLEtBQUssVUFBVSxLQUFLLFdBQVcsT0FBTztBQUN2QyxXQUFPO0FBQ1gsUUFBTSxRQUFRLEtBQUssQ0FBQztBQUNwQixRQUFNLE9BQU8sS0FBSyxLQUFLLFNBQVMsQ0FBQztBQUVqQyxRQUFNLGlCQUFpQixLQUFLLE9BQU8sT0FBSyxLQUFLLElBQUksRUFBRSxTQUFTLEtBQUssTUFBTSxJQUFJLElBQUk7QUFDL0UsUUFBTSxjQUFjLGVBQWUsQ0FBQztBQUNwQyxRQUFNLFVBQVUsZUFBZSxVQUFVLElBQUksWUFBWSxNQUFNLEtBQUssTUFBTTtBQUMxRSxRQUFNLFVBQVUsZUFBZSxVQUFVLElBQUksWUFBWSxPQUFPLEtBQUssT0FBTztBQUM1RSxRQUFNLFdBQVcsd0JBQXdCO0FBQUEsSUFDckMsYUFBYSxRQUFRO0FBQUEsSUFDckIsY0FBYyxRQUFRO0FBQUEsSUFDdEIsUUFBUSxRQUFRO0FBQUEsSUFDaEIsVUFBVSxRQUFRO0FBQUEsSUFDbEIsZUFBZSxLQUFLO0FBQUEsRUFDNUIsQ0FBSztBQUNELFFBQU0sT0FBTyxDQUFDLFFBQVEsTUFBTSxlQUFlO0FBQUEsSUFDdkMsUUFBUSxPQUFPLE1BQU07QUFBQSxJQUNyQixNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxJQUFJLENBQUM7QUFBQSxJQUNsQztBQUFBLElBQ0EsU0FBUyxLQUFLO0FBQUEsSUFDZDtBQUFBLElBQ0EsUUFBUTtBQUFBLElBQ1IsVUFBVSxTQUFTO0FBQUEsSUFDbkIsWUFBWSxTQUFTO0FBQUEsRUFDN0I7QUFFSSxNQUFJLEtBQUssV0FBVyxLQUFLLE1BQU0sT0FBTyxLQUFLLE1BQU0sUUFBUSxNQUFNLFVBQVUsVUFBVTtBQUMvRSxVQUFNLFFBQVEsV0FBVyxNQUFNLFFBQVEsUUFBUTtBQUMvQyxRQUFJLFNBQVMsTUFBTTtBQUNmLFlBQU0sVUFBVSxtQkFBbUIsTUFBTSxRQUFRLE1BQU0sTUFBTSxNQUFNLEtBQUssS0FBSztBQUM3RSxVQUFJLFdBQVcsSUFBSTtBQUNmLGNBQU0sVUFBVSxPQUFPLEtBQUssS0FBSyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksSUFBSSxPQUFPLENBQUM7QUFDbkUsZUFBTyxLQUFLLE9BQU8sU0FBUyx1QkFBdUIsTUFBTSxNQUFNLFNBQVMsTUFBTSxJQUFJLFVBQVUsTUFBTSxHQUFHLHFCQUFxQixLQUFLLFNBQVMsT0FBTyxPQUFPO0FBQUEsTUFDMUo7QUFBQSxJQUNKO0FBQUEsRUFDSjtBQUlBLE1BQUksS0FBSyxPQUFPLElBQUk7QUFDaEIsVUFBTSx5QkFBeUIsS0FBSyxTQUFTLEtBQUssS0FBSyxLQUFLLFFBQVEsS0FBSyxlQUFlLFdBQVc7QUFDbkcsUUFBSSx3QkFBd0I7QUFDeEIsYUFBTyxLQUFLLEtBQUssUUFBUSxJQUFJLGdDQUFnQyxLQUFLLElBQUksT0FBTyxFQUFFLGFBQWEsS0FBSyxNQUFNLGVBQWUsRUFBRSxnQkFBZ0I7QUFBQSxJQUM1STtBQUNBLFVBQU0sT0FBTyxhQUFhLEtBQUssUUFBUSxRQUFRO0FBQy9DLFVBQU0sWUFBWSxRQUFRLFFBQVEsS0FBSyxTQUFTLFFBQVEsS0FBSyxTQUFTO0FBQ3RFLFFBQUksUUFBUSxRQUFRLGFBQWEsTUFBTTtBQUNuQyxhQUFPLEtBQUssTUFBTSxJQUFJLHNCQUFzQixLQUFLLElBQUksTUFBTSxFQUFFLDhCQUE4QixJQUFJLFNBQVMsRUFBRSxtQ0FBbUM7QUFBQSxJQUNqSjtBQUNBLFdBQU8sS0FBSyxLQUFLLFFBQVEsSUFBSSxVQUFVLEtBQUssTUFBTSxxQ0FBcUMsRUFBRSxnQkFBZ0I7QUFBQSxFQUM3RztBQUVBLE1BQUksZUFBZSxVQUFVLEtBQUssS0FBSyxPQUFPLEtBQUssS0FBSyxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2hGLFVBQU0sT0FBTyxhQUFhLEtBQUssUUFBUSxRQUFRO0FBQy9DLFVBQU0sWUFBWSxRQUFRLFFBQVEsS0FBSyxTQUFTLFFBQVEsS0FBSyxTQUFTO0FBQ3RFLFFBQUksUUFBUSxRQUFRLGFBQWEsTUFBTTtBQUNuQyxZQUFNLFVBQVUsS0FBSyxJQUFJLElBQUksS0FBSyxDQUFDO0FBQ25DLGFBQU8sS0FBSyxNQUFNLFNBQVMsNEJBQTRCLE9BQU8sd0NBQXdDLElBQUksU0FBUyxPQUFPLDBCQUEwQjtBQUFBLElBQ3hKO0FBQUEsRUFDSjtBQUVBLE1BQUksS0FBSyxPQUFPLEdBQUc7QUFDZixVQUFNLGVBQWUsS0FBSyxJQUFJLElBQUksS0FBSyxPQUFPLENBQUM7QUFDL0MsV0FBTyxLQUFLLEtBQUssUUFBUSxjQUFjLDJDQUEyQyxLQUFLLE1BQU0sZUFBZSxZQUFZLGdCQUFnQjtBQUFBLEVBQzVJO0FBRUEsTUFBSSxLQUFLLFFBQVEsS0FBSyxXQUFXLEdBQUc7QUFDaEMsVUFBTSxlQUFlLEtBQUssSUFBSSxJQUFJLEtBQUssUUFBUSxXQUFXLElBQUksSUFBSSxFQUFFO0FBQ3BFLFdBQU8sS0FBSyxLQUFLLFFBQVEsY0FBYyx3QkFBd0IsS0FBSyxHQUFHLGFBQWEsS0FBSyxNQUFNLGtCQUFrQixZQUFZLFFBQVE7QUFBQSxFQUN6STtBQUNBLE1BQUksS0FBSyxRQUFRLEdBQUc7QUFDaEIsVUFBTSxlQUFlLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSTtBQUMzQyxXQUFPLEtBQUssS0FBSyxRQUFRLGNBQWMsZ0NBQWdDLEtBQUssTUFBTSxTQUFTLFlBQVksUUFBUTtBQUFBLEVBQ25IO0FBRUEsTUFBSSxVQUFVLFVBQVU7QUFDcEIsVUFBTSxtQkFBbUIsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLENBQUM7QUFDN0QsV0FBTyxLQUFLLEtBQUssUUFBUSxrQkFBa0IsNEJBQTRCLEtBQUssR0FBRyxhQUFhLEtBQUssTUFBTSxTQUFTLGdCQUFnQixtQkFBbUI7QUFBQSxFQUN2SjtBQUNBLFFBQU0sU0FBUyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxPQUFPLENBQUMsR0FBRyxLQUFLLE9BQU8sQ0FBQyxDQUFDO0FBQ2hGLFNBQU8sS0FBSyxLQUFLLFFBQVEsUUFBUSxLQUFLLE9BQU8sS0FDdkMscUJBQXFCLEtBQUssR0FBRyxhQUFhLEtBQUssTUFBTSxrQkFBa0IsTUFBTSxXQUM3RSxnQkFBZ0IsS0FBSyxJQUFJLGtCQUFrQixLQUFLLEdBQUcsWUFBWSxLQUFLLE1BQU0sU0FBUyxNQUFNLHNDQUFzQztBQUN6STtBQ2hvQk8sTUFBTSxvQkFBb0I7QUFDakMsTUFBTSxpQkFBaUIsSUFBSSxLQUFLLGVBQWUsU0FBUztBQUFBLEVBQ3BELFVBQVU7QUFBQSxFQUFtQixNQUFNO0FBQUEsRUFBVyxPQUFPO0FBQUEsRUFBVyxLQUFLO0FBQ3pFLENBQUM7QUFDRCxNQUFNLGtCQUFrQixJQUFJLEtBQUssZUFBZSxTQUFTLEVBQUUsVUFBVSxtQkFBbUIsY0FBYyxlQUFlO0FBQzlHLFNBQVMsa0JBQWtCLFNBQVM7QUFDdkMsU0FBTyxlQUFlLE9BQU8sbUJBQW1CLE9BQU8sVUFBVSxJQUFJLEtBQUssT0FBTyxDQUFDO0FBQ3RGO0FBQ08sU0FBUyx5QkFBeUIsU0FBUztBQUM5QyxRQUFNLE9BQU8sZ0JBQWdCLGNBQWMsT0FBTyxFQUFFLEtBQUssT0FBSyxFQUFFLFNBQVMsY0FBYyxHQUFHLFNBQVM7QUFDbkcsUUFBTSxRQUFRLEtBQUssTUFBTSwyQkFBMkI7QUFDcEQsTUFBSSxDQUFDO0FBQ0QsV0FBTztBQUNYLFFBQU0sT0FBTyxNQUFNLENBQUMsTUFBTSxNQUFNLEtBQUs7QUFDckMsU0FBTyxRQUFRLFNBQVMsTUFBTSxDQUFDLEdBQUcsRUFBRSxJQUFJLE1BQU0sTUFBTSxDQUFDLElBQUksU0FBUyxNQUFNLENBQUMsR0FBRyxFQUFFLElBQUk7QUFDdEY7QUFDTyxTQUFTLGVBQWUsU0FBUztBQUNwQyxVQUFPLG9CQUFJLEtBQUssR0FBRyxPQUFPLFlBQVksR0FBRSxVQUFTO0FBQ3JEO0FBQ08sU0FBUyx1QkFBdUIsU0FBUyxNQUFNO0FBQ2xELE1BQUksQ0FBQyxzQkFBc0IsS0FBSyxPQUFPLEtBQUssQ0FBQyxPQUFPLFVBQVUsSUFBSTtBQUM5RCxVQUFNLElBQUksV0FBVyw4QkFBOEI7QUFDdkQsUUFBTSxTQUFTLG9CQUFJLEtBQUssR0FBRyxPQUFPLFlBQVk7QUFDOUMsTUFBSSxDQUFDLE9BQU8sU0FBUyxPQUFPLFFBQU8sQ0FBRSxLQUFLLE9BQU8sWUFBVyxFQUFHLE1BQU0sR0FBRyxFQUFFLE1BQU07QUFDNUUsVUFBTSxJQUFJLFdBQVcsb0JBQW9CO0FBQzdDLFNBQU8sV0FBVyxPQUFPLFdBQVUsSUFBSyxJQUFJO0FBQzVDLFNBQU8sT0FBTyxZQUFXLEVBQUcsTUFBTSxHQUFHLEVBQUU7QUFDM0M7QUFDTyxTQUFTLHNCQUFzQixHQUFHLFNBQVM7QUFDOUMsTUFBSSxDQUFDLE9BQU8sVUFBVSxDQUFDLEtBQUssSUFBSTtBQUM1QixVQUFNLElBQUksV0FBVyx5QkFBeUI7QUFDbEQsUUFBTSxRQUFRLGtCQUFrQixPQUFPLEdBQUcsT0FBTyxDQUFBO0FBQ2pELFdBQVMsSUFBSSxJQUFJLEdBQUcsS0FBSyxHQUFHO0FBQ3hCLFNBQUssS0FBSyx1QkFBdUIsT0FBTyxDQUFDLENBQUMsQ0FBQztBQUMvQyxTQUFPO0FBQ1g7QUFHTyxTQUFTLHdCQUF3QixTQUFTO0FBQzdDLFFBQU0sVUFBVSxrQkFBa0IsT0FBTyxHQUFHLFlBQVkseUJBQXlCLE9BQU87QUFDeEYsUUFBTSxPQUFPLGFBQWEsSUFBSSxNQUFNLEtBQUssTUFBTSxLQUFLLElBQUksU0FBUztBQUNqRSxRQUFNLFlBQVksR0FBRyxJQUFJLEdBQUcsT0FBTyxLQUFLLE1BQU0sTUFBTSxFQUFFLENBQUMsRUFBRSxTQUFTLEdBQUcsR0FBRyxDQUFDLElBQUksT0FBTyxNQUFNLEVBQUUsRUFBRSxTQUFTLEdBQUcsR0FBRyxDQUFDO0FBQzlHLFFBQU0sUUFBUSxvQkFBSSxLQUFLLEdBQUcsT0FBTyxZQUFZLFNBQVMsRUFBRTtBQUN4RCxTQUFPLEVBQUUsT0FBTyxLQUFLLElBQUksS0FBSyxNQUFNLFFBQU8sSUFBSyxLQUFRLEdBQUcsUUFBTztBQUN0RTtBQUNBLFNBQVMsY0FBYyxTQUFTO0FBQzVCLFFBQU0sT0FBTSxvQkFBSSxLQUFLLEdBQUcsT0FBTyxZQUFZLEdBQUUsUUFBTztBQUNwRCxNQUFJLFlBQVk7QUFHaEIsV0FBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDeEIsVUFBTSxPQUFPLE1BQU0seUJBQXlCLElBQUksS0FBSyxTQUFTLENBQUMsSUFBSTtBQUNuRSxRQUFJLFNBQVM7QUFDVCxhQUFPLElBQUksS0FBSyxJQUFJO0FBQ3hCLGdCQUFZO0FBQUEsRUFDaEI7QUFDQSxRQUFNLElBQUksV0FBVywrQkFBK0I7QUFDeEQ7QUFDTyxTQUFTLHVCQUF1QixTQUFTO0FBQzVDLFFBQU0sVUFBVSxrQkFBa0IsT0FBTztBQUN6QyxTQUFPLEVBQUUsT0FBTyxjQUFjLE9BQU8sR0FBRyxLQUFLLGNBQWMsdUJBQXVCLFNBQVMsQ0FBQyxDQUFDLEdBQUcsUUFBTztBQUMzRztBQUVPLFNBQVMsa0JBQWtCLFNBQVM7QUFDdkMsUUFBTSxVQUFVLGtCQUFrQixPQUFPLEdBQUcsVUFBVSxlQUFlLE9BQU87QUFDNUUsUUFBTSxXQUFXLHVCQUF1QixTQUFTLEdBQUcsVUFBVSxLQUFLLEVBQUU7QUFDckUsU0FBTyxFQUFFLFVBQVUsaUJBQWlCLHVCQUF1QixVQUFVLENBQUMsRUFBQztBQUMzRTtBQ3JFQSxTQUFTLGdCQUFnQixPQUFPLEdBQUcsUUFBUTtBQUN2QyxRQUFNLE1BQU0sV0FBVztBQUN2QixRQUFNLElBQUksTUFBTSxPQUFPLEVBQUUsTUFBTSxLQUFLLElBQUksT0FBTyxFQUFFLFVBQVUsQ0FBQztBQUM1RCxRQUFNLElBQUksTUFBTSxPQUFPLEVBQUUsSUFBSSxLQUFLLElBQUksT0FBTyxFQUFFLFFBQVEsQ0FBQztBQUN4RCxXQUFTLElBQUk7QUFDYixNQUFJLFdBQVcsa0JBQWtCO0FBQzdCLGFBQVMsT0FBTyxFQUFFLGVBQWUsQ0FBQyxJQUFJLE9BQU8sRUFBRSxhQUFhLENBQUM7QUFBQSxFQUNqRSxXQUNTLFdBQVcsZ0JBQWdCLEVBQUUsZUFBZSxRQUFRLEVBQUUsYUFBYSxPQUFPO0FBQy9FLGFBQVMsT0FBTyxPQUFPLEVBQUUsV0FBVyxLQUFLLE1BQU0sT0FBTyxFQUFFLFNBQVMsS0FBSyxLQUNoRSxPQUFPLEVBQUUsZUFBZSxFQUFFLFVBQVUsQ0FBQyxJQUFJLE9BQU8sRUFBRSxhQUFhLEVBQUUsUUFBUSxDQUFDO0FBQUEsRUFDcEY7QUFDQSxTQUFPO0FBQ1g7QUFDTyxTQUFTLG1CQUFtQixNQUFNLFFBQVE7QUFDN0MsTUFBSSxRQUFRO0FBQ1osYUFBVyxLQUFLO0FBQ1osWUFBUSxnQkFBZ0IsT0FBTyxHQUFHLE1BQU07QUFDNUMsU0FBTztBQUNYO0FBQ08sU0FBUywyQkFBMkIsVUFBVTtBQUVqRCxNQUFJLFFBQVEsR0FBRyxPQUFPO0FBQ3RCLGFBQVcsV0FBVztBQUNsQixlQUFXLEtBQUssUUFBUSxRQUFRLENBQUEsR0FBSTtBQUNoQyxjQUFRLGdCQUFnQixPQUFPLEdBQUcsdUJBQXVCO0FBQ3pEO0FBQUEsSUFDSjtBQUNKLFNBQU8sRUFBRSxRQUFRLE9BQU8sS0FBSTtBQUNoQztBQzdCTyxTQUFTLHVCQUF1QixRQUFRO0FBQzNDLFFBQU0sV0FBVyxVQUFVLENBQUEsR0FBSSxPQUFPLE9BQUssRUFBRSxhQUFhLElBQUk7QUFDOUQsTUFBSSxDQUFDLFFBQVE7QUFDVCxXQUFPO0FBQ1gsU0FBTyxRQUFRLE9BQU8sQ0FBQyxRQUFRLE1BQU8sRUFBRSxhQUFhLE9BQU8sYUFBYSxFQUFFLFVBQVUsUUFBTyxJQUFLLE9BQU8sVUFBVSxRQUFPLElBQUssSUFBSSxRQUFTLFFBQVEsQ0FBQyxDQUFDO0FBQ3pKO0FBQ08sU0FBUyxtQkFBbUIsT0FBTyxLQUFLO0FBQzNDLE1BQUksQ0FBQyxPQUFPO0FBQ1IsV0FBTztBQUNYLFFBQU0sWUFBWSxLQUFLLE9BQU8sSUFBSSxRQUFPLElBQUssTUFBTSxVQUFVLFFBQU8sS0FBTSxLQUFRO0FBQ25GLFNBQU8sS0FBSyxNQUFNLFlBQVksQ0FBQyxJQUFJO0FBQ3ZDO0FBQ08sU0FBUyxxQkFBcUIsU0FBUyxLQUFLO0FBQy9DLFFBQU0sY0FBYyx1QkFBdUIsUUFBUSxVQUFVLENBQUEsQ0FBRTtBQUMvRCxNQUFJO0FBQ0EsV0FBTyxFQUFFLFVBQVUsWUFBWSxVQUFVLFVBQVUsUUFBUSxTQUFTLE9BQU8sWUFBWSxPQUFPLE9BQU8sWUFBVztBQUNwSCxNQUFJLFFBQVEsdUJBQXVCLFFBQVEsb0JBQW9CLFlBQVksSUFBSSxXQUFXO0FBQ3RGLFdBQU8sRUFBRSxVQUFVLE1BQU0sUUFBUSxZQUFZLE9BQU8sVUFBVSxPQUFPLFFBQVEsb0JBQW1CO0FBQUEsRUFDcEc7QUFDQSxTQUFPLEVBQUUsVUFBVSxPQUFPLFFBQVEsTUFBTSxPQUFPLEtBQUk7QUFDdkQ7QUNwQkEsTUFBTSxZQUFZLG9CQUFJLElBQUksQ0FBQyxNQUFNLE9BQU8sTUFBTSxNQUFNLE9BQU8sT0FBTyxNQUFNLEtBQUssS0FBSyxLQUFLLEtBQUssT0FBTyxNQUFNLFFBQVEsT0FBTyxJQUFJLENBQUM7QUFJN0gsTUFBTSxlQUFlLG9CQUFJLElBQUk7QUFBQSxFQUN6QjtBQUFBLEVBQVU7QUFBQSxFQUFXO0FBQUEsRUFBUztBQUFBLEVBQVk7QUFBQSxFQUFjO0FBQUEsRUFBVztBQUFBLEVBQVU7QUFBQSxFQUM3RTtBQUFBLEVBQVU7QUFBQSxFQUFXO0FBQUEsRUFBYTtBQUFBLEVBQVU7QUFBQSxFQUFXO0FBQUEsRUFBYztBQUFBLEVBQ3JFO0FBQUEsRUFBVztBQUFBLEVBQWE7QUFBQSxFQUFVO0FBQUEsRUFBVztBQUFBLEVBQVU7QUFBQSxFQUFXO0FBQUEsRUFBZTtBQUFBLEVBQ2pGO0FBQUEsRUFBUTtBQUFBLEVBQVc7QUFBQSxFQUFlO0FBQUEsRUFBTztBQUFBLEVBQVk7QUFBQSxFQUFhO0FBQUEsRUFBYTtBQUFBLEVBQy9FO0FBQUEsRUFBVztBQUFBLEVBQWE7QUFBQSxFQUFZO0FBQ3hDLENBQUM7QUFHRCxTQUFTLDBCQUEwQixHQUFHO0FBQ2xDLFNBQU8sRUFBRSxRQUFRLGdCQUFnQixDQUFDLEdBQUcsVUFBVTtBQUMzQyxVQUFNLFFBQVEsTUFBTSxZQUFXLEVBQUcsVUFBVSxLQUFLLEVBQUUsUUFBUSxVQUFVLEVBQUUsRUFDbEUsTUFBTSxTQUFTLEVBQUUsT0FBTyxPQUFPO0FBQ3BDLFVBQU0sWUFBWSxNQUFNLFNBQVMsS0FBSyxNQUFNLE1BQU0sT0FBSyxhQUFhLElBQUksQ0FBQyxDQUFDO0FBQzFFLFdBQU8sWUFBWSxNQUFNLElBQUksS0FBSztBQUFBLEVBQ3RDLENBQUM7QUFDTDtBQUVBLE1BQU0sV0FBVztBQUFBLEVBQ2IsTUFBTTtBQUFBLEVBQWEsYUFBYTtBQUFBLEVBQWEsV0FBVztBQUFBLEVBQ3hELFNBQVM7QUFBQSxFQUFXLFdBQVc7QUFBQSxFQUFXLEtBQUs7QUFBQSxFQUMvQyxLQUFLO0FBQUEsRUFBYSxXQUFXO0FBQUEsRUFBYSxhQUFhO0FBQUEsRUFDdkQsTUFBTTtBQUFBLEVBQVcsU0FBUztBQUFBLEVBQVcsV0FBVztBQUFBLEVBQ2hELE9BQU87QUFBQSxFQUFRLE1BQU07QUFBQSxFQUNyQixPQUFPO0FBQUEsRUFBUyxRQUFRO0FBQUEsRUFDeEIsS0FBSztBQUFBLEVBQVcsU0FBUztBQUFBLEVBQ3pCLFdBQVc7QUFBQSxFQUFhLFlBQVk7QUFBQSxFQUNwQyxNQUFNO0FBQUEsRUFBYSxXQUFXO0FBQUEsRUFDOUIsS0FBSztBQUFBLEVBQVksVUFBVTtBQUFBLEVBQzNCLFFBQVE7QUFBQSxFQUFjLFlBQVk7QUFBQSxFQUNsQyxPQUFPO0FBQUEsRUFBYSxXQUFXO0FBQUEsRUFDL0IsUUFBUTtBQUFBLEVBQVUsU0FBUztBQUFBLEVBQzNCLFNBQVM7QUFBQSxFQUFXLFVBQVU7QUFBQSxFQUM5QixTQUFTO0FBQUEsRUFBVyxTQUFTO0FBQ2pDO0FBR08sU0FBUyxzQkFBc0IsTUFBTTtBQUN4QyxTQUFPLDBCQUEwQixRQUFRLEVBQUUsRUFDdEMsWUFBVyxFQUNYLFVBQVUsS0FBSyxFQUFFLFFBQVEsVUFBVSxFQUFFLEVBQ3JDLFFBQVEseUJBQXlCLEVBQUUsRUFDbkMsUUFBUSxpQkFBaUIsR0FBRyxFQUM1QixRQUFRLFFBQVEsR0FBRyxFQUNuQixLQUFJO0FBQ2I7QUFJTyxTQUFTLHFCQUFxQixNQUFNO0FBQ3ZDLFFBQU0sU0FBUyxzQkFBc0IsSUFBSSxFQUNwQyxNQUFNLEdBQUcsRUFDVCxPQUFPLE9BQUssS0FBSyxDQUFDLFVBQVUsSUFBSSxDQUFDLENBQUMsRUFDbEMsSUFBSSxPQUFLLFNBQVMsQ0FBQyxLQUFLLENBQUM7QUFDOUIsU0FBTyxPQUFPLEtBQUssR0FBRztBQUMxQjtBQUVPLFNBQVMsZUFBZSxHQUFHLEdBQUc7QUFDakMsU0FBTyxxQkFBcUIsQ0FBQyxNQUFNLHFCQUFxQixDQUFDO0FBQzdEO0FDMURBLFNBQVMsYUFBYSxLQUFLO0FBQ3ZCLFFBQU0sSUFBSSxXQUFXLEdBQUcsSUFBSSxNQUFNLEVBQUU7QUFDcEMsUUFBTSxJQUFJLFNBQVMsR0FBRyxJQUFJLElBQUksRUFBRTtBQUNoQyxNQUFJLENBQUMsS0FBSyxDQUFDO0FBQ1AsV0FBTztBQUNYLFFBQU0sV0FBVyxJQUFJLGVBQWUsUUFBUSxJQUFJLGFBQWE7QUFDN0QsUUFBTSxTQUFTLFdBQVcsS0FBSyxJQUFJLEdBQUcsV0FBVyxHQUFHLElBQUksZUFBZSxDQUFDLEVBQUUsQ0FBQyxJQUFJO0FBQy9FLFFBQU0sT0FBTyxXQUFXLEtBQUssSUFBSSxHQUFHLFNBQVMsR0FBRyxJQUFJLGFBQWEsQ0FBQyxFQUFFLENBQUMsSUFBSTtBQUN6RSxTQUFPLEVBQUUsUUFBUSxLQUFJO0FBQ3pCO0FBS08sU0FBUyxxQkFBcUIsU0FBUyxRQUFRO0FBQ2xELFFBQU0sVUFBVSxvQkFBSSxJQUFHO0FBQ3ZCLEdBQUMsV0FBVyxDQUFBLEdBQUksUUFBUSxhQUFXO0FBQy9CLFVBQU0sVUFBVSxRQUFRLFVBQVU7QUFDbEMsUUFBSSxDQUFDO0FBQ0Q7QUFDSixVQUFNLE1BQU0scUJBQXFCLE9BQU87QUFDeEMsUUFBSSxDQUFDO0FBQ0Q7QUFDSixRQUFJLElBQUksUUFBUSxJQUFJLEdBQUc7QUFDdkIsUUFBSSxDQUFDLEdBQUc7QUFDSixVQUFJLEVBQUUsT0FBTyxvQkFBSSxJQUFHLEdBQUksYUFBYSxNQUFNLFFBQVEsR0FBRTtBQUNyRCxjQUFRLElBQUksS0FBSyxDQUFDO0FBQUEsSUFDdEI7QUFDQSxNQUFFLE1BQU0sSUFBSSxPQUFPO0FBQ25CLFFBQUksQ0FBQyxFQUFFLGVBQWUsUUFBUSxVQUFVO0FBQ3BDLFFBQUUsY0FBYyxRQUFRLFNBQVM7QUFDckMsVUFBTSxVQUFVLE9BQU8sUUFBUSxJQUFJO0FBQ25DLEtBQUMsUUFBUSxRQUFRLElBQUksUUFBUSxTQUFPO0FBQ2hDLFlBQU0sTUFBTSxhQUFhLEdBQUc7QUFDNUIsVUFBSSxDQUFDO0FBQ0Q7QUFDSixPQUFDLEVBQUUsT0FBTyxPQUFPLE1BQU0sRUFBRSxPQUFPLE9BQU8sSUFBSSxDQUFBLElBQUssS0FBSyxHQUFHO0FBQUEsSUFDNUQsQ0FBQztBQUFBLEVBQ0wsQ0FBQztBQUNELFFBQU0sU0FBUyxvQkFBSSxJQUFHO0FBQ3RCLGFBQVcsQ0FBQyxLQUFLLENBQUMsS0FBSyxTQUFTO0FBQzVCLFVBQU0sV0FBVyxPQUFPLEtBQUssRUFBRSxNQUFNLEVBQUUsS0FBSSxFQUFHLElBQUksYUFBVztBQUN6RCxZQUFNLE9BQU8sRUFBRSxPQUFPLE9BQU87QUFDN0IsVUFBSSxPQUFPLEVBQUUsUUFBUSxHQUFHLE1BQU0sR0FBRyxJQUFJLEVBQUM7QUFDdEMsaUJBQVcsS0FBSyxNQUFNO0FBQ2xCLGNBQU0sS0FBS0csZUFBUyxFQUFFLFFBQVEsRUFBRSxJQUFJO0FBQ3BDLFlBQUksS0FBSyxLQUFLO0FBQ1YsaUJBQU8sRUFBRSxRQUFRLEVBQUUsUUFBUSxNQUFNLEVBQUUsTUFBTSxHQUFFO0FBQUEsTUFDbkQ7QUFDQSxhQUFPLEVBQUUsTUFBTSxTQUFTLFNBQVMsS0FBSyxJQUFJLFFBQVEsS0FBSyxRQUFRLE1BQU0sS0FBSyxNQUFNLEtBQUk7QUFBQSxJQUN4RixDQUFDO0FBQ0QsV0FBTyxJQUFJLEtBQUssRUFBRSxPQUFPLEVBQUUsT0FBTyxhQUFhLEVBQUUsYUFBYSxTQUFRLENBQUU7QUFBQSxFQUM1RTtBQUNBLFNBQU87QUFDWDtBQUtPLFNBQVMsY0FBYyxVQUFVLElBQUksR0FBRztBQUMzQyxNQUFJLENBQUMsWUFBWSxDQUFDLFNBQVM7QUFDdkIsV0FBTztBQUNYLFFBQU0sU0FBUyxTQUFTLE1BQU0sQ0FBQyxDQUFDO0FBQ2hDLFNBQU8sS0FBSyxJQUFJLEdBQUcsR0FBRyxPQUFPLElBQUksT0FBSyxFQUFFLFdBQVcsQ0FBQyxDQUFDO0FBQ3pEO0FBYU8sU0FBUyx1QkFBdUIsVUFBVSxZQUFZLElBQUksR0FBRztBQUNoRSxNQUFJLENBQUMsWUFBWSxDQUFDLFNBQVM7QUFDdkIsV0FBTztBQUNYLFFBQU0sbUJBQW1CLE9BQU8sVUFBVSxLQUFLLEtBQUs7QUFDcEQsUUFBTSxXQUFXLENBQUE7QUFDakIsYUFBVyxLQUFLLFVBQVU7QUFDdEIsVUFBTSxVQUFXLEVBQUUsUUFBUSxFQUFFLEtBQUssU0FBVSxFQUFFLE9BQU8sQ0FBQyxFQUFFLFFBQVEsRUFBRSxRQUFRLE1BQU0sRUFBRSxNQUFNO0FBQ3hGLFVBQU0saUJBQWlCLEtBQUssSUFBSSxHQUFHLEdBQUcsUUFBUSxPQUFPLE9BQUssT0FBTyxFQUFFLElBQUksS0FBSyxlQUFlLEVBQUUsSUFBSSxPQUFLQSxlQUFTLEVBQUUsUUFBUSxFQUFFLElBQUksQ0FBQyxDQUFDO0FBQ2pJLFFBQUksaUJBQWlCO0FBQ2pCLGVBQVMsS0FBSyxjQUFjO0FBQUEsRUFDcEM7QUFDQSxRQUFNLFNBQVMsU0FBUyxNQUFNLENBQUMsQ0FBQztBQUNoQyxTQUFPLE9BQU8sU0FBUyxLQUFLLElBQUksR0FBRyxNQUFNLElBQUk7QUFDakQ7QUFLTyxTQUFTLGNBQWMsVUFBVSxFQUFFLGNBQWMsR0FBRyxhQUFhLEVBQUMsSUFBSyxJQUFJO0FBQzlFLE1BQUksQ0FBQyxZQUFZLFNBQVMsU0FBUyxhQUFhO0FBQzVDLFdBQU8sRUFBRSxhQUFhLE9BQU8sb0JBQW9CLFVBQVUsVUFBVSxHQUFHLGNBQWMsR0FBRyxlQUFlLEVBQUM7QUFBQSxFQUM3RztBQUNBLFFBQU0sZUFBZSxTQUFTLE1BQU0sQ0FBQyxLQUFLLElBQUksWUFBWSxTQUFTLE1BQU0sQ0FBQztBQUMxRSxRQUFNLFVBQVUsS0FBSyxNQUFNLGFBQWEsU0FBUyxDQUFDO0FBQ2xELFFBQU0sWUFBWSxhQUFhLE1BQU0sR0FBRyxPQUFPO0FBQy9DLFFBQU0sYUFBYSxhQUFhLE1BQU0sT0FBTztBQUM3QyxRQUFNLGVBQWUsS0FBSyxJQUFJLEdBQUcsR0FBRyxVQUFVLElBQUksT0FBSyxFQUFFLFdBQVcsQ0FBQyxDQUFDO0FBQ3RFLFFBQU0sZ0JBQWdCLEtBQUssSUFBSSxHQUFHLEdBQUcsV0FBVyxJQUFJLE9BQUssRUFBRSxXQUFXLENBQUMsQ0FBQztBQUN4RSxTQUFPO0FBQUEsSUFDSCxhQUFhLGlCQUFpQjtBQUFBLElBQzlCLG9CQUFvQixhQUFhO0FBQUEsSUFDakM7QUFBQSxJQUNBO0FBQUEsRUFDUjtBQUNBO0FBR08sU0FBUyx5QkFBeUIsYUFBYTtBQUNsRCxRQUFNLFFBQVEsb0JBQUksSUFBRztBQUNyQixhQUFXLE9BQU8sYUFBYTtBQUMzQixVQUFNLFNBQVMsa0JBQWtCLElBQUksSUFBSTtBQUN6QyxRQUFJLE9BQU8sTUFBTSxJQUFJLE1BQU0sS0FBSztBQUNoQyxlQUFXLE9BQU8sSUFBSSxNQUFNO0FBQ3hCLFlBQU0sTUFBTSxvQkFBb0IsR0FBRztBQUNuQyxVQUFJLElBQUksVUFBVSxLQUFLLElBQUksUUFBUTtBQUMvQjtBQUNKLFlBQU0sS0FBSyx1QkFBdUIsSUFBSSxRQUFRLElBQUksSUFBSTtBQUN0RCxVQUFJLEtBQUs7QUFDTCxlQUFPO0FBQUEsSUFDZjtBQUNBLFVBQU0sSUFBSSxRQUFRLElBQUk7QUFBQSxFQUMxQjtBQUNBLFFBQU0sV0FBVyxDQUFDLEdBQUcsTUFBTSxLQUFJLENBQUUsRUFBRSxPQUFPLElBQUksVUFBUSxFQUFFLFNBQVMsTUFBTSxJQUFJLEdBQUcsS0FBSyxFQUFDLEVBQUc7QUFDdkYsU0FBTyxjQUFjLFFBQVEsRUFBRTtBQUNuQztBQUNPLFNBQVMsaUJBQWlCLFlBQVk7QUFDekMsTUFBSSxDQUFDLGNBQWMsV0FBVyxTQUFTO0FBQ25DLFdBQU8sRUFBRSxPQUFPLEdBQUcsSUFBSSxFQUFDO0FBQzVCLFFBQU0sSUFBSSxXQUFXO0FBQ3JCLFFBQU0sT0FBTyxXQUFXLE9BQU8sQ0FBQyxLQUFLLE1BQU0sTUFBTSxFQUFFLEdBQUcsQ0FBQztBQUN2RCxRQUFNLE9BQU8sV0FBVyxPQUFPLENBQUMsS0FBSyxNQUFNLE1BQU0sRUFBRSxHQUFHLENBQUM7QUFDdkQsUUFBTSxRQUFRLFdBQVcsT0FBTyxDQUFDLEtBQUssTUFBTSxNQUFNLEVBQUUsSUFBSSxFQUFFLEdBQUcsQ0FBQztBQUM5RCxRQUFNLFFBQVEsV0FBVyxPQUFPLENBQUMsS0FBSyxNQUFNLE1BQU0sRUFBRSxJQUFJLEVBQUUsR0FBRyxDQUFDO0FBQzlELFFBQU0sY0FBYyxJQUFJLFFBQVEsT0FBTztBQUN2QyxNQUFJLGdCQUFnQjtBQUNoQixXQUFPLEVBQUUsT0FBTyxHQUFHLElBQUksRUFBQztBQUM1QixRQUFNLFNBQVMsSUFBSSxRQUFRLE9BQU8sUUFBUTtBQUMxQyxRQUFNLGFBQWEsT0FBTyxRQUFRLFFBQVE7QUFDMUMsUUFBTSxRQUFRLE9BQU87QUFDckIsUUFBTSxVQUFVLFdBQVcsT0FBTyxDQUFDLEtBQUssTUFBTSxNQUFNLEtBQUssSUFBSSxFQUFFLElBQUksT0FBTyxDQUFDLEdBQUcsQ0FBQztBQUMvRSxRQUFNLGFBQWEsV0FBVyxPQUFPLENBQUMsS0FBSyxNQUFNLE1BQU0sS0FBSyxJQUFJLEVBQUUsS0FBSyxRQUFRLEVBQUUsSUFBSSxZQUFZLENBQUMsR0FBRyxDQUFDO0FBQ3RHLFFBQU0sS0FBSyxVQUFVLElBQUksSUFBSyxhQUFhLFVBQVc7QUFDdEQsU0FBTyxFQUFFLE9BQU8sR0FBRTtBQUN0Qjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7In0=
