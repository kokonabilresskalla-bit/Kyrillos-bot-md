// plugins/apkpro.js
// 📱 تحميل تطبيقات APK — بحث ثم اختيار من القائمة (Aptoide API — بدون مفتاح، بدون حدود حجم)

import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys'

const API = 'https://ws75.aptoide.com/api/7'
const RESULTS_TTL = 15 * 60 * 1000      // صلاحية نتائج البحث: 15 دقيقة
const APK_MIME = 'application/vnd.android.package-archive'

/* ═══════════ أدوات ═══════════ */
const toMB = (bytes) => Number(bytes || 0) / 1024 / 1024

const safeName = (s, fallback) =>
  String(s || '').replace(/[\\/:*?"<>|\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || fallback

async function getJson(url, ms = 15000) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), ms)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`الخادم رد بالخطأ ${res.status}`)
    return await res.json()
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('انتهت مهلة الاتصال بالخادم')
    throw e
  } finally {
    clearTimeout(timer)
  }
}

async function searchApps(query, limit = 15) {
  const json = await getJson(`${API}/apps/search?query=${encodeURIComponent(query)}&limit=${limit}`)
  const list = json?.datalist?.list
  if (!Array.isArray(list)) return []

  const seen = new Set()
  const apps = []
  for (const app of list) {
    if (!app?.package || seen.has(app.package)) continue
    seen.add(app.package)
    apps.push({
      title: app.name || app.package,
      packageName: app.package,
      developer: app.developer?.name || 'غير معروف',
      size: app.size || app.file?.filesize || 0,
      icon: app.icon || null
    })
  }
  return apps
}

class NotFoundError extends Error {}

/* معلومات + رابط التحميل بالحزمة الدقيقة */
async function getAppMeta(packageName) {
  let app = null

  try {
    const json = await getJson(`${API}/app/getMeta?package_name=${encodeURIComponent(packageName)}`)
    app = json?.data || json?.nodes?.meta?.data || null
  } catch (e) {
    console.error('[apkpro] getMeta:', e.message)
  }

  if (!app?.file?.path && !app?.file?.path_alt) {
    const json = await getJson(`${API}/apps/search?query=${encodeURIComponent(packageName)}&limit=10`)
    const list = json?.datalist?.list || []
    app = list.find(a => a?.package?.toLowerCase() === packageName.toLowerCase()) || null
  }

  const url = app?.file?.path_alt || app?.file?.path
  if (!app || !url) throw new NotFoundError('التطبيق غير موجود أو لا يوجد رابط تحميل له')

  const obb = []
  for (const kind of ['main', 'patch']) {
    const o = app.obb?.[kind]
    if (o?.path) obb.push({ kind, url: o.path, size: o.filesize || 0, name: o.filename })
  }

  return {
    name: app.name || packageName,
    package: app.package || packageName,
    developer: app.developer?.name || '',
    version: app.file?.vername || '',
    size: app.file?.filesize || app.size || 0,
    url,
    obb
  }
}

/* ═══════════ نتائج البحث لكل (جروب + مستخدم) ═══════════ */
global.apkproResults ??= new Map()

const resultsKey = (m) => `${m.chat}|${m.sender || m.chat}`

function saveResults(m, apps) {
  const store = global.apkproResults
  const now = Date.now()
  for (const [k, v] of store) if (now - v.time > RESULTS_TTL) store.delete(k)
  if (store.size > 200) store.delete(store.keys().next().value)
  store.set(resultsKey(m), { time: now, apps })
}

function loadResults(m) {
  const entry = global.apkproResults.get(resultsKey(m))
  if (!entry || Date.now() - entry.time > RESULTS_TTL) return null
  return entry.apps
}

global.apkproBusy ??= new Set()

/* ═══════════ المعالج ═══════════ */
let handler = async (m, { conn, text, usedPrefix = '.', command }) => {
  const cmd = String(command || '').toLowerCase()
  const react = async (emoji) => {
    try { await conn.sendMessage(m.chat, { react: { text: emoji, key: m.key } }) } catch {}
  }

  try {
    /* ───────── .apkpro <اسم التطبيق> ───────── */
    if (cmd === 'apkpro') {
      const query = (text || '').trim()
      if (!query) return m.reply(`❌ الرجاء إدخال اسم التطبيق للبحث\nمثال: *${usedPrefix}apkpro whatsapp*`)

      await react('🔍')
      await m.reply('🔍 جاري البحث عن التطبيقات...')

      const apps = await searchApps(query)
      if (!apps.length) {
        await react('❌')
        return m.reply('⚠️ لم يتم العثور على أي تطبيقات مطابقة للبحث')
      }

      saveResults(m, apps)

      const rows = apps.map((app, i) => ({
        header: `التطبيق رقم: [${i + 1}]`,
        title: String(app.title).substring(0, 24),
        description: `${app.developer}${app.size ? ` • ${toMB(app.size).toFixed(0)}MB` : ''}`.substring(0, 72),
        id: `${usedPrefix}apkpro1 ${i + 1}`
      }))

      const caption = `📱 *نتائج البحث عن: ${query}*\n\n✅ تم العثور على ${apps.length} تطبيق\nاختر تطبيقاً من القائمة أدناه:`

      let media = null
      try {
        const icon = apps.find(a => a.icon)?.icon
        if (icon) media = await prepareWAMessageMedia({ image: { url: icon } }, { upload: conn.waUploadToServer })
      } catch {}

      try {
        const interactiveMessage = {
          body: { text: caption },
          footer: { text: 'APK Downloader' },
          header: media
            ? { hasMediaAttachment: true, imageMessage: media.imageMessage }
            : { title: '📱 تحميل التطبيقات', hasMediaAttachment: false },
          nativeFlowMessage: {
            buttons: [{
              name: 'single_select',
              buttonParamsJson: JSON.stringify({
                title: '「 قائمة التطبيقات 」',
                sections: [{ title: '「 نتائج البحث 」', highlight_label: 'APK', rows }]
              })
            }]
          }
        }

        const msg = generateWAMessageFromContent(m.chat, {
          viewOnceMessage: {
            message: { interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage) }
          }
        }, { userJid: conn.user.jid, quoted: m })

        await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
        await react('📱')
      } catch (e) {
        console.error('[apkpro] list:', e.message)
        let t = `📱 *نتائج البحث عن: ${query}*\n\n`
        apps.forEach((a, i) => { t += `${i + 1}. ${a.title} — ${a.developer}\n` })
        t += `\n📌 للتحميل: *${usedPrefix}apkpro1 <الرقم>*`
        await m.reply(t)
      }
      return
    }

    /* ───────── .apkpro1 <رقم> ───────── */
    if (cmd === 'apkpro1') {
      if (!text) return m.reply(`❌ الرجاء إدخال رقم التطبيق من قائمة البحث. مثال: *${usedPrefix}apkpro1 1*`)

      const apps = loadResults(m)
      const choice = parseInt(text)
      if (!apps || isNaN(choice) || choice < 1 || choice > apps.length) {
        return m.reply('❌ لم يتم العثور على التطبيق المحدد أو أن القائمة انتهت. قم بإجراء بحث جديد.')
      }

      const selected = apps[choice - 1]
      const busyKey = `${m.chat}|${selected.packageName}`
      if (global.apkproBusy.has(busyKey)) return m.reply('⏳ هذا التطبيق قيد التحميل بالفعل، انتظر قليلاً...')
      global.apkproBusy.add(busyKey)

      try {
        await react('⏳')
        await m.reply(`⏳ جاري تحضير تطبيق: *${selected.title}*\n\nالمرجو الانتظار قليلا...`)

        const info = await getAppMeta(selected.packageName)
        const sizeMB = toMB(info.size)
        const fileSize = sizeMB > 0 ? `${sizeMB.toFixed(2)} MB` : 'غير معروف'

        await conn.sendMessage(m.chat, {
          document: { url: info.url },
          mimetype: APK_MIME,
          fileName: `${safeName(info.name, info.package)}.apk`,
          caption: `✅ *تم تحميل التطبيق بنجاح*\n\n📱 *التطبيق:* ${info.name}\n📦 *الحزمة:* ${info.package}\n${info.version ? `🏷️ *الإصدار:* ${info.version}\n` : ''}💾 *الحجم:* ${fileSize}\n👨‍💻 *المطور:* ${info.developer || selected.developer}`
        }, { quoted: m })

        for (const o of info.obb) {
          await m.reply(`📦 جاري إرسال ملف OBB (${o.kind})...`)
          await conn.sendMessage(m.chat, {
            document: { url: o.url },
            mimetype: 'application/octet-stream',
            fileName: safeName(o.name, `${o.kind}.${info.package}.obb`)
          }, { quoted: m })
        }

        await react('✅')
      } finally {
        global.apkproBusy.delete(busyKey)
      }
      return
    }

  } catch (error) {
    console.error('[apkpro] HANDLER ERROR:', error)
    await react('❌')
    await m.reply(`❌ *حدث خطأ:*\n${error.message || error}`)
  }
}

handler.help = ['apkpro <اسم التطبيق>', 'apkpro1 <رقم التطبيق>']
handler.tags = ['tools']
handler.command = ['apkpro', 'apkpro1']

export default handler