import { mexicoCityDateStr } from '../../logic.js';

export const meals = ['breakfast', 'lunch', 'dinner', 'snacks'];
export const sections = ['water', 'steps', 'notes', 'supplements'];
export const nutrients = ['kcal', 'protein', 'carbs', 'fat'];
export const energyLevels = ['inactive', 'low', 'active', 'very'];
export const energyGoals = ['cut', 'recomp', 'maintain', 'bulk', 'performance'];
export const energyPaces = ['mild', 'moderate', 'aggressive'];
export const extraCardioLevels = ['none', 'light', 'moderate', 'high'];
export const basisUnits = ['g', 'ml'];
export const catalogSources = ['catalog', 'usda-foundation', 'usda-sr-legacy', 'cnf-2015'];
export const diarySources = [...catalogSources, 'manual', 'label', 'open-food-facts'];

export class DiaryError extends Error {
    constructor(message, status = 422) {
        super(message);
        this.status = status;
    }
}

const invalid = () => { throw new DiaryError('Revisa los valores ingresados.'); };

export function diaryDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '2000-01-01') invalid();
    const noon = new Date(value + 'T12:00:00Z');
    if (!Number.isFinite(+noon) || mexicoCityDateStr(noon) !== value) invalid();
    return value;
}

function object(value, allowed) {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        !Object.keys(value).length || Object.keys(value).some(key => !allowed.includes(key))) invalid();
    return value;
}

function limit(value, min, max, integer = false) {
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) invalid();
    return value;
}

function string(value, min, max) {
    if (typeof value !== 'string' || value.length > max || value.trim().length < min || value.includes('\0')) invalid();
    return value.trim();
}

export const grams = value => limit(value, 0.1, 10000);

export function barcodeCode(value) {
    if (typeof value !== 'string' || !/^(?:\d{8}|\d{12,14})$/.test(value)) {
        throw new DiaryError('Escribe un código de 8, 12, 13 o 14 dígitos.');
    }
    const digits = [...value].reverse().map(Number);
    if (digits.reduce((sum, digit, index) => sum + digit * (index % 2 ? 3 : 1), 0) % 10) {
        throw new DiaryError('El dígito verificador no coincide. Revisa el código del envase.');
    }
    return value;
}

export function diaryEntry(value) {
    const b = object(value, [
        'meal', 'name', 'grams', 'baseGrams', 'foodKey', 'source', 'barcode',
        'basisUnit', 'portionLabel', 'portionQuantity', 'preparation', 'sourceVersion', 'externalId', 'missingNutrients',
        ...nutrients,
    ]);
    if (!meals.includes(b.meal)) invalid();
    if ((b.source != null && !diarySources.includes(b.source)) ||
        (catalogSources.includes(b.source) && !b.foodKey) || (b.source === 'open-food-facts' && !b.barcode) ||
        (b.barcode != null && !['label', 'open-food-facts'].includes(b.source))) invalid();
    if (b.basisUnit != null && !basisUnits.includes(b.basisUnit)) invalid();
    let missingNutrients;
    if (b.missingNutrients != null) {
        if (!Array.isArray(b.missingNutrients) || b.missingNutrients.length > nutrients.length ||
            new Set(b.missingNutrients).size !== b.missingNutrients.length ||
            b.missingNutrients.some(key => !nutrients.includes(key))) invalid();
        missingNutrients = b.missingNutrients;
    }
    return {
        meal: b.meal, name: string(b.name, 1, 120), grams: grams(b.grams), baseGrams: grams(b.baseGrams),
        foodKey: b.foodKey == null ? null : string(b.foodKey, 1, 80),
        ...(b.source != null ? { source: b.source } : {}),
        ...(b.barcode != null ? { barcode: barcodeCode(b.barcode) } : {}),
        ...(b.basisUnit != null ? { basisUnit: b.basisUnit } : {}),
        ...(b.portionLabel != null ? { portionLabel: string(b.portionLabel, 1, 120) } : {}),
        ...(b.portionQuantity != null ? { portionQuantity: limit(b.portionQuantity, 0.0001, 10000) } : {}),
        ...(b.preparation != null ? { preparation: string(b.preparation, 1, 80) } : {}),
        ...(b.sourceVersion != null ? { sourceVersion: string(b.sourceVersion, 1, 40) } : {}),
        ...(b.externalId != null ? { externalId: string(b.externalId, 1, 80) } : {}),
        ...(missingNutrients != null ? { missingNutrients } : {}),
        ...Object.fromEntries(nutrients.map(key => {
            const raw = b[key];
            if (raw == null && missingNutrients?.includes(key)) return [key, 0];
            return [key, limit(raw, 0, key === 'kcal' ? 100000 : 10000)];
        })),
    };
}

export function diaryDay(value) {
    const b = object(value, ['waterMl', 'steps', 'notes', 'supplements', 'closed']);
    const result = {};
    if ('waterMl' in b) result.waterMl = limit(b.waterMl, 0, 20000, true);
    if ('steps' in b) result.steps = b.steps === null ? null : limit(b.steps, 0, 250000, true);
    if ('notes' in b) result.notes = string(b.notes, 0, 2000);
    if ('closed' in b) {
        if (typeof b.closed !== 'boolean') invalid();
        result.closed = b.closed;
    }
    if ('supplements' in b) {
        if (!Array.isArray(b.supplements) || b.supplements.length > 30) invalid();
        result.supplements = b.supplements.map(item => string(item, 1, 100));
    }
    return result;
}

function validateEstimateSnapshot(raw) {
    if (raw == null) return null;
    const allowed = [
        'source', 'model', 'bmr', 'driReferenceKcal', 'neatTdee', 'weeklyAvgTdee',
        'avgTrainingSessionKcal', 'deltaKcal', 'baseTargetKcal', 'targetKcal',
        'trainingDayTargetKcal', 'rangeMin', 'rangeMax', 'proteinG', 'carbsG', 'fatG',
        'fiberG', 'waterMl', 'ffmKg',
        'includeActivityInTarget', 'isYouthGuidance', 'summary', 'tips',
    ];
    const e = object(raw, allowed);
    const out = {};
    if (e.source != null) {
        if (!['ai', 'formula'].includes(e.source)) invalid();
        out.source = e.source;
    }
    if (e.model != null) out.model = string(e.model, 1, 80);
    for (const key of ['bmr', 'driReferenceKcal', 'neatTdee', 'weeklyAvgTdee', 'avgTrainingSessionKcal',
        'baseTargetKcal', 'targetKcal', 'trainingDayTargetKcal', 'rangeMin', 'rangeMax']) {
        if (e[key] != null) out[key] = limit(e[key], 0, 20000);
    }
    if (e.deltaKcal != null) out.deltaKcal = limit(e.deltaKcal, -5000, 5000);
    for (const key of ['proteinG', 'carbsG', 'fatG', 'fiberG']) {
        if (e[key] != null) out[key] = limit(e[key], 0, 2000);
    }
    if (e.waterMl != null) out.waterMl = limit(e.waterMl, 0, 20000);
    if (e.ffmKg != null) out.ffmKg = limit(e.ffmKg, 15, 250);
    if (e.includeActivityInTarget != null) {
        if (typeof e.includeActivityInTarget !== 'boolean') invalid();
        out.includeActivityInTarget = e.includeActivityInTarget;
    }
    if (e.isYouthGuidance != null) {
        if (typeof e.isYouthGuidance !== 'boolean') invalid();
        out.isYouthGuidance = e.isYouthGuidance;
    }
    if (e.summary != null) out.summary = string(e.summary, 0, 1200);
    if (e.tips != null) {
        if (!Array.isArray(e.tips) || e.tips.length > 6) invalid();
        out.tips = e.tips.map(t => string(t, 1, 320));
    }
    return out;
}

export function validateEnergyProfile(raw) {
    if (raw === null) return null;
    const allowed = [
        'equation', 'level', 'heightCm',
        'weightKg', 'age', 'bodyFatPct', 'goal', 'pace',
        'trainingDaysPerWeek', 'sessionMinutes', 'extraCardio', 'sleepHours', 'notes',
        'includeActivityInTarget', 'manualKcalOverride', 'onboardingCompleted', 'estimatedAt', 'estimate',
    ];
    const p = object(raw, allowed);
    if (!['female', 'male'].includes(p.equation) || !energyLevels.includes(p.level)) invalid();
    const out = {
        equation: p.equation,
        level: p.level,
        heightCm: limit(p.heightCm, 80, 250),
    };
    if (p.weightKg != null) out.weightKg = limit(p.weightKg, 25, 350);
    if (p.age != null) out.age = limit(p.age, 14, 120, true);
    if (p.bodyFatPct != null) out.bodyFatPct = limit(p.bodyFatPct, 3, 70);
    if (p.goal != null) {
        if (!energyGoals.includes(p.goal)) invalid();
        out.goal = p.goal;
    }
    if (p.pace != null) {
        if (!energyPaces.includes(p.pace)) invalid();
        out.pace = p.pace;
    }
    if (p.trainingDaysPerWeek != null) out.trainingDaysPerWeek = limit(p.trainingDaysPerWeek, 0, 7, true);
    if (p.sessionMinutes != null) out.sessionMinutes = limit(p.sessionMinutes, 10, 300);
    if (p.extraCardio != null) {
        if (!extraCardioLevels.includes(p.extraCardio)) invalid();
        out.extraCardio = p.extraCardio;
    }
    if (p.sleepHours != null) out.sleepHours = limit(p.sleepHours, 3, 16);
    if (p.notes != null) out.notes = string(p.notes, 0, 300);
    if (p.includeActivityInTarget != null) {
        if (typeof p.includeActivityInTarget !== 'boolean') invalid();
        out.includeActivityInTarget = p.includeActivityInTarget;
    }
    if (p.manualKcalOverride != null) {
        if (typeof p.manualKcalOverride !== 'boolean') invalid();
        out.manualKcalOverride = p.manualKcalOverride;
    }
    if (p.onboardingCompleted != null) {
        if (typeof p.onboardingCompleted !== 'boolean') invalid();
        out.onboardingCompleted = p.onboardingCompleted;
    }
    if (p.estimatedAt != null) out.estimatedAt = string(p.estimatedAt, 1, 40);
    if (p.estimate != null) out.estimate = validateEstimateSnapshot(p.estimate);
    if (JSON.stringify(out).length > 8000) invalid();
    return out;
}

export function diaryPreferences(value) {
    const b = object(value, ['cupMl', 'sections', 'energyProfile', ...nutrients]);
    const result = { cupMl: limit(b.cupMl, 50, 2000, true) };
    if (!Array.isArray(b.sections) || b.sections.length > sections.length ||
        new Set(b.sections).size !== b.sections.length || b.sections.some(s => !sections.includes(s))) invalid();
    result.sections = b.sections;
    for (const key of nutrients) result[key] = b[key] == null ? null : limit(b[key], 1, key === 'kcal' ? 20000 : 2000, true);
    if ('energyProfile' in b) {
        result.energyProfile = validateEnergyProfile(b.energyProfile);
    }
    return result;
}

export function energySurvey(value) {
    const allowed = [
        'equation', 'age', 'weightKg', 'heightCm', 'bodyFatPct', 'level', 'goal', 'pace',
        'trainingDaysPerWeek', 'sessionMinutes', 'extraCardio', 'sleepHours', 'notes',
        'includeActivityInTarget', 'saveWeightToBody',
    ];
    const b = object(value, allowed);
    if (!['female', 'male'].includes(b.equation)) invalid();
    if (!energyLevels.includes(b.level)) invalid();
    if (!energyGoals.includes(b.goal)) invalid();
    const pace = b.pace == null ? 'moderate' : b.pace;
    if (!energyPaces.includes(pace)) invalid();
    const extraCardio = b.extraCardio == null ? 'none' : b.extraCardio;
    if (!extraCardioLevels.includes(extraCardio)) invalid();
    return {
        equation: b.equation,
        age: limit(Number(b.age), 14, 100, true),
        weightKg: limit(Number(b.weightKg), 30, 250),
        heightCm: limit(Number(b.heightCm), 110, 230),
        bodyFatPct: b.bodyFatPct == null || b.bodyFatPct === '' ? null : limit(Number(b.bodyFatPct), 4, 65),
        level: b.level,
        goal: b.goal,
        pace,
        trainingDaysPerWeek: limit(Number(b.trainingDaysPerWeek ?? 4), 0, 7, true),
        sessionMinutes: limit(Number(b.sessionMinutes ?? 60), 15, 180),
        extraCardio,
        sleepHours: limit(Number(b.sleepHours ?? 7.5), 4, 12),
        notes: b.notes == null ? '' : string(b.notes, 0, 300),
        includeActivityInTarget: b.includeActivityInTarget !== false,
        saveWeightToBody: Boolean(b.saveWeightToBody),
    };
}

export function walkActivity(value) {
    const b = object(value, ['distanceKm', 'durationMin', 'inclinePct', 'addToSteps', 'customCalories', 'label']);
    return {
        distanceKm: limit(Number(b.distanceKm), 0.05, 100),
        durationMin: limit(Number(b.durationMin), 1, 720),
        inclinePct: b.inclinePct == null || b.inclinePct === '' ? 0 : limit(Number(b.inclinePct), 0, 30),
        addToSteps: b.addToSteps !== false,
        customCalories: b.customCalories == null || b.customCalories === '' ? null : limit(Number(b.customCalories), 1, 10000, true),
        label: b.label == null || b.label === '' ? null : string(b.label, 1, 80),
    };
}

export function strengthBurnInput(value) {
    const b = object(value, ['calories', 'appliedToBudget', 'source', 'summary', 'perExercise']);
    const calories = b.calories === null ? null : limit(Number(b.calories), 0, 10000, true);
    const source = b.source == null ? 'manual' : b.source;
    if (!['ai', 'biomechanical', 'manual'].includes(source)) invalid();
    const appliedToBudget = b.appliedToBudget !== false;
    const summary = b.summary == null ? null : string(b.summary, 0, 600);
    let perExercise = null;
    if (b.perExercise != null) {
        if (!Array.isArray(b.perExercise) || b.perExercise.length > 40) invalid();
        perExercise = b.perExercise.map(item => {
            const p = object(item, ['workoutLogId', 'exerciseName', 'kcalPerRep', 'totalKcal', 'biomechanicsNote']);
            return {
                workoutLogId: string(p.workoutLogId, 1, 160),
                exerciseName: string(p.exerciseName, 1, 160),
                kcalPerRep: limit(Number(p.kcalPerRep), 0, 50),
                totalKcal: limit(Number(p.totalKcal), 0, 5000, true),
                biomechanicsNote: p.biomechanicsNote == null ? '' : string(p.biomechanicsNote, 0, 350),
            };
        });
    }
    return { calories, appliedToBudget, source, summary, perExercise };
}
