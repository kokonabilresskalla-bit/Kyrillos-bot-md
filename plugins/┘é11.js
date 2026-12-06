// plugins/ق11.js
// 🃏 KYRILLOS-MD - قائمة المطور (للمطور فقط)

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

let handler = async (m, { conn, usedPrefix: _p, isROwner, isOwner }) => {
    // ✅ التحقق: إذا كان المستخدم ليس مطور → لا يحدث شيء
    if (!isROwner && !isOwner) {
        return;
    }

  try {
    let old = performance.now()
    let neww = performance.now()
    let speed = (neww - old).toFixed(4)

    const user = await conn.getName(m.sender)
    const senderNumber = m.sender.split('@')[0]
    const isDev = DEVELOPER_NUMBERS.includes(senderNumber)
    
    const fecha = new Date().toLocaleDateString('ar-SA', { 
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    })
    const hora = new Date().toLocaleTimeString('ar-SA')

    // ─── بناء النص مع الأوامر ───
    const menuText = `${EMOJI} ${BOT_NAME} ${EMOJI}
🍁── ✧ ──🍁
──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

👑 أهـلاً بـك يـا: ${user}
⚡ مرحباً في قسم المطورين

──🍁──👑──🍁── ✧ ──🍁── ✧ ──🍁──👑──🍁──

──🍁── الـبـيـنـق: ${speed}ms
──🍁── الـتـشـغـيـل: ${await getUptime()}
──🍁── الـتـاريـخ: ${fecha}
──🍁── الـوقـت: ${hora}
──🍁── الـمـطـور: 👑 نعم

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

⚙️ *أوامر المطور النصية:*
🔧 .بلوقن - إدارة البلوقن
🔧 .بلوقن لست - عرض البلوقن
🔧 .بلوقن عرض - عرض بلوقن محدد
🔧 .بلوقن حذف - حذف بلوقن
🔧 .بنج - اختبار سرعة البوت
🔧 .حظر_جروب - حظر مجموعة
🔧 .اطلع - الخروج من مجموعة
🔧 .اخر30 - آخر 30 رسالة
🔧 .كود - تنفيذ كود
🔧 .بصمه - بصمة الإصبع
🔧 .تنفيذ - تنفيذ أمر
🔧 .بوست - نشر رسالة
🔧 .اعاده - إعادة تشغيل
🔧 .لفل_اب - رفع المستوى
🔧 .سكربتي - معلومات السكربت
🔧 .هش - هشاشة
🔧 .ضيف-مطور - إضافة مطور
🔧 .ازالة-مطور - إزالة مطور

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──

📌 *أو اضغط على الأزرار بالأسفل* 👇

⚠️ *جميع الأوامر للمطور فقط*

${EMOJI} ${BOT_NAME}

──🍁──━━━━━━━━━━━━━━━━━━━━━━━──🍁──
${EMOJI} ░⚽░ ${EMOJI}`

    await conn.sendMessage(m.chat, { react: { text: '👑', key: m.key } })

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
                title: '👑 أوامر المطور',
                sections: [{
                    title: '🔧 تنفيذ مباشر',
                    highlight_label: 'مطور',
                    rows: [
                        { header: '⚡', title: 'بنج', description: 'اختبار سرعة البوت', id: '.بنج' },
                        { header: '📂', title: 'البلوقنات', description: 'عرض كل البلوقنات', id: '.بلوقن لست' },
                        { header: '💻', title: 'تنفيذ كود', description: 'تنفيذ كود برمجي', id: '.كود' },
                        { header: '👋', title: 'الخروج من المجموعة', description: 'مغادرة المجموعة', id: '.اطلع' },
                        { header: '📊', title: 'آخر 30 رسالة', description: 'عرض الرسائل', id: '.اخر30' },
                        { header: '📢', title: 'بوست', description: 'نشر رسالة', id: '.بوست' },
                        { header: '🔄', title: 'إعادة تشغيل', description: 'ريستارت البوت', id: '.اعاده' },
                        { header: '👑', title: 'إضافة مطور', description: 'ضيف مطور جديد', id: '.ضيف-مطور' },
                        { header: '🗑️', title: 'إزالة مطور', description: 'حذف مطور', id: '.ازالة-مطور' }
                    ]
                }, {
                    title: '🛡️ أدوات متقدمة',
                    highlight_label: 'أدوات',
                    rows: [
                        { header: '👣', title: 'بصمة', description: 'بصمة الإصبع', id: '.بصمه' },
                        { header: '📝', title: 'سكربتي', description: 'معلومات السكربت', id: '.سكربتي' },
                        { header: '📈', title: 'رفع مستوى', description: 'لفل اب', id: '.لفل_اب' },
                        { header: '💥', title: 'هش', description: 'هشاشة', id: '.هش' },
                        { header: '🔒', title: 'حظر مجموعة', description: 'حظر جروب', id: '.حظر_جروب' }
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
    console.error('[KYRILLOS/Developer] Error:', e);
    await conn.sendMessage(m.chat, {
        text: `${EMOJI} ❌ حدث خطأ في تحميل قسم المطور`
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

handler.help = ['ق11']
handler.tags = ['main']
handler.command = ['ق11']
handler.rowner = true;

export default handler;