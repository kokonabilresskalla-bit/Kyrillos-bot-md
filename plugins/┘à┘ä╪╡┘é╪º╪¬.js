// plugins/stickers-pack.js
// KYRILLOS-MD - حزمة ملصقات Pinterest 📦 (حزمة واحدة فقط)
// ✅ Sharp + Webpmux + ffmpeg | حزمة متحركة بالكامل أو ثابتة بالكامل (بدون خلط)

import fetch from 'node-fetch'
import { writeFileSync, unlinkSync, readFileSync, existsSync } from 'fs'
import { execSync } from 'child_process'
import crypto from 'crypto'
import https from 'https'
import axios from 'axios'
import sharp from 'sharp'
import webp from 'node-webpmux'
import JSZip from 'jszip'

const MAX_PACK = 30                 // حد واتساب للحزمة
const MAX_ANIMATED_SIZE = 480 * 1024 // الحد 500KB ونترك هامش للـ metadata
const MAX_STATIC_SIZE = 90 * 1024

const PINTEREST_BASE = 'https://www.pinterest.com'
const PINTEREST_SEARCH_PATH = '/resource/BaseSearchResource/get/'
const PINTEREST_HEADERS = {
   accept: 'application/json, text/javascript, */*, q=0.01',
   referer: 'https://www.pinterest.com/',
   'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
   'x-app-version': 'a9522f',
   'x-pinterest-appstate': 'active',
   'x-pinterest-pws-handler': 'www/[username]/[slug].js',
   'x-requested-with': 'XMLHttpRequest'
}

async function getPinterestCookies() {
   try {
      const res = await axios.get(PINTEREST_BASE, { timeout: 15000 })
      const setCookies = res.headers['set-cookie']
      if (!setCookies) return null
      return setCookies.map(c => c.split(';')[0].trim()).join('; ')
   } catch {
      return null
   }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🔍 البحث (يضيف كلمة gif تلقائياً)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function searchPinterest(query, needed = 16) {
   const found = { static: [], animated: [] }
   const cookies = await getPinterestCookies()
   if (!cookies) return found

   const searchQuery = query + ' gif'
   const target = needed * 2 // نجمع أكثر من المطلوب لتعويض الفاشل

   let bookmarks = ['']
   let attempts = 0
   const maxAttempts = 12

   while (found.animated.length < target && bookmarks.length && attempts < maxAttempts) {
      attempts++
      try {
         const params = {
            source_url: `/search/pins/?q=${encodeURIComponent(searchQuery)}`,
            data: JSON.stringify({
               options: { isPrefetch: false, query: searchQuery, scope: 'pins', bookmarks, page_size: 100 },
               context: {}
            }),
            _: Date.now()
         }

         const { data } = await axios.get(`${PINTEREST_BASE}${PINTEREST_SEARCH_PATH}`, {
            headers: { ...PINTEREST_HEADERS, cookie: cookies },
            params,
            timeout: 15000
         })

         const results = data?.resource_response?.data?.results?.filter(v => v?.images?.orig?.url) || []
         if (!results.length) break

         for (const r of results) {
            const url = r.images.orig.url
            if (url.endsWith('.gif') || url.includes('.gif?')) found.animated.push(url)
            else found.static.push(url)
         }

         const nextBookmark = data?.resource_response?.bookmark
         if (!nextBookmark || nextBookmark === '-end-') break
         bookmarks = [nextBookmark]
      } catch {
         break
      }
   }

   const animated = [...new Set(found.animated)].slice(0, target)
   const staticImgs = [...new Set(found.static)].slice(0, target)

   console.log(`✅ تم العثور على ${animated.length} GIF و ${staticImgs.length} صورة`)
   return { animated, static: staticImgs }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ⚡ إضافة Metadata
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function addStickerMetadata(webpBuffer, packName = 'KYRILLOS-MD', authorName = 'KYRILLOS-MD') {
   try {
      const img = new webp.Image()
      await img.load(webpBuffer)

      const json = {
         'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
         'sticker-pack-name': packName,
         'sticker-pack-publisher': authorName,
         'emojis': ['──🍁──', '⚡']
      }

      const exifAttr = Buffer.from([
         0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00,
         0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
         0x00, 0x00, 0x16, 0x00, 0x00, 0x00
      ])

      const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8')
      const exif = Buffer.concat([exifAttr, jsonBuffer])
      exif.writeUIntLE(jsonBuffer.length, 14, 4)
      img.exif = exif

      return await img.save(null)
   } catch {
      return webpBuffer
   }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🎨 تحويل الصور الثابتة إلى WebP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function makeWebp(buffer, index, packName, authorName) {
   let out
   // نقلل الجودة تدريجياً حتى يصغر الحجم
   for (const quality of [90, 75, 60, 45]) {
      out = await sharp(buffer, { animated: false })
         .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
         .webp({ quality })
         .toBuffer()
      if (out.length <= MAX_STATIC_SIZE) break
   }

   out = await addStickerMetadata(out, packName, authorName)
   if (out.length < 200) throw new Error('ملف فارغ')
   return { buffer: out, isAnimated: false }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🔥 تحويل GIF إلى WebP متحرك (أقل من 500KB)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function makeAnimatedWebp(buffer, index, packName, authorName) {
   const ts = Date.now()
   const inputPath = `./tmp_pk_a_${ts}_${index}.gif`
   const outputPath = `./tmp_pk_a_${ts}_${index}.webp`
   const tries = [
      { fps: 15, q: 60 },
      { fps: 12, q: 45 },
      { fps: 10, q: 35 },
      { fps: 8, q: 25 },
      { fps: 8, q: 15 }
   ]

   try {
      writeFileSync(inputPath, buffer)
      let result = null

      for (const t of tries) {
         execSync(
            `ffmpeg -y -i "${inputPath}" -t 8 ` +
            `-vf "fps=${t.fps},scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=black@0" ` +
            `-vcodec libwebp -lossless 0 -compression_level 6 -q:v ${t.q} -loop 0 -preset default -an "${outputPath}"`,
            { stdio: 'pipe' }
         )
         result = readFileSync(outputPath)
         if (result.length <= MAX_ANIMATED_SIZE) break
      }

      if (!result || result.length > MAX_ANIMATED_SIZE) throw new Error('الحجم أكبر من 500KB')

      result = await addStickerMetadata(result, packName, authorName)
      if (result.length < 200) throw new Error('ملف فارغ')
      if (result.length > 500 * 1024) throw new Error('الحجم أكبر من 500KB بعد الـ metadata')

      return { buffer: result, isAnimated: true }
   } finally {
      try { if (existsSync(inputPath)) unlinkSync(inputPath) } catch {}
      try { if (existsSync(outputPath)) unlinkSync(outputPath) } catch {}
   }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📦 إنتاج الحزمة (Sticker Pack) والرفع
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function makeTrayWebp(buffer) {
   return sharp(buffer, { animated: false }).resize(252, 252, { fit: 'cover' }).webp().toBuffer()
}

async function makeThumbnailJpeg(buffer) {
   return sharp(buffer, { animated: false }).resize(252, 252, { fit: 'cover' }).jpeg().toBuffer()
}

async function makeBlankTrayWebp() {
   return sharp({ create: { width: 252, height: 252, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).webp().toBuffer()
}

function sha256(buffer) {
   return crypto.createHash('sha256').update(buffer).digest()
}

function toB64Url(buffer) {
   return Buffer.from(buffer).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

async function uploadToServer(conn, buffer, { hkdf, mediaPath, mediaKey = crypto.randomBytes(32) }) {
   const expanded = Buffer.from(crypto.hkdfSync('sha256', mediaKey, Buffer.alloc(32), Buffer.from(hkdf), 112))
   const iv = expanded.subarray(0, 16)
   const cipherKey = expanded.subarray(16, 48)
   const macKey = expanded.subarray(48, 80)
   const cipher = crypto.createCipheriv('aes-256-cbc', cipherKey, iv)
   const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()])
   const mac = crypto.createHmac('sha256', macKey).update(iv).update(encrypted).digest().subarray(0, 10)
   const encBuffer = Buffer.concat([encrypted, mac])
   const fileSha256 = sha256(buffer)
   const fileEncSha256 = sha256(encBuffer)

   const iq = await conn.query({
      tag: 'iq',
      attrs: { id: conn.generateMessageTag?.() ?? Date.now().toString(), to: 's.whatsapp.net', type: 'set', xmlns: 'w:m' },
      content: [{ tag: 'media_conn', attrs: {} }]
   })

   const mediaConn = iq.content?.find(v => v.tag === 'media_conn')
   if (!mediaConn) throw new Error('media_conn غير موجود')
   const auth = mediaConn.attrs?.auth
   if (!auth) throw new Error('auth غير موجود')

   const hosts = (mediaConn.content || []).filter(v => v.tag === 'host').map(v => v.attrs?.hostname).filter(Boolean)
   if (!hosts.length) throw new Error('لا يوجد host للرفع')

   const token = encodeURIComponent(fileEncSha256.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, ''))

   let lastError = null // ✅ كان غير معرّف

   for (const host of hosts) {
      try {
         const json = await new Promise((resolve, reject) => {
            const url = new URL(`https://${host}${mediaPath}/${token}?auth=${encodeURIComponent(auth)}&token=${token}`)
            const req = https.request({
               hostname: url.hostname, port: 443, path: url.pathname + url.search, method: 'POST',
               headers: {
                  Origin: 'https://web.whatsapp.com',
                  Referer: 'https://web.whatsapp.com/',
                  'Content-Type': 'application/octet-stream',
                  'Content-Length': encBuffer.length
               }
            }, (res) => {
               let body = ''
               res.on('data', c => body += c)
               res.on('end', () => {
                  if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(`فشل الرفع ${res.statusCode}`))
                  try { resolve(JSON.parse(body)) } catch { reject(new Error('رد غير JSON')) }
               })
            })
            req.on('error', reject)
            req.write(encBuffer)
            req.end()
         })
         const directPath = json.direct_path ?? json.directPath ?? json.url ?? json.path
         if (!directPath) throw new Error('directPath غير موجود')
         return { ...json, mediaKey, fileLength: buffer.length, fileSha256, fileEncSha256, directPath }
      } catch (e) {
         lastError = e
      }
   }
   throw lastError ?? new Error('جميع محاولات الرفع فشلت')
}

async function sendStickerPack(conn, m, pack, query) {
   const zip = new JSZip()
   const stickersMetadata = []

   for (const item of pack) {
      const fileName = `${toB64Url(sha256(item.buffer))}.webp`
      zip.file(fileName, item.buffer)
      stickersMetadata.push({
         fileName,
         isAnimated: item.isAnimated,
         emojis: ['──🍁──', '⚡'],
         accessibilityLabel: '',
         isLottie: false,
         mimetype: 'image/webp'
      })
   }

   const trayIconFileName = 'tray_icon.webp'
   const traySource = pack.find(v => !v.isAnimated)?.buffer || pack[0]?.buffer
   const trayBuffer = traySource ? await makeTrayWebp(traySource) : await makeBlankTrayWebp()
   zip.file(trayIconFileName, trayBuffer)

   const archive = await zip.generateAsync({ type: 'nodebuffer', compression: 'STORE' })

   const packUpload = await uploadToServer(conn, archive, {
      hkdf: 'WhatsApp Sticker Pack Keys',
      mediaPath: '/mms/sticker-pack'
   })
   const thumbnailBuffer = await makeThumbnailJpeg(trayBuffer)
   const thumbUpload = await uploadToServer(conn, thumbnailBuffer, {
      hkdf: 'WhatsApp Sticker Pack Thumbnail Keys',
      mediaPath: '/mms/thumbnail-sticker-pack',
      mediaKey: packUpload.mediaKey
   })

   await conn.relayMessage(m.chat, {
      messageContextInfo: { messageSecret: crypto.randomBytes(32) },
      stickerPackMessage: {
         stickerPackId: 'Pack_' + crypto.randomBytes(8).toString('hex'),
         name: 'KYRILLOS-MD',
         publisher: 'KYRILLOS-MD',
         packDescription: `──🍁── كوكو 🍁 كيرلس YO | ${query}`,
         stickers: stickersMetadata,
         fileLength: packUpload.fileLength,
         fileSha256: packUpload.fileSha256,
         fileEncSha256: packUpload.fileEncSha256,
         mediaKey: packUpload.mediaKey,
         directPath: packUpload.directPath,
         mediaKeyTimestamp: Math.floor(Date.now() / 1000),
         stickerPackSize: packUpload.fileLength,
         stickerPackOrigin: 2,
         trayIconFileName,
         thumbnailDirectPath: thumbUpload.directPath,
         thumbnailSha256: thumbUpload.fileSha256,
         thumbnailEncSha256: thumbUpload.fileEncSha256,
         thumbnailHeight: 252,
         thumbnailWidth: 252,
         imageDataHash: thumbUpload.fileSha256.toString('base64')
      }
   }, { quoted: m })
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📦 الأمر الرئيسي
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

let handler = async (m, { conn, text, usedPrefix, command }) => {

   if (!text) {
      return m.reply(`KYRILLOS-MD\n\n` +
         `📌 *الاستخدام:*\n` +
         `${usedPrefix + command} <كلمات البحث> <عدد>\n\n` +
         `📌 *مثال:*\n` +
         `${usedPrefix + command} anime\n` +
         `${usedPrefix + command} كوكو 30\n` +
         `🔥 *يضاف "gif" تلقائياً*`)
   }

   let query = text.trim()
   let count = 16

   const parts = query.split(/\s+/)
   const lastPart = parts[parts.length - 1]
   if (parts.length > 1 && /^\d+$/.test(lastPart)) {
      count = Math.min(MAX_PACK, Math.max(1, parseInt(lastPart)))
      query = parts.slice(0, -1).join(' ')
   }

   const PACK_NAME = 'KYRILLOS-MD'
   const AUTHOR_NAME = 'KYRILLOS-MD'

   let statusMsg = await m.reply(`🔄 *جاري البحث عن ملصقات لـ:* "${query}"\n` +
      `📊 *العدد المطلوب:* ${count}\n` +
      `🔥 *سيتم البحث عن GIFs متحركة تلقائياً*`)

   try {
      const images = await searchPinterest(query, count)

      const gifs = images.animated || []
      const staticImgs = images.static || []

      if (gifs.length + staticImgs.length === 0) {
         return m.reply(`KYRILLOS-MD\n\n` +
            `❌ *لا توجد نتائج لـ:* "${query}"\n` +
            `💡 *جرب كلمات بحث مختلفة*`)
      }

      await m.reply(`✅ *تم العثور على:*\n` +
         `🎞️ *GIFs متحركة:* ${gifs.length}\n` +
         `🖼️ *صور عادية:* ${staticImgs.length}\n` +
         `📦 *سيتم تحويلها إلى ملصقات*`)

      const pack = []
      const UA = 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36'

      // 1) نحاول GIFs أولاً
      for (let i = 0; i < gifs.length && pack.length < count; i++) {
         try {
            const res = await fetch(gifs[i], { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) })
            if (!res.ok) continue
            const buffer = Buffer.from(await res.arrayBuffer())
            const item = await makeAnimatedWebp(buffer, i, PACK_NAME, AUTHOR_NAME)
            pack.push(item)
            console.log(`✅ GIF ${i + 1} تم تحويله (${Math.round(item.buffer.length / 1024)}KB)`)
         } catch (e) {
            console.log(`⚠️ فشل GIF ${i + 1}:`, e.message)
         }
      }

      // 2) لا نخلط: الصور الثابتة فقط إذا لم ينجح ولا GIF
      const useStatic = pack.length === 0
      if (useStatic) {
         for (let i = 0; i < staticImgs.length && pack.length < count; i++) {
            try {
               const res = await fetch(staticImgs[i], { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) })
               if (!res.ok) continue
               const buffer = Buffer.from(await res.arrayBuffer())
               const item = await makeWebp(buffer, i + 100, PACK_NAME, AUTHOR_NAME)
               pack.push(item)
               console.log(`✅ صورة ${i + 1} تم تحويلها`)
            } catch (e) {
               console.log(`⚠️ فشل صورة ${i + 1}:`, e.message)
            }
         }
      }

      if (pack.length === 0) {
         return m.reply(`KYRILLOS-MD\n\n` +
            `❌ *تعذر معالجة أي ملصق*\n` +
            `💡 *حاول مرة أخرى بكلمات بحث مختلفة*`)
      }

      try { if (statusMsg?.key) await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}

      await sendStickerPack(conn, m, pack, query)

      await m.reply(`✅ *تم إرسال حزمة ملصقات:*\n` +
         `📦 *العدد:* ${pack.length}\n` +
         `🎞️ *النوع:* ${useStatic ? 'ثابتة' : 'متحركة'}\n` +
         `🔍 *البحث:* "${query}"`)

   } catch (e) {
      console.error(e)
      try { if (statusMsg?.key) await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}
      m.reply(`KYRILLOS-MD\n\n` +
         `❌ *خطأ:* ${e.message}\n` +
         `💡 *تأكد من اتصال الإنترنت وحاول مرة أخرى*`)
   }
}

handler.command = ['ملصقات', 'باكج', 'stickerpack', 'pack', 'gifpack']
handler.help = ['ملصقات [بحث] [عدد]']
handler.tags = ['sticker']

export default handler