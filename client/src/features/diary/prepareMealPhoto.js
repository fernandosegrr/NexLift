const allowedType = /^(?:image\/(?:jpeg|png|webp|hei[cf](?:-sequence)?))$/i;
const allowedName = /\.(?:jpe?g|png|webp|hei[cf])$/i;
const incompatible = 'No se pudo abrir esta foto. Prueba con JPG, PNG o WebP, o continúa manualmente.';

export async function prepareMealPhoto(file) {
    const genericType = !file.type || file.type === 'application/octet-stream';
    if (!file.size || !(allowedType.test(file.type) || (genericType && allowedName.test(file.name)))) throw new Error(incompatible);
    if (file.size > 25 * 1024 * 1024) throw new Error('La foto supera 25 MB. Elige una más pequeña o continúa manualmente.');
    const url = URL.createObjectURL(file);
    const image = new Image();
    const canvas = document.createElement('canvas');
    try {
        image.src = url;
        await image.decode();
        if (!image.naturalWidth || !image.naturalHeight) throw new Error();
        const scale = Math.min(1, 1536 / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d', { alpha: false });
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .88));
        if (!jpeg || jpeg.type !== 'image/jpeg' || jpeg.size > 6 * 1024 * 1024) throw new Error();
        return jpeg;
    } catch { throw new Error(incompatible); }
    finally {
        URL.revokeObjectURL(url);
        canvas.width = canvas.height = 0;
    }
}

export function photoBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('No se pudo leer la foto. Vuelve a elegirla o continúa manualmente.'));
        reader.onload = () => resolve(reader.result.split(',', 2)[1]);
        reader.readAsDataURL(blob);
    });
}
