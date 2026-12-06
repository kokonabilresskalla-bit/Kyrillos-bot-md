// plugins/تحكم-الخاص.js
// 🔓 التحكم باستجابة البوت في الخاص (للمطور فقط)
//   .تفعيل_خاص   → يستجيب البوت في الخاص
//   .ايقاف_خاص   → يتجاهل رسائل الخاص (المطور ورسائلك أنت fromMe تبقى تعمل)
//   .حالة_خاص    → عرض الحالة
// يحفظ الحالة في قاعدة البيانات فتبقى بعد إعادة التشغيل. الافتراضي: مفعّل.

const isOn = () => global.db?.data?.settings?.privateChat?.enabled !== false

async function save(enabled) {
   if (typeof global.db?.writeData === 'function') {
      await global.db.writeData('settings', 'privateChat', { enabled })
   } else if (global.db?.data) {
      global.db.data.settings = global.db.data.settings || {}
      global.db.data.settings.privateChat = { enabled }
   }
}

const LINE = '━━━━━━━━━━━━━━'

let handler = async (m, { command }) => {
   const cmd = String(command || '').replace(/^[.#!/]/, '').toLowerCase()

   if (cmd === 'تفعيل_خاص') {
      if (isOn()) return m.reply(`🔓 *الخاص مفعّل أصلاً*\n${LINE}\nالبوت يستجيب في الخاص.`)
      await save(true)
      return m.reply(`✅ *تم تفعيل الخاص*\n${LINE}\nالبوت الآن يستجيب في الرسائل الخاصة.`)
   }

   if (cmd === 'ايقاف_خاص') {
      if (!isOn()) return m.reply(`🔒 *الخاص موقوف أصلاً*\n${LINE}\nالبوت يتجاهل رسائل الخاص من غير المطور.`)
      await save(false)
      return m.reply(`⛔ *تم إيقاف الخاص*\n${LINE}\nالبوت يتجاهل الآن رسائل الخاص.\nأنت (المطور) ورسائلك fromMe تبقى تعمل، وللرجوع: .تفعيل_خاص`)
   }

   // حالة_خاص
   return m.reply(
      `🔓 *حالة الخاص*\n${LINE}\n` +
      `الاستجابة في الخاص: ${isOn() ? '✅ مفعّلة' : '⛔ موقوفة'}\n` +
      `رسائلك أنت (fromMe) والمطور: ✅ تعمل دائماً\n${LINE}\n` +
      `▸ .تفعيل_خاص\n▸ .ايقاف_خاص`
   )
}

handler.command = /^(تفعيل_خاص|ايقاف_خاص|حالة_خاص)$/i
handler.rowner = true
handler.help = ['تفعيل_خاص', 'ايقاف_خاص', 'حالة_خاص']
handler.tags = ['owner']

export default handler