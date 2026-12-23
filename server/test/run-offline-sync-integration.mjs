// Un clúster PostgreSQL nuevo en la carpeta temporal, con las migraciones reales.
// No acepta argumentos, no lee .env ni hereda DATABASE_URL y se borra al final.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, mkdirSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { cleanEnvironment, pgExecutable } from '../audit/postgresql/audit-tools.mjs';

assert.equal(process.argv.length, 2, 'No external arguments accepted');
const serverDir = fileURLToPath(new URL('../', import.meta.url));
const probe = net.createServer();
await new Promise((resolve, reject) => { probe.once('error', reject); probe.listen(0, '127.0.0.1', resolve); });
const port = String(probe.address().port);
await new Promise(resolve => probe.close(resolve));

const tempRoot = realpathSync(tmpdir());
const root = mkdtempSync(path.join(tempRoot, 'nexlift-offline-sync-'));
const data = path.join(root, 'data');
const user = 'nexlift_sync_test';
const database = `nexlift_ops_test_phase6_${randomUUID().replaceAll('-', '')}`;
const marker = `NEXLIFT_PHASE31_DISPOSABLE:${randomUUID()}`;
const env = { ...cleanEnvironment(), NODE_ENV: 'test', OPENAI_API_KEY: '', PRISMA_HIDE_UPDATE_MESSAGE: '1', CHECKPOINT_DISABLE: '1' };
const url = `postgresql://${user}@127.0.0.1:${port}/${database}`;
const run = (name, args, options = {}) => {
    const result = spawnSync(pgExecutable(name), args, { env, windowsHide: true, encoding: 'utf8', ...options });
    if (result.error || result.status !== 0) throw new Error(`${name} failed: ${result.error?.message || result.stderr}`);
};
const connection = ['-h', '127.0.0.1', '-p', port, '-U', user];
let started = false;
try {
    run('initdb', ['-D', data, '-U', user, '--auth=trust', '--no-locale', '--encoding=UTF8']);
    // En Windows el servidor hereda los pipes y dejaría colgado spawnSync.
    run('pg_ctl', ['-D', data, '-l', path.join(root, 'postgres.log'), '-o', `-h 127.0.0.1 -p ${port}${process.platform === 'win32' ? '' : ` -k ${root}`}`, '-w', 'start'], { stdio: 'ignore' });
    started = true;
    run('createdb', [...connection, database]);
    // Las migraciones exigen una base nueva, marcada como desechable.
    run('psql', ['-X', '-w', '-q', '-v', 'ON_ERROR_STOP=1', ...connection, '-d', database, '-f', '-'], {
        input: `COMMENT ON DATABASE "${database}" IS '${marker}';
            ALTER DATABASE "${database}" SET nexlift.phase31_disposable TO '${marker}';
            ALTER DATABASE "${database}" SET nexlift.phase6_disposable TO '${marker}';`
    });
    const work = path.join(root, 'work');
    mkdirSync(path.join(work, 'prisma'), { recursive: true });
    cpSync(path.join(serverDir, 'prisma/schema.prisma'), path.join(work, 'prisma/schema.prisma'));
    cpSync(path.join(serverDir, 'prisma/migrations'), path.join(work, 'prisma/migrations'), { recursive: true });
    const migrated = spawnSync(process.execPath, [path.join(serverDir, 'node_modules/prisma/build/index.js'),
        'migrate', 'deploy', '--schema', path.join(work, 'prisma/schema.prisma')], {
        cwd: work, env: { ...env, DATABASE_URL: url }, windowsHide: true, encoding: 'utf8'
    });
    assert.equal(migrated.status, 0, migrated.stdout + migrated.stderr);
    const result = spawnSync(process.execPath, ['--test', '--test-reporter=spec', 'test/offline-sync.integration.test.js'], {
        cwd: serverDir, windowsHide: true, stdio: 'inherit', timeout: 600000,
        env: { ...env, DATABASE_URL: url, NEXLIFT_SYNC_TEST_PORT: port }
    });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
} finally {
    if (started || existsSync(path.join(data, 'postmaster.pid'))) run('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop'], { stdio: 'ignore' });
    const resolved = realpathSync(root);
    if (path.dirname(resolved) === tempRoot && path.basename(resolved).startsWith('nexlift-offline-sync-')) {
        rmSync(resolved, { recursive: true, force: true });
    }
}
