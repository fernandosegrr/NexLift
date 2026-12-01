import { findDiaryFoods, foods } from '../../generated/diaryCatalog';
import { metrics } from './diaryData';

export const maximumIngredients = 12;
export const units = { g: ['g', 1], kg: ['kg', 1000], oz: ['oz', 28.349523125], ml: ['ml'], piece: ['pieza'], tbsp: ['cucharada'], cup: ['taza'] };
export const catalog = new Map(foods.map(food => [food.foodKey, food]));
export const blankManual = { baseGrams: '100', kcal: '', protein: '', carbs: '', fat: '', source: 'manual' };
export const sourceLabels = { catalog: 'Catálogo', manual: 'Captura manual', label: 'Etiqueta', 'open-food-facts': 'Open Food Facts' };
export const rowWeight = row => Number(row.quantity) * (units[row.unit][1] ?? Number(row.unitGrams));
const valueKeys = ['baseGrams', ...metrics.map(metric => metric.key)];

export function draftRow({ name = '', preparation = '', grams = '', quantity = grams, unit = 'g', manual = null, saved = null } = {}) {
    const choices = name && !manual && !saved ? findDiaryFoods(name) : [];
    return { id: crypto.randomUUID(), name, preparation, quantity: String(quantity), unit, unitGrams: '',
        foodKey: choices.length === 1 ? choices[0].foodKey : '', manual, saved };
}

export function draftFromTemplate(template) {
    return template.items.map(item => {
        const { name, grams, meal: _meal, ...saved } = item;
        return draftRow({ name, grams: Number((grams / template.servings).toPrecision(10)), saved });
    });
}

export function nutritionSnapshot(row) {
    const values = row.saved ?? catalog.get(row.foodKey) ?? row.manual;
    if (!values || valueKeys.some(key => values[key] === '' || !Number.isFinite(Number(values[key])))) return null;
    const grams = rowWeight(row);
    if (!Number.isFinite(grams) || grams < .1 || grams > 10000 || Number(values.baseGrams) < .1) return null;
    return { grams, ...Object.fromEntries(valueKeys.map(key => [key, Number(values[key])])) };
}

export function reviewedItems(rows) {
    if (!rows.length) throw new Error('Agrega por lo menos un alimento.');
    return rows.map(row => {
        if (!row.name.trim() || !nutritionSnapshot(row)) {
            throw new Error(`Revisa la porción y los datos nutricionales de ${row.name.trim() || 'cada ingrediente'}.`);
        }
        const info = row.manual ? {
            ...Object.fromEntries(valueKeys.map(key => [key, Number(row.manual[key])])),
            ...(row.manual.source ? { source: row.manual.source } : {}),
            ...(row.manual.barcode && row.manual.source === 'label' ? { barcode: row.manual.barcode } : {}),
        } : null;
        return {
            name: row.name.trim(), quantity: Number(row.quantity), unit: row.unit,
            unitGrams: units[row.unit][1] ? null : Number(row.unitGrams), foodKey: row.foodKey || null,
            manual: info, ...(row.saved ? { snapshot: row.saved } : {}),
        };
    });
}
