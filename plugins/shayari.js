// plugins/shayari.js
// 🃏 KYRILLOS-MD - الشعر العربي

import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';

// ═══════════════════════════════════════
// 📌 معلومات البوت - يوغي يو
// ═══════════════════════════════════════
const EMOJI = '🃏';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';

// 🖼️ صور يوغي يو الافتراضية
const YUGIOH_IMAGES = [
    'https://files.catbox.moe/7nxvd2.jfif',
    'https://iili.io/onYTzZP.jpg',
    'https://iili.io/onYIKep.jpg',
    'https://iili.io/onYzzHQ.jpg',
    'https://iili.io/onYxQtt.jpg'
];

function getRandomImage() {
    return YUGIOH_IMAGES[Math.floor(Math.random() * YUGIOH_IMAGES.length)];
}

// ─── قاعدة بيانات الشعر العربي ───
const arabicPoetry = [
    // المتنبي
    "على قدرِ أهلِ العزمِ تأتي العزائمُ، وتأتي على قدرِ الكرامِ مكارمُ. وتكبرُ في عينِ الصغيرِ صغارُها، وتصغرُ في عينِ العظيمِ العظائمُ.",
    "الخيلُ والليلُ والبيداءُ تعرفُني، والسيفُ والرمحُ والقرطاسُ والقلمُ.",
    "إذا غامرت في شرف مروم، فلا تقنع بما دون النجوم. فطعم الموت في أمر حقير، كطعم الموت في أمر عظيم.",
    "وإذا أتتك مذمتي من ناقصٍ، فهي الشهادةُ لي بأني كاملُ. ما كل ما يتمنى المرء يدركه، تجري الرياح بما لا تشتهي السفن.",
    "أنا الذي نظر الأعمى إلى أدبي، وأسمعت كلماتي من به صمم.",
    
    // نزار قباني
    "ماذا أقول له لو جاء يسألني، إن كنت أكرهه، أو كنت أهواه؟",
    "أشهد أن لا امرأة، أتقنت اللعبة إلا أنت، واحتلت هضاب الروح والعينين والقلب.",
    "وعدتكِ أن لا أعود... وعُدْتُ، وأن لا أموت اشتياقاً... ومُتُّ. وعدتكِ أن لا أقول بعينيكِ شعراً... وقلتُ.",
    "يا ست الحبايب يا أمي، يا أغلى من روحي ودمي.",
    "دمشق، يا لؤلؤة على طبق من ذهب. من أين آتيها، وكيف أسافر؟",
    
    // الشعر الجاهلي
    "قفا نبكِ من ذكرى حبيب ومنزلِ، بسقطِ اللوى بينَ الدخولِ فحوملِ. - امرؤ القيس",
    "هل غادر الشُعراءُ من مُتَرَدَّمِ، أم هل عرفت الدارَ بعدَ توهُّمِ. - عنترة بن شداد",
    "وإنِّي لأُمْضي الهَمَّ عندَ احتِضارِهِ، بناجٍ عليهِ الصَّيْعَرِيَّةُ مُكْدَمِ. - طرفة بن العبد",
    
    // الأندلسي
    "أضْحَى التَّنائي بَديلاً منْ تَدانِينَا، ونابَ عنْ طيبِ لُقْيانَا تجافِينَا. - ابن زيدون",
    "يا أهل الأندلس، لله دركم! ماؤكم وناركم لا يجتمعان! - ابن خفاجة",
    
    // الصوفي
    "أُحبُّكَ حُبَّينِ: حُبَّ الهَوى، وَحُبّاً لأَنَّكَ أَهلٌ لذاك. - رابعة العدوية",
    
    // الحديث
    "على هذه الأرض ما يستحق الحياة: تردد أبريل، رائحة الخبز في الفجر. - محمود درويش",
    
    // رومانسي
    "عيناكِ بحرٌ من دفءٍ وحنان، تسبح فيهِ أحلامي وأشجان، وقلبي يرفُّ كالعصفورِ الحيران، بين شفتيكِ يا حبيبي يا عنوان.",
    "يا قمرًا يسكن عينيكِ، ونجمًا في سماكِ يلمع، قلبي لكِ ينبض ويخشع، وحبي لكِ لا يتجزع.",
    "في عينيكِ وجدتُ وطني، وعلى شفتيكِ صليتُ وابتهلت، وأنتِ يا من بجمالكِ ملكتِ، كل الكون في عينيكِ ذاب واحترق.",
    
    // مدح
    "أنت يا من بطلتكِ تشرق كالشمس في الظلام، وتضيء الدنيا بابتسامةٍ تزيل الآلام، لكِ في قلبي مكانٌ لا يُقاس بالأيام.",
    "يا من بجودكِ تسبق السحاب، وبكرمكِ تضيء الظلام، أنت النور في كل باب، والعطاء بلا انقطاع أو انحسام.",
    
    // حزن
    "يا قلبُ كم تحملتِ من جراح، ويا روحُ كم عانيتِ من أشجان، والدمعُ يسيل كالنهر الجاري، على خدودٍ أنهكها الزمان.",
    "في ليلٍ طويلٍ والهموم تُحيط، والأحلام تتهاوى كالزجاج المكسور، أبحث عن بصيص أملٍ في الظلام، ولكن قلبي تعب من الانتظار.",
    "كم مرةٍ ضحكتُ وأنا أبكي داخليًا، وكم مرةٍ قلتُ 'بخير' وأنا أحترق، الحياةُ سلسلة من الآلام، نعيشها بصمتٍ ونموت في صمت.",
    
    // وطني
    "بلادي يا أرض الأجداد، يا منبع العز والشموخ، لكِ في قلبي مكانٌ لا يُضاهى، ولكِ في روحي وفاءٌ لا ينتهي.",
    "بالروح بالدم نفديكِ يا وطن، وبكل غالٍ ونفيس نحميكِ، فأنتِ الشموخ والعزة، وأنتِ الكبرياء والرفعة.",
    
    // حكمة
    "الحياة بحرٌ من الدروس، من لا يتعلم من أمواجها، يغرق في ظلام الجهل، وينسى نور المعرفة.",
    "الصبر مفتاح كل فرج، واليأس باب كل هزيمة، فاصبر قليلاً تنجلي الغيوم، وتشرق شمس النجاح.",
    "الوقت كالسيف إن لم تقطعه قطعك، والعمر كنهر جارٍ لا يعود، فاغتنم لحظاتك قبل فواتها، وابنِ مستقبلك بحكمة وإصرار.",
    
    // صداقة
    "يا صديقي يا من في الظلام تكون نوراً، وفي الشدة تكون سنداً، أنت كنز الحياة الحقيقي، ونعمة من الله لا تعوض.",
    "كم من ذكريات جميلة جمعتنا، وكم من ضحكاتٍ ودمعٍ شاركناه، أنت الأخ الذي لم تلده أمي، ولكن القلب اختاره بعناية.",
    
    // يوغي يو
    "يا يوغي، ملك اللعبة، وقاهر الظلام، في عينيكِ حكمة الأزمان، وفي قلبكِ شجاعة الأبطال.",
    "بطاقات القدر في يديكِ تتجلى، ومبارزات الروح في ميدانكِ تتحلى، يا من تغلبت على الشر بصدق الإيمان، ورفعت راية الخير في كل مكان.",
    "في ساحة المعركة، وقفتَ كالأسد الجريح، تتحدى الظلام بصبرٍ وشجاعة، وتنشر النور في قلوب الجميع.",
    "يا يوغي، يا سيد اللعبة، يا من علمتنا أن الخير ينتصر، وأن الإرادة القوية تصنع المعجزات، وأن القلب النقي هو السلاح الأقوى.",
    "قوة البطاقات تنبع من القلب، كما تنبع القوة الحقيقية من الإيمان، يا يوغي، يا معلمنا في فن المواجهة والصبر في كل زمان."
];

// ─── دالة جلب قصيدة عشوائية ───
function getRandomPoem() {
    const randomIndex = Math.floor(Math.random() * arabicPoetry.length);
    return arabicPoetry[randomIndex];
}

// ─── دالة إرسال القصيدة مع زر نسخ ───
async function sendPoem(conn, chatId, text, quoted) {
    try {
        const randomImage = getRandomImage();
        const media = await prepareWAMessageMedia(
            { image: { url: randomImage } },
            { upload: conn.waUploadToServer }
        );

        const buttons = [
            {
                name: 'cta_copy',
                buttonParamsJson: JSON.stringify({
                    display_text: '📋 نسخ القصيدة',
                    id: 'copy_poem',
                    copy_code: text
                })
            },
            {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: '🔄 قصيدة أخرى',
                    id: '.شعر'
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
            body: { text: text },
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

    } catch (e) {
        console.error('[Poem] Error:', e);
        await conn.sendMessage(chatId, { text: text }, { quoted: quoted });
    }
}

// ─── الأمر الرئيسي ───
let handler = async (m, { conn }) => {
    try {
        await conn.sendMessage(m.chat, { react: { text: '📜', key: m.key } });

        // ─── جلب قصيدة عشوائية ───
        const poem = getRandomPoem();

        const resultText = `${EMOJI} ${BOT_NAME} ${EMOJI}
🍁── ✧ ──🍁
🃏━━━━━━━━━━━━━━━━━━━━━━━🃏

📜 *قصيدة عشوائية من مكتبة الشعر العربي*

🃏━━━━━━━━━━━━━━━━━━━━━━━🃏

${poem}

🃏━━━━━━━━━━━━━━━━━━━━━━━🃏
${EMOJI} ░⚽░ ${EMOJI}`;

        await sendPoem(conn, m.chat, resultText, m);
        await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

    } catch (error) {
        console.error('❌ خطأ في أمر الشعر:', error);
        await conn.sendMessage(m.chat, {
            text: `${EMOJI} ❌ حدث خطأ في جلب القصيدة`
        }, { quoted: m });
    }
};

handler.help = ['شعر'];
handler.tags = ['fun'];
handler.command = /^(شعر|shayari)$/i;

export default handler;