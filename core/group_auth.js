// core/group_auth.js
// 🍁 KYRILLOS MD — فحص المشرفين والمطورين وحماية المشرفين (مركزي)
//
//  • resolveAuth(conn, m, extraIds)  → { isAdmin, isRAdmin, isBotAdmin, participants, groupMetadata }
//      يجلب بيانات المجموعة من الشبكة مع كاش قصير (لا يعتمد على conn.chats الذي قد يكون فارغاً أو قديماً)
//      ويطابق المرسل/البوت عبر id و lid و jid و phoneNumber وتحويل LID↔PN.
//  • installAdminGuard(conn)         → يغلّف groupParticipantsUpdate: لا يُطرد/يُنزَّل مشرف أو مطور أو البوت
//      إلا بأمر صريح من مطور (والبوت نفسه محمي دائماً). يعمل أيضاً على الطرد التلقائي (مضادات…).
//  • runWithActor(actor, fn)         → يربط تنفيذ الأمر بمن أصدره.
//  إيقاف الحماية: global.protectAdmins = false في settings.js

import { AsyncLocalStorage } from 'node:async_hooks'
import { normalizeWaJid, resolveWaJid } from './wa_identity.js'
import { getConfiguredDeveloperSets } from './developer_auth.js'

const als = new AsyncLocalStorage()
const cacheBySocket = new WeakMap()
const inflightBySocket = new WeakMap()
const NO_SOCKET = {}
const TTL = 60 * 1000
const FETCH_TIMEOUT = 2500

function socketMap(store, conn) {
  const key = conn && (typeof conn === 'object' || typeof conn === 'function') ? conn : NO_SOCKET
  let map = store.get(key)
  if (!map) { map = new Map(); store.set(key, map) }
  return map
}

export const runWithActor = (actor, fn) => als.run(actor, fn)
export const currentActor = () => als.getStore()

export function invalidateGroup(chat, conn) {
  const cache = socketMap(cacheBySocket, conn)
  if (chat) cache.delete(chat)
  else cache.clear()
}

/* ───────────── تطبيع المعرّفات ───────────── */
const norm = (j) => normalizeWaJid(j)
const digitsOf = (j) => String(j || '').split('@')[0].split(':')[0].replace(/\D/g, '')
const isLid = (j) => /@(lid|hosted\.lid)$/.test(String(j || ''))
const isPn = (j) => /@(s\.whatsapp\.net|c\.us|hosted)$/.test(String(j || '')) || /^\+?\d{8,15}$/.test(String(j || ''))
const asPn = (j) => { const n = norm(j); return /^\+?\d{8,15}$/.test(String(j || '')) ? `${digitsOf(j)}@s.whatsapp.net` : n }

function pIds(p) {
  return [p?.id, p?.lid, p?.jid, p?.phoneNumber, p?.pn].filter(Boolean).map(asPn).filter(Boolean)
}

async function lidMap(conn, id) {
  const out = []
  try {
    const m = conn?.signalRepository?.lidMapping
    if (!m) return out
    if (isLid(id) && typeof m.getPNForLID === 'function') {
      const pn = await m.getPNForLID(id)
      if (pn) out.push(asPn(pn))
    } else if (isPn(id) && typeof m.getLIDForPN === 'function') {
      const lid = await m.getLIDForPN(asPn(id))
      if (lid) out.push(norm(lid))
    }
  } catch { /* الخريطة اختيارية */ }
  return out
}

/* ───────────── بيانات المجموعة ───────────── */
export async function getMeta(conn, chat, force = false) {
  if (!chat || !String(chat).endsWith('@g.us')) return null
  const cache = socketMap(cacheBySocket, conn)
  const inflight = socketMap(inflightBySocket, conn)
  const hit = cache.get(chat)
  if (!force && hit && Date.now() - hit.t < TTL) return hit.meta
  if (inflight.has(chat)) return inflight.get(chat)
  const p = (async () => {
    let meta = null
    let timeoutId
    try {
      meta = await Promise.race([
        conn.groupMetadata(chat),
        new Promise((_, rej) => {
          timeoutId = setTimeout(() => rej(new Error('groupMetadata timeout')), FETCH_TIMEOUT)
          timeoutId.unref?.()
        })
      ])
    } catch { /* نرجع للكاش */ }
    finally { if (timeoutId) clearTimeout(timeoutId) }
    if (!meta?.participants?.length) meta = hit?.meta || conn.chats?.[chat]?.metadata || null
    if (meta?.participants?.length) {
      cache.delete(chat)
      cache.set(chat, { meta, t: Date.now() })
      if (cache.size > 1200) {
        const now = Date.now()
        for (const [key, value] of cache) if (now - value.t > TTL * 2) cache.delete(key)
        while (cache.size > 1000) cache.delete(cache.keys().next().value)
      }
    }
    return meta
  })().finally(() => inflight.delete(chat))
  inflight.set(chat, p)
  return p
}

/* ───────────── المطورون ───────────── */
function ownerSets() {
  // لقطة يتم تحميلها من settings.js فقط؛ لا نقرأ قوائم مالك يضيفها اتصال فرعي أثناء التشغيل.
  return getConfiguredDeveloperSets()
}

export async function idsAreOwner(conn, ids) {
  const { phones, lids } = ownerSets()
  const all = new Set()
  for (const x of ids.filter(Boolean)) {
    all.add(asPn(x))
    for (const y of await lidMap(conn, asPn(x))) all.add(y)
  }
  for (const x of all) {
    if (isLid(x)) { if (lids.has(digitsOf(x))) return true }
    else if (isPn(x)) { if (phones.has(digitsOf(x))) return true }
  }
  return false
}

/* ───────────── مطابقة مشارك ───────────── */
async function expandIds(conn, ids) {
  const set = new Set()
  for (const x of ids.filter(Boolean)) {
    const n = asPn(x)
    set.add(n)
    for (const y of await lidMap(conn, n)) set.add(y)
  }
  return set
}

function findParticipant(participants, idSet) {
  return participants.find(p => pIds(p).some(x => idSet.has(x))) || null
}

const adminLevel = (p) => (p?.admin === 'superadmin' ? 2 : p?.admin === 'admin' ? 1 : 0)

export async function resolveAuth(conn, m, extraIds = []) {
  const out = { isAdmin: false, isRAdmin: false, isBotAdmin: false, participants: [], groupMetadata: null }
  try {
    if (!m?.isGroup) return out
    const meta = await getMeta(conn, m.chat)
    if (!meta) return out
    const parts = meta.participants || []
    out.groupMetadata = meta
    out.participants = parts

    const senderIds = await expandIds(conn, [m.sender, m.key?.participant, m.key?.participantAlt, ...extraIds]
      .filter(x => x && !String(x).endsWith('@g.us') && !String(x).endsWith('@broadcast')))
    const me = findParticipant(parts, senderIds)
    const lvl = adminLevel(me)
    out.isAdmin = lvl > 0
    out.isRAdmin = lvl === 2

    const botIds = await expandIds(conn, [conn.user?.id, conn.user?.jid, conn.user?.lid])
    const bot = findParticipant(parts, botIds)
    out.isBotAdmin = adminLevel(bot) > 0
  } catch (e) {
    console.error('[group_auth] resolveAuth:', e?.message)
  }
  return out
}

/** يجعل m.isAdmin / m.isBotAdmin / m.isRAdmin تعكس القيمة الدقيقة (للبلوجينات التي تقرؤها مباشرة) */
export function applyAuthToMessage(m, auth, isOwner = false) {
  const def = (k, v) => { try { Object.defineProperty(m, k, { value: v, enumerable: true, configurable: true, writable: true }) } catch {} }
  def('isAdmin', !!(auth.isAdmin || isOwner))
  def('isRAdmin', !!auth.isRAdmin)
  // هذه الأعلام تعكس قرار المصادقة المركزي ولا تُستمد من fromMe.
  def('isOwner', !!isOwner)
  def('isROwner', !!isOwner)
  def('isBotAdmin', !!auth.isBotAdmin)
}

/* ───────────── حماية المشرفين ───────────── */
export function installAdminGuard(conn) {
  if (!conn || conn.__adminGuardInstalled || typeof conn.groupParticipantsUpdate !== 'function') return
  conn.__adminGuardInstalled = true
  const orig = conn.groupParticipantsUpdate.bind(conn)

  conn.groupParticipantsUpdate = async function (jid, participants, action, ...rest) {
    try {
      if (String(jid).endsWith('@g.us') && Array.isArray(participants)) {
        const meta = await getMeta(conn, jid)
        const parts = meta?.participants || []
        const resolved = []
        for (const t of participants) {
          const raw = typeof t === 'string' ? t : (t?.id || t?.jid || t?.phoneNumber || t?.lid || '')
          const aliases = await expandIds(conn, [raw])
          const matched = findParticipant(parts, aliases)
          const target = matched
            ? norm(matched.id || matched.jid || matched.phoneNumber || matched.lid)
            : await resolveWaJid(conn, raw, { prefer: 'pn' })
          resolved.push(target || norm(raw) || raw)
        }
        participants = [...new Set(resolved.filter(Boolean))]
      }

      if (global.protectAdmins !== false && (action === 'remove' || action === 'demote') && String(jid).endsWith('@g.us')) {
        const actor = als.getStore()
        const meta = await getMeta(conn, jid)
        const parts = meta?.participants || []
        const botSet = await expandIds(conn, [conn.user?.id, conn.user?.jid, conn.user?.lid])
        const allowed = []
        const blocked = []
        for (const tj of participants || []) {
          const tSet = await expandIds(conn, [tj])
          const p = findParticipant(parts, tSet)
          const isBot = [...tSet].some(x => botSet.has(x))
          if (isBot) { blocked.push({ jid: tj, why: 'bot' }); continue }
          if (actor?.isOwner) { allowed.push(tj); continue }
          const targetIsOwner = await idsAreOwner(conn, p ? pIds(p) : [...tSet])
          if (targetIsOwner) { blocked.push({ jid: tj, why: 'owner' }); continue }
          if (adminLevel(p) > 0) { blocked.push({ jid: tj, why: 'admin' }); continue }
          allowed.push(tj)
        }
        if (blocked.length && actor?.chat) {
          const names = blocked.map(b => '@' + digitsOf(b.jid)).join(' ')
          conn.sendMessage(actor.chat, {
            text: `🛡️ *محمي:* لا يمكن طرد/تنزيل ${names} (مشرف أو مطور أو البوت).`,
            mentions: blocked.map(b => b.jid)
          }).catch(() => {})
        }
        if (!allowed.length) return blocked.map(b => ({ status: '403', jid: b.jid, content: { attrs: { error: 'protected' } } }))
        participants = allowed
      }
    } catch (e) {
      console.error('[admin-guard]', e?.message)
    }
    const res = await orig(jid, participants, action, ...rest)
    if (action === 'promote' || action === 'demote' || action === 'remove' || action === 'add') invalidateGroup(jid, conn)
    return res
  }
}