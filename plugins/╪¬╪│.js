import { generateWAMessageFromContent } from '@whiskeysockets/baileys';

const htmlContent = `
<!DOCTYPE html>
<html lang="ar">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>تنس مصغرة</title>
    <style>
        body {
            margin: 0;
            background: #2e7d32;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
            color: white;
            font-family: sans-serif;
            overflow: hidden;
        }
        canvas {
            background: #1b5e20;
            border: 4px solid white;
            border-radius: 8px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.3);
        }
        h1 {
            margin: 0 0 10px 0;
            font-size: 20px;
        }
        .controls {
            margin-top: 10px;
            font-size: 14px;
            color: #a5d6a7;
        }
    </style>
</head>
<body>
    <h1>🏓 تحدي التنس السريع</h1>
    <canvas id="pong" width="300" height="400"></canvas>
    <div class="controls">المس الشاشة للتحكم بالمضرب</div>

    <script>
        const canvas = document.getElementById("pong");
        const ctx = canvas.getContext("2d");

        const ball = { x: 150, y: 200, radius: 8, speed: 4, dx: 4, dy: 4 };
        const user = { x: 120, y: 380, width: 80, height: 10, color: "WHITE", score: 0 };
        const com = { x: 120, y: 10, width: 80, height: 10, color: "WHITE", score: 0 };

        function drawRect(x, y, w, h, color) {
            ctx.fillStyle = color;
            ctx.fillRect(x, y, w, h);
        }

        function drawArc(x, y, r, color) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI*2, false);
            ctx.closePath();
            ctx.fill();
        }

        canvas.addEventListener("touchmove", evt => {
            let rect = canvas.getBoundingClientRect();
            user.x = evt.touches[0].clientX - rect.left - user.width/2;
        });

        function collision(b, p) {
            return b.x + b.radius > p.x && b.x - b.radius < p.x + p.width && b.y + b.radius > p.y && b.y - b.radius < p.y + p.height;
        }

        function resetBall() {
            ball.x = canvas.width/2;
            ball.y = canvas.height/2;
            ball.speed = 4;
            ball.dy = -ball.dy;
        }

        function update() {
            ball.x += ball.dx;
            ball.y += ball.dy;
            com.x += ((ball.x - (com.x + com.width/2))) * 0.1;

            if (ball.x - ball.radius < 0 || ball.x + ball.radius > canvas.width) {
                ball.dx = -ball.dx;
            }
            let player = (ball.y + ball.radius > canvas.height/2) ? user : com;

            if (collision(ball, player)) {
                let collidePoint = (ball.x - (player.x + player.width/2));
                collidePoint = collidePoint / (player.width/2);
                let angleRad = (Math.PI/4) * collidePoint;
                let direction = (ball.y + ball.radius < canvas.height/2) ? 1 : -1;
                ball.dx = ball.speed * Math.sin(angleRad);
                ball.dy = direction * ball.speed * Math.cos(angleRad);
                ball.speed += 0.2;
            }

            if (ball.y - ball.radius < 0) {
                user.score++;
                resetBall();
            } else if (ball.y + ball.radius > canvas.height) {
                com.score++;
                resetBall();
            }
        }

        function render() {
            drawRect(0, 0, canvas.width, canvas.height, "#1b5e20");
            drawRect(user.x, user.y, user.width, user.height, user.color);
            drawRect(com.x, com.y, com.width, com.height, com.color);
            
            ctx.strokeStyle = "rgba(255,255,255,0.3)";
            ctx.beginPath();
            ctx.moveTo(0, canvas.height/2);
            ctx.lineTo(canvas.width, canvas.height/2);
            ctx.stroke();

            drawArc(ball.x, ball.y, ball.radius, "WHITE");
            
            ctx.fillStyle = "WHITE";
            ctx.font = "20px Arial";
            ctx.fillText(com.score, 10, canvas.height/2 - 20);
            ctx.fillText(user.score, 10, canvas.height/2 + 40);
        }

        function game() {
            update();
            render();
        }
        
        setInterval(game, 1000/50);
    </script>
</body>
</html>
`;

const encodedHtml = Buffer.from(htmlContent).toString('base64');
const dataUrl = `data:text/html;base64,${encodedHtml}`;

let handler = async (m, { conn }) => {
    const msgPayload = {
        viewOnceMessage: {
            message: {
                interactiveMessage: {
                    body: { text: "🎾 اضغط على الزر أدناه لبدء لعبة التنس داخل الواتساب." },
                    footer: { text: "🎮 نافذة تجريبية حصرية" },
                    nativeFlowButtons: [{
                        name: "quick_reply",
                        buttonParamsJson: JSON.stringify({ display_text: "بدء اللعب", id: "start_tennis" })
                    }],
                    contextInfo: {
                        externalAdReply: {
                            title: "لعبة التنس المصغرة",
                            body: "تحدي ومرح بدون خروج من التطبيق",
                            sourceUrl: dataUrl,
                            mediaType: 1,
                            renderLargerThumbnail: true,
                            thumbnailUrl: "https://via.placeholder.com/300/2e7d32/ffffff?text=PONG"
                        }
                    }
                }
            }
        }
    };

    try {
        const fullMessage = generateWAMessageFromContent(m.chat, msgPayload, {});
        await conn.relayMessage(m.chat, fullMessage.message, { messageId: fullMessage.key.id });
    } catch (e) {
        console.error("خطأ في تشغيل اللعبة:", e);
        await m.reply("تعذر تحميل اللعبة حالياً.");
    }
};

handler.command = ['تس', 'ts'];
handler.help = ['ts'];

export default handler;