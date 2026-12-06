// plugins/q7-ai.js
// 🃏 KYRILLOS-MD - قائمة الذكاء الاصطناعي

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

🤖 أهـلاً بـك يـا: ${user}
⚡ مرحباً في قسم الذكاء الاصطناعي

──🍁──👑──🍁── ✧ ──🍁── ✧ ──🍁──👑──🍁──

──🍁── الـبـيـنـق: ${speed}ms
──🍁── الـتـشـغـيـل: ${await getUptime()}
──🍁── الـتـاريـخ: ${fecha}
──🍁── الـوقـت: ${hora}
──🍁── الـمـطـور: ${isOwner ? '👑 نعم' : '❌ لا'}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

🤖 *أوامر الذكاء الاصطناعي النصية:*
🧠 .DeepSeek - محادثة مع DeepSeek
🧠 .كابلود - محادثة مع كابلود
🧠 .كلود - محادثة مع كلود
🧠 .ai2 - محادثة مع الذكاء الاصطناعي
🧠 .توليد - توليد نص أو محتوى
🧠 .ذكاء - ذكاء اصطناعي عام
🧠 .تخيل - توليد صور بالذكاء
🧠 .ميدجورني - صور ميدجورني
🧠 .سورا - فيديو سورا
🧠 .تت - توليد نص
🧠 .ميتال_سلغ - ذكاء ميتال
🧠 .نانو - ذكاء نانو
🧠 .جيو - معلومات جغرافية

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

📌 *طريقة الاستخدام:*
اكتب الأمر متبوعاً بسؤالك
مثال: .ai2 [سؤالك]

📌 *أو اضغط على الأزرار بالأسفل* 👇

${EMOJI} ${BOT_NAME}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──
${EMOJI} ░⚽░ ${EMOJI}`

    await conn.sendMessage(m.chat, { react: { text: '🤖', key: m.key } })

    // ─── تحضير الصورة ───
    const randomImage = getRandomImage()
    const media = await prepareWAMessageMedia(
        { image: { url: randomImage } },
        { upload: conn.waUploadToServer }
    )

    // ─── أزرار الذكاء ───
    const buttons = [
        {
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
                title: '🤖 الذكاء الاصطناعي',
                sections: [{
                    title: '💬 محادثة',
                    highlight_label: 'محادثة',
                    rows: [
                        { header: '🧠', title: 'DeepSeek', description: 'محادثة DeepSeek', id: '.DeepSeek' },
                        { header: '☁️', title: 'كابلود', description: 'محادثة كابلود', id: '.كابلود' },
                        { header: '💭', title: 'كلود', description: 'محادثة كلود', id: '.كلود' },
                        { header: '🤖', title: 'AI عام', description: 'ذكاء اصطناعي', id: '.ai2' }
                    ]
                }, {
                    title: '🎨 توليد صور',
                    highlight_label: 'صور',
                    rows: [
                        { header: '🖼️', title: 'تخيل', description: 'توليد صور', id: '.تخيل' },
                        { header: '🎨', title: 'ميدجورني', description: 'صور ميدجورني', id: '.ميدجورني' },
                        { header: '🎬', title: 'سورا', description: 'فيديو سورا', id: '.سورا' }
                    ]
                }, {
                    title: '⚡ أدوات ذكاء',
                    highlight_label: 'أدوات',
                    rows: [
                        { header: '📝', title: 'توليد نص', description: 'توليد محتوى', id: '.توليد' },
                        { header: '🧠', title: 'ذكاء', description: 'ذكاء عام', id: '.ذكاء' },
                        { header: '🌍', title: 'جيو', description: 'معلومات جغرافية', id: '.جيو' },
                        { header: '⚙️', title: 'نانو', description: 'ذكاء نانو', id: '.نانو' }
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
    console.error('[KYRILLOS/AI] Error:', e);
    await conn.sendMessage(m.chat, {
        text: `${EMOJI} ❌ حدث خطأ في تحميل قسم الذكاء الاصطناعي`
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

handler.help = ['ق7']
handler.tags = ['main']
handler.command = ['ق7', 'الذكاء', 'ai2']

export default handler;