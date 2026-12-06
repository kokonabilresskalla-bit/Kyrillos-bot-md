// أمر إرسال رسالة خاصة — للمطورين المعرّفين في settings.js فقط
const handler = async (m, { conn, text, isROwner }) => {
  if (isROwner !== true) {
    return conn.reply(m.chat, '❌ هذا الأمر مخصص للمطورين المسجلين في settings.js فقط', m)
  }

  const usage = `🧬 *الاستخدام الصحيح:* .ازعاج رقم_المستهدف\n*مثال:* .ازعاج 212XXXXXXXXX`
  if (!text) return conn.reply(m.chat, usage, m)

  const cleanTarget = String(text).trim().replace(/[^0-9]/g, '')
  if (!/^\d{8,15}$/.test(cleanTarget)) {
    return conn.reply(m.chat, '❌ الرقم غير صالح. أرسل رقم واتساب دولياً من 8 إلى 15 رقماً.', m)
  }

  const jid = `${cleanTarget}@s.whatsapp.net`

  try {
    await conn.sendMessage(jid, { text: 'كيفك يا وحش' })
    return conn.reply(m.chat, `✅ تم إرسال الرسالة إلى الرقم *${cleanTarget}* بنجاح`, m)
  } catch (error) {
    console.error('[ازعاج] send failed:', error)
    return conn.reply(m.chat, '❌ فشل إرسال الرسالة. تأكد من صحة الرقم وأنه متاح على واتساب.', m)
  }
}

handler.help = ['ازعاج']
handler.tags = ['owner']
handler.command = ['ازعاج']
handler.rowner = true

export default handler
