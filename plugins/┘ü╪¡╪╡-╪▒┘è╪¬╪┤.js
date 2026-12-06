// plugins/owner/فحص-ريتش.js
import fs from 'fs'
import path from 'path'
import { Buffer } from 'buffer'

const MARKERS = ['forwardedNewsletterMessageInfo', 'externalAdReply', 'newsletterJid', 'botForwardedMessage', 'richResponseMessage']
const BOT_JID = '867051314767696@bot'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const srcOf = (fn) => { try { return Function.prototype.toString.call(fn) } catch { return '' } }

// 1) أي دوال في conn تحتوي كود القناة أو الرسائل الغنية؟
function scanConn(conn) {
  const out = []
  for (const key of Object.keys(conn)) {
    if (typeof conn[key] !== 'function') continue
    const hits = MARKERS.filter((k) => srcOf(conn[key]).includes(k))
    if (hits.length) out.push(`• conn.${key} ← ${hits.join(' , ')}`)
  }
  return out
}

// 2) نستخرج التوقيعات من أي بلوجن ألعاب موجود عندك (بدون نسخها هنا)
function extractProofs() {
  const walk = (dir, acc = []) => {
    let items = []
    try { items = fs.readdirSync(dir, { withFileTypes: true }) } catch { return acc }
    for (const it of items) {
      const full = path.join(dir, it.name)
      if (it.isDirectory()) walk(full, acc)
      else if (it.name.endsWith('.js')) acc.push(full)
    }
    return acc
  }
  for (const f of walk(path.join(process.cwd(), 'plugins'))) {
    let txt = ''
    try {
      if (fs.statSync(f).size > 2_000_000) continue
      txt = fs.readFileSync(f, 'utf8')
    } catch { continue }
    if (!txt.includes('certificateChain') || !txt.includes('verificationMetadata')) continue
    const sig = txt.match(/signature:\s*["']([^"']+)["']/)?.[1]
    const block = txt.match(/certificateChain:\s*\[([\s\S]*?)\]/)?.[1] || ''
    const chain = [...block.matchAll(/["']([A-Za-z0-9+/=]{200,})["']/g)].map((x) => x[1])
    if (sig && chain.length) return { sig, chain, from: path.basename(f) }
  }
  return null
}

function buildRich(label, { withContext, proofs }) {
  const html =
    `<!DOCTYPE html><html><body style="margin:0;background:#111;color:#fff;font-family:sans-serif;text-align:center;padding:30px">` +
    `<h2>✅ ${label}</h2><p>الرسالة الغنية تعمل</p></body></html>`

  const data = Buffer.from(JSON.stringify({
    response_id: `test-${label}`,
    sections: [{
      view_model: {
        primitive: { __typename: 'GenAIaeacdsnwHtmlPrimitive', payload: html, trusted_sources: ['nixel.dev'] },
        __typename: 'GenAISingleLayoutViewModel',
      },
    }],
  })).toString('base64')

  const rich = {
    richResponseMessage: {
      messageType: 1,
      submessages: [{ messageType: 2, messageText: `اختبار ${label}` }],
      unifiedResponse: { data },
    },
  }
  if (withContext) {
    rich.richResponseMessage.contextInfo = {
      isForwarded: true,
      forwardedAiBotMessageInfo: { botJid: BOT_JID },
      forwardOrigin: 4,
    }
  }

  const msg = { botForwardedMessage: { message: rich } }
  if (proofs) {
    msg.messageContextInfo = {
      deviceListMetadata: {},
      deviceListMetadataVersion: 2,
      botMetadata: {
        messageDisclaimerText: '',
        botResponseId: `test-${label}`,
        verificationMetadata: {
          proofs: [{ version: 1, useCase: 1, signature: proofs.sig, certificateChain: proofs.chain }],
        },
      },
    }
  }
  return msg
}

const handler = async (m, { conn }) => {
  const lines = ['🔍 *فحص الرسائل الغنية*', '']

  // تقرير النواة
  const hits = scanConn(conn)
  lines.push('📌 *دوال conn التي فيها كود قناة/رسائل غنية:*')
  lines.push(hits.length ? hits.join('\n') : '• لا شيء ظاهر')
  lines.push('')
  lines.push(`ℹ️ relayMessage: ${srcOf(conn.relayMessage).length} حرف | sendMessage: ${srcOf(conn.sendMessage).length} حرف`)

  const proofs = extractProofs()
  lines.push(proofs ? `🔑 التوقيعات من: ${proofs.from}` : '⚠️ لم أجد ملف ألعاب فيه التوقيعات (سأجرب الاختبارات بدونها)')
  lines.push('', '⏳ سأرسل 3 اختبارات، أخبرني أيها يظهر.')
  await m.reply(lines.join('\n'))

  const variants = [
    { label: 'A', note: 'كما في الألعاب (توقيعات + contextInfo)', opts: { withContext: true, proofs } },
    { label: 'B', note: 'بدون contextInfo', opts: { withContext: false, proofs } },
    { label: 'C', note: 'الحد الأدنى (بدون توقيعات)', opts: { withContext: false, proofs: null } },
  ]

  for (const v of variants) {
    try {
      await conn.sendMessage(m.chat, { text: `⬇️ الاختبار ${v.label}: ${v.note}` }, { quoted: m })
      await conn.relayMessage(m.chat, buildRich(v.label, v.opts), {})
    } catch (e) {
      console.error(`[فحص-ريتش] ${v.label}:`, e.message)
      await m.reply(`❌ الاختبار ${v.label} فشل عند الإرسال: ${e.message}`)
    }
    await sleep(1500)
  }

  await m.reply('✅ انتهت الاختبارات. أرسل لي: أيها ظهر؟ مع التقرير الأول.')
}

handler.help = ['فحص-ريتش']
handler.tags = ['owner']
handler.command = ['فحص-ريتش']
handler.rowner = true

export default handler