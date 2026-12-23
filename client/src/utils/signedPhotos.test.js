import { beforeEach, describe, expect, it, vi } from 'vitest';

let refreshExpiredPhoto;
beforeEach(async () => { vi.resetModules(); ({ refreshExpiredPhoto } = await import('./signedPhotos.js')); });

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
