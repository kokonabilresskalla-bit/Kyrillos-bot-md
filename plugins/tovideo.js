/* ═══════════════════════════════════════════════════════════
   🎞️ تحويل الملصق المتحرك إلى فيديو — محلي بالكامل (sharp + ffmpeg)
   📁 /home/container/plugins/tovideo.js
   🎮 الأوامر: .tovideo | .tomp4 | .لفيديو   (بالرد على ملصق)
   ✅ بدون أي مكتبة خارجية أو موقع وسيط
   ═══════════════════════════════════════════════════════════ */

import fs from 'fs'
import path from 'path'
import { execFile } from 'child_process'
import sharp from 'sharp'

const TMP = path.join(process.cwd(), 'tmp')
const run = (args) => new Promise((res, rej) =>
  execFile('ffmpeg', args, { timeout: 60000 }, (e, _o, err) => e ? rej(new Error(String(err || e.message).slice(-300))) : res()))

let handler = async (m, { conn }) => {
  const q = m.quoted
  if (!q || !/webp/.test(q.mimetype || '')) return m.reply('↩️ رد على ملصق متحرك بالأمر.')
  fs.mkdirSync(TMP, { recursive: true })
  const id = Date.now() + '_' + Math.random().toString(36).slice(2, 7)
  const inp = path.join(TMP, `tv_${id}.gif`)
  const out = path.join(TMP, `tv_${id}.mp4`)
  try {
    await m.react?.('⏳')
    const buf = await q.download()
    const meta = await sharp(buf, { animated: true }).metadata()
    const vf = 'scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=lanczos,format=yuv420p'
    if ((meta.pages || 1) > 1) {
      fs.writeFileSync(inp, await sharp(buf, { animated: true }).gif().toBuffer())
      await run(['-y', '-i', inp, '-movflags', '+faststart', '-vf', vf, '-an', out])
    } else {
      /* ملصق ثابت: صورة لمدة 3 ثوانٍ */
      fs.writeFileSync(inp.replace('.gif', '.png'), await sharp(buf).png().toBuffer())
      await run(['-y', '-loop', '1', '-t', '3', '-i', inp.replace('.gif', '.png'), '-movflags', '+faststart', '-vf', vf, '-an', out])
    }
    await conn.sendMessage(m.chat, { video: fs.readFileSync(out), mimetype: 'video/mp4', caption: '> *تم ✅*' }, { quoted: m })
    await m.react?.('✅')
  } catch (e) {
    console.error('[tovideo]', e?.message || e)
    await m.reply('❌ تعذّر التحويل: ' + String(e?.message || e).slice(0, 150))
  } finally {
    for (const f of [inp, inp.replace('.gif', '.png'), out]) { try { fs.unlinkSync(f) } catch {} }
  }
}

handler.help = ['tovideo']
handler.tags = ['tools']
handler.command = /^(tovideo|tovid|tomp4|لفيديو)$/i

export default handler
