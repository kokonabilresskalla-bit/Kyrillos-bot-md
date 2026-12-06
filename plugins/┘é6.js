// plugins/ق6.js
// 🃏 KYRILLOS-MD - قائمة المانجا والأنمي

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

📚 أهـلاً بـك يـا: ${user}
⚡ مرحباً في قسم المانجا والأنمي

──🍁──👑──🍁── ✧ ──🍁── ✧ ──🍁──👑──🍁──

──🍁── الـبـيـنـق: ${speed}ms
──🍁── الـتـشـغـيـل: ${await getUptime()}
──🍁── الـتـاريـخ: ${fecha}
──🍁── الـوقـت: ${hora}
──🍁── الـمـطـور: ${isOwner ? '👑 نعم' : '❌ لا'}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

📚 *أوامر المانجا والأنمي النصية:*
🎌 .انمي - بحث عن أنمي
🎌 .مانجا_توك - قراءة مانجا
🎌 .مانهوا - قراءة مانهوا
🎌 .فصول_توك - عرض فصول مانجا
🎌 .فصل_توك - قراءة فصل محدد
🎌 .تحميل_فصل_توك - تحميل فصل
🎌 .معلومات_مانجا_توك - معلومات مانجا
🎌 .عرض_مانهوا - عرض مانهوا
🎌 .تحميل_فصل - تحميل فصل
🎌 .متوفر - التحقق من توفر مانجا
🎌 .بوست - صور أنمي

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

📌 *طريقة الاستخدام:*
اكتب الأمر واتبع التعليمات
مثال: .انمي [اسم الأنمي]

📌 *أو اضغط على الأزرار بالأسفل* 👇

${EMOJI} ${BOT_NAME}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──
${EMOJI} ░⚽░ ${EMOJI}`

    await conn.sendMessage(m.chat, { react: { text: '📚', key: m.key } })

    // ─── تحضير الصورة ───
    const randomImage = getRandomImage()
    const media = await prepareWAMessageMedia(
        { image: { url: randomImage } },
        { upload: conn.waUploadToServer }
    )

    // ─── أزرار المانجا ───
    const buttons = [
        {
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
                title: '📚 المانجا والأنمي',
                sections: [{
                    title: '🎌 أنمي',
                    highlight_label: 'أنمي',
                    rows: [
                        { header: '🔍', title: 'بحث أنمي', description: 'ابحث عن أنمي', id: '.انمي' },
                        { header: '🖼️', title: 'صور أنمي', description: 'صور أنمي عشوائية', id: '.بوست' },
                        { header: '🎨', title: 'تعديل أنمي', description: 'تعديل صور أنمي', id: '.ايديت_انمي' }
                    ]
                }, {
                    title: '📖 مانجا',
                    highlight_label: 'مانجا',
                    rows: [
                        { header: '📚', title: 'مانجا توك', description: 'قراءة مانجا', id: '.مانجا_توك' },
                        { header: '📄', title: 'فصول', description: 'عرض الفصول', id: '.فصول_توك' },
                        { header: '📥', title: 'تحميل فصل', description: 'تحميل فصل', id: '.تحميل_فصل_توك' },
                        { header: 'ℹ️', title: 'معلومات', description: 'معلومات المانجا', id: '.معلومات_مانجا_توك' }
                    ]
                }, {
                    title: '📕 مانهوا',
                    highlight_label: 'مانهوا',
                    rows: [
                        { header: '📖', title: 'مانهوا', description: 'قراءة مانهوا', id: '.مانهوا' },
                        { header: '👁️', title: 'عرض', description: 'عرض مانهوا', id: '.عرض_مانهوا' },
                        { header: '📥', title: 'تحميل', description: 'تحميل فصل', id: '.تحميل_فصل' },
                        { header: '✅', title: 'متوفر', description: 'تحقق من التوفر', id: '.متوفر' }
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
    console.error('[KYRILLOS/Manga] Error:', e);
    await conn.sendMessage(m.chat, {
        text: `${EMOJI} ❌ حدث خطأ في تحميل قسم المانجا والأنمي`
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

handler.help = ['ق6']
handler.tags = ['main']
handler.command = ['ق6']

export default handler;