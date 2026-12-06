// 🍁 ملف: شنق.js - لعبة املأ الفراغ - بوت سوكونا

import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';

const EMOJI = '⛩️';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';
const CHANNEL_LINK = (global.channel || '');
const MAIN_IMAGE = 'https://iili.io/onYTzZP.jpg';

let timeout = 60000;
let poin = 200;

// ⭐⭐⭐ كلمات اللعبة ⭐⭐⭐
const hangmanWords = [
    { word: "تفاح", hint: "🍎 فاكهة حمراء", missingLetter: "ح" },
    { word: "موز", hint: "🍌 فاكهة صفراء", missingLetter: "ز" },
    { word: "برتقال", hint: "🍊 فاكهة برتقالية", missingLetter: "ق" },
    { word: "فراولة", hint: "🍓 فاكهة حمراء", missingLetter: "و" },
    { word: "عنب", hint: "🍇 فاكهة عنقودية", missingLetter: "ن" },
    { word: "جزر", hint: "🥕 خضار برتقالي", missingLetter: "ر" },
    { word: "طماطم", hint: "🍅 خضار أحمر", missingLetter: "ا" },
    { word: "خيار", hint: "🥒 خضار أخضر", missingLetter: "ي" },
    { word: "بصل", hint: "🧅 خضار له رائحة", missingLetter: "ص" },
    { word: "ثوم", hint: "🧄 خضار له رائحة قوية", missingLetter: "و" },
    { word: "اسد", hint: "🦁 ملك الغابة", missingLetter: "س" },
    { word: "نمر", hint: "🐯 حيوان مخطط", missingLetter: "م" },
    { word: "فيل", hint: "🐘 حيوان ضخم", missingLetter: "ي" },
    { word: "زرافة", hint: "🦒 أطول حيوان", missingLetter: "ف" },
    { word: "قرد", hint: "🐒 حيوان ذكي", missingLetter: "ر" },
    { word: "نسر", hint: "🦅 طائر جارح", missingLetter: "س" },
    { word: "ببغاء", hint: "🦜 طائر متكلم", missingLetter: "غ" },
    { word: "حمامة", hint: "🕊️ طائر السلام", missingLetter: "م" },
    { word: "عصفور", hint: "🐦 طائر صغير", missingLetter: "ف" },
    { word: "بط", hint: "🦆 طائر مائي", missingLetter: "ط" },
    { word: "قلم", hint: "✏️ أداة للكتابة", missingLetter: "ل" },
    { word: "كتاب", hint: "📚 يحتوي على صفحات", missingLetter: "ت" },
    { word: "مقص", hint: "✂️ أداة للقص", missingLetter: "ص" },
    { word: "مسطرة", hint: "📏 أداة للقياس", missingLetter: "ط" },
    { word: "ممحاة", hint: "🧼 أداة للمسح", missingLetter: "ح" },
    { word: "كرسي", hint: "🪑 للجلوس", missingLetter: "ر" },
    { word: "طاولة", hint: "🛋️ للأكل والعمل", missingLetter: "ا" },
    { word: "سرير", hint: "🛏️ للنوم", missingLetter: "ي" },
    { word: "خزانة", hint: "🚪 لحفظ الملابس", missingLetter: "ز" },
    { word: "مكتب", hint: "💼 للعمل", missingLetter: "ت" },
    { word: "شمس", hint: "☀️ تشرق في الصباح", missingLetter: "م" },
    { word: "قمر", hint: "🌙 يظهر في الليل", missingLetter: "م" },
    { word: "بحر", hint: "🌊 مياه مالحة", missingLetter: "ح" },
    { word: "نهر", hint: "🌊 مياه عذبة", missingLetter: "ه" },
    { word: "جبل", hint: "⛰️ مرتفع أرضي", missingLetter: "ب" },
    { word: "احمر", hint: "🔴 لون الدم", missingLetter: "م" },
    { word: "ازرق", hint: "🔵 لون البحر", missingLetter: "ر" },
    { word: "اخضر", hint: "🟢 لون النبات", missingLetter: "ض" },
    { word: "اصفر", hint: "🟡 لون الشمس", missingLetter: "ف" },
    { word: "اسود", hint: "⚫ لون الليل", missingLetter: "و" },
    { word: "حليب", hint: "🥛 شراب أبيض", missingLetter: "ل" },
    { word: "عصير", hint: "🧃 شراب فواكه", missingLetter: "ص" },
    { word: "قهوة", hint: "☕ شراب منبه", missingLetter: "ه" },
    { word: "شاي", hint: "🍵 شراب ساخن", missingLetter: "ي" },
    { word: "ماء", hint: "💧 شراب الحياة", missingLetter: "ا" },
    { word: "عسل", hint: "🍯 يصنعه النحل", missingLetter: "س" },
    { word: "سكر", hint: "🍬 مادة حلوة", missingLetter: "ك" },
    { word: "ملح", hint: "🧂 يستخدم في الطعام", missingLetter: "ل" },
    { word: "رز", hint: "🍚 طعام أساسي", missingLetter: "ز" },
    { word: "خبز", hint: "🍞 طعام يومي", missingLetter: "ب" }
];

// ─── دالة إرسال الأزرار (interactiveMessage) ───
async function sendInteractiveMessage(conn, jid, bodyText, footerText, imageUrl, buttons, mentions, quoted) {
    try {
        const media = await prepareWAMessageMedia(
            { image: { url: imageUrl || MAIN_IMAGE } },
            { upload: conn.waUploadToServer }
        );

        const interactiveMessage = {
            body: { text: bodyText },
            footer: { text: footerText || `${EMOJI} ${BOT_NAME}` },
            header: {
                hasMediaAttachment: true,
                imageMessage: media.imageMessage
            },
            nativeFlowMessage: { buttons },
            contextInfo: {
                mentionedJid: mentions || [],
                isForwarded: false,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: CHANNEL_JID,
                    serverMessageId: '',
                    newsletterName: CHANNEL_NAME
                }
            }
        };

        const msg = generateWAMessageFromContent(
            jid,
            {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
                    }
                }
            },
            { userJid: conn.user.jid, quoted: quoted }
        );

        await conn.relayMessage(jid, msg.message, {
            messageId: msg.key.id
        });
    } catch (e) {
        console.error(`${EMOJI} فشل إرسال الأزرار:`, e);
        await conn.sendMessage(jid, { text: bodyText }, { quoted: quoted });
    }
}

let handler = async (m, { conn, usedPrefix }) => {
    conn.hangmanGames = conn.hangmanGames || {};
    let id = m.chat;

    if (id in conn.hangmanGames) {
        await m.reply(`${EMOJI} ⚠️ *لعبة نشطة!*`);
        return;
    }

    try {
        const randomWordData = hangmanWords[Math.floor(Math.random() * hangmanWords.length)];
        const { word, hint, missingLetter } = randomWordData;

        let displayWord = '';
        for (let i = 0; i < word.length; i++) {
            if (word[i] === missingLetter) {
                displayWord += '_ ';
            } else {
                displayWord += word[i] + ' ';
            }
        }
        displayWord = displayWord.trim();

        const game = conn.hangmanGames[id] = {
            word: word,
            hint: hint,
            missingLetter: missingLetter,
            displayWord: displayWord,
            startTime: Date.now(),
            attempts: 0,
            maxAttempts: 3,
            reward: poin,
            lastWrongGuess: ''
        };

        const bodyText = `${EMOJI} *🎮 املأ الفراغ*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

📝 ${game.displayWord}
💡 ${hint}

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
⏰ *الوقت:* ${(timeout / 1000).toFixed(0)} ثانية
⚔️ *المحاولات:* 3
💰 *الجائزة:* ${game.reward} نقطة

👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`;

        const buttons = [
            {
                name: 'cta_url',
                buttonParamsJson: JSON.stringify({
                    display_text: '📢 قناة البوت',
                    url: CHANNEL_LINK,
                    merchant_url: CHANNEL_LINK
                })
            }
        ];

        await sendInteractiveMessage(
            conn, m.chat, bodyText, `${EMOJI} ${BOT_NAME}`,
            MAIN_IMAGE, buttons, [m.sender], m
        );

        game.timeout = setTimeout(async () => {
            if (conn.hangmanGames[id]) {
                await m.reply(`${EMOJI} ⏰ *انتهى الوقت!*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

📌 *الكلمة:* ${word}

👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`);
                delete conn.hangmanGames[id];
            }
        }, timeout);

    } catch (error) {
        console.error(`${EMOJI} خطأ:`, error);
        await m.reply(`${EMOJI} ❌ *حدث خطأ!*`);
    }
};

// ✅ معالجة الإجابات
handler.before = async (m, { conn }) => {
    conn.hangmanGames = conn.hangmanGames || {};
    let id = m.chat;

    if (!(id in conn.hangmanGames)) return;

    const game = conn.hangmanGames[id];
    const guessedLetter = m.text?.toLowerCase().trim();

    if (!guessedLetter) return;

    if (guessedLetter === 'استسلم' || guessedLetter === 'استسلام') {
        clearTimeout(game.timeout);
        await m.reply(`${EMOJI} 🚪 *استسلم!*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

📌 *الكلمة:* ${game.word}

👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`);
        delete conn.hangmanGames[id];
        return true;
    }

    if (guessedLetter.length !== 1 || !guessedLetter.match(/^[أ-يء-ي]$/)) {
        return false;
    }

    if (guessedLetter === game.lastWrongGuess) {
        return false;
    }

    if (guessedLetter === game.missingLetter) {
        clearTimeout(game.timeout);

        const timeTaken = Math.floor((Date.now() - game.startTime) / 1000);

        await m.reply(`${EMOJI} *✅ إجابة صحيحة!*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

🎉 *${game.word.toUpperCase()}*

⏱️ *الزمن:* ${timeTaken} ثانية
💰 *الجائزة:* +${game.reward} نقطة

👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`);
        delete conn.hangmanGames[id];
        return true;
    } else {
        game.attempts++;
        game.lastWrongGuess = guessedLetter;
        const attemptsLeft = game.maxAttempts - game.attempts;

        if (game.attempts >= game.maxAttempts) {
            clearTimeout(game.timeout);
            await m.reply(`${EMOJI} ❌ *انتهت المحاولات!*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

📌 *الكلمة:* ${game.word}

👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`);
            delete conn.hangmanGames[id];
            return true;
        }

        await m.reply(`${EMOJI} ❌ *إجابة خاطئة!*
⚔️ *المحاولات المتبقية:* ${attemptsLeft}`);
        return true;
    }

    return false;
};

handler.help = ['شنق'];
handler.tags = ['game'];
handler.command = ['شنق'];

export default handler;