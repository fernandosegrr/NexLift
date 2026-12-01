import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { shiftTrainingCivilDate } from '../../src/generated/training.cjs';

const banana = [{ name: 'Plátano', preparation: 'Crudo', grams: 118 }];
const mixed = [
    { name: 'Pechuga de pollo', preparation: 'A la parrilla', grams: 130 },
    { name: 'Arroz blanco', preparation: 'Cocido', grams: 100 },
    { name: 'Zanahoria glaseada', preparation: 'Cocida', grams: 40 },
    { name: 'Cocido', preparation: '', grams: 20 },
];
const photo = filename => fileURLToPath(new URL(`./meal-photos/${filename}`, import.meta.url));

export function createMock() {
    const queue = [];
    let calls = 0;
    return {
        push: value => queue.push(value),
        get calls() { return calls; },
        async provider(jpeg) {
            assert(jpeg[0] === 0xff && jpeg[1] === 0xd8);
            calls++;
            assert(queue.length, 'Only canned results may reach the photo mock');
            const next = queue.shift();
            if (next instanceof Error) throw next;
            return next;
        },
    };
}

export async function verifyPhoto({ origin, db, date, user, other, token, visit, evaluate, wait, has, see, shot, send, nextEvent, mock }) {
    const request = async (path, method = 'GET', payload, account = user) => {
        const res = await fetch(origin + '/api' + path, { method, headers: {
            ...(account ? { Authorization: 'Bearer ' + token(account) } : {}),
            ...(payload ? { 'Content-Type': 'application/json' } : {}),
        }, ...(payload ? { body: JSON.stringify(payload) } : {}) });
        return { status: res.status, body: await res.json() };
    };
    const dialog = 'dialog[open]';
    const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
    const button = (label, root = dialog) => `[...(${query(root)}?.querySelectorAll('button') || [])].find(b => !b.disabled &&
        (b.getAttribute('aria-label') === ${JSON.stringify(label)} || (b.querySelector('strong') || b).textContent.trim() === ${JSON.stringify(label)}))`;
    const click = async (name, root) => {
        const target = button(name, root);
        await wait(`!!(${target})`, name);
        await evaluate(`(${target}).click()`);
    };
    const tap = async (name, root) => {
        const target = button(name, root);
        await wait(`!!(${target})`, name);
        const [x, y] = await evaluate(`(() => { const area = (${target}).getBoundingClientRect(); return [area.x + area.width / 2, area.y + area.height / 2]; })()`);
        const hit = await evaluate(`document.elementFromPoint(${x},${y})?.closest('button') === (${target})`);
        assert(hit, `${name} must be touchable`);
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const field = (name, root = dialog) =>
        `[...(${query(root)}?.querySelectorAll('label') || [])].find(el => [...el.childNodes].filter(node => node.nodeType === 3)
            .map(node => node.textContent).join('').trim() === ${JSON.stringify(name)})?.querySelector('input,select')`;
    const value = (name, root) => evaluate(`(${field(name, root)})?.value`);
    const fill = async (name, next, root) => {
        const target = field(name, root);
        await wait(`!!(${target})`, name);
        await evaluate(`(() => { const el = ${target}; Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, ${JSON.stringify(next)});
            el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); })()`);
    };
    const group = name => `.diary-ingredient[aria-label="${name}"]`;
    const dismissed = () => wait(`!${query(dialog)}`, 'panel cerrado');
    const choose = async (label, filename) => {
        const opening = nextEvent('Page.fileChooserOpened');
        await tap(label);
        const { backendNodeId } = await opening;
        await send('DOM.setFileInputFiles', { backendNodeId, files: filename ? [photo(filename)] : [] });
    };
    const offline = async state => {
        await send('Network.emulateNetworkConditions', { offline: state, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
        await wait(`navigator.onLine === ${!state}`, state ? 'sin conexión' : 'con conexión');
    };
    const day = target => request('/diary/' + target);
    const historical = shiftTrainingCivilDate(date, -1);
    const openDate = async target => {
        await click('Hoy', 'main');
        await fill('Fecha del diario', target);
        await click('Ver fecha');
        await dismissed();
        await see('.diary-register', 'día listo');
    };

    await visit('/diary');
    await see('.diary-register', 'diario listo');
    await send('Page.setInterceptFileChooserDialog', { enabled: true });
    await tap('Registrar', 'main');
    await has('Buscar alimentos', dialog);
    await has('Captura manual', dialog);
    assert.equal(await evaluate(`${query('input[aria-label="Archivo de cámara"]')}.getAttribute('capture')`), 'environment');
    assert.match(await evaluate(`getComputedStyle(${query(dialog)}).backdropFilter`), /url\("#?nl-lg-|blur\(/);
    await shot('registrar');
    await choose('Tomar foto', null);
    await has('revisa los permisos', dialog);
    await choose('Elegir de la galería', 'banana.jpg');
    await see('.diary-photo-preview', 'foto simple');
    await has('compartes esta foto con OpenAI', dialog);
    assert.equal(mock.calls, 0, 'Preview waits for consent');
    await offline(true);
    await click('Analizar foto');
    await has('Sin conexión', dialog);
    assert.equal(mock.calls, 0);
    await offline(false);
    mock.push({ items: banana });
    await click('Reintentar análisis');
    await has('Revisar comida', dialog);
    assert.equal(await value('Registrar en'), 'breakfast');
    assert.equal((await day(date)).body.day.entries.length, 0);
    await fill('Cantidad', '140', group('Plátano'));
    await click('Confirmar comida');
    await dismissed();
    const simple = (await day(date)).body.day;
    assert.equal(simple.entries.length, 1);
    assert.equal(simple.entries[0].grams, 140);
    assert(simple.nutrition.kcal > 115 && simple.nutrition.kcal < 140, `Kcal plátano 140g: ${simple.nutrition.kcal}`);
    console.log('Escáner · plato simple, análisis explícito, pérdida de señal antes del análisis y corrección');

    await openDate(historical);
    await click('Agregar a Comida', 'main');
    await choose('Tomar foto', 'chicken-rice.jpg');
    await see('.diary-photo-preview', 'foto mixta');
    await has('Comida ·', dialog);
    await shot('vista-previa');
    mock.push(new DOMException('simulated', 'TimeoutError'));
    await click('Analizar foto');
    await has('tardó demasiado', dialog);
    mock.push({ items: [{ name: 'Inválido', preparation: '', grams: 'invalid' }] });
    await click('Reintentar análisis');
    await has('resultado inválido', dialog);
    mock.push({ items: mixed });
    await click('Reintentar análisis');
    await has('Revisar comida', dialog);
    assert.equal(await value('Registrar en'), 'lunch');
    assert.equal((await day(historical)).body.day.entries.length, 0);
    await has('Varias coincidencias', group('Cocido'));
    await wait(`!!document.querySelector('${group('Cocido')} .diary-source-row')`, 'candidato cocido');
    await evaluate(`document.querySelector('${group('Cocido')} .diary-source-row').click()`);
    await wait(`!document.querySelector('${group('Cocido')} .diary-source-row')`, 'candidato seleccionado');
    await click('Quitar Cocido', group('Cocido'));
    await fill('Ingrediente 1', 'Pechuga de pollo a la parrilla', group('Pechuga de pollo'));
    await fill('Cantidad', '150', group('Pechuga de pollo a la parrilla'));
    await has('Sin coincidencia', group('Zanahoria glaseada'));
    await click('Etiqueta o manual', group('Zanahoria glaseada'));
    await fill('Unidad', 'tbsp', group('Zanahoria glaseada'));
    for (const [label, next] of [['Cantidad', '2'], ['Peso por unidad (g)', '18'], ['Gramos de referencia en la etiqueta o captura', '30'],
        ['Energía (kcal)', '80'], ['Proteína (g)', '2'], ['Carbos (g)', '12'], ['Grasas (g)', '4']]) await fill(label, next, group('Zanahoria glaseada'));
    await click('Añadir ingrediente o extra');
    await fill('Ingrediente 4', 'Aceite de oliva');
    await fill('Cantidad', '5', group('Aceite de oliva'));
    await wait(`!!document.querySelector('${group('Aceite de oliva')} .diary-source-row')`, 'candidatos aceite de oliva');
    await evaluate(`document.querySelector('${group('Aceite de oliva')} .diary-source-row').click()`);
    await evaluate(`${query(dialog)}.scrollTop = 0`);
    await shot('revision-editable');
    await evaluate(`${query(group('Zanahoria glaseada'))}.scrollIntoView({block:'start'})`);
    await shot('revision-etiqueta');
    await offline(true);
    await click('Confirmar comida');
    await has('Tus cambios quedan en el borrador', dialog);
    assert.equal((await day(historical)).body.day.entries.length, 0);
    assert.equal(await value('Cantidad', group('Pechuga de pollo a la parrilla')), '150');
    await offline(false);
    const storageKey = `nexlift_diary_photo_v1:${user.id}:${historical}:lunch`;
    const saved = await evaluate(`sessionStorage.getItem(${JSON.stringify(storageKey)})`);
    assert(saved && !/data:image|blob:|base64/.test(saved));
    await visit('/diary');
    await see('.diary-register', 'diario recargado');
    await openDate(historical);
    await click('Agregar a Comida', 'main');
    await click('Retomar borrador');
    await see(group('Zanahoria glaseada'), 'revisión cargada');
    assert.equal(await value('Peso por unidad (g)', group('Zanahoria glaseada')), '18');
    assert.equal(await value('Cantidad', group('Pechuga de pollo a la parrilla')), '150');

    await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/diary/*/meal', requestStage: 'Response' }] });
    const intercepted = nextEvent('Fetch.requestPaused');
    await evaluate(`(() => { const form = ${query(dialog + ' form')}; form.requestSubmit(); form.requestSubmit(); })()`);
    const pending = await intercepted;
    assert.equal(pending.responseStatusCode, 200);
    await send('Fetch.failRequest', { requestId: pending.requestId, errorReason: 'ConnectionClosed' });
    await send('Fetch.disable');
    await has('No se pudo conectar con el servidor', dialog);
    const attempted = JSON.parse(await evaluate(`sessionStorage.getItem(${JSON.stringify(storageKey)})`)).pending;
    const committed = (await day(historical)).body.day;
    assert.equal(committed.entries.length, 4);
    assert(committed.entries.every(entry => entry.meal === 'lunch'));
    assert.equal(committed.entries.find(entry => entry.name === 'Zanahoria glaseada').grams, 36);
    assert.equal(committed.entries.find(entry => entry.name === 'Zanahoria glaseada').baseGrams, 30);
    assert(committed.nutrition.kcal > 400 && committed.nutrition.kcal < 600, `Kcal comida mixta: ${committed.nutrition.kcal}`);
    await click('Reintentar confirmación');
    await dismissed();
    assert.equal((await day(historical)).body.day.entries.length, 4);
    assert.equal(await evaluate(`sessionStorage.getItem(${JSON.stringify(storageKey)})`), null);
    const duplicate = await Promise.all([1, 2].map(() => request('/diary/' + historical + '/meal', 'POST', attempted)));
    assert(duplicate.every(row => row.status === 200 && row.body.day.entries.length === 4));
    assert.equal((await request('/diary/' + date + '/meal', 'POST', attempted)).status, 409);
    assert.equal((await day(date)).body.day.entries.length, 1);
    assert.equal((await request('/diary/' + historical, 'GET', undefined, other)).body.day.entries.length, 0);
    assert.equal((await request('/diary/' + historical + '/meal', 'POST', { ...attempted, requestId: randomUUID(),
        items: [attempted.items[0], { ...attempted.items[0], foodKey: 'cnf-2015:0' }] })).status, 422);
    assert.equal((await day(historical)).body.day.entries.length, 4, 'Failed batches save no ingredient');
    const backup = await request('/backup/export');
    assert.equal(backup.status, 200);
    assert.equal(backup.body.data.DiaryEntry.length, 5);
    assert.deepEqual(Object.keys(backup.body.data.DiaryEntry[0]).sort(), Object.keys(committed.entries[0]).sort());
    assert.equal(await db.diaryEntryReceipt.count({ where: { userId: user.id } }), 2);
    const restore = await request('/backup/import', 'POST', backup.body, other);
    assert.equal(restore.body.stats.DiaryEntry.created, 5);
    const restored = (await request('/diary/' + historical, 'GET', undefined, other)).body.day;
    for (const key of Object.keys(committed.nutrition)) assert(Math.abs(restored.nutrition[key] - committed.nutrition[key]) < 1e-9);

    await click('Agregar a Cena', 'main');
    await choose('Elegir de la galería', 'README.md');
    await has('No se pudo abrir esta foto', dialog);
    await click('Terminar manualmente');
    await has('Revisar comida', dialog);
    assert.equal(await value('Registrar en'), 'dinner');
    await fill('Ingrediente 1', 'Aderezo de prueba');
    await click('Cerrar panel');
    await dismissed();
    assert.equal((await day(historical)).body.day.entries.length, 4);
    await click('Agregar a Cena', 'main');
    await click('Buscar alimentos');
    await fill('Alimento', 'huevo cocido');
    await wait(`document.querySelector('dialog .diary-results button')?.textContent.toLowerCase().includes('huevo')`, 'resultado huevo');
    await evaluate(`${query('dialog .diary-results button')}.click()`);
    await click('Confirmar alimento');
    await dismissed();
    await click('Agregar a Cena', 'main');
    await click('Captura manual');
    for (const [label, next] of [['Nombre del alimento', 'Captura de prueba'], ['Porción en gramos (g)', '50'], ['Calorías (kcal)', '45'],
        ['Proteína (g)', '2'], ['Carbos (g)', '9'], ['Grasas (g)', '0']]) await fill(label, next);
    await click('Confirmar alimento');
    await dismissed();
    const legacyMethods = (await day(historical)).body.day.entries.filter(entry => entry.meal === 'dinner');
    assert.equal(legacyMethods.length, 2);
    assert(legacyMethods.some(entry => entry.name === 'Captura de prueba'));
    assert(legacyMethods.some(entry => /huevo/i.test(entry.name)));
    console.log('Escáner · mixto, catálogo ambiguo, sin coincidencia, etiqueta, conversión, extra y eliminación');
    console.log('Escáner · sin conexión, borrador tras recarga, doble envío, respuesta perdida, reintentos, respaldo/restauración y aislamiento');
    console.log('Escáner · archivo incompatible, salida manual sin envío de foto, catálogo y captura existentes');
    assert.equal(mock.calls, 4);
}
