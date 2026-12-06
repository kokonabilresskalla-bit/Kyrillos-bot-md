// plugins/سباق.js
// 🍁 KYRILLOS-MD RUSH — لعبة سباق Synthwave
//
// .سباق          → اللعبة تظهر مباشرة داخل الفقاعة
// .سباق نافذة    → نافذة سفلية (Bottom Sheet) كحل بديل
//
// الصيغة: botForwardedMessage → richResponseMessage → unifiedResponse
//         embedded_screens → FOAIDNixelButtonSheets → tabs → GenAIaeacdsnwHtmlPrimitive

import { Buffer } from 'buffer'
import crypto from 'crypto'

const BOT_JID = '867051314767696@bot'
const INTRO = '🏁 *KYRILLOS-MD RUSH*\nاضغط الزر بالأسفل للعب في نافذة كاملة'

// ═════════ اللعبة (HTML واحد كامل، بدون أي مورد خارجي) ═════════
const HTML = String.raw`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>KYRILLOS-MD RUSH</title>
<style>
:root{--cy:#2de2ff;--pk:#ff3d9a;--gd:#ffcf5a;--bg:#07020f;--glass:rgba(22,10,52,.82);--line:rgba(150,120,255,.38)}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;touch-action:none}
html,body{height:100%;background:var(--bg);overflow:hidden;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans Arabic","Noto Kufi Arabic",sans-serif}
#app{position:fixed;inset:0;width:100%;height:100%;display:flex;flex-direction:column;direction:ltr}
#stage{position:relative;flex:1;min-height:0;overflow:hidden;background:#0b0224}
#cv{position:absolute;inset:0;width:100%;height:100%;display:block}
#hud{position:absolute;left:0;right:0;top:0;display:flex;justify-content:space-between;align-items:flex-start;padding:10px 12px 0;pointer-events:none;gap:8px}
.card{min-width:92px;padding:6px 12px 7px;border-radius:14px;background:var(--glass);border:1px solid var(--line);box-shadow:0 4px 18px rgba(0,0,0,.35),inset 0 0 14px rgba(120,90,255,.12)}
.lb{font-size:9px;letter-spacing:.18em;color:#a99be0;font-weight:700}
.v{font-size:21px;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums}
#scoreC .v{color:#fff}
#speedC{text-align:center;padding-top:1px}
#kmh{font-size:40px;font-weight:900;color:var(--cy);line-height:1;text-shadow:0 0 14px rgba(45,226,255,.75);font-variant-numeric:tabular-nums}
#speedC .lb{margin-top:1px}
.nbar,.cbar{height:5px;border-radius:5px;background:rgba(255,255,255,.12);overflow:hidden;margin:5px auto 0;width:100%}
#speedC .nbar{width:92px}
.nbar i{display:block;height:100%;width:100%;transform-origin:left;background:linear-gradient(90deg,#ffcf5a,#ff7a3d);box-shadow:0 0 8px #ffb347}
.cbar i{display:block;height:100%;width:100%;transform-origin:left;background:linear-gradient(90deg,var(--cy),var(--pk))}
#heartC{text-align:center}
#hearts{font-size:20px;letter-spacing:3px;line-height:1.1}
#hearts span{color:#ff2d6f;text-shadow:0 0 10px rgba(255,45,111,.8);transition:.2s}
#hearts span.off{color:#3a2650;text-shadow:none;transform:scale(.8)}
.round{position:absolute;width:38px;height:38px;border-radius:50%;background:var(--glass);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;font-size:17px;box-shadow:0 4px 14px rgba(0,0,0,.4)}
#snd{left:12px;top:86px;pointer-events:auto}
#clock{right:12px;top:86px;flex-direction:column;font-size:15px;line-height:1;width:46px;height:46px;border:1px solid rgba(255,207,90,.55);pointer-events:none}
#clock b{font-size:9px;color:var(--gd);margin-top:2px;font-variant-numeric:tabular-nums}
.ov{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 40%,rgba(30,8,60,.55),rgba(5,1,14,.86));z-index:5;padding:16px}
.ov.hide{display:none}
.panel{width:100%;max-width:340px;padding:20px 18px 16px;border-radius:24px;text-align:center;background:linear-gradient(160deg,rgba(40,18,86,.92),rgba(16,6,40,.94));border:1px solid var(--line);box-shadow:0 18px 50px rgba(0,0,0,.6),0 0 40px rgba(130,70,255,.22),inset 0 0 24px rgba(120,90,255,.14);direction:rtl}
.kick{font-size:13px;font-weight:800;letter-spacing:.2em;background:linear-gradient(90deg,var(--cy),var(--gd),var(--pk));-webkit-background-clip:text;background-clip:text;color:transparent;direction:ltr}
.panel h1{font-size:58px;line-height:1;font-weight:900;letter-spacing:.06em;margin:4px 0 6px;background:linear-gradient(90deg,var(--cy) 0%,#8f7bff 50%,var(--pk) 100%);-webkit-background-clip:text;background-clip:text;color:transparent;direction:ltr;filter:drop-shadow(0 0 14px rgba(120,100,255,.55))}
.desc{font-size:12.5px;line-height:1.75;color:#cbbff0;margin-bottom:14px}
.seg{display:flex;gap:8px;margin-bottom:14px}
.seg button{flex:1;padding:11px 0;border-radius:14px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:#cbbff0;font-size:13px;font-weight:700;font-family:inherit;touch-action:manipulation}
.seg button.on{border-color:var(--cy);color:#fff;background:rgba(45,226,255,.12);box-shadow:0 0 14px rgba(45,226,255,.35)}
.cta{width:100%;padding:15px 0;border-radius:16px;border:0;font-size:16px;font-weight:900;font-family:inherit;color:#0b0420;background:linear-gradient(90deg,var(--cy),var(--pk));box-shadow:0 8px 24px rgba(255,61,154,.35);touch-action:manipulation}
.cta.alt{background:rgba(255,255,255,.07);color:#fff;border:1px solid var(--line);box-shadow:none;margin-top:9px;font-size:13px;padding:11px 0;font-weight:700}
.foot{margin-top:12px;font-size:10px;color:#8d7fc0;letter-spacing:.08em}
.foot a{color:var(--gd);text-decoration:none;font-weight:700}
#cd{pointer-events:none;background:none}
#cd b{font-size:120px;font-weight:900;color:#fff;text-shadow:0 0 30px var(--cy),0 0 60px var(--pk);animation:pop .9s ease-out both}
@keyframes pop{0%{transform:scale(1.9);opacity:0}25%{opacity:1}100%{transform:scale(.85);opacity:.15}}
#over h2{font-size:26px;font-weight:900;margin-bottom:2px;color:#fff;text-shadow:0 0 14px rgba(255,61,154,.7)}
#over .sub{font-size:11px;color:#a99be0;margin-bottom:12px;letter-spacing:.1em}
.big{font-size:44px;font-weight:900;color:var(--gd);text-shadow:0 0 18px rgba(255,207,90,.6);line-height:1;font-variant-numeric:tabular-nums}
.rec{display:inline-block;margin:6px 0 2px;padding:3px 12px;border-radius:20px;background:rgba(255,207,90,.14);border:1px solid rgba(255,207,90,.6);color:var(--gd);font-size:11px;font-weight:800}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0 14px}
.stats div{padding:8px 4px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(150,120,255,.22)}
.stats small{display:block;font-size:9.5px;color:#a99be0;margin-bottom:2px}
.stats b{font-size:15px;font-variant-numeric:tabular-nums}
#ctl{flex:0 0 auto;height:clamp(138px,22vh,178px);display:flex;align-items:stretch;justify-content:space-between;gap:9px;padding:9px 11px calc(9px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,#0f0626,#07020f);border-top:1px solid rgba(150,120,255,.22);direction:ltr}
.pad{position:relative;border-radius:20px;background:linear-gradient(160deg,rgba(46,24,96,.92),rgba(22,10,52,.95));border:1px solid var(--line);color:#fff;font-family:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;box-shadow:0 5px 16px rgba(0,0,0,.45),inset 0 0 14px rgba(120,90,255,.12);transition:transform .08s,filter .08s}
.pad.dn{transform:scale(.94);filter:brightness(1.35);border-color:var(--cy)}
#steer{flex:1.55;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:6px}
#wheelBox{flex:1;width:100%;display:flex;align-items:center;justify-content:center;min-height:0}
#wheel{height:100%;aspect-ratio:1;max-width:100%;border-radius:50%;position:relative}
#wheel svg{width:100%;height:100%;display:block;filter:drop-shadow(0 0 8px rgba(45,226,255,.45))}
#arrows{display:none;flex:1;width:100%;gap:8px;min-height:0}
#arrows .pad{flex:1;font-size:30px;border-radius:18px}
#steer.arr #wheelBox{display:none}
#steer.arr #arrows{display:flex}
#modeBtn{padding:6px 14px;border-radius:12px;font-size:11px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:#d9d0ff;font-family:inherit;font-weight:700;touch-action:manipulation}
#nitro{width:clamp(78px,22vw,96px);height:clamp(78px,22vw,96px);align-self:center;border-radius:50%;flex:0 0 auto;font-size:11px;letter-spacing:.06em;color:var(--gd);background:radial-gradient(circle at 50% 35%,rgba(70,36,120,.95),rgba(20,8,48,.98));border:0;position:relative}
#nitro::before{content:"";position:absolute;inset:0;border-radius:50%;padding:3px;background:conic-gradient(var(--gd) var(--p,100%),rgba(255,255,255,.14) 0);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
#nitro i{font-style:normal;font-size:20px;line-height:1;margin-bottom:2px}
#nitro.on{box-shadow:0 0 26px rgba(255,207,90,.8),0 0 8px rgba(255,150,60,.9)}
#brake{flex:.62;align-self:flex-end;height:78%;font-size:12px;color:#ff8ec0}
#gas{flex:1;font-size:14px;color:#05222a;background:linear-gradient(180deg,#52f1ff,#17c6e0);border-color:#9bf7ff;box-shadow:0 0 22px rgba(45,226,255,.45),0 5px 16px rgba(0,0,0,.4)}
.pad span{font-size:15px;margin-bottom:3px}
@media (max-height:600px){#ctl{height:118px;padding:6px 8px calc(6px + env(safe-area-inset-bottom,0px));gap:6px}#kmh{font-size:30px}.card{padding:4px 9px 5px;min-width:78px}.v{font-size:17px}#hearts{font-size:16px}#snd,#clock{top:68px}#nitro{width:66px;height:66px;font-size:9px}#nitro i{font-size:16px}.panel{padding:14px 14px 12px}.panel h1{font-size:44px}.desc{font-size:11.5px;margin-bottom:9px;line-height:1.55}.seg{margin-bottom:9px}.cta{padding:11px 0}.stats{margin:8px 0 10px}#cd b{font-size:90px}}
@media (max-height:440px){#ctl{height:96px}#hud{transform:scale(.82);transform-origin:top center}#snd,#clock{display:none}.desc{display:none}.panel h1{font-size:36px}}
</style>
</head>
<body>
<div id="app">
<div id="stage">
<canvas id="cv"></canvas>
<div id="hud">
<div class="card" id="scoreC"><div class="lb">SCORE</div><div class="v" id="score">0</div></div>
<div id="speedC"><div id="kmh">0</div><div class="lb">KM/H ⚡</div><div class="nbar"><i id="nfill"></i></div></div>
<div class="card" id="heartC"><div id="hearts"><span>♥</span><span>♥</span><span>♥</span></div><div class="cbar"><i id="cfill"></i></div></div>
</div>
<div class="round" id="snd">🔊</div>
<div class="round" id="clock"><span>🍁</span><b id="clk">00:00</b></div>
<div class="ov" id="menu">
<div class="panel">
<div class="kick">KYRILLOS-MD</div>
<h1>RUSH</h1>
<div class="desc">تخطَّ السيارات بذكاء، اجمع 🍁 لتعبئة النيترو، وحافظ على قلوبك الثلاثة. كل تجاوز قريب يرفع الكومبو!</div>
<div class="seg" id="seg"><button data-d="easy">سهل</button><button data-d="med" class="on">متوسط</button><button data-d="hard">صعب</button></div>
<button class="cta" id="go">ابدأ السباق 🏁</button>
<div class="foot">KYRILLOS-MD · <a href=(global.channel || '') target="_blank">القناة</a></div>
</div>
</div>
<div class="ov hide" id="cd"><b id="cdn">3</b></div>
<div class="ov hide" id="over">
<div class="panel">
<h2>انتهى السباق 🍁</h2>
<div class="sub">KYRILLOS-MD RUSH</div>
<div class="big" id="oScore">0</div>
<div class="rec" id="oRec">👑 رقم قياسي جديد</div>
<div class="stats">
<div><small>أفضل نتيجة</small><b id="oBest">0</b></div>
<div><small>المسافة</small><b id="oDist">0 km</b></div>
<div><small>أقصى كومبو</small><b id="oCombo">x1</b></div>
<div><small>NEAR MISS</small><b id="oNear">0</b></div>
</div>
<button class="cta" id="again">سباق جديد 🏁</button>
<button class="cta alt" id="toMenu">تغيير الصعوبة</button>
</div>
</div>
</div>
<div id="ctl">
<div id="steer">
<div id="wheelBox"><div id="wheel">
<svg viewBox="0 0 100 100"><defs><linearGradient id="wg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#52f1ff"/><stop offset="1" stop-color="#ff3d9a"/></linearGradient></defs>
<circle cx="50" cy="50" r="44" fill="rgba(14,6,34,.9)" stroke="url(#wg)" stroke-width="6"/>
<circle cx="50" cy="50" r="33" fill="none" stroke="rgba(150,120,255,.28)" stroke-width="1.2"/>
<path d="M50 50 L50 17 M50 50 L21 67 M50 50 L79 67" stroke="#52f1ff" stroke-width="5" stroke-linecap="round" opacity=".75"/>
<rect x="46" y="4" width="8" height="12" rx="3" fill="#ff3d9a"/>
<circle cx="50" cy="50" r="13" fill="#10062a" stroke="#ffcf5a" stroke-width="2"/>
<text x="50" y="56" text-anchor="middle" font-size="16">🍁</text>
</svg></div></div>
<div id="arrows"><div class="pad" id="bL">◀</div><div class="pad" id="bR">▶</div></div>
<button id="modeBtn">⇄ أزرار</button>
</div>
<div class="pad" id="nitro"><i>⚡</i>NITRO</div>
<div class="pad" id="brake"><span>▾</span>فرامل</div>
<div class="pad" id="gas"><span>▴</span>بنزين</div>
</div>
</div>
<script>
(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };
var cv = $('cv'), cx = cv.getContext('2d');
var stage = $('stage');
var K = 60, TP = 0.88, CARW = 0.48, DP = K * (1 / TP - 1);
var LANES = [-0.75, -0.25, 0.25, 0.75];
var COLORS = ['#ff3d9a', '#8f5bff', '#ff9a3d', '#eef0ff', '#3dff9a', '#ff4d4d', '#4d8dff', '#ffd23d'];
var DIFFS = {
easy: { dens: 0.55, tv: [42, 88], hit: 0.34, vmax: 190, cruise: 90 },
med:  { dens: 0.85, tv: [55, 112], hit: 0.38, vmax: 205, cruise: 70 },
hard: { dens: 1.3, tv: [70, 145], hit: 0.42, vmax: 222, cruise: 55 }
};
var BB = [['KYRILLOS-MD', '#2de2ff'], ['BLUE LOCK', '#4d8dff'], ['RUSH', '#ff3d9a']];
var W = 0, H = 0, hy = 0, HW0 = 0, DPR = 1, RS = 1, lastCW = 0, lastCH = 0;
var diffKey = 'med', DF = DIFFS.med, mode = 'menu';
var G = {};
var inp = { gas: false, brake: false, nitro: false, L: false, R: false, wheel: true, wheelAng: 0, held: false };
var skyC = null, farC = null, nearC = null, LUT = null, stars = [];
var cars = [], items = [], texts = [], parts = [];
var best = 0;
try { best = +(localStorage.getItem('kyrillos_rush_best') || 0) || 0; var wm = localStorage.getItem('kyrillos_rush_wheel'); if (wm === '0') inp.wheel = false; } catch (e) {}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function h2r(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
function mixc(a, b, t) { var A = h2r(a), B = h2r(b); t = clamp(t, 0, 1); return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')'; }
function shade(h, f) { var A = h2r(h); return 'rgb(' + clamp(Math.round(A[0] * f), 0, 255) + ',' + clamp(Math.round(A[1] * f), 0, 255) + ',' + clamp(Math.round(A[2] * f), 0, 255) + ')'; }
function seeded(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(2, Math.floor(w)); c.height = Math.max(2, Math.floor(h)); return c; }
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
function tOf(d) { return 1 / (1 + d / K); }
function sy(t) { return hy + t * (H - hy); }
function sx(t, x) { return W / 2 + G.curve * W * 0.28 * (1 - t) * (1 - t) + (x - G.cam) * HW0 * t; }
var AC = null, mg = null, eng = null, soundOn = true, mus = { step: 0, next: 0, timer: null };
function initAudio() {
try {
if (!AC) {
var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
AC = new C(); mg = AC.createGain(); mg.gain.value = soundOn ? 0.55 : 0; mg.connect(AC.destination);
var o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0;
o.connect(f); f.connect(g); g.connect(mg); o.start(); eng = { o: o, g: g, f: f };
mus.next = AC.currentTime + 0.1;
mus.timer = setInterval(musicTick, 40);
}
if (AC.state === 'suspended') AC.resume();
} catch (e) {}
}
function tone(fr, d, type, vol, at, slide) {
if (!AC) return;
try {
var t0 = at || AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
o.type = type || 'sine'; o.frequency.setValueAtTime(fr, t0);
if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t0 + d);
g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
o.connect(g); g.connect(mg); o.start(t0); o.stop(t0 + d + 0.02);
} catch (e) {}
}
function noise(d, vol, fc) {
if (!AC) return;
try {
var n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0);
for (var i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
var s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
s.buffer = b; f.type = 'lowpass'; f.frequency.value = fc || 1200; g.gain.value = vol;
s.connect(f); f.connect(g); g.connect(mg); s.start();
} catch (e) {}
}
var ROOTS = [55, 43.65, 65.41, 49], MIN = [0, 3, 7, 12, 7, 3, 10, 7], MAJ = [0, 4, 7, 12, 7, 4, 11, 7];
function musicTick() {
if (!AC || AC.state !== 'running') return;
var play = (mode === 'play' || mode === 'count' || mode === 'menu');
var sd = 60 / (98 + (G.speed || 0) * 0.12) / 4;
while (mus.next < AC.currentTime + 0.16) {
var s = mus.step, bar = (s >> 4) & 3, root = ROOTS[bar], q = (bar === 1 || bar === 2) ? MAJ : MIN, t = mus.next;
if (play) {
if (s % 4 === 0) { tone(120, 0.16, 'sine', 0.5, t, 42); }
if (s % 8 === 4) { noise(0.09, 0.14, 2600); }
if (s % 2 === 1) { noise(0.03, 0.05, 7000); }
if (s % 2 === 0) { tone(root, sd * 1.8, 'sawtooth', 0.16, t); }
var n = root * 4 * Math.pow(2, q[s % 8] / 12);
if (mode === 'play') tone(n, sd * 1.4, 'square', 0.035, t);
if (s % 16 === 0) tone(root * 8, sd * 8, 'triangle', 0.05, t);
}
mus.next += sd; mus.step++;
}
}
var sfx = {
pass: function () { tone(740, 0.08, 'sine', 0.13); tone(1100, 0.1, 'sine', 0.12, AC && AC.currentTime + 0.05); },
near: function () { tone(500, 0.28, 'sawtooth', 0.1, 0, 1700); tone(1400, 0.14, 'sine', 0.1); },
crash: function () { noise(0.5, 0.7, 900); tone(160, 0.45, 'sawtooth', 0.35, 0, 38); },
leaf: function () { tone(880, 0.09, 'triangle', 0.18); tone(1320, 0.14, 'triangle', 0.16, AC && AC.currentTime + 0.07); tone(1760, 0.2, 'triangle', 0.14, AC && AC.currentTime + 0.14); },
nitro: function () { noise(0.55, 0.25, 3400); tone(220, 0.5, 'sawtooth', 0.12, 0, 900); },
beep: function (hi) { tone(hi ? 1040 : 660, hi ? 0.45 : 0.18, 'square', 0.18); },
over: function () { tone(440, 0.25, 'triangle', 0.22, 0, 330); tone(330, 0.35, 'triangle', 0.22, AC && AC.currentTime + 0.22, 200); tone(220, 0.6, 'triangle', 0.22, AC && AC.currentTime + 0.5, 110); }
};
function engineUpdate() {
if (!AC || !eng) return;
try {
var run = (mode === 'play') ? 1 : (mode === 'over' ? 0.4 : 0);
var s = G.speed || 0, t = AC.currentTime;
eng.o.frequency.setTargetAtTime(48 + s * 0.85 + (G.nitroOn ? 40 : 0), t, 0.05);
eng.f.frequency.setTargetAtTime(260 + s * 3.2, t, 0.08);
eng.g.gain.setTargetAtTime(run * (0.025 + (inp.gas || G.nitroOn ? 0.035 : 0.01)), t, 0.1);
} catch (e) {}
}
function buildLUT() {
var n = Math.max(2, Math.ceil(H - hy) + 2), g0 = [], g1 = [], r0 = [], r1 = [];
for (var i = 0; i < n; i++) {
var t = clamp(i / (H - hy), 0, 1), k = clamp(t * 3.0, 0, 1);
g0.push(mixc('#b32a86', '#1b0836', k)); g1.push(mixc('#c23394', '#240c46', k));
var k2 = clamp(t * 2.0, 0, 1);
r0.push(mixc('#6d3d8c', '#2a2540', k2)); r1.push(mixc('#74449a', '#312b4a', k2));
}
LUT = { g0: g0, g1: g1, r0: r0, r1: r1 };
}
function buildSky() {
var w = W, h = Math.ceil(hy) + 2; skyC = mk(w, h); var g = skyC.getContext('2d');
var gr = g.createLinearGradient(0, 0, 0, hy);
gr.addColorStop(0, '#080120'); gr.addColorStop(0.45, '#32095f'); gr.addColorStop(0.8, '#a3288a'); gr.addColorStop(1, '#ff6a95');
g.fillStyle = gr; g.fillRect(0, 0, w, h);
var R = seeded(7); stars = [];
for (var i = 0; i < 46; i++) stars.push({ x: R() * w, y: R() * hy * 0.62, r: 0.6 + R() * 1.3, p: R() * 6 });
var sr = Math.min(w, hy) * 0.34, sxp = w / 2, syp = hy - sr * 0.52;
var gl = g.createRadialGradient(sxp, syp, sr * 0.4, sxp, syp, sr * 2.1);
gl.addColorStop(0, 'rgba(255,170,90,.55)'); gl.addColorStop(1, 'rgba(255,100,160,0)');
g.fillStyle = gl; g.fillRect(0, 0, w, h);
var sc = mk(sr * 2, sr * 2), s2 = sc.getContext('2d');
var sg = s2.createLinearGradient(0, 0, 0, sr * 2);
sg.addColorStop(0, '#ffe27a'); sg.addColorStop(0.55, '#ff9a55'); sg.addColorStop(1, '#ff3f95');
s2.fillStyle = sg; s2.beginPath(); s2.arc(sr, sr, sr, 0, 6.2832); s2.fill();
s2.globalCompositeOperation = 'destination-out';
for (var j = 0; j < 7; j++) { var yy = sr * (0.85 + j * 0.2); s2.fillRect(0, yy, sr * 2, 1 + j * 0.9 * (sr / 90)); }
g.drawImage(sc, sxp - sr, syp - sr);
}
function buildCity(w, h, seed, far) {
var c = mk(w, h), g = c.getContext('2d'), R = seeded(seed), x = 0;
var base = far ? '#240a4a' : '#12062a', win = far ? 'rgba(160,90,220,.55)' : '#ffd25a', neon = ['#2de2ff', '#ff3d9a', '#ffcf5a'];
while (x < w) {
var bw = (far ? 26 : 34) + R() * (far ? 40 : 56), bh = h * (far ? 0.35 + R() * 0.5 : 0.3 + R() * 0.7);
g.fillStyle = base; g.fillRect(x, h - bh, bw, bh);
if (R() < 0.45) { g.fillStyle = neon[Math.floor(R() * 3)]; g.globalAlpha = far ? 0.5 : 0.95; g.fillRect(x, h - bh, bw, 2); g.globalAlpha = 1; }
if (R() < 0.2) { g.fillStyle = base; g.fillRect(x + bw * 0.45, h - bh - 14, 2, 14); g.fillStyle = '#ff3d5a'; g.fillRect(x + bw * 0.45 - 1, h - bh - 16, 4, 3); }
var cols = Math.floor(bw / 9), rows = Math.floor(bh / 11);
for (var cI = 0; cI < cols; cI++) for (var rI = 0; rI < rows; rI++) {
if (R() < (far ? 0.2 : 0.36)) { g.fillStyle = win; g.globalAlpha = far ? 1 : 0.5 + R() * 0.5; g.fillRect(x + 4 + cI * 9, h - bh + 6 + rI * 11, 4, 5); g.globalAlpha = 1; }
}
x += bw + (far ? 2 : 3 + R() * 8);
}
return c;
}
function resize() {
var cw = stage.clientWidth, ch = stage.clientHeight;
if (!cw || !ch) return false;
lastCW = cw; lastCH = ch;
DPR = Math.min(window.devicePixelRatio || 1, 2);
W = Math.floor(cw * DPR * RS); H = Math.floor(ch * DPR * RS);
cv.width = W; cv.height = H;
hy = Math.floor(H * 0.36); HW0 = W * 0.62;
buildLUT(); buildSky();
farC = buildCity(Math.floor(W * 1.7), Math.floor(hy * 0.5), 21, true);
nearC = buildCity(Math.floor(W * 1.9), Math.floor(hy * 0.74), 55, false);
return true;
}
function drawCar(x, yb, w, body, o) {
o = o || {};
var h = w * 0.62;
cx.save(); cx.translate(x, yb);
if (o.lean) cx.transform(1, 0, o.lean * 0.06, 1, 0, 0);
cx.fillStyle = 'rgba(0,0,0,.5)'; cx.beginPath(); cx.ellipse(0, 0, w * 0.58, w * 0.085, 0, 0, 6.2832); cx.fill();
if (o.glow) {
var ug = cx.createRadialGradient(0, 0, 2, 0, 0, w * 0.7);
ug.addColorStop(0, 'rgba(45,226,255,.55)'); ug.addColorStop(1, 'rgba(45,226,255,0)');
cx.save(); cx.globalCompositeOperation = 'lighter'; cx.scale(1, 0.28); cx.fillStyle = ug; cx.beginPath(); cx.arc(0, 0, w * 0.7, 0, 6.2832); cx.fill(); cx.restore();
}
cx.fillStyle = '#07030f';
cx.fillRect(-w * 0.47, -h * 0.32, w * 0.15, h * 0.32); cx.fillRect(w * 0.32, -h * 0.32, w * 0.15, h * 0.32);
var bg = cx.createLinearGradient(0, -h * 0.55, 0, -h * 0.08);
bg.addColorStop(0, shade(body, 1.18)); bg.addColorStop(1, shade(body, 0.62));
cx.fillStyle = bg; rrect(cx, -w * 0.5, -h * 0.55, w, h * 0.42, w * 0.07); cx.fill();
cx.beginPath(); cx.moveTo(-w * 0.37, -h * 0.5); cx.lineTo(-w * 0.28, -h * 0.9); cx.lineTo(w * 0.28, -h * 0.9); cx.lineTo(w * 0.37, -h * 0.5); cx.closePath();
cx.fillStyle = shade(body, 0.8); cx.fill();
cx.beginPath(); cx.moveTo(-w * 0.31, -h * 0.53); cx.lineTo(-w * 0.245, -h * 0.84); cx.lineTo(w * 0.245, -h * 0.84); cx.lineTo(w * 0.31, -h * 0.53); cx.closePath();
var gg = cx.createLinearGradient(0, -h * 0.84, 0, -h * 0.5); gg.addColorStop(0, '#2a5578'); gg.addColorStop(1, '#0b1424');
cx.fillStyle = gg; cx.fill();
if (o.spoiler) {
cx.fillStyle = shade(body, 0.55); cx.fillRect(-w * 0.34, -h * 0.98, w * 0.05, h * 0.14); cx.fillRect(w * 0.29, -h * 0.98, w * 0.05, h * 0.14);
cx.fillStyle = shade(body, 0.95); rrect(cx, -w * 0.54, -h * 1.04, w * 1.08, h * 0.09, w * 0.02); cx.fill();
}
cx.save(); cx.globalCompositeOperation = 'lighter';
var tl = cx.createRadialGradient(0, 0, 0, 0, 0, w * 0.2);
tl.addColorStop(0, 'rgba(255,40,90,.75)'); tl.addColorStop(1, 'rgba(255,40,90,0)');
cx.fillStyle = tl;
cx.beginPath(); cx.arc(-w * 0.34, -h * 0.4, w * 0.2, 0, 6.2832); cx.fill();
cx.beginPath(); cx.arc(w * 0.34, -h * 0.4, w * 0.2, 0, 6.2832); cx.fill();
cx.restore();
cx.fillStyle = '#ff2a55'; rrect(cx, -w * 0.46, -h * 0.46, w * 0.27, h * 0.1, w * 0.02); cx.fill(); rrect(cx, w * 0.19, -h * 0.46, w * 0.27, h * 0.1, w * 0.02); cx.fill();
cx.fillStyle = '#ffd0da'; cx.fillRect(-w * 0.4, -h * 0.44, w * 0.12, h * 0.025); cx.fillRect(w * 0.28, -h * 0.44, w * 0.12, h * 0.025);
cx.fillStyle = '#e9e9f4'; cx.fillRect(-w * 0.1, -h * 0.33, w * 0.2, h * 0.08);
cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(-w * 0.5, -h * 0.17, w, h * 0.06);
cx.restore();
}
function flames(x, yb, w) {
var h = w * 0.62;
cx.save(); cx.globalCompositeOperation = 'lighter';
for (var s = -1; s <= 1; s += 2) {
var fx = x + s * w * 0.28, fy = yb - h * 0.1, len = w * (0.5 + Math.random() * 0.35);
var fg = cx.createLinearGradient(0, fy, 0, fy + len);
fg.addColorStop(0, 'rgba(255,255,235,.95)'); fg.addColorStop(0.35, 'rgba(255,210,90,.8)'); fg.addColorStop(1, 'rgba(255,90,40,0)');
cx.fillStyle = fg; cx.beginPath(); cx.moveTo(fx - w * 0.05, fy); cx.lineTo(fx + w * 0.05, fy); cx.lineTo(fx, fy + len); cx.closePath(); cx.fill();
}
cx.restore();
}
function drawLamp(t, xw, col) {
var x = sx(t, xw), y = sy(t), hw = HW0 * t, ph = hw * 0.62, pw = Math.max(1, hw * 0.03), dir = xw < 0 ? 1 : -1;
cx.fillStyle = '#150a2c'; cx.fillRect(x - pw / 2, y - ph, pw, ph); cx.fillRect(x, y - ph, dir * hw * 0.16, pw);
var hx = x + dir * hw * 0.16, hyy = y - ph + pw / 2;
if (t > 0.1) { cx.fillStyle = col; cx.globalAlpha *= 0.22; cx.beginPath(); cx.arc(hx, hyy, hw * 0.1, 0, 6.2832); cx.fill(); cx.globalAlpha /= 0.22; }
cx.fillStyle = col; cx.fillRect(hx - Math.max(1, hw * 0.035), hyy - 1, Math.max(2, hw * 0.07), Math.max(2, hw * 0.03));
}
function drawBoard(t, xw, txt, col) {
var x = sx(t, xw), y = sy(t), hw = HW0 * t, bw = hw * 1.05, bh = hw * 0.46, ph = hw * 0.55, pw = Math.max(1, hw * 0.035);
cx.fillStyle = '#150a2c'; cx.fillRect(x - bw * 0.3, y - ph, pw, ph); cx.fillRect(x + bw * 0.3, y - ph, pw, ph);
cx.fillStyle = '#0d0520'; cx.fillRect(x - bw / 2, y - ph - bh, bw, bh);
cx.strokeStyle = col; cx.lineWidth = Math.max(1, hw * 0.03); cx.strokeRect(x - bw / 2, y - ph - bh, bw, bh);
if (bw > 26) { cx.fillStyle = col; cx.font = '800 ' + Math.floor(bw * 0.2) + 'px system-ui,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, x, y - ph - bh / 2 + 1, bw * 0.9); }
}
function drawLeaf(t, x, bob) {
var px = sx(t, x), py = sy(t) - HW0 * t * (0.2 + bob * 0.05), r = HW0 * t * 0.17;
cx.save(); cx.globalCompositeOperation = 'lighter';
var og = cx.createRadialGradient(px, py, r * 0.2, px, py, r * 2.1); og.addColorStop(0, 'rgba(255,207,90,.8)'); og.addColorStop(1, 'rgba(255,120,60,0)');
cx.fillStyle = og; cx.beginPath(); cx.arc(px, py, r * 2.1, 0, 6.2832); cx.fill(); cx.restore();
cx.fillStyle = 'rgba(20,8,40,.85)'; cx.beginPath(); cx.arc(px, py, r, 0, 6.2832); cx.fill();
cx.strokeStyle = '#ffcf5a'; cx.lineWidth = Math.max(1, r * 0.16); cx.stroke();
if (r > 5) { cx.font = Math.floor(r * 1.25) + 'px system-ui,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff'; cx.fillText('🍁', px, py + 1); }
}
function resetGame() {
G = {
px: 0, cam: 0, steer: 0, speed: 0, dist: 0, meters: 0, score: 0, streak: 0, combo: 1, comboT: 0, maxCombo: 1, near: 0,
hearts: 3, invul: 0, nitro: 60, nitroOn: false, time: 0, shake: 0, flash: 0, curve: 0, curveT: 0, curveTimer: 2,
spawnT: 0.6, itemT: 5, popT: 0, lastCombo: 1, sky: 0, ph: 0
};
cars.length = 0; items.length = 0; texts.length = 0; parts.length = 0;
}
function addText(txt, col, size, life, x, y, vy) { texts.push({ t: txt, c: col, s: size, l: life, m: life, x: x, y: y, vy: vy || -40 }); }
function burst(x, y, n, col) { for (var i = 0; i < n && parts.length < 120; i++) parts.push({ x: x, y: y, vx: rnd(-220, 220) * RS, vy: rnd(-260, -40) * RS, l: rnd(0.3, 0.8), m: 0.8, c: col }); }
function arrive(d, v) { var rel = (Math.max(G.speed, 130) - v) * 0.85; return rel > 1 ? (d - DP) / rel : 99; }
function spawnCar() {
var lane = Math.floor(Math.random() * 4), sd = 640 + Math.random() * 60, v = rnd(DF.tv[0], DF.tv[1]), i, c;
var ta = arrive(sd, v), occ = 1 << lane;
for (i = 0; i < cars.length; i++) {
c = cars[i];
if (c.lane === lane && Math.abs(c.d - sd) < 90) return;               // لا تتراكب سيارتان في مسار واحد
if (!c.pass && Math.abs(arrive(c.d, c.v) - ta) < 1.0) occ |= (1 << c.lane); // سيارات تصل في نفس اللحظة تقريباً
}
var n = 0; for (i = 0; i < 4; i++) if (occ & (1 << i)) n++;
if (n > 2) return;                                                       // دائماً يبقى مساران حرّان على الأقل
cars.push({ lane: lane, x: LANES[lane] + rnd(-0.04, 0.04), d: sd, v: v, col: COLORS[Math.floor(Math.random() * COLORS.length)], sp: Math.random() < 0.35, pass: false, min: 9, dead: false });
}
function spawnItem() {
var lane = Math.floor(Math.random() * 4), sd = 640;
for (var i = 0; i < cars.length; i++) if (cars[i].lane === lane && Math.abs(cars[i].d - sd) < 80) return;
items.push({ x: LANES[lane], d: sd, got: false });
}
function setCombo() {
G.combo = Math.min(9, 1 + Math.floor(G.streak / 2));
if (G.combo > G.maxCombo) G.maxCombo = G.combo;
if (G.combo !== G.lastCombo) { G.popT = 0.5; G.lastCombo = G.combo; }
}
function onPass(c) {
var near = c.min < DF.hit + 0.10;
G.streak += near ? 2 : 1; G.comboT = 6; setCombo();
var px = sx(TP, G.px), py = sy(TP) - HW0 * TP * CARW * 1.1;
if (near) {
G.near++; G.score += 250; G.nitro = Math.min(100, G.nitro + 10);
addText('NEAR MISS +250', '#2de2ff', 15, 1.1, px, py, -50); sfx.near();
} else { G.score += 20; sfx.pass(); }
}
function hit(c) {
c.dead = true; G.hearts--; G.streak = 0; G.comboT = 0; setCombo(); G.lastCombo = 1;
G.invul = 1.8; G.shake = 0.6; G.flash = 0.6; G.speed *= 0.42; G.nitroOn = false;
burst(sx(TP, G.px), sy(TP) - 20, 26, '#ffcf5a'); burst(sx(TP, G.px), sy(TP) - 20, 14, '#ff3d9a');
sfx.crash(); try { if (navigator.vibrate) navigator.vibrate(120); } catch (e) {}
if (G.hearts <= 0) endGame();
}
function update(dt) {
var play = mode === 'play';
if (play) {
G.time += dt;
G.nitroOn = inp.nitro && G.nitro > 0 && G.speed > 35;
if (G.nitroOn) { G.nitro = Math.max(0, G.nitro - 30 * dt); } else { G.nitro = Math.min(100, G.nitro + 3.5 * dt); }
var tgt, acc;
if (G.nitroOn) { tgt = DF.vmax + 90; acc = 120; }
else if (inp.brake) { tgt = 15; acc = 150; }
else if (inp.gas) { tgt = DF.vmax; acc = 62; }
else { tgt = DF.cruise; acc = 28; }
if (G.speed < tgt) G.speed = Math.min(tgt, G.speed + acc * dt);
else G.speed = Math.max(tgt, G.speed - (inp.brake ? 150 : Math.max(acc, 42)) * dt);
} else if (mode === 'menu') { G.speed += (78 - G.speed) * Math.min(1, dt * 2); G.nitroOn = false; }
else if (mode === 'count') { G.speed = 0; G.nitroOn = false; }
else if (mode === 'over') { G.speed = Math.max(0, G.speed - 70 * dt); G.nitroOn = false; }
var ws = G.speed * 0.85;
G.dist += ws * dt;
if (play) {
G.meters += G.speed / 3.6 * dt;
G.score += G.speed * dt * 0.022 * G.combo;
if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) { G.streak = 0; setCombo(); } }
if (G.invul > 0) G.invul -= dt;
}
G.ph += dt;
G.curveTimer -= dt;
if (G.curveTimer <= 0) { G.curveT = Math.random() < 0.3 ? 0 : rnd(-1, 1); G.curveTimer = rnd(3, 8); }
G.curve += (G.curveT - G.curve) * Math.min(1, dt * 0.6);
var ts = inp.wheel ? clamp(inp.wheelAng / 95, -1, 1) : ((inp.R ? 1 : 0) - (inp.L ? 1 : 0));
if (mode !== 'play') ts = mode === 'menu' ? Math.sin(G.ph * 0.5) * 0.35 : 0;
G.steer += (ts - G.steer) * Math.min(1, dt * (inp.wheel ? 16 : 9));
if (mode === 'play' || mode === 'menu') {
var sf = Math.min(1, G.speed / 50);
G.px += G.steer * 1.95 * sf * dt;
G.px -= G.curve * 0.30 * (G.speed / 240) * dt;
if (G.px > 0.93) { G.px = 0.93; if (play) G.speed *= 1 - 0.55 * dt; }
if (G.px < -0.93) { G.px = -0.93; if (play) G.speed *= 1 - 0.55 * dt; }
}
G.cam += (G.px * 0.62 - G.cam) * Math.min(1, dt * 6);
G.sky += G.speed * dt * 0.0;
if (G.shake > 0) G.shake = Math.max(0, G.shake - dt);
if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 1.4);
if (G.popT > 0) G.popT -= dt;
if (mode === 'play' || mode === 'menu') {
G.spawnT -= dt;
if (G.spawnT <= 0) { spawnCar(); G.spawnT = (0.5 + Math.random() * 0.5) / DF.dens * (1.12 - G.speed / 600); }
if (play) { G.itemT -= dt; if (G.itemT <= 0) { spawnItem(); G.itemT = rnd(5, 9); } }
}
var i, c;
for (i = cars.length - 1; i >= 0; i--) {
c = cars[i];
c.d -= (G.speed - c.v) * 0.85 * dt;
if (c.d > 760 && G.speed < c.v) { cars.splice(i, 1); continue; }
if (play && !c.dead) {
var dd = Math.abs(c.d - DP);
if (!c.pass && dd < 4.2) {
var dx = Math.abs(c.x - G.px);
if (dx < c.min) c.min = dx;
if (dd < 3.3 && dx < DF.hit && G.invul <= 0) { hit(c); continue; }
}
if (!c.pass && c.d < DP - 4.2) { c.pass = true; onPass(c); }
}
if (c.d < -12 || c.dead && c.d < DP - 3) cars.splice(i, 1);
}
for (i = items.length - 1; i >= 0; i--) {
var it = items[i]; it.d -= G.speed * 0.85 * dt;
if (play && !it.got && Math.abs(it.d - DP) < 3.6 && Math.abs(it.x - G.px) < 0.42) {
it.got = true; G.nitro = Math.min(100, G.nitro + 30); G.score += 100; G.streak += 1; G.comboT = 6; setCombo();
addText('+100 🍁', '#ffcf5a', 16, 1.1, sx(TP, G.px), sy(TP) - HW0 * 0.3, -60); sfx.leaf();
}
if (it.got || it.d < -12) items.splice(i, 1);
}
if (play && G.nitroOn && !G._nOn) sfx.nitro();
G._nOn = G.nitroOn;
for (i = texts.length - 1; i >= 0; i--) { var tx = texts[i]; tx.l -= dt; tx.y += tx.vy * dt * RS; if (tx.l <= 0) texts.splice(i, 1); }
for (i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * RS * dt; if (p.l <= 0) parts.splice(i, 1); }
if (G.nitroOn && parts.length < 100) parts.push({ x: sx(TP, G.px) + rnd(-1, 1) * HW0 * TP * 0.28, y: sy(TP) - 6, vx: rnd(-30, 30), vy: rnd(60, 160) * RS, l: 0.4, m: 0.4, c: '#8fe9ff' });
engineUpdate();
}
function drawLayer(l, par, y) {
var ox = (-G.cam * W * par - G.curve * W * par * 1.1) % l.width;
if (ox > 0) ox -= l.width;
cx.drawImage(l, ox, y); cx.drawImage(l, ox + l.width, y);
}
var list = [];
function render() {
if (!W || !LUT) return;
var shx = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 14 * RS : 0, shy = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 10 * RS : 0;
cx.setTransform(1, 0, 0, 1, 0, 0);
cx.fillStyle = '#0a0220'; cx.fillRect(0, 0, W, H);
cx.save(); cx.translate(shx, shy);
cx.drawImage(skyC, -16, -16, W + 32, hy + 18);
for (var s = 0; s < stars.length; s++) { var st = stars[s]; cx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(G.ph * 1.3 + st.p)); cx.fillStyle = '#fff'; cx.fillRect(st.x, st.y, st.r, st.r); }
cx.globalAlpha = 1;
drawLayer(farC, 0.05, hy - farC.height + 2);
drawLayer(nearC, 0.12, hy - nearC.height + 3);
var hz = cx.createLinearGradient(0, hy - H * 0.05, 0, hy + H * 0.05);
hz.addColorStop(0, 'rgba(255,70,150,0)'); hz.addColorStop(0.5, 'rgba(255,70,150,.55)'); hz.addColorStop(1, 'rgba(255,70,150,0)');
cx.fillStyle = hz; cx.fillRect(-16, hy - H * 0.05, W + 32, H * 0.1);
var y0 = Math.floor(hy), tH = H - hy, dist = G.dist, row;
for (var y = y0; y < H + 2; y++) {
var t = (y - hy) / tH; if (t < 0.003) continue;
var d = K * (1 / t - 1), par = t < 0.05 ? 0 : (Math.floor((d + dist) / 10) & 1), ri = Math.min(LUT.g0.length - 1, y - y0);
var c0 = sx(t, 0), hw = HW0 * t;
cx.fillStyle = par ? LUT.g1[ri] : LUT.g0[ri]; cx.fillRect(-16, y, W + 32, 1);
var rw = hw * 0.09;
cx.fillStyle = par ? '#ff2f8e' : '#f6f4ff'; cx.fillRect(c0 - hw - rw, y, rw, 1); cx.fillRect(c0 + hw, y, rw, 1);
cx.fillStyle = par ? LUT.r1[ri] : LUT.r0[ri]; cx.fillRect(c0 - hw, y, hw * 2, 1);
if (t > 0.03 && (Math.floor((d + dist) / 7) & 1) === 0) {
var lw = Math.max(1, hw * 0.014);
cx.fillStyle = 'rgba(245,242,255,.85)';
cx.fillRect(c0 - hw * 0.5 - lw / 2, y, lw, 1); cx.fillRect(c0 - lw / 2, y, lw, 1); cx.fillRect(c0 + hw * 0.5 - lw / 2, y, lw, 1);
}
}
list.length = 0;
var k, dd, SP = 32, BS = 190;
for (k = 1; k <= 21; k++) {
dd = k * SP - (G.dist % SP); list.push({ d: dd, k: 2, s: -1 });
list.push({ d: dd + SP / 2, k: 2, s: 1 });
}
for (k = 1; k <= 4; k++) { dd = k * BS - (G.dist % BS); list.push({ d: dd, k: 4, i: Math.floor((G.dist + dd) / BS) }); }
var i;
for (i = 0; i < cars.length; i++) list.push({ d: cars[i].d, k: 0, o: cars[i] });
for (i = 0; i < items.length; i++) list.push({ d: items[i].d, k: 1, o: items[i] });
list.push({ d: DP, k: 3 });
list.sort(function (a, b) { return b.d - a.d; });
for (i = 0; i < list.length; i++) {
var o = list[i], tt = tOf(o.d);
if (tt < 0.025 || tt > 1.45) continue;
cx.globalAlpha = clamp(tt * 8, 0, 1);
if (o.k === 0) {
var c = o.o, w = CARW * HW0 * tt;
drawCar(sx(tt, c.x), sy(tt), w, c.col, { spoiler: c.sp });
} else if (o.k === 1) { drawLeaf(tt, o.o.x, Math.sin(G.ph * 4 + o.d)); }
else if (o.k === 2) { drawLamp(tt, o.s * 1.24, o.s < 0 ? '#2de2ff' : '#ff3d9a'); }
else if (o.k === 4) { var bi = BB[o.i % BB.length]; drawBoard(tt, (o.i % 2 ? -1 : 1) * 1.72, bi[0], bi[1]); }
else {
cx.globalAlpha = 1;
var pw = CARW * HW0 * TP, pxx = sx(TP, G.px), pyy = sy(TP);
if (G.invul > 0 && ((G.ph * 14) | 0) % 2 === 0) {  }
else { drawCar(pxx, pyy, pw, '#27d8ea', { spoiler: true, glow: true, lean: G.steer }); if (G.nitroOn) flames(pxx, pyy, pw); }
}
}
cx.globalAlpha = 1;
if (G.speed > 130 || G.nitroOn) {
var vx = sx(0, 0), a = clamp((G.speed - 120) / 180, 0.05, 0.55) + (G.nitroOn ? 0.25 : 0);
cx.strokeStyle = G.nitroOn ? 'rgba(180,240,255,' + a + ')' : 'rgba(255,255,255,' + a * 0.5 + ')'; cx.lineWidth = Math.max(1, RS * 1.2);
cx.beginPath();
for (i = 0; i < 16; i++) {
var ang = rnd(0.12, 3.02), r0 = rnd(H * 0.3, H * 0.7), r1 = r0 + rnd(H * 0.06, H * 0.2);
cx.moveTo(vx + Math.cos(ang) * r0 * 1.2, hy + Math.sin(ang) * r0); cx.lineTo(vx + Math.cos(ang) * r1 * 1.2, hy + Math.sin(ang) * r1);
}
cx.stroke();
}
if (G.nitroOn) {
var vg = cx.createRadialGradient(W / 2, H * 0.6, H * 0.25, W / 2, H * 0.6, H * 0.8);
vg.addColorStop(0, 'rgba(60,160,255,0)'); vg.addColorStop(1, 'rgba(60,160,255,.35)');
cx.fillStyle = vg; cx.fillRect(-16, 0, W + 32, H);
}
for (i = 0; i < parts.length; i++) { var p = parts[i]; cx.globalAlpha = clamp(p.l / p.m, 0, 1); cx.fillStyle = p.c; cx.fillRect(p.x, p.y, 3 * RS * DPR, 3 * RS * DPR); }
cx.globalAlpha = 1;
cx.restore();
if (mode === 'play' && G.combo > 1) {
var pop = G.popT > 0 ? 1 + G.popT * 0.7 : 1, fs = Math.floor(H * 0.052 * pop);
cx.save(); cx.translate(W / 2, hy * 0.5); cx.font = '900 ' + fs + 'px system-ui,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
cx.shadowColor = 'rgba(255,170,40,.9)'; cx.shadowBlur = 14 * RS * DPR; cx.fillStyle = '#ffd24a'; cx.fillText('COMBO x' + G.combo, 0, 0); cx.restore();
}
for (i = 0; i < texts.length; i++) {
var tx = texts[i]; cx.globalAlpha = clamp(tx.l / tx.m * 1.6, 0, 1);
cx.font = '900 ' + Math.floor(tx.s * RS * DPR) + 'px system-ui,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
cx.shadowColor = tx.c; cx.shadowBlur = 10 * RS * DPR; cx.fillStyle = tx.c; cx.fillText(tx.t, tx.x, tx.y); cx.shadowBlur = 0;
}
cx.globalAlpha = 1;
if (G.flash > 0) { cx.fillStyle = 'rgba(255,30,90,' + (G.flash * 0.55) + ')'; cx.fillRect(0, 0, W, H); }
}
var hv = {};
function setT(id, v) { if (hv[id] !== v) { hv[id] = v; $(id).textContent = v; } }
function hud() {
setT('score', String(Math.floor(G.score)));
setT('kmh', String(Math.round(G.speed)));
var nf = Math.round(G.nitro);
if (hv.nf !== nf) { hv.nf = nf; $('nfill').style.transform = 'scaleX(' + (nf / 100) + ')'; $('nitro').style.setProperty('--p', nf + '%'); }
var cf = G.comboT > 0 ? Math.round(G.comboT / 6 * 20) : 0;
if (hv.cf !== cf) { hv.cf = cf; $('cfill').style.transform = 'scaleX(' + (cf / 20) + ')'; }
if (hv.h !== G.hearts) { hv.h = G.hearts; var sp = $('hearts').children; for (var i = 0; i < 3; i++) sp[i].className = i < G.hearts ? '' : 'off'; }
var sec = Math.floor(G.time), cl = ('0' + Math.floor(sec / 60)).slice(-2) + ':' + ('0' + sec % 60).slice(-2);
setT('clk', cl);
var nOn = G.nitroOn ? 1 : 0; if (hv.no !== nOn) { hv.no = nOn; $('nitro').classList.toggle('on', !!nOn); }
}
function show(id, on) { $(id).classList.toggle('hide', !on); }
function toMenu() { mode = 'menu'; resetGame(); G.speed = 78; show('menu', true); show('over', false); show('cd', false); hv = {}; }
function startCount() {
initAudio(); resetGame(); mode = 'count'; show('menu', false); show('over', false); show('cd', true); hv = {};
var n = 3, b = $('cdn');
(function tick() {
if (mode !== 'count') return;
b.textContent = n > 0 ? String(n) : 'GO!'; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
sfx.beep(n === 0);
if (n === 0) { mode = 'play'; G.speed = DF.cruise; setTimeout(function () { show('cd', false); }, 700); return; }
n--; setTimeout(tick, 900);
})();
}
function endGame() {
mode = 'over'; sfx.over();
var sc = Math.floor(G.score), rec = sc > best;
if (rec) { best = sc; try { localStorage.setItem('kyrillos_rush_best', String(best)); } catch (e) {} }
$('oScore').textContent = String(sc); $('oBest').textContent = String(best);
$('oDist').textContent = (G.meters / 1000).toFixed(2) + ' km'; $('oCombo').textContent = 'x' + G.maxCombo; $('oNear').textContent = String(G.near);
$('oRec').style.display = rec && sc > 0 ? 'inline-block' : 'none';
setTimeout(function () { if (mode === 'over') show('over', true); }, 900);
}
function hold(el, on, off) {
var down = function (e) { e.preventDefault(); el.classList.add('dn'); try { el.setPointerCapture(e.pointerId); } catch (x) {} on(); initAudio(); };
var up = function (e) { e.preventDefault(); el.classList.remove('dn'); off(); };
el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}
hold($('gas'), function () { inp.gas = true; }, function () { inp.gas = false; });
hold($('brake'), function () { inp.brake = true; }, function () { inp.brake = false; });
hold($('nitro'), function () { inp.nitro = true; }, function () { inp.nitro = false; });
hold($('bL'), function () { inp.L = true; }, function () { inp.L = false; });
hold($('bR'), function () { inp.R = true; }, function () { inp.R = false; });
(function wheelInit() {
var w = $('wheel'), cxp = 0, cyp = 0, last = 0, pid = -1;
function ang(e) { return Math.atan2(e.clientY - cyp, e.clientX - cxp) * 180 / Math.PI; }
w.addEventListener('pointerdown', function (e) {
e.preventDefault(); var r = w.getBoundingClientRect(); cxp = r.left + r.width / 2; cyp = r.top + r.height / 2;
pid = e.pointerId; try { w.setPointerCapture(pid); } catch (x) {} inp.held = true; last = ang(e); initAudio();
});
w.addEventListener('pointermove', function (e) {
if (!inp.held || e.pointerId !== pid) return; e.preventDefault();
var a = ang(e), d = a - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = a;
inp.wheelAng = clamp(inp.wheelAng + d * 1.15, -115, 115);
});
var rel = function (e) { if (e.pointerId !== pid) return; inp.held = false; pid = -1; };
w.addEventListener('pointerup', rel); w.addEventListener('pointercancel', rel);
})();
function applyMode() {
$('steer').classList.toggle('arr', !inp.wheel); $('modeBtn').textContent = inp.wheel ? '⇄ أزرار' : '⇄ مقود';
inp.L = inp.R = false; inp.wheelAng = 0;
try { localStorage.setItem('kyrillos_rush_wheel', inp.wheel ? '1' : '0'); } catch (e) {}
}
$('modeBtn').addEventListener('click', function () { inp.wheel = !inp.wheel; applyMode(); });
$('snd').addEventListener('click', function () {
soundOn = !soundOn; $('snd').textContent = soundOn ? '🔊' : '🔇'; initAudio();
try { if (mg) mg.gain.setTargetAtTime(soundOn ? 0.55 : 0, AC.currentTime, 0.03); } catch (e) {}
});
$('seg').addEventListener('click', function (e) {
var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
diffKey = b.getAttribute('data-d'); DF = DIFFS[diffKey];
var bs = $('seg').children; for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i] === b);
});
$('go').addEventListener('click', startCount);
$('again').addEventListener('click', startCount);
$('toMenu').addEventListener('click', toMenu);
document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
var KEYS = { ArrowLeft: 'L', a: 'L', A: 'L', ArrowRight: 'R', d: 'R', D: 'R', ArrowUp: 'gas', w: 'gas', W: 'gas', ArrowDown: 'brake', s: 'brake', S: 'brake', ' ': 'nitro', Shift: 'nitro' };
window.addEventListener('keydown', function (e) { var k = KEYS[e.key]; if (k) { if ((k === 'L' || k === 'R') && inp.wheel) { inp.wheel = false; applyMode(); } inp[k] = true; e.preventDefault(); } });
window.addEventListener('keyup', function (e) { var k = KEYS[e.key]; if (k) { inp[k] = false; e.preventDefault(); } });
document.addEventListener('visibilitychange', function () { try { if (AC) { if (document.hidden) AC.suspend(); else AC.resume(); } } catch (e) {} });
var last = 0, acc = 0, nf = 0;
function frame(ts) {
requestAnimationFrame(frame);
var dt = clamp((ts - last) / 1000, 0.001, 0.05); if (!last) dt = 0.016; last = ts;
if (stage.clientWidth !== lastCW || stage.clientHeight !== lastCH) resize();
if (!inp.held && inp.wheel) inp.wheelAng *= Math.pow(0.0009, dt);
$('wheel').style.transform = 'rotate(' + inp.wheelAng.toFixed(1) + 'deg)';
update(dt); render(); hud();
acc += dt; nf++;
if (nf >= 50) { var avg = acc / nf; acc = 0; nf = 0; if (avg > 0.028 && RS > 0.62) { RS = Math.max(0.62, RS * 0.85); resize(); } }
}
DF = DIFFS.med; resetGame(); G.speed = 78; applyMode(); resize();
requestAnimationFrame(frame);
})();
</script>
</body>
</html>`

// ═════════ بناء الرسالة ═════════

// بدائل اتصال المحتوى: نافذة سفلية (افتراضي) أو داخل الفقاعة (احتياطي)
const htmlPrimitive = () => ({
   __typename: 'GenAIaeacdsnwHtmlPrimitive',
   payload: HTML,
   url: 'https://nixel.dev',
   trusted_sources: ['nixel.dev']
})

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64')

// نافذة سفلية: نص قصير داخل الفقاعة + embedded_screens يفتح اللعبة في Sheet بتبويب واحد
const buildSheetData = () => b64({
   response_id: crypto.randomUUID(),
   sections: [
      {
         view_model: {
            primitive: { text: INTRO, __typename: 'GenAIMarkdownTextUXPrimitive' },
            __typename: 'GenAISingleLayoutViewModel'
         }
      }
   ],
   embedded_screens: [
      {
         title: 'العب الآن 🏁',
         content: [
            {
               __typename: 'FOAIDNixelButtonSheets',
               tabs: [
                  {
                     id: 'tab_0',
                     tab_header: 'RUSH 🏁',
                     sections: [
                        {
                           __typename: 'GenAIUnifiedResponseSection',
                           view_model: {
                              __typename: 'GenAISingleLayoutViewModel',
                              primitive: htmlPrimitive()
                           }
                        }
                     ],
                     step_entries: []
                  }
               ]
            }
         ]
      }
   ]
})

// داخل الفقاعة (الطريقة القديمة)
const buildInlineData = () => b64({
   response_id: crypto.randomUUID(),
   sections: [
      {
         view_model: {
            primitive: htmlPrimitive(),
            __typename: 'GenAISingleLayoutViewModel'
         }
      }
   ]
})

// الغلاف المشترك (botForwardedMessage → richResponseMessage)
const sendRich = (conn, chat, data, text) => conn.relayMessage(
   chat,
   {
      messageContextInfo: {
         deviceListMetadata: {},
         deviceListMetadataVersion: 2,
         botMetadata: {
            messageDisclaimerText: '',
            botResponseId: crypto.randomUUID(),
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
               submessages: [{ messageType: 2, messageText: text }],
               unifiedResponse: { data },
               contextInfo: {
                  forwardingScore: 1,
                  isForwarded: true,
                  forwardedAiBotMessageInfo: { botJid: BOT_JID },
                  forwardOrigin: 4
               }
            }
         }
      }
   },
   {}
)

let handler = async (m, { conn, text }) => {
   // الافتراضي: اللعبة تظهر مباشرة داخل الفقاعة (بدون زر فتح). «.سباق نافذة» = نافذة سفلية كاملة
   const sheet = /(نافذة|شيت|sheet|window)/i.test(text || '')
   try {
      if (sheet) return await sendRich(conn, m.chat, buildSheetData(), INTRO)
      return await sendRich(conn, m.chat, buildInlineData(), '🏁 *KYRILLOS-MD RUSH*')
   } catch (e) {
      console.error('🏁 Error sending rush game:', e)
      return m.reply('❌ تعذّر إرسال اللعبة. جرّب: `.سباق نافذة`')
   }
}

handler.help = ['سباق', 'race', 'سيارات']
handler.tags = ['العاب']
handler.command = /^(سباق|race|سيارات|لعبة_سباق|دريفت)$/i

export default handler
