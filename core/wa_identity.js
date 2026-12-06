// 🍁 KYRILLOS MD — طبقة موحّدة لهوية واتساب (PN / LID / JID)
// لا تُحوِّل أرقام LID إلى أرقام هاتف بالتخمين. التحويل يتم فقط عبر lidMapping الموثوق من Baileys.

const CACHE_TTL = 5 * 60 * 1000
// كل socket له خريطة LID↔PN مستقلة؛ لا نشارك نتائج الحساب الرئيسي مع الفرعيين.
let mappingCaches = new WeakMap()
let mappingInflights = new WeakMap()
const NO_CONN = {}

function mapsFor(store, conn) {
  const owner = conn && (typeof conn === 'object' || typeof conn === 'function') ? conn : NO_CONN
  let map = store.get(owner)
  if (!map) { map = new Map(); store.set(owner, map) }
  return map
}

const clean = (v) => String(v ?? '').trim()
const splitJid = (v) => {
  const raw = clean(v)
  const at = raw.lastIndexOf('@')
  if (at < 0) return { user: raw, server: '' }
  return { user: raw.slice(0, at), server: raw.slice(at + 1).toLowerCase() }
}

export function normalizeWaJid(value) {
  if (typeof value === 'number' && Number.isFinite(value)) value = String(Math.trunc(value))
  const raw = clean(value)
  if (!raw) return ''
  if (/^\+?[\d\s().-]{8,24}$/.test(raw)) {
    let digits = raw.replace(/\D/g, '')
    if (digits.startsWith('00')) digits = digits.slice(2)
    if (/^\d{8,15}$/.test(digits)) return `${digits}@s.whatsapp.net`
  }

  const { user, server } = splitJid(raw)
  if (!server) return raw
  const baseUser = user.split(':')[0]
  if (!baseUser) return ''
  if (server === 'c.us') return `${baseUser.replace(/^\+/, '')}@s.whatsapp.net`
  if ((server === 's.whatsapp.net' || server === 'hosted') && /^\+?\d{8,15}$/.test(baseUser)) {
    const digits = baseUser.replace(/\D/g, '')
    return `${digits}@${server}`
  }
  return `${baseUser}@${server}`
}

export const isWaLid = (jid) => /@(lid|hosted\.lid)$/i.test(normalizeWaJid(jid))
export const isWaPn = (jid) => /@(s\.whatsapp\.net|c\.us|hosted)$/i.test(clean(jid)) || /^\+?\d{8,15}$/.test(clean(jid))
export const waUserPart = (jid) => splitJid(normalizeWaJid(jid)).user.replace(/:\d+$/, '')
export const waDigits = (jid) => waUserPart(jid).replace(/\D/g, '')

function pnFrom(value) {
  const j = normalizeWaJid(value)
  if (!j) return ''
  if (/^\+?\d{8,15}$/.test(j)) return `${j.replace(/\D/g, '')}@s.whatsapp.net`
  if (/@(s\.whatsapp\.net|hosted)$/.test(j)) {
    const digits = waUserPart(j).replace(/\D/g, '')
    return /^\d{8,15}$/.test(digits) ? `${digits}@s.whatsapp.net` : ''
  }
  if (j.endsWith('@c.us')) return j.replace(/@c\.us$/, '@s.whatsapp.net')
  return ''
}
function lidFrom(value) {
  const j = normalizeWaJid(value)
  return /@(lid|hosted\.lid)$/.test(j) ? j : ''
}

async function mapOne(conn, input, direction) {
  const key = `${direction}:${normalizeWaJid(input)}`
  const mappingCache = mapsFor(mappingCaches, conn)
  const mappingInflight = mapsFor(mappingInflights, conn)
  const cached = mappingCache.get(key)
  if (cached && cached.expires > Date.now()) return cached.value || ''
  if (mappingInflight.has(key)) return mappingInflight.get(key)
  const job = (async () => {
    let result = ''
    const mapping = conn?.signalRepository?.lidMapping
    try {
      if (direction === 'pn' && lidFrom(input) && typeof mapping?.getPNForLID === 'function') {
        result = pnFrom(await mapping.getPNForLID(lidFrom(input)))
      } else if (direction === 'lid' && pnFrom(input) && typeof mapping?.getLIDForPN === 'function') {
        result = lidFrom(await mapping.getLIDForPN(pnFrom(input)))
      }
    } catch { result = '' }
    // النتائج الإيجابية تُخزّن أطول؛ غياب mapping يُعاد فحصه سريعاً لأن واتساب قد يضيفه لاحقاً.
    mappingCache.set(key, { value: result, expires: Date.now() + (result ? CACHE_TTL : 15_000) })
    if (mappingCache.size > 5000) {
      const now = Date.now()
      for (const [k, v] of mappingCache) if (v.expires <= now) mappingCache.delete(k)
      while (mappingCache.size > 4000) mappingCache.delete(mappingCache.keys().next().value)
    }
    return result
  })().finally(() => mappingInflight.delete(key))
  mappingInflight.set(key, job)
  return job
}

export async function resolveWaJid(conn, value, options = {}) {
  const normalized = normalizeWaJid(value)
  if (!normalized) return ''
  const prefer = options.prefer || 'original'
  if (prefer === 'pn' && lidFrom(normalized)) return await mapOne(conn, normalized, 'pn') || normalized
  if (prefer === 'lid' && pnFrom(normalized)) return await mapOne(conn, normalized, 'lid') || normalized
  return normalized
}

export async function getWaAliases(conn, values = []) {
  const out = new Set()
  for (const value of values.flat(Infinity).filter(v => v != null && v !== '')) {
    const normalized = normalizeWaJid(value)
    if (!normalized) continue
    out.add(normalized)
    if (lidFrom(normalized)) {
      const pn = await mapOne(conn, normalized, 'pn')
      if (pn) out.add(pn)
    } else if (pnFrom(normalized)) {
      const lid = await mapOne(conn, normalized, 'lid')
      if (lid) out.add(lid)
    }
  }
  return out
}

export async function areWaUsersSame(conn, a, b) {
  if (!a || !b) return false
  const [aa, bb] = await Promise.all([getWaAliases(conn, [a]), getWaAliases(conn, [b])])
  for (const id of aa) if (bb.has(id)) return true
  return false
}

export function pickSenderIdentity(values = []) {
  const ids = [...new Set(values.map(normalizeWaJid).filter(Boolean))]
  return ids.find(id => /@(s\.whatsapp\.net|hosted)$/.test(id)) ||
    ids.find(id => /@(lid|hosted\.lid)$/.test(id)) || ids[0] || ''
}

export function installWaIdentity(conn) {
  if (!conn || conn.__waIdentityInstalled) return conn
  Object.defineProperty(conn, '__waIdentityInstalled', { value: true, configurable: true })
  conn.normalizeJid = normalizeWaJid
  conn.resolveJid = (jid, options) => resolveWaJid(conn, jid, options)
  conn.toPhoneJid = jid => resolveWaJid(conn, jid, { prefer: 'pn' })
  conn.toLidJid = jid => resolveWaJid(conn, jid, { prefer: 'lid' })
  conn.getIdentityAliases = (...ids) => getWaAliases(conn, ids)
  conn.sameUser = (a, b) => areWaUsersSame(conn, a, b)
  conn.resolveGroupParticipant = async (chat, target, metadata) => {
    const raw = typeof target === 'string' ? target : target?.id || target?.jid || target?.phoneNumber || target?.lid
    const normalized = normalizeWaJid(raw)
    if (!normalized) return ''
    let meta = metadata || null
    if (!meta && typeof conn.groupMetadata === 'function' && chat) {
      try { meta = await conn.groupMetadata(chat) } catch { meta = null }
    }
    const aliases = await getWaAliases(conn, [normalized])
    const participant = (meta?.participants || []).find(p =>
      [p?.id, p?.jid, p?.lid, p?.phoneNumber, p?.pn].some(v => aliases.has(normalizeWaJid(v)))
    )
    if (participant) return normalizeWaJid(participant.id || participant.jid || participant.phoneNumber || participant.lid) || normalized
    return resolveWaJid(conn, normalized, { prefer: 'pn' })
  }
  // توافق مركزي مع البلوقينات القديمة التي ما زالت تستدعي convertLidToRealJid.
  // نعيد PN فقط من حقل صريح أو mapping موثوق؛ وإلا نبقي LID كما هو.
  conn.convertLidToRealJid = async (jid, chat, metadata) => {
    const normalized = normalizeWaJid(jid)
    if (!normalized) return ''
    let meta = metadata || null
    if (!meta && chat && typeof conn.groupMetadata === 'function') {
      try { meta = await conn.groupMetadata(chat) } catch { meta = null }
    }
    if (meta?.participants?.length) {
      const aliases = await getWaAliases(conn, [normalized])
      const participant = meta.participants.find(p =>
        [p?.id, p?.jid, p?.lid, p?.phoneNumber, p?.pn].some(v => aliases.has(normalizeWaJid(v)))
      )
      if (participant) {
        const explicitPn = [participant.phoneNumber, participant.pn, participant.jid, participant.id]
          .map(normalizeWaJid)
          .find(v => /@(s\.whatsapp\.net|hosted)$/.test(v))
        if (explicitPn) return explicitPn
        const candidate = participant.id || participant.jid || participant.lid || normalized
        const mapped = await resolveWaJid(conn, candidate, { prefer: 'pn' })
        if (/@(s\.whatsapp\.net|hosted)$/.test(mapped)) return mapped
      }
    }
    return await resolveWaJid(conn, normalized, { prefer: 'pn' }) || normalized
  }
  return conn
}

export function clearWaIdentityCache(conn) {
  if (conn && (typeof conn === 'object' || typeof conn === 'function')) {
    mappingCaches.delete(conn)
    mappingInflights.delete(conn)
    return
  }
  mappingCaches = new WeakMap()
  mappingInflights = new WeakMap()
}
