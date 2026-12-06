/* ═══════════════════════════════════════════════════════════
   🍁 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — لعبة المارد الأزرق
   📁 /home/container/plugins/مارد.js
   ✅ هوية شيطانية | مناسب للهاتف | بدون مسافات
   ═══════════════════════════════════════════════════════════ */

import axios from "axios";
import fetch from 'node-fetch';
import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';

/* ═══════════════════════════════════════════
   🍁 الهوية
   ═══════════════════════════════════════════ */
const EMOJI = '🍁';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';

/* ═══════════════════════════════════════════
   🖼️ الصور
   ═══════════════════════════════════════════ */
const KYRILLOS_OH_IMAGES = [
    'https://iili.io/onYIKep.jpg',
    'https://iili.io/onYzzHQ.jpg',
    'https://iili.io/onYxQtt.jpg',
    'https://iili.io/onYxluS.jpg',
    'https://iili.io/onYxqaR.jpg'
];

function getRandomImage() {
    return KYRILLOS_OH_IMAGES[Math.floor(Math.random() * KYRILLOS_OH_IMAGES.length)];
}

const api_obito = "https://mr-obito-api.vercel.app/api";

/* ═══════════════════════════════════════════
   🎯 دالة إرسال الأزرار
   ═══════════════════════════════════════════ */
async function sendInteractiveMessage(conn, jid, bodyText, footerText, imageUrl, buttons, mentions, quoted) {
    try {
        const media = await prepareWAMessageMedia(
            { image: { url: imageUrl || getRandomImage() } },
            { upload: conn.waUploadToServer }
        );

        const interactiveMessage = {
            body: { text: bodyText },
            footer: { text: footerText || `𖤐 KYRILLOS-MD 𖤐` },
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
        console.error(`[KYRILLOS/Mared] Error:`, e);
        await conn.sendMessage(jid, { text: bodyText }, { quoted: quoted });
    }
}

/* ═══════════════════════════════════════════
   🎯 المعالج الرئيسي
   ═══════════════════════════════════════════ */
let handler = async function (m, { text, conn }) {
    if (!conn.aki) conn.aki = {};
    const sessionKey = `${m.chat}-${m.sender}`;
    const session = conn.aki[sessionKey];

    /* ═══════════════════════════════════════════
       القائمة الرئيسية
       ═══════════════════════════════════════════ */
    if (!text) {
        const bodyText = `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ─── المارد الأزرق ───
◈ .مارد ابدا - بدء اللعبة
◈ .مارد المساعدة - المساعدة
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`;

        const buttons = [
            {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: '🧞 بدء',
                    id: `.مارد ابدا`
                })
            },
            {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: '📘 مساعدة',
                    id: `.مارد المساعدة`
                })
            }
        ];

        await sendInteractiveMessage(conn, m.chat, bodyText, `𖤐 KYRILLOS-MD 𖤐`, getRandomImage(), buttons, [m.sender], m);
        return;
    }

    /* ═══════════════════════════════════════════
       المساعدة
       ═══════════════════════════════════════════ */
    if (text === "المساعدة") {
        return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ─── المارد - المساعدة ───
◈ .مارد ابدا - بدء اللعبة
◈ .مارد حذف - حذف الجلسة
◈ .مارد رجوع - خطوة للخلف
☠ ─── الإجابات ───
◈ نعم ✅
◈ لا ❌
◈ ربما 🤷
◈ لا أعرف 🤔
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`);
    }

    /* ═══════════════════════════════════════════
       بدء اللعبة
       ═══════════════════════════════════════════ */
    if (text === "ابدا") {
        try {
            const { data } = await axios.post(`${api_obito}/akinator_start`);
            if (!data.session || !data.signature) return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ فشل البدء
🍁 ═══════════ 🍁`);

            conn.aki[sessionKey] = {
                session: data.session,
                signature: data.signature,
                step: 0,
                progression: 0,
            };

            return await sendQuestion(m.chat, data.question, data.akitude_url || null, m, conn, sessionKey);
        } catch (err) {
            console.error(err);
            return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ خطأ في البدء
🍁 ═══════════ 🍁`);
        }
    }

    /* ═══════════════════════════════════════════
       حذف الجلسة
       ═══════════════════════════════════════════ */
    if (text === "حذف") {
        if (!session) return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ لا توجد جلسة
🍁 ═══════════ 🍁`);
        delete conn.aki[sessionKey];
        return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
⛧ ✅ تم حذف الجلسة
🍁 ═══════════ 🍁`);
    }

    /* ═══════════════════════════════════════════
       الرجوع
       ═══════════════════════════════════════════ */
    if (text === "رجوع") {
        if (!session) return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ لا توجد جلسة
🍁 ═══════════ 🍁`);
        try {
            const { data } = await axios.post(`${api_obito}/akinator_back`, {
                session: session.session,
                signature: session.signature,
                step: session.step,
                progression: session.progression,
                cm: "false",
            });

            conn.aki[sessionKey].step = data.step;
            conn.aki[sessionKey].progression = data.progression;

            return await sendQuestion(m.chat, data.question, data.akitude_url || null, m, conn, sessionKey);
        } catch (err) {
            console.error(err);
            return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ لا يمكن الرجوع
🍁 ═══════════ 🍁`);
        }
    }

    /* ═══════════════════════════════════════════
       الإجابات
       ═══════════════════════════════════════════ */
    const answers = { "نعم": 0, "لا": 1, "لا أعرف": 2, "ربما": 3, "ربما لا": 4 };
    if (answers.hasOwnProperty(text)) {
        if (!session) return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ ابدأ بـ .مارد ابدا
🍁 ═══════════ 🍁`);

        try {
            const { data } = await axios.post(`${api_obito}/akinator_answer`, {
                session: session.session,
                signature: session.signature,
                step: session.step,
                progression: session.progression,
                answer: answers[text],
                cm: "false",
                sid: "NaN",
                question_filter: "string",
            });

            /* ─── النتيجة النهائية ─── */
            if (data.name_proposition) {
                delete conn.aki[sessionKey];
                
                const bodyText = `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ─── النتيجة ───
◈ الشخصية: ${data.name_proposition}
◈ ${data.description_proposition || 'شخصية غامضة!'}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`;

                const buttons = [
                    {
                        name: 'quick_reply',
                        buttonParamsJson: JSON.stringify({
                            display_text: '🧞 تكرار',
                            id: `.مارد ابدا`
                        })
                    },
                    {
                        name: 'quick_reply',
                        buttonParamsJson: JSON.stringify({
                            display_text: '📂 الـقـائـمـة',
                            id: `.اوامر`
                        })
                    }
                ];

                await sendInteractiveMessage(
                    conn, m.chat, bodyText, `𖤐 KYRILLOS-MD 𖤐`,
                    data.photo || getRandomImage(), buttons, [m.sender], m
                );
                return;
            }

            conn.aki[sessionKey].step = data.step;
            conn.aki[sessionKey].progression = data.progression;

            return await sendQuestion(m.chat, data.question, data.akitude_url || null, m, conn, sessionKey);
        } catch (err) {
            console.error(err);
            return m.reply(`🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ❌ خطأ في الإجابة
🍁 ═══════════ 🍁`);
        }
    }
};

/* ═══════════════════════════════════════════
   🎯 دالة إرسال السؤال
   ═══════════════════════════════════════════ */
async function sendQuestion(jid, question, imgUrl, m, conn, sessionKey) {
    try {
        const session = conn.aki[sessionKey];

        const buttons = [
            { 
                name: 'quick_reply', 
                buttonParamsJson: JSON.stringify({
                    display_text: 'نعم ✅', 
                    id: `.مارد نعم`
                })
            },
            { 
                name: 'quick_reply', 
                buttonParamsJson: JSON.stringify({
                    display_text: 'لا ❌', 
                    id: `.مارد لا`
                })
            },
            { 
                name: 'quick_reply', 
                buttonParamsJson: JSON.stringify({
                    display_text: 'لا أعرف 🤔', 
                    id: `.مارد لا أعرف`
                })
            },
            { 
                name: 'quick_reply', 
                buttonParamsJson: JSON.stringify({
                    display_text: 'ربما 🤷', 
                    id: `.مارد ربما`
                })
            },
            { 
                name: 'quick_reply', 
                buttonParamsJson: JSON.stringify({
                    display_text: 'ربما لا 👎', 
                    id: `.مارد ربما لا`
                })
            },
            { 
                name: 'quick_reply', 
                buttonParamsJson: JSON.stringify({
                    display_text: 'رجوع ↩️', 
                    id: `.مارد رجوع`
                })
            },
            { 
                name: 'quick_reply', 
                buttonParamsJson: JSON.stringify({
                    display_text: 'إنهاء 🛑', 
                    id: `.مارد حذف`
                })
            }
        ];

        const bodyText = `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ─── سؤال ${(session?.step || 0) + 1} ───
◈ ${question}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`;

        await sendInteractiveMessage(
            conn, jid, bodyText, `𖤐 KYRILLOS-MD 𖤐`,
            imgUrl || getRandomImage(), buttons, [m.sender], m
        );

    } catch (e) {
        console.error(`[KYRILLOS/Mared] Error:`, e);
        await conn.sendMessage(jid, { text: `🍁 ❓ ${question}` }, { quoted: m });
    }
}

/* ✅ الإعدادات */
handler.command = /^مارد$/i;
handler.category = 'game';

export default handler;