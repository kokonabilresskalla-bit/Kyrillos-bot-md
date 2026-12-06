// plugins/hack.js
// 🍁 KYRILLOS-MD - تهكير المستخدم

let handler = async (m, { conn, text }) => {
    // ─── التحقق من وجود مستهدف ───
    let targetUser = null;
    
    if (m.mentionedJid && m.mentionedJid.length > 0) {
        targetUser = m.mentionedJid[0];
    } else if (m.quoted && m.quoted.sender) {
        targetUser = m.quoted.sender;
    } else if (text) {
        const number = text.replace(/[^0-9]/g, '');
        if (number.length > 5) {
            targetUser = number + '@s.whatsapp.net';
        }
    }

    if (!targetUser) {
        return m.reply(`🍁 *استخدام خاطئ!*

📌 *الاستخدام الصحيح:*
• .تهكير @منشن
• .تهكير (رد على رسالة شخص)

🍁━━━━━━━━━━━━━━━━━━━━━━━🍁
📝 *مثال:* .تهكير @المستخدم`);
    }

    // ─── التحقق من أن المستهدف ليس مطوراً ───
    const devNumbers = [...(global.owner || [])];
    const targetNumber = targetUser.split('@')[0];
    if (devNumbers.includes(targetNumber)) {
        return m.reply(`🍁 ❌ *لا يمكن تهكير المطور*`);
    }

    const userName = await conn.getName(targetUser);
    const targetNum = targetUser.split('@')[0];

    // ─── إرسال تفاعل ───
    await conn.sendMessage(m.chat, { react: { text: '💀', key: m.key } });

    // ─── مراحل التهكير (تبدو حقيقية) ───
    const stages = [
        { icon: '🔍', text: `جاري تحديد موقع ${userName}...`, delay: 1200 },
        { icon: '📡', text: `اختراق جهاز ${userName}...`, delay: 1500 },
        { icon: '🔓', text: `فك تشفير بيانات ${userName}...`, delay: 1400 },
        { icon: '📱', text: `نسخ جهات اتصال ${userName}...`, delay: 1300 },
        { icon: '📸', text: `تنزيل صور ${userName}...`, delay: 1600 },
        { icon: '💬', text: `قراءة رسائل ${userName} الخاصة...`, delay: 1500 },
        { icon: '📂', text: `استخراج ملفات ${userName}...`, delay: 1400 },
        { icon: '🔑', text: `استخراج كلمات مرور ${userName}...`, delay: 1700 },
        { icon: '📊', text: `تحليل نشاط ${userName}...`, delay: 1300 },
        { icon: '✅', text: `اكتمل اختراق ${userName}`, delay: 1000 }
    ];

    let msg = await conn.sendMessage(m.chat, {
        text: `💀 *جاري تهكير ${userName}...*`
    });

    for (const stage of stages) {
        await new Promise(r => setTimeout(r, stage.delay));
        try {
            await conn.sendMessage(m.chat, {
                text: `💀 *تهكير ${userName}*\n\n${stage.icon} ${stage.text}`,
                edit: msg.key
            });
        } catch (e) {
            msg = await conn.sendMessage(m.chat, {
                text: `💀 *تهكير ${userName}*\n\n${stage.icon} ${stage.text}`
            });
        }
    }

    // ─── بناء تقرير التهكير ───
    const randomPass = (length) => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    };

    const randomPhone = () => {
        const nums = ['055', '056', '057', '058', '059', '050', '053', '054'];
        return nums[Math.floor(Math.random() * nums.length)] + Math.floor(Math.random() * 10000000).toString().padStart(7, '0');
    };

    const randomEmail = (name) => {
        const domains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'];
        const cleanName = name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        return cleanName + Math.floor(Math.random() * 999) + '@' + domains[Math.floor(Math.random() * domains.length)];
    };

    const randomLocation = () => {
        const cities = [
            'الرياض، المملكة العربية السعودية',
            'جدة، المملكة العربية السعودية',
            'الدمام، المملكة العربية السعودية',
            'مكة المكرمة، المملكة العربية السعودية',
            'المدينة المنورة، المملكة العربية السعودية',
            'الدوحة، قطر',
            'أبو ظبي، الإمارات العربية المتحدة',
            'دبي، الإمارات العربية المتحدة',
            'الكويت، الكويت',
            'مسقط، سلطنة عمان'
        ];
        return cities[Math.floor(Math.random() * cities.length)];
    };

    const ipAddress = `192.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
    const device = ['iPhone 15 Pro Max', 'Samsung Galaxy S24 Ultra', 'Google Pixel 8 Pro', 'OnePlus 12', 'Xiaomi 14 Pro'][Math.floor(Math.random() * 5)];
    const browser = ['Chrome 122', 'Firefox 123', 'Safari 17', 'Edge 121', 'Opera 106'][Math.floor(Math.random() * 5)];
    const os = ['iOS 17.4', 'Android 14', 'Windows 11', 'macOS Sonoma'][Math.floor(Math.random() * 4)];

    const report = `
💀 *تـقـريـر الاخـتـراق*

📋 *البيانات المستخرجة من ${userName}:*

🆔 *الرقم:* +${targetNum}
📧 *البريد الإلكتروني:* ${randomEmail(userName)}
🔑 *كلمة المرور:* ${randomPass(12)}
📞 *رقم الطوارئ:* ${randomPhone()}
📍 *الموقع:* ${randomLocation()}
🌐 *عنوان IP:* ${ipAddress}
📱 *الجهاز:* ${device}
💻 *المتصفح:* ${browser}
🖥️ *نظام التشغيل:* ${os}

📂 *الملفات المسروقة:*
├─ 📸 صور شخصية: 47 ملف
├─ 📹 فيديوهات: 23 ملف
├─ 📄 مستندات: 15 ملف
├─ 💬 محادثات واتساب: 12,847 رسالة
└─ 🔑 كلمات مرور محفوظة: 9 كلمة

👥 *جهات الاتصال المسروقة:* ${Math.floor(Math.random() * 200) + 50} جهة اتصال

💾 *حجم البيانات:* ${(Math.random() * 500 + 100).toFixed(2)} MB

💀 *تم اختراق ${userName} بنجاح!*`;

    await conn.sendMessage(m.chat, {
        text: report,
        mentions: [targetUser]
    });

    await conn.sendMessage(m.chat, { react: { text: '☠️', key: m.key } });
};

handler.command = ['تهكير', 'اختراق', 'hack'];
handler.group = true;
handler.tags = ['fun'];

export default handler;