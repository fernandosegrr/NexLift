import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    classifyExerciseBiomechanics,
    computeAdaptiveTdee,
    computeBmr,
    computeDailyEnergyEstimate,
    driReferenceKcal,
    estimateExerciseBurn,
    estimateStepsMetrics,
    estimateWalkActivity,
    estimateWorkoutBurn,
} from './energyEngine.js';
import { diaryPreferences, energySurvey, strengthBurnInput, walkActivity } from './validation.js';
import { estimateEnergyWithAi, researchStrengthWorkout, sessionEnergy } from './activity.js';
import { lookupProduct } from './products.js';

test('calcula estimación energética realista para perfil adolescente 17 años (fernando.segrr) con tope seguro de déficit', () => {
    const survey = energySurvey({
        equation: 'male',
        age: 17,
        weightKg: 79.8,
        heightCm: 176,
        bodyFatPct: 23.2,
        level: 'low',
        goal: 'cut',
        pace: 'aggressive',
        trainingDaysPerWeek: 6,
        sessionMinutes: 65,
        extraCardio: 'light',
        sleepHours: 7.5,
        includeActivityInTarget: true,
    });
    const estimate = computeDailyEnergyEstimate(survey, { routineName: 'Hipertrofia 6D' });
    assert.equal(estimate.isYouthGuidance, true);
    assert.equal(estimate.source, 'formula');
    assert(estimate.bmr >= 1700 && estimate.bmr <= 1950, `BMR fuera de rango: ${estimate.bmr}`);
    assert(estimate.deltaKcal >= -280, `Déficit adolescente debe limitarse a máximo -280 kcal, obtenido: ${estimate.deltaKcal}`);
    assert(estimate.baseTargetKcal >= Math.round(estimate.bmr * 1.12), 'Piso de seguridad adolescente respetado');
    assert(estimate.trainingDayTargetKcal > estimate.baseTargetKcal, 'Día de entreno suma bono activo sobre base');
    assert(estimate.proteinG >= 140 && estimate.proteinG <= 190);
    assert(estimate.carbsG >= 100);
    assert(estimate.fatG >= 45);
    assert.equal(estimate.tips.length, 3);
    assert(driReferenceKcal(17, 79.8, { equation: 'male', level: 'low', heightCm: 176 }) > 2800);
});

test('modo fijo vs modo dinámico evita doble conteo de calorías de entrenamiento', () => {
    const base = {
        equation: 'male',
        age: 26,
        weightKg: 80,
        heightCm: 178,
        level: 'low',
        goal: 'maintain',
        trainingDaysPerWeek: 5,
        sessionMinutes: 60,
        extraCardio: 'none',
        sleepHours: 8,
    };
    const dynamic = computeDailyEnergyEstimate({ ...base, includeActivityInTarget: true });
    const fixed = computeDailyEnergyEstimate({ ...base, includeActivityInTarget: false });
    assert(fixed.baseTargetKcal > dynamic.baseTargetKcal, 'Meta fija promedia entreno; meta dinámica usa base sin entreno');
    assert(dynamic.trainingDayTargetKcal > dynamic.baseTargetKcal);
    assert.equal(fixed.trainingDayTargetKcal, fixed.baseTargetKcal);
    assert.equal(computeBmr({ equation: 'female', age: 25, weightKg: 60, heightCm: 165 }), 1345);
});

test('investigación biomecánica calcula kcal/rep proporcional al tipo de ejercicio, peso levantado y RIR', () => {
    assert.equal(classifyExerciseBiomechanics('Hack Squat', 'Piernas').tier, 'compound_lower');
    assert.equal(classifyExerciseBiomechanics('Press de banca plano (barra)', 'Pecho').tier, 'compound_upper');
    assert.equal(classifyExerciseBiomechanics('pull over en polea').tier, 'compound_upper');
    assert.equal(classifyExerciseBiomechanics('máquina de aductores').tier, 'machine_lower');
    assert.equal(classifyExerciseBiomechanics('elev. laterales polea unilateral').tier, 'isolation_upper');
    assert.equal(classifyExerciseBiomechanics('curl bayesian (polea)').isUnilateral, true);

    const benchLight = estimateExerciseBurn({
        id: 'w1',
        exerciseNameSnapshot: 'Press de banca plano (barra)',
        sets: [
            { setNumber: 1, weight: 50, reps: 8, rpe: 7, completed: true },
            { setNumber: 2, weight: 50, reps: 8, rpe: 7, completed: true },
        ],
    }, { weightKg: 80 });
    const benchHeavyHard = estimateExerciseBurn({
        id: 'w2',
        exerciseNameSnapshot: 'Press de banca plano (barra)',
        sets: [
            { setNumber: 1, weight: 100, reps: 8, rpe: 10, completed: true },
            { setNumber: 2, weight: 100, reps: 8, rpe: 10, completed: true },
        ],
    }, { weightKg: 80 });
    assert(benchHeavyHard.kcalPerRep > benchLight.kcalPerRep, 'Más peso y RIR 0 deben quemar más kcal/rep');
    assert(benchHeavyHard.totalKcal > benchLight.totalKcal);

    // Sesión real inspirada en fernando.segrr (2026-12-02: jalón, pull over, curl bayesian)
    const pullSession = estimateWorkoutBurn([
        {
            id: 'log-jalon',
            exerciseNameSnapshot: 'jalón al pecho (neutro/supino)',
            sets: [
                { setNumber: 1, weight: 73, reps: 5, rpe: 10, completed: true },
                { setNumber: 2, weight: 66, reps: 4, rpe: 10, completed: true },
            ],
        },
        {
            id: 'log-pullover',
            exerciseNameSnapshot: 'pull over en polea',
            sets: [
                { setNumber: 1, weight: 22.7, reps: 8, rpe: 9, completed: true },
                { setNumber: 2, weight: 22.7, reps: 9, rpe: 10, completed: true },
            ],
        },
        {
            id: 'log-bayesian',
            exerciseNameSnapshot: 'curl bayesian (polea)',
            sets: [
                { setNumber: 1, weight: 11.3, reps: 8, rpe: 9, completed: true },
                { setNumber: 2, weight: 13.6, reps: 8, rpe: 10, completed: true },
            ],
        },
    ], { weightKg: 82 });
    assert.equal(pullSession.exercisesCount, 3);
    assert.equal(pullSession.totalSets, 6);
    assert.equal(pullSession.totalReps, 42);
    assert(pullSession.totalKcal >= 100 && pullSession.totalKcal <= 165, `Total kcal inesperado: ${pullSession.totalKcal}`);
    assert(pullSession.avgKcalPerRep >= 2.0 && pullSession.avgKcalPerRep <= 4.0);

    // Sesión real inspirada en fernando.segrr (2026-11-06: brazos y hombro)
    const session = estimateWorkoutBurn([
        {
            id: 'log-lat',
            exerciseNameSnapshot: 'elev. laterales polea unilateral',
            sets: [
                { setNumber: 1, weight: 9.1, reps: 8, rpe: 10, completed: true },
                { setNumber: 2, weight: 9.1, reps: 8, rpe: 10, completed: true },
                { setNumber: 3, weight: 4.5, reps: 12, rpe: 10, completed: true },
            ],
        },
        {
            id: 'log-tri',
            exerciseNameSnapshot: 'extensión tríceps polea',
            sets: [
                { setNumber: 1, weight: 34, reps: 6, rpe: 9, completed: true },
                { setNumber: 2, weight: 27.2, reps: 8, rpe: 10, completed: true },
            ],
        },
        {
            id: 'log-curl',
            exerciseNameSnapshot: 'curl predicador',
            sets: [
                { setNumber: 1, weight: 54, reps: 4, rpe: 10, completed: true },
                { setNumber: 2, weight: 36, reps: 7, rpe: 10, completed: true },
            ],
        },
    ], { weightKg: 79.8 });
    assert.equal(session.exercisesCount, 3);
    assert.equal(session.totalSets, 7);
    assert.equal(session.totalReps, 53);
    assert(session.totalKcal >= 80 && session.totalKcal <= 150, `Total kcal inesperado: ${session.totalKcal}`);
    assert(session.avgKcalPerRep >= 1.4 && session.avgKcalPerRep <= 3.0);
});

test('caminata de 1 km en 15 minutos estima velocidad, pasos y calorías ACSM y aumenta con inclinación', () => {
    const flat = estimateWalkActivity({ distanceKm: 1, durationMin: 15, inclinePct: 0, weightKg: 79.8, heightCm: 176, equation: 'male' });
    assert.equal(flat.speedKmh, 4);
    assert.equal(flat.paceMinPerKm, 15);
    assert.equal(flat.paceLabel, 'Paso moderado');
    assert(flat.estimatedSteps >= 1200 && flat.estimatedSteps <= 1550, `Pasos inesperados: ${flat.estimatedSteps}`);
    assert(flat.calories >= 50 && flat.calories <= 75, `Kcal inesperadas: ${flat.calories}`);

    const uphill = estimateWalkActivity({ distanceKm: 1, durationMin: 15, inclinePct: 8, weightKg: 79.8, heightCm: 176, equation: 'male' });
    assert(uphill.calories > flat.calories * 1.6, 'Inclinación 8% incrementa gasto calórico notablemente');

    const stepSummary = estimateStepsMetrics(10000, { weightKg: 79.8, heightCm: 176 });
    assert(stepSummary.distanceKm >= 7 && stepSummary.distanceKm <= 8);
    assert(stepSummary.activeKcal >= 350 && stepSummary.activeKcal <= 480);
});

test('validación acepta energyProfile extendido, caminata y strengthBurn y mantiene compatibilidad legacy', () => {
    const legacy = diaryPreferences({
        cupMl: 250,
        sections: ['water', 'steps', 'notes', 'supplements'],
        kcal: 2200,
        protein: 150,
        carbs: 260,
        fat: 65,
        energyProfile: { equation: 'male', level: 'low', heightCm: 175 },
    });
    assert.deepEqual(legacy.energyProfile, { equation: 'male', level: 'low', heightCm: 175 });

    const survey = energySurvey({
        equation: 'male', age: 17, weightKg: 79.8, heightCm: 176, bodyFatPct: 23.2,
        level: 'low', goal: 'cut', pace: 'moderate', trainingDaysPerWeek: 6, sessionMinutes: 60,
        extraCardio: 'light', sleepHours: 7.5, includeActivityInTarget: true,
    });
    const est = computeDailyEnergyEstimate(survey);
    const full = diaryPreferences({
        cupMl: 250,
        sections: ['water', 'steps', 'notes', 'supplements'],
        kcal: est.targetKcal,
        protein: est.proteinG,
        carbs: est.carbsG,
        fat: est.fatG,
        energyProfile: {
            equation: survey.equation,
            level: survey.level,
            heightCm: survey.heightCm,
            weightKg: survey.weightKg,
            age: survey.age,
            bodyFatPct: survey.bodyFatPct,
            goal: survey.goal,
            pace: survey.pace,
            trainingDaysPerWeek: survey.trainingDaysPerWeek,
            sessionMinutes: survey.sessionMinutes,
            extraCardio: survey.extraCardio,
            sleepHours: survey.sleepHours,
            includeActivityInTarget: true,
            onboardingCompleted: true,
            estimatedAt: '2026-12-02T21:40:00.000Z',
            estimate: est,
        },
    });
    assert.equal(full.energyProfile.onboardingCompleted, true);
    assert.equal(full.energyProfile.estimate.targetKcal, est.targetKcal);

    const walk = walkActivity({ distanceKm: 1, durationMin: 15, addToSteps: true });
    assert.equal(walk.distanceKm, 1);
    assert.equal(walk.durationMin, 15);
    assert.equal(walk.addToSteps, true);

    const burn = strengthBurnInput({
        calories: 245,
        appliedToBudget: true,
        source: 'biomechanical',
        summary: 'Sesión de fuerza',
    });
    assert.equal(burn.calories, 245);
    assert.equal(burn.appliedToBudget, true);
});

test('proveedores IA acotan valores extremos dentro de límites fisiológicos seguros', async () => {
    const fakeDb = {
        user: { findUnique: async () => ({ birthDate: new Date('2008-12-31T00:00:00Z'), firstName: 'Fernando' }) },
        bodyLog: {
            findFirst: async () => ({ weight: 79.8, bodyFat: 23.2, bmr: 1802, bmi: 25.8, date: new Date('2026-10-16T15:00:00Z') }),
            findMany: async () => [],
        },
        routine: { findFirst: async () => ({ name: 'Hipertrofia 6D', days: [{ isRestDay: false }] }) },
        trainingProfile: { findUnique: async () => null },
        diaryEntry: { findFirst: async () => ({ id: 'd_1' }) },
        workoutLog: {
            findMany: async () => [{
                id: 'wl-1',
                date: new Date('2026-12-02T18:00:00Z'),
                durationMin: null,
                exerciseNameSnapshot: 'Press de banca plano (barra)',
                muscleGroupSnapshot: 'Pecho',
                isUnilateralSnapshot: false,
                sets: [
                    { setNumber: 1, weight: 80, reps: 8, rpe: 9, completed: true, weightRight: null, repsRight: null },
                    { setNumber: 2, weight: 80, reps: 8, rpe: 10, completed: true, weightRight: null, repsRight: null },
                ],
            }],
        },
        cardioSession: { findMany: async () => [] },
    };

    const survey = energySurvey({
        equation: 'male', age: 17, weightKg: 79.8, heightCm: 176, level: 'low', goal: 'cut', pace: 'moderate',
        trainingDaysPerWeek: 6, sessionMinutes: 60, includeActivityInTarget: true,
    });
    // Proveedor IA intenta sugerir una cifra peligrosamente baja (900 kcal) -> debe quedar acotada al rango seguro
    const clampedEnergy = await estimateEnergyWithAi(fakeDb, 'u1', '2026-12-02', survey, async () => ({
        model: 'test-ai',
        data: {
            targetKcal: 900,
            proteinG: 165,
            carbsG: 200,
            fatG: 65,
            summary: 'Resumen calibrado por IA.',
            tips: ['Tip 1', 'Tip 2'],
        },
    }));
    assert.equal(clampedEnergy.source, 'ai');
    assert(clampedEnergy.targetKcal >= Math.round(clampedEnergy.bmr * 1.12), `Debe respetar piso seguro: ${clampedEnergy.targetKcal}`);

    // Proveedor IA intenta exagerar calorías de 2 series de banca a 5000 kcal -> debe acotarse a ±35% del baseline
    const clampedWorkout = await researchStrengthWorkout(fakeDb, 'u1', '2026-12-02', { weightKg: 79.8 }, async () => ({
        model: 'test-ai',
        data: {
            summary: 'Análisis IA de empuje.',
            exercises: [{
                workoutLogId: 'wl-1',
                kcalPerRep: 100,
                totalKcal: 5000,
                biomechanicsNote: 'Compuesto multiarticular de empuje horizontal.',
            }],
        },
    }));
    assert.equal(clampedWorkout.source, 'ai');
    assert(clampedWorkout.totalKcal < 100, `Debe acotar calorías exageradas: ${clampedWorkout.totalKcal}`);
    assert.equal(clampedWorkout.exercises[0].biomechanicsNote, 'Compuesto multiarticular de empuje horizontal.');
});

test('cubre código OFF 100ml en _100g, Press francés aislado, inclinación en caminadora y TDEE adaptativo EWMA', async () => {
    const milk = await lookupProduct(async () => ({
        product_name_es: 'Leche entera',
        product_quantity_unit: 'ml',
        nutrition_data_per: '100ml',
        nutriments: { 'energy-kcal_100g': 62, proteins_100g: 3.2, carbohydrates_100g: 4.8, fat_100g: 3.3 },
    }), '7501234500005');
    assert.equal(milk.match?.basisUnit, 'ml');
    assert.equal(milk.match?.kcal, 62);

    assert.equal(classifyExerciseBiomechanics('Press francés con mancuernas', 'Tríceps').tier, 'isolation_upper');
    assert((sessionEnergy('caminadora', [{ durationMin: 20, speed: 5.0, incline: 8 }], 28, 80) ?? 0) > 150);
    assert.equal(sessionEnergy('caminadora', [{ durationMin: 20, speed: 5.0, incline: null }], 28, 80), null);

    const days = Array.from({ length: 20 }, (_, i) => {
        const d = String(i + 1).padStart(2, '0');
        return {
            date: `2026-11-${d}`,
            intake: { kcal: 2300 },
            weight: i % 3 === 0 ? 80 - i * 0.04 : null,
        };
    });
    const adaptive = computeAdaptiveTdee({ days, bmr: 1750, currentTargetKcal: 2200, goal: 'cut', isYouth: false });
    assert.equal(adaptive.ready, true);
    assert(adaptive.empiricalTdee > 2400 && adaptive.empiricalTdee < 3000, `TDEE inesperado: ${adaptive.empiricalTdee}`);
});
