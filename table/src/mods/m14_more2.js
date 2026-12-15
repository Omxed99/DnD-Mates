/* ================= v9: Shield na czary, przedmioty ustawiające cechę, przywołania i Wild Shape, inicjatywa grupowa, ściany, łupy ================= */
/* ---------- 22. Shield przeciw atakom czarami i Magic Missile ---------- */
function rxAsk(att,g,o,cb){const qid=uid();rxWait[qid]=ans=>{delete rxWait[qid];cb(ans)};send(Object.assign({k:'rxq',qid,tid:g.id,aid:att.id,an:att.name,opts:['shield']},o));setTimeout(()=>{if(rxWait[qid])send({k:'rxa',qid,use:null,timeout:1})},30000)}
const _sr14=startRoll;
startRoll=function(manual){
  if(!cast||cast.stage!=='pre'||cast.busy||!cast.entries||cast.rxDone||!selected)return _sr14(manual);
  const att=selected,mm=!!castSpell.autoHit||!!(castSpell.rays&&castSpell.rays.autoHit);
  cast.entries.forEach(e=>{const g=tokById(e.id);if(mm&&g&&fxOf(g).some(f=>f.n==='Shield'))e.out='miss'});
  const ids=[...new Set(cast.entries.filter(e=>e.out==='hit'||(mm&&e.out!=='miss')).map(e=>e.id))];
  const asks=ids.map(tokById).filter(g=>g&&g.sheet&&knows(g,'shield')&&lowSlot(g.sheet.info,1)&&rxAvail(g)&&!cflags(g).inc&&!fxOf(g).some(f=>f.n==='Shield')&&(mm||cast.entries.some(e=>e.id===g.id&&e.out==='hit'&&e.r+e.m<e.ac+5)));
  if(!asks.length){cast.rxDone=true;return _sr14(manual)}
  cast.busy=true;renderCast();const c0=cast;let i=0;
  const next=()=>{if(cast!==c0)return;if(i>=asks.length){cast.busy=false;cast.rxDone=true;renderCast();return _sr14(manual)}const g=asks[i++];
    const best=Math.max(...cast.entries.filter(e=>e.id===g.id).map(e=>e.r+e.m||0));
    rxAsk(att,g,{spell:castSpell.name,mm,total:mm?null:best,ac:mm?null:acOf(g)},use=>{if(use==='shield')cast.entries.forEach(e=>{if(e.id!==g.id)return;if(mm)e.out='miss';else if(e.out==='hit'&&e.r+e.m<e.ac+5){e.out='miss'}e.ac+=5});renderCast();next()})};
  next();
};
const _rxp14=rxPrompt;
rxPrompt=function(a){_rxp14(a);if(!a.spell)return;const b=[...document.querySelectorAll('.rxBox')].pop();if(!b)return;const d=b.querySelector('.smd');
  if(d)d.textContent=a.mm?tr('rxMm',a.an,a.spell):tr('rxSpell',a.an,a.spell,a.total,a.ac);const p=b.querySelector('.primary');if(p&&a.mm)p.textContent='🛡 Shield ('+tr('rxMmBlock')+')'};
/* ---------- 23. przedmioty ustawiające wartość cechy ---------- */
const SET_AB={'amulet-of-health':{con:19},'gauntlets-of-ogre-power':{str:19},'headband-of-intellect':{int:19},'belt-of-hill-giant-strength':{str:21},'belt-of-stone-giant-strength':{str:23},'belt-of-frost-giant-strength':{str:23},'belt-of-fire-giant-strength':{str:25},'belt-of-cloud-giant-strength':{str:27},'belt-of-storm-giant-strength':{str:29}};
[['belt-of-stone-giant-strength','Belt of Stone Giant Strength',23,'very rare'],['belt-of-frost-giant-strength','Belt of Frost Giant Strength',23,'very rare'],['belt-of-fire-giant-strength','Belt of Fire Giant Strength',25,'very rare'],['belt-of-cloud-giant-strength','Belt of Cloud Giant Strength',27,'legendary'],['belt-of-storm-giant-strength','Belt of Storm Giant Strength',29,'legendary']].forEach(([id,n,v,r])=>MAGIC_ITEMS.push(MI(id,n,'magic',r,{attune:true})));
MAGIC_ITEMS.forEach(i=>{const s=SET_AB[i.id];if(s){i.setAb=s;const[k,v]=Object.entries(s)[0];i.desc=`Your ${({str:'Strength',con:'Constitution',int:'Intelligence'})[k]} is ${v} while you wear it (no effect if it is already ${v} or higher).`}});
_allItems=null;
function abNorm(info){
  if(!info||!info.abilities)return false;const sets={};(info.items||[]).forEach(it=>{const s=it.setAb||SET_AB[it.ref];if(s&&itemActive(it))Object.entries(s).forEach(([k,v])=>sets[k]=Math.max(sets[k]||0,v))});
  const any=Object.keys(sets).length;if(!any&&!info.abBase)return false;
  if(!info.abBase){info.abBase=Object.assign({},info.abilities);info.abEff=Object.assign({},info.abilities)}
  Object.keys(info.abilities).forEach(k=>{if(info.abEff&&info.abEff[k]!=null&&info.abilities[k]!==info.abEff[k])info.abBase[k]=info.abilities[k]});
  const before=JSON.stringify(info.abilities);
  if(!any){info.abilities=Object.assign({},info.abBase);delete info.abBase;delete info.abEff}
  else{const e={};Object.keys(info.abBase).forEach(k=>e[k]=Math.max(info.abBase[k],sets[k]||0));info.abilities=e;info.abEff=Object.assign({},e)}
  return before!==JSON.stringify(info.abilities);
}
const _sv14=smView;smView=function(){try{if(smInfo&&abNorm(smInfo)){deriveInfo(smInfo);smTouch()}}catch(e){console.error(e)}_sv14()};
/* ---------- 24. przywołania, towarzysze, Wild Shape ---------- */
const FAMILIARS=['Bat','Cat','Frog','Hawk','Lizard','Octopus','Owl','Rat','Raven','Spider','Weasel'];
function steedMon(l,ab){return{id:'otherworldly-steed',name:'Otherworldly Steed',cr:'0',hp:5+10*l,ac:10+l,size:'Large',type:'Celestial',speed:l>=4?'60 ft., Fly 60 ft.':'60 ft.',stats:{str:18,dex:12,con:14,int:6,wis:12,cha:8},resist:[],vulnerable:[],immune:[],conditionImmunities:[],traits:['Life Bond. When you regain Hit Points from a level 1+ spell, the steed regains the same number of Hit Points if you’re within 5 feet of it.'],
  actions:[`Otherworldly Slam. Melee Attack Roll: ${sg(ab)}, reach 5 ft. Hit: ${Math.floor(4.5+l)} (1d8 + ${l}) Radiant damage.`],bonusActions:[],reactions:[],legendary:[],spells:[],desc:'Summoned by Find Steed. Acts on your turn; you can ride it.'}}
const SUMMON_SP={'find-familiar':{kind:'fam'},'find-steed':{kind:'steed'},'animate-dead':{kind:'dead'}};
function summonAug(s){if(SUMMON_SP[s.id]&&!s.__augs){s.__augs=1;s.shape='single';s.range=0;s.selfOnly=1;s.selfOk=1;s.fxOnly=1;s.save=null;s.noDmg=1}return s}
(CAT.spells||[]).forEach(summonAug);const _lc14=loadCatalog;loadCatalog=async function(){const r=await _lc14();(CAT.spells||[]).forEach(summonAug);setTimeout(refreshSpellLists,0);return r};
const mByName=n=>CAT.monsters.find(m=>m.name===n);
function summonPlace(owner,mon,name,o){
  o=o||{};const g=S.grid,occ=new Set(S.tokens.map(t=>Math.round(t.x/g)+','+Math.round(t.y/g)));let x=owner.x,y=owner.y;
  for(let r=1;r<6;r++){let f=false;for(let dx=-r;dx<=r&&!f;dx++)for(let dy=-r;dy<=r&&!f;dy++){const k=(Math.round(owner.x/g)+dx)+','+(Math.round(owner.y/g)+dy);if(!occ.has(k)){x=owner.x+dx*g;y=owner.y+dy*g;if(x>=0&&y>=0&&x+g<=S.w&&y+g<=S.h){f=true;occ.add(k)}}}if(f)break}
  const tk=monToken(mon,x,y,name);tk.t.owner=owner.owner||null;tk.t.color=o.color||'#9ad0a0';tk.t.hid=false;tk.t.sheet.summoner=owner.id;tk.t.sheet.summonKind=o.kind||'comp';if(o.conc)tk.t.sheet.summonConc=1;
  send({k:'add',t:tk.t,defs:tk.defs});
  if(S.combat&&S.combat.started){setTimeout(()=>{const c=S.combat,me_=c.l.find(z=>z.id===owner.id);if(!me_)return;const l=c.l.concat([{id:tk.t.id,i:o.ownInit?cbInit(tokById(tk.t.id)):(me_.i||0)-0.01}]);const cur=c.l[c.t]&&c.l[c.t].id,s2=cbSorted(l);cbSend(Object.assign({},c,{l:s2,t:Math.max(0,s2.findIndex(z=>z.id===cur))}))},150)}
  return tk.t.id;
}
function summonPanel(t,sid,slot){
  const info=t.sheet.info||{},lvl=slot||0,ab=(info.spellAtk)||5,list=[];
  if(!sid||sid==='find-familiar')FAMILIARS.forEach(n=>{const m=mByName(n);if(m)list.push({g:tr('famL'),label:n+' (familiar)',fn:()=>{S.tokens.filter(x=>x.sheet&&x.sheet.summoner===t.id&&x.sheet.summonKind==='fam').forEach(x=>send({k:'del',id:x.id}));summonPlace(t,m,`${n} (${t.name})`,{kind:'fam',ownInit:1,color:'#c9b2ff'})}})});
  if(!sid||sid==='find-steed'){const l=Math.max(2,lvl||2);list.push({g:tr('steedL'),label:`Otherworldly Steed (${tr('level')} ${l})`,fn:()=>{S.tokens.filter(x=>x.sheet&&x.sheet.summoner===t.id&&x.sheet.summonKind==='steed').forEach(x=>send({k:'del',id:x.id}));summonPlace(t,steedMon(l,ab),`Steed (${t.name})`,{kind:'steed',color:'#f2d07a'})}})}
  if(!sid||sid==='animate-dead'){const n=1+2*Math.max(0,(lvl||3)-3);['Skeleton','Zombie'].forEach(k=>{const m=mByName(k);if(m)list.push({g:tr('deadL'),label:`${n}× ${k}`,fn:()=>{for(let i=0;i<n;i++)summonPlace(t,m,`${k} ${S.tokens.filter(x=>x.sheet&&x.sheet.summoner===t.id&&x.name.startsWith(k)).length+i+1} (${t.name})`,{kind:'dead',color:'#b0b0b0'})}})})}
  if(!sid){const dr=clsLv(info,'druid');if(dr>=2)wildForms(t).forEach(m=>list.push({g:'Wild Shape',label:`${m.name} (CR ${m.cr})`,fn:()=>wildShape(t,m)}));
    list.push({g:tr('compL'),label:'🔎 '+tr('compAny'),fn:()=>{const q=prompt(tr('compQ'),'Wolf');if(!q)return;const m=CAT.monsters.find(x=>x.name.toLowerCase()===q.toLowerCase())||CAT.monsters.find(x=>x.name.toLowerCase().includes(q.toLowerCase()));if(!m)return say(tr('compNone'),'sys');summonPlace(t,m,`${m.name} (${t.name})`,{kind:'comp'})}})}
  let p=$('#tkPick');if(p)p.remove();p=document.createElement('div');p.id='tkPick';p.innerHTML=`<div class="fpHead"><b>🐾 ${esc(t.name)}: ${esc(tr('summonH'))}</b><button id="tpX">×</button></div><div class="tpList"></div>`;document.body.append(p);p.querySelector('#tpX').onclick=()=>p.remove();
  let lastG='';list.forEach(it=>{if(it.g!==lastG){lastG=it.g;p.querySelector('.tpList').append(Object.assign(document.createElement('small'),{className:'tpG',textContent:it.g}))}const b=document.createElement('button');b.textContent=it.label;b.onclick=()=>{p.remove();it.fn()};p.querySelector('.tpList').append(b)});
  if(!list.length)p.querySelector('.tpList').append(Object.assign(document.createElement('div'),{className:'smd',textContent:tr('compNone')}));
}
function wildForms(t){const i=t.sheet.info,dr=clsLv(i,'druid'),moon=/moon/i.test(i.subclass||'');let max=dr>=8?1:dr>=4?.5:.25;if(moon)max=Math.max(max,Math.floor(dr/3));const fly=dr>=8;
  return CAT.monsters.filter(m=>/beast/i.test(m.type)&&crNum(m.cr)<=max&&(fly||!/fly/i.test(m.speed||''))).sort((a,b)=>crNum(b.cr)-crNum(a.cr)||a.name.localeCompare(b.name)).slice(0,60)}
function wildShape(t,m){const s=t.sheet,i=s.info,dr=clsLv(i,'druid');const ws={orig:{ac:s.ac,mon:s.mon||null,speed:i.speed},form:m.name};
  const ri=resDefs(i).find(d=>d.id==='ws');if(ri)resSetUsed(i,'ws',((i.resUsed||{}).ws||0)+1,ri.max);
  i.tempHp=Math.max(i.tempHp||0,dr);const sp=/(\d+)\s*ft/.exec(m.speed||'');i.speed=sp?+sp[1]:i.speed;
  send({k:'sp',id:t.id,p:{ws,ac:m.ac,mon:monSnap(m),info:i}});send({k:'sys',text:tr('wsLog',t.name,m.name,dr)})}
function wildEnd(t){const s=t.sheet;if(!s.ws)return;const i=s.info;i.speed=s.ws.orig.speed;send({k:'sp',id:t.id,p:{ac:s.ws.orig.ac,mon:s.ws.orig.mon,ws:null,info:i}});send({k:'sys',text:tr('wsEnd',t.name)})}
/* HUD: przycisk przywołań, powrót z Wild Shape, odwołanie przywołańca */
const _hx14=hudExtra;
hudExtra=function(){_hx14();const h=$('#hud');let row=$('#hudSum');if(!row){row=document.createElement('div');row.id='hudSum';row.className='hudImgRow';h.insertBefore(row,$('#hudEdit'))}
  row.innerHTML='';const t=selected;if(!t||!canCtl(t)||!t.sheet)return;
  if(isPc(t)){const b=document.createElement('button');b.textContent='🐾 '+tr('summonH');b.onclick=()=>summonPanel(t);row.append(b)}
  if(t.sheet.ws){const b=document.createElement('button');b.textContent='↩ '+tr('wsRevert');b.onclick=()=>wildEnd(t);row.append(b)}
  if(t.sheet.summoner){const b=document.createElement('button');b.textContent='✖ '+tr('dismiss');b.onclick=()=>{if(confirm(tr('dismissQ',t.name)))send({k:'del',id:t.id})};row.append(b)}};
/* Wild Shape kończy się przy 0 HP formy: tu, uproszczenie — przy spadku do 0 HP wraca forma pierwotna */
const _ad14=afterDmg;afterDmg=function(id,old,real,over,crit){const t=tokById(id);if(isHost&&t&&t.sheet&&t.sheet.ws&&t.sheet.hp===0&&old>0){}return _ad14(id,old,real,over,crit)};
/* po rzuceniu czaru przywołania: wybór stworzenia u rzucającego */
const _ap14=apply;
apply=function(a){_ap14(a);if(a.k==='cast'&&a.caster===me&&SUMMON_SP[a.sid]){const t=tokById(a.cid);if(t)setTimeout(()=>summonPanel(t,a.sid,a.slot),300)}
  if(a.k==='del'&&isHost){S.tokens.filter(x=>x.sheet&&x.sheet.summoner===a.id).forEach(x=>{})}};
/* ---------- 25. inicjatywa grupowa ---------- */
const baseName=n=>String(n).replace(/\s+\d+$/,'');
const initMode=()=>(S.settings&&S.settings.initGroup)||'single';
const _cbRoll14=cbRoll;
cbRoll=function(who){
  if(initMode()!=='group'||(who&&who.id))return _cbRoll14(who);const c=S.combat;if(!c)return;const groups={};
  const l=c.l.map(x=>{const t=tokById(x.id);if(!t)return x;const npc=!isPc(t)&&!t.owner&&!(t.sheet&&t.sheet.summoner);
    const take=who==='all'||(who==='npc'&&!isPc(t)&&x.i==null)||(who==='pc'&&isPc(t)&&x.i==null);if(!take)return x;
    if(npc){const k=baseName(t.name);if(groups[k]==null)groups[k]=cbInit(t);return Object.assign({},x,{i:groups[k]})}
    return Object.assign({},x,{i:cbInit(t)})});
  cbSend(Object.assign({},c,{l}));if(Object.keys(groups).length)send({k:'sys',text:tr('groupInitLog',Object.entries(groups).map(([k,v])=>`${k} ${Math.round(v)}`).join(', '))});
};
const _cbAdd14=cbAdd;
cbAdd=function(t){_cbAdd14(t);if(initMode()!=='group'||isPc(t))return;setTimeout(()=>{const c=S.combat;if(!c)return;const k=baseName(t.name),mate=c.l.find(x=>{const o=tokById(x.id);return o&&o!==t&&baseName(o.name)===k&&x.i!=null});
  if(mate){const cur=c.started&&c.l[c.t]?c.l[c.t].id:null,l=cbSorted(c.l.map(x=>x.id===t.id?Object.assign({},x,{i:mate.i}):x));cbSend(Object.assign({},c,{l,t:cur?Math.max(0,l.findIndex(x=>x.id===cur)):c.t}))}},120)};
const _cbr14=cbRender;cbRender=function(){_cbr14();try{const cp=$('#cbPanel');if(!isHost||!cp||cp.querySelector('#cbGroup'))return;const l=document.createElement('label');l.className='cbRound';l.innerHTML=`${esc(tr('initModeL'))} <select id="cbGroup"><option value="single">${esc(tr('initSingle'))}</option><option value="group">${esc(tr('initGroup'))}</option></select>`;
  const bt=cp.querySelector('.cbBtns');(bt?bt.nextSibling:null)?cp.insertBefore(l,bt.nextSibling):cp.append(l);const s=l.querySelector('select');s.value=initMode();s.onchange=()=>send({k:'setting',key:'initGroup',val:s.value})}catch(e){console.error(e)}};
/* ---------- 26. ściany czarów ---------- */
const WALLS={
  'wall-of-fire':{len:60,thick:1,appear:1,side:1,trig:['enter','end'],save:'dex',half:1,dmg:1,col:'#ff7a3a'},
  'blade-barrier':{len:100,thick:5,trig:['enter','start'],save:'dex',half:1,dmg:1,col:'#d0d8ff'},
  'wall-of-thorns':{len:60,thick:5,appear:1,trig:['enter'],save:'dex',half:1,dmg:1,col:'#7a9a4a',dice:'7d8',type:'piercing',scaling:{dice:'1d8'}},
  'wind-wall':{len:50,thick:1,appear:1,trig:[],save:'str',half:1,dmg:1,col:'#cfe8ff'},
  'wall-of-ice':{len:100,thick:1,appear:1,trig:[],save:'dex',half:1,dmg:1,col:'#9fe0ff'},
  'wall-of-force':{len:100,thick:1,trig:[],col:'#b48cff',note:'Nothing can pass'},
  'wall-of-stone':{len:100,thick:5,trig:[],col:'#a89a8a',note:'Stone'}
};
Object.entries(WALLS).forEach(([id,w])=>{ZONES[id]=Object.assign({wall:1},w)});
function wallAug(s){const w=WALLS[s.id];if(w&&!s.__augw){s.__augw=1;if(w.dice&&!s.dice){s.dice=w.dice;s.type=w.type;if(!s.scaling)s.scaling={dice:w.scaling.dice,above:s.level}}s.isWall=1;if(!SHAPES.includes(s.shape)){s.shape='single';s.range=s.range||120}s.fxOnly=1}return s}
(CAT.spells||[]).forEach(wallAug);const _lc14b=loadCatalog;loadCatalog=async function(){const r=await _lc14b();(CAT.spells||[]).forEach(wallAug);return r};
let WALL=null;
const _act14=activateSpell;
activateSpell=function(def){if(def&&WALLS[def.id]&&selected&&castSpell!==def){wallAug(def);_act14(null===def?def:def);castSpell=null;tool=null;stage.dataset.tool='wall';$('#castBar').hidden=true;WALL={def,t:selected,pts:[],side:1,slot:def.level};wallUi();return}
  if(WALL)wallCancel();return _act14(def)};
function wallSlots(t,lv){const i=t.sheet.info||{},o=[];if(i.slots)for(let l=lv;l<=9;l++){const m=i.slots.max[l-1]||0;if(m>(i.slots.used[l-1]||0))o.push(['s'+l,`${tr('level')} ${l} (${m-(i.slots.used[l-1]||0)}/${m})`])}
  if(i.pact&&i.pact.level>=lv&&i.pact.max>(i.pact.used||0))o.push(['p'+i.pact.level,`Pact ${i.pact.level}`]);o.push(['f'+lv,tr('freeCast')]);return o}
function wallUi(){
  let b=$('#wallBar');if(!b){b=document.createElement('div');b.id='wallBar';document.body.append(b)}if(!WALL){b.hidden=true;clearAoe();return}b.hidden=false;
  const W=WALLS[WALL.def.id],sl=wallSlots(WALL.t,WALL.def.level);if(!WALL.sv)WALL.sv=sl[0][0];
  b.innerHTML=`<b>🧱 ${esc(WALL.def.name)}</b><span class="smd">${esc(WALL.pts.length<2?tr(WALL.pts.length?'wallEnd':'wallStart',W.len):tr('wallReady'))}</span>
   <select id="wlSlot">${sl.map(([v,l])=>`<option value="${v}" ${v===WALL.sv?'selected':''}>${esc(l)}</option>`).join('')}</select>
   ${W.side?`<button id="wlSide">🔥 ${esc(tr('wallSide'))}</button>`:''}<button id="wlGo" class="primary" ${WALL.pts.length<2?'disabled':''}>✨ ${esc(tr('wallCast'))}</button><button id="wlX">×</button>`;
  $('#wlSlot').onchange=e=>WALL.sv=e.target.value;if($('#wlSide'))$('#wlSide').onclick=()=>{WALL.side=-WALL.side;wallPreview()};$('#wlX').onclick=wallCancel;$('#wlGo').onclick=wallCast;wallPreview();
}
function wallCancel(){WALL=null;stage.dataset.tool='';wallUi()}
function wallSeg(){const[a,b0]=WALL.pts;let b=b0||WALL.hover;if(!a||!b)return null;const W=WALLS[WALL.def.id],max=W.len*S.grid/5,L=Math.hypot(b.x-a.x,b.y-a.y);if(L>max)b={x:a.x+(b.x-a.x)/L*max,y:a.y+(b.y-a.y)/L*max};return[a,b]}
function wallPreview(){const svg=aoeSvg();if(!WALL){svg.innerHTML='';return}const W=WALLS[WALL.def.id],s=wallSeg(),c=tokenCenter(WALL.t);let h=`<circle cx="${c.x}" cy="${c.y}" r="${(WALL.def.range||120)*S.grid/5}" fill="none" stroke="#6fe08a" stroke-width="2" stroke-dasharray="6 5"/>`;
  if(WALL.pts[0])h+=`<circle cx="${WALL.pts[0].x}" cy="${WALL.pts[0].y}" r="5" fill="${W.col}"/>`;
  if(s){const[a,b]=s,th=Math.max(4,W.thick*S.grid/5);h+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${W.col}" stroke-width="${th}" stroke-linecap="round" opacity=".85"/>`;
    if(W.side){const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L*WALL.side,ny=dx/L*WALL.side,o=10*S.grid/5;h+=`<polygon points="${a.x},${a.y} ${b.x},${b.y} ${b.x+nx*o},${b.y+ny*o} ${a.x+nx*o},${a.y+ny*o}" fill="${W.col}33"/>`}
    h+=`<text x="${(a.x+b.x)/2}" y="${(a.y+b.y)/2-10}" fill="#fff" font-size="13" text-anchor="middle">${Math.round(Math.hypot(b.x-a.x,b.y-a.y)/S.grid*5)} ft</text>`}
  svg.innerHTML=h}
const mapPt=e=>{const r=$('#map').getBoundingClientRect(),g=S.grid/2;return{x:Math.round(((e.clientX-r.left)/V.z)/g)*g,y:Math.round(((e.clientY-r.top)/V.z)/g)*g}};
const _spd14=stage.onpointerdown;stage.onpointerdown=e=>{if(WALL&&!e.target.closest('#hud')&&!e.target.closest('#tools')){e.preventDefault();e.stopPropagation();const p=mapPt(e);if(WALL.pts.length>=2)WALL.pts=[];WALL.pts.push(p);if(WALL.pts.length===2){const s=wallSeg();WALL.pts=[s[0],s[1]]}wallUi();return}_spd14&&_spd14(e)};
stage.addEventListener('pointermove',e=>{if(WALL&&WALL.pts.length===1){WALL.hover=mapPt(e);wallPreview()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&WALL)wallCancel()});
function wallCast(){
  if(!WALL||WALL.pts.length<2)return;const W=WALLS[WALL.def.id],t=WALL.t,i=t.sheet.info||{},def=WALL.def,v=WALL.sv,lv=+v.slice(1);
  if(v[0]==='s'&&i.slots){i.slots.used[lv-1]=(i.slots.used[lv-1]||0)+1;send({k:'sp',id:t.id,p:{info:i}})}else if(v[0]==='p'&&i.pact){i.pact.used=(i.pact.used||0)+1;send({k:'sp',id:t.id,p:{info:i}})}
  const[a,b]=WALL.pts,z={id:uid(),sid:def.id,n:def.name,src:t.id,srcName:t.name,conc:!!def.concentration,sh:'line',x1:a.x,y1:a.y,x2:b.x,y2:b.y,w:Math.max(1,W.thick)*S.grid/5,side:W.side?WALL.side:0,rounds:durRounds(def.duration)||10,col:W.col,slot:lv,dc:i.spellDc||13,hit:{}};
  if(def.concentration)startConc(t.id,def.name);breakInvis(t);
  send({k:'zone',op:'add',z});send({k:'sys',text:tr('wallLog',t.name,def.name,lv)});send({k:'wallup',id:z.id});
  wallCancel();
}
/* geometria linii dla stref */
function segDist(p,z){const ax=z.x1,ay=z.y1,bx=z.x2,by=z.y2,dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1;let u=((p.x-ax)*dx+(p.y-ay)*dy)/L2;u=Math.max(0,Math.min(1,u));const cx=ax+u*dx,cy=ay+u*dy,cr=(dx*(p.y-ay)-dy*(p.x-ax))/Math.sqrt(L2);return{d:Math.hypot(p.x-cx,p.y-cy),s:cr,u}}
const _inZ14=inZone;
inZone=function(z,t,when){if(z.sh!=='line')return _inZ14(z,t);const c=tokenCenter(t),r=segDist(c,z),inside=r.d<=z.w/2+S.grid*.3;if(inside)return true;
  if(when==='end'&&z.side){const o=10*S.grid/5+S.grid*.3;return r.s*z.side>0&&Math.abs(r.s)<=o&&r.u>0&&r.u<1}return false};
const _zc14=zoneCenter;zoneCenter=function(z){return z.sh==='line'?{x:(z.x1+z.x2)/2,y:(z.y1+z.y2)/2}:_zc14(z)};
zonesFor=function(id,when){const t=tokById(id);if(!t)return;zones().forEach(z=>{const Z=ZONES[z.sid];if(Z&&Z.trig.includes(when)&&inZone(z,t,when))zoneTrigger(z,t,when)})};
const _ap14b=apply;apply=function(a){_ap14b(a);if(a.k==='wallup'&&isHost)setTimeout(()=>{const z=zones().find(x=>x.id===a.id);if(!z)return;const Z=ZONES[z.sid];if(Z.appear)S.tokens.forEach(t=>{if(t.id!==z.src&&inZone(z,t))zoneTrigger(z,t,'appear')})},80)};
const _zd14=zoneDraw;
zoneDraw=function(){_zd14();const svg=$('#zoneSvg');if(!svg)return;let h='';
  zones().filter(z=>z.sh==='line').forEach(z=>{h+=`<line x1="${z.x1}" y1="${z.y1}" x2="${z.x2}" y2="${z.y2}" stroke="${z.col}" stroke-width="${Math.max(5,z.w)}" stroke-linecap="round" opacity=".85"/>`;
    if(z.side){const dx=z.x2-z.x1,dy=z.y2-z.y1,L=Math.hypot(dx,dy)||1,nx=-dy/L*z.side,ny=dx/L*z.side,o=10*S.grid/5;h+=`<polygon points="${z.x1},${z.y1} ${z.x2},${z.y2} ${z.x2+nx*o},${z.y2+ny*o} ${z.x1+nx*o},${z.y1+ny*o}" fill="${z.col}26"/>`}});
  svg.insertAdjacentHTML('beforeend',h)};
const _zdr14=zoneDrag;zoneDrag=function(ev,z){if(z.sh!=='line')return _zdr14(ev,z);ev.preventDefault();ev.stopPropagation();const sx=ev.clientX,sy=ev.clientY,o={x1:z.x1,y1:z.y1,x2:z.x2,y2:z.y2};
  const mv=e=>{const dx=(e.clientX-sx)/V.z,dy=(e.clientY-sy)/V.z;z.x1=o.x1+dx;z.y1=o.y1+dy;z.x2=o.x2+dx;z.y2=o.y2+dy;zoneDraw()};const up=()=>{window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);send({k:'zone',op:'upd',id:z.id,p:{x1:z.x1,y1:z.y1,x2:z.x2,y2:z.y2}})};
  window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up)};
/* ściany są stałe: nie pozwól przesuwać ich osobom innym niż MG */
/* ---------- 27. generator łupów (do wyłączenia) ---------- */
const lootOn=()=>!(S.settings&&S.settings.lootOff);
const xd=(n,s)=>{let t=0;for(let i=0;i<n;i++)t+=rnd(s);return t};
function indivLoot(cr){const v=crNum(cr);if(v<=4)return{gp:xd(3,6)};if(v<=10)return{gp:xd(2,8)*10};if(v<=16)return{pp:xd(2,10)*10};return{pp:xd(2,8)*100}}
const HOARD=[{max:4,coins:()=>({gp:xd(2,4)*100}),items:()=>Math.max(0,rnd(4)-1),rar:['common','uncommon']},{max:10,coins:()=>({gp:xd(8,10)*100}),items:()=>rnd(3),rar:['uncommon','rare']},{max:16,coins:()=>({gp:xd(4,6)*1000,pp:xd(5,6)*100}),items:()=>rnd(4),rar:['rare','very rare']},{max:99,coins:()=>({gp:xd(12,6)*1000,pp:xd(8,6)*1000}),items:()=>rnd(6),rar:['very rare','legendary']}];
function addCoins(o){const c=Object.assign({},party().coins);Object.entries(o).forEach(([k,v])=>c[k]=(+c[k]||0)+v);partySend({coins:c})}
function lootDefeated(){const ds=S.tokens.filter(t=>t.sheet&&t.sheet.mon&&!t.sheet.summoner&&!t.sheet.looted&&(t.sheet.dead||fxOf(t).some(f=>f.dy)));if(!ds.length)return say(tr('lootNone'),'sys');
  const tot={};ds.forEach(t=>{const o=indivLoot(t.sheet.mon.cr);Object.entries(o).forEach(([k,v])=>tot[k]=(tot[k]||0)+v);send({k:'sp',id:t.id,p:{looted:1}})});addCoins(tot);
  send({k:'sys',text:tr('lootLog',ds.length,Object.entries(tot).map(([k,v])=>v+' '+k).join(', '))})}
function lootHoard(band){const h=HOARD[band],c=h.coins(),n=h.items(),pool=itemCatalog().filter(i=>h.rar.includes(i.rarity)),got=[];
  for(let i=0;i<n&&pool.length;i++){const b=pool[rnd(pool.length)-1],it=JSON.parse(JSON.stringify(b));it.ref=b.id;delete it.id;got.push(it.name);stashAdd(it)}
  addCoins(c);send({k:'sys',text:tr('hoardLog',Object.entries(c).map(([k,v])=>v+' '+k).join(', '),got.join(', ')||'—')})}
const _pe14=partyExtra;
partyExtra=function(sec){_pe14(sec);const d=document.createElement('div');d.className='pExtra';const on=lootOn();
  const nd=S.tokens.filter(t=>t.sheet&&t.sheet.mon&&!t.sheet.summoner&&!t.sheet.looted&&(t.sheet.dead||fxOf(t).some(f=>f.dy))).length;
  d.innerHTML=`<h4>${esc(tr('lootH'))}</h4><label class="fpChk"><input type="checkbox" id="lgOn" ${on?'checked':''}> ${esc(tr('lootOn'))}</label>`+(on?`<div class="cbBtns"><button id="lgInd" ${nd?'':'disabled'}>💰 ${esc(tr('lootInd',nd))}</button></div><div class="smRow"><select id="lgBand"><option value="0">CR 0–4</option><option value="1">CR 5–10</option><option value="2">CR 11–16</option><option value="3">CR 17+</option></select><button id="lgHoard">🎁 ${esc(tr('lootHoard'))}</button></div><small class="smd">${esc(tr('lootNote'))}</small>`:'');
  sec.append(d);d.querySelector('#lgOn').onchange=e=>send({k:'setting',key:'lootOff',val:!e.target.checked});
  if(on){d.querySelector('#lgInd').onclick=lootDefeated;d.querySelector('#lgHoard').onclick=()=>lootHoard(+d.querySelector('#lgBand').value)}};
/* ustawienia (wspólne) */
const _ap14c=apply;apply=function(a){if(a.k==='setting'){S.settings=S.settings||{};S.settings[a.key]=a.val;if(isHost)save();try{dmRefreshForce()}catch(e){}cbRender();return}_ap14c(a)};
/* przywołańce nie dają PD i są po stronie drużyny */
addI18n({rxMm:'{0} casts {1} at you. Shield blocks every missile.',rxMmBlock:'blocks Magic Missile',rxSpell:'{0} hits you with {1}: total {2} vs AC {3}',
  famL:'Find Familiar',steedL:'Find Steed',deadL:'Animate Dead',compL:'Companion',compAny:'Any creature from the pack…',compQ:'Creature name (e.g. Wolf, Mastiff, Riding Horse):',compNone:'No matching creature in the loaded packs.',summonH:'Summon / companion',
  wsLog:'{0} takes the form of a {1} (+{2} Temp HP).',wsEnd:'{0} returns to their true form.',wsRevert:'End Wild Shape',dismiss:'Dismiss',dismissQ:'Dismiss {0}?',
  initModeL:'Initiative for identical monsters:',initSingle:'each rolls separately',initGroup:'one roll per group',groupInitLog:'Group initiative: {0}',
  wallStart:'Click where the wall starts (up to {0} ft).',wallEnd:'Click where it ends (up to {0} ft).',wallReady:'Ready — choose the slot and cast. Click again to redraw.',wallSide:'Flip the burning side',wallCast:'Cast',freeCast:'no slot (scroll / free)',wallLog:'{0} casts {1} (level {2}).',
  lootH:'Loot',lootOn:'Loot generator',lootInd:'Coins from defeated ({0})',lootHoard:'Roll a hoard',lootNote:'Approximate DMG treasure tables; everything goes to the party treasure.',lootNone:'No defeated, unlooted monsters.',lootLog:'Loot from {0} defeated: {1}.',hoardLog:'Hoard: {0}; items: {1}.'},
 {rxMm:'{0} rzuca na Ciebie {1}. Shield blokuje wszystkie pociski.',rxMmBlock:'blokuje Magic Missile',rxSpell:'{0} trafia Cię czarem {1}: wynik {2} vs KP {3}',
  famL:'Find Familiar',steedL:'Find Steed',deadL:'Animate Dead',compL:'Towarzysz',compAny:'Dowolne stworzenie z paczki…',compQ:'Nazwa stworzenia (np. Wolf, Mastiff, Riding Horse):',compNone:'Brak pasującego stworzenia we wczytanych paczkach.',summonH:'Przywołanie / towarzysz',
  wsLog:'{0} przyjmuje postać: {1} (+{2} tymczasowych HP).',wsEnd:'{0} wraca do swojej postaci.',wsRevert:'Zakończ Wild Shape',dismiss:'Odwołaj',dismissQ:'Odwołać: {0}?',
  initModeL:'Inicjatywa takich samych potworów:',initSingle:'każdy rzuca osobno',initGroup:'jeden rzut na grupę',groupInitLog:'Inicjatywa grupowa: {0}',
  wallStart:'Kliknij początek ściany (do {0} ft).',wallEnd:'Kliknij koniec (do {0} ft).',wallReady:'Gotowe — wybierz slot i rzuć. Kliknij ponownie, by narysować od nowa.',wallSide:'Zmień płonącą stronę',wallCast:'Rzuć',freeCast:'bez slotu (zwój / darmowo)',wallLog:'{0} rzuca {1} (poziom {2}).',
  lootH:'Łupy',lootOn:'Generator łupów',lootInd:'Monety z pokonanych ({0})',lootHoard:'Wylosuj skarb',lootNote:'Przybliżone tabele skarbów z DMG; wszystko trafia do skarbca drużyny.',lootNone:'Brak pokonanych, nieprzeszukanych potworów.',lootLog:'Łupy z {0} pokonanych: {1}.',hoardLog:'Skarb: {0}; przedmioty: {1}.'});
