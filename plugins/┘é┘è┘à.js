/* ═══════════════════════════════════════════════════════════
   🍁 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — تقييم البوت
   📁 /home/container/plugins/rate.js
   ✅ هوية شيطانية | مناسب للهاتف | بدون مسافات
   ═══════════════════════════════════════════════════════════ */

import { generateWAMessageFromContent, prepareWAMessageMedia, proto } from '@whiskeysockets/baileys'

/* ═══════════════════════════════════════════
   🍁 الهوية
   ═══════════════════════════════════════════ */
const EMOJI = '🍁'
const BOT_NAME = 'KYRILLOS-MD'
const CHANNEL_LINK = (global.channel || '')
const CHANNEL_JID = (global.channelJid || '')
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD'

/* ═══════════════════════════════════════════
   🎯 المعالج الرئيسي
   ═══════════════════════════════════════════ */
let handler = async (m, { conn, text, command }) => {
  try {
    /* ─── التحقق من الرقم ─── */
    const textMatch = text?.trim() || ''
    const ratingMatch = textMatch.match(/^(\d+)$/) || textMatch.match(/^(?:قيم|تقييم|rate)\s*(\d+)/i)
    
    if (ratingMatch) {
      const stars = parseInt(ratingMatch[1])
      if (stars >= 1 && stars <= 5) {
        return await sendStarFeedback(stars, m, conn)
      }
      return await conn.sendMessage(m.chat, {
        text: `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ تقييم غير صالح
◈ اختر من 1 إلى 5
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
      }, { quoted: m })
    }

    /* ─── عرض قائمة التقييم ─── */
    const imageUrl = 'https://iili.io/onYTzZP.jpg'
    const mediaMessage = await prepareWAMessageMedia(
      { image: { url: imageUrl } },
      { upload: conn.waUploadToServer }
    )

    const menuText = `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ─── تقييم البوت ───
◈ اختر تقييمك من الأزرار
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`

    const buttons = [
      { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '⭐ 1', id: '.قيم 1' }) },
      { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '⭐⭐ 2', id: '.قيم 2' }) },
      { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '⭐⭐⭐ 3', id: '.قيم 3' }) },
      { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '⭐⭐⭐⭐ 4', id: '.قيم 4' }) },
      { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '⭐⭐⭐⭐⭐ 5', id: '.قيم 5' }) },
      { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '📢 قناة البوت', url: CHANNEL_LINK, merchant_url: CHANNEL_LINK }) }
    ]

    const interactiveMessage = {
      body: { text: menuText },
      footer: { text: `𖤐 KYRILLOS-MD 𖤐` },
      header: { hasMediaAttachment: true, imageMessage: mediaMessage.imageMessage },
      nativeFlowMessage: { buttons },
      contextInfo: {
        isForwarded: true,
        forwardedNewsletterMessageInfo: {
          newsletterJid: CHANNEL_JID,
          serverMessageId: '',
          newsletterName: CHANNEL_NAME
        }
      }
    }

    const msg = generateWAMessageFromContent(
      m.chat,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
          }
        }
      },
      { userJid: conn.user.jid, quoted: m }
    )

    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })

  } catch (e) {
    console.error('[KYRILLOS/Rate]', e)
    await conn.sendMessage(m.chat, { text: `☠ ❌ حدث خطأ` }, { quoted: m })
  }
}

/* ═══════════════════════════════════════════
   ⭐ دالة التقييم
   ═══════════════════════════════════════════ */
const sendStarFeedback = async (stars, m, conn) => {
  const comments = {
    1: { text: 'سيء جداً', emoji: '😔', reply: 'نعتذر عن التجربة' },
    2: { text: 'ضعيف', emoji: '😕', reply: 'نقدر رأيك' },
    3: { text: 'جيد', emoji: '😊', reply: 'شكراً لك' },
    4: { text: 'ممتاز', emoji: '🎉', reply: 'نشكرك جداً' },
    5: { text: 'خرافي', emoji: '❤️', reply: 'شكراً جزيلاً' }
  }

  const rate = comments[stars]
  const userName = m.pushName || '@' + m.sender.split('@')[0]

  const feedbackMessage = `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ─── تقييم ───
◈ الاسم: ${userName}
◈ التقييم: ${stars}/5
◈ الرأي: ${rate.text}
${rate.emoji} ${rate.reply}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`

  await conn.sendMessage(m.chat, {
    text: feedbackMessage,
    mentions: [m.sender]
  }, { quoted: m })
}

/* ✅ الإعدادات */
handler.command = ['rate', 'تقييم', 'قيم']
handler.help = ['rate']
handler.tags = ['main']

export default handler