// rashq_auto_react.js  —  تفاعل تلقائي مع منشورات القناة (الرئيسي + الفرعيون)
// .رشق          → حالة + زرّا (تفعيل / إيقاف)
// .رشق_فحص      → تشخيص كامل
// .رشق_تجربة    → تفاعل فوري على آخر منشور (أو رقم منشور: .رشق_تجربة 1731)
// .رشق_متابعة   → يجعل كل الحسابات تتابع القناة (ليصلها كل منشور فوراً)
// .رشق_قناة X   → اعتماد قناة (رابط أو معرّف @newsletter)
// مفعّل افتراضياً ويبقى مفعّلاً بعد إعادة التشغيل (data/rashq.json)

import fs from 'fs';
import path from 'path';
import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';

// ───────────── الإعدادات ─────────────
const DEFAULT_INVITES = [(global.channelJid || '')]; // معرّف قناتك
const OLD_INVITE = '0029VbD2LYO3mFY2L9H5lB3u';
const POLL_MS = 15000;
const SUBSCRIBE_MS = 4 * 60e3;
const MODE_CACHE_MS = 10 * 60e3;

// عند وضع UNKNOWN نستخدم الإيموجيات الأساسية لأنها مقبولة في كل الأوضاع
const BASIC_POOL = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const ALL_POOL = ['❤️', '👍', '😍', '🔥', '😮', '😂', '🙏', '💯'];

// ───────────── الحفظ الدائم ─────────────
const DIR = path.join(process.cwd(), 'data');
const FILE = path.join(DIR, 'rashq.json');
let state = { enabled: true, invites: [...DEFAULT_INVITES], jids: {}, lastIds: {} };

function load() {
    try {
        if (fs.existsSync(FILE)) {
            const d = JSON.parse(fs.readFileSync(FILE, 'utf8'));
            state = { ...state, ...d };
            if (!Array.isArray(state.invites) || !state.invites.length) state.invites = [...DEFAULT_INVITES];
            state.invites = state.invites.map((i) => (i === OLD_INVITE && !state.jids?.[i] ? DEFAULT_INVITES[0] : i));
            state.invites = [...new Set(state.invites)];
        }
    } catch (e) { console.error('[رشق] load error:', e.message); }
}
function save() {
    try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(state, null, 2)); }
    catch (e) { console.error('[رشق] save error:', e.message); }
}
load();

// ───────────── أدوات ─────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = rand(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const errMsg = (e) => String(e?.message || e).split('\n')[0].slice(0, 90);
const stats = { events: 0, lastEvent: null, reacted: 0, lastReact: null };

// الحسابات المتصلة فعلاً (نستبعد المغلق)، والرئيسي في آخر القائمة إن كان مشكوكاً فيه
function getAccounts() {
    const all = [...(Array.isArray(global.conns) ? global.conns : []), global.conn];
    const seen = new Set();
    return all
        .map((c) => c?.sock || c?.conn || c)
        .filter((c) => {
            if (!c || !c.user || typeof c.newsletterReactMessage !== 'function') return false;
            const rs = c.ws?.socket?.readyState ?? c.ws?.readyState;
            if (rs === 2 || rs === 3) return false;
            if (c.ws?.isClosed || c.ws?.isClosing) return false;
            const id = (c.user.jid || c.user.id || '').split(':')[0].split('@')[0];
            if (!id || seen.has(id)) return false;
            seen.add(id);
            return true;
        });
}

// ينفّذ العملية على الحسابات واحداً تلو الآخر حتى ينجح أحدها
async function tryAcc(fn, { max = 5, accept = (r) => r != null } = {}) {
    let err = null;
    for (const c of getAccounts().slice(0, max)) {
        try {
            const r = await fn(c);
            if (accept(r)) return { r, c };
        } catch (e) { err = e; }
    }
    return { r: null, c: null, err };
}

// ───────────── القناة ووضعها ─────────────
const resolveErr = {};
async function resolveJid(invite) {
    if (invite.endsWith('@newsletter')) return invite;
    if (state.jids[invite]) return state.jids[invite];
    const { r, err } = await tryAcc((c) => c.newsletterMetadata('invite', invite), { max: 4, accept: (m) => m?.id });
    if (r?.id) { state.jids[invite] = r.id; delete resolveErr[invite]; save(); return r.id; }
    resolveErr[invite] = err ? errMsg(err) : 'ردّ فارغ — الرابط غير صحيح أو القناة غير موجودة';
    return null;
}

const modeCache = {};
async function getMode(jid) {
    const hit = modeCache[jid];
    if (hit && Date.now() - hit.t < MODE_CACHE_MS) return hit.mode;
    const { r } = await tryAcc((c) => c.newsletterMetadata('jid', jid), { max: 4, accept: (m) => m?.id });
    const mode = r
        ? (r.reaction_codes?.value || r.reaction_codes || r.thread_metadata?.settings?.reaction_codes?.value || 'UNKNOWN').toString().toUpperCase()
        : 'UNKNOWN';
    if (r) modeCache[jid] = { mode, t: Date.now() };
    return mode;
}

// ───────────── جلب آخر المنشورات ─────────────
// استعلام خام (لا يعتمد على دوال الجلب الجاهزة في المكتبة)
const tag = (c) => (typeof c.generateMessageTag === 'function' ? c.generateMessageTag() : String(Date.now()));
const VARIANTS = [
    (c, j) => c.newsletterFetchMessages('jid', j, 10),
    (c, j) => c.newsletterFetchMessages(j, 10, 0, 0),
    (c, j) => c.query({ tag: 'iq', attrs: { id: tag(c), type: 'get', xmlns: 'newsletter', to: j }, content: [{ tag: 'message_updates', attrs: { count: '10' } }] }),
    (c, j) => c.query({ tag: 'iq', attrs: { id: tag(c), type: 'get', xmlns: 'newsletter', to: 's.whatsapp.net' }, content: [{ tag: 'messages', attrs: { type: 'jid', jid: j, count: '10', after: '1' } }] }),
];

// يستخرج أرقام المنشورات من أي شكل للردّ (مصفوفة أو عقدة خام أو كائن)
function deepIds(x, out = [], depth = 0) {
    if (x == null || depth > 7) return out;
    if (Array.isArray(x)) { x.forEach((i) => deepIds(i, out, depth + 1)); return out; }
    if (typeof x !== 'object' || Buffer.isBuffer(x) || x instanceof Uint8Array) return out;
    for (const k of Object.keys(x)) {
        if ((k === 'server_id' || k === 'serverId') && x[k] != null) out.push(Number(x[k]));
        else deepIds(x[k], out, depth + 1);
    }
    return out;
}

function extractIds(res) {
    let ids = deepIds(res).filter((n) => Number.isFinite(n) && n > 0);
    if (!ids.length && Array.isArray(res)) { // احتياط: عناصر فيها id رقمي
        ids = res.map((x) => Number(x?.id)).filter((n) => Number.isFinite(n) && n > 0);
    }
    return ids;
}

const rawOf = (res) => {
    try { return JSON.stringify(res, (k, v) => (typeof v === 'bigint' ? v.toString() : v))?.slice(0, 90) ?? String(res); }
    catch { return typeof res; }
};

const diag = { last: null, lastErrLog: 0 };
let goodVariant = 0;

// full=true → تقرير كامل لكل الصيغ على أول حسابين
async function fetchLatestIds(jid, full = false) {
    const report = [];
    let best = null;
    const accounts = getAccounts().slice(0, full ? 2 : 3);
    for (let a = 0; a < accounts.length && !(best && !full); a++) {
        for (let i = 0; i < VARIANTS.length; i++) {
            const v = (goodVariant + i) % VARIANTS.length;
            try {
                const res = await VARIANTS[v](accounts[a], jid);
                const ids = extractIds(res);
                report.push({ a: a + 1, v: v + 1, ok: true, n: ids.length, raw: ids.length ? '' : rawOf(res) });
                if (ids.length && !best) { best = { v, ids }; }
            } catch (e) {
                report.push({ a: a + 1, v: v + 1, ok: false, err: errMsg(e) });
            }
            if (best && !full) break;
        }
    }
    if (best) goodVariant = best.v;
    diag.last = { t: Date.now(), jid, report };
    return { ids: best?.ids || null, report };
}

// ───────────── التفاعل ─────────────
const done = new Set();

async function reactToPost(jid, serverId) {
    const key = `${jid}:${serverId}`;
    if (done.has(key)) return;
    done.add(key);
    if (done.size > 500) done.delete(done.values().next().value);

    const accounts = getAccounts();
    if (!accounts.length) { console.error('[رشق] لا توجد حسابات متصلة'); return; }

    const mode = await getMode(jid);
    if (mode === 'NONE') { console.log('[رشق] التفاعلات معطلة في القناة'); return; }
    const pool = shuffle(mode === 'ALL' ? ALL_POOL : BASIC_POOL);

    let ok = 0;
    for (let i = 0; i < accounts.length; i++) {
        const emoji = pool[i % pool.length];
        for (let attempt = 1; attempt <= 2; attempt++) {
            try {
                await accounts[i].newsletterReactMessage(jid, String(serverId), emoji);
                ok++;
                break;
            } catch (e) {
                if (attempt === 2) console.error(`[رشق] فشل حساب ${i + 1}:`, errMsg(e));
                else await sleep(1500);
            }
        }
        await sleep(rand(150, 900));
    }
    stats.reacted += ok;
    stats.lastReact = { t: Date.now(), post: serverId, ok, total: accounts.length };
    console.log(`[رشق] منشور ${serverId}: تفاعل من ${ok}/${accounts.length} حساب`);
}

// ───────────── الفحص الدوري ─────────────
let busy = false;
async function pollOnce() {
    if (busy || !state.enabled) return;
    busy = true;
    try {
        for (const invite of state.invites) {
            const jid = await resolveJid(invite);
            if (!jid) continue;
            const { ids, report } = await fetchLatestIds(jid);
            if (!ids || !ids.length) {
                if (Date.now() - diag.lastErrLog > 60000) {
                    diag.lastErrLog = Date.now();
                    console.error('[رشق] تعذر جلب منشورات القناة:', JSON.stringify(report.slice(0, 6)));
                }
                continue;
            }
            const max = Math.max(...ids);
            const last = state.lastIds[jid];
            if (last === undefined) { state.lastIds[jid] = max; save(); continue; } // نقطة البداية
            const fresh = ids.filter((n) => n > last).sort((a, b) => a - b).slice(-3);
            if (fresh.length) { state.lastIds[jid] = max; save(); }
            for (const id of fresh) await reactToPost(jid, id);
        }
    } catch (e) { console.error('[رشق] poll error:', errMsg(e)); }
    finally { busy = false; }
}

// اشتراك الحسابات المتصلة في التحديثات الحيّة ليصل المنشور فور نزوله
async function subscribeLive() {
    const jids = [];
    for (const inv of state.invites) { const j = await resolveJid(inv); if (j) jids.push(j); }
    for (const c of getAccounts().slice(0, 6)) {
        if (typeof c.subscribeNewsletterUpdates !== 'function') continue;
        for (const j of jids) await c.subscribeNewsletterUpdates(j).catch(() => {});
    }
}

if (global.__rashqPoll) clearInterval(global.__rashqPoll);
if (global.__rashqSub) clearInterval(global.__rashqSub);
global.__rashqPoll = setInterval(() => pollOnce().catch(() => {}), POLL_MS);
global.__rashqSub = setInterval(() => subscribeLive().catch(() => {}), SUBSCRIBE_MS);
setTimeout(() => { subscribeLive().catch(() => {}); pollOnce().catch(() => {}); }, 10000);

// ───────────── التقاط المنشور فور وصوله ─────────────
const seenEv = new Set();
stats.samples = [];

const firstNum = (arr) => { const n = arr.map(Number).filter((v) => Number.isFinite(v) && v > 0); return n.length ? Math.max(...n) : null; };

async function handleNL(msg, type) {
    try {
        const jid = msg?.key?.remoteJid || msg?.chat;
        if (!jid?.endsWith?.('@newsletter')) return;
        const evKey = `${jid}:${msg?.key?.id}`;
        const firstTime = !seenEv.has(evKey);
        if (firstTime) {
            seenEv.add(evKey);
            if (seenEv.size > 800) seenEv.delete(seenEv.values().next().value);
            stats.events++;
        }
        const sid = firstNum([...deepIds(msg.key), msg.server_id, msg.serverId]);
        if (firstTime) {
            stats.lastEvent = { t: Date.now(), jid, sid };
            if (stats.samples.length < 3) {
                let k = ''; try { k = JSON.stringify(msg.key); } catch {}
                stats.samples.push(`نوع=${type || '?'} مفتاح=${(k || '').slice(0, 110)} ختم=${msg.messageTimestamp ?? '-'}`);
            }
        }
        if (!state.enabled) return;
        if (!state.invites.includes(jid) && !Object.values(state.jids).includes(jid)) return;
        if (!sid) return;

        // نتجاهل المنشورات القديمة (تحميل سجل) أو الأحداث غير الحيّة
        const ts = Number(msg.messageTimestamp);
        const old = type && type !== 'notify' || (ts > 0 && Date.now() / 1000 - ts > 600);
        const last = state.lastIds[jid];
        if (last === undefined || sid > last) { state.lastIds[jid] = sid; save(); }
        if (old) return;
        await reactToPost(jid, sid);
    } catch (e) { console.error('[رشق] event error:', errMsg(e)); }
}

// الاستماع للأحداث الخام مباشرة (قبل smsg الذي قد يحذف server_id)
const hookFn = (u) => { for (const msg of u?.messages || []) handleNL(msg, u?.type).catch(() => {}); };
function hookAccounts() {
    for (const c of getAccounts()) {
        try { c.ev?.off?.('messages.upsert', hookFn); c.ev?.on?.('messages.upsert', hookFn); } catch { /* تجاهل */ }
    }
}
if (global.__rashqHook) clearInterval(global.__rashqHook);
global.__rashqHook = setInterval(hookAccounts, 20000);
setTimeout(hookAccounts, 3000);

// احتياط: عبر معالج البوت (قد يكون المفتاح فيه بلا server_id)
async function all(m) { await handleNL(m, 'notify'); }

// ───────────── التشخيص ─────────────
const ago = (t) => (t ? `${Math.round((Date.now() - t) / 1000)} ثانية` : 'لم يحدث');

async function runDiagnostics() {
    const out = ['*🔎 فحص الرشق*'];
    const accs = getAccounts();
    out.push(`الحالة: ${state.enabled ? '🟢 مفعّل' : '🔴 متوقف'}`);
    out.push(`الحسابات المتصلة: ${accs.length} (global.conns = ${Array.isArray(global.conns) ? global.conns.length : 'غير موجود'})`);
    out.push(`أحداث القناة الواردة: ${stats.events} — آخر حدث: ${ago(stats.lastEvent?.t)}${stats.lastEvent ? ' (رقم ' + stats.lastEvent.sid + ')' : ''}`);
    for (const smp of stats.samples) out.push('  عيّنة حدث: ' + smp);
    out.push(`تفاعلات مُرسلة: ${stats.reacted}${stats.lastReact ? ` — آخرها منشور ${stats.lastReact.post} من ${stats.lastReact.ok}/${stats.lastReact.total}` : ''}`);
    if (!accs.length) { out.push('❌ لا يوجد أي حساب متصل'); return out.join('\n'); }

    for (const invite of state.invites) {
        const jid = await resolveJid(invite);
        out.push(`\nالقناة: ${invite.endsWith('@newsletter') ? invite : invite.slice(0, 8) + '…'}`);
        if (!jid) {
            out.push('❌ تعذر تحويل الرابط إلى معرّف القناة');
            out.push('السبب: ' + (resolveErr[invite] || 'غير معروف'));
            continue;
        }
        delete modeCache[jid];
        out.push(`وضع التفاعلات: ${await getMode(jid)}`);
        out.push(`آخر منشور مسجّل: ${state.lastIds[jid] ?? 'لم يُسجَّل بعد'}`);
        const { ids, report } = await fetchLatestIds(jid, true);
        out.push(`جلب المنشورات: ${ids ? '✅ أعلى رقم ' + Math.max(...ids) : '❌ لم يرجع منشورات'}`);
        for (const r of report) {
            out.push(r.ok
                ? `  ح${r.a}/ص${r.v}: عدد=${r.n}${r.raw ? ' ردّ=' + r.raw : ''}`
                : `  ح${r.a}/ص${r.v}: خطأ ${r.err}`);
        }
    }
    return out.join('\n');
}

// ───────────── الأمر والأزرار ─────────────
async function sendButtons(conn, chat, text, quoted) {
    const buttons = [
        { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '✅ تفعيل الرشق', id: '.رشق_تفعيل' }) },
        { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '⛔ إيقاف الرشق', id: '.رشق_ايقاف' }) },
    ];
    const msg = generateWAMessageFromContent(chat, {
        viewOnceMessage: {
            message: {
                interactiveMessage: proto.Message.InteractiveMessage.fromObject({
                    body: { text },
                    footer: { text: '⚡ الرشق التلقائي' },
                    header: { hasMediaAttachment: false, title: '🚀 رشق القناة' },
                    nativeFlowMessage: { buttons },
                }),
            },
        },
    }, { userJid: conn.user.jid, quoted });
    await conn.relayMessage(chat, msg.message, { messageId: msg.key.id });
}

const statusText = () =>
    `*الحالة:* ${state.enabled ? '🟢 مفعّل' : '🔴 متوقف'}\n` +
    `*القنوات:* ${state.invites.length}\n` +
    `*الحسابات المتصلة:* ${getAccounts().length} (رئيسي + فرعي)\n\n` +
    `يتفاعل تلقائياً مع كل منشور جديد فور نزوله.`;

const CHANNEL_RE_LINK = /whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i;
const CHANNEL_RE_JID = /(\d{10,}@newsletter)/;
const pickChannel = (t) => { const x = (t || '').match(CHANNEL_RE_JID) || (t || '').match(CHANNEL_RE_LINK); return x ? x[1] : null; };

let handler = async (m, { conn, text, command }) => {
    const cmd = command || (m.text || '').replace(/^[.!#/]/, '').split(/\s+/)[0];

    if (cmd === 'رشق_تفعيل') {
        state.enabled = true; save();
        pollOnce().catch(() => {});
        return m.reply('✅ *تم تفعيل الرشق التلقائي.*\nسيبقى مفعّلاً حتى تطلب إيقافه.');
    }
    if (cmd === 'رشق_ايقاف') {
        state.enabled = false; save();
        return m.reply('⛔ *تم إيقاف الرشق التلقائي.*\nاكتب .رشق لإعادة تفعيله.');
    }
    if (cmd === 'رشق_متابعة') {
        const jid = await resolveJid(state.invites[0]);
        if (!jid) return m.reply('❌ تعذر قراءة القناة.');
        const accs = getAccounts();
        await m.reply(`⏳ جاري جعل ${accs.length} حساب يتابع القناة ليصله كل منشور فور نزوله ...`);
        let ok = 0;
        for (const c of accs) {
            try { await c.newsletterFollow(jid); ok++; } catch (e) { if (/already|exist|subscribed/i.test(String(e?.message))) ok++; }
            await sleep(rand(500, 1500));
        }
        subscribeLive().catch(() => {});
        return m.reply(`✅ تمت المتابعة من ${ok}/${accs.length} حساب.\nانشر منشوراً جديداً ثم أرسل .رشق_فحص لترى هل وصلت الأحداث.`);
    }

    if (cmd === 'رشق_فحص') return m.reply(await runDiagnostics());

    if (cmd === 'رشق_تجربة') {
        const jid = await resolveJid(state.invites[0]);
        if (!jid) return m.reply('❌ تعذر قراءة القناة.');
        let id = Number((text || '').trim());
        if (!id) {
            const { ids } = await fetchLatestIds(jid);
            id = ids ? Math.max(...ids) : 0;
        }
        if (!id) return m.reply('❌ لم أستطع تحديد منشور تلقائياً.\nاكتب رقم المنشور (آخر جزء من رابطه): .رشق_تجربة 1731');
        done.delete(`${jid}:${id}`);
        await m.reply(`⏳ تجربة التفاعل على المنشور ${id} ...`);
        await reactToPost(jid, id);
        return m.reply(`✔️ انتهت التجربة: ${stats.lastReact ? `${stats.lastReact.ok}/${stats.lastReact.total} حساب` : ''}\nشاهد القناة، ثم أرسل .رشق_فحص.`);
    }

    const ch = pickChannel(text);

    if (cmd === 'رشق_قناة') {
        if (!ch) return m.reply('اكتب: .رشق_قناة <رابط القناة أو المعرّف @newsletter>');
        const jid = await resolveJid(ch);
        if (!jid) return m.reply('❌ تعذر قراءة القناة.\nالسبب: ' + (resolveErr[ch] || 'غير معروف'));
        state.invites = [ch]; state.lastIds = {}; save();
        return m.reply('✅ تم اعتماد هذه القناة وحدها للرشق التلقائي.\n' + jid);
    }

    if (ch) { // .رشق <قناة> → إضافة
        const jid = await resolveJid(ch);
        if (!jid) return m.reply('❌ تعذر قراءة القناة.\nالسبب: ' + (resolveErr[ch] || 'غير معروف'));
        if (!state.invites.includes(ch)) { state.invites.push(ch); save(); }
        return m.reply(`✅ تمت إضافة القناة للرشق التلقائي.\n*القنوات الآن:* ${state.invites.length}`);
    }

    await sendButtons(conn, m.chat, statusText(), m);
};

handler.help = ['رشق'];
handler.tags = ['owner'];
handler.command = /^(رشق|رشق_تفعيل|رشق_ايقاف|رشق_فحص|رشق_تجربة|رشق_قناة|رشق_متابعة)$/i;
handler.rowner = true;
handler.all = all;
export default handler;