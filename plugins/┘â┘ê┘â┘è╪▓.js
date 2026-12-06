/* ═══════════════════════════════════════════════════════════
   🍁 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — تحديث كوكيز يوتيوب بأمر واحد
   📁 /home/container/plugins/owner/تحديث_كوكيز.js
   ✅ إصلاح تلقائي للمسافات → Tabs
   ═══════════════════════════════════════════════════════════ */

import fs from 'fs'
import path from 'path'

/* ═══════════════════════════════════════════
   🍁 الهوية
   ═══════════════════════════════════════════ */
const BOT_NAME = 'KYRILLOS-MD'
const COOKIES_PATH = path.join(process.cwd(), 'cookies.txt')
const BACKUP_PATH = path.join(process.cwd(), 'cookies.txt.bak')

/* ═══════════════════════════════════════════
   🔧 إصلاح تلقائي للكوكيز (مسافات → Tabs)
   ═══════════════════════════════════════════ */
function fixCookiesFormat(content) {
    if (!content || typeof content !== 'string') return content

    const lines = content.split('\n')
    const fixedLines = []

    for (const line of lines) {
        const trimmed = line.trimEnd()

        /* احتفظ بالتعليقات والأسطر الفارغة */
        if (!trimmed || trimmed.startsWith('#')) {
            fixedLines.push(trimmed)
            continue
        }

        /* استبدل المسافات المتعددة بـ TAB واحد */
        /* الصيغة: domain\tflag\tpath\tsecure\texpiry\tname\tvalue */
        
        /* الطريقة 1: إذا كان هناك Tab حقيقي، اتركه */
        if (trimmed.includes('\t')) {
            fixedLines.push(trimmed)
            continue
        }

        /* الطريقة 2: حوّل المسافات إلى Tabs */
        /* نقسم على مسافات متعددة (2+) */
        const parts = trimmed.split(/\s{2,}|\s+/)
        
        /* نحن نبحث عن 7 أجزاء */
        if (parts.length >= 7) {
            /* آخر جزئين (name, value) قد يحتويان على مسافات - نأخذ أول 5 ثم آخر 2 */
            const first5 = parts.slice(0, 5)
            const rest = parts.slice(5)
            
            /* name هو الجزء قبل الأخير، value هو الأخير */
            const name = rest[0]
            const value = rest.slice(1).join(' ')
            
            fixedLines.push([...first5, name, value].join('\t'))
        } else {
            /* ليس 7 أجزاء - نحاول تقسيم مختلف */
            /* الأعمدة الخمسة الأولى ثابتة عادة: domain flag path secure expiry */
            const match = trimmed.match(/^(\S+)\s+(TRUE|FALSE)\s+(\S+)\s+(TRUE|FALSE)\s+(\d+)\s+(.+)$/)
            
            if (match) {
                const [, domain, flag, path_, secure, expiry, rest] = match
                /* rest = name value */
                const restParts = rest.split(/\s+/)
                const name = restParts[0]
                const value = restParts.slice(1).join(' ')
                fixedLines.push([domain, flag, path_, secure, expiry, name, value].join('\t'))
            } else {
                fixedLines.push(trimmed)
            }
        }
    }

    return fixedLines.join('\n')
}

/* ═══════════════════════════════════════════
   🔍 التحقق من صيغة الكوكيز
   ═══════════════════════════════════════════ */
function validateCookies(content) {
    if (!content || typeof content !== 'string') return { ok: false, reason: 'محتوى فارغ' }

    const trimmed = content.trim()

    /* رفض JSON */
    if (trimmed.startsWith('[') && trimmed.includes('"domain"')) {
        return { ok: false, reason: 'صيغة JSON — يجب التحويل إلى Netscape' }
    }

    /* يجب أن يحتوي كوكيز يوتيوب */
    const hasYouTube = trimmed.includes('.youtube.com') || trimmed.includes('youtube.com')
    if (!hasYouTube) return { ok: false, reason: 'لا يحتوي كوكيز يوتيوب' }

    /* عدد الكوكيز */
    const lines = trimmed.split('\n').filter(l => l.trim() && !l.startsWith('#'))
    if (lines.length < 3) return { ok: false, reason: 'أقل من 3 كوكيز' }

    /* التحقق من وجود Tabs */
    const tabLines = lines.filter(l => l.includes('\t'))
    if (tabLines.length < 3) {
        return { ok: false, reason: `يحتاج تحويل Tabs (${tabLines.length}/${lines.length})` }
    }

    return { ok: true, count: tabLines.length }
}

/* ═══════════════════════════════════════════
   💾 حفظ الكوكيز
   ═══════════════════════════════════════════ */
function saveCookies(content) {
    try {
        if (fs.existsSync(COOKIES_PATH)) {
            try { fs.copyFileSync(COOKIES_PATH, BACKUP_PATH) } catch {}
        }
        fs.writeFileSync(COOKIES_PATH, content, 'utf8')
        try { fs.chmodSync(COOKIES_PATH, 0o600) } catch {}
        return true
    } catch (e) {
        console.error('[COOKIES] فشل الحفظ:', e.message)
        return false
    }
}

/* ═══════════════════════════════════════════
   📥 تحميل ملف من رسالة
   ═══════════════════════════════════════════ */
async function downloadFileFromMessage(m, conn) {
    const quoted = m.quoted || m
    const msg = quoted.message || {}

    /* document */
    const doc = msg.documentMessage || msg.documentWithCaptionMessage?.message?.documentMessage
    if (doc) {
        try {
            const stream = await conn.downloadMediaMessage(quoted)
            if (stream) return Buffer.from(stream).toString('utf8')
        } catch (e) {
            console.log('[COOKIES] فشل تحميل document:', e.message)
        }
    }

    /* نص مباشر */
    const text = quoted.text || msg.conversation || msg.extendedTextMessage?.text || ''
    if (text && text.includes('youtube.com')) return text

    return null
}

/* ═══════════════════════════════════════════
   🎯 المعالج الرئيسي
   ═══════════════════════════════════════════ */
const handler = async (m, { conn, bot, text, command, isROwner }) => {
    const chatId = m.chat

    if (!isROwner) {
        return conn.sendMessage(chatId, {
            text: `🍁 ═══════════ 🍁\n⛧ ${BOT_NAME} ⛧\n🍁 ═══════════ 🍁\n❌ مرفوض\n◈ هذا الأمر للمطور فقط\n🍁 ═══════════ 🍁`
        }, { quoted: m })
    }

    await conn.sendMessage(chatId, { react: { text: '⏳', key: m.key } }).catch(() => {})

    /* 📊 حالة */
    if (/^(حالة|status|check|معلومة|info)$/i.test(text || '')) {
        try {
            if (!fs.existsSync(COOKIES_PATH)) {
                return conn.sendMessage(chatId, {
                    text: `🍁 ═══════════ 🍁\n⛧ ${BOT_NAME} ⛧\n🍁 ═══════════ 🍁\n❌ لا يوجد cookies.txt\n🍁 ═══════════ 🍁`
                }, { quoted: m })
            }
            const stat = fs.statSync(COOKIES_PATH)
            const content = fs.readFileSync(COOKIES_PATH, 'utf8')
            const lines = content.split('\n').filter(l => l.trim() && !l.startsWith('#'))
            const valid = validateCookies(content)
            const sizeKB = (stat.size / 1024).toFixed(2)
            const mtime = stat.mtime.toLocaleString('ar-EG')

            return conn.sendMessage(chatId, {
                text:
`🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
📊 حالة الكوكيز
🍁 ═══════════ 🍁
◈ الحجم: ${sizeKB} KB
◈ الكوكيز: ${lines.length}
◈ الصلاحية: ${valid.ok ? '✅ صحيحة' : '❌ ' + valid.reason}
◈ آخر تحديث: ${mtime}
🍁 ═══════════ 🍁`
            }, { quoted: m })
        } catch (e) {
            return conn.reply(chatId, `❌ خطأ: ${e.message}`, m)
        }
    }

    /* 💾 إرسال نسخة */
    if (/^(احصل|احضار|get|ارسال|إرسال|backup)$/i.test(text || '')) {
        try {
            if (!fs.existsSync(COOKIES_PATH)) {
                return conn.reply(chatId, `❌ لا يوجد ملف cookies.txt`, m)
            }
            const content = fs.readFileSync(COOKIES_PATH)
            await conn.sendMessage(chatId, {
                document: content,
                mimetype: 'text/plain',
                fileName: 'cookies.txt',
                caption: `🍁 نسخة احتياطية`
            }, { quoted: m })
            return conn.sendMessage(chatId, { react: { text: '✅', key: m.key } }).catch(() => {})
        } catch (e) {
            return conn.reply(chatId, `❌ خطأ: ${e.message}`, m)
        }
    }

    /* 📥 استقبال */
    let newContent = await downloadFileFromMessage(m, conn)

    if (!newContent) {
        return conn.sendMessage(chatId, {
            text:
`🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
📝 تحديث الكوكيز
🍁 ═══════════ 🍁
📌 *الاستخدام:*
◈ ارفع ملف cookies.txt
   وأرسل الأمر رداً عليه
◈ أو أرسل الكوكيز نصاً
🍁 ═══════════ 🍁
📊 *أوامر:*
◈ .كوكيز حالة
◈ .كوكيز احصل
🍁 ═══════════ 🍁`
        }, { quoted: m })
    }

    /* 🔧 إصلاح تلقائي للمسافات */
    const original = newContent
    newContent = fixCookiesFormat(newContent)
    const wasFixed = newContent !== original

    /* ✅ التحقق */
    const validation = validateCookies(newContent)

    if (!validation.ok) {
        await conn.sendMessage(chatId, { react: { text: '❌', key: m.key } }).catch(() => {})
        return conn.sendMessage(chatId, {
            text:
`🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
❌ الكوكيز غير صحيحة
◈ السبب: ${validation.reason}
🍁 ═══════════ 🍁
📌 *المطلوب:*
◈ صيغة Netscape
◈ تحتوي .youtube.com
◈ 7 أعمدة
🍁 ═══════════ 🍁`
        }, { quoted: m })
    }

    /* 💾 حفظ */
    const saved = saveCookies(newContent)

    if (!saved) {
        await conn.sendMessage(chatId, { react: { text: '❌', key: m.key } }).catch(() => {})
        return conn.reply(chatId, `❌ فشل حفظ الكوكيز`, m)
    }

    await conn.sendMessage(chatId, { react: { text: '✅', key: m.key } }).catch(() => {})

    return conn.sendMessage(chatId, {
        text:
`🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
✅ تم تحديث الكوكيز
🍁 ═══════════ 🍁
◈ الكوكيز الجديدة: ${validation.count}
◈ إصلاح تلقائي: ${wasFixed ? '✅ (مسافات → Tabs)' : 'لم يحتج'}
◈ نسخة احتياطية: cookies.txt.bak
🍁 ═══════════ 🍁
💡 *.تيك* جاهز الآن
🍁 ═══════════ 🍁`
    }, { quoted: m })
}

/* ═══════════════════════════════════════════
   📌 الإعدادات
   ═══════════════════════════════════════════ */
handler.command = /^(كوكيز|تحديث_كوكيز|cookies|updatecookies)$/i
handler.category = 'owner'
handler.rowner = true
handler.help = ['كوكيز']
handler.tags = ['owner']

export default handler