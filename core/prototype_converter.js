import { promises as fsPromises } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';

async function ffmpeg(buffer, args = [], ext = '', ext2 = '') {
    if (!Buffer.isBuffer(buffer) && !(buffer instanceof Uint8Array)) {
        throw new TypeError('FFmpeg input must be a Buffer or Uint8Array');
    }

    const tmpDir = join(global.__dirname(import.meta.url), '../tmp');
    await fsPromises.mkdir(tmpDir, { recursive: true });

    // UUID يمنع تصادم أسماء الملفات عندما تصل طلبات تحويل متعددة في اللحظة نفسها.
    const safeExt = String(ext || 'bin').replace(/[^a-z0-9]/gi, '') || 'bin';
    const safeOutExt = String(ext2 || 'out').replace(/[^a-z0-9]/gi, '') || 'out';
    const token = `${Date.now()}-${randomUUID()}`;
    const inputPath = join(tmpDir, `${token}.${safeExt}`);
    const outputPath = join(tmpDir, `${token}.${safeExt}.${safeOutExt}`);
    let completed = false;

    try {
        await fsPromises.writeFile(inputPath, buffer);
        await new Promise((resolve, reject) => {
            let child;
            try {
                child = spawn('ffmpeg', ['-y', '-i', inputPath, ...args, outputPath], { stdio: 'ignore' });
            } catch (error) {
                reject(error);
                return;
            }
            child.once('error', reject);
            child.once('close', (code, signal) => {
                if (code === 0) resolve();
                else reject(new Error(`FFmpeg exited with code ${code}${signal ? ` (signal ${signal})` : ''}`));
            });
        });

        const data = await fsPromises.readFile(outputPath);
        completed = true;
        let deleted = false;
        return {
            data,
            filename: outputPath,
            async delete() {
                if (deleted) return;
                deleted = true;
                await fsPromises.unlink(outputPath).catch((error) => {
                    if (error?.code !== 'ENOENT') throw error;
                });
            }
        };
    } finally {
        await fsPromises.unlink(inputPath).catch(() => {});
        if (!completed) await fsPromises.unlink(outputPath).catch(() => {});
    }
}

function toPTT(buffer, ext) {
    return ffmpeg(buffer, ['-vn', '-c:a', 'libopus', '-b:a', '128k', '-vbr', 'on'], ext, 'ogg');
}

function toAudio(buffer, ext) {
    return ffmpeg(buffer, ['-vn', '-c:a', 'libopus', '-b:a', '128k', '-vbr', 'on', '-compression_level', '10'], ext, 'opus');
}

function toVideo(buffer, ext) {
    return ffmpeg(buffer, ['-c:v', 'libx264', '-c:a', 'aac', '-ab', '128k', '-ar', '44100', '-crf', '32', '-preset', 'slow'], ext, 'mp4');
}

export { toAudio, toPTT, toVideo, ffmpeg };
