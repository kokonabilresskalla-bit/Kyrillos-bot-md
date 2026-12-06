import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';
import { spawn } from 'child_process';
import { writeFileSync, unlinkSync, existsSync, readFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const FOOTER = "✧ KYRILLOS-MD ✧";
const DEFAULT_THUMB = "https://iili.io/onYIKep.jpg";

const UA_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 11_0_1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/87.0.4280.67 Safari/537.36';
const UA_VR  = 'com.google.android.apps.youtube.vr.oculus/1.65.10 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip';
const UA_DL  = 'Dalvik/2.1.0 (Linux; U; Android 14; 22120RN86G Build/UP1A.231005.007)';
const UA_Y2  = 'Mozilla/5.0 (Linux; Android 14; 22120RN86G Build/UP1A.231005.007) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.7727.137 Mobile Safari/537.36';

const QUALITY_MAP = [
  { label: '144p',  itags: [160, 394] },
  { label: '240p',  itags: [133, 395] },
  { label: '360p',  itags: [134, 396, 18] },
  { label: '480p',  itags: [135, 397] },
  { label: '720p',  itags: [136, 398, 22] },
  { label: '1080p', itags: [137, 399] },
];

const sessions = new Map();

function parseCookies(res, jar = {}) {
  const list = res.headers.getSetCookie?.() ?? [];
  for (const c of list) {
    const [kv] = c.split(';');
    const idx = kv.indexOf('=');
    if (idx > 0) jar[kv.slice(0, idx).trim()] = kv.slice(idx + 1).trim();
  }
  return jar;
}
function jarStr(jar) {
  return Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
}

async function downloadToBuffer(url, retries = 15, delay = 2000) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA_DL, 'Referer': url }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const preview = buf.toString('utf8', 0, 30).trim();
      if (preview.includes('Loading') || preview.startsWith('<') || buf.length < 1000) {
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
      return buf;
    } catch {
      await new Promise(r => setTimeout(r, delay));
    }
  }
  return null;
}

function fixBuffer(inputBuf, isAudio = false) {
  return new Promise((resolve, reject) => {
    const ext = isAudio ? 'mp3' : 'mp4';
    const tmpIn = join(tmpdir(), `yt_in_${Date.now()}.mp4`);
    const tmpOut = join(tmpdir(), `yt_out_${Date.now()}.${ext}`);
    writeFileSync(tmpIn, inputBuf);
    const args = isAudio
      ? ['-y', '-i', tmpIn, '-vn', '-c:a', 'libmp3lame', '-q:a', '2', tmpOut]
      : ['-y', '-i', tmpIn, '-c:v', 'copy', '-c:a', 'aac', '-movflags', '+faststart', tmpOut];
    const ff = spawn('ffmpeg', args);
    let errLog = '';
    ff.stderr.on('data', d => { errLog += d.toString(); });
    ff.on('close', code => {
      let result = null;
      if (code === 0 && existsSync(tmpOut)) result = readFileSync(tmpOut);
      try { unlinkSync(tmpIn); } catch {}
      try { unlinkSync(tmpOut); } catch {}
      if (result) resolve(result);
      else reject(new Error('ffmpeg: ' + errLog.slice(-300)));
    });
    ff.on('error', reject);
  });
}

async function searchYouTube(query, maxResults = 10) {
  try {
    const jar = {};
    const r1 = await fetch('https://www.youtube.com', {
      headers: { 'User-Agent': UA_MAC, 'Accept-Language': 'en-US,en;q=0.9' }
    });
    parseCookies(r1, jar);
    const html = await r1.text();
    const visitorData = html.match(/"visitorData"\s*:\s*"([^"]+)"/)?.[1] || '';
    const apiKey = html.match(/"INNERTUBE_API_KEY"\s*:\s*"([^"]+)"/)?.[1] || process.env.YOUTUBE_API_KEY || '';
    if (!apiKey) throw new Error('YouTube API key is unavailable; set YOUTUBE_API_KEY or retry later.');

    const res = await fetch('https://www.youtube.com/youtubei/v1/search?key=' + apiKey, {
      method: 'POST',
      headers: {
        'User-Agent': UA_MAC,
        'Content-Type': 'application/json',
        'x-youtube-client-name': '1',
        'x-youtube-client-version': '2.20250111.09.00',
        'x-goog-visitor-id': visitorData,
        'Cookie': jarStr(jar),
      },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB', clientVersion: '2.20250111.09.00', visitorData, hl: 'ar', gl: 'EG' } },
        query,
        params: 'EgIQAQ%3D%3D'
      })
    });
    const data = await res.json();
    if (!data.contents) return [];
    const videos = [];
    const primaryContents = data.contents?.twoColumnSearchResultsRenderer?.primaryContents;
    let sectionContents = primaryContents?.sectionListRenderer?.contents || [];
    if (sectionContents.length === 0 && primaryContents?.itemSectionRenderer) {
      sectionContents = [{ itemSectionRenderer: primaryContents }];
    }
    for (const section of sectionContents) {
      const items = section.itemSectionRenderer?.contents || [];
      for (const item of items) {
        const v = item.videoRenderer;
        if (v?.videoId && videos.length < maxResults) {
          const thumbs = v.thumbnail?.thumbnails || [];
          const thumb = thumbs[thumbs.length - 1]?.url || DEFAULT_THUMB;
          videos.push({
            id: v.videoId,
            title: v.title?.runs?.[0]?.text || v.title?.simpleText || 'بدون عنوان',
            url: `https://www.youtube.com/watch?v=${v.videoId}`,
            thumbnail: thumb,
            duration: v.lengthText?.simpleText || 'غير معروف',
            author: v.ownerText?.runs?.[0]?.text || v.shortBylineText?.runs?.[0]?.text || 'مجهول',
            views: v.viewCountText?.simpleText || '0',
            published: v.publishedTimeText?.simpleText || ''
          });
        }
      }
    }
    return videos;
  } catch (err) {
    console.error('Search Error:', err.message);
    return [];
  }
}

async function getYtFormats(videoId) {
  const jar = {};
  const r1 = await fetch('https://www.youtube.com', {
    headers: { 'User-Agent': UA_MAC, 'Accept-Language': 'ar-EG,ar,en-US;q=0.8', 'Accept-Encoding': 'gzip' }
  });
  parseCookies(r1, jar);
  const html1 = await r1.text();
  const visitorData = html1.match(/"visitorData"\s*:\s*"([^"]+)"/)?.[1] || '';
  const playerRes = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: {
      'user-agent': UA_VR,
      'x-youtube-client-name': '28',
      'x-youtube-client-version': '1.65.10',
      'x-goog-visitor-id': visitorData,
      'content-type': 'application/json',
      'cookie': jarStr(jar),
    },
    body: JSON.stringify({
      context: { client: { clientName: 'ANDROID_VR', clientVersion: '1.65.10', userAgent: UA_VR, deviceMake: 'Oculus', deviceModel: 'Quest 3', androidSdkVersion: '32', osName: 'Android', osVersion: '12L', hl: 'ar' } },
      videoId,
      contentCheckOk: true,
      racyCheckOk: true,
      playbackContext: { contentPlaybackContext: { signatureTimestamp: 20607, html5Preference: 'HTML5_PREF_WANTS' } }
    })
  });
  const playerData = await playerRes.json();
  if (playerData?.playabilityStatus?.status !== 'OK') {
    throw new Error(playerData?.playabilityStatus?.status || 'unknown');
  }
  const title = playerData?.videoDetails?.title || videoId;
  const formats = [
    ...(playerData?.streamingData?.adaptiveFormats || []),
    ...(playerData?.streamingData?.formats || [])
  ];
  if (!formats.length) throw new Error('لا توجد جودات متاحة');
  return { formats, title };
}
function findFormat(formats, itags) {
  for (const itag of itags) {
    const f = formats.find(f => f.itag === itag && f.url);
    if (f) return f;
  }
  return null;
}

const y2meta = {
  async getKey() {
    const res = await fetch('https://cnv.cx/v2/sanity/key', {
      headers: {
        'User-Agent': UA_Y2,
        'origin': 'https://frame.y2meta-uk.com',
        'referer': 'https://frame.y2meta-uk.com/',
        'content-type': 'application/json',
      },
    });
    const data = await res.json();
    return data.key;
  },
  async convert(link, format, quality) {
    const key = await this.getKey();
    const body = new URLSearchParams({
      link, format,
      audioBitrate: quality.audio || '128',
      videoQuality: quality.video || '720',
      filenameStyle: 'pretty',
      vCodec: 'h264',
    });
    const res = await fetch('https://cnv.cx/v2/converter', {
      method: 'POST',
      headers: {
        'User-Agent': UA_Y2,
        'Content-Type': 'application/x-www-form-urlencoded',
        'key': key,
        'origin': 'https://frame.y2meta-uk.com',
        'referer': 'https://frame.y2meta-uk.com/',
      },
      body: body.toString(),
    });
    return await res.json();
  },
  async download(url, quality, isAudio = false, bitrate = '128') {
    const data = isAudio
      ? await this.convert(url, 'mp3', { audio: bitrate })
      : await this.convert(url, 'mp4', { video: quality });
    if (!data?.url) return null;
    await new Promise(r => setTimeout(r, 2000));
    const rawBuf = await downloadToBuffer(data.url);
    if (!rawBuf) return null;
    const finalBuf = await fixBuffer(rawBuf, isAudio);
    return { buffer: finalBuf, title: data.filename || 'video' };
  }
};

const ytmp3gg = {
  async download(url, isAudio = true) {
    const dmcaRes = await fetch(`https://dmca.ytmp3.gg/api/check?url=${encodeURIComponent(url)}`);
    const dmca = await dmcaRes.json();
    if (dmca.blocked) throw new Error('الفيديو محظور DMCA');

    const initRes = await fetch('https://hub.convert1s.com/api/download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url, os: 'android',
        output: { type: isAudio ? 'audio' : 'video', format: isAudio ? 'mp3' : 'mp4' },
        ...(isAudio ? { audio: { bitrate: '128k' } } : {})
      })
    });
    const init = await initRes.json();
    if (!init.statusUrl) throw new Error('مفيش statusUrl');

    let downloadUrl = null, title = init.title;
    for (let i = 0; i < 20; i++) {
      const statusRes = await fetch(init.statusUrl);
      const status = await statusRes.json();
      if (status.status === 'completed') { downloadUrl = status.downloadUrl; break; }
      if (status.status === 'failed') throw new Error('فشل التحويل');
      await new Promise(r => setTimeout(r, 2000));
    }
    if (!downloadUrl) throw new Error('استغرق وقت أطول من المتوقع');

    const rawBuf = await downloadToBuffer(downloadUrl);
    if (!rawBuf) throw new Error('فشل تحميل الملف');
    const finalBuf = await fixBuffer(rawBuf, isAudio);
    return { buffer: finalBuf, title: title || 'video' };
  }
};

async function ddownrFetch(url, format, audioQuality) {
  const params = new URLSearchParams({ copyright: '0', format, url, api: 'dfcb6d76f2f6a9894gjkege8a4ab232222' });
  const metaRes = await fetch(`https://p.lbserver.xyz/ajax/download.php?${params}`, {
    headers: { 'User-Agent': UA_DL, 'Accept': 'application/json' }
  });
  const metadata = await metaRes.json();
  if (!metadata.progress_url) throw new Error('مفيش progress_url');

  let downloadUrl = null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const res = await fetch(metadata.progress_url, { headers: { 'Accept': 'application/json' } });
    const json = await res.json();
    if (json.progress === 1000 && json.download_url) { downloadUrl = json.download_url; break; }
  }
  if (!downloadUrl) throw new Error('انتهى وقت التحميل');
  return { url: downloadUrl, title: metadata.title };
}

async function saveNowFetch(url, format) {
  const key = 'dfcb6d76f2f6a9894gjkege8a4ab232222';
  const init = await fetch(`https://p.savenow.to/ajax/download.php?copyright=0&format=${format}&url=${url}&api=${key}`, {
    headers: { 'User-Agent': UA_DL, 'Referer': 'https://y2down.cc/enSB/' }
  });
  const data = await init.json();
  if (!data.success) throw new Error('فشل بدء التحميل');
  let attempts = 0;
  while (attempts < 30) {
    await new Promise(r => setTimeout(r, 2000));
    const prog = await fetch(`https://p.savenow.to/api/progress?id=${data.id}`);
    const status = await prog.json();
    if (status.progress === 1000) return { url: status.download_url, title: data.title || data.info?.title };
    attempts++;
  }
  throw new Error('انتهى وقت التحميل');
}

async function downloadFromSource(sourceFn, isAudio = false) {
  const { url: fileUrl, title } = await sourceFn;
  const rawBuf = await downloadToBuffer(fileUrl);
  if (!rawBuf) throw new Error('فشل تحميل الملف');
  const finalBuf = await fixBuffer(rawBuf, isAudio);
  return { buffer: finalBuf, title };
}

const handlerSearch = async (m, { conn, text, usedPrefix }) => {
  if (!text) return m.reply(`🎬 أرسل اسم الفيديو\nمثال: ${usedPrefix}يوتيوب أغنية هادئة`);
  await m.react('🔍');
  try {
    const videos = await searchYouTube(text, 10);
    if (!videos.length) { await m.react('❌'); return m.reply('❌ لا توجد نتائج'); }
    sessions.set(m.sender, { videos, timestamp: Date.now() });
    setTimeout(() => { if (sessions.get(m.sender)?.timestamp) sessions.delete(m.sender); }, 300000);

    const cards = [];
    for (const [i, video] of videos.entries()) {
      const _media_ = await prepareWAMessageMedia({ image: { url: video.thumbnail } }, { upload: conn.waUploadToServer });

      const y2metaVideoRows = QUALITY_MAP.map(q => ({
        title: `🎬 ${q.label}`,
        description: 'الأسرع — y2meta',
        id: `${usedPrefix}ytdl_y2meta_video ${i} ${q.label.replace('p', '')}`
      }));
      const y2metaAudioRow = { title: '🎵 MP3 128kbps', description: 'الأسرع — y2meta', id: `${usedPrefix}ytdl_y2meta_audio ${i} 128` };

      const ytmp3ggRows = [
        { title: '🎬 فيديو (أفضل جودة)', description: 'ytmp3.gg', id: `${usedPrefix}ytdl_ytmp3gg_video ${i}` },
        { title: '🎵 MP3', description: 'ytmp3.gg', id: `${usedPrefix}ytdl_ytmp3gg_audio ${i}` },
      ];

      const directRows = QUALITY_MAP.map(q => ({
        title: `📹 ${q.label}`,
        description: 'مباشر من YouTube (بطيء نسبيًا)',
        id: `${usedPrefix}ytdl_direct ${i} ${q.label}`
      }));

      const ddownrVideoRows = ['144', '240', '360', '480', '720', '1080'].map(q => ({
        title: `📹 ${q}p`,
        description: 'DDownr',
        id: `${usedPrefix}ddownr-${q} ${video.url}`
      }));
      const ddownrAudioRows = [
        { title: '🎵 MP3 128', description: 'DDownr', id: `${usedPrefix}ddownr-128 ${video.url}` },
        { title: '🎵 MP3 320', description: 'DDownr', id: `${usedPrefix}ddownr-320 ${video.url}` },
      ];

      const saveNowVideoRows = ['144', '240', '360', '480', '720', '1080', '1440', '4k'].map(q => ({
        title: `📹 ${q}p`,
        description: 'SaveNow (الأبطأ)',
        id: `${usedPrefix}yt${q} ${video.url}`
      }));
      const saveNowAudioRows = [
        { title: '🎵 MP3', description: 'SaveNow (الأبطأ)', id: `${usedPrefix}ytmp3-128 ${video.url}` },
      ];

      const infoButton = {
        name: 'quick_reply',
        buttonParamsJson: JSON.stringify({ display_text: 'ℹ️ معلومات', id: `${usedPrefix}ytinfo ${i}` })
      };

      const cardButtons = [
        { name: 'single_select', buttonParamsJson: JSON.stringify({ title: '⚡ الأسرع — y2meta', sections: [{ title: 'فيديو وصوت', rows: [...y2metaVideoRows, y2metaAudioRow] }] }) },
        { name: 'single_select', buttonParamsJson: JSON.stringify({ title: '🥈 ytmp3.gg', sections: [{ title: 'فيديو وصوت', rows: ytmp3ggRows }] }) },
        { name: 'single_select', buttonParamsJson: JSON.stringify({ title: '🥉 مباشر من YouTube', sections: [{ title: 'جودات الفيديو', rows: directRows }] }) },
        { name: 'single_select', buttonParamsJson: JSON.stringify({ title: '4️⃣ DDownr', sections: [{ title: 'جودات', rows: [...ddownrVideoRows, ...ddownrAudioRows] }] }) },
        { name: 'single_select', buttonParamsJson: JSON.stringify({ title: '5️⃣ SaveNow (الأبطأ)', sections: [{ title: 'جودات', rows: [...saveNowVideoRows, ...saveNowAudioRows] }] }) },
        infoButton
      ];

      const bodyText = `🎬 ${video.title}\n👤 ${video.author}\n⏱️ ${video.duration}  👁️ ${video.views}\n📅 ${video.published}`;
      cards.push({
        body: proto.Message.InteractiveMessage.Body.fromObject({ text: bodyText }),
        footer: proto.Message.InteractiveMessage.Footer.fromObject({ text: FOOTER }),
        header: proto.Message.InteractiveMessage.Header.fromObject({ title: `${i+1}. ${video.title.slice(0,25)}`, hasMediaAttachment: true, imageMessage: _media_.imageMessage }),
        nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({ buttons: cardButtons }),
      });
    }
    const finalMessage = generateWAMessageFromContent(m.chat, {
      viewOnceMessage: { message: { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 }, interactiveMessage: { body: proto.Message.InteractiveMessage.Body.create({ text: `🔍 *نتائج البحث عن:* ${text}` }), footer: proto.Message.InteractiveMessage.Footer.create({ text: FOOTER }), header: proto.Message.InteractiveMessage.Header.create({ hasMediaAttachment: false }), carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.fromObject({ cards }) } } }
    }, {});
    await conn.relayMessage(m.chat, finalMessage.message, { messageId: finalMessage.key.id });
    await m.react('✅');
  } catch (e) { console.error(e); await m.react('❌'); await m.reply(`⚠️ ${e.message}`); }
};

const handlerInfo = async (m, { conn, text }) => {
  const idx = parseInt(text);
  const session = sessions.get(m.sender);
  if (isNaN(idx) || !session?.videos?.[idx]) return m.reply('❌ جلسة منتهية');
  const video = session.videos[idx];
  await m.react('⏳');
  const caption = `🎬 *${video.title}*\n👤 *القناة:* ${video.author}\n⏱️ *المدة:* ${video.duration}\n👁️ *المشاهدات:* ${video.views}\n📅 *نُشر:* ${video.published}\n🔗 ${video.url}`;
  await conn.sendMessage(m.chat, { image: { url: video.thumbnail }, caption, footer: FOOTER }, { quoted: m });
  await m.react('✅');
};

const handlerY2metaVideo = async (m, { conn, text }) => {
  const [idxStr, quality] = text.trim().split(/\s+/);
  const idx = parseInt(idxStr);
  const session = sessions.get(m.sender);
  if (!session?.videos?.[idx]) return m.reply('❌ جلسة منتهية');
  const video = session.videos[idx];
  await m.react('⏳');
  await m.reply(`⏳ جاري التحميل (y2meta)...\n🎬 ${video.title}\n📊 ${quality}p`);
  try {
    const result = await y2meta.download(video.url, quality, false);
    if (!result) throw new Error('فشل التحميل');
    await conn.sendMessage(m.chat, { video: result.buffer, mimetype: 'video/mp4', fileName: `${result.title}.mp4`, caption: `🎬 *${result.title}*\n📥 y2meta (${quality}p)` }, { quoted: m });
    await m.react('✅');
  } catch (e) { await m.react('❌'); await m.reply(`⚠️ ${e.message}`); }
};

const handlerY2metaAudio = async (m, { conn, text }) => {
  const [idxStr, bitrate] = text.trim().split(/\s+/);
  const idx = parseInt(idxStr);
  const session = sessions.get(m.sender);
  if (!session?.videos?.[idx]) return m.reply('❌ جلسة منتهية');
  const video = session.videos[idx];
  await m.react('⏳');
  await m.reply(`⏳ جاري تحميل الصوت (y2meta)...\n🎬 ${video.title}`);
  try {
    const result = await y2meta.download(video.url, '0', true, bitrate);
    if (!result) throw new Error('فشل التحميل');
    await conn.sendMessage(m.chat, { audio: result.buffer, mimetype: 'audio/mpeg', fileName: `${result.title}.mp3`, ptt: false }, { quoted: m });
    await m.react('✅');
  } catch (e) { await m.react('❌'); await m.reply(`⚠️ ${e.message}`); }
};

const handlerYtmp3ggVideo = async (m, { conn, text }) => {
  const idx = parseInt(text.trim());
  const session = sessions.get(m.sender);
  if (!session?.videos?.[idx]) return m.reply('❌ جلسة منتهية');
  const video = session.videos[idx];
  await m.react('⏳');
  await m.reply(`⏳ جاري التحميل (ytmp3.gg)...\n🎬 ${video.title}`);
  try {
    const result = await ytmp3gg.download(video.url, false);
    await conn.sendMessage(m.chat, { video: result.buffer, mimetype: 'video/mp4', fileName: `${result.title}.mp4`, caption: `🎬 *${result.title}*\n📥 ytmp3.gg` }, { quoted: m });
    await m.react('✅');
  } catch (e) { await m.react('❌'); await m.reply(`⚠️ ${e.message}`); }
};

const handlerYtmp3ggAudio = async (m, { conn, text }) => {
  const idx = parseInt(text.trim());
  const session = sessions.get(m.sender);
  if (!session?.videos?.[idx]) return m.reply('❌ جلسة منتهية');
  const video = session.videos[idx];
  await m.react('⏳');
  await m.reply(`⏳ جاري تحميل الصوت (ytmp3.gg)...\n🎬 ${video.title}`);
  try {
    const result = await ytmp3gg.download(video.url, true);
    await conn.sendMessage(m.chat, { audio: result.buffer, mimetype: 'audio/mpeg', fileName: `${result.title}.mp3`, ptt: false }, { quoted: m });
    await m.react('✅');
  } catch (e) { await m.react('❌'); await m.reply(`⚠️ ${e.message}`); }
};

const handlerDirectYt = async (m, { conn, text }) => {
  const parts = text.trim().split(/\s+/);
  const idx = parseInt(parts[0]);
  const qualityLabel = parts.slice(1).join(' ');
  const session = sessions.get(m.sender);
  if (!session?.videos?.[idx]) return m.reply('❌ جلسة منتهية');
  const video = session.videos[idx];
  await m.react('⏳');
  await m.reply(`⏳ جاري التحميل المباشر من YouTube...\n🎬 ${video.title}\n📊 ${qualityLabel}`);
  try {
    const { formats, title } = await getYtFormats(video.id);
    const qMap = QUALITY_MAP.find(q => q.label === qualityLabel);
    if (!qMap) throw new Error('جودة غير معروفة');
    const videoFmt = findFormat(formats, qMap.itags);
    if (!videoFmt) throw new Error(`جودة ${qualityLabel} غير متاحة`);
    const audioFmt = formats.filter(f => f.mimeType?.includes('audio/') && f.url).sort((a,b) => (b.bitrate||0)-(a.bitrate||0))[0];
    let rawBuf;
    if (videoFmt.itag === 18 || !audioFmt) {
      rawBuf = await downloadToBuffer(videoFmt.url);
    } else {
      const videoBuf = await downloadToBuffer(videoFmt.url);
      const audioBuf = await downloadToBuffer(audioFmt.url);
      const tmpVideo = join(tmpdir(), `yt_v_${Date.now()}.mp4`);
      const tmpAudio = join(tmpdir(), `yt_a_${Date.now()}.mp4`);
      const tmpOut = join(tmpdir(), `yt_mux_${Date.now()}.mp4`);
      writeFileSync(tmpVideo, videoBuf);
      writeFileSync(tmpAudio, audioBuf);
      await new Promise((resolve, reject) => {
        const ff = spawn('ffmpeg', ['-y', '-i', tmpVideo, '-i', tmpAudio, '-c:v', 'copy', '-c:a', 'aac', '-movflags', '+faststart', tmpOut]);
        ff.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg mux exit ${code}`)));
        ff.on('error', reject);
      });
      rawBuf = readFileSync(tmpOut);
      try { unlinkSync(tmpVideo); unlinkSync(tmpAudio); unlinkSync(tmpOut); } catch {}
    }
    const finalBuf = await fixBuffer(rawBuf, false);
    await conn.sendMessage(m.chat, { video: finalBuf, mimetype: 'video/mp4', fileName: `${title}_${qualityLabel}.mp4`, caption: `🎬 *${title}*\n📥 مباشر YouTube (${qualityLabel})` }, { quoted: m });
    await m.react('✅');
  } catch (e) { console.error(e); await m.react('❌'); await m.reply(`⚠️ فشل التحميل المباشر: ${e.message}`); }
};

async function handleFallbackCommand(m, conn, url, sourceFn, isAudio = false) {
  if (!url?.includes('youtu')) return m.reply('❌ رابط يوتيوب غير صحيح');
  await m.react('⏳');
  try {
    const { buffer, title } = await downloadFromSource(sourceFn(url), isAudio);
    if (isAudio) {
      await conn.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mpeg', fileName: `${title}.mp3`, ptt: false }, { quoted: m });
    } else {
      await conn.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4', fileName: `${title}.mp4`, caption: `🎬 ${title}` }, { quoted: m });
    }
    await m.react('✅');
  } catch (e) { await m.react('❌'); await m.reply(`⚠️ ${e.message}`); }
}

var handler = async (m, { conn, text, usedPrefix, command }) => {
  const url = text?.trim();
  switch (command) {
    case 'يوتيوب': case 'يوتوب': case 'بحث': case 'ytsearch':
      return handlerSearch(m, { conn, text, usedPrefix });
    case 'ytinfo':
      return handlerInfo(m, { conn, text });

    case 'ytdl_y2meta_video':
      return handlerY2metaVideo(m, { conn, text });
    case 'ytdl_y2meta_audio':
      return handlerY2metaAudio(m, { conn, text });

    case 'ytdl_ytmp3gg_video':
      return handlerYtmp3ggVideo(m, { conn, text });
    case 'ytdl_ytmp3gg_audio':
      return handlerYtmp3ggAudio(m, { conn, text });

    case 'ytdl_direct':
      return handlerDirectYt(m, { conn, text });

    case 'ddownr-144': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => ddownrFetch(u, '144'), false);
    case 'ddownr-240': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => ddownrFetch(u, '240'), false);
    case 'ddownr-360': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => ddownrFetch(u, '360'), false);
    case 'ddownr-480': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => ddownrFetch(u, '480'), false);
    case 'ddownr-720': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => ddownrFetch(u, '720'), false);
    case 'ddownr-1080': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => ddownrFetch(u, '1080'), false);
    case 'ddownr-128': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => ddownrFetch(u, '128'), true);
    case 'ddownr-320': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => ddownrFetch(u, '320'), true);

    case 'yt144': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => saveNowFetch(u, '144'), false);
    case 'yt240': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => saveNowFetch(u, '240'), false);
    case 'yt360': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => saveNowFetch(u, '360'), false);
    case 'yt480': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => saveNowFetch(u, '480'), false);
    case 'yt720': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => saveNowFetch(u, '720'), false);
    case 'yt1080': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => saveNowFetch(u, '1080'), false);
    case 'yt1440': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => saveNowFetch(u, '1440'), false);
    case 'yt4k': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => saveNowFetch(u, '4k'), false);
    case 'ytmp3-128': if (!url) return m.reply('❌ أرسل رابط يوتيوب'); return handleFallbackCommand(m, conn, url, (u) => saveNowFetch(u, 'mp3'), true);

    default:
      return m.reply('❌ أمر غير معروف');
  }
};

handler.help = ['يوتيوب <بحث>'];
handler.tags = ['downloader'];
handler.command = /^(يوتيوب|يوتوب|بحث|ytsearch|ytinfo|ytdl_y2meta_video|ytdl_y2meta_audio|ytdl_ytmp3gg_video|ytdl_ytmp3gg_audio|ytdl_direct|ddownr-144|ddownr-240|ddownr-360|ddownr-480|ddownr-720|ddownr-1080|ddownr-128|ddownr-320|yt144|yt240|yt360|yt480|yt720|yt1080|yt1440|yt4k|ytmp3-128)$/i;

export default handler;