// plugins/lakabe.js
// ✧ KYRILLOS-MD - عرض لقب عضو 👥

let handler = async (m, { conn, text }) => {
    try {
        let rawTarget = m.mentionedJid?.[0] || m.quoted?.sender || ''

        // الرقم المكتوب يدوياً يُعامل كرقم هاتف فقط؛ لا نحول أرقام LID إلى PN بالتخمين.
        if (!rawTarget && text) {
            const match = String(text).trim().match(/^\+?[\d\s-]{8,20}$/)
            if (match) rawTarget = match[0].replace(/\D/g, '')
        }

        if (!rawTarget) {
            return m.reply('> 🍁 *🇲🇦: "وحدة عرض اللقب"*\n> \n> 👥 *الاستخدام:* .لقبه @العضو\n> 📌 أو رد على رسالة العضو\n> 📱 أو اكتب رقمه الدولي')
        }

        const mentionedJid = await conn.resolveJid?.(rawTarget, { prefer: 'pn' }) ||
            conn.normalizeJid?.(rawTarget) || conn.decodeJid?.(rawTarget) || rawTarget
        if (!/@(s\.whatsapp\.net|hosted|lid|hosted\.lid)$/.test(mentionedJid)) {
            return m.reply('> 🍁 *🇲🇦: "تعذّر تحديد العضو"*\n> \n> ⚠️ أشر إلى العضو أو اكتب رقمه الدولي الصحيح.')
        }

        if (!global.db?.data?.users) {
            return m.reply('> 🍁 *🇲🇦: "خطأ"*\n> \n> 🔮 قاعدة البيانات غير جاهزة')
        }

        const users = global.db.data.users
        const aliases = await conn.getIdentityAliases?.(mentionedJid) || new Set([mentionedJid])
        const userKey = [...aliases].find(id => users[id]) || mentionedJid
        const user = users[userKey]
        const groupId = m.chat

        if (!user?.groups?.[groupId]?.name) {
            let memberName = mentionedJid.split('@')[0]
            try {
                const nameFromConn = await conn.getName(mentionedJid)
                if (nameFromConn) memberName = nameFromConn
            } catch {}
            return m.reply(`> 🍁 *🇲🇦: "لا يوجد لقب"*\n> \n> 👤 ${memberName} لا يملك لقباً مسجلاً في هذه المجموعة`)
        }

        const nickname = user.groups[groupId].name
        let memberName = mentionedJid.split('@')[0]
        try {
            const nameFromConn = await conn.getName(mentionedJid)
            if (nameFromConn) memberName = nameFromConn
        } catch {}

        const msg = `> 🍁 *🇲🇦: "لقب العضو"*\n> \n> 👤 *العضو:* ${memberName}\n> 🏷️ *اللقب:* ${nickname}`
        await conn.sendMessage(m.chat, { text: msg, mentions: [mentionedJid] }, { quoted: m })
    } catch (err) {
        console.error('[🍁-Lakabe]', err)
        await m.reply(`> 🍁 *🇲🇦: "خطأ"*\n> \n> 🔮 ${err.message || err}`)
    }
}

handler.help = ['لقبه'];
handler.tags = ['unions'];
handler.command = /^(لقبه|nickname|lakabe)$/i;
handler.group = true;

export default handler;