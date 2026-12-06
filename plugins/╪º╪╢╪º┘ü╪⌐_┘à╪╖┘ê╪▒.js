// plugins/owner-manage.js
// 👑 إضافة / حذف مطور من واتساب مباشرة (يعدّل settings.js ويحدّث الذاكرة)

import { readFileSync, writeFileSync, existsSync } from 'fs'
import path from 'path'

const SETTINGS_PATH = path.join(process.cwd(), 'settings.js')

// يجد نطاق المصفوفة global.owner = [ ... ] داخل الملف
function findOwnerRange(src) {
   const m = src.match(/global\.owner\s*=\s*\[/)
   if (!m) return null
   const open = m.index + m[0].length - 1 // موضع [
   let depth = 0
   let inStr = null
   for (let i = open; i < src.length; i++) {
      const ch = src[i]
      if (inStr) {
         if (ch === '\\') { i++; continue }
         if (ch === inStr) inStr = null
         continue
      }
      if (ch === '"' || ch === "'" || ch === '`') { inStr = ch; continue }
      if (ch === '[') depth++
      else if (ch === ']') {
         depth--
         if (depth === 0) return { open, close: i }
      }
   }
   return null
}

const onlyDigits = v => String(v || '').split('@')[0].split(':')[0].replace(/\D/g, '')

// يحوّل JID إلى رقم هاتف حقيقي (ويتعامل مع معرّفات @lid)
async function jidToPhone(conn, m, jid) {
   jid = String(jid || '')
   if (!jid) return null
   if (!jid.endsWith('@lid')) return onlyDigits(jid)

   // محاولات تحويل LID إلى رقم
   try {
      const pn = await conn.signalRepository?.lidMapping?.getPNForLID?.(jid)
      if (pn) return onlyDigits(pn)
   } catch {}
   try {
      const c = conn.contacts?.[jid] || conn.chats?.[jid]
      const pn = c?.phoneNumber || c?.pn || c?.jid
      if (pn && !String(pn).endsWith('@lid')) return onlyDigits(pn)
   } catch {}
   const extra = m.quoted?.senderPn || m.quoted?.participantPn || m.msg?.contextInfo?.participantPn
   if (extra) return onlyDigits(extra)
   return null
}

async function getTargetNumber(conn, m, text) {
   // 1) رقم مكتوب يدوياً (الأدق)
   const tok = (text || '').split(/\s+/).find(t => !t.startsWith('@') && /^\+?\d[\d\s-]{7,}$/.test(t))
   if (tok) {
      const n = onlyDigits(tok)
      return /^\d{8,15}$/.test(n) ? { num: n } : { error: true }
   }
   // 2) منشن أو رد على رسالة
   const jid = m.mentionedJid?.[0] || m.quoted?.sender
   if (!jid) return { num: null }
   const n = await jidToPhone(conn, m, jid)
   if (!n || !/^\d{8,15}$/.test(n)) return { error: true }
   return { num: n }
}

function getName(text, num) {
   const name = (text || '')
      .split(/\s+/)
      .filter(t => t && t.replace(/\D/g, '') !== num && !t.startsWith('@'))
      .join(' ')
      .trim()
   return name || 'مطور'
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
   const isDel = /^(delowner|حذف_مطور|حذف-مطور|ازالة_مطور)$/i.test(command)

   if (!existsSync(SETTINGS_PATH)) {
      return m.reply(`❌ لم أجد الملف:\n${SETTINGS_PATH}`)
   }

   const target = await getTargetNumber(conn, m, text)
   if (target.error) {
      return m.reply(
         `⚠️ لم أستطع معرفة الرقم الحقيقي لهذا الشخص (واتساب يخفيه أحياناً).\n` +
         `اكتب الرقم يدوياً بمفتاح الدولة، مثال:\n` +
         `${usedPrefix}${command} 201XXXXXXXXX`
      )
   }
   const num = target.num
   if (!num) {
      return m.reply(
         `👑 *إدارة المطورين*\n\n` +
         `📌 *إضافة:*\n${usedPrefix}addowner 201XXXXXXXXX الاسم\n` +
         `${usedPrefix}addowner @منشن\n` +
         `أو رد على رسالة الشخص بـ ${usedPrefix}addowner\n\n` +
         `📌 *حذف:*\n${usedPrefix}delowner 201XXXXXXXXX`
      )
   }

   let src = readFileSync(SETTINGS_PATH, 'utf8')
   const range = findOwnerRange(src)
   if (!range) {
      return m.reply('❌ المطورون بيتحددوا من متغير البيئة `BOT_OWNERS` مش من settings.js.\nضيف الرقم في Railway → Variables (أو في .env) وأعد تشغيل البوت.\nالصلاحيات بتتقري مرة واحدة عند التشغيل، فالإضافة من الشات مش هتفعّل حد.')
   }

   const inner = src.slice(range.open + 1, range.close)
   const nested = inner.includes('[') // صيغة [['رقم','اسم',true]]
   const exists = new RegExp(`['"\`]${num}['"\`]`).test(inner)

   // ━━━━━━━━ حذف ━━━━━━━━
   if (isDel) {
      if (!exists) return m.reply('⚠️ هذا الرقم غير موجود في قائمة المطورين.')

      const pattern = nested
         ? new RegExp(`\\[\\s*['"\`]${num}['"\`][^\\]]*\\]\\s*,?`, 'g')
         : new RegExp(`['"\`]${num}['"\`]\\s*,?`, 'g')

      const newInner = inner.replace(pattern, '')
      src = src.slice(0, range.open + 1) + newInner + src.slice(range.close)
      writeFileSync(SETTINGS_PATH, src)

      if (Array.isArray(global.owner)) {
         global.owner = global.owner.filter(o => String(Array.isArray(o) ? o[0] : o) !== num)
      }
      return m.reply(`✅ تم حذف المطور:\n👤 wa.me/${num}`)
   }

   // ━━━━━━━━ إضافة ━━━━━━━━
   if (exists) return m.reply('⚠️ هذا الرقم موجود مسبقاً في قائمة المطورين.')

   const name = getName(text, num).replace(/['"\\`]/g, '')
   const entry = nested ? `['${num}', '${name}', true]` : `'${num}'`

   let newInner = inner.replace(/\s+$/, '')
   if (newInner.trim() && !newInner.trim().endsWith(',')) newInner += ','
   newInner += `${newInner.trim() ? '\n  ' : '\n  '}${entry}\n`

   src = src.slice(0, range.open + 1) + newInner + src.slice(range.close)
   writeFileSync(SETTINGS_PATH, src)

   // تحديث الذاكرة بدون إعادة تشغيل
   if (!Array.isArray(global.owner)) global.owner = []
   const runtimeNested = Array.isArray(global.owner[0]) || nested
   global.owner.push(runtimeNested ? [num, name, true] : num)

   return m.reply(
      `✅ *تمت إضافة مطور جديد*\n\n` +
      `👤 wa.me/${num}\n` +
      `📛 الاسم: ${name}\n` +
      `💾 تم الحفظ في settings.js`
   )
}

handler.command = ['addowner', 'delowner', 'اضافة_مطور', 'اضافة-مطور', 'حذف_مطور', 'حذف-مطور', 'ازالة_مطور']
handler.help = ['addowner <رقم|منشن>', 'delowner <رقم|منشن>']
handler.tags = ['owner']
handler.rowner = true // للمطور الأساسي فقط

export default handler