/* ═══════════════════════════════════════════════════════════
   🍁 KYRILLOS-MD — المطور + صوت عشوائي
   📁 /home/container/plugins/مطور.js
   ✅ هوية شيطانية | مطور عشوائي | صوت عشوائي
   👑 Dev: KYRILLOS-MD
   ═══════════════════════════════════════════════════════════ */

import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys'
import fs from 'fs'
import path from 'path'
import os from 'os'
import ffmpeg from 'fluent-ffmpeg'

/* ═══════════════════════════════════════════
   🍁 الهوية
   ═══════════════════════════════════════════ */
const EMOJI = '🍁'
const BOT_NAME = 'KYRILLOS-MD'
const CHANNEL_LINK = (global.channel || '')
const CHANNEL_JID = (global.channelJid || '')
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD'

/* ═══════════════════════════════════════════
   👑 المطورون
   ═══════════════════════════════════════════ */
const DEVELOPERS = [
  { name: 'KOKO', number: '201500723854' }
]

/* ═══════════════════════════════════════════
   🎙️ الأصوات (عشوائية)
   ═══════════════════════════════════════════ */
const VOICE_URLS = [
  'https://files.catbox.moe/xfp7zp.mp3',
  'https://files.catbox.moe/lhewuu.mp3'
]

/* ═══════════════════════════════════════════
   🖼️ الصور
   ═══════════════════════════════════════════ */
const KYRILLOS_OH_IMAGES = [
  'https://iili.io/onYzzHQ.jpg',
  'https://iili.io/onYxQtt.jpg',
  'https://iili.io/onYxluS.jpg',
  'https://iili.io/onYxqaR.jpg',
  'https://iili.io/onYTzZP.jpg'
]

const getRandomDeveloper = () => DEVELOPERS[Math.floor(Math.random() * DEVELOPERS.length)]
const getRandomImage = () => KYRILLOS_OH_IMAGES[Math.floor(Math.random() * KYRILLOS_OH_IMAGES.length)]
const getRandomVoice = () => VOICE_URLS[Math.floor(Math.random() * VOICE_URLS.length)]

/* ═══════════════════════════════════════════
   🎯 تحويل MP3 → OGG/Opus
   ═══════════════════════════════════════════ */
async function convertToOpus(url) {
  const tmpDir = os.tmpdir()
  const inPath = path.join(tmpDir, `dev_in_${Date.now()}.mp3`)
  const outPath = path.join(tmpDir, `dev_out_${Date.now()}.ogg`)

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
  const dev = getRandomDeveloper()

  try {
    await conn.sendMessage(m.chat, { react: { text: '👑', key: m.key } })

    /* ─── نص المطور ─── */
    const ownerInfo = `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ─── المطور ───
◈ الاسم: ${dev.name}
◈ الرقم: +${dev.number}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`

    /* ─── الصورة ─── */
    const media = await prepareWAMessageMedia(
      { image: { url: getRandomImage() } },
      { upload: conn.waUploadToServer }
    )

    /* ─── الأزرار ─── */
    const buttons = [
      {
        name: 'cta_url',
        buttonParamsJson: JSON.stringify({
          display_text: `👑 تواصل مع ${dev.name}`,
          url: `https://wa.me/${dev.number}`,
          merchant_url: `https://wa.me/${dev.number}`
        })
      },
      {
        name: 'cta_url',
        buttonParamsJson: JSON.stringify({
          display_text: '📢 قناة البوت',
          url: CHANNEL_LINK,
          merchant_url: CHANNEL_LINK
        })
      }
    ]

    /* ─── Interactive Message ─── */
    const interactiveMessage = {
      body: { text: ownerInfo },
      footer: { text: `𖤐 KYRILLOS-MD 𖤐` },
      header: {
        hasMediaAttachment: true,
        imageMessage: media.imageMessage
      },
      nativeFlowMessage: { buttons }
    }

    const msg = generateWAMessageFromContent(
      m.chat,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
          }
        }
      },
      { userJid: conn.user.jid, quoted: m }
    )

    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })

    /* 🎙️ إرسال الصوت العشوائي */
    try {
      const voiceBuffer = await convertToOpus(getRandomVoice())
      await conn.sendMessage(m.chat, {
        audio: voiceBuffer,
        mimetype: 'audio/ogg; codecs=opus',
        ptt: true,
        fileName: 'kyrillos-md.opus'
      }, { quoted: m })
    } catch (voiceErr) {
      console.error('[DEV] فشل الصوت:', voiceErr.message)
    }

  } catch (e) {
    console.error('[KYRILLOS/Developer] Error:', e)

    /* ─── Fallback ─── */
    await conn.sendMessage(m.chat, {
      image: { url: getRandomImage() },
      caption: `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ─── المطور ───
◈ الاسم: ${dev.name}
◈ الرقم: +${dev.number}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
    }, { quoted: m })

    /* 🎙️ محاولة إرسال الصوت حتى في حالة الفشل */
    try {
      const voiceBuffer = await convertToOpus(getRandomVoice())
      await conn.sendMessage(m.chat, {
        audio: voiceBuffer,
        mimetype: 'audio/ogg; codecs=opus',
        ptt: true,
        fileName: 'kyrillos-md.opus'
      }, { quoted: m })
    } catch {}
  }
}

/* ═══════════════════════════════════════════
   📌 الإعدادات
   ═══════════════════════════════════════════ */
handler.help = ['owner', 'creator', 'مطور']
handler.tags = ['main']
handler.command = /^(owner|creator|المطورين|المطور|مطور|مطورك|مطوري|creador)$/i

export default handler