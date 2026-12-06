import fetch from "node-fetch";

// =====================================================================
//  أكيناتور V2 بالعربية مع أزرار
//  الطريقة 1 (الأفضل، بدون مفتاح): مكتبة akinator-client  ->  npm i akinator-client
//  الطريقة 2 (احتياطية): API موقع lolhuman  ->  تحتاج مفتاحاً
// =====================================================================

const P = "."; // بادئة الأوامر
const ANSWERS = [
  { id: "0", text: "✅ نعم" },
  { id: "1", text: "❌ لا" },
  { id: "2", text: "🤷 لا أعلم" },
  { id: "3", text: "🤔 ربما" },
  { id: "4", text: "🙅 ربما لا" },
];
const TEXT_MAP = {
  "نعم": "0", "اي": "0", "أي": "0",
  "لا": "1",
  "لا اعلم": "2", "لا أعلم": "2", "لا اعرف": "2", "لا أعرف": "2",
  "ربما": "3",
  "ربما لا": "4",
};
const LOL_API = "https://api.lolhuman.xyz/api/akinator";
const LOLHUMAN_KEY = ""; // اختياري
const games = new Map(); // الألعاب الجارية في الذاكرة (لاعب -> لعبة)

// ---------------- أدوات ----------------
const norm = (t) =>
  String(t || "").replace(/[^\p{L}\p{N} ]/gu, "").replace(/\s+/g, " ").trim().toLowerCase();
const isEnd = (t) => ["end", "انهاء", "إنهاء", "خروج"].includes(norm(t)) || /انهاء|إنهاء/.test(String(t));

const getKey = () =>
  (global.db?.data?.akinatorKey) ||
  LOLHUMAN_KEY ||
  Object.entries(global.APIKeys || {}).find(([k]) => k.includes("lolhuman"))?.[1];

const getAki = (jid) => {
  if (!global.db.data.users[jid]) global.db.data.users[jid] = {};
  const user = global.db.data.users[jid];
  if (!user.akinator) user.akinator = { sesi: false, soal: null };
  return user.akinator;
};
const resetGame = (jid) => {
  const aki = getAki(jid);
  aki.sesi = false;
  aki.soal = null;
  games.delete(jid);
};

let LIB = null;
async function loadLib() {
  if (LIB !== null) return LIB;
  try {
    LIB = await import("akinator-client");
  } catch {
    LIB = false;
  }
  return LIB;
}

function mapAnswer(Answers, i) {
  const rx = [/^YES$/i, /^NO$/i, /DONT|DON_?T|UNKNOWN|IDK/i, /^PROBABLY$/i, /^PROBABLY_?NOT$/i][i];
  const hit = Object.entries(Answers || {}).find(([k]) => rx.test(k));
  return hit ? hit[1] : i;
}

function parseChoice(raw) {
  raw = String(raw || "").trim();
  const cmd = /akinatorv2\s+(.+)$/i.exec(raw) || /اكيناتور2?\s+(.+)$/i.exec(raw);
  const arg = cmd ? cmd[1].trim() : raw;
  if (isEnd(arg)) return "end";
  const n = norm(arg);
  if (/^[0-4]$/.test(n)) return n;
  if (TEXT_MAP[n] !== undefined) return TEXT_MAP[n];
  return null;
}

function getChoiceRaw(m) {
  let id = "";
  const msg = m.msg || {};
  try {
    if (m.mtype === "buttonsResponseMessage") id = msg.selectedButtonId;
    else if (m.mtype === "templateButtonReplyMessage") id = msg.selectedId;
    else if (m.mtype === "listResponseMessage") id = msg.singleSelectReply?.selectedRowId;
    else if (m.mtype === "interactiveResponseMessage") {
      id = JSON.parse(msg.nativeFlowResponseMessage?.paramsJson || "{}").id;
    }
  } catch {}
  return String(id || m.text || "").trim();
}

function questionText(aki, name = "") {
  const pct = Math.max(0, Math.min(100, Math.round(Number(aki.progression) || 0)));
  return (
    `🎮 *أكيناتور ( V2 )* 🎮\n` + (name ? `👤 اللاعب: *${name}*\n` : "") + `\n` +
    `❓ *السؤال ${(Number(aki.step) || 0) + 1}:*\n${aki.question}\n\n` +
    `📊 التقدّم: ${pct}%\n\n` +
    `أو أرسل الرقم:\n0 - نعم\n1 - لا\n2 - لا أعلم\n3 - ربما\n4 - ربما لا`
  );
}

async function sendQuestion(conn, m, aki) {
  const buttons = [
    ...ANSWERS.map((a) => [a.text, `${P}akinatorv2 ${a.id}`]),
    ["🚪 إنهاء اللعبة", `${P}akinatorv2 انهاء`],
  ];
  let name = "";
  try { name = await conn.getName?.(m.sender); } catch {}
  const txt = questionText(aki, name);
  if (typeof conn.sendButton === "function") {
    await conn.sendButton(m.chat, txt, "اختر إجابتك 👇", null, buttons, null, null, null, m);
  } else {
    await conn.sendMessage(m.chat, { text: txt }, { quoted: m });
  }
}

async function showWin(conn, m, w) {
  const name = w?.name || w?.character || "؟";
  const desc = w?.description || w?.desc || "";
  const photo = w?.photo || w?.image || w?.picture || w?.absolute_picture_path;
  const caption =
    `🎯 *أعتقد أن شخصيتك هي:*\n\n👤 *${name}*\n` + (desc ? `📝 ${desc}\n` : "") +
    `\n🎮 للعب مجدداً اكتب: ${P}akinatorv2`;
  if (photo && /^https?:/i.test(String(photo))) {
    try { return await conn.sendMessage(m.chat, { image: { url: photo }, caption }, { quoted: m }); } catch {}
  }
  return m.reply(caption);
}

// ---------------- بدء اللعبة ----------------
async function startGame(conn, m, aki) {
  const lib = await loadLib();

  if (lib) {
    const { AkinatorClient, Languages, Themes } = lib;
    const client = new AkinatorClient({
      language: Languages?.AR ?? Languages?.EN,
      theme: Themes?.CHARACTERS ?? Object.values(Themes || {})[0],
      childMode: false,
      retries: 3,
    });
    await client.start();
    games.set(m.sender, client);
    Object.assign(aki, {
      sesi: true, backend: "lib", question: client.question,
      progression: client.progress, step: client.step, lastMsg: null,
    });
    return sendQuestion(conn, m, aki);
  }

  if (getKey()) {
    const res = await fetch(`${LOL_API}/start?apikey=${getKey()}`);
    const anu = await res.json();
    if (anu.status !== 200) throw new Error("lolhuman: " + (anu.message || anu.status));
    const { server, frontaddr, session, signature, question, progression, step } = anu.result;
    Object.assign(aki, {
      sesi: true, backend: "lol", server, frontaddr, session, signature,
      question, progression, step, lastMsg: null,
    });
    return sendQuestion(conn, m, aki);
  }

  throw new Error("NO_BACKEND");
}

// ---------------- معالجة إجابة ----------------
async function processAnswer(conn, m, aki, choice) {
  const mid = m.key?.id;
  if (mid && aki.lastMsg === mid) return;
  aki.lastMsg = mid;

  if (choice === "end") {
    resetGame(m.sender);
    return m.reply("✅ تم الخروج من جلسة أكيناتور ( V2 ) بنجاح.");
  }

  if (aki.backend === "lib") {
    const client = games.get(m.sender);
    if (!client) {
      resetGame(m.sender);
      return m.reply("⏳ انتهت جلستك (ربما أُعيد تشغيل البوت). ابدأ من جديد بـ " + P + "akinatorv2");
    }
    const lib = await loadLib();
    await client.answer(mapAnswer(lib.Answers, Number(choice)));
    aki.question = client.question;
    aki.progression = client.progress;
    aki.step = client.step;

    // عند اقتراب النهاية نطلب التخمين النهائي (إن لم يكن جاهزاً نكمل الأسئلة)
    if (Number(client.progress) >= 85 || Number(client.step) >= 78) {
      try {
        const w = await client.submitWin();
        if (w && (w.name || w.character)) {
          resetGame(m.sender);
          return showWin(conn, m, w);
        }
      } catch {}
    }
    return sendQuestion(conn, m, aki);
  }

  // الطريقة الاحتياطية: lolhuman
  const url =
    `${LOL_API}/answer?apikey=${getKey()}` +
    `&server=${encodeURIComponent(aki.server)}&frontaddr=${encodeURIComponent(aki.frontaddr)}` +
    `&session=${encodeURIComponent(aki.session)}&signature=${encodeURIComponent(aki.signature)}` +
    `&answer=${choice}&step=${aki.step}`;
  const res = await fetch(url);
  const anu = await res.json();
  if (anu.status !== 200) throw new Error("lolhuman: " + (anu.message || anu.status));
  const r = anu.result || {};
  if (r.name) {
    resetGame(m.sender);
    return showWin(conn, m, r);
  }
  if (r.question) aki.question = r.question;
  if (r.progression !== undefined) aki.progression = r.progression;
  if (r.step !== undefined) aki.step = r.step;
  if (r.signature) aki.signature = r.signature;
  if (r.session) aki.session = r.session;
  return sendQuestion(conn, m, aki);
}

// ---------------- الأمر ----------------
const main = async (m, { conn, usedPrefix, command, text, isOwner }) => {
  const aki = getAki(m.sender);
  const t = (text || "").trim();

  // حفظ مفتاح lolhuman (اختياري، للمالك)
  const km = /^(مفتاح|key|apikey)\s+(\S+)$/i.exec(t);
  if (km) {
    if (!isOwner) return m.reply("🚫 هذا الأمر للمالك فقط.");
    global.db.data.akinatorKey = km[2];
    return m.reply("✅ تم حفظ المفتاح.\n⚠️ احذف رسالتك التي فيها المفتاح من المحادثة.");
  }

  // فحص شامل
  if (["فحص", "test", "debug"].includes(t.toLowerCase())) {
    const lib = await loadLib();
    let rep = `🔬 *فحص أكيناتور V2*\n\n• الإضافة تعمل ✅\n` +
      `• دالة الأزرار sendButton: ${typeof conn.sendButton === "function" ? "موجودة ✅" : "غير موجودة ❌"}\n` +
      `• مكتبة akinator-client: ${lib ? "مثبتة ✅" : "غير مثبتة ❌ (npm i akinator-client)"}\n` +
      `• مفتاح lolhuman: ${getKey() ? "موجود" : "غير موجود"}\n`;
    if (lib) {
      try {
        const c = new lib.AkinatorClient({
          language: lib.Languages?.AR ?? lib.Languages?.EN,
          theme: lib.Themes?.CHARACTERS ?? Object.values(lib.Themes || {})[0],
          childMode: false, retries: 2,
        });
        await c.start();
        rep += `\n🧪 *اختبار بدء لعبة:* نجح ✅\nالسؤال: ${c.question}\n` +
          `Answers: ${Object.keys(lib.Answers || {}).join(", ")}\n` +
          `خصائص اللعبة: ${Object.keys(c).join(", ").slice(0, 300)}`;
      } catch (e) {
        rep += `\n🧪 *اختبار بدء لعبة:* فشل ❌\n${(e?.message || e).toString().slice(0, 300)}`;
      }
    }
    return m.reply(rep);
  }

  if (["تتبع", "trace"].includes(t.toLowerCase())) {
    global.__akiDebug = !global.__akiDebug;
    return m.reply(global.__akiDebug ? "🔎 تم تفعيل التتبع." : "🔎 تم تعطيل التتبع.");
  }

  const choice = parseChoice(t);
  if (choice !== null) {
    if (!aki.sesi) return m.reply("ℹ️ لا توجد لديك جلسة أكيناتور ( V2 ) حالياً. ابدأ بـ " + usedPrefix + command);
    return processAnswer(conn, m, aki, choice);
  }

  if (aki.sesi) {
    return conn.reply(
      m.chat,
      `⚠️ ما زلت داخل جلسة أكيناتور ( V2 ).\nأجب عن السؤال الأخير، أو اكتب *${usedPrefix + command} انهاء* للخروج.`,
      m
    );
  }

  try {
    await startGame(conn, m, aki);
  } catch (e) {
    console.log("[akinator]", e);
    resetGame(m.sender);
    if (e?.message === "NO_BACKEND") {
      return m.reply(
        "⚠️ لا توجد طريقة تشغيل متاحة.\n\n" +
          "الأفضل (بدون مفتاح): ثبّت المكتبة على الاستضافة:\n`npm i akinator-client`\nثم أعد تشغيل البوت.\n\n" +
          "أو ضع مفتاح lolhuman بالأمر:\n" + usedPrefix + command + " مفتاح مفتاحك"
      );
    }
    return m.reply("⚠️ حدث خطأ في اللعبة، حاول لاحقاً.\nالسبب: " + (e?.message || e));
  }
};

const handler = async (m, ctx) => {
  try {
    await main(m, ctx);
  } catch (e) {
    console.log("[akinator] خطأ:", e);
    try { resetGame(m.sender); } catch {}
    m.reply("⚠️ خطأ في الإضافة: " + (e?.message || e));
  }
};

// ---------------- استقبال الإجابات الخام ----------------
handler.before = async function (m, { conn }) {
  try {
    if (m.fromMe) return false;
    const aki = global.db?.data?.users?.[m.sender]?.akinator;
    if (!aki?.sesi) return false;

    const raw = getChoiceRaw(m);
    if (m.isGroup && !/akinatorv2|اكيناتور/i.test(raw)) return false;
    const choice = parseChoice(raw);
    if (global.__akiDebug) {
      await m.reply(`🔎 النوع: ${m.mtype}\nالمحتوى: ${raw || "(فارغ)"}\nالفهم: ${choice === null ? "لم أفهمها" : choice}`);
    }
    if (choice === null) return false;

    await processAnswer(conn, m, aki, choice);
    return true;
  } catch (e) {
    try {
      resetGame(m.sender);
      await m.reply("⚠️ حدث خطأ أثناء اللعبة وتم إنهاء الجلسة.\nالسبب: " + (e?.message || e) + "\nابدأ من جديد بـ " + P + "akinatorv2");
    } catch {}
    return false;
  }
};

handler.help = ["akinatorv2"];
handler.tags = ["game"];
handler.command = ["مارد2", "اكيناتور2", "أكيناتور2", "اكيناتور"];

export default handler;