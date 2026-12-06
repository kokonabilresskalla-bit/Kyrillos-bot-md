/* ═══════════════════════════════════════════════════════════
   🤖 ذكاء اصطناعي للمجموعات — عبر Google Gemini API
   📁 plugins/ذكاء.js
   ───────────────────────────────────────────────────────────
   التشغيل داخل المجموعة (للمشرفين):
   ◈ .ذكاء_on          وضع ذكي: يرد عند المنشن أو الرد على رسالته أو مناداته (بوت ...)
   ◈ .ذكاء_on الكل     يشارك في الحديث بشكل طبيعي (للمجموعات الصغيرة فقط)
   ◈ .ذكاء_off         إيقاف الذكاء في المجموعة
   الاستعمال المباشر:
   ◈ .ذكاء سؤالك       أو بالرد على رسالة لشرحها
   للجميع: .ذكاء فحص  |  للمالك: .ذكاء مفتاح KEY ثم .ذكاء نموذج NAME
   ═══════════════════════════════════════════════════════════ */

const GEMINI_KEY = String(process.env.GEMINI_API_KEY || '').trim(); // لا تحفظ مفاتيح الخدمة داخل ملفات المشروع
const ADMINS_ONLY = true;              // true: تشغيل/إيقاف الذكاء للمشرفين فقط، false: لأي عضو
const DEFAULT_MODEL = 'gemini-2.5-flash';
const API = 'https://generativelanguage.googleapis.com/v1beta';
const USER_COOLDOWN_MS = 6000;         // للأمر المباشر
const MAX_CHARS = 3500;
const HISTORY_MAX = 10;                // عدد الرسائل التي يتذكرها في كل مجموعة
const HISTORY_IDLE_MS = 30 * 60 * 1000;

const SYSTEM =
    'أنت مساعد ذكي داخل مجموعة واتساب. أجب بالعربية الواضحة وبإيجاز (أقل من 10 أسطر) ما لم يُطلب غير ذلك. ' +
    'لا تستعمل جداول ولا عناوين Markdown. إن كان السؤال غامضاً فاطلب توضيحاً بجملة واحدة.';

const SYSTEM_GROUP =
    'أنت عضو ذكي ولطيف في مجموعة واتساب عربية، تتحدث بأسلوب طبيعي وودود ومختصر (جملتان إلى خمس غالباً). ' +
    'كل رسالة تصلك تبدأ باسم صاحبها ثم نقطتين. لا تكرر الاسم في كل رد. لا تستعمل Markdown ولا جداولاً. ' +
    'لا تدّعِ معرفة ما لا تعرفه، ولا تقدّم نصائح طبية أو قانونية أو مالية قاطعة.';

const SYSTEM_ALL =
    SYSTEM_GROUP +
    ' أنت تقرأ حديث المجموعة كله. لا ترد على كل رسالة: ردّ فقط إذا كانت الرسالة سؤالاً أو طلب مساعدة أو موضوعاً تستطيع إضافة قيمة فيه. ' +
    'إن كانت الرسالة دردشة عادية بين الأعضاء أو لا تحتاج رداً فاكتب كلمة SKIP فقط بدون أي شيء آخر.';

const userCooldown = new Map();
const chatCooldown = new Map();
const history = new Map();

const numOf = (jid = '') => String(jid).split('@')[0].split(':')[0];
const getKey = () => global.db?.data?.aiKey || GEMINI_KEY;
const getModel = () => global.db?.data?.aiModel || DEFAULT_MODEL;
const chatsDb = () => {
    if (!global.db.data.aiChats) global.db.data.aiChats = {};
    return global.db.data.aiChats;
};

/* ───────── الاتصال بـ Gemini ───────── */
async function callGemini(contents, system = SYSTEM) {
    const res = await fetch(`${API}/models/${getModel()}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': getKey() },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            generationConfig: { maxOutputTokens: 900, temperature: 0.8 }
        }),
        signal: AbortSignal.timeout(30000)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);

    const out = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
    if (!out) throw new Error(data?.promptFeedback?.blockReason ? 'رفضت الخدمة هذا السؤال' : 'رد فارغ من الخدمة');
    return out;
}

/* ───────── ذاكرة المحادثة القصيرة ───────── */
function pushHistory(chat, role, text) {
    let h = history.get(chat);
    if (!h || Date.now() - h.t > HISTORY_IDLE_MS) h = { t: Date.now(), items: [] };
    h.t = Date.now();
    h.items.push({ role, text });
    if (h.items.length > HISTORY_MAX) h.items = h.items.slice(-HISTORY_MAX);
    history.set(chat, h);
}

function toContents(chat) {
    const items = history.get(chat)?.items || [];
    const out = [];
    for (const it of items) {
        const last = out[out.length - 1];
        if (last && last.role === it.role) last.parts[0].text += '\n' + it.text;
        else out.push({ role: it.role, parts: [{ text: it.text }] });
    }
    while (out.length && out[0].role !== 'user') out.shift();
    return out;
}

/* ───────── الأوامر ───────── */
let handler = async (m, { conn, text, usedPrefix, command, isOwner, isAdmin }) => {
    const t = (text || '').trim();
    const cmd = String(command || '').toLowerCase();

    /* ───── تشغيل / إيقاف الذكاء في المجموعة ───── */
    if (['ذكاء_on', 'ذكاء_اون', 'ai_on'].includes(cmd)) {
        if (!m.isGroup) return m.reply('🚫 هذا الأمر يعمل داخل المجموعات فقط.');
        if (ADMINS_ONLY && !isAdmin && !isOwner) return global.dfail ? global.dfail('admin', m, conn) : m.reply('🚫 للمشرفين فقط.');
        if (!getKey()) {
            return m.reply('⚠️ لم يُضبط مفتاح الذكاء بعد.\n' + (isOwner ? `اكتب: ${usedPrefix}ذكاء مفتاح مفتاحك` : 'اطلب من مالك البوت إعداده.'));
        }

        const all = /^(الكل|all)$/i.test(t);
        chatsDb()[m.chat] = all ? 'all' : 'smart';

        return m.reply(all
            ? '✅ تم تشغيل الذكاء *بوضع المشاركة الطبيعية*.\nسأقرأ الحديث وأشارك عندما أستطيع الإفادة.\n⚠️ مناسب للمجموعات الصغيرة، ويستهلك حصة الخدمة بسرعة.\nللإيقاف: ' + usedPrefix + 'ذكاء_off'
            : '✅ تم تشغيل الذكاء في هذه المجموعة.\nأرد عندما:\n◈ تمنشنني\n◈ أو ترد على رسالة مني\n◈ أو تبدأ رسالتك بـ: بوت ...\nللمشاركة الطبيعية: ' + usedPrefix + 'ذكاء_on الكل\nللإيقاف: ' + usedPrefix + 'ذكاء_off');
    }

    if (['ذكاء_off', 'ذكاء_اوف', 'ai_off'].includes(cmd)) {
        if (!m.isGroup) return m.reply('🚫 هذا الأمر يعمل داخل المجموعات فقط.');
        if (ADMINS_ONLY && !isAdmin && !isOwner) return global.dfail ? global.dfail('admin', m, conn) : m.reply('🚫 للمشرفين فقط.');
        if (!chatsDb()[m.chat]) return m.reply('ℹ️ الذكاء متوقف أصلاً في هذه المجموعة.');
        delete chatsDb()[m.chat];
        history.delete(m.chat);
        return m.reply('🛑 تم إيقاف الذكاء في هذه المجموعة.');
    }

    /* ───── أوامر المالك ───── */
    const km = /^(مفتاح|key)\s+(\S+)$/i.exec(t);
    if (km) {
        if (!isOwner) return m.reply('🚫 هذا الأمر للمالك فقط.');
        global.db.data.aiKey = km[2];
        return m.reply('✅ تم حفظ المفتاح.\n⚠️ احذف رسالتك التي فيها المفتاح من المحادثة، ثم جرّب: ' + usedPrefix + 'ذكاء فحص');
    }

    const mm = /^(نموذج|model)\s+(\S+)$/i.exec(t);
    if (mm) {
        if (!isOwner) return m.reply('🚫 هذا الأمر للمالك فقط.');
        global.db.data.aiModel = mm[2].replace(/^models\//, '');
        return m.reply(`✅ النموذج الحالي: ${getModel()}`);
    }

    if (/^(فحص|test)$/i.test(t)) {
        if (!getKey()) return m.reply('⚠️ لا يوجد مفتاح.\nاكتب: ' + usedPrefix + 'ذكاء مفتاح مفتاحك');
        let rep = `🔬 *فحص الذكاء الاصطناعي*\n◈ النموذج الحالي: ${getModel()}\n◈ مجموعات مفعّلة: ${Object.keys(chatsDb()).length}\n`;
        try {
            const r = await fetch(`${API}/models?pageSize=100`, {
                headers: { 'x-goog-api-key': getKey() },
                signal: AbortSignal.timeout(15000)
            });
            const d = await r.json();
            if (!r.ok) throw new Error(d?.error?.message || `HTTP ${r.status}`);
            const names = (d.models || [])
                .filter(x => (x.supportedGenerationMethods || []).includes('generateContent'))
                .map(x => x.name.replace(/^models\//, ''))
                .filter(n => /gemini/i.test(n));
            rep += `◈ المفتاح: يعمل ✅\n◈ نماذج متاحة (أول 8):\n${names.slice(0, 8).map(n => '  • ' + n).join('\n') || '  لا شيء'}`;
            rep += `\n\nلتغيير النموذج: ${usedPrefix}ذكاء نموذج الاسم`;
        } catch (e) {
            rep += `◈ المفتاح: فشل ❌\n${String(e.message || e).slice(0, 150)}`;
        }
        return m.reply(rep);
    }

    /* ───── سؤال مباشر ───── */
    if (!getKey()) {
        return m.reply('⚠️ لم يُضبط مفتاح الذكاء الاصطناعي بعد.\n' + (isOwner ? `اكتب: ${usedPrefix}ذكاء مفتاح مفتاحك` : 'اطلب من مالك البوت إعداده.'));
    }

    const quoted = (m.quoted?.text || m.quoted?.caption || '').trim();
    if (!t && !quoted) {
        return m.reply(`🤖 اكتب سؤالك بعد الأمر.\nمثال: ${usedPrefix}ذكاء اشرح لي الذكاء الاصطناعي ببساطة\nأو رُدّ على رسالة بالأمر لأشرحها.\n\nلتشغيل الذكاء في المجموعة: ${usedPrefix}ذكاء_on`);
    }

    if (Date.now() - (userCooldown.get(m.sender) || 0) < USER_COOLDOWN_MS) {
        return m.reply('⏳ انتظر ثوانٍ قليلة قبل سؤالك التالي.');
    }
    userCooldown.set(m.sender, Date.now());

    const prompt = quoted
        ? `الرسالة التالية وردت في المحادثة:\n"""${quoted.slice(0, 2000)}"""\n\nالطلب: ${t || 'اشرح هذه الرسالة باختصار.'}`
        : t.slice(0, 2000);

    try { await m.react('⏳'); } catch {}
    try {
        let answer = await callGemini([{ role: 'user', parts: [{ text: prompt }] }]);
        if (answer.length > MAX_CHARS) answer = answer.slice(0, MAX_CHARS) + '…';
        await conn.sendMessage(m.chat, { text: `🤖 ${answer}` }, { quoted: m });
        try { await m.react('✅'); } catch {}
    } catch (e) {
        console.error('[AI]', e);
        try { await m.react('❌'); } catch {}
        m.reply('⚠️ تعذر الحصول على جواب.\n◈ ' + String(e.message || e).slice(0, 150));
    }
};

/* ═══════════════════════════════════════════
   💬 الرد التلقائي في المجموعات المفعّلة
   ═══════════════════════════════════════════ */
handler.before = async function (m, { conn }) {
    try {
        if (!m.isGroup || m.fromMe || m.isBaileys) return false;

        const mode = global.db?.data?.aiChats?.[m.chat];
        if (!mode || !getKey()) return false;

        const raw = (m.text || '').trim();
        if (raw.length < 2) return false;
        if (/^[.!#$/,;]/.test(raw)) return false;   // لا نتدخل في الأوامر

        /* هل خوطب البوت؟ */
        const botNums = [conn.user?.id, conn.user?.lid].filter(Boolean).map(numOf);
        const mentioned = (m.mentionedJid || []).some(j => botNums.includes(numOf(j)));
        const repliedToBot = !!m.quoted && (m.quoted.fromMe || botNums.includes(numOf(m.quoted.sender || '')));
        const called = /^(يا\s*)?(بوت|ذكاء|جيمني|ai)(\s|[،,:!؟?]|$)/i.test(raw);
        const addressed = mentioned || repliedToBot || called;

        if (mode === 'smart' && !addressed) return false;
        if (mode === 'all' && !addressed && raw.length < 4) return false;

        /* مهلة لكل مجموعة (حماية من الإزعاج واستهلاك الحصة) */
        const gap = mode === 'all' ? 12000 : 3000;
        if (Date.now() - (chatCooldown.get(m.chat) || 0) < gap) return false;
        chatCooldown.set(m.chat, Date.now());

        const clean = raw.replace(/@\d{5,}/g, '').replace(/^(يا\s*)?(بوت|ذكاء|جيمني|ai)[\s،,:!؟?]*/i, '').trim() || raw;
        const name = (m.pushName || 'عضو').slice(0, 30);
        pushHistory(m.chat, 'user', `${name}: ${clean.slice(0, 1500)}`);

        try { await conn.sendPresenceUpdate('composing', m.chat); } catch {}

        let answer = await callGemini(toContents(m.chat), mode === 'all' ? SYSTEM_ALL : SYSTEM_GROUP);
        if (/^\s*SKIP\s*$/i.test(answer)) return false;
        if (answer.length > MAX_CHARS) answer = answer.slice(0, MAX_CHARS) + '…';

        pushHistory(m.chat, 'model', answer);
        await conn.sendMessage(m.chat, { text: answer }, { quoted: m });
        return false;
    } catch (e) {
        console.error('[AI auto]', e);
        return false;   // لا نرسل رسائل خطأ تلقائية حتى لا نُغرق المجموعة
    }
};

handler.help = ['ذكاء', 'ذكاء_on', 'ذكاء_off'];
handler.tags = ['ai'];
handler.command = ['ذكاء', 'ai', 'اسال', 'deepai', 'جيمني', 'ذكاء_on', 'ذكاء_off', 'ذكاء_اون', 'ذكاء_اوف', 'ai_on', 'ai_off'];

export default handler;