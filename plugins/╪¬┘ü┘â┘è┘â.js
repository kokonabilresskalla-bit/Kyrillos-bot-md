// plugins/tfk.js
// KYRILLOS-MD - لعبة تفكيك الكلمات

import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';

const EMOJI = '⛩️';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_LINK = (global.channel || '');

// ────────────────[قائمة الأسئلة]────────────────
const QUESTIONS = [
    { "question": "ويليام", "response": "و ي ل ي ا م" },
    { "question": "نامي", "response": "ن ا م ي" },
    { "question": "لوفي", "response": "ل و ف ي" },
    { "question": "ايرين", "response": "ا ي ر ي ن" },
    { "question": "استا", "response": "ا س ت ا" },
    { "question": "همتارو", "response": "ه م ت ا ر و" },
    { "question": "الويفيا", "response": "ا ل و ي ف ي ا" },
    { "question": "نويل", "response": "ن و ي ل" },
    { "question": "رايلي", "response": "ر ا ي ل ي" },
    { "question": "ال", "response": "ا ل" },
    { "question": "لاو", "response": "ل ا و" },
    { "question": "مادارا", "response": "م ا د ا ر ا" },
    { "question": "يوريتشي", "response": "ي و ر ي ت ش ي" },
    { "question": "ايتاتشي", "response": "ا ي ت ا ت ش ي" },
    { "question": "توبي", "response": "ت و ب ي" },
    { "question": "نوبارا", "response": "ن و ب ا ر ا" },
    { "question": "ليفاي", "response": "ل ي ف ا ي" },
    { "question": "هاشيراما", "response": "ه ا ش ي ر ا م ا" },
    { "question": "بوروتو", "response": "ب و ر و ت و" },
    { "question": "يوسوب", "response": "ي و س و ب" },
    { "question": "ريم", "response": "ر ي م" },
    { "question": "اوتشيها شيسوي", "response": "ا و ت ش ي ه ا ش ي س و ي" },
    { "question": "كيد", "response": "ك ي د" },
    { "question": "ميكاسا", "response": "م ي ك ا س ا" },
    { "question": "دانزو", "response": "د ا ن ز و" },
    { "question": "وينغ", "response": "و ي ن غ" },
    { "question": "تينشيهان", "response": "ت ي ن ش ي ه ا ن" },
    { "question": "بيكوهان", "response": "ب ي ك و ه ا ن" },
    { "question": "كازيكاجي", "response": "ك ا ز ي ك ا ج ي" },
    { "question": "جيرايا", "response": "ج ي ر ا ي ا" },
    { "question": "كوكومي", "response": "ك و ك و م ي" },
    { "question": "غيو", "response": "غ ي و" },
    { "question": "تشيو", "response": "ت ش ي و" },
    { "question": "ساسوري", "response": "س ا س و ر ي" },
    { "question": "نيزوكو", "response": "ن ي ز و ك و" },
    { "question": "ميدوريا", "response": "م ي د و ر ي ا" },
    { "question": "نيجي", "response": "ن ي ج ي" },
    { "question": "ليزا", "response": "ل ي ز ا" },
    { "question": "كاغويا", "response": "ك ا غ و ي ا" },
    { "question": "هينا", "response": "ه ي ن ا" },
    { "question": "الوكا", "response": "ا ل و ك ا" },
    { "question": "هيناتا", "response": "ه ي ن ا ت ا" },
    { "question": "زينتسو", "response": "ز ي ن ت س و" },
    { "question": "رينغوكو", "response": "ر ي ن غ و ك و" },
    { "question": "كورتا", "response": "ك و ر ت ا" },
    { "question": "هيسوكا", "response": "ه ي س و ك ا" },
    { "question": "انوس", "response": "ا ن و س" },
    { "question": "بياكوغان", "response": "ب ي ا ك و غ ا ن" },
    { "question": "شوكو", "response": "ش و ك و" },
    { "question": "ديكو", "response": "د ي ك و" },
    { "question": "يامي", "response": "ي ا م ي" },
    { "question": "فانجانس", "response": "ف ا ن ج ا ن س" },
    { "question": "يوليوس", "response": "ي و ل ي و س" },
    { "question": "تسوموغو", "response": "ت س و م و غ و" },
    { "question": "نانامي", "response": "ن ا ن ا م ي" },
    { "question": "ايزن", "response": "ا ي ز ن" },
    { "question": "زاراكي", "response": "ز ا ر ا ك ي" },
    { "question": "اوراهارا", "response": "ا و ر ا ه ا ر ا" },
    { "question": "اينوي", "response": "ا ي ن و ي" },
    { "question": "غوهان", "response": "غ و ه ا ن" },
    { "question": "كيريلين", "response": "ك ي ر ي ل ي ن" },
    { "question": "هيناتسورو", "response": "ه ي ن ا ت س و ر و" },
    { "question": "ر ي ت ش ي ل", "response": "ر ي ت ش ي ل" }
];

// ────────────────[إعدادات اللعبة]────────────────
const TOTAL_ROUNDS = 10;
const WORD_TIMEOUT = 20000; // 20 ثانية

// ────────────────[دالة خلط المصفوفة]────────────────
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// ────────────────[دالة إرسال رسالة مع أزرار]────────────────
async function sendInteractiveMessage(conn, chatId, text, buttons, quoted) {
    const interactiveMessage = {
        body: { text: text },
        footer: { text: `${EMOJI} ${BOT_NAME}` },
        header: {
            hasMediaAttachment: false,
            title: '🔨 تفكيك'
        },
        nativeFlowMessage: { buttons }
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
}

// ────────────────[الأمر الرئيسي]────────────────
const handler = async (m, { conn }) => {
    const chatId = m.chat;
    
    // التحقق من وجود لعبة نشطة
    if (global.tfkGame?.[chatId]) {
        await conn.sendMessage(chatId, {
            text: `${EMOJI} ❌ *هناك لعبة نشطة!*\n📌 استخدم .استسلم لإنهاء اللعبة`
        });
        return;
    }

    // اختيار 10 أسئلة عشوائية
    let selectedQuestions = [];
    const shuffledData = shuffleArray([...QUESTIONS]);
    for (let i = 0; i < Math.min(TOTAL_ROUNDS, shuffledData.length); i++) {
        selectedQuestions.push(shuffledData[i]);
    }

    // حفظ بيانات اللعبة
    if (!global.tfkGame) global.tfkGame = {};
    if (!global.tfkScores) global.tfkScores = {};
    
    global.tfkGame[chatId] = {
        questions: selectedQuestions,
        currentIndex: 0,
        answer: null,
        timeout: null,
        isActive: true,
        waitingForAnswer: false
    };
    
    if (!global.tfkScores[chatId]) global.tfkScores[chatId] = {};

    // بناء الأزرار
    const buttons = [
        {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({
                display_text: '🏳️ استسلم',
                id: '.استسلم'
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

    // رسالة البداية
    await sendInteractiveMessage(conn, chatId,
        `${EMOJI} 🎮 *تفكيك الكلمات*\n⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️\n📝 10 كلمات - أسرع واحد يفك يكسب نقطة!`,
        buttons,
        m
    );

    // بدء إرسال الأسئلة
    setTimeout(() => {
        sendNextQuestion(conn, chatId);
    }, 2000);
};

// ────────────────[دالة إرسال السؤال التالي]────────────────
async function sendNextQuestion(conn, chatId) {
    const game = global.tfkGame?.[chatId];
    if (!game || !game.isActive) return;
    
    if (game.currentIndex >= game.questions.length) {
        await endGame(conn, chatId);
        return;
    }

    const question = game.questions[game.currentIndex];
    game.answer = question.response;
    game.waitingForAnswer = true;

    // بناء الأزرار
    const buttons = [
        {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({
                display_text: '🏳️ استسلم',
                id: '.استسلم'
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

    // إرسال الكلمة فقط
    await sendInteractiveMessage(conn, chatId,
        `🔨 *${question.question}*`,
        buttons
    );

    // تعيين مؤقت للسؤال
    clearTimeout(game.timeout);
    game.timeout = setTimeout(async () => {
        if (!game.isActive) return;
        if (game.waitingForAnswer) {
            game.waitingForAnswer = false;
            game.currentIndex++;
            
            await conn.sendMessage(chatId, {
                text: `${EMOJI} ⏰ *انتهى الوقت!* الإجابة: ${game.answer}`
            });
            
            setTimeout(() => {
                sendNextQuestion(conn, chatId);
            }, 2000);
        }
    }, WORD_TIMEOUT);
}

// ────────────────[معالجة الإجابات]────────────────
handler.before = async (m, { conn }) => {
    if (!m.text) return;
    if (m.isBaileys) return;
    
    const chatId = m.chat;
    const senderId = m.sender;

    if (!global.tfkGame?.[chatId]) return;
    if (!global.tfkScores?.[chatId]) return;

    const game = global.tfkGame[chatId];
    if (!game.isActive) return;
    
    // ─── أمر الاستسلم ────────────────────────────
    if (m.text.toLowerCase() === '.استسلم' || m.text.toLowerCase() === 'استسلم') {
        await conn.sendMessage(chatId, {
            text: `${EMOJI} 🏳️ *تم إنهاء اللعبة*`
        });
        await endGame(conn, chatId);
        return true;
    }
    
    if (!game.waitingForAnswer) return;

    const userAnswer = m.text.trim();
    const correctAnswer = game.answer;

    // إزالة المسافات الزائدة للمقارنة
    const cleanUserAnswer = userAnswer.replace(/\s+/g, '');
    const cleanCorrectAnswer = correctAnswer.replace(/\s+/g, '');

    // التحقق من الإجابة الصحيحة
    if (cleanUserAnswer === cleanCorrectAnswer) {
        clearTimeout(game.timeout);
        game.waitingForAnswer = false;

        if (!global.tfkScores[chatId][senderId]) {
            global.tfkScores[chatId][senderId] = 0;
        }
        global.tfkScores[chatId][senderId] += 1;

        await conn.sendMessage(chatId, { react: { text: "✅", key: m.key } });

        game.currentIndex++;
        setTimeout(() => {
            sendNextQuestion(conn, chatId);
        }, 1500);

        return true;
    } else {
        await conn.sendMessage(chatId, { react: { text: "❌", key: m.key } });
        return false;
    }
};

// ────────────────[دالة إنهاء اللعبة]────────────────
async function endGame(conn, chatId) {
    if (!global.tfkGame?.[chatId]) return;
    
    const game = global.tfkGame[chatId];
    if (!game.isActive) return;
    
    game.isActive = false;
    clearTimeout(game.timeout);

    const scores = global.tfkScores[chatId] || {};
    const totalQuestions = game.questions.length;

    const sortedPlayers = Object.entries(scores)
        .sort((a, b) => b[1] - a[1]);

    let resultText = `
${EMOJI}━━━[ *🏁 النتائج* ]━━━${EMOJI}\n`;

    if (sortedPlayers.length === 0) {
        resultText += `❌ *لا يوجد فائزون!*`;
    } else {
        sortedPlayers.forEach(([id, points], index) => {
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
            const name = id.split('@')[0];
            resultText += `\n${medal} @${name} → ${points} نقطة`;
        });
    }

    resultText += `

📝 ${totalQuestions} كلمة
🏆 ${sortedPlayers.length > 0 ? `@${sortedPlayers[0][0].split('@')[0]}` : 'لا يوجد'}

💡 *.تفكيك* للعب مرة أخرى`;

    // أزرار النهاية
    const buttons = [
        {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({
                display_text: '🎮 لعب مرة أخرى',
                id: '.تفكيك'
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

    await sendInteractiveMessage(conn, chatId, resultText, buttons);

    await conn.sendMessage(chatId, { react: { text: "🏁", key: (await conn.sendMessage(chatId, { text: '.' })).key } });

    delete global.tfkGame[chatId];
    delete global.tfkScores[chatId];
}

// ────────────────[إعدادات الأمر]────────────────
handler.usage = ["تفكيك"];
handler.category = "game";
handler.command = ['تفكيك'];
handler.description = '🔨 لعبة تفكيك الكلمات';

export default handler;