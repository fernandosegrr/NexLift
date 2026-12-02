import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ageOn, mondayOf, referenceKcal, sessionEnergy } from './activity.js';
import { diaryProductProvider, lookupProduct } from './products.js';
import { diaryNutrition, mealDraft, mealSnapshots } from './meal.js';
import { snapshotTemplate } from './templates.js';

const code = '7501234500005';
const item = { name: 'Tostadas de maíz', quantity: 35, unit: 'g', manual: { source: 'label', barcode: code,
    baseGrams: 100, kcal: 400, protein: 9, carbs: 71, fat: 9 } };

test('estimate by age on CDMX civil day, with adult 19+ and adolescent 14-18 DRI references', () => {
    const birth = new Date('2007-12-01T12:00:00.000Z');
    assert.equal(ageOn(birth, '2026-11-30'), 18);
    assert.equal(ageOn(birth, '2026-12-01'), 19);
    assert.equal(mondayOf('2026-01-01'), '2025-12-29');
    const configuration = { equation: 'male', level: 'low', heightCm: 175 };
    assert.equal(referenceKcal(28, 78, configuration), 2896);
    // Adolescentes 14-18 usan DRI NASEM 2023 con costo de crecimiento (+20 kcal)
    assert.equal(referenceKcal(18, 78, configuration), 3196);
    assert.equal(referenceKcal(13, 78, configuration), null);
    assert.equal(referenceKcal(null, 78, configuration), null);
    assert.equal(referenceKcal(28, null, configuration), null);
});

test('sessions without measurements remain unestimated and use age-specific METs otherwise', () => {
    assert.equal(sessionEnergy('strength', [{ durationMin: 30 }], 35, 75), 138);
    assert.equal(sessionEnergy('strength', [{ durationMin: 60 }], 35, 75), 276);
    assert.equal(sessionEnergy('strength', [{ durationMin: 30 }], 65, 75), 131);
    assert.equal(sessionEnergy('strength', [{ durationMin: 30 }], 17, 75), 138);
    assert.equal(sessionEnergy('strength', [{ durationMin: 30 }], 13, 75), null);
    assert.equal(sessionEnergy('strength', [{ durationMin: null }], 35, 75), null);
    assert.equal(sessionEnergy('otro', [{ durationMin: 20 }], 35, 75), null);
    assert.equal(sessionEnergy('caminadora', [{ durationMin: 20, speed: 4.8, incline: null }], 35, 75), null);
    assert.equal(sessionEnergy('caminadora', [{ durationMin: 20, speed: 4.8, incline: 0 }], 35, 75), 100);
    // Caminata 1 km en 15 min (4 km/h) para 80 kg
    assert.equal(sessionEnergy('caminata', [{ durationMin: 15, speed: 4, incline: 0 }], 17, 80), 61);
});

test('barcode validates checksums, supplies complete values from a mock or sends user to the label', async () => {
    const fixture = { product_name_es: 'Tostadas de maíz', brands: 'Marca sintética', nutriments: {
        'energy-kcal_100g': 410, proteins_100g: 0, carbohydrates_100g: 72, fat_100g: 10,
    } };
    let calls = 0;
    const mock = async value => { assert.equal(value, code); calls++; return fixture; };
    assert.equal(diaryProductProvider({ NODE_ENV: 'production', OPENAI_API_KEY: 'SYNTHETIC' }, mock), undefined);
    assert.deepEqual((await lookupProduct(mock, code)).match, {
        name: 'Tostadas de maíz · Marca sintética', source: 'open-food-facts', barcode: code,
        baseGrams: 100, kcal: 410, protein: 0, carbs: 72, fat: 10,
    });
    await assert.rejects(lookupProduct(mock, code.slice(0, -1) + '8'), error => error.status === 422);
    assert.equal(calls, 1);
    assert.equal((await lookupProduct(async () => null, code)).match, null);
    assert.equal((await lookupProduct(async () => ({ ...fixture, serving_quantity_unit: 'ml' }), code)).match, null);
    assert.equal((await lookupProduct(async () => ({ ...fixture, nutriments: {} }), code)).match, null);
    await assert.rejects(lookupProduct(async () => { throw new Error('offline'); }, code), error => error.status === 503);
});

test('recipes retain snapshot and source for repeating and reject implausible portion definitions', () => {
    const recipe = snapshotTemplate({ name: ' Tostadas ', kind: 'recipe', servings: 2, items: [item] });
    assert.deepEqual([recipe.name, recipe.items[0].source, recipe.items[0].barcode, recipe.items[0].baseGrams], ['Tostadas', 'label', code, 100]);
    const { grams, name, meal, ...snapshot } = recipe.items[0];
    const repeated = mealSnapshots(mealDraft({ meal: 'dinner', items: [{ name, quantity: grams / recipe.servings, unit: 'g', snapshot }] }));
    assert.deepEqual([meal, repeated[0].meal, repeated[0].source, repeated[0].barcode, diaryNutrition(repeated).kcal], ['breakfast', 'dinner', 'label', code, 70]);
    assert.throws(() => snapshotTemplate({ ...recipe, items: [{ ...item, quantity: 1 }], servings: 30 }), /por porción/);
});
