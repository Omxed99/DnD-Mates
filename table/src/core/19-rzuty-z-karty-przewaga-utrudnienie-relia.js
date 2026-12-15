/* ---------- rzuty z karty: przewaga/utrudnienie, Reliable Talent, wynik w oknie karty ---------- */
let pgMode='',pgToastT=0;
const rnd=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return 1+a[0]%n};
function pgToast(msg){const el=Q('#pgToast');if(!el)return;el.textContent=msg;el.classList.add('on');clearTimeout(pgToastT);pgToastT=setTimeout(()=>el.classList.remove('on'),4500)}
function pgModeUi(){QA('#pgMode button').forEach(b=>b.classList.toggle('on',b.dataset.m===pgMode))}
function pgRoll(label,expr,mode,opt){
  const t=smTok(),m=/^(\d+)d(\d+)([+-]\d+)?$/.exec(expr.replace(/\s/g,''));if(!m)return;
  if(opt&&opt.kind&&t&&!mode)mode=rollModeOf(t,opt.kind,opt.ab);
  let n=+m[1];const sd=+m[2],mod=(m[3]?+m[3]:0)-(opt&&opt.kind&&t&&+m[2]===20?d20Pen(t):0),who=t?t.name:me,adv=!!mode&&n===1&&sd===20;if(adv)n=2;
  const fix=v=>opt&&opt.reliable&&sd===20&&v<10?10:v;
  const tot=vals=>(adv?(mode==='a'?Math.max(...vals.map(fix)):Math.min(...vals.map(fix))):sd===20&&n===1?fix(vals[0]):vals.reduce((a,b)=>a+b,0))+mod;
  const lbl=label+(adv?` (${tr(mode==='a'?'adv':'dis')})`:'');
  const fin=vals=>{if(sd===20)pgNat(opt,adv?(mode==='a'?Math.max(...vals):Math.min(...vals)):vals[0]);send({k:'roll',who,expr:`${lbl} ${expr}`,rolls:vals,total:tot(vals)});pgToast(`${who} · ${lbl}: ${expr} [${vals.join(', ')}] = ${tot(vals)}`);if(opt&&opt.after)opt.after(tot(vals))};
  pgMode='';pgModeUi();
  if(sdoc===document)diceFx(Array.from({length:n},()=>({s:sd})),tot,`${who}: ${lbl}`,fin);
  else fin(Array.from({length:n},()=>rnd(sd)));
}
const d20=m=>'1d20'+(m?sg(m):'');
function pgBtn(label,valTxt,expr,opt){const b=wzEl('button',{className:'pgRoll',title:tr('rollModeHint')});b.append(wzEl('b',{textContent:valTxt}));
  b.onclick=e=>{e.stopPropagation();pgRoll(label,expr,e.shiftKey?'a':(e.ctrlKey||e.metaKey||e.altKey)?'d':pgMode,opt)};return b}
function smTok(){return S.tokens.find(x=>x.id===smTokId)}
function pgTab(n){QA('.pgTabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===n));QA('.pgPane').forEach(p=>p.classList.toggle('on',p.dataset.pane===n))}
function smSpellIds(){
  const t=smTok(),ids=new Set();Object.values(smInfo.book||{}).forEach(b=>[...b.c,...b.p].forEach(id=>ids.add(id)));
  ((t&&t.sheet.spells)||[]).forEach(id=>ids.add(id));speciesSpellIds(smInfo).forEach(id=>ids.add(id));
  return[...ids].map(getSpell).filter(Boolean).sort((a,b)=>(a.level||0)-(b.level||0)||a.name.localeCompare(b.name));
}
function spellSrc(sp){const c=(smInfo.classes||[]).find(c=>(smInfo.book||{})[c.name]&&[...smInfo.book[c.name].c,...smInfo.book[c.name].p].includes(sp.id));
  if(c)return clsLabel(c.name);const s=smInfo.species&&spById(smInfo.species.id);return s?s.name:''}
function spellDice(sp){
  if(!sp.dice)return'';const tier=1+(smInfo.level>=5)+(smInfo.level>=11)+(smInfo.level>=17);
  if((sp.level||0)===0){if(sp.id==='eldritch-blast')return`${tier}×${sp.dice}`;const m=/^(\d+)d(\d+)(.*)$/.exec(sp.dice);if(m)return`${+m[1]*tier}d${m[2]}${m[3]}`}
  return sp.dice}
/* pasek postaci: DM widzi wszystkie żetony, gracz swoje postacie (albo wszystkie postacie graczy, jeśli nie ma własnych) */
function sheetTokens(){
  const pcs=S.tokens.filter(t=>t.sheet&&t.sheet.info&&(t.sheet.info.classes||[]).length);
  if(isHost)return{pcs,others:S.tokens.filter(t=>!pcs.includes(t))};
  const mine=S.tokens.filter(t=>t.owner===me);return{pcs:mine.length?mine:pcs,others:[]};
}
function renderChars(){
  const box=Q('#pgChars');if(!box)return;box.innerHTML='';const E=wzEl,{pcs,others}=sheetTokens();
  pcs.forEach(t=>{const s=t.sheet||{},pct=s.maxHp?Math.max(0,Math.min(100,100*s.hp/s.maxHp)):0,b=E('button',{className:'pgChar'+(t.id===smTokId?' on':'')});
    b.append(E('span',{className:'pgCav',textContent:t.name.slice(0,2).toUpperCase(),style:`background:${t.color||'#444'}`}),
      E('span',{className:'pgCtx'},E('b',{textContent:t.name}),E('small',{textContent:`HP ${s.hp??'—'}/${s.maxHp??'—'} · AC ${s.ac??'—'}`}),E('i',{className:'pgCbar'},E('i',{style:`width:${pct}%;background:${pct>50?'#5fbf7a':pct>20?'#e0b04a':'#d9534f'}`}))));
    b.onclick=()=>sheetSwitch(t);box.append(b)});
  if(others.length)box.append(wzSel([['',tr('otherTokens')],...others.map(t=>[t.id,t.name])],others.some(t=>t.id===smTokId)?smTokId:'',v=>{const t=S.tokens.find(x=>x.id===v);if(t)sheetSwitch(t)}));
  if(sdoc!==document)try{sdoc.title=`${(smTok()||{}).name||''} · GoblinVTT`}catch(e){}
}
function sheetSwitch(t){if(t.id===smTokId)return;smCommit();openSheetModal(t)}
function smView(){
  const info=smInfo,E=wzEl,t=smTok();if(!t||!info)return;
  info.skills=info.skills||{};info.items=info.items||[];
  renderChars();
  Q('#smName').textContent=t.name;
  const sp=info.species&&spById(info.species.id),bg=bgById(info.background);
  Q('#smSub').textContent=[sp?sp.name:info.race,info.cls,info.subclass,bg?bg.name:'',info.level?`${tr('level')} ${info.level}`:''].filter(Boolean).join(' · ');
  /* cechy */
  const ab=Q('#pgAbil');ab.innerHTML='';
  ABIL_KEYS.forEach(k=>{const m=abMod(info.abilities[k]||10)+(jackOfAll(info)?0:0),b=E('button',{className:'pgAb'+(info.spellAb===k?' sp':''),title:tr('rollModeHint')},E('small',{textContent:ABIL_PL[k]}),E('b',{textContent:sg(abMod(info.abilities[k]||10))}),E('span',{textContent:info.abilities[k]||10}));
    const jm=abMod(info.abilities[k]||10)+(jackOfAll(info)?Math.floor(info.prof/2):0)+(typeof itemChk==='function'?itemChk(info):0);
    b.onclick=e=>pgRoll(`${ABIL_PL[k]} ${tr('check')}`,d20(jm),e.shiftKey?'a':(e.ctrlKey||e.metaKey||e.altKey)?'d':pgMode,{kind:'check',ab:k});ab.append(b)});
  const fx=speciesFx(info),tier=1+(info.level>=5)+(info.level>=11)+(info.level>=17),arm=wornArmor(info);
  const slow=arm&&arm.str&&(info.abilities.str||10)<arm.str?10:0;
  const chips=[[tr('profBonus'),'+'+(info.prof||2)],[tr('walking'),`${(info.speed||30)-slow} ft`]];
  if(info.spellDc)chips.push([tr('spellDc'),info.spellDc],[tr('atk'),sg(info.spellAtk)]);
  const ch=Q('#smChips');ch.innerHTML='';chips.forEach(([k,v])=>ch.append(E('div',{className:'chip'},E('small',{textContent:k}),E('b',{textContent:v}))));
  Q('#pgInitV').textContent=sg(initMod(info));Q('#pgInit').onclick=e=>pgRoll(tr('init'),d20(initMod(info)),e.shiftKey?'a':(e.ctrlKey||e.metaKey||e.altKey)?'d':pgMode,{kind:'check',ab:'dex'});
  /* KP: automatyczne z pancerza, tarczy, obrony bez pancerza i przedmiotów */
  const notes=[];
  if(info.acAuto){const a=autoAc(info);Q('#smAc').value=a.ac;notes.push(a.parts.join(' + '))}
  Q('#pgAcAuto').hidden=!!info.acAuto;
  if(arm&&!armorTrained(info,arm.cat))notes.push('⚠ '+tr('notTrained'));
  const shd=wornShield(info);if(shd&&!armorTrained(info,'shield'))notes.push('⚠ '+tr('notTrained'));
  if(slow)notes.push('⚠ '+tr('strReq',arm.str));
  Q('#pgAcNote').textContent=notes.join(' · ');
  /* rzuty obronne */
  const sv=Q('#pgSaves');sv.innerHTML='';
  ABIL_KEYS.forEach(k=>{const v=info.saves?info.saves[k]:abMod(info.abilities[k]||10),pr=(info.saveProf||[]).includes(k);
    const r=pgBtn(`${ABIL_PL[k]} ${tr('save')}`,sg(v),d20(v),{kind:'save',ab:k});r.prepend(E('span',{className:'dot'+(pr?' p':'')}),E('span',{textContent:ABIL_PL[k]}));sv.append(r)});
  const ifx=itemFx(info);if(ifx.save)sv.append(E('div',{className:'smd',style:'grid-column:1/-1',textContent:`${tr('k_magic')}: +${ifx.save} ${tr('save')}`}));
  /* zmysły */
  const se=Q('#pgSenses');se.innerHTML='';
  [[tr('pPer'),10+skillMod(info,'perception')],[tr('pInv'),10+skillMod(info,'investigation')],[tr('pIns'),10+skillMod(info,'insight')]].forEach(([l,v])=>se.append(E('div',{className:'pgSense'},E('b',{textContent:v}),l)));
  const sz=[fx&&fx.size?`${tr('size')}: ${fx.size}`:'',info.darkvision?`${tr('darkvision')} ${info.darkvision} ft`:''].filter(Boolean).join(' · ');
  if(sz)se.append(E('div',{className:'smd',textContent:sz}));
  /* obrona */
  const groups={resist:[],vulnerable:[],immune:[]};Q('#smTypes').querySelectorAll('select').forEach(x=>{if(groups[x.value])groups[x.value].push(dmgName(x.dataset.type))});
  Q('#pgDef').innerHTML=[['resist','resist'],['vulnerable','vuln'],['immune','immune']].filter(([g])=>groups[g].length).map(([g,l])=>`<b>${esc(tr(l))}:</b> ${esc(groups[g].join(', '))}`).join('<br>')||esc(tr('noDefs'));
  /* umiejętności z biegłością i ekspertyzą */
  const sk=Q('#pgSkills');sk.innerHTML='';sk.append(skillBudgetEl(info));
  const rel=clsLv(info,'rogue')>=7;
  SKILLS.forEach(([k,n,a])=>{const p=skillProfLv(info,k),dot=E('button',{className:'dot'+(p===1?' p':p===2?' e':''),title:tr('profCycle')});
    dot.onclick=()=>{skillCycle(info,k);smTouch();smView()};
    const v=skillMod(info,k),nm=E('span',{textContent:n});
    if(k==='stealth'&&arm&&arm.stealth)nm.append(E('span',{className:'pgBadge bad',textContent:'D',title:tr('stealthDis')}));
    if(p===2)nm.append(E('span',{className:'pgBadge on',textContent:'E',title:tr('skExp')}));
    sk.append(E('div',{className:'pgSk'+(skillIsOption(info,k)||p?'':' dim')},dot,E('small',{textContent:ABIL_PL[a]}),nm,pgBtn(n,sg(v),d20(v),{reliable:rel&&p>0,kind:'check',ab:a})))});
  /* akcje: broń, czary, zdolności */
  const ac=Q('#pgActions');ac.innerHTML='';
  const tbl=E('table',{className:'pgTbl'});tbl.innerHTML=`<tr><th>${esc(tr('atkLine'))}</th><th>${esc(tr('range'))}</th><th>${esc(tr('colHit'))}</th><th>${esc(tr('damage'))}</th><th>${esc(tr('colNotes'))}</th></tr>`;
  const addRow=(name,sub,range,hit,dmg,notes)=>{const r=E('tr'),c1=E('td',{},name);c1.append(E('i',{textContent:sub}));
    r.append(c1,E('td',{textContent:range}),E('td',{},hit),E('td',{},dmg),E('td',{className:'smd',textContent:notes}));tbl.append(r)};
  const dmgCell=(label,dice,type)=>/^\d+d\d+([+-]\d+)?$/.test(dice)?pgBtn(label,`${dice} ${dmgName(type)}`,dice):E('span',{textContent:`${dice} ${dmgName(type)}`});
  info.items.filter(i=>i.kind==='weapon'&&i.equipped).forEach(w=>{const a=weaponAtk(info,w),nm=(w.bonus?`+${w.bonus} `:'')+w.name,mast=(info.mastery||[]).includes(w.ref||w.name)&&w.mastery;
    const pr=w.props||[],rng=w.range?`${w.range} ft`:pr.includes('reach')?'10 ft':'5 ft';
    addRow(nm,`${w.cat==='martial'?tr('martial'):tr('simple')}${wpnProf(info,w)?'':' · '+tr('noProfB')}`,rng,pgBtn(nm,sg(a.hit),d20(a.hit),{kind:'atk',wpn:1}),dmgCell(nm,a.dmg,w.dtype),
      [...pr.filter(x=>!(x==='versatile'&&a.vers)).map(cap1),a.vers?`${tr('versatile')} ${a.vers}`:'',mast?`${tr('mastery')}: ${cap1(w.mastery)}`:''].filter(Boolean).join(', '))});
  smSpellIds().filter(s=>s.dice&&(s.attack||s.save)).forEach(s=>{
    const dice=spellDice(s),hit=s.attack&&info.spellAtk!=null?pgBtn(`${s.name} (${tr('atk')})`,sg(info.spellAtk),d20(info.spellAtk),{kind:'atk'}):s.save?E('span',{textContent:`${ABIL_PL[s.save]} ${info.spellDc||'—'}`}):E('span',{textContent:'—'});
    addRow(s.name,`${s.level?`L${s.level}`:tr('cantrips')} · ${spellSrc(s)}`,s.rangeText||'',hit,dmgCell(`${s.name} (${dmgName(s.type)})`,dice,s.type),[(s.components||[]).join('/'),s.concentration?tr('conc'):''].filter(Boolean).join(' · '))});
  if(sp&&sp.id==='dragonborn'){const con=abMod(info.abilities.con||10),dc=8+con+info.prof,n=1+(info.level>=5)+(info.level>=11)+(info.level>=17),typ=(fx.resist[0]||'fire');
    addRow('Breath Weapon',sp.name,'15 ft cone / 30 ft line',E('span',{textContent:`DEX ${dc}`}),dmgCell(`Breath Weapon (${dmgName(typ)})`,`${n}d10`,typ),tr('pbUses'))}
  {const mk=clsLv(info,'monk'),s=abMod(info.abilities.str||10),dx=abMod(info.abilities.dex||10),m=mk?Math.max(s,dx):s,hit=m+info.prof,dm=mk?`1d${maDie(mk)}${m?sg(m):''}`:String(Math.max(0,1+s));
    addRow(tr('unarmed'),mk?'Martial Arts':tr('melee'),'5 ft',pgBtn(tr('unarmed'),sg(hit),d20(hit),{kind:'atk',wpn:1}),dmgCell(tr('unarmed'),dm,'bludgeoning'),'')}
  ac.append(tbl);
  /* czary wg poziomu ze slotami */
  const sl=Q('#pgSpells');sl.innerHTML='';const list=smSpellIds();
  if(info.spellDc)sl.append(E('div',{className:'pgChips'},...[[tr('spellAb'),ABIL_PL[info.spellAb]],[tr('spellDc'),info.spellDc],[tr('atk'),sg(info.spellAtk)],[tr('cantripDiceS'),'×'+tier]].map(([k,v])=>E('div',{className:'chip'},E('small',{textContent:k}),E('b',{textContent:v})))));
  if(!list.length)sl.append(E('div',{className:'smd',textContent:tr('spellsNone')}));
  [...new Set(list.map(s=>s.level||0))].forEach(L=>{
    const h=E('div',{className:'pgLvl'},E('h4',{textContent:L?tr('slotL',L):tr('cantrips')}));
    const pipRow=(max,used,set,lbl)=>{const pips=E('span',{className:'pips'});if(lbl)pips.append(E('b',{textContent:lbl}));
      for(let i=0;i<max;i++){const spent=i>=max-used,b=E('button',{textContent:spent?'○':'●',className:spent?'used':'',title:tr('pipHint')});b.onclick=()=>{set(Math.max(0,Math.min(max,used+(spent?-1:1))));smCommit();smView()};pips.append(b)}
      h.append(pips)};
    if(L&&info.slots&&info.slots.max[L-1])pipRow(info.slots.max[L-1],info.slots.used[L-1]||0,v=>info.slots.used[L-1]=v);
    if(L&&info.pact&&L===info.pact.level)pipRow(info.pact.max,info.pact.used||0,v=>info.pact.used=v,tr('pactShort'));
    sl.append(h);
    list.filter(s=>(s.level||0)===L).forEach(s=>sl.append(E('details',{className:'pgSpell'},E('summary',{},E('b',{textContent:s.name}),E('span',{textContent:[spellSrc(s),(s.castingTime||'').split(',')[0],s.rangeText,s.concentration?tr('conc'):'',(s.components||[]).join('/')].filter(Boolean).join(' · ')})),(typeof spFull==='function'?spFull(s):E('div',{textContent:(s.desc||'')+(s.higher?' '+s.higher:'')})))))});
  renderItems();
  /* cechy i zdolności */
  const fe=Q('#pgFeat');fe.innerHTML='';
  const card=(title,items)=>{if(!items.length)return;const c=E('section',{className:'pgCard'},E('h3',{textContent:title}));items.forEach(([n,d])=>c.append(E('details',{className:'pgSpell'},E('summary',{},E('b',{textContent:n})),E('div',{textContent:d}))));fe.append(c)};
  const cf=(info.classes||[]).map(c=>{const d=CD[c.name]||{};return[`${clsLabel(c.name)} ${c.level}${info.subclass&&c===info.classes[0]?` (${info.subclass})`:''}`,`d${d.die||8} ${tr('hitDie')} · ${tr('saveProf')}: ${(d.saves||[]).map(k=>ABIL_PL[k]).join(', ')}`+(d.ab?` · ${tr('spellAb')}: ${ABIL_PL[d.ab]}`:'')+` · ${tr('armorT')}: ${(CLASS_ARM[c.name]||[]).map(cap1).join(', ')||tr('none')} · ${tr('weaponsT')}: ${tr('wp_'+(CLASS_WPN[c.name]||'simple'))}`]});
  const sb=skillBudget(info);sb.exp.forEach(e=>cf.push([e.name,tr('expNote',e.n)]));
  if(jackOfAll(info))cf.push(['Jack of All Trades',tr('jack',Math.floor(info.prof/2))]);
  if(clsLv(info,'rogue')>=7)cf.push(['Reliable Talent',tr('reliable')]);
  const mm=masteryMax(info);if(mm)cf.push(['Weapon Mastery',tr('masteryCnt',(info.mastery||[]).length,mm)]);
  if(attuneMax(info)>3)cf.push(['Use Magic Device (Thief)',tr('thiefNote')]);
  if(draconic(info))cf.push(['Draconic Resilience','+1 HP per Sorcerer level; unarmored AC 10 + DEX + CHA.']);
  card(tr('classFeat'),cf);
  if(bg)card(`${tr('background')}: ${bg.name}`,[[tr('skillsH'),bg.skills.map(skName).join(', ')],[tr('tools'),bg.tool],[tr('originFeat'),`${(ftById(bg.feat)||{name:bg.feat}).name}${bg.featNote?` (${bg.featNote})`:''}`],[tr('abilities'),bg.ab.map(k=>ABIL_PL[k]).join(', ')]]);
  if(sp)card(`${tr('speciesTr')}: ${sp.name}`,sp.traits.map(x=>[x.name,x.text]));
  card(tr('feats'),(info.feats||[]).map(id=>{const f=ftById(id);return f?[`${f.name} (${f.category})`,f.desc]:[id,'']}));
}
/* ekwipunek */
const pgOpen=new Set();
function itemSummary(it,info){
  if(it.kind==='weapon'){const a=weaponAtk(info,it);return`${sg(a.hit)} · ${a.dmg} ${dmgName(it.dtype)}${a.vers?` (${a.vers})`:''}`}
  if(it.kind==='armor')return`AC ${it.base}${it.dexMax>=99?' + DEX':it.dexMax?` + DEX (max ${it.dexMax})`:''}${it.bonus?` +${it.bonus}`:''}`;
  if(it.kind==='shield')return`AC +${2+(+it.bonus||0)}`;
  if(it.heal)return`${tr('heal')} ${it.heal}`;
  const b=[];if(it.acBonus)b.push(`AC +${it.acBonus}`);if(it.saveBonus)b.push(`${tr('save')} +${it.saveBonus}`);if(it.spellAtk)b.push(`${tr('atk')} +${it.spellAtk}`);if(it.spellDc)b.push(`${tr('spellDc')} +${it.spellDc}`);
  return b.join(' · ')+(it.rarity?(b.length?' · ':'')+it.rarity:'');
}
function renderItems(){
  const box=Q('#pgItems');if(!box)return;box.innerHTML='';const info=smInfo,E=wzEl;info.items=info.items||[];info.coins=info.coins||{};
  const ch=()=>{smTouch();smView()};
  const am=attuneMax(info),att=info.items.filter(i=>i.attune&&i.attuned);
  const ac=E('section',{className:'pgCard'},E('h3',{textContent:`${tr('attune')} ${att.length}/${am}`}));
  ac.append(E('div',{className:'pgAttSlots'},...Array.from({length:Math.max(am,att.length)},(_,i)=>E('span',{className:'pgAtt'+(att[i]?' on':'')+(i>=am?' bad':''),textContent:att[i]?att[i].name:tr('emptySlot')}))));
  ac.append(E('div',{className:'smd',textContent:tr('attuneRule',am)+(am>3?' '+tr('thiefNote'):'')}));
  const coins=E('div',{className:'smRow'});['cp','sp','ep','gp','pp'].forEach(c=>{const i=E('input',{type:'number',min:0,value:info.coins[c]||0});i.onchange=()=>{info.coins[c]=Math.max(0,+i.value||0);ch()};coins.append(E('label',{},c.toUpperCase()+' ',i))});
  const w=itemWeight(info),cap=carryCap(info);
  const cc=E('section',{className:'pgCard'},E('h3',{textContent:tr('currency')}),coins,E('div',{className:'smd'+(w>cap?' bad':''),textContent:`${tr('weightL')}: ${+w.toFixed(2)} / ${cap} lb (${tr('capacity')})`}));
  const cat=itemCatalog(),sel=E('select');sel.append(new Option(tr('addItem'),''));
  ['weapon','armor','shield','gear','consumable','magic'].forEach(k=>{const g=E('optgroup',{label:tr('k_'+k)});cat.filter(i=>i.kind===k).forEach(i=>g.append(new Option(i.name,i.id)));if(g.children.length)sel.append(g)});
  sel.onchange=()=>{const b=cat.find(i=>i.id===sel.value);if(!b)return;const it=Object.assign(JSON.parse(JSON.stringify(b)),{uid:uid(),ref:b.id,qty:1,equipped:['weapon','armor','shield','magic'].includes(b.kind)&&!(b.kind==='armor'&&wornArmor(info))&&!(b.kind==='shield'&&wornShield(info)),attuned:false});
    delete it.id;info.items.push(it);if((it.kind==='armor'||it.kind==='shield'||+it.acBonus)&&info.acAuto==null)info.acAuto=true;ch()};
  const cust=E('button',{textContent:tr('customItem')});cust.onclick=()=>{const it={uid:uid(),name:tr('newItem'),kind:'magic',qty:1,weight:0,equipped:true,attune:false,attuned:false};info.items.push(it);pgOpen.add(it.uid);ch()};
  const mm=masteryMax(info);
  box.append(E('div',{className:'pgItemTop'},ac,cc),E('section',{className:'pgCard'},E('div',{className:'smRow'},sel,cust),mm?E('div',{className:'smd',textContent:tr('masteryCnt',(info.mastery||[]).length,mm)}):''));
  if(!info.items.length)box.append(E('div',{className:'smd',textContent:tr('noItems')}));
  info.items.forEach((it,idx)=>{
    const det=E('details',{className:'pgItem'+(itemActive(it)?' act':'')});det.open=pgOpen.has(it.uid);det.ontoggle=()=>{det.open?pgOpen.add(it.uid):pgOpen.delete(it.uid)};
    const eq=E('input',{type:'checkbox',checked:!!it.equipped,title:tr('equipped')});eq.onclick=e=>e.stopPropagation();
    eq.onchange=()=>{it.equipped=eq.checked;if(eq.checked&&(it.kind==='armor'||it.kind==='shield'))info.items.forEach(o=>{if(o!==it&&o.kind===it.kind)o.equipped=false});ch()};
    const badges=[];
    if(it.attune)badges.push(E('span',{className:'pgBadge'+(it.attuned?' on':''),textContent:it.attuned?tr('attuned'):tr('reqAttune')}));
    if((it.kind==='armor'||it.kind==='shield')&&!armorTrained(info,it.cat))badges.push(E('span',{className:'pgBadge bad',textContent:tr('untrainedB')}));
    if(it.kind==='weapon'&&!wpnProf(info,it))badges.push(E('span',{className:'pgBadge bad',textContent:tr('noProfB')}));
    if(it.attune&&it.attuneBy&&!attuneOk(info,it.attuneBy))badges.push(E('span',{className:'pgBadge bad',textContent:tr('attuneReq',it.attuneBy)}));
    det.append(E('summary',{},eq,E('b',{textContent:(it.bonus?`+${it.bonus} `:'')+it.name}),E('span',{className:'smd',textContent:itemSummary(it,info)}),...badges,E('span',{className:'pgQty',textContent:`×${it.qty??1} · ${+((it.weight||0)*(it.qty||0)).toFixed(2)} lb`})));
    const f=E('div',{className:'pgItemBody'});
    const fld=(l,el)=>E('label',{className:'fld'},E('span',{textContent:l}),el);
    const nIn=(key,min,max,step)=>{const i=E('input',{type:'number',min,max,step:step||1,value:it[key]||0});i.onchange=()=>{it[key]=Math.max(min,Math.min(max,+i.value||0));ch()};return i};
    const name=E('input',{value:it.name});name.onchange=()=>{it.name=name.value.slice(0,80)||it.name;ch()};
    const r1=E('div',{className:'smRow'},fld(tr('wzName'),name),fld(tr('qty'),nIn('qty',0,9999)),fld(tr('weightL')+' (lb)',nIn('weight',0,999,0.25)));
    if(['weapon','armor','shield'].includes(it.kind))r1.append(fld(tr('bonusL'),wzSel([['0','+0'],['1','+1'],['2','+2'],['3','+3']],String(it.bonus||0),v=>{it.bonus=+v;ch()})));
    f.append(r1);
    const ra=E('input',{type:'checkbox',checked:!!it.attune});ra.onchange=()=>{it.attune=ra.checked;if(!ra.checked)it.attuned=false;ch()};
    const r2=E('div',{className:'smRow'},E('label',{className:'smd'},ra,' '+tr('reqAttune')));
    if(it.attune){const full=att.length>=am&&!it.attuned&&!info.rulesOff,at=E('input',{type:'checkbox',checked:!!it.attuned,disabled:full});at.onchange=()=>{it.attuned=at.checked;ch()};
      const by=E('input',{value:it.attuneBy||'',placeholder:'e.g. Wizard, Spellcaster'});by.onchange=()=>{it.attuneBy=by.value.slice(0,60);ch()};
      r2.append(E('label',{className:'smd',title:full?tr('attuneFull'):''},at,' '+tr('attuned')+(full?` (${tr('attuneFull')})`:'')),fld(tr('attuneBy'),by))}
    f.append(r2);
    if(it.kind==='magic'||it.kind==='gear')f.append(E('div',{className:'smRow'},fld(tr('acB'),nIn('acBonus',0,5)),fld(tr('saveB'),nIn('saveBonus',0,5)),fld(tr('spAtkB'),nIn('spellAtk',0,5)),fld(tr('spDcB'),nIn('spellDc',0,5)),
      fld(tr('itemKind'),wzSel(['magic','gear'].map(k=>[k,tr('k_'+k)]),it.kind,v=>{it.kind=v;ch()}))));
    if(it.kind==='weapon'){f.append(E('div',{className:'smd',textContent:[it.cat==='martial'?tr('martial'):tr('simple'),...(it.props||[]).filter(x=>!(x==='versatile'&&it.vers)).map(cap1),it.range?`${tr('range')} ${it.range} ft`:'',it.vers?`${tr('versatile')} ${it.vers}`:''].filter(Boolean).join(' · ')}));
      if(it.mastery){const key=it.ref||it.name,has=(info.mastery||[]).includes(key),mx=E('input',{type:'checkbox',checked:has,disabled:!mm||(!has&&(info.mastery||[]).length>=mm&&!info.rulesOff)});
        mx.onchange=()=>{info.mastery=(info.mastery||[]).filter(x=>x!==key);if(mx.checked)info.mastery.push(key);ch()};
        f.append(E('label',{className:'smd'},mx,` ${tr('mastery')}: ${cap1(it.mastery)} — ${MASTERY[it.mastery]||''}`))}}
    if(it.kind==='armor')f.append(E('div',{className:'smd',textContent:[cap1(it.cat),it.str?`STR ${it.str}`:'',it.stealth?tr('stealthDis'):''].filter(Boolean).join(' · ')}));
    if(it.heal){const u=E('button',{textContent:`${tr('useItem')} (${it.heal})`,disabled:!((it.qty||0)>0)});u.onclick=()=>pgUseItem(it);f.append(u)}
    const nt=E('textarea',{value:it.desc||'',rows:2,placeholder:tr('notesL')});nt.onchange=()=>{it.desc=nt.value.slice(0,4000);ch()};f.append(nt);
    const del=E('button',{textContent:tr('delete')});del.onclick=()=>{info.items.splice(idx,1);ch()};f.append(del);
    det.append(f);box.append(det)});
}
function pgUseItem(it){
  const m=/^(\d+)d(\d+)([+-]\d+)?$/.exec(it.heal);if(!m||!((it.qty||0)>0))return;
  pgRoll(it.name,it.heal,'',{after:tot=>{it.qty=Math.max(0,(it.qty||0)-1);const max=+Q('#smMaxHp').value||1;Q('#smHp').value=Math.min(max,(+Q('#smHp').value||0)+tot);smCommit();smView()}});
}
function pgHpChange(heal){
  const amt=Math.max(0,+Q('#pgAmt').value||0);if(!amt)return;
  let hp=+Q('#smHp').value||0,max=+Q('#smMaxHp').value||1,tmp=+Q('#pgTemp').value||0;
  if(heal)hp=Math.min(max,hp+amt);else{const a=Math.min(tmp,amt);tmp-=a;hp=Math.max(0,hp-(amt-a))}
  Q('#smHp').value=hp;Q('#pgTemp').value=tmp;Q('#pgAmt').value='';smCommit();
}
function pgLongRest(){const t=smTok();if(!t)return;Q('#smHp').value=Q('#smMaxHp').value;Q('#pgTemp').value=0;if(smInfo.slots)smInfo.slots.used=Array(9).fill(0);if(smInfo.pact)smInfo.pact.used=0;smCommit();send({k:'sys',text:tr('longRestLog',t.name)})}
function pgShortRest(){const t=smTok();if(!t)return;if(smInfo.pact)smInfo.pact.used=0;smCommit();send({k:'sys',text:tr('shortRestLog',t.name)})}
function pgLevelUp(){const t=smTok();if(!t)return;smCommit();if(sdoc===document)smHide();else{pgToast(tr('luInMain'));try{window.focus()}catch(e){}}openLevelUp(t)}
/* zapis: automatycznie, z opóźnieniem po zmianach w edytorze */
let smT=0;
function smTouch(){if(smLoading||smBookSel!=='#smBook'||!smTokId)return;smDirty=true;clearTimeout(smT);smT=setTimeout(()=>smCommit(),700)}
function sheetIsOpen(){return sdoc!==document?!!(sheetWin&&!sheetWin.closed):!$('#sheetModal').hidden}
function sheetReload(){if(!sheetIsOpen()||!smTokId)return;const t=S.tokens.find(x=>x.id===smTokId);if(t)openSheetModal(t,true)}
function sheetSync(){
  if(!smTokId||!sheetIsOpen())return;
  if(smBookSel!=='#smBook'||smDirty){renderChars();return}
  const t=S.tokens.find(x=>x.id===smTokId);
  if(!t){const{pcs}=sheetTokens();if(pcs[0])openSheetModal(pcs[0]);else smHide();return}
  if(JSON.stringify(t.sheet)!==smLoaded)openSheetModal(t,true);else renderChars();
}
function i18nDoc(d){
  d.documentElement.lang=lang;
  d.querySelectorAll('[data-i]').forEach(e=>e.textContent=tr(e.dataset.i));
  d.querySelectorAll('[data-it]').forEach(e=>{e.title=tr(e.dataset.it);e.setAttribute('aria-label',tr(e.dataset.it))});
}
function bindSheetUI(d){
  const q=s=>d.querySelector(s);
  d.querySelectorAll('.pgTabs button').forEach(b=>b.onclick=()=>pgTab(b.dataset.tab));
  q('#pgHealB').onclick=()=>pgHpChange(true);q('#pgDmgB').onclick=()=>pgHpChange(false);
  q('#pgAmt').onkeydown=e=>{if(e.key==='Enter')pgHpChange(e.shiftKey)};
  q('#smHp').onchange=q('#smMaxHp').onchange=q('#pgTemp').onchange=()=>smCommit();
  q('#smAc').onchange=()=>{if(smInfo)smInfo.acAuto=false;smCommit()};
  q('#pgAcAuto').onclick=()=>{if(smInfo){smInfo.acAuto=true;smCommit()}};
  q('#pgLong').onclick=pgLongRest;q('#pgShort').onclick=pgShortRest;q('#pgLvl').onclick=pgLevelUp;
  q('#smClose').onclick=()=>{smCommit();smHide()};
  q('#smSave').onclick=()=>{smCommit();pgToast(tr('sheetSaved'))};
  q('#smTypes').onchange=()=>{smTouch();smView()};q('#smSpells').onchange=()=>smTouch();
  d.querySelectorAll('#pgMode button').forEach(b=>b.onclick=()=>{pgMode=pgMode===b.dataset.m?'':b.dataset.m;pgModeUi()});
  q('#pgPop').hidden=d!==document;
  q('#pgPop').onclick=()=>{const t=smTok();if(!t)return;smCommit();$('#sheetModal').hidden=true;try{if(location.hash==='#sheet')history.back()}catch(e){}openSheets(t,true)};
  d.addEventListener('keydown',e=>{if(e.key!=='Escape'||d!==document||$('#sheetModal').hidden||!$('#pcWiz').hidden||/INPUT|SELECT|TEXTAREA/.test((d.activeElement||{}).tagName||''))return;smCommit();smHide()});
}
const SHEET_TPL=(()=>{const e=document.getElementById('sheetModal');return e?e.outerHTML:''})();
function sheetWinBuild(w){
  const d=w.document,css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n');
  d.open();d.write(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GoblinVTT</title><style>${css}
body.sheetWin{display:block;margin:0;background:#0d1019;overflow:hidden}body.sheetWin #sheetModal{display:block}</style></head><body class="sheetWin">${SHEET_TPL}</body></html>`);d.close();
  w.__dmOwner=window;d.getElementById('sheetModal').hidden=false;
  i18nDoc(d);bindSheetUI(d);
  w.addEventListener('beforeunload',()=>{if(sdoc===d){try{smCommit()}catch(e){}sdoc=document;smTokId=null}sheetWin=null});
}
/* otwiera kartę w osobnym oknie; gdy przeglądarka zablokuje popup, karta otwiera się w tej karcie */
function openSheets(t,force){
  if(sheetIsOpen()&&smTokId&&smBookSel==='#smBook')smCommit();
  let w=null;
  try{w=(sheetWin&&!sheetWin.closed)?sheetWin:window.open('','dndmates_sheets','popup,width=1380,height=900')}catch(e){w=null}
  if(w&&!w.closed){try{if(w.__dmOwner!==window||!w.document.getElementById('sheetModal'))sheetWinBuild(w)}catch(e){w=null}}else w=null;
  if(w){if(!$('#sheetModal').hidden){$('#sheetModal').hidden=true;try{if(location.hash==='#sheet')history.back()}catch(e){}}sheetWin=w;sdoc=w.document;try{w.focus()}catch(e){}}
  else{sdoc=document;if(force!==false)say(tr('popBlocked'),'sys')}
  openSheetModal(t);
}
window.addEventListener('beforeunload',()=>{try{if(sheetWin&&!sheetWin.closed){smCommit();sheetWin.close()}}catch(e){}});
window.addEventListener('popstate',()=>{if(sdoc===document&&!$('#sheetModal').hidden&&location.hash!=='#sheet'){smCommit();$('#sheetModal').hidden=true;smTokId=null}});
bindSheetUI(document);

let smBookSig='',smBookSel='#smBook';
function smBookCounts(c){
  const d=CD[c.name],L=Math.max(1,Math.min(20,c.level)),ids=smInfo.book[c.name]||{c:[],p:[]};
  return{can:d.can[L-1],prep:d.prep[L-1],hc:ids.c.length,hp:ids.p.length,ml:maxSpellLvl(c.name,L)};
}
function smBookUpdate(){
  const off=!!smInfo.rulesOff;
  (smInfo.classes||[]).filter(hasSpellcasting).forEach(c=>{
    const k=smBookCounts(c),box=bookRoot().querySelector(`[data-cls="${c.name}"]`);if(!box)return;
    const bad=(k.hc>k.can||k.hp>k.prep)&&!off;
    const sum=box.querySelector('summary');sum.className=bad?'bad':(k.hc===k.can&&k.hp===k.prep?'ok':'');
    sum.textContent=`${clsLabel(c.name)} ${c.level}: ${tr('cantrips')} ${k.hc}/${k.can} · ${tr('prepared')} ${k.hp}/${k.prep} · ${tr('maxSpell')} ${k.ml}`;
    box.querySelectorAll('input[type=checkbox]').forEach(cb=>{
      const lvl0=cb.dataset.kind==='c';cb.disabled=!off&&!cb.checked&&(lvl0?k.hc>=k.can:k.hp>=k.prep)});
  });
}
function smBuildBook(){
  const box=bookRoot();box.innerHTML='';const info=smInfo;
  const cls=(info.classes||[]).filter(hasSpellcasting);
  if(!cls.length){box.hidden=true;return}
  box.hidden=false;
  const h2=Object.assign(document.createElement('h2'),{textContent:tr('bookSec')});box.append(h2);
  const lab=document.createElement('label');lab.className='smd';const off=document.createElement('input');off.type='checkbox';off.checked=!!info.rulesOff;
  off.onchange=()=>{info.rulesOff=off.checked;smBookUpdate();if(smBookSel==='#smBook'){smTouch();smView()}};lab.append(off,' '+tr('rulesOff'));box.append(lab);
  cls.forEach(c=>{
    info.book=info.book||{};info.book[c.name]=info.book[c.name]||{c:[],p:[]};
    const det=document.createElement('details');det.dataset.cls=c.name;det.open=cls.length===1;
    det.append(document.createElement('summary'));
    const flt=document.createElement('input');flt.type='search';flt.placeholder=tr('filter');det.append(flt);
    const k=smBookCounts(c),pool=classPool(c.name,c.level);
    const mk=(kind,title,items)=>{
      det.append(Object.assign(document.createElement('div'),{className:'smd',textContent:title}));
      const bk=document.createElement('div');bk.className='bk';
      items.sort((a,b)=>(a.level||0)-(b.level||0)||a.name.localeCompare(b.name)).forEach(sp=>{
        const l=document.createElement('label');l.dataset.n=sp.name.toLowerCase();
        const cb=document.createElement('input');cb.type='checkbox';cb.value=sp.id;cb.dataset.kind=kind;cb.checked=info.book[c.name][kind].includes(sp.id);
        cb.onchange=()=>{const arr=info.book[c.name][kind];if(cb.checked){if(!arr.includes(sp.id))arr.push(sp.id)}else info.book[c.name][kind]=arr.filter(x=>x!==sp.id);smBookUpdate();if(smBookSel==='#smBook'){smTouch();smView()}};
        l.append(cb,document.createTextNode(` ${sp.level?`L${sp.level} `:''}${sp.name}${castable(sp)?' ⚔':''}`));bk.append(l)});
      det.append(bk)};
    mk('c',tr('cantrips'),pool.filter(s=>(s.level||0)===0));
    mk('p',tr('prepared'),pool.filter(s=>s.level>=1&&s.level<=k.ml));
    flt.oninput=()=>det.querySelectorAll('.bk label').forEach(l=>{l.style.display=l.dataset.n.includes(flt.value.toLowerCase())?'':'none'});
    box.append(det);
  });
  smBookUpdate();
}
function openSheetModal(t,keep){
  ensureSheet(t);smBookSel='#smBook';smTokId=t.id;smLoaded=JSON.stringify(t.sheet);smLoading=true;
  smInfo=deriveCopy(t.sheet.info);smBookSig='';
  if(smInfo.classes.length&&!smInfo.book){const ab=autoBook(smInfo,t.sheet.spells||[]);smInfo.book=ab.book;smInfo.extra=ab.extra}
  Q('#sheetModal').dataset.id=t.id;Q('#smName').textContent=t.name;
  Q('#smHp').value=t.sheet.hp;Q('#smMaxHp').value=t.sheet.maxHp;Q('#smAc').value=t.sheet.ac;Q('#pgTemp').value=smInfo.tempHp||0;
  Q('#pgAv').textContent=t.name.slice(0,2).toUpperCase();Q('#pgAv').style.background=t.color||'#444';
  if(!keep)pgTab(smInfo.classes.length?'actions':'build');
  const td=Q('#smTypes');td.innerHTML='';
  DMG_TYPES.forEach(([key])=>{
    const l=document.createElement('label');l.textContent=dmgName(key);
    const sel=document.createElement('select');sel.dataset.type=key;
    [['none',tr('normal')],['resist',tr('resist')],['vulnerable',tr('vuln')],['immune',tr('immune')]].forEach(([v,lb])=>sel.append(new Option(lb,v)));
    sel.value=t.sheet.immune.includes(key)?'immune':t.sheet.vulnerable.includes(key)?'vulnerable':t.sheet.resist.includes(key)?'resist':'none';
    l.append(sel);td.append(l);
  });
  const sd=Q('#smSpells');sd.innerHTML='';
  const pool=new Map();
  CAT.spells.filter(castable).forEach(s=>pool.set(s.id,s));
  t.sheet.spells.forEach(id=>{if(!pool.has(id)){const d=getSpell(id);if(castable(d))pool.set(id,d)}});
  [...pool.values()].sort((a,b)=>(a.level||0)-(b.level||0)||a.name.localeCompare(b.name)).forEach(sp=>{
    const l=document.createElement('label');
    const cb=document.createElement('input');cb.type='checkbox';cb.value=sp.id;cb.checked=t.sheet.spells.includes(sp.id)&&!(smInfo.classes.length&&smInfo.book&&smInfo.classes.some(c=>hasSpellcasting(c)&&classPool(c.name,c.level).some(s=>s.id===sp.id)));
    l.append(cb,document.createTextNode(` ${sp.name} — ${areaTxt(sp)}${sp.dice?`, ${sp.dice} (${dmgName(sp.type)})`:''}`));
    sd.append(l);
  });
  try{smRender()}finally{smLoading=false;smDirty=false}
  if(sdoc===document){$('#sheetModal').hidden=false;if(!keep){$('#sheetModal').scrollTop=0;try{if(location.hash!=='#sheet')history.pushState({sheet:1},'','#sheet')}catch(e){}}}
}
function smHide(){
  if(sdoc!==document){const w=sheetWin;sdoc=document;smTokId=null;sheetWin=null;try{w&&w.close()}catch(e){}return}
  $('#sheetModal').hidden=true;smTokId=null;try{if(location.hash==='#sheet')history.back()}catch(e){}
}
function smCommit(){
  if(smBookSel!=='#smBook'||!smTokId||!smInfo)return;clearTimeout(smT);smDirty=false;
  const id=smTokId,t=S.tokens.find(x=>x.id===id);if(!t)return;
  smInfo.tempHp=Math.max(0,+Q('#pgTemp').value||0);
  ensureSheet(t);
  const sheet={hp:Math.max(0,+Q('#smHp').value||0),maxHp:Math.max(1,+Q('#smMaxHp').value||1),ac:+Q('#smAc').value||10,
    resist:[],vulnerable:[],immune:[],spells:[...Q('#smSpells').querySelectorAll('input:checked')].map(c=>c.value)};
  if(smInfo.book)Object.values(smInfo.book).forEach(b=>[...b.c,...b.p].forEach(id=>{if(castable(getSpell(id)))sheet.spells.push(id)}));
  if(smInfo.species)sheet.spells.push(...speciesSpellIds(deriveInfo(smInfo)));
  sheet.spells=[...new Set(sheet.spells)];
  if(smInfo.classes.length||smInfo.race||t.sheet.info||(smInfo.items||[]).length||Object.keys(smInfo.skills||{}).length){deriveInfo(smInfo);if(smInfo.acAuto)sheet.ac=autoAc(smInfo).ac;sheet.info=JSON.parse(JSON.stringify(smInfo))}
  Q('#smTypes').querySelectorAll('select').forEach(sel=>{if(sel.value!=='none')sheet[sel.value].push(sel.dataset.type)});
  Object.keys(t.sheet).forEach(k=>{if(!(k in sheet))sheet[k]=t.sheet[k]});
  send({k:'sheet',id,sheet,defs:defsFor(sheet.spells)});
}
$('#rulerVis').onchange=e=>{ensureSettings();S.settings.rulerVisible=e.target.value;save();say(tr('rulerSet',tr(e.target.value==='all'?'rulerAll':'rulerDm')),'sys')};
