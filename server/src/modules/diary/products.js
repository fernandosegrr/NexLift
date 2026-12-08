import { barcodeCode, DiaryError, diaryEntry, nutrients } from './validation.js';

export function diaryProductProvider(env, request = fetch) {
    if (env.NEXLIFT_DIARY_PRODUCTS_ENABLED === 'false' || env.NODE_ENV === 'test' ||
        process.env.NODE_ENV === 'test' || process.env.NODE_TEST_CONTEXT) return undefined;
    return async barcode => {
        const url = new URL('https://world.openfoodfacts.org/api/v2/product/' + barcode);
        url.searchParams.set('fields', 'product_name_es,product_name,brands,product_quantity_unit,serving_quantity_unit,serving_quantity,serving_size,nutrition_data_per,nutriments');
        const response = await request(url, {
            signal: AbortSignal.timeout(4800), redirect: 'error',
            headers: { Accept: 'application/json', 'User-Agent': 'NexLift/4.1 (food barcode lookup)' },
        });
        if (response.status === 404) return null;
        if (!response.ok) throw new Error('Product catalog unavailable');
        const { product } = await response.json();
        return product ?? null;
    };
}

const LIQUID_UNIT_RE = /^(ml|cl|dl|l|fl oz)$/i;

export async function lookupProduct(provider, value) {
    const barcode = barcodeCode(value);
    if (!provider) throw new DiaryError('El catálogo de códigos no está disponible. Puedes capturar la etiqueta.', 503);
    let product;
    try { product = await provider(barcode); }
    catch { throw new DiaryError('No se pudo consultar el código. Reintenta o captura la etiqueta.', 503); }
    if (!product) return { barcode, match: null };
    const names = [product.product_name_es || product.product_name, product.brands]
        .filter(part => typeof part === 'string' && part.trim());
    const name = names.join(' · ').trim().slice(0, 120);
    const units = [product.product_quantity_unit, product.serving_quantity_unit];
    const isLiquid = units.some(unit => LIQUID_UNIT_RE.test(unit ?? ''))
        || String(product.nutrition_data_per || '').trim().toLowerCase() === '100ml';

    const readMetricSet = (suffix) => {
        const keys = [`energy-kcal_${suffix}`, `proteins_${suffix}`, `carbohydrates_${suffix}`, `fat_${suffix}`];
        const values = keys.map(field => {
            const val = product.nutriments?.[field];
            return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : null;
        });
        const raw = keys.map(field => product.nutriments?.[field]);
        return { values, raw };
    };

    // En Open Food Facts muchos líquidos guardan valores por 100 ml en *_100ml o en *_100g cuando nutrition_data_per === '100ml'.
    let { values: numbers, raw: rawValues } = readMetricSet(isLiquid ? '100ml' : '100g');
    if (isLiquid && numbers.every(val => val == null) && String(product.nutrition_data_per || '').trim().toLowerCase() === '100ml') {
        ({ values: numbers, raw: rawValues } = readMetricSet('100g'));
    }
    const missing = nutrients.filter((_, index) => numbers[index] == null);

    // Si no tiene nombre, o es líquido sin ningún dato verificable por 100 ml, o falta todo, mandar a captura de etiqueta.
    if (!name || missing.length === nutrients.length) return { barcode, name, match: null };
    if (rawValues.some(val => val != null && (!Number.isFinite(val) || val < 0))) return { barcode, name, match: null };

    const servingQty = Number(product.serving_quantity);
    const hasServing = Number.isFinite(servingQty) && servingQty >= 0.5 && servingQty <= 5000 &&
        (!product.serving_quantity_unit || (isLiquid ? /^ml$/i.test(product.serving_quantity_unit) : /^g$/i.test(product.serving_quantity_unit)));

    try {
        const entryInput = {
            meal: 'breakfast', name, grams: 100, baseGrams: 100, source: 'open-food-facts', barcode,
            ...(isLiquid ? { basisUnit: 'ml' } : {}),
            ...(missing.length ? { missingNutrients: missing } : {}),
            ...Object.fromEntries(nutrients.map((key, index) => [key, numbers[index] ?? 0])),
        };
        const match = { ...diaryEntry(entryInput) };
        delete match.meal;
        delete match.grams;
        delete match.foodKey;
        if (hasServing) {
            match.portionGrams = servingQty;
            match.portionLabel = product.serving_size
                ? String(product.serving_size).trim().slice(0, 100)
                : `1 porción (${servingQty} ${isLiquid ? 'ml' : 'g'})`;
        }
        return { barcode, match };
    } catch (error) {
        if (!(error instanceof DiaryError)) throw error;
        return { barcode, name, match: null };
    }
}
