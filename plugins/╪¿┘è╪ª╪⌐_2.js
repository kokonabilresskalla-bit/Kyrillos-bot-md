import os from 'os'
import { execSync } from 'child_process'

let handler = async (m, { conn }) => {
  const uptime = process.uptime()
  const totalMem = os.totalmem()
  const freeMem = os.freemem()
  const usedMem = totalMem - freeMem
  const platform = os.platform()
  const arch = os.arch()
  const nodeVersion = process.version
  const cpuModel = os.cpus()[0].model
  const cpuCores = os.cpus().length

  let info = `⚙️ *معلومات Node.js*\n\n`
  info += `🔹 *إصدار Node.js:* ${nodeVersion}\n`
  info += `🔹 *نظام التشغيل:* ${platform} (${arch})\n`
  info += `🔹 *المعالج:* ${cpuModel}\n`
  info += `🔹 *عدد الأنوية:* ${cpuCores}\n`
  info += `🔹 *الذاكرة المستخدمة:* ${(usedMem / 1024 / 1024).toFixed(2)} MB\n`
  info += `🔹 *الذاكرة الكلية:* ${(totalMem / 1024 / 1024).toFixed(2)} MB\n`
  info += `🔹 *مدة التشغيل:* ${Math.floor(uptime / 60)} دقيقة و ${Math.floor(uptime % 60)} ثانية\n`
  info += `🔹 *وقت النظام:* ${new Date().toLocaleString('ar-EG')}\n`

  await conn.sendMessage(m.chat, { text: info, mentions: [m.sender] })
}

handler.help = ['nodejs', 'بيئة', 'system']
handler.tags = ['معلومات']
handler.command = /^(nodejs|بيئة|system|معلومات_النظام)$/i

handler.rowner = true
export default handler