import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

// A private photo is stored as "cld:<public_id>.<format>", never as a URL, so
// neither the database nor a backup holds anything that opens it.
const REF = /^cld:(nexlift\/u\/([A-Za-z0-9_-]{1,64})\/[A-Za-z0-9_-]{1,64})\.([a-z0-9]{2,5})$/;
export function parsePhotoRef(value) {
    const match = typeof value === 'string' ? REF.exec(value) : null;
    return match ? { publicId: match[1], ownerId: match[2], format: match[3] } : null;
}
export const photoRef = (publicId, format) => `cld:${publicId}.${format}`;
export const photoPublicId = (userId, name = randomUUID()) => `nexlift/u/${userId}/${name}`;

export const PHOTOS_UNAVAILABLE = Object.freeze({
    error: 'Las fotos no están disponibles: falta configurar Cloudinary en el servidor',
    code: 'PHOTOS_NOT_CONFIGURED'
});

// A link lasts between 10 and 20 minutes and stays identical within a window,
// so re-rendering a page does not download the same photo again.
const WINDOW_SECONDS = 10 * 60;
const SIZES = {
    thumb: { width: 400, height: 400, crop: 'fill', quality: 'auto' },
    full: { width: 1600, crop: 'limit', quality: 'auto' }
};
const BROWSER_FORMATS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);

export function createPhotoService({ prisma, JWT_SECRET, CLOUDINARY_CONFIGURED, cloudinary, fetch, console }) {
    const key = createHmac('sha256', JWT_SECRET).update('nexlift:photo-url:v1').digest();
    const sign = (...parts) => createHmac('sha256', key).update(parts.join('\n')).digest('base64url');

    // Returns the stored reference, or null when the upload failed.
    async function uploadPhoto(data, userId) {
        if (!CLOUDINARY_CONFIGURED) return null;
        try {
            const result = await cloudinary.uploader.upload(data,
                { public_id: photoPublicId(userId), resource_type: 'image', type: 'authenticated' });
            return photoRef(result.public_id, result.format);
        } catch (error) {
            console.error('Cloudinary upload error:', error.message);
            return null;
        }
    }

    // What the client receives for a stored value. Older public URLs pass
    // through until the migration script moves them.
    function photoLink(userId, kind, id, value, size = 'full') {
        if (!parsePhotoRef(value)) return value || null;
        const expires = (Math.floor(Date.now() / 1000 / WINDOW_SECONDS) + 2) * WINDOW_SECONDS;
        const signature = sign(userId, kind, id, size, expires, value);
        return `/api/photos/${kind}/${encodeURIComponent(id)}?s=${size}&e=${expires}&t=${signature}`;
    }

    // Null for anything that must not be served.
    async function readPhoto({ kind, id, size, expires, signature }) {
        if (!['body', 'avatar'].includes(kind) || !Object.hasOwn(SIZES, size) || !(expires * 1000 > Date.now())) return null;
        const avatar = kind === 'avatar';
        const record = avatar
            ? await prisma.user.findUnique({ where: { id }, select: { id: true, avatarUrl: true } })
            : await prisma.bodyLog.findUnique({ where: { id }, select: { userId: true, photoUrl: true } });
        const userId = avatar ? record?.id : record?.userId;
        const value = avatar ? record?.avatarUrl : record?.photoUrl;
        const ref = parsePhotoRef(value);
        if (!ref) return null;
        const expected = Buffer.from(sign(userId, kind, id, size, expires, value));
        const given = Buffer.from(signature);
        if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
        // Another account's folder is never served. A folder whose account does
        // not exist is a restore into a rebuilt database.
        if (ref.ownerId !== userId && await prisma.user.findUnique({ where: { id: ref.ownerId }, select: { id: true } })) return null;
        if (!CLOUDINARY_CONFIGURED) return { unavailable: true };
        const url = cloudinary.url(ref.publicId, { type: 'authenticated', resource_type: 'image', secure: true, sign_url: true,
            format: BROWSER_FORMATS.has(ref.format) ? ref.format : 'jpg', transformation: [SIZES[size]] });
        const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error(`photo delivery ${response.status}`);
        return { type: response.headers.get('content-type') || 'image/jpeg', bytes: Buffer.from(await response.arrayBuffer()) };
    }

    return { uploadPhoto, photoLink, readPhoto };
}
