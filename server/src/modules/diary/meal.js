import { foods as legacyFoods } from '../../generated/diaryCatalog.cjs';
import { DiaryError, diaryEntry, grams, meals, nutrients } from './validation.js';
import { maximumIngredients } from './photoAnalysis.js';
import { presentCatalogFood } from './catalog/search.js';

const legacyCatalog = new Map(legacyFoods.map(food => [food.foodKey, {
    ...food,
    source: 'catalog',
    sourceVersion: '2015',
    externalId: String(food.foodKey).replace(/^cnf-2015:/, ''),
    basisUnit: 'g',
    missingNutrients: [],
}]));

const fixedWeights = new Map([['g', 1], ['kg', 1000], ['oz', 28.349523125]]);
const variableUnits = new Set(['ml', 'piece', 'tbsp', 'cup', 'portion']);
const foodKeyPattern = /^(?:cnf-2015|usda-foundation|usda-sr-legacy):[A-Za-z0-9_-]{1,40}$/;
const invalid = message => { throw new DiaryError(message ?? 'Revisa los ingredientes y las porciones.'); };
const fields = (value, allowed) => value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(key => allowed.includes(key));

export function mealDraft(body) {
    if (!fields(body, ['meal', 'items']) || !meals.includes(body.meal) ||
        !Array.isArray(body.items) || !body.items.length || body.items.length > maximumIngredients) invalid();
    return {
        meal: body.meal,
        items: body.items.map(row => {
            if (!fields(row, ['name', 'quantity', 'unit', 'unitGrams', 'portionLabel', 'foodKey', 'manual', 'snapshot'])) invalid();
            const { name, quantity, unit, unitGrams, portionLabel, foodKey, manual, snapshot } = row;
            const fixed = fixedWeights.get(unit);
            if (!fixed && !variableUnits.has(unit)) invalid();
            if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 10000) invalid();
            if (fixed ? unitGrams != null : !Number.isFinite(unitGrams)) invalid();
            const weight = grams(quantity * (fixed ?? grams(unitGrams)));
            if ([foodKey, manual, snapshot].filter(value => value != null).length !== 1) invalid('Elige el catálogo o captura los valores de cada ingrediente.');
            if (portionLabel != null && (typeof portionLabel !== 'string' || !portionLabel.trim() || portionLabel.length > 120)) invalid();
            const portionMeta = portionLabel
                ? { portionLabel: portionLabel.trim(), portionQuantity: quantity }
                : {};
            if (snapshot != null) {
                if (!fields(snapshot, [
                    'baseGrams', 'foodKey', 'source', 'barcode', 'basisUnit', 'portionLabel', 'portionQuantity',
                    'preparation', 'sourceVersion', 'externalId', 'missingNutrients', ...nutrients,
                ])) invalid();
                return { snapshot: diaryEntry({ ...snapshot, ...portionMeta, meal: body.meal, name, grams: weight }) };
            }
            if (foodKey != null) {
                if (typeof foodKey !== 'string' || !foodKeyPattern.test(foodKey)) invalid();
                // Validate the editable name independently of the current catalog contents.
                return {
                    name: diaryEntry({
                        meal: body.meal, name, grams: weight, baseGrams: 100,
                        kcal: 0, protein: 0, carbs: 0, fat: 0,
                    }).name,
                    grams: weight,
                    foodKey,
                    ...portionMeta,
                };
            }
            if (!fields(manual, ['baseGrams', 'source', 'barcode', 'basisUnit', 'preparation', 'missingNutrients', ...nutrients])) invalid();
            return diaryEntry({ ...manual, ...portionMeta, meal: body.meal, name, grams: weight });
        }),
    };
}

export async function loadCatalogMap(prisma, keys = []) {
    const map = new Map(legacyCatalog);
    const wanted = [...new Set(keys.filter(Boolean))];
    if (!wanted.length || !prisma?.foodCatalogItem) return map;
    const rows = await prisma.foodCatalogItem.findMany({ where: { id: { in: wanted } } });
    for (const row of rows) map.set(row.id, presentCatalogFood(row));
    return map;
}

export function mealSnapshots(draft, catalogMap = legacyCatalog) {
    return draft.items.map(row => {
        if (row.snapshot) return row.snapshot;
        if (!row.foodKey) return row;
        const source = catalogMap.get(row.foodKey) ?? legacyCatalog.get(row.foodKey);
        if (!source) invalid('Un alimento ya no está en el catálogo. Elige otra opción o captura sus valores.');
        const missingNutrients = Array.isArray(source.missingNutrients)
            ? source.missingNutrients
            : nutrients.filter(key => source[key] == null);
        return diaryEntry({
            meal: draft.meal,
            name: row.name,
            grams: row.grams,
            foodKey: row.foodKey,
            source: source.source && source.source !== 'cnf-2015' ? source.source : 'catalog',
            ...(source.sourceVersion ? { sourceVersion: source.sourceVersion } : {}),
            ...(source.externalId ? { externalId: source.externalId } : {}),
            ...(source.basisUnit ? { basisUnit: source.basisUnit } : {}),
            ...(source.preparation ? { preparation: source.preparation } : {}),
            ...(row.portionLabel ? { portionLabel: row.portionLabel, portionQuantity: row.portionQuantity } : {}),
            ...(missingNutrients.length ? { missingNutrients } : {}),
            baseGrams: source.baseGrams ?? source.basisAmount ?? 100,
            ...Object.fromEntries(nutrients.map(key => [key, source[key] ?? 0])),
        });
    });
}

export function diaryNutrition(entries) {
    const result = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    const incomplete = new Set();
    for (const entry of entries) {
        const ratio = entry.grams / entry.baseGrams;
        const missing = new Set(entry.missingNutrients ?? []);
        for (const key of nutrients) {
            if (missing.has(key)) incomplete.add(key);
            else result[key] += entry[key] * ratio;
        }
    }
    if (incomplete.size) result.incompleteNutrients = Array.from(incomplete);
    return result;
}
