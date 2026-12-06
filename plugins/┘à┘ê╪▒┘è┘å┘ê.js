import { Buffer } from 'buffer'

let handler = async (m, { conn }) => {

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>🎵 مشغل الأغاني</title>
<style>
  :root {
    --ink: #ffffff;
    --muted: #b9b1b6;
    --line: rgba(255,255,255,.22);
    --sys: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  }
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    -webkit-tap-highlight-color: transparent;
  }
  html, body {
    background: transparent;
    color: var(--ink);
    font-family: var(--sys);
    min-height: 100vh;
    -webkit-font-smoothing: antialiased;
    direction: rtl;
  }
  .wrap {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px 12px;
  }
  .player {
    position: relative;
    width: 100%;
    max-width: 330px;
    border-radius: 18px;
    overflow: hidden;
    background: #1a0d12;
    box-shadow: 0 18px 40px rgba(0,0,0,.5);
  }
  .bg {
    position: absolute;
    inset: -30%;
    width: 160%;
    height: 160%;
    object-fit: cover;
    filter: blur(38px) saturate(1.5);
    opacity: .85;
    z-index: 0;
  }
  .veil {
    position: absolute;
    inset: 0;
    z-index: 1;
    background: linear-gradient(180deg, rgba(20,8,12,.55) 0%, rgba(20,8,12,.72) 45%, rgba(12,5,8,.94) 100%);
  }
  .content {
    position: relative;
    z-index: 2;
    padding: 16px 18px 20px;
  }

  /* LYRICS */
  .lyrics-panel {
    position: absolute;
    inset: 0;
    z-index: 10;
    background: rgba(12,5,8,.96);
    backdrop-filter: blur(18px);
    display: flex;
    flex-direction: column;
    padding: 20px;
    transform: translateY(100%);
    transition: transform .35s cubic-bezier(.4,0,.2,1);
  }
  .lyrics-panel.is-open {
    transform: translateY(0);
  }
  .lyrics-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 14px;
    font-weight: 600;
    font-size: 14px;
    letter-spacing: 1px;
    flex: none;
  }
  .lyrics-status {
    font-size: 10px;
    color: var(--muted);
    margin-top: 4px;
  }
  .lyrics-close {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: rgba(255,255,255,.1);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 18px;
  }
  .lyrics-text {
    flex: 1;
    overflow-y: auto;
    font-size: 15px;
    line-height: 1.35;
    text-align: center;
    padding: 35vh 5px 35vh;
    scroll-behavior: smooth;
    overscroll-behavior: contain;
  }
  .lyric-line {
    display: block;
    color: rgba(255,255,255,.32);
    font-size: 15px;
    font-weight: 500;
    line-height: 1.5;
    padding: 7px 4px;
    margin: 2px 0;
    opacity: .65;
    transform: scale(.96);
    transition: color .25s ease, opacity .25s ease, transform .25s ease, filter .25s ease;
  }
  .lyric-line.is-past {
    color: rgba(255,255,255,.55);
    opacity: .72;
  }
  .lyric-line.is-active {
    color: #ffffff;
    opacity: 1;
    transform: scale(1.06);
    font-weight: 700;
    filter: drop-shadow(0 0 8px rgba(255,255,255,.25));
  }
  .lyrics-empty {
    display: flex;
    min-height: 50vh;
    align-items: center;
    justify-content: center;
    color: var(--muted);
    text-align: center;
    font-size: 13px;
    line-height: 1.7;
  }
  .lyrics-text::-webkit-scrollbar {
    width: 4px;
  }
  .lyrics-text::-webkit-scrollbar-thumb {
    background: rgba(255,255,255,.25);
    border-radius: 4px;
  }

  /* HEADER */
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 16px;
  }
  .head__icon {
    width: 18px;
    height: 18px;
    color: var(--ink);
    opacity: .85;
    flex: none;
  }
  .head__mid {
    text-align: center;
    flex: 1;
    min-width: 0;
  }
  .head__from {
    font-size: 10px;
    letter-spacing: .5px;
    color: #ffd75e;
    font-weight: bold;
  }
  .head__album {
    font-size: 12px;
    font-weight: 600;
    margin-top: 2px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* POSTER */
  .poster {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 10px;
    overflow: hidden;
    background: rgba(255,255,255,.06);
    box-shadow: 0 12px 26px rgba(0,0,0,.45);
    margin-bottom: 18px;
  }
  .poster img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  /* INFO */
  .info {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 14px;
  }
  .info__names {
    min-width: 0;
  }
  .info__title {
    font-size: 16px;
    font-weight: 700;
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .info__artist {
    font-size: 12px;
    color: var(--muted);
    margin-top: 3px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .info__heart {
    width: 34px;
    height: 34px;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: none;
    color: var(--muted);
    cursor: pointer;
    padding: 0;
    font-size: 20px;
  }
  .info__heart.is-on {
    color: #ff5c8a;
  }

  /* PROGRESS */
  .bar {
    position: relative;
    height: 4px;
    border-radius: 4px;
    background: rgba(255,255,255,.22);
    cursor: pointer;
    margin-bottom: 7px;
    direction: ltr;
  }
  .bar__fill {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 0;
    border-radius: 4px;
    background: #fff;
  }
  .bar__dot {
    position: absolute;
    top: 50%;
    left: 0;
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: #fff;
    transform: translate(-50%,-50%);
  }
  .time {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: var(--muted);
    margin-bottom: 14px;
    font-variant-numeric: tabular-nums;
    direction: ltr;
  }

  /* CONTROLS */
  .controls {
    display: flex;
    align-items: center;
    justify-content: space-between;
    direction: ltr;
  }
  .ctrl {
    width: 34px;
    height: 34px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ink);
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
    font-size: 22px;
  }
  .ctrl.is-off {
    opacity: .32;
    cursor: default;
  }
  .play {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: #fff;
    color: #12070b;
    border: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
    padding: 0;
    box-shadow: 0 6px 16px rgba(0,0,0,.4);
    transition: transform .15s ease;
    font-size: 26px;
  }
  .play:active {
    transform: scale(.93);
  }

  .note {
    margin-top: 14px;
    text-align: center;
    font-size: 10px;
    color: var(--muted);
    line-height: 1.6;
    letter-spacing: .5px;
  }

  .playlist-toggle {
    background: none;
    border: 1px solid var(--line);
    color: var(--ink);
    padding: 6px 12px;
    border-radius: 20px;
    font-size: 11px;
    cursor: pointer;
    margin-top: 10px;
  }
  .playlist {
    margin-top: 10px;
    max-height: 120px;
    overflow-y: auto;
    background: rgba(0,0,0,.3);
    border-radius: 10px;
    padding: 5px;
    display: none;
  }
  .playlist.open {
    display: block;
  }
  .playlist-item {
    padding: 6px 10px;
    cursor: pointer;
    font-size: 12px;
    border-radius: 5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .playlist-item:hover, .playlist-item.active {
    background: rgba(255,255,255,.1);
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="player">
    <img class="bg" id="bg" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgZmlsbD0iIzFhMGQxMiIvPjx0ZXh0IHg9IjIwMCIgeT0iMjEwIiBmb250LXNpemU9IjM0IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZmlsbD0iI2ZmZiIgdGV4dC1hbmNob3I9Im1pZGRsZSI+TUFJTiBQQ0xBWUVSPC90ZXh0Pjwvc3ZnPg==" alt="">
    <div class="veil"></div>
    
    <!-- LYRICS PANEL -->
    <div class="lyrics-panel" id="lyrics-panel">
      <div class="lyrics-head">
        <div>
          <div>كلمات الأغنية</div>
          <div class="lyrics-status" id="lyrics-status">لا توجد كلمات</div>
        </div>
        <div class="lyrics-close" id="lyrics-close">✕</div>
      </div>
      <div class="lyrics-text" id="lyrics-text">
        <div class="lyrics-empty">الكلمات غير متوفرة لهذه الأغنية</div>
      </div>
    </div>

    <div class="content">
      <!-- HEADER -->
      <div class="head">
        <div class="head__icon">🎵</div>
        <div class="head__mid">
          <div class="head__from">الراب المغربي</div>
          <div class="head__album" id="head-album">أغاني مختارة</div>
        </div>
        <div class="head__icon">🔊</div>
      </div>

      <!-- POSTER -->
      <div class="poster">
        <img id="poster" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgZmlsbD0iIzFhMGQxMiIvPjx0ZXh0IHg9IjIwMCIgeT0iMjEwIiBmb250LXNpemU9IjM0IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZmlsbD0iI2ZmZiIgdGV4dC1hbmNob3I9Im1pZGRsZSI+TUFJTiBQQ0xBWUVSPC90ZXh0Pjwvc3ZnPg==" alt="">
      </div>

      <!-- INFO -->
      <div class="info">
        <div class="info__names">
          <div class="info__title" id="title">اختر أغنية</div>
          <div class="info__artist" id="artist">من القائمة</div>
        </div>
        <button class="info__heart" id="heart">♡</button>
      </div>

      <!-- PROGRESS -->
      <div class="bar" id="bar">
        <div class="bar__fill" id="bar-fill"></div>
        <div class="bar__dot" id="bar-dot"></div>
      </div>
      <div class="time">
        <span id="current-time">0:00</span>
        <span id="duration">0:00</span>
      </div>

      <!-- CONTROLS -->
      <div class="controls">
        <button class="ctrl" id="prev">⏮</button>
        <button class="play" id="play">▶</button>
        <button class="ctrl" id="next">⏭</button>
      </div>

      <div style="text-align:center; margin-top:10px;">
        <button class="playlist-toggle" id="playlist-toggle">📜 عرض القائمة</button>
      </div>

      <div class="playlist" id="playlist"></div>

      <div class="note">KYRILLOS-MD 𝑩𝑶𝑻</div>
    </div>
  </div>
</div>

<script>
(function() {
  const playlist = [
    { title: 'أغنية 1', artist: 'غير معروف', url: 'https://files.catbox.moe/371kjn.mp3' },
    { title: 'أغنية 2', artist: 'غير معروف', url: 'https://files.catbox.moe/c8wv7t.mp3' },
    { title: 'أغنية 3', artist: 'غير معروف', url: 'https://files.catbox.moe/c6ex0d.mp3' },
    { title: 'أغنية 4', artist: 'غير معروف', url: 'https://files.catbox.moe/3vbuv6.mp3' },
    { title: 'أغنية 5', artist: 'غير معروف', url: 'https://files.catbox.moe/bebygh.mp3' },
    { title: 'أغنية 6', artist: 'غير معروف', url: 'https://files.catbox.moe/t3k6zq.mp3' },
    { title: 'أغنية 7', artist: 'غير معروف', url: 'https://files.catbox.moe/kp925t.mp3' },
    { title: 'أغنية 8', artist: 'غير معروف', url: 'https://files.catbox.moe/lhtetn.mp3' }
  ];

  let currentIndex = 0;
  let isPlaying = false;
  let audio = new Audio();
  
  const bg = document.getElementById('bg');
  const poster = document.getElementById('poster');
  const titleEl = document.getElementById('title');
  const artistEl = document.getElementById('artist');
  const playBtn = document.getElementById('play');
  const prevBtn = document.getElementById('prev');
  const nextBtn = document.getElementById('next');
  const heartBtn = document.getElementById('heart');
  const bar = document.getElementById('bar');
  const barFill = document.getElementById('bar-fill');
  const barDot = document.getElementById('bar-dot');
  const currentTimeEl = document.getElementById('current-time');
  const durationEl = document.getElementById('duration');
  const playlistToggle = document.getElementById('playlist-toggle');
  const playlistEl = document.getElementById('playlist');
  const lyricsPanel = document.getElementById('lyrics-panel');
  const lyricsClose = document.getElementById('lyrics-close');
  const lyricsText = document.getElementById('lyrics-text');
  const lyricsStatus = document.getElementById('lyrics-status');

  // إنشاء قائمة التشغيل
  playlist.forEach((song, i) => {
    const item = document.createElement('div');
    item.className = 'playlist-item';
    item.textContent = (i+1) + '. ' + song.title;
    item.addEventListener('click', () => loadSong(i));
    playlistEl.appendChild(item);
  });

  function formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function loadSong(index) {
    currentIndex = index;
    audio.src = playlist[index].url;
    titleEl.textContent = playlist[index].title;
    artistEl.textContent = playlist[index].artist;
    document.querySelectorAll('.playlist-item').forEach((el, i) => {
      el.classList.toggle('active', i === index);
    });
    // يمكن وضع صورة افتراضية هنا إذا أردت
    if (isPlaying) {
      audio.play().catch(() => {});
    }
  }

  function togglePlay() {
    if (!audio.src) {
      loadSong(0);
    }
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(() => {
        titleEl.textContent = 'تعذر تشغيل الصوت';
        artistEl.textContent = 'الرابط غير متاح';
      });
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
    playBtn.textContent = '▶';
  });
  audio.addEventListener('ended', () => {
    nextBtn.click();
  });
  audio.addEventListener('error', () => {
    isPlaying = false;
    playBtn.textContent = '▶';
    titleEl.textContent = 'تعذر تحميل الأغنية';
    artistEl.textContent = 'الرابط غير صالح';
  });
  audio.addEventListener('timeupdate', () => {
    if (audio.duration) {
      const percent = (audio.currentTime / audio.duration) * 100;
      barFill.style.width = percent + '%';
      barDot.style.left = percent + '%';
      currentTimeEl.textContent = formatTime(audio.currentTime);
      durationEl.textContent = formatTime(audio.duration);
    }
  });

  bar.addEventListener('click', (e) => {
    if (!audio.duration) return;
    const rect = bar.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = x / rect.width;
    audio.currentTime = percent * audio.duration;
  });

  playlistToggle.addEventListener('click', () => {
    playlistEl.classList.toggle('open');
  });

  heartBtn.addEventListener('click', () => {
    heartBtn.classList.toggle('is-on');
    heartBtn.textContent = heartBtn.classList.contains('is-on') ? '♥' : '♡';
  });

  lyricsClose.addEventListener('click', () => {
    lyricsPanel.classList.remove('is-open');
  });

  // يمكن فتح كلمات الأغنية بالضغط على العنوان
  titleEl.addEventListener('click', () => {
    lyricsPanel.classList.add('is-open');
  });

  // تحميل أول أغنية بدون تشغيل
  loadSong(0);
})();
</script>
</body>
</html>`;

const data = Buffer.from(JSON.stringify({
  "response_id": "music-player-with-links-complete",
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
        botResponseId: "music-player-with-links-response",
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
              messageText: "🎵 مشغل الأغاني جاهز مع 8 روابط مباشرة!"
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

handler.help = ['مشغل', 'music', 'player']
handler.tags = ['موسيقى']
handler.command = /^(مشغل|مورينو|player|اغاني)$/i

export default handler