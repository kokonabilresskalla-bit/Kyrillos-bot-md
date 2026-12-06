import { getConfiguredDeveloperNumbers } from '../core/developer_auth.js'
/*
🛡️ مضاد البوتات المخرّبة (الإضافة بالقوة / تعليق القروب) — نسخة آمنة للمشرفين

ما تغيّر عن النسخة السابقة:
 ✅ المشرفون وصاحب القروب والمالك والبوت نفسه لا يُطرَدون ولا يُسجَّلون في القائمة السوداء أبداً.
 ✅ التعرّف على المشرف يعمل مع الرقم العادي ومعرّف LID معاً (كان هذا سبب طرد المشرفين خطأً).
 ✅ لم يعد البوت "يُنزِّل" أحداً من الإشراف قبل طرده (حُذف مسار demote بالكامل).
 ✅ قبل أي عقوبة يتأكد من حالة الإشراف من بيانات القروب الحديثة، لا من ذاكرة قديمة.
 ✅ ترميم ذاتي: إن وُجد رقم مشرف في القائمة السوداء يُحذف منها تلقائياً ولا يُطرد.
 ✅ أوامر تنظيف: .مضاد_بوت تنظيف  |  .مضاد_بوت مسح <رقم>  |  .مضاد_بوت مسح الكل

الأوامر (للمالك):
  .مضاد_بوت                 ← الحالة
  .مضاد_بوت حظر <رقم>       ← إضافة للقائمة (أو رد على رسالته / منشنه)
  .مضاد_بوت فك <رقم>        ← حذف رقم من القائمة (نفس: مسح <رقم>)
  .مضاد_بوت قائمة           ← عرض القائمة
  .مضاد_بوت تنظيف           ← يحذف من القائمة كل رقم هو مشرف/صاحب في أي قروب للبوت (وأرقام المالك)
  .مضاد_بوت مسح الكل        ← يمسح القائمة السوداء بالكامل
  .مضاد_بوت فحص             ← يفحص القروب الحالي ويطرد أي رقم من القائمة (غير المشرفين)
  .مضاد_بوت قفل             ← قفل الإضافة في كل القروبات
  .مضاد_بوت فتح             ← (داخل القروب) إعادة فتح الكتابة ومعلومات القروب

شرط: البوت يجب أن يكون مشرفاً في القروب ليتمكن من الطرد.
*/

import fs from 'fs'
import path from 'path'

/* ═════ الإعدادات ═════ */
const LIMIT_ADDS = 1              // 1 = أول إضافة من عضو عادي تُطرد فوراً. ارفعها إلى 2 أو 3 إن أردت التساهل مع من يضيف صديقاً
const AUTO_LOCK_ADD_ALL = true    // يجعل الإضافة للمشرفين فقط في كل القروبات التي البوت مشرف فيها
const ENFORCE_EVERY_MIN = 15
const WINDOW_MS = 60_000
const LOCK_ADD_ON_ATTACK = true
const SHOW_ALERT = true
const SELF_SIGNATURE = /(البوت\s+حالياً\s+في\s+وضع\s*\*?\s*self|This bot is in \*?\s*self\s*\*? mode|\.mode\s+public)/i

const PROBE_ON_JOIN = false
const PROBE_TEXT = '.menu'

const DB_PATH = path.join(process.cwd(), 'database', 'antibot-blacklist.json')
const JOIN_STUBS = new Set([27, 31])   // 27 = إضافة عضو ، 31 = دخول بدعوة/رابط

/* ═════ أدوات ═════ */
const digits = (j) => String(j || '').split('@')[0].split(':')[0].replace(/\D/g, '')

/* مجموعة كل المعرّفات الرقمية (رقم + LID) من أي عدد من الحقول */
function idSet(...vals) {
  const s = new Set()
  for (const v of vals.flat()) { const d = digits(v); if (d) s.add(d) }
  return s
}

let BL = new Set()
try { BL = new Set(JSON.parse(fs.readFileSync(DB_PATH, 'utf8')).numbers || []) } catch { /* أول مرة */ }
function saveBL() {
  try {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })
    fs.writeFileSync(DB_PATH, JSON.stringify({ numbers: [...BL] }, null, 2))
  } catch (e) { console.error('[مضاد-بوت] تعذّر الحفظ:', e.message) }
}
const blockedAny = (ids) => [...ids].some(d => BL.has(d))
const blAdd = (ids) => { for (const d of ids) BL.add(d); saveBL() }
const blDelete = (ids) => { let n = 0; for (const d of ids) if (BL.delete(d)) n++; if (n) saveBL(); return n }

const ownerSet = () => idSet(getConfiguredDeveloperNumbers())
const botIds = (conn) => idSet(conn.user?.id, conn.user?.jid, conn.user?.lid)

/* ───── المشرفون: ذاكرة قصيرة + تحديث عند الشك ───── */
const adminCache = new Map()   // chat → { admins:Set, t }
function buildAdmins(md) {
  const admins = new Set()
  for (const x of [md?.owner, md?.ownerPn, md?.subjectOwner, md?.subjectOwnerPn]) { const d = digits(x); if (d) admins.add(d) }
  for (const p of md?.participants || []) {
    if (!p.admin) continue
    for (const d of idSet(p.id, p.jid, p.lid, p.phoneNumber)) admins.add(d)
  }
  return admins
}
async function loadAdmins(conn, chat, { fresh = false, participants } = {}) {
  if (Array.isArray(participants) && participants.length) {
    const a = buildAdmins({ participants })
    const old = adminCache.get(chat)?.admins
    if (old) for (const d of old) a.add(d)          // لا نُسقط معرّفات سابقة معروفة
    adminCache.set(chat, { admins: a, t: Date.now() })
    if (!fresh) return a
  }
  const c = adminCache.get(chat)
  if (!fresh && c && Date.now() - c.t < 5 * 60e3) return c.admins
  const md = await conn.groupMetadata(chat)          // قد يرمي خطأ: يتعامل معه المستدعي
  const admins = buildAdmins(md)
  adminCache.set(chat, { admins, t: Date.now() })
  return admins
}

/* هل أحد هذه المعرّفات محمي؟ (مالك البوت، البوت، مشرف، صاحب القروب) — نتحقق بالذاكرة ثم بتحديث حديث */
async function isProtected(conn, chat, ids, participants) {
  if ([...ids].some(d => ownerSet().has(d) || botIds(conn).has(d))) return true
  try {
    let admins = await loadAdmins(conn, chat, { participants })
    if ([...ids].some(d => admins.has(d))) return true
    admins = await loadAdmins(conn, chat, { fresh: true })   // تأكيد نهائي قبل أي عقوبة
    return [...ids].some(d => admins.has(d))
  } catch {
    return true      // إن تعذّر التأكد: نعتبره محمياً (الأمان أولاً)
  }
}

function stubTargets(m) {
  return (m.messageStubParameters || []).map(p => {
    try { const o = JSON.parse(p); return o.phoneNumber || o.pn || o.id || o.lid || p } catch { return p }
  }).filter(Boolean)
}
function stubIds(m) {
  const ids = new Set()
  for (const p of (m.messageStubParameters || [])) {
    try {
      const o = JSON.parse(p)
      for (const v of Object.values(o || {})) if (typeof v === 'string') ids.add(digits(v))
    } catch { ids.add(digits(p)) }
  }
  ids.delete('')
  return ids
}
const isUserJid = (j) => /@(s\.whatsapp\.net|lid)$/.test(String(j || ''))

/* الطرد فقط — بدون أي "تنزيل من الإشراف" */
async function expel(conn, chat, jid) {
  try { await conn.groupParticipantsUpdate(chat, [jid], 'remove'); return true } catch { return false }
}

const lastAlert = new Map()
async function alert(conn, chat, text) {
  if (!SHOW_ALERT) return
  const now = Date.now()
  if (now - (lastAlert.get(chat) || 0) < 15_000) return
  lastAlert.set(chat, now)
  try { await conn.sendMessage(chat, { text }) } catch { /* تجاهل */ }
}

const lockedAt = new Map()
async function lockAdd(conn, chat) {
  if (!LOCK_ADD_ON_ATTACK || typeof conn.groupMemberAddMode !== 'function') return
  if (Date.now() - (lockedAt.get(chat) || 0) < 10 * 60e3) return
  lockedAt.set(chat, Date.now())
  try { await conn.groupMemberAddMode(chat, 'admin_add') } catch { /* ليس مشرفاً */ }
}

const adds = new Map()
function recordAdd(key, n) {
  const now = Date.now()
  const list = (adds.get(key) || []).filter(x => now - x.t < WINDOW_MS)
  list.push({ t: now, n })
  adds.set(key, list)
  return list.reduce((s, x) => s + x.n, 0)
}

const lockdownAt = new Map()
async function lockdown(conn, chat, expelled) {
  const first = Date.now() - (lockdownAt.get(chat) || 0) > 120_000
  lockdownAt.set(chat, Date.now())
  if (!first) return
  const jobs = []
  if (typeof conn.groupMemberAddMode === 'function') jobs.push(conn.groupMemberAddMode(chat, 'admin_add').catch(() => {}))
  jobs.push(conn.groupSettingUpdate(chat, 'announcement').catch(() => {}))
  jobs.push(conn.groupSettingUpdate(chat, 'locked').catch(() => {}))
  await Promise.all(jobs)
  let adminJids = []
  try {
    const md = await conn.groupMetadata(chat)
    adminJids = (md.participants || []).filter(p => p.admin).map(p => p.id || p.jid).filter(Boolean).slice(0, 20)
  } catch { /* تجاهل */ }
  const tags = adminJids.map(j => '@' + digits(j)).join(' ')
  try {
    await conn.sendMessage(chat, {
      text: `🚨 *تنبيه للمشرفين* 🚨\n${expelled ? '🛡️ تم طرد حساب كان يضيف أعضاء بالقوة.\n' : ''}🔒 تم قفل القروب مؤقتاً: الإضافة + الكتابة + معلومات القروب.\n\n${tags}\n\nتأكدوا من الأعضاء ثم أرسلوا: *.مضاد_بوت فتح*`,
      mentions: adminJids
    })
  } catch { /* تجاهل */ }
}

/* قفل الإضافة وقائياً في كل القروبات */
function startEnforcer(conn) {
  if (!AUTO_LOCK_ADD_ALL || globalThis.__antibotEnforcer) return
  globalThis.__antibotEnforcer = true
  const run = async () => {
    const c = global.conn || conn
    try {
      if (typeof c.groupMemberAddMode !== 'function') return
      const groups = await c.groupFetchAllParticipating()
      const me = botIds(c)
      for (const g of Object.values(groups)) {
        const meP = (g.participants || []).find(p => idSet(p.id, p.jid, p.lid, p.phoneNumber).size && [...idSet(p.id, p.jid, p.lid, p.phoneNumber)].some(d => me.has(d)))
        if (!meP?.admin || g.memberAddMode === false) continue
        try { await c.groupMemberAddMode(g.id, 'admin_add') } catch { /* تجاهل */ }
        await new Promise(r => setTimeout(r, 1500))
      }
    } catch (e) { console.error('[مضاد-بوت] القفل الوقائي:', e.message) }
  }
  setTimeout(run, 20_000)
  const t = setInterval(run, ENFORCE_EVERY_MIN * 60e3)
  t.unref?.()
}

/* ═════ الحماية التلقائية ═════ */
const before = async function (m, { conn, participants } = {}) {
  try {
    if (!m?.isGroup || m.fromMe) return false
    const chat = m.chat
    startEnforcer(conn)
    if (participants?.length) { try { await loadAdmins(conn, chat, { participants }) } catch { /* */ } }

    /* (1) أحداث الانضمام */
    if (JOIN_STUBS.has(m.messageStubType)) {
      const joined = stubTargets(m)
      let adderRaw = m.messageStubType === 27 ? (m.participant || m.sender) : null
      if (!isUserJid(adderRaw) || stubIds(m).has(digits(adderRaw))) adderRaw = null
      const adderIds = adderRaw ? idSet(adderRaw, m.key?.participant, m.key?.participantAlt, m.sender) : new Set()

      for (const j of joined) {
        const jIds = idSet(j)
        if (blockedAny(jIds)) {
          if (await isProtected(conn, chat, jIds, participants)) { blDelete(jIds); continue }   // ترميم ذاتي
          const ok = await expel(conn, chat, String(j).includes('@') ? j : `${digits(j)}@s.whatsapp.net`)
          if (ok) await alert(conn, chat, '🛡️ تم طرد بوت مخرّب (قائمة سوداء) لحظة دخوله.')
        }
      }

      if (adderRaw && joined.length && !(await isProtected(conn, chat, adderIds, participants))) {
        const total = recordAdd([...adderIds][0], joined.length)
        if (total >= LIMIT_ADDS) {
          blAdd(adderIds)
          const [ok] = await Promise.all([expel(conn, chat, adderRaw), lockdown(conn, chat, true)])
          if (!ok) await alert(conn, chat, '⚠️ رُصد حساب يضيف أعضاء بالقوة لكن تعذّر طرده — اجعلوا البوت مشرفاً.')
        }
      } else if (adderRaw && joined.length) {
        const total = recordAdd([...adderIds][0], joined.length)
        if (total >= 3) await lockAdd(conn, chat)      // مشرف يضيف بكثرة: نقفل فقط ولا نطرد
      }

      if (PROBE_ON_JOIN && joined.length) { try { await conn.sendMessage(chat, { text: PROBE_TEXT }) } catch { /* */ } }
      return false
    }

    /* (2) رسالة "وضع self" المميزة للبوت المخرّب */
    const body = m.text || m.msg?.text || m.msg?.caption || ''
    const senderIds = idSet(m.sender, m.key?.participant, m.key?.participantAlt)
    if (body && SELF_SIGNATURE.test(body) && !(await isProtected(conn, chat, senderIds, participants))) {
      blAdd(senderIds)
      if (await expel(conn, chat, m.sender)) await alert(conn, chat, '🛡️ تم كشف وطرد بوت مخرّب وإضافته للقائمة السوداء.')
      return false
    }

    /* (3) حساب من القائمة السوداء تكلّم */
    if (blockedAny(senderIds)) {
      if (await isProtected(conn, chat, senderIds, participants)) blDelete(senderIds)   // مشرف مسجّل خطأً: نحذفه من القائمة
      else await expel(conn, chat, m.sender)
    }
  } catch (e) {
    console.error('[مضاد-بوت]', e.message)
  }
  return false
}

/* ═════ أوامر المالك ═════ */
const reply = (m, conn, t) => (typeof m.reply === 'function' ? m.reply(t) : conn.sendMessage(m.chat, { text: t }, { quoted: m }))

let handler = async (m, { conn, text }) => {
  const args = String(text || '').trim().split(/\s+/).filter(Boolean)
  const sub = (args.shift() || '').toLowerCase()
  const target = () => {
    const raw = args.join('').replace(/\D/g, '')
    return raw || digits(m.mentionedJid?.[0]) || digits(m.quoted?.sender)
  }

  if (sub === 'حظر' || sub === 'add') {
    const d = target()
    if (!d) return reply(m, conn, '📌 اكتب الرقم أو منشن الشخص أو رد على رسالته.\nمثال: .مضاد_بوت حظر 201XXXXXXXXX')
    BL.add(d); saveBL()
    return reply(m, conn, `✅ أُضيف ${d} للقائمة السوداء (${BL.size}).`)
  }

  if (sub === 'مسح' && (args[0] === 'الكل' || args[0] === 'all')) {
    const n = BL.size
    BL = new Set(); saveBL()
    return reply(m, conn, `🧹 تم مسح القائمة السوداء بالكامل (${n} رقم).`)
  }

  if (sub === 'فك' || sub === 'del' || sub === 'مسح') {
    const d = target()
    if (!d) return reply(m, conn, `📌 اكتب الرقم أو منشن الشخص.\nمثال: .مضاد_بوت ${sub} 201XXXXXXXXX\nأو لمسح الكل: .مضاد_بوت مسح الكل`)
    const ok = BL.delete(d); saveBL()
    return reply(m, conn, ok ? `✅ حُذف ${d} من القائمة.` : 'ℹ️ الرقم غير موجود في القائمة.')
  }

  if (sub === 'تنظيف' || sub === 'clean') {
    await reply(m, conn, '⏳ جاري فحص القروبات وتنظيف القائمة من المشرفين...')
    const protectedIds = new Set([...ownerSet(), ...botIds(conn)])
    let groupsCount = 0
    try {
      const groups = await conn.groupFetchAllParticipating()
      for (const g of Object.values(groups)) {
        groupsCount++
        for (const d of buildAdmins(g)) protectedIds.add(d)
      }
    } catch (e) { return reply(m, conn, '❌ تعذّر جلب القروبات: ' + e.message) }

    const removed = [...BL].filter(d => protectedIds.has(d))
    for (const d of removed) BL.delete(d)
    if (removed.length) saveBL()
    return reply(m, conn,
`🧹 *تم التنظيف*
◈ قروبات فُحصت: ${groupsCount}
◈ أرقام حُذفت من القائمة (مشرفون/أصحاب/مالك/البوت): ${removed.length}
◈ المتبقي في القائمة: ${BL.size}${removed.length ? '\n\n' + removed.slice(0, 20).map(x => '• ' + x).join('\n') + (removed.length > 20 ? '\n…' : '') : ''}`)
  }

  if (sub === 'قائمة' || sub === 'list') {
    if (!BL.size) return reply(m, conn, 'ℹ️ القائمة فارغة.')
    const all = [...BL]
    return reply(m, conn, `🚫 *القائمة السوداء (${all.length}):*\n${all.slice(0, 60).map(x => '• ' + x).join('\n')}${all.length > 60 ? `\n… و ${all.length - 60} رقم آخر` : ''}`)
  }

  if (sub === 'فحص' || sub === 'scan') {
    if (!m.isGroup) return reply(m, conn, 'ℹ️ هذا الأمر داخل القروب.')
    let metadata
    try { metadata = await conn.groupMetadata(m.chat) } catch (e) { return reply(m, conn, '❌ ' + e.message) }
    const admins = buildAdmins(metadata)
    let n = 0, skipped = 0
    for (const p of metadata.participants) {
      const ids = idSet(p.id, p.jid, p.lid, p.phoneNumber)
      if (!blockedAny(ids)) continue
      if ([...ids].some(d => admins.has(d) || ownerSet().has(d) || botIds(conn).has(d))) { blDelete(ids); skipped++; continue }
      if (await expel(conn, m.chat, p.id || p.jid)) n++
    }
    return reply(m, conn, `🛡️ تم طرد ${n} من القائمة السوداء.${skipped ? `\n🧹 حُذف ${skipped} مشرف/مالك من القائمة لأنه مسجّل خطأً.` : ''}`)
  }

  if (sub === 'فتح' || sub === 'open') {
    if (!m.isGroup) return reply(m, conn, 'ℹ️ هذا الأمر داخل القروب.')
    await Promise.all([
      conn.groupSettingUpdate(m.chat, 'not_announcement').catch(() => {}),
      conn.groupSettingUpdate(m.chat, 'unlocked').catch(() => {})
    ])
    return reply(m, conn, '🔓 تمت إعادة فتح الكتابة ومعلومات القروب. (الإضافة تبقى للمشرفين فقط)')
  }

  if (sub === 'قفل' || sub === 'lock') {
    if (typeof conn.groupMemberAddMode !== 'function') return reply(m, conn, '❌ نسخة Baileys عندك لا تدعم groupMemberAddMode.')
    await reply(m, conn, '⏳ جاري قفل الإضافة في القروبات...')
    let ok = 0, fail = 0
    const groups = Object.keys(await conn.groupFetchAllParticipating())
    for (const g of groups) {
      try { await conn.groupMemberAddMode(g, 'admin_add'); ok++ } catch { fail++ }
      await new Promise(r => setTimeout(r, 1200))
    }
    return reply(m, conn, `🔒 تم القفل في ${ok} قروب. تعذّر في ${fail} (البوت ليس مشرفاً فيها).`)
  }

  return reply(m, conn,
`🛡️ *مضاد البوتات المخرّبة*
🚫 القائمة السوداء: ${BL.size} رقم
⚙️ حد الإضافة: ${LIMIT_ADDS} أعضاء / ${WINDOW_MS / 1000} ثانية
👑 المشرفون وصاحب القروب والمالك محميون دائماً

.مضاد_بوت حظر <رقم>
.مضاد_بوت فك <رقم>   (أو: مسح <رقم>)
.مضاد_بوت قائمة
.مضاد_بوت تنظيف       (يحذف المشرفين من القائمة)
.مضاد_بوت مسح الكل    (يمسح كل القائمة)
.مضاد_بوت فحص
.مضاد_بوت قفل
.مضاد_بوت فتح  (داخل القروب)`)
}

handler.before = before
handler.help = ['مضاد_بوت']
handler.tags = ['owner']
handler.command = /^(مضاد_بوت|antibot2)$/i
handler.rowner = true

export default handler