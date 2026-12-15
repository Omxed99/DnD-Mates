/* ---------- Paczki danych: zaklęcia, potwory, featy (IndexedDB, tylko u MG) ---------- */
/* Format paczki opisuje SCHEMA.md. Dane zostają lokalnie w przeglądarce MG; graczom idą tylko definicje używanych zaklęć. */
const str=(v,n=4000)=>typeof v==='string'?v.slice(0,n):'';
const num=(v,d=0)=>Number.isFinite(+v)&&v!==null&&v!==''?+v:d;
const dmgList=v=>Array.isArray(v)?v.filter(x=>DMG_TYPES.some(d=>d[0]===x)):[];
const DICE_RE=/^\d{0,2}d\d{1,3}([+-]\d{1,3})?$/i;
const strs=(v,n=1500,max=60)=>Array.isArray(v)?v.filter(x=>typeof x==='string').slice(0,max).map(x=>x.slice(0,n)):[];
const idList=v=>Array.isArray(v)?v.filter(x=>typeof x==='string').map(x=>x.slice(0,60)):[];
function cleanPack(raw){
  if(!raw||raw.format!=='dndmates-pack'||raw.version!==1)throw new Error(tr('packBad'));
  const out={id:uid(),added:Date.now(),name:str(raw.name,60)||'Paczka',source:str(raw.source,120),license:str(raw.license,800),spells:[],monsters:[],feats:[],species:[],items:[]};
  (Array.isArray(raw.spells)?raw.spells:[]).forEach(s=>{
    if(!s||typeof s.id!=='string'||typeof s.name!=='string')return;
    out.spells.push({id:str(s.id,60),name:str(s.name,80),level:num(s.level),school:str(s.school,30),
      range:Math.max(0,num(s.range)),shape:SHAPES.includes(s.shape)?s.shape:null,size:Math.max(0,num(s.size)),
      dice:DICE_RE.test(s.dice||'')?s.dice:null,
      type:DMG_TYPES.some(d=>d[0]===s.type)?s.type:null,
      rangeText:str(s.rangeText,60),classes:strs(s.classes,30,20),castingTime:str(s.castingTime,60),duration:str(s.duration,80),
      concentration:!!s.concentration,ritual:!!s.ritual,components:strs(s.components,3,5),material:str(s.material,300),
      save:ABIL.includes(s.save)?s.save:null,half:!!s.half,attack:s.attack==='ranged'||s.attack==='melee'?s.attack:null,
      area:s.area&&typeof s.area.type==='string'?{type:str(s.area.type,20),size:Math.max(0,num(s.area.size))}:null,
      scaling:s.scaling&&/^\d{1,2}d\d{1,3}$/i.test(s.scaling.dice||'')?{dice:s.scaling.dice,above:num(s.scaling.above)}:null,
      damage:(Array.isArray(s.damage)?s.damage:[]).slice(0,6).filter(d=>d&&DICE_RE.test(d.dice||'')&&DMG_TYPES.some(t=>t[0]===d.type)).map(d=>({dice:d.dice,type:d.type})),
      rays:s.rays&&typeof s.rays==='object'?{base:Math.max(0,num(s.rays.base)),perSlot:Math.max(0,num(s.rays.perSlot)),byLevel:!!s.rays.byLevel}:null,autoHit:!!s.autoHit,
      higher:str(s.higher,1500),desc:str(s.desc,12000)});
  });
  (Array.isArray(raw.monsters)?raw.monsters:[]).forEach(m=>{
    if(!m||typeof m.id!=='string'||typeof m.name!=='string')return;
    out.monsters.push({id:str(m.id,60),name:str(m.name,80),cr:str(String(m.cr??''),10),hp:Math.max(1,num(m.hp,1)),ac:num(m.ac,10),
      hitDice:str(m.hitDice,30),size:str(m.size,20),type:str(m.type,60),alignment:str(m.alignment,40),speed:str(m.speed,120),
      stats:m.stats&&typeof m.stats==='object'?Object.fromEntries(ABIL.map(k=>[k,num(m.stats[k],10)])):null,
      senses:str(m.senses,200),languages:str(m.languages,200),conditionImmunities:strs(m.conditionImmunities,40,20),
      resist:dmgList(m.resist),vulnerable:dmgList(m.vulnerable),immune:dmgList(m.immune),spells:idList(m.spells),
      traits:strs(m.traits,2000,40),actions:strs(m.actions,2000,80),bonusActions:strs(m.bonusActions,2000,40),
      reactions:strs(m.reactions,2000,40),legendary:strs(m.legendary,2000,40),desc:str(m.desc,12000)});
  });
  (Array.isArray(raw.feats)?raw.feats:[]).forEach(f=>{
    if(!f||typeof f.id!=='string'||typeof f.name!=='string')return;
    const asi=f.asi&&typeof f.asi==='object'?{amount:Math.max(0,num(f.asi.amount)),max:num(f.asi.max,20),choose:(Array.isArray(f.asi.choose)?f.asi.choose:[]).filter(a=>ABIL.includes(a))}:null;
    const nd=f.needs&&typeof f.needs==='object'?{any:(Array.isArray(f.needs.any)?f.needs.any:[]).filter(a=>ABIL.includes(a)),min:num(f.needs.min)}:null;
    out.feats.push({id:str(f.id,60),name:str(f.name,80),prereq:str(f.prereq,200),desc:str(f.desc),category:str(f.category,30),minLevel:Math.max(1,num(f.minLevel,1)),repeatable:!!f.repeatable,asi,needs:nd});
  });
  (Array.isArray(raw.species)?raw.species:[]).forEach(s=>{
    if(!s||typeof s.id!=='string'||typeof s.name!=='string')return;
    const opt=o=>({id:str(o.id,40),name:str(o.name,60),resist:dmgList(o.resist),speed:Math.max(0,num(o.speed)),darkvision:Math.max(0,num(o.darkvision)),cantrips:idList(o.cantrips),
      spells:(Array.isArray(o.spells)?o.spells:[]).filter(x=>x&&typeof x.id==='string').slice(0,10).map(x=>({id:str(x.id,60),level:Math.max(1,num(x.level,1))}))});
    out.species.push({id:str(s.id,60),name:str(s.name,60),size:str(s.size,20),sizeChoice:strs(s.sizeChoice,20,3),speed:Math.max(0,num(s.speed,30)),darkvision:Math.max(0,num(s.darkvision)),
      hpPerLevel:Math.max(0,num(s.hpPerLevel)),resist:dmgList(s.resist),cantrips:idList(s.cantrips),extraOriginFeat:!!s.extraOriginFeat,
      traits:(Array.isArray(s.traits)?s.traits:[]).slice(0,20).map(t=>({name:str(t&&t.name,60),text:str(t&&t.text,1200)})),
      choices:(Array.isArray(s.choices)?s.choices:[]).slice(0,4).map(c=>({id:str(c.id,30),label:str(c.label,60),options:(Array.isArray(c.options)?c.options:[]).slice(0,20).map(opt)}))});
  });
  const KINDS=['weapon','armor','shield','gear','consumable','magic'];
  (Array.isArray(raw.items)?raw.items:[]).slice(0,3000).forEach(i=>{
    if(!i||typeof i.id!=='string'||typeof i.name!=='string')return;const dm=x=>DICE_RE.test(x||'')?x:null;
    out.items.push({id:str(i.id,60),name:str(i.name,80),kind:KINDS.includes(i.kind)?i.kind:'gear',cat:str(i.cat,20),dice:dm(i.dice)||(/^\d$/.test(i.dice||'')?i.dice:null),
      dtype:DMG_TYPES.some(d=>d[0]===i.dtype)?i.dtype:null,props:strs(i.props,20,10),mastery:str(i.mastery,20),range:str(i.range,20),ranged:!!i.ranged,vers:dm(i.vers),
      base:num(i.base),dexMax:i.dexMax==null?99:num(i.dexMax),str:num(i.str),stealth:!!i.stealth,weight:Math.max(0,+i.weight||0),attune:!!i.attune,attuneBy:str(i.attuneBy,60),
      acBonus:num(i.acBonus),saveBonus:num(i.saveBonus),spellAtk:num(i.spellAtk),spellDc:num(i.spellDc),bonus:Math.max(0,Math.min(3,num(i.bonus))),heal:dm(i.heal),
      cond:i.cond==='noArmor'?'noArmor':'',rarity:str(i.rarity,20),desc:str(i.desc,4000)})});
  return out;
}
async function packsOp(mode,fn){const d=await db();return idb(fn(d.transaction('packs',mode).objectStore('packs')))}
/* Scala SRD + wszystkie paczki do CAT. Później zaimportowana paczka nadpisuje wpis o tym samym id. */
async function loadCatalog(){
  let packs=[];try{packs=await packsOp('readonly',s=>s.getAll())}catch(e){}
  packs.sort((a,b)=>(a.added||0)-(b.added||0));
  const merge=(base,key)=>{const m=new Map(base.map(x=>[x.id,x]));packs.forEach(p=>(p[key]||[]).forEach(x=>m.set(x.id,x)));return[...m.values()]};
  CAT={spells:merge(SPELLS_SRD,'spells'),monsters:merge([],'monsters'),feats:merge([],'feats'),species:merge([],'species'),items:merge(BASE_ITEMS,'items')};
  return packs;
}
let catTab='spells';
const CAT_TABS=[['spells','tabSpells'],['monsters','tabMonsters'],['feats','tabFeats']];
function catRender(){
  const tb=$('#catTabs');tb.innerHTML='';
  CAT_TABS.forEach(([k,l])=>{const b=document.createElement('button');b.textContent=`${tr(l)} (${CAT[k].length})`;b.classList.toggle('on',catTab===k);b.onclick=()=>{catTab=k;catRender()};tb.append(b)});
  const q=$('#catQ').value.trim().toLowerCase(),box=$('#catList');box.innerHTML='';
  const items=CAT[catTab].filter(x=>!q||x.name.toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,100);
  if(!items.length){box.innerHTML='<div class="empty">'+esc(tr('noResults'))+'</div>';return}
  items.forEach(x=>{
    const d=document.createElement('div');d.className='ci';
    let meta='';
    if(catTab==='spells')meta=`${tr('lvl')} ${x.level||0}${x.school?' · '+x.school:''}${castable(x)?` · ${areaTxt(x)}${x.dice?`, ${x.dice} (${dmgName(x.type)})`:''}`:' · '+tr('noAuto')}`;
    else if(catTab==='monsters')meta=`CR ${x.cr||'?'} · HP ${x.hp} · AC ${x.ac}${x.type?' · '+x.type:''}`;
    else meta=x.prereq?tr('reqs')+x.prereq:'';
    d.innerHTML=`<b>${esc(x.name)}</b><small>${esc(meta)}</small>`;
    const bar=document.createElement('div');bar.className='cbtns';
    const body=document.createElement('div');body.className='cbody';body.hidden=true;
    const build=()=>catTab==='spells'?spellDetails(x):catTab==='monsters'?monsterDetails(x):(x.fluff?`<p class="fluff">${esc(x.fluff)}</p>`:'')+(x.desc?`<p>${esc(x.desc)}</p>`:'');
    if(catTab==='monsters'){const b=document.createElement('button');b.textContent=tr('addTok');b.onclick=()=>addMonster(x);bar.append(b)}
    const tb2=document.createElement('button');tb2.textContent=tr('details');
    tb2.onclick=()=>{if(!body.innerHTML)body.innerHTML=build();body.hidden=!body.hidden};bar.append(tb2);
    d.append(bar,body);box.append(d);
  });
}
function spellDetails(x){
  const L=[],info=[x.castingTime&&`${tr('castTime')}: ${x.castingTime}`,(x.rangeText||x.range)&&`${tr('range')}: ${x.rangeText||x.range+' ft.'}`,
    x.duration&&`${tr('duration')}: ${x.duration}${x.concentration?' ('+tr('conc')+')':''}`].filter(Boolean);
  if(info.length)L.push(info.join(' · '));
  if(x.components&&x.components.length)L.push(`${tr('components')}: ${x.components.join(', ')}${x.material?' ('+x.material+')':''}`);
  if(x.classes&&x.classes.length)L.push(`${tr('classes')}: ${x.classes.join(', ')}`);
  if(x.area)L.push(`${tr('area')}: ${x.area.size} ft ${x.area.type}`);
  if(x.save)L.push(`${tr('saveLabel')}: ${ABIL_LBL[x.save]}${x.half?' · '+tr('half'):''}`);
  if(x.damage&&x.damage.length)L.push(`${tr('damage')}: ${x.damage.map(d=>d.dice+' '+dmgName(d.type)).join(', ')}`);
  let h=L.map(l=>`<div>${esc(l)}</div>`).join('');
  if(x.fluff)h+=`<p class="fluff">${esc(x.fluff)}</p>`;if(x.desc)h+=`<p>${esc(x.desc)}</p>`;
  if(x.higher)h+=`<p><i>${esc(x.higher)}</i></p>`;
  return h;
}
function monsterDetails(m){
  const L=[],head=[m.size,m.type,m.alignment].filter(Boolean).join(', ');
  if(head)L.push(head);
  L.push(`AC ${m.ac} · HP ${m.hp}${m.hitDice?' ('+m.hitDice+')':''}${m.speed?' · '+tr('speed')+' '+m.speed:''}`);
  if(m.stats)L.push(ABIL.map(k=>`${ABIL_LBL[k]} ${m.stats[k]}`).join(' · '));
  if(m.senses)L.push(`${tr('senses')}: ${m.senses}`);
  if(m.languages)L.push(`${tr('languages')}: ${m.languages}`);
  [['resist','resistances'],['vulnerable','vulnerabilities'],['immune','immunities']].forEach(([k,lk])=>{if(m[k]&&m[k].length)L.push(`${tr(lk)}: ${m[k].map(dmgName).join(', ')}`)});
  if(m.conditionImmunities&&m.conditionImmunities.length)L.push(`${tr('condImm')}: ${m.conditionImmunities.join(', ')}`);
  let h=L.map(l=>`<div>${esc(l)}</div>`).join('');
  [['traits','traitsH'],['actions','actionsH'],['bonusActions','bonusH'],['reactions','reactionsH'],['legendary','legendaryH']].forEach(([k,hk])=>{
    if(m[k]&&m[k].length)h+=`<h4>${esc(tr(hk))}</h4>`+m[k].map(a=>`<p>${esc(a)}</p>`).join('')});
  return h;
}
function addMonster(m){
  const spells=m.spells.filter(id=>castable(CAT.spells.find(s=>s.id===id)));
  const n=S.tokens.filter(t=>t.name===m.name||t.name.startsWith(m.name+' ')).length;
  send({k:'add',defs:defsFor(spells),t:{id:uid(),name:n?`${m.name} ${n+1}`:m.name,color:'#f08a8a',x:0,y:0,hid:!!(window.DMX&&DMX.addHidden),
    sheet:{mon:monSnap(m),hp:m.hp,maxHp:m.hp,ac:m.ac,resist:m.resist.slice(),vulnerable:m.vulnerable.slice(),immune:m.immune.slice(),spells,info:m.stats?{abilities:Object.assign({},m.stats)}:undefined}}});
}
async function packsRender(){
  const packs=await loadCatalog();
  const l=$('#pkList');l.innerHTML=packs.length?'':'<div class="empty">'+esc(tr('packsEmpty'))+'</div>';
  packs.forEach(p=>{
    const d=document.createElement('div');d.className='pk';
    d.innerHTML=`<span><b>${esc(p.name)}</b> — ${esc(tr('packLine',p.spells.length,p.monsters.length,p.feats.length))}${p.source?' · '+esc(p.source):''}${p.license?`<br><small style="color:var(--mute)">${esc(p.license)}</small>`:''}</span><button title="${esc(tr('delPack'))}">×</button>`;
    d.querySelector('button').onclick=async()=>{if(confirm(tr('delPackQ',p.name))){await packsOp('readwrite',s=>s.delete(p.id));packsRender()}};
    l.append(d);
  });
  catRender();renderHud();
}
$('#bPacks').onclick=()=>{$('#packModal').hidden=false;packsRender()};
$('#pkX').onclick=()=>$('#packModal').hidden=true;
$('#catQ').oninput=catRender;
$('#fPack').onchange=async e=>{
  for(const f of e.target.files){
    try{
      if(f.size>40*1024*1024)throw new Error(tr('tooBig'));
      const p=cleanPack(JSON.parse(await f.text()));
      await packsOp('readwrite',s=>s.put(p));
      say(tr('imported',esc(p.name),p.spells.length,p.monsters.length,p.feats.length),'sys');
    }catch(x){say(tr('importFail',esc(f.name),esc(x.message)),'sys')}
  }
  e.target.value='';packsRender();
};

