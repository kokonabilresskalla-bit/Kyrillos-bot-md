// plugins/upload.js
// 🍁 KYRILLOS-MD - رفع الملفات إلى السيرفرات 🚀

import axios from 'axios';
import fetch from 'node-fetch';
import FormData from 'form-data';
import { fileTypeFromBuffer } from 'file-type';
import { downloadContentFromMessage, generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';
import { theme } from '../core/theme.js';

// ═══════════════════════════════════════
// 📌 معلومات البوت - يوغي يو
// ═══════════════════════════════════════
const EMOJI = '🍁';
const BOT_NAME = 'KYRILLOS-MD';
const CHANNEL_JID = (global.channelJid || '');
const CHANNEL_NAME = global.botNameShort || 'KYRILLOS-MD';

// Catbox userhash
const CATBOX_USERHASH = '212ce85752788d4a6166e44eb';

// 🖼️ صور يوغي يو الافتراضية
const KYRILLOS_IMAGES = [
    'https://iili.io/onYxluS.jpg',
    'https://iili.io/onYxqaR.jpg',
    'https://iili.io/onYTzZP.jpg',
    'https://iili.io/onYIKep.jpg',
    'https://iili.io/onYzzHQ.jpg'
];

function getRandomImage() {
    return KYRILLOS_IMAGES[Math.floor(Math.random() * KYRILLOS_IMAGES.length)];
}

// ─── دالة إرسال النتيجة مع زر نسخ ───
async function sendResultWithCopyButton(conn, jid, text, link, quoted) {
    try {
        const randomImage = getRandomImage();
        const media = await prepareWAMessageMedia(
            { image: { url: randomImage } },
            { upload: conn.waUploadToServer }
        );

        const buttons = [
            {
                name: 'cta_copy',
                buttonParamsJson: JSON.stringify({
                    display_text: '📋 نسخ الرابط',
                    id: 'copy_link',
                    copy_code: link
                })
            },
            {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: '📂 الـقـائـمـة',
                    id: '.اوامر'
                })
            }
        ];

        const interactiveMessage = {
            body: { text: text },
            footer: { text: `${EMOJI} ${BOT_NAME}` },
            header: {
                hasMediaAttachment: true,
                imageMessage: media.imageMessage
            },
            nativeFlowMessage: { buttons },
            contextInfo: {
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: CHANNEL_JID,
                    serverMessageId: '',
                    newsletterName: CHANNEL_NAME
                }
            }
        };

        const msg = generateWAMessageFromContent(
            jid,
            {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: proto.Message.InteractiveMessage.fromObject(interactiveMessage)
                    }
                }
            },
            { userJid: conn.user.jid, quoted: quoted }
        );

        await conn.relayMessage(jid, msg.message, {
            messageId: msg.key.id
        });

    } catch (e) {
        console.error('[Upload] Error sending with button:', e);
        // طريقة احتياطية
        await conn.sendMessage(jid, { text: text }, { quoted: quoted });
    }
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const q = m.quoted ? m.quoted : m;
  const mime = (q.msg || q).mimetype || '';

  // ✅ عرض قائمة السيرفرات
  if (!m.quoted && !text) {
    return m.reply(theme.build([
      { type: 'title', text: '📤 رفع الملفات إلى السيرفرات' },
      { type: 'subtitle', text: 'اختر سيرفر الرفع' },
      { type: 'divider' },
      { type: 'info', label: '1', value: 'Gofile (أي ملف)' },
      { type: 'info', label: '2', value: 'Catbox (أي ملف) 🔥' },
      { type: 'info', label: '3', value: 'Quax (أي ملف)' },
      { type: 'info', label: '4', value: 'Uguu (أي ملف)' },
      { type: 'divider' },
      { type: 'line', text: `📌 رد على ملف ثم اكتب ${usedPrefix + command} 2` },
      { type: 'line', text: `📌 أو رد على ملف واكتب ${usedPrefix + command} فقط` }
    ]));
  }

  // ✅ الرفع التلقائي على Catbox (افتراضي)
  if (m.quoted && !text) {
    await uploadToCatboxHandler(m, conn, q);
    return;
  }

  // ✅ رفع مع اختيار السيرفر
  if (m.quoted && text) {
    const option = parseInt(text);
    if (isNaN(option) || option < 1 || option > 4) {
      return m.reply(theme.build([
        { type: 'title', text: '❌ خيار غير صالح' },
        { type: 'warning', text: 'الرجاء إدخال رقم صحيح بين 1 و 4' }
      ]));
    }

    switch (option) {
      case 1:
        await uploadToGofileHandler(m, conn, q);
        break;
      case 2:
        await uploadToCatboxHandler(m, conn, q);
        break;
      case 3:
        await uploadToQuaxHandler(m, conn, q);
        break;
      case 4:
        await uploadToUguuHandler(m, conn, q);
        break;
      default:
        m.reply(theme.build([
          { type: 'title', text: '❌ خيار غير صالح' }
        ]));
    }
    return;
  }
};

// ═══════════════════════════════════════════════════════════════
// دوال رفع Catbox
// ═══════════════════════════════════════════════════════════════

async function uploadToCatboxHandler(m, conn, q) {
  await m.react('⏳');
  try {
    const mime = (q.msg || q).mimetype || '';
    
    const stream = await downloadContentFromMessage(q.msg || q, mime.split('/')[0]);
    let buffer = Buffer.from([]);
    for await (const chunk of stream) {
      buffer = Buffer.concat([buffer, chunk]);
    }

    const type = await fileTypeFromBuffer(buffer);
    const ext = type?.ext || 'bin';

    const form = new FormData();
    form.append('reqtype', 'fileupload');
    form.append('userhash', CATBOX_USERHASH);
    form.append('fileToUpload', buffer, { filename: `file.${ext}` });

    const res = await fetch('https://catbox.moe/user/api.php', {
      method: 'POST',
      body: form,
      headers: { ...form.getHeaders() }
    });

    const link = await res.text();

    if (!res.ok || !link.startsWith('https://')) throw new Error(link);

    await m.react('✅');

    const resultText = theme.build([
      { type: 'title', text: '✅ تم الرفع بنجاح' },
      { type: 'info', label: '☁️ السيرفر', value: 'Catbox' },
      { type: 'divider' },
      { type: 'info', label: '🔗 الرابط', value: link.trim() }
    ]);

    await sendResultWithCopyButton(conn, m.chat, resultText, link.trim(), m);

  } catch (error) {
    await m.react('❌');
    await m.reply(theme.build([
      { type: 'title', text: '❌ فشل رفع Catbox' },
      { type: 'warning', text: error.message }
    ]));
  }
}

// ═══════════════════════════════════════════════════════════════
// دالة رفع Gofile
// ═══════════════════════════════════════════════════════════════

async function uploadToGofileHandler(m, conn, q) {
  await m.react('⏳');
  try {
    const media = await q.download();
    const { ext } = await fileTypeFromBuffer(media);

    const form = new FormData();
    form.append('file', media, `file.${ext}`);

    const res = await fetch('https://store1.gofile.io/uploadFile', {
      method: 'POST',
      body: form
    });

    const data = await res.json();
    if (data.status !== 'ok') throw new Error('فشل الرفع');

    await m.react('✅');

    const link = data.data.downloadPage;
    const resultText = theme.build([
      { type: 'title', text: '✅ تم الرفع بنجاح' },
      { type: 'info', label: '☁️ السيرفر', value: 'Gofile' },
      { type: 'divider' },
      { type: 'info', label: '🔗 الرابط', value: link }
    ]);

    await sendResultWithCopyButton(conn, m.chat, resultText, link, m);

  } catch (error) {
    await m.react('❌');
    await m.reply(theme.build([
      { type: 'title', text: '❌ فشل رفع Gofile' },
      { type: 'warning', text: error.message }
    ]));
  }
}

// ═══════════════════════════════════════════════════════════════
// دالة رفع Quax
// ═══════════════════════════════════════════════════════════════

async function uploadToQuaxHandler(m, conn, q) {
  await m.react('⏳');
  try {
    const media = await q.download();
    const { ext } = await fileTypeFromBuffer(media);

    const form = new FormData();
    form.append('files[]', media, `file.${ext}`);

    const res = await fetch('https://qu.ax/upload.php', {
      method: 'POST',
      body: form
    });

    const result = await res.json();
    if (!result?.success) throw new Error('فشل الرفع');

    await m.react('✅');

    const link = result.files[0].url;
    const resultText = theme.build([
      { type: 'title', text: '✅ تم الرفع بنجاح' },
      { type: 'info', label: '☁️ السيرفر', value: 'Quax' },
      { type: 'divider' },
      { type: 'info', label: '🔗 الرابط', value: link }
    ]);

    await sendResultWithCopyButton(conn, m.chat, resultText, link, m);

  } catch (error) {
    await m.react('❌');
    await m.reply(theme.build([
      { type: 'title', text: '❌ فشل رفع Quax' },
      { type: 'warning', text: error.message }
    ]));
  }
}

// ═══════════════════════════════════════════════════════════════
// دالة رفع Uguu
// ═══════════════════════════════════════════════════════════════

async function uploadToUguuHandler(m, conn, q) {
  await m.react('⏳');
  try {
    const media = await q.download();
    const { ext } = await fileTypeFromBuffer(media);

    const form = new FormData();
    form.append('files[]', media, `file.${ext}`);

    const res = await fetch('https://uguu.se/upload.php', {
      method: 'POST',
      body: form
    });

    const result = await res.json();
    if (!result.files?.length) throw new Error('فشل الرفع');

    await m.react('✅');

    const link = result.files[0].url;
    const resultText = theme.build([
      { type: 'title', text: '✅ تم الرفع بنجاح' },
      { type: 'info', label: '☁️ السيرفر', value: 'Uguu' },
      { type: 'divider' },
      { type: 'info', label: '🔗 الرابط', value: link }
    ]);

    await sendResultWithCopyButton(conn, m.chat, resultText, link, m);

  } catch (error) {
    await m.react('❌');
    await m.reply(theme.build([
      { type: 'title', text: '❌ فشل رفع Uguu' },
      { type: 'warning', text: error.message }
    ]));
  }
}

handler.help = ['رفع'];
handler.tags = ['tools'];
handler.command = ['لينك', 'لرابط2', 'upload2'];

export default handler;