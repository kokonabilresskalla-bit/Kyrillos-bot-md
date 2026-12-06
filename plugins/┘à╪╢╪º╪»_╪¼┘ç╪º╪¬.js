// plugins/anti-contact.js
// ⚡ KYRILLOS-MD - نظام حماية فوري ضد جهات الاتصال 💥

let contactRegex = /BEGIN:VCARD/i; // كشف بطاقات الاتصال

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🔥 أمر التحكم (تفعيل/تعطيل)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

let handler = async (m, { conn, text, isAdmin, isOwner }) => {

  if (!m.isGroup) {
    return conn.reply(m.chat, '🍁 *KYRILLOS-MD: "خطأ"*\n\n🔮 هذا الأمر يعمل فقط في المجموعات', m);
  }

  if (!isAdmin && !isOwner) {
    return conn.reply(m.chat, '🍁 *KYRILLOS-MD: "صلاحيات غير كافية"*\n\n🔮 هذا الأمر مخصص للمشرفين فقط', m);
  }

  if (!global.db || !global.db.data) {
    global.db = { data: { chats: {} } };
  }
  if (!global.db.data.chats) global.db.data.chats = {};
  if (!global.db.data.chats[m.chat]) {
    global.db.data.chats[m.chat] = { 
      antiContact: true // مفعل افتراضياً في كل المجموعات
    };
  }

  let chat = global.db.data.chats[m.chat];

  if (!text) {
    const currentStatus = chat.antiContact ? '🟢 مُفعل' : '🔴 مُعطل';
    return conn.reply(m.chat, `⚡ *KYRILLOS-MD: "نظام الحماية الفوري"*\n\n🔮 *الحالة:* ${currentStatus}\n\n📌 *.مضاد_جهات تفعيل*\n📌 *.مضاد_جهات تعطيل*\n\n⚡ *يعمل بسرعة البرق*`, m);
  }

  if (text === "تفعيل") {
    chat.antiContact = true;
    return conn.reply(m.chat, '⚡ *KYRILLOS-MD: "تم التفعيل"*\n\n🛡️ *الحماية الفورية مفعلة*\n⚡ *طرد فوري + حذف فوري لجهات الاتصال*', m);
  }

  if (text === "تعطيل") {
    chat.antiContact = false;
    return conn.reply(m.chat, '⚡ *KYRILLOS-MD: "تم التعطيل"*\n\n🔮 *تم إيقاف حماية جهات الاتصال*', m);
  }

  return conn.reply(m.chat, '🍁 *KYRILLOS-MD: "خطأ"*\n\n🔮 *استخدم:* تفعيل أو تعطيل', m);
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ⚡ نظام الكشف والطرد السريع (برق) - فقط جهات الاتصال
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export async function before(m, { conn, isAdmin, isBotAdmin }) {

  if (!m.isGroup) return;
  
  // التأكد من وجود جهة اتصال فقط
  if (!m.message?.contactMessage) return;

  if (!global.db || !global.db.data) {
    global.db = { data: { chats: {} } };
  }
  if (!global.db.data.chats) global.db.data.chats = {};
  if (!global.db.data.chats[m.chat]) {
    global.db.data.chats[m.chat] = { 
      antiContact: true // مفعل افتراضياً
    };
  }

  let chat = global.db.data.chats[m.chat];
  
  // إذا كان النظام معطلاً في هذه المجموعة
  if (!chat.antiContact) return;
  
  // البوت يجب أن يكون مشرف
  if (!isBotAdmin) {
    console.log('⚠️ البوت ليس مشرفاً في المجموعة');
    return;
  }
  
  // المشرفين لا يطردون
  if (isAdmin) return;

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // ⚡ استخراج معلومات جهة الاتصال
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  let contactName = m.message.contactMessage.displayName || 'بدون اسم';
  let vcard = m.message.contactMessage.vcard || '';
  let contactNumber = 'رقم غير معروف';
  
  const vcardMatch = vcard.match(/TEL;.*?:(\+?\d+)/);
  if (vcardMatch) {
    contactNumber = vcardMatch[1];
  }

  const sender = m.sender;
  const chatId = m.chat;
  
  // استخراج اسم المرسل (حتى لو مستخدم يوزرنيم)
  let senderName = 'مستخدم';
  try {
    const contact = await conn.contactExist(sender);
    if (contact) {
      senderName = contact.name || contact.subject || sender.split('@')[0];
    }
  } catch (e) {
    senderName = sender.split('@')[0];
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // ⚡ حذف + طرد فوري (بسرعة البرق) - تنفيذ متوازي
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  // رسالة التحذير قبل الطرد
  await conn.reply(chatId,
    `📎 *إنذار! جهة اتصال ممنوعة!*\n\n⚠️ *@${sender.split('@')[0]}* قام بمشاركة جهة اتصال.\n💀 *سيتم الطرد الوشيك...*`,
    m,
    { mentions: [sender] }
  );

  try {
    // 1. حذف الرسالة (فوري)
    await conn.sendMessage(chatId, {
      delete: {
        remoteJid: chatId,
        fromMe: false,
        id: m.key.id,
        participant: sender
      }
    }).catch(() => {});

    // 2. طرد العضو (فوري)
    await conn.groupParticipantsUpdate(chatId, [sender], "remove").catch(() => {});

    // 3. رسالة التأكيد
    await conn.reply(chatId,
      `⚡ *KYRILLOS-MD: "تم الطرد السريع"*\n\n🚫 *المرسل:* ${senderName}\n📇 *جهة الاتصال:* ${contactName}\n📱 *الرقم:* ${contactNumber}\n\n⚡ *تم الحذف والطرد فوراً (سرعة البرق)*\n🛡️ *نظام الحماية الفوري*`,
      m
    );

  } catch (e) {
    // رسالة خطأ عند عدم التمكن من الطرد
    await conn.reply(chatId,
      `🚫 *خطأ أثناء محاولة الطرد:*\n${e.message || e}`,
      m
    );
  }

  return true;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📋 معلومات الأمر
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

handler.help = ['مضاد_جهات <تفعيل/تعطيل>'];
handler.tags = ['group'];
handler.command = /^مضاد_جهات$/i;
handler.group = true;
handler.botAdmin = true;
handler.admin = true;

export default handler;