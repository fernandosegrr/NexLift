// Parser auditable y determinista de USDA FoodData Central (Foundation Foods + SR Legacy)
// y registros heredados CNF 2015. Reporta aceptados, completos, incompletos y omitidos con motivo.

import { buildSearchIndex } from './normalize.js';
import { inferPreparation, isLikelyLiquid, MX_CURATED_BY_FDC_ID, translatePortionLabel, translateUsdaName } from './mxTaxonomy.js';

const roundNutrient = value => Math.round(value * 1000) / 1000;

function extractUsdaMacros(foodNutrients = []) {
    const byNum = new Map();
    for (const entry of foodNutrients) {
        const num = entry?.nutrient?.number;
        const unit = entry?.nutrient?.unitName;
        const amount = entry?.amount;
        if (!num || typeof amount !== 'number' || !Number.isFinite(amount)) continue;
        if (!byNum.has(num) || unit === 'kcal') {
            byNum.set(num, { amount, unit });
        }
    }
    const energy208 = byNum.get('208');
    const rawKcal = energy208?.unit === 'kcal'
        ? energy208.amount
        : (byNum.get('957')?.amount ?? byNum.get('958')?.amount ?? null);
    const rawProtein = byNum.get('203')?.amount ?? null;
    const rawCarbs = byNum.get('205')?.amount ?? null;
    const rawFat = byNum.get('204')?.amount ?? null;

    let clampedNegativeCarbs = false;
    const clean = (val, allowNegativeClamp = false) => {
        if (val == null) return null;
        if (val < 0) {
            if (allowNegativeClamp && val >= -2) {
                clampedNegativeCarbs = true;
                return 0;
            }
            return null;
        }
        return roundNutrient(val);
    };

    return {
        kcal: clean(rawKcal),
        protein: clean(rawProtein),
        carbs: clean(rawCarbs, true),
        fat: clean(rawFat),
        clampedNegativeCarbs,
    };
}

function extractUsdaPortions(foodPortions = [], liquid = false) {
    const out = [];
    const seen = new Set();
    let densityGPerMl = null;

    for (const p of foodPortions) {
        const gramWeight = Number(p?.gramWeight);
        if (!Number.isFinite(gramWeight) || gramWeight < 0.5 || gramWeight > 10000) continue;
        const amount = Number.isFinite(Number(p?.amount)) && Number(p.amount) > 0 ? Number(p.amount) : 1;
        const unitName = p?.measureUnit?.name && p.measureUnit.name !== 'undetermined' ? p.measureUnit.name : '';
        const modifier = p?.modifier ? String(p.modifier).trim() : '';
        const rawLabel = [modifier, unitName].filter(Boolean).join(' ').trim() || 'porción';
        if (/^(RACC|quantity not specified|undetermined)$/i.test(rawLabel)) continue;

        let mlVolume = null;
        if (liquid) {
            const lower = rawLabel.toLowerCase();
            if (/\bfl oz\b/.test(lower)) mlVolume = amount * 29.5735;
            else if (/\bcup\b/.test(lower) && !/yield/i.test(lower)) mlVolume = amount * 240;
            else if (/\bml\b/.test(lower)) mlVolume = amount;
            else if (/\bliter\b|\blitre\b/.test(lower)) mlVolume = amount * 1000;
            else if (/\btbsp\b|\btablespoon\b/.test(lower)) mlVolume = amount * 14.7868;
            if (mlVolume && mlVolume > 0 && densityGPerMl == null) {
                const candidate = gramWeight / mlVolume;
                if (candidate >= 0.65 && candidate <= 1.55) densityGPerMl = candidate;
            }
        }

        const dedupKey = `${Math.round(gramWeight * 10)}:${rawLabel.toLowerCase()}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);
        out.push({
            label: translatePortionLabel(amount, rawLabel, gramWeight, mlVolume),
            grams: roundNutrient(gramWeight),
            ...(mlVolume != null ? { ml: roundNutrient(mlVolume) } : {}),
            unit: rawLabel.slice(0, 60),
            amount: roundNutrient(amount),
            source: 'usda-fdc',
        });
        if (out.length >= 6) break;
    }

    return { portions: out, densityGPerMl };
}

export function parseUsdaDataset({ foods, source, sourceVersion, sourceLicense = 'CC0-1.0' }) {
    const accepted = [];
    const skipReasons = {};
    const stats = {
        source,
        sourceVersion,
        sourceLicense,
        totalInput: Array.isArray(foods) ? foods.length : 0,
        accepted: 0,
        complete: 0,
        incomplete: 0,
        skipped: 0,
        clampedNegativeCarbs: 0,
        withPortions: 0,
        liquidBasisMl: 0,
        skipReasons,
    };

    const skip = reason => {
        stats.skipped++;
        skipReasons[reason] = (skipReasons[reason] ?? 0) + 1;
    };

    for (const raw of foods ?? []) {
        const fdcId = raw?.fdcId;
        const desc = typeof raw?.description === 'string' ? raw.description.replace(/\s+/g, ' ').trim() : '';
        if (!Number.isInteger(fdcId) || fdcId <= 0) { skip('invalid_fdc_id'); continue; }
        if (!desc) { skip('missing_description'); continue; }

        const macros = extractUsdaMacros(raw.foodNutrients);
        if (macros.clampedNegativeCarbs) stats.clampedNegativeCarbs++;

        const presentCount = [macros.kcal, macros.protein, macros.carbs, macros.fat].filter(v => v != null).length;
        if (presentCount === 0) { skip('no_macronutrients'); continue; }

        const curated = MX_CURATED_BY_FDC_ID.get(fdcId);
        const category = raw?.foodCategory?.description ? String(raw.foodCategory.description).trim() : null;
        const liquid = isLikelyLiquid(desc, category || '', Boolean(curated?.forceLiquid));
        const { portions, densityGPerMl } = extractUsdaPortions(raw.foodPortions, liquid);

        // Si es bebida/líquido con densidad verificable derivada de foodPortions oficiales de USDA,
        // expresamos base en 100 ml con la conversión exacta desde 100 g.
        let basisUnit = 'g';
        let kcal = macros.kcal;
        let protein = macros.protein;
        let carbs = macros.carbs;
        let fat = macros.fat;
        const normalizedPortions = [...portions];

        if (liquid && densityGPerMl != null) {
            basisUnit = 'ml';
            stats.liquidBasisMl++;
            kcal = kcal == null ? null : roundNutrient(kcal * densityGPerMl);
            protein = protein == null ? null : roundNutrient(protein * densityGPerMl);
            carbs = carbs == null ? null : roundNutrient(carbs * densityGPerMl);
            fat = fat == null ? null : roundNutrient(fat * densityGPerMl);
            // Para líquidos con base 100 ml, cada porción en ml usa su volumen como cantidad en ml
            // y conserva los gramos oficiales de USDA.
            for (const p of normalizedPortions) {
                if (p.ml != null) p.basisAmount = p.ml;
                else p.basisAmount = roundNutrient(p.grams / densityGPerMl);
            }
            if (!normalizedPortions.some(p => Math.abs((p.ml ?? 0) - 240) < 5)) {
                normalizedPortions.unshift({
                    label: '1 vaso (240 ml)',
                    grams: roundNutrient(240 * densityGPerMl),
                    ml: 240,
                    basisAmount: 240,
                    unit: 'vaso',
                    amount: 1,
                    source: 'usda-fdc-density',
                });
            }
        } else {
            for (const p of normalizedPortions) p.basisAmount = p.grams;
        }

        const completeness = presentCount === 4 ? 'complete' : 'partial';
        const nameEs = curated?.nameEs ?? translateUsdaName(desc);
        const aliases = curated?.aliases ?? [];
        const preparation = curated?.preparation ?? inferPreparation(desc);
        const isGeneric = !/\b(fast foods|restaurant|mcdonald|wendy|burger king|taco bell|kfc|subway|campbell|kellogg|kraft|nabisco|pillsbury|quaker|nestle|gerber|babyfood|infant formula)\b/i.test(desc);
        const popularityRank = curated?.popularityRank
            ?? ((source === 'usda-foundation' ? 35 : 15) + (isGeneric ? 15 : 0) + (completeness === 'complete' ? 10 : -10));

        const { searchText, searchTokens } = buildSearchIndex({
            nameEs,
            aliases,
            nameOriginal: desc,
            preparation: preparation || '',
            category: category || '',
        });

        const item = {
            id: `${source}:${fdcId}`,
            source,
            sourceVersion,
            sourceLicense,
            externalId: String(fdcId),
            nameOriginal: desc.slice(0, 240),
            nameEs: nameEs.slice(0, 160),
            aliases,
            category: category ? category.slice(0, 120) : null,
            preparation: preparation ? preparation.slice(0, 80) : null,
            basisUnit,
            basisAmount: 100,
            kcal,
            protein,
            carbs,
            fat,
            completeness,
            portions: normalizedPortions,
            searchText,
            searchTokens,
            popularityRank,
            isMexicanCurated: Boolean(curated),
            referenceNote: curated?.referenceNote ?? null,
        };

        accepted.push(item);
        stats.accepted++;
        if (completeness === 'complete') stats.complete++;
        else stats.incomplete++;
        if (normalizedPortions.length > 0) stats.withPortions++;
    }

    return { items: accepted, stats };
}

export function buildLegacyCnfItems(legacyFoods = []) {
    return legacyFoods.map(food => {
        const externalId = String(food.foodKey).replace(/^cnf-2015:/, '');
        const aliases = String(food.aliases || '').split(/\s+/).filter(Boolean);
        const preparation = inferPreparation(food.name)
            ?? (/\bcocid[oa]s?\b/i.test(food.name) ? 'cocido'
                : /\bparrilla|asad[oa]\b/i.test(food.name) ? 'asado'
                    : /\bhorno\b/i.test(food.name) ? 'horneado'
                        : /\bsec[oa]\b/i.test(food.name) ? 'seco'
                            : /\btostad[oa]s?\b/i.test(food.name) ? 'tostado' : null);
        const { searchText, searchTokens } = buildSearchIndex({
            nameEs: food.name,
            aliases,
            nameOriginal: food.name,
            preparation: preparation || '',
        });
        return {
            id: food.foodKey,
            source: 'cnf-2015',
            sourceVersion: '2015',
            sourceLicense: 'OGL-Canada',
            externalId,
            nameOriginal: food.name,
            nameEs: food.name,
            aliases,
            category: 'Canadian Nutrient File (continuidad)',
            preparation,
            basisUnit: 'g',
            basisAmount: food.baseGrams ?? 100,
            kcal: food.kcal,
            protein: food.protein,
            carbs: food.carbs,
            fat: food.fat,
            completeness: 'complete',
            portions: [],
            searchText,
            searchTokens,
            popularityRank: 55,
            isMexicanCurated: false,
            referenceNote: 'Conservado del catálogo inicial Canadian Nutrient File 2015 para continuidad de registros previos.',
        };
    });
}
