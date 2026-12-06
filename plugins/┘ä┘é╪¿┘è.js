// plugins/lakabi.js
// ✧ KYRILLOS-MD - عرض لقبي 👥

let handler = async (m, { conn }) => {
    try {
        const groupId = m.chat;
        
        // التأكد من وجود قاعدة البيانات
        if (!global.db?.data?.users) {
            return m.reply('> 🍁 *🇲🇦: "خطأ"*\n> \n> 🔮 قاعدة البيانات غير جاهزة');
        }
        
        const users = global.db.data.users;
        const user = users[m.sender];

        if (!user || !user.groups || !user.groups[groupId] || !user.groups[groupId].name) {
            return m.reply('> 🍁 *🇲🇦: "غير مسجل"*\n> \n> 🔮 أنت غير مسجل في هذه المجموعة\n> 📌 استخدم .حجز_لقب لتسجيل لقبك');
        }

        const nickname = user.groups[groupId].name;
        
        let msg = `> 🍁 *🇲🇦: "لقبك"*\n> \n> 🏷️ *اللقب:* ${nickname}\n> 👤 *الاسم:* ${m.pushName || m.sender.split('@')[0]}`;

        await conn.sendMessage(m.chat, { text: msg }, { quoted: m });

    } catch (err) {
        console.error('[🍁-Lakabi]', err);
        await m.reply(`> 🍁 *🇲🇦: "خطأ"*\n> \n> 🔮 ${err.message || err}`);
    }
};

handler.help = ['لقبي'];
handler.tags = ['unions'];
handler.command = /^(لقبي|mynickname|nick)$/i;
handler.group = true;

export default handler;