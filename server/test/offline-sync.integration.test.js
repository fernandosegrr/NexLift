// POST /api/workouts/sync contra PostgreSQL real con las migraciones del repo.
import { before, after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { PrismaClient } from '../src/services/historyPersistence.js';
import { createWorkoutHandlers } from '../src/routes/workouts.js';
import { registerRoutes } from '../src/modules/workouts/routes.js';
import { mexicoCityDateStr } from '../src/logic.js';

// Rechaza cualquier DATABASE_URL que no venga del runner desechable.
const url = new URL(process.env.DATABASE_URL || 'postgresql://invalid/invalid');
assert.equal(url.hostname, '127.0.0.1');
assert.ok(process.env.NEXLIFT_SYNC_TEST_PORT);
assert.equal(url.port, process.env.NEXLIFT_SYNC_TEST_PORT);
assert.equal(url.username, 'nexlift_sync_test');
assert.match(url.pathname, /^\/nexlift_ops_test_phase6_[a-f0-9]+$/);

const prisma = new PrismaClient({ datasources: { db: { url: url.href } } });
const set = (weight = 80, reps = 5, extra = {}) => ({ weight, reps, rpe: 8, completed: true, ...extra });
const daysAgo = days => new Date(Date.now() - days * 86400000).toISOString();
let server, base;

async function request(path, body, method = 'POST', user = 'A') {
    const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', 'X-Test-User': user },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    return { status: response.status, body: await response.json() };
}
const sync = (body, user) => request('/api/workouts/sync', body, 'POST', user);
const create = (extra = {}) => ({ operationId: randomUUID(), kind: 'create', performedAt: daysAgo(3), exerciseId: 'A-ex', sets: [set()], notes: null, ...extra });
const logs = () => prisma.workoutLog.findMany({ where: { userId: 'A' }, include: { sets: { orderBy: { setNumber: 'asc' } } }, orderBy: { date: 'asc' } });

before(async () => {
    const app = express();
    app.use(express.json());
    const authMiddleware = (req, _res, next) => { req.userId = req.headers['x-test-user']; next(); };
    registerRoutes(app, { prisma, authMiddleware, workoutHandlers: createWorkoutHandlers({ prisma, logger: { error() {} } }),
        scheduleRestReminder: () => {}, cancelRestReminder: () => {}, HISTORY_SESSIONS_WINDOW: 10, console: { error() {} } });
    server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await prisma.$disconnect();
});
beforeEach(async () => {
    await prisma.$executeRawUnsafe('TRUNCATE "User" CASCADE');
    for (const id of ['A', 'B']) {
        await prisma.user.create({ data: { id, username: `user-${id}`, email: `${id}@example.test`, passwordHash: 'synthetic',
            firstName: 'Sintético', lastName: id, securityQuestion: 'q', securityAnswerHash: 'synthetic' } });
        await prisma.routine.create({ data: { id: `${id}-routine`, name: 'Sintética', userId: id, days: { create: {
            id: `${id}-day`, dayName: 'Lunes', exercises: { create: [
                { id: `${id}-ex`, name: 'Press', targetSets: 2, targetReps: '8-12', order: 0 },
                { id: `${id}-ex2`, name: 'Remo', targetSets: 2, targetReps: '8-12', order: 1 }
            ] }
        } } } });
    }
});

test('crea con la fecha original y fecha el récord igual', async () => {
    const operation = create();
    const result = await sync(operation);
    assert.equal(result.status, 201, JSON.stringify(result.body));
    assert.equal(result.body.status, 'applied');
    assert.equal(result.body.operationId, operation.operationId);
    assert.equal(result.body.workoutLog.id, operation.operationId);
    assert.equal(result.body.workoutLog.date, operation.performedAt);
    const [record] = await prisma.personalRecord.findMany({ where: { userId: 'A' } });
    assert.equal(record.date.toISOString(), operation.performedAt);
});

test('repetir la operación devuelve la misma sesión sin escribir de nuevo', async () => {
    const operation = create();
    await sync(operation);
    const again = await sync(operation);
    assert.equal(again.status, 200);
    assert.equal(again.body.status, 'replayed');
    assert.equal(again.body.workoutLog.id, operation.operationId);
    assert.equal((await logs()).length, 1);
    assert.equal(await prisma.setLog.count(), 1);
});

test('peticiones simultáneas con el mismo identificador crean una sola sesión', async () => {
    const operation = create();
    const results = await Promise.all(Array.from({ length: 4 }, () => sync(operation)));
    assert.deepEqual(results.map(r => r.status).sort(), [200, 200, 200, 201], JSON.stringify(results.map(r => r.body)));
    assert.equal((await logs()).length, 1);
    assert.equal(await prisma.setLog.count(), 1);
});

test('reconoce lo que ya guardó la ruta anterior aunque se perdiera la respuesta', async () => {
    const old = await request('/api/workouts/log', { exerciseId: 'A-ex', sets: [set()] });
    assert.equal(old.status, 201);
    const result = await sync(create({ performedAt: new Date().toISOString() }));
    assert.equal(result.status, 200, JSON.stringify(result.body));
    assert.equal(result.body.status, 'deduplicated');
    assert.equal(result.body.workoutLog.id, old.body.workoutLog.id);
    assert.equal((await logs()).length, 1);
});

test('mismo ejercicio y día con otras series: conflicto sin sobrescribir; force conserva ambas', async () => {
    const performedAt = daysAgo(3);
    await sync(create({ performedAt }));
    const operation = create({ performedAt, sets: [set(90)] });
    const conflict = await sync(operation);
    assert.equal(conflict.status, 409);
    assert.equal(conflict.body.code, 'SYNC_CONFLICT');
    assert.equal(conflict.body.workoutLog.sets[0].weight, 80);
    assert.equal((await logs()).length, 1);
    const forced = await sync({ ...operation, force: true });
    assert.equal(forced.status, 201);
    assert.equal((await logs()).length, 2);
    const other = await sync(create({ performedAt, exerciseId: 'A-ex2', sets: [set(60)] }));
    assert.equal(other.status, 201, 'otro ejercicio no se ve afectado');
});

test('edita solo si el servidor sigue como se vio, salvo que se fuerce', async () => {
    const operation = create();
    await sync(operation);
    const logId = operation.operationId;
    const edit = (sets, extra) => sync({ operationId: randomUUID(), kind: 'update', performedAt: daysAgo(0), logId, sets, ...extra });
    const applied = await edit([set(85)], { baseSets: [set(80)] });
    assert.equal(applied.status, 200, JSON.stringify(applied.body));
    assert.equal(applied.body.status, 'applied');
    assert.equal((await edit([set(85)], { baseSets: [set(80)] })).body.status, 'replayed');
    const stale = await edit([set(100)], { baseSets: [set(80)] });
    assert.equal(stale.status, 409);
    assert.equal(stale.body.code, 'SYNC_CONFLICT');
    assert.equal((await edit([set(100)])).status, 409, 'sin base tampoco se pisa');
    assert.equal((await logs())[0].sets[0].weight, 85);
    assert.equal((await edit([set(100)], { force: true })).status, 200);
    assert.equal((await logs())[0].sets[0].weight, 100);
});

test('el descanso se registra una sola vez por día', async () => {
    const operation = { operationId: randomUUID(), kind: 'rest', performedAt: daysAgo(2), note: 'viaje' };
    const first = await sync(operation);
    assert.equal(first.status, 201, JSON.stringify(first.body));
    assert.equal(first.body.restLog.userId, 'A');
    assert.equal(first.body.restLog.date, operation.performedAt);
    assert.equal((await sync(operation)).body.status, 'replayed');
    assert.equal((await sync({ ...operation, operationId: randomUUID() })).body.status, 'deduplicated');
    assert.equal(await prisma.restLog.count(), 1);
});

test('otra cuenta no puede leer ni reutilizar la operación', async () => {
    const operation = create();
    await sync(operation);
    const reused = await sync({ ...operation, exerciseId: 'B-ex' }, 'B');
    assert.equal(reused.status, 409);
    assert.equal(reused.body.code, 'SYNC_ID_IN_USE');
    assert.equal(reused.body.workoutLog, undefined);
    const foreign = await sync(create(), 'B');
    assert.equal(foreign.status, 404);
    assert.equal(foreign.body.code, 'SYNC_TARGET_MISSING');
    const edit = await sync({ operationId: randomUUID(), kind: 'update', performedAt: daysAgo(0), logId: operation.operationId, sets: [set(1)], force: true }, 'B');
    assert.equal(edit.status, 404);
    assert.equal((await logs())[0].sets[0].weight, 80);
});

test('valida identificador, fecha y series', async () => {
    for (const bad of [
        { operationId: 'x' }, { operationId: undefined }, { kind: 'delete' }, { performedAt: 'ayer' },
        { performedAt: '1999-01-01T00:00:00Z' }, { sets: [{ weight: 80, reps: 5, completed: true }] }, { sets: [] }
    ]) {
        const result = await sync(create(bad));
        assert.equal(result.status, 400, JSON.stringify([bad, result.body]));
    }
    assert.equal((await logs()).length, 0);
    const future = await sync(create({ performedAt: new Date(Date.now() + 86400000).toISOString() }));
    assert.equal(future.status, 201);
    assert.equal(mexicoCityDateStr(new Date(future.body.workoutLog.date)), mexicoCityDateStr(new Date()), 'un reloj adelantado no crea fechas futuras');
});

test('una sesión gestionada por operaciones versionadas no se reemplaza', async () => {
    const operation = create();
    await sync(operation);
    await prisma.$executeRaw`INSERT INTO nexlift_operations."IdempotencyRecord"
        ("userId","operationId",kind,"requestHash","performedAt","performedDay","resourceId","responseStatus",response)
        VALUES ('A',${randomUUID()}::uuid,'workout.create',${'0'.repeat(64)},now(),current_date,${operation.operationId},201,'{}'::jsonb)`;
    const result = await sync({ operationId: randomUUID(), kind: 'update', performedAt: daysAgo(0), logId: operation.operationId, sets: [set(1)], force: true });
    assert.equal(result.status, 409);
    assert.equal(result.body.code, 'WORKOUT_VERSION_REQUIRED');
});
