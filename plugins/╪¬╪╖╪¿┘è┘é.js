// 🍁 ملف: تطببق.js - تحميل تطبيقات APK - بوت يوغي يو

import fetch from 'node-fetch';
import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';
import fs from 'fs';
import path from 'path';

// ═══════════════════════════════════════
// 📌 معلومات البوت - يوغي يو
// ═══════════════════════════════════════
const EMOJI = '🍁';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';
const CHANNEL_LINK = (global.channel || '');
const MAIN_IMAGE = 'https://iili.io/onYxqaR.jpg';

// 🖼️ صور يوغي يو الافتراضية
const KYRILLOS_OH_IMAGES = [
    'https://iili.io/onYTzZP.jpg',
    'https://iili.io/onYIKep.jpg',
    'https://iili.io/onYzzHQ.jpg',
    'https://iili.io/onYxQtt.jpg',
    'https://iili.io/onYxluS.jpg'
];

function getRandomImage() {
    return KYRILLOS_OH_IMAGES[Math.floor(Math.random() * KYRILLOS_OH_IMAGES.length)];
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🧹 تنظيف الملفات المؤقتة
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function cleanTempFiles() {
    const tmpDir = path.join(process.cwd(), 'tmp');
    if (fs.existsSync(tmpDir)) {
        try {
            const files = fs.readdirSync(tmpDir);
            for (const file of files) {
                const filePath = path.join(tmpDir, file);
                try {
                    fs.unlinkSync(filePath);
                } catch (e) {}
            }
        } catch (e) {}
    }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📤 دالة إرسال القائمة بالأزرار
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function sendApkList(conn, jid, apps, quoted) {
    try {
        const rows = apps.map(app => ({
            title: app.name,
            description: app.package,
            id: `.app ${app.package}`
        }));

        rows.push({
            title: '🔙 رجوع للقائمة',
            description: 'العودة للقائمة الرئيسية',
            id: '.اوامر'
        });

        const text = `${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}
*📱 نتائج البحث*
${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}

📌 *اختر التطبيق الذي تريد تحميله:*

📊 *عدد النتائج:* ${apps.length}

${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}
👑 ${BOT_NAME}`;

        const randomImage = getRandomImage();
        const media = await prepareWAMessageMedia(
            { image: { url: randomImage } },
            { upload: conn.waUploadToServer }
        );

        const buttons = [{
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
                title: '📱 اختر التطبيق',
                sections: [{
                    title: '📱 تطبيقات APK',
                    rows: rows
                }]
            })
        }];

        const interactiveMessage = {
            body: { text: text },
            footer: { text: `${EMOJI} ${BOT_NAME}` },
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
            jid,
            {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
                    }
                }
            },
            { userJid: conn.user.jid, quoted: quoted }
        );

        await conn.relayMessage(jid, msg.message, {
            messageId: msg.key.id
        });

    } catch (error) {
        console.error('❌ خطأ في sendApkList:', error);
        let text = `📱 *نتائج البحث:*\n\n`;
        apps.forEach((app, i) => {
            text += `${i + 1}. ${app.name} (${app.package})\n`;
        });
        text += `\n📌 استخدم: .app <package>`;
        await conn.sendMessage(jid, { text: text }, { quoted });
    }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🎯 الأمر الرئيسي
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
let handler = async (m, { conn, args, text, command }) => {
    const react = async (emoji) => {
        try { await conn.sendMessage(m.chat, { react: { text: emoji, key: m.key } }); } catch {}
    };

    // ✅ تنظيف الملفات المؤقتة أولاً
    cleanTempFiles();

    if (!text) {
        await react('❌');
        return m.reply(
            `${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}
*📦 تحميل تطبيقات APK*
${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}

📌 *الاستخدام:*
${command} <اسم التطبيق>

📝 *أمثلة:*
▸ ${command} facebook
▸ ${command} free fire
▸ ${command} whatsapp

${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}
👑 ${BOT_NAME}`
        );
    }

    // ─── إذا كان الإدخال هو اسم الحزمة ───
    if (/^com\./i.test(text.trim())) {
        await react('⏳');
        await m.reply(`${EMOJI} ⏳ *جاري تحميل التطبيق...*`);
        
        try {
            const info = await getAppInfo(text.trim());
            const download = await getDownloadLink(text.trim());

            if (download.size > 500_000_000) { // 500MB حد أقصى
                throw new Error(`❌ حجم الملف كبير جداً (${(download.size / 1024 / 1024).toFixed(2)} MB) - الحد الأقصى 500MB`);
            }

            // إرسال صورة التطبيق + معلوماته
            const randomImage = getRandomImage();
            try {
                await conn.sendMessage(m.chat, {
                    image: { url: info.icon || randomImage },
                    caption: `${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}
*📱 ${info.name}*
${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}

📦 *الحزمة:* ${info.package}
💾 *الحجم:* ${(download.size / 1024 / 1024).toFixed(2)} MB

${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}
⏳ *جاري التحميل...*
👑 ${BOT_NAME}`,
                    contextInfo: {
                        isForwarded: false,
                        forwardedNewsletterMessageInfo: {
                            newsletterJid: CHANNEL_JID,
                            newsletterName: CHANNEL_NAME,
                            serverMessageId: -1
                        }
                    }
                }, { quoted: m });
            } catch (imgError) {
                await m.reply(`${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}
*📱 ${info.name}*
${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}

📦 *الحزمة:* ${info.package}
💾 *الحجم:* ${(download.size / 1024 / 1024).toFixed(2)} MB

⏳ *جاري التحميل...*
👑 ${BOT_NAME}`);
            }

            // ✅ إرسال الملف مباشرة
            await conn.sendMessage(m.chat, {
                document: { url: download.url },
                mimetype: download.mimetype,
                fileName: `${info.name}.apk`
            }, { quoted: m });

            // ─── OBB ───
            if (info.obb && info.obbLink) {
                await m.reply(`${EMOJI} 📦 *جاري تحميل ملف OBB لـ ${info.name}...*`);
                await conn.sendMessage(m.chat, {
                    document: { url: info.obbLink },
                    mimetype: 'application/octet-stream',
                    fileName: `obb_${info.package}.zip`
                }, { quoted: m });
            }

            await react('✅');
            await m.reply(`${EMOJI} ✅ *تم التحميل بنجاح!*`);
            
            // ✅ تنظيف بعد التحميل
            cleanTempFiles();

        } catch (err) {
            console.error(err);
            await react('❌');
            await m.reply(`${EMOJI} ❌ *فشل التحميل:* ${err.message}`);
        }
        return;
    }

    // ─── البحث عن التطبيقات ───
    await react('🔍');
    await m.reply(`${EMOJI} 🔍 *جاري البحث عن التطبيقات...*`);

    try {
        const apps = await searchAptoide(text);
        if (!apps.length) {
            await react('❌');
            return m.reply(`${EMOJI} ❌ *لم يتم العثور على تطبيقات لـ:* ${text}`);
        }

        await sendApkList(conn, m.chat, apps, m);
        await react('📱');
    } catch (err) {
        console.error(err);
        await react('❌');
        await m.reply(`${EMOJI} ❌ *حدث خطأ أثناء البحث.*`);
    }
};

handler.command = /^(تطبيق|app|تحميل_تطبيق)$/i;
handler.help = ['تطبيق <اسم>', 'app <name>'];
handler.tags = ['downloader'];
handler.premium = false;
handler.register = false;

export default handler;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🛠️ الدوال المساعدة
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function searchAptoide(query) {
    const url = `https://ws75.aptoide.com/api/7/apps/search?query=${encodeURIComponent(query)}&limit=10`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const json = await res.json();
    if (!json.datalist?.list) return [];
    return json.datalist.list.map(app => ({
        name: app.name,
        package: app.package
    }));
}

async function getAppInfo(packageName) {
    const url = `https://ws75.aptoide.com/api/7/apps/search?query=${encodeURIComponent(packageName)}&limit=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const json = await res.json();
    const app = json.datalist?.list?.[0];
    if (!app) throw new Error('التطبيق غير موجود');

    let obbLink = null;
    let hasObb = false;
    try {
        if (app.obb?.main?.path) {
            obbLink = app.obb.main.path;
            hasObb = true;
        }
    } catch {}

    return {
        name: app.name,
        package: app.package,
        icon: app.icon || getRandomImage(),
        obb: hasObb,
        obbLink
    };
}

async function getDownloadLink(packageName) {
    const url = `https://ws75.aptoide.com/api/7/apps/search?query=${encodeURIComponent(packageName)}&limit=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const json = await res.json();
    const app = json.datalist?.list?.[0];
    if (!app) throw new Error('التطبيق غير موجود');

    const downloadUrl = app.file?.path;
    if (!downloadUrl) throw new Error('رابط التحميل غير متوفر');

    const head = await fetch(downloadUrl, { method: 'HEAD' });
    const size = parseInt(head.headers.get('content-length') || '0');
    const mimetype = head.headers.get('content-type') || 'application/vnd.android.package-archive';

    return {
        url: downloadUrl,
        size,
        mimetype
    };
}