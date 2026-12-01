import { isNutrientMissing, metrics, sourceLabels } from './diaryData';

export { sourceLabels };
export const maximumIngredients = 12;
export const units = { g: ['g', 1], kg: ['kg', 1000], oz: ['oz', 28.349523125], ml: ['ml'], piece: ['pieza'], tbsp: ['cucharada'], cup: ['taza'] };
export const blankManual = { baseGrams: '100', kcal: '', protein: '', carbs: '', fat: '', source: 'manual' };

export function rowWeight(row) {
    const unitDef = units[row.unit];
    if (row.unit === 'ml' && (row.catalogFood?.basisUnit === 'ml' || row.saved?.basisUnit === 'ml')) {
        return Number(row.quantity);
    }
    return Number(row.quantity) * (unitDef?.[1] ?? Number(row.unitGrams));
}

const valueKeys = ['baseGrams', ...metrics.map(metric => metric.key)];

export function draftRow({
    name = '',
    preparation = '',
    grams = '',
    quantity = grams,
    unit = 'g',
    unitGrams = '',
    manual = null,
    saved = null,
    foodKey = '',
    suggestedFood = null,
    matches = [],
} = {}) {
    const pickedFood = suggestedFood && typeof suggestedFood === 'object' ? suggestedFood : null;
    const resolvedUnit = !unit || unit === 'g'
        ? ((pickedFood?.basisUnit === 'ml' || saved?.basisUnit === 'ml') ? 'ml' : 'g')
        : unit;
    return {
        id: crypto.randomUUID(),
        name,
        preparation: preparation || pickedFood?.preparation || '',
        quantity: String(quantity ?? ''),
        unit: resolvedUnit,
        unitGrams: String(unitGrams ?? ''),
        foodKey: foodKey || pickedFood?.foodKey || '',
        catalogFood: pickedFood,
        candidates: Array.isArray(matches) ? matches.slice(0, 5) : [],
        manual,
        saved,
    };
}

export function draftFromTemplate(template) {
    return template.items.map(item => {
        const { name, grams, meal: _meal, ...saved } = item;
        return draftRow({
            name,
            grams: Number((grams / template.servings).toPrecision(10)),
            unit: saved.basisUnit === 'ml' ? 'ml' : 'g',
            saved,
        });
    });
}

export function nutritionSnapshot(row) {
    const values = row.saved ?? row.catalogFood ?? row.manual;
    if (!values) return null;
    const base = Number(values.baseGrams ?? values.basisAmount ?? 100);
    if (!Number.isFinite(base) || base < 0.1) return null;

    const missing = Array.isArray(values.missingNutrients)
        ? values.missingNutrients
        : metrics.filter(m => values[m.key] == null).map(m => m.key);

    if (row.manual) {
        if (valueKeys.some(key => values[key] === '' || !Number.isFinite(Number(values[key])))) return null;
    } else if (missing.length === metrics.length) {
        return null;
    }

    const grams = rowWeight(row);
    if (!Number.isFinite(grams) || grams < 0.1 || grams > 10000) return null;

    return {
        grams,
        baseGrams: base,
        basisUnit: values.basisUnit ?? 'g',
        missingNutrients: missing,
        ...Object.fromEntries(metrics.map(({ key }) => [key, isNutrientMissing(values, key) ? 0 : Number(values[key])])),
    };
}

export function reviewedItems(rows) {
    if (!rows.length) throw new Error('Agrega por lo menos un alimento.');
    return rows.map(row => {
        const snap = nutritionSnapshot(row);
        if (!row.name.trim() || !snap) {
            throw new Error(`Revisa la porción y los datos nutricionales de ${row.name.trim() || 'cada ingrediente'}.`);
        }
        const isLiquidUnit = row.unit === 'ml' && (row.catalogFood?.basisUnit === 'ml' || row.saved?.basisUnit === 'ml');
        const info = row.manual ? {
            ...Object.fromEntries(valueKeys.map(key => [key, Number(row.manual[key])])),
            ...(row.manual.source ? { source: row.manual.source } : {}),
            ...(row.manual.barcode && row.manual.source === 'label' ? { barcode: row.manual.barcode } : {}),
        } : null;
        return {
            name: row.name.trim(),
            quantity: Number(row.quantity),
            unit: isLiquidUnit ? 'g' : row.unit,
            unitGrams: isLiquidUnit || units[row.unit]?.[1] ? null : Number(row.unitGrams),
            foodKey: row.foodKey || null,
            manual: info,
            ...(row.saved ? { snapshot: row.saved } : {}),
        };
    });
}
