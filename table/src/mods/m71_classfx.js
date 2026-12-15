
/* ================= m71: cechy klas — premie do obrażeń, Cunning Strike, Relentless Rage, Sorcerous Restoration ================= */
const cfoOf=i=>(i&&i.cfo)||{};
const CF_DEF={cl7:'strike',dsT:'radiant',dr7:'potent',psT:'fire',aff:'fire',hunt:'colossus'};
const cfo=(i,k)=>cfoOf(i)[k]||CF_DEF[k];
const CF_ELEM=['acid','cold','fire','lightning','poison'],CF_PRIMAL=['cold','fire','lightning','thunder'];
/* czy czar należy do listy danej klasy (księga postaci albo lista klas czaru) */
function cfInList(i,cls,sp){const b=(i&&i.book)||{},k=Object.keys(b).find(c=>new RegExp(cls,'i').test(c));
  if(k)return[...(b[k].c||[]),...(b[k].p||[])].includes(sp.id)||(sp.classes||[]).some(c=>new RegExp(cls,'i').test(c))&&!Object.keys(b).some(c=>c!==k&&[...(b[c].c||[]),...(b[c].p||[])].includes(sp.id));
  return(sp.classes||[]).some(c=>new RegExp(cls,'i').test(c))}
const cfAb=(i,k)=>abMod(((i&&i.abilities)||{})[k]||10);

/* ---------- 1. trafienie bronią: Divine Strike, Primal Strike, Colossus Slayer, Radiant Strikes ---------- */
function cfHits(t,o,g){const i=infoOf(t);if(!i||!o||o.kind!=='atk')return[];const out=[],L=c=>clsLv(i,c),wpn=!!o.w,ws=!!(t.sheet&&t.sheet.ws);
  const used=k=>!!(t.sheet.econ&&t.sheet.econ['cf_'+k]);
  if(L('cleric')>=7&&cfo(i,'cl7')==='strike'&&wpn)out.push({k:'ds',name:'Divine Strike',n:L('cleric')>=14?2:1,s:8,types:['radiant','necrotic'],type:cfo(i,'dsT'),once:1,used:used('ds')});
  if(L('druid')>=7&&cfo(i,'dr7')==='strike'&&(wpn||ws))out.push({k:'ps',name:'Primal Strike',n:L('druid')>=15?2:1,s:8,types:CF_PRIMAL,type:cfo(i,'psT'),once:1,used:used('ps')});
  if(L('ranger')>=3&&/hunter/i.test(subOf(i))&&cfo(i,'hunt')==='colossus'&&wpn&&g&&g.sheet&&g.sheet.hp<g.sheet.maxHp)out.push({k:'cs',name:'Colossus Slayer',n:1,s:8,type:null,once:1,used:used('cs')});
  if(L('paladin')>=11&&o.melee&&(wpn||o.unarmed))out.push({k:'rs',name:'Radiant Strikes',n:1,s:8,type:'radiant',auto:1});
  return out}
{const _sr=stRender;stRender=function(){_sr.apply(this,arguments);try{const p=$('#stPanel');if(!K||!p||p.hidden||K.opt.kind!=='atk')return;const t=K.att,g=tokById(K.tg[0]);
  const L=cfHits(t,K.opt,g);if(!L.length)return;let opts=p.querySelector('.stOpts');if(!opts){opts=hE('div',{className:'stOpts'});p.insertBefore(opts,p.querySelector('.stBtns'))}
  K.cf=K.cf||{};K.cfT=K.cfT||{};
  L.forEach(e=>{if(e.auto){opts.append(hE('small',{textContent:`✨ ${e.name}: +${e.n}d${e.s} ${dmgName(e.type)}`}));return}
    if(K.cf[e.k]==null)K.cf[e.k]=!e.used;const l=hE('label',{title:tr('cfOnce')});const c=hE('input',{type:'checkbox'});c.checked=!!K.cf[e.k];c.onchange=()=>K.cf[e.k]=c.checked;
    l.append(c,document.createTextNode(` ✨ ${e.name} +${e.n}d${e.s}${e.used?' ('+tr('usedThisTurn')+')':''}`));
    if(e.types){const s=wzSel(e.types.map(x=>[x,dmgName(x)]),K.cfT[e.k]||e.type,v=>K.cfT[e.k]=v);s.style.marginLeft='4px';l.append(s)}
    opts.append(l)})}catch(e){console.error(e)}}}
{const _se=stExtraParts;stExtraParts=function(g){const ex=_se(g);try{const t=K.att,o=K.opt,ty=(o.parts[0]||{}).type||'bludgeoning';K.__cfUsed=[];
  cfHits(t,o,g).forEach(e=>{if(!e.auto&&!(K.cf&&K.cf[e.k]))return;ex.push({n:e.n,s:e.s,f:0,type:(K.cfT&&K.cfT[e.k])||e.type||ty});if(e.once)K.__cfUsed.push(e.k)});
  /* Cunning Strike: zapamiętaj wybrane efekty (Sneak Attack jest już pomniejszony) */
  K.__csPend=K.sneak&&K.cs&&K.cs.filter(Boolean).length?K.cs.filter(Boolean):null}catch(e){console.error(e)}return ex}}
{const _ah=afterHit;afterHit=function(t,g,o,abm){const u=K&&K.__cfUsed,cs=K&&K.__csPend;if(K){K.__cfUsed=null;K.__csPend=null;K.cs=null}_ah(t,g,o,abm);
  try{if(u&&u.length&&S.combat&&S.combat.started){const p={};u.forEach(k=>p['cf_'+k]=1);setTimeout(()=>econSet(t,p),40)}
    if(u&&u.length)send({k:'sys',text:tr('cfLog',t.name,u.map(k=>({ds:'Divine Strike',ps:'Primal Strike',cs:'Colossus Slayer'})[k]).join(', '),g.name)});
    if(cs)setTimeout(()=>csApply(t,g,cs),90)}catch(e){console.error(e)}}}

/* ---------- 2. czary: Potent Spellcasting, Empowered Evocation, Elemental Affinity, Agonizing Blast ---------- */
function cfSpellBonus(i,sp){if(!i||!sp||!hasDmg(sp)||sp.heal)return[];const L=c=>clsLv(i,c),o=[];
  if(sp.level===0&&L('cleric')>=7&&cfo(i,'cl7')==='potent'&&cfInList(i,'cleric',sp))o.push(['Potent Spellcasting',cfAb(i,'wis')]);
  if(sp.level===0&&L('druid')>=7&&cfo(i,'dr7')==='potent'&&cfInList(i,'druid',sp))o.push(['Potent Spellcasting',cfAb(i,'wis')]);
  if(!sp.rays&&L('wizard')>=10&&/evo[ck]/i.test(subOf(i))&&/evocation/i.test(sp.school||'')&&cfInList(i,'wizard',sp))o.push(['Empowered Evocation',cfAb(i,'int')]);
  if(!sp.rays&&L('sorcerer')>=6&&/dracon/i.test(subOf(i))&&(sp.type===cfo(i,'aff')||(sp.damage||[]).some(d=>d&&d.type===cfo(i,'aff'))))o.push(['Elemental Affinity',cfAb(i,'cha')]);
  if(sp.id==='eldritch-blast'&&L('warlock')&&(i.invocations||[]).includes('agonizing-blast'))o.push(['Agonizing Blast',cfAb(i,'cha')]);
  return o.filter(x=>x[1]>0)}
{const _cp=castParts;castParts=function(sp,slot){const r=_cp(sp,slot);try{if(!r.length)return r;const b=cfSpellBonus(casterInfo(),sp);if(b.length)r.push(String(b.reduce((a,x)=>a+x[1],0)))}catch(e){}return r}}
/* ten sam dodatek w tabeli akcji na karcie (podgląd obrażeń) */
if(typeof upDice==='function'){const _ud=upDice;upDice=function(sp,slot,info){const r=_ud.apply(this,arguments);try{const b=cfSpellBonus(info,sp);if(b.length&&r&&r.dice){const n=b.reduce((a,x)=>a+x[1],0),d0=r.dice;r.dice=d0+'+'+n;r.txt=r.txt.replace(d0,r.dice)}}catch(e){}return r}}

/* ---------- 3. Hunter's Mark: Foe Slayer (k10) i Precise Hunter (przewaga) ---------- */
{const _mf=makeFx;makeFx=function(o){try{if(o&&/Hunter/.test(o.n||'')&&o.dm==='1d6'){const s=tokById(o.src),i=infoOf(s);if(i&&clsLv(i,'ranger')>=20)o=Object.assign({},o,{dm:'1d10'})}}catch(e){}return _mf(o)}}
{const _am=atkModeOf;atkModeOf=function(att,tgt,o){let m=_am(att,tgt,o);try{const i=infoOf(att);if(i&&tgt&&clsLv(i,'ranger')>=17&&fxOf(tgt).some(f=>/Hunter/.test(f.n||'')&&f.src===att.id))m=m==='d'?'n':'a'}catch(e){}return m}}

/* ---------- 4. Cunning Strike (Rogue 5+, dwa efekty od 11., Devious Strikes od 14.) ---------- */
const CS_OPTS=[['poison',1,5],['trip',1,5],['withdraw',1,5],['daze',2,14],['knock',6,14],['obscure',3,14]];
const csCost=k=>(CS_OPTS.find(x=>x[0]===k)||[0,0])[1];
{const _si=sneakInfo;sneakInfo=function(){const r=_si.apply(this,arguments);try{if(r&&K&&K.cs){const c=K.cs.filter(Boolean).reduce((a,k)=>a+csCost(k),0);r.full=r.n;r.n=Math.max(0,r.n-c)}}catch(e){}return r}}
{const _sr=stRender;stRender=function(){_sr.apply(this,arguments);try{const p=$('#stPanel');if(!K||!p||p.hidden||!K.sneak)return;const i=infoOf(K.att),lv=i?clsLv(i,'rogue'):0;if(lv<5)return;
  const sn=sneakInfo();if(!sn)return;const full=sn.full||sn.n;let opts=p.querySelector('.stOpts');if(!opts)return;K.cs=K.cs||[];
  const mk=n=>{const cur=K.cs[n]||'',other=K.cs[1-n]||'';const avail=CS_OPTS.filter(([k,c,l])=>lv>=l&&k!==other&&(k===cur||c<=full-(other?csCost(other):0)));
    const s=wzSel([['',tr('csNone')],...avail.map(([k,c])=>[k,`${tr('cs_'+k)} (−${c}d6)`])],cur,v=>{K.cs[n]=v;stRender()});s.style.marginLeft='4px';return s};
  const l=hE('label',{title:tr('csT')},document.createTextNode('🗡 Cunning Strike'),mk(0));if(lv>=11)l.append(mk(1));opts.append(l)}catch(e){console.error(e)}}}
function csApply(t,g,list){const i=infoOf(t);if(!i||!g)return;const dc=8+cfAb(i,'dex')+(i.prof||2);
  list.forEach(k=>{const sv=(ab,fail)=>{const r=rollSaveFor(g,ab,dc);send({k:'sys',text:tr('cstLog',t.name,tr('cs_'+k),g.name,ab.toUpperCase(),dc,r.txt+' '+(r.pass?'✓':'✗'))});if(!r.pass)fail()};
    switch(k){
      case'poison':sv('con',()=>addFx(g.id,{c:'poisoned',src:t.id,r:10,es:{ab:'con',dc}}));break;
      case'trip':if(sizeOf(g)<=3)sv('dex',()=>addFx(g.id,{c:'prone',src:t.id}));else send({k:'sys',text:tr('csBig',g.name)});break;
      case'withdraw':addFx(t.id,{c:'custom',n:'Withdraw',u:'end',note:tr('csWithdrawN',Math.floor(speedOf(t)/2))});send({k:'sys',text:tr('csLogW',t.name,Math.floor(speedOf(t)/2))});break;
      case'daze':sv('con',()=>addFx(g.id,{c:'custom',n:'Dazed',u:'end',note:tr('csDazeN')}));break;
      case'knock':sv('con',()=>addFx(g.id,{c:'unconscious',n:'Knocked Out',r:10,es:{ab:'con',dc},note:tr('csKnockN')}));break;
      case'obscure':sv('dex',()=>addFx(g.id,{c:'blinded',src:t.id,u:'end'}));break}})}

/* ---------- 5. Relentless Rage (Barbarian 11+) ---------- */
RULE_OPTS.rrage={modes:['ask','auto','off'],def:'ask'};
try{RULE_GROUPS[1][1].splice(RULE_GROUPS[1][1].indexOf('relentless')+1,0,'rrage');RULE_PRESETS.auto.rrage='auto';RULE_PRESETS.ask.rrage='ask';RULE_PRESETS.light.rrage='auto'}catch(e){}
function rrUse(t){const i=infoOf(t);if(!i||t.sheet.hp!==0)return;const n=i.rrN||0,dc=10+5*n,r=rollSaveFor(t,'con',dc),ii=Object.assign({},t.sheet.info,{rrN:n+1});
  if(r.pass){const hp=2*clsLv(i,'barbarian');send({k:'sp',id:t.id,p:{hp,info:ii,death:null,dead:false,fx:fxOf(t).filter(f=>!f.dy&&f.c!=='unconscious')}})}
  else send({k:'sp',id:t.id,p:{info:ii}});
  send({k:'sys',text:tr('rrLog',t.name,dc,r.txt+' '+(r.pass?'✓':'✗'),r.pass?2*clsLv(i,'barbarian'):0)})}
{const _dd=dealDmg;dealDmg=function(t,amt,type,o){const s=t&&t.sheet,old=s?s.hp:0;const real=_dd.apply(this,arguments);
  try{const i=infoOf(t);if(isHost&&i&&old>0&&s.hp===0&&clsLv(i,'barbarian')>=11&&cflags(t).rage&&real-old<s.maxHp&&rm('rrage')!=='off'){
    const go=()=>{if(t.sheet.hp===0&&!(t.sheet.dead))rrUse(t)};
    if(rm('rrage')==='auto')setTimeout(go,120);
    else setTimeout(()=>{if(t.sheet.hp!==0)return;chAsk(null,t,{title:'🔥 '+tr('relT',t.name),body:tr('rrB',10+5*(i.rrN||0)),btns:[['rr','🔥 Relentless Rage']]},u=>{if(u==='rr')go()})},120)}}catch(e){console.error(e)}
  return real}}

/* ---------- 6. odpoczynek: Relentless Rage DC, Sorcerous Restoration (Sorcerer 5+) ---------- */
{const _ri=restInfo;restInfo=function(info,kind){const was=info&&info.resUsed&&info.resUsed.sp||0;const r=_ri.apply(this,arguments);try{if(!info)return r;info.rrN=0;
  if(kind==='long')info.sorcRest=0;
  else{const sl=clsLv(info,'sorcerer');if(sl>=5&&!info.sorcRest&&was>0){const back=Math.min(was,Math.floor(sl/2));info.resUsed=info.resUsed||{};info.resUsed.sp=was-back;info.sorcRest=1;info.__srBack=back}}}catch(e){}return r}}
{const _srt=shortRestTok;shortRestTok=function(t){_srt.apply(this,arguments);try{const i=infoOf(t);if(i&&i.__srBack){send({k:'sys',text:tr('srLog',t.name,i.__srBack)});delete i.__srBack}}catch(e){}}}

/* ---------- 7. karta: opcje cech klas ---------- */
{const _sv=smView;smView=function(){_sv();try{cfCard()}catch(e){console.error(e)}}}
function cfCard(){const i=smInfo,fe=Q('#pgFeat');if(!i||!fe)return;const old=Q('#pgCfo');if(old)old.remove();const L=c=>clsLv(i,c),E=wzEl;
  const rows=[];const set=(k,v)=>{i.cfo=Object.assign({},i.cfo||{},{[k]:v});smTouch();smView()};
  const sel=(label,k,opts)=>rows.push(E('label',{className:'smRow'},E('span',{textContent:label+' '}),wzSel(opts,cfo(i,k),v=>set(k,v))));
  if(L('cleric')>=7){sel('Blessed Strikes:','cl7',[['strike','Divine Strike'],['potent','Potent Spellcasting']]);if(cfo(i,'cl7')==='strike')sel('Divine Strike:','dsT',[['radiant',dmgName('radiant')],['necrotic',dmgName('necrotic')]])}
  if(L('druid')>=7){sel('Elemental Fury:','dr7',[['potent','Potent Spellcasting'],['strike','Primal Strike']]);if(cfo(i,'dr7')==='strike')sel('Primal Strike:','psT',CF_PRIMAL.map(x=>[x,dmgName(x)]))}
  if(L('sorcerer')>=6&&/dracon/i.test(subOf(i)))sel('Elemental Affinity:','aff',CF_ELEM.map(x=>[x,dmgName(x)]));
  if(L('ranger')>=3&&/hunter/i.test(subOf(i)))sel('Hunter’s Prey:','hunt',[['colossus','Colossus Slayer'],['horde','Horde Breaker']]);
  if(!rows.length)return;const sec=E('section',{id:'pgCfo',className:'pgCard'},E('h3',{textContent:'⚔ '+tr('cfoH')}),E('div',{className:'smd',textContent:tr('cfoHint')}),...rows);
  const a=Q('#pgLang')||Q('#pgFc');if(a)a.after(sec);else fe.prepend(sec)}


addI18n({cfOnce:'Once per turn',cfLog:'✨ {0}: {1} on {2}.',cfoH:'Class feature options',cfoHint:'Choices that change the automatic bonuses (attack panel and spell damage).',
  csNone:'—',csT:'Spend Sneak Attack dice on an effect (applied after the damage).',cs_poison:'Poison',cs_trip:'Trip',cs_withdraw:'Withdraw',cs_daze:'Daze',cs_knock:'Knock Out',cs_obscure:'Obscure',
  cstLog:'🗡 {0}: Cunning Strike ({1}) → {2} {3} DC {4}: {5}',csLogW:'🗡 {0}: Withdraw — may move up to {1} ft without provoking Opportunity Attacks.',csBig:'{0} is too large to trip.',
  csWithdrawN:'Move up to {0} ft without provoking Opportunity Attacks.',csDazeN:'On its next turn it can do only one of: move, Action, Bonus Action.',csKnockN:'Unconscious for 1 minute or until it takes damage.',
  rn_rrage:'Relentless Rage',rd_rrage:'Barbarian 11+: at 0 HP while raging, CON save (DC 10, +5 per use) to return with HP = 2 × Barbarian level.',
  rrB:'Relentless Rage: Constitution save DC {0}. On a success, HP = 2 × Barbarian level.',rrLog:'🔥 {0}: Relentless Rage — CON DC {1}: {2} → {3} HP',srLog:'✨ {0}: Sorcerous Restoration — regains {1} Sorcery Points.'},
 {cfOnce:'Raz na turę',cfLog:'✨ {0}: {1} na {2}.',cfoH:'Opcje cech klas',cfoHint:'Wybory, od których zależą automatyczne premie (panel ataku i obrażenia czarów).',
  csNone:'—',csT:'Wydaj kości Sneak Attack na efekt (działa po zadaniu obrażeń).',cs_poison:'Zatrucie',cs_trip:'Podcięcie',cs_withdraw:'Odskok',cs_daze:'Oszołomienie',cs_knock:'Nokaut',cs_obscure:'Oślepienie',
  cstLog:'🗡 {0}: Cunning Strike ({1}) → {2} {3} DC {4}: {5}',csLogW:'🗡 {0}: Odskok — może przejść do {1} ft bez prowokowania ataków okazyjnych.',csBig:'{0} jest za duży, żeby go podciąć.',
  csWithdrawN:'Ruch do {0} ft bez prowokowania ataków okazyjnych.',csDazeN:'W następnej turze może zrobić tylko jedno: ruch, akcję albo akcję dodatkową.',csKnockN:'Nieprzytomny przez minutę albo do otrzymania obrażeń.',
  rn_rrage:'Relentless Rage',rd_rrage:'Barbarzyńca 11+: przy 0 PW w szale rzut na KON (DC 10, +5 za każde użycie); sukces = PW równe 2 × poziom barbarzyńcy.',
  rrB:'Relentless Rage: rzut na Kondycję DC {0}. Sukces = PW równe 2 × poziom barbarzyńcy.',rrLog:'🔥 {0}: Relentless Rage — KON DC {1}: {2} → {3} PW',srLog:'✨ {0}: Sorcerous Restoration — odzyskuje {1} punkty czarów.'});
