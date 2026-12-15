/* ================= v10: ponowne łączenie, własne karty, kampanie i kopie, dziennik, sceny, handouty ================= */
/* ---------- 29. połączenie z ponawianiem ---------- */
let rcT=null,rcN=0,hostTry=0;
function netStatus(k,...a){try{status(k,...a)}catch(e){}const b=$('#netDot');if(b)b.className=k==='connected'||k==='youAreDm'?'ok':k==='reconnecting'?'wait':'bad'}
function hostWire(c){
  c.on('open',()=>{conns.push(c);c.send({t:'state',s:redactState()});send({k:'sys',key:'joined'})});
  c.on('data',d=>{if(netDiag(d,c))return;if(d.t==='hello'){c.__name=String(d.name||'').slice(0,40);conns.filter(x=>x!==c&&x.__name===c.__name).forEach(x=>{x.__dup=1;try{x.close()}catch(e){}});conns=conns.filter(x=>!x.__dup);try{whUi()}catch(e){}send({k:'sys',text:tr('welcomeBack',c.__name)});return}
    if(d.t==='act'){if(d.a&&(d.a.k==='music'||d.a.k==='amb'))return;if(typeof hostGuard==='function'&&!hostGuard(d.a,c))return;apply(d.a);if(!(d.a.k==='ruler'&&S.settings.rulerVisible!=='all')){const o=redactAct(d.a);if(o)bc({t:'act',a:o},c)}}});
  c.on('close',()=>{conns=conns.filter(x=>x!==c);if(c.__name&&!c.__dup)send({k:'sys',text:tr('playerLeft',c.__name)})});
  c.on('error',()=>{});
}
startHost=function(){
  isHost=true;let id;try{id=localStorage.getItem('vttid')}catch(e){}
  id=id||'stol-'+uid();try{localStorage.setItem('vttid',id)}catch(e){}
  peer=new Peer(id);
  peer.on('open',id=>{hostTry=0;const link=location.href.split('#')[0]+'#room='+id+iceHash();$('#bLink').onclick=()=>navigator.clipboard.writeText(link).then(()=>status('linkCopied'));netStatus('youAreDm')});
  peer.on('connection',hostWire);
  peer.on('disconnected',()=>{netStatus('reconnecting');setTimeout(()=>{try{peer.reconnect()}catch(e){}},2000)});
  peer.on('error',e=>{
    if(e.type==='unavailable-id'){ /* stary identyfikator jeszcze wisi po odświeżeniu: czekamy i próbujemy ten sam, żeby link graczy działał */
      hostTry++;netStatus('reconnecting');try{peer.destroy()}catch(x){}
      if(hostTry<12)setTimeout(startHost,2500);else{try{localStorage.removeItem('vttid')}catch(x){}hostTry=0;startHost()}}
    else if(e.type==='network'||e.type==='server-error'||e.type==='socket-error'){netStatus('reconnecting');setTimeout(()=>{try{peer.reconnect()}catch(x){}},3000)}
    else netStatus('connErr',e.type)});
};
startJoin=function(){
  document.body.classList.add('isPlayer');document.querySelectorAll('.host-only').forEach(e=>e.style.display='none');$('#bLink').style.display='none';
  const connect=()=>{clearTimeout(rcT);
    if(!peer||peer.destroyed){peer=new Peer();peer.on('open',()=>{peer.__ok=true;connect()});peer.on('disconnected',()=>{try{peer.reconnect()}catch(e){}});
      peer.on('error',e=>{if(e.type==='peer-unavailable'){netStatus(rcN?'reconnecting':'noRoom');retry()}else if(['network','server-error','socket-error','disconnected'].includes(e.type)){netStatus('reconnecting');retry()}else{netStatus('err',e.type);retry()}});return}
    if(!(peer.__ok||peer.open))return;
    const c=peer.connect(roomId,{reliable:true});hostConn=c;
    c.on('open',()=>{rcN=0;netStatus('connected');c.send({t:'hello',name:me})});
    c.on('data',d=>{if(netDiag(d,c))return;if(d.t==='state'){S=d.s;selected=null;render();try{sheetSync()}catch(e){}}else if(d.t==='act')apply(d.a)});
    c.on('close',()=>{if(hostConn===c){netStatus('reconnecting');retry()}});
    c.on('error',()=>{});
  };
  const retry=()=>{clearTimeout(rcT);rcN++;rcT=setTimeout(connect,Math.min(10000,1500*rcN))};
  connect();
};
addI18n({reconnecting:'Reconnecting…',welcomeBack:'{0} is connected.',playerLeft:'{0} disconnected — they can rejoin with the same link and name.'},{reconnecting:'Łączę ponownie…',welcomeBack:'{0} jest połączony.',playerLeft:'{0} się rozłączył — może wrócić tym samym linkiem i imieniem.'});
/* ---------- 30. każdy gracz ma swoją kartę ---------- */
function knownPlayers(){const s=new Set();conns.forEach(c=>c.__name&&s.add(c.__name));S.tokens.forEach(t=>t.owner&&s.add(t.owner));s.add(me);return[...s]}
const _hx15=hudExtra;
hudExtra=function(){_hx15();const h=$('#hud');let r=$('#hudOwner');if(!r){r=document.createElement('label');r.id='hudOwner';r.className='hudOwn';h.insertBefore(r,$('#hudEdit'))}
  const t=selected;r.hidden=!t||!isHost||!t.sheet;if(r.hidden)return;r.innerHTML=`${esc(tr('ownerL'))} <select>${[['',tr('ownerNone')]].concat(knownPlayers().map(n=>[n,n])).map(([v,l])=>`<option value="${esc(v)}" ${((t.owner||'')===v)?'selected':''}>${esc(l)}</option>`).join('')}<option value="__new">${esc(tr('ownerOther'))}</option></select>`;
  r.querySelector('select').onchange=e=>{let v=e.target.value;if(v==='__new'){v=(prompt(tr('ownerQ'),'')||'').trim();if(!v)return renderHud()}send({k:'tkp',id:t.id,p:{owner:v||null}})}};
function myChars(){return S.tokens.filter(t=>t.owner===me&&t.sheet)}
function mineUi(){let b=$('#bMine');if(!b){b=document.createElement('button');b.id='bMine';b.style.padding='2px 8px';$('#bMusic').before(b);b.onclick=()=>{const m=myChars();if(!m.length)return say(tr('noMine'),'sys');selectToken(m[0]);centerOn(m[0]);openSheets(m[0])}}
  b.textContent='🧙';b.title=tr('myChar');b.hidden=isHost&&!myChars().length}
addI18n({ownerL:'Player:',ownerNone:'— (DM)',ownerOther:'Other name…',ownerQ:'Player name (exactly as they type it when joining):',myChar:'My character sheet',noMine:'You have no character yet — ask the DM to assign one, or create one with “New character”.'},
 {ownerL:'Gracz:',ownerNone:'— (MG)',ownerOther:'Inne imię…',ownerQ:'Imię gracza (dokładnie takie, jak wpisuje przy dołączaniu):',myChar:'Moja karta postaci',noMine:'Nie masz jeszcze postaci — poproś MG o przypisanie albo stwórz ją przyciskiem „Nowa postać”.'});
/* ---------- 31. kampanie (sloty) i kopie zapasowe ---------- */
async function kvGet(k){try{const d=await db();return await new Promise(ok=>{const r=d.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)})}catch(e){return null}}
async function kvPut(k,v){try{const d=await db();await new Promise(ok=>{const tx=d.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=ok;tx.onerror=ok})}catch(e){}}
async function kvDel(k){try{const d=await db();d.transaction('kv','readwrite').objectStore('kv').delete(k)}catch(e){}}
async function kvKeys(){try{const d=await db();return await new Promise(ok=>{const r=d.transaction('kv').objectStore('kv').getAllKeys();r.onsuccess=()=>ok(r.result||[]);r.onerror=()=>ok([])})}catch(e){return[]}}
const campName=()=>(S.settings&&S.settings.campName)||tr('campDefault');
async function campSave(name){name=name||campName();S.settings=S.settings||{};S.settings.campName=name;await kvPut('camp:'+name,JSON.parse(JSON.stringify(S)));save();say(tr('campSaved',esc(name)),'sys');dmRefreshForce()}
async function campLoad(name){const s=await kvGet('camp:'+name);if(!s)return;await backupNow('auto');S=s;ensureSettings();S.settings.campName=name;selected=null;render();bc({t:'state',s:redactState()});save();send({k:'sys',text:tr('campLoaded',name)})}
function campNew(){const n=(prompt(tr('campNewQ'),'')||'').trim();if(!n)return;backupNow('auto').then(()=>{const keep=confirm(tr('campKeepPcs'));const pcs=keep?S.tokens.filter(t=>isPc(t)):[];
  S={map:null,w:1400,h:900,grid:50,tokens:pcs,settings:{rulerVisible:'all',campName:n},defs:Object.assign({},S.defs)};ensureSettings();selected=null;render();bc({t:'state',s:redactState()});save();campSave(n)})}
async function backupNow(kind){const k='backup:'+Date.now();await kvPut(k,JSON.parse(JSON.stringify(S)));const ks=(await kvKeys()).filter(x=>String(x).startsWith('backup:')).sort();while(ks.length>8)await kvDel(ks.shift());}
setInterval(()=>{if(isHost&&S.tokens&&S.tokens.length)backupNow('auto')},10*60*1000);
async function campUi(sec){
  const ks=await kvKeys(),camps=ks.filter(k=>String(k).startsWith('camp:')).map(k=>k.slice(5)),bks=ks.filter(k=>String(k).startsWith('backup:')).sort().reverse();
  const d=document.createElement('div');d.className='pExtra';d.innerHTML=`<h4>${esc(tr('campH'))}</h4><div class="smd">${esc(tr('campCur'))}: <b>${esc(campName())}</b></div>
   <div class="cbBtns"><button id="cSave">💾 ${esc(tr('campSaveB'))}</button><button id="cSaveAs">${esc(tr('campSaveAs'))}</button><button id="cNew">＋ ${esc(tr('campNew'))}</button></div>
   <div class="smRow"><select id="cList"><option value="">${esc(tr('campOpen'))}</option>${camps.map(c=>`<option>${esc(c)}</option>`).join('')}</select><button id="cDel" title="${esc(tr('delete'))}">🗑</button></div>
   <div class="smRow"><select id="cBk"><option value="">${esc(tr('bkRestore'))}</option>${bks.map(k=>`<option value="${esc(k)}">${new Date(+k.slice(7)).toLocaleString()}</option>`).join('')}</select><button id="cBkNow">${esc(tr('bkNow'))}</button><button id="cDl">⬇ ${esc(tr('bkDl'))}</button></div>
   <small class="smd">${esc(tr('bkNote'))}</small>`;
  sec.append(d);const P=s=>d.querySelector(s);
  P('#cSave').onclick=()=>campSave();P('#cSaveAs').onclick=()=>{const n=(prompt(tr('campNewQ'),campName())||'').trim();if(n)campSave(n)};P('#cNew').onclick=campNew;
  P('#cList').onchange=e=>{const n=e.target.value;if(n&&confirm(tr('campLoadQ',n)))campLoad(n)};
  P('#cDel').onclick=async()=>{const n=P('#cList').value;if(n&&confirm(tr('campDelQ',n))){await kvDel('camp:'+n);dmRefreshForce()}};
  P('#cBk').onchange=async e=>{const k=e.target.value;if(!k||!confirm(tr('bkRestoreQ')))return;const s=await kvGet(k);if(!s)return;await backupNow('auto');S=s;ensureSettings();selected=null;render();bc({t:'state',s:redactState()});save();send({k:'sys',text:tr('bkRestored')})};
  P('#cBkNow').onclick=async()=>{await backupNow('manual');say(tr('bkDone'),'sys');dmRefreshForce()};P('#cDl').onclick=()=>$('#bExp').click();
}
/* ---------- 36. sceny (zapisane lokalnie u MG) ---------- */
async function scenes(){return(await kvGet('scenes'))||[]}
function sceneSnap(name,id){return{id:id||uid(),name,map:S.map,w:S.w,h:S.h,grid:S.grid,tokens:S.tokens.filter(t=>!isPc(t)&&!(t.sheet&&t.sheet.summoner)).map(t=>JSON.parse(JSON.stringify(t))),fog:S.fog?JSON.parse(JSON.stringify(S.fog)):null,zones:JSON.parse(JSON.stringify(S.zones||[])),walls:JSON.parse(JSON.stringify(S.walls||[])),lights:JSON.parse(JSON.stringify(S.lights||[])),terrain:JSON.parse(JSON.stringify(S.terrain||[]))}}
async function sceneSave(name,id){const l=await scenes(),s=sceneSnap(name,id),i=l.findIndex(x=>x.id===s.id);if(i>=0)l[i]=s;else l.push(s);await kvPut('scenes',l);S.settings.scene=s.id;save();say(tr('sceneSaved',esc(name)),'sys');dmRefreshForce()}
async function sceneGo(id){const l=await scenes(),s=l.find(x=>x.id===id);if(!s)return;
  const cur=S.settings.scene&&l.find(x=>x.id===S.settings.scene);if(cur&&confirm(tr('sceneStoreQ',cur.name))){Object.assign(cur,sceneSnap(cur.name,cur.id));await kvPut('scenes',l)}
  if(S.combat)S.combat=null;const pcs=S.tokens.filter(t=>isPc(t)||(t.sheet&&t.sheet.summoner));
  S.map=s.map;S.w=s.w;S.h=s.h;S.grid=s.grid||S.grid;S.fog=s.fog;S.zones=s.zones||[];S.walls=s.walls||[];S.lights=s.lights||[];S.terrain=s.terrain||[];
  pcs.forEach((t,i)=>{if(t.x>=S.w||t.y>=S.h){t.x=(i%6)*S.grid;t.y=Math.floor(i/6)*S.grid}});
  S.tokens=pcs.concat(s.tokens.map(t=>JSON.parse(JSON.stringify(t))));S.settings.scene=s.id;selected=null;render();bc({t:'state',s:redactState()});save();send({k:'sys',text:tr('sceneGoLog',s.name)})}
async function sceneUi(sec){
  const l=await scenes(),cur=S.settings&&S.settings.scene;const d=document.createElement('div');d.className='pExtra';
  d.innerHTML=`<h4>${esc(tr('scenesH'))}</h4><div class="cbList">${l.map(s=>`<div class="cbRow ${s.id===cur?'cur':''}" data-id="${s.id}"><span class="cbNm">${esc(s.name)}</span><small>${s.tokens.length} 👾</small><button class="go">▶</button><button class="up" title="${esc(tr('sceneUpd'))}">💾</button><button class="del">×</button></div>`).join('')||`<small class="smd">${esc(tr('scenesEmpty'))}</small>`}</div>
   <div class="cbBtns"><button id="scNew">＋ ${esc(tr('sceneNew'))}</button></div><small class="smd">${esc(tr('scenesNote'))}</small>`;
  sec.append(d);d.querySelector('#scNew').onclick=()=>{const n=(prompt(tr('sceneNameQ'),'')||'').trim();if(n)sceneSave(n)};
  d.querySelectorAll('.cbRow').forEach(r=>{const id=r.dataset.id,s=l.find(x=>x.id===id);r.querySelector('.go').onclick=()=>{if(confirm(tr('sceneGoQ',s.name)))sceneGo(id)};r.querySelector('.up').onclick=()=>sceneSave(s.name,id);
    r.querySelector('.del').onclick=async()=>{if(confirm(tr('sceneDelQ',s.name))){await kvPut('scenes',l.filter(x=>x.id!==id));dmRefreshForce()}}});
}
/* ---------- 37. handouty ---------- */
const HO=[];
function hoShow(a){
  let v=$('#hoView');if(v)v.remove();v=document.createElement('div');v.id='hoView';
  v.innerHTML=`<div class="hoBox">${a.img?`<img src="${a.img}" alt="">`:''}${a.title?`<h2>${esc(a.title)}</h2>`:''}${a.text?`<div class="hoTxt">${esc(a.text)}</div>`:''}<button class="primary">${esc(tr('close'))}</button></div>`;
  document.body.append(v);v.querySelector('button').onclick=()=>v.remove();v.onclick=e=>{if(e.target===v)v.remove()};try{beep&&beep()}catch(e){}
}
async function hoCreate(){
  let p=$('#hoMake');if(p)p.remove();p=document.createElement('div');p.id='hoMake';p.className='fpLike';
  p.innerHTML=`<div class="fpHead"><b>📜 ${esc(tr('hoNew'))}</b><button id="hoX">×</button></div><label>${esc(tr('hoTitle'))}<input id="hoT"></label><label>${esc(tr('hoText'))}<textarea id="hoTx" rows="5"></textarea></label>
   <label>${esc(tr('hoImg'))}<input id="hoF" type="file" accept="image/*"></label><label>${esc(tr('hoTo'))}<select id="hoTo"><option value="">${esc(tr('toAll'))}</option>${knownPlayers().filter(n=>n!==me).map(n=>`<option>${esc(n)}</option>`).join('')}</select></label>
   <button id="hoGo" class="primary">📢 ${esc(tr('hoSend'))}</button>`;document.body.append(p);
  p.querySelector('#hoX').onclick=()=>p.remove();
  p.querySelector('#hoGo').onclick=async()=>{const f=p.querySelector('#hoF').files[0];let img=null;if(f){try{img=(await shrink(f,1400)).data}catch(e){}}
    const a={k:'ho',id:uid(),title:p.querySelector('#hoT').value.trim(),text:p.querySelector('#hoTx').value.trim(),img,to:p.querySelector('#hoTo').value||null,from:me};if(!a.title&&!a.text&&!a.img)return;
    send(a);const l=(await kvGet('handouts'))||[];l.unshift({id:a.id,title:a.title,text:a.text,img:a.img});await kvPut('handouts',l.slice(0,40));p.remove();dmRefreshForce()};
}
async function hoUi(sec){const l=(await kvGet('handouts'))||[];const d=document.createElement('div');d.className='pExtra';
  d.innerHTML=`<h4>${esc(tr('hoH'))}</h4><div class="cbBtns"><button id="hoNewB" class="primary">📜 ${esc(tr('hoNew'))}</button></div><div class="cbList">${l.slice(0,10).map(h=>`<div class="cbRow" data-id="${h.id}"><span class="cbNm">${h.img?'🖼 ':''}${esc(h.title||h.text.slice(0,30)||'—')}</span><button class="re" title="${esc(tr('hoAgain'))}">📢</button><button class="del">×</button></div>`).join('')}</div>`;
  sec.append(d);d.querySelector('#hoNewB').onclick=hoCreate;d.querySelectorAll('.cbRow').forEach(r=>{const h=l.find(x=>x.id===r.dataset.id);r.querySelector('.re').onclick=()=>send({k:'ho',id:uid(),title:h.title,text:h.text,img:h.img,to:null,from:me});
    r.querySelector('.del').onclick=async()=>{await kvPut('handouts',l.filter(x=>x.id!==h.id));dmRefreshForce()}})}
/* ---------- 32. dziennik kampanii ---------- */
const jr=()=>S.journal||(S.journal=[]);
function jAdd(e){send({k:'jr',op:'add',e:Object.assign({id:uid(),ts:Date.now(),by:me},e)})}
function jOpen(){let p=$('#jrPanel');if(!p){p=document.createElement('div');p.id='jrPanel';document.body.append(p)}p.hidden=false;jRender()}
function jRender(){
  const p=$('#jrPanel');if(!p||p.hidden)return;const ae=document.activeElement;if(ae&&p.contains(ae)&&(ae.tagName==='TEXTAREA'||ae.tagName==='INPUT'))return;
  let priv=[];try{priv=JSON.parse(localStorage.getItem('dnd-jr-priv')||'[]')}catch(e){}
  const all=jr().concat(isHost?priv.map(x=>Object.assign({priv:1},x)):[]).sort((a,b)=>b.ts-a.ts);
  p.innerHTML=`<div class="cbHead"><b>📖 ${esc(tr('jrH'))}</b><span><button id="jrMd" title="${esc(tr('jrExport'))}">⬇</button> <button id="jrX">×</button></span></div>
   <div class="jrNew"><input id="jrT" placeholder="${esc(tr('jrTitlePh'))}"><textarea id="jrTx" rows="3" placeholder="${esc(tr('jrTextPh'))}"></textarea>
   <div class="cbBtns"><button id="jrAdd" class="primary">＋ ${esc(tr('jrAdd'))}</button>${isHost?`<label class="fpChk"><input type="checkbox" id="jrPriv"> ${esc(tr('jrPriv'))}</label><button id="jrSess">📅 ${esc(tr('jrSession'))}</button>`:''}</div></div>
   <div class="jrList">${all.map(e=>`<div class="jrE ${e.kind||''} ${e.priv?'priv':''}" data-id="${e.id}"><div class="jrMeta">${new Date(e.ts).toLocaleString()} · ${esc(e.by||'')}${e.priv?' · 🔒':''}${(isHost||e.by===me)?` <button class="jrDel">×</button>`:''}</div>${e.title?`<b>${esc(e.title)}</b>`:''}<div class="jrTxt">${esc(e.text||'')}</div></div>`).join('')||`<div class="smd">${esc(tr('jrEmpty'))}</div>`}</div>`;
  const P=s=>p.querySelector(s);P('#jrX').onclick=()=>p.hidden=true;
  P('#jrAdd').onclick=()=>{const t=P('#jrT').value.trim(),x=P('#jrTx').value.trim();if(!t&&!x)return;const e={title:t,text:x};
    if(isHost&&P('#jrPriv').checked){priv.push(Object.assign({id:uid(),ts:Date.now(),by:me},e));try{localStorage.setItem('dnd-jr-priv',JSON.stringify(priv))}catch(er){}P('#jrT').value=P('#jrTx').value='';jRender()}else{jAdd(e);P('#jrT').value=P('#jrTx').value=''}};
  if(P('#jrSess'))P('#jrSess').onclick=()=>{const n=jr().filter(e=>e.kind==='session').length+1;jAdd({kind:'session',title:tr('jrSessionN',n),text:''})};
  p.querySelectorAll('.jrDel').forEach(b=>b.onclick=()=>{const id=b.closest('.jrE').dataset.id;if(priv.some(x=>x.id===id)){priv=priv.filter(x=>x.id!==id);try{localStorage.setItem('dnd-jr-priv',JSON.stringify(priv))}catch(e){}jRender()}else send({k:'jr',op:'del',id})});
  P('#jrMd').onclick=()=>{const md=all.slice().reverse().map(e=>`${e.kind==='session'?'## ':'### '}${e.title||new Date(e.ts).toLocaleDateString()}\n_${new Date(e.ts).toLocaleString()} · ${e.by||''}_\n\n${e.text||''}\n`).join('\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([md],{type:'text/markdown'}));a.download=(campName()||'journal')+'.md';a.click()};
}
/* automatyczny wpis po walce */
let cbStat=null;
const _cbBegin15=cbBegin;cbBegin=function(){cbStat={t:Date.now(),foes:S.combat?S.combat.l.map(x=>tokById(x.id)).filter(t=>t&&!partySide(t)).map(t=>t.name):[]};_cbBegin15()};
const _cbEnd15=cbEnd;cbEnd=function(){const c=S.combat;if(c&&c.started&&cbStat){const dead=c.l.map(x=>tokById(x.id)).filter(t=>t&&!partySide(t)&&(t.sheet.dead||fxOf(t).some(f=>f.dy)));
  const xp=dead.reduce((a,t)=>a+xpOfTok(t),0);jAdd({kind:'combat',title:tr('jrCombat',c.r),text:tr('jrCombatTxt',cbStat.foes.join(', ')||'—',dead.map(t=>t.name).join(', ')||'—',xp,Math.max(1,Math.round((Date.now()-cbStat.t)/60000)))})}cbStat=null;_cbEnd15()};
/* ---------- akcje ---------- */
const _ap15=apply;
apply=function(a){
  if(a.k==='ho'){if(!a.to||a.to===me||a.from===me||isHost&&a.to===me)hoShow(a);if(isHost&&a.to)conns.filter(c=>c.__name===a.to).forEach(c=>c.send({t:'act',a}));if(a.to&&a.from!==me&&!isHost&&a.to!==me)return;HO.push(a);return}
  if(a.k==='jr'){const l=jr();if(a.op==='add')l.push(a.e);else if(a.op==='del')S.journal=l.filter(e=>e.id!==a.id);if(isHost)save();jRender();return}
  _ap15(a);
};
const _red15=redactAct;redactAct=function(a){if(a.k==='ho'&&a.to)return null;return _red15(a)};
/* panel MG: kampanie, sceny, handouty */
const _pe15=partyExtra;
partyExtra=function(sec){_pe15(sec);const box=document.createElement('div');sec.append(box);hoUi(box).then(()=>sceneUi(box)).then(()=>campUi(box)).catch(e=>console.error(e))};
/* przyciski w nagłówku */
function topUi(){mineUi();let b=$('#bJr');if(!b){b=document.createElement('button');b.id='bJr';b.style.padding='2px 8px';$('#bMusic').after(b);b.onclick=jOpen}b.textContent='📖';b.title=tr('jrH');
  let d=$('#netDot');if(!d){d=document.createElement('i');d.id='netDot';$('#status').before(d)}}
setTimeout(topUi,0);const _r15=render;render=function(){_r15();try{mineUi()}catch(e){}};
const _al15=applyLang;applyLang=function(){_al15();try{topUi();jRender()}catch(e){}};
addI18n({campH:'Campaigns & backups',campCur:'Current campaign',campDefault:'My campaign',campSaveB:'Save',campSaveAs:'Save as…',campNew:'New campaign',campOpen:'Open a saved campaign…',campNewQ:'Campaign name:',campKeepPcs:'Bring the player characters into the new campaign?',campLoadQ:'Open “{0}”? The current state is backed up first.',campDelQ:'Delete the saved campaign “{0}”?',
  campSaved:'Campaign “{0}” saved.',campLoaded:'Campaign “{0}” opened.',bkRestore:'Restore a backup…',bkNow:'Backup now',bkDl:'File',bkNote:'Automatic backups every 10 minutes and before every switch (last 8 kept in this browser). “File” downloads the whole campaign.',bkRestoreQ:'Restore this backup? The current state is backed up first.',bkRestored:'Backup restored.',bkDone:'Backup saved.',
  scenesH:'Scenes',scenesEmpty:'No scenes yet — set up a map, then save it as a scene.',sceneNew:'Save current map as a scene',sceneNameQ:'Scene name:',sceneUpd:'Overwrite with the current map',sceneGoQ:'Switch to “{0}”? Player characters come along; monsters, fog, areas and walls change with the scene.',sceneStoreQ:'Save the current state into scene “{0}” before leaving?',sceneDelQ:'Delete scene “{0}”?',sceneSaved:'Scene “{0}” saved.',sceneGoLog:'The scene changes: {0}.',scenesNote:'Scenes are stored in this browser (DM only).',
  hoH:'Handouts',hoNew:'New handout',hoTitle:'Title',hoText:'Text',hoImg:'Image (optional)',hoTo:'Show to',hoSend:'Show to players',hoAgain:'Show again',close:'Close',
  jrH:'Campaign journal',jrTitlePh:'Title (optional)',jrTextPh:'What happened, who you met, what to remember…',jrAdd:'Add entry',jrPriv:'DM only',jrSession:'New session',jrSessionN:'Session {0}',jrEmpty:'No entries yet.',jrExport:'Download as a Markdown file',jrCombat:'Combat ({0} rounds)',jrCombatTxt:'Foes: {0}\nDefeated: {1}\nXP: {2} · about {3} min'},
 {campH:'Kampanie i kopie',campCur:'Bieżąca kampania',campDefault:'Moja kampania',campSaveB:'Zapisz',campSaveAs:'Zapisz jako…',campNew:'Nowa kampania',campOpen:'Otwórz zapisaną kampanię…',campNewQ:'Nazwa kampanii:',campKeepPcs:'Przenieść postacie graczy do nowej kampanii?',campLoadQ:'Otworzyć „{0}”? Bieżący stan zostanie najpierw zapisany w kopii.',campDelQ:'Usunąć zapisaną kampanię „{0}”?',
  campSaved:'Kampania „{0}” zapisana.',campLoaded:'Otwarto kampanię „{0}”.',bkRestore:'Przywróć kopię…',bkNow:'Zrób kopię',bkDl:'Plik',bkNote:'Automatyczne kopie co 10 minut i przed każdą zmianą (8 ostatnich w tej przeglądarce). „Plik” pobiera całą kampanię.',bkRestoreQ:'Przywrócić tę kopię? Bieżący stan zostanie najpierw zapisany.',bkRestored:'Przywrócono kopię.',bkDone:'Kopia zapisana.',
  scenesH:'Sceny',scenesEmpty:'Brak scen — przygotuj mapę i zapisz ją jako scenę.',sceneNew:'Zapisz bieżącą mapę jako scenę',sceneNameQ:'Nazwa sceny:',sceneUpd:'Nadpisz bieżącą mapą',sceneGoQ:'Przejść do „{0}”? Postacie graczy idą razem; potwory, mgła, obszary i ściany zmieniają się ze sceną.',sceneStoreQ:'Zapisać bieżący stan do sceny „{0}” przed wyjściem?',sceneDelQ:'Usunąć scenę „{0}”?',sceneSaved:'Scena „{0}” zapisana.',sceneGoLog:'Zmiana sceny: {0}.',scenesNote:'Sceny są zapisane w tej przeglądarce (tylko MG).',
  hoH:'Handouty',hoNew:'Nowy handout',hoTitle:'Tytuł',hoText:'Tekst',hoImg:'Obrazek (opcjonalnie)',hoTo:'Pokaż',hoSend:'Pokaż graczom',hoAgain:'Pokaż ponownie',close:'Zamknij',
  jrH:'Dziennik kampanii',jrTitlePh:'Tytuł (opcjonalnie)',jrTextPh:'Co się wydarzyło, kogo spotkaliście, co zapamiętać…',jrAdd:'Dodaj wpis',jrPriv:'Tylko MG',jrSession:'Nowa sesja',jrSessionN:'Sesja {0}',jrEmpty:'Brak wpisów.',jrExport:'Pobierz jako plik Markdown',jrCombat:'Walka ({0} rund)',jrCombatTxt:'Przeciwnicy: {0}\nPokonani: {1}\nPD: {2} · około {3} min'});
