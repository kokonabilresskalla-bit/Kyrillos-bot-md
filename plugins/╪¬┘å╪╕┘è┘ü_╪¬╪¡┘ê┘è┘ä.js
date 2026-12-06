// plugins/تنظيف_تحويل.js
// 🍁 KYRILLOS-MD - إزالة "حُوِّلت عدة مرات / البحث في الويب" من كل البوت
//
// سبب الظهور: وجود forwardingScore بقيمة كبيرة (مثل 999) في contextInfo.
// ✅ الأمر:  .تنظيف_تحويل          ← يحذف forwardingScore من كل ملفات البوت (مع نسخة احتياطية)
//            .تنظيف_تحويل فحص      ← فحص فقط بدون تعديل
//            .تنظيف_تحويل كل       ← يحذف forwardingScore ويحوّل isForwarded إلى false أيضاً
// ✅ حماية دائمة: أي رسالة تُرسل (حتى من ملفات جديدة) يُصفَّر فيها forwardingScore تلقائياً

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const ROOT = process.cwd()
const BACKUP_ROOT = path.join(ROOT, 'backup_forward')
const LINE = '🍁 ━━━━━━━━━━━━━━ 🍁'

/* مجلدات لا تُفحص أبداً */
const SKIP_DIRS = new Set([
    'node_modules', '.git', '.npm', '.cache', 'sessions', 'session', 'sesion',
    'auth', 'tmp', 'temp', 'database', 'logs', 'backup_forward'
])
const EXT = /\.(js|mjs|cjs)$/i
const MAX_FILE_SIZE = 2 * 1024 * 1024

/* الأنماط */
const SCORE_RE = /\s*\bforwardingScore\s*:\s*[\w.$]+\s*,?/g
const IS_FORWARDED_RE = /\bisForwarded\s*:\s*true\b/g

/* ═══════════════════════════════════════════
   🛡️ الحماية وقت التشغيل (بدون تعديل ملفات)
   ═══════════════════════════════════════════ */
function stripForward(obj, depth = 0, seen = new WeakSet()) {
    if (!obj || typeof obj !== 'object' || depth > 14) return
    if (ArrayBuffer.isView(obj) || obj instanceof ArrayBuffer || seen.has(obj)) return
    seen.add(obj)
    if ('forwardingScore' in obj) {
        try { obj.forwardingScore = 0 } catch {}
    }
    for (const k of Object.keys(obj)) {
        const v = obj[k]
        if (v && typeof v === 'object') stripForward(v, depth + 1, seen)
    }
}

function patchConn(conn) {
    if (!conn || conn.__noFwdScore) return
    for (const fn of ['relayMessage', 'sendMessage']) {
        const orig = conn[fn]
        if (typeof orig !== 'function') continue
        conn[fn] = function (jid, payload, ...rest) {
            try { stripForward(payload) } catch {}
            return orig.call(this, jid, payload, ...rest)
        }
    }
    conn.__noFwdScore = true
}

try { patchConn(global.conn) } catch {}

/* ═══════════════════════════════════════════
   📂 فحص وتعديل الملفات
   ═══════════════════════════════════════════ */
function walk(dir, out = []) {
    let items = []
    try { items = fs.readdirSync(dir, { withFileTypes: true }) } catch { return out }
    for (const it of items) {
        const full = path.join(dir, it.name)
        if (it.isDirectory()) {
            if (!SKIP_DIRS.has(it.name)) walk(full, out)
        } else if (EXT.test(it.name) && full !== __filename) {
            out.push(full)
        }
    }
    return out
}

function processFile(file, { write, all, backupDir }) {
    let size = 0
    try { size = fs.statSync(file).size } catch { return null }
    if (size > MAX_FILE_SIZE) return null

    let src
    try { src = fs.readFileSync(file, 'utf8') } catch { return null }

    const scoreCount = (src.match(SCORE_RE) || []).length
    const fwdCount = all ? (src.match(IS_FORWARDED_RE) || []).length : 0
    if (!scoreCount && !fwdCount) return null

    if (write) {
        let out = src.replace(SCORE_RE, '')
        if (all) out = out.replace(IS_FORWARDED_RE, 'isForwarded: false')

        /* نسخة احتياطية بنفس المسار النسبي */
        const rel = path.relative(ROOT, file)
        const backupPath = path.join(backupDir, rel)
        fs.mkdirSync(path.dirname(backupPath), { recursive: true })
        fs.writeFileSync(backupPath, src)

        fs.writeFileSync(file, out)
    }

    return { file: path.relative(ROOT, file), count: scoreCount + fwdCount }
}

/* ═══════════════════════════════════════════
   🎯 المعالج
   ═══════════════════════════════════════════ */
let handler = async (m, { conn, text }) => {
    patchConn(conn)

    const arg = String(text || '').trim()
    const dryRun = /^(فحص|check)$/i.test(arg)
    const all = /^(كل|all)$/i.test(arg)

    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})

    const files = walk(ROOT)
    const backupDir = path.join(BACKUP_ROOT, new Date().toISOString().replace(/[:.]/g, '-'))
    const changed = []
    let failed = 0

    for (const f of files) {
        try {
            const r = processFile(f, { write: !dryRun, all, backupDir })
            if (r) changed.push(r)
        } catch (e) {
            failed++
            console.error('[تنظيف_تحويل] فشل:', f, e.message)
        }
    }

    const total = changed.reduce((n, x) => n + x.count, 0)
    const list = changed.slice(0, 15).map(x => `◈ ${x.file} (${x.count})`).join('\n')
    const more = changed.length > 15 ? `\n◈ ... و${changed.length - 15} ملفات أخرى` : ''

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})

    if (!changed.length) {
        return m.reply(`${LINE}\n✅ *لا يوجد forwardingScore في أي ملف*\n📂 فُحص ${files.length} ملف\n🛡️ الحماية التلقائية مفعّلة وقت التشغيل\n${LINE}`)
    }

    if (dryRun) {
        return m.reply(`${LINE}\n🔍 *نتيجة الفحص (بدون تعديل)*\n📂 فُحص ${files.length} ملف\n⚠️ وُجد ${total} موضع في ${changed.length} ملف\n${list}${more}\n📌 للحذف اكتب: .تنظيف_تحويل\n${LINE}`)
    }

    return m.reply(`${LINE}\n🧹 *تم التنظيف بنجاح*\n📂 فُحص ${files.length} ملف\n✂️ حُذف ${total} موضع من ${changed.length} ملف\n${list}${more}\n💾 نسخة احتياطية: ${path.relative(ROOT, backupDir)}${failed ? `\n⚠️ فشل ${failed} ملف` : ''}\n♻️ أعد تشغيل البوت لتفعيل التعديلات\n${LINE}`)
}

/* حماية دائمة: كل بوت (حتى الفرعي) يُصحَّح عند أول رسالة يستقبلها */
handler.before = async function (m, { conn }) {
    patchConn(conn)
    return false
}

handler.help = ['تنظيف_تحويل']
handler.tags = ['owner']
handler.command = /^(تنظيف_تحويل|ازالة_تحويل)$/i
handler.rowner = true

export default handler