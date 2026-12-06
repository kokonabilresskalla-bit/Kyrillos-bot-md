// plugins/ق12.js
// 🃏 KYRILLOS-MD - قائمة المعلومات

import { performance } from 'perf_hooks'
import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys'

// ═══════════════════════════════════════
// 📌 معلومات البوت - يوغي يو
// ═══════════════════════════════════════
const EMOJI = '🃏';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_LINK = (global.channel || '');
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';

const DEVELOPER_NUMBERS = [...(global.owner || [])];

// 🖼️ الصور
const IMAGES = [
    'https://files.catbox.moe/7nxvd2.jfif',
    'https://iili.io/onYTzZP.jpg',
    'https://iili.io/onYIKep.jpg',
    'https://iili.io/onYzzHQ.jpg',
    'https://iili.io/onYxQtt.jpg'
];

function getRandomImage() {
    return IMAGES[Math.floor(Math.random() * IMAGES.length)];
}

let handler = async (m, { conn }) => {
  try {
    let old = performance.now()
    let neww = performance.now()
    let speed = (neww - old).toFixed(4)

    const user = await conn.getName(m.sender)
    const senderNumber = m.sender.split('@')[0]
    const isOwner = DEVELOPER_NUMBERS.includes(senderNumber)
    
    const fecha = new Date().toLocaleDateString('ar-SA', { 
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    })
    const hora = new Date().toLocaleTimeString('ar-SA')

    // ─── بناء النص ───
    const menuText = `${EMOJI} ${BOT_NAME} ${EMOJI}
🍁── ✧ ──🍁
🃏━━━━━━━━━━━━━━━━━━━━━━━🃏

📋 أهـلاً بـك يـا: ${user}
ℹ️ معلومات البوت

🃏👑🃏 ✧ 🃏 ✧ 🃏👑🃏

🃏 الـبـيـنـق: ${speed}ms
🃏 الـتـشـغـيـل: ${await getUptime()}
🃏 الـتـاريـخ: ${fecha}
🃏 الـوقـت: ${hora}
🃏 الـمـطـور: ${isOwner ? '👑 نعم' : '❌ لا'}

🃏━━━━━━━━━━━━━━━━━━━━━━━🃏

📋 *معلومات البوت:*
🤖 الاسم: ${BOT_NAME}
──🍁── الإيموجي: ${EMOJI}
👑 المطورون: ${DEVELOPER_NUMBERS.length} مطور
📢 القناة: ${CHANNEL_LINK}
📦 الأقسام: 12 قسم

🃏━━━━━━━━━━━━━━━━━━━━━━━🃏

📌 *الأقسام المتوفرة:*
🛡️ .ق1 - الإدارة
🎨 .ق2 - الملصقات
🎮 .ق3 - الألعاب
📥 .ق4 - التحميلات
🛠️ .ق5 - الأدوات
📚 .ق6 - المانجا
🧠 .ق7 - الذكاء
👥 .ق8 - النقابات
🖼️ .ق9 - الصور
🎉 .ق10 - التسلية
👑 .ق11 - المطور
📋 .ق12 - المعلومات

🃏━━━━━━━━━━━━━━━━━━━━━━━🃏

📌 *أو اضغط على الأزرار بالأسفل* 👇

${EMOJI} ${BOT_NAME}

🃏━━━━━━━━━━━━━━━━━━━━━━━🃏
${EMOJI} ░⚽░ ${EMOJI}`

    await conn.sendMessage(m.chat, { react: { text: '🃏', key: m.key } })

    // ─── تحضير الصورة ───
    const randomImage = getRandomImage()
    const media = await prepareWAMessageMedia(
        { image: { url: randomImage } },
        { upload: conn.waUploadToServer }
    )

    // ─── أزرار التنقل للأقسام ───
    const buttons = [
        {
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
                title: '📂 الأقسام',
                sections: [{
                    title: '🃏 تنقل سريع',
                    highlight_label: 'أقسام',
                    rows: [
                        { header: '🛡️', title: 'الإدارة', description: 'قسم الإدارة', id: '.ق1' },
                        { header: '🎨', title: 'الملصقات', description: 'قسم الملصقات', id: '.ق2' },
                        { header: '🎮', title: 'الألعاب', description: 'قسم الألعاب', id: '.ق3' },
                        { header: '📥', title: 'التحميلات', description: 'قسم التحميلات', id: '.ق4' },
                        { header: '🛠️', title: 'الأدوات', description: 'قسم الأدوات', id: '.ق5' },
                        { header: '📚', title: 'المانجا', description: 'قسم المانجا', id: '.ق6' },
                        { header: '🧠', title: 'الذكاء', description: 'قسم الذكاء', id: '.ق7' },
                        { header: '👥', title: 'النقابات', description: 'قسم النقابات', id: '.ق8' },
                        { header: '🖼️', title: 'الصور', description: 'قسم الصور', id: '.ق9' },
                        { header: '🎉', title: 'التسلية', description: 'قسم التسلية', id: '.ق10' },
                        { header: '👑', title: 'المطور', description: 'قسم المطور', id: '.ق11' },
                        { header: '📋', title: 'المعلومات', description: 'قسم المعلومات', id: '.ق12' }
                    ]
                }]
            })
        },
        {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({
                display_text: '🏠 الرئيسية',
                id: '.اوامر'
            })
        },
        {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({
                display_text: '⭐ تقييم البوت',
                id: '.تقيم'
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

    // ─── إرسال القائمة ───
    const interactiveMessage = {
        body: { text: menuText },
        footer: { text: `${EMOJI} ${BOT_NAME}` },
        header: {
            hasMediaAttachment: true,
            imageMessage: media.imageMessage
        },
        nativeFlowMessage: { buttons },
        contextInfo: {
            isForwarded: true,
            forwardingScore: 999,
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
    console.error('[KYRILLOS/Info] Error:', e);
    await conn.sendMessage(m.chat, {
        text: `${EMOJI} ❌ حدث خطأ في تحميل قائمة المعلومات`
    }, { quoted: m });
  }
}

async function getUptime() {
  let totalSeconds = process.uptime()
  let hours = Math.floor(totalSeconds / 3600)
  let minutes = Math.floor((totalSeconds % 3600) / 60)
  let seconds = Math.floor(totalSeconds % 60)
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
}

handler.help = ['ق12']
handler.tags = ['main']
handler.command = ['ق12', 'info', 'معلومات']

export default handler;