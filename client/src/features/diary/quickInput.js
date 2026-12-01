import { draftRow, maximumIngredients } from './mealDraftData';

export function isProductCode(code) {
    if (typeof code !== 'string' || !/^(?:\d{8}|\d{12,14})$/.test(code)) return false;
    return [...code].reverse().reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1), 0) % 10 === 0;
}

const words = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, diez: 10, cien: 100, media: .5, medio: .5 };
const word = Object.keys(words).join('|');
const number = `(?:\\d+(?:[.,]\\d+)?|${word})`;
const unitPatterns = [
    ['g', 'g|gramos?'], ['kg', 'kg|kilos?(?:gramos?)?'], ['oz', 'oz|onzas?'],
    ['ml', 'ml|mililitros?'], ['piece', 'piezas?|unidades?'], ['tbsp', 'cucharadas?'], ['cup', 'tazas?'],
];
const pattern = new RegExp(`^(${number})(?:\\s+([\\p{L}]+))?(?:\\s+(?:de\\s+)?(.*))?$`, 'iu');
const supportedUnits = unitPatterns.map(([key, expression]) => [key, new RegExp(`^(?:${expression})$`, 'i')]);
const divider = new RegExp(`[\\n;]+|,(?!\\d)|\\s+y\\s+(?=${number}\\b)`, 'i');

export function dictatedRows(text) {
    const phrases = text.split(divider).map(value => value.trim()).filter(Boolean);
    if (!phrases.length) throw new Error('Escribe o dicta al menos un alimento.');
    if (phrases.length > maximumIngredients) throw new Error('Agrega hasta 12 ingredientes por confirmación.');
    return phrases.map(phrase => {
        const match = pattern.exec(phrase.replace(/^(\d+(?:[.,]\d+)?)(?=\p{L})/u, '$1 '));
        if (!match) return draftRow({ name: phrase });
        const [, rawQuantity, candidate, rest] = match;
        const unit = supportedUnits.find(([, expression]) => expression.test(candidate))?.[0];
        const name = unit ? rest ?? '' : [candidate, rest].filter(Boolean).join(' ');
        return draftRow({ name, quantity: words[rawQuantity.toLowerCase()] ?? Number(rawQuantity.replace(',', '.')), unit: unit ?? 'piece' });
    });
}
