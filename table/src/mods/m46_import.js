/* ================= m46: import folderu z danymi JSON (zewnętrzny format: books.json, spells/, bestiary/, class/ …) — tylko książki od 09.2024; dane czytane z dysku użytkownika ================= */
const B5={
  SCH:{A:'abjuration',C:'conjuration',D:'divination',E:'enchantment',V:'evocation',I:'illusion',N:'necromancy',T:'transmutation'},
  DT:{B:'bludgeoning',P:'piercing',S:'slashing',A:'acid',C:'cold',F:'fire',O:'force',L:'lightning',N:'necrotic',I:'poison',Y:'psychic',R:'radiant',T:'thunder'},
  SZ:{T:'Tiny',S:'Small',M:'Medium',L:'Large',H:'Huge',G:'Gargantuan'},
  AL:{L:'Lawful',N:'Neutral',C:'Chaotic',G:'Good',E:'Evil',U:'Unaligned',A:'Any alignment',NX:'Neutral',NY:'Neutral'},
  AB:{str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'},
  ABL:{strength:'str',dexterity:'dex',constitution:'con',intelligence:'int',wisdom:'wis',charisma:'cha'},
  PROP:{L:'light',F:'finesse',H:'heavy','2H':'two-handed',V:'versatile',T:'thrown',R:'reach',A:'ammunition',LD:'loading'},
  CLS:['barbarian','bard','cleric','druid','fighter','monk','paladin','ranger','rogue','sorcerer','warlock','wizard'],
  /* stół gra wyłącznie na zasadach 2024: import tylko oficjalnych publikacji wydawcy do 5e 2024 (bez konwersji starszych edycji, partnerów, homebrew i materiałów testowych) */
  Y24:['XPHB','XDMG','XMM','XScreen','XScreenRHW','FRHoF','FRAiF','EFA','ABH','AU','WoW','RHW','LFL','NF'],
  /* te same publikacje po tytule (tytuły bez znaków; podręczniki główne tylko po kodzie, bo ich tytuły powtarzają się z 2014) */
  T24:['dragon delves','eberron forge of the artificer','forge of the artificer','heroes of the borderlands','stranger things welcome to the hellfire club','welcome to the hellfire club',
    'forgotten realms heroes of faerun','heroes of faerun','forgotten realms adventures in faerun','adventures in faerun','ravenloft the horrors within','the horrors within',
    'arcana unleashed','world of warcraft','icecrown citadel','basic rules 2024','uni and the hunt for the lost horn','hold back the dead','astarions book of hungers',
    'netherils fall','lorwyn first light','project lamordia'],
  D24:'2024-09-17',
  SRD_KINDS:['spells','monsters','feats','species','backgrounds']
};
/* czy publikacja należy do oficjalnej linii 2024 (kod albo tytuł; data wydania nie wcześniejsza niż premiera zasad 2024) */
const n24=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/d\s*&\s*d(\s+beyond)?/g,' ').replace(/['\u2019]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function is24(code,name,pub){if(pub&&String(pub)<B5.D24)return false;if(B5.Y24.includes(code))return true;const n=n24(name);return!!n&&B5.T24.some(k=>n===k||n.startsWith(k+' '))}
/* wybór książek z books.json / adventures.json: {ok:Set kodów, skip:[nazwy pominiętych publikacji z ostatnich lat]} */
function pick24(files){const ok=new Set(),skip=[];let any=0;[['books.json','book'],['adventures.json','adventure']].forEach(([f,k])=>((files[f]||{})[k]||[]).forEach(b=>{any=1;const c=b.source||b.id;if(!c)return;
  if(is24(c,b.name,b.published))ok.add(c);else if(String(b.published||'')>=B5.D24)skip.push(b.name||c)}));if(!any)B5.Y24.forEach(b=>ok.add(b));return{ok,skip:[...new Set(skip)]}}
/* starsze książki 5e (sprzed zasad 2024): do wyboru przy imporcie, oznaczane jako Legacy; bez książek kucharskich, rękodzieła, organizacji gier i kompendiów porad */
B5.LG_NO=['recipe','homecraft','organized-play','other','homebrew'];
function pickLegacy(files,ok){const out=[],seen=new Set();[['books.json','book','b'],['adventures.json','adventure','a']].forEach(([f,k,t])=>((files[f]||{})[k]||[]).forEach(b=>{const c=b.source||b.id;
  if(!c||seen.has(c)||(ok&&ok.has(c))||B5.Y24.includes(c))return;const pub=String(b.published||'');if(!pub||pub>=B5.D24||B5.LG_NO.includes(b.group))return;seen.add(c);out.push({code:c,name:b.name||c,pub,kind:t})}));
  return out.sort((a,b)=>a.kind.localeCompare(b.kind)||a.name.localeCompare(b.name))}
/* podklasa ze starszej książki: cechy z poziomów 1–2 dostaje się na 3. poziomie (zasada 2024 dla starszych podklas) */
function lgShift(o){if(!o)return o;if(o.level<3)o.level=3;(o.features||[]).forEach(f=>{if(f.level<3)f.level=3});return o}
const sl5=n=>String(n||'').toLowerCase().replace(/[’']/g,'').replace(/\+/g,'plus-').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const ref5=s=>String(s||'').split('|')[0].replace(/#.*$/,'').trim();
const ORD5=['','First','Second','Third'];
/* tagi {@…} → zwykły tekst w formacie, który rozumie gra (ataki potworów, rzuty obronne) */
function r5(s){s=String(s==null?'':s);let g=0;
  const T=(tag,a)=>{const p=(a||'').split('|');
    switch(tag){
      case'atkr':return{m:'Melee Attack Roll:',r:'Ranged Attack Roll:','m,r':'Melee or Ranged Attack Roll:','r,m':'Melee or Ranged Attack Roll:'}[p[0]]||'Attack Roll:';
      case'atk':return/m/.test(p[0])&&/r/.test(p[0])?'Melee or Ranged Attack:':/r/.test(p[0])?'Ranged Attack:':'Melee Attack:';
      case'hit':return(+p[0]>=0?'+':'')+p[0];case'd20':return(+p[0]>=0?'+':'')+p[0];
      case'h':return'Hit: ';case'm':return'Miss: ';case'hom':return'Hit or Miss: ';
      case'dc':return'DC '+p[0];case'chance':return p[0]+'%';
      case'recharge':return`(Recharge ${p[0]&&p[0]!=='6'?p[0]+'–6':'6'})`;
      case'actSave':return(B5.AB[p[0]]||p[0])+' Saving Throw:';
      case'actSaveFail':return(p[0]?ORD5[+p[0]]+' ':'')+'Failure:';case'actSaveSuccess':return'Success:';case'actSaveSuccessOrFail':return'Failure or Success:';
      case'actTrigger':return'Trigger:';case'actResponse':return'Response:';
      case'scaledamage':case'scaledice':return p[2]||p[0];
      case'filter':case'book':case'adventure':case'link':case'footnote':case'quickref':return p[0];
      case'b':case'i':case'u':case's':case'bold':case'italic':case'note':case'damage':case'dice':return p[0];
      case'classFeature':return p[5]||p[0];case'subclassFeature':return p[7]||p[0];case'subclass':return p[4]||p[0];
      case'deity':case'card':return p[3]||p[0];
      default:return p[2]&&!/^[A-Z][A-Za-z0-9-]{1,11}$/.test(p[2])?p[2]:p[0]}};
  while(/\{@\w+[^{}]*\}/.test(s)&&g++<20)s=s.replace(/\{@(\w+)(?: ([^{}]*))?\}/g,(_,t,a)=>T(t,a));
  return s.replace(/\{=\w+\}/g,'').replace(/[ \t]+/g,' ').trim()}
function fl5(e,d){d=d||0;if(e==null)return'';if(typeof e==='string')return r5(e);if(Array.isArray(e))return e.map(x=>fl5(x,d)).filter(Boolean).join('\n');if(typeof e!=='object')return String(e);
  if(/^ref/.test(e.type||''))return'';
  if(e.type==='list')return(e.items||[]).map(x=>'• '+fl5(x,d+1)).join('\n');
  if(e.type==='table'){const rows=(e.rows||[]).map(r=>(Array.isArray(r)?r:r.row||[]).map(c=>fl5(typeof c==='object'&&c&&c.roll?(c.roll.exact!=null?c.roll.exact:c.roll.min+'–'+c.roll.max):c,d)).join(' | '));
    return[(e.caption?r5(e.caption)+':':''),(e.colLabels||[]).map(r5).join(' | ')].concat(rows).filter(Boolean).join('\n')}
  if(e.type==='abilityDc')return`${e.name} save DC = 8 + Proficiency Bonus + ${(e.attributes||[]).map(a=>B5.AB[a]).join('/')} modifier`;
  if(e.type==='abilityAttackMod')return`${e.name} attack modifier = Proficiency Bonus + ${(e.attributes||[]).map(a=>B5.AB[a]).join('/')} modifier`;
  if(e.type==='item'&&e.name)return r5(e.name)+' '+fl5(e.entry||e.entries,d+1);
  const head=e.name?r5(e.name)+'. ':'';const body=fl5(e.entries||e.entry||e.items||'',d+1);return(head+body).trim()}
/* _copy: kopia innego wpisu + proste _mod na entries */
function cp5(list){const key=x=>(x.name+'|'+x.source).toLowerCase();const by=new Map(list.map(x=>[key(x),x]));const done=new Map();
  const busy=new Set();const res=x=>{if(!x._copy)return x;if(busy.has(x))return x;busy.add(x);const k=key(x);const c=x._copy;let base=by.get((c.name+'|'+c.source).toLowerCase());if(base===x||busy.has(base))base=null;
    const b=base?JSON.parse(JSON.stringify(res(base))):{};const o=Object.assign(b,x);delete o._copy;delete o._mod;delete o.srd52;delete o.basicRules2024;if(x.srd52)o.srd52=x.srd52;
    const mod=(c._mod||{});Object.entries(mod).forEach(([f,ops])=>{if(f==='*'||!Array.isArray(o[f])&&f!=='entries')return;(Array.isArray(ops)?ops:[ops]).forEach(op=>{if(!op||typeof op!=='object')return;let a=o[f]||[];const items=[].concat(op.items||[]);
      if(op.mode==='appendArr')a=a.concat(items);else if(op.mode==='prependArr')a=items.concat(a);else if(op.mode==='insertArr')a.splice(op.index||0,0,...items);
      else if(op.mode==='removeArr'){const nm=[].concat(op.names||[]);a=a.filter(e=>!(e&&nm.includes(e.name)))}
      else if(op.mode==='replaceArr'){const i=a.findIndex(e=>e&&(e.name===op.replace||(op.replace&&op.replace.index!=null&&a.indexOf(e)===op.replace.index)));if(i>=0)a.splice(i,1,...items)}
      o[f]=a})});busy.delete(x);return o};
  return list.map(res)}

/* --------- czary --------- */
function sp5(x,look){const r=x.range||{},dist=r.distance||{};const ft=dist.type==='feet'?+dist.amount:dist.type==='miles'?+dist.amount*5280:dist.type==='touch'?5:0;
  const txt=fl5(x.entries),areaT=x.areaTags||[];const dm=[];String(JSON.stringify(x.entries||'')).replace(/\{@damage ([^}|]+)\}\s*([A-Z][a-z]+)?/g,(_,d,t)=>{const ty=t&&t.toLowerCase();if(ty&&Object.values(B5.DT).includes(ty)&&dm.length<4)dm.push({dice:d.replace(/\s/g,''),type:ty});return''});
  let shape=null,size=0,range=ft;
  if(r.type==='cone'||r.type==='line'||r.type==='cube'||r.type==='radius'||r.type==='sphere'||r.type==='emanation'){shape={cone:'cone',line:'line',cube:'cube'}[r.type]||'circle';size=+dist.amount||0;range=0}
  else{const m=/(\d+)-foot(?:-radius)? (?:\{@variantrule )?(Sphere|Cylinder|Cube|Cone|Line|Emanation)/i.exec(JSON.stringify(x.entries||''));if(m){shape={sphere:'circle',cylinder:'circle',emanation:'circle',cube:'cube',cone:'cone',line:'line'}[m[2].toLowerCase()];size=+m[1]}}
  const save=x.savingThrow&&B5.ABL[x.savingThrow[0]]||null,atk=x.spellAttack?(x.spellAttack[0]==='M'?'melee':'ranged'):null;
  if(!shape&&(dm.length&&(save||atk)))shape='single';
  let sc=null;const m2=/\{@scaledamage [^|}]+\|(\d+)-\d+\|([^}]+)\}/.exec(JSON.stringify(x.entriesHigherLevel||''));if(m2)sc={dice:m2[2].replace(/\s/g,''),above:+m2[1]};
  const t0=(x.time||[])[0]||{};const ct=(t0.unit==='action'?'Action':t0.unit==='bonus'?'Bonus Action':t0.unit==='reaction'?'Reaction':`${t0.number||1} ${t0.unit||''}${(t0.number||1)>1?'s':''}`)+(t0.condition?', '+r5(t0.condition):'');
  const d0=(x.duration||[])[0]||{};const dur=d0.type==='instant'?'Instantaneous':d0.type==='permanent'?'Until dispelled':d0.type==='special'?'Special':d0.duration?`${d0.concentration?'Concentration, up to ':''}${d0.duration.amount} ${d0.duration.type}${d0.duration.amount>1?'s':''}`:'';
  const c=x.components||{};const cls=Object.keys(((look[String(x.source).toLowerCase()]||{})[x.name.toLowerCase()]||{}).class?.XPHB||{}).map(k=>k.toLowerCase()).filter(k=>B5.CLS.includes(k));
  return{id:sl5(x.name),name:x.name,level:x.level,school:B5.SCH[x.school]||'',range,rangeText:dist.type==='feet'?dist.amount+' feet':dist.type?dist.type[0].toUpperCase()+dist.type.slice(1):'',
    shape,size,dice:dm[0]?dm[0].dice:null,type:dm[0]?dm[0].type:null,damage:dm,save,half:/half as much damage/i.test(txt),attack:atk,scaling:sc,classes:cls,
    castingTime:ct,duration:dur,concentration:!!d0.concentration,ritual:!!(x.meta&&x.meta.ritual),components:['v','s','m'].filter(k=>c[k]).map(k=>k.toUpperCase()),
    material:typeof c.m==='string'?c.m:c.m&&c.m.text||'',higher:fl5(x.entriesHigherLevel).replace(/^Using a Higher-Level Spell Slot\. /,''),desc:txt}}

/* --------- potwory --------- */
const PB5=cr=>{const n=cr==='1/8'?0.125:cr==='1/4'?0.25:cr==='1/2'?0.5:+cr||0;return n<5?2:n<9?3:n<13?4:n<17?5:n<21?6:n<25?7:n<29?8:9};
function lst5(v){return(Array.isArray(v)?v:[]).flatMap(e=>typeof e==='string'?[e]:e&&Array.isArray(e.resist||e.immune||e.vulnerable||e.conditionImmune)?lst5(e.resist||e.immune||e.vulnerable||e.conditionImmune):[])}
function spc5(sc){const L=[fl5(sc.headerEntries)];const ids=[];const grab=a=>a.forEach(s=>{const m=/\{@spell ([^}|]+)/.exec(typeof s==='string'?s:(s&&s.entry)||'');if(m)ids.push(sl5(m[1]))});
  if(sc.will){grab(sc.will);if(!(sc.hidden||[]).includes('will'))L.push('At will: '+sc.will.map(fl5).join(', '))}
  Object.entries(sc.daily||{}).forEach(([k,v])=>{grab(v);if(!(sc.hidden||[]).includes('daily'))L.push(`${parseInt(k)}/Day${/e/.test(k)?' each':''}: `+v.map(fl5).join(', '))});
  Object.entries(sc.legendary||{}).forEach(([k,v])=>grab(v));
  Object.entries(sc.spells||{}).forEach(([lv,o])=>{grab(o.spells||[]);L.push(`${lv==='0'?'Cantrips':'Level '+lv+(o.slots?' ('+o.slots+' slots)':'')}: `+(o.spells||[]).map(fl5).join(', '))});
  if(sc.footerEntries)L.push(fl5(sc.footerEntries));return{text:sc.name+'. '+L.filter(Boolean).map((l,i)=>i&&!/[.;:]$/.test(L[0])?l:l).join(' ').replace(/(\w|\)) (At will:|\d\/Day|Cantrips:|Level \d)/g,'$1; $2'),ids}}
function mo5(x){const cr=typeof x.cr==='object'?x.cr&&x.cr.cr:x.cr;const dex=Math.floor(((x.dex||10)-10)/2);
  const ini=typeof x.initiative==='number'?x.initiative:x.initiative&&x.initiative.initiative!=null?x.initiative.initiative:dex+(x.initiative&&x.initiative.proficiency?PB5(cr)*x.initiative.proficiency:0);
  const sp=x.speed||{};const spd=['walk','burrow','climb','fly','swim'].filter(k=>sp[k]!=null).map(k=>{const v=sp[k];const n=typeof v==='object'?v.number+(v.condition?' '+r5(v.condition):''):v;return(k==='walk'?'':k[0].toUpperCase()+k.slice(1)+' ')+n+' ft.'+(k==='fly'&&sp.canHover?' (hover)':'')}).join(', ');
  const ac=(x.ac||[])[0];const typ=typeof x.type==='object'?x.type.type+(x.type.tags&&x.type.tags.length?' ('+x.type.tags.map(t=>typeof t==='string'?t:t.tag).join(', ')+')':''):x.type;
  const ent=a=>(a||[]).map(e=>(e.name?r5(e.name)+'. ':'')+fl5(e.entries)).filter(Boolean);
  const out={traits:ent(x.trait),actions:ent(x.action),bonusActions:ent(x.bonus),reactions:ent(x.reaction),legendary:ent(x.legendary)};const ids=[];
  (x.spellcasting||[]).forEach(s=>{const r=spc5(s);ids.push(...r.ids);const k={action:'actions',bonus:'bonusActions',reaction:'reactions',legendary:'legendary'}[s.displayAs]||'traits';out[k].push(r.text)});
  const sk=Object.entries(x.skill||{}).filter(([k])=>k!=='other').map(([k,v])=>k[0].toUpperCase()+k.slice(1)+' '+v).join(', ');
  const sv=Object.entries(x.save||{}).map(([k,v])=>k[0].toUpperCase()+k.slice(1)+' '+v).join(', ');
  return Object.assign({id:sl5(x.name),name:x.name,cr:String(cr??''),hp:(x.hp&&(x.hp.average||+x.hp.special))||1,ac:typeof ac==='object'?ac.ac:+ac||10,hitDice:x.hp&&x.hp.formula?x.hp.formula.replace(/\s/g,''):'',
    size:(x.size||[]).map(s=>B5.SZ[s]||s).join(' or '),type:typ?typ[0].toUpperCase()+typ.slice(1):'',alignment:(x.alignment||[]).map(a=>typeof a==='string'?B5.AL[a]||a:'').filter(Boolean).join(' '),speed:spd,
    stats:{str:x.str,dex:x.dex,con:x.con,int:x.int,wis:x.wis,cha:x.cha},initiative:ini,
    senses:[].concat(x.senses||[]).map(r5).concat(['Passive Perception '+(x.passive||10)]).join(', '),languages:(x.languages||[]).map(r5).join(', '),
    resist:lst5(x.resist),vulnerable:lst5(x.vulnerable),immune:lst5(x.immune),conditionImmunities:lst5(x.conditionImmune),spells:[...new Set(ids)],
    desc:[sv&&'Saving Throws: '+sv,sk&&'Skills: '+sk].filter(Boolean).join('\n')},out,
    x.summonedBySpell?{summonSpell:sl5(ref5(x.summonedBySpell)),summonLvl:x.summonedBySpellLevel||0}:{},x.summonedByClass?{summonClass:ref5(x.summonedByClass).toLowerCase()}:{},
    ac&&typeof ac==='object'&&ac.special?{acF:r5(ac.special)}:{},x.hp&&x.hp.special?{hpF:r5(x.hp.special)}:{},x.pbNote?{pbNote:r5(x.pbNote)}:{})}

/* --------- przedmioty --------- */
function it5(x,base){const ty=ref5(x.type);const b=base||{};const g=k=>x[k]!=null?x[k]:b[k];const bt=ref5(g('type'));
  const isW=!!(x.weapon||b.weapon||bt==='M'||bt==='R'),isA=['LA','MA','HA'].includes(bt),isS=bt==='S';
  const rar=String(x.rarity||'none');const magic=!['none','unknown',''].includes(rar)&&rar!=='unknown (magic)'||!!x.reqAttune||!!x.wondrous;
  const kind=isW?'weapon':isA?'armor':isS?'shield':['P','SC','A','AF','EXP','FD'].includes(ty)?'consumable':magic?'magic':'gear';
  const bonus=+String(g('bonusWeapon')||(isA||isS?g('bonusAc'):'')||'0').replace('+','')||0;
  const healM=/regains? (?:\{@dice )?(\d+d\d+(?: ?\+ ?\d+)?)\}? (?:\{@variantrule )?Hit Points/.exec(JSON.stringify(x.entries||''));
  const at=x.reqAttune;const o={id:sl5(x.name),name:x.name,kind,cat:isW?g('weaponCategory')||'simple':isA?{LA:'light',MA:'medium',HA:'heavy'}[bt]:isS?'shield':'',
    weight:+g('weight')||0,cost:(+g('value')||0)/100,rarity:rar==='none'?'':rar,attune:!!at,attuneBy:typeof at==='string'?r5(at).replace(/^by an? /,''):'',
    tool:['AT','T','INS','GS'].includes(ty),note:'',desc:fl5(x.entries||b.entries),bonus:Math.min(3,bonus)};
  if(isW)Object.assign(o,{dice:g('dmg1')||null,dtype:B5.DT[g('dmgType')]||null,props:(g('property')||[]).map(p=>B5.PROP[ref5(typeof p==='object'?p.uid:p)]).filter(Boolean),vers:g('dmg2')||null,range:g('range')||'',ranged:bt==='R',mastery:ref5((g('mastery')||[])[0]).toLowerCase()});
  if(isA||isS)Object.assign(o,{base:+g('ac')||0,dexMax:bt==='MA'?2:bt==='HA'?0:null,str:+g('strength')||0,stealth:!!g('stealth')});
  if(isA||isS){if(o.dexMax==null)delete o.dexMax}
  if(!isA&&!isS&&x.bonusAc)o.acBonus=+String(x.bonusAc).replace('+','');if(x.bonusSavingThrow)o.saveBonus=+String(x.bonusSavingThrow).replace('+','');
  if(x.bonusSpellAttack)o.spellAtk=+String(x.bonusSpellAttack).replace('+','');if(x.bonusSpellSaveDc)o.spellDc=+String(x.bonusSpellSaveDc).replace('+','');
  if(healM&&ty==='P')o.heal=healM[1].replace(/\s/g,'');return o}
function mv5(v,bases){const inh=v.inherits||{};const req=v.requires||[],exc=v.excludes||{};
  const ok=b=>req.some(r=>Object.entries(r).every(([k,val])=>k==='type'?ref5(b.type)===ref5(val):b[k]===val))&&!Object.entries(exc).some(([k,val])=>Array.isArray(val)?val.some(z=>ref5(b[k]).toLowerCase()===ref5(z).toLowerCase()):b[k]===val||(k==='name'&&String(b.name).toLowerCase()===String(val).toLowerCase()));
  return bases.filter(b=>!b.age&&ok(b)).map(b=>{const nm=(inh.namePrefix||'')+b.name+(inh.nameSuffix||'');const x=Object.assign({},b,inh,{name:nm,type:b.type,entries:inh.entries});
    String(JSON.stringify(x.entries||[])).replace(/\{=(\w+)\}/g,'');x.entries=JSON.parse(JSON.stringify(inh.entries||[]).replace(/\{=bonusWeapon\}/g,inh.bonusWeapon||'').replace(/\{=bonusAc\}/g,inh.bonusAc||'').replace(/\{=dmgType\}/g,B5.DT[b.dmgType]||''));
    const o=it5(x,b);o.id=sl5(nm);return o})}

/* --------- gatunki --------- */
function asp5(a){/* additionalSpells → {cantrips, spells:[{id,level}]} */const c=[],s=[];if(!a)return{cantrips:c,spells:s};
  Object.entries(a.known||{}).forEach(([lv,v])=>(Array.isArray(v)?v:[]).forEach(z=>{if(typeof z==='string'){if(/#c$/.test(z)||+lv===1&&!a.innate)c.push(sl5(ref5(z)));else s.push({id:sl5(ref5(z)),level:+lv||1})}}));
  Object.entries(a.innate||{}).forEach(([lv,v])=>{const all=Array.isArray(v)?v:Object.values(v.daily||{}).flat().concat(v.will||[]);all.forEach(z=>{if(typeof z==='string')s.push({id:sl5(ref5(z)),level:+lv||1})})});
  Object.entries(a.prepared||{}).forEach(([lv,v])=>(Array.isArray(v)?v:[]).forEach(z=>{if(typeof z==='string')s.push({id:sl5(ref5(z)),level:+lv||1})}));return{cantrips:c,spells:s}}
function ra5(x,dup){const sz=(x.size||['M']).map(s=>B5.SZ[s]||s);const txt=JSON.stringify(x.entries||'');const id=dup?sl5(x.name+' '+x.source):sl5(x.name);
  const res=(x.resist||[]).filter(r=>typeof r==='string');const ch=[];const rc=(x.resist||[]).find(r=>r&&r.choose);
  if(rc)ch.push({id:'resist',label:'Damage Resistance',options:rc.choose.from.map(d=>({id:d,name:d[0].toUpperCase()+d.slice(1),resist:[d]}))});
  const AS=x.additionalSpells||[];let can=[];if(AS.length>1&&AS.every(a=>a.name))ch.push({id:'lineage',label:'Lineage',options:AS.map(a=>{const r=asp5(a);return{id:sl5(a.name),name:a.name,cantrips:r.cantrips,spells:r.spells}})});
  else if(AS[0]){const r=asp5(AS[0]);can=r.cantrips;if(r.spells.length)ch.push({id:'spells',label:'Spells',options:[{id:'base',name:x.name,spells:r.spells}]})}
  const spd=typeof x.speed==='object'?x.speed.walk||30:x.speed||30;
  return{id,name:dup?`${x.name} (${x.source})`:x.name,size:sz.includes('Medium')?'Medium':sz[0],sizeChoice:sz.length>1?sz:[],speed:spd,darkvision:x.darkvision||0,
    hpPerLevel:/Hit Points?(?:\|[^}]*)?\} maximum increases by 1, and it increases by 1 again whenever you gain a level/.test(txt)?1:0,resist:res,cantrips:can,extraOriginFeat:!!(x.feats&&x.feats.length),
    traits:(x.entries||[]).filter(e=>e&&e.name).map(e=>({name:r5(e.name),text:fl5(e.entries).slice(0,1200)})),choices:ch.slice(0,4)}}

/* --------- pochodzenia --------- */
function bg5(x){const ab=((x.ability||[])[0]||{}).choose;const fr=ab&&ab.weighted?ab.weighted.from:ab&&ab.from||[];const fk=Object.keys((x.feats||[])[0]||{})[0]||'';const fn=fk.split('|')[0];
  const eq=((x.startingEquipment||[])[0])||{};const opt=k=>{const o={items:[],gp:0};(eq[k]||[]).forEach(z=>{if(typeof z==='string')o.items.push([sl5(ref5(z)),1]);else if(z.item)o.items.push([sl5(ref5(z.item)),z.quantity||1].concat(z.displayName?[z.displayName]:[]));else if(z.value)o.gp+=z.value/100;else if(z.special)o.items.push([sl5(z.special),z.quantity||1,z.special])});return o};
  return{id:sl5(x.name),name:x.name,abilities:fr.slice(0,3),feat:sl5(fn.split(';')[0]),featNote:(fn.split(';')[1]||'').trim().replace(/^./,c=>c.toUpperCase()),
    skills:Object.keys((x.skillProficiencies||[])[0]||{}).filter(k=>k!=='choose').map(sl5),tool:Object.keys((x.toolProficiencies||[])[0]||{}).filter(k=>k!=='choose').map(t=>({anyArtisansTool:"Artisan's Tools (any)",anyMusicalInstrument:'Musical Instrument (any)',anyGamingSet:'Gaming Set (any)'}[t]||t.replace(/(^|\s)\w/g,c=>c.toUpperCase()))).join(', '),
    desc:'',equipment:Object.keys(eq).filter(k=>/^[A-Z]$/.test(k)).sort().map(opt)}}

/* --------- podklasy --------- */
function sc5(x,feats){const fs=feats.filter(f=>f.className===x.className&&f.subclassShortName===x.shortName&&f.subclassSource===x.source).sort((a,b)=>a.level-b.level);
  const lv=fs.length?fs[0].level:3;const intro=fs.find(f=>f.name===x.name&&f.level===lv);
  const sp=[];Object.entries(((x.additionalSpells||[])[0]||{}).prepared||{}).forEach(([l,v])=>{const ids=(Array.isArray(v)?v:[]).filter(z=>typeof z==='string').map(z=>sl5(ref5(z)));if(ids.length)sp.push({level:+l,ids})});
  return{id:sl5(x.className+' '+x.shortName),name:x.name,class:x.className.toLowerCase(),level:lv,desc:intro?fl5(intro.entries).slice(0,1500):'',
    features:fs.filter(f=>f!==intro).map(f=>({level:f.level,name:r5(f.name),text:fl5(f.entries).slice(0,4000)})),spells:sp}}

/* --------- fluff --------- */
function fluff5(list){const m=new Map();cp5(list||[]).forEach(f=>{const t=fl5(f.entries||[]).trim();if(t)m.set((f.name+'|'+f.source).toLowerCase(),t.slice(0,4000))});return m}

/* --------- całość: pliki → paczki (jedna na książkę) --------- */
function convExt(files,opt){opt=opt||{};const J=p=>files[p];const S=new Set(opt.books||[]);
  if(!S.size)pick24(files).ok.forEach(b=>S.add(b));
  const LG=new Set(opt.legacy||[]);const isLg=x=>x&&LG.has(x.source);
  /* wpis z książki Legacy wchodzi tylko, gdy nie ma wersji 2024 (przedruku) */
  const in24=x=>x&&(S.has(x.source)||LG.has(x.source)&&!(x.reprintedAs&&x.reprintedAs.length));const skip=(kind,x)=>opt.skipSrd!==false&&B5.SRD_KINDS.includes(kind)&&!!x.srd52;
  const P={};const pk=b=>{if(P[b])return P[b];const nm=(typeof BOOK_NAMES!=='undefined'&&BOOK_NAMES[b])||b,lg=LG.has(b);
    return P[b]={format:'dndmates-pack',version:1,name:(lg?'Legacy: ':'Import: ')+nm,source:(lg?'Legacy (':'Import (')+b+')',book:b,legacy:lg,spells:[],monsters:[],feats:[],species:[],backgrounds:[],items:[],subclasses:[]}};
  const stats={skipSrd:0,skipOther:0,skipLegacy:0};const LG_SUF=['items','feats','species','subclasses'];const SRCX=new WeakMap();const put=(kind,x,o)=>{if(isLg(x)){if(kind==='backgrounds'){stats.skipLegacy=(stats.skipLegacy||0)+1;return}o.legacy=1;if(LG_SUF.includes(kind)&&!/Legacy\)$/.test(o.name)){const t=' ('+x.source+')';o.name=o.name.endsWith(t)?o.name.slice(0,-t.length)+' ('+x.source+', Legacy)':o.name+' (Legacy)'}if(kind==='subclasses')lgShift(o)}
    SRCX.set(o,x);o.book=x.source;if(x.page)o.fsrc=x.source+' p.'+x.page;pk(x.source)[kind].push(o)};
  const keys=Object.keys(files);const many=re=>keys.filter(k=>re.test(k)).flatMap(k=>Object.values(files[k]||{}).filter(Array.isArray).flat());
  /* czary */
  const look=J('generated/gendata-spell-source-lookup.json')||{};const sFl=fluff5(many(/^spells\/fluff-spells-.*\.json$/));
  cp5(many(/^spells\/spells-.*\.json$/)).filter(in24).forEach(x=>{if(skip('spells',x)){stats.skipSrd++;return}const o=sp5(x,look);const f=sFl.get((x.name+'|'+x.source).toLowerCase());if(f)o.fluff=f;put('spells',x,o)});
  /* potwory */
  const mFl=fluff5(keys.filter(k=>/^bestiary\/fluff-bestiary-.*\.json$/.test(k)).flatMap(k=>(files[k]||{}).monsterFluff||[]));
  cp5(keys.filter(k=>/^bestiary\/bestiary-.*\.json$/.test(k)).flatMap(k=>(files[k]||{}).monster||[])).filter(in24).forEach(x=>{if(skip('monsters',x)&&!x.summonedBySpell){stats.skipSrd++;return}const o=mo5(x);const f=mFl.get((x.name+'|'+x.source).toLowerCase());if(f){o.fluff=f}put('monsters',x,o)});
  /* przedmioty */
  const bases=((J('items-base.json')||{}).baseitem||[]).filter(b=>b.source==='XPHB'||S.has(b.source)&&!b.reprintedAs);const bBy=new Map(bases.map(b=>[(b.name+'|'+b.source).toLowerCase(),b]));
  const iFl=fluff5((J('fluff-items.json')||{}).itemFluff);const have=new Set(opt.haveItems||[]);
  bases.filter(in24).forEach(x=>{const o=it5(x);if(have.has(o.id)){stats.skipOther++;return}put('items',x,o)});
  cp5((J('items.json')||{}).item||[]).filter(in24).forEach(x=>{const b=x.baseItem?bBy.get(x.baseItem.toLowerCase().replace(/\|?$/,'')+(x.baseItem.includes('|')?'':'|phb'))||bBy.get(ref5(x.baseItem).toLowerCase()+'|xphb'):null;const o=it5(x,b);const f=iFl.get((x.name+'|'+x.source).toLowerCase());if(f)o.fluff=f;put('items',x,o)});
  ((J('magicvariants.json')||{}).magicvariant||[]).filter(v=>v.inherits&&S.has(v.inherits.source)).forEach(v=>mv5(v,bases.filter(b=>b.source==='XPHB')).forEach(o=>{o.book=v.inherits.source;o.fsrc=v.inherits.source+(v.inherits.page?' p.'+v.inherits.page:'');pk(v.inherits.source).items.push(o)}));
  /* gatunki */
  const rFl=fluff5((J('fluff-races.json')||{}).raceFluff);const races=cp5((J('races.json')||{}).race||[]).filter(in24);const cntN={};races.forEach(x=>cntN[x.name]=(cntN[x.name]||0)+1);
  const FLO={species:{},backgrounds:{}};races.forEach(x=>{if(skip('species',x)){stats.skipSrd++;const f=rFl.get((x.name+'|'+x.source).toLowerCase());if(f)FLO.species[ra5(x,false).id]=f;return}const o=ra5(x,cntN[x.name]>1&&x.source!=='XPHB');const f=rFl.get((x.name+'|'+x.source).toLowerCase());if(f)o.fluff=f;put('species',x,o)});
  /* pochodzenia */
  const bFl=fluff5((J('fluff-backgrounds.json')||{}).backgroundFluff);
  cp5((J('backgrounds.json')||{}).background||[]).filter(in24).forEach(x=>{if(skip('backgrounds',x)){stats.skipSrd++;const f=bFl.get((x.name+'|'+x.source).toLowerCase());if(f)FLO.backgrounds[bg5(x).id]=f;return}const o=bg5(x);const f=bFl.get((x.name+'|'+x.source).toLowerCase());if(f)o.fluff=f;put('backgrounds',x,o)});
  /* featy (konwerter featów z m42–m45) */
  const fFl=fluff5((J('fluff-feats.json')||{}).featFluff);const fe=((J('feats.json')||{}).feat||[]).filter(in24);
  const hf=new Set(opt.haveFeats||[]);if(fe.length&&typeof from5e==='function'){fe.forEach(x=>{if(skip('feats',x)){stats.skipSrd++;return}if(hf.has(sl5(x.name))){stats.keptFeats=(stats.keptFeats||0)+1;return}const p=from5e([x]);const o=p&&p.feats&&p.feats[0];if(!o)return;const f=fFl.get((x.name+'|'+x.source).toLowerCase());if(f)o.fluff=f;put('feats',x,o)})}
  /* podklasy (tylko 12 klas z PHB 2024) */
  const clsF=keys.filter(k=>/^class\/class-.*\.json$/.test(k));const scs=clsF.flatMap(k=>(files[k]||{}).subclass||[]),scf=clsF.flatMap(k=>(files[k]||{}).subclassFeature||[]);
  cp5(scs).filter(in24).forEach(x=>{if(!(x.classSource==='XPHB'||isLg(x)&&x.classSource==='PHB')||!B5.CLS.includes(String(x.className).toLowerCase())){stats.skipOther++;return}put('subclasses',x,sc5(x,scf))});
  /* sprzątanie: wpisy-szablony przedmiotów ({#itemEntry …}) i znaczniki, które zostały w polach poza głównym tekstem */
  const IE=new Map();((J('items-base.json')||{}).itemEntry||[]).forEach(e=>IE.set((e.name+'|'+e.source).toLowerCase(),e.entriesTemplate||e.entries||[]));
  const fixStr=(v,it)=>{if(typeof v!=='string'||!/\{[@#]/.test(v))return v;
    v=v.replace(/\{#itemEntry ([^|}]+)\|?([^}]*)\}/g,(_,n,src)=>{const t=IE.get((n+'|'+(src||'XDMG')).toLowerCase())||[...IE.entries()].find(([k])=>k.startsWith(n.toLowerCase()+'|'))?.[1];if(!t)return'';
      return fl5(t).replace(/\{\{(?:\w+ )?item\.(\w+)\}\}/g,(_,k)=>{const x=it&&it[k];return Array.isArray(x)?x.join(', '):x!=null?String(x):''})});
    return r5(v)};
  const fixObj=(o,it)=>{if(Array.isArray(o))return o.map(x=>fixObj(x,it));if(!o||typeof o!=='object')return fixStr(o,it);for(const k of Object.keys(o))o[k]=fixObj(o[k],it);return o};
  Object.values(P).forEach(p=>['spells','monsters','feats','species','backgrounds','items','subclasses'].forEach(k=>p[k].forEach(x=>fixObj(x,SRCX.get(x)||x))));
  /* Legacy bez dubli: wpis, który ma już wersję 2024 (w tym imporcie albo w grze) albo powtarza się w innej starszej książce, odpada */
  if(LG.size){const K=['spells','monsters','feats','species','items','subclasses'],have={};K.forEach(k=>{have[k]=new Set(((opt.haveIds||{})[k])||[]);Object.values(P).filter(p=>!p.legacy).forEach(p=>p[k].forEach(x=>have[k].add(x.id)))});
    Object.values(P).filter(p=>p.legacy).forEach(p=>K.forEach(k=>{p[k]=p[k].filter(x=>{if(have[k].has(x.id)){stats.skipLegacy++;return false}have[k].add(x.id);return true})}))}
  /* opisy fabularne do wpisów, które są już w SRD (same opisy, bez mechaniki) — doklejane do istniejących wpisów */
  {const ps=Object.values(P).filter(p=>B5.SRD_KINDS.concat(['items','subclasses']).some(k=>p[k].length));const host=ps.find(p=>/XPHB/i.test(p.id||''))||ps[0];if(host&&(Object.keys(FLO.species).length||Object.keys(FLO.backgrounds).length))host.fluffs=FLO}
  return{packs:Object.values(P).filter(p=>B5.SRD_KINDS.concat(['items','subclasses']).some(k=>p[k].length)),stats,books:[...S]}}

/* ================= w grze: import folderu ================= */
if(typeof document!=='undefined'){
const N5=(()=>{try{return JSON.parse(localStorage.getItem('dmBookNames')||'{}')}catch(e){return{}}})();Object.keys(N5).forEach(k=>{if(!BOOK_NAMES[k])BOOK_NAMES[k]=N5[k]});
const _cp46=cleanPack;cleanPack=function(raw){const out=_cp46(raw);try{if(raw&&raw.format==='dndmates-pack'){
  ['spells','monsters','feats','species','backgrounds','items','subclasses'].forEach(k=>{if(!Array.isArray(out[k]))return;const src=Array.isArray(raw[k])?new Map(raw[k].filter(x=>x&&x.id).map(x=>[x.id,x])):new Map();
    out[k].forEach(x=>{const r=src.get(x.id)||{};const b=typeof r.book==='string'?r.book:typeof raw.book==='string'?raw.book:'';if(b&&!x.book)x.book=b.slice(0,12);if(typeof r.fsrc==='string'&&!x.fsrc)x.fsrc=r.fsrc.slice(0,40);if(r.legacy||raw.legacy===true)x.legacy=1})});
  if(raw.legacy===true)out.legacy=true;
  if(raw.bookNames&&typeof raw.bookNames==='object'){Object.entries(raw.bookNames).slice(0,200).forEach(([k,v])=>{if(typeof v==='string'&&/^[\w-]{1,20}$/.test(k)){N5[k]=v.slice(0,80);if(!BOOK_NAMES[k])BOOK_NAMES[k]=N5[k]}});try{localStorage.setItem('dmBookNames',JSON.stringify(N5))}catch(e){}}
  if(typeof raw.book==='string')out.book=raw.book.slice(0,12);if(typeof raw.pid==='string')out.id=raw.pid.slice(0,40)}}catch(e){console.error(e)}return out};
const W5=k=>/^(books|adventures|items|items-base|magicvariants|races|backgrounds|feats|fluff-(items|races|backgrounds|feats))\.json$/.test(k)||k==='generated/gendata-spell-source-lookup.json'||/^class\/class-[^/]*\.json$/.test(k)||/^(spells|bestiary)\/(index|fluff-index)\.json$/.test(k);
const extPath=f=>{const p=String(f.__path||f.webkitRelativePath||f.name).replace(/\\/g,'/').replace(/^\//,'');const i=p.lastIndexOf('data/');if(i>=0)return p.slice(i+5);
  if(p.includes('/'))return p.split('/').slice(1).join('/');const n=p;if(/^(fluff-)?spells-.*\.json$/.test(n))return'spells/'+n;if(/^(fluff-)?bestiary-.*\.json$/.test(n))return'bestiary/'+n;if(/^class-.*\.json$/.test(n))return'class/'+n;if(/^gendata-/.test(n))return'generated/'+n;return n};
/* usuwa zaimportowane książki spoza oficjalnej linii 2024 (także te z dawnych importów); keep: kody z bieżącego importu */
const ibCatalogSafe=()=>{try{return typeof ibCatalog==='function'?ibCatalog():(CAT.items||[])}catch(e){return CAT.items||[]}};
async function purge24(keep){PK_ALL=true;let all=[];try{all=await packsOp('readonly',s=>s.getAll())}finally{PK_ALL=false}const gone=[];
  for(const p of all){const id=String(p.id||'');if(!/^5e-/.test(id))continue;const b=String(p.book||id.slice(3));if(keep?keep.has(b):is24(b,BOOK_NAMES[b]||N5[b]))continue;
    try{await packsOp('readwrite',s=>s.delete(id));gone.push(BOOK_NAMES[b]||N5[b]||b)}catch(e){console.error(e)}}
  if(gone.length)say(tr('i5Purge',esc(gone.join(', '))),'sys');return gone.length}
/* sprzątanie przy pierwszym wczytaniu katalogu: dawne importy spoza linii 2024 znikają, zanim trafią do gry */
{let p24=0;const _lc46p=loadCatalog;loadCatalog=async function(){if(!p24){p24=1;try{await purge24()}catch(e){console.error(e)}}return _lc46p.apply(this,arguments)}}
/* wybór starszych książek (Legacy): domyślnie nic nie jest zaznaczone */
function legacyPick(list){return new Promise(res=>{const ov=hE('div',{id:'lgPick'});const box=hE('div',{className:'libp lgBox'});ov.append(box);
  const sel=new Set();const cnt=hE('span');const go=hE('button',{className:'primary'});const upd=()=>{go.textContent=tr('lgGo',sel.size);go.disabled=!sel.size};
  const q=hE('input',{type:'search',placeholder:tr('lgFind')});const L=hE('div',{className:'lgList'});
  const rows=list.map(b=>{const cb=hE('input',{type:'checkbox'});cb.onchange=()=>{cb.checked?sel.add(b.code):sel.delete(b.code);upd()};
    const row=hE('label',{className:'lgRow'},cb,hE('span',{textContent:b.name}),hE('small',{textContent:b.pub.slice(0,4)}));row.dataset.k=b.kind;row.dataset.n=b.name.toLowerCase();return{b,row,cb}});
  [['b',tr('lgBooks')],['a',tr('lgAdv')]].forEach(([k,t])=>{const rs=rows.filter(x=>x.b.kind===k);if(!rs.length)return;L.append(hE('h4',{textContent:t+' ('+rs.length+')'}));rs.forEach(x=>L.append(x.row))});
  const vis=()=>rows.filter(x=>!x.row.hidden);q.oninput=()=>{const v=q.value.trim().toLowerCase();rows.forEach(x=>x.row.hidden=!!v&&!x.row.dataset.n.includes(v));L.querySelectorAll('h4').forEach(h=>{let n=h.nextElementSibling,any=false;while(n&&n.tagName!=='H4'){if(!n.hidden)any=true;n=n.nextElementSibling}h.hidden=!any})};
  const all=hE('button',{textContent:tr('lgAll')});all.onclick=()=>{vis().forEach(x=>{x.cb.checked=true;sel.add(x.b.code)});upd()};
  const none=hE('button',{textContent:tr('lgNone')});none.onclick=()=>{vis().forEach(x=>{x.cb.checked=false;sel.delete(x.b.code)});upd()};
  const skip=hE('button',{textContent:tr('lgSkip')});const done=v=>{ov.remove();document.removeEventListener('keydown',esc_);res(v)};const esc_=e=>{if(e.key==='Escape'){e.stopPropagation();done([])}};
  skip.onclick=()=>done([]);go.onclick=()=>done([...sel]);document.addEventListener('keydown',esc_);
  box.append(hE('div',{className:'libh'},hE('h1',{textContent:tr('lgH')})),hE('div',{className:'smd',textContent:tr('lgNote')}),hE('div',{className:'lgBar'},q,all,none),L,hE('div',{className:'lgFoot'},skip,go));
  upd();document.body.append(ov);q.focus()})}
async function impFolder(list){const all=[...list].map(f=>[extPath(f),f]);
  const files={};const rd=async([k,f])=>{try{files[k]=JSON.parse(await f.text())}catch(e){}};
  await Promise.all(all.filter(([k])=>W5(k)).map(rd));
  if(!Object.keys(files).length&&!all.some(([k])=>/^(spells|bestiary)\//.test(k)))return say(tr('i5NoData'),'sys');
  const P24=pick24(files),S=P24.ok;if(P24.skip.length)say(tr('i5Skip',P24.skip.length,esc(P24.skip.slice(0,12).join(', ')+(P24.skip.length>12?' …':''))),'sys');
  const LGc=pickLegacy(files,S),LG=new Set(LGc.length?await legacyPick(LGc):[]);
  const nm={};[['books.json','book'],['adventures.json','adventure']].forEach(([f,k])=>((files[f]||{})[k]||[]).forEach(b=>{if((S.has(b.source||b.id)||LG.has(b.source||b.id))&&!nm[b.source||b.id])nm[b.source||b.id]=b.name}));Object.assign(N5,nm);Object.keys(nm).forEach(k=>{if(!BOOK_NAMES[k])BOOK_NAMES[k]=nm[k]});try{localStorage.setItem('dmBookNames',JSON.stringify(N5))}catch(e){}
  /* czary i potwory: tylko pliki książek 2024 (wg index.json) */
  const inS=s=>S.has(s)||LG.has(s);const idx=(d)=>Object.entries(files[d+'/index.json']||{}).filter(([s])=>inS(s)).map(([,f])=>d+'/'+f),fidx=(d)=>Object.entries(files[d+'/fluff-index.json']||{}).filter(([s])=>inS(s)).map(([,f])=>d+'/'+f);
  const need=new Set(idx('spells').concat(fidx('spells'),idx('bestiary'),fidx('bestiary')));
  ['spells','bestiary'].forEach(d=>{if(!files[d+'/index.json'])all.forEach(([k])=>{if(k.startsWith(d+'/'))need.add(k)})});await Promise.all(all.filter(([k])=>need.has(k)).map(rd));
  say(tr('i5Read',Object.keys(files).length),'sys');
  PK_ALL=true;let old=[];try{old=await packsOp('readonly',s=>s.getAll())}finally{PK_ALL=false}
  const mine=old.filter(p=>!/^5e-/.test(p.id||''));const haveFeats=mine.flatMap(p=>(p.feats||[]).filter(f=>f.effects&&f.effects.length).map(f=>f.id));
  const haveSrd=mine.some(p=>(p.monsters||[]).some(m=>m.id==='aboleth'))||CAT.monsters.some(m=>m.id==='aboleth');
  const haveItems=(CAT.items||[]).filter(i=>!i.src||!/^Import/.test(i.src)).map(i=>i.id);
  const haveIds={};['spells','monsters','feats','species','items','subclasses'].forEach(k=>{haveIds[k]=(k==='items'?ibCatalogSafe():CAT[k]||[]).filter(x=>x&&!/^Legacy: /.test(x.src||'')).map(x=>x.id)});
  const R=convExt(files,{books:[...S],legacy:[...LG],skipSrd:haveSrd,haveFeats,haveItems,haveIds});let n=0;
  for(const p of R.packs){p.pid=(p.legacy?'5l-':'5e-')+p.book;try{const c=cleanPack(p);await packsOp('readwrite',s=>s.put(c));n++;
    say(tr('i5Pack',esc(c.name),c.spells.length,c.monsters.length,c.feats.length,(c.items||[]).length,(c.species||[]).length,(c.backgrounds||[]).length,(c.subclasses||[]).length),'sys')}catch(x){say(tr('importFail',esc(p.name),esc(x.message)),'sys')}}
  await purge24(new Set(R.packs.filter(p=>!p.legacy).map(p=>p.book)));
  if(LG.size)say(tr('i5Legacy',R.packs.filter(p=>p.legacy).length,R.stats.skipLegacy||0),'sys');
  say(tr('i5Done',n,R.stats.skipSrd,R.stats.keptFeats||0),'sys');packsRender()}
const lb=document.querySelector('#packModal .libh label.btn');if(lb){const l2=document.createElement('label');l2.className='btn';l2.id='l5e';l2.title='';
  const sp=document.createElement('span');sp.dataset.i='i5Btn';const inp=document.createElement('input');inp.type='file';inp.id='f5e';inp.hidden=true;inp.multiple=true;inp.setAttribute('webkitdirectory','');inp.setAttribute('directory','');
  inp.onchange=async e=>{const fs=e.target.files;e.target.value&&0;try{say(tr('i5Start'),'sys');await impFolder(fs)}catch(x){console.error(x);say(tr('importFail','folder',esc(x.message)),'sys')}e.target.value=''};
  l2.append(sp,inp);lb.after(l2)}
/* standardowy „Importuj paczkę”: paczki gry + pliki/foldery z danymi w zewnętrznym formacie */
const EXT_KEYS=['spell','monster','feat','race','subrace','background','item','baseitem','magicvariant','class','subclass','subclassFeature','book','adventure','monsterFluff','spellFluff','featFluff','raceFluff','backgroundFluff','itemFluff'];
/* plik o nietypowej nazwie: rozpoznaj po zawartości, żeby trafił do właściwego konwertera */
const EXT_GUESS=[['feat','feats.json'],['race','races.json'],['background','backgrounds.json'],['item','items.json'],['baseitem','items-base.json'],['magicvariant','magicvariants.json'],['book','books.json'],['adventure','adventures.json'],
  ['featFluff','fluff-feats.json'],['raceFluff','fluff-races.json'],['backgroundFluff','fluff-backgrounds.json'],['itemFluff','fluff-items.json'],['spellFluff','spells/fluff-spells-{n}'],['monsterFluff','bestiary/fluff-bestiary-{n}'],['spell','spells/spells-{n}'],['monster','bestiary/bestiary-{n}'],['class','class/class-{n}']];
function extGuess(j,name){const n=String(name||'file.json').replace(/[^\w.-]/g,'_').replace(/^(spells|bestiary|class|fluff)-/,'');const g=EXT_GUESS.find(([k])=>Array.isArray(j[k])&&j[k].length);return g?g[1].replace('{n}',/\.json$/i.test(n)?n:n+'.json'):null}
const isExtName=n=>/^(books|adventures|items|items-base|magicvariants|races|backgrounds|feats|index|fluff-index|fluff-[\w-]+|(fluff-)?spells-[\w-]+|(fluff-)?bestiary-[\w-]+|class-[\w-]+|gendata-[\w-]+)\.json$/.test(n);
const fp=$('#fPack');if(fp){const orig=fp.onchange;fp.onchange=async e=>{const list=[...e.target.files];const ext=[],own=[];
  for(const f of list){let isExt=isExtName(f.name);if(!isExt&&f.size<40*1024*1024){try{const j=JSON.parse(await f.text());isExt=!!(j&&typeof j==='object'&&j.format!=='dndmates-pack'&&EXT_KEYS.some(k=>Array.isArray(j[k])));if(isExt){const g=extGuess(j,f.name);if(g)try{f.__path='data/'+g}catch(x){}}}catch(x){}}(isExt?ext:own).push(f)}
  if(own.length){const dt=new DataTransfer();own.forEach(f=>dt.items.add(f));try{Object.defineProperty(e,'target',{value:{files:dt.files,set value(v){}},configurable:true})}catch(x){}await orig.call(fp,e)}
  if(ext.length){try{say(tr('i5Start'),'sys');await impFolder(ext)}catch(x){console.error(x);say(tr('importFail','folder',esc(x.message)),'sys')}}
  fp.value=''}}
/* przeciągnij folder albo pliki na okno Paczki */
async function dropFiles(dt){const out=[];const walk=(en,path)=>new Promise(ok=>{if(en.isFile)en.file(f=>{try{f.__path=path+f.name}catch(x){}out.push(f);ok()},()=>ok());
    else if(en.isDirectory){const r=en.createReader(),acc=[];const rd=()=>r.readEntries(async es=>{if(!es.length){for(const x of acc)await walk(x,path+en.name+'/');return ok()}acc.push(...es);rd()},()=>ok());rd()}else ok()});
  const ents=[...dt.items].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean);if(ents.length){for(const en of ents)await walk(en,'')}else out.push(...dt.files);return out}
const pm=$('#packModal');if(pm){pm.addEventListener('dragover',e=>{e.preventDefault();pm.classList.add('pkDrop')});pm.addEventListener('dragleave',e=>{if(e.target===pm)pm.classList.remove('pkDrop')});
  pm.addEventListener('drop',async e=>{e.preventDefault();pm.classList.remove('pkDrop');const fs=await dropFiles(e.dataTransfer);if(!fs.length)return;const own=[],ext=[];
    for(const f of fs){if(!/\.json$/i.test(f.name))continue;(isExtName(f.name)||/(^|\/)data\//.test(f.__path||'')?ext:own).push(f)}
    for(const f of own){try{const j=JSON.parse(await f.text());if(j&&typeof j==='object'&&j.format!=='dndmates-pack'&&EXT_KEYS.some(k=>Array.isArray(j[k]))){const g=extGuess(j,f.name);if(g)try{f.__path='data/'+g}catch(x){}ext.push(f);continue}const p=cleanPack(j);if(p.format!=='dndmates-pack'&&!p.name)continue;await packsOp('readwrite',s=>s.put(p));say(tr('imported',esc(p.name),p.spells.length,p.monsters.length,p.feats.length),'sys')}catch(x){ext.push(f)}}
    if(ext.length){say(tr('i5Start'),'sys');await impFolder(ext)}else packsRender()})}
addI18n({i5Btn:'📂 Data folder',i5Hint:'Import game packs or JSON data files — or drag a whole folder here. Import only data you have the rights to; files stay in your browser. From a data folder, only official publications for the 2024 rules are imported.',i5Start:'Reading the data folder…',i5Read:'Read {0} files. Converting the 2024 books…',i5NoData:'No known data files found (pick the “data” folder or JSON files from it).',
  i5Pack:'📚 {0}: {1} spells, {2} monsters, {3} feats, {4} items, {5} species, {6} backgrounds, {7} subclasses',lgH:'Older books (Legacy)',lgNote:'These publications predate the 2024 rules. You can import them anyway: their content is marked Legacy (item, feat, species and subclass names get “(Legacy)”), entries reprinted for 2024 are skipped so the 2024 version wins, older subclasses get their level 1–2 features at level 3, and older backgrounds are not imported.',
  lgTip:'From an older book (before the 2024 rules)',lgFind:'Search…',lgAll:'Select all',lgNone:'Clear',lgSkip:'Only 2024',lgGo:'Import {0} as Legacy',lgBooks:'Books',lgAdv:'Adventures',
  i5Legacy:'Legacy: {0} books imported; skipped {1} entries that have a 2024 version (or older backgrounds).',
  i5Skip:'Skipped {0} publications outside the official 2024 line: {1}',i5Purge:'Removed imported books outside the official 2024 line: {0}',i5Done:'Import done: {0} books. Skipped {1} SRD entries (you already have them) and {2} feats with your own mechanics.'},
 {i5Btn:'📂 Folder z danymi',i5Hint:'Importuj paczki gry albo pliki JSON z danymi — albo przeciągnij tu cały folder. Importuj tylko dane, do których masz prawa; pliki zostają w Twojej przeglądarce. Z folderu danych wczytywane są tylko oficjalne publikacje do zasad 2024.',i5Start:'Czytam folder z danymi…',i5Read:'Wczytano {0} plików. Przeliczam książki 2024…',i5NoData:'Nie znalazłem znanych plików z danymi (wskaż folder „data” albo pliki JSON z niego).',
  i5Pack:'📚 {0}: {1} czarów, {2} potworów, {3} featów, {4} przedmiotów, {5} gatunków, {6} pochodzeń, {7} podklas',lgH:'Starsze książki (Legacy)',lgNote:'Te publikacje są starsze niż zasady 2024. Możesz je mimo to zaimportować: ich zawartość jest oznaczona jako Legacy (przedmioty, featy, gatunki i podklasy dostają „(Legacy)” w nazwie), wpisy przedrukowane w 2024 są pomijane, więc wygrywa wersja 2024, starsze podklasy dostają cechy z poziomów 1–2 na 3. poziomie, a starszych pochodzeń nie importujemy.',
  lgTip:'Ze starszej książki (sprzed zasad 2024)',lgFind:'Szukaj…',lgAll:'Zaznacz wszystkie',lgNone:'Wyczyść',lgSkip:'Tylko 2024',lgGo:'Importuj {0} jako Legacy',lgBooks:'Książki',lgAdv:'Przygody',
  i5Legacy:'Legacy: zaimportowano {0} książek; pominięto {1} wpisów, które mają wersję 2024 (albo są starszymi pochodzeniami).',
  i5Skip:'Pominięto {0} publikacji spoza oficjalnej linii 2024: {1}',i5Purge:'Usunięto zaimportowane książki spoza oficjalnej linii 2024: {0}',i5Done:'Import gotowy: {0} książek. Pominięto {1} wpisów z SRD (już je masz) i {2} featów z Twoją mechaniką.'});
try{const h=$('#packModal .libh');if(h&&!$('#pkHint')){const d=document.createElement('div');d.id='pkHint';d.className='smd';d.dataset.i='i5Hint';h.after(d)}applyLang()}catch(e){}
}
if(typeof module!=='undefined')module.exports={convExt,is24,pick24,pickLegacy,lgShift,r5,fl5,sp5,mo5,it5,ra5,bg5,sc5,cp5,B5};
if(typeof document!=='undefined'&&typeof BACKGROUNDS!=='undefined'){const _lc46=loadCatalog;loadCatalog=async function(){const r=await _lc46.apply(this,arguments);try{if(BOOKS_OFF.size){const keep=BACKGROUNDS.filter(b=>!BOOKS_OFF.has(bookOf(b)));BACKGROUNDS.length=0;keep.forEach(b=>BACKGROUNDS.push(b))}}catch(e){}return r}}
