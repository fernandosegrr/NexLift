import { DiaryError } from './validation.js';

export const maximumIngredients = 12;
const maximumPhotoBytes = 6 * 1024 * 1024;
const formats = new Map([
    ['image/jpeg', ['jpeg', bytes => bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))]],
    ['image/png', ['png', bytes => bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))]],
    ['image/webp', ['webp', bytes => bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP']],
]);
const incompatible = () => new DiaryError('Usa una foto JPG, PNG o WebP que se pueda abrir.', 415);
const invalidResponse = () => new DiaryError('El análisis devolvió un resultado inválido. Reintenta o termina manualmente.', 502);

const nameLength = 120;
const preparationLength = 100;
const ingredientFields = {
    name: { type: 'string', pattern: `^.{1,${nameLength}}$` },
    preparation: { type: 'string', pattern: `^.{0,${preparationLength}}$` },
    grams: { type: 'number', minimum: 0.1, maximum: 10000 },
};
export const photoAnalysisSchema = {
    type: 'object', additionalProperties: false, required: ['items'],
    properties: { items: { type: 'array', maxItems: maximumIngredients, items: {
        type: 'object', additionalProperties: false, required: Object.keys(ingredientFields), properties: ingredientFields,
    } } },
};

export function readPhotoAnalysis(value) {
    if (!value || Object.keys(value).length !== 1 || !Array.isArray(value.items) || value.items.length > maximumIngredients) throw invalidResponse();
    return { items: value.items.map(row => {
        if (!row || Array.isArray(row) || Object.keys(row).length !== 3 ||
            typeof row.name !== 'string' || !row.name.trim() || row.name.length > nameLength ||
            typeof row.preparation !== 'string' || row.preparation.length > preparationLength ||
            /\p{Cc}/u.test(row.name + row.preparation) ||
            !Number.isFinite(row.grams) || row.grams < ingredientFields.grams.minimum || row.grams > ingredientFields.grams.maximum) throw invalidResponse();
        return { name: row.name.trim(), preparation: row.preparation.trim(), grams: row.grams };
    }) };
}

async function sanitizePhoto(body) {
    const { image, mimeType } = body ?? {};
    const allowed = formats.get(mimeType);
    if (typeof image !== 'string' || !allowed || Object.keys(body).length !== 2) throw incompatible();
    const [format, matchesSignature] = allowed;
    const tooLarge = () => new DiaryError('La foto preparada supera 6 MB. Prueba con una imagen más pequeña.', 413);
    if (image.length > 4 * Math.ceil(maximumPhotoBytes / 3)) throw tooLarge();
    const bytes = Buffer.from(image, 'base64');
    if (bytes.length > maximumPhotoBytes) throw tooLarge();
    if (!matchesSignature(bytes) || bytes.toString('base64') !== image) throw incompatible();
    const { default: sharp } = await import('sharp');
    try {
        const source = sharp(bytes, { limitInputPixels: 36_000_000, failOn: 'warning' });
        const metadata = await source.metadata();
        if (metadata.format !== format || (metadata.pages ?? 1) !== 1) throw incompatible();
        // Re-encode the oriented raster. Sharp discards EXIF, GPS, XMP and other input metadata by default.
        return await source.autoOrient().resize(1536, 1536, { fit: 'inside', withoutEnlargement: true })
            .flatten({ background: '#ffffff' }).jpeg({ quality: 85 }).toBuffer();
    } catch {
        throw incompatible();
    }
}

export async function analyzeDiaryPhoto(provider, body) {
    if (!provider) throw new DiaryError('El análisis de fotos no está disponible. Puedes terminar manualmente.', 503);
    const photo = await sanitizePhoto(body);
    let result;
    try {
        result = await provider(photo);
    } catch (error) {
        if (error?.name === 'TimeoutError') {
            throw new DiaryError('El análisis tardó demasiado. Reintenta o termina manualmente.', 504);
        }
        if (error instanceof SyntaxError) throw invalidResponse();
        // Provider exceptions can contain request/response bodies. Keep them outside telemetry.
        throw new DiaryError('No se pudo analizar la foto. Reintenta o termina manualmente.', 503);
    }
    return readPhotoAnalysis(result);
}
