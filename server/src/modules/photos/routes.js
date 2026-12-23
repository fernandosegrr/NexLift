import { PHOTOS_UNAVAILABLE } from '../../infrastructure/external/photos.js';

export function registerRoutes(app, { readPhoto, rateLimit, console }) {
    // No session header, because an <img> cannot send one: the short-lived
    // signature is the credential and it is only issued to the owner.
    app.get('/api/photos/:kind/:id', rateLimit({ max: 900, keyFn: req => `photos:${req.ip}` }), async (req, res) => {
        try {
            const photo = await readPhoto({ kind: req.params.kind, id: req.params.id, size: String(req.query.s),
                expires: Number(req.query.e), signature: String(req.query.t) });
            if (!photo) return res.status(404).json({ error: 'Foto no disponible' });
            if (photo.unavailable) return res.status(503).json(PHOTOS_UNAVAILABLE);
            res.set('Content-Type', photo.type);
            res.set('Cache-Control', 'private, max-age=3600');
            res.json(photo.bytes); // both transports send a Buffer as raw bytes
        } catch (error) {
            console.error('Error delivering photo:', error.message);
            res.status(502).json({ error: 'No se pudo obtener la foto' });
        }
    });
}
