/* ================= m88: karta postaci — łatwo ją znaleźć, otwiera się w osobnym oknie =================
   1. Karta domyślnie otwiera się w osobnym, małym oknie (np. na drugi monitor). Gdy przeglądarka blokuje okna — w tym oknie, nad mapą.
   2. Awans z karty: kreator awansu otwiera się tam, gdzie karta (także w osobnym oknie); po zakończeniu karta odświeża się z nowym poziomem.
   3. Listy wyboru i potwierdzenia wywołane z karty w osobnym oknie pokazują się w tym oknie, a nie w głównym.
   4. Przycisk „📜 Karta postaci” na górnym pasku (gracz: jego postać, MG: zaznaczona albo pierwsza postać) i klawisz C. */
const sxPop=()=>sdoc!==document&&sheetWin&&!sheetWin.closed;
const sxPopFocus=()=>{try{return sxPop()&&sheetWin.document.hasFocus()?sheetWin.document:null}catch(e){return null}};
const _os88=openSheets;openSheets=function(t,force){if(force!==false)return _os88.apply(this,arguments);if(!t)return;
  try{if(sheetIsOpen()&&smTokId&&smBookSel==='#smBook')smCommit()}catch(e){}sdoc=document;openSheetModal(t)};
function sxDock(){if(!sxPop())return;const w=sheetWin;try{smCommit()}catch(e){}sdoc=document;sheetWin=null;try{w.close()}catch(e){}}

/* awans z karty */
let SX_RET=null;
/* kreator awansu przechodzi do okna karty (te same funkcje, węzeł #pcWiz jest przenoszony; $ szuka go przez WZ_DOC) */
const WZ_NODE=document.getElementById('pcWiz');
function wzHome(){try{if(WZ_NODE&&WZ_NODE.ownerDocument!==document){document.body.append(WZ_NODE)}}catch(e){}WZ_DOC=null}
function wzToPop(){if(!sxPop()||!WZ_NODE)return false;const w=sheetWin,d=w.document;
  try{d.body.append(WZ_NODE);WZ_DOC=d}catch(e){wzHome();return false}
  if(!w.__wzHook){w.__wzHook=1;const back=()=>{if(WZ_NODE.ownerDocument!==d)return;const open=!WZ_NODE.hidden;wzHome();
      if(open){WZ_NODE.hidden=true;smBookSel='#smBook';lu=null;wz=null;SX_RET=null}};
    w.addEventListener('pagehide',back);w.addEventListener('beforeunload',back)}
  return true}
let WZ_POP=false;
const _olu88=openLevelUp;openLevelUp=function(){if(!WZ_POP)wzHome();return _olu88.apply(this,arguments)};
const _ow88=openWizard;openWizard=function(){wzHome();return _ow88.apply(this,arguments)};
pgLevelUp=function(){const t=smTok();if(!t)return;try{smCommit()}catch(e){}SX_RET=t.id;
  WZ_POP=wzToPop();try{openLevelUp(t)}finally{WZ_POP=false}
  if(WZ_DOC){try{sheetWin.focus()}catch(e){}}};
function sxBack(){const id=SX_RET;SX_RET=null;if(!id)return;setTimeout(()=>{try{const t=tokById(id);if(!t)return;if(sheetIsOpen()&&smTokId===id)openSheetModal(t,true);else if(!sheetIsOpen())openSheets(t)}catch(e){}},120)}
const _lua88=luApply;luApply=function(){const r=_lua88.apply(this,arguments);wzHome();sxBack();return r};
try{document.getElementById('wzClose').addEventListener('click',()=>{if(SX_RET)sxBack();setTimeout(()=>{if(WZ_NODE.hidden)wzHome()},0)},true)}catch(e){}
const _bsu88=bindSheetUI;bindSheetUI=function(d){const r=_bsu88.apply(this,arguments);try{const b=d.getElementById('pgLvl');if(b)b.onclick=()=>pgLevelUp()}catch(e){}return r};
try{const b=document.getElementById('pgLvl');if(b)b.onclick=()=>pgLevelUp()}catch(e){}

/* listy wyboru i okna potwierdzeń w oknie karty */
const _lp88=listPick;listPick=function(title,items){const d=sxPopFocus();if(!d)return _lp88.apply(this,arguments);
  let p=d.getElementById('tkPick');if(p)p.remove();p=d.createElement('div');p.id='tkPick';
  p.innerHTML=`<div class="fpHead"><b>${esc(title)}</b><button id="tpX">×</button></div><div class="tpList"></div>`;d.body.append(p);p.querySelector('#tpX').onclick=()=>p.remove();
  items.forEach(it=>{const b=d.createElement('button');b.innerHTML=`<b>${esc(it.label)}</b> <small>${esc(it.sub||'')}</small>`;b.onclick=()=>{p.remove();it.fn()};p.querySelector('.tpList').append(b)})};
['confirm','prompt','alert'].forEach(k=>{const o=window[k];window[k]=function(){if(sxPopFocus()){try{return sheetWin[k].apply(sheetWin,arguments)}catch(e){}}return o.apply(window,arguments)}});

/* przycisk na górnym pasku i klawisz C */
function sxTarget(){const ok=t=>t&&t.sheet&&(isHost||t.owner===me);
  if(selected&&ok(selected)&&(isPc(selected)||selected.owner===me||isHost))return selected;
  const mine=myChars();if(mine.length)return mine.find(t=>!t.off)||mine[0];
  if(isHost)return S.tokens.find(t=>isPc(t))||null;return null}
function sxToggle(){if(sheetIsOpen()&&sdoc===document){try{smCommit()}catch(e){}smHide();return}
  if(sxPop()&&sheetIsOpen()){try{sheetWin.focus()}catch(e){}return}
  const t=sxTarget();if(t){openSheets(t);return}
  say(tr(isHost?'sxNoneDm':'noMine'),'sys');try{const b=$('#bNewPc');if(b&&!b.hidden)b.click()}catch(e){}}
const _mu88=mineUi;mineUi=function(){const r=_mu88.apply(this,arguments);try{const b=$('#bMine');if(b){b.hidden=false;b.classList.add('sxBtn');b.textContent='📜 '+tr('sxBtn');b.title=tr('sxBtnT');b.onclick=()=>sxToggle()}}catch(e){}return r};
document.addEventListener('keydown',e=>{if(e.key!=='c'&&e.key!=='C')return;if(e.ctrlKey||e.metaKey||e.altKey)return;
  const el=e.target;if(el&&(/INPUT|SELECT|TEXTAREA/.test(el.tagName)||el.isContentEditable))return;
  if(!started())return;if(!$('#pcWiz').hidden)return;e.preventDefault();sxToggle()});
function started(){try{return!!(isHost||hostConn)&&!document.getElementById('go')}catch(e){return false}}
(()=>{const s=document.createElement('style');s.textContent=`#bMine.sxBtn{padding:4px 10px!important;font-weight:600;border-color:var(--gold,#e0b25a);color:var(--gold,#e0b25a)}`;document.head.append(s)})();

addI18n({sxLvlHere:'Level-up opened in the table window.',sxBtn:'Character sheet',sxBtnT:'Open your character sheet (key C)',sxNoneDm:'No characters yet — create one with “New character”.'},
 {sxLvlHere:'Awans otworzył się w oknie stołu.',sxBtn:'Karta postaci',sxBtnT:'Otwórz kartę postaci (klawisz C)',sxNoneDm:'Nie ma jeszcze postaci — stwórz ją przyciskiem „Nowa postać”.'});
