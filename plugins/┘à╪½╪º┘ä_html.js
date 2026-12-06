// plugins/مثال_html.js
// 🍁 مثال: كيف تكتب بلوجين HTML + CSS + JS بسهولة بالدالة الجاهزة conn.sendHtml
//
// الأمر: .مثال_html
// انسخ هذا الملف وغيّر الـ HTML والـ CSS والـ JS فقط — الغلاف والتوقيع والإرسال جاهزة.
// (يمكن حذف هذا الملف بأمان؛ بلوجينات HTML القديمة (طائر، سباق...) تعمل كما هي.)

let handler = async (m, { conn }) => {
    const html = `
<div class="card">
  <h2>🍁 مثال HTML</h2>
  <p>عدّاد بسيط يعمل بـ JavaScript</p>
  <div id="n">0</div>
  <button id="b">اضغط</button>
</div>`

    const css = `
.card { width: 100%; max-width: 340px; margin-top: 12px; padding: 18px; text-align: center;
        background: #1a222d; border: 1px solid #2a3545; border-radius: 14px; box-shadow: 0 4px 15px rgba(0,0,0,.5); }
h2 { color: #ffcc00; margin-bottom: 6px; }
p { color: #7f8c8d; font-size: 12px; }
#n { font-size: 48px; font-weight: bold; color: #00ffcc; margin: 12px 0; }
button { width: 100%; padding: 14px; border: 0; border-radius: 30px; color: #fff; font-size: 18px; font-weight: bold;
         background: linear-gradient(145deg, #2979ff, #0d47a1); }
button:active { transform: scale(.95); }`

    const js = `
let c = 0;
document.getElementById('b').addEventListener('click', () => { c++; document.getElementById('n').textContent = c; });`

    await conn.sendHtml(m.chat, html, { css, js, title: '🍁 مثال HTML' })
}

handler.help = ['مثال_html']
handler.tags = ['tools']
handler.command = /^(مثال_html|مثال-html|htmlexample)$/i

export default handler
