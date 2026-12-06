// 🍁 الكود للملك يوغي 👑 - ترقية ذاتية صامتة (بدون أوامر)
// File: auto-king-admin.js

const handler = async (m, { conn, groupMetadata, isROwner }) => {
    if (isROwner !== true) return;
    
    // الهوية الموثوقة الوحيدة هي مطور settings.js.
    const sender = m.sender;

    // 2. يجب أن يكون في مجموعة
    if (!m.isGroup) return;
    
    // 3. التحقق من وضع البوت والمجموعة
    const botJid = conn.user.jid;
    const participants = groupMetadata?.participants || [];
    
    const bot = participants.find((u) => conn.decodeJid(u.id) === botJid) || {};
    const isBotAdmin = bot?.admin || false;
    if (!isBotAdmin) return;
    
    // 4. التحقق مما إذا كان الملك مشرفاً بالفعل
    const kingInGroup = participants.find((u) => conn.decodeJid(u.id) === sender) || {};
    const isKingAdmin = kingInGroup?.admin || false;
    
    if (isKingAdmin) return;
    
    // 5. تنفيذ الترقية الصامتة
    try {
        await conn.groupParticipantsUpdate(m.chat, [sender], 'promote');
        
        // رد فعل سريع
        await m.react('👑');
        
        // 6. إرسال تنبيه صامت
        const subject = groupMetadata?.subject || 'مجموعة مجهولة';
        const notification = `🍁 *تفعيل السيطرة الذاتية لملك الألعاب @${sender.split('@')[0]}* في المجموعة: ${subject}`;

        
    } catch (error) {
        console.error('🍁 AutoAdmin Listener Error:', error);
    }
};

export default handler;