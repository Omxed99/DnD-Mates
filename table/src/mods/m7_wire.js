/* ================= SPINANIE: HUD, karta, czary, język ================= */
const _apply3=apply;
apply=function(a){
  _apply3(a);
  if(a.k==='cast'&&isHost&&a.conc&&a.cid)setTimeout(()=>startConc(a.cid,a.spell),10);
};
/* HUD: przycisk ataku */
function hudExtra(){
  const h=$('#hud');let b=$('#hudAtk');
  if(!b){b=document.createElement('button');b.id='hudAtk';h.insertBefore(b,$('#hudEdit'))}
  b.textContent='⚔ '+tr('attack');b.hidden=!selected||!selected.sheet;b.onclick=()=>selected&&strikeMenu(selected);
  let r=$('#hudRes');if(!r){r=document.createElement('div');r.id='hudRes';h.insertBefore(r,$('#hudRest'))}
  if(typeof resHud==='function')resHud(r);
  if(typeof dmHud==='function')dmHud(h);
  if(typeof monHud==='function')monHud(h);
}
const _sel0=selectToken;selectToken=function(t){_sel0(t);actBarRender()};
const _des0=deselect;deselect=function(){_des0();actBarRender()};
const _al=applyLang;applyLang=function(){_al();try{cbRender();actBarRender();renderHud()}catch(e){}};
const _render1=render;render=function(){_render1();try{cbRender();actBarRender()}catch(e){console.error(e)}};
/* karta postaci: stany, rzuty przeciw śmierci, szybkie ataki */
const _smView0=smView;
smView=function(){
  _smView0();
  try{
    const t=smTok();if(!t||!t.sheet)return;const E=wzEl;
    const skc=Q('.pgSkillCard');if(skc&&skc.parentElement)skc.parentElement.style.display=t.sheet.mon?'none':'';
    let box=Q('#pgFxBox');if(!box){box=E('div',{id:'pgFxBox',className:'pgFxBox'});const nav=Q('.pgTabs');nav.parentNode.insertBefore(box,nav)}
    box.innerHTML='';const s=t.sheet;
    const row=E('div',{className:'fxRow'});
    fxOf(t).forEach(f=>{const b=E('button',{className:'fxChip',title:((CONDS[f.c]||[])[2]||f.note||'')+'\n'+tr('fxRemoveHint')});
      b.innerHTML=`${(CONDS[f.c]||CONDS.custom)[0]} ${esc(f.n)}${f.c==='exhaustion'?' '+f.lv:''}${fxDuration(f)?` <small>${esc(fxDuration(f))}</small>`:''}${f.conc?' 🔮':''}`;
      b.onclick=()=>fxClick(t,f);row.append(b)});
    if(s.conc){const b=E('button',{className:'fxChip conc',textContent:'🔮 '+s.conc.n,title:tr('concHint')});b.onclick=()=>{if(confirm(tr('concDrop',s.conc.n)))endConc(t.id)};row.append(b)}
    const add=E('button',{className:'fxAdd',textContent:'+ '+tr('fxAdd')});add.onclick=()=>fxPicker(t,sdoc);row.append(add);
    const atk=E('button',{className:'fxAdd',textContent:'⚔ '+tr('attackOnMap'),title:tr('attackHint')});atk.onclick=()=>{try{window.opener&&window.opener.focus&&0;if(sdoc!==document){try{sdoc.defaultView.opener&&sdoc.defaultView.opener.focus()}catch(e){}}}catch(e){}strikeMenu(t)};row.append(atk);
    box.append(row);
    if(isPc(t)&&s.hp===0&&!(s.death&&s.death.dead)){const d=s.death||{s:0,f:0},dv=E('div',{className:'deathBox'});
      dv.innerHTML=`<b>${esc(tr('deathSaves'))}</b> <span class="dp ok">${'●'.repeat(d.s)}${'○'.repeat(3-d.s)}</span> <span class="dp bad">${'●'.repeat(d.f)}${'○'.repeat(3-d.f)}</span>${d.st?' · '+esc(tr('stable')):''}`;
      if(!d.st){const b=E('button',{textContent:'🎲 '+tr('deathSave')});b.onclick=()=>deathSave(t);dv.append(b)}box.append(dv)}
    if(s.death&&s.death.dead||s.dead)box.append(E('div',{className:'deathBox',textContent:'☠ '+tr('deadLbl')}));
    if(typeof sheetExtra==='function')sheetExtra(t,E);
  }catch(e){console.error('sheet extras',e)}
};
addI18n({attackOnMap:'Attack on map'},{attackOnMap:'Atak na mapie'});
