/* ---------- Awans postaci: klasa → HP → zwiększenie cech (4/8/12/16/19) → czary → zatwierdzenie ---------- */
let lu=null;
const asiLevel=(cls,l)=>[4,8,12,16,19].includes(l)||(cls==='fighter'&&[6,14].includes(l))||(cls==='rogue'&&l===10);
function openLevelUp(t){
  if(smTokId&&sheetIsOpen())smCommit();
  const s=ensureSheet(t),info=deriveCopy(s.info);
  if(!info.classes.length)info.classes=[];
  if(info.classes.length&&!info.book){const ab=autoBook(info,s.spells||[]);info.book=ab.book}
  lu={t,info,oldSpells:(s.spells||[]).slice(),oldAb:Object.assign({str:10,dex:10,con:10,int:10,wis:10,cha:10},info.abilities),step:0,cls:(info.classes[0]||{name:'fighter'}).name,asi:{a:'',b:'',two:false},hpMode:'avg',roll:0,oldLevel:info.classes.reduce((a,c)=>a+c.level,0)};
  $('#pcWiz').querySelector('h1').textContent=tr('levelUp')+': '+t.name;
  $('#pcWiz').hidden=false;luRender();
}
const luTotal=()=>lu.info.classes.reduce((a,c)=>a+c.level,0);
const luNewLvl=()=>{const c=lu.info.classes.find(x=>x.name===lu.cls);return(c?c.level:0)+1};
let luSteps=()=>['luClass',...(asiLevel(lu.cls,luNewLvl())?['luAsi']:[]),...(CD[lu.cls]&&CD[lu.cls].list?['wzSpells']:[]),'luConfirm'];
function luHpGain(){
  const die=(CD[lu.cls]||{die:8}).die,after=JSON.parse(JSON.stringify(lu.info)),c=after.classes.find(x=>x.name===lu.cls);
  if(c)c.level++;else after.classes.push({name:lu.cls,level:1});
  return Math.max(1,die+abMod(lu.info.abilities.con||10)+(+lu.info.hpSpecies||0)+draconicHp(after)-draconicHp(lu.info));
}
function luRender(){
  const steps=luSteps(),cur=steps[Math.min(lu.step,steps.length-1)],body=$('#wzBody');body.innerHTML='';
  $('#wzSteps').innerHTML=steps.map((s,i)=>i===lu.step?`<b>${i+1}. ${tr(s)}</b>`:`${i+1}. ${tr(s)}`).join(' › ');
  $('#wzBack').textContent=tr('wzBack');$('#wzBack').disabled=lu.step===0;
  $('#wzNext').textContent=lu.step===steps.length-1?tr('luApply'):tr('wzNextB');
  const info=lu.info;
  if(cur==='luClass'){
    const opts=CLS.filter(d=>CD[d[0]]).map(d=>[d[0],d[1]+(info.classes.find(c=>c.name===d[0])?` (${info.classes.find(c=>c.name===d[0]).level} → ${info.classes.find(c=>c.name===d[0]).level+1})`:' (new, 1)')]);
    body.append(wzEl('label',{className:'smd'},tr('class')+' ',wzSel(opts,lu.cls,v=>{lu.cls=v;lu.roll=0;luRender()})));
    const die=CD[lu.cls].die;
    body.append(wzEl('div',{className:'smd',textContent:`${tr('level')} ${luTotal()} → ${luTotal()+1} · ${clsLabel(lu.cls)} ${luNewLvl()}`}));
    body.append(wzEl('div',{className:'smd',textContent:`HP +${luHpGain()} (d${die} ${tr('luMax')} ${abMod(info.abilities.con||10)>=0?'+':''}${abMod(info.abilities.con||10)} CON${info.hpSpecies?` +${info.hpSpecies}`:''})`}));
    const c2=computeSlots(info.classes.map(c=>({name:c.name,level:c.level+(c.name===lu.cls?1:0)})).concat(info.classes.some(c=>c.name===lu.cls)?[]:[{name:lu.cls,level:1}]));
    body.append(wzEl('div',{className:'smd',textContent:tr('luSlots')+': '+(c2.max.map((m,i)=>m?`L${i+1}×${m}`:'').filter(Boolean).join(' ')||'—')+(c2.pact?` · ${tr('pactShort')}${c2.pact.level}×${c2.pact.max}`:'')}));
    const d=CD[lu.cls];if(d.can){const L=luNewLvl();body.append(wzEl('div',{className:'smd',textContent:`${tr('cantrips')} ${d.can[L-1]} · ${tr('prepared')} ${d.prep[L-1]} · ${tr('maxSpell')} ${maxSpellLvl(lu.cls,L)}`}))}
  }else if(cur==='luAsi'){
    const ab=[['',tr('none')],...ABIL_KEYS.map(k=>[k,`${ABIL_PL[k]} (${info.abilities[k]||10})`])];
    body.append(wzEl('div',{className:'smd',textContent:tr('luAsiNote')}),
      wzEl('div',{className:'smRow'},wzEl('label',{},'+2/+1 ',wzSel(ab,lu.asi.a,v=>{lu.asi.a=v;luRender()})),wzEl('label',{},'+1 ',wzSel(ab,lu.asi.b,v=>{lu.asi.b=v;luRender()})),
        wzEl('label',{},wzEl('input',{type:'checkbox',checked:lu.asi.two,onchange:e=>{lu.asi.two=e.target.checked;luRender()}}),' '+tr('luTwo'))));
    const total=luTotal()+1,tmpInfo=Object.assign({},info,{classes:info.classes.map(c=>({name:c.name,level:c.level+(c.name===lu.cls?1:0)})).concat(info.classes.some(c=>c.name===lu.cls)?[]:[{name:lu.cls,level:1}])});
    const fl=(CAT.feats||[]).filter(f=>f.id!=='ability-score-improvement'&&featOk(f,tmpInfo,total));
    if(fl.length){
      body.append(wzEl('label',{className:'smd'},tr('luFeatPick')+' ',wzSel([['',tr('luNoFeat')],...fl.map(f=>[f.id,`${f.name} (${f.category})`])],lu.asi.featId||'',v=>{lu.asi.featId=v;lu.asi.fa='';luRender()})));
      const f=ftById(lu.asi.featId);
      if(f){body.append(wzEl('div',{className:'smd',innerHTML:`<b>${esc(f.name)}.</b> ${esc(f.desc)}`}));
        if(f.asi&&f.asi.choose.length)body.append(wzEl('label',{className:'smd'},`+${f.asi.amount} `,wzSel([['',tr('none')],...f.asi.choose.map(k=>[k,ABIL_PL[k]])],lu.asi.fa||'',v=>{lu.asi.fa=v;luRender()})))}
    }
  }else if(cur==='wzSpells'){
    const cc=info.classes.find(c=>c.name===lu.cls);
    const tmp=deriveCopy(info);tmp.classes=info.classes.map(c=>({name:c.name,level:c.level+(c.name===lu.cls?1:0)}));if(!cc)tmp.classes.push({name:lu.cls,level:1});
    tmp.book=info.book;tmp.book[lu.cls]=tmp.book[lu.cls]||{c:[],p:[]};
    body.append(wzEl('div',{className:'smd',textContent:tr('luSpellNote')}));
    body.append(wzEl('div',{id:'wzBook',className:'smSec'}));
    lu.tmp=tmp;smInfo=tmp;smBookSel='#wzBook';smBookSig='';smBuildBook();
  }else{
    body.append(wzEl('div',{className:'smd',textContent:`${lu.t.name}: ${info.cls||'—'} → ${luTotal()+1}. ${tr('level')} (${clsLabel(lu.cls)} ${luNewLvl()}), HP +${luHpGain()}`}));
  }
}
function luApply(){
  const t=lu.t,s=ensureSheet(t),info=lu.info,cls=lu.cls;
  const hpg=luHpGain(),oldPer=+info.hpSpecies||0;
  const c=info.classes.find(x=>x.name===cls);if(c)c.level++;else info.classes.push({name:cls,level:1});
  const first=!info.classes.length||info.classes[0].name===cls&&!info.saveProf.length;
  if(!info.saveProf||!info.saveProf.length)info.saveProf=(CD[cls].saves||[]).slice();
  const lf=lu.asi.featId&&ftById(lu.asi.featId);
  if(lf){info.feats=[...(info.feats||[]),lf.id];if(lf.asi&&lu.asi.fa)info.abilities[lu.asi.fa]=Math.min(lf.asi.max||20,(info.abilities[lu.asi.fa]||10)+lf.asi.amount)}
  else if(lu.asi.a){const a=lu.asi.a,b=lu.asi.b;
    if(lu.asi.two&&b){info.abilities[a]=Math.min(20,(info.abilities[a]||10)+1);info.abilities[b]=Math.min(20,(info.abilities[b]||10)+1)}else info.abilities[a]=Math.min(20,(info.abilities[a]||10)+2)}
  if(lu.tmp&&lu.tmp.book)info.book=lu.tmp.book;
  info.spellAb=null;deriveInfo(info);
  const newTotal=info.classes.reduce((a,x)=>a+x.level,0);
  const conDiff=(abMod(info.abilities.con||10)-abMod(lu.oldAb.con||10))*newTotal;
  const gain=hpg+conDiff+((+info.hpSpecies||0)-oldPer)*newTotal;
  s.maxHp=Math.max(1,s.maxHp+gain);s.hp=Math.min(s.maxHp,Math.max(1,s.hp+gain));
  s.ac=s.ac+0;
  /* czary: z książek klas + wcześniejsze spoza list klas (rasowe, z featów) */
  const inPools=id=>info.classes.some(x=>hasSpellcasting(x)&&classPool(x.name,x.level).some(sp=>sp.id===id));
  const sp=new Set(lu.oldSpells.filter(id=>!inPools(id)));
  speciesSpellIds(info).forEach(id=>sp.add(id));
  Object.values(info.book||{}).forEach(b=>[...b.c,...b.p].forEach(id=>{if(castable(getSpell(id)))sp.add(id)}));
  s.spells=[...sp];s.info=info;
  send({k:'sheet',id:t.id,sheet:s,defs:defsFor(s.spells)});
  send({k:'sys',text:tr('luLog',t.name,clsLabel(cls),newTotal,gain)});
  $('#pcWiz').hidden=true;smBookSel='#smBook';lu=null;selectToken(t);sheetReload();
}
$('#hudLvl').onclick=()=>{if(selected)openLevelUp(selected)};
