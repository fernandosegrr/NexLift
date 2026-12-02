// GENERATED from TypeScript by npm run build:typed; do not edit.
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
  const isCable = equip.includes("polea") || equip.includes("cable") || CABLE_OR_PULLEY_RE.test(exerciseName);
  const isDumbbell = equip.includes("mancuerna") || equip.includes("dumbbell") || LIGHT_DUMBBELL_OR_ISOLATION_RE.test(exerciseName) && !BARBELL_OR_HEAVY_MACHINE_RE.test(exerciseName) && !isCable;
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
export {
  adjustRepRangeForPhase,
  best1RMRecent,
  bestOneRepMaxForTarget,
  canonicalExerciseKey,
  cappedEpley1RM,
  civilDayOfWeek,
  computeHypertrophySuggestion,
  computeWorkoutSuggestion,
  convertLegacyShortcutRir,
  deloadLoad,
  detectPlateau,
  detectPlateauForExercise,
  effectiveWorkoutSet,
  elapsedWeekInBlock,
  evaluateNextSetFromToday,
  evaluateWorkoutSuggestion,
  formRirToStoredRpe,
  getActiveTrainingBlock,
  groupTrainingHistory,
  isSameExercise,
  lastTrainingCivilDays,
  legacyTrainingDayBounds,
  linearRegression,
  normalizeExerciseName,
  parseCanonicalWorkoutEffort,
  parseLegacyShortcutEffort,
  parseRepRange,
  personalRecordEpley1RM,
  pickWorkReference,
  projectLandingReps,
  resolveExerciseLoadStep,
  resolveWeightIncrement,
  rirToStoredRpe,
  roundWorkoutWeight,
  routinePhaseStatusAt,
  selectHistoricalPersonalRecord,
  shiftTrainingCivilDate,
  stepDownLoad,
  stepUpLoad,
  storedRpeToFormRir,
  storedRpeToRir,
  suggestHypertrophyNextSet,
  suggestNextSetFromToday,
  trainingCivilDate,
  trainingCivilDayBounds,
  trainingCivilWeek,
  trainingLoadVolume,
  trainingSessionLoadSummary,
  trainingUtcOffsetMinutes
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidHJhaW5pbmcuanMiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL25vZGVfbW9kdWxlcy9AbmV4bGlmdC9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvZWZmb3J0LmpzIiwiLi4vLi4vLi4vbm9kZV9tb2R1bGVzL0BuZXhsaWZ0L3NoYXJlZC9kaXN0L2RvbWFpbi90cmFpbmluZy9wZXJmb3JtYW5jZS5qcyIsIi4uLy4uLy4uL25vZGVfbW9kdWxlcy9AbmV4bGlmdC9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvcGVyc29uYWxSZWNvcmRzLmpzIiwiLi4vLi4vLi4vbm9kZV9tb2R1bGVzL0BuZXhsaWZ0L3NoYXJlZC9kaXN0L2RvbWFpbi90cmFpbmluZy9zbWFydExvYWRpbmcuanMiLCIuLi8uLi8uLi9ub2RlX21vZHVsZXMvQG5leGxpZnQvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL2h5cGVydHJvcGh5TG9hZGluZy5qcyIsIi4uLy4uLy4uL25vZGVfbW9kdWxlcy9AbmV4bGlmdC9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvY2FsZW5kYXIuanMiLCIuLi8uLi8uLi9ub2RlX21vZHVsZXMvQG5leGxpZnQvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL3ZvbHVtZS5qcyIsIi4uLy4uLy4uL25vZGVfbW9kdWxlcy9AbmV4bGlmdC9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvbWVzb2N5Y2xlcy5qcyIsIi4uLy4uLy4uL25vZGVfbW9kdWxlcy9AbmV4bGlmdC9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvZXhlcmNpc2VJZGVudGl0eS5qcyIsIi4uLy4uLy4uL25vZGVfbW9kdWxlcy9AbmV4bGlmdC9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvcHJvZ3Jlc3MuanMiXSwic291cmNlc0NvbnRlbnQiOlsiZXhwb3J0IGZ1bmN0aW9uIHJpclRvU3RvcmVkUnBlKHJpcikge1xuICAgIHJldHVybiB7IGtpbmQ6ICdzdG9yZWQtcnBlJywgdmFsdWU6IDEwIC0gcmlyLnZhbHVlIH07XG59XG5leHBvcnQgZnVuY3Rpb24gc3RvcmVkUnBlVG9SaXIocnBlKSB7XG4gICAgcmV0dXJuIHsga2luZDogJ2luZmVycmVkLXJpcicsIHZhbHVlOiAxMCAtIHJwZS52YWx1ZSB9O1xufVxuLyoqIE51bGxhYmxlIGZvcm0gYWRhcHRlcnMgcHJlc2VydmUgYWJzZW5jZSBhbmQgdGhlIGV4aXN0aW5nIGFyaXRobWV0aWMgZXhhY3RseS5cbiAqIFRoZXkgZG8gbm90IGNsYW1wIGltcG9ydGVkIGhpc3RvcmljYWwgdmFsdWVzIHRvIHRvZGF5J3MgVUkgYnV0dG9ucy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBmb3JtUmlyVG9TdG9yZWRScGUocmlyKSB7XG4gICAgcmV0dXJuIHJpciA9PSBudWxsID8gbnVsbCA6IHJpclRvU3RvcmVkUnBlKHsga2luZDogJ3VzZXItcmlyJywgdmFsdWU6IHJpciB9KS52YWx1ZTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBzdG9yZWRScGVUb0Zvcm1SaXIocnBlKSB7XG4gICAgcmV0dXJuIHJwZSA9PSBudWxsID8gbnVsbCA6IHN0b3JlZFJwZVRvUmlyKHsga2luZDogJ3N0b3JlZC1ycGUnLCB2YWx1ZTogcnBlIH0pLnZhbHVlO1xufVxuLy8gcGFyc2VGbG9hdCBwZXJmb3JtcyBUb1N0cmluZyB3aXRoIHRoZSBzdHJpbmcgaGludC4gU3RyaW5nKFN5bWJvbCkgaGFzIGFcbi8vIHNwZWNpYWwgZXhlbXB0aW9uIHRoYXQgcGFyc2VGbG9hdCBkb2VzIG5vdDogcHJlc2VydmUgdGhhdCBUeXBlRXJyb3IgdG9vLlxuZnVuY3Rpb24gc2hvcnRjdXRGbG9hdCh2YWx1ZSkge1xuICAgIGlmICh0eXBlb2YgdmFsdWUgPT09ICdzeW1ib2wnKVxuICAgICAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdDYW5ub3QgY29udmVydCBhIFN5bWJvbCB2YWx1ZSB0byBhIHN0cmluZycpO1xuICAgIHJldHVybiBwYXJzZUZsb2F0KFN0cmluZyh2YWx1ZSkpO1xufVxuLyoqIFVuYm91bmRlZCBoaXN0b3JpY2FsIGhlbHBlcjsgTk9UIHRoZSBTaG9ydGN1dCByZXF1ZXN0IHZhbGlkYXRvci4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb252ZXJ0TGVnYWN5U2hvcnRjdXRSaXIocmF3UmlyKSB7XG4gICAgcmV0dXJuIHJhd1JpciAhPSBudWxsICYmIE51bWJlci5pc0Zpbml0ZShzaG9ydGN1dEZsb2F0KHJhd1JpcikpID8gMTAgLSBzaG9ydGN1dEZsb2F0KHJhd1JpcikgOiBudWxsO1xufVxuLyoqIEV4YWN0IGxlZ2FjeSBsb2ctc2V0IHBvbGljeTogcGVybWlzc2l2ZSBwYXJzZUZsb2F0LCByaXIgcHJpb3JpdHksIGdhcCAoNCw2KVxuICogcmVqZWN0ZWQsIG1pc3NpbmcgPT4gUklSMC9SUEUxMC4gTm8gbW9kZXJuIEFQSSBvciBiYWNrdXAgbWF5IHVzZSB0aGlzIHBhcnNlci4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwYXJzZUxlZ2FjeVNob3J0Y3V0RWZmb3J0KGJvZHkpIHtcbiAgICBjb25zdCBpbnZhbGlkID0geyBzdGF0ZTogJ2ludmFsaWQnLCBlcnJvcjogJ1JJUiBpbnbDoWxpZG8gKHVzYSAwLTQsIHJlcHMgZW4gcmVjw6FtYXJhKScgfTtcbiAgICBjb25zdCBoYXNSaXIgPSBib2R5LnJpciAhPSBudWxsICYmIFN0cmluZyhib2R5LnJpcikudHJpbSgpICE9PSAnJztcbiAgICBjb25zdCBoYXNScGUgPSBib2R5LnJwZSAhPSBudWxsICYmIFN0cmluZyhib2R5LnJwZSkudHJpbSgpICE9PSAnJztcbiAgICBpZiAoaGFzUmlyKSB7XG4gICAgICAgIGNvbnN0IHJhd1JpciA9IHNob3J0Y3V0RmxvYXQoYm9keS5yaXIpO1xuICAgICAgICBpZiAoIU51bWJlci5pc0Zpbml0ZShyYXdSaXIpIHx8IHJhd1JpciA8IDAgfHwgcmF3UmlyID4gNClcbiAgICAgICAgICAgIHJldHVybiBpbnZhbGlkO1xuICAgICAgICByZXR1cm4geyBzdGF0ZTogJ2ludGVycHJldGVkJywgY29udGV4dDogJ2xlZ2FjeS1zaG9ydGN1dCcsIGludGVycHJldGF0aW9uOiAnZXhwbGljaXQtcmlyJywgcmF3UmlyLCBzdG9yZWRScGU6IDEwIC0gcmF3UmlyIH07XG4gICAgfVxuICAgIGlmIChoYXNScGUpIHtcbiAgICAgICAgY29uc3QgcGFyc2VkID0gc2hvcnRjdXRGbG9hdChib2R5LnJwZSk7XG4gICAgICAgIGlmICghTnVtYmVyLmlzRmluaXRlKHBhcnNlZCkpXG4gICAgICAgICAgICByZXR1cm4gaW52YWxpZDtcbiAgICAgICAgaWYgKHBhcnNlZCA+PSAwICYmIHBhcnNlZCA8PSA0KVxuICAgICAgICAgICAgcmV0dXJuIHsgc3RhdGU6ICdpbnRlcnByZXRlZCcsIGNvbnRleHQ6ICdsZWdhY3ktc2hvcnRjdXQnLCBpbnRlcnByZXRhdGlvbjogJ2xlZ2FjeS1ycGUtYXMtcmlyJywgcmF3UmlyOiBwYXJzZWQsIHN0b3JlZFJwZTogMTAgLSBwYXJzZWQgfTtcbiAgICAgICAgaWYgKHBhcnNlZCA+PSA2ICYmIHBhcnNlZCA8PSAxMClcbiAgICAgICAgICAgIHJldHVybiB7IHN0YXRlOiAnaW50ZXJwcmV0ZWQnLCBjb250ZXh0OiAnbGVnYWN5LXNob3J0Y3V0JywgaW50ZXJwcmV0YXRpb246ICdzdG9yZWQtcnBlJywgcmF3UmlyOiAxMCAtIHBhcnNlZCwgc3RvcmVkUnBlOiBwYXJzZWQgfTtcbiAgICAgICAgcmV0dXJuIGludmFsaWQ7XG4gICAgfVxuICAgIHJldHVybiB7IHN0YXRlOiAnaW50ZXJwcmV0ZWQnLCBjb250ZXh0OiAnbGVnYWN5LXNob3J0Y3V0JywgaW50ZXJwcmV0YXRpb246ICdtaXNzaW5nLWRlZmF1bHQnLCByYXdSaXI6IDAsIHN0b3JlZFJwZTogMTAgfTtcbn1cbi8qKiB2MSByZXF1ZXN0IHJlcHJlc2VudGF0aW9uLCBOT1QgZnVsbCBTZXRMb2cgdmFsaWRhdGlvbi4gVGhlIGV4aXN0aW5nIHNhbml0aXplclxuICogc3RpbGwgZW5mb3JjZXMgc3RvcmVkIHJhbmdlIDAuLjEwIGFuZCBtYW5kYXRvcnkgZWZmb3J0IGZvciBwb3NpdGl2ZSB3b3JrLlxuICogTm8gc291cmNlIHBhcmFtZXRlcjogc291cmNlPXNob3J0Y3V0IGNhbm5vdCBhY3RpdmF0ZSBsZWdhY3kgaW50ZXJwcmV0YXRpb24uICovXG5leHBvcnQgZnVuY3Rpb24gcGFyc2VDYW5vbmljYWxXb3Jrb3V0RWZmb3J0KHNldCkge1xuICAgIGZvciAoY29uc3QgZmllbGQgb2YgWydycGUnLCAncmlyJ10pIHtcbiAgICAgICAgY29uc3QgdmFsdWUgPSBzZXRbZmllbGRdO1xuICAgICAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCB8fCAoZmllbGQgPT09ICdycGUnICYmIHZhbHVlID09PSBudWxsKSlcbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICBpZiAodHlwZW9mIHZhbHVlICE9PSAnbnVtYmVyJyB8fCAhTnVtYmVyLmlzRmluaXRlKHZhbHVlKSB8fCAhTnVtYmVyLmlzSW50ZWdlcih2YWx1ZSkpXG4gICAgICAgICAgICByZXR1cm4geyBzdGF0ZTogJ2ludmFsaWQnLCBmaWVsZCwgbWVzc2FnZTogYEludmFsaWQgJHtmaWVsZH1gIH07XG4gICAgfVxuICAgIGlmIChzZXQucmlyICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgY29uc3QgcmlyID0gc2V0LnJpcjtcbiAgICAgICAgaWYgKHR5cGVvZiByaXIgIT09ICdudW1iZXInIHx8IHJpciA8IDAgfHwgcmlyID4gNClcbiAgICAgICAgICAgIHJldHVybiB7IHN0YXRlOiAnaW52YWxpZCcsIGZpZWxkOiAncmlyJywgbWVzc2FnZTogJ3JpciBtdXN0IGJlIGFuIGludGVnZXIgZnJvbSAwIHRvIDQnIH07XG4gICAgICAgIGlmIChzZXQucnBlICE9PSB1bmRlZmluZWQgJiYgc2V0LnJwZSAhPT0gMTAgLSByaXIpXG4gICAgICAgICAgICByZXR1cm4geyBzdGF0ZTogJ2ludmFsaWQnLCBmaWVsZDogJ3JwZScsIG1lc3NhZ2U6ICdyaXIgYW5kIHJwZSBjb25mbGljdCcgfTtcbiAgICAgICAgcmV0dXJuIHsgc3RhdGU6ICdpbnRlcnByZXRlZCcsIGNvbnRleHQ6ICdjYW5vbmljYWwtd29ya291dCcsIHN0b3JlZFJwZTogMTAgLSByaXIgfTtcbiAgICB9XG4gICAgLy8gTmFycm93IHVua25vd24gaW5kZXBlbmRlbnRseTsgdGhlIGxvb3AgYWJvdmUgcHJlc2VydmVzIGVycm9yIHByZWNlZGVuY2UuXG4gICAgaWYgKHR5cGVvZiBzZXQucnBlID09PSAnbnVtYmVyJylcbiAgICAgICAgcmV0dXJuIHsgc3RhdGU6ICdpbnRlcnByZXRlZCcsIGNvbnRleHQ6ICdjYW5vbmljYWwtd29ya291dCcsIHN0b3JlZFJwZTogc2V0LnJwZSB9O1xuICAgIHJldHVybiB7IHN0YXRlOiAnbWlzc2luZycsIGNvbnRleHQ6ICdjYW5vbmljYWwtd29ya291dCcsIHN0b3JlZFJwZTogc2V0LnJwZSA9PT0gbnVsbCA/IG51bGwgOiB1bmRlZmluZWQgfTtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWVmZm9ydC5qcy5tYXAiLCIvKipcbiAqIEhpc3RvcmljYWwgaGlzdG9yeS9nb2FsIGVzdGltYXRlLCBpbiBrZy4gVGhpcyBpcyBOT1QgdGhlIHBlcnNpc3RlZCBQUiBwb2xpY3kuXG4gKiBOdW1iZXIgY29lcmNpb24gYW5kIHx8IDAgZGVsaWJlcmF0ZWx5IHByZXNlcnZlIGxlZ2FjeSBKUyBjYWxsZXJzIChpbmNsdWRpbmdcbiAqIG51bGwvdW5kZWZpbmVkKTsgaW5wdXRzIGFyZSB1bmtub3duIGJlY2F1c2UgdGhpcyBib3VuZGFyeSBhbHJlYWR5IGNvZXJjZXMuXG4gKiBPbmUgcmVwIHJldHVybnMgd2VpZ2h0OyA+MzYgcmVwcyBhcmUgY2FwcGVkIGF0IDM2OyBubyByb3VuZGluZy90b2xlcmFuY2UuXG4gKiBGaW5pdGUgbm9ubmVnYXRpdmUgdHJhaW5pbmcgaW5wdXRzIHByb2R1Y2UgZmluaXRlIHJlc3VsdHMgd2l0aGluIEFQSSBsaW1pdHMuXG4gKiBOYU4gYmVjb21lcyAwOyBpbmZpbml0aWVzIGFuZCBOdW1iZXIgY29udmVyc2lvbiBleGNlcHRpb25zIHJlbWFpbiBoaXN0b3JpY2FsLlxuICogQW4gZXN0aW1hdGUgaXMgbm90IGEgbWVhc3VyZWQgbWF4aW11bSBvciBhIHBoeXNpb2xvZ2ljYWwgZ3VhcmFudGVlLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY2FwcGVkRXBsZXkxUk0od2VpZ2h0LCByZXBzKSB7XG4gICAgY29uc3QgdyA9IE51bWJlcih3ZWlnaHQpIHx8IDA7XG4gICAgbGV0IHIgPSBOdW1iZXIocmVwcykgfHwgMDtcbiAgICBpZiAodyA8PSAwIHx8IHIgPD0gMClcbiAgICAgICAgcmV0dXJuIDA7XG4gICAgaWYgKHIgPT09IDEpXG4gICAgICAgIHJldHVybiB3O1xuICAgIGlmIChyID4gMzYpXG4gICAgICAgIHIgPSAzNjtcbiAgICByZXR1cm4gdyAqICgxICsgciAvIDMwKTtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXBlcmZvcm1hbmNlLmpzLm1hcCIsIi8qKiBQZXJzaXN0ZWQgUFIgcG9saWN5LCBub3QgY2FwcGVkIGhpc3RvcnkvU21hcnQgTG9hZGluZyBvciBQREYgcG9saWN5LlxuICogQ2FsbGVyIGhhcyBjb2VyY2VkIHBvc2l0aXZlIHdvcmsuIDE8cmVwczwzNyBleHRyYXBvbGF0ZXM7IGFsbCBvdGhlciByZXBzXG4gKiByZXR1cm4gbG9hZC4gTm8gcm91bmRpbmcgb3IgZXBzaWxvbi4gRGVjaW1hbCBsZWdhY3kgcmVwcyByZW1haW4gY29tcGF0aWJsZS4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwZXJzb25hbFJlY29yZEVwbGV5MVJNKHdlaWdodEtnLCByZXBldGl0aW9ucykge1xuICAgIHJldHVybiAocmVwZXRpdGlvbnMgPiAxICYmIHJlcGV0aXRpb25zIDwgMzcpID8gd2VpZ2h0S2cgKiAoMSArIHJlcGV0aXRpb25zIC8gMzApIDogd2VpZ2h0S2c7XG59XG4vKiogSXRlcmF0ZSBleGFjdGx5IGluIGNhbGxlciBvcmRlciwgbGVmdCBiZWZvcmUgcmlnaHQsIHN0cmljdCA+IHJldGFpbnMgZmlyc3RcbiAqIGJpbmFyeSB0aWUuIFJpZ2h0IG51bGxpc2ggZmllbGRzIGluaGVyaXQgbGVmdDsgemVybyByZW1haW5zIHplcm8uIGNvbXBsZXRlZFxuICogaXMgZGVsaWJlcmF0ZWx5IG5vdCBhIGZpbHRlci4gQ2FsbGVyIGFsb25lIHNlbGVjdHMgYXV0aG9yaXplZCBoaXN0b3J5IGFuZFxuICogcGVyc2lzdHMgdGhlIHJlc3VsdCBpbnNpZGUgaXRzIFNRTCB0cmFuc2FjdGlvbi4gTyhzZXRzKSwgTygxKSBleHRyYSBzdGF0ZS4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZWxlY3RIaXN0b3JpY2FsUGVyc29uYWxSZWNvcmQobG9ncykge1xuICAgIGxldCBiZXN0ID0gbnVsbDtcbiAgICBmb3IgKGNvbnN0IGxvZyBvZiBsb2dzKSB7XG4gICAgICAgIGZvciAoY29uc3QgcyBvZiBsb2cuc2V0cykge1xuICAgICAgICAgICAgY29uc3QgY2FuZGlkYXRlcyA9IFt7IHc6IHMud2VpZ2h0LCByOiBzLnJlcHMgfV07XG4gICAgICAgICAgICBpZiAocy53ZWlnaHRSaWdodCAhPSBudWxsIHx8IHMucmVwc1JpZ2h0ICE9IG51bGwpIHtcbiAgICAgICAgICAgICAgICBjYW5kaWRhdGVzLnB1c2goeyB3OiBzLndlaWdodFJpZ2h0ID8/IHMud2VpZ2h0LCByOiBzLnJlcHNSaWdodCA/PyBzLnJlcHMgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBmb3IgKGNvbnN0IGMgb2YgY2FuZGlkYXRlcykge1xuICAgICAgICAgICAgICAgIGNvbnN0IHcgPSBOdW1iZXIoYy53KSB8fCAwO1xuICAgICAgICAgICAgICAgIGNvbnN0IHIgPSBOdW1iZXIoYy5yKSB8fCAwO1xuICAgICAgICAgICAgICAgIGlmICh3IDw9IDAgfHwgciA8PSAwKVxuICAgICAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgICBjb25zdCBlc3QgPSBwZXJzb25hbFJlY29yZEVwbGV5MVJNKHcsIHIpO1xuICAgICAgICAgICAgICAgIGlmICghYmVzdCB8fCBlc3QgPiBiZXN0LmVzdDFSTSlcbiAgICAgICAgICAgICAgICAgICAgYmVzdCA9IHsgd2VpZ2h0OiB3LCByZXBzOiByLCBlc3QxUk06IGVzdCwgZGF0ZTogbG9nLmRhdGUgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdDtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXBlcnNvbmFsUmVjb3Jkcy5qcy5tYXAiLCJpbXBvcnQgeyBzdG9yZWRScGVUb1JpciB9IGZyb20gJy4vZWZmb3J0LmpzJztcbmZ1bmN0aW9uIGFic3RhaW4obW9kZSwgcmVhc29uKSB7XG4gICAgcmV0dXJuIHsgcmVjb21tZW5kYXRpb246IG51bGwsIGV4cGxhbmF0aW9uOiB7IG1vZGUsIHJ1bGU6ICdhYnN0YWluJywgcmVhc29uIH0gfTtcbn1cbmZ1bmN0aW9uIGFsbEhhdmVLbm93blJpcihzZXRzKSB7XG4gICAgcmV0dXJuICFzZXRzLnNvbWUocyA9PiBzLnJpciA9PSBudWxsIHx8ICFOdW1iZXIuaXNGaW5pdGUocy5yaXIpKTtcbn1cbmZ1bmN0aW9uIHdlaWdodEdyaWQoaW5jcmVtZW50LCBiYXNlKSB7XG4gICAgcmV0dXJuIChNYXRoLmFicyhiYXNlICUgaW5jcmVtZW50KSA8IDAuMDEpID8gaW5jcmVtZW50IDogMC41O1xufVxuLyoqIEVDTUFTY3JpcHQgVG9QcmltaXRpdmUobnVtYmVyKSB0aGVuIFRvTnVtYmVyLCBmb3IgdGhlIG9sZCBzdWJ0cmFjdGlvbiBhbmRcbiAqIE1hdGgubWluIGJvdW5kYXJpZXMuIE51bWJlcihCaWdJbnQpIGlzIHBlcm1pc3NpdmU7IGFyaXRobWV0aWMgd2FzIG5vdC4gTm9cbiAqIG5vcm1hbGl6YXRpb24gb2YgcmF3IHJpciBpcyBwZXJmb3JtZWQgYnkgZWZmZWN0aXZlV29ya291dFNldC4gKi9cbmZ1bmN0aW9uIGxlZ2FjeUFyaXRobWV0aWNOdW1iZXIodmFsdWUpIHtcbiAgICBpZiAoKHR5cGVvZiB2YWx1ZSA9PT0gJ29iamVjdCcgJiYgdmFsdWUgIT09IG51bGwpIHx8IHR5cGVvZiB2YWx1ZSA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICBjb25zdCBleG90aWMgPSBSZWZsZWN0LmdldCh2YWx1ZSwgU3ltYm9sLnRvUHJpbWl0aXZlKTtcbiAgICAgICAgaWYgKGV4b3RpYyAhPSBudWxsKSB7XG4gICAgICAgICAgICBpZiAodHlwZW9mIGV4b3RpYyAhPT0gJ2Z1bmN0aW9uJylcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdDYW5ub3QgY29udmVydCBvYmplY3QgdG8gcHJpbWl0aXZlIHZhbHVlJyk7XG4gICAgICAgICAgICBjb25zdCBwcmltaXRpdmUgPSBSZWZsZWN0LmFwcGx5KGV4b3RpYywgdmFsdWUsIFsnbnVtYmVyJ10pO1xuICAgICAgICAgICAgaWYgKE9iamVjdChwcmltaXRpdmUpID09PSBwcmltaXRpdmUpXG4gICAgICAgICAgICAgICAgdGhyb3cgbmV3IFR5cGVFcnJvcignQ2Fubm90IGNvbnZlcnQgb2JqZWN0IHRvIHByaW1pdGl2ZSB2YWx1ZScpO1xuICAgICAgICAgICAgcmV0dXJuIGxlZ2FjeUFyaXRobWV0aWNOdW1iZXIocHJpbWl0aXZlKTtcbiAgICAgICAgfVxuICAgICAgICBmb3IgKGNvbnN0IGtleSBvZiBbJ3ZhbHVlT2YnLCAndG9TdHJpbmcnXSkge1xuICAgICAgICAgICAgY29uc3QgbWV0aG9kID0gUmVmbGVjdC5nZXQodmFsdWUsIGtleSk7XG4gICAgICAgICAgICBpZiAodHlwZW9mIG1ldGhvZCAhPT0gJ2Z1bmN0aW9uJylcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IHByaW1pdGl2ZSA9IFJlZmxlY3QuYXBwbHkobWV0aG9kLCB2YWx1ZSwgW10pO1xuICAgICAgICAgICAgaWYgKE9iamVjdChwcmltaXRpdmUpICE9PSBwcmltaXRpdmUpXG4gICAgICAgICAgICAgICAgcmV0dXJuIGxlZ2FjeUFyaXRobWV0aWNOdW1iZXIocHJpbWl0aXZlKTtcbiAgICAgICAgfVxuICAgICAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdDYW5ub3QgY29udmVydCBvYmplY3QgdG8gcHJpbWl0aXZlIHZhbHVlJyk7XG4gICAgfVxuICAgIGlmICh0eXBlb2YgdmFsdWUgPT09ICdiaWdpbnQnKVxuICAgICAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdDYW5ub3QgbWl4IEJpZ0ludCBhbmQgb3RoZXIgdHlwZXMsIHVzZSBleHBsaWNpdCBjb252ZXJzaW9ucycpO1xuICAgIHJldHVybiBOdW1iZXIodmFsdWUpO1xufVxuLy8gQWp1c3RhIGVsIHJhbmdvIGRlIHJlcHMgb2JqZXRpdm8gc2Vnw7puIGxhIGZhc2UgZGVsIGJsb3F1ZSBhY3Rpdm8gKHNpIGhheSB1bm8pLlxuLy8gTk8gbW9kaWZpY2EgZWwgcmFuZ28gZ3VhcmRhZG8gZGVsIGVqZXJjaWNpbywgc29sbyBlbCB1c2FkbyBwYXJhIEVTVEEgc3VnZXJlbmNpYTpcbi8vIGludGVuc2lmaWNhY2nDs24gbG8gcmVkdWNlIGEgbGEgbWl0YWQgKG3DoXMgcGVzbywgbWVub3MgcmVwcyksXG4vLyBhY3VtdWxhY2nDs24gc3ViZSBlbCB0ZWNobyA1MCUgKG3DoXMgcmVwcyBhbnRlcyBkZSBzdWJpciBwZXNvKS4gRGVzY2FyZ2EvXG4vLyBwZXJzb25hbGl6YWRvL3NpbiBibG9xdWUgYWN0aXZvOiByYW5nbyBzaW4gY2FtYmlvcy5cbmV4cG9ydCBmdW5jdGlvbiBhZGp1c3RSZXBSYW5nZUZvclBoYXNlKGxvLCBoaSwgcGhhc2UpIHtcbiAgICBpZiAocGhhc2UgPT09ICdpbnRlbnNpZmljYXRpb24nKSB7XG4gICAgICAgIGNvbnN0IG5ld0xvID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChsbyAqIDAuNSkpO1xuICAgICAgICByZXR1cm4geyBsbzogbmV3TG8sIGhpOiBNYXRoLm1heChuZXdMbywgTWF0aC5yb3VuZChoaSAqIDAuNSkpIH07XG4gICAgfVxuICAgIGlmIChwaGFzZSA9PT0gJ2FjY3VtdWxhdGlvbicpIHtcbiAgICAgICAgcmV0dXJuIHsgbG8sIGhpOiBNYXRoLnJvdW5kKGhpICogMS41KSB9O1xuICAgIH1cbiAgICByZXR1cm4geyBsbywgaGkgfTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBwYXJzZVJlcFJhbmdlKHRhcmdldFJlcHMpIHtcbiAgICBjb25zdCBudW1zID0gU3RyaW5nKHRhcmdldFJlcHMgfHwgJycpLm1hdGNoKC9cXGQrL2cpO1xuICAgIGlmICghbnVtcylcbiAgICAgICAgcmV0dXJuIHsgbG86IDgsIGhpOiAxMiB9O1xuICAgIGNvbnN0IGEgPSBwYXJzZUludChudW1zWzBdLCAxMCk7XG4gICAgY29uc3QgYiA9IG51bXNbMV0gPyBwYXJzZUludChudW1zWzFdLCAxMCkgOiBhO1xuICAgIHJldHVybiB7IGxvOiBNYXRoLm1pbihhLCBiKSwgaGk6IE1hdGgubWF4KGEsIGIpIH07XG59XG4vLyBJbmNyZW1lbnRvIGRlIGNhcmdhOiA1a2cgcGllcm5hcywgMi41a2cgcmVzdG8uIFNpIG11c2NsZUdyb3VwIGZhbHRhLCBpbmZpZXJlXG4vLyBwb3Igbm9tYnJlIChtaXNtYSBSRUdFWCBxdWUgc2VydmVyL3NyYy9sb2dpYy5qcykuXG5jb25zdCBMRUdTX05BTUVfUkUgPSAvc2VudGFkaWxsYXxwcmVuc2F8aGFja3xmZW1vcmFsfGN1YWRyW2nDrV1jZXB8YWR1Y3RvcnxhYmR1Y3RvcnxnZW1lbG98cGFudG9ycmlsbGF8emFuY2FkYXxiW3XDul1sZ2FyYXxoaXBcXHMqdGhydXN0fHBlc29cXHMqbXVlcnRvfGRlYWRsaWZ0fFxcYmxlZ1xcYnxleHRlbnNpW2/Ds11uKGVzKT9cXHMrZGVcXHMrY3VbYcOhXS9pO1xuZXhwb3J0IGZ1bmN0aW9uIHJlc29sdmVXZWlnaHRJbmNyZW1lbnQobXVzY2xlR3JvdXAsIGV4ZXJjaXNlTmFtZSA9ICcnKSB7XG4gICAgLy8gJ1BpZXJuYXMnIChjYW7Ds25pY28gRVMpIG8gJ2xlZ3MnIChjYXTDoWxvZ28gY2xpZW50ZSBlbiBpbmdsw6lzKVxuICAgIGlmIChtdXNjbGVHcm91cCA9PT0gJ1BpZXJuYXMnIHx8IG11c2NsZUdyb3VwID09PSAnbGVncycpXG4gICAgICAgIHJldHVybiA1O1xuICAgIGlmICghbXVzY2xlR3JvdXAgJiYgTEVHU19OQU1FX1JFLnRlc3QoZXhlcmNpc2VOYW1lIHx8ICcnKSlcbiAgICAgICAgcmV0dXJuIDU7XG4gICAgcmV0dXJuIDIuNTtcbn1cbi8vIEVuIHVuaWxhdGVyYWwgdXNhIGVsIGxhZG8gZMOpYmlsIChlbCBxdWUgbGltaXRhIGxhIHByb2dyZXNpw7NuKS5cbmV4cG9ydCBmdW5jdGlvbiBlZmZlY3RpdmVXb3Jrb3V0U2V0KHNldCkge1xuICAgIGNvbnN0IHcgPSBOdW1iZXIoc2V0LndlaWdodCkgfHwgMDtcbiAgICBjb25zdCByID0gTnVtYmVyKHNldC5yZXBzKSB8fCAwO1xuICAgIGNvbnN0IGhhc1JpZ2h0ID0gc2V0LndlaWdodFJpZ2h0ICE9IG51bGwgfHwgc2V0LnJlcHNSaWdodCAhPSBudWxsO1xuICAgIGNvbnN0IHdSID0gc2V0LndlaWdodFJpZ2h0ICE9IG51bGwgPyBOdW1iZXIoc2V0LndlaWdodFJpZ2h0KSA6IHc7XG4gICAgY29uc3QgclIgPSBzZXQucmVwc1JpZ2h0ICE9IG51bGwgPyBOdW1iZXIoc2V0LnJlcHNSaWdodCkgOiByO1xuICAgIGNvbnN0IHJpciA9IHNldC5ycGUgIT0gbnVsbCA/IHN0b3JlZFJwZVRvUmlyKHsga2luZDogJ3N0b3JlZC1ycGUnLCB2YWx1ZTogbGVnYWN5QXJpdGhtZXRpY051bWJlcihzZXQucnBlKSB9KS52YWx1ZSA6IChzZXQucmlyICE9IG51bGwgPyBzZXQucmlyIDogbnVsbCk7XG4gICAgcmV0dXJuIHtcbiAgICAgICAgd2VpZ2h0OiBoYXNSaWdodCA/IE1hdGgubWluKHcsIHdSKSA6IHcsXG4gICAgICAgIHJlcHM6IGhhc1JpZ2h0ID8gTWF0aC5taW4ociwgclIpIDogcixcbiAgICAgICAgcmlyXG4gICAgfTtcbn1cbmV4cG9ydCBmdW5jdGlvbiByb3VuZFdvcmtvdXRXZWlnaHQodywgaW5jcmVtZW50LCBiYXNlKSB7XG4gICAgY29uc3QgZ3JpZCA9IChNYXRoLmFicyhiYXNlICUgaW5jcmVtZW50KSA8IDAuMDEpID8gaW5jcmVtZW50IDogMC41O1xuICAgIHJldHVybiBNYXRoLnJvdW5kKHcgLyBncmlkKSAqIGdyaWQ7XG59XG4vKipcbiAqIFNlcmllIGRlIFRSQUJBSk8gZGUgbGEgw7psdGltYSBzZXNpw7NuIChubyBzaW5nbGUgZGUgdG9wZSBuaSBkcm9wIHNldCkuXG4gKiBJbmNsdXllIHByb3RlY2Npw7NuIGNvbnRyYSBTaW5nbGVzL0RvdWJsZXMgKHJlcHMgPCAzKSBjdWFuZG8gbG8gPiAzLlxuICogTGEgcG9sw610aWNhIGhpc3TDs3JpY2EgY29tcGxldGEgZXN0w6EgZW4gZG9jcy9UUkFJTklORy1TTUFSVC1MT0FESU5HLm1kLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcGlja1dvcmtSZWZlcmVuY2Uod29ya2luZywgbG8pIHtcbiAgICBpZiAoIXdvcmtpbmcgfHwgd29ya2luZy5sZW5ndGggPT09IDApXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIC8vIFByb3RlY2Npw7NuIGNvbnRyYSBTaW5nbGVzL0RvdWJsZXMgKEVnbyBMaWZ0aW5nKTogaWdub3JhIHNlcmllcyBkZSAxIG8gMiByZXBzXG4gICAgLy8gYSBtZW5vcyBxdWUgZWwgcmFuZ28gb2JqZXRpdm8gZGUgbGEgcnV0aW5hIHNlYSBleHBsw61jaXRhbWVudGUgZGUgZnVlcnphIG3DoXhpbWEgKGxvIDw9IDMpLlxuICAgIGNvbnN0IG5vbkVnbyA9IGxvID4gMyA/IHdvcmtpbmcuZmlsdGVyKHMgPT4gcy5yZXBzID49IDMpIDogd29ya2luZztcbiAgICBjb25zdCBiYXNlV29ya2luZyA9IG5vbkVnby5sZW5ndGggPiAwID8gbm9uRWdvIDogd29ya2luZztcbiAgICBjb25zdCBtYXhXID0gTWF0aC5tYXgoLi4uYmFzZVdvcmtpbmcubWFwKHMgPT4gcy53ZWlnaHQpKTtcbiAgICBjb25zdCBtYWluID0gYmFzZVdvcmtpbmcuZmlsdGVyKHMgPT4gcy53ZWlnaHQgPj0gbWF4VyAqIDAuNzUpO1xuICAgIGNvbnN0IHBvb2wgPSBtYWluLmxlbmd0aCA+IDAgPyBtYWluIDogYmFzZVdvcmtpbmc7XG4gICAgLy8gU2kgZXhpc3RlIHVuIFRvcCBTZXQgcGVzYWRvIGRlIGFsdGEgaW50ZW5zaWRhZCAoUklSIDw9IDEgLyBSUEUgPj0gOSkgYWwgcGVzbyBtw6F4aW1vXG4gICAgLy8gZGVsIHBvb2wgdsOhbGlkbywgYW5jbGFyIGVuIGVzZSBwZXNvIHBhcmEgcXVlIHVuIEJhY2stb2ZmIHNldCBubyBsbyBlY2xpcHNlLlxuICAgIGNvbnN0IHRvcFdlaWdodCA9IE1hdGgubWF4KC4uLnBvb2wubWFwKHMgPT4gcy53ZWlnaHQpKTtcbiAgICBjb25zdCBhdFRvcFdlaWdodCA9IHBvb2wuZmlsdGVyKHMgPT4gTWF0aC5hYnMocy53ZWlnaHQgLSB0b3BXZWlnaHQpIDwgMC4wMSk7XG4gICAgY29uc3QgaGFzSGVhdnlUb3BTZXQgPSBhdFRvcFdlaWdodC5zb21lKHMgPT4gcy5yaXIgIT0gbnVsbCAmJiBOdW1iZXIocy5yaXIpIDw9IDEpO1xuICAgIGxldCByZWZXZWlnaHQ7XG4gICAgaWYgKGhhc0hlYXZ5VG9wU2V0KSB7XG4gICAgICAgIHJlZldlaWdodCA9IHRvcFdlaWdodDtcbiAgICB9XG4gICAgZWxzZSB7XG4gICAgICAgIGxldCBjYW5kaWRhdGVzID0gcG9vbC5maWx0ZXIocyA9PiBzLnJlcHMgPj0gbG8pO1xuICAgICAgICBpZiAoY2FuZGlkYXRlcy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICAgIGNvbnN0IG1heFJlcHMgPSBNYXRoLm1heCguLi5wb29sLm1hcChzID0+IHMucmVwcykpO1xuICAgICAgICAgICAgY2FuZGlkYXRlcyA9IHBvb2wuZmlsdGVyKHMgPT4gcy5yZXBzID09PSBtYXhSZXBzKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoY2FuZGlkYXRlcy5sZW5ndGggPT09IDApXG4gICAgICAgICAgICBjYW5kaWRhdGVzID0gcG9vbDtcbiAgICAgICAgcmVmV2VpZ2h0ID0gTWF0aC5tYXgoLi4uY2FuZGlkYXRlcy5tYXAocyA9PiBzLndlaWdodCkpO1xuICAgIH1cbiAgICBjb25zdCBzYW1lV2VpZ2h0ID0gcG9vbC5maWx0ZXIocyA9PiBNYXRoLmFicyhzLndlaWdodCAtIHJlZldlaWdodCkgPCAwLjAxKTtcbiAgICBjb25zdCByZWZSZXBzID0gTWF0aC5tYXgoLi4uc2FtZVdlaWdodC5tYXAocyA9PiBzLnJlcHMpKTtcbiAgICBjb25zdCBrbm93blJpciA9IHNhbWVXZWlnaHQubWFwKHMgPT4gcy5yaXIpLmZpbHRlcih2ID0+IHYgIT0gbnVsbCk7XG4gICAgY29uc3QgcmlyID0ga25vd25SaXIubGVuZ3RoID8gTWF0aC5taW4oLi4ua25vd25SaXIubWFwKGxlZ2FjeUFyaXRobWV0aWNOdW1iZXIpKSA6IG51bGw7XG4gICAgY29uc3QgbWluUmVwcyA9IE1hdGgubWluKC4uLnNhbWVXZWlnaHQubWFwKHMgPT4gcy5yZXBzKSk7XG4gICAgcmV0dXJuIHsgd2VpZ2h0OiByZWZXZWlnaHQsIHJlcHM6IHJlZlJlcHMsIG1pblJlcHMsIHJpciwgc2V0c0F0V2VpZ2h0OiBzYW1lV2VpZ2h0IH07XG59XG4vKipcbiAqIFN1Z2VyZW5jaWEgcG9yIFRvcCBTZXQgKyBCYWNrLW9mZiAvIERvYmxlIFByb2dyZXNpw7NuLiBgc2Vzc2lvbnNgIG9yZGVuYWRvIERFU0MgcG9yIGZlY2hhLlxuICogLSBEZXNibG9xdWVhIGluY3JlbWVudG8gZGUgcGVzbyBzaSBlbCBUb3AgU2V0IGFsY2FuesOzID49IGhpIHJlcHMgY29uIFJJUiA8PSAxIChSUEUgOS0xMCksXG4gKiAgIG8gc2kgdG9kYXMgbGFzIHNlcmllcyBhbCBwZXNvIGRlIHRyYWJham8gYWxjYW56YXJvbiA+PSBoaS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlV29ya291dFN1Z2dlc3Rpb24oc2Vzc2lvbnMsIHRhcmdldFJlcHMsIGluY3JlbWVudCwgcGhhc2UgPSBudWxsKSB7XG4gICAgaWYgKCFzZXNzaW9ucyB8fCBzZXNzaW9ucy5sZW5ndGggPT09IDApXG4gICAgICAgIHJldHVybiBhYnN0YWluKCdpbnRlcicsICdlbXB0eS1oaXN0b3J5Jyk7XG4gICAgY29uc3QgcmVzb2x2ZWRQaGFzZSA9IChwaGFzZSAmJiB0eXBlb2YgcGhhc2UgPT09ICdvYmplY3QnKSA/IChwaGFzZS5waGFzZSA/PyBudWxsKSA6IChwaGFzZSA/PyBudWxsKTtcbiAgICBjb25zdCBwYXJzZWRSYW5nZSA9IHBhcnNlUmVwUmFuZ2UodGFyZ2V0UmVwcyk7XG4gICAgY29uc3QgeyBsbywgaGkgfSA9IGFkanVzdFJlcFJhbmdlRm9yUGhhc2UocGFyc2VkUmFuZ2UubG8sIHBhcnNlZFJhbmdlLmhpLCByZXNvbHZlZFBoYXNlKTtcbiAgICBjb25zdCB3b3JraW5nID0gKHNlc3Npb25zWzBdLnNldHMgfHwgW10pXG4gICAgICAgIC5tYXAoZWZmZWN0aXZlV29ya291dFNldClcbiAgICAgICAgLmZpbHRlcihzID0+IHMud2VpZ2h0ID4gMCAmJiBzLnJlcHMgPiAwKTtcbiAgICBpZiAod29ya2luZy5sZW5ndGggPT09IDApXG4gICAgICAgIHJldHVybiBhYnN0YWluKCdpbnRlcicsICduby1wb3NpdGl2ZS13b3JrJyk7XG4gICAgY29uc3QgcmVmID0gcGlja1dvcmtSZWZlcmVuY2Uod29ya2luZywgbG8pO1xuICAgIGlmICghcmVmKVxuICAgICAgICByZXR1cm4gYWJzdGFpbignaW50ZXInLCAnbm8tcmVmZXJlbmNlJyk7XG4gICAgY29uc3QgeyB3ZWlnaHQ6IHJlZldlaWdodCwgcmVwczogcmVmUmVwcywgbWluUmVwcywgcmlyLCBzZXRzQXRXZWlnaHQgfSA9IHJlZjtcbiAgICBjb25zdCBhbGxIaXRUb3AgPSBzZXRzQXRXZWlnaHQuZXZlcnkocyA9PiBzLnJlcHMgPj0gaGkpO1xuICAgIGNvbnN0IHRvcFNldFBhc3NlZCA9IHNldHNBdFdlaWdodC5maW5kKHMgPT4gcy5yZXBzID49IGhpICYmIHMucmlyICE9IG51bGwgJiYgTnVtYmVyKHMucmlyKSA8PSAxKTtcbiAgICBsZXQgd2VpZ2h0LCByZXBzLCByYXRpb25hbGU7XG4gICAgbGV0IHJ1bGU7XG4gICAgaWYgKHRvcFNldFBhc3NlZCB8fCBhbGxIaXRUb3ApIHtcbiAgICAgICAgcnVsZSA9IHRvcFNldFBhc3NlZCAmJiAhYWxsSGl0VG9wID8gJ3RvcC1zZXQtcGFzc2VkJyA6ICdhbGwtaGl0LXRvcCc7XG4gICAgICAgIHdlaWdodCA9IHJvdW5kV29ya291dFdlaWdodChyZWZXZWlnaHQgKyBpbmNyZW1lbnQsIGluY3JlbWVudCwgcmVmV2VpZ2h0KTtcbiAgICAgICAgcmVwcyA9IGxvO1xuICAgICAgICBpZiAodG9wU2V0UGFzc2VkICYmICFhbGxIaXRUb3ApIHtcbiAgICAgICAgICAgIHJhdGlvbmFsZSA9IGBUb3AgU2V0IHN1cGVyYWRvICgke3JlZldlaWdodH1rZyDDlyAke3RvcFNldFBhc3NlZC5yZXBzfSBhIFJJUiAke3RvcFNldFBhc3NlZC5yaXJ9KTogc3ViZSBhICR7d2VpZ2h0fWtnIHkgcmVpbmljaWEgZW4gJHtsb30uYDtcbiAgICAgICAgfVxuICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgIHJhdGlvbmFsZSA9IHNldHNBdFdlaWdodC5sZW5ndGggPiAxXG4gICAgICAgICAgICAgICAgPyBgVG9kYXMgbGFzIHNlcmllcyBhICR7cmVmV2VpZ2h0fWtnIGxsZWdhcm9uIGEg4omlJHtoaX0gcmVwczogc3ViZSBhICR7d2VpZ2h0fWtnIHkgcmVpbmljaWEgZW4gJHtsb30uYFxuICAgICAgICAgICAgICAgIDogYEFsY2FuemFzdGUgJHtyZWZSZXBzfSByZXBzIGNvbiAke3JlZldlaWdodH1rZyAodG9wZSBkZWwgcmFuZ28pOiBzdWJlIGEgJHt3ZWlnaHR9a2cgeSByZWluaWNpYSBlbiAke2xvfS5gO1xuICAgICAgICB9XG4gICAgfVxuICAgIGVsc2UgaWYgKHJlZlJlcHMgPj0gaGkpIHtcbiAgICAgICAgcnVsZSA9ICdlcXVhbGl6ZS1yZXBzJztcbiAgICAgICAgd2VpZ2h0ID0gcmVmV2VpZ2h0O1xuICAgICAgICByZXBzID0gTWF0aC5taW4oaGksIG1pblJlcHMgKyAxKTtcbiAgICAgICAgcmF0aW9uYWxlID0gYExhIG1lam9yIHNlcmllIGZ1ZSAke3JlZldlaWdodH1rZyDDlyAke3JlZlJlcHN9LCBwZXJvIG5vIHRvZGFzIGxsZWdhcm9uIGEgJHtoaX06IG1hbnTDqW4gJHt3ZWlnaHR9a2cgeSBhcHVudGEgYSAke3JlcHN9IGVuIHRvZGFzLmA7XG4gICAgfVxuICAgIGVsc2Uge1xuICAgICAgICBydWxlID0gcmVmUmVwcyA8IGxvID8gJ2JlbG93LXJhbmdlLWhvbGQnIDogJ3Byb2dyZXNzLXJlcHMnO1xuICAgICAgICBjb25zdCBidW1wID0gKHJpciAhPSBudWxsICYmIHJpciA+PSAzKSA/IDIgOiAxO1xuICAgICAgICB3ZWlnaHQgPSByZWZXZWlnaHQ7XG4gICAgICAgIHJlcHMgPSBNYXRoLm1pbihoaSwgcmVmUmVwcyArIGJ1bXApO1xuICAgICAgICBpZiAocmVmUmVwcyA8IGxvKSB7XG4gICAgICAgICAgICByYXRpb25hbGUgPSByaXIgIT0gbnVsbFxuICAgICAgICAgICAgICAgID8gYFRyYWJham8gZGUgcmVmZXJlbmNpYSAke3JlZldlaWdodH1rZyDDlyAke3JlZlJlcHN9IChSSVIgJHtyaXJ9KSwgcG9yIGRlYmFqbyBkZWwgcmFuZ28gJHtsb33igJMke2hpfTogbWFudMOpbiBlbCBwZXNvIHkgYXB1bnRhIGEgJHtyZXBzfSByZXBzLmBcbiAgICAgICAgICAgICAgICA6IGBUcmFiYWpvIGRlIHJlZmVyZW5jaWEgJHtyZWZXZWlnaHR9a2cgw5cgJHtyZWZSZXBzfSwgcG9yIGRlYmFqbyBkZWwgcmFuZ28gJHtsb33igJMke2hpfTogbWFudMOpbiBlbCBwZXNvIHkgYXB1bnRhIGEgJHtyZXBzfSByZXBzLmA7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSB7XG4gICAgICAgICAgICByYXRpb25hbGUgPSByaXIgIT0gbnVsbFxuICAgICAgICAgICAgICAgID8gYEhpY2lzdGUgJHtyZWZXZWlnaHR9a2cgw5cgJHtyZWZSZXBzfSAoUklSICR7cmlyfSk6IG1hbnTDqW4gZWwgcGVzbyB5IGFwdW50YSBhICR7cmVwc30gcmVwcy5gXG4gICAgICAgICAgICAgICAgOiBgSGljaXN0ZSAke3JlZldlaWdodH1rZyDDlyAke3JlZlJlcHN9OiBtYW50w6luIGVsIHBlc28geSBhcHVudGEgYSAke3JlcHN9IHJlcHMuYDtcbiAgICAgICAgfVxuICAgIH1cbiAgICBpZiAod2VpZ2h0IDw9IDAgfHwgcmVwcyA8PSAwKVxuICAgICAgICByZXR1cm4gYWJzdGFpbignaW50ZXInLCAnbm9ucG9zaXRpdmUtcmVzdWx0Jyk7XG4gICAgcmV0dXJuIHsgcmVjb21tZW5kYXRpb246IHsgd2VpZ2h0LCByZXBzLCByYXRpb25hbGUsIGJhc2VkT246IHNlc3Npb25zLmxlbmd0aCwgcGhhc2U6IHJlc29sdmVkUGhhc2UgfSxcbiAgICAgICAgZXhwbGFuYXRpb246IHsgbW9kZTogJ2ludGVyJywgcnVsZSwgcmFuZ2U6IHsgbG8sIGhpIH0sIGhpc3RvcnlDb3VudDogc2Vzc2lvbnMubGVuZ3RoLFxuICAgICAgICAgICAgdXNlZFNlc3Npb25JbmRleDogMCwgcG9zaXRpdmVTZXRDb3VudDogd29ya2luZy5sZW5ndGgsXG4gICAgICAgICAgICByZWZlcmVuY2U6IHsgd2VpZ2h0OiByZWZXZWlnaHQsIHJlcHM6IHJlZlJlcHMsIG1pblJlcHMsIHJpciwgc2V0c0F0V2VpZ2h0OiBzZXRzQXRXZWlnaHQubGVuZ3RoIH0sXG4gICAgICAgICAgICBpbmNyZW1lbnQsIHJhd1dlaWdodDogdG9wU2V0UGFzc2VkIHx8IGFsbEhpdFRvcCA/IHJlZldlaWdodCArIGluY3JlbWVudCA6IHJlZldlaWdodCxcbiAgICAgICAgICAgIHJvdW5kaW5nR3JpZDogdG9wU2V0UGFzc2VkIHx8IGFsbEhpdFRvcCA/IHdlaWdodEdyaWQoaW5jcmVtZW50LCByZWZXZWlnaHQpIDogbnVsbCxcbiAgICAgICAgICAgIHdlaWdodERlbHRhOiB3ZWlnaHQgLSByZWZXZWlnaHQsIHJlc3VsdFdlaWdodDogd2VpZ2h0LFxuICAgICAgICAgICAgbGltaXRhdGlvbnM6IFsnZmlyc3Qtc2Vzc2lvbi1vbmx5JywgJ2NhbGxlci1vcmRlcicsICdjb21wbGV0ZWQtbm90LWZpbHRlcmVkJ10gfSB9O1xufVxuLyoqXG4gKiBBdXRvcnJlZ3VsYWNpw7NuIElOVFJBLXNlc2nDs246IHN1Z2llcmUgbGEgc2lndWllbnRlIHNlcmllIG1pcmFuZG8gVE9EQVMgbGFzXG4gKiBzZXJpZXMgY29tcGxldGFkYXMgSE9ZIGRlbCBtaXNtbyBlamVyY2ljaW8uIFJlcXVpZXJlIFJJUiBlbiBjYWRhIHVuYS5cbiAqIEEgZGlmZXJlbmNpYSBkZSBjb21wdXRlV29ya291dFN1Z2dlc3Rpb24gKGVudHJlIHNlc2lvbmVzKSwgU8ONIHB1ZWRlIGJhamFyIHBlc28uXG4gKlxuICogU2kgbGEgU2VyaWUgMSAoVG9wIFNldCkgc2UgcmVnaXN0cmEgYWwgZmFsbG8gYWJzb2x1dG8gKFJJUiA9PT0gMCAvIFJQRSA9PT0gMTApLFxuICogY2FsY3VsYSBhdXRvbcOhdGljYW1lbnRlIHVuIEJhY2stb2ZmIFNldCAoLTEyLjUlIGRlIHBlc28pIGFwdW50YW5kbyBhbCB0ZWNob1xuICogZGVsIHJhbmdvICgrMSBvICsyIHJlcHMgcmVzcGVjdG8gYWwgVG9wIFNldCkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZU5leHRTZXRGcm9tVG9kYXkoY29tcGxldGVkVG9kYXksIG9wdHNPclRhcmdldFJlcHMgPSB7fSwgbGVnYWN5SW5jcmVtZW50ID0gMi41LCBsZWdhY3lQaGFzZSA9IG51bGwpIHtcbiAgICBpZiAoIWNvbXBsZXRlZFRvZGF5IHx8IGNvbXBsZXRlZFRvZGF5Lmxlbmd0aCA9PT0gMClcbiAgICAgICAgcmV0dXJuIGFic3RhaW4oJ2ludHJhJywgJ2VtcHR5LXRvZGF5Jyk7XG4gICAgbGV0IGxvID0gOCwgaGkgPSAxMiwgaW5jcmVtZW50ID0gMi41O1xuICAgIGxldCBwaGFzZSA9IG51bGw7XG4gICAgaWYgKHR5cGVvZiBvcHRzT3JUYXJnZXRSZXBzID09PSAnc3RyaW5nJykge1xuICAgICAgICBjb25zdCBwYXJzZWQgPSBwYXJzZVJlcFJhbmdlKG9wdHNPclRhcmdldFJlcHMpO1xuICAgICAgICBsbyA9IHBhcnNlZC5sbztcbiAgICAgICAgaGkgPSBwYXJzZWQuaGk7XG4gICAgICAgIGluY3JlbWVudCA9IHR5cGVvZiBsZWdhY3lJbmNyZW1lbnQgPT09ICdudW1iZXInID8gbGVnYWN5SW5jcmVtZW50IDogMi41O1xuICAgICAgICBwaGFzZSA9IChsZWdhY3lQaGFzZSAmJiB0eXBlb2YgbGVnYWN5UGhhc2UgPT09ICdvYmplY3QnKSA/IChsZWdhY3lQaGFzZS5waGFzZSA/PyBudWxsKSA6IChsZWdhY3lQaGFzZSA/PyBudWxsKTtcbiAgICB9XG4gICAgZWxzZSBpZiAob3B0c09yVGFyZ2V0UmVwcyAmJiB0eXBlb2Ygb3B0c09yVGFyZ2V0UmVwcyA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgbG8gPSBvcHRzT3JUYXJnZXRSZXBzLmxvID8/IDg7XG4gICAgICAgIGhpID0gb3B0c09yVGFyZ2V0UmVwcy5oaSA/PyAxMjtcbiAgICAgICAgaW5jcmVtZW50ID0gb3B0c09yVGFyZ2V0UmVwcy5pbmNyZW1lbnQgPz8gMi41O1xuICAgICAgICBwaGFzZSA9IG9wdHNPclRhcmdldFJlcHMucGhhc2UgPz8gbnVsbDtcbiAgICB9XG4gICAgY29uc3Qgc2V0cyA9IGNvbXBsZXRlZFRvZGF5XG4gICAgICAgIC5tYXAocyA9PiAoe1xuICAgICAgICB3ZWlnaHQ6IE51bWJlcihzLndlaWdodCkgfHwgMCxcbiAgICAgICAgcmVwczogTnVtYmVyKHMucmVwcykgfHwgMCxcbiAgICAgICAgcmlyOiBzLnJpciAhPSBudWxsICYmIHMucmlyICE9PSAnJyA/IE51bWJlcihzLnJpcikgOiBudWxsXG4gICAgfSkpXG4gICAgICAgIC5maWx0ZXIocyA9PiBzLndlaWdodCA+IDAgJiYgcy5yZXBzID4gMCk7XG4gICAgaWYgKCFzZXRzLmxlbmd0aClcbiAgICAgICAgcmV0dXJuIGFic3RhaW4oJ2ludHJhJywgJ25vLXBvc2l0aXZlLXdvcmsnKTtcbiAgICAvLyBSSVIgb2JsaWdhdG9yaW8gZW4gVE9EQVMgbGFzIHNlcmllcyBkZSBob3kgdXNhZGFzIHBhcmEgZWwgY8OhbGN1bG9cbiAgICBpZiAoIWFsbEhhdmVLbm93blJpcihzZXRzKSlcbiAgICAgICAgcmV0dXJuIGFic3RhaW4oJ2ludHJhJywgJ21pc3NpbmctZmluaXRlLXJpcicpO1xuICAgIGNvbnN0IGtub3duU2V0cyA9IHNldHM7XG4gICAgY29uc3QgcmFuZ2UgPSBhZGp1c3RSZXBSYW5nZUZvclBoYXNlKGxvLCBoaSwgcGhhc2UpO1xuICAgIGNvbnN0IGFkakxvID0gcmFuZ2UubG87XG4gICAgY29uc3QgYWRqSGkgPSByYW5nZS5oaTtcbiAgICBjb25zdCBsYXN0ID0ga25vd25TZXRzW2tub3duU2V0cy5sZW5ndGggLSAxXTtcbiAgICBjb25zdCBmaXJzdCA9IGtub3duU2V0c1swXTtcbiAgICBjb25zdCBtaW5SaXIgPSBNYXRoLm1pbiguLi5rbm93blNldHMubWFwKHMgPT4gcy5yaXIpKTtcbiAgICBjb25zdCBhdmdSaXIgPSBrbm93blNldHMucmVkdWNlKChhLCBzKSA9PiBhICsgcy5yaXIsIDApIC8gc2V0cy5sZW5ndGg7XG4gICAgY29uc3QgcmlyRHJvcCA9IGZpcnN0LnJpciAtIGxhc3QucmlyO1xuICAgIGNvbnN0IHJlcERyb3AgPSBmaXJzdC5yZXBzIC0gbGFzdC5yZXBzO1xuICAgIGxldCB3ZWlnaHQgPSBsYXN0LndlaWdodDtcbiAgICBsZXQgcmVwcyA9IGxhc3QucmVwcztcbiAgICBsZXQgcmF0aW9uYWxlO1xuICAgIGxldCBydWxlO1xuICAgIGxldCByYXdXZWlnaHQgPSBsYXN0LndlaWdodDtcbiAgICBsZXQgcm91bmRpbmdHcmlkID0gbnVsbDtcbiAgICBpZiAoc2V0cy5sZW5ndGggPT09IDEgJiYgZmlyc3QucmlyIDw9IDApIHtcbiAgICAgICAgcnVsZSA9ICdmaXJzdC1mYWlsdXJlLWJhY2tvZmYnO1xuICAgICAgICAvLyBTZXJpZSAxIChUb3AgU2V0KSBhbCBmYWxsbyBhYnNvbHV0byAoUklSIDAgLyBSUEUgMTApIOKGkiBCYWNrLW9mZiBTZXQgKC0xMi41JSwgZW50cmUgMTAtMTUlKVxuICAgICAgICBjb25zdCByYXdCYWNrb2ZmID0gZmlyc3Qud2VpZ2h0ICogMC44NzU7XG4gICAgICAgIHJhd1dlaWdodCA9IHJhd0JhY2tvZmY7XG4gICAgICAgIHJvdW5kaW5nR3JpZCA9IHdlaWdodEdyaWQoaW5jcmVtZW50LCBmaXJzdC53ZWlnaHQpO1xuICAgICAgICBjb25zdCByb3VuZGVkQmFja29mZiA9IHJvdW5kV29ya291dFdlaWdodChyYXdCYWNrb2ZmLCBpbmNyZW1lbnQsIGZpcnN0LndlaWdodCk7XG4gICAgICAgIHdlaWdodCA9IHJvdW5kZWRCYWNrb2ZmIDwgZmlyc3Qud2VpZ2h0XG4gICAgICAgICAgICA/IE1hdGgubWF4KGluY3JlbWVudCA+IDAgPyBpbmNyZW1lbnQgOiAwLjUsIHJvdW5kZWRCYWNrb2ZmKVxuICAgICAgICAgICAgOiByb3VuZFdvcmtvdXRXZWlnaHQoTWF0aC5tYXgoMC41LCBmaXJzdC53ZWlnaHQgLSBNYXRoLm1heChpbmNyZW1lbnQsIDAuNSkpLCBpbmNyZW1lbnQsIGZpcnN0LndlaWdodCk7XG4gICAgICAgIHJlcHMgPSBmaXJzdC5yZXBzIDwgYWRqSGlcbiAgICAgICAgICAgID8gTWF0aC5taW4oYWRqSGksIE1hdGgubWF4KGFkakxvLCBmaXJzdC5yZXBzICsgMikpXG4gICAgICAgICAgICA6IGZpcnN0LnJlcHMgKyAxO1xuICAgICAgICByYXRpb25hbGUgPSBgVG9wIFNldCBhbCBmYWxsbyAoUklSIDApIOKGkiBCYWNrLW9mZiBTZXQgKC0xMi41JSk6ICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9IHJlcHMuYDtcbiAgICB9XG4gICAgZWxzZSBpZiAobGFzdC5yaXIgPD0gMCB8fCBsYXN0LnJlcHMgPCBhZGpMbykge1xuICAgICAgICBydWxlID0gbGFzdC5yaXIgPD0gMCA/ICdsYXN0LWZhaWx1cmUtc3RlcCcgOiAnYmVsb3ctcmFuZ2Utc3RlcCc7XG4gICAgICAgIHJhd1dlaWdodCA9IE1hdGgubWF4KDAsIGxhc3Qud2VpZ2h0IC0gaW5jcmVtZW50KTtcbiAgICAgICAgcm91bmRpbmdHcmlkID0gd2VpZ2h0R3JpZChpbmNyZW1lbnQsIGxhc3Qud2VpZ2h0KTtcbiAgICAgICAgLy8gU2VyaWUgc3Vic2VjdWVudGUgYWwgZmFsbG8gbyBwb3IgZGViYWpvIGRlbCBzdWVsbyBkZWwgcmFuZ286IGJhamEgdW4gaW5jcmVtZW50b1xuICAgICAgICBjb25zdCBzdGVwcGVkID0gcm91bmRXb3Jrb3V0V2VpZ2h0KE1hdGgubWF4KDAsIGxhc3Qud2VpZ2h0IC0gaW5jcmVtZW50KSwgaW5jcmVtZW50LCBsYXN0LndlaWdodCk7XG4gICAgICAgIHdlaWdodCA9IHN0ZXBwZWQgPCBsYXN0LndlaWdodFxuICAgICAgICAgICAgPyBNYXRoLm1heChpbmNyZW1lbnQgPiAwID8gaW5jcmVtZW50IDogMC41LCBzdGVwcGVkKVxuICAgICAgICAgICAgOiByb3VuZFdvcmtvdXRXZWlnaHQoTWF0aC5tYXgoMC41LCBsYXN0LndlaWdodCAtIE1hdGgubWF4KGluY3JlbWVudCwgMC41KSksIGluY3JlbWVudCwgbGFzdC53ZWlnaHQpO1xuICAgICAgICByZXBzID0gTWF0aC5taW4oYWRqSGksIE1hdGgubWF4KGFkakxvLCBsYXN0LnJlcHMpKTtcbiAgICAgICAgcmF0aW9uYWxlID0gbGFzdC5yaXIgPD0gMFxuICAgICAgICAgICAgPyBgSG95IFJJUiAke2xhc3QucmlyfSBlbiBhbGd1bmEgc2VyaWUg4oaSIGJhamEgYSAke3dlaWdodH0ga2cgw5cgJHtyZXBzfS5gXG4gICAgICAgICAgICA6IGBSZXBzIGJham8gZWwgcmFuZ28gJHthZGpMb33igJMke2FkakhpfSDihpIgYmFqYSBhICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9LmA7XG4gICAgfVxuICAgIGVsc2UgaWYgKGxhc3QucmlyID09PSAxIHx8IHJpckRyb3AgPj0gMiB8fCAocmVwRHJvcCA+PSAyICYmIGxhc3QucmlyIDw9IDIpKSB7XG4gICAgICAgIHJ1bGUgPSAnZmF0aWd1ZS1ob2xkJztcbiAgICAgICAgLy8gRmF0aWdhOiBtaXNtbyBwZXNvLCBubyBlbXB1amFyIHJlcHNcbiAgICAgICAgd2VpZ2h0ID0gbGFzdC53ZWlnaHQ7XG4gICAgICAgIHJlcHMgPSBNYXRoLm1pbihhZGpIaSwgTWF0aC5tYXgoYWRqTG8sIGxhc3QucmVwcykpO1xuICAgICAgICByYXRpb25hbGUgPSBgRmF0aWdhIGRlIGhveSAoUklSIG1pbiAke21pblJpcn0pIOKGkiBtYW50w6luICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9LmA7XG4gICAgfVxuICAgIGVsc2UgaWYgKGF2Z1JpciA+PSAyLjUgJiYgbWluUmlyID49IDIgJiYgbGFzdC5yZXBzID49IGFkakxvKSB7XG4gICAgICAgIHJ1bGUgPSAnY29tZm9ydGFibGUtcmVwcyc7XG4gICAgICAgIC8vIEPDs21vZG86IG1pc21vIHBlc28sICsxLysyIHJlcHMgKGRvYmxlIHByb2dyZXNpw7NuIGludHJhLXNlc2nDs24g4oCUIG5vIGNsb25hciBsYSBzZXJpZSBhbnRlcmlvcilcbiAgICAgICAgd2VpZ2h0ID0gbGFzdC53ZWlnaHQ7XG4gICAgICAgIGNvbnN0IGJ1bXAgPSBhdmdSaXIgPj0gMyA/IDIgOiAxO1xuICAgICAgICByZXBzID0gTWF0aC5taW4oYWRqSGksIGxhc3QucmVwcyArIGJ1bXApO1xuICAgICAgICBpZiAocmVwcyA+IGxhc3QucmVwcykge1xuICAgICAgICAgICAgcmF0aW9uYWxlID0gYFNlcmllcyBkZSBob3kgY8OzbW9kYXMgKFJJUiBtaW4gJHttaW5SaXJ9KSDihpIgJHt3ZWlnaHR9IGtnIMOXICR7cmVwc30gKCske3JlcHMgLSBsYXN0LnJlcHN9IHJlcCkuYDtcbiAgICAgICAgfVxuICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgIC8vIFlhIGVuIGVsIHRlY2hvIGRlbCByYW5nbyBjb24gUklSIGFsdG86IGxhIHN1YmlkYSBkZSBwZXNvIGVzIGVudHJlIHNlc2lvbmVzXG4gICAgICAgICAgICByYXRpb25hbGUgPSBgVGVjaG8gZGVsIHJhbmdvICR7YWRqTG994oCTJHthZGpIaX0gY29uIFJJUiBhbHRvIOKGkiBtYW50w6luICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9OyBsYSBwcsOzeGltYSBzZXNpw7NuIHN1YmUgcGVzby5gO1xuICAgICAgICB9XG4gICAgfVxuICAgIGVsc2Uge1xuICAgICAgICBydWxlID0gJ25ldXRyYWwtaG9sZCc7XG4gICAgICAgIC8vIE5ldXRybyAoUklSIH4yKTogbWlzbW8gcGVzbzsgc2kgYcO6biBubyBsbGVnYXMgYWwgdGVjaG8sIHBpZGUgYWwgbWVub3MgbGFzdC5yZXBzXG4gICAgICAgIHdlaWdodCA9IGxhc3Qud2VpZ2h0O1xuICAgICAgICByZXBzID0gTWF0aC5taW4oYWRqSGksIE1hdGgubWF4KGFkakxvLCBsYXN0LnJlcHMpKTtcbiAgICAgICAgcmF0aW9uYWxlID0gYFNlZ8O6biBzZXJpZXMgZGUgaG95IChSSVIgbWluICR7bWluUmlyfSkg4oaSICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9LmA7XG4gICAgfVxuICAgIGlmICh3ZWlnaHQgPD0gMCB8fCByZXBzIDw9IDApXG4gICAgICAgIHJldHVybiBhYnN0YWluKCdpbnRyYScsICdub25wb3NpdGl2ZS1yZXN1bHQnKTtcbiAgICByZXR1cm4geyByZWNvbW1lbmRhdGlvbjogeyB3ZWlnaHQsIHJlcHMsIHJhdGlvbmFsZSwgcGhhc2UsIHNvdXJjZTogJ2ludHJhJyB9LFxuICAgICAgICBleHBsYW5hdGlvbjogeyBtb2RlOiAnaW50cmEnLCBydWxlLCByYW5nZTogeyBsbzogYWRqTG8sIGhpOiBhZGpIaSB9LCBwb3NpdGl2ZVNldENvdW50OiBzZXRzLmxlbmd0aCxcbiAgICAgICAgICAgIGZpcnN0OiB7IC4uLmZpcnN0IH0sIGxhc3Q6IHsgLi4ubGFzdCB9LCBtaW5SaXIsIGF2Z1JpciwgcmlyRHJvcCwgcmVwRHJvcCxcbiAgICAgICAgICAgIGluY3JlbWVudCwgcmF3V2VpZ2h0LCByb3VuZGluZ0dyaWQsIHJlc3VsdFdlaWdodDogd2VpZ2h0LCB3ZWlnaHREZWx0YTogd2VpZ2h0IC0gbGFzdC53ZWlnaHQsXG4gICAgICAgICAgICBmYWxsYmFja1N0ZXA6IHJvdW5kaW5nR3JpZCAhPSBudWxsICYmIChydWxlID09PSAnZmlyc3QtZmFpbHVyZS1iYWNrb2ZmJ1xuICAgICAgICAgICAgICAgID8gIShyb3VuZFdvcmtvdXRXZWlnaHQocmF3V2VpZ2h0LCBpbmNyZW1lbnQsIGZpcnN0LndlaWdodCkgPCBmaXJzdC53ZWlnaHQpXG4gICAgICAgICAgICAgICAgOiAhKHJvdW5kV29ya291dFdlaWdodChyYXdXZWlnaHQsIGluY3JlbWVudCwgbGFzdC53ZWlnaHQpIDwgbGFzdC53ZWlnaHQpKSxcbiAgICAgICAgICAgIGxpbWl0YXRpb25zOiBbJ2NhbGxlci1vcmRlcicsICdjYWxsZXItY29tcGxldGlvbi1maWx0ZXInLCAncmlyLXJlcXVpcmVkJ10gfSB9O1xufVxuLyoqIFN0YWJsZSBwdWJsaWMgcHJvamVjdGlvbnMuIEV4cGxhbmF0aW9ucyByZW1haW4gaW50ZXJuYWwgYW5kIGFyZSBuZXZlciBhZGRlZFxuICogdG8gVUkgRFRPcywgcGVyc2lzdGVkIHN1Z2dlc3Rpb25zLCBvcGVyYXRpb25zLCByZWNlaXB0cyBvciByZXF1ZXN0IGhhc2hlcy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlV29ya291dFN1Z2dlc3Rpb24oc2Vzc2lvbnMsIHRhcmdldFJlcHMsIGluY3JlbWVudCwgcGhhc2UgPSBudWxsKSB7XG4gICAgcmV0dXJuIGV2YWx1YXRlV29ya291dFN1Z2dlc3Rpb24oc2Vzc2lvbnMsIHRhcmdldFJlcHMsIGluY3JlbWVudCwgcGhhc2UpLnJlY29tbWVuZGF0aW9uO1xufVxuZXhwb3J0IGZ1bmN0aW9uIHN1Z2dlc3ROZXh0U2V0RnJvbVRvZGF5KGNvbXBsZXRlZFRvZGF5LCBvcHRzT3JUYXJnZXRSZXBzID0ge30sIGxlZ2FjeUluY3JlbWVudCA9IDIuNSwgbGVnYWN5UGhhc2UgPSBudWxsKSB7XG4gICAgcmV0dXJuIGV2YWx1YXRlTmV4dFNldEZyb21Ub2RheShjb21wbGV0ZWRUb2RheSwgb3B0c09yVGFyZ2V0UmVwcywgbGVnYWN5SW5jcmVtZW50LCBsZWdhY3lQaGFzZSkucmVjb21tZW5kYXRpb247XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD1zbWFydExvYWRpbmcuanMubWFwIiwiaW1wb3J0IHsgZWZmZWN0aXZlV29ya291dFNldCwgcGFyc2VSZXBSYW5nZSB9IGZyb20gJy4vc21hcnRMb2FkaW5nLmpzJztcbmNvbnN0IENPTU1FUkNJQUxfQ0FCTEVfVU5JVF9LRyA9IDAuNDUzNTkyMzc7XG5jb25zdCBTVEVQX1NNQUxMX0NBQkxFX0tHID0gMi4zO1xuY29uc3QgU1RFUF9NRURfQ0FCTEVfS0cgPSA0LjU7XG5jb25zdCBTVEVQX0xBUkdFX0NBQkxFX0tHID0gNi44O1xuY29uc3QgTUVUUklDX0dZTV9TVEVQUyA9IFsxLCAxLjI1LCAyLCAyLjUsIDMsIDQsIDUsIDYsIDcsIDcuNSwgOCwgMTBdO1xuY29uc3QgTElHSFRfRFVNQkJFTExfT1JfSVNPTEFUSU9OX1JFID0gL21hbmN1ZXJuYXxkdW1iYmVsbHxlbGV2YWNpW2/Ds11uKD86ZXMpP1xccytsYXRlcmFsfGVsZXZcXC5cXHMqbGF0ZXJhbHxwW2HDoV1qYXJvfHZ1ZWxvfGZhY2VcXHMqcHVsbHxjdXJsXFxzKyg/OmRlXFxzKyk/Yltpw61dY2Vwc3xjdXJsXFxzK21hcnRpbGxvfGN1cmxcXHMrY29uY2VudHJhZG98Y3VybFxccytwcmVkaWNhZG9yfHBhdGFkYXxjb3BhfG11W8Oxbl1lY2F8YW50ZWJyYXpvfGVuY29naW1pZW50by9pO1xuY29uc3QgQ0FCTEVfT1JfUFVMTEVZX1JFID0gL3BvbGVhfGNhYmxlfGNydWNlc3xqYWxbb8OzXW58cHVsbFxccypvdmVyfGNvcGF8cm9tcGVjclthw6FdbmVvc3xleHRlbnNpW2/Ds11uXFxzKyg/OmRlXFxzKyk/dHJbacOtXWNlcHN8ZWxldi4qbGF0ZXJhbC9pO1xuY29uc3QgQkFSQkVMTF9PUl9IRUFWWV9NQUNISU5FX1JFID0gL2JhcnJhfGJhcmJlbGx8c2VudGFkaWxsYXxwcmVzc1xccytkZVxccytiYW5jYXxiYW5jYXxwZXNvXFxzK211ZXJ0b3xkZWFkbGlmdHxoaXBcXHMqdGhydXN0fHByZW5zYXxoYWNrfHNtaXRofGhhbW1lcnxleHRlbnNpW2/Ds11uXFxzK2RlXFxzK2N1W2HDoV18ZmVtb3JhbHxhZHVjdG9yZXN8cmVtb1xccyttW2HDoV1xdWluYXxyZW1vXFxzK2NvblxccytiYXJyYS9pO1xuZnVuY3Rpb24gcm91bmQxKG4pIHtcbiAgICByZXR1cm4gTWF0aC5yb3VuZChuICogMTApIC8gMTA7XG59XG5mdW5jdGlvbiByb3VuZDIobikge1xuICAgIHJldHVybiBNYXRoLnJvdW5kKG4gKiAxMDApIC8gMTAwO1xufVxuZnVuY3Rpb24gaXNEZWNpbWFsQ2FibGVTdGVwKHN0ZXApIHtcbiAgICByZXR1cm4gTWF0aC5hYnMoc3RlcCAtIFNURVBfU01BTExfQ0FCTEVfS0cpIDw9IDAuMDhcbiAgICAgICAgfHwgTWF0aC5hYnMoc3RlcCAtIDIuMjcpIDw9IDAuMDVcbiAgICAgICAgfHwgTWF0aC5hYnMoc3RlcCAtIFNURVBfTUVEX0NBQkxFX0tHKSA8PSAwLjA4XG4gICAgICAgIHx8IE1hdGguYWJzKHN0ZXAgLSA0LjU0KSA8PSAwLjA1XG4gICAgICAgIHx8IE1hdGguYWJzKHN0ZXAgLSBTVEVQX0xBUkdFX0NBQkxFX0tHKSA8PSAwLjA4O1xufVxuLyoqXG4gKiBEZXRlY3RhIHBsYWNhcyBjb21lcmNpYWxlcyBldGlxdWV0YWRhcyBlbiBrZyBjb24gZGVjaW1hbGVzIGRlIGbDoWJyaWNhXG4gKiAoMi4zLCA0LjUsIDYuOCwgOS4xLCAxMS4zLCAxMy42LCAxNS45LCAxOC4xLCAyMC40LCAyMi43IGtnLi4uKS5cbiAqL1xuZnVuY3Rpb24gbG9va3NMaWtlRGVjaW1hbENhYmxlUGxhdGUod2VpZ2h0KSB7XG4gICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUod2VpZ2h0KSB8fCB3ZWlnaHQgPD0gMClcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHVuaXRzID0gd2VpZ2h0IC8gQ09NTUVSQ0lBTF9DQUJMRV9VTklUX0tHO1xuICAgIGNvbnN0IG5lYXJlc3Q1ID0gTWF0aC5yb3VuZCh1bml0cyAvIDUpICogNTtcbiAgICBpZiAobmVhcmVzdDUgPD0gMClcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGV4cGVjdGVkS2cgPSBuZWFyZXN0NSAqIENPTU1FUkNJQUxfQ0FCTEVfVU5JVF9LRztcbiAgICBjb25zdCBmcmFjID0gTWF0aC5hYnMod2VpZ2h0IC0gTWF0aC5yb3VuZCh3ZWlnaHQpKTtcbiAgICBjb25zdCBpc05vdEludGVnZXJPckhhbGYgPSBmcmFjID4gMC4wNSAmJiBNYXRoLmFicyhmcmFjIC0gMC41KSA+IDAuMDU7XG4gICAgcmV0dXJuIGlzTm90SW50ZWdlck9ySGFsZiAmJiBNYXRoLmFicyh3ZWlnaHQgLSBleHBlY3RlZEtnKSA8PSAwLjIyO1xufVxuZnVuY3Rpb24gc25hcERlY2ltYWxDYWJsZVBsYXRlKHRhcmdldEtnKSB7XG4gICAgY29uc3QgdW5pdHMgPSB0YXJnZXRLZyAvIENPTU1FUkNJQUxfQ0FCTEVfVU5JVF9LRztcbiAgICBjb25zdCBuZWFyZXN0NSA9IE1hdGgubWF4KDUsIE1hdGgucm91bmQodW5pdHMgLyA1KSAqIDUpO1xuICAgIHJldHVybiByb3VuZDEobmVhcmVzdDUgKiBDT01NRVJDSUFMX0NBQkxFX1VOSVRfS0cpO1xufVxuZnVuY3Rpb24gY2xlYW5QaGFzZShwaGFzZSkge1xuICAgIGlmICghcGhhc2UpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGlmICh0eXBlb2YgcGhhc2UgPT09ICdvYmplY3QnKVxuICAgICAgICByZXR1cm4gcGhhc2UucGhhc2UgPz8gbnVsbDtcbiAgICByZXR1cm4gcGhhc2U7XG59XG5mdW5jdGlvbiBwYXJzZVRpbWVzdGFtcCh2YWx1ZSkge1xuICAgIGlmICh2YWx1ZSA9PSBudWxsKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBtcyA9IHZhbHVlIGluc3RhbmNlb2YgRGF0ZSA/IHZhbHVlLmdldFRpbWUoKSA6IHR5cGVvZiB2YWx1ZSA9PT0gJ251bWJlcicgPyB2YWx1ZSA6IERhdGUucGFyc2UodmFsdWUpO1xuICAgIHJldHVybiBOdW1iZXIuaXNGaW5pdGUobXMpID8gbXMgOiBudWxsO1xufVxuZnVuY3Rpb24gZGF5c0JldHdlZW4ob2xkZXIsIG5ld2VyKSB7XG4gICAgY29uc3QgYSA9IHBhcnNlVGltZXN0YW1wKG9sZGVyKTtcbiAgICBjb25zdCBiID0gcGFyc2VUaW1lc3RhbXAobmV3ZXIpO1xuICAgIGlmIChhID09IG51bGwgfHwgYiA9PSBudWxsKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcigoYiAtIGEpIC8gKDI0ICogNjAgKiA2MCAqIDEwMDApKSk7XG59XG5mdW5jdGlvbiBzbmFwVG9TdGFuZGFyZFN0ZXAoZGlmZiwgaXNEZWNpbWFsQ2FibGVTdGFjaykge1xuICAgIC8vIFNvbG8gYWNlcHRhciBzYWx0b3MgZGVjaW1hbGVzIGRlIHBvbGVhIGNvbWVyY2lhbCAoMi4zLCA0LjUsIDYuOCBrZykgY3VhbmRvXG4gICAgLy8gZWwgaGlzdG9yaWFsIHVzYSBwbGFjYXMgaW1wcmVzYXMgY29uIGVzYSBzZXJpZSBkZWNpbWFsIGVuIGtnOyBlbiBtw6FxdWluYXNcbiAgICAvLyBjb24gcGxhY2FzIGVudGVyYXMgeSBwZXNhIG1hZ27DqXRpY2EgKCsyLjMga2cpIHByZXNlcnZhbW9zIGVsIHNhbHRvIGJhc2UgKDQsIDUsIDcga2cpLlxuICAgIGlmIChpc0RlY2ltYWxDYWJsZVN0YWNrKSB7XG4gICAgICAgIGlmIChNYXRoLmFicyhkaWZmIC0gU1RFUF9TTUFMTF9DQUJMRV9LRykgPD0gMC4yKVxuICAgICAgICAgICAgcmV0dXJuIFNURVBfU01BTExfQ0FCTEVfS0c7XG4gICAgICAgIGlmIChNYXRoLmFicyhkaWZmIC0gU1RFUF9NRURfQ0FCTEVfS0cpIDw9IDAuMjUpXG4gICAgICAgICAgICByZXR1cm4gU1RFUF9NRURfQ0FCTEVfS0c7XG4gICAgICAgIGlmIChNYXRoLmFicyhkaWZmIC0gU1RFUF9MQVJHRV9DQUJMRV9LRykgPD0gMC4xNilcbiAgICAgICAgICAgIHJldHVybiBTVEVQX0xBUkdFX0NBQkxFX0tHO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGNhbmRpZGF0ZSBvZiBNRVRSSUNfR1lNX1NURVBTKSB7XG4gICAgICAgIGlmIChNYXRoLmFicyhkaWZmIC0gY2FuZGlkYXRlKSA8PSAwLjE1KVxuICAgICAgICAgICAgcmV0dXJuIGNhbmRpZGF0ZTtcbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG59XG5mdW5jdGlvbiBhbmFseXplSGlzdG9yeUxvYWRzKHNlc3Npb25zKSB7XG4gICAgaWYgKCFzZXNzaW9ucyB8fCBzZXNzaW9ucy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgcmV0dXJuIHsgc3RlcDogbnVsbCwgb2JzZXJ2ZWRMb2FkczogW10sIGlzRGVjaW1hbENhYmxlU3RhY2s6IGZhbHNlIH07XG4gICAgfVxuICAgIGNvbnN0IHdlaWdodEZyZXEgPSBuZXcgTWFwKCk7XG4gICAgY29uc3QgcmVjZW50U2Vzc2lvblRvcHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHNlc3Npb24gb2Ygc2Vzc2lvbnMuc2xpY2UoMCwgMjApKSB7XG4gICAgICAgIGxldCBzZXNzTWF4ID0gMDtcbiAgICAgICAgZm9yIChjb25zdCByYXcgb2Ygc2Vzc2lvbj8uc2V0cyA/PyBbXSkge1xuICAgICAgICAgICAgY29uc3QgZWZmID0gZWZmZWN0aXZlV29ya291dFNldChyYXcpO1xuICAgICAgICAgICAgaWYgKGVmZi53ZWlnaHQgPiAwICYmIGVmZi5yZXBzID4gMCkge1xuICAgICAgICAgICAgICAgIGNvbnN0IHcgPSByb3VuZDIoZWZmLndlaWdodCk7XG4gICAgICAgICAgICAgICAgd2VpZ2h0RnJlcS5zZXQodywgKHdlaWdodEZyZXEuZ2V0KHcpID8/IDApICsgMSk7XG4gICAgICAgICAgICAgICAgaWYgKHcgPiBzZXNzTWF4KVxuICAgICAgICAgICAgICAgICAgICBzZXNzTWF4ID0gdztcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAoc2Vzc01heCA+IDApXG4gICAgICAgICAgICByZWNlbnRTZXNzaW9uVG9wcy5wdXNoKHNlc3NNYXgpO1xuICAgIH1cbiAgICBpZiAod2VpZ2h0RnJlcS5zaXplID09PSAwKSB7XG4gICAgICAgIHJldHVybiB7IHN0ZXA6IG51bGwsIG9ic2VydmVkTG9hZHM6IFtdLCBpc0RlY2ltYWxDYWJsZVN0YWNrOiBmYWxzZSB9O1xuICAgIH1cbiAgICBjb25zdCBhbGxVbmlxdWUgPSBbLi4ud2VpZ2h0RnJlcS5rZXlzKCldLnNvcnQoKGEsIGIpID0+IGEgLSBiKTtcbiAgICBjb25zdCBtYXhXID0gYWxsVW5pcXVlW2FsbFVuaXF1ZS5sZW5ndGggLSAxXTtcbiAgICAvLyBQbGFjYXMgcmVhbGVzIG9ic2VydmFkYXMgZGVsIGVxdWlwbyAoPj0gMjUlIGRlbCBtw6F4aW1vIHBhcmEgaW5jbHVpciBiYWNrLW9mZnMgcmVhbGVzKVxuICAgIGNvbnN0IG9ic2VydmVkTG9hZHMgPSBhbGxVbmlxdWUuZmlsdGVyKHcgPT4gdyA+PSBtYXhXICogMC4yNSk7XG4gICAgLy8gRGV0ZWN0YXIgc2kgZXN0YSBwb2xlYSB1c2EgcGxhY2FzIGNvbiBpbmNyZW1lbnRvcyBkZWNpbWFsZXMgZW4ga2cgKDIuMywgNC41LCA2LjgsIDkuMSwgMTEuMy4uLilcbiAgICBsZXQgZGVjaW1hbFBsYXRlSGl0cyA9IDA7XG4gICAgbGV0IHRvdGFsV2VpZ2h0SGl0cyA9IDA7XG4gICAgZm9yIChjb25zdCBbdywgZnJlcV0gb2Ygd2VpZ2h0RnJlcS5lbnRyaWVzKCkpIHtcbiAgICAgICAgdG90YWxXZWlnaHRIaXRzICs9IGZyZXE7XG4gICAgICAgIGlmIChsb29rc0xpa2VEZWNpbWFsQ2FibGVQbGF0ZSh3KSlcbiAgICAgICAgICAgIGRlY2ltYWxQbGF0ZUhpdHMgKz0gZnJlcTtcbiAgICB9XG4gICAgY29uc3QgaXNEZWNpbWFsQ2FibGVTdGFjayA9IHRvdGFsV2VpZ2h0SGl0cyA+PSAyICYmIGRlY2ltYWxQbGF0ZUhpdHMgLyB0b3RhbFdlaWdodEhpdHMgPj0gMC40NTtcbiAgICAvLyBQYXJhIGluZmVyaXIgZWwgc2FsdG8gcHJpbmNpcGFsLCBlbmZvY2Fyc2UgZW4gcGVzb3MgZGUgdHJhYmFqbyAoPj0gNTAlIGRlbCBtw6F4aW1vKS5cbiAgICAvLyBFbiBtw6FxdWluYXMgY29uIHBsYWNhcyBlbnRlcmFzIHkgcGVzYSBhZGljaW9uYWwgKCsyLjMga2cpLCBhaXNsYXIgbGFzIHBsYWNhcyBiYXNlXG4gICAgLy8gcGFyYSBxdWUgdW4gKzIuMyBpbnRlcm1lZGlvIChlai4gNzUuMyBlbnRyZSA3MyB5IDgwKSBubyBvY3VsdGUgZWwgc2FsdG8gcmVhbCBkZSA3IGtnIG8gNCBrZy5cbiAgICBjb25zdCByYXdXb3JraW5nID0gYWxsVW5pcXVlLmZpbHRlcih3ID0+IHcgPj0gbWF4VyAqIDAuNSk7XG4gICAgY29uc3QgbWV0cmljQmFzZVdvcmtpbmcgPSAhaXNEZWNpbWFsQ2FibGVTdGFja1xuICAgICAgICA/IHJhd1dvcmtpbmcuZmlsdGVyKHcgPT4gTWF0aC5hYnModyAtIE1hdGgucm91bmQodykpIDw9IDAuMDUgfHwgTWF0aC5hYnMoKHcgKiAyKSAlIDIgLSAxKSA8PSAwLjA1KVxuICAgICAgICA6IFtdO1xuICAgIGNvbnN0IHdvcmtpbmdXZWlnaHRzID0gbWV0cmljQmFzZVdvcmtpbmcubGVuZ3RoID49IDIgJiYgbWV0cmljQmFzZVdvcmtpbmcubGVuZ3RoID49IHJhd1dvcmtpbmcubGVuZ3RoICogMC41XG4gICAgICAgID8gbWV0cmljQmFzZVdvcmtpbmdcbiAgICAgICAgOiByYXdXb3JraW5nO1xuICAgIGlmICh3b3JraW5nV2VpZ2h0cy5sZW5ndGggPCAyKSB7XG4gICAgICAgIHJldHVybiB7IHN0ZXA6IGlzRGVjaW1hbENhYmxlU3RhY2sgPyBTVEVQX1NNQUxMX0NBQkxFX0tHIDogbnVsbCwgb2JzZXJ2ZWRMb2FkcywgaXNEZWNpbWFsQ2FibGVTdGFjayB9O1xuICAgIH1cbiAgICAvLyBQb25kZXJhciBjYWRhIGRpZmVyZW5jaWEgZW50cmUgcGxhY2FzIGNvbnNlY3V0aXZhcyBwb3IgbGEgZnJlY3VlbmNpYSByZWFsIGRlIHVzb1xuICAgIC8vIChhc8OtIHVuYSBzb2xhIHNlc2nDs24gcmFyYSBjb24gMTM3LjUga2cgbm8gdmVuY2UgYSAxMCBzZXNpb25lcyB1c2FuZG8gc2FsdG9zIGRlIDEwIGtnKS5cbiAgICBjb25zdCBzY29yZXMgPSBuZXcgTWFwKCk7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCB3b3JraW5nV2VpZ2h0cy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCB3UHJldiA9IHdvcmtpbmdXZWlnaHRzW2kgLSAxXTtcbiAgICAgICAgY29uc3Qgd0N1cnIgPSB3b3JraW5nV2VpZ2h0c1tpXTtcbiAgICAgICAgY29uc3QgZGlmZiA9IHJvdW5kMih3Q3VyciAtIHdQcmV2KTtcbiAgICAgICAgaWYgKGRpZmYgPCAwLjggfHwgZGlmZiA+IDE1KVxuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgIGNvbnN0IHNuYXBwZWQgPSBzbmFwVG9TdGFuZGFyZFN0ZXAoZGlmZiwgaXNEZWNpbWFsQ2FibGVTdGFjayk7XG4gICAgICAgIGlmIChzbmFwcGVkICE9IG51bGwpIHtcbiAgICAgICAgICAgIGNvbnN0IHBhaXJTdXBwb3J0ID0gTWF0aC5taW4od2VpZ2h0RnJlcS5nZXQod1ByZXYpID8/IDEsIHdlaWdodEZyZXEuZ2V0KHdDdXJyKSA/PyAxKTtcbiAgICAgICAgICAgIGNvbnN0IHNjb3JlID0gMSArIE1hdGgubWluKDMsIHBhaXJTdXBwb3J0KSAqIDAuNTtcbiAgICAgICAgICAgIHNjb3Jlcy5zZXQoc25hcHBlZCwgKHNjb3Jlcy5nZXQoc25hcHBlZCkgPz8gMCkgKyBzY29yZSk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgaWYgKGlzRGVjaW1hbENhYmxlU3RhY2sgJiYgc2NvcmVzLmhhcyhTVEVQX1NNQUxMX0NBQkxFX0tHKSkge1xuICAgICAgICBzY29yZXMuc2V0KFNURVBfU01BTExfQ0FCTEVfS0csIChzY29yZXMuZ2V0KFNURVBfU01BTExfQ0FCTEVfS0cpID8/IDApICsgMS4yKTtcbiAgICB9XG4gICAgaWYgKHNjb3Jlcy5zaXplID09PSAwKSB7XG4gICAgICAgIHJldHVybiB7IHN0ZXA6IGlzRGVjaW1hbENhYmxlU3RhY2sgPyBTVEVQX1NNQUxMX0NBQkxFX0tHIDogbnVsbCwgb2JzZXJ2ZWRMb2FkcywgaXNEZWNpbWFsQ2FibGVTdGFjayB9O1xuICAgIH1cbiAgICBsZXQgYmVzdFN0ZXAgPSBudWxsO1xuICAgIGxldCBiZXN0U2NvcmUgPSAtMTtcbiAgICBmb3IgKGNvbnN0IFtzdGVwLCBzY29yZV0gb2Ygc2NvcmVzLmVudHJpZXMoKSkge1xuICAgICAgICBpZiAoc2NvcmUgPiBiZXN0U2NvcmUgKyAwLjAxIHx8IChNYXRoLmFicyhzY29yZSAtIGJlc3RTY29yZSkgPD0gMC4wMSAmJiBiZXN0U3RlcCAhPSBudWxsICYmIHN0ZXAgPCBiZXN0U3RlcCkpIHtcbiAgICAgICAgICAgIGJlc3RTY29yZSA9IHNjb3JlO1xuICAgICAgICAgICAgYmVzdFN0ZXAgPSBzdGVwO1xuICAgICAgICB9XG4gICAgfVxuICAgIHJldHVybiB7XG4gICAgICAgIHN0ZXA6IGJlc3RTdGVwLFxuICAgICAgICBvYnNlcnZlZExvYWRzLFxuICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBpc0RlY2ltYWxDYWJsZVN0YWNrIHx8IChiZXN0U3RlcCAhPSBudWxsICYmIGlzRGVjaW1hbENhYmxlU3RlcChiZXN0U3RlcCkpLFxuICAgIH07XG59XG5leHBvcnQgZnVuY3Rpb24gcmVzb2x2ZUV4ZXJjaXNlTG9hZFN0ZXAocGFyYW1zKSB7XG4gICAgY29uc3QgeyBleGVyY2lzZU5hbWUgPSAnJywgY29uZmlnLCBzZXNzaW9ucywgY3VycmVudFdlaWdodCB9ID0gcGFyYW1zO1xuICAgIGNvbnN0IHJhd0xvYWRzID0gQXJyYXkuaXNBcnJheShjb25maWc/LmF2YWlsYWJsZUxvYWRzKVxuICAgICAgICA/IFsuLi5uZXcgU2V0KGNvbmZpZy5hdmFpbGFibGVMb2Fkcy5tYXAoTnVtYmVyKS5maWx0ZXIobiA9PiBOdW1iZXIuaXNGaW5pdGUobikgJiYgbiA+IDApLm1hcChyb3VuZDIpKV0uc29ydCgoYSwgYikgPT4gYSAtIGIpXG4gICAgICAgIDogW107XG4gICAgaWYgKHJhd0xvYWRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgZGlmZnMgPSBbXTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCByYXdMb2Fkcy5sZW5ndGg7IGkrKylcbiAgICAgICAgICAgIGRpZmZzLnB1c2gocm91bmQyKHJhd0xvYWRzW2ldIC0gcmF3TG9hZHNbaSAtIDFdKSk7XG4gICAgICAgIGNvbnN0IGZhbGxiYWNrSW5jID0gY29uZmlnPy5pbmNyZW1lbnQgIT0gbnVsbCAmJiBOdW1iZXIuaXNGaW5pdGUoY29uZmlnLmluY3JlbWVudCkgJiYgY29uZmlnLmluY3JlbWVudCA+IDBcbiAgICAgICAgICAgID8gcm91bmQyKGNvbmZpZy5pbmNyZW1lbnQpXG4gICAgICAgICAgICA6IDU7XG4gICAgICAgIGNvbnN0IG1lZGlhblN0ZXAgPSBkaWZmcy5sZW5ndGggPiAwXG4gICAgICAgICAgICA/IGRpZmZzLnNvcnQoKGEsIGIpID0+IGEgLSBiKVtNYXRoLmZsb29yKGRpZmZzLmxlbmd0aCAvIDIpXVxuICAgICAgICAgICAgOiBmYWxsYmFja0luYztcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHN0ZXA6IG1lZGlhblN0ZXAsXG4gICAgICAgICAgICBzb3VyY2U6ICdhdmFpbGFibGUtbG9hZHMnLFxuICAgICAgICAgICAgYXZhaWxhYmxlTG9hZHM6IHJhd0xvYWRzLFxuICAgICAgICAgICAgb2JzZXJ2ZWRMb2FkczogcmF3TG9hZHMsXG4gICAgICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBpc0RlY2ltYWxDYWJsZVN0ZXAobWVkaWFuU3RlcCksXG4gICAgICAgIH07XG4gICAgfVxuICAgIGNvbnN0IGhpc3RvcnkgPSBhbmFseXplSGlzdG9yeUxvYWRzKHNlc3Npb25zKTtcbiAgICBpZiAoY29uZmlnPy5pbmNyZW1lbnQgIT0gbnVsbCAmJiBOdW1iZXIuaXNGaW5pdGUoY29uZmlnLmluY3JlbWVudCkgJiYgY29uZmlnLmluY3JlbWVudCA+IDApIHtcbiAgICAgICAgY29uc3QgaW5jID0gcm91bmQyKGNvbmZpZy5pbmNyZW1lbnQpO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgc3RlcDogaW5jLFxuICAgICAgICAgICAgc291cmNlOiAnY29uZmlndXJlZCcsXG4gICAgICAgICAgICBhdmFpbGFibGVMb2FkczogW10sXG4gICAgICAgICAgICBvYnNlcnZlZExvYWRzOiBoaXN0b3J5Lm9ic2VydmVkTG9hZHMsXG4gICAgICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBpc0RlY2ltYWxDYWJsZVN0ZXAoaW5jKSxcbiAgICAgICAgfTtcbiAgICB9XG4gICAgaWYgKGhpc3Rvcnkuc3RlcCAhPSBudWxsKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBzdGVwOiBoaXN0b3J5LnN0ZXAsXG4gICAgICAgICAgICBzb3VyY2U6ICdoaXN0b3J5LWluZmVycmVkJyxcbiAgICAgICAgICAgIGF2YWlsYWJsZUxvYWRzOiBbXSxcbiAgICAgICAgICAgIG9ic2VydmVkTG9hZHM6IGhpc3Rvcnkub2JzZXJ2ZWRMb2FkcyxcbiAgICAgICAgICAgIGlzRGVjaW1hbENhYmxlU3RhY2s6IGhpc3RvcnkuaXNEZWNpbWFsQ2FibGVTdGFjayxcbiAgICAgICAgfTtcbiAgICB9XG4gICAgY29uc3QgZXF1aXAgPSAoY29uZmlnPy5lcXVpcG1lbnQgfHwgJycpLnRvTG93ZXJDYXNlKCk7XG4gICAgY29uc3QgaXNDYWJsZSA9IGVxdWlwLmluY2x1ZGVzKCdwb2xlYScpIHx8IGVxdWlwLmluY2x1ZGVzKCdjYWJsZScpIHx8IENBQkxFX09SX1BVTExFWV9SRS50ZXN0KGV4ZXJjaXNlTmFtZSk7XG4gICAgY29uc3QgaXNEdW1iYmVsbCA9IGVxdWlwLmluY2x1ZGVzKCdtYW5jdWVybmEnKSB8fCBlcXVpcC5pbmNsdWRlcygnZHVtYmJlbGwnKVxuICAgICAgICB8fCAoTElHSFRfRFVNQkJFTExfT1JfSVNPTEFUSU9OX1JFLnRlc3QoZXhlcmNpc2VOYW1lKSAmJiAhQkFSQkVMTF9PUl9IRUFWWV9NQUNISU5FX1JFLnRlc3QoZXhlcmNpc2VOYW1lKSAmJiAhaXNDYWJsZSk7XG4gICAgY29uc3QgcmVmV2VpZ2h0ID0gY3VycmVudFdlaWdodCAhPSBudWxsICYmIGN1cnJlbnRXZWlnaHQgPiAwXG4gICAgICAgID8gY3VycmVudFdlaWdodFxuICAgICAgICA6IGhpc3Rvcnkub2JzZXJ2ZWRMb2Fkcy5sZW5ndGggPiAwXG4gICAgICAgICAgICA/IGhpc3Rvcnkub2JzZXJ2ZWRMb2Fkc1toaXN0b3J5Lm9ic2VydmVkTG9hZHMubGVuZ3RoIC0gMV1cbiAgICAgICAgICAgIDogbnVsbDtcbiAgICBjb25zdCBoYXNIYWxmS2cgPSByZWZXZWlnaHQgIT0gbnVsbCAmJiBNYXRoLmFicygocmVmV2VpZ2h0ICogMikgJSAyIC0gMSkgPCAwLjA1O1xuICAgIGNvbnN0IGlzRGVjaW1hbEN1cnJlbnQgPSByZWZXZWlnaHQgIT0gbnVsbCAmJiBsb29rc0xpa2VEZWNpbWFsQ2FibGVQbGF0ZShyZWZXZWlnaHQpO1xuICAgIGlmIChpc0NhYmxlICYmIChpc0RlY2ltYWxDdXJyZW50IHx8IChyZWZXZWlnaHQgIT0gbnVsbCAmJiByZWZXZWlnaHQgPD0gMzUpKSkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgc3RlcDogaXNEZWNpbWFsQ3VycmVudCA/IFNURVBfU01BTExfQ0FCTEVfS0cgOiAyLjUsXG4gICAgICAgICAgICBzb3VyY2U6ICdlcXVpcG1lbnQtZGVmYXVsdCcsXG4gICAgICAgICAgICBhdmFpbGFibGVMb2FkczogW10sXG4gICAgICAgICAgICBvYnNlcnZlZExvYWRzOiBoaXN0b3J5Lm9ic2VydmVkTG9hZHMsXG4gICAgICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBpc0RlY2ltYWxDdXJyZW50LFxuICAgICAgICB9O1xuICAgIH1cbiAgICBpZiAoaXNEdW1iYmVsbCB8fCAocmVmV2VpZ2h0ICE9IG51bGwgJiYgcmVmV2VpZ2h0IDwgMjAgJiYgIUJBUkJFTExfT1JfSEVBVllfTUFDSElORV9SRS50ZXN0KGV4ZXJjaXNlTmFtZSkpKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBzdGVwOiBpc0RlY2ltYWxDdXJyZW50ID8gU1RFUF9TTUFMTF9DQUJMRV9LRyA6IGhhc0hhbGZLZyA/IDIuNSA6IDIsXG4gICAgICAgICAgICBzb3VyY2U6ICdlcXVpcG1lbnQtZGVmYXVsdCcsXG4gICAgICAgICAgICBhdmFpbGFibGVMb2FkczogW10sXG4gICAgICAgICAgICBvYnNlcnZlZExvYWRzOiBoaXN0b3J5Lm9ic2VydmVkTG9hZHMsXG4gICAgICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBpc0RlY2ltYWxDdXJyZW50LFxuICAgICAgICB9O1xuICAgIH1cbiAgICAvLyBHaW1uYXNpbyBjb21lcmNpYWw6IGJhcnJhIGNvbiBkaXNjb3MgbcOtbmltb3MgZGUgMi41IGtnIMOXIDIgbGFkb3MgPSA1IGtnLFxuICAgIC8vIHkgYmFzZSBpbmljaWFsIGRlIDUga2cgcGFyYSBtw6FxdWluYXMvcG9sZWFzIHBlc2FkYXMgaGFzdGEgY29uZmlndXJhciA0Lzcga2cgbyBpbmZlcmlybG8gZGVsIGhpc3RvcmlhbC5cbiAgICByZXR1cm4ge1xuICAgICAgICBzdGVwOiA1LFxuICAgICAgICBzb3VyY2U6ICdlcXVpcG1lbnQtZGVmYXVsdCcsXG4gICAgICAgIGF2YWlsYWJsZUxvYWRzOiBbXSxcbiAgICAgICAgb2JzZXJ2ZWRMb2FkczogaGlzdG9yeS5vYnNlcnZlZExvYWRzLFxuICAgICAgICBpc0RlY2ltYWxDYWJsZVN0YWNrOiBmYWxzZSxcbiAgICB9O1xufVxuLyoqXG4gKiBCdXNjYSB1bmEgcGxhY2EgcHJldmlhbWVudGUgb2JzZXJ2YWRhIGVuIGVsIGhpc3RvcmlhbCByZWFsIGRlbCBlcXVpcG9cbiAqIGN1YW5kbyBlbCB1c3VhcmlvIG5vIGNvbmZpZ3Vyw7MgYGF2YWlsYWJsZUxvYWRzYCBtYW51YWxlcywgZXZpdGFuZG8gc3VnZXJpclxuICogcGVzb3MgZmFudGFzbWEgY29tbyBgNTQuMyBrZ2AgbyBgOC42IGtnYCBjdWFuZG8geWEgdXPDsyBgNTQga2dgIHUgYDExLjMga2dgLlxuICovXG5mdW5jdGlvbiBmaW5kT2JzZXJ2ZWROZWlnaGJvcihjdXJyZW50LCBkaXJlY3Rpb24sIHJlc29sdmVkKSB7XG4gICAgLy8gU2kgZWwgdXN1YXJpbyBjb25maWd1csOzIGV4cGzDrWNpdGFtZW50ZSBgaW5jcmVtZW50YCwgcmVzcGV0YXIgZXNlIHNhbHRvIGV4YWN0byBzYWx2byBxdWUgY29pbmNpZGEgY29uIHBsYWNhIG9ic2VydmFkYSBjZXJjYW5hXG4gICAgaWYgKHJlc29sdmVkLnNvdXJjZSA9PT0gJ2NvbmZpZ3VyZWQnKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBvYnNlcnZlZCA9IHJlc29sdmVkLm9ic2VydmVkTG9hZHM7XG4gICAgaWYgKCFvYnNlcnZlZCB8fCBvYnNlcnZlZC5sZW5ndGggPCAyKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBtaW5EZWx0YSA9IE1hdGgubWF4KDAuOCwgcmVzb2x2ZWQuc3RlcCAqIDAuNDUpO1xuICAgIGNvbnN0IG1heERlbHRhID0gTWF0aC5tYXgocmVzb2x2ZWQuc3RlcCAqIDEuNDUsIHJlc29sdmVkLnN0ZXAgKyAyLjUpO1xuICAgIGlmIChkaXJlY3Rpb24gPT09ICd1cCcpIHtcbiAgICAgICAgY29uc3QgY2FuZGlkYXRlcyA9IG9ic2VydmVkLmZpbHRlcih3ID0+IHcgLSBjdXJyZW50ID49IG1pbkRlbHRhICYmIHcgLSBjdXJyZW50IDw9IG1heERlbHRhKTtcbiAgICAgICAgaWYgKCFjYW5kaWRhdGVzLmxlbmd0aClcbiAgICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICByZXR1cm4gY2FuZGlkYXRlcy5yZWR1Y2UoKGJlc3QsIHcpID0+IChNYXRoLmFicygodyAtIGN1cnJlbnQpIC0gcmVzb2x2ZWQuc3RlcCkgPCBNYXRoLmFicygoYmVzdCAtIGN1cnJlbnQpIC0gcmVzb2x2ZWQuc3RlcCkgPyB3IDogYmVzdCksIGNhbmRpZGF0ZXNbMF0pO1xuICAgIH1cbiAgICBjb25zdCBjYW5kaWRhdGVzID0gb2JzZXJ2ZWQuZmlsdGVyKHcgPT4gY3VycmVudCAtIHcgPj0gbWluRGVsdGEgJiYgY3VycmVudCAtIHcgPD0gbWF4RGVsdGEpO1xuICAgIGlmICghY2FuZGlkYXRlcy5sZW5ndGgpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIHJldHVybiBjYW5kaWRhdGVzLnJlZHVjZSgoYmVzdCwgdykgPT4gKE1hdGguYWJzKChjdXJyZW50IC0gdykgLSByZXNvbHZlZC5zdGVwKSA8IE1hdGguYWJzKChjdXJyZW50IC0gYmVzdCkgLSByZXNvbHZlZC5zdGVwKSA/IHcgOiBiZXN0KSwgY2FuZGlkYXRlc1swXSk7XG59XG5leHBvcnQgZnVuY3Rpb24gc3RlcFVwTG9hZChjdXJyZW50LCByZXNvbHZlZCkge1xuICAgIGlmIChyZXNvbHZlZC5hdmFpbGFibGVMb2Fkcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IG5leHQgPSByZXNvbHZlZC5hdmFpbGFibGVMb2Fkcy5maW5kKHcgPT4gdyA+IGN1cnJlbnQgKyAwLjAxKTtcbiAgICAgICAgcmV0dXJuIG5leHQgPz8gbnVsbDtcbiAgICB9XG4gICAgY29uc3Qgb2JzZXJ2ZWROZXh0ID0gZmluZE9ic2VydmVkTmVpZ2hib3IoY3VycmVudCwgJ3VwJywgcmVzb2x2ZWQpO1xuICAgIGlmIChvYnNlcnZlZE5leHQgIT0gbnVsbClcbiAgICAgICAgcmV0dXJuIG9ic2VydmVkTmV4dDtcbiAgICBjb25zdCByYXdOZXh0ID0gY3VycmVudCArIHJlc29sdmVkLnN0ZXA7XG4gICAgaWYgKHJlc29sdmVkLmlzRGVjaW1hbENhYmxlU3RhY2sgfHwgaXNEZWNpbWFsQ2FibGVTdGVwKHJlc29sdmVkLnN0ZXApKSB7XG4gICAgICAgIHJldHVybiBzbmFwRGVjaW1hbENhYmxlUGxhdGUocmF3TmV4dCk7XG4gICAgfVxuICAgIHJldHVybiByb3VuZDIocmF3TmV4dCk7XG59XG5leHBvcnQgZnVuY3Rpb24gc3RlcERvd25Mb2FkKGN1cnJlbnQsIHJlc29sdmVkKSB7XG4gICAgaWYgKHJlc29sdmVkLmF2YWlsYWJsZUxvYWRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgZm9yIChsZXQgaSA9IHJlc29sdmVkLmF2YWlsYWJsZUxvYWRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICAgICAgICBpZiAocmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHNbaV0gPCBjdXJyZW50IC0gMC4wMSlcbiAgICAgICAgICAgICAgICByZXR1cm4gcmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHNbaV07XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICAgIGNvbnN0IG9ic2VydmVkUHJldiA9IGZpbmRPYnNlcnZlZE5laWdoYm9yKGN1cnJlbnQsICdkb3duJywgcmVzb2x2ZWQpO1xuICAgIGlmIChvYnNlcnZlZFByZXYgIT0gbnVsbClcbiAgICAgICAgcmV0dXJuIG9ic2VydmVkUHJldjtcbiAgICBjb25zdCByYXdQcmV2ID0gY3VycmVudCAtIHJlc29sdmVkLnN0ZXA7XG4gICAgaWYgKHJhd1ByZXYgPD0gMClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgaWYgKHJlc29sdmVkLmlzRGVjaW1hbENhYmxlU3RhY2sgfHwgaXNEZWNpbWFsQ2FibGVTdGVwKHJlc29sdmVkLnN0ZXApKSB7XG4gICAgICAgIGNvbnN0IHNuYXBwZWQgPSBzbmFwRGVjaW1hbENhYmxlUGxhdGUocmF3UHJldik7XG4gICAgICAgIHJldHVybiBzbmFwcGVkIDwgY3VycmVudCAtIDAuMDEgPyBzbmFwcGVkIDogcm91bmQxKHJhd1ByZXYpO1xuICAgIH1cbiAgICByZXR1cm4gcm91bmQyKHJhd1ByZXYpO1xufVxuZXhwb3J0IGZ1bmN0aW9uIGRlbG9hZExvYWQoY3VycmVudCwgcmVzb2x2ZWQpIHtcbiAgICBjb25zdCB0YXJnZXQgPSBjdXJyZW50ICogMC44ODtcbiAgICBpZiAocmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBsb3dlciA9IHJlc29sdmVkLmF2YWlsYWJsZUxvYWRzLmZpbHRlcih3ID0+IHcgPCBjdXJyZW50IC0gMC4wMSk7XG4gICAgICAgIGlmICghbG93ZXIubGVuZ3RoKVxuICAgICAgICAgICAgcmV0dXJuIGN1cnJlbnQ7XG4gICAgICAgIHJldHVybiBsb3dlci5yZWR1Y2UoKGJlc3QsIHcpID0+IChNYXRoLmFicyh3IC0gdGFyZ2V0KSA8IE1hdGguYWJzKGJlc3QgLSB0YXJnZXQpID8gdyA6IGJlc3QpLCBsb3dlclswXSk7XG4gICAgfVxuICAgIGlmIChyZXNvbHZlZC5zb3VyY2UgIT09ICdjb25maWd1cmVkJyAmJiByZXNvbHZlZC5vYnNlcnZlZExvYWRzICYmIHJlc29sdmVkLm9ic2VydmVkTG9hZHMubGVuZ3RoID49IDIpIHtcbiAgICAgICAgY29uc3QgbG93ZXIgPSByZXNvbHZlZC5vYnNlcnZlZExvYWRzLmZpbHRlcih3ID0+IHcgPCBjdXJyZW50IC0gMC4wMSAmJiB3ID49IGN1cnJlbnQgKiAwLjcyKTtcbiAgICAgICAgaWYgKGxvd2VyLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICAgIHJldHVybiBsb3dlci5yZWR1Y2UoKGJlc3QsIHcpID0+IChNYXRoLmFicyh3IC0gdGFyZ2V0KSA8IE1hdGguYWJzKGJlc3QgLSB0YXJnZXQpID8gdyA6IGJlc3QpLCBsb3dlclswXSk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgY29uc3Qgc3RlcHNEb3duID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZCgoY3VycmVudCAqIDAuMTIpIC8gcmVzb2x2ZWQuc3RlcCkpO1xuICAgIGNvbnN0IHJhd0NhbmRpZGF0ZSA9IGN1cnJlbnQgLSBzdGVwc0Rvd24gKiByZXNvbHZlZC5zdGVwO1xuICAgIGlmIChyYXdDYW5kaWRhdGUgPD0gMClcbiAgICAgICAgcmV0dXJuIGN1cnJlbnQ7XG4gICAgaWYgKHJlc29sdmVkLmlzRGVjaW1hbENhYmxlU3RhY2sgfHwgaXNEZWNpbWFsQ2FibGVTdGVwKHJlc29sdmVkLnN0ZXApKSB7XG4gICAgICAgIGNvbnN0IHNuYXBwZWQgPSBzbmFwRGVjaW1hbENhYmxlUGxhdGUocmF3Q2FuZGlkYXRlKTtcbiAgICAgICAgcmV0dXJuIHNuYXBwZWQgPCBjdXJyZW50IC0gMC4wMSA/IHNuYXBwZWQgOiByb3VuZDEocmF3Q2FuZGlkYXRlKTtcbiAgICB9XG4gICAgcmV0dXJuIHJvdW5kMihyYXdDYW5kaWRhdGUpO1xufVxuLyoqXG4gKiBFc3RpbWEgcmVwcyByZWFsaXN0YXMgYWwgc3ViaXIgYWwgc2lndWllbnRlIGVzY2Fsw7NuIChFcGxleSBjb25zZXJ2YWRvciksXG4gKiBhcHVudGFuZG8gYSBkZWphciB+MSBSSVIgYWwgZXN0cmVuYXIgY2FyZ2EgbnVldmEuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwcm9qZWN0TGFuZGluZ1JlcHMod2VpZ2h0LCByZXBzLCByaXIsIG5leHRXZWlnaHQpIHtcbiAgICBpZiAod2VpZ2h0IDw9IDAgfHwgbmV4dFdlaWdodCA8PSAwIHx8IHJlcHMgPD0gMClcbiAgICAgICAgcmV0dXJuIDA7XG4gICAgY29uc3QgY29uc2VydmF0aXZlUmlyID0gcmlyICE9IG51bGwgJiYgTnVtYmVyLmlzRmluaXRlKHJpcikgPyBNYXRoLm1pbihNYXRoLm1heCgwLCByaXIpLCAyKSA6IDE7XG4gICAgY29uc3QgZWZmZWN0aXZlUmVwcyA9IE1hdGgubWluKHJlcHMgKyBjb25zZXJ2YXRpdmVSaXIsIDMwKTtcbiAgICBjb25zdCBlMXJtID0gd2VpZ2h0ICogKDEgKyBlZmZlY3RpdmVSZXBzIC8gMzApO1xuICAgIGNvbnN0IG1heEF0TmV4dCA9IDMwICogKGUxcm0gLyBuZXh0V2VpZ2h0IC0gMSk7XG4gICAgcmV0dXJuIE1hdGgubWF4KDAsIE1hdGgucm91bmQobWF4QXROZXh0IC0gMSkpO1xufVxuZnVuY3Rpb24gcmVwc05lZWRlZEZvckxhbmRpbmcod2VpZ2h0LCBuZXh0V2VpZ2h0LCB0YXJnZXRMYW5kaW5nUmVwcywgaGkpIHtcbiAgICBpZiAod2VpZ2h0IDw9IDAgfHwgbmV4dFdlaWdodCA8PSAwKVxuICAgICAgICByZXR1cm4gaGkgKyAyO1xuICAgIGNvbnN0IG5lZWRlZEUxcm0gPSBuZXh0V2VpZ2h0ICogKDEgKyAodGFyZ2V0TGFuZGluZ1JlcHMgKyAxKSAvIDMwKTtcbiAgICBjb25zdCBuZWVkZWRUb3RhbFJlcHMgPSBNYXRoLmNlaWwoMzAgKiAobmVlZGVkRTFybSAvIHdlaWdodCAtIDEpKSAtIDE7XG4gICAgcmV0dXJuIE1hdGgubWF4KGhpICsgMSwgTWF0aC5taW4oaGkgKyA2LCBuZWVkZWRUb3RhbFJlcHMpKTtcbn1cbmZ1bmN0aW9uIGV4dHJhY3RXb3JraW5nU2V0cyhzZXNzaW9uLCBsbykge1xuICAgIGlmICghc2Vzc2lvbj8uc2V0cz8ubGVuZ3RoKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBwb3NpdGl2ZSA9IHNlc3Npb24uc2V0c1xuICAgICAgICAubWFwKGVmZmVjdGl2ZVdvcmtvdXRTZXQpXG4gICAgICAgIC5maWx0ZXIocyA9PiBzLndlaWdodCA+IDAgJiYgcy5yZXBzID4gMCk7XG4gICAgaWYgKCFwb3NpdGl2ZS5sZW5ndGgpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIC8vIElnbm9yYXIgc2luZ2xlcy9kb3VibGVzIGRlIGZ1ZXJ6YSBhaXNsYWRvcyAoMS0yIHJlcHMpIGN1YW5kbyBsYSBydXRpbmEgZXMgZGUgaGlwZXJ0cm9maWEgKGxvID4gMylcbiAgICAvLyB5IGV4aXN0ZW4gb3RyYXMgc2VyaWVzIGRlIHRyYWJham8gcmVhbGVzICg+PSAzIHJlcHMpXG4gICAgY29uc3Qgbm9uRWdvID0gbG8gPiAzID8gcG9zaXRpdmUuZmlsdGVyKHMgPT4gcy5yZXBzID49IDMpIDogcG9zaXRpdmU7XG4gICAgY29uc3QgYmFzZSA9IG5vbkVnby5sZW5ndGggPiAwID8gbm9uRWdvIDogcG9zaXRpdmU7XG4gICAgLy8gRmlsdHJhciBjYWxlbnRhbWllbnRvcyBvYnZpb3MgKDwgNzIlIGRlbCBwZXNvIG3DoXhpbW8gZGUgbGEgc2VzacOzbilcbiAgICBjb25zdCBtYXhXID0gTWF0aC5tYXgoLi4uYmFzZS5tYXAocyA9PiBzLndlaWdodCkpO1xuICAgIGNvbnN0IG1haW4gPSBiYXNlLmZpbHRlcihzID0+IHMud2VpZ2h0ID49IG1heFcgKiAwLjcyKTtcbiAgICBjb25zdCBwb29sID0gbWFpbi5sZW5ndGggPiAwID8gbWFpbiA6IGJhc2U7XG4gICAgLy8gU2kgaGF5IHNlcmllcyByZWFsZXMgY29uIFJJUiA8PSAzIHkgb3RyYXMgbXV5IGxpZ2VyYXMgUklSID49IDQsIGRlc2NhcnRhciBsYXMgZGUgY2FsZW50YW1pZW50b1xuICAgIGNvbnN0IGludGVuc2UgPSBwb29sLmZpbHRlcihzID0+IHMucmlyID09IG51bGwgfHwgTnVtYmVyKHMucmlyKSA8PSAzKTtcbiAgICBjb25zdCB3b3JrUG9vbCA9IGludGVuc2UubGVuZ3RoID4gMCA/IGludGVuc2UgOiBwb29sO1xuICAgIGNvbnN0IHRvcFdlaWdodCA9IE1hdGgubWF4KC4uLndvcmtQb29sLm1hcChzID0+IHMud2VpZ2h0KSk7XG4gICAgY29uc3Qgc2V0c0F0V2VpZ2h0ID0gd29ya1Bvb2wuZmlsdGVyKHMgPT4gTWF0aC5hYnMocy53ZWlnaHQgLSB0b3BXZWlnaHQpIDwgMC4wMSk7XG4gICAgY29uc3QgYmVzdFJlcHMgPSBNYXRoLm1heCguLi5zZXRzQXRXZWlnaHQubWFwKHMgPT4gcy5yZXBzKSk7XG4gICAgY29uc3QgbWluUmVwcyA9IE1hdGgubWluKC4uLnNldHNBdFdlaWdodC5tYXAocyA9PiBzLnJlcHMpKTtcbiAgICBjb25zdCByaXJzID0gc2V0c0F0V2VpZ2h0XG4gICAgICAgIC5tYXAocyA9PiAocy5yaXIgIT0gbnVsbCAmJiBOdW1iZXIuaXNGaW5pdGUoTnVtYmVyKHMucmlyKSkgPyBOdW1iZXIocy5yaXIpIDogbnVsbCkpXG4gICAgICAgIC5maWx0ZXIoKHYpID0+IHYgIT0gbnVsbCk7XG4gICAgY29uc3QgbWluUmlyID0gcmlycy5sZW5ndGggPyBNYXRoLm1pbiguLi5yaXJzKSA6IG51bGw7XG4gICAgLy8gUklSIGRlIGxhIG1lam9yIHNlcmllIGVuIHJlcHMgKHNpIGhheSBlbXBhdGUsIGVsIG3DoXMgaG9sZ2FkbylcbiAgICBjb25zdCBiZXN0U2V0cyA9IHNldHNBdFdlaWdodC5maWx0ZXIocyA9PiBzLnJlcHMgPT09IGJlc3RSZXBzKTtcbiAgICBjb25zdCBiZXN0U2V0UmlycyA9IGJlc3RTZXRzXG4gICAgICAgIC5tYXAocyA9PiAocy5yaXIgIT0gbnVsbCAmJiBOdW1iZXIuaXNGaW5pdGUoTnVtYmVyKHMucmlyKSkgPyBOdW1iZXIocy5yaXIpIDogbnVsbCkpXG4gICAgICAgIC5maWx0ZXIoKHYpID0+IHYgIT0gbnVsbCk7XG4gICAgY29uc3QgYmVzdFJpciA9IGJlc3RTZXRSaXJzLmxlbmd0aCA/IE1hdGgubWF4KC4uLmJlc3RTZXRSaXJzKSA6IG51bGw7XG4gICAgcmV0dXJuIHsgd2VpZ2h0OiByb3VuZDIodG9wV2VpZ2h0KSwgYmVzdFJlcHMsIG1pblJlcHMsIGJlc3RSaXIsIG1pblJpciwgc2V0c0F0V2VpZ2h0IH07XG59XG4vKipcbiAqIFN1Z2VyZW5jaWEgZW50cmUgc2VzaW9uZXMgYmFzYWRhIGVuIGZ1bmRhbWVudG9zIGRlIGhpcGVydHJvZmlhOlxuICogcmVzcGV0YSBlbCByYW5nbyByZWFsIGRlIGxhIHJ1dGluYSwgdXNhIGVzY2Fsb25lcyByZWFsZXMgZGUgZXF1aXBvIChpbmNsdXllbmRvXG4gKiBwbGFjYXMgb2JzZXJ2YWRhcyB5IHRvcnJlcyBlbiBsaWJyYXMpLCBwcm95ZWN0YSBlbCBhdGVycml6YWplIGRlIHJlcHMgYWwgc2lndWllbnRlXG4gKiBwZXNvIHkgY29uc2lkZXJhIGRlc2NhbnNvcy9vdXRsaWVycyBzaW4gcmVjb3J0ZXMgaXJyZWFsaXN0YXMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlSHlwZXJ0cm9waHlTdWdnZXN0aW9uKHNlc3Npb25zLCB0YXJnZXRSZXBzLCBvcHRpb25zID0ge30pIHtcbiAgICBpZiAoIXNlc3Npb25zIHx8IHNlc3Npb25zLmxlbmd0aCA9PT0gMClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgcmFuZ2UgPSBwYXJzZVJlcFJhbmdlKHRhcmdldFJlcHMpO1xuICAgIGNvbnN0IHsgbG8sIGhpIH0gPSByYW5nZTtcbiAgICBjb25zdCBwaGFzZSA9IGNsZWFuUGhhc2Uob3B0aW9ucy5waGFzZSk7XG4gICAgY29uc3QgbGF0ZXN0ID0gZXh0cmFjdFdvcmtpbmdTZXRzKHNlc3Npb25zWzBdLCBsbyk7XG4gICAgaWYgKCFsYXRlc3QpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHByZXYgPSBzZXNzaW9ucy5sZW5ndGggPj0gMiA/IGV4dHJhY3RXb3JraW5nU2V0cyhzZXNzaW9uc1sxXSwgbG8pIDogbnVsbDtcbiAgICBjb25zdCBzdGVwSW5mbyA9IHJlc29sdmVFeGVyY2lzZUxvYWRTdGVwKHtcbiAgICAgICAgbXVzY2xlR3JvdXA6IG9wdGlvbnMubXVzY2xlR3JvdXAsXG4gICAgICAgIGV4ZXJjaXNlTmFtZTogb3B0aW9ucy5leGVyY2lzZU5hbWUsXG4gICAgICAgIGNvbmZpZzogb3B0aW9ucy5jb25maWcsXG4gICAgICAgIHNlc3Npb25zLFxuICAgICAgICBjdXJyZW50V2VpZ2h0OiBsYXRlc3Qud2VpZ2h0LFxuICAgIH0pO1xuICAgIGNvbnN0IG5vd1JlZiA9IG9wdGlvbnMubm93ID8/IERhdGUubm93KCk7XG4gICAgY29uc3QgZ2FwRGF5cyA9IGRheXNCZXR3ZWVuKHNlc3Npb25zWzBdPy5kYXRlLCBub3dSZWYpO1xuICAgIGNvbnN0IHByZXZHYXBEYXlzID0gc2Vzc2lvbnMubGVuZ3RoID49IDIgPyBkYXlzQmV0d2VlbihzZXNzaW9uc1sxXT8uZGF0ZSwgbm93UmVmKSA6IG51bGw7XG4gICAgY29uc3QgbWFrZSA9ICh3ZWlnaHQsIHJlcHMsIHJhdGlvbmFsZSwgcHJvamVjdGVkTGFuZGluZ1JlcHMgPSBudWxsKSA9PiAoe1xuICAgICAgICB3ZWlnaHQ6IHJvdW5kMih3ZWlnaHQpLFxuICAgICAgICByZXBzOiBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHJlcHMpKSxcbiAgICAgICAgcmF0aW9uYWxlLFxuICAgICAgICBiYXNlZE9uOiBzZXNzaW9ucy5sZW5ndGgsXG4gICAgICAgIHBoYXNlLFxuICAgICAgICBzb3VyY2U6ICdpbnRlcicsXG4gICAgICAgIHN0ZXBVc2VkOiBzdGVwSW5mby5zdGVwLFxuICAgICAgICBzdGVwU291cmNlOiBzdGVwSW5mby5zb3VyY2UsXG4gICAgICAgIHByb2plY3RlZExhbmRpbmdSZXBzLFxuICAgIH0pO1xuICAgIC8vIDEuIERlc2NhcmdhIHBsYW5pZmljYWRhOiBiYWphIH4xMiUgYWwgZXNjYWzDs24gcmVhbCBkZWwgZXF1aXBvIChudW5jYSAuNSBrZyBmaWN0aWNpb3MpXG4gICAgaWYgKHBoYXNlID09PSAnZGVsb2FkJykge1xuICAgICAgICBjb25zdCB3ID0gZGVsb2FkTG9hZChsYXRlc3Qud2VpZ2h0LCBzdGVwSW5mbyk7XG4gICAgICAgIHJldHVybiBtYWtlKHcsIGxvLCBgU2VtYW5hIGRlIGRlc2NhcmdhOiBiYWphIGEgJHt3fSBrZyDDlyAke2xvfSByZXBzIGNvbiB0w6ljbmljYSBsaW1waWEgKFJJUiAz4oCTNCkuYCk7XG4gICAgfVxuICAgIC8vIDIuIFBhdXNhIGxhcmdhIChyZXRlbmNpw7NuIGRlIGZ1ZXJ6YSBiYXNhZGEgZW4gZXZpZGVuY2lhKTpcbiAgICAvLyAgICAtID4gNDIgZMOtYXMgKDYrIHNlbWFuYXMpOiByZXRvbWEgMSBlc2NhbMOzbiBhYmFqbyBzYWx2byBxdWUgZWwgcGFzbyBzZWEgPjIyJSBkZWwgcGVzbyBvIGxhIMO6bHRpbWEgc2VzacOzbiBoYXlhIHNpZG8gbXV5IGhvbGdhZGEgKFJJUiA+PSAzKVxuICAgIC8vICAgIC0gMTXigJM0MiBkw61hcyAoMuKAkzYgc2VtYW5hcyk6IGxhIGZ1ZXJ6YSBzZSBjb25zZXJ2YSBiaWVuOyBjb25zb2xpZGEgbWlzbW8gcGVzbyBhbnRlcyBkZSBzdWJpclxuICAgIGlmIChnYXBEYXlzICE9IG51bGwgJiYgZ2FwRGF5cyA+IDQyKSB7XG4gICAgICAgIGNvbnN0IHdhc1ZlcnlFYXN5ID0gbGF0ZXN0LmJlc3RSaXIgIT0gbnVsbCAmJiBsYXRlc3QuYmVzdFJpciA+PSAzO1xuICAgICAgICBjb25zdCBjYW5kaWRhdGVEb3duID0gd2FzVmVyeUVhc3kgPyBudWxsIDogc3RlcERvd25Mb2FkKGxhdGVzdC53ZWlnaHQsIHN0ZXBJbmZvKTtcbiAgICAgICAgY29uc3QgZHJvcFJhdGlvID0gY2FuZGlkYXRlRG93biAhPSBudWxsID8gKGxhdGVzdC53ZWlnaHQgLSBjYW5kaWRhdGVEb3duKSAvIGxhdGVzdC53ZWlnaHQgOiAxO1xuICAgICAgICBjb25zdCB3ID0gY2FuZGlkYXRlRG93biAhPSBudWxsICYmIGRyb3BSYXRpbyA8PSAwLjIyID8gY2FuZGlkYXRlRG93biA6IGxhdGVzdC53ZWlnaHQ7XG4gICAgICAgIHJldHVybiBtYWtlKHcsIGxvLCB3IDwgbGF0ZXN0LndlaWdodFxuICAgICAgICAgICAgPyBgTGxldmFzICR7Z2FwRGF5c30gZMOtYXMgc2luIHJlZ2lzdHJhciBlc3RlIGVqZXJjaWNpbzogcmV0b21hIGNvbiAke3d9IGtnIMOXICR7bG99IHJlcHMgKFJJUiAy4oCTMykgcGFyYSByZWFkYXB0YXJ0ZSBzaW4gZmF0aWdhIGV4Y2VzaXZhLmBcbiAgICAgICAgICAgIDogYExsZXZhcyAke2dhcERheXN9IGTDrWFzIHNpbiByZWdpc3RyYXIgZXN0ZSBlamVyY2ljaW86IHJldG9tYSBjb24gJHt3fSBrZyDDlyAke2xvfSByZXBzIGNvbnRyb2xhZGFzIChSSVIgMuKAkzMpLmApO1xuICAgIH1cbiAgICBpZiAoZ2FwRGF5cyAhPSBudWxsICYmIGdhcERheXMgPiAxNCkge1xuICAgICAgICBjb25zdCB0YXJnZXRSID0gTWF0aC5tYXgobG8sIE1hdGgubWluKGhpLCBsYXRlc3QuYmVzdFJlcHMpKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGF0ZXN0LndlaWdodCwgdGFyZ2V0UiwgYFBhc2Fyb24gJHtnYXBEYXlzfSBkw61hcyBkZXNkZSBsYSDDumx0aW1hIHNlc2nDs246IGNvbnNvbGlkYSAke2xhdGVzdC53ZWlnaHR9IGtnIMOXICR7dGFyZ2V0Un0gcmVwcyBhbnRlcyBkZSBzdWJpciBjYXJnYS5gKTtcbiAgICB9XG4gICAgLy8gMy4gUHJvdGVjY2nDs24gY29udHJhIGTDrWEgbWFsbyBhaXNsYWRvIChtb2xlc3RpYS9wcmlzYSk6IMO6bHRpbWEgc2VzacOzbiA+MTUlIG3DoXMgbGlnZXJhIHF1ZSBsYSBwZW7Dumx0aW1hIHJlY2llbnRlXG4gICAgaWYgKHByZXYgJiYgcHJldi53ZWlnaHQgPiAwICYmIGxhdGVzdC53ZWlnaHQgPCBwcmV2LndlaWdodCAqIDAuODUgJiYgKHByZXZHYXBEYXlzID09IG51bGwgfHwgcHJldkdhcERheXMgPD0gMTQpKSB7XG4gICAgICAgIGNvbnN0IHJlc3VtZVdlaWdodCA9IHByZXYud2VpZ2h0O1xuICAgICAgICBjb25zdCByZXN1bWVSZXBzID0gTWF0aC5tYXgobG8sIE1hdGgubWluKGhpLCBwcmV2Lm1pblJlcHMpKTtcbiAgICAgICAgcmV0dXJuIG1ha2UocmVzdW1lV2VpZ2h0LCByZXN1bWVSZXBzLCBgTGEgw7psdGltYSBzZXNpw7NuICgke2xhdGVzdC53ZWlnaHR9IGtnKSBmdWUgYXTDrXBpY2FtZW50ZSBsaWdlcmEgZnJlbnRlIGEgdHUgcmVmZXJlbmNpYSBwcmV2aWEgKCR7cHJldi53ZWlnaHR9IGtnKTogcmV0b21hICR7cmVzdW1lV2VpZ2h0fSBrZyDDlyAke3Jlc3VtZVJlcHN9IHNpIHRlIHNpZW50ZXMgcmVjdXBlcmFkby5gKTtcbiAgICB9XG4gICAgLy8gNC4gU29icmVjYXJnYSBleGNlc2l2YSBwZXJzaXN0ZW50ZTogMiBzZXNpb25lcyBzZWd1aWRhcyBkZWJham8gZGVsIHN1ZWxvIGRlbCByYW5nbyBjb24gZXNmdWVyem8gYWx0b1xuICAgIGNvbnN0IGxhdGVzdEJlbG93SGFyZCA9IGxhdGVzdC5iZXN0UmVwcyA8IGxvICYmIChsYXRlc3QubWluUmlyID09IG51bGwgfHwgbGF0ZXN0Lm1pblJpciA8PSAxKTtcbiAgICBjb25zdCBwcmV2QmVsb3dIYXJkID0gcHJldiAhPSBudWxsXG4gICAgICAgICYmIE1hdGguYWJzKHByZXYud2VpZ2h0IC0gbGF0ZXN0LndlaWdodCkgPCAwLjAxXG4gICAgICAgICYmIHByZXYuYmVzdFJlcHMgPCBsb1xuICAgICAgICAmJiAocHJldi5taW5SaXIgPT0gbnVsbCB8fCBwcmV2Lm1pblJpciA8PSAxKTtcbiAgICBpZiAobGF0ZXN0QmVsb3dIYXJkICYmIHByZXZCZWxvd0hhcmQpIHtcbiAgICAgICAgY29uc3QgZG93biA9IHN0ZXBEb3duTG9hZChsYXRlc3Qud2VpZ2h0LCBzdGVwSW5mbyk7XG4gICAgICAgIGNvbnN0IGRyb3BSYXRpbyA9IGRvd24gIT0gbnVsbCA/IChsYXRlc3Qud2VpZ2h0IC0gZG93bikgLyBsYXRlc3Qud2VpZ2h0IDogMTtcbiAgICAgICAgaWYgKGRvd24gIT0gbnVsbCAmJiBkcm9wUmF0aW8gPD0gMC4yOCkge1xuICAgICAgICAgICAgcmV0dXJuIG1ha2UoZG93biwgbG8sIGBEb3Mgc2VzaW9uZXMgc2VndWlkYXMgcG9yIGRlYmFqbyBkZSAke2xvfSByZXBzIGNvbiAke2xhdGVzdC53ZWlnaHR9IGtnOiBhanVzdGEgYSAke2Rvd259IGtnIMOXICR7bG99IHBhcmEgdm9sdmVyIGFsIHJhbmdvIGVmZWN0aXZvIGRlIGhpcGVydHJvZmlhLmApO1xuICAgICAgICB9XG4gICAgfVxuICAgIC8vIDUuIERvYmxlIFByb2dyZXNpw7NuIERpbsOhbWljYSAoaGlwZXJ0cm9maWEpOiBldmFsdWFyIGRlc2Jsb3F1ZW8gYWwgc2lndWllbnRlIGVzY2Fsw7NuIHJlYWxcbiAgICBjb25zdCBhbGxIaXRUb3AgPSBsYXRlc3Quc2V0c0F0V2VpZ2h0LmV2ZXJ5KHMgPT4gcy5yZXBzID49IGhpKTtcbiAgICBjb25zdCBhbGxBdE9yQWJvdmVGbG9vciA9IGxhdGVzdC5zZXRzQXRXZWlnaHQuZXZlcnkocyA9PiBzLnJlcHMgPj0gbG8pO1xuICAgIGNvbnN0IHRvcFNldFdpdGhSZXNlcnZlID0gbGF0ZXN0LmJlc3RSZXBzID49IGhpICYmIChsYXRlc3QuYmVzdFJpciA9PSBudWxsIHx8IGxhdGVzdC5iZXN0UmlyID49IDEpO1xuICAgIGNvbnN0IHRvcFNldEV4Y2VlZGVkID0gbGF0ZXN0LmJlc3RSZXBzID49IGhpICsgMTtcbiAgICBjb25zdCByZWFkeVRvU3RlcFVwID0gcGhhc2UgPT09ICdhY2N1bXVsYXRpb24nXG4gICAgICAgID8gKGFsbEhpdFRvcCB8fCAodG9wU2V0V2l0aFJlc2VydmUgJiYgbGF0ZXN0Lm1pblJlcHMgPj0gTWF0aC5tYXgobG8sIGhpIC0gMSkpKVxuICAgICAgICA6IHBoYXNlID09PSAnaW50ZW5zaWZpY2F0aW9uJ1xuICAgICAgICAgICAgPyAoYWxsSGl0VG9wIHx8IChsYXRlc3QuYmVzdFJlcHMgPj0gaGkgJiYgYWxsQXRPckFib3ZlRmxvb3IpKVxuICAgICAgICAgICAgOiAoYWxsSGl0VG9wIHx8IHRvcFNldEV4Y2VlZGVkIHx8ICh0b3BTZXRXaXRoUmVzZXJ2ZSAmJiBhbGxBdE9yQWJvdmVGbG9vcikpO1xuICAgIGlmIChyZWFkeVRvU3RlcFVwKSB7XG4gICAgICAgIGNvbnN0IG5leHRXZWlnaHQgPSBzdGVwVXBMb2FkKGxhdGVzdC53ZWlnaHQsIHN0ZXBJbmZvKTtcbiAgICAgICAgaWYgKG5leHRXZWlnaHQgPT0gbnVsbCkge1xuICAgICAgICAgICAgY29uc3QgbmV4dFJlcHMgPSBsYXRlc3QuYmVzdFJlcHMgKyAxO1xuICAgICAgICAgICAgcmV0dXJuIG1ha2UobGF0ZXN0LndlaWdodCwgbmV4dFJlcHMsIGBZYSBlc3TDoXMgZW4gbGEgcGxhY2EgbcOheGltYSBjb25maWd1cmFkYSAoJHtsYXRlc3Qud2VpZ2h0fSBrZyk6IHByb2dyZXNhIGEgJHtuZXh0UmVwc30gcmVwcyBvIGFncmVnYSB1bmEgc2VyaWUuYCk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QganVtcFJhdGlvID0gKG5leHRXZWlnaHQgLSBsYXRlc3Qud2VpZ2h0KSAvIGxhdGVzdC53ZWlnaHQ7XG4gICAgICAgIGNvbnN0IGxhbmRpbmcgPSBwcm9qZWN0TGFuZGluZ1JlcHMobGF0ZXN0LndlaWdodCwgbGF0ZXN0LmJlc3RSZXBzLCBsYXRlc3QuYmVzdFJpciwgbmV4dFdlaWdodCk7XG4gICAgICAgIC8vIFBhcmEgc2FsdG9zIGdyYW5kZXMgKD4xNSUsIGVqLiBwb2xlYXMgZGUgNyBrZyBlbiBwZXNvcyBiYWpvcyksIGV4aWdlIGF0ZXJyaXphciBhbCBtZW5vcyBlbiBtYXgoNSwgbG8gLSAxKVxuICAgICAgICBjb25zdCBtaW5TYWZlTGFuZGluZyA9IE1hdGgubWF4KDUsIGp1bXBSYXRpbyA+IDAuMTUgPyBsbyAtIDEgOiBsbyk7XG4gICAgICAgIGlmIChsYW5kaW5nID49IG1pblNhZmVMYW5kaW5nIHx8IGxhdGVzdC5iZXN0UmVwcyA+PSBoaSArIDYgfHwganVtcFJhdGlvIDw9IDAuMSkge1xuICAgICAgICAgICAgY29uc3Qgc3VnZ2VzdGVkUmVwcyA9IGxvID09PSBoaSA/IGxvIDogTWF0aC5tYXgobG8sIE1hdGgubWluKGhpIC0gMSwgTWF0aC5tYXgobG8sIGxhbmRpbmcpKSk7XG4gICAgICAgICAgICBjb25zdCBkZWx0YSA9IHJvdW5kMihuZXh0V2VpZ2h0IC0gbGF0ZXN0LndlaWdodCk7XG4gICAgICAgICAgICByZXR1cm4gbWFrZShuZXh0V2VpZ2h0LCBzdWdnZXN0ZWRSZXBzLCBgRG9taW5hc3RlICR7bGF0ZXN0LndlaWdodH0ga2cgw5cgJHtsYXRlc3QuYmVzdFJlcHN9OiBzdWJlICske2RlbHRhfSBrZyBhICR7bmV4dFdlaWdodH0ga2cgKGF0ZXJyaXphamUgZXN0aW1hZG8gfiR7c3VnZ2VzdGVkUmVwc30gcmVwcykuYCwgbGFuZGluZyk7XG4gICAgICAgIH1cbiAgICAgICAgLy8gRWwgc2lndWllbnRlIGVzY2Fsw7NuIGRlIGxhIG3DoXF1aW5hL3BvbGVhIGVzIGRlbWFzaWFkbyBncmFuZGUgdG9kYXbDrWEg4oaSIGV4dGVuZGVyIHJlcHMgZW4gZWwgcGVzbyBhY3R1YWxcbiAgICAgICAgY29uc3QgbmVlZGVkID0gcmVwc05lZWRlZEZvckxhbmRpbmcobGF0ZXN0LndlaWdodCwgbmV4dFdlaWdodCwgbWluU2FmZUxhbmRpbmcsIGhpKTtcbiAgICAgICAgY29uc3QgYnVtcCA9IGxhdGVzdC5iZXN0UmlyICE9IG51bGwgJiYgbGF0ZXN0LmJlc3RSaXIgPj0gMyA/IDIgOiAxO1xuICAgICAgICBjb25zdCB0YXJnZXRSID0gTWF0aC5taW4obmVlZGVkLCBNYXRoLm1heChsYXRlc3QuYmVzdFJlcHMgKyBidW1wLCBoaSArIDEpKTtcbiAgICAgICAgY29uc3QgZGVsdGEgPSByb3VuZDIobmV4dFdlaWdodCAtIGxhdGVzdC53ZWlnaHQpO1xuICAgICAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKGp1bXBSYXRpbyAqIDEwMCk7XG4gICAgICAgIHJldHVybiBtYWtlKGxhdGVzdC53ZWlnaHQsIHRhcmdldFIsIGBFbCBzaWd1aWVudGUgZXNjYWzDs24gKCR7bmV4dFdlaWdodH0ga2csICske2RlbHRhfSBrZyAvICske3BjdH0lKSBhw7puIHRlIHNhY2Fyw61hIGRlbCByYW5nbzogY29uc29saWRhICR7bGF0ZXN0LndlaWdodH0ga2cgw5cgJHt0YXJnZXRSfSByZXBzIGFudGVzIGRlIHN1YmlyLmAsIGxhbmRpbmcpO1xuICAgIH1cbiAgICAvLyA2LiBQcm9ncmVzacOzbiBkZSByZXBldGljaW9uZXMgZW4gbGEgY2FyZ2EgYWN0dWFsXG4gICAgaWYgKGxhdGVzdC5iZXN0UmVwcyA+PSBoaSAmJiAhYWxsQXRPckFib3ZlRmxvb3IpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0UiA9IE1hdGgubWluKGhpLCBNYXRoLm1heChsbywgbGF0ZXN0Lm1pblJlcHMgKyAxKSk7XG4gICAgICAgIHJldHVybiBtYWtlKGxhdGVzdC53ZWlnaHQsIHRhcmdldFIsIGBUdSBtZWpvciBzZXJpZSBsbGVnw7MgYSAke2xhdGVzdC5iZXN0UmVwc30gcmVwcywgcGVybyBiYWphc3RlIGRlICR7bG99IGVuIG90cmEgc2VyaWU6IG1hbnTDqW4gJHtsYXRlc3Qud2VpZ2h0fSBrZyB5IHN1YmUgbGFzIHNlcmllcyBwb3N0ZXJpb3JlcyBhICR7dGFyZ2V0Un0rIHJlcHMuYCk7XG4gICAgfVxuICAgIGlmIChsYXRlc3QuYmVzdFJlcHMgPCBsbykge1xuICAgICAgICBjb25zdCB0YXJnZXRSID0gTWF0aC5taW4obG8sIGxhdGVzdC5iZXN0UmVwcyArIDEpO1xuICAgICAgICByZXR1cm4gbWFrZShsYXRlc3Qud2VpZ2h0LCB0YXJnZXRSLCBgw5psdGltYSByZWZlcmVuY2lhICR7bGF0ZXN0LndlaWdodH0ga2cgw5cgJHtsYXRlc3QuYmVzdFJlcHN9IChiYWpvIGVsIHJhbmdvICR7bG994oCTJHtoaX0pOiBtYW50w6luIGVsIHBlc28geSBidXNjYSAke3RhcmdldFJ9IHJlcHMgbGltcGlhcy5gKTtcbiAgICB9XG4gICAgY29uc3QgYnVtcCA9IGxhdGVzdC5iZXN0UmlyICE9IG51bGwgJiYgbGF0ZXN0LmJlc3RSaXIgPj0gMyA/IDIgOiAxO1xuICAgIGNvbnN0IHRhcmdldFIgPSBNYXRoLm1pbihoaSwgbGF0ZXN0LmJlc3RSZXBzICsgYnVtcCk7XG4gICAgY29uc3QgcmlyTm90ZSA9IGxhdGVzdC5iZXN0UmlyICE9IG51bGwgPyBgIChSSVIgJHtsYXRlc3QuYmVzdFJpcn0pYCA6ICcnO1xuICAgIHJldHVybiBtYWtlKGxhdGVzdC53ZWlnaHQsIHRhcmdldFIsIGDDmmx0aW1hIHNlc2nDs24gJHtsYXRlc3Qud2VpZ2h0fSBrZyDDlyAke2xhdGVzdC5iZXN0UmVwc30ke3Jpck5vdGV9OiBtYW50w6luIGVsIHBlc28geSBidXNjYSAke3RhcmdldFJ9IHJlcHMuYCk7XG59XG4vKipcbiAqIEF1dG9ycmVndWxhY2nDs24gaW50cmEtc2VzacOzbiByZWFsaXN0YSBwYXJhIGhpcGVydHJvZmlhOlxuICogLSBSSVIgMCBkZW50cm8gZGVsIHJhbmdvIG1hbnRpZW5lIGVsIG1pc21vIHBlc28gKGFzdW1pZW5kbyBjYcOtZGEgbm9ybWFsIGRlIGZhdGlnYSkuXG4gKiAtIFNvbG8gY29tcGFyYSBjYcOtZGEgZGUgcmVwcy9SSVIgZW50cmUgc2VyaWVzIGRlbCBNSVNNTyBwZXNvIChudW5jYSBjb250cmEgc2VyaWVzIGRlIGFwcm94aW1hY2nDs24pLlxuICogLSBTb2xvIHN1Z2llcmUgYmFqYXIgMSBlc2NhbMOzbiByZWFsIGRlbCBhcGFyYXRvIHNpIGNhw61zdGUgY2xhcmFtZW50ZSBkZWJham8gZGUgYGxvYCBvIHRyYXMgZmF0aWdhIHNldmVyYSBhY3VtdWxhZGEuXG4gKiAtIFNpIGVtcGV6YXN0ZSBkZW1hc2lhZG8gbGlnZXJvIGVuIFNlcmllIDEgKFJJUiA+PSAzIGFsIHRlY2hvKSwgc3VnaWVyZSBjYWxpYnJhciArMSBlc2NhbMOzbiBob3kuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzdWdnZXN0SHlwZXJ0cm9waHlOZXh0U2V0KGNvbXBsZXRlZFRvZGF5LCBvcHRpb25zID0ge30pIHtcbiAgICBpZiAoIWNvbXBsZXRlZFRvZGF5IHx8IGNvbXBsZXRlZFRvZGF5Lmxlbmd0aCA9PT0gMClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgbG8gPSBvcHRpb25zLmxvID8/IDg7XG4gICAgY29uc3QgaGkgPSBvcHRpb25zLmhpID8/IDEyO1xuICAgIGNvbnN0IHBoYXNlID0gY2xlYW5QaGFzZShvcHRpb25zLnBoYXNlKTtcbiAgICBjb25zdCBwYXJzZWQgPSBjb21wbGV0ZWRUb2RheVxuICAgICAgICAubWFwKHMgPT4gKHtcbiAgICAgICAgd2VpZ2h0OiByb3VuZDIoTnVtYmVyKHMud2VpZ2h0KSB8fCAwKSxcbiAgICAgICAgcmVwczogTWF0aC5yb3VuZChOdW1iZXIocy5yZXBzKSB8fCAwKSxcbiAgICAgICAgcmlyOiBzLnJpciAhPSBudWxsICYmIHMucmlyICE9PSAnJyAmJiBOdW1iZXIuaXNGaW5pdGUoTnVtYmVyKHMucmlyKSkgPyBOdW1iZXIocy5yaXIpIDogbnVsbCxcbiAgICB9KSlcbiAgICAgICAgLmZpbHRlcihzID0+IHMud2VpZ2h0ID4gMCAmJiBzLnJlcHMgPiAwKTtcbiAgICBpZiAoIXBhcnNlZC5sZW5ndGggfHwgcGFyc2VkLnNvbWUocyA9PiBzLnJpciA9PSBudWxsKSlcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgY29uc3Qgc2V0cyA9IHBhcnNlZDtcbiAgICBjb25zdCBmaXJzdCA9IHNldHNbMF07XG4gICAgY29uc3QgbGFzdCA9IHNldHNbc2V0cy5sZW5ndGggLSAxXTtcbiAgICAvLyBNZWRpciBmYXRpZ2Egw7puaWNhbWVudGUgZW50cmUgc2VyaWVzIHJlYWxpemFkYXMgY29uIGVsIE1JU01PIHBlc28gYWN0dWFsIChubyBjb250cmEgcmFtcGFzIGRlIGNhbGVudGFtaWVudG8pXG4gICAgY29uc3Qgc2FtZVdlaWdodFNldHMgPSBzZXRzLmZpbHRlcihzID0+IE1hdGguYWJzKHMud2VpZ2h0IC0gbGFzdC53ZWlnaHQpIDwgMC4wMSk7XG4gICAgY29uc3QgZmlyc3RBdFNhbWUgPSBzYW1lV2VpZ2h0U2V0c1swXTtcbiAgICBjb25zdCByaXJEcm9wID0gc2FtZVdlaWdodFNldHMubGVuZ3RoID49IDIgPyBmaXJzdEF0U2FtZS5yaXIgLSBsYXN0LnJpciA6IDA7XG4gICAgY29uc3QgcmVwRHJvcCA9IHNhbWVXZWlnaHRTZXRzLmxlbmd0aCA+PSAyID8gZmlyc3RBdFNhbWUucmVwcyAtIGxhc3QucmVwcyA6IDA7XG4gICAgY29uc3Qgc3RlcEluZm8gPSByZXNvbHZlRXhlcmNpc2VMb2FkU3RlcCh7XG4gICAgICAgIG11c2NsZUdyb3VwOiBvcHRpb25zLm11c2NsZUdyb3VwLFxuICAgICAgICBleGVyY2lzZU5hbWU6IG9wdGlvbnMuZXhlcmNpc2VOYW1lLFxuICAgICAgICBjb25maWc6IG9wdGlvbnMuY29uZmlnLFxuICAgICAgICBzZXNzaW9uczogb3B0aW9ucy5oaXN0b3J5U2Vzc2lvbnMsXG4gICAgICAgIGN1cnJlbnRXZWlnaHQ6IGxhc3Qud2VpZ2h0LFxuICAgIH0pO1xuICAgIGNvbnN0IG1ha2UgPSAod2VpZ2h0LCByZXBzLCByYXRpb25hbGUpID0+ICh7XG4gICAgICAgIHdlaWdodDogcm91bmQyKHdlaWdodCksXG4gICAgICAgIHJlcHM6IE1hdGgubWF4KDEsIE1hdGgucm91bmQocmVwcykpLFxuICAgICAgICByYXRpb25hbGUsXG4gICAgICAgIGJhc2VkT246IHNldHMubGVuZ3RoLFxuICAgICAgICBwaGFzZSxcbiAgICAgICAgc291cmNlOiAnaW50cmEnLFxuICAgICAgICBzdGVwVXNlZDogc3RlcEluZm8uc3RlcCxcbiAgICAgICAgc3RlcFNvdXJjZTogc3RlcEluZm8uc291cmNlLFxuICAgIH0pO1xuICAgIC8vIDEuIFNlcmllIDEgY2xhcmFtZW50ZSBtdXkgbGlnZXJhIChjYWxpYnJhY2nDs24gZW4gZWwgbWlzbW8gZMOtYSlcbiAgICBpZiAoc2V0cy5sZW5ndGggPT09IDEgJiYgZmlyc3QucmlyID49IDMgJiYgZmlyc3QucmVwcyA+PSBoaSAmJiBwaGFzZSAhPT0gJ2RlbG9hZCcpIHtcbiAgICAgICAgY29uc3QgbmV4dFcgPSBzdGVwVXBMb2FkKGZpcnN0LndlaWdodCwgc3RlcEluZm8pO1xuICAgICAgICBpZiAobmV4dFcgIT0gbnVsbCkge1xuICAgICAgICAgICAgY29uc3QgbGFuZGluZyA9IHByb2plY3RMYW5kaW5nUmVwcyhmaXJzdC53ZWlnaHQsIGZpcnN0LnJlcHMsIGZpcnN0LnJpciwgbmV4dFcpO1xuICAgICAgICAgICAgaWYgKGxhbmRpbmcgPj0gbG8pIHtcbiAgICAgICAgICAgICAgICBjb25zdCB0YXJnZXRSID0gbG8gPT09IGhpID8gbG8gOiBNYXRoLm1heChsbywgTWF0aC5taW4oaGksIGxhbmRpbmcpKTtcbiAgICAgICAgICAgICAgICByZXR1cm4gbWFrZShuZXh0VywgdGFyZ2V0UiwgYFNlcmllIDEgbXV5IGPDs21vZGEgKCR7Zmlyc3Qud2VpZ2h0fSBrZyDDlyAke2ZpcnN0LnJlcHN9IGEgUklSICR7Zmlyc3QucmlyfSk6IHB1ZWRlcyBzdWJpciBhICR7bmV4dFd9IGtnIMOXICR7dGFyZ2V0Un0gaG95LmApO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIC8vIDIuIFBlc28gZXhjZXNpdm8gaG95OiBjYcOtc3RlIHBvciBkZWJham8gZGVsIG3DrW5pbW8gZGVsIHJhbmdvIChyZXBzIDwgbG8pLlxuICAgIC8vICAgIFNpIHNvbG8gZmFsdMOzIDEgcmVwIGVuIFNlcmllIDEgZGVudHJvIGRlIHpvbmEgaGlwZXJ0csOzZmljYSAoPj0gNSByZXBzKSwgbWFudMOpbiBsYSBjYXJnYTtcbiAgICAvLyAgICBzaSBjYcOtc3RlIDIrIHJlcHMgYmFqbyBgbG9gLCBiYWphc3RlIGRlIDUgcmVwcyBhbCBmYWxsbyBvIHlhIGxsZXZhcyA+PTIgc2VyaWVzIGNvcnRhcywgYmFqYSAxIGVzY2Fsw7NuIHJlYWwuXG4gICAgaWYgKGxhc3QucmVwcyA8IGxvKSB7XG4gICAgICAgIGNvbnN0IG1pc3NlZEJ5T25lSHlwZXJ0cm9waHkgPSBsYXN0LnJlcHMgPT09IGxvIC0gMSAmJiBsYXN0LnJlcHMgPj0gNSAmJiBzYW1lV2VpZ2h0U2V0cy5sZW5ndGggPT09IDE7XG4gICAgICAgIGlmIChtaXNzZWRCeU9uZUh5cGVydHJvcGh5KSB7XG4gICAgICAgICAgICByZXR1cm4gbWFrZShsYXN0LndlaWdodCwgbG8sIGBRdWVkYXN0ZSBhIDEgcmVwIGRlbCBtw61uaW1vICgke2xhc3QucmVwc30gZGUgJHtsb30pOiBtYW50w6luICR7bGFzdC53ZWlnaHR9IGtnIHkgYnVzY2EgJHtsb30gcmVwcyBsaW1waWFzLmApO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGRvd24gPSBzdGVwRG93bkxvYWQobGFzdC53ZWlnaHQsIHN0ZXBJbmZvKTtcbiAgICAgICAgY29uc3QgZHJvcFJhdGlvID0gZG93biAhPSBudWxsID8gKGxhc3Qud2VpZ2h0IC0gZG93bikgLyBsYXN0LndlaWdodCA6IDE7XG4gICAgICAgIGlmIChkb3duICE9IG51bGwgJiYgZHJvcFJhdGlvIDw9IDAuMzIpIHtcbiAgICAgICAgICAgIHJldHVybiBtYWtlKGRvd24sIGxvLCBgQmFqYXN0ZSBkZWwgcmFuZ28gKCR7bGFzdC5yZXBzfSA8ICR7bG99IHJlcHMpOiByZWR1Y2UgMSBlc2NhbMOzbiBhICR7ZG93bn0ga2cgw5cgJHtsb30gcGFyYSBtYW50ZW5lciBlc3TDrW11bG8gZWZlY3Rpdm8uYCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIGxvLCBgTWFudMOpbiAke2xhc3Qud2VpZ2h0fSBrZyB5IGFwdW50YSBhIGNvbXBsZXRhciBhbCBtZW5vcyAke2xvfSByZXBzIGxpbXBpYXMuYCk7XG4gICAgfVxuICAgIC8vIDMuIEZhdGlnYSBsb2NhbCBzZXZlcmEgYWN1bXVsYWRhICg+PTIgc2VyaWVzIGFsIE1JU01PIHBlc28sIMO6bHRpbWEgYSBSSVIgMCBlbiBlbCBsw61taXRlIGluZmVyaW9yIGNvbiBjYcOtZGEgPj0gMyByZXBzKVxuICAgIGlmIChzYW1lV2VpZ2h0U2V0cy5sZW5ndGggPj0gMiAmJiBsYXN0LnJpciA8PSAwICYmIGxhc3QucmVwcyA8PSBsbyAmJiByZXBEcm9wID49IDMpIHtcbiAgICAgICAgY29uc3QgZG93biA9IHN0ZXBEb3duTG9hZChsYXN0LndlaWdodCwgc3RlcEluZm8pO1xuICAgICAgICBjb25zdCBkcm9wUmF0aW8gPSBkb3duICE9IG51bGwgPyAobGFzdC53ZWlnaHQgLSBkb3duKSAvIGxhc3Qud2VpZ2h0IDogMTtcbiAgICAgICAgaWYgKGRvd24gIT0gbnVsbCAmJiBkcm9wUmF0aW8gPD0gMC4zMikge1xuICAgICAgICAgICAgY29uc3QgdGFyZ2V0UiA9IE1hdGgubWluKGhpLCBsbyArIDEpO1xuICAgICAgICAgICAgcmV0dXJuIG1ha2UoZG93biwgdGFyZ2V0UiwgYENhw61kYSBmdWVydGUgZGUgZmF0aWdhICgtJHtyZXBEcm9wfSByZXBzIGhhc3RhIFJJUiAwKTogYmFqYSAxIGVzY2Fsw7NuIGEgJHtkb3dufSBrZyDDlyAke3RhcmdldFJ9IHBhcmEgbm8gcGVyZGVyIGNhbGlkYWQuYCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLy8gNC4gUklSIDAgZGVudHJvIGRlbCByYW5nbzogbm9ybWFsIGVuIGhpcGVydHJvZmlhIOKGkiBtYW50ZW5lciBtaXNtbyBwZXNvLCBlc3BlcmFyIGNhw61kYSBuYXR1cmFsIGRlIH4xIHJlcFxuICAgIGlmIChsYXN0LnJpciA8PSAwKSB7XG4gICAgICAgIGNvbnN0IGV4cGVjdGVkUmVwcyA9IE1hdGgubWF4KGxvLCBsYXN0LnJlcHMgLSAxKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIGV4cGVjdGVkUmVwcywgYFNlcmllIGFsIGZhbGxvIGRlbnRybyBkZWwgcmFuZ286IG1hbnTDqW4gJHtsYXN0LndlaWdodH0ga2cgeSBidXNjYSAke2V4cGVjdGVkUmVwc30gcmVwcyBsaW1waWFzLmApO1xuICAgIH1cbiAgICAvLyA1LiBab25hIMOzcHRpbWEgZGUgaGlwZXJ0cm9maWEgKFJJUiAx4oCTMik6IHNlcmllcyByZWN0YXMgY29uc2lzdGVudGVzIGVuIGVsIG1pc21vIHBlc29cbiAgICBpZiAobGFzdC5yaXIgPT09IDEgfHwgcmlyRHJvcCA+PSAyKSB7XG4gICAgICAgIGNvbnN0IGV4cGVjdGVkUmVwcyA9IE1hdGgubWF4KGxvLCBsYXN0LnJlcHMgLSAocmlyRHJvcCA+PSAyID8gMSA6IDApKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIGV4cGVjdGVkUmVwcywgYFpvbmEgcHJvZHVjdGl2YSAoUklSICR7bGFzdC5yaXJ9KTogbWFudMOpbiAke2xhc3Qud2VpZ2h0fSBrZyB5IGFwdW50YSBhICR7ZXhwZWN0ZWRSZXBzfSByZXBzLmApO1xuICAgIH1cbiAgICBpZiAobGFzdC5yaXIgPT09IDIpIHtcbiAgICAgICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIE1hdGgubWluKGhpLCBNYXRoLm1heChsbywgbGFzdC5yZXBzKSksIGBCdWVuIGNvbnRyb2wgKFJJUiAyKTogbWFudMOpbiAke2xhc3Qud2VpZ2h0fSBrZyDDlyAke01hdGgubWluKGhpLCBNYXRoLm1heChsbywgbGFzdC5yZXBzKSl9IHJlcHMuYCk7XG4gICAgfVxuICAgIC8vIDYuIFJJUiA+PSAzIGRlbnRybyBkZWwgcmFuZ286IG1pc21vIHBlc28sIGVtcHVqYXIgKzEgcmVwIGNvbnRyb2xhZGEgaGFjaWEgZWwgdGVjaG9cbiAgICBjb25zdCBwdXNoZWQgPSBNYXRoLm1pbihoaSwgbGFzdC5yZXBzICsgMSk7XG4gICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIHB1c2hlZCwgcHVzaGVkID4gbGFzdC5yZXBzXG4gICAgICAgID8gYFNlcmllIGPDs21vZGEgKFJJUiAke2xhc3QucmlyfSk6IG1hbnTDqW4gJHtsYXN0LndlaWdodH0ga2cgeSBlbXB1amEgYSAke3B1c2hlZH0gcmVwcy5gXG4gICAgICAgIDogYEVuIGVsIHRlY2hvICgke2hpfSByZXBzKSBjb24gUklSICR7bGFzdC5yaXJ9OiBtYW50w6luICR7bGFzdC53ZWlnaHR9IGtnIMOXICR7aGl9IGhveSB5IHN1YmUgY2FyZ2EgbGEgcHLDs3hpbWEgc2VzacOzbi5gKTtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWh5cGVydHJvcGh5TG9hZGluZy5qcy5tYXAiLCIvKiogQ2l2aWwgQ0RNWCByZWFkaW5ncyBhcmUgZGlzdGluY3QgZnJvbSBlbGFwc2VkIGR1cmF0aW9ucyBhbmQgVVRDIGluc3RhbnRzLlxuICogTm8gY2xvY2sgaGVyZTogYWRhcHRlcnMgc3VwcGx5IG5vdy4gTGVnYWN5IGJvdW5kcyByZW1haW4gdGhlIHdyaXRlIHBvbGljeS4gKi9cbmV4cG9ydCBjb25zdCBUUkFJTklOR19USU1FWk9ORSA9ICdBbWVyaWNhL01leGljb19DaXR5JztcbmNvbnN0IGNpdmlsRm9ybWF0dGVyID0gbmV3IEludGwuRGF0ZVRpbWVGb3JtYXQoJ2VuLUNBJywge1xuICAgIHRpbWVab25lOiBUUkFJTklOR19USU1FWk9ORSwgeWVhcjogJ251bWVyaWMnLCBtb250aDogJzItZGlnaXQnLCBkYXk6ICcyLWRpZ2l0J1xufSk7XG5jb25zdCBvZmZzZXRGb3JtYXR0ZXIgPSBuZXcgSW50bC5EYXRlVGltZUZvcm1hdCgnZW4tVVMnLCB7IHRpbWVab25lOiBUUkFJTklOR19USU1FWk9ORSwgdGltZVpvbmVOYW1lOiAnc2hvcnRPZmZzZXQnIH0pO1xuZXhwb3J0IGZ1bmN0aW9uIHRyYWluaW5nQ2l2aWxEYXRlKGluc3RhbnQpIHtcbiAgICByZXR1cm4gY2l2aWxGb3JtYXR0ZXIuZm9ybWF0KGluc3RhbnQgaW5zdGFuY2VvZiBEYXRlID8gaW5zdGFudCA6IG5ldyBEYXRlKGluc3RhbnQpKTtcbn1cbmV4cG9ydCBmdW5jdGlvbiB0cmFpbmluZ1V0Y09mZnNldE1pbnV0ZXMoaW5zdGFudCkge1xuICAgIGNvbnN0IHBhcnQgPSBvZmZzZXRGb3JtYXR0ZXIuZm9ybWF0VG9QYXJ0cyhpbnN0YW50KS5maW5kKHAgPT4gcC50eXBlID09PSAndGltZVpvbmVOYW1lJyk/LnZhbHVlIHx8ICdHTVQtNic7XG4gICAgY29uc3QgbWF0Y2ggPSBwYXJ0Lm1hdGNoKC9HTVQoWystXSkoXFxkKykoPzo6KFxcZCspKT8vKTtcbiAgICBpZiAoIW1hdGNoKVxuICAgICAgICByZXR1cm4gLTM2MDtcbiAgICBjb25zdCBzaWduID0gbWF0Y2hbMV0gPT09ICctJyA/IC0xIDogMTtcbiAgICByZXR1cm4gc2lnbiAqIChwYXJzZUludChtYXRjaFsyXSwgMTApICogNjAgKyAobWF0Y2hbM10gPyBwYXJzZUludChtYXRjaFszXSwgMTApIDogMCkpO1xufVxuZXhwb3J0IGZ1bmN0aW9uIGNpdmlsRGF5T2ZXZWVrKGRhdGVTdHIpIHtcbiAgICByZXR1cm4gbmV3IERhdGUoYCR7ZGF0ZVN0cn1UMTI6MDA6MDBaYCkuZ2V0VVRDRGF5KCk7XG59XG5leHBvcnQgZnVuY3Rpb24gc2hpZnRUcmFpbmluZ0NpdmlsRGF0ZShkYXRlU3RyLCBkYXlzKSB7XG4gICAgaWYgKCEvXlxcZHs0fS1cXGR7Mn0tXFxkezJ9JC8udGVzdChkYXRlU3RyKSB8fCAhTnVtYmVyLmlzSW50ZWdlcihkYXlzKSlcbiAgICAgICAgdGhyb3cgbmV3IFJhbmdlRXJyb3IoJ0ludmFsaWQgY2l2aWwgZGF0ZS9kYXkgY291bnQnKTtcbiAgICBjb25zdCBhbmNob3IgPSBuZXcgRGF0ZShgJHtkYXRlU3RyfVQxMjowMDowMFpgKTtcbiAgICBpZiAoIU51bWJlci5pc0Zpbml0ZShhbmNob3IuZ2V0VGltZSgpKSB8fCBhbmNob3IudG9JU09TdHJpbmcoKS5zbGljZSgwLCAxMCkgIT09IGRhdGVTdHIpXG4gICAgICAgIHRocm93IG5ldyBSYW5nZUVycm9yKCdJbnZhbGlkIGNpdmlsIGRhdGUnKTtcbiAgICBhbmNob3Iuc2V0VVRDRGF0ZShhbmNob3IuZ2V0VVRDRGF0ZSgpICsgZGF5cyk7XG4gICAgcmV0dXJuIGFuY2hvci50b0lTT1N0cmluZygpLnNsaWNlKDAsIDEwKTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBsYXN0VHJhaW5pbmdDaXZpbERheXMobiwgaW5zdGFudCkge1xuICAgIGlmICghTnVtYmVyLmlzSW50ZWdlcihuKSB8fCBuIDwgMClcbiAgICAgICAgdGhyb3cgbmV3IFJhbmdlRXJyb3IoJ0ludmFsaWQgY2l2aWwgZGF5IGNvdW50Jyk7XG4gICAgY29uc3QgdG9kYXkgPSB0cmFpbmluZ0NpdmlsRGF0ZShpbnN0YW50KSwgZGF5cyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSBuIC0gMTsgaSA+PSAwOyBpLS0pXG4gICAgICAgIGRheXMucHVzaChzaGlmdFRyYWluaW5nQ2l2aWxEYXRlKHRvZGF5LCAtaSkpO1xuICAgIHJldHVybiBkYXlzO1xufVxuLyoqIEhpc3RvcmljYWwgcXVlcnkvd3JpdGUgY29tcGF0aWJpbGl0eS4gTWF5IGJlIHdyb25nIG9uIGEgMjMvMjUtaG91ciBkYXkuXG4gKiBEZWxpYmVyYXRlbHkgbmFtZWQsIG5ldmVyIHNpbGVudGx5IHN1YnN0aXR1dGVkIGluIG9wZXJhdGlvbnMgb3IgaGFzaGVzLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGxlZ2FjeVRyYWluaW5nRGF5Qm91bmRzKGluc3RhbnQpIHtcbiAgICBjb25zdCBkYXRlU3RyID0gdHJhaW5pbmdDaXZpbERhdGUoaW5zdGFudCksIG9mZnNldE1pbiA9IHRyYWluaW5nVXRjT2Zmc2V0TWludXRlcyhpbnN0YW50KTtcbiAgICBjb25zdCBzaWduID0gb2Zmc2V0TWluIDw9IDAgPyAnLScgOiAnKycsIGFicyA9IE1hdGguYWJzKG9mZnNldE1pbik7XG4gICAgY29uc3Qgb2Zmc2V0U3RyID0gYCR7c2lnbn0ke1N0cmluZyhNYXRoLmZsb29yKGFicyAvIDYwKSkucGFkU3RhcnQoMiwgJzAnKX06JHtTdHJpbmcoYWJzICUgNjApLnBhZFN0YXJ0KDIsICcwJyl9YDtcbiAgICBjb25zdCBzdGFydCA9IG5ldyBEYXRlKGAke2RhdGVTdHJ9VDAwOjAwOjAwJHtvZmZzZXRTdHJ9YCk7XG4gICAgcmV0dXJuIHsgc3RhcnQsIGVuZDogbmV3IERhdGUoc3RhcnQuZ2V0VGltZSgpICsgODY0MDAwMDApLCBkYXRlU3RyIH07XG59XG5mdW5jdGlvbiBjaXZpbE1pZG5pZ2h0KGRhdGVTdHIpIHtcbiAgICBjb25zdCB1dGMgPSBuZXcgRGF0ZShgJHtkYXRlU3RyfVQwMDowMDowMFpgKS5nZXRUaW1lKCk7XG4gICAgbGV0IGNhbmRpZGF0ZSA9IHV0YztcbiAgICAvLyBDRE1YIHRyYW5zaXRpb25zIG9jY3VycmVkIGFmdGVyIG1pZG5pZ2h0LiBSZXNvbHZlIG9mZnNldCBhdCBtaWRuaWdodCBpdHNlbGYsXG4gICAgLy8gaW5kZXBlbmRlbnRseSBmb3IgYm90aCBkYXRlczsgbmV2ZXIgYWRkIDI0aCB0byBhIGxvY2FsIG1pZG5pZ2h0LlxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IG5leHQgPSB1dGMgLSB0cmFpbmluZ1V0Y09mZnNldE1pbnV0ZXMobmV3IERhdGUoY2FuZGlkYXRlKSkgKiA2MDAwMDtcbiAgICAgICAgaWYgKG5leHQgPT09IGNhbmRpZGF0ZSlcbiAgICAgICAgICAgIHJldHVybiBuZXcgRGF0ZShuZXh0KTtcbiAgICAgICAgY2FuZGlkYXRlID0gbmV4dDtcbiAgICB9XG4gICAgdGhyb3cgbmV3IFJhbmdlRXJyb3IoJ0NETVggbWlkbmlnaHQgZGlkIG5vdCByZXNvbHZlJyk7XG59XG5leHBvcnQgZnVuY3Rpb24gdHJhaW5pbmdDaXZpbERheUJvdW5kcyhpbnN0YW50KSB7XG4gICAgY29uc3QgZGF0ZVN0ciA9IHRyYWluaW5nQ2l2aWxEYXRlKGluc3RhbnQpO1xuICAgIHJldHVybiB7IHN0YXJ0OiBjaXZpbE1pZG5pZ2h0KGRhdGVTdHIpLCBlbmQ6IGNpdmlsTWlkbmlnaHQoc2hpZnRUcmFpbmluZ0NpdmlsRGF0ZShkYXRlU3RyLCAxKSksIGRhdGVTdHIgfTtcbn1cbi8qKiBNb25kYXkuLlN1bmRheSBib3VuZHMsIGluY2x1ZGluZyBTdW5kYXlzIGFuZCB5ZWFyL21vbnRoIGNyb3NzaW5ncy4gKi9cbmV4cG9ydCBmdW5jdGlvbiB0cmFpbmluZ0NpdmlsV2VlayhpbnN0YW50KSB7XG4gICAgY29uc3QgZGF0ZVN0ciA9IHRyYWluaW5nQ2l2aWxEYXRlKGluc3RhbnQpLCB3ZWVrZGF5ID0gY2l2aWxEYXlPZldlZWsoZGF0ZVN0cik7XG4gICAgY29uc3Qgc3RhcnREYXkgPSBzaGlmdFRyYWluaW5nQ2l2aWxEYXRlKGRhdGVTdHIsIC0oKHdlZWtkYXkgKyA2KSAlIDcpKTtcbiAgICByZXR1cm4geyBzdGFydERheSwgZW5kRGF5RXhjbHVzaXZlOiBzaGlmdFRyYWluaW5nQ2l2aWxEYXRlKHN0YXJ0RGF5LCA3KSB9O1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9Y2FsZW5kYXIuanMubWFwIiwiZnVuY3Rpb24gYWRkVHJhaW5pbmdMb2FkKHRvdGFsLCBzLCBwb2xpY3kpIHtcbiAgICBjb25zdCBwZGYgPSBwb2xpY3kgPT09ICdsZWdhY3ktcGRmLXplcm8tZmFsbGJhY2snO1xuICAgIGNvbnN0IHcgPSBwZGYgPyBOdW1iZXIocy53ZWlnaHQpIHx8IDAgOiBOdW1iZXIocy53ZWlnaHQgfHwgMCk7XG4gICAgY29uc3QgciA9IHBkZiA/IE51bWJlcihzLnJlcHMpIHx8IDAgOiBOdW1iZXIocy5yZXBzIHx8IDApO1xuICAgIHRvdGFsICs9IHcgKiByO1xuICAgIGlmIChwb2xpY3kgPT09ICdyZWNvcmRlZC1zaWRlcycpIHtcbiAgICAgICAgdG90YWwgKz0gTnVtYmVyKHMud2VpZ2h0UmlnaHQgfHwgMCkgKiBOdW1iZXIocy5yZXBzUmlnaHQgfHwgMCk7XG4gICAgfVxuICAgIGVsc2UgaWYgKHBvbGljeSAhPT0gJ2xlZnQtb25seScgJiYgKHMud2VpZ2h0UmlnaHQgIT0gbnVsbCB8fCBzLnJlcHNSaWdodCAhPSBudWxsKSkge1xuICAgICAgICB0b3RhbCArPSBwZGYgPyAoTnVtYmVyKHMud2VpZ2h0UmlnaHQpIHx8IHcpICogKE51bWJlcihzLnJlcHNSaWdodCkgfHwgcilcbiAgICAgICAgICAgIDogTnVtYmVyKHMud2VpZ2h0UmlnaHQgPz8gcy53ZWlnaHQgPz8gMCkgKiBOdW1iZXIocy5yZXBzUmlnaHQgPz8gcy5yZXBzID8/IDApO1xuICAgIH1cbiAgICByZXR1cm4gdG90YWw7XG59XG5leHBvcnQgZnVuY3Rpb24gdHJhaW5pbmdMb2FkVm9sdW1lKHNldHMsIHBvbGljeSkge1xuICAgIGxldCB0b3RhbCA9IDA7XG4gICAgZm9yIChjb25zdCBzIG9mIHNldHMpXG4gICAgICAgIHRvdGFsID0gYWRkVHJhaW5pbmdMb2FkKHRvdGFsLCBzLCBwb2xpY3kpO1xuICAgIHJldHVybiB0b3RhbDtcbn1cbmV4cG9ydCBmdW5jdGlvbiB0cmFpbmluZ1Nlc3Npb25Mb2FkU3VtbWFyeShzZXNzaW9ucykge1xuICAgIC8vIEtlZXAgc2VxdWVudGlhbCBhZGRpdGlvbiBhY3Jvc3Mgc2Vzc2lvbnMgKGRvIG5vdCBzdW0gcGVyLXNlc3Npb24gc3VidG90YWxzKS5cbiAgICBsZXQgdG90YWwgPSAwLCBzZXRzID0gMDtcbiAgICBmb3IgKGNvbnN0IHNlc3Npb24gb2Ygc2Vzc2lvbnMpXG4gICAgICAgIGZvciAoY29uc3QgcyBvZiBzZXNzaW9uLnNldHMgfHwgW10pIHtcbiAgICAgICAgICAgIHRvdGFsID0gYWRkVHJhaW5pbmdMb2FkKHRvdGFsLCBzLCAnaW5oZXJpdC1taXNzaW5nLXJpZ2h0Jyk7XG4gICAgICAgICAgICBzZXRzKys7XG4gICAgICAgIH1cbiAgICByZXR1cm4geyB2b2x1bWU6IHRvdGFsLCBzZXRzIH07XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD12b2x1bWUuanMubWFwIiwiZXhwb3J0IGZ1bmN0aW9uIGdldEFjdGl2ZVRyYWluaW5nQmxvY2soYmxvY2tzKSB7XG4gICAgY29uc3Qgc3RhcnRlZCA9IChibG9ja3MgfHwgW10pLmZpbHRlcihiID0+IGIuc3RhcnRlZEF0ICE9IG51bGwpO1xuICAgIGlmICghc3RhcnRlZC5sZW5ndGgpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIHJldHVybiBzdGFydGVkLnJlZHVjZSgobGF0ZXN0LCBiKSA9PiAoYi5zdGFydGVkQXQgJiYgbGF0ZXN0LnN0YXJ0ZWRBdCAmJiBiLnN0YXJ0ZWRBdC5nZXRUaW1lKCkgPiBsYXRlc3Quc3RhcnRlZEF0LmdldFRpbWUoKSA/IGIgOiBsYXRlc3QpLCBzdGFydGVkWzBdKTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBlbGFwc2VkV2Vla0luQmxvY2soYmxvY2ssIG5vdykge1xuICAgIGlmICghYmxvY2s/LnN0YXJ0ZWRBdClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgZGF5c1NpbmNlID0gTWF0aC5mbG9vcigobm93LmdldFRpbWUoKSAtIGJsb2NrLnN0YXJ0ZWRBdC5nZXRUaW1lKCkpIC8gODY0MDAwMDApO1xuICAgIHJldHVybiBNYXRoLmZsb29yKGRheXNTaW5jZSAvIDcpICsgMTtcbn1cbmV4cG9ydCBmdW5jdGlvbiByb3V0aW5lUGhhc2VTdGF0dXNBdChyb3V0aW5lLCBub3cpIHtcbiAgICBjb25zdCBhY3RpdmVCbG9jayA9IGdldEFjdGl2ZVRyYWluaW5nQmxvY2socm91dGluZS5ibG9ja3MgfHwgW10pO1xuICAgIGlmIChhY3RpdmVCbG9jaylcbiAgICAgICAgcmV0dXJuIHsgaXNEZWxvYWQ6IGFjdGl2ZUJsb2NrLnBoYXNlID09PSAnZGVsb2FkJywgc291cmNlOiAnYmxvY2snLCBwaGFzZTogYWN0aXZlQmxvY2sucGhhc2UsIGJsb2NrOiBhY3RpdmVCbG9jayB9O1xuICAgIGlmIChyb3V0aW5lLmFkYXB0aXZlRGVsb2FkVW50aWwgJiYgcm91dGluZS5hZGFwdGl2ZURlbG9hZFVudGlsLmdldFRpbWUoKSA+IG5vdy5nZXRUaW1lKCkpIHtcbiAgICAgICAgcmV0dXJuIHsgaXNEZWxvYWQ6IHRydWUsIHNvdXJjZTogJ2FkYXB0aXZlJywgcGhhc2U6ICdkZWxvYWQnLCB1bnRpbDogcm91dGluZS5hZGFwdGl2ZURlbG9hZFVudGlsIH07XG4gICAgfVxuICAgIHJldHVybiB7IGlzRGVsb2FkOiBmYWxzZSwgc291cmNlOiBudWxsLCBwaGFzZTogbnVsbCB9O1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9bWVzb2N5Y2xlcy5qcy5tYXAiLCJjb25zdCBTVE9QV09SRFMgPSBuZXcgU2V0KFsnZGUnLCAnZGVsJywgJ2xhJywgJ2VsJywgJ2xvcycsICdsYXMnLCAnZW4nLCAnbycsICd1JywgJ3knLCAnYScsICdjb24nLCAnYWwnLCAncGFyYScsICd1bmEnLCAndW4nXSk7XG4vLyBHcnVwb3MgbXVzY3VsYXJlczogY3VhbmRvIGFwYXJlY2VuIEVOVFJFIFBBUsOJTlRFU0lTIHNvbiB1bmEgYWNsYXJhY2nDs25cbi8vIHJlZHVuZGFudGUgKFwiY3VybCBtYXJ0aWxsbyAoYsOtY2VwcylcIikgeSBkZWJlbiBpZ25vcmFyc2UuIEZ1ZXJhIGRlIHBhcsOpbnRlc2lzXG4vLyBzw60gcHVlZGVuIHNlciBwYXJ0ZSBkZWwgbm9tYnJlIChcImN1cmwgZmVtb3JhbFwiKSwgYXPDrSBxdWUgTk8gc2UgdG9jYW4gYWjDrS5cbmNvbnN0IE1VU0NMRV9XT1JEUyA9IG5ldyBTZXQoW1xuICAgICdiaWNlcHMnLCAndHJpY2VwcycsICdwZWNobycsICdwZWN0b3JhbCcsICdwZWN0b3JhbGVzJywgJ2VzcGFsZGEnLCAnZG9yc2FsJywgJ2RvcnNhbGVzJyxcbiAgICAnaG9tYnJvJywgJ2hvbWJyb3MnLCAnZGVsdG9pZGVzJywgJ3BpZXJuYScsICdwaWVybmFzJywgJ2N1YWRyaWNlcHMnLCAnY3VhZHJpY2VwJyxcbiAgICAnZmVtb3JhbCcsICdmZW1vcmFsZXMnLCAnZ2x1dGVvJywgJ2dsdXRlb3MnLCAnZ2VtZWxvJywgJ2dlbWVsb3MnLCAncGFudG9ycmlsbGEnLCAncGFudG9ycmlsbGFzJyxcbiAgICAnY29yZScsICdhYmRvbWVuJywgJ2FiZG9taW5hbGVzJywgJ2FicycsICd0cmFwZWNpbycsICd0cmFwZWNpb3MnLCAnYW50ZWJyYXpvJywgJ2FudGVicmF6b3MnLFxuICAgICdhZHVjdG9yJywgJ2FkdWN0b3JlcycsICdhYmR1Y3RvcicsICdhYmR1Y3RvcmVzJyxcbl0pO1xuLy8gUXVpdGEgbG9zIHBhcsOpbnRlc2lzIGN1eW8gY29udGVuaWRvIGVzIHNvbG8gdW4gZ3J1cG8gbXVzY3VsYXIgKGFjbGFyYWNpw7NuKS5cbi8vIEVsIHJlc3RvIGRlIHBhcsOpbnRlc2lzIChlcXVpcGFtaWVudG8sIHZhcmlhbnRlKSBzZSBjb25zZXJ2YSBzaW4gbG9zIHPDrW1ib2xvcy5cbmZ1bmN0aW9uIHN0cmlwTXVzY2xlUGFyZW50aGV0aWNhbHMocykge1xuICAgIHJldHVybiBzLnJlcGxhY2UoL1xcKChbXildKilcXCkvZywgKF8sIGlubmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHdvcmRzID0gaW5uZXIudG9Mb3dlckNhc2UoKS5ub3JtYWxpemUoJ05GRCcpLnJlcGxhY2UoL1vMgC3Nr10vZywgJycpXG4gICAgICAgICAgICAuc3BsaXQoL1tcXHMsL10rLykuZmlsdGVyKEJvb2xlYW4pO1xuICAgICAgICBjb25zdCBhbGxNdXNjbGUgPSB3b3Jkcy5sZW5ndGggPiAwICYmIHdvcmRzLmV2ZXJ5KHcgPT4gTVVTQ0xFX1dPUkRTLmhhcyh3KSk7XG4gICAgICAgIHJldHVybiBhbGxNdXNjbGUgPyAnICcgOiBgICR7aW5uZXJ9IGA7XG4gICAgfSk7XG59XG4vLyBTaW7Ds25pbW9zIC8gYWJyZXZpYXR1cmFzIC8gcGx1cmFsZXMg4oaSIGZvcm1hIGNhbsOzbmljYS4gQ29uc2VydmFkb3IgYSBwcm9ww7NzaXRvLlxuY29uc3QgU1lOT05ZTVMgPSB7XG4gICAgZWxldjogJ2VsZXZhY2lvbicsIGVsZXZhY2lvbmVzOiAnZWxldmFjaW9uJywgZWxldmFjaW9uOiAnZWxldmFjaW9uJyxcbiAgICBsYXRlcmFsOiAnbGF0ZXJhbCcsIGxhdGVyYWxlczogJ2xhdGVyYWwnLCBsYXQ6ICdsYXRlcmFsJyxcbiAgICBleHQ6ICdleHRlbnNpb24nLCBleHRlbnNpb246ICdleHRlbnNpb24nLCBleHRlbnNpb25lczogJ2V4dGVuc2lvbicsXG4gICAgZmxleDogJ2ZsZXhpb24nLCBmbGV4aW9uOiAnZmxleGlvbicsIGZsZXhpb25lczogJ2ZsZXhpb24nLFxuICAgIGN1cmxzOiAnY3VybCcsIGN1cmw6ICdjdXJsJyxcbiAgICBjcnVjZTogJ2NydWNlJywgY3J1Y2VzOiAnY3J1Y2UnLFxuICAgIG1hcTogJ21hcXVpbmEnLCBtYXF1aW5hOiAnbWFxdWluYScsXG4gICAgbWFuY3Vlcm5hOiAnbWFuY3Vlcm5hJywgbWFuY3Vlcm5hczogJ21hbmN1ZXJuYScsXG4gICAgcG9zdDogJ3Bvc3RlcmlvcicsIHBvc3RlcmlvcjogJ3Bvc3RlcmlvcicsXG4gICAgYW50OiAnYW50ZXJpb3InLCBhbnRlcmlvcjogJ2FudGVyaW9yJyxcbiAgICB1bmlsYXQ6ICd1bmlsYXRlcmFsJywgdW5pbGF0ZXJhbDogJ3VuaWxhdGVyYWwnLFxuICAgIGJpbGF0OiAnYmlsYXRlcmFsJywgYmlsYXRlcmFsOiAnYmlsYXRlcmFsJyxcbiAgICBwaWVybmE6ICdwaWVybmEnLCBwaWVybmFzOiAncGllcm5hJyxcbiAgICBpbnZlcnNvOiAnaW52ZXJzbycsIGludmVyc29zOiAnaW52ZXJzbycsXG4gICAgc2VudGFkbzogJ3NlbnRhZG8nLCBzZW50YWRhOiAnc2VudGFkbycsXG59O1xuLy8gTm9ybWFsaXphY2nDs24gbGlnZXJhIHBhcmEgbW9zdHJhci9jb21wYXJhciBkZSBmb3JtYSBiw6FzaWNhOlxuLy8gbWluw7pzY3VsYXMsIHNpbiB0aWxkZXMsIHNpbiBwcmVmaWpvIGRlIG9yZGVuIChcIkExLlwiLCBcIjEpXCIpLCBwdW50dWFjacOzbiDihpIgZXNwYWNpby5cbmV4cG9ydCBmdW5jdGlvbiBub3JtYWxpemVFeGVyY2lzZU5hbWUobmFtZSkge1xuICAgIHJldHVybiBzdHJpcE11c2NsZVBhcmVudGhldGljYWxzKG5hbWUgfHwgJycpXG4gICAgICAgIC50b0xvd2VyQ2FzZSgpXG4gICAgICAgIC5ub3JtYWxpemUoJ05GRCcpLnJlcGxhY2UoL1vMgC3Nr10vZywgJycpIC8vIHF1aXRhIHRpbGRlc1xuICAgICAgICAucmVwbGFjZSgvXlthLXpdP1xcZCtbLik6XFwtXFxzXSsvaSwgJycpIC8vIHByZWZpam8gZGUgb3JkZW46IFwiYTEuXCIsIFwiMSlcIiwgXCIzIC0gXCJcbiAgICAgICAgLnJlcGxhY2UoL1soKSdcIsK0YC4sOy9dL2csICcgJykgLy8gcHVudHVhY2nDs24g4oaSIGVzcGFjaW9cbiAgICAgICAgLnJlcGxhY2UoL1xccysvZywgJyAnKVxuICAgICAgICAudHJpbSgpO1xufVxuLy8gQ2xhdmUgY2Fuw7NuaWNhIHJvYnVzdGEgcGFyYSBBR1JVUEFSIHZhcmlhbnRlcyBkZWwgbWlzbW8gZWplcmNpY2lvLlxuLy8gUXVpdGEgcmVsbGVubyB5IHVuaWZpY2Egc2luw7NuaW1vcy9wbHVyYWxlcy4gTm8gcmVvcmRlbmEgdG9rZW5zIHBhcmEgbm9cbi8vIGZ1c2lvbmFyIG1vdmltaWVudG9zIGRpc3RpbnRvcyBwb3IgYWNjaWRlbnRlLlxuZXhwb3J0IGZ1bmN0aW9uIGNhbm9uaWNhbEV4ZXJjaXNlS2V5KG5hbWUpIHtcbiAgICBjb25zdCB0b2tlbnMgPSBub3JtYWxpemVFeGVyY2lzZU5hbWUobmFtZSlcbiAgICAgICAgLnNwbGl0KCcgJylcbiAgICAgICAgLmZpbHRlcih0ID0+IHQgJiYgIVNUT1BXT1JEUy5oYXModCkpXG4gICAgICAgIC5tYXAodCA9PiBTWU5PTllNU1t0XSB8fCB0KTtcbiAgICByZXR1cm4gdG9rZW5zLmpvaW4oJyAnKTtcbn1cbi8vIMK/U29uIGVsIG1pc21vIGVqZXJjaWNpbyAocG9yIG5vbWJyZSk/XG5leHBvcnQgZnVuY3Rpb24gaXNTYW1lRXhlcmNpc2UoYSwgYikge1xuICAgIHJldHVybiBjYW5vbmljYWxFeGVyY2lzZUtleShhKSA9PT0gY2Fub25pY2FsRXhlcmNpc2VLZXkoYik7XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD1leGVyY2lzZUlkZW50aXR5LmpzLm1hcCIsImltcG9ydCB7IGNhbm9uaWNhbEV4ZXJjaXNlS2V5IH0gZnJvbSAnLi9leGVyY2lzZUlkZW50aXR5LmpzJztcbmltcG9ydCB7IGNhcHBlZEVwbGV5MVJNIGFzIGVwbGV5MVJNIH0gZnJvbSAnLi9wZXJmb3JtYW5jZS5qcyc7XG5pbXBvcnQgeyBwZXJzb25hbFJlY29yZEVwbGV5MVJNIH0gZnJvbSAnLi9wZXJzb25hbFJlY29yZHMuanMnO1xuaW1wb3J0IHsgZWZmZWN0aXZlV29ya291dFNldCB9IGZyb20gJy4vc21hcnRMb2FkaW5nLmpzJztcbmltcG9ydCB7IHRyYWluaW5nQ2l2aWxEYXRlIH0gZnJvbSAnLi9jYWxlbmRhci5qcyc7XG5mdW5jdGlvbiBlZmZlY3RpdmVTZXQoc2V0KSB7XG4gICAgY29uc3QgdyA9IHBhcnNlRmxvYXQoYCR7c2V0LndlaWdodH1gKTtcbiAgICBjb25zdCByID0gcGFyc2VJbnQoYCR7c2V0LnJlcHN9YCk7XG4gICAgaWYgKCF3IHx8ICFyKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBoYXNSaWdodCA9IHNldC53ZWlnaHRSaWdodCAhPSBudWxsIHx8IHNldC5yZXBzUmlnaHQgIT0gbnVsbDtcbiAgICBjb25zdCB3ZWlnaHQgPSBoYXNSaWdodCA/IE1hdGgubWluKHcsIHBhcnNlRmxvYXQoYCR7c2V0LndlaWdodFJpZ2h0ID8/IHd9YCkpIDogdztcbiAgICBjb25zdCByZXBzID0gaGFzUmlnaHQgPyBNYXRoLm1pbihyLCBwYXJzZUludChgJHtzZXQucmVwc1JpZ2h0ID8/IHJ9YCkpIDogcjtcbiAgICByZXR1cm4geyB3ZWlnaHQsIHJlcHMgfTtcbn1cbi8vIEFncnVwYSBlbCBoaXN0b3JpYWwgZGUgd29ya291dHMgcG9yIGVqZXJjaWNpbyBDQU7Dk05JQ08gKGNvbnNvbGlkYW5kbyB2YXJpYW50ZXNcbi8vIGRlIG5vbWJyZSkuIERldnVlbHZlIHVuIE1hcDogY2xhdmUgY2Fuw7NuaWNhIC0+IHsgbmFtZXMsIG11c2NsZUdyb3VwLCBzZXNzaW9ucyB9XG4vLyBkb25kZSBzZXNzaW9ucyA9IFt7IGRhdGUsIGJlc3QxUk0sIHdlaWdodCwgcmVwcyB9XSBvcmRlbmFkYXMgcG9yIGZlY2hhIChhc2MpLlxuLy8gVW5hIFwic2VzacOzblwiIGVzIHVuIGTDrWEgbG9jYWwgZGlzdGludG8gKG5vIHNlIHBhcnRlIHVuYSBzZXNpw7NuIG5vY3R1cm5hIGVuIGRvcykuXG5leHBvcnQgZnVuY3Rpb24gZ3JvdXBUcmFpbmluZ0hpc3RvcnkoaGlzdG9yeSwgZGF5S2V5KSB7XG4gICAgY29uc3QgcGVuZGluZyA9IG5ldyBNYXAoKTtcbiAgICAoaGlzdG9yeSB8fCBbXSkuZm9yRWFjaCh3b3Jrb3V0ID0+IHtcbiAgICAgICAgY29uc3QgcmF3TmFtZSA9IHdvcmtvdXQuZXhlcmNpc2U/Lm5hbWU7XG4gICAgICAgIGlmICghcmF3TmFtZSlcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgY29uc3Qga2V5ID0gY2Fub25pY2FsRXhlcmNpc2VLZXkocmF3TmFtZSk7XG4gICAgICAgIGlmICgha2V5KVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICBsZXQgZyA9IHBlbmRpbmcuZ2V0KGtleSk7XG4gICAgICAgIGlmICghZykge1xuICAgICAgICAgICAgZyA9IHsgbmFtZXM6IG5ldyBTZXQoKSwgbXVzY2xlR3JvdXA6IG51bGwsIGJ5RGF0ZToge30gfTtcbiAgICAgICAgICAgIHBlbmRpbmcuc2V0KGtleSwgZyk7XG4gICAgICAgIH1cbiAgICAgICAgZy5uYW1lcy5hZGQocmF3TmFtZSk7XG4gICAgICAgIGlmICghZy5tdXNjbGVHcm91cCAmJiB3b3Jrb3V0LmV4ZXJjaXNlPy5tdXNjbGVHcm91cClcbiAgICAgICAgICAgIGcubXVzY2xlR3JvdXAgPSB3b3Jrb3V0LmV4ZXJjaXNlLm11c2NsZUdyb3VwO1xuICAgICAgICBjb25zdCBkYXRlS2V5ID0gZGF5S2V5KHdvcmtvdXQuZGF0ZSk7XG4gICAgICAgICh3b3Jrb3V0LnNldHMgfHwgW10pLmZvckVhY2goc2V0ID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGVmZiA9IGVmZmVjdGl2ZVNldChzZXQpO1xuICAgICAgICAgICAgaWYgKCFlZmYpXG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgKGcuYnlEYXRlW2RhdGVLZXldIHx8IChnLmJ5RGF0ZVtkYXRlS2V5XSA9IFtdKSkucHVzaChlZmYpO1xuICAgICAgICB9KTtcbiAgICB9KTtcbiAgICBjb25zdCBncm91cHMgPSBuZXcgTWFwKCk7XG4gICAgZm9yIChjb25zdCBba2V5LCBnXSBvZiBwZW5kaW5nKSB7XG4gICAgICAgIGNvbnN0IHNlc3Npb25zID0gT2JqZWN0LmtleXMoZy5ieURhdGUpLnNvcnQoKS5tYXAoZGF0ZUtleSA9PiB7XG4gICAgICAgICAgICBjb25zdCBzZXRzID0gZy5ieURhdGVbZGF0ZUtleV07XG4gICAgICAgICAgICBsZXQgYmVzdCA9IHsgd2VpZ2h0OiAwLCByZXBzOiAwLCBybTogMCB9O1xuICAgICAgICAgICAgZm9yIChjb25zdCBzIG9mIHNldHMpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBybSA9IGVwbGV5MVJNKHMud2VpZ2h0LCBzLnJlcHMpO1xuICAgICAgICAgICAgICAgIGlmIChybSA+IGJlc3Qucm0pXG4gICAgICAgICAgICAgICAgICAgIGJlc3QgPSB7IHdlaWdodDogcy53ZWlnaHQsIHJlcHM6IHMucmVwcywgcm0gfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiB7IGRhdGU6IGRhdGVLZXksIGJlc3QxUk06IGJlc3Qucm0sIHdlaWdodDogYmVzdC53ZWlnaHQsIHJlcHM6IGJlc3QucmVwcywgc2V0cyB9O1xuICAgICAgICB9KTtcbiAgICAgICAgZ3JvdXBzLnNldChrZXksIHsgbmFtZXM6IGcubmFtZXMsIG11c2NsZUdyb3VwOiBnLm11c2NsZUdyb3VwLCBzZXNzaW9ucyB9KTtcbiAgICB9XG4gICAgcmV0dXJuIGdyb3Vwcztcbn1cbi8vIDFSTSBcImFjdHVhbFwiIHJvYnVzdG86IGVsIG1lam9yIGRlIGxhcyDDumx0aW1hcyBOIHNlc2lvbmVzIChldml0YSBxdWUgdW4gbWFsIGTDrWFcbi8vIGh1bmRhIGVsIHB1bnRvIGRlIHBhcnRpZGEgbyBxdWUgdW4gcGljbyBhbnRpZ3VvIGxvIGluZmxlKS4gw5pzYWxvIHBhcmEgdGVuZGVuY2lhc1xuLy8gZ2VuZXJhbGVzIChwLiBlai4gbGEgcGVuZGllbnRlIGRlIHByb2dyZXNvKTsgcGFyYSBqdXpnYXIgc2kgc2UgQ1VNUExJw5MgdW5hIG1ldGFcbi8vIGNvbmNyZXRhIHVzYSBiZXN0T25lUmVwTWF4Rm9yVGFyZ2V0LCBxdWUgZXMgbcOhcyBjb25zZXJ2YWRvci5cbmV4cG9ydCBmdW5jdGlvbiBiZXN0MVJNUmVjZW50KHNlc3Npb25zLCBuID0gMykge1xuICAgIGlmICghc2Vzc2lvbnMgfHwgIXNlc3Npb25zLmxlbmd0aClcbiAgICAgICAgcmV0dXJuIDA7XG4gICAgY29uc3QgcmVjZW50ID0gc2Vzc2lvbnMuc2xpY2UoLW4pO1xuICAgIHJldHVybiBNYXRoLm1heCgwLCAuLi5yZWNlbnQubWFwKHMgPT4gcy5iZXN0MVJNIHx8IDApKTtcbn1cbi8vIDFSTSBcImNlcmNhbm8gYSBsYSBtZXRhXCI6IGVsIG1lam9yIEVwbGV5IGVudHJlIHNlcmllcyBjb24gcmVwcyA8PSB0YXJnZXRSZXBzICsgMSxcbi8vIGRlIGxhcyDDumx0aW1hcyBOIHNlc2lvbmVzIHF1ZSBTw40gdGVuZ2FuIHVuYSBzZXJpZSBhc8OtIGRlIGNlcmNhbmEgYWwgb2JqZXRpdm8uXG4vL1xuLy8gUG9yIHF1w6k6IGVsIEVwbGV5IGRlIHVuYSBzZXJpZSBzdWJtw6F4aW1hIGRlIG11Y2hhcyByZXBzIChwLiBlai4gMTAwa2cgeDcpIHB1ZWRlXG4vLyBzdXBlcmFyIGVuIHRlb3LDrWEgZWwgZGUgdW4gaW50ZW50byByZWFsIGNlcmNhbm8gYWwgbcOheGltbyAocC4gZWouIDExNWtnIHgxIHJlYWwsXG4vLyBhIFJQRSAxMCkgc29sbyBwb3JxdWUgbGEgZsOzcm11bGEgZXh0cmFwb2xhIG11Y2hvIG3DoXMgbGVqb3MuIFNpIGVzYSBzZXJpZSBkZSA3XG4vLyByZXBzIG9jdXJyacOzIGVsIG1pc21vIGTDrWEgcXVlIHVuIGludGVudG8gcmVhbCBkZSAxIHJlcCwgdG9tYXIgXCJlbCBtZWpvciBFcGxleVxuLy8gZGVsIGTDrWFcIiBzZSBxdWVkYSBjb24gbGEgZXh0cmFwb2xhY2nDs24gZW4gdmV6IGRlbCBkYXRvIHJlYWwuIExpbWl0YXIgbGFzIHNlcmllc1xuLy8gZWxlZ2libGVzIGEgbGFzIGNlcmNhbmFzIGVuIHJlcHMgYWwgb2JqZXRpdm8gZXZpdGEgZXNlIGZhbHNvIHBvc2l0aXZvIHkgaGFjZSBxdWVcbi8vIFwiY3VtcGxpZG9cIiBzb2xvIGRlcGVuZGEgZGUgZXNmdWVyem9zIGdlbnVpbmFtZW50ZSBjZXJjYW5vcyBhIGVzYSBleGlnZW5jaWEuXG4vLyBTZXNpb25lcyBzaW4gbmluZ3VuYSBzZXJpZSBlbGVnaWJsZSBlc2UgZMOtYSBubyBjdWVudGFuIGNvbW8gZXZpZGVuY2lhIChuaSBhXG4vLyBmYXZvciBuaSBlbiBjb250cmEpIHBhcmEgZXN0YSBtZXRhLlxuZXhwb3J0IGZ1bmN0aW9uIGJlc3RPbmVSZXBNYXhGb3JUYXJnZXQoc2Vzc2lvbnMsIHRhcmdldFJlcHMsIG4gPSAzKSB7XG4gICAgaWYgKCFzZXNzaW9ucyB8fCAhc2Vzc2lvbnMubGVuZ3RoKVxuICAgICAgICByZXR1cm4gMDtcbiAgICBjb25zdCBtYXhFbGlnaWJsZVJlcHMgPSAoTnVtYmVyKHRhcmdldFJlcHMpIHx8IDEpICsgMTtcbiAgICBjb25zdCBlbGlnaWJsZSA9IFtdO1xuICAgIGZvciAoY29uc3QgcyBvZiBzZXNzaW9ucykge1xuICAgICAgICBjb25zdCBkYXlTZXRzID0gKHMuc2V0cyAmJiBzLnNldHMubGVuZ3RoKSA/IHMuc2V0cyA6IFt7IHdlaWdodDogcy53ZWlnaHQsIHJlcHM6IHMucmVwcyB9XTtcbiAgICAgICAgY29uc3QgYmVzdEVsaWdpYmxlUk0gPSBNYXRoLm1heCgwLCAuLi5kYXlTZXRzLmZpbHRlcih4ID0+IE51bWJlcih4LnJlcHMpIDw9IG1heEVsaWdpYmxlUmVwcykubWFwKHggPT4gZXBsZXkxUk0oeC53ZWlnaHQsIHgucmVwcykpKTtcbiAgICAgICAgaWYgKGJlc3RFbGlnaWJsZVJNID4gMClcbiAgICAgICAgICAgIGVsaWdpYmxlLnB1c2goYmVzdEVsaWdpYmxlUk0pO1xuICAgIH1cbiAgICBjb25zdCByZWNlbnQgPSBlbGlnaWJsZS5zbGljZSgtbik7XG4gICAgcmV0dXJuIHJlY2VudC5sZW5ndGggPyBNYXRoLm1heCguLi5yZWNlbnQpIDogMDtcbn1cbi8vIFBsYXRlYXU6IGxhIG1lam9yIG1hcmNhIGRlIGxhIG1pdGFkIHJlY2llbnRlIGRlIGxhIHZlbnRhbmEgbm8gU1VQRVJBIGEgbGEgZGUgbGFcbi8vIG1pdGFkIGFudGlndWEgKHVuIGVtcGF0ZSBjdWVudGEgY29tbyBlc3RhbmNhbWllbnRvLCBubyBjb21vIHByb2dyZXNvKS4gVmVudGFuYSA9XG4vLyDDumx0aW1hcyBtaW4od2luZG93U2l6ZSwgY291bnQpIHNlc2lvbmVzOyBzcGxpdCBmbG9vci9jZWlsICg2LT4zKzMsIDUtPjIrMywgNC0+MisyKS5cbi8vIFJlcXVpZXJlID49bWluU2Vzc2lvbnMgc2VzaW9uZXMgdG90YWxlcyBwYXJhIHRlbmVyIHNlw7FhbCAoc2kgbm8sIGlzUGxhdGVhdWVkPWZhbHNlKS5cbmV4cG9ydCBmdW5jdGlvbiBkZXRlY3RQbGF0ZWF1KHNlc3Npb25zLCB7IG1pblNlc3Npb25zID0gNCwgd2luZG93U2l6ZSA9IDYgfSA9IHt9KSB7XG4gICAgaWYgKCFzZXNzaW9ucyB8fCBzZXNzaW9ucy5sZW5ndGggPCBtaW5TZXNzaW9ucykge1xuICAgICAgICByZXR1cm4geyBpc1BsYXRlYXVlZDogZmFsc2UsIHNlc3Npb25zQ29uc2lkZXJlZDogc2Vzc2lvbnM/Lmxlbmd0aCB8fCAwLCBvbGRlckJlc3QxUk06IDAsIHJlY2VudEJlc3QxUk06IDAgfTtcbiAgICB9XG4gICAgY29uc3Qgc2FtcGxlV2luZG93ID0gc2Vzc2lvbnMuc2xpY2UoLU1hdGgubWluKHdpbmRvd1NpemUsIHNlc3Npb25zLmxlbmd0aCkpO1xuICAgIGNvbnN0IHNwbGl0QXQgPSBNYXRoLmZsb29yKHNhbXBsZVdpbmRvdy5sZW5ndGggLyAyKTtcbiAgICBjb25zdCBvbGRlckhhbGYgPSBzYW1wbGVXaW5kb3cuc2xpY2UoMCwgc3BsaXRBdCk7XG4gICAgY29uc3QgcmVjZW50SGFsZiA9IHNhbXBsZVdpbmRvdy5zbGljZShzcGxpdEF0KTtcbiAgICBjb25zdCBvbGRlckJlc3QxUk0gPSBNYXRoLm1heCgwLCAuLi5vbGRlckhhbGYubWFwKHMgPT4gcy5iZXN0MVJNIHx8IDApKTtcbiAgICBjb25zdCByZWNlbnRCZXN0MVJNID0gTWF0aC5tYXgoMCwgLi4ucmVjZW50SGFsZi5tYXAocyA9PiBzLmJlc3QxUk0gfHwgMCkpO1xuICAgIHJldHVybiB7XG4gICAgICAgIGlzUGxhdGVhdWVkOiByZWNlbnRCZXN0MVJNIDw9IG9sZGVyQmVzdDFSTSxcbiAgICAgICAgc2Vzc2lvbnNDb25zaWRlcmVkOiBzYW1wbGVXaW5kb3cubGVuZ3RoLFxuICAgICAgICBvbGRlckJlc3QxUk0sXG4gICAgICAgIHJlY2VudEJlc3QxUk1cbiAgICB9O1xufVxuLyoqIENhbGxlciBjaG9vc2VzIElEL25hbWUgZ3JvdXBpbmcgYW5kIFNRTCBzYW1wbGVXaW5kb3cuIEVtcHR5IGNpdmlsIGRheXMgYW5kXG4gKiBpbmNvbXBsZXRlIHNldHMgY291bnQgYnkgY29tcGF0aWJpbGl0eTsgdGhpcyBpcyBub3QgYSBmYXRpZ3VlIGRpYWdub3Npcy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBkZXRlY3RQbGF0ZWF1Rm9yRXhlcmNpc2Uod29ya291dExvZ3MpIHtcbiAgICBjb25zdCBieURheSA9IG5ldyBNYXAoKTtcbiAgICBmb3IgKGNvbnN0IGxvZyBvZiB3b3Jrb3V0TG9ncykge1xuICAgICAgICBjb25zdCBkYXlLZXkgPSB0cmFpbmluZ0NpdmlsRGF0ZShsb2cuZGF0ZSk7XG4gICAgICAgIGxldCBiZXN0ID0gYnlEYXkuZ2V0KGRheUtleSkgfHwgMDtcbiAgICAgICAgZm9yIChjb25zdCBzZXQgb2YgbG9nLnNldHMpIHtcbiAgICAgICAgICAgIGNvbnN0IGVmZiA9IGVmZmVjdGl2ZVdvcmtvdXRTZXQoc2V0KTtcbiAgICAgICAgICAgIGlmIChlZmYud2VpZ2h0IDw9IDAgfHwgZWZmLnJlcHMgPD0gMClcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IHJtID0gcGVyc29uYWxSZWNvcmRFcGxleTFSTShlZmYud2VpZ2h0LCBlZmYucmVwcyk7XG4gICAgICAgICAgICBpZiAocm0gPiBiZXN0KVxuICAgICAgICAgICAgICAgIGJlc3QgPSBybTtcbiAgICAgICAgfVxuICAgICAgICBieURheS5zZXQoZGF5S2V5LCBiZXN0KTtcbiAgICB9XG4gICAgY29uc3Qgc2Vzc2lvbnMgPSBbLi4uYnlEYXkua2V5cygpXS5zb3J0KCkubWFwKGRheSA9PiAoeyBiZXN0MVJNOiBieURheS5nZXQoZGF5KSB8fCAwIH0pKTtcbiAgICByZXR1cm4gZGV0ZWN0UGxhdGVhdShzZXNzaW9ucykuaXNQbGF0ZWF1ZWQ7XG59XG5leHBvcnQgZnVuY3Rpb24gbGluZWFyUmVncmVzc2lvbihkYXRhUG9pbnRzKSB7XG4gICAgaWYgKCFkYXRhUG9pbnRzIHx8IGRhdGFQb2ludHMubGVuZ3RoIDwgMilcbiAgICAgICAgcmV0dXJuIHsgc2xvcGU6IDAsIHIyOiAwIH07XG4gICAgY29uc3QgbiA9IGRhdGFQb2ludHMubGVuZ3RoO1xuICAgIGNvbnN0IHN1bVggPSBkYXRhUG9pbnRzLnJlZHVjZSgoc3VtLCBwKSA9PiBzdW0gKyBwLngsIDApO1xuICAgIGNvbnN0IHN1bVkgPSBkYXRhUG9pbnRzLnJlZHVjZSgoc3VtLCBwKSA9PiBzdW0gKyBwLnksIDApO1xuICAgIGNvbnN0IHN1bVhZID0gZGF0YVBvaW50cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgcC54ICogcC55LCAwKTtcbiAgICBjb25zdCBzdW1YMiA9IGRhdGFQb2ludHMucmVkdWNlKChzdW0sIHApID0+IHN1bSArIHAueCAqIHAueCwgMCk7XG4gICAgY29uc3QgZGVub21pbmF0b3IgPSBuICogc3VtWDIgLSBzdW1YICogc3VtWDtcbiAgICBpZiAoZGVub21pbmF0b3IgPT09IDApXG4gICAgICAgIHJldHVybiB7IHNsb3BlOiAwLCByMjogMCB9O1xuICAgIGNvbnN0IHNsb3BlID0gKG4gKiBzdW1YWSAtIHN1bVggKiBzdW1ZKSAvIGRlbm9taW5hdG9yO1xuICAgIGNvbnN0IGludGVyY2VwdCA9IChzdW1ZIC0gc2xvcGUgKiBzdW1YKSAvIG47XG4gICAgY29uc3QgeU1lYW4gPSBzdW1ZIC8gbjtcbiAgICBjb25zdCBzc1RvdGFsID0gZGF0YVBvaW50cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgTWF0aC5wb3cocC55IC0geU1lYW4sIDIpLCAwKTtcbiAgICBjb25zdCBzc1Jlc2lkdWFsID0gZGF0YVBvaW50cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgTWF0aC5wb3cocC55IC0gKHNsb3BlICogcC54ICsgaW50ZXJjZXB0KSwgMiksIDApO1xuICAgIGNvbnN0IHIyID0gc3NUb3RhbCA+IDAgPyAxIC0gKHNzUmVzaWR1YWwgLyBzc1RvdGFsKSA6IDA7XG4gICAgcmV0dXJuIHsgc2xvcGUsIHIyIH07XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD1wcm9ncmVzcy5qcy5tYXAiXSwibmFtZXMiOlsiY2FuZGlkYXRlcyIsInRhcmdldFIiLCJkZWx0YSIsImJ1bXAiLCJlcGxleTFSTSJdLCJtYXBwaW5ncyI6IkFBQU8sU0FBUyxlQUFlLEtBQUs7QUFDaEMsU0FBTyxFQUFFLE1BQU0sY0FBYyxPQUFPLEtBQUssSUFBSSxNQUFLO0FBQ3REO0FBQ08sU0FBUyxlQUFlLEtBQUs7QUFDaEMsU0FBTyxFQUFFLE1BQU0sZ0JBQWdCLE9BQU8sS0FBSyxJQUFJLE1BQUs7QUFDeEQ7QUFHTyxTQUFTLG1CQUFtQixLQUFLO0FBQ3BDLFNBQU8sT0FBTyxPQUFPLE9BQU8sZUFBZSxFQUFvQixPQUFPLElBQUcsQ0FBRSxFQUFFO0FBQ2pGO0FBQ08sU0FBUyxtQkFBbUIsS0FBSztBQUNwQyxTQUFPLE9BQU8sT0FBTyxPQUFPLGVBQWUsRUFBc0IsT0FBTyxJQUFHLENBQUUsRUFBRTtBQUNuRjtBQUdBLFNBQVMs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
