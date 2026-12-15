/* ---------- Kreator postaci (osobne okno): klasa → statystyki → czary → podsumowanie ---------- */
let wz=null;
const wzCasts=()=>wz.classes.some(hasSpellcasting);
let wzSteps=()=>['wzClass','wzOrigin','wzStats','wzSkills',...(wzCasts()?['wzSpells']:[]),'wzFinish'];
const wzAbilities=()=>{const a={},b3=wz.bg.all3&&bgById(wz.background);ABIL_KEYS.forEach(k=>a[k]=(wz.arr[k]||8)+(b3?(b3.ab.includes(k)?1:0):(wz.bg.p2===k?2:0)+(wz.bg.p1===k?1:0)));ABIL_KEYS.forEach(k=>a[k]=Math.min(20,a[k]));return a};
function wzInfoRaw(){return{classes:[],abilities:wzAbilities(),level:1,species:wz.species?{id:wz.species,choices:Object.assign({},wz.sch),size:wz.size||''}:null}}
function wzInfo(){
  const first=CD[(wz.classes[0]||{}).name]||{};
  const info={classes:wz.classes.map(c=>({name:c.name,level:c.level})),abilities:wzAbilities(),subclass:wz.subclass||'',background:wz.background,skills:wz.skills,saveProf:(first.saves||[]).slice(),spellAb:first.ab||null,book:wz.book,species:wz.species?{id:wz.species,choices:Object.assign({},wz.sch),size:wz.size||''}:null,feats:[wz.feat,wz.feat2].filter(Boolean)};
  const sc=wz.classes.find(hasSpellcasting);if(sc)info.spellAb=CD[sc.name].ab;
  return deriveInfo(info);
}
function wzAc(info){const d=abMod(info.abilities.dex),c=info.classes.map(x=>x.name);return 10+d+(c.includes('barbarian')?abMod(info.abilities.con):0)+(c.includes('monk')?abMod(info.abilities.wis):0)}
function openWizard(){
  if(smTokId&&sheetIsOpen())smCommit();
  lu=null;$('#pcWiz').querySelector('h1').textContent=tr('newPc');
  wz={step:0,background:'',skills:{},name:'',subclass:'',species:'',sch:{},size:'',feat:'',feat2:'',classes:[{name:'wizard',level:1}],arr:{},bg:{p2:'',p1:'',all3:false},book:{}};
  $('#pcWiz').hidden=false;wzRender();
}
function wzEl(tag,props,...kids){const e=Object.assign(document.createElement(tag),props||{});kids.forEach(k=>e.append(k));return e}
function wzSel(opts,val,fn){const s=document.createElement('select');opts.forEach(([v,l])=>{const o=document.createElement('option');o.value=v;o.textContent=l;s.append(o)});s.value=val;s.onchange=()=>fn(s.value);return s}
function wzRender(){
  const steps=wzSteps(),cur=steps[wz.step],body=$('#wzBody');body.innerHTML='';
  $('#wzSteps').innerHTML=steps.map((s,i)=>i===wz.step?`<b>${i+1}. ${tr(s)}</b>`:`${i+1}. ${tr(s)}`).join(' › ');
  $('#wzBack').textContent=tr('wzBack');$('#wzBack').disabled=wz.step===0;
  $('#wzNext').textContent=wz.step===steps.length-1?tr('wzCreate'):tr('wzNextB');
  if(cur==='wzClass'){
    wz.classes.forEach((c,i)=>{
      const lv=wzEl('input',{type:'number',min:1,max:20,value:c.level});lv.style.width='60px';lv.onchange=()=>{c.level=Math.max(1,Math.min(20,+lv.value||1));wzRender()};
      const sel=wzSel(CLS.filter(d=>CD[d[0]]).map(d=>[d[0],d[1]]),c.name,v=>{c.name=v;wz.book={};wzRender()});
      const row=wzEl('div',{className:'smRow'},wzEl('label',{},tr('class')+' ',sel),wzEl('label',{},tr('level')+' ',lv));
      if(i>0){const x=wzEl('button',{textContent:'×'});x.onclick=()=>{wz.classes.splice(i,1);wz.book={};wzRender()};row.append(x)}
      body.append(row);
      const d=CD[c.name],lines=[`d${d.die} ${tr('hitDie')}`,`${tr('saveProf')}: ${(i===0?d.saves:[]).map(k=>ABIL_PL[k]).join(', ')||'—'}`,
        d.ab?`${tr('spellAb')}: ${ABIL_PL[d.ab]}`:tr('wzNoCast'),
        d.ab?`${tr('cantrips')} ${d.can[c.level-1]} · ${tr('prepared')} ${d.prep[c.level-1]} · ${tr('maxSpell')} ${maxSpellLvl(c.name,c.level)}`:''];
      body.append(wzEl('div',{className:'smd',textContent:lines.filter(Boolean).join(' · ')}));
    });
    const add=wzEl('button',{textContent:'+ '+tr('class')});add.onclick=()=>{wz.classes.push({name:'fighter',level:1});wz.book={};wzRender()};body.append(add);
    const tot=wz.classes.reduce((a,c)=>a+c.level,0);
    body.append(wzEl('div',{className:'smd',textContent:`${tr('level')} ${tot} · ${tr('prof')} +${2+Math.floor((Math.min(20,tot)-1)/4)}`}));
  }else if(cur==='wzOrigin'){
    const sps=CAT.species||[];
    if(!sps.length)body.append(wzEl('div',{className:'smd',textContent:tr('wzNoSpecies')}));
    else{
      body.append(wzEl('label',{className:'smd'},tr('species')+' ',wzSel([['',tr('none')],...sps.map(s=>[s.id,s.name])],wz.species,v=>{wz.species=v;wz.sch={};wz.size='';wz.feat2='';const s=spById(v);if(s){(s.choices||[]).forEach(c=>{if(c.options[0])wz.sch[c.id]=c.options[0].id});wz.size=s.size}wzRender()})));
      const s=spById(wz.species);
      if(s){
        (s.choices||[]).forEach(c=>body.append(wzEl('label',{className:'smd'},c.label+' ',wzSel(c.options.map(o=>[o.id,o.name]),wz.sch[c.id]||'',v=>{wz.sch[c.id]=v;wzRender()}))));
        if(s.sizeChoice&&s.sizeChoice.length>1)body.append(wzEl('label',{className:'smd'},tr('size')+' ',wzSel(s.sizeChoice.map(x=>[x,x]),wz.size||s.size,v=>{wz.size=v;wzRender()})));
        const fx=speciesFx(wzInfoRaw());
        if(fx)body.append(wzEl('div',{className:'smd',textContent:`${tr('size')}: ${fx.size} · ${tr('speed')} ${fx.speed} ft${fx.dv?` · ${tr('darkvision')} ${fx.dv} ft`:''}${fx.hp?` · HP +${fx.hp}/${tr('level').toLowerCase()}`:''}${fx.resist.length?` · ${tr('resist')}: ${fx.resist.map(dmgName).join(', ')}`:''}`}));
        s.traits.forEach(t=>body.append(wzEl('div',{className:'smd',innerHTML:`<b>${esc(t.name)}.</b> ${esc(t.text)}`})));
      }
    }
    {const bo=[['',tr('customBg')],...BACKGROUNDS.map(b=>[b.id,`${b.name} (${b.ab.map(k=>ABIL_PL[k]).join('/')})`])];
     body.append(wzEl('label',{className:'smd'},tr('background')+' ',wzSel(bo,wz.background,v=>{const tmp={background:wz.background,skills:wz.skills};setBackground(tmp,v);wz.background=v;const b=bgById(v);
       if(b){wz.feat=b.feat;if(!b.ab.includes(wz.bg.p2))wz.bg.p2='';if(!b.ab.includes(wz.bg.p1))wz.bg.p1=''}else wz.bg.all3=false;wzRender()})));
     const b=bgById(wz.background);if(b)body.append(wzEl('div',{className:'smd',textContent:`${tr('skillsH')}: ${b.skills.map(skName).join(', ')} · ${tr('tools')}: ${b.tool} · ${tr('originFeat')}: ${(ftById(b.feat)||{name:b.feat}).name}${b.featNote?` (${b.featNote})`:''}`}))}
    const origin=(CAT.feats||[]).filter(f=>f.category==='Origin');
    if(origin.length){
      {const os=wzSel([['',tr('none')],...origin.map(f=>[f.id,f.name])],wz.feat,v=>{wz.feat=v;wzRender()});os.disabled=!!bgById(wz.background);body.append(wzEl('label',{className:'smd'},tr('originFeat')+' ',os))}
      const sx=spById(wz.species);
      if(sx&&sx.extraOriginFeat)body.append(wzEl('label',{className:'smd'},tr('originFeat')+' (Versatile) ',wzSel([['',tr('none')],...origin.filter(f=>f.repeatable||f.id!==wz.feat).map(f=>[f.id,f.name])],wz.feat2,v=>{wz.feat2=v;wzRender()})));
      [wz.feat,wz.feat2].filter(Boolean).forEach(id=>{const f=ftById(id);if(f)body.append(wzEl('div',{className:'smd',innerHTML:`<b>${esc(f.name)}.</b> ${esc(f.desc)}`}))});
    }
  }else if(cur==='wzStats'){
    const used=k=>Object.entries(wz.arr).filter(([a,v])=>a!==k&&v).map(([,v])=>v);
    const g=wzEl('div',{className:'wzGrid'});
    ABIL_KEYS.forEach(k=>{
      const opts=[['',tr('pick')],...STD_ARRAY.slice().sort((a,b)=>a-b).filter(v=>!used(k).includes(v)).map(v=>[String(v),String(v)])];
      const s=wzSel(opts,wz.arr[k]?String(wz.arr[k]):'',v=>{wz.arr[k]=v?+v:0;wzRender()});
      const fin=wzAbilities()[k];
      g.append(wzEl('label',{},ABIL_PL[k],s,wzEl('span',{className:'wzMod',textContent:wz.arr[k]?`${fin} (${abMod(fin)>=0?'+':''}${abMod(fin)})`:'—'})))});
    body.append(g);
    const rec=wzEl('button',{textContent:tr('wzRecommend')});rec.onclick=()=>{const pri=CD[wz.classes[0].name].pri;wz.arr={};pri.forEach((k,i)=>wz.arr[k]=STD_ARRAY[i]);wzRender()};body.append(rec);
    const bgx=bgById(wz.background),ab=[['',tr('none')],...(bgx?bgx.ab:ABIL_KEYS).map(k=>[k,ABIL_PL[k]])];
    if(bgx)body.append(wzEl('label',{className:'smd'},wzEl('input',{type:'checkbox',checked:!!wz.bg.all3,onchange:e=>{wz.bg.all3=e.target.checked;wzRender()}}),' '+tr('bg3')+` (${bgx.ab.map(k=>ABIL_PL[k]).join(', ')})`));
    body.append(wzEl('div',{className:'smd',textContent:tr('wzBg')}),
      wzEl('div',{className:'smRow'},wzEl('label',{},'+2 ',wzSel(ab,wz.bg.p2,v=>{wz.bg.p2=v;if(v&&wz.bg.p1===v)wz.bg.p1='';wzRender()})),
        wzEl('label',{},'+1 ',wzSel(ab,wz.bg.p1,v=>{wz.bg.p1=v;if(v&&wz.bg.p2===v)wz.bg.p2='';wzRender()}))));
    const first=CD[wz.classes[0].name],info=wzInfo();
    if(info.spellAb)body.append(wzEl('div',{className:'smd',textContent:`${tr('spellAb')}: ${ABIL_PL[info.spellAb]} · ${tr('spellDc')} ${info.spellDc} · ${tr('atk')} ${info.spellAtk>=0?'+':''}${info.spellAtk}`}));
  }else if(cur==='wzSkills'){
    const info=wzInfo();body.append(skillPicker(info,()=>wzRender()));
  }else if(cur==='wzSpells'){
    const info=wzInfo();
    body.append(wzEl('div',{className:'smd',textContent:`${tr('spellAb')}: ${ABIL_PL[info.spellAb]} · ${tr('spellDc')} ${info.spellDc} · ${tr('atk')} ${info.spellAtk>=0?'+':''}${info.spellAtk}`}));
    const box=wzEl('div',{id:'wzBook',className:'smSec'});body.append(box);
    smInfo=info;smBookSel='#wzBook';smBuildBook();wz.book=smInfo.book;
  }else{
    const info=wzInfo();
    const nm=wzEl('input',{value:wz.name,placeholder:tr('tokenName')});nm.oninput=()=>{wz.name=nm.value};
    const sub=wzEl('input',{value:wz.subclass||''});sub.onchange=()=>{wz.subclass=sub.value.slice(0,60);wzRender()};
    const hp=autoHp(info),ac=wzAc(info);
    const hpI=wzEl('input',{type:'number',value:hp,id:'wzHp'}),acI=wzEl('input',{type:'number',value:ac,id:'wzAc'});hpI.style.width=acI.style.width='70px';
    body.append(wzEl('label',{className:'smd'},tr('wzName')+' ',nm),wzEl('label',{className:'smd'},tr('subclass')+' ',sub));
    body.append(wzEl('div',{className:'smd',textContent:`${info.cls}${info.species?` · ${spById(info.species.id).name}`:''} · ${tr('prof')} +${info.prof} · `+ABIL_KEYS.map(k=>`${ABIL_PL[k]} ${info.abilities[k]}`).join(' ')}));
    if(info.slots)body.append(wzEl('div',{className:'smd',textContent:tr('slotsHdr').split('(')[0]+info.slots.max.map((m,i)=>m?`L${i+1}×${m}`:'').filter(Boolean).join(' ')}));
    if(info.pact)body.append(wzEl('div',{className:'smd',textContent:tr('pactLine',info.pact.max,info.pact.level)}));
    body.append(wzEl('div',{className:'smRow'},wzEl('label',{},'HP ',hpI),wzEl('label',{},'AC ',acI)),wzEl('div',{className:'smd',textContent:hpFormula(info)}),wzEl('div',{className:'smd',textContent:tr('wzAutoNote')}));
  }
}
$('#wzClose').onclick=()=>{$('#pcWiz').hidden=true;smBookSel='#smBook';wz=null;lu=null;sheetReload()};
$('#wzBack').onclick=()=>{if(lu){if(lu.step>0){lu.step--;luRender()}return}if(wz.step>0){wz.step--;wzRender()}};
$('#wzNext').onclick=()=>{
  if(lu){const st=luSteps();if(lu.step<st.length-1){lu.step++;luRender()}else luApply();return}
  const steps=wzSteps(),cur=steps[wz.step];
  if(cur==='wzStats'&&ABIL_KEYS.some(k=>!wz.arr[k]))return say(tr('wzNeedStats'),'sys');
  if(wz.step<steps.length-1){wz.step++;wzRender();return}
  const info=wzInfo(),spells=[];
  Object.values(info.book||{}).forEach(b=>[...b.c,...b.p].forEach(id=>{if(castable(getSpell(id)))spells.push(id)}));
  spells.push(...speciesSpellIds(info));const sfx=speciesFx(info);
  const hp=Math.max(1,+$('#wzHp').value||1),ac=+$('#wzAc').value||10,name=(wz.name||'').trim()||'Hero',id=uid();
  info.acAuto=ac===autoAc(info).ac;
  send({k:'add',defs:defsFor(spells),t:{id,name,owner:me,color:COLORS[S.tokens.length%COLORS.length],x:0,y:0,sheet:{hp,maxHp:hp,ac,resist:sfx?sfx.resist.slice():[],vulnerable:[],immune:[],spells:[...new Set(spells)],info}}});
  $('#pcWiz').hidden=true;smBookSel='#smBook';wz=null;sheetReload();
  const t=S.tokens.find(x=>x.id===id);if(t)selectToken(t);
};
