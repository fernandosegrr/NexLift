import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, readdir, realpath, readFile, writeFile, copyFile, cp } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { cleanStageEnvironment } from '../staging/environment.mjs';
import { freePort } from '../staging/local.mjs';
import { pgExecutable } from '../audit/postgresql/audit-tools.mjs';
import { historyClient } from '../src/services/historyPersistence.js';
import { mexicoCityDayBounds, dayOfWeekFromDateStr } from '../src/logic.js';
import { createExpressApp } from '../src/app/createExpressApp.js';
import { createRuntime } from '../src/app/runtime.js';
import { importFoodCatalog } from '../src/modules/diary/catalog/importer.js';
import { fakeProviders, unavailable } from './fixtures/phase7-providers.js';
import { createBrowserProcesses, waitForState } from './fixtures/browser-process.mjs';

const [mode] = process.argv.slice(2);
assert(['before', 'after', 'correction', 'glass', 'polish-before', 'polish-after', 'phase2', 'phase3', 'phase3-photo', 'phase3-training'].includes(mode) && process.argv.length === 3);
const phase3 = mode === 'phase3';
const photoMode = mode === 'phase2' || mode === 'phase3-photo';
const isolatedNetwork = photoMode || mode.startsWith('phase3');
const serverDir = fileURLToPath(new URL('../', import.meta.url));
const pictures = fileURLToPath(new URL(mode.startsWith('phase3') ? '../../docs/fase-3-capturas/' :
    photoMode ? '../../docs/fase-2-capturas/' : '../../docs/fase-1-capturas/', import.meta.url));
const parent = path.join(homedir(), '.codex/artifacts/nexlift-diary-browser');
await mkdir(parent, { recursive: true });
await mkdir(pictures, { recursive: true });
const root = await mkdtemp(path.join(parent, 'mobile-'));
const data = path.join(root, 'data');
const profile = path.join(root, 'browser');
await mkdir(profile);
const env = { ...cleanStageEnvironment(), NODE_ENV: 'test', OPENAI_API_KEY: '', DATABASE_URL: '', CHECKPOINT_DISABLE: '1' };
const port = String(await freePort());
const marker = 'NEXLIFT_PHASE31_DISPOSABLE:' + randomUUID();
const name = 'nexlift_ops_test_phase6_d1a_' + randomUUID().replaceAll('-', '').slice(0, 16);
const role = 'nexlift_diary_test';
const url = `postgresql://${role}@127.0.0.1:${port}/${name}`;
const authSecret = randomUUID() + randomUUID();
const pgArgs = ['-h', '127.0.0.1', '-p', port, '-U', role];
const processes = createBrowserProcesses({ root, executable: process.platform === 'win32'
    ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : '/usr/bin/chromium' });
const run = (exe, args, opts = {}) => {
    const result = spawnSync(exe, args, { cwd: root, env, windowsHide: true, encoding: 'utf8', ...opts });
    assert.equal(result.status, 0, result.error?.message || result.stdout + result.stderr);
};
const pg = (command, args, opts) => run(pgExecutable(command), args, opts);
const sql = (database, input) => pg('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', ...pgArgs, '-d', database, '-f', '-'], { input });
let db, listener, runtime, ws, started = false;
let modelAttempts = 0;
const rejectModel = (...args) => { modelAttempts++; return unavailable(...args); };
const photoTest = photoMode ? await import('./fixtures/diary-photo-browser.mjs') : null;
const mock = photoTest?.createMock();
const quickTest = phase3 ? await import('./fixtures/diary-activity-browser.mjs') : null;
const products = quickTest?.makeProductMock();
let serverEgress = 0;
const nativeFetch = globalThis.fetch;
if (isolatedNetwork) globalThis.fetch = (input, options) => {
    if (new URL(input?.url ?? input).hostname !== '127.0.0.1') {
        serverEgress++;
        throw new Error('Test egress blocked');
    }
    return nativeFetch(input, { ...options, redirect: 'error' });
};
try {
    pg('initdb', ['-D', data, '-U', role, '--auth=trust', '--no-locale', '--encoding=UTF8']);
    pg('pg_ctl', ['-D', data, '-l', path.join(root, 'postgres.private.log'), '-o', `-h 127.0.0.1 -p ${port} -c timezone=UTC`, '-w', 'start'], { stdio: 'ignore' });
    started = true;
    const pid = (await readFile(path.join(data, 'postmaster.pid'), 'utf8')).split(/\r?\n/);
    assert.equal(await realpath(pid[1]), await realpath(data));
    assert.equal(pid[3], port);
    pg('createdb', [...pgArgs, name]);
    sql(name, `COMMENT ON DATABASE "${name}" IS '${marker}';
        ALTER DATABASE "${name}" SET nexlift.phase31_disposable TO '${marker}';
        ALTER DATABASE "${name}" SET nexlift.phase6_disposable TO '${marker}';`);
    await cp(path.join(serverDir, 'prisma/migrations'), path.join(root, 'prisma/migrations'), { recursive: true });
    await copyFile(path.join(serverDir, 'prisma/schema.prisma'), path.join(root, 'prisma/schema.prisma'));
    console.log('PostgreSQL desechable preparado. Migraciones:', (await readdir(path.join(root, 'prisma/migrations'))).length - 1);
    run(process.execPath, [path.join(serverDir, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy', '--schema', 'prisma/schema.prisma'], { env: { ...env, DATABASE_URL: url } });
    db = new PrismaClient({ datasources: { db: { url } } });
    const catalogImport = await importFoodCatalog(db);
    assert(catalogImport.finalCount >= 8200, 'Catálogo nutricional debe importarse en base desechable');
    const user = await db.user.create({ data: { username: 'alex', email: 'alex@synthetic.invalid',
        passwordHash: 'synthetic', firstName: 'Alex', lastName: 'Rivera' } });
    const { dateStr: date, start } = mexicoCityDayBounds();
    const other = await db.user.create({ data: { username: 'bea', email: 'bea@synthetic.invalid',
        passwordHash: 'synthetic', firstName: 'Bea', lastName: 'Luna' } });
    const workoutDay = await db.routineDay.create({
        data: { id: 'visual-push', dayName: 'Empuje', weekday: dayOfWeekFromDateStr(date),
            routine: { create: { name: 'Fuerza base', isActive: true, userId: user.id } },
            exercises: { create: [
                { id: 'visual-press', userId: user.id, name: 'Press de banca', muscleGroup: 'pecho', targetSets: 3, targetReps: '8-10', restSeconds: 90 },
                { id: 'visual-row', userId: user.id, name: 'Remo con mancuerna', muscleGroup: 'espalda', targetSets: 3, targetReps: '10-12', order: 1 },
                { id: 'visual-raise', userId: user.id, name: 'Elevaciones laterales', muscleGroup: 'hombros', targetSets: 3, targetReps: '12-15', order: 2 },
            ] } },
    });
    for (const [offset, weight] of [[15, 55], [10, 60], [6, 62.5], [2, 65]]) {
        const day = new Date(+start - offset * 86400000 + 14 * 3600000);
        await db.workoutLog.create({ data: { exerciseId: 'visual-press', date: day,
            sets: { create: [1, 2, 3].map(setNumber => ({ setNumber, weight, reps: 8, rpe: 8, completed: true })) } } });
    }
    await db.personalRecord.create({ data: { userId: user.id, exerciseName: 'Press de banca', weight: 65,
        reps: 8, estimated1RM: 82.3, date: new Date(+start - 2 * 86400000) } });
    const token = forUser => jwt.sign({ userId: forUser.id, tokenVersion: 0 }, authSecret, { expiresIn: '1h' });
    runtime = createRuntime({ prisma: historyClient(db), config: { jwtSecret: authSecret, nodeEnv: 'test' },
        providers: fakeProviders({ chooseExercisesForDay: rejectModel, coachProvider: rejectModel,
            diaryPhotoProvider: mock?.provider ?? rejectModel, diaryProductProvider: products?.provider }) });
    const app = createExpressApp({ runtime });
    listener = await new Promise(resolve => { const http = app.listen(0, '127.0.0.1', () => resolve(http)); });
    const origin = 'http://127.0.0.1:' + listener.address().port;
    const debug = await processes.launch(profile);
    const target = await (await fetch(debug + '/json/new?about:blank', { method: 'PUT' })).json();
    ws = new WebSocket(target.webSocketDebuggerUrl);
    const pending = new Map();
    const events = new Map();
    const requests = [];
    let sequence = 0;
    ws.onmessage = event => {
        const message = JSON.parse(event.data);
        if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
        const task = pending.get(message.id);
        if (task) { pending.delete(message.id); clearTimeout(task.timer); message.error ? task.reject(new Error(message.error.message)) : task.resolve(message.result); }
        const eventWaiter = events.get(message.method);
        if (eventWaiter) { events.delete(message.method); clearTimeout(eventWaiter.timer); eventWaiter.resolve(message.params); }
    };
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
        const id = ++sequence;
        const timer = setTimeout(() => { pending.delete(id); reject(new Error(method)); }, 15000);
        pending.set(id, { resolve, reject, timer });
        ws.send(JSON.stringify({ id, method, params }));
    });
    const nextEvent = method => new Promise((resolve, reject) => {
        const timer = setTimeout(() => { events.delete(method); reject(new Error(method)); }, 15000);
        events.set(method, { resolve, timer });
    });
    const evaluate = async expression => {
        const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
        return result?.value;
    };
    const wait = (expression, label) => waitForState(() => evaluate(expression), label);
    const see = (selector, label) => wait(`!!document.querySelector(${JSON.stringify(selector)})`, label);
    const has = (value, root = 'main') => wait(`document.querySelector(${JSON.stringify(root)})?.textContent.includes(${JSON.stringify(value)})`, value);
    const visit = async pathname => {
        await send('Page.navigate', { url: origin + pathname });
        await see('main', pathname);
    };
    const shot = async name => {
        if (['phase3-photo', 'phase3-training'].includes(mode)) return;
        await evaluate('document.fonts.ready.then(()=>true)');
        await new Promise(resolve => setTimeout(resolve, 450));
        const { data } = await send('Page.captureScreenshot', { format: 'png' });
        await writeFile(path.join(pictures, name + '.png'), Buffer.from(data, 'base64'));
    };
    await send('Page.enable');
    await send('Network.enable');
    await send('Network.setBlockedURLs', { urls: ['*openai.com/*', '*anthropic.com/*', '*generativelanguage.googleapis.com/*'] });
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.origin === ${JSON.stringify(origin)}) { localStorage.setItem('nexlift_token', ${JSON.stringify(token(user))}); localStorage.setItem('nexlift_user', ${JSON.stringify(JSON.stringify(user))}); }` });

    await visit('/');
    await has('Fuerza base');
    if (!photoMode && !phase3) await shot(mode + '-inicio');
    if (photoMode || phase3) {
        await evaluate('document.fonts.ready.then(()=>true)');
        await evaluate('new Promise(resolve => setTimeout(resolve, 400))');
        assert(requests.some(url => /\/assets\/Dashboard-/.test(url)));
        assert(!requests.some(url => /\/diary|PhotoMealSheet|QuickMealSheet|BarcodeCamera|NutritionTrends|\/assets\/(?:Diary|Progress|recharts)-|barcode-decoder/i.test(new URL(url).pathname)),
            'Inicio no carga Diario, el catálogo, el escáner, los códigos ni las gráficas');
        const driver = { origin, db, date, user, other, token, visit, evaluate, wait, has, see, shot, send, nextEvent, requests };
        if (photoMode) {
            assert.equal(mock.calls, 0);
            await photoTest.verifyPhoto({ ...driver, mock });
        } else await quickTest.verifyPhase3({ ...driver, products });
        console.log('Inicio no cargó escáner, lector ni gráficas');
    } else if (!mode.startsWith('polish-')) {
        await visit('/workout/' + workoutDay.id);
        await has('Press de banca');
        await see('input[type="number"]', 'series disponibles');
        await shot(mode + '-entrenamiento');
    }
    if (!photoMode && !phase3 && mode !== 'before') {
        const { verifyDiary } = await import('./fixtures/diary-browser-flow.mjs');
        const videoName = { glass: 'glass-recorrido.mp4', 'polish-after': 'polish-recorrido.mp4' }[mode];
        const recording = videoName
            ? (await import('./fixtures/diary-browser-video.mjs')).createDiaryVideo({ send, evaluate, path: path.join(pictures, videoName) })
            : null;
        await verifyDiary({ db, origin, date, user, other, token, visit, evaluate, wait, has, see, shot, send, nextEvent, workoutDay,
            mode: mode === 'phase3-training' ? 'after' : mode, recording });
        recording?.write();
    }
    assert.equal(modelAttempts, 0, 'Ningún flujo de la prueba debe solicitar modelos');
    if (isolatedNetwork) {
        assert.equal(serverEgress, 0);
        assert(!requests.some(url => url.startsWith('http') && new URL(url).origin !== origin));
        console.log('Red externa servidor/navegador: 0');
    }
    console.log('Solicitudes a modelos:', modelAttempts);
    if (!['phase3-photo', 'phase3-training'].includes(mode)) console.log(`Capturas ${mode} guardadas en ${pictures}`);
} finally {
    globalThis.fetch = nativeFetch;
    ws?.close();
    await processes.close();
    if (listener) await new Promise(resolve => listener.close(resolve));
    await runtime?.stopBackground();
    await db?.$disconnect();
    if (started) pg('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop'], { stdio: 'ignore' });
}
