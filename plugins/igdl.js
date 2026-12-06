// plugins/igdl.js
// 🍁 KYRILLOS-MD - Instagram Downloader (igdl) 📸
// محوَّل حرفياً من نفس الكود اللي بعتّه — غيّرت فقط ما يلزم ليطابق صيغة بوتي:
//   sock → conn | m.text → text | pluginConfig → handler.xxx | export {config,handler} → export default handler
// والاستيراد يشاور الآن على ملف حقيقي موجود فعلاً: src/scraper/ig.js (كان غير موجود بالكود الأصلي).
//
// ⚠️ الأمر هنا اسمه "igdl" فقط (مو "ig" ولا "instagram") لأن الاسمين مستخدَمين مسبقاً بـ plugins/انستا.js.

import instagramDownloader from '../src/scraper/ig.js';

const IG_REGEX = /instagram\.com\/(p|reel|reels|stories|tv)\//i;

let handler = async (m, { conn, text, usedPrefix, command }) => {
    const react = async (emoji) => {
        try { await conn.sendMessage(m.chat, { react: { text: emoji, key: m.key } }); } catch {}
    };

    const url = (text || '').trim();

    if (!url) {
        return m.reply(
            `📸 *ɪɴsᴛᴀɢʀᴀᴍ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ*\n\n` +
            `> \`${usedPrefix}${command} <url>\`\n\n` +
            `*مثال:*\n` +
            `> \`${usedPrefix}${command} https://www.instagram.com/reel/xxx\`\n` +
            `> \`${usedPrefix}${command} https://www.instagram.com/p/xxx\``
        );
    }

    if (!IG_REGEX.test(url)) {
        return m.reply(`❌ الرابط غير صحيح. استخدم رابط إنستجرام (ريل/بوست/ستوري).`);
    }

    await react('🕕');

    try {
        const result = await instagramDownloader(url);

        if (!result?.media?.length) {
            await react('❌');
            return m.reply(`❌ معرفتش أجيب الميديا. جرب رابط تاني.`);
        }

        const isStory = url.includes('/stories/');
        let caption = `📸 *Instagram ${isStory ? 'Story' : 'Downloader'}*\n\n`;
        if (result.username && result.username !== '-') {
            caption += `👤 *Author*: @${result.username}\n`;
        }
        if (result.caption) {
            caption += `📝 *Caption*:\n${result.caption}\n`;
        }
        caption = caption.trim();

        for (const item of result.media) {
            if (item.type === 'video' || item.type === 'mp4') {
                await conn.sendMessage(m.chat, { video: { url: item.url }, caption }, { quoted: m });
            } else {
                await conn.sendMessage(m.chat, { image: { url: item.url }, caption }, { quoted: m });
            }
            caption = '';
        }

        await react('✅');
    } catch (err) {
        await react('❌');
        return m.reply(`❌ *فشل التحميل*\n\n> ${err.message}`);
    }
};

handler.help = ['igdl <url>'];
handler.tags = ['downloader'];
handler.command = ['igdl'];

export default handler;
