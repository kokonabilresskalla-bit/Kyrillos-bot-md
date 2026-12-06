// plugins/top10.js
// KYRILLOS-MD - توب 10 أعضاء

const EMOJI = '⛩️';
const BOT_NAME = 'KYRILLOS-MD';

let toM = a => '@' + a.split('@')[0];

function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
}

let handler = async (m, { conn, groupMetadata, text }) => {
    try {
        // ─── جلب المشاركين (نفس طريقة زوجني) ───
        let ps = [];
        let cleanJid = (jid) => {
            if (!jid) return '';
            return jid.replace(/[^0-9]/g, '') + '@s.whatsapp.net';
        };
        
        if (groupMetadata?.participants) {
            ps = groupMetadata.participants.map(v => {
                if (v.phoneNumber && v.phoneNumber.includes('@s.whatsapp.net')) {
                    return v.phoneNumber;
                }
                if (v.id && v.id.includes('@s.whatsapp.net')) {
                    return v.id;
                }
                const num = (v.phoneNumber || v.id || '').replace(/[^0-9]/g, '');
                return num ? num + '@s.whatsapp.net' : '';
            }).filter(Boolean);
        } else if (conn.chats?.[m.chat]?.metadata?.participants) {
            ps = conn.chats[m.chat].metadata.participants.map(v => {
                if (v.phoneNumber && v.phoneNumber.includes('@s.whatsapp.net')) {
                    return v.phoneNumber;
                }
                if (v.id && v.id.includes('@s.whatsapp.net')) {
                    return v.id;
                }
                const num = (v.phoneNumber || v.id || '').replace(/[^0-9]/g, '');
                return num ? num + '@s.whatsapp.net' : '';
            }).filter(Boolean);
        } else {
            try {
                const meta = await conn.groupMetadata(m.chat);
                ps = meta.participants.map(v => {
                    if (v.phoneNumber && v.phoneNumber.includes('@s.whatsapp.net')) {
                        return v.phoneNumber;
                    }
                    if (v.id && v.id.includes('@s.whatsapp.net')) {
                        return v.id;
                    }
                    const num = (v.phoneNumber || v.id || '').replace(/[^0-9]/g, '');
                    return num ? num + '@s.whatsapp.net' : '';
                }).filter(Boolean);
            } catch(e) {
                return m.reply(`${EMOJI} ❌ *فشل في جلب أعضاء المجموعة*`);
            }
        }
        
        if (ps.length < 3) {
            return m.reply(`${EMOJI} ⚠️ *المجموعة صغيرة جداً*\n⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️\n\n📌 يحتاج إلى 3 أعضاء على الأقل`);
        }

        // ─── تحديد الموضوع ──────────────────────────────
        const topics = [
            "أكثر شخص يحب التحدث", "أكثر شخص يضحك", "أكثر شخص نشيط",
            "أكثر شخص يقرأ الرسائل", "أكثر شخص يرد بسرعة", "أكثر شخص يحب التفاعل",
            "أكثر شخص مشاركة", "أكثر شخص مرح", "أكثر شخص جاد", "أكثر شخص عبقري",
            "أكثر شخص يخربش", "أكثر شخص يبعث ستيكرز", "أكثر شخص يحب الميمز",
            "أكثر شخص يتكلم ليلاً", "أكثر شخص صباحي", "أكثر شخص مسائي",
            "أكثر شخص عنده روح", "أكثر شخص طيب", "أكثر شخص كيوت",
            "أكثر شخص يحب الأكل", "أكثر شخص نايم", "أكثر شخص شغال"
        ];
        
        const topic = text || pickRandom(topics);

        // ─── خلط واختيار 10 أعضاء ──────────────────────
        let shuffled = [...ps].sort(() => 0.5 - Math.random());
        let topUsers = shuffled.slice(0, Math.min(10, shuffled.length));

        // ─── إيموجي عشوائي ──────────────────────────────
        const emojis = ['🤓', '😅', '😂', '😳', '😎', '🥵', '😱', '🤑', '🙄', '💩', '🍑', '🤨', '🥴', '🔥', '👇🏻', '😔', '👀', '🌚', '👑', '⭐', '🎯', '💀', '🤡', '😈', '👻'];
        const x = pickRandom(emojis);

        // ─── بناء الرسالة ──────────────────────────────
        let topMessage = `${EMOJI} *📊 توب 10 الأعضاء*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

${x} *الموضوع:* ${topic}
👥 *عدد الأعضاء:* ${ps.length}

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️\n`;

        // ─── إضافة المستخدمين ──────────────────────────
        topUsers.forEach((id, i) => {
            let percentage;
            if (i === 0) {
                percentage = Math.floor(Math.random() * 15) + 85;
            } else if (i === 1) {
                percentage = Math.floor(Math.random() * 15) + 75;
            } else if (i === 2) {
                percentage = Math.floor(Math.random() * 15) + 65;
            } else if (i === 3) {
                percentage = Math.floor(Math.random() * 15) + 55;
            } else if (i === 4) {
                percentage = Math.floor(Math.random() * 15) + 45;
            } else {
                percentage = Math.floor(Math.random() * 40) + 25;
            }
            percentage = Math.min(percentage, 100);

            const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "👤";
            
            // شريط التقدم
            const barLength = Math.floor(percentage / 5);
            const bar = '█'.repeat(barLength) + '░'.repeat(20 - barLength);
            
            topMessage += `\n${medal} *${i + 1}.* ${toM(id)}\n   ${bar} *${percentage}%*`;
        });

        topMessage += `\n\n⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
${EMOJI} ${BOT_NAME}`;

        // ─── إرسال الرسالة ──────────────────────────────
        await conn.sendMessage(m.chat, {
            text: topMessage,
            mentions: topUsers
        });

        // ─── تفاعل ──────────────────────────────────────
        await conn.sendMessage(m.chat, { react: { text: '📊', key: m.key } });

    } catch (err) {
        console.error('[Sukuna-Top10] error:', err);
        await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
        await m.reply(`${EMOJI} ❌ *حدث خطأ!*\n⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️\n\n📝 *الخطأ:* ${err.message || 'غير معروف'}\n\n⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️\n👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`);
    }
};

handler.help = ['توب10 <نص>'];
handler.command = ['توب10', 'top10', 'توب', 'top', 'ترتيب2', 'تصنيف'];
handler.tags = ['ترفيه'];
handler.group = true;

export default handler;