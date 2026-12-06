const handler = async (m, { conn }) => {
  let targetLid = m.mentionedJid?.[0] || m.quoted?.sender;
  let targetJid = m.lid2jid(targetLid);

  if (!targetJid || !targetLid) return m.reply('⚠️ *يرجى منشن الشخص أو الرد على رسالته* ⚠️');

  const user = (await conn.groupMetadata(m.chat)).participants.find(
    p => p.id === targetLid || p.phoneNumber === targetJid
  );

  if (!user) return m.reply("❌ المستخدم غير موجود في الجروب");

  db.groups[m.chat] ??= {};
  db.groups[m.chat].warnings ??= {};

  const id = user.phoneNumber;
  const jid = targetLid;

  const warnCount = db.groups[m.chat].warnings[id] =
    (db.groups[m.chat].warnings[id] || 0) + 1;

  await conn.sendMessage(m.chat, {
    text: `⚠️ تم إعطاء إنذار

👤: @${id.split("@")[0]}
📊 عدد الإنذارات: ${warnCount}`,
    mentions: [jid]
  }, { quoted: global.reply_status });
};

handler.before = async (m, { conn }) => {
  const g = global.db?.groups?.[m.chat];
  if (!g?.warnings) return false;

  // نفس المفتاح المستخدم عند تخزين الإنذار (phoneNumber / jid)
  const user = m.lid2jid ? m.lid2jid(m.sender) : m.sender;

  if (!g.warnings[user] || g.warnings[user] < 3) return false;

  try {
    await conn.groupParticipantsUpdate(m.chat, [m.sender], "remove");
    await conn.sendMessage(m.chat, {
      text: `🚫 @${user.split("@")[0]} انت خالفت القوانين، دلوقتي هنطردك`,
      mentions: [m.sender]
    }, { quoted: global.reply_status });
    delete g.warnings[user];
  } catch {
    // البوت غير مشرف: ما يقدر يطرد، الإنذارات تبقى مخزنة
  }

  return false;
};

handler.command = ["انذار", "تحذير", "warn"];
handler.usage = ['انذار'];
handler.category = "admin";
handler.admin = true; // الشخص اللي يكتب الأمر لازم يكون مشرف
// تم حذف handler.botAdmin = true

export default handler;