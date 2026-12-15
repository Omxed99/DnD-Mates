/* ================= v5: szepty, ukryte rzuty, atak okazyjny, reakcje, odpoczynek drużyny, eksport postaci ================= */
/* --- szepty: {k:'wh',from,to,text}; host przekazuje tylko adresatowi --- */
function whTargets(){const s=new Set(['DM']);S.tokens.forEach(t=>{if(t.owner&&t.owner!==me)s.add(t.owner)});if(isHost)conns.forEach(c=>c.__name&&s.add(c.__name));s.delete(me);if(isHost)s.delete('DM');return[...s]}
function whUi(){
  let sel=$('#chatTo');if(!sel){sel=document.createElement('select');sel.id='chatTo';sel.title=tr('whHint');$('#chat').before(sel)}
  const cur=sel.value;sel.innerHTML='';[['',tr('toAll')]].concat(whTargets().map(n=>[n,'🤫 '+(n==='DM'?tr('toDm'):n)])).forEach(([v,l])=>{const o=document.createElement('option');o.value=v;o.textContent=l;sel.append(o)});
  sel.value=[...sel.options].some(o=>o.value===cur)?cur:'';
}
sendChat=function(){const v=$('#chat').value.trim();if(!v)return;let to=($('#chatTo')||{}).value||'',text=v;
  const m=/^\/w\s+("?)([^"]+?)\1\s+(.+)$/i.exec(v);if(m){to=m[2];text=m[3]}
  if(to)send({k:'wh',from:me,to,text});else send({k:'chat',who:me,text});$('#chat').value=''};
$('#bChat').onclick=sendChat;$('#chat').onkeydown=e=>{if(e.key==='Enter')sendChat()};
/* --- ukryte rzuty DM --- */
let hidRolls=false;
function hidUi(){let b=$('#bHidRoll');if(!b){b=document.createElement('button');b.id='bHidRoll';b.className='host-only';$('#dice').append(b);b.onclick=()=>{hidRolls=!hidRolls;hidUi()}}
  b.textContent=hidRolls?'🙈':'👁';b.title=tr(hidRolls?'hidOn':'hidOff');b.classList.toggle('on',hidRolls);if(!isHost)b.style.display='none'}
const _send7=send;
send=function(a){
  if(isHost&&hidRolls){if(a.k==='roll')a=Object.assign({},a,{hid:1});else if(a.k==='atk'){const at=tokById(a.aid);if(at&&!isPc(at))a=Object.assign({},a,{hid:1})}}
  _send7(a);
};
const _redact7=redactAct;
redactAct=function(a){
  if(a.k==='wh')return null;
  if(a.k==='roll'&&a.hid)return{k:'sys',text:tr('dmRollsHidden',a.who)};
  if(a.k==='atk'&&a.hid){const o=_redact7(a);return o&&Object.assign({},o,{dice:[],res:o.res.map(x=>Object.assign({},x,{r:null,alt:null,m:0}))})}
  if(a.k==='rxq'||a.k==='rxa')return a;
  return _redact7(a);
};
/* wpis rzutu atakującego bez liczb, gdy ukryty */
const _atkApply7=atkApply;
atkApply=function(a){if(!(a.res||[]).some(x=>x.r===null))return _atkApply7(a);
  const lines=[];(a.res||[]).forEach(x=>{const g=tokById(x.id);if(!g)return;ensureSheet(g);let real=0;if(x.parts&&x.parts.length)real=dealDmg(g,x.parts,null,{crit:x.out==='crit'});
    lines.push(`<b>${esc(g.name)}</b>: <b>${esc(x.t==='a'?tr(x.out):(x.pass?'✓':'✗'))}</b>${real?` — <b>${real}</b>`:''}`);if(real>0)floatNum(g.id,'−'+real,x.out==='crit'?'crit':'dmg');else floatNum(g.id,x.t==='a'?tr('miss'):'✓','miss')});
  render();say(`<b>${esc(a.an)}</b> · ${esc(a.wn)} <small>🙈</small><br>${lines.join('<br>')}`,'roll')};
/* --- reakcje: Shield, Uncanny Dodge (przed obrażeniami), Hellish Rebuke (po) --- */
const ctrlName=t=>t.owner||'DM';
const iCtl=t=>t.owner?(t.owner===me||(isHost&&!conns.some(c=>c.__name===t.owner))):isHost;
function rxAvail(g){return !(S.combat&&S.combat.started)||econOf(g).r}
function lowSlot(i,min){if(!i||!i.slots)return 0;for(let l=min;l<=9;l++)if((i.slots.max[l-1]||0)>(i.slots.used[l-1]||0))return l;return 0}
function knows(g,id){return(g.sheet.spells||[]).includes(id)}
function reactOpts(g,total,ac,out){
  if(!g.sheet||cflags(g).inc||!rxAvail(g))return[];const o=[],i=g.sheet.info;
  if(out==='hit'&&knows(g,'shield')&&lowSlot(i,1)&&total<ac+5)o.push('shield');
  if(i&&clsLv(i,'rogue')>=5)o.push('uncanny');
  return o;
}
const rxWait={};
function rxGate(att,g,total,ac,out,cb){
  if(out==='miss')return cb(out,{});const opts=reactOpts(g,total,ac,out);if(!opts.length)return cb(out,{});
  const qid=uid();rxWait[qid]=ans=>{delete rxWait[qid];let o2=out;if(ans==='shield'&&out==='hit'&&total<ac+5)o2='miss';cb(o2,{half:ans==='uncanny',used:ans})};
  if(K)K.res='⏳ '+tr('rxWaiting',g.name);stRender&&stRender();
  send({k:'rxq',qid,tid:g.id,aid:att.id,an:att.name,total,ac,opts});
  setTimeout(()=>{if(rxWait[qid]){send({k:'rxa',qid,use:null,timeout:1})}},30000);
}
function rxPrompt(a){
  const g=tokById(a.tid);if(!g)return;const box=document.createElement('div');box.className='rxBox';
  const tt={shield:`🛡 Shield (+5 AC → ${a.ac+5}${a.total<a.ac+5?', '+tr('rxTurnsMiss'):''})`,uncanny:'🤸 Uncanny Dodge (½ dmg)'};
  box.innerHTML=`<b>⚡ ${esc(tr('rxTitle',g.name))}</b><div class="smd">${esc(tr('rxBody',a.an,a.total,a.ac))}</div>`;
  const row=document.createElement('div');row.className='cbBtns';box.append(row);
  const done=use=>{box.remove();send({k:'rxa',qid:a.qid,use});if(use)rxSpend(g,use)};
  a.opts.forEach(k=>{const b=document.createElement('button');b.className='primary';b.textContent=tt[k];b.onclick=()=>done(k);row.append(b)});
  const n=document.createElement('button');n.textContent=tr('rxNo');n.onclick=()=>done(null);row.append(n);
  const bar=document.createElement('i');bar.className='rxT';box.append(bar);document.body.append(box);try{beep&&beep()}catch(e){}
  setTimeout(()=>box.isConnected&&box.remove(),29500);
}
function rxSpend(g,use){
  if(S.combat&&S.combat.started)econSet(g,{r:0});
  if(use==='shield'){const i=g.sheet.info,l=lowSlot(i,1);if(l){i.slots.used[l-1]++;send({k:'sp',id:g.id,p:{info:i}})}addFx(g.id,{c:'custom',n:'Shield',ac:5,r:1,u:'start'});send({k:'sys',text:tr('rxShieldLog',g.name)})}
  if(use==='uncanny')send({k:'sys',text:tr('rxUncannyLog',g.name)});
}
/* po obrażeniach: Hellish Rebuke */
function rebukeCheck(g,attId,real){
  if(!(real>0)||!iCtl(g)||!knows(g,'hellish-rebuke')||!rxAvail(g)||!lowSlot(g.sheet.info,1)||g.sheet.hp<=0)return;const att=tokById(attId);if(!att)return;
  const box=document.createElement('div');box.className='rxBox';box.innerHTML=`<b>🔥 ${esc(tr('rebukeQ',g.name,att.name))}</b>`;
  const row=document.createElement('div');row.className='cbBtns';box.append(row);
  const y=document.createElement('button');y.className='primary';y.textContent='Hellish Rebuke';y.onclick=()=>{box.remove();if(S.combat&&S.combat.started)econSet(g,{r:0});
    selectToken(g);activateSpell(getSpell('hellish-rebuke'));setTimeout(()=>{try{addTarget(att);acceptTargets()}catch(e){}},80)};
  const n=document.createElement('button');n.textContent=tr('rxNo');n.onclick=()=>box.remove();row.append(y,n);document.body.append(box);setTimeout(()=>box.isConnected&&box.remove(),30000);
}
/* --- atak okazyjny --- */
function meleeReach(t){if(!t.sheet)return 0;const ops=strikeOpts(t).filter(o=>o.kind==='atk'&&o.melee&&!o.custom&&!(o.name===tr('unarmed')&&strikeOpts(t).some(x=>x.w)));return ops.length?Math.max(...ops.map(o=>o.reach||5)):5}
const partySide=t=>!!(t&&(isPc(t)||(t.sheet&&t.sheet.summoner)||(t.owner&&!t.hid)));
const hostile=(a,b)=>partySide(a)!==partySide(b);
function oaCheck(t,prev){
  const c=S.combat;if(!c||!c.started||!t.sheet)return;if(econOf(t).dis)return;
  const was={x:t.x,y:t.y};
  S.tokens.forEach(h=>{if(h===t||!h.sheet||!hostile(h,t)||h.hid&&!isHost||cflags(h).inc||(h.sheet.dead||(h.sheet.death&&h.sheet.death.dead))||!rxAvail(h)||!iCtl(h))return;
    const r=meleeReach(h),d0=tokDist(h,Object.assign({},t,prev)),d1=tokDist(h,t);
    if(d0<=r&&d1>r)oaPrompt(h,t,prev)});
}
function oaPrompt(h,t,prev){
  const box=document.createElement('div');box.className='rxBox';box.innerHTML=`<b>⚔ ${esc(tr('oaTitle'))}</b><div class="smd">${esc(tr('oaBody',h.name,t.name))}</div>`;
  const row=document.createElement('div');row.className='cbBtns';box.append(row);
  const y=document.createElement('button');y.className='primary';y.textContent=tr('oaYes');
  y.onclick=()=>{box.remove();const op=strikeOpts(h).find(o=>o.kind==='atk'&&o.melee&&!o.custom);if(!op)return;startStrike(h,op);K.uses='reaction';K.oa=1;strikePick(t);stRender()};
  const n=document.createElement('button');n.textContent=tr('rxNo');n.onclick=()=>box.remove();row.append(y,n);document.body.append(box);setTimeout(()=>box.isConnected&&box.remove(),20000);
}
/* --- akcje sieciowe --- */
const _apply7=apply;
apply=function(a){
  let prev=null;if(a.k==='move'&&!a.forced){const t=tokById(a.id);if(t)prev={x:t.x,y:t.y}}
  if(a.k==='wh'){if(a.from===me||a.to===me||isHost)say(`<b>🤫 ${esc(a.from)} → ${esc(a.to==='DM'?tr('toDm'):a.to)}:</b> ${esc(a.text)}`,'wh');
    if(isHost)conns.filter(c=>c.__name&&c.__name===a.to&&c.__name!==a.from).forEach(c=>c.send({t:'act',a}));return}
  if(a.k==='rxq'){if(iCtl(tokById(a.tid)||{}))rxPrompt(a);return}
  if(a.k==='rxa'){if(rxWait[a.qid])rxWait[a.qid](a.use);document.querySelectorAll('.rxBox').forEach(b=>{});return}
  if(a.k==='roll'&&a.hid){if(isHost)say(tr('rollLog',esc(a.who),esc(a.expr)+' 🙈',a.rolls.join(', '),a.total),'roll');else say(esc(tr('dmRollsHidden',a.who)),'sys');return}
  _apply7(a);
  if(prev)oaCheck(tokById(a.id),prev);
  if(a.k==='atk')(a.res||[]).forEach(x=>{const g=tokById(x.id);if(g&&x.parts&&x.parts.length)rebukeCheck(g,a.aid,x.parts.reduce((s,p)=>s+p[0],0))});
};
/* --- odpoczynek całej drużyny --- */
const partyToks=()=>S.tokens.filter(t=>isPc(t)&&!(t.sheet.death&&t.sheet.death.dead));
function partyRest(kind){const ps=partyToks();if(!ps.length)return say(tr('noParty'),'sys');if(!confirm(tr(kind==='long'?'partyLongQ':'partyShortQ',ps.map(t=>t.name).join(', '))))return;
  ps.forEach(t=>kind==='long'?longRestTok(t):shortRestTok(t));send({k:'sys',text:tr(kind==='long'?'partyLongLog':'partyShortLog')})}
/* --- eksport / import jednej postaci --- */
function exportChar(t){const o={format:'dndmates-char',v:1,token:{name:t.name,color:t.color,img:t.img||null,sheet:Object.assign({},t.sheet,{econ:null,fx:[],conc:null,death:null,dead:false})}};
  const b=new Blob([JSON.stringify(o,null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(t.name||'character').replace(/[^\w\-ąćęłńóśźż ]/gi,'_')+'.dndchar.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function importChar(file){
  try{const o=JSON.parse(await file.text());if(o.format!=='dndmates-char'||!o.token||!o.token.sheet)throw 0;const s=o.token.sheet;
    if(typeof s.hp!=='number'||typeof s.maxHp!=='number')throw 0;
    const g=S.grid,cx=Math.round(((stage.clientWidth/2-V.x)/V.z)/g)*g,cy=Math.round(((stage.clientHeight/2-V.y)/V.z)/g)*g;
    const t={id:uid(),name:String(o.token.name||'?').slice(0,60),color:o.token.color||'#7aa7ff',img:typeof o.token.img==='string'&&o.token.img.startsWith('data:image/')?o.token.img:null,x:Math.max(0,cx),y:Math.max(0,cy),owner:isHost?null:me,sheet:s};
    send({k:'add',t,defs:defsFor(s.spells||[])});say(tr('charImported',esc(t.name)),'sys')}
  catch(e){say(tr('charBad'),'sys')}
}
function tableUi(){
  whUi();hidUi();
  if(!$('#fChar')){const l=document.createElement('label');l.className='btn';l.innerHTML=`<span id="lChar"></span><input id="fChar" type="file" accept=".json" hidden>`;$('#bNewPc').after(l);
    $('#fChar').onchange=e=>{const f=e.target.files[0];if(f)importChar(f);e.target.value=''}}
  $('#lChar').textContent=tr('charImport');
}
setTimeout(tableUi,0);
const _al7=applyLang;applyLang=function(){_al7();try{tableUi()}catch(e){}};
const _r7=render;render=function(){_r7();try{whUi()}catch(e){}};
const _smView7=smView;
smView=function(){_smView7();try{const t=smTok(),h=Q('.pgHead');if(!t||!h)return;let b=Q('#pgExp');if(!b){b=sdoc.createElement('button');b.id='pgExp';b.className='pgExpB';h.append(b)}b.textContent='⬇ '+tr('charExport');b.onclick=()=>exportChar(smTok())}catch(e){console.error(e)}};
/* panel MG: drużyna */
const _dmRefresh7=dmRefresh;
dmRefresh=function(){_dmRefresh7();const p=$('#dmPanel');if(!p||p.classList.contains('off')||!isHost||p.querySelector('#dmParty'))return;
  const sec=document.createElement('div');sec.id='dmParty';sec.innerHTML=`<h4>${esc(tr('partyH'))}</h4><div class="cbBtns"><button id="pShort">☕ ${esc(tr('partyShort'))}</button><button id="pLong">🌙 ${esc(tr('partyLong'))}</button></div>`;
  p.querySelector('.cbHead').after(sec);sec.querySelector('#pShort').onclick=()=>partyRest('short');sec.querySelector('#pLong').onclick=()=>partyRest('long');
  if(typeof partyExtra==='function')partyExtra(sec)};
addI18n({toAll:'Everyone',toDm:'DM',whHint:'Send to (or type /w Name message)',hidOn:'Your rolls are hidden from players (click to show)',hidOff:'Your rolls are visible (click to hide them)',dmRollsHidden:'{0} rolls dice in secret…',
  rxTitle:'{0} is hit — use a Reaction?',rxBody:'{0}: attack total {1} vs AC {2}',rxTurnsMiss:'turns it into a miss',rxNo:'No',rxWaiting:'waiting for {0}’s reaction…',rxShieldLog:'{0} casts Shield (+5 AC until the start of its turn).',rxUncannyLog:'{0} uses Uncanny Dodge — damage halved.',
  rebukeQ:'{0} was damaged by {1}. Cast Hellish Rebuke as a Reaction?',oaTitle:'Opportunity Attack',oaBody:'{1} leaves the reach of {0}. Attack with the Reaction?',oaYes:'Attack',
  partyH:'Party',partyShort:'Short rest (all)',partyLong:'Long rest (all)',partyShortQ:'Short rest for: {0}?',partyLongQ:'Long rest for: {0}?',partyShortLog:'The party takes a Short Rest.',partyLongLog:'The party takes a Long Rest.',noParty:'No player characters on the map.',
  charImport:'Import character file',charExport:'Export',charImported:'Character imported: {0}.',charBad:'That file is not a GoblinVTT character.'},
 {toAll:'Wszyscy',toDm:'MG',whHint:'Do kogo (albo wpisz /w Imię wiadomość)',hidOn:'Twoje rzuty są ukryte przed graczami (kliknij, by pokazać)',hidOff:'Twoje rzuty są widoczne (kliknij, by je ukryć)',dmRollsHidden:'{0} rzuca kośćmi w tajemnicy…',
  rxTitle:'{0} zostaje trafiony — użyć Reakcji?',rxBody:'{0}: wynik ataku {1} vs KP {2}',rxTurnsMiss:'zamienia trafienie w pudło',rxNo:'Nie',rxWaiting:'czekam na reakcję: {0}…',rxShieldLog:'{0} rzuca Shield (+5 KP do początku swojej tury).',rxUncannyLog:'{0} używa Uncanny Dodge — obrażenia o połowę.',
  rebukeQ:'{0} oberwał od {1}. Rzucić Hellish Rebuke jako Reakcję?',oaTitle:'Atak okazyjny',oaBody:'{1} wychodzi z zasięgu {0}. Zaatakować w Reakcji?',oaYes:'Atakuj',
  partyH:'Drużyna',partyShort:'Krótki odpoczynek (wszyscy)',partyLong:'Długi odpoczynek (wszyscy)',partyShortQ:'Krótki odpoczynek dla: {0}?',partyLongQ:'Długi odpoczynek dla: {0}?',partyShortLog:'Drużyna odbywa krótki odpoczynek.',partyLongLog:'Drużyna odbywa długi odpoczynek.',noParty:'Brak postaci graczy na mapie.',
  charImport:'Wczytaj plik postaci',charExport:'Eksport',charImported:'Wczytano postać: {0}.',charBad:'To nie jest plik postaci GoblinVTT.'});
