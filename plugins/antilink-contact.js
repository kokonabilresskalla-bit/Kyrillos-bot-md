// plugins/antilink-contact.js
// 🛡️ مضاد روابط واتساب + مضاد جهات الاتصال
// ✅ يعمل تلقائياً دائماً في كل القروبات فور إقلاع البوت (بدون أمر تفعيل)
// ⚡ طرد فوري + حذف الرسالة

// روابط واتساب فقط: روابط القروبات + روابط القنوات
const WA_LINK = /(chat\.whatsapp\.com\/|whatsapp\.com\/channel\/|whatsapp\.com\/invite\/|wa\.me\/channel\/)/i

function getText(m) {
   return [
      m.text,
      m.msg?.text,
      m.msg?.caption,
      m.msg?.conversation,
      m.message?.conversation,
      m.message?.extendedTextMessage?.text,
      m.message?.imageMessage?.caption,
      m.message?.videoMessage?.caption
   ].filter(Boolean).join(' ')
}

function isContactMessage(m) {
   if (m.mtype === 'contactMessage' || m.mtype === 'contactsArrayMessage') return true
   const msg = m.message || {}
   return !!(msg.contactMessage || msg.contactsArrayMessage)
}

let handler = m => m

handler.before = async function (m, { conn, isAdmin, isOwner, isROwner, isBotAdmin }) {
   try {
      if (!m.isGroup || m.fromMe || m.isBaileys) return false

      const hasLink = WA_LINK.test(getText(m))
      const hasContact = isContactMessage(m)
      if (!hasLink && !hasContact) return false

      // المشرفون والمطورون مستثنون
      if (isAdmin || isOwner || isROwner) return false

      // لازم البوت مشرف حتى يقدر يطرد
      if (!isBotAdmin) return false

      // 1) حذف الرسالة
      try { await conn.sendMessage(m.chat, { delete: m.key }) } catch {}

      // 2) طرد فوري
      await conn.groupParticipantsUpdate(m.chat, [m.sender], 'remove')

      // 3) إشعار
      const reason = hasContact ? 'إرسال جهة اتصال' : 'نشر رابط واتساب'
      await conn.sendMessage(m.chat, {
         text: `🛡️ تم طرد @${m.sender.split('@')[0]} فوراً\n📌 السبب: ${reason}`,
         mentions: [m.sender]
      })

      return true
   } catch (e) {
      console.error('antilink-contact error:', e)
      return false
   }
}

export default handler