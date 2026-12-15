/* ================= m86: pełny kreator postaci na dowolny poziom =================
   Nowe kroki: „Poziomy” (podklasa dla każdej klasy, zwiększenia cech / featy / Epic Boon / Fighting Style)
   oraz „Opcje klasy” (Weapon Mastery, Metamagia, Inwokacje, Magic Initiate).
   Wybory trzymane w wz jako prośby; wzInfo() nakłada je w kolejności slotów (bdSet), więc limity cech i premie featów liczą się jak w karcie.
   Krok „Wykończenie” pokazuje podsumowanie i to, co zostało do wybrania (można dokończyć później w karcie). */
const WZ_MM_NEED=lv=>lv>=17?6:lv>=10?4:lv>=2?2:0;
const wzSubCls=info=>(info.classes||[]).filter(c=>subsFor(c.name).length&&c.level>=subLevel(c.name));
const wzLvNeed=info=>bdSlots(info).length>0||wzSubCls(info).length>0;
const wzInvMax=info=>{const l=clsLv(info,'warlock');return l&&CD.warlock&&CD.warlock.inv?CD.warlock.inv[Math.min(20,l)-1]||0:0};
const wzHasMi=info=>(info.feats||[]).includes('magic-initiate');
const wzOptNeed=info=>masteryMax(info)>0||WZ_MM_NEED(clsLv(info,'sorcerer'))>0||wzInvMax(info)>0||wzHasMi(info);
const wzMasteryPool=info=>{let cat=[];try{cat=itemCatalog()}catch(e){}return cat.filter(i=>i.kind==='weapon'&&i.mastery&&wpnProf(info,i)).sort((a,b)=>a.name.localeCompare(b.name))};

/* kroki */
const _ws86=wzSteps;wzSteps=function(){const s=_ws86.apply(this,arguments);if(!wz||lu)return s;let info;try{info=wzInfo()}catch(e){return s}
  const out=s.slice();if(wzLvNeed(info)){const i=out.indexOf('wzStats');out.splice(i+1,0,'wzLevels')}
  if(wzOptNeed(info)){const j=out.indexOf('wzSkills');out.splice(j+1,0,'wzOpts')}return out};

/* wzInfo: nałożenie wyborów z kreatora */
const _wzi86=wzInfo;wzInfo=function(){const info=_wzi86.apply(this,arguments);if(!wz||!info)return info;
  try{info.picks={};info.picksV=1;const req=wz.picks||{};
    bdSlots(info).forEach(s=>{const r=req[s.id];if(r&&r.t)bdSet(info,s.id,r);else info.picks[s.id]={t:''}});
    Object.values(info.picks).forEach(p=>{delete p.ft});
    const mm=masteryMax(info);if(mm)info.mastery=(wz.mastery||[]).slice(0,mm);
    const mn=WZ_MM_NEED(clsLv(info,'sorcerer'));if(mn)info.metamagic=(wz.metamagic||[]).slice(0,mn);
    const im=wzInvMax(info);if(im){const wl=clsLv(info,'warlock');info.invocations=(wz.invocations||[]).filter(id=>{const x=INVOCATIONS.find(y=>y[0]===id);return x&&x[2]<=wl}).slice(0,im)}
    if(wzHasMi(info)&&wz.mi)info.mi=JSON.parse(JSON.stringify(wz.mi));
    deriveInfo(info)}catch(e){console.error('wz86',e)}
  return info};

/* co zostało do wybrania (krok końcowy i licznik) */
function wzTodo(info){const out=[];
  wzSubCls(info).forEach(c=>{if(!subFor(info,c.name))out.push(tr('wzTdSub',clsLabel(c.name)))});
  const p=bdPending(info);if(p.length)out.push(tr('wzTdPicks',p.length));
  const mm=masteryMax(info);if(mm&&(info.mastery||[]).length<mm)out.push(tr('wzTdMast',mm-(info.mastery||[]).length));
  const mn=WZ_MM_NEED(clsLv(info,'sorcerer'));if(mn&&(info.metamagic||[]).length<mn)out.push(tr('wzTdMeta',mn-(info.metamagic||[]).length));
  const im=wzInvMax(info);if(im&&(info.invocations||[]).length<im)out.push(tr('wzTdInv',im-(info.invocations||[]).length));
  if(wzHasMi(info)){const m=info.mi;if(!m||(m.c||[]).filter(Boolean).length<2||!m.l1)out.push(tr('wzTdMi'))}
  return out}

/* ---------- krok „Poziomy” ---------- */
function wzLevelsBody(body){const E=wzEl,info=wzInfo(),abName=k=>ABIL_PL[k]||k;wz.picks=wz.picks||{};
  const subs=(info.classes||[]).filter(c=>subsFor(c.name).length);
  if(subs.length){const sec=E('section',{className:'wzLvSec'},E('h3',{textContent:tr('wzSubH')}));
    subs.forEach(c=>{const lv=subLevel(c.name),row=E('div',{className:'bdRow'},E('b',{textContent:`${clsLabel(c.name)} ${c.level}`}));
      if(c.level<lv){row.append(E('span',{className:'smd',textContent:tr('wzSubAt',lv)}));sec.append(row);return}
      const cur=subFor(info,c.name);
      const sel=wzSel([['',tr('bdChoose')],...subsFor(c.name).map(s=>[s.name,s.name])],cur?cur.name:'',v=>{const tmp={subclass:wz.subclass||''};setSubFor(tmp,c.name,v);wz.subclass=tmp.subclass;wzRender()});
      sel.className='bdSel';row.append(sel);if(!cur)row.classList.add('bdTodo');
      if(cur&&(cur.desc||(cur.features||[]).length)){const fs=(cur.features||[]).filter(f=>(f.level||3)<=c.level);
        row.append(E('details',{className:'featItem'},E('summary',{textContent:tr('bdDesc')+(fs.length?` · ${fs.map(f=>f.name).join(', ')}`:'')}),...(cur.desc?[E('div',{className:'fluff',textContent:cur.desc})]:[]),...fs.map(f=>E('div',{},E('b',{textContent:`${f.name} (${f.level}). `}),String(f.text||'').slice(0,600)))))}
      sec.append(row)});
    body.append(sec)}
  const slots=bdSlots(info);
  if(slots.length){const sec=E('section',{className:'wzLvSec'},E('h3',{textContent:tr('bdH')}),E('div',{className:'smd',textContent:tr('wzLvHint')}));
    const pend=bdPending(info);if(pend.length)sec.append(E('div',{className:'bdPend',textContent:tr('bdPendN',pend.length)}));
    sec.append(E('div',{className:'smd',textContent:ABIL_KEYS.map(k=>`${abName(k)} ${info.abilities[k]}`).join(' · ')}));
    const put=(id,r)=>{wz.picks[id]=r;wzRender()};
    slots.forEach(s=>{const r=wz.picks[s.id]||{t:''},p=info.picks[s.id]||{t:''};
      const row=E('div',{className:'bdRow'+(bdOpen(p)?' bdTodo':'')},E('div',{className:'bdHead'},E('b',{textContent:`${clsLabel(s.cls)} ${s.lv}`}),E('span',{className:'smd',textContent:' · '+tr(s.kind==='fs'?'bdKFs':s.kind==='boon'?'bdKBoon':'bdKAsi')})));
      const feats=bdFeatsFor(info,s,p),opts=[['',tr('bdChoose')]];if(s.kind!=='fs')opts.push(['asi',tr('bdAsi')]);feats.forEach(f=>opts.push(['f:'+f.id,`${f.name} (${f.category})`]));
      const cur=r.t==='feat'?'f:'+r.f:r.t||'';
      const sel=wzSel(opts,cur,v=>{if(v.startsWith('f:')){const f=ftById(v.slice(2)),ab=bdFeatAb(f);put(s.id,{t:'feat',f:v.slice(2),fa:ab.length===1?ab[0]:''})}else put(s.id,{t:v})});sel.className='bdSel';row.append(sel);
      if(r.t==='asi'){const ks=Object.keys(r.a||{}),a=ks[0]||'',b=ks.length>1?ks[1]:'';
        const sa=wzSel([['',tr('bdAbPick')],...ABIL_KEYS.map(k=>[k,`${abName(k)} (${info.abilities[k]-((p.d||{})[k]||0)})`])],a,v=>{const na={};if(v){if(b&&b!==v){na[v]=1;na[b]=1}else na[v]=2}put(s.id,{t:'asi',a:na})});
        const sb=wzSel([['',tr('bdPlus2')],...ABIL_KEYS.filter(k=>k!==a).map(k=>[k,'+1 '+abName(k)])],b,v=>{const na={};if(a){if(v){na[a]=1;na[v]=1}else na[a]=2}put(s.id,{t:'asi',a:na})});
        row.append(E('div',{className:'bdSub'},E('span',{textContent:'+'+(b?1:2)+' '}),sa,E('span',{textContent:' '}),sb));
        if(Object.entries(r.a||{}).some(([k,v])=>((p.d||{})[k]||0)!==v))row.append(E('div',{className:'smd bdWarn',textContent:tr('bdCap')}))}
      if(r.t==='feat'){const f=ftById(r.f),ab=bdFeatAb(f);
        if(ab.length)row.append(E('div',{className:'bdSub'},wzSel([['',tr('bdAbPick')],...ab.map(k=>[k,`+${f.asi.amount||1} ${abName(k)}`])],r.fa||'',v=>put(s.id,{t:'feat',f:r.f,fa:v}))));
        if(f)row.append(E('details',{className:'featItem'},E('summary',{textContent:tr('bdDesc')}),E('div',{textContent:f.desc||''})))}
      sec.append(row)});
    if(!(CAT.feats||[]).length)sec.append(E('div',{className:'smd bdWarn',textContent:tr('bdNoCat')}));
    body.append(sec)}}

/* ---------- krok „Opcje klasy” ---------- */
function wzChips(list,sel,max,onTog,dimFn){const E=wzEl,g=E('div',{className:'pgMm'});
  list.forEach(([id,label,title])=>{const on=sel.includes(id),dim=dimFn&&dimFn(id),b=E('button',{className:'pgMmB'+(on?' on':'')+(dim?' dim':''),title:title||''});b.type='button';b.textContent=label;
    b.onclick=()=>{if(dim&&!on)return;if(!on&&sel.length>=max)return;onTog(id,!on)};g.append(b)});return g}
function wzOptsBody(body){const E=wzEl,info=wzInfo();
  const sec=(t,n,max,hint)=>{const s=E('section',{className:'wzLvSec'},E('h3',{textContent:`${t} (${n}/${max})`}));if(hint)s.append(E('div',{className:'smd',textContent:hint}));body.append(s);return s};
  const tog=(key,id,on)=>{wz[key]=(wz[key]||[]).filter(x=>x!==id);if(on)wz[key].push(id);wzRender()};
  const mm=masteryMax(info);if(mm){const pool=wzMasteryPool(info),cur=(wz.mastery||[]).slice(0,mm);const s=sec(tr('mastery'),cur.length,mm,tr('wzMastHint'));
    s.append(wzChips(pool.map(w=>[w.id,`${w.name} · ${cap1(w.mastery)}`,MASTERY[w.mastery]||'']),cur,mm,(id,on)=>tog('mastery',id,on)));if(!pool.length)s.append(E('div',{className:'smd bdWarn',textContent:tr('wzNoWpn')}))}
  const mn=WZ_MM_NEED(clsLv(info,'sorcerer'));if(mn){const cur=(wz.metamagic||[]).slice(0,mn);const s=sec(tr('metamagic'),cur.length,mn,'');
    s.append(wzChips(METAMAGIC.map(([id,n,c,d])=>[id,`${n} · ${c<0?'X':c} SP`,d]),cur,mn,(id,on)=>tog('metamagic',id,on)))}
  const im=wzInvMax(info);if(im){const wl=clsLv(info,'warlock'),cur=(wz.invocations||[]).filter(id=>{const x=INVOCATIONS.find(y=>y[0]===id);return x&&x[2]<=wl});const s=sec(tr('invocations'),cur.length,im,tr('invHint'));
    s.append(wzChips(INVOCATIONS.map(([id,n,min,d])=>[id,n+(min>1?` (${min}+)`:''),d]),cur,im,(id,on)=>tog('invocations',id,on),id=>{const x=INVOCATIONS.find(y=>y[0]===id);return x&&x[2]>wl}))}
  if(wzHasMi(info)){const mi=wz.mi||(wz.mi={list:'wizard',ab:'int',c:['',''],l1:''});const s=E('section',{className:'wzLvSec'},E('h3',{textContent:'Magic Initiate'}),E('div',{className:'smd',textContent:tr('miNote')}));
    const pool=lv=>(CAT.spells||[]).filter(x=>(x.classes||[]).includes(mi.list)&&x.level===lv).sort((a,b)=>a.name.localeCompare(b.name)).map(x=>[x.id,x.name]);
    const ch=fn=>v=>{fn(v);wzRender()};
    s.append(E('div',{className:'smRow'},wzSel(['cleric','druid','wizard'].map(l=>[l,cap1(l)]),mi.list,ch(v=>{mi.list=v;mi.c=['',''];mi.l1=''})),wzSel([['int','INT'],['wis','WIS'],['cha','CHA']],mi.ab,ch(v=>mi.ab=v))));
    const r2=E('div',{className:'smRow'});[0,1].forEach(k=>r2.append(wzSel([['','— cantrip —'],...pool(0)],mi.c[k]||'',ch(v=>{mi.c[k]=v}))));r2.append(wzSel([['','— level 1 —'],...pool(1)],mi.l1||'',ch(v=>mi.l1=v)));s.append(r2);body.append(s)}}

/* ---------- render ---------- */
const _wzr86=wzRender;wzRender=function(){const r=_wzr86.apply(this,arguments);if(!wz||lu)return r;
  try{const steps=wzSteps(),cur=steps[wz.step],body=$('#wzBody');if(wz.step>=steps.length){wz.step=steps.length-1;return wzRender()}
    if(cur==='wzLevels'){body.innerHTML='';wzLevelsBody(body)}
    else if(cur==='wzOpts'){body.innerHTML='';wzOptsBody(body)}
    else if(cur==='wzFinish'){
      /* podklasa wybiera się teraz w kroku „Poziomy” (dla każdej klasy osobno) */
      body.querySelectorAll('.sbBox,.wzSubInfo,.wzSubLater').forEach(e=>e.remove());
      [...body.querySelectorAll('label')].filter(l=>l.firstChild&&String(l.firstChild.textContent||'').startsWith(tr('subclass'))).forEach(l=>l.remove());
      const info=wzInfo(),E=wzEl,sum=E('section',{className:'wzLvSec wzSum86'},E('h3',{textContent:tr('wzSumH')}));
      const subs=subNames(info);sum.append(E('div',{className:'smd',textContent:`${tr('subclass')}: ${subs.length?subs.join(' / '):'—'}`}));
      const ft=(info.feats||[]).map(id=>(ftById(id)||{name:id}).name);sum.append(E('div',{className:'smd',textContent:`${tr('feats')}: ${ft.length?ft.join(', '):'—'}`}));
      const ex=[];if((info.mastery||[]).length)ex.push(tr('mastery')+': '+info.mastery.length);if((info.metamagic||[]).length)ex.push(tr('metamagic')+': '+info.metamagic.length);if((info.invocations||[]).length)ex.push(tr('invocations')+': '+info.invocations.length);
      if(ex.length)sum.append(E('div',{className:'smd',textContent:ex.join(' · ')}));
      const td=wzTodo(info);if(td.length)sum.append(E('div',{className:'bdPend',textContent:tr('wzTodoH')}),E('ul',{className:'wzTodo'},...td.map(x=>E('li',{textContent:x}))),E('div',{className:'smd',textContent:tr('wzTodoLater')}));
      else sum.append(E('div',{className:'smd wzAllOk',textContent:'✓ '+tr('wzAllOk')}));
      body.prepend(sum)}
    /* licznik zostałych wyborów przy krokach */
    try{const info=wzInfo(),n=bdPending(info).length+wzSubCls(info).filter(c=>!subFor(info,c.name)).length;if(n&&steps.includes('wzLevels')){const h=$('#wzSteps');h.innerHTML=h.innerHTML.replace(tr('wzLevels'),tr('wzLevels')+` <span class="bdBadge">${n}</span>`)}}catch(e){}
  }catch(e){console.error('wz86',e)}return r};

(()=>{const s=document.createElement('style');s.textContent=`.wzLvSec{margin:6px 0 12px}.wzLvSec h3{font-size:14px;margin:4px 0 6px;color:var(--gold,#e0b25a)}.wzTodo{margin:4px 0 4px 18px;padding:0;font-size:12.5px}.wzAllOk{color:#7fcf8f}.wzSum86{padding:8px 10px;border-radius:8px;background:rgba(255,255,255,.04)}`;document.head.append(s)})();

addI18n({wzLevels:'Levels',wzOpts:'Class options',wzSubH:'Subclasses',wzSubAt:'Subclass from level {0}.',wzLvHint:'Everything the class levels give you. You can change it later in the sheet (Edit).',
  wzMastHint:'Weapons whose mastery property you can use.',wzNoWpn:'No weapons with mastery in the catalog — load the SRD pack.',wzSumH:'Summary',wzTodoH:'Still to choose:',
  wzTodoLater:'You can create the character now and finish these in the sheet.',wzAllOk:'All choices made.',wzTdSub:'subclass ({0})',wzTdPicks:'level choices: {0}',wzTdMast:'Weapon Mastery: {0}',wzTdMeta:'Metamagic: {0}',wzTdInv:'Invocations: {0}',wzTdMi:'Magic Initiate spells'},
 {wzLevels:'Poziomy',wzOpts:'Opcje klasy',wzSubH:'Podklasy',wzSubAt:'Podklasa od {0}. poziomu.',wzLvHint:'Wszystko, co dają poziomy klas. Później możesz to zmienić w karcie (Edycja).',
  wzMastHint:'Bronie, których właściwości mistrzowskich możesz używać.',wzNoWpn:'Brak broni z właściwością mistrzowską w katalogu — wczytaj paczkę SRD.',wzSumH:'Podsumowanie',wzTodoH:'Zostało do wybrania:',
  wzTodoLater:'Możesz już stworzyć postać i dokończyć to w karcie.',wzAllOk:'Wszystkie wybory zrobione.',wzTdSub:'podklasa ({0})',wzTdPicks:'wybory z poziomów: {0}',wzTdMast:'Weapon Mastery: {0}',wzTdMeta:'Metamagia: {0}',wzTdInv:'Inwokacje: {0}',wzTdMi:'czary Magic Initiate'});
