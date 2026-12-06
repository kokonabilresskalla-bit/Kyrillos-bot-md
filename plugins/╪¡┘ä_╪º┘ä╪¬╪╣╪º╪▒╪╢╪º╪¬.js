/* ═══════════════════════════════════════════════════════════
   🔧 حل تعارضات الأوامر بين البلجنات (ذكي + آمن)
   📁 /home/container/plugins/owner/حل_التعارضات.js
   👑 للمطور فقط | يقرأ المطورين من settings.js

   الأوامر:
     .حل_التعارضات          معاينة الخطة فقط (لا يغيّر شيئاً)
     .حل_التعارضات تنفيذ    تنفيذ الخطة
     .حل_التعارضات تراجع    التراجع عن آخر تنفيذ

   القواعد (الأفضل = الأطول والأكثر تفصيلاً، لا الأحدث):
     1) كودان متشابهان (≥85%)            → يُبقى الأطول، ويُنقل الآخر للسلة
     2) نفس الوظيفة وكل أوامر الأضعف موجودة عند الأفضل
                                          → يُنقل الأضعف للسلة (زائد)
     3) غير ذلك (وظائف مختلفة أو أوامر فريدة) → يُغيَّر اسم الأمر المتعارض فقط
        في الملف الأضعف، ويُحدَّث داخله: أزرار القوائم وروابط .الأمر والمساعدة
     * إن كان الملف المسمّى باسم الأمر مختلف الوظيفة تماماً (مثل ق9.js للأمر ق9) يملك أمره
     * ملفات القوائم ق1..ق12 والملفات المستوردة من غيرها لا تُحذف أبداً
   ═══════════════════════════════════════════════════════════ */

import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFile } from 'child_process'
import { fileURLToPath } from 'url'

const ROOT_DIR = process.cwd()
const HERE_FILE = fileURLToPath(import.meta.url)
const HERE = path.dirname(HERE_FILE)

const DUP_THRESHOLD = 0.85        // تشابه الكود لاعتباره مكرراً
const SAME_FUNC_SIM = 0.45        // تشابه كود متوسط + أمر مشترك = نفس الوظيفة
const TRASH_ROOT = path.join(ROOT_DIR, '.conflict_trash')

/* ═══════════════════════════════════════════
   🔐 التحقق المركزي: settings.js فقط
   ═══════════════════════════════════════════ */
async function checkOwner(_m, ctx = {}) {
  return { ok: ctx.isROwner === true }
}

/* ═══════════════════════════════════════════
   📂 تحديد مجلد البلجنات + سرد الملفات
   ═══════════════════════════════════════════ */
function resolveRoots(ctx) {
  const found = new Set()
  const add = (p) => {
    try { if (p && fs.existsSync(p) && fs.statSync(p).isDirectory()) found.add(fs.realpathSync(p)) } catch {}
  }
  let dir = HERE
  for (let i = 0; i < 8; i++) {
    if (path.basename(dir).toLowerCase() === 'plugins') { add(dir); break }
    const up = path.dirname(dir)
    if (up === dir) break
    dir = up
  }
  const cp = ctx?.bot?.config?.commandsPath
  if (typeof cp === 'string') add(path.resolve(cp))
  add(path.join(ROOT_DIR, 'plugins'))
  const all = [...found]
  return all.filter(a => !all.some(b => b !== a && a.startsWith(b + path.sep)))
}

function listPluginFiles(roots) {
  const out = []
  const walk = (dir, root) => {
    let items = []
    try { items = fs.readdirSync(dir) } catch { return }
    for (const item of items) {
      if (item === 'node_modules' || item.startsWith('.')) continue
      const full = path.join(dir, item)
      try {
        const st = fs.statSync(full)
        if (st.isDirectory()) walk(full, root)
        else if (item.endsWith('.js')) {
          out.push({
            full,
            rel: path.relative(path.dirname(root), full),
            base: item.replace(/\.js$/, ''),
            mtime: st.mtimeMs,
            size: st.size
          })
        }
      } catch {}
    }
  }
  roots.forEach(r => walk(r, r))
  return out
}

/* ═══════════════════════════════════════════
   🧩 قراءة وتعديل handler.command / handler.help
   ═══════════════════════════════════════════ */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const WORD = /^[\p{L}\p{N}_\-]+$/u

function findCommandDef(src) {
  let m = /handler\.command\s*=\s*(\[[^\]]*\])/.exec(src)
  if (m) {
    const start = m.index + m[0].length - m[1].length
    const names = [...m[1].matchAll(/(['"`])([^'"`\n]+?)\1/g)].map(x => x[2].trim().toLowerCase()).filter(Boolean)
    return { kind: 'array', start, end: start + m[1].length, names }
  }
  m = /handler\.command\s*=\s*((['"`])([^'"`\n]+)\2)/.exec(src)
  if (m) {
    const start = m.index + m[0].length - m[1].length
    return { kind: 'string', start, end: start + m[1].length, names: [m[3].trim().toLowerCase()] }
  }
  m = /handler\.command\s*=\s*\/((?:\\.|[^/\n\\])+)\/([gimsuy]*)/.exec(src)
  if (m) {
    const start = m.index + m[0].indexOf('/') + 1
    const end = start + m[1].length
    const names = m[1]
      .replace(/^\^/, '').replace(/\$$/, '')
      .replace(/^\(\?:/, '(').replace(/^\(/, '').replace(/\)$/, '')
      .split('|').map(s => s.trim().toLowerCase()).filter(s => s && WORD.test(s))
    return { kind: 'regex', start, end, names }
  }
  return null
}

function rewriteCommandDef(src, mapping) {
  const def = findCommandDef(src)
  if (!def) return null
  const span = src.slice(def.start, def.end)
  let next = span

  if (def.kind === 'array' || def.kind === 'string') {
    next = span.replace(/(['"`])([^'"`\n]+?)\1/g, (all, q, t) => {
      const nw = mapping.get(t.trim().toLowerCase())
      return nw ? `${q}${nw}${q}` : all
    })
  } else {
    for (const [old, nw] of mapping) {
      next = next.replace(new RegExp(`(?<=[\\^(|:])${esc(old)}(?=[$)|])`, 'gi'), nw)
    }
  }
  if (next === span) return null
  return src.slice(0, def.start) + next + src.slice(def.end)
}

function rewriteHelp(src, old, nw) {
  return src.replace(/handler\.help\s*=\s*(\[[^\]]*\]|(['"`])[^'"`\n]*\2)/, (whole) =>
    whole.replace(/(['"`])([^'"`\n]+?)\1/g, (all, q, t) => (t.trim().toLowerCase() === old ? `${q}${nw}${q}` : all)))
}

/* تحديث مراجع الأمر داخل النصوص فقط (أزرار، قوائم، أمثلة) */
function rewriteRefs(src, old, nw) {
  let count = 0
  const refRe = new RegExp(`(?<![\\p{L}\\p{N}_])([.!#/])${esc(old)}(?![\\p{L}\\p{N}_])`, 'giu')
  const tplRe = new RegExp(`(\\$\\{\\s*(?:usedPrefix|prefix|_p|p)\\s*\\})${esc(old)}(?![\\p{L}\\p{N}_])`, 'giu')

  const fixBody = (body) => body
    .replace(refRe, (_, p) => { count++; return p + nw })
    .replace(tplRe, (_, p) => { count++; return p + nw })

  let out = ''
  let i = 0
  const n = src.length
  while (i < n) {
    const c = src[i]
    const d = src[i + 1]
    if (c === '/' && d === '/') {
      const j = src.indexOf('\n', i)
      const end = j === -1 ? n : j
      out += src.slice(i, end); i = end; continue
    }
    if (c === '/' && d === '*') {
      const j = src.indexOf('*/', i + 2)
      const end = j === -1 ? n : j + 2
      out += src.slice(i, end); i = end; continue
    }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1
      while (j < n) {
        if (src[j] === '\\') { j += 2; continue }
        if (src[j] === c) break
        if (c !== '`' && src[j] === '\n') break
        j++
      }
      const closed = src[j] === c
      out += c + fixBody(src.slice(i + 1, Math.min(j, n))) + (closed ? c : '')
      i = closed ? j + 1 : Math.min(j, n)
      continue
    }
    out += c
    i++
  }

  /* usedPrefix + 'old' */
  const concatRe = new RegExp(`((?:usedPrefix|prefix)\\s*\\+\\s*)(['"\`])${esc(old)}\\2`, 'gi')
  out = out.replace(concatRe, (_, pre, q) => { count++; return `${pre}${q}${nw}${q}` })

  return { src: out, count }
}

let tmpCounter = 0
function syntaxOk(text) {
  return new Promise((resolve) => {
    const tmp = path.join(os.tmpdir(), `clean_fix_${process.pid}_${tmpCounter++}.mjs`)
    try { fs.writeFileSync(tmp, text) } catch { return resolve(false) }
    execFile(process.execPath, ['--check', tmp], { timeout: 8000 }, (err) => {
      try { fs.unlinkSync(tmp) } catch {}
      resolve(!err)
    })
  })
}

async function prepareEdit(file, mapping, sources) {
  const orig = sources.get(file.full)
  let src = rewriteCommandDef(orig, mapping)
  if (!src) return { ok: false, reason: 'صيغة handler.command غير مدعومة' }

  let refs = 0
  for (const [old, nw] of mapping) {
    src = rewriteHelp(src, old, nw)
    const r = rewriteRefs(src, old, nw)
    src = r.src
    refs += r.count
  }
  if (src === orig) return { ok: false, reason: 'لا تغيير' }

  if (!(await syntaxOk(src))) {
    const origOk = await syntaxOk(orig)
    return { ok: false, reason: origOk ? 'التعديل سيسبب خطأ صياغة (تُرك كما هو)' : 'الملف الأصلي فيه خطأ صياغة (تُرك كما هو)' }
  }
  return { ok: true, src, refs }
}

/* ═══════════════════════════════════════════
   🔬 مقارنة الأكواد
   ═══════════════════════════════════════════ */
function normalizeCode(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|\s)\/\/.*$/gm, ' ')
    .replace(/handler\.(?:command|help|tags|category|usage|usePrefix|owner|group|admin|botAdmin|private|premium|register|limit|customPrefix)\s*=\s*(?:\[[^\]]*\]|\/(?:\\.|[^/\n\\])+\/[gimsuy]*|[^\n;]*);?/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function hash5(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

function gramSet(norm) {
  const set = new Set()
  if (norm.length < 5) { set.add(hash5(norm)); return set }
  for (let i = 0; i <= norm.length - 5; i++) set.add(hash5(norm.substr(i, 5)))
  return set
}

function dice(a, b) {
  if (!a.size && !b.size) return 1
  let inter = 0
  const [small, big] = a.size <= b.size ? [a, b] : [b, a]
  for (const x of small) if (big.has(x)) inter++
  return (2 * inter) / (a.size + b.size)
}

/* ═══════════════════════════════════════════
   🧠 بناء الخطة
   ═══════════════════════════════════════════ */
const normName = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

async function buildPlan(roots) {
  const files = listPluginFiles(roots)
  const sources = new Map()
  const defs = new Map()
  const byPath = new Map(files.map(f => [f.full, f]))

  for (const f of files) {
    try {
      const s = fs.readFileSync(f.full, 'utf8')
      sources.set(f.full, s)
      const d = findCommandDef(s)
      if (d && d.names.length) defs.set(f.full, [...new Set(d.names)])
    } catch {}
  }

  const groupByCmd = (paths) => {
    const map = new Map()
    for (const p of paths) {
      for (const c of defs.get(p) || []) {
        if (!map.has(c)) map.set(c, [])
        map.get(c).push(byPath.get(p))
      }
    }
    return map
  }

  const allPaths = [...defs.keys()]
  const conflicts1 = [...groupByCmd(allPaths)].filter(([, arr]) => arr.length > 1)

  const plan = {
    totalFiles: files.length,
    conflictCount: conflicts1.length,
    dups: [], renames: [], warnings: []
  }
  if (!conflicts1.length) return plan

  /* ─── الجودة = طول الكود الفعلي (بعد إزالة التعليقات والمسافات) ─── */
  const normCache = new Map()
  const norm = (f) => {
    if (!normCache.has(f.full)) normCache.set(f.full, normalizeCode(sources.get(f.full) || ''))
    return normCache.get(f.full)
  }
  const scoreOf = (f) => norm(f).length
  const kb = (f) => Math.max(1, Math.round(scoreOf(f) / 1024))
  const best = (a, b) => scoreOf(b) - scoreOf(a) || b.size - a.size || b.mtime - a.mtime || a.rel.localeCompare(b.rel)

  const gramCache = new Map()
  const grams = (f) => {
    if (!gramCache.has(f.full)) gramCache.set(f.full, gramSet(norm(f)))
    return gramCache.get(f.full)
  }

  const pairCache = new Map()
  const classify = (a, b) => {
    const key = a.full < b.full ? `${a.full}|${b.full}` : `${b.full}|${a.full}`
    if (pairCache.has(key)) return pairCache.get(key)
    const sim = dice(grams(a), grams(b))
    const A = new Set(defs.get(a.full)), B = new Set(defs.get(b.full))
    const shared = [...A].filter(x => B.has(x)).length
    const sameName = normName(a.base) === normName(b.base)
    /* الملفات الصغيرة يتشابه هيكلها دائماً، فنشترط تشابهاً أعلى */
    const tiny = Math.min(grams(a).size, grams(b).size) < 300
    const simNeeded = tiny ? 0.8 : SAME_FUNC_SIM
    const kind = sim >= DUP_THRESHOLD
      ? 'dup'
      : ((shared >= 2 || sameName || (shared >= 1 && sim >= simNeeded)) ? 'same' : 'diff')
    const r = { sim, shared, kind }
    pairCache.set(key, r)
    return r
  }

  const protCache = new Map()
  const isProtected = (f) => {
    if (protCache.has(f.full)) return protCache.get(f.full)
    let prot = f.full === HERE_FILE || /^ق\d+$/.test(f.base)       // ملفات القوائم
    if (!prot) {
      const re = new RegExp(`(?:from\\s*|import\\s*\\(?\\s*|require\\s*\\(\\s*)['"][^'"]*[\\/]${esc(f.base)}(?:\\.js)?['"]`)
      for (const [p, s] of sources) if (p !== f.full && re.test(s)) { prot = true; break }
    }
    protCache.set(f.full, prot)
    return prot
  }

  const lostCommands = (removed, keeper) =>
    (defs.get(removed.full) || []).filter(c => !(defs.get(keeper.full) || []).includes(c))

  /* ─── 1) المكرّرات بالكود (union-find) ─── */
  const parent = new Map()
  const find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x) } return x }
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra, rb) }
  conflicts1.forEach(([, arr]) => arr.forEach(f => { if (!parent.has(f.full)) parent.set(f.full, f.full) }))

  for (const [, arr] of conflicts1) {
    for (let i = 0; i < arr.length; i++)
      for (let j = i + 1; j < arr.length; j++)
        if (classify(arr[i], arr[j]).kind === 'dup') union(arr[i].full, arr[j].full)
  }

  const clusters = new Map()
  for (const p of parent.keys()) {
    const r = find(p)
    if (!clusters.has(r)) clusters.set(r, [])
    clusters.get(r).push(byPath.get(p))
  }

  const removed = new Set()
  for (const group of clusters.values()) {
    if (group.length < 2) continue
    const sorted = [...group].sort(best)
    const prot = group.filter(isProtected)
    const keep = prot.length ? prot : [sorted[0]]
    const keeper = keep.sort(best)[0]
    for (const f of group) {
      if (keep.includes(f)) continue
      removed.add(f.full)
      plan.dups.push({
        type: 'dup', full: f.full, rel: f.rel, kb: kb(f),
        keepRel: keeper.rel, keepKB: kb(keeper),
        sim: classify(f, keeper).sim, lost: lostCommands(f, keeper)
      })
    }
  }

  /* ─── 2) ما تبقى: اختيار صاحب كل أمر، وحذف الزائد كلياً ─── */
  /* الأفضل (الأطول) يملك الأمر، إلا إذا كان صاحب اسم الملف المطابق للأمر وظيفته مختلفة تماماً */
  const pickOwner = (cmd, arr) => {
    const here = arr.find(f => f.full === HERE_FILE)
    if (here) return here
    const top = [...arr].sort(best)[0]
    const nameMatch = arr.filter(f => normName(f.base) === normName(cmd))
    const diffOwners = nameMatch.filter(f => f !== top && classify(f, top).kind === 'diff')
    return diffOwners.length ? diffOwners.sort(best)[0] : top
  }

  let survivors = allPaths.filter(p => !removed.has(p))
  for (let iter = 0; iter < 4; iter++) {
    const groups = groupByCmd(survivors)
    const ownerOf = new Map()
    for (const [cmd, arr] of groups) if (arr.length > 1) ownerOf.set(cmd, pickOwner(cmd, arr))

    const redundant = []
    for (const p of survivors) {
      const f = byPath.get(p)
      if (isProtected(f)) continue
      const cmds = defs.get(p) || []
      const covered = cmds.length && cmds.every(c => {
        const o = ownerOf.get(c)
        return o && o !== f && classify(f, o).kind !== 'diff'
      })
      if (covered) redundant.push({ f, owner: ownerOf.get(cmds[0]) })
    }
    if (!redundant.length) break

    for (const { f, owner } of redundant) {
      removed.add(f.full)
      plan.dups.push({
        type: 'redundant', full: f.full, rel: f.rel, kb: kb(f),
        keepRel: owner.rel, keepKB: kb(owner),
        sim: classify(f, owner).sim, lost: []
      })
    }
    survivors = survivors.filter(p => !removed.has(p))
  }

  /* ─── 3) تعارضات متبقية → تغيير اسم الأمر عند الأضعف فقط ─── */
  const groups3 = groupByCmd(survivors)
  const taken = new Set()
  for (const p of survivors) (defs.get(p) || []).forEach(c => taken.add(c))

  const newName = (cmd) => {
    let i = 2
    while (taken.has(`${cmd}${i}`)) i++
    const nm = `${cmd}${i}`
    taken.add(nm)
    return nm
  }

  const origSyntaxCache = new Map()
  const origSyntaxOk = async (f) => {
    if (!origSyntaxCache.has(f.full)) origSyntaxCache.set(f.full, await syntaxOk(sources.get(f.full) || ''))
    return origSyntaxCache.get(f.full)
  }

  const renameMap = new Map()   // full -> Map(old -> {nw, owner})
  for (const [cmd, arr] of groups3) {
    if (arr.length < 2) continue
    const owner = pickOwner(cmd, arr)
    const others = arr.filter(f => f !== owner).sort((a, b) => best(b, a))   // الأضعف أولاً

    for (const f of others) {
      if (!(await origSyntaxOk(f))) {
        if (!plan.warnings.some(w => w.rel === f.rel)) {
          plan.warnings.push({ rel: f.rel, reason: 'الملف الأصلي فيه خطأ صياغة (تُرك كما هو)' })
        }
        continue
      }
      if (!renameMap.has(f.full)) renameMap.set(f.full, new Map())
      renameMap.get(f.full).set(cmd, { nw: newName(cmd), owner: owner.rel })
    }
  }

  /* ─── 4) تجهيز التعديلات والتحقق منها ─── */
  for (const [full, map] of renameMap) {
    const f = byPath.get(full)
    const mapping = new Map([...map].map(([old, v]) => [old, v.nw]))
    const prep = await prepareEdit(f, mapping, sources)
    if (prep.ok) {
      plan.renames.push({
        full, rel: f.rel, kb: kb(f),
        pairs: [...map].map(([old, v]) => ({ old, nw: v.nw, owner: v.owner })),
        refs: prep.refs, src: prep.src
      })
    } else {
      plan.warnings.push({ rel: f.rel, reason: prep.reason })
    }
  }

  return plan
}

/* ═══════════════════════════════════════════
   📝 عرض الخطة
   ═══════════════════════════════════════════ */
function renderPlan(plan, title) {
  const L = []
  L.push(`🔧 *${title}*`)
  L.push('')
  L.push(`📁 ملفات البلجنات: ${plan.totalFiles}`)
  L.push(`⚠️ أوامر متعارضة: ${plan.conflictCount}`)

  if (!plan.conflictCount) { L.push(''); L.push('✅ لا توجد أي تعارضات.'); return L.join('\n') }

  L.push('')
  L.push(`🗑️ *تُنقل للسلة (الأضعف):* ${plan.dups.length}`)
  plan.dups.forEach(d => {
    L.push(`▸ ${d.rel} (${d.kb}KB)`)
    L.push(`   ✅ يُبقى الأفضل: ${d.keepRel} (${d.keepKB}KB) — ${d.type === 'dup' ? `كود متشابه ${Math.round(d.sim * 100)}%` : 'نفس الوظيفة'}`)
    if (d.lost && d.lost.length) L.push(`   ⚠️ أوامر تختفي: ${d.lost.join(', ')}`)
  })

  L.push('')
  L.push(`✏️ *تغيير أوامر عند الأضعف فقط:* ${plan.renames.length} ملف`)
  plan.renames.forEach(r => {
    L.push(`▸ ${r.rel} (${r.kb}KB)${r.refs ? `  [مراجع داخلية: ${r.refs}]` : ''}`)
    r.pairs.forEach(p => L.push(`   ${p.old} ← ${p.nw}   (الأصلي عند ${p.owner})`))
  })

  if (plan.warnings.length) {
    L.push('')
    L.push(`⏭️ *تُخطّيت:* ${plan.warnings.length}`)
    plan.warnings.forEach(w => L.push(`▸ ${w.rel}: ${w.reason}`))
  }
  return L.join('\n')
}

/* ═══════════════════════════════════════════
   ⚙️ التنفيذ + السلة + التراجع
   ═══════════════════════════════════════════ */
function moveFile(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true })
  try { fs.renameSync(from, to) } catch { fs.copyFileSync(from, to); fs.unlinkSync(from) }
}

function applyPlan(plan) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const trashDir = path.join(TRASH_ROOT, stamp)
  fs.mkdirSync(trashDir, { recursive: true })

  const manifest = { time: Date.now(), moved: [], edited: [] }
  const result = { moved: 0, edited: 0, failed: [], trashDir }

  for (const r of plan.dups) {
    try {
      const dest = path.join(trashDir, 'files', r.rel)
      moveFile(r.full, dest)
      manifest.moved.push({ from: r.full, to: dest })
      result.moved++
    } catch (e) { result.failed.push(`${r.rel}: ${e.message}`) }
  }

  for (const r of plan.renames) {
    try {
      const backup = path.join(trashDir, 'edited', r.rel)
      fs.mkdirSync(path.dirname(backup), { recursive: true })
      fs.copyFileSync(r.full, backup)
      fs.writeFileSync(r.full, r.src, 'utf8')
      manifest.edited.push({ file: r.full, backup })
      result.edited++
    } catch (e) { result.failed.push(`${r.rel}: ${e.message}`) }
  }

  fs.writeFileSync(path.join(trashDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
  return result
}

function undoLast() {
  if (!fs.existsSync(TRASH_ROOT)) return { ok: false, reason: 'لا توجد عمليات سابقة للتراجع عنها.' }
  const dirs = fs.readdirSync(TRASH_ROOT)
    .filter(d => !d.endsWith('_undone') && fs.existsSync(path.join(TRASH_ROOT, d, 'manifest.json')))
    .sort()
  if (!dirs.length) return { ok: false, reason: 'لا توجد عمليات سابقة للتراجع عنها.' }

  const last = dirs[dirs.length - 1]
  const dir = path.join(TRASH_ROOT, last)
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'))

  let restored = 0, reverted = 0
  const problems = []

  for (const e of manifest.edited || []) {
    try { fs.copyFileSync(e.backup, e.file); reverted++ } catch (err) { problems.push(`${path.basename(e.file)}: ${err.message}`) }
  }
  for (const mv of manifest.moved || []) {
    try {
      if (fs.existsSync(mv.from)) { problems.push(`${path.basename(mv.from)}: يوجد ملف بنفس الاسم، لم يُستعاد`); continue }
      moveFile(mv.to, mv.from)
      restored++
    } catch (err) { problems.push(`${path.basename(mv.from)}: ${err.message}`) }
  }

  try { fs.renameSync(dir, `${dir}_undone`) } catch {}
  return { ok: true, restored, reverted, problems, name: last }
}

/* ═══════════════════════════════════════════
   🎯 المعالج
   ═══════════════════════════════════════════ */
const handler = async (m, ctx) => {
  const { conn, args, text } = ctx
  const reply = (t) => conn.sendMessage(m.chat, { text: t }, { quoted: m })

  const sendLong = async (t, fileName) => {
    if (t.length <= 3500) return reply(t)
    return conn.sendMessage(m.chat, {
      document: Buffer.from(t, 'utf-8'),
      mimetype: 'text/plain',
      fileName,
      caption: '📄 التقرير كامل في الملف'
    }, { quoted: m })
  }

  try {
    const own = await checkOwner(m, ctx)
    if (!own.ok) return reply(`❌ هذا الأمر للمطور فقط.\n🆔 معرّفك: ${(own.ids || []).join(' / ') || m.sender}`)

    const argv = Array.isArray(args) ? args.map(String) : String(text || '').trim().split(/\s+/).filter(Boolean)
    const sub = (argv[0] || '').toLowerCase()

    /* ─── تراجع ─── */
    if (['تراجع', 'undo'].includes(sub)) {
      const r = undoLast()
      if (!r.ok) return reply(`ℹ️ ${r.reason}`)
      let t = `↩️ *تم التراجع عن عملية ${r.name}*\n\n♻️ ملفات أُعيدت من السلة: ${r.restored}\n📝 ملفات عُدّلت وأُعيدت لأصلها: ${r.reverted}`
      if (r.problems.length) t += `\n\n⚠️ مشاكل:\n` + r.problems.slice(0, 6).map(x => `▸ ${x}`).join('\n')
      t += `\n\n🔁 أعد تشغيل البوت لتفعيل التغيير.`
      return reply(t)
    }

    if (global.__fixConflictsBusy) return reply('⏳ هناك عملية جارية، انتظر قليلاً.')
    global.__fixConflictsBusy = true

    try {
      const roots = resolveRoots(ctx)
      if (!roots.length) return reply(`⚠️ لم أجد مجلد البلجنات!\n📍 مكان هذا الملف: ${HERE}`)

      const apply = ['تنفيذ', 'نفذ', 'apply', 'run'].includes(sub)
      await reply(apply ? '⏳ جاري حساب الخطة وتنفيذها...' : '⏳ جاري فحص التعارضات...')

      const plan = await buildPlan(roots)

      if (!apply) {
        let t = renderPlan(plan, 'معاينة خطة حل التعارضات (لم يتغير شيء)')
        if (plan.dups.length || plan.renames.length) {
          t += `\n\n✅ للتنفيذ: *.حل_التعارضات تنفيذ*\n↩️ للتراجع بعده: *.حل_التعارضات تراجع*`
        }
        return sendLong(t, `conflicts-plan-${Date.now()}.txt`)
      }

      if (!plan.dups.length && !plan.renames.length) {
        return sendLong(renderPlan(plan, 'لا يوجد ما يُنفَّذ'), `conflicts-plan-${Date.now()}.txt`)
      }

      const res = applyPlan(plan)
      let t = renderPlan(plan, 'تم تنفيذ حل التعارضات')
      t += `\n\n━━━━━━━━━━━━━━━`
      t += `\n🗑️ نُقل للسلة: ${res.moved} ملف`
      t += `\n✏️ عُدّل: ${res.edited} ملف`
      t += `\n📦 السلة: ${path.relative(ROOT_DIR, res.trashDir)}`
      if (res.failed.length) t += `\n\n⚠️ فشل:\n` + res.failed.slice(0, 6).map(x => `▸ ${x}`).join('\n')
      t += `\n\n🔁 أعد تشغيل البوت لتفعيل الأوامر الجديدة.`
      t += `\n↩️ للتراجع: *.حل_التعارضات تراجع*`
      console.log(`[حل_التعارضات] نُقل ${res.moved} | عُدّل ${res.edited}`)
      return sendLong(t, `conflicts-result-${Date.now()}.txt`)

    } finally {
      global.__fixConflictsBusy = false
    }

  } catch (err) {
    global.__fixConflictsBusy = false
    console.error('[حل_التعارضات] خطأ:', err)
    return reply(`❌ حدث خطأ: ${err.message}`)
  }
}

handler.command = ['حل_التعارضات', 'حل_التعارض', 'fixconflicts']
handler.category = 'owner'
handler.rowner = true

export default handler