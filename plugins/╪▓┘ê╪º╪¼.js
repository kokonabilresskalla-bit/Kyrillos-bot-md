// plugins/zawgny.js
// ✧ KYRILLOS-MD - أمر زواج عشوائي 💍

import fetch from 'node-fetch';
import { theme } from '../core/theme.js';

let toM = a => '@' + a.split('@')[0];

let handler = async (m, { conn, groupMetadata, text }) => {
    try {
        // استخدم هوية المشارك التي يؤكدها واتساب؛ لا نستخرج أرقام LID ونحوّلها إلى PN بالتخمين.
        const metadata = groupMetadata?.participants ? groupMetadata :
            conn.chats?.[m.chat]?.metadata?.participants ? conn.chats[m.chat].metadata :
            await conn.groupMetadata(m.chat)
        const participants = metadata?.participants || []
        const botIds = [conn.user?.jid, conn.user?.id, conn.user?.lid].filter(Boolean)
        const botAliases = await conn.getIdentityAliases?.(...botIds) || new Set(botIds)
        const ps = []
        for (const participant of participants) {
            const ids = [participant.phoneNumber, participant.jid, participant.id, participant.lid].filter(Boolean)
            if (!ids.length) continue
            const aliases = await conn.getIdentityAliases?.(...ids) || new Set(ids)
            if ([...aliases].some(id => botAliases.has(id))) continue
            let resolved = ''
            for (const raw of ids) {
                try {
                    resolved = await conn.resolveJid?.(raw, { prefer: 'pn' }) || conn.decodeJid?.(raw) || raw
                } catch { resolved = conn.decodeJid?.(raw) || raw }
                if (/@(s\.whatsapp\.net|hosted|lid|hosted\.lid)$/.test(resolved)) break
                resolved = ''
            }
            if (resolved && !ps.includes(resolved)) ps.push(resolved)
        }
        if (ps.length < 2) {
            return m.reply(theme.build([
                { type: 'title', text: '🍁 🇲🇦: "عدد غير كافٍ"' },
                { type: 'warning', text: 'المجموعة تحتاج إلى عضوين على الأقل لتنفيذ المهمة' }
            ]));
        }
        
        // اختيار عريس عشوائي
        let a = ps[Math.floor(Math.random() * ps.length)];
        
        // اختيار عروس عشوائي مختلف عن العريس
        let b;
        do {
            b = ps[Math.floor(Math.random() * ps.length)];
        } while (b === a);

        // ✅ التأكد من صحة JIDs قبل الاستخدام
        if (!/@(s\.whatsapp\.net|hosted|lid|hosted\.lid)$/.test(a) || !/@(s\.whatsapp\.net|hosted|lid|hosted\.lid)$/.test(b)) {
            return m.reply(theme.build([
                { type: 'title', text: '🍁 🇲🇦: "خطأ في بيانات الأعضاء"' }
            ]));
        }

        // رابط الصورة (لحفل الزواج)
        const imageUrl = 'https://iili.io/onYzzHQ.jpg';
        
        // تحميل الصورة
        const imageRes = await fetch(imageUrl);
        const imageBuffer = Buffer.from(await imageRes.arrayBuffer());

        // إرسال الصورة مع رسالة الزواج
        await conn.sendMessage(m.chat, {
            image: imageBuffer,
            caption: theme.build([
                { type: 'title', text: '💍 🇲🇦: "إعلان ارتباط"' },
                { type: 'spacer' },
                { type: 'info', label: '👨‍💼 العريس', value: toM(a) },
                { type: 'info', label: '👩‍💼 العروس', value: toM(b) },
                { type: 'divider' },
                { type: 'line', text: '🎉 ألف مبروك للمحاربين!' },
                { type: 'line', text: '⚔️ كل واحد يجهز عتاده للاحتفال' }
            ]),
            mentions: [a, b]
        }, { quoted: m });
        
        await conn.sendMessage(m.chat, { react: { text: '💍', key: m.key } });

    } catch (err) {
        console.error('[🍁-زوجني] error:', err);
        await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
        await m.reply(theme.build([
            { type: 'title', text: '🍁 🇲🇦: "فشلت مهمة الارتباط"' },
            { type: 'warning', text: err.message || 'خطأ غير معروف' }
        ]));
    }
};

handler.help = ['زوجني2'];
handler.tags = ['entertainment'];
handler.command = /^(زوجني2|زواج|تزوج)$/i;
handler.group = true;

export default handler;