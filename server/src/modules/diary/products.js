import { barcodeCode, DiaryError, diaryEntry, nutrients } from './validation.js';

export function diaryProductProvider(env, request = fetch) {
    if (env.NEXLIFT_DIARY_PRODUCTS_ENABLED === 'false' || env.NODE_ENV === 'test' ||
        process.env.NODE_ENV === 'test' || process.env.NODE_TEST_CONTEXT) return undefined;
    return async barcode => {
        const url = new URL('https://world.openfoodfacts.org/api/v2/product/' + barcode);
        url.searchParams.set('fields', 'product_name_es,product_name,brands,product_quantity_unit,serving_quantity_unit,nutriments');
        const response = await request(url, {
            signal: AbortSignal.timeout(4800), redirect: 'error',
            headers: { Accept: 'application/json', 'User-Agent': 'NexLift/4.0 (food barcode lookup)' },
        });
        if (response.status === 404) return null;
        if (!response.ok) throw new Error('Product catalog unavailable');
        const { product } = await response.json();
        return product ?? null;
    };
}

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
    const fields = ['energy-kcal_100g', 'proteins_100g', 'carbohydrates_100g', 'fat_100g'];
    const numbers = fields.map(field => product.nutriments?.[field]);
    const units = [product.product_quantity_unit, product.serving_quantity_unit];
    if (!name || units.some(unit => /^(ml|cl|dl|l|fl oz)$/i.test(unit ?? '')) ||
        numbers.some(number => !Number.isFinite(number) || number < 0)) return { barcode, name, match: null };
    try {
        const { meal, grams, foodKey, ...match } = diaryEntry({
            meal: 'breakfast', name, grams: 100, baseGrams: 100, source: 'open-food-facts', barcode,
            ...Object.fromEntries(nutrients.map((key, index) => [key, numbers[index]])),
        });
        return { barcode, match };
    } catch (error) {
        if (!(error instanceof DiaryError)) throw error;
        return { barcode, name, match: null };
    }
}
