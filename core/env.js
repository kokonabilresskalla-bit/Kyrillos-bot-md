// يحمّل ملف .env (بدون أي مكتبة) قبل أي شيء آخر. القيم الموجودة في بيئة السيرفر لها الأولوية.
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
for (const file of [path.join(process.cwd(), '.env'), path.join(root, '.env')]) {
  try {
    if (!fs.existsSync(file)) continue
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
      if (!m || line.trim().startsWith('#')) continue
      let v = m[2]
      if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1)
      if (v !== '' && process.env[m[1]] === undefined) process.env[m[1]] = v
    }
    break
  } catch {}
}
