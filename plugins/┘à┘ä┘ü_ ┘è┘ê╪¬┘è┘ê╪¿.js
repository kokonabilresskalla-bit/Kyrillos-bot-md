/* ═══════════════════════════════════════════════════════════
   🍁 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — يوتيوب (بحث + تحميل)
   📁 /home/container/plugins/يوتيوب.js
   ✅ هوية شيطانية | مناسب للهاتف | بدون مسافات
   ═══════════════════════════════════════════════════════════ */

import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';

/* ═══════════════════════════════════════════
   🍁 الهوية
   ═══════════════════════════════════════════ */
const EMOJI = '🍁';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';
const CHANNEL_LINK = (global.channel || '');
const MAIN_IMAGE = 'https://iili.io/onYTzZP.jpg';

/* ═══════════════════════════════════════════
   🎵 تحميل الصوت
   ═══════════════════════════════════════════ */
let audioHandler = async (m, { conn, args }) => {
    const url = args[0]?.trim();
    if (!url) {
        return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ يرجى إرسال رابط الفيديو
◈ مثال: .يوت_اغنيه2 https://youtube.com/...
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`)
    }
    
    await m.react('⏳');
    await m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
⛧ ⏳ جاري تحميل الصوت...
🍁 ═══════════ 🍁`)
    
    try {
        const apis = [
            `https://xenoytdl-2.vercel.app/api/youtube?url=${encodeURIComponent(url)}`,
            `https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(url)}`,
            `https://api.doude.pw/api/ytmp3?url=${encodeURIComponent(url)}`
        ];

        let audioUrl = null;
        let title = 'صوت';

        for (const api of apis) {
            try {
                const res = await fetch(api, { signal: AbortSignal.timeout(20000) });
                const data = await res.json();
                
                let audio = data?.data?.dl || data?.data?.download || data?.download || data?.url || data?.result?.audio || data?.audio || data?.link;
                let videoTitle = data?.title || data?.data?.title || data?.result?.title || 'صوت';
                
                if (audio && typeof audio === "string" && audio.startsWith("http")) {
                    audioUrl = audio;
                    title = videoTitle;
                    break;
                }
            } catch (e) {
                console.log(`[KYRILLOS/YT] API failed: ${api}`);
            }
        }

        if (!audioUrl) {
            throw new Error('لا يوجد رابط تحميل');
        }

        const audioRes = await fetch(audioUrl, { signal: AbortSignal.timeout(30000) });
        const audioBuffer = await audioRes.arrayBuffer();

        await conn.sendMessage(m.chat, {
            audio: Buffer.from(audioBuffer),
            mimetype: 'audio/mpeg',
            ptt: false,
            fileName: `${title || 'صوت'}.mp3`
        }, { quoted: m });

        await m.react('✅');

    } catch (err) {
        console.error(`[KYRILLOS/YT] Audio error:`, err);
        await m.react('❌');
        await m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ فشل تحميل الصوت
◈ ${err.message || ''}
🍁 ═══════════ 🍁`)
    }
};

/* ═══════════════════════════════════════════
   🎬 تحميل الفيديو
   ═══════════════════════════════════════════ */
let videoHandler = async (m, { conn, args }) => {
    const url = args[0]?.trim();
    if (!url) {
        return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ يرجى إرسال رابط الفيديو
◈ مثال: .يوتيوب2 https://youtube.com/...
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`)
    }
    
    await m.react('⏳');
    await m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
⛧ ⏳ جاري تحميل الفيديو...
🍁 ═══════════ 🍁`)
    
    try {
        const apis = [
            `https://xenoytdl-2.vercel.app/api/youtube?url=${encodeURIComponent(url)}`,
            `https://api.siputzx.my.id/api/d/ytmp4?url=${encodeURIComponent(url)}`,
            `https://api.doude.pw/api/ytmp4?url=${encodeURIComponent(url)}`
        ];

        let videoUrl = null;
        let title = 'فيديو';

        for (const api of apis) {
            try {
                const res = await fetch(api, { signal: AbortSignal.timeout(20000) });
                const data = await res.json();
                
                let video = data?.data?.video || data?.video || data?.result?.video || data?.result?.url_video || data?.result?.download_url || data?.download || data?.url || data?.link;
                let videoTitle = data?.title || data?.data?.title || data?.result?.title || 'فيديو';
                
                if (!video && data?.data?.links) {
                    const links = data.data.links;
                    const quality720 = links.find(l => l.quality === '720p' || l.qualityLabel === '720p');
                    if (quality720) video = quality720.url || quality720.downloadUrl;
                    if (!video) video = links[links.length - 1]?.url;
                }
                
                if (video && typeof video === "string" && video.startsWith("http")) {
                    videoUrl = video;
                    title = videoTitle;
                    break;
                }
            } catch (e) {
                console.log(`[KYRILLOS/YT] API failed: ${api}`);
            }
        }

        if (!videoUrl) {
            throw new Error('لا يوجد رابط تحميل');
        }

        const videoRes = await fetch(videoUrl, { signal: AbortSignal.timeout(60000) });
        const videoBuffer = await videoRes.arrayBuffer();

        await conn.sendMessage(m.chat, {
            video: Buffer.from(videoBuffer),
            mimetype: 'video/mp4',
            caption: `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
◈ ${title || 'فيديو'}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
        }, { quoted: m });
        
        await m.react('✅');

    } catch (err) {
        console.error(`[KYRILLOS/YT] Video error:`, err);
        await m.react('❌');
        await m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ فشل تحميل الفيديو
◈ ${err.message || ''}
🍁 ═══════════ 🍁`)
    }
};

/* ═══════════════════════════════════════════
   🔍 البحث
   ═══════════════════════════════════════════ */
let searchHandler = async (m, { conn, text }) => {
    if (!text) {
        return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
◈ .شغل2 <اسم الأغنية>
◈ مثال: .شغل2 حبيبتي
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`)
    }

    try {
        await m.react('🔍');

        const res = await fetch(
            `https://emam-api.web.id/home/sections/Search/api/YouTube/search?q=${encodeURIComponent(text)}`,
            { signal: AbortSignal.timeout(15000) }
        );
        const json = await res.json();
        const data = json?.data;

        if (!Array.isArray(data) || !data.length) {
            await m.react('❌');
            return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ لا توجد نتائج
◈ جرب كلمة تانية
🍁 ═══════════ 🍁`)
        }

        const { title, image, timestamp: time, url } = data[0];

        if (!url) {
            await m.react('❌');
            return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ لم يتم العثور على الفيديو
🍁 ═══════════ 🍁`)
        }

        await m.react('✅');

        const bodyText = `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
◈ ${title || 'بدون عنوان'}
◈ المدة: ${time || 'غير متاح'}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`;

        /* ─── تحضير الصورة ─── */
        const media = await prepareWAMessageMedia(
            { image: { url: image || MAIN_IMAGE } },
            { upload: conn.waUploadToServer }
        );

        /* ─── بناء الأزرار ─── */
        const buttons = [
            {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: '🎵 تحميل صوت',
                    id: `.يوت_اغنيه2 ${url}`
                })
            },
            {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: '🎬 تحميل فيديو',
                    id: `.يوتيوب2 ${url}`
                })
            },
            {
                name: 'cta_url',
                buttonParamsJson: JSON.stringify({
                    display_text: '📢 قناة البوت',
                    url: CHANNEL_LINK,
                    merchant_url: CHANNEL_LINK
                })
            }
        ];

        const interactiveMessage = {
            body: { text: bodyText },
            footer: { text: `𖤐 KYRILLOS-MD 𖤐` },
            header: {
                hasMediaAttachment: true,
                imageMessage: media.imageMessage
            },
            nativeFlowMessage: { buttons },
            contextInfo: {
                isForwarded: false,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: CHANNEL_JID,
                    serverMessageId: '',
                    newsletterName: CHANNEL_NAME
                }
            }
        };

        const msg = generateWAMessageFromContent(
            m.chat,
            {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
                    }
                }
            },
            { userJid: conn.user.jid, quoted: m }
        );

        await conn.relayMessage(m.chat, msg.message, {
            messageId: msg.key.id
        });

    } catch (e) {
        console.error(`[KYRILLOS/YT] Search error:`, e);
        await m.react('❌');
        await m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ فشل البحث
◈ ${e.message?.slice(0, 60)}
🍁 ═══════════ 🍁`)
    }
};

/* ═══════════════════════════════════════════
   🎯 تسجيل الأوامر
   ═══════════════════════════════════════════ */
let handler = async (m, { conn, command, args, text }) => {
    if (command === 'يوت_اغنيه') {
        await audioHandler(m, { conn, args });
    } else if (command === 'يوتيوب') {
        await videoHandler(m, { conn, args });
    } else {
        await searchHandler(m, { conn, text });
    }
};

/* ✅ الإعدادات */
handler.command = ['شغل2', 'play2', 'اغنية4', 'فيديو2', 'اغنيه4', 'يوت_اغنيه2', 'يوتيوب2'];
handler.category = 'downloads';

export default handler;