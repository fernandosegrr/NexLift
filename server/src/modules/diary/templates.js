import { diaryEntry, DiaryError, meals } from './validation.js';
import { mealDraft, mealSnapshots } from './meal.js';

export function templateDetails({ name, kind, servings } = {}) {
    if (typeof name !== 'string' || !name.trim() || name.length > 80 || name.includes('\0') ||
        !['meal', 'recipe'].includes(kind) || !Number.isInteger(servings) || servings < 1 || servings > 30 ||
        (kind === 'meal' && servings !== 1)) throw new DiaryError('Revisa el nombre y las porciones de la receta o comida.');
    return { name: name.trim(), kind, servings };
}

export function validateTemplateItems(items, servings) {
    if (!Array.isArray(items) || !items.length || items.length > 12) throw new DiaryError('Revisa los alimentos guardados.');
    for (const item of items) {
        diaryEntry(item);
        if (item.grams / servings < .1) throw new DiaryError('Cada alimento debe aportar al menos 0.1 g por porción.');
    }
}

export function snapshotTemplate({ name, kind, servings, items } = {}, catalogMap) {
    const details = templateDetails({ name, kind, servings });
    const snapshots = mealSnapshots(mealDraft({ meal: meals[0], items }), catalogMap);
    validateTemplateItems(snapshots, servings);
    return { ...details, items: snapshots };
}
