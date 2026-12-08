import { createHash, randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { shiftTrainingCivilDate } from '../../generated/training.cjs';
import { readCheckin, withCheckinLock, writeCheckin } from '../bodyTracking/checkin.js';
import { DiaryError, diaryDate, diaryDay, diaryEntry, diaryPreferences, energySurvey, grams, meals, nutrients, sections, strengthBurnInput, walkActivity } from './validation.js';
import { analyzeDiaryPhoto } from './photoAnalysis.js';
import { diaryNutrition, loadCatalogMap, mealDraft, mealSnapshots } from './meal.js';
import {
    createWalkSession,
    deleteWalkSession,
    diaryActivity,
    diaryTrends,
    estimateEnergyWithAi,
    mondayOf,
    readUserProfileContext,
    researchStrengthWorkout,
    saveStrengthBurn,
    updateDuration,
} from './activity.js';
import { lookupProduct } from './products.js';
import { snapshotTemplate, templateDetails } from './templates.js';
import { getCatalogFoodByKey, resolveScannerMatches, searchFoodCatalog } from './catalog/search.js';

const emptyDay = { waterMl: 0, steps: null, notes: '', supplements: [], closed: false };
const defaultPreferences = { cupMl: 250, sections, kcal: null, protein: null, carbs: null, fat: null };
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const entries = { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] };

const getDay = (db, userId, date) => db.diaryDay.findUnique({
    where: { userId_date: { userId, date } }, include: { entries },
});

async function readDiary(db, userId, date, capabilities = {}) {
    const monday = mondayOf(date);
    const prevDate = shiftTrainingCivilDate(date, -1);
    const recentSince = shiftTrainingCivilDate(date, -30);
    const [day, prevDay, preferences, checkin, week, recentRows] = await Promise.all([
        getDay(db, userId, date),
        db.diaryDay.findUnique({
            where: { userId_date: { userId, date: prevDate } },
            select: { entries: { select: { meal: true } } },
        }),
        db.diaryPreferences.findUnique({ where: { userId } }),
        readCheckin(db, userId, date),
        db.diaryDay.findMany({
            where: { userId, date: { gte: monday, lte: shiftTrainingCivilDate(monday, 6) } },
            select: { date: true, closed: true, _count: { select: { entries: true } } },
        }),
        db.diaryEntry?.findMany?.({
            where: { day: { userId, date: { gte: recentSince } } },
            orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
            take: 60,
            select: {
                name: true, grams: true, baseGrams: true, foodKey: true, source: true, barcode: true,
                basisUnit: true, portionLabel: true, portionQuantity: true, preparation: true,
                sourceVersion: true, externalId: true, missingNutrients: true,
                kcal: true, protein: true, carbs: true, fat: true,
            },
        }) ?? [],
    ]);
    const recentFoods = [];
    const seenRecent = new Set();
    for (const row of recentRows) {
        const key = row.foodKey || `${row.source || 'manual'}:${row.name.trim().toLowerCase()}`;
        if (seenRecent.has(key)) continue;
        seenRecent.add(key);
        recentFoods.push(row);
        if (recentFoods.length >= 12) break;
    }
    const previousMeals = Object.fromEntries(meals.map(m => [m, 0]));
    for (const entry of prevDay?.entries ?? []) {
        if (entry.meal in previousMeals) previousMeals[entry.meal] += 1;
    }
    const { waterMl, steps, notes, supplements, closed } = day ?? emptyDay;
    const { cupMl, kcal, protein, carbs, fat, sections: visible } = preferences ?? defaultPreferences;
    const confirmed = day?.entries ?? [];
    const nutrition = diaryNutrition(confirmed);
    const energyProfile = preferences?.energyProfile ?? null;
    const [activity, profileContext] = await Promise.all([
        diaryActivity(db, userId, date, energyProfile, {
            goalKcal: kcal,
            consumedKcal: nutrition.kcal,
            hasEntries: confirmed.length > 0,
            steps,
            aiAvailable: capabilities.aiAvailable,
        }),
        readUserProfileContext(db, userId, date, energyProfile, {
            aiAvailable: capabilities.aiAvailable,
            photoAiAvailable: capabilities.photoAiAvailable,
        }),
    ]);
    return {
        date,
        day: { waterMl, steps, notes, supplements, closed, entries: confirmed, nutrition, creatineTaken: checkin.creatineTaken },
        preferences: { cupMl, kcal, protein, carbs, fat, sections: visible, energyProfile },
        activity,
        profileContext,
        recentFoods,
        previousDay: { date: prevDate, meals: previousMeals, totalEntries: prevDay?.entries?.length ?? 0 },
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
    const data = await snapshots();
    const current = day ?? await db.diaryDay.create({ data: { userId, date, supplements: [] } });
    await db.diaryEntry.createMany({ data: data.map((row, index) => ({ ...row, id: ids[index], dayId: current.id })) });
    await db.diaryEntryReceipt.create({ data: { id, userId, hash } });
}

export function registerRoutes(app, { prisma, authMiddleware, diaryPhotoProvider, diaryProductProvider, diaryEnergyProvider, diaryWorkoutBurnProvider, console }) {
    const handle = action => async (req, res) => {
        try {
            res.json(await action(req, req.userId, diaryDate(req.params.date)));
        } catch (error) {
            if (error instanceof DiaryError) return res.status(error.status).json({ error: error.message });
            console.error('Error consultando o guardando el diario:', error);
            res.status(500).json({ error: 'No se pudo completar la operación del diario.' });
        }
    };
    const handleCatalog = action => async (req, res) => {
        try {
            res.json(await action(req));
        } catch (error) {
            if (error instanceof DiaryError) return res.status(error.status).json({ error: error.message });
            console.error('Error consultando catálogo nutricional:', error);
            res.status(500).json({ error: 'No se pudo consultar el catálogo de alimentos.' });
        }
    };
    const capabilities = {
        aiAvailable: Boolean(diaryEnergyProvider),
        photoAiAvailable: Boolean(diaryPhotoProvider),
    };
    const write = action => handle((req, userId, date) => withCheckinLock(prisma, userId, async tx => {
        await action(tx, req, userId, date, await getDay(tx, userId, date));
        return readDiary(tx, userId, date, capabilities);
    }));

    // Rutas de catálogo indexado y paginado (registradas ANTES de /api/diary/:date)
    app.get('/api/diary/foods', authMiddleware, handleCatalog(req => searchFoodCatalog(prisma, {
        q: typeof req.query?.q === 'string' ? req.query.q.slice(0, 120) : '',
        limit: req.query?.limit,
        offset: req.query?.offset,
        preparation: typeof req.query?.preparation === 'string' ? req.query.preparation.slice(0, 60) : '',
        source: typeof req.query?.source === 'string' ? req.query.source.slice(0, 40) : '',
    })));

    app.get('/api/diary/foods/:foodKey', authMiddleware, handleCatalog(async req => {
        const food = await getCatalogFoodByKey(prisma, req.params.foodKey);
        if (!food) throw new DiaryError('Alimento no encontrado en el catálogo.', 404);
        return food;
    }));

    app.get('/api/diary/catalog/meta', authMiddleware, handleCatalog(async () => {
        const grouped = await prisma.foodCatalogItem.groupBy({
            by: ['source', 'sourceVersion', 'sourceLicense', 'completeness'],
            _count: { _all: true },
        });
        const total = grouped.reduce((sum, row) => sum + row._count._all, 0);
        return { total, sources: grouped.map(row => ({
            source: row.source, version: row.sourceVersion, license: row.sourceLicense,
            completeness: row.completeness, count: row._count._all,
        })) };
    }));

    app.get('/api/diary/:date', authMiddleware, handle((_req, userId, date) =>
        prisma.$transaction(db => readDiary(db, userId, date, capabilities), { isolationLevel: 'RepeatableRead' })));

    app.get('/api/diary/:date/trends', authMiddleware, handle((req, userId, date) =>
        prisma.$transaction(db => diaryTrends(db, userId, date, { days: req.query?.days }), { isolationLevel: 'RepeatableRead' })));

    app.post('/api/diary/:date/energy-estimate', authMiddleware, handle(async (req, userId, date) => {
        const survey = energySurvey(req.body);
        const estimate = await estimateEnergyWithAi(prisma, userId, date, survey, diaryEnergyProvider);
        return { estimate, survey };
    }));

    app.post('/api/diary/:date/activity/workout-research', authMiddleware, handle(async (_req, userId, date) => {
        const prefs = await prisma.diaryPreferences.findUnique({ where: { userId }, select: { energyProfile: true } });
        return researchStrengthWorkout(prisma, userId, date, prefs?.energyProfile ?? null, diaryWorkoutBurnProvider);
    }));

    app.put('/api/diary/:date/activity/strength-burn', authMiddleware, write(async (db, req, userId, date, day) => {
        editable(day);
        await saveStrengthBurn(db, userId, date, strengthBurnInput(req.body));
    }));

    app.post('/api/diary/:date/activity/walk', authMiddleware, write(async (db, req, userId, date, day) => {
        editable(day);
        const prefs = await db.diaryPreferences.findUnique({ where: { userId }, select: { energyProfile: true } });
        await createWalkSession(db, userId, date, walkActivity(req.body), prefs?.energyProfile ?? null);
    }));

    app.delete('/api/diary/:date/activity/cardio/:id', authMiddleware, write(async (db, req, userId, date, day) => {
        editable(day);
        const subtractSteps = req.query?.subtractSteps !== 'false';
        await deleteWalkSession(db, userId, date, req.params.id, { subtractSteps });
    }));

    app.put('/api/diary/:date/activity/:type/:id', authMiddleware, write(async (db, req, userId, date) => {
        const prefs = await db.diaryPreferences?.findUnique?.({ where: { userId }, select: { energyProfile: true } });
        await updateDuration(db, userId, date, req.params.type, req.params.id, req.body, prefs?.energyProfile ?? null);
    }));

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

    app.post('/api/diary/:date/photo-analysis', authMiddleware, handle(async req => {
        const analyzed = await analyzeDiaryPhoto(diaryPhotoProvider, req.body);
        if (!analyzed.items.length || !prisma?.foodCatalogItem) return analyzed;
        const enriched = await resolveScannerMatches(prisma, analyzed.items);
        return { items: enriched };
    }));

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
        const keys = (input.items ?? []).map(item => item?.foodKey).filter(Boolean);
        const catalogMap = await loadCatalogMap(tx, keys);
        return tx.diaryMealTemplate.create({ data: { id, userId, ...snapshotTemplate(input, catalogMap) } });
    })));

    app.delete('/api/diary/:date/templates/:id', authMiddleware, handle(async (req, userId) =>
        prisma.diaryMealTemplate.deleteMany({ where: { id: req.params.id, userId } })));

    app.post('/api/diary/:date/meal', authMiddleware, write(async (db, req, userId, date, day) => {
        const { requestId, input } = entryRequest(req.body);
        const draft = mealDraft(input);
        await saveEntries(db, userId, date, day, {
            requestId,
            hashInput: draft,
            count: draft.items.length,
            snapshots: async () => {
                const keys = draft.items.map(item => item.foodKey).filter(Boolean);
                const catalogMap = await loadCatalogMap(db, keys);
                return mealSnapshots(draft, catalogMap);
            },
        });
    }));

    app.post('/api/diary/:date/entries', authMiddleware, write(async (db, req, userId, date, day) => {
        const { requestId, input } = entryRequest(req.body);
        const data = diaryEntry(input);
        await saveEntries(db, userId, date, day, {
            requestId,
            hashInput: data,
            count: 1,
            snapshots: () => [{ ...data, source: data.source ?? (data.foodKey ? 'catalog' : 'manual') }],
        });
    }));

    app.post('/api/diary/:date/copy-previous', authMiddleware, write(async (db, req, userId, date, day) => {
        editable(day);
        const targetMeal = req.body?.meal ?? null;
        if (targetMeal != null && !meals.includes(targetMeal)) throw new DiaryError('Comida inválida.');
        const sourceDate = req.body?.sourceDate ? diaryDate(req.body.sourceDate) : shiftTrainingCivilDate(date, -1);
        if (sourceDate === date) throw new DiaryError('Elige una fecha distinta al día actual.');
        const sourceDay = await getDay(db, userId, sourceDate);
        const sourceEntries = (sourceDay?.entries ?? []).filter(entry => !targetMeal || entry.meal === targetMeal);
        if (!sourceEntries.length) throw new DiaryError('No hay alimentos registrados en el día anterior para copiar.', 404);
        if ((day?.entries.length ?? 0) + sourceEntries.length > 200) throw new DiaryError('El día admite hasta 200 alimentos.');
        const current = day ?? await db.diaryDay.create({ data: { userId, date, supplements: [] } });
        const nonce = randomUUID();
        await db.diaryEntry.createMany({
            data: sourceEntries.map((row, index) => ({
                id: 'd_' + digest([userId, nonce, index]),
                dayId: current.id,
                meal: row.meal,
                name: row.name,
                grams: row.grams,
                baseGrams: row.baseGrams,
                foodKey: row.foodKey,
                source: row.source,
                barcode: row.barcode,
                basisUnit: row.basisUnit,
                portionLabel: row.portionLabel,
                portionQuantity: row.portionQuantity,
                preparation: row.preparation,
                sourceVersion: row.sourceVersion,
                externalId: row.externalId,
                missingNutrients: row.missingNutrients,
                kcal: row.kcal,
                protein: row.protein,
                carbs: row.carbs,
                fat: row.fat,
            })),
        });
    }));

    app.put('/api/diary/:date/entries/:entryId', authMiddleware, write(async (db, req, _userId, _date, day) => {
        editable(day);
        const id = entryId(req);
        const current = day?.entries.find(row => row.id === id);
        if (!current) throw new DiaryError('Alimento no encontrado.', 404);
        const body = req.body ?? {};
        const patch = {};
        if (Object.hasOwn(body, 'meal')) {
            if (!meals.includes(body.meal)) throw new DiaryError('Comida inválida.');
            patch.meal = body.meal;
        }
        if (Object.hasOwn(body, 'grams')) patch.grams = grams(body.grams);
        if (Object.hasOwn(body, 'portionLabel')) {
            if (body.portionLabel === null) patch.portionLabel = null;
            else if (typeof body.portionLabel === 'string' && body.portionLabel.trim() && body.portionLabel.length <= 120) {
                patch.portionLabel = body.portionLabel.trim();
            } else throw new DiaryError('Etiqueta de porción inválida.');
        }
        if (Object.hasOwn(body, 'portionQuantity')) {
            if (body.portionQuantity === null) patch.portionQuantity = null;
            else if (typeof body.portionQuantity === 'number' && Number.isFinite(body.portionQuantity) && body.portionQuantity > 0 && body.portionQuantity <= 10000) {
                patch.portionQuantity = body.portionQuantity;
            } else throw new DiaryError('Cantidad de porción inválida.');
        }
        if (!current.foodKey && (Object.hasOwn(body, 'name') || Object.hasOwn(body, 'baseGrams') || nutrients.some(k => Object.hasOwn(body, k)))) {
            const validated = diaryEntry({
                meal: patch.meal ?? current.meal,
                name: Object.hasOwn(body, 'name') ? body.name : current.name,
                grams: patch.grams ?? current.grams,
                baseGrams: Object.hasOwn(body, 'baseGrams') ? body.baseGrams : current.baseGrams,
                source: current.source ?? 'manual',
                ...(current.barcode ? { barcode: current.barcode } : {}),
                ...(current.basisUnit ? { basisUnit: current.basisUnit } : {}),
                ...Object.fromEntries(nutrients.map(k => [k, Object.hasOwn(body, k) ? body[k] : current[k]])),
            });
            patch.name = validated.name;
            patch.baseGrams = validated.baseGrams;
            for (const k of nutrients) patch[k] = validated[k];
        }
        if (!Object.keys(patch).length) throw new DiaryError('Sin cambios para guardar.');
        await db.diaryEntry.update({ where: { id: current.id }, data: patch });
    }));

    app.put('/api/diary/:date/entries/:entryId/portion', authMiddleware, write(async (db, req, _userId, _date, day) => {
        editable(day);
        const id = entryId(req);
        const current = day?.entries.find(row => row.id === id);
        if (!current) throw new DiaryError('Alimento no encontrado.', 404);
        const nextGrams = grams(req.body?.grams);
        const patch = { grams: nextGrams };
        if (req.body && Object.hasOwn(req.body, 'portionLabel')) {
            if (req.body.portionLabel === null) patch.portionLabel = null;
            else if (typeof req.body.portionLabel === 'string' && req.body.portionLabel.trim() && req.body.portionLabel.length <= 120) {
                patch.portionLabel = req.body.portionLabel.trim();
            } else throw new DiaryError('Etiqueta de porción inválida.');
        }
        if (req.body && Object.hasOwn(req.body, 'portionQuantity')) {
            if (req.body.portionQuantity === null) patch.portionQuantity = null;
            else if (typeof req.body.portionQuantity === 'number' && Number.isFinite(req.body.portionQuantity) && req.body.portionQuantity > 0 && req.body.portionQuantity <= 10000) {
                patch.portionQuantity = req.body.portionQuantity;
            } else throw new DiaryError('Cantidad de porción inválida.');
        }
        await db.diaryEntry.update({ where: { id: current.id }, data: patch });
    }));

    app.delete('/api/diary/:date/entries/:entryId', authMiddleware, write(async (db, req, _userId, _date, day) => {
        const id = entryId(req);
        if (!day?.entries.some(row => row.id === id)) return;
        editable(day);
        await db.diaryEntry.delete({ where: { id } });
    }));
}
