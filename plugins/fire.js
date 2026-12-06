/* ═══════════════════════════════════════════════════════════
   🔥 KYRILLOS-MD — لعبة FIRE (قتال الوحوش بالنار)
   📁 /home/container/plugins/games/fire.js
   🎮 الأمر: .fire | .فاير
   ✅ شخصية تطلق كرات نار | وحوش تتحرك (أخضر/أحمر/خفاش/زعيم)
   ✅ مراحل متصاعدة + زعيم كل 5 مراحل | صوت وموسيقى | إيقاف مؤقت
   ✅ تصميم مضغوط للهاتف داخل واتساب | أزرار: ◀ ▶ ⏸ ⬆ 🔥
   ═══════════════════════════════════════════════════════════ */

import { Buffer } from 'buffer';

const BRAND = {
  botName:     'KYRILLOS-MD',
  channelLink: (global.channel || '')
};

const HTML_PAGE = String.raw`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>FIRE</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}
body{background:#0a0614;color:#fff;font-family:sans-serif;display:flex;justify-content:center;padding:6px;overflow:hidden;min-height:100vh}
.card{width:100%;max-width:360px;background:linear-gradient(#1a0f33,#120a24);border:1px solid #3a2570;border-radius:14px;padding:8px;display:flex;flex-direction:column;gap:7px;box-shadow:0 4px 18px rgba(0,0,0,.6)}
.head{display:flex;justify-content:space-between;align-items:center;font-weight:bold;font-size:13px;color:#ffd21f}
.head span{font-size:10px;color:#a898d8}
.stage{position:relative;border-radius:8px;overflow:hidden;background:#000;touch-action:none}
canvas{display:block;width:100%;height:auto}
.ov{position:absolute;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:rgba(6,3,16,.82);text-align:center;padding:10px}
.hidden{display:none}
.ov h1{font-size:32px;color:#ff8a1f;letter-spacing:2px;text-shadow:0 0 14px rgba(255,120,20,.7)}
.ov h2{font-size:20px;color:#ff5252}
.ov p{font-size:11px;color:#cfc4f0;line-height:1.6}
.ov .big{font-size:22px;color:#ffd21f;font-weight:bold}
.mb{min-width:150px;padding:10px 16px;border:none;border-radius:10px;font-weight:bold;font-size:13px;color:#fff;background:linear-gradient(#5a3fb0,#3a2480);touch-action:manipulation}
.mb.go{background:linear-gradient(#ff8a1f,#d94a00)}
.pad{display:flex;justify-content:space-between;align-items:center;direction:ltr;gap:6px}
.grp{display:flex;gap:6px}
.pb{width:58px;height:54px;border:none;border-radius:14px;font-size:20px;color:#fff;background:linear-gradient(#35508a,#1f3160);box-shadow:0 3px 0 #0e1a38;touch-action:none}
.pb.d{transform:translateY(2px);box-shadow:0 1px 0 #0e1a38;filter:brightness(1.25)}
.pb.up{background:linear-gradient(#2f9e5b,#17673a);box-shadow:0 3px 0 #0b3a20}
.pb.fire{background:linear-gradient(#ff8a1f,#d94a00);box-shadow:0 3px 0 #7a2600;width:70px}
.pb.mid{width:44px;height:40px;font-size:15px;background:linear-gradient(#444a5e,#2a2e3e);box-shadow:0 2px 0 #14161f}
.foot{text-align:center;font-size:9px;color:#7f74a8}
.foot a{color:#9fe6ff;text-decoration:none;font-weight:bold}
</style>
</head>
<body>
<div class="card">
  <div class="head"><div>🔥 FIRE • KYRILLOS</div><span>قتال الوحوش</span></div>
  <div class="stage">
    <canvas id="c" width="800" height="600"></canvas>
    <div class="ov" id="ovStart">
      <h1>🔥 FIRE</h1>
      <p>أطلق كرات النار على الوحوش<br>اجتز المراحل واهزم الزعيم</p>
      <p>◀ ▶ حركة • ⬆ قفز • 🔥 إطلاق</p>
      <p>🏆 BEST <span id="best0">0</span></p>
      <button class="mb go" id="bStart">▶ ابدأ</button>
    </div>
    <div class="ov hidden" id="ovPause">
      <h2 style="color:#fff">PAUSED</h2>
      <button class="mb go" id="bResume">RESUME</button>
      <button class="mb" id="bMusic">MUSIC: ON</button>
      <button class="mb" id="bRestart">RESTART</button>
    </div>
    <div class="ov hidden" id="ovOver">
      <h2>💀 GAME OVER</h2>
      <p class="big">SCORE <span id="fScore">0</span></p>
      <p>LEVEL <span id="fLevel">1</span> • BEST <span id="fBest">0</span></p>
      <button class="mb go" id="bOver">🔄 إعادة</button>
    </div>
  </div>
  <div class="pad">
    <div class="grp"><button class="pb" id="bL">◀</button><button class="pb" id="bR">▶</button></div>
    <button class="pb mid" id="bP">⏸</button>
    <div class="grp"><button class="pb up" id="bU">⬆</button><button class="pb fire" id="bF">🔥</button></div>
  </div>
  <div class="foot">👑 KYRILLOS-MD • <a href="__CHANNEL__" target="_blank">القناة</a></div>
</div>
<script>
(function(){
var S=2,W=400,H=300,GY=250;
var cv=document.getElementById('c');cv.width=W*S;cv.height=H*S;
var cx=cv.getContext('2d');
var rnd=Math.random;
function rr(a,b){return a+rnd()*(b-a);}
function cl(v,a,b){return v<a?a:(v>b?b:v);}
function mk(w,h){var c=document.createElement('canvas');c.width=Math.ceil(w*S);c.height=Math.ceil(h*S);var x=c.getContext('2d');x.scale(S,S);return{c:c,x:x,w:w,h:h};}

/* ============ الخلفية (تُرسم مرة واحدة) ============ */
var BG={},STARS=[];
function ridge(w,hh,base,c1,c2,steps,amp){
  var o=mk(w,hh),x=o.x,pts=[],i;
  for(i=0;i<=steps;i++){pts.push([i*w/steps,base-rr(0.25,1)*amp*(i%2?0.7:1)]);}
  var g=x.createLinearGradient(0,0,0,hh);g.addColorStop(0,c2);g.addColorStop(1,c1);
  x.fillStyle=g;x.beginPath();x.moveTo(0,hh);
  for(i=0;i<pts.length;i++)x.lineTo(pts[i][0],pts[i][1]);
  x.lineTo(w,hh);x.closePath();x.fill();
  x.strokeStyle='rgba(190,150,255,0.28)';x.lineWidth=1;x.beginPath();
  for(i=0;i<pts.length;i++){if(i==0)x.moveTo(pts[i][0],pts[i][1]);else x.lineTo(pts[i][0],pts[i][1]);}
  x.stroke();
  return o;
}
function dragon(){
  var o=mk(W+60,150),x=o.x,i,pts=[];
  x.globalAlpha=0.92;
  for(i=0;i<=15;i++){var t=i/15;pts.push([130+t*255,92-Math.sin(t*3.0)*22+t*18]);}
  for(i=1;i<pts.length;i++){
    var px=pts[i][0],py=pts[i][1],hh=34-i*0.9;
    x.fillStyle='#bdb3cf';x.beginPath();x.moveTo(px-6,py);x.quadraticCurveTo(px+4,py-hh-6,px+24,py-hh+8);x.quadraticCurveTo(px+8,py-hh+10,px+5,py);x.closePath();x.fill();
    x.fillStyle='#8f84a6';x.beginPath();x.moveTo(px+5,py);x.quadraticCurveTo(px+8,py-hh+10,px+24,py-hh+8);x.lineTo(px+10,py+2);x.closePath();x.fill();
  }
  x.strokeStyle='#d3cae2';x.lineWidth=7;x.lineCap='round';x.beginPath();
  for(i=0;i<pts.length;i++){if(i==0)x.moveTo(pts[i][0],pts[i][1]);else x.lineTo(pts[i][0],pts[i][1]);}
  x.stroke();
  x.fillStyle='#e8e1f2';
  for(i=0;i<pts.length;i++){x.beginPath();x.ellipse(pts[i][0],pts[i][1],5,6,0,0,6.3);x.fill();}
  x.fillStyle='#cdc4dc';
  x.beginPath();x.moveTo(16,96);x.quadraticCurveTo(10,52,60,34);x.quadraticCurveTo(118,22,150,66);x.quadraticCurveTo(160,86,128,98);x.lineTo(96,102);x.lineTo(70,114);x.lineTo(40,110);x.closePath();x.fill();
  x.fillStyle='#e3dbee';
  x.beginPath();x.moveTo(66,38);x.lineTo(50,4);x.lineTo(92,32);x.closePath();x.fill();
  x.beginPath();x.moveTo(98,30);x.lineTo(104,-2);x.lineTo(126,36);x.closePath();x.fill();
  x.fillStyle='#1a0f33';x.beginPath();x.ellipse(82,66,15,13,0,0,6.3);x.fill();
  x.fillStyle='rgba(170,90,255,0.85)';x.beginPath();x.arc(84,68,3,0,6.3);x.fill();
  x.fillStyle='#f1ecf7';
  for(i=0;i<6;i++){x.beginPath();x.moveTo(30+i*14,108-i*2);x.lineTo(35+i*14,121-i*2);x.lineTo(40+i*14,108-i*2);x.closePath();x.fill();}
  return o;
}
function castle(){
  var o=mk(90,70),x=o.x,i;
  x.fillStyle='#0e0720';
  x.fillRect(10,30,70,40);x.fillRect(4,14,20,56);x.fillRect(66,20,20,50);
  for(i=0;i<4;i++){x.fillRect(4+i*6,10,4,6);}
  for(i=0;i<4;i++){x.fillRect(66+i*6,16,4,6);}
  x.beginPath();x.moveTo(45,0);x.lineTo(30,30);x.lineTo(60,30);x.closePath();x.fill();
  x.fillStyle='#ffcf5a';
  x.fillRect(12,26,4,6);x.fillRect(72,34,4,6);x.fillRect(42,40,5,8);x.fillRect(28,48,4,6);
  return o;
}
function ground(){
  var o=mk(64,H-GY),x=o.x,r,c,bw=16,bh=12;
  x.fillStyle='#2b4a74';x.fillRect(0,0,64,H-GY);
  for(r=0;r<5;r++){
    for(c=-1;c<5;c++){
      var ox=(r%2?8:0)+c*bw;
      var sh=Math.floor(rr(-10,10));
      x.fillStyle='rgb('+(48+sh)+','+(86+sh)+','+(130+sh)+')';
      x.fillRect(ox+1,r*bh+1,bw-2,bh-2);
      x.fillStyle='rgba(150,200,255,0.18)';x.fillRect(ox+1,r*bh+1,bw-2,2);
    }
  }
  x.fillStyle='#6f9ccb';x.fillRect(0,0,64,2);
  x.fillStyle='rgba(10,18,40,0.35)';x.fillRect(0,2,64,3);
  return o;
}
function buildBG(){
  var i,g,o,x;
  o=mk(W,H);x=o.x;g=x.createLinearGradient(0,0,0,GY);
  g.addColorStop(0,'#12082b');g.addColorStop(0.55,'#2e1560');g.addColorStop(1,'#6b3f9e');
  x.fillStyle=g;x.fillRect(0,0,W,H);
  for(i=0;i<80;i++){x.fillStyle='rgba(255,255,255,'+rr(0.25,0.9).toFixed(2)+')';var sz=rnd()<0.2?1.6:1;x.fillRect(rnd()*W,rnd()*GY*0.75,sz,sz);}
  BG.sky=o;
  for(i=0;i<14;i++)STARS.push({x:rnd()*W,y:rnd()*GY*0.6,p:rnd()*6});
  o=mk(120,120);x=o.x;
  g=x.createRadialGradient(60,60,18,60,60,60);g.addColorStop(0,'rgba(215,195,255,0.6)');g.addColorStop(1,'rgba(215,195,255,0)');
  x.fillStyle=g;x.fillRect(0,0,120,120);
  g=x.createRadialGradient(54,54,4,60,60,33);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#c8b2f5');
  x.fillStyle=g;x.beginPath();x.arc(60,60,33,0,6.3);x.fill();
  x.fillStyle='rgba(140,110,200,0.3)';
  x.beginPath();x.arc(48,52,7,0,6.3);x.fill();x.beginPath();x.arc(70,66,9,0,6.3);x.fill();x.beginPath();x.arc(62,44,4,0,6.3);x.fill();
  BG.moon=o;
  BG.dragon=dragon();
  BG.far=ridge(W+80,150,150,'#241250','#4b2b88',14,112);
  BG.mid=ridge(W+80,100,100,'#170b36','#32195f',18,72);
  BG.castle=castle();
  BG.tile=ground();
  g=cx.createLinearGradient(0,GY-60,0,GY);g.addColorStop(0,'rgba(130,90,200,0)');g.addColorStop(1,'rgba(130,90,200,0.3)');
  BG.fog=g;
  o=mk(28,28);x=o.x;g=x.createRadialGradient(14,14,0,14,14,14);
  g.addColorStop(0,'#ffffff');g.addColorStop(0.25,'#ffe27a');g.addColorStop(0.55,'#ff8a1f');g.addColorStop(1,'rgba(255,60,0,0)');
  x.fillStyle=g;x.fillRect(0,0,28,28);BG.fb=o;
  o=mk(28,28);x=o.x;g=x.createRadialGradient(14,14,0,14,14,14);
  g.addColorStop(0,'#ffffff');g.addColorStop(0.3,'#d070ff');g.addColorStop(1,'rgba(160,40,255,0)');
  x.fillStyle=g;x.fillRect(0,0,28,28);BG.orb=o;
}

/* ============ الصوت ============ */
var AC=null,MG=null,SG=null,NB=null,musicOn=true,seq=null,nt=0,stp=0,lastEmpty=0;
function unlock(){
  if(!AC){
    try{
      AC=new (window.AudioContext||window.webkitAudioContext)();
      MG=AC.createGain();MG.gain.value=0.5;MG.connect(AC.destination);
      SG=AC.createGain();SG.gain.value=0.6;SG.connect(AC.destination);
      NB=AC.createBuffer(1,Math.floor(AC.sampleRate*0.5),AC.sampleRate);
      var d=NB.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    }catch(e){AC=null;}
  }
  if(AC&&AC.state=='suspended')AC.resume();
}
function osc(type,f1,f2,t,dur,vol,dest){
  var o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f1,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);
  o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+0.03);
}
function noise(t,dur,vol,dest,ft,fr){
  var s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();
  s.buffer=NB;f.type=ft;f.frequency.value=fr;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);
  s.connect(f);f.connect(g);g.connect(dest);s.start(t);s.stop(t+dur+0.03);
}
function sfx(k){
  if(!AC)return;var t=AC.currentTime;
  try{
    if(k=='fire'){osc('sawtooth',900,180,t,0.16,0.18,SG);noise(t,0.08,0.1,SG,'highpass',2500);}
    else if(k=='hit'){osc('square',240,80,t,0.09,0.14,SG);}
    else if(k=='kill'){noise(t,0.22,0.3,SG,'lowpass',900);osc('sine',320,50,t,0.28,0.3,SG);}
    else if(k=='jump'){osc('sine',280,640,t,0.14,0.16,SG);}
    else if(k=='hurt'){osc('sawtooth',200,55,t,0.28,0.28,SG);noise(t,0.15,0.15,SG,'lowpass',700);}
    else if(k=='pick'){osc('triangle',660,0,t,0.07,0.18,SG);osc('triangle',990,0,t+0.07,0.1,0.18,SG);}
    else if(k=='lvl'){var n=[523,659,784,1047],i;for(i=0;i<4;i++)osc('square',n[i],0,t+i*0.09,0.16,0.14,SG);}
    else if(k=='empty'){osc('square',130,90,t,0.05,0.1,SG);}
    else if(k=='boss'){osc('sawtooth',90,40,t,0.7,0.3,SG);noise(t,0.5,0.25,SG,'lowpass',500);}
    else if(k=='over'){var m=[392,330,262,196],j;for(j=0;j<4;j++)osc('sawtooth',m[j],0,t+j*0.2,0.3,0.18,SG);}
  }catch(e){}
}
var BASS=[55,0,55,0,55,0,65.41,0,43.65,0,43.65,0,43.65,0,51.91,0,49,0,49,0,49,0,61.74,0,41.2,0,41.2,0,41.2,0,49,0];
var LEAD=[440,0,523,0,659,0,523,0,349,0,440,0,523,0,440,0,392,0,494,0,587,0,494,0,330,0,415,0,494,0,415,0];
function playStep(s,t){
  var b=BASS[s],l=LEAD[s];
  if(b)osc('sawtooth',b,0,t,0.2,0.15,MG);
  if(l)osc('triangle',l,0,t,0.22,0.08,MG);
  if(s%8==0)osc('sine',150,45,t,0.16,0.5,MG);
  if(s%16==8)noise(t,0.12,0.16,MG,'highpass',1800);
  if(s%2==1)noise(t,0.03,0.05,MG,'highpass',6000);
}
function musicStart(){
  musicStop();
  if(!AC||!musicOn)return;
  nt=AC.currentTime+0.06;stp=0;
  seq=setInterval(function(){
    var sd=60/(108+Math.min(L,10)*4)/4;
    while(nt<AC.currentTime+0.15){playStep(stp,nt);nt+=sd;stp=(stp+1)%32;}
  },40);
}
function musicStop(){if(seq){clearInterval(seq);seq=null;}}

/* ============ الحالة ============ */
var state='menu',T=0,L=1,score=0,kills=0,need=5,spawned=0,spT=0,bannerT=0,bannerTxt='',bannerSub='',shake=0,best=0,overT=0,clearT=0,clearOn=false,boss=false;
try{best=parseInt(localStorage.getItem('fire_best')||'0',10)||0;}catch(e){}
var P={x:70,y:GY,vx:0,vy:0,face:1,hp:100,en:100,atk:1,inv:0,run:0,shoot:0,ground:true,dead:false};
var FB=[],EN=[],EB=[],PA=[],FT=[],PK=[];
var inp={l:false,r:false,f:false,jq:false};

function $(id){return document.getElementById(id);}
function show(id,v){$(id).className=v?'ov':'ov hidden';}

function startLevel(n){
  L=n;kills=0;spawned=0;boss=(n%5==0);need=boss?6:Math.min(4+2*n,30);
  spT=1.4;bannerT=2.3;clearT=0;clearOn=false;
  bannerTxt=boss?'BOSS!':'LEVEL '+n;bannerSub=boss?'الزعيم قادم':'المرحلة '+n;
  if(boss)sfx('boss');
}
function newGame(){
  P={x:70,y:GY,vx:0,vy:0,face:1,hp:100,en:100,atk:1,inv:0,run:0,shoot:0,ground:true,dead:false};
  FB=[];EN=[];EB=[];PA=[];FT=[];PK=[];score=0;shake=0;
  startLevel(1);state='play';
  show('ovStart',false);show('ovPause',false);show('ovOver',false);
  unlock();musicStart();
}
function pauseGame(){
  if(state!='play')return;state='pause';musicStop();
  inp.l=inp.r=inp.f=false;show('ovPause',true);
}
function resumeGame(){
  if(state!='pause')return;state='play';show('ovPause',false);unlock();musicStart();
}
function endGame(){
  state='over';musicStop();
  if(score>best){best=score;try{localStorage.setItem('fire_best',String(best));}catch(e){}}
  $('fScore').textContent=String(score);$('fLevel').textContent=String(L);$('fBest').textContent=String(best);
  show('ovOver',true);
}

/* ============ الكيانات ============ */
function burst(x,y,n,col,sp){
  for(var i=0;i<n;i++){var a=rnd()*6.28,v=rr(30,sp||110);PA.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,life:rr(0.3,0.7),max:0.7,col:col,s:rr(1.5,3.2)});}
}
function ftext(x,y,t,col){FT.push({x:x,y:y,t:t,life:0.85,col:col});}
function spawn(){
  var side=rnd()<0.5?-1:1,x=side<0?-26:W+26,r=rnd(),t='g',sc=1+0.1*(L-1),sp=1+0.04*(L-1);
  var rb=L>=3?0.2:0,rd=L>=2?Math.min(0.5,0.15+L*0.04):0;
  if(boss&&spawned==0)t='boss';else if(r<rb)t='b';else if(r<rb+rd)t='r';
  var e={t:t,x:x,y:GY,vy:0,dir:side<0?1:-1,flash:0,kb:0,ph:rnd()*6,hopT:rr(0.4,1.4),dash:rr(1,2.5),dashT:0,shT:2};
  if(t=='g'){e.w=26;e.h=30;e.mhp=Math.round(60*sc);e.sp=38*sp;e.dmg=10;e.pts=10;e.col='#2fbf2f';}
  else if(t=='r'){e.w=28;e.h=32;e.mhp=Math.round(90*sc);e.sp=62*sp;e.dmg=14;e.pts=20;e.col='#e02a2a';}
  else if(t=='b'){e.w=26;e.h=18;e.mhp=Math.round(40*sc);e.sp=70*sp;e.dmg=10;e.pts=15;e.col='#7a3fd0';e.y=GY-50;}
  else {e.w=58;e.h=64;e.mhp=450+L*40;e.sp=26;e.dmg=20;e.pts=200;e.col='#8a1c3c';}
  e.hp=e.mhp;EN.push(e);spawned++;
}
function bossShoot(e){
  var n=L>=10?3:(L>=5?2:1),i;
  for(i=0;i<n;i++){
    var dx=P.x-e.x,dy=(P.y-22)-(e.y-e.h*0.6),d=Math.sqrt(dx*dx+dy*dy)||1,a=Math.atan2(dy,dx)+(i-(n-1)/2)*0.25;
    EB.push({x:e.x,y:e.y-e.h*0.6,vx:Math.cos(a)*120,vy:Math.sin(a)*120,life:4});
  }
  sfx('hit');
}
function killE(e){
  e.dead=true;kills++;score+=e.pts;
  burst(e.x,e.y-e.h/2,e.t=='boss'?40:16,e.col,e.t=='boss'?200:130);
  sfx('kill');shake=Math.max(shake,e.t=='boss'?0.6:0.12);
  if(rnd()<0.16||e.t=='boss')PK.push({x:e.x,y:e.y-14,k:'h',life:9,ph:0});
  if(rnd()<0.28)PK.push({x:e.x+8,y:e.y-14,k:'e',life:9,ph:1});
  ftext(e.x,e.y-e.h-12,'+'+e.pts,'#7dffb0');
}
function hitE(e,dmg){
  e.hp-=dmg;e.flash=0.1;
  e.kb=P.face*(e.t=='boss'?15:70);
  ftext(e.x+rr(-6,6),e.y-e.h-4,'-'+dmg,'#ffd23f');
  burst(e.x,e.y-e.h/2,4,'#ffb340',80);sfx('hit');
  if(e.hp<=0&&!e.dead)killE(e);
}
function hurtP(d,from){
  if(P.inv>0||P.dead)return;
  P.hp-=d;P.inv=1;shake=0.35;sfx('hurt');
  P.vx=(P.x<from?-1:1)*170;P.vy=-150;P.ground=false;
  ftext(P.x,P.y-50,'-'+d,'#ff6060');burst(P.x,P.y-22,10,'#ff3b3b',120);
  if(P.hp<=0){P.hp=0;P.dead=true;overT=1.3;sfx('over');musicStop();}
}
function tryFire(){
  if(P.dead)return;
  if(P.atk>=1&&P.en>=6){
    if(!inp.l&&!inp.r&&EN.length){
      var nr=EN[0],i;for(i=1;i<EN.length;i++){if(Math.abs(EN[i].x-P.x)<Math.abs(nr.x-P.x))nr=EN[i];}
      P.face=nr.x>=P.x?1:-1;
    }
    FB.push({x:P.x+P.face*16,y:P.y-26,vx:P.face*330,dmg:45+(L-1)*2,life:1.6,tr:[]});
    P.en-=6;P.atk=0;P.shoot=0.2;sfx('fire');
    burst(P.x+P.face*18,P.y-26,3,'#ffb340',60);
  }else if(P.en<6&&T-lastEmpty>0.35){lastEmpty=T;sfx('empty');}
}

/* ============ التحديث ============ */
function updE(e,dt){
  e.ph+=dt*(e.t=='r'?12:8);
  if(e.flash>0)e.flash-=dt;
  if(e.kb){e.x+=e.kb*dt;e.kb*=Math.pow(0.02,dt);if(Math.abs(e.kb)<4)e.kb=0;}
  var dir=P.x>e.x?1:-1;e.dir=dir;
  if(e.t=='b'){
    e.x+=dir*e.sp*dt*(Math.abs(P.x-e.x)<14?0.2:1);
    var ty=GY-14-(Math.sin(e.ph*0.45)*0.5+0.5)*56;
    e.y+=(ty-e.y)*Math.min(1,dt*3);
  }else{
    var sp=e.sp;
    if(e.t=='r'){e.dash-=dt;if(e.dash<0){e.dash=rr(1.5,3);e.dashT=0.45;}if(e.dashT>0){e.dashT-=dt;sp*=2.2;}}
    if(e.t=='boss'){e.shT-=dt;if(e.shT<0){e.shT=Math.max(0.9,rr(1.6,2.4)-L*0.04);bossShoot(e);}}
    e.x+=dir*sp*dt*(Math.abs(P.x-e.x)<10?0:1);
    e.hopT-=dt;if(e.hopT<0&&e.y>=GY){e.hopT=rr(0.8,1.8);e.vy=-(e.t=='boss'?120:150);}
    e.vy+=700*dt;e.y+=e.vy*dt;if(e.y>GY){e.y=GY;e.vy=0;}
  }
  e.x=cl(e.x,-40,W+40);
}
function update(dt){
  var i,j,e,f;
  if(bannerT>0)bannerT-=dt;
  var ax=(inp.r?1:0)-(inp.l?1:0);
  if(P.dead)ax=0;
  P.vx+=(ax*140-P.vx)*Math.min(1,dt*(P.ground?12:5));
  if(ax)P.face=ax;
  P.x=cl(P.x+P.vx*dt,16,W-16);
  if(P.ground)P.run+=Math.abs(P.vx)*dt*0.12;
  if(inp.jq){inp.jq=false;if(P.ground&&!P.dead){P.vy=-340;P.ground=false;sfx('jump');}}
  P.vy+=950*dt;P.y+=P.vy*dt;
  if(P.y>=GY){P.y=GY;P.vy=0;P.ground=true;}else P.ground=false;
  P.en=Math.min(100,P.en+14*dt);P.atk=Math.min(1,P.atk+dt/0.3);
  if(P.shoot>0)P.shoot-=dt;if(P.inv>0)P.inv-=dt;if(shake>0)shake-=dt;
  if(inp.f)tryFire();

  /* الكرات النارية */
  for(i=0;i<FB.length;i++){
    f=FB[i];f.x+=f.vx*dt;f.life-=dt;f.tr.push([f.x,f.y]);if(f.tr.length>6)f.tr.shift();
    if(f.x<-20||f.x>W+20||f.life<=0){f.dead=true;continue;}
    for(j=0;j<EN.length;j++){
      e=EN[j];if(e.dead)continue;
      if(Math.abs(f.x-e.x)<e.w/2+6&&Math.abs(f.y-(e.y-e.h/2))<e.h/2+6){hitE(e,f.dmg);f.dead=true;burst(f.x,f.y,6,'#ff8a1f',100);break;}
    }
  }
  /* الوحوش */
  for(i=0;i<EN.length;i++){
    e=EN[i];if(e.dead)continue;updE(e,dt);
    if(!P.dead&&Math.abs(P.x-e.x)<e.w*0.4+9&&P.y>e.y-e.h&&P.y-38<e.y)hurtP(e.dmg,e.x);
  }
  /* قذائف الزعيم */
  for(i=0;i<EB.length;i++){
    f=EB[i];f.x+=f.vx*dt;f.y+=f.vy*dt;f.life-=dt;
    if(f.life<=0||f.x<-20||f.x>W+20||f.y>GY+10||f.y<-20){f.dead=true;continue;}
    if(!P.dead&&Math.abs(f.x-P.x)<11&&f.y>P.y-42&&f.y<P.y){hurtP(12,f.x);f.dead=true;}
  }
  /* الجوائز */
  for(i=0;i<PK.length;i++){
    f=PK[i];f.life-=dt;f.ph+=dt*4;
    if(f.life<=0){f.dead=true;continue;}
    if(!P.dead&&Math.abs(f.x-P.x)<16&&P.y-f.y<46&&P.y-f.y>-6){
      f.dead=true;sfx('pick');
      if(f.k=='h'){P.hp=Math.min(100,P.hp+25);ftext(P.x,P.y-50,'+25 HP','#ff8a8a');}
      else{P.en=Math.min(100,P.en+40);ftext(P.x,P.y-50,'+40 EN','#8ac8ff');}
    }
  }
  /* جزيئات ونصوص */
  for(i=0;i<PA.length;i++){f=PA[i];f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=260*dt;if(f.life<=0)f.dead=true;}
  for(i=0;i<FT.length;i++){f=FT[i];f.life-=dt;f.y-=22*dt;if(f.life<=0)f.dead=true;}
  FB=FB.filter(function(a){return!a.dead;});
  EN=EN.filter(function(a){return!a.dead;});
  EB=EB.filter(function(a){return!a.dead;});
  PK=PK.filter(function(a){return!a.dead;});
  PA=PA.filter(function(a){return!a.dead;});
  FT=FT.filter(function(a){return!a.dead;});

  if(P.dead){overT-=dt;if(overT<=0&&state=='play')endGame();return;}

  /* التوليد */
  if(bannerT<=1.0&&spawned<need){
    spT-=dt;
    var maxA=Math.min(2+Math.floor(L/2),6);
    if(spT<=0&&EN.length<maxA){spawn();spT=Math.max(0.55,2.1-L*0.1)+rnd()*0.6;}
  }
  /* إنهاء المرحلة */
  if(kills>=need&&EN.length==0){
    if(!clearOn){clearOn=true;score+=50*L;sfx('lvl');P.hp=Math.min(100,P.hp+30);P.en=100;}
    clearT+=dt;
    if(clearT>1.5){startLevel(L+1);musicStart();}
  }
}

/* ============ الرسم ============ */
function legP(ox,a){
  var hx=ox,hy=-17,kx=hx+Math.sin(a)*8,ky=hy+Math.cos(a)*8,fx=kx+Math.sin(a*0.4-0.3)*8,fy=ky+Math.cos(a*0.4)*8;
  if(fy>0)fy=0;
  cx.beginPath();cx.moveTo(hx,hy);cx.lineTo(kx,ky);cx.lineTo(fx,fy);cx.stroke();
  cx.beginPath();cx.moveTo(fx,fy);cx.lineTo(fx+4,fy);cx.stroke();
}
function drawPlayer(){
  var p=P;
  if(p.dead&&overT<0.5)return;
  cx.save();cx.translate(p.x,p.y);if(p.face<0)cx.scale(-1,1);
  if(p.inv>0&&Math.floor(T*20)%2==0)cx.globalAlpha=0.4;
  if(p.dead)cx.rotate(-1.2*(1-overT/1.3));
  var sw=Math.sin(p.run*10),air=!p.ground;
  cx.strokeStyle='#dcd7c9';cx.lineWidth=3;cx.lineCap='round';cx.lineJoin='round';
  legP(-3,air?0.5:sw*0.8);legP(3,air?-0.3:-sw*0.8);
  var w1=Math.sin(T*9)*1.5,w2=Math.sin(T*9+2)*1.5;
  cx.fillStyle='#100d17';
  cx.beginPath();cx.moveTo(-8,-26);cx.lineTo(-17-Math.abs(p.vx)*0.04,-8+w1);cx.lineTo(-11,-1+w2);cx.lineTo(-6,-6);cx.closePath();cx.fill();
  cx.fillStyle='#17141f';
  cx.beginPath();cx.moveTo(0,-45);cx.quadraticCurveTo(-11,-41,-11,-28);cx.lineTo(-14,-14);cx.lineTo(-15,-2+w1);
  cx.lineTo(-9,0);cx.lineTo(-4,-3+w2);cx.lineTo(2,0);cx.lineTo(8,-3+w1);cx.lineTo(14,-1);cx.lineTo(12,-14);cx.lineTo(10,-28);cx.quadraticCurveTo(9,-41,0,-45);
  cx.closePath();cx.fill();
  cx.strokeStyle='#2d2940';cx.lineWidth=1;cx.stroke();
  cx.fillStyle='#07050b';cx.beginPath();cx.ellipse(3,-33,6,7,0,0,6.3);cx.fill();
  cx.fillStyle='rgba(255,40,40,0.35)';cx.beginPath();cx.arc(1.5,-34,4,0,6.3);cx.fill();cx.beginPath();cx.arc(6.5,-34,4,0,6.3);cx.fill();
  cx.fillStyle='#ff2b2b';cx.beginPath();cx.arc(1.5,-34,1.6,0,6.3);cx.fill();cx.beginPath();cx.arc(6.5,-34,1.6,0,6.3);cx.fill();
  cx.strokeStyle='#cfc9b8';cx.lineWidth=1.4;
  for(var r=0;r<3;r++){cx.beginPath();cx.moveTo(2,-26+r*4);cx.lineTo(9,-26+r*4);cx.stroke();}
  cx.beginPath();cx.moveTo(5,-27);cx.lineTo(5,-15);cx.stroke();
  cx.strokeStyle='#dcd7c9';cx.lineWidth=3;
  if(p.shoot>0){
    cx.beginPath();cx.moveTo(4,-25);cx.lineTo(20,-26);cx.stroke();
    cx.drawImage(BG.fb.c,12,-40,28,28);
  }else{
    var sa=Math.sin(p.run*10)*3;
    cx.beginPath();cx.moveTo(4,-25);cx.lineTo(7+sa,-17);cx.lineTo(10+sa,-12);cx.stroke();
  }
  cx.restore();
}
function drawEnemy(e){
  cx.save();cx.translate(e.x,e.y);
  var fl=e.flash>0;
  if(e.t=='b'){
    var fw=Math.sin(e.ph*2.2);
    cx.fillStyle=fl?'#fff':'#5a2aa0';
    cx.beginPath();cx.moveTo(-5,-9);cx.lineTo(-26,-16-fw*9);cx.lineTo(-17,-3);cx.lineTo(-9,-6);cx.closePath();cx.fill();
    cx.beginPath();cx.moveTo(5,-9);cx.lineTo(26,-16-fw*9);cx.lineTo(17,-3);cx.lineTo(9,-6);cx.closePath();cx.fill();
    cx.fillStyle=fl?'#fff':e.col;cx.beginPath();cx.ellipse(0,-9,9,9,0,0,6.3);cx.fill();
    cx.fillStyle='#fff';cx.fillRect(-5,-3,2,4);cx.fillRect(3,-3,2,4);
    cx.fillStyle='#ff2b2b';cx.beginPath();cx.arc(-3.5,-11,2,0,6.3);cx.fill();cx.beginPath();cx.arc(3.5,-11,2,0,6.3);cx.fill();
    cx.beginPath();cx.moveTo(-8,-16);cx.lineTo(-6,-22);cx.lineTo(-3,-17);cx.fill();cx.beginPath();cx.moveTo(8,-16);cx.lineTo(6,-22);cx.lineTo(3,-17);cx.fill();
  }else{
    var hop=e.y<GY?0:Math.abs(Math.sin(e.ph))*2;
    var w=e.w,h=e.h,lg=Math.sin(e.ph*1.5)*3;
    cx.fillStyle=fl?'#fff':'rgba(0,0,0,0.35)';
    cx.fillRect(-w*0.32,-5+lg*0.5,w*0.2,5);cx.fillRect(w*0.12,-5-lg*0.5,w*0.2,5);
    var bx=-w/2,by=-h-hop;
    cx.fillStyle=fl?'#fff':e.col;
    cx.beginPath();cx.moveTo(bx+5,by);cx.lineTo(bx+w-5,by);cx.quadraticCurveTo(bx+w,by,bx+w,by+5);cx.lineTo(bx+w,by+h-7);cx.quadraticCurveTo(bx+w,by+h-3,bx+w-4,by+h-3);cx.lineTo(bx+4,by+h-3);cx.quadraticCurveTo(bx,by+h-3,bx,by+h-7);cx.lineTo(bx,by+5);cx.quadraticCurveTo(bx,by,bx+5,by);cx.closePath();cx.fill();
    cx.fillStyle='rgba(255,255,255,0.18)';cx.fillRect(bx+3,by+2,w-6,3);
    var ex=w*0.22,ey=by+h*0.38,er=Math.max(4,w*0.15);
    var look=e.dir*1.2;
    cx.fillStyle='#0a0a0a';cx.beginPath();cx.arc(-ex,ey,er,0,6.3);cx.fill();cx.beginPath();cx.arc(ex,ey,er,0,6.3);cx.fill();
    cx.fillStyle='#ff2b2b';cx.beginPath();cx.arc(-ex+look,ey,er*0.6,0,6.3);cx.fill();cx.beginPath();cx.arc(ex+look,ey,er*0.6,0,6.3);cx.fill();
    if(e.t=='r'){cx.strokeStyle='#0a0a0a';cx.lineWidth=2;cx.beginPath();cx.moveTo(-ex-er,ey-er-2);cx.lineTo(-ex+er,ey-er+1);cx.moveTo(ex+er,ey-er-2);cx.lineTo(ex-er,ey-er+1);cx.stroke();}
    if(e.t=='boss'){
      cx.fillStyle=fl?'#fff':'#e8dcc0';
      cx.beginPath();cx.moveTo(bx+6,by);cx.lineTo(bx-2,by-14);cx.lineTo(bx+14,by);cx.fill();
      cx.beginPath();cx.moveTo(bx+w-6,by);cx.lineTo(bx+w+2,by-14);cx.lineTo(bx+w-14,by);cx.fill();
      cx.fillStyle='#0a0a0a';cx.fillRect(bx+10,by+h*0.62,w-20,10);
      cx.fillStyle='#f4efe2';var k;for(k=0;k<5;k++){cx.beginPath();cx.moveTo(bx+12+k*7,by+h*0.62);cx.lineTo(bx+15.5+k*7,by+h*0.62+7);cx.lineTo(bx+19+k*7,by+h*0.62);cx.fill();}
    }
  }
  var bw=e.t=='boss'?56:30,top=-e.h-(e.t=='boss'?20:12);
  cx.fillStyle='rgba(0,0,0,0.6)';cx.fillRect(-bw/2,top,bw,4);
  cx.fillStyle='#ff1e1e';cx.fillRect(-bw/2,top,bw*Math.max(0,e.hp/e.mhp),4);
  cx.restore();
}
function drawFx(){
  var i,f;
  for(i=0;i<PK.length;i++){
    f=PK[i];var by=f.y+Math.sin(f.ph)*3;
    if(f.life<2.5&&Math.floor(T*10)%2==0)continue;
    cx.fillStyle=f.k=='h'?'#ff4d6d':'#4db8ff';
    cx.beginPath();cx.arc(f.x,by,6,0,6.3);cx.fill();
    cx.fillStyle='rgba(255,255,255,0.8)';cx.font='bold 8px sans-serif';cx.textAlign='center';
    cx.fillText(f.k=='h'?'+':'E',f.x,by+3);
  }
  for(i=0;i<EB.length;i++){f=EB[i];cx.drawImage(BG.orb.c,f.x-10,f.y-10,20,20);}
  for(i=0;i<FB.length;i++){
    f=FB[i];var k;
    for(k=0;k<f.tr.length;k++){cx.fillStyle='rgba(255,140,30,'+(0.08+k*0.05).toFixed(2)+')';cx.beginPath();cx.arc(f.tr[k][0],f.tr[k][1],2+k*0.5,0,6.3);cx.fill();}
    cx.drawImage(BG.fb.c,f.x-12,f.y-12,24,24);
  }
  for(i=0;i<PA.length;i++){f=PA[i];cx.globalAlpha=Math.max(0,f.life/f.max);cx.fillStyle=f.col;cx.fillRect(f.x,f.y,f.s,f.s);}
  cx.globalAlpha=1;
  cx.font='bold 11px sans-serif';cx.textAlign='center';
  for(i=0;i<FT.length;i++){f=FT[i];cx.globalAlpha=Math.min(1,f.life*2);cx.fillStyle='rgba(0,0,0,0.6)';cx.fillText(f.t,f.x+1,f.y+1);cx.fillStyle=f.col;cx.fillText(f.t,f.x,f.y);}
  cx.globalAlpha=1;
}
function bar(x,y,w,v,c,lab,lc){
  cx.fillStyle=lc;cx.font='bold 8px sans-serif';cx.textAlign='left';cx.fillText(lab,x,y+6);
  cx.fillStyle='rgba(0,0,0,0.55)';cx.fillRect(x+18,y,w,6);
  cx.fillStyle=c;cx.fillRect(x+18,y,w*cl(v,0,1),6);
}
function drawHUD(){
  cx.fillStyle='rgba(8,4,20,0.5)';cx.fillRect(4,4,118,40);
  bar(8,8,92,P.hp/100,'#ff3b3b','HP','#ff8a8a');
  bar(8,18,92,P.en/100,'#3aa0ff','EN','#8ac8ff');
  bar(8,28,92,P.atk,'#ffd21f','ATK','#ffe27a');
  cx.fillStyle='rgba(8,4,20,0.5)';cx.fillRect(W-116,4,112,30);
  cx.textAlign='right';cx.font='bold 10px sans-serif';cx.fillStyle='#ffd21f';cx.fillText('SCORE '+score,W-8,16);
  cx.font='bold 9px sans-serif';cx.fillStyle='#d8c8ff';cx.fillText('LV '+L+'  •  '+Math.min(kills,need)+'/'+need,W-8,29);
  if(bannerT>0&&state=='play'){
    var a=Math.min(1,bannerT*1.5,(2.3-bannerT)*3);
    cx.globalAlpha=Math.max(0,a);cx.textAlign='center';
    cx.font='bold 34px sans-serif';cx.fillStyle='rgba(0,0,0,0.6)';cx.fillText(bannerTxt,W/2+2,122);
    cx.fillStyle=boss?'#ff5252':'#ffd21f';cx.fillText(bannerTxt,W/2,120);
    cx.font='bold 14px sans-serif';cx.fillStyle='#fff';cx.fillText(bannerSub,W/2,144);
    cx.globalAlpha=1;
  }
  if(clearOn&&state=='play'&&!P.dead){
    cx.textAlign='center';cx.font='bold 26px sans-serif';cx.fillStyle='rgba(0,0,0,0.6)';cx.fillText('LEVEL CLEAR!',W/2+2,122);
    cx.fillStyle='#7dffb0';cx.fillText('LEVEL CLEAR!',W/2,120);
  }
}
function render(){
  cx.setTransform(S,0,0,S,0,0);
  cx.save();
  if(shake>0)cx.translate(rr(-1,1)*shake*8,rr(-1,1)*shake*8);
  var ox=(P.x-W/2)/W,i;
  cx.drawImage(BG.sky.c,0,0,W,H);
  for(i=0;i<STARS.length;i++){var s=STARS[i];cx.fillStyle='rgba(255,255,255,'+(0.3+0.5*Math.abs(Math.sin(T*1.5+s.p))).toFixed(2)+')';cx.fillRect(s.x,s.y,2,2);}
  cx.drawImage(BG.moon.c,282-ox*6,14,120,120);
  cx.drawImage(BG.dragon.c,-30-ox*12,48,BG.dragon.w,BG.dragon.h);
  cx.drawImage(BG.far.c,-40-ox*24,GY-150,BG.far.w,BG.far.h);
  cx.drawImage(BG.mid.c,-40-ox*44,GY-100,BG.mid.w,BG.mid.h);
  cx.drawImage(BG.castle.c,170-ox*60,GY-68,90,70);
  cx.fillStyle=BG.fog;cx.fillRect(0,GY-60,W,60);
  for(i=0;i<W;i+=64)cx.drawImage(BG.tile.c,i,GY,64,H-GY);
  for(i=0;i<EN.length;i++)drawEnemy(EN[i]);
  drawPlayer();
  drawFx();
  cx.restore();
  drawHUD();
}

/* ============ الحلقة ============ */
var last=0;
function frame(t){
  var dt=Math.min(0.033,(t-last)/1000||0.016);last=t;T+=dt;
  if(state=='play')update(dt);
  render();
  requestAnimationFrame(frame);
}

/* ============ التحكم ============ */
function bind(id,on,off){
  var el=$(id);
  function dn(e){e.preventDefault();unlock();on();el.classList.add('d');}
  function up(e){e.preventDefault();off();el.classList.remove('d');}
  el.addEventListener('touchstart',dn,{passive:false});
  el.addEventListener('touchend',up,{passive:false});
  el.addEventListener('touchcancel',up,{passive:false});
  el.addEventListener('mousedown',dn);
  el.addEventListener('mouseup',up);
  el.addEventListener('mouseleave',function(){off();el.classList.remove('d');});
  el.addEventListener('contextmenu',function(e){e.preventDefault();});
}
bind('bL',function(){inp.l=true;},function(){inp.l=false;});
bind('bR',function(){inp.r=true;},function(){inp.r=false;});
bind('bU',function(){inp.jq=true;},function(){});
bind('bF',function(){inp.f=true;},function(){inp.f=false;});
function tap(id,fn){
  var el=$(id),busy=0;
  function go(e){e.preventDefault();var n=Date.now();if(n-busy<300)return;busy=n;fn();}
  el.addEventListener('touchstart',go,{passive:false});
  el.addEventListener('mousedown',go);
}
tap('bP',function(){if(state=='play')pauseGame();else if(state=='pause')resumeGame();});
tap('bStart',newGame);
tap('bResume',resumeGame);
tap('bRestart',newGame);
tap('bOver',newGame);
tap('bMusic',function(){
  musicOn=!musicOn;$('bMusic').textContent=musicOn?'MUSIC: ON':'MUSIC: OFF';
  unlock();
});
document.addEventListener('keydown',function(e){
  var k=e.key;
  if(k=='ArrowLeft'||k=='a'||k=='A')inp.l=true;
  if(k=='ArrowRight'||k=='d'||k=='D')inp.r=true;
  if(k=='ArrowUp'||k=='w'||k=='W'){inp.jq=true;}
  if(k==' '||k=='f'||k=='F'||k=='j'||k=='J'){inp.f=true;e.preventDefault();}
  if(k=='p'||k=='P'||k=='Escape'){if(state=='play')pauseGame();else if(state=='pause')resumeGame();}
  unlock();
});
document.addEventListener('keyup',function(e){
  var k=e.key;
  if(k=='ArrowLeft'||k=='a'||k=='A')inp.l=false;
  if(k=='ArrowRight'||k=='d'||k=='D')inp.r=false;
  if(k==' '||k=='f'||k=='F'||k=='j'||k=='J')inp.f=false;
});
document.addEventListener('visibilitychange',function(){if(document.hidden)pauseGame();});

buildBG();
$('best0').textContent=String(best);
requestAnimationFrame(frame);
})();

</script>
</body>
</html>`.replace('__CHANNEL__', BRAND.channelLink);

const handler = async (m, { conn, sock }) => {
  const client = conn || sock;
  if (!client) return m.reply('❌ خطأ في الاتصال');

  const uniqueId = 'fire-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);

  const data = Buffer.from(JSON.stringify({
    response_id: 'fire-kyrillos',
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

  await client.relayMessage(
    m.chat,
    {
      messageContextInfo: {
        deviceListMetadata: {},
        deviceListMetadataVersion: 2,
        botMetadata: {
          messageDisclaimerText: '',
          botResponseId: uniqueId,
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
              { messageType: 2, messageText: '🔥 FIRE - قتال الوحوش جاهز!' }
            ],
            unifiedResponse: { data },
            contextInfo: {
              forwardingScore: 1,
              isForwarded: true,
              forwardedAiBotMessageInfo: { botJid: '867051314767696@bot' },
              forwardOrigin: 4
            }
          }
        }
      }
    },
    {}
  );
};

handler.command = ['fire', 'فاير'];
handler.category = 'games';
handler.help = ['fire', 'فاير'];
handler.tags = ['العاب'];
handler.usePrefix = true;

export default handler;