/* ================= v20c: kreator map — okno, edytor, potwory, biblioteka, wstawianie na stół ================= */
const MGS={type:'dungeon',style:'art',w:30,h:22,seed:1,dens:.5,rooms:0,traps:1,lava:false,tod:'auto',fog:true,mons:'auto',diff:1,party:true,clear:true,tool:'none',mat:'stone',obj:'barrel',G:null,list:[]};
try{Object.assign(MGS,JSON.parse(localStorage.getItem('mgSet')||'{}'),{G:null,list:[],tool:'none'})}catch(e){}
const MG_THEME={dungeon:['undead','goblinoid','construct','aberration','ooze','humanoid'],cave:['beast','monstrosity','goblinoid','ooze','aberration'],building:['humanoid'],house:['humanoid'],tavern:['humanoid'],temple:['undead','humanoid','fiend','celestial'],
  outdoor:['beast','humanoid','fey','plant','monstrosity'],road:['humanoid','beast','goblinoid'],river:['beast','monstrosity','humanoid','fey'],city:['humanoid'],swamp:['beast','plant','undead','monstrosity'],camp:['humanoid','goblinoid'],ruins:['undead','construct','monstrosity'],
  graveyard:['undead'],ship:['humanoid','monstrosity'],desert:['monstrosity','elemental','beast','undead'],winter:['beast','giant','elemental','monstrosity'],arena:['humanoid','beast','monstrosity','giant']};
const UNDER=['dungeon','cave'];
const mgSave=()=>{try{const o=Object.assign({},MGS);delete o.G;delete o.list;localStorage.setItem('mgSet',JSON.stringify(o))}catch(e){}};
function mgTod(){return MGS.tod==='auto'?(UNDER.includes(MGS.type)?'under':MGS.type==='graveyard'?'night':'day'):MGS.tod}
/* ---------- potwory do starcia ---------- */
function mgPickMonsters(){const th=MG_THEME[MGS.type]||['humanoid'],b=encBudget()[MGS.diff]||400,p=encParty(),lv=Math.round(p.lvls.reduce((a,l)=>a+l,0)/p.lvls.length)||1;
  const pool=(CAT.monsters||[]).filter(m=>crXp(m.cr)>0&&crNum(m.cr)<=Math.max(lv+2,1)&&th.some(w=>((m.type||'')+' '+m.name).toLowerCase().includes(w)));if(!pool.length)return[];
  const R=Math.random,out=[];let left=b;
  const bosses=pool.filter(m=>crXp(m.cr)>=b*.3&&crXp(m.cr)<=b*.6);if(bosses.length&&R()<.75){const m=bosses[Math.floor(R()*bosses.length)];out.push({id:m.id,n:1});left-=crXp(m.cr)}
  const mins=pool.filter(m=>crXp(m.cr)<=left/2);if(mins.length){const m=mins[Math.floor(R()*mins.length)],n=Math.max(1,Math.min(8,Math.floor(left/crXp(m.cr))));out.push({id:m.id,n});left-=n*crXp(m.cr)}
  else if(!out.length){const m=pool.slice().sort((a,b2)=>crXp(a.cr)-crXp(b2.cr))[0];out.push({id:m.id,n:1})}
  return out}
const mgListXp=l=>l.reduce((a,e)=>{const m=CAT.monsters.find(x=>x.id===e.id);return a+(m?crXp(m.cr)*e.n:0)},0);
/* ---------- geometria dla stołu ---------- */
function mgWalls(G,g){const segs=new Map(),add=(d,x,y,type,o)=>{const k=d+':'+x+','+y;if(segs.has(k)&&segs.get(k).type==='wall')return;segs.set(k,Object.assign({d,x,y,type},o||{}))};
  for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){const sA=mgSolid(G,x,y),ch=mgGet(G,x,y)==='chasm';
    [[1,0,'v',x+1,y],[0,1,'h',x,y+1]].forEach(([dx,dy,d,ex,ey])=>{if(!mgIn(G,x+dx,y+dy))return;const sB=mgSolid(G,x+dx,y+dy),chB=mgGet(G,x+dx,y+dy)==='chasm';
      if(sA!==sB)add(d,ex,ey,'wall');else if(!sA&&ch!==chB)add(d,ex,ey,'window')})}
  Object.entries(G.e).forEach(([k,v])=>{const[d,xy]=k.split(':'),[x,y]=xy.split(',').map(Number);const a=mgSolid(G,x,y),b=d==='h'?mgSolid(G,x,y-1):mgSolid(G,x-1,y);if(a&&b)return;
    if(v==='wall')add(d,x,y,'wall');else if(v==='window'||v==='fence'||v==='bars'||v==='cliff')add(d,x,y,'window');else segs.set(k,{d,x,y,type:'door',locked:v==='locked'?1:0,secret:v==='secret'?1:0})});
  G.o.forEach(o=>{const b=(MOBJ[o.t]||{}).b;if(!b)return;const ty=b==='all'?'wall':'window';[['h',o.x,o.y],['h',o.x,o.y+1],['v',o.x,o.y],['v',o.x+1,o.y]].forEach(([d,x,y])=>add(d,x,y,ty))});
  /* łączenie współliniowych odcinków tego samego typu */
  const out=[],used=new Set();const key=(d,x,y)=>d+':'+x+','+y;
  segs.forEach((s,k)=>{if(used.has(k))return;used.add(k);if(s.type==='door'){out.push({id:uid(),x1:s.x*g,y1:s.y*g,x2:(s.d==='h'?s.x+1:s.x)*g,y2:(s.d==='h'?s.y:s.y+1)*g,type:'door',open:false,locked:s.locked||0,secret:s.secret||0});return}
    let a=s.d==='h'?s.x:s.y,b=a;const nx=i=>s.d==='h'?key('h',i,s.y):key('v',s.x,i);
    while(segs.has(nx(a-1))&&segs.get(nx(a-1)).type===s.type&&!used.has(nx(a-1))){a--;used.add(nx(a))}while(segs.has(nx(b+1))&&segs.get(nx(b+1)).type===s.type&&!used.has(nx(b+1))){b++;used.add(nx(b))}
    out.push(s.d==='h'?{id:uid(),x1:a*g,y1:s.y*g,x2:(b+1)*g,y2:s.y*g,type:s.type,open:false}:{id:uid(),x1:s.x*g,y1:a*g,x2:s.x*g,y2:(b+1)*g,type:s.type,open:false})});
  return out}
function mgFreeNear(G,cx,cy,taken,n){const out=[],q=[[cx,cy]],seen=new Set([cx+','+cy]);for(let h=0;h<q.length&&out.length<n;h++){const[x,y]=q[h];if(mgFree(G,x,y)&&!taken.has(x+','+y)&&!['deep','lava'].includes(mgGet(G,x,y))){out.push([x,y]);taken.add(x+','+y)}
  [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].forEach(([dx,dy])=>{const k=(x+dx)+','+(y+dy);if(!seen.has(k)&&mgIn(G,x+dx,y+dy)&&!mgSolid(G,x+dx,y+dy)){seen.add(k);q.push([x+dx,y+dy])}})}return out}
function mgImage(G,g,style,tod){MG_TOD=tod||'day';const lim=7.5e6,g2=(G.w*g)*(G.h*g)>lim?Math.max(16,Math.floor(Math.sqrt(lim/(G.w*G.h)))):g;let cv=mgRender(G,g2,style);
  if(g2!==g){const b=document.createElement('canvas');b.width=G.w*g;b.height=G.h*g;const x=b.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,0,0,b.width,b.height);cv=b}
  let u=cv.toDataURL('image/webp',.88);if(!u.startsWith('data:image/webp'))u=cv.toDataURL('image/jpeg',.88);return{u,cv}}
/* ---------- wstawienie na stół ---------- */
async function mgApply(){const G=MGS.G;if(!G||!isHost)return;if(S.combat&&S.combat.started&&!confirm(tr('mgCombatQ')))return;
  {const b=$('#mgBox .mgBtns .primary:last-child');if(b){b.disabled=true;b.textContent='⏳ '+tr('mgWorking')}}await new Promise(r=>setTimeout(r,40));
  const g=S.grid,tod=mgTod(),{u}=mgImage(G,g,MGS.style,tod);
  try{if(S.settings&&S.settings.scene){const l=await scenes(),cur=l.find(x=>x.id===S.settings.scene);if(cur&&confirm(tr('sceneStoreQ',cur.name))){Object.assign(cur,sceneSnap(cur.name,cur.id));await kvPut('scenes',l)}S.settings.scene=null}}catch(e){}
  S.combat=null;S.map=u;S.w=G.w*g;S.h=G.h*g;S.zones=[];S.walls=mgWalls(G,g);S.terrain=[];
  const tr2=new Set();for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++)if(MM[mgGet(G,x,y)].d)tr2.add(x+','+y);G.o.forEach(o=>{if((MOBJ[o.t]||{}).d)tr2.add(o.x+','+o.y)});S.terrain=[...tr2];
  S.lights=G.o.filter(o=>(MOBJ[o.t]||{}).L).map(o=>{const k=MOBJ[o.t].L,L=LIGHT_KINDS[k]||LIGHT_KINDS.torch;return{id:uid(),x:o.x*g+g/2,y:o.y*g+g/2,b:L[1],d:L[2],col:L[3],kind:k}});
  S.mobj=G.o.filter(o=>(MOBJ[o.t]||{}).cov).map(o=>({x:o.x,y:o.y,cov:MOBJ[o.t].cov,t:o.t}));
  const lava=mgCells(G,(x,y)=>mgGet(G,x,y)==='lava').map(([x,y])=>x+','+y);
  S.hazards=G.hz.filter(h=>h.k==='trap'&&MGS.traps).map(h=>({id:uid(),k:'trap',cells:[h.x+','+h.y],n:h.n,sv:h.sv,dc:h.dc,d:h.d,t:h.t,fx:h.fx,hid:1}));if(lava.length)S.hazards.push({id:uid(),k:'lava',cells:lava,n:'lava',d:'4d10',t:'fire',hid:0});
  S.vis=Object.assign(VIS(),{los:true,light:tod==='day'?'bright':tod==='dusk'?'dim':'dark'});
  S.fog=MGS.fog?{on:true,rev:[],vis:30,party:true}:{on:false,rev:[],vis:30,party:true};
  const pcs=S.tokens.filter(t=>isPc(t)||(t.sheet&&t.sheet.summoner));if(MGS.clear)S.tokens=pcs;
  const taken=new Set();if(MGS.party){const sp=G.sp.p[0]||[1,1],cells=mgFreeNear(G,sp[0],sp[1],taken,pcs.length);pcs.forEach((t,i)=>{if(cells[i]){t.x=cells[i][0]*g;t.y=cells[i][1]*g}})}
  else pcs.forEach((t,i)=>{if(t.x>=S.w||t.y>=S.h){t.x=(i%6)*g;t.y=Math.floor(i/6)*g}});
  selected=null;render();bc({t:'state',s:redactState()});save();
  /* potwory */
  const list=MGS.mons==='enc'?ENC.list:MGS.mons==='auto'?MGS.list:[];const before=new Set(S.tokens.map(t=>t.id));
  list.forEach(e=>{const m=CAT.monsters.find(x=>x.id===e.id);if(m)for(let i=0;i<e.n;i++)addMonster(m)});
  const nu=S.tokens.filter(t=>!before.has(t.id));if(nu.length){const pts=G.sp.m.length?G.sp.m:[[G.w-2,Math.floor(G.h/2)]];nu.forEach((t,i)=>{const p=pts[i%pts.length],c=mgFreeNear(G,p[0],p[1],taken,1)[0];if(c){t.x=c[0]*g;t.y=c[1]*g}});render();bc({t:'state',s:redactState()});save()}
  send({k:'sys',text:tr('mgPlaced',tr('mgt_'+MGS.type),G.w,G.h)});const b=$('#mgBox');if(b)b.remove();
  try{dmRefreshForce()}catch(e){}}
/* ---------- biblioteka ---------- */
const mgSer=G=>({w:G.w,h:G.h,c:Array.from(G.c),e:G.e,o:G.o,hz:G.hz,sp:G.sp,out:G.out,type:G.type,seed:G.seed,houses:G.houses||null,lv:G.lv||null,ramps:G.ramps||null});
const mgDe=o=>Object.assign({},o,{c:Uint8Array.from(o.c),L:[]});
async function mgLib(){return(await kvGet('maplib'))||[]}
async function mgLibSave(){const G=MGS.G;if(!G)return;const n=(prompt(tr('mgNameQ'),tr('mgt_'+MGS.type)+' '+G.w+'×'+G.h)||'').trim();if(!n)return;
  const th=mgRender(G,6,MGS.style).toDataURL('image/jpeg',.7),l=await mgLib();l.push({id:uid(),name:n,style:MGS.style,tod:MGS.tod,G:mgSer(G),thumb:th,at:Date.now()});await kvPut('maplib',l);say(tr('mgSaved',esc(n)),'sys');mgDraw()}
function mgPng(){const G=MGS.G;if(!G)return;const{cv}=mgImage(G,Math.max(S.grid,70),MGS.style,mgTod());cv.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`mapa-${MGS.type}-${G.w}x${G.h}.png`;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)},'image/png')}
/* ---------- okno ---------- */
function mgGen(newSeed){if(newSeed)MGS.seed=Math.floor(Math.random()*1e9);const lv=(()=>{try{const p=encParty();return Math.round(p.lvls.reduce((a,l)=>a+l,0)/p.lvls.length)}catch(e){return 3}})();
  MGS.G=mgMake({type:MGS.type,w:MGS.w,h:MGS.h,seed:MGS.seed,dens:+MGS.dens,rooms:+MGS.rooms||0,lava:MGS.lava,lvl:lv});if(MGS.mons==='auto'&&!MGS.list.length)MGS.list=mgPickMonsters();mgSave()}
function mgOpen(){if(!isHost)return;let box=$('#mgBox');if(box)box.remove();box=hE('div',{id:'mgBox',className:'hbModal'});document.body.append(box);if(!MGS.G)mgGen(true);mgDraw()}
let mgPrevG=0;
function mgDraw(){const box=$('#mgBox');if(!box)return;box.innerHTML='';const card=hE('div',{className:'hbCard wide mgCard'});box.append(card);
  card.append(hE('div',{className:'fpHead'},hE('b',{textContent:'🗺 '+tr('mgTitle')}),Object.assign(hE('button',{textContent:'×'}),{onclick:()=>box.remove()})));
  const wrap=hE('div',{className:'mgWrap'}),side=hE('div',{className:'mgSide'}),main=hE('div',{className:'mgMain'});wrap.append(side,main);card.append(wrap);
  const F=(l,i,t)=>{const e=hE('label',{className:'hbF'},hE('span',{textContent:l}),i);if(t)e.title=t;return e};const Sel=(opts,v,on)=>{const s=hE('select');opts.forEach(([a,b])=>s.append(hE('option',{value:a,textContent:b})));s.value=v;s.onchange=()=>on(s.value);return s};
  const regen=()=>{mgGen(false);mgDraw()};
  side.append(F(tr('mgType'),Sel(Object.keys(MG_TYPES).map(k=>[k,MG_TYPES[k]+' '+tr('mgt_'+k)]),MGS.type,v=>{MGS.type=v;MGS.list=[];mgGen(true);mgDraw()})));
  side.append(F(tr('mgStyle'),Sel([['art','🖌 '+tr('mgsArt')],['pastel','🎨 '+tr('mgsPastel')],['board','🎲 '+tr('mgsBoard')],['parch','📜 '+tr('mgsParch')]],MGS.style,v=>{MGS.style=v;mgSave();mgDraw()})));
  const wI=hE('input',{type:'number',min:12,max:80,value:MGS.w}),hI=hE('input',{type:'number',min:10,max:60,value:MGS.h});wI.onchange=()=>{MGS.w=Math.max(12,Math.min(80,+wI.value||30));regen()};hI.onchange=()=>{MGS.h=Math.max(10,Math.min(60,+hI.value||22));regen()};
  side.append(hE('div',{className:'mgRow'},F(tr('mgW'),wI),F(tr('mgH'),hI)),hE('div',{className:'smd',textContent:tr('mgSizeNote',MGS.w*5,MGS.h*5,S.grid)}));
  const dn=hE('input',{type:'range',min:.15,max:.8,step:.05,value:MGS.dens});dn.onchange=()=>{MGS.dens=+dn.value;regen()};side.append(F(tr('mgDens'),dn,tr('mgDensT')));
  if(MGS.type==='dungeon'){const rI=hE('input',{type:'number',min:0,max:30,value:MGS.rooms||0});rI.onchange=()=>{MGS.rooms=+rI.value||0;regen()};side.append(F(tr('mgRooms'),rI))}
  if(MGS.type==='cave'){const lv=hE('input',{type:'checkbox',checked:MGS.lava});lv.onchange=()=>{MGS.lava=lv.checked;regen()};side.append(hE('label',{className:'mgChk'},lv,' 🔥 '+tr('mgLava')))}
  side.append(F(tr('mgTod'),Sel([['auto',tr('mgTodAuto')],['day','☀ '+tr('mgDay')],['dusk','🌇 '+tr('mgDusk')],['night','🌙 '+tr('mgNight')],['under','🕯 '+tr('mgUnder')]],MGS.tod,v=>{MGS.tod=v;mgSave();mgDraw()})));
  const ck=(k,l)=>{const c=hE('input',{type:'checkbox',checked:!!MGS[k]});c.onchange=()=>{MGS[k]=c.checked;mgSave()};return hE('label',{className:'mgChk'},c,' '+l)};
  side.append(ck('fog','🌫 '+tr('mgFog')),ck('traps','⚠ '+tr('mgTraps')),ck('party','🧙 '+tr('mgParty')),ck('clear','🧹 '+tr('mgClear')));
  /* potwory */
  const ms=hE('div',{className:'mgMons'});side.append(ms);ms.append(F(tr('mgMons'),Sel([['none',tr('mgMonNone')],['auto','🎲 '+tr('mgMonAuto')],['enc','⚔ '+tr('mgMonEnc')]],MGS.mons,v=>{MGS.mons=v;if(v==='auto'&&!MGS.list.length)MGS.list=mgPickMonsters();mgSave();mgDraw()})));
  if(MGS.mons==='auto'){ms.append(F(tr('mgDiff'),Sel([['0',tr('encLow')],['1',tr('encMod')],['2',tr('encHigh')]],String(MGS.diff),v=>{MGS.diff=+v;MGS.list=mgPickMonsters();mgSave();mgDraw()})));
    const L=MGS.list,b=encBudget()[MGS.diff];ms.append(hE('div',{className:'smd',innerHTML:L.length?L.map(e=>{const m=CAT.monsters.find(x=>x.id===e.id);return m?`<b>${esc(m.name)}</b> ×${e.n} <small>(CR ${esc(String(m.cr))})</small>`:''}).join('<br>')+`<br><small>${mgListXp(L)} XP / ${b} XP</small>`:esc(tr('mgMonNo'))}));
    const rr=hE('button',{textContent:'🎲 '+tr('mgMonRe')});rr.onclick=()=>{MGS.list=mgPickMonsters();mgDraw()};ms.append(rr)}
  if(MGS.mons==='enc'){ms.append(hE('div',{className:'smd',innerHTML:ENC.list.length?ENC.list.map(e=>{const m=CAT.monsters.find(x=>x.id===e.id);return m?`${esc(m.name)} ×${e.n}`:''}).join('<br>'):esc(tr('mgEncEmpty'))}))}
  /* podgląd + edytor */
  const G=MGS.G,mw=Math.min(innerWidth*.66,980),mh=innerHeight*.66,gp=Math.max(8,Math.floor(Math.min(mw/G.w,mh/G.h)));
  const tb=hE('div',{className:'mgTools'});const TOOLS=[['none','👆'],['floor','⬜'],['solid','🧱'],['rough','🪨'],['water','💧'],['lava','🔥'],['chasm','🕳'],['edge','🚪'],['obj','📦'],['trap','⚠'],['pstart','🟢'],['mstart','🔴'],['erase','🧽']];
  TOOLS.forEach(([k,ic])=>{const b=hE('button',{textContent:ic,title:tr('mgTool_'+k)});b.classList.toggle('on',MGS.tool===k);b.onclick=()=>{MGS.tool=k;mgDraw()};tb.append(b)});
  if(MGS.tool==='floor')tb.append(Sel(['stone','wood','dirt','grass','road','sand','snow','tiles','carpet','deck'].map(m=>[m,tr('mm_'+m)]),MGS.mat,v=>MGS.mat=v));
  if(MGS.tool==='rough')tb.append(Sel(['rubble','brush','mud','snow','ice','shallow'].map(m=>[m,tr('mm_'+m)]),['rubble','brush','mud','snow','ice','shallow'].includes(MGS.mat)?MGS.mat:'rubble',v=>MGS.mat=v));
  if(MGS.tool==='obj')tb.append(Sel(Object.keys(MOBJ).map(k=>[k,tr('mo_'+k)]),MGS.obj,v=>MGS.obj=v));
  tb.append(hE('span',{className:'smd mgHint',textContent:tr('mgToolHint_'+MGS.tool)||''}));
  main.append(tb);
  const st=hE('div',{className:'mgStage'});MG_TOD=mgTod();const cv=mgRender(G,gp,MGS.style);cv.className='mgPrev';const ov=hE('canvas',{className:'mgOv',width:cv.width,height:cv.height});st.append(cv,ov);main.append(st);
  mgOverlay(ov,G,gp);mgEditWire(ov,G,gp,cv);
  const seed=hE('span',{className:'smd',textContent:tr('mgSeed')+': '+MGS.seed});
  const bNew=hE('button',{className:'primary',textContent:'🎲 '+tr('mgNew')});bNew.onclick=()=>{MGS.list=MGS.mons==='auto'?mgPickMonsters():MGS.list;mgGen(true);mgDraw()};
  const bGo=hE('button',{className:'primary',textContent:'✔ '+tr('mgPlace')});bGo.onclick=mgApply;
  const bSave=hE('button',{textContent:'💾 '+tr('mgLibSave')});bSave.onclick=mgLibSave;const bPng=hE('button',{textContent:'🖼 PNG'});bPng.onclick=mgPng;
  main.append(hE('div',{className:'hbBtns mgBtns'},seed,bNew,bSave,bPng,bGo));
  /* biblioteka */
  mgLib().then(l=>{if(!l.length)return;const lb=hE('details',{className:'mgLib'});lb.append(hE('summary',{textContent:'📚 '+tr('mgLib')+' ('+l.length+')'}));const row=hE('div',{className:'mgLibRow'});lb.append(row);
    l.slice().reverse().forEach(m=>{const it=hE('div',{className:'mgLibIt'});const im=hE('img',{src:m.thumb,title:m.name});im.onclick=()=>{MGS.G=mgDe(m.G);MGS.type=m.G.type;MGS.style=m.style||MGS.style;MGS.tod=m.tod||'auto';MGS.w=m.G.w;MGS.h=m.G.h;MGS.seed=m.G.seed;mgDraw()};
      const d=hE('button',{textContent:'🗑'});d.onclick=async()=>{if(!confirm(tr('mgDelQ',m.name)))return;await kvPut('maplib',(await mgLib()).filter(x=>x.id!==m.id));mgDraw()};it.append(im,hE('small',{textContent:m.name}),d);row.append(it)});main.append(lb)})}
function mgOverlay(ov,G,g){const c=ov.getContext('2d');c.clearRect(0,0,ov.width,ov.height);c.strokeStyle='rgba(0,0,0,.08)';c.lineWidth=1;
  for(let x=0;x<=G.w;x++){c.beginPath();c.moveTo(x*g+.5,0);c.lineTo(x*g+.5,G.h*g);c.stroke()}for(let y=0;y<=G.h;y++){c.beginPath();c.moveTo(0,y*g+.5);c.lineTo(G.w*g,y*g+.5);c.stroke()}
  const mark=(x,y,t,col)=>{c.fillStyle=col;c.beginPath();c.arc(x*g+g/2,y*g+g/2,g*.38,0,7);c.fill();c.fillStyle='#fff';c.font=`bold ${Math.max(8,g*.5)}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x*g+g/2,y*g+g/2+1)};
  G.hz.forEach(h=>{if(h.k==='trap')mark(h.x,h.y,'!','rgba(220,50,50,.85)')});(G.sp.p||[]).forEach(([x,y])=>mark(x,y,'P','rgba(40,170,90,.9)'));(G.sp.m||[]).forEach(([x,y])=>mark(x,y,'M','rgba(200,60,60,.9)'));
  Object.entries(G.e).forEach(([k,v])=>{if(v!=='secret'&&v!=='locked')return;const[d,xy]=k.split(':'),[x,y]=xy.split(',').map(Number);const px=d==='h'?x*g+g/2:x*g,py=d==='h'?y*g:y*g+g/2;c.fillStyle=v==='secret'?'rgba(150,80,220,.95)':'rgba(220,150,40,.95)';c.beginPath();c.arc(px,py,g*.22,0,7);c.fill();c.fillStyle='#fff';c.font=`bold ${Math.max(7,g*.3)}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(v==='secret'?'S':'🔒'.length>1?'L':'L',px,py+1)})}
function mgEditWire(ov,G,g,cv){let down=false,dirty=false;
  const cell=e=>{const r=ov.getBoundingClientRect(),x=(e.clientX-r.left)*ov.width/r.width,y=(e.clientY-r.top)*ov.height/r.height;return{x:Math.floor(x/g),y:Math.floor(y/g),fx:x/g,fy:y/g}};
  const paint=e=>{const p=cell(e);if(!mgIn(G,p.x,p.y))return;const T=MGS.tool,del=(arr,f)=>{for(let i=arr.length-1;i>=0;i--)if(f(arr[i]))arr.splice(i,1)};
    if(T==='floor')mgSet(G,p.x,p.y,MGS.mat);else if(T==='solid')mgSet(G,p.x,p.y,G.type==='city'?'roof':UNDER.includes(G.type)||G.type==='arena'?'rock':'brick');else if(T==='rough')mgSet(G,p.x,p.y,['rubble','brush','mud','snow','ice','shallow'].includes(MGS.mat)?MGS.mat:'rubble');
    else if(T==='water')mgSet(G,p.x,p.y,e.shiftKey?'shallow':'deep');else if(T==='lava')mgSet(G,p.x,p.y,'lava');else if(T==='chasm')mgSet(G,p.x,p.y,'chasm');
    else if(T==='erase'){del(G.o,o=>o.x===p.x&&o.y===p.y);del(G.hz,h=>h.x===p.x&&h.y===p.y)}
    else return;dirty=true;const c=ov.getContext('2d');c.fillStyle='rgba(255,210,80,.35)';c.fillRect(p.x*g,p.y*g,g,g)};
  ov.onpointerdown=e=>{const T=MGS.tool;if(T==='none')return;e.preventDefault();const p=cell(e);if(!mgIn(G,p.x,p.y))return;
    if(T==='edge'){const fx=p.fx-p.x,fy=p.fy-p.y,dl=Math.min(fx,1-fx),dt=Math.min(fy,1-fy);let k;if(dt<dl)k='h:'+p.x+','+(fy<.5?p.y:p.y+1);else k='v:'+(fx<.5?p.x:p.x+1)+','+p.y;
      const cyc=['','door','locked','secret','window','fence','bars','wall'],cur=G.e[k]||'',nx=cyc[(cyc.indexOf(cur)+1)%cyc.length];if(nx)G.e[k]=nx;else delete G.e[k];mgDraw();return}
    if(T==='obj'){if(!mgSolid(G,p.x,p.y)){const i=G.o.findIndex(o=>o.x===p.x&&o.y===p.y);if(i>=0)G.o.splice(i,1);else G.o.push({t:MGS.obj,x:p.x,y:p.y})}mgDraw();return}
    if(T==='trap'){const i=G.hz.findIndex(h=>h.x===p.x&&h.y===p.y);if(i>=0)G.hz.splice(i,1);else{G.hz.push({x:p.x,y:p.y,k:'trap'});const tmp=mgMake({type:'dungeon',w:12,h:10,seed:Date.now()%1e6,lvl:(()=>{try{const q=encParty();return Math.round(q.lvls.reduce((a,l)=>a+l,0)/q.lvls.length)}catch(e){return 3}})()});
      const src=tmp.hz.find(h=>h.n)||{n:'trapPit',sv:'dex',dc:13,d:'2d10',t:'bludgeoning',hid:1};Object.assign(G.hz[G.hz.length-1],{n:src.n,sv:src.sv,dc:src.dc,d:src.d,t:src.t,fx:src.fx||'',hid:1})}mgDraw();return}
    if(T==='pstart'){G.sp.p=[[p.x,p.y]];mgDraw();return}if(T==='mstart'){const i=G.sp.m.findIndex(([x,y])=>x===p.x&&y===p.y);if(i>=0)G.sp.m.splice(i,1);else G.sp.m.push([p.x,p.y]);mgDraw();return}
    down=true;ov.setPointerCapture(e.pointerId);paint(e)};
  ov.onpointermove=e=>{if(down)paint(e)};ov.onpointerup=()=>{if(down){down=false;if(dirty)mgDraw()}}}
/* przycisk w nagłówku DM-a */
setTimeout(()=>{const ht=$('#hdrTools .host-only');if(ht&&!$('#bMapGen')){const b=hE('button',{id:'bMapGen',textContent:'🗺 '+tr('mgBtn')});b.onclick=mgOpen;ht.append(b)}},0);
/* sceny zapamiętują pułapki i osłony */
{const _ss=sceneSnap;sceneSnap=function(name,id){const o=_ss(name,id);o.hazards=JSON.parse(JSON.stringify(S.hazards||[]));o.mobj=JSON.parse(JSON.stringify(S.mobj||[]));o.vis=Object.assign({},S.vis||{});return o};
 const _sg=sceneGo;sceneGo=async function(id){const l=await scenes(),s=l.find(x=>x.id===id);await _sg(id);if(s&&S.settings.scene===id){S.hazards=s.hazards||[];S.mobj=s.mobj||[];if(s.vis)S.vis=s.vis;bc({t:'state',s:redactState()});save();render()}}}
{const _rs=redactState;redactState=function(){const o=_rs();if(o.hazards)o.hazards=o.hazards.filter(h=>!h.hid);return o}}
const MGI_EN={mgBtn:'Map creator',mgTitle:'Map creator',mgType:'Map type',mgStyle:'Style',mgsArt:'Painted (art)',mgsPastel:'Pastel',mgsBoard:'Board game',mgsParch:'Parchment',mgW:'Width (squares)',mgH:'Height (squares)',mgSizeNote:'= {0} × {1} ft · 1 square = 5 ft · {2} px per square (Grid setting)',
  mgDens:'Density (trees, obstacles, cave)',mgDensT:'More = denser forest / tighter cave',mgRooms:'Rooms (0 = auto)',mgLava:'Lava',mgTod:'Light / time of day',mgTodAuto:'Automatic',mgDay:'Day',mgDusk:'Dusk',mgNight:'Night',mgUnder:'Underground (dark)',
  mgFog:'Fog of war from the start',mgTraps:'Traps',mgParty:'Put the party at the start',mgClear:'Remove current monsters',mgMons:'Monsters',mgMonNone:'none',mgMonAuto:'pick for me',mgMonEnc:'from the encounter builder',mgDiff:'Difficulty',mgMonNo:'No matching monsters in the data pack.',mgMonRe:'Other monsters',mgEncEmpty:'The encounter builder is empty.',
  mgNew:'New map',mgPlace:'Place on the table',mgLibSave:'Save to library',mgLib:'Map library',mgNameQ:'Map name:',mgSaved:'💾 Map saved: {0}',mgDelQ:'Delete map "{0}"?',mgSeed:'Seed',mgCombatQ:'A fight is in progress. Replace the map and end the fight?',mgWorking:'Drawing the map…',mgPlaced:'🗺 New map: {0} ({1}×{2} squares)',
  mgTool_none:'No tool',mgTool_floor:'Floor',mgTool_solid:'Wall (solid)',mgTool_rough:'Difficult terrain',mgTool_water:'Deep water (Shift: shallow)',mgTool_lava:'Lava',mgTool_chasm:'Chasm (blocks movement, not sight)',mgTool_edge:'Door / window / thin wall',mgTool_obj:'Object',mgTool_trap:'Trap',mgTool_pstart:'Party start',mgTool_mstart:'Monster spot',mgTool_erase:'Remove object / trap',
  mgToolHint_none:'Pick a tool to edit the map.',mgToolHint_edge:'Click near the edge of a square: door → locked → secret → window → fence → wall → nothing.',mgToolHint_obj:'Click: add / remove an object.',mgToolHint_floor:'Drag to paint.',mgToolHint_solid:'Drag to paint walls.',mgToolHint_rough:'Drag to paint.',mgToolHint_water:'Drag; hold Shift for shallow water.',mgToolHint_trap:'Click: add / remove a hidden trap.',mgToolHint_pstart:'Click where the party starts.',mgToolHint_mstart:'Click: add / remove a monster spot.',mgToolHint_erase:'Drag over objects and traps.',mgToolHint_lava:'Drag to paint.',mgToolHint_chasm:'Drag to paint.'};
const MGI_PL={mgBtn:'Kreator map',mgTitle:'Kreator map',mgType:'Typ mapy',mgStyle:'Styl',mgsArt:'Malowany (grafiki)',mgsPastel:'Pastelowy',mgsBoard:'Planszowy',mgsParch:'Pergamin',mgW:'Szerokość (kratki)',mgH:'Wysokość (kratki)',mgSizeNote:'= {0} × {1} ft · 1 kratka = 5 ft · {2} px na kratkę (ustawienie Siatka)',
  mgDens:'Gęstość (drzewa, przeszkody, jaskinia)',mgDensT:'Więcej = gęstszy las / ciaśniejsza jaskinia',mgRooms:'Liczba sal (0 = auto)',mgLava:'Lawa',mgTod:'Światło / pora dnia',mgTodAuto:'Automatycznie',mgDay:'Dzień',mgDusk:'Zmierzch',mgNight:'Noc',mgUnder:'Pod ziemią (ciemno)',
  mgFog:'Mgła wojny od startu',mgTraps:'Pułapki',mgParty:'Ustaw drużynę na starcie',mgClear:'Usuń obecne potwory',mgMons:'Potwory',mgMonNone:'brak',mgMonAuto:'dobierz za mnie',mgMonEnc:'z kreatora starć',mgDiff:'Trudność',mgMonNo:'Brak pasujących potworów w paczce danych.',mgMonRe:'Inne potwory',mgEncEmpty:'Kreator starć jest pusty.',
  mgNew:'Nowa mapa',mgPlace:'Wstaw na stół',mgLibSave:'Zapisz w bibliotece',mgLib:'Biblioteka map',mgNameQ:'Nazwa mapy:',mgSaved:'💾 Zapisano mapę: {0}',mgDelQ:'Usunąć mapę „{0}”?',mgSeed:'Ziarno',mgCombatQ:'Trwa walka. Podmienić mapę i zakończyć walkę?',mgWorking:'Rysuję mapę…',mgPlaced:'🗺 Nowa mapa: {0} ({1}×{2} kratek)',
  mgTool_none:'Bez narzędzia',mgTool_floor:'Podłoga',mgTool_solid:'Ściana (pełna)',mgTool_rough:'Trudny teren',mgTool_water:'Głęboka woda (Shift: płytka)',mgTool_lava:'Lawa',mgTool_chasm:'Przepaść (blokuje ruch, nie wzrok)',mgTool_edge:'Drzwi / okno / cienka ściana',mgTool_obj:'Obiekt',mgTool_trap:'Pułapka',mgTool_pstart:'Start drużyny',mgTool_mstart:'Miejsce potworów',mgTool_erase:'Usuń obiekt / pułapkę',
  mgToolHint_none:'Wybierz narzędzie, żeby poprawić mapę.',mgToolHint_edge:'Kliknij przy krawędzi kratki: drzwi → zamknięte → sekretne → okno → płot → ściana → nic.',mgToolHint_obj:'Klik: dodaj / usuń obiekt.',mgToolHint_floor:'Przeciągnij, żeby malować.',mgToolHint_solid:'Przeciągnij, żeby malować ściany.',mgToolHint_rough:'Przeciągnij, żeby malować.',mgToolHint_water:'Przeciągnij; Shift = płytka woda.',mgToolHint_trap:'Klik: dodaj / usuń ukrytą pułapkę.',mgToolHint_pstart:'Kliknij, gdzie startuje drużyna.',mgToolHint_mstart:'Klik: dodaj / usuń miejsce potworów.',mgToolHint_erase:'Przeciągnij po obiektach i pułapkach.',mgToolHint_lava:'Przeciągnij, żeby malować.',mgToolHint_chasm:'Przeciągnij, żeby malować.'};
const MGT_EN={dungeon:'Dungeon',cave:'Cave',building:'Building',house:'House',tavern:'Tavern',temple:'Temple',outdoor:'Forest glade',road:'Forest road',river:'River & bridge',city:'City streets',swamp:'Swamp',camp:'Bandit camp',ruins:'Ruins',graveyard:'Graveyard & crypt',ship:'Ships / harbour',desert:'Desert oasis',winter:'Winter',arena:'Arena'};
const MGT_PL={dungeon:'Loch',cave:'Jaskinia',building:'Budynek',house:'Dom',tavern:'Karczma',temple:'Świątynia',outdoor:'Leśna polana',road:'Leśna droga',river:'Rzeka z mostem',city:'Ulice miasta',swamp:'Bagno',camp:'Obóz bandytów',ruins:'Ruiny',graveyard:'Cmentarz z kryptą',ship:'Statki / port',desert:'Pustynna oaza',winter:'Zima',arena:'Arena'};
MG_TYPES.house='🛖';
const MM_EN={stone:'Stone',wood:'Wood',dirt:'Dirt',grass:'Grass',road:'Cobbles',sand:'Sand',snow:'Snow',tiles:'Tiles',carpet:'Carpet',deck:'Deck',rubble:'Rubble',brush:'Undergrowth',mud:'Mud',ice:'Ice',shallow:'Shallow water'};
const MM_PL={stone:'Kamień',wood:'Drewno',dirt:'Ziemia',grass:'Trawa',road:'Bruk',sand:'Piasek',snow:'Śnieg',tiles:'Płytki',carpet:'Dywan',deck:'Pokład',rubble:'Gruz',brush:'Zarośla',mud:'Błoto',ice:'Lód',shallow:'Płytka woda'};
const MO_EN={table:'Table',chair:'Chair',barrel:'Barrel',crate:'Crate',pillar:'Pillar',statue:'Statue',bed:'Bed',shelf:'Bookshelf',altar:'Altar',stalagmite:'Stalagmite',boulder:'Boulder',tree:'Tree',pine:'Pine',deadtree:'Dead tree',palm:'Palm',bush:'Bush',tent:'Tent',campfire:'Campfire',torch:'Torch',brazier:'Brazier',lantern:'Lantern',grave:'Grave',cart:'Cart',well:'Well',fountain:'Fountain',sarcophagus:'Sarcophagus',chest:'Chest',rug:'Rug',counter:'Counter',stall:'Market stall',mast:'Mast',rocks:'Rocks',reeds:'Reeds',stairs:'Stairs',anvil:'Anvil',hay:'Hay bale',log:'Log',mushroom:'Glowing mushrooms',crystal:'Glowing crystal',bones:'Bones'};
const MO_PL={table:'Stół',chair:'Krzesło',barrel:'Beczka',crate:'Skrzynia',pillar:'Kolumna',statue:'Posąg',bed:'Łóżko',shelf:'Regał',altar:'Ołtarz',stalagmite:'Stalagmit',boulder:'Głaz',tree:'Drzewo',pine:'Sosna',deadtree:'Martwe drzewo',palm:'Palma',bush:'Krzak',tent:'Namiot',campfire:'Ognisko',torch:'Pochodnia',brazier:'Kosz ognia',lantern:'Latarnia',grave:'Grób',cart:'Wóz',well:'Studnia',fountain:'Fontanna',sarcophagus:'Sarkofag',chest:'Kufer',rug:'Dywan',counter:'Lada',stall:'Stragan',mast:'Maszt',rocks:'Kamienie',reeds:'Trzciny',stairs:'Schody',anvil:'Kowadło',hay:'Bela siana',log:'Kłoda',mushroom:'Świecące grzyby',crystal:'Świecący kryształ',bones:'Kości'};
const pfx=(o,p)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[p+k,v]));
addI18n(Object.assign({},MGI_EN,pfx(MGT_EN,'mgt_'),pfx(MM_EN,'mm_'),pfx(MO_EN,'mo_')),Object.assign({},MGI_PL,pfx(MGT_PL,'mgt_'),pfx(MM_PL,'mm_'),pfx(MO_PL,'mo_')));
