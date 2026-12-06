/* ═══════════════════════════════════════════════════════════
   🍁 KYRILLOS-MD — الرد بفيديو دائري (أمر .بوت_فيديو / .يا بوت)
   📁 /home/container/plugins/voice-reply.js
   ✅ يجلب فيديو عشوائي من القائمة، ويتخطى الروابط الميتة تلقائياً
   ✅ يرسله كفيديو دائري (PTV) مقصوص مربعاً
   👑 Dev: KYRILLOS-MD
   ═══════════════════════════════════════════════════════════ */

import fs from 'fs'
import path from 'path'
import os from 'os'
import { spawn } from 'child_process'

/* ═══════════════════════════════════════════
   🍁 الهوية والإعدادات
   ═══════════════════════════════════════════ */
const BOT_NAME = 'KYRILLOS-MD'
const MAX_TRIES = 8          // عدد الروابط المجرّبة في كل مرة قبل الاستسلام
const MAX_MB = 25            // أقصى حجم للفيديو المحمّل
const TIMEOUT = 20000        // مهلة تحميل كل رابط (مللي ثانية)
const COOLDOWN = 4000        // مهلة بين رد وآخر في نفس الدردشة
const CIRCLE = true          // true = قص الفيديو مربعاً (يظهر دائرياً جيداً)

/* ═══════════════════════════════════════════
   🎬 الفيديوهات (من ملف اديت)
   ═══════════════════════════════════════════ */
const VIDEOS = [
  'https://telegra.ph/file/d6269a1f7f2bf94a406df.mp4',
  'https://telegra.ph/file/8034305ce5330ebc11a99.mp4',
  'https://telegra.ph/file/5c70fbac268fb54ff847e.mp4',
  'https://telegra.ph/file/f2a6bec5b7635364d6768.mp4',
  'https://telegra.ph/file/d7f5799da8e64b9aff5aa.mp4',
  'https://telegra.ph/file/261100ff5fe590b08e35d.mp4',
  'https://telegra.ph/file/6214d68e0da156ef8e54a.mp4',
  'https://telegra.ph/file/960bece94cac521c5fd68.mp4',
  'https://telegra.ph/file/759c10b0e0a1605ae9716.mp4',
  'https://telegra.ph/file/1d4d8d50e19929f4870f6.mp4',
  'https://telegra.ph/file/07941ba2e117fea621e5d.mp4',
  'https://telegra.ph/file/5fb988f765cd747cde120.mp4',
  'https://telegra.ph/file/5ddb8eec9a8d4883dde9c.mp4',
  'https://telegra.ph/file/bc4cafca3f25376e7cb2e.mp4',
  'https://telegra.ph/file/2243a5e4d437536f7dc8b.mp4',
  'https://telegra.ph/file/65ffa16e5eaee2715e713.mp4',
  'https://telegra.ph/file/d1ae62ec93fdfbfb44f11.mp4',
  'https://telegra.ph/file/539d50387958f5d58e76c.mp4',
  'https://telegra.ph/file/aa6c00ce3e0e07d6775dd.mp4',
  'https://telegra.ph/file/6a8818cad48e79495390a.mp4',
  'https://telegra.ph/file/141b6f6cda402a8de3c3e.mp4',
  'https://telegra.ph/file/1180e55bd2cf29924c8d2.mp4',
  'https://telegra.ph/file/38bde47b6402f2bfb06aa.mp4',
  'https://telegra.ph/file/32344686758198df923a1.mp4',
  'https://telegra.ph/file/38bc86129afa59776ec41.mp4',
  'https://telegra.ph/file/db3c8672cde1ca5e6552a.mp4',
  'https://telegra.ph/file/830101289dc6bd39811bb.mp4',
  'https://telegra.ph/file/822c53d16b73d2dde32d3.mp4',
  'https://telegra.ph/file/886982e1eebd12cd53395.mp4',
  'https://telegra.ph/file/7d2cdc5219bf3a551aa63.mp4',
  'https://telegra.ph/file/0ac041f0b5a3afc29e017.mp4',
  'https://telegra.ph/file/ea5e5e24b7fb66974473d.mp4',
  'https://telegra.ph/file/92c7e1232a8bf6363e4f9.mp4',
  'https://telegra.ph/file/961d4145ccc3e7f1c01ad.mp4',
  'https://telegra.ph/file/7678a0f51d614c4c16f13.mp4',
  'https://telegra.ph/file/0bd52734057a8a8edb95e.mp4',
  'https://telegra.ph/file/02ca204f4e6a35f857574.mp4',
  'https://telegra.ph/file/fdee2c0ae99a871c879f2.mp4',
  'https://telegra.ph/file/c390eb0c4663ec4c58e9f.mp4',
  'https://telegra.ph/file/e53d1ca92142e93a9d3b8.mp4',
  'https://telegra.ph/file/0584a114a36c10db6a611.mp4',
  'https://telegra.ph/file/6b04390e25c21b28b482c.mp4',
  'https://telegra.ph/file/de7eda58ae3b945410c19.mp4',
  'https://telegra.ph/file/8be0819b1a9ccafd74653.mp4',
  'https://telegra.ph/file/3affb77764c72e541c9c7.mp4',
  'https://telegra.ph/file/75299bee060e8342daf3c.mp4',
  'https://telegra.ph/file/a64a814e561242128d11e.mp4',
  'https://telegra.ph/file/28db308ee36082e5bb9fd.mp4',
  'https://telegra.ph/file/540faab16cbdcb568b241.mp4',
  'https://telegra.ph/file/77d4d5e03015da8411f71.mp4',
  'https://telegra.ph/file/cc672124f0b8afe2dd020.mp4',
  'https://telegra.ph/file/638a8885025af228f6de6.mp4',
  'https://telegra.ph/file/e108c60492a2dc2b9d48f.mp4',
  'https://telegra.ph/file/2105fb2cbfee931204e12.mp4',
  'https://telegra.ph/file/af4397b8abac12bd81c76.mp4',
  'https://telegra.ph/file/703dc161569560d4b9533.mp4',
  'https://telegra.ph/file/381cbc23153d4a979300c.mp4',
  'https://telegra.ph/file/6fa34083e9d0605de39ca.mp4',
  'https://telegra.ph/file/f5fa34862faba7c29875a.mp4',
  'https://telegra.ph/file/9419ab2ddbb1f62193e3f.mp4',
  'https://telegra.ph/file/5d3493f1eaff7e69d578d.mp4',
  'https://telegra.ph/file/a821c3b25bbfa406a4da0.mp4',
  'https://telegra.ph/file/9d33ae0a2830d03c820c2.mp4',
  'https://telegra.ph/file/a8cb1c29be302dc938dbe.mp4',
  'https://telegra.ph/file/a907cc16f4ae28171d0dd.mp4',
  'https://telegra.ph/file/f3ac58e739933a6c3654e.mp4',
  'https://telegra.ph/file/c5e36f2a11976f3c9b1f9.mp4'
]

const dead = new Set()          // روابط تأكد أنها ميتة (تُتخطى)
const lastUse = new Map()       // chat -> آخر استعمال

/* ═══════════════════════════════════════════
   🧰 أدوات
   ═══════════════════════════════════════════ */
const isMp4 = (b) => b.length > 12 && b.slice(4, 8).toString('latin1') === 'ftyp'

async function download(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(TIMEOUT)
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const len = Number(res.headers.get('content-length') || 0)
  if (len > MAX_MB * 1048576) throw new Error('الملف كبير جداً')
  const buf = Buffer.from(await res.arrayBuffer())
  if (!isMp4(buf)) throw new Error('الرابط ليس فيديو mp4')
  return buf
}

/* ✂️ قص مربع + حد أقصى 60 ثانية (مناسب للفيديو الدائري) */
function toSquare(buffer) {
  return new Promise((resolve, reject) => {
    const id = Date.now() + '_' + Math.random().toString(36).slice(2, 7)
    const inp = path.join(os.tmpdir(), `ptv_in_${id}.mp4`)
    const out = path.join(os.tmpdir(), `ptv_out_${id}.mp4`)
    fs.writeFileSync(inp, buffer)
    const clean = () => { for (const f of [inp, out]) try { fs.unlinkSync(f) } catch {} }

    const ff = spawn('ffmpeg', [
      '-y', '-i', inp, '-t', '60',
      '-vf', "crop='min(iw,ih)':'min(iw,ih)',scale=480:480",
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '96k',
      '-movflags', '+faststart',
      out
    ], { stdio: 'ignore' })

    ff.on('error', (e) => { clean(); reject(e) })
    ff.on('close', (code) => {
      try {
        if (code === 0 && fs.existsSync(out)) {
          const b = fs.readFileSync(out)
          clean()
          resolve(b)
        } else { clean(); reject(new Error('ffmpeg code ' + code)) }
      } catch (e) { clean(); reject(e) }
    })
  })
}

/* 🎲 يجرّب روابط عشوائية حتى يجد واحداً يعمل */
async function getVideo() {
  let pool = VIDEOS.filter(u => !dead.has(u))
  if (!pool.length) { dead.clear(); pool = [...VIDEOS] }

  // خلط عشوائي
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]]
  }

  for (const url of pool.slice(0, MAX_TRIES)) {
    try {
      const buf = await download(url)
      return { url, buffer: buf }
    } catch (e) {
      dead.add(url)
      console.error('[PTV] رابط ميت:', url, '|', e.message)
    }
  }
  return null
}

/* ═══════════════════════════════════════════
   🎯 المعالج
   ═══════════════════════════════════════════ */
let handler = async (m, { conn }) => {
  try {
    /* 🛡️ تحقق من الحظر */
    if (m.isGroup) {
      const chat = global.db?.data?.chats?.[m.chat]
      if (chat?.isBanned) return true
    }

    /* ⏱️ مهلة لمنع التكرار */
    const now = Date.now()
    if (now - (lastUse.get(m.chat) || 0) < COOLDOWN) return true
    lastUse.set(m.chat, now)

    const picked = await getVideo()
    if (!picked) throw new Error('لا يوجد أي رابط فيديو يعمل')

    let video = picked.buffer
    if (CIRCLE) {
      try { video = await toSquare(video) }
      catch (e) { console.error('[PTV] ffmpeg:', e.message) }   // نرسل الأصلي إن فشل القص
    }

    await conn.sendMessage(m.chat, {
      video,
      mimetype: 'video/mp4',
      ptv: true
    }, { quoted: m })

    return true

  } catch (err) {
    console.error('[PTV] فشل:', err.message)
    await conn.reply(m.chat, buildError(), m)
    return true
  }
}

function buildError() {
  return `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
❌ تعذّر إرسال الفيديو
◈ حاول مرة أخرى لاحقاً
🍁 ═══════════ 🍁`
}

/* ═══════════════════════════════════════════
   📌 الإعدادات
   ═══════════════════════════════════════════ */
handler.command = /^(بوت_فيديو|يا بوت|يا_بوت)$/i
handler.tags = ['general']

export default handler