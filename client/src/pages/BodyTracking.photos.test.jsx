// @vitest-environment jsdom
// The real gallery with an expired private link; only the network and session are fake.
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../components/ui/Toast';
import BodyTracking from './BodyTracking';

const user = { id: 'A' }, token = `x.${btoa(JSON.stringify({ userId: 'A' }))}.x`;
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user, token }) }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('al caducar un enlace pide otro y la miniatura vuelve a verse', async () => {
    localStorage.setItem('nexlift_token', token);
    localStorage.setItem('nexlift_user', JSON.stringify(user));
    let version = 0;
    vi.stubGlobal('fetch', vi.fn(async url => {
        const path = String(url);
        const body = !path.includes('/body/photos') ? [] : (++version, [{ id: 'p1', date: '2026-12-01T18:00:00.000Z',
            photo: `/api/photos/body/p1?s=full&v=${version}`, photoThumb: `/api/photos/body/p1?s=thumb&v=${version}` }]);
        return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
    }));
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter><ToastProvider><BodyTracking /></ToastProvider></MemoryRouter></QueryClientProvider>);
    const thumbnail = () => screen.getByRole('img', { name: /^Progreso/ });
    await waitFor(() => expect(thumbnail().getAttribute('src')).toContain('s=thumb&v=1'));
    fireEvent.error(thumbnail()); // the thumbnail link expired
    fireEvent.error(thumbnail()); // and so did the full-size fallback
    await waitFor(() => expect(thumbnail().getAttribute('src')).toContain('s=thumb&v=2'));
    expect(thumbnail().style.display).not.toBe('none');
    expect(screen.getByText('No se pudo cargar').parentElement.hidden).toBe(true);
});
