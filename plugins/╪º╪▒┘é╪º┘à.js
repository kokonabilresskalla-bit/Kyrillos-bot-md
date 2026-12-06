import { Buffer } from 'buffer'

let handler = async (m, { conn, participants, groupMetadata, isAdmin }) => {
  if (!m.isGroup) return m.reply('❌ هذا الأمر يعمل في المجموعات فقط')
  if (!isAdmin && !m.isOwner) return m.reply('⚠️ للمشرفين فقط')
  
  let groupInfo = groupMetadata || await conn.groupMetadata(m.chat)
  let groupName = groupInfo.subject || 'المجموعة'
  let members = participants || groupInfo.participants
  members = members.filter(member => !member.id.includes('@broadcast'))
  
  let total = members.length
  
  let message = `🕸️꒦꒷━━━ 𓆩🕷️𓆪 ━━━꒷꒦🕸️\n`
  message += `👥 *منشن جميع الأعضاء بالأرقام*\n`
  message += `🕸️꒦꒷━━━ 𓆩🕷️𓆪 ━━━꒷꒦🕸️\n\n`
  message += `📛 *المجموعة:* ${groupName}\n`
  message += `👥 *عدد الأعضاء:* ${total}\n\n`
  
  for (let i = 0; i < members.length; i++) {
    let jid = members[i].id
    let rawNumber = jid.split('@')[0]
    let formattedNumber = formatPhoneNumber(rawNumber)
    message += `> │┊🕷️❥⃟🕸️ ${formattedNumber}\n`
  }
  
  message += `\n🕸️꒦꒷━━━ 𓆩🕷️𓆪 ━━━꒷꒦🕸️\n`
  message += `⏤͟͞ू⃪𝛩𝑺𝐾𝐴-𝐵𝛩𝑇 ❥•⃝⃕𝆺𝅥𝆹𝅥`
  
  // تقسيم الرسالة إذا كانت طويلة
  const MAX_LENGTH = 4000
  if (message.length > MAX_LENGTH) {
    let chunks = []
    let current = ''
    let lines = message.split('\n')
    for (let line of lines) {
      if ((current + line + '\n').length > MAX_LENGTH) {
        chunks.push(current)
        current = line + '\n'
      } else {
        current += line + '\n'
      }
    }
    if (current) chunks.push(current)
    for (let chunk of chunks) {
      await conn.sendMessage(m.chat, { text: chunk })
    }
  } else {
    await conn.sendMessage(m.chat, { text: message })
  }
}

function formatPhoneNumber(raw) {
  // إزالة أي أحرف غير رقمية
  let digits = raw.replace(/\D/g, '')
  if (digits.length === 0) return 'غير متوفر'
  
  // تحديد كود الدولة حسب بداية الرقم
  let code = ''
  let rest = ''
  
  // أكواد الدول الشائعة
  const countryCodes = [
    { code: '1', length: 1 },    // الولايات المتحدة/كندا
    { code: '20', length: 2 },   // مصر
    { code: '212', length: 3 },  // المغرب
    { code: '213', length: 3 },  // الجزائر
    { code: '216', length: 3 },  // تونس
    { code: '218', length: 3 },  // ليبيا
    { code: '249', length: 3 },  // السودان
    { code: '962', length: 3 },  // الأردن
    { code: '964', length: 3 },  // العراق
    { code: '966', length: 3 },  // السعودية
    { code: '971', length: 3 },  // الإمارات
    { code: '972', length: 3 },  // إسرائيل
    { code: '973', length: 3 },  // البحرين
    { code: '974', length: 3 },  // قطر
    { code: '965', length: 3 },  // الكويت
    { code: '968', length: 3 },  // عمان
    { code: '967', length: 3 },  // اليمن
    { code: '961', length: 3 },  // لبنان
    { code: '963', length: 3 },  // سوريا
    { code: '48', length: 2 },   // بولندا
    { code: '49', length: 2 },   // ألمانيا
    { code: '33', length: 2 },   // فرنسا
    { code: '44', length: 2 },   // المملكة المتحدة
    { code: '39', length: 2 },   // إيطاليا
    { code: '34', length: 2 },   // إسبانيا
    { code: '7', length: 1 },    // روسيا
    { code: '90', length: 2 },   // تركيا
    { code: '81', length: 2 },   // اليابان
    { code: '82', length: 2 },   // كوريا الجنوبية
    { code: '86', length: 2 },   // الصين
    { code: '91', length: 2 },   // الهند
    { code: '92', length: 2 },   // باكستان
    { code: '234', length: 3 },  // نيجيريا
    { code: '254', length: 3 },  // كينيا
    { code: '27', length: 2 },   // جنوب أفريقيا
    { code: '55', length: 2 },   // البرازيل
    { code: '52', length: 2 },   // المكسيك
    { code: '54', length: 2 },   // الأرجنتين
    { code: '57', length: 2 },   // كولومبيا
    { code: '58', length: 2 },   // فنزويلا
    { code: '51', length: 2 },   // بيرو
    { code: '56', length: 2 },   // تشيلي
    { code: '61', length: 2 },   // أستراليا
    { code: '64', length: 2 },   // نيوزيلندا
    { code: '65', length: 2 },   // سنغافورة
    { code: '66', length: 2 },   // تايلاند
    { code: '84', length: 2 },   // فيتنام
    { code: '63', length: 2 },   // الفلبين
    { code: '62', length: 2 },   // إندونيسيا
    { code: '60', length: 2 },   // ماليزيا
    { code: '31', length: 2 },   // هولندا
    { code: '32', length: 2 },   // بلجيكا
    { code: '41', length: 2 },   // سويسرا
    { code: '43', length: 2 },   // النمسا
    { code: '46', length: 2 },   // السويد
    { code: '47', length: 2 },   // النرويج
    { code: '45', length: 2 },   // الدنمارك
    { code: '358', length: 3 },  // فنلندا
    { code: '30', length: 2 },   // اليونان
    { code: '351', length: 3 },  // البرتغال
    { code: '353', length: 3 },  // أيرلندا
    { code: '36', length: 2 },   // المجر
    { code: '40', length: 2 },   // رومانيا
    { code: '380', length: 3 },  // أوكرانيا
    { code: '375', length: 3 },  // بيلاروسيا
    { code: '998', length: 3 },  // أوزبكستان
    { code: '7', length: 1 },    // كازاخستان
    { code: '355', length: 3 },  // ألبانيا
    { code: '213', length: 3 },  // الجزائر
  ]
  
  // البحث عن كود الدولة المطابق
  let matchedCode = null
  for (let cc of countryCodes) {
    if (digits.startsWith(cc.code) && digits.length > cc.length + 5) {
      // التأكد من أن هذا هو أفضل تطابق (أطول كود)
      if (!matchedCode || cc.code.length > matchedCode.length) {
        matchedCode = cc
      }
    }
  }
  
  if (matchedCode) {
    code = matchedCode.code
    rest = digits.slice(matchedCode.length)
  } else {
    // إذا لم يتم العثور على كود معروف، نتعامل معه كرقم بدون كود
    return '+' + digits
  }
  
  // تنسيق باقي الأرقام في مجموعات من 3
  let groups = []
  for (let i = 0; i < rest.length; i += 3) {
    groups.push(rest.slice(i, i + 3))
  }
  
  return '+' + code + ' ' + groups.join(' ')
}

handler.help = ['ارقام', 'numbers', 'منشن_ارقام']
handler.tags = ['المجموعة', 'إدارة']
handler.command = /^(ارقام|numbers|nums|منشن_ارقام)$/i

handler.admin = true
handler.group = true

export default handler