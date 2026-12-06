import { Buffer } from 'buffer'

let handler = async (m, { conn }) => {

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>🐍 سنيك - لعبة الثعبان</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-tap-highlight-color: transparent; }
  body { background: #12181f; color: #fff; font-family: sans-serif; display: flex; flex-direction: column; align-items: center; min-height: 100vh; overflow: hidden; }
  
  .game-card { 
    width: 100%; 
    max-width: 350px; 
    background: #1a222d; 
    border-radius: 12px; 
    padding: 15px; 
    border: 1px solid #2a3545; 
    box-shadow: 0 4px 15px rgba(0,0,0,0.5); 
    margin-top: 10px; 
    text-align: center; 
  }
  
  .header h2 { font-size: 18px; color: #ffcc00; margin-bottom: 5px; }
  .header p { font-size: 11px; color: #7f8c8d; font-weight: bold; margin-bottom: 10px; }

  .canvas-container { 
    border-radius: 5px; 
    overflow: hidden; 
    background: #0a0e14;
    touch-action: none;
  }
  
  canvas { 
    background: #0a0e14; 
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
    gap: 8px;
  }

  .score-display, .level-display {
    background: rgba(0,0,0,0.4);
    padding: 6px 12px;
    border-radius: 30px;
    font-size: 13px;
    font-weight: bold;
    color: #ffd700;
    flex: 1;
    text-align: center;
  }

  .controls {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 10px;
    gap: 5px;
  }

  .controls-row {
    display: flex;
    gap: 5px;
    width: 100%;
    justify-content: center;
  }
  
  .btn {
    flex: 1;
    max-width: 80px;
    background: linear-gradient(145deg, #2a3a5a, #1a2a4a);
    border: none;
    border-radius: 15px;
    padding: 12px;
    color: white;
    font-size: 18px;
    font-weight: bold;
    cursor: pointer;
    touch-action: manipulation;
    box-shadow: 0 4px 15px rgba(0,0,0,0.3);
    transition: all 0.1s ease;
    text-align: center;
  }
  
  .btn:active {
    transform: scale(0.9);
  }

  .btn-reset {
    background: linear-gradient(145deg, #d32f2f, #b71c1c);
    box-shadow: 0 4px 15px rgba(211,47,47,0.3);
    font-size: 13px;
    max-width: 100px;
  }
  
  .footer-info { 
    margin-top: 15px; 
    font-size: 10px; 
    color: #64748b; 
    line-height: 1.6; 
  }
  
  .footer-info a { 
    color: #00ffcc; 
    font-weight: bold; 
    text-decoration: none; 
  }
</style>
</head>
<body>

<div class="game-card">
  <div class="header">
    <h2>🐍 سنيك</h2>
    <p>كل الطعام وتجنب الجدران!</p>
  </div>

  <div class="canvas-container">
    <canvas id="gameCanvas" width="320" height="320"></canvas>
  </div>

  <div class="hud">
    <div class="score-display" id="scoreDisplay">🏆 0</div>
    <div class="level-display" id="levelDisplay">📊 مستوى 1</div>
  </div>

  <div class="controls">
    <div class="controls-row">
      <button class="btn" id="upBtn">⬆️</button>
    </div>
    <div class="controls-row">
      <button class="btn" id="rightBtn">➡️</button>
      <button class="btn" id="downBtn">⬇️</button>
      <button class="btn" id="leftBtn">⬅️</button>
    </div>
    <div class="controls-row">
      <button class="btn btn-reset" id="resetBtn">🔄 إعادة</button>
    </div>
  </div>

  <div class="footer-info">
    👑 ملك المهرجانات - كوكو<br>
    قناتي: <a href=(global.channel || '') target="_blank">انضم الآن</a>
  </div>
</div>

<script>
  (function() {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const scoreDisplay = document.getElementById('scoreDisplay');
    const levelDisplay = document.getElementById('levelDisplay');
    
    // تكييف حجم الكانفس
    function resizeCanvas() {
      const container = canvas.parentElement;
      const containerWidth = container.clientWidth;
      if (containerWidth > 0) {
        const aspectRatio = 320 / 320;
        canvas.style.width = containerWidth + 'px';
        canvas.style.height = (containerWidth * aspectRatio) + 'px';
      }
    }
    
    setTimeout(resizeCanvas, 50);
    window.addEventListener('resize', resizeCanvas);

    // إعدادات اللعبة
    const GRID_SIZE = 20;
    const CELL_SIZE = canvas.width / GRID_SIZE;
    
    let snake = [];
    let food = {};
    let direction = { x: 1, y: 0 };
    let nextDirection = { x: 1, y: 0 };
    let score = 0;
    let level = 1;
    let gameOver = false;
    let gameStarted = false;
    let animationId = null;
    let lastMoveTime = 0;
    let moveInterval = 200;

    // تهيئة اللعبة
    function initGame() {
      snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
      ];
      direction = { x: 1, y: 0 };
      nextDirection = { x: 1, y: 0 };
      score = 0;
      level = 1;
      gameOver = false;
      gameStarted = true;
      moveInterval = 200;
      scoreDisplay.textContent = '🏆 0';
      levelDisplay.textContent = '📊 مستوى 1';
      spawnFood();
    }

    // إنشاء الطعام في مكان عشوائي
    function spawnFood() {
      let newFood;
      let validPosition = false;
      
      while (!validPosition) {
        newFood = {
          x: Math.floor(Math.random() * GRID_SIZE),
          y: Math.floor(Math.random() * GRID_SIZE)
        };
        
        validPosition = true;
        for (let segment of snake) {
          if (segment.x === newFood.x && segment.y === newFood.y) {
            validPosition = false;
            break;
          }
        }
      }
      
      food = newFood;
    }

    // تغيير الاتجاه
    function changeDirection(newX, newY) {
      if (!gameStarted || gameOver) return;
      
      // منع الانعكاس المباشر
      if (direction.x === -newX && direction.y === -newY) return;
      if (direction.x === newX && direction.y === newY) return;
      
      nextDirection = { x: newX, y: newY };
    }

    // تحديث اللعبة
    function updateGame() {
      if (!gameStarted || gameOver) return;
      
      // تطبيق الاتجاه الجديد
      direction = { ...nextDirection };
      
      // حساب رأس الثعبان الجديد
      const head = snake[0];
      const newHead = {
        x: head.x + direction.x,
        y: head.y + direction.y
      };
      
      // فحص الجدران
      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        gameOver = true;
        return;
      }
      
      // فحص الاصطدام بالنفس
      for (let segment of snake) {
        if (segment.x === newHead.x && segment.y === newHead.y) {
          gameOver = true;
          return;
        }
      }
      
      // إضافة الرأس الجديد
      snake.unshift(newHead);
      
      // فحص أكل الطعام
      if (newHead.x === food.x && newHead.y === food.y) {
        score += 10;
        scoreDisplay.textContent = '🏆 ' + score;
        
        // زيادة المستوى كل 50 نقطة
        const newLevel = Math.floor(score / 50) + 1;
        if (newLevel > level) {
          level = newLevel;
          levelDisplay.textContent = '📊 مستوى ' + level;
          // زيادة السرعة
          moveInterval = Math.max(80, 200 - (level - 1) * 20);
        }
        
        spawnFood();
      } else {
        // إزالة الذيل
        snake.pop();
      }
    }

    // رسم اللعبة
    function draw() {
      // خلفية
      ctx.fillStyle = '#0a0e14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // رسم الشبكة
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(canvas.width, i * CELL_SIZE);
        ctx.stroke();
      }
      
      // رسم الطعام
      ctx.fillStyle = '#ff1744';
      ctx.shadowColor = '#ff1744';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(food.x * CELL_SIZE + CELL_SIZE/2, food.y * CELL_SIZE + CELL_SIZE/2, CELL_SIZE/2 - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // رسم الثعبان
      snake.forEach((segment, index) => {
        const x = segment.x * CELL_SIZE;
        const y = segment.y * CELL_SIZE;
        
        // تدرج لوني من الأخضر الفاتح للداكن
        const greenValue = Math.max(100, 255 - index * 5);
        ctx.fillStyle = 'rgb(0, ' + greenValue + ', 0)';
        
        // تأثير مستدير للرأس
        if (index === 0) {
          ctx.fillStyle = '#00e676';
          ctx.shadowColor = '#00e676';
          ctx.shadowBlur = 8;
          ctx.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
          ctx.shadowBlur = 0;
          
          // عيون
          ctx.fillStyle = '#fff';
          ctx.fillRect(x + 4, y + 4, 4, 4);
          ctx.fillRect(x + 12, y + 4, 4, 4);
          ctx.fillStyle = '#000';
          ctx.fillRect(x + 5, y + 5, 2, 2);
          ctx.fillRect(x + 13, y + 5, 2, 2);
        } else {
          ctx.fillRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4);
        }
      });
      
      // شاشة الخسارة
      if (gameOver) {
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#ff1744';
        ctx.font = 'bold 30px Arial';
        ctx.fillText('💀 خسرت!', canvas.width/2, canvas.height/2 - 30);
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 24px Arial';
        ctx.fillText('🏆 ' + score, canvas.width/2, canvas.height/2 + 25);
        ctx.fillStyle = '#81d4fa';
        ctx.font = '14px Arial';
        ctx.fillText('اضغط "إعادة" للعب', canvas.width/2, canvas.height/2 + 75);
        ctx.shadowBlur = 0;
      }
    }

    // دورة اللعبة
    function loop(timestamp) {
      if (!lastMoveTime) lastMoveTime = timestamp;
      
      const elapsed = timestamp - lastMoveTime;
      
      if (elapsed >= moveInterval) {
        updateGame();
        lastMoveTime = timestamp;
      }
      
      draw();
      animationId = requestAnimationFrame(loop);
    }

    // إعادة تعيين
    function resetGame() {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
      lastMoveTime = 0;
      initGame();
      loop(0);
    }

    // أحداث الأزرار - مع التصحيح
    document.getElementById('upBtn').addEventListener('touchstart', function(e) {
      e.preventDefault();
      changeDirection(0, -1);
    });
    document.getElementById('upBtn').addEventListener('mousedown', function(e) {
      e.preventDefault();
      changeDirection(0, -1);
    });
    
    document.getElementById('downBtn').addEventListener('touchstart', function(e) {
      e.preventDefault();
      changeDirection(0, 1);
    });
    document.getElementById('downBtn').addEventListener('mousedown', function(e) {
      e.preventDefault();
      changeDirection(0, 1);
    });
    
    // تصحيح: اليسار = -1 (يتحرك لليسار)
    document.getElementById('leftBtn').addEventListener('touchstart', function(e) {
      e.preventDefault();
      changeDirection(-1, 0);
    });
    document.getElementById('leftBtn').addEventListener('mousedown', function(e) {
      e.preventDefault();
      changeDirection(-1, 0);
    });
    
    // تصحيح: اليمين = 1 (يتحرك لليمين)
    document.getElementById('rightBtn').addEventListener('touchstart', function(e) {
      e.preventDefault();
      changeDirection(1, 0);
    });
    document.getElementById('rightBtn').addEventListener('mousedown', function(e) {
      e.preventDefault();
      changeDirection(1, 0);
    });
    
    document.getElementById('resetBtn').addEventListener('touchstart', function(e) {
      e.preventDefault();
      resetGame();
    });
    document.getElementById('resetBtn').addEventListener('mousedown', function(e) {
      e.preventDefault();
      resetGame();
    });

    // لوحة المفاتيح - مع التصحيح
    document.addEventListener('keydown', function(e) {
      switch(e.key) {
        case 'ArrowUp': changeDirection(0, -1); break;
        case 'ArrowDown': changeDirection(0, 1); break;
        case 'ArrowLeft': changeDirection(-1, 0); break;
        case 'ArrowRight': changeDirection(1, 0); break;
      }
    });

    // بدء اللعبة
    initGame();
    loop(0);
  })();
</script>
</body>
</html>`;

const data = Buffer.from(JSON.stringify({
  "response_id": "snake-game-fixed",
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
        botResponseId: "snake-game-fixed-response",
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
              messageText: "🐍 لعبة سنيك - كل الطعام وتجنب الجدران!"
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

handler.help = ['سنيك', 'snake2', 'ثعبان2']
handler.tags = ['العاب']
handler.command = /^(سنيك|snake2|ثعبان2|لعبة_سنيك)$/i

export default handler