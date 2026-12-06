// plugins/images-pack.js
// ✧ 2B - YoRHa Unit No.2 Type B - جلب صور من Pinterest 📦

import fetch from 'node-fetch'
import axios from 'axios'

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

async function searchPinterest(query, needed = 20) {
   const images = []
   const cookies = await getPinterestCookies()
   if (!cookies) return images

   let bookmarks = ['']
   let attempts = 0
   const maxAttempts = 10

   while (images.length < needed && bookmarks.length && attempts < maxAttempts) {
      attempts++
      try {
         const params = {
            source_url: `/search/pins/?q=${encodeURIComponent(query)}`,
            data: JSON.stringify({
               options: { isPrefetch: false, query, scope: 'pins', bookmarks, page_size: 50 },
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
            // نتخطى الـ GIF لأننا نريد صوراً فقط
            if (!url.endsWith('.gif')) {
               images.push({
                  url: url,
                  title: r.title || 'بدون عنوان',
                  description: r.description || '',
                  pinId: r.id || '',
                  link: r.link || ''
               })
            }
            if (images.length >= needed) break
         }

         const nextBookmark = data?.resource_response?.bookmark
         if (!nextBookmark || nextBookmark === '-end-') break
         bookmarks = [nextBookmark]
      } catch {
         break
      }
   }

   return images
}

async function downloadImage(url) {
   try {
      const response = await fetch(url, {
         headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
         },
         timeout: 15000
      })
      if (!response.ok) throw new Error(`فشل التحميل: ${response.status}`)
      const buffer = await response.buffer()
      return buffer
   } catch (error) {
      throw new Error(`خطأ في تحميل الصورة: ${error.message}`)
   }
}

let handler = async (m, { conn, text, usedPrefix, command }) => {

   if (!text) {
      return m.reply(`✧ 2B 𝑴𝑶𝑯𝑨𝑴𝑬𝑫 ✧
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

📌 *الاستخدام:*
• ${usedPrefix + command} <بحث> <عدد>
• ${usedPrefix + command} غروب 10

📝 *مثال:* ${usedPrefix + command} sunset 5

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`)
   }

   let query = text
   let count = 5 // عدد الصور الافتراضي
   const parts = text.split(' ')
   const lastPart = parts[parts.length - 1]
   if (!isNaN(lastPart) && parts.length > 1) {
      count = Math.min(10, Math.max(1, parseInt(lastPart))) // حد أقصى 10 صور
      query = parts.slice(0, -1).join(' ')
   }

   let statusMsg = await m.reply(`⛩️ *🔍 جاري البحث عن "${query}"...*`)

   try {
      const images = await searchPinterest(query, count)
      
      if (images.length === 0) {
         return m.reply(`⛩️ ❌ *لا توجد نتائج لـ "${query}"*`)
      }

      // إرسال معلومات البحث
      let infoText = `⛩️ *📸 نتائج البحث عن "${query}"*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

🔍 *تم العثور على:* ${images.length} صورة
📝 *الكلمة المبحثية:* ${query}

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`

      await m.reply(infoText)

      // تحميل وإرسال الصور
      let sentCount = 0
      for (let i = 0; i < images.length; i++) {
         try {
            const img = images[i]
            const imageBuffer = await downloadImage(img.url)
            
            // إرسال الصورة مع معلوماتها
            await conn.sendMessage(m.chat, {
               image: imageBuffer,
               caption: `⛩️ *📸 صورة ${i + 1}/${images.length}*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

📝 *العنوان:* ${img.title}
🔗 *الرابط:* ${img.link || 'غير متوفر'}
🆔 *المعرف:* ${img.pinId}

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`
            }, { quoted: m })
            
            sentCount++
            
            // تأخير بسيط بين الصور لتجنب الحظر
            if (i < images.length - 1) {
               await new Promise(resolve => setTimeout(resolve, 1000))
            }
            
         } catch (error) {
            console.error(`خطأ في تحميل الصورة ${i + 1}:`, error)
            // نستمر في تحميل الصور التالية
         }
      }

      // إرسال ملخص
      if (sentCount > 0) {
         await m.reply(`⛩️ ✅ *تم إرسال ${sentCount} صورة بنجاح!*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

🔍 *البحث:* ${query}
📸 *تم الإرسال:* ${sentCount}/${images.length}

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`)
      }

      // حذف رسالة الحالة
      try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}

   } catch (e) {
      console.error(e)
      try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}
      m.reply(`⛩️ ❌ *حدث خطأ!*
⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️

📝 *الخطأ:* ${e.message}

⛩️━━━━━━━━━━━━━━━━━━━━━━━⛩️
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐂𝐔𝐑𝐒𝐄𝐒 👑`)
   }
}

handler.command = ['صور2', 'images2', 'بحث_صور', 'pinterest']
handler.help = ['صور [بحث] [عدد]']
handler.tags = ['image']
handler.limit = 3 // عدد مرات الاستخدام المسموحة

export default handler