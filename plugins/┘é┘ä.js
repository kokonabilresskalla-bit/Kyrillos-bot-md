import axios from 'axios';
import crypto from 'crypto';

// خريطة اللغات حسب الصوت
const voiceMap = {
    // Indonesian
    'Gadis': { id: '173', lang: 'id' },
    'Ardi': { id: '174', lang: 'id' },
    'Siti': { id: '404', lang: 'id' },
    'Dimas': { id: '405', lang: 'id' },
    'Tuti': { id: '488', lang: 'id' },
    'Jajang': { id: '489', lang: 'id' },
    
    // English
    'Abbi': { id: '540', lang: 'en' },
    'Bella': { id: '541', lang: 'en' },
    'Hollie': { id: '542', lang: 'en' },
    'Maisie': { id: '543', lang: 'en' },
    'Mia': { id: '544', lang: 'en' },
    'Olivia': { id: '545', lang: 'en' },
    'Alfie': { id: '546', lang: 'en' },
    'Elliot': { id: '547', lang: 'en' },
    'Ethan': { id: '548', lang: 'en' },
    'Noah': { id: '549', lang: 'en' },
    
    // Turkish
    'Meryem': { id: '218', lang: 'tr' },
    'Ibrahim': { id: '219', lang: 'tr' },
    
    // Japanese
    'Aoi': { id: '779', lang: 'ja' },
    'Daichi': { id: '780', lang: 'ja' },
    'Mayu': { id: '781', lang: 'ja' },
    'Naoki': { id: '782', lang: 'ja' },
    'Shiori': { id: '783', lang: 'ja' },
    'Nanami': { id: '178', lang: 'ja' },
    'Keita': { id: '179', lang: 'ja' },
    
    // Korean
    'BongJin': { id: '785', lang: 'ko' },
    'GookMin': { id: '786', lang: 'ko' },
    'Hyunsu': { id: '787', lang: 'ko' },
    'JiMin': { id: '788', lang: 'ko' },
    'SeoHyeon': { id: '789', lang: 'ko' },
    'SoonBok': { id: '790', lang: 'ko' },
    'YuJin': { id: '791', lang: 'ko' },
    'SunHi': { id: '180', lang: 'ko' },
    'InJoon': { id: '181', lang: 'ko' },
    
    // Multilingual    'Algenib': { id: '817', lang: 'en' },
    'Despina': { id: '824', lang: 'en' },
    'Enceladus': { id: '825', lang: 'en' },
    'Ava': { id: '663', lang: 'en' },
    'Marcello': { id: '695', lang: 'it' },
    'William': { id: '713', lang: 'en' },
    'Ash': { id: '706', lang: 'en' },
    'Sage': { id: '709', lang: 'en' }
};

const list_model = Object.keys(voiceMap);

function randomRevenuecatId() {
    return 'rc_anon_' + crypto.randomBytes(8).toString('hex');
}

async function voiserTTS(text, model) {
    const base_url = 'https://app-tts.voiser.ai';

    if (!voiceMap[model]) {
        return { success: false, error: 'Voice not found. Available: ' + list_model.join(', ') };
    }
    
    const voiceId = voiceMap[model].id;
    const lang = voiceMap[model].lang;

    // تنظيف النص
    const cleanText = text.trim().substring(0, 5000); // حد أقصى 5000 حرف
    if (!cleanText) {
        return { success: false, error: 'Empty text' };
    }

    const revenuecatId = randomRevenuecatId();

    try {
        // Step 1: Register
        const registerRes = await axios.post(`${base_url}/members`, {
            mac: null,
            platform: "android",
            revenuecatId: revenuecatId,
            fcmToken: ""
        }, {
            headers: {
                'User-Agent': 'Neo/1.0',
                'Content-Type': 'application/json'
            },
            timeout: 10000
        });

        const memberCode = registerRes.data?.memberCode;        if (!memberCode) {
            return { success: false, error: 'Register failed: No memberCode' };
        }

        // Step 2: Generate TTS
        const generateRes = await axios.post(`${base_url}/tts`, {
            memberCode: memberCode,
            text: cleanText,
            voiceId: voiceId,
            pitch: "0",
            speed: "1.0",
            mood: "neutral",
            instruction: "",
            hasEmotionTag: false,
            lang: lang  // ← اللغة الصحيحة حسب الصوت!
        }, {
            headers: {
                'User-Agent': 'Dart/3.0 (dart:io)',
                'Content-Type': 'application/json'
            },
            timeout: 30000
        });

        if (generateRes.data?.status !== "1" || !generateRes.data?.file) {
            return { 
                success: false, 
                error: 'Generate failed',
                raw: generateRes.data 
            };
        }

        return {
            success: true,
            audio_url: generateRes.data.file,
            id: generateRes.data.id
        };
    } catch (e) {
        let errorMsg = e.message;
        if (e.response) {
            errorMsg = `HTTP ${e.response.status}: ${JSON.stringify(e.response.data).substring(0, 200)}`;
        }
        return { success: false, error: errorMsg };
    }
}

const handler = async (m, { conn, args, usedPrefix, command, text }) => {
    const inputText = text || args.join(' ');
    
    if (!inputText) {
        return conn.sendMessage(m.chat, {            text: `❌ مثال: ${usedPrefix + command} Bella مرحبا كيف حالك\n\n📋 الأصوات المتاحة:\n${list_model.join('\n')}`
        }, { quoted: m });
    }

    const parts = inputText.split(' ');
    const voiceName = parts[0];
    const textToSpeak = parts.slice(1).join(' ');

    if (!voiceMap[voiceName]) {
        return conn.sendMessage(m.chat, {
            text: `❌ الصوت "${voiceName}" غير موجود!\n\n📋 الأصوات المتاحة:\n${list_model.join('\n')}\n\n💡 مثال: ${usedPrefix + command} Bella مرحبا`
        }, { quoted: m });
    }

    if (!textToSpeak) {
        return conn.sendMessage(m.chat, {
            text: `❌ اكتب النص بعد اسم الصوت!\n\n💡 مثال: ${usedPrefix + command} ${voiceName} مرحبا كيف حالك`
        }, { quoted: m });
    }

    try {
        await conn.sendMessage(m.chat, {
            text: `🎤 جاري توليد الصوت بـ "${voiceName}" (${voiceMap[voiceName].lang})...`
        }, { quoted: m });

        const result = await voiserTTS(textToSpeak, voiceName);

        if (!result.success) {
            return conn.sendMessage(m.chat, {
                text: `❌ فشل توليد الصوت:\n${result.error}`
            }, { quoted: m });
        }

        await conn.sendMessage(m.chat, {
            audio: { url: result.audio_url },
            mimetype: 'audio/mpeg',
            ptt: false,
            contextInfo: {
                forwardingScore: 0,
                isForwarded: false,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: '120363303397727142@newsletter',
                    newsletterName: global.botNameShort || 'KYRILLOS-MD',
                    serverMessageId: 137
                }
            }
        }, { quoted: m });

    } catch (error) {
        console.error(error);        conn.sendMessage(m.chat, {
            text: `*[❌] حدث خطأ:*\n${error.message}`
        }, { quoted: m });
    }
};

handler.help = ['voiser <voice> <text>'];
handler.tags = ['tools'];
handler.command = /^(قل|tts)$/i;

export default handler;