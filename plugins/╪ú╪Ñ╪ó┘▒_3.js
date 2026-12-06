/* ═══════════════════════════════════════════════════════════
   🍁 اقتراح الأوامر — "هل تقصد كذا يا هاوي؟"
   📁 /home/container/plugins/اقتراح_الاوامر.js
   ✅ إذا كتب أحدهم أمراً بالبريفكس وهو غير موجود، يقترح أقرب أمر له
   ═══════════════════════════════════════════════════════════ */

const MIN_SCORE = 0.6        // أقل نسبة تشابه للاقتراح (0 إلى 1)
const MAX_SUGGEST = 3        // أقصى عدد اقتراحات
const COOLDOWN = 8000        // مهلة بين اقتراح وآخر لنفس الشخص (مللي ثانية)
const ONLY_PRIVATE = false   // true = يقترح في الخاص فقط

const VALID = /^[\p{L}\p{N}_\-]{2,30}$/u
const lastUse = new Map()

/* توحيد النص: يشيل التشكيل ويوحّد الألف والياء والتاء المربوطة */
const norm = (s = '') => String(s)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/(.)\1+/gu, '$1')
    .trim()

/* مسافة التعديل (Levenshtein) */
function lev(a, b) {
    const m = a.length, n = b.length
    if (!m) return n
    if (!n) return m
    let prev = Array.from({ length: n + 1 }, (_, i) => i)
    for (let i = 1; i <= m; i++) {
        const cur = [i]
        for (let j = 1; j <= n; j++) {
            cur[j] = Math.min(
                prev[j] + 1,
                cur[j - 1] + 1,
                prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
            )
        }
        prev = cur
    }
    return prev[n]
}

const esc = (s) => String(s).replace(/[|\\{}()[\]^$+*?.]/g, '\\$&')

/* يعرف البريفكس المستعمل في بداية الرسالة */
function getPrefix(conn, text) {
    const p = conn?.prefix || global.prefix || /^[./!#]/
    const list = p instanceof RegExp ? [p] : Array.isArray(p) ? p : [p]
    for (const x of list) {
        const re = x instanceof RegExp ? x : new RegExp(esc(x))
        re.lastIndex = 0
        const r = re.exec(text)
        if (r && r[0] && r.index === 0) return r[0]
    }
    return null
}

/* هل هذه الكلمة تطابق أمر البلوجين؟ (نفس منطق النظام) */
function matches(cmd, word) {
    if (cmd instanceof RegExp) {
        if (cmd.source === '(?:)') return false   // regex فارغ لا يُعتبر أمراً
        cmd.lastIndex = 0
        return cmd.test(word)
    }
    if (Array.isArray(cmd)) return cmd.some(c => matches(c, word))
    if (typeof cmd === 'string') return cmd === word
    return false
}

/* يستخرج أسماء الأوامر النصية من regex / مصفوفة / نص */
function tokens(cmd) {
    if (typeof cmd === 'string') return [cmd]
    if (Array.isArray(cmd)) return cmd.flatMap(tokens)
    if (cmd instanceof RegExp) {
        let body = cmd.source.replace(/^\^/, '').replace(/\$$/, '')
        body = body.replace(/^\(\?:/, '(').replace(/^\(/, '').replace(/\)$/, '')
        return body.split('|')
    }
    return []
}

const handler = (m) => m

handler.all = async function (m) {
    try {
        if (!m || m.isBaileys || m.fromMe || !m.text) return true

        const text = String(m.text).trim()
        if (text.length > 80) return true
        if (ONLY_PRIVATE && m.isGroup) return true

        const usedPrefix = getPrefix(this, text)
        if (!usedPrefix) return true

        const word = (text.slice(usedPrefix.length).trim().split(/\s+/)[0] || '').toLowerCase()
        if (!VALID.test(word) || /^\d+$/.test(word)) return true

        const w = norm(word)
        if (w.length < 2) return true

        const isOwner = !!m.isOwner
        const best = new Map()   // اسم الأمر -> أفضل نسبة

        for (const pl of Object.values(global.plugins || {})) {
            if (!pl || pl.disabled || typeof pl !== 'function' || !pl.command) continue
            if (pl.customPrefix) continue                       // أوامر بلا بريفكس
            if (matches(pl.command, word)) return true          // الأمر موجود: لا اقتراح
            if ((pl.rowner || pl.owner) && !isOwner) continue   // لا نكشف أوامر المطور

            for (const raw of tokens(pl.command)) {
                const t = raw.trim().replace(/^\./, '')
                if (!VALID.test(t)) continue
                const n = norm(t)
                if (n.length < 2) continue

                let score = 1 - lev(w, n) / Math.max(w.length, n.length)
                if (n.startsWith(w)) score = Math.max(score, 0.85)   // كتب بداية الأمر
                if (score >= MIN_SCORE && score > (best.get(t) || 0)) best.set(t, score)
            }
        }

        if (!best.size) return true

        // ترتيب حسب التشابه ثم الأقصر، بدون تكرار الأسماء المتطابقة بعد التوحيد
        const seen = new Set()
        const picks = [...best.entries()]
            .sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)
            .filter(([t]) => { const n = norm(t); if (seen.has(n)) return false; seen.add(n); return true })
            .slice(0, MAX_SUGGEST)
            .map(([t]) => t)

        if (!picks.length) return true

        // مهلة لمنع الإزعاج
        const now = Date.now()
        const key = m.sender || m.chat
        if (now - (lastUse.get(key) || 0) < COOLDOWN) return true
        lastUse.set(key, now)

        const lines = picks.map(t => `◈ *${usedPrefix}${t}*`).join('\n')
        const msg = picks.length === 1
            ? `🍁 ═══════════ 🍁\n❓ الأمر *${usedPrefix}${word}* غير موجود\n💡 هل تقصد يا هاوي:\n${lines}\n🍁 ═══════════ 🍁`
            : `🍁 ═══════════ 🍁\n❓ الأمر *${usedPrefix}${word}* غير موجود\n💡 هل تقصد يا هاوي أحد هذه:\n${lines}\n🍁 ═══════════ 🍁`

        await m.reply(msg)
    } catch (e) {
        console.error('[SUGGEST]', e.message)
    }
    return true
}

export default handler