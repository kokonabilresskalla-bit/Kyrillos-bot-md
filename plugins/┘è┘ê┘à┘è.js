/* ═══════════════════════════════════════════════════════════
   🍁 KYRILLOS-MD — المكافأة اليومية
   📁 /home/container/plugins/daily.js
   ✅ مستقل تماماً | كل 12 ساعة | عملات + خبرة + ماس
   👑 Dev: KYRILLOS-MD
   ═══════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   🍁 الهوية
   ═══════════════════════════════════════════ */
const EMOJI = '🍁'
const BOT_NAME = 'KYRILLOS-MD'
const DEV_NAME = 'KYRILLOS-MD'

/* ═══════════════════════════════════════════
   ⚙️ الإعدادات
   ═══════════════════════════════════════════ */
const COOLDOWN = 12 * 60 * 60 * 1000 // 12 ساعة

/* ═══════════════════════════════════════════
   🎲 أدوات
   ═══════════════════════════════════════════ */
const pick = arr => arr[Math.floor(Math.random() * arr.length)]

function msToTime(duration) {
  const hours = Math.floor(duration / 3600000)
  const minutes = Math.floor((duration % 3600000) / 60000)
  const seconds = Math.floor((duration % 60000) / 1000)
  return `${hours}س ${minutes}د ${seconds}ث`
}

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
      limit: 0,
      premium: false,
      role: 'متدرب',
      lastClaim: 0
    }
  }
  const u = global.db.data.users[sender]
  /* 🛡️ ضمان وجود الحقول */
  if (typeof u.monedas !== 'number') u.monedas = 0
  if (typeof u.points !== 'number') u.points = 0
  if (typeof u.coin !== 'number') u.coin = 0
  if (typeof u.diamond !== 'number') u.diamond = 0
  if (typeof u.exp !== 'number') u.exp = 0
  if (typeof u.level !== 'number') u.level = 0
  if (typeof u.lastClaim !== 'number') u.lastClaim = 0
  return u
}

/* ═══════════════════════════════════════════
   📈 نظام الخبرة والمستوى
   ═══════════════════════════════════════════ */
function getRank(level) {
  if (level >= 100000) return '🌟 ملك الماجيك'
  if (level >= 70) return '👑 ساحر ملكي'
  if (level >= 50) return '⚔️ قائد فرقة'
  if (level >= 40) return '🔮 ساحر عالي'
  if (level >= 30) return '🥇 فارس ذهبي'
  if (level >= 20) return '🥈 فارس فضي'
  if (level >= 10) return '🥉 فارس برونزي'
  if (level >= 5) return '🌱 ساحر مبتدئ'
  return '📘 متدرب'
}

function addExp(sender, amount) {
  const user = ensureUser(sender)
  user.exp += amount

  /* 🎯 حساب المستوى */
  const expNeeded = 500 + (user.level * 100)
  let leveledUp = false
  let oldLevel = user.level

  while (user.exp >= expNeeded + (user.level * 100)) {
    user.exp -= (expNeeded + (user.level * 100))
    user.level += 1
    leveledUp = true
  }

  /* 🏆 تحديث الرتبة */
  user.role = getRank(user.level)

  return {
    leveledUp,
    oldLevel,
    newLevel: user.level,
    levelUpMsg: leveledUp
      ? `🍁 ═══════════ 🍁
🎉 تـرقـيـة مـسـتـوى!
◈ المستوى القديم: ${oldLevel}
◈ المستوى الجديد: ${user.level}
◈ الرتبة الجديدة: ${user.role}
🍁 ═══════════ 🍁`
      : ''
  }
}

/* ═══════════════════════════════════════════
   🎯 المعالج
   ═══════════════════════════════════════════ */
const handler = async (m, { conn, isPrems }) => {
  try {
    const user = ensureUser(m.sender)
    const now = Date.now()
    const lastClaim = user.lastClaim || 0

    /* 1️⃣ التحقق من الكولداون */
    if (now - lastClaim < COOLDOWN) {
      const timeLeft = msToTime(COOLDOWN - (now - lastClaim))
      return conn.sendMessage(m.chat, {
        text: `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
⏳ الـمـكـافـأة فـي وضـع الاسـتـراحـة
◈ عُد في: ${timeLeft}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
      }, { quoted: m })
    }

    /* 2️⃣ تحديد المكافآت */
    const coin = pick([500, 700, 1000, 1500, 2000, 3000, 5000])
    const exp = isPrems
      ? pick([1500, 2000, 2500, 3000, 4000])
      : pick([700, 900, 1200, 1500, 1800])
    const diamonds = pick([1, 2, 3, 4, 5])

    /* 3️⃣ إضافة المكافآت */
    user.monedas = (user.monedas || 0) + coin
    user.diamond = (user.diamond || 0) + diamonds
    user.lastClaim = now

    /* 4️⃣ إضافة الخبرة */
    const result = addExp(m.sender, exp)

    /* 5️⃣ رسالة الاستلام */
    let msg = `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
🎁 مَـكـافـأة يـومـيـة
🍁 ═══════════ 🍁
◈ المسـتـخـدم: @${m.sender.split('@')[0]}
◈ عـضـويـة مميزة: ${isPrems ? '✅' : '❌'}
🍁 ═══════════ 🍁
💰 العملات: +${coin} 🪙
✨ الخبرة: +${exp}
💎 الماس: +${diamonds}
🍁 ═══════════ 🍁
◈ المستوى الحالي: ${user.level}
◈ الرتبة: ${user.role}
🍁 ═══════════ 🍁
🕐 يمكنك المطالبة بعد 12 ساعة
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`

    if (result.leveledUp) {
      msg += `\n\n${result.levelUpMsg}`
    }

    await conn.sendMessage(m.chat, {
      text: msg,
      mentions: [m.sender]
    }, { quoted: m })

  } catch (e) {
    console.error('🍁 [DAILY] خطأ:', e.message)
    await conn.reply(m.chat, `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
❌ فـشـل الاسـتـلام
◈ ${e.message.slice(0, 100)}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`, m)
  }
}

/* ═══════════════════════════════════════════
   📌 الإعدادات
   ═══════════════════════════════════════════ */
handler.command = /^(يومي|daily|claim|مكافأة|مكافاة)$/i
handler.category = 'rpg'
handler.help = ['يومي']
handler.tags = ['rpg']

export default handler