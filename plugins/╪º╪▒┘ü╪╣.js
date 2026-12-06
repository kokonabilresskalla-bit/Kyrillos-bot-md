/* ═══════════════════════════════════════════════════════════
   📤 رفع.js — يرفع الصورة ويعطيك رابطاً دائماً بأزرار نسخ
   📁 ضعه مباشرة في: plugins/رفع.js   (للمطور فقط)

   الأسماء (كلها تعمل): .ارفع   .بلود   .ابلود   .رفع   .لي_رابط   وعبارة «لي رابط» (بنقطة أو بدون)
   الاستخدام:
     • رُدّ على صورة (أو أرسل صورة مع التعليق) بأحد الأسماء، مثل:   .ارفع
     • أو أعطه رابط صورة موجود (مثل رابط Pinterest) ليحوّله إلى رابط دائم:   .بلود https://iili.io/onYTzZP.jpg
     • .ارفع سجل   → آخر 10 روابط رفعتها

   أين يرفع؟
     1) Catbox (files.catbox.moe): مجاني، بدون حساب ولا مفتاح، والموقع يصرّح أن الملفات لا تنتهي صلاحيتها
     2) ImgBB (احتياطي اختياري): لو وضعت مفتاحاً مجانياً من api.imgbb.com في  global.imgbbKey  أو متغير البيئة IMGBB_KEY
        (بدون expiration فالصورة لا تُحذف تلقائياً)

   لماذا ليس Postimages؟ واجهته الرسمية تحتاج مفتاح API ورموزاً خاصة بالتطبيق، ولا توجد طريقة موثوقة بدونها.

   تنبيه مهم: الأمر للمطور فقط (rowner) حتى لا يستخدم أحد بوتك لرفع محتوى مخالف على حسابك.
   ═══════════════════════════════════════════════════════════ */

import fs from 'fs'
import path from 'path'

const CATBOX = 'https://catbox.moe/user/api.php'
const IMGBB = 'https://api.imgbb.com/1/upload'
const UA = 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36'
const MAX_BYTES = 50 * 1024 * 1024          // أقصى حجم نرفعه (Catbox يقبل حتى 200MB لكن واتساب/الرام أهم)
const IMGBB_MAX = 32 * 1024 * 1024          // حد ImgBB
const HISTORY_FILE = path.join(process.cwd(), '.uploads-history.json')
const BAR = '━━━━━━━━━━━━━━'

const EXT = {
   'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
   'video/mp4': 'mp4', 'video/webm': 'webm', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg'
}
const extOf = mime => EXT[String(mime).toLowerCase().split(';')[0]] || String(mime).split('/')[1]?.split(';')[0] || 'bin'

/* ───────── السجل ───────── */
function readHistory() { try { return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8')) } catch { return [] } }
function addHistory(entry) {
   try {
      const list = readHistory()
      list.unshift(entry)
      fs.writeFileSync(HISTORY_FILE, JSON.stringify(list.slice(0, 50), null, 1))
   } catch {}
}

/* ───────── تنزيل وسائط الرسالة ───────── */
async function getMedia(m) {
   const q = m.quoted ? m.quoted : m
   const msg = q.msg || q
   const mime = String(msg.mimetype || q.mimetype || '')
   if (!mime) return null

   let buffer
   if (typeof q.download === 'function') {
      buffer = await q.download()
   } else {
      // بديل: تنزيل مباشر عبر Baileys
      const { downloadContentFromMessage } = await import('@whiskeysockets/baileys')
      let type = String(q.mtype || '').replace(/Message$/, '')
      if (!type) type = mime === 'image/webp' ? 'sticker' : mime.split('/')[0]
      const stream = await downloadContentFromMessage(msg, type)
      const chunks = []
      for await (const c of stream) chunks.push(c)
      buffer = Buffer.concat(chunks)
   }
   if (!buffer?.length) return null
   return { buffer, mime }
}

/* ───────── الرفع ───────── */
async function uploadCatbox({ buffer, mime, url }) {
   const form = new FormData()
   if (url) {
      form.append('reqtype', 'urlupload')
      form.append('url', url)
   } else {
      form.append('reqtype', 'fileupload')
      form.append('fileToUpload', new Blob([buffer], { type: mime || 'application/octet-stream' }), `upload_${Date.now()}.${extOf(mime)}`)
   }
   const res = await fetch(CATBOX, { method: 'POST', body: form, headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(120_000) })
   const text = (await res.text()).trim()
   if (!res.ok || !/^https:\/\/files\.catbox\.moe\/[\w.\-]+$/i.test(text)) throw new Error(`Catbox: ${text.slice(0, 120) || 'HTTP ' + res.status}`)
   return text
}

async function uploadImgbb({ buffer, mime, url }) {
   const key = globalThis.imgbbKey || process.env.IMGBB_KEY
   if (!key) throw new Error('ImgBB: لا يوجد مفتاح (global.imgbbKey / IMGBB_KEY)')
   if (buffer && !String(mime).startsWith('image/')) throw new Error('ImgBB يقبل الصور فقط')
   if (buffer && buffer.length > IMGBB_MAX) throw new Error('ImgBB: الحجم أكبر من 32MB')
   const form = new FormData()
   form.append('image', url || buffer.toString('base64'))
   const res = await fetch(`${IMGBB}?key=${encodeURIComponent(key)}`, { method: 'POST', body: form, signal: AbortSignal.timeout(120_000) })
   const json = await res.json().catch(() => null)
   const link = json?.data?.url
   if (!res.ok || !json?.success || !link) throw new Error(`ImgBB: ${json?.error?.message || 'HTTP ' + res.status}`)
   return link
}

// يجرّب Catbox ثم ImgBB (إن وُجد مفتاح)
async function uploadAny(src) {
   const errors = []
   try { return { url: await uploadCatbox(src), host: 'Catbox' } } catch (e) { errors.push(e.message) }
   if (globalThis.imgbbKey || process.env.IMGBB_KEY) {
      try { return { url: await uploadImgbb(src), host: 'ImgBB' } } catch (e) { errors.push(e.message) }
   }
   throw new Error(errors.join(' | '))
}

// نتأكد أن الرابط يعمل فعلاً
async function checkLink(url) {
   try {
      const r = await fetch(url, { method: 'HEAD', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15_000) })
      return r.ok
   } catch { return false }
}

/* ───────── الرد بأزرار نسخ (مع بديل نصي) ───────── */
async function replyWithButtons(conn, m, { url, host, verified, buffer, mime, sizeKB }) {
   const body =
      `✅ *تم الرفع*\n${BAR}\n🔗 ${url}\n${BAR}\n` +
      `🌐 الموقع: ${host} | 📏 ${sizeKB}KB\n` +
      (verified ? '✔️ الرابط يعمل\n' : '⚠️ تعذّر التحقق الآن من الرابط (جرّبه بعد لحظات)\n') +
      `♾️ بدون تاريخ انتهاء معلن (لا ضمان مطلق: احتفظ بنسخة من الصور المهمة)`

   try {
      const { generateWAMessageFromContent, proto, prepareWAMessageMedia } = await import('@whiskeysockets/baileys')
      const buttons = [
         { name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: '📋 نسخ الرابط', id: 'copy_url', copy_code: url }) },
         { name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: '🧩 نسخ كسطر كود', id: 'copy_code', copy_code: `'${url}',` }) },
         { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '🔗 فتح الرابط', url, merchant_url: url }) }
      ]

      let header = { hasMediaAttachment: false }
      if (String(mime).startsWith('image/') && buffer && buffer.length < 5 * 1024 * 1024) {
         try {
            const media = await prepareWAMessageMedia({ image: buffer }, { upload: conn.waUploadToServer })
            header = { hasMediaAttachment: true, imageMessage: media.imageMessage }
         } catch {}
      }

      const msg = generateWAMessageFromContent(m.chat, {
         viewOnceMessage: {
            message: {
               interactiveMessage: proto.Message.InteractiveMessage.fromObject({
                  body: { text: body },
                  footer: { text: '📤 رفع الصور' },
                  header,
                  nativeFlowMessage: { buttons }
               })
            }
         }
      }, { userJid: conn.user?.jid || conn.user?.id, quoted: m })
      await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
   } catch (e) {
      console.log('📤 فشل إرسال الأزرار، سيُرسل الرابط نصاً:', e.message)
      await m.reply(body)
   }
}

/* ═══════════════════════════════════════════
   🎯 الأمر
   الأسماء:  .ارفع   .بلود   .ابلود   .رفع   .لي_رابط   .upload
   وكذلك العبارة:  لي رابط   (بنقطة أو بدون، وبمسافة بين الكلمتين)
   ═══════════════════════════════════════════ */
async function run(m, conn, args, usedPrefix, label) {
   const first = String(args[0] || '').trim()

   // السجل
   if (first === 'سجل') {
      const list = readHistory().slice(0, 10)
      if (!list.length) return m.reply('📭 لا توجد روابط في السجل بعد.')
      return m.reply(`🗂️ *آخر ${list.length} رفع*\n${BAR}\n` + list.map((x, i) => `${i + 1}) ${x.url}\n   ${x.host} • ${new Date(x.time).toLocaleString('en-GB')}`).join('\n'))
   }

   const isUrl = /^https?:\/\/\S+$/i.test(first)
   let src, sizeKB = 0, buffer, mime = ''

   try {
      if (isUrl) {
         src = { url: first }
         mime = 'image/jpeg'
      } else {
         const media = await getMedia(m)
         if (!media) {
            return m.reply(
               `📤 *رفع الصور*\n${BAR}\n` +
               `▸ رُدّ على صورة بـ \`${usedPrefix}${label}\`\n` +
               `▸ أو أرسل صورة مع التعليق \`${usedPrefix}${label}\`\n` +
               `▸ أو \`${usedPrefix}${label} <رابط صورة>\` لتحويله إلى رابط دائم\n` +
               `▸ \`${usedPrefix}${label} سجل\` — آخر الروابط\n${BAR}\n` +
               `الأسماء المقبولة: ${usedPrefix}ارفع | ${usedPrefix}بلود | ${usedPrefix}رفع | ${usedPrefix}لي_رابط | «لي رابط»`)
         }
         if (media.buffer.length > MAX_BYTES) return m.reply(`❌ الملف كبير (${(media.buffer.length / 1048576).toFixed(1)}MB). الحد ${MAX_BYTES / 1048576}MB.`)
         buffer = media.buffer; mime = media.mime
         src = { buffer, mime }
         sizeKB = Math.round(buffer.length / 1024)
      }

      await m.reply('⏳ جاري الرفع...')
      const { url, host } = await uploadAny(src)
      const verified = await checkLink(url)
      addHistory({ url, host, time: Date.now() })
      await replyWithButtons(conn, m, { url, host, verified, buffer, mime, sizeKB: sizeKB || '؟' })
   } catch (e) {
      console.error('📤 رفع:', e)
      await m.reply(`❌ فشل الرفع\n${BAR}\n${String(e.message).slice(0, 300)}\n${BAR}\n💡 جرّب بعد قليل، أو ضع مفتاح ImgBB كاحتياطي (global.imgbbKey).`)
   }
}

let handler = async (m, { conn, args = [], usedPrefix = '.', command = 'ارفع' }) => {
   return run(m, conn, args, usedPrefix, String(command || 'ارفع').replace(/^[.#!/]/, ''))
}

// عبارة «لي رابط» (بمسافة): لا يمكن أن تكون أمراً عادياً لأن المعالج يفصل الأمر عند أول مسافة،
// لذلك نلتقطها هنا (للمطور فقط، بنقطة أو بدونها)
const PHRASE = /^\s*[.#!\/]?\s*لي\s+رابط(?:\s+([\s\S]*))?$/i
handler.before = async function (m, ctx = {}) {
   try {
      if (!(ctx.isROwner || ctx.isOwner)) return false
      const mm = PHRASE.exec(String(m.text || ''))
      if (!mm) return false
      const args = String(mm[1] || '').trim().split(/\s+/).filter(Boolean)
      await run(m, ctx.conn || this, args, '.', 'لي رابط')
      return 'STOP'
   } catch (e) {
      console.error('📤 رفع (before):', e)
      return false
   }
}

handler.command = /^(بلود|ابلود|رفع_صورة|لي_رابط|upload|tourl)$/i
handler.rowner = true
handler.help = ['ارفع (رد على صورة)', 'بلود', 'لي رابط', 'ارفع <رابط>', 'ارفع سجل']
handler.tags = ['tools']

export default handler
export const _internals = { uploadCatbox, uploadImgbb, uploadAny, getMedia, extOf, PHRASE }