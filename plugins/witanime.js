// plugins/witanime.js
// 🍁 KYRILLOS-MD — بحث أنمي ذكي (Firestore مباشر) — يلتقط الأسماء التقريبية

import axios from 'axios'

const FB = 'https://firestore.googleapis.com/v1/projects/animewitcher-1c66d/databases/(default)/documents'
const LIST_TTL = 6 * 3600 * 1000
const SHOW = 5                       // عدد النتائج المعروضة

if (!global.witanimeIndex) global.witanimeIndex = { t: 0, names: [] }

/* ═══════════ تطبيع + تشابه ═══════════ */
const norm = (s) => String(s || '').toLowerCase()
  .replace(/[ً-ْـ]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()

function lev(a, b) {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}
const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1)

function score(query, name) {
  const q = norm(query), n = norm(name)
  if (!q || !n) return 0
  if (n === q) return 100
  let s = 0
  if (n.startsWith(q)) s += 60
  else if (n.includes(q)) s += 45
  const qt = q.split(' '), nt = n.split(' ')
  let hit = 0
  for (const w of qt) {
    const best = Math.max(...nt.map(x => x.startsWith(w) || w.startsWith(x) && x.length > 2 ? 1 : sim(w, x)))
    if (best >= 0.75) hit += best
  }
  s += (hit / qt.length) * 40
  s += sim(q, n) * 20
  return s
}

/* ═══════════ مصدر الأسماء ═══════════ */
async function loadNames() {
  const idx = global.witanimeIndex
  if (idx.names.length && Date.now() - idx.t < LIST_TTL) return idx.names
  const names = []
  let token = ''
  for (let page = 0; page < 40; page++) {
    const { data } = await axios.get(`${FB}/anime_list`, {
      params: { pageSize: 1000, 'mask.fieldPaths': '__none__', showMissing: true, ...(token ? { pageToken: token } : {}) },
      timeout: 20000
    })
    for (const d of data?.documents || []) names.push(decodeURIComponent(d.name.split('/').pop()))
    token = data?.nextPageToken
    if (!token) break
  }
  if (names.length) { idx.names = names; idx.t = Date.now() }
  return names
}

// احتياطي: استعلام بالبادئة إذا فشل سحب القائمة
async function prefixSearch(q) {
  const words = String(q).trim().split(/\s+/).filter(Boolean)
  const cands = new Set()
  const tc = (s) => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())
  const starts = [...new Set([tc(q), q, ...words.map(tc)])]
  await Promise.all(starts.map(async (p) => {
    try {
      const { data } = await axios.post(`${FB}:runQuery`, {
        structuredQuery: {
          from: [{ collectionId: 'anime_list' }],
          where: { compositeFilter: { op: 'AND', filters: [
            { fieldFilter: { field: { fieldPath: '__name__' }, op: 'GREATER_THAN_OR_EQUAL', value: { referenceValue: `projects/animewitcher-1c66d/databases/(default)/documents/anime_list/${p}` } } },
            { fieldFilter: { field: { fieldPath: '__name__' }, op: 'LESS_THAN', value: { referenceValue: `projects/animewitcher-1c66d/databases/(default)/documents/anime_list/${p}` } } }
          ] } },
          limit: 30
        }
      }, { timeout: 15000 })
      for (const r of data || []) if (r.document) cands.add(decodeURIComponent(r.document.name.split('/').pop()))
    } catch {}
  }))
  return [...cands]
}

async function episodeCount(name) {
  try {
    const { data } = await axios.get(`${FB}/anime_list/${encodeURIComponent(name)}/episodes_summery/summery`, { timeout: 15000 })
    return data?.fields?.episodes?.arrayValue?.values?.length || 0
  } catch { return 0 }
}

/* ═══════════ المعالج ═══════════ */
let handler = async (m, { conn, text, usedPrefix = '.' }) => {
  const q = String(text || '').trim()
  if (!q) {
    return m.reply(
`╭━━━━━⟞🍁⟝━━━━━╮
┃ *KYRILLOS-MD*
┃ *⌯︙بحث الأنمي 🍥*
╰━━━━━⟞✨⟝━━━━━╯

◈ ${usedPrefix}witanime one piec
◈ ${usedPrefix}witanime ناروتو

> اكتب الاسم تقريبياً، وسألقط الأقرب لك.`)
  }

  await conn.sendMessage(m.chat, { react: { text: '🔍', key: m.key } }).catch(() => {})

  try {
    let names = []
    try { names = await loadNames() } catch (e) { console.log('[witanime] list:', e.message) }
    let pool = names
    if (!pool.length) pool = await prefixSearch(q)

    const ranked = pool.map(n => ({ n, s: score(q, n) })).filter(x => x.s >= 35)
      .sort((a, b) => b.s - a.s).slice(0, SHOW)

    if (!ranked.length) {
      await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
      return m.reply(`╭━━━━━⟞🍁⟝━━━━━╮\n┃ *🅇 ما لقيت شي قريب من:* ${q}\n╰━━━━━⟞✨⟝━━━━━╯\n\n> جرّب كلمة أقصر أو بالإنجليزي.`)
    }

    const counts = await Promise.all(ranked.map(r => episodeCount(r.n)))
    const [best, ...others] = ranked.map((r, i) => ({ ...r, c: counts[i] }))

    let out =
`╭━━━━━⟞🍁⟝━━━━━╮
┃ *KYRILLOS-MD*
┃ *⌯︙نتيجة البحث 🍥*
╰━━━━━⟞✨⟝━━━━━╯

👑 *الأقرب لبحثك*
┃ *⌯︙الاسم:* ${best.n}
┃ *⌯︙الحلقات:* ${best.c || 'غير معروف'}
┃ *⌯︙التطابق:* ${Math.min(100, Math.round(best.s))}%`

    if (others.length) {
      out += `\n\n✨ *نتائج قريبة أخرى*\n` + others.map((o, i) => `${i + 1}. ${o.n}${o.c ? ` — ${o.c} حلقة` : ''}`).join('\n')
    }

    await m.reply(out)
    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
  } catch (e) {
    console.error('[witanime]', e)
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
    m.reply(`❌ ${String(e.message || e).slice(0, 150)}`)
  }
}

handler.help = ['witanime <اسم الأنمي>']
handler.tags = ['anime']
handler.command = ['witanime', 'ويت_انمي']

export default handler