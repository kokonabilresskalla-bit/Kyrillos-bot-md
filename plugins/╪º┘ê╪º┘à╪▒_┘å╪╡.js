// plugins/اوامر_نصية.js
// 🍁 KYRILLOS-MD - قائمة الأوامر النصية

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys'

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ═══════════════════════════════════════
// 📌 معلومات البوت
// ═══════════════════════════════════════
const EMOJI = '🍁';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_LINK = (global.channel || '');
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';
const LINE = '🍁 ━━━━━━━━━━━━━━ 🍁';

// 🖼️ الصور الافتراضية
const MENU_IMAGES = [
    'https://iili.io/onYzzHQ.jpg',
    'https://iili.io/onYxQtt.jpg',
    'https://iili.io/onYxluS.jpg',
    'https://iili.io/onYxqaR.jpg',
    'https://iili.io/onYTzZP.jpg'
];

function getRandomImage() {
    return MENU_IMAGES[Math.floor(Math.random() * MENU_IMAGES.length)];
}

// ═══════════════════════════════════════
// 🗂️ الفئات: الاسم + الترتيب في القائمة
// ═══════════════════════════════════════
const CATEGORIES = {
    'admins':     '👮 الإدارة',
    'group':      '👥 المجموعات',
    'protection': '🛡️ الحماية',
    'settings':   '⚙️ الإعدادات',
    'game':       '🎮 الألعاب',
    'fun':        '🎉 الترفيه',
    'anime':      '🎌 الأنمي',
    'sticker':    '🎨 الملصقات',
    'gif':        '🎞️ الـ GIF',
    'download':   '📥 التحميلات',
    'search':     '🔍 البحث',
    'ai':         '🧠 الذكاء',
    'tools':      '🛠️ الأدوات',
    'bank':       '🏦 البنك',
    'islamic':    '🕌 إسلاميات',
    'religion':   '🕋 الدين',
    'info':       '📋 المعلومات',
    'auto':       '⚡ التلقائي',
    'subs':       '🤖 البوتات الفرعية',
    'owner':      '👑 المطور'
};
const GENERAL_CATEGORY = '📦 عام';
const CATEGORY_ORDER = [...Object.values(CATEGORIES), GENERAL_CATEGORY];

function translateCategory(folder) {
    return CATEGORIES[folder] || `📁 ${folder}`;
}

// الأوامر التي لا تظهر في القائمة
const HIDDEN_COMMANDS = ['قائمة', 'اوامر', 'menu', 'help', 'أوامر', 'أوامر_نصية', 'تكست'];

// ✅ دالة التحقق من النص العربي
const isArabic = (text) => {
    if (!text) return false;
    const arabicRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
    return arabicRegex.test(text);
};

// ✅ جلب جميع الأوامر من مجلد plugins
function getAllCommands() {
    const pluginsPath = __dirname;
    const commands = {};
    const exclude = ['اوامر_نصية.js', 'اوامر.js', 'menu.js', 'menu2.js', 'menu_builder.js', 'اقسام.js'];

    try {
        const items = fs.readdirSync(pluginsPath);

        for (const item of items) {
            const itemPath = path.join(pluginsPath, item);

            if (fs.statSync(itemPath).isDirectory()) {
                const files = fs.readdirSync(itemPath);
                for (const file of files) {
                    if (!file.endsWith('.js')) continue;
                    if (exclude.includes(file)) continue;
                    const filePath = path.join(itemPath, file);
                    extractCommands(filePath, commands, item);
                }
            } else if (item.endsWith('.js') && !exclude.includes(item)) {
                extractCommands(itemPath, commands, 'عام');
            }
        }
    } catch (e) {
        console.log(`${EMOJI} فشل جلب الأوامر:`, e);
    }

    return commands;
}

// ✅ استخراج الأوامر من ملف
function extractCommands(filePath, commands, category) {
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        const cmds = [];
        const accept = (cmd) => {
            if (cmd && isArabic(cmd) && !HIDDEN_COMMANDS.includes(cmd)) cmds.push(cmd);
        };

        // البحث عن array: .command = ['امر1', 'امر2']
        const arrayMatch = content.match(/\.command\s*=\s*\[([^\]]*)\]/);
        if (arrayMatch) {
            arrayMatch[1].split(',')
                .map(c => c.trim().replace(/^['"]|['"]$/g, ''))
                .forEach(accept);
        }

        // البحث عن single: .command = 'امر'
        const singleMatch = content.match(/\.command\s*=\s*['"]([^'"]+)['"]/);
        if (singleMatch) accept(singleMatch[1]);

        // البحث عن RegExp: .command = /^منع_الروابط$/i
        const regexMatch = content.match(/\.command\s*=\s*\/([^\/]+)\//);
        if (regexMatch) {
            const arabicMatch = regexMatch[1].match(/[^\^$\\\/*+?.()|\[\]{}]+/);
            if (arabicMatch) accept(arabicMatch[0]);
        }

        if (cmds.length > 0) {
            const catName = category === 'عام' ? GENERAL_CATEGORY : translateCategory(category);
            if (!commands[catName]) commands[catName] = [];
            commands[catName].push(...cmds);
        }
    } catch (e) {
        // تجاهل الأخطاء
    }
}

// ✅ ترتيب الفئات: المعروفة بترتيبها، ثم الباقي أبجدياً
function sortCategories(names) {
    const rank = (n) => {
        const i = CATEGORY_ORDER.indexOf(n);
        return i === -1 ? CATEGORY_ORDER.length : i;
    };
    return [...names].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'ar'));
}

// ✅ تنسيق الأوامر في أسطر مضغوطة (عدة أوامر بالسطر الواحد)
function formatCommands(cmds, maxLen = 26) {
    const lines = [];
    let cur = '';
    for (const c of cmds) {
        const item = `.${c}`;
        const next = cur ? `${cur} • ${item}` : item;
        if (next.length > maxLen && cur) {
            lines.push(cur);
            cur = item;
        } else {
            cur = next;
        }
    }
    if (cur) lines.push(cur);
    return lines.map(l => `│ ${l}`).join('\n');
}

// ✅ بناء كتلة فئة واحدة
function buildCategoryBlock(name, cmds) {
    return `╭─⟪ ${name} ⟫ ${cmds.length}\n${formatCommands(cmds)}`;
}

const handler = async (m, { conn }) => {
    const allCommands = getAllCommands();

    // إزالة التكرار داخل كل فئة
    for (const cat of Object.keys(allCommands)) {
        allCommands[cat] = [...new Set(allCommands[cat])];
    }

    const sortedCategories = sortCategories(Object.keys(allCommands)).filter(c => allCommands[c].length > 0);
    const totalCommands = sortedCategories.reduce((n, c) => n + allCommands[c].length, 0);

    const intro =
`${LINE}
⛧ ⚽ ${BOT_NAME} ⚽ ⛧
${LINE}
📋 *قائمة الأوامر النصية*
👤 ${m.pushName || 'مستخدم'}
📌 ${totalCommands} أمر ⟫ 🗂️ ${sortedCategories.length} فئة
${LINE}`;

    const footer = `${LINE}\n👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`;

    const body = totalCommands === 0
        ? `${EMOJI} ❌ *لا توجد أوامر عربية*`
        : sortedCategories.map(c => buildCategoryBlock(c, allCommands[c])).join('\n');

    const fullText = `${intro}\n${body}\n${footer}`;

    // ─── تحضير الصورة ───
    const randomImage = getRandomImage();

    // ─── زر القناة فقط ───
    const buttons = [
        {
            name: 'cta_url',
            buttonParamsJson: JSON.stringify({
                display_text: '📢 قناة البوت',
                url: CHANNEL_LINK,
                merchant_url: CHANNEL_LINK
            })
        }
    ];

    // ─── إرسال القائمة: رسالة واحدة فقط ───
    try {
        const media = await prepareWAMessageMedia(
            { image: { url: randomImage } },
            { upload: conn.waUploadToServer }
        );

        const interactiveMessage = {
            body: { text: fullText },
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
        console.log(`${EMOJI} فشل إرسال الأزرار:`, e);
        try {
            await conn.sendMessage(m.chat, {
                image: { url: randomImage },
                caption: fullText
            }, { quoted: m });
        } catch (e2) {
            // آخر حل: نص عادي في رسالة واحدة
            console.log(`${EMOJI} فشل إرسال الصورة:`, e2);
            await conn.sendMessage(m.chat, { text: fullText }, { quoted: m });
        }
    }
};

handler.command = ['اوامر_نص', 'تكست', 'اوامر_نصية', 'help', 'أوامر'];
handler.category = 'info';

export default handler;