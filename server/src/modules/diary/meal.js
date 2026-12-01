import { foods } from '../../generated/diaryCatalog.cjs';
import { DiaryError, diaryEntry, grams, meals, nutrients } from './validation.js';
import { maximumIngredients } from './photoAnalysis.js';

const catalog = new Map(foods.map(food => [food.foodKey, food]));
const fixedWeights = new Map([['g', 1], ['kg', 1000], ['oz', 28.349523125]]);
const variableUnits = new Set(['ml', 'piece', 'tbsp', 'cup']);
const invalid = message => { throw new DiaryError(message ?? 'Revisa los ingredientes y las porciones.'); };
const fields = (value, allowed) => value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(key => allowed.includes(key));

export function mealDraft(body) {
    if (!fields(body, ['meal', 'items']) || !meals.includes(body.meal) ||
        !Array.isArray(body.items) || !body.items.length || body.items.length > maximumIngredients) invalid();
    return { meal: body.meal, items: body.items.map(row => {
        if (!fields(row, ['name', 'quantity', 'unit', 'unitGrams', 'foodKey', 'manual', 'snapshot'])) invalid();
        const { name, quantity, unit, unitGrams, foodKey, manual, snapshot } = row;
        const fixed = fixedWeights.get(unit);
        if (!fixed && !variableUnits.has(unit)) invalid();
        if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 10000) invalid();
        if (fixed ? unitGrams != null : !Number.isFinite(unitGrams)) invalid();
        const weight = grams(quantity * (fixed ?? grams(unitGrams)));
        if ([foodKey, manual, snapshot].filter(value => value != null).length !== 1) invalid('Elige el catálogo o captura los valores de cada ingrediente.');
        if (snapshot != null) {
            if (!fields(snapshot, ['baseGrams', 'foodKey', 'source', 'barcode', ...nutrients])) invalid();
            return { snapshot: diaryEntry({ ...snapshot, meal: body.meal, name, grams: weight }) };
        }
        if (foodKey != null) {
            if (typeof foodKey !== 'string' || !/^cnf-2015:\d{1,10}$/.test(foodKey)) invalid();
            // Validate the editable name independently of the current catalog contents.
            return { name: diaryEntry({ meal: body.meal, name, grams: weight, baseGrams: 100,
                kcal: 0, protein: 0, carbs: 0, fat: 0 }).name, grams: weight, foodKey };
        }
        if (!fields(manual, ['baseGrams', 'source', 'barcode', ...nutrients])) invalid();
        return diaryEntry({ ...manual, meal: body.meal, name, grams: weight });
    }) };
}

export function mealSnapshots(draft) {
    return draft.items.map(row => {
        if (row.snapshot) return row.snapshot;
        if (!row.foodKey) return row;
        const source = catalog.get(row.foodKey);
        if (!source) invalid('Un alimento ya no está en el catálogo. Elige otra opción o captura sus valores.');
        return diaryEntry({ meal: draft.meal, name: row.name, grams: row.grams, foodKey: row.foodKey, source: 'catalog', baseGrams: source.baseGrams,
            ...Object.fromEntries(nutrients.map(key => [key, source[key]])) });
    });
}

export function diaryNutrition(entries) {
    const result = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    for (const entry of entries) {
        const ratio = entry.grams / entry.baseGrams;
        for (const key of nutrients) result[key] += entry[key] * ratio;
    }
    return result;
}
