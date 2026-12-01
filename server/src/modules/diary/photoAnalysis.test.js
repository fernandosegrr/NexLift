import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';
import { analyzeDiaryPhoto, readPhotoAnalysis } from './photoAnalysis.js';
import { diaryPhotoModel, diaryPhotoProvider, photoAnalysisRequest } from './photoProvider.js';
import { diaryNutrition, mealDraft, mealSnapshots } from './meal.js';

const item = { name: 'Plátano', preparation: 'Crudo', grams: 118 };
const request = (bytes, mimeType = 'image/jpeg') => ({ image: bytes.toString('base64'), mimeType });
const fixture = () => sharp({ create: { width: 24, height: 16, channels: 3, background: '#e6bd76' } });

test('diary photo strips GPS and other metadata before handing bytes to the provider', async () => {
    const input = await fixture().jpeg().withExif({
        IFD0: { Artist: 'synthetic-test' },
        IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '19/1 26/1 0/1', GPSLongitudeRef: 'W', GPSLongitude: '99/1 8/1 0/1' },
    }).withMetadata({ orientation: 6 }).toBuffer();
    const original = await sharp(input).metadata();
    assert(original.exif);
    assert(original.exif.includes(Buffer.from('synthetic-test')));
    assert(original.exif.includes(Buffer.from([0x25, 0x88, 0x04, 0x00])), 'The fixture contains the little-endian GPS IFD pointer');
    assert.equal(original.orientation, 6);
    const result = await analyzeDiaryPhoto(async cleaned => {
        const { format, width, height, exif, xmp, iptc } = await sharp(cleaned).metadata();
        assert.equal(format, 'jpeg');
        assert.equal(width, 16);
        assert.equal(height, 24);
        assert.deepEqual([exif, xmp, iptc], [undefined, undefined, undefined]);
        return { items: [item] };
    }, request(input));
    assert.deepEqual(result, { items: [item] });
});

test('diary photo rejects invalid input before any provider call', async () => {
    const png = await fixture().png().toBuffer();
    let calls = 0;
    const provider = () => { calls++; throw new Error(); };
    for (const [body, status] of [
        [request(png), 415],
        [request(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')), 415],
        [request(png.subarray(0, 16), 'image/png'), 415],
        [{ image: '===', mimeType: 'image/jpeg' }, 415],
        [{ image: 'A'.repeat(4 * 1024 * 1024 * 2 + 4), mimeType: 'image/jpeg' }, 413],
    ]) await assert.rejects(analyzeDiaryPhoto(provider, body), { status });
    assert.equal(calls, 0);
});

test('diary photo validates model output and returns safe timeout, refusal and unavailable outcomes', async () => {
    const body = request(await fixture().jpeg().toBuffer());
    for (const invalid of [{}, { items: [{ ...item, kcal: 100 }] }, { items: [{ ...item, grams: '118' }] },
        { items: [{ ...item, name: ' ' }] }, { items: Array(13).fill(item) }]) {
        assert.throws(() => readPhotoAnalysis(invalid), { status: 502 });
    }
    assert.deepEqual(readPhotoAnalysis({ items: [] }), { items: [] });
    await assert.rejects(analyzeDiaryPhoto(async () => { throw new DOMException('private', 'TimeoutError'); }, body),
        error => error.status === 504 && !error.message.includes('private'));
    await assert.rejects(analyzeDiaryPhoto(async () => { throw new SyntaxError('private'); }, body),
        error => error.status === 502 && !error.message.includes('private'));
    await assert.rejects(analyzeDiaryPhoto(async () => ({ items: null }), body), { status: 502 });
    await assert.rejects(analyzeDiaryPhoto(undefined, body), { status: 503 });
});

test('scanner uses documented vision ID with Responses API storage disabled and stays disabled under tests', () => {
    assert.equal(diaryPhotoModel, 'gpt-6-luna');
    const config = { OPENAI_API_KEY: 'synthetic-key', NEXLIFT_DIARY_PHOTO_ENABLED: 'true' };
    assert.equal(diaryPhotoProvider({ ...config, NODE_ENV: 'test' }), undefined);
    assert.equal(diaryPhotoProvider({ ...config, NODE_ENV: 'production' }), undefined);
    const payload = photoAnalysisRequest(diaryPhotoModel, Buffer.from([1, 2, 3]));
    assert.equal(payload.input[0].content[0].image_url, 'data:image/jpeg;base64,AQID');
    assert.equal(payload.store, false);
    assert.equal(payload.text.format.strict, true);
    assert.deepEqual(payload.text.format.schema.properties.items.items.required, ['name', 'preparation', 'grams']);
});

test('reviewed unit conversions and trusted sources produce immutable diary nutrition snapshots', () => {
    const body = { meal: 'lunch', items: [
        { name: 'Plátano chico', quantity: 1.5, unit: 'piece', unitGrams: 90, foodKey: 'cnf-2015:1704' },
        { name: 'Aderezo', quantity: 2, unit: 'tbsp', unitGrams: 17, manual: { baseGrams: 30, kcal: 70, protein: 1, carbs: 2, fat: 6 } },
    ] };
    const snapshots = mealSnapshots(mealDraft(body));
    assert.equal(snapshots[0].name, 'Plátano chico');
    assert.equal(snapshots[0].grams, 135);
    assert.equal(snapshots[0].baseGrams, 100);
    assert.equal(snapshots[0].kcal, 89);
    assert.equal(snapshots[1].grams, 34);
    const nutrition = diaryNutrition(snapshots);
    assert.equal(nutrition.kcal, 89 * 1.35 + 70 * (34 / 30));
    assert.equal(nutrition.carbs, 22.84 * 1.35 + 2 * (34 / 30));
    for (const extra of [{ unitGrams: undefined }, { kcal: 0 }, { foodKey: null }]) {
        assert.throws(() => mealDraft({ ...body, items: [{ ...body.items[0], ...extra }] }), { status: 422 });
    }
    assert.throws(() => mealSnapshots(mealDraft({ ...body, items: [{ ...body.items[0], foodKey: 'cnf-2015:0' }] })), { status: 422 });
});
