// plugins/take.js
// 🍁 KYRILLOS-MD - إضافة اسم للحزمة على الملصقات

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import webp from 'node-webpmux';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ═══════════════════════════════════════
// 📌 معلومات البوت - يوغي يو
// ═══════════════════════════════════════
const EMOJI = '🍁';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';

// ─── دالة تحميل الميديا من الرسالة ───
async function downloadMediaFromMessage(message, type) {
    try {
        const stream = await downloadContentFromMessage(message, type);
        let buffer = Buffer.from([]);
        for await (const chunk of stream) {
            buffer = Buffer.concat([buffer, chunk]);
        }
        return buffer;
    } catch (e) {
        console.error('[Take] Download error:', e);
        return null;
    }
}

// ─── الأمر الرئيسي ───
let handler = async (m, { conn, text, command }) => {
    try {
        // ─── إرسال تفاعل ───
        await conn.sendMessage(m.chat, { react: { text: '🔄', key: m.key } });

        // ─── التحقق من الرد على ملصق ───
        const quoted = m.quoted;
        if (!quoted || !quoted.mimetype || !quoted.mimetype.includes('webp')) {
            await conn.sendMessage(m.chat, { 
                text: `${EMOJI} ❌ *استخدام خاطئ!*

📌 *الاستخدام الصحيح:*
رد على ملصق واكتب .take <اسم الحزمة>

🍁━━━━━━━━━━━━━━━━━━━━━━━🍁
📝 *مثال:* (رد على ملصق) .take يوغي يو`
            }, { quoted: m });
            return;
        }

        // ─── تحديد اسم الحزمة ───
        const packname = text || BOT_NAME;

        // ─── تحميل الملصق ───
        const stickerBuffer = await downloadMediaFromMessage(quoted, 'sticker');
        
        if (!stickerBuffer) {
            await conn.sendMessage(m.chat, { 
                text: `${EMOJI} ❌ فشل تحميل الملصق`
            }, { quoted: m });
            return;
        }

        // ─── إضافة البيانات الوصفية باستخدام webpmux ───
        const img = new webp.Image();
        await img.load(stickerBuffer);

        // ─── إنشاء البيانات الوصفية ───
        const json = {
            'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
            'sticker-pack-name': packname,
            'sticker-pack-publisher': BOT_NAME,
            'emojis': ['──🍁──', '🍁', '✨']
        };

        // ─── إنشاء Exif ───
        const exifAttr = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]);
        const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8');
        const exif = Buffer.concat([exifAttr, jsonBuffer]);
        exif.writeUIntLE(jsonBuffer.length, 14, 4);

        // ─── تعيين بيانات exif ───
        img.exif = exif;

        // ─── حفظ الملصق مع البيانات ───
        const finalBuffer = await img.save(null);

        // ─── إرسال الملصق ───
        await conn.sendMessage(m.chat, {
            sticker: finalBuffer,
            contextInfo: {
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: CHANNEL_JID,
                    serverMessageId: '',
                    newsletterName: CHANNEL_NAME
                }
            }
        }, { quoted: m });

        await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

    } catch (error) {
        console.error('[Take] Error:', error);
        await conn.sendMessage(m.chat, { 
            text: `${EMOJI} ❌ حدث خطأ في معالجة الملصق`
        }, { quoted: m });
    }
};

handler.help = ['take'];
handler.tags = ['sticker'];
handler.command = /^(take|خذ|حقوقي|حقوق)$/i;

export default handler;