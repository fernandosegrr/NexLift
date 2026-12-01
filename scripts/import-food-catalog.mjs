// CLI idempotente para importar el catálogo de alimentos en PostgreSQL.
// Nunca lee .env operativo implícitamente: exige DATABASE_URL o NEXLIFT_CATALOG_DATABASE_URL.
import { createRequire } from 'node:module';
import { DEFAULT_SNAPSHOT_PATH, importFoodCatalog, loadItemsFromUsdaFiles } from '../server/src/modules/diary/catalog/importer.js';

const serverRequire = createRequire(new URL('../server/package.json', import.meta.url));
const { PrismaClient } = serverRequire('@prisma/client');

const args = process.argv.slice(2);
const argValue = flag => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : null;
};

const databaseUrl = process.env.NEXLIFT_CATALOG_DATABASE_URL || process.env.DATABASE_URL;
if (!databaseUrl) {
    console.error('Define NEXLIFT_CATALOG_DATABASE_URL o DATABASE_URL de una base autorizada antes de importar.');
    process.exit(1);
}

const snapshotPath = argValue('--snapshot') || DEFAULT_SNAPSHOT_PATH;
const foundationPath = argValue('--foundation');
const srLegacyPath = argValue('--sr-legacy');

const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
try {
    let report;
    if (foundationPath || srLegacyPath) {
        const { items, datasets } = await loadItemsFromUsdaFiles({ foundationPath, srLegacyPath, includeLegacyCnf: true });
        report = await importFoodCatalog(prisma, { items, datasets });
    } else {
        report = await importFoodCatalog(prisma, { snapshotPath });
    }
    console.log(JSON.stringify(report, null, 2));
} finally {
    await prisma.$disconnect();
}
