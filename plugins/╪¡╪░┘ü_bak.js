/* ═══════════════════════════════════════════════════════════
   🗑️ حذف كل ملفات .bak من مجلد البلجنات
   📁 /home/container/plugins/owner/حذف_bak.js
   ✅ للمطور فقط | يقرأ المطورين من settings.js
   الأمر: .حذف_bak
   ═══════════════════════════════════════════════════════════ */

import fs from 'fs'
import path from 'path'
import { pathToFileURL, fileURLToPath } from 'url'

const ROOT_DIR = process.cwd()
const HERE = path.dirname(fileURLToPath(import.meta.url))   // مكان هذا الملف نفسه

/* ═══════════════════════════════════════════
   👑 التحقق من المطور (من settings.js)
   ═══════════════════════════════════════════ */
const getNum = (jid) => {
  if (jid === null || jid === undefined) return null
  const n = String(jid).split('@')[0].split(':')[0].replace(/\D/g, '')
  return n || null
}

function collectNumbers(value, out = new Set(), depth = 0) {
  if (value === null || value === undefined || depth > 4) return out
  if (typeof value === 'string' || typeof value === 'number') {
    const n = getNum(value)
    if (n && n.length >= 5) out.add(n)
    return out
  }
  if (Array.isArray(value)) { value.forEach(v => collectNumbers(v, out, depth + 1)); return out }
  if (typeof value === 'object') {
    let found = false
    for (const k of ['jid', 'lid', 'number', 'id', 'phone', 'num']) {
      if (value[k] !== undefined) { collectNumbers(value[k], out, depth + 1); found = true }
    }
    if (!found) Object.values(value).forEach(v => collectNumbers(v, out, depth + 1))
  }
  return out
}

const OWNER_KEYS = [
  'owner', 'owners', 'ownerNumber', 'ownerNumbers', 'owner_number',
  'developer', 'developers', 'devs', 'dev', 'creator'
]

let settingsOwners = null
async function loadSettingsOwners() {
  if (settingsOwners) return settingsOwners
  const numbers = new Set()
  const dirs = [...new Set([
    ROOT_DIR,
    path.resolve(ROOT_DIR, '..'),
    path.resolve(HERE, '..'),
    path.resolve(HERE, '..', '..'),
    path.resolve(HERE, '..', '..', '..')
  ])]
  for (const dir of dirs) {
    for (const name of ['settings.js', 'settings.mjs', 'config.js', 'config.mjs']) {
      const file = path.join(dir, name)
      if (!fs.existsSync(file)) continue
      try {
        const mod = await import(pathToFileURL(file).href)
        const roots = [mod, mod.default, mod.config, mod.settings, mod.default?.config, mod.default?.settings]
        for (const root of roots) {
          if (!root || typeof root !== 'object') continue
          for (const key of OWNER_KEYS) if (root[key] !== undefined) collectNumbers(root[key], numbers)
        }
      } catch (e) {
        console.error('[حذف_bak] تعذر قراءة', file, e.message)
      }
      if (numbers.size) break
    }
    if (numbers.size) break
  }
  settingsOwners = numbers
  return numbers
}

async function checkOwner(m, ctx = {}) {
  return { ok: ctx.isROwner === true }
}

/* ═══════════════════════════════════════════
   🔍 تحديد مجلدات البلجنات + البحث عن .bak
   ═══════════════════════════════════════════ */
function resolveRoots(ctx) {
  const found = new Set()
  const add = (p) => {
    try {
      if (p && fs.existsSync(p) && fs.statSync(p).isDirectory()) found.add(fs.realpathSync(p))
    } catch {}
  }

  /* 1) من مكان هذا الملف: اصعد حتى تجد مجلداً اسمه plugins */
  let dir = HERE
  for (let i = 0; i < 8; i++) {
    if (path.basename(dir).toLowerCase() === 'plugins') { add(dir); break }
    const up = path.dirname(dir)
    if (up === dir) break
    dir = up
  }

  /* 2) من إعدادات البوت */
  const cp = ctx?.bot?.config?.commandsPath
  if (typeof cp === 'string') add(path.resolve(cp))

  /* 3) المجلد الحالي للعملية */
  add(path.join(ROOT_DIR, 'plugins'))

  /* احذف المجلدات المتداخلة (الداخلية داخل الخارجية) */
  const all = [...found]
  return all.filter(a => !all.some(b => b !== a && a.startsWith(b + path.sep)))
}

function findBakFiles(dir, out = []) {
  let items = []
  try { items = fs.readdirSync(dir) } catch { return out }

  for (const item of items) {
    if (item === 'node_modules' || item === '.git') continue
    const full = path.join(dir, item)
    try {
      const st = fs.statSync(full)
      if (st.isDirectory()) findBakFiles(full, out)
      else if (item.toLowerCase().endsWith('.bak')) out.push({ full, rel: path.relative(ROOT_DIR, full), size: st.size })
    } catch {}
  }
  return out
}

function countJs(dir, n = 0) {
  let items = []
  try { items = fs.readdirSync(dir) } catch { return n }
  for (const item of items) {
    if (item === 'node_modules' || item === '.git') continue
    const full = path.join(dir, item)
    try {
      const st = fs.statSync(full)
      if (st.isDirectory()) n = countJs(full, n)
      else if (item.endsWith('.js')) n++
    } catch {}
  }
  return n
}

const formatSize = (b) =>
  b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`

/* ═══════════════════════════════════════════
   🎯 المعالج
   ═══════════════════════════════════════════ */
const handler = async (m, ctx) => {
  const { conn } = ctx
  const reply = (text) => conn.sendMessage(m.chat, { text }, { quoted: m })

  try {
    const own = await checkOwner(m, ctx)
    if (!own.ok) {
      return reply(`❌ هذا الأمر للمطور فقط.\n🆔 معرّفك: ${(own.ids || []).join(' / ') || m.sender}`)
    }

    const roots = resolveRoots(ctx)
    if (!roots.length) {
      return reply(`⚠️ لم أجد مجلد البلجنات!\n📍 المجلد الحالي للعملية: ${ROOT_DIR}\n📍 مكان هذا الملف: ${HERE}`)
    }

    const byPath = new Map()
    for (const r of roots) for (const f of findBakFiles(r)) byPath.set(f.full, { ...f, rel: path.relative(path.dirname(r), f.full) })
    const files = [...byPath.values()]

    if (!files.length) {
      const where = roots.map(r => `▸ ${r} (${countJs(r)} ملف .js)`).join('\n')
      return reply(`✅ لا توجد أي ملفات .bak.\n\n📂 المجلدات التي فحصتها:\n${where}`)
    }

    let deleted = 0
    let freed = 0
    const failed = []

    for (const f of files) {
      try {
        fs.unlinkSync(f.full)
        deleted++
        freed += f.size
      } catch (e) {
        failed.push(`${f.rel}: ${e.message}`)
      }
    }

    let text = `🗑️ *تم حذف ملفات .bak*\n\n`
    text += `✅ المحذوفة: *${deleted}* من ${files.length}\n`
    text += `💾 المساحة: *${formatSize(freed)}*\n`

    const shown = files.filter(f => !failed.some(x => x.startsWith(f.rel))).slice(0, 15)
    if (shown.length) {
      text += `\n📝 *أمثلة:*\n` + shown.map(f => `▸ ${f.rel}`).join('\n')
      if (deleted > shown.length) text += `\n▸ ... و ${deleted - shown.length} ملف آخر`
    }

    if (failed.length) {
      text += `\n\n⚠️ *تعذّر حذف ${failed.length}:*\n` + failed.slice(0, 5).map(x => `▸ ${x}`).join('\n')
    }

    console.log(`[حذف_bak] حُذف ${deleted} ملف`)
    return reply(text)

  } catch (err) {
    console.error('[حذف_bak] خطأ:', err)
    return reply(`❌ حدث خطأ: ${err.message}`)
  }
}

handler.command = ['حذف_bak', 'حذف_النسخ', 'delbak']
handler.category = 'owner'
handler.rowner = true

export default handler