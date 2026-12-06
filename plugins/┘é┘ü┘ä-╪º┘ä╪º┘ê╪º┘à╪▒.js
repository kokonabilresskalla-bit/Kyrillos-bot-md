// ═══════════════════════════════════════════════════════════════
// 🔒 قفل الأوامر — الأوامر للمشرفين فقط
// 📁 plugins/0-قفل-الاوامر.js  (الرقم 0 في الاسم ليُحمَّل أولاً)
// 📌 الأوامر: .قفل-الاوامر / .فتح-الاوامر
// 📌 المفتاح chat.adminOnly (يمكن التحكم به من .مضادات أيضاً)
// ═══════════════════════════════════════════════════════════════

const DEFAULT_PREFIX = '*/i!#$%+£¢€¥^°=¶∆×÷π√✓©®&.\\-.@'
const esc = (s) => s.replace(/[|\\{}()[\]^$+*.\-\^]/g, '\\$&')

function buildPrefix(p) {
    if (p.includes(',')) {
        return new RegExp('^(' + p.split(',').map(x => esc(x.trim())).join('|') + ')')
    }
    if (p === DEFAULT_PREFIX) return new RegExp('^[' + esc(p) + ']')
    return new RegExp('^' + esc(p))
}

// هل الكلمة أمر موجود فعلاً في أي إضافة؟
function hasCommand(command) {
    for (const plugin of Object.values(global.plugins || {})) {
        if (!plugin || !plugin.command) continue
        const list = Array.isArray(plugin.command) ? plugin.command : [plugin.command]
        for (const c of list) {
            if (c instanceof RegExp) { if (c.test(command)) return true }
            else if (String(c).toLowerCase() === command) return true
        }
    }
    return false
}

const isOwnerSender = async (_m, _conn, isROwner) => isROwner === true

const saveDb = async () => { try { if (global.db.save) await global.db.save() } catch {} }

/* ═══════════ أوامر القفل والفتح ═══════════ */
let handler = async (m, { command }) => {
    const chat = global.db.data.chats[m.chat] || (global.db.data.chats[m.chat] = {})
    const lock = String(command).startsWith('قفل')

    chat.adminOnly = lock
    if (!lock) delete chat.adminOnly
    await saveDb()

    return m.reply(lock
        ? '🍁🔒 *الملعب مقفول!*\n\nالأوامر الآن للمشرفين فقط.\n📌 للفتح: *.فتح-الاوامر*'
        : '🍁🔓 *تم فتح الملعب!*\n\nالأوامر متاحة لجميع الأعضاء ⚽')
}

/* ═══════════ الفلتر: يوقف أوامر غير المشرفين ═══════════ */
const lastWarn = new Map()

handler.before = async function (m, { conn, isROwner }) {
    if (!m.isGroup) return

    const chat = global.db.data.chats[m.chat]
    if (!chat?.adminOnly) return

    const text = (m.text || '').trim()
    if (!text) return

    // المشرفون والمطور مسموح لهم
    if (m.isAdmin || isROwner || await isOwnerSender(m, conn, isROwner)) return

    // هل الرسالة أمر حقيقي؟
    const settings = global.db.data.settings?.[conn.user.jid] || {}
    const matched = buildPrefix(settings.prefix || DEFAULT_PREFIX).exec(text)
    if (!matched) return
    const command = text.slice(matched[0].length).trim().split(/\s+/)[0]?.toLowerCase()
    if (!command || !hasCommand(command)) return

    // تحذير واحد كل 10 ثوانٍ لنفس الشخص (لتفادي السبام)
    const key = m.chat + '|' + m.sender
    if (Date.now() - (lastWarn.get(key) || 0) > 10000) {
        lastWarn.set(key, Date.now())
        await conn.sendMessage(m.chat, {
            text: '🍁🔒 *الأوامر للمشرفين فقط!*\n\nالملعب مقفول حالياً، تواصل مع أحد المشرفين ⚽'
        }, { quoted: m })
    }

    return 'STOP' // يوقف معالجة الرسالة في handler.js
}

handler.command = ['قفل-الاوامر', 'فتح-الاوامر', 'غلق_الاوامر', 'فتح_الاوامر']
handler.group = true
handler.admin = true

export default handler