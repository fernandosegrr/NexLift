import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { shiftTrainingCivilDate } from '../../src/generated/training.cjs';
import { BACKUP_VERSION, CATALOG_ENTRY_FIELDS, checksum, DIARY_ENTITIES, QUICK_DIARY_ENTITIES, QUICK_DIARY_FIELDS } from '../../src/services/backupFormat.js';

export async function verifyDiary({ db, origin, date, user, other, token, visit, evaluate, wait, has, see, shot, send, nextEvent, workoutDay, mode, recording }) {
    const request = async (path, method = 'GET', payload, account = user) => {
        const res = await fetch(origin + '/api' + path, {
            method,
            headers: { ...(account ? { Authorization: 'Bearer ' + token(account) } : {}),
                ...(payload ? { 'Content-Type': 'application/json' } : {}) },
            ...(payload ? { body: JSON.stringify(payload) } : {}),
        });
        return { status: res.status, body: await res.json() };
    };
    const diary = '/diary/' + date;
    const selector = css => `document.querySelector(${JSON.stringify(css)})`;
    const button = (value, root = 'main') => `[...(${selector(root)}?.querySelectorAll('button')||[])].find(b=>!b.disabled && (b.textContent.trim()===${JSON.stringify(value)} || b.getAttribute('aria-label')===${JSON.stringify(value)} || (b.querySelector('strong') && b.querySelector('strong').textContent.trim()===${JSON.stringify(value)})))`;
    const click = async (value, root) => {
        const find = button(value, root);
        await wait(`!!(${find})`, value);
        await evaluate(`(${find}).click()`);
    };
    const input = async (finder, value) => {
        await wait(`!!(${finder})`, 'input ' + value);
        await evaluate(`(() => {
            const field = ${finder};
            Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field,${JSON.stringify(value)});
            field.dispatchEvent(new Event('input',{bubbles:true}));
            field.dispatchEvent(new Event('change',{bubbles:true}));
        })()`);
    };
    const field = label => `[...document.querySelectorAll('dialog label')].find(l=>l.textContent.trim()===${JSON.stringify(label)})?.querySelector('input,textarea')`;
    const panel = 'dialog[open]';
    const dismissed = () => wait(`!${selector(panel)}`, 'panel cerrado');
    const polish = mode === 'polish-after';
    const capture = name => !polish || name === 'diario-comidas' ? shot(`${mode}-${polish ? 'diario' : name}`) : undefined;
    const tap = async css => {
        const [x, y] = await evaluate(`(()=>{ const r=${selector(css)}.getBoundingClientRect();return [r.x + r.width/2, r.y + r.height/2]; })()`);
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const tapRegister = () => tap('.diary-register');
    const glass = css => evaluate(`(() => {
        const style = getComputedStyle(${selector(css)});
        return { filter: style.backdropFilter, background: style.backgroundColor, border: style.borderTopWidth };
    })()`);
    const assertGlass = async (css) => {
        const style = await glass(css);
        assert(/url\("#?nl-lg-|blur\(/.test(style.filter), `Se esperaba backdropFilter Liquid Glass en ${css}, actual: ${style.filter}`);
        const alpha = style.background.match(/rgba\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)\)/);
        assert(alpha && Number(alpha[1]) <= 0.45, `Se esperaba fondo translúcido en ${css}, actual: ${style.background}`);
        assert.equal(style.border, '1px');
    };
    const scrollTo = offset => evaluate(`document.querySelector('main').scrollTop = ${offset}`);
    const readNavPixels = async offset => {
        await scrollTo(offset);
        const y = await evaluate(`new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(Math.ceil(${selector('.app-nav')}.getBoundingClientRect().top) + 7))))`);
        const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { x: 34, y, width: 100, height: 8, scale: 1 } });
        return evaluate(`(async () => {
            const image = new Image(); image.src = 'data:image/png;base64,${data}'; await image.decode();
            const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
            const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
            return Array.from(ctx.getImageData(0, 0, canvas.width, canvas.height).data).filter((_, index) => index % 4 === 0);
        })()`);
    };
    const measureNav = async () => {
        const reference = await readNavPixels(0);
        let greatestDifference = 0;
        for (const offset of [60, 125, 190, 265, 345, 430]) {
            const pixels = await readNavPixels(offset);
            const difference = pixels.reduce((sum, value, index) => sum + Math.abs(value - reference[index]), 0) / pixels.length;
            greatestDifference = Math.max(greatestDifference, difference);
        }
        return greatestDifference;
    };
    const mobileGeometry = () => evaluate(`(() => {
        const nav = document.querySelector('.app-nav').getBoundingClientRect();
        const register = document.querySelector('.diary-register').getBoundingClientRect();
        return { width: innerWidth, navOnScreen: nav.bottom <= innerHeight && nav.left >= 0 && nav.right <= innerWidth,
            registerAboveNav: register.bottom <= nav.top, touchSize: register.height >= 44, right: register.right,
            overflow: document.documentElement.scrollWidth > innerWidth, targets: [...document.querySelectorAll('.app-destination')].every(a=>a.getBoundingClientRect().height>=44) };
    })()`);

    console.log('Diario · alimentos, porciones y estados');
    await visit('/diary');
    await see('.diary-register', 'diario disponible');
    const geometry = await mobileGeometry();
    assert.equal(geometry.width, 390);
    assert.equal(geometry.navOnScreen && geometry.registerAboveNav && geometry.touchSize && geometry.targets && !geometry.overflow, true);
    assert(geometry.right >= 360);
    await tapRegister();
    await has('Captura manual', panel);
    await click('Buscar alimentos', panel);
    await input(field('Alimento'), 'plátano');
    await wait(`document.querySelector('dialog .diary-results')?.textContent.includes('Plátano')`, 'resultados de plátano');
    await evaluate(`${selector('dialog .diary-results button')}.click()`);
    await see('dialog input[type="number"]', 'entrada de porción');
    assert.equal(await evaluate(`${selector('.diary-kcal strong')}.textContent`), '—');
    await input(field('Porción en gramos (g)'), '120');
    await click('Confirmar alimento', panel);
    await dismissed();
    await has('Plátano', '.diary-meal');
    assert.equal(await evaluate(`${selector('.diary-kcal strong')}.textContent`), '107');

    await click('Agregar a Desayuno');
    await click('Captura manual', panel);
    for (const [label, value] of [
        ['Nombre del alimento', 'Tostada de aguacate'], ['Porción en gramos (g)', '110'], ['Calorías (kcal)', '246'],
        ['Proteína (g)', '8'], ['Carbos (g)', '28'], ['Grasas (g)', '12'],
    ]) await input(field(label), value);
    await click('Confirmar alimento', panel);
    await dismissed();
    await click('Editar Tostada de aguacate');
    await input(field('Porción en gramos (g)'), '165');
    await click('Guardar porción', panel);
    await dismissed();
    await has('165 g', '.diary-meal');
    assert.equal(await evaluate(`${selector('.diary-kcal strong')}.textContent`), '476');

    const add = async (meal, name, expectedText = name) => {
        await click('Agregar a ' + meal);
        await click('Buscar alimentos', panel);
        await input(field('Alimento'), name);
        await wait(`document.querySelector('dialog .diary-results button')?.textContent.toLowerCase().includes(${JSON.stringify(expectedText.toLowerCase())})`, name);
        await evaluate(`${selector('dialog .diary-results button')}.click()`);
        await click('Confirmar alimento', panel);
        await dismissed();
    };
    await add('Comida', 'pechuga de pollo', 'pollo');
    await add('Comida', 'arroz blanco cocido', 'arroz');
    await add('Cena', 'salmón', 'salm');
    await add('Colaciones', 'almendras tostadas', 'almendra');
    await wait(`!![...document.querySelectorAll('main button')].find(b => (b.getAttribute('aria-label') || '').toLowerCase().includes('almendra'))`, 'almendras en colaciones');
    await evaluate(`[...document.querySelectorAll('main button')].find(b => (b.getAttribute('aria-label') || '').toLowerCase().includes('almendra')).click()`);
    await click('Eliminar alimento', panel);
    await click('Confirmar eliminación', panel);
    await dismissed();
    assert.equal((await request(diary)).body.day.entries.length, 5);
    await click('Cerrar día');
    await has('Reabrir día');
    assert.equal((await request(diary + '/day', 'PUT', { waterMl: 50 })).status, 409);
    assert.equal(await evaluate(`!!${selector('.diary-register')}`), false);
    await click('Reabrir día');
    await see('.diary-register', 'día reabierto');
    await click('Semana anterior');
    await has('0 registros');
    assert.equal((await request('/diary/' + shiftTrainingCivilDate(date, -7))).body.day.entries.length, 0);
    await click('Semana siguiente');
    await has('Tostada de aguacate');
    await click('Hoy');
    await input(field('Fecha del diario'), shiftTrainingCivilDate(date, -1));
    await click('Ver fecha', panel);
    await has('0 registros');
    await click(await evaluate(`${selector('.diary-date-button')}.textContent.trim()`));
    await click('Ir a hoy', panel);
    await has('Tostada de aguacate');

    await click('Personalizar diario');
    for (const [label, value] of [['Tamaño del vaso (ml)', '300'], ['Energía (kcal)', '2350'], ['Proteína (g)', '155'], ['Carbos (g)', '245'], ['Grasas (g)', '78']]) {
        await input(field(label), value);
    }
    await click('Guardar preferencias', panel);
    await dismissed();
    await click('Añadir vaso');
    await has('300 ml · vaso de 300 ml');
    await click('Registrar pasos');
    await input(field('Pasos'), '7240');
    await click('Guardar', panel);
    await dismissed();
    await click('Añadir nota');
    await input(field('Notas del día'), 'Comida de prueba');
    await click('Guardar', panel);
    await dismissed();
    await click('Agregar suplemento');
    await input(field('Nombre y dosis'), 'Magnesio, 1 cápsula');
    await click('Guardar', panel);
    await dismissed();
    await click('Creatina');
    await wait(`${selector('.diary-creatine')}?.getAttribute('aria-checked')==='true'`, 'creatina marcada');
    assert.equal((await request('/body/checkin?date=' + date)).body.creatineTaken, true);
    await visit('/');
    await has('Creatina 5g');
    const homeSwitch = "[...document.querySelectorAll('main [role=switch]')].find(button=>button.textContent.includes('Creatina 5g'))";
    await wait(`${homeSwitch}?.getAttribute('aria-checked')==='true'`, 'creatina desde Inicio');
    await evaluate(`${homeSwitch}.click()`);
    await waitForServer(async () => (await request('/body/checkin?date=' + date)).body.creatineTaken === false);
    await visit('/diary');
    await see('.diary-creatine[aria-checked=false]', 'creatina sincronizada de vuelta');

    console.log('Diario · idempotencia, aislamiento y respaldo portátil');
    const trial = { requestId: randomUUID(), meal: 'snacks', name: 'Registro temporal', grams: 100, baseGrams: 100, kcal: 20, protein: 1, carbs: 2, fat: 1 };
    const duplicates = await Promise.all([request(diary + '/entries', 'POST', trial), request(diary + '/entries', 'POST', trial)]);
    for (const result of duplicates) {
        assert.equal(result.status, 200);
        assert.equal(result.body.day.entries.filter(row => row.name === trial.name).length, 1);
    }
    const saved = duplicates[0].body.day.entries.find(row => row.name === trial.name);
    assert.equal((await request(diary + '/entries', 'POST', { ...trial, grams: 101 })).status, 409);
    assert.equal((await request(diary + '/entries/' + saved.id + '/portion', 'PUT', { grams: 500 }, other)).status, 404);
    assert.equal((await request(diary, 'GET', undefined, other)).body.day.entries.length, 0);
    assert.equal((await request(diary, 'GET', undefined, null)).status, 401);
    assert.equal((await request('/diary/2026-02-30')).status, 422);
    assert.equal((await request(diary + '/entries/' + saved.id, 'DELETE')).status, 200);
    assert.equal((await request(diary + '/entries', 'POST', trial)).body.day.entries.length, 5);
    const backup = (await request('/backup/export')).body;
    assert.equal(backup.backupSchemaVersion, BACKUP_VERSION);
    assert.equal(backup.data.DiaryEntry.length, 5);
    assert.equal(backup.data.DiaryEntryReceipt, undefined);
    const toast = backup.data.DiaryEntry.find(row => row.name === 'Tostada de aguacate');
    assert.deepEqual([toast.grams, toast.baseGrams, toast.kcal], [165, 110, 246]);
    assert.equal((await request('/backup/import?dryRun=true', 'POST', backup, other)).body.stats.DiaryEntry.wouldCreate, 5);
    assert.equal((await request('/backup/import', 'POST', backup, other)).body.stats.DiaryEntry.created, 5);
    assert.equal((await request('/backup/import', 'POST', backup, other)).body.stats.DiaryEntry.unchanged, 5);
    assert.deepEqual((await request(diary, 'GET', undefined, other)).body.day.entries
        .map(row => [row.name, row.grams, row.kcal]).sort(), backup.data.DiaryEntry.map(row => [row.name, row.grams, row.kcal]).sort());
    const version6 = structuredClone(backup);
    version6.backupSchemaVersion = 6;
    for (const name of [...DIARY_ENTITIES, ...QUICK_DIARY_ENTITIES]) { delete version6.data[name]; delete version6.manifest[name]; }
    for (const [name, fields] of [...Object.entries(QUICK_DIARY_FIELDS), ...Object.entries(CATALOG_ENTRY_FIELDS)]) for (const row of version6.data[name] ?? []) for (const field of fields) delete row[field];
    delete version6.exclusions?.FoodCatalogItem;
    for (const [name, rows] of Object.entries(version6.data)) version6.manifest[name] = { count: rows.length, sha256: checksum(rows) };
    delete version6.integrity;
    version6.integrity = { algorithm: 'sha256', sha256: checksum(version6) };
    assert.equal((await request('/backup/import', 'POST', version6)).body.stats.DiaryEntry.expected, 0);
    assert.equal((await request(diary)).body.day.entries.length, 5);

    if (mode === 'polish-before') {
        await visit('/diary');
        await has('Tostada de aguacate');
        await capture('diario');
        return;
    }

    console.log('Móvil · capturas y superficies opacas');
    await visit('/progress');
    await has('Volumen esta semana');
    await has('Asistencia (30 días)');
    const exerciseSelector = `[...document.querySelectorAll('main h3')].find(heading => heading.textContent.includes('Progreso por Ejercicio'))?.parentElement.querySelector('button')`;
    await wait(`!!(${exerciseSelector})`, 'selector de ejercicio');
    await evaluate(`(${exerciseSelector}).click()`);
    await input(selector('input[placeholder="Buscar ejercicio..."]'), 'Press de banca');
    const chest = `[...document.querySelectorAll('button')].find(item => item.querySelector('p')?.textContent === 'Pecho')`;
    await wait(`!!(${chest})`, 'grupo Pecho');
    await evaluate(`(${chest}).click()`);
    await click('Press de banca', '.fixed.inset-0 .overflow-y-auto');
    await see('.recharts-area-curve', 'curva del historial de Press de banca');
    await evaluate(`document.querySelector('main').scrollTop = 0`);
    await capture('progreso');

    if (recording) {
        await visit('/');
        await has('Fuerza base');
        await recording.hold(1.4);
        await evaluate(`window.nexliftNavMoved = false; document.querySelector('.app-nav-indicator')?.addEventListener('transitionrun', () => { window.nexliftNavMoved = true; }, { once: true })`);
        await recording.act(() => tap('.app-nav a[href="/diary"]'));
    } else {
        await visit('/diary');
    }
    await has('Tostada de aguacate');
    if (polish) {
        await wait('window.nexliftNavMoved', 'indicador de navegación en movimiento');
        await wait(`Math.abs(${selector('.app-nav-indicator')}.getBoundingClientRect().left - ${selector('.app-destination[aria-current="page"]')}.getBoundingClientRect().left) < 1`, 'indicador alineado con Diario');
        assert.equal(await evaluate(`(() => {
            const macros = [...document.querySelectorAll('.diary-summary .diary-macro strong')];
            const bottoms = macros.map(metric => metric.getBoundingClientRect().bottom);
            const days = [...document.querySelectorAll('.diary-week button')];
            return macros.length === 3 && Math.max(...bottoms) - Math.min(...bottoms) < 1
                && days.length === 7 && days.every(day => day.offsetWidth >= 44 && day.offsetHeight >= 44);
        })()`), true);
    }
    assert.equal(await evaluate(`!!${selector('.settings-appearance')}`), false);
    await assertGlass('.app-nav', 6, 0.24);
    await capture('diario-comidas');
    const compactOffset = await evaluate(`Math.ceil(${selector('.diary-summary')}.getBoundingClientRect().bottom) + 40`);
    if (recording) {
        await recording.hold(0.75);
        await recording.scroll(compactOffset, 2.9);
    } else await scrollTo(compactOffset);
    await see('.diary-calendar[data-compact="true"] .diary-condensed', 'encabezado compacto');
    await assertGlass('.diary-calendar-glass', 10, 0.62);
    await capture('diario-compacto');
    await recording?.hold(0.5);
    await evaluate(`window.nexliftSheetOpened = false; document.addEventListener('animationstart', event => {
        if (event.animationName === 'diary-sheet-enter') window.nexliftSheetOpened = true;
    })`);
    if (recording) await recording.act(tapRegister);
    else await tapRegister();
    await has('Captura manual', panel);
    if (polish) await wait('window.nexliftSheetOpened', 'animación de Registrar');
    await assertGlass(panel);
    assert.equal(await evaluate(`getComputedStyle(${selector(panel)}, '::backdrop').backgroundColor`), 'rgba(0, 0, 0, 0.18)');
    assert.equal(await evaluate(`getComputedStyle(${selector('.app-nav')}).visibility`), 'hidden');
    await capture('diario-registrar');
    await recording?.hold(1.8);
    await click('Cerrar panel', panel);
    await dismissed();
    const bottom = await evaluate(`${selector('main')}.scrollHeight`);
    if (recording) await recording.scroll(bottom, 1.4);
    else await scrollTo(bottom);
    assert.equal(await evaluate(`document.querySelector('.diary-tracking:last-child').getBoundingClientRect().bottom < document.querySelector('.diary-register').getBoundingClientRect().top`), true);
    await recording?.hold(0.6);
    if (polish) {
        await tap('.diary-tracking:last-child > button:last-child');
        await has('Agregar suplemento', panel);
        await click('Cerrar panel', panel);
        await dismissed();
    }
    const glassPixels = await measureNav();

    await visit('/settings');
    const appearance = '.settings-appearance';
    await has('Datos Personales');
    assert.equal(await evaluate(`!!${selector(appearance)}`), false);
    const openAppearance = async () => {
        await click('Apariencia');
        await has('Reducir transparencia');
    };
    await openAppearance();
    assert.equal(await evaluate(`${selector(appearance)}.getAttribute('aria-checked')`), 'false');
    await capture('configuracion-apariencia');
    await evaluate(`${selector(appearance)}.click()`);
    assert.equal((await glass('.app-nav')).filter, 'none');
    await send('Page.reload', { ignoreCache: true });
    await wait(`!!(${button('Apariencia')}) && !${selector(appearance)}`, 'Cuenta visible tras recargar');
    await openAppearance();
    assert.equal(await evaluate(`${selector(appearance)}.getAttribute('aria-checked')`), 'true');
    assert.equal((await glass('.app-nav')).filter, 'none');
    await recording?.hold(1.35);
    await visit('/diary');
    await has('Tostada de aguacate');
    const opaquePixels = await measureNav();
    assert(opaquePixels < 1 && glassPixels > opaquePixels + 2,
        `La cápsula debe cambiar sus píxeles con el scroll en modo vidrio. Vidrio: ${glassPixels}; opaco: ${opaquePixels}.`);
    console.log(`Variación de píxeles al desplazar bajo la barra: vidrio ${glassPixels.toFixed(2)}, opaco ${opaquePixels.toFixed(2)}`);
    await scrollTo(compactOffset);
    await see('.diary-calendar[data-compact="true"] .diary-condensed', 'encabezado compacto opaco');
    assert.equal((await glass('.diary-calendar-glass')).filter, 'none');
    await recording?.hold(0.8);
    await tapRegister();
    await see(panel, 'panel Registrar opaco');
    assert.equal((await glass(panel)).filter, 'none');
    if (recording) await capture('diario-opaco');
    await recording?.hold(1.75);
    await click('Cerrar panel', panel);
    await dismissed();

    await visit('/settings');
    await openAppearance();
    await evaluate(`${selector(appearance)}.click()`);
    await assertGlass('.app-nav', 6, 0.24);
    await visit('/diary');
    await see('.diary-register', 'diario disponible tras restaurar vidrio');
    if (polish) {
        await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
        assert.equal(await evaluate(`getComputedStyle(${selector('.app-nav-indicator')}).transitionDuration`), '0s');
        await tapRegister();
        await see(panel, 'Registrar con movimiento reducido');
        assert.equal(await evaluate(`getComputedStyle(${selector(panel)}).animationName`), 'none');
        await click('Cerrar panel', panel);
        await dismissed();
        await send('Emulation.setEmulatedMedia', { features: [] });
    }
    await send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34, left: 0, right: 0 } });
    assert.equal(await evaluate(`getComputedStyle(${selector('.app-nav')}).bottom`), '46px');
    assert.equal(await evaluate(`getComputedStyle(${selector('.diary-calendar')}).top`), '47px');
    await send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 0, left: 0, right: 0 } });
    await click('Registrar');
    await click('Captura manual', panel);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 430, deviceScaleFactor: 1, mobile: true });
    await evaluate(`(${field('Grasas (g)')}).focus()`);
    await wait(`(() => {
        const dialog = document.querySelector('dialog[open]'), target = document.activeElement.getBoundingClientRect();
        return dialog.getBoundingClientRect().bottom <= visualViewport.height + 1 && target.bottom <= visualViewport.height + 1;
    })()`, 'campo enfocado visible con altura reducida');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await click('Cerrar panel', panel);
    await dismissed();

    console.log('Entrenamiento · serie confirmada y temporizador');
    await visit('/workout/' + workoutDay.id);
    await has('Press de banca');
    assert.equal(await evaluate(`(() => {
        const nav = document.querySelector('.app-nav').getBoundingClientRect();
        return [...document.querySelector('.workout-set').querySelectorAll('input, button')]
            .every(control => control.getBoundingClientRect().bottom < nav.top);
    })()`), true);
    await input(selector('input[aria-label="Serie 1 peso"]'), '65');
    await input(selector('input[aria-label="Serie 1 reps"]'), '8');
    await evaluate(`${selector('.workout-set button[aria-label="RIR 2"]')}.click()`);
    await click('Marcar serie 1 completada');
    await see('[role="timer"]', 'temporizador iniciado');
    assert.equal(await evaluate(`${selector('.workout-timer')}.getBoundingClientRect().bottom <= ${selector('.app-nav')}.getBoundingClientRect().top`), true);
    const confirmation = nextEvent('Page.javascriptDialogOpening');
    const saving = click('Guardar y seguir');
    const prompt = await confirmation;
    assert.match(prompt.message, /Solo registraste 1 de 3 series/);
    await send('Page.handleJavaScriptDialog', { accept: true });
    await saving;
    await has('Remo con mancuerna');
    const savedSet = await db.setLog.findFirst({ where: { weight: 65, reps: 8, completed: true, workoutLog: { date: { gte: new Date(date + 'T06:00:00Z') }, exerciseId: 'visual-press' } } });
    assert(savedSet, 'Serie guardada en PostgreSQL');
}

async function waitForServer(ready) {
    for (let attempt = 0; attempt < 30; attempt++) {
        if (await ready()) return;
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('La actualización no apareció en el servidor');
}
