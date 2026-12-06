// plugins/compliment.js
// 🍁 KYRILLOS-MD - رسائل مدح وتقدير

import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';

// ═══════════════════════════════════════
// 📌 معلومات البوت - يوغي يو
// ═══════════════════════════════════════
const EMOJI = '🍁';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';

// 🖼️ صور يوغي يو الافتراضية
const KYRILLOS_IMAGES = [
    'https://iili.io/onYxqaR.jpg',
    'https://iili.io/onYTzZP.jpg',
    'https://iili.io/onYIKep.jpg',
    'https://iili.io/onYzzHQ.jpg',
    'https://iili.io/onYxQtt.jpg'
];

function getRandomImage() {
    return KYRILLOS_IMAGES[Math.floor(Math.random() * KYRILLOS_IMAGES.length)];
}

// ═══════════════════════════════════════
// 💖 قائمة رسائل المدح والتقدير
// ═══════════════════════════════════════
const compliments = [
    "أنت مذهل كما أنت تماماً! لا تُغير شيئاً! ✨",
    "أنت تستحق كل النجاح الذي حققته. 🏆",
    "أنت مصدر إلهام حقيقي لي ولكل من حولك. 🌟",
    "أنت أقوى مما تتصور، وقادر على تجاوز أي تحد. 💪",
    "أنت تضيء القروب بأفكارك النيرة! 💡",
    "لديك حس فكاهة رائع! ضحكتك مُعدية. 😂",
    "أنت لطيف ومُراعٍ للغاية لمشاعر الآخرين. 🫂",
    "أنت صديق حقيقي يمكن الاعتماد عليه. 🤝",
    "إبداعك لا يعرف حدوداً! استمر في التألق. 🎨",
    "لديك قلب من ذهب، كرمك لا حدود له. 💛",
    "أنت ملك/ملكة التواضع والجمال الداخلي. 👑",
    "شخصيتك ثمينة كالماس ونادرة كاللؤلؤ. 💎",
    "وجودك في حياتنا كشروق الشمس يبعث الأمل. 🌅",
    "روحك جميلة كالفراشة وطيبة كالربيع. 🦋",
    "ذكاؤك حاد كالسيف وفطنتك نادرة. 🧠",
    "جمالك لا يقتصر على المظهر بل يشمل الروح. 🌹",
    "طاقتك الإيجابية تشحن من حولك بالحيوية. ⚡",
    "قلبك نقي كالحمام وطيب كالعبير. 🕊️",
    "دائمًا تصيب الهدف في آرائك ونصائحك. 🎯",
    "أنت قوس قزح يضفي ألواناً جميلة على حياتنا. 🌈",
    "قوتك في تحمل المصاعب تستحق الإعجاب. 🛡️",
    "صوتك نغم جميل يطرب الأسماع. 🎵",
    "عيناك تحكيان قصصاً من الجمال والسحر. 🌌",
    "حكمتك تتجاوز عمرك وخبرتك واضحة. 📚",
    "شغفك بالحياة مُعدٍ ويُحيي من حولك. 🔥",
    "أنت نجم ساطع في سماء هذا القروب. 💫",
    "شجاعتك في قول الحق تثير الإعجاب. 🦁",
    "عطاؤك لا ينضب وكرمك لا يعرف الحدود. 🌊",
    "براعتك في إسعاد الآخرين موهبة فذة. 🎭",
    "أنت الشمعة التي تضيء طريق من حولك. 🕯️",
    "رقتك وأناقتك تلفت الأنظار والإعجاب. 🌺",
    "توازنك بين العقل والقلب يُحتذى به. ⚖️",
    "طموحك يصل عنان السماء وهمتك عالية. 🦅",
    "ذوقك الرفيع يظهر في كل كبيرة وصغيرة. 🎨",
    "حنانك وعطفك يشفان القلوب المريضة. 💖",
    "دقة مواعيدك والتزامك يستحقان الثناء. 🛎️",
    "نموك وتطورك المستمر يبعث على الفخر. 🌱",
    "رقتك في التعامل تكسبك قلوب الجميع. 🎻",
    "بطولتك في مواجهة التحديات ملهمة. 🦸",
    "أفكارك المبتكرة تفتح آفاقاً جديدة. 💡",
    "سلامك الداخلي ينعكس على من حولك. 🕊️",
    "تركيزك في تحقيق أهدافك يستحق الإشادة. 🎯",
    "بداياتك متواضعة لكن مستقبلك مشرق. 🌄",
    "تحولك الإيجابي يثير الإعجاب والدهشة. 🦋",
    "قيمك الأصيلة تجعلك كنزاً ثميناً. 💎",
    "نورك الداخلي يضيء حتى في أحلك الأوقات. 🌟",
    "قيادتك الطبيعية تظهر في أصعب المواقف. 🦁",
    "تناغمك بين القوة واللطف يجذب الجميع. 🎨",
    "تأثيرك الإيجابي يستمر حتى بعد رحيلك. 💫"
];

// ─── دالة إرسال رسالة المدح مع أزرار ───
async function sendCompliment(conn, chatId, targetUser, complimentText, quoted) {
    try {
        const randomImage = getRandomImage();
        const media = await prepareWAMessageMedia(
            { image: { url: randomImage } },
            { upload: conn.waUploadToServer }
        );

        const header = `${EMOJI} ${BOT_NAME} ${EMOJI}
🍁── ✧ ──🍁
🍁━━━━━━━━━━━━━━━━━━━━━━━🍁`

        const footer = `
🍁━━━━━━━━━━━━━━━━━━━━━━━🍁
${EMOJI} ░⚽░ ${EMOJI}`

        const fullText = `${header}

💖 *رسالة مدح وتقدير*

@${targetUser.split('@')[0]} ${complimentText}
${footer}`;

        const buttons = [
            {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: '💖 مدح آخر',
                    id: '.مدح'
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
            body: { text: fullText },
            footer: { text: `${EMOJI} ${BOT_NAME}` },
            header: {
                hasMediaAttachment: true,
                imageMessage: media.imageMessage
            },
            nativeFlowMessage: { buttons },
            contextInfo: {
                mentionedJid: [targetUser],
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: CHANNEL_JID,
                    serverMessageId: '',
                    newsletterName: CHANNEL_NAME
                }
            }
        };

        const msg = generateWAMessageFromContent(
            chatId,
            {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
                    }
                }
            },
            { userJid: conn.user.jid, quoted: quoted }
        );

        await conn.relayMessage(chatId, msg.message, {
            messageId: msg.key.id
        });

    } catch (error) {
        console.error('[Compliment] Error:', error);
        // طريقة احتياطية
        await conn.sendMessage(chatId, { 
            text: `@${targetUser.split('@')[0]} ${complimentText}`,
            mentions: [targetUser]
        }, { quoted: quoted });
    }
}

// ⭐ أمر المدح
let handler = async (m, { conn, text }) => {
    try {
        // ─── إرسال ردة فعل ───
        await conn.sendMessage(m.chat, { 
            react: { text: '💖', key: m.key } 
        });

        let targetUser = null;

        // ─── البحث عن المستخدم المطلوب ───
        if (m.mentionedJid && m.mentionedJid.length > 0) {
            targetUser = m.mentionedJid[0];
        } else if (m.quoted && m.quoted.sender) {
            targetUser = m.quoted.sender;
        } else if (text) {
            // محاولة استخراج رقم من النص
            const number = text.replace(/[^0-9]/g, '');
            if (number.length > 5) {
                targetUser = number + '@s.whatsapp.net';
            }
        }

        if (!targetUser) {
            await conn.sendMessage(m.chat, { 
                text: `${EMOJI} ❌ *استخدام خاطئ!*

📌 *الاستخدام الصحيح:*
• .مدح @منشن
• .مدح (رد على رسالة شخص)
• .مدح 201XXXXXXXXX

🍁━━━━━━━━━━━━━━━━━━━━━━━🍁
📝 *مثال:* .مدح @المستخدم`
            }, { quoted: m });
            return;
        }

        // ─── اختيار رسالة مدح عشوائية ───
        const randomIndex = Math.floor(Math.random() * compliments.length);
        const complimentText = compliments[randomIndex];

        // ─── إرسال المدح مع الأزرار ───
        await sendCompliment(conn, m.chat, targetUser, complimentText, m);

    } catch (error) {
        console.error('❌ خطأ في أمر المدح:', error);
        await conn.sendMessage(m.chat, { 
            text: `${EMOJI} ❌ حدث خطأ في إرسال رسالة المدح`
        }, { quoted: m });
    }
};

handler.help = ['مدح'];
handler.tags = ['fun'];
handler.command = /^(مدح| compliment|madah|compliment|اطري|امدح)$/i;

export default handler;