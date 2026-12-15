/* ---------- Klasy, poziomy i sloty czarów (zasady 2024) ---------- */
/* [klucz, nazwa, rodzaj rzucania, domyślna cecha] – rodzaj: full / half (w górę) / third (w dół, podklasa) / pact (Czarnoksiężnik) */
const CLS=[['barbarian','Barbarian',null,null],['bard','Bard','full','cha'],['cleric','Cleric','full','wis'],['druid','Druid','full','wis'],
  ['fighter','Fighter',null,null],['eldritch-knight','Fighter (Eldritch Knight)','third','int'],['monk','Monk',null,null],
  ['paladin','Paladin','half','cha'],['ranger','Ranger','half','wis'],['rogue','Rogue',null,null],['arcane-trickster','Rogue (Arcane Trickster)','third','int'],
  ['sorcerer','Sorcerer','full','cha'],['warlock','Warlock','pact','cha'],['wizard','Wizard','full','int']];
const clsLabel=k=>{const d=CLS.find(c=>c[0]===k);return d?d[1]:k};
const clsKey=n=>{const s=String(n||'').toLowerCase().trim(),d=CLS.find(c=>c[0]===s||c[1].toLowerCase()===s);return d?d[0]:slug(s)};
const FULL=[[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]];
const PACT_N=[1,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,4,4,4,4],PACT_LV=[1,1,2,2,3,3,4,4,5,5,5,5,5,5,5,5,5,5,5,5];
function computeSlots(classes){
  let cl=0,pact=null;
  /* 2024: Paladin/Ranger – połowa w górę. Eldritch Knight/Arcane Trickster – własna tabela (1/3 w górę), ale w multiclassie 1/3 w dół */
  const contrib=classes.filter(c=>{const d=CLS.find(x=>x[0]===c.name);return d&&d[2]&&d[2]!=='pact'&&c.level>0}).length;
  classes.forEach(c=>{const d=CLS.find(x=>x[0]===c.name);if(!d)return;const L=Math.max(0,Math.min(20,c.level|0));
    if(d[2]==='full')cl+=L;else if(d[2]==='half')cl+=Math.ceil(L/2);else if(d[2]==='third')cl+=contrib>1?Math.floor(L/3):Math.ceil(L/3);
    else if(d[2]==='pact'&&L>0)pact={level:PACT_LV[L-1],max:PACT_N[L-1]}});
  cl=Math.min(20,cl);const row=cl>0?FULL[cl-1]:[];
  return{max:Array.from({length:9},(_,i)=>row[i]||0),pact};
}
/* „Sorcerer 13 / Warlock 2” -> lista klas (dla starszych zapisów i importu) */
function parseCls(s){return String(s||'').split('/').map(x=>x.trim()).map(x=>{const m=/^(.*?)\s+(\d+)$/.exec(x);return m?{name:clsKey(m[1]),level:+m[2]}:null}).filter(Boolean)}
/* Przelicza wszystko, co wynika z klas, poziomów i cech: poziom, biegłość, ST i atak czarów, rzuty obronne, sloty */
function deriveInfo(info){
  if(!info.classes||!info.classes.length)info.classes=parseCls(info.cls);
  info.classes=info.classes.filter(c=>c.level>0).map(c=>({name:c.name,level:Math.min(20,c.level|0)}));
  const lv=info.classes.reduce((a,c)=>a+c.level,0)||info.level||1;
  info.level=lv;info.prof=2+Math.floor((lv-1)/4);
  {const fx=speciesFx(info);if(fx){info.speed=fx.speed;info.darkvision=fx.dv;info.size=fx.size;info.race=spById(info.species.id).name}info.hpSpecies=(fx?fx.hp:0)+featHp(info);delete info.hpBonus}
  if(info.classes.length)info.cls=info.classes.map(c=>`${clsLabel(c.name)} ${c.level}`).join(' / ');
  if(!info.spellAb){const f=info.classes.map(c=>CLS.find(x=>x[0]===c.name)).find(d=>d&&d[3]);info.spellAb=f?f[3]:null}
  const ab=info.abilities||{};
  if(info.spellAb&&ab[info.spellAb]!=null){const m=abMod(ab[info.spellAb]);info.spellDc=8+info.prof+m;info.spellAtk=info.prof+m}
  if(ab.str!=null)info.saves=Object.fromEntries(ABIL_KEYS.map(k=>[k,abMod(ab[k]!=null?ab[k]:10)+((info.saveProf||[]).includes(k)?info.prof:0)+(info.saveBonus||0)]));
  {const fx=itemFx(info);if(info.saves&&fx.save)ABIL_KEYS.forEach(k=>info.saves[k]+=fx.save);if(info.spellDc!=null){info.spellDc+=fx.dc;info.spellAtk+=fx.atk}}
  if(info.classes.length&&info.slotsAuto!==false){
    const cs=computeSlots(info.classes),used=(info.slots&&info.slots.used)||Array(9).fill(0);
    info.slots=cs.max.some(x=>x)?{max:cs.max,used:used.map((u,i)=>Math.min(u||0,cs.max[i]))}:null;
    info.pact=cs.pact?{level:cs.pact.level,max:cs.pact.max,used:Math.min((info.pact&&info.pact.used)||0,cs.pact.max)}:null;
  }
  return info;
}

