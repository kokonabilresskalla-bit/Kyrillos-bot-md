/* ═══════════════════════════════════════════════════════════
   🍁 KYRILLOS MD — قياس السرعة (HTML تفاعلي)
   📁 /home/container/plugins/ping.js
   ✅ عرض HTML شبيه بالبيانو | قياس حقيقي | رسوم متحركة
   👑 Dev: كيرا كوكو
   ═══════════════════════════════════════════════════════════ */

import { Buffer } from 'buffer'
import { performance } from 'perf_hooks'

/* ═══════════════════════════════════════════
   🏆 الهوية
   ═══════════════════════════════════════════ */
const BRAND = {
  botName: 'KYRILLOS-MD',
  developer: 'KYRILLOS-MD',
  emoji: '🍁'
}

/* ═══════════════════════════════════════════
   🎨 توليد صفحة HTML ديناميكية
   ═══════════════════════════════════════════ */
function buildHTML(pingMs, uptime, status, barPercent, color) {
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
html,body{margin:0;padding:0;background:linear-gradient(135deg,#1a0033,#2d1b4e,#000);font-family:Arial,sans-serif;overflow-x:hidden;color:white;}
body{padding:15px 10px;}
.title{text-align:center;color:#ffd700;font-size:22px;font-weight:bold;letter-spacing:2px;text-shadow:0 0 15px #ffd700;margin-bottom:4px;}
.sub{text-align:center;color:#a78bfa;font-size:11px;margin-bottom:15px;letter-spacing:1px;}

/* 🍁 بطاقة النتيجة */
.card{background:linear-gradient(135deg,rgba(45,27,78,.9),rgba(26,0,51,.9));border:2px solid #7c3aed;border-radius:15px;padding:18px;margin:10px 0;box-shadow:0 0 20px rgba(124,58,237,.4);}

/* ⚡ دائرة السرعة */
.speed-circle{width:130px;height:130px;margin:0 auto 15px;position:relative;border-radius:50%;background:conic-gradient(${color} 0deg, ${color} ${barPercent * 3.6}deg, #2d1b4e ${barPercent * 3.6}deg, #2d1b4e 360deg);padding:6px;box-shadow:0 0 30px ${color}80;}
.speed-circle-inner{width:100%;height:100%;border-radius:50%;background:#0a0015;display:flex;flex-direction:column;align-items:center;justify-content:center;}
.speed-value{font-size:34px;font-weight:bold;color:${color};text-shadow:0 0 15px ${color};line-height:1;}
.speed-unit{font-size:13px;color:#a78bfa;margin-top:2px;letter-spacing:1px;}

/* 📊 معلومات */
.info-row{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;margin:6px 0;background:rgba(0,0,0,.4);border-radius:8px;border-left:3px solid #7c3aed;}
.info-label{color:#a78bfa;font-size:12px;font-weight:bold;}
.info-value{color:#ffd700;font-size:13px;font-weight:bold;text-shadow:0 0 5px #ffd700;}

/* 🎨 شريط التقييم */
.rating-bar{margin-top:15px;background:#0a0015;border-radius:10px;height:20px;overflow:hidden;border:1px solid #4c1d95;position:relative;}
.rating-fill{height:100%;width:${barPercent}%;background:linear-gradient(90deg,#10b981,#fbbf24,#ef4444);border-radius:10px;transition:width 1s ease;box-shadow:0 0 15px ${color};}
.rating-text{position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:bold;color:#fff;text-shadow:1px 1px 3px #000;}

/* 🏷️ الحالة */
.status{text-align:center;font-size:18px;font-weight:bold;color:${color};text-shadow:0 0 12px ${color};margin-top:15px;padding:10px;background:rgba(0,0,0,.5);border-radius:10px;border:1px solid ${color};}

/* 🍁 الشعار */
.badge{text-align:center;color:#ffd700;font-size:11px;margin-top:15px;letter-spacing:3px;text-shadow:0 0 8px #ffd700;opacity:.9;}

/* ✨ أنيميشن */
@keyframes pulse{0%,100%{transform:scale(1);}50%{transform:scale(1.03);}}
.pulse{animation:pulse 2s infinite;}
</style>
</head>
<body>
<div class="title">🍁 KYRILLOS-MD PING ⚡</div>
<div class="sub">قياس سرعة البوت الحقيقية</div>

<div class="card pulse">
  <div class="speed-circle">
    <div class="speed-circle-inner">
      <div class="speed-value">${pingMs}</div>
      <div class="speed-unit">ms</div>
    </div>
  </div>
  <div class="status">${status}</div>
</div>

<div class="card">
  <div class="info-row">
    <span class="info-label">⚡ الرياكشن</span>
    <span class="info-value">${pingMs} ms</span>
  </div>
  <div class="info-row">
    <span class="info-label">⏱️ مدة التشغيل</span>
    <span class="info-value">${uptime}</span>
  </div>
  <div class="info-row">
    <span class="info-label">🟢 الحالة</span>
    <span class="info-value">متصل</span>
  </div>
</div>

<div class="card">
  <div style="color:#a78bfa;font-size:12px;font-weight:bold;margin-bottom:8px;text-align:center;">🎯 تقييم السرعة</div>
  <div class="rating-bar">
    <div class="rating-fill"></div>
    <div class="rating-text">${barPercent}%</div>
  </div>
</div>

<div class="badge">🍁 KYRILLOS-MD 🍁</div>
<div class="badge" style="font-size:9px;">👑 Dev: ${BRAND.developer}</div>
</body>
</html>`
}

/* ═══════════════════════════════════════════
   🎯 الحالة واللون حسب السرعة
   ═══════════════════════════════════════════ */
function getSpeedInfo(ms) {
  if (ms < 80)  return { status: '🏆 ⚡ خارقة', color: '#10b981', bar: 100 }
  if (ms < 150) return { status: '🥇 ✅ ممتازة', color: '#22c55e', bar: 85 }
  if (ms < 300) return { status: '🥈 🟡 جيدة', color: '#fbbf24', bar: 65 }
  if (ms < 600) return { status: '🥉 🟠 مقبولة', color: '#f97316', bar: 45 }
  return { status: '⚠️ 🔴 بطيئة', color: '#ef4444', bar: 25 }
}

/* ═══════════════════════════════════════════
   ⏱️ Uptime
   ═══════════════════════════════════════════ */
const UPTIME_START = Date.now()

function getUptime() {
  const sec = Math.floor((Date.now() - UPTIME_START) / 1000)
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h > 0) return `${h}س ${m}د`
  if (m > 0) return `${m}د ${s}ث`
  return `${s}ث`
}

/* ═══════════════════════════════════════════
   🎯 المعالج الرئيسي
   ═══════════════════════════════════════════ */
const handler = async (m, { conn }) => {

  /* ⚡ قياس سرعة الرياكشن */
  const t1 = performance.now()
  await conn.sendMessage(m.chat, { react: { text: '⚡', key: m.key } })
  const pingMs = Math.round(performance.now() - t1)

  /* 🎨 الحالة */
  const info = getSpeedInfo(pingMs)
  const uptime = getUptime()
  const html = buildHTML(pingMs, uptime, info.status, info.bar, info.color)

  /* 📦 Base64 */
  const data = Buffer.from(JSON.stringify({
    response_id: 'yugioh-ping',
    sections: [
      {
        view_model: {
          primitive: {
            __typename: 'GenAIaeacdsnwHtmlPrimitive',
            payload: html,
            trusted_sources: ['nixel.dev']
          },
          __typename: 'GenAISingleLayoutViewModel'
        }
      }
    ]
  })).toString('base64')

  /* 📤 الإرسال */
  await conn.relayMessage(
    m.chat,
    {
      messageContextInfo: {
        deviceListMetadata: {},
        deviceListMetadataVersion: 2,
        botMetadata: {
          messageDisclaimerText: '',
          botResponseId: 'yugioh-ping-response',
          verificationMetadata: {
            proofs: [
              {
                version: 1,
                useCase: 1,
                signature: 'TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LVZlcmlmaWNhdGlvblNpZ25hdHVyZS5NZXRhZGF0YeN55YRyad2+ZA==',
                certificateChain: [
                  'TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LUNlcnRpZmljYXRlQ2hhaW4uTWV0YWRhdGEOvtJr968bbpKdZreOTwkk9aPN++XPE60RfuzNLkXXc7LE8BOkJOWRpo2oNXaRJ3uCNJ43HY3A+oetnvHSfcxWqmvvTSrBOI5V1NOD6RMsZ/st1XVPUx83AGps1l5jYBOYzqMNy6un2tToJ2Bt9bXRo29tWLZTu8m7TNY/hISwVpVc5tjSet5U7btPN+dMIx2UvykB1jcbWGsdklheeuz8RXSStNXzeaGvsf1lpZ/ugLE4b2BdmlRNKrY6zLE4qFtRYQoS7axOyQX+4QUyN2m9bfm7urQmn+QRSXJwMO7X5kAJJLbkVGJFt9Pm9VXPwQVrK2aaqiXlpusj+7DfDw00OULmYMmZDTqXM0nUVLxj13z0LhMQoQhhNG8utdUn4uKOFceliTZ/xiP+A54GnX9620641bqw3ctfh9NNXPsTEK8hAUD7FDqUhVntHmoEYYEHq8X1tHHZYP49/f2iezTiE8AUaoZo42/jIWQIKohOGNUib2hEqMkW8NsR8vPihvNuqPc0zKZcl6359YFQdjiiW8kCRD/rsDOr9v1eYLFZKYloFyzFqEgj+jcG/V47elOjShJ5CCPwatXwP6HIloVwtgygFsnOFmCg6Ojoivfoz8Nw1qxFwg5OU2cq/1WbWNELKnaFg4eUWCAIJ/3ZIJsEPkgemZxGhE+hdiNn9dkQYBJs1kx2BxdIkJmQ9vJSKkrMz6lTxZM3IJ9mhmKS6zYdU1ppeAao0/ayte997DQParb/AHLN79g0iW1ad0z8ir5jAl0q3a+UZPTSa4YiSqC2PZ/gfxG5wvL2mKmeKowG0RXjmEp5iNxrni+T/HRLZOoH7y0DQ24nMCPg',
                  'TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LUNlcnRpZmljYXRlQ2hhaW4uTWV0YWRhdGHsL0Ccm0ELINFZ2IaBhKaeWnVuh0o6nZLCioCn9xpSADzwIS5VCWO+1eVXT2atJOyf7FYlpB0/JA3Us+aQtekuIkHu/zBXijORZ4ClF4+sF3cSTNg6gY/+6iwLK/zs3bMg+GeJrcI65vXfs95Shxlb2Rd5GRT2/2yBmR6Zkf5QwMJuptUHWtM26WY7/xlkEKGFYDZVqOSylusiOzSALa815zC6dCiHoJNLBEKMlaZZQOk57/+OYoU5zzTaEgLhyvNFHSyAlyLQ3SGFtVHAaJZHSmmSPyJowCOB+92Gkk6SWVMsk6FbU8QJWFtlhzV/W/gZ7WzUlS/AKgN0th9/cq20ToFkW7X9c+rtYavufmuieqFhXgaMD8AGsoN9QC/HzNC9D1nydPfFYEUr9BHVy2nF5gM58Y59r2rT8p5LPARIkUp8g+5DLhyW0tdZFZ1305o4AHCayZnp5rjcU2Xi/c1Qf/djBGakmijlMs4aMzKJYD0c4Q8jdI7sNyd876K2wRD+L6KeD2QB3PtCS4P7BWAl5gh5CJ6ZBrwcaKXZqcSjEwm52MqVCggYZdapAaNYUy/QndttjLOG0wxxwuX1hIhMjPnIKZR1kwnqD5EqlHpilrnojRZvjVGN4zEKmilS8rNstt4HHs/D849W+Q6LRVWiWMs0cT2IugrX+Skxd8En7Gq52UEmuVBrSTpN+UpIu20NsVb9lsvuYh3XO441606tOEY2eKcZJdTtqrOTNqbbTk0zVn1yhbOCvmfctBNDhTwaC5QMi0P9wjU5XI9SBtkdQLizc5oqpoiHeqgb8+aJHVLcbgIJ/KLZKtRWFDfzRNM02Csx4etUUapVd2NA/L0oMs/O5T9sVj9FBJ7q99GWr3PVmxJb36mHZLXC4k1gGN9swE0LtzYsUdT5tUo9ri/hS3W/SM+F1p4Kh4QIgRcG3ciIHGN44bnDh3HDCz0fDnzKYw0bclMxZPctEyJ5gEOPF6OAkjD9dEaRGq/tEPf1k9Aub+v2dEjnfrYWAm4E5Zfhs2Xh0CT0k+SzhgKd0K/46ChJ20G5+blwpIvahvTVS68+aVIX6CwXs4tcVx6FnmVsMOOkIasfaqQLZYbNBkuLoZnQAq4j8yRekrQ=='
                ]
              }
            ]
          }
        }
      },
      botForwardedMessage: {
        message: {
          richResponseMessage: {
            messageType: 1,
            submessages: [
              { messageType: 2, messageText: '⚡ KYRILLOS-MD PING' }
            ],
            unifiedResponse: { data },
            contextInfo: {
              isForwarded: true,
              forwardedAiBotMessageInfo: { botJid: '867051314767696@bot' },
              forwardOrigin: 4
            }
          }
        }
      }
    },
    {}
  )
}

/* ═══════════════════════════════════════════
   🎯 الإعدادات
   ═══════════════════════════════════════════ */
handler.command = /^(قيس|سرعة|بنج|ping|speed|sp|سرعة_البوت)$/i
handler.category = 'tools'
handler.help = ['قيس', 'ping']
handler.tags = ['tools']
handler.usePrefix = true

export default handler