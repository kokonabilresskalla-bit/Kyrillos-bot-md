import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'
import ws from 'ws'
import { theme } from '../core/theme.js'

// ═══════════════════════════════════════
// 📌 معلومات البوت - سوكونا
// ═══════════════════════════════════════
const EMOJI = '⛩️';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';
const CHANNEL_LINK = (global.channel || '');
const MAIN_IMAGE = 'https://files.catbox.moe/7nxvd2.jfif';

async function handler(m, { conn }) {

  const __filename = fileURLToPath(import.meta.url)
  const __dirname = path.dirname(__filename)

  // مسار الجلسات
  const carpetaBase = path.resolve(__dirname, '..', 'MB-2BSubBot')
  let cantidadCarpetas = 0

  try {
    cantidadCarpetas = fs.readdirSync(carpetaBase, { withFileTypes: true })
      .filter(dir => dir.isDirectory()).length
  } catch {}

  // وقت تشغيل السيرفر
  const uptime = convertirMs(process.uptime() * 1000)

  // تأمين conns
  const conns = Array.isArray(global.conns) ? global.conns : []

  const users = conns.filter(
    c =>
      c?.user &&
      c?.ws?.socket &&
      c.ws.socket.readyState !== ws.CLOSED
  )

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // ⛩️ زخارف سوكونا
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  const message = users.map((v, index) => {

    const userDB = global.db?.data?.users?.[v.user.jid] || {}
    const hidden = userDB.privacy === true

    // ❌ تم إزالة رقم البوت
    const botNumber = hidden
      ? '[ مـخـفـي بـسـبـب الـخـصـوصـيـة ]'
      : '🔒 *رقم البوت محفوظ*'

    const prestarStatus =
      !hidden && userDB.prestar
        ? '✅ يـمـكـن اسـتـعـارة الـبـوت لإدخاله جروبات'
        : ''

    return `${EMOJI} 🌸
┊≡ الـرقـم: [${index + 1}]
┊≡ الاسـم: ${v.user.name || userDB.name || 'مجهول'}
┊ الـتـشـغـيـل: \`\`\`${v.uptime ? convertirMs(Date.now() - v.uptime) : 'غير معروف'}\`\`\`
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
┃
┃ 💠 ${botNumber}
┃ ${prestarStatus}
┃
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`
  }).join('\n\n')

  const replyMessage = message.length
    ? message
    : `${EMOJI} 🌸
┊≡ ❌ لا يـوجـد سـب بـوت مـتـصـل حـالـيـاً
┊≡ جـرب لاحـقـاً
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
┃
┃ 💠 يمكنك إنشاء سب بوت خاص بك
┃
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`

  const responseMessage = `
${EMOJI} 🌸
┊≡ قـائـمـة الــبـوتـات الـفـرعـيـة
┊≡ مـمـيـزات إتـصـال تـلـقـائـي
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
┃
┃ ↜ إنـشـاء سـب بـوت مـن أي سـب بـوت
┃
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

*⧉┆📊 الإحـصـائـيـات*
*⧉┆↜ البـوتـات الـمـتـصـلـة:* ${users.length}
*⧉┆↜ الـجـلـسـات الـمـنـشـأة:* ${cantidadCarpetas}
*⧉┆↜ الـجـلـسـات الـنـشـطـة:* ${users.length}
*⧉┆💻 الـسـيـرفـر:* \`\`\`${uptime}\`\`\`

${replyMessage}
`.trim()

  try {
    await conn.sendMessage(
      m.chat,
      {
        image: { url: MAIN_IMAGE },
        caption: responseMessage,
        contextInfo: {
          isForwarded: true,
          forwardingScore: 999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: CHANNEL_JID,
            serverMessageId: '',
            newsletterName: CHANNEL_NAME
          }
        }
      },
      { quoted: m }
    )
  } catch {
    await conn.sendMessage(m.chat, { text: responseMessage }, { quoted: m })
  }
}

handler.command = /^(قائمة_البوتات|البوتات|بوتات|bots|سب_بوتات)$/i
export default handler

function convertirMs(ms) {
  const s = Math.floor(ms / 1000) % 60
  const m = Math.floor(ms / 60000) % 60
  const h = Math.floor(ms / 3600000) % 24
  const d = Math.floor(ms / 86400000)
  return [d ? `${d}d` : '', `${h}h`, `${m}m`, `${s}s`]
    .filter(Boolean)
    .join(' ')
}