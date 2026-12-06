import { Buffer } from 'buffer'

let handler = async (m, { conn }) => {

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>🎮 إكس أو - ضد الذكاء</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-tap-highlight-color: transparent; }
  body { 
    background: linear-gradient(135deg, #0f2027 0%, #203a43 25%, #2c5364 50%, #1a5a9a 75%, #0d47a1 100%);
    color: #fff; 
    font-family: 'Segoe UI', Tahoma, sans-serif; 
    display: flex; 
    flex-direction: column; 
    align-items: center; 
    min-height: 100vh; 
    padding: 20px;
    position: relative;
    overflow: hidden;
  }
  
  body::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: radial-gradient(circle at 20% 20%, rgba(41,121,255,0.3) 0%, transparent 50%),
                radial-gradient(circle at 80% 80%, rgba(13,71,161,0.3) 0%, transparent 50%);
    pointer-events: none;
  }
  
  .game-card { 
    width: 100%; 
    max-width: 400px; 
    background: rgba(13, 71, 161, 0.3);
    backdrop-filter: blur(20px);
    border-radius: 20px; 
    padding: 20px; 
    border: 2px solid rgba(41, 121, 255, 0.5); 
    box-shadow: 0 8px 32px rgba(0,0,0,0.5); 
    text-align: center; 
    position: relative;
    z-index: 1;
  }
  
  .header {
    background: linear-gradient(145deg, #0d47a1, #1565c0);
    border-radius: 15px;
    padding: 15px;
    margin-bottom: 15px;
    border: 1px solid rgba(255, 255, 255, 0.2);
  }
  
  .header h2 { 
    font-size: 28px; 
    color: #ffd700; 
    margin-bottom: 10px;
    text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
  }
  
  .header p { 
    font-size: 14px; 
    color: #e3f2fd; 
    margin-bottom: 5px; 
  }

  .brand {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 15px;
    margin-top: 10px;
    font-size: 11px;
    color: #90caf9;
  }

  .brand span {
    background: rgba(255,255,255,0.1);
    padding: 4px 10px;
    border-radius: 20px;
    border: 1px solid rgba(255,255,255,0.2);
  }

  .status-display {
    background: linear-gradient(145deg, rgba(13,71,161,0.5), rgba(21,101,192,0.5));
    padding: 12px;
    border-radius: 15px;
    margin-bottom: 15px;
    font-size: 18px;
    font-weight: bold;
    transition: all 0.3s ease;
    border: 1px solid rgba(255, 255, 255, 0.2);
  }

  .status-display.winner {
    background: linear-gradient(145deg, rgba(255, 215, 0, 0.3), rgba(255, 152, 0, 0.3));
    animation: pulse 1s infinite;
    border-color: #ffd700;
  }

  @keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.05); }
  }

  .board {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin: 20px 0;
    aspect-ratio: 1;
  }
  
  .cell {
    background: linear-gradient(145deg, rgba(21,101,192,0.4), rgba(13,71,161,0.4));
    border: 2px solid rgba(41, 121, 255, 0.4);
    border-radius: 15px;
    cursor: pointer;
    font-size: 40px;
    font-weight: bold;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.3s ease;
    aspect-ratio: 1;
    color: #fff;
    text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
    touch-action: manipulation;
  }
  
  .cell:hover {
    background: rgba(41, 121, 255, 0.4);
    transform: scale(1.05);
    border-color: #ffd700;
  }
  
  .cell:active {
    transform: scale(0.95);
  }
  
  .cell.x {
    color: #ff6b6b;
    border-color: #ff6b6b;
    background: rgba(255, 107, 107, 0.2);
  }
  
  .cell.o {
    color: #ffd700;
    border-color: #ffd700;
    background: rgba(255, 215, 0, 0.2);
  }
  
  .cell.winning {
    animation: winAnimation 0.5s ease infinite;
    background: rgba(255, 215, 0, 0.4);
  }

  @keyframes winAnimation {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.1); }
  }

  .score-board {
    display: flex;
    justify-content: space-around;
    margin: 15px 0;
    gap: 10px;
  }

  .score-item {
    background: linear-gradient(145deg, rgba(13,71,161,0.5), rgba(21,101,192,0.5));
    padding: 10px;
    border-radius: 12px;
    flex: 1;
    border: 1px solid rgba(255, 255, 255, 0.2);
  }

  .score-label {
    font-size: 12px;
    opacity: 0.8;
    margin-bottom: 5px;
  }

  .score-value {
    font-size: 24px;
    font-weight: bold;
  }

  .score-you { color: #ff6b6b; }
  .score-ai { color: #ffd700; }
  .score-draw { color: #4ecdc4; }

  .controls {
    display: flex;
    gap: 10px;
    margin-top: 15px;
  }
  
  .btn {
    flex: 1;
    background: linear-gradient(145deg, #1565c0, #0d47a1);
    border: none;
    border-radius: 25px;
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
  
  .btn-reset {
    background: linear-gradient(145deg, #1976d2, #1565c0);
  }

  .btn-new-game {
    background: linear-gradient(145deg, #42a5f5, #1e88e5);
  }

  .turn-indicator {
    display: inline-block;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    margin: 0 5px;
    vertical-align: middle;
    animation: bounce 1s infinite;
  }

  .turn-you {
    background: #ff6b6b;
  }

  .turn-ai {
    background: #ffd700;
  }

  @keyframes bounce {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-5px); }
  }
  
  .footer-info { 
    margin-top: 20px; 
    font-size: 11px; 
    color: #90caf9; 
    line-height: 1.6; 
  }
  
  .footer-info a { 
    color: #ffd700; 
    font-weight: bold; 
    text-decoration: none; 
  }

  .thinking {
    animation: thinking 1s infinite;
  }

  @keyframes thinking {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }
</style>
</head>
<body>

<div class="game-card">
  <div class="header">
    <h2>🎮 إكس أو</h2>
    <p>العب ضد الذكاء الاصطناعي!</p>
    <div class="brand">
      <span>👑 كوكو</span>
      <span>⭐ زكرياء</span>
    </div>
  </div>

  <div class="status-display" id="statusDisplay">
    <span>دورك! </span>
    <span class="turn-indicator turn-you" id="turnIndicator"></span>
    <span id="turnText">X</span>
  </div>

  <div class="score-board">
    <div class="score-item">
      <div class="score-label">أنت (X)</div>
      <div class="score-value score-you" id="scoreYou">0</div>
    </div>
    <div class="score-item">
      <div class="score-label">تعادل</div>
      <div class="score-value score-draw" id="scoreDraw">0</div>
    </div>
    <div class="score-item">
      <div class="score-label">الذكاء (O)</div>
      <div class="score-value score-ai" id="scoreAI">0</div>
    </div>
  </div>

  <div class="board" id="board">
    <div class="cell" data-index="0"></div>
    <div class="cell" data-index="1"></div>
    <div class="cell" data-index="2"></div>
    <div class="cell" data-index="3"></div>
    <div class="cell" data-index="4"></div>
    <div class="cell" data-index="5"></div>
    <div class="cell" data-index="6"></div>
    <div class="cell" data-index="7"></div>
    <div class="cell" data-index="8"></div>
  </div>

  <div class="controls">
    <button class="btn btn-reset" id="resetBtn">🔄 إعادة الجولة</button>
    <button class="btn btn-new-game" id="newGameBtn">✨ لعبة جديدة</button>
  </div>

  <div class="footer-info">
    👑 ملك المهرجانات - كوكو<br>
    ⭐ بالتعاون مع زكرياء<br>
    قناتي: <a href=(global.channel || '') target="_blank">انضم الآن</a>
  </div>
</div>

<script>
  (function() {
    const board = document.getElementById('board');
    const cells = document.querySelectorAll('.cell');
    const statusDisplay = document.getElementById('statusDisplay');
    const turnIndicator = document.getElementById('turnIndicator');
    const turnText = document.getElementById('turnText');
    const scoreYouElement = document.getElementById('scoreYou');
    const scoreAIElement = document.getElementById('scoreAI');
    const scoreDrawElement = document.getElementById('scoreDraw');
    
    let currentPlayer = 'X'; // X = اللاعب، O = الذكاء
    let gameBoard = ['', '', '', '', '', '', '', '', ''];
    let gameActive = true;
    let isAIThinking = false;
    let scores = {
      X: 0,
      O: 0,
      draw: 0
    };
    
    const winningCombinations = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // صفوف
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // أعمدة
      [0, 4, 8], [2, 4, 6] // أقطار
    ];
    
    function updateStatus(message) {
      if (!gameActive) return;
      
      if (message) {
        statusDisplay.innerHTML = message;
      } else {
        turnIndicator.className = 'turn-indicator ' + (currentPlayer === 'X' ? 'turn-you' : 'turn-ai');
        turnText.textContent = currentPlayer;
        const playerName = currentPlayer === 'X' ? 'دورك! ' : 'الذكاء يفكر...';
        statusDisplay.innerHTML = \`<span>\${playerName}</span><span class="turn-indicator \${currentPlayer === 'X' ? 'turn-you' : 'turn-ai'}"></span><span>\${currentPlayer}</span>\`;
        
        if (currentPlayer === 'O') {
          statusDisplay.classList.add('thinking');
        } else {
          statusDisplay.classList.remove('thinking');
        }
      }
    }
    
    function handleCellClick(index) {
      if (!gameActive || gameBoard[index] !== '' || currentPlayer !== 'X' || isAIThinking) return;
      
      gameBoard[index] = currentPlayer;
      cells[index].textContent = currentPlayer;
      cells[index].classList.add(currentPlayer.toLowerCase());
      
      // تأثير بصري
      cells[index].style.transform = 'scale(0.8)';
      setTimeout(() => {
        cells[index].style.transform = 'scale(1)';
      }, 100);
      
      if (checkWinner()) {
        gameActive = false;
        scores.X++;
        updateScores();
        highlightWinningCells();
        statusDisplay.innerHTML = '<span>🎉 فزت! أنت رائع!</span>';
        statusDisplay.classList.add('winner');
        setTimeout(() => statusDisplay.classList.remove('winner'), 3000);
      } else if (gameBoard.every(cell => cell !== '')) {
        gameActive = false;
        scores.draw++;
        updateScores();
        statusDisplay.innerHTML = '<span>🤝 تعادل!</span>';
      } else {
        currentPlayer = 'O';
        updateStatus();
        setTimeout(() => aiMove(), 800);
      }
    }
    
    function aiMove() {
      if (!gameActive || currentPlayer !== 'O') return;
      
      isAIThinking = true;
      
      // الذكاء الاصطناعي: يبحث عن أفضل حركة
      const bestMove = getBestAIMove();
      
      if (bestMove !== -1) {
        gameBoard[bestMove] = 'O';
        cells[bestMove].textContent = 'O';
        cells[bestMove].classList.add('o');
        
        // تأثير بصري
        cells[bestMove].style.transform = 'scale(0.8)';
        setTimeout(() => {
          cells[bestMove].style.transform = 'scale(1)';
        }, 100);
        
        if (checkWinner()) {
          gameActive = false;
          scores.O++;
          updateScores();
          highlightWinningCells();
          statusDisplay.innerHTML = '<span>😅 فاز الذكاء! حاول مرة أخرى!</span>';
          statusDisplay.classList.add('winner');
          setTimeout(() => statusDisplay.classList.remove('winner'), 3000);
        } else if (gameBoard.every(cell => cell !== '')) {
          gameActive = false;
          scores.draw++;
          updateScores();
          statusDisplay.innerHTML = '<span>🤝 تعادل!</span>';
        } else {
          currentPlayer = 'X';
          updateStatus();
        }
      }
      
      isAIThinking = false;
    }
    
    function getBestAIMove() {
      // 1. تحقق من وجود فوز للذكاء
      for (let i = 0; i < 9; i++) {
        if (gameBoard[i] === '') {
          gameBoard[i] = 'O';
          if (checkWinner()) {
            gameBoard[i] = '';
            return i;
          }
          gameBoard[i] = '';
        }
      }
      
      // 2. منع فوز اللاعب
      for (let i = 0; i < 9; i++) {
        if (gameBoard[i] === '') {
          gameBoard[i] = 'X';
          if (checkWinner()) {
            gameBoard[i] = '';
            return i;
          }
          gameBoard[i] = '';
        }
      }
      
      // 3. اختر المركز إذا كان متاحاً
      if (gameBoard[4] === '') return 4;
      
      // 4. اختر الزوايا
      const corners = [0, 2, 6, 8];
      const availableCorners = corners.filter(i => gameBoard[i] === '');
      if (availableCorners.length > 0) {
        return availableCorners[Math.floor(Math.random() * availableCorners.length)];
      }
      
      // 5. اختر الأطراف
      const edges = [1, 3, 5, 7];
      const availableEdges = edges.filter(i => gameBoard[i] === '');
      if (availableEdges.length > 0) {
        return availableEdges[Math.floor(Math.random() * availableEdges.length)];
      }
      
      return -1;
    }
    
    function checkWinner() {
      for (let combo of winningCombinations) {
        const [a, b, c] = combo;
        if (gameBoard[a] && gameBoard[a] === gameBoard[b] && gameBoard[a] === gameBoard[c]) {
          return combo;
        }
      }
      return null;
    }
    
    function highlightWinningCells() {
      const winningCombo = checkWinner();
      if (winningCombo) {
        winningCombo.forEach(index => {
          cells[index].classList.add('winning');
        });
      }
    }
    
    function updateScores() {
      scoreYouElement.textContent = scores.X;
      scoreAIElement.textContent = scores.O;
      scoreDrawElement.textContent = scores.draw;
    }
    
    function resetRound() {
      gameBoard = ['', '', '', '', '', '', '', '', ''];
      gameActive = true;
      currentPlayer = 'X';
      isAIThinking = false;
      cells.forEach(cell => {
        cell.textContent = '';
        cell.classList.remove('x', 'o', 'winning');
      });
      updateStatus();
    }
    
    function newGame() {
      scores = { X: 0, O: 0, draw: 0 };
      updateScores();
      resetRound();
    }
    
    // إضافة مستمعي الأحداث
    cells.forEach(cell => {
      cell.addEventListener('click', () => {
        const index = parseInt(cell.dataset.index);
        handleCellClick(index);
      });
      
      cell.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const index = parseInt(cell.dataset.index);
        handleCellClick(index);
      });
    });
    
    document.getElementById('resetBtn').addEventListener('click', resetRound);
    document.getElementById('resetBtn').addEventListener('touchstart', (e) => {
      e.preventDefault();
      resetRound();
    });
    
    document.getElementById('newGameBtn').addEventListener('click', newGame);
    document.getElementById('newGameBtn').addEventListener('touchstart', (e) => {
      e.preventDefault();
      newGame();
    });
    
    // بدء اللعبة
    updateStatus();
  })();
</script>
</body>
</html>`;

const data = Buffer.from(JSON.stringify({
  "response_id": "tic-tac-toe-ai-game",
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
        botResponseId: "tic-tac-toe-ai-response",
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
              messageText: "🎮 لعبة إكس أو - العب ضد الذكاء الاصطناعي!"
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

handler.help = ['اكس_او', 'xo', 'tictactoe']
handler.tags = ['العاب']
handler.command = /^(اكسو2|اكاو|كوكو|لعبة_اكس_او2)$/i

export default handler