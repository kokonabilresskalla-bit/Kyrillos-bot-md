/* ═══════════════════════════════════════════════════════════
   🃏 𝐘𝐔𝐆𝐈 𝐁𝐎𝐓 — نطق النصوص (Voiser TTS) بهوية كيرلس × كوكو
   📁 plugins/نطق.js
   الأوامر: .نطق <صوت> <نص>   |   .نطق (لعرض الأصوات)   |   .voiser
   ملاحظة: الأصوات تنطق بلغتها (إنجليزي، ياباني، كوري، تركي، إندونيسي، إيطالي)
   ═══════════════════════════════════════════════════════════ */

import axios from 'axios'
import crypto from 'crypto'

/* ═══════════ الهوية ═══════════ */
const EMOJI = '🃏'
const BOT_NAME = 'KYRILLOS-MD'
const FRAME = '🃏━━━━━━━━━━━━━━━━━━━━━━━🃏'
const FOOT = '🍁── ✧ ──🍁'

const BASE_URL = 'https://app-tts.voiser.ai'
const MAX_CHARS = 1500       // أقصى طول للنص
const USER_COOLDOWN = 15000  // مهلة بين طلبين لنفس المستخدم

/* ═══════════ الأصوات ═══════════ */
const LANG_LABELS = {
    en: '🇬🇧 الإنجليزية',
    ja: '🇯🇵 اليابانية',
    ko: '🇰🇷 الكورية',
    tr: '🇹🇷 التركية',
    id: '🇮🇩 الإندونيسية',
    it: '🇮🇹 الإيطالية'
}

const voiceMap = {
    // English
    'Abbi': { id: '540', lang: 'en' },
    'Bella': { id: '541', lang: 'en' },
    'Hollie': { id: '542', lang: 'en' },
    'Maisie': { id: '543', lang: 'en' },
    'Mia': { id: '544', lang: 'en' },
    'Olivia': { id: '545', lang: 'en' },
    'Alfie': { id: '546', lang: 'en' },
    'Elliot': { id: '547', lang: 'en' },
    'Ethan': { id: '548', lang: 'en' },
    'Noah': { id: '549', lang: 'en' },
    'Algenib': { id: '817', lang: 'en' },
    'Despina': { id: '824', lang: 'en' },
    'Enceladus': { id: '825', lang: 'en' },
    'Ava': { id: '663', lang: 'en' },
    'William': { id: '713', lang: 'en' },
    'Ash': { id: '706', lang: 'en' },
    'Sage': { id: '709', lang: 'en' },

    // Japanese
    'Aoi': { id: '779', lang: 'ja' },
    'Daichi': { id: '780', lang: 'ja' },
    'Mayu': { id: '781', lang: 'ja' },
    'Naoki': { id: '782', lang: 'ja' },
    'Shiori': { id: '783', lang: 'ja' },
    'Nanami': { id: '178', lang: 'ja' },
    'Keita': { id: '179', lang: 'ja' },

    // Korean
    'BongJin': { id: '785', lang: 'ko' },
    'GookMin': { id: '786', lang: 'ko' },
    'Hyunsu': { id: '787', lang: 'ko' },
    'JiMin': { id: '788', lang: 'ko' },
    'SeoHyeon': { id: '789', lang: 'ko' },
    'SoonBok': { id: '790', lang: 'ko' },
    'YuJin': { id: '791', lang: 'ko' },
    'SunHi': { id: '180', lang: 'ko' },
    'InJoon': { id: '181', lang: 'ko' },

    // Turkish
    'Meryem': { id: '218', lang: 'tr' },
    'Ibrahim': { id: '219', lang: 'tr' },

    // Indonesian
    'Gadis': { id: '173', lang: 'id' },
    'Ardi': { id: '174', lang: 'id' },
    'Siti': { id: '404', lang: 'id' },
    'Dimas': { id: '405', lang: 'id' },
    'Tuti': { id: '488', lang: 'id' },
    'Jajang': { id: '489', lang: 'id' },

    // Italian
    'Marcello': { id: '695', lang: 'it' }
}

// بحث بدون حساسية لحالة الأحرف: "bella" = "Bella"
const VOICE_INDEX = new Map(Object.keys(voiceMap).map(k => [k.toLowerCase(), k]))

function voicesMenu(usedPrefix, command) {
    const groups = {}
    for (const [name, v] of Object.entries(voiceMap)) (groups[v.lang] ||= []).push(name)

    const lines = Object.entries(LANG_LABELS)
        .filter(([lang]) => groups[lang]?.length)
        .map(([lang, label]) => `${label}\n   ${groups[lang].join(' • ')}`)
        .join('\n\n')

    return `${EMOJI} ${BOT_NAME} ${EMOJI}
${FRAME}

🎙️ *نطق النصوص*

📌 الاستخدام:
${usedPrefix}${command} <الصوت> <النص>

💡 مثال:
${usedPrefix}${command} Bella Hello my friend

🗣️ *الأصوات المتاحة:*

${lines}

ℹ️ كل صوت ينطق بلغته، والعربية غير مدعومة.
↩️ يمكنك أيضاً الرد على رسالة نصية بـ ${usedPrefix}${command} <الصوت>

${FRAME}
${FOOT}`
}

/* ═══════════ أدوات ═══════════ */
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const randomRevenuecatId = () => 'rc_anon_' + crypto.randomBytes(8).toString('hex')

// يحول أخطاء الشبكة إلى رسالة مفهومة
function describeError(e) {
    if (e?.code === 'ENOTFOUND' || e?.code === 'EAI_AGAIN') {
        return `تعذر الوصول إلى السيرفر (${e.hostname || 'DNS'}). تحقق من اتصال الاستضافة بالإنترنت أو أن الخدمة ما زالت تعمل.`
    }
    if (e?.code === 'ECONNABORTED' || e?.code === 'ETIMEDOUT') return 'انتهت مهلة الاتصال بالسيرفر، حاول مرة أخرى.'
    if (e?.response) return `خطأ من السيرفر (HTTP ${e.response.status})`
    return e?.message || 'خطأ غير معروف'
}

const isNetworkError = (e) => ['ENOTFOUND', 'EAI_AGAIN', 'ECONNRESET', 'ECONNABORTED', 'ETIMEDOUT'].includes(e?.code)

async function withRetry(fn, tries = 2) {
    let last
    for (let i = 0; i < tries; i++) {
        try { return await fn() } catch (e) {
            last = e
            if (!isNetworkError(e) || i === tries - 1) break
            await sleep(1500)
        }
    }
    throw last
}

async function voiserTTS(text, voiceKey) {
    const { id: voiceId, lang } = voiceMap[voiceKey]
    const cleanText = String(text || '').trim().slice(0, MAX_CHARS)
    if (!cleanText) return { success: false, error: 'النص فارغ' }

    try {
        // 1) تسجيل عضو مؤقت
        const registerRes = await withRetry(() => axios.post(`${BASE_URL}/members`, {
            mac: null,
            platform: 'android',
            revenuecatId: randomRevenuecatId(),
            fcmToken: ''
        }, {
            headers: { 'User-Agent': 'Neo/1.0', 'Content-Type': 'application/json' },
            timeout: 10000
        }))

        const memberCode = registerRes.data?.memberCode
        if (!memberCode) return { success: false, error: 'فشل التسجيل: لم يصل memberCode' }

        // 2) توليد الصوت
        const generateRes = await withRetry(() => axios.post(`${BASE_URL}/tts`, {
            memberCode,
            text: cleanText,
            voiceId,
            pitch: '0',
            speed: '1.0',
            mood: 'neutral',
            instruction: '',
            hasEmotionTag: false,
            lang
        }, {
            headers: { 'User-Agent': 'Dart/3.0 (dart:io)', 'Content-Type': 'application/json' },
            timeout: 30000
        }))

        if (generateRes.data?.status !== '1' || !generateRes.data?.file) {
            return { success: false, error: 'فشل توليد الصوت من السيرفر' }
        }

        return { success: true, audio_url: generateRes.data.file, id: generateRes.data.id }
    } catch (e) {
        return { success: false, error: describeError(e) }
    }
}

const lastUse = new Map()

/* ═══════════ المعالج ═══════════ */
const handler = async (m, { conn, text, usedPrefix, command }) => {
    const reply = (t) => conn.sendMessage(m.chat, { text: t }, { quoted: m })
    const react = async (e) => { try { await conn.sendMessage(m.chat, { react: { text: e, key: m.key } }) } catch {} }

    const input = String(text || '').trim()
    if (!input) return reply(voicesMenu(usedPrefix, command))

    const [first, ...rest] = input.split(/\s+/)
    const voiceKey = VOICE_INDEX.get(first.toLowerCase())

    if (!voiceKey) {
        return reply(`${EMOJI} ❌ الصوت *${first}* غير موجود!\n\nاكتب *${usedPrefix}${command}* لعرض الأصوات المتاحة.`)
    }

    // النص: بعد اسم الصوت، أو من الرسالة التي تم الرد عليها
    const textToSpeak = (rest.join(' ').trim() || m.quoted?.text || '').trim()
    if (!textToSpeak) {
        return reply(`${EMOJI} ❌ اكتب النص بعد اسم الصوت!\n\n💡 مثال: ${usedPrefix}${command} ${voiceKey} Hello my friend`)
    }

    // مهلة لكل مستخدم
    const now = Date.now()
    const wait = USER_COOLDOWN - (now - (lastUse.get(m.sender) || 0))
    if (wait > 0) return reply(`${EMOJI} ⏳ انتظر ${Math.ceil(wait / 1000)} ثانية قبل الطلب التالي.`)
    lastUse.set(m.sender, now)

    await react('🎙️')

    const result = await voiserTTS(textToSpeak, voiceKey)
    if (!result.success) {
        lastUse.delete(m.sender)
        await react('❌')
        return reply(`${EMOJI} ❌ *فشل توليد الصوت*\n${FRAME}\n\n${result.error}\n\n${FRAME}\n${FOOT}`)
    }

    try {
        // نحمّل الملف بأنفسنا لنتحكم في الأخطاء بدل أن يفشل الإرسال بصمت
        let audio
        try {
            const res = await axios.get(result.audio_url, { responseType: 'arraybuffer', timeout: 60000 })
            audio = Buffer.from(res.data)
            if (audio.length < 1000) throw new Error('ملف صوتي فارغ')
        } catch (e) {
            console.error('[نطق] فشل تحميل الملف، نرسل الرابط مباشرة:', e.message)
        }

        await conn.sendMessage(m.chat, {
            audio: audio || { url: result.audio_url },
            mimetype: 'audio/mpeg',
            ptt: false
        }, { quoted: m })

        await conn.sendMessage(m.chat, {
            text:
`${EMOJI} *تم توليد الصوت*
${FRAME}

🎙️ الصوت: ${voiceKey}
🌐 اللغة: ${LANG_LABELS[voiceMap[voiceKey].lang]}
⚽ ${textToSpeak.length > 60 ? textToSpeak.slice(0, 60) + '…' : textToSpeak}

${FRAME}
${FOOT}`
        }, { quoted: m })

        await react('✅')
    } catch (error) {
        console.error('[نطق]', error)
        await react('❌')
        return reply(`${EMOJI} ❌ *حدث خطأ أثناء الإرسال*\n${describeError(error)}`)
    }
}

handler.help = ['نطق <صوت> <نص>']
handler.tags = ['tools']
// أسماء فريدة لتفادي التعارض مع إضافات أخرى تستعمل "tts" أو "صوت"
handler.command = /^(نطق|تكلم|tts2)$/i

export default handler