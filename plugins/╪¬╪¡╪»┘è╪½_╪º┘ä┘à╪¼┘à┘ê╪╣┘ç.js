// KYRILLOS MD — إشعارات تغييرات إعدادات المجموعة وإدارتها.
// دخول/خروج الأعضاء مخصص حصرياً إلى plugins/مضادات_3.js لمنع الرسائل المكررة.

import { WAMessageStubType } from '@whiskeysockets/baileys'
import { theme } from '../core/theme.js'
import { extractParticipantIdentifier, phoneDigitsFromJid } from '../core/group_events.js'

const clean = value => String(value ?? '').replace(/[\r\n\0]/g, ' ').trim()

function withTimeout(value, ms, fallback = '') {
  let timer
  let request
  try { request = typeof value === 'function' ? value() : value } catch { return Promise.resolve(fallback) }
  return Promise.race([
    Promise.resolve(request).catch(() => fallback),
    new Promise(resolve => {
      timer = setTimeout(() => resolve(fallback), ms)
      timer.unref?.()
    })
  ]).finally(() => clearTimeout(timer))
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
  try { target = conn.normalizeJid?.(target) || target } catch {}
  return String(target || '')
}

export async function before(m, { conn, groupMetadata }) {
  if (!m.isGroup || !m.messageStubType) return
  const chat = global.db?.data?.chats?.[m.chat]
  if (!chat?.detect) return

  const type = Number(m.messageStubType)
  // These are intentionally handled by the single welcome/bye plugin.
  if ([27, 28, 32,
    Number(WAMessageStubType.GROUP_PARTICIPANT_ADD),
    Number(WAMessageStubType.GROUP_PARTICIPANT_REMOVE),
    Number(WAMessageStubType.GROUP_PARTICIPANT_LEAVE)
  ].includes(type)) return

  const actorRaw = m.sender || m.key?.participant || ''
  if (!actorRaw) return
  const actorJid = await withTimeout(() => conn.toPhoneJid?.(actorRaw), 1300, actorRaw) || actorRaw
  const actorName = clean(await withTimeout(() => conn.getName?.(actorJid), 1300, '')) || clean(m.pushName) || 'مشرف'

  const rawTarget = extractParticipantIdentifier(m.messageStubParameters)
  const targetJid = rawTarget
    ? await withTimeout(resolveParticipant(conn, rawTarget, m.chat, groupMetadata), 1500, '')
    : ''
  const targetName = targetJid
    ? clean(await withTimeout(() => conn.getName?.(targetJid), 1000, '')) || 'عضو'
    : ''
  const rawValue = clean(m.messageStubParameters?.[0])
  const groupName = clean(groupMetadata?.subject || conn.chats?.[m.chat]?.subject || 'المجموعة')

  let title = ''
  let detail = ''
  const mentions = [actorJid]
  if (targetJid) mentions.push(targetJid)
  const actorDigits = phoneDigitsFromJid(actorJid)
  const targetDigits = phoneDigitsFromJid(targetJid)
  const actorLabel = actorDigits ? `@${actorDigits}` : actorName
  const targetLabel = targetDigits ? `@${targetDigits}` : targetName

  switch (type) {
    case WAMessageStubType.GROUP_CHANGE_SUBJECT:
      title = 'تغيير اسم المجموعة'
      detail = `الاسم الجديد: *${rawValue || groupName}*`
      break
    case WAMessageStubType.GROUP_CHANGE_ICON:
      title = 'تغيير صورة المجموعة'
      detail = 'تم تحديث صورة المجموعة'
      break
    case WAMessageStubType.GROUP_CHANGE_SETTINGS:
      title = 'تحديث إعدادات المجموعة'
      detail = 'تم تعديل إعدادات المجموعة'
      break
    case WAMessageStubType.GROUP_CHANGE_ANNOUNCE:
      title = 'تغيير صلاحيات الإرسال'
      detail = 'تم تحديث من يمكنه إرسال الرسائل'
      break
    case WAMessageStubType.GROUP_PARTICIPANT_PROMOTE:
      title = 'ترقية مشرف'
      detail = `👑 أصبح *${targetLabel || 'العضو'}* مشرفاً`
      break
    case WAMessageStubType.GROUP_PARTICIPANT_DEMOTE:
      title = 'إعفاء مشرف'
      detail = `📉 تم إعفاء *${targetLabel || 'العضو'}* من الإدارة`
      break
    default:
      return
  }

  const text = theme.build([
    { type: 'title', text: title },
    { type: 'info', label: 'المجموعة', value: groupName },
    { type: 'info', label: 'بواسطة', value: actorLabel },
    ...(targetJid ? [{ type: 'info', label: 'العضو', value: targetLabel }] : []),
    { type: 'line', text: detail }
  ])

  await conn.sendMessage(m.chat, { text, mentions })
}

const plugin = { before, hookTimeoutMs: 5000, hookCooldownMs: 250 }

export default plugin
