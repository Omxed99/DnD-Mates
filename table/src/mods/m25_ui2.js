/* ================= v19: wygląd — paski przewijania, pasek inicjatywy, zwijanie muzyki ================= */
/* pasek inicjatywy: pod nagłówkiem, przewijanie kółkiem w poziomie, bieżąca karta zawsze widoczna */
function ibPlace(){const h=document.querySelector('header'),top=h?Math.round(h.getBoundingClientRect().bottom)+8:64,R=document.documentElement.style;R.setProperty('--hdrB',top+'px');
  const as=[...document.querySelectorAll('aside')].find(a=>a.offsetParent&&a.getBoundingClientRect().left>innerWidth/2),right=as?Math.round(as.getBoundingClientRect().left):innerWidth;
  R.setProperty('--mapW',right+'px');R.setProperty('--mapR',(innerWidth-right)+'px')}
addEventListener('resize',ibPlace);try{new ResizeObserver(ibPlace).observe(document.querySelector('header'))}catch(e){}setTimeout(ibPlace,0);
function ibFade(ib){const o=ib.scrollWidth>ib.clientWidth+2;ib.classList.toggle('ovL',o&&ib.scrollLeft>4);ib.classList.toggle('ovR',o&&ib.scrollLeft<ib.scrollWidth-ib.clientWidth-4)}
const _cbr25=cbRender;cbRender=function(){_cbr25();try{ibPlace();const ib=$('#initBar');if(!ib)return;
  if(!ib.__w){ib.__w=1;ib.addEventListener('wheel',e=>{if(ib.scrollWidth<=ib.clientWidth)return;e.preventDefault();ib.scrollLeft+=(Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX)},{passive:false});ib.addEventListener('scroll',()=>ibFade(ib))}
  const cur=ib.querySelector('.ibCard.cur');if(cur){const l=cur.offsetLeft-ib.clientWidth/2+cur.offsetWidth/2;ib.scrollTo({left:Math.max(0,l),behavior:'smooth'})}setTimeout(()=>ibFade(ib),350)}catch(e){}};
/* muzyka: „–” zwija panel do małej bańki w rogu (muzyka gra dalej) */
function mpBub(){let b=$('#mpBub');if(!b){b=document.createElement('button');b.id='mpBub';b.title=tr('mpBubT');b.innerHTML='<span class="eq"><i></i><i></i><i></i></span><span class="nt">🎵</span>';b.onclick=()=>{b.hidden=true;mpOpen(true)};document.body.append(b)}return b}
function mpBubSync(){const b=$('#mpBub');if(!b||b.hidden)return;const m=S.music,on=!!(m&&m.src)||(typeof ambActive==='function'&&ambActive());b.classList.toggle('play',on);
  const now=($('#mpNow')&&$('#mpNow').textContent)||'';b.title=(on&&now?now+' — ':'')+tr('mpBubT')}
$('#mpMin').onclick=()=>{$('#musicPanel').classList.remove('mini');mpOpen(false);const b=mpBub();b.hidden=false;mpBubSync()};

{const _mo=mpOpen;mpOpen=function(show){_mo(show);const b=$('#mpBub');if(b&&show)b.hidden=true}}
$('#mpX').addEventListener('click',()=>{const b=$('#mpBub');if(b)b.hidden=true});
setInterval(mpBubSync,1500);
addI18n({mpBubT:'Music & ambience — click to open',mpMinT:'Minimize to a small button (music keeps playing)'},{mpBubT:'Muzyka i ambient — kliknij, aby otworzyć',mpMinT:'Zwiń do małego przycisku (muzyka gra dalej)'});
$('#mpMin').title=tr('mpMinT');
