// 🍁 ملف: downloader.js - تحميل شامل - KYRILLOS-MD
//
// تعديلان فقط عن النسخة اللي بعتّها:
//  1) handler.command: شلت 'download' و 'dl' لأنهم مستخدَمين أصلاً بـ plugins/اختصار.js
//     (بلوجين تحميل حلقات أنمي باسم ملف غير مطابق لمحتواه) — لو خليتهم بيردّ البوت مرتين
//     على نفس الأمر. خليت فقط 'تحميل' و'تنزيل' + أضفت 'تحميل_شامل' للتمييز.
//  2) تصحيح استدعاء conn.sendButton: التوقيع الحقيقي بمشروعك (lib/simple.js) هو
//     sendButton(jid, text, footer, buffer, buttons, copy, urls, quoted, options)
//     وليس كائن واحد {imageUrl, bodyText, ...} — كان سيفشل بصمت ويرجع دايماً
//     للنص العادي بالـ catch (ما كان راح يطلع خطأ، لكن الزر ما كان راح يشتغل إطلاقاً).

import axios from 'axios';
import { isSupportedMediaSource, extractMediaUrl, extractMediaType, getYtDlpDirectUrl } from '../core/download_providers.js';

const EMOJI = '🍁';
const BOT_NAME = 'KYRILLOS-MD';
const DEVELOPER = 'كوكو كيرا';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';
const CHANNEL_LINK = (global.channel || '');
const MAIN_IMAGE = 'https://iili.io/onYxQtt.jpg';

const CHANNEL_INFO = {
    contextInfo: {
        forwardingScore: 0,
        isForwarded: false,
        forwardedNewsletterMessageInfo: {
            newsletterJid: CHANNEL_JID,
            newsletterName: CHANNEL_NAME,
            serverMessageId: -1
        }
    }
};

const handler = async (m, { conn, text, command }) => {
    const chatId = m.chat;
    let url = text?.trim();

    // ✅ إذا كان رد على رسالة، استخرج الرابط
    if (!url && m.quoted) {
        const quotedText = m.quoted.text || m.quoted.caption || '';
        const match = quotedText.match(/https?:\/\/[^\s]+/gi);
        if (match) url = match[0];
    }

    if (!url || !isSupportedMediaSource(url)) {
        const bodyText = `${EMOJI}━━━[ *📥 تحميل شامل* ]━━━${EMOJI}

📌 *طريقة الاستخدام:*
▸ .تحميل رابط

📝 *الروابط المدعومة:*
▸ إنستغرام 📸
▸ فيسبوك 📘
▸ يوتيوب 🎬
▸ ثريدز 🧵
▸ تويتر / X 🐦

${EMOJI} *${BOT_NAME}*`;

        try {
            await conn.sendButton(
                chatId,
                bodyText,
                `${EMOJI} ${BOT_NAME}`,
                MAIN_IMAGE,
                [],
                null,
                [[`${EMOJI} قناة البوت`, CHANNEL_LINK]],
                m,
                {}
            );
        } catch (e) {
            await conn.sendMessage(chatId, {
                text: bodyText,
                ...CHANNEL_INFO
            }, { quoted: m });
        }
        return;
    }

    try {
        const sourceHost = new URL(url).hostname.toLowerCase().replace(/^www\./, '')
        await conn.sendMessage(chatId, { react: { text: "⏳", key: m.key } });

        let mediaUrl = null;
        let mediaType = 'video';
        let title = 'ميديا';

        // ═══════════════════════════════════════
        // 1. إنستغرام 📸
        // ═══════════════════════════════════════
        if (['instagram.com', 'instagr.am'].some(host => sourceHost === host || sourceHost.endsWith('.' + host))) {
            const apis = [
                `https://api-aswin-sparky.koyeb.app/api/downloader/instagram?url=${encodeURIComponent(url)}`,
                `https://api.siputzx.my.id/api/d/igdl?url=${encodeURIComponent(url)}`
            ];
            for (const api of apis) {
                try {
                    const { data } = await axios.get(api, { timeout: 15000 });
                    mediaType = extractMediaType(data) || mediaType;
                    mediaUrl = extractMediaUrl(data);
                    if (mediaUrl) break;
                } catch (e) { continue; }
            }
            title = '📸 إنستغرام';
        }

        // ═══════════════════════════════════════
        // 2. يوتيوب 🎬
        // ═══════════════════════════════════════
        else if (['youtube.com', 'youtu.be'].some(host => sourceHost === host || sourceHost.endsWith('.' + host))) {
            const apis = [
                `https://api.siputzx.my.id/api/d/ytmp4?url=${encodeURIComponent(url)}`,
                `https://api.ryzendesu.vip/api/downloader/ytmp4?url=${encodeURIComponent(url)}`
            ];
            for (const api of apis) {
                try {
                    const { data } = await axios.get(api, { timeout: 15000 });
                    mediaUrl = extractMediaUrl(data);
                    if (mediaUrl) break;
                } catch (e) { continue; }
            }
            title = '🎬 يوتيوب';
        }

        // ═══════════════════════════════════════
        // 3. فيسبوك 📘
        // ═══════════════════════════════════════
        else if (['facebook.com', 'fb.watch'].some(host => sourceHost === host || sourceHost.endsWith('.' + host))) {
            const apis = [
                `https://api-aswin-sparky.koyeb.app/api/downloader/fbdl?url=${encodeURIComponent(url)}`,
                `https://api.siputzx.my.id/api/d/fb?url=${encodeURIComponent(url)}`
            ];
            for (const api of apis) {
                try {
                    const { data } = await axios.get(api, { timeout: 20000 });
                    const result = data?.data || data?.result || data;
                    mediaUrl = extractMediaUrl(result);
                    if (mediaUrl) break;
                } catch (e) { continue; }
            }
            title = '📘 فيسبوك';
        }

        // ═══════════════════════════════════════
        // 4. تيك توك 🎵
        // ═══════════════════════════════════════
        else if (['tiktok.com', 'vm.tiktok.com'].some(host => sourceHost === host || sourceHost.endsWith('.' + host))) {
            const providers = [
                `https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`,
                `https://api.siputzx.my.id/api/d/tiktok?url=${encodeURIComponent(url)}`
            ]
            for (const api of providers) {
                try {
                    const { data } = await axios.get(api, { timeout: 15000, maxContentLength: 2 * 1024 * 1024 })
                    mediaUrl = extractMediaUrl(data?.data || data?.result || data)
                    if (mediaUrl) break
                } catch (e) { continue }
            }
            title = '🎵 تيك توك'
        }

        // ═══════════════════════════════════════
        // 5. ثريدز 🧵
        // ═══════════════════════════════════════
        else if (['threads.net', 'threads.com'].some(host => sourceHost === host || sourceHost.endsWith('.' + host))) {
            const api = `https://api-aswin-sparky.koyeb.app/api/downloader/threads?url=${encodeURIComponent(url)}`;
            try {
                const { data } = await axios.get(api, { timeout: 15000 });
                mediaUrl = extractMediaUrl(data);
            } catch (e) {}
            title = '🧵 ثريدز';
        }

        // ═══════════════════════════════════════
        // 6. تويتر / X 🐦
        // ═══════════════════════════════════════
        else if (['twitter.com', 'x.com'].some(host => sourceHost === host || sourceHost.endsWith('.' + host))) {
            const apis = [
                `https://eliteprotech-apis.zone.id/x?url=${encodeURIComponent(url)}`,
                `https://api.siputzx.my.id/api/d/twitter?url=${encodeURIComponent(url)}`
            ];
            for (const api of apis) {
                try {
                    const { data } = await axios.get(api, { timeout: 15000 });
                    mediaUrl = extractMediaUrl(data);
                    if (mediaUrl) break;
                } catch (e) { continue; }
            }
            title = '🐦 تويتر';
        }

        // ═══════════════════════════════════════
        // رابط غير مدعوم
        // ═══════════════════════════════════════
        else {
            return await conn.sendMessage(chatId, {
                text: `${EMOJI} ❌ *رابط غير مدعوم*\n\n📌 *الروابط المدعومة:*\n▸ إنستغرام\n▸ فيسبوك\n▸ يوتيوب\n▸ تيك توك\n▸ ثريدز\n▸ تويتر/X`,
                ...CHANNEL_INFO
            }, { quoted: m });
        }

        // yt-dlp is the final no-key fallback after the public API providers.
        // It supports more sites but may require a recent yt-dlp binary/cookies for some sources.
        if (!mediaUrl) {
            try {
                mediaUrl = await getYtDlpDirectUrl(url)
                if (mediaUrl) mediaType = 'video'
            } catch (e) {
                console.warn('[DOWNLOADER] API providers and yt-dlp failed:', e?.message || e)
            }
        }
        if (!mediaUrl || !/^https?:\/\//i.test(mediaUrl)) {
            throw new Error('تعذّر الحصول على رابط مباشر من المصادر المتاحة حالياً');
        }

        // Prefer the provider's declared media type; default to video.
        const messageType = (mediaType || 'video').toLowerCase() === 'image' ? 'image' : 'video';

        // ✅ إرسال الميديا
        const caption = `${EMOJI}━━━[ *📥 تحميل* ]━━━${EMOJI}

${title}

${EMOJI} *${BOT_NAME}*`;

        await conn.sendMessage(chatId, {
            [messageType]: { url: mediaUrl },
            caption: caption,
            ...CHANNEL_INFO
        }, { quoted: m });

        await conn.sendMessage(chatId, { react: { text: "✅", key: m.key } });

    } catch (err) {
        console.error('❌ خطأ في التحميل:', err);

        await conn.sendMessage(chatId, { react: { text: "❌", key: m.key } });

        await conn.sendMessage(chatId, {
            text: `${EMOJI} ❌ *فشل التحميل*\n\n📌 *السبب:* ${err.message || 'يرجى المحاولة مرة أخرى'}`,
            ...CHANNEL_INFO
        }, { quoted: m });
    }
};

handler.command = ['تحميل', 'تحميل_شامل'];
handler.category = 'download';
handler.tags = ['downloader'];

export default handler;
