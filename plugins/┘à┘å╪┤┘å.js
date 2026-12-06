import { BRAND_NAME } from '../core/brand_identity.js'

import { Buffer } from 'buffer'

let handler = async (m, { conn, text, participants, isAdmin, isBotAdmin, groupMetadata }) => {
  if (!m.isGroup) return m.reply('❌ هذا الأمر يعمل في المجموعات فقط')
  if (!isAdmin && !m.isOwner) return m.reply('⚠️ هذا الأمر للمشرفين فقط')
  if (!isBotAdmin) return m.reply('❌ يجب أن يكون البوت مشرفًا لاستخدام المنشن')
  
  let groupInfo = groupMetadata || await conn.groupMetadata(m.chat)
  let groupName = groupInfo.subject || 'المجموعة'
  let members = participants || groupInfo.participants
  members = members.filter(member => !member.id.includes('@broadcast'))
  
  let totalMembers = members.length
  
  let customMessage = text ? text.trim() : ''
  let silentMode = customMessage.includes('--silent')
  if (silentMode) customMessage = customMessage.replace('--silent', '').trim()
  
  let mainMessage = `🕸️꒦꒷━━━ 𓆩🕷️𓆪 ━━━꒷꒦🕸️\n`
  mainMessage += `👥 *منشن جميع الأعضاء بالأسماء*\n`
  mainMessage += `🕸️꒦꒷━━━ 𓆩🕷️𓆪 ━━━꒷꒦🕸️\n\n`
  mainMessage += `📛 *المجموعة:* ${groupName}\n`
  mainMessage += `👥 *عدد الأعضاء:* ${totalMembers}\n`
  mainMessage += `👤 *بواسطة:* @${m.sender.split('@')[0]}\n\n`
  if (customMessage) {
    mainMessage += `💬 *الرسالة:* ${customMessage}\n\n`
  }
  mainMessage += `━━━━━━━━━━━━━━━\n\n`
  
  // بناء قائمة الأسماء مع المنشن
  let mentionList = ''
  let mentionIds = []
  
  for (let member of members) {
    let jid = member.id
    let name = member.name || member.notify || jid.split('@')[0]
    mentionList += `> │┊🕷️❥⃟🕸️ @${jid.split('@')[0]}\n`
    mentionIds.push(jid)
  }
  
  mentionList += `\n━━━━━━━━━━━━━━━\n`
  mentionList += `⏤͟͞ू⃪${BRAND_NAME} •`
  
  const MAX_LENGTH = 4000
  let fullMessage = mainMessage + mentionList
  
  // تقسيم الرسالة إذا كانت طويلة
  if (fullMessage.length > MAX_LENGTH) {
    let chunks = []
    let current = ''
    let lines = fullMessage.split('\n')
    for (let line of lines) {
      if ((current + line + '\n').length > MAX_LENGTH) {
        chunks.push(current)
        current = line + '\n'
      } else {
        current += line + '\n'
      }
    }
    if (current) chunks.push(current)
    for (let chunk of chunks) {
      await conn.sendMessage(m.chat, { text: chunk, mentions: mentionIds })
    }
  } else {
    await conn.sendMessage(m.chat, { text: fullMessage, mentions: mentionIds })
  }
  
  if (!silentMode) {
    await conn.sendMessage(m.chat, {
      text: `✅ *تم المنشن بنجاح*\n👥 *الأعضاء:* ${totalMembers}`,
      mentions: [m.sender]
    })
  }
}

handler.help = ['منشن2', 'mention2', 'tagall2', 'all']
handler.tags = ['المجموعة', 'إدارة']
handler.command = /^(منشن2|mention2|tagall2|all|مشن)$/i

handler.admin = true
handler.group = true

export default handler