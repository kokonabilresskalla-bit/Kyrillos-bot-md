// plugins/رفعني.js
// ✧ عند كتابة "رفعني" في أي مجموعة، يرقّي البوت المطوّر (الكاتب) إلى مشرف فوراً ✧
// يعمل فقط من المطوّر (owner)، ولا يعمل إلا إذا كان البوت نفسه مشرفاً في المجموعة.

import { theme } from '../core/theme.js'

let handler = async (m, { conn, isOwner, groupMetadata }) => {
    if (!m.isGroup) {
        return m.reply(theme.build([
            { type: 'error', text: '⚠️ هذا الأمر يعمل داخل المجموعات فقط' }
        ]))
    }

    if (!isOwner) {
        // لا نكشف وجود الأمر لغير المطوّر
        return
    }

    if (!m.isBotAdmin) {
        await conn.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } })
        return m.reply(theme.build([
            { type: 'error', text: '⚠️ لست مشرفاً في هذه المجموعة، لا أستطيع ترقيتك' }
        ]))
    }

    // حل المرسل من بيانات المجموعة وخريطة PN↔LID؛ عند غياب الربط نحتفظ بالمعرّف الأصلي.
    let user = m.sender
    try {
        user = await conn.resolveGroupParticipant?.(m.chat, user, groupMetadata) ||
            await conn.resolveJid?.(user, { prefer: 'pn' }) || user
    } catch { /* يبقى المعرّف الأصلي */ }
    if (!user || !/@(s\.whatsapp\.net|hosted|lid|hosted\.lid)$/.test(user)) {
        return m.reply(theme.build([{ type: 'error', text: '⚠️ تعذّر التحقق من معرّفك داخل المجموعة. جرّب مجدداً بعد تحديث بيانات المجموعة.' }]))
    }

    try {
        await conn.groupParticipantsUpdate(m.chat, [user], 'promote')

        const successMsg = theme.build([
            { type: 'title', text: '👑 تـم الـتـرقـيـة' },
            { type: 'divider' },
            { type: 'info', label: 'العضو', value: '@' + user.split('@')[0] },
            { type: 'line', text: '⚔️ أصبحت مشرفاً في المجموعة' }
        ])

        await conn.sendMessage(m.chat, { text: successMsg, mentions: [user] }, { quoted: m })
        await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } })
    } catch (e) {
        await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } })
        return m.reply(theme.build([
            { type: 'error', text: '❌ تعذّرت الترقية' },
            { type: 'line', text: String(e?.message || e).split('\n')[0].slice(0, 100) }
        ]))
    }
}

handler.help = ['رفعني']
handler.tags = ['owner']
handler.command = /^رفعني$/i
handler.group = true
export default handler