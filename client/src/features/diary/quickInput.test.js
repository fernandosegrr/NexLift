import { describe, expect, it } from 'vitest';
import { dictatedRows, isProductCode } from './quickInput';
import { draftFromTemplate, reviewedItems } from './mealDraftData';

describe('registro rápido de Diario', () => {
    it('interprets editable es-MX examples without guessing the weight of a piece or cup', () => {
        const rows = dictatedRows('150 gramos de arroz blanco; dos piezas de tortilla de maíz y una taza de frijoles; 1,5 g de sal');
        expect(rows.map(row => [row.name, row.quantity, row.unit, row.unitGrams])).toEqual([
            ['arroz blanco', '150', 'g', ''], ['tortilla de maíz', '2', 'piece', ''],
            ['frijoles', '1', 'cup', ''], ['sal', '1.5', 'g', ''],
        ]);
        expect(dictatedRows('aguacate')[0].quantity).toBe('');
        expect(dictatedRows('25g de aguacate')[0].quantity).toBe('25');
        expect(dictatedRows('un aguacate')[0].name).toBe('aguacate');
        expect(() => reviewedItems(rows)).toThrow(/Revisa/);
    });

    it('keeps zeros, the label code, and values of the frozen nutrition basis when scaling a recipe', () => {
        const code = '7501234500005';
        expect(isProductCode(code)).toBe(true);
        expect(isProductCode(code.slice(0, -1) + '8')).toBe(false);
        const [row] = draftFromTemplate({ servings: 2, items: [{ meal: 'breakfast', name: 'Tortilla', grams: 60,
            baseGrams: 100, kcal: 220, protein: 6, carbs: 44, fat: 0, barcode: code, source: 'label' }] });
        expect(reviewedItems([row])[0]).toMatchObject({ quantity: 30, unit: 'g', snapshot: { barcode: code, source: 'label', fat: 0, baseGrams: 100 } });
    });
});
