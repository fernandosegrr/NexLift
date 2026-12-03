import { describe, expect, it } from 'vitest';
import { computeBudgetState, defaultMealForTime, formatPace, previewStepsMetrics, previewWalkMetrics } from './energyHelpers';

describe('energyHelpers (TypeScript)', () => {
    it('calcula vista previa de caminata 1 km en 15 min', () => {
        const preview = previewWalkMetrics({
            distanceKm: 1,
            durationMin: 15,
            inclinePct: 0,
            weightKg: 79.8,
            heightCm: 176,
            equation: 'male',
        });
        expect(preview).not.toBeNull();
        expect(preview.speedKmh).toBe(4);
        expect(preview.paceMinPerKm).toBe(15);
        expect(preview.paceLabel).toBe('Paso moderado');
        expect(preview.estimatedSteps).toBeGreaterThan(1200);
        expect(preview.calories).toBeGreaterThanOrEqual(55);
        expect(preview.calories).toBeLessThanOrEqual(70);
        expect(formatPace(15)).toBe('15:00 min/km');
        expect(formatPace(12.5)).toBe('12:30 min/km');
    });

    it('estima distancia y kcal activas desde pasos totales', () => {
        const steps = previewStepsMetrics(8000, { weightKg: 80, heightCm: 176, equation: 'male' });
        expect(steps).not.toBeNull();
        expect(steps.distanceKm).toBeGreaterThan(5.5);
        expect(steps.activeKcal).toBeGreaterThan(300);
    });

    it('evalúa si el consumo entra, queda corto o se pasa de la meta ajustada con actividad', () => {
        const under = computeBudgetState(2200, 250, 1650, true);
        expect(under.adjustedTargetKcal).toBe(2450);
        expect(under.remainingKcal).toBe(800);
        expect(under.status).toBe('under');

        const onTarget = computeBudgetState(2200, 250, 2400, true);
        expect(onTarget.status).toBe('on_target');

        const over = computeBudgetState(2200, 250, 2720, true);
        expect(over.status).toBe('over');
        expect(over.exceededByKcal).toBe(270);
    });

    it('elige la comida por defecto según la hora local de Ciudad de México', () => {
        // 08:30 CDMX = 14:30 UTC (UTC-6)
        expect(defaultMealForTime(new Date('2026-12-02T14:30:00Z'))).toBe('breakfast');
        // 14:15 CDMX = 20:15 UTC
        expect(defaultMealForTime(new Date('2026-12-02T20:15:00Z'))).toBe('lunch');
        // 19:00 CDMX = 01:00 UTC del día siguiente
        expect(defaultMealForTime(new Date('2026-12-03T01:00:00Z'))).toBe('dinner');
        // 00:30 CDMX = 06:30 UTC (madrugada sigue contando como cena)
        expect(defaultMealForTime(new Date('2026-12-03T06:30:00Z'))).toBe('dinner');
    });
});
