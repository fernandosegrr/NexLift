// Generates the one-time persistent expansion, separate from the disposable Prisma job.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { migrationFiles } from '../src/services/migrationHistory.js';
import { expectedReleaseCatalog } from './releaseGate.js';

const reviewed = [
    ['202611300001_diary', 'ecc0c8e0a3c9fc78614d47a10e83b77dbd8af2cdfe52c039847ffc757564473f'],
    ['202611300002_diary_activity_quick', 'f919796a10bbd05cbc22b20221ed8d5f39752880a0ee96a00f39eb875654bedb'],
    ['202612010001_food_catalog', 'd9c816fd7e320e68424828c014be1617fdcc8dcba1f32620824ae252d43a6ae8'],
];
const literal = value => `'${value.replaceAll("'", "''")}'`;
const read = async relative => (await readFile(new URL(relative, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
const sha256 = value => createHash('sha256').update(value).digest('hex');

// Match jsonb::text for catalog values. PostgreSQL orders object keys by
// UTF-8 byte length first. Section hashes sort the row hashes independently.
function postgresJson(value) {
    if (Array.isArray(value)) return `[${value.map(postgresJson).join(', ')}]`;
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    const keys = Object.keys(value).sort((a, b) => Buffer.byteLength(a) - Buffer.byteLength(b) || Buffer.compare(Buffer.from(a), Buffer.from(b)));
    return `{${keys.map(key => `${JSON.stringify(key)}: ${postgresJson(value[key])}`).join(', ')}}`;
}

function assertCatalog(query, expected, message) {
    const hashes = Object.fromEntries(Object.entries(expected).map(([name, items]) =>
        [name, sha256(items.map(item => sha256(postgresJson(item))).sort().join(''))]));
    return `DO $nexlift$ DECLARE actual jsonb; expected jsonb := ${literal(JSON.stringify(hashes))}; BEGIN
        SELECT x.jsonb_build_object INTO STRICT actual FROM (${query}) x;
        IF EXISTS (SELECT 1 FROM jsonb_each(actual) AS section(name, items) WHERE
            (SELECT encode(sha256(convert_to(coalesce(string_agg(hash, '' ORDER BY hash COLLATE "C"), ''), 'UTF8')), 'hex')
             FROM (SELECT encode(sha256(convert_to(item::text, 'UTF8')), 'hex') AS hash FROM jsonb_array_elements(section.items) AS item
                   WHERE item->>'table' IS DISTINCT FROM '_prisma_migrations'
                     AND (section.name <> 'tables' OR item->>'name' IS DISTINCT FROM '_prisma_migrations')) AS rows)
            IS DISTINCT FROM expected->>section.name
        ) THEN RAISE EXCEPTION '${message}'; END IF;
    END $nexlift$;`;
}

function fingerprint(tables) {
    const entries = tables.map(name => {
        if (!/^[A-Za-z]+$/.test(name)) throw new Error('Unexpected business table');
        const row = name === 'WorkoutLog' ? `(to_jsonb(t) - 'durationMin')::text` : 'to_jsonb(t)::text';
        return rowDigest(`public."${name}"`, row);
    });
    entries.push(rowDigest('nexlift_operations."IdempotencyRecord"', 'to_jsonb(t)::text'));
    entries.push(rowDigest('public._prisma_migrations', 'to_jsonb(t)::text',
        `WHERE t.migration_name NOT IN (${reviewed.map(([name]) => literal(name)).join(', ')})`));
    return `md5(concat(${entries.join(',\n')}))`;
}

function rowDigest(table, row, filter = '') {
    return `(SELECT md5(coalesce(string_agg(hash, '' ORDER BY hash), '')) FROM (SELECT md5(${row}) AS hash FROM ${table} t ${filter}) s)`;
}

export async function diaryUpgradePlan() {
    const files = await migrationFiles();
    if (files.length !== 7 || !reviewed.every(([name, checksum], i) => files[4 + i].name === name && files[4 + i].checksum === checksum)) {
        throw new Error('Only the three reviewed Diario and food catalog migrations are supported');
    }
    const original = JSON.parse(await read('./coach-catalog.json')).catalog;
    const current = await expectedReleaseCatalog();
    if (current.tables.length !== original.tables.length + 6) throw new Error('Food catalog Prisma client required');
    const operations = JSON.parse(await read('./operations-catalog.json'));
    const source = await read('../audit/postgresql/catalog.sql');
    const catalogQuery = source.slice(source.indexOf('WITH tables AS'), source.lastIndexOf('COMMIT;')).trim().replace(/;$/, '');
    const opsQuery = catalogQuery.replaceAll("n.nspname = 'public'", "n.nspname = 'nexlift_operations'")
        .replaceAll("n.nspname='public'", "n.nspname='nexlift_operations'");
    const [guarded, quick, foodCatalog] = await Promise.all(reviewed.map(([name]) => read(`../prisma/migrations/${name}/migration.sql`)));
    // Separate reviewed entrypoint, like coach-upgrade. Original files and their rehearsal guards stay intact.
    const diary = guarded.slice(guarded.indexOf('CREATE TABLE "DiaryDay"'), guarded.lastIndexOf('COMMIT;')).trim();
    const names = original.tables.map(table => table.name);
    const locks = names.map(name => `public."${name}"`).concat(['nexlift_operations."IdempotencyRecord"', 'public._prisma_migrations']);
    const rows = selected => literal(JSON.stringify(selected.map(file => [file.name, file.checksum])));
    const historic = rows(files.slice(0, 4));
    const complete = rows(files);
    const digest = fingerprint(names);
    return `\\set ON_ERROR_STOP on
BEGIN;
SET LOCAL search_path=pg_catalog;
SET LOCAL TIME ZONE 'UTC';
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='30s';
SET LOCAL standard_conforming_strings=on;
SELECT set_config('nexlift.diary_upgrade_identity', :'target_identity', true) AS checked_identity,
       set_config('nexlift.diary_upgrade_major', :'target_major', true) AS checked_major \\gset
DO $nexlift$ BEGIN
    IF current_database() <> 'demo' OR
       (SELECT md5(system_identifier::text || ':' || oid::text) FROM pg_control_system(), pg_database WHERE datname=current_database())
            IS DISTINCT FROM current_setting('nexlift.diary_upgrade_identity') OR
       (current_setting('server_version_num')::int / 10000)::text IS DISTINCT FROM current_setting('nexlift.diary_upgrade_major') OR
       current_user IS DISTINCT FROM (SELECT pg_get_userbyid(relowner) FROM pg_class WHERE oid='public."WorkoutLog"'::regclass)
    THEN RAISE EXCEPTION 'Diario target identity or role rejected'; END IF;
    IF NOT pg_try_advisory_xact_lock(hashtextextended('nexlift:diary:20261130', 0))
    THEN RAISE EXCEPTION 'Diario migration already active'; END IF;
END $nexlift$;
LOCK TABLE ${locks.join(', ')} IN SHARE ROW EXCLUSIVE MODE;
DO $nexlift$ BEGIN
    IF (SELECT count(*) FROM public._prisma_migrations) NOT IN (4, 7) OR
       EXISTS(SELECT 1 FROM public._prisma_migrations WHERE finished_at IS NULL OR rolled_back_at IS NOT NULL OR coalesce(logs, '') <> '') OR
       (SELECT jsonb_agg(jsonb_build_array(migration_name, checksum) ORDER BY migration_name COLLATE "C") FROM public._prisma_migrations)
          NOT IN (${historic}::jsonb, ${complete}::jsonb)
    THEN RAISE EXCEPTION 'Diario migration history rejected'; END IF;
END $nexlift$;
${assertCatalog(opsQuery, operations, 'Operation journal schema incompatible')}
SELECT count(*)=4 AS diary_pending FROM public._prisma_migrations \\gset
\\if :diary_pending
${assertCatalog(catalogQuery, original, 'Pre-Diario catalog mismatch')}
SELECT set_config('nexlift.diary_upgrade_fingerprint', ${digest}, true) \\gset
SET LOCAL search_path=public,pg_catalog;
${diary}
${quick}
${foodCatalog}
SET LOCAL search_path=pg_catalog;
INSERT INTO public._prisma_migrations(id, checksum, finished_at, migration_name, started_at, applied_steps_count) VALUES
${reviewed.map(([name, checksum]) => `  (gen_random_uuid()::text, ${literal(checksum)}, CURRENT_TIMESTAMP, ${literal(name)}, CURRENT_TIMESTAMP, 1)`).join(',\n')};
DO $nexlift$ BEGIN
    IF ${digest} IS DISTINCT FROM current_setting('nexlift.diary_upgrade_fingerprint')
    THEN RAISE EXCEPTION 'Pre-existing records changed'; END IF;
END $nexlift$;
\\endif
${assertCatalog(catalogQuery, current, 'Food catalog release mismatch')}
COMMIT;
SELECT 'NEXLIFT_DIARY_UPGRADE_READY pending_before=' || :'diary_pending';
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    process.stdout.write(await diaryUpgradePlan());
}
