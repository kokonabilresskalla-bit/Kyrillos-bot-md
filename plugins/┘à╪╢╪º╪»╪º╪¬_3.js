/* KYRILLOS MD — ترحيب ومغادرة موحّد للمجموعات.
 * هذا هو المعالج الوحيد لرسائل دخول/خروج الأعضاء؛ إشعارات تغييرات المجموعة
 * الأخرى تبقى في plugins/تحديث_المجموعه.js.
 */

import fetch from 'node-fetch'
import { theme } from '../core/theme.js'
import {
  createEventDeduper,
  extractParticipantIdentifier,
  makeEventDedupeKey,
  phoneDigitsFromJid
} from '../core/group_events.js'

const API_URL = process.env.WELCOME_IMAGE_API_URL || 'http://neviapi.ddns.net:5000/welcome'
const API_KEY = process.env.WELCOME_IMAGE_API_KEY || 'maria'
const DEFAULT_AVATAR_URL = 'https://iili.io/onYIKep.jpg'
const BACKGROUND_WELCOME = 'https://iili.io/onYzzHQ.jpg'
const BACKGROUND_BYE = 'https://iili.io/onYxQtt.jpg'
const IMAGE_TIMEOUT_MS = 7000
const PROFILE_TIMEOUT_MS = 2200
const DATE_OPTS = {
  timeZone: 'Africa/Casablanca',
  day: 'numeric',
  month: 'long',
  year: 'numeric'
}

const claimEvent = createEventDeduper({ ttlMs: 120_000, maxSize: 2500 })
const clean = value => String(value ?? '').replace(/[\r\n\0]/g, ' ').trim()
const safeName = value => {
  const name = clean(value)
  return name && !/^\d{6,}$/.test(name) ? name.slice(0, 48) : ''
}

function formatDate(value = Date.now()) {
  return new Date(value).toLocaleDateString('ar-MA', DATE_OPTS)
}

function withTimeout(promise, ms, fallback = null) {
  let timer
  return Promise.race([
    Promise.resolve(promise).catch(() => fallback),
    new Promise(resolve => {
      timer = setTimeout(() => resolve(fallback), ms)
      timer.unref?.()
    })
  ]).finally(() => clearTimeout(timer))
}

async function getAvatar(conn, userJid) {
  if (typeof conn.profilePictureUrl !== 'function') return DEFAULT_AVATAR_URL
  let request
  try { request = conn.profilePictureUrl(userJid, 'image') } catch { return DEFAULT_AVATAR_URL }
  const picture = await withTimeout(request, PROFILE_TIMEOUT_MS, null)
  return typeof picture === 'string' && /^https:\/\//i.test(picture) ? picture : DEFAULT_AVATAR_URL
}

async function generateImage(action, userName, groupName, memberCount, avatarUrl, backgroundUrl) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), IMAGE_TIMEOUT_MS)
  timer.unref?.()
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': API_KEY
      },
      body: JSON.stringify({
        username: userName,
        action,
        group_name: groupName,
        member_count: memberCount,
        background_url: backgroundUrl,
        profile_url: avatarUrl
      }),
      signal: controller.signal
    })
    if (!response.ok) return null
    const type = response.headers.get('content-type') || ''
    if (!type.toLowerCase().startsWith('image/')) return null
    const image = Buffer.from(await response.arrayBuffer())
    return image.length > 512 ? image : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function resolveParticipant(conn, rawId, chatId, metadata) {
  if (!rawId) return ''
  let target = rawId
  try {
    if (typeof conn.convertLidToRealJid === 'function') {
      target = await conn.convertLidToRealJid(rawId, chatId, metadata) || target
    } else if (typeof conn.resolveJid === 'function') {
      target = await conn.resolveJid(rawId, { prefer: 'pn' }) || target
    }
  } catch {}
  try {
    if (typeof conn.normalizeJid === 'function') target = conn.normalizeJid(target) || target
  } catch {}
  return String(target || '')
}

function buildCaption({ action, stubType, userJid, userName, groupName, memberCount, chat }) {
  const digits = phoneDigitsFromJid(userJid)
  const mentionText = digits ? `@${digits}` : (userName || (action === 'welcome' ? 'العضو الجديد' : 'العضو المغادر'))
  const date = formatDate()
  const custom = action === 'welcome' ? clean(chat.sWelcome) : clean(chat.sBye)
  const details = action === 'welcome'
    ? `👥 الأعضاء الآن: *${memberCount}* · 📅 ${date}`
    : `👥 الأعضاء المتبقون: *${memberCount}* · 📅 ${date}`

  let customText = ''
  if (custom) {
    customText = custom
      .replace(/{user}/g, mentionText)
      .replace(/{group}/g, groupName)
      .replace(/{members}/g, String(memberCount))
      .replace(/{date}/g, date)
      .replace(/{created}/g, 'غير معروف')
      .replace(/{desc}/g, '')
      .slice(0, 900)
  }

  if (action === 'welcome') {
    const body = customText || [
      `أهلاً ${mentionText} 👋`,
      `يسعدنا انضمامك إلى *${groupName}*`,
      '⚽ نتمنى لك وقتاً ممتعاً معنا'
    ].join('\n')
    return [
      '🍁━━━━━━━━━━━━━━━━🍁',
      '✨ *عضو جديد في الفريق*',
      body,
      details,
      theme.endDivider
    ].filter(Boolean).join('\n')
  }

  const wasRemoved = Number(stubType) === 28
  const body = customText || [
    `نودّع ${mentionText}`,
    wasRemoved
      ? `تمت إزالته من مجموعة *${groupName}*`
      : `غادر مجموعة *${groupName}*`,
    '🍁 نتمنى له التوفيق أينما كان'
  ].join('\n')
  return [
    '🍁━━━━━━━━━━━━━━━━🍁',
    wasRemoved ? '🚪 *تمت إزالة عضو من الفريق*' : '🌙 *غادر أحد أعضاء الفريق*',
    body,
    details,
    theme.endDivider
  ].filter(Boolean).join('\n')
}

async function sendEvent(conn, chatId, { image, avatar, caption, mention }) {
  if (image) {
    try {
      await conn.sendMessage(chatId, { image, caption, mentions: mention ? [mention] : [] })
      return
    } catch {}
  }
  if (avatar) {
    try {
      await conn.sendMessage(chatId, { image: { url: avatar }, caption, mentions: mention ? [mention] : [] })
      return
    } catch {}
  }
  await conn.sendMessage(chatId, { text: caption, mentions: mention ? [mention] : [] })
}

const handler = m => m

handler.before = async function (m, { conn, groupMetadata }) {
  const stubType = Number(m.messageStubType)
  if (!m.isGroup || ![27, 28, 32].includes(stubType)) return

  const db = global.db?.data
  if (!db) return
  if (!db.chats || typeof db.chats !== 'object') db.chats = {}
  const chat = db.chats[m.chat] || (db.chats[m.chat] = {})
  if (chat.welcome === false) return

  // Never guess from m.sender or key.participant: those can be the admin
  // who performed the change, not the member being added or removed.
  const rawId = extractParticipantIdentifier(m.messageStubParameters)
  if (!rawId) return

  let meta = groupMetadata
  if (!meta?.participants) {
    try { meta = await withTimeout(conn.groupMetadata(m.chat), 2500, null) } catch { return }
    if (!meta?.participants) return
  }

  const userJid = await resolveParticipant(conn, rawId, m.chat, meta)
  if (!userJid) return

  const eventKey = makeEventDedupeKey({
    socket: conn.user?.jid || conn.user?.id,
    chat: m.chat,
    messageId: m.key?.id || m.id,
    stubType,
    participant: userJid,
    timestamp: m.messageTimestamp
  })
  if (!claimEvent(eventKey)) return

  const userName = safeName(await withTimeout(conn.getName?.(userJid), 1200, ''))
  const avatar = await getAvatar(conn, userJid)
  const action = stubType === 27 ? 'welcome' : 'bye'
  const groupName = clean(meta.subject || conn.chats?.[m.chat]?.subject || 'المجموعة').slice(0, 80)
  const memberCount = Math.max(0, Number(meta.participants?.length) || 0)
  const caption = buildCaption({ action, stubType, userJid, userName, groupName, memberCount, chat })
  const image = await generateImage(
    action,
    userName || 'member',
    groupName,
    memberCount,
    avatar,
    action === 'welcome' ? BACKGROUND_WELCOME : BACKGROUND_BYE
  )

  try {
    await sendEvent(conn, m.chat, { image, avatar, caption, mention: userJid })
  } catch (error) {
    console.error(`[WELCOME] ${m.chat}: ${error?.message || error}`)
  }
}

// The default event timeout is 450ms; image generation needs a dedicated,
// bounded window. Network requests above are capped so this hook cannot hang.
handler.hookTimeoutMs = 15_000
handler.hookCooldownMs = 250
handler.help = []

export default handler
