/* ═══════════════════════════════════════════════════════════
   🔒 منع أوامر البوت في مجموعة معينة (نسخة التغليف — لا تعتمد على الترتيب)
   📁 plugins/_منع_الاوامر.js
   ✅ الأمر: .منع_الاوامر  (نفس الأمر يشغّل ويوقف) — للمشرفين والمطور
   ✅ يسري على كل البوتات (الأساسي + كل الفرعية) في المجموعة
   ✅ المشرفون والمطور يستخدمون الأوامر عادي حتى مع المنع
   ✅ المستثنى للأعضاء: تنصيب | تست | بوت | أمر الفتح نفسه
   ✅ يعيد التغليف تلقائياً بعد أي إعادة تحميل للإضافات
   ═══════════════════════════════════════════════════════════ */

import fs from 'fs'
import path from 'path'

/* الأوامر المسموحة للأعضاء داخل المجموعة الممنوعة (بدون بريفكس، حروف صغيرة) */
const ALLOWED = new Set([
    'تنصيب', 'jadibot', 'serbot', 'rentbot',
    'تست', 'بوت',
    'منع_الاوامر', 'منع_اوامر'
])

const WRAP_FLAG = '__noCmdWrapped'
const numOf = (j) => String(j || '').split('@')[0].split(':')[0]

/* ═══════════════════════════════════════════
   💾 حالة المنع المشتركة بين كل البوتات
   (مخزنة في global + ملف، فلا تعتمد على قاعدة بيانات كل بوت)
   ═══════════════════════════════════════════ */
const STORE_FILE = path.join(process.cwd(), 'database', 'no_commands.json')

if (!global.__noCmdChats) {
    global.__noCmdChats = new Set()
    try {
        const saved = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'))
        if (Array.isArray(saved)) saved.forEach(c => global.__noCmdChats.add(c))
    } catch {}
}
if (!global.__noCmdHandled) global.__noCmdHandled = new Set()

function saveStore() {
    try {
        fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true })
        fs.writeFileSync(STORE_FILE, JSON.stringify([...global.__noCmdChats]))
    } catch (e) {
        console.error('[منع_الاوامر] تعذّر حفظ الحالة:', e.message)
    }
}

const isBlockedChat = (chat) => global.__noCmdChats.has(chat)

/* ═══════════════════════════════════════════
   👑 هل المرسل مطور أو مشرف؟
   ═══════════════════════════════════════════ */
function isDev(_m, ctx) {
    return ctx?.isROwner === true
}

async function isGroupAdmin(m, ctx) {
    if (ctx?.isAdmin === true) return true
    const conn = ctx?.conn || ctx?.bot
    if (!conn) return false
    try {
        const meta = await conn.groupMetadata(m.chat)
        const me = numOf(m.sender)
        return meta.participants.some(p => p.admin &&
            [p.id, p.jid, p.lid, p.phoneNumber].filter(Boolean).some(v => numOf(v) === me))
    } catch {
        return false
    }
}

/* ═══════════════════════════════════════════
   🛑 قرار المنع
   ═══════════════════════════════════════════ */
async function shouldBlock(m, ctx) {
    if (!m?.isGroup) return false
    if (!isBlockedChat(m.chat)) return false

    let cmd = String(ctx?.command || '').toLowerCase().replace(/^[./!#]+/, '')
    if (!cmd) {
        const first = String(m.text || m.body || '').trim().split(/\s+/)[0] || ''
        cmd = first.toLowerCase().replace(/^[./!#]+/, '')
    }
    if (!cmd) return false
    if (ALLOWED.has(cmd)) return false

    /* المطور والمشرفون مستثنون من المنع */
    if (isDev(m, ctx)) return false
    if (await isGroupAdmin(m, ctx)) return false

    return true
}

/* ═══════════════════════════════════════════
   🎁 تغليف الإضافة: ننسخ كل خصائصها ونضيف الفحص
   ═══════════════════════════════════════════ */
function wrapPlugin(orig) {
    const wrapped = async function (m, ctx, ...rest) {
        let block = false
        try { block = await shouldBlock(m, ctx) } catch {}
        if (block) return            // صامت: لا ينفَّذ الأمر ولا يُرد
        return orig.call(this, m, ctx, ...rest)
    }

    for (const key of Reflect.ownKeys(orig)) {
        if (['length', 'name', 'prototype', 'arguments', 'caller'].includes(key)) continue
        try { Object.defineProperty(wrapped, key, Object.getOwnPropertyDescriptor(orig, key)) } catch {}
    }
    Object.defineProperty(wrapped, WRAP_FLAG, { value: true })
    return wrapped
}

function wrapAll() {
    const plugins = global.plugins
    if (!plugins) return 0
    let n = 0
    for (const key of Object.keys(plugins)) {
        const p = plugins[key]
        if (typeof p !== 'function' || p[WRAP_FLAG]) continue
        try {
            plugins[key] = wrapPlugin(p)
            n++
        } catch (e) {
            console.error('[منع_الاوامر] تعذّر تغليف', key, e.message)
        }
    }
    return n
}

/* تشغيل الحارس: تحديث مباشر بعد تحميل الإضافات أو إعادة تحميل أي بلوجين. */
if (global.__noCmdTimer) { clearInterval(global.__noCmdTimer); global.__noCmdTimer = null }
global.__noCmdRefresh = wrapAll
const first = wrapAll()
if (first) console.log(`🔒 [منع_الاوامر] جاهز — تم تغليف ${first} إضافة`)

/* ═══════════════════════════════════════════
   🔘 أمر التشغيل/الإيقاف
   ═══════════════════════════════════════════ */
const handler = async (m, ctx = {}) => {
    const conn = ctx.conn || ctx.bot
    if (!conn || !m.isGroup) return

    /* منع التنفيذ المزدوج: كل البوتات في المجموعة تستقبل نفس الرسالة،
       فنعالجها مرة واحدة فقط وإلا ألغى كل بوت عمل الآخر */
    const msgId = `${m.chat}:${m.key?.id || m.id}`
    if (global.__noCmdHandled.has(msgId)) return
    global.__noCmdHandled.add(msgId)
    setTimeout(() => global.__noCmdHandled.delete(msgId), 60000)

    /* الصلاحيات: مشرف أو مطور */
    const allowed = isDev(m, ctx) || await isGroupAdmin(m, ctx)
    if (!allowed) return m.reply('🎖️ هذا الأمر للمشرفين والمطور فقط.')

    const nowBlocked = !global.__noCmdChats.has(m.chat)
    if (nowBlocked) global.__noCmdChats.add(m.chat)
    else global.__noCmdChats.delete(m.chat)
    saveStore()

    return m.reply(nowBlocked
        ? '🔒 *تم منع أوامر البوتات في هذه المجموعة*\n> يسري على البوت الأساسي وكل البوتات الفرعية.\n> المشرفون والمطور غير متأثرين.\n> المسموح للأعضاء: تنصيب • تست • بوت\n> للإلغاء اكتب نفس الأمر.'
        : '🔓 *تم السماح بأوامر البوتات في هذه المجموعة*')
}

handler.command = /^(منع_الاوامر|منع_اوامر)$/i
handler.group = true

export default handler