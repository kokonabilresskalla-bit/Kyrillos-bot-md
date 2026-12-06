/* ═══════════════════════════════════════════════════════════
   🍁 KYRILLOS-MD — مفاتيح حماية المجموعة (on2 / off2)
   📁 plugins/تشغيل_حماية.js
   الأوامر: .on2 <ميزة> / .off2 <ميزة>
   الميزات: antilink | welcome | antispam
   ═══════════════════════════════════════════════════════════

   ⚠️ تعديلات عن الكود المُرسَل (بالضبط ليه، مهم تعرفها):

   1) حذفت ميزة "antiarabe" بالكامل ولم أنقلها.
      كانت تطرد أي عضو جديد تلقائياً إذا كان رقمه يبدأ بمقدمة دولة عربية
      (212/971/965/966/974/973/962/20 أو بدون مقدمة) — هذا طرد تلقائي
      بسبب الجنسية/الأصل القومي المُستنتَج من الرقم، وهذا تمييز بحت
      (discrimination) سواء كان الهدف مزاحاً بين الأصدقاء أو جاداً.
      ما قدرت أساعد بهذا الجزء تحديداً مهما كان السياق. باقي الميزات
      (antilink / antispam / welcome) لا علاقة لها بهذا، ونقلتها كاملة.

   2) ما أعدت بناء "antilink" من الصفر بفلاغ جديد (chat.antilink بحروف
      صغيرة كما بالكود الأصلي) — عندك أصلاً plugins/group-protect.js
      يطبّق antilink حقيقي وأقوى (يدعم LID، يحذف الرسالة، يطرد، ومفعّل
      افتراضياً) لكن بفلاغ مختلف الاسم: chat.antiLink (بحرف L كبير).
      لو ضفت فلاغاً ثانياً بنفس المعنى باسم مختلف كان راح يصير عندك
      نظامان منفصلان لا يعرف أحدهما عن الثاني، فيختلط عليك مين شغّال.
      هذا الأمر هنا الآن يتحكم بنفس فلاغ group-protect.js مباشرة.

   3) الترحيب والوداع لهما معالج واحد في plugins/مضادات_3.js، ومفتاحهما
      chat.welcome. هذا الأمر يغيّر المفتاح نفسه، ولا يخلط الترحيب مع
      chat.detect المسؤول عن إشعارات تغييرات المجموعة الأخرى.

   4) "antispam" (حذف الرسائل الطويلة جداً) هو الميزة الوحيدة الجديدة
      فعلاً هنا، فنقلتها كما هي بعد تبسيط الرسائل والتبريز بهوية البوت.
   ═══════════════════════════════════════════════════════════ */

const EMOJI = '🍁'
const BOT_NAME = 'KYRILLOS-MD'

const FEATURE_FLAGS = {
  antilink: 'antiLink',   // نفس فلاغ group-protect.js (لا تكرار)
  welcome: 'welcome',     // نفس فلاغ مضادات_3.js
  antispam: 'antispam'    // فلاغ جديد خاص بهذا الملف فقط
}

const handler = async (m, { conn, args, command, isAdmin, isOwner }) => {
  if (!m.isGroup) return m.reply(`${EMOJI} 🔒 *هذا الأمر مخصص للمجموعات فقط*`)

  if (!global.db.data.chats[m.chat]) global.db.data.chats[m.chat] = {}
  const chat = global.db.data.chats[m.chat]

  const type = (args[0] || '').toLowerCase()
  const enable = ['on', 'on2', 'تشغيل'].includes(String(command || '').toLowerCase())

  if (!Object.keys(FEATURE_FLAGS).includes(type)) {
    return m.reply(
      `${EMOJI} *مفاتيح حماية المجموعة*\n` +
      `━━━━━━━━━━━━━━━\n` +
      `▸ \`.on2 antilink\` / \`.off2 antilink\`\n` +
      `▸ \`.on2 welcome\` / \`.off2 welcome\`\n` +
      `▸ \`.on2 antispam\` / \`.off2 antispam\`\n` +
      `━━━━━━━━━━━━━━━\n${EMOJI} *${BOT_NAME}*`
    )
  }

  if (!(isAdmin || isOwner)) {
    return m.reply(`${EMOJI} ❌ *هذا الأمر للمشرفين فقط*`)
  }

  const flag = FEATURE_FLAGS[type]
  chat[flag] = enable
  if (type === 'welcome') {
    // Keep the feature panel and the legacy per-chat store in sync.
    if (!global._gs) global._gs = {}
    if (!global._gs[m.chat]) global._gs[m.chat] = {}
    global._gs[m.chat].welcome = enable
  }

  return m.reply(
    `${EMOJI} ${enable ? '✅' : '🚫'} *${type}* ${enable ? 'مفعّل' : 'متوقف'} بنجاح\n${EMOJI} *${BOT_NAME}*`
  )
}

handler.command = ['on2', 'off2', 'تشغيل', 'ايقاف']
handler.group = true
handler.register = true
handler.tags = ['group']
handler.help = [
  'on2 antilink', 'off2 antilink',
  'on2 welcome', 'off2 welcome',
  'on2 antispam', 'off2 antispam'
]

// ═══════════════════════════════════════════
// 🍁 مضاد الرسائل الطويلة جداً (antispam) — الميزة الجديدة الوحيدة هنا
// ═══════════════════════════════════════════
handler.before = async (m, { conn, isBotAdmin }) => {
  if (!m.isGroup) return
  const chat = global.db.data.chats[m.chat]
  if (!chat?.antispam) return
  if (!m.text || m.text.length <= 5000) return

  const userTag = `@${m.sender.split('@')[0]}`

  if (!isBotAdmin) {
    await conn.sendMessage(m.chat, {
      text: `${EMOJI} ⚠️ *رسالة طويلة جداً من ${userTag}*\nلكنني لست مشرفاً هنا، لا أقدر أحذفها.`,
      mentions: [m.sender]
    })
    return false
  }

  try {
    await conn.sendMessage(m.chat, {
      delete: {
        remoteJid: m.chat,
        fromMe: false,
        id: m.key.id,
        participant: m.key.participant
      }
    })
    await conn.sendMessage(m.chat, {
      text: `${EMOJI} 🚫 *تم حذف رسالة طويلة جداً من ${userTag}*`,
      mentions: [m.sender]
    })
  } catch (error) {
    console.error('[تشغيل_حماية antispam] خطأ:', error)
    await conn.sendMessage(m.chat, {
      text: `${EMOJI} ⚠️ *حدث خطأ أثناء حذف الرسالة الطويلة*`,
      mentions: [m.sender]
    })
  }

  return false
}

export default handler
