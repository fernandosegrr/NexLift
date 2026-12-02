import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { civilDayOfWeek, shiftTrainingCivilDate } from '../../src/generated/training.cjs';
import { mexicoCityDayBounds } from '../../src/logic.js';
import { BACKUP_VERSION, CATALOG_ENTRY_FIELDS, checksum, COACH_ENTITIES, DIARY_ENTITIES, HISTORY_FIELDS, QUICK_DIARY_ENTITIES, QUICK_DIARY_FIELDS } from '../../src/services/backupFormat.js';

const knownCode = '7501234500005';
const missingCode = '7501234500012';
const product = 'Tostadas de maíz horneadas · Marca de prueba';
const manualLabel = 'Totopos de nopal';
const zeroFood = 'Agua simple';
const eanL = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const parity = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const complement = bits => [...bits].map(bit => bit === '0' ? '1' : '0').join('');
const ean13 = code => '101' + [...code.slice(1, 7)].map((digit, i) =>
    parity[code[0]][i] === 'L' ? eanL[digit] : [...complement(eanL[digit])].reverse().join('')).join('') +
    '01010' + [...code.slice(7)].map(digit => complement(eanL[digit])).join('') + '101';

export function makeProductMock() {
    const calls = [];
    return { calls, async provider(barcode) {
        calls.push(barcode);
        assert([knownCode, missingCode].includes(barcode));
        if (barcode === missingCode) return null;
        return {
            product_name_es: 'Tostadas de maíz horneadas', brands: 'Marca de prueba', serving_quantity_unit: 'g',
            nutriments: { 'energy-kcal_100g': 412, proteins_100g: 8.7, carbohydrates_100g: 73, fat_100g: 9.6 },
        };
    } };
}

const anchor = date => new Date(date + 'T12:00:00Z');
const monday = date => shiftTrainingCivilDate(date, -((civilDayOfWeek(date) + 6) % 7));
const sample = (name, kcal) => ({ name, grams: 100, baseGrams: 100, kcal, protein: 0, carbs: 0, fat: 0, meal: 'breakfast', requestId: randomUUID() });

function olderBackup(backup, version) {
    const result = structuredClone(backup);
    result.backupSchemaVersion = version;
    const absent = [...(version < 8 ? QUICK_DIARY_ENTITIES : []), ...(version < 7 ? DIARY_ENTITIES : []), ...(version < 6 ? COACH_ENTITIES : [])];
    for (const name of absent) { delete result.data[name]; delete result.manifest[name]; }
    if (version < 9) {
        delete result.exclusions?.FoodCatalogItem;
        for (const [name, fields] of Object.entries(CATALOG_ENTRY_FIELDS)) {
            for (const row of result.data[name] ?? []) for (const field of fields) delete row[field];
        }
    }
    if (version < 8) {
        for (const [name, fields] of Object.entries(QUICK_DIARY_FIELDS)) {
            for (const row of result.data[name] ?? []) for (const field of fields) delete row[field];
        }
    }
    if (version === 4) {
        for (const [name, fields] of Object.entries(HISTORY_FIELDS)) {
            for (const row of result.data[name]) for (const field of fields) delete row[field];
        }
    }
    for (const [name, rows] of Object.entries(result.data)) result.manifest[name] = { count: rows.length, sha256: checksum(rows) };
    delete result.integrity;
    result.integrity = { algorithm: 'sha256', sha256: checksum(result) };
    return result;
}

export async function verifyPhase3({ origin, db, date, user, other, token, visit, evaluate, wait, has, see, shot, send, nextEvent, requests, products }) {
    const request = async (path, method = 'GET', payload, account = user) => {
        const res = await fetch(origin + '/api' + path, { method, headers: {
            Authorization: 'Bearer ' + token(account),
            ...(payload ? { 'Content-Type': 'application/json' } : {}),
        }, ...(payload ? { body: JSON.stringify(payload) } : {}) });
        return { status: res.status, body: await res.json() };
    };
    const dialog = 'dialog[open]';
    const q = selector => `document.querySelector(${JSON.stringify(selector)})`;
    const button = (label, root = dialog) => `[...(${q(root)}?.querySelectorAll('button') || [])].find(b => !b.disabled &&
        (b.getAttribute('aria-label') === ${JSON.stringify(label)} || (b.querySelector('strong') || b).textContent.trim() === ${JSON.stringify(label)}))`;
    const click = async (label, root) => {
        const finder = button(label, root);
        await wait(`!!(${finder})`, label);
        await evaluate(`(${finder}).click()`);
    };
    const field = (label, root = dialog) => `[...(${q(root)}?.querySelectorAll('label') || [])].find(l => [...l.childNodes].filter(n => n.nodeType === 3)
        .map(n => n.textContent).join('').trim() === ${JSON.stringify(label)})?.querySelector('input,select,textarea')`;
    const fill = async (label, value, root) => {
        const target = field(label, root);
        await wait(`!!(${target})`, label);
        await evaluate(`(() => {
            const input = ${target};
            Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, ${JSON.stringify(value)});
            input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        })()`);
    };
    const group = name => `.diary-ingredient[aria-label="${name}"]`;
    const size = (width, height, mobile) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    const dismiss = () => wait(`!${q(dialog)}`, 'panel cerrado');
    const offline = value => send('Network.emulateNetworkConditions', { offline: value, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    const scrollTo = selector => evaluate(`${q(selector)}.scrollIntoView({ block: 'center' })`);
    const path = '/diary/' + date;
    const day = (account = user) => request(path, 'GET', undefined, account);
    const lastWeek = shiftTrainingCivilDate(monday(date), -7);
    const [mon, tue, wed, thu, fri, sat, sun] = Array.from({ length: 7 }, (_, index) => shiftTrainingCivilDate(lastWeek, index));
    // Asegura que la semana pasada no tenga entrenamientos del seed base que dependan del día de la semana actual.
    await db.workoutLog.deleteMany({ where: { exerciseId: 'visual-press', date: { gte: mexicoCityDayBounds(anchor(mon)).start, lt: mexicoCityDayBounds(anchor(sun)).end } } });
    const physical = new Date(+mexicoCityDayBounds(anchor(date)).end - 20 * 60000); // Late local night, next UTC date.
    await db.user.update({ where: { id: user.id }, data: { birthDate: anchor('1996-02-24') } });
    await db.user.update({ where: { id: other.id }, data: { birthDate: anchor('2015-01-15') } });
    await db.bodyLog.createMany({ data: [
        { userId: user.id, weight: 78.4, date: anchor(mon) }, { userId: user.id, weight: 78.0, date: anchor(thu) },
        { userId: user.id, weight: 77.8, date: anchor(sat) }, { userId: user.id, weight: 77.9, date: anchor(date) },
        { userId: other.id, weight: 55, date: anchor(date) },
    ] });
    await db.workoutLog.create({ data: { id: 'phase3-strength', exerciseId: 'visual-press', date: physical,
        sets: { create: [{ setNumber: 1, weight: 62, reps: 8, completed: true }] } } });
    await db.cardioSession.create({ data: { id: 'phase3-treadmill', userId: user.id, date: physical, activity: 'caminadora',
        calories: 900, segments: { create: [{ order: 0, durationMin: 10, speed: 4.8, incline: 0 }, { order: 1, durationMin: 15, speed: 5, incline: 0 }] } } });
    await db.cardioSession.create({ data: { id: 'phase3-unknown', userId: user.id, date: physical, activity: 'otro' } });
    await db.cardioSession.create({ data: { id: 'phase3-teen', userId: other.id, date: physical, activity: 'bici',
        segments: { create: [{ durationMin: 20 }] } } });
    await db.cardioSession.createMany({ data: [{ id: 'phase3-prev-a', userId: user.id, date: anchor(mon), activity: 'bici' },
        { id: 'phase3-prev-b', userId: user.id, date: anchor(sat), activity: 'bici' }] });
    const profile = { cupMl: 250, sections: ['water', 'steps', 'notes', 'supplements'], kcal: 2200, protein: 150, carbs: 270, fat: 60,
        energyProfile: { equation: 'male', level: 'low', heightCm: 174 } };
    assert.equal((await request(path + '/preferences', 'PUT', profile)).status, 200);
    assert.equal((await request(path + '/preferences', 'PUT', profile, other)).status, 200);
    assert.equal((await request(path + '/day', 'PUT', { steps: 6280, supplements: ['Magnesio'] })).status, 200);
    assert.equal((await request(`/diary/${wed}/day`, 'PUT', { steps: 0 })).status, 200);
    for (const [when, name, kcal] of [[date, 'Desayuno de prueba', 475], [mon, 'Desayuno del lunes', 1849],
        [tue, zeroFood, 0], [thu, 'Comida del jueves', 2090], [fri, 'Comida del viernes', 1920], [sat, 'Comida del sábado', 2420]]) {
        assert.equal((await request(`/diary/${when}/entries`, 'POST', sample(name, kcal))).status, 200);
    }
    const before = (await day()).body;
    assert.equal(before.activity.sessions.length, 3);
    assert.equal(new Set(before.activity.sessions.map(session => session.id)).size, 3);
    assert.equal(before.activity.sessions.find(row => row.id === 'phase3-strength').kcal, null);
    const beforeCardio = before.activity.sessions.find(row => row.id === 'phase3-treadmill');
    assert.equal(beforeCardio.durationMin, 25);
    assert.notEqual(beforeCardio.kcal, 900);
    const teen = (await day(other)).body.activity;
    assert(teen.informationOnly && teen.referenceKcal === null);
    assert.deepEqual(teen.sessions.map(row => [row.id, row.kcal]), [['phase3-teen', null]]);
    assert.equal((await request(path + '/activity/strength/phase3-strength', 'PUT', { durationMin: 90 }, other)).status, 404);

    await visit('/diary');
    await has('Desayuno de prueba');
    await has('Sin datos', '.diary-activity');
    await click('Editar duración de Press de banca', 'main');
    await fill('Duración (min)', '22');
    await click('Guardar duración');
    await dismiss();
    await click('Editar duración de Caminadora', 'main');
    await fill('Duración (min)', '35');
    await click('Guardar duración');
    await dismiss();
    const after = (await day()).body;
    assert.equal(after.preferences.kcal, 2200);
    assert.equal(after.activity.referenceKcal, before.activity.referenceKcal);
    assert.equal(after.activity.sessions.length, 3);
    assert(after.activity.sessions.find(row => row.id === 'phase3-treadmill').kcal > beforeCardio.kcal);
    assert(after.activity.sessions.find(row => row.id === 'phase3-strength').kcal > 0);
    assert.deepEqual((await db.cardioSegment.findMany({ where: { sessionId: 'phase3-treadmill' }, orderBy: { order: 'asc' } })).map(row => row.durationMin), [14, 21]);
    await scrollTo('.diary-activity');
    await shot('actividad-movil');
    console.log('Actividad · IDs, CDMX, datos faltantes, modo informativo y meta independiente');

    const weekly = (await request(`/diary/${lastWeek}/trends`)).body;
    assert.deepEqual(weekly.days.map(row => row.date), [mon, tue, wed, thu, fri, sat, sun]);
    assert.equal(weekly.days[1].intake.kcal, 0);
    assert.equal(weekly.days[2].intake, null);
    assert.deepEqual([weekly.days[2].steps, weekly.days[2].sessions, weekly.days[2].minutes], [0, 0, null]);
    assert.equal(weekly.days[6].sessions, null);
    assert.equal(weekly.days[6].weight, null);
    await visit('/progress');
    await has('Volumen esta semana');
    assert(!requests.some(url => /NutritionTrends/.test(url)));
    await click('Nutrición', 'main');
    await has('Tendencias semanales');
    await click('Semana anterior', '.nutrition-trends');
    await see('.nutrition-trend-bar[data-value="zero"]', 'cero registrado con marcador');
    assert(await evaluate(`document.querySelector('[aria-label="Ingesta"] .nutrition-trend-bar[data-value="zero"]').ariaLabel.includes('0 kcal')`));
    assert(await evaluate(`document.querySelector('[aria-label="Ingesta"] .nutrition-trend-bar[data-value="missing"]').ariaLabel.includes('Sin datos')`));
    await evaluate(`${q('[aria-label="Actividad"] .nutrition-trend-bar[data-value="zero"]')}.click()`);
    await has('0 pasos', '.nutrition-trend-detail');
    await shot('tendencias-movil');
    await size(1440, 1000, false);
    assert.equal(await evaluate(`getComputedStyle(${q('.nutrition-trend-grid')}).gridTemplateColumns.split(' ').length`), 3);
    await shot('tendencias-escritorio');
    await size(390, 844, true);

    await visit('/diary');
    await has('Desayuno de prueba');
    await click('Registrar', 'main');
    await has('Código de barras', dialog);
    for (const label of ['Tomar foto', 'Elegir de la galería', 'Buscar alimentos', 'Captura manual', 'Varios alimentos', 'Recetas y comidas', 'Dictar alimentos']) {
        assert(await evaluate(`!!(${button(label)})`), label);
    }
    assert.match(await evaluate(`getComputedStyle(${q(dialog)}).backdropFilter`), /url\("#?nl-lg-|blur\(/);
    await shot('registrar-movil');
    assert(!requests.some(url => /BarcodeCamera|barcode-decoder/i.test(url)));
    await click('Código de barras');
    await has('Capturar etiqueta', dialog);
    assert(!requests.some(url => /BarcodeCamera|barcode-decoder/.test(url)));
    // Feed a generated EAN-13 frame through browser MediaStream; the production decoder reads it.
    await evaluate(`(() => {
        const nav = navigator.mediaDevices;
        Object.defineProperty(nav, 'getUserMedia', { configurable: true, value: async () => {
            const canvas = document.createElement('canvas'); canvas.width = 570; canvas.height = 320;
            const context = canvas.getContext('2d'); const bits = ${JSON.stringify(ean13(knownCode))};
            const paint = () => {
                context.fillStyle = 'white'; context.fillRect(0, 0, 570, 320);
                context.fillStyle = 'black';
                for (let i = 0; i < bits.length; i++) if (bits[i] === '1') context.fillRect(47 + i * 5, 36, 5, 248);
            };
            paint();
            const stream = canvas.captureStream(10);
            window.phase3MockTrack = stream.getVideoTracks()[0];
            const timer = setInterval(() => { if (stream.active) paint(); else clearInterval(timer); }, 80);
            return stream;
        } });
        return true;
    })()`);
    await click('Leer con cámara');
    await has(product, dialog);
    assert(await evaluate(`window.phase3MockTrack.readyState === 'ended'`));
    assert(requests.some(url => /BarcodeCamera/.test(url)));
    assert(requests.some(url => /barcode-decoder/.test(url)));
    assert.deepEqual(products.calls, [knownCode]);
    await click('Revisar producto');
    await fill('Cantidad', '30', group(product));
    await click('Añadir por código');
    await fill('Código del envase', missingCode);
    await click('Buscar producto');
    await has('Sin coincidencia nutricional utilizable', dialog);
    await click('Capturar etiqueta');
    await fill('Ingrediente 2', manualLabel);
    await fill('Cantidad', '45', group(manualLabel));
    for (const [label, value] of [['Gramos de referencia en la etiqueta o captura', '50'], ['Energía (kcal)', '194'],
        ['Proteína (g)', '5'], ['Carbos (g)', '20'], ['Grasas (g)', '4']]) await fill(label, value, group(manualLabel));
    assert.equal((await day()).body.day.entries.length, 1);

    await size(390, 420, true);
    await evaluate(`(${field('Grasas (g)', group(manualLabel))}).focus()`);
    await wait(`(() => { const r = document.activeElement.getBoundingClientRect(); return r.top >= ${q(dialog)}.getBoundingClientRect().top && r.bottom <= visualViewport.height + 1; })()`, 'campo visible con altura de teclado simulada');
    await size(390, 844, true);
    await click('Guardar como receta o comida');
    await fill('Guardar como', 'recipe');
    await fill('Nombre para repetir', 'Tostadas y totopos');
    await saveTemplate('Tostadas y totopos');
    await click('Guardar como receta o comida');
    await fill('Guardar como', 'meal');
    await fill('Nombre para repetir', 'Colación de maíz');
    await saveTemplate('Colación de maíz');
    async function saveTemplate(name) {
        await click('Guardar para repetir');
        await has(`${name} quedó guardada para repetir.`, dialog);
    }
    await fill('Registrar en', 'lunch');
    await offline(true);
    await click('Confirmar comida');
    await has('Sin conexión. Tus cambios quedan en el borrador', dialog);
    assert.equal((await day()).body.day.entries.length, 1);
    await offline(false);
    await click('Cerrar panel');
    await dismiss();
    await send('Page.reload', { ignoreCache: true });
    await has('Desayuno de prueba');
    await click('Registrar', 'main');
    await click('Retomar lista de alimentos');
    await see(group(product), 'borrador rápido restaurado');
    assert.equal(await evaluate(`(${field('Cantidad', group(product))}).value`), '30');
    assert.equal(await evaluate(`(${field('Registrar en')}).value`), 'lunch');
    await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/diary/*/meal', requestStage: 'Response' }] });
    const paused = nextEvent('Fetch.requestPaused');
    await evaluate(`(() => { const form = ${q(dialog + ' form')}; form.requestSubmit(); form.requestSubmit(); })()`);
    const committed = await paused;
    assert.equal(committed.responseStatusCode, 200);
    await send('Fetch.failRequest', { requestId: committed.requestId, errorReason: 'ConnectionClosed' });
    await send('Fetch.disable');
    await has('No se pudo conectar con el servidor', dialog);
    assert.equal((await day()).body.day.entries.length, 3);
    await click('Reintentar confirmación');
    await dismiss();
    const saved = (await day()).body.day.entries.filter(row => row.meal === 'lunch');
    assert.deepEqual(saved.map(row => [row.source, row.grams, row.baseGrams, row.kcal, row.barcode]).sort(),
        [['label', 45, 50, 194, missingCode], ['open-food-facts', 30, 100, 412, knownCode]]);
    console.log('Código EAN-13 sintético · lector real, catálogo simulado, captura por etiqueta, lista y reintento sin duplicados');

    await click('Agregar a Cena', 'main');
    await click('Recetas y comidas');
    await click('Colación de maíz');
    await has('Comida guardada · Colación de maíz', dialog);
    assert.equal(await evaluate(`(${field('Cantidad', group(product))}).value`), '30');
    await click('Confirmar comida');
    await dismiss();
    assert.equal((await day()).body.day.entries.filter(row => row.meal === 'dinner').length, 2);
    await click('Agregar a Colaciones', 'main');
    await click('Recetas y comidas');
    await click('Tostadas y totopos');
    await see(group(product), 'receta lista para repetir');
    assert.equal(await evaluate(`(${field('Cantidad', group(product))}).value`), '15');
    await click('Confirmar comida');
    await dismiss();
    assert.equal((await day()).body.day.entries.find(row => row.meal === 'snacks' && row.source === 'label').grams, 22.5);
    assert.deepEqual((await request(path + '/templates', 'GET', undefined, other)).body, []);

    await evaluate(`window.SpeechRecognition = class {
        start() { queueMicrotask(() => { this.onresult({ resultIndex: 0, results: [[{ transcript: '120 g de arroz blanco' }]] }); this.onend(); }); }
        stop() { this.onend(); }
        abort() {}
    }; true`);
    await click('Registrar', 'main');
    await click('Dictar alimentos');
    await click('Empezar dictado');
    await wait(`(${field('Lista editable')}).value === '120 g de arroz blanco'`, 'transcripción editable simulada');
    await fill('Lista editable', '125 g de arroz blanco; 30 g de tortilla de maíz');
    await click('Revisar lista');
    await see(group('tortilla de maíz'), 'segunda entrada dictada');
    await wait(`!!document.querySelector('${group('arroz blanco')} .diary-source-row')`, 'candidatos de arroz blanco');
    await evaluate(`document.querySelector('${group('arroz blanco')} .diary-source-row').click()`);
    await wait(`!!document.querySelector('${group('tortilla de maíz')} .diary-source-row')`, 'candidatos de tortilla de maíz');
    await evaluate(`document.querySelector('${group('tortilla de maíz')} .diary-source-row').click()`);
    assert.equal(await evaluate(`(${field('Cantidad', group('arroz blanco'))}).value`), '125');
    await click('Confirmar comida');
    await dismiss();
    assert((await day()).body.day.entries.some(row => row.name === 'arroz blanco' && row.grams === 125 && ['usda-foundation', 'usda-sr-legacy', 'cnf-2015', 'catalog'].includes(row.source)));
    await evaluate(`(() => {
        window.SpeechRecognition = undefined;
        Object.defineProperty(window, 'webkitSpeechRecognition', { configurable: true, value: undefined });
        Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { configurable: true,
            value: async () => { throw new DOMException('Synthetic denial', 'NotAllowedError'); } });
    })()`);
    await click('Registrar', 'main');
    await click('Dictar alimentos');
    await has('Tu navegador no ofrece dictado', dialog);
    await click('Registrar');
    await click('Código de barras');
    await click('Leer con cámara');
    await has('El navegador no permitió usar la cámara', dialog);
    await click('Registrar');
    await click('Captura manual');
    await has('Nombre del alimento', dialog);
    await click('Cerrar panel');
    await dismiss();
    console.log('Receta y comida repetidas · dictado simulado es-MX con texto editable');

    await evaluate(`${q('main')}.scrollTop = ${q('main')}.scrollHeight`);
    assert(await evaluate(`${q('.diary-tracking:last-child')}.getBoundingClientRect().bottom < ${q('.diary-register')}.getBoundingClientRect().top`));
    await visit('/settings');
    assert(!await evaluate(`!!${q('.settings-appearance')}`));
    await click('Apariencia', 'main');
    await has('Reducir transparencia');
    await evaluate(`${q('.settings-appearance')}.click()`);
    await visit('/diary');
    await has('Desayuno de prueba');
    assert(await evaluate(`getComputedStyle(${q('.app-nav')}).backdropFilter === 'none'`));
    await size(1440, 1000, false);
    await evaluate(`${q('main')}.scrollTop = ${q('main')}.scrollHeight`);
    assert(await evaluate(`${q('.diary-tracking:last-child')}.getBoundingClientRect().bottom < ${q('.diary-register')}.getBoundingClientRect().top`));
    await click('Registrar', 'main');
    await wait(`getComputedStyle(${q(dialog)}).backdropFilter === 'none' && ${q(dialog)}.getBoundingClientRect().bottom <= innerHeight + 1`, 'Registrar opaco en escritorio');
    await shot('registrar-escritorio-opaco');
    await click('Cerrar panel');
    await dismiss();

    const exported = await request('/backup/export');
    assert.equal(exported.status, 200);
    const backup = exported.body;
    assert.equal(backup.backupSchemaVersion, BACKUP_VERSION);
    assert.equal(backup.data.DiaryMealTemplate.length, 2);
    assert.equal(backup.data.WorkoutLog.find(row => row.id === 'phase3-strength').durationMin, 22);
    assert(backup.data.DiaryEntry.some(row => row.barcode === missingCode));
    const fresh = tag => db.user.create({ data: { username: tag, email: `${tag}@synthetic.invalid`, passwordHash: 'synthetic', firstName: 'Test', lastName: 'Restore' } });
    const target = await fresh('restore-v9');
    const restore = await request('/backup/import', 'POST', backup, target);
    assert.equal(restore.status, 200, JSON.stringify(restore.body));
    assert.equal(restore.body.stats.DiaryMealTemplate.created, 2);
    assert.equal((await request(path + '/templates', 'GET', undefined, target)).body.length, 2);
    for (const version of [4, 6, 7, 8]) {
        const older = olderBackup(backup, version);
        const restored = await request('/backup/import', 'POST', older, await fresh('restore-v' + version));
        assert.equal(restored.status, 200, JSON.stringify(restored.body));
        assert.equal(restored.body.stats.DiaryEntry.created, version >= 7 ? backup.data.DiaryEntry.length : 0);
        assert.equal(restored.body.stats.DiaryMealTemplate.created, version >= 8 ? backup.data.DiaryMealTemplate.length : 0);
        assert.equal(restored.body.stats.WorkoutLog.created, backup.data.WorkoutLog.length);
    }
    assert.equal((await request('/backup/import', 'POST', olderBackup(backup, 7), target)).status, 200);
    assert.equal((await day(target)).body.day.entries.find(row => row.name === manualLabel).barcode, missingCode);
    console.log('Respaldos · v4–v8 restaurados en cuentas desechables; modo opaco y última fila comprobados');
}
