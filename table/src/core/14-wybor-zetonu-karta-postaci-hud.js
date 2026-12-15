/* ---------- Wybór żetonu, karta postaci, HUD ---------- */
function selectToken(t){
  selected=t;document.querySelectorAll('.tok.sel').forEach(e=>e.classList.remove('sel'));
  const el=$('#t'+t.id);if(el)el.classList.add('sel');
  renderHud();
}
function deselect(){
  selected=null;castSpell=null;aim=null;aimLocked=false;castSlotFor=null;clearAoe();
  document.querySelectorAll('.tok.sel,.tok.hit').forEach(e=>e.classList.remove('sel','hit'));
  if(tool==='spell'){tool=null;stage.dataset.tool=''}
  $('#hud').hidden=true;$('#castBar').hidden=true;
}
function renderHud(){
  if(selected&&!S.tokens.some(t=>t.id===selected.id))selected=null;
  if(!selected){$('#hud').hidden=true;return}
  ensureSheet(selected);
  $('#hud').hidden=false;
  $('#hudName').textContent=selected.name;
  $('#hudHp').value=selected.sheet.hp;$('#hudMaxHp').textContent=selected.sheet.maxHp;$('#hudAc').textContent=selected.sheet.ac;
  const sp=$('#hudSpells');sp.innerHTML='';
  if(!selected.sheet.spells.length)sp.innerHTML='<span style="color:var(--mute);font-size:12px">'+esc(tr('noSpells'))+'</span>';
  selected.sheet.spells.forEach(id=>{
    const def=getSpell(id);if(!castable(def))return;
    const b=document.createElement('button');b.textContent=def.name;b.classList.toggle('on',castSpell===def);
    b.onclick=()=>activateSpell(def);
    sp.append(b);
  });
  renderHudChar();
}
/* Poziom, biegłość, ST czarów, sloty (kropki: pełna = dostępny slot) i odpoczynek */
function renderHudChar(){
  const info=selected.sheet.info,el=$('#hudInfo'),sl=$('#hudSlots');sl.innerHTML='';
  if(info&&info.prof==null&&(info.classes&&info.classes.length||info.cls)){try{deriveInfo(info)}catch(e){}}
  if(!info||!info.cls){el.textContent='';return}
  el.title=(info.feats||[]).map(id=>{const f=ftById(id);return f?f.name:id}).join(', ');
  el.textContent=`${info.cls}${info.species&&spById(info.species.id)?' · '+spById(info.species.id).name:''} · ${tr('prof')} +${info.prof}`+(info.spellDc?` · ${tr('spellDc')} ${info.spellDc} · ${tr('atk')} ${info.spellAtk>=0?'+':''}${info.spellAtk}`:'');
  const row=(label,max,used,flip)=>{
    const d=document.createElement('div');d.className='pips';d.append(Object.assign(document.createElement('b'),{textContent:label}));
    for(let i=0;i<max;i++){const b=document.createElement('button'),spent=i>=max-used;b.textContent=spent?'○':'●';b.className=spent?'used':'';
      b.title=tr('pipHint');b.onclick=()=>{flip(spent?-1:1);};d.append(b)}
    sl.append(d)};
  if(info.slots)info.slots.max.forEach((m,i)=>{if(m>0)row('L'+(i+1),m,info.slots.used[i]||0,dir=>{info.slots.used[i]=Math.max(0,Math.min(m,(info.slots.used[i]||0)+dir));saveSheetNow()})});
  if(info.pact)row(tr('pactShort')+info.pact.level,info.pact.max,info.pact.used||0,dir=>{info.pact.used=Math.max(0,Math.min(info.pact.max,(info.pact.used||0)+dir));saveSheetNow()});
}
const saveSheetNow=()=>{if(selected)send({k:'sheet',id:selected.id,sheet:selected.sheet})};
$('#hudLong').onclick=()=>{if(!selected)return;const s=ensureSheet(selected),i=s.info;if(!i)return;
  s.hp=s.maxHp;if(i.slots)i.slots.used=Array(9).fill(0);if(i.pact)i.pact.used=0;i.tempHp=0;send({k:'sheet',id:selected.id,sheet:s});send({k:'sys',text:tr('longRestLog',selected.name)})};
$('#hudShort').onclick=()=>{if(!selected)return;const s=ensureSheet(selected),i=s.info;if(!i)return;if(i.pact)i.pact.used=0;send({k:'sheet',id:selected.id,sheet:s});send({k:'sys',text:tr('shortRestLog',selected.name)})};
$('#hudClose').onclick=deselect;
$('#hudHp').onchange=e=>{
  ensureSheet(selected);selected.sheet.hp=Math.max(0,Math.min(selected.sheet.maxHp,+e.target.value||0));
  send({k:'sheet',id:selected.id,sheet:selected.sheet});
};
$('#hudEdit').onclick=()=>selected&&openSheets(selected);


