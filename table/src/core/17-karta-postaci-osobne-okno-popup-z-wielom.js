/* ---------- Karta postaci: osobne okno (popup) z wieloma postaciami; widok, umiejętności, ekwipunek ---------- */
const Q=q=>sdoc.querySelector(q),QA=q=>sdoc.querySelectorAll(q);
const bookRoot=()=>smBookSel==='#smBook'?sdoc.querySelector('#smBook'):$(smBookSel);
const SKILLS=[['acrobatics','Acrobatics','dex'],['animal-handling','Animal Handling','wis'],['arcana','Arcana','int'],['athletics','Athletics','str'],['deception','Deception','cha'],['history','History','int'],['insight','Insight','wis'],['intimidation','Intimidation','cha'],['investigation','Investigation','int'],['medicine','Medicine','wis'],['nature','Nature','int'],['perception','Perception','wis'],['performance','Performance','cha'],['persuasion','Persuasion','cha'],['religion','Religion','int'],['sleight-of-hand','Sleight of Hand','dex'],['stealth','Stealth','dex'],['survival','Survival','wis']];
const skName=k=>(SKILLS.find(x=>x[0]===k)||[k,k])[1];
/* biegłości w umiejętnościach (2024): klasa, pochodzenie, gatunek, featy; ekspertyzy z klas */
const ANY='*';
const CLASS_SK={barbarian:[2,['animal-handling','athletics','intimidation','nature','perception','survival']],bard:[3,ANY],cleric:[2,['history','insight','medicine','persuasion','religion']],
 druid:[2,['arcana','animal-handling','insight','medicine','nature','perception','religion','survival']],fighter:[2,['acrobatics','animal-handling','athletics','history','insight','intimidation','persuasion','perception','survival']],
 monk:[2,['acrobatics','athletics','history','insight','religion','stealth']],paladin:[2,['athletics','insight','intimidation','medicine','persuasion','religion']],
 ranger:[3,['animal-handling','athletics','insight','investigation','nature','perception','stealth','survival']],
 rogue:[4,['acrobatics','athletics','deception','insight','intimidation','investigation','perception','persuasion','sleight-of-hand','stealth']],
 sorcerer:[2,['arcana','deception','insight','intimidation','persuasion','religion']],warlock:[2,['arcana','deception','history','intimidation','investigation','nature','religion']],
 wizard:[2,['arcana','history','insight','investigation','medicine','nature','religion']]};
const MC_SK={bard:1,ranger:1,rogue:1};
const BACKGROUNDS=[
 {id:'acolyte',name:'Acolyte',ab:['int','wis','cha'],feat:'magic-initiate',featNote:'Cleric',skills:['insight','religion'],tool:"Calligrapher's Supplies"},
 {id:'criminal',name:'Criminal',ab:['dex','con','int'],feat:'alert',skills:['sleight-of-hand','stealth'],tool:"Thieves' Tools"},
 {id:'sage',name:'Sage',ab:['con','int','wis'],feat:'magic-initiate',featNote:'Wizard',skills:['arcana','history'],tool:"Calligrapher's Supplies"},
 {id:'soldier',name:'Soldier',ab:['str','dex','con'],feat:'savage-attacker',skills:['athletics','intimidation'],tool:'Gaming Set (one kind)'}];
function bgById(id){return BACKGROUNDS.find(b=>b.id===id)}
function clsLv(info,n){return((info.classes||[]).find(c=>c.name===n)||{level:0}).level}
function setBackground(info,v){const old=bgById(info.background);info.skills=info.skills||{};
  if(old)old.skills.forEach(k=>{if(info.skills[k]===1)delete info.skills[k]});
  info.background=v||'';const b=bgById(v);if(b)b.skills.forEach(k=>info.skills[k]=Math.max(1,info.skills[k]|0))}
function skillBudget(info){
  const src=[],cls=info.classes||[];
  if(cls[0]&&CLASS_SK[cls[0].name]){const[n,l]=CLASS_SK[cls[0].name];src.push({name:clsLabel(cls[0].name),n,list:l})}
  cls.slice(1).forEach(c=>{if(MC_SK[c.name])src.push({name:clsLabel(c.name)+' (multiclass)',n:MC_SK[c.name],list:CLASS_SK[c.name][1]})});
  const bg=bgById(info.background);src.push({name:bg?bg.name:tr('background'),n:2,list:bg?bg.skills:ANY,fixed:bg?bg.skills:null});
  const sp=info.species&&info.species.id;
  if(sp==='elf')src.push({name:'Keen Senses',n:1,list:['insight','perception','survival']});
  if(sp==='human')src.push({name:'Skillful',n:1,list:ANY});
  (info.feats||[]).forEach(id=>{if(id==='skilled')src.push({name:'Skilled',n:3,list:ANY})});
  const exp=[],r=clsLv(info,'rogue'),b=clsLv(info,'bard'),ra=clsLv(info,'ranger'),w=clsLv(info,'wizard');
  if(r)exp.push({name:'Expertise (Rogue)',n:r>=6?4:2});
  if(b>=2)exp.push({name:'Expertise (Bard)',n:b>=9?4:2});
  if(ra>=2)exp.push({name:'Deft Explorer / Expertise (Ranger)',n:ra>=9?3:1});
  if(w>=2)exp.push({name:'Scholar (Wizard)',n:1});
  const sk=info.skills||{};
  return{src,exp,max:src.reduce((a,s)=>a+s.n,0),emax:exp.reduce((a,s)=>a+s.n,0),has:Object.values(sk).filter(v=>v>=1).length,ex:Object.values(sk).filter(v=>v>=2).length};
}
const jackOfAll=info=>clsLv(info,'bard')>=2;
function skillProfLv(info,k){return(info.skills||{})[k]|0}
function skillMod(info,k){const d=SKILLS.find(x=>x[0]===k),p=skillProfLv(info,k);let m=abMod(info.abilities[d[2]]||10)+p*(info.prof||2);if(!p&&jackOfAll(info))m+=Math.floor((info.prof||2)/2);return m}
let initMod=info=>abMod(info.abilities.dex||10)+((info.feats||[]).includes('alert')?info.prof:jackOfAll(info)?Math.floor(info.prof/2):0);
function skillIsOption(info,k){return skillBudget(info).src.some(s=>s.list===ANY||s.list.includes(k))}
function skillCycle(info,k){
  const b=skillBudget(info),sk=info.skills=info.skills||{},p=sk[k]|0,free=!!info.rulesOff,fixed=b.src.some(s=>s.fixed&&s.fixed.includes(k));
  let n=p+1;
  if(n===1&&!free&&b.has>=b.max)n=0;
  if(n===2&&!free&&b.ex>=b.emax)n=fixed?1:0;
  if(n>=3)n=fixed?1:0;
  if(n)sk[k]=n;else delete sk[k];
}
function skillBudgetEl(info){
  const b=skillBudget(info),E=wzEl,bad=(b.has>b.max||b.ex>b.emax)&&!info.rulesOff;
  const el=E('div',{className:'smd pgBudget'+(bad?' bad':b.has===b.max&&b.ex===b.emax?' ok':''),textContent:`${tr('skProf')} ${b.has}/${b.max}`+(b.emax?` · ${tr('skExp')} ${b.ex}/${b.emax}`:'')+(jackOfAll(info)?` · Jack of All Trades +${Math.floor(info.prof/2)}`:'')});
  el.title=[...b.src.map(s=>`${s.name}: ${s.n} (${s.list===ANY?tr('anySkill'):s.list.map(skName).join(', ')})`),...b.exp.map(e=>`${e.name}: ${e.n}`)].join('\n');
  return el;
}
/* wybór umiejętności w kreatorze (ten sam silnik co karta) */
function skillPicker(info,onChange){
  const E=wzEl,box=E('div',{className:'pgCard'});info.prof=info.prof||2;
  box.append(skillBudgetEl(info),E('div',{className:'smd',textContent:tr('profCycle')}));
  SKILLS.forEach(([k,n,a])=>{const p=skillProfLv(info,k),dot=E('button',{className:'dot'+(p===1?' p':p===2?' e':''),title:tr('profCycle')});
    dot.onclick=()=>{skillCycle(info,k);onChange()};
    box.append(E('div',{className:'pgSk'+(skillIsOption(info,k)?'':' dim')},dot,E('small',{textContent:ABIL_PL[a]}),E('span',{textContent:n}),E('b',{textContent:sg(skillMod(info,k))})))});
  return box;
}
