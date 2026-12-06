/* ═══════════════════════════════════════════════════════════
   👑 KYRILLOS-MD — فحص الأوامر قبل التنفيذ
   📁 /home/container/plugins/before-check.js
   ✅ فحص الأوامر | حماية المجموعات | عدّاد الأوامر
   ═══════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   👑 الهوية الموحّدة
   ═══════════════════════════════════════════ */
const BRAND = {
  botName:     'KYRILLOS-MD',
  shortName:   'KYRILLOS-MD',
  developer:   'KYRILLOS-MD',
  channelId:   (global.channelJid || ''),
  channelName: 'KYRILLOS-MD',
  channelLink: (global.channel || ''),
  emoji:       '👑'
};

/* 🕌 الآيات */
const VERSES = [
  { text: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', ref: 'الشرح: 6' },
  { text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', ref: 'الرعد: 28' },
  { text: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', ref: 'الطلاق: 3' },
  { text: 'وَاصْبِرْ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', ref: 'البقرة: 153' },
  { text: 'وَقُل رَّبِّ زِدْنِي عِلْمًا', ref: 'طه: 114' }
];

const verse = () => VERSES[Math.floor(Math.random() * VERSES.length)];

/* ═══════════════════════════════════════════
   🎯 الدالة الرئيسية
   ═══════════════════════════════════════════ */
export async function before(m, { conn, bot }) {
  /* 🛡️ تحقق من وجود النص */
  if (!m.text || !global.prefix || !global.prefix.test(m.text)) {
    return;
  }

  /* 🛡️ تحقق من البريفكس */
  const usedPrefix = global.prefix.exec(m.text)[0];
  const command = m.text.slice(usedPrefix.length).trim().split(' ')[0].toLowerCase();

  /* 🛡️ تحقق من وجود الأمر */
  if (!command) return;

  /* 🛡️ تجاهل أمر "بوت" */
  if (command === 'بوت' || command === 'bot') {
    return;
  }

  /* 🎯 فحص الأمر */
  const isValidCommand = (cmd, plugins) => {
    for (const plugin of Object.values(plugins || {})) {
      if (!plugin.command) continue;
      const cmds = Array.isArray(plugin.command) 
        ? plugin.command 
        : [plugin.command];
      if (cmds.includes(cmd)) return true;
    }
    return false;
  };

  /* ✅ الأمر موجود */
  if (isValidCommand(command, global.plugins)) {
    const v = verse();
    
    /* 🛡️ تهيئة قاعدة البيانات */
    if (!global.db) global.db = { data: { chats: {}, users: {} } };
    if (!global.db.data) global.db.data = { chats: {}, users: {} };
    if (!global.db.data.chats) global.db.data.chats = {};
    if (!global.db.data.users) global.db.data.users = {};
    
    const chat = global.db.data.chats[m.chat] || (global.db.data.chats[m.chat] = {});
    const user = global.db.data.users[m.sender] || (global.db.data.users[m.sender] = {});

    /* 🚫 المجموعة محظورة */
    if (chat.isBanned) {
      return conn.reply(m.chat,
`👑 ═══════════ 👑
⛧ ${BRAND.botName} ⛧
👑 ═══════════ 👑
⚠️ البوت موقف في هذه المجموعة
◈ لو تفعيله: ${usedPrefix}تفعيل
👑 ═══════════ 👑
﴿ ${v.text} ﴾
📖 ${v.ref}
👑 ═══════════ 👑`, m);
    }

    /* 📊 عدّاد الأوامر */
    if (!user.commands) user.commands = 0;
    user.commands += 1;

  } else {
    /* ❌ الأمر غير موجود */
    const comando = m.text.trim().split(' ')[0];
    const v = verse();
    
    return conn.reply(m.chat,
`👑 ═══════════ 👑
⛧ ${BRAND.botName} ⛧
👑 ═══════════ 👑
❌ الأمر غير موجود
◈ ${comando}
👑 ═══════════ 👑
📌 للقائمة: ${usedPrefix}اوامر
👑 ═══════════ 👑
﴿ ${v.text} ﴾
📖 ${v.ref}
👑 ═══════════ 👑`, m);
  }
}

/* ═══════════════════════════════════════════
   📌 الإعدادات
   ═══════════════════════════════════════════ */
export default before;