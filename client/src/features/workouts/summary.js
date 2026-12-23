// The end-of-day summary, from what was saved, skipped or still typed.
import { findTodayLog, sessionVolumeFromSets } from './form';

export function buildSessionSummary({ exercises, dayName, results, completedExerciseIds, skippedExerciseIds, historyByExerciseId, workoutData }) {
    const rows = exercises.map(ex => {
        const logged = results[ex.id];
        const skipped = skippedExerciseIds.includes(ex.id) || logged?.skipped;
        const done = completedExerciseIds.includes(ex.id) && !skipped;

        // 1) Guardado en esta visita (ref)
        if (logged && !logged.skipped) {
            const vol = logged.volume != null && logged.volume > 0
                ? logged.volume
                : sessionVolumeFromSets(logged.sets);
            return {
                id: ex.id,
                name: ex.name,
                status: 'done',
                setsCount: logged.sets?.length || 0,
                volume: vol
            };
        }
        if (skipped) {
            return { id: ex.id, name: ex.name, status: 'skipped', setsCount: 0, volume: 0 };
        }
        // 2) Completado hoy (API / reabrir) — sacar series del historial de hoy
        if (done) {
            const todayLog = findTodayLog(historyByExerciseId[ex.id]);
            const sets = todayLog?.sets || [];
            return {
                id: ex.id,
                name: ex.name,
                status: 'done',
                setsCount: sets.length || null,
                volume: sets.length ? sessionVolumeFromSets(sets) : 0
            };
        }
        // 3) Series en memoria aún no guardadas (terminar día a medias)
        const draft = workoutData[ex.id];
        if (Array.isArray(draft) && draft.some(s => s.weight && s.reps)) {
            const filled = draft.filter(s => s.weight !== '' && s.reps !== '');
            return {
                id: ex.id,
                name: ex.name,
                status: 'pending',
                setsCount: filled.length,
                volume: sessionVolumeFromSets(filled)
            };
        }
        return { id: ex.id, name: ex.name, status: 'pending', setsCount: 0, volume: 0 };
    });
    const doneRows = rows.filter(r => r.status === 'done');
    const skippedRows = rows.filter(r => r.status === 'skipped');
    const totalVolume = rows.reduce((a, r) => a + (Number(r.volume) || 0), 0);
    return {
        dayName,
        rows,
        doneCount: doneRows.length,
        skippedCount: skippedRows.length,
        total: rows.length,
        totalVolume
    };
}
