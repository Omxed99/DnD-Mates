/* ---------- Render ---------- */
function render(){
  ensureSettings();try{sheetSync()}catch(e){console.error(e)}try{musicSync();ambMaybe()}catch(e){console.error(e)}$('#rulerVis').value=S.settings.rulerVisible;
  const m=$('#map'),g=S.grid;
  m.style.width=S.w+'px';m.style.height=S.h+'px';
  const line=(getComputedStyle(document.body).getPropertyValue('--gridLine')||'').trim()||'rgba(255,255,255,.14)';
  m.style.backgroundImage=`linear-gradient(${line} 1px,transparent 1px),linear-gradient(90deg,${line} 1px,transparent 1px)${S.map?`,url(${S.map})`:''}`;
  m.style.backgroundSize=`${g}px ${g}px,${g}px ${g}px${S.map?',100% 100%':''}`;
  $('#gSize').value=g;
  m.querySelectorAll('.tok').forEach(e=>e.remove());
  S.tokens.forEach(t=>{
    const e=document.createElement('div');e.className='tok';e.id='t'+t.id;
    e.style.background=t.color;e.style.width=e.style.height=(g-6)+'px';
    e.innerHTML=esc(t.name.slice(0,2).toUpperCase())+`<small>${esc(t.name)}${t.sheet?' '+t.sheet.hp+'/'+t.sheet.maxHp:''}</small>`;
    e.onpointerdown=ev=>drag(ev,t,e);e.ondblclick=()=>confirm(tr('delToken',t.name))&&send({k:'del',id:t.id});
    m.append(e);place(t);
  });
  if(selected){if(!S.tokens.some(x=>x.id===selected.id))selected=null;else{const se=$('#t'+selected.id);if(se)se.classList.add('sel')}}
  renderHud();
}
function place(t){const e=$('#t'+t.id);if(e){e.style.left=(t.x+3)+'px';e.style.top=(t.y+3)+'px'}}

