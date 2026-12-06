// plugins/addai.js
// KYRILLOS-MD - إضافة الذكاء الاصطناعي للمجموعة

// ═══════════════════════════════════════
// 📌 معلومات البوت - سوكونا
// ═══════════════════════════════════════
const EMOJI = '⛩️';
const BOT_NAME = 'KYRILLOS-MD';

let handler = async (m, { conn, text }) => {
  try {
    const groupJid = m.chat;

    // ─── التحقق: هل هي مجموعة؟ ───
    if (!groupJid.endsWith("@g.us")) {
      await conn.sendMessage(m.chat, {
        text: `${EMOJI} ❌ *هذا الأمر للمجموعات فقط*`
      }, { quoted: m });
      return;
    }

    // ─── التحقق: هل البوت مشرف؟ ───
    const groupMetadata = await conn.groupMetadata(groupJid);
    const botJid = conn.user.jid;
    const isBotAdmin = groupMetadata.participants.some(p => p.id === botJid && p.admin);
    
    if (!isBotAdmin) {
      await conn.sendMessage(m.chat, {
        text: `${EMOJI} ❌ *يجب أن يكون البوت مشرفاً لإضافة الأعضاء*`
      }, { quoted: m });
      return;
    }

    // ─── إضافة الذكاء الاصطناعي ───
    const aiJid = "867051314767696@bot";
    
    await conn.groupParticipantsUpdate(
      groupJid,
      [aiJid],
      "add"
    );

    // ─── رد فعل ───
    await conn.sendMessage(m.chat, { react: { text: '🧠', key: m.key } });

    // ─── رسالة النجاح ───
    await conn.sendMessage(m.chat, {
      text: `${EMOJI} *✅ تم الإضافة بنجاح*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

🧠 *تم إضافة الذكاء الاصطناعي إلى المجموعة*

📌 *ملاحظة:* قد يستغرق ظهور العضو الجديد بضع ثوانٍ

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`
    }, { quoted: m });

  } catch (e) {
    console.error('[Sukuna-AddAI] Error:', e);
    
    let errorMsg = `${EMOJI} ❌ *حدث خطأ*

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

📌 *السبب:* ${e.message || 'خطأ غير معروف'}

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`;
    
    await conn.sendMessage(m.chat, {
      text: errorMsg
    }, { quoted: m });
  }
};

handler.command = /^(addai2|اضف_ذكاء|اضافة_ذكاء|aiadd)$/i;
handler.group = true;
handler.admin = true;

export default handler;