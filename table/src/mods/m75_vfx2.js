
/* ================= m75: lepsza jakość efektów — ostre płótno (HiDPI/zoom), poświaty ze sprite'ów, nowe promienie, pociski, błyskawice i eksplozje ================= */
/* --- płótno w rozdzielczości ekranu (z uwzględnieniem przybliżenia mapy) --- */
VX.k=1;
vxCanvas=function(){const m=$('#map');if(!m)return null;let cv=$('#vfxCv');if(!cv){cv=document.createElement('canvas');cv.id='vfxCv';m.append(cv)}
  const z=(typeof V!=='undefined'&&V&&V.z)||1;let k=Math.min(3,(window.devicePixelRatio||1)*Math.max(1,z));const maxPx=16e6;if(S.w*S.h*k*k>maxPx)k=Math.max(1,Math.sqrt(maxPx/(S.w*S.h)));k=Math.round(k*4)/4;
  const W=Math.round(S.w*k),H=Math.round(S.h*k);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  cv.style.cssText=`position:absolute;left:0;top:0;width:${S.w}px;height:${S.h}px;pointer-events:none;z-index:13`;VX.cv=cv;VX.ctx=cv.getContext('2d');VX.k=k;VX.ctx.setTransform(k,0,0,k,0,0);return cv};
/* --- sprite'y poświaty i dymu (rysowane raz, potem tylko kopiowane — dużo szybciej niż gradient na każdą cząsteczkę) --- */
const SPR={};
function hexA(h,a){h=String(h||'#fff');if(h[0]!=='#')return h;if(h.length===4)h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];const n=parseInt(h.slice(1,7),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`}
function sprGlow(col,hot){const key='g'+col+(hot?1:0);if(SPR[key])return SPR[key];const s=document.createElement('canvas');s.width=s.height=128;const c=s.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
  if(hot){g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.9)');g.addColorStop(.35,hexA(col,.75))}else{g.addColorStop(0,hexA(col,1));g.addColorStop(.3,hexA(col,.55))}
  g.addColorStop(.65,hexA(col,.15));g.addColorStop(1,hexA(col,0));c.fillStyle=g;c.fillRect(0,0,128,128);return SPR[key]=s}
function sprSmoke(col){const key='s'+col;if(SPR[key])return SPR[key];const s=document.createElement('canvas');s.width=s.height=128;const c=s.getContext('2d');
  for(let i=0;i<7;i++){const x=64+R(-18,18),y=64+R(-18,18),r=R(26,44),g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hexA(col,.5));g.addColorStop(1,hexA(col,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()}return SPR[key]=s}
const glowAt=(c,x,y,r,col,a,hot)=>{if(r<=0||a<=0)return;c.globalAlpha=Math.min(1,a);c.drawImage(sprGlow(col,hot),x-r,y-r,r*2,r*2)};
/* --- cząsteczki: domyślnie sprite poświaty; więcej cząsteczek naraz --- */
P=function(o){if(VX.ps.length>3200)return;VX.ps.push(Object.assign({vx:0,vy:0,g:0,dr:.98,life:1,max:1,sz:3,a:1,rot:R(0,6.28),vr:0,add:1},o));vxRun()};
{const _dp=drawP;drawP=function(c,p){const k=p.life/p.max,a=p.a*Math.min(1,k*1.6);
  if(!p.t){c.save();c.globalCompositeOperation='lighter';const s=p.sz*(p.grow?1+(1-k)*p.grow:1)*1.6;glowAt(c,p.x,p.y,s,p.col,a,p.hot!==0);c.restore();return}
  if(p.t==='smoke'){c.save();c.globalCompositeOperation=p.add?'lighter':'source-over';const s=p.sz*(p.grow?1+(1-k)*p.grow:1)*1.4;c.globalAlpha=Math.max(0,a*(p.add?.45:.3));c.translate(p.x,p.y);c.rotate(p.rot);c.drawImage(sprSmoke(p.col),-s,-s,s*2,s*2);c.restore();return}
  if(p.t==='spark'){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.max(0,a);const L=.045;c.strokeStyle=p.col;c.lineCap='round';c.lineWidth=Math.max(1,p.sz*.55);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*L,p.y-p.vy*L);c.stroke();
    glowAt(c,p.x,p.y,p.sz*2.2,p.col,a*.6,1);c.restore();return}
  _dp(c,p)}}
/* --- światło: miękki rozbłysk oświetlający mapę --- */
function vLight(p,r,col,dur,peak){FX_({dur:dur||.5,draw:(c,k)=>{c.save();c.globalCompositeOperation='lighter';const a=(k<.12?k/.12:Math.pow(1-(k-.12)/.88,2))*(peak||.55);glowAt(c,p.x,p.y,r,col,a,0);c.restore()}})}
vFlash=function(p,r,col,dur){FX_({dur:dur||.35,draw:(c,k)=>{c.save();c.globalCompositeOperation='lighter';const e=Math.pow(1-k,2);glowAt(c,p.x,p.y,r*(.8+.4*k),col,e,1);glowAt(c,p.x,p.y,r*.35,'#ffffff',e,1);c.restore()}})};
vRing=function(p,r,col,dur,w){w=w||4;FX_({dur:dur||.6,draw:(c,k)=>{const e=1-Math.pow(1-k,3),rr=r*(.12+.88*e),a=Math.pow(1-k,1.4);c.save();c.globalCompositeOperation='lighter';
  c.strokeStyle=hexA(col,a*.25);c.lineWidth=w*3.2*(1-k)+2;c.beginPath();c.arc(p.x,p.y,rr,0,7);c.stroke();
  c.strokeStyle=hexA(col,a*.9);c.lineWidth=w*(1-k)+1;c.beginPath();c.arc(p.x,p.y,rr,0,7);c.stroke();
  c.strokeStyle=`rgba(255,255,255,${a*.7})`;c.lineWidth=Math.max(.6,w*.35*(1-k));c.beginPath();c.arc(p.x,p.y,rr,0,7);c.stroke();c.restore()}})};
/* --- promień: kilka warstw, falujący, z rozbłyskami na końcach; force = spirala --- */
vBeam=function(a,b,type,dur){const T=vt(type),L=Math.hypot(b.x-a.x,b.y-a.y)||1,ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,nx=-uy,ny=ux,seg=Math.max(8,Math.round(L/14)),seed=R(0,100),helix=type==='force'||type==='necrotic'||type==='psychic';
  vLight(b,S.grid*1.4,T.e,dur||.5,.45);vLight(a,S.grid*.9,T.e,(dur||.5)*.7,.35);
  FX_({dur:dur||.5,draw:(c,k,dt)=>{const env=(k<.12?k/.12:Math.pow(1-(k-.12)/.88,1.3))*R(.85,1),t=k*(dur||.5)*30+seed,grow=Math.min(1,k/.12);
    const pts=[];for(let i=0;i<=seg;i++){const f=i/seg*grow,w=Math.sin(f*Math.PI)*(3+2*Math.sin(t*1.7+i))*(.6+.4*Math.sin(t*3.1+i*1.3));pts.push({x:a.x+(b.x-a.x)*f+nx*w,y:a.y+(b.y-a.y)*f+ny*w})}
    const line=(w,col,al)=>{c.globalAlpha=al*env;c.strokeStyle=col;c.lineWidth=w;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke()};
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
    line(26,hexA(T.e,1),.16);line(13,T.e,.45);line(6,T.c,.85);line(2.2,'#ffffff',1);
    if(helix){for(const ph of[0,Math.PI]){c.globalAlpha=.75*env;c.strokeStyle=T.c;c.lineWidth=1.6;c.beginPath();for(let i=0;i<=seg*2;i++){const f=i/(seg*2)*grow,w=Math.sin(f*L/18-t*1.2+ph)*7*Math.sin(f*Math.PI);const x=a.x+(b.x-a.x)*f+nx*w,y=a.y+(b.y-a.y)*f+ny*w;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}
    glowAt(c,a.x,a.y,16+6*Math.sin(t*2),T.e,env,1);const end=pts[pts.length-1];glowAt(c,end.x,end.y,24+8*Math.sin(t*2.3),T.e,env,1);c.restore();
    if(Math.random()<.7){const f=Math.random()*grow;P({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,vx:nx*R(-60,60)+ux*R(20,80),vy:ny*R(-60,60)+uy*R(20,80),life:.35,max:.35,sz:R(1.5,3),col:Math.random()<.5?T.c:T.e,dr:.9})}
    if(grow>=1&&Math.random()<.8)emit(end.x,end.y,type,1,160,{life:.6})}})};
/* --- pocisk: jasna głowa + świetlista wstęga śladu --- */
vBolt=function(a,b,type,o){o=o||{};const T=vt(type),dist=Math.hypot(b.x-a.x,b.y-a.y)||1,dur=o.dur||Math.max(.25,dist/(o.speed||900)),arc=o.arc||0,curl=o.curl||0,sz=o.size||9,hist=[],seed=R(0,9);
  const pos=k=>{const e=o.ease?k*k:k;return{x:a.x+(b.x-a.x)*e+(curl?Math.sin(k*Math.PI)*curl*-(b.y-a.y)/dist:0),y:a.y+(b.y-a.y)*e-Math.sin(k*Math.PI)*arc+(curl?Math.sin(k*Math.PI)*curl*(b.x-a.x)/dist:0)}};
  FX_({dur:dur+.18,draw:(c,kk,dt)=>{const k=Math.min(1,kk*(dur+.18)/dur),p=pos(k),alive=k<1;if(alive)hist.push(p);while(hist.length>(o.trailLen||14))hist.shift();if(!alive&&hist.length)hist.shift();
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
    for(let i=1;i<hist.length;i++){const f=i/hist.length,q=hist[i-1],r=hist[i];c.strokeStyle=hexA(T.e,.5*f);c.lineWidth=sz*1.6*f;c.beginPath();c.moveTo(q.x,q.y);c.lineTo(r.x,r.y);c.stroke();c.strokeStyle=hexA(T.c,.8*f);c.lineWidth=sz*.55*f;c.beginPath();c.moveTo(q.x,q.y);c.lineTo(r.x,r.y);c.stroke()}
    if(alive){const fl=1+.15*Math.sin(kk*60+seed);glowAt(c,p.x,p.y,sz*3.4*fl,T.e,.85,0);glowAt(c,p.x,p.y,sz*1.6*fl,T.c,1,1);glowAt(c,p.x,p.y,sz*.7,'#ffffff',1,1)}
    c.restore();if(alive){const n=o.trail||2;for(let i=0;i<n;i++)P({x:p.x+R(-2,2),y:p.y+R(-2,2),vx:R(-25,25),vy:R(-25,25)-(type==='fire'?30:0),dr:.92,life:R(.25,.5),max:.5,sz:R(1.5,3.2)*sz/9,col:Math.random()<.5?T.c:T.e});
      if(type==='fire'&&Math.random()<.35)P({x:p.x,y:p.y,vx:R(-20,20),vy:R(-60,-20),g:-30,dr:.95,life:R(.5,.9),max:.9,sz:R(1,2),t:'spark',col:'#ffcf7a'})}},end:()=>o.hit&&o.hit()})};
/* --- błyskawica: rozgałęziona, migocząca, z poświatą --- */
function boltPts(a,b,d,out){if(d<=0||Math.hypot(b.x-a.x,b.y-a.y)<10){out.push(b);return}const L=Math.hypot(b.x-a.x,b.y-a.y),m={x:(a.x+b.x)/2+(-(b.y-a.y)/L)*R(-L*.18,L*.18),y:(a.y+b.y)/2+((b.x-a.x)/L)*R(-L*.18,L*.18)};boltPts(a,m,d-1,out);boltPts(m,b,d-1,out)}
function mkBolt(a,b){const main=[a];boltPts(a,b,6,main);const br=[];for(let i=0;i<3;i++){const s=main[Math.floor(R(.2,.8)*main.length)],ang=Math.atan2(b.y-a.y,b.x-a.x)+R(-.9,.9),l=Math.hypot(b.x-a.x,b.y-a.y)*R(.15,.35),e={x:s.x+Math.cos(ang)*l,y:s.y+Math.sin(ang)*l},p=[s];boltPts(s,e,4,p);br.push(p)}return{main,br}}
vLightning=function(a,b,col,dur){let B=mkBolt(a,b),acc=0;const ec=col||'#a98cff';vLight(b,S.grid*1.8,ec,dur||.45,.6);vLight(a,S.grid,ec,(dur||.45)*.6,.4);
  FX_({dur:dur||.45,draw:(c,k,dt)=>{acc+=dt;if(acc>.045){acc=0;B=mkBolt(a,b)}const strobe=(Math.random()<.85?1:.25)*(1-k*.6);
    const path=(pts,w,cl,al)=>{c.globalAlpha=al*strobe;c.strokeStyle=cl;c.lineWidth=w;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke()};
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';path(B.main,18,hexA(ec,1),.18);path(B.main,7,ec,.55);path(B.main,2.4,'#ffffff',1);
    B.br.forEach(p=>{path(p,6,ec,.35);path(p,1.2,'#ffffff',.8)});glowAt(c,b.x,b.y,30,ec,strobe,1);glowAt(c,a.x,a.y,18,ec,strobe*.8,1);c.restore();
    if(Math.random()<.6)emit(b.x,b.y,'lightning',2,220,{life:.5})}})};
/* --- eksplozja: rozbłysk, kula ognia z kłębów, fala uderzeniowa, odłamki, dym i ślad na ziemi --- */
const SCORCH={fire:'#1a0d06',acid:'#1d2a08',necrotic:'#140a1c',lightning:'#101018',thunder:'#151515',force:'#10122a',cold:'#cfefff'};
vExplode=function(p,r,type,big){const T=vt(type),dark=type==='fire'?'#5a1a08':T.e,n=big?14:9,blobs=[];for(let i=0;i<n;i++){const a=R(0,6.28),d=R(0,r*.45);blobs.push({x:Math.cos(a)*d,y:Math.sin(a)*d,s:R(.35,.7),v:R(.6,1.1)})}
  vLight(p,r*2.6,T.e,.9,.7);vFlash(p,r*.9,T.c,.28);vRing(p,r*1.25,T.c,.55,big?9:6);if(big)setTimeout(()=>vRing(p,r*1.6,T.e,.75,4),90);
  FX_({dur:big?1.1:.85,draw:(c,k)=>{c.save();c.globalCompositeOperation='lighter';const e=1-Math.pow(1-k,2.2);
    blobs.forEach(b=>{const rr=r*b.s*(.35+.75*e)*b.v,x=p.x+b.x*(.4+e),y=p.y+b.y*(.4+e)-k*r*.25,a=Math.pow(1-k,1.6);glowAt(c,x,y,rr*1.7,k<.4?T.c:k<.75?T.e:dark,a,k<.3);glowAt(c,x,y,rr*.8,k<.5?'#fff3c0':T.c,a*.6,1)});
    glowAt(c,p.x,p.y,r*.55*(1-k),'#ffffff',Math.pow(1-k,3),1);c.restore()}});
  {const sm=T.smoke;T.smoke=0;try{emit(p.x,p.y,type,Math.min(160,Math.round(r/2)+30),r*2.4,{sz:big?1.7:1.3,life:1.3})}finally{T.smoke=sm}}
  for(let i=0;i<Math.min(60,Math.round(r/4)+14);i++){const a=R(0,6.28),v=R(.4,1)*r*3.2;P({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:R(120,260),dr:.93,life:R(.4,.9),max:.9,sz:R(1.2,2.4),t:'spark',col:Math.random()<.5?'#ffffff':T.c})}
  if(T.smoke||type==='thunder'||type==='bludgeoning'||type==='acid'||big)setTimeout(()=>{for(let i=0;i<(big?12:7);i++){const a=R(0,6.28),d=R(0,r*.6);P({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d,vx:Math.cos(a)*R(8,30),vy:Math.sin(a)*R(8,30)-R(10,35),life:R(1.6,2.8),max:2.8,sz:R(r*.12,r*.22),grow:2.2,t:'smoke',col:type==='acid'?'#2c3a18':'#2a2420',add:0,dr:.97})}},big?450:300)
  const sc=SCORCH[type];if(sc)setTimeout(()=>FX_({dur:4.5,draw:(c,k)=>{c.save();c.globalCompositeOperation=type==='cold'?'lighter':'source-over';const a=(k<.1?k/.1:1-(k-.1)/.9)*(type==='cold'?.25:.4);c.globalAlpha=a;c.drawImage(sprSmoke(sc),p.x-r*.75,p.y-r*.75,r*1.5,r*1.5);c.restore()}}),600);
  if(big)aShake()};
/* --- stożek: strumień cząsteczek w kształcie stożka + miękki wachlarz --- */
{const _vc=vCone;vCone=function(o,b,len,type){_vc(o,b,len,type);const a=Math.atan2(b.y-o.y,b.x-o.x),T=vt(type);vLight({x:o.x+Math.cos(a)*len*.5,y:o.y+Math.sin(a)*len*.5},len*.9,T.e,.7,.45);
  let n=0;const iv=setInterval(()=>{for(let i=0;i<14;i++){const an=a+R(-.48,.48),v=len*R(2.4,3.2);P({x:o.x,y:o.y,vx:Math.cos(an)*v,vy:Math.sin(an)*v,dr:.965,life:R(.45,.7),max:.7,sz:R(4,9),col:Math.random()<.35?T.c:T.e,grow:1.2})}if(++n>8)clearInterval(iv)},30)}}
/* --- liczby obrażeń: wyraźniejsze, z obrysem --- */
vText=function(p,txt,col,size){FX_({dur:1.35,draw:(c,k)=>{c.save();c.globalAlpha=k<.12?k/.12:1-Math.max(0,(k-.65)/.35);const pop=k<.12?.5+k/.12*.7:k<.22?1.2-(k-.12)*2:1,s=size*pop,y=p.y-30-k*28;
  c.font=`900 ${s}px Georgia,serif`;c.textAlign='center';c.lineJoin='round';c.lineWidth=Math.max(4,s*.22);c.strokeStyle='rgba(0,0,0,.85)';c.strokeText(txt,p.x,y);c.fillStyle=col;c.fillText(txt,p.x,y);c.restore()}})};
/* --- pętla: efekty tworzone w trakcie (np. wybuch po doleceniu pocisku) nie giną już przy filtrowaniu listy --- */
vxLoop=function(now){const dt=Math.min(.05,(now-VX.last)/1000);VX.last=now;const c=VX.ctx;if(!c){VX.raf=0;return}c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,VX.cv.width,VX.cv.height);c.restore();
  try{zoneAmbient(dt)}catch(e){}
  const cur=VX.fx;VX.fx=[];const keep=[];cur.forEach(f=>{f.t+=dt;const k=f.t/f.dur;try{if(k>=1){f.end&&f.end();return}f.draw(c,k,dt)}catch(e){console.warn('vfx',e);return}keep.push(f)});VX.fx=keep.concat(VX.fx);
  const ps=VX.ps;VX.ps=[];const pk=[];ps.forEach(p=>{p.life-=dt;if(p.life<=0)return;p.vx*=p.dr;p.vy=p.vy*p.dr+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;try{drawP(c,p)}catch(e){return}pk.push(p)});VX.ps=pk.concat(VX.ps);
  if(VX.ps.length||VX.fx.length||zones().length)VX.raf=requestAnimationFrame(vxLoop);else{VX.raf=0;c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,VX.cv.width,VX.cv.height);c.restore()}};
