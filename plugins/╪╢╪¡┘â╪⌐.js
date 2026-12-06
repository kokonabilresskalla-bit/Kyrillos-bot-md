import { Buffer } from 'buffer'

let handler = async (m, { conn }) => {
  const replies = [
    "دوم الضحكه ي حب🐦‍⬛💗",
    "تدوم الضحكه العسل دي يا عسل 😉",
    "تضحك علي ايه ضحكني معاك😂",
    "اخخخخ ي الضحكه الجميله دي بس الله بدومها🐤💗",
    "يويلي علي الضحكه ادوب انا ادوب😻",
    "دامت إن شاء الله حب الضحكه العسل دي🦫"
  ];

  const randomReply = replies[Math.floor(Math.random() * replies.length)];

  await conn.sendMessage(m.chat, {
    text: randomReply
  }, { quoted: m });
}

handler.help = ['ضحكة', '😂']
handler.tags = ['ترفيه']
handler.command = /^(ضحكة|😂|😹|ضحك2)$/i

export default handler