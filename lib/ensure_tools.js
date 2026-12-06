/* ═══════════════════════════════════════════════════════════
   🧰 فحص وإصلاح الأدوات عند كل تشغيل (yt-dlp)
   - يعطي الملف صلاحية التنفيذ (تضيع غالباً عند رفع الملفات)
   - يتأكد أنه يعمل على معالج الخادم، وإلا يحمّل النسخة المناسبة
   ═══════════════════════════════════════════════════════════ */
import fs from 'fs'
import path from 'path'
import os from 'os'
import { execFile } from 'child_process'

const BIN = path.join(process.cwd(), 'yt-dlp')

const run = (args) => new Promise((res, rej) =>
  execFile(BIN, args, { timeout: 20000 }, (e, out) => e ? rej(e) : res(String(out).trim())))

const pickName = () => {
  const musl = fs.existsSync('/lib/ld-musl-x86_64.so.1') || fs.existsSync('/lib/ld-musl-aarch64.so.1')
  if (process.platform === 'darwin') return 'yt-dlp_macos'
  if (os.arch() === 'arm64') return musl ? 'yt-dlp_musllinux_aarch64' : 'yt-dlp_linux_aarch64'
  if (os.arch() === 'arm') return 'yt-dlp_linux_armv7l'
  return musl ? 'yt-dlp_musllinux' : 'yt-dlp_linux'
}

async function download() {
  const res = await fetch(`https://github.com/yt-dlp/yt-dlp/releases/latest/download/${pickName()}`, {
    redirect: 'follow', signal: AbortSignal.timeout(240000)
  })
  if (!res.ok) throw new Error('HTTP ' + res.status)
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length < 1e6) throw new Error('ملف غير صالح')
  fs.writeFileSync(BIN, buf)
  fs.chmodSync(BIN, 0o755)
}

export async function ensureTools() {
  try {
    if (fs.existsSync(BIN)) { try { fs.chmodSync(BIN, 0o755) } catch {} }
    try {
      const v = await run(['--version'])
      console.log(`[أدوات] ✅ yt-dlp ${v}`)
      return
    } catch {}
    console.log('[أدوات] ⏳ yt-dlp لا يعمل — جاري تحميل النسخة المناسبة...')
    await download()
    console.log(`[أدوات] ✅ yt-dlp ${await run(['--version'])}`)
  } catch (e) {
    console.log('[أدوات] ❌ تعذّر تجهيز yt-dlp:', e?.message || e)
  }
}
