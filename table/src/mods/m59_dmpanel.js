/* ================= m59: panel DM-a — zakładki i zwijane sekcje ================= */
const DM_TABS=[['play','🎲',['partyH','xpH','stashH','lootH','hoH']],['map','🗺',['mapH','fogH','hiddenH','scenesH']],['camp','📁',['campH','dmNotes']]];
let dmTab='play';try{dmTab=localStorage.getItem('dmTab')||'play'}catch(e){}
let dmClosed=new Set();try{dmClosed=new Set(JSON.parse(localStorage.getItem('dmClosed')||'[]'))}catch(e){}
const dmKeyOf=txt=>{for(const[,,ks]of DM_TABS)for(const k of ks)if(txt===tr(k))return k;return null};
const dmTabOf=k=>{for(const[id,,ks]of DM_TABS)if(ks.includes(k))return id;return'play'};
let dmBusy=false;
function dmOrganize(){const p=$('#dmPanel');if(!p||dmBusy)return;dmBusy=true;try{
  /* pasek zakładek pod nagłówkiem */
  let bar=p.querySelector('.dmTabs');if(!bar){bar=document.createElement('div');bar.className='dmTabs';const head=p.querySelector('.cbHead');head?head.after(bar):p.prepend(bar)}
  bar.innerHTML=DM_TABS.map(([id,ic])=>`<button data-t="${id}" class="${id===dmTab?'on':''}">${ic} ${esc(tr('dmTab_'+id))}</button>`).join('')+`<button class="dmFold" title="${esc(tr('dmFold'))}">⇕</button>`;
  bar.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{dmTab=b.dataset.t;try{localStorage.setItem('dmTab',dmTab)}catch(e){}dmOrganize()});
  bar.querySelector('.dmFold').onclick=()=>{const secs=[...p.querySelectorAll('details.dmSec')].filter(d=>d.dataset.tab===dmTab);const open=secs.some(d=>d.open);secs.forEach(d=>{d.open=!open;dmMark(d)});};
  /* każde h4 (i to, co po nim, aż do następnego h4 albo bloku z własnym h4) → zwijana sekcja */
  [...p.querySelectorAll('h4')].forEach(h=>{if(h.parentElement.tagName==='SUMMARY')return;const k=dmKeyOf(h.textContent.trim())||h.textContent.trim();
    const d=document.createElement('details');d.className='dmSec';d.dataset.k=k;d.dataset.tab=dmTabOf(k);d.open=!dmClosed.has(k);
    const s=document.createElement('summary');h.before(d);d.append(s);s.append(h);
    let n=d.nextSibling;while(n){const nx=n.nextSibling;if(n.nodeType===1&&(n.tagName==='H4'||n.tagName==='DETAILS'||n.querySelector&&n.querySelector('h4,details.dmSec')))break;d.append(n);n=nx}
    d.addEventListener('toggle',()=>dmMark(d))});
  /* luźne elementy w kontenerach (np. kreator spotkań przed sekcją XP) dołączamy do poprzedniej sekcji */
  const loose=c=>c.nodeType===1&&c.matches('button,.cbBtns,.smRow,small,label,.smd,select')&&c.tagName!=='DETAILS'&&!(c.querySelector&&c.querySelector('details.dmSec,h4'))&&!c.classList.contains('cbHead')&&!c.classList.contains('dmTabs');
  const prevSec=el=>{let x=el.previousElementSibling;while(x){if(x.tagName==='DETAILS'&&x.classList.contains('dmSec'))return x;const inner=x.querySelectorAll&&x.querySelectorAll('details.dmSec');if(inner&&inner.length)return inner[inner.length-1];x=x.previousElementSibling}
    const par=el.parentElement;return par&&par!==p?prevSec(par):null};
  [...p.querySelectorAll('*')].filter(c=>c.parentElement!==p&&c.parentElement.tagName!=='DETAILS'&&!c.closest('details.dmSec')&&loose(c)&&c.parentElement.querySelector(':scope > details.dmSec, :scope > * details.dmSec')).forEach(c=>{const d=prevSec(c);if(d)d.append(c)});
  /* widoczność wg zakładki; puste kontenery chowamy */
  p.querySelectorAll('details.dmSec').forEach(d=>d.hidden=d.dataset.tab!==dmTab);
  [...p.children].forEach(c=>{if(c.classList.contains('cbHead')||c.classList.contains('dmTabs')||c.tagName==='DETAILS')return;
    const secs=c.querySelectorAll('details.dmSec');if(secs.length)c.hidden=![...secs].some(d=>!d.hidden)})
}finally{dmBusy=false}}
function dmMark(d){d.open?dmClosed.delete(d.dataset.k):dmClosed.add(d.dataset.k);try{localStorage.setItem('dmClosed',JSON.stringify([...dmClosed]))}catch(e){}}
const _dmr59=dmRefresh;dmRefresh=function(){const r=_dmr59.apply(this,arguments);try{dmOrganize()}catch(e){console.error(e)}return r};
try{const _df59=dmRefreshForce;dmRefreshForce=function(){const r=_df59.apply(this,arguments);try{dmOrganize()}catch(e){}return r}}catch(e){}
/* sekcje dopisywane asynchronicznie (sceny, kampanie, materiały) */
(function(){const p=$('#dmPanel');if(!p)return;let tm=0;new MutationObserver(()=>{if(dmBusy)return;clearTimeout(tm);tm=setTimeout(()=>{if([...p.querySelectorAll('h4')].some(h=>h.parentElement.tagName!=='SUMMARY'))dmOrganize()},30)}).observe(p,{childList:true,subtree:true})})();
addI18n({dmTab_play:'Party',dmTab_map:'Map',dmTab_camp:'Campaign',dmFold:'Collapse / expand all'},{dmTab_play:'Drużyna',dmTab_map:'Mapa',dmTab_camp:'Kampania',dmFold:'Zwiń / rozwiń wszystko'});
