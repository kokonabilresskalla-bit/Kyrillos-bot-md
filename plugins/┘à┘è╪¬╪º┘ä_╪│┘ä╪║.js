// plugins/metal_slug.js
// 🍁 KYRILLOS-MD - لعبة ميتال سلغ

import { Buffer } from 'buffer';

let handler = async (m, { conn }) => {

const html = `<!DOCTYPE html>
<html lang="ar">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>🎮 ميتال سلغ - لعبة القتال</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-tap-highlight-color: transparent; }
  body { 
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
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
    background: rgba(0, 0, 0, 0.5);
    border-radius: 20px; 
    padding: 15px; 
    border: 2px solid #e94560; 
    box-shadow: 0 8px 32px rgba(0,0,0,0.7); 
    text-align: center; 
    margin-top: 10px;
  }
  
  .header h2 { 
    font-size: 28px; 
    color: #ffd700; 
    margin-bottom: 10px;
    text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
    animation: titleGlow 2s infinite;
  }
  
  @keyframes titleGlow {
    0%, 100% { text-shadow: 2px 2px 4px rgba(0,0,0,0.5); }
    50% { text-shadow: 0 0 20px #ffd700, 0 0 40px #ffd700; }
  }
  
  .header p { 
    font-size: 14px; 
    color: #e0e0e0; 
    margin-bottom: 10px; 
  }

  .canvas-container { 
    border-radius: 10px; 
    overflow: hidden; 
    background: #000;
    border: 2px solid #e94560;
    touch-action: none;
    position: relative;
  }
  
  canvas { 
    background: #000; 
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
    background: rgba(0,0,0,0.5);
    padding: 8px 12px;
    border-radius: 15px;
    font-size: 14px;
    font-weight: bold;
    border: 1px solid #e94560;
    flex: 1;
  }

  .health-bar {
    width: 100%;
    height: 10px;
    background: #333;
    border-radius: 5px;
    overflow: hidden;
    margin-top: 5px;
  }

  .health-fill {
    height: 100%;
    background: linear-gradient(90deg, #ff0000, #00ff00);
    transition: width 0.3s ease;
    border-radius: 5px;
  }

  .controls {
    display: flex;
    gap: 10px;
    margin-top: 10px;
    flex-wrap: wrap;
  }
  
  .btn {
    flex: 1;
    min-width: 60px;
    background: linear-gradient(145deg, #e94560, #c73e54);
    border: none;
    border-radius: 20px;
    padding: 15px 10px;
    color: white;
    font-size: 14px;
    font-weight: bold;
    cursor: pointer;
    touch-action: manipulation;
    box-shadow: 0 4px 15px rgba(233, 69, 96, 0.4);
    transition: all 0.2s ease;
    text-align: center;
    border: 1px solid rgba(255, 255, 255, 0.3);
  }
  
  .btn:active {
    transform: scale(0.9);
    box-shadow: 0 2px 8px rgba(233, 69, 96, 0.3);
  }

  .btn-fire {
    background: linear-gradient(145deg, #ff6b6b, #ff4757);
    font-size: 18px;
  }

  .btn-jump {
    background: linear-gradient(145deg, #4ecdc4, #45b7d1);
  }

  .btn-move {
    background: linear-gradient(145deg, #ffd700, #ffa502);
    color: #333;
  }
  
  .footer-info { 
    margin-top: 15px; 
    font-size: 11px; 
    color: #999; 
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
    <h2>🎮 ميتال سلغ</h2>
    <p>🍁 KYRILLOS-MD - ملك اللعبة</p>
  </div>

  <div class="canvas-container">
    <canvas id="gameCanvas" width="400" height="500"></canvas>
  </div>

  <div class="hud">
    <div class="hud-item">
      <div>الصحة</div>
      <div class="health-bar">
        <div class="health-fill" id="healthFill" style="width: 100%"></div>
      </div>
    </div>
    <div class="hud-item">
      <div>النقاط</div>
      <div id="scoreDisplay">0</div>
    </div>
    <div class="hud-item">
      <div>المستوى</div>
      <div id="levelDisplay">1</div>
    </div>
  </div>

  <div class="controls">
    <button class="btn btn-move" id="leftBtn">⬅️</button>
    <button class="btn btn-jump" id="jumpBtn">⬆️</button>
    <button class="btn btn-fire" id="fireBtn">🔥</button>
    <button class="btn btn-move" id="rightBtn">➡️</button>
  </div>

  <div class="footer-info">
    🍁 👑 𝐘𝐔-𝐆𝐈-𝐎𝐇 - ┆KYRILLOS-MD ┆ 👑 🍁
  </div>
</div>

<script>
  (function() {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const healthFill = document.getElementById('healthFill');
    const scoreDisplay = document.getElementById('scoreDisplay');
    const levelDisplay = document.getElementById('levelDisplay');
    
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
    const GRAVITY = 0.5;
    const JUMP_POWER = -12;
    const GROUND_Y = 450;
    const PLAYER_SPEED = 5;
    
    let score = 0;
    let level = 1;
    let gameActive = true;
    let animationId = null;
    let enemies = [];
    let bullets = [];
    let enemyBullets = [];
    let particles = [];
    let keys = { left: false, right: false };
    let enemySpawnTimer = 0;
    
    // اللاعب
    const player = {
      x: 200,
      y: GROUND_Y - 50,
      w: 40,
      h: 50,
      vy: 0,
      health: 100,
      onGround: true,
      shooting: false,
      shootCooldown: 0,
      direction: 1,
      
      draw() {
        ctx.save();
        ctx.translate(this.x + this.w/2, this.y + this.h/2);
        ctx.scale(this.direction, 1);
        ctx.translate(-(this.x + this.w/2), -(this.y + this.h/2));
        
        // الجسم
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(this.x + 10, this.y + 15, 20, 25);
        
        // الرأس
        ctx.fillStyle = '#ffccaa';
        ctx.fillRect(this.x + 8, this.y, 24, 20);
        
        // الشعر
        ctx.fillStyle = '#8b4513';
        ctx.fillRect(this.x + 8, this.y, 24, 8);
        
        // العين
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 25, this.y + 8, 4, 4);
        
        // السلاح
        ctx.fillStyle = '#666';
        ctx.fillRect(this.x + 30, this.y + 12, 15, 5);
        
        // الأرجل
        if (!this.onGround) {
          ctx.fillStyle = '#333';
          ctx.fillRect(this.x + 12, this.y + 40, 8, 10);
          ctx.fillRect(this.x + 20, this.y + 40, 8, 10);
        } else {
          const legOffset = Math.floor(Date.now() / 100) % 4;
          ctx.fillStyle = '#333';
          if (legOffset < 2) {
            ctx.fillRect(this.x + 10, this.y + 40, 8, 10);
            ctx.fillRect(this.x + 22, this.y + 40, 8, 8);
          } else {
            ctx.fillRect(this.x + 14, this.y + 40, 8, 8);
            ctx.fillRect(this.x + 18, this.y + 40, 8, 10);
          }
        }
        
        ctx.restore();
      },
      
      update() {
        this.vy += GRAVITY;
        this.y += this.vy;
        
        if (this.y >= GROUND_Y - this.h) {
          this.y = GROUND_Y - this.h;
          this.vy = 0;
          this.onGround = true;
        } else {
          this.onGround = false;
        }
        
        if (keys.left && this.x > 0) {
          this.x -= PLAYER_SPEED;
          this.direction = -1;
        }
        if (keys.right && this.x < canvas.width - this.w) {
          this.x += PLAYER_SPEED;
          this.direction = 1;
        }
        
        if (this.shootCooldown > 0) this.shootCooldown--;
      },
      
      jump() {
        if (this.onGround) {
          this.vy = JUMP_POWER;
          this.onGround = false;
        }
      },
      
      shoot() {
        if (this.shootCooldown === 0) {
          bullets.push({
            x: this.x + (this.direction === 1 ? this.w : -10),
            y: this.y + 20,
            w: 8,
            h: 4,
            speed: 10 * this.direction,
            direction: this.direction
          });
          this.shootCooldown = 15;
        }
      },
      
      takeDamage(damage) {
        this.health -= damage;
        updateHealthBar();
        if (this.health <= 0) {
          gameActive = false;
        }
      }
    };
    
    // الأعداء
    function createEnemy() {
      const type = Math.random() < 0.7 ? 'soldier' : 'tank';
      return {
        x: canvas.width + 20,
        y: type === 'tank' ? GROUND_Y - 60 : GROUND_Y - 40,
        w: type === 'tank' ? 50 : 35,
        h: type === 'tank' ? 50 : 40,
        health: type === 'tank' ? 3 : 1,
        type: type,
        speed: type === 'tank' ? 1 : 2 + level * 0.5,
        shootTimer: Math.floor(Math.random() * 100) + 50,
        direction: -1
      };
    }
    
    function drawEnemy(enemy) {
      if (enemy.type === 'soldier') {
        // جندي
        ctx.fillStyle = '#8b0000';
        ctx.fillRect(enemy.x + 10, enemy.y + 10, 15, 20);
        ctx.fillStyle = '#ffccaa';
        ctx.fillRect(enemy.x + 8, enemy.y, 19, 15);
        ctx.fillStyle = '#000';
        ctx.fillRect(enemy.x + 5, enemy.y + 5, 4, 4);
        ctx.fillStyle = '#666';
        ctx.fillRect(enemy.x - 5, enemy.y + 15, 8, 4);
      } else {
        // دبابة
        ctx.fillStyle = '#555';
        ctx.fillRect(enemy.x, enemy.y + 20, 50, 30);
        ctx.fillStyle = '#444';
        ctx.fillRect(enemy.x + 15, enemy.y + 5, 20, 15);
        ctx.fillStyle = '#666';
        ctx.fillRect(enemy.x + 20, enemy.y - 5, 10, 10);
        // عجلات
        ctx.fillStyle = '#333';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(enemy.x + 8 + i * 12, enemy.y + 50, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    
    function updateEnemy(enemy) {
      enemy.x -= enemy.speed;
      enemy.shootTimer--;
      
      if (enemy.shootTimer <= 0) {
        enemyBullets.push({
          x: enemy.x,
          y: enemy.y + 20,
          w: 6,
          h: 4,
          speed: -7
        });
        enemy.shootTimer = Math.floor(Math.random() * 100) + 50;
      }
      
      return enemy.x > -enemy.w;
    }
    
    // الجزيئات
    function createParticles(x, y) {
      for (let i = 0; i < 10; i++) {
        particles.push({
          x: x,
          y: y,
          vx: Math.random() * 4 - 2,
          vy: Math.random() * 4 - 2,
          life: 30,
          color: '#ffd700'
        });
      }
    }
    
    function updateParticles() {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        if (p.life <= 0) {
          particles.splice(i, 1);
        }
      }
    }
    
    function drawParticles() {
      particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 3, 3);
      });
    }
    
    // ===== التحكم بالأزرار (غير معكوس) =====
    function handleFire() {
      if (gameActive) player.shoot();
    }
    
    function handleJump() {
      if (gameActive) player.jump();
    }
    
    function handleMove(direction, pressed) {
      if (direction === 'left') keys.left = pressed;
      if (direction === 'right') keys.right = pressed;
    }
    
    // زر اليسار ◀
    document.getElementById('leftBtn').addEventListener('touchstart', function(e) {
      e.preventDefault();
      handleMove('left', true);
    });
    document.getElementById('leftBtn').addEventListener('touchend', function(e) {
      e.preventDefault();
      handleMove('left', false);
    });
    document.getElementById('leftBtn').addEventListener('mousedown', function(e) {
      e.preventDefault();
      handleMove('left', true);
    });
    document.getElementById('leftBtn').addEventListener('mouseup', function(e) {
      e.preventDefault();
      handleMove('left', false);
    });
    
    // زر اليمين ▶
    document.getElementById('rightBtn').addEventListener('touchstart', function(e) {
      e.preventDefault();
      handleMove('right', true);
    });
    document.getElementById('rightBtn').addEventListener('touchend', function(e) {
      e.preventDefault();
      handleMove('right', false);
    });
    document.getElementById('rightBtn').addEventListener('mousedown', function(e) {
      e.preventDefault();
      handleMove('right', true);
    });
    document.getElementById('rightBtn').addEventListener('mouseup', function(e) {
      e.preventDefault();
      handleMove('right', false);
    });
    
    // زر القفز ⬆️
    document.getElementById('jumpBtn').addEventListener('touchstart', function(e) {
      e.preventDefault();
      handleJump();
    });
    document.getElementById('jumpBtn').addEventListener('mousedown', function(e) {
      e.preventDefault();
      handleJump();
    });
    
    // زر النار 🔥
    document.getElementById('fireBtn').addEventListener('touchstart', function(e) {
      e.preventDefault();
      handleFire();
    });
    document.getElementById('fireBtn').addEventListener('mousedown', function(e) {
      e.preventDefault();
      handleFire();
    });
    
    // لوحة المفاتيح
    document.addEventListener('keydown', function(e) {
      if (e.key === 'ArrowLeft') handleMove('left', true);
      if (e.key === 'ArrowRight') handleMove('right', true);
      if (e.key === ' ') {
        e.preventDefault();
        handleFire();
      }
      if (e.key === 'ArrowUp') handleJump();
    });
    
    document.addEventListener('keyup', function(e) {
      if (e.key === 'ArrowLeft') handleMove('left', false);
      if (e.key === 'ArrowRight') handleMove('right', false);
    });
    
    function updateHealthBar() {
      healthFill.style.width = player.health + '%';
    }
    
    function updateHUD() {
      scoreDisplay.textContent = score;
      levelDisplay.textContent = level;
    }
    
    // دورة اللعبة
    function loop() {
      if (!gameActive) {
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ff1744';
        ctx.font = 'bold 40px Arial';
        ctx.fillText('💀 خسرت!', canvas.width/2, canvas.height/2 - 30);
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 30px Arial';
        ctx.fillText('النقاط: ' + score, canvas.width/2, canvas.height/2 + 25);
        ctx.fillStyle = '#fff';
        ctx.font = '20px Arial';
        ctx.fillText('اضغط إعادة التحميل للعب', canvas.width/2, canvas.height/2 + 75);
        return;
      }
      
      // تحديث
      player.update();
      
      // إنشاء الأعداء
      enemySpawnTimer++;
      if (enemySpawnTimer >= Math.max(30, 120 - level * 10)) {
        enemySpawnTimer = 0;
        if (enemies.length < 5) {
          enemies.push(createEnemy());
        }
      }
      
      // تحديث الأعداء
      enemies = enemies.filter(enemy => updateEnemy(enemy));
      
      // تحديث الرصاص
      bullets = bullets.filter(bullet => {
        bullet.x += bullet.speed;
        return bullet.x > -bullet.w && bullet.x < canvas.width + bullet.w;
      });
      
      enemyBullets = enemyBullets.filter(bullet => {
        bullet.x += bullet.speed;
        return bullet.x > -bullet.w && bullet.x < canvas.width + bullet.w;
      });
      
      // تصادم الرصاص مع الأعداء
      for (let i = bullets.length - 1; i >= 0; i--) {
        for (let j = enemies.length - 1; j >= 0; j--) {
          const bullet = bullets[i];
          const enemy = enemies[j];
          if (bullet.x < enemy.x + enemy.w && bullet.x + bullet.w > enemy.x &&
              bullet.y < enemy.y + enemy.h && bullet.y + bullet.h > enemy.y) {
            bullets.splice(i, 1);
            enemy.health--;
            createParticles(enemy.x + enemy.w/2, enemy.y + enemy.h/2);
            if (enemy.health <= 0) {
              enemies.splice(j, 1);
              score += enemy.type === 'tank' ? 100 : 50;
              updateHUD();
              if (score >= level * 500) {
                level++;
                updateHUD();
                player.health = Math.min(100, player.health + 20);
                updateHealthBar();
              }
            }
            break;
          }
        }
      }
      
      // تصادم رصاص الأعداء مع اللاعب
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const bullet = enemyBullets[i];
        if (bullet.x < player.x + player.w && bullet.x + bullet.w > player.x &&
            bullet.y < player.y + player.h && bullet.y + bullet.h > player.y) {
          enemyBullets.splice(i, 1);
          player.takeDamage(10);
          createParticles(player.x + player.w/2, player.y + player.h/2);
        }
      }
      
      // تصادم الأعداء مع اللاعب
      for (let enemy of enemies) {
        if (enemy.x < player.x + player.w && enemy.x + enemy.w > player.x &&
            enemy.y < player.y + player.h && enemy.y + enemy.h > player.y) {
          player.takeDamage(20);
          enemy.health--;
          if (enemy.health <= 0) {
            enemies = enemies.filter(e => e !== enemy);
            score += enemy.type === 'tank' ? 100 : 50;
            updateHUD();
          }
        }
      }
      
      updateParticles();
      
      // رسم
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // الأرض
      ctx.fillStyle = '#333';
      ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
      ctx.fillStyle = '#444';
      ctx.fillRect(0, GROUND_Y, canvas.width, 5);
      
      // رسم كل العناصر
      drawParticles();
      enemies.forEach(drawEnemy);
      player.draw();
      
      // رسم الرصاص
      bullets.forEach(bullet => {
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(bullet.x, bullet.y, bullet.w, bullet.h);
      });
      
      enemyBullets.forEach(bullet => {
        ctx.fillStyle = '#ff1744';
        ctx.fillRect(bullet.x, bullet.y, bullet.w, bullet.h);
      });
      
      animationId = requestAnimationFrame(loop);
    }
    
    // بدء اللعبة
    loop();
  })();
</script>
</body>
</html>`;

const data = Buffer.from(JSON.stringify({
  "response_id": "metal-slug-game-yugioh",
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
})).toString('base64');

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
        botResponseId: "metal-slug-response",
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
              messageText: "🎮 لعبة ميتال سلغ - حارب الأعداء!"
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
);

};

handler.help = ['ميتال_سلغ', 'metalslug', 'قتال'];
handler.tags = ['العاب'];
handler.command = /^(ميتال_سلغ|metalslug|metal_slug)$/i;

export default handler;