// plugins/motawer.js
// ✧ KYRILLOS-MD - التحقق من توفر اللقب 👥

let handler = async (m, { conn, text }) => {
    try {
        const groupId = m.chat;
        const name = text?.trim();

        if (!name) {
            return m.reply('> 🍁 *🇲🇦: "وحدة التحقق من اللقب"*\n> \n> ✍️ *يرجى إدخال اللقب*\n> 📌 *مثال:* .متوفر الأسطورة');
        }

        // التأكد من وجود قاعدة البيانات
        if (!global.db?.data?.users) {
            return m.reply('> 🍁 *🇲🇦: "خطأ"*\n> \n> 🔮 قاعدة البيانات غير جاهزة');
        }

        const users = global.db.data.users;
        let taken = false;
        let owner = null;

        for (let key in users) {
            const user = users[key];
            if (user.groups?.[groupId]?.name?.toLowerCase() === name.toLowerCase()) {
                taken = true;
                owner = key;
                break;
            }
        }

        if (taken) {
            let ownerName = owner.split('@')[0];
            try {
                const nameFromConn = await conn.getName(owner);
                if (nameFromConn) ownerName = nameFromConn;
            } catch(e) {}
            
            await conn.sendMessage(m.chat, { text: `> 🍁 *🇲🇦: "اللقب غير متاح"*\n> \n> ❌ *اللقب* "${name}" محجوز بالفعل\n> 👤 *بواسطة:* ${ownerName}` }, { quoted: m });
        } else {
            await conn.sendMessage(m.chat, { text: `> 🍁 *🇲🇦: "اللقب متاح"*\n> \n> ✅ *اللقب* "${name}" متاح للحجز\n> 💡 *للحجز:* .حجز_لقب ${name}` }, { quoted: m });
        }

    } catch (err) {
        console.error('[🍁-Motawer]', err);
        await m.reply(`> 🍁 *🇲🇦: "خطأ"*\n> \n> 🔮 ${err.message || err}`);
    }
};

handler.help = ['متوفر <لقب>'];
handler.tags = ['unions'];
handler.command = /^(متوفر|available|check)$/i;
handler.group = true;

export default handler;