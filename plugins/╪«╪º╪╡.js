// plugins/خاص.js
// 🍁 KYRILLOS-MD — لوحة التحكم في الخاص (للمطور فقط) بأزرار
//
// الأمر: .خاص          ← لوحة بأزرار (تفعيل/تعطيل الخاص، من يستخدمه، حماية الإرسال، السجل)
// أوامر نصية بديلة (إن لم تظهر الأزرار):
//   .خاص تفعيل | تعطيل          ← البوت يستمع في الخاص أو يتجاهله (المطور تعمل أوامره دائماً)
//   .خاص الجميع | مطورين        ← من يُسمح له باستخدام البوت في الخاص
//   .خاص حماية تشغيل | ايقاف     ← منع الإرسال التلقائي في الخاص (الافتراضي: مفعّلة)
//   .خاص سجل | تصفير            ← آخر الرسائل التلقائية المحجوبة
//   .خاص نافذة 15               ← مدة (بالدقائق) السماح بكل الردود بعد أي أمر/زر في الخاص
//   .تفعيل_الخاص / .تعطيل_الخاص   ← اختصار مباشر
//   .خاص حالة                   ← ملخص الحالة
//   .خاص استثناءات               ← بلوجينات يُسمح لـ before/all فيها بالرد في الخاص
//   .خاص استثناء  اسم_الملف.js   /   .خاص الغاء_استثناء اسم_الملف.js
//
// ملاحظة: الخاص يُفعَّل تلقائياً عند كل إقلاع (للبوت الأساسي والفرعيين).
//         الأوامر والأزرار تُجاب دائماً، وبعد أي أمر تُفتح «نافذة تفاعل» تعمل فيها الألعاب والمؤقّتات والردود.
//         الذي يُحجب فقط: الرسائل التلقائية لمن لم يخاطب البوت أصلاً (حماية من الإزعاج والحظر).

import privateGuard from '../core/private_guard.js'

const EMOJI = '🍁'
const BOT = () => global.botName || 'KYRILLOS-MD'
const FRAME = '🍁━━━━━━━━━━━━━━━━━━━━━━━🍁'
const FOOT = '👑 𝑲𝑰𝑵𝑮 𝑶𝑭 𝑭𝑰𝑬𝑳𝑫 👑'

const on = (v) => (v ? '🟢 مفعّل' : '🔴 معطّل')

const SYN = {
    enable: ['تفعيل', 'فعل', 'تشغيل', 'فتح', 'on', 'enable'],
    disable: ['تعطيل', 'عطل', 'ايقاف', 'إيقاف', 'اغلاق', 'قفل', 'off', 'disable'],
    all: ['الجميع', 'الكل', 'عام', 'all'],
    owners: ['مطورين', 'المطورين', 'مطور', 'owners', 'owner'],
    guard: ['حماية', 'الحماية', 'منع', 'guard'],
    log: ['سجل', 'السجل', 'log', 'logs'],
    reset: ['تصفير', 'مسح', 'reset'],
    window: ['نافذة', 'النافذة', 'مدة', 'window'],
    status: ['حالة', 'الحالة', 'status'],
    exList: ['استثناءات', 'الاستثناءات'],
    exAdd: ['استثناء', 'استثني', 'exempt'],
    exDel: ['الغاء_استثناء', 'إلغاء_استثناء', 'الغاء', 'unexempt']
}
const is = (word, key) => SYN[key].includes(String(word || '').toLowerCase())

function ago(t) {
    const s = Math.max(1, Math.round((Date.now() - t) / 1000))
    if (s < 60) return `${s}ث`
    if (s < 3600) return `${Math.round(s / 60)}د`
    if (s < 86400) return `${Math.round(s / 3600)}س`
    return `${Math.round(s / 86400)}ي`
}
const mask = (jid) => {
    const u = String(jid || '').split('@')[0].split(':')[0]
    return u.length > 4 ? `••••${u.slice(-4)}` : u
}

function panelText() {
    const c = privateGuard.getConfig()
    const st = privateGuard.getStats()
    return `${EMOJI} ${BOT()} ${EMOJI}
${FRAME}

📩 *لوحة التحكم في الخاص*

📡 الاستماع في الخاص: ${on(c.enabled)}
👥 المستخدمون في الخاص: ${c.scope === 'owners' ? '👑 المطورون فقط' : '🌍 الجميع'}
🛡️ حماية الرسائل التلقائية: ${on(c.blockAuto)}
⏱️ نافذة التفاعل: *${c.windowMin} دقيقة* (نشطة الآن: ${privateGuard.windowCount()})
🚫 ردود تلقائية حُجبت: *${st.blocked}*
🔓 بلوجينات مستثناة: *${privateGuard.getExempt().length}*

${FRAME}
ℹ️ الأوامر والأزرار تُجاب دائماً وتفتح نافذة تعمل فيها الألعاب والردود. المحجوب فقط ما لم يطلبه أحد.
${c.enabled ? '' : '⚠️ الخاص معطّل: البوت يتجاهل الجميع في الخاص عداك.\n'}${FOOT}`
}

function panelButtons() {
    const c = privateGuard.getConfig()
    return [
        c.enabled ? { text: '🔴 تعطيل الخاص', id: '.خاص تعطيل' } : { text: '🟢 تفعيل الخاص', id: '.خاص تفعيل' },
        c.scope === 'owners' ? { text: '🌍 السماح للجميع', id: '.خاص الجميع' } : { text: '👑 المطورون فقط', id: '.خاص مطورين' },
        c.blockAuto ? { text: '⚠️ إيقاف الحماية', id: '.خاص حماية ايقاف' } : { text: '🛡️ تشغيل الحماية', id: '.خاص حماية تشغيل' },
        { text: '📜 سجل المحجوب', id: '.خاص سجل' },
        { text: '🔄 تحديث', id: '.خاص' }
    ]
}

async function sendPanel(conn, m, prefixText = '') {
    const text = (prefixText ? prefixText + '\n\n' : '') + panelText()
    // sendBtns: أزرار حديثة، وإن لم يدعمها الجهاز قائمة نصية مرقّمة يُرد عليها برقم
    try {
        await conn.sendBtns(m.chat, { text, footer: `${EMOJI} ${BOT()}`, buttons: panelButtons() }, { quoted: m })
    } catch (e) {
        console.error('[خاص] فشل إرسال اللوحة:', e?.message)
        await conn.sendMessage(m.chat, { text }, { quoted: m })
    }
}

let handler = async (m, { conn, args, command }) => {
    // اختصارات: .تفعيل_الخاص / .تعطيل_الخاص
    if (/^(تفعيل_الخاص|فعل_الخاص)$/i.test(command || '')) args = ['تفعيل']
    else if (/^(تعطيل_الخاص|عطل_الخاص)$/i.test(command || '')) args = ['تعطيل']
    const sub = args[0]
    const arg2 = args[1]
    let note = ''

    if (!sub) return sendPanel(conn, m)

    if (is(sub, 'enable')) {
        privateGuard.setConfig({ enabled: true })
        note = '✅ *تم تفعيل الخاص:* البوت يستمع الآن في الخاص (الأساسي والفرعيون).'
    } else if (is(sub, 'disable')) {
        privateGuard.setConfig({ enabled: false })
        note = '⛔ *تم تعطيل الخاص:* البوت يتجاهل الجميع في الخاص، وأوامرك أنت تعمل.'
    } else if (is(sub, 'all')) {
        privateGuard.setConfig({ scope: 'all' })
        note = '🌍 *الخاص مفتوح للجميع.*'
    } else if (is(sub, 'owners')) {
        privateGuard.setConfig({ scope: 'owners' })
        note = '👑 *الخاص للمطورين فقط:* غيرهم يُتجاهلون.'
    } else if (is(sub, 'guard')) {
        if (is(arg2, 'disable')) {
            privateGuard.setConfig({ blockAuto: false })
            note = '⚠️ *أُوقفت الحماية:* البوت يرد تلقائياً في الخاص بلا قيود.'
        } else if (is(arg2, 'enable')) {
            privateGuard.setConfig({ blockAuto: true })
            note = '🛡️ *حماية الإرسال تعمل:* لا إرسال تلقائي في الخاص.'
        } else return conn.reply(m.chat, '📌 الاستخدام: *.خاص حماية تشغيل* أو *.خاص حماية ايقاف*', m)
    } else if (is(sub, 'window')) {
        const n = parseInt(arg2, 10)
        if (!n || n < 1 || n > 1440) return conn.reply(m.chat, '📌 الاستخدام: *.خاص نافذة 15* (من 1 إلى 1440 دقيقة)', m)
        privateGuard.setConfig({ windowMin: n })
        note = `⏱️ *نافذة التفاعل صارت ${n} دقيقة:* بعد أي أمر أو زر تُسمح كل الردود خلالها.`
    } else if (is(sub, 'status')) {
        return sendPanel(conn, m)
    } else if (is(sub, 'log')) {
        const st = privateGuard.getStats()
        if (!st.recent.length) {
            return conn.reply(m.chat, `${EMOJI} *سجل المحجوب*\n\n✅ لم يُحجب شيء (الإجمالي: ${st.blocked}).`, m)
        }
        const lines = st.recent.slice(-8).reverse()
            .map(r => `• قبل ${ago(r.t)} → ${mask(r.jid)}\n   ↳ ${r.reason}`).join('\n')
        return conn.reply(m.chat, `${EMOJI} *آخر الرسائل التلقائية المحجوبة* (الإجمالي: ${st.blocked})\n\n${lines}\n\n💡 لو بلوجين تريده يرد في الخاص: *.خاص استثناء اسم.js*`, m)
    } else if (is(sub, 'reset')) {
        privateGuard.resetStats()
        note = '🧹 صُفّر سجل المحجوب.'
    } else if (is(sub, 'exList')) {
        const list = privateGuard.getExempt()
        return conn.reply(m.chat, `${EMOJI} *البلوجينات المستثناة* (${list.length})\n\n${list.length ? list.map(x => `• ${x}`).join('\n') : 'لا يوجد.'}\n\n➕ *.خاص استثناء اسم.js*\n➖ *.خاص الغاء_استثناء اسم.js*`, m)
    } else if (is(sub, 'exAdd') || is(sub, 'exDel')) {
        const name = args.slice(1).join(' ').trim()
        if (!name) return conn.reply(m.chat, '📌 اكتب اسم ملف البلوجين، مثال: *.خاص استثناء ذكاء.js*', m)
        const file = name.endsWith('.js') ? name : name + '.js'
        if (is(sub, 'exAdd')) {
            if (!global.plugins?.[file]) return conn.reply(m.chat, `❌ لا يوجد بلوجين بهذا الاسم: ${file}`, m)
            privateGuard.addExempt(file)
            note = `🔓 *${file}* صار مستثنى: يُسمح لـ before/all فيه بالرد في الخاص.`
        } else {
            privateGuard.removeExempt(file)
            note = `🔒 *${file}* أُلغي استثناؤه.`
        }
    } else {
        return sendPanel(conn, m)
    }

    return sendPanel(conn, m, note)
}

handler.help = ['خاص']
handler.tags = ['owner']
handler.command = /^(خاص|الخاص|pchat|privatemode|تفعيل_الخاص|فعل_الخاص|تعطيل_الخاص|عطل_الخاص)$/i
handler.allowPrivateAuto = false
handler.rowner = true

export default handler