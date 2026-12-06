import { createRequire as __cr } from 'module'
import { fileURLToPath as __fu } from 'url'
import __pp from 'path'
const require = __cr(import.meta.url)
const __filename = __fu(import.meta.url)
const __dirname = __pp.dirname(__fu(import.meta.url))
const module = { exports: {} }
let exports = module.exports
const tt = "\n> 𝐶𝑜𝑚𝑚𝑎𝑛𝑑 𝑏𝑦 ⏤͟͟͞͞𝑁𝑜𝑢𝑟 𝑑𝑒𝑣 🦇🤍"

module.exports = {
  command: /^(اضف-ميتا)$/i,
  
  handler: async (ctx) => {
    try {
      const groupJid = ctx.remoteJid;

      if (!groupJid.endsWith("@g.us")) {
        return await ctx.reply(groupJid, { text: `هذا الأمر مخصص للمجموعات فقط.${tt}` });
      }

      const res = await ctx.conn.groupParticipantsUpdate(
        groupJid,
        ["867051314767696@bot"],
        "add"
      );

      await ctx.reply(groupJid, { text: `تمت إضافة Meta AI إلى المجموعة بنجاح. ✅${tt}` });
      
    } catch (e) {
      console.error(e);
      await ctx.reply(ctx.remoteJid, { text: String(e?.stack || e) });
    }
  }
};
export default module.exports