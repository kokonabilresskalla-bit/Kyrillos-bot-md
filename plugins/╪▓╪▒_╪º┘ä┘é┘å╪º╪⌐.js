// plugins/زر_القناة.js
// 🍁 KYRILLOS-MD — تبديل وضع زر القناة (توافق إصدارات واتساب) — للمطور فقط
//
// .زر_القناة                  ← لوحة بأزرار
// .زر_القناة تلقائي           ← زر حديث، وإن لم يقبله جهاز محادثة ما تتحول لبطاقة الرابط تلقائياً (الافتراضي)
// .زر_القناة حديث             ← زر تفاعلي دائماً (واتساب محدّث)
// .زر_القناة قديم             ← بطاقة رابط تعمل على كل الإصدارات (القديمة والجديدة) + قوائم نصية بدل الأزرار
// .زر_القناة ايقاف            ← إلغاء زر القناة نهائياً
//
// الإعداد يُحفظ في قاعدة البيانات ويسري فوراً بلا إعادة تشغيل، ويشمل البوت الأساسي والفرعيين.

const EMOJI = '🍁'
const BOT = () => global.botName || 'KYRILLOS-MD'

const MODES = {
    auto: { words: ['تلقائي', 'اوتو', 'auto'], label: '🔄 تلقائي', desc: 'زر حديث + تحويل تلقائي للقديم عند الفشل' },
    modern: { words: ['حديث', 'جديد', 'modern'], label: '✨ حديث', desc: 'زر تفاعلي دائماً' },
    legacy: { words: ['قديم', 'قديمة', 'legacy'], label: '📜 قديم', desc: 'بطاقة رابط + قوائم نصية (كل الإصدارات)' },
    off: { words: ['ايقاف', 'إيقاف', 'تعطيل', 'off'], label: '⛔ إيقاف', desc: 'بلا زر قناة' }
}
const find = (w) => Object.keys(MODES).find(k => MODES[k].words.includes(String(w || '').toLowerCase()))

const panelText = () => {
    const cur = global.channelCompat?.get?.() || 'auto'
    const deg = global.channelCompat?.degraded?.() || 0
    return `${EMOJI} ${BOT()} ${EMOJI}\n🍁━━━━━━━━━━━━━━━━━━━━━━━🍁\n\n📢 *وضع زر القناة*\n\nالحالي: *${MODES[cur]?.label || cur}*\n↳ ${MODES[cur]?.desc || ''}\n${cur === 'auto' ? `📱 محادثات تحوّلت للقديم تلقائياً: *${deg}*\n` : ''}\n💡 لو ظهرت عند أحد رسالة «حدّث واتساب» أو لم يظهر الزر: اختر *قديم*.`
}

const buttons = () => Object.entries(MODES).map(([k, v]) => ({ text: v.label, id: `.زر_القناة ${v.words[0]}` }))

let handler = async (m, { conn, args }) => {
    const cc = global.channelCompat
    if (!cc) return conn.reply(m.chat, '⚠️ نظام زر القناة غير محمّل في الـ core.', m)
    let note = ''
    if (args[0]) {
        const mode = find(args[0])
        if (!mode) return conn.reply(m.chat, '📌 الاستخدام: *.زر_القناة تلقائي | حديث | قديم | ايقاف*', m)
        if (!cc.set(mode)) return conn.reply(m.chat, '⚠️ تعذّر الحفظ (قاعدة البيانات لم تُحمَّل بعد).', m)
        note = `✅ تم: *${MODES[mode].label}* — ${MODES[mode].desc}\n\n`
    }
    await conn.sendBtns(m.chat, { text: note + panelText(), footer: `${EMOJI} ${BOT()}`, buttons: buttons() }, { quoted: m })
}

handler.help = ['زر_القناة']
handler.tags = ['owner']
handler.command = /^(زر_القناة|زرالقناة|chbtn|channelbutton)$/i
handler.rowner = true

export default handler
