/* ═══════════════════════════════════════════════════════════
   🃏 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — أمر .تيك (إيديتات) — النسخة المطوّرة v3
   📁 /home/container/plugins/tiktok.js

   🔍 البحث (10 مصادر بالتوازي، تُدمج نتائجها بالتناوب):
      1) yt-dlp (+ كوكيز)
      2) سحب صفحة بحث يوتيوب (+ كوكيز)
      3) YouTube Innertube API — عميل WEB
      4) YouTube Innertube API — عميل MWEB
      5) Piped API (مرايا تتحدّث تلقائياً)
      6) Invidious API (مرايا تتحدّث تلقائياً)
      7) TikWM (3 صيغ/نطاقات)
      8) APIs بحث تيك توك احتياطية (5 خدمات)
      9) DuckDuckGo → روابط يوتيوب + oEmbed
     10) Bing → روابط يوتيوب + oEmbed
      + إعادة محاولة بكلمات بديلة (7 محاولات)
      + كاش على القرص: لو فشلت كل المصادر تُعرض آخر نتائج محفوظة
        فلا تظهر رسالة "لا توجد نتائج" أبداً.

   🍪 الكوكيز (اختياري، يدعم Netscape و JSON):
      ضع أحد هذه الملفات في مجلد البوت:
        cookies.txt | cookies_youtube.txt | cookies_tiktok.txt
      أو متغير بيئة YT_COOKIE / global.ytCookie (سلسلة Cookie جاهزة)

   🎬 التحميل (سلسلة بدائل):
      رابط مباشر ← TikWM ← yt-dlp (كوكيز / tv,mweb / android,ios
      / web_embedded / عادي) ← Piped ← Invidious

   👑 Dev: كيرا كوكو
   ═══════════════════════════════════════════════════════════ */

import { execFile as _execFile } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'
import path from 'path'
import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys'

const execFile = promisify(_execFile)

/* ═══════════════════════════════════════════
   ⚙️ الإعدادات
   ═══════════════════════════════════════════ */
const LOCAL_YTDLP = path.join(process.cwd(), 'yt-dlp')
const YT_DLP = fs.existsSync(LOCAL_YTDLP) ? LOCAL_YTDLP : 'yt-dlp'
const TMP_DIR = path.join(process.cwd(), 'tmp')
const CACHE_FILE = path.join(TMP_DIR, 'tik_cache.json')

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

const YT_WEB_KEY = String(process.env.YOUTUBE_API_KEY || '').trim()
const VID_RE = /^[\w-]{11}$/

const MAX_RESULTS = 10          // أقصى عدد في قائمة واتساب
const MAX_DURATION = 1200       // 20 دقيقة
const MIN_DURATION = 5
const MAX_BYTES = 60 * 1024 * 1024
const SESSION_TTL = 30 * 60_000 // 30 دقيقة
const SEARCH_SOFT_MS = 7000     // لو وصلنا نتائج كافية بعد هذا الوقت نكمل
const SEARCH_HARD_MS = 28000    // الحد الأقصى لانتظار المصادر

/* ═══════════════════════════════════════════
   🎬 الكلمات الافتراضية
   ═══════════════════════════════════════════ */
const SEARCH_KEYWORDS = [
  'jjk edit shorts','naruto edit shorts','anime edit shorts','aot edit shorts',
  'demon slayer edit shorts','solo leveling edit shorts','phonk anime edit shorts',
  'itachi uchiha edit','pain edit','obito uchiha edit','sasuke edit shorts',
  'minato edit','madara phonk','kakashi edit shorts','gaara edit',
  'luffy gear 5 edit shorts','zoro amv shorts','levi ackerman edit',
  'eren yeager edit','eren rumbling edit','aizen edit','ichigo bankai edit',
  'ulquiorra edit','grimmjow edit','gojo edit shorts','sukuna edit shorts',
  'toji fushiguro edit','geto edit','rengoku edit','akaza edit',
  'muichiro edit','tanjiro hinokami edit','sung jinwoo edit shorts',
  'beru edit','asta black clover edit','yami sukehiro edit','denji edit',
  'makima edit','aki hayakawa edit','kaneki phonk edit','goku ultra instinct edit',
  'vegeta ultra ego edit','gohan beast edit'
]

/* ═══════════════════════════════════════════
   🎯 الهوية
   ═══════════════════════════════════════════ */
const EMOJI = '🃏'
const BOT_NAME = 'KYRILLOS-MD'
const DEV_NAME = 'كيرا كوكو'

/* ═══════════════════════════════════════════
   ⚡ Session & Cache
   ═══════════════════════════════════════════ */
const sessions = new Map()
const lastVideos = []

/* ═══════════════════════════════════════════
   🔧 أدوات مساعدة
   ═══════════════════════════════════════════ */
const rand = arr => arr[Math.floor(Math.random() * arr.length)]
const shuffle = arr => [...arr].sort(() => Math.random() - 0.5)
const short = (s, n = 150) => String(s || '').replace(/\s+/g, ' ').slice(0, n)
const errMsg = e => short(e?.errors?.[0]?.message || e?.stderr || e?.message || e, 90)
const sleep = ms => new Promise(r => setTimeout(r, ms))

function safeDecode(s) {
  try { return decodeURIComponent(s) } catch { return s }
}

function ensureTmp() {
  if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true })
}

function formatDuration(sec) {
  if (!sec) return '؟'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function parseClock(str) {
  if (!str) return 0
  const parts = String(str).split(':').map(n => parseInt(n, 10))
  if (parts.some(isNaN)) return 0
  return parts.reduce((acc, n) => acc * 60 + n, 0)
}

async function fetchRaw(url, opts = {}, ms = 10000) {
  const res = await fetch(url, {
    ...opts,
    signal: AbortSignal.timeout(ms),
    headers: { 'User-Agent': UA, ...(opts.headers || {}) }
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res
}

async function getJson(url, opts = {}, ms = 10000) {
  return (await fetchRaw(url, opts, ms)).json()
}

/* يجرب عدة مرايا بالتوازي ويرجع أول نجاح */
async function anyInstance(instances, fn, max = 6) {
  const pick = shuffle(instances).slice(0, max)
  if (!pick.length) throw new Error('لا مرايا')
  return Promise.any(pick.map(inst => fn(inst.replace(/\/$/, ''))))
}

/* ═══════════════════════════════════════════
   🍪 الكوكيز (Netscape أو JSON)
   ═══════════════════════════════════════════ */
const COOKIE_CANDIDATES = [
  path.join(process.cwd(), 'cookies.txt'),
  path.join(process.cwd(), 'cookies_youtube.txt'),
  path.join(process.cwd(), 'cookies_tiktok.txt'),
  path.join(process.cwd(), 'cookies.json'),
  path.join(process.cwd(), 'cookies', 'cookies.txt'),
  path.join(process.cwd(), 'plugins', 'cookies.txt')
]

const cookieCache = new Map()

function readCookieFile(file) {
  try {
    const st = fs.statSync(file)
    if (st.size < 30) return null

    const cached = cookieCache.get(file)
    if (cached && cached.mtime === st.mtimeMs) return cached

    const raw = fs.readFileSync(file, 'utf8')
    const entries = []
    let ytdlpFile = file

    if (raw.trim().startsWith('[') || raw.trim().startsWith('{')) {
      /* JSON (تصدير المتصفح) → نحوله لملف Netscape مؤقت */
      let arr = JSON.parse(raw)
      if (!Array.isArray(arr)) arr = arr.cookies || []
      const lines = ['# Netscape HTTP Cookie File']
      for (const c of arr) {
        if (!c?.domain || !c?.name) continue
        entries.push({ domain: c.domain, name: c.name, value: String(c.value ?? '') })
        const sub = c.domain.startsWith('.') ? 'TRUE' : 'FALSE'
        const exp = Math.floor(c.expirationDate || (Date.now() / 1000 + 86400 * 365))
        lines.push([c.domain, sub, c.path || '/', c.secure ? 'TRUE' : 'FALSE', exp, c.name, c.value ?? ''].join('\t'))
      }
      ensureTmp()
      ytdlpFile = path.join(TMP_DIR, `cookies_conv_${path.basename(file)}.txt`)
      fs.writeFileSync(ytdlpFile, lines.join('\n') + '\n')
    } else {
      for (const rawLine of raw.split('\n')) {
        const line = rawLine.replace(/\r$/, '').replace(/^#HttpOnly_/, '')
        if (!line || line.startsWith('#')) continue
        const p = line.split('\t')
        if (p.length < 7) continue
        entries.push({ domain: p[0], name: p[5], value: p[6].trim() })
      }
    }

    const obj = { mtime: st.mtimeMs, entries, file, ytdlpFile }
    cookieCache.set(file, obj)
    return obj
  } catch {
    return null
  }
}

/* ملف كوكيز مناسب لنطاق معيّن (لـ yt-dlp) */
function cookieFileFor(domainRe) {
  for (const f of COOKIE_CANDIDATES) {
    const c = readCookieFile(f)
    if (c && c.entries.some(e => domainRe.test(e.domain))) return c.ytdlpFile
  }
  return null
}

const hasCookies = () => !!cookieFileFor(/youtube\.com|google\.com/i)

/* ترويسة Cookie لطلبات fetch */
function cookieHeader(domainRe = /youtube\.com|google\.com/i) {
  const pairs = ['CONSENT=YES+1', 'SOCS=CAI']
  for (const f of COOKIE_CANDIDATES) {
    const c = readCookieFile(f)
    if (!c) continue
    for (const e of c.entries) {
      if (domainRe.test(e.domain)) pairs.push(`${e.name}=${e.value}`)
    }
  }
  const manual = global.ytCookie || process.env.YT_COOKIE
  if (manual) pairs.push(String(manual).replace(/^cookie:\s*/i, ''))
  return pairs.join('; ')
}

/* ═══════════════════════════════════════════
   🌐 قوائم المرايا (ثابتة + تحديث تلقائي)
   ═══════════════════════════════════════════ */
const PIPED_STATIC = [
  'https://pipedapi.kavin.rocks',
  'https://pipedapi.adminforge.de',
  'https://api.piped.private.coffee',
  'https://pipedapi.leptons.xyz',
  'https://piped-api.garudalinux.org',
  'https://pipedapi.reallyaweso.me',
  'https://pipedapi.darkness.services',
  'https://pipedapi.orangenet.cc',
  'https://pipedapi.drgns.space',
  'https://api.piped.yt',
  'https://pipedapi.syncpundit.io',
  'https://pipedapi.in.projectsegfau.lt'
]
const INVIDIOUS_STATIC = [
  'https://yewtu.be',
  'https://inv.nadeko.net',
  'https://invidious.nerdvpn.de',
  'https://invidious.privacyredirect.com',
  'https://inv.tux.pizza',
  'https://invidious.jing.rocks',
  'https://iv.melmac.space',
  'https://invidious.fdn.fr',
  'https://invidious.protokolla.fi',
  'https://invidious.perennialte.ch',
  'https://yt.artemislena.eu'
]

const instanceCache = { piped: null, invidious: null, time: 0 }

async function getInstances() {
  if (instanceCache.piped && Date.now() - instanceCache.time < 60 * 60_000) return instanceCache

  let piped = [...PIPED_STATIC]
  let invidious = [...INVIDIOUS_STATIC]

  await Promise.allSettled([
    (async () => {
      const list = await getJson('https://piped-instances.kavin.rocks/', {}, 6000)
      const urls = list.map(i => i.api_url).filter(u => typeof u === 'string' && u.startsWith('http'))
      if (urls.length) piped = [...new Set([...urls, ...PIPED_STATIC])]
    })(),
    (async () => {
      const list = await getJson('https://api.invidious.io/instances.json?sort_type=health', {}, 6000)
      const urls = list
        .filter(([, info]) => info?.api && info?.type === 'https' && info?.uri)
        .map(([, info]) => info.uri)
      if (urls.length) invidious = [...new Set([...urls.slice(0, 15), ...INVIDIOUS_STATIC])]
    })()
  ])

  instanceCache.piped = piped
  instanceCache.invidious = invidious
  instanceCache.time = Date.now()
  return instanceCache
}

/* ═══════════════════════════════════════════
   🛠️ تشغيل yt-dlp (آمن بدون shell)
   ═══════════════════════════════════════════ */
async function runYtDlp(args, timeout) {
  const opts = { timeout, maxBuffer: 20 * 1024 * 1024 }
  try {
    return await execFile(YT_DLP, args, opts)
  } catch (e) {
    const err = `${e.stderr || ''} ${e.message || ''}`
    // نسخ yt-dlp القديمة لا تعرف --js-runtimes
    if (/no such option|unrecognized arguments/i.test(err) && args.includes('--js-runtimes')) {
      const i = args.indexOf('--js-runtimes')
      const clean = args.filter((_, idx) => idx !== i && idx !== i + 1)
      return await execFile(YT_DLP, clean, opts)
    }
    throw e
  }
}

/* ═══════════════════════════════════════════
   🔍 مصادر البحث
   ═══════════════════════════════════════════ */

/* 1) yt-dlp */
async function searchYtDlp(query) {
  const args = ['--js-runtimes', 'node']
  const cf = cookieFileFor(/youtube\.com|google\.com/i)
  if (cf) args.push('--cookies', cf)
  args.push(
    '--flat-playlist', '--no-warnings', '--quiet',
    '--print', '%(id)s\t%(title)s\t%(duration)s\t%(uploader)s',
    `ytsearch${MAX_RESULTS + 6}:${query}`
  )
  const { stdout } = await runYtDlp(args, 40000)
  const out = []
  for (const line of stdout.trim().split('\n')) {
    const [id, title, duration, uploader] = line.split('\t')
    if (!id || !title || !VID_RE.test(id)) continue
    out.push({
      id, title,
      duration: parseInt(duration) || 0,
      uploader: uploader && uploader !== 'NA' ? uploader : 'YouTube',
      source: 'yt-dlp'
    })
  }
  if (!out.length) throw new Error('yt-dlp فارغ')
  return out
}

/* 2 + 3 + 4) سحب/Innertube — مستخرج موحّد لعناصر يوتيوب */
function collectRenderers(node, acc, source) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) { for (const n of node) collectRenderers(n, acc, source); return }

  const v = node.videoRenderer || node.compactVideoRenderer || node.gridVideoRenderer
  if (v?.videoId && VID_RE.test(v.videoId)) {
    const overlay = v.thumbnailOverlays?.find(o => o.thumbnailOverlayTimeStatusRenderer)
      ?.thumbnailOverlayTimeStatusRenderer?.text?.simpleText
    acc.push({
      id: v.videoId,
      title: v.title?.runs?.map(r => r.text).join('') || v.title?.simpleText || v.headline?.simpleText || '',
      duration: parseClock(v.lengthText?.simpleText || overlay),
      uploader:
        v.ownerText?.runs?.[0]?.text ||
        v.shortBylineText?.runs?.[0]?.text ||
        v.longBylineText?.runs?.[0]?.text || 'YouTube',
      source
    })
  }

  if (node.reelItemRenderer?.videoId && VID_RE.test(node.reelItemRenderer.videoId)) {
    const r = node.reelItemRenderer
    acc.push({
      id: r.videoId,
      title: r.headline?.simpleText || 'Shorts',
      duration: 30,
      uploader: 'YouTube Shorts',
      source
    })
  }

  if (node.shortsLockupViewModel) {
    const s = node.shortsLockupViewModel
    const id = s.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId
    if (id && VID_RE.test(id)) {
      acc.push({
        id,
        title: s.overlayMetadata?.primaryText?.content || 'Shorts',
        duration: 30,
        uploader: 'YouTube Shorts',
        source
      })
    }
  }

  for (const k of Object.keys(node)) collectRenderers(node[k], acc, source)
}

async function searchScrape(query) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=en`
  const res = await fetchRaw(url, {
    headers: { 'Accept-Language': 'en-US,en;q=0.9', Cookie: cookieHeader() }
  }, 12000)
  const html = await res.text()

  const m =
    html.match(/var ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s) ||
    html.match(/window\["ytInitialData"\]\s*=\s*(\{.+?\});\s*(?:window|<\/script>)/s)
  if (!m) throw new Error('ytInitialData غير موجود')

  const acc = []
  collectRenderers(JSON.parse(m[1]), acc, 'scrape')
  if (!acc.length) throw new Error('scrape فارغ')
  return acc
}

async function searchInnertube(query, clientName) {
  if (!YT_WEB_KEY) throw new Error('YouTube API key is not configured; set YOUTUBE_API_KEY')
  const client = clientName === 'MWEB'
    ? { clientName: 'MWEB', clientVersion: '2.20240620.05.00', hl: 'en', gl: 'US' }
    : { clientName: 'WEB', clientVersion: '2.20240620.05.00', hl: 'en', gl: 'US' }

  const data = await getJson(`https://www.youtube.com/youtubei/v1/search?key=${YT_WEB_KEY}&prettyPrint=false`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://www.youtube.com',
      Cookie: cookieHeader(),
      'X-Youtube-Client-Name': clientName === 'MWEB' ? '2' : '1',
      'X-Youtube-Client-Version': client.clientVersion
    },
    body: JSON.stringify({ context: { client }, query })
  }, 12000)

  const acc = []
  collectRenderers(data, acc, `innertube-${clientName.toLowerCase()}`)
  if (!acc.length) throw new Error('innertube فارغ')
  return acc
}

/* 5) Piped */
async function searchPiped(query) {
  const { piped } = await getInstances()
  return anyInstance(piped, async base => {
    const data = await getJson(`${base}/search?q=${encodeURIComponent(query)}&filter=videos`, {}, 9000)
    const out = (data.items || [])
      .filter(i => i.url?.includes('watch?v='))
      .map(i => ({
        id: i.url.split('v=')[1].split('&')[0],
        title: i.title || '',
        duration: i.duration > 0 ? i.duration : (i.isShort ? 30 : 0),
        uploader: i.uploaderName || 'YouTube',
        source: 'piped'
      }))
    if (!out.length) throw new Error('piped فارغ')
    return out
  }, 8)
}

/* 6) Invidious */
async function searchInvidious(query) {
  const { invidious } = await getInstances()
  return anyInstance(invidious, async base => {
    const data = await getJson(`${base}/api/v1/search?q=${encodeURIComponent(query)}&type=video`, {}, 9000)
    const out = (Array.isArray(data) ? data : [])
      .filter(i => i.videoId)
      .map(i => ({
        id: i.videoId,
        title: i.title || '',
        duration: i.lengthSeconds || 0,
        uploader: i.author || 'YouTube',
        source: 'invidious'
      }))
    if (!out.length) throw new Error('invidious فارغ')
    return out
  }, 8)
}

/* ── أدوات تيك توك المشتركة ── */
function absUrl(u, base = 'https://www.tikwm.com') {
  if (!u || typeof u !== 'string') return null
  if (u.startsWith('http')) return u
  if (u.startsWith('//')) return `https:${u}`
  if (u.startsWith('/')) return base + u
  return null
}

/* يحوّل عنصراً من أي API لبحث تيك توك إلى شكلنا الموحّد */
function normTik(v, source) {
  if (!v || typeof v !== 'object') return null
  const id = v.video_id || v.videoId || v.aweme_id || v.id
  let play =
    v.play || v.nowm || v.no_watermark || v.nowatermark || v.noWatermark ||
    v.video_url || v.videoUrl || v.download ||
    v.video?.noWatermark || v.video?.play_addr?.url_list?.[0] ||
    v.wmplay
  if (Array.isArray(play)) play = play[0]
  play = absUrl(play)
  if (!id || !play) return null

  const authorId = v.author?.unique_id || v.author?.uniqueId || v.username || ''
  const authorName =
    v.author?.nickname ||
    (typeof v.author === 'string' ? v.author : '') ||
    authorId || 'TikTok'

  return {
    id: `tw_${id}`,
    title: v.title || v.desc || v.caption || v.description || 'TikTok Edit',
    duration: parseInt(v.duration) || 0,
    uploader: authorName,
    source,
    directUrl: play,
    tiktokUrl: `https://www.tiktok.com/@${authorId || 'x'}/video/${id}`
  }
}

/* يبحث داخل أي JSON عن أول مصفوفة فيها فيديوهات صالحة */
function findTikArray(node, source, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 5) return []
  if (Array.isArray(node)) {
    const mapped = node.map(i => normTik(i, source)).filter(Boolean)
    if (mapped.length) return mapped
    for (const n of node.slice(0, 5)) {
      const r = findTikArray(n, source, depth + 1)
      if (r.length) return r
    }
    return []
  }
  for (const k of Object.keys(node)) {
    const r = findTikArray(node[k], source, depth + 1)
    if (r.length) return r
  }
  return []
}

/* 7) TikWM — 3 صيغ ونطاقين */
async function searchTikWM(query) {
  const form = () => new URLSearchParams({ keywords: query, count: '20', cursor: '0', web: '1', hd: '1' })
  const attempts = []

  for (const base of ['https://www.tikwm.com', 'https://tikwm.com']) {
    attempts.push(async () => {
      const data = await getJson(`${base}/api/feed/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form()
      }, 12000)
      const out = findTikArray(data?.data?.videos || [], 'tikwm')
      if (!out.length) throw new Error('tikwm فارغ')
      return out
    })
  }
  attempts.push(async () => {
    const data = await getJson(
      `https://www.tikwm.com/api/feed/search?keywords=${encodeURIComponent(query)}&count=20&cursor=0&hd=1`, {}, 12000
    )
    const out = findTikArray(data?.data?.videos || [], 'tikwm')
    if (!out.length) throw new Error('tikwm GET فارغ')
    return out
  })

  return Promise.any(attempts.map(f => f()))
}

/* 8) APIs احتياطية لبحث تيك توك (تُجرَّب كلها بالتوازي) */
const TIK_API_LIST = [
  q => `https://api.siputzx.my.id/api/s/tiktok?query=${q}`,
  q => `https://api.ryzendesu.vip/api/search/tiktok?query=${q}`,
  q => `https://api.agatz.xyz/api/tiktoksearch?message=${q}`,
  q => `https://delirius-apiofc.vercel.app/search/tiktoksearch?query=${q}`,
  q => `https://api.vreden.my.id/api/tiktoksearch?query=${q}`
]

async function searchTikApis(query) {
  const q = encodeURIComponent(query)
  return Promise.any(TIK_API_LIST.map(async build => {
    const data = await getJson(build(q), {}, 12000)
    const out = findTikArray(data, 'tik-api')
    if (!out.length) throw new Error('tik-api فارغ')
    return out
  }))
}

/* ── تحويل معرّفات يوتيوب إلى عناصر (عنوان عبر oEmbed) ── */
async function idsToItems(ids, source) {
  const uniq = [...new Set(ids)].filter(i => VID_RE.test(i)).slice(0, 16)
  if (!uniq.length) throw new Error(`${source} فارغ`)

  const items = (await Promise.all(uniq.map(async id => {
    try {
      const j = await getJson(
        `https://www.youtube.com/oembed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}&format=json`, {}, 6000
      )
      return { id, title: j.title || '', duration: 0, uploader: j.author_name || 'YouTube', source }
    } catch { return null }
  }))).filter(Boolean)

  /* لو تعذّر oEmbed تماماً نرجع المعرّفات بعنوان عام بدل لا شيء */
  if (!items.length) {
    return uniq.slice(0, 10).map((id, i) => ({
      id, title: `YouTube Edit #${i + 1}`, duration: 0, uploader: 'YouTube', source
    }))
  }
  return items
}

function extractYtIds(text) {
  const decoded = safeDecode(text.replace(/&amp;/g, '&'))
  const ids = []
  for (const t of [text, decoded]) {
    for (const m of t.matchAll(/(?:watch\?v=|youtu\.be\/|\/shorts\/)([\w-]{11})/g)) ids.push(m[1])
  }
  return ids
}

/* 9) DuckDuckGo */
async function searchDDG(query) {
  const html = await (await fetchRaw(
    `https://html.duckduckgo.com/html/?q=${encodeURIComponent('site:youtube.com ' + query)}`,
    { headers: { 'Accept-Language': 'en-US,en;q=0.9' } }, 12000
  )).text()
  return idsToItems(extractYtIds(html), 'ddg')
}

/* 10) Bing */
async function searchBing(query) {
  const html = await (await fetchRaw(
    `https://www.bing.com/videos/search?q=${encodeURIComponent(query + ' youtube')}&form=QBVR`,
    { headers: { 'Accept-Language': 'en-US,en;q=0.9' } }, 12000
  )).text()
  return idsToItems(extractYtIds(html), 'bing')
}

/* ═══════════════════════════════════════════
   🔎 البحث المجمّع (كل المصادر بالتوازي)
   ═══════════════════════════════════════════ */
function buildSources(query) {
  const yq = /short|edit|amv|phonk/i.test(query) ? query : `${query} edit shorts`
  return [
    ['yt-dlp', () => searchYtDlp(yq)],
    ['scrape', () => searchScrape(yq)],
    ['innertube-web', () => searchInnertube(yq, 'WEB')],
    ['innertube-mweb', () => searchInnertube(yq, 'MWEB')],
    ['piped', () => searchPiped(yq)],
    ['invidious', () => searchInvidious(yq)],
    ['tikwm', () => searchTikWM(query)],
    ['tik-apis', () => searchTikApis(query)],
    ['ddg', () => searchDDG(yq)],
    ['bing', () => searchBing(yq)]
  ]
}

/* دمج بالتناوب (واحد من كل مصدر) مع إزالة التكرار والفلترة */
function mergeCollected(collected) {
  const lists = collected.map(([, list]) => list)
  const seen = new Set()
  const merged = []

  for (let i = 0; ; i++) {
    let any = false
    for (const list of lists) {
      if (i >= list.length) continue
      any = true
      const v = list[i]
      if (!v?.id || !v.title || seen.has(v.id)) continue
      const d = v.duration
      if (d && (d < MIN_DURATION || d > MAX_DURATION)) continue
      seen.add(v.id)
      merged.push({ ...v, url: v.tiktokUrl || `https://www.youtube.com/watch?v=${v.id}` })
    }
    if (!any) break
  }

  // الشورتات (≤ 60 ثانية) أولاً ثم الباقي
  const shorts = merged.filter(v => v.duration && v.duration <= 60)
  const rest = merged.filter(v => !(v.duration && v.duration <= 60))
  return [...shorts, ...rest]
}

async function searchAll(query) {
  const sources = buildSources(query)
  const collected = []
  const started = Date.now()

  const tasks = sources.map(([name, fn]) =>
    fn()
      .then(list => {
        console.log(`[TIK] ✅ ${name}: ${list.length}`)
        collected.push([name, list])
      })
      .catch(e => console.log(`[TIK] ❌ ${name}: ${errMsg(e)}`))
  )

  /* ننتظر كل المصادر، لكن نكتفي مبكراً إن توفرت نتائج كافية */
  await new Promise(resolve => {
    let finished = false
    const finish = () => { if (!finished) { finished = true; clearInterval(timer); resolve() } }
    const timer = setInterval(() => {
      const elapsed = Date.now() - started
      if (elapsed >= SEARCH_HARD_MS) return finish()
      if (elapsed >= SEARCH_SOFT_MS && mergeCollected(collected).length >= MAX_RESULTS) finish()
    }, 400)
    Promise.allSettled(tasks).then(finish)
  })

  return mergeCollected(collected)
}

/* ═══════════════════════════════════════════
   💾 كاش النتائج على القرص (شبكة أمان أخيرة)
   ═══════════════════════════════════════════ */
function loadCache() {
  try { return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) } catch { return { q: {}, last: [] } }
}

function saveCache(query, results) {
  try {
    ensureTmp()
    const c = loadCache()
    c.q ||= {}
    c.q[query.toLowerCase()] = { time: Date.now(), results: results.slice(0, 30) }
    c.last = results.slice(0, 30)
    const keys = Object.keys(c.q)
    if (keys.length > 60) for (const k of keys.slice(0, keys.length - 60)) delete c.q[k]
    fs.writeFileSync(CACHE_FILE, JSON.stringify(c))
  } catch {}
}

function cacheLookup(query) {
  const c = loadCache()
  const ql = query.toLowerCase()
  if (c.q?.[ql]?.results?.length) return c.q[ql].results
  for (const [k, v] of Object.entries(c.q || {})) {
    if (v.results?.length && (k.includes(ql) || ql.includes(k))) return v.results
  }
  return c.last?.length ? c.last : []
}

/* بحث بإعادة محاولة تلقائية بكلمات بديلة + الكاش */
async function searchWithFallback(query) {
  const started = Date.now()
  const attempts = [...new Set([
    query,
    `${query} edit`,
    `${query} anime edit shorts`,
    rand(SEARCH_KEYWORDS),
    rand(SEARCH_KEYWORDS),
    'anime edit shorts',
    'phonk edit'
  ])]

  for (const q of attempts) {
    if (Date.now() - started > 100000) break
    console.log(`[TIK] 🔍 محاولة: ${q}`)
    const res = await searchAll(q)
    if (res.length) {
      saveCache(q, res)
      if (q !== query) saveCache(query, res)
      return { results: res, usedQuery: q, fromCache: false }
    }
    await sleep(400)
  }

  const cached = cacheLookup(query)
  if (cached.length) {
    console.log(`[TIK] 💾 استخدام الكاش (${cached.length})`)
    return { results: cached, usedQuery: query, fromCache: true }
  }

  return { results: [], usedQuery: query, fromCache: false }
}

/* ═══════════════════════════════════════════
   🎬 التحميل (سلسلة بدائل)
   ═══════════════════════════════════════════ */
async function downloadUrlToFile(url, dest, referer = '') {
  const res = await fetchRaw(url, { headers: referer ? { Referer: referer } : {} }, 120000)
  const len = parseInt(res.headers.get('content-length') || '0')
  if (len > MAX_BYTES) throw new Error('الملف كبير جداً')
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length < 10 * 1024) throw new Error('الملف صغير/تالف')
  if (buf.length > MAX_BYTES) throw new Error('الملف كبير جداً')
  fs.writeFileSync(dest, buf)
  return dest
}

function findOutput(prefix) {
  const f = fs.readdirSync(TMP_DIR).find(n => n.startsWith(prefix) && !n.endsWith('.part'))
  return f ? path.join(TMP_DIR, f) : null
}

async function ytdlpDownload(url, id, { cookiesFile = null, client = null } = {}) {
  const prefix = `yt_${id}`
  const args = ['--js-runtimes', 'node']
  if (cookiesFile) args.push('--cookies', cookiesFile)
  if (client) args.push('--extractor-args', `youtube:player_client=${client}`)
  args.push(
    '--geo-bypass', '--force-ipv4',
    '--match-filter', `duration <= ${MAX_DURATION}`,
    '-f', '18/best[ext=mp4][height<=480]/worst[ext=mp4]/best[height<=480]/worst',
    '--max-filesize', '50M',
    '--no-playlist', '--no-warnings', '--quiet',
    '-o', path.join(TMP_DIR, `${prefix}.%(ext)s`),
    url
  )
  await runYtDlp(args, 180000)
  const file = findOutput(prefix)
  if (!file) throw new Error('yt-dlp لم ينتج ملفاً')
  return file
}

async function pipedDownload(videoId, dest) {
  const { piped } = await getInstances()
  const streamUrl = await anyInstance(piped, async base => {
    const data = await getJson(`${base}/streams/${videoId}`, {}, 10000)
    const list = (data.videoStreams || [])
      .filter(s => !s.videoOnly && /mp4/i.test(s.mimeType || s.format || '') && s.url)
      .sort((a, b) => (parseInt(a.quality) || 0) - (parseInt(b.quality) || 0))
    if (!list.length) throw new Error('لا ستريم')
    return list[0].url
  }, 8)
  return downloadUrlToFile(streamUrl, dest, 'https://www.youtube.com/')
}

async function invidiousDownload(videoId, dest) {
  const { invidious } = await getInstances()
  const streamUrl = await anyInstance(invidious, async base => {
    const data = await getJson(`${base}/api/v1/videos/${videoId}?local=true`, {}, 10000)
    const list = (data.formatStreams || [])
      .filter(s => /mp4/i.test(s.container || s.type || '') && s.url)
    if (!list.length) throw new Error('لا ستريم')
    const u = list.find(s => String(s.itag) === '18')?.url || list[0].url
    return u.startsWith('/') ? base + u : u
  }, 8)
  return downloadUrlToFile(streamUrl, dest, 'https://www.youtube.com/')
}

/* تيك توك: رابط الفيديو الجديد من TikWM بالرابط الأصلي */
async function tikwmDownload(tiktokUrl, dest) {
  const body = new URLSearchParams({ url: tiktokUrl, hd: '1' })
  const data = await Promise.any(['https://www.tikwm.com', 'https://tikwm.com'].map(base =>
    getJson(`${base}/api/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    }, 15000)
  ))
  const link = absUrl(data?.data?.hdplay || data?.data?.play)
  if (!link) throw new Error('TikWM بلا رابط')
  return downloadUrlToFile(link, dest)
}

async function downloadVideo(video) {
  ensureTmp()
  const id = Date.now()
  const dest = path.join(TMP_DIR, `yt_${id}.mp4`)
  const isTikTok = video.id.startsWith('tw_')
  const ytUrl = `https://www.youtube.com/watch?v=${video.id}`

  const steps = []

  if (video.directUrl) steps.push(['رابط مباشر', () => downloadUrlToFile(video.directUrl, dest)])

  if (isTikTok) {
    const ttCookies = cookieFileFor(/tiktok\.com/i)
    steps.push(['TikWM', () => tikwmDownload(video.tiktokUrl, dest)])
    if (ttCookies) {
      steps.push(['yt-dlp تيك توك + cookies', () => ytdlpDownload(video.tiktokUrl, id, { cookiesFile: ttCookies })])
    }
    steps.push(['yt-dlp تيك توك', () => ytdlpDownload(video.tiktokUrl, id)])
  } else {
    const ytCookies = cookieFileFor(/youtube\.com|google\.com/i)
    if (ytCookies) {
      steps.push(['yt-dlp + cookies', () => ytdlpDownload(ytUrl, id, { cookiesFile: ytCookies })])
      steps.push(['yt-dlp + cookies (tv/mweb)', () => ytdlpDownload(ytUrl, id, { cookiesFile: ytCookies, client: 'tv,mweb,web_safari' })])
    }
    steps.push(['yt-dlp أندرويد', () => ytdlpDownload(ytUrl, id, { client: 'android,ios,web' })])
    steps.push(['yt-dlp web_embedded', () => ytdlpDownload(ytUrl, id, { client: 'web_embedded,mweb' })])
    steps.push(['yt-dlp عادي', () => ytdlpDownload(ytUrl, id)])
    steps.push(['Piped', () => pipedDownload(video.id, dest)])
    steps.push(['Invidious', () => invidiousDownload(video.id, dest)])
  }

  const errors = []
  for (const [name, fn] of steps) {
    try {
      console.log(`[TIK] 🎬 ${name}: ${video.id}`)
      const file = await fn()
      const size = fs.statSync(file).size
      if (size < 10 * 1024) throw new Error('ملف تالف')
      console.log(`[TIK] ✅ ${name} (${(size / 1024 / 1024).toFixed(2)} MB)`)
      return file
    } catch (e) {
      const msg = errMsg(e)
      console.log(`[TIK] ❌ ${name}: ${msg}`)
      errors.push(`${name}: ${msg}`)
      // تنظيف أي ملف ناقص
      try {
        for (const f of fs.readdirSync(TMP_DIR)) {
          if (f.startsWith(`yt_${id}`)) fs.unlinkSync(path.join(TMP_DIR, f))
        }
      } catch {}
    }
  }
  throw new Error(`فشلت كل الطرق (${errors.length}): ${errors[errors.length - 1] || ''}`)
}

/* ═══════════════════════════════════════════
   🧹 تنظيف الجلسات المنتهية
   ═══════════════════════════════════════════ */
setInterval(() => {
  const now = Date.now()
  for (const [k, s] of sessions.entries()) {
    if (now - s.time > SESSION_TTL) sessions.delete(k)
  }
}, 60000)

/* ═══════════════════════════════════════════
   🔍 استخراج نص الزر المضغوط
   ═══════════════════════════════════════════ */
function extractButtonId(m) {
  const msg = m.message || {}
  if (msg.listResponseMessage?.singleSelectReply?.selectedRowId)
    return msg.listResponseMessage.singleSelectReply.selectedRowId
  if (msg.buttonsResponseMessage?.selectedButtonId)
    return msg.buttonsResponseMessage.selectedButtonId
  if (msg.templateButtonReplyMessage?.selectedId)
    return msg.templateButtonReplyMessage.selectedId
  if (msg.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson) {
    try {
      const params = JSON.parse(msg.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson)
      if (params.id) return params.id
    } catch {}
  }
  return m.text
}

/* ═══════════════════════════════════════════
   🎯 المعالج الرئيسي
   ═══════════════════════════════════════════ */
let handler = async (m, { conn, text, usedPrefix, command }) => {
  const query = text?.trim() || rand(SEARCH_KEYWORDS)
  const key = `${m.chat}_${m.sender}`

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})

  try {
    const { results: all, usedQuery, fromCache } = await searchWithFallback(query)

    if (!all.length) {
      await conn.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } }).catch(() => {})
      return m.reply(
        `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏\n` +
        `   *𝐘𝐔-𝐆𝐈-𝐎𝐇 𝐁𝐎𝐓*\n` +
        `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏\n\n` +
        `⚠️ *السيرفر غير متصل بالإنترنت حالياً (كل المصادر فشلت ولا يوجد كاش).*\n` +
        `أعد المحاولة بعد لحظات:\n` +
        `📌 *${usedPrefix + command} ${query}*\n\n` +
        `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏`
      )
    }

    let filtered = all.filter(v => !lastVideos.includes(v.id))
    if (filtered.length < 3) filtered = all

    const results = filtered.slice(0, MAX_RESULTS)
    sessions.set(key, { time: Date.now(), query: usedQuery, results })

    /* 📝 النص */
    let bodyText =
      `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏\n` +
      `   *𝐘𝐔-𝐆𝐈-𝐎𝐇 𝐁𝐎𝐓*\n` +
      `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏\n\n` +
      `🔍 *البحث:* ${usedQuery}\n` +
      `📊 *النتائج:* ${results.length}\n` +
      (fromCache ? `💾 _نتائج محفوظة مسبقاً (المصادر مشغولة الآن)_\n` : '') +
      `\n━━━━━━━━━━━━━━━\n`

    results.forEach((v, i) => {
      bodyText += `*${i + 1}.* ${v.title.slice(0, 45)}\n`
      bodyText += `      ⏱️ ${formatDuration(v.duration)} | 👤 ${v.uploader.slice(0, 20)}\n`
    })

    bodyText +=
      `\n━━━━━━━━━━━━━━━\n` +
      `📌 *اختر من الأزرار* 👇\n\n` +
      `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏\n` +
      `   *┆KYRILLOS-MD ┆*\n` +
      `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏`

    /* 🎛️ الأزرار */
    const rows = results.map((v, i) => ({
      header: `${i + 1}️⃣`,
      title: v.title.slice(0, 30),
      description: `⏱️ ${formatDuration(v.duration)} | 👤 ${v.uploader.slice(0, 15)}`,
      id: `.تيك_${i + 1}`
    }))

    const buttons = [
      {
        name: 'single_select',
        buttonParamsJson: JSON.stringify({
          title: '🎬 اختر الفيديو',
          sections: [{ title: `🔍 نتائج: ${usedQuery.slice(0, 20)}`, rows }]
        })
      }
    ]

    const interactiveMessage = {
      body: { text: bodyText },
      footer: { text: `${EMOJI} ${BOT_NAME}` },
      header: { hasMediaAttachment: false, title: '' },
      nativeFlowMessage: { buttons }
    }

    try {
      const msg = generateWAMessageFromContent(
        m.chat,
        {
          viewOnceMessage: {
            message: {
              interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
            }
          }
        },
        { userJid: conn.user.jid, quoted: m }
      )
      await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
    } catch (err) {
      /* 🛟 بديل نصي إذا فشلت الأزرار: اكتب .تيك_1 أو .تيك_2 ... */
      console.log('[TIK] ⚠️ فشلت الأزرار، إرسال نص:', err.message)
      await m.reply(
        bodyText.replace('📌 *اختر من الأزرار* 👇', `📌 *للتحميل اكتب:* ${usedPrefix}تيك_1  (أو رقم آخر)`)
      )
    }

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})

  } catch (e) {
    console.error('🎬 tik error:', e.message)
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
    await m.reply(`🃏 ❌ *خطأ غير متوقع:* ${short(e.message, 120)}\nأعد المحاولة.`)
  }
}

/* ═══════════════════════════════════════════
   🎯 معالج ضغط الأزرار
   ═══════════════════════════════════════════ */
handler.before = async function (m, { conn }) {
  const buttonId = extractButtonId(m)
  if (!buttonId || typeof buttonId !== 'string') return false

  const match = buttonId.trim().match(/^[.!#/]?تيك_(\d+)$/)
  if (!match) return false

  const key = `${m.chat}_${m.sender}`
  const session = sessions.get(key)

  if (!session) {
    await m.reply('🃏 ⏱️ *الجلسة انتهت، أرسل* `.تيك` *مرة أخرى.*')
    return true
  }

  if (Date.now() - session.time > SESSION_TTL) {
    sessions.delete(key)
    await m.reply('🃏 ⏱️ *انتهت الجلسة، أرسل الأمر مرة أخرى.*')
    return true
  }

  const index = parseInt(match[1]) - 1
  const video = session.results[index]

  if (!video) {
    await m.reply('🃏 ❌ *رقم غير صحيح.*')
    return true
  }

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})

  const loading = await conn.reply(
    m.chat,
    `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏\n` +
    `   *𝐘𝐔-𝐆𝐈-𝐎𝐇 𝐁𝐎𝐓*\n` +
    `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏\n\n` +
    `⏳ *جارٍ تحميل الفيديو ${index + 1}...*\n` +
    `🎬 ${video.title.slice(0, 50)}\n\n` +
    `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏`,
    m
  )

  let videoPath = null
  try {
    videoPath = await downloadVideo(video)
    const buffer = fs.readFileSync(videoPath)

    try { await conn.sendMessage(m.chat, { delete: loading.key }) } catch {}

    await conn.sendMessage(m.chat, {
      video: buffer,
      mimetype: 'video/mp4',
      caption:
        `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏\n` +
        `   *𝐘𝐔-𝐆𝐈-𝐎𝐇 𝐁𝐎𝐓*\n` +
        `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏\n\n` +
        `🎬 *${video.title}*\n\n` +
        `🔍 *البحث:* ${session.query}\n` +
        `👤 *القناة:* ${video.uploader}\n` +
        `⏱️ *المدة:* ${formatDuration(video.duration)}\n` +
        `📊 *رقم:* ${index + 1}/${session.results.length}\n` +
        `👑 *المطور:* ${DEV_NAME}\n\n` +
        `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏\n` +
        `   *┆KYRILLOS-MD ┆*\n` +
        `🃏 ━━━━━━ ──🍁── ━━━━━━ 🃏`
    }, { quoted: m })

    lastVideos.push(video.id)
    if (lastVideos.length > 30) lastVideos.shift()

    /* الجلسة تبقى فعّالة لتختار فيديو آخر من نفس القائمة */
    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})

  } catch (e) {
    console.error('🎬 tik send error:', e.message)
    try { await conn.sendMessage(m.chat, { delete: loading.key }) } catch {}
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
    await m.reply(`🃏 ❌ *تعذّر تحميل هذا الفيديو، جرّب رقماً آخر من القائمة.*\n_${short(e.message, 120)}_`)
  } finally {
    if (videoPath && fs.existsSync(videoPath)) {
      try { fs.unlinkSync(videoPath) } catch {}
    }
  }

  return true
}

/* ═══════════════════════════════════════════
   📌 الإعدادات
   ═══════════════════════════════════════════ */
handler.help = ['تيك', 'ايديت']
handler.tags = ['downloader', 'anime']
handler.command = /^(تيك|ايديت|tiktok_edit|tiktok)$/i

export default handler
