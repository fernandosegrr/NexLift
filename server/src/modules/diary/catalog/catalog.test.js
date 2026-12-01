import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSearchIndex, foldText, normalizeQueryTokens, stemSpanishWord } from './normalize.js';
import { buildLegacyCnfItems, parseUsdaDataset } from './parseUsda.js';
import { lookupProduct } from '../products.js';
import { diaryEntry } from '../validation.js';
import { BACKUP_VERSION, checksum, sealBackup, validateBackup } from '../../../services/backupFormat.js';
import { readBackup } from '../../../services/backupLegacy.js';

const rootDir = fileURLToPath(new URL('../../../../../', import.meta.url));
const manifestPath = path.join(rootDir, 'server/data/food-catalog-manifest.json');
const snapshotPath = path.join(rootDir, 'server/data/food-catalog-snapshot.json.gz');

test('normalización español-MX: acentos, plurales y variantes ortográficas', () => {
    assert.equal(foldText('Tortilla de Maíz!!'), 'tortilla de maiz');
    assert.equal(stemSpanishWord('frijoles'), 'frijol');
    assert.equal(stemSpanishWord('bisteces'), 'bistec');
    assert.equal(stemSpanishWord('bistecs'), 'bistec');
    assert.equal(stemSpanishWord('yogurts'), 'yogur');
    assert.equal(stemSpanishWord('yogurth'), 'yogur');
    assert.equal(stemSpanishWord('sandias'), 'sandia');
    assert.equal(stemSpanishWord('jitomates'), 'jitomate');

    assert.deepEqual(normalizeQueryTokens('Tortillas de Maíz'), ['tortilla', 'maiz']);
    assert.deepEqual(normalizeQueryTokens('Frijoles refritos'), ['frijol', 'refrito']);
    assert.deepEqual(normalizeQueryTokens('Pechugas de pollo asadas'), ['pechuga', 'pollo', 'asada']);
    assert.deepEqual(normalizeQueryTokens('Yogurt griego sin azúcar'), ['yogur', 'griego', 'sin', 'azucar']);

    const idx = buildSearchIndex({
        nameEs: 'Jitomate rojo crudo',
        aliases: ['tomate rojo', 'jitomate bola'],
        nameOriginal: 'Tomatoes, red, ripe, raw',
        preparation: 'crudo',
    });
    assert(idx.searchTokens.includes('jitomate'));
    assert(idx.searchTokens.includes('jit'));
    assert(idx.searchTokens.includes('tomate'));
    assert(idx.searchTokens.includes('crudo'));
});

test('parser USDA FDC distingue desconocido (null) de 0, calcula 100 ml solo con densidad verificable y reporta omitidos', () => {
    const sample = [
        // 1. Completo con porciones y cero real en grasa
        {
            fdcId: 900001,
            description: 'Egg white, raw',
            foodCategory: { description: 'Dairy and Egg Products' },
            foodNutrients: [
                { nutrient: { number: '208', unitName: 'kcal' }, amount: 52 },
                { nutrient: { number: '203', unitName: 'g' }, amount: 10.9 },
                { nutrient: { number: '205', unitName: 'g' }, amount: 0.7 },
                { nutrient: { number: '204', unitName: 'g' }, amount: 0 },
            ],
            foodPortions: [{ amount: 1, gramWeight: 33, modifier: 'large', measureUnit: { name: 'undetermined' } }],
        },
        // 2. Parcial (falta energía kcal -> null, nunca 0 inventado)
        {
            fdcId: 900002,
            description: 'Watermelon, seedless, raw',
            foodCategory: { description: 'Fruits and Fruit Juices' },
            foodNutrients: [
                { nutrient: { number: '203', unitName: 'g' }, amount: 0.61 },
                { nutrient: { number: '205', unitName: 'g' }, amount: 7.55 },
                { nutrient: { number: '204', unitName: 'g' }, amount: 0.15 },
            ],
            foodPortions: [],
        },
        // 3. Bebida con densidad verificable (1 cup = 240 ml = 244 g -> 1.0167 g/ml)
        {
            fdcId: 900003,
            description: 'Milk, whole, 3.25% milkfat',
            foodCategory: { description: 'Dairy and Egg Products' },
            foodNutrients: [
                { nutrient: { number: '208', unitName: 'kcal' }, amount: 61 },
                { nutrient: { number: '203', unitName: 'g' }, amount: 3.15 },
                { nutrient: { number: '205', unitName: 'g' }, amount: 4.8 },
                { nutrient: { number: '204', unitName: 'g' }, amount: 3.25 },
            ],
            foodPortions: [{ amount: 1, gramWeight: 244, modifier: 'cup', measureUnit: { name: 'cup' } }],
        },
        // 4. Carbos negativos por diferencia dentro de tolerancia (-0.4 -> 0)
        {
            fdcId: 900004,
            description: 'Beef, top sirloin, raw',
            foodCategory: { description: 'Beef Products' },
            foodNutrients: [
                { nutrient: { number: '208', unitName: 'kcal' }, amount: 140 },
                { nutrient: { number: '203', unitName: 'g' }, amount: 22 },
                { nutrient: { number: '205', unitName: 'g' }, amount: -0.4 },
                { nutrient: { number: '204', unitName: 'g' }, amount: 5.5 },
            ],
            foodPortions: [],
        },
        // 5. Sin macronutrientes -> omitido con motivo
        {
            fdcId: 900005,
            description: 'Empty analyte entry',
            foodNutrients: [{ nutrient: { number: '301', unitName: 'mg' }, amount: 10 }],
        },
    ];

    const { items, stats } = parseUsdaDataset({
        foods: sample,
        source: 'usda-foundation',
        sourceVersion: '2026-10-29',
    });

    assert.equal(stats.totalInput, 5);
    assert.equal(stats.accepted, 4);
    assert.equal(stats.complete, 3);
    assert.equal(stats.incomplete, 1);
    assert.equal(stats.skipped, 1);
    assert.equal(stats.skipReasons.no_macronutrients, 1);
    assert.equal(stats.clampedNegativeCarbs, 1);
    assert.equal(stats.liquidBasisMl, 1);

    const egg = items.find(i => i.externalId === '900001');
    assert.equal(egg.fat, 0);
    assert.equal(egg.completeness, 'complete');
    assert.equal(egg.basisUnit, 'g');
    assert.equal(egg.portions[0].grams, 33);

    const partial = items.find(i => i.externalId === '900002');
    assert.equal(partial.kcal, null);
    assert.equal(partial.completeness, 'partial');

    const milk = items.find(i => i.externalId === '900003');
    assert.equal(milk.basisUnit, 'ml');
    assert(milk.kcal > 61.5 && milk.kcal < 62.5);
    assert(milk.portions.some(p => p.ml === 240));

    const beef = items.find(i => i.externalId === '900004');
    assert.equal(beef.carbs, 0);
});

test('buildLegacyCnfItems conserva 30 claves cnf-2015:* con atribución OGL-Canada', () => {
    const out = buildLegacyCnfItems([
        { foodKey: 'cnf-2015:1', name: 'Plátano', aliases: 'banana', baseGrams: 100, kcal: 89, protein: 1.1, carbs: 22.8, fat: 0.3 },
    ]);
    assert.equal(out.length, 1);
    assert.equal(out[0].id, 'cnf-2015:1');
    assert.equal(out[0].source, 'cnf-2015');
    assert.equal(out[0].sourceLicense, 'OGL-Canada');
});

test('lookupProduct soporta líquidos por 100 ml, marca nutrientes incompletos y rechaza líquidos sin base 100 ml', async () => {
    const validEan = '7501055300075';
    const liquidOk = await lookupProduct(async () => ({
        product_name_es: 'Leche entera',
        brands: 'Lala',
        product_quantity_unit: 'ml',
        serving_quantity: 240,
        serving_quantity_unit: 'ml',
        serving_size: '1 vaso (240 ml)',
        nutriments: { 'energy-kcal_100ml': 60, proteins_100ml: 3.1, carbohydrates_100ml: 4.8, fat_100ml: 3.2 },
    }), validEan);
    assert.equal(liquidOk.match.basisUnit, 'ml');
    assert.equal(liquidOk.match.portionGrams, 240);
    assert.equal(liquidOk.match.portionLabel, '1 vaso (240 ml)');
    assert.equal(liquidOk.match.missingNutrients, undefined);

    const liquidWithout100ml = await lookupProduct(async () => ({
        product_name_es: 'Jugo sin base ml',
        product_quantity_unit: 'ml',
        nutriments: { 'energy-kcal_100g': 45, proteins_100g: 0.5, carbohydrates_100g: 10, fat_100g: 0 },
    }), validEan);
    assert.equal(liquidWithout100ml.match, null);

    const partialSolid = await lookupProduct(async () => ({
        product_name_es: 'Galletas integrales',
        product_quantity_unit: 'g',
        nutriments: { 'energy-kcal_100g': 420, proteins_100g: 8, carbohydrates_100g: 68 },
    }), validEan);
    assert.equal(partialSolid.match.basisUnit ?? 'g', 'g');
    assert.deepEqual(partialSolid.match.missingNutrients, ['fat']);
    assert.equal(partialSolid.match.fat, 0);
});

test('snapshot verificado en server/data coincide con manifiesto SHA-256 y cubre fuentes oficiales y términos MX', async () => {
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    const gz = await readFile(snapshotPath);
    const actualSha = createHash('sha256').update(gz).digest('hex');
    assert.equal(actualSha, manifest.snapshotSha256);

    const payload = JSON.parse(gunzipSync(gz).toString('utf8'));
    assert.equal(payload.items.length, manifest.totalItems);
    assert(payload.items.length >= 8200, 'Debe contener Foundation Foods + SR Legacy + CNF');

    const bySource = new Map();
    let partialCount = 0;
    let liquidCount = 0;
    let mxCurated = 0;
    for (const item of payload.items) {
        bySource.set(item.source, (bySource.get(item.source) ?? 0) + 1);
        if (item.completeness === 'partial') partialCount++;
        if (item.basisUnit === 'ml') liquidCount++;
        if (item.isMexicanCurated) mxCurated++;
    }
    assert((bySource.get('usda-foundation') ?? 0) >= 400);
    assert((bySource.get('usda-sr-legacy') ?? 0) >= 7700);
    assert.equal(bySource.get('cnf-2015'), 30);
    assert(partialCount >= 30, 'Debe preservar alimentos reales con nutrientes desconocidos');
    assert(liquidCount >= 500, 'Debe incluir líquidos con conversión verificable a 100 ml');
    assert(mxCurated >= 120, 'Debe incluir curación MX verificada');

    // Los 12 términos obligatorios deben resolverse por tokens normalizados
    const requiredQueries = [
        'tortilla de maíz', 'tortilla de maiz', 'bolillo', 'frijoles refritos', 'bistec',
        'milanesa', 'chorizo', 'pechuga de pollo', 'atún', 'atun', 'arroz cocido',
        'jitomate', 'sandía', 'sandia', 'yogur griego', 'yogurt griego',
    ];
    for (const q of requiredQueries) {
        const tokens = normalizeQueryTokens(q);
        const matches = payload.items.filter(item => tokens.every(t => item.searchTokens.includes(t)));
        assert(matches.length >= 1, `Sin coincidencia en snapshot para: ${q}`);
    }
});

test('validación y respaldo v9 preservan entradas antiguas (v8) y nuevos metadatos de catálogo', () => {
    const validated = diaryEntry({
        meal: 'lunch',
        name: 'Tortilla de maíz',
        grams: 52,
        baseGrams: 100,
        kcal: 218,
        protein: 5.7,
        carbs: 44.6,
        fat: 2.85,
        foodKey: 'usda-sr-legacy:175035',
        source: 'usda-sr-legacy',
        sourceVersion: '2018-04',
        externalId: '175035',
        basisUnit: 'g',
        portionLabel: '2 tortillas (52 g)',
        portionQuantity: 2,
        preparation: 'cocido',
        missingNutrients: [],
    });
    assert.equal(validated.basisUnit, 'g');
    assert.equal(validated.portionLabel, '2 tortillas (52 g)');
    assert.equal(validated.portionQuantity, 2);
    assert.equal(validated.sourceVersion, '2018-04');
    assert.equal(validated.externalId, '175035');

    // Respaldo v9 con una entrada completa y una con nutriente desconocido
    assert.equal(BACKUP_VERSION, 9);
    const now = '2026-12-01T12:00:00.000Z';
    const userId = 'u_cat_test';
    const baseData = {
        User: [{ id: userId, username: 'cat', email: 'cat@synthetic.invalid', firstName: 'Ana', lastName: 'MX', phone: null, birthDate: null, avatarUrl: null, createdAt: now, updatedAt: now, creatineReminderEnabled: false, creatineReminderTime: '16:00' }],
        Routine: [], RoutineBlock: [], RoutineDay: [], Exercise: [], WorkoutLog: [], SetLog: [],
        PersonalRecord: [], BodyLog: [], Goal: [], RestLog: [], CardioSession: [], CardioSegment: [],
        TrainingProfile: [], SuggestionLog: [], CoachCheckIn: [], CoachExerciseConfig: [], CoachMeasurement: [], CoachSuggestion: [],
        DiaryDay: [{ id: 'day1', userId, date: '2026-12-01', waterMl: 500, steps: null, notes: '', supplements: [], closed: false }],
        DiaryEntry: [{
            id: `d_${'a'.repeat(64)}`, dayId: 'day1', meal: 'lunch', name: 'Sandía sin semilla cruda',
            grams: 150, baseGrams: 100, kcal: 0, protein: 0.61, carbs: 7.55, fat: 0.15,
            foodKey: 'usda-foundation:2710820', source: 'usda-foundation', barcode: null,
            basisUnit: 'g', portionLabel: null, portionQuantity: null, preparation: 'crudo',
            sourceVersion: '2026-10-29', externalId: '2710820', missingNutrients: ['kcal'],
            createdAt: now,
        }],
        DiaryPreferences: [],
        DiaryMealTemplate: [],
    };
    const sealed = sealBackup(baseData, { generatedAt: now });
    assert.equal(sealed.backupSchemaVersion, 9);
    assert.ok(sealed.exclusions.FoodCatalogItem);
    assert.doesNotThrow(() => validateBackup(sealed));

    // Simular respaldo antiguo v8 (sin las 7 columnas nuevas) y comprobar upgrade transparente a v9
    const v8Data = structuredClone(baseData);
    for (const field of ['basisUnit', 'portionLabel', 'portionQuantity', 'preparation', 'sourceVersion', 'externalId', 'missingNutrients']) {
        delete v8Data.DiaryEntry[0][field];
    }
    v8Data.DiaryEntry[0].source = 'catalog';
    const v8 = sealBackup(v8Data, { generatedAt: now });
    delete v8.integrity;
    delete v8.exclusions.FoodCatalogItem;
    v8.backupSchemaVersion = 8;
    v8.integrity = { algorithm: 'sha256', sha256: checksum(v8) };
    const adapted = readBackup(v8);
    assert.equal(adapted.backup.backupSchemaVersion, 9);
    assert.equal(adapted.backup.data.DiaryEntry[0].basisUnit, null);
    assert.equal(adapted.backup.data.DiaryEntry[0].kcal, 0);
    assert.deepEqual(adapted.backup.data.DiaryEntry[0].missingNutrients, []);
});
