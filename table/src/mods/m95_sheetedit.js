/* ================= m95: edycja postaci pod kowadłem =================
   Zamiast zakładki „Edycja” w karcie jest przycisk z kowadłem w nagłówku karty. Otwiera edycję w osobnym panelu nad kartą
   (klasy, cechy, featy, czary, odporności), z jednym przyciskiem „Gotowe”. Licznik brakujących wyborów jest na przycisku.
   Działa tak samo w karcie na stole i w osobnym oknie karty. */
addI18n({peBtn:'Edit',peBtnT:'Edit the character: classes, ability scores, feats, spells, resistances',peTitle:'Edit character',peDone:'Done',
  peHint:'Changes are saved when you press “Done”.',bdReqQ:'Allow editing the character (respec)? You can lock it again under the anvil (Edit) on the character sheet.'},
 {peBtn:'Edytuj',peBtnT:'Edytuj postać: klasy, cechy, featy, czary, odporności',peTitle:'Edycja postaci',peDone:'Gotowe',
  peHint:'Zmiany zapisują się po kliknięciu „Gotowe”.',bdReqQ:'Pozwolić na edycję postaci (respec)? Możesz ją znów zablokować pod kowadłem (Edytuj) w karcie postaci.'});

function peOv(d){return(d||sdoc).getElementById('pgEditOv')}
function peIsOpen(d){const o=peOv(d);return!!(o&&!o.hidden)}
function peName(){try{const t=smTok();return t?t.name:''}catch(e){return''}}
function peOpen(){const d=sdoc,o=peOv(d);if(!o)return;
  o.querySelector('.peWho').textContent=peName();o.hidden=false;
  const b=o.querySelector('.peBox');if(b)b.scrollTop=0;try{o.querySelector('#peDone').focus({preventScroll:true})}catch(e){}}
function peClose(save){const o=peOv();if(!o||o.hidden)return;o.hidden=true;
  if(save!==false){try{if(smTokId&&sheetIsOpen()){smCommit();pgToast(tr('sheetSaved'))}}catch(e){}}
  try{const b=sdoc.getElementById('pgEdit');if(b)b.focus({preventScroll:true})}catch(e){}}

/* zakładka „build” znika; przejście do niej otwiera panel */
const _pgt95=pgTab;pgTab=function(n){
  if(n==='build'){const cur=[...QA('.pgTabs button.on')].map(b=>b.dataset.tab).find(x=>x&&x!=='build')||'actions';_pgt95.call(this,cur);peOpen();return}
  const o=peOv();if(o&&!o.hidden)o.hidden=true;return _pgt95.apply(this,arguments)};

function peBuild(d){if(!d||d.getElementById('pgEditOv'))return;
  const pane=d.querySelector('.pgPane[data-pane=build]'),btns=d.querySelector('.pgBtns'),wrap=d.querySelector('#sheetModal .pgWrap');if(!pane||!btns||!wrap)return;
  const tab=d.querySelector('.pgTabs button[data-tab=build]');if(tab)tab.hidden=true;
  const b=d.createElement('button');b.id='pgEdit';b.className='peBtn';b.innerHTML='⚒ <span data-i="peBtn"></span>';b.lastChild.textContent=tr('peBtn');b.dataset.it='peBtnT';b.title=tr('peBtnT');b.onclick=()=>peIsOpen(d)?peClose():peOpen();
  const lvl=d.getElementById('pgLvl');if(lvl)btns.insertBefore(b,lvl);else btns.prepend(b);
  const o=d.createElement('div');o.id='pgEditOv';o.hidden=true;
  o.innerHTML=`<div class="peBox" role="dialog" aria-modal="true" aria-labelledby="peTitle"><div class="peHead"><span class="peIc">⚒</span><div class="peTt"><h2 id="peTitle" data-i="peTitle"></h2><div class="peWho"></div></div><button id="peDone" class="ok" data-i="peDone"></button></div><div class="peHint" data-i="peHint"></div><div class="peBody"></div></div>`;
  try{const ic=o.querySelector('.peIc');if(typeof icSvg==='function'&&IC_SVG.anvil){ic.textContent='';ic.append(icSvg(d,'anvil'))}}catch(e){}
  o.querySelector('#peTitle').textContent=tr('peTitle');o.querySelector('#peDone').textContent=tr('peDone');o.querySelector('.peHint').textContent=tr('peHint');
  o.querySelector('.peBody').append(pane);pane.classList.add('on');
  const sv=pane.querySelector('#smSave');if(sv)sv.hidden=true;
  o.querySelector('#peDone').onclick=()=>peClose();
  o.addEventListener('mousedown',e=>{if(e.target===o)peClose()});
  wrap.append(o);
  d.addEventListener('keydown',e=>{if(e.key!=='Escape'||!peIsOpen(d))return;
    try{const wz=$('#pcWiz');if(wz&&!wz.hidden)return}catch(x){}
    e.preventDefault();e.stopImmediatePropagation();peClose()},true)}
const _bsu95=bindSheetUI;bindSheetUI=function(d){const r=_bsu95.apply(this,arguments);try{peBuild(d)}catch(e){console.error(e)}return r};
try{peBuild(document)}catch(e){console.error(e)}

/* licznik brakujących wyborów — na kowadle */
bdBadge=function(info){try{const b=sdoc.getElementById('pgEdit');if(!b)return;let s=b.querySelector('.bdBadge');const n=bdPending(info).length;
  if(!n){if(s)s.remove();b.classList.remove('peTodo');return}if(!s){s=sdoc.createElement('span');s.className='bdBadge';b.append(s)}s.textContent=n;b.classList.add('peTodo')}catch(e){}};

/* zamknięcie karty / przełączenie postaci zamyka panel */
const _smh95=smHide;smHide=function(){try{const o=peOv(document);if(o)o.hidden=true}catch(e){}return _smh95.apply(this,arguments)};
const _osm95=openSheetModal;openSheetModal=function(t,keep){try{const o=peOv();if(o&&!keep)o.hidden=true}catch(e){}const r=_osm95.apply(this,arguments);try{const o=peOv();if(o&&!o.hidden)o.querySelector('.peWho').textContent=peName()}catch(e){}return r};

(()=>{const css=`#pgEditOv{position:fixed;inset:0;z-index:8;background:rgba(8,10,16,.72);display:flex;justify-content:center;align-items:flex-start;padding:28px 16px;overflow:auto}#pgEditOv[hidden]{display:none}
#pgEditOv .peBox{width:min(1040px,100%);background:var(--c0d1019,#0d1019);border:1px solid var(--c5a4636,#5a4636);border-radius:14px;box-shadow:0 18px 60px rgba(0,0,0,.55);display:flex;flex-direction:column}
#pgEditOv .peHead{position:sticky;top:-28px;z-index:2;display:flex;align-items:center;gap:12px;padding:14px 18px;background:var(--c151a28,#151a28);border-bottom:1px solid var(--c5a4636,#5a4636);border-radius:14px 14px 0 0}
#pgEditOv .peIc{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:rgba(224,178,90,.12);color:var(--gold,#e0b25a);font-size:22px;flex:none}#pgEditOv .peIc svg{width:24px;height:24px;margin:0}
#pgEditOv .peTt{flex:1;min-width:0}#pgEditOv h2{margin:0;font-size:19px;letter-spacing:.02em}#pgEditOv .peWho{color:var(--mute);font-size:13px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#pgEditOv #peDone{font-weight:700;padding:8px 18px}
#pgEditOv .peHint{padding:10px 18px 0;color:var(--mute);font-size:13px}
#pgEditOv .peBody{padding:12px 18px 18px}#pgEditOv #smChar{grid-auto-flow:row dense}#pgEditOv .pgPane[data-pane=build]{display:flex}
.pgBtns .peBtn{border-color:var(--gold,#e0b25a);color:var(--gold,#e0b25a);font-weight:600}.pgBtns .peBtn .bdBadge{margin-left:6px}
@media(max-width:640px){#pgEditOv{padding:0}#pgEditOv .peBox{border-radius:0;min-height:100%}#pgEditOv .peHead{top:0;border-radius:0}}`;
  const s=document.createElement('style');s.id='peCss';s.textContent=css;document.head.append(s)})();
