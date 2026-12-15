/* ================= m90: umiejętności w kreatorze — wybór według źródła =================
   Zamiast jednej listy z cyklem kropek: osobna sekcja dla każdego źródła (tło — przyznane od razu, klasa, wieloklasowość,
   gatunek, feat Skilled) z własnym limitem i listą, potem ekspertyza tylko z umiejętności, w których postać ma biegłość.
   Umiejętność wybrana w jednym źródle jest zablokowana w pozostałych. Wynik trafia do wz.skills (1 = biegłość, 2 = ekspertyza). */
const skAll=()=>SKILLS.map(x=>x[0]);
const skKey=(s,i)=>i+':'+s.name;
function skState(info){const b=skillBudget(Object.assign({},info,{skills:{}}));wz.skSrc=wz.skSrc||{};wz.skExp=wz.skExp||{};
  const fixed=new Set();b.src.forEach(s=>{if(s.fixed)s.fixed.forEach(k=>fixed.add(k))});
  const srcs=b.src.map((s,i)=>({key:skKey(s,i),name:s.name,n:s.fixed?0:s.n,list:s.list===ANY?skAll():s.list.slice(),fixed:s.fixed||null}));
  /* pierwszy raz: rozdziel istniejące wz.skills między źródła */
  if(!wz.skInit){wz.skInit=1;const have=Object.keys(wz.skills||{}).filter(k=>!fixed.has(k));
    srcs.forEach(s=>{if(s.fixed)return;const sel=wz.skSrc[s.key]=[];have.slice().forEach(k=>{if(sel.length<s.n&&s.list.includes(k)){sel.push(k);have.splice(have.indexOf(k),1)}})});
    const ex=Object.entries(wz.skills||{}).filter(([k,v])=>v>=2).map(([k])=>k);b.exp.forEach((e,i)=>{wz.skExp[skKey(e,i)]=ex.splice(0,e.n)})}
  /* porządki: poza listą, ponad limit, zdublowane z tłem albo z wcześniejszym źródłem */
  const taken=new Set(fixed);
  srcs.forEach(s=>{if(s.fixed)return;let sel=(wz.skSrc[s.key]||[]).filter(k=>s.list.includes(k)&&!taken.has(k));sel=sel.slice(0,s.n);wz.skSrc[s.key]=sel;sel.forEach(k=>taken.add(k))});
  Object.keys(wz.skSrc).forEach(k=>{if(!srcs.some(s=>s.key===k))delete wz.skSrc[k]});
  const exps=b.exp.map((e,i)=>({key:skKey(e,i),name:e.name,n:e.n})),exTaken=new Set();
  exps.forEach(e=>{let sel=(wz.skExp[e.key]||[]).filter(k=>taken.has(k)&&!exTaken.has(k)).slice(0,e.n);wz.skExp[e.key]=sel;sel.forEach(k=>exTaken.add(k))});
  Object.keys(wz.skExp).forEach(k=>{if(!exps.some(e=>e.key===k))delete wz.skExp[k]});
  const sk={};taken.forEach(k=>sk[k]=1);exTaken.forEach(k=>sk[k]=2);
  /* wz.skills to ten sam obiekt, który kreator podaje do wzInfo — podmieniamy zawartość */
  wz.skills=wz.skills||{};Object.keys(wz.skills).forEach(k=>delete wz.skills[k]);Object.assign(wz.skills,sk);
  return{srcs,exps,fixed,taken,exTaken}}
function skChip(info,k,on,dis,why,onClick){const E=wzEl,d=SKILLS.find(x=>x[0]===k),b=E('button',{className:'pgMmB skChip'+(on?' on':'')+(dis?' dim':''),type:'button',title:why||''});
  b.append(E('span',{textContent:d[1]}),E('small',{textContent:' '+(ABIL_PL[d[2]]||d[2])+' '+sg(abMod(info.abilities[d[2]]||10))}));if(!dis)b.onclick=onClick;return b}
function skStep(body){const E=wzEl;let info=wzInfo();const st=skState(info);info=wzInfo();
  const top=E('div',{className:'wzSkTop'},skillBudgetEl(info));body.append(top);
  [...st.srcs.filter(s=>s.fixed),...st.srcs.filter(s=>!s.fixed)].forEach(s=>{const sec=E('section',{className:'wzLvSec'});
    if(s.fixed){sec.append(E('h3',{textContent:`${s.name} · ${tr('skGranted')}`}),E('div',{className:'pgMm'},...s.fixed.map(k=>skChip(info,k,true,true,tr('skFromBg')))));body.append(sec);return}
    const sel=wz.skSrc[s.key]||[];
    sec.append(E('h3',{textContent:`${s.name} · ${tr('skPickN',s.n)} (${sel.length}/${s.n})`}));
    const g=E('div',{className:'pgMm'});
    s.list.forEach(k=>{const on=sel.includes(k),other=!on&&st.taken.has(k),full=!on&&sel.length>=s.n;
      g.append(skChip(info,k,on,other||full,other?tr('skHave'):full?tr('skFull'):'',()=>{const a=wz.skSrc[s.key]=(wz.skSrc[s.key]||[]).filter(x=>x!==k);if(!on)a.push(k);wzRender()}))});
    sec.append(g);if(sel.length<s.n)sec.classList.add('wzSkTodo');body.append(sec)});
  st.exps.forEach(e=>{const sel=wz.skExp[e.key]||[],sec=E('section',{className:'wzLvSec'},E('h3',{textContent:`${e.name} · ${tr('skExpN',e.n)} (${sel.length}/${e.n})`}),E('div',{className:'smd',textContent:tr('skExpHint')}));
    const g=E('div',{className:'pgMm'});
    [...st.taken].sort((a,b)=>skName(a).localeCompare(skName(b))).forEach(k=>{const on=sel.includes(k),other=!on&&st.exTaken.has(k),full=!on&&sel.length>=e.n;
      g.append(skChip(info,k,on,other||full,other?tr('skHaveExp'):full?tr('skFull'):'',()=>{const a=wz.skExp[e.key]=(wz.skExp[e.key]||[]).filter(x=>x!==k);if(!on)a.push(k);wzRender()}))});
    if(!st.taken.size)g.append(E('div',{className:'smd',textContent:tr('skExpNone')}));
    sec.append(g);if(sel.length<e.n)sec.classList.add('wzSkTodo');body.append(sec)})}
const _wzr90=wzRender;wzRender=function(){const r=_wzr90.apply(this,arguments);if(!wz||lu)return r;
  try{const steps=wzSteps(),cur=steps[wz.step];if(cur==='wzSkills'){const body=$('#wzBody');body.innerHTML='';skStep(body)}}catch(e){console.error('wz90',e)}return r};
/* nowy kreator: wybór zaczyna się od zera (bez starych przydziałów z poprzedniej postaci) */
const _ow90=openWizard;openWizard=function(){const r=_ow90.apply(this,arguments);try{if(wz){delete wz.skInit;wz.skSrc={};wz.skExp={}}}catch(e){}return r};
/* zmiana tła w kroku „Pochodzenie”: wybory z innych źródeł zostają, porządki zrobi skState */
(()=>{const s=document.createElement('style');s.textContent=`#wzBody .pgMmB.on{background:var(--gold,#e0b25a);color:#1b1408;border-color:var(--gold,#e0b25a);font-weight:600}#wzBody .pgMmB.on small{opacity:.75;color:#1b1408}#wzBody .pgMmB.on::before{content:'✓ '}#wzBody .pgMmB.on.dim{opacity:.85;cursor:default}#wzBody .pgMmB.dim:not(.on){opacity:.4;cursor:not-allowed}.skChip small{opacity:.7}.wzSkTodo h3::after{content:' •';color:var(--gold,#e0b25a)}.wzSkTop{position:sticky;top:0;z-index:1;background:var(--c161b2b,#161b2b);padding:4px 0}`;document.head.append(s)})();
addI18n({skGranted:'granted',skFromBg:'From your background',skPickN:'choose {0}',skHave:'Already proficient from another source',skFull:'Limit reached — unselect another first',
  skExpN:'choose {0}',skExpHint:'Expertise doubles the proficiency bonus; only skills you are proficient in.',skHaveExp:'Already chosen for another Expertise',skExpNone:'Choose proficiencies first.'},
 {skGranted:'przyznane',skFromBg:'Z tła',skPickN:'wybierz {0}',skHave:'Masz już biegłość z innego źródła',skFull:'Limit osiągnięty — najpierw odznacz inną',
  skExpN:'wybierz {0}',skExpHint:'Ekspertyza podwaja premię z biegłości; tylko umiejętności, w których masz biegłość.',skHaveExp:'Już wybrana do innej ekspertyzy',skExpNone:'Najpierw wybierz biegłości.'});
