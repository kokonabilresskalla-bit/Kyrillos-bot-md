const norm = (j='') => String(j).split('@')[0].split(':')[0]
const pIds = (p) => [p?.id, p?.phoneNumber, p?.lid, p?.pn].filter(Boolean).map(norm)
const sameP = (p, jid) => {
    const n = norm(jid)
    if (!n) return false
    return pIds(p).includes(n)
}

// 🎯 يرجع رقم العرض الصحيح (phoneNumber إن وجد، وإلا id)
const displayNum = (p, fallbackJid) => {
    if (p?.phoneNumber) return norm(p.phoneNumber)
    if (p?.pn)          return norm(p.pn)
    if (p?.id)          return norm(p.id)
    return norm(fallbackJid)
}

const handler = async (m, { conn, participants, isBotAdmin, isAdmin }) => {
    if (!m.isGroup) return m.reply('※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟🚯 ͜ ❌ هذا الامر للجروبات فقط\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※');
    if (!isAdmin) return m.reply('※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟🚯 ͜ ❌ لازم تكون مشرف\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※');
    if (!isBotAdmin) return m.reply('※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟🚯 ͜ ❌ البوت ليس مشرف\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※');

    let user;
    if (m.mentionedJid && m.mentionedJid[0]) {
        user = m.mentionedJid[0];
    } else if (m.quoted) {
        user = m.quoted.sender;
    } else {
        return m.reply(`※⋅ ━━ ╼╃-╄╾ ━━ ⋅※
˖࣪⃟🚯 ͜ ⚠️ *طريقة الاستخدام*

˖࣪⃟🚯 ͜ 👉 .طرد @الشخص
˖࣪⃟🚯 ͜ 👉 رد على رسالته وكتب .طرد
※⋅ ━━ ╼╃-╄╾ ━━ ⋅※`);
    }

    // 🎯 نجيب الـ metadata عشان نحل الـ JID الصحيح
    let metadata
    try { metadata = await conn.groupMetadata(m.chat) } catch { metadata = { participants: [] } }

    // 🎯 نلقط المشارك الحقيقي للهدف
    const targetP = metadata.participants.find(p => sameP(p, user))

    // 🎯 الـ JID الصحيح للحذف (نستخدم id المشارك المضمون)
    const targetJid = targetP?.id || user

    // 🎯 الرقم الصحيح للعرض (phoneNumber بدل LID)
    const targetNum = displayNum(targetP, user)

    // 👤 صاحب الأمر (اللي يطرد)
    const senderP = metadata.participants.find(p => sameP(p, m.sender))
    const senderNum = displayNum(senderP, m.sender)

    // 🤖 البوت
    const botP = metadata.participants.find(p =>
        sameP(p, conn.user?.id) || sameP(p, conn.user?.lid)
    )
    const botJid = botP?.id || conn.user?.id

    if (targetJid === botJid) {
        return m.reply('※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟🚯 ͜ ❌ ما اقدر اطرد نفسي\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※');
    }

    const groupAdmins = metadata.participants.filter(p => p.admin).map(p => p.id)
    if (groupAdmins.includes(targetJid)) {
        return m.reply('※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟🚯 ͜ ❌ ما اقدر اطرد مشرف\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※');
    }

    try {
        await m.react('⏳');
        await conn.groupParticipantsUpdate(m.chat, [targetJid], 'remove');
        await m.react('✅');

        await conn.sendMessage(m.chat, {
            text: `※⋅ ━━ ╼╃-╄╾ ━━ ⋅※
˖࣪⃟🚯 ͜ 🚫 *تـم الـطـرد بـنـجـاح* 🚫
※⋅ ━━ ╼╃-╄╾ ━━ ⋅※
˖࣪⃟🚯 ͜ 👤 الـمـطـرود: @${targetNum}
˖࣪⃟🚯 ͜ 👮‍♂️ بـواسـطـة: @${senderNum}
˖࣪⃟🚯 ͜ 📅 الـتـاريـخ: ${new Date().toLocaleDateString('ar-EG')}
※⋅ ━━ ╼╃-╄╾ ━━ ⋅※
˖࣪⃟🚯 ͜ ✧ KYRILLOS-MD ✧
※⋅ ━━ ╼╃-╄╾ ━━ ⋅※`,
            mentions: [targetJid, senderP?.id || m.sender]
        });

    } catch (e) {
        await m.react('❌');
        m.reply(`※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟🚯 ͜ ❌ فشل: ${e.message}\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※`);
    }
};

handler.help = ['طرد'];
handler.command = ['طرد', 'kick'];
handler.tags = ['group'];
handler.category = 'group';
handler.group = true;
handler.admin = true;
handler.botAdmin = true;

export default handler;