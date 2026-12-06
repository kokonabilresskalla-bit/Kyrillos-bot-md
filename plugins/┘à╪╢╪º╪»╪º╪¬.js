// plugins/مضادات.js
// 🍁 KYRILLOS-MD - لوحة التحكم الشاملة (الحمايات + الميزات)

import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';

/* ═══════════ معلومات البوت ═══════════ */
const EMOJI = '🍁';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_LINK = (global.channel || '');
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';

/* 🖼️ صور يوغي يو (عشوائية) */
const IMAGES = [
    'https://iili.io/onYzzHQ.jpg',
    'https://iili.io/onYxQtt.jpg',
    'https://iili.io/onYxluS.jpg',
    'https://iili.io/onYxqaR.jpg'
];
const getRandomImage = () => IMAGES[Math.floor(Math.random() * IMAGES.length)];

/* ═══════════ التعريفات ═══════════
   explicit: يُخزَّن false صراحةً (مفعّل افتراضياً ما لم يُعطَّل)
   type 'feature': ميزة (لا تتأثر بـ تشغيل/تعطيل الكل)
   global: إعداد عام للبوت (للمطور فقط)
   ملاحظة: هذا الملف يتحكم في المفاتيح فقط، والتنفيذ تقوم به الإضافات الأخرى
*/
const ANTI_LIST = [
    /* 🛡️ الحمايات (10 صفوف كحد أقصى لقائمة الاختيار) */
    { key: 'antiLink',    emoji: '🔗', name: 'مضاد الروابط',      desc: 'منع روابط واتساب (مجموعات وقنوات)', explicit: true },
    { key: 'antiContact', emoji: '📇', name: 'مضاد جهات الاتصال', desc: 'منع مشاركة جهات الاتصال',            explicit: true },
    { key: 'antiBots',    emoji: '🤖', name: 'مضاد البوتات',       desc: 'طرد البوتات تلقائياً' },
    { key: 'antiCurse',   emoji: '🗣️', name: 'مضاد الشتيمة',      desc: 'منع الشتائم والسب' },
    { key: 'antiSticker', emoji: '🎭', name: 'مضاد الستيكر',      desc: 'منع إرسال الستيكرات' },
    { key: 'antiVideo',   emoji: '🎬', name: 'مضاد الفيديو',       desc: 'منع إرسال الفيديو' },
    { key: 'antiImage',   emoji: '🖼️', name: 'مضاد الصور',        desc: 'منع إرسال الصور' },
    { key: 'antiAudio',   emoji: '🔉', name: 'مضاد الصوت',        desc: 'منع إرسال الصوت' },
    { key: 'antiAdmin',   emoji: '👑', name: 'مضاد الإشراف',      desc: 'منع الإشراف العشوائي' },
    { key: 'antiSpam',    emoji: '🚫', name: 'مضاد السبام',       desc: 'تحذير ثم حظر مؤقت ثم طرد للمكرر' },

    /* ⚙️ الميزات */
    { key: 'antiKick',    emoji: '🥾', name: 'الطرد التلقائي',     desc: 'طرد من يخالف الروابط/جهات الاتصال بعد حذف رسالته', explicit: true, type: 'feature' },
    { key: 'welcome',     emoji: '👋', name: 'الترحيب والمغادرة',  desc: 'ترحيب بالأعضاء الجدد وتوديع المغادرين',           explicit: true, type: 'feature' },
    { key: 'privateChat', emoji: '📩', name: 'الخاص (عام)',        desc: 'السماح بالأوامر في الخاص لجميع المستخدمين',       type: 'feature', global: true }
];
const ANTI_MAP = Object.fromEntries(ANTI_LIST.map(a => [a.key, a]));
const PROTECTIONS = ANTI_LIST.filter(a => a.type !== 'feature');
const FEATURES = ANTI_LIST.filter(a => a.type === 'feature');

/* ═══════════ قاعدة البيانات ═══════════ */
const privateGet = () => global.db.data.settings?.privateChat?.enabled !== false;
const privateSet = (val) => {
    if (!global.db.data.settings) global.db.data.settings = {};
    global.db.data.settings.privateChat = { ...(global.db.data.settings.privateChat || {}), enabled: val };
};

function getStore(chatId) {
    if (!global.db) global.db = {};
    if (!global.db.data) global.db.data = {};
    if (!global.db.data.chats) global.db.data.chats = {};
    if (!global.db.data.chats[chatId]) global.db.data.chats[chatId] = {};
    if (!global._gs) global._gs = {};
    if (!global._gs[chatId]) global._gs[chatId] = {};

    const c = global.db.data.chats[chatId];
    const g = global._gs[chatId];

    /* تفعيل تلقائي لمرة واحدة فقط (الروابط + جهات الاتصال) */
    if (!c._antiInit) {
        if (c.antiLink === undefined && g.antiLink === undefined) { c.antiLink = true; g.antiLink = true; }
        if (c.antiContact === undefined && g.antiContact === undefined) { c.antiContact = true; g.antiContact = true; }
        c._antiInit = true;
    }

    return {
        get: (key) => {
            const a = ANTI_MAP[key];
            if (a?.global) return privateGet();
            if (a?.explicit) return c[key] !== false && g[key] !== false;
            return c[key] === true || g[key] === true;
        },
        set: (key, val) => {
            const a = ANTI_MAP[key];
            if (a?.global) privateSet(val);
            else if (a?.explicit) { c[key] = val; g[key] = val; }
            else if (val) { c[key] = true; g[key] = true; }
            else { delete c[key]; delete g[key]; }
            try { if (global.db.save) global.db.save(); } catch (e) {}
        }
    };
}

/* ═══════════ الإرسال ═══════════ */
async function sendRaw(conn, jid, opts, quoted) {
    const { body, footer, imageUrl, buttons, withContext, mentions } = opts;

    let header = { hasMediaAttachment: false };
    if (imageUrl) {
        const media = await prepareWAMessageMedia(
            { image: { url: imageUrl } },
            { upload: conn.waUploadToServer }
        );
        header = { hasMediaAttachment: true, imageMessage: media.imageMessage };
    }

    const interactiveMessage = {
        body: { text: body },
        footer: { text: footer },
        header,
        nativeFlowMessage: { buttons },
        contextInfo: withContext
            ? {
                mentionedJid: mentions || [],
                isForwarded: false,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: CHANNEL_JID,
                    serverMessageId: '',
                    newsletterName: CHANNEL_NAME
                }
            }
            : { mentionedJid: mentions || [] }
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

    await conn.relayMessage(jid, msg.message, { messageId: msg.key.id });
}

/* إرسال عادي: صورة عشوائية، وإذا فشل ← نص عادي */
async function sendInteractiveMessage(conn, jid, bodyText, buttons, mentions, quoted) {
    try {
        await sendRaw(conn, jid, {
            body: bodyText,
            footer: `${EMOJI} ${BOT_NAME}`,
            imageUrl: getRandomImage(),
            buttons,
            withContext: true,
            mentions
        }, quoted);
    } catch (e) {
        console.error(`${EMOJI} [مضادات] فشل إرسال الأزرار:`, e);
        await conn.sendMessage(jid, { text: bodyText }, { quoted: quoted });
    }
}

const qr = (text, id) => ({
    name: 'quick_reply',
    buttonParamsJson: JSON.stringify({ display_text: text, id })
});

const FRAME = '🍁━━━━━━━━━━━━━━━━━━━━━━━🍁';
const FOOT = '🍁── ✧ ──🍁';

/* ═══════════ أمر التشخيص: .مضادات تشخيص ═══════════ */
async function runDiagnostic(conn, chatId, m) {
    const testBtn = [qr('زر تجريبي', '.مضادات')];
    const PIN = IMAGES[1];

    await conn.sendMessage(chatId, { text: '1️⃣ الملف يعمل (نص عادي) ✅' }, { quoted: m });

    const tests = [
        { n: 2, label: 'رسالة أزرار بدون صورة', opts: { imageUrl: null, footer: 'تجربة', withContext: false } },
        { n: 3, label: 'أزرار + صورة', opts: { imageUrl: PIN, footer: 'تجربة', withContext: false } },
        { n: 4, label: 'أزرار + صورة + اسم البوت + القناة', opts: { imageUrl: PIN, footer: `${EMOJI} ${BOT_NAME}`, withContext: true } }
    ];

    for (const t of tests) {
        try {
            await sendRaw(conn, chatId, {
                body: `${t.n}️⃣ ${t.label}`,
                buttons: testBtn,
                mentions: [],
                ...t.opts
            }, m);
        } catch (e) {
            await conn.sendMessage(chatId, { text: `${t.n}️⃣ فشل: ${e.message}` }, { quoted: m });
        }
    }

    await conn.sendMessage(chatId, {
        text: '📌 ابعت لي أرقام الرسائل اللي وصلتك بس (مثلاً: 1 و 3)'
    }, { quoted: m });
}

/* ═══════════ المعالج ═══════════ */
const handler = async (m, { conn, args, bot, isROwner }) => {
    try {
        console.log('[مضادات] وصل الأمر:', args);

        const chatId = m.chat;

        if (!chatId || !chatId.endsWith('@g.us')) {
            return m.reply(`${EMOJI} ❌ *هذا الأمر للمجموعات فقط*`);
        }

        const isOwner = isROwner === true;
        const isAdmin = m.isAdmin || false;

        if (!isAdmin && !isOwner) {
            return m.reply(`${EMOJI} ❌ *هذا الأمر للمشرفين والمطورين فقط*`);
        }

        const store = getStore(chatId);
        const sub = (args && args[0] ? String(args[0]) : '').trim();
        const act = (args && args[1] ? String(args[1]) : '').trim().toLowerCase();

        const ON = ['تشغيل', 'تفعيل', 'on', 'enable'];
        const OFF = ['ايقاف', 'إيقاف', 'تعطيل', 'off', 'disable'];

        /* ─── تشخيص ─── */
        if (sub === 'تشخيص') {
            return runDiagnostic(conn, chatId, m);
        }

        /* ─── تشغيل/تعطيل كل الحمايات (الميزات لا تتأثر) ─── */
        if (sub === 'الكل') {
            if (!ON.includes(act) && !OFF.includes(act)) {
                return m.reply(`${EMOJI} ❌ *استخدم:* .مضادات الكل تشغيل | ايقاف`);
            }
            const enable = ON.includes(act);
            for (const a of PROTECTIONS) store.set(a.key, enable);

            const bodyText =
`${EMOJI} ${BOT_NAME} ${EMOJI}
${FRAME}

${enable ? '🟢 *تم تشغيل جميع الحمايات*' : '🔴 *تم تعطيل جميع الحمايات*'}

ℹ️ الميزات (الترحيب، الردود، الطرد، الخاص) لا تتأثر

${FRAME}
${FOOT}`;
            return sendInteractiveMessage(conn, chatId, bodyText, [qr('🔙 رجوع للقائمة', '.مضادات')], [m.sender], m);
        }

        /* ─── قائمة الميزات (كل صف يبدّل الحالة) ─── */
        if (sub === 'الميزات') {
            const rows = FEATURES.map(a => {
                const on = store.get(a.key);
                return {
                    title: `${a.emoji} ${a.name}`,
                    description: on ? '🟢 مفعل — اضغط للإيقاف' : '🔴 معطل — اضغط للتفعيل',
                    id: `.مضادات ${a.key} ${on ? 'ايقاف' : 'تشغيل'}`
                };
            });

            const lines = FEATURES.map(a => `${a.emoji} ${a.name} ${store.get(a.key) ? '🟢' : '🔴'}`).join('\n');

            const bodyText =
`${EMOJI} ${BOT_NAME} ${EMOJI}
${FRAME}

⚙️ *الميزات*

${lines}

📌 اختر ميزة لتبديل حالتها

${FRAME}
${FOOT}`;

            const buttons = [
                {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                        title: `${EMOJI} اختر ميزة ${EMOJI}`,
                        sections: [{ title: '⚙️ الميزات', rows }]
                    })
                },
                qr('🔙 رجوع للقائمة', '.مضادات')
            ];
            return sendInteractiveMessage(conn, chatId, bodyText, buttons, [m.sender], m);
        }

        /* ─── قائمة التفعيل / قائمة التعطيل (الحمايات) ─── */
        if (sub === 'قائمة_التفعيل' || sub === 'قائمة_التعطيل') {
            const enableMode = sub === 'قائمة_التفعيل';

            const rows = PROTECTIONS.map(a => ({
                title: `${a.emoji} ${a.name}`,
                description: `${store.get(a.key) ? '🟢 مفعل حالياً' : '🔴 معطل حالياً'}`,
                id: `.مضادات ${a.key} ${enableMode ? 'تشغيل' : 'ايقاف'}`
            }));

            const bodyText =
`${EMOJI} ${BOT_NAME} ${EMOJI}
${FRAME}

${enableMode ? '🟢 *قائمة التفعيل*' : '🔴 *قائمة التعطيل*'}

📌 اختر الحماية من الزر بالأسفل ${enableMode ? 'لتفعيلها' : 'لتعطيلها'}

${FRAME}
${FOOT}`;

            const buttons = [
                {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                        title: enableMode ? `${EMOJI} اختر للتفعيل ${EMOJI}` : `${EMOJI} اختر للتعطيل ${EMOJI}`,
                        sections: [{
                            title: enableMode ? '🟢 الحمايات' : '🔴 الحمايات',
                            rows
                        }]
                    })
                },
                qr('🔙 رجوع للقائمة', '.مضادات')
            ];
            return sendInteractiveMessage(conn, chatId, bodyText, buttons, [m.sender], m);
        }

        /* ─── تفعيل/تعطيل عنصر: .مضادات antiLink تشغيل ─── */
        const anti = ANTI_MAP[sub];
        if (anti && act) {
            if (!ON.includes(act) && !OFF.includes(act)) {
                return m.reply(`${EMOJI} ❌ *استخدم:* تشغيل أو ايقاف`);
            }
            if (anti.global && !isOwner) {
                return m.reply(`${EMOJI} ❌ *هذا الإعداد للمطور فقط*`);
            }
            const enable = ON.includes(act);
            store.set(anti.key, enable);

            const listCmd = anti.type === 'feature'
                ? qr('⚙️ قائمة الميزات', '.مضادات الميزات')
                : qr(enable ? '🔴 قائمة التعطيل' : '🟢 قائمة التفعيل', `.مضادات ${enable ? 'قائمة_التعطيل' : 'قائمة_التفعيل'}`);

            const bodyText =
`${EMOJI} *${anti.emoji} ${anti.name}*
${FRAME}

✅ *${enable ? 'تم التفعيل بنجاح!' : 'تم التعطيل بنجاح!'}*

⚙️ *الحالة:* ${enable ? '🟢 مفعل' : '🔴 معطل'}

${FRAME}
${FOOT}`;

            const buttons = [
                qr(enable ? '❌ تعطيله' : '✅ تفعيله', `.مضادات ${anti.key} ${enable ? 'ايقاف' : 'تشغيل'}`),
                listCmd,
                qr('🔙 رجوع للقائمة', '.مضادات')
            ];
            return sendInteractiveMessage(conn, chatId, bodyText, buttons, [m.sender], m);
        }

        /* ─── عرض حالة عنصر واحد ─── */
        if (anti) {
            const status = store.get(anti.key);

            const bodyText =
`${EMOJI} *${anti.emoji} ${anti.name}*
${FRAME}

⚙️ *الحالة:* ${status ? '🟢 مفعل' : '🔴 معطل'}
📝 *الوصف:* ${anti.desc}

📌 *اختر الإجراء:*

${FRAME}
${FOOT}`;

            const buttons = [
                qr('✅ تفعيل', `.مضادات ${anti.key} تشغيل`),
                qr('❌ تعطيل', `.مضادات ${anti.key} ايقاف`),
                qr('🔙 رجوع للقائمة', '.مضادات')
            ];
            return sendInteractiveMessage(conn, chatId, bodyText, buttons, [m.sender], m);
        }

        /* ─── القائمة الرئيسية ─── */
        const protLines = PROTECTIONS
            .map(a => `${a.emoji} ${a.name} ${store.get(a.key) ? '🟢' : '🔴'}`)
            .join('\n');
        const featLines = FEATURES
            .map(a => `${a.emoji} ${a.name} ${store.get(a.key) ? '🟢' : '🔴'}`)
            .join('\n');

        const bodyText =
`${EMOJI} ${BOT_NAME} ${EMOJI}
🍁── ✧ ──🍁
${FRAME}

🛡️ *الحمايات*

${protLines}

⚙️ *الميزات*

${featLines}

${FRAME}
🟢 مفعل | 🔴 معطل
📌 اختر من الأزرار بالأسفل`;

        const buttons = [
            qr('🟢 قائمة التفعيل', '.مضادات قائمة_التفعيل'),
            qr('🔴 قائمة التعطيل', '.مضادات قائمة_التعطيل'),
            qr('⚙️ الميزات', '.مضادات الميزات'),
            qr('🟢 تشغيل كل الحمايات', '.مضادات الكل تشغيل'),
            qr('🔴 تعطيل كل الحمايات', '.مضادات الكل ايقاف'),
            {
                name: 'cta_url',
                buttonParamsJson: JSON.stringify({
                    display_text: '📢 قناة البوت',
                    url: CHANNEL_LINK,
                    merchant_url: CHANNEL_LINK
                })
            }
        ];

        return sendInteractiveMessage(conn, chatId, bodyText, buttons, [m.sender], m);

    } catch (err) {
        console.error('[مضادات] خطأ:', err);
        try { await m.reply(`${EMOJI} ❌ *حدث خطأ:* ${err.message}`); } catch (e) {}
    }
};

handler.command = ['مضادات', 'مضاد', 'anti'];
handler.category = 'admins';

export default handler;