// plugins/kt.js
// KYRILLOS-MD - لعبة الكلمات المتسلسلة

import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';

const EMOJI = '⛩️';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';
const CHANNEL_LINK = (global.channel || '');

// ────────────────[قائمة الكلمات]────────────────
const WORDS = [
    'جيرايا', 'ناروتو', 'تسونادي', 'اينيوشا', 'فاي', 'ساتاشي', 'امورو', 'موكومو', 'شيبوسا', 'سورا',
    'ايرين', 'ايدوارد', 'ارمين', 'باكيرا', 'باسكال', 'ايزوكو', 'بيجيتا', 'بيكولا', 'بيكو', 'بولما',
    'ترانكس', 'جوزيف', 'راينر', 'زيف', 'زاماسو', 'سوزاكو', 'غيندو', 'جارو', 'فيتان', 'كرولو',
    'غون', 'فريكس', 'فانكوك', 'موزان', 'ميرلين', 'موجين', 'كوتا', 'كايتو', 'هيسوكا', 'كيلوا',
    'رينغوكو', 'تانجيرو', 'نيزوكو', 'زينيتسو', 'اينوسكي', 'يوجي', 'ايتادوري', 'نوبارا', 'كاغورا',
    'هيناتا', 'جورا', 'جوتارو', 'آني', 'ساكوراكو', 'كوهاكو', 'سينكو', 'ميزوكي', 'هيوري', 'ميامورا',
    'اوراراكا', 'شوتو', 'باكوغو', 'تودوروكي', 'اول مايت', 'اكيرا', 'هيرو', 'كونان', 'ران', 'جين',
    'غراي', 'جوفيا', 'ناتسو', 'يوميكو', 'روكيا', 'زاراكي', 'كيسكي', 'ايتشيغو', 'اوزوماكي', 'باين',
    'كازيكاجي', 'هوكاجي', 'ليفاي', 'ايروين', 'زيك', 'ارثر', 'لولوش', 'صوفيا', 'برولي'
];

// ────────────────[دالة خلط المصفوفة]────────────────
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// ────────────────[إعدادات اللعبة]────────────────
const TOTAL_WORDS = 10;
const WORD_TIMEOUT = 120000; // 2 دقيقة

// ────────────────[دالة إرسال رسالة مع أزرار]────────────────
async function sendInteractiveMessage(conn, chatId, text, buttons, quoted) {
    const interactiveMessage = {
        body: { text: text },
        footer: { text: `${EMOJI} ${BOT_NAME}` },
        header: {
            hasMediaAttachment: false,
            title: '🎮 لعبة الكلمات'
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
    
    conn.wordGame = conn.wordGame || {};
    const id = chatId;

    if (id in conn.wordGame) {
        await conn.sendMessage(chatId, {
            text: `${EMOJI} ❌ *هناك لعبة نشطة!*\n📌 استخدم .استسلم لإنهاء اللعبة`
        });
        return;
    }

    // اختيار 10 كلمات عشوائية
    let selectedWords = [];
    const shuffledWords = shuffleArray([...WORDS]);
    for (let i = 0; i < TOTAL_WORDS; i++) {
        selectedWords.push(shuffledWords[i]);
    }

    // حفظ بيانات اللعبة
    const gameData = {
        words: selectedWords,
        currentIndex: 0,
        scores: {},
        participants: new Set(),
        isActive: true,
        wordTimeout: null,
        waitingForAnswer: false,
        currentWord: null,
        startTime: Date.now(),
        chatId: chatId
    };

    conn.wordGame[id] = gameData;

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

    // رسالة البداية مع أزرار
    await sendInteractiveMessage(conn, chatId,
        `${EMOJI} 🎮 *بدء اللعبة!*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

📝 ${TOTAL_WORDS} كلمة
⏱️ 2 دقيقة لكل كلمة
👑 أسرع واحد يكتبها يكسب نقطة!

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`,
        buttons,
        m
    );

    // بدء إرسال الكلمات
    await sendNextWord(conn, chatId, gameData);
};

// ────────────────[دالة إرسال الكلمة التالية]────────────────
async function sendNextWord(conn, chatId, gameData) {
    if (!gameData.isActive) return;
    if (gameData.currentIndex >= gameData.words.length) {
        await endGame(conn, chatId, gameData);
        return;
    }

    const word = gameData.words[gameData.currentIndex];
    gameData.currentWord = word;
    gameData.waitingForAnswer = true;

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

    // إرسال الكلمة مع أزرار
    await sendInteractiveMessage(conn, chatId,
        `${EMOJI} 📝 *الكلمة ${gameData.currentIndex + 1}/${gameData.words.length}*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

*${word}*

⏱️ لديك دقيقتين للإجابة!

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`,
        buttons
    );

    // تعيين مؤقت للكلمة (دقيقتين)
    clearTimeout(gameData.wordTimeout);
    gameData.wordTimeout = setTimeout(async () => {
        if (!gameData.isActive) return;
        if (gameData.waitingForAnswer) {
            gameData.waitingForAnswer = false;
            gameData.currentIndex++;
            
            await conn.sendMessage(chatId, {
                text: `${EMOJI} ⏰ *انتهى الوقت!* الكلمة التالية...`
            });
            
            setTimeout(() => {
                sendNextWord(conn, chatId, gameData);
            }, 3000);
        }
    }, WORD_TIMEOUT);
}

// ────────────────[معالجة الإجابات]────────────────
handler.before = async (m, { conn }) => {
    conn.wordGame = conn.wordGame || {};
    const id = m.chat;
    const senderId = m.sender;

    if (m.isBaileys) return;
    if (!m.text) return;
    if (!(id in conn.wordGame)) return;

    const gameData = conn.wordGame[id];
    if (!gameData.isActive) return;
    
    // ─── أمر الاستسلم ────────────────────────────
    if (m.text.toLowerCase() === '.استسلم' || m.text.toLowerCase() === 'استسلم') {
        await conn.sendMessage(id, {
            text: `${EMOJI} 🏳️ *تم إنهاء اللعبة بأمر المستخدم*`
        });
        await endGame(conn, id, gameData);
        return true;
    }
    
    if (!gameData.waitingForAnswer) return;

    const userAnswer = m.text.trim();
    const correctWord = gameData.currentWord;

    // التحقق من الإجابة الصحيحة
    if (userAnswer.toLowerCase() === correctWord.toLowerCase()) {
        clearTimeout(gameData.wordTimeout);
        gameData.waitingForAnswer = false;

        gameData.participants.add(senderId);

        if (!gameData.scores[senderId]) {
            gameData.scores[senderId] = 0;
        }
        gameData.scores[senderId] += 1;

        await conn.sendMessage(id, { react: { text: "✅", key: m.key } });

        gameData.currentIndex++;
        setTimeout(() => {
            sendNextWord(conn, id, gameData);
        }, 2000);

        return true;
    } else {
        await conn.sendMessage(id, { react: { text: "❌", key: m.key } });
        return false;
    }
};

// ────────────────[دالة إنهاء اللعبة]────────────────
async function endGame(conn, chatId, gameData) {
    if (!gameData.isActive) return;
    
    gameData.isActive = false;
    clearTimeout(gameData.wordTimeout);

    const scores = gameData.scores;
    const participants = Array.from(gameData.participants);
    const totalWords = gameData.words.length;

    const sortedPlayers = Object.entries(scores)
        .sort((a, b) => b[1] - a[1]);

    let resultText = `
${EMOJI}━━━[ *🏁 النتائج النهائية* ]━━━${EMOJI}

📊 *ترتيب الفائزين:*\n`;

    if (sortedPlayers.length === 0) {
        resultText += `\n❌ *لا يوجد فائزون!*`;
    } else {
        sortedPlayers.forEach(([id, points], index) => {
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
            const name = id.split('@')[0];
            resultText += `\n${medal} @${name} → ${points} نقطة`;
        });
    }

    resultText += `

${EMOJI}━━━━━━━━━━━━━━━━━━━━━${EMOJI}
📝 *عدد الكلمات:* ${totalWords}
👥 *المشاركون:* ${participants.length}
🏆 *الفائز:* ${sortedPlayers.length > 0 ? `@${sortedPlayers[0][0].split('@')[0]}` : 'لا يوجد'}

💡 *.kt* للعب مرة أخرى
${EMOJI} ${BOT_NAME}`;

    // أزرار النهاية
    const buttons = [
        {
            name: 'quick_reply',
            buttonParamsJson: JSON.stringify({
                display_text: '🎮 لعب مرة أخرى',
                id: '.kt'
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

    delete conn.wordGame[chatId];
}

// ────────────────[إعدادات الأمر]────────────────
handler.help = ['kt', 'كتابة'];
handler.tags = ['game'];
handler.command = ['kt', 'كتابة', 'كت'];
handler.category = 'game';
handler.description = '🎮 لعبة الكلمات المتسلسلة (10 كلمات)';
handler.usage = '.kt';

export default handler;