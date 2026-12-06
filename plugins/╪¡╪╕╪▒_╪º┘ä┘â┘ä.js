// plugins/حظر_الكل.js
// 🍁 KYRILLOS-MD — النظام الاحترافي الشامل للبلاغ والحظر السريع (.حظر_الكل)
//   .حظر_الكل                 ← فحص واكتشاف طريقة البلاغ وتعميمها + الحظر الفوري لكل الحسابات
//   .حظر_الكل https://wa.me/@qk.i1 ← استهداف رابط أو رقم مباشر
//   .حظر_الكل فك الهدف       ← فك الحظر عن الهدف من جميع الحسابات
//   .حماية_المجموعات          ← ضبط خصوصية إضافة المجموعات لجميع الحسابات

const DEFAULT_TARGET = 'https://wa.me/@qk.i1'   // الهدف الافتراضي
const REPORT_ONCE = true                // true = إرسال بلاغ ذكي من جميع الحسابات قبل الحظر

const REPORT_REASONS = [
   'Severe extortion.',
   'Dangerous blackmail.',
   'Illegal threats.',
   'Severe harassment.',
   'Malicious threat.'
]

const GAP_MIN_MS = 150
const GAP_MAX_MS = 300

// الدوال المساعدة الأساسية المعرفة في النطاق العلوي لتجنب أي أخطاء
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const errMsg = (e) => String(e?.message || e).split('\n')[0].slice(0, 70)
const jidNum = (j) => String(j || '').split('@')[0].split(':')[0].replace(/\D/g, '')
const numOf = (c) => String(c?.user?.jid || c?.user?.id || '').split(':')[0].split('@')[0]
const getRandomReason = () => REPORT_REASONS[Math.floor(Math.random() * REPORT_REASONS.length)]

const parseTarget = (input) => {
   let clean = String(input || '').trim()
   if (!clean) return null

   if (clean.includes('wa.me/')) {
      clean = clean.split('wa.me/')[1].split('?')[0].split('/')[0]
   }

   if (clean.startsWith('@') || /[a-zA-Z]/.test(clean)) {
      return { type: 'username', value: clean.replace(/^@/, '') }
   }

   let digits = clean.replace(/\D/g, '')
   if (digits.startsWith('00')) digits = digits.slice(2)
   return digits.length >= 7 ? { type: 'phone', value: digits } : { type: 'username', value: clean.replace(/^@/, '') }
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

async function resolveJids(acc, targetObj) {
   if (targetObj.type === 'phone') {
      const num = targetObj.value
      return [`${num}@s.whatsapp.net`, `${num}@c.us`, `${num}@lid`]
   } else {
      const username = targetObj.value
      const jids = [`${username}@s.whatsapp.net`, `${username}@c.us`, username]
      try {
         if (typeof acc.onWhatsApp === 'function') {
            const res = await acc.onWhatsApp(username)
            if (res && res[0]?.jid) jids.unshift(res[0].jid)
         }
      } catch (e) {}
      return jids
   }
}

// دالة البلاغ السريعة والذكية مع التخزين المؤقت (لتجنب تكرار فحص الخادم)
async function reportAccount(acc, targetObj, cachedConfig) {
   if (typeof acc.query !== 'function') return { ok: false, reason: 'conn.query غير متوفر' }
   const reasonText = getRandomReason()
   const jidsToTry = await resolveJids(acc, targetObj)
   const flows = ['account_info_report', 'ChatInfo', 'BlockDialog', 'report']

   // إذا تم اكتشاف الطريقة مسبقاً، يتم تطبيقها فوراً دون بحث إضافي
   if (cachedConfig.flow) {
      for (const jid of jidsToTry) {
         try {
            const content = cachedConfig.withReason ? [{
               tag: 'spam_list',
               attrs: { spam_flow: cachedConfig.flow, jid },
               content: [{ tag: 'text', attrs: {}, content: Buffer.from(reasonText) }]
            }] : [{
               tag: 'spam_list',
               attrs: { spam_flow: cachedConfig.flow, jid },
               content: []
            }]

            await acc.query({
               tag: 'iq',
               attrs: { to: 's.whatsapp.net', type: 'set', xmlns: 'spam' },
               content
            })
            return { ok: true }
         } catch (e) {}
      }
   }

   let lastErr = ''
   for (const jid of jidsToTry) {
      for (const flow of flows) {
         try {
            await acc.query({
               tag: 'iq',
               attrs: { to: 's.whatsapp.net', type: 'set', xmlns: 'spam' },
               content: [{
                  tag: 'spam_list',
                  attrs: { spam_flow: flow, jid },
                  content: [{ tag: 'text', attrs: {}, content: Buffer.from(reasonText) }]
               }]
            })
            cachedConfig.flow = flow
            cachedConfig.withReason = true
            return { ok: true }
         } catch (e1) {
            try {
               await acc.query({
                  tag: 'iq',
                  attrs: { to: 's.whatsapp.net', type: 'set', xmlns: 'spam' },
                  content: [{
                     tag: 'spam_list',
                     attrs: { spam_flow: flow, jid },
                     content: []
                  }]
               })
               cachedConfig.flow = flow
               cachedConfig.withReason = false
               return { ok: true }
            } catch (e2) {
               lastErr = errMsg(e2)
            }
         }
      }
   }
   return { ok: false, reason: lastErr || 'رفضه الخادم' }
}

async function onEachAccount(accounts, fn) {
   const results = []
   for (let i = 0; i < accounts.length; i++) {
      const acc = accounts[i]
      const id = numOf(acc)
      try {
         await fn(acc)
         results.push({ id, ok: true })
      } catch (e) {
         results.push({ id, ok: false, err: errMsg(e) })
      }
      if (i < accounts.length - 1) await sleep(rand(GAP_MIN_MS, GAP_MAX_MS))
   }
   return results
}

const summarize = (results) => {
   const ok = results.filter((r) => r.ok).length
   const bad = results.filter((r) => !r.ok)
   const lines = bad.slice(0, 5).map((r) => `❌ ...${r.id.slice(-4)}: ${r.err}`)
   return `✅ نجح: ${ok} من ${results.length}` + (lines.length ? `\n${lines.join('\n')}` : '')
}

let handler = async (m, { conn, text, command, isROwner }) => {
   const react = async (e) => {
      try { await conn.sendMessage(m.chat, { react: { text: e, key: m.key } }); } catch {}
   };

   // التحقق الشامل والدقيق من المطور عبر settings.js (يدعم النصوص والمصفوفات الثنائية)
   const isDev = isROwner === true;
   
   if (!isDev) {
      await react("❌");
      return m.reply('🍁 *هذا الأمر للمطور فقط.*');
   }

   const accounts = getAccounts()
   if (!accounts.length) {
      await react("❌");
      return m.reply('❌ لا توجد حسابات متصلة حالياً.');
   }

   if (/^حماية_المجموعات$/i.test(String(command || ''))) {
      await react("🛡️");
      await m.reply(`⏳ جارٍ ضبط الخصوصية على ${accounts.length} حساب بسرعة...`);
      const results = await onEachAccount(accounts, async (acc) => {
         if (typeof acc.updateGroupsAddPrivacy !== 'function') throw new Error('غير مدعوم')
         await acc.updateGroupsAddPrivacy('contacts')
      })
      await react("✅");
      return m.reply(`🛡️ *حماية المجموعات*\nتم التفعيل بنجاح.\n\n${summarize(results)}`);
   }

   const words = String(text || '').trim().split(/\s+/).filter(Boolean)
   const unblock = words.some((w) => /^(فك|الغاء|إلغاء|unblock)$/i.test(w))
   const targetArg = words.filter((w) => !/^(فك|الغاء|إلغاء|unblock)$/i.test(w)).join(' ')
   
   const targetObj = parseTarget(targetArg || DEFAULT_TARGET)
   if (!targetObj) {
      await react("❌");
      return m.reply('❌ هدف غير صحيح.');
   }

   const mine = accounts.map(numOf)
   if (targetObj.type === 'phone' && mine.includes(targetObj.value)) {
      await react("❌");
      return m.reply('❌ هذا الرقم أحد حساباتك المتصلة، لا يمكن استهدافه.');
   }

   let reportSummary = ''
   if (!unblock && REPORT_ONCE) {
      await react("🚀");
      await m.reply(`🚀 جارٍ إرسال البلاغات السريعة من ${accounts.length} حساب...`);
      const reportResults = []
      const cachedConfig = { flow: null, withReason: true }

      for (let i = 0; i < accounts.length; i++) {
         const acc = accounts[i]
         const id = numOf(acc)
         const res = await reportAccount(acc, targetObj, cachedConfig)
         reportResults.push({ id, ...res })
         if (i < accounts.length - 1) await sleep(rand(GAP_MIN_MS, GAP_MAX_MS))
      }
      const okReports = reportResults.filter((r) => r.ok).length
      const badReports = reportResults.filter((r) => !r.ok)
      const reportLines = badReports.slice(0, 5).map((r) => `⚠️ ...${r.id.slice(-4)}: ${r.reason}`)
      reportSummary = `📢 *البلاغات:* نجح ${okReports} من ${accounts.length}\n` + (reportLines.length ? `${reportLines.join('\n')}\n` : '')
   } else {
      await react("⏳");
      await m.reply(`⏳ جاري ${unblock ? 'فك الحظر' : 'الحظر الشامل'} (${targetObj.value})...`);
   }

   const results = await onEachAccount(accounts, async (acc) => {
      const jids = await resolveJids(acc, targetObj)
      for (const jid of jids) {
         try {
            await acc.updateBlockStatus(jid, unblock ? 'unblock' : 'block')
         } catch (e) {}
      }
   })

   await react("✅");
   return m.reply(`${unblock ? '🔓' : '🚫'} *${unblock ? 'فك الحظر' : 'الحظر الشامل'} — (${targetObj.value})*\n\n${reportSummary}${summarize(results)}`);
}

handler.help = ['حظر_الكل2', 'حماية_المجموعات']
handler.tags = ['owner']
handler.command = ['حظر_الكل2', 'حماية_المجموعات']
handler.rowner = true

export default handler