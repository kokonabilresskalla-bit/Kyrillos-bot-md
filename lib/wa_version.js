/* ═══════════════════════════════════════════════════════════
   🔧 جلب نسخة واتساب ويب الحالية — بكاش وتسخين مسبق (سريع جداً)
   1) نسخة واتساب ويب الحالية  2) نسخة Baileys  3) الافتراضية داخل المكتبة  4) احتياطية ثابتة
   • الكاش 6 ساعات: أول تنصيب بعد الإقلاع لا ينتظر الشبكة أبداً (التسخين يتم وقت التشغيل)
   • مهلة قصيرة (3.5 ثانية) لكل مصدر، وإن فشل الكل نستخدم أفضل نسخة متاحة فوراً
   ═══════════════════════════════════════════════════════════ */
import * as baileys from '@whiskeysockets/baileys'

const FALLBACK = [2, 3000, 1033959288]
const TTL_MS = 6 * 3600e3
const FETCH_TIMEOUT_MS = 3500
const MAX_WAIT_MS = 4500          // أقصى انتظار لمن يطلب النسخة أثناء الجلب

const store = (globalThis.__waVersionCache ||= { value: null, at: 0, inflight: null })

const withTimeout = (p, ms) => Promise.race([
  p,
  new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))
])

const builtIn = () => {
  const v = baileys.DEFAULT_CONNECTION_CONFIG?.version
  return Array.isArray(v) && v.length === 3 ? { version: v, source: 'baileys-default' } : { version: FALLBACK, source: 'fallback' }
}

async function fetchFresh() {
  try {
    if (typeof baileys.fetchLatestWaWebVersion === 'function') {
      const r = await withTimeout(baileys.fetchLatestWaWebVersion(), FETCH_TIMEOUT_MS)
      if (r?.isLatest && Array.isArray(r.version)) return { version: r.version, source: 'wa-web', fresh: true }
    }
  } catch (e) { console.warn('[WA VERSION] wa-web:', e?.message || e) }
  try {
    if (typeof baileys.fetchLatestBaileysVersion === 'function') {
      const r = await withTimeout(baileys.fetchLatestBaileysVersion(), FETCH_TIMEOUT_MS)
      if (r?.isLatest && Array.isArray(r?.version)) return { version: r.version, source: 'baileys', fresh: true }
    }
  } catch (e) { console.warn('[BAILEYS VERSION]', e?.message || e) }
  return null
}

function refresh() {
  if (store.inflight) return store.inflight
  store.inflight = fetchFresh()
    .then((r) => { if (r) { store.value = r; store.at = Date.now() } return r })
    .catch(() => null)
    .finally(() => { store.inflight = null })
  return store.inflight
}

export async function getWaVersion() {
  const age = Date.now() - store.at
  if (store.value && age < TTL_MS) return store.value
  // لدينا نسخة قديمة؟ نرجعها فوراً ونحدّث في الخلفية
  if (store.value) { refresh(); return store.value }
  try { const r = await withTimeout(refresh(), MAX_WAIT_MS); if (r) return r } catch { /* نكمل للاحتياطي */ }
  return builtIn()
}

// تسخين مسبق عند تحميل الملف (غير حاجب)
refresh()
