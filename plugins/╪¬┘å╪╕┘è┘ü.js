/*
🛡️ نقل مكان الملفات المؤقتة لكل البوت (حل ENOSPC)

المشكلة: /tmp عندك tmpfs حجمه 100MB فقط، وأي بلوجن يحمّل فيه يمتلئ.
هذا البلوجن يغيّر "مكان الملفات المؤقتة" نفسه إلى مجلد tmp/ على القرص الكبير:

  1) عند تحميل البلوجن: يستبدل os.tmpdir() لكل كود البوت (Baileys وكل البلوجنات)
     ويضبط TMPDIR، فتورثه البرامج التي يشغّلها البوت (yt-dlp, ffmpeg).
  2) أمر .فحص-tmp : يبحث في ملفات plugins عن مسار /tmp مكتوب يدوياً (لا يتأثر بالتغيير أعلاه)
     أمر .فحص-tmp تطبيق : يستبدله تلقائياً (مع نسخة احتياطية في backup_tmp/)
  3) أمر .تنظيف : يعرض المكان الحالي ويجري اختبار كتابة، ويمسح القديم
  4) تنظيف تلقائي خفيف كل 10 دقائق

الأفضل أيضاً (اختياري): ضع متغيراً في إعدادات الاستضافة (Startup/Variables): TMPDIR=/home/container/tmp
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import { syncBuiltinESMExports } from 'module';
import { promisify } from 'util';
import { execFile as _execFile } from 'child_process';

const execFile = promisify(_execFile);

const SAFE_TMP = process.env.BOT_TMP || path.join(process.cwd(), 'tmp');
const PLUGINS_DIR = path.join(process.cwd(), 'plugins');
const BACKUP_DIR = path.join(process.cwd(), 'backup_tmp');
const MAX_AGE_MIN = 15;
const SWEEP_EVERY_MIN = 10;
const SELF = path.basename(new URL(import.meta.url).pathname);

/* ═════════ 1) استبدال مكان الملفات المؤقتة ═════════ */
try {
  fs.mkdirSync(SAFE_TMP, { recursive: true });
  process.env.TMPDIR = process.env.TEMP = process.env.TMP = SAFE_TMP;
  if (!globalThis.__noxRealTmpdir) globalThis.__noxRealTmpdir = os.tmpdir;
  os.tmpdir = () => SAFE_TMP;          // أي كود يستدعي os.tmpdir()
  syncBuiltinESMExports();             // يشمل: import { tmpdir } from 'os'
  console.log(`[حماية-tmp] ✅ الملفات المؤقتة الآن في: ${os.tmpdir()}`);
} catch (e) {
  console.error('[حماية-tmp] ❌ فشل نقل المجلد المؤقت:', e.message);
}

/* ═════════ تنظيف ═════════ */
function sweepDir(dir, maxAgeMs, filter) {
  let removed = 0, bytes = 0, names = [];
  try { names = fs.readdirSync(dir); } catch { return { removed, bytes }; }
  const now = Date.now();
  for (const name of names) {
    if (filter && !filter(name)) continue;
    const p = path.join(dir, name);
    try {
      const st = fs.statSync(p);
      if (now - st.mtimeMs < maxAgeMs) continue;
      if (!st.isDirectory()) bytes += st.size;
      fs.rmSync(p, { recursive: true, force: true });
      removed++;
    } catch { /* مستخدم أو اختفى */ }
  }
  return { removed, bytes };
}
function sweepAll(minutes = MAX_AGE_MIN) {
  const ms = minutes * 60e3;
  const a = sweepDir(SAFE_TMP, ms);
  const b = sweepDir((process.env.TMPDIR || '/tmp'), ms, (n) => /^_MEI/.test(n));   // بقايا yt-dlp
  return { removed: a.removed + b.removed, bytes: a.bytes + b.bytes };
}
if (!globalThis.__noxTmpGuard) {
  globalThis.__noxTmpGuard = true;
  sweepAll(1);
  const t = setInterval(() => sweepAll(), SWEEP_EVERY_MIN * 60e3);
  t.unref?.();
}

/* ═════════ فحص/تعديل مسارات /tmp المكتوبة يدوياً في البلوجنات ═════════ */
function walk(dir, out = []) {
  let items = [];
  try { items = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const it of items) {
    const p = path.join(dir, it.name);
    if (it.isDirectory()) walk(p, out);
    else if (/\.(js|mjs|cjs)$/i.test(it.name) && it.name !== SELF) out.push(p);
  }
  return out;
}
const R_STR = /(['"])\/tmp(\/[^'"\n]*)?\1/g;     // (process.env.TMPDIR || '/tmp')  أو  (process.env.TMPDIR || '/tmp') + '/xx.mp4'
const R_TPL = /`\/tmp(?=[\/`])/g;                // `${process.env.TMPDIR || '/tmp'}/...`
const T = "(process.env.TMPDIR || (process.env.TMPDIR || '/tmp'))";

function transform(src) {
  let n = 0;
  let out = src.replace(R_STR, (_, q, rest) => { n++; return rest ? `${T} + ${q}${rest}${q}` : T; });
  out = out.replace(R_TPL, () => { n++; return '`${process.env.TMPDIR || \'/tmp\'}'; });
  return { out, n };
}

function scan(apply) {
  const report = []; let total = 0;
  for (const f of walk(PLUGINS_DIR)) {
    let src; try { src = fs.readFileSync(f, 'utf8'); } catch { continue; }
    const { out, n } = transform(src);
    if (!n) continue;
    total += n;
    report.push(`▸ ${path.relative(PLUGINS_DIR, f)} (${n})`);
    if (apply) {
      const bk = path.join(BACKUP_DIR, path.relative(process.cwd(), f));
      fs.mkdirSync(path.dirname(bk), { recursive: true });
      fs.writeFileSync(bk, src);
      fs.writeFileSync(f, out);
    }
  }
  return { report, total };
}

/* ═════════ الأوامر ═════════ */
const say = (m, conn, text) =>
  typeof conn.reply === 'function' ? conn.reply(m.chat, text, m) : conn.sendMessage(m.chat, { text }, { quoted: m });
const df = async (p) => {
  try { return (await execFile('df', ['-h', p], { timeout: 10000 })).stdout.trim().split('\n').pop(); }
  catch { return 'غير متاح'; }
};

let handler = async (m, { conn, text, command }) => {
  if (/^(فحص-tmp|scantmp)$/i.test(command)) {
    const apply = /^(تطبيق|apply)$/i.test(String(text || '').trim());
    const { report, total } = scan(apply);
    if (!total) return say(m, conn, '✅ لا توجد مسارات /tmp مكتوبة يدوياً في البلوجنات. كل شيء يمر عبر المكان الجديد.');
    return say(m, conn, apply
      ? `✅ *تم تعديل ${total} موضع:*\n${report.slice(0, 25).join('\n')}\n\n💾 نسخ احتياطية: \`backup_tmp/\`\n🔄 أعد تشغيل البوت لتطبيق التغييرات.`
      : `🔎 *وُجد ${total} مسار /tmp مكتوب يدوياً:*\n${report.slice(0, 25).join('\n')}\n\nلاستبدالها تلقائياً أرسل:\n*.فحص-tmp تطبيق*`);
  }

  const r = sweepAll(0);
  let test = '❌';
  try {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'chk-'));
    fs.writeFileSync(path.join(d, 'x'), 'ok'); fs.rmSync(d, { recursive: true, force: true }); test = '✅';
  } catch (e) { test = `❌ ${e.code || e.message}`; }
  const moved = path.resolve(os.tmpdir()) === path.resolve(SAFE_TMP);
  return say(m, conn, [
    '🧹 *الملفات المؤقتة*',
    `📂 المكان الحالي: \`${os.tmpdir()}\` ${moved ? '✅' : '⚠️ لم يتحوّل'}`,
    `✍️ اختبار الكتابة: ${test}`,
    `🗑️ حُذف الآن: ${r.removed} عنصر (${(r.bytes / 1048576).toFixed(1)} MB)`,
    '', '💾 *القرص:*', `\`${await df(SAFE_TMP)}\``,
    '', '🧠 */tmp (النظام):*', `\`${await df((process.env.TMPDIR || '/tmp'))}\``
  ].join('\n'));
};

handler.command = /^(تنظيف|تنظيف-tmp|cleantmp|فحص-tmp|scantmp)$/i;
handler.tags = ['owner'];
handler.rowner = true;
export default handler;