import { idsAreOwner } from '../core/group_auth.js';

/* ═══════════════════════════════════════════════════════════
   🃏 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — الحماية التلقائية (المضادات)
   📁 /home/container/plugins/مضادات_الحماية.js
   ✅ حذف + طرد فوري | 9 مضادات | تفعيل تلقائي للروابط والجهات
   🔎 للتشخيص: .فحص_الحماية
   ═══════════════════════════════════════════════════════════ */

const BRAND = {
    botName:     'KYRILLOS-MD',
    shortName:   'KYRILLOS-MD',
    channelId:   (global.channelJid || ''),
    channelName: 'KYRILLOS-MD',
    emoji:       '🃏'
};

const T = {
    divider:      '━━━━━━━━━━━━━━━',
    smallDivider: '━━━━━━━━━━━',
    endDivider:   '𓆩🃏𓆪 *⃝⃘︢︣֟፝ · ͟͟͞͞KYRILLOS-MD* 𖩃🃏𓆪'
};

/* ═══════════════════════════════════════════
   🔍 الأنماط
   ═══════════════════════════════════════════ */
const LINK_REGEX = /(https?:\/\/[^\s]+|www\.[^\s]+|chat\.whatsapp\.com\/[^\s]+|wa\.me\/[^\s]+|t\.me\/[^\s]+|telegram\.me\/[^\s]+|whatsapp\.com\/channel\/[^\s]+)/i;

const CURSE_WORDS = [
    'يلعن', 'العن', 'كس', 'طيز', 'زب', 'شرموط', 'عرص', 'خول', 'متناك', 'نيك', 'كسم',
    'لعنة', 'قحبة', 'زامل', 'خرا', 'كلب', 'حمار', 'غبي', 'أحمق', 'حقير', 'تافه',
    'احمق', 'فاحش', 'سافل', 'وقح', 'بغل', 'بهيم', 'حيوان'
];

const isContact = (m, text = '') => {
    return !!(
        m.message?.contactMessage ||
        m.message?.contactsArrayMessage ||
        m.message?.vcardMessage ||
        m.msg?.vcard ||
        m.msg?.contactMessage ||
        /BEGIN:VCARD/i.test(text) ||
        m.message?.documentMessage?.fileName?.toLowerCase()?.endsWith('.vcf') ||
        m.mtype === 'contactMessage' ||
        m.mtype === 'contactsArrayMessage'
    );
};

/* ═══════════════════════════════════════════
   🧠 أدوات
   ═══════════════════════════════════════════ */
const getNum = (jid) => {
    if (jid === null || jid === undefined) return null;
    const s = String(jid);
    if (!s) return null;
    return s.split('@')[0].split(':')[0] || null;
};

/* مجموعة أرقام من عدة معرّفات (رقم هاتف أو LID) */
const idsOf = (...vals) => {
    const s = new Set();
    vals.forEach(v => { const n = getNum(v); if (n) s.add(n); });
    return s;
};

const intersects = (a, b) => {
    for (const x of a) if (b.has(x)) return true;
    return false;
};

const senderIdsOf = (m) =>
    idsOf(m.sender, m.key?.participant, m.key?.participantAlt, m.key?.participantPn, m.senderPn);

const botIdsOf = (conn) =>
    idsOf(conn.user?.id, conn.user?.jid, conn.user?.lid, conn.user?.phoneNumber);

const participantIds = (p) =>
    idsOf(p?.id, p?.lid, p?.jid, p?.phoneNumber, p?.participant);

const isAdminFlag = (p) => p?.admin === 'admin' || p?.admin === 'superadmin';

const isOwnerUser = async (ids, conn) => idsAreOwner(conn, [...(ids || [])]);

const initDB = () => {
    if (!global.db) global.db = { data: { chats: {} } };
    if (!global.db.data) global.db.data = { chats: {} };
    if (!global.db.data.chats) global.db.data.chats = {};
    if (!global._gs) global._gs = {};
    return global.db.data.chats;
};

/* ─── جلب الإعدادات (تفعيل تلقائي مرة واحدة فقط لكل جروب) ─── */
const getSettings = (chatId) => {
    const chats = initDB();
    if (!chats[chatId]) chats[chatId] = {};
    if (!global._gs[chatId]) global._gs[chatId] = {};

    const c = chats[chatId];
    const g = global._gs[chatId];

    if (!c._antiInit) {
        if (c.antiLink === undefined && g.antiLink === undefined) {
            c.antiLink = true;
            g.antiLink = true;
        }
        if (c.antiContact === undefined && g.antiContact === undefined) {
            c.antiContact = true;
            g.antiContact = true;
        }
        c._antiInit = true;
    }

    return {
        get: (key) => c[key] === true || g[key] === true
    };
};

/* ─── كاش metadata المجموعة ─── */
const groupCache = new Map();
const getMeta = async (conn, chatId, force = false) => {
    const cached = groupCache.get(chatId);
    if (!force && cached && Date.now() - cached.time < 30_000) return cached.meta;
    try {
        const meta = await conn.groupMetadata(chatId);
        groupCache.set(chatId, { meta, time: Date.now() });
        return meta;
    } catch (e) {
        console.error('🃏 [anti] groupMetadata failed:', e.message);
        return null;
    }
};

const findParticipant = (meta, ids) =>
    meta?.participants?.find(p => intersects(participantIds(p), ids));

/* ─── إرسال ─── */
const sendMsg = async (conn, chatId, text, mentions = [], quoted = null) => {
    try {
        const opts = quoted ? { quoted } : {};
        if (mentions.length) opts.mentions = mentions;
        return await conn.sendMessage(chatId, { text, ...opts });
    } catch (e) {
        try { return await conn.sendMessage(chatId, { text }); } catch {}
    }
};

/* ─── سجل الأسباب (للتشخيص) ─── */
const logWhy = (chatId, m, text, reason) => {
    if (/فحص_الحماية/.test(text || '')) return;
    if (!global.__antiLog) global.__antiLog = {};
    const arr = global.__antiLog[chatId] || (global.__antiLog[chatId] = []);
    arr.push({
        t: Date.now(),
        who: getNum(m.sender) || '?',
        type: m.mtype || Object.keys(m.message || {})[0] || '?',
        reason
    });
    if (arr.length > 6) arr.shift();
};

const isGroupMsg = (m) => m.isGroup === true || (m.chat || '').endsWith('@g.us');

/* ═══════════════════════════════════════════
   🛡️ الحماية التلقائية
   ═══════════════════════════════════════════ */
const protect = async function (m, { conn, bot } = {}) {
    try {
        global.__antiHits = (global.__antiHits || 0) + 1;

        /* منع التنفيذ المزدوج لنفس الرسالة (all + before) */
        const mid = m.key?.id;
        if (mid) {
            if (!global.__antiSeen) global.__antiSeen = new Set();
            if (global.__antiSeen.has(mid)) return;
            global.__antiSeen.add(mid);
            setTimeout(() => global.__antiSeen.delete(mid), 60_000);
        }

        /* ─── في الجروبات فقط ─── */
        if (!isGroupMsg(m)) return;
        if (!m.sender) return;
        if (m.fromMe) return;
        if (m.isBaileys) return;

        const chatId = m.chat;
        const settings = getSettings(chatId);
        const text = (m.text || m.body || '').trim();

        /* ─── هل أي مضاد مفعّل؟ ─── */
        const anyActive = [
            'antiLink', 'antiContact', 'antiBots', 'antiCurse', 'antiSticker',
            'antiVideo', 'antiImage', 'antiAudio', 'antiAdmin'
        ].some(k => settings.get(k));

        if (!anyActive) return logWhy(chatId, m, text, 'لا يوجد مضاد مفعّل');

        /* ─── كشف المخالفة أولاً (قبل أي طلب شبكة) ─── */
        let violationType = null;

        if (settings.get('antiLink') && text && LINK_REGEX.test(text)) {
            violationType = '🔗 رابط';
        }
        else if (settings.get('antiContact') && isContact(m, text)) {
            violationType = '📇 جهة اتصال';
        }
        else if (settings.get('antiCurse') && text) {
            const lower = text.toLowerCase();
            if (CURSE_WORDS.some(w => lower.includes(w))) violationType = '🗣️ شتيمة';
        }
        else if (settings.get('antiSticker') && m.message?.stickerMessage) {
            violationType = '🎭 ستيكر';
        }
        else if (settings.get('antiVideo') && (m.message?.videoMessage || m.message?.videoNoteMessage)) {
            violationType = '🎬 فيديو';
        }
        else if (settings.get('antiImage') && m.message?.imageMessage) {
            violationType = '🖼️ صورة';
        }
        else if (settings.get('antiAudio') && (m.message?.audioMessage || m.message?.pttMessage)) {
            violationType = '🔉 صوت';
        }

        if (!violationType) return logWhy(chatId, m, text, 'لا مخالفة');

        /* ─── تجاهل المطورين ─── */
        const sIds = senderIdsOf(m);
        if (await isOwnerUser(sIds, conn)) {
            return logWhy(chatId, m, text, `مخالفة (${violationType}) لكن المرسل مطور → تم تجاهله`);
        }

        /* ─── تجاهل المشرفين ─── */
        const meta = await getMeta(conn, chatId);
        const senderP = findParticipant(meta, sIds);
        if (m.isAdmin === true || isAdminFlag(senderP)) {
            return logWhy(chatId, m, text, `مخالفة (${violationType}) لكن المرسل مشرف → تم تجاهله`);
        }

        /* ─── البوت لازم يكون مشرف ─── */
        const botP = findParticipant(meta, botIdsOf(conn));
        const botIsAdmin = m.isBotAdmin === true || isAdminFlag(botP);
        if (!botIsAdmin) {
            return logWhy(chatId, m, text,
                `مخالفة (${violationType}) لكن البوت غير مشرف أو لم يُتعرّف عليه في قائمة الأعضاء`);
        }

        /* ─── منع التكرار (10 ثواني) ─── */
        const key = `${chatId}_${m.sender}`;
        if (!global.__antiKicked) global.__antiKicked = new Set();
        if (global.__antiKicked.has(key)) return;
        global.__antiKicked.add(key);
        setTimeout(() => global.__antiKicked.delete(key), 10_000);

        const senderNum = getNum(m.sender);

        /* ─── 1) حذف الرسالة ─── */
        try {
            await conn.sendMessage(chatId, {
                delete: {
                    remoteJid: chatId,
                    fromMe: false,
                    id: m.key.id,
                    participant: m.key?.participant || m.sender
                }
            });
        } catch (err) {
            console.error('🃏 [anti] delete failed:', err.message);
        }

        /* ─── 2) طرد فوري ─── */
        try {
            await conn.groupParticipantsUpdate(chatId, [m.sender], 'remove');
            groupCache.delete(chatId);
            logWhy(chatId, m, text, `✅ تم الطرد (${violationType})`);

            return sendMsg(conn, chatId,
`> ${T.divider}
> 
> 🃏 *تم الطرد فوراً*
> 
> ${T.smallDivider}
> 
> 👤 @${senderNum}
> 📌 *السبب:* ${violationType}
> ⚡ *الإجراء:* حذف + طرد
> 
> 𓆩🃏𓆪 *KYRILLOS-MD* 𓆩🃏𓆪
> 
> ${T.endDivider}`, [m.sender], m);

        } catch (err) {
            console.error('🃏 [anti] kick failed:', err.message);
            logWhy(chatId, m, text, `فشل الطرد: ${err.message}`);
            return sendMsg(conn, chatId,
`> ${T.divider}
> 
> 🃏 *خطأ*
> 🍁 *تعذّر الطرد — تأكد أن البوت مشرف*
> 
> ${T.endDivider}`, [], m);
        }

    } catch (e) {
        console.error('🃏 [anti] general error:', e.message);
    }
};

/* ═══════════════════════════════════════════
   🔎 أمر التشخيص: .فحص_الحماية
   ═══════════════════════════════════════════ */
const handler = async (m, { conn, bot }) => {
    try {
        if (!isGroupMsg(m)) return m.reply('🃏 ❌ *هذا الأمر داخل الجروب فقط*');

        const chatId = m.chat;
        const meta = await getMeta(conn, chatId, true);
        const sIds = senderIdsOf(m);
        const senderP = findParticipant(meta, sIds);
        const botP = findParticipant(meta, botIdsOf(conn));
        const owner = await isOwnerUser(sIds, conn);
        const senderAdmin = m.isAdmin === true || isAdminFlag(senderP);

        if (!owner && !senderAdmin) {
            return m.reply('🃏 ❌ *هذا الأمر للمشرفين والمطورين فقط*');
        }

        const settings = getSettings(chatId);
        const on = (k) => settings.get(k) ? '🟢' : '🔴';
        const sample = meta?.participants?.[0];
        const log = (global.__antiLog?.[chatId] || []).slice().reverse();

        const logText = log.length
            ? log.map(e => {
                const ago = Math.max(0, Math.round((Date.now() - e.t) / 1000));
                return `• قبل ${ago}ث | ${e.who} | ${e.type}\n   ↳ ${e.reason}`;
            }).join('\n')
            : '— لا شيء مسجّل بعد (يعني الحماية لم تستلم أي رسالة منذ التشغيل)';

        const report =
`🃏 *فحص الحماية*
${T.divider}
🔁 عدد الرسائل التي استلمتها الحماية: *${global.__antiHits || 0}*
👥 جروب: ${m.isGroup === true ? 'نعم' : 'غير محدد من الإطار (تم الاعتماد على @g.us)'}
🆔 معرّفك: ${[...sIds].join(' / ')}
🤖 معرّف البوت: ${[...botIdsOf(conn)].join(' / ')}
${T.smallDivider}
👑 أنت مطور: ${owner ? 'نعم' : 'لا'}
🛡️ أنت مشرف: ${senderAdmin ? 'نعم' : 'لا'}
🤖 البوت مشرف: ${(m.isBotAdmin === true || isAdminFlag(botP)) ? 'نعم' : 'لا (أو لم يُعثر عليه في الأعضاء)'}
${T.smallDivider}
🔗 الروابط ${on('antiLink')} | 📇 الجهات ${on('antiContact')} | 🤖 البوتات ${on('antiBots')}
🗣️ الشتيمة ${on('antiCurse')} | 🎭 الستيكر ${on('antiSticker')} | 🎬 الفيديو ${on('antiVideo')}
🖼️ الصور ${on('antiImage')} | 🔉 الصوت ${on('antiAudio')} | 👑 الإشراف ${on('antiAdmin')}
${T.smallDivider}
🧾 شكل بيانات العضو: ${sample ? Object.keys(sample).join(', ') : 'غير متاح'}
📍 نمط العنونة: ${meta?.addressingMode || 'غير محدد'}
${T.smallDivider}
📜 *آخر الرسائل التي فحصتها الحماية:*
${logText}`;

        return m.reply(report);
    } catch (e) {
        return m.reply(`🃏 ❌ خطأ: ${e.message}`);
    }
};

/* ✅ الربط مع الإطار */
handler.all = protect;
handler.before = protect;

handler.command = ['فحص_الحماية'];
handler.category = 'admins';
handler.enabled = true;
handler.autoLoad = true;

export default handler;