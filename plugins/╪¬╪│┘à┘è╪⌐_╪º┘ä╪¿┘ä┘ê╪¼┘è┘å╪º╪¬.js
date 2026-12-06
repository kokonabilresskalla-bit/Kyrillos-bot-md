import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const DIR = './plugins'
const SELF = path.basename(fileURLToPath(import.meta.url))
const AR = /[\u0600-\u06FF]/
const VALID = /^[\p{L}\p{N}_\-]+$/u
const EXT = /\.(js|mjs|cjs)$/i
const MAX_LINES = 60

const AW = '[\\u0600-\\u06FF][\\u0600-\\u06FF_\\-]{1,29}'          // كلمة عربية واحدة (اسم أمر محتمل)
const AW_ONLY = new RegExp(`^${AW}$`)
const AW_ALL = new RegExp(AW, 'g')
const STOP = new Set(['البوت', 'المستخدم', 'الرقم', 'الخطأ', 'خطأ', 'هذا', 'هذه', 'على', 'الى', 'إلى', 'عن', 'من', 'في', 'مع', 'لا', 'نعم', 'تم', 'جاري', 'الان', 'الآن', 'فقط', 'كل'])

/* 🔍 (1) الطريقة الأصلية: handler.command / command: ... */
function extractCommands(src) {
  const mt = src.match(/(?:handler\.command\s*=|\bcommand\s*:)\s*([\s\S]{0,800})/)
  if (!mt) return []
  const rhs = mt[1].trimStart()
  let tokens = []

  if (rhs.startsWith('/')) {
    const end = rhs.indexOf('/', 1)
    let body = rhs.slice(1, end)
    body = body.replace(/^\^/, '').replace(/\$$/, '')
    body = body.replace(/^\(\?:/, '(').replace(/^\(/, '').replace(/\)$/, '')
    tokens = body.split('|')
  } else if (rhs.startsWith('[')) {
    const end = rhs.indexOf(']')
    tokens = [...rhs.slice(0, end).matchAll(/['"`]([^'"`]+)['"`]/g)].map(x => x[1])
  } else {
    const s = rhs.match(/^['"`]([^'"`]+)['"`]/)
    if (s) tokens = [s[1]]
  }

  return tokens
    .map(t => t.trim().replace(/^\./, ''))
    .filter(t => t && VALID.test(t))
}

/* 🎯 الاسم: أول أمر عربي، وإلا أول أمر */
function chooseName(cmds) {
  return cmds.find(c => AR.test(c)) || cmds[0] || null
}

/* ═══════════════════════════════════════════
   🔎 البحث عن أي أمر عربي داخل الكود (للملفات التي لا يوجد فيها handler.command)
   ═══════════════════════════════════════════ */
const good = (w) => {
  w = String(w || '').trim().replace(/^[.!#\/]+/, '')
  return AW_ONLY.test(w) && w.length >= 3 && !STOP.has(w) ? w : null
}
const firstWord = (s) => good(String(s).trim().split(/\s+/)[0])
const quoted = (chunk) => [...String(chunk).matchAll(/['"`]([^'"`\n]{1,200})['"`]/g)].map(x => x[1])

function pickMost(list) {
  if (!list.length) return null
  const count = new Map()
  for (const w of list) count.set(w, (count.get(w) || 0) + 1)
  let best = null, bn = 0
  for (const [w, n] of count) if (n > bn) { best = w; bn = n }   // الأكثر تكراراً، وعند التساوي الأول ظهوراً
  return best
}

function findArabicCommand(src) {
  /* (2) حقول الإعداد: help / alias / commands / name / usage ... */
  let c = []
  for (const m of src.matchAll(/\b(?:help|commands?|cmds?|aliases|alias|name|usage|example|tags)\s*[:=]\s*(\[[^\]]{0,600}\]|['"`][^'"`\n]{0,200}['"`])/g))
    for (const q of quoted(m[1])) { const w = firstWord(q); if (w) c.push(w) }
  let w = pickMost(c); if (w) return { name: w, how: 'حقول الإعداد' }

  /* (3) داخل الكود: case / مقارنة بالأمر / includes / startsWith / usedPrefix + */
  c = []
  const grab = (re, group = 1, fn = (x) => good(x)) => { for (const m of src.matchAll(re)) { const v = fn(m[group]); if (v) c.push(v) } }
  grab(/case\s+['"`]\.?([^'"`\n]+)['"`]\s*:/g)
  grab(/\b(?:command|cmd|args?\[0\]|text|m\.text|body)\s*(?:===?|!==?)\s*['"`]\.?([^'"`\n]+)['"`]/g, 1, firstWord)
  grab(/(?:startsWith|test|includes|indexOf)\(\s*(?:usedPrefix\s*\+\s*)?['"`]\.?([^'"`\n]+)['"`]/g, 1, firstWord)
  grab(/usedPrefix\s*\+\s*['"`]([^'"`\n]+)['"`]/g, 1, firstWord)
  for (const m of src.matchAll(/\[([^\]\n]{0,400})\]\s*\.includes\(\s*(?:command|cmd)/g))
    for (const q of quoted(m[1])) { const v = firstWord(q); if (v) c.push(v) }
  grab(/['"`]\.([\u0600-\u06FF][\u0600-\u06FF_\-]{1,29})['"`]/g)          // '.عربي'
  /* تعبير نمطي فيه كلمات عربية: /^(تنصيب|حمل)/ */
  for (const m of src.matchAll(/(?<![\w)\]'"`])\/(?![\/*])((?:\\.|[^\/\n\\])*[\u0600-\u06FF](?:\\.|[^\/\n\\])*)\/[gimsuy]*/g))
    for (const x of m[1].match(AW_ALL) || []) { const v = good(x); if (v) c.push(v) }
  w = pickMost(c); if (w) return { name: w, how: 'داخل الكود' }

  /* (4) أي ".كلمة_عربية" مذكورة في أي مكان (تعليق / شرح استخدام) */
  c = []
  for (const m of src.matchAll(/(?<![\w\u0600-\u06FF])[.!]([\u0600-\u06FF][\u0600-\u06FF_\-]{1,29})/g)) { const v = good(m[1]); if (v) c.push(v) }
  w = pickMost(c); if (w) return { name: w, how: 'مذكور في النص' }
  return null
}

/* 📁 يجمع كل ملفات البلوجينات (مع المجلدات الداخلية) */
function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f)
    const st = fs.statSync(p)
    if (st.isDirectory()) walk(p, out)
    else if (EXT.test(f)) out.push(p)
  }
  return out
}

let handler = async (m, { conn, text }) => {
  const apply = /تنفيذ|apply|run/i.test(String(text || ''))

  let files
  try { files = walk(DIR) } catch (e) { return m.reply('❌ ما قدرت أقرأ مجلد plugins: ' + e.message) }

  const srcs = new Map()
  for (const f of files) { try { srcs.set(f, fs.readFileSync(f, 'utf8')) } catch { /* */ } }
  const referenced = (file, base) => {
    for (const [f, s] of srcs) if (f !== file && s.includes(base)) return true
    return false
  }

  const taken = new Set(files.map(f => path.resolve(f)))
  const done = []
  const skippedAr = []
  const noCmd = []
  const refSkipped = []
  const errors = []

  for (const file of files) {
    const base = path.basename(file)
    const name = base.replace(EXT, '')
    const ext = path.extname(base)

    if (base === SELF) continue
    if (AR.test(name)) { skippedAr.push(base); continue }   // عربي: لا يُلمس

    const src = srcs.get(file)
    if (src === undefined) { errors.push(base); continue }

    let target = chooseName(extractCommands(src))
    let how = ''
    if (!target) {
      const found = findArabicCommand(src)          // بحث أعمق عن أي أمر عربي داخل الكود
      if (found) { target = found.name; how = ` (${found.how})` }
    }
    if (!target) { noCmd.push(base); continue }
    if (target === name) continue

    if (referenced(file, base)) { refSkipped.push(`${base} ← ${target}`); continue }   // ملف آخر يستورده بهذا الاسم

    // تفادي التعارض مع اسم موجود
    let finalName = target
    let i = 2
    while (taken.has(path.resolve(path.dirname(file), finalName + ext))) {
      finalName = `${target}_${i++}`
    }
    const dest = path.join(path.dirname(file), finalName + ext)

    try {
      if (apply) {
        fs.renameSync(file, dest)
        taken.delete(path.resolve(file))
      }
      taken.add(path.resolve(dest))
      done.push(`${base} ⟵ ${finalName + ext}${how}`)
    } catch (e) {
      errors.push(`${base}: ${e.message}`)
    }
  }

  const lines = []
  lines.push(apply ? '✅ *تم تغيير الأسماء*' : '👀 *معاينة فقط (ما تغيّر شي)*')
  lines.push(`🔄 ${apply ? 'تغيّر' : 'سيتغيّر'}: ${done.length}`)
  lines.push(`🔒 عربي ما لُمس: ${skippedAr.length}`)
  lines.push(`❓ بلا أمر عربي واضح: ${noCmd.length}`)
  if (refSkipped.length) lines.push(`🔗 مُستورد من ملف آخر (تُرك): ${refSkipped.length}`)
  if (errors.length) lines.push(`⚠️ أخطاء: ${errors.length}`)

  if (done.length) {
    lines.push('', ...done.slice(0, MAX_LINES))
    if (done.length > MAX_LINES) lines.push(`… و ${done.length - MAX_LINES} أخرى`)
  }
  if (refSkipped.length) {
    lines.push('', '🔗 *تُركت لأن ملفاً آخر يشير لاسمها:*', ...refSkipped.slice(0, 15))
  }
  if (noCmd.length) {
    lines.push('', '❓ *بلا أمر عربي:*', ...noCmd.slice(0, 20))
  }
  if (errors.length) {
    lines.push('', '⚠️ *أخطاء:*', ...errors.slice(0, 10))
  }
  if (!apply && done.length) {
    lines.push('', 'للتنفيذ اكتب: *.تسمية_البلوجينات تنفيذ*')
  }
  if (apply && done.length) {
    lines.push('', '🔁 أعد تشغيل البوت لتفعيل الأسماء الجديدة.')
  }

  return m.reply(lines.join('\n'))
}

handler.help = ['تسمية_البلوجينات']
handler.tags = ['owner']
handler.command = /^(تسمية_البلوجينات|ترتيب_البلوجينات|renameplugins)$/i
handler.rowner = true

export default handler