// plugins/q10-entertainment.js
// 🃏 KYRILLOS-MD - قائمة الترفيه والتسلية

import { performance } from 'perf_hooks'
import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys'

// ═══════════════════════════════════════
// 📌 معلومات البوت - يوغي يو
// ═══════════════════════════════════════
const EMOJI = '──🍁──';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_LINK = (global.channel || '');
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';

const DEVELOPER_NUMBERS = [...(global.owner || [])];

// 🖼️ الصور
const IMAGES = [
    'https://files.catbox.moe/7nxvd2.jfif',
    'https://iili.io/onYxluS.jpg',
    'https://iili.io/onYxqaR.jpg',
    'https://iili.io/onYTzZP.jpg',
    'https://iili.io/onYIKep.jpg'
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

    // ─── بناء النص مع الأوامر النصية ───
    const menuText = `${EMOJI} ${BOT_NAME} ${EMOJI}
🍁── ✧ ──🍁
──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

🃏 أهـلاً بـك يـا: ${user}
✨ مرحباً بك في ساحة المبارزة وقسم الترفيه والتسلية

──🍁──👑──🍁── ✧ ──🍁── ✧ ──🍁──👑──🍁──

──🍁── الـبـيـنـق: ${speed}ms
──🍁── الـتـشـغـيـل: ${await getUptime()}
──🍁── الـتـاريـخ: ${fecha}
──🍁── الـوقـت: ${hora}
──🍁── الـمـطـور: ${isOwner ? '👑 نعم' : '❌ لا'}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

🎭 *أوامر الترفيه النصية:*
💍 .زوجني - زوجني بشخصية عشوائية
👶 .ورع - وصف ورع
🤪 .اهبل - وصف أهبل
🐑 .خروف - وصف خروف
😍 .جميل - وصف جميل
⚔️ .تحدي - تحدي مع شخص آخر
🧩 .فزوره - فزورة وحل
🔥 .حرب - لعبة حرب
👋 .صفع - صفع شخص
👤 .شخصيه - شخصية عشوائية
💡 .نصايح - نصيحة عشوائية
💣 .متفجرات - لعبة متفجرات
😹 .نكتة - نكتة عشوائية
💖 .غزل - غزل عشوائي
📝 .شعر - شعر عشوائي
🎲 .لعبة - لعبة عشوائية
🎯 .تحدي - تحدي شخص

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

📌 *أو اضغط على الأزرار بالأسفل للتنفيذ المباشر* 👇

${EMOJI} ${BOT_NAME}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──
${EMOJI} ░⚽░ ${EMOJI}`

    await conn.sendMessage(m.chat, { react: { text: '🎭', key: m.key } })

    // ─── تحضير الصورة ───
    const randomImage = getRandomImage()
    const media = await prepareWAMessageMedia(
        { image: { url: randomImage } },
        { upload: conn.waUploadToServer }
    )

    // ─── أزرار التنفيذ المباشر ───
    const buttons = [
        {
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
                title: '🎭 نفذ مباشرة',
                sections: [{
                    title: '🎉 الترفيه السريع',
                    highlight_label: 'ترفيه',
                    rows: [
                        { header: '💍', title: 'زوجني', description: 'زوجني بشخصية عشوائية', id: '.زوجني' },
                        { header: '😹', title: 'نكتة', description: 'نكتة عشوائية', id: '.نكتة' },
                        { header: '💖', title: 'غزل', description: 'غزل عشوائي', id: '.غزل' },
                        { header: '📝', title: 'شعر', description: 'شعر عشوائي', id: '.شعر' },
                        { header: '🧩', title: 'فزورة', description: 'فزورة وحل', id: '.فزوره' },
                        { header: '👤', title: 'شخصية', description: 'شخصية عشوائية', id: '.شخصيه' },
                        { header: '💡', title: 'نصايح', description: 'نصيحة عشوائية', id: '.نصايح' }
                    ]
                }, {
                    title: '⚔️ ألعاب ومسابقات',
                    highlight_label: 'ألعاب',
                    rows: [
                        { header: '🎲', title: 'لعبة عشوائية', description: 'لعبة عشوائية', id: '.لعبة' },
                        { header: '🔥', title: 'حرب', description: 'لعبة حرب', id: '.حرب' },
                        { header: '💣', title: 'متفجرات', description: 'لعبة متفجرات', id: '.متفجرات' },
                        { header: '🎯', title: 'تحدي', description: 'تحدي مع شخص', id: '.تحدي' }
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
    console.error('[KYRILLOS/Entertainment] Error:', e);
    await conn.sendMessage(m.chat, {
        text: `${EMOJI} ❌ حدث خطأ في تحميل قسم الترفيه`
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

handler.help = ['ق10']
handler.tags = ['main']
handler.command = ['ق10', 'entertainment', 'ترفيه', 'تسلية']

export default handler;