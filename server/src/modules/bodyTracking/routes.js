import { mexicoCityDayBounds } from '../../logic.js';
import { readCheckin, withCheckinLock, writeCheckin } from './checkin.js';
import { sanitizeBodyMetrics, isValidHttpsUrl } from './validation.js';
import { PHOTOS_UNAVAILABLE, parsePhotoRef } from '../../infrastructure/external/photos.js';

export function registerRoutes(app, { prisma, authMiddleware, uploadPhoto, photoLink, CLOUDINARY_CONFIGURED , console }) {
// The stored value never leaves the server: the client gets signed links.
const links = (userId, id, stored) => {
    const value = (stored && String(stored).trim()) || null;
    const photo = photoLink(userId, 'body', id, value);
    // Only private photos get a server thumbnail; public URLs keep their old shape.
    return parsePhotoRef(value) ? { photo, photoThumb: photoLink(userId, 'body', id, value, 'thumb') } : { photo };
};
const presented = log => { const shown = links(log.userId, log.id, log.photoUrl); return { ...log, photoUrl: shown.photo, ...shown }; };
const isUpload = photo => typeof photo === 'string' && (photo.startsWith('data:image') || photo.length > 500);
app.get('/api/body/logs', authMiddleware, async (req, res) => {
    try {
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 90, 1), 500);

        const logs = await prisma.bodyLog.findMany({
            where: {
                userId: req.userId,
                OR: [
                    { weight: { not: null } },
                    { bmi: { not: null } },
                    { bodyFat: { not: null } },
                    { muscleMass: { not: null } },
                    { bmr: { not: null } },
                    { bodyWater: { not: null } },
                    { visceralFat: { not: null } },
                    { boneMass: { not: null } },
                    { protein: { not: null } },
                    { photoUrl: { not: null } }
                ]
            },
            orderBy: { date: 'desc' },
            take: limit
        });

        // Cadena vacía ≠ null en Prisma y se colaba como tile roto en la galería
        // (caso real post-migración); presented() la convierte en null.
        res.json(logs.map(presented));
    } catch (error) {
        console.error('Error fetching body logs:', error);
        res.status(500).json({ error: 'Failed to fetch body logs' });
    }
});

app.get('/api/body/checkin', authMiddleware, async (req, res) => {
    try {
        res.json(await readCheckin(prisma, req.userId, req.query.date));
    } catch (error) {
        console.error('Error fetching daily checkin:', error);
        res.status(500).json({ error: 'Failed to fetch daily check-in' });
    }
});

app.put('/api/body/checkin', authMiddleware, async (req, res) => {
    try {
        const habits = req.body || {};
        res.json(await withCheckinLock(prisma, req.userId, tx => writeCheckin(tx, req.userId, habits.date, habits)));
    } catch (error) {
        console.error('Error updating daily checkin:', error);
        res.status(500).json({ error: 'Failed to update daily check-in' });
    }
});

app.post('/api/body/log', authMiddleware, async (req, res) => {
    try {
        const {
            weight, photo, note, date, bmi, bodyFat, muscleMass, bmr, bodyWater, visceralFat, boneMass, protein,
            creatineTaken, dietCompliant, zeroLiquidCalories
        } = req.body;
        if (date != null && (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date.trim()))) {
            return res.status(400).json({ error: 'Fecha inválida (usa YYYY-MM-DD)' });
        }
        const customDate = date ? new Date(`${date.trim()}T18:00:00.000Z`) : null;
        if (customDate && Number.isNaN(customDate.getTime())) {
            return res.status(400).json({ error: 'Fecha inválida (usa YYYY-MM-DD)' });
        }
        const hasPhoto = !!photo;

        const { clean: cleanMetrics, error: metricsError } = sanitizeBodyMetrics({ weight, bmi, bodyFat, muscleMass, bmr, bodyWater, visceralFat, boneMass, protein });
        if (metricsError) return res.status(400).json({ error: metricsError });
        const hasNonPhotoData = Object.values(cleanMetrics).some(v => v != null);
        const hasHabitData = typeof creatineTaken === 'boolean' || typeof dietCompliant === 'boolean' || typeof zeroLiquidCalories === 'boolean';

        if (!hasNonPhotoData && !hasPhoto && !hasHabitData) {
            return res.status(400).json({ error: 'Se requiere peso, foto o datos de composición corporal' });
        }

        // Upload de la foto si viene en base64.
        let photoUrl = null;
        let photoError = null;
        if (hasPhoto) {
            if (isUpload(photo)) {
                if (CLOUDINARY_CONFIGURED) photoUrl = await uploadPhoto(photo, req.userId);
                else photoError = PHOTOS_UNAVAILABLE.error;
            } else if (isValidHttpsUrl(photo)) {
                photoUrl = photo.trim();
            } else {
                return res.status(400).json({ error: 'URL de foto inválida (debe usar HTTPS)' });
            }
        }
        const photoFailed = hasPhoto && !photoUrl;

        // La foto era el único dato y falló: no crear un registro vacío, avisar
        // para que se reintente.
        if (photoFailed && !hasNonPhotoData && !hasHabitData) {
            if (photoError) return res.status(503).json(PHOTOS_UNAVAILABLE);
            return res.status(502).json({ error: 'No se pudo subir la foto. Intenta de nuevo.' });
        }

        const targetRefDate = customDate || new Date();
        const targetBounds = mexicoCityDayBounds(targetRefDate);
        const dayLogs = await prisma.bodyLog.findMany({
            where: {
                userId: req.userId,
                date: { gte: targetBounds.start, lt: targetBounds.end }
            },
            orderBy: { date: 'desc' }
        });

        const mergedHabits = {
            creatineTaken: typeof creatineTaken === 'boolean' ? creatineTaken : dayLogs.some(b => !!b.creatineTaken),
            dietCompliant: typeof dietCompliant === 'boolean' ? dietCompliant : dayLogs.some(b => !!b.dietCompliant),
            zeroLiquidCalories: typeof zeroLiquidCalories === 'boolean' ? zeroLiquidCalories : dayLogs.some(b => !!b.zeroLiquidCalories)
        };

        const habitOnlyLog = dayLogs.find(b =>
            b.weight == null && !b.photoUrl && b.bmi == null && b.bodyFat == null && b.muscleMass == null
            && b.bmr == null && b.bodyWater == null && b.visceralFat == null && b.boneMass == null && b.protein == null
        );

        let bodyLog;
        if (habitOnlyLog) {
            bodyLog = await prisma.bodyLog.update({
                where: { id: habitOnlyLog.id },
                data: {
                    ...(customDate ? { date: customDate } : {}),
                    photoUrl: photoUrl ?? habitOnlyLog.photoUrl,
                    note: note || habitOnlyLog.note || null,
                    ...cleanMetrics,
                    ...mergedHabits
                }
            });
        } else {
            bodyLog = await prisma.bodyLog.create({
                data: {
                    userId: req.userId,
                    ...(customDate ? { date: customDate } : {}),
                    photoUrl,
                    note: note || null,
                    ...cleanMetrics,
                    ...mergedHabits
                }
            });
        }

        res.status(201).json({
            message: 'Body log saved!',
            bodyLog: presented(bodyLog),
            photoFailed, // true solo si había más datos y solo falló la foto
            ...(photoError ? { photoError } : {})
        });
    } catch (error) {
        console.error('Error saving body log:', error);
        res.status(500).json({ error: 'Failed to save body log' });
    }
});

app.get('/api/body', authMiddleware, async (req, res) => {
    try {
        const { limit = 90, includePhotos = false } = req.query;

        const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 90, 1), 365);
        const logs = await prisma.bodyLog.findMany({
            where: { userId: req.userId },
            select: {
                id: true,
                date: true,
                weight: true,
                photoUrl: includePhotos === 'true',
                note: true
            },
            orderBy: { date: 'desc' },
            take: parsedLimit
        });

        const mappedLogs = logs.map(log => ({
            id: log.id,
            date: log.date,
            weight: log.weight,
            ...links(req.userId, log.id, log.photoUrl),
            note: log.note
        }));

        res.json(mappedLogs);
    } catch (error) {
        console.error('Error fetching body logs:', error);
        res.status(500).json({ error: 'Failed to fetch body logs' });
    }
});

app.get('/api/body/photos', authMiddleware, async (req, res) => {
    try {
        const photos = await prisma.bodyLog.findMany({
            where: {
                userId: req.userId,
                photoUrl: { not: null },
                NOT: { photoUrl: '' }
            },
            select: {
                id: true,
                date: true,
                photoUrl: true,
                weight: true,
                note: true
            },
            orderBy: { date: 'desc' },
            take: 50
        });

        // Defensa extra: trim / hosts vacíos
        const mappedPhotos = photos
            .filter(p => p.photoUrl && (parsePhotoRef(p.photoUrl) || String(p.photoUrl).trim().startsWith('http')))
            .map(p => ({
                id: p.id,
                date: p.date,
                ...links(req.userId, p.id, p.photoUrl),
                weight: p.weight,
                note: p.note
            }));

        res.json(mappedPhotos);
    } catch (error) {
        console.error('Error fetching photos:', error);
        res.status(500).json({ error: 'Failed to fetch photos' });
    }
});

app.post('/api/body', authMiddleware, async (req, res) => {
    try {
        const { weight, photo, note } = req.body;

        if (!weight && !photo) {
            return res.status(400).json({ error: 'Weight or photo required' });
        }

        const { clean: cleanMetrics, error: metricsError } = sanitizeBodyMetrics({ weight });
        if (metricsError) return res.status(400).json({ error: metricsError });

        // Upload photo if it's base64
        let photoUrl = null;
        if (photo) {
            if (isUpload(photo)) {
                if (!CLOUDINARY_CONFIGURED) return res.status(503).json(PHOTOS_UNAVAILABLE);
                photoUrl = await uploadPhoto(photo, req.userId);
                if (!photoUrl) return res.status(502).json({ error: 'No se pudo subir la foto. Intenta de nuevo.' });
            } else if (isValidHttpsUrl(photo)) {
                photoUrl = photo.trim();
            } else {
                return res.status(400).json({ error: 'URL de foto inválida (debe usar HTTPS)' });
            }
        }

        const bodyLog = await prisma.bodyLog.create({
            data: {
                userId: req.userId,
                weight: cleanMetrics.weight,
                photoUrl,
                note: note || null
            }
        });

        res.status(201).json({
            message: 'Body log saved!',
            bodyLog: { id: bodyLog.id, date: bodyLog.date, weight: bodyLog.weight, ...links(req.userId, bodyLog.id, bodyLog.photoUrl) }
        });
    } catch (error) {
        console.error('Error saving body log:', error);
        res.status(500).json({ error: 'Failed to save body log' });
    }
});

app.put('/api/body/logs/:id', authMiddleware, async (req, res) => {
    try {
        const existing = await prisma.bodyLog.findFirst({
            where: { id: req.params.id, userId: req.userId }
        });
        if (!existing) return res.status(404).json({ error: 'Registro no encontrado' });

        const { weight, note, date, bmi, bodyFat, muscleMass, bmr, bodyWater, visceralFat, boneMass, protein } = req.body || {};
        if (date != null && (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date.trim()))) {
            return res.status(400).json({ error: 'Fecha inválida (usa YYYY-MM-DD)' });
        }
        const { clean: cleanMetrics, error: metricsError } = sanitizeBodyMetrics({
            weight, bmi, bodyFat, muscleMass, bmr, bodyWater, visceralFat, boneMass, protein
        });
        if (metricsError) return res.status(400).json({ error: metricsError });

        const updated = await prisma.bodyLog.update({
            where: { id: existing.id },
            data: {
                ...(date ? { date: new Date(`${date.trim()}T18:00:00.000Z`) } : {}),
                ...(note !== undefined ? { note: note ? String(note).trim() : null } : {}),
                ...cleanMetrics
            }
        });

        res.json({ bodyLog: presented(updated) });
    } catch (error) {
        console.error('Error updating body log:', error);
        res.status(500).json({ error: 'Failed to update body log' });
    }
});

app.delete('/api/body/logs/:id', authMiddleware, async (req, res) => {
    try {
        const existing = await prisma.bodyLog.findFirst({
            where: { id: req.params.id, userId: req.userId }
        });
        if (!existing) return res.status(404).json({ error: 'Registro no encontrado' });

        await prisma.bodyLog.delete({ where: { id: existing.id } });
        res.json({ deleted: true, id: existing.id });
    } catch (error) {
        console.error('Error deleting body log:', error);
        res.status(500).json({ error: 'Failed to delete body log' });
    }
});

app.get('/api/body/latest', authMiddleware, async (req, res) => {
    try {
        const latest = await prisma.bodyLog.findFirst({
            where: {
                userId: req.userId,
                weight: { not: null }
            },
            orderBy: { date: 'desc' },
            select: { date: true, weight: true }
        });

        res.json(latest || { weight: null });
    } catch (error) {
        console.error('Error fetching latest weight:', error);
        res.status(500).json({ error: 'Failed to fetch latest weight' });
    }
});

}
