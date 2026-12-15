/* ================= v16: rozbudowane animacje (silnik cząsteczek na płótnie) ================= */
const VT={ /* wygląd wg typu obrażeń: rdzeń, krawędź, rodzaj cząsteczek */
  fire:{c:'#ffb347',e:'#ff4a1a',p:'ember',smoke:1},cold:{c:'#e8fbff',e:'#6fd3ff',p:'flake'},lightning:{c:'#ffffff',e:'#a98cff',p:'spark',zig:1},thunder:{c:'#e8ecff',e:'#8fa0ff',p:'ring'},
  acid:{c:'#e6ff8a',e:'#7fd12a',p:'drip'},poison:{c:'#c8f08a',e:'#5aa02a',p:'mist'},necrotic:{c:'#d8b0ff',e:'#4a1a6a',p:'wisp'},radiant:{c:'#fffbe0',e:'#ffd24a',p:'ray'},
  psychic:{c:'#ffd0f0',e:'#ff5ad0',p:'ripple'},force:{c:'#e6e9ff',e:'#6a7aff',p:'rune'},healing:{c:'#eaffea',e:'#4fd07a',p:'plus'},temphp:{c:'#e0fbff',e:'#4fc0d0',p:'plus'},
  slashing:{c:'#ffffff',e:'#c8d0e0',p:'spark'},piercing:{c:'#ffffff',e:'#c8d0e0',p:'spark'},bludgeoning:{c:'#fff4e0',e:'#c8b090',p:'dust'}};
const vt=k=>VT[k]||VT.force;
const VX={cv:null,ctx:null,ps:[],fx:[],raf:0,last:0};
function vxCanvas(){const m=$('#map');if(!m)return null;let cv=$('#vfxCv');if(!cv){cv=document.createElement('canvas');cv.id='vfxCv';m.append(cv);VX.cv=cv;VX.ctx=cv.getContext('2d')}
  if(cv.width!==S.w||cv.height!==S.h){cv.width=S.w;cv.height=S.h}cv.style.cssText=`position:absolute;left:0;top:0;width:${S.w}px;height:${S.h}px;pointer-events:none;z-index:13`;VX.cv=cv;VX.ctx=cv.getContext('2d');return cv}
const R=(a,b)=>a+Math.random()*(b-a);
{const _g=CanvasRenderingContext2D.prototype;if(!_g.__vxSafe){const rg=_g.createRadialGradient,ar=_g.arc;_g.createRadialGradient=function(a,b,r0,c,d,r1){return rg.call(this,a,b,Math.max(0,r0||0),c,d,Math.max(.01,r1||0))};_g.arc=function(x,y,r,...z){return ar.call(this,x,y,Math.max(0,r||0),...z)};_g.__vxSafe=1}}
function P(o){if(VX.ps.length>1800)return;VX.ps.push(Object.assign({vx:0,vy:0,g:0,dr:.98,life:1,max:1,sz:3,a:1,rot:R(0,6.28),vr:0,add:1},o));vxRun()}
function FX_(o){VX.fx.push(Object.assign({t:0},o));vxRun()}
function vxRun(){if(VX.raf||reduceMo)return;vxCanvas();VX.last=performance.now();VX.raf=requestAnimationFrame(vxLoop)}
function vxLoop(now){const dt=Math.min(.05,(now-VX.last)/1000);VX.last=now;const c=VX.ctx;if(!c){VX.raf=0;return}c.clearRect(0,0,VX.cv.width,VX.cv.height);
  try{zoneAmbient(dt)}catch(e){}
  VX.fx=VX.fx.filter(f=>{f.t+=dt;const k=f.t/f.dur;try{if(k>=1){f.end&&f.end();return false}f.draw(c,k,dt)}catch(e){console.warn('vfx',e);return false}return true});
  VX.ps=VX.ps.filter(p=>{p.life-=dt;if(p.life<=0)return false;p.vx*=p.dr;p.vy=p.vy*p.dr+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;try{drawP(c,p)}catch(e){return false}return true});
  if(VX.ps.length||VX.fx.length||zones().length)VX.raf=requestAnimationFrame(vxLoop);else{VX.raf=0;c.clearRect(0,0,VX.cv.width,VX.cv.height)}}
function drawP(c,p){const k=p.life/p.max,a=p.a*Math.min(1,k*1.6);c.save();c.globalCompositeOperation=p.add?'lighter':'source-over';c.globalAlpha=Math.max(0,a);c.translate(p.x,p.y);c.rotate(p.rot);
  const s=p.sz*(p.grow?1+(1-k)*p.grow:1);
  switch(p.t){
    case 'smoke':c.fillStyle=p.col;c.globalAlpha=a*.35;c.beginPath();c.arc(0,0,s,0,7);c.fill();break;
    case 'flake':c.strokeStyle=p.col;c.lineWidth=1.4;for(let i=0;i<3;i++){c.rotate(Math.PI/3);c.beginPath();c.moveTo(-s,0);c.lineTo(s,0);c.stroke()}break;
    case 'spark':c.strokeStyle=p.col;c.lineWidth=Math.max(1,s*.5);c.beginPath();c.moveTo(0,0);c.lineTo(-p.vx*.03,-p.vy*.03);c.stroke();break;
    case 'plus':c.fillStyle=p.col;c.fillRect(-s/2,-s*1.5,s,s*3);c.fillRect(-s*1.5,-s/2,s*3,s);break;
    case 'rune':c.strokeStyle=p.col;c.lineWidth=1.5;c.beginPath();c.moveTo(-s,s);c.lineTo(0,-s);c.lineTo(s,s);c.moveTo(-s*.6,s*.2);c.lineTo(s*.6,s*.2);c.stroke();break;
    case 'ring':c.strokeStyle=p.col;c.lineWidth=2;c.beginPath();c.arc(0,0,s,0,7);c.stroke();break;
    case 'drip':c.fillStyle=p.col;c.beginPath();c.ellipse(0,0,s*.7,s,0,0,7);c.fill();break;
    default:{const g=c.createRadialGradient(0,0,0,0,0,s);g.addColorStop(0,p.core||'#fff');g.addColorStop(.35,p.col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,s,0,7);c.fill()}}
  c.restore()}
/* emitery wg typu */
function emit(x,y,type,n,spd,o){const T=vt(type);o=o||{};for(let i=0;i<n;i++){const a=R(0,6.28),v=R(.2,1)*spd,life=R(.35,.9)*(o.life||1);
  const base={x:x+R(-2,2),y:y+R(-2,2),vx:Math.cos(a)*v+(o.vx||0),vy:Math.sin(a)*v+(o.vy||0),life,max:life,col:Math.random()<.5?T.c:T.e,core:T.c,sz:R(2,5)*(o.sz||1)};
  switch(T.p){case 'ember':P(Object.assign(base,{g:-60,dr:.95}));if(T.smoke&&Math.random()<.25)P({x,y,vx:R(-20,20),vy:R(-40,-10),life:1.6,max:1.6,sz:R(8,16),grow:1.5,t:'smoke',col:'#3a3030',add:0});break;
    case 'flake':P(Object.assign(base,{t:'flake',vr:R(-4,4),g:40,dr:.94,col:T.c}));break;
    case 'spark':P(Object.assign(base,{t:'spark',vx:base.vx*2,vy:base.vy*2,dr:.9,col:T.c}));break;
    case 'drip':P(Object.assign(base,{t:'drip',g:300,dr:.97}));break;
    case 'mist':P(Object.assign(base,{t:'smoke',sz:R(8,14),grow:1.2,add:1,col:T.e,vx:base.vx*.4,vy:base.vy*.4}));break;
    case 'wisp':P(Object.assign(base,{g:-40,dr:.93,vr:R(-2,2),sz:R(3,7)}));break;
    case 'ray':P(Object.assign(base,{t:'spark',vx:base.vx*1.6,vy:base.vy*1.6,col:T.e}));break;
    case 'ripple':P(Object.assign(base,{t:'ring',vx:0,vy:0,sz:R(4,10),grow:3,col:T.e}));break;
    case 'rune':P(Object.assign(base,{t:'rune',vr:R(-3,3),dr:.92,col:T.e}));break;
    case 'plus':P(Object.assign(base,{t:'plus',vx:R(-15,15),vy:R(-60,-25),g:-10,col:T.e,sz:R(2,3.5)}));break;
    case 'dust':P(Object.assign(base,{t:'smoke',add:0,col:'#9a8a70',sz:R(4,8),grow:1}));break;
    default:P(base)}}}
/* ---- efekty ---- */
function vRing(p,r,col,dur,w){FX_({dur:dur||.6,draw:(c,k)=>{c.save();c.globalCompositeOperation='lighter';c.globalAlpha=1-k;c.strokeStyle=col;c.lineWidth=(w||4)*(1-k)+1;c.beginPath();c.arc(p.x,p.y,r*(.15+.85*Math.sqrt(k)),0,7);c.stroke();c.restore()}})}
function vFlash(p,r,col,dur){FX_({dur:dur||.35,draw:(c,k)=>{const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,`rgba(255,255,255,${.9*(1-k)})`);g.addColorStop(.3,col);g.addColorStop(1,'rgba(0,0,0,0)');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=1-k;c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,r,0,7);c.fill();c.restore()}})}
function vText(p,txt,col,size){FX_({dur:1.3,draw:(c,k)=>{c.save();c.globalAlpha=k<.15?k/.15:1-Math.max(0,(k-.6)/.4);const s=size*(k<.15?.6+k*3:1);c.font=`900 ${s}px Georgia,serif`;c.textAlign='center';c.lineWidth=5;c.strokeStyle='#000';c.strokeText(txt,p.x,p.y-30-k*25);c.fillStyle=col;c.fillText(txt,p.x,p.y-30-k*25);c.restore()}})}
function zigPts(a,b,n,amp){const pts=[a];for(let i=1;i<n;i++){const k=i/n,nx=-(b.y-a.y),ny=b.x-a.x,L=Math.hypot(nx,ny)||1,o=R(-amp,amp);pts.push({x:a.x+(b.x-a.x)*k+nx/L*o,y:a.y+(b.y-a.y)*k+ny/L*o})}pts.push(b);return pts}
function vLightning(a,b,col,dur){let pts=zigPts(a,b,12,14),acc=0;FX_({dur:dur||.45,draw:(c,k,dt)=>{acc+=dt;if(acc>.05){acc=0;pts=zigPts(a,b,12,14)}c.save();c.globalCompositeOperation='lighter';[[8,col,.35],[3,'#fff',.95]].forEach(([w,cl,al])=>{c.globalAlpha=al*(1-k*.7);c.strokeStyle=cl;c.lineWidth=w;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke()});c.restore()}})}
function vBeam(a,b,type,dur){const T=vt(type);FX_({dur:dur||.55,draw:(c,k)=>{c.save();c.globalCompositeOperation='lighter';const w=k<.2?k/.2:1-(k-.2)/.8;[[16,T.e,.3],[7,T.c,.8],[2,'#fff',1]].forEach(([lw,cl,al])=>{c.globalAlpha=al*w;c.strokeStyle=cl;c.lineWidth=lw;c.lineCap='round';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()});c.restore();
  if(Math.random()<.6){const t=Math.random();emit(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,type,1,40)}}})}
/* pocisk: prosto, łukiem albo zakręcony (Magic Missile); emituje ślad i wywołuje trafienie */
function vBolt(a,b,type,o){o=o||{};const T=vt(type),dur=o.dur||Math.max(.25,Math.hypot(b.x-a.x,b.y-a.y)/(o.speed||900)),arc=o.arc||0,curl=o.curl||0;const sz=o.size||9;
  FX_({dur,draw:(c,k)=>{const e=o.ease?k*k:k,x=a.x+(b.x-a.x)*e+(curl?Math.sin(k*Math.PI)*curl*-(b.y-a.y)/Math.hypot(b.x-a.x,b.y-a.y||1):0),y=a.y+(b.y-a.y)*e-Math.sin(k*Math.PI)*arc+(curl?Math.sin(k*Math.PI)*curl*(b.x-a.x)/Math.hypot(b.x-a.x||1,b.y-a.y):0);
    const g=c.createRadialGradient(x,y,0,x,y,sz*2.2);g.addColorStop(0,'#fff');g.addColorStop(.3,T.c);g.addColorStop(.6,T.e);g.addColorStop(1,'rgba(0,0,0,0)');c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;c.beginPath();c.arc(x,y,sz*2.2,0,7);c.fill();c.restore();
    emit(x,y,type,o.trail||2,25,{life:.7,sz:.8})},end:()=>o.hit&&o.hit()})}
function vArrow(a,b,hit,cb){const ang=Math.atan2(b.y-a.y,b.x-a.x),miss=!hit,tb=miss?{x:b.x+Math.cos(ang+.5)*40+R(-10,10),y:b.y+Math.sin(ang+.5)*40}:b,d=Math.hypot(tb.x-a.x,tb.y-a.y)/1400;
  FX_({dur:Math.max(.15,d),draw:(c,k)=>{const x=a.x+(tb.x-a.x)*k,y=a.y+(tb.y-a.y)*k;c.save();c.translate(x,y);c.rotate(ang);c.strokeStyle='#e8dcc0';c.lineWidth=2;c.beginPath();c.moveTo(-22,0);c.lineTo(4,0);c.stroke();c.fillStyle='#ddd';c.beginPath();c.moveTo(8,0);c.lineTo(2,-3);c.lineTo(2,3);c.fill();
    c.globalAlpha=.4;c.strokeStyle='#fff';c.lineWidth=1;c.beginPath();c.moveTo(-60,0);c.lineTo(-22,0);c.stroke();c.restore()},end:cb})}
function vSlash(att,tgt,type,crit){const T=vt(type),a=Math.atan2(tgt.y-att.y,tgt.x-att.x),r=S.grid*.75,flip=Math.random()<.5?1:-1;
  FX_({dur:.3,draw:(c,k)=>{c.save();c.globalCompositeOperation='lighter';c.translate(tgt.x,tgt.y);const s=a-1.2*flip,e=s+2.4*flip*k;[[crit?14:9,T.e,.35],[crit?5:3,'#fff',.95]].forEach(([w,cl,al])=>{c.globalAlpha=al*(1-k*.5);c.strokeStyle=cl;c.lineWidth=w;c.lineCap='round';c.beginPath();c.arc(-Math.cos(a)*r*.4,-Math.sin(a)*r*.4,r,s,e,flip<0);c.stroke()});c.restore()}});
  setTimeout(()=>{emit(tgt.x,tgt.y,type==='bludgeoning'?'bludgeoning':'slashing',crit?26:12,crit?260:170);vFlash(tgt,S.grid*(crit?1.1:.6),T.e,.25)},120)}
function knock(id,from,px){const e=$('#t'+id);if(!e||reduceMo)return;const t=tokById(id);if(!t)return;const c=tokenCenter(t),a=Math.atan2(c.y-from.y,c.x-from.x);
  e.animate([{translate:'0 0'},{translate:`${Math.cos(a)*px}px ${Math.sin(a)*px}px`},{translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.8,.3,1)'})}
function dodge(id,from){const e=$('#t'+id);if(!e||reduceMo)return;const t=tokById(id);if(!t)return;const c=tokenCenter(t),a=Math.atan2(c.y-from.y,c.x-from.x)+Math.PI/2*(Math.random()<.5?1:-1);
  e.animate([{translate:'0 0'},{translate:`${Math.cos(a)*14}px ${Math.sin(a)*14}px`},{translate:'0 0'}],{duration:320,easing:'ease-out'})}
function vExplode(p,r,type,big){const T=vt(type);vFlash(p,r*1.1,T.e,.45);vRing(p,r,T.e,.7,6);vRing(p,r*.7,T.c,.5,3);emit(p.x,p.y,type,Math.min(120,Math.round(r/2.5)+20),r*2.2,{sz:big?1.6:1.2,life:1.2});
  if(type==='fire'){for(let i=0;i<14;i++)P({x:p.x+R(-r*.5,r*.5),y:p.y+R(-r*.5,r*.5),vx:R(-30,30),vy:R(-70,-20),life:2.2,max:2.2,sz:R(14,28),grow:1.8,t:'smoke',col:'#2a2222',add:0});scorch(p,r)}if(big)aShake()}
function scorch(p,r){FX_({dur:4,draw:(c,k)=>{c.save();c.globalAlpha=.35*(1-k);const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r*.8);g.addColorStop(0,'#1a0f08');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,r*.8,0,7);c.fill();c.restore()}})}
function vCone(o,b,len,type){const a=Math.atan2(b.y-o.y,b.x-o.x),T=vt(type);FX_({dur:.7,draw:(c,k)=>{c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.45*(1-k);const L=len*Math.min(1,k*2.2),g=c.createRadialGradient(o.x,o.y,0,o.x,o.y,L);g.addColorStop(0,T.c);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.moveTo(o.x,o.y);c.arc(o.x,o.y,L,a-.52,a+.52);c.closePath();c.fill();c.restore();
  for(let i=0;i<5;i++){const aa=a+R(-.5,.5),v=R(.4,1)*len*2.2;P({x:o.x,y:o.y,vx:Math.cos(aa)*v,vy:Math.sin(aa)*v,life:.45,max:.45,sz:R(3,7),col:Math.random()<.5?T.c:T.e,core:T.c,dr:.95})}}})}
function vColumn(p,r,type){const T=vt(type);FX_({dur:.9,draw:(c,k)=>{c.save();c.globalCompositeOperation='lighter';c.globalAlpha=(k<.2?k/.2:1-(k-.2)/.8)*.6;const g=c.createLinearGradient(p.x,p.y-r*3,p.x,p.y);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,T.c);c.fillStyle=g;c.fillRect(p.x-r*.8,p.y-r*3,r*1.6,r*3);c.restore();
  for(let i=0;i<4;i++)P({x:p.x+R(-r*.8,r*.8),y:p.y-r*2.5,vx:0,vy:R(400,700),life:.5,max:.5,sz:R(2,4),t:'spark',col:T.c})}});setTimeout(()=>vExplode(p,r,type,false),300)}
function vHeal(p,type){const T=vt(type||'healing');vRing(p,S.grid*.9,T.e,.9,3);for(let i=0;i<22;i++)setTimeout(()=>emit(p.x+R(-S.grid*.4,S.grid*.4),p.y+R(-5,S.grid*.3),type||'healing',1,10),i*30);vFlash(p,S.grid,T.e,.6)}
function vShield(p){FX_({dur:.8,draw:(c,k)=>{c.save();c.globalCompositeOperation='lighter';c.globalAlpha=1-k;c.strokeStyle='#8fb0ff';c.lineWidth=3;const r=S.grid*.8;c.beginPath();for(let i=0;i<=6;i++){const a=i/6*6.283+k;c.lineTo(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r)}c.stroke();c.fillStyle='rgba(120,160,255,.15)';c.fill();c.restore()}})}
function vCondition(p,icon,col){vRing(p,S.grid*.7,col||'#c9b2ff',.6,3);vText(p,icon,col||'#fff',26);emit(p.x,p.y,'force',10,80)}
function vDeath(id){const t=tokById(id);if(!t)return;const p=tokenCenter(t);emit(p.x,p.y,'necrotic',30,90,{life:1.4});vRing(p,S.grid,'#888',.9,4);const e=$('#t'+id);if(e&&!reduceMo)e.animate([{transform:'scale(1)',filter:'none'},{transform:'scale(1.15)',filter:'brightness(2)'},{transform:'scale(.92)',filter:'grayscale(1)'}],{duration:700})}
/* strefy: ciągły efekt otoczenia */
let zAcc=0;function zoneAmbient(dt){zAcc+=dt;if(zAcc<.06)return;zAcc=0;zones().forEach(z=>{const p=zoneCenter(z),col=z.col||'#fff';
  if(z.sh==='line'){const t=Math.random(),x=z.x1+(z.x2-z.x1)*t,y=z.y1+(z.y2-z.y1)*t;emit(x,y,z.sid==='wall-of-fire'?'fire':z.sid==='wall-of-ice'?'cold':z.sid==='blade-barrier'?'slashing':'force',1,30,{life:.8});return}
  const r=z.sh==='cube'?z.s/2:z.r,a=R(0,6.28),d=Math.sqrt(Math.random())*r,x=(z.sh==='cube'?z.x+z.s/2:p.x)+Math.cos(a)*d,y=(z.sh==='cube'?z.y+z.s/2:p.y)+Math.sin(a)*d;
  const ty={'spirit-guardians':'radiant',moonbeam:'radiant','cloudkill':'poison','stinking-cloud':'poison','incendiary-cloud':'fire','insect-plague':'bludgeoning','sleet-storm':'cold','black-tentacles':'necrotic',web:'cold',darkness:'necrotic','fog-cloud':'bludgeoning',silence:'force','spike-growth':'bludgeoning',grease:'acid',entangle:'poison'}[z.sid]||'force';
  if(z.sid==='spirit-guardians'){const t=performance.now()/600;for(let i=0;i<3;i++){const aa=t+i*2.09;P({x:p.x+Math.cos(aa)*r*.8,y:p.y+Math.sin(aa)*r*.8,life:.35,max:.35,sz:6,col:'#ffd24a',core:'#fff'})}return}
  if(z.sid==='moonbeam'){P({x,y:y-r,vx:0,vy:120,life:.6,max:.6,sz:3,t:'spark',col:'#dfe8ff'});return}
  if(z.sid==='darkness'||z.sid==='fog-cloud'){P({x,y,vx:R(-8,8),vy:R(-8,8),life:1.6,max:1.6,sz:R(10,18),grow:.6,t:'smoke',add:0,col:z.sid==='darkness'?'#000':'#9aa0b0'});return}
  emit(x,y,ty,1,20,{life:.9,sz:.8})})}
/* ---- podpięcie pod ataki i czary ---- */
const ctr2=id=>{const t=tokById(id);return t?tokenCenter(t):null};
animAtk=function(a){
  const A=ctr2(a.aid),type=a.dt||'slashing';(a.res||[]).forEach((x,i)=>{const B=ctr2(x.id);if(!B)return;const d=i*160,dmg=(x.parts||[]).reduce((s,p)=>s+p[0],0),hit=x.out==='hit'||x.out==='crit'||x.out==='fail'||x.t==='z',crit=x.out==='crit',ty=(x.parts&&x.parts[0]&&x.parts[0][1])||type;
    setTimeout(()=>{
      if(a.who==='zone'||x.t==='z'){vExplode(B,S.grid*.6,ty,false);sfx(typeSfx(ty));return}
      if(x.t==='s'){if(A){if(/breath|cone|oddech/i.test(a.wn)){vCone(A,B,Math.hypot(B.x-A.x,B.y-A.y)+S.grid,ty)}else vBolt(A,B,ty,{dur:.3})}setTimeout(()=>{vExplode(B,S.grid*.7,ty,false);if(dmg)knock(x.id,A||B,8)},280);sfx(typeSfx(ty));return}
      if(!A)return;
      if(a.melee!==false){sfx('swing');if(hit){setTimeout(()=>{vSlash(A,B,ty,crit);knock(x.id,A,crit?22:12);sfx(crit?'crit':'hit');if(crit){vText(B,tr('critBig'),'#ffd24a',34);aShake()}},110)}else setTimeout(()=>{dodge(x.id,A);vRing(B,S.grid*.5,'#c9cfe4',.35,2);sfx('miss')},110)}
      else{sfx('shoot');const arrow=/bow|crossbow|sling|dart|łuk|kusza/i.test(a.wn);const done=()=>{if(hit){vFlash(B,S.grid*.5,vt(ty).e,.25);emit(B.x,B.y,ty,crit?22:10,crit?220:140);knock(x.id,A,crit?16:8);sfx(crit?'crit':'hit');if(crit){vText(B,tr('critBig'),'#ffd24a',34);aShake()}}else{dodge(x.id,A);sfx('miss')}};
        if(arrow)vArrow(A,B,hit,done);else vBolt(A,hit?B:{x:B.x+R(-40,40),y:B.y+R(-40,40)},ty,{hit:done,dur:.3})}},d)})};
animCast=function(a){
  const def=getSpell(a.sid)||{},ty=a.type||def.type||(/heal|cure|healing/i.test(def.name||'')?'healing':(def.school==='necromancy'?'necrotic':def.school==='enchantment'?'psychic':def.school==='evocation'?'force':def.school==='abjuration'?'radiant':'force')),C=ctr2(a.cid),ids=a.ids||[];
  if(C){vRing(C,S.grid*.7,vt(ty).e,.5,3);emit(C.x,C.y,ty,10,60)}
  const heal=a.type==='healing'||a.type==='temphp';
  if(heal){ids.forEach((id,i)=>{const p=ctr2(id);if(!p)return;setTimeout(()=>{if(C&&Math.hypot(p.x-C.x,p.y-C.y)>S.grid*1.5)vBolt(C,p,a.type,{dur:.35,size:6,hit:()=>vHeal(p,a.type)});else vHeal(p,a.type)},i*120)});sfx('heal');return}
  const sh=def.shape,g=a.geo;
  if(g&&(sh==='circle'||sh==='cube')){const p=g.sh==='cube'?{x:g.x+g.s/2,y:g.y+g.s/2}:{x:g.x,y:g.y},r=g.sh==='cube'?g.s*.7:g.r,far=C&&Math.hypot(p.x-C.x,p.y-C.y)>S.grid*1.5;
    const boom=()=>{if(/storm|moon|flame strike|meteor|column|sun/i.test(def.name||''))vColumn(p,r,ty);else vExplode(p,r,ty,r>S.grid*1.4);sfx(ty==='fire'?'boom':typeSfx(ty))};
    if(far&&ZONES[a.sid]===undefined){sfx('shoot');vBolt(C,p,ty,{arc:Math.min(160,Math.hypot(p.x-C.x,p.y-C.y)*.35),dur:.55,ease:1,size:11,trail:3,hit:boom})}else boom();return}
  if((sh==='cone'||sh==='line')&&C){const tg=ids.map(ctr2).filter(Boolean);const far=tg.length?tg.reduce((m,p)=>Math.hypot(p.x-C.x,p.y-C.y)>Math.hypot(m.x-C.x,m.y-C.y)?p:m,tg[0]):{x:C.x+S.grid*3,y:C.y};
    const len=(def.size||15)*S.grid/5,ang=Math.atan2(far.y-C.y,far.x-C.x),end={x:C.x+Math.cos(ang)*len,y:C.y+Math.sin(ang)*len};
    if(sh==='cone')vCone(C,end,len,ty);else if(ty==='lightning')vLightning(C,end,vt(ty).e,.5);else vBeam(C,end,ty,.6);
    tg.forEach((p,i)=>setTimeout(()=>{emit(p.x,p.y,ty,12,120);vFlash(p,S.grid*.5,vt(ty).e,.25)},250+i*40));sfx(typeSfx(ty));return}
  if(!C){ids.forEach(id=>{const p=ctr2(id);if(p)vExplode(p,S.grid*.5,ty,false)});return}
  const hits={};(a.atk||[]).forEach(x=>hits[x[0]]=(hits[x[0]]||[]).concat([x[4]]));
  const mm=/magic missile/i.test(def.name||''),list=mm?(a.atk&&a.atk.length?a.atk.map(x=>x[0]):ids):[...new Set(ids)];
  list.forEach((id,i)=>{const p=ctr2(id);if(!p)return;const out=(hits[id]||[])[0],miss=out==='miss';const tgt=miss?{x:p.x+R(-45,45),y:p.y+R(-45,45)}:p;
    setTimeout(()=>{
      if(ty==='lightning'||/ray of|eldritch|beam|sacred|guiding/i.test(def.name||'')&&!mm){if(ty==='lightning')vLightning(C,tgt,vt(ty).e,.35);else vBeam(C,tgt,ty,.45);setTimeout(()=>{if(!miss){emit(p.x,p.y,ty,14,140);vFlash(p,S.grid*.5,vt(ty).e,.3);knock(id,C,8)}else dodge(id,C)},120)}
      else if(!def.dice&&!a.type){vRing(p,S.grid*.8,vt(ty).e,.7,3);emit(p.x,p.y,ty,18,70)}
      else vBolt(C,tgt,ty,{curl:mm?R(-60,60):0,dur:mm?.45:.32,size:mm?6:9,hit:()=>{if(!miss){emit(p.x,p.y,ty,16,150);vFlash(p,S.grid*.55,vt(ty).e,.3);knock(id,C,10)}else dodge(id,C)}});
      sfx(mm?'force':typeSfx(ty),0)},i*(mm?110:150))});
};
/* nowe stany, śmierć, Shield — wykrywane po zmianie arkusza */
const FXI={};const condIcon=c=>(CONDS[c]||CONDS.custom)[0];
const _ap21=apply;
apply=function(a){const snap={};if(a.k==='sp')(a.list||[{id:a.id}]).forEach(x=>{const t=tokById(x.id);if(t&&t.sheet)snap[x.id]={fx:new Set(fxOf(t).map(f=>f.id)),dead:!!(t.sheet.dead||(t.sheet.death&&t.sheet.death.dead)),down:t.sheet.hp===0}});
  _ap21(a);
  if(a.k==='zone'||a.k==='state')setTimeout(vxRun,50);
  if(a.k==='sp')Object.keys(snap).forEach(id=>{const t=tokById(id);if(!t||!t.sheet)return;const p=tokenCenter(t),o=snap[id];
    fxOf(t).filter(f=>!o.fx.has(f.id)).forEach((f,i)=>setTimeout(()=>{if(f.n==='Shield')vShield(p);else if(f.c!=='custom'||f.n)vCondition(p,condIcon(f.c),'#e6d0ff')},i*150));
    if(!o.dead&&(t.sheet.dead||(t.sheet.death&&t.sheet.death.dead)))vDeath(id)});};
addI18n({critBig:'CRITICAL!'},{critBig:'KRYTYK!'});
