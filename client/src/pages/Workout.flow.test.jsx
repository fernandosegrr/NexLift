// @vitest-environment jsdom
// Characterizes the workout screen: log a set, RIR, save and partial sessions.
// The real screen, api and queue run; only the network and session are fake.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../components/ui/Toast';
import Workout from './Workout';

const user = { id: 'A' };
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user }) }));

const DAY = 24 * 60 * 60 * 1000;
const exercise = (id, name) => ({ id, name, muscleGroup: 'Pecho', targetSets: 2, targetReps: '8-12', restSeconds: 90 });
const routines = [{ id: 'r1', phase: null, days: [{ id: 'day1', dayName: 'Empuje',
    exercises: [exercise('ex1', 'Press Banca'), exercise('ex2', 'Press Inclinado')] }] }];
const set = (weight, reps, rpe = 8, extra = {}) => ({ weight, reps, rpe, completed: true, ...extra });
const log = (id, daysAgo, sets) => ({ id, exerciseId: 'ex1', date: new Date(Date.now() - daysAgo * DAY).toISOString(),
    sets: sets.map((entry, index) => ({ id: `${id}-${index}`, setNumber: index + 1, ...entry })) });
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

// A server that answers reads from `histories` and records every write.
let histories, sent, confirms;
function serve(url, options = {}) {
    const path = String(url), method = options.method || 'GET';
    const body = options.body ? JSON.parse(options.body) : null;
    if (method !== 'GET') sent.push({ method, path, body });
    if (path.endsWith('/routines')) return json(routines);
    const history = path.match(/\/workouts\/exercise\/(\w+)\/history$/);
    if (history) return json(histories[history[1]] ?? []);
    if (path.endsWith('/goals')) return json([]);
    if (path.endsWith('/load-configs')) return json({ configs: {}, byName: {} });
    if (path.endsWith('/load-config')) return json(body);
    if (path.endsWith('/workouts/sync')) {
        const update = body.kind === 'update';
        return json({ operationId: body.operationId, status: 'applied', workoutLog: {
            id: update ? body.logId : body.operationId, exerciseId: body.exerciseId, date: body.performedAt, sets: body.sets } }, update ? 200 : 201);
    }
    return json({});
}
const writes = suffix => sent.filter(request => request.path.endsWith(suffix)).map(request => request.body);

beforeEach(() => {
    localStorage.clear(); sessionStorage.clear();
    localStorage.setItem('nexlift_token', `x.${btoa(JSON.stringify({ userId: 'A' }))}.x`);
    localStorage.setItem('nexlift_user', JSON.stringify(user));
    histories = {}; sent = []; confirms = [];
    window.confirm = vi.fn(() => confirms.length ? confirms.shift() : true);
    vi.stubGlobal('fetch', vi.fn(async (url, options) => serve(url, options)));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const open = () => render(
    <MemoryRouter initialEntries={['/workout/day1']}>
        <ToastProvider>
            <Routes>
                <Route path="/workout/:dayId" element={<Workout />} />
                <Route path="/session/:logId/edit" element={<h1>Editor de sesión</h1>} />
                <Route path="/" element={<h1>Inicio</h1>} />
            </Routes>
        </ToastProvider>
    </MemoryRouter>);
const title = name => screen.findByRole('heading', { name }, { timeout: 4000 });
const button = name => screen.getByRole('button', { name });
const press = name => fireEvent.click(button(name));
const input = name => screen.getByRole('spinbutton', { name });
const type = (name, value) => fireEvent.change(input(name), { target: { value } });
// Only the set rows; the warm-up calculator has its own number input.
const values = () => screen.getAllByRole('spinbutton', { name: /^Serie / }).map(element => element.value);
const tab = number => screen.getByRole('tab', { name: new RegExp(`^Ejercicio ${number}:`) });
const rir = (row, value) => fireEvent.click(screen.getAllByRole('button', { name: `RIR ${value}` })[row]);
const fill = (number, weight, reps, effort) => {
    type(`Serie ${number} peso`, weight);
    type(`Serie ${number} reps`, reps);
    if (effort != null) rir(number - 1, effort);
};
const save = () => press(/Guardar y (seguir|finalizar)/);
async function start(historiesByExercise = {}) {
    histories = historiesByExercise;
    open();
    await title('Press Banca');
}

describe('registrar una serie', () => {
    it('sin RIR lo pregunta, guarda la respuesta y arranca el descanso', async () => {
        await start();
        fill(1, '80', '8');
        press('Marcar serie 1 completada');
        expect(screen.getByRole('dialog').textContent).toContain('¿Cuántas te quedaban en la recámara?');
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /2 en recámara/ }));
        expect(button('Serie 1 completada').getAttribute('aria-pressed')).toBe('true');
        expect(screen.getAllByRole('button', { name: 'RIR 2' })[0].getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByRole('timer').textContent).toBe('1:30');
        expect(screen.getByRole('heading', { name: /Series/ }).textContent).toBe('Series 1 de 2');
        await waitFor(() => expect(writes('/rest-reminder')).toEqual([{ exerciseId: 'ex1', nextExerciseName: null }]));
    });

    it('la última serie del ejercicio avisa del siguiente', async () => {
        await start();
        fill(1, '80', '8', 2);
        press('Marcar serie 1 completada');
        fill(2, '80', '7', 1);
        press('Marcar serie 2 completada');
        await waitFor(() => expect(writes('/rest-reminder').at(-1)).toEqual({ exerciseId: 'ex1', nextExerciseName: 'Press Inclinado' }));
    });

    it('no marca sin peso y reps, y desmarcar no pregunta nada', async () => {
        await start();
        press('Marcar serie 1 completada');
        expect(screen.getByText('Pon peso y reps antes de marcar la serie')).toBeTruthy();
        fill(1, '80', '8', 2);
        press('Marcar serie 1 completada');
        press('Serie 1 completada');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(button('Marcar serie 1 completada').getAttribute('aria-pressed')).toBe('false');
    });

    it('cancelar la pregunta deja la serie sin marcar', async () => {
        await start();
        fill(1, '80', '8');
        press('Marcar serie 1 completada');
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(button('Marcar serie 1 completada')).toBeTruthy();
        expect(writes('/rest-reminder')).toEqual([]);
    });
});

describe('guardar', () => {
    it('convierte el RIR, envía las series una vez y pasa al siguiente ejercicio', async () => {
        await start();
        fill(1, '80', '8', 2);
        fill(2, '80', '7', 0);
        save();
        await title('Press Inclinado');
        expect(writes('/workouts/sync')).toHaveLength(1);
        expect(writes('/workouts/sync')[0]).toMatchObject({ kind: 'create', exerciseId: 'ex1', sets: [
            { weight: 80, reps: 8, rpe: 8, completed: false }, { weight: 80, reps: 7, rpe: 10, completed: false }] });
        expect(tab(1).getAttribute('aria-label')).toContain('completado');
        expect(screen.getByText('¡Guardado!')).toBeTruthy();
    });

    it('sin RIR en alguna serie no envía nada', async () => {
        await start();
        fill(1, '80', '8', 2);
        fill(2, '80', '7');
        save();
        expect(screen.getByText('Marca el RIR (0–3) en cada serie con peso y reps')).toBeTruthy();
        expect(writes('/workouts/sync')).toEqual([]);
    });

    it('con menos series de la meta pide confirmación y respeta el no', async () => {
        await start();
        fill(1, '80', '8', 2);
        confirms = [false];
        save();
        expect(window.confirm).toHaveBeenCalledWith('Solo registraste 1 de 2 series. ¿Guardar igual?');
        expect(writes('/workouts/sync')).toEqual([]);
        save();
        await title('Press Inclinado');
        expect(writes('/workouts/sync')[0].sets).toHaveLength(1);
    });

    it('unilateral exige los dos lados y envía ambos', async () => {
        await start();
        press('Bilateral');
        type('Serie 1 peso izquierdo', '20');
        type('Serie 1 reps izquierdas', '10');
        rir(0, 2);
        save();
        expect(screen.getByText('En unilateral, completa izq y der en cada serie con datos')).toBeTruthy();
        type('Serie 1 peso derecho', '18');
        type('Serie 1 reps derechas', '9');
        save();
        await title('Press Inclinado');
        expect(writes('/workouts/sync')[0].sets[0]).toMatchObject({ weight: 20, reps: 10, weightRight: 18, repsRight: 9 });
    });
});

describe('sesión parcial y completa', () => {
    it('muestra la serie ya registrada hoy y al guardar edita esa sesión', async () => {
        await start({ ex1: [log('today', 0, [set(80, 8)])] });
        await waitFor(() => expect(values()).toEqual(['80', '8', '', '']));
        expect(writes('/rest-reminder')).toEqual([]);
        fill(2, '80', '7', 1);
        save();
        await title('Press Inclinado');
        expect(writes('/workouts/sync')[0]).toMatchObject({ kind: 'update', logId: 'today',
            baseSets: [{ weight: 80, reps: 8 }], sets: [{ weight: 80, reps: 8 }, { weight: 80, reps: 7, rpe: 9 }] });
    });

    it('completa: queda bloqueada, se puede editar y seguir al siguiente', async () => {
        await start({ ex1: [log('today', 0, [set(80, 8), set(80, 7)])] });
        await waitFor(() => expect(values()).toEqual(['80', '8', '80', '7']));
        expect(screen.getByText('Completado')).toBeTruthy();
        expect(input('Serie 1 peso').readOnly).toBe(true);
        expect(button('Serie 1 completada').disabled).toBe(true);
        expect(screen.queryByRole('button', { name: 'Saltar este ejercicio' })).toBeNull();
        press(/Siguiente ejercicio/);
        await title('Press Inclinado');
        fireEvent.click(tab(1));
        await title('Press Banca');
        press('Editar sesión guardada');
        await title('Editor de sesión');
    });
});

describe('ayudas durante el ejercicio', () => {
    const past = () => ({ ex1: [log('past', 4, [set(80, 12), set(80, 12)])] });
    // The prescription renders one pass after the exercise title.
    const suggested = async () => (await screen.findByText(/^Sugerido: /)).textContent.match(/Sugerido: ([\d.]+) kg × (\d+)/).slice(1);

    it('aplica la prescripción a las series vacías y lo anota', async () => {
        await start(past());
        const [weight, reps] = await suggested();
        press('Aplicar');
        expect(values()).toEqual([weight, reps, weight, reps]);
        await waitFor(() => expect(writes('/suggestions/log')).toEqual([
            { exerciseId: 'ex1', suggestedWeight: Number(weight), suggestedReps: Number(reps), phase: null }]));
        expect(screen.getByText('Última sesión')).toBeTruthy();
        expect(screen.getByText('Mejor marca histórica')).toBeTruthy();
        expect(screen.getByText('Calculadora de calentamiento')).toBeTruthy();
    });

    it('tras completar con RIR propone la serie siguiente', async () => {
        await start(past());
        fill(1, '80', '8', 0);
        press('Marcar serie 1 completada');
        expect(screen.getByText('Siguiente (Serie 2)')).toBeTruthy();
        press('Aplicar S2');
        expect(values()[2]).not.toBe('');
        expect(values()[3]).not.toBe('');
    });

    it('copia el peso, añade y quita series', async () => {
        await start();
        type('Serie 1 peso', '80');
        press(/Copiar 80kg a todo/);
        expect(values()).toEqual(['80', '', '80', '']);
        press('+ Añadir serie');
        expect(values()).toHaveLength(6);
        press('Quitar última');
        expect(values()).toHaveLength(4);
    });

    it('abre el historial del ejercicio', async () => {
        await start(past());
        press('Historial del ejercicio');
        expect(await screen.findByRole('heading', { name: 'Historial' })).toBeTruthy();
        expect(screen.getByText('Último')).toBeTruthy();
    });

    it('guarda el salto de peso del ejercicio', async () => {
        await start();
        press('Configurar salto de peso');
        fireEvent.click(screen.getByRole('button', { name: /^±2 kg/ }));
        press('Guardar salto');
        await waitFor(() => expect(writes('/load-config')).toHaveLength(1));
        expect(writes('/load-config')[0]).toMatchObject({ increment: 2 });
        await waitFor(() => expect(button('Configurar salto de peso').textContent).toBe('±2 kg'));
    });
});

describe('cierre del día', () => {
    it('saltar un ejercicio y guardar el último muestra el resumen', async () => {
        await start();
        press('Saltar este ejercicio');
        await title('Press Inclinado');
        fill(1, '50', '10', 2);
        fill(2, '50', '10', 2);
        save();
        await title('¡Entrenamiento listo!');
        const summary = document.body.textContent;
        expect(summary).toContain('Saltado');
        expect(summary).toContain('Hecho');
        expect(summary).toContain('1000kg×reps');
        press('Volver al inicio');
        await title('Inicio');
    });

    it('lo escrito sin guardar sobrevive a cerrar la pantalla', async () => {
        await start();
        type('Serie 1 peso', '77.5');
        type('Serie 1 reps', '9');
        cleanup();
        await start();
        expect(values()).toEqual(['77.5', '9', '', '']);
    });
});
