// Rebuilds client/ and server/ package-lock.json from the root lock, which is
// the only one npm resolves. The Docker images copy them and npm run check
// compares them. Run it after any dependency change: npm run locks:sync
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const json = async file => JSON.parse(await readFile(new URL(file, root), 'utf8'));
const lock = await json('package-lock.json');

for (const directory of ['client', 'server']) {
    const { name, version, dependencies, devDependencies, engines } = await json(`${directory}/package.json`);
    const prefix = `${directory}/`;
    const entries = Object.entries(lock.packages)
        .filter(([key]) => key.startsWith(`${prefix}node_modules/`))
        .map(([key, value]) => [key.slice(prefix.length), value]);
    const packages = { '': { name, version, dependencies, devDependencies, engines }, ...Object.fromEntries(entries) };
    const file = new URL(`${prefix}package-lock.json`, root);
    const eol = (await readFile(file, 'utf8')).includes('\r\n') ? '\r\n' : '\n';
    const text = `${JSON.stringify({ name, version, lockfileVersion: 3, requires: true, packages }, null, 2)}\n`;
    await writeFile(file, text.replace(/\n/g, eol));
    console.log(`${directory}/package-lock.json: ${entries.length} paquetes`);
}
