/* ═══════════════════════════════════════════════════════════
   🍁 KYRILLOS MD — قائمة الألعاب (Interactive Buttons)
   📁 /home/container/plugins/قائمة_الالعاب.js
   ✅ هوية شيطانية | متوافق مع الهاتف | أزرار فقط
   ═══════════════════════════════════════════════════════════ */

import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';

/* ═══════════════════════════════════════════
   🍁 الهوية
   ═══════════════════════════════════════════ */
const BOT_NAME       = 'KYRILLOS-MD';
const CHANNEL_JID    = global.ch?.ch1 || (global.channelJid || '');
const CHANNEL_NAME   = global.botNameShort || BOT_NAME;
const CHANNEL_LINK   = global.channel || (global.channel || '');

/* ═══════════════════════════════════════════
   🖼️ الصور
   ═══════════════════════════════════════════ */
const KYRILLOS_OH_IMAGES = [
    'https://iili.io/onYTzZP.jpg',
    'https://iili.io/onYIKep.jpg',
    'https://iili.io/onYzzHQ.jpg',
    'https://iili.io/onYxQtt.jpg',
    'https://iili.io/onYxluS.jpg'
];

const getRandomImage = () =>
    KYRILLOS_OH_IMAGES[Math.floor(Math.random() * KYRILLOS_OH_IMAGES.length)];

/* ═══════════════════════════════════════════
   🎮 قائمة الألعاب (الأصلية كاملة + الجديدة)
   ═══════════════════════════════════════════ */
const GAMES = [
    // ─── من الكود الأصلي ───
    { emoji: '🎾', title: 'تنس',              cmd: '.تنس' },
    { emoji: '🥊', title: 'كينغو KOF',        cmd: '.كينغو' },
    { emoji: '🎹', title: 'ماجيك تايلز',      cmd: '.ماجيك' },
    { emoji: '🍄', title: 'ماريو',            cmd: '.ماريو' },
    { emoji: '❌', title: 'إكس أو',           cmd: '.اكسو' },
    { emoji: '🎵', title: 'لعبة الإيقاع',     cmd: '.ايقاع' },
    { emoji: '🎹', title: 'بيانو',            cmd: '.بيانو' },
    { emoji: '🧱', title: 'تتريس',            cmd: '.تتريس' },
    { emoji: '🎮', title: 'تعديل (Editor)',   cmd: '.تعديل' },
    { emoji: '🐍', title: 'ثعبان (Snake)',    cmd: '.ثعبان' },
    { emoji: '🟦', title: 'Geometry Dash',    cmd: '.جيو' },
    { emoji: '🕐', title: 'ساعة المستقبل',    cmd: '.ساعة' },
    { emoji: '🏎️', title: 'سباق السيارات',    cmd: '.سباق' },
    { emoji: '🕷️', title: 'سبايدر مان',       cmd: '.سبايدر' },
    { emoji: '📦', title: 'Stack Tower',      cmd: '.ستاك' },
    { emoji: '🦔', title: 'سونيك',            cmd: '.سونيك' },
    { emoji: '🐦', title: 'الطائر (Flappy)',  cmd: '.طائر' },
    { emoji: '🫧', title: 'الفقاعات',         cmd: '.فقاعات' },
    { emoji: '🎵', title: 'راب مغربي',        cmd: '.راب' },
    { emoji: '⚔️', title: 'ميتال سلغ',        cmd: '.ميتال_سلغ' },
    { emoji: '🎵', title: 'مشغل أغاني',       cmd: '.مشغل' },
      { emoji: '🧠', title: 'شطرنج',       cmd: '.شطرنج' },
    { emoji: '👻', title: 'Pacman',           cmd: '.باكمان' }
];

/* ═══════════════════════════════════════════
   🛠️ قائمة الأدوات (زي الأصلية)
   ═══════════════════════════════════════════ */
const TOOLS = [
    { emoji: '🎨', title: 'محرر الصور',  cmd: '.تعديل', desc: 'تعديل وتحرير الصور' },
    { emoji: '⌬',  title: 'ساعة المستقبل', cmd: '.ساعة',  desc: 'ساعة ذكية + بطارية + شبكة' }
];

/* ═══════════════════════════════════════════
   🎯 المعالج الرئيسي
   ═══════════════════════════════════════════ */
let handler = async (m, { conn }) => {
    try {
        await conn.sendMessage(m.chat, { react: { text: '🎮', key: m.key } });

        const menuText =
`🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁

👑 *اختر لعبتك أو أداتك من الأزرار بالأسفل* 👇
🍁 *${GAMES.length}* لعبة متاحة
🛠️ *${TOOLS.length}* أداة متاحة

🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`;

        const media = await prepareWAMessageMedia(
            { image: { url: getRandomImage() } },
            { upload: conn.waUploadToServer }
        );

        const gameRows = GAMES.map(g => ({
            title: `${g.emoji} ${g.title}`,
            description: `🍁 ${BOT_NAME}`, 
            id: g.cmd
        }));

        const toolRows = TOOLS.map(t => ({
            title: `${t.emoji} ${t.title}`,
            description: t.desc || '🛠️ أداة',
            id: t.cmd
        }));

        const buttons = [
            {
                name: 'single_select',
                buttonParamsJson: JSON.stringify({
                    title: '🎮 الألعاب',
                    sections: [{ title: '👑 قائمة الألعاب', rows: gameRows }]
                })
            },
            {
                name: 'single_select',
                buttonParamsJson: JSON.stringify({
                    title: '🛠️ الأدوات',
                    sections: [{ title: '⌬ قائمة الأدوات', rows: toolRows }]
                })
            },
            {
                name: 'cta_url',
                buttonParamsJson: JSON.stringify({
                    display_text: '📢 قناة البوت',
                    url: CHANNEL_LINK,
                    merchant_url: CHANNEL_LINK
                })
            },
            {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: '📂 الـقـائـمـة',
                    id: '.اوامر'
                })
            }
        ];

        const interactiveMessage = {
            body: { text: menuText },
            footer: { text: '𖤐 KYRILLOS-MD 𖤐' },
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

        await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });

    } catch (e) {
        console.error('[Games-List] Error:', e);
        await conn.sendMessage(m.chat, {
            text: '☠ ❌ حدث خطأ في تحميل قائمة الألعاب'
        }, { quoted: m });
    }
};

handler.help    = ['العاب', 'games'];
handler.tags    = ['main'];
handler.command = /^(العاب|games|قائمة_الالعاب|الالعاب)$/i;

export default handler;