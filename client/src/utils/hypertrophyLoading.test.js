import { describe, it, expect } from 'vitest';
import {
    resolveExerciseLoadStep as clientStep,
    computeHypertrophySuggestion as clientInter,
    suggestHypertrophyNextSet as clientIntra,
    deloadLoad as clientDeload,
} from './smartLoading.js';
import {
    resolveExerciseLoadStep as serverStep,
    computeHypertrophySuggestion as serverInter,
    suggestHypertrophyNextSet as serverIntra,
    deloadLoad as serverDeload,
} from '../../../server/src/logic.js';

const NOW = new Date('2026-12-01T18:00:00Z');
const daysAgo = (n) => new Date(NOW.getTime() - n * 24 * 60 * 60 * 1000).toISOString();
const s = (weight, reps, rir = 1) => ({ weight, reps, rpe: 10 - rir });

describe('Hypertrophy Loading V2: equipamiento real y paridad cliente/servidor', () => {
    it('barra comercial usa paso de 5 kg (discos 2.5 kg × 2) y proyecta aterrizaje realista', () => {
        const sessions = [{
            date: daysAgo(4),
            sets: [s(80, 10, 1), s(80, 9, 1), s(80, 8, 0)],
        }];
        const c = clientInter(sessions, '8-10', { muscleGroup: 'Pecho', exerciseName: 'Press de banca', now: NOW });
        const sv = serverInter(sessions, '8-10', { muscleGroup: 'Pecho', exerciseName: 'Press de banca', now: NOW });
        expect(c).toEqual(sv);
        expect(c.weight).toBe(85);
        expect(c.reps).toBe(8);
        expect(c.stepUsed).toBe(5);
    });

    it('salto pequeño en sentadilla (100 → 105 kg, +5%) aterriza en reps realistas, no en el suelo artificial', () => {
        const sessions = [{
            date: daysAgo(5),
            sets: [s(100, 12, 2), s(100, 11, 1), s(100, 10, 1)],
        }];
        const res = clientInter(sessions, '8-12', { muscleGroup: 'Piernas', exerciseName: 'Sentadilla', now: NOW });
        expect(res.weight).toBe(105);
        expect(res.reps).toBeGreaterThanOrEqual(10);
        expect(res.reps).toBeLessThanOrEqual(11);
    });

    it('infiere automáticamente salto de 7 kg en polea desde el historial y evita salto brusco en peso ligero', () => {
        const sessions = [
            { date: daysAgo(3), sets: [s(21, 12, 1), s(21, 11, 0), s(21, 10, 0)] },
            { date: daysAgo(10), sets: [s(14, 15, 2), s(14, 14, 1)] },
        ];
        const step = clientStep({ exerciseName: 'Jalón en polea', sessions, currentWeight: 21 });
        expect(step).toEqual(serverStep({ exerciseName: 'Jalón en polea', sessions, currentWeight: 21 }));
        expect(step.step).toBe(7);
        expect(step.source).toBe('history-inferred');

        // 21 → 28 kg es +33%: extiende reps antes de saltar
        const res = clientInter(sessions, '8-12', { exerciseName: 'Jalón en polea', now: NOW });
        expect(res.weight).toBe(21);
        expect(res.reps).toBeGreaterThan(12);
        expect(res.rationale).toMatch(/28 kg/);
    });

    it('en polea pesada de 7 kg (49 → 56 kg) desbloquea subida limpia al aterrizar dentro del rango', () => {
        const sessions = [{
            date: daysAgo(4),
            sets: [s(49, 13, 1), s(49, 11, 1), s(49, 10, 0)],
        }];
        const res = clientInter(sessions, '8-12', {
            exerciseName: 'Jalón al pecho en polea',
            config: { increment: 7 },
            now: NOW,
        });
        expect(res.weight).toBe(56);
        expect(res.reps).toBe(8);
        expect(res.stepSource).toBe('configured');
    });

    it('infiere automáticamente salto de 4 kg en máquina y sube limpio de 36 → 40 kg sin .5 ficticios', () => {
        const sessions = [
            { date: daysAgo(3), sets: [s(36, 12, 1), s(36, 11, 1), s(36, 10, 0)] },
            { date: daysAgo(10), sets: [s(32, 12, 1), s(32, 11, 1)] },
        ];
        const res = clientInter(sessions, '8-12', { exerciseName: 'Press en máquina', now: NOW });
        expect(res.stepUsed).toBe(4);
        expect(res.weight).toBe(40);
        expect(res.reps).toBe(8);
    });

    it('respeta placas exactas (availableLoads) tanto en progresión como en descarga', () => {
        const config = { availableLoads: [14, 21, 28, 35, 42, 49] };
        const step = clientStep({ exerciseName: 'Polea tríceps', config, currentWeight: 42 });
        expect(step.source).toBe('available-loads');
        expect(clientDeload(35, step)).toBe(28);
        expect(serverDeload(35, step)).toBe(28);

        // En la placa máxima (49 kg) no inventa 56 kg: progresa reps
        const atMax = clientInter([{ date: daysAgo(3), sets: [s(49, 12, 1), s(49, 12, 1)] }], '8-12', { config, now: NOW });
        expect(atMax.weight).toBe(49);
        expect(atMax.reps).toBe(13);
    });

    it('RIR 2 al techo desbloquea progresión (no penaliza tener reserva)', () => {
        const sessions = [{
            date: daysAgo(3),
            sets: [s(60, 12, 2), s(60, 11, 1), s(60, 10, 1)],
        }];
        const res = clientInter(sessions, '8-12', { exerciseName: 'Remo con barra', now: NOW });
        expect(res.weight).toBe(65);
        expect(res.reps).toBeGreaterThanOrEqual(9);
    });

    it('pausa larga (15–42 días consolida, >42 días readapta bajando 1 escalón real)', () => {
        const midPause = clientInter([{ date: daysAgo(28), sets: [s(80, 12, 2)] }], '8-12', { exerciseName: 'Press de banca', now: NOW });
        expect(midPause.weight).toBe(80);

        const longPause = clientInter([{ date: daysAgo(50), sets: [s(80, 12, 2)] }], '8-12', { exerciseName: 'Press de banca', now: NOW });
        expect(longPause.weight).toBe(75);
        expect(longPause.reps).toBe(8);
    });

    it('día malo aislado no borra referencia previa reciente', () => {
        const sessions = [
            { date: daysAgo(3), sets: [s(60, 8, 1)] },
            { date: daysAgo(8), sets: [s(80, 10, 1), s(80, 9, 1)] },
        ];
        const res = clientInter(sessions, '8-12', { exerciseName: 'Press de banca', now: NOW });
        expect(res.weight).toBe(80);
    });

    it('dos sesiones seguidas debajo del rango a esfuerzo alto bajan 1 escalón real', () => {
        const sessions = [
            { date: daysAgo(3), sets: [s(85, 6, 0), s(85, 5, 0)] },
            { date: daysAgo(8), sets: [s(85, 6, 1), s(85, 6, 0)] },
        ];
        const res = clientInter(sessions, '8-12', { exerciseName: 'Press de banca', now: NOW });
        expect(res.weight).toBe(80);
        expect(res.reps).toBe(8);
    });

    it('fases de mesociclo NO deforman 8-12 en 4-6 ni 8-18; deload usa escalones reales', () => {
        const sessions = [{ date: daysAgo(3), sets: [s(80, 9, 1), s(80, 9, 1)] }];
        const intense = clientInter(sessions, '8-12', { exerciseName: 'Press de banca', phase: 'intensification', now: NOW });
        expect(intense.weight).toBe(80);
        expect(intense.reps).toBe(10);

        const deload = clientInter(sessions, '8-12', { exerciseName: 'Press de banca', phase: 'deload', now: NOW });
        expect(deload.weight).toBe(70);
        expect(deload.reps).toBe(8);
    });

    it('intra-sesión: RIR 0 dentro del rango mantiene peso (no fuerza back-off -12.5%)', () => {
        const res = clientIntra([{ weight: 80, reps: 9, rir: 0 }], { lo: 8, hi: 12, exerciseName: 'Press de banca' });
        const sv = serverIntra([{ weight: 80, reps: 9, rir: 0 }], { lo: 8, hi: 12, exerciseName: 'Press de banca' });
        expect(res).toEqual(sv);
        expect(res.weight).toBe(80);
        expect(res.reps).toBe(8);
    });

    it('intra-sesión: bajar del suelo (< lo) reduce exactamente 1 escalón real del aparato', () => {
        const res = clientIntra([{ weight: 42, reps: 6, rir: 0 }], {
            lo: 8, hi: 12, exerciseName: 'Jalón en polea', config: { increment: 7 },
        });
        expect(res.weight).toBe(35);
        expect(res.reps).toBe(8);
    });

    it('intra-sesión: Serie 1 muy ligera (RIR 3+ en el techo) sugiere subir 1 escalón hoy', () => {
        const res = clientIntra([{ weight: 60, reps: 12, rir: 3 }], {
            lo: 8, hi: 12, exerciseName: 'Press de banca', config: { increment: 5 },
        });
        expect(res.weight).toBe(65);
        expect(res.reps).toBeGreaterThanOrEqual(10);
    });

    it('detecta placas decimales de polea en kg (2.3, 4.5, 6.8, 9.1, 11.3, 13.6...) y ajusta a placas observadas', () => {
        const sessions = [
            { date: daysAgo(55), sets: [s(13.6, 8, 0), s(13.6, 8, 0)] },
            { date: daysAgo(62), sets: [s(15.9, 8, 0), s(13.6, 9, 1)] },
            { date: daysAgo(69), sets: [s(11.3, 10, 1), s(11.3, 9, 0)] },
        ];
        const step = clientStep({ exerciseName: 'Curl bayesian (polea)', sessions, currentWeight: 13.6 });
        expect(step.step).toBe(2.3);
        expect(step.source).toBe('history-inferred');

        // Al regresar tras pausa larga baja exactamente a la placa real 11.3 kg, nunca a 8.6 kg
        const res = clientInter(sessions, '8-10', { exerciseName: 'Curl bayesian (polea)', now: NOW });
        expect(res.weight).toBe(11.3);
        expect(res.reps).toBe(8);
    });

    it('en máquina métrica de 7 kg con pesa magnética +2.3 kg conserva el salto de 7 kg y aterriza en placa real', () => {
        const sessions = [
            { date: daysAgo(55), sets: [s(73, 6, 0), s(66, 7, 0)] },
            { date: daysAgo(62), sets: [s(75.3, 5, 0), s(66, 7, 1)] },
            { date: daysAgo(69), sets: [s(59, 8, 1), s(59, 8, 0)] },
        ];
        const step = clientStep({ exerciseName: 'Jalón al pecho', sessions, currentWeight: 73 });
        expect(step.step).toBe(7);
        const res = clientInter(sessions, '6-8', { exerciseName: 'Jalón al pecho', now: NOW });
        expect(res.weight).toBe(66);
        expect(res.reps).toBe(6);
    });

    it('intra-sesión: no confunde rampa de aproximación con caída de fatiga y tolera quedar a 1 rep de lo en Serie 1', () => {
        const ramp = clientIntra([
            { weight: 67.6, reps: 8, rir: 0 },
            { weight: 127.6, reps: 5, rir: 0 },
        ], { lo: 5, hi: 8, exerciseName: 'Sentadilla hack', config: { increment: 10 } });
        expect(ramp.weight).toBe(127.6);

        const missedByOne = clientIntra([
            { weight: 104, reps: 7, rir: 0 },
        ], { lo: 8, hi: 10, exerciseName: 'Extensiones de cuádriceps', config: { increment: 7 } });
        expect(missedByOne.weight).toBe(104);
        expect(missedByOne.reps).toBe(8);
    });

    it('intra-sesión en descarga no sube carga con RIR >= 3 y elevaciones laterales con mancuerna priorizan mancuerna', () => {
        const deloadHold = clientIntra([{ weight: 60, reps: 12, rir: 3 }], {
            lo: 8, hi: 12, phase: 'deload', exerciseName: 'Press de banca', config: { increment: 5 },
        });
        expect(deloadHold.weight).toBe(60);

        const latRaiseDumbbell = clientStep({ exerciseName: 'Elevaciones laterales con mancuerna', currentWeight: 10 });
        expect(latRaiseDumbbell.step).toBe(2);

        const skippedEmptyLatest = clientInter([
            { date: daysAgo(1), sets: [] },
            { date: daysAgo(4), sets: [s(80, 10, 1), s(80, 10, 1)] },
        ], '8-10', { exerciseName: 'Press de banca', now: NOW });
        expect(skippedEmptyLatest).not.toBeNull();
        expect(skippedEmptyLatest.weight).toBe(85);
    });
});
