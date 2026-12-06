// plugins/delete_lakab.js
// ✧ KYRILLOS-MD - حذف لقب عضو في المجموعة 👥

import { theme } from '../core/theme.js';

let handler = async (m, { conn, text, usedPrefix, command }) => {
    try {
        let mentionedJid;

        // تحديد العضو المستهدف
        if (m.mentionedJid && m.mentionedJid.length > 0) {
            mentionedJid = m.mentionedJid[0];
        } else if (m.quoted && m.quoted.sender) {
            mentionedJid = m.quoted.sender;
        } else if (text) {
            const token = String(text).trim().match(/^\+?[\d\s-]{8,20}$/)?.[0]
            if (token) mentionedJid = token.replace(/\D/g, '') + '@s.whatsapp.net'
        }

        if (!mentionedJid) {
            return m.reply(theme.build([
                { type: 'title', text: '🗑️ حـذف لـقـب' },
                { type: 'divider' },
                { type: 'info', label: '📌', value: `${usedPrefix + command} @العضو` },
                { type: 'info', label: '📌', value: 'قم بالرد على رسالة العضو' }
            ]));
        }

        // الحل بالمعرّف الموثوق فقط؛ إن لم يوجد رقم PN نحتفظ بـ LID ولا نخترع رقماً.
        mentionedJid = await conn.resolveJid?.(mentionedJid, { prefer: 'pn' }) || conn.decodeJid?.(mentionedJid) || mentionedJid
        if (!mentionedJid || !/@(s\.whatsapp\.net|hosted|lid|hosted\.lid)$/.test(mentionedJid)) {
            return m.reply(theme.build([{ type: 'error', text: 'تعذّر التحقق من معرّف العضو. أشر إليه أو اكتب رقمه بصيغة دولية.' }]))
        }

        if (!global.db?.data?.users) {
            return m.reply(theme.build([
                { type: 'title', text: '❌ خـطـأ' },
                { type: 'error', text: 'قاعدة البيانات غير جاهزة' }
            ]));
        }

        const users = global.db.data.users;
        const aliases = await conn.getIdentityAliases?.(mentionedJid) || new Set([mentionedJid])
        const userKey = [...aliases].find(id => users[id]) || mentionedJid
        let user = users[userKey]

        if (!user || !user.groups || !user.groups[m.chat] || !user.groups[m.chat].name) {
            return m.reply(theme.build([
                { type: 'title', text: '⚠️ تـنـبـيـه' },
                { type: 'line', text: 'هذا العضو لا يملك لقباً مسجلاً في هذه المجموعة.' }
            ]));
        }

        await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
        
        const oldName = user.groups[m.chat].name;
        delete user.groups[m.chat].name;

        if (global.db.writeData) {
            await global.db.writeData('users', userKey, user).catch(() => {});
        }

        let memberName = userKey.split('@')[0];
        try {
            const nameFromConn = await conn.getName(userKey);
            if (nameFromConn) memberName = nameFromConn;
        } catch(e) {}

        let successMsg = theme.build([
            { type: 'title', text: '🗑️ تـم حـذف الـلـقـب' },
            { type: 'divider' },
            { type: 'info', label: '👤 العضو', value: memberName },
            { type: 'info', label: '🏷️ اللقب المحذوف', value: oldName }
        ]);

        await conn.sendMessage(m.chat, { text: successMsg, mentions: [mentionedJid] }, { quoted: m });
        await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

    } catch (err) {
        console.error('حذف_لقب error:', err);
        await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
        await m.reply(theme.build([
            { type: 'title', text: '❌ خـطـأ' },
            { type: 'error', text: err.message || 'خطأ غير معروف' }
        ]));
    }
};

handler.help = ['حذف_لقب'];
handler.tags = ['unions'];
handler.command = /^(حذف-لقب|حذف_لقب|delete_lakab)$/i;
handler.admin = true;
handler.group = true;
handler.botAdmin = true;

export default handler;