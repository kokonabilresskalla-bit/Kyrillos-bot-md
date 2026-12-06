// plugins/marry-game.js
// ──🍁── كوكو 🍁 كيرلس 💚 - لعبة زوجني (زواج عشوائي)
// ✅ يختار عضواً عشوائياً ويزوجك به، والمنشن يظهر برقم الهاتف الحقيقي (حل مشكلة LID)

const BRAND = {
   botName: 'KYRILLOS-MD',
   // اختياري: لو تبي الرسالة تظهر كأنها محوّلة من قناة، عبّي القيمتين (أو اتركهم فاضيين)
   channelId: '',   // مثال: '120363xxxxxxxxxx@newsletter'
   channelName: 'KYRILLOS-MD'  // مثال: global.botNameShort || 'KYRILLOS-MD'
}

const LINE = '💍 ═══════════ 💍'

const MAHR = [
   'كيس نودلز 🍜 ومعه شاي 🍵',
   'قطعة بيتزا 🍕 باردة',
   'ألف تحية صباحية ☀️',
   'سيارة لعبة 🚗 من علبة شيبس',
   'ساعة مكسورة ⌚ لكن بالحب شغالة',
   'أسبوع من التلفزيون 📺 بدون خناق',
   'وجبة برجر 🍔 ورقم الشحن 🔋',
   'كوب قهوة ☕ ووعد بعدم الحلف',
   'خاتم من علبة مشروب غازي 💍',
   'شاحن جوال 🔌 (قيمة نادرة)',
   'قصر على الرمال 🏰 يختفي بأول موجة',
   'رصيد 5 دقائق 📞 للعمر كله'
]

const PLACES = [
   'سطح البيت 🏠',
   'قروب الواتساب هذا 📱',
   'كافيه صغير ☕',
   'شاطئ البحر 🏖️',
   'حديقة عامة 🌳',
   'ملعب الحارة ⚽',
   'مطعم شعبي 🍽️',
   'ساحة الألعاب 🎮'
]

const WISHES = {
   high: [
      'مبروك! زواج مبني على ثقة وحب وبرجر مشترك 🍔❤️',
      'ما شاء الله، تطابق نادر! الله يتمم على خير 🥰',
      'قصة حب سيذكرها التاريخ في سوالف القروب 📖✨'
   ],
   mid: [
      'زواج جيد بس بشرط: لا أحد يمسك الريموت لوحده 📺',
      'فيه توافق، لكن الخلافات على الأكل ستبقى للأبد 🍕',
      'مبروك! خليكم صابرين على بعض والأيام بتصلح 😅'
   ],
   low: [
      'الله يعينكم... بيتفاهمون أو بينتقلون لقروب ثاني 😂',
      'زواج مصيره الخناق كل يوم، لكن حلو للمسلسلات 🍿',
      'نسبة التوافق ضعيفة، بس الحب أعمى فكملوا 🙈'
   ]
}

const pick = arr => arr[Math.floor(Math.random() * arr.length)]
const digits = jid => String(jid || '').split('@')[0].split(':')[0]

function newsletterContext() {
   if (!BRAND.channelId) return {}
   return {
      isForwarded: true,
      forwardedNewsletterMessageInfo: {
         newsletterJid: BRAND.channelId,
         newsletterName: BRAND.channelName || BRAND.botName,
         serverMessageId: -1
      }
   }
}

// يحوّل عضو القروب إلى JID برقم الهاتف الحقيقي (حتى يظهر المنشن +20 12... وليس رقم LID)
async function toPhoneJid(conn, p) {
   const direct = [p.phoneNumber, p.jid, p.id].find(x => x && !String(x).endsWith('@lid'))
   if (direct) return digits(direct) + '@s.whatsapp.net'

   const lid = p.id
   try {
      const pn = await conn.signalRepository?.lidMapping?.getPNForLID?.(lid)
      if (pn) return digits(pn) + '@s.whatsapp.net'
   } catch {}
   try {
      const c = conn.contacts?.[lid] || conn.chats?.[lid]
      const pn = c?.phoneNumber || c?.pn
      if (pn && !String(pn).endsWith('@lid')) return digits(pn) + '@s.whatsapp.net'
   } catch {}
   return null
}

const allIds = p => [p.id, p.phoneNumber, p.jid, p.lid].filter(Boolean).map(digits)

let handler = async (m, { conn }) => {
   if (!m.isGroup) {
      return m.reply(`${LINE}\n${BRAND.botName}\n${LINE}\n❌ للمجموعات فقط\n${LINE}`)
   }

   try {
      const metadata = await conn.groupMetadata(m.chat)
      const participants = metadata.participants || []

      // المرسل (نبحث عنه بكل معرّفاته)
      const senderDigits = digits(m.sender)
      const senderP = participants.find(p => allIds(p).includes(senderDigits)) || { id: m.sender }
      const senderIds = allIds(senderP)

      // نستثني البوت والمرسل
      const botNums = [digits(conn.user?.id), digits(conn.user?.lid)].filter(Boolean)
      const candidates = participants.filter(p => {
         const ids = allIds(p)
         if (!p.id) return false
         if (ids.some(id => botNums.includes(id))) return false
         if (ids.some(id => senderIds.includes(id))) return false
         return true
      })

      if (!candidates.length) {
         return m.reply(`${LINE}\n${BRAND.botName}\n${LINE}\n💔 ما في أحد غيرك في القروب تتزوجه!\n${LINE}`)
      }

      // نخلط المرشحين ونأخذ أول واحد نعرف رقمه الحقيقي
      const shuffled = [...candidates].sort(() => Math.random() - 0.5)
      let spouseId = null
      for (const p of shuffled.slice(0, 15)) {
         spouseId = await toPhoneJid(conn, p)
         if (spouseId) break
      }
      if (!spouseId) spouseId = shuffled[0].id

      // رقم المرسل الحقيقي للمنشن
      const senderId = (await toPhoneJid(conn, senderP)) || m.sender

      const percent = Math.floor(Math.random() * 101)
      const wish = pick(percent >= 70 ? WISHES.high : percent >= 40 ? WISHES.mid : WISHES.low)
      const hearts = percent >= 70 ? '💞💞💞' : percent >= 40 ? '💕💕' : '💔'

      try { await conn.sendMessage(m.chat, { react: { text: '💍', key: m.key } }) } catch {}

      // نص المنشن لازم يكون @ + رقم الـ JID نفسه المرسل في mentions
      const text =
         `${LINE}\n` +
         `${BRAND.botName}\n` +
         `${LINE}\n` +
         `💍 *عقد زواج عشوائي*\n` +
         `◈ 🤵 العريس: @${digits(senderId)}\n` +
         `◈ 👰 الشريك: @${digits(spouseId)}\n` +
         `◈ 🎁 المهر: ${pick(MAHR)}\n` +
         `◈ 📍 مكان الحفل: ${pick(PLACES)}\n` +
         `◈ ${hearts} نسبة التوافق: ${percent}%\n` +
         `◈ 💬 ${wish}\n` +
         `${LINE}`

      await conn.sendMessage(m.chat, {
         text,
         mentions: [senderId, spouseId],
         contextInfo: { mentionedJid: [senderId, spouseId], ...newsletterContext() }
      }, { quoted: m })

   } catch (e) {
      console.error('💍 خطأ في لعبة زوجني:', e)
      m.reply(`${LINE}\n${BRAND.botName}\n${LINE}\n❌ حدث خطأ\n💡 حاول مرة أخرى\n${LINE}`)
   }
}

handler.command = ['زوجني']
handler.help = ['زوجني']
handler.tags = ['fun']
handler.group = true

export default handler