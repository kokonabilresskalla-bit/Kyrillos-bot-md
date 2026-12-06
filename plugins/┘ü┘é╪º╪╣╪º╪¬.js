import { Buffer } from 'buffer'

let handler = async (m, { conn }) => {

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>🎈 لعبة الفقاعات</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-tap-highlight-color: transparent; }
  body { 
    background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
    color: #fff; 
    font-family: 'Segoe UI', Tahoma, sans-serif; 
    display: flex; 
    flex-direction: column; 
    align-items: center; 
    min-height: 100vh; 
    overflow: hidden;
    touch-action: none;
  }
  
  .game-card { 
    width: 100%; 
    max-width: 400px; 
    background: rgba(255, 255, 255, 0.1);
    backdrop-filter: blur(20px);
    border-radius: 20px; 
    padding: 15px; 
    border: 2px solid rgba(255, 255, 255, 0.3); 
    box-shadow: 0 8px 32px rgba(0,0,0,0.3); 
    text-align: center; 
    margin-top: 10px;
  }
  
  .header h2 { 
    font-size: 28px; 
    color: #ffd700; 
    margin-bottom: 10px;
    text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
    animation: titleFloat 2s infinite;
  }
  
  @keyframes titleFloat {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-5px); }
  }
  
  .header p { 
    font-size: 14px; 
    color: #e0e0e0; 
    margin-bottom: 10px; 
  }

  .canvas-container { 
    border-radius: 15px; 
    overflow: hidden; 
    background: linear-gradient(180deg, #87ceeb 0%, #b0e0e6 50%, #f0f8ff 100%);
    border: 2px solid rgba(255, 255, 255, 0.5);
    touch-action: none;
    position: relative;
  }
  
  canvas { 
    display: block; 
    width: 100%;
    height: auto;
    touch-action: none;
  }

  .hud {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin: 10px 0;
    gap: 10px;
  }
  
  .hud-item {
    background: rgba(255,255,255,0.2);
    padding: 10px;
    border-radius: 15px;
    font-size: 14px;
    font-weight: bold;
    border: 1px solid rgba(255,255,255,0.3);
    flex: 1;
  }

  .score-value {
    font-size: 24px;
    color: #ffd700;
    margin-top: 5px;
  }

  .level-value {
    font-size: 24px;
    color: #4ecdc4;
    margin-top: 5px;
  }

  .time-value {
    font-size: 24px;
    color: #ff6b6b;
    margin-top: 5px;
  }

  .controls {
    display: flex;
    gap: 10px;
    margin-top: 10px;
  }
  
  .btn {
    flex: 1;
    background: linear-gradient(145deg, #667eea, #764ba2);
    border: none;
    border-radius: 20px;
    padding: 12px;
    color: white;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
    touch-action: manipulation;
    box-shadow: 0 4px 15px rgba(0,0,0,0.3);
    transition: all 0.2s ease;
    text-align: center;
    border: 1px solid rgba(255, 255, 255, 0.3);
  }
  
  .btn:active {
    transform: scale(0.95);
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  }

  .btn-pause {
    background: linear-gradient(145deg, #f093fb, #f5576c);
  }

  .btn-reset {
    background: linear-gradient(145deg, #4facfe, #00f2fe);
  }
  
  .footer-info { 
    margin-top: 15px; 
    font-size: 11px; 
    color: rgba(255,255,255,0.8); 
    line-height: 1.6; 
  }
  
  .footer-info a { 
    color: #ffd700; 
    font-weight: bold; 
    text-decoration: none; 
  }
</style>
</head>
<body>

<div class="game-card">
  <div class="header">
    <h2>🎈 لعبة الفقاعات</h2>
    <p>انقر على الفقاعات لتفرقعها!</p>
  </div>

  <div class="canvas-container">
    <canvas id="gameCanvas" width="400" height="500"></canvas>
  </div>

  <div class="hud">
    <div class="hud-item">
      <div>النقاط</div>
      <div class="score-value" id="scoreDisplay">0</div>
    </div>
    <div class="hud-item">
      <div>المستوى</div>
      <div class="level-value" id="levelDisplay">1</div>
    </div>
    <div class="hud-item">
      <div>الوقت</div>
      <div class="time-value" id="timeDisplay">60</div>
    </div>
  </div>

  <div class="controls">
    <button class="btn btn-pause" id="pauseBtn">⏸️ إيقاف</button>
    <button class="btn btn-reset" id="resetBtn">🔄 إعادة</button>
  </div>

  <div class="footer-info">
    👑 ملك المهرجانات - كوكو<br>
    ⭐ بالتعاون مع زكرياء<br>
    قناتي: <a href=(global.channel || '') target="_blank">انضم الآن</a>
  </div>
</div>

<script>
  (function() {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const scoreDisplay = document.getElementById('scoreDisplay');
    const levelDisplay = document.getElementById('levelDisplay');
    const timeDisplay = document.getElementById('timeDisplay');
    
    // تكييف حجم الكانفس
    function resizeCanvas() {
      const container = canvas.parentElement;
      const containerWidth = container.clientWidth;
      if (containerWidth > 0) {
        const aspectRatio = 500 / 400;
        canvas.style.width = containerWidth + 'px';
        canvas.style.height = (containerWidth * aspectRatio) + 'px';
      }
    }
    
    setTimeout(resizeCanvas, 50);
    window.addEventListener('resize', resizeCanvas);

    // إعدادات اللعبة
    let score = 0;
    let level = 1;
    let timeLeft = 60;
    let gameActive = true;
    let isPaused = false;
    let animationId = null;
    let bubbles = [];
    let particles = [];
    let lastTime = Date.now();
    let bubbleSpawnTimer = 0;
    let bubbleSpeed = 1;
    
    // ألوان الفقاعات
    const bubbleColors = [
      '#ff6b6b', '#4ecdc4', '#ffd700', '#ff9ff3', 
      '#54a0ff', '#5f27cd', '#ff9f43', '#00d2d3'
    ];
    
    // إنشاء فقاعة
    function createBubble() {
      const radius = 20 + Math.random() * 25;
      return {
        x: Math.random() * (canvas.width - radius * 2) + radius,
        y: canvas.height + radius,
        radius: radius,
        color: bubbleColors[Math.floor(Math.random() * bubbleColors.length)],
        speed: (1 + Math.random() * 2) * bubbleSpeed,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.02 + Math.random() * 0.03,
        wobbleAmount: 10 + Math.random() * 20
      };
    }
    
    // إنشاء جزيئات
    function createParticles(x, y, color) {
      for (let i = 0; i < 15; i++) {
        const angle = (Math.PI * 2 * i) / 15;
        const speed = 2 + Math.random() * 3;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 30 + Math.random() * 20,
          color: color,
          radius: 2 + Math.random() * 3
        });
      }
    }
    
    // رسم الفقاعة
    function drawBubble(bubble) {
      ctx.save();
      
      // الظل
      ctx.shadowColor = 'rgba(0,0,0,0.2)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 3;
      
      // جسم الفقاعة
      ctx.fillStyle = bubble.color;
      ctx.beginPath();
      ctx.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);
      ctx.fill();
      
      // تأثير شفاف
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      
      const gradient = ctx.createRadialGradient(
        bubble.x - bubble.radius * 0.3,
        bubble.y - bubble.radius * 0.3,
        bubble.radius * 0.1,
        bubble.x,
        bubble.y,
        bubble.radius
      );
      gradient.addColorStop(0, 'rgba(255,255,255,0.6)');
      gradient.addColorStop(0.5, 'rgba(255,255,255,0.1)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);
      ctx.fill();
      
      // لمعان
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.ellipse(
        bubble.x - bubble.radius * 0.3,
        bubble.y - bubble.radius * 0.3,
        bubble.radius * 0.2,
        bubble.radius * 0.15,
        -0.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
      
      // حدود
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);
      ctx.stroke();
      
      ctx.restore();
    }
    
    // رسم الجزيئات
    function drawParticles() {
      particles.forEach(p => {
        const alpha = p.life / 50;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });
    }
    
    // تحديث الفقاعات
    function updateBubbles() {
      bubbleSpawnTimer++;
      const spawnInterval = Math.max(20, 60 - level * 5);
      
      if (bubbleSpawnTimer >= spawnInterval && bubbles.length < 20) {
        bubbleSpawnTimer = 0;
        bubbles.push(createBubble());
      }
      
      bubbles = bubbles.filter(bubble => {
        bubble.y -= bubble.speed;
        bubble.wobble += bubble.wobbleSpeed;
        bubble.x += Math.sin(bubble.wobble) * bubble.wobbleAmount * 0.02;
        
        return bubble.y > -bubble.radius * 2;
      });
      
      // تحديث الجزيئات
      particles = particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.1;
        p.life--;
        return p.life > 0;
      });
    }
    
    // معالجة النقر
    function handleClick(x, y) {
      if (!gameActive || isPaused) return;
      
      // تحويل إحداثيات النقر إلى إحداثيات الكانفس
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const canvasX = (x - rect.left) * scaleX;
      const canvasY = (y - rect.top) * scaleY;
      
      // البحث عن فقاعة تم النقر عليها
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const bubble = bubbles[i];
        const dx = canvasX - bubble.x;
        const dy = canvasY - bubble.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= bubble.radius) {
          // تم تفجير الفقاعة
          createParticles(bubble.x, bubble.y, bubble.color);
          bubbles.splice(i, 1);
          
          // حساب النقاط
          const points = Math.floor(100 / bubble.radius * 10);
          score += points;
          scoreDisplay.textContent = score;
          
          // التحقق من المستوى
          if (score >= level * 500) {
            level++;
            levelDisplay.textContent = level;
            bubbleSpeed += 0.2;
            timeLeft = Math.min(60, timeLeft + 10);
            timeDisplay.textContent = timeLeft;
          }
          
          break;
        }
      }
    }
    
    // إيقاف واستئناف
    function togglePause() {
      if (!gameActive) return;
      isPaused = !isPaused;
      const pauseBtn = document.getElementById('pauseBtn');
      pauseBtn.textContent = isPaused ? '▶️ استئناف' : '⏸️ إيقاف';
    }
    
    // إعادة تعيين
    function resetGame() {
      score = 0;
      level = 1;
      timeLeft = 60;
      gameActive = true;
      isPaused = false;
      bubbles = [];
      particles = [];
      bubbleSpeed = 1;
      bubbleSpawnTimer = 0;
      
      scoreDisplay.textContent = '0';
      levelDisplay.textContent = '1';
      timeDisplay.textContent = '60';
      document.getElementById('pauseBtn').textContent = '⏸️ إيقاف';
      
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
      lastTime = Date.now();
      loop();
    }
    
    // أحداث النقر
    canvas.addEventListener('click', function(e) {
      handleClick(e.clientX, e.clientY);
    });
    
    canvas.addEventListener('touchstart', function(e) {
      e.preventDefault();
      const touch = e.touches[0];
      handleClick(touch.clientX, touch.clientY);
    });
    
    // أزرار التحكم
    document.getElementById('pauseBtn').addEventListener('click', togglePause);
    document.getElementById('pauseBtn').addEventListener('touchstart', function(e) {
      e.preventDefault();
      togglePause();
    });
    
    document.getElementById('resetBtn').addEventListener('click', resetGame);
    document.getElementById('resetBtn').addEventListener('touchstart', function(e) {
      e.preventDefault();
      resetGame();
    });
    
    // دورة اللعبة
    function loop() {
      if (!gameActive) {
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ff1744';
        ctx.font = 'bold 40px Arial';
        ctx.fillText('⏰ انتهى الوقت!', canvas.width/2, canvas.height/2 - 30);
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 30px Arial';
        ctx.fillText('النقاط: ' + score, canvas.width/2, canvas.height/2 + 25);
        ctx.fillStyle = '#fff';
        ctx.font = '20px Arial';
        ctx.fillText('اضغط إعادة للعب مرة أخرى', canvas.width/2, canvas.height/2 + 75);
        return;
      }
      
      const currentTime = Date.now();
      const deltaTime = (currentTime - lastTime) / 1000;
      lastTime = currentTime;
      
      if (!isPaused) {
        // تحديث الوقت
        if (deltaTime >= 1) {
          timeLeft--;
          timeDisplay.textContent = timeLeft;
          if (timeLeft <= 0) {
            gameActive = false;
          }
        }
        
        updateBubbles();
      }
      
      // رسم الخلفية
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, '#87ceeb');
      gradient.addColorStop(0.5, '#b0e0e6');
      gradient.addColorStop(1, '#f0f8ff');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // رسم الفقاعات
      bubbles.forEach(drawBubble);
      drawParticles();
      
      // رسم حالة الإيقاف
      if (isPaused) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 40px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('⏸️ إيقاف مؤقت', canvas.width/2, canvas.height/2);
      }
      
      animationId = requestAnimationFrame(loop);
    }
    
    // بدء اللعبة
    resetGame();
  })();
</script>
</body>
</html>`;

const data = Buffer.from(JSON.stringify({
  "response_id": "bubble-pop-game",
  "sections": [
    {
      "view_model": {
        "primitive": {
          "__typename": "GenAIaeacdsnwHtmlPrimitive",
          "payload": html,
          "trusted_sources": ["nixel.dev"]
        },
        "__typename": "GenAISingleLayoutViewModel"
      }
    }
  ]
})).toString('base64')

await conn.relayMessage(
  m.chat,
  {
    senderKeyDistributionMessage: {
      groupId: "120363411834515372@g.us",
      axolotlSenderKeyDistributionMessage: "MwjFpdmVBBANGiB6lEux/Pnhi0j1sT2PewNb+d2iFIIK3egN99JnX95hhSIhBVobwYQxWomLnL5p2iRRMh9ieu2dCUF/kntmSsbUKrw2"
    },
    messageContextInfo: {
      deviceListMetadata: {},
      deviceListMetadataVersion: 2,
      botMetadata: {
        messageDisclaimerText: "",
        botResponseId: "bubble-pop-response",
        verificationMetadata: {
          proofs: [
            {
              version: 1,
              useCase: 1,
              signature: "TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LVZlcmlmaWNhdGlvblNpZ25hdHVyZS5NZXRhZGF0YeN55YRyad2+ZA==",
              certificateChain: [
                "TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LUNlcnRpZmljYXRlQ2hhaW4uTWV0YWRhdGEOvtJr968bbpKdZreOTwkk9aPN++XPE60RfuzNLkXXc7LE8BOkJOWRpo2oNXaRJ3uCNJ43HY3A+oetnvHSfcxWqmvvTSrBOI5V1NOD6RMsZ/st1XVPUx83AGps1l5jYBOYzqMNy6un2tToJ2Bt9bXRo29tWLZTu8m7TNY/hISwVpVc5tjSet5U7btPN+dMIx2UvykB1jcbWGsdklheeuz8RXSStNXzeaGvsf1lpZ/ugLE4b2BdmlRNKrY6zLE4qFtRYQoS7axOyQX+4QUyN2m9bfm7urQmn+QRSXJwMO7X5kAJJLbkVGJFt9Pm9VXPwQVrK2aaqiXlpusj+7DfDw00OULmYMmZDTqXM0nUVLxj13z0LhMQoQhhNG8utdUn4uKOFceliTZ/xiP+A54GnX9620641bqw3ctfh9NNXPsTEK8hAUD7FDqUhVntHmoEYYEHq8X1tHHZYP49/f2iezTiE8AUaoZo42/jIWQIKohOGNUib2hEqMkW8NsR8vPihvNuqPc0zKZcl6359YFQdjiiW8kCRD/rsDOr9v1eYLFZKYloFyzFqEgj+jcG/V47elOjShJ5CCPwatXwP6HIloVwtgygFsnOFmCg6Ojoivfoz8Nw1qxFwg5OU2cq/1WbWNELKnaFg4eUWCAIJ/3ZIJsEPkgemZxGhE+hdiNn9dkQYBJs1kx2BxdIkJmQ9vJSKkrMz6lTxZM3IJ9mhmKS6zYdU1ppeAao0/ayte997DQParb/AHLN79g0iW1ad0z8ir5jAl0q3a+UZPTSa4YiSqC2PZ/gfxG5wvL2mKmeKowG0RXjmEp5iNxrni+T/HRLZOoH7y0DQ24nMCPg",
                "TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LUNlcnRpZmljYXRlQ2hhaW4uTWV0YWRhdGHsL0Ccm0ELINFZ2IaBhKaeWnVuh0o6nZLCioCn9xpSADzwIS5VCWO+1eVXT2atJOyf7FYlpB0/JA3Us+aQtekuIkHu/zBXijORZ4ClF4+sF3cSTNg6gY/+6iwLK/zs3bMg+GeJrcI65vXfs95Shxlb2Rd5GRT2/2yBmR6Zkf5QwMJuptUHWtM26WY7/xlkEKGFYDZVqOSylusiOzSALa815zC6dCiHoJNLBEKMlaZZQOk57/+OYoU5zzTaEgLhyvNFHSyAlyLQ3SGFtVHAaJZHSmmSPyJowCOB+92Gkk6SWVMsk6FbU8QJWFtlhzV/W/gZ7WzUlS/AKgN0th9/cq20ToFkW7X9c+rtYavufmuieqFhXgaMD8AGsoN9QC/HzNC9D1nydPfFYEUr9BHVy2nF5gM58Y59r2rT8p5LPARIkUp8g+5DLhyW0tdZFZ1305o4AHCayZnp5rjcU2Xi/c1Qf/djBGakmijlMs4aMzKJYD0c4Q8jdI7sNyd876K2wRD+L6KeD2QB3PtCS4P7BWAl5gh5CJ6ZBrwcaKXZqcSjEwm52MqVCgYZdapAaNYUy/QndttjLOG0wxxwuX1hIhMjPnIKZR1kwnqD5EqlHpilrnojRZvjVGN4zEKmilS8rNstt4HHs/D849W+Q6LRVWiWMs0cT2IugrX+Skxd8En7Gq52UEmuVBrSTpN+UpIu20NsVb9lsvuYh3XO441606tOEY2eKcZJdTtqrOTNqbbTk0zVn1yhbOCvmfctBNDhTwaC5QMi0P9wjU5XI9SBtkdQLizc5oqpoiHeqgb8+aJHVLcbgIJ/KLZKtRWFDfzRNM02Csx4etUUapVd2NA/L0oMs/O5T9sVj9FBJ7q99GWr3PVmxJb36mHZLXC4k1gGN9swE0LtzYsUdT5tUo9ri/hS3W/SM+F1p4Kh4QIgRcG3ciIHGN44bnDh3HDCz0fDnzKYw0bclMxZPctEyJ5gEOPF6OAkjD9dEaRGq/tEPf1k9Aub+v2dEjnfrYWAm4E5Zfhs2Xh0CT0k+SzhgKd0K/46ChJ20G5+blwpIvahvTVS68+aVIX6CwXs4tcVx6FnmVsMOOkIasfaqQLZYbNBkuLoZnQAq4j8yRekrQ=="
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
            {
              messageType: 2,
              messageText: "🎈 لعبة الفقاعات - انقر لتفجير الفقاعات!"
            }
          ],
          unifiedResponse: { data },
          contextInfo: {
            isForwarded: true,
            forwardedAiBotMessageInfo: {
              botJid: "867051314767696@bot"
            },
            forwardOrigin: 4
          }
        }
      }
    }
  },
  {}
)

}

handler.help = ['فقاعات', 'bubble', 'bubbles']
handler.tags = ['العاب']
handler.command = /^(فقاعات|bubble|bubbles|لعبة_فقاعات)$/i

export default handler