// Aplicación atómica e idempotente de la migración aditiva del catálogo MX
// (202612010001_food_catalog) y siembra automática de los 8,232 alimentos
// verificables cuando la tabla está vacía o incompleta.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { digest, migrationFiles, readMigrationHistory } from '../src/services/migrationHistory.js';
import { importFoodCatalog } from '../src/modules/diary/catalog/importer.js';
import { operationalLog } from '../src/operations/telemetry.js';

export const FOOD_CATALOG_MIGRATION = '202612010001_food_catalog';
export const FOOD_CATALOG_CHECKSUM = 'd9c816fd7e320e68424828c014be1617fdcc8dcba1f32620824ae252d43a6ae8';

const migrationSqlPath = fileURLToPath(
    new URL(`../prisma/migrations/${FOOD_CATALOG_MIGRATION}/migration.sql`, import.meta.url),
);
const manifestPath = fileURLToPath(new URL('../data/food-catalog-manifest.json', import.meta.url));

function splitMigrationStatements(sql) {
    return sql
        .split(/;\s*(?:\r?\n|$)/)
        .map(statement => statement.trim())
        .filter(Boolean);
}

export async function ensureFoodCatalogMigration(prisma) {
    const files = await migrationFiles();
    const target = files.find(file => file.name === FOOD_CATALOG_MIGRATION);
    if (!target || target.checksum !== FOOD_CATALOG_CHECKSUM) {
        throw new Error('Food catalog migration artifact mismatch');
    }

    const history = await prisma.$transaction(async tx => {
        await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
        await tx.$executeRawUnsafe("SET LOCAL statement_timeout='5s'");
        await tx.$executeRawUnsafe("SET LOCAL lock_timeout='2s'");
        return readMigrationHistory(tx, { files });
    }, { isolationLevel: 'RepeatableRead', timeout: 10000 });

    if (!history.present) return { applied: false, reason: 'history_missing' };
    if (history.pending.length === 0) return { applied: false, reason: 'already_applied' };
    if (history.pending.length !== 1 || history.pending[0] !== FOOD_CATALOG_MIGRATION) {
        return { applied: false, reason: 'other_migrations_pending', pending: history.pending };
    }

    const rawBytes = await readFile(migrationSqlPath);
    if (digest(rawBytes) !== FOOD_CATALOG_CHECKSUM) {
        throw new Error('Food catalog migration checksum mismatch');
    }
    const statements = splitMigrationStatements(rawBytes.toString('utf8'));
    if (statements.length !== 8) {
        throw new Error('Unexpected food catalog migration statement count');
    }

    const started = performance.now();
    const result = await prisma.$transaction(async tx => {
        await tx.$executeRawUnsafe("SET LOCAL lock_timeout='5s'");
        await tx.$executeRawUnsafe("SET LOCAL statement_timeout='25s'");
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended('nexlift:food-catalog:20261201', 0))::text AS locked`;
        const [already] = await tx.$queryRaw`
            SELECT EXISTS (
                SELECT 1 FROM public._prisma_migrations
                WHERE migration_name = ${FOOD_CATALOG_MIGRATION}
                  AND finished_at IS NOT NULL
                  AND rolled_back_at IS NULL
            ) AS present`;
        if (already?.present) return { applied: false, reason: 'already_applied_concurrent' };

        await tx.$executeRawUnsafe('SET LOCAL search_path=public,pg_catalog');
        for (const statement of statements) {
            await tx.$executeRawUnsafe(statement);
        }
        await tx.$executeRawUnsafe('SET LOCAL search_path=pg_catalog');
        await tx.$executeRaw`
            INSERT INTO public._prisma_migrations (
                id, checksum, finished_at, migration_name, started_at, applied_steps_count
            ) VALUES (
                gen_random_uuid()::text,
                ${target.checksum},
                CURRENT_TIMESTAMP,
                ${FOOD_CATALOG_MIGRATION},
                CURRENT_TIMESTAMP,
                1
            )`;
        return { applied: true };
    }, { timeout: 30000 });

    if (result.applied) {
        operationalLog({
            event: 'food_catalog_migration_applied',
            category: 'lifecycle',
            module: 'diary_catalog',
            durationMs: performance.now() - started,
        });
    }
    return result;
}

export async function ensureFoodCatalogSeeded(prisma) {
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    const expectedCount = Number(manifest.totalItems) || 0;
    const existing = await prisma.foodCatalogItem.count();
    let upToDate = expectedCount > 0 && existing >= expectedCount;
    const sentinels = Array.isArray(manifest.sentinels) ? manifest.sentinels : [];
    if (upToDate && sentinels.length > 0) {
        const rows = await prisma.foodCatalogItem.findMany({
            where: { id: { in: sentinels.map(s => s.id) } },
            select: { id: true, nameEs: true, portions: true },
        });
        const byId = new Map(rows.map(row => [row.id, row]));
        upToDate = sentinels.every(s => {
            const row = byId.get(s.id);
            const firstLabel = Array.isArray(row?.portions) ? (row.portions[0]?.label ?? null) : null;
            return row && row.nameEs === s.nameEs && firstLabel === (s.firstPortionLabel ?? null);
        });
    }
    if (upToDate) {
        return { seeded: false, count: existing };
    }
    const started = performance.now();
    const summary = await importFoodCatalog(prisma);
    operationalLog({
        event: 'food_catalog_seeded',
        category: 'lifecycle',
        module: 'diary_catalog',
        count: summary.finalCount,
        durationMs: performance.now() - started,
    });
    return {
        seeded: true,
        count: summary.finalCount,
        created: summary.created,
        updated: summary.updated,
    };
}
