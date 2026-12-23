// The set rows of the form and their conversions to and from the API.
import { formRirToStoredRpe, storedRpeToFormRir } from '../../generated/training.js';
import { effectiveWorkoutSet, roundWorkoutWeight } from '../../utils/smartLoading';
import { mexicoCityDateStr } from '../../utils/dates';

// Fila vacía de serie — siempre incluye L/R para no romper el toggle a unilateral
// a mitad de ejercicio ni las sesiones parciales del Atajo.
export function makeEmptySet() {
    return { weight: '', reps: '', weightR: '', repsR: '', rir: null, completed: false };
}

// Alias locales: effectiveSet/roundWeight se usan en varios sitios del archivo
// (SetCard, goalSessions, calentamiento). La lógica canónica vive en smartLoading.js.
export const effectiveSet = effectiveWorkoutSet;
export const roundWeight = roundWorkoutWeight;

// 1RM estimado (Epley) sobre la serie efectiva
export function estimate1RM(set) {
    const e = effectiveSet(set);
    return e.weight * (1 + e.reps / 30);
}

export function sessionVolumeFromSets(sets) {
    let v = 0;
    for (const s of sets || []) {
        // Acepta strings del form y números del API
        const w = parseFloat(s.weight);
        const r = parseFloat(s.reps);
        if (Number.isFinite(w) && Number.isFinite(r) && w > 0 && r > 0) {
            v += w * r;
        }
        const wR = s.weightRight != null ? parseFloat(s.weightRight)
            : (s.weightR != null && s.weightR !== '' ? parseFloat(s.weightR) : NaN);
        const rR = s.repsRight != null ? parseFloat(s.repsRight)
            : (s.repsR != null && s.repsR !== '' ? parseFloat(s.repsR) : NaN);
        if (Number.isFinite(wR) && Number.isFinite(rR) && wR > 0 && rR > 0) {
            v += wR * rR;
        }
    }
    return v;
}

/** Log de HOY (CDMX) en un historial DESC, si existe. */
export function findTodayLog(history) {
    if (!history?.length) return null;
    const today = mexicoCityDateStr();
    return history.find(h => mexicoCityDateStr(new Date(h.date)) === today) || null;
}

/** Series de un log del servidor tal como las edita el formulario. */
export function rowsFromLog(sets) {
    return sets.map(s => ({
        id: s.id,
        // weight/reps null del API reventaban .toString() y crasheaban al reabrir
        weight: s.weight != null ? String(s.weight) : '',
        reps: s.reps != null ? String(s.reps) : '',
        weightR: s.weightRight != null ? String(s.weightRight) : '',
        repsR: s.repsRight != null ? String(s.repsRight) : '',
        rir: storedRpeToFormRir(s.rpe),
        completed: s.completed ?? true
    }));
}

/** Series de una operación todavía sin confirmar. */
export function rowsFromOperation(sets) {
    return sets.map(s => ({ weight: String(s.weight), reps: String(s.reps),
        weightR: s.weightRight == null ? '' : String(s.weightRight), repsR: s.repsRight == null ? '' : String(s.repsRight),
        rir: storedRpeToFormRir(s.rpe), completed: s.completed }));
}

/** Filas con trabajo registrado, en el formato que guarda el servidor. */
export function setsToSave(sets, { isUnilateral, withIds }) {
    return sets
        .filter(s => s.weight !== '' && s.reps !== '' && parseFloat(s.weight) > 0 && parseInt(s.reps, 10) > 0)
        .map(s => {
            const setData = {
                ...(withIds ? { id: s.id || crypto.randomUUID() } : {}),
                weight: parseFloat(s.weight),
                reps: parseInt(s.reps, 10),
                rpe: formRirToStoredRpe(s.rir),
                // Solo true si el usuario marcó ✓ (RIR obligatorio en esas)
                completed: !!s.completed
            };
            if (isUnilateral) {
                setData.weightRight = s.weightR ? parseFloat(s.weightR) : parseFloat(s.weight);
                setData.repsRight = s.repsR ? parseInt(s.repsR, 10) : parseInt(s.reps, 10);
            }
            return setData;
        });
}
