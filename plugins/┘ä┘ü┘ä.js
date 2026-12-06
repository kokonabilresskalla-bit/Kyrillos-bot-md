/* ═══════════════════════════════════════════════════════════
   🍁 𝐘𝐔-𝐆𝐈-𝐎𝐇! 𝐁𝐎𝐓 — نظام المستوى
   📁 /home/container/plugins/لفل.js
   ✅ هوية شيطانية | مناسب للهاتف | بدون مسافات
   ═══════════════════════════════════════════════════════════ */

import { canLevelUp, xpRange } from '../lib/levelling.js'
import fetch from 'node-fetch'

/* ═══════════════════════════════════════════
   🍁 الهوية
   ═══════════════════════════════════════════ */
const EMOJI = '🍁';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';

/* ═══════════════════════════════════════════
   🛡️ تهيئة المستخدم
   ═══════════════════════════════════════════ */
function initUser(user) {
    if (!user) user = {}
    if (typeof user.exp !== 'number') user.exp = 0
    if (typeof user.level !== 'number') user.level = 0
    if (typeof user.points !== 'number') user.points = 0
    if (typeof user.monedas !== 'number') user.monedas = 0
    if (typeof user.role !== 'string') user.role = 'متدرب'
    return user
}

/* ═══════════════════════════════════════════
   🎯 المعالج
   ═══════════════════════════════════════════ */
let handler = async (m, { conn }) => {
    /* ─── جلب الصورة ─── */
    let img = await (await fetch(`https://iili.io/onYIKep.jpg`)).buffer()
    
    /* ─── تهيئة قاعدة البيانات ─── */
    if (!global.db.data.users) global.db.data.users = {}
    if (!global.db.data.users[m.sender]) global.db.data.users[m.sender] = {}
    
    let user = global.db.data.users[m.sender]
    user = initUser(user)
    
    let name = conn.getName(m.sender)
    const multiplier = typeof global.multiplier === 'number' ? global.multiplier : 85

    /* ─── حفظ المستوى قبل التحديث ─── */
    let before = user.level * 1

    /* ─── رفع المستوى ─── */
    while (canLevelUp(user.level, user.exp, multiplier)) {
        user.level++
    }

    /* ═══════════════════════════════════════════
       1. لم يرتفع المستوى
       ═══════════════════════════════════════════ */
    if (before === user.level) {
        let { min, xp, max } = xpRange(user.level, multiplier)
        let currentXP = (user.exp - min) || 0
        let neededXP = (max - user.exp) || 0
        
        let txt = `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ─── المستوى ───
◈ الاسم: ${name}
◈ المستوى: ${user.level}
◈ الخبرة: ${currentXP} / ${xp}
🍁 ═══════════ 🍁
⛧ تحتاج: ${neededXP} XP
◈ تفاعل أكثر لجمع الخبرة
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`.trim()

        await conn.sendMessage(m.chat, {
            image: img,
            caption: txt,
            contextInfo: {
                isForwarded: false,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: CHANNEL_JID,
                    serverMessageId: '',
                    newsletterName: CHANNEL_NAME
                }
            }
        }, { quoted: m })

        return
    }

    /* ═══════════════════════════════════════════
       2. ارتفع المستوى
       ═══════════════════════════════════════════ */
    if (!user.role) user.role = 'متدرب'

    let txt = `🍁 ═══════════ 🍁
⛧ KYRILLOS-MD ⛧
🍁 ═══════════ 🍁
☠ ─── ارتقاء مستوى ───
◈ الاسم: ${name}
◈ المستوى: ${before} ➔ ${user.level}
◈ الرتبة: ${user.role}
◈ التاريخ: ${new Date().toLocaleString('ar-EG')}
🍁 ═══════════ 🍁
⛧ كلما تفاعلت أكثر زاد مستواك
🍁 ═══════════ 🍁
👑 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐅𝐈𝐄𝐋𝐃 👑`.trim()

    await conn.sendMessage(m.chat, {
        image: img,
        caption: txt,
        contextInfo: {
            isForwarded: false,
            forwardedNewsletterMessageInfo: {
                newsletterJid: CHANNEL_JID,
                serverMessageId: '',
                newsletterName: CHANNEL_NAME
            }
        }
    }, { quoted: m })
}

/* ✅ الإعدادات */
handler.help = ['level', 'مستوى']
handler.tags = ['اقتصاد', 'rpg']
handler.command = ['مستوى', 'lvl', 'levelup', 'level', 'لفل']
handler.register = true

export default handler