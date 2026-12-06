/* ═══════════════════════════════════════════════════════════
   🍁 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — تحليل الشخصية الاحترافي
   📁 /home/container/plugins/describe.js
   ✅ صورة البروفايل + زر القناة + تحليل شامل
   👑 Dev: كيرا كوكو
   ═══════════════════════════════════════════════════════════ */

import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys'
import fetch from 'node-fetch'

/* ═══════════════════════════════════════════
   🍁 الهوية
   ═══════════════════════════════════════════ */
const EMOJI = '🍁'
const BOT_NAME = 'KYRILLOS-MD'
const DEV_NAME = 'كيرا كوكو'
const CHANNEL_JID = (global.channelJid || '')
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD'
const CHANNEL_LINK = (global.channel || '')

/* ═══════════════════════════════════════════
   🖼️ صور احتياطية
   ═══════════════════════════════════════════ */
const FALLBACK_IMAGES = [
  'https://iili.io/onYTzZP.jpg',
  'https://iili.io/onYIKep.jpg',
  'https://iili.io/onYzzHQ.jpg'
]

/* ═══════════════════════════════════════════
   🎲 بيانات التحليل
   ═══════════════════════════════════════════ */
const PERCENTAGES = [
  '6%','12%','20%','27%','35%','41%','49%','54%','60%','66%',
  '73%','78%','84%','92%','93%','94%','96%','98%','99%'
]

const pick = arr => arr[Math.floor(Math.random() * arr.length)]
const pct = () => pick(PERCENTAGES)

const DATA = {
  types: ['طيب القلب','متكبر','بخيل','كريم','متواضع','خجول','جبان','فضولي','محبوب','ذكي','وفي','مخادع','صادق'],
  natures: ['هادئ','نشيط','اجتماعي','انطوائي','مرح','جاد','غامض','مزعج','ممل','مضحك'],
  traits: ['ذكي','صبور','كريم','شجاع','مبدع','وفيّ','غبي','بخيل','جبان','كسول'],
  activities: ['متوتر','مشتت','مزعج','نمّام','يقرأ كتب','خروجات','يتفرج أنمي','فاتح واتس','يكدب','يحب الشغل','كسول'],
  hobbies: ['القراءة','السفر','الرياضة','الكتابة','البرمجة','الرسم','النوم','الأكل','التسوق','السباحة'],
  ambitions: ['النجاح','السعادة','التعلم','التميز','الاستقرار','التأثير','الثراء','الشهرة','الزواج','السفر'],
  ratings: ['شخص رائع 🎯','مميز جداً 💎','طيب القلب ❤️','مبدع 🎨','ذكي 🧠','محبوب 🌟','شخص عادي 👤','ممل بعض الشيء 😴','مزعج أحياناً 🤪','غريب الأطوار 🎭'],
  conclusions: ['الحمد لله على كل حال 🙏','سبحان الله وبحمده 🌟','لا حول ولا قوة إلا بالله 💫','الله أكبر 🕌','استغفر الله وأتوب إليه 📿']
}

/* ═══════════════════════════════════════════
   🖼️ تحميل الصورة كـ Buffer
   ═══════════════════════════════════════════ */
async function getImageBuffer(url) {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'image/*,*/*'
      },
      timeout: 15000
    })
    if (!res.ok) return null
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length < 100) return null
    return buf
  } catch {
    return null
  }
}

/* ═══════════════════════════════════════════
   📝 بناء التحليل
   ═══════════════════════════════════════════ */
function buildAnalysis(targetName, targetJid) {
  return `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
🔮 تـحـلـيـل الـشـخـصـيـة
◈ الـهـدف: ${targetName}
🍁 ═══════════ 🍁
📊 الإحصائيات
◈ الأخلاق الحميدة: ${pct()}
◈ الأخلاق السيئة: ${pct()}
◈ الذكاء: ${pct()}
◈ الشجاعة: ${pct()}
◈ الحظ: ${pct()}
🍁 ═══════════ 🍁
🎭 الشخصية
◈ النوع: ${pick(DATA.types)}
◈ الطبيعة: ${pick(DATA.natures)}
◈ الصفات: ${pick(DATA.traits)}
🍁 ═══════════ 🍁
🎯 الأنشطة
◈ دائماً: ${pick(DATA.activities)}
◈ الهوايات: ${pick(DATA.hobbies)}
◈ الطموح: ${pick(DATA.ambitions)}
🍁 ═══════════ 🍁
⭐ التقييم: ${pick(DATA.ratings)}
📝 الخلاصة: ${pick(DATA.conclusions)}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
}

/* ═══════════════════════════════════════════
   🎯 المعالج
   ═══════════════════════════════════════════ */
const handler = async (m, { conn, text }) => {
  try {
    const chatId = m.chat

    /* 🎯 تحديد الهدف */
    let targetJid = null
    let targetName = text

    if (m.quoted) {
      targetJid = m.quoted.sender
      targetName = m.quoted.pushName || targetJid?.split('@')[0] || 'مجهول'
    } else if (m.mentionedJid?.length > 0) {
      targetJid = m.mentionedJid[0]
      targetName = text || targetJid?.split('@')[0] || 'مجهول'
    } else if (text) {
      targetName = text
      const phoneMatch = text.match(/\d{10,15}/g)
      if (phoneMatch) targetJid = phoneMatch[0] + '@s.whatsapp.net'
    } else if (!m.isGroup) {
      // 🍁 في الخاص وبدون منشن/رد/نص: الهدف تلقائياً هو الشخص اللي تكلمه بالخاص
      targetJid = m.chat
      targetName = m.chat.split('@')[0]
    } else {
      return conn.sendMessage(chatId, {
        text: `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
❌ مـنـشـن أو رد عـلـى رسـالـة
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
      }, { quoted: m })
    }

    /* 🔍 جلب الاسم من المجموعة */
    if (targetJid && targetName === targetJid.split('@')[0]) {
      try {
        const metadata = await conn.groupMetadata(chatId)
        const participant = metadata?.participants?.find(p => (p.id || p.jid) === targetJid)
        if (participant?.name) targetName = participant.name
      } catch {}
    }

    if (targetJid && targetName === targetJid.split('@')[0]) {
      // 🍁 بالخاص m.pushName هو اسم المرسِل (أنت)، مش اسم الطرف التاني —
      // فنجيب اسم الهدف الصحيح عبر conn.getName بدل ما نعرض اسمك أنت
      try {
        const n = await conn.getName(targetJid)
        if (n) targetName = n
      } catch {}
    }

    /* ⚡ رياكت */
    await conn.sendMessage(chatId, { react: { text: '🔮', key: m.key } })

    /* 🖼️ صورة البروفايل */
    let imageUrl = pick(FALLBACK_IMAGES)
    if (targetJid) {
      try {
        const ppUrl = await conn.profilePictureUrl(targetJid, 'image')
        if (ppUrl) imageUrl = ppUrl
      } catch {}
    }

    const imageBuffer = await getImageBuffer(imageUrl)
    const analysis = buildAnalysis(targetName, targetJid)
    const mentions = targetJid ? [targetJid] : []

    /* ═══════════════════════════════════════════
       🎛️ بناء الرسالة مع الزر
       ═══════════════════════════════════════════ */
    if (imageBuffer) {
      /* 🖼️ مع صورة */
      const media = await prepareWAMessageMedia(
        { image: imageBuffer },
        { upload: conn.waUploadToServer }
      )

      const interactiveMessage = {
        body: { text: analysis },
        footer: { text: `🍁 ${BOT_NAME}` },
        header: {
          hasMediaAttachment: true,
          imageMessage: media.imageMessage
        },
        nativeFlowMessage: {
          buttons: [
            {
              name: 'cta_url',
              buttonParamsJson: JSON.stringify({
                display_text: '📢 قناة البوت',
                url: CHANNEL_LINK,
                merchant_url: CHANNEL_LINK
              })
            }
          ]
        },
        contextInfo: {
          mentionedJid: mentions,
          isForwarded: false,
          forwardedNewsletterMessageInfo: {
            newsletterJid: CHANNEL_JID,
            newsletterName: CHANNEL_NAME,
            serverMessageId: -1
          }
        }
      }

      const msg = generateWAMessageFromContent(
        chatId,
        {
          viewOnceMessage: {
            message: {
              interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
            }
          }
        },
        { userJid: conn.user.jid, quoted: m }
      )

      await conn.relayMessage(chatId, msg.message, { messageId: msg.key.id })

    } else {
      /* 📝 نص فقط مع زر */
      const interactiveMessage = {
        body: { text: analysis },
        footer: { text: `🍁 ${BOT_NAME}` },
        header: { hasMediaAttachment: false },
        nativeFlowMessage: {
          buttons: [
            {
              name: 'cta_url',
              buttonParamsJson: JSON.stringify({
                display_text: '📢 قناة البوت',
                url: CHANNEL_LINK,
                merchant_url: CHANNEL_LINK
              })
            }
          ]
        },
        contextInfo: {
          mentionedJid: mentions,
          isForwarded: false,
          forwardedNewsletterMessageInfo: {
            newsletterJid: CHANNEL_JID,
            newsletterName: CHANNEL_NAME,
            serverMessageId: -1
          }
        }
      }

      const msg = generateWAMessageFromContent(
        chatId,
        {
          viewOnceMessage: {
            message: {
              interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
            }
          }
        },
        { userJid: conn.user.jid, quoted: m }
      )

      await conn.relayMessage(chatId, msg.message, { messageId: msg.key.id })
    }

  } catch (error) {
    console.error(`🍁 [DESCRIBE] خطأ:`, error.message)
    await conn.reply(m.chat, `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
❌ فـشـل الـتـحـلـيـل
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`, m)
  }
}

/* ═══════════════════════════════════════════
   📌 الإعدادات
   ═══════════════════════════════════════════ */
handler.usage = ['شخصية @مستخدم']
handler.category = 'fun'
handler.command = /^(بروف|صورته|وصفه|بروفيل)$/i
handler.description = '🔮 تحليل شخصية احترافي'
handler.help = ['شخصية @مستخدم']
handler.tags = ['fun']

export default handler