// Entrega exactamente una vez de lo guardado sin señal. El servidor falso
// implementa el contrato de POST /workouts/sync; el real se prueba contra
// PostgreSQL desechable en server/test/offline-sync.integration.test.js.
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { mexicoCityDateStr } from '../utils/dates.js';

const sets = [{ weight: 80, reps: 5, rpe: 8, completed: true }];
const heavier = [{ weight: 85, reps: 5, rpe: 8, completed: true }];
const NOW = '2026-10-18T18:00:00.000Z';

function session(id = 'A') {
    localStorage.setItem('nexlift_token', `x.${btoa(JSON.stringify({ userId: id }))}.x`);
    localStorage.setItem('nexlift_user', JSON.stringify({ id }));
}
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const numbered = list => list.map((set, i) => ({ weightRight: null, repsRight: null, ...set, id: `s${i}`, setNumber: i + 1 }));
const same = (a, b) => a.length === b.length && a.every((set, i) => ['weight', 'reps', 'rpe'].every(k => set[k] === b[i][k]));

function fakeServer() {
    const logs = new Map(), rests = new Map(), requests = [];
    const day = iso => mexicoCityDateStr(new Date(iso));
    const server = {
        logs, rests, requests, loseNext: false, failWith: null,
        add(id, exerciseId, list, date = NOW) { logs.set(id, { id, exerciseId, notes: null, date, sets: numbered(list) }); },
        posts: () => requests.filter(r => r.method === 'POST'),
        async fetch(url, options = {}) {
            const path = new URL(url).pathname.replace(/^\/api/, '');
            const method = options.method || 'GET';
            const body = options.body ? JSON.parse(options.body) : undefined;
            requests.push({ method, path, body });
            if (server.failWith) return server.failWith(body);
            if (method !== 'POST' || path !== '/workouts/sync') return json(404, { error: 'Not found' });
            const response = apply(body);
            if (server.loseNext) { server.loseNext = false; throw new TypeError('response lost'); }
            return response;
        }
    };
    function apply(body) {
        const { operationId: id, kind, performedAt } = body;
        const reply = (status, state, extra) => json(status, { operationId: id, status: state, ...extra });
        if (kind === 'rest') {
            const existing = rests.get(id) || [...rests.values()].find(r => day(r.date) === day(performedAt));
            if (existing) return reply(200, existing.id === id ? 'replayed' : 'deduplicated', { restLog: existing });
            const restLog = { id, userId: 'A', note: body.note || 'Día de descanso', date: performedAt };
            rests.set(id, restLog);
            return reply(201, 'applied', { restLog });
        }
        if (kind === 'create') {
            if (logs.has(id)) return reply(200, 'replayed', { workoutLog: logs.get(id) });
            const today = [...logs.values()].filter(l => l.exerciseId === body.exerciseId && day(l.date) === day(performedAt));
            const equal = today.find(l => same(l.sets, body.sets));
            if (equal) return reply(200, 'deduplicated', { workoutLog: equal });
            if (today.length && !body.force) return json(409, { error: 'conflict', code: 'SYNC_CONFLICT', workoutLog: today[0] });
            const workoutLog = { id, exerciseId: body.exerciseId, notes: body.notes ?? null, date: performedAt, sets: numbered(body.sets) };
            logs.set(id, workoutLog);
            return reply(201, 'applied', { workoutLog });
        }
        const log = logs.get(body.logId);
        if (!log) return json(404, { error: 'missing', code: 'SYNC_TARGET_MISSING' });
        if (same(log.sets, body.sets)) return reply(200, 'replayed', { workoutLog: log });
        if (!body.force && !(body.baseSets && same(log.sets, body.baseSets))) {
            return json(409, { error: 'conflict', code: 'SYNC_CONFLICT', workoutLog: log });
        }
        log.sets = numbered(body.sets);
        return reply(200, 'applied', { workoutLog: log });
    }
    return server;
}

let server;
beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));
    const store = new Map();
    vi.stubGlobal('localStorage', {
        getItem: k => store.get(k) ?? null,
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: k => store.delete(k),
        key: i => [...store.keys()][i] ?? null,
        get length() { return store.size; }
    });
    const held = new Set();
    vi.stubGlobal('navigator', { onLine: true, locks: { request: async (name, options, callback) => {
        if (held.has(name)) {
            if (options.ifAvailable) return callback(null);
            while (held.has(name)) await Promise.resolve();
        }
        held.add(name);
        try { return await callback({}); } finally { held.delete(name); }
    } } });
    vi.stubGlobal('window', { addEventListener: vi.fn(), dispatchEvent: vi.fn(), location: { pathname: '/login' } });
    server = fakeServer();
    vi.stubGlobal('fetch', vi.fn((...args) => server.fetch(...args)));
    session();
});
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });

// A fresh module graph is what a reload or a second tab gets.
async function app() {
    vi.resetModules();
    const api = await import('./api.js');
    const queue = await import('./offlineQueue.js');
    const sync = await import('./offlineSync.js');
    await vi.advanceTimersByTimeAsync(0); // page-open kickoff
    return { ...api, ...queue, ...sync };
}
const offline = () => { navigator.onLine = false; };
const online = () => { navigator.onLine = true; };
const all = q => q.getQueue({ includeSynced: true });
const oldItem = (id, patch) => localStorage.setItem(`nexlift_offline_op_v2:${id}`, JSON.stringify({
    version: 2, id, op: 'logWorkout', payload: { exerciseId: 'ex1', sets, notes: null }, timestamp: Date.parse(NOW),
    ownerId: 'A', originalDay: '2026-10-18', status: 'blocked', reason: 'unsafe_create', attempts: 1,
    nextRetryAt: null, mutationDispatched: false, ...patch
}));

describe('sin señal y regreso', () => {
    it('la sesión llega sola, una vez, con su fecha original', async () => {
        const first = await app();
        offline();
        expect(await first.api.logWorkout('ex1', sets)).toMatchObject({ queued: true });
        expect(server.requests).toHaveLength(0);
        vi.setSystemTime(Date.now() + 40 * 60000); // the app was closed for a while
        online();
        const reloaded = await app(); // reopening alone must deliver it
        await reloaded.replayOfflineQueue();
        expect(server.posts()).toHaveLength(1);
        expect(server.posts()[0].body).toMatchObject({ kind: 'create', exerciseId: 'ex1', performedAt: NOW, sets });
        expect(server.posts()[0].body.operationId).toBe(all(reloaded)[0].id);
        expect([...server.logs.values()].map(l => l.date)).toEqual([NOW]);
        expect(all(reloaded)[0].status).toBe('synced');
    });
    it('un cambio de día en CDMX no bloquea y conserva el día original', async () => {
        vi.setSystemTime(new Date('2026-10-19T05:59:00Z'));
        const q = await app();
        offline();
        await q.api.logWorkout('ex1', sets);
        await q.api.logRestDay('lesión');
        vi.setSystemTime(new Date('2026-10-21T15:00:00Z'));
        online();
        await q.replayOfflineQueue();
        expect([...server.logs.values()].map(l => l.date)).toEqual(['2026-10-19T05:59:00.000Z']);
        expect([...server.rests.values()].map(r => r.date)).toEqual(['2026-10-19T05:59:00.000Z']);
        expect(all(q).map(i => i.status)).toEqual(['synced', 'synced']);
    });
});

describe('respuesta perdida', () => {
    it('el reintento usa el mismo identificador y no duplica', async () => {
        const q = await app();
        server.loseNext = true;
        expect(await q.api.logWorkout('ex1', sets)).toMatchObject({ queued: true });
        expect(server.logs.size).toBe(1);
        vi.setSystemTime(Date.now() + 6000);
        const reloaded = await app();
        await reloaded.replayOfflineQueue();
        const ids = server.posts().map(r => r.body.operationId);
        expect(ids).toHaveLength(2);
        expect(new Set(ids).size).toBe(1);
        expect(server.logs.size).toBe(1);
        expect(all(reloaded)[0].status).toBe('synced');
    });
    it('cerrar la app a media petición deja un envío que se puede repetir', async () => {
        const q = await app();
        offline();
        await q.api.logWorkout('ex1', sets);
        q.updateQueueItem(all(q)[0].id, { status: 'syncing', mutationDispatched: true });
        online();
        await q.replayOfflineQueue();
        expect(server.logs.size).toBe(1);
        expect(all(q)[0].status).toBe('synced');
    });
});

describe('doble pestaña', () => {
    it('con Web Locks solo una pestaña envía', async () => {
        const first = await app();
        offline();
        await first.api.logWorkout('ex1', sets);
        online();
        const second = await app();
        server.requests.length = 0;
        server.logs.clear();
        first.updateQueueItem(all(first)[0].id, { status: 'pending' });
        await Promise.all([first.replayOfflineQueue(), second.replayOfflineQueue()]);
        expect(server.posts().length).toBeLessThanOrEqual(1);
        expect(server.logs.size).toBeLessThanOrEqual(1);
    });
    it('sin Web Locks el identificador evita el duplicado', async () => {
        delete navigator.locks;
        const first = await app();
        offline();
        await first.api.logWorkout('ex1', sets);
        const second = await app();
        online();
        await Promise.all([first.replayOfflineQueue(), second.replayOfflineQueue()]);
        expect(server.logs.size).toBe(1);
        expect(all(first).map(i => i.status)).toEqual(['synced']);
    });
});

describe('un conflicto no frena a los demás', () => {
    it('el ejercicio en conflicto queda para revisión y el resto se envía', async () => {
        const q = await app();
        offline();
        await q.api.logWorkout('ex1', sets);
        await q.api.logWorkout('ex2', sets);
        server.add('shortcut-log', 'ex1', heavier);
        online();
        await q.replayOfflineQueue();
        expect(all(q).map(i => i.status)).toEqual(['conflict', 'synced']);
        expect(all(q)[0].remote.workoutLog.id).toBe('shortcut-log');
        expect(server.logs.get('shortcut-log').sets[0].weight).toBe(85); // never overwritten
    });
    it('"Enviar de todos modos" conserva ambas versiones', async () => {
        const q = await app();
        offline();
        await q.api.logWorkout('ex1', sets);
        server.add('shortcut-log', 'ex1', heavier);
        online();
        await q.replayOfflineQueue();
        await q.sendQueuedWrite(all(q)[0].id, { force: true });
        expect(server.logs.size).toBe(2);
        expect(all(q)[0].status).toBe('synced');
    });
    it('un rechazo de validación tampoco frena la cola', async () => {
        const q = await app();
        offline();
        await q.api.logWorkout('ex1', sets);
        await q.api.logWorkout('ex2', sets);
        online();
        const apply = server.fetch;
        server.fetch = async (url, options) => JSON.parse(options.body).exerciseId === 'ex1'
            ? json(400, { error: 'RIR obligatorio' }) : apply(url, options);
        await q.replayOfflineQueue();
        expect(all(q).map(i => i.status)).toEqual(['blocked', 'synced']);
    });
});

describe('dos guardados del mismo ejercicio sin señal', () => {
    it('el segundo se envía como edición del primero', async () => {
        const q = await app();
        offline();
        await q.api.logWorkout('ex1', sets);
        vi.setSystemTime(Date.now() + 60000);
        await q.api.logWorkout('ex1', heavier);
        online();
        await q.replayOfflineQueue();
        expect(server.posts().map(r => r.body.kind)).toEqual(['create', 'update']);
        expect(server.posts()[1].body).toMatchObject({ baseSets: sets, sets: heavier });
        expect(server.logs.size).toBe(1);
        expect([...server.logs.values()][0].sets[0].weight).toBe(85);
        expect(all(q).map(i => i.status)).toEqual(['synced', 'synced']);
    });
    it('el segundo espera si el primero quedó en conflicto', async () => {
        const q = await app();
        offline();
        await q.api.logWorkout('ex1', sets);
        await q.api.logWorkout('ex1', heavier);
        server.add('shortcut-log', 'ex1', [{ ...sets[0], reps: 12 }]);
        online();
        await q.replayOfflineQueue();
        expect(server.posts()).toHaveLength(1);
        expect(all(q).map(i => i.status)).toEqual(['conflict', 'pending']);
    });
});

describe('ediciones', () => {
    it('una edición sin señal se aplica si el servidor no cambió', async () => {
        const q = await app();
        server.add('log1', 'ex1', sets);
        offline();
        await q.api.updateWorkoutSession('log1', heavier, 'ex1', { baseSets: sets });
        online();
        await q.replayOfflineQueue();
        expect(server.logs.get('log1').sets[0].weight).toBe(85);
        expect(all(q)[0].status).toBe('synced');
    });
    it('una edición diferida nunca pisa cambios posteriores', async () => {
        const q = await app();
        server.add('log1', 'ex1', sets);
        offline();
        await q.api.updateWorkoutSession('log1', heavier, 'ex1', { baseSets: sets });
        server.logs.get('log1').sets = numbered([{ ...sets[0], reps: 12 }]);
        online();
        await q.replayOfflineQueue();
        expect(all(q)[0].status).toBe('conflict');
        expect(server.logs.get('log1').sets[0].reps).toBe(12);
    });
    it('guardar con señal sigue reemplazando las series, como hasta ahora', async () => {
        const q = await app();
        server.add('log1', 'ex1', sets);
        const result = await q.api.updateWorkoutSession('log1', heavier, 'ex1', { baseSets: [{ ...sets[0], reps: 1 }] });
        expect(result.syncStatus).toBe('synced');
        expect(server.posts()[0].body.force).toBe(true);
    });
});

describe('errores temporales y despliegues', () => {
    it('nunca deja de reintentar por errores del servidor', async () => {
        const q = await app();
        offline();
        await q.api.logWorkout('ex1', sets);
        const healthy = server.failWith;
        server.failWith = () => json(503, { error: 'down' });
        online();
        for (let i = 0; i < 8; i++) {
            vi.setSystemTime(Date.now() + 600000);
            await q.replayOfflineQueue();
        }
        expect(all(q)[0].status).toBe('temporary_error');
        server.failWith = healthy;
        vi.setSystemTime(Date.now() + 600000);
        await q.replayOfflineQueue();
        expect(all(q)[0].status).toBe('synced');
    });
    it('un servidor sin la ruta nueva no descarta ni duplica: se reintenta', async () => {
        const q = await app();
        server.failWith = () => json(404, { error: 'Not found' });
        expect(await q.api.logWorkout('ex1', sets)).toMatchObject({ queued: true, syncStatus: 'temporary_error' });
        expect(server.posts().every(r => r.path === '/workouts/sync')).toBe(true);
    });
    it('una respuesta ajena a la operación no la confirma', async () => {
        const q = await app();
        server.failWith = () => json(201, { operationId: 'otro', status: 'applied', workoutLog: { id: 'x', date: NOW, sets: numbered(sets) } });
        expect(await q.api.logWorkout('ex1', sets)).toMatchObject({ queued: true, syncStatus: 'blocked' });
    });
});

describe('elementos ya atorados en el teléfono', () => {
    it.each([
        ['unsafe_create', {}],
        ['original_day', { originalDay: '2026-10-15', timestamp: Date.parse('2026-10-15T18:00:00Z') }],
        ['pendiente', { status: 'pending', reason: null, attempts: 0 }]
    ])('nunca enviado (%s): se envía solo con su fecha', async (_name, patch) => {
        const reason = _name === 'pendiente' ? null : _name;
        oldItem('11111111-1111-4111-8111-111111111111', { reason, ...patch });
        const q = await app();
        await q.replayOfflineQueue();
        expect(all(q)[0].status).toBe('synced');
        expect([...server.logs.values()][0].date).toBe(new Date(all(q)[0].timestamp).toISOString());
    });
    it('ya enviado con el protocolo viejo: espera tu confirmación y no duplica', async () => {
        oldItem('22222222-2222-4222-8222-222222222222', { reason: 'uncertain_write', mutationDispatched: true });
        server.add('cuid-from-old-post', 'ex1', sets);
        const q = await app();
        await q.replayOfflineQueue();
        expect(server.posts()).toHaveLength(0);
        await q.sendQueuedWrite('22222222-2222-4222-8222-222222222222');
        expect(server.logs.size).toBe(1);
        expect(all(q)[0].status).toBe('synced');
    });
    it('el segundo guardado que el código viejo marcó en conflicto se encadena', async () => {
        oldItem('33333333-3333-4333-8333-333333333333', {});
        oldItem('44444444-4444-4444-8444-444444444444', { status: 'conflict', reason: 'conflict', timestamp: Date.parse(NOW) + 1000,
            payload: { exerciseId: 'ex1', sets: heavier, notes: null },
            remote: { localOperationId: '33333333-3333-4333-8333-333333333333', payload: { exerciseId: 'ex1', sets } } });
        const q = await app();
        await q.replayOfflineQueue();
        expect(all(q).map(i => i.status)).toEqual(['synced', 'synced']);
        expect(server.logs.size).toBe(1);
        expect([...server.logs.values()][0].sets[0].weight).toBe(85);
    });
    it('la cola antigua sin dueño solo se envía si tú la reclamas', async () => {
        localStorage.setItem('nexlift_offline_queue', JSON.stringify([
            { id: 'viejo', op: 'logWorkout', payload: { exerciseId: 'ex1', sets }, timestamp: Date.parse('2026-10-01T18:00:00Z') }
        ]));
        const q = await app();
        await q.replayOfflineQueue();
        expect(server.requests).toHaveLength(0);
        await q.sendQueuedWrite('viejo');
        expect([...server.logs.values()][0].date).toBe('2026-10-01T18:00:00.000Z');
        expect(q.getQueue()).toHaveLength(0);
    });
    it('otra cuenta nunca envía lo ajeno', async () => {
        oldItem('55555555-5555-4555-8555-555555555555', {});
        session('B');
        const q = await app();
        await q.replayOfflineQueue();
        expect(server.requests).toHaveLength(0);
    });
});

describe('borrar una sesión', () => {
    it('descarta los envíos pendientes para que no reaparezca', async () => {
        const q = await app();
        server.loseNext = true;
        await q.api.logWorkout('ex1', sets);
        const id = all(q)[0].id;
        server.fetch = async (url, options) => options?.method === 'DELETE'
            ? (server.logs.delete(id), json(200, { message: 'Session deleted!' })) : json(503, {});
        await q.api.deleteWorkoutSession(id);
        expect(q.getQueue()).toHaveLength(0);
        expect(all(q)[0]).toMatchObject({ status: 'synced', reason: 'deleted' });
    });
});

describe('volver a un ejercicio guardado sin señal', () => {
    it('devuelve lo que está en cola para no reemplazarlo con un formulario vacío', async () => {
        const q = await app();
        offline();
        await q.api.logWorkout('ex1', sets);
        vi.setSystemTime(Date.now() + 60000);
        await q.api.logWorkout('ex1', [...sets, ...heavier]);
        expect(q.pendingSave({ exerciseId: 'ex1' })).toMatchObject({ date: '2026-10-18T18:01:00.000Z', sets: [...sets, ...heavier] });
        expect(q.pendingSave({ exerciseId: 'ex2' })).toBeNull();
        vi.setSystemTime(new Date('2026-10-19T18:00:00Z'));
        expect(q.pendingSave({ exerciseId: 'ex1' })).toBeNull(); // another day starts clean
    });
    it('incluye una edición pendiente de la sesión abierta, pero no un conflicto', async () => {
        const q = await app();
        offline();
        await q.api.updateWorkoutSession('log1', heavier, 'ex1', { baseSets: sets });
        expect(q.pendingSave({ exerciseId: 'ex1', logId: 'log1' }).sets).toEqual(heavier);
        q.updateQueueItem(all(q)[0].id, { status: 'conflict' });
        expect(q.pendingSave({ exerciseId: 'ex1', logId: 'log1' })).toBeNull();
    });
    it('después de enviarse ya no se ofrece', async () => {
        const q = await app();
        offline();
        await q.api.logWorkout('ex1', sets);
        online();
        await q.replayOfflineQueue();
        expect(q.pendingSave({ exerciseId: 'ex1' })).toBeNull();
    });
});
