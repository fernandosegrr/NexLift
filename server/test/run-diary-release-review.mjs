// Uses only a new loopback cluster, synthetic records and isolated subprocesses.
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { copyFile, cp, mkdir, mkdtemp, readFile, realpath, readdir, symlink, writeFile } from 'node:fs/promises';
import { createServer, request as forwardHttp } from 'node:http';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { pgExecutable, serverDir } from '../audit/postgresql/audit-tools.mjs';
import { businessCatalog } from '../deploy/releaseGate.js';
import { diaryUpgradePlan } from '../deploy/diary-upgrade-plan.mjs';
import { releasePreflight } from '../deploy/release-preflight.mjs';
import { startRelease } from '../deploy/release-http.mjs';
import { cleanStageEnvironment } from '../staging/environment.mjs';
import { freePort } from '../staging/local.mjs';
import { readMigrationHistory } from '../src/services/migrationHistory.js';
import { fakeProviders } from './fixtures/phase7-providers.js';

assert.equal(process.argv.length, 2, 'No external destinations are accepted');
const parent = path.join(homedir(), '.codex/artifacts/nexlift-diary-release');
await mkdir(parent, { recursive: true });
const root = await mkdtemp(path.join(parent, 'review-'));
console.log('Ensayo local aislado: ' + root);
const data = path.join(root, 'pgdata');
const env = { ...cleanStageEnvironment(), NODE_ENV: 'production', OPENAI_API_KEY: '',
    NEXLIFT_DIARY_PHOTO_ENABLED: 'false', NEXLIFT_DIARY_PRODUCTS_ENABLED: 'false' };
const port = String(await freePort());
const marker = 'NEXLIFT_PHASE31_DISPOSABLE:' + randomUUID();
const role = 'nexlift_diary_release';
const connection = ['-h', '127.0.0.1', '-p', port, '-U', role];
const clients = [];
const firstDiaryMigration = '202611300001_diary';
const phase3Migration = '202611300002_diary_activity_quick';
const currentMigration = '202612010001_food_catalog';
const date = '2026-11-30';
const owner = 'release-diary-a';
const copyOwner = 'release-diary-b';
const migrationFile = fileURLToPath(new URL('../deploy/release-migrate.mjs', import.meta.url));
const healthcheck = fileURLToPath(new URL('../deploy/http-healthcheck.mjs', import.meta.url));
const evidence = { checked: [], modelCalls: 0, externalAttempts: 0 };
const nativeFetch = globalThis.fetch;
globalThis.fetch = (input, options) => {
    if (new URL(input?.url ?? input).hostname !== '127.0.0.1') {
        evidence.externalAttempts++;
        throw new Error('External traffic blocked in the rehearsal');
    }
    return nativeFetch(input, { ...options, redirect: 'error' });
};

function run(executable, args, options = {}) {
    const result = spawnSync(executable, args, { env, cwd: root, windowsHide: true, encoding: 'utf8', timeout: 55000, ...options });
    assert.equal(result.status, 0, result.error?.message || result.stdout + result.stderr);
    return result.stdout;
}
const pg = (command, args, options) => run(pgExecutable(command), args, options);
async function target(label) {
    assert.match(label, /^[a-f0-9_]+$/);
    const name = `nexlift_ops_test_phase6_${label}_${randomUUID().replaceAll('-', '').slice(0, 16)}`;
    const args = [...connection, '-d', name];
    pg('createdb', [...connection, name]);
    const url = `postgresql://${role}@127.0.0.1:${port}/${name}`;
    const db = new PrismaClient({ datasources: { db: { url } } });
    clients.push(db);
    const [identity] = await db.$queryRaw`SELECT current_setting('data_directory') AS data, inet_server_port()::text AS port`;
    assert.equal(await realpath(identity.data), await realpath(data));
    assert.equal(identity.port, port);
    pg('psql', ['-X', '-w', '-q', '-v', 'ON_ERROR_STOP=1', ...args, '-f', '-'], { input: `
        COMMENT ON DATABASE "${name}" IS '${marker}';
        ALTER DATABASE "${name}" SET nexlift.phase31_disposable TO '${marker}';
        ALTER DATABASE "${name}" SET nexlift.phase6_disposable TO '${marker}';` });
    return { args, url, db };
}
const migrationEnv = targetDb => ({ ...env, NEXLIFT_RELEASE_MODE: 'rehearsal',
    NEXLIFT_RELEASE_DATABASE_URL: targetDb.url, NEXLIFT_DISPOSABLE_MARKER: marker });
function migrate(targetDb, entry = migrationFile) {
    assert.match(run(process.execPath, [entry], { env: migrationEnv(targetDb) }), /Disposable migration complete/);
}
const history = targetDb => targetDb.db.$transaction(tx => readMigrationHistory(tx));

async function stageHistoricalJob({ diary, phase3 = false }) {
    const stage = path.join(root, phase3 ? 'phase3-server' : diary ? 'phase2-server' : 'pre-diary-server');
    const excludedMigrations = phase3 ? [currentMigration] : diary ? [phase3Migration, currentMigration] : [firstDiaryMigration, phase3Migration, currentMigration];
    await mkdir(path.join(stage, 'deploy'), { recursive: true });
    await copyFile(migrationFile, path.join(stage, 'deploy/release-migrate.mjs'));
    await symlink(path.join(serverDir, 'node_modules'), path.join(stage, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
    const source = path.join(serverDir, 'prisma');
    const migrations = path.join(stage, 'prisma/migrations');
    await mkdir(migrations, { recursive: true });
    for (const name of await readdir(path.join(source, 'migrations'))) {
        if (!excludedMigrations.includes(name)) await cp(path.join(source, 'migrations', name), path.join(migrations, name), { recursive: true });
    }
    const current = await readFile(path.join(source, 'schema.prisma'), 'utf8');
    if (phase3) {
        const withoutCatalog = current.replace(/\r?\nmodel FoodCatalogItem \{[\s\S]*?\r?\n\}\r?\n/, '\n');
        const catalogFields = /^ {2}(?:basisUnit +String\?|portionLabel +String\?|portionQuantity +Float\?|preparation +String\?|sourceVersion +String\?|externalId +String\?|missingNutrients +String\[\])[^\r\n]*\r?\n/gm;
        assert.equal([...withoutCatalog.matchAll(catalogFields)].length, 7, 'Unexpected catalog fields in schema');
        await writeFile(path.join(stage, 'prisma/schema.prisma'), withoutCatalog.replace(catalogFields, ''));
        return path.join(stage, 'deploy/release-migrate.mjs');
    }
    const withoutNewModels = current
        .replace(/\r?\nmodel DiaryMealTemplate \{[\s\S]*?\r?\n\}\r?\n/, '\n')
        .replace(/\r?\nmodel FoodCatalogItem \{[\s\S]*?\r?\n\}\r?\n/, '\n');
    const oldFields = /^ {2}(?:diaryMealTemplates|durationMin Float\?|source +String\?|barcode +String\?|energyProfile Json\?|basisUnit +String\?|portionLabel +String\?|portionQuantity +Float\?|preparation +String\?|sourceVersion +String\?|externalId +String\?|missingNutrients +String\[\])[^\r\n]*\r?\n/gm;
    assert.equal([...withoutNewModels.matchAll(oldFields)].length, 12, 'Unexpected Phase 3 / Catalog fields in schema');
    const staged = withoutNewModels.replace(oldFields, '');
    assert(!staged.includes('DiaryMealTemplate'));
    assert(!staged.includes('FoodCatalogItem'));
    const historical = diary ? staged : staged
        .replace(/^ {2}diary(?:Days|Preferences|Receipts)[^\r\n]*\r?\n/gm, '')
        .replace(/^model Diary(?:Day|Entry|EntryReceipt|Preferences) \{[\s\S]*?^\}\r?\n/gm, '');
    if (!diary) assert(!/^model Diary/m.test(historical));
    await writeFile(path.join(stage, 'prisma/schema.prisma'), historical);
    return path.join(stage, 'deploy/release-migrate.mjs');
}

const existingTables = {
    User: [], Routine: [], RoutineDay: [], Exercise: [], WorkoutLog: ['durationMin'], SetLog: [],
    CardioSession: [], CardioSegment: [], BodyLog: [], CoachCheckIn: [],
};
const diaryTables = {
    DiaryDay: [],
    DiaryEntry: ['source', 'barcode', 'basisUnit', 'portionLabel', 'portionQuantity', 'preparation', 'sourceVersion', 'externalId', 'missingNutrients'],
    DiaryPreferences: ['energyProfile'],
    DiaryEntryReceipt: [],
};
async function snapshot({ db }, { diary = true } = {}) {
    const tables = diary ? { ...existingTables, ...diaryTables } : existingTables;
    const entries = [];
    for (const [name, added] of Object.entries(tables)) {
        const [result] = await db.$queryRawUnsafe(`SELECT coalesce(jsonb_agg(to_jsonb(t) - ARRAY[${added.map(field => `'${field}'`).join(',')}]::text[] ORDER BY id), '[]') AS rows FROM public."${name}" t`);
        entries.push([name, result.rows]);
    }
    return Object.fromEntries(entries);
}

async function saveCatalog({ db }, name) {
    const source = await readFile(path.join(serverDir, 'audit/postgresql/catalog.sql'), 'utf8');
    const catalog = await db.$transaction(async tx => {
        await tx.$executeRawUnsafe('SET LOCAL search_path=pg_catalog');
        const [record] = await tx.$queryRawUnsafe(source.slice(source.indexOf('WITH tables AS'), source.lastIndexOf('COMMIT;')));
        return businessCatalog(Object.values(record)[0]);
    });
    await writeFile(path.join(root, name), JSON.stringify(catalog, null, 2) + '\n', { mode: 0o600 });
}

function cloneBackup(source, destination, name) {
    const archive = path.join(root, name);
    pg('pg_dump', [...source.args, '--format=custom', '--file', archive]);
    pg('pg_restore', [...destination.args, '--exit-on-error', '--single-transaction', '--no-owner', '--no-acl', archive]);
}

function seed(targetDb, { diary = true } = {}) {
    pg('psql', ['-X', '-w', '-q', '-v', 'ON_ERROR_STOP=1', ...targetDb.args, '-f', '-'], { input: `
        BEGIN;
        INSERT INTO "User" (id,username,email,"passwordHash","firstName","lastName","birthDate","updatedAt")
          VALUES ('${owner}','release-ana','ana@synthetic.invalid','test-hash','Ana','Local','1995-10-20 12:00Z',now());
        INSERT INTO "Routine" (id,name,"userId","updatedAt") VALUES ('review-routine','Plan de fuerza','${owner}',now());
        INSERT INTO "RoutineDay" (id,"dayName","routineId",weekday) VALUES ('review-day','Empuje','review-routine',1);
        INSERT INTO "Exercise" (id,name,"routineDayId","targetSets","targetReps")
          VALUES ('review-exercise','Press de banca','review-day',1,'8');
        INSERT INTO "WorkoutLog" (id,date,"exerciseId",notes)
          VALUES ('review-strength','2026-12-01 03:45:00','review-exercise','Nota fase 2');
        INSERT INTO "SetLog" (id,"setNumber",weight,reps,rpe,completed,"workoutLogId")
          VALUES ('review-set',1,60,8,8,true,'review-strength');
        INSERT INTO "CardioSession" (id,date,"userId",activity,"updatedAt")
          VALUES ('review-cardio','2026-12-01 03:20:00','${owner}','caminadora',now());
        INSERT INTO "CardioSegment" (id,"sessionId","durationMin",incline,speed) VALUES
          ('review-segment','review-cardio',20,0,4.8);
        INSERT INTO "BodyLog" (id,date,"userId",weight,"creatineTaken")
          VALUES ('review-body','2026-11-30 13:00:00','${owner}',75,true);
        INSERT INTO "CoachCheckIn" (id,"userId",date,"sleepHours",soreness,"updatedAt")
          VALUES ('review-coach','${owner}','${date}',7,'{}',now());
        ${diary ? `
        INSERT INTO "DiaryDay" (id,"userId",date,"waterMl",steps,notes,supplements)
          VALUES ('review-diary','${owner}','${date}',750,6200,'Colación de prueba',ARRAY['Magnesio']);
        INSERT INTO "DiaryEntry" (id,"dayId",meal,name,grams,"baseGrams",kcal,protein,carbs,fat,"foodKey") VALUES
          ('d_${'1'.repeat(64)}','review-diary','breakfast','Plátano',120,100,89,1.1,22.8,0.3,'cnf-2015:1'),
          ('d_${'2'.repeat(64)}','review-diary','lunch','Tostadas de prueba',90,100,255,11,42,6,NULL);
        INSERT INTO "DiaryPreferences" (id,"userId","cupMl",sections,kcal,protein,carbs,fat)
          VALUES ('review-goals','${owner}',300,ARRAY['water','steps','notes','supplements'],2200,140,250,65);
        INSERT INTO "DiaryEntryReceipt" (id,"userId",hash) VALUES ('d_${'1'.repeat(64)}','${owner}','${'a'.repeat(64)}');
        ` : ''}
        COMMIT;` });
}

let started = false;
let live;
let proxy;
try {
    pg('initdb', ['-D', data, '-U', role, '--auth=trust', '--no-locale', '--encoding=UTF8']);
    pg('pg_ctl', ['-D', data, '-l', path.join(root, 'postgres.private.log'), '-o', `-h 127.0.0.1 -p ${port} -c timezone=UTC`, '-w', 'start'], { stdio: 'ignore' });
    started = true;
    const pid = (await readFile(path.join(data, 'postmaster.pid'), 'utf8')).split(/\r?\n/);
    assert.equal(await realpath(pid[1]), await realpath(data));
    assert.equal(pid[3], port);

    const beforeDiary = await target('a0');
    const withoutDiary = { diary: false };
    migrate(beforeDiary, await stageHistoricalJob(withoutDiary));
    seed(beforeDiary, withoutDiary);
    const originalTraining = await snapshot(beforeDiary, withoutDiary);
    const beforeDiaryHistory = await history(beforeDiary);
    assert.deepEqual(beforeDiaryHistory.pending, [firstDiaryMigration, phase3Migration, currentMigration]);
    const diaryFromBackup = await target('a1');
    cloneBackup(beforeDiary, diaryFromBackup, 'pre-diary.dump');
    assert.deepEqual((await history(diaryFromBackup)).rows, beforeDiaryHistory.rows);
    assert.deepEqual(await snapshot(diaryFromBackup, withoutDiary), originalTraining);
    migrate(diaryFromBackup);
    const bothApplied = await history(diaryFromBackup);
    assert.deepEqual(bothApplied.pending, []);
    assert.deepEqual(bothApplied.rows.filter(row => !beforeDiaryHistory.pending.includes(row.migration_name)), beforeDiaryHistory.rows);
    assert.equal(bothApplied.rows.length, beforeDiaryHistory.rows.length + 3);
    assert.deepEqual(await snapshot(diaryFromBackup, withoutDiary), originalTraining);
    const bothPreflight = await releasePreflight(diaryFromBackup.db);
    assert.equal(bothPreflight.ready, true);
    assert.equal(bothPreflight.counts.DiaryEntry, 0);
    assert.equal(bothPreflight.counts.DiaryMealTemplate, 0);
    assert.equal(bothPreflight.counts.FoodCatalogItem, 0);
    migrate(diaryFromBackup);
    assert.deepEqual((await history(diaryFromBackup)).rows, bothApplied.rows);
    assert.deepEqual(await snapshot(beforeDiary, withoutDiary), originalTraining);
    assert.deepEqual(await snapshot(diaryFromBackup, withoutDiary), originalTraining);
    evidence.checked.push('Base con Coach y sin Diario: respaldo restaurado, ambas migraciones aplicadas, segundo pase sin cambios; usuarios, entrenamientos, cardio, peso y Coach preservados');

    pg('createdb', [...connection, 'demo']);
    const persistentCopyArgs = [...connection, '-d', 'demo'];
    pg('pg_restore', [...persistentCopyArgs, '--exit-on-error', '--single-transaction', '--no-owner', '--no-acl', path.join(root, 'pre-diary.dump')]);
    const persistentCopy = { db: new PrismaClient({ datasources: { db: { url: `postgresql://${role}@127.0.0.1:${port}/demo` } } }) };
    clients.push(persistentCopy.db);
    const [copyIdentity] = await persistentCopy.db.$queryRaw`SELECT md5(system_identifier::text||':'||oid::text) AS identity,
        (current_setting('server_version_num')::int / 10000)::text AS major FROM pg_control_system(),pg_database WHERE datname=current_database()`;
    const plan = await diaryUpgradePlan();
    const planArgs = ['-X', '-w', '-qAt', '-v', 'ON_ERROR_STOP=1', '-v', `target_major=${copyIdentity.major}`, ...persistentCopyArgs, '-f', '-'];
    const apply = () => pg('psql', [...planArgs, '-v', `target_identity=${copyIdentity.identity}`], { input: plan }).trim();
    const wrongIdentity = spawnSync(pgExecutable('psql'), [...planArgs, '-v', `target_identity=${'0'.repeat(32)}`], { env, input: plan, encoding: 'utf8', timeout: 10000 });
    assert.notEqual(wrongIdentity.status, 0);
    assert.match(wrongIdentity.stderr, /Diario target identity or role rejected/);
    assert.deepEqual((await history(persistentCopy)).rows, beforeDiaryHistory.rows);
    assert.equal(apply(), 'NEXLIFT_DIARY_UPGRADE_READY pending_before=t');
    assert.equal((await releasePreflight(persistentCopy.db)).ready, true);
    assert.deepEqual(await snapshot(persistentCopy, withoutDiary), originalTraining);
    const persistentHistory = await history(persistentCopy);
    assert.deepEqual(persistentHistory.rows.filter(row => !beforeDiaryHistory.pending.includes(row.migration_name)), beforeDiaryHistory.rows);
    assert.equal(apply(), 'NEXLIFT_DIARY_UPGRADE_READY pending_before=f');
    assert.deepEqual((await history(persistentCopy)).rows, persistentHistory.rows);
    evidence.checked.push('Expansión persistente ensayada en copia local: identidad incorrecta rechazada, preflight de Fase 3, datos intactos y segundo pase sin cambios');

    const phase2 = await target('a2');
    migrate(phase2, await stageHistoricalJob({ diary: true }));
    seed(phase2);
    const original = await snapshot(phase2);
    const baseHistory = await history(phase2);
    assert.deepEqual(baseHistory.pending, [phase3Migration, currentMigration]);
    assert.equal(baseHistory.rows.length, 5);
    await saveCatalog(phase2, 'catalog-phase2.json');
    const upgraded = await target('a3');
    cloneBackup(phase2, upgraded, 'phase2.dump');
    assert.deepEqual(await snapshot(upgraded), original);
    assert.deepEqual((await history(upgraded)).rows, baseHistory.rows);
    await assert.rejects(releasePreflight(upgraded.db), /migraciones requeridas pendientes/);
    const rejectedStartup = spawnSync(process.execPath, [path.join(serverDir, 'deploy/release-http.mjs')], {
        cwd: root, env: { ...migrationEnv(upgraded), NEXLIFT_HTTP_TRANSPORT: 'express', NEXLIFT_REPLICAS: '1',
            NEXLIFT_BIND_HOST: '127.0.0.1', PORT: String(await freePort()), JWT_SECRET: randomUUID() + randomUUID() },
        windowsHide: true, encoding: 'utf8', timeout: 15000,
    });
    assert.equal(rejectedStartup.status, 1);
    const startupDiagnostic = JSON.parse(rejectedStartup.stderr.trim());
    assert.equal(startupDiagnostic.event, 'startup_failed');
    assert.equal(startupDiagnostic.code, 'MIGRATIONS_PENDING');
    assert(!rejectedStartup.stderr.includes(upgraded.url));
    const rejectedPreflight = spawnSync(process.execPath, [path.join(serverDir, 'deploy/release-preflight.mjs'), 'current'], {
        cwd: root, env: migrationEnv(upgraded), windowsHide: true, encoding: 'utf8', timeout: 15000,
    });
    assert.equal(rejectedPreflight.status, 1);
    const preflightDiagnostic = JSON.parse(rejectedPreflight.stderr.trim());
    assert.equal(preflightDiagnostic.event, 'preflight_failed');
    assert.equal(preflightDiagnostic.code, 'MIGRATIONS_PENDING');
    assert(!rejectedPreflight.stderr.includes(upgraded.url));
    evidence.checked.push('Arranque y preflight distinguen migraciones pendientes sin exponer el destino');
    evidence.checked.push('Fase 2: volcado y restauración en base vacía con el historial intacto');

    migrate(upgraded);
    const migrated = await history(upgraded);
    assert.deepEqual(migrated.pending, []);
    assert.equal(migrated.rows.length, 7);
    assert.deepEqual(migrated.rows.filter(row => ![phase3Migration, currentMigration].includes(row.migration_name)), baseHistory.rows);
    assert.deepEqual(await snapshot(upgraded), original);
    assert.deepEqual(await snapshot(phase2), original);
    await saveCatalog(upgraded, 'catalog-phase3.json');
    migrate(upgraded);
    assert.deepEqual((await history(upgraded)).rows, migrated.rows);
    assert.deepEqual(await snapshot(upgraded), original);
    evidence.checked.push('Job del Dockerfile: Fase 3 y catálogo aplicados, segundo intento sin cambios y datos de Fase 2 intactos');
    console.log(evidence.checked.join('\n'));
    const reportedChecks = evidence.checked.length;
    const preflight = await releasePreflight(upgraded.db);
    assert.equal(preflight.appliedMigrations, 7);
    assert.equal(preflight.counts.DiaryMealTemplate, 0);
    assert.equal(preflight.counts.FoodCatalogItem, 0);
    assert.equal(preflight.counts.DiaryEntry, 2);

    const jwtSecret = randomUUID() + randomUUID();
    const host = '127.0.0.1';
    const rejected = () => { evidence.modelCalls++; throw new Error('Real models blocked in the rehearsal'); };
    const blockedProduct = () => { evidence.externalAttempts++; throw new Error('Product network blocked in the rehearsal'); };
    const exits = [];
    live = await startRelease({ env: { ...migrationEnv(upgraded), NEXLIFT_HTTP_TRANSPORT: 'express', NEXLIFT_REPLICAS: '1',
        NEXLIFT_BIND_HOST: host, PORT: String(await freePort()), JWT_SECRET: jwtSecret, NEXLIFT_TRUSTED_PROXY_CIDRS: '127.0.0.1/32' },
    providers: fakeProviders({ diaryPhotoProvider: rejected, diaryProductProvider: blockedProduct, coachProvider: rejected, chooseExercisesForDay: rejected }),
    signals: new EventEmitter(), exit: code => exits.push(code) });
    const appPort = live.server.address().port;
    proxy = createServer((incoming, outgoing) => {
        const upstream = forwardHttp({ host, port: appPort, path: incoming.url, method: incoming.method,
            headers: { ...incoming.headers, 'x-forwarded-for': incoming.socket.remoteAddress, 'x-forwarded-proto': 'http' } }, response => {
            outgoing.writeHead(response.statusCode, response.headers);
            response.pipe(outgoing);
        });
        upstream.on('error', () => { if (!outgoing.headersSent) outgoing.writeHead(502); outgoing.end(); });
        outgoing.on('close', () => upstream.destroy());
        incoming.pipe(upstream);
    });
    await new Promise((resolve, reject) => { proxy.once('error', reject); proxy.listen(0, host, resolve); });
    const proxyPort = proxy.address().port;
    const origin = `http://${host}:${proxyPort}`;
    for (const checkedPort of [appPort, proxyPort]) {
        await promisify(execFile)(process.execPath, [healthcheck], {
            env: { ...env, PORT: String(checkedPort) }, windowsHide: true, timeout: 8000,
        });
    }
    assert.equal((await (await fetch(origin + '/api/health')).json()).status, 'ok');
    assert.match(await (await fetch(origin + '/diary')).text(), /<div id="root">/);
    assert.match(await (await fetch(origin + '/sw.js')).text(), /v4\.1-liquid-glass-catalog/);
    const request = async (route, { account = owner, method = 'GET', body } = {}) => {
        const token = jwt.sign({ userId: account, tokenVersion: 0 }, jwtSecret, { expiresIn: '5m' });
        const response = await fetch(origin + '/api' + route, { method,
            headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
            ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(5000) });
        const json = await response.json();
        assert.equal(response.status, 200, `${method} ${route}: ${JSON.stringify(json)}`);
        return json;
    };
    const diary = '/diary/' + date;
    const originalDay = await request(diary);
    assert.equal(originalDay.preferences.kcal, 2200);
    assert.equal(originalDay.preferences.cupMl, 300);
    assert.equal(originalDay.day.steps, 6200);
    assert(originalDay.day.creatineTaken);
    assert.deepEqual(originalDay.activity.sessions.map(row => row.id).sort(), ['review-cardio', 'review-strength']);
    assert.equal(originalDay.activity.sessions.find(row => row.id === 'review-strength').kcal, null);
    const workout = await request('/workouts/review-strength');
    assert.deepEqual(workout.sets.map(({ weight, reps, completed }) => [weight, reps, completed]), [[60, 8, true]]);
    const prefs = await request(diary + '/preferences', { method: 'PUT', body: { ...originalDay.preferences,
        energyProfile: { equation: 'male', level: 'low', heightCm: 175 } } });
    for (const durationMin of [25, 30, 30]) {
        const result = await request(diary + '/activity/strength/review-strength', { method: 'PUT', body: { durationMin } });
        assert.equal(result.preferences.kcal, 2200);
        assert.equal(result.activity.referenceKcal, prefs.activity.referenceKcal);
        assert.equal(result.activity.sessions.length, 2);
        assert.equal(result.activity.sessions.filter(row => row.id === 'review-strength').length, 1);
        const session = result.activity.sessions.find(row => row.id === 'review-strength');
        assert.equal(session.durationMin, durationMin);
        assert.equal(session.kcal, durationMin === 25 ? 115 : 138);
    }
    const beforeExport = await request(diary);
    assert.equal(beforeExport.activity.sessions.find(row => row.id === 'review-strength').kcal, 138);
    assert.equal(beforeExport.activity.sessions.find(row => row.id === 'review-cardio').durationMin, 20);
    evidence.checked.push('Healthcheck de release aprobado directo y por proxy local; SPA, service worker, Diario y Entrenamiento accesibles');
    evidence.checked.push('Actividad sin duplicados, meta 2200 kcal y gasto recalculado');
    const manual = { baseGrams: 100, kcal: 250, protein: 9, carbs: 34, fat: 9, source: 'label' };
    for (const [kind, name, servings] of [['recipe', 'Tostadas para dos', 2], ['meal', 'Colación guardada', 1]]) {
        await request(diary + '/templates', { method: 'POST', body: { kind, name, servings, requestId: randomUUID(),
            items: [{ name: 'Tostadas', quantity: 80, unit: 'g', manual }] } });
    }
    await upgraded.db.user.create({ data: { id: copyOwner, username: 'release-bea', email: 'bea@synthetic.invalid',
        passwordHash: 'other-test-hash', firstName: 'Bea', lastName: 'Local' } });
    const portable = await request('/backup/export');
    assert.equal(portable.backupSchemaVersion, 9);
    const dry = await request('/backup/import?dryRun=true&restoreProfile=true', { account: copyOwner, method: 'POST', body: portable });
    assert.equal(dry.stats.DiaryMealTemplate.wouldCreate, 2);
    assert.equal(dry.stats.WorkoutLog.wouldCreate, 1);
    assert.equal(dry.stats.CardioSegment.wouldCreate, 1);
    const restored = await request('/backup/import?restoreProfile=true', { account: copyOwner, method: 'POST', body: portable });
    assert.equal(restored.stats.DiaryMealTemplate.created, 2);
    assert.equal(restored.stats.DiaryEntry.created, 2);
    const repeatedRestore = await request('/backup/import?restoreProfile=true', { account: copyOwner, method: 'POST', body: portable });
    assert.equal(repeatedRestore.stats.DiaryMealTemplate.unchanged, 2);
    assert.equal(repeatedRestore.stats.WorkoutLog.unchanged, 1);
    const copyDay = await request(diary, { account: copyOwner });
    assert.deepEqual(copyDay.preferences, beforeExport.preferences);
    for (const key of ['waterMl', 'steps', 'notes', 'creatineTaken', 'nutrition']) assert.deepEqual(copyDay.day[key], beforeExport.day[key]);
    const withoutId = ({ type, title, durationMin, kcal }) => [type, title, durationMin, kcal];
    assert.deepEqual(copyDay.activity.sessions.map(withoutId), beforeExport.activity.sessions.map(withoutId));
    assert.equal(copyDay.activity.referenceKcal, beforeExport.activity.referenceKcal);
    const restoredTrend = await request(diary + '/trends', { account: copyOwner });
    assert.deepEqual(restoredTrend, await request(diary + '/trends'));
    assert.equal(restoredTrend.days.find(row => row.date === date).weight, 75);
    const templates = await request(diary + '/templates', { account: copyOwner });
    assert.deepEqual(templates.map(row => [row.kind, row.name, row.servings, row.items[0].source]).sort(),
        [['meal', 'Colación guardada', 1, 'label'], ['recipe', 'Tostadas para dos', 2, 'label']]);
    evidence.checked.push('Restauración v8: recetas, comidas, ingesta, pasos, fuerza, cardio, peso y referencia reproducidos');
    await new Promise(resolve => proxy.close(resolve));
    proxy = undefined;
    await live.shutdown();
    live = undefined;
    assert.deepEqual(exits, [0]);

    // Ensayo exacto de producción (3ebb268 con 6 migraciones → arranque HTTP aplica 202612010001_food_catalog y siembra 8,232 alimentos)
    const fromPhase3 = await target('a5');
    migrate(fromPhase3, await stageHistoricalJob({ diary: true, phase3: true }));
    seed(fromPhase3);
    const phase3Snapshot = await snapshot(fromPhase3);
    const phase3History = await history(fromPhase3);
    assert.deepEqual(phase3History.pending, [currentMigration]);
    assert.equal(phase3History.rows.length, 6);
    const autoExits = [];
    live = await startRelease({
        env: {
            ...migrationEnv(fromPhase3), NEXLIFT_HTTP_TRANSPORT: 'express', NEXLIFT_REPLICAS: '1',
            NEXLIFT_BIND_HOST: host, PORT: String(await freePort()), JWT_SECRET: jwtSecret, NEXLIFT_TRUSTED_PROXY_CIDRS: '127.0.0.1/32',
        },
        providers: fakeProviders({ diaryPhotoProvider: rejected, diaryProductProvider: blockedProduct, coachProvider: rejected, chooseExercisesForDay: rejected }),
        signals: new EventEmitter(), exit: code => autoExits.push(code),
    });
    const autoPort = live.server.address().port;
    const autoToken = jwt.sign({ userId: owner, tokenVersion: 0 }, jwtSecret, { expiresIn: '5m' });
    const searchRes = await fetch(`http://${host}:${autoPort}/api/diary/foods?q=tortilla+de+maiz`, {
        headers: { Authorization: 'Bearer ' + autoToken },
    });
    assert.equal(searchRes.status, 200);
    const searchBody = await searchRes.json();
    assert(searchBody.total >= 5 && searchBody.items[0].name.includes('Tortilla de maíz'));
    assert.equal(await fromPhase3.db.foodCatalogItem.count(), 8232);
    assert.deepEqual((await history(fromPhase3)).pending, []);
    assert.deepEqual(await snapshot(fromPhase3), phase3Snapshot);
    await live.shutdown();
    live = undefined;
    assert.deepEqual(autoExits, [0]);
    // Segundo arranque sobre la misma base ya migrada y sembrada (debe ser idempotente y sin duplicados)
    const restartExits = [];
    live = await startRelease({
        env: {
            ...migrationEnv(fromPhase3), NEXLIFT_HTTP_TRANSPORT: 'express', NEXLIFT_REPLICAS: '1',
            NEXLIFT_BIND_HOST: host, PORT: String(await freePort()), JWT_SECRET: jwtSecret, NEXLIFT_TRUSTED_PROXY_CIDRS: '127.0.0.1/32',
        },
        providers: fakeProviders({ diaryPhotoProvider: rejected, diaryProductProvider: blockedProduct, coachProvider: rejected, chooseExercisesForDay: rejected }),
        signals: new EventEmitter(), exit: code => restartExits.push(code),
    });
    assert.equal(await fromPhase3.db.foodCatalogItem.count(), 8232);
    assert.equal((await history(fromPhase3)).rows.length, 7);
    await live.shutdown();
    live = undefined;
    assert.deepEqual(restartExits, [0]);
    evidence.checked.push('Base de 6 migraciones (3ebb268): arranque HTTP aplica 202612010001_food_catalog atómicamente, siembra 8,232 alimentos, conserva datos previos y reinicia idempotente');

    const full = path.join(root, 'system-phase3');
    const recoveryFile = path.join(serverDir, 'deploy/release-recovery.mjs');
    const recovery = (action, t) => JSON.parse(run(process.execPath, [recoveryFile, action, full, '--acknowledge-sensitive'], {
        env: { ...env, NEXLIFT_RECOVERY_DATABASE_URL: t.url,
            ...(path.isAbsolute(pgExecutable('psql')) ? { NEXLIFT_TEST_PG_BIN: path.dirname(pgExecutable('psql')) } : {}) }
    }));
    assert.equal(recovery('system-dump', upgraded).restoreRequired, true);
    const recovered = await target('a4');
    assert.equal(recovery('system-restore', recovered).verified, true);
    assert.deepEqual(await snapshot(recovered), await snapshot(upgraded));
    assert.deepEqual((await history(recovered)).rows, migrated.rows);
    assert.equal((await releasePreflight(recovered.db)).ready, true);
    evidence.checked.push('Recuperación PostgreSQL completa de la misma versión verificada y preflight aprobado en el destino');
    await recovered.db.$executeRawUnsafe('CREATE INDEX "unreviewed_diary_index" ON "DiaryEntry" (name)');
    await assert.rejects(releasePreflight(recovered.db), /Esquema incompatible|Schema mismatch/);
    evidence.checked.push('El preflight rechaza tanto Fase 3 pendiente como un índice no declarado');
    assert.equal(evidence.modelCalls, 0);
    assert.equal(evidence.externalAttempts, 0);
    await writeFile(path.join(root, 'resultado.json'), JSON.stringify(evidence, null, 2) + '\n', { mode: 0o600 });
    console.log(evidence.checked.slice(reportedChecks).join('\n'));
    console.log('Llamadas a modelos: 0. Tráfico externo: 0.');
} finally {
    globalThis.fetch = nativeFetch;
    if (proxy?.listening) await new Promise(resolve => proxy.close(resolve));
    await live?.shutdown();
    await Promise.all(clients.map(db => db.$disconnect()));
    if (started) pg('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop'], { stdio: 'ignore' });
}
