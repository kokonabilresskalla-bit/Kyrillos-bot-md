/* ═══════════════════════════════════════════════════════════
   🍁 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — البنك
   📁 /home/container/plugins/bank.js
   ✅ رابط صورة يعمل (Pinterest)
   ═══════════════════════════════════════════════════════════ */

import axios from 'axios'

const BOT_NAME = 'KYRILLOS-MD'
const CHANNEL_JID = (global.channelJid || '')
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD'

/* 🖼️ رابط صورة يعمل */
const IMG = 'https://iili.io/onYxluS.jpg'

async function getImageBuffer(url) {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 30000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'image/*,*/*'
    },
    maxRedirects: 5
  })
  const buffer = Buffer.from(res.data)
  if (buffer.length < 100) throw new Error('الصورة صغيرة جداً')
  return buffer
}

function ensureDB() {
  if (!global.db) global.db = { data: { users: {}, chats: {} } }
  if (!global.db.data) global.db.data = { users: {}, chats: {} }
  if (!global.db.data.users) global.db.data.users = {}
}

function initUser(user) {
  if (!user) user = {}
  if (typeof user.monedas !== 'number') user.monedas = 0
  if (typeof user.points !== 'number') user.points = 0
  if (typeof user.exp !== 'number') user.exp = 0
  if (typeof user.level !== 'number') user.level = 0
  if (typeof user.coin !== 'number') user.coin = 0
  return user
}

function getTotalCoins(user) {
  return (user.monedas || 0) + (user.points || 0) + (user.coin || 0)
}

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

let handler = async (m, { conn }) => {
  try {
    ensureDB()

    const quotedSender = m.quoted?.sender || m.quoted?.key?.participant || m.quoted?.participant
    let who = m.mentionedJid?.[0] || quotedSender || m.sender

    const botId = conn.user?.id || conn.user?.jid
    if (who === botId || who === botId?.split(':')[0] + '@s.whatsapp.net') {
      return conn.sendMessage(m.chat, { react: { text: '✖️', key: m.key } })
    }

    if (!global.db.data.users[who]) global.db.data.users[who] = {}
    let user = initUser(global.db.data.users[who])

    let name = 'مستخدم'
    try { name = await conn.getName(who) } catch {}

    const rank = getRank(user.level || 0)
    const displayName = who === m.sender ? name : '@' + who.split('@')[0]
    const totalCoins = getTotalCoins(user)

    const txt = `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
☠ ─── البنك ───
◈ الساحر: ${displayName}
◈ العملات: ${totalCoins.toLocaleString()}
◈ الخبرة: ${(user.exp || 0).toLocaleString()}
◈ المستوى: ${(user.level || 0).toLocaleString()}
◈ الرتبة: ${rank}
◈ التاريخ: ${new Date().toLocaleString('ar-EG')}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`

    let imageBuffer = null
    try {
      imageBuffer = await getImageBuffer(IMG)
      console.log(`[BANK] ✅ تم تحميل الصورة (${imageBuffer.length} bytes)`)
    } catch (imgErr) {
      console.log(`[BANK] ⚠️ فشل تحميل الصورة: ${imgErr.message}`)
    }

    const messageContent = imageBuffer
      ? {
          image: imageBuffer,
          caption: txt,
          mentions: [who],
          contextInfo: {
            isForwarded: false,
            forwardedNewsletterMessageInfo: {
              newsletterJid: CHANNEL_JID,
              serverMessageId: '',
              newsletterName: CHANNEL_NAME
            }
          }
        }
      : { text: txt, mentions: [who] }

    await conn.sendMessage(m.chat, messageContent, { quoted: m })

  } catch (e) {
    console.error('[KYRILLOS/Bank] ❌ خطأ:', e.message)
    await conn.reply(m.chat, `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
❌ فـشـل الـبنـك
◈ ${e.message.slice(0, 150)}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`, m)
  }
}

handler.help = ['bank', 'بنك']
handler.tags = ['rpg']
handler.command = /^(بنك|bank|البنك|banco)$/i

export default handler