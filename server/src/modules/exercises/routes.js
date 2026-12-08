

export function registerRoutes(app, { prisma, authMiddleware , console }) {
app.get('/api/exercises', authMiddleware, async (req, res) => {
    try {
        const exercises = await prisma.exercise.findMany({
            where: {
                routineDay: {
                    routine: {
                        userId: req.userId
                    }
                }
            },
            select: {
                id: true,
                name: true,
                muscleGroup: true
            },
            distinct: ['name']
        });
        res.json(exercises);
    } catch (error) {
        console.error('Error fetching exercises:', error);
        res.status(500).json({ error: 'Failed to fetch exercises' });
    }
});

app.put('/api/exercises/:id/muscle', authMiddleware, async (req, res) => {
    try {
        const { muscleGroup } = req.body;

        // Verify ownership
        const exercise = await prisma.exercise.findFirst({
            where: {
                id: req.params.id,
                routineDay: { routine: { userId: req.userId } }
            }
        });

        if (!exercise) {
            return res.status(404).json({ error: 'Exercise not found' });
        }

        await prisma.exercise.update({
            where: { id: req.params.id },
            data: { muscleGroup }
        });

        // Also update all exercises with the same name FOR THIS USER
        await prisma.exercise.updateMany({
            where: {
                name: exercise.name,
                routineDay: { routine: { userId: req.userId } }
            },
            data: { muscleGroup }
        });

        res.json({ message: 'Muscle group updated', exercise: { ...exercise, muscleGroup } });
    } catch (error) {
        console.error('Error updating muscle group:', error);
        res.status(500).json({ error: 'Failed to update muscle group' });
    }
});


app.get('/api/exercises/load-configs', authMiddleware, async (req, res) => {
    try {
        if (!prisma.coachExerciseConfig) {
            return res.json({ configs: {}, byName: {}, persisted: false });
        }
        const rows = await prisma.coachExerciseConfig.findMany({
            where: { userId: req.userId },
            select: {
                exerciseId: true,
                equipment: true,
                increment: true,
                availableLoads: true,
                directMuscle: true,
                secondaryMuscles: true,
                indirectWeight: true,
                exercise: { select: { name: true } },
            },
        });
        const configs = {};
        const byName = {};
        for (const row of rows) {
            const payload = {
                exerciseId: row.exerciseId,
                equipment: row.equipment,
                increment: row.increment,
                availableLoads: row.availableLoads,
                directMuscle: row.directMuscle,
                secondaryMuscles: row.secondaryMuscles,
                indirectWeight: row.indirectWeight,
            };
            configs[row.exerciseId] = payload;
            const key = row.exercise?.name?.trim().toLowerCase();
            if (key && !byName[key]) byName[key] = payload;
        }
        res.json({ configs, byName, persisted: true });
    } catch (error) {
        if (error?.code === 'P2021') {
            return res.json({ configs: {}, byName: {}, persisted: false });
        }
        console.error('Error fetching load configs:', error);
        res.status(500).json({ error: 'Failed to fetch load configs' });
    }
});

app.put('/api/exercises/:id/load-config', authMiddleware, async (req, res) => {
    try {
        const exercise = await prisma.exercise.findFirst({
            where: { id: req.params.id, routineDay: { routine: { userId: req.userId } } },
            select: { id: true, name: true },
        });
        if (!exercise) return res.status(404).json({ error: 'Exercise not found' });

        const rawInc = req.body?.increment;
        const increment = rawInc == null || rawInc === '' ? null : Number(rawInc);
        if (increment != null && (!Number.isFinite(increment) || increment < 0.25 || increment > 50)) {
            return res.status(400).json({ error: 'Incremento inválido (0.25 a 50 kg)' });
        }
        const rawLoads = Array.isArray(req.body?.availableLoads) ? req.body.availableLoads : [];
        const availableLoads = [...new Set(rawLoads.map(Number).filter(n => Number.isFinite(n) && n > 0 && n <= 1000).map(n => Math.round(n * 100) / 100))].sort((a, b) => a - b);
        if (availableLoads.length > 100) {
            return res.status(400).json({ error: 'Máximo 100 placas disponibles' });
        }
        const equipment = typeof req.body?.equipment === 'string' && req.body.equipment.trim() ? req.body.equipment.trim().slice(0, 40) : null;

        if (!prisma.coachExerciseConfig) {
            return res.json({ exerciseId: exercise.id, equipment, increment, availableLoads, persisted: false });
        }

        const sameNameExercises = await prisma.exercise.findMany({
            where: {
                name: { equals: exercise.name, mode: 'insensitive' },
                routineDay: { routine: { userId: req.userId } },
            },
            select: { id: true },
        });
        const targetIds = [...new Set([exercise.id, ...sameNameExercises.map(item => item.id)])];
        const savedList = await Promise.all(targetIds.map(exId =>
            prisma.coachExerciseConfig.upsert({
                where: { userId_exerciseId: { userId: req.userId, exerciseId: exId } },
                create: { userId: req.userId, exerciseId: exId, equipment, increment, availableLoads },
                update: { equipment, increment, availableLoads },
                select: {
                    exerciseId: true,
                    equipment: true,
                    increment: true,
                    availableLoads: true,
                    directMuscle: true,
                    secondaryMuscles: true,
                    indirectWeight: true,
                },
            }),
        ));
        const primary = savedList.find(item => item.exerciseId === exercise.id) || savedList[0];
        res.json({ ...primary, persisted: true });
    } catch (error) {
        if (error?.code === 'P2021') {
            return res.json({ exerciseId: req.params.id, increment: req.body?.increment ?? null, availableLoads: req.body?.availableLoads ?? [], persisted: false });
        }
        console.error('Error saving load config:', error);
        res.status(500).json({ error: 'Failed to save load config' });
    }
});

}
