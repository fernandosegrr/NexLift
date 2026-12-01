// Importador reproducible e idempotente de catálogo nutricional en PostgreSQL.
// Soporta el snapshot versionado (.json.gz) o descargas directas JSON de USDA FDC.

import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { foods as legacyCnfFoods } from '../../../generated/diaryCatalog.cjs';
import { buildLegacyCnfItems, parseUsdaDataset } from './parseUsda.js';

export const DEFAULT_SNAPSHOT_PATH = fileURLToPath(new URL('../../../../data/food-catalog-snapshot.json.gz', import.meta.url));

function canonicalJson(value) {
    return JSON.stringify(value, (_key, val) => (
        val && !Array.isArray(val) && typeof val === 'object'
            ? Object.fromEntries(Object.keys(val).sort().map(k => [k, val[k]]))
            : val
    ));
}

function itemFingerprint(item) {
    return createHash('sha256').update(canonicalJson({
        id: item.id,
        source: item.source,
        sourceVersion: item.sourceVersion,
        sourceLicense: item.sourceLicense,
        externalId: item.externalId,
        nameOriginal: item.nameOriginal,
        nameEs: item.nameEs,
        aliases: item.aliases,
        category: item.category ?? null,
        preparation: item.preparation ?? null,
        basisUnit: item.basisUnit,
        basisAmount: item.basisAmount,
        kcal: item.kcal ?? null,
        protein: item.protein ?? null,
        carbs: item.carbs ?? null,
        fat: item.fat ?? null,
        completeness: item.completeness,
        portions: item.portions ?? [],
        searchText: item.searchText,
        searchTokens: item.searchTokens ?? [],
        popularityRank: item.popularityRank ?? 0,
        isMexicanCurated: Boolean(item.isMexicanCurated),
        referenceNote: item.referenceNote ?? null,
    })).digest('hex');
}

export async function loadSnapshotPayload(snapshotPath = DEFAULT_SNAPSHOT_PATH) {
    const raw = await readFile(snapshotPath);
    const text = snapshotPath.endsWith('.gz') ? gunzipSync(raw).toString('utf8') : raw.toString('utf8');
    return JSON.parse(text);
}

export async function loadItemsFromUsdaFiles({ foundationPath, srLegacyPath, foundationVersion = '2026-10-29', srLegacyVersion = '2018-04', includeLegacyCnf = true }) {
    const datasets = [];
    const items = [];
    if (foundationPath) {
        const parsedJson = JSON.parse(await readFile(foundationPath, 'utf8'));
        const { items: fItems, stats } = parseUsdaDataset({
            foods: parsedJson.FoundationFoods ?? [],
            source: 'usda-foundation',
            sourceVersion: foundationVersion,
            sourceLicense: 'CC0-1.0',
        });
        items.push(...fItems);
        datasets.push(stats);
    }
    if (srLegacyPath) {
        const parsedJson = JSON.parse(await readFile(srLegacyPath, 'utf8'));
        const { items: srItems, stats } = parseUsdaDataset({
            foods: parsedJson.SRLegacyFoods ?? [],
            source: 'usda-sr-legacy',
            sourceVersion: srLegacyVersion,
            sourceLicense: 'CC0-1.0',
        });
        items.push(...srItems);
        datasets.push(stats);
    }
    if (includeLegacyCnf) {
        const cnf = buildLegacyCnfItems(legacyCnfFoods);
        items.push(...cnf);
        datasets.push({
            source: 'cnf-2015',
            sourceVersion: '2015',
            sourceLicense: 'OGL-Canada',
            totalInput: cnf.length,
            accepted: cnf.length,
            complete: cnf.length,
            incomplete: 0,
            skipped: 0,
            skipReasons: {},
        });
    }
    return { items, datasets };
}

export async function importFoodCatalog(prisma, { snapshotPath = DEFAULT_SNAPSHOT_PATH, items: directItems = null, datasets: directDatasets = null, batchSize = 250 } = {}) {
    let items = directItems;
    let datasets = directDatasets;
    if (!items) {
        const payload = await loadSnapshotPayload(snapshotPath);
        items = payload.items;
        datasets = payload.datasets ?? [];
    }

    // Deduplicación defensiva por clave estable (source, externalId)
    const uniqueById = new Map();
    let duplicateInputs = 0;
    for (const item of items) {
        if (uniqueById.has(item.id)) {
            duplicateInputs++;
            continue;
        }
        uniqueById.set(item.id, item);
    }
    const deduped = Array.from(uniqueById.values());

    // Leer huellas actuales para reportar exactamente created / updated / unchanged
    const existingRows = await prisma.foodCatalogItem.findMany();
    const existingById = new Map(existingRows.map(row => [row.id, itemFingerprint(row)]));

    let created = 0;
    let updated = 0;
    let unchanged = 0;
    const toCreate = [];
    const toUpdate = [];

    const toRowData = row => ({
        id: row.id,
        source: row.source,
        sourceVersion: row.sourceVersion,
        sourceLicense: row.sourceLicense,
        externalId: row.externalId,
        nameOriginal: row.nameOriginal,
        nameEs: row.nameEs,
        aliases: row.aliases ?? [],
        category: row.category ?? null,
        preparation: row.preparation ?? null,
        basisUnit: row.basisUnit ?? 'g',
        basisAmount: row.basisAmount ?? 100,
        kcal: row.kcal ?? null,
        protein: row.protein ?? null,
        carbs: row.carbs ?? null,
        fat: row.fat ?? null,
        completeness: row.completeness ?? 'complete',
        portions: row.portions ?? [],
        searchText: row.searchText,
        searchTokens: row.searchTokens ?? [],
        popularityRank: row.popularityRank ?? 0,
        isMexicanCurated: Boolean(row.isMexicanCurated),
        referenceNote: row.referenceNote ?? null,
    });

    for (const item of deduped) {
        const fp = itemFingerprint(item);
        const prev = existingById.get(item.id);
        if (!prev) {
            created++;
            toCreate.push(toRowData(item));
        } else if (prev !== fp) {
            updated++;
            toUpdate.push(toRowData(item));
        } else {
            unchanged++;
        }
    }

    // Inserción masiva rápida en lotes para registros nuevos
    for (let i = 0; i < toCreate.length; i += Math.max(batchSize, 500)) {
        const slice = toCreate.slice(i, i + Math.max(batchSize, 500));
        await prisma.foodCatalogItem.createMany({ data: slice, skipDuplicates: true });
    }

    // Actualización idempotente solo para registros modificados
    for (let i = 0; i < toUpdate.length; i += batchSize) {
        const slice = toUpdate.slice(i, i + batchSize);
        await prisma.$transaction(async tx => {
            for (const row of slice) {
                const { id, ...data } = row;
                await tx.foodCatalogItem.upsert({ where: { id }, create: row, update: data });
            }
        }, { timeout: 60000 });
    }

    const finalCount = await prisma.foodCatalogItem.count();
    const grouped = await prisma.foodCatalogItem.groupBy({
        by: ['source', 'completeness'],
        _count: { _all: true },
    });
    const bySource = {};
    for (const row of grouped) {
        bySource[row.source] ??= { total: 0, complete: 0, partial: 0 };
        bySource[row.source].total += row._count._all;
        bySource[row.source][row.completeness] = row._count._all;
    }

    return {
        ok: true,
        duplicateInputs,
        processed: deduped.length,
        created,
        updated,
        unchanged,
        finalCount,
        bySource,
        datasets,
    };
}
