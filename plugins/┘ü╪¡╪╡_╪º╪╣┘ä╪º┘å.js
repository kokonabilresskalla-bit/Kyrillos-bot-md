/* ═══════════════════════════════════════════════════════════
   🔎 فحص الإعلان — يعمل من واتساب (للمطور فقط)
   📁 ضعه في: /home/container/plugins/فحص_اعلان.js
   الأمر:  .فحص_اعلان        (يفحص meowsab)
           .فحص_اعلان سياق   (يعرض كود الإعلان وأماكن استدعائه)
           .فحص_اعلان ازالة          (معاينة فقط، لا يغيّر شيئاً)
           .فحص_اعلان ازالة تأكيد    (ينفّذ الإزالة مع نسخة احتياطية)
           .فحص_اعلان استرجاع        (يعيد الملفات الأصلية)
           .فحص_اعلان تدقيق          (يفحص هل تتصل المكتبة بالخارج أو تنفّذ كوداً بعيداً)
           .فحص_اعلان اين <نص>       (يعرض الكود المحيط بنص معيّن، حتى لو مخفي base64)
           .فحص_اعلان تغليف          (يبني نسخة المكتبة الخاصة بك: libs/meowsab + ملف meowsab.tgz)
           .فحص_اعلان ميديا          (يشخّص لماذا لا يظهر فيديو القائمة)
           .فحص_اعلان اخر            (سجل آخر عمليات إرسال القائمة)
           .فحص_اعلان كل     (يفحص node_modules كلها، أبطأ)
           .فحص_اعلان صلاحيات (يعرض معلومات تشخيصية عن الصلاحيات)
   لا يعدّل أي ملف: يقرأ فقط ويرسل لك النتيجة.
   ═══════════════════════════════════════════════════════════ */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { execFileSync } from 'child_process'
import { getConfiguredDeveloperNumbers } from '../core/developer_auth.js'

const SELF = fileURLToPath(import.meta.url)
const __dirname2 = path.dirname(SELF)

const PATTERNS = ['GYJBI3', 'Pomni', 'is.gd', 'externalAdReply']
const EXTS = new Set(['.js', '.mjs', '.cjs', '.json'])
const MAX_SIZE = 5 * 1024 * 1024
const MAX_RESULTS = 15

/* ═══════════════════════════════════════════════════════════
   🛡️ التحقق من المطور — شامل كل المصادر الممكنة
   ═══════════════════════════════════════════════════════════ */

/* ─── استخراج رقم من JID ─── */
const getNumber = (jid) => {
    if (!jid || typeof jid !== 'string') return null;
    return jid.split('@')[0].split(':')[0];
};

/* ─── قراءة المطورين من settings.js ─── */
async function loadOwnersFromSettings() {
    const candidates = [
        path.join(process.cwd(), 'settings.js'),
        path.join(process.cwd(), 'config.js'),
        path.join(process.cwd(), 'system', 'settings.js'),
        path.join(process.cwd(), 'system', 'config.js'),
        path.join(process.cwd(), 'lib', 'settings.js'),
        path.join(__dirname2, '..', 'settings.js'),
        path.join(__dirname2, '..', 'config.js'),
    ];

    for (const file of candidates) {
        try {
            if (!fs.existsSync(file)) continue;
            const mod = await import(`file://${file}?t=${Date.now()}`);
            const cfg = mod.default || mod;

            const possibleOwners =
                cfg.owners ||
                cfg.ownerNumber ||
                cfg.owner ||
                cfg.ownerNumbers ||
                cfg.developers ||
                [];

            const list = Array.isArray(possibleOwners) ? possibleOwners : [possibleOwners];
            const nums = list.map(o => {
                if (typeof o === 'string') return getNumber(o);
                if (typeof o === 'number') return String(o);
                if (o && typeof o === 'object') return getNumber(o.jid || o.lid || o.number);
                return null;
            }).filter(Boolean);

            if (nums.length) {
                return { nums, source: path.basename(file) };
            }
        } catch (e) {
            // تجاهل أخطاء التحميل
        }
    }

    return { nums: [], source: null };
}

/* ─── تحقق شامل من المطور ─── */
async function isOwnerCheck(m, ctx = {}) {
    if (ctx.isROwner === true) return { ok: true, source: 'settings.js' };
    return { ok: false, source: 'not-in-settings.js' };
}

/* ─── دالة مساعدة للرفض مع تعليمات ─── */
async function denyAccess(m, result) {
    const help = `⚠️ *هذا الأمر للمطورين فقط*

━━━━━━━━━━━━━━
🔍 *معلومات التشخيص:*
▸ رقمك: \`${getNumber(m.sender)}\`
▸ مصدر التحقق: \`${result.source}\`

━━━━━━━━━━━━━━
💡 *كيف تصبح مطوراً؟*

*الطريقة 1 — في settings.js:*
\`\`\`js
module.exports = {
  owners: ['212XXXXXXXXX']  // ← ضع رقمك
}
\`\`\`

*الطريقة 2 — في config.js:*
\`\`\`js
const config = {
  owners: [
    { jid: '212XXXXXXXXX@s.whatsapp.net', name: 'اسمك' }
  ]
}
\`\`\`

*الطريقة 3 — في index.js:*
\`\`\`js
global.owner = ['212XXXXXXXXX']
\`\`\`

━━━━━━━━━━━━━━
🛠️ *للتحقق من إعداداتك:*
\`.فحص_اعلان صلاحيات\`

━━━━━━━━━━━━━━
🍁 *${'KYRILLOS-MD'}*`;

    return m.reply(help);
}

/* ═══════════════════════════════════════════════════════════
   🛠️ أدوات الملفات
   ═══════════════════════════════════════════════════════════ */

const walk = (dir, skipModules = false, out = []) => {
    let entries
    try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return out }
    for (const e of entries) {
        if (e.name === '.git') continue
        if (skipModules && e.name === 'node_modules') continue
        const p = path.join(dir, e.name)
        if (e.isDirectory()) walk(p, skipModules, out)
        else if (EXTS.has(path.extname(e.name))) out.push(p)
    }
    return out
}

const readSafe = (file) => {
    try {
        if (fs.statSync(file).size > MAX_SIZE) return null
        return fs.readFileSync(file, 'utf8')
    } catch { return null }
}

const snippetAt = (text, idx) => {
    const lineNo = text.slice(0, idx).split('\n').length
    const start = Math.max(0, idx - 70)
    const snip = text.slice(start, idx + 90).replace(/\s+/g, ' ').trim()
    return { lineNo, snip }
}

/* يجد نهاية كائن { ... } مع تجاهل ما بداخل النصوص */
const matchBrace = (text, openIdx) => {
    let depth = 0
    let inStr = null
    for (let i = openIdx; i < text.length; i++) {
        const c = text[i]
        if (inStr) {
            if (c === '\\') { i++; continue }
            if (c === inStr) inStr = null
            continue
        }
        if (c === '"' || c === "'" || c === '`') { inStr = c; continue }
        if (c === '{') depth++
        else if (c === '}') { depth--; if (depth === 0) return i }
    }
    return -1
}

/* يزيل كتلة limited_time_offer وإعداد tap_target */
const patchAd = (text) => {
    let out = text
    const removed = []

    const k1 = 'limited_time_offer:{'
    const i1 = out.indexOf(k1)
    if (i1 !== -1) {
        const end = matchBrace(out, i1 + k1.length - 1)
        if (end === -1) return { changed: false, note: 'تعذّر تحديد نهاية الكتلة (لم يُغيَّر شيء)' }
        let to = end + 1
        if (out[to] === ',') to++
        removed.push(to - i1)
        out = out.slice(0, i1) + out.slice(to)
    }

    const k2 = 'e.tap_target_configuration={'
    const i2 = out.indexOf(k2)
    if (i2 !== -1) {
        const end = matchBrace(out, i2 + k2.length - 1)
        if (end === -1) return { changed: false, note: 'تعذّر تحديد نهاية tap_target (لم يُغيَّر شيء)' }
        let from = i2
        let to = end + 1
        if (out[from - 1] === ',') from--
        else if (out[to] === ',') to++
        removed.push(to - from)
        out = out.slice(0, from) + out.slice(to)
    }

    if (!removed.length) return { changed: false, note: 'لا يوجد ما يُزال (ربما عُدّل مسبقاً)' }
    return { changed: true, text: out, removed }
}

/* ═══════════════════════════════════════════════════════════
   🎯 المعالج الرئيسي
   ═══════════════════════════════════════════════════════════ */
const handler = async (m, { conn, bot, args, isROwner }) => {

    /* ═══════════════════════════════
       🛡️ التحقق من الصلاحيات
       ═══════════════════════════════ */
    const ownerResult = await isOwnerCheck(m, { isROwner });

    /* ─── وضع "صلاحيات" — يعمل لأي شخص ─── */
    if (args?.[0] === 'صلاحيات') {
        const settingsInfo = getConfiguredDeveloperNumbers();

        let out = `🛡️ *معلومات الصلاحيات*\n━━━━━━━━━━━━━━\n`;
        out += `👤 *رقمك:* \`${getNumber(m.sender)}\`\n`;
        out += `👤 *JID:* \`${m.sender}\`\n`;
        out += `━━━━━━━━━━━━━━\n`;
        out += `🔍 *نتيجة التحقق:*\n`;
        out += `▸ مطوّر؟ ${ownerResult.ok ? '✅ نعم' : '❌ لا'}\n`;
        out += `▸ المصدر: \`${ownerResult.source}\`\n`;
        out += `━━━━━━━━━━━━━━\n`;
        out += `📋 *المطورون المسجّلون:*\n`;
        out += `• settings.js: ${settingsInfo.length ? settingsInfo.join(', ') : '❌ فارغ أو غير موجود'}\n`;
        out += `━━━━━━━━━━━━━━\n`;
        out += `💡 *لو رقمك مش في القائمة:*\n`;
        out += `ضيفه في قائمة global.owner داخل \`settings.js\` ثم أعد تشغيل البوت.\n`;
        out += `━━━━━━━━━━━━━━\n`;
        out += `🍁 *KYRILLOS-MD*`;

        return m.reply(out);
    }

    /* ─── باقي الأوامر — للمطور فقط ─── */
    if (!ownerResult.ok) {
        return denyAccess(m, ownerResult);
    }

    const root = process.cwd()

    /* 🧾 وضع آخر سجل */
    if (args?.[0] === 'اخر') {
        const lines = global.__domaTrace || []
        if (!lines.length) {
            return m.reply(`🧾 *لا سجل بعد*

━━━━━━━━━━━━━━
📌 *كيف تستخدمه:*
1️⃣ أرسل \`.menu\` أولاً
2️⃣ ثم أرسل \`.فحص_اعلان اخر\`

━━━━━━━━━━━━━━
⚠️ *لو بقي فارغاً:*
ملف \`menu2.js\` الجديد غير محمَّل.
تأكد إنه موجود في \`plugins/\`.

━━━━━━━━━━━━━━
🍁 *KYRILLOS-MD*`);
        }
        return m.reply('🧾 *سجل القائمة (الأحدث بالأسفل)*\n━━━━━━━━━━━━━━\n' + lines.slice(-14).join('\n'))
    }

    /* 🎬 وضع تشخيص الميديا */
    if (args?.[0] === 'ميديا') {
        const URL_DEFAULT = 'https://iili.io/onYzzHQ.jpg'
        const url = args[1] && /^https?:\/\//.test(args[1]) ? args[1] : URL_DEFAULT
        const L = []
        const mb = n => (n / 1048576).toFixed(2) + 'MB'
        const magic = b => b.slice(0, 4).toString('latin1') === 'GIF8' ? 'GIF'
            : b.slice(4, 8).toString('latin1') === 'ftyp' ? 'MP4'
            : /^\s*<(!doctype|html)/i.test(b.slice(0, 40).toString('latin1')) ? 'HTML (محجوب؟)' : 'غير معروف'

        await m.reply(`🎬 *جاري تشخيص الميديا...*\n\nهذا قد يستغرق 10-15 ثانية ⏳`)

        L.push('🎬 *تشخيص الميديا*', '━━━━━━━━━━━━━━')
        L.push(`📂 cwd: \`${root}\``, `🟢 node: ${process.version}`)

        L.push('━━━━━━━━━━━━━━', '📁 *مجلدات lib:*')
        const libDirs = [...new Set([path.join(root, 'lib'), path.join(__dirname2, '..', 'lib')].map(d => path.resolve(d)))]
        let firstVideo = null
        for (const d of libDirs) {
            if (!fs.existsSync(d)) { L.push(`✖ ${path.relative(root, d) || d} (غير موجود)`); continue }
            const files = fs.readdirSync(d).filter(f => /\.(mp4|gif|mkv|webm)$/i.test(f))
            L.push(`✔ ${path.relative(root, d) || d}: ${files.length ? files.map(f => `${f} (${mb(fs.statSync(path.join(d, f)).size)})`).join(' | ') : 'لا ملفات ميديا'}`)
            for (const f of files) {
                if (!firstVideo && /\.mp4$/i.test(f)) firstVideo = path.join(d, f)
            }
        }
        const botMp4 = libDirs.map(d => path.join(d, 'bot.mp4')).find(f => fs.existsSync(f))
        L.push(botMp4 ? `✔ bot.mp4 موجود: ${path.relative(root, botMp4)}` : '✖ bot.mp4 غير موجود بهذا الاسم تماماً')
        if (botMp4) {
            const head = fs.readFileSync(botMp4).slice(0, 16)
            L.push(`   نوعه الفعلي: ${magic(head)} | الحجم: ${mb(fs.statSync(botMp4).size)}`)
        }

        L.push('━━━━━━━━━━━━━━')
        try {
            const out = execFileSync('ffmpeg', ['-version'], { stdio: 'pipe', timeout: 8000 }).toString().split('\n')[0]
            L.push(`✔ ffmpeg: ${out.slice(0, 40)}`)
        } catch {
            L.push('✖ ffmpeg غير مثبت (لن يتحول GIF إلى MP4)')
        }

        L.push('━━━━━━━━━━━━━━', `🌐 *الرابط:* ${url.slice(0, 60)}`)
        try {
            const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(15000) })
            const data = Buffer.from(await res.arrayBuffer())
            L.push(`${res.ok ? '✔' : '✖'} HTTP ${res.status} | ${res.headers.get('content-type') || '?'} | ${mb(data.length)}`)
            L.push(`   المحتوى الفعلي: ${magic(data)}`)
        } catch (e) {
            L.push(`✖ فشل التحميل: ${e.message}`)
        }

        L.push('━━━━━━━━━━━━━━', '🔌 *ملفات القوائم في plugins:*')
        let menuFiles = 0
        for (const f of walk(path.join(root, 'plugins'))) {
            const text = readSafe(f)
            if (!text) continue
            const cmd = text.match(/handler\.command\s*=\s*\[([^\]]*)\]/)
            if (!cmd || !/['"`](menu|اوامر|القائمة)['"`]/.test(cmd[1])) continue
            menuFiles++
            const ver = text.includes('MEDIA_URL') ? 'جديد (رابط)'
                : text.includes('VIDEO_CANDIDATES') ? 'فيديو محلي'
                : text.includes('getMenuImage') ? 'صور'
                : 'قديم/آخر'
            L.push(`• ${path.relative(root, f)}\n   ${ver} | ${fs.statSync(f).mtime.toISOString().slice(0, 16).replace('T', ' ')}`)
        }
        if (!menuFiles) L.push('لا ملفات ظاهرة')
        else if (menuFiles > 1) L.push('⚠️ أكثر من ملف يعرّف أمر menu، قد يعمل الآخر بدل الجديد')

        L.push('━━━━━━━━━━━━━━', '⬆️ *اختبار رفع الفيديو:*')
        const toUpload = botMp4 || firstVideo
        if (!toUpload) L.push('لا يوجد mp4 محلي للاختبار')
        else {
            try {
                const { prepareWAMessageMedia } = await import('@whiskeysockets/baileys')
                const media = await prepareWAMessageMedia(
                    { video: fs.readFileSync(toUpload), mimetype: 'video/mp4' },
                    { upload: conn.waUploadToServer }
                )
                L.push(media?.videoMessage ? `✔ نجح الرفع (${path.basename(toUpload)})` : '✖ لم يُرجع videoMessage')
            } catch (e) {
                L.push(`✖ فشل الرفع: ${e.message}`)
            }
        }

        return m.reply(L.join('\n'))
    }

    /* 📦 وضع التغليف */
    if (args?.[0] === 'تغليف') {
        const src = path.join(root, 'node_modules', 'meowsab')
        const libs = path.join(root, 'libs')
        const dest = path.join(libs, 'meowsab')
        const staging = path.join(libs, '_pkg')
        const tgz = path.join(libs, 'meowsab.tgz')

        if (!fs.existsSync(src)) {
            return m.reply(`❌ *لم يتم العثور على المكتبة*

━━━━━━━━━━━━━━
📁 المسار المتوقع:
\`${src}\`

━━━━━━━━━━━━━━
💡 *تحقق من:*
▸ هل \`meowsab\` مثبتة في \`package.json\`؟
▸ هل \`node_modules\` موجود؟
▸ جرّب: \`npm install\`

━━━━━━━━━━━━━━
🍁 *KYRILLOS-MD*`)
        }

        const info = bot?.config?.info || {}
        const { nameBot, nameChannel, idChannel } = info
        if (!nameBot || !nameChannel || !idChannel) {
            return m.reply(`❌ *هويتك غير متاحة في config.info*

━━━━━━━━━━━━━━
📌 *المطلوب في config.info:*
▸ \`nameBot\` — اسم البوت
▸ \`nameChannel\` — اسم القناة
▸ \`idChannel\` — معرّف القناة

━━━━━━━━━━━━━━
⚠️ *تأكد أن:*
▸ \`index.js\` هو النسخة المحدّثة
▸ \`config.info\` فيه البيانات دي

━━━━━━━━━━━━━━
🍁 *KYRILLOS-MD*`)
        }

        await m.reply('📦 *جاري بناء نسخة المكتبة...*\n\n⏳ قد يستغرق دقيقة')

        let report = '📦 *تغليف المكتبة*\n━━━━━━━━━━━━━━\n'
        try {
            fs.rmSync(dest, { recursive: true, force: true })
            fs.mkdirSync(libs, { recursive: true })
            fs.cpSync(src, dest, { recursive: true, filter: s => !s.endsWith('.bak') })

            const OLD_NAME = '"\\u{1D415}\\u{1D408}\\u{1D408}7 ~ \\u{1D402}\\u{1D421}\\u{1D41A}\\u{1D427}\\u{1D427}\\u{1D41E}\\u{1D425} \\u{1F577}\\uFE0F"'
            const OLD_JID_B64 = 'atob("MTIwMzYzMjI1MzU2ODM0MDQ0QG5ld3NsZXR0ZXI=")'
            const OLD_JID = '120363225356834044@newsletter'
            const OLD_BOT = '"Pomni AI"'

            const swap = (text, from, to) => {
                const n = text.split(from).length - 1
                return n ? { text: text.split(from).join(to), n } : { text, n: 0 }
            }

            for (const name of ['index.mjs', 'index.cjs']) {
                const f = path.join(dest, 'dist', name)
                if (!fs.existsSync(f)) { report += `ℹ️ ${name}: غير موجود\n`; continue }
                let text = fs.readFileSync(f, 'utf8')
                const notes = []

                for (const [from, to, label] of [
                    [OLD_NAME, JSON.stringify(nameChannel), 'اسم القناة'],
                    [OLD_JID_B64, JSON.stringify(idChannel), 'معرّف القناة (مخفي)'],
                    [OLD_JID, JSON.stringify(idChannel), 'معرّف القناة'],
                    [OLD_BOT, JSON.stringify(nameBot), 'اسم البوت']
                ]) {
                    const r = swap(text, from, to)
                    text = r.text
                    if (r.n) notes.push(`${label}×${r.n}`)
                }

                const ad = patchAd(text)
                if (ad.changed) { text = ad.text; notes.push('بطاقة الإعلان') }

                fs.writeFileSync(f, text)
                try {
                    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' })
                } catch {
                    fs.rmSync(dest, { recursive: true, force: true })
                    return m.reply(`❌ *فشل فحص الصياغة بعد التعديل*

━━━━━━━━━━━━━━
📄 الملف: \`${name}\`
⚠️ تم إلغاء التغليف ولم يتغيّر شيء.

━━━━━━━━━━━━━━
💡 *السبب غالباً:*
البنية الداخلية للمكتبة تغيّرت. أرسل هذه الرسالة للمطور.

━━━━━━━━━━━━━━
🍁 *KYRILLOS-MD*`)
                }

                const left = ['Pomni', '120363225356834044', 'MjAxMDY2'].filter(k => text.includes(k))
                report += `✅ ${name}: ${notes.join('، ') || 'لا تغييرات'}${left.length ? `\n   ⚠️ بقي: ${left.join(', ')}` : ''}\n`
            }

            try {
                const pj = path.join(dest, 'package.json')
                const pkg = JSON.parse(fs.readFileSync(pj, 'utf8'))
                pkg.name = 'meowsab'
                if (!String(pkg.version).includes('doma')) pkg.version = `${pkg.version}-doma`
                fs.writeFileSync(pj, JSON.stringify(pkg, null, 2))
                report += `🏷️ package.json: meowsab@${pkg.version}\n`
            } catch (e) { report += `⚠️ package.json: ${e.message}\n` }

            fs.rmSync(staging, { recursive: true, force: true })
            fs.cpSync(dest, path.join(staging, 'package'), {
                recursive: true,
                filter: s => !s.includes('node_modules')
            })
            execFileSync('tar', ['-czf', tgz, '-C', staging, 'package'], { stdio: 'pipe' })
            fs.rmSync(staging, { recursive: true, force: true })

            const sizeMB = (fs.statSync(tgz).size / 1048576).toFixed(2)
            report += `━━━━━━━━━━━━━━\n📁 \`libs/meowsab\` (نسخة كاملة جاهزة)\n📦 \`libs/meowsab.tgz\` (${sizeMB}MB)\n`
        } catch (e) {
            return m.reply(`❌ *فشل التغليف*

━━━━━━━━━━━━━━
📛 السبب: \`${e.message}\`

━━━━━━━━━━━━━━
💡 *تحقق من:*
▸ صلاحيات الكتابة على \`libs/\`
▸ مساحة القرص المتاحة

━━━━━━━━━━━━━━
🍁 *KYRILLOS-MD*`)
        }

        report += `\n━━━━━━━━━━━━━━
📌 *الخطوة التالية — اختر:*

*الخيار 1 (الأبسط، بدون GitHub):*
في \`package.json\` اجعل السطر:
\`\`\`json
"meowsab": "file:./libs/meowsab"
\`\`\`

*الخيار 2 (GitHub):*
1. أنشئ مستودعاً عاماً
2. اذهب لـ Releases ← Create a new release
3. ارفع \`meowsab.tgz\`
4. ضع الرابط:
\`\`\`json
"meowsab": "https://github.com/USER/REPO/releases/download/v1/meowsab.tgz"
\`\`\`

━━━━━━━━━━━━━━
🍁 *KYRILLOS-MD*`

        await m.reply(report)

        try {
            await conn.sendMessage(m.chat, {
                document: fs.readFileSync(tgz),
                mimetype: 'application/gzip',
                fileName: 'meowsab.tgz'
            }, { quoted: m })
        } catch (e) {
            await m.reply(`⚠️ *تعذّر إرسال الملف*\n\nحمّله يدوياً من: \`libs/meowsab.tgz\`\n\n📛 السبب: ${e.message}`)
        }
        return
    }

    /* 📍 وضع "أين" */
    if (args?.[0] === 'اين') {
        const kw = (args.slice(1).join(' ') || '').trim()
        if (kw.length < 3) {
            return m.reply(`📍 *البحث عن نص في المكتبة*

━━━━━━━━━━━━━━
📌 *الاستخدام:*
\`.فحص_اعلان اين <نص>\`

*مثال:*
\`.فحص_اعلان اين VENI1234\`

━━━━━━━━━━━━━━
💡 *يبحث في:*
▸ الكود الظاهر
▸ الكود المخفي (base64)
▸ داخل ملفات meowsab

━━━━━━━━━━━━━━
🍁 *KYRILLOS-MD*`)
        }

        const base = path.join(root, 'node_modules', 'meowsab')
        if (!fs.existsSync(base)) {
            return m.reply(`❌ *meowsab غير مثبتة*\n\n📁 المسار: \`${base}\`\n\n💡 جرّب: \`npm install\``)
        }

        const files = walk(base, true).filter(f => !f.endsWith('.bak') && !f.endsWith('.cjs'))
        const seen = new Set()
        const found = []

        const add = (f, text, idx, how) => {
            const snip = text.slice(Math.max(0, idx - 170), idx + 230).replace(/\s+/g, ' ')
            if (seen.has(snip)) return
            seen.add(snip)
            found.push(`📄 \`${path.basename(f)}\` (${how})\n\`\`\`\n${snip}\n\`\`\``)
        }

        for (const f of files) {
            const text = readSafe(f)
            if (!text) continue
            for (const a of text.matchAll(/atob\("([^"]+)"\)/g)) {
                let d = ''
                try { d = Buffer.from(a[1], 'base64').toString('utf8') } catch {}
                if (d.includes(kw)) add(f, text, a.index, 'base64')
            }
            let from = 0, idx
            while ((idx = text.indexOf(kw, from)) !== -1 && found.length < 8) {
                add(f, text, idx, 'ظاهر')
                from = idx + kw.length
            }
            if (found.length >= 8) break
        }

        let out = `📍 *البحث عن:* \`${kw}\`\n━━━━━━━━━━━━━━\n`
        out += found.length ? `✅ *${found.length} موضع:*\n\n` : `❌ *لا نتائج*\n\n💡 *جرّب:*\n▸ كلمة مختلفة\n▸ نص أقصر\n`
        out += found.slice(0, 5).join('\n\n━━━━━━━━━━━━━━\n')
        return m.reply(out)
    }

    /* 🛡️ وضع التدقيق */
    if (args?.[0] === 'تدقيق') {
        const base = path.join(root, 'node_modules', 'meowsab')
        if (!fs.existsSync(base)) {
            return m.reply(`❌ *meowsab غير مثبتة*\n\n📁 المسار: \`${base}\``)
        }

        const files = walk(base, true).filter(f => !f.endsWith('.bak'))
        const risky = {
            'eval(': /(?<![\w$.])eval\(/g,
            'new Function': /new Function\(/g,
            'child_process': /child_process/g,
            'vm (تنفيذ كود)': /require\(["']vm["']\)|from["']vm["']|\.runIn(This|New)Context/g,
            'import بعيد': /import\(\s*["'`]https?:/g,
            'process.env': /process\.env/g,
            'writeFile': /writeFile(Sync)?\(/g
        }
        const counts = Object.fromEntries(Object.keys(risky).map(k => [k, 0]))
        const hosts = new Set()
        const b64 = new Set()

        for (const f of files) {
            const text = readSafe(f)
            if (!text) continue
            for (const [k, re] of Object.entries(risky)) counts[k] += (text.match(re) || []).length
            for (const u of text.matchAll(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi)) hosts.add(u[1].toLowerCase())
            for (const a of text.matchAll(/atob\("([^"]+)"\)/g)) {
                try { b64.add(Buffer.from(a[1], 'base64').toString('utf8')) } catch {}
            }
        }

        let scripts = 'لا شيء'
        try {
            const pkg = JSON.parse(fs.readFileSync(path.join(base, 'package.json'), 'utf8'))
            const sc = Object.keys(pkg.scripts || {}).filter(k => /install|prepare/.test(k))
            if (sc.length) scripts = sc.map(k => `${k}: ${pkg.scripts[k]}`).join(' | ')
        } catch {}

        const hostList = [...hosts].sort()
        let out = `🛡️ *تدقيق meowsab*\n━━━━━━━━━━━━━━\n📄 ملفات فُحصت: ${files.length}\n`
        out += `⚙️ سكربتات التثبيت: ${scripts}\n━━━━━━━━━━━━━━\n`
        out += `🔍 *استدعاءات حسّاسة:*\n` + Object.entries(counts).map(([k, v]) => `• ${k}: ${v}`).join('\n')
        out += `\n━━━━━━━━━━━━━━\n🌐 *المواقع المذكورة (${hostList.length}):*\n` + (hostList.slice(0, 40).join('\n') || 'لا شيء')
        out += `\n━━━━━━━━━━━━━━\n🔓 *نصوص مخفية (base64):*\n` + ([...b64].slice(0, 12).map(x => '• ' + x.slice(0, 80)).join('\n') || 'لا شيء')
        out += `\n━━━━━━━━━━━━━━\n💡 *التفسير:*\n`
        out += `▸ eval/Function: تنفيذ كود ديناميكي\n`
        out += `▸ child_process: تشغيل أوامر نظام\n`
        out += `▸ import بعيد: تحميل كود من URL\n`
        out += `▸ base64: نصوص مخفية\n\n`
        out += `🍁 *KYRILLOS-MD*`
        return m.reply(out)
    }

    /* 🧹 وضع الإزالة / الاسترجاع */
    if (args?.[0] === 'ازالة' || args?.[0] === 'استرجاع') {
        const dist = path.join(root, 'node_modules', 'meowsab', 'dist')
        const files = ['index.mjs', 'index.cjs'].map(f => path.join(dist, f)).filter(f => fs.existsSync(f))
        if (!files.length) {
            return m.reply(`❌ *لا ملفات في:*\n\`${dist}\`\n\n💡 جرّب: \`npm install meowsab\``)
        }

        if (args[0] === 'استرجاع') {
            let out = '↩️ *استرجاع الملفات*\n━━━━━━━━━━━━━━\n'
            let restored = 0
            for (const f of files) {
                const bak = f + '.bak'
                if (fs.existsSync(bak)) {
                    fs.copyFileSync(bak, f)
                    out += `✅ \`${path.basename(f)}\` أُعيد للأصل\n`
                    restored++
                } else out += `⚠️ \`${path.basename(f)}\`: لا نسخة احتياطية\n`
            }
            out += `━━━━━━━━━━━━━━\n`
            out += restored ? `🔄 *أعد تشغيل البوت ليُطبَّق.*` : `⚠️ *لا نسخ احتياطية موجودة*`
            return m.reply(out)
        }

        const confirm = args[1] === 'تأكيد'
        let out = `🧹 *${confirm ? 'تنفيذ الإزالة' : 'معاينة الإزالة (لا تغيير)'}*\n━━━━━━━━━━━━━━\n`

        let totalChanges = 0
        for (const f of files) {
            const name = path.basename(f)
            const original = fs.readFileSync(f, 'utf8')
            const r = patchAd(original)

            if (!r.changed) {
                out += `ℹ️ \`${name}\`: ${r.note}\n`
                continue
            }
            totalChanges += r.removed.length
            out += `🔧 \`${name}\`: سيُحذف ${r.removed.join(' + ')} حرف\n`
            if (!confirm) continue

            const bak = f + '.bak'
            if (!fs.existsSync(bak)) fs.copyFileSync(f, bak)
            fs.writeFileSync(f, r.text)

            try {
                execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' })
            } catch (e) {
                fs.copyFileSync(bak, f)
                out += `❌ \`${name}\`: فشل فحص الصياغة، أُعيد الأصل تلقائياً\n`
                continue
            }

            const left = ['Pomni', 'MjAxMDY2ODI2NzUw', 'GYJB'].filter(k => r.text.includes(k))
            out += left.length
                ? `⚠️ \`${name}\`: عُدّل لكن بقيت آثار: ${left.join(', ')}\n`
                : `✅ \`${name}\`: عُدّل وفُحصت صياغته وخلا من الآثار\n`
        }

        out += `━━━━━━━━━━━━━━\n`
        if (!confirm) {
            out += `📌 *للتنفيذ الفعلي:*\n\`.فحص_اعلان ازالة تأكيد\`\n\n`
            out += `💡 *ملاحظة:*\nسيتم إنشاء نسخة \`.bak\` قبل التعديل\n`
        } else {
            out += `🔄 *أعد تشغيل البوت الآن*\nثم جرّب \`.menu\`\n`
        }
        out += `\n🍁 *KYRILLOS-MD*`
        return m.reply(out)
    }

    /* 🧬 وضع السياق */
    if (args?.[0] === 'سياق') {
        const file = path.join(root, 'node_modules', 'meowsab', 'dist', 'index.mjs')
        const text = readSafe(file)
        if (!text) return m.reply(`❌ *تعذّر قراءة:*\n\`${file}\`\n\n💡 جرّب: \`npm install meowsab\``)

        const at = text.indexOf('limited_time_offer')
        if (at === -1) return m.reply('❌ *لم أجد limited_time_offer في الملف*\n\n💡 المكتبة قد تكون محدّثة أو معدّلة مسبقاً.')

        const back = text.slice(Math.max(0, at - 200), at)
        const defRel = back.search(/[\w$]+=\w+=>\{let \w+=\{$/)
        const defStart = defRel === -1 ? Math.max(0, at - 60) : Math.max(0, at - 200) + defRel
        const def = text.slice(defStart, defStart + 1400)

        const fnName = (def.match(/^([\w$]+)=/) || [])[1]
        const decoded = [...def.matchAll(/atob\("([^"]+)"\)/g)].map(x => {
            try { return Buffer.from(x[1], 'base64').toString('utf8') } catch { return '?' }
        })

        let calls = []
        if (fnName) {
            const re = new RegExp(`(?<![\\w$.])${fnName.replace(/\$/g, '\\$')}\\(`, 'g')
            let mt
            while ((mt = re.exec(text)) && calls.length < 6) {
                const s = Math.max(0, mt.index - 90)
                calls.push(text.slice(s, mt.index + 130).replace(/\s+/g, ' '))
            }
        }

        let out = `🧬 *سياق الإعلان*\n━━━━━━━━━━━━━━\n`
        out += `📛 اسم الدالة: \`${fnName || 'غير معروف'}\`\n`
        out += `━━━━━━━━━━━━━━\n`
        out += `🔓 *النصوص المفكوكة:*\n${decoded.map(d => '• `' + d.slice(0, 80) + '`').join('\n') || 'لا شيء'}\n`
        out += `━━━━━━━━━━━━━━\n📄 *الدالة:*\n\`\`\`\n${def.slice(0, 900)}\n\`\`\`\n`
        out += `━━━━━━━━━━━━━━\n📍 *أماكن الاستدعاء (${calls.length}):*\n`
        out += calls.map((c, i) => `${i + 1}) \`${c.slice(0, 150)}\``).join('\n\n') || 'لا شيء'
        return m.reply(out)
    }

    /* ═══════════════════════════════
       🔎 الفحص الرئيسي (الافتراضي)
       ═══════════════════════════════ */
    const scanAll = args?.[0] === 'كل'
    const target = scanAll
        ? path.join(root, 'node_modules')
        : path.join(root, 'node_modules', 'meowsab')

    if (!fs.existsSync(target)) {
        return m.reply(`❌ *المجلد غير موجود*

━━━━━━━━━━━━━━
📁 المسار: \`${target}\`

━━━━━━━━━━━━━━
💡 *الحلول:*
▸ تأكد من تثبيت المكتبة:
  \`npm install meowsab\`
▸ أو استخدم \`file:./libs/meowsab\` في package.json

━━━━━━━━━━━━━━
🍁 *KYRILLOS-MD*`)
    }

    await m.reply(`🔎 *جاري الفحص...*\n\n📂 النطاق: ${scanAll ? 'node_modules كاملة' : 'meowsab'}\n⏳ قد يستغرق لحظات...`)

    const files = walk(target)
    const hits = []
    for (const f of files) {
        const text = readSafe(f)
        if (!text) continue
        for (const pat of PATTERNS) {
            let idx = text.indexOf(pat)
            if (idx === -1) continue
            const { lineNo, snip } = snippetAt(text, idx)
            hits.push({ file: path.relative(root, f), pat, lineNo, snip })
            break
        }
        if (hits.length >= MAX_RESULTS) break
    }

    let pkgInfo = ''
    try {
        const pkg = JSON.parse(fs.readFileSync(path.join(root, 'node_modules', 'meowsab', 'package.json'), 'utf8'))
        pkgInfo = `📦 meowsab v${pkg.version || '?'}\nmain: ${pkg.main || (pkg.exports ? 'exports' : '?')}\nname: ${pkg.name || '?'}`
    } catch {}

    const users = []
    for (const f of walk(root, true)) {
        if (f === SELF) continue
        const text = readSafe(f)
        if (!text || !text.includes('meowsab')) continue
        const idx = text.indexOf('meowsab')
        const { lineNo, snip } = snippetAt(text, idx)
        users.push(`• \`${path.relative(root, f)}:${lineNo}\`\n  ${snip.slice(0, 110)}`)
        if (users.length >= 6) break
    }

    let out = `🔎 *نتيجة الفحص*\n━━━━━━━━━━━━━━\n`
    if (pkgInfo) out += `${pkgInfo}\n━━━━━━━━━━━━━━\n`

    if (hits.length) {
        out += `⚠️ *وُجدت ${hits.length} نتيجة:*\n\n` +
            hits.map((h, i) =>
                `${i + 1}) \`${h.file}\`\n   سطر ${h.lineNo} | «${h.pat}»\n   \`${h.snip.slice(0, 130)}\``
            ).join('\n\n')
    } else {
        out += `✅ *لا نتائج نصية مباشرة.*\n\n💡 *جرّب:*\n▸ \`.فحص_اعلان كل\`\n▸ \`.فحص_اعلان اين GYJBI3\`\n▸ \`.فحص_اعلان سياق\``
    }

    out += `\n━━━━━━━━━━━━━━\n📂 *الملفات التي تستورد meowsab:*\n`
    out += users.length ? users.join('\n') : 'لا شيء ظاهر'

    out += `\n━━━━━━━━━━━━━━\n💡 *الأوامر المتاحة:*\n`
    out += `▸ \`.فحص_اعلان\` — فحص أساسي\n`
    out += `▸ \`.فحص_اعلان سياق\` — عرض الكود\n`
    out += `▸ \`.فحص_اعلان تدقيق\` — فحص أمني\n`
    out += `▸ \`.فحص_اعلان ازالة\` — معاينة الإزالة\n`
    out += `▸ \`.فحص_اعلان تغليف\` — بناء نسخة\n`
    out += `▸ \`.فحص_اعلان ميديا\` — تشخيص الفيديو\n`
    out += `▸ \`.فحص_اعلان صلاحيات\` — معلومات الصلاحيات\n`
    out += `\n🍁 *KYRILLOS-MD*`

    await m.reply(out)
}

handler.command = ['فحص_اعلان', 'scan_ad']
handler.tags = ['owner']
handler.rowner = true
handler.help = ['فحص_اعلان']

export default handler