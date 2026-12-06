/* ═══════════════════════════════════════════════════════════
   🤖 ميتا — محاولة إضافة Meta AI للمجموعة + استدعاؤها بالإشارة
   📁 plugins/ميتا.js
   الأوامر:
   ◈ .ضف_ميتا      يحاول الإضافة ويعرض رد واتساب الحقيقي
   ◈ .ميتا سؤالك   يستدعي Meta AI في المجموعة بالإشارة إليها
   ═══════════════════════════════════════════════════════════ */

const META_NUM = '13135550002';
const META_JID = `${META_NUM}@s.whatsapp.net`;

let handler = async (m, { conn, text, command, isAdmin, isOwner }) => {
    if (!m.isGroup) return m.reply('🚫 هذا الأمر يعمل في المجموعات فقط.');

    const cmd = String(command || '').toLowerCase();

    /* ───── .ميتا سؤالك : استدعاء Meta AI بالإشارة ───── */
    if (cmd === 'ميتا') {
        const q = (text || '').trim();
        if (!q) return m.reply('✍️ اكتب سؤالك بعد الأمر.\nمثال: .ميتا2 ما هي عاصمة المغرب؟');

        return conn.sendMessage(
            m.chat,
            { text: `@${META_NUM} ${q}`, mentions: [META_JID] },
            { quoted: m }
        );
    }

    /* ───── .ضف_ميتا : محاولة الإضافة (للمشرفين) ───── */
    if (!isAdmin && !isOwner) {
        return global.dfail ? global.dfail('admin', m, conn) : m.reply('🚫 للمشرفين فقط.');
    }

    let status = '';
    let err = '';
    try {
        const r = await conn.groupParticipantsUpdate(m.chat, [META_JID], 'add');
        status = String(r?.[0]?.status ?? '');
    } catch (e) {
        err = String(e?.message || e).slice(0, 80);
    }

    if (status === '200') {
        return m.reply('✅ تمت إضافة Meta AI للمجموعة.\nاستدعها بـ: .ميتا2 سؤالك');
    }

    return m.reply(
`⚠️ لم يقبل واتساب إضافة Meta AI كعضو.
◈ رد واتساب: ${status || err || 'غير معروف'}

هذا متوقع: Meta AI ليست عضواً عادياً يُضاف، بل تُستدعى بالإشارة إليها داخل المجموعة.
◈ جرّب: .ميتا2 سؤالك`
    );
};

handler.help = ['ضف_ميتا', 'ميتا2'];
handler.tags = ['group'];
handler.command = ['ضف_ميتا', 'ميتا2'];
handler.group = true;

export default handler;