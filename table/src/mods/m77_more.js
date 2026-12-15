
/* ================= m77: Chromatic Orb (przeskoki), Reactive Strike (Polearm Master), Tactical Mind, Epic Boons ================= */
/* ---------- 1. Chromatic Orb: dublet na k8 → kula przeskakuje na cel w promieniu 30 ft (maks. tyle razy, ile wynosi poziom slotu) ---------- */
const hasDouble=dice=>{const s={};return(dice||[]).some(d=>d.s===8&&(s[effV(d)]=(s[effV(d)]||0)+1)>=2)};
{const _fc=finalizeCast;finalizeCast=function(){const c=cast,sp=castSpell,slot=castSlot,att=selected,atk=+(($('#cbAtk')||{}).value)||0;_fc.apply(this,arguments);
  try{if(!sp||sp.id!=='chromatic-orb'||!c||!c.entries||!att)return;const en=c.entries.find(e=>e.out!=='miss'&&hasDouble(e.dice));if(!en)return;
    setTimeout(()=>orbLeap({att,sp,slot,atk,type:sp.type,from:en.id,left:Math.max(1,slot||1),seen:c.entries.map(e=>e.id)}),900)}catch(e){console.error(e)}}}
function orbLeap(L){const from=tokById(L.from);if(!from||L.left<=0)return;
  const cand=S.tokens.filter(g=>g.sheet&&g!==L.att&&!L.seen.includes(g.id)&&!(g.hid&&!isHost)&&!(g.sheet.dead||(g.sheet.death&&g.sheet.death.dead))&&g.sheet.hp>0&&tokDist(from,g)<=30);
  const old=$('#orbLeap');if(old)old.remove();const box=hE('div',{id:'orbLeap',className:'rxBox'},hE('b',{textContent:'🔮 '+tr('orbH',from.name)}),hE('div',{className:'smd',textContent:cand.length?tr('orbB',L.left):tr('orbNone')}));
  const row=hE('div',{className:'cbBtns'});cand.forEach(g=>{const b=hE('button',{className:'primary',textContent:`${g.name} (${Math.round(tokDist(from,g))} ft)`});b.onclick=()=>{box.remove();orbRoll(L,g)};row.append(b)});
  const n=hE('button',{textContent:cand.length?tr('rxNo'):'OK'});n.onclick=()=>box.remove();row.append(n);box.append(row);document.body.append(box);setTimeout(()=>box.isConnected&&box.remove(),45000)}
function orbRoll(L,g){const t=L.att,mode=atkModeOf(t,g,{melee:false}),nd=mode==='n'?1:2;
  diceFx(Array.from({length:nd},()=>({s:20})),v=>(mode==='a'?Math.max(...v):mode==='d'?Math.min(...v):v[0])+L.atk,`${t.name}: Chromatic Orb → ${g.name}`,vals=>{
    const r=mode==='a'?Math.max(...vals):mode==='d'?Math.min(...vals):vals[0],ac=acOf(g),out=r===20?'crit':r===1?'miss':(r+L.atk>=ac?'hit':'miss');
    send({k:'roll',who:t.name,expr:`Chromatic Orb (${tr('orbLeapW')}) → ${g.name} AC ${ac}${mode==='n'?'':' ('+modeLbl(mode)+')'}`,rolls:vals,total:r+L.atk});
    const done=(dmg,dice)=>{send({k:'cast',caster:me,cid:t.id,from:L.from,leap:1,sid:L.sp.id,conc:false,spell:`${L.sp.name} (${tr('orbLeapW')})`,type:L.type,total:dmg,rolls:dice.map(d=>d.v),dice:dice.map(d=>[d.v,d.s]),
        ids:[g.id],per:out==='miss'?[]:[{id:g.id,dmg}],atk:[[g.id,r,L.atk,ac,out,out==='miss'?0:dmg,mode]],slot:L.slot,pick:null,geo:null});
      const nl=Object.assign({},L,{from:g.id,left:L.left-1,seen:[...L.seen,g.id]});if(out!=='miss'&&nl.left>0&&hasDouble(dice))setTimeout(()=>orbLeap(nl),900)};
    if(out==='miss'){done(0,[]);return}
    const pp=parseParts(out==='crit'?critParts(castParts(L.sp,L.slot)):castParts(L.sp,L.slot));
    diceFx(pp.specs,v=>v.reduce((a,b)=>a+b,0)+pp.flat,`Chromatic Orb → ${g.name}`,v=>{const dice=v.map((x,i)=>({v:x,s:pp.specs[i].s}));done(v.reduce((a,b)=>a+b,0)+pp.flat,dice)})})}
/* animacja przeskoku: pocisk leci od poprzedniego celu */
{const _ac=animCast;animCast=function(a){if(a&&a.leap&&a.from){const b=Object.assign({},a,{cid:a.from});return _ac(b)}return _ac(a)}}

/* ---------- 2. Polearm Master: Reactive Strike, gdy wróg wchodzi w zasięg broni drzewcowej ---------- */
function pamWeapon(h){const i=infoOf(h);if(!i||!hasFeat(h,'polearm-master'))return null;return(i.items||[]).find(w=>w.kind==='weapon'&&w.equipped&&(/quarterstaff|spear/i.test(w.name)||(w.props||[]).includes('heavy')&&(w.props||[]).includes('reach')))||null}
{const _oc=oaCheck;oaCheck=function(t,prev){const r0=_oc.apply(this,arguments);try{const c=S.combat;if(!c||!c.started||!t||!t.sheet||!prev)return r0;
  S.tokens.forEach(h=>{if(h===t||!h.sheet||!hostile(h,t)||!rxAvail(h)||!iCtl(h)||cflags(h).inc)return;const w=pamWeapon(h);if(!w)return;const reach=(w.props||[]).includes('reach')?10:5;
    const d0=tokDist(h,Object.assign({},t,prev)),d1=tokDist(h,t);if(d0>reach&&d1<=reach)pamPrompt(h,t,w)})}catch(e){console.error(e)}return r0}}
function pamPrompt(h,t,w){if($('#pamBox'))return;const box=hE('div',{id:'pamBox',className:'rxBox'},hE('b',{textContent:'⚔ Reactive Strike'}),hE('div',{className:'smd',textContent:tr('pamB',h.name,t.name,w.name)}));
  const row=hE('div',{className:'cbBtns'}),y=hE('button',{className:'primary',textContent:tr('oaYes')});
  y.onclick=()=>{box.remove();const op=strikeOpts(h).find(o=>o.kind==='atk'&&o.w===w&&!o.offUses)||strikeOpts(h).find(o=>o.kind==='atk'&&o.w===w);if(!op)return;startStrike(h,op);K.uses='reaction';K.oa=1;strikePick(t);stRender()};
  const n=hE('button',{textContent:tr('rxNo')});n.onclick=()=>box.remove();row.append(y,n);box.append(row);document.body.append(box);setTimeout(()=>box.isConnected&&box.remove(),20000)}

/* ---------- 3. Tactical Mind (Fighter 2+): po teście cechy można wydać Second Wind na +1d10 ---------- */
{const _pr=pgRoll;pgRoll=function(label,expr,mode,opt){try{const t=smTok(),i=t&&infoOf(t);if(opt&&opt.kind==='check'&&i&&clsLv(i,'fighter')>=2&&resIdLeft(t,'sw')>0){const prev=opt.after;
    opt=Object.assign({},opt,{after:tot=>{try{prev&&prev(tot)}finally{tmOffer(t,label,tot)}}})}}catch(e){}return _pr.call(this,label,expr,mode,opt)}}
function tmOffer(t,label,tot){const old=$('#tmBox');if(old)old.remove();const box=hE('div',{id:'tmBox',className:'rxBox'},hE('b',{textContent:'🧠 Tactical Mind'}),hE('div',{className:'smd',textContent:tr('tmB',t.name,label,tot,resIdLeft(t,'sw'))}));
  const row=hE('div',{className:'cbBtns'}),y=hE('button',{className:'primary',textContent:'+1d10'});
  y.onclick=()=>{row.innerHTML='';diceFx([{s:10}],v=>tot+v[0],`${t.name}: Tactical Mind`,v=>{const nt=tot+v[0];send({k:'roll',who:t.name,expr:`${label} + Tactical Mind 1d10`,rolls:v,total:nt});
    box.querySelector('.smd').textContent=tr('tmQ',nt);const ok=hE('button',{className:'primary',textContent:tr('tmOk')}),no=hE('button',{textContent:tr('tmFail')});
    ok.onclick=()=>{resIdSpend(t,'sw');send({k:'sys',text:tr('tmLog',t.name,nt)});box.remove()};no.onclick=()=>{send({k:'sys',text:tr('tmKeep',t.name)});box.remove()};row.append(ok,no)})};
  const n=hE('button',{textContent:tr('rxNo')});n.onclick=()=>box.remove();row.append(y,n);box.append(row);document.body.append(box);setTimeout(()=>box.isConnected&&box.remove(),30000)}

/* ---------- 4. Epic Boons ---------- */
const boon=(t,re)=>{const i=infoOf(t);return!!(i&&(i.feats||[]).some(f=>re.test(String(f))))};
{const _rd=resDefs;resDefs=function(info){const o=_rd(info);try{const has=re=>(info.feats||[]).some(f=>re.test(String(f))),add=(id,name,max,rest,d)=>{if(!o.some(x=>x.id===id))o.push({id,name,max,rest,d,act:'log'})};
  if(has(/boon-(of-)?fate/))add('bfate','Boon of Fate',1,'short',tr('bFateD'));
  if(has(/boon-(of-)?spell-recall/))add('brecall','Boon of Spell Recall',1,'long',tr('bRecallD'));
  if(has(/boon-(of-)?dimensional-travel/))add('bdim','Blink Steps',1,'short',tr('bDimD'));
  if(has(/boon-(of-)?(the-)?night-spirit/))add('bnight','Shadowy Form',1,'long',tr('bNightD'))}catch(e){}return o}}
/* Combat Prowess: pudło → trafienie, raz do początku następnej tury */
{const _ho=hiOffer;hiOffer=function(t,g,vals,mode,mod,o,cb){if(_ho.apply(this,arguments))return true;try{if(vals.cp||!g||!boon(t,/boon-(of-)?combat-prowess/))return false;
  if(S.combat&&S.combat.started&&t.sheet.econ&&t.sheet.econ.cp)return false;const r=mode==='a'?Math.max(...vals):mode==='d'?Math.min(...vals):vals[0],ac=acOf(g);
  if(r>=critMin(t,o)||(r!==1&&r+mod>=ac))return false;if(!confirm(tr('cpQ',t.name,r+mod,ac)))return false;
  const v=Math.max(2,Math.min(19,ac-mod)),v2=vals.map(()=>v);v2.cp=1;v2.hi=vals.hi;if(S.combat&&S.combat.started)econSet(t,{cp:1});send({k:'sys',text:tr('cpLog',t.name)});setTimeout(()=>cb(v2),10);return true}catch(e){return false}}}
/* Irresistible Offense: obrażenia obuchowe, kłute i cięte ignorują odporność (mechanizm ignoreResist z featów) */
{const _fl=fxList;fxList=function(info,type){const r=_fl(info,type);try{if(type==='ignoreResist'&&info&&(info.feats||[]).some(f=>/boon-(of-)?irresistible-offense/.test(String(f)))&&!r.some(e=>e&&e.boonIO))return r.concat([{type:'ignoreResist',dmg:['bludgeoning','piercing','slashing'],boonIO:1}])}catch(e){}return r}}
addI18n({orbH:'Chromatic Orb leaps from {0}!',orbB:'Doubles on the d8s. Pick a new target within 30 ft (leaps left: {0}). New attack and damage rolls.',orbNone:'Doubles on the d8s, but there is no other creature within 30 ft.',orbLeapW:'leap',
  pamB:'{1} enters the reach of {0} ({2}). Use your Reaction to attack?',tmB:'{0}: {1} = {2}. Failed? Spend Second Wind (left: {3}) to add 1d10.',tmQ:'New total: {0}. Did the check succeed?',tmOk:'Success — spend Second Wind',tmFail:'Still failed — keep it',
  tmLog:'🧠 {0}: Tactical Mind → {1} (Second Wind spent).',tmKeep:'🧠 {0}: Tactical Mind did not help — Second Wind is not spent.',
  bFateD:'When you or a creature within 60 ft makes a D20 Test, roll 2d4 and add or subtract it. Once per Initiative roll or Short/Long Rest.',bRecallD:'Cast a level 1–4 spell you have prepared without a spell slot.',bDimD:'After the Attack or Magic action, teleport up to 30 ft.',bNightD:'Bonus Action: become Invisible in Dim Light or Darkness.',
  cpQ:'{0} missed ({1} vs AC {2}). Use Boon of Combat Prowess to hit instead?',cpLog:'⚔ {0}: Combat Prowess — the miss becomes a hit.'},
 {orbH:'Chromatic Orb przeskakuje z {0}!',orbB:'Dublet na k8. Wybierz nowy cel w promieniu 30 ft (zostało przeskoków: {0}). Nowy rzut na trafienie i nowe obrażenia.',orbNone:'Dublet na k8, ale w promieniu 30 ft nie ma innej istoty.',orbLeapW:'przeskok',
  pamB:'{1} wchodzi w zasięg {0} ({2}). Użyć reakcji do ataku?',tmB:'{0}: {1} = {2}. Porażka? Wydaj Second Wind (zostało: {3}), by dodać 1d10.',tmQ:'Nowy wynik: {0}. Czy test się udał?',tmOk:'Udany — zużyj Second Wind',tmFail:'Dalej porażka — nie zużywaj',
  tmLog:'🧠 {0}: Tactical Mind → {1} (Second Wind zużyty).',tmKeep:'🧠 {0}: Tactical Mind nie pomógł — Second Wind nie przepada.',
  bFateD:'Gdy Ty lub istota do 60 ft wykonuje test k20, rzuć 2k4 i dodaj albo odejmij. Raz na rzut na inicjatywę albo odpoczynek.',bRecallD:'Rzuć przygotowany czar 1.–4. poziomu bez slotu.',bDimD:'Po akcji Atak albo Magia teleportuj się do 30 ft.',bNightD:'Akcja dodatkowa: niewidzialność w półmroku albo ciemności.',
  cpQ:'{0} pudłuje ({1} vs KP {2}). Użyć Boon of Combat Prowess i trafić?',cpLog:'⚔ {0}: Combat Prowess — pudło zamienia się w trafienie.'});
