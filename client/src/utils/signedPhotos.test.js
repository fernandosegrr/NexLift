import { beforeEach, describe, expect, it, vi } from 'vitest';

let refreshExpiredPhoto, withFreshLinks;
beforeEach(async () => { vi.resetModules(); ({ refreshExpiredPhoto, withFreshLinks } = await import('./signedPhotos.js')); });

describe('enlaces al exportar el informe', () => {
    const shown = [{ id: '1', date: 'a', photo: '/api/photos/body/1?viejo' }, { id: '2', date: 'b', photo: 'https://x/2.jpg' }];
    it('usa los enlaces recién pedidos y conserva el resto', async () => {
        const fresh = await withFreshLinks(shown, async () => [{ id: '1', photo: '/api/photos/body/1?nuevo' }, { id: '2', photo: null }]);
        expect(fresh.map(p => [p.date, p.photo])).toEqual([['a', '/api/photos/body/1?nuevo'], ['b', 'https://x/2.jpg']]);
    });
    it('sin conexión deja los que ya tenía', async () => {
        expect(await withFreshLinks(shown, async () => { throw new Error('offline'); })).toEqual(shown);
    });
});

describe('enlaces de fotos privadas que caducan', () => {
    it('pide enlaces nuevos cuando falla uno firmado, como mucho una vez por minuto', () => {
        const refresh = vi.fn(async () => {});
        expect(refreshExpiredPhoto('/api/photos/body/1?t=x', refresh, 100000)).toBe(true);
        expect(refreshExpiredPhoto('/api/photos/body/2?t=x', refresh, 130000)).toBe(false);
        expect(refreshExpiredPhoto('/api/photos/body/2?t=x', refresh, 170000)).toBe(true);
        expect(refresh).toHaveBeenCalledTimes(2);
    });
    it('no reintenta con direcciones públicas y aguanta que falle la petición', async () => {
        const refresh = vi.fn(async () => { throw new Error('offline'); });
        expect(refreshExpiredPhoto('https://res.cloudinary.com/demo/image/upload/a.jpg', refresh, 100000)).toBe(false);
        expect(refreshExpiredPhoto(null, refresh, 100000)).toBe(false);
        expect(refreshExpiredPhoto('/api/photos/avatar/u?t=x', refresh, 100000)).toBe(true);
        await Promise.resolve();
    });
});
