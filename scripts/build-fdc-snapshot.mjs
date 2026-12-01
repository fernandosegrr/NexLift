// Genera el snapshot determinista y auditable del catálogo nutricional a partir de
// descargas oficiales de USDA FoodData Central (Foundation Foods + SR Legacy, CC0 1.0)
// y los 30 alimentos heredados de Canadian Nutrient File 2015 (OGL-Canada).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadItemsFromUsdaFiles } from '../server/src/modules/diary/catalog/importer.js';
import { buildSearchIndex } from '../server/src/modules/diary/catalog/normalize.js';
import { inferPreparation, MX_CURATED_BY_FDC_ID, translatePortionLabel, translateUsdaName } from '../server/src/modules/diary/catalog/mxTaxonomy.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const argValue = flag => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : null;
};

const fromSnapshot = argValue('--from-snapshot');
const foundationPath = argValue('--foundation');
const srLegacyPath = argValue('--sr-legacy');
const foundationVersion = argValue('--foundation-version') || '2026-10-29';
const srLegacyVersion = argValue('--sr-legacy-version') || '2018-04';
const outPath = argValue('--out') || path.join(root, 'server/data/food-catalog-snapshot.json.gz');
const manifestPath = argValue('--manifest') || path.join(root, 'server/data/food-catalog-manifest.json');

if (!fromSnapshot && (!foundationPath || !srLegacyPath)) {
    console.error('Uso: node scripts/build-fdc-snapshot.mjs --foundation <json> --sr-legacy <json> | --from-snapshot <gz>');
    process.exit(1);
}

let items;
let datasets;
let generatedFrom;

if (fromSnapshot) {
    const prevRaw = await readFile(fromSnapshot);
    const prev = JSON.parse((fromSnapshot.endsWith('.gz') ? gunzipSync(prevRaw) : prevRaw).toString('utf8'));
    generatedFrom = prev.generatedFrom;
    datasets = prev.datasets;
    items = prev.items.map(item => {
        if (item.source === 'cnf-2015') return item;
        const curated = MX_CURATED_BY_FDC_ID.get(Number(item.externalId)) ?? null;
        const nameEs = curated?.nameEs ?? translateUsdaName(item.nameOriginal);
        const aliases = curated?.aliases ?? [];
        const preparation = curated?.preparation ?? inferPreparation(item.nameOriginal) ?? item.preparation ?? null;
        const portions = (item.portions ?? []).map(portion => ({
            ...portion,
            label: translatePortionLabel(portion.amount, portion.unit, portion.grams, portion.ml ?? null),
        }));
        const { searchText, searchTokens } = buildSearchIndex({
            nameEs,
            aliases,
            nameOriginal: item.nameOriginal,
            preparation: preparation ?? '',
            category: item.category ?? '',
        });
        return {
            ...item,
            nameEs,
            aliases,
            preparation,
            portions,
            searchText,
            searchTokens,
            popularityRank: curated?.popularityRank ?? (item.source === 'usda-foundation' ? 30 : 10),
            isMexicanCurated: Boolean(curated),
            referenceNote: curated?.referenceNote ?? item.referenceNote ?? null,
        };
    });
} else {
    const [foundationHash, srLegacyHash] = await Promise.all([
        readFile(foundationPath).then(buf => createHash('sha256').update(buf).digest('hex')),
        readFile(srLegacyPath).then(buf => createHash('sha256').update(buf).digest('hex')),
    ]);
    ({ items, datasets } = await loadItemsFromUsdaFiles({
        foundationPath,
        srLegacyPath,
        foundationVersion,
        srLegacyVersion,
        includeLegacyCnf: true,
    }));
    generatedFrom = {
        usdaFoundation: {
            url: `https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_foundation_food_json_${foundationVersion}.zip`,
            version: foundationVersion,
            license: 'CC0-1.0 (Public Domain)',
            sha256: foundationHash,
        },
        usdaSrLegacy: {
            url: `https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_json_${srLegacyVersion}.zip`,
            version: srLegacyVersion,
            license: 'CC0-1.0 (Public Domain)',
            sha256: srLegacyHash,
        },
        cnf2015: {
            url: 'https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/canadian-nutrient-file-2015-download-files.html',
            version: '2015',
            license: 'Open Government Licence – Canada',
        },
    };
}

const payload = {
    schemaVersion: 2,
    generatedFrom,
    datasets,
    totalItems: items.length,
    curatedMxCount: items.filter(i => i.isMexicanCurated).length,
    items,
};

const jsonBytes = Buffer.from(JSON.stringify(payload), 'utf8');
const gzBytes = gzipSync(jsonBytes, { level: 9 });
await mkdir(path.dirname(outPath), { recursive: true });
await writeFile(outPath, gzBytes);

const sentinelIds = ['usda-sr-legacy:170707', 'usda-sr-legacy:170457', 'usda-sr-legacy:172713'];
const sentinels = sentinelIds
    .map(id => items.find(item => item.id === id))
    .filter(Boolean)
    .map(item => ({
        id: item.id,
        nameEs: item.nameEs,
        firstPortionLabel: item.portions?.[0]?.label ?? null,
    }));

const manifest = {
    schemaVersion: payload.schemaVersion,
    snapshotFile: path.relative(root, outPath).replaceAll('\\', '/'),
    snapshotSha256: createHash('sha256').update(gzBytes).digest('hex'),
    snapshotBytes: gzBytes.length,
    uncompressedBytes: jsonBytes.length,
    generatedFrom: payload.generatedFrom,
    datasets,
    totalItems: payload.totalItems,
    curatedMxCount: payload.curatedMxCount,
    incompleteCount: items.filter(i => i.completeness === 'partial').length,
    liquidBasisMlCount: items.filter(i => i.basisUnit === 'ml').length,
    sentinels,
};

await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(manifest, null, 2));
