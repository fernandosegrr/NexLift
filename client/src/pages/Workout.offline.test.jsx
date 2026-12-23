// @vitest-environment jsdom
// The real screen, api and offline queue; only the network and session are fake.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../components/ui/Toast';
import Workout from './Workout';
import { replayOfflineQueue } from '../services/api';
import { getQueue, updateQueueItem } from '../services/offlineQueue';

const user = { id: 'A' };
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user }) }));

const exercise = (id, name) => ({ id, name, muscleGroup: 'Pecho', targetSets: 2, targetReps: '8-12' });
const routines = [{ id: 'r1', phase: null, days: [{ id: 'day1', dayName: 'Empuje',
    exercises: [exercise('ex1', 'Press Banca'), exercise('ex2', 'Press Inclinado')] }] }];
const json = body => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
    localStorage.clear(); sessionStorage.clear();
    localStorage.setItem('nexlift_token', `x.${btoa(JSON.stringify({ userId: 'A' }))}.x`);
    localStorage.setItem('nexlift_user', JSON.stringify(user));
    window.confirm = () => true;
    vi.stubGlobal('fetch', vi.fn(async url => {
        const path = String(url);
        if (path.endsWith('/workouts/sync')) throw new TypeError('offline');
        if (path.endsWith('/routines')) return json(routines);
        if (path.includes('/history')) return json([]);
        if (path.endsWith('/goals')) return json([]);
        return json({});
    }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const open = () => render(
    <MemoryRouter initialEntries={['/workout/day1']}>
        <ToastProvider><Routes><Route path="/workout/:dayId" element={<Workout />} /></Routes></ToastProvider>
    </MemoryRouter>);
const input = name => screen.getByRole('spinbutton', { name });
const type = (name, value) => fireEvent.change(input(name), { target: { value } });
const values = () => screen.getAllByRole('spinbutton').map(element => element.value);
const tab = number => screen.getByRole('tab', { name: new RegExp(`^Ejercicio ${number}:`) });
const title = name => screen.findByRole('heading', { name }, { timeout: 4000 });

async function saveSets(rows) {
    for (const [index, [weight, reps]] of rows.entries()) {
        type(`Serie ${index + 1} peso`, weight);
        type(`Serie ${index + 1} reps`, reps);
        fireEvent.click(screen.getAllByRole('button', { name: 'RIR 2' })[index]);
    }
    fireEvent.click(screen.getByRole('button', { name: /Guardar y seguir/ }));
    await title('Press Inclinado');
}

// The signal comes back: a tiny server that stores what it receives.
function reconnect() {
    const stored = [], sent = [];
    fetch.mockImplementation(async (url, options) => {
        const path = String(url);
        if (path.endsWith('/workouts/sync')) {
            const body = JSON.parse(options.body);
            sent.push(body);
            const update = body.kind === 'update';
            const log = { id: update ? body.logId : body.operationId, date: body.performedAt, sets: body.sets,
                exerciseId: body.exerciseId ?? 'ex1' };
            stored.splice(0, stored.length, log);
            return new Response(JSON.stringify({ operationId: body.operationId, status: 'applied', workoutLog: log }),
                { status: update ? 200 : 201, headers: { 'Content-Type': 'application/json' } });
        }
        if (path.endsWith('/routines')) return json(routines);
        if (path.includes('/exercise/ex1/history')) return json(stored);
        if (path.includes('/history') || path.endsWith('/goals')) return json([]);
        return json({});
    });
    return sent;
}
async function deliverPending() {
    for (const item of getQueue()) updateQueueItem(item.id, { nextRetryAt: null });
    await replayOfflineQueue();
}

describe('entrenamiento guardado sin señal', () => {
    it('al volver al ejercicio muestra las series guardadas, no un formulario vacío', async () => {
        open();
        await title('Press Banca');
        await saveSets([['80', '7']]);
        fireEvent.click(tab(1));
        await title('Press Banca');
        expect(values()).toEqual(['80', '7', '', '']);
    });

    it('después de reabrir la pantalla sigue completado y con sus series', async () => {
        open();
        await title('Press Banca');
        await saveSets([['80', '7'], ['80', '6']]);
        cleanup();
        open();
        await title('Press Banca');
        await waitFor(() => expect(values()).toEqual(['80', '7', '80', '6']));
        expect(tab(1).getAttribute('aria-label')).toContain('completado');
        fireEvent.click(tab(2));
        await title('Press Inclinado');
        expect(tab(1).getAttribute('aria-label')).toContain('completado');
    });

    it('entregado con la pantalla abierta, no se vacía al volver', async () => {
        open();
        await title('Press Banca');
        await saveSets([['80', '7']]);
        reconnect();
        await deliverPending();
        await waitFor(() => expect(getQueue()).toEqual([]));
        fireEvent.click(tab(1));
        await title('Press Banca');
        await waitFor(() => expect(values()).toEqual(['80', '7', '', '']));
    });

    it('si se entrega mientras falta una serie, guardarla edita esa sesión y no crea otra', async () => {
        open();
        await title('Press Banca');
        await saveSets([['80', '7']]);
        cleanup();
        open();
        await title('Press Banca');
        await waitFor(() => expect(values()).toEqual(['80', '7', '', '']));
        const sent = reconnect();
        await deliverPending();
        await waitFor(() => expect(getQueue()).toEqual([]));
        await waitFor(() => expect(screen.queryByText('Guardado local — pendiente')).toBeNull());
        type('Serie 2 peso', '80');
        type('Serie 2 reps', '6');
        fireEvent.click(screen.getAllByRole('button', { name: 'RIR 2' })[1]);
        fireEvent.click(screen.getByRole('button', { name: /Guardar y seguir/ }));
        await waitFor(() => expect(sent).toHaveLength(2));
        expect(sent[1]).toMatchObject({ kind: 'update', logId: sent[0].operationId, baseSets: [{ weight: 80, reps: 7 }] });
    });
});
