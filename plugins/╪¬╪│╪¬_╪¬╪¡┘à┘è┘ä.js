// plugins/loadtest.js — اختبار تحميل بسيط (بدون أي صياغة حديثة، مثل بلوجن .ارسال)
// الأمر: .تست_تحميل  → يخبرك هل auto-react.js محمّل فعلاً في ذاكرة البوت
let handler = async (m, { conn }) => {
  const names = Object.keys(global.plugins || {})
  const hit = names.filter(n => /react|azan|اذان/i.test(n))
  const text =
    '✅ هذا البلوجن اشتغل، أي أن مجلد البلوجنات وتحميلها سليم\n' +
    '◈ عدد البلوجنات المحمّلة: ' + names.length + '\n' +
    '◈ auto-react.js محمّل: ' + (names.indexOf('auto-react.js') !== -1 ? 'نعم ✅' : 'لا ❌') + '\n' +
    '◈ أسماء مشابهة: ' + (hit.join(', ') || 'لا شيء')
  m.reply(text)
}

handler.command = /^(تست_تحميل|loadtest)$/i
handler.help = ['تست_تحميل']
handler.tags = ['owner']

export default handler