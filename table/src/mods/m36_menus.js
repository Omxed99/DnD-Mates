/* ================= m36: porządek w pasku DM-a – menu Sesja / Dane / Postacie ================= */
const HM_GROUPS=[
  {id:'hmSess',k:'hmSess',ic:'🎲',items:['bStats','bPlayers','bBackup','bNet','bExp','@fImp','@rulerVis']},
  {id:'hmData',k:'hmData',ic:'📚',items:['bLib','bPacks','bMapGen','bSun','bHb','@gSize']},
  {id:'hmChar',k:'hmChar',ic:'🧙',items:['bNewPc','@lChar','bTok','bHi']}
];
const HM_LABEL={bSun:()=>'☀ '+tr('hmSun'),bHi:()=>'✦ Heroic Inspiration'};
const HM_IC={bLib:'🖼',bPacks:'📦',bExp:'⬇',fImp:'⬆',gSize:'▦',rulerVis:'📏',bNewPc:'✍',lChar:'📄',bTok:'🪙'};
function hmEl(ref){if(ref[0]!=='@')return document.getElementById(ref);const e=document.getElementById(ref.slice(1));return e&&e.closest('label')}
function hmClose(){document.querySelectorAll('.hmPanel').forEach(p=>p.hidden=true);document.querySelectorAll('.hmBtn').forEach(b=>b.classList.remove('on'))}
function hmBuild(){
  const ht=$('#hdrTools .host-only');if(!ht)return;
  HM_GROUPS.forEach(G=>{
    let wrap=document.getElementById(G.id);
    if(!wrap){wrap=hE('span',{id:G.id,className:'hmWrap'});
      const b=hE('button',{className:'hmBtn'});const p=hE('div',{className:'hmPanel',hidden:true});
      b.onclick=e=>{e.stopPropagation();const open=p.hidden;hmClose();if(!open)return;p.hidden=false;b.classList.add('on');const r=b.getBoundingClientRect();p.style.left=Math.min(r.left,innerWidth-p.offsetWidth-8)+'px';p.style.top=(r.bottom+6)+'px'};
      p.onclick=e=>{e.stopPropagation();const t=e.target;if(t.closest('select,input[type=number]'))return;if(t.closest('button,label.btn'))setTimeout(hmClose,0)};
      wrap.append(b);document.body.append(p);wrap._p=p;wrap._b=b;ht.prepend(wrap)}
    wrap._b.innerHTML=`${G.ic} ${esc(tr(G.k))} <span class="hmCaret">▾</span>`;
    G.items.forEach(ref=>{const el=hmEl(ref);if(!el)return;el.classList.add('hmItem');wrap._p.append(el);
      const lf=HM_LABEL[el.id];if(lf)el.textContent=lf();const ic=HM_IC[ref.replace('@','')];if(ic)el.dataset.ic=ic});
  });
  /* kolejność paska: Copy room link · Sesja · Dane · Postacie · reszta (Undo) */
  ['hmChar','hmData','hmSess'].forEach(id=>{const w=document.getElementById(id);if(w)ht.prepend(w)});
}
document.addEventListener('click',hmClose);
document.addEventListener('keydown',e=>{if(e.key==='Escape')hmClose()});
addEventListener('resize',hmClose);
setTimeout(()=>{hmBuild();const ht=$('#hdrTools');if(ht)new MutationObserver(()=>{if(HM_GROUPS.some(G=>G.items.some(r=>{const e=hmEl(r);return e&&!e.classList.contains('hmItem')})))hmBuild()}).observe(ht,{childList:true,subtree:true})},1200);
/* ponowne etykiety po zmianie języka */
const _al36=applyLang;
applyLang=function(){_al36.apply(this,arguments);try{hmBuild()}catch(e){}};
addI18n({hmSess:'Session',hmData:'Data',hmChar:'Characters',hmSun:'Sunlight'},{hmSess:'Sesja',hmData:'Dane',hmChar:'Postacie',hmSun:'Słońce'});
