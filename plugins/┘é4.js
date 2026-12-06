// plugins/q4-download.js
// 🃏 KYRILLOS-MD - قائمة التحميلات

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
──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

📥 أهـلاً بـك يـا: ${user}
⚡ مرحباً في قسم التحميلات

──🍁──👑──🍁── ✧ ──🍁── ✧ ──🍁──👑──🍁──

──🍁── الـبـيـنـق: ${speed}ms
──🍁── الـتـشـغـيـل: ${await getUptime()}
──🍁── الـتـاريـخ: ${fecha}
──🍁── الـوقـت: ${hora}
──🍁── الـمـطـور: ${isOwner ? '👑 نعم' : '❌ لا'}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

📥 *أوامر التحميل النصية:*
⬇️ .apk - تحميل تطبيقات APK
⬇️ .انستا - تحميل من انستغرام
⬇️ .فيسبوك - تحميل من فيسبوك
⬇️ .تيكتوك - تحميل من تيك توك
⬇️ .بينترست - تحميل من بينترست
⬇️ .ميديا_فاير - تحميل من ميديا فاير
⬇️ .جيتهاب - تحميل من جيت هاب
⬇️ .ايديت - تحميل فيديو مع تعديل
⬇️ .يوتيوب - تحميل من يوتيوب
⬇️ .سبوتيفاي - تحميل من سبوتيفاي
⬇️ .صوت - تحميل صوت
⬇️ .اغنيه - تحميل أغنية
⬇️ .تيرابوكس - تحميل من تيرابوكس
⬇️ .تطبيق - تحميل تطبيق

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

📌 *طريقة الاستخدام:*
أرسل الأمر مع الرابط أو اسم الملف
مثال: .يوتيوب [رابط الفيديو]

📌 *أو اضغط على الأزرار بالأسفل* 👇

${EMOJI} ${BOT_NAME}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──
${EMOJI} ░⚽░ ${EMOJI}`

    await conn.sendMessage(m.chat, { react: { text: '📥', key: m.key } })

    // ─── تحضير الصورة ───
    const randomImage = getRandomImage()
    const media = await prepareWAMessageMedia(
        { image: { url: randomImage } },
        { upload: conn.waUploadToServer }
    )

    // ─── أزرار التحميل ───
    const buttons = [
        {
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
                title: '📥 التحميلات',
                sections: [{
                    title: '⬇️ تحميل مباشر',
                    highlight_label: 'تحميل',
                    rows: [
                        { header: '📱', title: 'تطبيق APK', description: 'تحميل تطبيق', id: '.apk' },
                        { header: '📸', title: 'انستغرام', description: 'تحميل من انستا', id: '.انستا' },
                        { header: '🎵', title: 'تيك توك', description: 'تحميل من تيك توك', id: '.تيكتوك' },
                        { header: '📺', title: 'يوتيوب', description: 'تحميل من يوتيوب', id: '.يوتيوب' },
                        { header: '🎶', title: 'سبوتيفاي', description: 'تحميل من سبوتيفاي', id: '.سبوتيفاي' },
                        { header: '🎤', title: 'أغنية', description: 'تحميل أغنية', id: '.اغنيه' }
                    ]
                }, {
                    title: '📦 مصادر أخرى',
                    highlight_label: 'مصادر',
                    rows: [
                        { header: '📘', title: 'فيسبوك', description: 'تحميل من فيسبوك', id: '.فيسبوك' },
                        { header: '📌', title: 'بينترست', description: 'تحميل من بينترست', id: '.بينترست' },
                        { header: '☁️', title: 'ميديا فاير', description: 'تحميل من ميديا فاير', id: '.ميديا_فاير' },
                        { header: '💻', title: 'جيت هاب', description: 'تحميل من جيت هاب', id: '.جيتهاب' },
                        { header: '📦', title: 'تيرابوكس', description: 'تحميل من تيرابوكس', id: '.تيرابوكس' },
                        { header: '🔊', title: 'صوت', description: 'تحميل صوت', id: '.صوت' }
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
    console.error('[KYRILLOS/Download] Error:', e);
    await conn.sendMessage(m.chat, {
        text: `${EMOJI} ❌ حدث خطأ في تحميل قسم التحميلات`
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

handler.help = ['ق4']
handler.tags = ['main']
handler.command = ['ق4']

export default handler;