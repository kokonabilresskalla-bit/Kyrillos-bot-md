/* ═══════════════════════════════════════════════════════════
   🔘 إصلاح ظهور الأزرار والقوائم (native flow) في الحساب العادي
   📁 plugins/اصلاح_الازرار.js
   ───────────────────────────────────────────────────────────
   المشكلة: الرسائل التفاعلية (أزرار، قوائم، بطاقات) تظهر عندما يكون البوت مرتبطاً
   بواتساب Business، ولا تظهر عندما يكون مرتبطاً بواتساب العادي، لأن الرسالة تحتاج
   عقدة biz/native_flow في الإرسال (وهي ما يضيفه kyrillos_core.js في بوتك الأصلي).
   الحل: نضيف هذه العقدة تلقائياً، لكن فقط للرسائل التفاعلية، ولا نمس باقي الرسائل.
   الأمر: .فحص_ازرار
   ═══════════════════════════════════════════════════════════ */

const BIZ_NODE = () => ({
    tag: 'biz',
    attrs: {},
    content: [{
        tag: 'interactive',
        attrs: { type: 'native_flow', v: '1' },
        content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }]
    }]
});

const stats = { relay: 0, send: 0 };

const INTERACTIVE_KEYS = [
    'interactiveMessage', 'buttonsMessage', 'listMessage', 'templateMessage', 'nativeFlowMessage'
];
const SEND_KEYS = [
    'interactiveButtons', 'buttons', 'templateButtons', 'sections', 'interactiveMessage', 'listMessage'
];

/* هل الرسالة (المبنية) تحتوي على محتوى تفاعلي؟ بحث محدود العمق */
function isInteractive(obj, depth = 0, seen = new WeakSet()) {
    if (!obj || typeof obj !== 'object' || depth > 8 || seen.has(obj)) return false;
    if (Buffer.isBuffer(obj) || obj instanceof Uint8Array) return false;
    seen.add(obj);
    for (const k of INTERACTIVE_KEYS) {
        if (obj[k] !== undefined && obj[k] !== null) return true;
    }
    for (const k of Object.keys(obj)) {
        const v = obj[k];
        if (v && typeof v === 'object' && isInteractive(v, depth + 1, seen)) return true;
    }
    return false;
}

const hasBiz = opts => Array.isArray(opts?.additionalNodes) && opts.additionalNodes.some(n => n?.tag === 'biz');

function wrap(conn, name, build) {
    const orig = conn[name];
    if (typeof orig !== 'function') return false;
    const wrapped = build(orig.bind(conn));
    try { conn[name] = wrapped; if (conn[name] === wrapped) return true; } catch {}
    try {
        Object.defineProperty(conn, name, { value: wrapped, writable: true, configurable: true });
        return conn[name] === wrapped;
    } catch { return false; }
}

function patch(conn) {
    if (!conn || typeof conn !== 'object' || conn.__nfFix) return;
    conn.__nfFix = {};

    /* relayMessage(jid, message, opts): الدالة التي تستعملها معظم إضافات الأزرار */
    conn.__nfFix.relay = wrap(conn, 'relayMessage', orig =>
        async (jid, message, opts = {}, ...rest) => {
            try {
                if (!hasBiz(opts) && isInteractive(message)) {
                    opts = { ...opts, additionalNodes: [...(opts.additionalNodes || []), BIZ_NODE()] };
                    stats.relay++;
                }
            } catch {}
            return orig(jid, message, opts, ...rest);
        });

    /* sendMessage(jid, content, options): للإضافات التي تمرر buttons / interactiveButtons مباشرة */
    conn.__nfFix.send = wrap(conn, 'sendMessage', orig =>
        async (jid, content, options = {}, ...rest) => {
            try {
                if (content && typeof content === 'object' && !hasBiz(options) &&
                    SEND_KEYS.some(k => content[k] !== undefined && content[k] !== null)) {
                    options = { ...options, additionalNodes: [...(options.additionalNodes || []), BIZ_NODE()] };
                    stats.send++;
                }
            } catch {}
            return orig(jid, content, options, ...rest);
        });
}

function allConns() {
    return [global.conn, ...(global.conns || []), ...(global.subbots || [])]
        .filter(c => c && typeof c === 'object');
}
function patchAll() { for (const c of allConns()) patch(c); }
patchAll();
clearInterval(global.__nfFixTimer);
global.__nfFixTimer = setInterval(patchAll, 5000);

/* ───── أمر الفحص ───── */
let handler = async (m, { conn }) => {
    const conns = allConns();
    const ok = conns.filter(c => c.__nfFix?.relay && c.__nfFix?.send).length;
    return m.reply(
`🔘 *إصلاح الأزرار (native flow)*
◈ اتصالات مفعّلة: ${ok} من ${conns.length}
◈ رسائل relay أُضيفت لها العقدة: ${stats.relay}
◈ رسائل sendMessage أُضيفت لها العقدة: ${stats.send}
◈ نوع الحساب المرتبط: ${conn?.authState?.creds?.platform || 'غير معروف'}`
    );
};

handler.help = ['فحص_ازرار'];
handler.tags = ['owner'];
handler.command = ['فحص_ازرار'];

export default handler;