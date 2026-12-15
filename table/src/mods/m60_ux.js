/* ================= m60: podklasa w kreatorze tylko od jej poziomu; wygląd postaci łatwo dostępny ================= */
/* kreator (ostatni krok): pole podklasy tylko gdy któraś klasa ma już poziom podklasy, a lista tylko z takich klas */
const _wzr60=wzRender;wzRender=function(){_wzr60.apply(this,arguments);try{if(!wz||lu)return;const steps=wzSteps();if(steps[wz.step]!=='wzFinish')return;
  const body=$('#wzBody');const lab=[...body.querySelectorAll('label')].find(l=>l.textContent.trim().startsWith(tr('subclass')));if(!lab)return;
  const ok=(wz.classes||[]).filter(c=>c.level>=subLevel(c.name)).map(c=>c.name);
  if(!ok.length){lab.remove();if(wz.subclass)wz.subclass='';body.querySelectorAll('.sbBox,.wzSubInfo').forEach(e=>e.remove());
    const n=wzEl('div',{className:'smd wzSubLater',textContent:tr('wzSubLater')});const nm=[...body.querySelectorAll('label')][0];nm?nm.after(n):body.prepend(n);return}
  const sel=lab.querySelector('select');if(sel)[...sel.options].forEach(o=>{if(!o.value||o.value==='__custom')return;const s=subByName(null,o.value);if(s&&!ok.includes(s.class))o.remove()});
  const cur=subByName(null,wz.subclass);if(cur&&!ok.includes(cur.class)){wz.subclass='';wzRender()}}catch(e){console.error(e)}};

/* kreator: wygląd postaci (obrazek z dysku albo portret z paczek) */
const _wzr60b=wzRender;wzRender=function(){_wzr60b.apply(this,arguments);try{if(!wz||lu)return;const steps=wzSteps();if(steps[wz.step]!=='wzFinish')return;const body=$('#wzBody');if(body.querySelector('.wzLook'))return;
  const row=wzEl('div',{className:'wzLook'});const av=wzEl('div',{className:'wzAv'});const paint=()=>{av.style.backgroundImage=wz.img?`url("${wz.img}")`:'';av.textContent=wz.img?'':((wz.name||'?').trim().slice(0,2).toUpperCase()||'?')};paint();
  const up=wzEl('button',{textContent:'🖼 '+tr('wzImgUp')});up.onclick=()=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=async()=>{const f=i.files[0];if(!f)return;try{wz.img=await cropImg(f,200);paint();rm_.hidden=false}catch(e){say(tr('imgErr'),'sys')}};i.click()};
  const pt=wzEl('button',{textContent:'🧝 '+tr('artBtn')});pt.onclick=()=>artGallery({id:'__wz',name:wz.name||'',sheet:{}},img=>{wz.img=img;paint();rm_.hidden=false});
  const rm_=wzEl('button',{textContent:'×',title:tr('imgRemove')});rm_.hidden=!wz.img;rm_.onclick=()=>{wz.img=null;paint();rm_.hidden=true};
  row.append(av,wzEl('div',{className:'wzLookB'},wzEl('span',{className:'smd',textContent:tr('wzLook')}),wzEl('div',{className:'cbBtns'},up,pt,rm_)));
  const first=body.querySelector('label');first?first.before(row):body.prepend(row)}catch(e){console.error(e)}};
/* obrazek z kreatora trafia do nowego żetonu */
const _sn60=send;send=function(a){try{if(a&&a.k==='add'&&a.t&&a.t.sheet&&wz&&wz.img&&!lu&&!a.t.img&&!S.tokens.some(t=>t.id===a.t.id)){a=Object.assign({},a,{t:Object.assign({},a.t,{img:wz.img})});wz.img=null}}catch(e){}return _sn60(a)};
const _ow60=openWizard;openWizard=function(){const r=_ow60.apply(this,arguments);try{if(wz)wz.img=null}catch(e){}return r};

/* pasek żetonu: przyciski wyglądu (obrazek, portret, ikona) od razu pod nazwą, a nie w „Więcej” */
const _hx60=hudExtra;hudExtra=function(){_hx60.apply(this,arguments);try{const row=$('#hudImg'),head=$('#hud .hudHead');if(row&&head&&row.previousElementSibling!==head){head.after(row)}if(row)row.classList.add('hudLook')}catch(e){}};
addI18n({wzSubLater:'Subclass: you choose it when the class reaches level 3 (in Level up).',wzLook:'Appearance (token image)',wzImgUp:'Upload image'},
 {wzSubLater:'Podklasa: wybierzesz ją, gdy klasa osiągnie 3. poziom (przy awansie).',wzLook:'Wygląd (obrazek żetonu)',wzImgUp:'Wgraj obrazek'});
