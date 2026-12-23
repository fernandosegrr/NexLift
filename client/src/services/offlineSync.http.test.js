// Real HTTP transport against a synthetic, loopback-only API. No .env, production
// endpoint, app startup, or database is involved in these transport regressions.
import { createServer } from 'node:http';
import { once } from 'node:events';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let server;
let baseUrl;
let requests;
let remote;
let mode;
const sets = [{ weight: 100, reps: 5, rpe: 8, completed: true }];
function session(id = 'A') {
    localStorage.setItem('nexlift_token', `x.${btoa(JSON.stringify({ userId: id }))}.x`);
    localStorage.setItem('nexlift_user', JSON.stringify({ id }));
}
beforeEach(async () => {
    vi.resetModules();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-18T18:00:00Z'));
    const data = new Map();
    vi.stubGlobal('localStorage', {
        getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k),
        key: i => [...data.keys()][i] ?? null, get length() { return data.size; }
    });
    vi.stubGlobal('navigator', { onLine: true });
    session();
    requests = [];
    remote = null;
    mode = 'normal';
    server = createServer(async (req, res) => {
        requests.push({ method: req.method, path: req.url, auth: req.headers.authorization });
        if (req.method === 'GET') {
            res.writeHead(mode === 'unavailable' ? 503 : 200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(mode === 'unavailable' ? { error: 'temporary' } : remote));
            return;
        }
        let raw = '';
        for await (const chunk of req) raw += chunk;
        const body = JSON.parse(raw);
        const reply = (status, payload) => {
            res.writeHead(status, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(payload));
        };
        if (mode === 'unavailable') return reply(503, { error: 'temporary' });
        if (mode === 'conflict') return reply(409, { error: 'conflict', code: 'SYNC_CONFLICT', workoutLog: remote });
        // Same contract as the server: a known operation id returns what it created.
        if (remote?.id === body.operationId) return reply(200, { operationId: body.operationId, status: 'replayed', workoutLog: remote });
        remote = { id: body.operationId, exerciseId: body.exerciseId, notes: body.notes ?? null,
            date: body.performedAt, sets: body.sets };
        if (mode === 'lost-response') { req.socket.destroy(); return; }
        reply(201, { operationId: body.operationId, status: 'applied', workoutLog: remote });
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});
afterEach(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

it('HTTP real: escribe el journal antes de enviar y confirma un 201 válido', async () => {
    const { submitWorkoutWrite } = await import('./offlineSync.js');
    const { getQueue } = await import('./offlineQueue.js');
    const result = await submitWorkoutWrite(baseUrl, 'logWorkout', { exerciseId: 'ex1', sets, notes: null });
    expect(result.syncStatus).toBe('synced');
    expect(requests.map(req => req.method)).toEqual(['POST']);
    expect(getQueue()).toHaveLength(0);
    expect(getQueue({ includeSynced: true })[0]).toMatchObject({ payload: { sets }, receipt: { workoutLog: remote } });
});
it('HTTP real: POST persistido con socket perdido no se duplica tras reinicio', async () => {
    mode = 'lost-response';
    const { submitWorkoutWrite } = await import('./offlineSync.js');
    expect(await submitWorkoutWrite(baseUrl, 'logWorkout', { exerciseId: 'ex1', sets, notes: null })).toMatchObject({ queued: true });
    const stored = structuredClone(remote);
    expect(stored.sets).toEqual(sets);
    // Advance beyond the persisted retry deadline, then reconstruct all modules.
    vi.setSystemTime(Date.now() + 6000);
    vi.resetModules();
    const { replayQueue } = await import('./offlineSync.js');
    mode = 'normal';
    await replayQueue(baseUrl);
    expect(requests.map(req => req.method)).toEqual(['POST', 'POST']);
    expect(remote).toEqual(stored);
    expect((await import('./offlineQueue.js')).getQueue()).toHaveLength(0);
});
it('HTTP real: una versión remota distinta se conserva para revisión', async () => {
    mode = 'conflict';
    const q = await import('./offlineQueue.js');
    q.enqueueWrite('logWorkout', { exerciseId: 'ex1', sets });
    remote = { id: 'remote-other', exerciseId: 'ex1', date: new Date().toISOString(), sets: [{ weight: 10, reps: 2 }] };
    const original = structuredClone(remote);
    await (await import('./offlineSync.js')).replayQueue(baseUrl);
    expect(remote).toEqual(original);
    expect(q.getQueue()[0]).toMatchObject({ status: 'conflict', remote: { workoutLog: original }, payload: { sets } });
});
it('HTTP real: 503 conserva ambas y reiniciar respeta el plazo de reintento', async () => {
    mode = 'unavailable';
    const q = await import('./offlineQueue.js');
    const a = q.enqueueWrite('logWorkout', { exerciseId: 'ex1', sets });
    const b = q.enqueueWrite('logWorkout', { exerciseId: 'ex2', sets });
    await (await import('./offlineSync.js')).replayQueue(baseUrl);
    vi.resetModules();
    await (await import('./offlineSync.js')).replayQueue(baseUrl);
    expect(requests).toHaveLength(2);
    expect(q.getQueue().map(item => item.id)).toEqual([a.id, b.id]);
    // Stop the pending retry timer of this module before the server closes.
    q.updateQueueItem(a.id, { status: 'blocked', reason: 'validation' });
    q.updateQueueItem(b.id, { status: 'blocked', reason: 'validation' });
    await (await import('./offlineSync.js')).replayQueue(baseUrl);
});
