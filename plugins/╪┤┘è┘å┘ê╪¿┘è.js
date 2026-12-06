// plugins/shinobi-game.js
// لعبة الشينوبي — هوية البوت موحّدة مركزياً

const BRAND = { botName: global.botNameShort || 'KYRILLOS-MD' }

const LINE = '🍃 ═══════════ 🍃'

const SHINOBI = [
   'يشبه ناروتو أوزوماكي 🍁 - عنيد ولا يستسلم أبدا',
   'يشبه ساسكي أوتشيها ⚡ - بارد وغامض وذكي',
   'يشبه كاكاشي هاتاكي 📚 - حكيم وهادئ والكل يثق به',
   'يشبه إيتاتشي أوتشيها 🐦‍⬛ - مضحي ويحمل سرا كبيرا',
   'يشبه ميناتو ناميكازي 💨 - سريع وقائد بالفطرة',
   'يشبه جيرايا الحكيم 🐸 - مرح وقوي ويحب السفر',
   'يشبه مادارا أوتشيها 👑 - هيبته قوية وكلمته مسموعة',
   'يشبه أوبيتو أوتشيها 🌀 - وفي لكن الحياة قست عليه',
   'يشبه باين - ناغاتو ☯️ - يبحث عن السلام بطريقته',
   'يشبه غارا 🏜️ - كان منعزلا لكنه أصبح قويا',
   'يشبه روك لي 🔥 - مجتهد ويؤمن أن الجهد يتفوق على الموهبة',
   'يشبه شيكامارو نارا 🧠 - عبقري لكنه كسول',
   'يشبه هيناتا هيوغا 💜 - خجولة وقلبها طيب',
   'يشبه ساكورا هارونو 🌸 - قوية وطيبة',
   'يشبه كوراما 🦊 - غاضب لكنه طيب من الداخل',
   'يشبه أوروتشيمارو 🐍 - ذكي وغامض',
   'يشبه كيسامي 🦈 - قوي ويشبه القرش',
   'يشبه ديدارا 💥 - فنان ويحب الانفجارات'
]

const pick = arr => arr[Math.floor(Math.random() * arr.length)]
const digits = jid => String(jid || '').split('@')[0].split(':')[0]


// تحويل هوية المشارك عبر خريطة واتساب الموثوقة؛ لا نركّب PN من أرقام LID.
async function toPhoneJid(conn, p) {
   const ids = [p.phoneNumber, p.jid, p.id, p.lid].filter(Boolean)
   for (const raw of ids) {
      try {
         const resolved = await conn.resolveJid?.(raw, { prefer: 'pn' }) || conn.decodeJid?.(raw) || raw
         if (/@(s\.whatsapp\.net|hosted|lid|hosted\.lid)$/.test(resolved)) return resolved
      } catch {}
   }
   return null
}

let handler = async (m, { conn }) => {
   if (!m.isGroup) {
      return m.reply(`${LINE}\n${BRAND.botName}\n${LINE}\n❌ للمجموعات فقط\n${LINE}`)
   }

   try {
      const metadata = await conn.groupMetadata(m.chat)

      // استثناء البوت بمقارنة الهوية PN↔LID، وليس بمقارنة الأرقام الداخلية وحدها.
      const botAliases = await conn.getIdentityAliases?.(conn.user?.id, conn.user?.jid, conn.user?.lid) ||
         new Set([conn.user?.id, conn.user?.jid, conn.user?.lid].filter(Boolean))
      const members = []
      for (const p of (metadata.participants || [])) {
         const ids = [p.id, p.phoneNumber, p.jid, p.lid].filter(Boolean)
         if (!ids.length) continue
         const aliases = await conn.getIdentityAliases?.(...ids) || new Set(ids)
         if (![...aliases].some(id => botAliases.has(id))) members.push(p)
      }

      if (!members.length) {
         return m.reply(`${LINE}\n${BRAND.botName}\n${LINE}\n❌ لا يوجد أعضاء\n${LINE}`)
      }

      // نخلط الأعضاء ونأخذ أول واحد نقدر نعرف رقمه الحقيقي
      const shuffled = [...members].sort(() => Math.random() - 0.5)
      let randomMember = null
      let randomId = null
      for (const p of shuffled.slice(0, 15)) {
         const jid = await toPhoneJid(conn, p)
         if (jid) { randomMember = p; randomId = jid; break }
      }
      // احتياطي: لو ما قدرنا نحوّل أي واحد نستخدم المعرّف الأصلي
      if (!randomId) {
         randomMember = shuffled[0]
         randomId = randomMember.id
      }

      const shinobi = pick(SHINOBI)
      const percent = Math.floor(Math.random() * 16) + 85

      // الاسم الحقيقي
      let displayName = randomMember.notify || randomMember.name || ''
      if (!displayName) {
         try { displayName = await conn.getName(randomId) } catch {}
      }
      if (!displayName) displayName = digits(randomId)

      try { await conn.sendMessage(m.chat, { react: { text: '🍁', key: m.key } }) } catch {}

      // نص المنشن لازم يكون @ + رقم الـ JID نفسه المرسل في mentions
      const text =
         `${LINE}\n` +
         `${BRAND.botName}\n` +
         `${LINE}\n` +
         `🍃 *اختبار الشينوبي*\n` +
         `◈ العضو: @${digits(randomId)}\n` +
         `◈ الاسم: ${displayName}\n` +
         `◈ يشبه: ${shinobi}\n` +
         `◈ نسبة الشبه: ${percent}%\n` +
         `${LINE}`

      await conn.sendMessage(m.chat, {
         text,
         mentions: [randomId],
         contextInfo: { mentionedJid: [randomId] }
      }, { quoted: m })

   } catch (e) {
      console.error('🍃 خطأ في لعبة الشينوبي:', e)
      m.reply(`${LINE}\n${BRAND.botName}\n${LINE}\n❌ حدث خطأ\n💡 حاول مرة أخرى\n${LINE}`)
   }
}

handler.command = ['شينوبي', 'shinobi', 'ناروتو']
handler.help = ['شينوبي']
handler.tags = ['fun']
handler.group = true

export default handler