/* ================= TRYB MG: ukryte żetony, mgła wojny, notatki ================= */
const DMX={addHidden:false,mode:'reveal',size:1};
const keepMon=t=>!!(t&&((t.owner&&!t.hid)||(t.sheet&&(t.sheet.summoner||t.sheet.ws))));
const redactTok=t=>{if(!t.sheet||!t.sheet.mon||keepMon(t))return t;const c=Object.assign({},t,{sheet:Object.assign({},t.sheet)});delete c.sheet.mon;return c};
function redactCombat(c){
  if(!c)return c;const hidden=new Set(S.tokens.filter(t=>t.hid).map(t=>t.id)),curId=c.l[c.t]&&c.l[c.t].id,l=c.l.filter(x=>!hidden.has(x.id));
  return Object.assign({},c,{l,t:Math.max(-1,l.findIndex(x=>x.id===curId))});
}
function redactState(){return Object.assign({},S,{tokens:S.tokens.filter(t=>!t.hid).map(redactTok),combat:redactCombat(S.combat)})}
/* co z akcji trafia do graczy: null = nic */
function redactAct(a){
  const hid=new Set(S.tokens.filter(t=>t.hid).map(t=>t.id));
  switch(a.k){
    case 'tkp':{if(a.p&&a.p.hid===true)return{k:'del',id:a.id};
      if(a.p&&a.p.hid===false){const t=tokById(a.id);return t?{k:'add',t:redactTok(Object.assign({},t,a.p))}:null}return hid.has(a.id)?null:a}
    case 'move':case 'del':return hid.has(a.id)?null:a;
    case 'add':return a.t&&a.t.hid?null:Object.assign({},a,{t:redactTok(a.t)});
    case 'sheet':{if(hid.has(a.id))return null;return a.sheet&&a.sheet.mon&&!keepMon(tokById(a.id))?Object.assign({},a,{sheet:(()=>{const s=Object.assign({},a.sheet);delete s.mon;return s})()}):a}
    case 'sp':{if(a.list){const l=a.list.filter(x=>!hid.has(x.id)).map(x=>x.p&&x.p.mon&&!keepMon(tokById(x.id))?Object.assign({},x,{p:(()=>{const p=Object.assign({},x.p);delete p.mon;return p})()}):x);return l.length?Object.assign({},a,{list:l}):null}
      if(hid.has(a.id))return null;if(a.p&&a.p.mon&&!keepMon(tokById(a.id))){const p=Object.assign({},a.p);delete p.mon;return Object.assign({},a,{p})}return a}
    case 'turn':return hid.has(a.id)?null:a;
    case 'cb':return Object.assign({},a,{c:redactCombat(a.c)});
    case 'atk':{const res=(a.res||[]).filter(x=>!hid.has(x.id));return Object.assign({},a,{res,an:hid.has(a.aid)?'???':a.an})}
    case 'cast':{if(!a.ids)return a;return Object.assign({},a,{ids:a.ids.filter(id=>!hid.has(id)),per:(a.per||[]).filter(x=>!hid.has(x.id))})}
    default:return a;
  }
}
send=function(a){
  if(isHost){apply(a);if(a.k==='ruler'&&S.settings.rulerVisible!=='all')return;const o=redactAct(a);if(o)bc({t:'act',a:o})}
  else if(hostConn&&hostConn.open){if(a.k!=='music'&&a.k!=='amb')apply(a);hostConn.send({t:'act',a})}
};
/* ---- ukryte żetony ---- */
const _render2=render;
render=function(){_render2();try{dmDecorate();fogDraw();dmRefresh()}catch(e){console.error(e)}};
function dmDecorate(){S.tokens.forEach(t=>{const e=$('#t'+t.id);if(e&&t.hid)e.classList.add('hid')})}
function toggleHidden(t){send({k:'tkp',id:t.id,p:{hid:!t.hid}})}
function dmHud(h){
  let b=$('#hudHide');if(!b){b=document.createElement('button');b.id='hudHide';h.insertBefore(b,$('#hudEdit'))}
  b.hidden=!isHost||!selected;if(selected){b.textContent=selected.hid?'👁 '+tr('reveal'):'🙈 '+tr('hideTok');b.onclick=()=>toggleHidden(selected)}
  let n=$('#hudNote');if(!n){n=document.createElement('textarea');n.id='hudNote';n.rows=2;n.onchange=()=>{if(selected)try{localStorage.setItem('dmtok:'+selected.id,n.value)}catch(e){}};h.insertBefore(n,$('#hudEdit'))}
  n.hidden=!isHost||!selected;n.placeholder=tr('dmNotePh');if(selected&&isHost&&document.activeElement!==n){try{n.value=localStorage.getItem('dmtok:'+selected.id)||''}catch(e){}}
}
/* ---- mgła wojny ---- */
function fogCells(){const g=S.grid;return{nx:Math.ceil(S.w/g),ny:Math.ceil(S.h/g)}}
function fogVision(){return S.tokens.filter(t=>t.owner&&isPc(t)&&!(t.sheet.death&&t.sheet.death.dead))}
function fogDraw(){
  const f=S.fog,m=$('#map');let cv=$('#fogCv');
  if(!f||!f.on){if(cv)cv.remove();return}
  if(!cv){cv=document.createElement('canvas');cv.id='fogCv';m.append(cv)}
  if(cv.width!==S.w||cv.height!==S.h){cv.width=S.w;cv.height=S.h}
  cv.style.cssText=`position:absolute;left:0;top:0;width:${S.w}px;height:${S.h}px;pointer-events:none;z-index:6`;
  const ctx=cv.getContext('2d'),g=S.grid;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,S.w,S.h);
  ctx.fillStyle=isHost?'rgba(6,8,14,.66)':'#05060b';ctx.fillRect(0,0,S.w,S.h);
  ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';
  (f.rev||[]).forEach(k=>{const p=k.split(',');ctx.fillRect(+p[0]*g,+p[1]*g,g,g)});
  if(f.party!==false)fogVision().forEach(t=>{const c=tokenCenter(t),r=(f.vis||30)*g/5,gr=ctx.createRadialGradient(c.x,c.y,r*.6,c.x,c.y,r);
    gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(c.x,c.y,r,0,7);ctx.fill()});
  ctx.globalCompositeOperation='source-over';
}
function fogApply(a){
  S.fog=S.fog||{on:false,rev:[],vis:30,party:true};const f=S.fog;
  if(a.on!=null)f.on=!!a.on;if(a.vis!=null)f.vis=Math.max(0,Math.min(300,+a.vis||0));if(a.party!=null)f.party=!!a.party;
  if(a.all==='reveal'){const{nx,ny}=fogCells();f.rev=[];for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)f.rev.push(x+','+y)}
  else if(a.all==='cover')f.rev=[];
  if(a.add||a.rem){const set=new Set(f.rev||[]);(a.add||[]).forEach(k=>set.add(k));(a.rem||[]).forEach(k=>set.delete(k));f.rev=[...set]}
  fogDraw();
}
function fogPaint(e){
  const r=$('#map').getBoundingClientRect(),g=S.grid,reveal=DMX.mode==='reveal',add=new Set(),h=Math.floor(DMX.size/2);
  S.fog=S.fog||{on:true,rev:[],vis:30,party:true};const cur=new Set(S.fog.rev||[]);
  const paint=ev=>{const cx=Math.floor(((ev.clientX-r.left)/V.z)/g),cy=Math.floor(((ev.clientY-r.top)/V.z)/g);
    for(let i=-h;i<DMX.size-h;i++)for(let j=-h;j<DMX.size-h;j++){const k=(cx+i)+','+(cy+j);if(reveal?!cur.has(k):cur.has(k)){add.add(k);if(reveal)cur.add(k);else cur.delete(k)}}
    S.fog.rev=[...cur];fogDraw()};
  stage.setPointerCapture(e.pointerId);paint(e);
  stage.onpointermove=paint;
  stage.onpointerup=()=>{stage.onpointermove=stage.onpointerup=null;
    if(add.size){const keys=[...add];S.fog.rev=[...cur];reveal?send({k:'fog',add:keys}):send({k:'fog',rem:keys})}};
}
const _spd=stage.onpointerdown;
stage.onpointerdown=e=>{if(tool==='fog'&&isHost&&!e.target.closest('#tools')&&!e.target.closest('#hud')){e.preventDefault();fogPaint(e);return}_spd(e)};
/* ---- panel MG ---- */
function dmHtml(){
  if($('#dmPanel'))return;
  const b=document.createElement('button');b.id='bDm';b.className='host-only';b.textContent='🎭';b.style.padding='2px 8px';b.title='DM tools';$('#bMusic').after(b);
  const p=document.createElement('div');p.id='dmPanel';p.className='off host-only';document.body.append(p);
  b.onclick=()=>{p.classList.toggle('off');dmRefresh()};
}
function dmRefresh(){
  dmHtml();const p=$('#dmPanel');if(!p||p.classList.contains('off')||!isHost)return;
  const f=S.fog||{on:false,rev:[],vis:30,party:true},hid=S.tokens.filter(t=>t.hid);
  let notes='';try{notes=localStorage.getItem('dnd-dm-notes')||''}catch(e){}
  const ae=document.activeElement;if(ae&&p.contains(ae)&&(ae.tagName==='TEXTAREA'||ae.tagName==='INPUT'))return; /* nie psuj pisania */
  p.innerHTML=`<div class="cbHead"><b>🎭 ${esc(tr('dmTools'))}</b><button id="dmX">×</button></div>
  <h4>${esc(tr('dmNotes'))}</h4><textarea id="dmNotes" rows="6" placeholder="${esc(tr('dmNotesPh'))}"></textarea><div class="cbBtns"><button id="dmSay">📢 ${esc(tr('dmSay'))}</button></div><small class="smd">${esc(tr('dmNotesHint'))}</small>
  <h4>${esc(tr('fogH'))}</h4>
  <label class="fpChk"><input type="checkbox" id="fgOn" ${f.on?'checked':''}> ${esc(tr('fogOn'))}</label>
  <div class="cbBtns"><button id="fgReveal" class="${tool==='fog'&&DMX.mode==='reveal'?'primary':''}">☀ ${esc(tr('fogReveal'))}</button><button id="fgCover" class="${tool==='fog'&&DMX.mode==='cover'?'primary':''}">🌑 ${esc(tr('fogCover'))}</button>
   <select id="fgSize">${[1,2,3,5].map(n=>`<option value="${n}" ${DMX.size===n?'selected':''}>${n}×${n}</option>`).join('')}</select></div>
  <div class="cbBtns"><button id="fgAll">${esc(tr('fogAll'))}</button><button id="fgNone">${esc(tr('fogNone'))}</button></div>
  <label class="fpChk"><input type="checkbox" id="fgParty" ${f.party!==false?'checked':''}> ${esc(tr('fogParty'))} <input type="number" id="fgVis" min="0" max="300" step="5" value="${f.vis||30}" style="width:64px"> ft</label>
  <h4>${esc(tr('hiddenH'))}</h4>
  <label class="fpChk"><input type="checkbox" id="dmAddHid" ${DMX.addHidden?'checked':''}> ${esc(tr('addHidden'))}</label>
  <div class="cbList" id="dmHidList">${hid.map(t=>`<div class="cbRow" data-id="${t.id}"><span class="cbNm">👁 ${esc(t.name)}</span><button class="rv">${esc(tr('reveal'))}</button></div>`).join('')||`<small class="smd">${esc(tr('noneHidden'))}</small>`}</div>
  ${hid.length?`<button id="dmRevAll">${esc(tr('revealAll'))}</button>`:''}`;
  const ta=$('#dmNotes');ta.value=notes;ta.oninput=()=>{try{localStorage.setItem('dnd-dm-notes',ta.value)}catch(e){}};
  $('#dmX').onclick=()=>p.classList.add('off');
  $('#dmSay').onclick=()=>{const sel=ta.value.substring(ta.selectionStart,ta.selectionEnd).trim(),txt=sel||ta.value.trim();if(txt)send({k:'chat',who:'DM',text:txt})};
  $('#fgOn').onchange=e=>send({k:'fog',on:e.target.checked});
  const brush=m=>{DMX.mode=m;if(tool!=='fog')setTool('fog');if(!(S.fog&&S.fog.on))send({k:'fog',on:true});dmRefresh()};
  $('#fgReveal').onclick=()=>{if(tool==='fog'&&DMX.mode==='reveal'){setTool('fog');dmRefresh()}else brush('reveal')};
  $('#fgCover').onclick=()=>{if(tool==='fog'&&DMX.mode==='cover'){setTool('fog');dmRefresh()}else brush('cover')};
  $('#fgSize').onchange=e=>DMX.size=+e.target.value;
  $('#fgAll').onclick=()=>send({k:'fog',all:'reveal'});$('#fgNone').onclick=()=>{if(confirm(tr('fogNoneQ')))send({k:'fog',all:'cover'})};
  $('#fgParty').onchange=e=>send({k:'fog',party:e.target.checked});$('#fgVis').onchange=e=>send({k:'fog',vis:+e.target.value});
  $('#dmAddHid').onchange=e=>DMX.addHidden=e.target.checked;
  p.querySelectorAll('#dmHidList .rv').forEach(b=>b.onclick=()=>{const t=tokById(b.closest('.cbRow').dataset.id);if(t)toggleHidden(t)});
  const ra=$('#dmRevAll');if(ra)ra.onclick=()=>S.tokens.filter(t=>t.hid).forEach(toggleHidden);
}
const _apply4=apply;
apply=function(a){
  if(a.k==='fog'){fogApply(a);if(isHost)save();dmRefresh();return}
  _apply4(a);
  if(a.k==='move'&&S.fog&&S.fog.on)requestAnimationFrame(fogDraw);
};
addI18n({reveal:'Reveal',hideTok:'Hide from players',dmNotePh:'Private DM note for this token…',dmTools:'DM tools',dmNotes:'Private notes',dmNotesPh:'Only you see this. Stored in this browser.',dmSay:'Read to players (selection or all)',dmNotesHint:'Notes never leave your browser. “Read to players” posts the selected text (or everything) to the chat.',
  fogH:'Fog of war',fogOn:'Fog of war on',fogReveal:'Reveal',fogCover:'Cover',fogAll:'Reveal all',fogNone:'Cover all',fogNoneQ:'Cover the entire map again?',fogParty:'Player characters see around them:',hiddenH:'Hidden tokens',addHidden:'Add new monsters hidden',noneHidden:'No hidden tokens.',revealAll:'Reveal all'},
 {reveal:'Ujawnij',hideTok:'Ukryj przed graczami',dmNotePh:'Prywatna notatka MG o tym żetonie…',dmTools:'Narzędzia MG',dmNotes:'Prywatne notatki',dmNotesPh:'Widzisz tylko Ty. Zapisane w tej przeglądarce.',dmSay:'Przeczytaj graczom (zaznaczenie lub całość)',dmNotesHint:'Notatki nie opuszczają Twojej przeglądarki. „Przeczytaj graczom” wrzuca zaznaczony tekst (albo całość) na czat.',
  fogH:'Mgła wojny',fogOn:'Mgła wojny włączona',fogReveal:'Odsłoń',fogCover:'Zakryj',fogAll:'Odsłoń wszystko',fogNone:'Zakryj wszystko',fogNoneQ:'Zakryć całą mapę od nowa?',fogParty:'Postacie graczy widzą wokół siebie:',hiddenH:'Ukryte żetony',addHidden:'Dodawaj nowe potwory jako ukryte',noneHidden:'Brak ukrytych żetonów.',revealAll:'Ujawnij wszystkie'});
