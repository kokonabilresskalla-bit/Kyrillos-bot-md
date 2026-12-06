// ══ زر القناة + إخفاء «تم إعادة التوجيه» (منقول من النسخة الجيدة) ══
import * as __pg from './private_guard.js'
import { decorateOutboundMessage } from './brand_identity.js'

// [OUTBOUND-BEGIN]
// ══════════════════════════════════════════════════════════════════════════════
// [OUTBOUND] خط معالجة الرسائل الصادرة — نقطة التحكم الوحيدة لكل ما يرسله البوت
//
// الفكرة: كل رسالة تمرّ من relayMessage (سواء من sendMessage أو reply أو الإضافات)
// فتُعالَج هنا مرة واحدة، فلا تحتاج أي إضافة إلى تعديل أو أعلام خاصة.
//
//  1) إخفاء "تم إعادة توجيهها" من الرسائل العادية؛ رسائل Rich تحتفظ ببياناتها اللازمة للعرض
//       • الرسائل الغنية (Rich/AI/HTML مثل ماريو وسباق وتتريس): تُرسل بحمولتها الأصلية، مع عقدة biz الإضافية
//         التي كانت موجودة في مسار الإرسال المتوافق السابق. لا تُحذف forwarding metadata داخل Rich.
//         يمكن تغيير ذلك عند التشخيص عبر richMode: 'raw' | 'biz' | 'legacy'.
//       • رسائل القنوات (@newsletter) والحالات: لا تُمسّ
//
//  2) زر القناة (يعمل مع كل أنواع الرسائل بالطريقة المدعومة لكل نوع):
//       • نص عادي               → رسالة تفاعلية بزر القناة
//       • صورة/فيديو/ملف بوصف   → يبقى وسيط واتساب أصلياً؛ العلامة في caption، بلا تغليف
//       • الرسائل التفاعلية وRich/HTML والأنواع التي لا تقبل الدمج → تُرسل كما هي بلا رسالة قناة إضافية.
//       • ممنوع إرسال بطاقة قناة منفصلة تلقائياً؛ هذا يمنع السبام وتكرار الرسائل.
//       • أمان: إن فشل إرسال النسخة ذات الزر يُعاد إرسال الرسالة الأصلية تلقائياً
//
//  الضبط من settings.js (كله اختياري):
//    global.channelButton = {
//      enabled: true, text: '📢 قناة البوت', url: '...', footer: '',
//      scope: 'all',               // 'all' | 'replies'
//      followUp: false, richFollowUp: false, // لا ترسل بطاقات قناة منفصلة إطلاقاً
//      addToText: true, addToMedia: false, addToDocument: false, addToInteractive: true, standardize: true,
//      skipButtonsAtLeast: 4, skipHtml: true, groupsOnly: false,
//      maxBodyLength: 4000, maxCaptionLength: 1024, excludeJids: [], excludeText: []
//    }
//    global.richMessageKeys = ['مفتاح_رسالة_غنية_إضافي']
//    global.forceBizNode = true      // رجوع للسلوك القديم: عقدة biz لكل الرسائل
//
//  الاستثناء من داخل أي إضافة:
//    conn.sendMessage(jid, { ...content, noChannelButton: true })  // بلا زر ولا بطاقة
//    conn.sendMessage(jid, { ...content, keepAsIs: true })         // كما هي تماماً
//    conn.relayMessage(jid, msg, { keepAsIs: true })
//    m.reply(text, null, { noChannelButton: true })
// ══════════════════════════════════════════════════════════════════════════════
const OUT_DEFAULTS = Object.freeze({
    enabled: true,                 // تشغيل/إيقاف النظام كله
    text: '🍁 انضم للقناة الرسمية', // زر القناة الحديث V2 (CTA_URL / native-flow)
    url: '',                       // رابط القناة (الافتراضي: global.channel)
    footer: '✧ KYRILLOS-MD ✧', // سطر العلامة أسفل البطاقة
    cardTitle: '✧ KYRILLOS-MD ✧',
    scope: 'all',                  // 'all' = كل الرسائل | 'replies' = ردود reply فقط
    hideForwarded: true,           // إخفاء "تم إعادة توجيهها" من كل الرسائل الصادرة
    richMode: 'raw',               // توافق Rich/HTML: لا تحقن عقدة biz إضافية داخل حمولة HTML
    richFollowUp: false,           // معطّل نهائياً: لا بطاقة منفصلة بعد Rich/HTML
    followUp: false,               // معطّل نهائياً: لا رسالة قناة إضافية تحت أي ظرف
    followUpText: '✨ أحدث الألعاب والأوامر والتحديثات تجدها في قناتنا الرسمية',
    standardize: true,             // توحيد زر القناة الموجود في الرسائل التفاعلية
    addToInteractive: true,        // إضافة الزر للرسائل التفاعلية (أقل من skipButtonsAtLeast)
    addToText: true,
    addToMedia: false,             // أبقِ الصور والفيديو كوسائط واتساب أصلية مع معاينة الهاتف
    addToDocument: false,          // الملفات تبقى مستندات عادية مع وصفها
    skipButtonsAtLeast: 4,         // رسالة فيها هذا العدد من الأزرار أو أكثر لا تُمسّ
    skipHtml: true,                // نص فيه وسوم HTML لا يُمسّ
    groupsOnly: false,
    maxBodyLength: 4000,           // أقصى طول لنص رسالة عادية
    maxCaptionLength: 1024,        // أقصى طول للوصف الذي يمكن تغليفه بزر القناة؛ الأطول يرسل كما هو
    excludeJids: [],
    excludeText: [],
    compat: 'auto',                // توافق واتساب: 'auto' | 'modern' | 'legacy' (انظر __isLegacy)
    legacyTitle: '',               // عنوان بطاقة القناة في الوضع القديم (الافتراضي: نص الزر)
    legacyBody: '',                // سطر وصف داخل معاينة الرابط القديمة
    legacyDegradeMs: 6 * 60 * 60 * 1000   // مدة بقاء محادثة في الوضع القديم بعد فشل الزر الحديث (وضع auto)
})

const __RICH_MODES = ['raw', 'biz', 'legacy']
const __COMPAT_MODES = ['auto', 'modern', 'legacy', 'off']

function __outCfg() {
    const cfg = Object.assign({}, OUT_DEFAULTS, global.channelButton || {})
    if (!cfg.url) cfg.url = global.channel || (global.channel || '')
    const env = String(process.env.RICH_MODE || '').toLowerCase()
    if (__RICH_MODES.includes(env)) cfg.richMode = env
    // وضع التوافق: متغير بيئة ← قاعدة البيانات (يُبدَّل بالأمر .زر_القناة) ← settings.js
    let compat = String(process.env.CHANNEL_COMPAT || '').toLowerCase()
    if (!__COMPAT_MODES.includes(compat)) {
        try { compat = String(global.db?.data?.settings?.channelBtn?.mode || '').toLowerCase() } catch { compat = '' }
    }
    if (__COMPAT_MODES.includes(compat)) cfg.compat = compat
    if (!__COMPAT_MODES.includes(cfg.compat)) cfg.compat = 'auto'
    if (cfg.compat === 'off') cfg.enabled = false
    if (!__RICH_MODES.includes(cfg.richMode)) cfg.richMode = 'raw'
    return cfg
}

const __HTML_RE = /<\s*\/?\s*(?:!doctype|html|head|body|div|span|script|style|table|thead|tbody|tr|td|th|ul|ol|li|p|br|img|h[1-6]|meta|link|iframe|form|input|button)\b[^>]*>/i
const __BIZ_KEYS = new Set([
    'interactiveMessage', 'nativeFlowMessage', 'carouselMessage',
    'buttonsMessage', 'templateMessage', 'listMessage',
    'productMessage', 'orderMessage', 'hydratedTemplate',
    'fourRowTemplate'
])
const __RICH_KEYS = new Set(['botForwardedMessage', 'richResponseMessage', 'botInvokeMessage', 'botFeedbackMessage', 'aiRichResponseMessage', 'unifiedResponse', 'botMetadata', 'forwardedAiBotMessageInfo'])
const __FWD_ALL = ['isForwarded', 'forwardingScore', 'forwardedNewsletterMessageInfo', 'forwardedAiBotMessageInfo']
const __FWD_RICH = ['isForwarded', 'forwardingScore']
// حقول contextInfo المسموح بنقلها إلى الرسالة التفاعلية (الباقي: إعلان خارجي، توجيه... يُحذف)
const __CTX_KEEP = ['mentionedJid', 'groupMentions', 'stanzaId', 'participant', 'quotedMessage', 'remoteJid', 'expiration', 'ephemeralSettingTimestamp', 'disappearingMode']

// وسم الرسائل بدون تعديل محتواها (ردود / استثناءات / كما هي)
const __replyMsgs = new WeakSet()
const __optOutMsgs = new WeakSet()
const __asIsMsgs = new WeakSet()

const __chanButton = (cfg) => ({
    name: 'cta_url',
    buttonParamsJson: JSON.stringify({ display_text: cfg.text, url: cfg.url, merchant_url: cfg.url })
})

// ─── الوضع القديم: بطاقة رابط (externalAdReply) تعمل على كل إصدارات واتساب (قديمة وجديدة، أندرويد وآيفون) ───
// لا تغيّر نوع الرسالة ولا تغلّفها بـ viewOnce ولا تضيف عقدة biz، فلا تظهر «حدّث التطبيق» أبداً.
const __legacyChats = new Map()      // jid → وقت انتهاء الوضع القديم (يُملأ تلقائياً في وضع auto بعد فشل الزر الحديث)

function __isLegacy(jid, cfg) {
    if (cfg.compat === 'legacy') return true
    if (cfg.compat !== 'auto') return false
    const t = __legacyChats.get(jid)
    if (!t) return false
    if (t < Date.now()) { __legacyChats.delete(jid); return false }
    return true
}
function __markLegacy(jid, cfg) {
    if (cfg.compat !== 'auto' || !jid) return
    __legacyChats.set(jid, Date.now() + cfg.legacyDegradeMs)
    if (__legacyChats.size > 2000) { const now = Date.now(); for (const [j, t] of __legacyChats) if (t < now) __legacyChats.delete(j) }
}
const __legacyCard = (cfg) => ({
    title: cfg.legacyTitle || cfg.text,
    body: cfg.legacyBody || cfg.followUpText,
    mediaType: 1,
    sourceUrl: cfg.url,
    mediaUrl: cfg.url,
    showAdAttribution: false,
    renderLargerThumbnail: false
})

const __bizNodes = () => [{
    tag: 'biz',
    attrs: {},
    content: [{
        tag: 'interactive',
        attrs: { type: 'native_flow', v: '1' },
        content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }]
    }]
}]

// يمشي على الرسالة بدون الدخول إلى contextInfo (فيه الرسالة المقتبسة وليست رسالتنا)
function __walkMessage(root, visit) {
    const seen = new WeakSet()
    const go = (n, d) => {
        if (!n || typeof n !== 'object' || d > 12 || seen.has(n)) return
        if (n instanceof Uint8Array || n instanceof ArrayBuffer) return
        seen.add(n)
        if (Array.isArray(n)) { for (const i of n) go(i, d + 1); return }
        for (const k of Object.keys(n)) {
            if (k === 'contextInfo') continue
            const v = n[k]
            if (v && typeof v === 'object') {
                if (visit(k, v) === false) continue
                go(v, d + 1)
            }
        }
    }
    go(root, 0)
}

function __collectInteractive(root) {
    const found = []
    __walkMessage(root, (k, v) => { if (k === 'interactiveMessage') found.push(v) })
    return found
}

// هل الرسالة غنية (Rich/AI)؟
function __isRichMessage(message) {
    if (!message || typeof message !== 'object') return false
    const extra = Array.isArray(global.richMessageKeys) ? global.richMessageKeys : []
    let found = false
    __walkMessage(message, (k) => {
        if (__RICH_KEYS.has(k) || extra.includes(k)) found = true
        return !found
    })
    return found
}

// هل الرسالة تحتاج عقدة biz/native_flow؟ (أزرار، قوائم، قوالب...)
function __needsBizNode(message) {
    if (global.forceBizNode) return true
    let found = false
    __walkMessage(message, (k) => { if (__BIZ_KEYS.has(k)) found = true })
    return found
}

// يحذف علامات التوجيه من كل contextInfo داخل الرسالة
function __stripForwardFlags(root, fields) {
    const seen = new WeakSet()
    const walk = (n, d) => {
        if (!n || typeof n !== 'object' || d > 14 || seen.has(n)) return
        if (n instanceof Uint8Array || n instanceof ArrayBuffer) return
        seen.add(n)
        if (Array.isArray(n)) { for (const i of n) walk(i, d + 1); return }
        for (const k of Object.keys(n)) {
            const v = n[k]
            if (k === 'contextInfo' && v && typeof v === 'object') {
                for (const f of fields) if (f in v) { try { delete v[f] } catch { /* تجاهل */ } }
            }
            if (v && typeof v === 'object') walk(v, d + 1)
        }
    }
    try { walk(root, 0) } catch { /* لا نكسر الإرسال أبداً */ }
}

function __textExcluded(cfg, body) {
    if (cfg.skipHtml && __HTML_RE.test(body)) return true
    return Array.isArray(cfg.excludeText) &&
        cfg.excludeText.some(x => (x instanceof RegExp ? x.test(body) : body.includes(String(x))))
}

// ينقل فقط الحقول الآمنة من contextInfo (منشن + اقتباس + مدة الاختفاء)
function __cleanContext(ctx) {
    if (!ctx || typeof ctx !== 'object') return null
    const out = {}
    for (const k of __CTX_KEEP) {
        const v = ctx[k]
        if (v == null || v === 0 || v === '' || (Array.isArray(v) && !v.length)) continue
        out[k] = v
    }
    return Object.keys(out).length ? out : null
}

// العقدة الأساسية في الرسالة (بعد فك غلاف documentWithCaptionMessage)
function __primaryNode(message) {
    const keys = Object.keys(message).filter(k =>
        !['messageContextInfo', 'senderKeyDistributionMessage'].includes(k) && message[k] != null)
    if (keys.length !== 1) return null
    let k = keys[0]
    let node = message[k]
    if (k === 'documentWithCaptionMessage' && node?.message?.documentMessage) {
        k = 'documentMessage'
        node = node.message.documentMessage
    }
    return node ? { key: k, node } : null
}

// يحاول إضافة زر القناة. يرجع { message, undo } أو null (لا تعديل)
function __attachChannelButton(jid, message, cfg, proto, isReply) {
    // (1) أي رسالة تفاعلية صادرة من بلوجين تُترك كما أنشأها البلوجين تماماً.
    // لا نضيف زر قناة إلى أزرار native-flow أو القوائم أو الكاروسيل؛
    // لأن تغيير ترتيب/محتوى الأزرار قد يكسر callback IDs أو أنواع الأزرار.
    // __relayPipeline يضيف عقدة biz المطلوبة دون تعديل محتوى الرسالة.
    if (__collectInteractive(message).length) return null

    // (2) رسالة عادية: نبني رسالة تفاعلية جديدة (الأصل لا يُعدَّل أبداً)
    const prim = __primaryNode(message)
    if (!prim) return null
    const { key: k, node } = prim

    let body = ''
    let ctx = null
    let header = null

    if (k === 'conversation') {
        if (!cfg.addToText) return null
        body = node
    } else if (k === 'extendedTextMessage') {
        if (!cfg.addToText) return null
        // معاينة رابط / صورة مصغرة / إعلان خارجي: لا نمسّها
        if (node.matchedText || node.canonicalUrl || node.jpegThumbnail || node.thumbnail || node.title || node.description || node.contextInfo?.externalAdReply) return null
        body = node.text
        ctx = node.contextInfo
    } else if (k === 'imageMessage' || k === 'videoMessage' || k === 'documentMessage') {
        if (!(k === 'documentMessage' ? cfg.addToDocument : cfg.addToMedia)) return null
        if (!node.caption || node.viewOnce || node.gifPlayback) return null
        if (node.contextInfo?.externalAdReply) return null
        body = node.caption
        ctx = node.contextInfo
        if (typeof body !== 'string' || body.length > cfg.maxCaptionLength) return null
        const media = { ...node }              // نسخة: الأصل لا يُعدَّل
        delete media.caption
        delete media.contextInfo
        header = { hasMediaAttachment: true, [k]: media }
    } else return null

    if (typeof body !== 'string' || !body.trim() || body.length > cfg.maxBodyLength) return null
    if (__textExcluded(cfg, body)) return null

    if (__isLegacy(jid, cfg)) {
        // نص/ميديا بنفس نوعها الأصلي + بطاقة القناة في contextInfo (الأصل لا يُعدَّل)
        const baseCtx = (k === 'conversation') ? {} : { ...(ctx || {}) }
        delete baseCtx.forwardingScore; delete baseCtx.isForwarded
        const newCtx = { ...baseCtx, externalAdReply: __legacyCard(cfg) }
        if (k === 'conversation') {
            return { message: { extendedTextMessage: { text: body, contextInfo: newCtx } }, undo: null }
        }
        if (k === 'extendedTextMessage') {
            return { message: { extendedTextMessage: { ...node, contextInfo: newCtx } }, undo: null }
        }
        return { message: { [k]: { ...node, contextInfo: newCtx } }, undo: null }
    }

    const im = {
        body: { text: body },
        nativeFlowMessage: { buttons: [__chanButton(cfg)], messageParamsJson: '' }
    }
    const ci = __cleanContext(ctx)
    if (ci) im.contextInfo = ci
    if (header) im.header = header
    else im.header = { title: cfg.cardTitle || '✧ KYRILLOS-MD ✧', hasMediaAttachment: false }
    if (cfg.footer) im.footer = { text: cfg.footer }

    const inter = proto?.Message?.InteractiveMessage?.fromObject ? proto.Message.InteractiveMessage.fromObject(im) : im
    return {
        message: {
            viewOnceMessage: {
                message: {
                    messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                    interactiveMessage: inter
                }
            }
        },
        undo: null
    }
}

// سياسة منع السبام: لا توجد آلية إرسال متابعة منفصلة في هذا الملف.

// يخطّط كيف تُرسل الرسالة (دالة نقية قابلة للاختبار)
function __planOutbound(jid, message, { keepAsIs = false, noChannelButton = false, proto } = {}) {
    const plan = { message, forceBiz: false, undo: null, followUp: false, rich: false }
    if (!message || typeof message !== 'object' || typeof jid !== 'string') { plan.forceBiz = !!keepAsIs; return plan }

    const cfg = __outCfg()
    const isNews = jid.endsWith('@newsletter')
    const isBroadcast = jid === 'status@broadcast' || jid.endsWith('@broadcast')
    const rich = __isRichMessage(message)
    const asIs = !!keepAsIs || __asIsMsgs.has(message)

    plan.forceBiz = asIs                         // keepAsIs يحتفظ بعقدة biz كما كانت في الأصل
    plan.rich = rich
    if (asIs) return plan                        // كما هي تماماً

    if (rich) {
        // لا نعيد تشكيل Rich/HTML مطلقاً؛ نحافظ على payload كما أنشأه البلوجين.
        if (cfg.richMode === 'legacy') {
            plan.forceBiz = true
            if (!isNews && cfg.hideForwarded) __stripForwardFlags(message, __FWD_RICH)
        } else if (cfg.richMode === 'biz') {
            plan.forceBiz = true
        }
        // Rich/HTML تبقى كما هي؛ لا نرسل بطاقة قناة منفصلة بعدها.
        return plan
    }

    if (!isNews && cfg.hideForwarded) __stripForwardFlags(message, __FWD_ALL)
    if (!cfg.enabled || isNews || isBroadcast) return plan
    if (noChannelButton || __optOutMsgs.has(message)) return plan

    const isReply = __replyMsgs.has(message)
    if (cfg.groupsOnly && !jid.endsWith('@g.us')) return plan
    if (Array.isArray(cfg.excludeJids) && cfg.excludeJids.includes(jid)) return plan

    let attached = null
    if (!(cfg.scope === 'replies' && !isReply)) {
        try { attached = __attachChannelButton(jid, message, cfg, proto, isReply) }
        catch (e) { console.error('[OUTBOUND] زر القناة:', e?.message); attached = null }
    }
    if (attached) {
        plan.message = attached.message
        plan.undo = attached.undo
        return plan
    }
    // النوع غير القابل لدمج الزر يبقى كما هو؛ لا متابعة منفصلة.
    return plan
}

// خط الإرسال الكامل: تخطيط → إرسال → (بديل عند الفشل). لا توجد رسائل قناة متابعة منفصلة.
async function __relayPipeline(jid, message, opts, originalRelay, deps) {
    const { keepAsIs, noChannelButton, noBrand, ...cleanOpts } = opts || {}
    if (!keepAsIs && !noBrand) {
        try { decorateOutboundMessage(message, jid, { keepAsIs, noBrand }) }
        catch (error) { console.warn('[BRAND] تعذّر توحيد هوية الرسالة:', error?.message || error) }
    }
    let plan
    try {
        plan = __planOutbound(jid, message, { keepAsIs, noChannelButton, proto: deps.proto })
    } catch (e) {
        console.error('[OUTBOUND] خطأ في التخطيط (تُرسل الرسالة كما هي):', e?.message)
        plan = { message, forceBiz: !!keepAsIs, undo: null, followUp: false, rich: false }
    }

    const rawRich = !!(plan.rich && __outCfg().richMode === 'raw')

    const deliver = (msg, forceBiz = plan.forceBiz) => {
        const nodes = [...(cleanOpts.additionalNodes || [])]
        // في وضع raw: لا نحقن عقدة biz تلقائياً داخل رسالة Rich/HTML.
        // نحتفظ فقط بالعقد التي مررها المستدعي صراحةً.
        if (!rawRich && !nodes.some(n => n.tag === 'biz') && (forceBiz || __needsBizNode(msg))) {
            nodes.push(...__bizNodes())
        }
        return originalRelay(jid, msg, { ...cleanOpts, additionalNodes: nodes })
    }

    let result
    try {
        result = await deliver(plan.message)
    } catch (e) {
        if (plan.rich && !rawRich) {
            // في أوضاع biz/legacy فقط نسمح بمحاولة بديلة.
            console.error('[OUTBOUND] فشل إرسال رسالة غنية، نجرّب بديلاً:', e?.message)
            try { result = await deliver(plan.message, !plan.forceBiz) } catch { throw e }
        } else if (plan.rich && rawRich) {
            // raw يعني إرسال البنية الأصلية دون محاولة ثانية تغيّر عقدها.
            throw e
        } else {
            if (plan.message === message && !plan.undo) throw e       // لا تعديل حصل: الخطأ ليس من الزر
            console.error('[OUTBOUND] فشل إرسال النسخة ذات زر القناة، نعيد المحاولة بالأصل:', e?.message)
            try { plan.undo?.() } catch { /* تجاهل */ }
            result = await deliver(message)
            try { __markLegacy(jid, __outCfg()) } catch { /* تجاهل */ }   // الجهاز لم يقبل الزر الحديث: الوضع القديم لهذه المحادثة
        }
    }

    return result
}
// ═══════════════════════════ نهاية [OUTBOUND] ═══════════════════════════
export const channelCompat = {
    modes: __COMPAT_MODES,
    get: () => __outCfg().compat,
    set(mode) {
        mode = String(mode || '').toLowerCase()
        if (!__COMPAT_MODES.includes(mode)) return false
        if (!global.db?.data) return false
        global.db.data.settings = global.db.data.settings || {}
        global.db.data.settings.channelBtn = { ...(global.db.data.settings.channelBtn || {}), mode }
        if (mode !== 'auto') __legacyChats.clear()
        try { const p = global.db.save?.(); if (p?.catch) p.catch(() => {}) } catch { /* الحفظ الدوري كافٍ */ }
        return true
    },
    degraded: () => __legacyChats.size,
    reset: () => __legacyChats.clear()
}
global.channelCompat = channelCompat

export { __relayPipeline, __asIsMsgs, __optOutMsgs, __replyMsgs }
