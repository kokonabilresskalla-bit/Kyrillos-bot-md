// plugins/كشف.js
// ✧ KYRILLOS-MD — كشف ViewOnce 👁️ (نسخة ذكية: التقاط عند الوصول)
//
// لماذا فشلت الطرق القديمة؟ عند الرد على رسالة ViewOnce لا يرسل واتساب مفتاح الميديا
// داخل الرسالة المقتبسة (mediaKey فارغ) فلا يمكن فكّها من الرد أبداً.
// الحل هنا: البوت يلتقط كل ViewOnce لحظة وصوله (والمفتاح كامل)، يحفظه مؤقتاً على القرص،
// ثم يكشفه عند الأمر.
//
// الاستخدام:  رد على الرسالة بـ  .كشف      |      .كشف  (بدون رد = قائمة آخر ما التُقط هنا)
// ملاحظة: يلتقط فقط ما يصل بعد تشغيل البلوجين، ويحتفظ به 3 ساعات ثم يحذفه تلقائياً.

import fs from 'fs'
import path from 'path'
import { Transform } from 'stream'
import { pipeline } from 'stream/promises'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'

const DIR = path.join(process.cwd(), 'tmp', 'vo-cache')
const TTL = 3 * 60 * 60 * 1000          // مدة الاحتفاظ
const MAX_ITEMS = 60                    // أقصى عدد عناصر محفوظة
const MAX_FILE = 80 * 1024 * 1024       // أقصى حجم للعنصر
const MAX_TOTAL = 400 * 1024 * 1024     // أقصى حجم إجمالي على القرص

const cache = new Map()    // messageId → meta (بالترتيب من الأقدم للأحدث)
const pending = new Map()  // messageId → Promise الالتقاط الجاري
const failed = new Map()   // messageId → سبب فشل الالتقاط (حتى نشرحه للمستخدم)
let total = 0

try { fs.mkdirSync(DIR, { recursive: true }); for (const f of fs.readdirSync(DIR)) fs.rmSync(path.join(DIR, f), { force: true }) } catch {}

const drop = (id) => {
  const it = cache.get(id)
  if (!it) return
  cache.delete(id); total -= it.size || 0
  try { fs.rmSync(it.file, { force: true }) } catch {}
}
const sweep = () => {
  const now = Date.now()
  for (const [id, it] of cache) if (now - it.ts > TTL) drop(id)
  while (cache.size > MAX_ITEMS || total > MAX_TOTAL) drop(cache.keys().next().value)
}
if (global.__voTimer) clearInterval(global.__voTimer)   // لا تتراكم المؤقتات عند إعادة تحميل البلوجين
global.__voTimer = setInterval(sweep, 5 * 60 * 1000)
global.__voTimer.unref?.()

/* ───────── اكتشاف ViewOnce بكل أشكاله ───────── */
const WRAPS = ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'documentWithCaptionMessage']
const VO_WRAPS = new Set(['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension'])
const MEDIA = [['imageMessage', 'image'], ['videoMessage', 'video'], ['audioMessage', 'audio']]

function findViewOnce(message) {
  let msg = message, vo = false
  for (let i = 0; i < 6 && msg; i++) {
    const w = WRAPS.find(k => msg[k]?.message)
    if (!w) break
    if (VO_WRAPS.has(w)) vo = true
    msg = msg[w].message
  }
  if (!msg) return null
  for (const [key, type] of MEDIA) {
    const obj = msg[key]
    if (obj && (vo || obj.viewOnce === true)) return { key, type, obj }
  }
  return null
}

const hasKey = (obj) => !!obj?.mediaKey && obj.mediaKey.length > 0 && !!(obj.url || obj.directPath)

/* ───────── تنزيل إلى القرص (بدون تحميل الملف في الرام) ───────── */
async function saveMedia(hit, file) {
  const stream = await downloadContentFromMessage(hit.obj, hit.type)
  let n = 0
  const limiter = new Transform({
    transform(chunk, _enc, cb) { n += chunk.length; n > MAX_FILE ? cb(new Error('too-big')) : cb(null, chunk) }
  })
  try { await pipeline(stream, limiter, fs.createWriteStream(file)) } catch (e) { try { fs.rmSync(file, { force: true }) } catch {}; throw e }
  if (n < 100) { try { fs.rmSync(file, { force: true }) } catch {}; throw new Error('empty') }
  return n
}

/* ───────── الالتقاط عند الوصول ───────── */
function capture(m) {
  const chat = m.chat || m.key?.remoteJid
  if (!chat || chat === 'status@broadcast') return
  let hit = findViewOnce(m.message)
  if (!hit && /^(image|video|audio)Message$/.test(m.mtype || '') && m.msg?.viewOnce) hit = { key: m.mtype, type: m.mtype.replace('Message', ''), obj: m.msg }
  if (!hit || !hasKey(hit.obj)) return
  const id = m.id || m.key?.id
  if (!id || cache.has(id) || pending.has(id)) return

  const file = path.join(DIR, `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.bin`)
  const job = (async () => {
    fs.mkdirSync(DIR, { recursive: true })
    const size = await saveMedia(hit, file)
    cache.set(id, {
      id, chat, sender: m.sender || '', type: hit.type, mimetype: hit.obj.mimetype || '',
      ptt: !!hit.obj.ptt, caption: hit.obj.caption || '', file, size, ts: Date.now()
    })
    total += size
    sweep()
  })().catch((e) => {
    failed.set(id, e?.message === 'too-big' ? 'too-big' : 'error')
    if (failed.size > 100) failed.delete(failed.keys().next().value)
  }).finally(() => pending.delete(id))
  pending.set(id, job)
}

/* ───────── مساعدات العرض ───────── */
const HEAD = (t) => `> ❄️ *KYRILLOS-MD: "${t}"*\n> `
const ICON = { image: '🖼️', video: '🎬', audio: '🎙️' }
const LABEL = { image: 'صورة', video: 'فيديو', audio: 'صوت' }
const ago = (ts) => { const s = Math.max(0, (Date.now() - ts) / 1000 | 0); return s < 60 ? 'الآن' : s < 3600 ? `منذ ${s / 60 | 0} د` : `منذ ${s / 3600 | 0} س` }
const num = (jid) => String(jid || '').split('@')[0].split(':')[0]

async function sendRevealed(conn, m, it) {
  const quoted = { quoted: m }
  const who = it.sender ? `\n> 👤 @${num(it.sender)}` : ''
  const cap = `${HEAD('تم الكشف!')}🔓 ${LABEL[it.type]}${who}${it.caption ? `\n> 💬 ${it.caption}` : ''}`
  const mentions = it.sender ? [it.sender] : []
  if (it.type === 'image') return conn.sendMessage(m.chat, { image: { url: it.file }, caption: cap, mentions }, quoted)
  if (it.type === 'video') return conn.sendMessage(m.chat, { video: { url: it.file }, caption: cap, mimetype: it.mimetype || 'video/mp4', mentions }, quoted)
  await conn.sendMessage(m.chat, { audio: { url: it.file }, mimetype: it.mimetype || 'audio/ogg; codecs=opus', ptt: it.ptt }, quoted)
  return conn.sendMessage(m.chat, { text: cap, mentions }, quoted)
}

async function listHere(conn, m) {
  const items = [...cache.values()].filter(x => x.chat === m.chat).reverse().slice(0, 10)
  if (!items.length) {
    return m.reply(`${HEAD('لا يوجد')}👁️ لم أُسجّل أي ViewOnce في هذه المحادثة بعد.\n> \n> 🔒 أي ViewOnce يصل الآن أحفظه تلقائياً،\n> ثم ردّ عليه بـ *.كشف* أو اكتب *.كشف* لعرض القائمة.`)
  }
  if (typeof conn.sendBtns !== 'function') {
    return m.reply(`${HEAD('آخر ما التُقط')}` + items.map((x, i) => `${i + 1}. ${ICON[x.type]} ${LABEL[x.type]} · ${ago(x.ts)}`).join('\n> ') + '\n> \n> ↩️ ردّ على الرسالة بـ *.كشف*')
  }
  return conn.sendBtns(m.chat, {
    title: '👁️ كشف ViewOnce',
    text: `التُقط ${items.length} في هذه المحادثة.\nاختر ما تريد كشفه 👇`,
    buttons: [{
      text: '🔓 اختر ميديا',
      list: { title: 'آخر ما التُقط', sections: [{ title: 'ViewOnce', rows: items.map(x => ({ id: `.كشف ${x.id}`, title: `${ICON[x.type]} ${LABEL[x.type]} · ${ago(x.ts)}`.slice(0, 24), description: x.sender ? `من @${num(x.sender)}`.slice(0, 72) : 'ViewOnce' })) }] }
    }]
  }, { quoted: m })
}

/* ───────── المسار الاحتياطي: فكّ من الرد إن كان المفتاح موجوداً ───────── */
async function fromQuoted(m) {
  const qm = m.msg?.contextInfo?.quotedMessage || m.quoted?.message
  let hit = findViewOnce(qm)
  if (!hit && m.quoted && /^(image|video|audio)Message$/.test(m.quoted.mtype || '') && m.quoted.msg?.viewOnce) hit = { key: m.quoted.mtype, type: m.quoted.mtype.replace('Message', ''), obj: m.quoted.msg }
  if (!hit) return { err: qm && Object.keys(qm).length ? 'not-vo' : 'unknown' }
  if (!hasKey(hit.obj)) return { err: 'no-key' }
  fs.mkdirSync(DIR, { recursive: true })
  const file = path.join(DIR, `q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.bin`)
  try {
    const size = await saveMedia(hit, file)
    const it = { id: `q_${Date.now()}`, chat: m.chat, sender: m.quoted?.sender || '', type: hit.type, mimetype: hit.obj.mimetype || '', ptt: !!hit.obj.ptt, caption: hit.obj.caption || '', file, size, ts: Date.now() }
    return { it, temp: true }
  } catch (e) { return { err: e.message } }
}

/* ───────── الأمر ───────── */
let handler = async (m, { conn, text = '' }) => {
  const react = async (e) => { try { await conn.sendMessage(m.chat, { react: { text: e, key: m.key } }) } catch {} }
  const arg = String(text).trim()

  let id = m.quoted ? (m.quoted.id || '') : ''
  if (!id && /^[\w-]{6,40}$/.test(arg)) id = arg
  if (!id) return listHere(conn, m)

  await react('⏳')
  if (pending.has(id)) await Promise.race([pending.get(id), new Promise(r => setTimeout(r, 20000))])

  let it = cache.get(id)
  let temp = false
  if (it && !fs.existsSync(it.file)) { drop(id); it = null }
  let fail = ''
  if (!it && m.quoted) {
    const r = await fromQuoted(m)
    if (r.it) { it = r.it; temp = true } else fail = r.err
  }

  if (!it) {
    await react('❌')
    if (failed.get(id) === 'too-big') return m.reply(`${HEAD('حجم كبير')}👁️ هذه الميديا أكبر من الحد المسموح (80MB) فلم أحفظها.`)
    if (fail === 'not-vo') return m.reply(`${HEAD('ليست ViewOnce')}👁️ هذه الرسالة ليست ViewOnce 🔒`)
    return m.reply(`${HEAD('غير ملتقط')}👁️ لم يصل لي هذا الـ ViewOnce أثناء عمل البوت، وواتساب لا يعطي ميديته عند الرد.\n> \n> 🔒 أي ViewOnce جديد أحفظه تلقائياً، وبعدها *.كشف* يعمل مباشرة.\n> ⌛ أحتفظ بالملتقط 3 ساعات فقط.`)
  }

  try {
    await sendRevealed(conn, m, it)
    await react('✅')
  } catch (e) {
    await react('❌')
    m.reply(`${HEAD('فشل الإرسال')}👁️ ${e.message}`)
  } finally {
    if (temp) { try { fs.rmSync(it.file, { force: true }) } catch {} }
  }
}

/* يلتقط كل ViewOnce يصل (بدون إرسال أي شيء) */
handler.before = async function (m) {
  try { if (m && !m.isBaileys) capture(m) } catch {}
  return false
}

handler.help = ['كشف']
handler.tags = ['tools']
handler.command = /^(كشف|فضح|vv|viewonce|vo|rvo|viewmedia)$/i

export default handler