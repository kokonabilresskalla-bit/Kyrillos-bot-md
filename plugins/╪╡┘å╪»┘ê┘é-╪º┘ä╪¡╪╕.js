/* ═══════════════════════════════════════════════════════════
   🍁 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — صندوق الحظ
   📁 /home/container/plugins/luckybox.js
   ✅ مستقل تماماً | 30 دقيقة كولداون | 1% جائزة أسطورية
   👑 Dev: كيرا كوكو
   ═══════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   🍁 الهوية
   ═══════════════════════════════════════════ */
const BOT_NAME = 'KYRILLOS-MD'
const DEV_NAME = 'كيرا كوكو'

/* ═══════════════════════════════════════════
   ⚙️ الإعدادات
   ═══════════════════════════════════════════ */
const COOLDOWN = 30 * 60 * 1000           // 30 دقيقة
const LEGENDARY_CHANCE = 0.01             // 1%
const LEGENDARY_REWARD = 500000
const NORMAL_MIN = 10000
const NORMAL_MAX = 50000

/* ═══════════════════════════════════════════
   🛡️ قاعدة البيانات
   ═══════════════════════════════════════════ */
function ensureDB() {
  if (!global.db) global.db = { data: { users: {}, chats: {} } }
  if (!global.db.data) global.db.data = { users: {}, chats: {} }
  if (!global.db.data.users) global.db.data.users = {}
}

function ensureUser(sender) {
  ensureDB()
  if (!global.db.data.users[sender]) {
    global.db.data.users[sender] = {
      monedas: 0,
      points: 0,
      coin: 0,
      diamond: 0,
      exp: 0,
      level: 0,
      lastbox: 0,
      lastClaim: 0
    }
  }
  const u = global.db.data.users[sender]
  if (typeof u.monedas !== 'number') u.monedas = 0
  if (typeof u.lastbox !== 'number') u.lastbox = 0
  return u
}

/* ═══════════════════════════════════════════
   ⏱️ تنسيق الوقت
   ═══════════════════════════════════════════ */
function msToTime(duration) {
  const minutes = Math.floor(duration / 60000)
  const seconds = Math.floor((duration % 60000) / 1000)
  return `${minutes}د ${seconds}ث`
}

/* ═══════════════════════════════════════════
   🎯 المعالج
   ═══════════════════════════════════════════ */
const handler = async (m, { conn }) => {
  try {
    const user = ensureUser(m.sender)
    const now = Date.now()
    const lastBox = user.lastbox || 0

    /* 1️⃣ تحقق من الكولداون */
    if (now - lastBox < COOLDOWN) {
      const remaining = COOLDOWN - (now - lastBox)
      return conn.sendMessage(m.chat, {
        text: `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
⏳ الـصـنـدوق مـغـلـق
◈ عُد في: ${msToTime(remaining)}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
      }, { quoted: m })
    }

    /* 2️⃣ تحديد الجائزة */
    const isLegendary = Math.random() < LEGENDARY_CHANCE
    let reward, msg

    if (isLegendary) {
      /* 🌟 جائزة أسطورية */
      reward = LEGENDARY_REWARD
      msg = `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
✨ صـنـدوق أسـطـوري ✨
🍁 ═══════════ 🍁
🌟 مـبـروك!
◈ ربحت: ${reward.toLocaleString()} 🪙
◈ الحظ: 🏆 نادر جداً (1%)
🍁 ═══════════ 🍁
🕐 عُد بعد 30 دقيقة
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
    } else {
      /* 🎁 جائزة عادية */
      reward = Math.floor(Math.random() * (NORMAL_MAX - NORMAL_MIN + 1)) + NORMAL_MIN
      msg = `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
🎁 صـنـدوق الـحـظ
🍁 ═══════════ 🍁
📦 فتحت صندوقاً عادياً
◈ ربحت: ${reward.toLocaleString()} 🪙
🍁 ═══════════ 🍁
🕐 عُد بعد 30 دقيقة
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
    }

    /* 3️⃣ إضافة الجائزة */
    user.monedas = (user.monedas || 0) + reward
    user.lastbox = now

    /* 4️⃣ رياكت */
    await conn.sendMessage(m.chat, { react: { text: isLegendary ? '🌟' : '🎁', key: m.key } })

    /* 5️⃣ إرسال الرسالة */
    await conn.sendMessage(m.chat, { text: msg }, { quoted: m })

  } catch (e) {
    console.error('🍁 [LUCKYBOX] خطأ:', e.message)
    await conn.reply(m.chat, `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
❌ فـشـل فـتـح الـصـنـدوق
◈ ${e.message.slice(0, 100)}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`, m)
  }
}

/* ═══════════════════════════════════════════
   📌 الإعدادات
   ═══════════════════════════════════════════ */
handler.command = /^(صندوق-الحظ|box|حظي|هدية|صندوق)$/i
handler.category = 'rpg'
handler.help = ['صندوق']
handler.tags = ['rpg']

export default handler