
/* ================= m80: silnik światła 2 — cienie od ścian, kolor, migotanie, płynne podążanie za żetonem, mniejszy koszt ================= */
/* Dwie warstwy nad mapą:
   #lightCv (z 5)  — mrok otoczenia + barwna poświata świateł; światła rzucają cienie (wielokąt widoczności od źródła);
   #fogCv   (z 6)  — mgła wojny: co widzą postacie (linia wzroku), pamięć odkrytych pól.
   Obie rysowane w zmniejszonej rozdzielczości (miękkie krawędzie, ~4× mniej pikseli). Wielokąty widoczności są w pamięci podręcznej,
   a w trakcie ruchu żetonu warstwy odświeżają się co klatkę z pozycji WIDOCZNEJ (z animacji), więc światło idzie razem z postacią. */
const LX={segs:[],segKey:'',pc:new Map(),mem:null,memKey:'',key:'',raf:0,until:0,lastFl:0,flick:false,k:.5};
const LX_FLICK={torch:1,campfire:1.3,candle:.8,lantern:.35};
const LX_AMB={host:{bright:0,dim:.22,dark:.45},pl:{bright:0,dim:.38,dark:.9}};
function lxScale(){return Math.max(.3,Math.min(.6,Math.sqrt(1.1e6/Math.max(1,S.w*S.h))))}
/* pozycja widoczna żetonu: środek + bieżące przesunięcie z animacji ruchu */
function tokOff(t){const e=document.getElementById('t'+t.id);if(!e||!e.getAnimations||!e.getAnimations().length)return null;
  const v=getComputedStyle(e).translate;if(!v||v==='none')return null;const p=v.split(' ').map(parseFloat);return{x:p[0]||0,y:p[1]||0}}
function visCenter(t){const c=tokenCenter(t),o=tokOff(t);return o?{x:c.x+o.x,y:c.y+o.y}:c}
function lxSegs(){const ss=sightSegs();const key=ss.map(s=>s.x1+','+s.y1+','+s.x2+','+s.y2).join(';')+'|'+S.w+'x'+S.h;
  if(key!==LX.segKey){LX.segKey=key;LX.segs=ss.map(s=>({x1:s.x1,y1:s.y1,x2:s.x2,y2:s.y2,a:Math.min(s.x1,s.x2),b:Math.max(s.x1,s.x2),c:Math.min(s.y1,s.y2),d:Math.max(s.y1,s.y2)}));LX.pc.clear()}
  return LX.segs}
/* wielokąt widoczności z punktu o, ograniczony promieniem R (Infinity = cała mapa) — tylko ściany w zasięgu */
function lxPoly(o,R){const rk=isFinite(R)?Math.round(R):-1,ck=Math.round(o.x*2)/2+','+Math.round(o.y*2)/2+','+rk;const hit=LX.pc.get(ck);if(hit)return hit;
  let x0=0,y0=0,x1=S.w,y1=S.h;if(isFinite(R)){x0=Math.max(0,o.x-R);y0=Math.max(0,o.y-R);x1=Math.min(S.w,o.x+R);y1=Math.min(S.h,o.y+R)}
  const all=LX.segs.filter(s=>s.b>=x0&&s.a<=x1&&s.d>=y0&&s.c<=y1).concat([{x1:x0,y1:y0,x2:x1,y2:y0},{x1:x1,y1:y0,x2:x1,y2:y1},{x1:x1,y1:y1,x2:x0,y2:y1},{x1:x0,y1:y1,x2:x0,y2:y0}]);
  const angs=[];all.forEach(s=>{const a1=Math.atan2(s.y1-o.y,s.x1-o.x),a2=Math.atan2(s.y2-o.y,s.x2-o.x);angs.push(a1-1e-4,a1,a1+1e-4,a2-1e-4,a2,a2+1e-4)});angs.sort((a,b)=>a-b);
  const L=(x1-x0)+(y1-y0)+10,pts=[];let pa=NaN;
  for(const a of angs){if(a===pa)continue;pa=a;const dx=Math.cos(a)*L,dy=Math.sin(a)*L;let bu=Infinity,bx=0,by=0;
    for(const s of all){const ex=s.x2-s.x1,ey=s.y2-s.y1,den=dx*ey-dy*ex;if(!den)continue;const qx=s.x1-o.x,qy=s.y1-o.y,u=(qx*ey-qy*ex)/den,v=(qx*dy-qy*dx)/den;
      if(u>=0&&v>=0&&v<=1&&u<bu){bu=u;bx=o.x+u*dx;by=o.y+u*dy}}
    if(bu<Infinity)pts.push({x:bx,y:by})}
  if(LX.pc.size>400)LX.pc.clear();LX.pc.set(ck,pts);return pts}
const lxPath=(ctx,poly)=>{ctx.beginPath();poly.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath()};
function lxCanvas(id,z,blend){const m=$('#map');let cv=document.getElementById(id);if(!cv){cv=document.createElement('canvas');cv.id=id;m.append(cv)}
  const k=LX.k,w=Math.max(1,Math.round(S.w*k)),h=Math.max(1,Math.round(S.h*k));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const css=`position:absolute;left:0;top:0;width:${S.w}px;height:${S.h}px;pointer-events:none;z-index:${z}${blend?';mix-blend-mode:'+blend:''}`;if(cv.style.cssText!==css)cv.style.cssText=css;
  const ctx=cv.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.clearRect(0,0,w,h);ctx.setTransform(k,0,0,k,0,0);return ctx}
/* pamięć odkrytych pól jako gotowy obrazek (przerysowany tylko, gdy zmieni się lista) */
function lxMemKey(){const rev=(S.fog&&S.fog.rev)||[];return rev.length+'|'+(rev[rev.length-1]||'')+'|'+(rev[0]||'')+'|'+S.grid+'|'+S.w+'x'+S.h+'|'+LX.k}
function lxMem(){const f=S.fog||{},rev=f.rev||[],k=LX.k,g=S.grid,key=lxMemKey();
  if(LX.mem&&LX.memKey===key)return LX.mem;const c=LX.mem||document.createElement('canvas');c.width=Math.max(1,Math.round(S.w*k));c.height=Math.max(1,Math.round(S.h*k));
  const x=c.getContext('2d');x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,S.w,S.h);x.fillStyle='#000';rev.forEach(s=>{const p=s.split(',');x.fillRect(+p[0]*g-.5,+p[1]*g-.5,g+1,g+1)});LX.mem=c;LX.memKey=key;return c}
function lxLights(){const out=[];lights().forEach(l=>out.push({id:'L'+l.id,x:l.x,y:l.y,b:+l.b||0,d:+l.d||0,col:l.col||'#ffd27a',kind:l.kind}));
  S.tokens.forEach(t=>{if(t.light&&!t.off){const c=visCenter(t);out.push({id:'T'+t.id,x:c.x,y:c.y,b:+t.light.b||0,d:+t.light.d||0,col:t.light.col||'#ffd27a',kind:t.light.kind})}});
  zones().forEach(z=>{if(z.sid==='wall-of-fire'&&z.sh==='line'){const c=zoneCenter(z);out.push({id:'Z'+z.id,x:c.x,y:c.y,b:20,d:20,col:'#ff7a3a',kind:'campfire'})}});return out}
const lxSeed=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return(h%1000)/100};
function lxNoise(id,ts){const s=lxSeed(id),t=ts/1000;return Math.sin(t*7.3+s)*.5+Math.sin(t*13.1+s*2.1)*.3+Math.sin(t*23.7+s*3.7)*.2}
function lxRgb(hex){const m=/^#?([0-9a-f]{6})/i.exec(hex||'');const n=m?parseInt(m[1],16):0xffd27a;return[(n>>16)&255,(n>>8)&255,n&255]}
/* --- warstwa światła: mrok otoczenia, dziury od świateł (z cieniami), barwna poświata --- */
function lxDrawLight(ts,v,ls,vw){
  const amb=(isHost?LX_AMB.host:LX_AMB.pl)[v.light]||0;
  if(!amb&&v.light==='bright'){['lightCv','glowCv'].forEach(id=>{const cv=document.getElementById(id);if(cv)cv.remove()});LX.flick=false;return}
  const ctx=lxCanvas('lightCv',5),gx=lxCanvas('glowCv',5,'screen');ctx.fillStyle=`rgba(4,5,10,${amb})`;ctx.fillRect(0,0,S.w,S.h);let fl=false;const anim=typeof ANIM==='undefined'||ANIM!=='off';
  ls.forEach(l=>{const R0=ftPx(l.b+l.d);if(R0<=0)return;const fk=LX_FLICK[l.kind]||0;if(fk)fl=true;const n=fk&&anim?lxNoise(l.id,ts)*fk:0,R=R0*(1+.035*n),rb=Math.min(.98,ftPx(l.b)/R0);
    const poly=lxPoly(l,R0*1.04);ctx.save();lxPath(ctx,poly);ctx.clip();
    ctx.globalCompositeOperation='destination-out';const gr=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,R);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(Math.max(.05,rb*.85),'rgba(0,0,0,1)');gr.addColorStop(Math.min(.99,rb+.04),'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=gr;ctx.fillRect(l.x-R,l.y-R,R*2,R*2);
    ctx.globalCompositeOperation='source-over';const[r,g,b]=lxRgb(l.col),a=(.12+.03*n),gl=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,R);
    gl.addColorStop(0,`rgba(${r},${g},${b},${a})`);gl.addColorStop(rb*.8,`rgba(${r},${g},${b},${a*.5})`);gl.addColorStop(1,`rgba(${r},${g},${b},0)`);ctx.fillStyle=gl;ctx.fillRect(l.x-R,l.y-R,R*2,R*2);ctx.restore();
    /* poświata rozjaśniająca mapę (warstwa „screen”) */
    gx.save();lxPath(gx,poly);gx.clip();const ga=(.34+.06*n)*(l.kind==='candle'?.8:1),gg=gx.createRadialGradient(l.x,l.y,0,l.x,l.y,R*.95);
    gg.addColorStop(0,`rgba(${r},${g},${b},${ga})`);gg.addColorStop(Math.max(.1,rb*.55),`rgba(${r},${g},${b},${ga*.45})`);gg.addColorStop(1,`rgba(${r},${g},${b},0)`);gx.fillStyle=gg;gx.fillRect(l.x-R,l.y-R,R*2,R*2);gx.restore()});
  /* widzenie w ciemności (u graczy): półjasno w zasięgu, w linii wzroku */
  if(!isHost&&amb)vw.forEach(P=>{const r=ftPx(Math.max(P.sn.dv,P.sn.bs));if(r<=0)return;ctx.save();lxPath(ctx,lxPoly(P.c,r*1.02));ctx.clip();ctx.globalCompositeOperation='destination-out';
    const gr=ctx.createRadialGradient(P.c.x,P.c.y,r*.7,P.c.x,P.c.y,r);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gr;ctx.fillRect(P.c.x-r,P.c.y-r,r*2,r*2);ctx.restore()});
  LX.flick=fl&&anim}
/* --- mgła wojny --- */
function lxDrawFog(v,ls,vw){
  const f=S.fog;if(!f||!f.on){const cv=document.getElementById('fogCv');if(cv)cv.remove();return}
  const ctx=lxCanvas('fogCv',6),g=S.grid;ctx.fillStyle=isHost?'rgba(6,8,14,.6)':'#05060b';ctx.fillRect(0,0,S.w,S.h);
  ctx.globalCompositeOperation='destination-out';
  if(!v.los){ctx.drawImage(lxMem(),0,0,S.w,S.h);
    if(f.party!==false)fogVision().forEach(t=>{const c=visCenter(t),r=(f.vis||30)*g/5,gr=ctx.createRadialGradient(c.x,c.y,r*.6,c.x,c.y,r);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(c.x,c.y,r,0,7);ctx.fill()});
    ctx.globalCompositeOperation='source-over';return}
  ctx.globalAlpha=.45;ctx.drawImage(lxMem(),0,0,S.w,S.h);ctx.globalAlpha=1;ctx.fillStyle='#000';
  vw.forEach(P=>{ctx.save();lxPath(ctx,P.poly);ctx.clip();
    if(v.light==='bright'||v.light==='dim'){ctx.fillRect(0,0,S.w,S.h)}
    else{const disc=(x,y,r,a,poly)=>{if(r<=0)return;ctx.save();if(poly){lxPath(ctx,poly);ctx.clip()}const gr=ctx.createRadialGradient(x,y,r*.85,x,y,r);gr.addColorStop(0,`rgba(0,0,0,${a})`);gr.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore()};
      ls.forEach(l=>{const r=ftPx(l.b+l.d);disc(l.x,l.y,r,.9,lxPoly(l,r*1.04))});disc(P.c.x,P.c.y,ftPx(P.sn.dv),.85);disc(P.c.x,P.c.y,ftPx(Math.max(P.sn.bs,5)),1)}
    ctx.restore()});
  ctx.globalCompositeOperation='source-over'}
/* pamiętanie odkrytych pól (MG): maska widoczności w rozdzielczości 1 piksel = 1 pole, odczyt pikseli zamiast liczenia po kratkach */
function lxReveal(vw,ls,v){const f=S.fog;if(!isHost||!f||!f.on||!v.los||!vw.length)return;const g=S.grid,W=Math.ceil(S.w/g),H=Math.ceil(S.h/g);
  const c=LX.rv||(LX.rv=document.createElement('canvas'));if(c.width!==W||c.height!==H){c.width=W;c.height=H}const x=c.getContext('2d',{willReadFrequently:true});
  x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.setTransform(1/g,0,0,1/g,0,0);x.fillStyle='#000';
  const disc=(p,r,poly)=>{if(r<=0)return;x.save();if(poly){lxPath(x,poly);x.clip()}x.beginPath();x.arc(p.x,p.y,r,0,7);x.fill();x.restore()};
  vw.forEach(P=>{x.save();lxPath(x,P.poly);x.clip();
    if(v.light==='bright'||v.light==='dim')x.fillRect(0,0,S.w,S.h);
    else{ls.forEach(l=>{const r=ftPx(l.b+l.d);disc(l,r,lxPoly(l,r*1.04))});disc(P.c,ftPx(Math.max(P.sn.dv,P.sn.bs,5)))}x.restore()});
  const d=x.getImageData(0,0,W,H).data,old=new Set(f.rev||[]),add=[];
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){if(d[(j*W+i)*4+3]<128)continue;const k=i+','+j;if(!old.has(k)){old.add(k);add.push(k)}}
  if(add.length){f.rev=(f.rev||[]).concat(add);LX.pend=(LX.pend||[]).concat(add);clearTimeout(LX.rt);LX.rt=setTimeout(()=>{const a=LX.pend;LX.pend=[];if(a&&a.length)send({k:'fog',add:a})},400)}}
function lxRevealSoon(vw,ls,v){clearTimeout(LX.rvT);LX.rvArgs=[vw,ls,v];LX.rvT=setTimeout(()=>{try{const[a,b,c]=LX.rvArgs;lxReveal(a,b,c);if(LX.memKey!==lxMemKey())fogDraw()}catch(e){console.error(e)}},120)}
/* --- jedno rysowanie obu warstw --- */
function lxFrame(ts,force){
  const v=VIS();LX.k=lxScale();lxSegs();const ls=lxLights(),fogOn=!!(S.fog&&S.fog.on);
  const vw=(fogOn&&v.los||!isHost)?viewers().map(t=>{const c=visCenter(t);return{t,c,sn:senses(t),poly:null}}):[];
  const key=[LX.segKey.length,LX.segKey.slice(-40),v.light,v.los,fogOn,isHost,S.w,S.h,S.grid,(S.fog&&S.fog.rev||[]).length,(S.fog&&S.fog.vis),(S.fog&&S.fog.party),
    ls.map(l=>l.id+':'+Math.round(l.x)+','+Math.round(l.y)+','+l.b+','+l.d+l.col).join(';'),vw.map(P=>P.t.id+':'+Math.round(P.c.x)+','+Math.round(P.c.y)+','+P.sn.dv).join(';'),
    fogOn&&!v.los&&S.fog.party!==false?fogVision().map(t=>{const c=visCenter(t);return Math.round(c.x)+','+Math.round(c.y)}).join(';'):''].join('|');
  const same=key===LX.key&&!force;LX.key=key;
  if(fogOn&&v.los)vw.forEach(P=>P.poly=lxPoly(P.c,Infinity));
  if(!same||LX.flick)lxDrawLight(ts,v,ls,vw);
  if(!same){lxDrawFog(v,ls,vw);if(fogOn&&v.los){tokVisibility(vw,ls,v);if(!LX.moving)lxRevealSoon(vw,ls,v)}else tokVisibility(null)}
}
/* pętla: działa tylko, gdy coś się rusza albo migocze */
function lxMovingNow(){if(performance.now()>LX.until)return false;return S.tokens.some(t=>{const e=document.getElementById('t'+t.id);return e&&e.getAnimations&&e.getAnimations().some(a=>a.playState==='running')})}
function lxLoop(ts){LX.raf=0;if(document.hidden)return;const mv=lxMovingNow();
  if(mv){LX.moving=true;lxFrame(ts)}else if(LX.moving){LX.moving=false;lxFrame(ts,true)}
  else if(LX.flick&&ts-LX.lastFl>=40){LX.lastFl=ts;const v=VIS();lxDrawLight(ts,v,lxLights(),!isHost?viewers().map(t=>{const c=visCenter(t);return{t,c,sn:senses(t)}}):[])}
  if(mv||LX.flick)LX.raf=requestAnimationFrame(lxLoop)}
function lxKick(ms){LX.until=Math.max(LX.until,performance.now()+(ms||1500));if(!LX.raf)LX.raf=requestAnimationFrame(lxLoop)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(LX.flick||LX.moving))lxKick(50)});
fogDraw=function(){try{lxFrame(performance.now())}catch(e){console.error(e)}if(LX.flick&&!LX.raf)LX.raf=requestAnimationFrame(lxLoop)};
/* każdy ruch żetonu: warstwy podążają za animacją */
{const _a80=apply;apply=function(a){const r=_a80.apply(this,arguments);try{if(a&&(a.k==='move'||a.k==='tkp'))lxKick(2500)}catch(e){}return r}}

/* znaczniki świateł u MG: mała kropka; zasięgi tylko w narzędziu „Światło” (duże koła zasłaniały mapę i nie znały ścian) */
{const _md80=mapDraw;mapDraw=function(){_md80.apply(this,arguments);try{const svg=$('#wallSvg');if(!svg||!isHost)return;
  svg.querySelectorAll('circle').forEach(c=>{if(c.getAttribute('fill')==='#ffd24a')return;c.remove()});
  const NS='http://www.w3.org/2000/svg',showR=MAPT.mode==='light';lights().forEach(l=>{const add=(r,a)=>{const c=document.createElementNS(NS,'circle');Object.entries(a).forEach(([k,v])=>c.setAttribute(k,v));c.setAttribute('cx',l.x);c.setAttribute('cy',l.y);c.setAttribute('r',r);svg.append(c)};
    if(showR){add(ftPx(l.b),{fill:'none',stroke:(l.col||'#ffd27a')+'88','stroke-width':2});add(ftPx(l.b+l.d),{fill:'none',stroke:(l.col||'#ffd27a')+'55','stroke-dasharray':'4 6'})}
    add(7,{fill:l.col||'#ffd27a',stroke:'#000a','stroke-width':2})})}catch(e){console.error(e)}}}
