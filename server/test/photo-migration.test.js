// The photo migration against a fake database and a fake Cloudinary.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migratePhotos, rollbackPhotos } from '../deploy/migrate-photos.mjs';
import { parsePhotoRef } from '../src/infrastructure/external/photos.js';

const PUBLIC = 'https://res.cloudinary.com/demo/image/upload/v17/nexlift/abc.jpg';
const CATBOX = 'https://files.catbox.moe/zzz.png';
const ELSEWHERE = 'https://example.com/me.jpg';

function world() {
    const rows = {
        user: [{ id: 'A', avatarUrl: PUBLIC }],
        bodyLog: [{ id: 'l1', userId: 'A', photoUrl: PUBLIC }, { id: 'l2', userId: 'A', photoUrl: CATBOX },
            { id: 'l3', userId: 'A', photoUrl: ELSEWHERE }, { id: 'l4', userId: 'A', photoUrl: 'cld:nexlift/u/A/done.jpg' }, { id: 'l5', userId: 'A', photoUrl: null }]
    };
    const table = name => ({
        findMany: async () => rows[name].map(row => ({ ...row })),
        updateMany: async ({ where, data }) => {
            const match = rows[name].filter(row => Object.entries(where).every(([key, value]) => row[key] === value));
            match.forEach(row => Object.assign(row, data));
            return { count: match.length };
        }
    });
    const assets = new Map([['upload:nexlift/abc', 'jpg']]);
    const calls = [];
    const cloudinary = {
        uploader: {
            rename: async (from, to, options) => {
                calls.push(['rename', from, to, options]);
                const format = assets.get(`${options.type}:${from}`);
                if (!format) throw new Error('Resource not found');
                assets.delete(`${options.type}:${from}`); assets.set(`${options.to_type}:${to}`, format);
                return { public_id: to, format };
            },
            upload: async (url, options) => {
                calls.push(['upload', url, options]);
                assets.set(`${options.type}:${options.public_id}`, 'png');
                return { public_id: options.public_id, format: 'png' };
            }
        },
        api: { resource: async (id, { type }) => { if (!assets.has(`${type}:${id}`)) throw new Error('missing'); return { public_id: id, format: assets.get(`${type}:${id}`) }; } }
    };
    const journal = [];
    const options = { prisma: { user: table('user'), bodyLog: table('bodyLog') }, cloudinary, cloudName: 'demo',
        record: entry => journal.push(entry), log: () => {} };
    return { rows, assets, calls, journal, options };
}
const values = ({ rows }) => [rows.user[0].avatarUrl, ...rows.bodyLog.map(row => row.photoUrl)];

test('por defecto solo simula: no llama a Cloudinary ni escribe nada', async () => {
    const fake = world(), before = values(fake);
    const summary = await migratePhotos(fake.options);
    assert.deepEqual(fake.calls, []);
    assert.deepEqual(fake.journal, []);
    assert.deepEqual(values(fake), before);
    assert.deepEqual(summary, { applied: false, move: 1, copy: 1, skipped: 1, failed: 0, records: 3 });
});

test('al aplicar mueve las públicas, copia las de Catbox y repetirlo no cambia nada', async () => {
    const fake = world();
    const summary = await migratePhotos({ ...fake.options, apply: true });
    assert.deepEqual(summary, { applied: true, move: 1, copy: 1, skipped: 1, failed: 0, records: 3 });
    const [avatar, shared, catbox, elsewhere] = values(fake);
    assert.equal(avatar, shared);
    assert.equal(parsePhotoRef(avatar).ownerId, 'A');
    assert.equal(parsePhotoRef(catbox).format, 'png');
    assert.equal(elsewhere, ELSEWHERE);
    const [, from, , options] = fake.calls.find(call => call[0] === 'rename');
    assert.equal(from, 'nexlift/abc');
    assert.deepEqual([options.type, options.to_type, options.invalidate, options.overwrite], ['upload', 'authenticated', true, false]);
    assert.equal(fake.calls.find(call => call[0] === 'upload')[2].type, 'authenticated');
    assert.ok(!fake.assets.has('upload:nexlift/abc'), 'no debe quedar copia pública');
    const done = fake.calls.length;
    assert.equal((await migratePhotos({ ...fake.options, apply: true })).records, 0);
    assert.equal(fake.calls.length, done);
});

test('si una corrida anterior movió la foto y se cortó antes de guardar, la termina', async () => {
    const fake = world();
    const interrupted = { ...fake.options, apply: true, prisma: { ...fake.options.prisma,
        user: { ...fake.options.prisma.user, updateMany: async () => { throw new Error('conexión perdida'); } },
        bodyLog: { ...fake.options.prisma.bodyLog, updateMany: async () => { throw new Error('conexión perdida'); } } } };
    assert.equal((await migratePhotos(interrupted)).failed, 2);
    const summary = await migratePhotos({ ...fake.options, apply: true });
    assert.equal(summary.failed, 0);
    assert.ok(values(fake).slice(0, 3).every(parsePhotoRef));
});

test('la vuelta atrás restaura las direcciones y devuelve las fotos movidas', async () => {
    const fake = world(), before = values(fake);
    await migratePhotos({ ...fake.options, apply: true });
    await rollbackPhotos({ ...fake.options, entries: fake.journal, apply: false });
    assert.notDeepEqual(values(fake), before);
    const summary = await rollbackPhotos({ ...fake.options, entries: fake.journal, apply: true });
    assert.equal(summary.failed, 0);
    assert.deepEqual(values(fake), before);
    assert.ok(fake.assets.has('upload:nexlift/abc'));
});

test('un fallo en una foto no detiene las demás', async () => {
    const fake = world();
    fake.assets.clear();
    const summary = await migratePhotos({ ...fake.options, apply: true });
    assert.equal(summary.failed, 1);
    assert.equal(fake.rows.user[0].avatarUrl, PUBLIC);
    assert.ok(parsePhotoRef(fake.rows.bodyLog[1].photoUrl));
});

test('con límite migra solo las primeras, para probar antes con una', async () => {
    const fake = world();
    const summary = await migratePhotos({ ...fake.options, apply: true, limit: 1 });
    assert.deepEqual([summary.move, summary.copy, summary.records], [1, 0, 2]);
    assert.equal(fake.rows.bodyLog[1].photoUrl, CATBOX);
    assert.equal(fake.calls.length, 1);
});
