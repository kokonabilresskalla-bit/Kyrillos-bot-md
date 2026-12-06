// plugins/instagram.js
// ✧ KYRILLOS-MD - Instagram Downloader 📸
// ✅ إصلاح "الفيديو يظهر فارغًا": فحص ffmpeg (مطلوب لدمج الصوت/الفيديو ولصورة المعاينة)،
//    تبديل صيغة التحميل تلقائيًا بلا حاجة دمج إن كان ffmpeg غير مثبت،
//    والتحقق من الحجم ثم إرسال الملف كـ stream لتقليل استهلاك الذاكرة.

import { execFile } from 'child_process'
import { promisify } from 'util'
import { join } from 'path'
import { tmpdir } from 'os'
import { existsSync, unlinkSync, statSync, chmodSync, writeFileSync, createReadStream, createWriteStream } from 'fs'
import os from 'os'
import { randomUUID } from 'crypto'
import { Readable } from 'stream'
import { pipeline } from 'stream/promises'
import { extractMediaUrl, isSupportedMediaSource } from '../core/download_providers.js'

const execFileAsync = promisify(execFile)

let ytDlpPath = null
let isInstalling = false
let installPromise = null
let ffmpegChecked = false
let ffmpegAvailable = false

function getPlatform() {
    const arch = os.arch()
    const platform = os.platform()

    const archMap = {
        'x64': 'amd64', 'x86_64': 'amd64', 'amd64': 'amd64',
        'arm64': 'arm64', 'aarch64': 'arm64',
        'armv7l': 'armv7l', 'armv6l': 'armv6l',
        'i386': 'i386', 'i686': 'i386', 'x86': 'i386'
    }

    return {
        arch: archMap[arch] || 'amd64',
        platform: platform === 'win32' ? 'windows' : platform === 'darwin' ? 'macos' : 'linux'
    }
}

async function checkFfmpeg() {
    if (ffmpegChecked) return ffmpegAvailable
    ffmpegChecked = true
    try {
        await execFileAsync('ffmpeg', ['-version'], { timeout: 5000 })
        ffmpegAvailable = true
    } catch {
        ffmpegAvailable = false
    }
    return ffmpegAvailable
}

async function autoInstallYTDLP(conn, chat) {
    if (isInstalling && installPromise) return installPromise

    const { arch, platform } = getPlatform()
    const outputPath = join(process.cwd(), platform === 'windows' ? 'yt-dlp.exe' : 'yt-dlp')

    if (existsSync(outputPath)) {
        try {
            await execFileAsync(outputPath, ['--version'], { timeout: 5000 })
            return outputPath
        } catch {}
    }

    isInstalling = true

    installPromise = (async () => {
        try {
            await conn.sendMessage(chat, {
                text: '📦 *KYRILLOS-MD: "المكتبة مش موجودة، جاري التحميل..."*\n\n⏳ *يرجى الانتظار...*'
            })

            try {
                await conn.sendMessage(chat, {
                    text: `📥 *007 تحمل المكتبة...*\n\n🖥️ *النظام:* ${platform}\n🔧 *المعالج:* ${arch}\n📡 *جاري التحميل من GitHub...*`
                })

                const urls = {
                    linux: {
                        amd64: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux',
                        arm64: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_aarch64',
                        armv7l: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_armv7l'
                    },
                    macos: { default: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos' },
                    windows: { default: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe' }
                }

                const url = urls[platform]?.[arch] || urls[platform]?.default ||
                           `https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp${platform === 'windows' ? '.exe' : ''}`

                try { if (existsSync(outputPath)) unlinkSync(outputPath) } catch {}

                const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(120000) })
                if (!response.ok) throw new Error(`GitHub HTTP ${response.status}`)
                const binary = Buffer.from(await response.arrayBuffer())
                if (binary.length < 1_000_000) throw new Error('ملف yt-dlp الذي تم تنزيله غير مكتمل')
                writeFileSync(outputPath, binary)
                if (existsSync(outputPath)) {
                    if (platform !== 'windows') chmodSync(outputPath, 0o755)
                    const size = (statSync(outputPath).size / 1048576).toFixed(2)

                    await conn.sendMessage(chat, {
                        text: `✅ *KYRILLOS-MD: "تم تحميل المكتبة!"*\n\n📦 *الحجم:* ${size} MB\n🔧 *المعالج:* ${arch}\n\n⚡ *جاري التحميل...*`
                    })
                    return outputPath
                }
            } catch {}
        } catch {}

        return null
    })().finally(() => {
        isInstalling = false
    })

    return installPromise
}

// يعيد ترميز الفيديو إلى H.264 + AAC + faststart مضمونة التشغيل على واتساب،
// بغض النظر عن ترميز المصدر الأصلي (VP9/AV1/HEVC... إلخ قد لا تعمل على أجهزة كثيرة)
async function transcodeForWhatsApp(rawPath, finalPath) {
    await execFileAsync('ffmpeg', [
        '-y', '-i', rawPath,
        '-vf', "scale='min(1280,iw)':-2",
        '-c:v', 'libx264', '-profile:v', 'main', '-level', '3.1',
        '-preset', process.env.FFMPEG_PRESET || 'ultrafast',
        '-crf', process.env.FFMPEG_CRF || '25',
        '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k',
        '-movflags', '+faststart', finalPath
    ], { timeout: 180000, maxBuffer: 2 * 1024 * 1024 })

    if (!existsSync(finalPath)) throw new Error('فشل إعادة الترميز (ffmpeg لم ينتج ملفًا)')
    const size = statSync(finalPath).size
    if (size < 10 * 1024) {
        try { unlinkSync(finalPath) } catch {}
        throw new Error('ناتج إعادة الترميز صغير جدًا ليكون فيديو حقيقي')
    }
    return finalPath
}

async function downloadInstagramFromApis(url, rawPath) {
    const providers = [
        `https://api-aswin-sparky.koyeb.app/api/downloader/instagram?url=${encodeURIComponent(url)}`,
        `https://api.siputzx.my.id/api/d/igdl?url=${encodeURIComponent(url)}`
    ]
    for (const endpoint of providers) {
        try {
            const apiResponse = await fetch(endpoint, {
                headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 KYRILLOS-MD' },
                signal: AbortSignal.timeout(15000)
            })
            if (!apiResponse.ok) continue
            const data = await apiResponse.json()
            const mediaUrl = extractMediaUrl(data)
            if (!mediaUrl) continue
            const mediaResponse = await fetch(mediaUrl, {
                headers: { 'user-agent': 'Mozilla/5.0' },
                redirect: 'follow',
                signal: AbortSignal.timeout(90000)
            })
            if (!mediaResponse.ok || !mediaResponse.body) continue
            const contentType = (mediaResponse.headers.get('content-type') || '').toLowerCase()
            if (contentType.includes('text/html') || contentType.includes('application/json')) continue
            const length = Number(mediaResponse.headers.get('content-length') || 0)
            if (length > 250 * 1024 * 1024) continue
            await pipeline(Readable.fromWeb(mediaResponse.body), createWriteStream(rawPath))
            if (existsSync(rawPath) && statSync(rawPath).size > 10 * 1024) return true
        } catch (error) {
            try { if (existsSync(rawPath)) unlinkSync(rawPath) } catch {}
            console.warn('[IG-DL] provider failed:', new URL(endpoint).hostname, error?.message || error)
        }
    }
    return false
}

async function downloadInstagram(url, rawPath, finalPath, conn, chat) {
    const hasFfmpeg = await checkFfmpeg()
    if (!hasFfmpeg) throw new Error('ffmpeg غير مثبت على السيرفر، وهو مطلوب لضمان تشغيل الفيديو على واتساب')

    // Try two no-key public API providers first, then yt-dlp as a general fallback.
    let downloaded = await downloadInstagramFromApis(url, rawPath)
    if (!downloaded) {
        let bin = ytDlpPath
        if (!bin) {
            bin = await autoInstallYTDLP(conn, chat)
            if (!bin) throw new Error('تعذّر الوصول إلى مزوّدي API ولم يتوفر yt-dlp')
            ytDlpPath = bin
        }
        await execFileAsync(bin, [
            url, '-o', rawPath, '-f', 'bestvideo+bestaudio/best',
            '--merge-output-format', 'mp4', '--no-playlist', '--no-warnings'
        ], { timeout: 180000, maxBuffer: 2 * 1024 * 1024, windowsHide: true })
    }

    if (!existsSync(rawPath)) throw new Error('الملف مش موجود بعد التحميل')

    const size = statSync(rawPath).size
    if (size < 10 * 1024) {
        try { unlinkSync(rawPath) } catch {}
        throw new Error('الملف الناتج صغير جدًا ليكون فيديو حقيقي (غالبًا فشل التحميل)')
    }

    // إعادة ترميز إلزامية لضمان التوافق مع مشغّل واتساب
    await transcodeForWhatsApp(rawPath, finalPath)
    try { unlinkSync(rawPath) } catch {}

    return finalPath
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
    const react = async (emoji) => {
        try { await conn.sendMessage(m.chat, { react: { text: emoji, key: m.key } }) } catch {}
    }

    if (!text) {
        await react('❌')
        return m.reply(`📸 *KYRILLOS-MD - Instagram*\n\n⚔️ ${usedPrefix}${command} <رابط>`)
    }

    if (!isSupportedMediaSource(text) || !['instagram.com', 'instagr.am'].some(host => { const h = new URL(text).hostname.toLowerCase().replace(/^www\./, ''); return h === host || h.endsWith('.' + host) })) {
        await react('❌')
        return m.reply('❌ *KYRILLOS-MD: "الرابط مش من إنستقرام"*')
    }

    console.log('[IG-DEBUG] نسخة انستا.js: v3-transcode')
    await react('⏳')
    let statusMsg = await m.reply('📸 *007 تحمل الفيديو...*')
    const stamp = Date.now()
    let rawPath = join(tmpdir(), `ig_raw_${stamp}_${randomUUID()}.mp4`)
    let outputPath = join(tmpdir(), `ig_${stamp}_${randomUUID()}.mp4`)

    try {
        await downloadInstagram(text, rawPath, outputPath, conn, m.chat)

        const fileSize = (statSync(outputPath).size / 1048576).toFixed(2)
        const fileLength = statSync(outputPath).size

        try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}

        if (fileLength < 100 * 1048576) {
            await conn.sendMessage(m.chat, {
                video: createReadStream(outputPath),
                mimetype: 'video/mp4',
                fileLength,
                caption: `✅ *007 - تم التحميل*\n📦 *الحجم:* ${fileSize} MB\n\n⚡ *md🍁kyrillos 007*`
            }, { quoted: m })
        } else {
            await conn.sendMessage(m.chat, {
                document: createReadStream(outputPath),
                mimetype: 'video/mp4',
                fileName: `instagram_${Date.now()}.mp4`,
                caption: `✅ *007 - تم التحميل*\n📦 *الحجم:* ${fileSize} MB`
            }, { quoted: m })
        }

        await react('✅')

    } catch (e) {
        console.error('[KYRILLOS-IG]', e.message)
        try { await conn.sendMessage(m.chat, { delete: statusMsg.key }) } catch {}
        await react('❌')
        m.reply(`❌ *KYRILLOS-MD: "فشل التحميل"*\n${e.message?.substring(0, 200)}`)
    } finally {
        try { unlinkSync(outputPath) } catch {}
        try { unlinkSync(rawPath) } catch {}
    }
}

handler.command = /^(انستا|انستقرام|ig|instagram)$/i
handler.help = ['انستا <رابط>']
handler.tags = ['downloader']

export default handler