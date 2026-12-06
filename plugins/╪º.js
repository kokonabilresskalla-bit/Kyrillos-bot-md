// plugins/nixcode-demo.js
// ✧ KYRILLOS-MD - عرض جميع أنواع الأزرار 🔘

import { Button, ButtonV2, Carousel } from '../core/NIXCODE.js'

let handler = async (m, { conn }) => {

  // ═══════════════════════════════════════
  // 1️⃣ زر عادي + قائمة منسدلة + URL + Copy
  // ═══════════════════════════════════════
  await new Button(conn)
    .setTitle('🍁 🇲🇦 - KYRILLOS-MD')
    .setSubtitle('الأزرار التفاعلية')
    .setBody('اختر من القائمة أدناه')
    .setFooter('🍁 KYRILLOS-MD 🍁')
    .setImage('https://iili.io/onYzzHQ.jpg')
    .addReply('📂 الأقسام', '.اوامر')
    .addReply('👤 المطور', '.المطور')
    .addUrl('📢 القناة', (global.channel || ''), true)
    .addCopy('📋 نسخ الرقم', '⃝⃘︢︣֟፝· ͟͟͞͞KYRILLOS-MD')
    .addSelection('📚 اختر القسم')
    .makeSection('الأقسام الرئيسية')
    .makeRow('👮‍♂️', 'قسم الأدمن', 'أوامر المشرفين', '.ق1')
    .makeRow('🎨', 'قسم الاستيكر', 'الملصقات', '.ق2')
    .makeRow('🎮', 'قسم الألعاب', 'ألعاب تفاعلية', '.ق3')
    .send(m.chat, { quoted: m })

  // ═══════════════════════════════════════
  // 2️⃣ أزرار عائمة (Floating)
  // ═══════════════════════════════════════
  await new ButtonV2(conn)
    .setTitle('🍁 🇲🇦 - KYRILLOS-MD')
    .setSubtitle('أزرار عائمة')
    .setBody('هذه أزرار منفصلة عن النص')
    .setFooter('🍁 KYRILLOS-MD 🍁')
    .setThumbnail('https://iili.io/onYxQtt.jpg')
    .addRawButton({
      buttonText: { displayText: '📂 الأقسام' },
      buttonId: 'menu',
      type: 1,
      nativeFlowInfo: {
        name: 'single_select',
        paramsJson: JSON.stringify({
          title: "اختر القسم",
          sections: [{
            title: "الأقسام",
            rows: [
              { title: "👮‍♂️ قسم الأدمن", description: "أوامر المشرفين", id: ".ق1" },
              { title: "🎨 قسم الاستيكر", description: "الملصقات", id: ".ق2" },
              { title: "🎮 قسم الألعاب", description: "ألعاب تفاعلية", id: ".ق3" }
            ]
          }]
        })
      }
    })
    .addButton('👤 المطور', '.المطور')
    .addButton('⭐ تقييم', '.تقييم')
    .send(m.chat)

  // ═══════════════════════════════════════
  // 3️⃣ كاروسيل (سلايدر)
  // ═══════════════════════════════════════
  await new Carousel(conn)
    .setBody('🎮 أقسام 🇲🇦')
    .setFooter('🍁 اسحب للتصفح 🍁')
    .addCard(
      await new Button(conn)
        .setTitle('👮‍♂️ قسم الأدمن')
        .setBody('أوامر المشرفين')
        .setImage('https://file.garden/aauvg01sjleV_ic1/download%20(5).jpg')
        .addReply('📂 فتح', '.ق1')
        .toCard()
    )
    .addCard(
      await new Button(conn)
        .setTitle('🎮 قسم الألعاب')
        .setBody('ألعاب تفاعلية')
        .setImage('https://file.garden/aauvg01sjleV_ic1/Fabio%20Ferrero%20(@funzionefabio)%20%E2%80%A2%20Instagram%20photos%20and%20videos.jpg')
        .addReply('🎮 فتح', '.ق3')
        .toCard()
    )
    .addCard(
      await new Button(conn)
        .setTitle('🎉 قسم التسلية')
        .setBody('ترفيه وألعاب')
        .setImage('https://iili.io/onYxluS.jpg')
        .addReply('🎉 فتح', '.ق10')
        .toCard()
    )
    .send(m.chat, { quoted: m })

}

handler.help = ['نيوكس']
handler.tags = ['tools']
handler.command = /^(نيوكس|nixcode|demo)$/i

export default handler