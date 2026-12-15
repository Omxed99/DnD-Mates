/* ================= WALKA: inicjatywa, tury, pasek akcji, ruch ================= */
const curTurnTok=()=>{const c=S.combat;return c&&c.started&&c.l[c.t]?tokById(c.l[c.t].id):null};
function speedOf(t){
  const s=t.sheet||{},i=s.info||{};let v=i.speed||0;
  if(!v&&s.mon&&s.mon.speed){const m=/(\d+)\s*ft/.exec(s.mon.speed);v=m?+m[1]:30}
  v=(v||30)-5*exhLv(t);const F=cflags(t);if(F.sp0)return 0;const fx=fxOf(t);fx.forEach(f=>{if(f.spd)v+=f.spd});fx.forEach(f=>{if(f.spdMul)v*=f.spdMul});
  if(fx.some(f=>f.c==='grappled'&&false))v=0;if(S.tokens.some(x=>fxOf(x).some(f=>f.c==='grappled'&&f.src===t.id&&sizeOf(x)>=sizeOf(t)-1)))v=Math.floor(v/2);return Math.max(0,Math.floor(v/5)*5);
}
const defEcon=t=>{const v=speedOf(t);return{a:1,b:1,r:1,mv:v,mx:v,atk:0}};
const econOf=t=>Object.assign(defEcon(t),(t.sheet&&t.sheet.econ)||{});
function econSet(t,p){send({k:'sp',id:t.id,p:{econ:Object.assign(econOf(t),p)}})}
/* ruch: odejmuje od limitu w turze żetonu (liczy się deterministycznie u wszystkich) */
function moveCost(t,a){
  const c=S.combat;if(!c||!c.started||!t.sheet||!t.sheet.econ)return;const cur=c.l[c.t];if(!cur||cur.id!==t.id)return;
  const d=gridFt((a.x-t.x)/S.grid,(a.y-t.y)/S.grid);if(!d)return;
  t.sheet.econ.mv=(t.sheet.econ.mv||0)-d;
  if(isHost&&t.sheet.econ.mv<0&&!t.sheet.econ.warned){t.sheet.econ.warned=1;setTimeout(()=>send({k:'sys',text:tr('overMove',t.name)}),0)}
}
/* ---- stan walki ---- */
function cbSend(c){send({k:'cb',c})}
function cbInit(t){
  const s=t.sheet||{},i=s.info||{};let m=0;
  if(i.classes&&i.classes.length)m=initMod(i);else if(s.mon&&s.mon.initiative!=null)m=+s.mon.initiative;else if(i.abilities)m=abMod(i.abilities.dex||10);
  m-=d20Pen(t);const a=rnd(20),b=rnd(20),mode=rollModeOf(t,'check','dex'),r=mode==='a'?Math.max(a,b):mode==='d'?Math.min(a,b):a;
  return r+m+(i.abilities?(i.abilities.dex||10)/100:0);
}
const cbSorted=l=>l.slice().sort((x,y)=>(y.i??-99)-(x.i??-99));
function cbCreate(){
  const l=S.tokens.filter(t=>t.sheet&&!(t.hid&&!isHost)).map(t=>({id:t.id,i:null}));
  cbSend({r:1,t:0,started:false,l});
}
function cbAdd(t){const c=S.combat;if(!c||c.l.some(x=>x.id===t.id))return;const cur=c.started&&c.l[c.t]?c.l[c.t].id:null;
  const l=c.l.concat([{id:t.id,i:null}]);if(c.started){const x=l[l.length-1];x.i=cbInit(t)}
  const sorted=c.started?cbSorted(l):l;cbSend(Object.assign({},c,{l:sorted,t:cur?Math.max(0,sorted.findIndex(x=>x.id===cur)):c.t}))}
function cbRoll(who){ /* who: 'all' | 'npc' | 'pc' | token */
  const c=S.combat;if(!c)return;
  const l=c.l.map(x=>{const t=tokById(x.id);if(!t)return x;
    const take=who==='all'||(who==='npc'&&!isPc(t)&&x.i==null)||(who==='pc'&&isPc(t)&&x.i==null)||(who&&who.id===t.id);
    return take?Object.assign({},x,{i:cbInit(t)}):x});
  cbSend(Object.assign({},c,{l}));
}
function cbBegin(){
  const c=S.combat;if(!c)return;
  const l=c.l.map(x=>{const t=tokById(x.id);return x.i==null&&t?Object.assign({},x,{i:cbInit(t)}):x}).filter(x=>tokById(x.id));
  const sorted=cbSorted(l);cbSend({r:1,t:0,started:true,l:sorted});
  send({k:'sys',text:tr('cbBegun')});setTimeout(()=>turnStart(sorted[0].id),50);
}
function cbEnd(){cbSend(null);send({k:'sys',text:tr('cbEnded')});S.tokens.forEach(t=>{if(t.sheet&&t.sheet.econ)send({k:'sp',id:t.id,p:{econ:null}})});}
function cbAdvance(dir){
  const c=S.combat;if(!c||!c.started)return;const cur=c.l[c.t];if(cur)turnEnd(cur.id);
  let t=c.t,r=c.r,tries=0;
  do{t+=dir;if(t>=c.l.length){t=0;r++;if(dir>0)tickRound()}else if(t<0){t=c.l.length-1;r=Math.max(1,r-1)}tries++}
  while(tries<=c.l.length&&(()=>{const k=tokById(c.l[t].id);return !k||(k.sheet&&(k.sheet.dead||(k.sheet.death&&k.sheet.death.dead)))})());
  cbSend(Object.assign({},c,{t,r}));
  setTimeout(()=>turnStart(c.l[t].id),30);
}
function turnEnd(id){
  const t=tokById(id);if(!t)return;
  /* efekty kończące się na końcu tury nosiciela albo źródła (skip = jeszcze jedna tura) */
  const list=[];S.tokens.forEach(x=>{const fx=fxOf(x);if(!fx.length)return;let ch=false;const nf=[];
    fx.forEach(f=>{if((f.u==='end'&&x.id===id)||(f.u==='srcEnd'&&f.src===id)){if(f.skip>0){f.skip--;ch=true;nf.push(f)}else{ch=true;send({k:'sys',text:tr('fxExpired',f.n,x.name)})}}else nf.push(f)});
    if(ch)list.push({id:x.id,p:{fx:nf}})});
  if(list.length)send({k:'sp',list});
  /* powtarzane rzuty obronne na końcu tury */
  setTimeout(()=>{const k=tokById(id);if(!k)return;fxOf(k).filter(f=>f.es).forEach(f=>{const e=f.es,r=rollSaveFor(k,e.ab,e.dc,mrOpt(k));
    send({k:'sys',text:tr('esLog',k.name,f.n,e.dc,r.txt,r.pass?'✓':'✗')});
    if(r.pass)removeFx(k.id,f.id);else if(f.esFail){const nf=fxOf(k).map(x=>x.id===f.id?Object.assign({},x,f.esFail,{es:null,esFail:null,u:'',r:0}):x);send({k:'sp',id:k.id,p:{fx:nf}})}})},40);
}
function turnStart(id){
  const t=tokById(id);if(!t)return;ensureSheet(t);const s=t.sheet,fx=fxOf(t),gone=fx.filter(f=>f.u==='start');
  const p={econ:null};
  if(gone.length){p.fx=fx.filter(f=>f.u!=='start');gone.forEach(f=>send({k:'sys',text:tr('fxExpired',f.n,t.name)}))}
  const th=(p.fx||fx).filter(f=>f.thp).reduce((a,f)=>Math.max(a,f.thp),0);if(th&&s.info&&(s.info.tempHp||0)<th){const info=Object.assign({},s.info,{tempHp:th});p.info=info}
  send({k:'sp',id,p});
  const list=[];S.tokens.forEach(x=>{const xf=fxOf(x);if(xf.some(f=>f.u==='srcStart'&&f.src===id)){xf.filter(f=>f.u==='srcStart'&&f.src===id).forEach(f=>send({k:'sys',text:tr('fxExpired',f.n,x.name)}));list.push({id:x.id,p:{fx:xf.filter(f=>!(f.u==='srcStart'&&f.src===id))}})}});
  if(list.length)send({k:'sp',list});
  setTimeout(()=>{const k=tokById(id);if(!k)return;const e=defEcon(k);if(cflags(k).inc){e.a=e.b=e.r=0}if(hasC(k,'noreact'))e.r=0;econSet(k,Object.assign(e,{atk:0}));
    send({k:'turn',id,name:k.name,round:S.combat?S.combat.r:1});
    if(typeof monTurnStart==='function')monTurnStart(k);
    if(isPc(k)&&k.sheet.hp===0&&!(k.sheet.death&&(k.sheet.death.dead||k.sheet.death.st))){
      setTimeout(()=>{const d=Math.random();const r=rnd(20);applyDeathRoll(k,r)},900)}
    resTurnStart&&resTurnStart(k);
  },80);
}
let resTurnStart=null;
/* ---- UI ---- */
function cbHtml(){
  if($('#initBar'))return;
  const ib=document.createElement('div');ib.id='initBar';ib.hidden=true;document.body.append(ib);
  const ab=document.createElement('div');ab.id='actBar';ab.hidden=true;document.body.append(ab);
  const cp=document.createElement('div');cp.id='cbPanel';cp.className='off';document.body.append(cp);
  const bn=document.createElement('div');bn.id='turnBanner';document.body.append(bn);
  const b=document.createElement('button');b.id='bCombat';b.textContent='⚔️';b.style.padding='2px 8px';b.title='Combat';
  $('#bMusic').after(b);b.onclick=()=>{cp.classList.toggle('off');cbRender()};
}
const cardHp=t=>{const s=t.sheet||{},p=s.maxHp?Math.max(0,Math.min(1,s.hp/s.maxHp)):0;return p};
function cbRender(){
  cbHtml();const c=S.combat,ib=$('#initBar'),cp=$('#cbPanel');
  $('#bCombat').classList.toggle('on',!!c);
  /* pasek inicjatywy */
  ib.hidden=!(c&&c.started);ib.innerHTML='';
  if(c&&c.started){
    const rd=document.createElement('div');rd.className='ibRound';rd.innerHTML=`<small>${esc(tr('round'))}</small><b>${c.r}</b>`;ib.append(rd);
    c.l.forEach((x,i)=>{const t=tokById(x.id);if(!t||(t.hid&&!isHost))return;const s=t.sheet||{},card=document.createElement('button');
      card.className='ibCard'+(i===c.t?' cur':'')+((s.dead||(s.death&&s.death.dead))?' dead':'')+(isPc(t)?' pc':'');
      const p=cardHp(t),show=isPc(t)||isHost||canCtl(t);
      card.innerHTML=`<span class="ibAv" ${avStyle(t)}>${avTxt(t)}</span><span class="ibN">${esc(t.name)}</span><i class="ibHp"><i style="width:${p*100}%;background:${p>.5?'#5fbf7a':p>.2?'#e0b04a':'#d9534f'}"></i></i>${show?`<small>${s.hp??'?'}/${s.maxHp??'?'}</small>`:''}<span class="ibFx">${[...new Set(fxOf(t).map(f=>(CONDS[f.c]||CONDS.custom)[0]))].slice(0,4).join('')}${s.conc?'🔮':''}</span>`;
      card.onclick=()=>{selectToken(t);centerOn(t)};ib.append(card)});
    if(isHost){const nx=document.createElement('button');nx.className='ibNext';nx.textContent='⏭';nx.title=tr('nextTurn');nx.onclick=()=>cbAdvance(1);ib.append(nx)}
  }
  /* panel DM */
  {const ae=document.activeElement;if(ae&&cp.contains(ae)&&ae.tagName==='INPUT')return}
  cp.innerHTML='';
  const head=document.createElement('div');head.className='cbHead';head.innerHTML=`<b>⚔️ ${esc(tr('combat'))}</b><button id="cbX">×</button>`;cp.append(head);
  head.querySelector('#cbX').onclick=()=>cp.classList.add('off');
  if(!isHost){const n=document.createElement('div');n.className='smd';n.textContent=c?tr('cbPlayerNote'):tr('cbNone');cp.append(n);
    if(c){mineRows(cp)}return}
  const bar=document.createElement('div');bar.className='cbBtns';
  const B=(txt,fn,cls)=>{const b=document.createElement('button');b.textContent=txt;b.onclick=fn;if(cls)b.className=cls;bar.append(b);return b};
  if(!c){B('⚔ '+tr('cbStart'),cbCreate,'primary');cp.append(bar);const n=document.createElement('div');n.className='smd';n.textContent=tr('cbStartHint');cp.append(n);return}
  if(!c.started){B('🎲 '+tr('rollNpc'),()=>cbRoll('npc'));B('🎲 '+tr('rollPc'),()=>cbRoll('pc'));B('▶ '+tr('cbBegin'),cbBegin,'primary')}
  else{B('⏮',()=>cbAdvance(-1));B('⏭ '+tr('nextTurn'),()=>cbAdvance(1),'primary');B('🎲 '+tr('rollAll'),()=>{if(confirm(tr('rollAllQ')))cbRoll('all')})}
  B('+ '+tr('addSel'),()=>{if(selected&&selected.sheet)cbAdd(selected)});
  B('+ '+tr('addAll'),()=>S.tokens.forEach(t=>t.sheet&&cbAdd(t)));
  B('■ '+tr('cbEnd'),()=>{if(confirm(tr('cbEndQ')))cbEnd()},'danger');
  cp.append(bar);
  if(c.started){const r=document.createElement('div');r.className='cbRound';r.innerHTML=`${esc(tr('round'))} <input type="number" id="cbRn" min="1" value="${c.r}">`;cp.append(r);r.querySelector('input').onchange=e=>cbSend(Object.assign({},c,{r:Math.max(1,+e.target.value||1)}))}
  const list=document.createElement('div');list.className='cbList';
  c.l.forEach((x,i)=>{const t=tokById(x.id);if(!t)return;const s=t.sheet||{},row=document.createElement('div');row.className='cbRow'+(c.started&&i===c.t?' cur':'');
    row.innerHTML=`<input type="number" class="cbI" step="0.01" value="${x.i==null?'':Math.round(x.i)}" placeholder="—" title="${esc(tr('initEdit'))}"><span class="cbNm">${t.hid?'👁 ':''}${esc(t.name)}</span><small>${s.hp??'?'}/${s.maxHp??'?'}</small><button class="cbRoll" title="${esc(tr('rollInit'))}">🎲</button><button class="cbDel">×</button>`;
    row.querySelector('.cbI').onchange=e=>{const v=e.target.value===''?null:+e.target.value;const l=c.l.map(y=>y.id===x.id?Object.assign({},y,{i:v}):y);const cur=c.started&&c.l[c.t]?c.l[c.t].id:null;const sorted=c.started?cbSorted(l):l;cbSend(Object.assign({},c,{l:sorted,t:cur?Math.max(0,sorted.findIndex(y=>y.id===cur)):c.t}))};
    row.querySelector('.cbRoll').onclick=()=>cbRoll(t);
    row.querySelector('.cbDel').onclick=()=>{const cur=c.started&&c.l[c.t]?c.l[c.t].id:null;const l=c.l.filter(y=>y.id!==x.id);cbSend(Object.assign({},c,{l,t:cur&&cur!==x.id?Math.max(0,l.findIndex(y=>y.id===cur)):Math.min(c.t,Math.max(0,l.length-1))}))};
    row.onclick=ev=>{if(ev.target.tagName==='BUTTON'||ev.target.tagName==='INPUT')return;selectToken(t);centerOn(t)};
    list.append(row)});
  cp.append(list);
}
function mineRows(cp){
  const c=S.combat,mine=S.tokens.filter(t=>t.owner===me&&t.sheet);
  mine.forEach(t=>{const x=c.l.find(y=>y.id===t.id);const d=document.createElement('div');d.className='cbRow';
    d.innerHTML=`<span class="cbNm">${esc(t.name)}</span><small>${x&&x.i!=null?Math.round(x.i):'—'}</small>`;
    if(!x||x.i==null){const b=document.createElement('button');b.textContent='🎲 '+tr('rollInit');b.onclick=()=>send({k:'cbrq',id:t.id});d.append(b)}cp.append(d)});
}
function centerOn(t){const g=S.grid;V.x=stage.clientWidth/2-(t.x+g/2)*V.z;V.y=stage.clientHeight/2-(t.y+g/2)*V.z;view()}
function turnBanner(a){
  cbHtml();const b=$('#turnBanner');b.innerHTML=`<small>${esc(tr('round'))} ${a.round}</small><b>${esc(a.name)}</b>`;b.classList.remove('go');void b.offsetWidth;b.classList.add('go');
  const t=tokById(a.id);if(t){const el=$('#t'+t.id);if(el){const r=el.getBoundingClientRect(),sr=stage.getBoundingClientRect();
    if(r.left<sr.left||r.right>sr.right||r.top<sr.top||r.bottom>sr.bottom)centerOn(t)}
    if(canCtl(t)&&!isHost)selectToken(t)}
  try{if(typeof beep==='function')beep()}catch(e){}
}
/* ---- pasek akcji ---- */
function actTarget(){
  const c=S.combat;if(!c)return null;const cur=curTurnTok();
  if(selected&&selected.sheet&&canCtl(selected)&&(!cur||!canCtl(cur)||selected===cur))return selected;
  return cur;
}
function actBarRender(){
  cbHtml();const ab=$('#actBar'),t=actTarget();
  if(!t||!t.sheet||!S.combat){ab.hidden=true;return}
  const ctl=canCtl(t),e=econOf(t),inc=cflags(t).inc,cur=curTurnTok()===t,started=S.combat.started;
  ab.hidden=false;ab.innerHTML='';ab.classList.toggle('mine',cur);
  const P=(label,key,col)=>{const b=document.createElement('button');b.className='abPip'+(e[key]?' on':' used')+(inc&&key!=='mv'?' inc':'');b.style.setProperty('--c',col);b.innerHTML=`<i></i>${esc(label)}`;b.title=tr('abToggle');
    if(ctl)b.onclick=()=>econSet(t,{[key]:e[key]?0:1});ab.append(b)};
  const nm=document.createElement('span');nm.className='abName';nm.textContent=t.name+(cur?' ▶':'');ab.append(nm);
  P(tr('actionL'),'a','#e0b04a');P(tr('abBonus'),'b','#5fbf7a');P(tr('reactionL'),'r','#6aa7ff');
  const mv=document.createElement('span');mv.className='abMove'+(e.mv<0?' over':'');mv.innerHTML=`🥾 <b>${Math.max(0,Math.round(e.mv))}</b>/${e.mx} ft`;mv.title=tr('moveHint');ab.append(mv);
  if(!ctl){return}
  const Bt=(txt,fn,title,cls)=>{const b=document.createElement('button');b.className='abBtn'+(cls?' '+cls:'');b.innerHTML=txt;b.title=title||'';b.onclick=fn;ab.append(b)};
  const spendA=()=>{if(!e.a)say(tr('noActionLeft',esc(t.name)),'sys');return{a:0}};
  Bt('⚔ '+tr('attack'),()=>strikeMenu(t),tr('attackHint'),'big');
  Bt('🏃 '+tr('aDash'),()=>{econSet(t,Object.assign(spendA(),{mv:e.mv+speedOf(t),mx:e.mx+speedOf(t)}));send({k:'sys',text:tr('doDash',t.name)})});
  Bt('🛡 '+tr('aDodge'),()=>{econSet(t,spendA());addFx(t.id,{c:'dodge',r:1,u:'start',n:'Dodge'});send({k:'sys',text:tr('doDodge',t.name)})});
  Bt('↩ '+tr('aDis'),()=>{econSet(t,Object.assign(spendA(),{dis:1}));send({k:'sys',text:tr('doDisengage',t.name)})});
  Bt('🤝 '+tr('aHelp'),()=>pickToken(tr('helpWho'),x=>x.sheet&&x!==t,x=>{econSet(t,spendA());addFx(x.id,{c:'helped',r:1,u:'start',n:'Helped'});send({k:'sys',text:tr('doHelp',t.name,x.name)})}));
  Bt('🫥 '+tr('aHide'),()=>{econSet(t,spendA());const i=t.sheet.info;if(i&&i.skills)quickD20(t,'Stealth',skillMod(i,'stealth'),'check','dex');else quickD20(t,'Stealth',abMod((i&&i.abilities&&i.abilities.dex)||10),'check','dex')});
  fxOf(t).filter(f=>f.c==='grappled'||f.esc).forEach(f=>Bt('🔓 '+tr('escape')+': '+esc(f.n),()=>escapeFx(t,f),'DC '+((f.esc&&f.esc.dc)||'?')));
  if(hasC(t,'prone'))Bt('⬆ '+tr('standUp'),()=>{removeFx(t.id,fxOf(t).find(f=>f.c==='prone').id);econSet(t,{mv:e.mv-Math.floor(e.mx/2)});send({k:'sys',text:tr('doStand',t.name)})});
  if(isPc(t)&&t.sheet.hp===0&&!(t.sheet.death&&(t.sheet.death.dead||t.sheet.death.st)))Bt('🎲 '+tr('deathSave'),()=>deathSave(t),'','big');
  if(started&&cur){Bt('⏭ '+tr('endTurn'),()=>isHost?cbAdvance(1):send({k:'cbnext'}),'','big')}
  const cx=S.combat;if(cx&&!cx.l.some(x=>x.id===t.id)){Bt('🎲 '+tr('joinCombat'),()=>isHost?cbAdd(t):send({k:'cbrq',id:t.id,join:1}),'')}
}
/* szybki rzut d20 z animacją i wpisem w logu */
function quickD20(t,label,mod,kind,ab,extra){
  let mode=extra&&extra.mode||rollModeOf(t,kind,ab);mod-=d20Pen(t);
  const n=mode==='n'?1:2;
  diceFx(Array.from({length:n},()=>({s:20})),vals=>(mode==='a'?Math.max(...vals):mode==='d'?Math.min(...vals):vals[0])+mod,`${t.name}: ${label}`,vals=>{
    const r=mode==='a'?Math.max(...vals):mode==='d'?Math.min(...vals):vals[0];
    send({k:'roll',who:t.name,expr:`${label}${mode==='n'?'':' ('+modeLbl(mode)+')'} 1d20${sg(mod)}`,rolls:vals,total:r+mod})});
}
function pickToken(title,filter,cb){
  let p=$('#tkPick');if(p)p.remove();p=document.createElement('div');p.id='tkPick';
  p.innerHTML=`<div class="fpHead"><b>${esc(title)}</b><button id="tpX">×</button></div><div class="tpList"></div>`;document.body.append(p);
  p.querySelector('#tpX').onclick=()=>p.remove();
  S.tokens.filter(filter).forEach(t=>{const b=document.createElement('button');b.innerHTML=`<span class="ibAv" ${avStyle(t)}>${avTxt(t)}</span> ${esc(t.name)}`;b.onclick=()=>{p.remove();cb(t)};p.querySelector('.tpList').append(b)});
}
/* ---- akcje sieciowe ---- */
const _apply0=apply;
apply=function(a){
  if(a.k==='move'){const t=tokById(a.id);if(t)moveCost(t,a)}
  if(a.k==='cb'){S.combat=a.c||null;cbRender();actBarRender();if(!S.combat)render()}
  else if(a.k==='sp'){spApply(a);render()}
  else if(a.k==='cbnext'){if(isHost){const c=S.combat,cur=c&&curTurnTok();if(cur)cbAdvance(1)}}
  else if(a.k==='cbrq'){if(isHost){const t=tokById(a.id);if(t){if(a.join)cbAdd(t);const c=S.combat;if(c&&c.l.some(x=>x.id===t.id))cbRoll(t)}}}
  else if(a.k==='tkp'){const t=tokById(a.id);if(t){Object.assign(t,a.p);render()}}
  else _apply0(a);
  if(a.k==='turn')turnBanner(a);
  if(isHost&&['cb','sp','tkp'].includes(a.k))save();
  if(a.k==='sp'||a.k==='move'||a.k==='sheet'||a.k==='add'||a.k==='del'){cbRender();actBarRender()}
};
const _send0=send;
function floatNum(id,txt,cls){
  const t=tokById(id);if(!t)return;const el=document.createElement('div');el.className='flt '+(cls||'');el.textContent=txt;
  el.style.left=(t.x+S.grid/2)+'px';el.style.top=(t.y)+'px';$('#map').append(el);setTimeout(()=>el.remove(),1400);
}
addI18n({combat:'Combat',round:'Round',cbStart:'Start encounter',cbStartHint:'Adds every token with a sheet. Roll initiative, then begin.',rollNpc:'Roll NPCs',rollPc:'Roll PCs',cbBegin:'Begin',rollAll:'Re-roll all',rollAllQ:'Re-roll initiative for everyone?',addSel:'Selected',addAll:'All',cbEnd:'End',cbEndQ:'End the encounter?',nextTurn:'Next turn',initEdit:'Initiative (edit)',rollInit:'Roll initiative',cbPlayerNote:'Roll initiative for your characters:',cbNone:'No encounter running.',cbBegun:'Combat begins!',cbEnded:'Combat ends.',
  actionL:'Action',abBonus:'Bonus',reactionL:'Reaction',abToggle:'Click to spend / restore',moveHint:'Movement left this turn',attack:'Attack',attackHint:'Choose a weapon or monster attack, then click the target on the map',noActionLeft:'{0} has no Action left (soft limit — continuing).',overMove:'{0} has moved beyond their Speed.',
  doDash:'{0} takes the Dash action.',doDodge:'{0} takes the Dodge action.',doDisengage:'{0} takes the Disengage action.',doHelp:'{0} helps {1}.',doStand:'{0} stands up.',helpWho:'Help whom?',standUp:'Stand up',endTurn:'End turn',joinCombat:'Join combat'},
 {combat:'Walka',round:'Runda',cbStart:'Rozpocznij starcie',cbStartHint:'Dodaje wszystkie żetony z kartą. Rzuć inicjatywę, potem zacznij.',rollNpc:'Rzuć za NPC',rollPc:'Rzuć za PC',cbBegin:'Start',rollAll:'Rzuć od nowa',rollAllQ:'Rzucić inicjatywę od nowa dla wszystkich?',addSel:'Zaznaczony',addAll:'Wszystkie',cbEnd:'Koniec',cbEndQ:'Zakończyć starcie?',nextTurn:'Następna tura',initEdit:'Inicjatywa (edytuj)',rollInit:'Rzuć inicjatywę',cbPlayerNote:'Rzuć inicjatywę za swoje postacie:',cbNone:'Brak trwającego starcia.',cbBegun:'Zaczyna się walka!',cbEnded:'Koniec walki.',
  actionL:'Akcja',abBonus:'Bonus',reactionL:'Reakcja',abToggle:'Kliknij, aby zużyć / przywrócić',moveHint:'Pozostały ruch w tej turze',attack:'Atak',attackHint:'Wybierz broń lub atak potwora, potem kliknij cel na mapie',noActionLeft:'{0} nie ma już Akcji (miękki limit — kontynuuję).',overMove:'{0} przekroczył swoją Szybkość.',
  doDash:'{0} używa Dash.',doDodge:'{0} używa Dodge.',doDisengage:'{0} używa Disengage.',doHelp:'{0} pomaga: {1}.',doStand:'{0} wstaje.',helpWho:'Komu pomóc?',standUp:'Wstań',endTurn:'Koniec tury',joinCombat:'Dołącz do walki'});
