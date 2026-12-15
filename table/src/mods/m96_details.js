/* ================= m96: szczegóły — co daje pochodzenie, feat i gatunek =================
   W kreatorze postaci, w kreatorze awansu i w edycji (kowadło): pod wyborem pochodzenia, featu i gatunku
   pokazuje się od razu, co to daje. W zakładce „Cechy i zdolności” pochodzenie, gatunek i featy są opisane
   w całości (rozwinięte), a nie jako same nagłówki. */
addI18n({dtAb:'Ability scores',dtAbV:'+2 to one and +1 to another, or +1 to all three: {0}',dtSkills:'Skill proficiencies',dtTool:'Tool proficiency',
  dtFeat:'Origin feat',dtEq:'Starting equipment (choose one)',dtPre:'Prerequisite',dtRep:'can be taken more than once',dtCat:'{0} feat',
  dtFeatAb:'Ability score: +{0} to {1}',dtSize:'Size',dtSpeed:'Speed',dtDv:'Darkvision',dtRes:'Resistance',dtOr:' or ',
  dtAsi:'Ability Score Improvement: +2 to one ability score, or +1 to two of them (max 20).',dtNoDesc:'No description in the data pack.',
  dtWhat:'What it gives'},
 {dtAb:'Cechy',dtAbV:'+2 do jednej i +1 do drugiej albo +1 do wszystkich trzech: {0}',dtSkills:'Umiejętności',dtTool:'Narzędzia',
  dtFeat:'Feat z pochodzenia',dtEq:'Wyposażenie startowe (do wyboru)',dtPre:'Wymaganie',dtRep:'można wziąć kilka razy',dtCat:'Feat: {0}',
  dtFeatAb:'Cecha: +{0} do {1}',dtSize:'Rozmiar',dtSpeed:'Szybkość',dtDv:'Widzenie w ciemności',dtRes:'Odporność',dtOr:' lub ',
  dtAsi:'Zwiększenie cech: +2 do jednej cechy albo +1 do dwóch (maks. 20).',dtNoDesc:'Brak opisu w paczce danych.',
  dtWhat:'Co to daje'});

const dtE=(...a)=>wzEl(...a);
function dtRow(label,val){return dtE('div',{className:'dtRow'},dtE('b',{textContent:label+': '}),typeof val==='string'?dtE('span',{textContent:val}):val)}
function dtParas(box,text){String(text||'').split(/\n+/).map(s=>s.trim()).filter(Boolean).forEach(s=>{
  const m=s.match(/^([^.:]{2,48}[.:])\s+(.+)$/),small=/^(of|the|and|or|a|an|to|in|on|for|with|de|del)$/i;
  const title=m&&m[1].slice(0,-1).split(/\s+/).length<=6&&m[1].slice(0,-1).split(/\s+/).every((w,i)=>/^[A-ZÀ-ŽĄĆĘŁŃÓŚŹŻ0-9(]/.test(w)||(i>0&&small.test(w)));
  box.append(title?dtE('p',{},dtE('b',{textContent:m[1]+' '}),m[2]):dtE('p',{textContent:s}))})}
function dtFeatBox(f,o){o=o||{};const b=dtE('div',{className:'dtBox dtFt'});if(!f)return b;
  if(o.title)b.append(dtE('div',{className:'dtT'},dtE('b',{textContent:f.name}),dtE('span',{className:'smd',textContent:' · '+tr('dtCat',f.category||'')})));
  const meta=[];if(!o.title&&!o.nest&&f.category)meta.push(tr('dtCat',f.category));if(f.prereq)meta.push(tr('dtPre')+': '+f.prereq);if(f.repeatable)meta.push(tr('dtRep'));
  if(meta.length)b.append(dtE('div',{className:'dtMeta',textContent:meta.join(' · ')}));
  if(f.fluff)b.append(dtE('div',{className:'dtFluff',textContent:f.fluff}));
  if(f.desc)dtParas(b,f.desc);else b.append(dtE('p',{className:'smd',textContent:tr('dtNoDesc')}));
  const ab=(f.asi&&(f.asi.from||f.asi.abilities||f.asi.choose))||[];
  if(Array.isArray(ab)&&ab.length)b.append(dtE('div',{className:'dtMeta',textContent:tr('dtFeatAb',f.asi.amount||1,ab.map(k=>ABIL_PL[k]||k).join(tr('dtOr')))}));
  return b}
function dtBgBox(bg,o){o=o||{};const b=dtE('div',{className:'dtBox dtBg'});if(!bg)return b;
  if(bg.desc)dtParas(b,bg.desc);
  if(bg.ab&&bg.ab.length)b.append(dtRow(tr('dtAb'),tr('dtAbV',bg.ab.map(k=>ABIL_PL[k]||k).join(', '))));
  if(bg.skills&&bg.skills.length)b.append(dtRow(tr('dtSkills'),bg.skills.map(k=>{try{return skName(k)}catch(e){return k}}).join(', ')));
  if(bg.tool)b.append(dtRow(tr('dtTool'),bg.tool));
  try{const eq=(typeof EQ_BG!=='undefined'&&EQ_BG[bg.id])||[];if(eq.length){const l=dtE('div',{className:'dtEq'});eq.forEach((o,i)=>l.append(dtE('div',{},dtE('b',{className:'dtL',textContent:String.fromCharCode(65+i)}),' '+(typeof eqLabel==='function'?eqLabel(o):((o.gp||0)+' GP')))));b.append(dtRow(tr('dtEq'),l))}}catch(e){}
  if(bg.feat){const f=ftById(bg.feat);b.append(dtRow(tr('dtFeat'),(f?f.name:bg.feat)+(bg.featNote?` (${bg.featNote})`:'')));if(f&&o.nest!==false){const fb=dtFeatBox(f,{nest:true});fb.classList.add('dtNest');b.append(fb)}}
  return b}
function dtSpBox(sp){const b=dtE('div',{className:'dtBox dtSp'});if(!sp)return b;
  const meta=[];if(sp.size)meta.push(tr('dtSize')+': '+((sp.sizeChoice&&sp.sizeChoice.length>1)?sp.sizeChoice.join(tr('dtOr')):sp.size));
  if(sp.speed)meta.push(tr('dtSpeed')+': '+sp.speed+' ft');if(sp.darkvision)meta.push(tr('dtDv')+': '+sp.darkvision+' ft');
  if(sp.resist&&sp.resist.length)meta.push(tr('dtRes')+': '+sp.resist.join(', '));
  if(meta.length)b.append(dtE('div',{className:'dtMeta',textContent:meta.join(' · ')}));
  if(sp.desc)dtParas(b,sp.desc);
  (sp.traits||[]).forEach(x=>b.append(dtE('p',{},dtE('b',{textContent:x.name+'. '}),x.text||'')));
  return b}

/* wybór w <select>: rozpoznaje listę featów / pochodzeń / gatunków po wartościach opcji i dokłada opis pod spodem */
function dtKind(sel){const v=[...sel.options].map(o=>o.value.replace(/^f:/,'')).filter(Boolean);if(v.length<2)return'';
  const n=f=>v.filter(f).length;
  if(n(x=>ftById(x))>=2)return'feat';if(n(x=>bgById(x))>=2)return'bg';if(n(x=>spById(x))>=2)return'sp';return''}
function dtBoxFor(kind,val,o){o=o||{};val=(val||'').replace(/^f:/,'');
  if(kind==='feat'){if(val==='asi'){const b=dtE('div',{className:'dtBox'});b.append(dtE('p',{textContent:tr('dtAsi')}));return b}const f=ftById(val);return f?dtFeatBox(f):null}
  if(kind==='bg'){const g=bgById(val);return g?dtBgBox(g,o):null}
  if(kind==='sp'){const s=spById(val);return s?dtSpBox(s):null}return null}
function dtAttach(sel,opt){opt=opt||{};const kind=dtKind(sel);if(!kind||(opt.only&&!opt.only.includes(kind)))return;
  const anchor=sel.parentElement&&sel.parentElement.tagName==='LABEL'?sel.parentElement:sel;
  const put=()=>{let nx=anchor.nextElementSibling;if(nx&&nx.classList.contains('dtBox')&&nx.dataset.dtFor==='1')nx.remove();
    const box=dtBoxFor(kind,sel.value,opt);if(!box)return;box.dataset.dtFor='1';box.classList.add('dtUnder');anchor.after(box)};
  put();if(!sel.dataset.dt){sel.dataset.dt=1;sel.addEventListener('change',put)}}
function dtScan(root,opt){if(!root)return;root.querySelectorAll('select').forEach(s=>{if(s.classList.contains('bdSel'))return;try{dtAttach(s,opt)}catch(e){}})}

/* kreator postaci i kreator awansu: gatunek ma już swoje cechy, więc tylko pochodzenie i featy */
function dtWzClean(body){if(!wz||lu||!body)return;const sk=tr('skillsH')+': ',names=[wz.feat,wz.feat2].map(id=>{const f=id&&ftById(id);return f?f.name+'.':null}).filter(Boolean);
  [...body.children].forEach(el=>{if(el.tagName!=='DIV'||!el.classList.contains('smd')||el.classList.contains('dtBox'))return;
    if(el.textContent.startsWith(sk)&&body.querySelector('select option[value="'+(wz.background||'§')+'"]'))el.remove();
    else{const b=el.firstElementChild;if(b&&b.tagName==='B'&&names.includes(b.textContent.trim()))el.remove()}})}
const _wzr96=wzRender;wzRender=function(){const r=_wzr96.apply(this,arguments);try{const body=$('#wzBody');dtWzClean(body);dtScan(body,{only:['feat','bg'],nest:false})}catch(e){}return r};
const _lur96=luRender;luRender=function(){const r=_lur96.apply(this,arguments);try{dtScan($('#wzBody'),{only:['feat','bg']})}catch(e){}return r};

/* karta: edycja (kowadło) i zakładka „Cechy i zdolności” */
function dtSheet(){const info=smInfo;if(!info)return;
  dtEdit();
  const fe=Q('#pgFeat');if(!fe)return;
  const head=s=>{const h=s.querySelector(':scope>h3');return h?h.textContent.replace(/[▾▸]/g,'').trim():''};
  const secs=[...fe.querySelectorAll(':scope>section.pgCard')].filter(s=>!s.id);
  const keep=s=>{[...s.children].forEach(ch=>{if(ch.tagName!=='H3')ch.remove()})};
  const bg=bgById(info.background),sp=info.species&&spById(info.species.id);
  secs.forEach(s=>{const h=head(s);
    if(bg&&h===`${tr('background')}: ${bg.name}`){keep(s);s.append(dtBgBox(bg));s.classList.add('dtCard')}
    else if(sp&&h===`${tr('speciesTr')}: ${sp.name}`){keep(s);s.append(dtSpBox(sp));s.classList.add('dtCard')}
    else if(h===tr('feats')){keep(s);(info.feats||[]).forEach(id=>{const f=ftById(id);
        s.append(dtE('details',{className:'pgSpell dtFeatI',open:true},dtE('summary',{},dtE('b',{textContent:f?f.name:id}),dtE('span',{textContent:f?tr('dtCat',f.category||''):''})),f?dtFeatBox(f,{nest:true}):dtE('p',{className:'smd',textContent:tr('dtNoDesc')})))});s.classList.add('dtCard')}
    else if(h===tr('classFeat')){s.querySelectorAll('details').forEach(d=>d.open=true)}});
  try{if(typeof ftApply==='function')ftApply()}catch(e){}}
/* edycja: pod pochodzeniem pełny opis; cechy gatunku i opisy featów rozwinięte */
function dtEdit(){const ed=Q('#pgEditOv')||Q('#smChar');if(!ed)return;dtScan(ed,{only:['bg']});
  const op=d=>{if(!d.dataset.dtOpen){d.dataset.dtOpen=1;d.open=true}};
  ed.querySelectorAll('details.featItem').forEach(op);
  ed.querySelectorAll('select').forEach(s=>{if(dtKind(s)!=='sp')return;const sec=s.closest('section');if(sec)sec.querySelectorAll('details').forEach(op)})}
const _smr96=smRender;smRender=function(){const r=_smr96.apply(this,arguments);try{dtEdit()}catch(e){console.error(e)}return r};
const _smv96=smView;smView=function(){const r=_smv96.apply(this,arguments);try{dtSheet()}catch(e){console.error(e)}return r};

(()=>{const css=`.dtBox{margin:6px 0 10px;padding:8px 12px;border-left:3px solid var(--gold,#e0b25a);background:rgba(224,178,90,.06);border-radius:0 8px 8px 0;font-size:13px;line-height:1.45;max-width:760px}
.dtBox p{margin:4px 0}.dtBox .dtMeta{color:var(--mute);font-size:12px;margin:2px 0 4px}.dtBox .dtFluff{font-style:italic;color:var(--mute);margin:2px 0 6px}
.dtBox .dtRow{margin:3px 0}.dtBox .dtEq{margin:2px 0 0 4px}.dtBox .dtEq .dtL{display:inline-block;min-width:16px;color:var(--text)}#pgFeat .dtBox div{padding-left:0}#pgFeat .dtBox .dtEq{margin-left:4px}.dtBox .dtRow b{color:var(--gold,#e0b25a);font-weight:600}.dtBox .dtT{margin-bottom:2px}
.dtBox.dtNest{margin:4px 0 2px 10px;background:rgba(255,255,255,.03);border-left-color:var(--c5a4636,#5a4636)}
.dtUnder{flex-basis:100%;width:100%;box-sizing:border-box}
#pgFeat section.dtCard .dtBox{max-width:none;margin:4px 0 2px}#pgFeat details.dtFeatI>summary{font-size:14px}#pgFeat details.dtFeatI>summary span{color:var(--mute);font-size:12px}
#pgFeat details.dtFeatI{padding:6px 0}#pgFeat details.dtFeatI>.dtBox{margin-top:6px}`;
  const s=document.createElement('style');s.id='dtCss';s.textContent=css;document.head.append(s)})();
