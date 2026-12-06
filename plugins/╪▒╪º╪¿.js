import { Buffer } from 'buffer'

let handler = async (m, { conn }) => {

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>🎵 مشغل الراب المغربي</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-tap-highlight-color: transparent; }
  body { 
    background: linear-gradient(135deg, #1a1a2e, #16213e); 
    color: #fff; 
    font-family: 'Segoe UI', Tahoma, sans-serif; 
    display: flex; 
    flex-direction: column; 
    align-items: center; 
    min-height: 100vh; 
    overflow: hidden;
  }
  .player-card {
    width: 100%;
    max-width: 350px;
    background: rgba(0,0,0,0.4);
    border-radius: 20px;
    padding: 20px;
    border: 1px solid #ff00ff;
    box-shadow: 0 0 30px rgba(255,0,255,0.2);
    margin-top: 20px;
    text-align: center;
  }
  .header h2 {
    font-size: 20px;
    color: #ff00ff;
    text-shadow: 0 0 10px #ff00ff;
    margin-bottom: 5px;
  }
  .header p {
    font-size: 12px;
    color: #aaa;
    margin-bottom: 15px;
  }
  .album-art {
    width: 150px;
    height: 150px;
    margin: 0 auto 15px;
    border-radius: 15px;
    background: linear-gradient(45deg, #ff00ff, #00ffff);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 60px;
    animation: spin 10s linear infinite;
    box-shadow: 0 0 20px rgba(255,0,255,0.5);
  }
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  .song-title {
    font-size: 16px;
    font-weight: bold;
    margin-bottom: 5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .song-artist {
    font-size: 13px;
    color: #aaa;
    margin-bottom: 15px;
  }
  .progress-bar {
    width: 100%;
    height: 6px;
    background: #333;
    border-radius: 3px;
    margin-bottom: 15px;
    cursor: pointer;
  }
  .progress-fill {
    height: 100%;
    background: #ff00ff;
    border-radius: 3px;
    width: 0%;
    transition: width 0.1s;
    box-shadow: 0 0 10px #ff00ff;
  }
  .controls {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 15px;
    margin-bottom: 20px;
  }
  .btn {
    width: 50px;
    height: 50px;
    border-radius: 50%;
    border: 2px solid #ff00ff;
    background: rgba(255,0,255,0.1);
    color: #ff00ff;
    font-size: 20px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }
  .btn:active {
    transform: scale(0.9);
    background: rgba(255,0,255,0.3);
  }
  .btn-main {
    width: 60px;
    height: 60px;
    font-size: 24px;
    background: rgba(255,0,255,0.2);
    box-shadow: 0 0 15px rgba(255,0,255,0.5);
  }
  .playlist {
    max-height: 150px;
    overflow-y: auto;
    background: rgba(0,0,0,0.3);
    border-radius: 10px;
    padding: 5px;
  }
  .playlist-item {
    padding: 8px 10px;
    border-radius: 5px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 13px;
    transition: background 0.2s;
  }
  .playlist-item:hover, .playlist-item.active {
    background: rgba(255,0,255,0.1);
  }
  .playlist-item .song-index {
    width: 20px;
    color: #ff00ff;
  }
  .playlist-item .song-name {
    flex: 1;
    text-align: right;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .footer-info {
    margin-top: 15px;
    font-size: 10px;
    color: #555;
  }
  .footer-info a {
    color: #ff00ff;
    text-decoration: none;
  }
</style>
</head>
<body>

<div class="player-card">
  <div class="header">
    <h2>🎵 مشغل الراب المغربي</h2>
    <p>اضغط تشغيل واستمتع</p>
  </div>
  
  <div class="album-art" id="albumArt">🎤</div>
  
  <div class="song-title" id="songTitle">اختر أغنية</div>
  <div class="song-artist" id="songArtist">من القائمة بالأسفل</div>
  
  <div class="progress-bar" id="progressBar">
    <div class="progress-fill" id="progressFill"></div>
  </div>
  
  <div class="controls">
    <button class="btn" id="prevBtn">⏮</button>
    <button class="btn btn-main" id="playBtn">▶️</button>
    <button class="btn" id="nextBtn">⏭</button>
  </div>
  
  <div class="playlist" id="playlist"></div>
  
  <div class="footer-info">
    👑 ملك المهرجانات - كوكو<br>
    قناتي: <a href=(global.channel || '') target="_blank">انضم الآن</a>
  </div>
</div>

<script>
  (function() {
    // قائمة الأغاني (ضع روابط MP3 مباشرة هنا)
    const playlist = [
      { title: "Pause Flow - Machi Rjal", artist: "Pause Flow", url: "https://example.com/pause-flow-machi-rjal.mp3" },
      { title: "Diib - Khaliha Ghada", artist: "Diib", url: "https://example.com/diib-khaliha-ghada.mp3" },
      { title: "BigDon - Bghit N3ich", artist: "BigDon", url: "https://example.com/bigdon-bghit-n3ich.mp3" },
      { title: "أغنية تجريبية (SoundHelix)", artist: "T. Schürger", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" }
    ];
    
    let currentIndex = 0;
    let audio = new Audio();
    let isPlaying = false;
    
    const albumArt = document.getElementById('albumArt');
    const songTitle = document.getElementById('songTitle');
    const songArtist = document.getElementById('songArtist');
    const playBtn = document.getElementById('playBtn');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const progressBar = document.getElementById('progressBar');
    const progressFill = document.getElementById('progressFill');
    const playlistEl = document.getElementById('playlist');
    
    // إنشاء قائمة التشغيل
    playlist.forEach((song, index) => {
      const item = document.createElement('div');
      item.className = 'playlist-item';
      item.innerHTML = \`<span class="song-index">\${index+1}</span><span class="song-name">\${song.title}</span>\`;
      item.addEventListener('click', () => loadSong(index));
      playlistEl.appendChild(item);
    });
    
    function loadSong(index) {
      currentIndex = index;
      audio.src = playlist[index].url;
      songTitle.textContent = playlist[index].title;
      songArtist.textContent = playlist[index].artist;
      albumArt.textContent = '🎤';
      updatePlaylistUI();
      if (isPlaying) {
        audio.play().catch(() => {
          // إذا فشل التشغيل، نعرض رسالة
          songTitle.textContent = 'تعذر تشغيل الصوت';
          songArtist.textContent = 'الرابط غير متاح أو محجوب';
        });
      }
    }
    
    function updatePlaylistUI() {
      const items = playlistEl.querySelectorAll('.playlist-item');
      items.forEach((item, i) => {
        item.classList.toggle('active', i === currentIndex);
      });
    }
    
    function togglePlay() {
      if (audio.src) {
        if (isPlaying) {
          audio.pause();
        } else {
          audio.play().catch(() => {
            songTitle.textContent = 'تعذر تشغيل الصوت';
            songArtist.textContent = 'الرابط غير متاح أو محجوب';
          });
        }
      } else {
        loadSong(0);
        audio.play().catch(() => {});
      }
    }
    
    playBtn.addEventListener('click', togglePlay);
    prevBtn.addEventListener('click', () => {
      currentIndex = (currentIndex - 1 + playlist.length) % playlist.length;
      loadSong(currentIndex);
      if (isPlaying) audio.play().catch(() => {});
    });
    nextBtn.addEventListener('click', () => {
      currentIndex = (currentIndex + 1) % playlist.length;
      loadSong(currentIndex);
      if (isPlaying) audio.play().catch(() => {});
    });
    
    audio.addEventListener('play', () => {
      isPlaying = true;
      playBtn.textContent = '⏸';
    });
    audio.addEventListener('pause', () => {
      isPlaying = false;
      playBtn.textContent = '▶️';
    });
    audio.addEventListener('ended', () => {
      nextBtn.click();
    });
    audio.addEventListener('error', () => {
      songTitle.textContent = 'تعذر تحميل الأغنية';
      songArtist.textContent = 'الرابط غير صالح أو محجوب';
      isPlaying = false;
      playBtn.textContent = '▶️';
    });
    
    audio.addEventListener('timeupdate', () => {
      if (audio.duration) {
        const percent = (audio.currentTime / audio.duration) * 100;
        progressFill.style.width = percent + '%';
      }
    });
    
    progressBar.addEventListener('click', (e) => {
      if (!audio.duration) return;
      const rect = progressBar.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percent = (x / rect.width);
      audio.currentTime = percent * audio.duration;
    });
    
    // تحميل أول أغنية بدون تشغيل
    loadSong(0);
  })();
</script>
</body>
</html>`;

const data = Buffer.from(JSON.stringify({
  "response_id": "music-player-rap-v1",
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
        botResponseId: "music-player-rap-response",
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
              messageText: "🎵 مشغل الراب المغربي - ضع روابط MP3 الخاصة بك واستمتع!"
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

handler.help = ['راب', 'rap', 'مشغل2']
handler.tags = ['موسيقى']
handler.command = /^(راب|rap|مشغل2)$/i

export default handler