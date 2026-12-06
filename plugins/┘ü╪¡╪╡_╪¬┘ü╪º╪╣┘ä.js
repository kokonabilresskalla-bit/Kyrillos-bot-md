/* ═══════════════════════════════════════════════════════════
   🔎 plugins/index/react-check.js — فحص التفاعل التلقائي مع القنوات
   يوضّح بالضبط أين المشكلة بدل التخمين:
     .فحص_تفاعل          ← تقرير كامل (هل البلوجن محمّل؟ هل تصل أحداث القنوات؟ ...)
     .فحص_تفاعل تجربة    ← يتفاعل ❤️ الآن على آخر منشور في كل قناة (اختبار مباشر للـ API)
   👑 للمطور فقط — ضعه في plugins/ مباشرة (نفس مجلد hidetag.js) وليس داخل مجلد فرعي
   ═══════════════════════════════════════════════════════════ */

const CHANNELS = [
  { name: 'Md', id: (global.channelJid || '') },
  { name: 'Doma',   id: (global.channelJid || '') }
]

const LINE = '※⋅ ━━ ╼╃⊰🍷⊱╄╾ ━━ ⋅※'
const P2 = '˖࣪⃟❄️ ͜'

/* 📡 عدّاد أحداث القنوات (يبدأ مع تحميل هذا الملف) */
const D = (global.__reactDiag ??= { events: 0, last: null, bound: new WeakSet() })

const bind = (sock) => {
  if (!sock?.ev?.on || D.bound.has(sock)) return
  D.bound.add(sock)
  sock.ev.on('messages.upsert', ({ messages } = {}) => {
    for (const m of messages || []) {
      const jid = m?.key?.remoteJid
      if (jid && jid.endsWith('@newsletter')) {
        D.events++
        D.last = { jid, at: Date.now(), sid: m?.key?.server_id ?? m?.key?.id ?? null }
      }
    }
  })
}
bind(global.conn)

const ok = (b) => (b ? '✅' : '❌')
const ago = (t) => {
  const s = Math.floor((Date.now() - t) / 1000)
  return s < 90 ? `${s} ثانية` : s < 5400 ? `${Math.floor(s / 60)} دقيقة` : `${Math.floor(s / 3600)} ساعة`
}
const alive = (s) => !!(s?.user && s?.ev && s.ws?.isClosed !== true && s.ws?.readyState !== 3)

async function handler(m, { conn, args = [], isOwner, isROwner } = {}) {
  if (!(isOwner || isROwner)) return m.reply('👑 للمطورين فقط')
  const sock = global.conn || conn
  bind(sock)

  const L = []
  const add = (...a) => a.forEach(x => L.push(`${P2} ${x}`))

  /* ───── اختبار مباشر ───── */
  if ((args[0] || '') === 'تجربة') {
    for (const ch of CHANNELS) {
      try {
        const res = await sock.newsletterFetchMessages('jid', ch.id, 1)
        const list = Array.isArray(res) ? res : res?.messages || []
        const sid = list[list.length - 1]?.server_id ?? list[list.length - 1]?.key?.server_id
        if (sid == null) { add(`${ch.name}: ❌ لم أجد منشوراً (أو القراءة فشلت)`); continue }
        await sock.newsletterReactMessage(ch.id, String(sid), '❤️')
        add(`${ch.name}: ✅ تفاعلت ❤️ على المنشور ${sid}`)
      } catch (e) {
        add(`${ch.name}: ❌ ${String(e?.message || e).slice(0, 90)}`)
      }
    }
    return m.reply(`${LINE}\n${P2} 🧪 نتيجة الاختبار المباشر\n${L.join('\n')}\n${LINE}`)
  }

  /* ───── التقرير ───── */
  const loaded = Object.keys(global.plugins || {}).filter(k => /auto-?react/i.test(k))
  const G = global.__autoReactU

  add(`${ok(loaded.length)} البلوجن في global.plugins: ${loaded.join(', ') || 'غير محمّل ← ضعه في plugins/ مباشرة'}`)
  add(`${ok(G)} حالة التفاعل (global.__autoReactU): ${G ? 'موجودة' : 'لم تُنشأ ← الملف لم يُنفَّذ'}`)
  if (G) {
    add(`⚡ التفاعل: ${G.state?.enabled ? '🟢 مفعّل' : '🔴 معطّل'} | الفرعية: ${G.state?.subBots ? '🟢' : '🔴'}`)
    add(`🔌 sockets ملتقطة: ${G.known?.size ?? 0}`)
    add(`📊 منشورات: ${G.stats?.posts ?? 0} | ناجح: ${G.stats?.ok ?? 0} | فشل: ${G.stats?.fail ?? 0}`)
  }
  add(`🤖 الحساب الرئيسي: ${alive(sock) ? '🟢 متصل' : '🔴 غير متصل'} | الفرعية: ${(global.conns || []).filter(alive).length}`)

  const fns = ['newsletterFollow', 'subscribeNewsletterUpdates', 'newsletterReactMessage', 'newsletterFetchMessages', 'newsletterMetadata']
  add(`🧩 دوال القنوات: ${fns.map(f => `${f.replace('newsletter', '').replace('Newsletter', '')} ${ok(typeof sock?.[f] === 'function')}`).join(' | ')}`)

  add(`📡 أحداث قنوات وصلت منذ التحميل: ${D.events}${D.last ? ` (آخرها قبل ${ago(D.last.at)})` : ''}`)

  L.push(LINE)
  for (const ch of CHANNELS) {
    try {
      const meta = await sock.newsletterMetadata('jid', ch.id)
      const mode = meta?.reaction_codes ?? meta?.settings?.reaction_codes ?? '؟'
      add(`✅ ${ch.name}: أراها (${meta?.name || '؟'}) | متابعون ${meta?.subscribers ?? '؟'} | التفاعلات: ${String(mode?.value ?? mode)}`)
    } catch (e) {
      add(`❌ ${ch.name}: لا أستطيع قراءتها — ${String(e?.message || e).slice(0, 70)}`)
    }
  }

  L.push(LINE)
  add(
    D.events === 0
      ? '📌 لم يصل أي حدث قناة: انشر منشوراً الآن وأعد الفحص بعد دقيقة. لو بقي 0 فالمشكلة في الاشتراك الحي (subscribe)، جرّب «تجربة».'
      : '📌 الأحداث تصل ✅ — لو لم يحدث تفاعل فالسبب في التفاعل نفسه، جرّب «.فحص_تفاعل تجربة».'
  )

  return m.reply(`${LINE}\n${P2} 🍁 فحص التفاعل التلقائي\n${LINE}\n${L.join('\n')}\n${LINE}`)
}

handler.command = ['فحص_تفاعل', 'reactcheck']
handler.help = ['فحص_تفاعل [تجربة]']
handler.tags = ['owner']

export default handler