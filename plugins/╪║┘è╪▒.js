import fs from 'fs'
import path from 'path'

let handler = async (m, { conn, text, isOwner }) => {
    if (!isOwner) return m.reply('❌ هذا الأمر للمطور فقط')

    if (!text || !text.includes('|')) return m.reply('❀ *مثال:* \n`.غير https://iili.io/onYxqaR.jpg|welcome`')

    let [newLink, pluginName] = text.split('|')
    pluginName = pluginName.trim() + '.js'
    newLink = newLink.trim()

    let pluginPath = path.join('./plugins', pluginName)

    if (!fs.existsSync(pluginPath)) return m.reply(`❌ البلوقن *${pluginName}* غير موجود`)

    await m.reply(`⏳ كنقلب على رابط صورة ف ${pluginName}...`)

    try {
        let code = fs.readFileSync(pluginPath, 'utf8')

        // كنقلبو على اول رابط https...jpg / png / jpeg
        let regex = /(https?:\/\/[^\s'"]+\.(?:jpg|jpeg|png|webp))/i
        let match = code.match(regex)

        if (!match) return m.reply(`❌ ما لقيتش رابط صورة ف البلوقن *${pluginName}*`)

        let oldLink = match[0]

        // كنبدلو الرابط القديم بالجديد
        let newCode = code.replace(oldLink, newLink)

        fs.writeFileSync(pluginPath, newCode, 'utf8')

        m.reply(`✅ *تم التغيير بنجاح*\n\n📁 البلوقن: ${pluginName}\n🖼️ القديم: ${oldLink}\n🖼️ الجديد: ${newLink}\n\n⚠️ دير .restart باش يتطبق التغيير`)

    } catch (e) {
        m.reply(`❌ خطأ: ${e.message}`)
    }
}

handler.help = ['غير <رابط>|<اسم-البلوقن>']
handler.tags = ['owner']
handler.command = /^(غير)$/i
handler.owner = true

export default handler