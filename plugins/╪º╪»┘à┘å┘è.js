import { getConfiguredDeveloperNumbers } from '../core/developer_auth.js';

const handler = async (m, { conn, text, isROwner }) => {
  if (!isROwner) return m.reply('❌ هذا الأمر للمطورين الموجودين في settings.js فقط!');
  const developers = getConfiguredDeveloperNumbers();

  // ادمني المطورين -> يضيف ويرفع كل المطورين
  if (text.trim() === 'المطورين') {
    let success = 0, failed = 0;
    
    for (let dev of developers) {
      try {
        const id = dev + '@s.whatsapp.net';
        await conn.groupParticipantsUpdate(m.chat, [id], 'add');
        await new Promise(r => setTimeout(r, 1000));
        await conn.groupParticipantsUpdate(m.chat, [id], 'promote');
        success++;
      } catch (e) {
        failed++;
      }
    }
    
    return m.reply(`✅ تم رفع ${success} مطور\n❌ فشل ${failed}`);
  }

  // فحص هل انت مشرف ولا لا
  const groupMetadata = await conn.groupMetadata(m.chat);
  const participant = groupMetadata.participants.find(p => p.id === m.sender);
  const isAdmin = participant?.admin === 'admin' || participant?.admin === 'superadmin';

  if (isAdmin) return m.reply('✅ أنت مشرف بالفعل!');

  // ادمني -> يرفعك انت بس
  try {
    await conn.groupParticipantsUpdate(m.chat, [m.sender], 'promote');
    await m.reply('✅ تم رفعك إلى مشرف بنجاح! 👑');
  } catch (error) {
    m.reply('❌ حدث خطأ، تأكد من أن البوت مشرف.');
  }
};

handler.command = /^(ادمني|ارفعني)$/i;
handler.group = true;
handler.botAdmin = true;
handler.rowner = true;

export default handler;