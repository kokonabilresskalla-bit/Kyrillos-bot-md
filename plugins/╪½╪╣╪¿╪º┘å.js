import { Buffer } from 'buffer'

let handler = async (m, { conn }) => {

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>🐍 ثعبان النيون</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-tap-highlight-color: transparent; }
  body { 
    background: #0a0a0f; 
    color: #fff; 
    font-family: 'Segoe UI', Tahoma, sans-serif; 
    display: flex; 
    flex-direction: column; 
    align-items: center; 
    min-height: 100vh; 
    overflow: hidden;
    touch-action: manipulation;
  }
  
  .game-card { 
    width: 100%; 
    max-width: 400px; 
    background: rgba(10,10,20,0.9); 
    border-radius: 15px; 
    padding: 15px; 
    border: 1px solid #00ffff; 
    box-shadow: 0 0 30px rgba(0,255,255,0.2), inset 0 0 20px rgba(0,255,255,0.05); 
    margin-top: 10px; 
    text-align: center; 
  }
  
  .header h2 { 
    font-size: 22px; 
    color: #00ffff; 
    margin-bottom: 5px; 
    text-shadow: 0 0 10px #00ffff, 0 0 20px #00ffff; 
    animation: glow 1.5s ease-in-out infinite alternate;
  }
  @keyframes glow {
    from { text-shadow: 0 0 10px #00ffff, 0 0 20px #00ffff; }
    to { text-shadow: 0 0 20px #00ffff, 0 0 40px #00ffff, 0 0 60px #00ffff; }
  }
  .header p { font-size: 12px; color: #aaa; margin-bottom: 10px; }

  .canvas-container { 
    border-radius: 10px; 
    overflow: hidden; 
    background: #000; 
    touch-action: none;
    position: relative;
  }
  
  canvas { 
    display: block; 
    width: 100%; 
    height: auto; 
    touch-action: none;
    background: #000;
  }

  .hud {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin: 10px 0;
    gap: 10px;
  }

  .score-display, .high-score-display {
    background: rgba(0,255,255,0.1);
    padding: 8px 15px;
    border-radius: 30px;
    font-size: 14px;
    font-weight: bold;
    color: #00ffff;
    flex: 1;
    text-align: center;
    border: 1px solid #00ffff;
    box-shadow: 0 0 15px rgba(0,255,255,0.2);
  }

  .controls {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 10px;
    gap: 8px;
  }

  .controls-row {
    display: flex;
    gap: 10px;
    width: 100%;
    justify-content: center;
  }
  
  .btn {
    flex: 1;
    max-width: 100px;
    background: rgba(0,255,255,0.1);
    border: 1px solid #00ffff;
    border-radius: 15px;
    padding: 15px;
    color: #00ffff;
    font-size: 22px;
    font-weight: bold;
    cursor: pointer;
    touch-action: manipulation;
    box-shadow: 0 0 15px rgba(0,255,255,0.2);
    transition: all 0.1s ease;
    text-align: center;
  }
  
  .btn:active {
    transform: scale(0.85);
    background: rgba(0,255,255,0.3);
    box-shadow: 0 0 25px rgba(0,255,255,0.6);
  }

  .btn-reset {
    background: rgba(255,0,255,0.1);
    border-color: #ff00ff;
    color: #ff00ff;
    box-shadow: 0 0 15px rgba(255,0,255,0.2);
    font-size: 14px;
    max-width: 110px;
    padding: 10px;
  }
  .btn-reset:active {
    background: rgba(255,0,255,0.3);
    box-shadow: 0 0 25px rgba(255,0,255,0.6);
  }

  .btn-music {
    background: rgba(0,255,0,0.1);
    border-color: #00ff00;
    color: #00ff00;
    box-shadow: 0 0 15px rgba(0,255,0,0.2);
    font-size: 14px;
    max-width: 110px;
    padding: 10px;
  }
  .btn-music:active {
    background: rgba(0,255,0,0.3);
    box-shadow: 0 0 25px rgba(0,255,0,0.6);
  }
  
  .footer-info { 
    margin-top: 15px; 
    font-size: 11px; 
    color: #555; 
    line-height: 1.6; 
  }
  
  .footer-info a { 
    color: #00ffff; 
    font-weight: bold; 
    text-decoration: none; 
  }
</style>
</head>
<body>

<div class="game-card">
  <div class="header">
    <h2>🐍 ثعبان النيون</h2>
    <p>كل الطعام المتوهج وانمو بسرعة!</p>
  </div>

  <div class="canvas-container">
    <canvas id="gameCanvas" width="400" height="400"></canvas>
  </div>

  <div class="hud">
    <div class="score-display" id="scoreDisplay">🏆 النقاط: 0</div>
    <div class="high-score-display" id="highScoreDisplay">👑 الأعلى: 0</div>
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
      <button class="btn btn-music" id="musicBtn">🎵 الموسيقى</button>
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
    const highScoreDisplay = document.getElementById('highScoreDisplay');
    const musicBtn = document.getElementById('musicBtn');
    
    // تكييف حجم الكانفس
    function resizeCanvas() {
      const container = canvas.parentElement;
      const containerWidth = container.clientWidth;
      if (containerWidth > 0) {
        canvas.style.width = containerWidth + 'px';
        canvas.style.height = containerWidth + 'px';
      }
    }
    setTimeout(resizeCanvas, 50);
    window.addEventListener('resize', resizeCanvas);

    // إعدادات اللعبة
    const GRID_SIZE = 20; // حجم الخلية
    const GRID_WIDTH = canvas.width / GRID_SIZE; // 20
    const GRID_HEIGHT = canvas.height / GRID_SIZE; // 20
    
    let snake = [];
    let food = {};
    let direction = 'right';
    let nextDirection = 'right';
    let score = 0;
    let highScore = 0;
    let gameRunning = false;
    let gameOver = false;
    let animationId = null;
    let lastUpdate = 0;
    let updateInterval = 150; // مللي ثانية بين كل خطوة
    let particles = [];
    
    // إعدادات الموسيقى
    let audioCtx = null;
    let musicGain = null;
    let musicInterval = null;
    let musicEnabled = true;
    let musicStarted = false;
    let currentStep = 0;
    
    // تحميل أعلى نتيجة من التخزين المحلي
    try {
      highScore = localStorage.getItem('neonSnakeHighScore') || 0;
      highScoreDisplay.textContent = '👑 الأعلى: ' + highScore;
    } catch(e) {}
    
    // تهيئة اللعبة
    function initGame() {
      // ثعبان مكون من 3 أجزاء في المنتصف
      snake = [
        {x: 10, y: 10},
        {x: 9, y: 10},
        {x: 8, y: 10}
      ];
      direction = 'right';
      nextDirection = 'right';
      score = 0;
      scoreDisplay.textContent = '🏆 النقاط: 0';
      particles = [];
      spawnFood();
    }
    
    // إنشاء طعام عشوائي
    function spawnFood() {
      let newFood;
      do {
        newFood = {
          x: Math.floor(Math.random() * GRID_WIDTH),
          y: Math.floor(Math.random() * GRID_HEIGHT)
        };
      } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
      food = newFood;
    }
    
    // إنشاء جسيمات عند أكل الطعام
    function spawnParticles(x, y, color) {
      for (let i = 0; i < 20; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 3;
        particles.push({
          x: x * GRID_SIZE + GRID_SIZE/2,
          y: y * GRID_SIZE + GRID_SIZE/2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          color: color
        });
      }
    }
    
    // تحديث الجسيمات
    function updateParticles() {
      particles = particles.filter(p => p.life > 0);
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.03;
        p.vy += 0.05; // جاذبية
      });
    }
    
    // رسم الخلفية الشبكية
    function drawBackground() {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // شبكة نيون
      ctx.strokeStyle = 'rgba(0,255,255,0.1)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= GRID_WIDTH; i++) {
        ctx.beginPath();
        ctx.moveTo(i * GRID_SIZE, 0);
        ctx.lineTo(i * GRID_SIZE, canvas.height);
        ctx.stroke();
      }
      for (let i = 0; i <= GRID_HEIGHT; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * GRID_SIZE);
        ctx.lineTo(canvas.width, i * GRID_SIZE);
        ctx.stroke();
      }
    }
    
    // رسم الثعبان بتأثير نيون
    function drawSnake() {
      snake.forEach((segment, index) => {
        const x = segment.x * GRID_SIZE;
        const y = segment.y * GRID_SIZE;
        const size = GRID_SIZE - 2;
        
        // توهج خارجي
        ctx.shadowColor = index === 0 ? '#00ffff' : '#00ff88';
        ctx.shadowBlur = index === 0 ? 20 : 10;
        
        // لون متدرج
        const ratio = index / snake.length;
        const r = Math.floor(0 + ratio * 100);
        const g = Math.floor(255 - ratio * 100);
        const b = Math.floor(255);
        ctx.fillStyle = index === 0 ? '#00ffff' : 'rgb(' + r + ',' + g + ',' + b + ')';
        
        // رسم مربع بحواف دائرية
        ctx.beginPath();
        ctx.roundRect(x+1, y+1, size, size, 4);
        ctx.fill();
        
        // عيون للرأس
        if (index === 0) {
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#000';
          const eyeSize = 4;
          if (direction === 'right') {
            ctx.fillRect(x + size - eyeSize - 2, y + 3, eyeSize, eyeSize);
            ctx.fillRect(x + size - eyeSize - 2, y + size - eyeSize - 3, eyeSize, eyeSize);
          } else if (direction === 'left') {
            ctx.fillRect(x + 2, y + 3, eyeSize, eyeSize);
            ctx.fillRect(x + 2, y + size - eyeSize - 3, eyeSize, eyeSize);
          } else if (direction === 'up') {
            ctx.fillRect(x + 3, y + 2, eyeSize, eyeSize);
            ctx.fillRect(x + size - eyeSize - 3, y + 2, eyeSize, eyeSize);
          } else {
            ctx.fillRect(x + 3, y + size - eyeSize - 2, eyeSize, eyeSize);
            ctx.fillRect(x + size - eyeSize - 3, y + size - eyeSize - 2, eyeSize, eyeSize);
          }
          ctx.fillStyle = '#fff';
          if (direction === 'right') {
            ctx.fillRect(x + size - eyeSize - 1, y + 4, 2, 2);
            ctx.fillRect(x + size - eyeSize - 1, y + size - eyeSize - 2, 2, 2);
          } else if (direction === 'left') {
            ctx.fillRect(x + 3, y + 4, 2, 2);
            ctx.fillRect(x + 3, y + size - eyeSize - 2, 2, 2);
          } else if (direction === 'up') {
            ctx.fillRect(x + 4, y + 3, 2, 2);
            ctx.fillRect(x + size - eyeSize - 2, y + 3, 2, 2);
          } else {
            ctx.fillRect(x + 4, y + size - eyeSize - 1, 2, 2);
            ctx.fillRect(x + size - eyeSize - 2, y + size - eyeSize - 1, 2, 2);
          }
        }
      });
      ctx.shadowBlur = 0;
    }
    
    // رسم الطعام مع نبض
    function drawFood() {
      const pulse = Math.sin(Date.now() / 300) * 0.2 + 0.8;
      const x = food.x * GRID_SIZE + GRID_SIZE/2;
      const y = food.y * GRID_SIZE + GRID_SIZE/2;
      const radius = GRID_SIZE/2 * pulse;
      
      ctx.shadowColor = '#ff00ff';
      ctx.shadowBlur = 25;
      
      // توهج خارجي
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius * 2);
      gradient.addColorStop(0, '#ff00ff');
      gradient.addColorStop(0.5, '#ff00aa');
      gradient.addColorStop(1, 'rgba(255,0,255,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius * 2, 0, Math.PI * 2);
      ctx.fill();
      
      // النواة
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0;
    }
    
    // رسم الجسيمات
    function drawParticles() {
      particles.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }
    
    // شاشة بداية / نهاية
    function drawOverlay() {
      if (gameOver || !gameRunning) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#00ffff';
        ctx.font = 'bold 32px Arial';
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 20;
        if (gameOver) {
          ctx.fillText('💀 انتهت اللعبة!', canvas.width/2, canvas.height/2 - 40);
        } else {
          ctx.fillText('🐍 ثعبان النيون', canvas.width/2, canvas.height/2 - 40);
        }
        ctx.fillStyle = '#ff00ff';
        ctx.font = 'bold 24px Arial';
        ctx.fillText('النقاط: ' + score, canvas.width/2, canvas.height/2 + 10);
        ctx.fillStyle = '#fff';
        ctx.font = '16px Arial';
        ctx.fillText('اضغط أي زر للبدء', canvas.width/2, canvas.height/2 + 50);
        ctx.shadowBlur = 0;
      }
    }
    
    // تحديث منطق اللعبة
    function updateGame() {
      if (!gameRunning || gameOver) return;
      
      const now = Date.now();
      if (now - lastUpdate < updateInterval) return;
      lastUpdate = now;
      
      // تحديث الاتجاه
      direction = nextDirection;
      
      // رأس جديدة
      const head = {...snake[0]};
      switch(direction) {
        case 'right': head.x++; break;
        case 'left': head.x--; break;
        case 'up': head.y--; break;
        case 'down': head.y++; break;
      }
      
      // فحص الاصطدام بالجدار
      if (head.x < 0 || head.x >= GRID_WIDTH || head.y < 0 || head.y >= GRID_HEIGHT) {
        gameOver = true;
        gameRunning = false;
        // حفظ أعلى نتيجة
        if (score > highScore) {
          highScore = score;
          highScoreDisplay.textContent = '👑 الأعلى: ' + highScore;
          try { localStorage.setItem('neonSnakeHighScore', highScore); } catch(e) {}
        }
        return;
      }
      
      // فحص الاصطدام بالذات
      if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        gameOver = true;
        gameRunning = false;
        if (score > highScore) {
          highScore = score;
          highScoreDisplay.textContent = '👑 الأعلى: ' + highScore;
          try { localStorage.setItem('neonSnakeHighScore', highScore); } catch(e) {}
        }
        return;
      }
      
      // إضافة الرأس
      snake.unshift(head);
      
      // فحص أكل الطعام
      if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreDisplay.textContent = '🏆 النقاط: ' + score;
        spawnParticles(food.x, food.y, '#ff00ff');
        spawnFood();
        // زيادة السرعة تدريجياً
        if (updateInterval > 60) {
          updateInterval -= 2;
        }
      } else {
        // إزالة الذيل
        snake.pop();
      }
    }
    
    // دورة الرسم
    function draw() {
      drawBackground();
      drawSnake();
      drawFood();
      drawParticles();
      drawOverlay();
    }
    
    // حلقة اللعبة
    function gameLoop() {
      updateGame();
      updateParticles();
      draw();
      animationId = requestAnimationFrame(gameLoop);
    }
    
    // إعادة تعيين
    function resetGame() {
      initGame();
      gameOver = false;
      gameRunning = true;
      lastUpdate = Date.now();
      updateInterval = 150;
    }
    
    // ============ الموسيقى ============
    function initAudio() {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        musicGain = audioCtx.createGain();
        musicGain.gain.value = 0.12;
        musicGain.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    }
    
    function playNote(freq, time, duration, type, gainValue) {
      if (!audioCtx || !musicGain) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(gainValue, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start(time);
      osc.stop(time + duration);
    }
    
    function playDrum(time) {
      if (!audioCtx || !musicGain) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, time);
      osc.frequency.exponentialRampToValueAtTime(50, time + 0.08);
      gain.gain.setValueAtTime(0.2, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start(time);
      osc.stop(time + 0.08);
    }
    
    function scheduleMusic() {
      if (!audioCtx || !musicGain || !musicEnabled) return;
      const stepDuration = 0.2;
      const stepsPerBar = 8;
      const now = audioCtx.currentTime;
      
      // نغمات إلكترونية
      const bassPattern = [110, 110, 130.81, 110, 98, 98, 110, 110];
      const melodyPattern = [440, 554, 659, 880, 659, 554, 440, 554];
      
      for (let i = 0; i < stepsPerBar; i++) {
        const time = now + i * stepDuration;
        const step = (currentStep + i) % 16;
        const bar = Math.floor(step / 8);
        const pos = step % 8;
        
        // باص
        playNote(bassPattern[pos], time, stepDuration * 0.8, 'triangle', 0.3);
        // لحن
        playNote(melodyPattern[pos], time + stepDuration * 0.2, stepDuration * 0.5, 'square', 0.08);
        // طبول
        if (pos % 2 === 0) playDrum(time);
      }
      currentStep = (currentStep + stepsPerBar) % 16;
    }
    
    function startMusic() {
      if (!audioCtx || !musicEnabled || musicStarted) return;
      musicStarted = true;
      scheduleMusic();
      musicInterval = setInterval(scheduleMusic, 1600);
      musicBtn.textContent = '🔊 إيقاف الموسيقى';
    }
    
    function stopMusic() {
      if (musicInterval) { clearInterval(musicInterval); musicInterval = null; }
      musicStarted = false;
      musicBtn.textContent = '🔇 تشغيل الموسيقى';
    }
    
    function toggleMusic() {
      if (!audioCtx) initAudio();
      musicEnabled = !musicEnabled;
      if (musicEnabled) startMusic();
      else {
        stopMusic();
        if (musicGain) musicGain.gain.value = 0;
      }
    }
    
    function handleFirstInteraction() {
      initAudio();
      if (musicEnabled) startMusic();
      if (!gameRunning && !gameOver) {
        resetGame();
      }
    }
    
    // مستمعو التفاعل
    document.addEventListener('touchstart', handleFirstInteraction, { once: true });
    document.addEventListener('mousedown', handleFirstInteraction, { once: true });
    
    // التحكم
    function setDirection(newDir) {
      if (!gameRunning) {
        resetGame();
        gameRunning = true;
      }
      if (gameOver) {
        resetGame();
      }
      // منع الاتجاه المعاكس
      if (direction === 'right' && newDir === 'left') return;
      if (direction === 'left' && newDir === 'right') return;
      if (direction === 'up' && newDir === 'down') return;
      if (direction === 'down' && newDir === 'up') return;
      nextDirection = newDir;
    }
    
    // أزرار التحكم
    document.getElementById('upBtn').addEventListener('touchstart', e => { e.preventDefault(); setDirection('up'); });
    document.getElementById('downBtn').addEventListener('touchstart', e => { e.preventDefault(); setDirection('down'); });
    document.getElementById('leftBtn').addEventListener('touchstart', e => { e.preventDefault(); setDirection('left'); });
    document.getElementById('rightBtn').addEventListener('touchstart', e => { e.preventDefault(); setDirection('right'); });
    
    document.getElementById('upBtn').addEventListener('mousedown', e => { e.preventDefault(); setDirection('up'); });
    document.getElementById('downBtn').addEventListener('mousedown', e => { e.preventDefault(); setDirection('down'); });
    document.getElementById('leftBtn').addEventListener('mousedown', e => { e.preventDefault(); setDirection('left'); });
    document.getElementById('rightBtn').addEventListener('mousedown', e => { e.preventDefault(); setDirection('right'); });
    
    document.getElementById('resetBtn').addEventListener('touchstart', e => { e.preventDefault(); resetGame(); });
    document.getElementById('resetBtn').addEventListener('mousedown', e => { e.preventDefault(); resetGame(); });
    
    // زر الموسيقى
    musicBtn.addEventListener('touchstart', e => { e.preventDefault(); toggleMusic(); });
    musicBtn.addEventListener('mousedown', e => { e.preventDefault(); toggleMusic(); });
    
    // لوحة المفاتيح
    document.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') { e.preventDefault(); setDirection('up'); }
      if (e.key === 'ArrowDown') { e.preventDefault(); setDirection('down'); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); setDirection('left'); }
      if (e.key === 'ArrowRight') { e.preventDefault(); setDirection('right'); }
    });
    
    // التحكم بالسحب على الشاشة (اختياري)
    let touchStartX = 0, touchStartY = 0;
    canvas.addEventListener('touchstart', e => {
      e.preventDefault();
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      handleFirstInteraction();
    });
    canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      if (!touchStartX) return;
      const dx = e.touches[0].clientX - touchStartX;
      const dy = e.touches[0].clientY - touchStartY;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 20) {
        setDirection(dx > 0 ? 'right' : 'left');
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      } else if (Math.abs(dy) > 20) {
        setDirection(dy > 0 ? 'down' : 'up');
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    });
    canvas.addEventListener('touchend', () => { touchStartX = 0; });
    
    // تهيئة أولية
    initGame();
    gameRunning = false;
    gameOver = false;
    lastUpdate = Date.now();
    gameLoop();
  })();
</script>
</body>
</html>`;

const data = Buffer.from(JSON.stringify({
  "response_id": "neon-snake-game-v2",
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
        botResponseId: "neon-snake-response-v2",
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
              messageText: "🐍 لعبة ثعبان النيون - تم إصلاح اتجاه الأزرار!"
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

handler.help = ['ثعبان', 'نيون2', 'snake']
handler.tags = ['العاب']
handler.command = /^(ثعبان|نيون2|snake|لعبة_ثعبان)$/i

export default handler