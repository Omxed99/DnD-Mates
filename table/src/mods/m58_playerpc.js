/* ================= m58: gracze tworzą własne postacie (kreator), z kontrolą DM-a ================= */
RULE_OPTS.pccreate={modes:['on','ask','off'],def:'on'};
/* nowa postać gracza: pojawia się przy żetonach graczy albo na środku widoku, a nie w rogu mapy */
function plSpawn(){const g=S.grid||50;const pcs=S.tokens.filter(t=>t.sheet&&t.owner&&!t.npc&&!(t.sheet&&t.sheet.mon));
  if(pcs.length){const b=pcs[pcs.length-1];return{x:b.x+g,y:b.y}}
  try{const st=$('#stage').getBoundingClientRect(),m=$('#map').getBoundingClientRect(),k=m.width/(S.w||m.width);const x=(st.left+st.width/2-m.left)/k,y=(st.top+st.height/2-m.top)/k;return{x:Math.max(0,Math.round(x/g)*g),y:Math.max(0,Math.round(y/g)*g)}}catch(e){return{x:g*2,y:g*2}}}
/* host: kontrola nowych postaci od graczy */
const _hg58=hostGuard;hostGuard=function(a,c){try{if(a&&a.k==='add'&&a.t&&a.t.sheet&&a.t.owner){const mode=rm('pccreate');const who=a.t.owner;
    if(S.tokens.some(t=>t.id===a.t.id))return _hg58.apply(this,arguments);
    if(mode==='off'){send({k:'sys',text:tr('plPcDenied',esc(a.t.name))});return false}
    if(mode==='ask'){plAsk(a);return false}
    setTimeout(()=>send({k:'sys',text:tr('plPcMade',esc(a.t.name),esc(pcLine(a.t)))}),50)}}catch(e){}return _hg58.apply(this,arguments)};
function pcLine(t){try{const i=t.sheet.info;return(i.classes||[]).map(c=>clsLabel(c.name)+' '+c.level).join(' / ')+(i.species?' · '+i.species:'')}catch(e){return''}}
function plAsk(a){let box=document.createElement('div');box.className='rxBox plAsk';
  box.innerHTML=`<b>🧙 ${esc(tr('plPcAskT',a.t.name))}</b><div class="smd">${esc(pcLine(a.t))} · HP ${a.t.sheet.maxHp} · AC ${a.t.sheet.ac}</div>`;
  const row=document.createElement('div');row.className='rxBtns';const y=document.createElement('button');y.textContent=tr('plPcOk');
  y.onclick=()=>{box.remove();send(a);send({k:'sys',text:tr('plPcMade',esc(a.t.name),esc(pcLine(a.t)))})};
  const n=document.createElement('button');n.textContent=tr('plPcNo');n.onclick=()=>{box.remove();send({k:'sys',text:tr('plPcDenied',esc(a.t.name))})};
  row.append(y,n);box.append(row);document.body.append(box)}
/* nowa postać pojawia się w widoku; przy „za zgodą DM-a” gracz nie dodaje jej u siebie przed decyzją */
const _sn58=send;send=function(a){try{if(a&&a.k==='add'&&a.t&&a.t.sheet&&a.t.owner&&!a.t.x&&!a.t.y&&!S.tokens.some(t=>t.id===a.t.id)){const p=plSpawn();a=Object.assign({},a,{t:Object.assign({},a.t,{x:p.x,y:p.y})});
    if(!isHost&&rm('pccreate')==='ask'){if(hostConn&&hostConn.open)hostConn.send({t:'act',a});return}}}catch(e){}return _sn58(a)};
/* gracz: po utworzeniu zaznacz swoją postać, gdy wróci od DM-a */
const _ap58=apply;apply=function(a){const r=_ap58.apply(this,arguments);try{if(!isHost&&a&&a.k==='add'&&a.t&&a.t.owner===me&&a.t.sheet){setTimeout(()=>{const t=S.tokens.find(x=>x.id===a.t.id);if(t)selectToken(t)},60)}}catch(e){}return r};
/* kreator u gracza: informacja, gdy DM zatwierdza */
const _wzN58=$('#wzNext').onclick;$('#wzNext').onclick=function(e){const last=wz&&!lu&&wz.step>=wzSteps().length-1;const r=_wzN58.call(this,e);if(last&&!isHost&&rm('pccreate')==='ask')say(tr('plPcWait'),'sys');return r};
addI18n({plNewPc:'New character',plPcOff:'The DM has turned off creating characters by players.',plPcWait:'Your character was sent to the DM for approval.',
  plPcAskT:'{0}: a player wants to add this character',plPcOk:'Add to the map',plPcNo:'Reject',plPcDenied:'The DM did not accept the character {0}.',plPcMade:'New character: {0} ({1}).',
  rn_pccreate:'Characters created by players',rd_pccreate:'Players can create their own characters (character wizard): freely, with your approval, or not at all.'},
 {plNewPc:'Nowa postać',plPcOff:'DM wyłączył tworzenie postaci przez graczy.',plPcWait:'Postać wysłana do DM-a do zatwierdzenia.',
  plPcAskT:'{0}: gracz chce dodać tę postać',plPcOk:'Dodaj na mapę',plPcNo:'Odrzuć',plPcDenied:'DM nie przyjął postaci {0}.',plPcMade:'Nowa postać: {0} ({1}).',
  rn_pccreate:'Postacie tworzone przez graczy',rd_pccreate:'Gracze mogą tworzyć własne postacie (kreatorem postaci): swobodnie, za Twoją zgodą albo wcale.'});
/* przyciski gracza w pasku */
(function(){try{const bar=$('#hdrTop');if(!bar)return;const box=document.createElement('span');box.className='player-only plPc';
  box.innerHTML=`<button id="bMyPc">🧙 <span data-i="plNewPc">${esc(tr('plNewPc'))}</span></button>`;const st=$('#status');st?st.after(box):bar.append(box);
  $('#bMyPc').onclick=()=>{if(rm('pccreate')==='off')return say(tr('plPcOff'),'sys');openWizard()};
}catch(e){console.error(e)}})();
