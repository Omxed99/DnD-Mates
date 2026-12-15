
/* ================= m78: karta „Cechy” — wyszukiwarka i zwijane sekcje ================= */
let FT_Q='';const FT_FOLD=new Set((()=>{try{return JSON.parse(localStorage.getItem('gvFold')||'[]')}catch(e){return[]}})());
const ftSave=()=>{try{localStorage.setItem('gvFold',JSON.stringify([...FT_FOLD]))}catch(e){}};
const ftKey=sec=>{const h=sec.querySelector(':scope>h3,:scope>summary h3');return(sec.id||'')+'|'+(h?h.textContent.replace(/^\W+/,'').trim():'')};
function ftApply(){const fe=Q('#pgFeat');if(!fe)return;const q=FT_Q.trim().toLowerCase();
  [...fe.querySelectorAll(':scope>section.pgCard')].forEach(sec=>{const h=sec.querySelector(':scope>h3');const k=ftKey(sec);
    if(h&&!h.__ft){h.__ft=1;h.classList.add('ftH');h.title=tr('ftFoldT');h.onclick=e=>{if(e.target.closest('button,input,select,a'))return;if(FT_FOLD.has(k))FT_FOLD.delete(k);else FT_FOLD.add(k);ftSave();ftApply()}}
    if(!q){sec.hidden=false;sec.classList.toggle('ftFold',FT_FOLD.has(k));sec.querySelectorAll('details.pgSpell').forEach(d=>{d.hidden=false;if(d.__ftOpen){d.open=false;d.__ftOpen=0}});return}
    sec.classList.remove('ftFold');const all=sec.textContent.toLowerCase().includes(q);const ds=[...sec.querySelectorAll('details.pgSpell')];
    if(ds.length){let any=false;ds.forEach(d=>{const m=d.textContent.toLowerCase().includes(q);d.hidden=!m&&!(h&&h.textContent.toLowerCase().includes(q));if(m&&!d.open){d.open=true;d.__ftOpen=1}any=any||m});sec.hidden=!any&&!(h&&h.textContent.toLowerCase().includes(q))}
    else sec.hidden=!all})}
function ftBar(){const fe=Q('#pgFeat');if(!fe||!smInfo)return;let bar=Q('#ftBar');if(bar)bar.remove();const E=wzEl;
  const inp=E('input',{type:'search',placeholder:'🔎 '+tr('ftSearch'),value:FT_Q});inp.oninput=()=>{FT_Q=inp.value;ftApply()};
  const fold=E('button',{textContent:tr('ftFoldAll')});fold.onclick=e=>{e.preventDefault();fe.querySelectorAll(':scope>section.pgCard').forEach(s=>FT_FOLD.add(ftKey(s)));ftSave();ftApply()};
  const open=E('button',{textContent:tr('ftOpenAll')});open.onclick=e=>{e.preventDefault();FT_FOLD.clear();ftSave();ftApply()};
  bar=E('div',{id:'ftBar'},inp,fold,open);fe.prepend(bar);ftApply()}
{const _sv=smView;smView=function(){_sv();try{ftBar()}catch(e){console.error(e)}}}
(()=>{const s=document.createElement('style');s.textContent=`#ftBar{display:flex;gap:6px;align-items:center;margin:0 0 8px;position:sticky;top:0;z-index:2;background:var(--panel);padding:4px 0}#ftBar input{flex:1;min-width:120px}
#pgFeat section.pgCard>h3.ftH{cursor:pointer;user-select:none}#pgFeat section.pgCard>h3.ftH::after{content:'▾';float:right;opacity:.6}#pgFeat section.pgCard.ftFold>h3.ftH::after{content:'▸'}
#pgFeat section.pgCard.ftFold>:not(h3){display:none!important}`;document.head.append(s)})();
addI18n({ftSearch:'Search features, feats, traits…',ftFoldAll:'Collapse all',ftOpenAll:'Expand all',ftFoldT:'Click to collapse or expand'},{ftSearch:'Szukaj cech, featów, zdolności…',ftFoldAll:'Zwiń wszystko',ftOpenAll:'Rozwiń wszystko',ftFoldT:'Kliknij, aby zwinąć albo rozwinąć'});
