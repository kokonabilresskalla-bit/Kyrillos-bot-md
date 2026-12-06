/* ═══════════════════════════════════════════════════════════
   👑 KYRILLOS-MD — بحث وتحميل من يوتيوب
   📁 /home/container/plugins/downloader/يوتيوب.js
   ✅ زرّان فقط (صوت + فيديو) | إرسال الأزرار بطريقة relayMessage المضمونة
   ✅ التحميل عبر yt-dlp + cookies، وAPIs احتياطية إن فشل
   ═══════════════════════════════════════════════════════════ */

import { execFile as _execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';

const execFile = promisify(_execFile);

/* ═══════════════════════════════════════════
   ⚙️ الإعدادات
   ═══════════════════════════════════════════ */
const YT_DLP  = path.join(process.cwd(), 'yt-dlp');
const COOKIES = path.join(process.cwd(), 'cookies.txt');
const TMP_DIR = path.join(process.cwd(), 'tmp');

const BRAND = {
    botName:     'KYRILLOS-MD',
    channelId:   (global.channelJid || ''),
    channelName: 'KYRILLOS-MD'
};

const SEP  = '👑 ═══════════ 👑';
const HEAD = `${SEP}\n⛧ ${BRAND.botName} ⛧\n${SEP}`;

const VERSES = [
    { text: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', ref: 'الشرح: 6' },
    { text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', ref: 'الرعد: 28' },
    { text: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', ref: 'الطلاق: 3' },
    { text: 'وَاصْبِرْ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', ref: 'البقرة: 153' },
    { text: 'وَقُل رَّبِّ زِدْنِي عِلْمًا', ref: 'طه: 114' },
    { text: 'فَاذْكُرُونِي أَذْكُرْكُمْ', ref: 'البقرة: 152' },
    { text: 'إِنَّ اللَّهَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', ref: 'البقرة: 20' },
    { text: 'وَاللَّهُ خَيْرُ الرَّازِقِينَ', ref: 'الجمعة: 11' },
    { text: 'وَهُوَ مَعَكُمْ أَيْنَ مَا كُنتُمْ', ref: 'الحديد: 4' },
    { text: 'وَمَا تَوْفِيقِي إِلَّا بِاللَّهِ', ref: 'هود: 88' }
];
const verse = () => VERSES[Math.floor(Math.random() * VERSES.length)];

const IMAGES = [
    'https://iili.io/onYxqaR.jpg',
    'https://iili.io/onYTzZP.jpg',
    'https://iili.io/onYIKep.jpg',
    'https://iili.io/onYzzHQ.jpg',
    'https://iili.io/onYxQtt.jpg'
];
const randomImage = () => IMAGES[Math.floor(Math.random() * IMAGES.length)];

/* ═══════════════════════════════════════════
   🧰 أدوات
   ═══════════════════════════════════════════ */
const react = async (m, e) => { try { await m.react(e); } catch {} };

/* معرّف الفيديو فقط (يمنع حقن أي شيء في yt-dlp) */
function getVideoId(input = '') {
    const match = String(input).match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
    return match ? match[1] : null;
}

function fmtDuration(sec) {
    sec = Number(sec);
    if (!sec || sec < 0) return '؟';
    const h = Math.floor(sec / 3600), mi = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
    const pad = n => String(n).padStart(2, '0');
    return h ? `${h}:${pad(mi)}:${pad(s)}` : `${mi}:${pad(s)}`;
}

const cookieArgs = () => (fs.existsSync(COOKIES) ? ['--cookies', COOKIES] : []);


/* ═══════════════════════════════════════════
   🎞️ ضمان صيغة تعمل في واتساب (ffmpeg)
   السبب الأشهر لرسالة "impossible de charger cet audio":
   الملف بصيغة webm/opus أو ملف تالف مرسل على أنه mp4/mp3.
   ═══════════════════════════════════════════ */
const ensureTmp = () => { if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true }); };

async function hasTool(bin) {
    try { await execFile(bin, ['-version'], { timeout: 8000 }); return true; } catch { return false; }
}
let _ffmpeg = null;
async function ffmpegOK() {
    if (_ffmpeg === null) _ffmpeg = await hasTool('ffmpeg');
    return _ffmpeg;
}

function headOf(file) {
    const fd = fs.openSync(file, 'r');
    const b = Buffer.alloc(16);
    fs.readSync(fd, b, 0, 16, 0);
    fs.closeSync(fd);
    return b;
}
const isMp4Like = b => b.length > 12 && b.slice(4, 8).toString('latin1') === 'ftyp';
const isMp3Like = b => b.length > 4 && (b.slice(0, 3).toString('latin1') === 'ID3' || (b[0] === 0xFF && (b[1] & 0xE0) === 0xE0));
const safeName = t => String(t || '').replace(/[\\/:*?"<>|\n\r]/g, '').trim().slice(0, 80) || 'ملف';

async function probeCodecs(file) {
    try {
        const { stdout } = await execFile(
            'ffprobe',
            ['-v', 'error', '-show_entries', 'stream=codec_name,codec_type', '-of', 'json', file],
            { timeout: 15000 }
        );
        const st = JSON.parse(stdout).streams || [];
        return {
            v: st.find(x => x.codec_type === 'video')?.codec_name,
            a: st.find(x => x.codec_type === 'audio')?.codec_name
        };
    } catch { return {}; }
}

/* صوت: دائماً mp3 إن توفر ffmpeg، وإلا نقبل m4a/mp3 السليمة فقط */
async function normalizeAudio(file) {
    if (await ffmpegOK()) {
        const out = file.replace(/\.[^.]+$/, '') + '_n.mp3';
        await execFile('ffmpeg', ['-y', '-i', file, '-vn', '-c:a', 'libmp3lame', '-b:a', '128k', out],
            { timeout: 5 * 60 * 1000, maxBuffer: 20 * 1024 * 1024 });
        if (!fs.existsSync(out) || !fs.statSync(out).size) throw new Error('فشل تحويل الصوت');
        return { path: out, mime: 'audio/mpeg', ext: 'mp3' };
    }
    const head = headOf(file);
    if (isMp4Like(head)) return { path: file, mime: 'audio/mp4', ext: 'm4a' };
    if (isMp3Like(head)) return { path: file, mime: 'audio/mpeg', ext: 'mp3' };
    throw new Error('صيغة الصوت غير مدعومة، ثبّت ffmpeg على الاستضافة');
}

/* فيديو: نتركه كما هو إن كان H.264+AAC أصلاً، وإلا نحوّله */
async function normalizeVideo(file) {
    if (await ffmpegOK()) {
        const info = await probeCodecs(file);
        if (info.v === 'h264' && (!info.a || info.a === 'aac') && isMp4Like(headOf(file))) return file;
        const out = file.replace(/\.[^.]+$/, '') + '_n.mp4';
        await execFile('ffmpeg', [
            '-y', '-i', file,
            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p',
            '-vf', "scale='min(854,iw)':-2",
            '-c:a', 'aac', '-b:a', '128k',
            '-movflags', '+faststart', out
        ], { timeout: 10 * 60 * 1000, maxBuffer: 20 * 1024 * 1024 });
        if (!fs.existsSync(out) || !fs.statSync(out).size) throw new Error('فشل تحويل الفيديو');
        return out;
    }
    if (isMp4Like(headOf(file))) return file;
    throw new Error('صيغة الفيديو غير مدعومة، ثبّت ffmpeg على الاستضافة');
}


/* ═══════════════════════════════════════════
   🧩 تثبيت yt-dlp تلقائياً إن لم يوجد + رسائل أخطاء واضحة
   ═══════════════════════════════════════════ */
let _installing = null;
async function ensureYtDlp() {
    if (fs.existsSync(YT_DLP)) return;
    if (_installing) return _installing;
    _installing = (async () => {
        const arch = process.arch, glibc = !!process.report?.getReport?.().header?.glibcVersionRuntime;
        const name = process.platform === 'darwin' ? 'yt-dlp_macos'
            : arch === 'arm64' ? (glibc ? 'yt-dlp_linux_aarch64' : 'yt-dlp_musllinux_aarch64')
            : arch === 'arm' ? 'yt-dlp_linux_armv7l'
            : glibc ? 'yt-dlp_linux' : 'yt-dlp_musllinux';
        const res = await fetch(`https://github.com/yt-dlp/yt-dlp/releases/latest/download/${name}`, { redirect: 'follow', signal: AbortSignal.timeout(180000) });
        if (!res.ok) throw new Error(`تعذّر تحميل yt-dlp (HTTP ${res.status})`);
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 1e6) throw new Error('ملف yt-dlp المحمّل غير صالح');
        fs.writeFileSync(YT_DLP + '.tmp', buf);
        fs.chmodSync(YT_DLP + '.tmp', 0o755);
        fs.renameSync(YT_DLP + '.tmp', YT_DLP);
    })().finally(() => { _installing = null; });
    return _installing;
}

function ytError(e) {
    const raw = String(e?.stderr || '') + '\n' + String(e?.message || e);
    const line = (raw.split('\n').map(l => l.trim()).filter(l => /ERROR/i.test(l)).pop() || String(e?.message || e)).replace(/^ERROR:\s*/i, '');
    if (/ENOENT/.test(raw)) return 'أداة yt-dlp غير موجودة على السيرفر';
    if (/Sign in|not a bot|cookies/i.test(raw)) return 'يوتيوب يطلب تسجيل دخول (حماية ضد البوتات) — حدّث cookies.txt بأمر .كوكيز';
    if (/Requested format is not available/i.test(raw)) return 'الصيغة المطلوبة غير متاحة لهذا الفيديو';
    if (/private|unavailable|removed|not available in your country/i.test(raw)) return 'الفيديو خاص أو محذوف أو غير متاح في بلد السيرفر';
    if (/ffmpeg|ffprobe/i.test(raw)) return 'ffmpeg غير مثبّت على السيرفر';
    if (/429|rate/i.test(raw)) return 'يوتيوب رفض الطلب مؤقتاً (كثرة طلبات) — حاول بعد قليل';
    return line.slice(0, 120);
}

/* ═══════════════════════════════════════════
   📥 yt-dlp (الطريقة الأساسية)
   ═══════════════════════════════════════════ */
async function ytdlpDownload(videoId, kind) {
    if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true });
    await ensureYtDlp();

    const id = Date.now();
    const tpl = path.join(TMP_DIR, `yt_${kind}_${id}.%(ext)s`);
    const format = kind === 'video'
        ? '18/b[height<=480][ext=mp4]/bv*[height<=480]+ba/b[height<=480]/b'
        : 'bestaudio[ext=m4a]/bestaudio/b';

    /* محاولات متدرجة: قد لا تعرف نسخة yt-dlp القديمة --js-runtimes، وقد يحجب يوتيوب عميلاً دون آخر */
    const attempts = [
        ['--js-runtimes', 'node'],
        ['--js-runtimes', 'node', '--extractor-args', 'youtube:player_client=tv,mweb'],
        ['--extractor-args', 'youtube:player_client=android_vr,web_safari'],
        []
    ];

    let lastErr;
    for (const extra of attempts) {
        const args = [
            ...extra,
            ...cookieArgs(),
            '-f', format,
            '--merge-output-format', 'mp4',
            '--no-playlist', '--no-warnings', '--quiet',
            '--socket-timeout', '20', '--retries', '3',
            '--print', 'title', '--no-simulate',
            '-o', tpl,
            `https://www.youtube.com/watch?v=${videoId}`
        ];
        try {
            const { stdout } = await execFile(YT_DLP, args, { timeout: 10 * 60 * 1000, maxBuffer: 50 * 1024 * 1024 });
            const file = fs.readdirSync(TMP_DIR).find(f => f.startsWith(`yt_${kind}_${id}.`) && !/\.(part|ytdl)$/.test(f));
            if (!file) throw new Error('لم يُحمّل ملف');
            const filePath = path.join(TMP_DIR, file);
            if (!fs.statSync(filePath).size) throw new Error('الملف المحمّل فارغ');
            const title = String(stdout || '').split('\n')[0].trim() || videoId;
            return { filePath, title, ext: path.extname(file).slice(1).toLowerCase() };
        } catch (e) {
            lastErr = e;
            for (const f of fs.readdirSync(TMP_DIR)) if (f.startsWith(`yt_${kind}_${id}.`)) { try { fs.unlinkSync(path.join(TMP_DIR, f)); } catch {} }
            if (e?.code === 'ENOENT') break;
        }
    }
    throw lastErr || new Error('فشل yt-dlp');
}

/* ═══════════════════════════════════════════
   🌐 APIs احتياطية
   ═══════════════════════════════════════════ */
async function apiDownload(url, kind) {
    const e = encodeURIComponent(url);
    const apis = kind === 'audio'
        ? [
            `https://xenoytdl-2.vercel.app/api/youtube?url=${e}`,
            `https://api.siputzx.my.id/api/d/ytmp3?url=${e}`,
            `https://api.doude.pw/api/ytmp3?url=${e}`
        ]
        : [
            `https://xenoytdl-2.vercel.app/api/youtube?url=${e}`,
            `https://api.siputzx.my.id/api/d/ytmp4?url=${e}`,
            `https://api.doude.pw/api/ytmp4?url=${e}`
        ];

    for (const api of apis) {
        try {
            const res = await fetch(api, { signal: AbortSignal.timeout(20000) });
            const data = await res.json();
            let link = kind === 'audio'
                ? (data?.data?.dl || data?.data?.download || data?.download || data?.url || data?.result?.audio || data?.audio || data?.link)
                : (data?.data?.video || data?.video || data?.result?.video || data?.result?.url_video || data?.result?.download_url || data?.download || data?.url || data?.link);
            const title = data?.title || data?.data?.title || data?.result?.title || (kind === 'audio' ? 'صوت' : 'فيديو');

            if (!link && kind === 'video' && Array.isArray(data?.data?.links)) {
                const links = data.data.links;
                const q = links.find(l => l.quality === '720p' || l.qualityLabel === '720p');
                link = q?.url || q?.downloadUrl || links[links.length - 1]?.url;
            }

            if (link && typeof link === 'string' && link.startsWith('http')) {
                const r = await fetch(link, { signal: AbortSignal.timeout(60000) });
                if (!r.ok) continue;
                const buffer = Buffer.from(await r.arrayBuffer());
                if (buffer.length) return { buffer, title };
            }
        } catch {
            console.log(`[MD-YT] فشل الـ API: ${api}`);
        }
    }
    throw new Error('لا يوجد رابط تحميل');
}

/* ═══════════════════════════════════════════
   🔍 البحث (API ثم yt-dlp احتياطاً)
   ═══════════════════════════════════════════ */
async function searchVideo(query) {
    try {
        const res = await fetch(
            `https://emam-api.web.id/home/sections/Search/api/YouTube/search?q=${encodeURIComponent(query)}`,
            { signal: AbortSignal.timeout(15000) }
        );
        const json = await res.json();
        const d = Array.isArray(json?.data) ? json.data[0] : null;
        if (d?.url) return { title: d.title, image: d.image, time: d.timestamp, url: d.url };
    } catch {}

    try {
        const { stdout } = await execFile(
            YT_DLP,
            [...cookieArgs(), '--flat-playlist', '-J', '--no-warnings', `ytsearch1:${query}`],
            { timeout: 30000, maxBuffer: 10 * 1024 * 1024 }
        );
        const e = JSON.parse(stdout)?.entries?.[0];
        if (e?.id) {
            return {
                title: e.title,
                image: `https://i.ytimg.com/vi/${e.id}/hqdefault.jpg`,
                time: fmtDuration(e.duration),
                url: `https://www.youtube.com/watch?v=${e.id}`
            };
        }
    } catch {}

    return null;
}

/* ═══════════════════════════════════════════
   📨 إرسال زرّين (صوت + فيديو) — relayMessage
   ═══════════════════════════════════════════ */
async function sendTwoButtons(conn, m, { bodyText, image, url }) {
    const buttons = [
        {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({ display_text: '🎵 تحميل صوت', id: `.يوت_اغنيه ${url}` })
        },
        {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({ display_text: '🎬 تحميل فيديو', id: `.يوتيوب3 ${url}` })
        }
    ];

    /* الصورة: صورة الفيديو، ثم صورة احتياطية، ثم بدون صورة */
    let header = { hasMediaAttachment: false };
    for (const src of [image, randomImage()]) {
        if (!src) continue;
        try {
            const media = await prepareWAMessageMedia({ image: { url: src } }, { upload: conn.waUploadToServer });
            header = { hasMediaAttachment: true, imageMessage: media.imageMessage };
            break;
        } catch {}
    }

    const interactiveMessage = {
        body: { text: bodyText },
        footer: { text: `𖤐 ${BRAND.botName} 𖤐` },
        header,
        nativeFlowMessage: { buttons },
        contextInfo: {
            mentionedJid: [m.sender],
            isForwarded: false,
            forwardedNewsletterMessageInfo: {
                newsletterJid: BRAND.channelId,
                serverMessageId: '',
                newsletterName: BRAND.channelName
            }
        }
    };

    const msg = generateWAMessageFromContent(
        m.chat,
        {
            viewOnceMessage: {
                message: {
                    interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
                }
            }
        },
        { userJid: conn.user.jid, quoted: m }
    );

    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
}

/* ═══════════════════════════════════════════
   🔍 أمر البحث
   ═══════════════════════════════════════════ */
async function searchHandler(m, { conn, text }) {
    const v = verse();

    /* فحص الأدوات (يظهر في واتساب بدون console) */
    if ((text || '').trim() === 'فحص') {
        let ytv = 'غير موجود ❌';
        try { ytv = 'موجود ✅ ' + (await execFile(YT_DLP, ['--version'], { timeout: 8000 })).stdout.trim(); } catch {}
        const ff = (await hasTool('ffmpeg')) ? 'موجود ✅' : 'غير موجود ❌ (ضروري لتشغيل الصوت/الفيديو بثبات)';
        const fp = (await hasTool('ffprobe')) ? 'موجود ✅' : 'غير موجود (اختياري)';
        return m.reply(`${HEAD}
🔬 فحص الأدوات
◈ yt-dlp: ${ytv}
◈ ffmpeg: ${ff}
◈ ffprobe: ${fp}
◈ cookies.txt: ${fs.existsSync(COOKIES) ? 'موجود ✅' : 'غير موجود ❌'}
${SEP}`);
    }

    if (!text) {
        return m.reply(`${HEAD}
📥 تحميل من يوتيوب
${SEP}
📌 الاستخدام
◈ .شغل اسم الأغنية
📝 مثال
◈ .شغل حبيبتي
${SEP}
﴿ ${v.text} ﴾
📖 ${v.ref}
${SEP}`);
    }

    try {
        await react(m, '🔍');
        const r = await searchVideo(text);

        if (!r) {
            await react(m, '❌');
            return m.reply(`${HEAD}\n❌ لا توجد نتائج\n◈ جرب كلمة أخرى\n${SEP}`);
        }

        await react(m, '✅');

        const bodyText = `${HEAD}
🔍 نتيجة البحث
◈ ${r.title || 'بدون عنوان'}
◈ ⏱️ ${r.time || '؟'}
${SEP}
﴿ ${v.text} ﴾
📖 ${v.ref}
${SEP}
📌 اختر التحميل 👇
${SEP}`;

        try {
            await sendTwoButtons(conn, m, { bodyText, image: r.image, url: r.url });
        } catch (e) {
            console.error('[MD-YT] فشل إرسال الأزرار:', e);
            /* خطة بديلة: نص يشرح الأوامر */
            await m.reply(`${bodyText}\n◈ للصوت: .يوت_اغنيه ${r.url}\n◈ للفيديو: .يوتيوب3 ${r.url}`);
        }
    } catch (e) {
        console.error('[MD-YT] خطأ البحث:', e);
        await react(m, '❌');
        await m.reply(`${HEAD}\n❌ فشل البحث\n◈ ${String(e.message || '').slice(0, 60)}\n${SEP}`);
    }
}

/* ═══════════════════════════════════════════
   🎵 تحميل الصوت
   ═══════════════════════════════════════════ */
async function audioHandler(m, { conn, url }) {
    await react(m, '⏳');
    await m.reply(`${HEAD}\n⏳ جاري تحميل الصوت...\n${SEP}`);

    const videoId = getVideoId(url);
    const tmp = [];
    let ytErr = null;

    try {
        ensureTmp();
        let out = null;
        let title = 'صوت';

        /* 1) yt-dlp ثم تطبيع الصيغة */
        if (videoId) {
            try {
                const r = await ytdlpDownload(videoId, 'audio');
                tmp.push(r.filePath);
                out = await normalizeAudio(r.filePath);
                if (out.path !== r.filePath) tmp.push(out.path);
                title = r.title;
            } catch (e) {
                console.log('[MD-YT] yt-dlp صوت فشل:', String(e.message || e).slice(0, 150));
                ytErr = e;
                out = null;
            }
        }

        /* 2) APIs ثم تطبيع الصيغة */
        if (!out) {
            const r = await apiDownload(url, 'audio').catch(e => { throw ytErr ? new Error(ytError(ytErr)) : e; });
            const f = path.join(TMP_DIR, `api_a_${Date.now()}.bin`);
            fs.writeFileSync(f, r.buffer);
            tmp.push(f);
            out = await normalizeAudio(f);
            if (out.path !== f) tmp.push(out.path);
            title = r.title;
        }

        await conn.sendMessage(m.chat, {
            audio: { url: out.path },
            mimetype: out.mime,
            ptt: false,
            fileName: `${safeName(title)}.${out.ext}`
        }, { quoted: m });

        await react(m, '✅');
    } catch (err) {
        console.error('[MD-YT] خطأ الصوت:', err);
        await react(m, '❌');
        await m.reply(`${HEAD}\n❌ فشل تحميل الصوت\n◈ ${String(err.message || '').slice(0, 100)}\n${SEP}`);
    } finally {
        for (const f of tmp) { try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {} }
    }
}

/* ═══════════════════════════════════════════
   🎬 تحميل الفيديو
   ═══════════════════════════════════════════ */
async function videoHandler(m, { conn, url }) {
    const v = verse();
    await react(m, '⏳');
    await m.reply(`${HEAD}\n⏳ جاري تحميل الفيديو...\n${SEP}`);

    const videoId = getVideoId(url);
    const tmp = [];
    let ytErr = null;

    try {
        ensureTmp();
        let outPath = null;
        let title = 'فيديو';

        /* 1) yt-dlp + cookies ثم تطبيع الصيغة */
        if (videoId) {
            try {
                const r = await ytdlpDownload(videoId, 'video');
                tmp.push(r.filePath);
                outPath = await normalizeVideo(r.filePath);
                if (outPath !== r.filePath) tmp.push(outPath);
                title = r.title;
            } catch (e) {
                console.log('[MD-YT] yt-dlp فيديو فشل:', String(e.message || e).slice(0, 150));
                ytErr = e;
                outPath = null;
            }
        }

        /* 2) APIs ثم تطبيع الصيغة */
        if (!outPath) {
            const r = await apiDownload(url, 'video').catch(e => { throw ytErr ? new Error(ytError(ytErr)) : e; });
            const f = path.join(TMP_DIR, `api_v_${Date.now()}.bin`);
            fs.writeFileSync(f, r.buffer);
            tmp.push(f);
            outPath = await normalizeVideo(f);
            if (outPath !== f) tmp.push(outPath);
            title = r.title;
        }

        await conn.sendMessage(m.chat, {
            video: { url: outPath },
            mimetype: 'video/mp4',
            caption: `${HEAD}\n🎬 ${title}\n${SEP}\n﴿ ${v.text} ﴾\n📖 ${v.ref}\n${SEP}`
        }, { quoted: m });

        await react(m, '✅');
    } catch (err) {
        console.error('[MD-YT] خطأ الفيديو:', err);
        await react(m, '❌');
        await m.reply(`${HEAD}\n❌ فشل تحميل الفيديو\n◈ ${String(err.message || '').slice(0, 100)}\n${SEP}`);
    } finally {
        for (const f of tmp) { try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {} }
    }
}

/* ═══════════════════════════════════════════
   🎯 المعالج الرئيسي
   ═══════════════════════════════════════════ */
const handler = async (m, { conn, command, args, text }) => {
    const cmd = String(command || '').toLowerCase();
    const first = (args?.[0] || '').trim();
    const isUrl = /^https?:\/\//i.test(first);

    if (cmd === 'يوت_اغنيه' && isUrl) return audioHandler(m, { conn, url: first });
    if ((cmd === 'يوتيوب3' || cmd === 'يوتيوب') && isUrl) return videoHandler(m, { conn, url: first });

    /* أي أمر آخر (أو أمر تحميل بدون رابط) = بحث */
    return searchHandler(m, { conn, text });
};

handler.command = ['شغل', 'play', 'اغنية', 'اغنيه', 'فيديو', 'video', 'يوت_اغنيه', 'يوتيوب3'];
handler.category = 'downloads';

export default handler;
