// Moves stored photos (User.avatarUrl, BodyLog.photoUrl) to authenticated
// delivery and replaces each public URL with a private reference.
//
//   node deploy/migrate-photos.mjs                        simulate
//   node deploy/migrate-photos.mjs --apply                write
//   node deploy/migrate-photos.mjs --apply --limit 1      try a single photo first
//   node deploy/migrate-photos.mjs --rollback <file>      simulate the way back
//   node deploy/migrate-photos.mjs --rollback <file> --apply
//
// Public Cloudinary photos are moved, so their old URL stops working. Catbox
// photos are copied: the Catbox original stays public because anonymous uploads
// cannot be deleted. Safe to run again after an interruption.
//
// Runs from the server folder (also inside the production container). Needs
// DATABASE_URL and CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET. Deploy the
// server that understands private references before running it with --apply,
// and keep a copy of the .jsonl file it writes: a container loses it.
import { createHash } from 'node:crypto';
import { accessSync, appendFileSync, constants, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePhotoRef, photoPublicId, photoRef } from '../src/infrastructure/external/photos.js';

const CATBOX = 'https://files.catbox.moe/';
const FIELDS = [{ model: 'user', field: 'avatarUrl', owner: row => row.id }, { model: 'bodyLog', field: 'photoUrl', owner: row => row.userId }];

// What has to happen to one stored URL.
function plan(url, cloudName) {
    if (url.startsWith(CATBOX)) return { action: 'copy', format: url.split('.').pop().toLowerCase() };
    const prefix = `https://res.cloudinary.com/${cloudName}/image/upload/`;
    if (!url.startsWith(prefix)) return { action: 'skip' };
    const parts = url.slice(prefix.length).split(/[?#]/)[0].split('/');
    const version = parts.findIndex(part => /^v\d+$/.test(part));
    const match = /^(.+)\.([A-Za-z0-9]{2,5})$/.exec(decodeURIComponent(parts.slice(version + 1).join('/')));
    return match ? { action: 'move', publicId: match[1], format: match[2].toLowerCase() } : { action: 'skip' };
}

// One entry per distinct URL, with every record that uses it.
async function collect(prisma) {
    const photos = new Map();
    for (const { model, field, owner } of FIELDS) {
        const select = { id: true, [field]: true, ...(model === 'bodyLog' ? { userId: true } : {}) };
        for (const row of await prisma[model].findMany({ where: { [field]: { not: null } }, select })) {
            const url = row[field];
            if (!url || parsePhotoRef(url)) continue;
            if (!photos.has(url)) photos.set(url, { url, owners: new Set(), records: [] });
            photos.get(url).owners.add(owner(row));
            photos.get(url).records.push({ model, field, id: row.id });
        }
    }
    return [...photos.values()];
}

async function privateCopy(cloudinary, step, url, target) {
    try {
        return step.action === 'move'
            ? await cloudinary.uploader.rename(step.publicId, target,
                { resource_type: 'image', type: 'upload', to_type: 'authenticated', invalidate: true, overwrite: false })
            : await cloudinary.uploader.upload(url, { public_id: target, resource_type: 'image', type: 'authenticated' });
    } catch (error) {
        // A previous run may have finished in Cloudinary but not in the database.
        const existing = await cloudinary.api.resource(target, { type: 'authenticated', resource_type: 'image' }).catch(() => null);
        if (!existing) throw error;
        return existing;
    }
}

export async function migratePhotos({ prisma, cloudinary, cloudName, apply = false, limit = Infinity, record, log }) {
    const summary = { applied: apply, move: 0, copy: 0, skipped: 0, failed: 0, records: 0 };
    for (const { url, owners, records } of await collect(prisma)) {
        const step = plan(url, cloudName);
        const [userId] = owners;
        if (step.action === 'skip' || owners.size > 1) {
            summary.skipped++;
            log(`omitida (${owners.size > 1 ? 'la usan dos cuentas' : 'no es de este Cloudinary ni de Catbox'}): ${url}`);
            continue;
        }
        const target = photoPublicId(userId, `m-${createHash('sha256').update(url).digest('hex').slice(0, 32)}`);
        if (summary.move + summary.copy + summary.failed >= limit) break;
        summary.records += records.length;
        log(`${apply ? '' : 'simulación: '}${step.action === 'move' ? 'mover' : 'copiar'} ${url} -> ${target} (${records.length} registro(s))`);
        if (!apply) { summary[step.action]++; continue; }
        try {
            const entry = { url, action: step.action, publicId: step.publicId, target, records };
            // Written first, so an interrupted run can still be undone.
            record({ ...entry, ref: photoRef(target, step.format) });
            const result = await privateCopy(cloudinary, step, url, target);
            const ref = photoRef(result.public_id, result.format);
            if (ref !== photoRef(target, step.format)) record({ ...entry, ref });
            for (const { model, field, id } of records) {
                await prisma[model].updateMany({ where: { id, [field]: url }, data: { [field]: ref } });
            }
            summary[step.action]++;
        } catch (error) {
            summary.failed++;
            log(`FALLO ${url}: ${error.message || error.error?.message}`);
        }
    }
    return summary;
}

export async function rollbackPhotos({ prisma, cloudinary, entries, apply = false, log }) {
    const summary = { applied: apply, restored: 0, failed: 0 };
    const byTarget = new Map(entries.map(entry => [entry.target, entry])); // the last line wins
    for (const { url, action, publicId, target, ref, records } of byTarget.values()) {
        log(`${apply ? '' : 'simulación: '}restaurar ${url}`);
        if (!apply) continue;
        try {
            if (action === 'move') {
                try {
                    await cloudinary.uploader.rename(target, publicId,
                        { resource_type: 'image', type: 'authenticated', to_type: 'upload', invalidate: true, overwrite: false });
                } catch (error) {
                    const existing = await cloudinary.api.resource(publicId, { type: 'upload', resource_type: 'image' }).catch(() => null);
                    if (!existing) throw error;
                }
            }
            for (const { model, field, id } of records) {
                await prisma[model].updateMany({ where: { id, [field]: ref }, data: { [field]: url } });
            }
            summary.restored++;
        } catch (error) {
            summary.failed++;
            log(`FALLO ${url}: ${error.message || error.error?.message}`);
        }
    }
    return summary;
}

// In the production image the server folder is read-only for this user.
function journalPath() {
    const name = `photo-migration-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`;
    try { accessSync(process.cwd(), constants.W_OK); return path.resolve(name); } catch { return path.join(tmpdir(), name); }
}

async function main(args) {
    const { default: dotenv } = await import('dotenv');
    dotenv.config();
    const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret, DATABASE_URL } = process.env;
    if (!cloudName || !apiKey || !apiSecret || !DATABASE_URL) {
        console.error('Faltan DATABASE_URL o CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET.');
        process.exitCode = 1;
        return;
    }
    const [{ PrismaClient }, { v2: cloudinary }] = await Promise.all([import('@prisma/client'), import('cloudinary')]);
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
    const prisma = new PrismaClient();
    const apply = args.includes('--apply');
    const back = args.indexOf('--rollback');
    const limitAt = args.indexOf('--limit');
    const limit = limitAt >= 0 ? Number(args[limitAt + 1]) : Infinity;
    if (limitAt >= 0 && !(limit >= 1)) throw new Error('--limit necesita un número de fotos.');
    const target = new URL(DATABASE_URL);
    console.log(`Base de datos: ${target.hostname}${target.pathname} · Cloudinary: ${cloudName} · ${apply ? 'APLICANDO' : 'simulación'}`);
    try {
        if (back >= 0) {
            const entries = readFileSync(args[back + 1], 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
            console.log(await rollbackPhotos({ prisma, cloudinary, entries, apply, log: console.log }));
        } else {
            const file = journalPath();
            const summary = await migratePhotos({ prisma, cloudinary, cloudName, apply, limit, log: console.log,
                record: entry => appendFileSync(file, `${JSON.stringify(entry)}\n`) });
            console.log(summary);
            if (apply) console.log(`Guarda ${file}: es lo que permite volver atrás.`);
        }
    } finally {
        await prisma.$disconnect();
    }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
