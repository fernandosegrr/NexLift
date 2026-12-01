import { mexicoCityDateStr } from '../../logic.js';

export const meals = ['breakfast', 'lunch', 'dinner', 'snacks'];
export const sections = ['water', 'steps', 'notes', 'supplements'];
export const nutrients = ['kcal', 'protein', 'carbs', 'fat'];
export const energyLevels = ['inactive', 'low', 'active', 'very'];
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

export function diaryPreferences(value) {
    const b = object(value, ['cupMl', 'sections', 'energyProfile', ...nutrients]);
    const result = { cupMl: limit(b.cupMl, 50, 2000, true) };
    if (!Array.isArray(b.sections) || b.sections.length > sections.length ||
        new Set(b.sections).size !== b.sections.length || b.sections.some(s => !sections.includes(s))) invalid();
    result.sections = b.sections;
    for (const key of nutrients) result[key] = b[key] == null ? null : limit(b[key], 1, key === 'kcal' ? 20000 : 2000, true);
    if ('energyProfile' in b) {
        if (b.energyProfile === null) result.energyProfile = null;
        else {
            const { equation, level, heightCm } = object(b.energyProfile, ['equation', 'level', 'heightCm']);
            if (!['female', 'male'].includes(equation) || !energyLevels.includes(level)) invalid();
            result.energyProfile = { equation, level, heightCm: limit(heightCm, 80, 250) };
        }
    }
    return result;
}
