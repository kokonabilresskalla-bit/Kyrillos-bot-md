// plugins/group-antispam.js
// 🚫 مضاد السبام — يُتحكم فيه من أمر .مضادات (المفتاح: antiSpam) لكل مجموعة

const userSpamData = {}
let handler = m => m
handler.before = async function (m, { conn, isAdmin, isBotAdmin, isOwner, isROwner, isPrems }) {
const chat = global.db.data.chats[m.chat]
// يعمل فقط في المجموعات وعندما يكون مفعلاً من .مضادات
if (!m.isGroup || chat?.antiSpam !== true) return
if (chat.modoadmin) return
if (isOwner || isROwner || isAdmin || !isBotAdmin || isPrems) return

let user = global.db.data.users[m.sender] || (global.db.data.users[m.sender] = {})
const sender = m.sender
const currentTime = new Date().getTime()
const timeWindow = 5000 // النافذة الزمنية
const messageLimit = 10 // عدد الرسائل داخل النافذة

let time, time2, time3, motive
time = 30000 // 30 ثانية
time2 = 60000 // دقيقة
time3 = 120000 // دقيقتان

if (!(sender in userSpamData)) {
userSpamData[sender] = {
lastMessageTime: currentTime,
messageCount: 1,
antiBan: 0,
message: 0,
message2: 0,
message3: 0,
}
} else {
const userData = userSpamData[sender]
const timeDifference = currentTime - userData.lastMessageTime

if (userData.antiBan === 1) {
if (userData.message < 1) {
userData.message++
motive = `✦ لا تكرر الرسائل (سبام).`
await conn.reply(m.chat, motive, m, { mentions: [m.sender] })
user.messageSpam = motive
}} else if (userData.antiBan === 2) {
if (userData.message2 < 1) {
userData.message2++
motive = `✦ توقف عن السبام...`
await conn.reply(m.chat, motive, m, { mentions: [m.sender] })
user.messageSpam = motive
}} else if (userData.antiBan === 3) {
if (userData.message3 < 1) {
userData.message3++
motive = `✦ سيتم طردك بسبب السبام.`
await conn.reply(m.chat, motive, m, { mentions: [m.sender] })
user.messageSpam = motive
await conn.groupParticipantsUpdate(m.chat, [sender], 'remove')
}}

if (timeDifference <= timeWindow) {
userData.messageCount += 1

if (userData.messageCount >= messageLimit) {
const mention = `@${sender.split("@")[0]}`
const warningMessage = `✦ *سبام كثير*\n\n✐ المستخدم: ${mention}`
if (userData.antiBan > 2) return
await conn.reply(m.chat, warningMessage, m, { mentions: [m.sender] })
user.banned = true
userData.antiBan++
userData.messageCount = 1

const reset = () => {
userData.antiBan = 0
userData.message = 0
userData.message2 = 0
userData.message3 = 0
user.antispam = 0
user.messageSpam = 0
user.banned = false
}

if (userData.antiBan === 1) {
setTimeout(() => { if (userData.antiBan === 1) reset() }, time)
} else if (userData.antiBan === 2) {
setTimeout(() => { if (userData.antiBan === 2) reset() }, time2)
} else if (userData.antiBan === 3) {
setTimeout(() => { if (userData.antiBan === 3) reset() }, time3)
}}
} else {
if (timeDifference >= 2000) {
userData.messageCount = 1
}}
userData.lastMessageTime = currentTime
}}

export default handler