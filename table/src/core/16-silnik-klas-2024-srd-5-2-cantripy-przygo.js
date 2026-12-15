/* ---------- Silnik klas 2024 (SRD 5.2): cantripy, przygotowane czary, listy czarów ---------- */
const _T=(a,b,c)=>Array.from({length:20},(_,i)=>i<3?a:i<9?b:c);
const P_STD=[4,5,6,7,9,10,11,12,14,15,16,16,17,17,18,18,19,20,21,22],P_WIZ=[4,5,6,7,9,10,11,12,14,15,16,16,17,18,19,21,22,23,24,25],
  P_SOR=[2,4,6,7,9,10,11,12,14,15,16,16,17,17,18,18,19,20,21,22],P_HALF=[2,3,4,5,6,6,7,7,9,9,10,10,11,11,12,12,14,14,15,15],
  P_WL=[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15];
const CD={
 barbarian:{die:12,saves:['str','con'],pri:['str','con','dex','wis','cha','int']},
 bard:{die:8,ab:'cha',saves:['dex','cha'],can:_T(2,3,4),prep:P_STD,list:'bard',pri:['cha','dex','con','wis','int','str']},
 cleric:{die:8,ab:'wis',saves:['wis','cha'],can:_T(3,4,5),prep:P_STD,list:'cleric',pri:['wis','con','str','cha','dex','int']},
 druid:{die:8,ab:'wis',saves:['int','wis'],can:_T(2,3,4),prep:P_STD,list:'druid',pri:['wis','con','dex','int','cha','str']},
 fighter:{die:10,saves:['str','con'],pri:['str','con','dex','wis','cha','int']},
 monk:{die:8,saves:['str','dex'],pri:['dex','wis','con','str','int','cha']},
 paladin:{die:10,ab:'cha',saves:['wis','cha'],can:Array(20).fill(0),prep:P_HALF,list:'paladin',pri:['str','cha','con','wis','dex','int']},
 ranger:{die:10,ab:'wis',saves:['str','dex'],can:Array(20).fill(0),prep:P_HALF,list:'ranger',pri:['dex','wis','con','str','int','cha']},
 rogue:{die:8,saves:['dex','int'],pri:['dex','int','con','cha','wis','str']},
 sorcerer:{die:6,ab:'cha',saves:['con','cha'],can:_T(4,5,6),prep:P_SOR,list:'sorcerer',pri:['cha','con','dex','wis','int','str']},
 warlock:{die:8,ab:'cha',saves:['wis','cha'],can:_T(2,3,4),prep:P_WL,list:'warlock',inv:[1,3,3,3,5,5,6,6,7,7,7,8,8,8,9,9,9,10,10,10],pri:['cha','con','dex','wis','int','str']},
 wizard:{die:6,ab:'int',saves:['int','wis'],can:_T(3,4,5),prep:P_WIZ,list:'wizard',pri:['int','con','dex','wis','cha','str']}};
function maxSpellLvl(cls,lv){
  if(cls==='warlock')return PACT_LV[Math.max(1,Math.min(20,lv))-1];
  const m=computeSlots([{name:cls,level:lv}]).max;let r=0;m.forEach((x,i)=>{if(x)r=i+1});return r}
/* pula czarów klasy; Bard od 10. poz. (Magical Secrets) może wybierać z list Bard, Cleric, Druid, Wizard */
function classPool(cls,lv){
  const d=CD[cls];if(!d||!d.list)return[];
  const lists=cls==='bard'&&lv>=10?['bard','cleric','druid','wizard']:[d.list];
  return CAT.spells.filter(s=>(s.classes||[]).some(c=>lists.includes(String(c).toLowerCase())));
}
const hasSpellcasting=c=>!!(CD[c.name]&&CD[c.name].list);
function autoBook(info,spellIds){
  const book={};(info.classes||[]).filter(hasSpellcasting).forEach(c=>{book[c.name]={c:[],p:[]}});
  const extra=[];
  spellIds.forEach(id=>{
    const sp=getSpell(id);if(!sp)return;
    const cl=(info.classes||[]).filter(hasSpellcasting).find(c=>classPool(c.name,c.level).some(s=>s.id===id));
    if(cl)book[cl.name][(sp.level||0)===0?'c':'p'].push(id);else extra.push(id)});
  return{book,extra};
}
const featHp=info=>(info.feats||[]).reduce((a,id)=>{const f=ftById(id);return a+((f&&+f.hpPerLevel)||0)},0);
const draconicHp=info=>{if(!/draconic/i.test(info.subclass||''))return 0;const c=(info.classes||[]).find(x=>x.name==='sorcerer');return c&&c.level>=3?c.level:0};
function autoHp(info){
  const cls=info.classes||[];if(!cls.length)return null;
  const con=abMod((info.abilities||{}).con||10);let hp=0;const per=+info.hpSpecies||0;
  cls.forEach(c=>{const die=(CD[c.name]||{die:8}).die;hp+=c.level*(die+con+per)});
  return Math.max(1,hp+draconicHp(info));
}
const sg=n=>(n>=0?'+':'')+n;
function hpFormula(info){
  const cls=info.classes||[];if(!cls.length)return '';
  const con=abMod((info.abilities||{}).con||10),per=+info.hpSpecies||0;
  const src=[];const sp=info.species&&spById(info.species.id);if(sp&&sp.hpPerLevel)src.push(sp.name);
  (info.feats||[]).forEach(id=>{const f=ftById(id);if(f&&f.hpPerLevel)src.push(f.name)});
  const parts=cls.map(c=>`${c.level}×(${(CD[c.name]||{die:8}).die} ${sg(con)} CON${per?` ${sg(per)} ${src.join('+')}`:''})`);
  const dr=draconicHp(info);if(dr)parts.push(`${dr} Draconic Resilience`);
  return parts.join(' + ')+' = '+autoHp(info);
}
const STD_ARRAY=[15,14,13,12,10,8],PB_COST={8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9};

const spById=id=>(CAT.species||[]).find(s=>s.id===id),ftById=id=>(CAT.feats||[]).find(f=>f.id===id);
function speciesFx(info){
  const s=info.species&&spById(info.species.id);if(!s)return null;
  const fx={speed:s.speed||30,size:(info.species.size||s.size),dv:s.darkvision||0,hp:s.hpPerLevel||0,resist:[...(s.resist||[])],cantrips:[...(s.cantrips||[])],spells:[]};
  (s.choices||[]).forEach(c=>{const o=(c.options||[]).find(o=>o.id===(info.species.choices||{})[c.id]);if(!o)return;
    if(o.speed)fx.speed=Math.max(fx.speed,o.speed);if(o.darkvision)fx.dv=Math.max(fx.dv,o.darkvision);(o.resist||[]).forEach(r=>fx.resist.push(r));
    fx.cantrips.push(...(o.cantrips||[]));fx.spells.push(...(o.spells||[]))});
  fx.resist=[...new Set(fx.resist)];return fx;
}
function speciesSpellIds(info){const fx=speciesFx(info);if(!fx)return[];const L=info.level||1;
  return [...new Set([...fx.cantrips,...fx.spells.filter(x=>x.level<=L).map(x=>x.id)])].filter(id=>castable(getSpell(id)))}
const featOwned=(info,id)=>(info.feats||[]).includes(id);
function featOk(f,info,total){
  if(f.category==='Origin')return f.repeatable||!featOwned(info,f.id);
  if(f.minLevel>total)return false;if(!f.repeatable&&featOwned(info,f.id))return false;
  if(f.category==='Fighting Style'&&!info.classes.some(c=>(c.name==='fighter')||(['paladin','ranger'].includes(c.name)&&c.level>=2)))return false;
  if(f.needs&&f.needs.any&&f.needs.any.length&&!f.needs.any.some(k=>(info.abilities[k]||10)>=f.needs.min))return false;
  return true;
}
const ABIL_PL={str:'STR',dex:'DEX',con:'CON',int:'INT',wis:'WIS',cha:'CHA'};
let smInfo=null;
function deriveCopy(info){const c=JSON.parse(JSON.stringify(info||{}));c.abilities=Object.assign({str:10,dex:10,con:10,int:10,wis:10,cha:10},c.abilities||{});c.saveProf=c.saveProf||[];
  if(!c.classes||!c.classes.length)c.classes=parseCls(c.cls);return c}
function smSetResist(oldFx,newFx){
  const sels=[...Q('#smTypes').querySelectorAll('select')];
  (oldFx?oldFx.resist:[]).forEach(t=>{const x=sels.find(e=>e.dataset.type===t);if(x&&x.value==='resist')x.value='none'});
  (newFx?newFx.resist:[]).forEach(t=>{const x=sels.find(e=>e.dataset.type===t);if(x&&x.value==='none')x.value='resist'});
}
function smRender(){
  smTouch();
  const box=Q('#smChar');box.innerHTML='';const info=smInfo;deriveInfo(info);
  const E=wzEl,sp=info.species&&spById(info.species.id),fx=speciesFx(info);
  const card=(title,...kids)=>{const c=E('section',{className:'shCard'},E('h2',{textContent:title}),...kids);box.append(c);return c};
  const fld=(txt,el)=>E('label',{className:'fld'},E('span',{textContent:txt}),el);
  const num=(val,min,max,fn)=>{const i=E('input',{type:'number',min,max,value:val});i.onchange=()=>fn(+i.value);return i};
  /* nagłówek i pasek wartości */
  Q('#smSub').textContent=[info.cls,sp?sp.name:info.race,`${tr('level')} ${info.level}`].filter(Boolean).join(' · ');
  /* cechy: karty z modyfikatorem i rzutem obronnym */
  const ab=E('div',{className:'abGrid'});
  ABIL_KEYS.forEach(k=>{
    const sv=info.saves?info.saves[k]:abMod(info.abilities[k]);
    const pc=E('input',{type:'checkbox',checked:info.saveProf.includes(k),title:tr('saveProf')});
    pc.onchange=()=>{info.saveProf=pc.checked?[...new Set([...info.saveProf,k])]:info.saveProf.filter(x=>x!==k);smRender()};
    ab.append(E('div',{className:'abCard'+(info.spellAb===k?' sp':'')},E('small',{textContent:ABIL_PL[k]}),E('b',{className:'abMod',textContent:sg(abMod(info.abilities[k]))}),
      num(info.abilities[k],1,30,v=>{info.abilities[k]=Math.max(1,Math.min(30,v||10));smRender()}),E('label',{className:'abSv'},pc,` ${tr('save')} ${sg(sv)}`)));
  });
  const sa=E('button',{textContent:tr('stdArray')});sa.onclick=()=>{const pri=(CD[(info.classes[0]||{}).name]||{pri:ABIL_KEYS}).pri;pri.forEach((k,i)=>info.abilities[k]=STD_ARRAY[i]);smRender()};
  const vals=ABIL_KEYS.map(k=>info.abilities[k]),pb=vals.every(v=>v>=8&&v<=15)?vals.reduce((a,v)=>a+PB_COST[v],0):null;
  card(tr('abilities'),ab,E('div',{className:'smRow'},sa,E('span',{className:'smd',textContent:pb==null?'':`${tr('pointBuy')}: ${pb}/27`}))).style.gridColumn='1/-1';
  /* klasa i poziom */
  const cc=card(tr('classSec'));
  info.classes.forEach((c,i)=>{
    const sel=wzSel([...CLS.map(d=>[d[0],d[1]]),...(CLS.some(d=>d[0]===c.name)?[]:[[c.name,c.name]])],c.name,v=>{c.name=v;info.spellAb=null;if(i===0&&CD[v]&&CD[v].saves)info.saveProf=CD[v].saves.slice();smRender()});
    const x=E('button',{textContent:'×'});x.onclick=()=>{info.classes.splice(i,1);smRender()};
    cc.append(E('div',{className:'smRow'},fld(tr('class'),sel),fld(tr('level'),num(c.level,1,20,v=>{c.level=Math.max(1,Math.min(20,v||1));smRender()})),x));
  });
  const add=E('button',{textContent:'+ '+tr('class')});add.onclick=()=>{info.classes.push({name:'fighter',level:1});smRender()};cc.append(add);
  cc.append(fld(tr('spellAb'),wzSel([['',tr('none')],...ABIL_KEYS.map(k=>[k,ABIL_PL[k]])],info.spellAb||'',v=>{info.spellAb=v||null;smRender()})));
  const sub=E('input',{value:info.subclass||'',placeholder:'e.g. Draconic Sorcery'});sub.onchange=()=>{info.subclass=sub.value.slice(0,60);smRender()};cc.append(fld(tr('subclass'),sub));
  const auto=autoHp(info);
  if(auto){const use=E('button',{textContent:tr('useHp')});use.onclick=()=>{Q('#smMaxHp').value=auto;Q('#smHp').value=auto};
    cc.append(E('div',{className:'hpLine'},tr('hpFormula')+': '+hpFormula(info)+' '),use)}
  /* gatunek i featy */
  const sc=card(tr('speciesFeats'));
  sc.append(fld(tr('background'),wzSel([['',tr('customBg')],...BACKGROUNDS.map(b=>[b.id,b.name])],info.background||'',v=>{setBackground(info,v);smRender()})));
  const sps=CAT.species||[];
  if(sps.length)sc.append(fld(tr('species'),wzSel([['',tr('none')],...sps.map(x=>[x.id,x.name])],info.species?info.species.id:'',v=>{
    const oldFx=speciesFx(info);
    if(!v){info.species=null}else{const s2=spById(v),chs={};(s2.choices||[]).forEach(c=>{if(c.options[0])chs[c.id]=c.options[0].id});info.species={id:v,choices:chs,size:s2.size}}
    smSetResist(oldFx,speciesFx(info));smRender()})));
  if(sp){
    (sp.choices||[]).forEach(c=>sc.append(fld(c.label,wzSel(c.options.map(o=>[o.id,o.name]),info.species.choices[c.id]||'',v=>{const oldFx=speciesFx(info);info.species.choices[c.id]=v;smSetResist(oldFx,speciesFx(info));smRender()}))));
    if(sp.sizeChoice&&sp.sizeChoice.length>1)sc.append(fld(tr('size'),wzSel(sp.sizeChoice.map(x=>[x,x]),info.species.size||sp.size,v=>{info.species.size=v;smRender()})));
    sc.append(E('h2',{textContent:tr('traitsT'),style:'margin:6px 0 0;font-size:12px;color:var(--mute)'}));
    sp.traits.forEach(t=>sc.append(E('details',{className:'trait'},E('summary',{textContent:t.name}),E('div',{textContent:t.text}))));
  }else{
    const race=E('input',{value:info.race||''});race.onchange=()=>{info.race=race.value.slice(0,60);smRender()};sc.append(fld(tr('race'),race));
  }
  sc.append(E('h2',{textContent:tr('feats'),style:'margin:6px 0 0;font-size:12px;color:var(--mute)'}));
  (info.feats||[]).forEach((id,i)=>{const f=ftById(id);const x=E('button',{textContent:'×'});x.onclick=()=>{info.feats.splice(i,1);smRender()};
    sc.append(E('details',{className:'featItem'},E('summary',{textContent:f?`${f.name} (${f.category})`:id},' ',x),...(f&&f.fluff?[E('div',{className:'fluff',textContent:f.fluff})]:[]),E('div',{textContent:f?f.desc:''})))});
  const fl=(CAT.feats||[]).filter(f=>featOk(f,info,info.level));
  if(fl.length)sc.append(wzSel([['',tr('addFeat')],...fl.map(f=>[f.id,`${f.name} (${f.category})`])],'',v=>{if(v){info.feats=[...(info.feats||[]),v];smRender()}}));
  /* sloty */
  if(info.classes.length){
    const slots=info.slots||{max:Array(9).fill(0),used:Array(9).fill(0)},row=E('div',{className:'slotRow'});
    slots.max.forEach((m,i)=>row.append(E('label',{},tr('slotL',i+1),num(m,0,9,v=>{info.slotsAuto=false;info.slots=info.slots||{max:Array(9).fill(0),used:Array(9).fill(0)};info.slots.max[i]=Math.max(0,Math.min(9,v||0));smRender()}))));
    const kids=[row];
    if(info.pact)kids.push(E('div',{className:'smd',textContent:tr('pactLine',info.pact.max,info.pact.level)}));
    if(info.slotsAuto===false){const rc=E('button',{textContent:tr('recalcSlots')});rc.onclick=()=>{info.slotsAuto=true;smRender()};kids.push(rc)}
    card(tr('slotsSec'),...kids);
  }
  const sig=JSON.stringify(info.classes)+!!info.rulesOff;if(sig!==smBookSig){smBookSig=sig;smBuildBook()}else smBookUpdate();
  smView();
}

