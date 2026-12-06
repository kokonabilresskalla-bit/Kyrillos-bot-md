/* KYRILLOS MD — القائمة الرئيسية
 * تصميم أفقي/عمودي مختصر للهاتف: رسالة تفاعلية واحدة وثلاثة أزرار فقط.
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys'
import { theme } from '../core/theme.js'

const BRAND = theme.brand
const CHANNEL_LINK = global.channel || global.soporteGB || (global.channel || '')
const MENU_VIDEO_PATH = path.join(process.cwd(), 'lib', 'menu_remote.mp4')
const MENU_VIDEO_THUMB_PATH = path.join(process.cwd(), 'lib', 'menu_thumbnail.jpg')
const FALLBACK_IMAGES = Array.isArray(global.dfailPool) && global.dfailPool.length
  ? global.dfailPool
  : ['https://iili.io/onYzzHQ.jpg']

const MAIN_SECTIONS = [
  ['🛡️ الإدارة', '.ق1', 'أوامر الإشراف والحماية'],
  ['🎨 الملصقات', '.ق2', 'صناعة الملصقات وتحويلها'],
  ['🎮 الألعاب', '.ق3', 'ألعاب وتحديات المجموعة'],
  ['📥 التحميلات', '.ق4', 'تحميل من المنصات'],
  ['🛠️ الأدوات', '.ق5', 'أدوات يومية ومساعدة'],
  ['📚 المانجا', '.ق6', 'مانجا ومانهوا وأنمي'],
  ['🧠 الذكاء', '.ق7', 'أوامر الذكاء الاصطناعي'],
  ['👥 المجموعة', '.ق8', 'إدارة الأعضاء والمجموعة'],
  ['🖼️ الصور', '.ق9', 'صور وتعديلات بصرية'],
  ['🎉 التسلية', '.ق10', 'ترفيه وردود ممتعة'],
  ['👑 المطور', '.ق11', 'أدوات المطور والمالك'],
  ['📋 المعلومات', '.ق12', 'معلومات وفحوصات'],
  ['🧩 الإضافات', '.ق13', 'إضافات وأوامر متنوعة']
]

const EXTRA_SECTIONS = [
  ['⭐ تقييم البوت', '.rate', 'شاركنا رأيك'],
  ['🕹️ ألعاب تفاعلية', '.العاب', 'ألعاب HTML'],
  ['📝 جميع الأوامر', '.أوامر', 'القائمة النصية الكاملة'],
  ['🛡️ لوحة المضادات', '.مضادات', 'إعدادات الحماية والميزات']
]

function getUptime() {
  const total = Math.max(0, Math.floor(process.uptime()))
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const clock = [hours, minutes, seconds].map(n => String(n).padStart(2, '0')).join(':')
  return days ? `${days} يوم · ${clock}` : clock
}

function nowInCasablanca() {
  const now = new Date()
  const date = now.toLocaleDateString('ar-MA', {
    timeZone: 'Africa/Casablanca',
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  })
  const time = now.toLocaleTimeString('ar-MA', {
    timeZone: 'Africa/Casablanca',
    hour: '2-digit',
    minute: '2-digit'
  })
  return `${date} · ${time}`
}

function toRows(items) {
  return items.map(([title, id, description]) => ({ title, id, description }))
}

async function getMenuMedia(conn) {
  // Use the packaged media first; do not download a large remote video on every menu call.
  try {
    const stat = await fs.stat(MENU_VIDEO_PATH)
    if (stat.isFile() && stat.size > 10_000 && stat.size <= 12 * 1024 * 1024) {
      const video = await fs.readFile(MENU_VIDEO_PATH)
      const media = await prepareWAMessageMedia(
        { video, mimetype: 'video/mp4', gifPlayback: false },
        { upload: conn.waUploadToServer }
      )
      if (media?.videoMessage) {
        // The source video starts with a dark fade; use a clear frame as the WhatsApp preview.
        try { media.videoMessage.jpegThumbnail = await fs.readFile(MENU_VIDEO_THUMB_PATH) } catch {}
        return { videoMessage: media.videoMessage }
      }
    }
  } catch {}

  const image = FALLBACK_IMAGES[Math.floor(Math.random() * FALLBACK_IMAGES.length)]
  try {
    const media = await prepareWAMessageMedia(
      { image: { url: image } },
      { upload: conn.waUploadToServer }
    )
    if (media?.imageMessage) return { imageMessage: media.imageMessage }
  } catch {}
  return null
}

const handler = async (m, { conn }) => {
  const started = performance.now()
  try {
    let displayName = String(m.pushName || '').trim()
    if (typeof conn.getName === 'function') {
      try { displayName = String(await conn.getName(m.sender) || displayName).trim() } catch {}
    }
    if (!displayName) displayName = 'صديقنا'
    displayName = displayName.slice(0, 48)

    // Reaction is lightweight and keeps the reply count at one actual message.
    try { await conn.sendMessage(m.chat, { react: { text: '🍁', key: m.key } }) } catch {}

    const media = await getMenuMedia(conn)
    const elapsed = Math.max(0, Math.round(performance.now() - started))
    const menuText = theme.build([
      { type: 'title', text: 'القائمة الرئيسية' },
      { type: 'subtitle', text: BRAND },
      { type: 'divider' },
      { type: 'info', label: 'أهلاً بك', value: displayName },
      { type: 'info', label: 'وقت التشغيل', value: getUptime() },
      { type: 'info', label: 'التوقيت', value: nowInCasablanca() },
      { type: 'info', label: 'جاهزية القائمة', value: `${elapsed} ms` },
      { type: 'line', text: 'اختر القسم من القائمة، وستصل إلى أوامره مباشرة.' }
    ], { footer: false })

    const buttons = [
      {
        name: 'single_select',
        buttonParamsJson: JSON.stringify({
          title: '🍁 تصفّح الأقسام',
          sections: [
            { title: 'الأقسام الرئيسية', rows: toRows(MAIN_SECTIONS) },
            { title: 'المزيد', rows: toRows(EXTRA_SECTIONS) }
          ]
        })
      },
      {
        name: 'quick_reply',
        buttonParamsJson: JSON.stringify({ display_text: '⚙️ التنصيب', id: '.تنصيب' })
      },
      {
        name: 'cta_url',
        buttonParamsJson: JSON.stringify({
          display_text: '📢 القناة الرسمية',
          url: CHANNEL_LINK,
          merchant_url: CHANNEL_LINK
        })
      }
    ]

    const header = media
      ? { hasMediaAttachment: true, ...media }
      : { hasMediaAttachment: false }
    const interactiveMessage = {
      body: { text: menuText },
      footer: { text: '🍁 اختر ما يناسبك' },
      header,
      nativeFlowMessage: { buttons }
    }

    const message = generateWAMessageFromContent(
      m.chat,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
          }
        }
      },
      { userJid: conn.user?.jid || conn.user?.id, quoted: m }
    )

    await conn.relayMessage(m.chat, message.message, { messageId: message.key.id })
  } catch (error) {
    console.error(`[MENU] ${error?.message || error}`)
    // One plain-text fallback; no duplicate media or follow-up messages.
    const fallback = theme.build([
      { type: 'title', text: 'القائمة الرئيسية' },
      { type: 'line', text: 'تعذّر عرض القائمة التفاعلية على هذا الجهاز.' },
      { type: 'line', text: 'اكتب .اوامر_نص لعرض جميع الأوامر نصياً.' }
    ])
    try { await conn.sendMessage(m.chat, { text: fallback }, { quoted: m }) } catch {}
  }
}

handler.help = ['menu']
handler.tags = ['main']
handler.command = ['الاوامر', 'menu', 'اوامر', 'القائمة', 'منيو']

export default handler
