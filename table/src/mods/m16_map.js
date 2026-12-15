/* ================= v11: ściany i drzwi z linią wzroku, światło i darkvision, trudny teren i blokowanie ruchu ================= */
const walls=()=>S.walls||(S.walls=[]),lights=()=>S.lights||(S.lights=[]),terr=()=>S.terrain||(S.terrain=[]);
const VIS=()=>Object.assign({light:'bright',los:true,shared:true},S.vis||{});
const MAPT={mode:null,chain:null,lightKind:'torch'};
const LIGHT_KINDS={torch:['🔥 Torch',20,20,'#ffb04a'],lantern:['🏮 Lantern',30,30,'#ffd27a'],candle:['🕯 Candle',5,5,'#ffe0a0'],campfire:['🔥 Campfire',20,20,'#ff8a3a'],light:['✨ Light (cantrip)',20,20,'#fff4c0'],daylight:['☀ Daylight',60,60,'#fffbe0'],moon:['🌙 Moonlight',0,30,'#cfe0ff']};
/* --- geometria --- */
function segX(p1,p2,p3,p4){const d=(p2.x-p1.x)*(p4.y-p3.y)-(p2.y-p1.y)*(p4.x-p3.x);if(!d)return null;const u=((p3.x-p1.x)*(p4.y-p3.y)-(p3.y-p1.y)*(p4.x-p3.x))/d,v=((p3.x-p1.x)*(p2.y-p1.y)-(p3.y-p1.y)*(p2.x-p1.x))/d;return u>=0&&u<=1&&v>=0&&v<=1?{x:p1.x+u*(p2.x-p1.x),y:p1.y+u*(p2.y-p1.y),u}:null}
function sightSegs(){const o=[];walls().forEach(w=>{if(w.type==='door'&&w.open)return;if(w.type==='window')return;o.push(w)});
  zones().forEach(z=>{if(z.sh==='line'&&['wall-of-stone','wall-of-ice','wall-of-fire','wall-of-thorns','blade-barrier'].includes(z.sid))o.push({x1:z.x1,y1:z.y1,x2:z.x2,y2:z.y2})});return o}
function moveSegs(){const o=[];walls().forEach(w=>{if(w.type==='door'&&w.open)return;o.push(w)});zones().forEach(z=>{if(z.sh==='line'&&['wall-of-stone','wall-of-ice','wall-of-force'].includes(z.sid))o.push({x1:z.x1,y1:z.y1,x2:z.x2,y2:z.y2})});return o}
function visPoly(o,segs){
  const W=S.w,H=S.h,all=segs.concat([{x1:0,y1:0,x2:W,y2:0},{x1:W,y1:0,x2:W,y2:H},{x1:W,y1:H,x2:0,y2:H},{x1:0,y1:H,x2:0,y2:0}]);
  const angs=[];all.forEach(s=>{[[s.x1,s.y1],[s.x2,s.y2]].forEach(([x,y])=>{const a=Math.atan2(y-o.y,x-o.x);angs.push(a-1e-4,a,a+1e-4)})});
  const R=W+H,pts=[];angs.sort((a,b)=>a-b).forEach(a=>{const e={x:o.x+Math.cos(a)*R,y:o.y+Math.sin(a)*R};let best=null;all.forEach(s=>{const h=segX(o,e,{x:s.x1,y:s.y1},{x:s.x2,y:s.y2});if(h&&(!best||h.u<best.u))best=h});if(best)pts.push(best)});
  return pts;
}
function senses(t){const s=t.sheet||{},i=s.info||{};let dv=+i.darkvision||0;if(s.mon&&s.mon.senses){const m=/darkvision\s+(\d+)/i.exec(s.mon.senses);if(m)dv=Math.max(dv,+m[1])}
  if(s.mon&&s.mon.senses){const b=/(blindsight|truesight)\s+(\d+)/i.exec(s.mon.senses);if(b)return{dv,bs:+b[2]}}return{dv,bs:0}}
function viewers(){if(isHost)return S.tokens.filter(t=>partySide(t)&&t.sheet&&!(t.sheet.death&&t.sheet.death.dead));const v=VIS();return S.tokens.filter(t=>t.sheet&&(v.shared?partySide(t):t.owner===me)&&!(t.sheet.death&&t.sheet.death.dead))}
function allLights(){const l=lights().map(x=>({x:x.x,y:x.y,b:x.b,d:x.d,col:x.col}));S.tokens.forEach(t=>{if(t.light){const c=tokenCenter(t);l.push({x:c.x,y:c.y,b:t.light.b,d:t.light.d,col:t.light.col})}});
  zones().forEach(z=>{if(z.sid==='wall-of-fire'&&z.sh==='line'){const c=zoneCenter(z);l.push({x:c.x,y:c.y,b:20,d:20,col:'#ff7a3a'})}});return l}
const ftPx=f=>f*S.grid/5;
/* --- rysowanie mgły z linią wzroku i światłem --- */
const _fogDraw16=fogDraw;
fogDraw=function(){
  const f=S.fog,v=VIS();if(!f||!f.on||!v.los){_fogDraw16();tokVisibility(null);return}
  const m=$('#map');let cv=$('#fogCv');if(!cv){cv=document.createElement('canvas');cv.id='fogCv';m.append(cv)}
  if(cv.width!==S.w||cv.height!==S.h){cv.width=S.w;cv.height=S.h}cv.style.cssText=`position:absolute;left:0;top:0;width:${S.w}px;height:${S.h}px;pointer-events:none;z-index:6`;
  const ctx=cv.getContext('2d'),g=S.grid,segs=sightSegs(),ls=allLights(),vw=viewers();
  ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,S.w,S.h);ctx.fillStyle=isHost?'rgba(6,8,14,.6)':'#05060b';ctx.fillRect(0,0,S.w,S.h);
  /* odkryte wcześniej: przyciemnione */
  ctx.globalCompositeOperation='destination-out';ctx.fillStyle='rgba(0,0,0,.45)';(f.rev||[]).forEach(k=>{const p=k.split(',');ctx.fillRect(+p[0]*g,+p[1]*g,g,g)});
  const polys=[],newRev=new Set(f.rev||[]);
  vw.forEach(t=>{const c=tokenCenter(t),poly=visPoly(c,segs),sn=senses(t);polys.push({c,poly,sn});
    ctx.save();ctx.beginPath();poly.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();ctx.fillStyle='#000';
    if(v.light==='bright'){ctx.fillRect(0,0,S.w,S.h)}
    else{const disc=(x,y,r,a)=>{if(r<=0)return;const gr=ctx.createRadialGradient(x,y,r*.85,x,y,r);gr.addColorStop(0,`rgba(0,0,0,${a})`);gr.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()};
      const dimA=v.light==='dim'?1:.85;if(v.light==='dim')ctx.fillRect(0,0,S.w,S.h);
      ls.forEach(l=>{disc(l.x,l.y,ftPx(l.b+l.d),dimA)});disc(c.x,c.y,ftPx(sn.dv),.8);disc(c.x,c.y,ftPx(Math.max(sn.bs,5)),1)}
    ctx.restore()});
  /* zapamiętaj odkryte pola (to, co widać teraz) */
  if(isHost){polys.forEach(P=>{const r=v.light==='bright'?9999:Math.max(...ls.map(l=>Math.hypot(l.x-P.c.x,l.y-P.c.y)<ftPx(l.b+l.d)+ftPx(60)?ftPx(l.b+l.d)+Math.hypot(l.x-P.c.x,l.y-P.c.y):0),ftPx(P.sn.dv),ftPx(5));
    const x0=Math.max(0,Math.floor((P.c.x-r)/g)),x1=Math.min(Math.ceil(S.w/g),Math.ceil((P.c.x+r)/g)),y0=Math.max(0,Math.floor((P.c.y-r)/g)),y1=Math.min(Math.ceil(S.h/g),Math.ceil((P.c.y+r)/g));
    for(let x=x0;x<x1;x++)for(let y=y0;y<y1;y++){const k=x+','+y;if(newRev.has(k))continue;const px=x*g+g/2,py=y*g+g/2;if(pointInPoly({x:px,y:py},P.poly)&&litAt(px,py,P,ls,v))newRev.add(k)}});
    if(isHost&&newRev.size!==(f.rev||[]).length){const add=[...newRev].filter(k=>!(f.rev||[]).includes(k));if(add.length){f.rev=[...newRev];clearTimeout(fogDraw.__t);fogDraw.__t=setTimeout(()=>send({k:'fog',add}),400)}}}
  ctx.globalCompositeOperation='source-over';
  tokVisibility(polys,ls,v);
};
function pointInPoly(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c}return c}
function litAt(x,y,P,ls,v){if(v.light==='bright'||v.light==='dim')return true;if(Math.hypot(x-P.c.x,y-P.c.y)<=ftPx(Math.max(P.sn.dv,P.sn.bs,5)))return true;return ls.some(l=>Math.hypot(x-l.x,y-l.y)<=ftPx(l.b+l.d))}
/* gracze nie widzą żetonów poza polem widzenia */
function tokVisibility(polys,ls,v){
  S.tokens.forEach(t=>{const e=$('#t'+t.id);if(!e)return;let show=true;
    if(polys&&!isHost&&!partySide(t)){const c=tokenCenter(t);show=polys.some(P=>pointInPoly(c,P.poly)&&litAt(c.x,c.y,P,ls,v))}
    e.style.visibility=show?'':'hidden'});
}
/* --- blokowanie ruchu przez ściany i zamknięte drzwi --- */
let altHeld=false;window.addEventListener('keydown',e=>{if(e.key==='Alt')altHeld=true});window.addEventListener('keyup',e=>{if(e.key==='Alt')altHeld=false});
const _send16=send;
send=function(a){
  if(a.k==='move'&&!a.forced&&!a.path&&!(isHost&&altHeld)){const t=tokById(a.id);if(t&&t.sheet!==undefined){const g=S.grid,p0=tokenCenter(t),p1={x:a.x+g/2,y:a.y+g/2},segs=moveSegs();
    if(segs.some(s=>segX(p0,p1,{x:s.x1,y:s.y1},{x:s.x2,y:s.y2}))){say(tr('blockedMove'),'sys');render();return}}}
  _send16(a);
};
/* --- trudny teren: koszt ruchu --- */
function difficultAt(cx,cy){const g=S.grid,k=Math.floor(cx/g)+','+Math.floor(cy/g);if(terr().includes(k))return true;
  return zones().some(z=>ZONES[z.sid]&&ZONES[z.sid].dt&&z.sh!=='line'&&inZone(z,{x:cx-g/2,y:cy-g/2,sheet:{}}))}
function pathCost(from,to){const g=S.grid,dx=to.x-from.x,dy=to.y-from.y,n=Math.max(Math.abs(dx),Math.abs(dy))/g;if(!n)return 0;let c=0;
  for(let i=1;i<=Math.round(n);i++){const x=from.x+dx*i/n+g/2,y=from.y+dy*i/n+g/2;c+=difficultAt(x,y)?10:5}return c}
moveCost=function(t,a){
  const c=S.combat;if(!c||!c.started||!t.sheet||!t.sheet.econ)return;const cur=c.l[c.t];if(!cur||cur.id!==t.id)return;
  const d=pathCost({x:t.x,y:t.y},{x:a.x,y:a.y});if(!d)return;t.sheet.econ.mv=(t.sheet.econ.mv||0)-d;
  if(isHost&&t.sheet.econ.mv<0&&!t.sheet.econ.warned){t.sheet.econ.warned=1;setTimeout(()=>send({k:'sys',text:tr('overMove',t.name)}),0)}
};
/* --- rysowanie ścian, drzwi, świateł i terenu --- */
function mapDraw(){
  const m=$('#map');if(!m)return;let svg=$('#wallSvg');if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='wallSvg';m.append(svg)}
  svg.setAttribute('width',S.w);svg.setAttribute('height',S.h);svg.style.cssText=`position:absolute;left:0;top:0;width:${S.w}px;height:${S.h}px;pointer-events:none;z-index:${isHost?7:5}`;
  const g=S.grid;let h='';
  if(isHost||!(S.fog&&S.fog.on))terr().forEach(k=>{const[x,y]=k.split(',').map(Number);h+=`<rect x="${x*g}" y="${y*g}" width="${g}" height="${g}" fill="url(#hatch)" />`});
  const showW=isHost||MAPT.mode;
  walls().forEach(w=>{const col=w.type==='door'?(w.open?'#6fe08a':'#c9a46a'):w.type==='window'?'#8fd8ff':'#e8e8e8';
    if(showW||w.type==='door')h+=`<line x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="${col}" stroke-width="${w.type==='door'?6:4}" stroke-linecap="round" ${w.open?'stroke-dasharray="4 6"':''} opacity="${isHost?.9:.8}"/>`});
  if(isHost)lights().forEach(l=>{h+=`<circle cx="${l.x}" cy="${l.y}" r="${ftPx(l.b)}" fill="${l.col}18" stroke="${l.col}55"/><circle cx="${l.x}" cy="${l.y}" r="${ftPx(l.b+l.d)}" fill="none" stroke="${l.col}33" stroke-dasharray="4 6"/>`});
  if(MAPT.chain)h+=`<circle cx="${MAPT.chain.x}" cy="${MAPT.chain.y}" r="5" fill="#ffd24a"/>`;
  svg.innerHTML=`<defs><pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="rgba(160,120,60,.12)"/><line x1="0" y1="0" x2="0" y2="10" stroke="rgba(200,160,90,.45)" stroke-width="3"/></pattern></defs>`+h;
  m.querySelectorAll('.doorB,.lightB').forEach(e=>e.remove());
  walls().filter(w=>w.type==='door').forEach(w=>{const b=document.createElement('button');b.className='doorB';b.textContent=w.open?'🚪':'🔒';b.style.left=(w.x1+w.x2)/2+'px';b.style.top=(w.y1+w.y2)/2+'px';b.title=tr('doorHint');
    b.onclick=e=>{e.stopPropagation();if(!isHost){const near=S.tokens.some(t=>t.owner===me&&Math.hypot(tokenCenter(t).x-(w.x1+w.x2)/2,tokenCenter(t).y-(w.y1+w.y2)/2)<=ftPx(7.5));if(!near)return say(tr('doorFar'),'sys')}send({k:'wall',op:'upd',id:w.id,p:{open:!w.open}})};m.append(b)});
  if(isHost&&MAPT.mode==='light')lights().forEach(l=>{const b=document.createElement('button');b.className='lightB';b.textContent='×';b.style.left=l.x+'px';b.style.top=l.y+'px';b.onclick=e=>{e.stopPropagation();send({k:'light',op:'del',id:l.id})};m.append(b)});
}
const _r16=render;render=function(){_r16();try{mapDraw()}catch(e){console.error(e)}};
/* --- narzędzia MG na mapie --- */
const snapPt=e=>{const r=$('#map').getBoundingClientRect(),g=S.grid;return{x:Math.round(((e.clientX-r.left)/V.z)/g)*g,y:Math.round(((e.clientY-r.top)/V.z)/g)*g}};
const rawPt=e=>{const r=$('#map').getBoundingClientRect();return{x:(e.clientX-r.left)/V.z,y:(e.clientY-r.top)/V.z}};
function setMapTool(m){MAPT.mode=MAPT.mode===m?null:m;MAPT.chain=null;stage.dataset.tool=MAPT.mode?'mapt':'';if(tool==='fog'&&MAPT.mode)setTool('fog');mapDraw();dmRefreshForce()}
const _spd16=stage.onpointerdown;
stage.onpointerdown=e=>{
  if(!MAPT.mode||!isHost||e.target.closest('#hud')||e.target.closest('#tools')||e.target.closest('.doorB'))return _spd16&&_spd16(e);
  e.preventDefault();e.stopPropagation();const md=MAPT.mode;
  if(md==='wall'||md==='door'||md==='window'){if(e.button===2){MAPT.chain=null;mapDraw();return}const p=snapPt(e);
    if(!MAPT.chain){MAPT.chain=p;mapDraw();return}if(p.x===MAPT.chain.x&&p.y===MAPT.chain.y){MAPT.chain=null;mapDraw();return}
    send({k:'wall',op:'add',w:{id:uid(),x1:MAPT.chain.x,y1:MAPT.chain.y,x2:p.x,y2:p.y,type:md,open:false}});MAPT.chain=md==='wall'?p:null;mapDraw();return}
  if(md==='erase'){const p=rawPt(e);let best=null,bd=S.grid*.4;walls().forEach(w=>{const d=segDist(p,w).d;if(d<bd){bd=d;best=w}});if(best)send({k:'wall',op:'del',id:best.id});return}
  if(md==='light'){const p=rawPt(e),L=LIGHT_KINDS[MAPT.lightKind];send({k:'light',op:'add',l:{id:uid(),x:p.x,y:p.y,b:L[1],d:L[2],col:L[3],kind:MAPT.lightKind}});return}
  if(md==='terrain'||md==='unterrain'){const add=md==='terrain',set=new Set(terr()),ch=[];const paint=ev=>{const p=rawPt(ev),g=S.grid,k=Math.floor(p.x/g)+','+Math.floor(p.y/g);if(add?!set.has(k):set.has(k)){add?set.add(k):set.delete(k);ch.push(k);S.terrain=[...set];mapDraw()}};
    paint(e);stage.setPointerCapture(e.pointerId);stage.onpointermove=paint;stage.onpointerup=()=>{stage.onpointermove=stage.onpointerup=null;if(ch.length)send({k:'terr',add:add?ch:[],rem:add?[]:ch})};return}
};
stage.addEventListener('contextmenu',e=>{if(MAPT.mode){e.preventDefault();MAPT.chain=null;mapDraw()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&MAPT.mode){if(MAPT.chain){MAPT.chain=null;mapDraw()}else setMapTool(MAPT.mode)}});
/* --- akcje --- */
const _ap16=apply;
apply=function(a){
  if(a.k==='wall'){if(a.op==='add')walls().push(a.w);else if(a.op==='del')S.walls=walls().filter(w=>w.id!==a.id);else if(a.op==='upd'){const w=walls().find(w=>w.id===a.id);if(w)Object.assign(w,a.p)}else if(a.op==='clear')S.walls=[];if(isHost)save();mapDraw();fogDraw();return}
  if(a.k==='light'){if(a.op==='add')lights().push(a.l);else if(a.op==='del')S.lights=lights().filter(l=>l.id!==a.id);else if(a.op==='clear')S.lights=[];if(isHost)save();mapDraw();fogDraw();return}
  if(a.k==='terr'){const s=new Set(terr());(a.add||[]).forEach(k=>s.add(k));(a.rem||[]).forEach(k=>s.delete(k));S.terrain=[...s];if(isHost)save();mapDraw();return}
  if(a.k==='vis'){S.vis=Object.assign(VIS(),a.p);if(isHost)save();fogDraw();dmRefreshForce();return}
  _ap16(a);
};
/* panel MG: mapa */
const _dmr16=dmRefresh;
dmRefresh=function(){_dmr16();const p=$('#dmPanel');if(!p||p.classList.contains('off')||!isHost||p.querySelector('#dmMap'))return;const v=VIS(),f=S.fog||{};
  const sec=document.createElement('div');sec.id='dmMap';sec.className='pExtra';
  const B=(m,l)=>`<button data-mt="${m}" class="${MAPT.mode===m?'primary':''}">${l}</button>`;
  sec.innerHTML=`<h4>${esc(tr('mapH'))}</h4><div class="cbBtns">${B('wall','🧱 '+esc(tr('mtWall')))}${B('door','🚪 '+esc(tr('mtDoor')))}${B('window','🪟 '+esc(tr('mtWindow')))}${B('erase','⌫ '+esc(tr('mtErase')))}</div>
   <div class="cbBtns">${B('terrain','🪨 '+esc(tr('mtTerrain')))}${B('unterrain','🧹 '+esc(tr('mtUnterrain')))}${B('light','💡 '+esc(tr('mtLight')))}<select id="mtLk">${Object.entries(LIGHT_KINDS).map(([k,L])=>`<option value="${k}" ${MAPT.lightKind===k?'selected':''}>${esc(L[0])}</option>`).join('')}</select></div>
   <small class="smd">${esc(tr(MAPT.mode?'mtHint_'+MAPT.mode:'mtHint'))}</small>
   <label>${esc(tr('lightL'))} <select id="mtLight"><option value="bright">☀ ${esc(tr('lBright'))}</option><option value="dim">🌆 ${esc(tr('lDim'))}</option><option value="dark">🌑 ${esc(tr('lDark'))}</option></select></label>
   <label class="fpChk"><input type="checkbox" id="mtLos" ${v.los?'checked':''}> ${esc(tr('losL'))}</label><label class="fpChk"><input type="checkbox" id="mtShared" ${v.shared?'checked':''}> ${esc(tr('sharedL'))}</label>
   ${f.on?'':`<small class="smd">⚠ ${esc(tr('losNeedsFog'))}</small>`}
   <div class="cbBtns"><button id="mtClrW">${esc(tr('clrWalls'))}</button><button id="mtClrL">${esc(tr('clrLights'))}</button></div>`;
  const fogH=[...p.querySelectorAll('h4')].find(h=>h.textContent===tr('fogH'));if(fogH)p.insertBefore(sec,fogH);else p.append(sec);
  sec.querySelectorAll('[data-mt]').forEach(b=>b.onclick=()=>setMapTool(b.dataset.mt));sec.querySelector('#mtLk').onchange=e=>{MAPT.lightKind=e.target.value;if(MAPT.mode!=='light')setMapTool('light')};
  const L=sec.querySelector('#mtLight');L.value=v.light;L.onchange=()=>send({k:'vis',p:{light:L.value}});
  sec.querySelector('#mtLos').onchange=e=>send({k:'vis',p:{los:e.target.checked}});sec.querySelector('#mtShared').onchange=e=>send({k:'vis',p:{shared:e.target.checked}});
  sec.querySelector('#mtClrW').onclick=()=>{if(confirm(tr('clrWallsQ')))send({k:'wall',op:'clear'})};sec.querySelector('#mtClrL').onclick=()=>{if(confirm(tr('clrLightsQ')))send({k:'light',op:'clear'})};
};
/* HUD: źródło światła niesione przez żeton */
const _hx16=hudExtra;
hudExtra=function(){_hx16();const h=$('#hud');let r=$('#hudLight');if(!r){r=document.createElement('label');r.id='hudLight';r.className='hudOwn';h.insertBefore(r,$('#hudEdit'))}const t=selected;r.hidden=!t||!canCtl(t);if(r.hidden)return;
  const cur=t.light&&t.light.kind||'';r.innerHTML=`💡 <select><option value="">${esc(tr('noLight'))}</option>${Object.entries(LIGHT_KINDS).filter(([k])=>k!=='moon'&&k!=='daylight').map(([k,L])=>`<option value="${k}" ${cur===k?'selected':''}>${esc(L[0])}</option>`).join('')}</select>`;
  r.querySelector('select').onchange=e=>{const k=e.target.value,L=LIGHT_KINDS[k];send({k:'tkp',id:t.id,p:{light:k?{kind:k,b:L[1],d:L[2],col:L[3]}:null}})}};
const _ap16b=apply;apply=function(a){_ap16b(a);if(a.k==='move'||a.k==='tkp'||a.k==='zone')requestAnimationFrame(()=>{try{fogDraw()}catch(e){}})};
addI18n({blockedMove:'A wall or a closed door is in the way (DM: hold Alt to move anyway).',doorHint:'Click to open / close',doorFar:'Your character must stand next to the door.',
  mapH:'Map: walls, light, terrain',mtWall:'Walls',mtDoor:'Door',mtWindow:'Window',mtErase:'Erase',mtTerrain:'Difficult terrain',mtUnterrain:'Clear terrain',mtLight:'Light',
  mtHint:'Draw walls and doors on grid corners. With fog + line of sight on, players see only what their characters can see.',mtHint_wall:'Click corner after corner to draw connected walls; right-click or Esc finishes.',mtHint_door:'Click the two ends of the door.',mtHint_window:'Windows block movement but not sight. Click both ends.',
  mtHint_erase:'Click a wall, door or window to remove it.',mtHint_terrain:'Paint squares: moving into them costs double.',mtHint_unterrain:'Paint over squares to clear difficult terrain.',mtHint_light:'Click on the map to place the chosen light; × removes it.',
  lightL:'Lighting',lBright:'bright (day)',lDim:'dim',lDark:'darkness',losL:'Line of sight (walls block vision)',sharedL:'Players share the party’s vision',losNeedsFog:'Turn on the fog of war below to use line of sight.',clrWalls:'Remove all walls',clrLights:'Remove all lights',clrWallsQ:'Remove every wall, door and window?',clrLightsQ:'Remove every placed light?',noLight:'no light'},
 {blockedMove:'Na drodze stoi ściana albo zamknięte drzwi (MG: przytrzymaj Alt, by przesunąć mimo to).',doorHint:'Kliknij, aby otworzyć / zamknąć',doorFar:'Twoja postać musi stać przy drzwiach.',
  mapH:'Mapa: ściany, światło, teren',mtWall:'Ściany',mtDoor:'Drzwi',mtWindow:'Okno',mtErase:'Gumka',mtTerrain:'Trudny teren',mtUnterrain:'Wyczyść teren',mtLight:'Światło',
  mtHint:'Rysuj ściany i drzwi po rogach kratek. Przy włączonej mgle i linii wzroku gracze widzą tylko to, co widzą ich postacie.',mtHint_wall:'Klikaj róg po rogu, by rysować połączone ściany; prawy klik albo Esc kończy.',mtHint_door:'Kliknij oba końce drzwi.',mtHint_window:'Okna blokują ruch, ale nie wzrok. Kliknij oba końce.',
  mtHint_erase:'Kliknij ścianę, drzwi albo okno, by usunąć.',mtHint_terrain:'Maluj pola: wejście na nie kosztuje podwójnie.',mtHint_unterrain:'Zamaluj pola, by usunąć trudny teren.',mtHint_light:'Kliknij na mapie, by postawić wybrane światło; × usuwa.',
  lightL:'Oświetlenie',lBright:'jasno (dzień)',lDim:'półmrok',lDark:'ciemność',losL:'Linia wzroku (ściany zasłaniają)',sharedL:'Gracze dzielą widzenie drużyny',losNeedsFog:'Włącz poniżej mgłę wojny, by używać linii wzroku.',clrWalls:'Usuń wszystkie ściany',clrLights:'Usuń wszystkie światła',clrWallsQ:'Usunąć wszystkie ściany, drzwi i okna?',clrLightsQ:'Usunąć wszystkie postawione światła?',noLight:'bez światła'});
