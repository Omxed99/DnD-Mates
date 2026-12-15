/* ================= v13: Multiattack, czary potworów, Legendary Resistance, legowisko, ładunki, amunicja magiczna, zaskoczenie, Ready ================= */
/* ---------- 43. Multiattack ---------- */
function multiPlan(t){
  const mon=t.sheet&&t.sheet.mon;if(!mon)return null;const ma=(mon.actions||[]).find(a=>/^Multiattack/i.test(a));if(!ma)return null;
  const ops=monStrikeOpts(t).filter(o=>o.kind==='atk'),byName=n=>ops.find(o=>o.name.toLowerCase()===n.toLowerCase())||ops.find(o=>n.toLowerCase().includes(o.name.toLowerCase()));
  const plan=[];const re=/\b(one|two|three|four|five|six|\d+)\s+([A-Z][\w'’ -]*?)\s+attacks?\b/g;let m;
  while((m=re.exec(ma))){const n=NUMW[m[1].toLowerCase()]||+m[1]||1,o=byName(m[2]);if(o)for(let i=0;i<n;i++)plan.push(o)}
  if(!plan.length){const c=/makes\s+(one|two|three|four|five|six|\d+)\s+attacks?/i.exec(ma);const n=c?(NUMW[c[1].toLowerCase()]||+c[1]):2;const using=/using\s+([^.]+?)\s+in any combination/i.exec(ma);
    let first=ops[0];if(using){const nm=using[1].split(/\s+(?:or|and)\s+|,\s*/)[0];first=byName(nm)||first}if(first)for(let i=0;i<n;i++)plan.push(first)}
  return plan.length?{plan,text:ma,alts:ops}:null;
}
const _sm18=strikeMenu;
strikeMenu=function(t){_sm18(t);const mp=multiPlan(t),list=$('#tkPick .tpList');if(!mp||!list)return;const b=document.createElement('button');b.className='multiB';
  const cnt={};mp.plan.forEach(o=>cnt[o.name]=(cnt[o.name]||0)+1);b.innerHTML=`<b>⚔ Multiattack</b> <small>${esc(Object.entries(cnt).map(([n,c])=>c+'× '+n).join(' + '))}</small>`;b.title=mp.text;
  b.onclick=()=>{$('#tkPick').remove();const q=mp.plan.map(o=>JSON.parse(JSON.stringify(o)));startStrike(t,q.shift());K.seq=q;K.seqN=mp.plan.length;K.seqAlts=mp.alts;stRender()};list.prepend(b)};
const _str18=stRender;
stRender=function(){_str18();if(!K||!K.seqN)return;const p=$('#stPanel');if(!p)return;const h=p.querySelector('.stHead b');if(h)h.textContent+=`  (${K.seqN-K.seq.length}/${K.seqN})`;
  if(K.seqAlts&&K.seqAlts.length>1&&!K.busy){const l=document.createElement('label');l.className='stOpts';l.textContent=tr('thisAttack')+' ';const s=document.createElement('select');K.seqAlts.forEach((o,i)=>s.append(new Option(o.name,String(i))));
    s.value=String(Math.max(0,K.seqAlts.findIndex(o=>o.name===K.opt.name)));s.onchange=()=>{const tg=K.tg,seq=K.seq,n=K.seqN,al=K.seqAlts,md=K.mode;K.opt=JSON.parse(JSON.stringify(al[+s.value]));K.rid={};(K.opt.riders||[]).forEach((r,i)=>K.rid[i]=!r.opt);drawStrikeRange();stRender()};l.append(s);p.insertBefore(l,p.querySelector('.stBtns'))}};
const _ss18=strikeSend;
strikeSend=function(t,res,dice,extra){_ss18(t,res,dice,extra);const k=K;if(k&&k.seq&&k.seq.length){const nx=k.seq.shift();setTimeout(()=>{if(K!==k)return;K.opt=nx;K.rid={};(nx.riders||[]).forEach((r,i)=>K.rid[i]=!r.opt);K.sneak=null;drawStrikeRange();stRender()},400)}
  else if(k&&k.seqN&&!k.seq.length){k.seqN=0;send({k:'sys',text:tr('multiDone',t.name)})}};
/* ---------- 44. czary potworów i Legendary Resistance ---------- */
function monSc(mon){
  if(!mon)return null;if(mon.__sc!==undefined)return mon.__sc;const sc=(mon.actions||[]).concat(mon.bonusActions||[]).find(a=>/^Spellcasting/i.test(a));if(!sc){mon.__sc=null;return null}
  const o={dc:+((/save DC (\d+)/i.exec(sc)||[])[1]||13),atk:+((/([+-]\d+) to hit with spell/i.exec(sc)||[])[1]||NaN),ab:((/using (\w+) as the spellcasting/i.exec(sc)||[])[1]||'').slice(0,3).toLowerCase(),uses:{},lvl:{}};
  const parts=sc.split(/(At Will:|\d+\/Day(?: Each)?:)/i);let cur=null;
  parts.forEach(p=>{const h=/^(\d+)\/Day/i.exec(p);if(/^At Will:/i.test(p)){cur=0;return}if(h){cur=+h[1];return}if(cur==null)return;
    p.split(/,\s*/).forEach(nm=>{const lv=/\(level (\d+) version\)/i.exec(nm),n=nm.replace(/\(.*?\)/g,'').trim().toLowerCase();if(!n)return;const s=(CAT.spells||[]).find(x=>x.name.toLowerCase()===n);if(!s)return;if(cur)o.uses[s.id]=cur;if(lv)o.lvl[s.id]=+lv[1]})});
  if(isNaN(o.atk))o.atk=o.dc-8;mon.__sc=o;return o;
}
const _ici18=initCastInputs;
initCastInputs=function(){_ici18();try{const t=selected,mon=t&&t.sheet&&t.sheet.mon,sc=monSc(mon);if(!sc||!castSpell)return;$('#cbDc').value=sc.dc;$('#cbAtk').value=sc.atk;
  if(sc.lvl[castSpell.id])castSlot=sc.lvl[castSpell.id];const u=sc.uses[castSpell.id];if(u){const used=(mon.su||{})[castSpell.id]||0;if(used>=u)say(tr('monSpellOut',esc(t.name),esc(castSpell.name)),'sys')}}catch(e){console.error(e)}};
const _ap18=apply;
apply=function(a){_ap18(a);if(a.k==='cast'&&isHost&&a.cid){const t=tokById(a.cid),mon=t&&t.sheet&&t.sheet.mon,sc=monSc(mon);if(sc&&sc.uses[a.sid])monPatch(t,m=>{m.su=m.su||{};m.su[a.sid]=(m.su[a.sid]||0)+1;delete m.__sc})}};
/* HUD: liczniki dziennych czarów potwora */
const _hx18=hudExtra;
hudExtra=function(){_hx18();const t=selected,mon=t&&t.sheet&&t.sheet.mon,sc=monSc(mon);if(!sc)return;document.querySelectorAll('#hud button').forEach(b=>{const s=(t.sheet.spells||[]).map(getSpell).find(x=>x&&x.name===b.textContent.replace(/ \(.*\)$/,''));if(!s)return;
  const u=sc.uses[s.id];if(u){const left=u-((mon.su||{})[s.id]||0);b.textContent=`${s.name} (${left}/${u})`;b.classList.toggle('dim',left<=0)}else if(sc.lvl[s.id])b.title=`level ${sc.lvl[s.id]}`})};
function lrMax(mon){const t=(mon&&mon.traits||[]).find(x=>/^Legendary Resistance/i.test(x));if(!t)return 0;const m=/\((\d+)\/Day(?:, or (\d+)\/Day in Lair)?/i.exec(t);return m?(mon.inLair&&m[2]?+m[2]:+m[1]):0}
const lrLeft=t=>{const m=t&&t.sheet&&t.sheet.mon;return m?Math.max(0,lrMax(m)-(m.lru||0)):0};
function lrAsk(att,g,cb){const qid=uid();rxWait[qid]=a=>{delete rxWait[qid];cb(a==='lr')};send({k:'rxq',qid,tid:g.id,aid:att?att.id:g.id,an:att?att.name:'',opts:['lr'],lr:lrLeft(g)});setTimeout(()=>{if(rxWait[qid])send({k:'rxa',qid,use:null})},30000)}
const _rxp18=rxPrompt;
rxPrompt=function(a){if(!(a.opts||[]).includes('lr'))return _rxp18(a);const g=tokById(a.tid);if(!g)return;const box=document.createElement('div');box.className='rxBox';
  box.innerHTML=`<b>👑 ${esc(tr('lrQ',g.name))}</b><div class="smd">${esc(tr('lrBody',a.lr,lrMax(g.sheet.mon)))}</div>`;const row=document.createElement('div');row.className='cbBtns';box.append(row);
  const y=document.createElement('button');y.className='primary';y.textContent=tr('lrUse');y.onclick=()=>{box.remove();monPatch(g,m=>{m.lru=(m.lru||0)+1});send({k:'sys',text:tr('lrLog',g.name)});send({k:'rxa',qid:a.qid,use:'lr'})};
  const n=document.createElement('button');n.textContent=tr('rxNo');n.onclick=()=>{box.remove();send({k:'rxa',qid:a.qid,use:null})};row.append(y,n);document.body.append(box)};
/* LR przy rzutach obronnych czarów */
const _sr18=startRoll;
startRoll=function(manual){if(!cast||cast.stage!=='pre'||cast.busy||cast.lrDone||!cast.saves||!Object.keys(cast.saves).length)return _sr18(manual);
  const asks=Object.entries(cast.saves).filter(([id,s])=>!s.pass&&lrLeft(tokById(id))>0).map(([id])=>tokById(id));if(!asks.length){cast.lrDone=true;return _sr18(manual)}
  cast.busy=true;const c0=cast;let i=0;const next=()=>{if(cast!==c0)return;if(i>=asks.length){cast.busy=false;cast.lrDone=true;renderCast();return _sr18(manual)}const g=asks[i++];lrAsk(selected,g,u=>{if(u&&cast.saves[g.id]){cast.saves[g.id].pass=true;cast.saves[g.id].lr=1}renderCast();next()})};next()};
/* LR przy rzutach z panelu ataku (oddech, rzuty potworów) */
const _ss18b=strikeSend;
strikeSend=function(t,res,dice,extra){const fails=res.filter(x=>x.t==='s'&&!x.pass&&lrLeft(tokById(x.id))>0);if(!fails.length||!K)return _ss18b(t,res,dice,extra);const o=K.opt;let i=0;
  const next=()=>{if(i>=fails.length)return _ss18b(t,res,dice,extra);const x=fails[i++];lrAsk(t,tokById(x.id),u=>{if(u){x.pass=true;x.out='pass';x.lr=1;x.parts=o.half?x.parts.map(p=>[Math.floor(p[0]/2),p[1]]):[]}next()})};next()};
/* licznik LR na karcie potwora, reset przy długim odpoczynku / nowym dniu */
const _ms18=monSheet;
monSheet=function(t){_ms18(t);const mon=t.sheet.mon,mx=lrMax(mon);if(!mx)return;const ac=Q('#pgActions');if(!ac)return;const E=wzEl,row=E('div',{className:'pips'});row.append(E('b',{textContent:'Legendary Resistance',style:'width:auto;margin-right:6px'}));
  for(let i=0;i<mx;i++){const sp=i<(mon.lru||0),b=E('button',{textContent:sp?'○':'●',className:sp?'used':''});b.onclick=()=>monPatch(t,m=>{m.lru=Math.max(0,Math.min(mx,(m.lru||0)+(sp?-1:1)))});row.append(b)}
  const lair=E('label',{className:'fpChk'});const c=E('input',{type:'checkbox',checked:!!mon.inLair});c.onchange=()=>monPatch(t,m=>{m.inLair=c.checked});lair.append(c,sdoc.createTextNode(' '+tr('inLair')));
  const sec=E('section',{className:'pgCard'},E('h3',{textContent:'👑 Legendary'}),row,lair);ac.prepend(sec)};
/* ---------- 45. akcje legowiska (inicjatywa 20) ---------- */
function addLair(){const n=(prompt(tr('lairNameQ'),tr('lairDef'))||'').trim();if(!n)return;const txt=prompt(tr('lairActsQ'),'')||'';
  const acts=txt.split(/\s*\|\s*|\n/).filter(Boolean).map((x,i)=>/\.\s/.test(x)?x:`Lair Action ${i+1}. ${x}`);
  const t={id:uid(),name:n,color:'#6a4a8a',x:0,y:0,hid:true,sheet:{hp:1,maxHp:1,ac:0,resist:[],vulnerable:[],immune:[],spells:[],lair:1,mon:{name:n,cr:'0',actions:acts,bonusActions:[],reactions:[],legendary:[],traits:['Lair. Acts on initiative count 20 (losing ties).'],stats:{}}}};
  send({k:'add',t});setTimeout(()=>{if(S.combat){const c=S.combat,cur=c.started&&c.l[c.t]?c.l[c.t].id:null,l=cbSorted(c.l.concat([{id:t.id,i:19.999}]));cbSend(Object.assign({},c,{l,t:cur?Math.max(0,l.findIndex(x=>x.id===cur)):c.t}))}},150)}
const _cbInit18=cbInit;cbInit=function(t){if(t&&t.sheet&&t.sheet.lair)return 19.999;if(t&&fxOf(t).some(f=>f.surprised)){const a=_cbInit18(t),b=_cbInit18(t);return Math.min(a,b)}return _cbInit18(t)};
const _mr18=meleeReach;meleeReach=function(t){return t&&t.sheet&&t.sheet.lair?-1:_mr18(t)};
const _cbr18=cbRender;
cbRender=function(){_cbr18();try{const cp=$('#cbPanel');if(!isHost||!cp||!S.combat||cp.querySelector('#cbLair'))return;const bar=document.createElement('div');bar.className='cbBtns';bar.id='cbLair';
  bar.innerHTML=`<button id="cbAddLair">🏰 ${esc(tr('lairAdd'))}</button>${S.combat.started?'':`<button id="cbSurF">😱 ${esc(tr('surFoes'))}</button><button id="cbSurP">😱 ${esc(tr('surParty'))}</button>`}`;
  const list=cp.querySelector('.cbList');cp.insertBefore(bar,list);bar.querySelector('#cbAddLair').onclick=addLair;
  const sur=side=>{S.combat.l.forEach(x=>{const t=tokById(x.id);if(t&&!t.sheet.lair&&partySide(t)===side&&!fxOf(t).some(f=>f.surprised))addFx(t.id,{c:'custom',n:'Surprised',surprised:1,u:'start'})});send({k:'sys',text:tr(side?'surPartyLog':'surFoesLog')})};
  if(!S.combat.started){bar.querySelector('#cbSurF').onclick=()=>sur(false);bar.querySelector('#cbSurP').onclick=()=>sur(true)}
  cp.querySelectorAll('.cbRow').forEach(r=>{const nm=r.querySelector('.cbNm');const t=S.tokens.find(x=>nm&&nm.textContent.replace('👁 ','')===x.name);if(t&&fxOf(t).some(f=>f.surprised))nm.textContent='😱 '+nm.textContent})}catch(e){console.error(e)}};
/* legowisko nie daje PD ani łupów */
/* ---------- 48. Ready ---------- */
const _abr18=actBarRender;
actBarRender=function(){_abr18();try{const ab=$('#actBar'),t=actTarget();if(!ab||ab.hidden||!t||!canCtl(t))return;const e=econOf(t),rd=fxOf(t).find(f=>f.ready);
  const B=(txt,fn,title)=>{const b=document.createElement('button');b.className='abBtn';b.innerHTML=txt;b.title=title||'';b.onclick=fn;ab.append(b)};
  if(!rd)B('⏳ Ready',()=>{const trig=prompt(tr('readyQ'),'');if(trig===null)return;econSet(t,{a:0});addFx(t.id,{c:'custom',n:'Ready: '+(trig||'?'),ready:1,trig,u:'start'});send({k:'sys',text:tr('readyLog',t.name,trig||'?')})},tr('readyD'));
  else B('⚡ '+tr('readyGo'),()=>{if(!e.r&&!confirm(tr('noReactQ')))return;removeFx(t.id,rd.id);econSet(t,{r:0});send({k:'sys',text:tr('readyFire',t.name,rd.trig||'')});strikeMenu(t);setTimeout(()=>{if(K)K.uses='free'},50)},rd.trig)}catch(er){console.error(er)}};
/* ---------- 46. ładunki przedmiotów ---------- */
const CHARGES={'wand-of-magic-missiles':{max:7,regain:'1d6+1',spell:'magic-missile',perLvl:1,base:1},'wand-of-web':{max:7,regain:'1d6+1',spell:'web',dc:15,cost:1},'wand-of-fireballs':{max:7,regain:'1d6+1',spell:'fireball',dc:15,perLvl:1,base:3},
  'wand-of-lightning-bolts':{max:7,regain:'1d6+1',spell:'lightning-bolt',dc:15,perLvl:1,base:3},'staff-of-healing':{max:10,regain:'1d6+4',spell:'cure-wounds',perLvl:1,base:1},'staff-of-the-magi':{max:50,regain:'4d6+2'},
  'necklace-of-fireballs':{max:6,spell:'fireball',dc:15,cost:1},'javelin-of-lightning':{max:1,regain:'1'},'ring-of-evasion':{max:3,regain:'1d3'},'ring-of-spell-storing':{max:5}};
function chargeOf(it){const c=CHARGES[it.ref];if(!c&&!it.chMax)return null;return{max:it.chMax||c.max,cur:it.ch==null?(it.chMax||c.max):it.ch,c:c||{}}}
function rollExpr(e){const m=/^(\d+)d(\d+)([+-]\d+)?$/.exec(String(e));if(!m)return+e||0;let s=m[3]?+m[3]:0;for(let i=0;i<+m[1];i++)s+=rnd(+m[2]);return s}
function useCharges(t,it,n){const ch=chargeOf(it);if(!ch||ch.cur<n){say(tr('noCharges',esc(it.name)),'sys');return false}it.ch=ch.cur-n;return true}
function wandCast(t,it,fromSheet){const ch=chargeOf(it),c=ch&&ch.c;if(!c||!c.spell)return;const def=getSpell(c.spell);if(!def)return say(tr('compNone'),'sys');
  let lvl=c.base||def.level,cost=c.cost||1;if(c.perLvl){const mx=Math.min(ch.cur,c.base?ch.cur:9);const q=prompt(tr('chargesQ',ch.cur),'1');if(q===null)return;cost=Math.max(1,Math.min(mx,+q||1));lvl=(c.base||def.level)+cost-1}
  if(!useCharges(t,it,cost))return;if(fromSheet)smCommit();else send({k:'sp',id:t.id,p:{info:t.sheet.info}});
  selectToken(t);if(castSpell===def)activateSpell(def);activateSpell(def);setTimeout(()=>{try{const s=$('#cbSlot');if(s&&[...s.options].some(o=>o.value==='f')){s.value='f';s.dispatchEvent(new Event('change'))}castSlot=lvl;if(c.dc)$('#cbDc').value=c.dc;renderCast()}catch(e){}},120);
  send({k:'sys',text:tr('wandLog',t.name,it.name,cost,it.ch)})}
/* zakładka ekwipunku: pasek ładunków i przycisk użycia */
const _ri18=renderItems;
renderItems=function(){_ri18.apply(this,arguments);try{const t=smTok(),info=smInfo;if(!t||!info)return;QA('.pgItem').forEach((det,idx)=>{const it=info.items[idx];if(!it)return;const ch=chargeOf(it);if(!ch)return;
  const row=wzEl('div',{className:'pgCharge'});row.append(wzEl('b',{textContent:tr('charges')+`: ${ch.cur}/${ch.max}`}));
  [['−',-1],['+',1]].forEach(([x,d])=>{const b=wzEl('button',{textContent:x});b.onclick=e=>{e.preventDefault();it.ch=Math.max(0,Math.min(ch.max,ch.cur+d));smTouch();smView()};row.append(b)});
  if(ch.c.spell){const u=wzEl('button',{className:'pgUse',textContent:'✨ '+tr('useWand')});u.onclick=e=>{e.preventDefault();wandCast(smTok(),it,true)};row.append(u)}
  if(ch.c.regain)row.append(wzEl('small',{className:'smd',textContent:tr('regainNote',ch.c.regain)}));det.append(row)})}catch(e){console.error(e)}};
const _lr18=longRestTok;longRestTok=function(t){const i=t.sheet&&t.sheet.info;if(i&&i.items){const log=[];i.items.forEach(it=>{const ch=chargeOf(it);if(ch&&ch.c.regain&&ch.cur<ch.max){const r=rollExpr(ch.c.regain);it.ch=Math.min(ch.max,ch.cur+r);log.push(`${it.name} +${r}`)}});if(log.length)send({k:'sys',text:tr('rechargeLog',t.name,log.join(', '))})}
  if(t.sheet&&t.sheet.mon&&t.sheet.mon.lru)monPatch(t,m=>{m.lru=0;m.su={}});return _lr18(t)};
/* ---------- 47. amunicja magiczna ---------- */
const AMMO_FOR=w=>/longbow|shortbow/i.test(w.name)?'arrow':/crossbow/i.test(w.name)?'bolt':/sling/i.test(w.name)?'bullet':/blowgun/i.test(w.name)?'needle':null;
['arrow','bolt','bullet','needle'].forEach(k=>{const N={arrow:'Arrows',bolt:'Bolts',bullet:'Sling Bullets',needle:'Blowgun Needles'}[k];[1,2,3].forEach(n=>MAGIC_ITEMS.push(MI(`ammo-${k}-plus${n}`,`+${n} ${N}`,'gear',['uncommon','rare','very rare'][n-1],{ammo:k,bonus:n,qty:20,weight:0,desc:`+${n} to attack and damage rolls with this ammunition. Spent pieces are tracked; recover half after the fight.`})))});_allItems=null;
const ammoList=(i,w)=>{const k=AMMO_FOR(w);return k?(i.items||[]).filter(x=>x.ammo===k&&(+x.qty||0)>0):[]};
const _str18b=stRender;
stRender=function(){_str18b();if(!K||K.opt.kind!=='atk'||!K.opt.w||!K.opt.w.ranged||!isPc(K.att))return;const i=K.att.sheet.info,l=ammoList(i,K.opt.w);if(!l.length)return;const p=$('#stPanel');
  let box=p.querySelector('.stOpts');if(!box){box=document.createElement('div');box.className='stOpts';p.insertBefore(box,p.querySelector('.stBtns'))}const lab=document.createElement('label');lab.textContent='🏹 '+tr('ammoL')+' ';
  const s=document.createElement('select');s.append(new Option(tr('ammoPlain'),''));l.forEach(a=>s.append(new Option(`${a.name} (${a.qty})`,a.uid)));s.value=K.ammo||'';
  s.onchange=()=>{const prev=l.find(a=>a.uid===K.ammo),nx=l.find(a=>a.uid===s.value);const d=(nx?nx.bonus:0)-(prev?prev.bonus:0);K.opt.hit+=d;if(K.opt.parts[0])K.opt.parts[0].f+=d;K.ammo=s.value;stRender()};lab.append(s);box.append(lab)};
const _ss18c=strikeSend;
strikeSend=function(t,res,dice,extra){const k=K;if(k&&k.ammo){const i=t.sheet.info,a=(i.items||[]).find(x=>x.uid===k.ammo);if(a){a.qty=Math.max(0,(+a.qty||0)-1);i.ammoUsed=i.ammoUsed||{};i.ammoUsed[a.uid]=(i.ammoUsed[a.uid]||0)+1;send({k:'sp',id:t.id,p:{info:i}});if(!a.qty){k.ammo='';say(tr('ammoOut',esc(a.name)),'sys')}}}return _ss18c(t,res,dice,extra)};
const _cbEnd18=cbEnd;
cbEnd=function(){_cbEnd18();S.tokens.filter(t=>isPc(t)&&t.sheet.info.ammoUsed&&Object.keys(t.sheet.info.ammoUsed).length).forEach(t=>{const i=t.sheet.info,got=[];
  Object.entries(i.ammoUsed).forEach(([u,n])=>{const a=(i.items||[]).find(x=>x.uid===u);const r=Math.floor(n/2);if(a&&r){a.qty=(+a.qty||0)+r;got.push(`${a.name} +${r}`)}});i.ammoUsed={};send({k:'sp',id:t.id,p:{info:i}});if(got.length)send({k:'sys',text:tr('ammoBack',t.name,got.join(', '))})})};
/* legowisko i przywołańce poza PD i łupami */
const _sp18=spApply;spApply=function(a){(a.list||[{id:a.id,p:a.p}]).forEach(x=>{const t=tokById(x.id);if(t&&t.sheet&&t.sheet.lair)t.sheet.xpDone=1});_sp18(a)};
addI18n({thisAttack:'This attack:',multiDone:'{0} finishes its Multiattack.',monSpellOut:'{0} has used up its daily casts of {1}.',lrQ:'{0} failed a saving throw — use Legendary Resistance?',lrBody:'Uses left: {0}/{1}. The failure becomes a success.',lrUse:'Succeed instead',lrLog:'{0} uses Legendary Resistance and succeeds!',inLair:'In its lair (extra uses)',
  lairAdd:'Add lair actions',lairNameQ:'Name of the lair (shown in the initiative order):',lairDef:'Lair',lairActsQ:'Lair actions — separate them with “|” (you can edit them later on its sheet):',surFoes:'Foes surprised',surParty:'Party surprised',surFoesLog:'The foes are surprised (Disadvantage on Initiative).',surPartyLog:'The party is surprised (Disadvantage on Initiative).',
  readyD:'Use your Action now; choose a trigger and react to it later with your Reaction.',readyQ:'Trigger (e.g. “when the orc opens the door”):',readyLog:'{0} readies an action: {1}',readyGo:'Readied!',noReactQ:'No Reaction left this round. Act anyway?',readyFire:'{0} acts on the readied trigger: {1}',
  charges:'Charges',useWand:'Use',noCharges:'{0}: not enough charges.',chargesQ:'Charges to spend (available {0}):',wandLog:'{0} uses {1} ({2} charge(s), {3} left).',regainNote:'regains {0} at dawn (Long Rest)',rechargeLog:'{0}: items recharge — {1}.',
  ammoL:'Ammo',ammoPlain:'ordinary',ammoOut:'{0}: last piece used.',ammoBack:'{0} recovers ammunition: {1}.'},
 {thisAttack:'Ten atak:',multiDone:'{0} kończy Multiattack.',monSpellOut:'{0} wykorzystał dzienne użycia: {1}.',lrQ:'{0} oblał rzut obronny — użyć Legendary Resistance?',lrBody:'Pozostało: {0}/{1}. Porażka zmienia się w sukces.',lrUse:'Zamień w sukces',lrLog:'{0} używa Legendary Resistance i zdaje rzut!',inLair:'W swoim legowisku (więcej użyć)',
  lairAdd:'Dodaj akcje legowiska',lairNameQ:'Nazwa legowiska (widoczna w kolejce inicjatywy):',lairDef:'Legowisko',lairActsQ:'Akcje legowiska — oddziel je znakiem „|” (później można je edytować na jego karcie):',surFoes:'Wrogowie zaskoczeni',surParty:'Drużyna zaskoczona',surFoesLog:'Wrogowie są zaskoczeni (utrudnienie do inicjatywy).',surPartyLog:'Drużyna jest zaskoczona (utrudnienie do inicjatywy).',
  readyD:'Zużyj Akcję teraz; ustal wyzwalacz i zareaguj później Reakcją.',readyQ:'Wyzwalacz (np. „gdy ork otworzy drzwi”):',readyLog:'{0} przygotowuje akcję: {1}',readyGo:'Przygotowana!',noReactQ:'Brak Reakcji w tej rundzie. Działać mimo to?',readyFire:'{0} działa na przygotowany wyzwalacz: {1}',
  charges:'Ładunki',useWand:'Użyj',noCharges:'{0}: za mało ładunków.',chargesQ:'Ile ładunków wydać (dostępne {0}):',wandLog:'{0} używa {1} ({2} ład., zostało {3}).',regainNote:'odnawia {0} o świcie (długi odpoczynek)',rechargeLog:'{0}: przedmioty się ładują — {1}.',
  ammoL:'Amunicja',ammoPlain:'zwykła',ammoOut:'{0}: zużyto ostatnią sztukę.',ammoBack:'{0} odzyskuje amunicję: {1}.'});
