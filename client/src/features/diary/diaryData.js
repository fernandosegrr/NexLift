import { Coffee, Sun, Moon, Apple } from 'lucide-react';

export const mealGroups = [
    { id: 'breakfast', label: 'Desayuno', Icon: Coffee },
    { id: 'lunch', label: 'Comida', Icon: Sun },
    { id: 'dinner', label: 'Cena', Icon: Moon },
    { id: 'snacks', label: 'Colaciones', Icon: Apple },
];
export const sectionLabels = { water: 'Agua', steps: 'Pasos', notes: 'Notas', supplements: 'Suplementos' };
export const metrics = [
    { key: 'kcal', label: 'Energía', unit: 'kcal' },
    { key: 'protein', label: 'Proteína', unit: 'g' },
    { key: 'carbs', label: 'Carbos', unit: 'g' },
    { key: 'fat', label: 'Grasas', unit: 'g' },
];
export const sourceLabels = {
    'usda-foundation': 'USDA Foundation',
    'usda-sr-legacy': 'USDA SR Legacy',
    'cnf-2015': 'CNF 2015',
    'open-food-facts': 'Open Food Facts',
    catalog: 'Catálogo',
    manual: 'Captura manual',
    label: 'Etiqueta',
};
export const preparationFilters = [
    { id: '', label: 'Todos' },
    { id: 'crudo', label: 'Crudo' },
    { id: 'cocido', label: 'Cocido' },
    { id: 'asado', label: 'Asado' },
    { id: 'frito', label: 'Frito' },
    { id: 'enlatado', label: 'Enlatado' },
];

export const formatBasisUnit = item => (item?.basisUnit === 'ml' ? 'ml' : 'g');

export function isNutrientMissing(item, key) {
    if (!item) return true;
    if (item[key] == null) return true;
    return Array.isArray(item.missingNutrients) && item.missingNutrients.includes(key);
}

export function totals(entries) {
    const total = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    for (const item of entries) {
        if (!item) continue;
        const base = Number(item.baseGrams ?? item.basisAmount ?? 100);
        const qty = Number(item.grams);
        if (!Number.isFinite(base) || base <= 0 || !Number.isFinite(qty) || qty < 0) continue;
        const ratio = qty / base;
        for (const { key } of metrics) {
            if (isNutrientMissing(item, key)) continue;
            const val = Number(item[key]);
            if (Number.isFinite(val)) total[key] += val * ratio;
        }
    }
    return total;
}

const formatter = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });
export const amount = (value, whole = false) => formatter.format(whole ? Math.round(value) : value);

export function formatEntryMetric(item, key, gramsOverride) {
    if (isNutrientMissing(item, key)) return 'Sin dato';
    const qty = gramsOverride != null ? Number(gramsOverride) : Number(item.grams);
    const base = Number(item.baseGrams ?? item.basisAmount ?? 100);
    if (!Number.isFinite(qty) || !Number.isFinite(base) || base <= 0) return '—';
    const value = Number(item[key]) * (qty / base);
    const meta = metrics.find(m => m.key === key);
    return `${amount(value, key === 'kcal')} ${meta?.unit ?? ''}`.trim();
}

export const isoAnchor = date => new Date(date + 'T12:00:00Z');
export const weekday = date => new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' }).format(isoAnchor(date));
export const shortDate = date => new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'America/Mexico_City' }).format(isoAnchor(date));
