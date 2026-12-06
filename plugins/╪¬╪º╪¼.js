// plugins/crown-game.js
// ──🍁── كوكو 🍁 كيرلس 💚 - لعبة التاج (منشن عشوائي)
// ✅ نفس هيكل بقية إضافات البوت (handler.command / help / tags) بدون sendButton

const BRAND = {
   botName: 'KYRILLOS-MD',
   // اختياري: لو تبي الرسالة تظهر كأنها محوّلة من قناة، عبّي القيمتين (أو اتركهم فاضيين)
   channelId: '',   // مثال: '120363xxxxxxxxxx@newsletter'
   channelName: 'KYRILLOS-MD'  // مثال: global.botNameShort || 'KYRILLOS-MD'
}

const LINE = '──🍁── ═══════════ ──🍁──'

const CHALLENGES = [
   'هذا الشخص ذكي 🧠',
   'هذا الشخص عمك 👑',
   'هذا الشخص يحبك ❤️',
   'هذا الشخص فخم 💎',
   'هذا الشخص يشوفك بطل 🦸‍♂️',
   'هذا الشخص يثق فيك 🤝',
   'هذا الشخص بيفداك 😉',
   'هذا الشخص ناجح بطبعه 🏆',
   'هذا الشخص رئيس نفسه 👑',
   'هذا الشخص عبقري كمبيوتر 💻',
   'هذا الشخص محترم 🎩',
   'هذا الشخص كريم 🌟',
   'هذا الشخص طيب القلب 💚',
   'هذا الشخص حكيم 🦉',
   'هذا الشخص مخلص 💯',
   'هذا الشخص حمار 🐴',
   'هذا الشخص يحب كانيكي اكثر منك 👹',
   'هذا الشخص اوتاكو ورع 👶',
   'هذا الشخص خايس 🤢',
   'هذا الشخص نوب 🎮',
   'هذا الشخص غبي 🤡',
   'هذا الشخص خروف 🐏',
   'هذا الشخص اغبي منك 🧟‍♂️',
   'هذا الشخص يشوفك ورع 🍼',
   'هذا الشخص ما عنده سالفة 🗣️',
   'هذا الشخص نايم على الكيبورد 😴⌨️',
   'هذا الشخص ياكل نودلز 🍜',
   'هذا الشخص عنده 3 كلاب 🐕🐕🐕',
   'هذا الشخص خايف من العناكب 🕷️',
   'هذا الشخص ينسى كل شيء 🤯',
   'هذا الشخص متحمس زيادة 🔥',
   'هذا الشخص يشرب قهوة زيادة ☕',
   'هذا الشخص يضيع بالمحاضرات 📚',
   'هذا الشخص جوعان طول الوقت 🍔',
   'هذا الشخص ما يعرف يطبخ 🍳',
   'هذا الشخص يخاف من الظلام 🌑',
   'هذا الشخص يلعب ماينكرافت 🎮',
   'هذا الشخص يتابع مسلسلات تركية 📺',
   'هذا الشخص يحب الحلويات 🍰',
   'هذا الشخص يكره الاثنين ☹️',
   'هذا الشخص غدار 🐍',
   'هذا الشخص بيكرهك 💔',
   'هذا الشخص يكرهك 👺',
   'هذا الشخص يراقبك 👀',
   'هذا الشخص زهقان منك 😴',
   'هذا الشخص ناوي يسرق عملاتك 💸',
   'هذا الشخص يخطط لتدمير الساحة 💣',
   'هذا الشخص فاشل بامتياز 🏳️',
   'هذا الشخص ضايع في الحياة 🌀',
   'هذا الشخص بيكراش عليك 😍',
   'هذا الشخص سحبه 🏃‍♂️',
   'هذا الشخص هيهرب منكم 💨',
   'هذا الشخص نرد 🤓',
   'هذا الشخص هش بقا صدعتني 😤',
   'هذا الشخص ما يحب يشارك 🤐',
   'هذا الشخص يكره الرياضة 🏃‍♂️❌',
   'هذا الشخص بيحب الفلوس 💰',
   'هذا الشخص بخيل 🪙',
   'هذا الشخص منافق 🎭',
   'هذا الشخص كذاب 🤥',
   'هذا الشخص بيحب النميمة 🗣️',
   'هذا الشخص بيلعب على الناس 🎲',
   'هذا الشخص دمه تقيل 🐢',
   'هذا الشخص ثقيل طينه 🧱',
   'هذا الشخص ما يعرف يرد 🚫',
   'هذا الشخص فان ناروتو 🍁',
   'هذا الشخص اوتاكو 🎎',
   'هذا الشخص يشوف ون بيس عمك 👒',
   'هذا الشخص يشوف اتاك عمك ⚔️',
   'هذا الشخص يشوف ديث نوت 📓',
   'هذا الشخص يشوف جوجوتسو كايسن 👁️',
   'هذا الشخص يشوف ديمون سلاير 🗡️',
   'هذا الشخص يشوف هانتر x هانتر 🎣',
   'هذا الشخص فان دراغون بول 🐉',
   'هذا الشخص فان بليتش ⚔️',
   'هذا الشخص هو المساعد الأول لكوكو ⚔️',
   'هذا الشخص يريد يصير مثل كوكو 👑',
   'هذا الشخص يبي يرقص معك في المهرجان 💃',
   'هذا الشخص لاعب فورت نايت 🎮',
   'هذا الشخص يسمع أغاني راب 🎤',
   'هذا الشخص يحب الشتاء ❄️',
   'هذا الشخص يكره الصيف ☀️',
   'هذا الشخص يحب النوم 😴',
   'هذا الشخص يحب السفر ✈️',
   'هذا الشخص صوته صاخب ومزعج 📢',
   'هذا الشخص يحب الفول السوداني 🥜',
   'هذا الشخص ملك المهرجان 👑',
   'هذا الشخص أسطورة 🐉',
   'هذا الشخص بيحب يتفلسف 🤔',
   'هذا الشخص بيفكر بزيادة 🧠',
   'هذا الشخص عنده خطة سرية 🗺️',
   'هذا الشخص بيحب الألغاز 🧩',
   'هذا الشخص بيتكلم كتير 🗣️',
   'هذا الشخص بيحب المظاهر 💎',
   'هذا الشخص بيحب يكون الأفضل 🥇',
   'هذا الشخص بيلعب دور الضحية 🎭',
   'هذا الشخص بيقول "أنا مش زعلان" وهو زعلان 😤',
   'هذا الشخص بيقول "أنا مش جعان" وهو بياكل 🍔',
   'هذا الشخص بيقول "أنا مش نعسان" وهو نايم 😴',
   'هذا الشخص بيقول "أنا مش خايف" وهو مرعوب 😱',
   'هذا الشخص بيقول "أنا مش غبي" وهو غبي 🤡',
   'هذا الشخص بيقول "أنا مش بخيل" وهو بخيل 🪙',
   'هذا الشخص بيقول "أنا مش كذاب" وهو كذاب 🤥',
   'هذا الشخص بيقول "أنا مش منافق" وهو منافق 🎭',
   'هذا الشخص بيقول "أنا مش ضعيف" وهو ضعيف 🐜',
   'هذا الشخص بيحب ياكل بسرعة 🍕',
   'هذا الشخص بيحب يشرب شاي 🍵',
   'هذا الشخص بيحب القطط 🐱',
   'هذا الشخص بيحب الكلاب 🐶',
   'هذا الشخص بيحب العصافير 🐦',
   'هذا الشخص بيحب السمك 🐟',
   'هذا الشخص بيحب الرياضة ⚽',
   'هذا الشخص بيحب السباحة 🏊',
   'هذا الشخص بيحب الجري 🏃',
   'هذا الشخص بيحب القراءة 📚',
   'هذا الشخص بيحب الكتابة ✍️',
   'هذا الشخص بيحب الرسم 🎨',
   'هذا الشخص بيحب الغناء 🎤',
   'هذا الشخص بيحب الرقص 💃',
   'هذا الشخص بيحب التمثيل 🎭'
]

const pick = arr => arr[Math.floor(Math.random() * arr.length)]
const digits = jid => String(jid || '').split('@')[0].split(':')[0]

function newsletterContext() {
   if (!BRAND.channelId) return {}
   return {
      isForwarded: false,
      forwardedNewsletterMessageInfo: {
         newsletterJid: BRAND.channelId,
         newsletterName: BRAND.channelName || BRAND.botName,
         serverMessageId: -1
      }
   }
}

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
      let randomId = null
      for (const p of shuffled.slice(0, 15)) {
         randomId = await toPhoneJid(conn, p)
         if (randomId) break
      }
      // احتياطي: لو ما قدرنا نحوّل أي واحد نستخدم المعرّف الأصلي
      if (!randomId) randomId = shuffled[0].id

      const challenge = pick(CHALLENGES)

      try { await conn.sendMessage(m.chat, { react: { text: '👑', key: m.key } }) } catch {}

      // مهم: نص المنشن لازم يكون @ + رقم/معرّف الـ JID نفسه حتى يظهر كمنشن حقيقي
      const text =
         `${LINE}\n` +
         `${BRAND.botName}\n` +
         `${LINE}\n` +
         `👑 *تاج عشوائي*\n` +
         `◈ @${digits(randomId)}\n` +
         `◈ 🔥 ${challenge}\n` +
         `${LINE}`

      await conn.sendMessage(m.chat, {
         text,
         mentions: [randomId],
         contextInfo: { mentionedJid: [randomId], ...newsletterContext() }
      }, { quoted: m })

   } catch (e) {
      console.error('👑 خطأ في لعبة التاج:', e)
      m.reply(`${LINE}\n${BRAND.botName}\n${LINE}\n❌ حدث خطأ\n💡 حاول مرة أخرى\n${LINE}`)
   }
}

handler.command = ['تاج', 'تاغ', 'من', 'challenge']
handler.help = ['تاج']
handler.tags = ['fun']
handler.group = true

export default handler