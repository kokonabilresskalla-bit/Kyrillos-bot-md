/* ═══════════════════════════════════════════════════════════
   ♟️ KYRILLOS MD — لعبة الشطرنج (HTML تفاعلية)
   📁 /home/container/plugins/games/chess.js
   ✅ لاعب ضد لاعب | لاعب ضد الذكاء (3 مستويات)
   ═══════════════════════════════════════════════════════════ */

import { Buffer } from 'buffer';

/* ═══════════════════════════════════════════
   🏆 الهوية
   ═══════════════════════════════════════════ */
const BRAND = {
  botName:     'KYRILLOS-MD',
  shortName:   'KYRILLOS-MD',
  developer:   'KYRILLOS-MD',
  channelLink: global.channel || (global.channel || ''),
  emoji:       '🍁'
};

/* ═══════════════════════════════════════════
   ♟️ HTML — الشطرنج
   ═══════════════════════════════════════════ */
const HTML_PAGE = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>♟️ شطرنج KYRILLOS-MD</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-tap-highlight-color: transparent; }
  body {
    background: radial-gradient(circle at top, #1a1a2e 0%, #0f0f1a 100%);
    color: #fff;
    font-family: 'Segoe UI', Tahoma, sans-serif;
    display: flex; flex-direction: column; align-items: center;
    min-height: 100vh; padding: 10px; overflow-x: hidden;
  }

  .game-card {
    width: 100%; max-width: 380px;
    background: linear-gradient(145deg, #1e1e30, #15152a);
    border-radius: 16px; padding: 15px;
    border: 1px solid #3a3a5a;
    box-shadow: 0 8px 30px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.05);
    text-align: center;
  }

  .header h2 {
    font-size: 18px;
    background: linear-gradient(90deg, #ffcc00, #ff6b6b);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    margin-bottom: 6px;
  }
  .header p { font-size: 11px; color: #8a8aa0; margin-bottom: 12px; }

  /* ─── الشاشات ─── */
  .screen { display: none; }
  .screen.active { display: block; }

  /* ─── شاشة البداية ─── */
  .mode-title { font-size: 13px; color: #ffcc00; margin: 10px 0; font-weight: bold; }
  .btn-group { display: flex; flex-direction: column; gap: 8px; }

  .btn {
    background: linear-gradient(135deg, #2a2a45, #1e1e35);
    border: 1px solid #4a4a70; color: #fff;
    padding: 12px; border-radius: 10px;
    font-size: 13px; font-weight: bold; cursor: pointer;
    transition: all 0.2s;
  }
  .btn:active { transform: scale(0.96); background: #3a3a5a; }
  .btn.primary { border-color: #ffcc00; color: #ffcc00; }
  .btn.easy   { border-color: #4ade80; color: #4ade80; }
  .btn.medium { border-color: #fbbf24; color: #fbbf24; }
  .btn.hard   { border-color: #ef4444; color: #ef4444; }
  .btn.back   { font-size: 12px; padding: 8px; margin-top: 8px; }

  /* ─── الرقعة ─── */
  .board-wrap {
    position: relative;
    width: 100%; aspect-ratio: 1;
    border-radius: 8px; overflow: hidden;
    border: 3px solid #3a3a5a;
    margin: 10px 0;
  }
  #board { width: 100%; height: 100%; display: block; }

  /* ─── معلومات ─── */
  .info-bar {
    display: flex; justify-content: space-between; align-items: center;
    font-size: 12px; margin: 8px 0; padding: 8px;
    background: #1a1a2a; border-radius: 8px;
  }
  .turn-indicator { display: flex; align-items: center; gap: 6px; }
  .turn-dot {
    width: 12px; height: 12px; border-radius: 50%;
    box-shadow: 0 0 8px currentColor;
  }
  .turn-dot.white { background: #f5f5f5; color: #f5f5f5; }
  .turn-dot.black { background: #1a1a1a; color: #888; border: 1px solid #555; }

  .status {
    font-size: 12px; color: #ffcc00; min-height: 18px;
    margin: 6px 0; font-weight: bold;
  }

  /* ─── أزرار التحكم ─── */
  .controls { display: flex; gap: 6px; margin-top: 8px; }
  .controls .btn { flex: 1; padding: 8px; font-size: 11px; }

  .footer-info { margin-top: 12px; font-size: 10px; color: #5a5a70; line-height: 1.6; }
  .footer-info a { color: #00ffcc; font-weight: bold; text-decoration: none; }

  /* ─── تأثيرات ─── */
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
  .thinking { animation: pulse 1s infinite; }
</style>
</head>
<body>

<div class="game-card">
  <div class="header">
    <h2>♟️ شطرنج 𝒀𝑼𝑮𝑰</h2>
    <p>لاعب ضد لاعب | لاعب ضد الذكاء</p>
  </div>

  <!-- ═══ شاشة اختيار الوضع ═══ -->
  <div id="menuScreen" class="screen active">
    <div class="mode-title">🎮 اختر وضع اللعب</div>
    <div class="btn-group">
      <button class="btn primary" onclick="startMode('pvp')">👥 لاعب ضد لاعب</button>
      <button class="btn primary" onclick="showAILevels()">🤖 لاعب ضد الذكاء</button>
    </div>
  </div>

  <!-- ═══ شاشة اختيار المستوى ═══ -->
  <div id="levelScreen" class="screen">
    <div class="mode-title">🧠 اختر مستوى الذكاء</div>
    <div class="btn-group">
      <button class="btn easy"   onclick="startMode('ai_easy')">🟢 عادي</button>
      <button class="btn medium" onclick="startMode('ai_medium')">🟡 متوسط</button>
      <button class="btn hard"   onclick="startMode('ai_hard')">🔴 محترف</button>
      <button class="btn back"   onclick="showScreen('menuScreen')">◀ رجوع</button>
    </div>
  </div>

  <!-- ═══ شاشة اللعب ═══ -->
  <div id="gameScreen" class="screen">
    <div class="info-bar">
      <div class="turn-indicator">
        <div id="turnDot" class="turn-dot white"></div>
        <span id="turnText">دور الأبيض</span>
      </div>
      <div id="modeLabel">👥 PvP</div>
    </div>

    <div class="board-wrap">
      <canvas id="board" width="400" height="400"></canvas>
    </div>

    <div id="status" class="status"></div>

    <div class="controls">
      <button class="btn back" onclick="resetGame()">🔄 إعادة</button>
      <button class="btn back" onclick="showScreen('menuScreen')">🏠 القائمة</button>
    </div>
  </div>

  <div class="footer-info">
    👑 ${BRAND.botName}<br>
    قناتي الرسمية: <a href="${BRAND.channelLink}" target="_blank">انضم الآن</a>
  </div>
</div>

<script>
/* ═══════════════════════════════════════════════════════════
   🧠 منطق الشطرنج
   ═══════════════════════════════════════════════════════════ */

const PIECES = {
  'K':'♔','Q':'♕','R':'♖','B':'♗','N':'♘','P':'♙',   // أبيض
  'k':'♚','q':'♛','r':'♜','b':'♝','n':'♞','p':'♟'    // أسود
};

const initialBoard = () => [
  ['r','n','b','q','k','b','n','r'],
  ['p','p','p','p','p','p','p','p'],
  [null,null,null,null,null,null,null,null],
  [null,null,null,null,null,null,null,null],
  [null,null,null,null,null,null,null,null],
  [null,null,null,null,null,null,null,null],
  ['P','P','P','P','P','P','P','P'],
  ['R','N','B','Q','K','B','N','R']
];

let state = {
  board: initialBoard(),
  turn: 'w',
  selected: null,
  mode: 'pvp',
  aiLevel: 'easy',
  gameOver: false,
  lastMove: null
};

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const SIZE = canvas.width / 8;

/* ─── رسم الرقعة ─── */
function drawBoard() {
  // خلفية الرقعة
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f0d9b5' : '#b58863';
      ctx.fillRect(c * SIZE, r * SIZE, SIZE, SIZE);
    }
  }

  // تمييز آخر حركة
  if (state.lastMove) {
    ctx.fillStyle = 'rgba(255, 235, 59, 0.35)';
    ctx.fillRect(state.lastMove.from.c * SIZE, state.lastMove.from.r * SIZE, SIZE, SIZE);
    ctx.fillRect(state.lastMove.to.c * SIZE, state.lastMove.to.r * SIZE, SIZE, SIZE);
  }

  // تمييز المربع المحدد
  if (state.selected) {
    ctx.fillStyle = 'rgba(76, 175, 80, 0.55)';
    ctx.fillRect(state.selected.c * SIZE, state.selected.r * SIZE, SIZE, SIZE);
    // الحركات المتاحة
    const moves = getLegalMoves(state.selected.r, state.selected.c);
    ctx.fillStyle = 'rgba(76, 175, 80, 0.35)';
    for (const m of moves) {
      ctx.beginPath();
      ctx.arc(m.c * SIZE + SIZE / 2, m.r * SIZE + SIZE / 2, SIZE / 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // رسم القطع
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      const isWhite = p === p.toUpperCase();
      const x = c * SIZE + SIZE / 2;
      const y = r * SIZE + SIZE / 2;

      // ظل
      ctx.font = 'bold ' + (SIZE * 0.85) + 'px "Segoe UI Symbol", Arial';
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillText(PIECES[p], x + 2, y + 2);

      // القطعة
      ctx.fillStyle = isWhite ? '#ffffff' : '#1a1a1a';
      ctx.strokeStyle = isWhite ? '#333' : '#666';
      ctx.lineWidth = 1.5;
      ctx.fillText(PIECES[p], x, y);
      ctx.strokeText(PIECES[p], x, y);
    }
  }
}

/* ─── حركة القطع ─── */
function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
function isWhite(p) { return p && p === p.toUpperCase(); }
function isBlack(p) { return p && p === p.toLowerCase(); }
function ownPiece(p, color) { return color === 'w' ? isWhite(p) : isBlack(p); }
function enemyPiece(p, color) { return color === 'w' ? isBlack(p) : isWhite(p); }

function getLegalMoves(r, c) {
  const p = state.board[r][c];
  if (!p) return [];
  const moves = [];
  const color = isWhite(p) ? 'w' : 'b';
  const add = (rr, cc) => {
    if (!inBounds(rr, cc)) return false;
    const target = state.board[rr][cc];
    if (ownPiece(target, color)) return false;
    moves.push({ r: rr, c: cc });
    return !target; // continue if empty
  };

  const type = p.toLowerCase();

  if (type === 'p') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    // حركة للأمام
    if (inBounds(r + dir, c) && !state.board[r + dir][c]) {
      moves.push({ r: r + dir, c });
      if (r === startRow && !state.board[r + 2 * dir][c]) {
        moves.push({ r: r + 2 * dir, c });
      }
    }
    // الأكل القطري
    for (const dc of [-1, 1]) {
      if (inBounds(r + dir, c + dc) && enemyPiece(state.board[r + dir][c + dc], color)) {
        moves.push({ r: r + dir, c: c + dc });
      }
    }
  }

  if (type === 'n') {
    for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
      add(r + dr, c + dc);
    }
  }

  if (type === 'b' || type === 'q') {
    for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
      let rr = r + dr, cc = c + dc;
      while (inBounds(rr, cc)) {
        const t = state.board[rr][cc];
        if (ownPiece(t, color)) break;
        moves.push({ r: rr, c: cc });
        if (t) break;
        rr += dr; cc += dc;
      }
    }
  }

  if (type === 'r' || type === 'q') {
    for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      let rr = r + dr, cc = c + dc;
      while (inBounds(rr, cc)) {
        const t = state.board[rr][cc];
        if (ownPiece(t, color)) break;
        moves.push({ r: rr, c: cc });
        if (t) break;
        rr += dr; cc += dc;
      }
    }
  }

  if (type === 'k') {
    for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
      add(r + dr, c + dc);
    }
  }

  return moves;
}

/* ─── تنفيذ حركة ─── */
function makeMove(from, to) {
  const piece = state.board[from.r][from.c];
  state.board[to.r][to.c] = piece;
  state.board[from.r][from.c] = null;
  state.lastMove = { from, to };
  state.turn = state.turn === 'w' ? 'b' : 'w';
  state.selected = null;

  // ترقية البيدق
  if (piece === 'P' && to.r === 0) state.board[to.r][to.c] = 'Q';
  if (piece === 'p' && to.r === 7) state.board[to.r][to.c] = 'q';
}

/* ─── كشف الملك ─── */
function findKing(color) {
  const target = color === 'w' ? 'K' : 'k';
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if (state.board[r][c] === target) return { r, c };
  return null;
}

/* ─── توليد كل الحركات الممكنة للون ─── */
function allMoves(color) {
  const list = [];
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      if (color === 'w' && !isWhite(p)) continue;
      if (color === 'b' && !isBlack(p)) continue;
      for (const m of getLegalMoves(r, c)) list.push({ from: { r, c }, to: m });
    }
  return list;
}

/* ─── تطبيق حركة على نسخة ─── */
function applyMove(board, from, to) {
  const nb = board.map(row => [...row]);
  nb[to.r][to.c] = nb[from.r][from.c];
  nb[from.r][from.c] = null;
  return nb;
}

/* ═══════════════════════════════════════════════════════════
   🤖 الذكاء الاصطناعي
   ═══════════════════════════════════════════════════════════ */

const VALUES = { p: 10, n: 30, b: 30, r: 50, q: 90, k: 900 };

function evaluate(board, color) {
  let score = 0;
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const v = VALUES[p.toLowerCase()] || 0;
      score += isWhite(p) ? v : -v;
    }
  return color === 'w' ? score : -score;
}

/* ─── Minimax مع Alpha-Beta ─── */
function minimax(board, depth, alpha, beta, maximizing, color) {
  if (depth === 0) return evaluate(board, color);

  const moves = generateMoves(board, maximizing ? 'w' : 'b');
  if (moves.length === 0) return evaluate(board, color);

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const nb = applyMove(board, m.from, m.to);
      const val = minimax(nb, depth - 1, alpha, beta, false, color);
      best = Math.max(best, val);
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const nb = applyMove(board, m.from, m.to);
      const val = minimax(nb, depth - 1, alpha, beta, true, color);
      best = Math.min(best, val);
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

/* ─── توليد حركات للوح معين ─── */
function generateMoves(board, color) {
  const oldBoard = state.board;
  state.board = board;
  const moves = allMoves(color);
  state.board = oldBoard;
  return moves;
}

/* ─── اختيار حركة الذكاء ─── */
function aiMove() {
  const moves = allMoves('b');
  if (moves.length === 0) return null;

  // 🟢 عادي — حركة عشوائية
  if (state.aiLevel === 'easy') {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  // 🟡 متوسط — Minimax depth 2
  if (state.aiLevel === 'medium') {
    let best = null, bestVal = Infinity;
    for (const m of moves) {
      const nb = applyMove(state.board, m.from, m.to);
      const val = minimax(nb, 2, -Infinity, Infinity, true, 'b');
      if (val < bestVal) { bestVal = val; best = m; }
    }
    return best;
  }

  // 🔴 محترف — Minimax depth 3 + Alpha-Beta
  if (state.aiLevel === 'hard') {
    let best = null, bestVal = Infinity;
    // ترتيب الحركات حسب قيمة الأكل
    moves.sort((a, b) => {
      const va = VALUES[(state.board[a.to.r][a.to.c] || ' ').toLowerCase()] || 0;
      const vb = VALUES[(state.board[b.to.r][b.to.c] || ' ').toLowerCase()] || 0;
      return vb - va;
    });
    for (const m of moves) {
      const nb = applyMove(state.board, m.from, m.to);
      const val = minimax(nb, 3, -Infinity, Infinity, true, 'b');
      if (val < bestVal) { bestVal = val; best = m; }
    }
    return best;
  }
}

/* ═══════════════════════════════════════════════════════════
   🎮 التحكم في الواجهة
   ═══════════════════════════════════════════════════════════ */

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function showAILevels() { showScreen('levelScreen'); }

function startMode(mode) {
  state = {
    board: initialBoard(),
    turn: 'w',
    selected: null,
    mode,
    aiLevel: mode === 'ai_easy' ? 'easy' : mode === 'ai_medium' ? 'medium' : 'hard',
    gameOver: false,
    lastMove: null
  };
  document.getElementById('modeLabel').textContent =
    mode === 'pvp' ? '👥 لاعب ضد لاعب' :
    mode === 'ai_easy' ? '🟢 ضد الذكاء (عادي)' :
    mode === 'ai_medium' ? '🟡 ضد الذكاء (متوسط)' :
    '🔴 ضد الذكاء (محترف)';
  document.getElementById('status').textContent = '';
  showScreen('gameScreen');
  updateTurnUI();
  drawBoard();
}

function resetGame() {
  if (state.mode) startMode(state.mode);
}

function updateTurnUI() {
  const dot = document.getElementById('turnDot');
  const txt = document.getElementById('turnText');
  dot.className = 'turn-dot ' + (state.turn === 'w' ? 'white' : 'black');
  txt.textContent = state.turn === 'w' ? 'دور الأبيض' : 'دور الأسود';
}

/* ─── أحداث اللمس ─── */
canvas.addEventListener('click', handleClick);
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const t = e.touches[0];
  const rect = canvas.getBoundingClientRect();
  const x = (t.clientX - rect.left) * (canvas.width / rect.width);
  const y = (t.clientY - rect.top) * (canvas.height / rect.height);
  processClick(x, y);
}, { passive: false });

function handleClick(e) {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  processClick(x, y);
}

function processClick(x, y) {
  if (state.gameOver) return;
  const c = Math.floor(x / SIZE);
  const r = Math.floor(y / SIZE);
  if (!inBounds(r, c)) return;

  // لو الذكاء بيلعب — اقفل اللمس
  if (state.mode !== 'pvp' && state.turn === 'b') return;

  const p = state.board[r][c];
  const myColor = state.turn === 'w' ? 'w' : 'b';

  // لو فيه قطعة محددة → حاول تتحرك
  if (state.selected) {
    const moves = getLegalMoves(state.selected.r, state.selected.c);
    const target = moves.find(m => m.r === r && m.c === c);
    if (target) {
      makeMove(state.selected, { r, c });
      updateTurnUI();
      drawBoard();
      checkGameEnd();
      return;
    }
  }

  // اختيار قطعة
  if (p && ownPiece(p, myColor)) {
    state.selected = { r, c };
    drawBoard();
  } else {
    state.selected = null;
    drawBoard();
  }
}

/* ─── فحص نهاية اللعبة ─── */
function checkGameEnd() {
  const moves = allMoves(state.turn);
  if (moves.length === 0) {
    state.gameOver = true;
    const winner = state.turn === 'w' ? 'الأسود ♟' : 'الأبيض ♙';
    document.getElementById('status').textContent = '🏆 كش مات! الفائز: ' + winner;
    return;
  }

  // لو الذكاء عليه الدور
  if (state.mode !== 'pvp' && state.turn === 'b') {
    const status = document.getElementById('status');
    status.textContent = '🤖 الذكاء بيفكر...';
    status.classList.add('thinking');

    setTimeout(() => {
      const m = aiMove();
      if (m) {
        makeMove(m.from, m.to);
        updateTurnUI();
        drawBoard();
        status.classList.remove('thinking');
        status.textContent = '';
        checkGameEnd();
      } else {
        status.textContent = '🏆 كش مات! فزت!';
        state.gameOver = true;
      }
    }, 400);
  }
}

/* ─── بدء ─── */
drawBoard();
</script>
</body>
</html>`;

/* ═══════════════════════════════════════════
   🎯 المعالج الرئيسي
   ═══════════════════════════════════════════ */
const handler = async (m, { conn }) => {
  const data = Buffer.from(JSON.stringify({
    response_id: 'chess-bot-v1',
    sections: [
      {
        view_model: {
          primitive: {
            __typename: 'GenAIaeacdsnwHtmlPrimitive',
            payload: HTML_PAGE,
            trusted_sources: ['nixel.dev']
          },
          __typename: 'GenAISingleLayoutViewModel'
        }
      }
    ]
  })).toString('base64');

  await conn.relayMessage(
    m.chat,
    {
      messageContextInfo: {
        deviceListMetadata: {},
        deviceListMetadataVersion: 2,
        botMetadata: {
          messageDisclaimerText: '',
          botResponseId: 'chess-v1-response',
          verificationMetadata: {
            proofs: [
              {
                version: 1,
                useCase: 1,
                signature: 'TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LVZlcmlmaWNhdGlvblNpZ25hdHVyZS5NZXRhZGF0YeN55YRyad2+ZA==',
                certificateChain: [
                  'TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LUNlcnRpZmljYXRlQ2hhaW4uTWV0YWRhdGEOvtJr968bbpKdZreOTwkk9aPN++XPE60RfuzNLkXXc7LE8BOkJOWRpo2oNXaRJ3uCNJ43HY3A+oetnvHSfcxWqmvvTSrBOI5V1NOD6RMsZ/st1XVPUx83AGps1l5jYBOYzqMNy6un2tToJ2Bt9bXRo29tWLZTu8m7TNY/hISwVpVc5tjSet5U7btPN+dMIx2UvykB1jcbWGsdklheeuz8RXSStNXzeaGvsf1lpZ/ugLE4b2BdmlRNKrY6zLE4qFtRYQoS7axOyQX+4QUyN2m9bfm7urQmn+QRSXJwMO7X5kAJJLbkVGJFt9Pm9VXPwQVrK2aaqiXlpusj+7DfDw00OULmYMmZDTqXM0nUVLxj13z0LhMQoQhhNG8utdUn4uKOFceliTZ/xiP+A54GnX9620641bqw3ctfh9NNXPsTEK8hAUD7FDqUhVntHmoEYYEHq8X1tHHZYP49/f2iezTiE8AUaoZo42/jIWQIKohOGNUib2hEqMkW8NsR8vPihvNuqPc0zKZcl6359YFQdjiiW8kCRD/rsDOr9v1eYLFZKYloFyzFqEgj+jcG/V47elOjShJ5CCPwatXwP6HIloVwtgygFsnOFmCg6Ojoivfoz8Nw1qxFwg5OU2cq/1WbWNELKnaFg4eUWCAIJ/3ZIJsEPkgemZxGhE+hdiNn9dkQYBJs1kx2BxdIkJmQ9vJSKkrMz6lTxZM3IJ9mhmKS6zYdU1ppeAao0/ayte997DQParb/AHLN79g0iW1ad0z8ir5jAl0q3a+UZPTSa4YiSqC2PZ/gfxG5wvL2mKmeKowG0RXjmEp5iNxrni+T/HRLZOoH7y0DQ24nMCPg',
                  'TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LUNlcnRpZmljYXRlQ2hhaW4uTWV0YWRhdGHsL0Ccm0ELINFZ2IaBhKaeWnVuh0o6nZLCioCn9xpSADzwIS5VCWO+1eVXT2atJOyf7FYlpB0/JA3Us+aQtekuIkHu/zBXijORZ4ClF4+sF3cSTNg6gY/+6iwLK/zs3bMg+GeJrcI65vXfs95Shxlb2Rd5GRT2/2yBmR6Zkf5QwMJuptUHWtM26WY7/xlkEKGFYDZVqOSylusiOzSALa815zC6dCiHoJNLBEKMlaZZQOk57/+OYoU5zzTaEgLhyvNFHSyAlyLQ3SGFtVHAaJZHSmmSPyJowCOB+92Gkk6SWVMsk6FbU8QJWFtlhzV/W/gZ7WzUlS/AKgN0th9/cq20ToFkW7X9c+rtYavufmuieqFhXgaMD8AGsoN9QC/HzNC9D1nydPfFYEUr9BHVy2nF5gM58Y59r2rT8p5LPARIkUp8g+5DLhyW0tdZFZ1305o4AHCayZnp5rjcU2Xi/c1Qf/djBGakmijlMs4aMzKJYD0c4Q8jdI7sNyd876K2wRD+L6KeD2QB3PtCS4P7BWAl5gh5CJ6ZBrwcaKXZqcSjEwm52MqVCgYZdapAaNYUy/QndttjLOG0wxxwuX1hIhMjPnIKZR1kwnqD5EqlHpilrnojRZvjVGN4zEKmilS8rNstt4HHs/D849W+Q6LRVWiWMs0cT2IugrX+Skxd8En7Gq52UEmuVBrSTpN+UpIu20NsVb9lsvuYh3XO441606tOEY2eKcZJdTtqrOTNqbbTk0zVn1yhbOCvmfctBNDhTwaC5QMi0P9wjU5XI9SBtkdQLizc5oqpoiHeqgb8+aJHVLcbgIJ/KLZKtRWFDfzRNM02Csx4etUUapVd2NA/L0oMs/O5T9sVj9FBJ7q99GWr3PVmxJb36mHZLXC4k1gGN9swE0LtzYsUdT5tUo9ri/hS3W/SM+F1p4Kh4QIgRcG3ciIHGN44bnDh3HDCz0fDnzKYw0bclMxZPctEyJ5gEOPF6OAkjD9dEaRGq/tEPf1k9Aub+v2dEjnfrYWAm4E5Zfhs2Xh0CT0k+SzhgKd0K/46ChJ20G5+blwpIvahvTVS68+aVIX6CwXs4tcVx6FnmVsMOOkIasfaqQLZYbNBkuLoZnQAq4j8yRekrQ=='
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
                messageText: '♟️ لعبة الشطرنج'
              }
            ],
            unifiedResponse: { data },
            contextInfo: {
              isForwarded: true,
              forwardedAiBotMessageInfo: {
                botJid: '867051314767696@bot'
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

/* ═══════════════════════════════════════════
   🎯 الإعدادات
   ═══════════════════════════════════════════ */
handler.command = ['شطرنج', 'chess', 'لعبة_شطرنج'];
handler.category = 'games';
handler.help = ['شطرنج', 'chess'];
handler.tags = ['العاب'];
handler.usePrefix = true;

export default handler;