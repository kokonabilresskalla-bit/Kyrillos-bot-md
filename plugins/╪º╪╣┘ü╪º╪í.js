// plugins/اعفاء.js
// 🍁 KYRILLOS-MD — إعفاء الألعاب (الرسائل الغنية) من نظام زر القناة وإخفاء التوجيه
//
//   .اعفاء_الالعاب            ← الحالة + هل النواة تدعم الإعفاء
//   .اعفاء_الالعاب تشغيل      ← الألعاب تُرسل كما هي تماماً (بلا تعديل ولا عقد ولا حذف توجيه)  ← الموصى به
//   .اعفاء_الالعاب biz        ← الألعاب مع عقدة biz فقط (لو لم تظهر بالوضع الأول)
//   .اعفاء_الالعاب قديم       ← الألعاب مع عقدة biz وحذف علامات التوجيه العامة (للتجربة فقط)
//   .اعفاء_الالعاب بطاقة تشغيل | ايقاف  ← بطاقة «قناة البوت» التي تلحق اللعبة بعد إرسالها
//   .اعفاء_الالعاب اختبار     ← يرسل رسالة غنية صغيرة لتجرّب أن واتساب يعرضها
//
// يعمل فوراً بلا إعادة تشغيل، ويُحفظ ويُطبَّق تلقائياً عند كل إقلاع.

import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

const EMOJI = '🍁'
const MODES = { raw: 'raw', biz: 'biz', legacy: 'legacy' }
const NAMES = { raw: '✅ كما هي (الأفضل)', biz: '🟡 مع عقدة biz', legacy: '🟠 قديم (biz + حذف توجيه)' }

const store = () => {
    try {
        const s = (global.db.data.settings ||= {})
        return (s.richExempt ||= { mode: 'raw', followUp: false })
    } catch { return { mode: 'raw', followUp: false } }
}

function apply() {
    const st = store()
    global.channelButton = global.channelButton || {}
    global.channelButton.richMode = MODES[st.mode] || 'raw'
    global.channelButton.richFollowUp = !!st.followUp
}
try { apply() } catch { /* قاعدة البيانات لم تُحمَّل بعد */ }
setTimeout(() => { try { apply() } catch {} }, 8000)   // إعادة تطبيق بعد تحميل قاعدة البيانات

function coreSupports() {
    try {
        const f = path.join(process.cwd(), 'core', 'kyrillos_core.js')
        const src = fs.readFileSync(f, 'utf8')
        const o = path.join(process.cwd(), 'core', 'outbound.js')
        return src.includes('outbound.js') && fs.existsSync(o) && fs.readFileSync(o, 'utf8').includes('richMode')
    } catch { return false }
}

let handler = async (m, { conn, args }) => {
    const sub = (args[0] || '').toLowerCase()
    const st = store()
    const ok = coreSupports()

    if (!ok) {
        return m.reply(`${EMOJI} *الإعفاء*\n\n❌ نواتك الحالية ليست من نسخة «خط الإرسال» (لا يوجد core/outbound.js أو لا يدعم richMode).\nأرسل ملف *core/kyrillos_core.js* للمطوّر ليُضاف فيه الإعفاء، أو استعمل نواة النسخة الأخيرة.`)
    }

    if (/^(تشغيل|on|raw|كما)$/i.test(sub)) { st.mode = 'raw'; apply() }
    else if (/^biz$/i.test(sub)) { st.mode = 'biz'; apply() }
    else if (/^(قديم|legacy)$/i.test(sub)) { st.mode = 'legacy'; apply() }
    else if (/^(بطاقة|card)$/i.test(sub)) {
        st.followUp = /^(تشغيل|on)$/i.test(args[1] || '')
        apply()
    } else if (/^(اختبار|test)$/i.test(sub)) {
        const data = Buffer.from(JSON.stringify({
            response_id: crypto.randomUUID(),
            sections: [{ view_model: { primitive: { text: '✅ الرسالة الغنية تعمل على جهازك', __typename: 'GenAIMarkdownTextUXPrimitive' }, __typename: 'GenAISingleLayoutViewModel' } }]
        })).toString('base64')
        try {
            await conn.relayMessage(m.chat, {
                botForwardedMessage: { message: { richResponseMessage: {
                    messageType: 1,
                    submessages: [{ messageType: 2, messageText: '🧪 اختبار الرسالة الغنية' }],
                    unifiedResponse: { data },
                    contextInfo: { forwardingScore: 1, isForwarded: true, forwardedAiBotMessageInfo: { botJid: '867051314767696@bot' }, forwardOrigin: 4 }
                } } }
            }, {})
            return m.reply('🧪 أُرسل الاختبار. إن ظهرت «حدّث التطبيق» فالمشكلة في إصدار واتساب على الجهاز وليست في البوت.')
        } catch (e) { return m.reply('❌ فشل الإرسال: ' + (e?.message || e)) }
    }

    return m.reply(`${EMOJI} *إعفاء الألعاب من زر القناة*\n\n` +
        `📦 النواة: ✅ تدعم الإعفاء\n` +
        `⚙️ الوضع الحالي: ${NAMES[st.mode] || NAMES.raw}\n` +
        `📢 بطاقة القناة بعد اللعبة: ${st.followUp ? '🟢 مفعّلة' : '🔴 معطّلة'}\n\n` +
        `*.اعفاء_الالعاب تشغيل* — الألعاب كما هي (الموصى به)\n` +
        `*.اعفاء_الالعاب biz* — مع عقدة biz\n` +
        `*.اعفاء_الالعاب قديم* — biz + حذف توجيه\n` +
        `*.اعفاء_الالعاب بطاقة تشغيل/ايقاف*\n` +
        `*.اعفاء_الالعاب اختبار* — رسالة غنية تجريبية`)
}

handler.help = ['اعفاء_الالعاب']
handler.tags = ['owner']
handler.command = /^(اعفاء_الالعاب|إعفاء_الالعاب|استثناء_الالعاب|اعفاء_العاب|richmode)$/i
handler.rowner = true
export default handler
