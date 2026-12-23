// Private photos over both real transports; database and Cloudinary are fakes.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';
import { createApp } from '../build/app/createApp.js';
import { createExpressApp } from '../src/app/createExpressApp.js';
import { createRuntime } from '../src/app/runtime.js';
import { createCoachService } from '../src/modules/coach/service.js';
import { createPhotoService } from '../src/infrastructure/external/photos.js';

const secret = 'synthetic-photo-secret';
const bearer = userId => ({ Authorization: `Bearer ${jwt.sign({ userId, tokenVersion: 0 }, secret)}`, 'Content-Type': 'application/json' });
const image = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8]);
const dataUrl = `data:image/jpeg;base64,${image.toString('base64')}`;

function world({ configured = true } = {}) {
    const users = new Map(['A', 'B'].map(id => [id, { id, username: id.toLowerCase(), avatarUrl: null, isActive: true, tokenVersion: 0 }]));
    const logs = new Map();
    let next = 0;
    const prisma = {
        user: {
            findUnique: async ({ where }) => users.get(where.id) ? { ...users.get(where.id) } : null,
            update: async ({ where, data }) => ({ ...Object.assign(users.get(where.id), data) })
        },
        bodyLog: {
            findUnique: async ({ where }) => logs.get(where.id) ? { ...logs.get(where.id) } : null,
            findFirst: async ({ where }) => [...logs.values()].find(l => l.id === where.id && l.userId === where.userId) || null,
            findMany: async ({ where }) => where.date?.gte ? [] : [...logs.values()].filter(l => l.userId === where.userId),
            create: async ({ data }) => { const log = { id: `log${++next}`, date: new Date(), photoUrl: null, weight: null, ...data }; logs.set(log.id, log); return { ...log }; },
            update: async ({ where, data }) => ({ ...Object.assign(logs.get(where.id), data) })
        }
    };
    const world = { users, logs, failUploads: false };
    const calls = world.calls = { uploads: [], delivered: [], fetched: [] };
    const cloudinary = {
        uploader: { upload: async (data, options) => { calls.uploads.push(options); if (world.failUploads) throw new Error('Cloudinary down'); return { public_id: options.public_id, format: 'jpg',
            secure_url: `https://res.cloudinary.com/demo/image/authenticated/s--permanent--/v1/${options.public_id}.jpg` }; } },
        url: (publicId, options) => { calls.delivered.push({ publicId, options }); return `https://res.cloudinary.com/demo/image/authenticated/s--x--/${publicId}.${options.format}`; }
    };
    const fetchImage = async url => { calls.fetched.push(String(url)); return new Response(image, { headers: { 'content-type': 'image/jpeg' } }); };
    const runtime = () => createRuntime({ prisma, config: { jwtSecret: secret, nodeEnv: 'test' },
        providers: { backupStore: {}, fetch: fetchImage, cloudinary, cloudinaryConfigured: configured } });
    return Object.assign(world, { runtime });
}

async function eachTransport(options, run) {
    for (const transport of ['express', 'fastify']) {
        const fake = world(options);
        let base, close;
        if (transport === 'express') {
            const server = createExpressApp({ runtime: fake.runtime() }).listen(0, '127.0.0.1'); await once(server, 'listening');
            base = `http://127.0.0.1:${server.address().port}`;
            close = () => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); };
        } else {
            const app = await createApp({ runtime: fake.runtime() }); await app.listen({ host: '127.0.0.1', port: 0 });
            base = app.listeningOrigin; close = () => app.close();
        }
        const call = async (route, { as, body, method = body ? 'POST' : 'GET' } = {}) => {
            const response = await fetch(base + route, { method, headers: as ? bearer(as) : {}, body: body && JSON.stringify(body) });
            const bytes = Buffer.from(await response.arrayBuffer());
            const json = response.headers.get('content-type')?.startsWith('application/json') ? JSON.parse(bytes) : null;
            return { status: response.status, headers: response.headers, bytes, json };
        };
        try { await run(call, fake); } finally { await close(); }
    }
}

const upload = async call => (await call('/api/body/log', { as: 'A', body: { photo: dataUrl } })).json.bodyLog;
const noSecrets = response => assert.doesNotMatch(response.bytes.toString(), /cld:|res\.cloudinary\.com|s--/);

test('una foto nueva se sube autenticada en la carpeta del usuario y no se guarda como URL', () => eachTransport({}, async (call, fake) => {
    const response = await call('/api/body/log', { as: 'A', body: { photo: dataUrl } });
    assert.equal(response.status, 201);
    assert.equal(fake.calls.uploads[0].type, 'authenticated');
    assert.match(fake.calls.uploads[0].public_id, /^nexlift\/u\/A\/[0-9a-f-]{36}$/);
    assert.match(fake.logs.get('log1').photoUrl, /^cld:nexlift\/u\/A\/[0-9a-f-]{36}\.jpg$/);
    assert.match(response.json.bodyLog.photo, /^\/api\/photos\/body\/log1\?/);
    noSecrets(response);
    for (const route of ['/api/body/logs', '/api/body/photos', '/api/body?includePhotos=true']) {
        const list = await call(route, { as: 'A' });
        assert.match(list.json[0].photo, /^\/api\/photos\/body\/log1\?/, route);
        assert.match(list.json[0].photoThumb, /s=thumb/, route);
        noSecrets(list);
    }
}));

test('la URL firmada entrega la imagen sin cabecera de sesión y caduca pronto', () => eachTransport({}, async (call, fake) => {
    const { photo } = await upload(call);
    const expires = Number(new URL(photo, 'http://x').searchParams.get('e')) * 1000;
    assert.ok(expires - Date.now() > 9 * 60000 && expires - Date.now() <= 20 * 60000);
    const delivered = await call(photo);
    assert.equal(delivered.status, 200);
    assert.deepEqual(delivered.bytes, image);
    assert.equal(delivered.headers.get('content-type'), 'image/jpeg');
    assert.match(delivered.headers.get('cache-control'), /^private/);
    assert.equal(fake.calls.delivered[0].options.type, 'authenticated');
    assert.equal(fake.calls.delivered[0].options.sign_url, true);
    mock.timers.enable({ apis: ['Date'], now: expires + 1000 });
    try { assert.equal((await call(photo)).status, 404); } finally { mock.timers.reset(); }
}));

test('una firma alterada, otro tamaño u otra foto no abren nada', () => eachTransport({}, async (call, fake) => {
    const { photo } = await upload(call);
    await upload(call);
    for (const altered of [photo.replace(/t=.{6}/, 't=AAAAAA'), photo.replace('s=full', 's=thumb'), photo.replace('log1', 'log2'),
        photo.replace(/e=(\d+)/, (_, e) => `e=${Number(e) + 600}`), photo.replace('/body/', '/avatar/'), '/api/photos/body/log1']) {
        assert.equal((await call(altered)).status, 404, altered);
    }
    assert.equal(fake.calls.fetched.length, 0);
}));

test('una referencia a la carpeta de otra cuenta no se sirve; la de una cuenta que ya no existe sí', () => eachTransport({}, async (call, fake) => {
    await upload(call);
    fake.logs.get('log1').photoUrl = 'cld:nexlift/u/B/secreta.jpg';
    const stolen = (await call('/api/body/photos', { as: 'A' })).json[0].photo;
    assert.equal((await call(stolen)).status, 404);
    fake.logs.get('log1').photoUrl = 'cld:nexlift/u/antes-de-restaurar/foto.jpg';
    const restored = (await call('/api/body/photos', { as: 'A' })).json[0].photo;
    assert.equal((await call(restored)).status, 200);
}));

test('el cliente no puede guardar una referencia ni una dirección que no sea https', () => eachTransport({}, async (call, fake) => {
    for (const [route, body] of [['/api/body/log', { photo: 'cld:nexlift/u/B/x.jpg' }], ['/api/body', { photo: 'cld:nexlift/u/B/x.jpg' }],
        ['/api/auth/avatar', { avatar: 'cld:nexlift/u/B/x.jpg' }], ['/api/auth/avatar', { avatar: 'javascript:alert(1)' }]]) {
        assert.equal((await call(route, { as: 'A', body })).status, 400, route);
    }
    assert.equal(fake.logs.size, 0);
    assert.equal(fake.users.get('A').avatarUrl, null);
}));

test('el avatar usa la misma entrega privada y al cambiarlo la URL anterior deja de servir', () => eachTransport({}, async (call, fake) => {
    const first = (await call('/api/auth/avatar', { as: 'A', body: { avatar: dataUrl } })).json.avatarUrl;
    assert.match(first, /^\/api\/photos\/avatar\/A\?/);
    assert.equal((await call(first)).status, 200);
    const me = await call('/api/auth/me', { as: 'A' });
    assert.match(me.json.avatarUrl, /^\/api\/photos\/avatar\/A\?/);
    noSecrets(me);
    await call('/api/auth/avatar', { as: 'A', body: { avatar: dataUrl } });
    assert.equal((await call(first)).status, 404);
    assert.match(fake.users.get('A').avatarUrl, /^cld:/);
}));

test('las fotos públicas anteriores se siguen viendo hasta migrarlas', () => eachTransport({}, async (call, fake) => {
    const old = 'https://res.cloudinary.com/demo/image/upload/v1/nexlift/old.jpg';
    fake.logs.set('log9', { id: 'log9', userId: 'A', date: new Date(), photoUrl: old, weight: null });
    for (const route of ['/api/body/logs', '/api/body/photos', '/api/body?includePhotos=true']) {
        const [first] = (await call(route, { as: 'A' })).json;
        assert.equal(first.photo, old, route);
        // Sin miniatura propia: el cliente la sigue pidiendo a Cloudinary.
        assert.ok(!('photoThumb' in first), route);
    }
    const empty = (await call('/api/body', { as: 'A', body: { weight: 80 } })).json.bodyLog;
    assert.ok(!('photoThumb' in empty));
}));

test('sin Cloudinary responde un error claro y no sube a ningún otro sitio', () => eachTransport({ configured: false }, async (call, fake) => {
    for (const [route, body] of [['/api/auth/avatar', { avatar: dataUrl }], ['/api/body/log', { photo: dataUrl }], ['/api/body', { photo: dataUrl }]]) {
        const response = await call(route, { as: 'A', body });
        assert.equal(response.status, 503, route);
        assert.equal(response.json.code, 'PHOTOS_NOT_CONFIGURED', route);
        assert.match(response.json.error, /Cloudinary/);
    }
    const mixed = await call('/api/body/log', { as: 'A', body: { photo: dataUrl, weight: 80 } });
    assert.equal(mixed.status, 201);
    assert.equal(mixed.json.photoFailed, true);
    assert.match(mixed.json.photoError, /Cloudinary/);
    assert.deepEqual(fake.calls.fetched, []);
    assert.deepEqual(fake.calls.uploads, []);
}));

test('Coach sigue mostrando las fotos privadas, con enlaces firmados', async () => {
    const { photoLink } = createPhotoService({ JWT_SECRET: secret });
    const none = { findMany: async () => [] };
    const body = [{ id: 'log1', date: new Date(Date.now() - 86400000), weight: 80, muscleMass: null, photoUrl: 'cld:nexlift/u/A/uno.jpg' }];
    const tx = { workoutLog: none, exercise: none, coachExerciseConfig: none, coachCheckIn: none, coachMeasurement: none, routineBlock: none,
        bodyLog: { findMany: async () => body } };
    const coach = createCoachService({ prisma: { $transaction: async work => work(tx) }, photoLink });
    const { photos } = (await coach.report('A', 28)).hypertrophy;
    assert.equal(photos.length, 1);
    assert.match(photos[0].url, /^\/api\/photos\/body\/log1\?/);
});

test('si Cloudinary falla, la foto sola responde 502 y las medidas se conservan', () => eachTransport({}, async (call, fake) => {
    fake.failUploads = true;
    assert.equal((await call('/api/body/log', { as: 'A', body: { photo: dataUrl } })).status, 502);
    const mixed = await call('/api/body/log', { as: 'A', body: { photo: dataUrl, weight: 80 } });
    assert.equal(mixed.status, 201);
    assert.equal(mixed.json.photoFailed, true);
    assert.equal(fake.logs.size, 1);
    assert.equal((await call('/api/body', { as: 'A', body: { photo: dataUrl } })).status, 502);
}));
