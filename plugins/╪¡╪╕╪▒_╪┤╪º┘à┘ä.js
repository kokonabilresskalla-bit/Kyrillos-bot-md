// 🍁 حظر/فك حظر شامل مع بلاغ أولاً — يدعم الأرقام وأسماء المستخدمين (Usernames) و LIDs
//   .حظر_شامل <رقم/رابط/اسم_مستخدم>      ← بلاغ ثم حظر من كل الحسابات
//   .حظر_شامل فك <رقم/رابط/اسم_مستخدم>   ← فك الحظر فقط
//
// الكود يعمل مع Baileys 7.x+ ويدعم:
//   - resolveUsernameToJid عبر: onWhatsAppUsername / findUserByUsername / resolveUsername / onWhatsApp
//   - تمرير jid + pn_jid معًا في updateBlockStatus (متطلب واتساب الجديد)
//   - reportSpam مع JID الصحيح (PN أو LID)

import * as __bz from '@whiskeysockets/baileys'

const jidNormalizedUser = __bz.jidNormalizedUser
const isLidUser = __bz.isLidUser || (j => typeof j === 'string' && j.endsWith('@lid'))
const isPnUser = __bz.isPnUser || __bz.isJidUser || (j => typeof j === 'string' && j.endsWith('@s.whatsapp.net'))
const isAnyLidUser = __bz.isAnyLidUser || (j => typeof j === 'string' && (j.endsWith('@lid') || j.endsWith('@hosted.lid')))
const isAnyPnUser = __bz.isAnyPnUser || (j => typeof j === 'string' && (j.endsWith('@s.whatsapp.net') || j.endsWith('@hosted')))

const GAP_MIN_MS = 300
const GAP_MAX_MS = 700
const REPORT_TIMEOUT_MS = 5000
const BLOCK_TIMEOUT_MS = 10000
const RESOLVE_TIMEOUT_MS = 6000

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const errMsg = (e) => String(e?.message || e).split('\n')[0].slice(0, 70)
const jidNum = (j) => String(j || '').split('@')[0].split(':')[0].replace(/\D/g, '')
const numOf = (c) => String(c?.user?.jid || c?.user?.id || '').split(':')[0].split('@')[0]
const withTimeout = (p, ms, label) =>
   Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${label} timeout`)), ms))])

function parseTarget(input) {
   let clean = String(input || '').trim()
   if (!clean) return null
   if (clean.includes('wa.me/')) clean = clean.split('wa.me/')[1].split('?')[0].split('/')[0]

   if (clean.startsWith('@') || /[a-zA-Z.]/.test(clean)) {
      return { type: 'username', value: clean.replace(/^@/, '') }
   }

   let digits = clean.replace(/\D/g, '')
   if (digits.startsWith('00')) digits = digits.slice(2)
   return digits.length >= 7
      ? { type: 'phone', value: digits }
      : { type: 'username', value: clean.replace(/^@/, '') }
}

function getAccounts() {
   const all = [global.conn, ...(Array.isArray(global.conns) ? global.conns : [])]
   const seen = new Set()
   return all
      .map((c) => c?.sock || c?.conn || c)
      .filter((c) => {
         if (!c || !c.user) return false
         const rs = c.ws?.socket?.readyState ?? c.ws?.readyState
         if (rs === 2 || rs === 3 || c.ws?.isClosed || c.ws?.isClosing) return false
         const id = numOf(c)
         if (!id || seen.has(id)) return false
         seen.add(id)
         return true
      })
}

// 🔑 حل اسم المستخدم إلى JID (مع دعم LID و PN)
async function resolveUsernameToJid(acc, username) {
   const clean = username.replace(/^@/, '')

   const tryResolvers = [
      async () => {
         if (typeof acc.onWhatsAppUsername !== 'function') return null
         const res = await withTimeout(acc.onWhatsAppUsername(clean), RESOLVE_TIMEOUT_MS, 'resolve')
         return res?.[0]?.jid || null
      },
      async () => {
         if (typeof acc.findUserByUsername !== 'function') return null
         const res = await withTimeout(acc.findUserByUsername(clean), RESOLVE_TIMEOUT_MS, 'resolve')
         return res?.jid || null
      },
      async () => {
         if (typeof acc.resolveUsername !== 'function') return null
         const res = await withTimeout(acc.resolveUsername(clean), RESOLVE_TIMEOUT_MS, 'resolve')
         return typeof res === 'string' ? res : res?.jid || null
      },
      async () => {
         if (typeof acc.onWhatsApp !== 'function') return null
         const res = await withTimeout(acc.onWhatsApp(clean), RESOLVE_TIMEOUT_MS, 'resolve')
         return res?.[0]?.jid || null
      }
   ]

   for (const fn of tryResolvers) {
      try {
         const jid = await fn()
         if (jid) return jidNormalizedUser(jid)
      } catch { /* جرّب الدالة التالية */ }
   }
   return null
}

// 📞 الحصول على JID لرقم هاتف
function phoneToJid(phone) {
   return jidNormalizedUser(`${phone}@s.whatsapp.net`)
}

// 🚩 إرسال بلاغ (reportSpam) — يدعم LID و PN
async function tryReport(acc, jid, pnJid) {
   if (typeof acc.reportSpam !== 'function') return false
   const targets = [jid]
   if (pnJid && pnJid !== jid) targets.push(pnJid)
   for (const target of targets) {
      try {
         await withTimeout(acc.reportSpam(target), REPORT_TIMEOUT_MS, 'report')
         return true
      } catch { /* جرّب الهدف التالي */ }
   }
   return false
}

// 🚫 تنفيذ الحظر/فك الحظر مع تمرير jid + pn_jid حسب متطلبات واتساب
async function tryBlock(acc, jid, pnJid, action) {
   const targets = [jid]
   if (pnJid && pnJid !== jid) targets.push(pnJid)

   for (const target of targets) {
      try {
         // محاولة التمرير كـ (jid, pn_jid) إن كانت الدالة تدعم ذلك
         if (pnJid && typeof acc.updateBlockStatus === 'function') {
            try {
               await withTimeout(
                  acc.updateBlockStatus(target, action, pnJid),
                  BLOCK_TIMEOUT_MS,
                  'block'
               )
               return true
            } catch { /* جرّب بدون pn_jid */ }
         }
         // المحاولة العادية
         await withTimeout(
            acc.updateBlockStatus(target, action),
            BLOCK_TIMEOUT_MS,
            'block'
         )
         return true
      } catch { /* جرّب الهدف التالي */ }
   }
   return false
}

async function onEachAccount(accounts, fn) {
   const results = []
   for (let i = 0; i < accounts.length; i++) {
      const acc = accounts[i]
      const id = numOf(acc)
      try {
         const ret = await fn(acc)
         results.push({ id, ok: true, ...(ret || {}) })
      } catch (e) {
         results.push({ id, ok: false, err: errMsg(e) })
      }
      if (i < accounts.length - 1) await sleep(rand(GAP_MIN_MS, GAP_MAX_MS))
   }
   return results
}

const summarize = (results, unblock) => {
   const ok = results.filter((r) => r.ok).length
   const bad = results.filter((r) => !r.ok)
   const reported = results.filter((r) => r.ok && r.reported).length
   const lines = bad.slice(0, 5).map((r) => `❌ ...${r.id.slice(-4)}: ${r.err}`)
   let out = `✅ ${unblock ? 'فك الحظر' : 'الحظر'} نجح: ${ok} من ${results.length}`
   if (!unblock) out += `\n📢 البلاغات: ${reported} من ${results.length}`
   if (lines.length) out += `\n${lines.join('\n')}`
   return out
}

let handler = async (m, { conn, text, isROwner }) => {
   const react = async (e) => { try { await conn.sendMessage(m.chat, { react: { text: e, key: m.key } }) } catch {} }

   // صلاحية المطوّر تأتي حصراً من التحقق المركزي المرتبط بـ settings.js.
   if (isROwner !== true) { await react('❌'); return m.reply('🍁 *هذا الأمر للمطور الموجود في settings.js فقط.*') }

   const accounts = getAccounts()
   if (!accounts.length) { await react('❌'); return m.reply('❌ لا توجد حسابات متصلة حالياً.') }

   const words = String(text || '').trim().split(/\s+/).filter(Boolean)
   const unblock = words[0] && /^(فك|الغاء|إلغاء|unblock)$/i.test(words[0])
   const targetArg = (unblock ? words.slice(1) : words).join(' ')

   const targetObj = parseTarget(targetArg)
   if (!targetObj) {
      return m.reply(`⚠️ حدّد الهدف.\nمثال: .حظر_شامل https://wa.me/0.dm\nأو: .حظر_شامل فك 9665XXXXXXXX`)
   }

   const mine = accounts.map(numOf)
   if (targetObj.type === 'phone' && mine.includes(targetObj.value)) {
      await react('❌'); return m.reply('❌ هذا الرقم أحد حساباتك المتصلة، لا يمكن استهدافه.')
   }

   await react('⏳')
   await m.reply(
      unblock
         ? `⏳ جاري فك الحظر (${targetObj.value}) من ${accounts.length} حساب...`
         : `⏳ جاري إرسال البلاغ ثم الحظر (${targetObj.value}) من ${accounts.length} حساب...`
   )

   const results = await onEachAccount(accounts, async (acc) => {
      let jid = null
      let pnJid = null

      if (targetObj.type === 'phone') {
         jid = phoneToJid(targetObj.value)
         pnJid = jid
      } else {
         jid = await resolveUsernameToJid(acc, targetObj.value)
         if (!jid) throw new Error('تعذّر حل اسم المستخدم إلى JID')
         // إذا كان JID الناتج LID، نحاول إيجاد PN المقابل (نادراً ما يتوفر)
         if (isLidUser(jid) || isAnyLidUser(jid)) {
            // لا يمكن استخراج PN من LID مباشرة، لكن بعض النسخ توفر mapping
            try {
               const pn = await acc.signalRepository?.lidMapping?.getPNForLID?.(jid)
               if (pn) pnJid = jidNormalizedUser(pn)
            } catch { /* تجاهل */ }
         } else {
            pnJid = jid
         }
      }

      let reported = false
      if (!unblock) {
         try { reported = await tryReport(acc, jid, pnJid) } catch { /* تجاهل */ }
      }

      const blocked = await tryBlock(acc, jid, pnJid, unblock ? 'unblock' : 'block')
      if (!blocked) throw new Error('فشل الحظر/فك الحظر')

      return { reported, jid, pnJid }
   })

   await react('✅')
   return m.reply(
      `${unblock ? '🔓' : '🚫'} *${unblock ? 'فك الحظر' : 'بلاغ + حظر'} — (${targetObj.value})*\n\n` +
      summarize(results, unblock)
   )
}

handler.help = ['حظر_شامل <هدف>']
handler.tags = ['owner']
handler.command = ['حظر_شامل']
handler.rowner = true

export default handler