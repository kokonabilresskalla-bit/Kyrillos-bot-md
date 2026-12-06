// plugins/رابط_الجروب.js
// ✧ KYRILLOS-MD - رابط المجموعة 🔗

const LINK_IMAGE = 'https://iili.io/onYTzZP.jpg'

const handler = async (m, { conn, isAdmin, isBotAdmin }) => {
  try {
    if (!m.isGroup) return global.dfail('group', m, conn)
    if (!isAdmin) return global.dfail('admin', m, conn)
    if (!isBotAdmin) return global.dfail('botAdmin', m, conn)

    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } })

    let inviteCode = await conn.groupInviteCode(m.chat)
    let inviteLink = 'https://chat.whatsapp.com/' + inviteCode

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } })
    
    await conn.sendMessage(m.chat, {
      image: { url: LINK_IMAGE },
      caption: `📌 *تفضل لينك الشات*\n\n🔗 ${inviteLink}\n\n⚡ *🇲🇦 - KYRILLOS-MD*`
    }, { quoted: m })

  } catch (e) {
    console.error('[🍁-رابط] خطأ:', e)
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } })
    m.reply('❌ فشل جلب الرابط - تأكد من صلاحيات البوت')
  }
}

handler.command = /^(رابط_الجروب|invite|getlink|رابط|الرابط)$/i
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler