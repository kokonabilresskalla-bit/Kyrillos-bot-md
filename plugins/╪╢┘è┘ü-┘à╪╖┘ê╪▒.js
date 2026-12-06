import fs from 'fs'
import path from 'path'

let handler = async (m, { conn, text, usedPrefix, command, args, isROwner }) => {
    // fromMe أو رقم اتصال البوت الفرعي ليسا دليلاً على صلاحية المطوّر.
    if (isROwner !== true) return m.reply('❌ هذا الأمر للمطورين الموجودين في settings.js فقط!')

    let action = ''
    if (['ضيف-مطور', 'addowner3', 'addowner'].includes(command)) action = 'add'
    else if (['ازالة-مطور', 'delowner3', 'delowner'].includes(command)) action = 'remove'

    let targetArg = text ? text.trim() : args.join(' ')
    const rawPhone = targetArg.match(/^\+?\d[\d\s-]{7,}/)?.[0]?.replace(/\D/g, '')
    let rawWho = m.mentionedJid?.[0] || m.quoted?.sender || rawPhone
    if (!rawWho) {
        return m.reply(`⚠️ اكتب الرقم بمفتاح الدولة أو أشر إلى العضو.\n\nمثال: ${usedPrefix + command} 201XXXXXXXXX`)
    }

    const resolvedWho = await conn.resolveJid?.(rawWho, { prefer: 'pn' }) || conn.normalizeJid?.(rawWho) || rawWho
    if (!/@(s\.whatsapp\.net|hosted)$/.test(resolvedWho)) {
        return m.reply(`⚠️ هذا الحساب وصل بمعرّف LID ولم أجد له رقم هاتف موثوقاً. اكتب الرقم يدوياً بمفتاح الدولة بدلاً من تحويل أرقام LID الداخلية.`)
    }
    let cleanNumber = String(resolvedWho).split('@')[0].split(':')[0].replace(/\D/g, '')
    if (!/^\d{8,15}$/.test(cleanNumber)) {
        return m.reply(`⚠️ رقم غير صالح. استخدم الرقم الدولي مثل: ${usedPrefix + command} 201XXXXXXXXX`)
    }
    let targetJid = `${cleanNumber}@s.whatsapp.net`

    const rootDir = process.cwd()
    const possibleNames = ['settings.js', 'settings.json', 'settings']
    let pathToSettings = null

    for (let name of possibleNames) {
        let fullPath = path.join(rootDir, name)
        if (fs.existsSync(fullPath)) {
            pathToSettings = fullPath
            break
        }
    }

    if (!pathToSettings) {
        return m.reply('❌ لم يتم العثور على ملف settings في المجلد الجذر للبوت!')
    }
    
    try {
        let fileContent = fs.readFileSync(pathToSettings, 'utf8')
        
        let targetPattern = /(?:global\.)?owner\s*=\s*\[([\s\S]*?)\]/
        let match = fileContent.match(targetPattern)
        
        if (!match) {
            return m.reply('❌ المطورون بيتحددوا من متغير البيئة `BOT_OWNERS` مش من settings.js.\nضيف الرقم في Railway → Variables (أو في .env) وأعد تشغيل البوت.')
        }

        let currentOwnersBlock = match[0]

        if (action === 'add') {
            if (currentOwnersBlock.includes(cleanNumber)) {
                return m.reply(`⚠️ هذا الرقم موجود بالفعل في قائمة المطورين!`)
            }

            let updatedOwnersBlock = currentOwnersBlock.replace(/\]$/, `  ,'${targetJid}'\n]`)
            let newFileContent = fileContent.replace(currentOwnersBlock, updatedOwnersBlock)
            fs.writeFileSync(pathToSettings, newFileContent, 'utf8')

            return m.reply(`✅ تم إضافة وتفعيل المطور بنجاح بالرقم الصحيح:\n\`${targetJid}\``)

        } else if (action === 'remove') {
            if (!currentOwnersBlock.includes(cleanNumber)) {
                return m.reply(`⚠️ هذا الرقم غير موجود في قائمة المطورين أساساً!`)
            }

            let firstOwnerClean = (currentOwnersBlock.match(/['"](\d{8,15})['"]/ ) || [])[1] || ''
            if (cleanNumber === firstOwnerClean) {
                // مسار ملف الفيديو في الجذر
                let videoPath = path.join(rootDir, 'menu.mp4')
                
                if (fs.existsSync(videoPath)) {
                    // إرسال الفيديو كفيديو دائري (video note) مع النص
                    await conn.sendMessage(m.chat, { 
                        video: fs.readFileSync(videoPath), 
                        caption: '❌ يا حُب، لا يمكنك حذف المطور الأساسي الأول للبوت! 😂💔',
                        mimetype: 'video/mp4',
                        ptv: true // تجعل الفيديو يظهر بشكل دائري (Video Note)
                    }, { quoted: m })
                } else {
                    // لو الملف غير موجود لأي سبب، سيرسل رسالة نصية عادية
                    await m.reply('❌ لا يمكنك حذف المطور الأساسي الأول للبوت!')
                }
                return
            }

            let lines = currentOwnersBlock.split('\n')
            let filteredLines = lines.filter(line => !line.includes(cleanNumber))
            let updatedOwnersBlock = filteredLines.join('\n')
            let newFileContent = fileContent.replace(currentOwnersBlock, updatedOwnersBlock)
            fs.writeFileSync(pathToSettings, newFileContent, 'utf8')

            return m.reply(`✅ تم إزالة وصلاحيات المطور بنجاح:\n\`${targetJid}\``)
        }

    } catch (e) {
        console.error(e)
        m.reply(`❌ حدث خطأ أثناء تنفيذ الأمر: ${e.message}`)
    }
}

handler.help = ['ضيف-مطور', 'ازالة-مطور']
handler.tags = ['owner']
handler.command = ['ضيف-مطور', 'ازالة-مطور', 'addowner3', 'delowner3']

handler.rowner = true

export default handler