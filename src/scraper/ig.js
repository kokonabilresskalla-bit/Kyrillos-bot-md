// src/scraper/ig.js
// 🍁 KYRILLOS 🍁 MD — سكريبر إنستجرام، يرجّع نفس الشكل: { media: [{type,url}], username, caption }
// مبني على yt-dlp (نفس الآلية الشغّالة أصلاً في plugins/انستا.js) بدل مكتبة خارجية وهمية.

import { exec } from 'child_process';
import { promisify } from 'util';
import { join } from 'path';
import { tmpdir } from 'os';
import { existsSync, chmodSync } from 'fs';
import os from 'os';

const execAsync = promisify(exec);
const COOKIES_PATH = join(process.cwd(), 'data', 'ig_cookies.txt');

function getLocalBinPath() {
    return join(process.cwd(), 'yt-dlp' + (os.platform() === 'win32' ? '.exe' : ''));
}

async function resolveYtDlp() {
    const local = getLocalBinPath();
    if (existsSync(local)) {
        try { if (os.platform() !== 'win32') chmodSync(local, 0o755); } catch {}
        return `"${local}"`;
    }
    try {
        await execAsync('yt-dlp --version', { timeout: 5000 });
        return 'yt-dlp';
    } catch {}
    return null;
}

function friendlyError(e) {
    const msg = String(e?.stderr || e?.message || '');
    if (/rate-limit|redirected to the login page/i.test(msg)) {
        return new Error(
            existsSync(COOKIES_PATH)
                ? 'انستجرام رفض الطلب حتى مع الكوكيز (ممكن تكون منتهية الصلاحية). صدّر كوكيز جديدة واستبدل data/ig_cookies.txt.'
                : 'انستجرام حظر التحميل المجهول حالياً (حد الطلبات انتهى). ضع كوكيز حسابك في data/ig_cookies.txt ثم أعد المحاولة (شوف شرح .igdl بدون رابط).'
        );
    }
    return new Error(msg.split('\n')[0]?.slice(0, 200) || 'فشل التحميل');
}

export default async function instagramDownloader(url) {
    const bin = await resolveYtDlp();
    if (!bin) {
        throw new Error('مكتبة yt-dlp غير مثبَّتة. شغّل أمر .انستا مرة واحدة على أي رابط ليُثبَّت تلقائياً، ثم أعد المحاولة.');
    }

    const cookiesArg = existsSync(COOKIES_PATH) ? ` --cookies "${COOKIES_PATH}"` : '';

    // 1) معلومات المنشور (الكاتب + الوصف) بدون تحميل
    let info = {};
    try {
        const { stdout } = await execAsync(
            `${bin} "${url}" --dump-json --no-warnings${cookiesArg}`,
            { timeout: 60000, maxBuffer: 1024 * 1024 * 10 }
        );
        info = JSON.parse(stdout.split('\n').find(Boolean) || '{}');
    } catch (e) {
        throw friendlyError(e);
    }

    // 2) تحميل الفيديو/الصورة فعلياً
    const outputPath = join(tmpdir(), `igdl_${Date.now()}_${Math.floor(Math.random() * 1e4)}.mp4`);
    try {
        await execAsync(
            `${bin} "${url}" -o "${outputPath}" -f "bestvideo+bestaudio/best" --merge-output-format mp4 --no-playlist --no-warnings${cookiesArg}`,
            { timeout: 180000 }
        );
    } catch (e) {
        throw friendlyError(e);
    }

    if (!existsSync(outputPath)) throw new Error('فشل الحصول على الملف من الرابط.');

    return {
        username: info.uploader || info.channel || info.uploader_id || '-',
        caption: info.description || '',
        // ملاحظة: yt-dlp يرجّع عنصر واحد (فيديو أو صورة) ولا يدعم منشورات الكاروسيل متعددة الصور/الفيديوهات حالياً
        media: [{ type: 'video', url: outputPath }]
    };
}
