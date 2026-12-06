// KYRILLOS MD — helpers for WhatsApp group participant events.
// These helpers deliberately never infer a phone number from a LID.

const PARTICIPANT_STUBS = new Set([27, 28, 32])
const CANDIDATE_FIELDS = ['phoneNumber', 'pn', 'jid', 'id', 'participant', 'userId', 'lid']

export function isParticipantStub(stubType) {
  return PARTICIPANT_STUBS.has(Number(stubType))
}

function firstIdentity(value) {
  if (!value) return ''
  if (typeof value === 'object' && !Array.isArray(value)) {
    for (const key of CANDIDATE_FIELDS) {
      const candidate = value[key]
      if (typeof candidate === 'string' || typeof candidate === 'number') {
        const result = firstIdentity(candidate)
        if (result) return result
      }
    }
    return ''
  }

  const raw = String(value).trim()
  if (!raw) return ''
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw)
      const result = firstIdentity(parsed)
      if (result) return result
    } catch {}
  }

  // A participant target must be a JID/LID or an international phone number.
  if (raw.includes('@') || /^\+?[\d\s().-]{8,24}$/.test(raw)) return raw
  return ''
}

export function extractParticipantIdentifier(parameters) {
  const values = Array.isArray(parameters) ? parameters : [parameters]
  for (const value of values) {
    const result = firstIdentity(value)
    if (result) return result
  }
  return ''
}

export function phoneDigitsFromJid(value) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  if (/^\+?[\d\s().-]{8,24}$/.test(raw)) {
    const digits = raw.replace(/\D/g, '')
    return /^\d{8,15}$/.test(digits) ? digits : ''
  }
  const match = raw.match(/^([\d]{8,15})(?::\d+)?@(s\.whatsapp\.net|c\.us|hosted)$/i)
  return match?.[1] || ''
}

export function createEventDeduper({ ttlMs = 120_000, maxSize = 2500 } = {}) {
  const seen = new Map()
  return (key, now = Date.now()) => {
    if (!key) return true
    for (const [entry, timestamp] of seen) {
      if (now - timestamp > ttlMs) seen.delete(entry)
      else break
    }
    if (seen.has(key)) return false
    seen.set(key, now)
    while (seen.size > maxSize) seen.delete(seen.keys().next().value)
    return true
  }
}

export function makeEventDedupeKey({ socket, chat, messageId, stubType, participant, timestamp }) {
  const base = messageId || `${stubType}:${participant || 'unknown'}:${timestamp || ''}`
  return `${socket || 'socket'}|${chat || 'chat'}|${base}`
}
