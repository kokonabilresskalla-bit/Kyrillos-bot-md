// plugins/صوت_استيكر.js
// 🍁 KYRILLOS-MD — استيكر بصوت (Audio Sticker)
//
// الاستخدام (بالرد على الرسائل):
//   1) رد على استيكر/صورة/فيديو بـ  .asticker      ← يحفظ الصورة
//   2) رد على فويس/أغنية/ملف صوتي/فيديو بـ  .asticker  ← يحفظ الصوت ويرسل الاستيكر بصوته
//   (الترتيب غير مهم)
//
//   .asticker صوت      ← اجعل الفيديو المردود عليه مصدر *صوت* (يُستخرج صوته)
//   .asticker صورة     ← اجعل الفيديو المردود عليه مصدر *صورة* (استيكر متحرك)
//   .asticker الغاء    ← مسح المحفوظ
//   .asticker فحص      ← فحص التوافق دون إرسال
//
// الصيغ الصوتية المدعومة: أي شيء يفهمه ffmpeg (ogg/opus, mp3, m4a/aac, wav, flac, amr, wma, webm, mp4...)
// يُحوَّل إلى OGG/Opus ويُرفع من جديد، ويُقصّ إلى 10 ثوانٍ (حد استيكر الصوت في واتساب).
//
// البنية المُرسَلة: Message.audioStickerMessage (حقل 134) = FutureProof{ message: { stickerMessage{ ..., audioMessage(حقل 26) } } }

import { prepareWAMessageMedia, proto } from '@whiskeysockets/baileys'
import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

const MAX_AUDIO_SECONDS = 10
const MAX_ANIM_SECONDS = 6
const MAX_DOWNLOAD_MB = 25
const PENDING_TTL_MS = 5 * 60 * 1000
const AUDIO_AS_PTT = true               // جرّب false إن لم يظهر الصوت على جهازك

/* ═══════════ ترقيع الترميز (مرة واحدة فقط، ومع تجاوزه إن كان الحقل أصلياً في المكتبة) ═══════════ */

const PATCH_FLAG = Symbol.for('kyrillos.audioSticker.patched')
const wireTag = (field) => (field << 3) | 2          // رقم الحقل → وسم البروتوبف (نوع length-delimited)

function patchProto(M) {
  if (!M || !M.StickerMessage || !M.FutureProofMessage || !M.AudioMessage) return 'missing-types'
  if (M[PATCH_FLAG]) return 'already'

  const patches = [
    [M, 'audioStickerMessage', 134, M.FutureProofMessage],
    [M.StickerMessage, 'audioMessage', 26, M.AudioMessage]
  ]
  let applied = 0
  for (const [type, field, num, schema] of patches) {
    if (field in type.prototype) continue            // المكتبة تدعمه أصلاً → لا نكرّر الكتابة
    const orig = type.encode
    const tag = wireTag(num)
    type.encode = function (message, writer) {
      const w = orig.call(this, message, writer)
      const v = message && message[field]
      if (v != null && Object.prototype.hasOwnProperty.call(message, field)) {
        schema.encode(v, w.uint32(tag).fork()).ldelim()
      }
      return w
    }
    applied++
  }
  M[PATCH_FLAG] = true
  return applied ? 'patched' : 'native'
}
const PATCH_STATE = patchProto(proto.Message)

/* ═══════════ قراءة بروتوبف خام للتحقق من أن الصوت داخل الرسالة فعلاً ═══════════ */

function readVarint(buf, pos) {
  let result = 0, shift = 0
  while (pos < buf.length) {
    const b = buf[pos++]
    result += (b & 0x7f) * 2 ** shift
    if (!(b & 0x80)) return [result, pos]
    shift += 7
    if (shift > 63) break
  }
  return [null, pos]
}
// يرجع محتوى أول حقل (length-delimited) برقم محدد داخل buf، أو null
function field(buf, num) {
  let pos = 0
  while (pos < buf.length) {
    let key; [key, pos] = readVarint(buf, pos)
    if (key === null) return null
    const f = Math.floor(key / 8), wt = key & 7
    if (wt === 0) { let v; [v, pos] = readVarint(buf, pos); if (v === null) return null }
    else if (wt === 1) pos += 8
    else if (wt === 5) pos += 4
    else if (wt === 2) {
      let len; [len, pos] = readVarint(buf, pos)
      if (len === null || pos + len > buf.length) return null
      if (f === num) return buf.subarray(pos, pos + len)
      pos += len
    } else return null
  }
  return null
}
function checkEncoded(outer) {
  const bytes = Buffer.from(proto.Message.encode(outer).finish())
  const wrap = field(bytes, 134)
  const msg = wrap && field(wrap, 1)
  const stk = msg && field(msg, 26)
  const aud = stk && field(stk, 26)
  return { total: bytes.length, wrapper: !!wrap, sticker: !!stk, audio: !!aud, audioBytes: aud?.length || 0 }
}

/* ═══════════ ffmpeg ═══════════ */

function run(cmd, args, timeout = 120000) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'] })
    let err = ''
    const t = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('انتهت مهلة التحويل')) }, timeout)
    p.stderr.on('data', d => { err += d; if (err.length > 400000) err = err.slice(-200000) })
    p.on('error', e => { clearTimeout(t); reject(e) })
    p.on('close', code => { clearTimeout(t); resolve({ code, err }) })
  })
}

const tmpFile = (ext) => path.join(os.tmpdir(), `as_${Date.now().toString(36)}${randomBytes(3).toString('hex')}.${ext}`)
const rm = (...fs_) => fs_.forEach(f => { try { fs.rmSync(f, { force: true }) } catch {} })

async function durationOf(file) {
  const { err } = await run('ffmpeg', ['-hide_banner', '-i', file], 20000)
  const m = err.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
  return m ? Math.max(1, Math.round(+m[1] * 3600 + +m[2] * 60 + +m[3])) : null
}

// أي صيغة صوت/فيديو → OGG/Opus أحادي، بحد أقصى MAX_AUDIO_SECONDS
async function toOpus(buf) {
  const src = tmpFile('bin'), out = tmpFile('ogg')
  try {
    fs.writeFileSync(src, buf)
    const { code, err } = await run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-vn', '-map', '0:a:0?',
      '-t', String(MAX_AUDIO_SECONDS), '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '48k', '-map_metadata', '-1', out], 120000)
    if (code !== 0 || !fs.existsSync(out) || !fs.statSync(out).size) {
      throw new Error(/does not contain any stream|Output file is empty|Stream map/i.test(err) ? 'لا يوجد صوت داخل الملف' : 'فشل تحويل الصوت: ' + err.split('\n').filter(Boolean).pop())
    }
    const seconds = (await durationOf(out)) || MAX_AUDIO_SECONDS
    return { buffer: fs.readFileSync(out), seconds: Math.min(seconds, MAX_AUDIO_SECONDS) }
  } finally { rm(src, out) }
}

// صورة/فيديو/GIF → WebP استيكر 512×512 (متحرك للفيديو)
async function toWebp(buf, animated) {
  const src = tmpFile('bin'), out = tmpFile('webp')
  const tries = animated
    ? [{ fps: 15, q: 55, size: 512 }, { fps: 12, q: 40, size: 448 }, { fps: 10, q: 30, size: 384 }]
    : [{ fps: 0, q: 80, size: 512 }]
  try {
    fs.writeFileSync(src, buf)
    for (const t of tries) {
      const vf = `${t.fps ? `fps=${t.fps},` : ''}scale=${t.size}:${t.size}:force_original_aspect_ratio=decrease,pad=${t.size}:${t.size}:(ow-iw)/2:(oh-ih)/2:color=0x00000000,format=rgba`
      const args = ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-an', '-vf', vf]
      if (animated) args.push('-t', String(MAX_ANIM_SECONDS), '-loop', '0'); else args.push('-frames:v', '1')
      args.push('-c:v', 'libwebp', '-lossless', '0', '-q:v', String(t.q), '-compression_level', '6', out)
      const { code } = await run('ffmpeg', args, 120000)
      if (code === 0 && fs.existsSync(out) && fs.statSync(out).size) {
        const b = fs.readFileSync(out)
        if (!animated || b.length <= 900 * 1024 || t === tries[tries.length - 1]) return b
      }
    }
    throw new Error('فشل تحويل الصورة إلى استيكر')
  } finally { rm(src, out) }
}

const hasFfmpeg = async () => { try { return (await run('ffmpeg', ['-version'], 8000)).code === 0 } catch { return false } }

/* ═══════════ تصنيف الرسالة المردود عليها ═══════════ */

const AUDIO_EXT = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|amr|wma|weba|webm|mka|aiff?)$/i

function classify(q) {
  const msg = q.message || q.fakeObj?.message || {}
  const type = q.mtype || Object.keys(msg)[0] || ''
  const node = q.msg || msg[type] || {}
  if (type === 'stickerMessage' || msg.stickerMessage) return { kind: 'sticker', animated: !!(msg.stickerMessage || node)?.isAnimated }
  if (type === 'audioMessage' || msg.audioMessage) return { kind: 'audio', raw: msg.audioMessage || node }
  if (type === 'imageMessage' || msg.imageMessage) return { kind: 'image' }
  if (type === 'videoMessage' || msg.videoMessage || type === 'ptvMessage' || msg.ptvMessage) return { kind: 'video' }
  const doc = msg.documentMessage || (type === 'documentMessage' ? node : null)
  if (doc) {
    const mt = String(doc.mimetype || ''), fn = String(doc.fileName || '')
    if (mt.startsWith('audio/') || AUDIO_EXT.test(fn)) return { kind: 'audio', raw: null }
    if (mt.startsWith('image/')) return { kind: 'image' }
    if (mt.startsWith('video/')) return { kind: 'video' }
  }
  return { kind: null }
}

/* ═══════════ الحالة المؤقتة لكل مستخدم ═══════════ */

const pending = new Map()
const getState = (key) => {
  const s = pending.get(key)
  if (s && Date.now() - s.t > PENDING_TTL_MS) { pending.delete(key); return {} }
  return s || {}
}
const setState = (key, s) => pending.set(key, { ...s, t: Date.now() })

/* ═══════════ الإرسال ═══════════ */

async function buildAndSend(conn, m, st, dry = false) {
  const stickerMedia = await prepareWAMessageMedia(
    { sticker: st.sticker.buffer, isAnimated: !!st.sticker.animated },
    { upload: conn.waUploadToServer }
  )

  let audioMsg
  if (st.audio.opus) {
    const a = await prepareWAMessageMedia(
      { audio: st.audio.opus.buffer, mimetype: 'audio/ogg; codecs=opus', ptt: AUDIO_AS_PTT, seconds: st.audio.opus.seconds },
      { upload: conn.waUploadToServer }
    )
    audioMsg = a.audioMessage
  } else {
    // احتياط (بدون ffmpeg): نعيد استعمال صوت الرسالة الأصلية بعد حذف سياقها
    const copy = new proto.Message.AudioMessage()
    Object.assign(copy, st.audio.raw)
    copy.contextInfo = null
    audioMsg = copy
  }
  stickerMedia.stickerMessage.audioMessage = audioMsg

  // ملاحظة: نجعل stickerMessage خاصية موروثة (__proto__) لا خاصية مملوكة:
  //  - Baileys يراها فيحدد نوع الوسائط = sticker في الـ stanza (ضروري ليقبله الخادم)
  //  - الترميز لا يكتبها في الرسالة الخارجية (protobufjs يكتب الخصائص المملوكة فقط)
  const outer = {
    __proto__: stickerMedia,
    audioStickerMessage: { message: { stickerMessage: stickerMedia.stickerMessage } },
    messageContextInfo: { messageSecret: randomBytes(32) }
  }

  const check = checkEncoded(outer)
  if (dry) return check
  if (PATCH_STATE !== 'patched' && PATCH_STATE !== 'native' && PATCH_STATE !== 'already') {
    throw new Error('proto.Message لا يحتوي الأنواع المطلوبة — تحقق من إصدار Baileys')
  }
  if (!check.wrapper || !check.sticker || !check.audio) {
    throw new Error(`الصوت غير موجود داخل الرسالة بعد الترميز (غلاف:${check.wrapper} استيكر:${check.sticker} صوت:${check.audio}). نسخة Baileys الحالية لا تكتب حقول استيكر الصوت.`)
  }
  await conn.relayMessage(m.chat, outer, {})
  return check
}

/* ═══════════ المعالج ═══════════ */

let handler = async (m, { conn, text }) => {
  const arg = String(text || '').trim()
  const key = `${m.chat}:${m.sender}`

  try {
    if (/^(الغاء|إلغاء|reset|clear)$/i.test(arg)) {
      pending.delete(key)
      return m.reply('🗑️ تم مسح المحفوظ.')
    }

    if (/^(فحص|check|debug)$/i.test(arg)) {
      const ff = await hasFfmpeg()
      const st = getState(key)
      let line = '—'
      if (st.sticker && st.audio) { try { const c = await buildAndSend(conn, m, st, true); line = `غلاف ${c.wrapper ? '✅' : '❌'} | استيكر ${c.sticker ? '✅' : '❌'} | صوت ${c.audio ? '✅ ' + c.audioBytes + 'B' : '❌'}` } catch (e) { line = '❌ ' + e.message } }
      return m.reply(
        `🔬 *فحص استيكر الصوت*\n` +
        `◈ ترقيع الترميز: ${PATCH_STATE}\n` +
        `◈ ffmpeg: ${ff ? '✅' : '❌ (سيُستعمل الصوت الأصلي دون تحويل)'}\n` +
        `◈ المحفوظ: استيكر ${st.sticker ? '✅' : '❌'} | صوت ${st.audio ? '✅' : '❌'}\n` +
        `◈ فحص الترميز: ${line}`)
    }

    if (!m.quoted) {
      return m.reply(
        '🎵 *استيكر بصوت*\n\n' +
        '1️⃣ رد على *استيكر / صورة / فيديو* بـ `.asticker`\n' +
        '2️⃣ رد على *فويس / أغنية / ملف صوتي / فيديو* بـ `.asticker`\n\n' +
        '◈ `.asticker صوت` ← خذ صوت الفيديو\n◈ `.asticker صورة` ← خذ الفيديو كاستيكر متحرك\n◈ `.asticker فحص` ← فحص التوافق\n◈ `.asticker الغاء` ← مسح المحفوظ')
    }

    if (typeof m.quoted.download !== 'function') return m.reply('❌ لا يمكن تحميل الرسالة المردود عليها.')
    const info = classify(m.quoted)
    if (!info.kind) return m.reply('❌ رد على استيكر أو صورة أو فيديو أو صوت.')

    const state = getState(key)
    let role = info.kind === 'sticker' || info.kind === 'image' ? 'sticker' : info.kind === 'audio' ? 'audio' : null
    if (info.kind === 'video') {
      if (/^(صوت|audio)$/i.test(arg)) role = 'audio'
      else if (/^(صورة|صوره|image|sticker)$/i.test(arg)) role = 'sticker'
      else role = state.sticker && !state.audio ? 'audio' : state.audio && !state.sticker ? 'sticker' : 'sticker'
    }

    const ff = await hasFfmpeg()
    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})

    const buf = await m.quoted.download()
    if (!buf?.length) return m.reply('❌ فشل تحميل الملف.')
    if (buf.length > MAX_DOWNLOAD_MB * 1048576) return m.reply(`❌ الملف أكبر من ${MAX_DOWNLOAD_MB}MB.`)

    if (role === 'sticker') {
      if (info.kind === 'sticker') state.sticker = { buffer: buf, animated: !!info.animated }
      else {
        if (!ff) return m.reply('❌ تحويل الصور/الفيديو إلى استيكر يحتاج ffmpeg على السيرفر.')
        state.sticker = { buffer: await toWebp(buf, info.kind === 'video'), animated: info.kind === 'video' }
      }
    } else {
      if (ff) state.audio = { opus: await toOpus(buf) }
      else if (info.raw) state.audio = { raw: info.raw }
      else return m.reply('❌ هذا الصوت يحتاج ffmpeg على السيرفر.')
    }

    if (!state.sticker || !state.audio) {
      setState(key, state)
      return m.reply(role === 'sticker'
        ? '✅ تم حفظ الاستيكر. الآن رد على *صوت أو فيديو* بـ `.asticker`'
        : `✅ تم حفظ الصوت${state.audio.opus ? ` (${state.audio.opus.seconds}ث)` : ''}. الآن رد على *استيكر أو صورة* بـ \`.asticker\``)
    }

    pending.delete(key)
    await buildAndSend(conn, m, state)
    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
  } catch (err) {
    console.error('[AUDIOSTICKER]', err)
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
    await m.reply(`❌ ${err.message || err}`)
  }
}

handler.help = ['asticker']
handler.tags = ['sticker']
handler.command = /^(صوت_استيكر|asticker|صوت_ستيك)$/i

export default handler
