export const BODY_METRIC_RANGES = {
    weight: [20, 500], bmi: [10, 100], bodyFat: [2, 80], muscleMass: [5, 250],
    bmr: [400, 10000], bodyWater: [10, 95], visceralFat: [1, 60], boneMass: [0.5, 25], protein: [1, 60]
};

export function isValidHttpsUrl(value) {
    if (typeof value !== 'string') return false;
    try {
        const parsed = new URL(value.trim());
        return parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

export function sanitizeBodyMetrics(body) {
    const clean = {};
    for (const [key, [min, max]] of Object.entries(BODY_METRIC_RANGES)) {
        if (body[key] == null || body[key] === '') { clean[key] = null; continue; }
        const val = parseFloat(body[key]);
        if (!Number.isFinite(val) || val < min || val > max) {
            return { error: `${key} inválido (rango esperado ${min}-${max})` };
        }
        clean[key] = val;
    }
    return { clean };
}
