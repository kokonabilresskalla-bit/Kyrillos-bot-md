/* ═══════════════════════════════════════════════════════════
   🍁 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — تحميل من يوتيوب (SaveNow)
   📁 /home/container/plugins/اغنية.js
   ✅ صوت + فيديو | أوامر: اغنية | بدون مسافات فارغة
   ═══════════════════════════════════════════════════════════ */

import fetch from 'node-fetch'
import { join } from 'path'
import { tmpdir } from 'os'
import { createWriteStream, unlinkSync, statSync } from 'fs'
import { pipeline } from 'stream/promises'

/* ═══════════════════════════════════════════
   🍁 الهوية القديمة
   ═══════════════════════════════════════════ */
const BOT_NAME = 'KYRILLOS-MD'
const CHANNEL_JID = (global.channelJid || '')
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD'
const CHANNEL_LINK = (global.channel || '')

/* ═══════════════════════════════════════════
   📥 تحميل من SaveNow
   ═══════════════════════════════════════════ */
async function downloadFromSaveNow(url, quality) {
    const isAudio = quality === 'mp3'
    const format = isAudio ? 'mp3' : quality

    const initRes = await fetch(
        `https://p.savenow.to/ajax/download.php?format=${format}&url=${encodeURIComponent(url)}&add_info=1`,
        {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                Referer: 'https://savenow.to/',
                Origin: 'https://savenow.to'
            },
            timeout: 30000
        }
    )
    const initJson = await initRes.json()
    console.log('[YTDL] savenow init:', JSON.stringify(initJson).slice(0, 200))

    const jobId = initJson?.id
    if (!jobId) throw new Error('فشل بدء التحميل من SaveNow')

    let downloadUrl = null
    const maxTries = isAudio ? 30 : 60
    for (let i = 0; i < maxTries; i++) {
        await new Promise(r => setTimeout(r, 3000))

        const progRes = await fetch(
            `https://p.savenow.to/ajax/progress?id=${jobId}`,
            {
                headers: {
                    'User-Agent': 'Mozilla/5.0',
                    Referer: 'https://savenow.to/'
                },
                timeout: 15000
            }
        )
        const progJson = await progRes.json()
        console.log('[YTDL] progress:', progJson?.progress, progJson?.text)

        if (progJson?.success === 1 && progJson?.download_url) {
            downloadUrl = progJson.download_url
            break
        }
        if (progJson?.error) throw new Error('فشل SaveNow: ' + progJson?.error)
    }

    if (!downloadUrl) throw new Error(`انتهى الوقت بعد ${maxTries * 3} ثانية — جرب جودة أقل`)
    return downloadUrl
}

/* ═══════════════════════════════════════════
   🎯 المعالج الرئيسي
   ═══════════════════════════════════════════ */
let handler = async (m, { conn, args }) => {

    /* عرض المساعدة */
    if (!args[0]) {
        const helpText = `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
🎵 تحميل من يوتيوب
🍁 ═══════════ 🍁
📌 الاستخدام:
◈ .اغنية3 mp3 <رابط>
◈ .اغنية3 360 <رابط>
◈ .اغنية3 720 <رابط>
◈ .اغنية3 1080 <رابط>
🍁 ═══════════ 🍁
📝 مثال:
◈ .اغنية3 mp3 https://youtu.be/xxx
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`

        return m.reply(helpText)
    }

    const quality = args[0]
    const url = args.slice(1).join(' ')

    if (!url || (!url.includes('youtube') && !url.includes('youtu.be'))) {
        return m.reply(`🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
❌ رابط غير صالح
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`)
    }

    const isAudio = quality === 'mp3'

    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})

    await m.reply(`🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
⏳ جاري تحميل ${isAudio ? 'الصوت' : 'الفيديو ' + quality + 'p'}...
◈ المصدر: SaveNow
🍁 ═══════════ 🍁`)

    const ts = Date.now()
    const ext = isAudio ? 'mp3' : 'mp4'
    const outPath = join(tmpdir(), `yt_${ts}.${ext}`)

    try {
        const downloadUrl = await downloadFromSaveNow(url, quality)
        console.log('[YTDL] download url:', downloadUrl)

        const dlRes = await fetch(downloadUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0' },
            timeout: 120000
        })
        if (!dlRes.ok) throw new Error(`فشل التحميل: ${dlRes.status}`)

        await pipeline(dlRes.body, createWriteStream(outPath))

        const size = statSync(outPath).size
        console.log('[YTDL] file size:', size)
        if (size < 1000) throw new Error('الملف صغير جداً')

        const sizeMB = (size / (1024 * 1024)).toFixed(2)

        if (isAudio) {
            await conn.sendMessage(m.chat, {
                audio: { url: outPath },
                mimetype: 'audio/mpeg',
                ptt: false
            }, { quoted: m })

            await conn.sendMessage(m.chat, {
                text: `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
✅ تم التحميل بنجاح
◈ الحجم: ${sizeMB} MB
◈ الجودة: صوت MP3
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
            }, { quoted: m })

        } else {
            if (parseFloat(sizeMB) > 99) {
                await conn.sendMessage(m.chat, {
                    document: { url: outPath },
                    mimetype: 'video/mp4',
                    fileName: `youtube_${quality}p.mp4`,
                    caption: `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
✅ تم التحميل بنجاح
◈ الحجم: ${sizeMB} MB
◈ الجودة: ${quality}p
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
                }, { quoted: m })
            } else {
                await conn.sendMessage(m.chat, {
                    video: { url: outPath },
                    mimetype: 'video/mp4',
                    caption: `🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
✅ تم التحميل بنجاح
◈ الحجم: ${sizeMB} MB
◈ الجودة: ${quality}p
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`
                }, { quoted: m })
            }
        }

        await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})

    } catch (err) {
        console.error('[YTDL] error:', err.message)
        await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})

        m.reply(`🍁 ═══════════ 🍁
⛧ ${BOT_NAME} ⛧
🍁 ═══════════ 🍁
❌ فشل التحميل
◈ ${err.message}
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`)

    } finally {
        try { unlinkSync(outPath) } catch {}
    }
}

/* ═══════════════════════════════════════════
   📌 الإعدادات
   ═══════════════════════════════════════════ */
handler.help = ['اغنية3']
handler.tags = ['downloader']
handler.command = /^(اغنية3|اغنيه2|ytv-dl|savenow)$/i

export default handler