/* ═══════════════════════════════════════════════════════════
   🏎️ 𝐈𝐒𝐀𝐆𝐈 𝐓𝐄𝐍𝐆𝐄𝐍 𝐁𝐎𝐓 — NEON RUSH (سباق سيارات بنمط السينث واف)
   📁 /home/container/plugins/سباق_نيون.js
   🎮 الأوامر: .نيون | .neon | .سباق_نيون | .outrun
   ✅ طريق ثلاثي الأبعاد بمنعطفات | حركة مرور | ٣ قلوب
   ✅ NEAR MISS +100 | كومبو حتى x5 | نيترو يتعبّأ بالمخاطرة
   ✅ عجلة قيادة أو أزرار | بنزين وفرامل | أصوات ومحرك
   ═══════════════════════════════════════════════════════════ */

import { Buffer } from 'buffer';

const BRAND = {
  botName:     'KYRILLOS-MD',
  channelLink: (global.channel || '')
};

const HTML_PAGE = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>NEON RUSH</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}
html,body{background:#07030f}
body{color:#fff;font-family:'Segoe UI',Tahoma,sans-serif;display:flex;justify-content:center;min-height:100vh;overflow:hidden;padding:4px}
.card{width:100%;max-width:380px;display:flex;flex-direction:column;gap:5px}
.hud{display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:5px;align-items:stretch;direction:ltr}
.box{background:linear-gradient(#1b0b33,#12082a);border:1px solid #3b1d6e;border-radius:10px;padding:4px 8px;box-shadow:inset 0 0 12px rgba(160,60,255,.18)}
.box small{display:block;font-size:8px;letter-spacing:1.5px;color:#9a7ad0}
.box b{font-size:16px;color:#fff}
.speed{text-align:center;background:linear-gradient(#1b0b33,#12082a);border:1px solid #1fe3ff55;border-radius:12px;padding:2px 4px;box-shadow:0 0 16px rgba(31,227,255,.2)}
.speed b{display:block;font-size:30px;line-height:1.05;color:#37e8ff;text-shadow:0 0 12px rgba(31,227,255,.7);font-variant-numeric:tabular-nums}
.speed small{font-size:9px;color:#8fe9f7;letter-spacing:1.5px}
.hearts{font-size:15px;color:#ff3d8b;letter-spacing:2px;text-shadow:0 0 8px rgba(255,61,139,.7)}
.bar{height:5px;border-radius:3px;background:#2a1550;margin-top:4px;overflow:hidden}
.bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#ff3d8b,#37e8ff);transition:width .1s}
.stage{position:relative;border-radius:12px;overflow:hidden;background:#000;border:1px solid #3b1d6e;touch-action:none}
canvas{display:block;width:100%;height:auto}
.snd{position:absolute;left:6px;top:6px;width:30px;height:30px;border:none;border-radius:50%;background:rgba(10,4,24,.65);color:#fff;font-size:15px;touch-action:manipulation}
.ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:radial-gradient(circle at 50% 40%,rgba(60,10,110,.82),rgba(6,2,16,.93));text-align:center;padding:12px}
.hidden{display:none!important}
.ov h1{font-size:34px;letter-spacing:3px;color:#fff;text-shadow:0 0 10px #ff2d95,0 0 24px #ff2d95,0 0 40px #7a1fff}
.ov h1 span{color:#37e8ff;text-shadow:0 0 10px #37e8ff,0 0 24px #37e8ff}
.ov h2{font-size:24px;color:#ff4d8d;text-shadow:0 0 14px rgba(255,61,139,.8)}
.ov p{font-size:11px;color:#d7c6ff;line-height:1.7}
.ov .big{font-size:26px;color:#ffd84a;font-weight:bold;text-shadow:0 0 12px rgba(255,216,74,.6)}
.mb{min-width:170px;padding:11px 18px;border:none;border-radius:12px;font-weight:bold;font-size:14px;color:#07130f;background:linear-gradient(#5ff3ff,#19b9d6);box-shadow:0 0 18px rgba(55,232,255,.5);touch-action:manipulation}
.ctl{display:flex;align-items:center;justify-content:space-between;gap:6px;direction:ltr;min-height:124px;padding-top:2px}
.steer{width:104px;height:104px;display:flex;align-items:center;justify-content:center;flex:none}
#wheel{width:100px;height:100px;border-radius:50%;touch-action:none;filter:drop-shadow(0 0 8px rgba(55,232,255,.45))}
#wheel svg{width:100%;height:100%;display:block}
.arrows{display:flex;gap:6px}
.pb{border:1px solid #3b1d6e;background:linear-gradient(#2a1257,#190a3a);color:#d9c9ff;border-radius:14px;font-weight:bold;touch-action:none;box-shadow:0 3px 0 #0a0420,inset 0 0 10px rgba(160,60,255,.2)}
.pb.d{transform:translateY(2px);box-shadow:0 1px 0 #0a0420,0 0 14px rgba(55,232,255,.55);border-color:#37e8ff}
.arrows .pb{width:48px;height:70px;font-size:22px}
.mid{display:flex;flex-direction:column;align-items:center;gap:4px;flex:none}
.nitro{width:74px;height:74px;border-radius:50%;font-size:11px;color:#ffe27a;border:2px solid #ffb02e;letter-spacing:1px;background:radial-gradient(circle,#3a1a6e,#1a0a3a)}
.nitro.d{border-color:#fff3b0;box-shadow:0 0 22px rgba(255,176,46,.9)}
.row2{display:flex;gap:4px}
.brake{width:46px;height:42px;font-size:10px;color:#ff7aa8;border-radius:10px}
.mode{width:54px;height:42px;font-size:10px;border-radius:10px;touch-action:manipulation}
.gas{width:84px;height:100px;flex:none;border:none;border-radius:16px;font-size:13px;font-weight:bold;color:#033;background:linear-gradient(#52f5ff,#14b5cf);box-shadow:0 4px 0 #0a6f80,0 0 20px rgba(55,232,255,.45);touch-action:none}
.gas.d{transform:translateY(3px);box-shadow:0 1px 0 #0a6f80,0 0 30px rgba(55,232,255,.9)}
.foot{text-align:center;font-size:9px;color:#6d5a99}
.foot a{color:#37e8ff;text-decoration:none;font-weight:bold}
</style>
</head>
<body>
<div class="card">
  <div class="hud">
    <div class="box"><small>SCORE</small><b id="sc">0</b></div>
    <div class="speed"><b id="sp">0</b><small>KM/H</small></div>
    <div class="box"><div class="hearts" id="hr">♥♥♥</div><div class="bar"><i id="nb"></i></div></div>
  </div>

  <div class="stage">
    <canvas id="c" width="360" height="380"></canvas>
    <button class="snd" id="bS">🔊</button>

    <div class="ov" id="ovStart">
      <h1>NEON <span>RUSH</span></h1>
      <p>تخطَّ السيارات واجمع الكومبو<br>NEAR MISS = +100 • النيترو يعبّي بالمخاطرة</p>
      <p>🏎️ ١٨٠ كم/س وأكثر • ♥ ثلاث محاولات</p>
      <p>🏆 BEST <span id="best0">0</span></p>
      <button class="mb" id="bStart">▶ ابدأ السباق</button>
    </div>
    <div class="ov hidden" id="ovOver">
      <h2>💥 انتهى السباق</h2>
      <p class="big">SCORE <span id="fS">0</span></p>
      <p>🏁 <span id="fD">0</span> م • 🚗 تجاوزت <span id="fO">0</span> سيارة • 🔥 أعلى كومبو x<span id="fC">1</span></p>
      <p>🏆 BEST <span id="fB">0</span></p>
      <button class="mb" id="bAgain">🔄 سباق جديد</button>
    </div>
  </div>

  <div class="ctl">
    <div class="steer">
      <div id="wheel">
        <svg viewBox="0 0 100 100">
          <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#37e8ff"/><stop offset="1" stop-color="#1b6fff"/></linearGradient></defs>
          <circle cx="50" cy="50" r="46" fill="#120a2c" stroke="url(#g1)" stroke-width="5"/>
          <circle cx="50" cy="50" r="33" fill="none" stroke="#2a1560" stroke-width="3"/>
          <rect x="47" y="4" width="6" height="12" rx="2" fill="#ff2d6f"/>
          <path d="M50 50 L12 58 M50 50 L88 58 M50 50 L50 86" stroke="url(#g1)" stroke-width="5" stroke-linecap="round"/>
          <circle cx="50" cy="50" r="12" fill="#1b0b3a" stroke="#37e8ff" stroke-width="2"/>
          <path d="M44 46 L50 57 L56 46" fill="none" stroke="#37e8ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <div class="arrows hidden" id="arrows">
        <button class="pb" id="bL">◀</button>
        <button class="pb" id="bR">▶</button>
      </div>
    </div>
    <div class="mid">
      <button class="pb nitro" id="bN">⚡ NITRO</button>
      <div class="row2">
        <button class="pb brake" id="bB">▼<br>فرامل</button>
        <button class="pb mode" id="bM">◄► أزرار</button>
      </div>
    </div>
    <button class="gas" id="bG">▲<br>بنزين</button>
  </div>

  <div class="foot">👑 KYRILLOS-MD • <a href="${BRAND.channelLink}" target="_blank">القناة</a></div>
</div>

<script>
(function(){
var W=360,H=380,HOR=Math.round(H*0.40);
var DPR=Math.min(2,window.devicePixelRatio||1);
function $(id){return document.getElementById(id);}
var cv=$('c');cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
var cx=cv.getContext('2d');
var rnd=Math.random;
function rr(a,b){return a+rnd()*(b-a);}
function cl(v,a,b){return v<a?a:(v>b?b:v);}
function mk(w,h){var c=document.createElement('canvas');c.width=Math.ceil(w*DPR);c.height=Math.ceil(h*DPR);var x=c.getContext('2d');x.scale(DPR,DPR);return{c:c,x:x,w:w,h:h};}
function rrect(x,X,Y,w,h,r){x.beginPath();x.moveTo(X+r,Y);x.lineTo(X+w-r,Y);x.quadraticCurveTo(X+w,Y,X+w,Y+r);x.lineTo(X+w,Y+h-r);x.quadraticCurveTo(X+w,Y+h,X+w-r,Y+h);x.lineTo(X+r,Y+h);x.quadraticCurveTo(X,Y+h,X,Y+h-r);x.lineTo(X,Y+r);x.quadraticCurveTo(X,Y,X+r,Y);x.closePath();}

/* ============ ثوابت الطريق ============ */
var SEG=200,ROADW=1200,LANES=3,CAMH=1000,FOV=100,DRAW=95;
var CAMD=1/Math.tan((FOV/2)*Math.PI/180);
var PZ=CAMH*CAMD;
var MAXS=12000,ACC=MAXS/4.2,BRK=-MAXS*1.1,DEC=-MAXS/6,OFFD=-MAXS/1.6,OFFL=MAXS/3.2,NITRO_CAP=1.32;
var FOLLOW=0.6;

/* ============ بناء المسار ============ */
var segs=[];
function addSeg(c){segs.push({curve:c});}
function ease(a,b,t){return a+(b-a)*(t*t*(3-2*t));}
function addRoad(enter,hold,leave,curve){
  var i;
  for(i=0;i<enter;i++)addSeg(ease(0,curve,i/enter));
  for(i=0;i<hold;i++)addSeg(curve);
  for(i=0;i<leave;i++)addSeg(ease(curve,0,i/leave));
}
(function(){
  addRoad(0,60,0,0);
  var pat=[[40,40,40,1.6],[30,50,30,0],[50,60,50,-2.2],[20,60,20,0],[40,50,40,2.8],[60,40,60,-1.4],[30,70,30,0],[45,45,45,-2.8],[35,40,35,2.0],[25,60,25,0]];
  var k;
  for(k=0;k<pat.length;k++)addRoad(pat[k][0],pat[k][1],pat[k][2],pat[k][3]);
  addRoad(40,40,40,2.4);addRoad(30,30,30,-2.6);addRoad(50,50,50,0);
})();
var N=segs.length,TL=N*SEG;
for(var si=0;si<N;si++){segs[si].i=si;segs[si].band=Math.floor(si/3)%2;segs[si].lamp=(si%14==0);}

/* ============ الحالة ============ */
var state='menu',T=0,pos=0,speed=0,px=0,steer=0,steerIn=0,steerMode='wheel';
var score=0,lives=3,nitro=1,invT=0,shake=0,combo=0,comboMult=1,comboT=0,maxMult=1,overtakes=0,dist=0,best=0;
var cdT=0,popT=0,popTxt='',hitFlash=0,skyOff=0,flame=0;
try{best=parseInt(localStorage.getItem('neon_best')||'0',10)||0;}catch(e){}
var inp={g:false,b:false,n:false,l:false,r:false};
var cars=[];
var COLORS=[['#ff7a1f','#a8420a'],['#ff3d8b','#9c1450'],['#a45bff','#5a22a8'],['#f4f4ff','#8a8aa8'],['#ffd23f','#a67a00'],['#3fa0ff','#16498f'],['#37e86a','#127a31']];

function initCars(){
  cars=[];var z=3000,lanes=[-0.66,0,0.66],n=0;
  while(z<TL-2500){
    var ci=Math.floor(rnd()*COLORS.length),ln=lanes[Math.floor(rnd()*3)];
    cars.push({z:z,off:ln,sp:rr(0.28,0.55)*MAXS,col:ci,prev:1});
    if(rnd()<0.22){var ln2=lanes[Math.floor(rnd()*3)];if(ln2!=ln)cars.push({z:z+rr(-500,500),off:ln2,sp:rr(0.28,0.55)*MAXS,col:Math.floor(rnd()*COLORS.length),prev:1});}
    z+=rr(5200,9000);n++;
  }
}

/* ============ الرسومات المسبقة ============ */
var BG={};
function buildSky(){
  var o=mk(W,HOR+2),x=o.x,g=x.createLinearGradient(0,0,0,HOR);
  g.addColorStop(0,'#09031c');g.addColorStop(0.55,'#2a0b57');g.addColorStop(0.85,'#7a1f86');g.addColorStop(1,'#ff4f9a');
  x.fillStyle=g;x.fillRect(0,0,W,HOR+2);
  for(var i=0;i<55;i++){x.fillStyle='rgba(255,255,255,'+rr(0.2,0.8).toFixed(2)+')';var s=rnd()<0.2?1.6:1;x.fillRect(rnd()*W,rnd()*HOR*0.62,s,s);}
  BG.sky=o;
  /* الشمس */
  var R=62;o=mk(R*2+30,R*2+30);x=o.x;
  var cxs=R+15,cys=R+15;
  g=x.createRadialGradient(cxs,cys,R*0.2,cxs,cys,R+14);g.addColorStop(0,'rgba(255,200,80,.5)');g.addColorStop(1,'rgba(255,60,150,0)');
  x.fillStyle=g;x.fillRect(0,0,R*2+30,R*2+30);
  g=x.createLinearGradient(0,cys-R,0,cys+R);g.addColorStop(0,'#ffe06a');g.addColorStop(0.5,'#ff9a3d');g.addColorStop(1,'#ff2d95');
  x.fillStyle=g;x.beginPath();x.arc(cxs,cys,R,0,6.2832);x.fill();
  x.globalCompositeOperation='destination-out';
  for(var k=0;k<7;k++){var yy=cys+8+k*8.5;x.fillRect(cxs-R-2,yy,R*2+4,1.2+k*0.95);}
  BG.sun=o;
  /* ناطحات السحاب */
  BG.far=skyline(0.55,'#1a0b3a','#3a1a7a',false);
  BG.near=skyline(0.95,'#0f0626','#4a1f92',true);
  /* وهج الأفق */
  o=mk(W,22);x=o.x;g=x.createLinearGradient(0,0,0,22);g.addColorStop(0,'rgba(255,60,150,0)');g.addColorStop(1,'rgba(255,90,170,.75)');
  x.fillStyle=g;x.fillRect(0,0,W,22);BG.glow=o;
  /* ضباب الأفق على الطريق */
  o=mk(W,64);x=o.x;g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'rgba(190,50,140,.9)');g.addColorStop(1,'rgba(190,50,140,0)');
  x.fillStyle=g;x.fillRect(0,0,W,64);BG.fog=o;
  /* سيارات */
  BG.player=carSprite('#27e6ee','#0b8a99',true);
  BG.cars=[];for(var c=0;c<COLORS.length;c++)BG.cars.push(carSprite(COLORS[c][0],COLORS[c][1],false));
}
function skyline(scale,c1,c2,lit){
  var tw=W*2,hh=Math.round(120*scale)+30,o=mk(tw,hh),x=o.x,px=0;
  while(px<tw){
    var bw=rr(22,52)*scale+8,bh=rr(30,110)*scale+10;if(px+bw>tw)bw=tw-px;
    var g=x.createLinearGradient(0,hh-bh,0,hh);g.addColorStop(0,c2);g.addColorStop(1,c1);
    x.fillStyle=g;x.fillRect(px,hh-bh,bw,bh);
    if(lit){
      x.fillStyle=rnd()<0.5?'rgba(55,232,255,.85)':'rgba(255,61,139,.85)';x.fillRect(px,hh-bh,bw,1.5);
      for(var wy=hh-bh+6;wy<hh-4;wy+=7){for(var wx=px+4;wx<px+bw-4;wx+=6){if(rnd()<0.42){x.fillStyle=rnd()<0.7?'#ffd96a':'#8fefff';x.fillRect(wx,wy,2.4,3);}}}
    }else{
      x.fillStyle='rgba(255,120,200,.35)';
      for(var wy2=hh-bh+6;wy2<hh-4;wy2+=9){for(var wx2=px+4;wx2<px+bw-4;wx2+=8){if(rnd()<0.25)x.fillRect(wx2,wy2,2,2.4);}}
    }
    px+=bw+rr(1,6);
  }
  return o;
}
function carSprite(body,dark,player){
  var o=mk(160,92),x=o.x,g;
  x.fillStyle='rgba(0,0,0,.45)';x.beginPath();x.ellipse(80,84,64,6,0,0,6.2832);x.fill();
  if(player){g=x.createRadialGradient(80,82,4,80,82,70);g.addColorStop(0,'rgba(55,232,255,.55)');g.addColorStop(1,'rgba(55,232,255,0)');x.fillStyle=g;x.fillRect(0,50,160,42);}
  x.fillStyle='#0a0612';rrect(x,12,58,22,26,5);x.fill();rrect(x,126,58,22,26,5);x.fill();
  g=x.createLinearGradient(0,28,0,82);g.addColorStop(0,body);g.addColorStop(1,dark);
  x.fillStyle=g;
  x.beginPath();x.moveTo(14,80);x.lineTo(10,58);x.quadraticCurveTo(12,40,34,36);x.lineTo(126,36);x.quadraticCurveTo(148,40,150,58);x.lineTo(146,80);x.quadraticCurveTo(80,88,14,80);x.closePath();x.fill();
  g=x.createLinearGradient(0,14,0,40);g.addColorStop(0,'#14102a');g.addColorStop(1,'#07050f');
  x.fillStyle=body;x.beginPath();x.moveTo(34,38);x.lineTo(46,16);x.lineTo(114,16);x.lineTo(126,38);x.closePath();x.fill();
  x.fillStyle=g;x.beginPath();x.moveTo(40,36);x.lineTo(50,20);x.lineTo(110,20);x.lineTo(120,36);x.closePath();x.fill();
  x.fillStyle='rgba(255,255,255,.14)';x.beginPath();x.moveTo(52,22);x.lineTo(72,22);x.lineTo(66,34);x.lineTo(46,34);x.closePath();x.fill();
  x.fillStyle=dark;rrect(x,22,10,116,7,3);x.fill();x.fillRect(32,14,5,8);x.fillRect(123,14,5,8);
  x.fillStyle=body;rrect(x,20,6,120,6,3);x.fill();
  x.fillStyle='rgba(255,40,90,.35)';rrect(x,12,52,38,16,6);x.fill();rrect(x,110,52,38,16,6);x.fill();
  x.fillStyle='#ff1f4d';rrect(x,16,55,30,10,4);x.fill();rrect(x,114,55,30,10,4);x.fill();
  x.fillStyle='#ffd0d8';x.fillRect(22,58,18,2);x.fillRect(120,58,18,2);
  x.fillStyle='#0d0a18';rrect(x,62,64,36,13,3);x.fill();
  x.fillStyle=player?'#37e8ff':'#e8e8ff';x.fillRect(66,68,28,2);x.fillRect(66,72,16,2);
  x.fillStyle='#07040e';rrect(x,34,76,92,8,3);x.fill();
  return o;
}

/* ============ الصوت ============ */
var AC=null,MG=null,EO=null,EG=null,NB=null,muted=false;
function unlock(){
  if(!AC){
    try{
      AC=new (window.AudioContext||window.webkitAudioContext)();
      MG=AC.createGain();MG.gain.value=muted?0:0.7;MG.connect(AC.destination);
      EO=AC.createOscillator();EO.type='sawtooth';EG=AC.createGain();EG.gain.value=0;
      var f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=700;
      EO.connect(f);f.connect(EG);EG.connect(MG);EO.start();
      NB=AC.createBuffer(1,Math.floor(AC.sampleRate*0.5),AC.sampleRate);
      var d=NB.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    }catch(e){AC=null;}
  }
  if(AC&&AC.state=='suspended')AC.resume();
}
function tone(type,f1,f2,dur,vol,delay){
  if(!AC)return;var t=AC.currentTime+(delay||0);
  try{var o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f1,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);o.connect(g);g.connect(MG);o.start(t);o.stop(t+dur+0.03);}catch(e){}
}
function noiseHit(dur,vol,fr){
  if(!AC)return;var t=AC.currentTime;
  try{var s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();s.buffer=NB;f.type='lowpass';f.frequency.value=fr;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);s.connect(f);f.connect(g);g.connect(MG);s.start(t);s.stop(t+dur+0.03);}catch(e){}
}
function sfx(k){
  if(!AC)return;
  if(k=='hit'){noiseHit(0.4,0.5,900);tone('sawtooth',180,40,0.35,0.3);}
  else if(k=='near'){tone('square',880,1320,0.09,0.12);tone('square',1320,1760,0.1,0.12,0.08);}
  else if(k=='pass'){tone('triangle',520,780,0.07,0.09);}
  else if(k=='beep'){tone('square',440,0,0.12,0.15);}
  else if(k=='go'){tone('square',880,0,0.35,0.18);}
  else if(k=='nitro'){noiseHit(0.5,0.2,2600);tone('sawtooth',200,700,0.4,0.12);}
  else if(k=='over'){tone('sawtooth',392,0,0.3,0.2);tone('sawtooth',330,0,0.3,0.2,0.25);tone('sawtooth',262,0,0.5,0.2,0.5);}
}
function engine(){
  if(!AC||!EO)return;
  var sp=state=='play'||state=='count'?speed/MAXS:0;
  EO.frequency.value=48+sp*190+(inp.n&&nitro>0?35:0);
  EG.gain.value=(state=='play')?0.045+sp*0.04:0;
}

/* ============ تحكم الحالة ============ */
function setOv(id,v){var e=$(id);e.className='ov'+(v?'':' hidden');}
function resetGame(){
  pos=0;speed=0;px=0;steer=0;score=0;lives=3;nitro=1;invT=0;shake=0;combo=0;comboMult=1;comboT=0;maxMult=1;overtakes=0;dist=0;popT=0;hitFlash=0;skyOff=0;
  initCars();
  var q;for(q=0;q<cars.length;q++)cars[q].prev=wrapDz(cars[q].z-(pos+PZ));
  lastHud='';hud();
}
function startRace(){
  resetGame();state='count';cdT=0;lastBeep=-1;
  setOv('ovStart',false);setOv('ovOver',false);unlock();
}
var lastBeep=-1;
function endRace(){
  state='over';sfx('over');
  if(score>best){best=score;try{localStorage.setItem('neon_best',String(best));}catch(e){}}
  $('fS').textContent=String(score);$('fD').textContent=String(Math.floor(dist));
  $('fO').textContent=String(overtakes);$('fC').textContent=String(maxMult);$('fB').textContent=String(best);
  setOv('ovOver',true);
}
var lastHud='';
function hud(){
  var kmh=Math.round(speed/MAXS*240),nb=Math.round(nitro*100),key=score+'|'+kmh+'|'+lives+'|'+nb;
  if(key==lastHud)return;lastHud=key;
  $('sc').textContent=String(score);
  $('sp').textContent=String(kmh);
  var h='';for(var i=0;i<3;i++)h+=(i<lives)?'♥':'♡';$('hr').textContent=h;
  $('nb').style.width=nb+'%';
}

/* ============ التحديث ============ */
function wrapDz(dz){dz=dz%TL;if(dz>TL/2)dz-=TL;if(dz<-TL/2)dz+=TL;return dz;}
function addScore(n){score+=Math.round(n);}
function gotOvertake(near){
  overtakes++;combo++;comboT=4;
  comboMult=Math.min(5,1+Math.floor(combo/2));if(comboMult>maxMult)maxMult=comboMult;
  if(near){addScore(100*comboMult);popTxt='NEAR MISS +'+(100*comboMult);popT=1.1;nitro=Math.min(1,nitro+0.09);sfx('near');}
  else{addScore(25*comboMult);sfx('pass');}
}
function hitCar(){
  if(invT>0)return;
  lives--;invT=2;shake=0.5;hitFlash=0.35;combo=0;comboMult=1;comboT=0;speed*=0.3;sfx('hit');
  if(lives<=0){lives=0;endRace();}
}
function update(dt){
  T+=dt;
  if(state=='count'){
    cdT+=dt;var n=Math.floor(cdT);
    if(n!=lastBeep&&n<3){lastBeep=n;sfx('beep');}
    if(cdT>=3.1){state='play';sfx('go');cdT=3.1;}
    return;
  }
  if(state!='play')return;
  var seg=segs[Math.floor(pos/SEG)%N];
  var sp=speed/MAXS;
  /* تغيير الاتجاه */
  var tgt=inp.l?-1:(inp.r?1:0);
  if(steerMode=='wheel')tgt=steerIn;
  steer+=(tgt-steer)*Math.min(1,dt*(steerMode=='wheel'?14:9));
  var boost=inp.n&&nitro>0.01&&speed>MAXS*0.2;
  var cap=boost?MAXS*NITRO_CAP:MAXS;
  if(boost){nitro=Math.max(0,nitro-dt*0.2);if(!flame)sfx('nitro');flame=1;}else{flame=0;nitro=Math.min(1,nitro+dt*0.035);}
  if(inp.g)speed+=(boost?ACC*1.9:ACC)*dt;else speed+=DEC*dt;
  if(inp.b)speed+=BRK*dt;
  var off=Math.abs(px)>1.02;
  if(off){speed+=OFFD*dt;if(speed>OFFL)speed=Math.max(OFFL,speed+OFFD*dt*2);shake=Math.max(shake,0.12);}
  if(speed<0)speed=0;
  if(speed>cap)speed=Math.max(cap,speed-MAXS*0.5*dt);
  var dx=dt*2.1*sp;
  px+=steer*dx*1.25;
  px-=dx*sp*seg.curve*0.21;
  px=cl(px,-2.4,2.4);
  pos+=speed*dt;if(pos>=TL)pos-=TL;
  dist+=speed*dt/190;
  skyOff-=seg.curve*sp*dt*34;
  addScore(sp*dt*6*comboMult);
  if(invT>0)invT-=dt;if(shake>0)shake-=dt;if(hitFlash>0)hitFlash-=dt;if(popT>0)popT-=dt;
  if(comboT>0){comboT-=dt;if(comboT<=0){combo=0;comboMult=1;}}
  /* السيارات */
  var pp=pos+PZ,i;
  for(i=0;i<cars.length;i++){
    var c=cars[i];c.z+=c.sp*dt;if(c.z>=TL)c.z-=TL;
    var dz=wrapDz(c.z-pp),lat=Math.abs(px-c.off);
    if(state!='play')break;
    var crossed=(c.prev>0&&dz<=0&&c.prev<900);
    if(lat<0.36&&(Math.abs(dz)<210||(crossed&&lat<0.4)))hitCar();
    else if(crossed){gotOvertake(lat<0.7);}
    c.prev=dz;
  }
  hud();engine();
}

/* ============ الرسم ============ */
var P=[];for(var pi=0;pi<=DRAW+1;pi++)P.push({sx:0,sy:0,sw:0,z:0});
function quad(x1,y1,x2,y2,x3,y3,x4,y4,col){cx.fillStyle=col;cx.beginPath();cx.moveTo(x1,y1);cx.lineTo(x2,y2);cx.lineTo(x3,y3);cx.lineTo(x4,y4);cx.closePath();cx.fill();}
function render(){
  cx.setTransform(DPR,0,0,DPR,0,0);
  cx.save();
  if(shake>0)cx.translate(rr(-1,1)*shake*7,rr(-1,1)*shake*5);
  cx.drawImage(BG.sky.c,0,0,W,HOR+2);
  cx.drawImage(BG.sun.c,W/2-77,HOR-92,154,154);
  var tw=W*2,o1=(((skyOff*0.35)%tw)+tw)%tw,o2=(((skyOff*0.8)%tw)+tw)%tw;
  cx.drawImage(BG.far.c,-o1,HOR-BG.far.h,tw,BG.far.h);cx.drawImage(BG.far.c,tw-o1,HOR-BG.far.h,tw,BG.far.h);
  cx.drawImage(BG.near.c,-o2,HOR-BG.near.h,tw,BG.near.h);cx.drawImage(BG.near.c,tw-o2,HOR-BG.near.h,tw,BG.near.h);
  cx.drawImage(BG.glow.c,0,HOR-20,W,22);
  /* الأرض */
  var gg=cx.createLinearGradient(0,HOR,0,H);gg.addColorStop(0,'#2a0b45');gg.addColorStop(1,'#180632');
  cx.fillStyle=gg;cx.fillRect(0,HOR,W,H-HOR);
  /* إسقاط المقاطع */
  var base=Math.floor(pos/SEG),pct=(pos%SEG)/SEG;
  var bseg=segs[base%N],x=0,dx=-(bseg.curve*pct),camX=px*ROADW*FOLLOW,K=H*0.5,n,s1,s2;
  for(n=0;n<=DRAW;n++){
    var z=(base+n)*SEG-pos;if(z<1)z=1;
    var p=P[n];p.z=z;var sc=CAMD/z;
    p.sx=W/2+sc*(-(camX)+x)*W/2*(1);
    p.sy=HOR+sc*CAMH*K;
    p.sw=sc*ROADW*W/2;
    x+=dx;dx+=segs[(base+n)%N].curve;
  }
  /* الرسم من البعيد للقريب */
  for(n=DRAW-1;n>=0;n--){
    var a=P[n],b=P[n+1],sg=segs[(base+n)%N];
    if(a.sy<=b.sy)continue;
    var y1=a.sy,y2=b.sy;if(y2>=H+2&&y1>=H+2)continue;
    var gcol=sg.band?'#210a3b':'#2c0e4d';
    cx.fillStyle=gcol;cx.fillRect(0,y2,W,y1-y2+1);
    var r1=a.sw/Math.max(6,2*LANES),r2=b.sw/Math.max(6,2*LANES);
    var rc=sg.band?'#ff2d95':'#f4f0ff';
    quad(a.sx-a.sw-r1,y1,a.sx-a.sw,y1,b.sx-b.sw,y2,b.sx-b.sw-r2,y2,rc);
    quad(a.sx+a.sw+r1,y1,a.sx+a.sw,y1,b.sx+b.sw,y2,b.sx+b.sw+r2,y2,rc);
    quad(a.sx-a.sw,y1,a.sx+a.sw,y1,b.sx+b.sw,y2,b.sx-b.sw,y2,sg.band?'#2a2640':'#312c4a');
    if(sg.band){
      var lw1=a.sw*2/LANES,lw2=b.sw*2/LANES,ml1=a.sw/34,ml2=b.sw/34,l;
      for(l=1;l<LANES;l++){
        var lx1=a.sx-a.sw+lw1*l,lx2=b.sx-b.sw+lw2*l;
        quad(lx1-ml1,y1,lx1+ml1,y1,lx2+ml2,y2,lx2-ml2,y2,'rgba(235,225,255,.8)');
      }
    }
    if(sg.lamp&&a.sw>5){
      var lh=a.sw*0.9;
      cx.fillStyle='#4a3a70';cx.fillRect(a.sx-a.sw*1.35,y1-lh,Math.max(1,a.sw*0.04),lh);
      cx.fillStyle='rgba(255,230,140,.95)';cx.fillRect(a.sx-a.sw*1.35-a.sw*0.04,y1-lh-a.sw*0.03,a.sw*0.12,Math.max(1,a.sw*0.05));
      cx.fillStyle='#4a3a70';cx.fillRect(a.sx+a.sw*1.32,y1-lh,Math.max(1,a.sw*0.04),lh);
      cx.fillStyle='rgba(255,230,140,.95)';cx.fillRect(a.sx+a.sw*1.28,y1-lh-a.sw*0.03,a.sw*0.12,Math.max(1,a.sw*0.05));
    }
  }
  cx.drawImage(BG.fog.c,0,HOR-6,W,64);
  /* السيارات (من البعيد للقريب) */
  var pp=pos+PZ,list=[],i;
  for(i=0;i<cars.length;i++){
    var c=cars[i],zr=c.z-pos;if(zr<0)zr+=TL;
    if(zr>SEG*2&&zr<SEG*(DRAW-1))list.push([zr,c]);
  }
  list.sort(function(u,v){return v[0]-u[0];});
  for(i=0;i<list.length;i++){
    var zr2=list[i][0],cc=list[i][1],ni=Math.floor((zr2+pct*SEG)/SEG);if(ni>DRAW-1)ni=DRAW-1;if(ni<0)ni=0;
    var pa=P[ni],pb=P[ni+1],t=((zr2+pct*SEG)%SEG)/SEG;
    var sxr=pa.sx+(pb.sx-pa.sx)*t,syr=pa.sy+(pb.sy-pa.sy)*t,swr=pa.sw+(pb.sw-pa.sw)*t;
    var cwid=swr*0.40,chh=cwid*0.575,cxp=sxr+cc.off*swr;
    if(cwid<2||syr>H+chh)continue;
    cx.globalAlpha=zr2>SEG*(DRAW-12)?Math.max(0,(SEG*(DRAW-1)-zr2)/(SEG*11)):1;
    cx.drawImage(BG.cars[cc.col].c,cxp-cwid/2,syr-chh,cwid,chh);
    cx.globalAlpha=1;
  }
  /* سيارة اللاعب */
  var sc0=CAMD/PZ,swP=sc0*ROADW*W/2,pw=swP*0.40,ph=pw*0.575;
  var plx=W/2+(1-FOLLOW)*px*swP,ply=HOR+sc0*CAMH*K+ph*0.06;
  var blink=invT>0&&Math.floor(T*14)%2==0;
  if(!blink){
    cx.save();cx.translate(plx,ply);cx.rotate(steer*0.07);
    if(flame){
      var fl=cx.createLinearGradient(0,-ph*0.25,0,ph*0.7);fl.addColorStop(0,'rgba(255,255,230,.95)');fl.addColorStop(0.4,'rgba(255,190,60,.8)');fl.addColorStop(1,'rgba(255,60,0,0)');
      cx.fillStyle=fl;
      var fh=ph*(0.55+rnd()*0.25);
      cx.beginPath();cx.moveTo(-pw*0.32,-ph*0.2);cx.lineTo(-pw*0.22,-ph*0.2);cx.lineTo(-pw*0.27,fh);cx.closePath();cx.fill();
      cx.beginPath();cx.moveTo(pw*0.22,-ph*0.2);cx.lineTo(pw*0.32,-ph*0.2);cx.lineTo(pw*0.27,fh);cx.closePath();cx.fill();
    }
    cx.drawImage(BG.player.c,-pw/2,-ph,pw,ph);
    cx.restore();
  }
  /* خطوط السرعة */
  if(speed>MAXS*0.9){
    cx.strokeStyle='rgba(255,255,255,'+(0.10+(flame?0.15:0)).toFixed(2)+')';cx.lineWidth=1;cx.beginPath();
    for(i=0;i<8;i++){var lx=rnd()*W,ly=HOR+rnd()*(H-HOR);cx.moveTo(lx,ly);cx.lineTo(lx+(lx-W/2)*0.12,ly+16+rnd()*14);}
    cx.stroke();
  }
  cx.restore();
  /* نصوص اللعبة */
  cx.textAlign='center';
  if(state=='play'||state=='over'){
    if(comboMult>=2){cx.font='bold 17px sans-serif';cx.fillStyle='rgba(0,0,0,.6)';cx.fillText('COMBO x'+comboMult,W/2+1,31);cx.fillStyle='#ffd84a';cx.fillText('COMBO x'+comboMult,W/2,30);}
    if(popT>0){cx.globalAlpha=Math.min(1,popT*2);cx.font='bold 15px sans-serif';cx.fillStyle='#37e8ff';cx.shadowColor='#37e8ff';cx.shadowBlur=10;cx.fillText(popTxt,W/2,H*0.56);cx.shadowBlur=0;cx.globalAlpha=1;}
  }
  if(state=='count'){
    var txt=cdT<1?'3':(cdT<2?'2':(cdT<3?'1':'!GO')),fr=cdT%1;
    cx.globalAlpha=cdT>=3?1:cl(1.3-fr,0.15,1);
    var fs=cdT>=3?64:(78-fr*20);cx.font='bold '+Math.round(fs)+'px sans-serif';
    cx.shadowColor='#ff2d95';cx.shadowBlur=22;cx.fillStyle='#fff';cx.fillText(txt,W/2,H*0.43);
    cx.shadowBlur=0;cx.globalAlpha=1;
  }
  if(hitFlash>0){cx.fillStyle='rgba(255,40,90,'+(hitFlash*1.1).toFixed(2)+')';cx.fillRect(0,0,W,H);}
}

/* ============ الحلقة ============ */
var last=0;
function frame(t){
  var dt=Math.min(0.05,(t-last)/1000||0.016);last=t;
  update(dt);render();
  requestAnimationFrame(frame);
}

/* ============ التحكم ============ */
function press(el,on,off){
  function dn(e){e.preventDefault();unlock();on();el.classList.add('d');}
  function up(e){if(e&&e.preventDefault)e.preventDefault();off();el.classList.remove('d');}
  el.addEventListener('touchstart',dn,{passive:false});
  el.addEventListener('touchend',up,{passive:false});
  el.addEventListener('touchcancel',up,{passive:false});
  el.addEventListener('mousedown',dn);
  el.addEventListener('mouseup',up);
  el.addEventListener('mouseleave',function(){off();el.classList.remove('d');});
  el.addEventListener('contextmenu',function(e){e.preventDefault();});
}
press($('bG'),function(){inp.g=true;},function(){inp.g=false;});
press($('bB'),function(){inp.b=true;},function(){inp.b=false;});
press($('bN'),function(){inp.n=true;},function(){inp.n=false;});
press($('bL'),function(){inp.l=true;},function(){inp.l=false;});
press($('bR'),function(){inp.r=true;},function(){inp.r=false;});
function tap(el,fn){
  var busy=0;
  function go(e){e.preventDefault();var n=Date.now();if(n-busy<300)return;busy=n;fn();}
  el.addEventListener('touchstart',go,{passive:false});
  el.addEventListener('mousedown',go);
}
tap($('bStart'),startRace);
tap($('bAgain'),startRace);
tap($('bS'),function(){muted=!muted;$('bS').textContent=muted?'🔇':'🔊';unlock();if(MG)MG.gain.value=muted?0:0.7;});
tap($('bM'),function(){
  steerMode=steerMode=='wheel'?'arrows':'wheel';
  $('wheel').style.display=steerMode=='wheel'?'block':'none';
  $('arrows').className='arrows'+(steerMode=='wheel'?' hidden':'');
  $('bM').textContent=steerMode=='wheel'?'◄► أزرار':'⊙ عجلة';
  steerIn=0;inp.l=inp.r=false;
});
/* عجلة القيادة */
var wh=$('wheel'),wAng=0,wDown=false;
function wAngle(e){
  var r=wh.getBoundingClientRect(),t=(e.touches&&e.touches[0])||e;
  var dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.height/2);
  return Math.atan2(dx,-dy);
}
function wSet(a){
  a=cl(a,-1.25,1.25);wAng=a;steerIn=a/1.25;
  wh.style.transform='rotate('+(a*57.3).toFixed(1)+'deg)';
}
wh.addEventListener('touchstart',function(e){e.preventDefault();unlock();wDown=true;wSet(wAngle(e));},{passive:false});
wh.addEventListener('touchmove',function(e){e.preventDefault();if(wDown)wSet(wAngle(e));},{passive:false});
function wEnd(e){if(e&&e.preventDefault)e.preventDefault();wDown=false;steerIn=0;wh.style.transition='transform .15s';wSet(0);setTimeout(function(){wh.style.transition='';},170);}
wh.addEventListener('touchend',wEnd,{passive:false});
wh.addEventListener('touchcancel',wEnd,{passive:false});
wh.addEventListener('mousedown',function(e){e.preventDefault();unlock();wDown=true;wSet(wAngle(e));});
document.addEventListener('mousemove',function(e){if(wDown)wSet(wAngle(e));});
document.addEventListener('mouseup',function(){if(wDown)wEnd();});
/* لوحة المفاتيح */
document.addEventListener('keydown',function(e){
  var k=e.key;
  if(k=='ArrowLeft'||k=='a'||k=='A'){inp.l=true;steerMode='arrows';}
  if(k=='ArrowRight'||k=='d'||k=='D'){inp.r=true;steerMode='arrows';}
  if(k=='ArrowUp'||k=='w'||k=='W')inp.g=true;
  if(k=='ArrowDown'||k=='s'||k=='S')inp.b=true;
  if(k==' '||k=='n'||k=='N'){inp.n=true;e.preventDefault();}
  unlock();
});
document.addEventListener('keyup',function(e){
  var k=e.key;
  if(k=='ArrowLeft'||k=='a'||k=='A')inp.l=false;
  if(k=='ArrowRight'||k=='d'||k=='D')inp.r=false;
  if(k=='ArrowUp'||k=='w'||k=='W')inp.g=false;
  if(k=='ArrowDown'||k=='s'||k=='S')inp.b=false;
  if(k==' '||k=='n'||k=='N')inp.n=false;
});
document.addEventListener('visibilitychange',function(){if(document.hidden){inp.g=inp.b=inp.n=inp.l=inp.r=false;}});

buildSky();initCars();
$('best0').textContent=String(best);
hud();
requestAnimationFrame(frame);
})();
</script>
</body>
</html>
`;

const handler = async (m, { conn, sock }) => {
  const client = conn || sock;
  if (!client) return m.reply('❌ خطأ في الاتصال');

  const uniqueId = 'neon-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);

  const data = Buffer.from(JSON.stringify({
    response_id: 'neon-rush-kyrillos',
    sections: [{
      view_model: {
        primitive: {
          __typename: 'GenAIaeacdsnwHtmlPrimitive',
          payload: HTML_PAGE,
          trusted_sources: ['nixel.dev']
        },
        __typename: 'GenAISingleLayoutViewModel'
      }
    }]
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
            proofs: [{
              version: 1,
              useCase: 1,
              signature: 'TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LVZlcmlmaWNhdGlvblNpZ25hdHVyZS5NZXRhZGF0YeN55YRyad2+ZA==',
              certificateChain: [
                'TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LUNlcnRpZmljYXRlQ2hhaW4uTWV0YWRhdGEOvtJr968bbpKdZreOTwkk9aPN++XPE60RfuzNLkXXc7LE8BOkJOWRpo2oNXaRJ3uCNJ43HY3A+oetnvHSfcxWqmvvTSrBOI5V1NOD6RMsZ/st1XVPUx83AGps1l5jYBOYzqMNy6un2tToJ2Bt9bXRo29tWLZTu8m7TNY/hISwVpVc5tjSet5U7btPN+dMIx2UvykB1jcbWGsdklheeuz8RXSStNXzeaGvsf1lpZ/ugLE4b2BdmlRNKrY6zLE4qFtRYQoS7axOyQX+4QUyN2m9bfm7urQmn+QRSXJwMO7X5kAJJLbkVGJFt9Pm9VXPwQVrK2aaqiXlpusj+7DfDw00OULmYMmZDTqXM0nUVLxj13z0LhMQoQhhNG8utdUn4uKOFceliTZ/xiP+A54GnX9620641bqw3ctfh9NNXPsTEK8hAUD7FDqUhVntHmoEYYEHq8X1tHHZYP49/f2iezTiE8AUaoZo42/jIWQIKohOGNUib2hEqMkW8NsR8vPihvNuqPc0zKZcl6359YFQdjiiW8kCRD/rsDOr9v1eYLFZKYloFyzFqEgj+jcG/V47elOjShJ5CCPwatXwP6HIloVwtgygFsnOFmCg6Ojoivfoz8Nw1qxFwg5OU2cq/1WbWNELKnaFg4eUWCAIJ/3ZIJsEPkgemZxGhE+hdiNn9dkQYBJs1kx2BxdIkJmQ9vJSKkrMz6lTxZM3IJ9mhmKS6zYdU1ppeAao0/ayte997DQParb/AHLN79g0iW1ad0z8ir5jAl0q3a+UZPTSa4YiSqC2PZ/gfxG5wvL2mKmeKowG0RXjmEp5iNxrni+T/HRLZOoH7y0DQ24nMCPg',
                'TklYRUwuTWVzc2FnZUJ1aWxkZXJWNC43LUNlcnRpZmljYXRlQ2hhaW4uTWV0YWRhdGHsL0Ccm0ELINFZ2IaBhKaeWnVuh0o6nZLCioCn9xpSADzwIS5VCWO+1eVXT2atJOyf7FYlpB0/JA3Us+aQtekuIkHu/zBXijORZ4ClF4+sF3cSTNg6gY/+6iwLK/zs3bMg+GeJrcI65vXfs95Shxlb2Rd5GRT2/2yBmR6Zkf5QwMJuptUHWtM26WY7/xlkEKGFYDZVqOSylusiOzSALa815zC6dCiHoJNLBEKMlaZZQOk57/+OYoU5zzTaEgLhyvNFHSyAlyLQ3SGFtVHAaJZHSmmSPyJowCOB+92Gkk6SWVMsk6FbU8QJWFtlhzV/W/gZ7WzUlS/AKgN0th9/cq20ToFkW7X9c+rtYavufmuieqFhXgaMD8AGsoN9QC/HzNC9D1nydPfFYEUr9BHVy2nF5gM58Y59r2rT8p5LPARIkUp8g+5DLhyW0tdZFZ1305o4AHCayZnp5rjcU2Xi/c1Qf/djBGakmijlMs4aMzKJYD0c4Q8jdI7sNyd876K2wRD+L6KeD2QB3PtCS4P7BWAl5gh5CJ6ZBrwcaKXZqcSjEwm52MqVCgYZdapAaNYUy/QndttjLOG0wxxwuX1hIhMjPnIKZR1kwnqD5EqlHpilrnojRZvjVGN4zEKmilS8rNstt4HHs/D849W+Q6LRVWiWMs0cT2IugrX+Skxd8En7Gq52UEmuVBrSTpN+UpIu20NsVb9lsvuYh3XO441606tOEY2eKcZJdTtqrOTNqbbTk0zVn1yhbOCvmfctBNDhTwaC5QMi0P9wjU5XI9SBtkdQLizc5oqpoiHeqgb8+aJHVLcbgIJ/KLZKtRWFDfzRNM02Csx4etUUapVd2NA/L0oMs/O5T9sVj9FBJ7q99GWr3PVmxJb36mHZLXC4k1gGN9swE0LtzYsUdT5tUo9ri/hS3W/SM+F1p4Kh4QIgRcG3ciIHGN44bnDh3HDCz0fDnzKYw0bclMxZPctEyJ5gEOPF6OAkjD9dEaRGq/tEPf1k9Aub+v2dEjnfrYWAm4E5Zfhs2Xh0CT0k+SzhgKd0K/46ChJ20G5+blwpIvahvTVS68+aVIX6CwXs4tcVx6FnmVsMOOkIasfaqQLZYbNBkuLoZnQAq4j8yRekrQ=='
              ]
            }]
          }
        }
      },
      botForwardedMessage: {
        message: {
          richResponseMessage: {
            messageType: 1,
            submessages: [{
              messageType: 2,
              messageText: '🏎️ NEON RUSH — سباق النيون جاهز!'
            }],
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

handler.command = ['نيون', 'neon', 'سباق_نيون', 'outrun', 'تحدي_السرعة'];
handler.category = 'games';
handler.help = ['نيون', 'neon'];
handler.tags = ['العاب'];
handler.usePrefix = true;

export default handler;