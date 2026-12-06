// core/private_guard.js
// 🍁 KYRILLOS-MD — حارس الخاص (الاستماع في الخاص + منع أي إرسال تلقائي فيه)
//
// الفكرة:
//   • الاستماع: البوت يستقبل رسائل الخاص ويمرّرها للأوامر والبلوجينات (before / all) كالمجموعات.
//   • المنع:   أي رسالة صادرة إلى الخاص لا تُرسَل إلا إذا كانت ردّاً على أمر صريح كتبه المستخدم.
//              كل ما يخرج من before / all أو من مؤقّتات وأحداث (ردود تلقائية، ذكاء، تحذيرات،
//              بطاقات القناة...) يُحجب بصمت. المجموعات والقنوات والحالات لا تتأثر إطلاقاً.
//
// كيف يعرف الحارس أن الإرسال "تلقائي"؟ عبر AsyncLocalStorage:
//   handler.js يشغّل الأمر الصريح داخل سياق kind:'command' والـ hooks داخل kind:'hook'.
//   أي إرسال في الخاص خارج سياق 'command' (أو داخل 'hook') = تلقائي = محجوب.
//
// الإعدادات تُحفظ في global.db.data.settings.privateChat (نفس مفتاح مفتاح «الخاص» في مضادات.js):
//   enabled   : true  → البوت يستمع في الخاص (false: يتجاهل غير المطورين، والمطور تعمل أوامره فقط)
//   scope     : 'all' | 'owners'   → من يستخدم البوت في الخاص
//   blockAuto : true  → منع الإرسال التلقائي في الخاص
//   exempt    : "a.js\nb.js" → بلوجينات مستثناة (يُسمح لـ before/all فيها بالإرسال في الخاص)
//   windowMin : نافذة التفاعل بالدقائق بعد أي أمر/زر (الافتراضي 15) — داخلها كل الردود مسموحة
//
// للمبرمج (استثناء مقصود من داخل بلوجين):
//   handler.allowPrivateAuto = true                           // هذا البلوجين مسموح له بـ before/all في الخاص
//   conn.sendMessage(jid, { ...content, allowPrivate: true })  // رسالة واحدة مسموحة
//   await global.privateGuard.allowSend(() => conn.sendMessage(...))  // مقطع كود مسموح

import { AsyncLocalStorage } from 'node:async_hooks'
import { getConfiguredDeveloperSets, isConfiguredDeveloperJid } from './developer_auth.js'

const als = new AsyncLocalStorage()

// الافتراضيات: تُقرأ من global.privateChat في settings.js ثم تُغلَّف بما هو محفوظ في قاعدة البيانات
const DEFAULTS = Object.freeze({
    enabled: true,        // البوت يستمع في الخاص
    scope: 'all',         // 'all' الجميع | 'owners' المطورون فقط
    blockAuto: true,      // حماية: لا رسائل تلقائية لمن لم يخاطب البوت
    exempt: '',
    windowMin: 15         // نافذة المحادثة (دقائق) بعد أي أمر/زر: كل الردود (ألعاب، مؤقّتات، before) مسموحة خلالها
})
const userDefaults = () => {
    const g = (typeof global !== 'undefined' && global.privateChat && typeof global.privateChat === 'object') ? global.privateChat : {}
    return {
        enabled: g.listen !== false && g.enabled !== false,
        scope: g.scope === 'owners' ? 'owners' : DEFAULTS.scope,
        blockAuto: g.blockAuto !== undefined ? !!g.blockAuto : DEFAULTS.blockAuto,
        exempt: typeof g.exempt === 'string' ? g.exempt : DEFAULTS.exempt,
        windowMin: Number.isFinite(+g.windowMin) && +g.windowMin > 0 ? Math.min(+g.windowMin, 1440) : DEFAULTS.windowMin
    }
}

const PASS = Object.freeze({ block: false })

/* ───────────── JIDs ───────────── */
const userPart = (jid) => String(jid || '').trim().split('@')[0].split(':')[0].replace(/^\+/, '')
export const isPrivateJid = (jid) => typeof jid === 'string' && /@(s\.whatsapp\.net|c\.us|lid|hosted\.lid|hosted)$/.test(jid)

const ownerSet = () => getConfiguredDeveloperSets().phones
const ownerLidSet = () => getConfiguredDeveloperSets().lids

// هل هذا المعرّف ضمن مطوري settings.js فقط؟
export function isOwnerJid(jid) {
    return isConfiguredDeveloperJid(jid)
}

/* ───────────── الإعدادات ───────────── */
export function getConfig() {
    const d = userDefaults()
    let raw = {}
    try { raw = global.db?.data?.settings?.privateChat || {} } catch { /* قاعدة البيانات لم تُحمَّل بعد */ }
    if (typeof raw !== 'object') raw = {}
    const win = Number.isFinite(+raw.windowMin) && +raw.windowMin > 0 ? Math.min(+raw.windowMin, 1440) : d.windowMin
    return {
        enabled: raw.enabled !== undefined ? raw.enabled !== false : d.enabled,
        scope: raw.scope !== undefined ? (raw.scope === 'owners' ? 'owners' : 'all') : d.scope,
        blockAuto: raw.blockAuto !== undefined ? raw.blockAuto !== false : d.blockAuto,
        exempt: typeof raw.exempt === 'string' ? raw.exempt : d.exempt,
        windowMin: win
    }
}

export function setConfig(patch = {}) {
    if (!global.db?.data) return getConfig()
    if (!global.db.data.settings) global.db.data.settings = {}
    const cur = global.db.data.settings.privateChat
    const next = (cur && typeof cur === 'object') ? { ...cur } : {}
    if ('enabled' in patch) next.enabled = !!patch.enabled
    if ('scope' in patch) next.scope = patch.scope === 'owners' ? 'owners' : 'all'
    if ('blockAuto' in patch) next.blockAuto = !!patch.blockAuto
    if ('exempt' in patch) next.exempt = String(patch.exempt || '')
    if ('windowMin' in patch) next.windowMin = Math.max(1, Math.min(1440, Math.round(+patch.windowMin) || DEFAULTS.windowMin))
    global.db.data.settings.privateChat = next
    try { const p = global.db.save?.(); if (p?.catch) p.catch(() => {}) } catch { /* الحفظ الدوري كافٍ */ }
    return getConfig()
}

// يُستدعى مرة واحدة بعد تحميل قاعدة البيانات: يفرض التشغيل عند الإقلاع حتى لو كان محفوظاً «معطّل» من تجربة سابقة
let __booted = false
export function bootEnable() {
    if (__booted) return getConfig()
    __booted = true
    const g = global.privateChat || {}
    if (g.forceOnBoot === false) return getConfig()           // يحترم المحفوظ
    const d = userDefaults()
    const cfg = setConfig({ enabled: d.enabled, scope: d.scope })
    console.log(`[PRIVATE] 📩 الخاص ${cfg.enabled ? 'مفعّل' : 'معطّل'} عند الإقلاع — ${cfg.scope === 'all' ? 'للجميع' : 'للمطورين'}${cfg.blockAuto ? ` — حماية ذكية (نافذة ${cfg.windowMin}د)` : ' — بلا حماية'}`)
    return cfg
}

export const getExempt = () => getConfig().exempt.split('\n').map(s => s.trim()).filter(Boolean)
export const isExempt = (pluginName) => !!pluginName && getExempt().includes(pluginName)
export function addExempt(name) {
    const list = new Set(getExempt()); list.add(name)
    return setConfig({ exempt: [...list].join('\n') })
}
export function removeExempt(name) {
    const list = getExempt().filter(x => x !== name)
    return setConfig({ exempt: list.join('\n') })
}

/* ───────────── نافذة المحادثة ─────────────
   أي أمر صريح أو ضغط زر في الخاص يفتح «نافذة» لتلك المحادثة (windowMin دقيقة، وتتجدد مع كل رسالة).
   داخل النافذة: كل الردود مسموحة (ألعاب، مؤقّتات، before/all) لأن المستخدم هو من بدأ التفاعل.
   خارجها: يُحجب فقط ما لم يطلبه أحد (ردود تلقائية على دردشة عادية، بث، أحداث). */
const windows = new Map()   // userPart → وقت الانتهاء
const windowAliases = (m) => {
    const key = m?.key || {}
    const out = new Set()
    for (const j of [m?.chat, key.remoteJid, key.remoteJidAlt, m?.sender, m?.senderPn, m?.senderLid, key.participant, key.participantAlt, key.participantPn]) if (j && isPrivateJid(j)) out.add(userPart(j))
    return out
}
export function openWindow(m) {
    if (!m || !isPrivateJid(m.chat)) return
    const ms = getConfig().windowMin * 60000
    const until = Date.now() + ms
    for (const a of windowAliases(m)) windows.set(a, until)
    if (windows.size > 3000) { const now = Date.now(); for (const [k, t] of windows) if (t < now) windows.delete(k) }
}
export function touchWindow(m) {          // يجدد نافذة مفتوحة فقط (رسالة عادية لا تفتح نافذة جديدة)
    if (!m || !isPrivateJid(m.chat)) return
    const now = Date.now()
    const al = [...windowAliases(m)]
    if (al.some(a => (windows.get(a) || 0) > now)) openWindow(m)
}
export const hasWindow = (jid) => (windows.get(userPart(jid)) || 0) > Date.now()
export const closeWindows = () => windows.clear()
export const windowCount = () => { const now = Date.now(); let n = 0; for (const t of windows.values()) if (t > now) n++; return n }

/* ───────────── السياق (أمر صريح / hook) ───────────── */
export function makeContext(m, extra = {}) {
    const aliases = new Set()
    const key = m?.key || {}
    for (const j of [m?.chat, key.remoteJid, key.remoteJidAlt, m?.sender, m?.senderPn, m?.senderLid, key.participant, key.participantAlt, key.participantPn]) {
        if (j && !String(j).endsWith('@g.us') && !String(j).endsWith('@broadcast')) aliases.add(userPart(j))
    }
    return { chat: m?.chat, aliases, ...extra }
}
export const runWithContext = (ctx, fn) => als.run(ctx, fn)
export const getContext = () => als.getStore()

// يشغّل المقطع بإذن إرسال كامل (للاستثناءات المقصودة)
export function allowSend(fn) {
    const parent = als.getStore() || {}
    return als.run({ ...parent, kind: 'allowed' }, fn)
}

/* ───────────── سجل المحجوب (للوحة التحكم) ───────────── */
const stats = { blocked: 0, since: Date.now(), recent: [] }
const logThrottle = new Map()

function note(jid, reason) {
    stats.blocked++
    stats.recent.push({ t: Date.now(), jid, reason })
    if (stats.recent.length > 30) stats.recent.shift()
    const k = `${userPart(jid)}|${reason}`
    const last = logThrottle.get(k) || 0
    if (Date.now() - last > 30000) {
        logThrottle.set(k, Date.now())
        if (logThrottle.size > 500) logThrottle.clear()
        console.log(`[PRIVATE-GUARD] 🚫 حُجب إرسال تلقائي إلى ${userPart(jid)} — ${reason}`)
    }
}
export const getStats = () => ({ blocked: stats.blocked, since: stats.since, recent: [...stats.recent] })
export const resetStats = () => { stats.blocked = 0; stats.since = Date.now(); stats.recent.length = 0 }

/* ───────────── الصادر ───────────── */
// رسائل داخلية لا تُعدّ رسالة للمستخدم (مفاتيح التشفير، بروتوكول داخلي...)
function isInternalMessage(message) {
    if (!message || typeof message !== 'object') return false
    const keys = Object.keys(message).filter(k => message[k] != null && k !== 'messageContextInfo')
    if (!keys.length) return true
    if (keys.every(k => k === 'senderKeyDistributionMessage')) return true
    if (keys.length === 1 && keys[0] === 'protocolMessage') {
        const t = message.protocolMessage?.type
        // REVOKE=0 و MESSAGE_EDIT=14 يعاملان كرسائل عادية، البقية داخلية
        return !(t === 0 || t === 'REVOKE' || t === 14 || t === 'MESSAGE_EDIT')
    }
    return false
}

// القرار الوحيد: هل يُسمح بالإرسال إلى هذا الـ jid الآن؟  → { block, reason }
export function checkOutbound(jid, { message, selfJid, allow, silent } = {}) {
    if (!isPrivateJid(jid)) return PASS
    if (selfJid && userPart(jid) === userPart(selfJid)) return PASS      // محادثة البوت مع نفسه
    if (message && isInternalMessage(message)) return PASS

    const cfg = getConfig()
    if (!cfg.blockAuto || allow) return PASS

    const ctx = als.getStore()
    if (ctx?.kind === 'allowed') return PASS

    if (hasWindow(jid)) return PASS                                      // المستخدم يتفاعل الآن: كل الردود مسموحة

    let reason
    if (ctx?.kind === 'command') {
        // رد على صاحب الأمر نفسه ✔ — أمر مطور يراسل غيره (إذاعة مثلاً) ✔ — غير ذلك ✖
        if (ctx.aliases?.has(userPart(jid)) || ctx.isOwner) return PASS
        reason = 'أمر مستخدم عادي يحاول مراسلة خاص آخر'
    } else if (ctx?.kind === 'hook') {
        if (ctx.exempt || ctx.isOwner) return PASS
        reason = `رد تلقائي من البلوجين ${ctx.plugin || '؟'} (${ctx.hook || 'hook'})`
    } else {
        reason = 'إرسال تلقائي خارج أي أمر (مؤقّت/حدث) ولا نافذة تفاعل مفتوحة'
    }
    if (!silent) note(jid, reason)
    return { block: true, reason }
}

// قيمة إرجاع تشبه نتيجة sendMessage كي لا ينهار البلوجين الذي ينتظر key
export function blockedMessage(jid, selfJid) {
    return {
        key: { remoteJid: jid, fromMe: true, id: 'BLOCKED' + Date.now().toString(36).toUpperCase() },
        message: null,
        messageTimestamp: Math.floor(Date.now() / 1000),
        status: 0,
        participant: selfJid,
        blocked: true
    }
}

/* ───────────── الوارد ───────────── */
// يقرر ماذا يفعل المعالج برسالة خاصة: { drop, hooks, reason }
export function inboundVerdict(m, { isROwner = false, type, selfJids = [] } = {}) {
    if (!isPrivateJid(m?.chat)) return { drop: false, hooks: true }
    if (m?.fromMe) {
        // صدى ما أرسله البوت نفسه (معرّفات يولّدها البوت) → يُتجاهل دائماً لمنع التكرار
        if (m.isBaileys) return { drop: true, hooks: false, reason: 'صدى البوت' }
        // رسالتك أنت من هاتفك (البوت على رقمك): تُقبل في محادثتك مع نفسك فقط، بأي نوع (notify/append)
        const selfSet = new Set((selfJids || []).filter(Boolean).map(userPart))
        const chatU = userPart(m.chat)
        if (selfSet.size && !selfSet.has(chatU)) return { drop: true, hooks: false, reason: 'رسالة صادرة لمحادثة أخرى' }
        return { drop: false, hooks: true }
    }
    const cfg = getConfig()
    if (isROwner) return { drop: false, hooks: cfg.enabled }
    if (!cfg.enabled) return { drop: true, hooks: false, reason: 'الخاص معطّل' }
    if (cfg.scope === 'owners') return { drop: true, hooks: false, reason: 'الخاص للمطورين فقط' }
    return { drop: false, hooks: true }
}

const privateGuard = {
    isPrivateJid, isOwnerJid,
    getConfig, setConfig, bootEnable, getExempt, isExempt, addExempt, removeExempt,
    openWindow, touchWindow, hasWindow, closeWindows, windowCount,
    makeContext, runWithContext, getContext, allowSend,
    checkOutbound, blockedMessage, inboundVerdict,
    getStats, resetStats
}
export default privateGuard
global.privateGuard = privateGuard
