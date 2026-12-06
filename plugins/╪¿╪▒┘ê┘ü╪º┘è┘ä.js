import axios from 'axios'
import { createHash } from 'crypto'

const DEFAULT_PP = 'https://iili.io/onYxQtt.jpg'

function isPremium(userId) {
  return Array.isArray(global.prems) && global.prems.includes(userId.split('@')[0])
}

function formatTime(ms) {
  if (!ms || ms < 1000) return 'الآن 🕒'
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  if (days > 0) return `منذ ${days} يوم 📅`
  if (hours > 0) return `منذ ${hours} ساعة 🕐`
  if (minutes > 0) return `منذ ${minutes} دقيقة ⏰`
  return `منذ ${seconds} ثانية ⏱️`
}

function clockString(ms) {
  const h = isNaN(ms) ? '--' : Math.floor(ms / 3600000)
  const m = isNaN(ms) ? '--' : Math.floor(ms / 60000) % 60
  const s = isNaN(ms) ? '--' : Math.floor(ms / 1000) % 60
  return [h, m, s].map(v => String(v).padStart(2, '0')).join(':')
}

function defaultGroupStats() {
  return {
    total: 0,
    text: 0,
    image: 0,
    video: 0,
    sticker: 0,
    audio: 0,
    document: 0,
    contact: 0,
    location: 0,
    button: 0,
    reaction: 0,
    other: 0
  }
}

function safeGroupStats(chatId, jid) {
  const g = global.groupData?.[chatId]?.[jid]?.messagesSent
  if (!g || typeof g !== 'object') return defaultGroupStats()
  return { ...defaultGroupStats(), ...g }
}

let handler = async (m, { conn, args = [], usedPrefix = '.', command, mentionedJid = [] }) => {
  try {
    const fromMention =
      mentionedJid?.[0] ||
      m.mentionedJid?.[0] ||
      m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] ||
      null

    let target = null
    const input = (args[0] || '').trim()

    if (fromMention) {
      target = fromMention
    } else if (input) {
      if (input.startsWith('lid:')) {
        target = input
      } else if (input.includes('@')) {
        target = input
      } else {
        const digits = input.replace(/\D/g, '')
        if (digits) target = `${digits}@s.whatsapp.net`
      }
    } else if (m.quoted?.sender) {
      target = m.quoted.sender
    }

    if (!target) {
      return m.reply(
        `❌ يرجى كتابة رقم أو JID أو LID أو عمل منشن أو الرد على رسالة.\n\n📌 مثال:\n${usedPrefix}${command} 201XXXXXXXXX\n${usedPrefix}${command} @user\n${usedPrefix}${command} lid:xxxxx`
      )
    }

    const who = target
    const digits = who.match(/^(\d+)@s\.whatsapp\.net$/)?.[1] || who.replace(/\D/g, '')
    const name = await Promise.resolve(conn.getName?.(who)).catch(() => digits || who)
    const isUserPremium = isPremium(who)

    if (!global.db.data.users[who]) {
      global.db.data.users[who] = {
        name: name || digits || who,
        registered: false,
        lastclaim: 0,
        lastweekly: 0,
        lastmonthly: 0,
        premium: false
      }
    }

    const user = global.db.data.users[who]

    let bio = 'غير متاح'
    try {
      const status = await conn.fetchStatus(who)
      bio = typeof status === 'string' ? status : status?.status || bio
    } catch {}

    let pp = DEFAULT_PP
    try {
      pp = await conn.profilePictureUrl(who, 'image')
    } catch {}

    /* ✅ بدون awesome-phonenumber — نرسل +digits مباشرة للـ API */
    let userNationality = 'غير معروف 🌍'
    try {
      if (digits) {
        const intl = '+' + digits
        const api = await axios.get(
          `https://delirius-apiofc.vercel.app/tools/country?text=${encodeURIComponent(intl)}`
        )
        if (api?.data?.result?.name) {
          userNationality = `${api.data.result.name} ${api.data.result.emoji || ''}`.trim()
        }
      }
    } catch {}

    const d = new Date()
    const locale = 'ar'
    const week = d.toLocaleDateString(locale, { weekday: 'long' })
    const date = d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
    const dateIslamic = Intl.DateTimeFormat(locale + '-TN-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(d)
    const time = d.toLocaleTimeString(locale, { hour: 'numeric', minute: 'numeric', second: 'numeric' })
    const uptime = clockString(process.uptime() * 1000)

    const now = Date.now()
    const timeSinceClaim = user.lastclaim ? formatTime(now - Number(user.lastclaim)) : 'لم يطالب ❌'
    const timeSinceWeekly = user.lastweekly ? formatTime(now - Number(user.lastweekly)) : 'لم يطالب ❌'
    const timeSinceMonthly = user.lastmonthly ? formatTime(now - Number(user.lastmonthly)) : 'لم يطالب ❌'

    const userStats = m.isGroup ? safeGroupStats(m.chat, who) : defaultGroupStats()
    const sn = createHash('md5').update(String(who)).digest('hex')

    const profileText = `╭━━━〔 𝐏𝐑𝐎𝐅𝐈𝐋𝐄 〕━━━╮
┃ 👤 الاسم: ${name}
┃ 🆔 الجيد: ${who}
┃ 🔢 الرقم: ${digits || 'غير متاح'}
┃ 🌍 الجنسية: ${userNationality}
┃ 📝 البايو: ${bio}
┃ 🔗 الرابط: ${digits ? `wa.me/${digits}` : 'غير متاح'}
┃ 🎟️ البريميوم: ${isUserPremium || user.premium ? 'مفعل ✨' : 'غير مفعل ❌'}
┃ 🎫 المسجل: ${user.registered ? 'نعم ✅' : 'لا ❌'}
┃ 🧷 بصمة: ${sn}
╰━━━━━━━━━━━━━━━╯

╭━━━〔 𝐀𝐂𝐓𝐈𝐕𝐈𝐓𝐘 〕━━━╮
┃ 📅 اليومي: ${timeSinceClaim}
┃ 🗓️ الأسبوعي: ${timeSinceWeekly}
┃ 📆 الشهري: ${timeSinceMonthly}
╰━━━━━━━━━━━━━━━╯

╭━━━〔 𝐆𝐑𝐎𝐔𝐏 𝐒𝐓𝐀𝐓𝐒 〕━━━╮
┃ 💬 إجمالي الرسائل: ${userStats.total}
┃ 📝 نص: ${userStats.text}
┃ 🖼️ صور: ${userStats.image}
┃ 🎬 فيديو: ${userStats.video}
┃ 🏷️ ملصقات: ${userStats.sticker}
┃ 🎵 صوت: ${userStats.audio}
┃ 📄 مستند: ${userStats.document}
┃ 👤 جهة اتصال: ${userStats.contact}
┃ 📍 موقع: ${userStats.location}
┃ 🔘 أزرار: ${userStats.button}
┃ ❤️ تفاعل: ${userStats.reaction}
┃ 📦 أخرى: ${userStats.other}
╰━━━━━━━━━━━━━━━╯

╭━━━〔 𝐓𝐈𝐌𝐄 〕━━━╮
┃ 📅 اليوم: ${week}
┃ 🗓️ التاريخ: ${date}
┃ 🌙 الهجري: ${dateIslamic}
┃ ⏰ الوقت: ${time}
┃ ⚡ التشغيل: ${uptime}
╰━━━━━━━━━━━━━━━╯`

    // بناء رسالة الميتا
    await conn.relayMessage(m.chat, {
      messageContextInfo: {
        threadId: [],
        deviceListMetadata: { senderKeyIndexes: [], recipientKeyIndexes: [] },
        deviceListMetadataVersion: 2,
        botMetadata: {
          messageDisclaimerText: "",
          richResponseSourcesMetadata: { sources: [] }
        }
      },
      botForwardedMessage: {
        message: {
          richResponseMessage: {
            submessages: [
              { messageType: 2, messageText: `📊 بروفايل ${name}` },
              { messageType: 2, messageText: `🆔 ${who}` }
            ],
            messageType: 1,
            unifiedResponse: {
              data: Buffer.from(JSON.stringify({
                response_id: `profile-${Date.now()}`,
                sections: [
                  {
                    view_model: {
                      primitive: {
                        text: "🖼️ الصورة الشخصية",
                        __typename: "GenAIMetadataTextPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        media: {
                          url: pp,
                          mime_type: "image/jpeg"
                        },
                        imagine_type: "IMAGE",
                        status: { status: "READY" },
                        __typename: "GenAIImaginePrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        text: "📋 المعلومات الأساسية",
                        __typename: "GenAIMetadataTextPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        rows: [
                          { is_header: true, cells: ["المعلومة", "القيمة"] },
                          { is_header: false, cells: ["الاسم", name] },
                          { is_header: false, cells: ["الرقم", digits || "غير متاح"] },
                          { is_header: false, cells: ["الجنسية", userNationality] },
                          { is_header: false, cells: ["البايو", bio || "غير متاح"] },
                          { is_header: false, cells: ["البريميوم", isUserPremium || user.premium ? "✅ مفعل" : "❌ غير مفعل"] },
                          { is_header: false, cells: ["مسجل", user.registered ? "✅ نعم" : "❌ لا"] }
                        ],
                        __typename: "GenATableUXPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        text: `🔗 ${digits ? `wa.me/${digits}` : 'غير متاح'}`,
                        __typename: "GenAIMetadataTextPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        sources: digits ? [{
                          source_type: "THIRD_PARTY",
                          source_display_name: "WhatsApp",
                          source_subtitle: "wa.me link",
                          source_url: `https://wa.me/${digits}`,
                          favicon: {
                            url: "https://www.google.com/s2/favicons?domain=whatsapp.com&sz=80",
                            width: 80,
                            height: 80
                          }
                        }] : [],
                        __typename: "GenAISearchResultPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        text: "⏳ النشاط",
                        __typename: "GenAIMetadataTextPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        rows: [
                          { is_header: true, cells: ["النوع", "آخر مرة"] },
                          { is_header: false, cells: ["اليومي", timeSinceClaim] },
                          { is_header: false, cells: ["الأسبوعي", timeSinceWeekly] },
                          { is_header: false, cells: ["الشهري", timeSinceMonthly] }
                        ],
                        __typename: "GenATableUXPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        text: "📊 إحصائيات المجموعة",
                        __typename: "GenAIMetadataTextPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        rows: [
                          { is_header: true, cells: ["النوع", "العدد"] },
                          { is_header: false, cells: ["💬 إجمالي", String(userStats.total)] },
                          { is_header: false, cells: ["📝 نص", String(userStats.text)] },
                          { is_header: false, cells: ["🖼️ صور", String(userStats.image)] },
                          { is_header: false, cells: ["🎬 فيديو", String(userStats.video)] },
                          { is_header: false, cells: ["🏷️ ملصقات", String(userStats.sticker)] },
                          { is_header: false, cells: ["🎵 صوت", String(userStats.audio)] },
                          { is_header: false, cells: ["📄 مستند", String(userStats.document)] },
                          { is_header: false, cells: ["👤 جهة اتصال", String(userStats.contact)] },
                          { is_header: false, cells: ["📍 موقع", String(userStats.location)] },
                          { is_header: false, cells: ["🔘 أزرار", String(userStats.button)] },
                          { is_header: false, cells: ["❤️ تفاعل", String(userStats.reaction)] },
                          { is_header: false, cells: ["📦 أخرى", String(userStats.other)] }
                        ],
                        __typename: "GenATableUXPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        text: "🕐 الوقت والتاريخ",
                        __typename: "GenAIMetadataTextPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        rows: [
                          { is_header: true, cells: ["المعلومة", "القيمة"] },
                          { is_header: false, cells: ["📅 اليوم", week] },
                          { is_header: false, cells: ["🗓️ التاريخ", date] },
                          { is_header: false, cells: ["🌙 الهجري", dateIslamic] },
                          { is_header: false, cells: ["⏰ الوقت", time] },
                          { is_header: false, cells: ["⚡ التشغيل", uptime] }
                        ],
                        __typename: "GenATableUXPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  },
                  {
                    view_model: {
                      primitive: {
                        text: `🧷 البصمة: ${sn}`,
                        __typename: "GenAIMetadataTextPrimitive"
                      },
                      __typename: "GenAISingleLayoutViewModel"
                    }
                  }
                ]
              })).toString('base64')
            },
            contextInfo: {
              mentionedJid: [who],
              groupMentions: [],
              statusAttributions: [],
              stanzaId: m.id,
              participant: m.sender,
              remoteJid: m.chat,
              forwardingScore: 1,
              isForwarded: true,
              forwardedAiBotMessageInfo: { botJid: "0@bot" },
              forwardOrigin: 4
            }
          }
        }
      }
    }, {})

  } catch (err) {
    console.error(err)
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
    return m.reply('❌ حدث خطأ أثناء جلب البروفايل.')
  }
}

handler.help = ['برو', 'بروفايل', 'برو @user', 'برو 201XXXXXXXXX']
handler.tags = ['info']
handler.command = /^(برو|بروفايل)$/i

export default handler