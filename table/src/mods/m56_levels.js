/* ================= m56: cechy klas przy awansie, wybór podklasy (awans, kreator, karta) ================= */
const subNames=info=>String((info&&info.subclass)||'').split(/\s*\/\s*/).map(s=>s.trim()).filter(Boolean);
/* podklasy: wbudowane SRD + z paczek (paczka nadpisuje po id) */
const _lc56=loadCatalog;loadCatalog=async function(){const r=await _lc56.apply(this,arguments);try{const have=new Set((CAT.subclasses||[]).map(s=>s.id));CAT.subclasses=(CAT.subclasses||[]).concat(SRD_CLS.subclasses.filter(s=>!have.has(s.id)))}catch(e){}return r};
try{if(!CAT.subclasses||!CAT.subclasses.length)CAT.subclasses=SRD_CLS.subclasses.slice()}catch(e){}
/* cechy klasy: z paczek (pole classes) albo wbudowane SRD */
function clsFeats(cls){const fromPack=(CAT.classFeat||{})[cls];return fromPack||((SRD_CLS.classes.find(c=>c.id===cls)||{}).features||[])}
const _cp56=cleanPack;cleanPack=function(raw){const out=_cp56(raw);try{out.classes=pArr(raw.classes).slice(0,40).filter(c=>c&&CD[String(c.id||'').toLowerCase()]).map(c=>({id:String(c.id).toLowerCase(),
  features:pArr(c.features).slice(0,80).filter(f=>f&&typeof f.name==='string').map(f=>({level:Math.max(1,Math.min(20,pNum(f.level,1))),name:pStr(f.name,80),text:pStr(f.text,4000)}))}))}catch(e){out.classes=[]}return out};
const _lc56b=loadCatalog;loadCatalog=async function(){const packs=await _lc56b.apply(this,arguments);try{const m={};(Array.isArray(packs)?packs:[]).filter(p=>p&&!p.off).forEach(p=>(p.classes||[]).forEach(c=>{if(c.features.length)m[c.id]=c.features}));CAT.classFeat=m}catch(e){}return packs};
/* podklasa przypisana do klasy */
function subFor(info,cls){for(const n of subNames(info)){const s=subByName(cls,n);if(s)return s}return null}
const subLevel=cls=>{const l=(CAT.subclasses||[]).filter(s=>s.class===cls).map(s=>s.level);return l.length?Math.min(...l):3};
function setSubFor(info,cls,name){const keep=subNames(info).filter(n=>{const s=subByName(null,n);return!(s&&s.class===cls)&&!(name&&n===name)});if(name)keep.push(name);info.subclass=keep.join(' / ')}
subInfo=function(info){if(!info)return null;for(const c of info.classes||[]){const s=subFor(info,c.name);if(s)return{s,lv:c.level}}return null};
subSpellIds=function(info){const ids=[];for(const c of(info&&info.classes)||[]){const s=subFor(info,c.name);if(s)(s.spells||[]).filter(g=>g.level<=c.level).forEach(g=>ids.push(...g.ids))}return[...new Set(ids)]};
const featHtml=(f,lv)=>`<div class="luF"><b>${esc(f.name)}</b>${lv?` <small>(${esc(tr('level'))} ${f.level})</small>`:''}<div class="luFt">${esc(f.text).replace(/\n/g,'<br>')}</div></div>`;

/* ---------- awans: krok „Nowe cechy” ---------- */
const luNeedSub=()=>{const L=luNewLvl();return L>=subLevel(lu.cls)&&!subFor(lu.info,lu.cls)&&(CAT.subclasses||[]).some(s=>s.class===lu.cls)};
const _ls56=luSteps;luSteps=()=>{const s=_ls56();const L=luNewLvl();const has=clsFeats(lu.cls).some(f=>f.level===L)||luNeedSub()||!!subFor(lu.info,lu.cls);if(has)s.splice(1,0,'luFeat');return s};
const _lr56=luRender;luRender=function(){const steps=luSteps(),cur=steps[Math.min(lu.step,steps.length-1)];
  if(cur!=='luFeat'){$('#wzNext').disabled=false;_lr56.apply(this,arguments);if(cur==='luConfirm')luConfirmExtra();return}
  _lr56.apply(this,arguments);const body=$('#wzBody');body.innerHTML='';const L=luNewLvl(),cls=lu.cls,info=lu.info;
  body.append(wzEl('div',{className:'smd',textContent:`${clsLabel(cls)} ${L}`}));
  const cf=clsFeats(cls).filter(f=>f.level===L);
  if(cf.length){const b=wzEl('div',{className:'luFeats'});b.innerHTML=`<h3>${esc(tr('luNewF'))}</h3>`+cf.map(f=>featHtml(f)).join('');body.append(b)}
  const subs=(CAT.subclasses||[]).filter(s=>s.class===cls);let cur_s=lu.sub!==undefined?subByName(cls,lu.sub):subFor(info,cls);
  if(L>=subLevel(cls)&&subs.length&&!subFor(info,cls)){
    const sel=wzSel([['',tr('luPickSub')],...subs.map(s=>[s.name,s.name+(s.srd?'':' ★')])],lu.sub||'',v=>{lu.sub=v;luRender()});
    body.append(wzEl('label',{className:'smd luSub'},tr('subclass')+' ',sel));
    if(cur_s){const b=wzEl('div',{className:'luFeats'});b.innerHTML=(cur_s.desc?`<div class="smd">${esc(cur_s.desc).replace(/\n/g,'<br>')}</div>`:'')+cur_s.features.filter(f=>f.level<=L).map(f=>featHtml(f,1)).join('');
      const sp=(cur_s.spells||[]).filter(g=>g.level<=L).flatMap(g=>g.ids);if(sp.length)b.innerHTML+=`<div class="smd"><b>${esc(tr('sbSpells'))}:</b> ${esc(sp.map(id=>(getSpell(id)||{name:id}).name).join(', '))}</div>`;body.append(b)}
    $('#wzNext').disabled=!lu.sub;if(!lu.sub)body.append(wzEl('div',{className:'smd luWarn',textContent:tr('luSubNeed')}))
  }else if(cur_s){const sf=cur_s.features.filter(f=>f.level===L);if(sf.length){const b=wzEl('div',{className:'luFeats'});b.innerHTML=`<h3>${esc(cur_s.name)}</h3>`+sf.map(f=>featHtml(f)).join('');body.append(b)}
    const sp=(cur_s.spells||[]).filter(g=>g.level===L).flatMap(g=>g.ids);if(sp.length)body.append(wzEl('div',{className:'smd',textContent:tr('sbSpells')+': '+sp.map(id=>(getSpell(id)||{name:id}).name).join(', ')}));$('#wzNext').disabled=false}
  else $('#wzNext').disabled=false};
function luConfirmExtra(){const body=$('#wzBody');const L=luNewLvl(),n=clsFeats(lu.cls).filter(f=>f.level===L).map(f=>f.name);const s=lu.sub?subByName(lu.cls,lu.sub):subFor(lu.info,lu.cls);if(s)s.features.filter(f=>f.level===L||(lu.sub&&f.level<=L)).forEach(f=>n.push(f.name));
  if(lu.sub)body.append(wzEl('div',{className:'smd',textContent:tr('subclass')+': '+lu.sub}));if(n.length)body.append(wzEl('div',{className:'smd',textContent:tr('luNewF')+': '+[...new Set(n)].join(', ')}));$('#wzNext').disabled=false}
const _la56=luApply;luApply=function(){if(lu&&lu.sub){setSubFor(lu.info,lu.cls,lu.sub);if(lu.tmp)setSubFor(lu.tmp,lu.cls,lu.sub)}const nm=lu&&lu.t&&lu.t.name,sub=lu&&lu.sub;const r=_la56.apply(this,arguments);if(sub)say(tr('luSubLog',esc(nm),esc(sub)),'sys');return r};
/* nowe okno awansu: wyczyść wybór podklasy */
const _ol56=openLevelUp;openLevelUp=function(t){_ol56.apply(this,arguments);if(lu){lu.sub=undefined;luRender()}};
/* krok czarów widzi wybraną podklasę (zawsze przygotowane czary) */
const _sbb56=smBuildBook;smBuildBook=function(){if(lu&&lu.sub&&smInfo&&smInfo===lu.tmp)setSubFor(smInfo,lu.cls,lu.sub);return _sbb56.apply(this,arguments)};

/* ---------- karta: wybór podklasy dla każdej klasy + lista cech ---------- */
const _se56=sheetExtra;sheetExtra=function(t,E){_se56(t,E);try{const info=smInfo;if(!info)return;
  /* pole tekstowe podklasy → listy wyboru */
  const inp=[...sdoc.querySelectorAll('input')].find(i=>i.placeholder==='e.g. Draconic Sorcery');
  if(inp&&!inp.dataset.m56){inp.dataset.m56=1;const box=E('div',{className:'subSel'});
    (info.classes||[]).forEach(c=>{const subs=(CAT.subclasses||[]).filter(s=>s.class===c.name);if(!subs.length||(c.level<subLevel(c.name)&&!subFor(info,c.name)))return;const cur=subFor(info,c.name);
      const sel=wzSel([['',c.level>=subLevel(c.name)?tr('luPickSub'):tr('none')],...subs.map(s=>[s.name,s.name])],cur?cur.name:'',v=>{setSubFor(info,c.name,v);smRender()});
      box.append(E('label',{className:'fld'},E('span',{textContent:tr('subclass')+' · '+clsLabel(c.name)}),sel))});
    const custom=subNames(info).filter(n=>!subByName(null,n));inp.value=custom.join(' / ');inp.placeholder=tr('sbCustom');
    inp.onchange=()=>{const known=subNames(info).filter(n=>subByName(null,n));info.subclass=known.concat(inp.value.split('/').map(s=>s.trim()).filter(Boolean)).join(' / ').slice(0,120);smRender()};
    if(box.childNodes.length)inp.closest('label').before(box)}
  /* cechy klas */
  const fe=Q('#pgFeat');if(!fe)return;const old=Q('#pgSubF');if(old)old.remove();const old2=Q('#pgClsF');if(old2)old2.remove();
  const sec=E('section',{id:'pgClsF',className:'pgCard'},E('h3',{textContent:tr('clsFeatH')}));
  (info.classes||[]).forEach(c=>{const s=subFor(info,c.name);const fl=clsFeats(c.name).filter(f=>f.level<=c.level&&!/^Ability Score Improvement$|Subclass Feature$|^Epic Boon$/.test(f.name)&&!(s&&/ Subclass$/.test(f.name))).map(f=>Object.assign({},f,{src:clsLabel(c.name)}))
      .concat(s?s.features.filter(f=>f.level<=c.level).map(f=>Object.assign({},f,{src:s.name})):[]).sort((a,b)=>a.level-b.level);
    const h=E('div',{className:'smd clsFH',innerHTML:`<b>${esc(clsLabel(c.name))} ${c.level}</b>${s?' · '+esc(s.name):(c.level>=subLevel(c.name)&&(CAT.subclasses||[]).some(x=>x.class===c.name)?' · <span class="luWarn">'+esc(tr('luSubMiss'))+'</span>':'')}`});sec.append(h);
    fl.forEach(f=>{const d=E('details',{className:'clsF'});d.innerHTML=`<summary><b>${esc(f.name)}</b> <small>${esc(f.src)} ${f.level}</small></summary><div class="smd">${esc(f.text).replace(/\n/g,'<br>')}</div>`;sec.append(d)})});
  const sp=subSpellIds(info);if(sp.length)sec.append(E('div',{className:'smd',textContent:tr('sbSpells')+': '+sp.map(id=>(getSpell(id)||{name:id}).name).join(', ')}));
  fe.append(sec)}catch(e){console.error(e)}};

/* ---------- kreator nowej postaci: cechy do wybranego poziomu ---------- */
const _wzr56=wzRender;wzRender=function(){if(!lu)$('#wzNext').disabled=false;_wzr56.apply(this,arguments);try{if(!wz||lu)return;const steps=wzSteps(),cur=steps[wz.step];if(cur!=='wzFinish'&&cur!=='wzSum'&&wz.step!==steps.length-1)return;
  const body=$('#wzBody');if(!body||body.querySelector('.luFeats'))return;const info=wzInfo();const b=E0('div','luFeats');
  b.innerHTML=`<h3>${esc(tr('clsFeatH'))}</h3>`+(info.classes||[]).map(c=>{const s=subFor(info,c.name);return`<div class="smd"><b>${esc(clsLabel(c.name))} ${c.level}</b>: `+esc(clsFeats(c.name).filter(f=>f.level<=c.level&&!/^Ability Score Improvement$|Subclass Feature$/.test(f.name)).map(f=>f.name).concat(s?s.features.filter(f=>f.level<=c.level).map(f=>f.name):[]).join(', '))+'</div>'}).join('');body.append(b)}catch(e){}};
const E0=(t,c)=>{const e=document.createElement(t);e.className=c;return e};

addI18n({luFeat:'New features',luNewF:'New features',luPickSub:'— choose a subclass —',luSubNeed:'Choose a subclass to continue.',luSubLog:'{0} chooses the subclass: {1}.',luSubMiss:'no subclass chosen',clsFeatH:'Class features'},
 {luFeat:'Nowe cechy',luNewF:'Nowe cechy',luPickSub:'— wybierz podklasę —',luSubNeed:'Wybierz podklasę, żeby przejść dalej.',luSubLog:'{0} wybiera podklasę: {1}.',luSubMiss:'nie wybrano podklasy',clsFeatH:'Cechy klasy'});
