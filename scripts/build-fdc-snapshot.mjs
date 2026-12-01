// Genera el snapshot determinista y auditable del catálogo nutricional a partir de
// descargas oficiales de USDA FoodData Central (Foundation Foods + SR Legacy, CC0 1.0)
// y los 30 alimentos heredados de Canadian Nutrient File 2015 (OGL-Canada).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadItemsFromUsdaFiles } from '../server/src/modules/diary/catalog/importer.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const argValue = flag => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : null;
};

const foundationPath = argValue('--foundation');
const srLegacyPath = argValue('--sr-legacy');
const foundationVersion = argValue('--foundation-version') || '2026-10-29';
const srLegacyVersion = argValue('--sr-legacy-version') || '2018-04';
const outPath = argValue('--out') || path.join(root, 'server/data/food-catalog-snapshot.json.gz');
const manifestPath = argValue('--manifest') || path.join(root, 'server/data/food-catalog-manifest.json');

if (!foundationPath || !srLegacyPath) {
    console.error('Uso: node scripts/build-fdc-snapshot.mjs --foundation <json> --sr-legacy <json>');
    process.exit(1);
}

const [foundationHash, srLegacyHash] = await Promise.all([
    readFile(foundationPath).then(buf => createHash('sha256').update(buf).digest('hex')),
    readFile(srLegacyPath).then(buf => createHash('sha256').update(buf).digest('hex')),
]);

const { items, datasets } = await loadItemsFromUsdaFiles({
    foundationPath,
    srLegacyPath,
    foundationVersion,
    srLegacyVersion,
    includeLegacyCnf: true,
});

const payload = {
    schemaVersion: 1,
    generatedFrom: {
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
    },
    datasets,
    totalItems: items.length,
    curatedMxCount: items.filter(i => i.isMexicanCurated).length,
    items,
};

const jsonBytes = Buffer.from(JSON.stringify(payload), 'utf8');
const gzBytes = gzipSync(jsonBytes, { level: 9 });
await mkdir(path.dirname(outPath), { recursive: true });
await writeFile(outPath, gzBytes);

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
};

await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(manifest, null, 2));
