/* ================= m43: więcej klocków efektów (biegłości, ekspertyza, zmysły, stany, inicjatywa, PW) ================= */
const SK_IDS=SKILLS.map(s=>s[0]);
const skId=n=>String(n).toLowerCase().replace(/\s+/g,'-');
const _ce43=cleanEffects;
cleanEffects=function(arr){const base=_ce43(arr);const extra=(Array.isArray(arr)?arr:[]).slice(0,30).map(e=>{if(!e||typeof e!=='object')return null;const t=String(e.type||'');
  const list=(v,ok)=>(Array.isArray(v)?v:[]).map(x=>String(x).toLowerCase()).filter(ok||(()=>true)).slice(0,30);
  const ch=c=>c&&typeof c==='object'?{what:['skill','tool','save','skillOrTool','resist','expertise'].includes(c.what)?c.what:'skill',from:c.from==='proficient'?'proficient':list(c.from),count:Math.max(1,Math.min(6,+c.count||1))}:null;
  if(t==='prof')return{type:t,skills:list(e.skills,x=>SK_IDS.includes(x)),tools:list(e.tools),armor:list(e.armor,x=>['light','medium','heavy','shield'].includes(x)),weapons:list(e.weapons),saves:list(e.saves,x=>ABIL.includes(x)),choose:ch(e.choose)};
  if(t==='expertise')return{type:t,skills:list(e.skills,x=>SK_IDS.includes(x)),choose:ch(e.choose)};
  if(t==='sense'&&['darkvision','blindsight','truesight','tremorsense'].includes(e.kind))return{type:t,kind:e.kind,range:Math.max(0,Math.min(300,+e.range||0))};
  if(t==='condImmune')return{type:t,conds:list(e.conds)};
  if(t==='resist'&&e.choose)return{type:'resist',dmg:[],choose:Object.assign(ch(e.choose),{what:'resist'})};
  if(t==='bonus'&&['init','hpPerLevel','hpFlat'].includes(e.stat))return{type:t,stat:e.stat,abs:null,value:e.value==='prof'||/^ab:/.test(String(e.value))?String(e.value):+e.value||0,when:null};
  if(t==='note')return{type:t,text:String(e.text||'').slice(0,300)};
  return null}).filter(Boolean);
  return base.concat(extra)};

/* --- wybory z efektów (na karcie) --- */
function fePicks(info,f,idx){const ch=(info.fe||{})[f.id]||{};return((ch.pk||{})[idx])||[]}
function fxProf(info,key){const out=new Set();fxList(info,'prof').forEach(e=>{(e[key]||[]).forEach(x=>out.add(x));if(e.choose&&(e.choose.what===key.slice(0,-1)||(e.choose.what==='skillOrTool'&&(key==='skills'||key==='tools'))))fePicks(info,e.feat,e.idx).forEach(x=>{if(key==='skills'?SK_IDS.includes(x):key==='tools'?!SK_IDS.includes(x):true)out.add(x)})});return out}
function fxExpert(info){const out=new Set();fxList(info,'expertise').forEach(e=>{e.skills.forEach(x=>out.add(x));if(e.choose)fePicks(info,e.feat,e.idx).forEach(x=>out.add(x))});return out}
const _spl43=skillProfLv;skillProfLv=function(info,k){const p=_spl43(info,k);if(!info)return p;const prof=p>=1||fxProf(info,'skills').has(k);if(!prof)return p;return fxExpert(info).has(k)?2:Math.max(p,1)};
const _at43=armorTrained;armorTrained=function(info,cat){return _at43(info,cat)||fxProf(info,'armor').has(cat)};
const _wp43=wpnProf;wpnProf=function(info,w){if(_wp43(info,w))return true;const s=fxProf(info,'weapons');return s.has(w.cat)||s.has(String(w.name||'').toLowerCase())||s.has(String(w.ref||w.id||'').toLowerCase())};
const _sm43=saveMod;saveMod=function(t,k){let v=_sm43(t,k);const i=infoOf(t);if(i&&!(i.saveProf||[]).includes(k)&&fxProf(i,'saves').has(k))v+=i.prof||2;return v};
const _sen43=senses;senses=function(t){const r=_sen43(t),i=infoOf(t);if(i)fxList(i,'sense').forEach(e=>{if(e.kind==='darkvision')r.dv=Math.max(r.dv,e.range);else r.bs=Math.max(r.bs||0,e.range)});return r};
const _ra43=resistAdjust;resistAdjust=function(sheet,type,amount){const i=sheet&&sheet.info;if(i){const picked=fxList(i,'resist').filter(e=>e.choose).flatMap(e=>fePicks(i,e.feat,e.idx));if(picked.includes(type)&&!(sheet.resist||[]).includes(type)){return _ra43(Object.assign({},sheet,{resist:(sheet.resist||[]).concat([type])}),type,amount)}}return _ra43(sheet,type,amount)};
const _af43=addFx;addFx=function(tid,o){const t=tokById(tid),i=infoOf(t);if(i&&o&&o.c&&fxList(i,'condImmune').some(e=>e.conds.includes(o.c))){send({k:'sys',text:tr('ciLog',t.name,o.n||o.c)});return}return _af43(tid,o)};
initMod=(_im=>info=>{let v=_im(info);fxList(info,'bonus').forEach(e=>{if(e.stat==='init')v+=fxVal(info,e.value)});return v})(initMod);
const _ah43=autoHp;autoHp=function(info){const r=_ah43(info);if(r==null)return r;let b=0;fxList(info,'bonus').forEach(e=>{if(e.stat==='hpFlat')b+=fxVal(info,e.value)});return r+b};
/* PW na poziom z efektów → pole hpPerLevel (liczone przez istniejące featHp) */
const _cp43=cleanPack;cleanPack=function(raw){const out=_cp43(raw);out.feats.forEach(f=>{const h=(f.effects||[]).find(e=>e.type==='bonus'&&e.stat==='hpPerLevel');if(h)f.hpPerLevel=+h.value||0});return out};

/* --- karta: wybory dla prof/expertise/resist --- */
const _sv43=smView;smView=function(){_sv43();try{const i=smInfo,box=Q('#pgFeatFx');if(!i||!box)return;
  featsWithFx(i).forEach(f=>{const card=[...box.querySelectorAll('.feCard')].find(c=>c.querySelector('b')&&c.querySelector('b').textContent.startsWith(f.name));if(!card)return;
    f.effects.forEach((e,idx)=>{if(!e.choose||!['prof','expertise','resist'].includes(e.type))return;const c=e.choose;
      let pool=c.from==='proficient'?SK_IDS.filter(k=>_spl43(i,k)>=1||fxProf(i,'skills').has(k)):c.from.length?c.from:(c.what==='skill'||c.what==='expertise'?SK_IDS:c.what==='save'?ABIL:c.what==='resist'?DMG_TYPES.map(d=>d[0]):[]);
      const lbl=x=>{const s=SKILLS.find(q=>q[0]===x);return s?s[1]:ABIL.includes(x)?x.toUpperCase():DMG_TYPES.some(d=>d[0]===x)?dmgName(x):cap1(x)};
      const ch=featChoice(i,f.id);ch.pk=ch.pk||{};const cur=ch.pk[idx]||[];const row=wzEl('div',{className:'smRow'},wzEl('small',{textContent:tr('fePick_'+e.type)}));
      for(let n=0;n<c.count;n++){const s=wzSel([['','—']].concat(pool.map(x=>[x,lbl(x)])),cur[n]||'',v=>{ch.pk[idx]=(ch.pk[idx]||[]).slice();ch.pk[idx][n]=v;smTouch();smView()});row.append(s)}
      card.append(row)})})}catch(e){console.error('fe43',e)}};
const _fd43=feDescribe;feDescribe=function(e,i){
  if(e.type==='prof'){const p=[...e.skills.map(x=>(SKILLS.find(q=>q[0]===x)||[0,x])[1]),...e.tools.map(cap1),...e.armor.map(a=>cap1(a)+' armor'),...e.weapons.map(cap1),...e.saves.map(a=>a.toUpperCase()+' save')];return p.length?tr('feProf',p.join(', ')):''}
  if(e.type==='expertise')return e.skills.length?tr('feExp',e.skills.map(x=>(SKILLS.find(q=>q[0]===x)||[0,x])[1]).join(', ')):'';
  if(e.type==='sense')return`${cap1(e.kind)} ${e.range} ft`;if(e.type==='condImmune')return tr('feCi',e.conds.map(cap1).join(', '));if(e.type==='note')return'ℹ '+e.text;
  if(e.type==='resist'&&e.choose)return'';
  if(e.type==='bonus'&&e.stat==='init')return`Initiative ${sg(fxVal(i,e.value))}`;if(e.type==='bonus'&&e.stat==='hpPerLevel')return tr('feHpL',e.value);if(e.type==='bonus'&&e.stat==='hpFlat')return tr('feHpF',e.value);
  return _fd43(e,i)};

/*5E{*/
/* --- import zewnętrznego JSON: pola strukturalne i więcej zdań --- */
const CI_5E=c=>String(c).toLowerCase();
const _cv43=conv5eFeat;
conv5eFeat=function(f){const out=_cv43(f);const E=out.effects;const keys=o=>Object.keys(o||{}).filter(k=>o[k]===true);
  const chFrom=(o,what)=>o&&o.choose?{what,from:(o.choose.from||[]).map(x=>what==='skill'||what==='expertise'?skId(x):String(x).toLowerCase()),count:o.choose.count||1}:null;
  (f.skillProficiencies||[]).slice(0,1).forEach(o=>{const ks=keys(o).map(skId).filter(k=>SK_IDS.includes(k));if(ks.length>=SK_IDS.length-1)E.push({type:'prof',choose:{what:'skill',from:[],count:1}});else if(ks.length)E.push({type:'prof',skills:ks});if(o.any)E.push({type:'prof',choose:{what:'skill',from:[],count:o.any}});const c=chFrom(o,'skill');if(c)E.push({type:'prof',choose:c})});
  (f.toolProficiencies||[]).slice(0,1).forEach(o=>{const ks=keys(o);if(ks.length)E.push({type:'prof',tools:ks});if(o.any||o.anyArtisansTool||o.anyMusicalInstrument)E.push({type:'note',text:tr('feNoteTool')})});
  (f.armorProficiencies||[]).slice(0,1).forEach(o=>{const ks=keys(o).filter(k=>['light','medium','heavy','shield'].includes(k));if(ks.length)E.push({type:'prof',armor:ks})});
  (f.weaponProficiencies||[]).slice(0,1).forEach(o=>{const ks=keys(o).map(k=>k.split('|')[0]);if(ks.length)E.push({type:'prof',weapons:ks});if(o.choose)E.push({type:'note',text:tr('feNoteWpn')})});
  (f.savingThrowProficiencies||[]).slice(0,1).forEach(o=>{const ks=keys(o).filter(k=>ABIL.includes(k));if(ks.length)E.push({type:'prof',saves:ks});const c=chFrom(o,'save');if(c)E.push({type:'prof',choose:c})});
  (f.skillToolLanguageProficiencies||[]).slice(0,1).forEach(o=>{(o.choose||[]).forEach(c=>{if(/anySkill|anyTool/.test(JSON.stringify(c.from||[])))E.push({type:'prof',choose:{what:'skillOrTool',from:[],count:c.count||1}})})});
  (f.expertise||[]).slice(0,1).forEach(o=>{const ks=keys(o).map(skId).filter(k=>SK_IDS.includes(k));if(ks.length)E.push({type:'expertise',skills:ks});if(o.anyProficientSkill)E.push({type:'expertise',choose:{what:'expertise',from:'proficient',count:o.anyProficientSkill}})});
  (f.senses||[]).concat(f.bonusSenses||[]).forEach(o=>Object.entries(o||{}).forEach(([k,v])=>{if(['darkvision','blindsight','truesight','tremorsense'].includes(k)&&+v)E.push({type:'sense',kind:k,range:+v})}));
  (f.resist||[]).forEach(r=>{if(typeof r==='string')E.push({type:'resist',dmg:[r]});else if(r&&r.choose)E.push({type:'resist',choose:{what:'resist',from:r.choose.from||[],count:r.choose.count||1}})});
  (f.immune||[]).forEach(r=>{if(typeof r==='string')E.push({type:'resist',dmg:[r]})});
  (f.conditionImmune||[]).forEach(c=>{if(typeof c==='string')E.push({type:'condImmune',conds:[CI_5E(c)]})});
  /* zdania */
  const txt=JSON.stringify(f.entries||[]);let m;
  if(/bonus to (?:your )?Initiative rolls? equal to your Proficiency Bonus|add your Proficiency Bonus to (?:the|your) Initiative/i.test(txt))E.push({type:'bonus',stat:'init',value:'prof'});
  else if((m=/\+(\d) bonus to (?:your )?Initiative/i.exec(txt)))E.push({type:'bonus',stat:'init',value:+m[1]});
  if((m=/Hit Point maximum increases by an amount equal to (twice|three times)? ?your (?:character )?level/i.exec(txt)))E.push({type:'bonus',stat:'hpPerLevel',value:m[1]==='twice'?2:m[1]?3:1});
  else if((m=/Hit Point maximum increases by (\d+)/i.exec(txt)))E.push({type:'bonus',stat:'hpFlat',value:+m[1]});
  if((m=/Advantage on (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throws/i.exec(txt))&&!/saving throws (?:you make )?(?:to|against)/i.test(txt.slice(m.index,m.index+80)))E.push({type:'adv',on:'save',abs:[m[1].slice(0,3).toLowerCase()]});
  if((m=/When you fail an? (\w+) saving throw, you can (?:take a \{@variantrule Reaction[^}]*\} to )?reroll it/i.exec(txt))){const rid=out.id+'-reroll';E.push({type:'resource',id:rid,name:out.name,uses:1,rest:/Short or Long|Short/i.test(txt)?'short':'long'});E.push({type:'trigger',on:'failSave',abs:[m[1].slice(0,3).toLowerCase()],do:'reroll',cost:rid,reaction:/Reaction/.test(m[0]),name:out.name})}
  if((m=/When you fail a saving throw, you can (?:choose to )?succeed instead/i.exec(txt))){const rid=out.id+'-succ';E.push({type:'resource',id:rid,name:out.name,uses:1,rest:/Short or Long/i.test(txt)?'short':'long'});E.push({type:'trigger',on:'failSave',abs:'all',do:'succeed',cost:rid,name:out.name})}
  return out};
/*}5E*/
addI18n({ciLog:'{0} is immune: {1}.',fePick_prof:'Proficiency:',fePick_expertise:'Expertise:',fePick_resist:'Resistance:',feProf:'Proficiency: {0}',feExp:'Expertise: {0}',feCi:'Immune: {0}',feHpL:'Hit Point maximum +{0} per level',feHpF:'Hit Point maximum +{0}',
  feNoteTool:'Tool proficiency of your choice (set it on the sheet).',feNoteWpn:'Weapon proficiency of your choice (set it on the sheet).'},
 {ciLog:'{0} jest odporny: {1}.',fePick_prof:'Biegłość:',fePick_expertise:'Ekspertyza:',fePick_resist:'Odporność:',feProf:'Biegłość: {0}',feExp:'Ekspertyza: {0}',feCi:'Odporność na stan: {0}',feHpL:'Maks. PW +{0} na poziom',feHpF:'Maks. PW +{0}',
  feNoteTool:'Biegłość w wybranym narzędziu (ustaw na karcie).',feNoteWpn:'Biegłość w wybranej broni (ustaw na karcie).'});
