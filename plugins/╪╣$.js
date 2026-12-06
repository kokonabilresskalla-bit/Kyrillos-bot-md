// plugins/ع$.js
// ⏤͟͞ू⃪𝛩𝑺𝐾𝐴-𝐵𝛩𝑇 → 🃏 KYRILLOS-MD
import fs from 'fs'
import path from 'path'

const BOT_NAME = 'KYRILLOS-MD'

// دالة فحص وجلب كل البلوجينز من المجلدات الفرعية والأساسية
const scanPlugins = (dir, base = '') => {
   let results = []
   if (!fs.existsSync(dir)) return results
   const items = fs.readdirSync(dir)
   for (const item of items) {
      const fullPath = path.join(dir, item)
      const stat = fs.statSync(fullPath)
      if (stat.isDirectory()) {
         const subBase = base ? `${base}/${item}` : item
         results = results.concat(scanPlugins(fullPath, subBase))
      } else if (item.endsWith('.js') || item.endsWith('.json') || item.endsWith('.txt')) {
         const name = base
            ? `${base}/${item.replace(/\.(js|json|txt)$/, '')}`
            : item.replace(/\.(js|json|txt)$/, '')
         results.push({ name, fullPath, rawName: item })
      }
   }
   return results
}

let handler = async (m, { conn, text, isROwner, isOwner }) => {
   // ✅ التحقق من الصلاحيات
   if (!isROwner && !isOwner) {
      return m.reply('🃏 *عُذْرًا! هَذَا الأَمْرُ مَخْصُوصٌ لِلْمَطْوَرِ فَقَطْ.*')
   }

   const pluginsDir = path.join(process.cwd(), 'plugins')
   const allPlugins = scanPlugins(pluginsDir)

   // 1. عند كتابة الأمر فارغاً -> عرض قائمة بسيطة
   if (!text) {
      if (!allPlugins.length) return m.reply('🃏 لا توجد ملفات أو إضافات حالياً في السيرفر!')

      let listText = `╭───────────────────╮\n`
      listText += `│ 🃏 *قَائِمَةُ بُلُوجِينَاتِ السِّيرْفَر* │\n`
      listText += `╰───────────────────╯\n\n`
      
      allPlugins.forEach((v, i) => {
         listText += `*${i + 1}.* ${v.name}\n`
      })
      
      listText += `\n📌 *لِعَرْضِ كُودِ أَيِّ مِلَفٍّ، اكْتُبْ:*\n.ع [اسم الملف]`
      return m.reply(listText)
   }

   // 2. عند البحث عن ملف (.ع اسم_الملف) -> عرض الكود كنص عادي
   const query = text.trim().toLowerCase().replace(/\.(js|json|txt)$/, '')
   
   // دالة بحث ذكية تدعم العربية والإنجليزية والمسافات والشرطات
   const found = allPlugins.find(v => {
      const fullName = v.name.toLowerCase()
      const rawName = v.rawName.toLowerCase().replace(/\.(js|json|txt)$/, '')
      
      return fullName === query || 
             rawName === query || 
             fullName.replace(/[-\s_]/g, '') === query.replace(/[-\s_]/g, '') ||
             fullName.includes(query)
   })

   if (!found) {
      return m.reply(`🃏 لَمْ يَتِمَّ العُثُورُ عَلَى المَلَفّ: *${text}*\n\n📂 اكْتُبِ الأَمْرَ \`.ع\` لِعَرْضِ القَائِمَةِ الكَامِلَةِ.`)
   }

   try {
      const code = fs.readFileSync(found.fullPath, 'utf-8')
      
      // إرسال الكود كنص عادي داخل صندوق كود لسهولة النسخ
      const responseText = `📄 *${found.name}*\n\n\`\`\`javascript\n${code}\n\`\`\``
      
      await m.reply(responseText)
      
   } catch (e) {
      console.error(e)
      return m.reply(`🃏 خَطَأٌ أَثْنَاءَ قِرَاءَةِ المَلَفّ:\n${e.message}`)
   }
}

handler.help = ['ع']
handler.command = /^ع$/i
handler.tags = ['owner']
handler.rowner = true

export default handler