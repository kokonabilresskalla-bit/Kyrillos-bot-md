/* ═══════════════════════════════════════════════════════════
   🃏 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — الرد الصوتي
   📁 /home/container/plugins/voice-reply.js
   ✅ أمر: .تست_صوت  (مش بيرد تلقائي على كلام الشات)
   ✅ تحويل تلقائي MP3 → Opus
   👑 Dev: كيرا كوكو
   ═══════════════════════════════════════════════════════════ */

import fs from 'fs'
import path from 'path'
import os from 'os'
import ffmpeg from 'fluent-ffmpeg'

/* ═══════════════════════════════════════════
   🎙️ رابط الملف الصوتي (MP3)
   ═══════════════════════════════════════════ */
const VOICE_URL = 'https://files.catbox.moe/lhewuu.mp3'

/* ═══════════════════════════════════════════
   🃏 الهوية
   ═══════════════════════════════════════════ */
const BOT_NAME = 'KYRILLOS-MD'

/* ═══════════════════════════════════════════
   🎯 تحويل MP3 → OGG/Opus
   ═══════════════════════════════════════════ */
async function convertToOpus(url) {
  const tmpDir = os.tmpdir()
  const inPath = path.join(tmpDir, `voice_in_${Date.now()}.mp3`)
  const outPath = path.join(tmpDir, `voice_out_${Date.now()}.ogg`)

  const res = await fetch(url)
  if (!res.ok) throw new Error(`فشل تحميل الصوت: HTTP ${res.status}`)
  const buffer = Buffer.from(await res.arrayBuffer())
  fs.writeFileSync(inPath, buffer)

  await new Promise((resolve, reject) => {
    ffmpeg(inPath)
      .audioCodec('libopus')
      .audioChannels(1)
      .audioBitrate('48k')
      .audioFrequency(48000)
      .format('ogg')
      .on('end', resolve)
      .on('error', reject)
      .save(outPath)
  })

  const outBuffer = fs.readFileSync(outPath)

  try { fs.unlinkSync(inPath) } catch {}
  try { fs.unlinkSync(outPath) } catch {}

  return outBuffer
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

    /* 🎙️ تحويل ثم إرسال */
    const opusBuffer = await convertToOpus(VOICE_URL)

    await conn.sendMessage(m.chat, {
      audio: opusBuffer,
      mimetype: 'audio/ogg; codecs=opus',
      ptt: true,
      fileName: 'kyrillos-md.opus'
    }, { quoted: m })

    return true

  } catch (err) {
    console.error('[VOICE] فشل:', err.message)
    await conn.reply(m.chat, buildError(), m)
    return true
  }
}

function buildError() {
  return `𖤐 ═══════════ 𖤐
⛧ ${BOT_NAME} ⛧
𖤐 ═══════════ 𖤐
❌ فـشـل إرسـال الـصـوت
◈ حاول مرة أخرى لاحقاً
𖤐 ═══════════ 𖤐
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐆𝐀𝐌𝐄𝐒 👑`
}

/* ═══════════════════════════════════════════
   📌 الإعدادات
   ═══════════════════════════════════════════ */
handler.command = /^(تست_صوت|صوتي)$/i
handler.tags = ['general']

export default handler