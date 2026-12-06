// core/developer_auth.js
// Trusted developer identities are captured only when settings.js is evaluated.
// Mutating global.owner / bot.config.owners at runtime must not grant privileges.

let configured = { phones: new Set(), lids: new Set() }

const digits = value => String(value ?? '').replace(/\D/g, '')
const isLidJid = value => /@(lid|hosted\.lid)$/i.test(String(value || '').trim())
const isPnJid = value => /@(s\.whatsapp\.net|c\.us|hosted)$/i.test(String(value || '').trim())

function phoneFrom(value) {
  if (value === null || value === undefined) return null
  const raw = String(value).trim()
  if (!raw || isLidJid(raw) || (raw.includes('@') && !isPnJid(raw))) return null
  const local = raw.includes('@') ? raw.split('@')[0] : raw
  const noDevice = local.split(':')[0]
  if (!/^\+?[\d\s().-]{8,24}$/.test(noDevice)) return null
  const number = digits(noDevice)
  return number.length >= 8 && number.length <= 15 ? number : null
}

/** Normalize a phone identity to digits; LIDs and malformed IDs are rejected. */
export function normalizeDeveloperPhoneDigits(value) {
  return phoneFrom(value) || ''
}

function addOwnerValue(value, phones, lids, depth = 0) {
  if (value === null || value === undefined || depth > 5) return
  if (Array.isArray(value)) {
    for (const item of value) addOwnerValue(item, phones, lids, depth + 1)
    return
  }
  if (typeof value === 'object') {
    for (const key of ['jid', 'lid', 'phoneNumber', 'number', 'phone']) {
      if (value[key] !== undefined) addOwnerValue(value[key], phones, lids, depth + 1)
    }
    return
  }
  const raw = String(value).trim()
  if (!raw) return
  if (isLidJid(raw)) {
    const n = digits(raw.split('@')[0].split(':')[0])
    if (n.length >= 5 && n.length <= 24) lids.add(n)
    return
  }
  const phone = phoneFrom(raw)
  if (phone) phones.add(phone)
}

/** Called by settings.js after it defines global.owner and global.ownerLids. */
export function setConfiguredDevelopers(ownerEntries, ownerLids = []) {
  const phones = new Set()
  const lids = new Set()
  addOwnerValue(ownerEntries, phones, lids)

  // ownerLids explicitly means LID identifiers. Accept either full LID JIDs
  // or their numeric local component, but never interpret them as phone numbers.
  const lidValues = Array.isArray(ownerLids) ? ownerLids : [ownerLids]
  for (const value of lidValues) {
    if (value === null || value === undefined) continue
    const raw = String(value).trim()
    const local = raw.includes('@') ? raw.split('@')[0] : raw
    const n = digits(local.split(':')[0])
    if (n.length >= 5 && n.length <= 24) lids.add(n)
  }

  configured = { phones, lids }
  return getConfiguredDeveloperSets()
}

export function getConfiguredDeveloperSets() {
  return {
    phones: new Set(configured.phones),
    lids: new Set(configured.lids)
  }
}

export function getConfiguredDeveloperNumbers() {
  return [...configured.phones]
}

export function isConfiguredDeveloperJid(value) {
  if (!value || typeof value !== 'string') return false
  const raw = value.trim()
  const local = raw.split('@')[0].split(':')[0]
  const n = digits(local)
  if (isLidJid(raw)) return configured.lids.has(n)
  if (isPnJid(raw) || /^\+?[\d\s().-]{8,24}$/.test(raw)) return configured.phones.has(n)
  return false
}

/**
 * Return sender identities only. For fromMe messages, remoteJid is the recipient,
 * so it must never be considered a developer candidate.
 */
export function getDeveloperIdentityCandidates(key = {}, raw = {}, socketUser = {}) {
  const values = key?.fromMe === true
    ? [socketUser?.id, socketUser?.jid, socketUser?.lid]
    : [key?.participant, key?.participantAlt, key?.remoteJid, raw?.senderPn, raw?.senderLid, key?.participantPn]
  return [...new Set(values.filter(v => typeof v === 'string' && v.trim()))]
}
