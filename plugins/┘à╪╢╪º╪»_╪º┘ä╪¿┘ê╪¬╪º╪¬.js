import { getConfiguredDeveloperNumbers } from '../core/developer_auth.js'
import fs from 'fs'

// ====================== الإعدادات ======================
const DB_PATH = './data/antibot.json'
const WHITELIST = []   // أرقام لا تُطرد أبداً، مثال: ['201XXXXXXXXX']
const BLACKLIST = []   // أرقام بوتات تُطرد دائماً عند أول رسالة (ما عدا المشرفين وبوتاتك)
const NOTIFY = true    // رسالة نصية سريعة بعد الطرد (بدون فيديو ولا صوت)
const REQUIRE_LINKED_DEVICE = true // لا يطرد أبداً من يراسل من هاتفه الأساسي (البوتات أجهزة مرتبطة دائماً)
const MAX_AGE = 60     // تجاهل الرسائل الأقدم من 60 ثانية
// ========================================================

fs.mkdirSync('./data', { recursive: true })
let db = {}
try { db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8')) } catch {}
const save = () => fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), () => {})

const numOf = (jid = '') => String(jid).split('@')[0].split(':')[0]
const wl = () => (db.__wl = Array.isArray(db.__wl) ? db.__wl : [])

// ---------- 1) كشف البصمة (قواعد قوية فقط، لا تمس الأعضاء العاديين) ----------
function detect(id = '') {
  if (!id) return null
  if (id.startsWith('3F') || id.length === 18) return null // سطح المكتب: لا يُطرد أبداً
  if (id.startsWith('NJX-')) return 'NJX Bot'
  if (id.startsWith('BAE5') && id.length === 16) return 'Baileys v2'
  if (id.startsWith('B24E') && id.length === 20) return 'Baileys v3'
  if (id.startsWith('8SCO') && id.length === 20) return 'Baileys v4'
  return null
}

// ---------- 2) كشف بالمحتوى: الأعضاء العاديون لا يرسلون أزراراً أو قوائم تفاعلية ----------
function unwrap(msg) {
  let c = msg?.message
  for (let i = 0; i < 4 && c; i++) {
    const inner =
      c.ephemeralMessage?.message ||
      c.viewOnceMessage?.message ||
      c.viewOnceMessageV2?.message ||
      c.viewOnceMessageV2Extension?.message ||
      c.documentWithCaptionMessage?.message ||
      c.editedMessage?.message
    if (!inner) break
    c = inner
  }
  return c || null
}
function ctxOf(c) {
  if (!c) return null
  for (const k of Object.keys(c)) {
    if (c[k] && typeof c[k] === 'object' && c[k].contextInfo) return c[k].contextInfo
  }
  return null
}
function textOf(c) {
  return c?.conversation || c?.extendedTextMessage?.text || c?.imageMessage?.caption || c?.videoMessage?.caption || ''
}
function detectByContent(msg) {
  const c = unwrap(msg)
  if (!c) return null
  if (c.buttonsMessage || c.listMessage || c.templateMessage || c.interactiveMessage) return 'Bot (أزرار/قائمة)'
  const ctx = ctxOf(c)
  if (ctx?.externalAdReply) return 'Bot (بطاقة إعلان)'            // البشر لا يرسلونها
  if (Number(ctx?.forwardingScore || 0) >= 500) return 'Bot (توجيه مزيف)'
  return null
}

// تذكّر رسائل الأوامر (.menu / !help ...) لكشف من يرد عليها آلياً خلال ثوانٍ
const cmdMemo = new Map()

// ---------- 3) حماية بوتاتك: الرئيسي والفرعيون والمالكون ----------
function isMine(nums) {
  try {
    const mine = new Set()
    if (global.conn?.user?.id) mine.add(numOf(global.conn.user.id))
    if (global.conn?.user?.lid) mine.add(numOf(global.conn.user.lid))
    for (const c of [...(global.conns || []), ...(global.subbots || [])]) {
      if (c?.user?.id) mine.add(numOf(c.user.id))
      if (c?.user?.lid) mine.add(numOf(c.user.lid))
    }
    for (const o of getConfiguredDeveloperNumbers()) mine.add(String(o).replace(/\D/g, ''))
    for (const w of wl()) mine.add(String(w))
    return nums.some(n => mine.has(n))
  } catch {
    return false
  }
}

// ---------- 4) المشرفون: كاش سريع، ويشمل صاحب المجموعة والمعرفات البديلة (LID) ----------
const metaCache = new Map()
async function getMeta(conn, jid) {
  const c = metaCache.get(jid)
  if (c && Date.now() - c.t < 60000) return c
  const md = await conn.groupMetadata(jid)
  const dec = v => numOf(conn.decodeJid ? conn.decodeJid(v) : v)
  const admins = new Set()
  const add = v => { if (v) admins.add(dec(v)) }
  add(md.owner); add(md.ownerPn)
  for (const p of md.participants || []) {
    if (!p.admin) continue
    add(p.id); add(p.jid); add(p.lid); add(p.phoneNumber)
  }
  const me = [conn.user?.id, conn.user?.lid].filter(Boolean).map(dec)
  const entry = { t: Date.now(), admins, parts: md.participants || [], botAdmin: me.some(n => admins.has(n)) }
  metaCache.set(jid, entry)
  return entry
}

const seen = new Map()
const warned = new Map()

// ---------- 5) المعالجة الأساسية ----------
async function processMsg(conn, msg) {
  try {
    const key = msg?.key
    const chat = key?.remoteJid
    if (!chat || !chat.endsWith('@g.us') || db[chat] !== true) return

    // تسجيل رسائل الأوامر (حتى من البوت نفسه) لكشف الردود الآلية السريعة
    const txt = String(textOf(unwrap(msg))).trim()
    if (key.id && /^[./!#$,;]\S/.test(txt)) {
      cmdMemo.set(key.id, { chat, who: numOf(key.participant || ''), t: Date.now() })
      setTimeout(() => cmdMemo.delete(key.id), 30000)
    }
    if (key.fromMe) return

    const ts = Number(msg.messageTimestamp || 0)
    if (ts && Date.now() / 1000 - ts > MAX_AGE) return

    const raw = key.participant || msg.participant
    if (!raw) return
    const sender = conn.decodeJid ? conn.decodeJid(raw) : raw

    // من يراسل من هاتفه الأساسي (جهاز رقم 0 أو بدون رقم جهاز) إنسان عادي: لا يُطرد أبداً
    if (/:\d+@/.test(String(raw))) global.__antibotDev = true // النظام يمرر رقم الجهاز
    if (REQUIRE_LINKED_DEVICE && global.__antibotDev) {
      const dev = /:(\d+)@/.exec(String(raw))
      if (!dev || dev[1] === '0') return
    }

    // كل الصيغ الممكنة لنفس الشخص (رقم عادي + LID)
    const nums = [...new Set(
      [raw, sender, key.participantAlt, key.participantPn, msg.participantPn]
        .filter(Boolean)
        .map(numOf)
    )]

    const qid = ctxOf(unwrap(msg))?.stanzaId
    const memo = qid && cmdMemo.get(qid)
    const quickReply = memo && memo.chat === chat && !nums.includes(memo.who) && Date.now() - memo.t <= 8000

    const type =
      detect(key.id) ||
      detectByContent(msg) ||
      (quickReply ? 'يرد آلياً على الأوامر' : null) ||
      (nums.some(n => BLACKLIST.includes(n)) ? 'قائمة سوداء' : null)
    if (!type) return

    // حماية: القائمة البيضاء، بوتاتك، البوت نفسه
    if (nums.some(n => WHITELIST.includes(n)) || isMine(nums)) return

    // منع التكرار لنفس الرقم
    const k = chat + nums[0]
    if (seen.has(k)) return
    seen.set(k, 1)
    setTimeout(() => seen.delete(k), 15000)

    // حماية المشرفين: إذا تعذر جلب المعلومات لا نطرد أحداً (أمان أولاً)
    let meta
    try {
      meta = await getMeta(conn, chat)
    } catch {
      return
    }
    if (nums.some(n => meta.admins.has(n))) return

    // نبحث عن العضو في قائمة المجموعة ونطرده بمعرّفه الأصلي (مهم جداً مع نظام LID)
    const dec = v => numOf(conn.decodeJid ? conn.decodeJid(v) : v)
    const target = meta.parts.find(p => [p.id, p.jid, p.lid, p.phoneNumber].some(v => v && nums.includes(dec(v))))?.id
    if (!target) return

    // الطرد أولاً قبل أي شيء آخر (مع محاولة ثانية بالمعرّف البديل)
    try {
      await conn.groupParticipantsUpdate(chat, [target], 'remove')
    } catch (e1) {
      if (sender !== target) await conn.groupParticipantsUpdate(chat, [sender], 'remove')
      else throw e1
    }

    if (NOTIFY) {
      conn.sendMessage(chat, {
        text: `🚨 تم طرد بوت\n📞 +${nums[0]}\n🔍 ${type}`,
        mentions: [target]
      }).catch(() => {})
    }
  } catch (e) {
    console.error('[antibot] فشل الطرد:', e)
    try {
      const chat = msg?.key?.remoteJid
      if (chat && Date.now() - (warned.get(chat) || 0) > 300000) {
        warned.set(chat, Date.now())
        const meta = metaCache.get(chat)
        const why = meta && meta.botAdmin === false
          ? 'يبدو أن البوت ليس مشرفاً في هذه المجموعة.'
          : `السبب: ${e?.message || e}`
        conn.sendMessage(chat, { text: `⚠️ فشل الطرد.\n${why}` }).catch(() => {})
      }
    } catch {}
  }
}

// آخر نسخة من الدالة تُستعمل دائماً (مفيد عند إعادة تحميل الإضافة)
global.__antibotProcess = processMsg

// ---------- 6) مستمع مستقل: يعمل حتى لو البوت في وضع self ----------
global.__antibotHooked = global.__antibotHooked || new WeakSet()
function hook(conn) {
  if (!conn?.ev || global.__antibotHooked.has(conn)) return
  global.__antibotHooked.add(conn)
  conn.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return
    for (const m of messages) global.__antibotProcess(conn, m)
  })
  // تحديث قائمة المشرفين فور أي ترقية أو تنزيل
  conn.ev.on('group-participants.update', u => { if (u?.id) metaCache.delete(u.id) })
}
hook(global.conn)
clearInterval(global.__antibotTimer)
global.__antibotTimer = setInterval(() => hook(global.conn), 5000)

// ---------- 7) أمر التشغيل والإيقاف ----------
let handler = async (m, { conn, args, usedPrefix, command, isOwner, isAdmin }) => {
  if (!m.isGroup) return global.dfail('group', m, conn)
  if (!isOwner && !isAdmin) return global.dfail('admin', m, conn)

  const on = db[m.chat] === true
  const a = (args[0] || '').toLowerCase()

  // فحص رسالة مشبوهة: رد عليها ثم اكتب الأمر + فحص، وأرسل لي النتيجة لأضبط الكشف
  if (a === 'فحص') {
    const q = m.quoted
    if (!q) return m.reply(`رد على رسالة البوت المشبوه ثم اكتب:\n${usedPrefix + command} فحص`)
    const id = String(q.id || q.key?.id || '')
    const who = numOf(q.sender || '')
    return m.reply(`🔬 *فحص الرسالة*\nالمعرّف: ${id}\nالطول: ${id.length}\nالنوع: ${q.mtype || '?'}\nالبصمة: ${detect(id) || 'لا شيء'}\nالمرسل: +${who}\nمحمي: ${isMine([who]) ? 'نعم' : 'لا'}`)
  }

  // إدارة الاستثناءات (للمالك فقط): بوتاتك الفرعية أو أي رقم لا يجب طرده
  if (['استثناء', 'حذف', 'قائمة'].includes(a)) {
    if (!isOwner) return global.dfail('owner', m, conn)
    if (a === 'قائمة') return m.reply(`📋 *المستثنون:*\n${wl().map(n => '• ' + n).join('\n') || 'لا أحد'}`)
    const target = (m.mentionedJid && m.mentionedJid[0]) || m.quoted?.sender || args[1] || ''
    const n = numOf(target).replace(/\D/g, '')
    if (!n) return m.reply(`اكتب الرقم أو منشن أو رد على رسالة:\n${usedPrefix + command} ${a} 2010xxxxxxx`)
    if (a === 'استثناء') { if (!wl().includes(n)) wl().push(n); save(); return m.reply(`✅ تم استثناء +${n} (لن يُطرد أبداً).`) }
    db.__wl = wl().filter(x => x !== n); save()
    return m.reply(`🗑️ تم حذف +${n} من المستثنين.`)
  }

  if (['اون', 'on', 'تشغيل'].includes(a)) {
    if (on) return m.reply('🛡️ مضاد البوتات مفعل بالفعل!')
    db[m.chat] = true; save()
    return m.reply('✅ تم تفعيل مضاد البوتات (طرد فوري، المشرفون وبوتاتك محميون).')
  }
  if (['اوف', 'off', 'ايقاف'].includes(a)) {
    if (!on) return m.reply('❌ مضاد البوتات معطل بالفعل!')
    delete db[m.chat]; save()
    return m.reply('❌ تم تعطيل مضاد البوتات.')
  }
  return m.reply(`🛡️ *مضاد البوتات*\nالحالة: ${on ? '🟢 مفعل' : '🔴 معطل'}\n\n${usedPrefix + command} اون\n${usedPrefix + command} اوف\n${usedPrefix + command} استثناء <رقم>\n${usedPrefix + command} حذف <رقم>\n${usedPrefix + command} قائمة\n${usedPrefix + command} فحص (بالرد على رسالة)`)
}

handler.command = /^(مضاد_البوتات|antibot|نوبوت|مضاد2)$/i
handler.tags = ['group']
handler.group = true

export default handler