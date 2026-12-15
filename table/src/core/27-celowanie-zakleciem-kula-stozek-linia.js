/* ---------- Celowanie zaklęciem: kula / stożek / linia ---------- */
function clearAoe(){const el=$('#map').querySelector('#aoe');if(el)el.innerHTML=''}
function aoeSvg(){let el=$('#map').querySelector('#aoe');if(!el){el=document.createElementNS('http://www.w3.org/2000/svg','svg');el.id='aoe';el.style.cssText='position:absolute;left:0;top:0;overflow:visible;pointer-events:none;z-index:7';$('#map').append(el)}return el}
function tokenCenter(t){return{x:t.x+S.grid/2,y:t.y+S.grid/2}}
function sign3(p1,p2,p3){return(p1.x-p3.x)*(p2.y-p3.y)-(p2.x-p3.x)*(p1.y-p3.y)}
function pointInTriangle(pt,a,b,c){const d1=sign3(pt,a,b),d2=sign3(pt,b,c),d3=sign3(pt,c,a);const neg=(d1<0)||(d2<0)||(d3<0),pos=(d1>0)||(d2>0)||(d3>0);return!(neg&&pos)}
function pointOnSegment(pt,a,b,halfW){
  const dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy||1;
  let t=((pt.x-a.x)*dx+(pt.y-a.y)*dy)/len2;t=Math.max(0,Math.min(1,t));
  return Math.hypot(pt.x-(a.x+t*dx),pt.y-(a.y+t*dy))<=halfW;
}
function drawAim(mx,my){
  if(!castSpell||!selected)return;
  const svg=aoeSvg();svg.innerHTML='';
  const c=tokenCenter(selected),ftpx=S.grid/5,spell=castSpell;
  let hitIds=[],geo=null;
  if(spell.shape==='circle'){
    const maxR=spell.range*ftpx;
    let dx=mx-c.x,dy=my-c.y,dist=Math.hypot(dx,dy)||0.0001,cl=Math.min(dist,maxR);
    const px=c.x+(dx/dist)*cl,py=c.y+(dy/dist)*cl,aoeR=spell.size*ftpx;
    svg.innerHTML=`<circle cx="${c.x}" cy="${c.y}" r="${maxR}" fill="rgba(80,220,130,.12)" stroke="#6fe08a" stroke-width="2" stroke-dasharray="6 5"/>
      <circle cx="${px}" cy="${py}" r="${aoeR}" fill="rgba(255,70,70,.28)" stroke="#ff4646" stroke-width="2"/>`;
    hitIds=S.tokens.filter(t=>t!==selected&&tokPts(t).some(P=>Math.hypot(P.x-px,P.y-py)<=aoeR)).map(t=>t.id);geo={sh:'circle',x:px,y:py,r:aoeR};
  }else if(spell.shape==='cube'){
    const g=S.grid,s=Math.max(1,Math.round(spell.size/5)),cl=Math.round(selected.x/g),rw=Math.round(selected.y/g);let x0,y0,ring='';
    if(spell.range>0){
      const maxR=spell.range*ftpx;let dx=mx-c.x,dy=my-c.y,dist=Math.hypot(dx,dy)||0.0001,k=Math.min(dist,maxR);
      x0=Math.round((c.x+dx/dist*k)/g-s/2);y0=Math.round((c.y+dy/dist*k)/g-s/2);
      ring=`<circle cx="${c.x}" cy="${c.y}" r="${maxR}" fill="rgba(80,220,130,.12)" stroke="#6fe08a" stroke-width="2" stroke-dasharray="6 5"/>`;
    }else{/* sześcian od rzucającego: ściana przy jego kratce, kierunek wg kursora */
      const dx=mx-c.x,dy=my-c.y;
      if(Math.abs(dx)>=Math.abs(dy)){y0=rw-Math.floor((s-1)/2);x0=dx>=0?cl+1:cl-s}else{x0=cl-Math.floor((s-1)/2);y0=dy>=0?rw+1:rw-s}
    }
    svg.innerHTML=ring+`<rect x="${x0*g}" y="${y0*g}" width="${s*g}" height="${s*g}" fill="rgba(255,70,70,.28)" stroke="#ff4646" stroke-width="2"/>`;
    hitIds=S.tokens.filter(t=>{if(t===selected)return false;const tc=Math.round(t.x/g),tr_=Math.round(t.y/g),k_=tokCells(t);return tc+k_-1>=x0&&tc<x0+s&&tr_+k_-1>=y0&&tr_<y0+s}).map(t=>t.id);geo={sh:'cube',x:x0*g,y:y0*g,s:s*g};
  }else{
    const len=spell.size*ftpx;
    let dx=mx-c.x,dy=my-c.y,dist=Math.hypot(dx,dy)||0.0001,ux=dx/dist,uy=dy/dist;geo={sh:spell.shape==='cone'?'cone':'line',x:c.x,y:c.y,ex:c.x+ux*len,ey:c.y+uy*len};
    if(spell.shape==='cone'){
      const half=30*Math.PI/180,ang=Math.atan2(uy,ux);
      const p1={x:c.x+Math.cos(ang-half)*len,y:c.y+Math.sin(ang-half)*len};
      const p2={x:c.x+Math.cos(ang+half)*len,y:c.y+Math.sin(ang+half)*len};
      svg.innerHTML=`<polygon points="${c.x},${c.y} ${p1.x},${p1.y} ${p2.x},${p2.y}" fill="rgba(255,70,70,.28)" stroke="#ff4646" stroke-width="2"/>`;
      hitIds=S.tokens.filter(t=>t!==selected&&tokPts(t).some(P=>pointInTriangle(P,c,p1,p2))).map(t=>t.id);
    }else{
      const w=(5*ftpx)/2,nx=-uy,ny=ux,ex=c.x+ux*len,ey=c.y+uy*len;
      const p1={x:c.x+nx*w,y:c.y+ny*w},p2={x:ex+nx*w,y:ey+ny*w},p3={x:ex-nx*w,y:ey-ny*w},p4={x:c.x-nx*w,y:c.y-ny*w};
      svg.innerHTML=`<polygon points="${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y} ${p4.x},${p4.y}" fill="rgba(255,70,70,.28)" stroke="#ff4646" stroke-width="2"/>`;
      hitIds=S.tokens.filter(t=>t!==selected&&tokPts(t).some(P=>pointOnSegment(P,c,{x:ex,y:ey},w))).map(t=>t.id);
    }
  }
  document.querySelectorAll('.tok.hit').forEach(e=>e.classList.remove('hit'));
  hitIds.forEach(id=>{const el=$('#t'+id);if(el)el.classList.add('hit')});
  aim={hitIds,geo};
}
/* Poziom rzucającego (z karty postaci) – skaluje zaklęcia sztuczki i liczbę promieni */
const casterLevel=()=>{const i=selected&&selected.sheet&&selected.sheet.info;return i&&i.level||1};
const cantripTier=()=>{const l=casterLevel();return 1+(l>=5)+(l>=11)+(l>=17)};
/* Kości rzutu: bazowe (sztuczki rosną z poziomem postaci) + dodatkowe za każdy poziom slotu powyżej poziomu zaklęcia */
function castParts(sp,slot){
  if(!hasDmg(sp))return[];
  let first=sp.dice;
  if(sp.level===0&&!sp.rays){const t=cantripTier();if(t>1)first=first.replace(/^(\d*)d/i,(m,n)=>((+n||1)*t)+'d')}
  if(sp.addMod){const ci=casterInfo(),mm=ci&&ci.spellAb?abMod((ci.abilities||{})[(typeof castAbFor==='function'&&castAbFor(sp))||ci.spellAb]||10):0;if(mm)first+=(mm>0?'+':'')+mm}
  const parts=[first];if(sp.dice2)parts.push(sp.dice2);if(sp.flatScale&&slot>sp.level)parts.push(String(sp.flatScale*(slot-sp.level)));
  if(sp.scaling&&slot>sp.level){const m=/^(\d+)d(\d+)$/i.exec(sp.scaling.dice);if(m)parts.push((+m[1]*(slot-sp.level))+'d'+m[2])}
  return parts;
}
const critParts=parts=>parts.map(p=>p.replace(/^(\d*)d/i,(m,n)=>((+n||1)*2)+'d'));
function parseParts(parts){
  const specs=[];let flat=0;
  parts.forEach(e=>{if(/^\s*\d+\s*$/.test(e)){flat+=+e;return}const m=/^\s*(\d*)d(\d+)\s*([+-]\s*\d+)?\s*$/i.exec(e);if(!m)return;
    for(let i=0;i<(+m[1]||1);i++)specs.push({s:+m[2]});flat+=m[3]?parseInt(m[3].replace(/\s/g,'')):0});
  return{specs,flat};
}
/* Ile promieni / pocisków / celów można wybrać */
function rayMax(sp,slot){const r=sp.rays;if(!r)return 1;if(r.byLevel)return cantripTier();return(r.base||1)+(r.perSlot||0)*Math.max(0,slot-sp.level)}
const casterInfo=()=>selected&&selected.sheet&&selected.sheet.info||null;
const scalable=sp=>!!sp&&sp.level>0&&sp.level<9&&(!!sp.scaling||!!(sp.rays&&sp.rays.perSlot));
let cast=null,castSlotVal='',castSlotKind='s';
/* Z którego slotu rzucamy: tylko dostępne sloty postaci (+ „bez slotu” dla MG); bez danych o slotach wybór tylko dla zaklęć, które skalują */
function slotChoices(){
  if(!castSpell||!(castSpell.level>0))return[];
  const info=casterInfo(),L=castSpell.level,out=[];
  if(!info||(!info.slots&&!info.pact)){
    if(!scalable(castSpell))return[];
    for(let l=L;l<=9;l++)out.push({v:'s'+l,level:l,kind:'s',label:String(l)});return out}
  for(let l=L;l<=9;l++){const m=info.slots?info.slots.max[l-1]:0,left=m-((info.slots&&info.slots.used[l-1])||0);if(m>0&&left>0)out.push({v:'s'+l,level:l,kind:'s',label:`${l} (${left}/${m})`})}
  if(info.pact&&info.pact.level>=L&&info.pact.max-(info.pact.used||0)>0)out.push({v:'p'+info.pact.level,level:info.pact.level,kind:'p',label:`${tr('pactShort')}${info.pact.level} (${info.pact.max-(info.pact.used||0)}/${info.pact.max})`});
  out.push({v:'f',level:L,kind:'f',label:tr('freeCast')});
  return out;
}
function initSlot(){const c=slotChoices()[0];castSlotVal=c?c.v:'';castSlot=c?c.level:(castSpell.level||0);castSlotKind=c?c.kind:'s'}
const effV=d=>$('#cbEA').checked&&d.v===1?2:d.v;
const entryDmg=en=>en.dice.reduce((a,d)=>a+effV(d),0)+en.flat;
const castTotal=()=>cast.entries?cast.entries.filter(e=>e.out!=='miss').reduce((a,e)=>a+entryDmg(e),0):cast.dice.reduce((a,d)=>a+effV(d),0)+cast.flat;
function saveMod(t,k){const i=t.sheet&&t.sheet.info;if(!i)return 0;if(i.saves&&i.saves[k]!=null)return i.saves[k];return i.abilities&&i.abilities[k]!=null?abMod(i.abilities[k]):0}
const castTargets=()=>aim.hitIds.map(id=>S.tokens.find(t=>t.id===id)).filter(Boolean);
const tokName=id=>{const t=S.tokens.find(x=>x.id===id);return t?t.name:'?'};
const tokSheet=t=>t&&t.sheet||{resist:[],vulnerable:[],immune:[]};
function dmgFor(t){
  const tot=castTotal();if(!castSpell.save)return tot;
  const s=cast.saves[t.id];if(!s)return tot;
  return s.pass?(castSpell.half?Math.floor(tot/2):0):tot;
}
function initCastInputs(){
  const caster=selected&&selected.sheet&&selected.sheet.info;
  $('#cbRerN').value=caster&&/sorcerer/i.test(caster.cls||'')?Math.max(1,abMod(caster.abilities.cha)):0;
  $('#cbDc').value=caster&&caster.spellDc||13;
  $('#cbAtk').value=caster&&caster.spellAtk!=null?caster.spellAtk:5;
}
const newCast=stage=>({stage,targets:[],entries:null,dice:[],flat:0,rerolled:false,sel:new Set(),saves:{},busy:false,saved:false,attacked:false});
/* ---- wybór celów dla zaklęć na jeden cel / kilka promieni ---- */
const ftMax=()=>{const r=(castSpell.range||0)+(castSpell.range&&typeof spellRangeAdd==='function'?spellRangeAdd(castSpell):0);return r===0?8:r+5};
function drawRange(){const svg=aoeSvg(),c=tokenCenter(selected),r=ftMax()*S.grid/5;
  svg.innerHTML=`<circle cx="${c.x}" cy="${c.y}" r="${r}" fill="rgba(80,220,130,.08)" stroke="#6fe08a" stroke-width="2" stroke-dasharray="6 5"/>`}
function syncPickHits(){
  aim={hitIds:[...new Set(cast.targets)]};
  document.querySelectorAll('.tok.hit').forEach(e=>e.classList.remove('hit'));
  aim.hitIds.forEach(id=>{const el=$('#t'+id);if(el)el.classList.add('hit')});
}
function startPick(){
  cast=newCast('pick');aim={hitIds:[]};initSlot();
  initCastInputs();drawRange();$('#castBar').hidden=false;aimLocked=true;renderCast();
  if(castSpell.selfOnly&&selected){cast.targets=[selected.id];syncPickHits();acceptTargets()}
}
function addTarget(t){
  if(!cast||cast.stage!=='pick'||!castSpell||(t===selected&&!castSpell.selfOk))return;
  const a=tokenCenter(t),b=tokenCenter(selected);
  if(Math.hypot(a.x-b.x,a.y-b.y)/S.grid*5>ftMax()){say(tr('outOfRange',esc(t.name)),'sys');return}
  const max=rayMax(castSpell,castSlot);
  if(!castSpell.rays)cast.targets=[t.id];
  else if(cast.targets.length>=max){say(tr('maxTargets',max),'sys');return}
  else cast.targets.push(t.id);
  syncPickHits();renderCast();
}
function acceptTargets(){
  if(!cast||cast.stage!=='pick')return;
  if(!cast.targets.length)return say(tr('noTargets'),'sys');
  cast.stage='pre';
  if(castSpell.attack||castSpell.autoHit)cast.entries=cast.targets.map(id=>({id,out:castSpell.autoHit?'auto':null,r:0,m:0,ac:0,dice:[],flat:0}));
  if(cast.entries&&!castSpell.autoHit)cast.entries.forEach(e=>{const g=tokById(e.id);if(g&&selected)e.mode=atkModeOf(selected,g,{melee:castSpell.attack==='melee'})});
  if(castSpell.save&&!cast.entries){cast.sm={};cast.targets.forEach(id=>{const g=tokById(id);if(g)cast.sm[id]=spellSaveMode(g,castSpell.save)})}
  syncPickHits();renderCast();
}
/* ---- 1. krok: rzuty obronne celów albo rzuty na trafienie (AC) ---- */
const modeLbl=m=>m==='a'?tr('adv'):m==='d'?tr('dis'):'—',MODE_NEXT={n:'a',a:'d',d:'n'};
/* przewaga / utrudnienie: dwie kości d20, bierzemy wyższą / niższą; reszta liczy się jak zwykle */
function pickD20(a,b,mode){return mode==='a'?[Math.max(a,b),Math.min(a,b)]:mode==='d'?[Math.min(a,b),Math.max(a,b)]:[a,null]}
const d20Dice=(modes)=>{const dice=[];const cnt=modes.map(m=>{const k=m==='a'||m==='d'?2:1;for(let j=0;j<k;j++)dice.push({s:20});return k});return{dice,cnt}};
const d20Text=(r,m,alt,mode)=>`d20 ${r}${alt!=null?` (${modeLbl(mode)} ${alt})`:''}${m>=0?'+':''}${m} = ${r+m}`;
function rollSaves(){
  if(!cast||cast.stage!=='pre'||cast.busy)return;
  const dc=+$('#cbDc').value||13,ts=castTargets();
  cast.busy=true;renderCast();const c0=cast;
  cast.sm=cast.sm||{};const dd=d20Dice(ts.map(t=>cast.sm[t.id]||'n'));
  diceFx(dd.dice,null,tr('saveRolls'),vals=>{
    if(cast!==c0)return;
    let q=0;ts.forEach((t,i)=>{const mode=cast.sm[t.id]||'n',a=vals[q++],b=dd.cnt[i]===2?vals[q++]:null,[r,alt]=pickD20(a,b,mode),m=saveMod(t,castSpell.save)+d20Bonus(t,'save').v;const af=autoFailSave(t,castSpell.save);cast.saves[t.id]={r,m,alt,mode,pass:af?false:r+m>=dc,auto:af}});
    cast.saved=true;cast.busy=false;renderCast()});
}
function rollAttacks(){
  if(!cast||cast.stage!=='pre'||cast.busy||!cast.entries||cast.attacked)return;
  const atk=+$('#cbAtk').value||0;
  cast.busy=true;renderCast();const c0=cast;
  const dd=d20Dice(cast.entries.map(e=>e.mode||'n'));
  diceFx(dd.dice,null,tr('attackRolls'),vals=>{
    if(cast!==c0)return;
    let q=0;cast.entries.forEach((en,i)=>{const t=S.tokens.find(x=>x.id===en.id),ac=t?acOf(t):10,a=vals[q++],b=dd.cnt[i]===2?vals[q++]:null,[r,alt]=pickD20(a,b,en.mode);
      en.alt=alt;en.r=r;en.bn=selected?d20Bonus(selected,'atk'):{v:0,txt:''};en.m=atk-(selected?d20Pen(selected):0)+en.bn.v;if(selected&&t)consumeOnAttack(selected,t);en.ac=ac;en.out=r===20?'crit':r===1?'miss':(r+en.m>=ac?'hit':'miss');if(en.out==='hit'&&selected&&t&&autoCritVs(selected,t))en.out='crit'});
    cast.attacked=true;cast.busy=false;renderCast()});
}
$('#cbAtkMode').onchange=e=>{if(cast&&cast.entries&&!cast.attacked){cast.entries.forEach(x=>x.mode=e.target.value);renderCast()}};
$('#cbSaveMode').onchange=e=>{if(cast&&!cast.saved){cast.sm={};castTargets().forEach(t=>cast.sm[t.id]=e.target.value);renderCast()}};
const OUT_NEXT={hit:'crit',crit:'miss',miss:'hit'};
function renderCast(){
  if(!cast)return;
  const entryMode=!!cast.entries,hasSave=!!castSpell.save&&!entryMode,pick=cast.stage==='pick',dmgStage=cast.stage==='dmg';
  /* kości obrażeń (przerzut) */
  const box=$('#cbDice');box.innerHTML='';
  const n=Math.max(0,+$('#cbRerN').value||0);
  cast.dice.forEach((d,i)=>{
    const b=document.createElement('button');b.textContent=effV(d)!==d.v?`${d.v}→${effV(d)}`:d.v;b.title='d'+d.s;
    b.classList.toggle('sel',cast.sel.has(i));b.disabled=cast.rerolled||!n||!!cast.busy;
    b.onclick=()=>{if(cast.sel.has(i))cast.sel.delete(i);else if(cast.sel.size<n)cast.sel.add(i);renderCast()};
    box.append(b)});
  if(!entryMode&&cast.flat)box.append(Object.assign(document.createElement('span'),{textContent:(cast.flat>0?'+':'')+cast.flat}));
  $('#cbRerHint').textContent=tr('rerollHint');
  const rb=$('#cbRer');rb.textContent=cast.rerolled?tr('rerollUsed'):tr('cbReroll')+(cast.sel.size?` (${cast.sel.size})`:'');
  rb.disabled=cast.rerolled||!cast.sel.size||!!cast.busy;
  if(dmgStage)$('#cbTotal').textContent=castTotal();
  $('#cbRoll').hidden=!dmgStage;$('#cbApply').disabled=!!cast.busy;
  /* wybór celów */
  $('#cbPick').hidden=!pick;$('#cbAccept').hidden=!pick;
  if(pick){const pl=$('#cbPickList');pl.innerHTML='';
    cast.targets.forEach((id,i)=>{const b=document.createElement('button');b.textContent=tokName(id)+' ×';b.onclick=()=>{cast.targets.splice(i,1);syncPickHits();renderCast()};pl.append(b)});
    $('#cbPickHint').textContent=tr('pickHint',rayMax(castSpell,castSlot))}
  /* pola ST / bonus do trafienia */
  $('#cbSaveBox').hidden=!(hasSave&&!pick);$('#cbSaves').disabled=dmgStage||!!cast.busy||cast.saved;$('#cbDc').disabled=dmgStage||!!cast.busy;
  $('#cbAtkBox').hidden=!(entryMode&&castSpell.attack&&!pick);$('#cbAtks').disabled=dmgStage||!!cast.busy||cast.attacked;$('#cbAtk').disabled=dmgStage||!!cast.busy||cast.attacked;
  const ready=entryMode?(!!castSpell.autoHit||cast.attacked):(!hasSave||cast.saved);
  const canDmg=cast.stage==='pre'&&!cast.busy&&ready;
  $('#cbAuto').hidden=!canDmg;$('#cbManual').hidden=!canDmg;
  $('#cbSlotWrap').hidden=dmgStage||!fillSlotSelect();
  if(!$('#cbSlotWrap').hidden&&slotChoices().length===1&&slotChoices()[0].kind==='f'&&casterInfo()&&(casterInfo().slots||casterInfo().pact))$('#cbPickHint').textContent+=' '+tr('noSlots');
  /* tabela: rzuty obronne / trafienia + obrażenia per cel */
  const tb=$('#cbSaveTbl');tb.innerHTML='';
  if(entryMode&&!pick){
    cast.entries.forEach(en=>{
      const t=S.tokens.find(x=>x.id===en.id),tr_=document.createElement('tr');
      const roll=en.out==='auto'?'—':en.r?d20Text(en.r,en.m,en.alt,en.mode)+` vs AC ${en.ac}`:'—';
      let dmgCell='';
      if(dmgStage&&en.out!=='miss'){const d=entryDmg(en),real=resistAdjust(tokSheet(t),castSpell.type,d);dmgCell=`<b>${real}</b>${real!==d?` <small>(${d})</small>`:''}`}
      tr_.innerHTML=`<td>${esc(t?t.name:'?')}${en.out!=='auto'&&!cast.attacked?' <button class="mdb"></button>':''}</td><td>${roll}</td><td><button class="ob"></button></td><td>${dmgCell}</td>`;
      const mb=tr_.querySelector('.mdb');if(mb){mb.textContent=modeLbl(en.mode||'n');mb.title=tr('modeHint');mb.onclick=()=>{en.mode=MODE_NEXT[en.mode||'n'];renderCast()}}
      const bt=tr_.querySelector('.ob');
      bt.textContent=en.out==='auto'?tr('autoHit'):!en.out?'?':tr(en.out);bt.className=en.out==='miss'?'bad':en.out?'ok':'';
      bt.disabled=en.out==='auto'||!en.out||dmgStage||!!cast.busy;
      bt.onclick=()=>{en.out=OUT_NEXT[en.out];renderCast()};
      tb.append(tr_)});
  }else if(hasSave&&!pick){
    castTargets().forEach(t=>{
      const s=cast.saves[t.id],tr_=document.createElement('tr');
      let dmgCell='';if(dmgStage){const dmg=dmgFor(t),real=resistAdjust(tokSheet(t),castSpell.type,dmg);dmgCell=`<b>${real}</b>${real!==dmg?` <small>(${dmg})</small>`:''}`}
      tr_.innerHTML=`<td>${esc(t.name)}${!cast.saved?' <button class="mdb"></button>':''}</td><td>${s?(s.auto?tr('autoFail'):d20Text(s.r,s.m,s.alt,s.mode)):'—'}</td><td><button class="ob"></button></td><td>${dmgCell}</td>`;
      const mb=tr_.querySelector('.mdb');if(mb){cast.sm=cast.sm||{};mb.textContent=modeLbl(cast.sm[t.id]||'n');mb.title=tr('modeHint');mb.onclick=()=>{cast.sm[t.id]=MODE_NEXT[cast.sm[t.id]||'n'];renderCast()}}
      const bt=tr_.querySelector('.ob');
      bt.textContent=!s?'?':s.pass?'✓ '+tr('saved'):'✗ '+tr('failed');bt.className=s?(s.pass?'ok':'bad'):'';bt.disabled=!s||dmgStage;
      bt.onclick=()=>{cast.saves[t.id].pass=!cast.saves[t.id].pass;renderCast()};
      tb.append(tr_)});
  }else if(dmgStage){
    castTargets().forEach(t=>{
      const dmg=dmgFor(t),real=resistAdjust(tokSheet(t),castSpell.type,dmg),tr_=document.createElement('tr');
      tr_.innerHTML=`<td>${esc(t.name)}</td><td></td><td></td><td><b>${real}</b>${real!==dmg?` <small>(${dmg})</small>`:''}</td>`;tb.append(tr_)});
  }
  castPickUi();
  $('#cbTitle').textContent=castLabel();
}
const castLabel=()=>pick_()?`🎯 ${castSpell.name}: ${tr('pickTitle',cast.targets.length,rayMax(castSpell,castSlot))}`:
  `🔒 ${castSpell.name}: ${cast&&(cast.dice.length||cast.entries&&cast.stage==='dmg')?'':castParts(castSpell,castSlot).join(' + ')+' '}${hasDmg(castSpell)?'('+dmgName(castSpell.type)+')':tr('noDmgShort')} → ${tr('targets',aim.hitIds.length)}`;
const pick_=()=>cast&&cast.stage==='pick';
function openCastBar(){
  if(!aim||(!aim.hitIds.length&&!(typeof ZONES!=='undefined'&&ZONES[castSpell.id]))){$('#castBar').hidden=true;aimLocked=false;castSlotFor=null;cast=null;return say(tr('noTargets'),'sys')}
  initSlot();
  cast=newCast('pre');if(castSpell.save){cast.sm={};aim.hitIds.forEach(id=>{const g=tokById(id);if(g)cast.sm[id]=spellSaveMode(g,castSpell.save)})}initCastInputs();$('#cbAtkMode').value='n';$('#cbSaveMode').value='n';
  $('#castBar').hidden=false;aimLocked=true;renderCast();
}
function fillSlotSelect(){
  const ch=slotChoices(),sel=$('#cbSlot');sel.innerHTML='';
  ch.forEach(c=>{const o=document.createElement('option');o.value=c.v;o.textContent=c.label;sel.append(o)});
  if(ch.length)sel.value=ch.some(c=>c.v===castSlotVal)?castSlotVal:ch[0].v;
  return ch.length;
}
/* ---- 2. krok: rzut obrażeń (per trafienie), przerzut wybranych kości, zadanie obrażeń ---- */
function startRoll(manual){
  if(!cast||cast.stage!=='pre'||cast.busy)return;
  if(!hasDmg(castSpell)){cast.dice=[];cast.flat=0;if(cast.entries)cast.entries.forEach(en=>{en.dice=[];en.flat=0});cast.stage='dmg';finalizeCast();return}
  if(manual){
    const v=prompt(tr('enterDmg'));if(v===null)return;const val=Math.max(0,+v||0);
    cast.dice=[];cast.flat=val;cast.rerolled=true;
    if(cast.entries)cast.entries.forEach(en=>{en.dice=[];en.flat=en.out==='miss'?0:val});
    cast.stage='dmg';renderCast();return;
  }
  const base=castParts(castSpell,castSlot);
  if(cast.entries){
    const hits=cast.entries.filter(e=>e.out!=='miss'),specs=[],spans=[];
    hits.forEach(en=>{const pp=parseParts(en.out==='crit'?critParts(base):base);spans.push([en,pp.specs.length]);en.flat=pp.flat;pp.specs.forEach(s=>specs.push(s))});
    cast.entries.forEach(en=>{if(en.out==='miss'){en.dice=[];en.flat=0}});
    cast.busy=true;renderCast();const c0=cast;
    const finish=vals=>{if(cast!==c0)return;let k=0;cast.dice=[];
      spans.forEach(([en,cnt])=>{en.dice=[];for(let i=0;i<cnt;i++){const d={v:vals[k],s:specs[k].s};k++;en.dice.push(d);cast.dice.push(d)}});
      cast.stage='dmg';cast.busy=false;renderCast()};
    if(!specs.length){cast.busy=false;finish([]);return}
    diceFx(specs,vals=>{let k=0,sum=0;spans.forEach(([en,cnt])=>{sum+=en.flat;for(let i=0;i<cnt;i++)sum+=vals[k++]});return sum},castSpell.name,finish);
    return;
  }
  const pp=parseParts(base);
  cast.busy=true;renderCast();const c0=cast;
  diceFx(pp.specs,vals=>vals.reduce((a,b)=>a+b,0)+pp.flat,castSpell.name,vals=>{
    if(cast!==c0)return;cast.dice=vals.map((v,i)=>({v,s:pp.specs[i].s}));cast.flat=pp.flat;cast.stage='dmg';cast.busy=false;renderCast()});
}
function rerollSelected(){
  const idx=[...cast.sel];if(!idx.length||cast.rerolled||cast.busy)return;
  cast.busy=true;cast.sel.clear();renderCast();const c0=cast;
  diceFx(idx.map(i=>({s:cast.dice[i].s})),null,tr('rerollLbl'),vals=>{
    if(cast!==c0)return;idx.forEach((i,k)=>{cast.dice[i].v=vals[k]});cast.rerolled=true;cast.busy=false;renderCast()});
}
function finalizeCast(){
  if(!cast||cast.stage!=='dmg'||cast.busy)return;
  const tot=castTotal(),hasSave=!!castSpell.save&&!cast.entries;
  const name=castSpell.name+(castSpell.level>0&&castSlot>castSpell.level?` (${tr('lvl')} ${castSlot})`:'');
  const act={k:'cast',caster:me,cid:selected&&selected.id,sid:castSpell.id,conc:!!castSpell.concentration,spell:name,type:castSpell.type,total:tot,rolls:cast.dice.map(d=>effV(d)),dice:cast.dice.map(d=>[effV(d),d.s])};
  if(cast.entries){
    act.ids=[...new Set(cast.entries.map(e=>e.id))];
    act.per=cast.entries.filter(e=>e.out!=='miss').map(e=>({id:e.id,dmg:entryDmg(e)}));
    act.atk=cast.entries.map(e=>[e.id,e.r,e.m,e.ac,e.out,e.out==='miss'?0:entryDmg(e),e.mode||'n']);
  }else{
    const ts=castTargets();act.ids=ts.map(t=>t.id);act.per=ts.map(t=>({id:t.id,dmg:dmgFor(t)}));
    act.dc=hasSave?+$('#cbDc').value||13:null;
    act.sv=hasSave?ts.filter(t=>cast.saves[t.id]).map(t=>[t.id,cast.saves[t.id].r,cast.saves[t.id].m,cast.saves[t.id].pass,cast.saves[t.id].mode||'n']):[];
  }
  act.pick=cast.pick||null;act.slot=castSlot;act.geo=aim&&aim.geo||null;if(!hasDmg(castSpell)){act.type=null;act.total=0}
  breakInvis(selected);send(act);
  const cInfo=casterInfo();
  if(castSpell.level>0&&cInfo&&castSlotKind!=='f'&&(cInfo.slots||cInfo.pact)){
    if(castSlotKind==='p'&&cInfo.pact)cInfo.pact.used=Math.min(cInfo.pact.max,(cInfo.pact.used||0)+1);
    else if(cInfo.slots)cInfo.slots.used[castSlot-1]=Math.min(cInfo.slots.max[castSlot-1],(cInfo.slots.used[castSlot-1]||0)+1);
    send({k:'sheet',id:selected.id,sheet:selected.sheet});
  }
  $('#castBar').hidden=true;castSpell=null;aim=null;aimLocked=false;castSlotFor=null;cast=null;tool=null;stage.dataset.tool='';stage.dataset.pick='';clearAoe();
  document.querySelectorAll('.tok.hit').forEach(e=>e.classList.remove('hit'));renderHud();
}
$('#cbAuto').onclick=()=>startRoll(false);
$('#cbManual').onclick=()=>startRoll(true);
$('#cbRer').onclick=rerollSelected;
$('#cbApply').onclick=finalizeCast;
$('#cbSaves').onclick=rollSaves;
$('#cbAtks').onclick=rollAttacks;
$('#cbAccept').onclick=acceptTargets;
$('#cbDc').onchange=()=>{if(cast&&castSpell.save&&cast.saved){Object.values(cast.saves).forEach(s=>s.pass=s.r+s.m>=(+$('#cbDc').value||13));renderCast()}};
$('#cbRerN').onchange=()=>{if(cast){cast.sel.clear();renderCast()}};
$('#cbEA').onchange=()=>{if(cast)renderCast()};
$('#cbSlot').onchange=e=>{const c=slotChoices().find(x=>x.v===e.target.value);if(c){castSlotVal=c.v;castSlot=c.level;castSlotKind=c.kind}
  if(cast&&cast.stage==='pick'){const mx=rayMax(castSpell,castSlot);if(cast.targets.length>mx){cast.targets.length=mx;syncPickHits()}}
  renderCast()};
$('#cbCancel').onclick=()=>{$('#castBar').hidden=true;aimLocked=false;castSlotFor=null;cast=null;clearAoe();document.querySelectorAll('.tok.hit').forEach(e=>e.classList.remove('hit'));
  if(castSpell&&castSpell.shape==='single'){castSpell=null;tool=null;stage.dataset.tool='';stage.dataset.pick='';renderHud()}};
stage.addEventListener('pointermove',e=>{
  if(tool!=='spell'||!castSpell||castSpell.shape==='single'||!selected||aimLocked)return;
  if(e.target.closest('#tools')||e.target.closest('#hud')||e.target.closest('#castBar'))return;
  const r=$('#map').getBoundingClientRect();
  drawAim((e.clientX-r.left)/V.z,(e.clientY-r.top)/V.z);
});
function showRulerAt(x1,y1,x2,y2){
  const{line,lbl,svg}=rulerEls();
  svg.style.display='';lbl.style.display='block';
  line.setAttribute('x1',x1);line.setAttribute('y1',y1);line.setAttribute('x2',x2);line.setAttribute('y2',y2);
  const ft=gridFt((x2-x1)/S.grid,(y2-y1)/S.grid);
  lbl.style.left=((x1+x2)/2)+'px';lbl.style.top=((y1+y2)/2)+'px';lbl.textContent=ft+' ft';
  return ft;
}
stage.onpointerdown=e=>{
  if(e.target.closest('#tools')||e.target.closest('#hud')||e.target.closest('#castBar'))return;
  if(tool==='hand'){
    let lx=e.clientX,ly=e.clientY;stage.setPointerCapture(e.pointerId);stage.classList.add('panning');
    stage.onpointermove=p=>{V.x+=p.clientX-lx;V.y+=p.clientY-ly;lx=p.clientX;ly=p.clientY;view()};
    stage.onpointerup=()=>{stage.onpointermove=stage.onpointerup=null;stage.classList.remove('panning')};
  }else if(tool==='ping'){
    const r=$('#map').getBoundingClientRect();
    send({k:'ping',x:(e.clientX-r.left)/V.z,y:(e.clientY-r.top)/V.z});
  }else if(tool==='ruler'){
    const r=$('#map').getBoundingClientRect(),x1=(e.clientX-r.left)/V.z,y1=(e.clientY-r.top)/V.z;
    stage.setPointerCapture(e.pointerId);
    stage.onpointermove=p=>showRulerAt(x1,y1,(p.clientX-r.left)/V.z,(p.clientY-r.top)/V.z);
    stage.onpointerup=p=>{
      stage.onpointermove=stage.onpointerup=null;
      const x2=(p.clientX-r.left)/V.z,y2=(p.clientY-r.top)/V.z,ft=showRulerAt(x1,y1,x2,y2);
      send({k:'ruler',x1,y1,x2,y2,who:me});
      clearTimeout(window.__rhide);window.__rhide=setTimeout(hideRuler,3000);
    };
  }else if(tool==='spell'&&castSpell&&castSpell.shape!=='single'){
    const r=$('#map').getBoundingClientRect();
    drawAim((e.clientX-r.left)/V.z,(e.clientY-r.top)/V.z);
    openCastBar();
  }
};
setZoom(33.3);

