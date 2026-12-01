import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const framesPerSecond = 24;

export function createDiaryVideo({ send, evaluate, path }) {
    const frames = [];
    const capture = async () => {
        await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
        const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
        return Buffer.from(data, 'base64');
    };

    return {
        async hold(seconds) {
            const image = await capture();
            for (let index = 0; index < Math.round(seconds * framesPerSecond); index++) frames.push(image);
        },
        async scroll(to, seconds) {
            const from = await evaluate(`document.querySelector('main').scrollTop`);
            const count = Math.round(seconds * framesPerSecond);
            for (let index = 1; index <= count; index++) {
                const progress = index / count;
                const offset = from + (to - from) * progress ** 2 * (3 - 2 * progress);
                await evaluate(`document.querySelector('main').scrollTop = ${offset}`);
                frames.push(await capture());
            }
        },
        async act(action) {
            const captureMotion = async () => {
                const end = performance.now() + 300;
                do {
                    const start = performance.now();
                    frames.push(await capture());
                    await delay(Math.max(0, 1000 / framesPerSecond - (performance.now() - start)));
                } while (performance.now() < end);
            };
            await Promise.all([action(), captureMotion()]);
        },
        write() {
            const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y',
                '-f', 'image2pipe', '-framerate', String(framesPerSecond), '-c:v', 'mjpeg', '-i', 'pipe:0',
                '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path],
            { windowsHide: true, input: Buffer.concat(frames), encoding: 'utf8' });
            assert.equal(result.status, 0, result.error?.message || result.stderr);
            console.log(`Clip guardado en ${path}`);
        },
    };
}
