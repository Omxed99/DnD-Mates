/* ================= m89: pełne opisy czarów na karcie postaci =================
   1. Okienko czaru i rozwinięcie na liście: opis fabularny (z paczek), pełny opis zasad z akapitami, „na wyższych poziomach”.
   2. Gracz dostaje od MG definicje WSZYSTKICH czarów ze swojej karty (także użytkowych, nie tylko tych z obrażeniami),
      więc u gracza karta też ma pełne opisy. W chmurze definicje z katalogu MG i tak zapisują się tylko jako odnośniki. */
function spParas(d,txt,cls){const box=d.createElement('div');box.className=cls||'spDesc';String(txt||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).forEach(p=>{const e=d.createElement('p');e.textContent=p;box.append(e)});return box}
function spFull(s){const d=sdoc||document,box=d.createElement('div');box.className='spFull';
  if(s.legacy){const g=d.createElement('div');g.className='smd spLeg';g.textContent='Legacy · '+String(s.src||s.book||'').replace(/^Legacy: /,'');g.title=tr('lgTip');box.append(g)}
  if(s.fluff)box.append(spParas(d,s.fluff,'fluff'));
  if(s.desc)box.append(spParas(d,s.desc));
  if(s.higher){const h=d.createElement('div');h.className='spDesc';const b=d.createElement('b');b.textContent=tr('pdfHigher')+'. ';h.append(b,s.higher);box.append(h)}
  if(s.material){const m=d.createElement('div');m.className='smd';m.textContent=tr('components')+': '+(s.components||[]).join(', ')+' ('+s.material+')';box.append(m)}
  const more=d.createElement('button');more.className='spMore';more.type='button';more.textContent='🔍 '+tr('spMore');more.onclick=e=>{e.preventDefault();try{spInfoOpen(s,smInfo,d)}catch(x){}};box.append(more);
  return box}
/* okienko czaru: opis fabularny nad opisem zasad, akapity zamiast jednego bloku */
const _sio89=spInfoOpen;spInfoOpen=function(sp,info,doc){const r=_sio89.apply(this,arguments);try{if(typeof sp==='string')sp=getSpell(sp);const d=doc||document,box=d.querySelector('#spInfo .spBox');if(!sp||!box)return r;
  box.querySelectorAll('.spDesc').forEach(el=>{if(el.childElementCount)return;const t=el.textContent;if(/\n/.test(t)){const n=spParas(d,t);el.replaceWith(n)}});
  if(sp.fluff&&!box.querySelector('.spFluffB')){const h=d.createElement('h4');h.textContent=tr('spFluffH');const f=spParas(d,sp.fluff,'fluff spFluffB');const st=box.querySelector('.spStats');if(st){st.after(h);h.after(f)}else box.append(h,f)}}catch(e){console.error(e)}return r};

/* definicje czarów dla graczy: wszystko, co jest w karcie (lista, księga, Magic Initiate, dodatkowe) */
function spIdsOf(sh){const ids=new Set(sh&&sh.spells||[]);const i=sh&&sh.info;if(i){Object.values(i.book||{}).forEach(b=>[...(b.c||[]),...(b.p||[])].forEach(id=>ids.add(id)));
  (i.extra||[]).forEach(id=>ids.add(typeof id==='string'?id:id&&id.id));if(i.mi){(i.mi.c||[]).forEach(id=>ids.add(id));if(i.mi.l1)ids.add(i.mi.l1)}(i.arcanum||[]).forEach(id=>ids.add(id));(i.spMast||[]).forEach(id=>ids.add(id));(i.sigSp||[]).forEach(id=>ids.add(id))}
  ids.delete(undefined);ids.delete(null);ids.delete('');return[...ids]}
function spMissing(ids){const o={};ids.forEach(id=>{if(S.defs&&S.defs[id])return;const d=CAT.spells.find(s=>s.id===id);if(d)o[id]=d});return o}
function spEnrich(a){try{if(!isHost||!a)return;const sh=a.k==='sheet'?a.sheet:a.k==='add'&&a.t?a.t.sheet:null;if(!sh||!sh.info)return;const m=spMissing(spIdsOf(sh));if(Object.keys(m).length)a.defs=Object.assign({},a.defs||{},m)}catch(e){}}
const _snd89=send;send=function(a){spEnrich(a);return _snd89.apply(this,arguments)};
const _hg89=hostGuard;hostGuard=function(a,c){const r=_hg89.apply(this,arguments);if(r!==false){const before=a&&a.defs?Object.keys(a.defs).length:0;spEnrich(a);
  /* autor zmiany nie dostaje rozgłoszenia — definicje odsyłamy mu osobno (po zastosowaniu akcji) */
  if(a&&a.defs&&Object.keys(a.defs).length>before&&c){const id=a.k==='sheet'?a.id:a.t&&a.t.id,defs=a.defs;setTimeout(()=>{try{const t=tokById(id);if(t&&c.open)c.send({t:'act',a:{k:'sheet',id,sheet:JSON.parse(JSON.stringify(t.sheet)),defs}})}catch(e){}},0)}}return r};
/* MG: postacie, które już są na stole, dostają brakujące definicje raz (np. po starcie albo wczytaniu paczki) */
function spSweep(){try{if(!isHost)return;S.tokens.forEach(t=>{if(!t.sheet||!t.sheet.info||!(t.owner||isPc(t)))return;const m=spMissing(spIdsOf(t.sheet));if(Object.keys(m).length)_snd89({k:'sheet',id:t.id,sheet:t.sheet,defs:m})})}catch(e){}}
setTimeout(spSweep,4000);
{const _lc=loadCatalog;loadCatalog=async function(){const r=await _lc.apply(this,arguments);setTimeout(spSweep,300);return r}}

(()=>{const s=document.createElement('style');s.id='spfCss';s.textContent=`.spFull p{margin:0 0 6px}.spFull .fluff,.spBox .fluff{font-style:italic;opacity:.85;margin-bottom:8px}.spFull .spDesc{margin-bottom:6px}.spMore{font-size:12px;padding:2px 8px;margin-top:4px}.spBox .spDesc p{margin:0 0 6px}`;document.head.append(s)})();
{const _b=bindSheetUI;bindSheetUI=function(d){const r=_b.apply(this,arguments);try{if(d&&d!==document&&!d.getElementById('spfCss')){const s=d.createElement('style');s.id='spfCss';s.textContent=document.getElementById('spfCss').textContent;d.head.append(s)}}catch(e){}return r}}
addI18n({spMore:'Full spell card',spFluffH:'Description'},{spMore:'Pełna karta czaru',spFluffH:'Opis'});
