// Motor científico y determinista para:
// 1. Estimación diaria de calorías y macros (Mifflin-St Jeor, Katch-McArdle/Cunningham, NASEM 2023 DRI, RED-S EA floor)
// 2. TDEE empírico adaptativo con tendencia EWMA de peso corporal
// 3. Investigación biomecánica neta de calorías quemadas por repetición según ejercicio, peso y RIR/RPE
// 4. Estimación de pasos, ritmo y calorías en caminatas por distancia + tiempo (ecuación metabólica ACSM)

const positive = value => Number.isFinite(value) && value > 0;
const round1 = value => Math.round(value * 10) / 10;
const round2 = value => Math.round(value * 100) / 100;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// NASEM DRI for Energy (2023)
// Adultos 19+: [constante, edad, estatura_cm, peso_kg]
const adultDriEquations = {
    male: {
        inactive: [753.07, -10.83, 6.50, 14.10],
        low: [581.47, -10.83, 8.30, 14.94],
        active: [1004.82, -10.83, 6.52, 15.91],
        very: [-517.88, -10.83, 15.61, 19.11],
    },
    female: {
        inactive: [584.90, -7.01, 5.72, 11.71],
        low: [575.77, -7.01, 6.60, 12.14],
        active: [710.25, -7.01, 6.54, 12.34],
        very: [511.83, -7.01, 9.07, 12.56],
    },
};

// Adolescentes 14–18 años (NASEM DRI for Energy 2023, tabla 3-18 + costo energético de crecimiento 14-18 = +20 kcal/día)
const teenDriEquations = {
    male: {
        inactive: [-447.51, 3.68, 13.01, 13.15, 20],
        low: [19.12, 3.68, 8.62, 20.28, 20],
        active: [-388.19, 3.68, 12.66, 20.46, 20],
        very: [-671.75, 3.68, 15.38, 23.25, 20],
    },
    female: {
        inactive: [55.59, -22.25, 8.43, 17.07, 20],
        low: [-297.54, -22.25, 12.77, 14.73, 20],
        active: [-189.55, -22.25, 11.74, 18.34, 20],
        very: [-709.59, -22.25, 18.22, 14.25, 20],
    },
};

export function driReferenceKcal(age, weightKg, profile) {
    if (age == null || age < 14 || !positive(weightKg) || !profile) return null;
    if (!['male', 'female'].includes(profile.equation) || !['inactive', 'low', 'active', 'very'].includes(profile.level)) return null;
    if (!positive(profile.heightCm)) return null;
    if (age >= 19) {
        const [base, years, height, mass] = adultDriEquations[profile.equation][profile.level];
        return Math.round(base + years * age + height * profile.heightCm + mass * weightKg);
    }
    const [base, years, height, mass, growth] = teenDriEquations[profile.equation][profile.level];
    return Math.round(base + years * age + height * profile.heightCm + mass * weightKg + growth);
}

const NEAT_MULTIPLIERS = {
    inactive: 1.22,
    low: 1.35,
    active: 1.48,
    very: 1.62,
};

const EXTRA_CARDIO_DAILY_KCAL = {
    none: 0,
    light: 90,
    moderate: 185,
    high: 310,
};

export const GOAL_LABELS = {
    cut: 'Bajar grasa (déficit)',
    recomp: 'Recomposición corporal',
    maintain: 'Mantener peso',
    bulk: 'Ganar músculo (volumen)',
    performance: 'Rendimiento deportivo',
};

export function computeBmr({ equation, age, weightKg, heightCm, bodyFatPct = null, trainingDaysPerWeek = 0 }) {
    const mifflin = 10 * weightKg + 6.25 * heightCm - 5 * age + (equation === 'male' ? 5 : -161);
    if (positive(bodyFatPct) && bodyFatPct >= 4 && bodyFatPct <= 65) {
        const leanMass = weightKg * (1 - bodyFatPct / 100);
        const katch = 370 + 21.6 * leanMass;
        const cunningham = 500 + 22 * leanMass;
        const athleticCut = equation === 'female' ? 33 : 25;
        const trainingWeight = bodyFatPct <= athleticCut
            ? clamp((Number(trainingDaysPerWeek) || 0) / 6, 0, 0.7)
            : 0.15;
        return Math.round(katch * (1 - trainingWeight) + cunningham * trainingWeight);
    }
    return Math.round(mifflin);
}

export function computeMacros(targetKcal, { weightKg, bodyFatPct = null, heightCm = 172, equation = 'male', goal = 'maintain', age = 25 }) {
    const ffmKnown = positive(bodyFatPct) && bodyFatPct >= 4 && bodyFatPct <= 65;
    const ffmKg = ffmKnown ? weightKg * (1 - bodyFatPct / 100) : null;
    const heightM = positive(heightCm) ? clamp(heightCm / 100, 1.2, 2.3) : 1.72;
    const bmi = weightKg / (heightM * heightM);

    let proteinTarget;
    if (ffmKg != null) {
        // Escala continua en masa libre de grasa (Helms/ISSN): evita saltos abruptos por umbral de % grasa
        const proteinPerKgFfm = goal === 'cut' ? 2.35 : goal === 'recomp' ? 2.25 : goal === 'bulk' ? 2.0 : 2.1;
        proteinTarget = ffmKg * proteinPerKgFfm;
    } else {
        // Sin % grasa, atenuación continua por IMC por encima de 26 para no sobreestimar proteína con adiposidad alta
        const bmiIdealMass = 24 * heightM * heightM;
        const refMass = bmi > 26
            ? bmiIdealMass + (weightKg - bmiIdealMass) * 0.45
            : weightKg;
        const proteinPerKg = goal === 'cut' ? 2.05 : goal === 'recomp' ? 1.95 : goal === 'bulk' ? 1.85 : 1.85;
        proteinTarget = refMass * proteinPerKg;
    }

    const refMass = ffmKg != null ? ffmKg * 1.18 : (bmi > 26 ? 24 * heightM * heightM + (weightKg - 24 * heightM * heightM) * 0.45 : weightKg);
    const minFatPct = equation === 'female' ? 0.22 : 0.20;
    const fatFromKg = refMass * (goal === 'cut' ? 0.75 : 0.85);
    const minFatG = Math.max(35, Math.round((targetKcal * minFatPct) / 9), Math.round(refMass * 0.55));
    const maxFatG = Math.max(minFatG + 5, Math.round((targetKcal * 0.34) / 9));

    let proteinG = Math.round(clamp(proteinTarget, 65, Math.min(270, (targetKcal * 0.38) / 4)));
    let fatG = Math.round(clamp(fatFromKg, minFatG, maxFatG));
    const minCarbsG = age < 19 ? 110 : 80;
    let carbsG = Math.round((targetKcal - proteinG * 4 - fatG * 9) / 4);

    if (carbsG < minCarbsG) {
        carbsG = minCarbsG;
        const remainingForFatAndProtein = Math.max(400, targetKcal - carbsG * 4);
        const softFatFloor = Math.max(35, Math.round(refMass * 0.55));
        if (proteinG * 4 + fatG * 9 > remainingForFatAndProtein) {
            fatG = Math.max(softFatFloor, Math.round((remainingForFatAndProtein - proteinG * 4) / 9));
        }
        if (proteinG * 4 + fatG * 9 > remainingForFatAndProtein) {
            const minProt = Math.max(60, Math.round(refMass * 1.6));
            proteinG = Math.max(minProt, Math.round((remainingForFatAndProtein - fatG * 9) / 4));
        }
    }

    const fiberG = clamp(Math.round((targetKcal / 1000) * 14), 20, 48);
    const waterMl = clamp(Math.round((weightKg * 35) / 100) * 100, 1800, 4500);
    return {
        proteinG,
        carbsG,
        fatG,
        fiberG,
        waterMl,
        ...(ffmKg != null ? { ffmKg: round1(ffmKg) } : {}),
    };
}

export function computeDailyEnergyEstimate(input, context = {}) {
    const equation = input.equation === 'female' ? 'female' : 'male';
    const age = clamp(Number(input.age) || 25, 14, 100);
    const weightKg = clamp(Number(input.weightKg) || 75, 30, 250);
    const heightCm = clamp(Number(input.heightCm) || 170, 110, 230);
    const bodyFatPct = positive(Number(input.bodyFatPct)) ? clamp(Number(input.bodyFatPct), 4, 65) : null;
    const level = NEAT_MULTIPLIERS[input.level] ? input.level : 'low';
    const goal = GOAL_LABELS[input.goal] ? input.goal : 'maintain';
    const pace = ['mild', 'moderate', 'aggressive'].includes(input.pace) ? input.pace : 'moderate';
    const trainingDaysPerWeek = clamp(Math.round(Number(input.trainingDaysPerWeek ?? 4)), 0, 7);
    const sessionMinutes = clamp(Number(input.sessionMinutes) || 60, 15, 180);
    const extraCardio = EXTRA_CARDIO_DAILY_KCAL[input.extraCardio] != null ? input.extraCardio : 'none';
    const sleepHours = clamp(Number(input.sleepHours) || 7.5, 4, 12);
    const includeActivityInTarget = input.includeActivityInTarget === true ? true : input.includeActivityInTarget === false ? false : false;
    const isYouthGuidance = age < 19;

    const bmr = computeBmr({ equation, age, weightKg, heightCm, bodyFatPct, trainingDaysPerWeek });
    const driKcal = driReferenceKcal(age, weightKg, { equation, level, heightCm });

    // Gasto diario base SIN ejercicio programado: nunca se mezcla NASEM 'active'/'very' para evitar doble conteo
    const sleepAdj = sleepHours < 6.5 ? -35 : sleepHours >= 8 ? 15 : 0;
    const mifflinNeat = bmr * NEAT_MULTIPLIERS[level] + sleepAdj;
    const driNeatLevel = level === 'inactive' ? 'inactive' : 'low';
    const driBaseLow = driReferenceKcal(age, weightKg, { equation, level: driNeatLevel, heightCm });
    const levelNeatFactor = level === 'inactive' ? 0.96 : level === 'low' ? 1.0 : level === 'active' ? 1.07 : 1.14;
    const driNeatReference = driBaseLow ? driBaseLow * levelNeatFactor : mifflinNeat;
    const neatTdee = Math.round(isYouthGuidance ? (mifflinNeat * 0.55 + driNeatReference * 0.45) : (mifflinNeat * 0.78 + driNeatReference * 0.22));

    // Gasto neto estimado de fuerza y cardio con compensación energética parcial (Pontzer, ~15%)
    const avgTrainingSessionKcal = trainingDaysPerWeek > 0
        ? Math.round(sessionMinutes * (weightKg / 75) * 3.95)
        : 0;
    const dailyTrainingSpread = (trainingDaysPerWeek / 7) * avgTrainingSessionKcal;
    const extraCardioDaily = EXTRA_CARDIO_DAILY_KCAL[extraCardio];
    const weeklyAvgTdee = Math.round(neatTdee + (dailyTrainingSpread + extraCardioDaily) * 0.85);

    const referenceMaintenance = includeActivityInTarget ? neatTdee : weeklyAvgTdee;

    // Ajuste calórico escalado por peso corporal / TDEE (Helms 2014, Garthe 2011, Iraki 2019)
    let rawDelta = 0;
    if (goal === 'cut') {
        const weeklyPct = pace === 'mild' ? 0.0038 : pace === 'aggressive' ? 0.0085 : 0.0062;
        const bwDelta = (weightKg * weeklyPct * 7700) / 7;
        const pctCap = Math.round(referenceMaintenance * (pace === 'mild' ? 0.14 : pace === 'aggressive' ? 0.24 : 0.19));
        rawDelta = -Math.round(clamp(bwDelta, referenceMaintenance * 0.10, Math.min(720, pctCap)));
    } else if (goal === 'recomp') {
        rawDelta = -Math.round(clamp(referenceMaintenance * 0.055, 80, 190));
    } else if (goal === 'bulk') {
        const pct = pace === 'mild' ? 0.06 : pace === 'aggressive' ? 0.14 : 0.10;
        rawDelta = Math.round(clamp(referenceMaintenance * pct, 120, pace === 'aggressive' ? 460 : 340));
    } else if (goal === 'performance') {
        rawDelta = Math.round(clamp(referenceMaintenance * 0.055, 90, 210));
    }
    if (isYouthGuidance && rawDelta < -280) {
        rawDelta = -280; // Déficit moderado y seguro en adolescencia
    }

    const estimatedFfmKg = bodyFatPct != null
        ? weightKg * (1 - bodyFatPct / 100)
        : weightKg * (equation === 'male' ? 0.82 : 0.74);
    const redsFloor = Math.round(estimatedFfmKg * (isYouthGuidance ? 35 : 30));
    const safetyFloor = Math.max(
        isYouthGuidance ? 1550 : (equation === 'female' ? 1250 : 1450),
        Math.round(bmr * (isYouthGuidance ? 1.12 : 1.05)),
        redsFloor,
    );

    const baseTargetKcal = Math.max(safetyFloor, Math.round((referenceMaintenance + rawDelta) / 10) * 10);
    const effectiveDelta = baseTargetKcal - referenceMaintenance;
    const trainingDayTargetKcal = includeActivityInTarget
        ? Math.round((baseTargetKcal + avgTrainingSessionKcal) / 10) * 10
        : baseTargetKcal;

    const { proteinG, carbsG, fatG, fiberG, waterMl, ffmKg } = computeMacros(baseTargetKcal, {
        weightKg, bodyFatPct, heightCm, equation, goal, age,
    });
    const rangeMin = Math.max(safetyFloor, baseTargetKcal - 100);
    const rangeMax = baseTargetKcal + 100;

    const goalText = GOAL_LABELS[goal].toLowerCase();
    const dynamicNote = includeActivityInTarget
        ? `Tu meta base de día de descanso es ${baseTargetKcal.toLocaleString('es-MX')} kcal; cuando entrenes o registres caminatas se sumará tu gasto activo neto (≈ ${trainingDayTargetKcal.toLocaleString('es-MX')} kcal en día de gym).`
        : `Esta meta fija de ${baseTargetKcal.toLocaleString('es-MX')} kcal ya promedia tus ${trainingDaysPerWeek} sesiones semanales de forma estable.`;

    const summary = `Con tus datos (${round1(weightKg)} kg, ${Math.round(heightCm)} cm, ${age} años) estimamos una tasa metabólica basal de ~${bmr.toLocaleString('es-MX')} kcal y un mantenimiento semanal de ~${weeklyAvgTdee.toLocaleString('es-MX')} kcal para ${goalText}. ${dynamicNote}`;

    const tips = [];
    tips.push(`Prioriza ${proteinG} g de proteína (${ffmKg ? `${round1(proteinG / ffmKg)} g/kg masa magra` : `${round1(proteinG / weightKg)} g/kg`}) y ~${fiberG} g de fibra al día.`);
    if (includeActivityInTarget) {
        tips.push('Cuando entrenes o registres una caminata, agrega tu gasto activo en Actividad para ajustar cuánto comer hoy.');
    } else {
        tips.push('Mantén consistencia semanal: usa tu peso promedio (EWMA) de 2 semanas para confirmar si tu meta real necesita calibración.');
    }
    if (sleepHours < 7) {
        tips.push('Dormir menos de 7 h eleva el apetito y frena la recuperación; apuntar a 7.5–8.5 h mejorará tus resultados.');
    } else if (isYouthGuidance) {
        tips.push('Al estar en etapa de desarrollo, evitamos déficits agresivos: prioriza energía para crecer, rendir y recuperarte.');
    } else if (context?.routineName) {
        tips.push(`Alinea tus carbohidratos (${carbsG} g base) cerca de tus sesiones de "${context.routineName}" y apunta a ~${(waterMl / 1000).toFixed(1)} L de agua.`);
    } else {
        tips.push(`Distribuye tus carbohidratos (${carbsG} g) alrededor del entrenamiento y apunta a ~${(waterMl / 1000).toFixed(1)} L de agua diaria.`);
    }

    return {
        source: 'formula',
        model: null,
        bmr,
        driReferenceKcal: driKcal,
        neatTdee,
        weeklyAvgTdee,
        avgTrainingSessionKcal,
        deltaKcal: effectiveDelta,
        baseTargetKcal,
        targetKcal: baseTargetKcal,
        trainingDayTargetKcal,
        rangeMin,
        rangeMax,
        proteinG,
        carbsG,
        fatG,
        fiberG,
        waterMl,
        ...(ffmKg != null ? { ffmKg } : {}),
        includeActivityInTarget,
        isYouthGuidance,
        summary,
        tips,
    };
}

export function computeAdaptiveTdee({ days = [], bmr = null, currentTargetKcal = null, goal = 'maintain', isYouth = false } = {}) {
    if (!Array.isArray(days) || days.length < 7) {
        return { ready: false, reason: 'Registra al menos 10 días de comidas y 4 pesajes para calcular tu TDEE real.', sampleDays: 0, weighIns: 0 };
    }
    const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));

    // Serie suavizada EWMA de peso (alpha = 0.2)
    let ewma = null;
    const ewmaSeries = [];
    const weighInPoints = [];
    for (const day of sorted) {
        if (positive(day.weight)) {
            ewma = ewma == null ? day.weight : round2(0.2 * day.weight + 0.8 * ewma);
            weighInPoints.push({ date: day.date, raw: round1(day.weight), ewma });
        }
        ewmaSeries.push({ date: day.date, raw: day.weight ?? null, ewma });
    }

    const minPlausibleKcal = Math.max(700, Math.round((bmr || 1400) * 0.45));
    const validIntakeDays = sorted.filter(day => positive(day.intake?.kcal) && day.intake.kcal >= minPlausibleKcal);

    if (validIntakeDays.length < 10 || weighInPoints.length < 4) {
        return {
            ready: false,
            reason: `Faltan datos para calibrar (llevas ${validIntakeDays.length}/10 días completos de comida y ${weighInPoints.length}/4 pesajes).`,
            sampleDays: validIntakeDays.length,
            weighIns: weighInPoints.length,
            ewmaSeries,
        };
    }

    const firstWeight = weighInPoints[0];
    const lastWeight = weighInPoints[weighInPoints.length - 1];
    const spanDays = Math.round((new Date(`${lastWeight.date}T12:00:00Z`) - new Date(`${firstWeight.date}T12:00:00Z`)) / 86400000);
    if (spanDays < 10) {
        return {
            ready: false,
            reason: 'Necesitas pesajes espaciados al menos 10 días entre el primero y el último para evitar ruido hídrico.',
            sampleDays: validIntakeDays.length,
            weighIns: weighInPoints.length,
            ewmaSeries,
        };
    }

    const avgIntakeKcal = Math.round(validIntakeDays.reduce((s, d) => s + d.intake.kcal, 0) / validIntakeDays.length);
    const weightDeltaKg = round2(lastWeight.ewma - firstWeight.ewma);
    const weightTrendKgPerWeek = round2((weightDeltaKg / spanDays) * 7);
    const energyBalanceDaily = (weightDeltaKg * 7700) / spanDays;
    const rawEmpiricalTdee = Math.round(avgIntakeKcal - energyBalanceDaily);
    const floorBmr = bmr || 1400;
    const empiricalTdee = clamp(rawEmpiricalTdee, Math.round(floorBmr * 1.05), Math.round(floorBmr * 2.75));
    const confidence = validIntakeDays.length >= 18 && weighInPoints.length >= 8 && spanDays >= 18 ? 'high' : 'medium';

    let suggestedDelta = 0;
    let suggestionText = 'Tu gasto real coincide con tu objetivo actual; mantén tu meta esta semana.';
    if (!isYouth && positive(currentTargetKcal)) {
        const expectedWeeklyChange = goal === 'cut' ? -0.45 : goal === 'bulk' ? 0.25 : goal === 'recomp' ? -0.1 : 0;
        const deviation = weightTrendKgPerWeek - expectedWeeklyChange;
        if (Math.abs(deviation) >= 0.25) {
            const rawAdj = -Math.round(clamp((deviation * 7700) / 7, -150, 150) / 10) * 10;
            if (Math.abs(rawAdj) >= 40) {
                suggestedDelta = rawAdj;
                suggestionText = rawAdj < 0
                    ? `Tu tendencia EWMA (${weightTrendKgPerWeek >= 0 ? '+' : ''}${weightTrendKgPerWeek} kg/sem) va más lenta o por encima de lo esperado; puedes ajustar ${rawAdj} kcal.`
                    : `Tu gasto real (${empiricalTdee} kcal) es mayor al estimado; puedes subir +${rawAdj} kcal para proteger músculo y rendimiento.`;
            }
        }
    } else if (isYouth) {
        suggestionText = 'Estimación informativa basada en tu tendencia EWMA; en menores de 19 años no ajustamos déficits automáticamente.';
    }

    return {
        ready: true,
        confidence,
        empiricalTdee,
        avgIntakeKcal,
        weightDeltaKg,
        weightTrendKgPerWeek,
        spanDays,
        sampleDays: validIntakeDays.length,
        weighIns: weighInPoints.length,
        suggestedAdjustmentKcal: suggestedDelta,
        suggestedTargetKcal: !isYouth && positive(currentTargetKcal) && suggestedDelta !== 0
            ? Math.max(Math.round(floorBmr * 1.05), Math.round((currentTargetKcal + suggestedDelta) / 10) * 10)
            : null,
        suggestionText,
        ewmaSeries,
    };
}

// =========================================================================
// INVESTIGACIÓN BIOMECÁNICA DE CALORÍAS POR REPETICIÓN EN ENTRENAMIENTO
// =========================================================================

// Calibrado contra calorimetría indirecta en entrenamiento de fuerza/hipertrofia
// (Scott 2011, Robergs 2007, Benito et al. 2016, Compendium of Physical Activities 2024):
// incluye trabajo mecánico concéntrico+excéntrico, vía anaeróbica/lactato, recuperación
// con FC/VO2 elevada entre series, series de aproximación/calentamiento y EPOC.
const EXERCISE_TIERS = {
    compound_lower: {
        label: 'Compuesto de pierna',
        romM: 0.56,
        bodyMassFactor: 0.58,
        activeMet: 8.2,
        recoveryMet: 3.6,
        recoveryMinPerSet: 2.0,
        epocFactor: 1.22,
        warmupKcalBase: 14,
    },
    compound_upper: {
        label: 'Compuesto de torso',
        romM: 0.48,
        bodyMassFactor: 0.16,
        activeMet: 6.4,
        recoveryMet: 3.0,
        recoveryMinPerSet: 1.6,
        epocFactor: 1.16,
        warmupKcalBase: 10,
    },
    machine_lower: {
        label: 'Tren inferior / máquina',
        romM: 0.38,
        bodyMassFactor: 0.08,
        activeMet: 5.6,
        recoveryMet: 2.7,
        recoveryMinPerSet: 1.4,
        epocFactor: 1.13,
        warmupKcalBase: 8,
    },
    isolation_upper: {
        label: 'Aislamiento / tren superior',
        romM: 0.34,
        bodyMassFactor: 0.05,
        activeMet: 4.8,
        recoveryMet: 2.4,
        recoveryMinPerSet: 1.2,
        epocFactor: 1.10,
        warmupKcalBase: 6,
    },
};

function normalizeText(value) {
    return String(value || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

const UNILATERAL_PATTERN = /\b(unilateral|una mano|un brazo|una pierna|single[\s-]?(arm|leg)|one[\s-]?(arm|leg)|bulgara|bulgarian|zancada|desplante|lunge|bayesian|step[\s-]?up|patada|concentrado)\b/;

export function classifyExerciseBiomechanics(exerciseName, muscleGroup = '') {
    const text = normalizeText(`${exerciseName} ${muscleGroup}`);
    const isUnilateral = UNILATERAL_PATTERN.test(text);
    const isBodyweightPullPush = /\b(dominadas?|pull[\s-]?ups?|chin[\s-]?ups?|fondos?|dips?|lagartijas?|flexion(?:es)?|push[\s-]?ups?)\b/.test(text);
    const isSquatDeadliftLunge = /\b(sentadillas?|squat|hack|peso muerto|deadlift|rdl|zancadas?|desplantes?|lunge|bulgara|bulgarian|step[\s-]?up)\b/.test(text);
    const isLegPressThrust = /\b(prensa|leg press|hip thrust|puente de gluteo|empuje de cadera)\b/.test(text);
    const isLowerMachineIso = /\b(extension(?:es)? de cuadriceps|leg extension|curl femoral|leg curl|aductores?|abductores?|gemelo|pantorrilla|calf|gluteo|patada)\b/.test(text);
    const isTricepsPressIso = /\bpress\s*(franc[eé]?s|triceps|copa)\b/.test(text);
    const isUpperCompound = /\b(press\b|banca|bench|inclinad|declinad|militar|overhead|hombro|remo|row|jalon|pulldown|pull[\s-]?over|t[\s-]?bar|pecho|espalda)\b/.test(text);
    const isUpperIsolation = /\b(curl|biceps|predicador|martillo|triceps|frances|rompecraneos|copa|elevacion(?:es)?|elev\.|lateral(?:es)?|pajaro|face\s?pull|encogimiento|antebrazo|muneca|crunch|abdom|plancha|aperturas?|pec deck|cristos?|cruces?)\b/.test(text);

    if (isSquatDeadliftLunge) {
        return { tier: 'compound_lower', ...EXERCISE_TIERS.compound_lower, isBodyweight: false, isUnilateral };
    }
    if (isLegPressThrust) {
        return { tier: 'compound_lower', ...EXERCISE_TIERS.compound_lower, romM: 0.46, bodyMassFactor: 0.22, isBodyweight: false, isUnilateral };
    }
    if (isBodyweightPullPush) {
        return { tier: 'compound_upper', ...EXERCISE_TIERS.compound_upper, romM: 0.52, bodyMassFactor: 0.82, activeMet: 7.4, isBodyweight: true, isUnilateral };
    }
    if (isLowerMachineIso) {
        return { tier: 'machine_lower', ...EXERCISE_TIERS.machine_lower, isBodyweight: false, isUnilateral };
    }
    if (isTricepsPressIso || (isUpperIsolation && !/\bpress\b/.test(text))) {
        return { tier: 'isolation_upper', ...EXERCISE_TIERS.isolation_upper, isBodyweight: false, isUnilateral };
    }
    if (isUpperCompound) {
        return { tier: 'compound_upper', ...EXERCISE_TIERS.compound_upper, isBodyweight: false, isUnilateral };
    }
    if (/\b(pierna|cuadriceps|femoral|isquio|gluteo|legs)\b/.test(text)) {
        return { tier: 'machine_lower', ...EXERCISE_TIERS.machine_lower, isBodyweight: false, isUnilateral };
    }
    return { tier: 'isolation_upper', ...EXERCISE_TIERS.isolation_upper, isBodyweight: false, isUnilateral };
}

export function estimateExerciseBurn(log, { weightKg = 75 } = {}) {
    const bw = positive(weightKg) ? clamp(weightKg, 35, 220) : 75;
    const exerciseName = log.exerciseNameSnapshot || log.exercise?.name || log.title || 'Ejercicio de fuerza';
    const muscleGroup = log.muscleGroupSnapshot || log.exercise?.muscleGroup || null;
    const bio = classifyExerciseBiomechanics(exerciseName, muscleGroup || '');
    const isUnilateral = Boolean(log.isUnilateralSnapshot) || bio.isUnilateral;
    const rawSets = Array.isArray(log.sets) ? log.sets : [];
    const completedSets = rawSets.filter(set => set.completed !== false && positive(set.reps));

    if (!completedSets.length) {
        return {
            workoutLogId: log.id,
            exerciseName,
            muscleGroup,
            tier: bio.tier,
            tierLabel: bio.label,
            setsCount: 0,
            totalReps: 0,
            avgWeightKg: 0,
            maxWeightKg: 0,
            totalVolumeKg: 0,
            avgRir: null,
            kcalPerRep: 0,
            totalKcal: 0,
            biomechanicsNote: 'Sin series completadas registradas.',
            sets: [],
        };
    }

    let totalReps = 0;
    let totalVolumeKg = 0;
    let weightedSum = 0;
    let maxWeightKg = 0;
    let rirSum = 0;
    let rirCount = 0;
    let setsTotalKcal = 0;
    let anyUnilateralDoubled = false;
    const setsDetail = [];

    for (const set of completedSets) {
        const leftWeight = Math.max(0, Number(set.weight) || 0);
        const leftReps = Math.max(0, Math.round(Number(set.reps) || 0));
        const hasRight = positive(set.repsRight);
        const rightWeight = hasRight ? Math.max(0, Number(set.weightRight ?? leftWeight) || 0) : 0;
        const rightReps = hasRight ? Math.max(0, Math.round(Number(set.repsRight) || 0)) : 0;
        const setReps = leftReps + rightReps;
        const unilateralDoubled = isUnilateral && !hasRight;
        if (unilateralDoubled) anyUnilateralDoubled = true;
        const effectiveReps = unilateralDoubled ? setReps * 2 : setReps;
        const avgSetWeight = setReps > 0
            ? (leftWeight * leftReps + rightWeight * rightReps) / setReps
            : leftWeight;
        const setVolume = leftWeight * leftReps + rightWeight * rightReps;

        // En NexLift, SetLog.rpe almacena (10 - RIR)
        const rpe = Number.isFinite(set.rpe) ? clamp(set.rpe, 5, 10) : 8;
        const rir = Number.isFinite(set.rpe) ? clamp(10 - set.rpe, 0, 5) : null;
        const effortMult = 0.86 + (rpe - 6) * 0.065; // ~0.86 (RIR 4) a ~1.12 (RIR 0 / fallo)

        // Trabajo mecánico concéntrico + frenado excéntrico (~1.35) con eficiencia muscular ~20%
        const effectiveLoadKg = avgSetWeight + bw * bio.bodyMassFactor;
        const mechKcal = ((effectiveLoadKg * 9.81 * bio.romM * effectiveReps) / (4184 * 0.20)) * 1.35;

        // Tiempo bajo tensión neto (descontando 1.0 MET basal) + recuperación VO2 neta entre series
        const activeMin = (effectiveReps * (unilateralDoubled ? 3.4 : 3.8)) / 60;
        const recoveryMin = bio.recoveryMinPerSet * (0.85 + (rpe - 6) * 0.08);
        const netActiveMet = Math.max(1.2, bio.activeMet - 1.0);
        const netRecoveryMet = Math.max(0.8, bio.recoveryMet - 1.0);
        const activeMetKcal = (bw * netActiveMet * activeMin * 3.5) / 200;
        const recoveryMetKcal = (bw * netRecoveryMet * recoveryMin * 3.5) / 200;

        // Gasto neto total combinando trabajo mecánico, vía energética, recuperación y EPOC
        const setKcal = (mechKcal * 0.88 + activeMetKcal * 0.92 + recoveryMetKcal * 1.15) * effortMult * bio.epocFactor;

        totalReps += setReps;
        totalVolumeKg += setVolume;
        weightedSum += avgSetWeight * setReps;
        maxWeightKg = Math.max(maxWeightKg, leftWeight, rightWeight);
        if (rir != null) {
            rirSum += rir;
            rirCount += 1;
        }
        setsTotalKcal += setKcal;
        setsDetail.push({
            setNumber: set.setNumber,
            weight: round1(avgSetWeight),
            reps: setReps,
            rir,
            kcal: round1(setKcal),
            kcalPerRep: setReps > 0 ? round2(setKcal / setReps) : 0,
        });
    }

    // Series de aproximación/calentamiento, ajuste de carga y transición por ejercicio
    const warmupKcal = bio.warmupKcalBase * (bw / 75) * (completedSets.length === 1 ? 0.75 : 1);
    const totalKcalFloat = setsTotalKcal + warmupKcal;

    const totalKcal = Math.max(1, Math.round(totalKcalFloat));
    const avgWeightKg = totalReps > 0 ? round1(weightedSum / totalReps) : 0;
    const avgRir = rirCount > 0 ? round1(rirSum / rirCount) : null;
    const kcalPerRep = totalReps > 0 ? round2(totalKcalFloat / totalReps) : 0;

    const loadText = avgWeightKg > 0
        ? `promedio ${avgWeightKg} kg`
        : bio.isBodyweight ? `peso corporal (${round1(bw)} kg)` : 'sin carga externa';
    const intensityText = avgRir != null ? ` · RIR prom. ${avgRir}` : '';
    const unilateralText = anyUnilateralDoubled ? ' · unilateral (ambos lados)' : '';
    const biomechanicsNote = `${bio.label} (${completedSets.length} ${completedSets.length === 1 ? 'serie' : 'series'}, ${totalReps} reps, ${loadText}${intensityText}${unilateralText}): ~${kcalPerRep} kcal/rep incluyendo aproximación, trabajo excéntrico y recuperación/EPOC.`;

    return {
        workoutLogId: log.id,
        exerciseName,
        muscleGroup,
        tier: bio.tier,
        tierLabel: bio.label,
        setsCount: completedSets.length,
        totalReps,
        avgWeightKg,
        maxWeightKg: round1(maxWeightKg),
        totalVolumeKg: Math.round(totalVolumeKg),
        avgRir,
        kcalPerRep,
        totalKcal,
        biomechanicsNote,
        sets: setsDetail,
    };
}

export function estimateWorkoutBurn(logs, { weightKg = 75 } = {}) {
    const items = (Array.isArray(logs) ? logs : []).map(log => estimateExerciseBurn(log, { weightKg }));
    const activeItems = items.filter(item => item.totalReps > 0);
    const totalSets = activeItems.reduce((sum, item) => sum + item.setsCount, 0);
    const totalReps = activeItems.reduce((sum, item) => sum + item.totalReps, 0);
    const totalVolumeKg = activeItems.reduce((sum, item) => sum + item.totalVolumeKg, 0);
    const totalKcal = activeItems.reduce((sum, item) => sum + item.totalKcal, 0);
    const avgKcalPerRep = totalReps > 0 ? round2(totalKcal / totalReps) : 0;
    const summary = activeItems.length
        ? `Se analizaron ${activeItems.length} ${activeItems.length === 1 ? 'ejercicio' : 'ejercicios'} (${totalSets} series, ${totalReps} reps, ${totalVolumeKg.toLocaleString('es-MX')} kg movidos) con un gasto estimado de ≈ ${totalKcal} kcal (~${avgKcalPerRep} kcal/rep).`
        : 'Aún no hay series de fuerza registradas en esta fecha.';

    return {
        source: 'biomechanical',
        exercisesCount: activeItems.length,
        totalSets,
        totalReps,
        totalVolumeKg,
        avgKcalPerRep,
        totalKcal,
        summary,
        exercises: items,
    };
}

// =========================================================================
// CAMINATAS Y PASOS (DISTANCIA + TIEMPO -> VELOCIDAD, PASOS Y KCAL ACSM)
// =========================================================================

export function estimateWalkActivity({ distanceKm, durationMin, inclinePct = 0, weightKg = 75, heightCm = 172, equation = 'male' }) {
    const dist = clamp(Number(distanceKm) || 0, 0.05, 100);
    const mins = clamp(Number(durationMin) || 0, 1, 720);
    const incline = clamp(Number(inclinePct) || 0, 0, 30);
    const bw = positive(weightKg) ? clamp(weightKg, 35, 220) : 75;
    const height = positive(heightCm) ? clamp(heightCm, 120, 225) : 172;

    const speedKmh = round2(dist / (mins / 60));
    const paceMinPerKm = round2(mins / dist);
    const isRunning = speedKmh >= 7.5;

    // Longitud de zancada según estatura y ritmo
    const baseStrideM = isRunning
        ? (height * 0.64) / 100
        : (height * (equation === 'female' ? 0.413 : 0.415)) / 100;
    const speedAdj = isRunning
        ? clamp(0.86 + (speedKmh - 7.5) * 0.035, 0.85, 1.35)
        : clamp(0.78 + speedKmh * 0.055, 0.85, 1.18);
    const strideM = baseStrideM * speedAdj;
    const estimatedSteps = Math.max(10, Math.round((dist * 1000) / strideM));

    // Ecuación metabólica ACSM (ml O2/kg/min -> 5 kcal por litro de O2)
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

export function estimateStepsMetrics(steps, { weightKg = 75, heightCm = 172, equation = 'male' } = {}) {
    if (!positive(steps)) return null;
    const bw = positive(weightKg) ? clamp(weightKg, 35, 220) : 75;
    const height = positive(heightCm) ? clamp(heightCm, 120, 225) : 172;
    const strideM = (height * (equation === 'female' ? 0.413 : 0.415)) / 100;
    const distanceKm = round2((steps * strideM) / 1000);
    // ~0.04 kcal por paso a 75 kg escalado por peso corporal (gasto neto aproximado)
    const activeKcal = Math.round(steps * 0.04 * (bw / 75));
    return { distanceKm, activeKcal };
}
