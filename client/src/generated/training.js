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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidHJhaW5pbmcuanMiLCJzb3VyY2VzIjpbIi4uLy4uLy4uL3BhY2thZ2VzL3NoYXJlZC9kaXN0L2RvbWFpbi90cmFpbmluZy9lZmZvcnQuanMiLCIuLi8uLi8uLi9wYWNrYWdlcy9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvcGVyZm9ybWFuY2UuanMiLCIuLi8uLi8uLi9wYWNrYWdlcy9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvcGVyc29uYWxSZWNvcmRzLmpzIiwiLi4vLi4vLi4vcGFja2FnZXMvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL3NtYXJ0TG9hZGluZy5qcyIsIi4uLy4uLy4uL3BhY2thZ2VzL3NoYXJlZC9kaXN0L2RvbWFpbi90cmFpbmluZy9oeXBlcnRyb3BoeUxvYWRpbmcuanMiLCIuLi8uLi8uLi9wYWNrYWdlcy9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvY2FsZW5kYXIuanMiLCIuLi8uLi8uLi9wYWNrYWdlcy9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvdm9sdW1lLmpzIiwiLi4vLi4vLi4vcGFja2FnZXMvc2hhcmVkL2Rpc3QvZG9tYWluL3RyYWluaW5nL21lc29jeWNsZXMuanMiLCIuLi8uLi8uLi9wYWNrYWdlcy9zaGFyZWQvZGlzdC9kb21haW4vdHJhaW5pbmcvZXhlcmNpc2VJZGVudGl0eS5qcyIsIi4uLy4uLy4uL3BhY2thZ2VzL3NoYXJlZC9kaXN0L2RvbWFpbi90cmFpbmluZy9wcm9ncmVzcy5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyJleHBvcnQgZnVuY3Rpb24gcmlyVG9TdG9yZWRScGUocmlyKSB7XG4gICAgcmV0dXJuIHsga2luZDogJ3N0b3JlZC1ycGUnLCB2YWx1ZTogMTAgLSByaXIudmFsdWUgfTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBzdG9yZWRScGVUb1JpcihycGUpIHtcbiAgICByZXR1cm4geyBraW5kOiAnaW5mZXJyZWQtcmlyJywgdmFsdWU6IDEwIC0gcnBlLnZhbHVlIH07XG59XG4vKiogTnVsbGFibGUgZm9ybSBhZGFwdGVycyBwcmVzZXJ2ZSBhYnNlbmNlIGFuZCB0aGUgZXhpc3RpbmcgYXJpdGhtZXRpYyBleGFjdGx5LlxuICogVGhleSBkbyBub3QgY2xhbXAgaW1wb3J0ZWQgaGlzdG9yaWNhbCB2YWx1ZXMgdG8gdG9kYXkncyBVSSBidXR0b25zLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGZvcm1SaXJUb1N0b3JlZFJwZShyaXIpIHtcbiAgICByZXR1cm4gcmlyID09IG51bGwgPyBudWxsIDogcmlyVG9TdG9yZWRScGUoeyBraW5kOiAndXNlci1yaXInLCB2YWx1ZTogcmlyIH0pLnZhbHVlO1xufVxuZXhwb3J0IGZ1bmN0aW9uIHN0b3JlZFJwZVRvRm9ybVJpcihycGUpIHtcbiAgICByZXR1cm4gcnBlID09IG51bGwgPyBudWxsIDogc3RvcmVkUnBlVG9SaXIoeyBraW5kOiAnc3RvcmVkLXJwZScsIHZhbHVlOiBycGUgfSkudmFsdWU7XG59XG4vLyBwYXJzZUZsb2F0IHBlcmZvcm1zIFRvU3RyaW5nIHdpdGggdGhlIHN0cmluZyBoaW50LiBTdHJpbmcoU3ltYm9sKSBoYXMgYVxuLy8gc3BlY2lhbCBleGVtcHRpb24gdGhhdCBwYXJzZUZsb2F0IGRvZXMgbm90OiBwcmVzZXJ2ZSB0aGF0IFR5cGVFcnJvciB0b28uXG5mdW5jdGlvbiBzaG9ydGN1dEZsb2F0KHZhbHVlKSB7XG4gICAgaWYgKHR5cGVvZiB2YWx1ZSA9PT0gJ3N5bWJvbCcpXG4gICAgICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ0Nhbm5vdCBjb252ZXJ0IGEgU3ltYm9sIHZhbHVlIHRvIGEgc3RyaW5nJyk7XG4gICAgcmV0dXJuIHBhcnNlRmxvYXQoU3RyaW5nKHZhbHVlKSk7XG59XG4vKiogVW5ib3VuZGVkIGhpc3RvcmljYWwgaGVscGVyOyBOT1QgdGhlIFNob3J0Y3V0IHJlcXVlc3QgdmFsaWRhdG9yLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbnZlcnRMZWdhY3lTaG9ydGN1dFJpcihyYXdSaXIpIHtcbiAgICByZXR1cm4gcmF3UmlyICE9IG51bGwgJiYgTnVtYmVyLmlzRmluaXRlKHNob3J0Y3V0RmxvYXQocmF3UmlyKSkgPyAxMCAtIHNob3J0Y3V0RmxvYXQocmF3UmlyKSA6IG51bGw7XG59XG4vKiogRXhhY3QgbGVnYWN5IGxvZy1zZXQgcG9saWN5OiBwZXJtaXNzaXZlIHBhcnNlRmxvYXQsIHJpciBwcmlvcml0eSwgZ2FwICg0LDYpXG4gKiByZWplY3RlZCwgbWlzc2luZyA9PiBSSVIwL1JQRTEwLiBObyBtb2Rlcm4gQVBJIG9yIGJhY2t1cCBtYXkgdXNlIHRoaXMgcGFyc2VyLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlTGVnYWN5U2hvcnRjdXRFZmZvcnQoYm9keSkge1xuICAgIGNvbnN0IGludmFsaWQgPSB7IHN0YXRlOiAnaW52YWxpZCcsIGVycm9yOiAnUklSIGludsOhbGlkbyAodXNhIDAtNCwgcmVwcyBlbiByZWPDoW1hcmEpJyB9O1xuICAgIGNvbnN0IGhhc1JpciA9IGJvZHkucmlyICE9IG51bGwgJiYgU3RyaW5nKGJvZHkucmlyKS50cmltKCkgIT09ICcnO1xuICAgIGNvbnN0IGhhc1JwZSA9IGJvZHkucnBlICE9IG51bGwgJiYgU3RyaW5nKGJvZHkucnBlKS50cmltKCkgIT09ICcnO1xuICAgIGlmIChoYXNSaXIpIHtcbiAgICAgICAgY29uc3QgcmF3UmlyID0gc2hvcnRjdXRGbG9hdChib2R5LnJpcik7XG4gICAgICAgIGlmICghTnVtYmVyLmlzRmluaXRlKHJhd1JpcikgfHwgcmF3UmlyIDwgMCB8fCByYXdSaXIgPiA0KVxuICAgICAgICAgICAgcmV0dXJuIGludmFsaWQ7XG4gICAgICAgIHJldHVybiB7IHN0YXRlOiAnaW50ZXJwcmV0ZWQnLCBjb250ZXh0OiAnbGVnYWN5LXNob3J0Y3V0JywgaW50ZXJwcmV0YXRpb246ICdleHBsaWNpdC1yaXInLCByYXdSaXIsIHN0b3JlZFJwZTogMTAgLSByYXdSaXIgfTtcbiAgICB9XG4gICAgaWYgKGhhc1JwZSkge1xuICAgICAgICBjb25zdCBwYXJzZWQgPSBzaG9ydGN1dEZsb2F0KGJvZHkucnBlKTtcbiAgICAgICAgaWYgKCFOdW1iZXIuaXNGaW5pdGUocGFyc2VkKSlcbiAgICAgICAgICAgIHJldHVybiBpbnZhbGlkO1xuICAgICAgICBpZiAocGFyc2VkID49IDAgJiYgcGFyc2VkIDw9IDQpXG4gICAgICAgICAgICByZXR1cm4geyBzdGF0ZTogJ2ludGVycHJldGVkJywgY29udGV4dDogJ2xlZ2FjeS1zaG9ydGN1dCcsIGludGVycHJldGF0aW9uOiAnbGVnYWN5LXJwZS1hcy1yaXInLCByYXdSaXI6IHBhcnNlZCwgc3RvcmVkUnBlOiAxMCAtIHBhcnNlZCB9O1xuICAgICAgICBpZiAocGFyc2VkID49IDYgJiYgcGFyc2VkIDw9IDEwKVxuICAgICAgICAgICAgcmV0dXJuIHsgc3RhdGU6ICdpbnRlcnByZXRlZCcsIGNvbnRleHQ6ICdsZWdhY3ktc2hvcnRjdXQnLCBpbnRlcnByZXRhdGlvbjogJ3N0b3JlZC1ycGUnLCByYXdSaXI6IDEwIC0gcGFyc2VkLCBzdG9yZWRScGU6IHBhcnNlZCB9O1xuICAgICAgICByZXR1cm4gaW52YWxpZDtcbiAgICB9XG4gICAgcmV0dXJuIHsgc3RhdGU6ICdpbnRlcnByZXRlZCcsIGNvbnRleHQ6ICdsZWdhY3ktc2hvcnRjdXQnLCBpbnRlcnByZXRhdGlvbjogJ21pc3NpbmctZGVmYXVsdCcsIHJhd1JpcjogMCwgc3RvcmVkUnBlOiAxMCB9O1xufVxuLyoqIHYxIHJlcXVlc3QgcmVwcmVzZW50YXRpb24sIE5PVCBmdWxsIFNldExvZyB2YWxpZGF0aW9uLiBUaGUgZXhpc3Rpbmcgc2FuaXRpemVyXG4gKiBzdGlsbCBlbmZvcmNlcyBzdG9yZWQgcmFuZ2UgMC4uMTAgYW5kIG1hbmRhdG9yeSBlZmZvcnQgZm9yIHBvc2l0aXZlIHdvcmsuXG4gKiBObyBzb3VyY2UgcGFyYW1ldGVyOiBzb3VyY2U9c2hvcnRjdXQgY2Fubm90IGFjdGl2YXRlIGxlZ2FjeSBpbnRlcnByZXRhdGlvbi4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwYXJzZUNhbm9uaWNhbFdvcmtvdXRFZmZvcnQoc2V0KSB7XG4gICAgZm9yIChjb25zdCBmaWVsZCBvZiBbJ3JwZScsICdyaXInXSkge1xuICAgICAgICBjb25zdCB2YWx1ZSA9IHNldFtmaWVsZF07XG4gICAgICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkIHx8IChmaWVsZCA9PT0gJ3JwZScgJiYgdmFsdWUgPT09IG51bGwpKVxuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgIGlmICh0eXBlb2YgdmFsdWUgIT09ICdudW1iZXInIHx8ICFOdW1iZXIuaXNGaW5pdGUodmFsdWUpIHx8ICFOdW1iZXIuaXNJbnRlZ2VyKHZhbHVlKSlcbiAgICAgICAgICAgIHJldHVybiB7IHN0YXRlOiAnaW52YWxpZCcsIGZpZWxkLCBtZXNzYWdlOiBgSW52YWxpZCAke2ZpZWxkfWAgfTtcbiAgICB9XG4gICAgaWYgKHNldC5yaXIgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICBjb25zdCByaXIgPSBzZXQucmlyO1xuICAgICAgICBpZiAodHlwZW9mIHJpciAhPT0gJ251bWJlcicgfHwgcmlyIDwgMCB8fCByaXIgPiA0KVxuICAgICAgICAgICAgcmV0dXJuIHsgc3RhdGU6ICdpbnZhbGlkJywgZmllbGQ6ICdyaXInLCBtZXNzYWdlOiAncmlyIG11c3QgYmUgYW4gaW50ZWdlciBmcm9tIDAgdG8gNCcgfTtcbiAgICAgICAgaWYgKHNldC5ycGUgIT09IHVuZGVmaW5lZCAmJiBzZXQucnBlICE9PSAxMCAtIHJpcilcbiAgICAgICAgICAgIHJldHVybiB7IHN0YXRlOiAnaW52YWxpZCcsIGZpZWxkOiAncnBlJywgbWVzc2FnZTogJ3JpciBhbmQgcnBlIGNvbmZsaWN0JyB9O1xuICAgICAgICByZXR1cm4geyBzdGF0ZTogJ2ludGVycHJldGVkJywgY29udGV4dDogJ2Nhbm9uaWNhbC13b3Jrb3V0Jywgc3RvcmVkUnBlOiAxMCAtIHJpciB9O1xuICAgIH1cbiAgICAvLyBOYXJyb3cgdW5rbm93biBpbmRlcGVuZGVudGx5OyB0aGUgbG9vcCBhYm92ZSBwcmVzZXJ2ZXMgZXJyb3IgcHJlY2VkZW5jZS5cbiAgICBpZiAodHlwZW9mIHNldC5ycGUgPT09ICdudW1iZXInKVxuICAgICAgICByZXR1cm4geyBzdGF0ZTogJ2ludGVycHJldGVkJywgY29udGV4dDogJ2Nhbm9uaWNhbC13b3Jrb3V0Jywgc3RvcmVkUnBlOiBzZXQucnBlIH07XG4gICAgcmV0dXJuIHsgc3RhdGU6ICdtaXNzaW5nJywgY29udGV4dDogJ2Nhbm9uaWNhbC13b3Jrb3V0Jywgc3RvcmVkUnBlOiBzZXQucnBlID09PSBudWxsID8gbnVsbCA6IHVuZGVmaW5lZCB9O1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9ZWZmb3J0LmpzLm1hcCIsIi8qKlxuICogSGlzdG9yaWNhbCBoaXN0b3J5L2dvYWwgZXN0aW1hdGUsIGluIGtnLiBUaGlzIGlzIE5PVCB0aGUgcGVyc2lzdGVkIFBSIHBvbGljeS5cbiAqIE51bWJlciBjb2VyY2lvbiBhbmQgfHwgMCBkZWxpYmVyYXRlbHkgcHJlc2VydmUgbGVnYWN5IEpTIGNhbGxlcnMgKGluY2x1ZGluZ1xuICogbnVsbC91bmRlZmluZWQpOyBpbnB1dHMgYXJlIHVua25vd24gYmVjYXVzZSB0aGlzIGJvdW5kYXJ5IGFscmVhZHkgY29lcmNlcy5cbiAqIE9uZSByZXAgcmV0dXJucyB3ZWlnaHQ7ID4zNiByZXBzIGFyZSBjYXBwZWQgYXQgMzY7IG5vIHJvdW5kaW5nL3RvbGVyYW5jZS5cbiAqIEZpbml0ZSBub25uZWdhdGl2ZSB0cmFpbmluZyBpbnB1dHMgcHJvZHVjZSBmaW5pdGUgcmVzdWx0cyB3aXRoaW4gQVBJIGxpbWl0cy5cbiAqIE5hTiBiZWNvbWVzIDA7IGluZmluaXRpZXMgYW5kIE51bWJlciBjb252ZXJzaW9uIGV4Y2VwdGlvbnMgcmVtYWluIGhpc3RvcmljYWwuXG4gKiBBbiBlc3RpbWF0ZSBpcyBub3QgYSBtZWFzdXJlZCBtYXhpbXVtIG9yIGEgcGh5c2lvbG9naWNhbCBndWFyYW50ZWUuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjYXBwZWRFcGxleTFSTSh3ZWlnaHQsIHJlcHMpIHtcbiAgICBjb25zdCB3ID0gTnVtYmVyKHdlaWdodCkgfHwgMDtcbiAgICBsZXQgciA9IE51bWJlcihyZXBzKSB8fCAwO1xuICAgIGlmICh3IDw9IDAgfHwgciA8PSAwKVxuICAgICAgICByZXR1cm4gMDtcbiAgICBpZiAociA9PT0gMSlcbiAgICAgICAgcmV0dXJuIHc7XG4gICAgaWYgKHIgPiAzNilcbiAgICAgICAgciA9IDM2O1xuICAgIHJldHVybiB3ICogKDEgKyByIC8gMzApO1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9cGVyZm9ybWFuY2UuanMubWFwIiwiLyoqIFBlcnNpc3RlZCBQUiBwb2xpY3ksIG5vdCBjYXBwZWQgaGlzdG9yeS9TbWFydCBMb2FkaW5nIG9yIFBERiBwb2xpY3kuXG4gKiBDYWxsZXIgaGFzIGNvZXJjZWQgcG9zaXRpdmUgd29yay4gMTxyZXBzPDM3IGV4dHJhcG9sYXRlczsgYWxsIG90aGVyIHJlcHNcbiAqIHJldHVybiBsb2FkLiBObyByb3VuZGluZyBvciBlcHNpbG9uLiBEZWNpbWFsIGxlZ2FjeSByZXBzIHJlbWFpbiBjb21wYXRpYmxlLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBlcnNvbmFsUmVjb3JkRXBsZXkxUk0od2VpZ2h0S2csIHJlcGV0aXRpb25zKSB7XG4gICAgcmV0dXJuIChyZXBldGl0aW9ucyA+IDEgJiYgcmVwZXRpdGlvbnMgPCAzNykgPyB3ZWlnaHRLZyAqICgxICsgcmVwZXRpdGlvbnMgLyAzMCkgOiB3ZWlnaHRLZztcbn1cbi8qKiBJdGVyYXRlIGV4YWN0bHkgaW4gY2FsbGVyIG9yZGVyLCBsZWZ0IGJlZm9yZSByaWdodCwgc3RyaWN0ID4gcmV0YWlucyBmaXJzdFxuICogYmluYXJ5IHRpZS4gUmlnaHQgbnVsbGlzaCBmaWVsZHMgaW5oZXJpdCBsZWZ0OyB6ZXJvIHJlbWFpbnMgemVyby4gY29tcGxldGVkXG4gKiBpcyBkZWxpYmVyYXRlbHkgbm90IGEgZmlsdGVyLiBDYWxsZXIgYWxvbmUgc2VsZWN0cyBhdXRob3JpemVkIGhpc3RvcnkgYW5kXG4gKiBwZXJzaXN0cyB0aGUgcmVzdWx0IGluc2lkZSBpdHMgU1FMIHRyYW5zYWN0aW9uLiBPKHNldHMpLCBPKDEpIGV4dHJhIHN0YXRlLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNlbGVjdEhpc3RvcmljYWxQZXJzb25hbFJlY29yZChsb2dzKSB7XG4gICAgbGV0IGJlc3QgPSBudWxsO1xuICAgIGZvciAoY29uc3QgbG9nIG9mIGxvZ3MpIHtcbiAgICAgICAgZm9yIChjb25zdCBzIG9mIGxvZy5zZXRzKSB7XG4gICAgICAgICAgICBjb25zdCBjYW5kaWRhdGVzID0gW3sgdzogcy53ZWlnaHQsIHI6IHMucmVwcyB9XTtcbiAgICAgICAgICAgIGlmIChzLndlaWdodFJpZ2h0ICE9IG51bGwgfHwgcy5yZXBzUmlnaHQgIT0gbnVsbCkge1xuICAgICAgICAgICAgICAgIGNhbmRpZGF0ZXMucHVzaCh7IHc6IHMud2VpZ2h0UmlnaHQgPz8gcy53ZWlnaHQsIHI6IHMucmVwc1JpZ2h0ID8/IHMucmVwcyB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGZvciAoY29uc3QgYyBvZiBjYW5kaWRhdGVzKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgdyA9IE51bWJlcihjLncpIHx8IDA7XG4gICAgICAgICAgICAgICAgY29uc3QgciA9IE51bWJlcihjLnIpIHx8IDA7XG4gICAgICAgICAgICAgICAgaWYgKHcgPD0gMCB8fCByIDw9IDApXG4gICAgICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgIGNvbnN0IGVzdCA9IHBlcnNvbmFsUmVjb3JkRXBsZXkxUk0odywgcik7XG4gICAgICAgICAgICAgICAgaWYgKCFiZXN0IHx8IGVzdCA+IGJlc3QuZXN0MVJNKVxuICAgICAgICAgICAgICAgICAgICBiZXN0ID0geyB3ZWlnaHQ6IHcsIHJlcHM6IHIsIGVzdDFSTTogZXN0LCBkYXRlOiBsb2cuZGF0ZSB9O1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9cGVyc29uYWxSZWNvcmRzLmpzLm1hcCIsImltcG9ydCB7IHN0b3JlZFJwZVRvUmlyIH0gZnJvbSAnLi9lZmZvcnQuanMnO1xuZnVuY3Rpb24gYWJzdGFpbihtb2RlLCByZWFzb24pIHtcbiAgICByZXR1cm4geyByZWNvbW1lbmRhdGlvbjogbnVsbCwgZXhwbGFuYXRpb246IHsgbW9kZSwgcnVsZTogJ2Fic3RhaW4nLCByZWFzb24gfSB9O1xufVxuZnVuY3Rpb24gYWxsSGF2ZUtub3duUmlyKHNldHMpIHtcbiAgICByZXR1cm4gIXNldHMuc29tZShzID0+IHMucmlyID09IG51bGwgfHwgIU51bWJlci5pc0Zpbml0ZShzLnJpcikpO1xufVxuZnVuY3Rpb24gd2VpZ2h0R3JpZChpbmNyZW1lbnQsIGJhc2UpIHtcbiAgICByZXR1cm4gKE1hdGguYWJzKGJhc2UgJSBpbmNyZW1lbnQpIDwgMC4wMSkgPyBpbmNyZW1lbnQgOiAwLjU7XG59XG4vKiogRUNNQVNjcmlwdCBUb1ByaW1pdGl2ZShudW1iZXIpIHRoZW4gVG9OdW1iZXIsIGZvciB0aGUgb2xkIHN1YnRyYWN0aW9uIGFuZFxuICogTWF0aC5taW4gYm91bmRhcmllcy4gTnVtYmVyKEJpZ0ludCkgaXMgcGVybWlzc2l2ZTsgYXJpdGhtZXRpYyB3YXMgbm90LiBOb1xuICogbm9ybWFsaXphdGlvbiBvZiByYXcgcmlyIGlzIHBlcmZvcm1lZCBieSBlZmZlY3RpdmVXb3Jrb3V0U2V0LiAqL1xuZnVuY3Rpb24gbGVnYWN5QXJpdGhtZXRpY051bWJlcih2YWx1ZSkge1xuICAgIGlmICgodHlwZW9mIHZhbHVlID09PSAnb2JqZWN0JyAmJiB2YWx1ZSAhPT0gbnVsbCkgfHwgdHlwZW9mIHZhbHVlID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgIGNvbnN0IGV4b3RpYyA9IFJlZmxlY3QuZ2V0KHZhbHVlLCBTeW1ib2wudG9QcmltaXRpdmUpO1xuICAgICAgICBpZiAoZXhvdGljICE9IG51bGwpIHtcbiAgICAgICAgICAgIGlmICh0eXBlb2YgZXhvdGljICE9PSAnZnVuY3Rpb24nKVxuICAgICAgICAgICAgICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ0Nhbm5vdCBjb252ZXJ0IG9iamVjdCB0byBwcmltaXRpdmUgdmFsdWUnKTtcbiAgICAgICAgICAgIGNvbnN0IHByaW1pdGl2ZSA9IFJlZmxlY3QuYXBwbHkoZXhvdGljLCB2YWx1ZSwgWydudW1iZXInXSk7XG4gICAgICAgICAgICBpZiAoT2JqZWN0KHByaW1pdGl2ZSkgPT09IHByaW1pdGl2ZSlcbiAgICAgICAgICAgICAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdDYW5ub3QgY29udmVydCBvYmplY3QgdG8gcHJpbWl0aXZlIHZhbHVlJyk7XG4gICAgICAgICAgICByZXR1cm4gbGVnYWN5QXJpdGhtZXRpY051bWJlcihwcmltaXRpdmUpO1xuICAgICAgICB9XG4gICAgICAgIGZvciAoY29uc3Qga2V5IG9mIFsndmFsdWVPZicsICd0b1N0cmluZyddKSB7XG4gICAgICAgICAgICBjb25zdCBtZXRob2QgPSBSZWZsZWN0LmdldCh2YWx1ZSwga2V5KTtcbiAgICAgICAgICAgIGlmICh0eXBlb2YgbWV0aG9kICE9PSAnZnVuY3Rpb24nKVxuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgY29uc3QgcHJpbWl0aXZlID0gUmVmbGVjdC5hcHBseShtZXRob2QsIHZhbHVlLCBbXSk7XG4gICAgICAgICAgICBpZiAoT2JqZWN0KHByaW1pdGl2ZSkgIT09IHByaW1pdGl2ZSlcbiAgICAgICAgICAgICAgICByZXR1cm4gbGVnYWN5QXJpdGhtZXRpY051bWJlcihwcmltaXRpdmUpO1xuICAgICAgICB9XG4gICAgICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ0Nhbm5vdCBjb252ZXJ0IG9iamVjdCB0byBwcmltaXRpdmUgdmFsdWUnKTtcbiAgICB9XG4gICAgaWYgKHR5cGVvZiB2YWx1ZSA9PT0gJ2JpZ2ludCcpXG4gICAgICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ0Nhbm5vdCBtaXggQmlnSW50IGFuZCBvdGhlciB0eXBlcywgdXNlIGV4cGxpY2l0IGNvbnZlcnNpb25zJyk7XG4gICAgcmV0dXJuIE51bWJlcih2YWx1ZSk7XG59XG4vLyBBanVzdGEgZWwgcmFuZ28gZGUgcmVwcyBvYmpldGl2byBzZWfDum4gbGEgZmFzZSBkZWwgYmxvcXVlIGFjdGl2byAoc2kgaGF5IHVubykuXG4vLyBOTyBtb2RpZmljYSBlbCByYW5nbyBndWFyZGFkbyBkZWwgZWplcmNpY2lvLCBzb2xvIGVsIHVzYWRvIHBhcmEgRVNUQSBzdWdlcmVuY2lhOlxuLy8gaW50ZW5zaWZpY2FjacOzbiBsbyByZWR1Y2UgYSBsYSBtaXRhZCAobcOhcyBwZXNvLCBtZW5vcyByZXBzKSxcbi8vIGFjdW11bGFjacOzbiBzdWJlIGVsIHRlY2hvIDUwJSAobcOhcyByZXBzIGFudGVzIGRlIHN1YmlyIHBlc28pLiBEZXNjYXJnYS9cbi8vIHBlcnNvbmFsaXphZG8vc2luIGJsb3F1ZSBhY3Rpdm86IHJhbmdvIHNpbiBjYW1iaW9zLlxuZXhwb3J0IGZ1bmN0aW9uIGFkanVzdFJlcFJhbmdlRm9yUGhhc2UobG8sIGhpLCBwaGFzZSkge1xuICAgIGlmIChwaGFzZSA9PT0gJ2ludGVuc2lmaWNhdGlvbicpIHtcbiAgICAgICAgY29uc3QgbmV3TG8gPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKGxvICogMC41KSk7XG4gICAgICAgIHJldHVybiB7IGxvOiBuZXdMbywgaGk6IE1hdGgubWF4KG5ld0xvLCBNYXRoLnJvdW5kKGhpICogMC41KSkgfTtcbiAgICB9XG4gICAgaWYgKHBoYXNlID09PSAnYWNjdW11bGF0aW9uJykge1xuICAgICAgICByZXR1cm4geyBsbywgaGk6IE1hdGgucm91bmQoaGkgKiAxLjUpIH07XG4gICAgfVxuICAgIHJldHVybiB7IGxvLCBoaSB9O1xufVxuZXhwb3J0IGZ1bmN0aW9uIHBhcnNlUmVwUmFuZ2UodGFyZ2V0UmVwcykge1xuICAgIGNvbnN0IG51bXMgPSBTdHJpbmcodGFyZ2V0UmVwcyB8fCAnJykubWF0Y2goL1xcZCsvZyk7XG4gICAgaWYgKCFudW1zKVxuICAgICAgICByZXR1cm4geyBsbzogOCwgaGk6IDEyIH07XG4gICAgY29uc3QgYSA9IHBhcnNlSW50KG51bXNbMF0sIDEwKTtcbiAgICBjb25zdCBiID0gbnVtc1sxXSA/IHBhcnNlSW50KG51bXNbMV0sIDEwKSA6IGE7XG4gICAgcmV0dXJuIHsgbG86IE1hdGgubWluKGEsIGIpLCBoaTogTWF0aC5tYXgoYSwgYikgfTtcbn1cbi8vIEluY3JlbWVudG8gZGUgY2FyZ2E6IDVrZyBwaWVybmFzLCAyLjVrZyByZXN0by4gU2kgbXVzY2xlR3JvdXAgZmFsdGEsIGluZmllcmVcbi8vIHBvciBub21icmUgKG1pc21hIFJFR0VYIHF1ZSBzZXJ2ZXIvc3JjL2xvZ2ljLmpzKS5cbmNvbnN0IExFR1NfTkFNRV9SRSA9IC9zZW50YWRpbGxhfHByZW5zYXxoYWNrfGZlbW9yYWx8Y3VhZHJbacOtXWNlcHxhZHVjdG9yfGFiZHVjdG9yfGdlbWVsb3xwYW50b3JyaWxsYXx6YW5jYWRhfGJbdcO6XWxnYXJhfGhpcFxccyp0aHJ1c3R8cGVzb1xccyptdWVydG98ZGVhZGxpZnR8XFxibGVnXFxifGV4dGVuc2lbb8OzXW4oZXMpP1xccytkZVxccytjdVthw6FdL2k7XG5leHBvcnQgZnVuY3Rpb24gcmVzb2x2ZVdlaWdodEluY3JlbWVudChtdXNjbGVHcm91cCwgZXhlcmNpc2VOYW1lID0gJycpIHtcbiAgICAvLyAnUGllcm5hcycgKGNhbsOzbmljbyBFUykgbyAnbGVncycgKGNhdMOhbG9nbyBjbGllbnRlIGVuIGluZ2zDqXMpXG4gICAgaWYgKG11c2NsZUdyb3VwID09PSAnUGllcm5hcycgfHwgbXVzY2xlR3JvdXAgPT09ICdsZWdzJylcbiAgICAgICAgcmV0dXJuIDU7XG4gICAgaWYgKCFtdXNjbGVHcm91cCAmJiBMRUdTX05BTUVfUkUudGVzdChleGVyY2lzZU5hbWUgfHwgJycpKVxuICAgICAgICByZXR1cm4gNTtcbiAgICByZXR1cm4gMi41O1xufVxuLy8gRW4gdW5pbGF0ZXJhbCB1c2EgZWwgbGFkbyBkw6liaWwgKGVsIHF1ZSBsaW1pdGEgbGEgcHJvZ3Jlc2nDs24pLlxuZXhwb3J0IGZ1bmN0aW9uIGVmZmVjdGl2ZVdvcmtvdXRTZXQoc2V0KSB7XG4gICAgY29uc3QgdyA9IE51bWJlcihzZXQud2VpZ2h0KSB8fCAwO1xuICAgIGNvbnN0IHIgPSBOdW1iZXIoc2V0LnJlcHMpIHx8IDA7XG4gICAgY29uc3QgaGFzUmlnaHQgPSBzZXQud2VpZ2h0UmlnaHQgIT0gbnVsbCB8fCBzZXQucmVwc1JpZ2h0ICE9IG51bGw7XG4gICAgY29uc3Qgd1IgPSBzZXQud2VpZ2h0UmlnaHQgIT0gbnVsbCA/IE51bWJlcihzZXQud2VpZ2h0UmlnaHQpIDogdztcbiAgICBjb25zdCByUiA9IHNldC5yZXBzUmlnaHQgIT0gbnVsbCA/IE51bWJlcihzZXQucmVwc1JpZ2h0KSA6IHI7XG4gICAgY29uc3QgcmlyID0gc2V0LnJwZSAhPSBudWxsID8gc3RvcmVkUnBlVG9SaXIoeyBraW5kOiAnc3RvcmVkLXJwZScsIHZhbHVlOiBsZWdhY3lBcml0aG1ldGljTnVtYmVyKHNldC5ycGUpIH0pLnZhbHVlIDogKHNldC5yaXIgIT0gbnVsbCA/IHNldC5yaXIgOiBudWxsKTtcbiAgICByZXR1cm4ge1xuICAgICAgICB3ZWlnaHQ6IGhhc1JpZ2h0ID8gTWF0aC5taW4odywgd1IpIDogdyxcbiAgICAgICAgcmVwczogaGFzUmlnaHQgPyBNYXRoLm1pbihyLCByUikgOiByLFxuICAgICAgICByaXJcbiAgICB9O1xufVxuZXhwb3J0IGZ1bmN0aW9uIHJvdW5kV29ya291dFdlaWdodCh3LCBpbmNyZW1lbnQsIGJhc2UpIHtcbiAgICBjb25zdCBncmlkID0gKE1hdGguYWJzKGJhc2UgJSBpbmNyZW1lbnQpIDwgMC4wMSkgPyBpbmNyZW1lbnQgOiAwLjU7XG4gICAgcmV0dXJuIE1hdGgucm91bmQodyAvIGdyaWQpICogZ3JpZDtcbn1cbi8qKlxuICogU2VyaWUgZGUgVFJBQkFKTyBkZSBsYSDDumx0aW1hIHNlc2nDs24gKG5vIHNpbmdsZSBkZSB0b3BlIG5pIGRyb3Agc2V0KS5cbiAqIEluY2x1eWUgcHJvdGVjY2nDs24gY29udHJhIFNpbmdsZXMvRG91YmxlcyAocmVwcyA8IDMpIGN1YW5kbyBsbyA+IDMuXG4gKiBMYSBwb2zDrXRpY2EgaGlzdMOzcmljYSBjb21wbGV0YSBlc3TDoSBlbiBkb2NzL1RSQUlOSU5HLVNNQVJULUxPQURJTkcubWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwaWNrV29ya1JlZmVyZW5jZSh3b3JraW5nLCBsbykge1xuICAgIGlmICghd29ya2luZyB8fCB3b3JraW5nLmxlbmd0aCA9PT0gMClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgLy8gUHJvdGVjY2nDs24gY29udHJhIFNpbmdsZXMvRG91YmxlcyAoRWdvIExpZnRpbmcpOiBpZ25vcmEgc2VyaWVzIGRlIDEgbyAyIHJlcHNcbiAgICAvLyBhIG1lbm9zIHF1ZSBlbCByYW5nbyBvYmpldGl2byBkZSBsYSBydXRpbmEgc2VhIGV4cGzDrWNpdGFtZW50ZSBkZSBmdWVyemEgbcOheGltYSAobG8gPD0gMykuXG4gICAgY29uc3Qgbm9uRWdvID0gbG8gPiAzID8gd29ya2luZy5maWx0ZXIocyA9PiBzLnJlcHMgPj0gMykgOiB3b3JraW5nO1xuICAgIGNvbnN0IGJhc2VXb3JraW5nID0gbm9uRWdvLmxlbmd0aCA+IDAgPyBub25FZ28gOiB3b3JraW5nO1xuICAgIGNvbnN0IG1heFcgPSBNYXRoLm1heCguLi5iYXNlV29ya2luZy5tYXAocyA9PiBzLndlaWdodCkpO1xuICAgIGNvbnN0IG1haW4gPSBiYXNlV29ya2luZy5maWx0ZXIocyA9PiBzLndlaWdodCA+PSBtYXhXICogMC43NSk7XG4gICAgY29uc3QgcG9vbCA9IG1haW4ubGVuZ3RoID4gMCA/IG1haW4gOiBiYXNlV29ya2luZztcbiAgICAvLyBTaSBleGlzdGUgdW4gVG9wIFNldCBwZXNhZG8gZGUgYWx0YSBpbnRlbnNpZGFkIChSSVIgPD0gMSAvIFJQRSA+PSA5KSBhbCBwZXNvIG3DoXhpbW9cbiAgICAvLyBkZWwgcG9vbCB2w6FsaWRvLCBhbmNsYXIgZW4gZXNlIHBlc28gcGFyYSBxdWUgdW4gQmFjay1vZmYgc2V0IG5vIGxvIGVjbGlwc2UuXG4gICAgY29uc3QgdG9wV2VpZ2h0ID0gTWF0aC5tYXgoLi4ucG9vbC5tYXAocyA9PiBzLndlaWdodCkpO1xuICAgIGNvbnN0IGF0VG9wV2VpZ2h0ID0gcG9vbC5maWx0ZXIocyA9PiBNYXRoLmFicyhzLndlaWdodCAtIHRvcFdlaWdodCkgPCAwLjAxKTtcbiAgICBjb25zdCBoYXNIZWF2eVRvcFNldCA9IGF0VG9wV2VpZ2h0LnNvbWUocyA9PiBzLnJpciAhPSBudWxsICYmIE51bWJlcihzLnJpcikgPD0gMSk7XG4gICAgbGV0IHJlZldlaWdodDtcbiAgICBpZiAoaGFzSGVhdnlUb3BTZXQpIHtcbiAgICAgICAgcmVmV2VpZ2h0ID0gdG9wV2VpZ2h0O1xuICAgIH1cbiAgICBlbHNlIHtcbiAgICAgICAgbGV0IGNhbmRpZGF0ZXMgPSBwb29sLmZpbHRlcihzID0+IHMucmVwcyA+PSBsbyk7XG4gICAgICAgIGlmIChjYW5kaWRhdGVzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAgICAgY29uc3QgbWF4UmVwcyA9IE1hdGgubWF4KC4uLnBvb2wubWFwKHMgPT4gcy5yZXBzKSk7XG4gICAgICAgICAgICBjYW5kaWRhdGVzID0gcG9vbC5maWx0ZXIocyA9PiBzLnJlcHMgPT09IG1heFJlcHMpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChjYW5kaWRhdGVzLmxlbmd0aCA9PT0gMClcbiAgICAgICAgICAgIGNhbmRpZGF0ZXMgPSBwb29sO1xuICAgICAgICByZWZXZWlnaHQgPSBNYXRoLm1heCguLi5jYW5kaWRhdGVzLm1hcChzID0+IHMud2VpZ2h0KSk7XG4gICAgfVxuICAgIGNvbnN0IHNhbWVXZWlnaHQgPSBwb29sLmZpbHRlcihzID0+IE1hdGguYWJzKHMud2VpZ2h0IC0gcmVmV2VpZ2h0KSA8IDAuMDEpO1xuICAgIGNvbnN0IHJlZlJlcHMgPSBNYXRoLm1heCguLi5zYW1lV2VpZ2h0Lm1hcChzID0+IHMucmVwcykpO1xuICAgIGNvbnN0IGtub3duUmlyID0gc2FtZVdlaWdodC5tYXAocyA9PiBzLnJpcikuZmlsdGVyKHYgPT4gdiAhPSBudWxsKTtcbiAgICBjb25zdCByaXIgPSBrbm93blJpci5sZW5ndGggPyBNYXRoLm1pbiguLi5rbm93blJpci5tYXAobGVnYWN5QXJpdGhtZXRpY051bWJlcikpIDogbnVsbDtcbiAgICBjb25zdCBtaW5SZXBzID0gTWF0aC5taW4oLi4uc2FtZVdlaWdodC5tYXAocyA9PiBzLnJlcHMpKTtcbiAgICByZXR1cm4geyB3ZWlnaHQ6IHJlZldlaWdodCwgcmVwczogcmVmUmVwcywgbWluUmVwcywgcmlyLCBzZXRzQXRXZWlnaHQ6IHNhbWVXZWlnaHQgfTtcbn1cbi8qKlxuICogU3VnZXJlbmNpYSBwb3IgVG9wIFNldCArIEJhY2stb2ZmIC8gRG9ibGUgUHJvZ3Jlc2nDs24uIGBzZXNzaW9uc2Agb3JkZW5hZG8gREVTQyBwb3IgZmVjaGEuXG4gKiAtIERlc2Jsb3F1ZWEgaW5jcmVtZW50byBkZSBwZXNvIHNpIGVsIFRvcCBTZXQgYWxjYW56w7MgPj0gaGkgcmVwcyBjb24gUklSIDw9IDEgKFJQRSA5LTEwKSxcbiAqICAgbyBzaSB0b2RhcyBsYXMgc2VyaWVzIGFsIHBlc28gZGUgdHJhYmFqbyBhbGNhbnphcm9uID49IGhpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVXb3Jrb3V0U3VnZ2VzdGlvbihzZXNzaW9ucywgdGFyZ2V0UmVwcywgaW5jcmVtZW50LCBwaGFzZSA9IG51bGwpIHtcbiAgICBpZiAoIXNlc3Npb25zIHx8IHNlc3Npb25zLmxlbmd0aCA9PT0gMClcbiAgICAgICAgcmV0dXJuIGFic3RhaW4oJ2ludGVyJywgJ2VtcHR5LWhpc3RvcnknKTtcbiAgICBjb25zdCByZXNvbHZlZFBoYXNlID0gKHBoYXNlICYmIHR5cGVvZiBwaGFzZSA9PT0gJ29iamVjdCcpID8gKHBoYXNlLnBoYXNlID8/IG51bGwpIDogKHBoYXNlID8/IG51bGwpO1xuICAgIGNvbnN0IHBhcnNlZFJhbmdlID0gcGFyc2VSZXBSYW5nZSh0YXJnZXRSZXBzKTtcbiAgICBjb25zdCB7IGxvLCBoaSB9ID0gYWRqdXN0UmVwUmFuZ2VGb3JQaGFzZShwYXJzZWRSYW5nZS5sbywgcGFyc2VkUmFuZ2UuaGksIHJlc29sdmVkUGhhc2UpO1xuICAgIGNvbnN0IHdvcmtpbmcgPSAoc2Vzc2lvbnNbMF0uc2V0cyB8fCBbXSlcbiAgICAgICAgLm1hcChlZmZlY3RpdmVXb3Jrb3V0U2V0KVxuICAgICAgICAuZmlsdGVyKHMgPT4gcy53ZWlnaHQgPiAwICYmIHMucmVwcyA+IDApO1xuICAgIGlmICh3b3JraW5nLmxlbmd0aCA9PT0gMClcbiAgICAgICAgcmV0dXJuIGFic3RhaW4oJ2ludGVyJywgJ25vLXBvc2l0aXZlLXdvcmsnKTtcbiAgICBjb25zdCByZWYgPSBwaWNrV29ya1JlZmVyZW5jZSh3b3JraW5nLCBsbyk7XG4gICAgaWYgKCFyZWYpXG4gICAgICAgIHJldHVybiBhYnN0YWluKCdpbnRlcicsICduby1yZWZlcmVuY2UnKTtcbiAgICBjb25zdCB7IHdlaWdodDogcmVmV2VpZ2h0LCByZXBzOiByZWZSZXBzLCBtaW5SZXBzLCByaXIsIHNldHNBdFdlaWdodCB9ID0gcmVmO1xuICAgIGNvbnN0IGFsbEhpdFRvcCA9IHNldHNBdFdlaWdodC5ldmVyeShzID0+IHMucmVwcyA+PSBoaSk7XG4gICAgY29uc3QgdG9wU2V0UGFzc2VkID0gc2V0c0F0V2VpZ2h0LmZpbmQocyA9PiBzLnJlcHMgPj0gaGkgJiYgcy5yaXIgIT0gbnVsbCAmJiBOdW1iZXIocy5yaXIpIDw9IDEpO1xuICAgIGxldCB3ZWlnaHQsIHJlcHMsIHJhdGlvbmFsZTtcbiAgICBsZXQgcnVsZTtcbiAgICBpZiAodG9wU2V0UGFzc2VkIHx8IGFsbEhpdFRvcCkge1xuICAgICAgICBydWxlID0gdG9wU2V0UGFzc2VkICYmICFhbGxIaXRUb3AgPyAndG9wLXNldC1wYXNzZWQnIDogJ2FsbC1oaXQtdG9wJztcbiAgICAgICAgd2VpZ2h0ID0gcm91bmRXb3Jrb3V0V2VpZ2h0KHJlZldlaWdodCArIGluY3JlbWVudCwgaW5jcmVtZW50LCByZWZXZWlnaHQpO1xuICAgICAgICByZXBzID0gbG87XG4gICAgICAgIGlmICh0b3BTZXRQYXNzZWQgJiYgIWFsbEhpdFRvcCkge1xuICAgICAgICAgICAgcmF0aW9uYWxlID0gYFRvcCBTZXQgc3VwZXJhZG8gKCR7cmVmV2VpZ2h0fWtnIMOXICR7dG9wU2V0UGFzc2VkLnJlcHN9IGEgUklSICR7dG9wU2V0UGFzc2VkLnJpcn0pOiBzdWJlIGEgJHt3ZWlnaHR9a2cgeSByZWluaWNpYSBlbiAke2xvfS5gO1xuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgcmF0aW9uYWxlID0gc2V0c0F0V2VpZ2h0Lmxlbmd0aCA+IDFcbiAgICAgICAgICAgICAgICA/IGBUb2RhcyBsYXMgc2VyaWVzIGEgJHtyZWZXZWlnaHR9a2cgbGxlZ2Fyb24gYSDiiaUke2hpfSByZXBzOiBzdWJlIGEgJHt3ZWlnaHR9a2cgeSByZWluaWNpYSBlbiAke2xvfS5gXG4gICAgICAgICAgICAgICAgOiBgQWxjYW56YXN0ZSAke3JlZlJlcHN9IHJlcHMgY29uICR7cmVmV2VpZ2h0fWtnICh0b3BlIGRlbCByYW5nbyk6IHN1YmUgYSAke3dlaWdodH1rZyB5IHJlaW5pY2lhIGVuICR7bG99LmA7XG4gICAgICAgIH1cbiAgICB9XG4gICAgZWxzZSBpZiAocmVmUmVwcyA+PSBoaSkge1xuICAgICAgICBydWxlID0gJ2VxdWFsaXplLXJlcHMnO1xuICAgICAgICB3ZWlnaHQgPSByZWZXZWlnaHQ7XG4gICAgICAgIHJlcHMgPSBNYXRoLm1pbihoaSwgbWluUmVwcyArIDEpO1xuICAgICAgICByYXRpb25hbGUgPSBgTGEgbWVqb3Igc2VyaWUgZnVlICR7cmVmV2VpZ2h0fWtnIMOXICR7cmVmUmVwc30sIHBlcm8gbm8gdG9kYXMgbGxlZ2Fyb24gYSAke2hpfTogbWFudMOpbiAke3dlaWdodH1rZyB5IGFwdW50YSBhICR7cmVwc30gZW4gdG9kYXMuYDtcbiAgICB9XG4gICAgZWxzZSB7XG4gICAgICAgIHJ1bGUgPSByZWZSZXBzIDwgbG8gPyAnYmVsb3ctcmFuZ2UtaG9sZCcgOiAncHJvZ3Jlc3MtcmVwcyc7XG4gICAgICAgIGNvbnN0IGJ1bXAgPSAocmlyICE9IG51bGwgJiYgcmlyID49IDMpID8gMiA6IDE7XG4gICAgICAgIHdlaWdodCA9IHJlZldlaWdodDtcbiAgICAgICAgcmVwcyA9IE1hdGgubWluKGhpLCByZWZSZXBzICsgYnVtcCk7XG4gICAgICAgIGlmIChyZWZSZXBzIDwgbG8pIHtcbiAgICAgICAgICAgIHJhdGlvbmFsZSA9IHJpciAhPSBudWxsXG4gICAgICAgICAgICAgICAgPyBgVHJhYmFqbyBkZSByZWZlcmVuY2lhICR7cmVmV2VpZ2h0fWtnIMOXICR7cmVmUmVwc30gKFJJUiAke3Jpcn0pLCBwb3IgZGViYWpvIGRlbCByYW5nbyAke2xvfeKAkyR7aGl9OiBtYW50w6luIGVsIHBlc28geSBhcHVudGEgYSAke3JlcHN9IHJlcHMuYFxuICAgICAgICAgICAgICAgIDogYFRyYWJham8gZGUgcmVmZXJlbmNpYSAke3JlZldlaWdodH1rZyDDlyAke3JlZlJlcHN9LCBwb3IgZGViYWpvIGRlbCByYW5nbyAke2xvfeKAkyR7aGl9OiBtYW50w6luIGVsIHBlc28geSBhcHVudGEgYSAke3JlcHN9IHJlcHMuYDtcbiAgICAgICAgfVxuICAgICAgICBlbHNlIHtcbiAgICAgICAgICAgIHJhdGlvbmFsZSA9IHJpciAhPSBudWxsXG4gICAgICAgICAgICAgICAgPyBgSGljaXN0ZSAke3JlZldlaWdodH1rZyDDlyAke3JlZlJlcHN9IChSSVIgJHtyaXJ9KTogbWFudMOpbiBlbCBwZXNvIHkgYXB1bnRhIGEgJHtyZXBzfSByZXBzLmBcbiAgICAgICAgICAgICAgICA6IGBIaWNpc3RlICR7cmVmV2VpZ2h0fWtnIMOXICR7cmVmUmVwc306IG1hbnTDqW4gZWwgcGVzbyB5IGFwdW50YSBhICR7cmVwc30gcmVwcy5gO1xuICAgICAgICB9XG4gICAgfVxuICAgIGlmICh3ZWlnaHQgPD0gMCB8fCByZXBzIDw9IDApXG4gICAgICAgIHJldHVybiBhYnN0YWluKCdpbnRlcicsICdub25wb3NpdGl2ZS1yZXN1bHQnKTtcbiAgICByZXR1cm4geyByZWNvbW1lbmRhdGlvbjogeyB3ZWlnaHQsIHJlcHMsIHJhdGlvbmFsZSwgYmFzZWRPbjogc2Vzc2lvbnMubGVuZ3RoLCBwaGFzZTogcmVzb2x2ZWRQaGFzZSB9LFxuICAgICAgICBleHBsYW5hdGlvbjogeyBtb2RlOiAnaW50ZXInLCBydWxlLCByYW5nZTogeyBsbywgaGkgfSwgaGlzdG9yeUNvdW50OiBzZXNzaW9ucy5sZW5ndGgsXG4gICAgICAgICAgICB1c2VkU2Vzc2lvbkluZGV4OiAwLCBwb3NpdGl2ZVNldENvdW50OiB3b3JraW5nLmxlbmd0aCxcbiAgICAgICAgICAgIHJlZmVyZW5jZTogeyB3ZWlnaHQ6IHJlZldlaWdodCwgcmVwczogcmVmUmVwcywgbWluUmVwcywgcmlyLCBzZXRzQXRXZWlnaHQ6IHNldHNBdFdlaWdodC5sZW5ndGggfSxcbiAgICAgICAgICAgIGluY3JlbWVudCwgcmF3V2VpZ2h0OiB0b3BTZXRQYXNzZWQgfHwgYWxsSGl0VG9wID8gcmVmV2VpZ2h0ICsgaW5jcmVtZW50IDogcmVmV2VpZ2h0LFxuICAgICAgICAgICAgcm91bmRpbmdHcmlkOiB0b3BTZXRQYXNzZWQgfHwgYWxsSGl0VG9wID8gd2VpZ2h0R3JpZChpbmNyZW1lbnQsIHJlZldlaWdodCkgOiBudWxsLFxuICAgICAgICAgICAgd2VpZ2h0RGVsdGE6IHdlaWdodCAtIHJlZldlaWdodCwgcmVzdWx0V2VpZ2h0OiB3ZWlnaHQsXG4gICAgICAgICAgICBsaW1pdGF0aW9uczogWydmaXJzdC1zZXNzaW9uLW9ubHknLCAnY2FsbGVyLW9yZGVyJywgJ2NvbXBsZXRlZC1ub3QtZmlsdGVyZWQnXSB9IH07XG59XG4vKipcbiAqIEF1dG9ycmVndWxhY2nDs24gSU5UUkEtc2VzacOzbjogc3VnaWVyZSBsYSBzaWd1aWVudGUgc2VyaWUgbWlyYW5kbyBUT0RBUyBsYXNcbiAqIHNlcmllcyBjb21wbGV0YWRhcyBIT1kgZGVsIG1pc21vIGVqZXJjaWNpby4gUmVxdWllcmUgUklSIGVuIGNhZGEgdW5hLlxuICogQSBkaWZlcmVuY2lhIGRlIGNvbXB1dGVXb3Jrb3V0U3VnZ2VzdGlvbiAoZW50cmUgc2VzaW9uZXMpLCBTw40gcHVlZGUgYmFqYXIgcGVzby5cbiAqXG4gKiBTaSBsYSBTZXJpZSAxIChUb3AgU2V0KSBzZSByZWdpc3RyYSBhbCBmYWxsbyBhYnNvbHV0byAoUklSID09PSAwIC8gUlBFID09PSAxMCksXG4gKiBjYWxjdWxhIGF1dG9tw6F0aWNhbWVudGUgdW4gQmFjay1vZmYgU2V0ICgtMTIuNSUgZGUgcGVzbykgYXB1bnRhbmRvIGFsIHRlY2hvXG4gKiBkZWwgcmFuZ28gKCsxIG8gKzIgcmVwcyByZXNwZWN0byBhbCBUb3AgU2V0KS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlTmV4dFNldEZyb21Ub2RheShjb21wbGV0ZWRUb2RheSwgb3B0c09yVGFyZ2V0UmVwcyA9IHt9LCBsZWdhY3lJbmNyZW1lbnQgPSAyLjUsIGxlZ2FjeVBoYXNlID0gbnVsbCkge1xuICAgIGlmICghY29tcGxldGVkVG9kYXkgfHwgY29tcGxldGVkVG9kYXkubGVuZ3RoID09PSAwKVxuICAgICAgICByZXR1cm4gYWJzdGFpbignaW50cmEnLCAnZW1wdHktdG9kYXknKTtcbiAgICBsZXQgbG8gPSA4LCBoaSA9IDEyLCBpbmNyZW1lbnQgPSAyLjU7XG4gICAgbGV0IHBoYXNlID0gbnVsbDtcbiAgICBpZiAodHlwZW9mIG9wdHNPclRhcmdldFJlcHMgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgIGNvbnN0IHBhcnNlZCA9IHBhcnNlUmVwUmFuZ2Uob3B0c09yVGFyZ2V0UmVwcyk7XG4gICAgICAgIGxvID0gcGFyc2VkLmxvO1xuICAgICAgICBoaSA9IHBhcnNlZC5oaTtcbiAgICAgICAgaW5jcmVtZW50ID0gdHlwZW9mIGxlZ2FjeUluY3JlbWVudCA9PT0gJ251bWJlcicgPyBsZWdhY3lJbmNyZW1lbnQgOiAyLjU7XG4gICAgICAgIHBoYXNlID0gKGxlZ2FjeVBoYXNlICYmIHR5cGVvZiBsZWdhY3lQaGFzZSA9PT0gJ29iamVjdCcpID8gKGxlZ2FjeVBoYXNlLnBoYXNlID8/IG51bGwpIDogKGxlZ2FjeVBoYXNlID8/IG51bGwpO1xuICAgIH1cbiAgICBlbHNlIGlmIChvcHRzT3JUYXJnZXRSZXBzICYmIHR5cGVvZiBvcHRzT3JUYXJnZXRSZXBzID09PSAnb2JqZWN0Jykge1xuICAgICAgICBsbyA9IG9wdHNPclRhcmdldFJlcHMubG8gPz8gODtcbiAgICAgICAgaGkgPSBvcHRzT3JUYXJnZXRSZXBzLmhpID8/IDEyO1xuICAgICAgICBpbmNyZW1lbnQgPSBvcHRzT3JUYXJnZXRSZXBzLmluY3JlbWVudCA/PyAyLjU7XG4gICAgICAgIHBoYXNlID0gb3B0c09yVGFyZ2V0UmVwcy5waGFzZSA/PyBudWxsO1xuICAgIH1cbiAgICBjb25zdCBzZXRzID0gY29tcGxldGVkVG9kYXlcbiAgICAgICAgLm1hcChzID0+ICh7XG4gICAgICAgIHdlaWdodDogTnVtYmVyKHMud2VpZ2h0KSB8fCAwLFxuICAgICAgICByZXBzOiBOdW1iZXIocy5yZXBzKSB8fCAwLFxuICAgICAgICByaXI6IHMucmlyICE9IG51bGwgJiYgcy5yaXIgIT09ICcnID8gTnVtYmVyKHMucmlyKSA6IG51bGxcbiAgICB9KSlcbiAgICAgICAgLmZpbHRlcihzID0+IHMud2VpZ2h0ID4gMCAmJiBzLnJlcHMgPiAwKTtcbiAgICBpZiAoIXNldHMubGVuZ3RoKVxuICAgICAgICByZXR1cm4gYWJzdGFpbignaW50cmEnLCAnbm8tcG9zaXRpdmUtd29yaycpO1xuICAgIC8vIFJJUiBvYmxpZ2F0b3JpbyBlbiBUT0RBUyBsYXMgc2VyaWVzIGRlIGhveSB1c2FkYXMgcGFyYSBlbCBjw6FsY3Vsb1xuICAgIGlmICghYWxsSGF2ZUtub3duUmlyKHNldHMpKVxuICAgICAgICByZXR1cm4gYWJzdGFpbignaW50cmEnLCAnbWlzc2luZy1maW5pdGUtcmlyJyk7XG4gICAgY29uc3Qga25vd25TZXRzID0gc2V0cztcbiAgICBjb25zdCByYW5nZSA9IGFkanVzdFJlcFJhbmdlRm9yUGhhc2UobG8sIGhpLCBwaGFzZSk7XG4gICAgY29uc3QgYWRqTG8gPSByYW5nZS5sbztcbiAgICBjb25zdCBhZGpIaSA9IHJhbmdlLmhpO1xuICAgIGNvbnN0IGxhc3QgPSBrbm93blNldHNba25vd25TZXRzLmxlbmd0aCAtIDFdO1xuICAgIGNvbnN0IGZpcnN0ID0ga25vd25TZXRzWzBdO1xuICAgIGNvbnN0IG1pblJpciA9IE1hdGgubWluKC4uLmtub3duU2V0cy5tYXAocyA9PiBzLnJpcikpO1xuICAgIGNvbnN0IGF2Z1JpciA9IGtub3duU2V0cy5yZWR1Y2UoKGEsIHMpID0+IGEgKyBzLnJpciwgMCkgLyBzZXRzLmxlbmd0aDtcbiAgICBjb25zdCByaXJEcm9wID0gZmlyc3QucmlyIC0gbGFzdC5yaXI7XG4gICAgY29uc3QgcmVwRHJvcCA9IGZpcnN0LnJlcHMgLSBsYXN0LnJlcHM7XG4gICAgbGV0IHdlaWdodCA9IGxhc3Qud2VpZ2h0O1xuICAgIGxldCByZXBzID0gbGFzdC5yZXBzO1xuICAgIGxldCByYXRpb25hbGU7XG4gICAgbGV0IHJ1bGU7XG4gICAgbGV0IHJhd1dlaWdodCA9IGxhc3Qud2VpZ2h0O1xuICAgIGxldCByb3VuZGluZ0dyaWQgPSBudWxsO1xuICAgIGlmIChzZXRzLmxlbmd0aCA9PT0gMSAmJiBmaXJzdC5yaXIgPD0gMCkge1xuICAgICAgICBydWxlID0gJ2ZpcnN0LWZhaWx1cmUtYmFja29mZic7XG4gICAgICAgIC8vIFNlcmllIDEgKFRvcCBTZXQpIGFsIGZhbGxvIGFic29sdXRvIChSSVIgMCAvIFJQRSAxMCkg4oaSIEJhY2stb2ZmIFNldCAoLTEyLjUlLCBlbnRyZSAxMC0xNSUpXG4gICAgICAgIGNvbnN0IHJhd0JhY2tvZmYgPSBmaXJzdC53ZWlnaHQgKiAwLjg3NTtcbiAgICAgICAgcmF3V2VpZ2h0ID0gcmF3QmFja29mZjtcbiAgICAgICAgcm91bmRpbmdHcmlkID0gd2VpZ2h0R3JpZChpbmNyZW1lbnQsIGZpcnN0LndlaWdodCk7XG4gICAgICAgIGNvbnN0IHJvdW5kZWRCYWNrb2ZmID0gcm91bmRXb3Jrb3V0V2VpZ2h0KHJhd0JhY2tvZmYsIGluY3JlbWVudCwgZmlyc3Qud2VpZ2h0KTtcbiAgICAgICAgd2VpZ2h0ID0gcm91bmRlZEJhY2tvZmYgPCBmaXJzdC53ZWlnaHRcbiAgICAgICAgICAgID8gTWF0aC5tYXgoaW5jcmVtZW50ID4gMCA/IGluY3JlbWVudCA6IDAuNSwgcm91bmRlZEJhY2tvZmYpXG4gICAgICAgICAgICA6IHJvdW5kV29ya291dFdlaWdodChNYXRoLm1heCgwLjUsIGZpcnN0LndlaWdodCAtIE1hdGgubWF4KGluY3JlbWVudCwgMC41KSksIGluY3JlbWVudCwgZmlyc3Qud2VpZ2h0KTtcbiAgICAgICAgcmVwcyA9IGZpcnN0LnJlcHMgPCBhZGpIaVxuICAgICAgICAgICAgPyBNYXRoLm1pbihhZGpIaSwgTWF0aC5tYXgoYWRqTG8sIGZpcnN0LnJlcHMgKyAyKSlcbiAgICAgICAgICAgIDogZmlyc3QucmVwcyArIDE7XG4gICAgICAgIHJhdGlvbmFsZSA9IGBUb3AgU2V0IGFsIGZhbGxvIChSSVIgMCkg4oaSIEJhY2stb2ZmIFNldCAoLTEyLjUlKTogJHt3ZWlnaHR9IGtnIMOXICR7cmVwc30gcmVwcy5gO1xuICAgIH1cbiAgICBlbHNlIGlmIChsYXN0LnJpciA8PSAwIHx8IGxhc3QucmVwcyA8IGFkakxvKSB7XG4gICAgICAgIHJ1bGUgPSBsYXN0LnJpciA8PSAwID8gJ2xhc3QtZmFpbHVyZS1zdGVwJyA6ICdiZWxvdy1yYW5nZS1zdGVwJztcbiAgICAgICAgcmF3V2VpZ2h0ID0gTWF0aC5tYXgoMCwgbGFzdC53ZWlnaHQgLSBpbmNyZW1lbnQpO1xuICAgICAgICByb3VuZGluZ0dyaWQgPSB3ZWlnaHRHcmlkKGluY3JlbWVudCwgbGFzdC53ZWlnaHQpO1xuICAgICAgICAvLyBTZXJpZSBzdWJzZWN1ZW50ZSBhbCBmYWxsbyBvIHBvciBkZWJham8gZGVsIHN1ZWxvIGRlbCByYW5nbzogYmFqYSB1biBpbmNyZW1lbnRvXG4gICAgICAgIGNvbnN0IHN0ZXBwZWQgPSByb3VuZFdvcmtvdXRXZWlnaHQoTWF0aC5tYXgoMCwgbGFzdC53ZWlnaHQgLSBpbmNyZW1lbnQpLCBpbmNyZW1lbnQsIGxhc3Qud2VpZ2h0KTtcbiAgICAgICAgd2VpZ2h0ID0gc3RlcHBlZCA8IGxhc3Qud2VpZ2h0XG4gICAgICAgICAgICA/IE1hdGgubWF4KGluY3JlbWVudCA+IDAgPyBpbmNyZW1lbnQgOiAwLjUsIHN0ZXBwZWQpXG4gICAgICAgICAgICA6IHJvdW5kV29ya291dFdlaWdodChNYXRoLm1heCgwLjUsIGxhc3Qud2VpZ2h0IC0gTWF0aC5tYXgoaW5jcmVtZW50LCAwLjUpKSwgaW5jcmVtZW50LCBsYXN0LndlaWdodCk7XG4gICAgICAgIHJlcHMgPSBNYXRoLm1pbihhZGpIaSwgTWF0aC5tYXgoYWRqTG8sIGxhc3QucmVwcykpO1xuICAgICAgICByYXRpb25hbGUgPSBsYXN0LnJpciA8PSAwXG4gICAgICAgICAgICA/IGBIb3kgUklSICR7bGFzdC5yaXJ9IGVuIGFsZ3VuYSBzZXJpZSDihpIgYmFqYSBhICR7d2VpZ2h0fSBrZyDDlyAke3JlcHN9LmBcbiAgICAgICAgICAgIDogYFJlcHMgYmFqbyBlbCByYW5nbyAke2FkakxvfeKAkyR7YWRqSGl9IOKGkiBiYWphIGEgJHt3ZWlnaHR9IGtnIMOXICR7cmVwc30uYDtcbiAgICB9XG4gICAgZWxzZSBpZiAobGFzdC5yaXIgPT09IDEgfHwgcmlyRHJvcCA+PSAyIHx8IChyZXBEcm9wID49IDIgJiYgbGFzdC5yaXIgPD0gMikpIHtcbiAgICAgICAgcnVsZSA9ICdmYXRpZ3VlLWhvbGQnO1xuICAgICAgICAvLyBGYXRpZ2E6IG1pc21vIHBlc28sIG5vIGVtcHVqYXIgcmVwc1xuICAgICAgICB3ZWlnaHQgPSBsYXN0LndlaWdodDtcbiAgICAgICAgcmVwcyA9IE1hdGgubWluKGFkakhpLCBNYXRoLm1heChhZGpMbywgbGFzdC5yZXBzKSk7XG4gICAgICAgIHJhdGlvbmFsZSA9IGBGYXRpZ2EgZGUgaG95IChSSVIgbWluICR7bWluUmlyfSkg4oaSIG1hbnTDqW4gJHt3ZWlnaHR9IGtnIMOXICR7cmVwc30uYDtcbiAgICB9XG4gICAgZWxzZSBpZiAoYXZnUmlyID49IDIuNSAmJiBtaW5SaXIgPj0gMiAmJiBsYXN0LnJlcHMgPj0gYWRqTG8pIHtcbiAgICAgICAgcnVsZSA9ICdjb21mb3J0YWJsZS1yZXBzJztcbiAgICAgICAgLy8gQ8OzbW9kbzogbWlzbW8gcGVzbywgKzEvKzIgcmVwcyAoZG9ibGUgcHJvZ3Jlc2nDs24gaW50cmEtc2VzacOzbiDigJQgbm8gY2xvbmFyIGxhIHNlcmllIGFudGVyaW9yKVxuICAgICAgICB3ZWlnaHQgPSBsYXN0LndlaWdodDtcbiAgICAgICAgY29uc3QgYnVtcCA9IGF2Z1JpciA+PSAzID8gMiA6IDE7XG4gICAgICAgIHJlcHMgPSBNYXRoLm1pbihhZGpIaSwgbGFzdC5yZXBzICsgYnVtcCk7XG4gICAgICAgIGlmIChyZXBzID4gbGFzdC5yZXBzKSB7XG4gICAgICAgICAgICByYXRpb25hbGUgPSBgU2VyaWVzIGRlIGhveSBjw7Ntb2RhcyAoUklSIG1pbiAke21pblJpcn0pIOKGkiAke3dlaWdodH0ga2cgw5cgJHtyZXBzfSAoKyR7cmVwcyAtIGxhc3QucmVwc30gcmVwKS5gO1xuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgLy8gWWEgZW4gZWwgdGVjaG8gZGVsIHJhbmdvIGNvbiBSSVIgYWx0bzogbGEgc3ViaWRhIGRlIHBlc28gZXMgZW50cmUgc2VzaW9uZXNcbiAgICAgICAgICAgIHJhdGlvbmFsZSA9IGBUZWNobyBkZWwgcmFuZ28gJHthZGpMb33igJMke2FkakhpfSBjb24gUklSIGFsdG8g4oaSIG1hbnTDqW4gJHt3ZWlnaHR9IGtnIMOXICR7cmVwc307IGxhIHByw7N4aW1hIHNlc2nDs24gc3ViZSBwZXNvLmA7XG4gICAgICAgIH1cbiAgICB9XG4gICAgZWxzZSB7XG4gICAgICAgIHJ1bGUgPSAnbmV1dHJhbC1ob2xkJztcbiAgICAgICAgLy8gTmV1dHJvIChSSVIgfjIpOiBtaXNtbyBwZXNvOyBzaSBhw7puIG5vIGxsZWdhcyBhbCB0ZWNobywgcGlkZSBhbCBtZW5vcyBsYXN0LnJlcHNcbiAgICAgICAgd2VpZ2h0ID0gbGFzdC53ZWlnaHQ7XG4gICAgICAgIHJlcHMgPSBNYXRoLm1pbihhZGpIaSwgTWF0aC5tYXgoYWRqTG8sIGxhc3QucmVwcykpO1xuICAgICAgICByYXRpb25hbGUgPSBgU2Vnw7puIHNlcmllcyBkZSBob3kgKFJJUiBtaW4gJHttaW5SaXJ9KSDihpIgJHt3ZWlnaHR9IGtnIMOXICR7cmVwc30uYDtcbiAgICB9XG4gICAgaWYgKHdlaWdodCA8PSAwIHx8IHJlcHMgPD0gMClcbiAgICAgICAgcmV0dXJuIGFic3RhaW4oJ2ludHJhJywgJ25vbnBvc2l0aXZlLXJlc3VsdCcpO1xuICAgIHJldHVybiB7IHJlY29tbWVuZGF0aW9uOiB7IHdlaWdodCwgcmVwcywgcmF0aW9uYWxlLCBwaGFzZSwgc291cmNlOiAnaW50cmEnIH0sXG4gICAgICAgIGV4cGxhbmF0aW9uOiB7IG1vZGU6ICdpbnRyYScsIHJ1bGUsIHJhbmdlOiB7IGxvOiBhZGpMbywgaGk6IGFkakhpIH0sIHBvc2l0aXZlU2V0Q291bnQ6IHNldHMubGVuZ3RoLFxuICAgICAgICAgICAgZmlyc3Q6IHsgLi4uZmlyc3QgfSwgbGFzdDogeyAuLi5sYXN0IH0sIG1pblJpciwgYXZnUmlyLCByaXJEcm9wLCByZXBEcm9wLFxuICAgICAgICAgICAgaW5jcmVtZW50LCByYXdXZWlnaHQsIHJvdW5kaW5nR3JpZCwgcmVzdWx0V2VpZ2h0OiB3ZWlnaHQsIHdlaWdodERlbHRhOiB3ZWlnaHQgLSBsYXN0LndlaWdodCxcbiAgICAgICAgICAgIGZhbGxiYWNrU3RlcDogcm91bmRpbmdHcmlkICE9IG51bGwgJiYgKHJ1bGUgPT09ICdmaXJzdC1mYWlsdXJlLWJhY2tvZmYnXG4gICAgICAgICAgICAgICAgPyAhKHJvdW5kV29ya291dFdlaWdodChyYXdXZWlnaHQsIGluY3JlbWVudCwgZmlyc3Qud2VpZ2h0KSA8IGZpcnN0LndlaWdodClcbiAgICAgICAgICAgICAgICA6ICEocm91bmRXb3Jrb3V0V2VpZ2h0KHJhd1dlaWdodCwgaW5jcmVtZW50LCBsYXN0LndlaWdodCkgPCBsYXN0LndlaWdodCkpLFxuICAgICAgICAgICAgbGltaXRhdGlvbnM6IFsnY2FsbGVyLW9yZGVyJywgJ2NhbGxlci1jb21wbGV0aW9uLWZpbHRlcicsICdyaXItcmVxdWlyZWQnXSB9IH07XG59XG4vKiogU3RhYmxlIHB1YmxpYyBwcm9qZWN0aW9ucy4gRXhwbGFuYXRpb25zIHJlbWFpbiBpbnRlcm5hbCBhbmQgYXJlIG5ldmVyIGFkZGVkXG4gKiB0byBVSSBEVE9zLCBwZXJzaXN0ZWQgc3VnZ2VzdGlvbnMsIG9wZXJhdGlvbnMsIHJlY2VpcHRzIG9yIHJlcXVlc3QgaGFzaGVzLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVXb3Jrb3V0U3VnZ2VzdGlvbihzZXNzaW9ucywgdGFyZ2V0UmVwcywgaW5jcmVtZW50LCBwaGFzZSA9IG51bGwpIHtcbiAgICByZXR1cm4gZXZhbHVhdGVXb3Jrb3V0U3VnZ2VzdGlvbihzZXNzaW9ucywgdGFyZ2V0UmVwcywgaW5jcmVtZW50LCBwaGFzZSkucmVjb21tZW5kYXRpb247XG59XG5leHBvcnQgZnVuY3Rpb24gc3VnZ2VzdE5leHRTZXRGcm9tVG9kYXkoY29tcGxldGVkVG9kYXksIG9wdHNPclRhcmdldFJlcHMgPSB7fSwgbGVnYWN5SW5jcmVtZW50ID0gMi41LCBsZWdhY3lQaGFzZSA9IG51bGwpIHtcbiAgICByZXR1cm4gZXZhbHVhdGVOZXh0U2V0RnJvbVRvZGF5KGNvbXBsZXRlZFRvZGF5LCBvcHRzT3JUYXJnZXRSZXBzLCBsZWdhY3lJbmNyZW1lbnQsIGxlZ2FjeVBoYXNlKS5yZWNvbW1lbmRhdGlvbjtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPXNtYXJ0TG9hZGluZy5qcy5tYXAiLCJpbXBvcnQgeyBlZmZlY3RpdmVXb3Jrb3V0U2V0LCBwYXJzZVJlcFJhbmdlIH0gZnJvbSAnLi9zbWFydExvYWRpbmcuanMnO1xuY29uc3QgQ09NTUVSQ0lBTF9DQUJMRV9VTklUX0tHID0gMC40NTM1OTIzNztcbmNvbnN0IFNURVBfU01BTExfQ0FCTEVfS0cgPSAyLjM7XG5jb25zdCBTVEVQX01FRF9DQUJMRV9LRyA9IDQuNTtcbmNvbnN0IFNURVBfTEFSR0VfQ0FCTEVfS0cgPSA2Ljg7XG5jb25zdCBNRVRSSUNfR1lNX1NURVBTID0gWzEsIDEuMjUsIDIsIDIuNSwgMywgNCwgNSwgNiwgNywgNy41LCA4LCAxMF07XG5jb25zdCBMSUdIVF9EVU1CQkVMTF9PUl9JU09MQVRJT05fUkUgPSAvbWFuY3Vlcm5hfGR1bWJiZWxsfGVsZXZhY2lbb8OzXW4oPzplcyk/XFxzK2xhdGVyYWx8ZWxldlxcLlxccypsYXRlcmFsfHBbYcOhXWphcm98dnVlbG98ZmFjZVxccypwdWxsfGN1cmxcXHMrKD86ZGVcXHMrKT9iW2nDrV1jZXBzfGN1cmxcXHMrbWFydGlsbG98Y3VybFxccytjb25jZW50cmFkb3xjdXJsXFxzK3ByZWRpY2Fkb3J8cGF0YWRhfGNvcGF8bXVbw7FuXWVjYXxhbnRlYnJhem98ZW5jb2dpbWllbnRvL2k7XG5jb25zdCBDQUJMRV9PUl9QVUxMRVlfUkUgPSAvcG9sZWF8Y2FibGV8Y3J1Y2VzfGphbFtvw7NdbnxwdWxsXFxzKm92ZXJ8Y29wYXxyb21wZWNyW2HDoV1uZW9zfGV4dGVuc2lbb8OzXW5cXHMrKD86ZGVcXHMrKT90cltpw61dY2Vwc3xlbGV2LipsYXRlcmFsL2k7XG5jb25zdCBCQVJCRUxMX09SX0hFQVZZX01BQ0hJTkVfUkUgPSAvYmFycmF8YmFyYmVsbHxzZW50YWRpbGxhfHByZXNzXFxzK2RlXFxzK2JhbmNhfGJhbmNhfHBlc29cXHMrbXVlcnRvfGRlYWRsaWZ0fGhpcFxccyp0aHJ1c3R8cHJlbnNhfGhhY2t8c21pdGh8aGFtbWVyfGV4dGVuc2lbb8OzXW5cXHMrZGVcXHMrY3VbYcOhXXxmZW1vcmFsfGFkdWN0b3Jlc3xyZW1vXFxzK21bYcOhXXF1aW5hfHJlbW9cXHMrY29uXFxzK2JhcnJhL2k7XG5mdW5jdGlvbiByb3VuZDEobikge1xuICAgIHJldHVybiBNYXRoLnJvdW5kKG4gKiAxMCkgLyAxMDtcbn1cbmZ1bmN0aW9uIHJvdW5kMihuKSB7XG4gICAgcmV0dXJuIE1hdGgucm91bmQobiAqIDEwMCkgLyAxMDA7XG59XG5mdW5jdGlvbiBpc0RlY2ltYWxDYWJsZVN0ZXAoc3RlcCkge1xuICAgIHJldHVybiBNYXRoLmFicyhzdGVwIC0gU1RFUF9TTUFMTF9DQUJMRV9LRykgPD0gMC4wOFxuICAgICAgICB8fCBNYXRoLmFicyhzdGVwIC0gMi4yNykgPD0gMC4wNVxuICAgICAgICB8fCBNYXRoLmFicyhzdGVwIC0gU1RFUF9NRURfQ0FCTEVfS0cpIDw9IDAuMDhcbiAgICAgICAgfHwgTWF0aC5hYnMoc3RlcCAtIDQuNTQpIDw9IDAuMDVcbiAgICAgICAgfHwgTWF0aC5hYnMoc3RlcCAtIFNURVBfTEFSR0VfQ0FCTEVfS0cpIDw9IDAuMDg7XG59XG4vKipcbiAqIERldGVjdGEgcGxhY2FzIGNvbWVyY2lhbGVzIGV0aXF1ZXRhZGFzIGVuIGtnIGNvbiBkZWNpbWFsZXMgZGUgZsOhYnJpY2FcbiAqICgyLjMsIDQuNSwgNi44LCA5LjEsIDExLjMsIDEzLjYsIDE1LjksIDE4LjEsIDIwLjQsIDIyLjcga2cuLi4pLlxuICovXG5mdW5jdGlvbiBsb29rc0xpa2VEZWNpbWFsQ2FibGVQbGF0ZSh3ZWlnaHQpIHtcbiAgICBpZiAoIU51bWJlci5pc0Zpbml0ZSh3ZWlnaHQpIHx8IHdlaWdodCA8PSAwKVxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgdW5pdHMgPSB3ZWlnaHQgLyBDT01NRVJDSUFMX0NBQkxFX1VOSVRfS0c7XG4gICAgY29uc3QgbmVhcmVzdDUgPSBNYXRoLnJvdW5kKHVuaXRzIC8gNSkgKiA1O1xuICAgIGlmIChuZWFyZXN0NSA8PSAwKVxuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgZXhwZWN0ZWRLZyA9IG5lYXJlc3Q1ICogQ09NTUVSQ0lBTF9DQUJMRV9VTklUX0tHO1xuICAgIGNvbnN0IGZyYWMgPSBNYXRoLmFicyh3ZWlnaHQgLSBNYXRoLnJvdW5kKHdlaWdodCkpO1xuICAgIGNvbnN0IGlzTm90SW50ZWdlck9ySGFsZiA9IGZyYWMgPiAwLjA1ICYmIE1hdGguYWJzKGZyYWMgLSAwLjUpID4gMC4wNTtcbiAgICByZXR1cm4gaXNOb3RJbnRlZ2VyT3JIYWxmICYmIE1hdGguYWJzKHdlaWdodCAtIGV4cGVjdGVkS2cpIDw9IDAuMjI7XG59XG5mdW5jdGlvbiBzbmFwRGVjaW1hbENhYmxlUGxhdGUodGFyZ2V0S2cpIHtcbiAgICBjb25zdCB1bml0cyA9IHRhcmdldEtnIC8gQ09NTUVSQ0lBTF9DQUJMRV9VTklUX0tHO1xuICAgIGNvbnN0IG5lYXJlc3Q1ID0gTWF0aC5tYXgoNSwgTWF0aC5yb3VuZCh1bml0cyAvIDUpICogNSk7XG4gICAgcmV0dXJuIHJvdW5kMShuZWFyZXN0NSAqIENPTU1FUkNJQUxfQ0FCTEVfVU5JVF9LRyk7XG59XG5mdW5jdGlvbiBjbGVhblBoYXNlKHBoYXNlKSB7XG4gICAgaWYgKCFwaGFzZSlcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgaWYgKHR5cGVvZiBwaGFzZSA9PT0gJ29iamVjdCcpXG4gICAgICAgIHJldHVybiBwaGFzZS5waGFzZSA/PyBudWxsO1xuICAgIHJldHVybiBwaGFzZTtcbn1cbmZ1bmN0aW9uIHBhcnNlVGltZXN0YW1wKHZhbHVlKSB7XG4gICAgaWYgKHZhbHVlID09IG51bGwpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IG1zID0gdmFsdWUgaW5zdGFuY2VvZiBEYXRlID8gdmFsdWUuZ2V0VGltZSgpIDogdHlwZW9mIHZhbHVlID09PSAnbnVtYmVyJyA/IHZhbHVlIDogRGF0ZS5wYXJzZSh2YWx1ZSk7XG4gICAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZShtcykgPyBtcyA6IG51bGw7XG59XG5mdW5jdGlvbiBkYXlzQmV0d2VlbihvbGRlciwgbmV3ZXIpIHtcbiAgICBjb25zdCBhID0gcGFyc2VUaW1lc3RhbXAob2xkZXIpO1xuICAgIGNvbnN0IGIgPSBwYXJzZVRpbWVzdGFtcChuZXdlcik7XG4gICAgaWYgKGEgPT0gbnVsbCB8fCBiID09IG51bGwpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIHJldHVybiBNYXRoLm1heCgwLCBNYXRoLmZsb29yKChiIC0gYSkgLyAoMjQgKiA2MCAqIDYwICogMTAwMCkpKTtcbn1cbmZ1bmN0aW9uIHNuYXBUb1N0YW5kYXJkU3RlcChkaWZmLCBpc0RlY2ltYWxDYWJsZVN0YWNrKSB7XG4gICAgLy8gU29sbyBhY2VwdGFyIHNhbHRvcyBkZWNpbWFsZXMgZGUgcG9sZWEgY29tZXJjaWFsICgyLjMsIDQuNSwgNi44IGtnKSBjdWFuZG9cbiAgICAvLyBlbCBoaXN0b3JpYWwgdXNhIHBsYWNhcyBpbXByZXNhcyBjb24gZXNhIHNlcmllIGRlY2ltYWwgZW4ga2c7IGVuIG3DoXF1aW5hc1xuICAgIC8vIGNvbiBwbGFjYXMgZW50ZXJhcyB5IHBlc2EgbWFnbsOpdGljYSAoKzIuMyBrZykgcHJlc2VydmFtb3MgZWwgc2FsdG8gYmFzZSAoNCwgNSwgNyBrZykuXG4gICAgaWYgKGlzRGVjaW1hbENhYmxlU3RhY2spIHtcbiAgICAgICAgaWYgKE1hdGguYWJzKGRpZmYgLSBTVEVQX1NNQUxMX0NBQkxFX0tHKSA8PSAwLjIpXG4gICAgICAgICAgICByZXR1cm4gU1RFUF9TTUFMTF9DQUJMRV9LRztcbiAgICAgICAgaWYgKE1hdGguYWJzKGRpZmYgLSBTVEVQX01FRF9DQUJMRV9LRykgPD0gMC4yNSlcbiAgICAgICAgICAgIHJldHVybiBTVEVQX01FRF9DQUJMRV9LRztcbiAgICAgICAgaWYgKE1hdGguYWJzKGRpZmYgLSBTVEVQX0xBUkdFX0NBQkxFX0tHKSA8PSAwLjE2KVxuICAgICAgICAgICAgcmV0dXJuIFNURVBfTEFSR0VfQ0FCTEVfS0c7XG4gICAgfVxuICAgIGZvciAoY29uc3QgY2FuZGlkYXRlIG9mIE1FVFJJQ19HWU1fU1RFUFMpIHtcbiAgICAgICAgaWYgKE1hdGguYWJzKGRpZmYgLSBjYW5kaWRhdGUpIDw9IDAuMTUpXG4gICAgICAgICAgICByZXR1cm4gY2FuZGlkYXRlO1xuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbn1cbmZ1bmN0aW9uIGFuYWx5emVIaXN0b3J5TG9hZHMoc2Vzc2lvbnMpIHtcbiAgICBpZiAoIXNlc3Npb25zIHx8IHNlc3Npb25zLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICByZXR1cm4geyBzdGVwOiBudWxsLCBvYnNlcnZlZExvYWRzOiBbXSwgaXNEZWNpbWFsQ2FibGVTdGFjazogZmFsc2UgfTtcbiAgICB9XG4gICAgY29uc3Qgd2VpZ2h0RnJlcSA9IG5ldyBNYXAoKTtcbiAgICBjb25zdCByZWNlbnRTZXNzaW9uVG9wcyA9IFtdO1xuICAgIGZvciAoY29uc3Qgc2Vzc2lvbiBvZiBzZXNzaW9ucy5zbGljZSgwLCAyMCkpIHtcbiAgICAgICAgbGV0IHNlc3NNYXggPSAwO1xuICAgICAgICBmb3IgKGNvbnN0IHJhdyBvZiBzZXNzaW9uPy5zZXRzID8/IFtdKSB7XG4gICAgICAgICAgICBjb25zdCBlZmYgPSBlZmZlY3RpdmVXb3Jrb3V0U2V0KHJhdyk7XG4gICAgICAgICAgICBpZiAoZWZmLndlaWdodCA+IDAgJiYgZWZmLnJlcHMgPiAwKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgdyA9IHJvdW5kMihlZmYud2VpZ2h0KTtcbiAgICAgICAgICAgICAgICB3ZWlnaHRGcmVxLnNldCh3LCAod2VpZ2h0RnJlcS5nZXQodykgPz8gMCkgKyAxKTtcbiAgICAgICAgICAgICAgICBpZiAodyA+IHNlc3NNYXgpXG4gICAgICAgICAgICAgICAgICAgIHNlc3NNYXggPSB3O1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmIChzZXNzTWF4ID4gMClcbiAgICAgICAgICAgIHJlY2VudFNlc3Npb25Ub3BzLnB1c2goc2Vzc01heCk7XG4gICAgfVxuICAgIGlmICh3ZWlnaHRGcmVxLnNpemUgPT09IDApIHtcbiAgICAgICAgcmV0dXJuIHsgc3RlcDogbnVsbCwgb2JzZXJ2ZWRMb2FkczogW10sIGlzRGVjaW1hbENhYmxlU3RhY2s6IGZhbHNlIH07XG4gICAgfVxuICAgIGNvbnN0IGFsbFVuaXF1ZSA9IFsuLi53ZWlnaHRGcmVxLmtleXMoKV0uc29ydCgoYSwgYikgPT4gYSAtIGIpO1xuICAgIGNvbnN0IG1heFcgPSBhbGxVbmlxdWVbYWxsVW5pcXVlLmxlbmd0aCAtIDFdO1xuICAgIC8vIFBsYWNhcyByZWFsZXMgb2JzZXJ2YWRhcyBkZWwgZXF1aXBvICg+PSAyNSUgZGVsIG3DoXhpbW8gcGFyYSBpbmNsdWlyIGJhY2stb2ZmcyByZWFsZXMpXG4gICAgY29uc3Qgb2JzZXJ2ZWRMb2FkcyA9IGFsbFVuaXF1ZS5maWx0ZXIodyA9PiB3ID49IG1heFcgKiAwLjI1KTtcbiAgICAvLyBEZXRlY3RhciBzaSBlc3RhIHBvbGVhIHVzYSBwbGFjYXMgY29uIGluY3JlbWVudG9zIGRlY2ltYWxlcyBlbiBrZyAoMi4zLCA0LjUsIDYuOCwgOS4xLCAxMS4zLi4uKVxuICAgIGxldCBkZWNpbWFsUGxhdGVIaXRzID0gMDtcbiAgICBsZXQgdG90YWxXZWlnaHRIaXRzID0gMDtcbiAgICBmb3IgKGNvbnN0IFt3LCBmcmVxXSBvZiB3ZWlnaHRGcmVxLmVudHJpZXMoKSkge1xuICAgICAgICB0b3RhbFdlaWdodEhpdHMgKz0gZnJlcTtcbiAgICAgICAgaWYgKGxvb2tzTGlrZURlY2ltYWxDYWJsZVBsYXRlKHcpKVxuICAgICAgICAgICAgZGVjaW1hbFBsYXRlSGl0cyArPSBmcmVxO1xuICAgIH1cbiAgICBjb25zdCBpc0RlY2ltYWxDYWJsZVN0YWNrID0gdG90YWxXZWlnaHRIaXRzID49IDIgJiYgZGVjaW1hbFBsYXRlSGl0cyAvIHRvdGFsV2VpZ2h0SGl0cyA+PSAwLjQ1O1xuICAgIC8vIFBhcmEgaW5mZXJpciBlbCBzYWx0byBwcmluY2lwYWwsIGVuZm9jYXJzZSBlbiBwZXNvcyBkZSB0cmFiYWpvICg+PSA1MCUgZGVsIG3DoXhpbW8pLlxuICAgIC8vIEVuIG3DoXF1aW5hcyBjb24gcGxhY2FzIGVudGVyYXMgeSBwZXNhIGFkaWNpb25hbCAoKzIuMyBrZyksIGFpc2xhciBsYXMgcGxhY2FzIGJhc2VcbiAgICAvLyBwYXJhIHF1ZSB1biArMi4zIGludGVybWVkaW8gKGVqLiA3NS4zIGVudHJlIDczIHkgODApIG5vIG9jdWx0ZSBlbCBzYWx0byByZWFsIGRlIDcga2cgbyA0IGtnLlxuICAgIGNvbnN0IHJhd1dvcmtpbmcgPSBhbGxVbmlxdWUuZmlsdGVyKHcgPT4gdyA+PSBtYXhXICogMC41KTtcbiAgICBjb25zdCBtZXRyaWNCYXNlV29ya2luZyA9ICFpc0RlY2ltYWxDYWJsZVN0YWNrXG4gICAgICAgID8gcmF3V29ya2luZy5maWx0ZXIodyA9PiBNYXRoLmFicyh3IC0gTWF0aC5yb3VuZCh3KSkgPD0gMC4wNSB8fCBNYXRoLmFicygodyAqIDIpICUgMiAtIDEpIDw9IDAuMDUpXG4gICAgICAgIDogW107XG4gICAgY29uc3Qgd29ya2luZ1dlaWdodHMgPSBtZXRyaWNCYXNlV29ya2luZy5sZW5ndGggPj0gMiAmJiBtZXRyaWNCYXNlV29ya2luZy5sZW5ndGggPj0gcmF3V29ya2luZy5sZW5ndGggKiAwLjVcbiAgICAgICAgPyBtZXRyaWNCYXNlV29ya2luZ1xuICAgICAgICA6IHJhd1dvcmtpbmc7XG4gICAgaWYgKHdvcmtpbmdXZWlnaHRzLmxlbmd0aCA8IDIpIHtcbiAgICAgICAgcmV0dXJuIHsgc3RlcDogaXNEZWNpbWFsQ2FibGVTdGFjayA/IFNURVBfU01BTExfQ0FCTEVfS0cgOiBudWxsLCBvYnNlcnZlZExvYWRzLCBpc0RlY2ltYWxDYWJsZVN0YWNrIH07XG4gICAgfVxuICAgIC8vIFBvbmRlcmFyIGNhZGEgZGlmZXJlbmNpYSBlbnRyZSBwbGFjYXMgY29uc2VjdXRpdmFzIHBvciBsYSBmcmVjdWVuY2lhIHJlYWwgZGUgdXNvXG4gICAgLy8gKGFzw60gdW5hIHNvbGEgc2VzacOzbiByYXJhIGNvbiAxMzcuNSBrZyBubyB2ZW5jZSBhIDEwIHNlc2lvbmVzIHVzYW5kbyBzYWx0b3MgZGUgMTAga2cpLlxuICAgIGNvbnN0IHNjb3JlcyA9IG5ldyBNYXAoKTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHdvcmtpbmdXZWlnaHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHdQcmV2ID0gd29ya2luZ1dlaWdodHNbaSAtIDFdO1xuICAgICAgICBjb25zdCB3Q3VyciA9IHdvcmtpbmdXZWlnaHRzW2ldO1xuICAgICAgICBjb25zdCBkaWZmID0gcm91bmQyKHdDdXJyIC0gd1ByZXYpO1xuICAgICAgICBpZiAoZGlmZiA8IDAuOCB8fCBkaWZmID4gMTUpXG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgY29uc3Qgc25hcHBlZCA9IHNuYXBUb1N0YW5kYXJkU3RlcChkaWZmLCBpc0RlY2ltYWxDYWJsZVN0YWNrKTtcbiAgICAgICAgaWYgKHNuYXBwZWQgIT0gbnVsbCkge1xuICAgICAgICAgICAgY29uc3QgcGFpclN1cHBvcnQgPSBNYXRoLm1pbih3ZWlnaHRGcmVxLmdldCh3UHJldikgPz8gMSwgd2VpZ2h0RnJlcS5nZXQod0N1cnIpID8/IDEpO1xuICAgICAgICAgICAgY29uc3Qgc2NvcmUgPSAxICsgTWF0aC5taW4oMywgcGFpclN1cHBvcnQpICogMC41O1xuICAgICAgICAgICAgc2NvcmVzLnNldChzbmFwcGVkLCAoc2NvcmVzLmdldChzbmFwcGVkKSA/PyAwKSArIHNjb3JlKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBpZiAoaXNEZWNpbWFsQ2FibGVTdGFjayAmJiBzY29yZXMuaGFzKFNURVBfU01BTExfQ0FCTEVfS0cpKSB7XG4gICAgICAgIHNjb3Jlcy5zZXQoU1RFUF9TTUFMTF9DQUJMRV9LRywgKHNjb3Jlcy5nZXQoU1RFUF9TTUFMTF9DQUJMRV9LRykgPz8gMCkgKyAxLjIpO1xuICAgIH1cbiAgICBpZiAoc2NvcmVzLnNpemUgPT09IDApIHtcbiAgICAgICAgcmV0dXJuIHsgc3RlcDogaXNEZWNpbWFsQ2FibGVTdGFjayA/IFNURVBfU01BTExfQ0FCTEVfS0cgOiBudWxsLCBvYnNlcnZlZExvYWRzLCBpc0RlY2ltYWxDYWJsZVN0YWNrIH07XG4gICAgfVxuICAgIGxldCBiZXN0U3RlcCA9IG51bGw7XG4gICAgbGV0IGJlc3RTY29yZSA9IC0xO1xuICAgIGZvciAoY29uc3QgW3N0ZXAsIHNjb3JlXSBvZiBzY29yZXMuZW50cmllcygpKSB7XG4gICAgICAgIGlmIChzY29yZSA+IGJlc3RTY29yZSArIDAuMDEgfHwgKE1hdGguYWJzKHNjb3JlIC0gYmVzdFNjb3JlKSA8PSAwLjAxICYmIGJlc3RTdGVwICE9IG51bGwgJiYgc3RlcCA8IGJlc3RTdGVwKSkge1xuICAgICAgICAgICAgYmVzdFNjb3JlID0gc2NvcmU7XG4gICAgICAgICAgICBiZXN0U3RlcCA9IHN0ZXA7XG4gICAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgICAgc3RlcDogYmVzdFN0ZXAsXG4gICAgICAgIG9ic2VydmVkTG9hZHMsXG4gICAgICAgIGlzRGVjaW1hbENhYmxlU3RhY2s6IGlzRGVjaW1hbENhYmxlU3RhY2sgfHwgKGJlc3RTdGVwICE9IG51bGwgJiYgaXNEZWNpbWFsQ2FibGVTdGVwKGJlc3RTdGVwKSksXG4gICAgfTtcbn1cbmV4cG9ydCBmdW5jdGlvbiByZXNvbHZlRXhlcmNpc2VMb2FkU3RlcChwYXJhbXMpIHtcbiAgICBjb25zdCB7IGV4ZXJjaXNlTmFtZSA9ICcnLCBjb25maWcsIHNlc3Npb25zLCBjdXJyZW50V2VpZ2h0IH0gPSBwYXJhbXM7XG4gICAgY29uc3QgcmF3TG9hZHMgPSBBcnJheS5pc0FycmF5KGNvbmZpZz8uYXZhaWxhYmxlTG9hZHMpXG4gICAgICAgID8gWy4uLm5ldyBTZXQoY29uZmlnLmF2YWlsYWJsZUxvYWRzLm1hcChOdW1iZXIpLmZpbHRlcihuID0+IE51bWJlci5pc0Zpbml0ZShuKSAmJiBuID4gMCkubWFwKHJvdW5kMikpXS5zb3J0KChhLCBiKSA9PiBhIC0gYilcbiAgICAgICAgOiBbXTtcbiAgICBpZiAocmF3TG9hZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBkaWZmcyA9IFtdO1xuICAgICAgICBmb3IgKGxldCBpID0gMTsgaSA8IHJhd0xvYWRzLmxlbmd0aDsgaSsrKVxuICAgICAgICAgICAgZGlmZnMucHVzaChyb3VuZDIocmF3TG9hZHNbaV0gLSByYXdMb2Fkc1tpIC0gMV0pKTtcbiAgICAgICAgY29uc3QgZmFsbGJhY2tJbmMgPSBjb25maWc/LmluY3JlbWVudCAhPSBudWxsICYmIE51bWJlci5pc0Zpbml0ZShjb25maWcuaW5jcmVtZW50KSAmJiBjb25maWcuaW5jcmVtZW50ID4gMFxuICAgICAgICAgICAgPyByb3VuZDIoY29uZmlnLmluY3JlbWVudClcbiAgICAgICAgICAgIDogNTtcbiAgICAgICAgY29uc3QgbWVkaWFuU3RlcCA9IGRpZmZzLmxlbmd0aCA+IDBcbiAgICAgICAgICAgID8gZGlmZnMuc29ydCgoYSwgYikgPT4gYSAtIGIpW01hdGguZmxvb3IoZGlmZnMubGVuZ3RoIC8gMildXG4gICAgICAgICAgICA6IGZhbGxiYWNrSW5jO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgICAgc3RlcDogbWVkaWFuU3RlcCxcbiAgICAgICAgICAgIHNvdXJjZTogJ2F2YWlsYWJsZS1sb2FkcycsXG4gICAgICAgICAgICBhdmFpbGFibGVMb2FkczogcmF3TG9hZHMsXG4gICAgICAgICAgICBvYnNlcnZlZExvYWRzOiByYXdMb2FkcyxcbiAgICAgICAgICAgIGlzRGVjaW1hbENhYmxlU3RhY2s6IGlzRGVjaW1hbENhYmxlU3RlcChtZWRpYW5TdGVwKSxcbiAgICAgICAgfTtcbiAgICB9XG4gICAgY29uc3QgaGlzdG9yeSA9IGFuYWx5emVIaXN0b3J5TG9hZHMoc2Vzc2lvbnMpO1xuICAgIGlmIChjb25maWc/LmluY3JlbWVudCAhPSBudWxsICYmIE51bWJlci5pc0Zpbml0ZShjb25maWcuaW5jcmVtZW50KSAmJiBjb25maWcuaW5jcmVtZW50ID4gMCkge1xuICAgICAgICBjb25zdCBpbmMgPSByb3VuZDIoY29uZmlnLmluY3JlbWVudCk7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBzdGVwOiBpbmMsXG4gICAgICAgICAgICBzb3VyY2U6ICdjb25maWd1cmVkJyxcbiAgICAgICAgICAgIGF2YWlsYWJsZUxvYWRzOiBbXSxcbiAgICAgICAgICAgIG9ic2VydmVkTG9hZHM6IGhpc3Rvcnkub2JzZXJ2ZWRMb2FkcyxcbiAgICAgICAgICAgIGlzRGVjaW1hbENhYmxlU3RhY2s6IGlzRGVjaW1hbENhYmxlU3RlcChpbmMpLFxuICAgICAgICB9O1xuICAgIH1cbiAgICBpZiAoaGlzdG9yeS5zdGVwICE9IG51bGwpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHN0ZXA6IGhpc3Rvcnkuc3RlcCxcbiAgICAgICAgICAgIHNvdXJjZTogJ2hpc3RvcnktaW5mZXJyZWQnLFxuICAgICAgICAgICAgYXZhaWxhYmxlTG9hZHM6IFtdLFxuICAgICAgICAgICAgb2JzZXJ2ZWRMb2FkczogaGlzdG9yeS5vYnNlcnZlZExvYWRzLFxuICAgICAgICAgICAgaXNEZWNpbWFsQ2FibGVTdGFjazogaGlzdG9yeS5pc0RlY2ltYWxDYWJsZVN0YWNrLFxuICAgICAgICB9O1xuICAgIH1cbiAgICBjb25zdCBlcXVpcCA9IChjb25maWc/LmVxdWlwbWVudCB8fCAnJykudG9Mb3dlckNhc2UoKTtcbiAgICBjb25zdCBleHBsaWNpdER1bWJiZWxsID0gL1xcYihkdW1iYmVsbHxtYW5jdWVybmEpXFxiLy50ZXN0KGVxdWlwKTtcbiAgICBjb25zdCBleHBsaWNpdENhYmxlID0gL1xcYihjYWJsZXxwb2xlYXxwdWxsZXkpXFxiLy50ZXN0KGVxdWlwKTtcbiAgICBjb25zdCBleHBsaWNpdEJhcmJlbGxPck1hY2hpbmUgPSAvXFxiKGJhcmJlbGx8YmFycmF8bWFjaGluZXxtW2HDoV1xdWluYXxzbWl0aHxoYW1tZXJ8cGxhdGUpXFxiLy50ZXN0KGVxdWlwKTtcbiAgICBjb25zdCBoYXNFeHBsaWNpdE5hbWVDYWJsZSA9IC9cXGIocG9sZWF8Y2FibGV8cHVsbGV5fGphbFtvw7NdbnxwdWxsZG93bnxwdWxsXFxzKm92ZXJ8Y3J1Y2VzfGZhY2VcXHMqcHVsbClcXGIvaS50ZXN0KGV4ZXJjaXNlTmFtZSk7XG4gICAgY29uc3QgaGFzRHVtYmJlbGxOYW1lID0gL1xcYihtYW5jdWVybmF8bWFuY3Vlcm5hc3xkdW1iYmVsbHxkYilcXGIvaS50ZXN0KGV4ZXJjaXNlTmFtZSk7XG4gICAgY29uc3QgaXNDYWJsZSA9IGV4cGxpY2l0Q2FibGUgfHwgKCFleHBsaWNpdER1bWJiZWxsICYmICFleHBsaWNpdEJhcmJlbGxPck1hY2hpbmUgJiYgKGhhc0V4cGxpY2l0TmFtZUNhYmxlIHx8ICghaGFzRHVtYmJlbGxOYW1lICYmIENBQkxFX09SX1BVTExFWV9SRS50ZXN0KGV4ZXJjaXNlTmFtZSkpKSk7XG4gICAgY29uc3QgaXNEdW1iYmVsbCA9IGV4cGxpY2l0RHVtYmJlbGxcbiAgICAgICAgfHwgKCFleHBsaWNpdENhYmxlICYmICFleHBsaWNpdEJhcmJlbGxPck1hY2hpbmUgJiYgKGhhc0R1bWJiZWxsTmFtZSB8fCAoTElHSFRfRFVNQkJFTExfT1JfSVNPTEFUSU9OX1JFLnRlc3QoZXhlcmNpc2VOYW1lKSAmJiAhQkFSQkVMTF9PUl9IRUFWWV9NQUNISU5FX1JFLnRlc3QoZXhlcmNpc2VOYW1lKSAmJiAhaXNDYWJsZSkpKTtcbiAgICBjb25zdCByZWZXZWlnaHQgPSBjdXJyZW50V2VpZ2h0ICE9IG51bGwgJiYgY3VycmVudFdlaWdodCA+IDBcbiAgICAgICAgPyBjdXJyZW50V2VpZ2h0XG4gICAgICAgIDogaGlzdG9yeS5vYnNlcnZlZExvYWRzLmxlbmd0aCA+IDBcbiAgICAgICAgICAgID8gaGlzdG9yeS5vYnNlcnZlZExvYWRzW2hpc3Rvcnkub2JzZXJ2ZWRMb2Fkcy5sZW5ndGggLSAxXVxuICAgICAgICAgICAgOiBudWxsO1xuICAgIGNvbnN0IGhhc0hhbGZLZyA9IHJlZldlaWdodCAhPSBudWxsICYmIE1hdGguYWJzKChyZWZXZWlnaHQgKiAyKSAlIDIgLSAxKSA8IDAuMDU7XG4gICAgY29uc3QgaXNEZWNpbWFsQ3VycmVudCA9IHJlZldlaWdodCAhPSBudWxsICYmIGxvb2tzTGlrZURlY2ltYWxDYWJsZVBsYXRlKHJlZldlaWdodCk7XG4gICAgaWYgKGlzQ2FibGUgJiYgKGlzRGVjaW1hbEN1cnJlbnQgfHwgKHJlZldlaWdodCAhPSBudWxsICYmIHJlZldlaWdodCA8PSAzNSkpKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBzdGVwOiBpc0RlY2ltYWxDdXJyZW50ID8gU1RFUF9TTUFMTF9DQUJMRV9LRyA6IDIuNSxcbiAgICAgICAgICAgIHNvdXJjZTogJ2VxdWlwbWVudC1kZWZhdWx0JyxcbiAgICAgICAgICAgIGF2YWlsYWJsZUxvYWRzOiBbXSxcbiAgICAgICAgICAgIG9ic2VydmVkTG9hZHM6IGhpc3Rvcnkub2JzZXJ2ZWRMb2FkcyxcbiAgICAgICAgICAgIGlzRGVjaW1hbENhYmxlU3RhY2s6IGlzRGVjaW1hbEN1cnJlbnQsXG4gICAgICAgIH07XG4gICAgfVxuICAgIGlmIChpc0R1bWJiZWxsIHx8IChyZWZXZWlnaHQgIT0gbnVsbCAmJiByZWZXZWlnaHQgPCAyMCAmJiAhQkFSQkVMTF9PUl9IRUFWWV9NQUNISU5FX1JFLnRlc3QoZXhlcmNpc2VOYW1lKSkpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICAgIHN0ZXA6IGlzRGVjaW1hbEN1cnJlbnQgPyBTVEVQX1NNQUxMX0NBQkxFX0tHIDogaGFzSGFsZktnID8gMi41IDogMixcbiAgICAgICAgICAgIHNvdXJjZTogJ2VxdWlwbWVudC1kZWZhdWx0JyxcbiAgICAgICAgICAgIGF2YWlsYWJsZUxvYWRzOiBbXSxcbiAgICAgICAgICAgIG9ic2VydmVkTG9hZHM6IGhpc3Rvcnkub2JzZXJ2ZWRMb2FkcyxcbiAgICAgICAgICAgIGlzRGVjaW1hbENhYmxlU3RhY2s6IGlzRGVjaW1hbEN1cnJlbnQsXG4gICAgICAgIH07XG4gICAgfVxuICAgIC8vIEdpbW5hc2lvIGNvbWVyY2lhbDogYmFycmEgY29uIGRpc2NvcyBtw61uaW1vcyBkZSAyLjUga2cgw5cgMiBsYWRvcyA9IDUga2csXG4gICAgLy8geSBiYXNlIGluaWNpYWwgZGUgNSBrZyBwYXJhIG3DoXF1aW5hcy9wb2xlYXMgcGVzYWRhcyBoYXN0YSBjb25maWd1cmFyIDQvNyBrZyBvIGluZmVyaXJsbyBkZWwgaGlzdG9yaWFsLlxuICAgIHJldHVybiB7XG4gICAgICAgIHN0ZXA6IDUsXG4gICAgICAgIHNvdXJjZTogJ2VxdWlwbWVudC1kZWZhdWx0JyxcbiAgICAgICAgYXZhaWxhYmxlTG9hZHM6IFtdLFxuICAgICAgICBvYnNlcnZlZExvYWRzOiBoaXN0b3J5Lm9ic2VydmVkTG9hZHMsXG4gICAgICAgIGlzRGVjaW1hbENhYmxlU3RhY2s6IGZhbHNlLFxuICAgIH07XG59XG4vKipcbiAqIEJ1c2NhIHVuYSBwbGFjYSBwcmV2aWFtZW50ZSBvYnNlcnZhZGEgZW4gZWwgaGlzdG9yaWFsIHJlYWwgZGVsIGVxdWlwb1xuICogY3VhbmRvIGVsIHVzdWFyaW8gbm8gY29uZmlndXLDsyBgYXZhaWxhYmxlTG9hZHNgIG1hbnVhbGVzLCBldml0YW5kbyBzdWdlcmlyXG4gKiBwZXNvcyBmYW50YXNtYSBjb21vIGA1NC4zIGtnYCBvIGA4LjYga2dgIGN1YW5kbyB5YSB1c8OzIGA1NCBrZ2AgdSBgMTEuMyBrZ2AuXG4gKi9cbmZ1bmN0aW9uIGZpbmRPYnNlcnZlZE5laWdoYm9yKGN1cnJlbnQsIGRpcmVjdGlvbiwgcmVzb2x2ZWQpIHtcbiAgICAvLyBTaSBlbCB1c3VhcmlvIGNvbmZpZ3Vyw7MgZXhwbMOtY2l0YW1lbnRlIGBpbmNyZW1lbnRgLCByZXNwZXRhciBlc2Ugc2FsdG8gZXhhY3RvIHNhbHZvIHF1ZSBjb2luY2lkYSBjb24gcGxhY2Egb2JzZXJ2YWRhIGNlcmNhbmFcbiAgICBpZiAocmVzb2x2ZWQuc291cmNlID09PSAnY29uZmlndXJlZCcpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IG9ic2VydmVkID0gcmVzb2x2ZWQub2JzZXJ2ZWRMb2FkcztcbiAgICBpZiAoIW9ic2VydmVkIHx8IG9ic2VydmVkLmxlbmd0aCA8IDIpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IG1pbkRlbHRhID0gTWF0aC5tYXgoMC44LCByZXNvbHZlZC5zdGVwICogMC40NSk7XG4gICAgY29uc3QgbWF4RGVsdGEgPSBNYXRoLm1heChyZXNvbHZlZC5zdGVwICogMS40NSwgcmVzb2x2ZWQuc3RlcCArIDIuNSk7XG4gICAgaWYgKGRpcmVjdGlvbiA9PT0gJ3VwJykge1xuICAgICAgICBjb25zdCBjYW5kaWRhdGVzID0gb2JzZXJ2ZWQuZmlsdGVyKHcgPT4gdyAtIGN1cnJlbnQgPj0gbWluRGVsdGEgJiYgdyAtIGN1cnJlbnQgPD0gbWF4RGVsdGEpO1xuICAgICAgICBpZiAoIWNhbmRpZGF0ZXMubGVuZ3RoKVxuICAgICAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICAgIHJldHVybiBjYW5kaWRhdGVzLnJlZHVjZSgoYmVzdCwgdykgPT4gKE1hdGguYWJzKCh3IC0gY3VycmVudCkgLSByZXNvbHZlZC5zdGVwKSA8IE1hdGguYWJzKChiZXN0IC0gY3VycmVudCkgLSByZXNvbHZlZC5zdGVwKSA/IHcgOiBiZXN0KSwgY2FuZGlkYXRlc1swXSk7XG4gICAgfVxuICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSBvYnNlcnZlZC5maWx0ZXIodyA9PiBjdXJyZW50IC0gdyA+PSBtaW5EZWx0YSAmJiBjdXJyZW50IC0gdyA8PSBtYXhEZWx0YSk7XG4gICAgaWYgKCFjYW5kaWRhdGVzLmxlbmd0aClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIGNhbmRpZGF0ZXMucmVkdWNlKChiZXN0LCB3KSA9PiAoTWF0aC5hYnMoKGN1cnJlbnQgLSB3KSAtIHJlc29sdmVkLnN0ZXApIDwgTWF0aC5hYnMoKGN1cnJlbnQgLSBiZXN0KSAtIHJlc29sdmVkLnN0ZXApID8gdyA6IGJlc3QpLCBjYW5kaWRhdGVzWzBdKTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBzdGVwVXBMb2FkKGN1cnJlbnQsIHJlc29sdmVkKSB7XG4gICAgaWYgKHJlc29sdmVkLmF2YWlsYWJsZUxvYWRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgbmV4dCA9IHJlc29sdmVkLmF2YWlsYWJsZUxvYWRzLmZpbmQodyA9PiB3ID4gY3VycmVudCArIDAuMDEpO1xuICAgICAgICByZXR1cm4gbmV4dCA/PyBudWxsO1xuICAgIH1cbiAgICBjb25zdCBvYnNlcnZlZE5leHQgPSBmaW5kT2JzZXJ2ZWROZWlnaGJvcihjdXJyZW50LCAndXAnLCByZXNvbHZlZCk7XG4gICAgaWYgKG9ic2VydmVkTmV4dCAhPSBudWxsKVxuICAgICAgICByZXR1cm4gb2JzZXJ2ZWROZXh0O1xuICAgIGNvbnN0IHJhd05leHQgPSBjdXJyZW50ICsgcmVzb2x2ZWQuc3RlcDtcbiAgICBpZiAocmVzb2x2ZWQuaXNEZWNpbWFsQ2FibGVTdGFjayB8fCBpc0RlY2ltYWxDYWJsZVN0ZXAocmVzb2x2ZWQuc3RlcCkpIHtcbiAgICAgICAgcmV0dXJuIHNuYXBEZWNpbWFsQ2FibGVQbGF0ZShyYXdOZXh0KTtcbiAgICB9XG4gICAgcmV0dXJuIHJvdW5kMihyYXdOZXh0KTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBzdGVwRG93bkxvYWQoY3VycmVudCwgcmVzb2x2ZWQpIHtcbiAgICBpZiAocmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBmb3IgKGxldCBpID0gcmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgICAgICAgIGlmIChyZXNvbHZlZC5hdmFpbGFibGVMb2Fkc1tpXSA8IGN1cnJlbnQgLSAwLjAxKVxuICAgICAgICAgICAgICAgIHJldHVybiByZXNvbHZlZC5hdmFpbGFibGVMb2Fkc1tpXTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gICAgY29uc3Qgb2JzZXJ2ZWRQcmV2ID0gZmluZE9ic2VydmVkTmVpZ2hib3IoY3VycmVudCwgJ2Rvd24nLCByZXNvbHZlZCk7XG4gICAgaWYgKG9ic2VydmVkUHJldiAhPSBudWxsKVxuICAgICAgICByZXR1cm4gb2JzZXJ2ZWRQcmV2O1xuICAgIGNvbnN0IHJhd1ByZXYgPSBjdXJyZW50IC0gcmVzb2x2ZWQuc3RlcDtcbiAgICBpZiAocmF3UHJldiA8PSAwKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBpZiAocmVzb2x2ZWQuaXNEZWNpbWFsQ2FibGVTdGFjayB8fCBpc0RlY2ltYWxDYWJsZVN0ZXAocmVzb2x2ZWQuc3RlcCkpIHtcbiAgICAgICAgY29uc3Qgc25hcHBlZCA9IHNuYXBEZWNpbWFsQ2FibGVQbGF0ZShyYXdQcmV2KTtcbiAgICAgICAgcmV0dXJuIHNuYXBwZWQgPCBjdXJyZW50IC0gMC4wMSA/IHNuYXBwZWQgOiByb3VuZDEocmF3UHJldik7XG4gICAgfVxuICAgIHJldHVybiByb3VuZDIocmF3UHJldik7XG59XG5leHBvcnQgZnVuY3Rpb24gZGVsb2FkTG9hZChjdXJyZW50LCByZXNvbHZlZCkge1xuICAgIGNvbnN0IHRhcmdldCA9IGN1cnJlbnQgKiAwLjg4O1xuICAgIGlmIChyZXNvbHZlZC5hdmFpbGFibGVMb2Fkcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IGxvd2VyID0gcmVzb2x2ZWQuYXZhaWxhYmxlTG9hZHMuZmlsdGVyKHcgPT4gdyA8IGN1cnJlbnQgLSAwLjAxKTtcbiAgICAgICAgaWYgKCFsb3dlci5sZW5ndGgpXG4gICAgICAgICAgICByZXR1cm4gY3VycmVudDtcbiAgICAgICAgcmV0dXJuIGxvd2VyLnJlZHVjZSgoYmVzdCwgdykgPT4gKE1hdGguYWJzKHcgLSB0YXJnZXQpIDwgTWF0aC5hYnMoYmVzdCAtIHRhcmdldCkgPyB3IDogYmVzdCksIGxvd2VyWzBdKTtcbiAgICB9XG4gICAgaWYgKHJlc29sdmVkLnNvdXJjZSAhPT0gJ2NvbmZpZ3VyZWQnICYmIHJlc29sdmVkLm9ic2VydmVkTG9hZHMgJiYgcmVzb2x2ZWQub2JzZXJ2ZWRMb2Fkcy5sZW5ndGggPj0gMikge1xuICAgICAgICBjb25zdCBsb3dlciA9IHJlc29sdmVkLm9ic2VydmVkTG9hZHMuZmlsdGVyKHcgPT4gdyA8IGN1cnJlbnQgLSAwLjAxICYmIHcgPj0gY3VycmVudCAqIDAuNzIpO1xuICAgICAgICBpZiAobG93ZXIubGVuZ3RoID4gMCkge1xuICAgICAgICAgICAgcmV0dXJuIGxvd2VyLnJlZHVjZSgoYmVzdCwgdykgPT4gKE1hdGguYWJzKHcgLSB0YXJnZXQpIDwgTWF0aC5hYnMoYmVzdCAtIHRhcmdldCkgPyB3IDogYmVzdCksIGxvd2VyWzBdKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICBjb25zdCBzdGVwc0Rvd24gPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKChjdXJyZW50ICogMC4xMikgLyByZXNvbHZlZC5zdGVwKSk7XG4gICAgY29uc3QgcmF3Q2FuZGlkYXRlID0gY3VycmVudCAtIHN0ZXBzRG93biAqIHJlc29sdmVkLnN0ZXA7XG4gICAgaWYgKHJhd0NhbmRpZGF0ZSA8PSAwKVxuICAgICAgICByZXR1cm4gY3VycmVudDtcbiAgICBpZiAocmVzb2x2ZWQuaXNEZWNpbWFsQ2FibGVTdGFjayB8fCBpc0RlY2ltYWxDYWJsZVN0ZXAocmVzb2x2ZWQuc3RlcCkpIHtcbiAgICAgICAgY29uc3Qgc25hcHBlZCA9IHNuYXBEZWNpbWFsQ2FibGVQbGF0ZShyYXdDYW5kaWRhdGUpO1xuICAgICAgICByZXR1cm4gc25hcHBlZCA8IGN1cnJlbnQgLSAwLjAxID8gc25hcHBlZCA6IHJvdW5kMShyYXdDYW5kaWRhdGUpO1xuICAgIH1cbiAgICByZXR1cm4gcm91bmQyKHJhd0NhbmRpZGF0ZSk7XG59XG4vKipcbiAqIEVzdGltYSByZXBzIHJlYWxpc3RhcyBhbCBzdWJpciBhbCBzaWd1aWVudGUgZXNjYWzDs24gKEVwbGV5IGNvbnNlcnZhZG9yKSxcbiAqIGFwdW50YW5kbyBhIGRlamFyIH4xIFJJUiBhbCBlc3RyZW5hciBjYXJnYSBudWV2YS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHByb2plY3RMYW5kaW5nUmVwcyh3ZWlnaHQsIHJlcHMsIHJpciwgbmV4dFdlaWdodCkge1xuICAgIGlmICh3ZWlnaHQgPD0gMCB8fCBuZXh0V2VpZ2h0IDw9IDAgfHwgcmVwcyA8PSAwKVxuICAgICAgICByZXR1cm4gMDtcbiAgICBjb25zdCBjb25zZXJ2YXRpdmVSaXIgPSByaXIgIT0gbnVsbCAmJiBOdW1iZXIuaXNGaW5pdGUocmlyKSA/IE1hdGgubWluKE1hdGgubWF4KDAsIHJpciksIDIpIDogMTtcbiAgICBjb25zdCBlZmZlY3RpdmVSZXBzID0gTWF0aC5taW4ocmVwcyArIGNvbnNlcnZhdGl2ZVJpciwgMzApO1xuICAgIGNvbnN0IGUxcm0gPSB3ZWlnaHQgKiAoMSArIGVmZmVjdGl2ZVJlcHMgLyAzMCk7XG4gICAgY29uc3QgbWF4QXROZXh0ID0gMzAgKiAoZTFybSAvIG5leHRXZWlnaHQgLSAxKTtcbiAgICByZXR1cm4gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChtYXhBdE5leHQgLSAxKSk7XG59XG5mdW5jdGlvbiByZXBzTmVlZGVkRm9yTGFuZGluZyh3ZWlnaHQsIG5leHRXZWlnaHQsIHRhcmdldExhbmRpbmdSZXBzLCBoaSkge1xuICAgIGlmICh3ZWlnaHQgPD0gMCB8fCBuZXh0V2VpZ2h0IDw9IDApXG4gICAgICAgIHJldHVybiBoaSArIDI7XG4gICAgY29uc3QgbmVlZGVkRTFybSA9IG5leHRXZWlnaHQgKiAoMSArICh0YXJnZXRMYW5kaW5nUmVwcyArIDEpIC8gMzApO1xuICAgIGNvbnN0IG5lZWRlZFRvdGFsUmVwcyA9IE1hdGguY2VpbCgzMCAqIChuZWVkZWRFMXJtIC8gd2VpZ2h0IC0gMSkpIC0gMTtcbiAgICByZXR1cm4gTWF0aC5tYXgoaGkgKyAxLCBNYXRoLm1pbihoaSArIDYsIG5lZWRlZFRvdGFsUmVwcykpO1xufVxuZnVuY3Rpb24gZXh0cmFjdFdvcmtpbmdTZXRzKHNlc3Npb24sIGxvKSB7XG4gICAgaWYgKCFzZXNzaW9uPy5zZXRzPy5sZW5ndGgpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHBvc2l0aXZlID0gc2Vzc2lvbi5zZXRzXG4gICAgICAgIC5maWx0ZXIocyA9PiBzICYmIHMuY29tcGxldGVkICE9PSBmYWxzZSlcbiAgICAgICAgLm1hcChlZmZlY3RpdmVXb3Jrb3V0U2V0KVxuICAgICAgICAuZmlsdGVyKHMgPT4gcy53ZWlnaHQgPiAwICYmIHMucmVwcyA+IDApO1xuICAgIGlmICghcG9zaXRpdmUubGVuZ3RoKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAvLyBJZ25vcmFyIHNpbmdsZXMvZG91YmxlcyBkZSBmdWVyemEgYWlzbGFkb3MgKDEtMiByZXBzKSBjdWFuZG8gbGEgcnV0aW5hIGVzIGRlIGhpcGVydHJvZmlhIChsbyA+IDMpXG4gICAgLy8geSBleGlzdGVuIG90cmFzIHNlcmllcyBkZSB0cmFiYWpvIHJlYWxlcyAoPj0gMyByZXBzKVxuICAgIGNvbnN0IG5vbkVnbyA9IGxvID4gMyA/IHBvc2l0aXZlLmZpbHRlcihzID0+IHMucmVwcyA+PSAzKSA6IHBvc2l0aXZlO1xuICAgIGNvbnN0IGJhc2UgPSBub25FZ28ubGVuZ3RoID4gMCA/IG5vbkVnbyA6IHBvc2l0aXZlO1xuICAgIC8vIEZpbHRyYXIgY2FsZW50YW1pZW50b3Mgb2J2aW9zICg8IDcyJSBkZWwgcGVzbyBtw6F4aW1vIGRlIGxhIHNlc2nDs24pXG4gICAgY29uc3QgbWF4VyA9IE1hdGgubWF4KC4uLmJhc2UubWFwKHMgPT4gcy53ZWlnaHQpKTtcbiAgICBjb25zdCBtYWluID0gYmFzZS5maWx0ZXIocyA9PiBzLndlaWdodCA+PSBtYXhXICogMC43Mik7XG4gICAgY29uc3QgcG9vbCA9IG1haW4ubGVuZ3RoID4gMCA/IG1haW4gOiBiYXNlO1xuICAgIC8vIFNpIGhheSBzZXJpZXMgcmVhbGVzIGNvbiBSSVIgPD0gMyB5IG90cmFzIG11eSBsaWdlcmFzIFJJUiA+PSA0LCBkZXNjYXJ0YXIgbGFzIGRlIGNhbGVudGFtaWVudG9cbiAgICBjb25zdCBpbnRlbnNlID0gcG9vbC5maWx0ZXIocyA9PiBzLnJpciA9PSBudWxsIHx8IE51bWJlcihzLnJpcikgPD0gMyk7XG4gICAgY29uc3Qgd29ya1Bvb2wgPSBpbnRlbnNlLmxlbmd0aCA+IDAgPyBpbnRlbnNlIDogcG9vbDtcbiAgICBjb25zdCB0b3BXZWlnaHQgPSBNYXRoLm1heCguLi53b3JrUG9vbC5tYXAocyA9PiBzLndlaWdodCkpO1xuICAgIGNvbnN0IHNldHNBdFdlaWdodCA9IHdvcmtQb29sLmZpbHRlcihzID0+IE1hdGguYWJzKHMud2VpZ2h0IC0gdG9wV2VpZ2h0KSA8IDAuMDEpO1xuICAgIGNvbnN0IGJlc3RSZXBzID0gTWF0aC5tYXgoLi4uc2V0c0F0V2VpZ2h0Lm1hcChzID0+IHMucmVwcykpO1xuICAgIGNvbnN0IG1pblJlcHMgPSBNYXRoLm1pbiguLi5zZXRzQXRXZWlnaHQubWFwKHMgPT4gcy5yZXBzKSk7XG4gICAgY29uc3QgcmlycyA9IHNldHNBdFdlaWdodFxuICAgICAgICAubWFwKHMgPT4gKHMucmlyICE9IG51bGwgJiYgTnVtYmVyLmlzRmluaXRlKE51bWJlcihzLnJpcikpID8gTnVtYmVyKHMucmlyKSA6IG51bGwpKVxuICAgICAgICAuZmlsdGVyKCh2KSA9PiB2ICE9IG51bGwpO1xuICAgIGNvbnN0IG1pblJpciA9IHJpcnMubGVuZ3RoID8gTWF0aC5taW4oLi4ucmlycykgOiBudWxsO1xuICAgIC8vIFJJUiBkZSBsYSBtZWpvciBzZXJpZSBlbiByZXBzIChzaSBoYXkgZW1wYXRlLCBlbCBtw6FzIGhvbGdhZG8pXG4gICAgY29uc3QgYmVzdFNldHMgPSBzZXRzQXRXZWlnaHQuZmlsdGVyKHMgPT4gcy5yZXBzID09PSBiZXN0UmVwcyk7XG4gICAgY29uc3QgYmVzdFNldFJpcnMgPSBiZXN0U2V0c1xuICAgICAgICAubWFwKHMgPT4gKHMucmlyICE9IG51bGwgJiYgTnVtYmVyLmlzRmluaXRlKE51bWJlcihzLnJpcikpID8gTnVtYmVyKHMucmlyKSA6IG51bGwpKVxuICAgICAgICAuZmlsdGVyKCh2KSA9PiB2ICE9IG51bGwpO1xuICAgIGNvbnN0IGJlc3RSaXIgPSBiZXN0U2V0Umlycy5sZW5ndGggPyBNYXRoLm1heCguLi5iZXN0U2V0UmlycykgOiBudWxsO1xuICAgIHJldHVybiB7IHdlaWdodDogcm91bmQyKHRvcFdlaWdodCksIGJlc3RSZXBzLCBtaW5SZXBzLCBiZXN0UmlyLCBtaW5SaXIsIHNldHNBdFdlaWdodCB9O1xufVxuLyoqXG4gKiBTdWdlcmVuY2lhIGVudHJlIHNlc2lvbmVzIGJhc2FkYSBlbiBmdW5kYW1lbnRvcyBkZSBoaXBlcnRyb2ZpYTpcbiAqIHJlc3BldGEgZWwgcmFuZ28gcmVhbCBkZSBsYSBydXRpbmEsIHVzYSBlc2NhbG9uZXMgcmVhbGVzIGRlIGVxdWlwbyAoaW5jbHV5ZW5kb1xuICogcGxhY2FzIG9ic2VydmFkYXMgeSB0b3JyZXMgZW4gbGlicmFzKSwgcHJveWVjdGEgZWwgYXRlcnJpemFqZSBkZSByZXBzIGFsIHNpZ3VpZW50ZVxuICogcGVzbyB5IGNvbnNpZGVyYSBkZXNjYW5zb3Mvb3V0bGllcnMgc2luIHJlY29ydGVzIGlycmVhbGlzdGFzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUh5cGVydHJvcGh5U3VnZ2VzdGlvbihzZXNzaW9ucywgdGFyZ2V0UmVwcywgb3B0aW9ucyA9IHt9KSB7XG4gICAgaWYgKCFzZXNzaW9ucyB8fCBzZXNzaW9ucy5sZW5ndGggPT09IDApXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IHJhbmdlID0gcGFyc2VSZXBSYW5nZSh0YXJnZXRSZXBzKTtcbiAgICBjb25zdCB7IGxvLCBoaSB9ID0gcmFuZ2U7XG4gICAgY29uc3QgcGhhc2UgPSBjbGVhblBoYXNlKG9wdGlvbnMucGhhc2UpO1xuICAgIGxldCBsYXRlc3RJZHggPSAtMTtcbiAgICBsZXQgbGF0ZXN0ID0gbnVsbDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNlc3Npb25zLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGNhbmRpZGF0ZSA9IGV4dHJhY3RXb3JraW5nU2V0cyhzZXNzaW9uc1tpXSwgbG8pO1xuICAgICAgICBpZiAoY2FuZGlkYXRlKSB7XG4gICAgICAgICAgICBsYXRlc3RJZHggPSBpO1xuICAgICAgICAgICAgbGF0ZXN0ID0gY2FuZGlkYXRlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICB9XG4gICAgaWYgKCFsYXRlc3QpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGxldCBwcmV2ID0gbnVsbDtcbiAgICBsZXQgcHJldlNlc3Npb247XG4gICAgZm9yIChsZXQgaSA9IGxhdGVzdElkeCArIDE7IGkgPCBzZXNzaW9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBjYW5kaWRhdGUgPSBleHRyYWN0V29ya2luZ1NldHMoc2Vzc2lvbnNbaV0sIGxvKTtcbiAgICAgICAgaWYgKGNhbmRpZGF0ZSkge1xuICAgICAgICAgICAgcHJldiA9IGNhbmRpZGF0ZTtcbiAgICAgICAgICAgIHByZXZTZXNzaW9uID0gc2Vzc2lvbnNbaV07XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgIH1cbiAgICBjb25zdCBzdGVwSW5mbyA9IHJlc29sdmVFeGVyY2lzZUxvYWRTdGVwKHtcbiAgICAgICAgbXVzY2xlR3JvdXA6IG9wdGlvbnMubXVzY2xlR3JvdXAsXG4gICAgICAgIGV4ZXJjaXNlTmFtZTogb3B0aW9ucy5leGVyY2lzZU5hbWUsXG4gICAgICAgIGNvbmZpZzogb3B0aW9ucy5jb25maWcsXG4gICAgICAgIHNlc3Npb25zLFxuICAgICAgICBjdXJyZW50V2VpZ2h0OiBsYXRlc3Qud2VpZ2h0LFxuICAgIH0pO1xuICAgIGNvbnN0IG5vd1JlZiA9IG9wdGlvbnMubm93ID8/IERhdGUubm93KCk7XG4gICAgY29uc3QgZ2FwRGF5cyA9IGRheXNCZXR3ZWVuKHNlc3Npb25zW2xhdGVzdElkeF0/LmRhdGUsIG5vd1JlZik7XG4gICAgY29uc3QgcHJldkdhcERheXMgPSBwcmV2U2Vzc2lvbiA/IGRheXNCZXR3ZWVuKHByZXZTZXNzaW9uLmRhdGUsIHNlc3Npb25zW2xhdGVzdElkeF0/LmRhdGUpIDogbnVsbDtcbiAgICBjb25zdCBtYWtlID0gKHdlaWdodCwgcmVwcywgcmF0aW9uYWxlLCBwcm9qZWN0ZWRMYW5kaW5nUmVwcyA9IG51bGwpID0+ICh7XG4gICAgICAgIHdlaWdodDogcm91bmQyKHdlaWdodCksXG4gICAgICAgIHJlcHM6IE1hdGgubWF4KDEsIE1hdGgucm91bmQocmVwcykpLFxuICAgICAgICByYXRpb25hbGUsXG4gICAgICAgIGJhc2VkT246IHNlc3Npb25zLmxlbmd0aCxcbiAgICAgICAgcGhhc2UsXG4gICAgICAgIHNvdXJjZTogJ2ludGVyJyxcbiAgICAgICAgc3RlcFVzZWQ6IHN0ZXBJbmZvLnN0ZXAsXG4gICAgICAgIHN0ZXBTb3VyY2U6IHN0ZXBJbmZvLnNvdXJjZSxcbiAgICAgICAgcHJvamVjdGVkTGFuZGluZ1JlcHMsXG4gICAgfSk7XG4gICAgLy8gMS4gRGVzY2FyZ2EgcGxhbmlmaWNhZGE6IGJhamEgfjEyJSBhbCBlc2NhbMOzbiByZWFsIGRlbCBlcXVpcG8gKG51bmNhIC41IGtnIGZpY3RpY2lvcylcbiAgICBpZiAocGhhc2UgPT09ICdkZWxvYWQnKSB7XG4gICAgICAgIGNvbnN0IHcgPSBkZWxvYWRMb2FkKGxhdGVzdC53ZWlnaHQsIHN0ZXBJbmZvKTtcbiAgICAgICAgcmV0dXJuIG1ha2UodywgbG8sIGBTZW1hbmEgZGUgZGVzY2FyZ2E6IGJhamEgYSAke3d9IGtnIMOXICR7bG99IHJlcHMgY29uIHTDqWNuaWNhIGxpbXBpYSAoUklSIDPigJM0KS5gKTtcbiAgICB9XG4gICAgLy8gMi4gUGF1c2EgbGFyZ2EgKHJldGVuY2nDs24gZGUgZnVlcnphIGJhc2FkYSBlbiBldmlkZW5jaWEpOlxuICAgIC8vICAgIC0gPiA0MiBkw61hcyAoNisgc2VtYW5hcyk6IHJldG9tYSAxIGVzY2Fsw7NuIGFiYWpvIHNhbHZvIHF1ZSBlbCBwYXNvIHNlYSA+MjIlIGRlbCBwZXNvIG8gbGEgw7psdGltYSBzZXNpw7NuIGhheWEgc2lkbyBtdXkgaG9sZ2FkYSAoUklSID49IDMpXG4gICAgLy8gICAgLSAxNeKAkzQyIGTDrWFzICgy4oCTNiBzZW1hbmFzKTogbGEgZnVlcnphIHNlIGNvbnNlcnZhIGJpZW47IGNvbnNvbGlkYSBtaXNtbyBwZXNvIGFudGVzIGRlIHN1YmlyXG4gICAgaWYgKGdhcERheXMgIT0gbnVsbCAmJiBnYXBEYXlzID4gNDIpIHtcbiAgICAgICAgY29uc3Qgd2FzVmVyeUVhc3kgPSBsYXRlc3QuYmVzdFJpciAhPSBudWxsICYmIGxhdGVzdC5iZXN0UmlyID49IDM7XG4gICAgICAgIGNvbnN0IGNhbmRpZGF0ZURvd24gPSB3YXNWZXJ5RWFzeSA/IG51bGwgOiBzdGVwRG93bkxvYWQobGF0ZXN0LndlaWdodCwgc3RlcEluZm8pO1xuICAgICAgICBjb25zdCBkcm9wUmF0aW8gPSBjYW5kaWRhdGVEb3duICE9IG51bGwgPyAobGF0ZXN0LndlaWdodCAtIGNhbmRpZGF0ZURvd24pIC8gbGF0ZXN0LndlaWdodCA6IDE7XG4gICAgICAgIGNvbnN0IHcgPSBjYW5kaWRhdGVEb3duICE9IG51bGwgJiYgZHJvcFJhdGlvIDw9IDAuMjIgPyBjYW5kaWRhdGVEb3duIDogbGF0ZXN0LndlaWdodDtcbiAgICAgICAgcmV0dXJuIG1ha2UodywgbG8sIHcgPCBsYXRlc3Qud2VpZ2h0XG4gICAgICAgICAgICA/IGBMbGV2YXMgJHtnYXBEYXlzfSBkw61hcyBzaW4gcmVnaXN0cmFyIGVzdGUgZWplcmNpY2lvOiByZXRvbWEgY29uICR7d30ga2cgw5cgJHtsb30gcmVwcyAoUklSIDLigJMzKSBwYXJhIHJlYWRhcHRhcnRlIHNpbiBmYXRpZ2EgZXhjZXNpdmEuYFxuICAgICAgICAgICAgOiBgTGxldmFzICR7Z2FwRGF5c30gZMOtYXMgc2luIHJlZ2lzdHJhciBlc3RlIGVqZXJjaWNpbzogcmV0b21hIGNvbiAke3d9IGtnIMOXICR7bG99IHJlcHMgY29udHJvbGFkYXMgKFJJUiAy4oCTMykuYCk7XG4gICAgfVxuICAgIGlmIChnYXBEYXlzICE9IG51bGwgJiYgZ2FwRGF5cyA+IDE0KSB7XG4gICAgICAgIGNvbnN0IHRhcmdldFIgPSBNYXRoLm1heChsbywgTWF0aC5taW4oaGksIGxhdGVzdC5iZXN0UmVwcykpO1xuICAgICAgICByZXR1cm4gbWFrZShsYXRlc3Qud2VpZ2h0LCB0YXJnZXRSLCBgUGFzYXJvbiAke2dhcERheXN9IGTDrWFzIGRlc2RlIGxhIMO6bHRpbWEgc2VzacOzbjogY29uc29saWRhICR7bGF0ZXN0LndlaWdodH0ga2cgw5cgJHt0YXJnZXRSfSByZXBzIGFudGVzIGRlIHN1YmlyIGNhcmdhLmApO1xuICAgIH1cbiAgICAvLyAzLiBQcm90ZWNjacOzbiBjb250cmEgZMOtYSBtYWxvIGFpc2xhZG8gKG1vbGVzdGlhL3ByaXNhKTogw7psdGltYSBzZXNpw7NuID4xNSUgbcOhcyBsaWdlcmEgcXVlIGxhIHBlbsO6bHRpbWEgcmVjaWVudGVcbiAgICBpZiAocHJldiAmJiBwcmV2LndlaWdodCA+IDAgJiYgbGF0ZXN0LndlaWdodCA8IHByZXYud2VpZ2h0ICogMC44NSAmJiAocHJldkdhcERheXMgPT0gbnVsbCB8fCBwcmV2R2FwRGF5cyA8PSAxNCkpIHtcbiAgICAgICAgY29uc3QgcmVzdW1lV2VpZ2h0ID0gcHJldi53ZWlnaHQ7XG4gICAgICAgIGNvbnN0IHJlc3VtZVJlcHMgPSBNYXRoLm1heChsbywgTWF0aC5taW4oaGksIHByZXYubWluUmVwcykpO1xuICAgICAgICByZXR1cm4gbWFrZShyZXN1bWVXZWlnaHQsIHJlc3VtZVJlcHMsIGBMYSDDumx0aW1hIHNlc2nDs24gKCR7bGF0ZXN0LndlaWdodH0ga2cpIGZ1ZSBhdMOtcGljYW1lbnRlIGxpZ2VyYSBmcmVudGUgYSB0dSByZWZlcmVuY2lhIHByZXZpYSAoJHtwcmV2LndlaWdodH0ga2cpOiByZXRvbWEgJHtyZXN1bWVXZWlnaHR9IGtnIMOXICR7cmVzdW1lUmVwc30gc2kgdGUgc2llbnRlcyByZWN1cGVyYWRvLmApO1xuICAgIH1cbiAgICAvLyA0LiBTb2JyZWNhcmdhIGV4Y2VzaXZhIHBlcnNpc3RlbnRlOiAyIHNlc2lvbmVzIHNlZ3VpZGFzIGRlYmFqbyBkZWwgc3VlbG8gZGVsIHJhbmdvIGNvbiBlc2Z1ZXJ6byBhbHRvXG4gICAgY29uc3QgbGF0ZXN0QmVsb3dIYXJkID0gbGF0ZXN0LmJlc3RSZXBzIDwgbG8gJiYgKGxhdGVzdC5taW5SaXIgPT0gbnVsbCB8fCBsYXRlc3QubWluUmlyIDw9IDEpO1xuICAgIGNvbnN0IHByZXZCZWxvd0hhcmQgPSBwcmV2ICE9IG51bGxcbiAgICAgICAgJiYgTWF0aC5hYnMocHJldi53ZWlnaHQgLSBsYXRlc3Qud2VpZ2h0KSA8IDAuMDFcbiAgICAgICAgJiYgcHJldi5iZXN0UmVwcyA8IGxvXG4gICAgICAgICYmIChwcmV2Lm1pblJpciA9PSBudWxsIHx8IHByZXYubWluUmlyIDw9IDEpO1xuICAgIGlmIChsYXRlc3RCZWxvd0hhcmQgJiYgcHJldkJlbG93SGFyZCkge1xuICAgICAgICBjb25zdCBkb3duID0gc3RlcERvd25Mb2FkKGxhdGVzdC53ZWlnaHQsIHN0ZXBJbmZvKTtcbiAgICAgICAgY29uc3QgZHJvcFJhdGlvID0gZG93biAhPSBudWxsID8gKGxhdGVzdC53ZWlnaHQgLSBkb3duKSAvIGxhdGVzdC53ZWlnaHQgOiAxO1xuICAgICAgICBpZiAoZG93biAhPSBudWxsICYmIGRyb3BSYXRpbyA8PSAwLjI4KSB7XG4gICAgICAgICAgICByZXR1cm4gbWFrZShkb3duLCBsbywgYERvcyBzZXNpb25lcyBzZWd1aWRhcyBwb3IgZGViYWpvIGRlICR7bG99IHJlcHMgY29uICR7bGF0ZXN0LndlaWdodH0ga2c6IGFqdXN0YSBhICR7ZG93bn0ga2cgw5cgJHtsb30gcGFyYSB2b2x2ZXIgYWwgcmFuZ28gZWZlY3Rpdm8gZGUgaGlwZXJ0cm9maWEuYCk7XG4gICAgICAgIH1cbiAgICB9XG4gICAgLy8gNS4gRG9ibGUgUHJvZ3Jlc2nDs24gRGluw6FtaWNhIChoaXBlcnRyb2ZpYSk6IGV2YWx1YXIgZGVzYmxvcXVlbyBhbCBzaWd1aWVudGUgZXNjYWzDs24gcmVhbFxuICAgIGNvbnN0IGFsbEhpdFRvcCA9IGxhdGVzdC5zZXRzQXRXZWlnaHQuZXZlcnkocyA9PiBzLnJlcHMgPj0gaGkpO1xuICAgIGNvbnN0IGFsbEF0T3JBYm92ZUZsb29yID0gbGF0ZXN0LnNldHNBdFdlaWdodC5ldmVyeShzID0+IHMucmVwcyA+PSBsbyk7XG4gICAgY29uc3QgdG9wU2V0V2l0aFJlc2VydmUgPSBsYXRlc3QuYmVzdFJlcHMgPj0gaGkgJiYgKGxhdGVzdC5iZXN0UmlyID09IG51bGwgfHwgbGF0ZXN0LmJlc3RSaXIgPj0gMSk7XG4gICAgY29uc3QgdG9wU2V0RXhjZWVkZWQgPSBsYXRlc3QuYmVzdFJlcHMgPj0gaGkgKyAxO1xuICAgIGNvbnN0IHJlYWR5VG9TdGVwVXAgPSBwaGFzZSA9PT0gJ2FjY3VtdWxhdGlvbidcbiAgICAgICAgPyAoYWxsSGl0VG9wIHx8ICh0b3BTZXRXaXRoUmVzZXJ2ZSAmJiBsYXRlc3QubWluUmVwcyA+PSBNYXRoLm1heChsbywgaGkgLSAxKSkpXG4gICAgICAgIDogcGhhc2UgPT09ICdpbnRlbnNpZmljYXRpb24nXG4gICAgICAgICAgICA/IChhbGxIaXRUb3AgfHwgKGxhdGVzdC5iZXN0UmVwcyA+PSBoaSAmJiBhbGxBdE9yQWJvdmVGbG9vcikpXG4gICAgICAgICAgICA6IChhbGxIaXRUb3AgfHwgdG9wU2V0RXhjZWVkZWQgfHwgKHRvcFNldFdpdGhSZXNlcnZlICYmIGFsbEF0T3JBYm92ZUZsb29yKSk7XG4gICAgaWYgKHJlYWR5VG9TdGVwVXApIHtcbiAgICAgICAgY29uc3QgbmV4dFdlaWdodCA9IHN0ZXBVcExvYWQobGF0ZXN0LndlaWdodCwgc3RlcEluZm8pO1xuICAgICAgICBpZiAobmV4dFdlaWdodCA9PSBudWxsKSB7XG4gICAgICAgICAgICBjb25zdCBuZXh0UmVwcyA9IGxhdGVzdC5iZXN0UmVwcyArIDE7XG4gICAgICAgICAgICByZXR1cm4gbWFrZShsYXRlc3Qud2VpZ2h0LCBuZXh0UmVwcywgYFlhIGVzdMOhcyBlbiBsYSBwbGFjYSBtw6F4aW1hIGNvbmZpZ3VyYWRhICgke2xhdGVzdC53ZWlnaHR9IGtnKTogcHJvZ3Jlc2EgYSAke25leHRSZXBzfSByZXBzIG8gYWdyZWdhIHVuYSBzZXJpZS5gKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBqdW1wUmF0aW8gPSAobmV4dFdlaWdodCAtIGxhdGVzdC53ZWlnaHQpIC8gbGF0ZXN0LndlaWdodDtcbiAgICAgICAgY29uc3QgbGFuZGluZyA9IHByb2plY3RMYW5kaW5nUmVwcyhsYXRlc3Qud2VpZ2h0LCBsYXRlc3QuYmVzdFJlcHMsIGxhdGVzdC5iZXN0UmlyLCBuZXh0V2VpZ2h0KTtcbiAgICAgICAgLy8gUGFyYSBzYWx0b3MgZ3JhbmRlcyAoPjE1JSwgZWouIHBvbGVhcyBkZSA3IGtnIGVuIHBlc29zIGJham9zKSwgZXhpZ2UgYXRlcnJpemFyIGFsIG1lbm9zIGVuIG1heCg1LCBsbyAtIDEpXG4gICAgICAgIGNvbnN0IG1pblNhZmVMYW5kaW5nID0gTWF0aC5tYXgoNSwganVtcFJhdGlvID4gMC4xNSA/IGxvIC0gMSA6IGxvKTtcbiAgICAgICAgaWYgKGxhbmRpbmcgPj0gbWluU2FmZUxhbmRpbmcgfHwgbGF0ZXN0LmJlc3RSZXBzID49IGhpICsgNiB8fCBqdW1wUmF0aW8gPD0gMC4xKSB7XG4gICAgICAgICAgICBjb25zdCBzdWdnZXN0ZWRSZXBzID0gbG8gPT09IGhpID8gbG8gOiBNYXRoLm1heChsbywgTWF0aC5taW4oaGkgLSAxLCBNYXRoLm1heChsbywgbGFuZGluZykpKTtcbiAgICAgICAgICAgIGNvbnN0IGRlbHRhID0gcm91bmQyKG5leHRXZWlnaHQgLSBsYXRlc3Qud2VpZ2h0KTtcbiAgICAgICAgICAgIGNvbnN0IHJhdGlvbmFsZSA9IGxhbmRpbmcgPCBsb1xuICAgICAgICAgICAgICAgID8gYERvbWluYXN0ZSAke2xhdGVzdC53ZWlnaHR9IGtnIMOXICR7bGF0ZXN0LmJlc3RSZXBzfTogc3ViZSArJHtkZWx0YX0ga2cgYSAke25leHRXZWlnaHR9IGtnIHkgYXB1bnRhIGFsIHN1ZWxvIGRlICR7c3VnZ2VzdGVkUmVwc30gcmVwcyAoYXRlcnJpemFqZSBlc3RpbWFkbyB+JHtNYXRoLm1heCgxLCBsYW5kaW5nKX0gcmVwcykuYFxuICAgICAgICAgICAgICAgIDogYERvbWluYXN0ZSAke2xhdGVzdC53ZWlnaHR9IGtnIMOXICR7bGF0ZXN0LmJlc3RSZXBzfTogc3ViZSArJHtkZWx0YX0ga2cgYSAke25leHRXZWlnaHR9IGtnIChhdGVycml6YWplIGVzdGltYWRvIH4ke3N1Z2dlc3RlZFJlcHN9IHJlcHMpLmA7XG4gICAgICAgICAgICByZXR1cm4gbWFrZShuZXh0V2VpZ2h0LCBzdWdnZXN0ZWRSZXBzLCByYXRpb25hbGUsIGxhbmRpbmcpO1xuICAgICAgICB9XG4gICAgICAgIC8vIEVsIHNpZ3VpZW50ZSBlc2NhbMOzbiBkZSBsYSBtw6FxdWluYS9wb2xlYSBlcyBkZW1hc2lhZG8gZ3JhbmRlIHRvZGF2w61hIOKGkiBleHRlbmRlciByZXBzIGVuIGVsIHBlc28gYWN0dWFsXG4gICAgICAgIGNvbnN0IG5lZWRlZCA9IHJlcHNOZWVkZWRGb3JMYW5kaW5nKGxhdGVzdC53ZWlnaHQsIG5leHRXZWlnaHQsIG1pblNhZmVMYW5kaW5nLCBoaSk7XG4gICAgICAgIGNvbnN0IGJ1bXAgPSBsYXRlc3QuYmVzdFJpciAhPSBudWxsICYmIGxhdGVzdC5iZXN0UmlyID49IDMgPyAyIDogMTtcbiAgICAgICAgY29uc3QgdGFyZ2V0UiA9IE1hdGgubWluKG5lZWRlZCwgTWF0aC5tYXgobGF0ZXN0LmJlc3RSZXBzICsgYnVtcCwgaGkgKyAxKSk7XG4gICAgICAgIGNvbnN0IGRlbHRhID0gcm91bmQyKG5leHRXZWlnaHQgLSBsYXRlc3Qud2VpZ2h0KTtcbiAgICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChqdW1wUmF0aW8gKiAxMDApO1xuICAgICAgICByZXR1cm4gbWFrZShsYXRlc3Qud2VpZ2h0LCB0YXJnZXRSLCBgRWwgc2lndWllbnRlIGVzY2Fsw7NuICgke25leHRXZWlnaHR9IGtnLCArJHtkZWx0YX0ga2cgLyArJHtwY3R9JSkgYcO6biB0ZSBzYWNhcsOtYSBkZWwgcmFuZ286IGNvbnNvbGlkYSAke2xhdGVzdC53ZWlnaHR9IGtnIMOXICR7dGFyZ2V0Un0gcmVwcyBhbnRlcyBkZSBzdWJpci5gLCBsYW5kaW5nKTtcbiAgICB9XG4gICAgLy8gNi4gUHJvZ3Jlc2nDs24gZGUgcmVwZXRpY2lvbmVzIGVuIGxhIGNhcmdhIGFjdHVhbFxuICAgIGlmIChsYXRlc3QuYmVzdFJlcHMgPj0gaGkgJiYgIWFsbEF0T3JBYm92ZUZsb29yKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldFIgPSBNYXRoLm1pbihoaSwgTWF0aC5tYXgobG8sIGxhdGVzdC5taW5SZXBzICsgMSkpO1xuICAgICAgICByZXR1cm4gbWFrZShsYXRlc3Qud2VpZ2h0LCB0YXJnZXRSLCBgVHUgbWVqb3Igc2VyaWUgbGxlZ8OzIGEgJHtsYXRlc3QuYmVzdFJlcHN9IHJlcHMsIHBlcm8gYmFqYXN0ZSBkZSAke2xvfSBlbiBvdHJhIHNlcmllOiBtYW50w6luICR7bGF0ZXN0LndlaWdodH0ga2cgeSBzdWJlIGxhcyBzZXJpZXMgcG9zdGVyaW9yZXMgYSAke3RhcmdldFJ9KyByZXBzLmApO1xuICAgIH1cbiAgICBpZiAobGF0ZXN0LmJlc3RSZXBzIDwgbG8pIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0UiA9IE1hdGgubWluKGxvLCBsYXRlc3QuYmVzdFJlcHMgKyAxKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGF0ZXN0LndlaWdodCwgdGFyZ2V0UiwgYMOabHRpbWEgcmVmZXJlbmNpYSAke2xhdGVzdC53ZWlnaHR9IGtnIMOXICR7bGF0ZXN0LmJlc3RSZXBzfSAoYmFqbyBlbCByYW5nbyAke2xvfeKAkyR7aGl9KTogbWFudMOpbiBlbCBwZXNvIHkgYnVzY2EgJHt0YXJnZXRSfSByZXBzIGxpbXBpYXMuYCk7XG4gICAgfVxuICAgIGNvbnN0IGJ1bXAgPSBsYXRlc3QuYmVzdFJpciAhPSBudWxsICYmIGxhdGVzdC5iZXN0UmlyID49IDMgPyAyIDogMTtcbiAgICBjb25zdCB0YXJnZXRSID0gTWF0aC5taW4oaGksIGxhdGVzdC5iZXN0UmVwcyArIGJ1bXApO1xuICAgIGNvbnN0IHJpck5vdGUgPSBsYXRlc3QuYmVzdFJpciAhPSBudWxsID8gYCAoUklSICR7bGF0ZXN0LmJlc3RSaXJ9KWAgOiAnJztcbiAgICByZXR1cm4gbWFrZShsYXRlc3Qud2VpZ2h0LCB0YXJnZXRSLCBgw5psdGltYSBzZXNpw7NuICR7bGF0ZXN0LndlaWdodH0ga2cgw5cgJHtsYXRlc3QuYmVzdFJlcHN9JHtyaXJOb3RlfTogbWFudMOpbiBlbCBwZXNvIHkgYnVzY2EgJHt0YXJnZXRSfSByZXBzLmApO1xufVxuLyoqXG4gKiBBdXRvcnJlZ3VsYWNpw7NuIGludHJhLXNlc2nDs24gcmVhbGlzdGEgcGFyYSBoaXBlcnRyb2ZpYTpcbiAqIC0gUklSIDAgZGVudHJvIGRlbCByYW5nbyBtYW50aWVuZSBlbCBtaXNtbyBwZXNvIChhc3VtaWVuZG8gY2HDrWRhIG5vcm1hbCBkZSBmYXRpZ2EpLlxuICogLSBTb2xvIGNvbXBhcmEgY2HDrWRhIGRlIHJlcHMvUklSIGVudHJlIHNlcmllcyBkZWwgTUlTTU8gcGVzbyAobnVuY2EgY29udHJhIHNlcmllcyBkZSBhcHJveGltYWNpw7NuKS5cbiAqIC0gU29sbyBzdWdpZXJlIGJhamFyIDEgZXNjYWzDs24gcmVhbCBkZWwgYXBhcmF0byBzaSBjYcOtc3RlIGNsYXJhbWVudGUgZGViYWpvIGRlIGBsb2AgbyB0cmFzIGZhdGlnYSBzZXZlcmEgYWN1bXVsYWRhLlxuICogLSBTaSBlbXBlemFzdGUgZGVtYXNpYWRvIGxpZ2VybyBlbiBTZXJpZSAxIChSSVIgPj0gMyBhbCB0ZWNobyksIHN1Z2llcmUgY2FsaWJyYXIgKzEgZXNjYWzDs24gaG95LlxuICovXG5leHBvcnQgZnVuY3Rpb24gc3VnZ2VzdEh5cGVydHJvcGh5TmV4dFNldChjb21wbGV0ZWRUb2RheSwgb3B0aW9ucyA9IHt9KSB7XG4gICAgaWYgKCFjb21wbGV0ZWRUb2RheSB8fCBjb21wbGV0ZWRUb2RheS5sZW5ndGggPT09IDApXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGxvID0gb3B0aW9ucy5sbyA/PyA4O1xuICAgIGNvbnN0IGhpID0gb3B0aW9ucy5oaSA/PyAxMjtcbiAgICBjb25zdCBwaGFzZSA9IGNsZWFuUGhhc2Uob3B0aW9ucy5waGFzZSk7XG4gICAgY29uc3QgcGFyc2VkID0gY29tcGxldGVkVG9kYXlcbiAgICAgICAgLm1hcChzID0+ICh7XG4gICAgICAgIHdlaWdodDogcm91bmQyKE51bWJlcihzLndlaWdodCkgfHwgMCksXG4gICAgICAgIHJlcHM6IE1hdGgucm91bmQoTnVtYmVyKHMucmVwcykgfHwgMCksXG4gICAgICAgIHJpcjogcy5yaXIgIT0gbnVsbCAmJiBzLnJpciAhPT0gJycgJiYgTnVtYmVyLmlzRmluaXRlKE51bWJlcihzLnJpcikpID8gTnVtYmVyKHMucmlyKSA6IG51bGwsXG4gICAgfSkpXG4gICAgICAgIC5maWx0ZXIocyA9PiBzLndlaWdodCA+IDAgJiYgcy5yZXBzID4gMCk7XG4gICAgY29uc3Qgc2V0cyA9IHBhcnNlZC5maWx0ZXIoKHMpID0+IHMucmlyICE9IG51bGwpO1xuICAgIGlmICghc2V0cy5sZW5ndGggfHwgc2V0cy5sZW5ndGggIT09IHBhcnNlZC5sZW5ndGgpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGZpcnN0ID0gc2V0c1swXTtcbiAgICBjb25zdCBsYXN0ID0gc2V0c1tzZXRzLmxlbmd0aCAtIDFdO1xuICAgIC8vIE1lZGlyIGZhdGlnYSDDum5pY2FtZW50ZSBlbnRyZSBzZXJpZXMgcmVhbGl6YWRhcyBjb24gZWwgTUlTTU8gcGVzbyBhY3R1YWwgKG5vIGNvbnRyYSByYW1wYXMgZGUgY2FsZW50YW1pZW50bylcbiAgICBjb25zdCBzYW1lV2VpZ2h0U2V0cyA9IHNldHMuZmlsdGVyKHMgPT4gTWF0aC5hYnMocy53ZWlnaHQgLSBsYXN0LndlaWdodCkgPCAwLjAxKTtcbiAgICBjb25zdCBmaXJzdEF0U2FtZSA9IHNhbWVXZWlnaHRTZXRzWzBdO1xuICAgIGNvbnN0IHJpckRyb3AgPSBzYW1lV2VpZ2h0U2V0cy5sZW5ndGggPj0gMiA/IGZpcnN0QXRTYW1lLnJpciAtIGxhc3QucmlyIDogMDtcbiAgICBjb25zdCByZXBEcm9wID0gc2FtZVdlaWdodFNldHMubGVuZ3RoID49IDIgPyBmaXJzdEF0U2FtZS5yZXBzIC0gbGFzdC5yZXBzIDogMDtcbiAgICBjb25zdCBzdGVwSW5mbyA9IHJlc29sdmVFeGVyY2lzZUxvYWRTdGVwKHtcbiAgICAgICAgbXVzY2xlR3JvdXA6IG9wdGlvbnMubXVzY2xlR3JvdXAsXG4gICAgICAgIGV4ZXJjaXNlTmFtZTogb3B0aW9ucy5leGVyY2lzZU5hbWUsXG4gICAgICAgIGNvbmZpZzogb3B0aW9ucy5jb25maWcsXG4gICAgICAgIHNlc3Npb25zOiBvcHRpb25zLmhpc3RvcnlTZXNzaW9ucyxcbiAgICAgICAgY3VycmVudFdlaWdodDogbGFzdC53ZWlnaHQsXG4gICAgfSk7XG4gICAgY29uc3QgbWFrZSA9ICh3ZWlnaHQsIHJlcHMsIHJhdGlvbmFsZSkgPT4gKHtcbiAgICAgICAgd2VpZ2h0OiByb3VuZDIod2VpZ2h0KSxcbiAgICAgICAgcmVwczogTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChyZXBzKSksXG4gICAgICAgIHJhdGlvbmFsZSxcbiAgICAgICAgYmFzZWRPbjogc2V0cy5sZW5ndGgsXG4gICAgICAgIHBoYXNlLFxuICAgICAgICBzb3VyY2U6ICdpbnRyYScsXG4gICAgICAgIHN0ZXBVc2VkOiBzdGVwSW5mby5zdGVwLFxuICAgICAgICBzdGVwU291cmNlOiBzdGVwSW5mby5zb3VyY2UsXG4gICAgfSk7XG4gICAgLy8gMS4gU2VyaWUgMSBjbGFyYW1lbnRlIG11eSBsaWdlcmEgKGNhbGlicmFjacOzbiBlbiBlbCBtaXNtbyBkw61hKVxuICAgIGlmIChzZXRzLmxlbmd0aCA9PT0gMSAmJiBmaXJzdC5yaXIgPj0gMyAmJiBmaXJzdC5yZXBzID49IGhpICYmIHBoYXNlICE9PSAnZGVsb2FkJykge1xuICAgICAgICBjb25zdCBuZXh0VyA9IHN0ZXBVcExvYWQoZmlyc3Qud2VpZ2h0LCBzdGVwSW5mbyk7XG4gICAgICAgIGlmIChuZXh0VyAhPSBudWxsKSB7XG4gICAgICAgICAgICBjb25zdCBsYW5kaW5nID0gcHJvamVjdExhbmRpbmdSZXBzKGZpcnN0LndlaWdodCwgZmlyc3QucmVwcywgZmlyc3QucmlyLCBuZXh0Vyk7XG4gICAgICAgICAgICBpZiAobGFuZGluZyA+PSBsbykge1xuICAgICAgICAgICAgICAgIGNvbnN0IHRhcmdldFIgPSBsbyA9PT0gaGkgPyBsbyA6IE1hdGgubWF4KGxvLCBNYXRoLm1pbihoaSwgbGFuZGluZykpO1xuICAgICAgICAgICAgICAgIHJldHVybiBtYWtlKG5leHRXLCB0YXJnZXRSLCBgU2VyaWUgMSBtdXkgY8OzbW9kYSAoJHtmaXJzdC53ZWlnaHR9IGtnIMOXICR7Zmlyc3QucmVwc30gYSBSSVIgJHtmaXJzdC5yaXJ9KTogcHVlZGVzIHN1YmlyIGEgJHtuZXh0V30ga2cgw5cgJHt0YXJnZXRSfSBob3kuYCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG4gICAgLy8gMi4gUGVzbyBleGNlc2l2byBob3k6IGNhw61zdGUgcG9yIGRlYmFqbyBkZWwgbcOtbmltbyBkZWwgcmFuZ28gKHJlcHMgPCBsbykuXG4gICAgLy8gICAgU2kgc29sbyBmYWx0w7MgMSByZXAgZW4gU2VyaWUgMSBkZW50cm8gZGUgem9uYSBoaXBlcnRyw7NmaWNhICg+PSA1IHJlcHMpLCBtYW50w6luIGxhIGNhcmdhO1xuICAgIC8vICAgIHNpIGNhw61zdGUgMisgcmVwcyBiYWpvIGBsb2AsIGJhamFzdGUgZGUgNSByZXBzIGFsIGZhbGxvIG8geWEgbGxldmFzID49MiBzZXJpZXMgY29ydGFzLCBiYWphIDEgZXNjYWzDs24gcmVhbC5cbiAgICBpZiAobGFzdC5yZXBzIDwgbG8pIHtcbiAgICAgICAgY29uc3QgbWlzc2VkQnlPbmVIeXBlcnRyb3BoeSA9IGxhc3QucmVwcyA9PT0gbG8gLSAxICYmIGxhc3QucmVwcyA+PSA1ICYmIHNhbWVXZWlnaHRTZXRzLmxlbmd0aCA9PT0gMTtcbiAgICAgICAgaWYgKG1pc3NlZEJ5T25lSHlwZXJ0cm9waHkpIHtcbiAgICAgICAgICAgIHJldHVybiBtYWtlKGxhc3Qud2VpZ2h0LCBsbywgYFF1ZWRhc3RlIGEgMSByZXAgZGVsIG3DrW5pbW8gKCR7bGFzdC5yZXBzfSBkZSAke2xvfSk6IG1hbnTDqW4gJHtsYXN0LndlaWdodH0ga2cgeSBidXNjYSAke2xvfSByZXBzIGxpbXBpYXMuYCk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgZG93biA9IHN0ZXBEb3duTG9hZChsYXN0LndlaWdodCwgc3RlcEluZm8pO1xuICAgICAgICBjb25zdCBkcm9wUmF0aW8gPSBkb3duICE9IG51bGwgPyAobGFzdC53ZWlnaHQgLSBkb3duKSAvIGxhc3Qud2VpZ2h0IDogMTtcbiAgICAgICAgaWYgKGRvd24gIT0gbnVsbCAmJiBkcm9wUmF0aW8gPD0gMC4zMikge1xuICAgICAgICAgICAgcmV0dXJuIG1ha2UoZG93biwgbG8sIGBCYWphc3RlIGRlbCByYW5nbyAoJHtsYXN0LnJlcHN9IDwgJHtsb30gcmVwcyk6IHJlZHVjZSAxIGVzY2Fsw7NuIGEgJHtkb3dufSBrZyDDlyAke2xvfSBwYXJhIG1hbnRlbmVyIGVzdMOtbXVsbyBlZmVjdGl2by5gKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbWFrZShsYXN0LndlaWdodCwgbG8sIGBNYW50w6luICR7bGFzdC53ZWlnaHR9IGtnIHkgYXB1bnRhIGEgY29tcGxldGFyIGFsIG1lbm9zICR7bG99IHJlcHMgbGltcGlhcy5gKTtcbiAgICB9XG4gICAgLy8gMy4gRmF0aWdhIGxvY2FsIHNldmVyYSBhY3VtdWxhZGEgKD49MiBzZXJpZXMgYWwgTUlTTU8gcGVzbywgw7psdGltYSBhIFJJUiAwIGVuIGVsIGzDrW1pdGUgaW5mZXJpb3IgY29uIGNhw61kYSA+PSAzIHJlcHMpXG4gICAgaWYgKHNhbWVXZWlnaHRTZXRzLmxlbmd0aCA+PSAyICYmIGxhc3QucmlyIDw9IDAgJiYgbGFzdC5yZXBzIDw9IGxvICYmIHJlcERyb3AgPj0gMykge1xuICAgICAgICBjb25zdCBkb3duID0gc3RlcERvd25Mb2FkKGxhc3Qud2VpZ2h0LCBzdGVwSW5mbyk7XG4gICAgICAgIGNvbnN0IGRyb3BSYXRpbyA9IGRvd24gIT0gbnVsbCA/IChsYXN0LndlaWdodCAtIGRvd24pIC8gbGFzdC53ZWlnaHQgOiAxO1xuICAgICAgICBpZiAoZG93biAhPSBudWxsICYmIGRyb3BSYXRpbyA8PSAwLjMyKSB7XG4gICAgICAgICAgICBjb25zdCB0YXJnZXRSID0gTWF0aC5taW4oaGksIGxvICsgMSk7XG4gICAgICAgICAgICByZXR1cm4gbWFrZShkb3duLCB0YXJnZXRSLCBgQ2HDrWRhIGZ1ZXJ0ZSBkZSBmYXRpZ2EgKC0ke3JlcERyb3B9IHJlcHMgaGFzdGEgUklSIDApOiBiYWphIDEgZXNjYWzDs24gYSAke2Rvd259IGtnIMOXICR7dGFyZ2V0Un0gcGFyYSBubyBwZXJkZXIgY2FsaWRhZC5gKTtcbiAgICAgICAgfVxuICAgIH1cbiAgICAvLyA0LiBSSVIgMCBkZW50cm8gZGVsIHJhbmdvOiBub3JtYWwgZW4gaGlwZXJ0cm9maWEg4oaSIG1hbnRlbmVyIG1pc21vIHBlc28sIGVzcGVyYXIgY2HDrWRhIG5hdHVyYWwgZGUgfjEgcmVwXG4gICAgaWYgKGxhc3QucmlyIDw9IDApIHtcbiAgICAgICAgY29uc3QgZXhwZWN0ZWRSZXBzID0gTWF0aC5tYXgobG8sIGxhc3QucmVwcyAtIDEpO1xuICAgICAgICByZXR1cm4gbWFrZShsYXN0LndlaWdodCwgZXhwZWN0ZWRSZXBzLCBgU2VyaWUgYWwgZmFsbG8gZGVudHJvIGRlbCByYW5nbzogbWFudMOpbiAke2xhc3Qud2VpZ2h0fSBrZyB5IGJ1c2NhICR7ZXhwZWN0ZWRSZXBzfSByZXBzIGxpbXBpYXMuYCk7XG4gICAgfVxuICAgIC8vIDUuIFpvbmEgw7NwdGltYSBkZSBoaXBlcnRyb2ZpYSAoUklSIDHigJMyKTogc2VyaWVzIHJlY3RhcyBjb25zaXN0ZW50ZXMgZW4gZWwgbWlzbW8gcGVzb1xuICAgIGlmIChsYXN0LnJpciA9PT0gMSB8fCByaXJEcm9wID49IDIpIHtcbiAgICAgICAgY29uc3QgZXhwZWN0ZWRSZXBzID0gTWF0aC5tYXgobG8sIGxhc3QucmVwcyAtIChyaXJEcm9wID49IDIgPyAxIDogMCkpO1xuICAgICAgICByZXR1cm4gbWFrZShsYXN0LndlaWdodCwgZXhwZWN0ZWRSZXBzLCBgWm9uYSBwcm9kdWN0aXZhIChSSVIgJHtsYXN0LnJpcn0pOiBtYW50w6luICR7bGFzdC53ZWlnaHR9IGtnIHkgYXB1bnRhIGEgJHtleHBlY3RlZFJlcHN9IHJlcHMuYCk7XG4gICAgfVxuICAgIGlmIChsYXN0LnJpciA9PT0gMikge1xuICAgICAgICBjb25zdCBleHBlY3RlZFJlcHMgPSBNYXRoLm1heChsbywgbGFzdC5yZXBzKTtcbiAgICAgICAgcmV0dXJuIG1ha2UobGFzdC53ZWlnaHQsIGV4cGVjdGVkUmVwcywgYEJ1ZW4gY29udHJvbCAoUklSIDIpOiBtYW50w6luICR7bGFzdC53ZWlnaHR9IGtnIMOXICR7ZXhwZWN0ZWRSZXBzfSByZXBzLmApO1xuICAgIH1cbiAgICAvLyA2LiBSSVIgPj0gMyBkZW50cm8gZGVsIHJhbmdvOiBlbiBkZXNjYXJnYSBjb25zb2xpZGE7IGVuIGFjdW11bGFjacOzbiBlbXB1amEgKzEgcmVwIGNvbnRyb2xhZGFcbiAgICBpZiAocGhhc2UgPT09ICdkZWxvYWQnKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldERlbG9hZFJlcHMgPSBNYXRoLm1pbihoaSwgTWF0aC5tYXgobG8sIGxhc3QucmVwcykpO1xuICAgICAgICByZXR1cm4gbWFrZShsYXN0LndlaWdodCwgdGFyZ2V0RGVsb2FkUmVwcywgYERlc2NhcmdhIGNvbnRyb2xhZGEgKFJJUiAke2xhc3QucmlyfSk6IG1hbnTDqW4gJHtsYXN0LndlaWdodH0ga2cgw5cgJHt0YXJnZXREZWxvYWRSZXBzfSByZXBzIHNpbiBmb3J6YXIuYCk7XG4gICAgfVxuICAgIGNvbnN0IHB1c2hlZCA9IE1hdGgubWF4KGxvLCBNYXRoLm1pbihNYXRoLm1heChoaSwgbGFzdC5yZXBzICsgMSksIGxhc3QucmVwcyArIDEpKTtcbiAgICByZXR1cm4gbWFrZShsYXN0LndlaWdodCwgcHVzaGVkLCBsYXN0LnJlcHMgPCBoaVxuICAgICAgICA/IGBTZXJpZSBjw7Ntb2RhIChSSVIgJHtsYXN0LnJpcn0pOiBtYW50w6luICR7bGFzdC53ZWlnaHR9IGtnIHkgZW1wdWphIGEgJHtwdXNoZWR9IHJlcHMuYFxuICAgICAgICA6IGBFbiBlbCB0ZWNobyAoJHtsYXN0LnJlcHN9IHJlcHMpIGNvbiBSSVIgJHtsYXN0LnJpcn06IG1hbnTDqW4gJHtsYXN0LndlaWdodH0ga2cgw5cgJHtwdXNoZWR9IGhveSB5IHN1YmUgY2FyZ2EgbGEgcHLDs3hpbWEgc2VzacOzbi5gKTtcbn1cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWh5cGVydHJvcGh5TG9hZGluZy5qcy5tYXAiLCIvKiogQ2l2aWwgQ0RNWCByZWFkaW5ncyBhcmUgZGlzdGluY3QgZnJvbSBlbGFwc2VkIGR1cmF0aW9ucyBhbmQgVVRDIGluc3RhbnRzLlxuICogTm8gY2xvY2sgaGVyZTogYWRhcHRlcnMgc3VwcGx5IG5vdy4gTGVnYWN5IGJvdW5kcyByZW1haW4gdGhlIHdyaXRlIHBvbGljeS4gKi9cbmV4cG9ydCBjb25zdCBUUkFJTklOR19USU1FWk9ORSA9ICdBbWVyaWNhL01leGljb19DaXR5JztcbmNvbnN0IGNpdmlsRm9ybWF0dGVyID0gbmV3IEludGwuRGF0ZVRpbWVGb3JtYXQoJ2VuLUNBJywge1xuICAgIHRpbWVab25lOiBUUkFJTklOR19USU1FWk9ORSwgeWVhcjogJ251bWVyaWMnLCBtb250aDogJzItZGlnaXQnLCBkYXk6ICcyLWRpZ2l0J1xufSk7XG5jb25zdCBvZmZzZXRGb3JtYXR0ZXIgPSBuZXcgSW50bC5EYXRlVGltZUZvcm1hdCgnZW4tVVMnLCB7IHRpbWVab25lOiBUUkFJTklOR19USU1FWk9ORSwgdGltZVpvbmVOYW1lOiAnc2hvcnRPZmZzZXQnIH0pO1xuZXhwb3J0IGZ1bmN0aW9uIHRyYWluaW5nQ2l2aWxEYXRlKGluc3RhbnQpIHtcbiAgICByZXR1cm4gY2l2aWxGb3JtYXR0ZXIuZm9ybWF0KGluc3RhbnQgaW5zdGFuY2VvZiBEYXRlID8gaW5zdGFudCA6IG5ldyBEYXRlKGluc3RhbnQpKTtcbn1cbmV4cG9ydCBmdW5jdGlvbiB0cmFpbmluZ1V0Y09mZnNldE1pbnV0ZXMoaW5zdGFudCkge1xuICAgIGNvbnN0IHBhcnQgPSBvZmZzZXRGb3JtYXR0ZXIuZm9ybWF0VG9QYXJ0cyhpbnN0YW50KS5maW5kKHAgPT4gcC50eXBlID09PSAndGltZVpvbmVOYW1lJyk/LnZhbHVlIHx8ICdHTVQtNic7XG4gICAgY29uc3QgbWF0Y2ggPSBwYXJ0Lm1hdGNoKC9HTVQoWystXSkoXFxkKykoPzo6KFxcZCspKT8vKTtcbiAgICBpZiAoIW1hdGNoKVxuICAgICAgICByZXR1cm4gLTM2MDtcbiAgICBjb25zdCBzaWduID0gbWF0Y2hbMV0gPT09ICctJyA/IC0xIDogMTtcbiAgICByZXR1cm4gc2lnbiAqIChwYXJzZUludChtYXRjaFsyXSwgMTApICogNjAgKyAobWF0Y2hbM10gPyBwYXJzZUludChtYXRjaFszXSwgMTApIDogMCkpO1xufVxuZXhwb3J0IGZ1bmN0aW9uIGNpdmlsRGF5T2ZXZWVrKGRhdGVTdHIpIHtcbiAgICByZXR1cm4gbmV3IERhdGUoYCR7ZGF0ZVN0cn1UMTI6MDA6MDBaYCkuZ2V0VVRDRGF5KCk7XG59XG5leHBvcnQgZnVuY3Rpb24gc2hpZnRUcmFpbmluZ0NpdmlsRGF0ZShkYXRlU3RyLCBkYXlzKSB7XG4gICAgaWYgKCEvXlxcZHs0fS1cXGR7Mn0tXFxkezJ9JC8udGVzdChkYXRlU3RyKSB8fCAhTnVtYmVyLmlzSW50ZWdlcihkYXlzKSlcbiAgICAgICAgdGhyb3cgbmV3IFJhbmdlRXJyb3IoJ0ludmFsaWQgY2l2aWwgZGF0ZS9kYXkgY291bnQnKTtcbiAgICBjb25zdCBhbmNob3IgPSBuZXcgRGF0ZShgJHtkYXRlU3RyfVQxMjowMDowMFpgKTtcbiAgICBpZiAoIU51bWJlci5pc0Zpbml0ZShhbmNob3IuZ2V0VGltZSgpKSB8fCBhbmNob3IudG9JU09TdHJpbmcoKS5zbGljZSgwLCAxMCkgIT09IGRhdGVTdHIpXG4gICAgICAgIHRocm93IG5ldyBSYW5nZUVycm9yKCdJbnZhbGlkIGNpdmlsIGRhdGUnKTtcbiAgICBhbmNob3Iuc2V0VVRDRGF0ZShhbmNob3IuZ2V0VVRDRGF0ZSgpICsgZGF5cyk7XG4gICAgcmV0dXJuIGFuY2hvci50b0lTT1N0cmluZygpLnNsaWNlKDAsIDEwKTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBsYXN0VHJhaW5pbmdDaXZpbERheXMobiwgaW5zdGFudCkge1xuICAgIGlmICghTnVtYmVyLmlzSW50ZWdlcihuKSB8fCBuIDwgMClcbiAgICAgICAgdGhyb3cgbmV3IFJhbmdlRXJyb3IoJ0ludmFsaWQgY2l2aWwgZGF5IGNvdW50Jyk7XG4gICAgY29uc3QgdG9kYXkgPSB0cmFpbmluZ0NpdmlsRGF0ZShpbnN0YW50KSwgZGF5cyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSBuIC0gMTsgaSA+PSAwOyBpLS0pXG4gICAgICAgIGRheXMucHVzaChzaGlmdFRyYWluaW5nQ2l2aWxEYXRlKHRvZGF5LCAtaSkpO1xuICAgIHJldHVybiBkYXlzO1xufVxuLyoqIEhpc3RvcmljYWwgcXVlcnkvd3JpdGUgY29tcGF0aWJpbGl0eS4gTWF5IGJlIHdyb25nIG9uIGEgMjMvMjUtaG91ciBkYXkuXG4gKiBEZWxpYmVyYXRlbHkgbmFtZWQsIG5ldmVyIHNpbGVudGx5IHN1YnN0aXR1dGVkIGluIG9wZXJhdGlvbnMgb3IgaGFzaGVzLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGxlZ2FjeVRyYWluaW5nRGF5Qm91bmRzKGluc3RhbnQpIHtcbiAgICBjb25zdCBkYXRlU3RyID0gdHJhaW5pbmdDaXZpbERhdGUoaW5zdGFudCksIG9mZnNldE1pbiA9IHRyYWluaW5nVXRjT2Zmc2V0TWludXRlcyhpbnN0YW50KTtcbiAgICBjb25zdCBzaWduID0gb2Zmc2V0TWluIDw9IDAgPyAnLScgOiAnKycsIGFicyA9IE1hdGguYWJzKG9mZnNldE1pbik7XG4gICAgY29uc3Qgb2Zmc2V0U3RyID0gYCR7c2lnbn0ke1N0cmluZyhNYXRoLmZsb29yKGFicyAvIDYwKSkucGFkU3RhcnQoMiwgJzAnKX06JHtTdHJpbmcoYWJzICUgNjApLnBhZFN0YXJ0KDIsICcwJyl9YDtcbiAgICBjb25zdCBzdGFydCA9IG5ldyBEYXRlKGAke2RhdGVTdHJ9VDAwOjAwOjAwJHtvZmZzZXRTdHJ9YCk7XG4gICAgcmV0dXJuIHsgc3RhcnQsIGVuZDogbmV3IERhdGUoc3RhcnQuZ2V0VGltZSgpICsgODY0MDAwMDApLCBkYXRlU3RyIH07XG59XG5mdW5jdGlvbiBjaXZpbE1pZG5pZ2h0KGRhdGVTdHIpIHtcbiAgICBjb25zdCB1dGMgPSBuZXcgRGF0ZShgJHtkYXRlU3RyfVQwMDowMDowMFpgKS5nZXRUaW1lKCk7XG4gICAgbGV0IGNhbmRpZGF0ZSA9IHV0YztcbiAgICAvLyBDRE1YIHRyYW5zaXRpb25zIG9jY3VycmVkIGFmdGVyIG1pZG5pZ2h0LiBSZXNvbHZlIG9mZnNldCBhdCBtaWRuaWdodCBpdHNlbGYsXG4gICAgLy8gaW5kZXBlbmRlbnRseSBmb3IgYm90aCBkYXRlczsgbmV2ZXIgYWRkIDI0aCB0byBhIGxvY2FsIG1pZG5pZ2h0LlxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IG5leHQgPSB1dGMgLSB0cmFpbmluZ1V0Y09mZnNldE1pbnV0ZXMobmV3IERhdGUoY2FuZGlkYXRlKSkgKiA2MDAwMDtcbiAgICAgICAgaWYgKG5leHQgPT09IGNhbmRpZGF0ZSlcbiAgICAgICAgICAgIHJldHVybiBuZXcgRGF0ZShuZXh0KTtcbiAgICAgICAgY2FuZGlkYXRlID0gbmV4dDtcbiAgICB9XG4gICAgdGhyb3cgbmV3IFJhbmdlRXJyb3IoJ0NETVggbWlkbmlnaHQgZGlkIG5vdCByZXNvbHZlJyk7XG59XG5leHBvcnQgZnVuY3Rpb24gdHJhaW5pbmdDaXZpbERheUJvdW5kcyhpbnN0YW50KSB7XG4gICAgY29uc3QgZGF0ZVN0ciA9IHRyYWluaW5nQ2l2aWxEYXRlKGluc3RhbnQpO1xuICAgIHJldHVybiB7IHN0YXJ0OiBjaXZpbE1pZG5pZ2h0KGRhdGVTdHIpLCBlbmQ6IGNpdmlsTWlkbmlnaHQoc2hpZnRUcmFpbmluZ0NpdmlsRGF0ZShkYXRlU3RyLCAxKSksIGRhdGVTdHIgfTtcbn1cbi8qKiBNb25kYXkuLlN1bmRheSBib3VuZHMsIGluY2x1ZGluZyBTdW5kYXlzIGFuZCB5ZWFyL21vbnRoIGNyb3NzaW5ncy4gKi9cbmV4cG9ydCBmdW5jdGlvbiB0cmFpbmluZ0NpdmlsV2VlayhpbnN0YW50KSB7XG4gICAgY29uc3QgZGF0ZVN0ciA9IHRyYWluaW5nQ2l2aWxEYXRlKGluc3RhbnQpLCB3ZWVrZGF5ID0gY2l2aWxEYXlPZldlZWsoZGF0ZVN0cik7XG4gICAgY29uc3Qgc3RhcnREYXkgPSBzaGlmdFRyYWluaW5nQ2l2aWxEYXRlKGRhdGVTdHIsIC0oKHdlZWtkYXkgKyA2KSAlIDcpKTtcbiAgICByZXR1cm4geyBzdGFydERheSwgZW5kRGF5RXhjbHVzaXZlOiBzaGlmdFRyYWluaW5nQ2l2aWxEYXRlKHN0YXJ0RGF5LCA3KSB9O1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9Y2FsZW5kYXIuanMubWFwIiwiZnVuY3Rpb24gYWRkVHJhaW5pbmdMb2FkKHRvdGFsLCBzLCBwb2xpY3kpIHtcbiAgICBjb25zdCBwZGYgPSBwb2xpY3kgPT09ICdsZWdhY3ktcGRmLXplcm8tZmFsbGJhY2snO1xuICAgIGNvbnN0IHcgPSBwZGYgPyBOdW1iZXIocy53ZWlnaHQpIHx8IDAgOiBOdW1iZXIocy53ZWlnaHQgfHwgMCk7XG4gICAgY29uc3QgciA9IHBkZiA/IE51bWJlcihzLnJlcHMpIHx8IDAgOiBOdW1iZXIocy5yZXBzIHx8IDApO1xuICAgIHRvdGFsICs9IHcgKiByO1xuICAgIGlmIChwb2xpY3kgPT09ICdyZWNvcmRlZC1zaWRlcycpIHtcbiAgICAgICAgdG90YWwgKz0gTnVtYmVyKHMud2VpZ2h0UmlnaHQgfHwgMCkgKiBOdW1iZXIocy5yZXBzUmlnaHQgfHwgMCk7XG4gICAgfVxuICAgIGVsc2UgaWYgKHBvbGljeSAhPT0gJ2xlZnQtb25seScgJiYgKHMud2VpZ2h0UmlnaHQgIT0gbnVsbCB8fCBzLnJlcHNSaWdodCAhPSBudWxsKSkge1xuICAgICAgICB0b3RhbCArPSBwZGYgPyAoTnVtYmVyKHMud2VpZ2h0UmlnaHQpIHx8IHcpICogKE51bWJlcihzLnJlcHNSaWdodCkgfHwgcilcbiAgICAgICAgICAgIDogTnVtYmVyKHMud2VpZ2h0UmlnaHQgPz8gcy53ZWlnaHQgPz8gMCkgKiBOdW1iZXIocy5yZXBzUmlnaHQgPz8gcy5yZXBzID8/IDApO1xuICAgIH1cbiAgICByZXR1cm4gdG90YWw7XG59XG5leHBvcnQgZnVuY3Rpb24gdHJhaW5pbmdMb2FkVm9sdW1lKHNldHMsIHBvbGljeSkge1xuICAgIGxldCB0b3RhbCA9IDA7XG4gICAgZm9yIChjb25zdCBzIG9mIHNldHMpXG4gICAgICAgIHRvdGFsID0gYWRkVHJhaW5pbmdMb2FkKHRvdGFsLCBzLCBwb2xpY3kpO1xuICAgIHJldHVybiB0b3RhbDtcbn1cbmV4cG9ydCBmdW5jdGlvbiB0cmFpbmluZ1Nlc3Npb25Mb2FkU3VtbWFyeShzZXNzaW9ucykge1xuICAgIC8vIEtlZXAgc2VxdWVudGlhbCBhZGRpdGlvbiBhY3Jvc3Mgc2Vzc2lvbnMgKGRvIG5vdCBzdW0gcGVyLXNlc3Npb24gc3VidG90YWxzKS5cbiAgICBsZXQgdG90YWwgPSAwLCBzZXRzID0gMDtcbiAgICBmb3IgKGNvbnN0IHNlc3Npb24gb2Ygc2Vzc2lvbnMpXG4gICAgICAgIGZvciAoY29uc3QgcyBvZiBzZXNzaW9uLnNldHMgfHwgW10pIHtcbiAgICAgICAgICAgIHRvdGFsID0gYWRkVHJhaW5pbmdMb2FkKHRvdGFsLCBzLCAnaW5oZXJpdC1taXNzaW5nLXJpZ2h0Jyk7XG4gICAgICAgICAgICBzZXRzKys7XG4gICAgICAgIH1cbiAgICByZXR1cm4geyB2b2x1bWU6IHRvdGFsLCBzZXRzIH07XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD12b2x1bWUuanMubWFwIiwiZXhwb3J0IGZ1bmN0aW9uIGdldEFjdGl2ZVRyYWluaW5nQmxvY2soYmxvY2tzKSB7XG4gICAgY29uc3Qgc3RhcnRlZCA9IChibG9ja3MgfHwgW10pLmZpbHRlcihiID0+IGIuc3RhcnRlZEF0ICE9IG51bGwpO1xuICAgIGlmICghc3RhcnRlZC5sZW5ndGgpXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgIHJldHVybiBzdGFydGVkLnJlZHVjZSgobGF0ZXN0LCBiKSA9PiAoYi5zdGFydGVkQXQgJiYgbGF0ZXN0LnN0YXJ0ZWRBdCAmJiBiLnN0YXJ0ZWRBdC5nZXRUaW1lKCkgPiBsYXRlc3Quc3RhcnRlZEF0LmdldFRpbWUoKSA/IGIgOiBsYXRlc3QpLCBzdGFydGVkWzBdKTtcbn1cbmV4cG9ydCBmdW5jdGlvbiBlbGFwc2VkV2Vla0luQmxvY2soYmxvY2ssIG5vdykge1xuICAgIGlmICghYmxvY2s/LnN0YXJ0ZWRBdClcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgZGF5c1NpbmNlID0gTWF0aC5mbG9vcigobm93LmdldFRpbWUoKSAtIGJsb2NrLnN0YXJ0ZWRBdC5nZXRUaW1lKCkpIC8gODY0MDAwMDApO1xuICAgIHJldHVybiBNYXRoLmZsb29yKGRheXNTaW5jZSAvIDcpICsgMTtcbn1cbmV4cG9ydCBmdW5jdGlvbiByb3V0aW5lUGhhc2VTdGF0dXNBdChyb3V0aW5lLCBub3cpIHtcbiAgICBjb25zdCBhY3RpdmVCbG9jayA9IGdldEFjdGl2ZVRyYWluaW5nQmxvY2socm91dGluZS5ibG9ja3MgfHwgW10pO1xuICAgIGlmIChhY3RpdmVCbG9jaylcbiAgICAgICAgcmV0dXJuIHsgaXNEZWxvYWQ6IGFjdGl2ZUJsb2NrLnBoYXNlID09PSAnZGVsb2FkJywgc291cmNlOiAnYmxvY2snLCBwaGFzZTogYWN0aXZlQmxvY2sucGhhc2UsIGJsb2NrOiBhY3RpdmVCbG9jayB9O1xuICAgIGlmIChyb3V0aW5lLmFkYXB0aXZlRGVsb2FkVW50aWwgJiYgcm91dGluZS5hZGFwdGl2ZURlbG9hZFVudGlsLmdldFRpbWUoKSA+IG5vdy5nZXRUaW1lKCkpIHtcbiAgICAgICAgcmV0dXJuIHsgaXNEZWxvYWQ6IHRydWUsIHNvdXJjZTogJ2FkYXB0aXZlJywgcGhhc2U6ICdkZWxvYWQnLCB1bnRpbDogcm91dGluZS5hZGFwdGl2ZURlbG9hZFVudGlsIH07XG4gICAgfVxuICAgIHJldHVybiB7IGlzRGVsb2FkOiBmYWxzZSwgc291cmNlOiBudWxsLCBwaGFzZTogbnVsbCB9O1xufVxuLy8jIHNvdXJjZU1hcHBpbmdVUkw9bWVzb2N5Y2xlcy5qcy5tYXAiLCJjb25zdCBTVE9QV09SRFMgPSBuZXcgU2V0KFsnZGUnLCAnZGVsJywgJ2xhJywgJ2VsJywgJ2xvcycsICdsYXMnLCAnZW4nLCAnbycsICd1JywgJ3knLCAnYScsICdjb24nLCAnYWwnLCAncGFyYScsICd1bmEnLCAndW4nXSk7XG4vLyBHcnVwb3MgbXVzY3VsYXJlczogY3VhbmRvIGFwYXJlY2VuIEVOVFJFIFBBUsOJTlRFU0lTIHNvbiB1bmEgYWNsYXJhY2nDs25cbi8vIHJlZHVuZGFudGUgKFwiY3VybCBtYXJ0aWxsbyAoYsOtY2VwcylcIikgeSBkZWJlbiBpZ25vcmFyc2UuIEZ1ZXJhIGRlIHBhcsOpbnRlc2lzXG4vLyBzw60gcHVlZGVuIHNlciBwYXJ0ZSBkZWwgbm9tYnJlIChcImN1cmwgZmVtb3JhbFwiKSwgYXPDrSBxdWUgTk8gc2UgdG9jYW4gYWjDrS5cbmNvbnN0IE1VU0NMRV9XT1JEUyA9IG5ldyBTZXQoW1xuICAgICdiaWNlcHMnLCAndHJpY2VwcycsICdwZWNobycsICdwZWN0b3JhbCcsICdwZWN0b3JhbGVzJywgJ2VzcGFsZGEnLCAnZG9yc2FsJywgJ2RvcnNhbGVzJyxcbiAgICAnaG9tYnJvJywgJ2hvbWJyb3MnLCAnZGVsdG9pZGVzJywgJ3BpZXJuYScsICdwaWVybmFzJywgJ2N1YWRyaWNlcHMnLCAnY3VhZHJpY2VwJyxcbiAgICAnZmVtb3JhbCcsICdmZW1vcmFsZXMnLCAnZ2x1dGVvJywgJ2dsdXRlb3MnLCAnZ2VtZWxvJywgJ2dlbWVsb3MnLCAncGFudG9ycmlsbGEnLCAncGFudG9ycmlsbGFzJyxcbiAgICAnY29yZScsICdhYmRvbWVuJywgJ2FiZG9taW5hbGVzJywgJ2FicycsICd0cmFwZWNpbycsICd0cmFwZWNpb3MnLCAnYW50ZWJyYXpvJywgJ2FudGVicmF6b3MnLFxuICAgICdhZHVjdG9yJywgJ2FkdWN0b3JlcycsICdhYmR1Y3RvcicsICdhYmR1Y3RvcmVzJyxcbl0pO1xuLy8gUXVpdGEgbG9zIHBhcsOpbnRlc2lzIGN1eW8gY29udGVuaWRvIGVzIHNvbG8gdW4gZ3J1cG8gbXVzY3VsYXIgKGFjbGFyYWNpw7NuKS5cbi8vIEVsIHJlc3RvIGRlIHBhcsOpbnRlc2lzIChlcXVpcGFtaWVudG8sIHZhcmlhbnRlKSBzZSBjb25zZXJ2YSBzaW4gbG9zIHPDrW1ib2xvcy5cbmZ1bmN0aW9uIHN0cmlwTXVzY2xlUGFyZW50aGV0aWNhbHMocykge1xuICAgIHJldHVybiBzLnJlcGxhY2UoL1xcKChbXildKilcXCkvZywgKF8sIGlubmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHdvcmRzID0gaW5uZXIudG9Mb3dlckNhc2UoKS5ub3JtYWxpemUoJ05GRCcpLnJlcGxhY2UoL1vMgC3Nr10vZywgJycpXG4gICAgICAgICAgICAuc3BsaXQoL1tcXHMsL10rLykuZmlsdGVyKEJvb2xlYW4pO1xuICAgICAgICBjb25zdCBhbGxNdXNjbGUgPSB3b3Jkcy5sZW5ndGggPiAwICYmIHdvcmRzLmV2ZXJ5KHcgPT4gTVVTQ0xFX1dPUkRTLmhhcyh3KSk7XG4gICAgICAgIHJldHVybiBhbGxNdXNjbGUgPyAnICcgOiBgICR7aW5uZXJ9IGA7XG4gICAgfSk7XG59XG4vLyBTaW7Ds25pbW9zIC8gYWJyZXZpYXR1cmFzIC8gcGx1cmFsZXMg4oaSIGZvcm1hIGNhbsOzbmljYS4gQ29uc2VydmFkb3IgYSBwcm9ww7NzaXRvLlxuY29uc3QgU1lOT05ZTVMgPSB7XG4gICAgZWxldjogJ2VsZXZhY2lvbicsIGVsZXZhY2lvbmVzOiAnZWxldmFjaW9uJywgZWxldmFjaW9uOiAnZWxldmFjaW9uJyxcbiAgICBsYXRlcmFsOiAnbGF0ZXJhbCcsIGxhdGVyYWxlczogJ2xhdGVyYWwnLCBsYXQ6ICdsYXRlcmFsJyxcbiAgICBleHQ6ICdleHRlbnNpb24nLCBleHRlbnNpb246ICdleHRlbnNpb24nLCBleHRlbnNpb25lczogJ2V4dGVuc2lvbicsXG4gICAgZmxleDogJ2ZsZXhpb24nLCBmbGV4aW9uOiAnZmxleGlvbicsIGZsZXhpb25lczogJ2ZsZXhpb24nLFxuICAgIGN1cmxzOiAnY3VybCcsIGN1cmw6ICdjdXJsJyxcbiAgICBjcnVjZTogJ2NydWNlJywgY3J1Y2VzOiAnY3J1Y2UnLFxuICAgIG1hcTogJ21hcXVpbmEnLCBtYXF1aW5hOiAnbWFxdWluYScsXG4gICAgbWFuY3Vlcm5hOiAnbWFuY3Vlcm5hJywgbWFuY3Vlcm5hczogJ21hbmN1ZXJuYScsXG4gICAgcG9zdDogJ3Bvc3RlcmlvcicsIHBvc3RlcmlvcjogJ3Bvc3RlcmlvcicsXG4gICAgYW50OiAnYW50ZXJpb3InLCBhbnRlcmlvcjogJ2FudGVyaW9yJyxcbiAgICB1bmlsYXQ6ICd1bmlsYXRlcmFsJywgdW5pbGF0ZXJhbDogJ3VuaWxhdGVyYWwnLFxuICAgIGJpbGF0OiAnYmlsYXRlcmFsJywgYmlsYXRlcmFsOiAnYmlsYXRlcmFsJyxcbiAgICBwaWVybmE6ICdwaWVybmEnLCBwaWVybmFzOiAncGllcm5hJyxcbiAgICBpbnZlcnNvOiAnaW52ZXJzbycsIGludmVyc29zOiAnaW52ZXJzbycsXG4gICAgc2VudGFkbzogJ3NlbnRhZG8nLCBzZW50YWRhOiAnc2VudGFkbycsXG59O1xuLy8gTm9ybWFsaXphY2nDs24gbGlnZXJhIHBhcmEgbW9zdHJhci9jb21wYXJhciBkZSBmb3JtYSBiw6FzaWNhOlxuLy8gbWluw7pzY3VsYXMsIHNpbiB0aWxkZXMsIHNpbiBwcmVmaWpvIGRlIG9yZGVuIChcIkExLlwiLCBcIjEpXCIpLCBwdW50dWFjacOzbiDihpIgZXNwYWNpby5cbmV4cG9ydCBmdW5jdGlvbiBub3JtYWxpemVFeGVyY2lzZU5hbWUobmFtZSkge1xuICAgIHJldHVybiBzdHJpcE11c2NsZVBhcmVudGhldGljYWxzKG5hbWUgfHwgJycpXG4gICAgICAgIC50b0xvd2VyQ2FzZSgpXG4gICAgICAgIC5ub3JtYWxpemUoJ05GRCcpLnJlcGxhY2UoL1vMgC3Nr10vZywgJycpIC8vIHF1aXRhIHRpbGRlc1xuICAgICAgICAucmVwbGFjZSgvXlthLXpdP1xcZCtbLik6XFwtXFxzXSsvaSwgJycpIC8vIHByZWZpam8gZGUgb3JkZW46IFwiYTEuXCIsIFwiMSlcIiwgXCIzIC0gXCJcbiAgICAgICAgLnJlcGxhY2UoL1soKSdcIsK0YC4sOy9dL2csICcgJykgLy8gcHVudHVhY2nDs24g4oaSIGVzcGFjaW9cbiAgICAgICAgLnJlcGxhY2UoL1xccysvZywgJyAnKVxuICAgICAgICAudHJpbSgpO1xufVxuLy8gQ2xhdmUgY2Fuw7NuaWNhIHJvYnVzdGEgcGFyYSBBR1JVUEFSIHZhcmlhbnRlcyBkZWwgbWlzbW8gZWplcmNpY2lvLlxuLy8gUXVpdGEgcmVsbGVubyB5IHVuaWZpY2Egc2luw7NuaW1vcy9wbHVyYWxlcy4gTm8gcmVvcmRlbmEgdG9rZW5zIHBhcmEgbm9cbi8vIGZ1c2lvbmFyIG1vdmltaWVudG9zIGRpc3RpbnRvcyBwb3IgYWNjaWRlbnRlLlxuZXhwb3J0IGZ1bmN0aW9uIGNhbm9uaWNhbEV4ZXJjaXNlS2V5KG5hbWUpIHtcbiAgICBjb25zdCB0b2tlbnMgPSBub3JtYWxpemVFeGVyY2lzZU5hbWUobmFtZSlcbiAgICAgICAgLnNwbGl0KCcgJylcbiAgICAgICAgLmZpbHRlcih0ID0+IHQgJiYgIVNUT1BXT1JEUy5oYXModCkpXG4gICAgICAgIC5tYXAodCA9PiBTWU5PTllNU1t0XSB8fCB0KTtcbiAgICByZXR1cm4gdG9rZW5zLmpvaW4oJyAnKTtcbn1cbi8vIMK/U29uIGVsIG1pc21vIGVqZXJjaWNpbyAocG9yIG5vbWJyZSk/XG5leHBvcnQgZnVuY3Rpb24gaXNTYW1lRXhlcmNpc2UoYSwgYikge1xuICAgIHJldHVybiBjYW5vbmljYWxFeGVyY2lzZUtleShhKSA9PT0gY2Fub25pY2FsRXhlcmNpc2VLZXkoYik7XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD1leGVyY2lzZUlkZW50aXR5LmpzLm1hcCIsImltcG9ydCB7IGNhbm9uaWNhbEV4ZXJjaXNlS2V5IH0gZnJvbSAnLi9leGVyY2lzZUlkZW50aXR5LmpzJztcbmltcG9ydCB7IGNhcHBlZEVwbGV5MVJNIGFzIGVwbGV5MVJNIH0gZnJvbSAnLi9wZXJmb3JtYW5jZS5qcyc7XG5pbXBvcnQgeyBwZXJzb25hbFJlY29yZEVwbGV5MVJNIH0gZnJvbSAnLi9wZXJzb25hbFJlY29yZHMuanMnO1xuaW1wb3J0IHsgZWZmZWN0aXZlV29ya291dFNldCB9IGZyb20gJy4vc21hcnRMb2FkaW5nLmpzJztcbmltcG9ydCB7IHRyYWluaW5nQ2l2aWxEYXRlIH0gZnJvbSAnLi9jYWxlbmRhci5qcyc7XG5mdW5jdGlvbiBlZmZlY3RpdmVTZXQoc2V0KSB7XG4gICAgY29uc3QgdyA9IHBhcnNlRmxvYXQoYCR7c2V0LndlaWdodH1gKTtcbiAgICBjb25zdCByID0gcGFyc2VJbnQoYCR7c2V0LnJlcHN9YCk7XG4gICAgaWYgKCF3IHx8ICFyKVxuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBoYXNSaWdodCA9IHNldC53ZWlnaHRSaWdodCAhPSBudWxsIHx8IHNldC5yZXBzUmlnaHQgIT0gbnVsbDtcbiAgICBjb25zdCB3ZWlnaHQgPSBoYXNSaWdodCA/IE1hdGgubWluKHcsIHBhcnNlRmxvYXQoYCR7c2V0LndlaWdodFJpZ2h0ID8/IHd9YCkpIDogdztcbiAgICBjb25zdCByZXBzID0gaGFzUmlnaHQgPyBNYXRoLm1pbihyLCBwYXJzZUludChgJHtzZXQucmVwc1JpZ2h0ID8/IHJ9YCkpIDogcjtcbiAgICByZXR1cm4geyB3ZWlnaHQsIHJlcHMgfTtcbn1cbi8vIEFncnVwYSBlbCBoaXN0b3JpYWwgZGUgd29ya291dHMgcG9yIGVqZXJjaWNpbyBDQU7Dk05JQ08gKGNvbnNvbGlkYW5kbyB2YXJpYW50ZXNcbi8vIGRlIG5vbWJyZSkuIERldnVlbHZlIHVuIE1hcDogY2xhdmUgY2Fuw7NuaWNhIC0+IHsgbmFtZXMsIG11c2NsZUdyb3VwLCBzZXNzaW9ucyB9XG4vLyBkb25kZSBzZXNzaW9ucyA9IFt7IGRhdGUsIGJlc3QxUk0sIHdlaWdodCwgcmVwcyB9XSBvcmRlbmFkYXMgcG9yIGZlY2hhIChhc2MpLlxuLy8gVW5hIFwic2VzacOzblwiIGVzIHVuIGTDrWEgbG9jYWwgZGlzdGludG8gKG5vIHNlIHBhcnRlIHVuYSBzZXNpw7NuIG5vY3R1cm5hIGVuIGRvcykuXG5leHBvcnQgZnVuY3Rpb24gZ3JvdXBUcmFpbmluZ0hpc3RvcnkoaGlzdG9yeSwgZGF5S2V5KSB7XG4gICAgY29uc3QgcGVuZGluZyA9IG5ldyBNYXAoKTtcbiAgICAoaGlzdG9yeSB8fCBbXSkuZm9yRWFjaCh3b3Jrb3V0ID0+IHtcbiAgICAgICAgY29uc3QgcmF3TmFtZSA9IHdvcmtvdXQuZXhlcmNpc2U/Lm5hbWU7XG4gICAgICAgIGlmICghcmF3TmFtZSlcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgY29uc3Qga2V5ID0gY2Fub25pY2FsRXhlcmNpc2VLZXkocmF3TmFtZSk7XG4gICAgICAgIGlmICgha2V5KVxuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICBsZXQgZyA9IHBlbmRpbmcuZ2V0KGtleSk7XG4gICAgICAgIGlmICghZykge1xuICAgICAgICAgICAgZyA9IHsgbmFtZXM6IG5ldyBTZXQoKSwgbXVzY2xlR3JvdXA6IG51bGwsIGJ5RGF0ZToge30gfTtcbiAgICAgICAgICAgIHBlbmRpbmcuc2V0KGtleSwgZyk7XG4gICAgICAgIH1cbiAgICAgICAgZy5uYW1lcy5hZGQocmF3TmFtZSk7XG4gICAgICAgIGlmICghZy5tdXNjbGVHcm91cCAmJiB3b3Jrb3V0LmV4ZXJjaXNlPy5tdXNjbGVHcm91cClcbiAgICAgICAgICAgIGcubXVzY2xlR3JvdXAgPSB3b3Jrb3V0LmV4ZXJjaXNlLm11c2NsZUdyb3VwO1xuICAgICAgICBjb25zdCBkYXRlS2V5ID0gZGF5S2V5KHdvcmtvdXQuZGF0ZSk7XG4gICAgICAgICh3b3Jrb3V0LnNldHMgfHwgW10pLmZvckVhY2goc2V0ID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGVmZiA9IGVmZmVjdGl2ZVNldChzZXQpO1xuICAgICAgICAgICAgaWYgKCFlZmYpXG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgKGcuYnlEYXRlW2RhdGVLZXldIHx8IChnLmJ5RGF0ZVtkYXRlS2V5XSA9IFtdKSkucHVzaChlZmYpO1xuICAgICAgICB9KTtcbiAgICB9KTtcbiAgICBjb25zdCBncm91cHMgPSBuZXcgTWFwKCk7XG4gICAgZm9yIChjb25zdCBba2V5LCBnXSBvZiBwZW5kaW5nKSB7XG4gICAgICAgIGNvbnN0IHNlc3Npb25zID0gT2JqZWN0LmtleXMoZy5ieURhdGUpLnNvcnQoKS5tYXAoZGF0ZUtleSA9PiB7XG4gICAgICAgICAgICBjb25zdCBzZXRzID0gZy5ieURhdGVbZGF0ZUtleV07XG4gICAgICAgICAgICBsZXQgYmVzdCA9IHsgd2VpZ2h0OiAwLCByZXBzOiAwLCBybTogMCB9O1xuICAgICAgICAgICAgZm9yIChjb25zdCBzIG9mIHNldHMpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBybSA9IGVwbGV5MVJNKHMud2VpZ2h0LCBzLnJlcHMpO1xuICAgICAgICAgICAgICAgIGlmIChybSA+IGJlc3Qucm0pXG4gICAgICAgICAgICAgICAgICAgIGJlc3QgPSB7IHdlaWdodDogcy53ZWlnaHQsIHJlcHM6IHMucmVwcywgcm0gfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJldHVybiB7IGRhdGU6IGRhdGVLZXksIGJlc3QxUk06IGJlc3Qucm0sIHdlaWdodDogYmVzdC53ZWlnaHQsIHJlcHM6IGJlc3QucmVwcywgc2V0cyB9O1xuICAgICAgICB9KTtcbiAgICAgICAgZ3JvdXBzLnNldChrZXksIHsgbmFtZXM6IGcubmFtZXMsIG11c2NsZUdyb3VwOiBnLm11c2NsZUdyb3VwLCBzZXNzaW9ucyB9KTtcbiAgICB9XG4gICAgcmV0dXJuIGdyb3Vwcztcbn1cbi8vIDFSTSBcImFjdHVhbFwiIHJvYnVzdG86IGVsIG1lam9yIGRlIGxhcyDDumx0aW1hcyBOIHNlc2lvbmVzIChldml0YSBxdWUgdW4gbWFsIGTDrWFcbi8vIGh1bmRhIGVsIHB1bnRvIGRlIHBhcnRpZGEgbyBxdWUgdW4gcGljbyBhbnRpZ3VvIGxvIGluZmxlKS4gw5pzYWxvIHBhcmEgdGVuZGVuY2lhc1xuLy8gZ2VuZXJhbGVzIChwLiBlai4gbGEgcGVuZGllbnRlIGRlIHByb2dyZXNvKTsgcGFyYSBqdXpnYXIgc2kgc2UgQ1VNUExJw5MgdW5hIG1ldGFcbi8vIGNvbmNyZXRhIHVzYSBiZXN0T25lUmVwTWF4Rm9yVGFyZ2V0LCBxdWUgZXMgbcOhcyBjb25zZXJ2YWRvci5cbmV4cG9ydCBmdW5jdGlvbiBiZXN0MVJNUmVjZW50KHNlc3Npb25zLCBuID0gMykge1xuICAgIGlmICghc2Vzc2lvbnMgfHwgIXNlc3Npb25zLmxlbmd0aClcbiAgICAgICAgcmV0dXJuIDA7XG4gICAgY29uc3QgcmVjZW50ID0gc2Vzc2lvbnMuc2xpY2UoLW4pO1xuICAgIHJldHVybiBNYXRoLm1heCgwLCAuLi5yZWNlbnQubWFwKHMgPT4gcy5iZXN0MVJNIHx8IDApKTtcbn1cbi8vIDFSTSBcImNlcmNhbm8gYSBsYSBtZXRhXCI6IGVsIG1lam9yIEVwbGV5IGVudHJlIHNlcmllcyBjb24gcmVwcyA8PSB0YXJnZXRSZXBzICsgMSxcbi8vIGRlIGxhcyDDumx0aW1hcyBOIHNlc2lvbmVzIHF1ZSBTw40gdGVuZ2FuIHVuYSBzZXJpZSBhc8OtIGRlIGNlcmNhbmEgYWwgb2JqZXRpdm8uXG4vL1xuLy8gUG9yIHF1w6k6IGVsIEVwbGV5IGRlIHVuYSBzZXJpZSBzdWJtw6F4aW1hIGRlIG11Y2hhcyByZXBzIChwLiBlai4gMTAwa2cgeDcpIHB1ZWRlXG4vLyBzdXBlcmFyIGVuIHRlb3LDrWEgZWwgZGUgdW4gaW50ZW50byByZWFsIGNlcmNhbm8gYWwgbcOheGltbyAocC4gZWouIDExNWtnIHgxIHJlYWwsXG4vLyBhIFJQRSAxMCkgc29sbyBwb3JxdWUgbGEgZsOzcm11bGEgZXh0cmFwb2xhIG11Y2hvIG3DoXMgbGVqb3MuIFNpIGVzYSBzZXJpZSBkZSA3XG4vLyByZXBzIG9jdXJyacOzIGVsIG1pc21vIGTDrWEgcXVlIHVuIGludGVudG8gcmVhbCBkZSAxIHJlcCwgdG9tYXIgXCJlbCBtZWpvciBFcGxleVxuLy8gZGVsIGTDrWFcIiBzZSBxdWVkYSBjb24gbGEgZXh0cmFwb2xhY2nDs24gZW4gdmV6IGRlbCBkYXRvIHJlYWwuIExpbWl0YXIgbGFzIHNlcmllc1xuLy8gZWxlZ2libGVzIGEgbGFzIGNlcmNhbmFzIGVuIHJlcHMgYWwgb2JqZXRpdm8gZXZpdGEgZXNlIGZhbHNvIHBvc2l0aXZvIHkgaGFjZSBxdWVcbi8vIFwiY3VtcGxpZG9cIiBzb2xvIGRlcGVuZGEgZGUgZXNmdWVyem9zIGdlbnVpbmFtZW50ZSBjZXJjYW5vcyBhIGVzYSBleGlnZW5jaWEuXG4vLyBTZXNpb25lcyBzaW4gbmluZ3VuYSBzZXJpZSBlbGVnaWJsZSBlc2UgZMOtYSBubyBjdWVudGFuIGNvbW8gZXZpZGVuY2lhIChuaSBhXG4vLyBmYXZvciBuaSBlbiBjb250cmEpIHBhcmEgZXN0YSBtZXRhLlxuZXhwb3J0IGZ1bmN0aW9uIGJlc3RPbmVSZXBNYXhGb3JUYXJnZXQoc2Vzc2lvbnMsIHRhcmdldFJlcHMsIG4gPSAzKSB7XG4gICAgaWYgKCFzZXNzaW9ucyB8fCAhc2Vzc2lvbnMubGVuZ3RoKVxuICAgICAgICByZXR1cm4gMDtcbiAgICBjb25zdCBtYXhFbGlnaWJsZVJlcHMgPSAoTnVtYmVyKHRhcmdldFJlcHMpIHx8IDEpICsgMTtcbiAgICBjb25zdCBlbGlnaWJsZSA9IFtdO1xuICAgIGZvciAoY29uc3QgcyBvZiBzZXNzaW9ucykge1xuICAgICAgICBjb25zdCBkYXlTZXRzID0gKHMuc2V0cyAmJiBzLnNldHMubGVuZ3RoKSA/IHMuc2V0cyA6IFt7IHdlaWdodDogcy53ZWlnaHQsIHJlcHM6IHMucmVwcyB9XTtcbiAgICAgICAgY29uc3QgYmVzdEVsaWdpYmxlUk0gPSBNYXRoLm1heCgwLCAuLi5kYXlTZXRzLmZpbHRlcih4ID0+IE51bWJlcih4LnJlcHMpIDw9IG1heEVsaWdpYmxlUmVwcykubWFwKHggPT4gZXBsZXkxUk0oeC53ZWlnaHQsIHgucmVwcykpKTtcbiAgICAgICAgaWYgKGJlc3RFbGlnaWJsZVJNID4gMClcbiAgICAgICAgICAgIGVsaWdpYmxlLnB1c2goYmVzdEVsaWdpYmxlUk0pO1xuICAgIH1cbiAgICBjb25zdCByZWNlbnQgPSBlbGlnaWJsZS5zbGljZSgtbik7XG4gICAgcmV0dXJuIHJlY2VudC5sZW5ndGggPyBNYXRoLm1heCguLi5yZWNlbnQpIDogMDtcbn1cbi8vIFBsYXRlYXU6IGxhIG1lam9yIG1hcmNhIGRlIGxhIG1pdGFkIHJlY2llbnRlIGRlIGxhIHZlbnRhbmEgbm8gU1VQRVJBIGEgbGEgZGUgbGFcbi8vIG1pdGFkIGFudGlndWEgKHVuIGVtcGF0ZSBjdWVudGEgY29tbyBlc3RhbmNhbWllbnRvLCBubyBjb21vIHByb2dyZXNvKS4gVmVudGFuYSA9XG4vLyDDumx0aW1hcyBtaW4od2luZG93U2l6ZSwgY291bnQpIHNlc2lvbmVzOyBzcGxpdCBmbG9vci9jZWlsICg2LT4zKzMsIDUtPjIrMywgNC0+MisyKS5cbi8vIFJlcXVpZXJlID49bWluU2Vzc2lvbnMgc2VzaW9uZXMgdG90YWxlcyBwYXJhIHRlbmVyIHNlw7FhbCAoc2kgbm8sIGlzUGxhdGVhdWVkPWZhbHNlKS5cbmV4cG9ydCBmdW5jdGlvbiBkZXRlY3RQbGF0ZWF1KHNlc3Npb25zLCB7IG1pblNlc3Npb25zID0gNCwgd2luZG93U2l6ZSA9IDYgfSA9IHt9KSB7XG4gICAgaWYgKCFzZXNzaW9ucyB8fCBzZXNzaW9ucy5sZW5ndGggPCBtaW5TZXNzaW9ucykge1xuICAgICAgICByZXR1cm4geyBpc1BsYXRlYXVlZDogZmFsc2UsIHNlc3Npb25zQ29uc2lkZXJlZDogc2Vzc2lvbnM/Lmxlbmd0aCB8fCAwLCBvbGRlckJlc3QxUk06IDAsIHJlY2VudEJlc3QxUk06IDAgfTtcbiAgICB9XG4gICAgY29uc3Qgc2FtcGxlV2luZG93ID0gc2Vzc2lvbnMuc2xpY2UoLU1hdGgubWluKHdpbmRvd1NpemUsIHNlc3Npb25zLmxlbmd0aCkpO1xuICAgIGNvbnN0IHNwbGl0QXQgPSBNYXRoLmZsb29yKHNhbXBsZVdpbmRvdy5sZW5ndGggLyAyKTtcbiAgICBjb25zdCBvbGRlckhhbGYgPSBzYW1wbGVXaW5kb3cuc2xpY2UoMCwgc3BsaXRBdCk7XG4gICAgY29uc3QgcmVjZW50SGFsZiA9IHNhbXBsZVdpbmRvdy5zbGljZShzcGxpdEF0KTtcbiAgICBjb25zdCBvbGRlckJlc3QxUk0gPSBNYXRoLm1heCgwLCAuLi5vbGRlckhhbGYubWFwKHMgPT4gcy5iZXN0MVJNIHx8IDApKTtcbiAgICBjb25zdCByZWNlbnRCZXN0MVJNID0gTWF0aC5tYXgoMCwgLi4ucmVjZW50SGFsZi5tYXAocyA9PiBzLmJlc3QxUk0gfHwgMCkpO1xuICAgIHJldHVybiB7XG4gICAgICAgIGlzUGxhdGVhdWVkOiByZWNlbnRCZXN0MVJNIDw9IG9sZGVyQmVzdDFSTSxcbiAgICAgICAgc2Vzc2lvbnNDb25zaWRlcmVkOiBzYW1wbGVXaW5kb3cubGVuZ3RoLFxuICAgICAgICBvbGRlckJlc3QxUk0sXG4gICAgICAgIHJlY2VudEJlc3QxUk1cbiAgICB9O1xufVxuLyoqIENhbGxlciBjaG9vc2VzIElEL25hbWUgZ3JvdXBpbmcgYW5kIFNRTCBzYW1wbGVXaW5kb3cuIEVtcHR5IGNpdmlsIGRheXMgYW5kXG4gKiBpbmNvbXBsZXRlIHNldHMgY291bnQgYnkgY29tcGF0aWJpbGl0eTsgdGhpcyBpcyBub3QgYSBmYXRpZ3VlIGRpYWdub3Npcy4gKi9cbmV4cG9ydCBmdW5jdGlvbiBkZXRlY3RQbGF0ZWF1Rm9yRXhlcmNpc2Uod29ya291dExvZ3MpIHtcbiAgICBjb25zdCBieURheSA9IG5ldyBNYXAoKTtcbiAgICBmb3IgKGNvbnN0IGxvZyBvZiB3b3Jrb3V0TG9ncykge1xuICAgICAgICBjb25zdCBkYXlLZXkgPSB0cmFpbmluZ0NpdmlsRGF0ZShsb2cuZGF0ZSk7XG4gICAgICAgIGxldCBiZXN0ID0gYnlEYXkuZ2V0KGRheUtleSkgfHwgMDtcbiAgICAgICAgZm9yIChjb25zdCBzZXQgb2YgbG9nLnNldHMpIHtcbiAgICAgICAgICAgIGNvbnN0IGVmZiA9IGVmZmVjdGl2ZVdvcmtvdXRTZXQoc2V0KTtcbiAgICAgICAgICAgIGlmIChlZmYud2VpZ2h0IDw9IDAgfHwgZWZmLnJlcHMgPD0gMClcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgIGNvbnN0IHJtID0gcGVyc29uYWxSZWNvcmRFcGxleTFSTShlZmYud2VpZ2h0LCBlZmYucmVwcyk7XG4gICAgICAgICAgICBpZiAocm0gPiBiZXN0KVxuICAgICAgICAgICAgICAgIGJlc3QgPSBybTtcbiAgICAgICAgfVxuICAgICAgICBieURheS5zZXQoZGF5S2V5LCBiZXN0KTtcbiAgICB9XG4gICAgY29uc3Qgc2Vzc2lvbnMgPSBbLi4uYnlEYXkua2V5cygpXS5zb3J0KCkubWFwKGRheSA9PiAoeyBiZXN0MVJNOiBieURheS5nZXQoZGF5KSB8fCAwIH0pKTtcbiAgICByZXR1cm4gZGV0ZWN0UGxhdGVhdShzZXNzaW9ucykuaXNQbGF0ZWF1ZWQ7XG59XG5leHBvcnQgZnVuY3Rpb24gbGluZWFyUmVncmVzc2lvbihkYXRhUG9pbnRzKSB7XG4gICAgaWYgKCFkYXRhUG9pbnRzIHx8IGRhdGFQb2ludHMubGVuZ3RoIDwgMilcbiAgICAgICAgcmV0dXJuIHsgc2xvcGU6IDAsIHIyOiAwIH07XG4gICAgY29uc3QgbiA9IGRhdGFQb2ludHMubGVuZ3RoO1xuICAgIGNvbnN0IHN1bVggPSBkYXRhUG9pbnRzLnJlZHVjZSgoc3VtLCBwKSA9PiBzdW0gKyBwLngsIDApO1xuICAgIGNvbnN0IHN1bVkgPSBkYXRhUG9pbnRzLnJlZHVjZSgoc3VtLCBwKSA9PiBzdW0gKyBwLnksIDApO1xuICAgIGNvbnN0IHN1bVhZID0gZGF0YVBvaW50cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgcC54ICogcC55LCAwKTtcbiAgICBjb25zdCBzdW1YMiA9IGRhdGFQb2ludHMucmVkdWNlKChzdW0sIHApID0+IHN1bSArIHAueCAqIHAueCwgMCk7XG4gICAgY29uc3QgZGVub21pbmF0b3IgPSBuICogc3VtWDIgLSBzdW1YICogc3VtWDtcbiAgICBpZiAoZGVub21pbmF0b3IgPT09IDApXG4gICAgICAgIHJldHVybiB7IHNsb3BlOiAwLCByMjogMCB9O1xuICAgIGNvbnN0IHNsb3BlID0gKG4gKiBzdW1YWSAtIHN1bVggKiBzdW1ZKSAvIGRlbm9taW5hdG9yO1xuICAgIGNvbnN0IGludGVyY2VwdCA9IChzdW1ZIC0gc2xvcGUgKiBzdW1YKSAvIG47XG4gICAgY29uc3QgeU1lYW4gPSBzdW1ZIC8gbjtcbiAgICBjb25zdCBzc1RvdGFsID0gZGF0YVBvaW50cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgTWF0aC5wb3cocC55IC0geU1lYW4sIDIpLCAwKTtcbiAgICBjb25zdCBzc1Jlc2lkdWFsID0gZGF0YVBvaW50cy5yZWR1Y2UoKHN1bSwgcCkgPT4gc3VtICsgTWF0aC5wb3cocC55IC0gKHNsb3BlICogcC54ICsgaW50ZXJjZXB0KSwgMiksIDApO1xuICAgIGNvbnN0IHIyID0gc3NUb3RhbCA+IDAgPyAxIC0gKHNzUmVzaWR1YWwgLyBzc1RvdGFsKSA6IDA7XG4gICAgcmV0dXJuIHsgc2xvcGUsIHIyIH07XG59XG4vLyMgc291cmNlTWFwcGluZ1VSTD1wcm9ncmVzcy5qcy5tYXAiXSwibmFtZXMiOlsiY2FuZGlkYXRlcyIsInRhcmdldFIiLCJkZWx0YSIsImJ1bXAiLCJlcGxleTFSTSJdLCJtYXBwaW5ncyI6IkFBQU8sU0FBUyxlQUFlLEtBQUs7QUFDaEMsU0FBTyxFQUFFLE1BQU0sY0FBYyxPQUFPLEtBQUssSUFBSSxNQUFLO0FBQ3REO0FBQ08sU0FBUyxlQUFlLEtBQUs7QUFDaEMsU0FBTyxFQUFFLE1BQU0sZ0JBQWdCLE9BQU8sS0FBSyxJQUFJLE1BQUs7QUFDeEQ7QUFHTyxTQUFTLG1CQUFtQixLQUFLO0FBQ3BDLFNBQU8sT0FBTyxPQUFPLE9BQU8sZUFBZSxFQUFvQixPQUFPLElBQUcsQ0FBRSxFQUFFO0FBQ2pGO0FBQ08sU0FBUyxtQkFBbUIsS0FBSztBQUNwQyxTQUFPLE9BQU8sT0FBTyxPQUFPLGVBQWUsRUFBc0IsT0FBTyxJQUFHLENBQUUsRUFBRTtBQUNuRjtBQUdBLFNBQVMsY0FBYyxPQUFPO0FBQzFCLE1BQUksT0FBTyxVQUFVO0FBQ2pCLFVBQU0sSUFBSSxVQUFVLDJDQUEyQztBQUNuRSxTQUFPLFdBQVcsT0FBTyxLQUFLLENBQUM7QUFDbkM7QUFFTyxTQUFTLHlCQUF5QixRQUFRO0FBQzdDLFNBQU8sVUFBVSxRQUFRLE9BQU8sU0FBUyxjQUFjLE1BQU0sQ0FBQyxJQUFJLEtBQUssY0FBYyxNQUFNLElBQUk7QUFDbkc7QUFHTyxTQUFTLDBCQUEwQixNQUFNO0FBQzVDLFFBQU0sVUFBVSxFQUFFLE9BQU8sV0FBVyxPQUFPLDJDQUEwQztBQUNyRixRQUFNLFNBQVMsS0FBSyxPQUFPLFFBQVEsT0FBTyxLQUFLLEdBQUcsRUFBRSxLQUFJLE1BQU87QUFDL0QsUUFBTSxTQUFTLEtBQUssT0FBTyxRQUFRLE9BQU8sS0FBSyxHQUFHLEVBQUUsS0FBSSxNQUFPO0FBQy9ELE1BQUksUUFBUTtBQUNSLFVBQU0sU0FBUyxjQUFjLEtBQUssR0FBRztBQUNyQyxRQUFJLENBQUMsT0FBTyxTQUFTLE1BQU0sS0FBSyxTQUFTLEtBQUssU0FBUztBQUNuRCxhQUFPO0FBQ1gsV0FBTyxFQUFFLE9BQU8sZUFBZSxTQUFTLG1CQUFtQixnQkFBZ0IsZ0JBQWdCLFFBQVEsV0FBVyxLQUFLLE9BQU07QUFBQSxFQUM3SDtBQUNBLE1BQUksUUFBUTtBQUNSLFVBQU0sU0FBUyxjQUFjLEtBQUssR0FBRztBQUNyQyxRQUFJLENBQUMsT0FBTyxTQUFTLE1BQU07QUFDdkIsYUFBTztBQUNYLFFBQUksVUFBVSxLQUFLLFVBQVU7QUFDekIsYUFBTyxFQUFFLE9BQU8sZUFBZSxTQUFTLG1CQUFtQixnQkFBZ0IscUJBQXFCLFFBQVEsUUFBUSxXQUFXLEtBQUssT0FBTTtBQUMxSSxRQUFJLFVBQVUsS0FBSyxVQUFVO0FBQ3pCLGFBQU8sRUFBRSxPQUFPLGVBQWUsU0FBUyxtQkFBbUIsZ0JBQWdCLGNBQWMsUUFBUSxLQUFLLFFBQVEsV0FBVyxPQUFNO0FBQ25JLFdBQU87QUFBQSxFQUNYO0FBQ0EsU0FBTyxFQUFFLE9BQU8sZUFBZSxTQUFTLG1CQUFtQixnQkFBZ0IsbUJBQW1CLFFBQVEsR0FBRyxXQUFXLEdBQUU7QUFDMUg7QUFJTyxTQUFTLDRCQUE0QixLQUFLO0FBQzdDLGFBQVcsU0FBUyxDQUFDLE9BQU8sS0FBSyxHQUFHO0FBQ2hDLFVBQU0sUUFBUSxJQUFJLEtBQUs7QUFDdkIsUUFBSSxVQUFVLFVBQWMsVUFBVSxTQUFTLFVBQVU7QUFDckQ7QUFDSixRQUFJLE9BQU8sVUFBVSxZQUFZLENBQUMsT0FBTyxTQUFTLEtBQUssS0FBSyxDQUFDLE9BQU8sVUFBVSxLQUFLO0FBQy9FLGFBQU8sRUFBRSxPQUFPLFdBQVcsT0FBTyxTQUFTLFdBQVcsS0FBSyxHQUFFO0FBQUEsRUFDckU7QUFDQSxNQUFJLElBQUksUUFBUSxRQUFXO0FBQ3ZCLFVBQU0sTUFBTSxJQUFJO0FBQ2hCLFFBQUksT0FBTyxRQUFRLFlBQVksTUFBTSxLQUFLLE1BQU07QUFDNUMsYUFBTyxFQUFFLE9BQU8sV0FBVyxPQUFPLE9BQU8sU0FBUyxxQ0FBb0M7QUFDMUYsUUFBSSxJQUFJLFFBQVEsVUFBYSxJQUFJLFFBQVEsS0FBSztBQUMxQyxhQUFPLEVBQUUsT0FBTyxXQUFXLE9BQU8sT0FBTyxTQUFTLHVCQUFzQjtBQUM1RSxXQUFPLEVBQUUsT0FBTyxlQUFlLFNBQVMscUJBQXFCLFdBQVcsS0FBSyxJQUFHO0FBQUEsRUFDcEY7QUFFQSxNQUFJLE9BQU8sSUFBSSxRQUFRO0FBQ25CLFdBQU8sRUFBRSxPQUFPLGVBQWUsU0FBUyxxQkFBcUIsV0FBVyxJQUFJLElBQUc7QUFDbkYsU0FBTyxFQUFFLE9BQU8sV0FBVyxTQUFTLHFCQUFxQixXQUFXLElBQUksUUFBUSxPQUFPLE9BQU8sT0FBUztBQUMzRztBQy9ETyxTQUFTLGVBQWUsUUFBUSxNQUFNO0FBQ3pDLFFBQU0sSUFBSSxPQUFPLE1BQU0sS0FBSztBQUM1QixNQUFJLElBQUksT0FBTyxJQUFJLEtBQUs7QUFDeEIsTUFBSSxLQUFLLEtBQUssS0FBSztBQUNmLFdBQU87QUFDWCxNQUFJLE1BQU07QUFDTixXQUFPO0FBQ1gsTUFBSSxJQUFJO0FBQ0osUUFBSTtBQUNSLFNBQU8sS0FBSyxJQUFJLElBQUk7QUFDeEI7QUNoQk8sU0FBUyx1QkFBdUIsVUFBVSxhQUFhO0FBQzFELFNBQVEsY0FBYyxLQUFLLGNBQWMsS0FBTSxZQUFZLElBQUksY0FBYyxNQUFNO0FBQ3ZGO0FBS08sU0FBUywrQkFBK0IsTUFBTTtBQUNqRCxNQUFJLE9BQU87QUFDWCxhQUFXLE9BQU8sTUFBTTtBQUNwQixlQUFXLEtBQUssSUFBSSxNQUFNO0FBQ3RCLFlBQU0sYUFBYSxDQUFDLEVBQUUsR0FBRyxFQUFFLFFBQVEsR0FBRyxFQUFFLE1BQU07QUFDOUMsVUFBSSxFQUFFLGVBQWUsUUFBUSxFQUFFLGFBQWEsTUFBTTtBQUM5QyxtQkFBVyxLQUFLLEVBQUUsR0FBRyxFQUFFLGVBQWUsRUFBRSxRQUFRLEdBQUcsRUFBRSxhQUFhLEVBQUUsS0FBSSxDQUFFO0FBQUEsTUFDOUU7QUFDQSxpQkFBVyxLQUFLLFlBQVk7QUFDeEIsY0FBTSxJQUFJLE9BQU8sRUFBRSxDQUFDLEtBQUs7QUFDekIsY0FBTSxJQUFJLE9BQU8sRUFBRSxDQUFDLEtBQUs7QUFDekIsWUFBSSxLQUFLLEtBQUssS0FBSztBQUNmO0FBQ0osY0FBTSxNQUFNLHVCQUF1QixHQUFHLENBQUM7QUFDdkMsWUFBSSxDQUFDLFFBQVEsTUFBTSxLQUFLO0FBQ3BCLGlCQUFPLEVBQUUsUUFBUSxHQUFHLE1BQU0sR0FBRyxRQUFRLEtBQUssTUFBTSxJQUFJLEtBQUk7QUFBQSxNQUNoRTtBQUFBLElBQ0o7QUFBQSxFQUNKO0FBQ0EsU0FBTztBQUNYO0FDN0JBLFNBQVMsUUFBUSxNQUFNLFFBQVE7QUFDM0IsU0FBTyxFQUFFLGdCQUFnQixNQUFNLGFBQWEsRUFBRSxNQUFNLE1BQU0sV0FBVyxTQUFRO0FBQ2pGO0FBQ0EsU0FBUyxnQkFBZ0IsTUFBTTtBQUMzQixTQUFPLENBQUMsS0FBSyxLQUFLLE9BQUssRUFBRSxPQUFPLFFBQVEsQ0FBQyxPQUFPLFNBQVMsRUFBRSxHQUFHLENBQUM7QUFDbkU7QUFDQSxTQUFTLFdBQVcsV0FBVyxNQUFNO0FBQ2pDLFNBQVEsS0FBSyxJQUFJLE9BQU8sU0FBUyxJQUFJLE9BQVEsWUFBWTtBQUM3RDtBQUlBLFNBQVMsdUJBQXVCLE9BQU87QUFDbkMsTUFBSyxPQUFPLFVBQVUsWUFBWSxVQUFVLFFBQVMsT0FBTyxVQUFVLFlBQVk7QUFDOUUsVUFBTSxTQUFTLFFBQVEsSUFBSSxPQUFPLE9BQU8sV0FBVztBQUNwRCxRQUFJLFVBQVUsTUFBTTtBQUNoQixVQUFJLE9BQU8sV0FBVztBQUNsQixjQUFNLElBQUksVUFBVSwwQ0FBMEM7QUFDbEUsWUFBTSxZQUFZLFFBQVEsTUFBTSxRQUFRLE9BQU8sQ0FBQyxRQUFRLENBQUM7QUFDekQsVUFBSSxPQUFPLFNBQVMsTUFBTTtBQUN0QixjQUFNLElBQUksVUFBVSwwQ0FBMEM7QUFDbEUsYUFBTyx1QkFBdUIsU0FBUztBQUFBLElBQzNDO0FBQ0EsZUFBVyxPQUFPLENBQUMsV0FBVyxVQUFVLEdBQUc7QUFDdkMsWUFBTSxTQUFTLFFBQVEsSUFBSSxPQUFPLEdBQUc7QUFDckMsVUFBSSxPQUFPLFdBQVc7QUFDbEI7QUFDSixZQUFNLFlBQVksUUFBUSxNQUFNLFFBQVEsT0FBTyxDQUFBLENBQUU7QUFDakQsVUFBSSxPQUFPLFNBQVMsTUFBTTtBQUN0QixlQUFPLHVCQUF1QixTQUFTO0FBQUEsSUFDL0M7QUFDQSxVQUFNLElBQUksVUFBVSwwQ0FBMEM7QUFBQSxFQUNsRTtBQUNBLE1BQUksT0FBTyxVQUFVO0FBQ2pCLFVBQU0sSUFBSSxVQUFVLDZEQUE2RDtBQUNyRixTQUFPLE9BQU8sS0FBSztBQUN2QjtBQU1PLFNBQVMsdUJBQXVCLElBQUksSUFBSSxPQUFPO0FBQ2xELE1BQUksVUFBVSxtQkFBbUI7QUFDN0IsVUFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLLEdBQUcsQ0FBQztBQUM5QyxXQUFPLEVBQUUsSUFBSSxPQUFPLElBQUksS0FBSyxJQUFJLE9BQU8sS0FBSyxNQUFNLEtBQUssR0FBRyxDQUFDLEVBQUM7QUFBQSxFQUNqRTtBQUNBLE1BQUksVUFBVSxnQkFBZ0I7QUFDMUIsV0FBTyxFQUFFLElBQUksSUFBSSxLQUFLLE1BQU0sS0FBSyxHQUFHLEVBQUM7QUFBQSxFQUN6QztBQUNBLFNBQU8sRUFBRSxJQUFJLEdBQUU7QUFDbkI7QUFDTyxTQUFTLGNBQWMsWUFBWTtBQUN0QyxRQUFNLE9BQU8sT0FBTyxjQUFjLEVBQUUsRUFBRSxNQUFNLE1BQU07QUFDbEQsTUFBSSxDQUFDO0FBQ0QsV0FBTyxFQUFFLElBQUksR0FBRyxJQUFJLEdBQUU7QUFDMUIsUUFBTSxJQUFJLFNBQVMsS0FBSyxDQUFDLEdBQUcsRUFBRTtBQUM5QixRQUFNLElBQUksS0FBSyxDQUFDLElBQUksU0FBUyxLQUFLLENBQUMsR0FBRyxFQUFFLElBQUk7QUFDNUMsU0FBTyxFQUFFLElBQUksS0FBSyxJQUFJLEdBQUcsQ0FBQyxHQUFHLElBQUksS0FBSyxJQUFJLEdBQUcsQ0FBQyxFQUFDO0FBQ25EO0FBR0EsTUFBTSxlQUFlO0FBQ2QsU0FBUyx1QkFBdUIsYUFBYSxlQUFlLElBQUk7QUFFbkUsTUFBSSxnQkFBZ0IsYUFBYSxnQkFBZ0I7QUFDN0MsV0FBTztBQUNYLE1BQUksQ0FBQyxlQUFlLGFBQWEsS0FBSyxnQkFBZ0IsRUFBRTtBQUNwRCxXQUFPO0FBQ1gsU0FBTztBQUNYO0FBRU8sU0FBUyxvQkFBb0IsS0FBSztBQUNyQyxRQUFNLElBQUksT0FBTyxJQUFJLE1BQU0sS0FBSztBQUNoQyxRQUFNLElBQUksT0FBTyxJQUFJLElBQUksS0FBSztBQUM5QixRQUFNLFdBQVcsSUFBSSxlQUFlLFFBQVEsSUFBSSxhQUFhO0FBQzdELFFBQU0sS0FBSyxJQUFJLGVBQWUsT0FBTyxPQUFPLElBQUksV0FBVyxJQUFJO0FBQy9ELFFBQU0sS0FBSyxJQUFJLGFBQWEsT0FBTyxPQUFPLElBQUksU0FBUyxJQUFJO0FBQzNELFFBQU0sTUFBTSxJQUFJLE9BQU8sT0FBTyxlQUFlLEVBQXNCLE9BQU8sdUJBQXVCLElBQUksR0FBRyxHQUFHLEVBQUUsUUFBUyxJQUFJLE9BQU8sT0FBTyxJQUFJLE1BQU07QUFDbEosU0FBTztBQUFBLElBQ0gsUUFBUSxXQUFXLEtBQUssSUFBSSxHQUFHLEVBQUUsSUFBSTtBQUFBLElBQ3JDLE1BQU0sV0FBVyxLQUFLLElBQUksR0FBRyxFQUFFLElBQUk7QUFBQSxJQUNuQztBQUFBLEVBQ1I7QUFDQTtBQUNPLFNBQVMsbUJBQW1CLEdBQUcsV0FBVyxNQUFNO0FBQ25ELFFBQU0sT0FBUSxLQUFLLElBQUksT0FBTyxTQUFTLElBQUksT0FBUSxZQUFZO0FBQy9ELFNBQU8sS0FBSyxNQUFNLElBQUksSUFBSSxJQUFJO0FBQ2xDO0FBTU8sU0FBUyxrQkFBa0IsU0FBUyxJQUFJO0FBQzNDLE1BQUksQ0FBQyxXQUFXLFFBQVEsV0FBVztBQUMvQixXQUFPO0FBR1gsUUFBTSxTQUFTLEtBQUssSUFBSSxRQUFRLE9BQU8sT0FBSyxFQUFFLFFBQVEsQ0FBQyxJQUFJO0FBQzNELFFBQU0sY0FBYyxPQUFPLFNBQVMsSUFBSSxTQUFTO0FBQ2pELFFBQU0sT0FBTyxLQUFLLElBQUksR0FBRyxZQUFZLElBQUksT0FBSyxFQUFFLE1BQU0sQ0FBQztBQUN2RCxRQUFNLE9BQU8sWUFBWSxPQUFPLE9BQUssRUFBRSxVQUFVLE9BQU8sSUFBSTtBQUM1RCxRQUFNLE9BQU8sS0FBSyxTQUFTLElBQUksT0FBTztBQUd0QyxRQUFNLFlBQVksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLE9BQUssRUFBRSxNQUFNLENBQUM7QUFDckQsUUFBTSxjQUFjLEtBQUssT0FBTyxPQUFLLEtBQUssSUFBSSxFQUFFLFNBQVMsU0FBUyxJQUFJLElBQUk7QUFDMUUsUUFBTSxpQkFBaUIsWUFBWSxLQUFLLE9BQUssRUFBRSxPQUFPLFFBQVEsT0FBTyxFQUFFLEdBQUcsS0FBSyxDQUFDO0FBQ2hGLE1BQUk7QUFDSixNQUFJLGdCQUFnQjtBQUNoQixnQkFBWTtBQUFBLEVBQ2hCLE9BQ0s7QUFDRCxRQUFJLGFBQWEsS0FBSyxPQUFPLE9BQUssRUFBRSxRQUFRLEVBQUU7QUFDOUMsUUFBSSxXQUFXLFdBQVcsR0FBRztBQUN6QixZQUFNLFVBQVUsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLE9BQUssRUFBRSxJQUFJLENBQUM7QUFDakQsbUJBQWEsS0FBSyxPQUFPLE9BQUssRUFBRSxTQUFTLE9BQU87QUFBQSxJQUNwRDtBQUNBLFFBQUksV0FBVyxXQUFXO0FBQ3RCLG1CQUFhO0FBQ2pCLGdCQUFZLEtBQUssSUFBSSxHQUFHLFdBQVcsSUFBSSxPQUFLLEVBQUUsTUFBTSxDQUFDO0FBQUEsRUFDekQ7QUFDQSxRQUFNLGFBQWEsS0FBSyxPQUFPLE9BQUssS0FBSyxJQUFJLEVBQUUsU0FBUyxTQUFTLElBQUksSUFBSTtBQUN6RSxRQUFNLFVBQVUsS0FBSyxJQUFJLEdBQUcsV0FBVyxJQUFJLE9BQUssRUFBRSxJQUFJLENBQUM7QUFDdkQsUUFBTSxXQUFXLFdBQVcsSUFBSSxPQUFLLEVBQUUsR0FBRyxFQUFFLE9BQU8sT0FBSyxLQUFLLElBQUk7QUFDakUsUUFBTSxNQUFNLFNBQVMsU0FBUyxLQUFLLElBQUksR0FBRyxTQUFTLElBQUksc0JBQXNCLENBQUMsSUFBSTtBQUNsRixRQUFNLFVBQVUsS0FBSyxJQUFJLEdBQUcsV0FBVyxJQUFJLE9BQUssRUFBRSxJQUFJLENBQUM7QUFDdkQsU0FBTyxFQUFFLFFBQVEsV0FBVyxNQUFNLFNBQVMsU0FBUyxLQUFLLGNBQWMsV0FBVTtBQUNyRjtBQU1PLFNBQVMsMEJBQTBCLFVBQVUsWUFBWSxXQUFXLFFBQVEsTUFBTTtBQUNyRixNQUFJLENBQUMsWUFBWSxTQUFTLFdBQVc7QUFDakMsV0FBTyxRQUFRLFNBQVMsZUFBZTtBQUMzQyxRQUFNLGdCQUFpQixTQUFTLE9BQU8sVUFBVSxXQUFhLE1BQU0sU0FBUyxPQUFTLFNBQVM7QUFDL0YsUUFBTSxjQUFjLGNBQWMsVUFBVTtBQUM1QyxRQUFNLEVBQUUsSUFBSSxHQUFFLElBQUssdUJBQXVCLFlBQVksSUFBSSxZQUFZLElBQUksYUFBYTtBQUN2RixRQUFNLFdBQVcsU0FBUyxDQUFDLEVBQUUsUUFBUSxDQUFBLEdBQ2hDLElBQUksbUJBQW1CLEVBQ3ZCLE9BQU8sT0FBSyxFQUFFLFNBQVMsS0FBSyxFQUFFLE9BQU8sQ0FBQztBQUMzQyxNQUFJLFFBQVEsV0FBVztBQUNuQixXQUFPLFFBQVEsU0FBUyxrQkFBa0I7QUFDOUMsUUFBTSxNQUFNLGtCQUFrQixTQUFTLEVBQUU7QUFDekMsTUFBSSxDQUFDO0FBQ0QsV0FBTyxRQUFRLFNBQVMsY0FBYztBQUMxQyxRQUFNLEVBQUUsUUFBUSxXQUFXLE1BQU0sU0FBUyxTQUFTLEtBQUssYUFBWSxJQUFLO0FBQ3pFLFFBQU0sWUFBWSxhQUFhLE1BQU0sT0FBSyxFQUFFLFFBQVEsRUFBRTtBQUN0RCxRQUFNLGVBQWUsYUFBYSxLQUFLLE9BQUssRUFBRSxRQUFRLE1BQU0sRUFBRSxPQUFPLFFBQVEsT0FBTyxFQUFFLEdBQUcsS0FBSyxDQUFDO0FBQy9GLE1BQUksUUFBUSxNQUFNO0FBQ2xCLE1BQUk7QUFDSixNQUFJLGdCQUFnQixXQUFXO0FBQzNCLFdBQU8sZ0JBQWdCLENBQUMsWUFBWSxtQkFBbUI7QUFDdkQsYUFBUyxtQkFBbUIsWUFBWSxXQUFXLFdBQVcsU0FBUztBQUN2RSxXQUFPO0FBQ1AsUUFBSSxnQkFBZ0IsQ0FBQyxXQUFXO0FBQzVCLGtCQUFZLHFCQUFxQixTQUFTLFFBQVEsYUFBYSxJQUFJLFVBQVUsYUFBYSxHQUFHLGFBQWEsTUFBTSxvQkFBb0IsRUFBRTtBQUFBLElBQzFJLE9BQ0s7QUFDRCxrQkFBWSxhQUFhLFNBQVMsSUFDNUIsc0JBQXNCLFNBQVMsa0JBQWtCLEVBQUUsaUJBQWlCLE1BQU0sb0JBQW9CLEVBQUUsTUFDaEcsY0FBYyxPQUFPLGFBQWEsU0FBUywrQkFBK0IsTUFBTSxvQkFBb0IsRUFBRTtBQUFBLElBQ2hIO0FBQUEsRUFDSixXQUNTLFdBQVcsSUFBSTtBQUNwQixXQUFPO0FBQ1AsYUFBUztBQUNULFdBQU8sS0FBSyxJQUFJLElBQUksVUFBVSxDQUFDO0FBQy9CLGdCQUFZLHNCQUFzQixTQUFTLFFBQVEsT0FBTyw4QkFBOEIsRUFBRSxZQUFZLE1BQU0saUJBQWlCLElBQUk7QUFBQSxFQUNySSxPQUNLO0FBQ0QsV0FBTyxVQUFVLEtBQUsscUJBQXFCO0FBQzNDLFVBQU0sT0FBUSxPQUFPLFFBQVEsT0FBTyxJQUFLLElBQUk7QUFDN0MsYUFBUztBQUNULFdBQU8sS0FBSyxJQUFJLElBQUksVUFBVSxJQUFJO0FBQ2xDLFFBQUksVUFBVSxJQUFJO0FBQ2Qsa0JBQVksT0FBTyxPQUNiLHlCQUF5QixTQUFTLFFBQVEsT0FBTyxTQUFTLEdBQUcsMkJBQTJCLEVBQUUsSUFBSSxFQUFFLCtCQUErQixJQUFJLFdBQ25JLHlCQUF5QixTQUFTLFFBQVEsT0FBTywwQkFBMEIsRUFBRSxJQUFJLEVBQUUsK0JBQStCLElBQUk7QUFBQSxJQUNoSSxPQUNLO0FBQ0Qsa0JBQVksT0FBTyxPQUNiLFdBQVcsU0FBUyxRQUFRLE9BQU8sU0FBUyxHQUFHLGdDQUFnQyxJQUFJLFdBQ25GLFdBQVcsU0FBUyxRQUFRLE9BQU8sK0JBQStCLElBQUk7QUFBQSxJQUNoRjtBQUFBLEVBQ0o7QUFDQSxNQUFJLFVBQVUsS0FBSyxRQUFRO0FBQ3ZCLFdBQU8sUUFBUSxTQUFTLG9CQUFvQjtBQUNoRCxTQUFPO0FBQUEsSUFBRSxnQkFBZ0IsRUFBRSxRQUFRLE1BQU0sV0FBVyxTQUFTLFNBQVMsUUFBUSxPQUFPLGNBQWE7QUFBQSxJQUM5RixhQUFhO0FBQUEsTUFBRSxNQUFNO0FBQUEsTUFBUztBQUFBLE1BQU0sT0FBTyxFQUFFLElBQUksR0FBRTtBQUFBLE1BQUksY0FBYyxTQUFTO0FBQUEsTUFDMUUsa0JBQWtCO0FBQUEsTUFBRyxrQkFBa0IsUUFBUTtBQUFBLE1BQy9DLFdBQVcsRUFBRSxRQUFRLFdBQVcsTUFBTSxTQUFTLFNBQVMsS0FBSyxjQUFjLGFBQWEsT0FBTTtBQUFBLE1BQzlGO0FBQUEsTUFBVyxXQUFXLGdCQUFnQixZQUFZLFlBQVksWUFBWTtBQUFBLE1BQzFFLGNBQWMsZ0JBQWdCLFlBQVksV0FBVyxXQUFXLFNBQVMsSUFBSTtBQUFBLE1BQzdFLGFBQWEsU0FBUztBQUFBLE1BQVcsY0FBYztBQUFBLE1BQy9DLGFBQWEsQ0FBQyxzQkFBc0IsZ0JBQWdCLHdCQUF3QjtBQUFBLElBQUM7QUFBQSxFQUFFO0FBQzNGO0FBVU8sU0FBUyx5QkFBeUIsZ0JBQWdCLG1CQUFtQixDQUFBLEdBQUksa0JBQWtCLEtBQUssY0FBYyxNQUFNO0FBQ3ZILE1BQUksQ0FBQyxrQkFBa0IsZUFBZSxXQUFXO0FBQzdDLFdBQU8sUUFBUSxTQUFTLGFBQWE7QUFDekMsTUFBSSxLQUFLLEdBQUcsS0FBSyxJQUFJLFlBQVk7QUFDakMsTUFBSSxRQUFRO0FBQ1osTUFBSSxPQUFPLHFCQUFxQixVQUFVO0FBQ3RDLFVBQU0sU0FBUyxjQUFjLGdCQUFnQjtBQUM3QyxTQUFLLE9BQU87QUFDWixTQUFLLE9BQU87QUFDWixnQkFBWSxPQUFPLG9CQUFvQixXQUFXLGtCQUFrQjtBQUNwRSxZQUFTLGVBQWUsT0FBTyxnQkFBZ0IsV0FBYSxZQUFZLFNBQVMsT0FBUyxlQUFlO0FBQUEsRUFDN0csV0FDUyxvQkFBb0IsT0FBTyxxQkFBcUIsVUFBVTtBQUMvRCxTQUFLLGlCQUFpQixNQUFNO0FBQzVCLFNBQUssaUJBQWlCLE1BQU07QUFDNUIsZ0JBQVksaUJBQWlCLGFBQWE7QUFDMUMsWUFBUSxpQkFBaUIsU0FBUztBQUFBLEVBQ3RDO0FBQ0EsUUFBTSxPQUFPLGVBQ1IsSUFBSSxRQUFNO0FBQUEsSUFDWCxRQUFRLE9BQU8sRUFBRSxNQUFNLEtBQUs7QUFBQSxJQUM1QixNQUFNLE9BQU8sRUFBRSxJQUFJLEtBQUs7QUFBQSxJQUN4QixLQUFLLEVBQUUsT0FBTyxRQUFRLEVBQUUsUUFBUSxLQUFLLE9BQU8sRUFBRSxHQUFHLElBQUk7QUFBQSxFQUM3RCxFQUFNLEVBQ0csT0FBTyxPQUFLLEVBQUUsU0FBUyxLQUFLLEVBQUUsT0FBTyxDQUFDO0FBQzNDLE1BQUksQ0FBQyxLQUFLO0FBQ04sV0FBTyxRQUFRLFNBQVMsa0JBQWtCO0FBRTlDLE1BQUksQ0FBQyxnQkFBZ0IsSUFBSTtBQUNyQixXQUFPLFFBQVEsU0FBUyxvQkFBb0I7QUFDaEQsUUFBTSxZQUFZO0FBQ2xCLFFBQU0sUUFBUSx1QkFBdUIsSUFBSSxJQUFJLEtBQUs7QUFDbEQsUUFBTSxRQUFRLE1BQU07QUFDcEIsUUFBTSxRQUFRLE1BQU07QUFDcEIsUUFBTSxPQUFPLFVBQVUsVUFBVSxTQUFTLENBQUM7QUFDM0MsUUFBTSxRQUFRLFVBQVUsQ0FBQztBQUN6QixRQUFNLFNBQVMsS0FBSyxJQUFJLEdBQUcsVUFBVSxJQUFJLE9BQUssRUFBRSxHQUFHLENBQUM7QUFDcEQsUUFBTSxTQUFTLFVBQVUsT0FBTyxDQUFDLEdBQUcsTUFBTSxJQUFJLEVBQUUsS0FBSyxDQUFDLElBQUksS0FBSztBQUMvRCxRQUFNLFVBQVUsTUFBTSxNQUFNLEtBQUs7QUFDakMsUUFBTSxVQUFVLE1BQU0sT0FBTyxLQUFLO0FBQ2xDLE1BQUksU0FBUyxLQUFLO0FBQ2xCLE1BQUksT0FBTyxLQUFLO0FBQ2hCLE1BQUk7QUFDSixNQUFJO0FBQ0osTUFBSSxZQUFZLEtBQUs7QUFDckIsTUFBSSxlQUFlO0FBQ25CLE1BQUksS0FBSyxXQUFXLEtBQUssTUFBTSxPQUFPLEdBQUc7QUFDckMsV0FBTztBQUVQLFVBQU0sYUFBYSxNQUFNLFNBQVM7QUFDbEMsZ0JBQVk7QUFDWixtQkFBZSxXQUFXLFdBQVcsTUFBTSxNQUFNO0FBQ2pELFVBQU0saUJBQWlCLG1CQUFtQixZQUFZLFdBQVcsTUFBTSxNQUFNO0FBQzdFLGFBQVMsaUJBQWlCLE1BQU0sU0FDMUIsS0FBSyxJQUFJLFlBQVksSUFBSSxZQUFZLEtBQUssY0FBYyxJQUN4RCxtQkFBbUIsS0FBSyxJQUFJLEtBQUssTUFBTSxTQUFTLEtBQUssSUFBSSxXQUFXLEdBQUcsQ0FBQyxHQUFHLFdBQVcsTUFBTSxNQUFNO0FBQ3hHLFdBQU8sTUFBTSxPQUFPLFFBQ2QsS0FBSyxJQUFJLE9BQU8sS0FBSyxJQUFJLE9BQU8sTUFBTSxPQUFPLENBQUMsQ0FBQyxJQUMvQyxNQUFNLE9BQU87QUFDbkIsZ0JBQVkscURBQXFELE1BQU0sU0FBUyxJQUFJO0FBQUEsRUFDeEYsV0FDUyxLQUFLLE9BQU8sS0FBSyxLQUFLLE9BQU8sT0FBTztBQUN6QyxXQUFPLEtBQUssT0FBTyxJQUFJLHNCQUFzQjtBQUM3QyxnQkFBWSxLQUFLLElBQUksR0FBRyxLQUFLLFNBQVMsU0FBUztBQUMvQyxtQkFBZSxXQUFXLFdBQVcsS0FBSyxNQUFNO0FBRWhELFVBQU0sVUFBVSxtQkFBbUIsS0FBSyxJQUFJLEdBQUcsS0FBSyxTQUFTLFNBQVMsR0FBRyxXQUFXLEtBQUssTUFBTTtBQUMvRixhQUFTLFVBQVUsS0FBSyxTQUNsQixLQUFLLElBQUksWUFBWSxJQUFJLFlBQVksS0FBSyxPQUFPLElBQ2pELG1CQUFtQixLQUFLLElBQUksS0FBSyxLQUFLLFNBQVMsS0FBSyxJQUFJLFdBQVcsR0FBRyxDQUFDLEdBQUcsV0FBVyxLQUFLLE1BQU07QUFDdEcsV0FBTyxLQUFLLElBQUksT0FBTyxLQUFLLElBQUksT0FBTyxLQUFLLElBQUksQ0FBQztBQUNqRCxnQkFBWSxLQUFLLE9BQU8sSUFDbEIsV0FBVyxLQUFLLEdBQUcsNkJBQTZCLE1BQU0sU0FBUyxJQUFJLE1BQ25FLHNCQUFzQixLQUFLLElBQUksS0FBSyxhQUFhLE1BQU0sU0FBUyxJQUFJO0FBQUEsRUFDOUUsV0FDUyxLQUFLLFFBQVEsS0FBSyxXQUFXLEtBQU0sV0FBVyxLQUFLLEtBQUssT0FBTyxHQUFJO0FBQ3hFLFdBQU87QUFFUCxhQUFTLEtBQUs7QUFDZCxXQUFPLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSSxDQUFDO0FBQ2pELGdCQUFZLDBCQUEwQixNQUFNLGNBQWMsTUFBTSxTQUFTLElBQUk7QUFBQSxFQUNqRixXQUNTLFVBQVUsT0FBTyxVQUFVLEtBQUssS0FBSyxRQUFRLE9BQU87QUFDekQsV0FBTztBQUVQLGFBQVMsS0FBSztBQUNkLFVBQU0sT0FBTyxVQUFVLElBQUksSUFBSTtBQUMvQixXQUFPLEtBQUssSUFBSSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQ3ZDLFFBQUksT0FBTyxLQUFLLE1BQU07QUFDbEIsa0JBQVksa0NBQWtDLE1BQU0sT0FBTyxNQUFNLFNBQVMsSUFBSSxNQUFNLE9BQU8sS0FBSyxJQUFJO0FBQUEsSUFDeEcsT0FDSztBQUVELGtCQUFZLG1CQUFtQixLQUFLLElBQUksS0FBSywwQkFBMEIsTUFBTSxTQUFTLElBQUk7QUFBQSxJQUM5RjtBQUFBLEVBQ0osT0FDSztBQUNELFdBQU87QUFFUCxhQUFTLEtBQUs7QUFDZCxXQUFPLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSSxPQUFPLEtBQUssSUFBSSxDQUFDO0FBQ2pELGdCQUFZLGdDQUFnQyxNQUFNLE9BQU8sTUFBTSxTQUFTLElBQUk7QUFBQSxFQUNoRjtBQUNBLE1BQUksVUFBVSxLQUFLLFFBQVE7QUFDdkIsV0FBTyxRQUFRLFNBQVMsb0JBQW9CO0FBQ2hELFNBQU87QUFBQSxJQUFFLGdCQUFnQixFQUFFLFFBQVEsTUFBTSxXQUFXLE9BQU8sUUFBUSxRQUFPO0FBQUEsSUFDdEUsYUFBYTtBQUFBLE1BQUUsTUFBTTtBQUFBLE1BQVM7QUFBQSxNQUFNLE9BQU8sRUFBRSxJQUFJLE9BQU8sSUFBSSxNQUFLO0FBQUEsTUFBSSxrQkFBa0IsS0FBSztBQUFBLE1BQ3hGLE9BQU8sRUFBRSxHQUFHLE1BQUs7QUFBQSxNQUFJLE1BQU0sRUFBRSxHQUFHLEtBQUk7QUFBQSxNQUFJO0FBQUEsTUFBUTtBQUFBLE1BQVE7QUFBQSxNQUFTO0FBQUEsTUFDakU7QUFBQSxNQUFXO0FBQUEsTUFBVztBQUFBLE1BQWMsY0FBYztBQUFBLE1BQVEsYUFBYSxTQUFTLEtBQUs7QUFBQSxNQUNyRixjQUFjLGdCQUFnQixTQUFTLFNBQVMsMEJBQzFDLEVBQUUsbUJBQW1CLFdBQVcsV0FBVyxNQUFNLE1BQU0sSUFBSSxNQUFNLFVBQ2pFLEVBQUUsbUJBQW1CLFdBQVcsV0FBVyxLQUFLLE1BQU0sSUFBSSxLQUFLO0FBQUEsTUFDckUsYUFBYSxDQUFDLGdCQUFnQiw0QkFBNEIsY0FBYztBQUFBLElBQUM7QUFBQSxFQUFFO0FBQ3ZGO0FBR08sU0FBUyx5QkFBeUIsVUFBVSxZQUFZLFdBQVcsUUFBUSxNQUFNO0FBQ3BGLFNBQU8sMEJBQTBCLFVBQVUsWUFBWSxXQUFXLEtBQUssRUFBRTtBQUM3RTtBQUNPLFNBQVMsd0JBQXdCLGdCQUFnQixtQkFBbUIsQ0FBQSxHQUFJLGtCQUFrQixLQUFLLGNBQWMsTUFBTTtBQUN0SCxTQUFPLHlCQUF5QixnQkFBZ0Isa0JBQWtCLGlCQUFpQixXQUFXLEVBQUU7QUFDcEc7QUMxVUEsTUFBTSwyQkFBMkI7QUFDakMsTUFBTSxzQkFBc0I7QUFDNUIsTUFBTSxvQkFBb0I7QUFDMUIsTUFBTSxzQkFBc0I7QUFDNUIsTUFBTSxtQkFBbUIsQ0FBQyxHQUFHLE1BQU0sR0FBRyxLQUFLLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLEdBQUcsRUFBRTtBQUNwRSxNQUFNLGlDQUFpQztBQUN2QyxNQUFNLHFCQUFxQjtBQUMzQixNQUFNLDhCQUE4QjtBQUNwQyxTQUFTLE9BQU8sR0FBRztBQUNmLFNBQU8sS0FBSyxNQUFNLElBQUksRUFBRSxJQUFJO0FBQ2hDO0FBQ0EsU0FBUyxPQUFPLEdBQUc7QUFDZixTQUFPLEtBQUssTUFBTSxJQUFJLEdBQUcsSUFBSTtBQUNqQztBQUNBLFNBQVMsbUJBQW1CLE1BQU07QUFDOUIsU0FBTyxLQUFLLElBQUksT0FBTyxtQkFBbUIsS0FBSyxRQUN4QyxLQUFLLElBQUksT0FBTyxJQUFJLEtBQUssUUFDekIsS0FBSyxJQUFJLE9BQU8saUJBQWlCLEtBQUssUUFDdEMsS0FBSyxJQUFJLE9BQU8sSUFBSSxLQUFLLFFBQ3pCLEtBQUssSUFBSSxPQUFPLG1CQUFtQixLQUFLO0FBQ25EO0FBS0EsU0FBUywyQkFBMkIsUUFBUTtBQUN4QyxNQUFJLENBQUMsT0FBTyxTQUFTLE1BQU0sS0FBSyxVQUFVO0FBQ3RDLFdBQU87QUFDWCxRQUFNLFFBQVEsU0FBUztBQUN2QixRQUFNLFdBQVcsS0FBSyxNQUFNLFFBQVEsQ0FBQyxJQUFJO0FBQ3pDLE1BQUksWUFBWTtBQUNaLFdBQU87QUFDWCxRQUFNLGFBQWEsV0FBVztBQUM5QixRQUFNLE9BQU8sS0FBSyxJQUFJLFNBQVMsS0FBSyxNQUFNLE1BQU0sQ0FBQztBQUNqRCxRQUFNLHFCQUFxQixPQUFPLFFBQVEsS0FBSyxJQUFJLE9BQU8sR0FBRyxJQUFJO0FBQ2pFLFNBQU8sc0JBQXNCLEtBQUssSUFBSSxTQUFTLFVBQVUsS0FBSztBQUNsRTtBQUNBLFNBQVMsc0JBQXNCLFVBQVU7QUFDckMsUUFBTSxRQUFRLFdBQVc7QUFDekIsUUFBTSxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxRQUFRLENBQUMsSUFBSSxDQUFDO0FBQ3RELFNBQU8sT0FBTyxXQUFXLHdCQUF3QjtBQUNyRDtBQUNBLFNBQVMsV0FBVyxPQUFPO0FBQ3ZCLE1BQUksQ0FBQztBQUNELFdBQU87QUFDWCxNQUFJLE9BQU8sVUFBVTtBQUNqQixXQUFPLE1BQU0sU0FBUztBQUMxQixTQUFPO0FBQ1g7QUFDQSxTQUFTLGVBQWUsT0FBTztBQUMzQixNQUFJLFNBQVM7QUFDVCxXQUFPO0FBQ1gsUUFBTSxLQUFLLGlCQUFpQixPQUFPLE1BQU0sUUFBTyxJQUFLLE9BQU8sVUFBVSxXQUFXLFFBQVEsS0FBSyxNQUFNLEtBQUs7QUFDekcsU0FBTyxPQUFPLFNBQVMsRUFBRSxJQUFJLEtBQUs7QUFDdEM7QUFDQSxTQUFTLFlBQVksT0FBTyxPQUFPO0FBQy9CLFFBQU0sSUFBSSxlQUFlLEtBQUs7QUFDOUIsUUFBTSxJQUFJLGVBQWUsS0FBSztBQUM5QixNQUFJLEtBQUssUUFBUSxLQUFLO0FBQ2xCLFdBQU87QUFDWCxTQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssT0FBTyxJQUFJLE1BQU0sS0FBSyxLQUFLLEtBQUssSUFBSyxDQUFDO0FBQ2xFO0FBQ0EsU0FBUyxtQkFBbUIsTUFBTSxxQkFBcUI7QUFJbkQsTUFBSSxxQkFBcUI7QUFDckIsUUFBSSxLQUFLLElBQUksT0FBTyxtQkFBbUIsS0FBSztBQUN4QyxhQUFPO0FBQ1gsUUFBSSxLQUFLLElBQUksT0FBTyxpQkFBaUIsS0FBSztBQUN0QyxhQUFPO0FBQ1gsUUFBSSxLQUFLLElBQUksT0FBTyxtQkFBbUIsS0FBSztBQUN4QyxhQUFPO0FBQUEsRUFDZjtBQUNBLGFBQVcsYUFBYSxrQkFBa0I7QUFDdEMsUUFBSSxLQUFLLElBQUksT0FBTyxTQUFTLEtBQUs7QUFDOUIsYUFBTztBQUFBLEVBQ2Y7QUFDQSxTQUFPO0FBQ1g7QUFDQSxTQUFTLG9CQUFvQixVQUFVO0FBQ25DLE1BQUksQ0FBQyxZQUFZLFNBQVMsV0FBVyxHQUFHO0FBQ3BDLFdBQU8sRUFBRSxNQUFNLE1BQU0sZUFBZSxDQUFBLEdBQUkscUJBQXFCLE1BQUs7QUFBQSxFQUN0RTtBQUNBLFFBQU0sYUFBYSxvQkFBSSxJQUFHO0FBRTFCLGFBQVcsV0FBVyxTQUFTLE1BQU0sR0FBRyxFQUFFLEdBQUc7QUFFekMsZUFBVyxPQUFPLFNBQVMsUUFBUSxDQUFBLEdBQUk7QUFDbkMsWUFBTSxNQUFNLG9CQUFvQixHQUFHO0FBQ25DLFVBQUksSUFBSSxTQUFTLEtBQUssSUFBSSxPQUFPLEdBQUc7QUFDaEMsY0FBTSxJQUFJLE9BQU8sSUFBSSxNQUFNO0FBQzNCLG1CQUFXLElBQUksSUFBSSxXQUFXLElBQUksQ0FBQyxLQUFLLEtBQUssQ0FBQztBQUFBLE1BR2xEO0FBQUEsSUFDSjtBQUFBLEVBR0o7QUFDQSxNQUFJLFdBQVcsU0FBUyxHQUFHO0FBQ3ZCLFdBQU8sRUFBRSxNQUFNLE1BQU0sZUFBZSxDQUFBLEdBQUkscUJBQXFCLE1BQUs7QUFBQSxFQUN0RTtBQUNBLFFBQU0sWUFBWSxDQUFDLEdBQUcsV0FBVyxLQUFJLENBQUUsRUFBRSxLQUFLLENBQUMsR0FBRyxNQUFNLElBQUksQ0FBQztBQUM3RCxRQUFNLE9BQU8sVUFBVSxVQUFVLFNBQVMsQ0FBQztBQUUzQyxRQUFNLGdCQUFnQixVQUFVLE9BQU8sT0FBSyxLQUFLLE9BQU8sSUFBSTtBQUU1RCxNQUFJLG1CQUFtQjtBQUN2QixNQUFJLGtCQUFrQjtBQUN0QixhQUFXLENBQUMsR0FBRyxJQUFJLEtBQUssV0FBVyxRQUFPLEdBQUk7QUFDMUMsdUJBQW1CO0FBQ25CLFFBQUksMkJBQTJCLENBQUM7QUFDNUIsMEJBQW9CO0FBQUEsRUFDNUI7QUFDQSxRQUFNLHNCQUFzQixtQkFBbUIsS0FBSyxtQkFBbUIsbUJBQW1CO0FBSTFGLFFBQU0sYUFBYSxVQUFVLE9BQU8sT0FBSyxLQUFLLE9BQU8sR0FBRztBQUN4RCxRQUFNLG9CQUFvQixDQUFDLHNCQUNyQixXQUFXLE9BQU8sT0FBSyxLQUFLLElBQUksSUFBSSxLQUFLLE1BQU0sQ0FBQyxDQUFDLEtBQUssUUFBUSxLQUFLLElBQUssSUFBSSxJQUFLLElBQUksQ0FBQyxLQUFLLElBQUksSUFDL0YsQ0FBQTtBQUNOLFFBQU0saUJBQWlCLGtCQUFrQixVQUFVLEtBQUssa0JBQWtCLFVBQVUsV0FBVyxTQUFTLE1BQ2xHLG9CQUNBO0FBQ04sTUFBSSxlQUFlLFNBQVMsR0FBRztBQUMzQixXQUFPLEVBQUUsTUFBTSxzQkFBc0Isc0JBQXNCLE1BQU0sZUFBZSxvQkFBbUI7QUFBQSxFQUN2RztBQUdBLFFBQU0sU0FBUyxvQkFBSSxJQUFHO0FBQ3RCLFdBQVMsSUFBSSxHQUFHLElBQUksZUFBZSxRQUFRLEtBQUs7QUFDNUMsVUFBTSxRQUFRLGVBQWUsSUFBSSxDQUFDO0FBQ2xDLFVBQU0sUUFBUSxlQUFlLENBQUM7QUFDOUIsVUFBTSxPQUFPLE9BQU8sUUFBUSxLQUFLO0FBQ2pDLFFBQUksT0FBTyxPQUFPLE9BQU87QUFDckI7QUFDSixVQUFNLFVBQVUsbUJBQW1CLE1BQU0sbUJBQW1CO0FBQzVELFFBQUksV0FBVyxNQUFNO0FBQ2pCLFlBQU0sY0FBYyxLQUFLLElBQUksV0FBVyxJQUFJLEtBQUssS0FBSyxHQUFHLFdBQVcsSUFBSSxLQUFLLEtBQUssQ0FBQztBQUNuRixZQUFNLFFBQVEsSUFBSSxLQUFLLElBQUksR0FBRyxXQUFXLElBQUk7QUFDN0MsYUFBTyxJQUFJLFVBQVUsT0FBTyxJQUFJLE9BQU8sS0FBSyxLQUFLLEtBQUs7QUFBQSxJQUMxRDtBQUFBLEVBQ0o7QUFDQSxNQUFJLHVCQUF1QixPQUFPLElBQUksbUJBQW1CLEdBQUc7QUFDeEQsV0FBTyxJQUFJLHNCQUFzQixPQUFPLElBQUksbUJBQW1CLEtBQUssS0FBSyxHQUFHO0FBQUEsRUFDaEY7QUFDQSxNQUFJLE9BQU8sU0FBUyxHQUFHO0FBQ25CLFdBQU8sRUFBRSxNQUFNLHNCQUFzQixzQkFBc0IsTUFBTSxlQUFlLG9CQUFtQjtBQUFBLEVBQ3ZHO0FBQ0EsTUFBSSxXQUFXO0FBQ2YsTUFBSSxZQUFZO0FBQ2hCLGFBQVcsQ0FBQyxNQUFNLEtBQUssS0FBSyxPQUFPLFFBQU8sR0FBSTtBQUMxQyxRQUFJLFFBQVEsWUFBWSxRQUFTLEtBQUssSUFBSSxRQUFRLFNBQVMsS0FBSyxRQUFRLFlBQVksUUFBUSxPQUFPLFVBQVc7QUFDMUcsa0JBQVk7QUFDWixpQkFBVztBQUFBLElBQ2Y7QUFBQSxFQUNKO0FBQ0EsU0FBTztBQUFBLElBQ0gsTUFBTTtBQUFBLElBQ047QUFBQSxJQUNBLHFCQUFxQix1QkFBd0IsWUFBWSxRQUFRLG1CQUFtQixRQUFRO0FBQUEsRUFDcEc7QUFDQTtBQUNPLFNBQVMsd0JBQXdCLFFBQVE7QUFDNUMsUUFBTSxFQUFFLGVBQWUsSUFBSSxRQUFRLFVBQVUsY0FBYSxJQUFLO0FBQy9ELFFBQU0sV0FBVyxNQUFNLFFBQVEsUUFBUSxjQUFjLElBQy9DLENBQUMsR0FBRyxJQUFJLElBQUksT0FBTyxlQUFlLElBQUksTUFBTSxFQUFFLE9BQU8sT0FBSyxPQUFPLFNBQVMsQ0FBQyxLQUFLLElBQUksQ0FBQyxFQUFFLElBQUksTUFBTSxDQUFDLENBQUMsRUFBRSxLQUFLLENBQUMsR0FBRyxNQUFNLElBQUksQ0FBQyxJQUN6SCxDQUFBO0FBQ04sTUFBSSxTQUFTLFNBQVMsR0FBRztBQUNyQixVQUFNLFFBQVEsQ0FBQTtBQUNkLGFBQVMsSUFBSSxHQUFHLElBQUksU0FBUyxRQUFRO0FBQ2pDLFlBQU0sS0FBSyxPQUFPLFNBQVMsQ0FBQyxJQUFJLFNBQVMsSUFBSSxDQUFDLENBQUMsQ0FBQztBQUNwRCxVQUFNLGNBQWMsUUFBUSxhQUFhLFFBQVEsT0FBTyxTQUFTLE9BQU8sU0FBUyxLQUFLLE9BQU8sWUFBWSxJQUNuRyxPQUFPLE9BQU8sU0FBUyxJQUN2QjtBQUNOLFVBQU0sYUFBYSxNQUFNLFNBQVMsSUFDNUIsTUFBTSxLQUFLLENBQUMsR0FBRyxNQUFNLElBQUksQ0FBQyxFQUFFLEtBQUssTUFBTSxNQUFNLFNBQVMsQ0FBQyxDQUFDLElBQ3hEO0FBQ04sV0FBTztBQUFBLE1BQ0gsTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsZ0JBQWdCO0FBQUEsTUFDaEIsZUFBZTtBQUFBLE1BQ2YscUJBQXFCLG1CQUFtQixVQUFVO0FBQUEsSUFDOUQ7QUFBQSxFQUNJO0FBQ0EsUUFBTSxVQUFVLG9CQUFvQixRQUFRO0FBQzVDLE1BQUksUUFBUSxhQUFhLFFBQVEsT0FBTyxTQUFTLE9BQU8sU0FBUyxLQUFLLE9BQU8sWUFBWSxHQUFHO0FBQ3hGLFVBQU0sTUFBTSxPQUFPLE9BQU8sU0FBUztBQUNuQyxXQUFPO0FBQUEsTUFDSCxNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixnQkFBZ0IsQ0FBQTtBQUFBLE1BQ2hCLGVBQWUsUUFBUTtBQUFBLE1BQ3ZCLHFCQUFxQixtQkFBbUIsR0FBRztBQUFBLElBQ3ZEO0FBQUEsRUFDSTtBQUNBLE1BQUksUUFBUSxRQUFRLE1BQU07QUFDdEIsV0FBTztBQUFBLE1BQ0gsTUFBTSxRQUFRO0FBQUEsTUFDZCxRQUFRO0FBQUEsTUFDUixnQkFBZ0IsQ0FBQTtBQUFBLE1BQ2hCLGVBQWUsUUFBUTtBQUFBLE1BQ3ZCLHFCQUFxQixRQUFRO0FBQUEsSUFDekM7QUFBQSxFQUNJO0FBQ0EsUUFBTSxTQUFTLFFBQVEsYUFBYSxJQUFJLFlBQVc7QUFDbkQsUUFBTSxtQkFBbUIsMkJBQTJCLEtBQUssS0FBSztBQUM5RCxRQUFNLGdCQUFnQiwyQkFBMkIsS0FBSyxLQUFLO0FBQzNELFFBQU0sMkJBQTJCLDREQUE0RCxLQUFLLEtBQUs7QUFDdkcsUUFBTSx1QkFBdUIsNkVBQTZFLEtBQUssWUFBWTtBQUMzSCxRQUFNLGtCQUFrQiwwQ0FBMEMsS0FBSyxZQUFZO0FBQ25GLFFBQU0sVUFBVSxpQkFBa0IsQ0FBQyxvQkFBb0IsQ0FBQyw2QkFBNkIsd0JBQXlCLENBQUMsbUJBQW1CLG1CQUFtQixLQUFLLFlBQVk7QUFDdEssUUFBTSxhQUFhLG9CQUNYLENBQUMsaUJBQWlCLENBQUMsNkJBQTZCLG1CQUFvQiwrQkFBK0IsS0FBSyxZQUFZLEtBQUssQ0FBQyw0QkFBNEIsS0FBSyxZQUFZLEtBQUssQ0FBQztBQUNyTCxRQUFNLFlBQVksaUJBQWlCLFFBQVEsZ0JBQWdCLElBQ3JELGdCQUNBLFFBQVEsY0FBYyxTQUFTLElBQzNCLFFBQVEsY0FBYyxRQUFRLGNBQWMsU0FBUyxDQUFDLElBQ3REO0FBQ1YsUUFBTSxZQUFZLGFBQWEsUUFBUSxLQUFLLElBQUssWUFBWSxJQUFLLElBQUksQ0FBQyxJQUFJO0FBQzNFLFFBQU0sbUJBQW1CLGFBQWEsUUFBUSwyQkFBMkIsU0FBUztBQUNsRixNQUFJLFlBQVksb0JBQXFCLGFBQWEsUUFBUSxhQUFhLEtBQU07QUFDekUsV0FBTztBQUFBLE1BQ0gsTUFBTSxtQkFBbUIsc0JBQXNCO0FBQUEsTUFDL0MsUUFBUTtBQUFBLE1BQ1IsZ0JBQWdCLENBQUE7QUFBQSxNQUNoQixlQUFlLFFBQVE7QUFBQSxNQUN2QixxQkFBcUI7QUFBQSxJQUNqQztBQUFBLEVBQ0k7QUFDQSxNQUFJLGNBQWUsYUFBYSxRQUFRLFlBQVksTUFBTSxDQUFDLDRCQUE0QixLQUFLLFlBQVksR0FBSTtBQUN4RyxXQUFPO0FBQUEsTUFDSCxNQUFNLG1CQUFtQixzQkFBc0IsWUFBWSxNQUFNO0FBQUEsTUFDakUsUUFBUTtBQUFBLE1BQ1IsZ0JBQWdCLENBQUE7QUFBQSxNQUNoQixlQUFlLFFBQVE7QUFBQSxNQUN2QixxQkFBcUI7QUFBQSxJQUNqQztBQUFBLEVBQ0k7QUFHQSxTQUFPO0FBQUEsSUFDSCxNQUFNO0FBQUEsSUFDTixRQUFRO0FBQUEsSUFDUixnQkFBZ0IsQ0FBQTtBQUFBLElBQ2hCLGVBQWUsUUFBUTtBQUFBLElBQ3ZCLHFCQUFxQjtBQUFBLEVBQzdCO0FBQ0E7QUFNQSxTQUFTLHFCQUFxQixTQUFTLFdBQVcsVUFBVTtBQUV4RCxNQUFJLFNBQVMsV0FBVztBQUNwQixXQUFPO0FBQ1gsUUFBTSxXQUFXLFNBQVM7QUFDMUIsTUFBSSxDQUFDLFlBQVksU0FBUyxTQUFTO0FBQy9CLFdBQU87QUFDWCxRQUFNLFdBQVcsS0FBSyxJQUFJLEtBQUssU0FBUyxPQUFPLElBQUk7QUFDbkQsUUFBTSxXQUFXLEtBQUssSUFBSSxTQUFTLE9BQU8sTUFBTSxTQUFTLE9BQU8sR0FBRztBQUNuRSxNQUFJLGNBQWMsTUFBTTtBQUNwQixVQUFNQSxjQUFhLFNBQVMsT0FBTyxPQUFLLElBQUksV0FBVyxZQUFZLElBQUksV0FBVyxRQUFRO0FBQzFGLFFBQUksQ0FBQ0EsWUFBVztBQUNaLGFBQU87QUFDWCxXQUFPQSxZQUFXLE9BQU8sQ0FBQyxNQUFNLE1BQU8sS0FBSyxJQUFLLElBQUksVUFBVyxTQUFTLElBQUksSUFBSSxLQUFLLElBQUssT0FBTyxVQUFXLFNBQVMsSUFBSSxJQUFJLElBQUksTUFBT0EsWUFBVyxDQUFDLENBQUM7QUFBQSxFQUMxSjtBQUNBLFFBQU0sYUFBYSxTQUFTLE9BQU8sT0FBSyxVQUFVLEtBQUssWUFBWSxVQUFVLEtBQUssUUFBUTtBQUMxRixNQUFJLENBQUMsV0FBVztBQUNaLFdBQU87QUFDWCxTQUFPLFdBQVcsT0FBTyxDQUFDLE1BQU0sTUFBTyxLQUFLLElBQUssVUFBVSxJQUFLLFNBQVMsSUFBSSxJQUFJLEtBQUssSUFBSyxVQUFVLE9BQVEsU0FBUyxJQUFJLElBQUksSUFBSSxNQUFPLFdBQVcsQ0FBQyxDQUFDO0FBQzFKO0FBQ08sU0FBUyxXQUFXLFNBQVMsVUFBVTtBQUMxQyxNQUFJLFNBQVMsZUFBZSxTQUFTLEdBQUc7QUFDcEMsVUFBTSxPQUFPLFNBQVMsZUFBZSxLQUFLLE9BQUssSUFBSSxVQUFVLElBQUk7QUFDakUsV0FBTyxRQUFRO0FBQUEsRUFDbkI7QUFDQSxRQUFNLGVBQWUscUJBQXFCLFNBQVMsTUFBTSxRQUFRO0FBQ2pFLE1BQUksZ0JBQWdCO0FBQ2hCLFdBQU87QUFDWCxRQUFNLFVBQVUsVUFBVSxTQUFTO0FBQ25DLE1BQUksU0FBUyx1QkFBdUIsbUJBQW1CLFNBQVMsSUFBSSxHQUFHO0FBQ25FLFdBQU8sc0JBQXNCLE9BQU87QUFBQSxFQUN4QztBQUNBLFNBQU8sT0FBTyxPQUFPO0FBQ3pCO0FBQ08sU0FBUyxhQUFhLFNBQVMsVUFBVTtBQUM1QyxNQUFJLFNBQVMsZUFBZSxTQUFTLEdBQUc7QUFDcEMsYUFBUyxJQUFJLFNBQVMsZUFBZSxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDMUQsVUFBSSxTQUFTLGVBQWUsQ0FBQyxJQUFJLFVBQVU7QUFDdkMsZUFBTyxTQUFTLGVBQWUsQ0FBQztBQUFBLElBQ3hDO0FBQ0EsV0FBTztBQUFBLEVBQ1g7QUFDQSxRQUFNLGVBQWUscUJBQXFCLFNBQVMsUUFBUSxRQUFRO0FBQ25FLE1BQUksZ0JBQWdCO0FBQ2hCLFdBQU87QUFDWCxRQUFNLFVBQVUsVUFBVSxTQUFTO0FBQ25DLE1BQUksV0FBVztBQUNYLFdBQU87QUFDWCxNQUFJLFNBQVMsdUJBQXVCLG1CQUFtQixTQUFTLElBQUksR0FBRztBQUNuRSxVQUFNLFVBQVUsc0JBQXNCLE9BQU87QUFDN0MsV0FBTyxVQUFVLFVBQVUsT0FBTyxVQUFVLE9BQU8sT0FBTztBQUFBLEVBQzlEO0FBQ0EsU0FBTyxPQUFPLE9BQU87QUFDekI7QUFDTyxTQUFTLFdBQVcsU0FBUyxVQUFVO0FBQzFDLFFBQU0sU0FBUyxVQUFVO0FBQ3pCLE1BQUksU0FBUyxlQUFlLFNBQVMsR0FBRztBQUNwQyxVQUFNLFFBQVEsU0FBUyxlQUFlLE9BQU8sT0FBSyxJQUFJLFVBQVUsSUFBSTtBQUNwRSxRQUFJLENBQUMsTUFBTTtBQUNQLGFBQU87QUFDWCxXQUFPLE1BQU0sT0FBTyxDQUFDLE1BQU0sTUFBTyxLQUFLLElBQUksSUFBSSxNQUFNLElBQUksS0FBSyxJQUFJLE9BQU8sTUFBTSxJQUFJLElBQUksTUFBTyxNQUFNLENBQUMsQ0FBQztBQUFBLEVBQzFHO0FBQ0EsTUFBSSxTQUFTLFdBQVcsZ0JBQWdCLFNBQVMsaUJBQWlCLFNBQVMsY0FBYyxVQUFVLEdBQUc7QUFDbEcsVUFBTSxRQUFRLFNBQVMsY0FBYyxPQUFPLE9BQUssSUFBSSxVQUFVLFFBQVEsS0FBSyxVQUFVLElBQUk7QUFDMUYsUUFBSSxNQUFNLFNBQVMsR0FBRztBQUNsQixhQUFPLE1BQU0sT0FBTyxDQUFDLE1BQU0sTUFBTyxLQUFLLElBQUksSUFBSSxNQUFNLElBQUksS0FBSyxJQUFJLE9BQU8sTUFBTSxJQUFJLElBQUksTUFBTyxNQUFNLENBQUMsQ0FBQztBQUFBLElBQzFHO0FBQUEsRUFDSjtBQUNBLFFBQU0sWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU8sVUFBVSxPQUFRLFNBQVMsSUFBSSxDQUFDO0FBQzFFLFFBQU0sZUFBZSxVQUFVLFlBQVksU0FBUztBQUNwRCxNQUFJLGdCQUFnQjtBQUNoQixXQUFPO0FBQ1gsTUFBSSxTQUFTLHVCQUF1QixtQkFBbUIsU0FBUyxJQUFJLEdBQUc7QUFDbkUsVUFBTSxVQUFVLHNCQUFzQixZQUFZO0FBQ2xELFdBQU8sVUFBVSxVQUFVLE9BQU8sVUFBVSxPQUFPLFlBQVk7QUFBQSxFQUNuRTtBQUNBLFNBQU8sT0FBTyxZQUFZO0FBQzlCO0FBS08sU0FBUyxtQkFBbUIsUUFBUSxNQUFNLEtBQUssWUFBWTtBQUM5RCxNQUFJLFVBQVUsS0FBSyxjQUFjLEtBQUssUUFBUTtBQUMxQyxXQUFPO0FBQ1gsUUFBTSxrQkFBa0IsT0FBTyxRQUFRLE9BQU8sU0FBUyxHQUFHLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxHQUFHLEdBQUcsR0FBRyxDQUFDLElBQUk7QUFDOUYsUUFBTSxnQkFBZ0IsS0FBSyxJQUFJLE9BQU8saUJBQWlCLEVBQUU7QUFDekQsUUFBTSxPQUFPLFVBQVUsSUFBSSxnQkFBZ0I7QUFDM0MsUUFBTSxZQUFZLE1BQU0sT0FBTyxhQUFhO0FBQzVDLFNBQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFlBQVksQ0FBQyxDQUFDO0FBQ2hEO0FBQ0EsU0FBUyxxQkFBcUIsUUFBUSxZQUFZLG1CQUFtQixJQUFJO0FBQ3JFLE1BQUksVUFBVSxLQUFLLGNBQWM7QUFDN0IsV0FBTyxLQUFLO0FBQ2hCLFFBQU0sYUFBYSxjQUFjLEtBQUssb0JBQW9CLEtBQUs7QUFDL0QsUUFBTSxrQkFBa0IsS0FBSyxLQUFLLE1BQU0sYUFBYSxTQUFTLEVBQUUsSUFBSTtBQUNwRSxTQUFPLEtBQUssSUFBSSxLQUFLLEdBQUcsS0FBSyxJQUFJLEtBQUssR0FBRyxlQUFlLENBQUM7QUFDN0Q7QUFDQSxTQUFTLG1CQUFtQixTQUFTLElBQUk7QUFDckMsTUFBSSxDQUFDLFNBQVMsTUFBTTtBQUNoQixXQUFPO0FBQ1gsUUFBTSxXQUFXLFFBQVEsS0FDcEIsT0FBTyxPQUFLLEtBQUssRUFBRSxjQUFjLEtBQUssRUFDdEMsSUFBSSxtQkFBbUIsRUFDdkIsT0FBTyxPQUFLLEVBQUUsU0FBUyxLQUFLLEVBQUUsT0FBTyxDQUFDO0FBQzNDLE1BQUksQ0FBQyxTQUFTO0FBQ1YsV0FBTztBQUdYLFFBQU0sU0FBUyxLQUFLLElBQUksU0FBUyxPQUFPLE9BQUssRUFBRSxRQUFRLENBQUMsSUFBSTtBQUM1RCxRQUFNLE9BQU8sT0FBTyxTQUFTLElBQUksU0FBUztBQUUxQyxRQUFNLE9BQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLE9BQUssRUFBRSxNQUFNLENBQUM7QUFDaEQsUUFBTSxPQUFPLEtBQUssT0FBTyxPQUFLLEVBQUUsVUFBVSxPQUFPLElBQUk7QUFDckQsUUFBTSxPQUFPLEtBQUssU0FBUyxJQUFJLE9BQU87QUFFdEMsUUFBTSxVQUFVLEtBQUssT0FBTyxPQUFLLEVBQUUsT0FBTyxRQUFRLE9BQU8sRUFBRSxHQUFHLEtBQUssQ0FBQztBQUNwRSxRQUFNLFdBQVcsUUFBUSxTQUFTLElBQUksVUFBVTtBQUNoRCxRQUFNLFlBQVksS0FBSyxJQUFJLEdBQUcsU0FBUyxJQUFJLE9BQUssRUFBRSxNQUFNLENBQUM7QUFDekQsUUFBTSxlQUFlLFNBQVMsT0FBTyxPQUFLLEtBQUssSUFBSSxFQUFFLFNBQVMsU0FBUyxJQUFJLElBQUk7QUFDL0UsUUFBTSxXQUFXLEtBQUssSUFBSSxHQUFHLGFBQWEsSUFBSSxPQUFLLEVBQUUsSUFBSSxDQUFDO0FBQzFELFFBQU0sVUFBVSxLQUFLLElBQUksR0FBRyxhQUFhLElBQUksT0FBSyxFQUFFLElBQUksQ0FBQztBQUN6RCxRQUFNLE9BQU8sYUFDUixJQUFJLE9BQU0sRUFBRSxPQUFPLFFBQVEsT0FBTyxTQUFTLE9BQU8sRUFBRSxHQUFHLENBQUMsSUFBSSxPQUFPLEVBQUUsR0FBRyxJQUFJLElBQUssRUFDakYsT0FBTyxDQUFDLE1BQU0sS0FBSyxJQUFJO0FBQzVCLFFBQU0sU0FBUyxLQUFLLFNBQVMsS0FBSyxJQUFJLEdBQUcsSUFBSSxJQUFJO0FBRWpELFFBQU0sV0FBVyxhQUFhLE9BQU8sT0FBSyxFQUFFLFNBQVMsUUFBUTtBQUM3RCxRQUFNLGNBQWMsU0FDZixJQUFJLE9BQU0sRUFBRSxPQUFPLFFBQVEsT0FBTyxTQUFTLE9BQU8sRUFBRSxHQUFHLENBQUMsSUFBSSxPQUFPLEVBQUUsR0FBRyxJQUFJLElBQUssRUFDakYsT0FBTyxDQUFDLE1BQU0sS0FBSyxJQUFJO0FBQzVCLFFBQU0sVUFBVSxZQUFZLFNBQVMsS0FBSyxJQUFJLEdBQUcsV0FBVyxJQUFJO0FBQ2hFLFNBQU8sRUFBRSxRQUFRLE9BQU8sU0FBUyxHQUFHLFVBQVUsU0FBUyxTQUFTLFFBQVEsYUFBWTtBQUN4RjtBQU9PLFNBQVMsNkJBQTZCLFVBQVUsWUFBWSxVQUFVLENBQUEsR0FBSTtBQUM3RSxNQUFJLENBQUMsWUFBWSxTQUFTLFdBQVc7QUFDakMsV0FBTztBQUNYLFFBQU0sUUFBUSxjQUFjLFVBQVU7QUFDdEMsUUFBTSxFQUFFLElBQUksR0FBRSxJQUFLO0FBQ25CLFFBQU0sUUFBUSxXQUFXLFFBQVEsS0FBSztBQUN0QyxNQUFJLFlBQVk7QUFDaEIsTUFBSSxTQUFTO0FBQ2IsV0FBUyxJQUFJLEdBQUcsSUFBSSxTQUFTLFFBQVEsS0FBSztBQUN0QyxVQUFNLFlBQVksbUJBQW1CLFNBQVMsQ0FBQyxHQUFHLEVBQUU7QUFDcEQsUUFBSSxXQUFXO0FBQ1gsa0JBQVk7QUFDWixlQUFTO0FBQ1Q7QUFBQSxJQUNKO0FBQUEsRUFDSjtBQUNBLE1BQUksQ0FBQztBQUNELFdBQU87QUFDWCxNQUFJLE9BQU87QUFDWCxNQUFJO0FBQ0osV0FBUyxJQUFJLFlBQVksR0FBRyxJQUFJLFNBQVMsUUFBUSxLQUFLO0FBQ2xELFVBQU0sWUFBWSxtQkFBbUIsU0FBUyxDQUFDLEdBQUcsRUFBRTtBQUNwRCxRQUFJLFdBQVc7QUFDWCxhQUFPO0FBQ1Asb0JBQWMsU0FBUyxDQUFDO0FBQ3hCO0FBQUEsSUFDSjtBQUFBLEVBQ0o7QUFDQSxRQUFNLFdBQVcsd0JBQXdCO0FBQUEsSUFDckMsYUFBYSxRQUFRO0FBQUEsSUFDckIsY0FBYyxRQUFRO0FBQUEsSUFDdEIsUUFBUSxRQUFRO0FBQUEsSUFDaEI7QUFBQSxJQUNBLGVBQWUsT0FBTztBQUFBLEVBQzlCLENBQUs7QUFDRCxRQUFNLFNBQVMsUUFBUSxPQUFPLEtBQUssSUFBRztBQUN0QyxRQUFNLFVBQVUsWUFBWSxTQUFTLFNBQVMsR0FBRyxNQUFNLE1BQU07QUFDN0QsUUFBTSxjQUFjLGNBQWMsWUFBWSxZQUFZLE1BQU0sU0FBUyxTQUFTLEdBQUcsSUFBSSxJQUFJO0FBQzdGLFFBQU0sT0FBTyxDQUFDLFFBQVEsTUFBTSxXQUFXLHVCQUF1QixVQUFVO0FBQUEsSUFDcEUsUUFBUSxPQUFPLE1BQU07QUFBQSxJQUNyQixNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxJQUFJLENBQUM7QUFBQSxJQUNsQztBQUFBLElBQ0EsU0FBUyxTQUFTO0FBQUEsSUFDbEI7QUFBQSxJQUNBLFFBQVE7QUFBQSxJQUNSLFVBQVUsU0FBUztBQUFBLElBQ25CLFlBQVksU0FBUztBQUFBLElBQ3JCO0FBQUEsRUFDUjtBQUVJLE1BQUksVUFBVSxVQUFVO0FBQ3BCLFVBQU0sSUFBSSxXQUFXLE9BQU8sUUFBUSxRQUFRO0FBQzVDLFdBQU8sS0FBSyxHQUFHLElBQUksOEJBQThCLENBQUMsU0FBUyxFQUFFLHFDQUFxQztBQUFBLEVBQ3RHO0FBSUEsTUFBSSxXQUFXLFFBQVEsVUFBVSxJQUFJO0FBQ2pDLFVBQU0sY0FBYyxPQUFPLFdBQVcsUUFBUSxPQUFPLFdBQVc7QUFDaEUsVUFBTSxnQkFBZ0IsY0FBYyxPQUFPLGFBQWEsT0FBTyxRQUFRLFFBQVE7QUFDL0UsVUFBTSxZQUFZLGlCQUFpQixRQUFRLE9BQU8sU0FBUyxpQkFBaUIsT0FBTyxTQUFTO0FBQzVGLFVBQU0sSUFBSSxpQkFBaUIsUUFBUSxhQUFhLE9BQU8sZ0JBQWdCLE9BQU87QUFDOUUsV0FBTyxLQUFLLEdBQUcsSUFBSSxJQUFJLE9BQU8sU0FDeEIsVUFBVSxPQUFPLGtEQUFrRCxDQUFDLFNBQVMsRUFBRSwwREFDL0UsVUFBVSxPQUFPLGtEQUFrRCxDQUFDLFNBQVMsRUFBRSw4QkFBOEI7QUFBQSxFQUN2SDtBQUNBLE1BQUksV0FBVyxRQUFRLFVBQVUsSUFBSTtBQUNqQyxVQUFNQyxXQUFVLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLE9BQU8sUUFBUSxDQUFDO0FBQzFELFdBQU8sS0FBSyxPQUFPLFFBQVFBLFVBQVMsV0FBVyxPQUFPLDJDQUEyQyxPQUFPLE1BQU0sU0FBU0EsUUFBTyw2QkFBNkI7QUFBQSxFQUMvSjtBQUVBLE1BQUksUUFBUSxLQUFLLFNBQVMsS0FBSyxPQUFPLFNBQVMsS0FBSyxTQUFTLFNBQVMsZUFBZSxRQUFRLGVBQWUsS0FBSztBQUM3RyxVQUFNLGVBQWUsS0FBSztBQUMxQixVQUFNLGFBQWEsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxPQUFPLENBQUM7QUFDMUQsV0FBTyxLQUFLLGNBQWMsWUFBWSxxQkFBcUIsT0FBTyxNQUFNLCtEQUErRCxLQUFLLE1BQU0sZ0JBQWdCLFlBQVksU0FBUyxVQUFVLDRCQUE0QjtBQUFBLEVBQ2pPO0FBRUEsUUFBTSxrQkFBa0IsT0FBTyxXQUFXLE9BQU8sT0FBTyxVQUFVLFFBQVEsT0FBTyxVQUFVO0FBQzNGLFFBQU0sZ0JBQWdCLFFBQVEsUUFDdkIsS0FBSyxJQUFJLEtBQUssU0FBUyxPQUFPLE1BQU0sSUFBSSxRQUN4QyxLQUFLLFdBQVcsT0FDZixLQUFLLFVBQVUsUUFBUSxLQUFLLFVBQVU7QUFDOUMsTUFBSSxtQkFBbUIsZUFBZTtBQUNsQyxVQUFNLE9BQU8sYUFBYSxPQUFPLFFBQVEsUUFBUTtBQUNqRCxVQUFNLFlBQVksUUFBUSxRQUFRLE9BQU8sU0FBUyxRQUFRLE9BQU8sU0FBUztBQUMxRSxRQUFJLFFBQVEsUUFBUSxhQUFhLE1BQU07QUFDbkMsYUFBTyxLQUFLLE1BQU0sSUFBSSx1Q0FBdUMsRUFBRSxhQUFhLE9BQU8sTUFBTSxpQkFBaUIsSUFBSSxTQUFTLEVBQUUsZ0RBQWdEO0FBQUEsSUFDN0s7QUFBQSxFQUNKO0FBRUEsUUFBTSxZQUFZLE9BQU8sYUFBYSxNQUFNLE9BQUssRUFBRSxRQUFRLEVBQUU7QUFDN0QsUUFBTSxvQkFBb0IsT0FBTyxhQUFhLE1BQU0sT0FBSyxFQUFFLFFBQVEsRUFBRTtBQUNyRSxRQUFNLG9CQUFvQixPQUFPLFlBQVksT0FBTyxPQUFPLFdBQVcsUUFBUSxPQUFPLFdBQVc7QUFDaEcsUUFBTSxpQkFBaUIsT0FBTyxZQUFZLEtBQUs7QUFDL0MsUUFBTSxnQkFBZ0IsVUFBVSxpQkFDekIsYUFBYyxxQkFBcUIsT0FBTyxXQUFXLEtBQUssSUFBSSxJQUFJLEtBQUssQ0FBQyxJQUN6RSxVQUFVLG9CQUNMLGFBQWMsT0FBTyxZQUFZLE1BQU0sb0JBQ3ZDLGFBQWEsa0JBQW1CLHFCQUFxQjtBQUNoRSxNQUFJLGVBQWU7QUFDZixVQUFNLGFBQWEsV0FBVyxPQUFPLFFBQVEsUUFBUTtBQUNyRCxRQUFJLGNBQWMsTUFBTTtBQUNwQixZQUFNLFdBQVcsT0FBTyxXQUFXO0FBQ25DLGFBQU8sS0FBSyxPQUFPLFFBQVEsVUFBVSw0Q0FBNEMsT0FBTyxNQUFNLG9CQUFvQixRQUFRLDJCQUEyQjtBQUFBLElBQ3pKO0FBQ0EsVUFBTSxhQUFhLGFBQWEsT0FBTyxVQUFVLE9BQU87QUFDeEQsVUFBTSxVQUFVLG1CQUFtQixPQUFPLFFBQVEsT0FBTyxVQUFVLE9BQU8sU0FBUyxVQUFVO0FBRTdGLFVBQU0saUJBQWlCLEtBQUssSUFBSSxHQUFHLFlBQVksT0FBTyxLQUFLLElBQUksRUFBRTtBQUNqRSxRQUFJLFdBQVcsa0JBQWtCLE9BQU8sWUFBWSxLQUFLLEtBQUssYUFBYSxLQUFLO0FBQzVFLFlBQU0sZ0JBQWdCLE9BQU8sS0FBSyxLQUFLLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLEdBQUcsS0FBSyxJQUFJLElBQUksT0FBTyxDQUFDLENBQUM7QUFDM0YsWUFBTUMsU0FBUSxPQUFPLGFBQWEsT0FBTyxNQUFNO0FBQy9DLFlBQU0sWUFBWSxVQUFVLEtBQ3RCLGFBQWEsT0FBTyxNQUFNLFNBQVMsT0FBTyxRQUFRLFdBQVdBLE1BQUssU0FBUyxVQUFVLDRCQUE0QixhQUFhLCtCQUErQixLQUFLLElBQUksR0FBRyxPQUFPLENBQUMsWUFDakwsYUFBYSxPQUFPLE1BQU0sU0FBUyxPQUFPLFFBQVEsV0FBV0EsTUFBSyxTQUFTLFVBQVUsNkJBQTZCLGFBQWE7QUFDckksYUFBTyxLQUFLLFlBQVksZUFBZSxXQUFXLE9BQU87QUFBQSxJQUM3RDtBQUVBLFVBQU0sU0FBUyxxQkFBcUIsT0FBTyxRQUFRLFlBQVksZ0JBQWdCLEVBQUU7QUFDakYsVUFBTUMsUUFBTyxPQUFPLFdBQVcsUUFBUSxPQUFPLFdBQVcsSUFBSSxJQUFJO0FBQ2pFLFVBQU1GLFdBQVUsS0FBSyxJQUFJLFFBQVEsS0FBSyxJQUFJLE9BQU8sV0FBV0UsT0FBTSxLQUFLLENBQUMsQ0FBQztBQUN6RSxVQUFNLFFBQVEsT0FBTyxhQUFhLE9BQU8sTUFBTTtBQUMvQyxVQUFNLE1BQU0sS0FBSyxNQUFNLFlBQVksR0FBRztBQUN0QyxXQUFPLEtBQUssT0FBTyxRQUFRRixVQUFTLHlCQUF5QixVQUFVLFNBQVMsS0FBSyxVQUFVLEdBQUcsMENBQTBDLE9BQU8sTUFBTSxTQUFTQSxRQUFPLHlCQUF5QixPQUFPO0FBQUEsRUFDN007QUFFQSxNQUFJLE9BQU8sWUFBWSxNQUFNLENBQUMsbUJBQW1CO0FBQzdDLFVBQU1BLFdBQVUsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksT0FBTyxVQUFVLENBQUMsQ0FBQztBQUM3RCxXQUFPLEtBQUssT0FBTyxRQUFRQSxVQUFTLDBCQUEwQixPQUFPLFFBQVEsMEJBQTBCLEVBQUUsMEJBQTBCLE9BQU8sTUFBTSx1Q0FBdUNBLFFBQU8sU0FBUztBQUFBLEVBQzNNO0FBQ0EsTUFBSSxPQUFPLFdBQVcsSUFBSTtBQUN0QixVQUFNQSxXQUFVLEtBQUssSUFBSSxJQUFJLE9BQU8sV0FBVyxDQUFDO0FBQ2hELFdBQU8sS0FBSyxPQUFPLFFBQVFBLFVBQVMscUJBQXFCLE9BQU8sTUFBTSxTQUFTLE9BQU8sUUFBUSxtQkFBbUIsRUFBRSxJQUFJLEVBQUUsNkJBQTZCQSxRQUFPLGdCQUFnQjtBQUFBLEVBQ2pMO0FBQ0EsUUFBTSxPQUFPLE9BQU8sV0FBVyxRQUFRLE9BQU8sV0FBVyxJQUFJLElBQUk7QUFDakUsUUFBTSxVQUFVLEtBQUssSUFBSSxJQUFJLE9BQU8sV0FBVyxJQUFJO0FBQ25ELFFBQU0sVUFBVSxPQUFPLFdBQVcsT0FBTyxTQUFTLE9BQU8sT0FBTyxNQUFNO0FBQ3RFLFNBQU8sS0FBSyxPQUFPLFFBQVEsU0FBUyxpQkFBaUIsT0FBTyxNQUFNLFNBQVMsT0FBTyxRQUFRLEdBQUcsT0FBTyw0QkFBNEIsT0FBTyxRQUFRO0FBQ25KO0FBUU8sU0FBUywwQkFBMEIsZ0JBQWdCLFVBQVUsSUFBSTtBQUNwRSxNQUFJLENBQUMsa0JBQWtCLGVBQWUsV0FBVztBQUM3QyxXQUFPO0FBQ1gsUUFBTSxLQUFLLFFBQVEsTUFBTTtBQUN6QixRQUFNLEtBQUssUUFBUSxNQUFNO0FBQ3pCLFFBQU0sUUFBUSxXQUFXLFFBQVEsS0FBSztBQUN0QyxRQUFNLFNBQVMsZUFDVixJQUFJLFFBQU07QUFBQSxJQUNYLFFBQVEsT0FBTyxPQUFPLEVBQUUsTUFBTSxLQUFLLENBQUM7QUFBQSxJQUNwQyxNQUFNLEtBQUssTUFBTSxPQUFPLEVBQUUsSUFBSSxLQUFLLENBQUM7QUFBQSxJQUNwQyxLQUFLLEVBQUUsT0FBTyxRQUFRLEVBQUUsUUFBUSxNQUFNLE9BQU8sU0FBUyxPQUFPLEVBQUUsR0FBRyxDQUFDLElBQUksT0FBTyxFQUFFLEdBQUcsSUFBSTtBQUFBLEVBQy9GLEVBQU0sRUFDRyxPQUFPLE9BQUssRUFBRSxTQUFTLEtBQUssRUFBRSxPQUFPLENBQUM7QUFDM0MsUUFBTSxPQUFPLE9BQU8sT0FBTyxDQUFDLE1BQU0sRUFBRSxPQUFPLElBQUk7QUFDL0MsTUFBSSxDQUFDLEtBQUssVUFBVSxLQUFLLFdBQVcsT0FBTztBQUN2QyxXQUFPO0FBQ1gsUUFBTSxRQUFRLEtBQUssQ0FBQztBQUNwQixRQUFNLE9BQU8sS0FBSyxLQUFLLFNBQVMsQ0FBQztBQUVqQyxRQUFNLGlCQUFpQixLQUFLLE9BQU8sT0FBSyxLQUFLLElBQUksRUFBRSxTQUFTLEtBQUssTUFBTSxJQUFJLElBQUk7QUFDL0UsUUFBTSxjQUFjLGVBQWUsQ0FBQztBQUNwQyxRQUFNLFVBQVUsZUFBZSxVQUFVLElBQUksWUFBWSxNQUFNLEtBQUssTUFBTTtBQUMxRSxRQUFNLFVBQVUsZUFBZSxVQUFVLElBQUksWUFBWSxPQUFPLEtBQUssT0FBTztBQUM1RSxRQUFNLFdBQVcsd0JBQXdCO0FBQUEsSUFDckMsYUFBYSxRQUFRO0FBQUEsSUFDckIsY0FBYyxRQUFRO0FBQUEsSUFDdEIsUUFBUSxRQUFRO0FBQUEsSUFDaEIsVUFBVSxRQUFRO0FBQUEsSUFDbEIsZUFBZSxLQUFLO0FBQUEsRUFDNUIsQ0FBSztBQUNELFFBQU0sT0FBTyxDQUFDLFFBQVEsTUFBTSxlQUFlO0FBQUEsSUFDdkMsUUFBUSxPQUFPLE1BQU07QUFBQSxJQUNyQixNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxJQUFJLENBQUM7QUFBQSxJQUNsQztBQUFBLElBQ0EsU0FBUyxLQUFLO0FBQUEsSUFDZDtBQUFBLElBQ0EsUUFBUTtBQUFBLElBQ1IsVUFBVSxTQUFTO0FBQUEsSUFDbkIsWUFBWSxTQUFTO0FBQUEsRUFDN0I7QUFFSSxNQUFJLEtBQUssV0FBVyxLQUFLLE1BQU0sT0FBTyxLQUFLLE1BQU0sUUFBUSxNQUFNLFVBQVUsVUFBVTtBQUMvRSxVQUFNLFFBQVEsV0FBVyxNQUFNLFFBQVEsUUFBUTtBQUMvQyxRQUFJLFNBQVMsTUFBTTtBQUNmLFlBQU0sVUFBVSxtQkFBbUIsTUFBTSxRQUFRLE1BQU0sTUFBTSxNQUFNLEtBQUssS0FBSztBQUM3RSxVQUFJLFdBQVcsSUFBSTtBQUNmLGNBQU0sVUFBVSxPQUFPLEtBQUssS0FBSyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksSUFBSSxPQUFPLENBQUM7QUFDbkUsZUFBTyxLQUFLLE9BQU8sU0FBUyx1QkFBdUIsTUFBTSxNQUFNLFNBQVMsTUFBTSxJQUFJLFVBQVUsTUFBTSxHQUFHLHFCQUFxQixLQUFLLFNBQVMsT0FBTyxPQUFPO0FBQUEsTUFDMUo7QUFBQSxJQUNKO0FBQUEsRUFDSjtBQUlBLE1BQUksS0FBSyxPQUFPLElBQUk7QUFDaEIsVUFBTSx5QkFBeUIsS0FBSyxTQUFTLEtBQUssS0FBSyxLQUFLLFFBQVEsS0FBSyxlQUFlLFdBQVc7QUFDbkcsUUFBSSx3QkFBd0I7QUFDeEIsYUFBTyxLQUFLLEtBQUssUUFBUSxJQUFJLGdDQUFnQyxLQUFLLElBQUksT0FBTyxFQUFFLGFBQWEsS0FBSyxNQUFNLGVBQWUsRUFBRSxnQkFBZ0I7QUFBQSxJQUM1STtBQUNBLFVBQU0sT0FBTyxhQUFhLEtBQUssUUFBUSxRQUFRO0FBQy9DLFVBQU0sWUFBWSxRQUFRLFFBQVEsS0FBSyxTQUFTLFFBQVEsS0FBSyxTQUFTO0FBQ3RFLFFBQUksUUFBUSxRQUFRLGFBQWEsTUFBTTtBQUNuQyxhQUFPLEtBQUssTUFBTSxJQUFJLHNCQUFzQixLQUFLLElBQUksTUFBTSxFQUFFLDhCQUE4QixJQUFJLFNBQVMsRUFBRSxtQ0FBbUM7QUFBQSxJQUNqSjtBQUNBLFdBQU8sS0FBSyxLQUFLLFFBQVEsSUFBSSxVQUFVLEtBQUssTUFBTSxxQ0FBcUMsRUFBRSxnQkFBZ0I7QUFBQSxFQUM3RztBQUVBLE1BQUksZUFBZSxVQUFVLEtBQUssS0FBSyxPQUFPLEtBQUssS0FBSyxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2hGLFVBQU0sT0FBTyxhQUFhLEtBQUssUUFBUSxRQUFRO0FBQy9DLFVBQU0sWUFBWSxRQUFRLFFBQVEsS0FBSyxTQUFTLFFBQVEsS0FBSyxTQUFTO0FBQ3RFLFFBQUksUUFBUSxRQUFRLGFBQWEsTUFBTTtBQUNuQyxZQUFNLFVBQVUsS0FBSyxJQUFJLElBQUksS0FBSyxDQUFDO0FBQ25DLGFBQU8sS0FBSyxNQUFNLFNBQVMsNEJBQTRCLE9BQU8sd0NBQXdDLElBQUksU0FBUyxPQUFPLDBCQUEwQjtBQUFBLElBQ3hKO0FBQUEsRUFDSjtBQUVBLE1BQUksS0FBSyxPQUFPLEdBQUc7QUFDZixVQUFNLGVBQWUsS0FBSyxJQUFJLElBQUksS0FBSyxPQUFPLENBQUM7QUFDL0MsV0FBTyxLQUFLLEtBQUssUUFBUSxjQUFjLDJDQUEyQyxLQUFLLE1BQU0sZUFBZSxZQUFZLGdCQUFnQjtBQUFBLEVBQzVJO0FBRUEsTUFBSSxLQUFLLFFBQVEsS0FBSyxXQUFXLEdBQUc7QUFDaEMsVUFBTSxlQUFlLEtBQUssSUFBSSxJQUFJLEtBQUssUUFBUSxXQUFXLElBQUksSUFBSSxFQUFFO0FBQ3BFLFdBQU8sS0FBSyxLQUFLLFFBQVEsY0FBYyx3QkFBd0IsS0FBSyxHQUFHLGFBQWEsS0FBSyxNQUFNLGtCQUFrQixZQUFZLFFBQVE7QUFBQSxFQUN6STtBQUNBLE1BQUksS0FBSyxRQUFRLEdBQUc7QUFDaEIsVUFBTSxlQUFlLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSTtBQUMzQyxXQUFPLEtBQUssS0FBSyxRQUFRLGNBQWMsZ0NBQWdDLEtBQUssTUFBTSxTQUFTLFlBQVksUUFBUTtBQUFBLEVBQ25IO0FBRUEsTUFBSSxVQUFVLFVBQVU7QUFDcEIsVUFBTSxtQkFBbUIsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLENBQUM7QUFDN0QsV0FBTyxLQUFLLEtBQUssUUFBUSxrQkFBa0IsNEJBQTRCLEtBQUssR0FBRyxhQUFhLEtBQUssTUFBTSxTQUFTLGdCQUFnQixtQkFBbUI7QUFBQSxFQUN2SjtBQUNBLFFBQU0sU0FBUyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxPQUFPLENBQUMsR0FBRyxLQUFLLE9BQU8sQ0FBQyxDQUFDO0FBQ2hGLFNBQU8sS0FBSyxLQUFLLFFBQVEsUUFBUSxLQUFLLE9BQU8sS0FDdkMscUJBQXFCLEtBQUssR0FBRyxhQUFhLEtBQUssTUFBTSxrQkFBa0IsTUFBTSxXQUM3RSxnQkFBZ0IsS0FBSyxJQUFJLGtCQUFrQixLQUFLLEdBQUcsWUFBWSxLQUFLLE1BQU0sU0FBUyxNQUFNLHNDQUFzQztBQUN6STtBQ2hvQk8sTUFBTSxvQkFBb0I7QUFDakMsTUFBTSxpQkFBaUIsSUFBSSxLQUFLLGVBQWUsU0FBUztBQUFBLEVBQ3BELFVBQVU7QUFBQSxFQUFtQixNQUFNO0FBQUEsRUFBVyxPQUFPO0FBQUEsRUFBVyxLQUFLO0FBQ3pFLENBQUM7QUFDRCxNQUFNLGtCQUFrQixJQUFJLEtBQUssZUFBZSxTQUFTLEVBQUUsVUFBVSxtQkFBbUIsY0FBYyxlQUFlO0FBQzlHLFNBQVMsa0JBQWtCLFNBQVM7QUFDdkMsU0FBTyxlQUFlLE9BQU8sbUJBQW1CLE9BQU8sVUFBVSxJQUFJLEtBQUssT0FBTyxDQUFDO0FBQ3RGO0FBQ08sU0FBUyx5QkFBeUIsU0FBUztBQUM5QyxRQUFNLE9BQU8sZ0JBQWdCLGNBQWMsT0FBTyxFQUFFLEtBQUssT0FBSyxFQUFFLFNBQVMsY0FBYyxHQUFHLFNBQVM7QUFDbkcsUUFBTSxRQUFRLEtBQUssTUFBTSwyQkFBMkI7QUFDcEQsTUFBSSxDQUFDO0FBQ0QsV0FBTztBQUNYLFFBQU0sT0FBTyxNQUFNLENBQUMsTUFBTSxNQUFNLEtBQUs7QUFDckMsU0FBTyxRQUFRLFNBQVMsTUFBTSxDQUFDLEdBQUcsRUFBRSxJQUFJLE1BQU0sTUFBTSxDQUFDLElBQUksU0FBUyxNQUFNLENBQUMsR0FBRyxFQUFFLElBQUk7QUFDdEY7QUFDTyxTQUFTLGVBQWUsU0FBUztBQUNwQyxVQUFPLG9CQUFJLEtBQUssR0FBRyxPQUFPLFlBQVksR0FBRSxVQUFTO0FBQ3JEO0FBQ08sU0FBUyx1QkFBdUIsU0FBUyxNQUFNO0FBQ2xELE1BQUksQ0FBQyxzQkFBc0IsS0FBSyxPQUFPLEtBQUssQ0FBQyxPQUFPLFVBQVUsSUFBSTtBQUM5RCxVQUFNLElBQUksV0FBVyw4QkFBOEI7QUFDdkQsUUFBTSxTQUFTLG9CQUFJLEtBQUssR0FBRyxPQUFPLFlBQVk7QUFDOUMsTUFBSSxDQUFDLE9BQU8sU0FBUyxPQUFPLFFBQU8sQ0FBRSxLQUFLLE9BQU8sWUFBVyxFQUFHLE1BQU0sR0FBRyxFQUFFLE1BQU07QUFDNUUsVUFBTSxJQUFJLFdBQVcsb0JBQW9CO0FBQzdDLFNBQU8sV0FBVyxPQUFPLFdBQVUsSUFBSyxJQUFJO0FBQzVDLFNBQU8sT0FBTyxZQUFXLEVBQUcsTUFBTSxHQUFHLEVBQUU7QUFDM0M7QUFDTyxTQUFTLHNCQUFzQixHQUFHLFNBQVM7QUFDOUMsTUFBSSxDQUFDLE9BQU8sVUFBVSxDQUFDLEtBQUssSUFBSTtBQUM1QixVQUFNLElBQUksV0FBVyx5QkFBeUI7QUFDbEQsUUFBTSxRQUFRLGtCQUFrQixPQUFPLEdBQUcsT0FBTyxDQUFBO0FBQ2pELFdBQVMsSUFBSSxJQUFJLEdBQUcsS0FBSyxHQUFHO0FBQ3hCLFNBQUssS0FBSyx1QkFBdUIsT0FBTyxDQUFDLENBQUMsQ0FBQztBQUMvQyxTQUFPO0FBQ1g7QUFHTyxTQUFTLHdCQUF3QixTQUFTO0FBQzdDLFFBQU0sVUFBVSxrQkFBa0IsT0FBTyxHQUFHLFlBQVkseUJBQXlCLE9BQU87QUFDeEYsUUFBTSxPQUFPLGFBQWEsSUFBSSxNQUFNLEtBQUssTUFBTSxLQUFLLElBQUksU0FBUztBQUNqRSxRQUFNLFlBQVksR0FBRyxJQUFJLEdBQUcsT0FBTyxLQUFLLE1BQU0sTUFBTSxFQUFFLENBQUMsRUFBRSxTQUFTLEdBQUcsR0FBRyxDQUFDLElBQUksT0FBTyxNQUFNLEVBQUUsRUFBRSxTQUFTLEdBQUcsR0FBRyxDQUFDO0FBQzlHLFFBQU0sUUFBUSxvQkFBSSxLQUFLLEdBQUcsT0FBTyxZQUFZLFNBQVMsRUFBRTtBQUN4RCxTQUFPLEVBQUUsT0FBTyxLQUFLLElBQUksS0FBSyxNQUFNLFFBQU8sSUFBSyxLQUFRLEdBQUcsUUFBTztBQUN0RTtBQUNBLFNBQVMsY0FBYyxTQUFTO0FBQzVCLFFBQU0sT0FBTSxvQkFBSSxLQUFLLEdBQUcsT0FBTyxZQUFZLEdBQUUsUUFBTztBQUNwRCxNQUFJLFlBQVk7QUFHaEIsV0FBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDeEIsVUFBTSxPQUFPLE1BQU0seUJBQXlCLElBQUksS0FBSyxTQUFTLENBQUMsSUFBSTtBQUNuRSxRQUFJLFNBQVM7QUFDVCxhQUFPLElBQUksS0FBSyxJQUFJO0FBQ3hCLGdCQUFZO0FBQUEsRUFDaEI7QUFDQSxRQUFNLElBQUksV0FBVywrQkFBK0I7QUFDeEQ7QUFDTyxTQUFTLHVCQUF1QixTQUFTO0FBQzVDLFFBQU0sVUFBVSxrQkFBa0IsT0FBTztBQUN6QyxTQUFPLEVBQUUsT0FBTyxjQUFjLE9BQU8sR0FBRyxLQUFLLGNBQWMsdUJBQXVCLFNBQVMsQ0FBQyxDQUFDLEdBQUcsUUFBTztBQUMzRztBQUVPLFNBQVMsa0JBQWtCLFNBQVM7QUFDdkMsUUFBTSxVQUFVLGtCQUFrQixPQUFPLEdBQUcsVUFBVSxlQUFlLE9BQU87QUFDNUUsUUFBTSxXQUFXLHVCQUF1QixTQUFTLEdBQUcsVUFBVSxLQUFLLEVBQUU7QUFDckUsU0FBTyxFQUFFLFVBQVUsaUJBQWlCLHVCQUF1QixVQUFVLENBQUMsRUFBQztBQUMzRTtBQ3JFQSxTQUFTLGdCQUFnQixPQUFPLEdBQUcsUUFBUTtBQUN2QyxRQUFNLE1BQU0sV0FBVztBQUN2QixRQUFNLElBQUksTUFBTSxPQUFPLEVBQUUsTUFBTSxLQUFLLElBQUksT0FBTyxFQUFFLFVBQVUsQ0FBQztBQUM1RCxRQUFNLElBQUksTUFBTSxPQUFPLEVBQUUsSUFBSSxLQUFLLElBQUksT0FBTyxFQUFFLFFBQVEsQ0FBQztBQUN4RCxXQUFTLElBQUk7QUFDYixNQUFJLFdBQVcsa0JBQWtCO0FBQzdCLGFBQVMsT0FBTyxFQUFFLGVBQWUsQ0FBQyxJQUFJLE9BQU8sRUFBRSxhQUFhLENBQUM7QUFBQSxFQUNqRSxXQUNTLFdBQVcsZ0JBQWdCLEVBQUUsZUFBZSxRQUFRLEVBQUUsYUFBYSxPQUFPO0FBQy9FLGFBQVMsT0FBTyxPQUFPLEVBQUUsV0FBVyxLQUFLLE1BQU0sT0FBTyxFQUFFLFNBQVMsS0FBSyxLQUNoRSxPQUFPLEVBQUUsZUFBZSxFQUFFLFVBQVUsQ0FBQyxJQUFJLE9BQU8sRUFBRSxhQUFhLEVBQUUsUUFBUSxDQUFDO0FBQUEsRUFDcEY7QUFDQSxTQUFPO0FBQ1g7QUFDTyxTQUFTLG1CQUFtQixNQUFNLFFBQVE7QUFDN0MsTUFBSSxRQUFRO0FBQ1osYUFBVyxLQUFLO0FBQ1osWUFBUSxnQkFBZ0IsT0FBTyxHQUFHLE1BQU07QUFDNUMsU0FBTztBQUNYO0FBQ08sU0FBUywyQkFBMkIsVUFBVTtBQUVqRCxNQUFJLFFBQVEsR0FBRyxPQUFPO0FBQ3RCLGFBQVcsV0FBVztBQUNsQixlQUFXLEtBQUssUUFBUSxRQUFRLENBQUEsR0FBSTtBQUNoQyxjQUFRLGdCQUFnQixPQUFPLEdBQUcsdUJBQXVCO0FBQ3pEO0FBQUEsSUFDSjtBQUNKLFNBQU8sRUFBRSxRQUFRLE9BQU8sS0FBSTtBQUNoQztBQzdCTyxTQUFTLHVCQUF1QixRQUFRO0FBQzNDLFFBQU0sV0FBVyxVQUFVLENBQUEsR0FBSSxPQUFPLE9BQUssRUFBRSxhQUFhLElBQUk7QUFDOUQsTUFBSSxDQUFDLFFBQVE7QUFDVCxXQUFPO0FBQ1gsU0FBTyxRQUFRLE9BQU8sQ0FBQyxRQUFRLE1BQU8sRUFBRSxhQUFhLE9BQU8sYUFBYSxFQUFFLFVBQVUsUUFBTyxJQUFLLE9BQU8sVUFBVSxRQUFPLElBQUssSUFBSSxRQUFTLFFBQVEsQ0FBQyxDQUFDO0FBQ3pKO0FBQ08sU0FBUyxtQkFBbUIsT0FBTyxLQUFLO0FBQzNDLE1BQUksQ0FBQyxPQUFPO0FBQ1IsV0FBTztBQUNYLFFBQU0sWUFBWSxLQUFLLE9BQU8sSUFBSSxRQUFPLElBQUssTUFBTSxVQUFVLFFBQU8sS0FBTSxLQUFRO0FBQ25GLFNBQU8sS0FBSyxNQUFNLFlBQVksQ0FBQyxJQUFJO0FBQ3ZDO0FBQ08sU0FBUyxxQkFBcUIsU0FBUyxLQUFLO0FBQy9DLFFBQU0sY0FBYyx1QkFBdUIsUUFBUSxVQUFVLENBQUEsQ0FBRTtBQUMvRCxNQUFJO0FBQ0EsV0FBTyxFQUFFLFVBQVUsWUFBWSxVQUFVLFVBQVUsUUFBUSxTQUFTLE9BQU8sWUFBWSxPQUFPLE9BQU8sWUFBVztBQUNwSCxNQUFJLFFBQVEsdUJBQXVCLFFBQVEsb0JBQW9CLFlBQVksSUFBSSxXQUFXO0FBQ3RGLFdBQU8sRUFBRSxVQUFVLE1BQU0sUUFBUSxZQUFZLE9BQU8sVUFBVSxPQUFPLFFBQVEsb0JBQW1CO0FBQUEsRUFDcEc7QUFDQSxTQUFPLEVBQUUsVUFBVSxPQUFPLFFBQVEsTUFBTSxPQUFPLEtBQUk7QUFDdkQ7QUNwQkEsTUFBTSxZQUFZLG9CQUFJLElBQUksQ0FBQyxNQUFNLE9BQU8sTUFBTSxNQUFNLE9BQU8sT0FBTyxNQUFNLEtBQUssS0FBSyxLQUFLLEtBQUssT0FBTyxNQUFNLFFBQVEsT0FBTyxJQUFJLENBQUM7QUFJN0gsTUFBTSxlQUFlLG9CQUFJLElBQUk7QUFBQSxFQUN6QjtBQUFBLEVBQVU7QUFBQSxFQUFXO0FBQUEsRUFBUztBQUFBLEVBQVk7QUFBQSxFQUFjO0FBQUEsRUFBVztBQUFBLEVBQVU7QUFBQSxFQUM3RTtBQUFBLEVBQVU7QUFBQSxFQUFXO0FBQUEsRUFBYTtBQUFBLEVBQVU7QUFBQSxFQUFXO0FBQUEsRUFBYztBQUFBLEVBQ3JFO0FBQUEsRUFBVztBQUFBLEVBQWE7QUFBQSxFQUFVO0FBQUEsRUFBVztBQUFBLEVBQVU7QUFBQSxFQUFXO0FBQUEsRUFBZTtBQUFBLEVBQ2pGO0FBQUEsRUFBUTtBQUFBLEVBQVc7QUFBQSxFQUFlO0FBQUEsRUFBTztBQUFBLEVBQVk7QUFBQSxFQUFhO0FBQUEsRUFBYTtBQUFBLEVBQy9FO0FBQUEsRUFBVztBQUFBLEVBQWE7QUFBQSxFQUFZO0FBQ3hDLENBQUM7QUFHRCxTQUFTLDBCQUEwQixHQUFHO0FBQ2xDLFNBQU8sRUFBRSxRQUFRLGdCQUFnQixDQUFDLEdBQUcsVUFBVTtBQUMzQyxVQUFNLFFBQVEsTUFBTSxZQUFXLEVBQUcsVUFBVSxLQUFLLEVBQUUsUUFBUSxVQUFVLEVBQUUsRUFDbEUsTUFBTSxTQUFTLEVBQUUsT0FBTyxPQUFPO0FBQ3BDLFVBQU0sWUFBWSxNQUFNLFNBQVMsS0FBSyxNQUFNLE1BQU0sT0FBSyxhQUFhLElBQUksQ0FBQyxDQUFDO0FBQzFFLFdBQU8sWUFBWSxNQUFNLElBQUksS0FBSztBQUFBLEVBQ3RDLENBQUM7QUFDTDtBQUVBLE1BQU0sV0FBVztBQUFBLEVBQ2IsTUFBTTtBQUFBLEVBQWEsYUFBYTtBQUFBLEVBQWEsV0FBVztBQUFBLEVBQ3hELFNBQVM7QUFBQSxFQUFXLFdBQVc7QUFBQSxFQUFXLEtBQUs7QUFBQSxFQUMvQyxLQUFLO0FBQUEsRUFBYSxXQUFXO0FBQUEsRUFBYSxhQUFhO0FBQUEsRUFDdkQsTUFBTTtBQUFBLEVBQVcsU0FBUztBQUFBLEVBQVcsV0FBVztBQUFBLEVBQ2hELE9BQU87QUFBQSxFQUFRLE1BQU07QUFBQSxFQUNyQixPQUFPO0FBQUEsRUFBUyxRQUFRO0FBQUEsRUFDeEIsS0FBSztBQUFBLEVBQVcsU0FBUztBQUFBLEVBQ3pCLFdBQVc7QUFBQSxFQUFhLFlBQVk7QUFBQSxFQUNwQyxNQUFNO0FBQUEsRUFBYSxXQUFXO0FBQUEsRUFDOUIsS0FBSztBQUFBLEVBQVksVUFBVTtBQUFBLEVBQzNCLFFBQVE7QUFBQSxFQUFjLFlBQVk7QUFBQSxFQUNsQyxPQUFPO0FBQUEsRUFBYSxXQUFXO0FBQUEsRUFDL0IsUUFBUTtBQUFBLEVBQVUsU0FBUztBQUFBLEVBQzNCLFNBQVM7QUFBQSxFQUFXLFVBQVU7QUFBQSxFQUM5QixTQUFTO0FBQUEsRUFBVyxTQUFTO0FBQ2pDO0FBR08sU0FBUyxzQkFBc0IsTUFBTTtBQUN4QyxTQUFPLDBCQUEwQixRQUFRLEVBQUUsRUFDdEMsWUFBVyxFQUNYLFVBQVUsS0FBSyxFQUFFLFFBQVEsVUFBVSxFQUFFLEVBQ3JDLFFBQVEseUJBQXlCLEVBQUUsRUFDbkMsUUFBUSxpQkFBaUIsR0FBRyxFQUM1QixRQUFRLFFBQVEsR0FBRyxFQUNuQixLQUFJO0FBQ2I7QUFJTyxTQUFTLHFCQUFxQixNQUFNO0FBQ3ZDLFFBQU0sU0FBUyxzQkFBc0IsSUFBSSxFQUNwQyxNQUFNLEdBQUcsRUFDVCxPQUFPLE9BQUssS0FBSyxDQUFDLFVBQVUsSUFBSSxDQUFDLENBQUMsRUFDbEMsSUFBSSxPQUFLLFNBQVMsQ0FBQyxLQUFLLENBQUM7QUFDOUIsU0FBTyxPQUFPLEtBQUssR0FBRztBQUMxQjtBQUVPLFNBQVMsZUFBZSxHQUFHLEdBQUc7QUFDakMsU0FBTyxxQkFBcUIsQ0FBQyxNQUFNLHFCQUFxQixDQUFDO0FBQzdEO0FDMURBLFNBQVMsYUFBYSxLQUFLO0FBQ3ZCLFFBQU0sSUFBSSxXQUFXLEdBQUcsSUFBSSxNQUFNLEVBQUU7QUFDcEMsUUFBTSxJQUFJLFNBQVMsR0FBRyxJQUFJLElBQUksRUFBRTtBQUNoQyxNQUFJLENBQUMsS0FBSyxDQUFDO0FBQ1AsV0FBTztBQUNYLFFBQU0sV0FBVyxJQUFJLGVBQWUsUUFBUSxJQUFJLGFBQWE7QUFDN0QsUUFBTSxTQUFTLFdBQVcsS0FBSyxJQUFJLEdBQUcsV0FBVyxHQUFHLElBQUksZUFBZSxDQUFDLEVBQUUsQ0FBQyxJQUFJO0FBQy9FLFFBQU0sT0FBTyxXQUFXLEtBQUssSUFBSSxHQUFHLFNBQVMsR0FBRyxJQUFJLGFBQWEsQ0FBQyxFQUFFLENBQUMsSUFBSTtBQUN6RSxTQUFPLEVBQUUsUUFBUSxLQUFJO0FBQ3pCO0FBS08sU0FBUyxxQkFBcUIsU0FBUyxRQUFRO0FBQ2xELFFBQU0sVUFBVSxvQkFBSSxJQUFHO0FBQ3ZCLEdBQUMsV0FBVyxDQUFBLEdBQUksUUFBUSxhQUFXO0FBQy9CLFVBQU0sVUFBVSxRQUFRLFVBQVU7QUFDbEMsUUFBSSxDQUFDO0FBQ0Q7QUFDSixVQUFNLE1BQU0scUJBQXFCLE9BQU87QUFDeEMsUUFBSSxDQUFDO0FBQ0Q7QUFDSixRQUFJLElBQUksUUFBUSxJQUFJLEdBQUc7QUFDdkIsUUFBSSxDQUFDLEdBQUc7QUFDSixVQUFJLEVBQUUsT0FBTyxvQkFBSSxJQUFHLEdBQUksYUFBYSxNQUFNLFFBQVEsR0FBRTtBQUNyRCxjQUFRLElBQUksS0FBSyxDQUFDO0FBQUEsSUFDdEI7QUFDQSxNQUFFLE1BQU0sSUFBSSxPQUFPO0FBQ25CLFFBQUksQ0FBQyxFQUFFLGVBQWUsUUFBUSxVQUFVO0FBQ3BDLFFBQUUsY0FBYyxRQUFRLFNBQVM7QUFDckMsVUFBTSxVQUFVLE9BQU8sUUFBUSxJQUFJO0FBQ25DLEtBQUMsUUFBUSxRQUFRLElBQUksUUFBUSxTQUFPO0FBQ2hDLFlBQU0sTUFBTSxhQUFhLEdBQUc7QUFDNUIsVUFBSSxDQUFDO0FBQ0Q7QUFDSixPQUFDLEVBQUUsT0FBTyxPQUFPLE1BQU0sRUFBRSxPQUFPLE9BQU8sSUFBSSxDQUFBLElBQUssS0FBSyxHQUFHO0FBQUEsSUFDNUQsQ0FBQztBQUFBLEVBQ0wsQ0FBQztBQUNELFFBQU0sU0FBUyxvQkFBSSxJQUFHO0FBQ3RCLGFBQVcsQ0FBQyxLQUFLLENBQUMsS0FBSyxTQUFTO0FBQzVCLFVBQU0sV0FBVyxPQUFPLEtBQUssRUFBRSxNQUFNLEVBQUUsS0FBSSxFQUFHLElBQUksYUFBVztBQUN6RCxZQUFNLE9BQU8sRUFBRSxPQUFPLE9BQU87QUFDN0IsVUFBSSxPQUFPLEVBQUUsUUFBUSxHQUFHLE1BQU0sR0FBRyxJQUFJLEVBQUM7QUFDdEMsaUJBQVcsS0FBSyxNQUFNO0FBQ2xCLGNBQU0sS0FBS0csZUFBUyxFQUFFLFFBQVEsRUFBRSxJQUFJO0FBQ3BDLFlBQUksS0FBSyxLQUFLO0FBQ1YsaUJBQU8sRUFBRSxRQUFRLEVBQUUsUUFBUSxNQUFNLEVBQUUsTUFBTSxHQUFFO0FBQUEsTUFDbkQ7QUFDQSxhQUFPLEVBQUUsTUFBTSxTQUFTLFNBQVMsS0FBSyxJQUFJLFFBQVEsS0FBSyxRQUFRLE1BQU0sS0FBSyxNQUFNLEtBQUk7QUFBQSxJQUN4RixDQUFDO0FBQ0QsV0FBTyxJQUFJLEtBQUssRUFBRSxPQUFPLEVBQUUsT0FBTyxhQUFhLEVBQUUsYUFBYSxTQUFRLENBQUU7QUFBQSxFQUM1RTtBQUNBLFNBQU87QUFDWDtBQUtPLFNBQVMsY0FBYyxVQUFVLElBQUksR0FBRztBQUMzQyxNQUFJLENBQUMsWUFBWSxDQUFDLFNBQVM7QUFDdkIsV0FBTztBQUNYLFFBQU0sU0FBUyxTQUFTLE1BQU0sQ0FBQyxDQUFDO0FBQ2hDLFNBQU8sS0FBSyxJQUFJLEdBQUcsR0FBRyxPQUFPLElBQUksT0FBSyxFQUFFLFdBQVcsQ0FBQyxDQUFDO0FBQ3pEO0FBYU8sU0FBUyx1QkFBdUIsVUFBVSxZQUFZLElBQUksR0FBRztBQUNoRSxNQUFJLENBQUMsWUFBWSxDQUFDLFNBQVM7QUFDdkIsV0FBTztBQUNYLFFBQU0sbUJBQW1CLE9BQU8sVUFBVSxLQUFLLEtBQUs7QUFDcEQsUUFBTSxXQUFXLENBQUE7QUFDakIsYUFBVyxLQUFLLFVBQVU7QUFDdEIsVUFBTSxVQUFXLEVBQUUsUUFBUSxFQUFFLEtBQUssU0FBVSxFQUFFLE9BQU8sQ0FBQyxFQUFFLFFBQVEsRUFBRSxRQUFRLE1BQU0sRUFBRSxNQUFNO0FBQ3hGLFVBQU0saUJBQWlCLEtBQUssSUFBSSxHQUFHLEdBQUcsUUFBUSxPQUFPLE9BQUssT0FBTyxFQUFFLElBQUksS0FBSyxlQUFlLEVBQUUsSUFBSSxPQUFLQSxlQUFTLEVBQUUsUUFBUSxFQUFFLElBQUksQ0FBQyxDQUFDO0FBQ2pJLFFBQUksaUJBQWlCO0FBQ2pCLGVBQVMsS0FBSyxjQUFjO0FBQUEsRUFDcEM7QUFDQSxRQUFNLFNBQVMsU0FBUyxNQUFNLENBQUMsQ0FBQztBQUNoQyxTQUFPLE9BQU8sU0FBUyxLQUFLLElBQUksR0FBRyxNQUFNLElBQUk7QUFDakQ7QUFLTyxTQUFTLGNBQWMsVUFBVSxFQUFFLGNBQWMsR0FBRyxhQUFhLEVBQUMsSUFBSyxJQUFJO0FBQzlFLE1BQUksQ0FBQyxZQUFZLFNBQVMsU0FBUyxhQUFhO0FBQzVDLFdBQU8sRUFBRSxhQUFhLE9BQU8sb0JBQW9CLFVBQVUsVUFBVSxHQUFHLGNBQWMsR0FBRyxlQUFlLEVBQUM7QUFBQSxFQUM3RztBQUNBLFFBQU0sZUFBZSxTQUFTLE1BQU0sQ0FBQyxLQUFLLElBQUksWUFBWSxTQUFTLE1BQU0sQ0FBQztBQUMxRSxRQUFNLFVBQVUsS0FBSyxNQUFNLGFBQWEsU0FBUyxDQUFDO0FBQ2xELFFBQU0sWUFBWSxhQUFhLE1BQU0sR0FBRyxPQUFPO0FBQy9DLFFBQU0sYUFBYSxhQUFhLE1BQU0sT0FBTztBQUM3QyxRQUFNLGVBQWUsS0FBSyxJQUFJLEdBQUcsR0FBRyxVQUFVLElBQUksT0FBSyxFQUFFLFdBQVcsQ0FBQyxDQUFDO0FBQ3RFLFFBQU0sZ0JBQWdCLEtBQUssSUFBSSxHQUFHLEdBQUcsV0FBVyxJQUFJLE9BQUssRUFBRSxXQUFXLENBQUMsQ0FBQztBQUN4RSxTQUFPO0FBQUEsSUFDSCxhQUFhLGlCQUFpQjtBQUFBLElBQzlCLG9CQUFvQixhQUFhO0FBQUEsSUFDakM7QUFBQSxJQUNBO0FBQUEsRUFDUjtBQUNBO0FBR08sU0FBUyx5QkFBeUIsYUFBYTtBQUNsRCxRQUFNLFFBQVEsb0JBQUksSUFBRztBQUNyQixhQUFXLE9BQU8sYUFBYTtBQUMzQixVQUFNLFNBQVMsa0JBQWtCLElBQUksSUFBSTtBQUN6QyxRQUFJLE9BQU8sTUFBTSxJQUFJLE1BQU0sS0FBSztBQUNoQyxlQUFXLE9BQU8sSUFBSSxNQUFNO0FBQ3hCLFlBQU0sTUFBTSxvQkFBb0IsR0FBRztBQUNuQyxVQUFJLElBQUksVUFBVSxLQUFLLElBQUksUUFBUTtBQUMvQjtBQUNKLFlBQU0sS0FBSyx1QkFBdUIsSUFBSSxRQUFRLElBQUksSUFBSTtBQUN0RCxVQUFJLEtBQUs7QUFDTCxlQUFPO0FBQUEsSUFDZjtBQUNBLFVBQU0sSUFBSSxRQUFRLElBQUk7QUFBQSxFQUMxQjtBQUNBLFFBQU0sV0FBVyxDQUFDLEdBQUcsTUFBTSxLQUFJLENBQUUsRUFBRSxPQUFPLElBQUksVUFBUSxFQUFFLFNBQVMsTUFBTSxJQUFJLEdBQUcsS0FBSyxFQUFDLEVBQUc7QUFDdkYsU0FBTyxjQUFjLFFBQVEsRUFBRTtBQUNuQztBQUNPLFNBQVMsaUJBQWlCLFlBQVk7QUFDekMsTUFBSSxDQUFDLGNBQWMsV0FBVyxTQUFTO0FBQ25DLFdBQU8sRUFBRSxPQUFPLEdBQUcsSUFBSSxFQUFDO0FBQzVCLFFBQU0sSUFBSSxXQUFXO0FBQ3JCLFFBQU0sT0FBTyxXQUFXLE9BQU8sQ0FBQyxLQUFLLE1BQU0sTUFBTSxFQUFFLEdBQUcsQ0FBQztBQUN2RCxRQUFNLE9BQU8sV0FBVyxPQUFPLENBQUMsS0FBSyxNQUFNLE1BQU0sRUFBRSxHQUFHLENBQUM7QUFDdkQsUUFBTSxRQUFRLFdBQVcsT0FBTyxDQUFDLEtBQUssTUFBTSxNQUFNLEVBQUUsSUFBSSxFQUFFLEdBQUcsQ0FBQztBQUM5RCxRQUFNLFFBQVEsV0FBVyxPQUFPLENBQUMsS0FBSyxNQUFNLE1BQU0sRUFBRSxJQUFJLEVBQUUsR0FBRyxDQUFDO0FBQzlELFFBQU0sY0FBYyxJQUFJLFFBQVEsT0FBTztBQUN2QyxNQUFJLGdCQUFnQjtBQUNoQixXQUFPLEVBQUUsT0FBTyxHQUFHLElBQUksRUFBQztBQUM1QixRQUFNLFNBQVMsSUFBSSxRQUFRLE9BQU8sUUFBUTtBQUMxQyxRQUFNLGFBQWEsT0FBTyxRQUFRLFFBQVE7QUFDMUMsUUFBTSxRQUFRLE9BQU87QUFDckIsUUFBTSxVQUFVLFdBQVcsT0FBTyxDQUFDLEtBQUssTUFBTSxNQUFNLEtBQUssSUFBSSxFQUFFLElBQUksT0FBTyxDQUFDLEdBQUcsQ0FBQztBQUMvRSxRQUFNLGFBQWEsV0FBVyxPQUFPLENBQUMsS0FBSyxNQUFNLE1BQU0sS0FBSyxJQUFJLEVBQUUsS0FBSyxRQUFRLEVBQUUsSUFBSSxZQUFZLENBQUMsR0FBRyxDQUFDO0FBQ3RHLFFBQU0sS0FBSyxVQUFVLElBQUksSUFBSyxhQUFhLFVBQVc7QUFDdEQsU0FBTyxFQUFFLE9BQU8sR0FBRTtBQUN0QjsifQ==
