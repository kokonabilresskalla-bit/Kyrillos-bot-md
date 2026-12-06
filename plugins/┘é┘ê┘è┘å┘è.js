/* ═══════════════════════════════════════════════════════════
   🍁 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — ترقية حساب المطور
   📁 /home/container/plugins/powerup.js
   ✅ للمطور الرئيسي فقط | حقول يوغي يو
   👑 Dev: كيرا كوكو
   ═══════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   🍁 الهوية
   ═══════════════════════════════════════════ */
const BOT_NAME = 'KYRILLOS-MD'
const DEV_NAME = 'كيرا كوكو'

/* ═══════════════════════════════════════════
   🛡️ تهيئة آمنة
   ═══════════════════════════════════════════ */
function ensureDB() {
  if (!global.db) global.db = { data: { users: {}, chats: {} } }
  if (!global.db.data) global.db.data = { users: {}, chats: {} }
  if (!global.db.data.users) global.db.data.users = {}
}

/* ═══════════════════════════════════════════
   🎯 المعالج
   ═══════════════════════════════════════════ */
let handler = async (m, { conn, isROwner }) => {
  ensureDB()

  const senderNumber = (m.sender || '').split('@')[0].split(':')[0]

  /* 🛡️ settings.js هو المصدر الوحيد لصلاحية المطور */
  if (isROwner !== true) {
    return conn.sendMessage(m.chat, {
      text: `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
❌ مرفوض — هذا الأمر للمطورين الموجودين في settings.js فقط
◈ رقمك: +${senderNumber}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
    }, { quoted: m })
  }

  await conn.sendMessage(m.chat, { react: { text: '⚡', key: m.key } })

  /* 💾 تهيئة المستخدم */
  if (!global.db.data.users[m.sender]) global.db.data.users[m.sender] = {}
  const user = global.db.data.users[m.sender]

  /* 🔥 الترقية الكاملة */
  user.monedas = 999999999999
  user.points = 999999999999
  user.coin = 999999999999
  user.exp = 999999999
  user.level = 9999
  user.limit = 999999
  user.premium = true
  user.role = '👑 الـمـطـوّر الـمـطـلـق'
  user.registered = true

  /* 📢 رسالة التأكيد */
  await conn.sendMessage(m.chat, {
    text: `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
⚡ تـم الـتـرقـيـة
🍁 ═══════════ 🍁
◈ الحساب: @${senderNumber}
◈ النقود: ∞ لا نهائي
◈ الخبرة: 999,999,999
◈ المستوى: 9,999
◈ الرتبة: 👑 المطور المطلق
◈ الحالة: ⭐ Premium
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`,
    mentions: [m.sender]
  }, { quoted: m })
}

/* ═══════════════════════════════════════════
   📌 الإعدادات
   ═══════════════════════════════════════════ */
handler.help = ['قويني']
handler.tags = ['owner']
handler.command = /^(قويني|لفل_اب|powerup|ترقية|تطوير|upgrade)$/i
handler.owner = true

export default handler