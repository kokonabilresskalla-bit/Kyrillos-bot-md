/* ═══════════════════════════════════════════════════════════
   🧩 قسم الإضافات الجديدة — .ق13
   📁 /home/container/plugins/قسم-الاضافات.js
   يعرض أوامر: xo2 · skygame · ترانست · dino · virustotal · SCF
               deen-azan · ptv-Edite · RGB · ماريو · kuro
   ═══════════════════════════════════════════════════════════ */

import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys'

const BOT_NAME = 'KYRILLOS-MD'
const CHANNEL_JID = (global.channelJid || '')
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD'

/* [العنوان في القائمة، الأمر الذي يُرسَل عند الضغط] */
const GAMES_HTML = [
    ['🦖 ديناصور', '.dino'],
    ['🍄 ماريو', '.mario'],
    ['☁️ سكاي', '.skygame']
]
const GAMES_GROUP = [
    ['❌⭕ إكس أو', '.xo']
]
const TOOLS = [
    ['🌐 ترجمة', '.ترانست'],
    ['🦠 فحص فيروسات', '.فحص'],
    ['🌈 نص ملوّن', '.rgb'],
    ['💜 ستاتس كلوز', '.كلوز الوان']
]
const ANIME = [
    ['🎬 إيديت أنمي', '.بوتي']
]

const handler = async (m, { conn }) => {
    try {
        await conn.sendMessage(m.chat, { react: { text: '🧩', key: m.key } })

        const text =
`𖤐 ═══════════ 𖤐
⛧ 🧩 قسم الإضافات ⛧
${BOT_NAME}
𖤐 ═══════════ 𖤐
🕹️ *ألعاب HTML*
◈ .dino  |  .ديناصور
◈ .mario  |  .ماريو
◈ .skygame  |  .sky
𖤐 ═══════════ 𖤐
🎮 *ألعاب جماعية*
◈ .xo  |  .tictactoe
𖤐 ═══════════ 𖤐
🛠️ *أدوات*
◈ .ترانست <نص>
◈ .فحص <رابط>  (أو رد على ملف)
◈ .rgb <نص>  |  .رينبو
◈ .كلوز <إيموجي> <خلفية> <خط> <لون> <نص>
   ↳ للمشرفين فقط · اكتب .كلوز الوان للأرقام
𖤐 ═══════════ 𖤐
🎬 *أنمي*
◈ .بوتي <كلمة>  |  .انم
𖤐 ═══════════ 𖤐
🕌 *تلقائي (بدون أمر)*
◈ تنبيه أذان الصلاة في المجموعات
𖤐 ═══════════ 𖤐
👑 ┆KYRILLOS-MD ┆ 👑`

        const toRows = (list, desc) => list.map(([title, id]) => ({ title, description: desc, id }))

        const buttons = [{
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
                title: '🧩 اختر أمراً',
                sections: [
                    { title: '🕹️ ألعاب HTML', rows: toRows(GAMES_HTML, 'KYRILLOS-MD') },
                    { title: '🎮 ألعاب جماعية', rows: toRows(GAMES_GROUP, 'KYRILLOS-MD') },
                    { title: '🛠️ أدوات', rows: toRows(TOOLS, 'KYRILLOS-MD') },
                    { title: '🎬 أنمي', rows: toRows(ANIME, 'KYRILLOS-MD') }
                ]
            })
        }]

        const interactiveMessage = {
            body: { text },
            footer: { text: '𖤐 ⃝⃘︢︣֟፝ · ͟͟͞͞KYRILLOS-MD 𖤐' },
            header: { hasMediaAttachment: false },
            nativeFlowMessage: { buttons },
            contextInfo: {
                isForwarded: false,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: CHANNEL_JID,
                    serverMessageId: '',
                    newsletterName: CHANNEL_NAME
                }
            }
        }

        const msg = generateWAMessageFromContent(
            m.chat,
            { viewOnceMessage: { message: { interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage) } } },
            { userJid: conn.user?.jid, quoted: m }
        )
        await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })

    } catch (e) {
        console.error('[قسم-الاضافات]', e)
        await conn.sendMessage(m.chat, { text: `❌ تعذّر عرض القسم: ${e.message?.slice(0, 100) || 'خطأ غير معروف'}` }, { quoted: m })
    }
}

handler.help = ['اضافات']
handler.tags = ['main']
handler.command = ['ق13', 'اضافات', 'الاضافات']

export default handler