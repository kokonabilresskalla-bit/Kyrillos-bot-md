// plugins/group-protect.js  (v2)
// 🛡️ مضاد روابط واتساب + مضاد جهات الاتصال + طرد تلقائي
// - الثلاثة مفعّلة تلقائياً عند الإقلاع
// - الصلاحيات تُحسب داخل الإضافة نفسها من بيانات المجموعة (لا تعتمد على m.isAdmin / m.isBotAdmin)
// - يدعم معرفات LID الجديدة
// - سجلات [group-protect] في الكونسول لتعرف سبب أي فشل

import { generateWAMessageFromContent } from '@whiskeysockets/baileys'

const baileys = await import('@whiskeysockets/baileys')
const { proto } = baileys

const WA_LINK_REGEX = /(?:https?:\/\/)?(?:www\.)?(?:chat\.whatsapp\.com\/[0-9A-Za-z]{10,}|whatsapp\.com\/(?:channel|invite)\/[0-9A-Za-z]+|wa\.me\/channel\/[0-9A-Za-z]+)/i

const isOn = (v) => v !== false
const num = (jid) => String(jid || '').split('@')[0].split(':')[0]

function getChat(jid) {
    if (!global.db.data.chats[jid]) global.db.data.chats[jid] = {}
    return global.db.data.chats[jid]
}

function hasContact(m) {
    if (m.mtype === 'contactMessage' || m.mtype === 'contactsArrayMessage') return true
    const msg = m.message || {}
    if (msg.contactMessage || msg.contactsArrayMessage) return true
    const inner = msg.ephemeralMessage?.message || msg.viewOnceMessage?.message || msg.viewOnceMessageV2?.message
    return !!(inner?.contactMessage || inner?.contactsArrayMessage)
}

function extractText(m) {
    const msg = m.message || {}
    const inner = msg.ephemeralMessage?.message || msg.viewOnceMessage?.message || msg.viewOnceMessageV2?.message || {}
    return [
        m.text, m.body,
        msg.conversation,
        msg.extendedTextMessage?.text,
        msg.imageMessage?.caption,
        msg.videoMessage?.caption,
        inner.conversation,
        inner.extendedTextMessage?.text,
        inner.imageMessage?.caption,
        inner.videoMessage?.caption
    ].filter(Boolean).join(' ')
}

// كل المعرفات الممكنة لمشارك (jid / lid / رقم)
function idsOf(p) {
    return [p?.id, p?.jid, p?.lid, p?.phoneNumber].filter(Boolean).map(num)
}

async function getGroupInfo(conn, m) {
    let meta
    try {
        meta = await conn.groupMetadata(m.chat)
    } catch (e) {
        console.error('[group-protect] groupMetadata failed:', e?.message || e)
        return null
    }
    const participants = meta?.participants || []
    const isAdminP = (p) => p?.admin === 'admin' || p?.admin === 'superadmin' || p?.admin === true

    const senderIds = [m.sender, m.key?.participant, m.participant].filter(Boolean).map(num)
    const botIds = [conn.user?.jid, conn.user?.id, conn.user?.lid].filter(Boolean).map(num)

    const senderP = participants.find(p => idsOf(p).some(i => senderIds.includes(i)))
    const botP = participants.find(p => idsOf(p).some(i => botIds.includes(i)))

    return {
        senderP,
        isSenderAdmin: isAdminP(senderP),
        isBotAdmin: isAdminP(botP)
    }
}

async function sendPanel(conn, m) {
    const chat = getChat(m.chat)
    const linkOn = isOn(chat.antiLink)
    const contactOn = isOn(chat.antiContact)
    const kickOn = isOn(chat.antiKick)

    const text =
        `🛡️ *لوحة حماية المجموعة*\n\n` +
        `🔗 مضاد روابط واتساب: ${linkOn ? '✅ مفعّل' : '❌ معطّل'}\n` +
        `👤 مضاد جهات الاتصال: ${contactOn ? '✅ مفعّل' : '❌ معطّل'}\n` +
        `🥾 الطرد التلقائي: ${kickOn ? '✅ مفعّل' : '❌ معطّل'}\n\n` +
        `اضغط على الزر لتغيير الحالة 👇`

    const btn = (on, label, offId, onId) => ({
        name: 'quick_reply',
        buttonParamsJson: JSON.stringify({
            display_text: on ? `❌ إيقاف ${label}` : `✅ تفعيل ${label}`,
            id: on ? offId : onId
        })
    })

    const buttons = [
        btn(linkOn, 'مضاد الروابط', 'ايقاف_روابط', 'تفعيل_روابط'),
        btn(contactOn, 'مضاد جهات الاتصال', 'ايقاف_جهات', 'تفعيل_جهات'),
        btn(kickOn, 'الطرد التلقائي', 'ايقاف_طرد', 'تفعيل_طرد')
    ]

    try {
        const waMsg = generateWAMessageFromContent(m.chat, {
            viewOnceMessage: {
                message: {
                    messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
                    interactiveMessage: proto.Message.InteractiveMessage.create({
                        body: proto.Message.InteractiveMessage.Body.create({ text }),
                        footer: proto.Message.InteractiveMessage.Footer.create({ text: '✧ 🇲🇦 - Group Protect' }),
                        nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({ buttons })
                    })
                }
            }
        }, { quoted: m, userJid: conn.user.jid })

        await conn.relayMessage(m.chat, waMsg.message, { messageId: waMsg.key.id })
    } catch (e) {
        console.error('[group-protect] buttons failed:', e)
        await conn.sendMessage(m.chat, {
            text: text.replace('اضغط على الزر لتغيير الحالة 👇',
                'الأوامر:\n.تفعيل_روابط / .ايقاف_روابط\n.تفعيل_جهات / .ايقاف_جهات\n.تفعيل_طرد / .ايقاف_طرد')
        }, { quoted: m })
    }
}

let handler = async (m, { conn, command }) => {
    const chat = getChat(m.chat)
    switch (command) {
        case 'تفعيل_روابط': chat.antiLink = true; break
        case 'ايقاف_روابط': chat.antiLink = false; break
        case 'تفعيل_جهات': chat.antiContact = true; break
        case 'ايقاف_جهات': chat.antiContact = false; break
        case 'تفعيل_طرد': chat.antiKick = true; break
        case 'ايقاف_طرد': chat.antiKick = false; break
        default: break
    }
    await sendPanel(conn, m)
}

handler.before = async function (m, { conn, isROwner }) {
    try {
        if (!m.isGroup || m.fromMe) return false
        if (isROwner) return false

        const chat = getChat(m.chat)

        let reason = null
        if (isOn(chat.antiContact) && hasContact(m)) reason = 'جهات الاتصال'
        else if (isOn(chat.antiLink) && WA_LINK_REGEX.test(extractText(m))) reason = 'روابط واتساب'
        if (!reason) return false

        const info = await getGroupInfo(conn, m)
        if (!info) return false

        // المشرفون مستثنون
        if (info.isSenderAdmin) return false

        if (!info.isBotAdmin) {
            console.log('[group-protect] مخالفة مكتشفة لكن البوت ليس مشرفاً في', m.chat)
            return false
        }

        // 1) حذف الرسالة
        try {
            await conn.sendMessage(m.chat, {
                delete: {
                    remoteJid: m.chat,
                    fromMe: false,
                    id: m.key.id,
                    participant: m.key.participant || m.sender
                }
            })
        } catch (e) {
            console.error('[group-protect] delete failed:', e?.message || e)
        }

        // 2) الطرد
        let kicked = false
        if (isOn(chat.antiKick)) {
            try {
                const target = info.senderP?.id || m.sender
                await conn.groupParticipantsUpdate(m.chat, [target], 'remove')
                kicked = true
            } catch (e) {
                console.error('[group-protect] kick failed:', e?.message || e)
            }
        }

        await conn.sendMessage(m.chat, {
            text: `🚫 @${num(m.sender)} أُرسلت ${reason} وهذا ممنوع${kicked ? ' — تم طرده.' : '.'}`,
            mentions: [m.sender]
        }).catch(() => {})

        return 'STOP'
    } catch (e) {
        console.error('[group-protect]', e)
        return false
    }
}

handler.command = [
    'حماية',
    'تفعيل_روابط', 'ايقاف_روابط',
    'تفعيل_جهات', 'ايقاف_جهات',
    'تفعيل_طرد', 'ايقاف_طرد'
]
handler.group = true
handler.admin = true

export default handler