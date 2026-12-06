// settings.js
// KYRILLOS-MD — إعدادات البوت
// كل القيم الحساسة أو الشخصية تُقرأ من متغيرات البيئة (.env) وليس من الكود.

import { unwatchFile, watchFile } from 'fs'
import chalk from 'chalk'
import { fileURLToPath } from 'url'
import fs from 'fs'
import fetch from 'node-fetch'
import axios from 'axios'
import moment from 'moment-timezone'
import { setConfiguredDevelopers } from './core/developer_auth.js'

// المطور الافتراضي إن لم يُضبط BOT_OWNERS في البيئة
const DEFAULT_OWNERS = '201500723854'

const env = (key, fallback = '') => String(process.env[key] ?? fallback).trim()
const envList = (key, fallback = '') => {
  const list = env(key).split(',').map(v => v.replace(/[^0-9]/g, '')).filter(Boolean)
  // متغير موجود بقيمة فاضية (BOT_OWNERS=) ما يعطّلش المطور الافتراضي
  if (list.length) return list
  return fallback ? [String(fallback).replace(/[^0-9]/g, '')].filter(Boolean) : []
}

// ═══════════════════════════════════════════
// 👑 المطورون — من BOT_OWNERS في .env (أرقام دولية بدون + أو @)
// ═══════════════════════════════════════════
global.owner = envList('BOT_OWNERS', DEFAULT_OWNERS)
// اختياري: LID للمطور إن كان الحساب يستخدم LID (منفصل عن رقم الهاتف)
global.ownerLids = envList('BOT_OWNER_LIDS')
// لقطة صلاحيات موثوقة: تعديل global.owner أثناء التشغيل لا يمنح صلاحية جديدة.
setConfiguredDevelopers(global.owner, global.ownerLids)

global.mods = envList('BOT_MODS')
global.protectAdmins = env('BOT_PROTECT_ADMINS', 'true') !== 'false'
global.prems = []

// ═══════════════════════════════════════════
// 🤖 هوية البوت
// ═══════════════════════════════════════════
global.baileys = '@whiskeysockets/baileys'
global.botName = env('BOT_NAME', '✧ KYRILLOS-MD ✧')
global.botNameShort = env('BOT_NAME_SHORT', 'KYRILLOS-MD')
global.watermark = env('BOT_WATERMARK', global.botName)

// الهوية تُطبَّق في نقطة الإرسال الواحدة، فتشمل كل الإضافات والأوامر وأحداث المجموعات.
global.botBrandIdentity = {
  enabled: env('BOT_BRAND', 'true') !== 'false',
  line: global.watermark,
  text: true,
  media: true,
  interactive: true,
  documentCaption: true,
  maxTextLength: 3900,
  maxCaptionLength: 1000
}

// ═══════════════════════════════════════════
// 📚 المكتبات العامة
// ═══════════════════════════════════════════
global.fetch = fetch
global.axios = axios
global.moment = moment
global.fs = fs

global.packname = env('STICKER_PACK', global.botNameShort)
global.author = env('STICKER_AUTHOR', global.botNameShort)
global.multiplier = Number(env('BOT_MULTIPLIER', '85')) || 85

// اتركه فارغاً ليطلب البوت رقم الاقتران عند تشغيل وضع Pair Code.
// يمكن وضع رقم دولي هنا اختيارياً، أرقام فقط دون + أو فواصل.
global.botNumberCode = env('BOT_NUMBER')

// ═══════════════════════════════════════════
// 📢 القناة (اختيارية) — اترك BOT_CHANNEL_URL فارغاً لإخفاء زر القناة
// ═══════════════════════════════════════════
global.channel = env('BOT_CHANNEL_URL')
global.channelJid = env('BOT_CHANNEL_JID')
global.channelButton = {
  enabled: Boolean(global.channel) && env('BOT_CHANNEL_BUTTON', 'true') !== 'false',
  text: env('BOT_CHANNEL_BUTTON_TEXT', 'انضم للقناة الرسمية'),
  url: global.channel,
  footer: global.watermark,
  cardTitle: global.watermark,
  followUpText: env('BOT_CHANNEL_FOLLOW_TEXT', ''),
  addToText: true,
  addToMedia: false,
  addToDocument: false,
  addToInteractive: true,
  standardize: true,
  hideForwarded: true,
  richMode: 'raw',       // رسائل Rich/HTML تُرسل بحمولتها الأصلية دون حقن عقدة biz إضافية
  richFollowUp: false,   // لا ترسل بطاقة قناة بعد رسائل Rich/HTML
  followUp: false,       // لا ترسل بطاقة قناة منفصلة لأي بلوجين
  compat: 'auto'
}

global.ch = {
  ch1: env('BOT_CHANNEL_JID'),
  ch2: env('BOT_CHANNEL_JID_2')
}

// ═══════════════════════════════════════════
// 🔗 روابط السوشيال ميديا (اختيارية)
// ═══════════════════════════════════════════
global.yt = env('BOT_YOUTUBE')
global.ig = env('BOT_INSTAGRAM')
global.md = env('BOT_REPO')
global.fb = env('BOT_FACEBOOK')
global.tk = env('BOT_TIKTOK')
global.paypal = env('BOT_PAYPAL')
global.soporteGB = env('BOT_SUPPORT')
global.support = global.support || {}

// ═══════════════════════════════════════════
// 🖼️ صور رسائل الرفض
// ═══════════════════════════════════════════
global.dfailPool = [
  'https://iili.io/onYzzHQ.jpg',
  'https://iili.io/onYxQtt.jpg',
  'https://iili.io/onYxluS.jpg',
  'https://iili.io/onYxqaR.jpg',
  'https://iili.io/onYTzZP.jpg',
  'https://iili.io/onYIKep.jpg'
]

// ═══════════════════════════════════════════
// ⛔ رسائل dfail
// ═══════════════════════════════════════════
global.dfailMessages = {
  rowner: '❌ *المطور فقط*',
  owner: '❌ *المطور فقط*',
  mods: '❌ *القادة فقط*',
  premium: '⭐ *بريميوم فقط*',
  group: '👥 *جروبات فقط*',
  private: '📱 *خاص فقط*',
  admin: '👑 *مشرفين فقط*',
  botAdmin: '🤖 *البوت مش أدمن*',
  unreg: '📝 *غير مسجل*',
  restrict: '🚫 *معطل حالياً*'
}

global.dfailTitle = global.botNameShort
global.dfailDesc = `⧼ ${global.botNameShort} ⧽`
global.dfailUrl = global.botNameShort

// ═══════════════════════════════════════════
// 👀 مراقبة الملف
// ═══════════════════════════════════════════
let file = fileURLToPath(import.meta.url)
watchFile(file, () => {
  unwatchFile(file)
  console.log(chalk.redBright("Update 'settings.js'"))
  import(`${file}?update=${Date.now()}`)
})
