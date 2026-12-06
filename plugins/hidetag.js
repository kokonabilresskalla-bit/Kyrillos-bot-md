// plugins/mention.js
// KYRILLOS-MD - منشن جميع الأعضاء

const EMOJI = '⛩️';
const BOT_NAME = 'KYRILLOS-MD';

// نظام منع التكرار
const cooldown = new Map();
const COOLDOWN_MS = 30 * 1000; // 30 ثانية

const handler = async (m, { conn }) => {
    
    // ─── التحقق 1: هل هي مجموعة؟ ──────────────────────
    if (!m.isGroup) {
        return m.reply(`${EMOJI} ❌ *هذا الأمر يعمل فقط في المجموعات*`);
    }

    // ─── التحقق 2: هل المستخدم مشرف؟ ──────────────────
    if (!m.isAdmin) {
        return m.reply(`${EMOJI} ❌ *هذا الأمر للمشرفين فقط*`);
    }

    // ─── التحقق 3: نظام منع التكرار ────────────────────
    const now = Date.now();
    const last = cooldown.get(m.chat) || 0;
    if (now - last < COOLDOWN_MS) {
        const rem = Math.ceil((COOLDOWN_MS - (now - last)) / 1000);
        return m.reply(`${EMOJI} ⏳ *انتظر ${rem} ثانية قبل المنشن مرة أخرى*`);
    }
    cooldown.set(m.chat, now);

    // ─── جلب بيانات المجموعة ──────────────────────────
    let metadata;
    let participants;
    
    try {
        metadata = await conn.groupMetadata(m.chat);
        participants = metadata.participants;
    } catch (e) {
        return m.reply(`${EMOJI} ❌ *فشل في جلب بيانات المجموعة*`);
    }

    if (!participants || participants.length === 0) {
        return m.reply(`${EMOJI} ❌ *لا يوجد أعضاء في المجموعة*`);
    }

    // ─── فصل المشرفين عن الأعضاء ──────────────────────
    const admins = participants.filter(p => p.admin).map(p => p.id);
    const members = participants.filter(p => !p.admin).map(p => p.id);

    // ─── بناء قائمة المنشن ──────────────────────────────
    let mentions = [];
    let text = `${EMOJI} *📣 منشن جميع الأعضاء*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

🗃️ *المجموعة:* ${metadata.subject || 'بدون اسم'}
📯 *التاريخ:* ${new Date().toLocaleDateString('ar-EG')}
⏰ *الوقت:* ${new Date().toLocaleTimeString('ar-EG')}

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️\n`;

    // ─── المشرفين ──────────────────────────────────────
    if (admins.length > 0) {
        text += `\n👑 *المشرفين (${admins.length})*\n`;
        admins.forEach((id, i) => {
            const name = id.split('@')[0];
            mentions.push(id);
            text += `🔰│ ${String(i + 1).padStart(2, ' ')}. @${name}\n`;
        });
    }

    // ─── الأعضاء العاديين ──────────────────────────────
    if (members.length > 0) {
        text += `\n👥 *الأعضاء (${members.length})*\n`;
        members.forEach((id, i) => {
            const name = id.split('@')[0];
            mentions.push(id);
            const num = i + 1;
            text += `│ ${String(num).padStart(2, ' ')}. @${name}\n`;
        });
    }

    // ─── الإجمالي ──────────────────────────────────────
    text += `\n┃ *الإجمالي:* ${participants.length}`;
    text += `\n⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
${EMOJI} ${BOT_NAME}`;

    // ─── إرسال المنشن ──────────────────────────────────
    try {
        await conn.sendMessage(m.chat, {
            text: text,
            mentions: mentions
        });
    } catch (e) {
        // محاولة بديلة
        try {
            await conn.sendMessage(m.chat, {
                text: text,
                contextInfo: {
                    mentionedJid: mentions
                }
            });
        } catch (e2) {
            // آخر محاولة: إرسال بدون منشن
            await conn.sendMessage(m.chat, {
                text: text + '\n\n⚠️ *تعذر إرسال المنشن*'
            });
        }
    }

    // ─── تفاعل ──────────────────────────────────────────
    try {
        await conn.sendMessage(m.chat, { react: { text: '📣', key: m.key } });
    } catch (e) {
        // تجاهل
    }
};

// ────────────────[إعدادات الأمر]────────────────
handler.help = ['منشن3'];
handler.tags = ['مجموعة'];
handler.command = ['منشن3', 'mention3', 'tagall3', 'استدعاء', 'منشن_الكل', 'everyone'];
handler.admin = true;
handler.group = true;

export default handler;

