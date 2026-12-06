// plugins/q9-images.js
// 🃏 KYRILLOS-MD - قائمة الصور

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

🖼️ أهـلاً بـك يـا: ${user}
⚡ مرحباً في قسم الصور

──🍁──👑──🍁── ✧ ──🍁── ✧ ──🍁──👑──🍁──

──🍁── الـبـيـنـق: ${speed}ms
──🍁── الـتـشـغـيـل: ${await getUptime()}
──🍁── الـتـاريـخ: ${fecha}
──🍁── الـوقـت: ${hora}
──🍁── الـمـطـور: ${isOwner ? '👑 نعم' : '❌ لا'}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

🖼️ *أوامر الصور النصية:*
🎨 .اتش_دي - صور عالية الجودة
🎨 .بينتريست - صور من بينتريست
🎨 .صوره - صور عشوائية
🎨 .خلفيه - خلفيات
🎨 .خلفيات - خلفيات متعددة
🎨 .ايديت - تعديل الصور
🎨 .ايديت_كوره - تعديل صور كرة القدم
🎨 .ايديت_سيارات - تعديل صور السيارات
🎨 .ايديت_انمي - تعديل صور الأنمي
🎨 .كابيلز - صور كابيلز
🎨 .تطقيم - تطقيم الصور
🎨 .بحث_صور - بحث عن صور
🎨 .ارسم - رسم بالذكاء

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

📌 *أو اضغط على الأزرار بالأسفل* 👇

${EMOJI} ${BOT_NAME}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──
${EMOJI} ░⚽░ ${EMOJI}`

    await conn.sendMessage(m.chat, { react: { text: '🖼️', key: m.key } })

    // ─── تحضير الصورة ───
    const randomImage = getRandomImage()
    const media = await prepareWAMessageMedia(
        { image: { url: randomImage } },
        { upload: conn.waUploadToServer }
    )

    // ─── أزرار الصور ───
    const buttons = [
        {
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
                title: '🖼️ الصور',
                sections: [{
                    title: '🎨 صور عامة',
                    highlight_label: 'صور',
                    rows: [
                        { header: '🖼️', title: 'صورة عشوائية', description: 'صورة عشوائية', id: '.صوره' },
                        { header: '🔍', title: 'بحث صور', description: 'ابحث عن صور', id: '.بحث_صور' },
                        { header: '📌', title: 'بينتريست', description: 'صور بينتريست', id: '.بينتريست' },
                        { header: '🖥️', title: 'خلفيات', description: 'خلفيات متعددة', id: '.خلفيات' },
                        { header: '✨', title: 'HD عالي الجودة', description: 'صور HD', id: '.اتش_دي' },
                        { header: '🎨', title: 'رسم', description: 'رسم بالذكاء', id: '.ارسم' }
                    ]
                }, {
                    title: '🎭 تعديلات',
                    highlight_label: 'تعديل',
                    rows: [
                        { header: '✏️', title: 'تعديل صور', description: 'تعديل الصور', id: '.ايديت' },
                        { header: '⚽', title: 'تعديل كورة', description: 'صور كرة القدم', id: '.ايديت_كوره' },
                        { header: '🚗', title: 'تعديل سيارات', description: 'صور السيارات', id: '.ايديت_سيارات' },
                        { header: '🎌', title: 'تعديل أنمي', description: 'صور الأنمي', id: '.ايديت_انمي' },
                        { header: '👥', title: 'كابيلز', description: 'صور كابيلز', id: '.كابيلز' },
                        { header: '🎭', title: 'تطقيم', description: 'تطقيم الصور', id: '.تطقيم' }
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
    console.error('[KYRILLOS/Images] Error:', e);
    await conn.sendMessage(m.chat, {
        text: `${EMOJI} ❌ حدث خطأ في تحميل قسم الصور`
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

handler.help = ['ق9']
handler.tags = ['main']
handler.command = ['ق9', 'images', 'صور']

export default handler;