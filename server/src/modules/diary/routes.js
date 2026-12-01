import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { shiftTrainingCivilDate } from '../../generated/training.cjs';
import { readCheckin, withCheckinLock, writeCheckin } from '../bodyTracking/checkin.js';
import { DiaryError, diaryDate, diaryDay, diaryEntry, diaryPreferences, grams, sections } from './validation.js';
import { analyzeDiaryPhoto } from './photoAnalysis.js';
import { diaryNutrition, mealDraft, mealSnapshots } from './meal.js';
import { diaryActivity, diaryTrends, mondayOf, updateDuration } from './activity.js';
import { lookupProduct } from './products.js';
import { snapshotTemplate, templateDetails } from './templates.js';

const emptyDay = { waterMl: 0, steps: null, notes: '', supplements: [], closed: false };
const defaultPreferences = { cupMl: 250, sections, kcal: null, protein: null, carbs: null, fat: null };
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const entries = { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] };

const getDay = (db, userId, date) => db.diaryDay.findUnique({
    where: { userId_date: { userId, date } }, include: { entries },
});

async function readDiary(db, userId, date) {
    const monday = mondayOf(date);
    const [day, preferences, checkin, week] = await Promise.all([
        getDay(db, userId, date),
        db.diaryPreferences.findUnique({ where: { userId } }),
        readCheckin(db, userId, date),
        db.diaryDay.findMany({
            where: { userId, date: { gte: monday, lte: shiftTrainingCivilDate(monday, 6) } },
            select: { date: true, closed: true, _count: { select: { entries: true } } },
        }),
    ]);
    const { waterMl, steps, notes, supplements, closed } = day ?? emptyDay;
    const { cupMl, kcal, protein, carbs, fat, sections: visible } = preferences ?? defaultPreferences;
    const confirmed = day?.entries ?? [];
    const energyProfile = preferences?.energyProfile ?? null;
    return {
        date, day: { waterMl, steps, notes, supplements, closed, entries: confirmed, nutrition: diaryNutrition(confirmed), creatineTaken: checkin.creatineTaken },
        preferences: { cupMl, kcal, protein, carbs, fat, sections: visible, energyProfile },
        activity: await diaryActivity(db, userId, date, energyProfile),
        week: week.map(row => ({ date: row.date, closed: row.closed, entries: row._count.entries })),
    };
}

function editable(day) {
    if (day?.closed) throw new DiaryError('Reabre el día para registrar cambios.', 409);
}

function entryId(req) {
    const value = req.params.entryId;
    if (!/^(?:d_[a-f0-9]{64}|nx4_[a-f0-9]{64})$/.test(value)) throw new DiaryError('Entrada inválida.');
    return value;
}

function entryRequest(body) {
    const { requestId, ...input } = body ?? {};
    if (typeof requestId !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(requestId)) {
        throw new DiaryError('Identificador de registro inválido.');
    }
    return { requestId: requestId.toLowerCase(), input };
}

async function saveEntries(db, userId, date, day, { requestId, hashInput, count, snapshots }) {
    const ids = Array.from({ length: count }, (_, index) =>
        'd_' + digest(index === 0 ? [userId, requestId] : [userId, requestId, index]));
    const [id] = ids;
    const hash = digest([date, hashInput]);
    const previous = await db.diaryEntryReceipt.findUnique({ where: { id } });
    if (previous) {
        if (previous.hash !== hash) throw new DiaryError('Este registro ya se confirmó con otros datos. Cierra el panel y revisa el día.', 409);
        return;
    }
    if (await db.diaryEntry.findFirst({ where: { id: { in: ids }, day: { userId } } })) return; // Restored before the browser retried.
    editable(day);
    if ((day?.entries.length ?? 0) + count > 200) throw new DiaryError('El día admite hasta 200 alimentos.');
    const data = snapshots();
    const current = day ?? await db.diaryDay.create({ data: { userId, date, supplements: [] } });
    await db.diaryEntry.createMany({ data: data.map((row, index) => ({ ...row, id: ids[index], dayId: current.id })) });
    await db.diaryEntryReceipt.create({ data: { id, userId, hash } });
}

export function registerRoutes(app, { prisma, authMiddleware, diaryPhotoProvider, diaryProductProvider, console }) {
    const handle = action => async (req, res) => {
        try {
            res.json(await action(req, req.userId, diaryDate(req.params.date)));
        } catch (error) {
            if (error instanceof DiaryError) return res.status(error.status).json({ error: error.message });
            console.error('Error consultando o guardando el diario:', error);
            res.status(500).json({ error: 'No se pudo completar la operación del diario.' });
        }
    };
    const write = action => handle((req, userId, date) => withCheckinLock(prisma, userId, async tx => {
        await action(tx, req, userId, date, await getDay(tx, userId, date));
        return readDiary(tx, userId, date);
    }));

    app.get('/api/diary/:date', authMiddleware, handle((_req, userId, date) =>
        prisma.$transaction(db => readDiary(db, userId, date), { isolationLevel: 'RepeatableRead' })));

    app.get('/api/diary/:date/trends', authMiddleware, handle((_req, userId, date) =>
        prisma.$transaction(db => diaryTrends(db, userId, date), { isolationLevel: 'RepeatableRead' })));

    app.put('/api/diary/:date/activity/:type/:id', authMiddleware, write((db, req, userId, date) =>
        updateDuration(db, userId, date, req.params.type, req.params.id, req.body)));

    app.put('/api/diary/:date/preferences', authMiddleware, write(async (db, req, userId) => {
        const data = diaryPreferences(req.body);
        if (data.energyProfile === null) data.energyProfile = Prisma.DbNull;
        await db.diaryPreferences.upsert({ where: { userId }, create: { ...data, userId }, update: data });
    }));

    app.put('/api/diary/:date/day', authMiddleware, write(async (db, req, userId, date, day) => {
        const data = diaryDay(req.body);
        if (!(Object.keys(data).length === 1 && 'closed' in data)) editable(day);
        await db.diaryDay.upsert({
            where: { userId_date: { userId, date } },
            create: { ...emptyDay, ...data, userId, date },
            update: data,
        });
    }));

    app.put('/api/diary/:date/creatine', authMiddleware, write(async (db, req, userId, date, day) => {
        editable(day);
        const { creatineTaken } = req.body ?? {};
        if (typeof creatineTaken !== 'boolean') throw new DiaryError('Confirma el estado de la creatina.');
        await writeCheckin(db, userId, date, { creatineTaken });
    }));

    app.post('/api/diary/:date/photo-analysis', authMiddleware, handle(req => analyzeDiaryPhoto(diaryPhotoProvider, req.body)));

    app.post('/api/diary/:date/barcode', authMiddleware, handle(req => lookupProduct(diaryProductProvider, req.body?.barcode)));

    app.get('/api/diary/:date/templates', authMiddleware, handle((_req, userId) =>
        prisma.diaryMealTemplate.findMany({ where: { userId }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: 100 })));

    app.post('/api/diary/:date/templates', authMiddleware, handle((req, userId) => withCheckinLock(prisma, userId, async tx => {
        const { requestId, input } = entryRequest(req.body);
        const id = 'dt_' + digest([userId, requestId]);
        const existing = await tx.diaryMealTemplate.findUnique({ where: { id } });
        const fields = templateDetails(input);
        if (existing) {
            if (existing.name !== fields.name || existing.kind !== fields.kind || existing.servings !== fields.servings) {
                throw new DiaryError('Ya se guardó una versión con este identificador. Abre un nuevo registro.', 409);
            }
            return existing;
        }
        if (await tx.diaryMealTemplate.count({ where: { userId } }) >= 100) throw new DiaryError('Puedes guardar hasta 100 recetas o comidas.');
        return tx.diaryMealTemplate.create({ data: { id, userId, ...snapshotTemplate(input) } });
    })));

    app.delete('/api/diary/:date/templates/:id', authMiddleware, handle(async (req, userId) =>
        prisma.diaryMealTemplate.deleteMany({ where: { id: req.params.id, userId } })));

    app.post('/api/diary/:date/meal', authMiddleware, write(async (db, req, userId, date, day) => {
        const { requestId, input } = entryRequest(req.body);
        const draft = mealDraft(input);
        await saveEntries(db, userId, date, day, { requestId, hashInput: draft, count: draft.items.length, snapshots: () => mealSnapshots(draft) });
    }));

    app.post('/api/diary/:date/entries', authMiddleware, write(async (db, req, userId, date, day) => {
        const { requestId, input } = entryRequest(req.body);
        const data = diaryEntry(input);
        await saveEntries(db, userId, date, day, { requestId, hashInput: data, count: 1,
            snapshots: () => [{ ...data, source: data.source ?? (data.foodKey ? 'catalog' : 'manual') }] });
    }));

    app.put('/api/diary/:date/entries/:entryId/portion', authMiddleware, write(async (db, req, _userId, _date, day) => {
        editable(day);
        const id = entryId(req);
        const current = day?.entries.find(row => row.id === id);
        if (!current) throw new DiaryError('Alimento no encontrado.', 404);
        await db.diaryEntry.update({ where: { id: current.id }, data: { grams: grams(req.body?.grams) } });
    }));

    app.delete('/api/diary/:date/entries/:entryId', authMiddleware, write(async (db, req, _userId, _date, day) => {
        const id = entryId(req);
        if (!day?.entries.some(row => row.id === id)) return;
        editable(day);
        await db.diaryEntry.delete({ where: { id } });
    }));
}
