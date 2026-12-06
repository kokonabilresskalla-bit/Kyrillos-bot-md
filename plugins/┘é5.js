// plugins/q5-tools.js
// 🃏 KYRILLOS-MD - قائمة الأدوات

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

    // ─── بناء النص ───
    const menuText = `${EMOJI} ${BOT_NAME} ${EMOJI}
🍁── ✧ ──🍁
──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

🛠️ أهـلاً بـك يـا: ${user}
⚡ مرحباً في قسم الأدوات

──🍁──👑──🍁── ✧ ──🍁── ✧ ──🍁──👑──🍁──

──🍁── الـبـيـنـق: ${speed}ms
──🍁── الـتـشـغـيـل: ${await getUptime()}
──🍁── الـتـاريـخ: ${fecha}
──🍁── الـوقـت: ${hora}
──🍁── الـمـطـور: ${isOwner ? '👑 نعم' : '❌ لا'}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

🛠️ *أوامر الأدوات النصية:*
🔧 .كشف - كشف معلومات
🔧 .تحسين - تحسين الصور
🔧 .رفع - رفع ملف
🔧 .رابط - اختصار رابط
🔧 .سكرين - لقطة شاشة
🔧 .لفيديو - تحويل إلى فيديو
🔧 .لصوره - تحويل إلى صورة
🔧 .لصوت - تحويل إلى صوت
🔧 .لكرتون - تحويل إلى كرتون
🔧 .ارسم - رسم بالذكاء
🔧 .اختصار - اختصار نص
🔧 .ترجم - ترجمة النصوص
🔧 .حلل - تحليل النصوص

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

📌 *طريقة الاستخدام:*
اكتب اسم الأداة واتبع التعليمات
مثال: .ترجم [النص]

📌 *أو اضغط على الأزرار بالأسفل* 👇

${EMOJI} ${BOT_NAME}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──
${EMOJI} ░⚽░ ${EMOJI}`

    await conn.sendMessage(m.chat, { react: { text: '🛠️', key: m.key } })

    // ─── تحضير الصورة ───
    const randomImage = getRandomImage()
    const media = await prepareWAMessageMedia(
        { image: { url: randomImage } },
        { upload: conn.waUploadToServer }
    )

    // ─── أزرار الأدوات ───
    const buttons = [
        {
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
                title: '🛠️ الأدوات',
                sections: [{
                    title: '🔧 أدوات مباشرة',
                    highlight_label: 'أدوات',
                    rows: [
                        { header: '🔍', title: 'كشف', description: 'كشف معلومات', id: '.كشف' },
                        { header: '🖼️', title: 'تحسين الصور', description: 'تحسين جودة الصورة', id: '.تحسين' },
                        { header: '📸', title: 'سكرين شوت', description: 'لقطة شاشة', id: '.سكرين' },
                        { header: '🎨', title: 'رسم', description: 'رسم بالذكاء', id: '.ارسم' },
                        { header: '📝', title: 'ترجمة', description: 'ترجمة النصوص', id: '.ترجم' },
                        { header: '🔗', title: 'اختصار رابط', description: 'اختصار الروابط', id: '.رابط' }
                    ]
                }, {
                    title: '🔄 تحويلات',
                    highlight_label: 'تحويل',
                    rows: [
                        { header: '🎬', title: 'إلى فيديو', description: 'تحويل إلى فيديو', id: '.لفيديو' },
                        { header: '🖼️', title: 'إلى صورة', description: 'تحويل إلى صورة', id: '.لصوره' },
                        { header: '🔊', title: 'إلى صوت', description: 'تحويل إلى صوت', id: '.لصوت' },
                        { header: '🎨', title: 'إلى كرتون', description: 'تحويل إلى كرتون', id: '.لكرتون' },
                        { header: '📝', title: 'اختصار نص', description: 'اختصار النصوص', id: '.اختصار' },
                        { header: '🔬', title: 'تحليل', description: 'تحليل النصوص', id: '.حلل' }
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
    console.error('[KYRILLOS/Tools] Error:', e);
    await conn.sendMessage(m.chat, {
        text: `${EMOJI} ❌ حدث خطأ في تحميل قسم الأدوات`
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

handler.help = ['ق5']
handler.tags = ['main']
handler.command = ['ق5']

export default handler;