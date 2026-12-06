// .كور اضف — ردّ على ملف نواة (.js) ليُحفظ في core/ ثم يُعاد تشغيل البوت
import fs from 'fs'
import path from 'path'
import { spawnSync } from 'child_process'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'

const handler = async (m, { conn, args, isROwner }) => {
  const say = (t) => conn.sendMessage(m.chat, { text: t }, { quoted: m }).catch(() => {})
  try {
    if (!isROwner) return say('❌ للمطور الموجود في settings.js فقط')
    if (!/^(اضف|اضافه|اضافة|add)$/i.test(args[0] || '')) return say('🍁 ردّ على ملف النواة بـ *.كور اضف*')

    const target = m.quoted || m
    const d = target?.message?.documentMessage || target?.message?.documentWithCaptionMessage?.message?.documentMessage || (target?.msg?.fileName !== undefined ? target.msg : null) || (/document/i.test(String(target?.mtype || '')) ? (target.msg || {}) : null)
    let buf
    try { buf = await target.download() } catch {}
    if (!buf?.length && d?.mediaKey) {
      try { const st = await downloadContentFromMessage(d, 'document'); const ch = []; for await (const c of st) ch.push(c); buf = Buffer.concat(ch) } catch {}
    }
    if (!buf?.length) {
      // رسالة نصية فيها الكود
      let t = String(target?.text || target?.body || target?.msg?.text || '')
      const f = t.match(/```[a-zA-Z]*\n([\s\S]*?)```/); if (f) t = f[1]
      if (t.trim().length > 50) buf = Buffer.from(t.trim() + '\n')
    }
    if (!buf?.length) return say('❌ لم أجد ملفًا في الرسالة. ردّ على الملف مباشرة (اضغط مطولًا على الملف ← رد) واكتب .كور اضف')
    const d2 = d || {}

    let name = path.basename(String(d2.fileName || d2.title || 'kyrillos_core.js')).replace(/[^\w.\-]/g, '_')
    name = name.replace(/\(\d+\)|_\d+(?=\.js$)/g, '')
    if (!/\.js$/i.test(name)) name += '.js'
    const dir = path.join(process.cwd(), 'core')
    const dest = path.join(dir, name)
    const tmp = dest + '.new.mjs'
    fs.writeFileSync(tmp, buf)
    const chk = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' })
    fs.unlinkSync(tmp)
    if (chk.stderr && /SyntaxError/.test(chk.stderr)) return say('❌ الملف فيه خطأ صياغة، لم يُحفظ:\n' + chk.stderr.split('\n').slice(0, 4).join('\n'))

    if (fs.existsSync(dest)) fs.copyFileSync(dest, dest + '.bak')
    fs.writeFileSync(dest, buf)
    await say(`✅ تم حفظ *core/${name}* (${buf.length} بايت)\n♻️ إعادة تشغيل البوت...`)
    setTimeout(() => process.exit(0), 2500)
  } catch (e) { console.log('[كور]', e); return say('❌ ' + (e?.message || e)) }
}
handler.help = ['كور']
handler.tags = ['owner']
handler.command = /^(كور|core)$/i
handler.rowner = true
export default handler