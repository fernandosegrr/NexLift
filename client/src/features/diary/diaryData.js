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

export function totals(entries) {
    const total = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    for (const item of entries) {
        const ratio = item.grams / item.baseGrams;
        for (const { key } of metrics) total[key] += item[key] * ratio;
    }
    return total;
}

const formatter = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });
export const amount = (value, whole = false) => formatter.format(whole ? Math.round(value) : value);
export const isoAnchor = date => new Date(date + 'T12:00:00Z');
export const weekday = date => new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' }).format(isoAnchor(date));
export const shortDate = date => new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'America/Mexico_City' }).format(isoAnchor(date));
