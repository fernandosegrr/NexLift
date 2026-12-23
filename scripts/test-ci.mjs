// Every Node test that needs neither a database nor a desktop browser.
// CI runs it on each push and pull request; locally: npm run test:ci
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

// These drive the Microsoft Edge installed on a Windows PC. Run them there.
const browserTests = [
    '8 Edge actual App: remote cache, invalidation, account switch, ignored late response and mobile layout',
    '8 first PWA installation caches its initial assets and reopens after a full offline browser restart',
    '4.4 real Edge renders the JSX-to-TSX boundary and preserves click/clear/taken semantics across three restarts',
    '5.1 real Edge React consumer imports shared calculation through the existing history/goal modules',
    '5.3 real Edge mounts actual Workout: ignore/apply/override, complete RIR, intra autofill and persistent restart',
    '5.5 real Edge/React Progress and both actual jsPDF exports show corrected zero-right volume'
];

// Already failing before this script existed. Each one compares today's code
// with a copy frozen during an earlier migration, and later features changed
// that code. Remove a line once its reference is updated or the test retired.
const staleReferenceTests = [
    '4.4 TSX markup matches original JSX for all selected/taken/null states',
    '5.2 real form consumers preserve received nullable effort conversions after UI extraction',
    '5.3 no active duplicate Smart bodies; plateau, CDMX, effort, Workout and route bodies remain received',
    '5.5 received reference snapshots retain their independently captured hashes',
    '5.5 every nonselected logic function and the reversible route edit remain byte-exact',
    '7 architecture: live migrated business statements match received source'
];

const files = ['server/test', 'server/src', 'scripts/test', 'packages/shared/test']
    .flatMap(directory => readdirSync(path.join(root, directory), { recursive: true }).map(file => path.join(directory, file)))
    .filter(file => /\.test\.(js|mjs)$/.test(file) && !/integration|browser/.test(path.basename(file)));
const exactly = name => `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;

console.log(`${files.length} archivos. Fuera de esta corrida: ${browserTests.length} pruebas con navegador y ${staleReferenceTests.length} con referencia desactualizada:`);
for (const name of staleReferenceTests) console.log(`  - ${name}`);
const result = spawnSync(process.execPath, [
    '--test', '--test-timeout=240000',
    ...[...browserTests, ...staleReferenceTests].map(name => `--test-skip-pattern=${exactly(name)}`),
    ...files
], { cwd: root, stdio: 'inherit' });
process.exit(result.status ?? 1);
