// Búsqueda indexada y paginada en PostgreSQL sobre FoodCatalogItem.
// Usa índice GIN sobre "searchTokens", normalización sin acentos y plurales MX,
// y ranking determinista que prioriza coincidencias exactas y sinónimos revisados.

import { foldText, normalizeQueryTokens } from './normalize.js';

const SOURCE_LABELS = {
    'usda-foundation': 'USDA Foundation Foods',
    'usda-sr-legacy': 'USDA SR Legacy',
    'cnf-2015': 'Canadian Nutrient File 2015',
    'open-food-facts': 'Open Food Facts',
};

const SOURCE_URLS = {
    'usda-foundation': 'https://fdc.nal.usda.gov/download-datasets/',
    'usda-sr-legacy': 'https://fdc.nal.usda.gov/download-datasets/',
    'cnf-2015': 'https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/canadian-nutrient-file-2015-download-files.html',
    'open-food-facts': 'https://world.openfoodfacts.org/',
};

export function presentCatalogFood(row) {
    const missingNutrients = ['kcal', 'protein', 'carbs', 'fat'].filter(key => row[key] == null);
    return {
        foodKey: row.id,
        source: row.source,
        sourceLabel: SOURCE_LABELS[row.source] ?? row.source,
        sourceVersion: row.sourceVersion,
        sourceLicense: row.sourceLicense,
        sourceUrl: SOURCE_URLS[row.source] ?? null,
        externalId: row.externalId,
        name: row.nameEs,
        nameEs: row.nameEs,
        nameOriginal: row.nameOriginal,
        aliases: row.aliases ?? [],
        category: row.category ?? null,
        preparation: row.preparation ?? null,
        basisUnit: row.basisUnit ?? 'g',
        baseGrams: row.basisAmount ?? 100,
        basisAmount: row.basisAmount ?? 100,
        kcal: row.kcal,
        protein: row.protein,
        carbs: row.carbs,
        fat: row.fat,
        completeness: row.completeness,
        missingNutrients,
        portions: Array.isArray(row.portions) ? row.portions : [],
        isMexicanCurated: Boolean(row.isMexicanCurated),
        referenceNote: row.referenceNote ?? null,
    };
}

const US_BRAND_OR_INSTITUTIONAL_RE = /^(?:mcdonald|wendy|burger king|kfc|taco bell|denny|applebee|t\.g\.i\.|school lunch|babyfood|infant formula|hot pockets|digiorno|pepperidge farm|rudi's|udi's|van's|martha white|george weston|interstate brands|on the border|sage valley|campbell|kellogg|general mills|quaker|kraft|nestle|nabisco|pillsbury|hormel|oscar mayer|archway|keebler|post,|gerber)/i;

function scoreCandidate(row, foldedQuery, tokens) {
    let score = row.popularityRank ?? 0;
    const nameFold = foldText(row.nameEs);
    const aliasFolds = (row.aliases ?? []).map(foldText);
    const origFold = foldText(row.nameOriginal);

    if (foldedQuery) {
        if (nameFold === foldedQuery) score += 1400;
        else if (row.isMexicanCurated && aliasFolds.some(a => a === foldedQuery)) score += 1420;
        else if (aliasFolds.some(a => a === foldedQuery)) score += 1250;
        else if (nameFold.startsWith(foldedQuery)) score += 900;
        else if (aliasFolds.some(a => a.startsWith(foldedQuery))) score += 800;
        else if (nameFold.includes(foldedQuery)) score += 550;
        else if (aliasFolds.some(a => a.includes(foldedQuery))) score += 480;
        else if (origFold.includes(foldedQuery)) score += 220;

        if (tokens.length > 0) {
            const nameAndAlias = `${nameFold} ${aliasFolds.join(' ')}`;
            const allInEs = tokens.every(t => nameAndAlias.includes(t));
            if (allInEs) score += 320;
        }
    }

    if (row.isMexicanCurated) score += 260;
    if (row.completeness === 'complete') score += 140;
    if (row.source === 'usda-foundation') score += 40;
    if (row.source === 'cnf-2015') score -= 30;
    // Baja prioridad a marcas/fórmulas institucionales de EE. UU. salvo cuando el usuario busca esa marca
    if (!row.isMexicanCurated && US_BRAND_OR_INSTITUTIONAL_RE.test(row.nameOriginal)) {
        const brandPrefix = foldText(row.nameOriginal.split(',')[0]);
        if (!foldedQuery || !brandPrefix || !foldedQuery.includes(brandPrefix.split(' ')[0])) {
            score -= 180;
        }
    }
    return score;
}

export async function searchFoodCatalog(prisma, { q = '', limit = 20, offset = 0, preparation = '', source = '' } = {}) {
    const safeLimit = Math.max(1, Math.min(50, Number.isInteger(Number(limit)) ? Number(limit) : 20));
    const safeOffset = Math.max(0, Number.isInteger(Number(offset)) ? Number(offset) : 0);
    const folded = foldText(q);
    const tokens = normalizeQueryTokens(q);
    const prepFold = foldText(preparation);

    const where = {};
    if (source && ['usda-foundation', 'usda-sr-legacy', 'cnf-2015'].includes(source)) where.source = source;
    if (prepFold) where.preparation = { contains: prepFold, mode: 'insensitive' };

    if (!folded) {
        // Sin texto de búsqueda: devolver los básicos curados de México más frecuentes, paginados
        const curatedWhere = { ...where, isMexicanCurated: true };
        const [total, rows] = await Promise.all([
            prisma.foodCatalogItem.count({ where: curatedWhere }),
            prisma.foodCatalogItem.findMany({
                where: curatedWhere,
                orderBy: [{ popularityRank: 'desc' }, { nameEs: 'asc' }],
                skip: safeOffset,
                take: safeLimit,
            }),
        ]);
        return {
            query: '',
            items: rows.map(presentCatalogFood),
            total,
            limit: safeLimit,
            offset: safeOffset,
            hasMore: safeOffset + rows.length < total,
        };
    }

    // 1. Consulta indexada vía índice GIN sobre "searchTokens"
    const ginWhere = {
        ...where,
        ...(tokens.length ? { searchTokens: { hasEvery: tokens } } : { searchText: { contains: folded } }),
    };

    const total = await prisma.foodCatalogItem.count({ where: ginWhere });
    // Traemos una ventana acotada ordenada por prioridad editorial para aplicar ranking fino
    const windowSize = Math.min(250, Math.max(safeOffset + safeLimit + 60, 120));
    let candidates = total > 0
        ? await prisma.foodCatalogItem.findMany({
            where: ginWhere,
            orderBy: [{ isMexicanCurated: 'desc' }, { popularityRank: 'desc' }, { id: 'asc' }],
            take: windowSize,
        })
        : [];

    // 2. Fallback acotado por subcadena en searchText cuando los tokens no empatan por completo
    let effectiveTotal = total;
    if (candidates.length === 0 && folded.length >= 3) {
        const subWhere = { ...where, searchText: { contains: folded } };
        effectiveTotal = await prisma.foodCatalogItem.count({ where: subWhere });
        if (effectiveTotal > 0) {
            candidates = await prisma.foodCatalogItem.findMany({
                where: subWhere,
                orderBy: [{ isMexicanCurated: 'desc' }, { popularityRank: 'desc' }, { id: 'asc' }],
                take: windowSize,
            });
        }
    }

    const ranked = candidates
        .map(row => ({ row, score: scoreCandidate(row, folded, tokens) }))
        .sort((a, b) => b.score - a.score || a.row.nameEs.localeCompare(b.row.nameEs, 'es-MX'))
        .slice(safeOffset, safeOffset + safeLimit)
        .map(entry => presentCatalogFood(entry.row));

    return {
        query: q.trim(),
        items: ranked,
        total: effectiveTotal,
        limit: safeLimit,
        offset: safeOffset,
        hasMore: safeOffset + ranked.length < effectiveTotal,
    };
}

export async function getCatalogFoodByKey(prisma, foodKey) {
    if (typeof foodKey !== 'string' || !foodKey.trim() || foodKey.length > 80) return null;
    const row = await prisma.foodCatalogItem.findUnique({ where: { id: foodKey.trim() } });
    return row ? presentCatalogFood(row) : null;
}

export async function resolveScannerMatches(prisma, items = []) {
    const resolved = [];
    for (const item of items) {
        const prep = item.preparation ? foldText(item.preparation) : '';
        const baseQuery = item.name;
        let result = await searchFoodCatalog(prisma, {
            q: prep ? `${baseQuery} ${prep}` : baseQuery,
            limit: 5,
            offset: 0,
        });
        if (!result.items.length && prep) {
            result = await searchFoodCatalog(prisma, { q: baseQuery, limit: 5, offset: 0 });
        }
        const completeMatches = result.items.filter(food => food.completeness === 'complete');
        const matches = completeMatches.length ? completeMatches : result.items;
        const baseFold = foldText(baseQuery);
        const fullFold = foldText(prep ? `${baseQuery} ${prep}` : baseQuery);
        const top = matches[0];
        const exactMatch = Boolean(
            top && (
                foldText(top.nameEs) === baseFold ||
                foldText(top.nameEs) === fullFold ||
                (top.isMexicanCurated && (top.aliases ?? []).some(alias => {
                    const a = foldText(alias);
                    return a === baseFold || a === fullFold;
                }))
            )
        );
        resolved.push({
            ...item,
            matches: matches.slice(0, 5),
            suggestedFood: matches.length === 1 || exactMatch ? top : null,
        });
    }
    return resolved;
}
