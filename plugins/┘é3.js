// plugins/q3-games.js
// 🃏 KYRILLOS-MD - قائمة الألعاب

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
    'https://iili.io/onYzzHQ.jpg',
    'https://iili.io/onYxQtt.jpg',
    'https://iili.io/onYxluS.jpg',
    'https://iili.io/onYxqaR.jpg'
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
──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

🎮 أهـلاً بـك يـا: ${user}
⚡ مرحباً في ساحة المبارزة وقسم الألعاب

──🍁──👑──🍁── ✧ ──🍁── ✧ ──🍁──👑──🍁──

──🍁── الـبـيـنـق: ${speed}ms
──🍁── الـتـشـغـيـل: ${await getUptime()}
──🍁── الـتـاريـخ: ${fecha}
──🍁── الـوقـت: ${hora}
──🍁── الـمـطـور: ${isOwner ? '👑 نعم' : '❌ لا'}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

🎮 *أوامر الألعاب النصية:*
🎯 .عاصمه - لعبة تخمين العاصمة
🎯 .ايموجي - لعبة تخمين الإيموجي
🎯 .كت - لعبة كت
🎯 .سؤال - سؤال عشوائي
🎯 .تاريخ - معلومات تاريخية
🎯 .لعبه - لعبة عشوائية
🎯 .اكس_او - لعبة إكس أو
🎯 .احزر - لعبة التخمين
🎯 .عين - لعبة تخمين الشخصية من العين
🎯 .علم - لعبة تخمين العلم
🎯 .فكك - لعبة فك الكلمات
🎯 .تتريس - لعبة تتريس
🎯 .ثعبان - لعبة الثعبان
🎯 .خمن - لعبة التخمين

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

📌 *أو اضغط على الأزرار بالأسفل للعب مباشرة* 👇

${EMOJI} ${BOT_NAME}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──
${EMOJI} ░⚽░ ${EMOJI}`

    await conn.sendMessage(m.chat, { react: { text: '🎮', key: m.key } })

    // ─── تحضير الصورة ───
    const randomImage = getRandomImage()
    const media = await prepareWAMessageMedia(
        { image: { url: randomImage } },
        { upload: conn.waUploadToServer }
    )

    // ─── أزرار الألعاب ───
    const buttons = [
        {
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
                title: '🎮 العب الآن',
                sections: [{
                    title: '🎯 ألعاب تخمين',
                    highlight_label: 'ألعاب',
                    rows: [
                        { header: '🏛️', title: 'عاصمة', description: 'خمن العاصمة', id: '.عاصمه' },
                        { header: '😀', title: 'إيموجي', description: 'خمن الإيموجي', id: '.ايموجي' },
                        { header: '👁️', title: 'عين', description: 'خمن الشخصية من العين', id: '.عين' },
                        { header: '🚩', title: 'علم', description: 'خمن العلم', id: '.علم' },
                        { header: '🧩', title: 'فكك', description: 'فك الكلمات', id: '.فكك' },
                        { header: '❓', title: 'احزر', description: 'لعبة التخمين', id: '.احزر' }
                    ]
                }, {
                    title: '⚔️ ألعاب تفاعلية',
                    highlight_label: 'تفاعلية',
                    rows: [
                        { header: '⭕', title: 'إكس أو', description: 'لعبة X O', id: '.اكس_او' },
                        { header: '🎲', title: 'لعبة عشوائية', description: 'لعبة عشوائية', id: '.لعبه' },
                        { header: '🐍', title: 'ثعبان', description: 'لعبة الثعبان', id: '.ثعبان' },
                        { header: '🧱', title: 'تتريس', description: 'لعبة تتريس', id: '.تتريس' },
                        { header: '📝', title: 'سؤال', description: 'سؤال عشوائي', id: '.سؤال' },
                        { header: '📅', title: 'تاريخ', description: 'معلومة تاريخية', id: '.تاريخ' }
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
    console.error('[KYRILLOS/Games] Error:', e);
    await conn.sendMessage(m.chat, {
        text: `${EMOJI} ❌ حدث خطأ في تحميل قسم الألعاب`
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

handler.help = ['ق3']
handler.tags = ['main']
handler.command = ['ق3']

export default handler;