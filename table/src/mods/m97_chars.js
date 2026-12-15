/* ================= m97: postacie graczy przy koncie =================
   Gracz z kontem ma swoje postacie zapisane na koncie (bez treści paczek — jak kampanie).
   • Karta między sesjami: /table?pc=<id> otwiera samą postać (bez pokoju i bez MG); zmiany zapisują się na koncie.
     /table?pc=new — nowa postać kreatorem.
   • W sesji: przycisk „Moje postacie” — weź postać do gry (wg zasady „Postacie tworzone przez graczy”),
     zaktualizuj postać przy stole wersją z konta (np. po awansie między sesjami) albo zapisz swoją postać na koncie.
   • Postać gracza połączona z kontem zapisuje się sama (stan z końca sesji trafia na konto). */
addI18n({pcMine:'My characters',pcMineT:'Characters saved on your account',pcEmpty:'No characters on your account yet. Characters you create here are saved automatically.',
  pcTake:'Bring to the table',pcAtTable:'at the table',pcUpdate:'Update from account',pcNew:'New character',pcSaveAcc:'Save on account',pcOpenSheet:'Open sheet',
  pcBanner:'Character sheet on your account — changes are saved automatically.',pcBack:'My campaigns',pcSaved:'saved',pcSaving:'saving…',pcErr:'not saved — retrying',
  pcLinkQ:'{0} is already at this table, but the copy on your account differs (account: {1}, table: {2}).',pcUseAcc:'Use my account version',pcUseTable:'Keep the table version',
  pcAskT:'{0} wants to update the character from their account ({1})',pcUpdOk:'Update',pcUpdNo:'Reject',pcUpdDone:'{0} was updated from the player\'s account ({1}).',pcUpdDenied:'The DM did not accept the update of {0}.',
  pcUpdWait:'Update sent to the DM.',pcCreated:'{0} is now saved on your account.',pcLoadErr:'Could not load the character from your account.',pcLimit:'Your account already has 30 characters.',
  pcLogin:'Sign in to keep your characters on your account.',pcMissing:'{0} entries need a pack that is not loaded here.'},
 {pcMine:'Moje postacie',pcMineT:'Postacie zapisane na Twoim koncie',pcEmpty:'Nie masz jeszcze postaci na koncie. Postacie, które tu utworzysz, zapiszą się same.',
  pcTake:'Weź do gry',pcAtTable:'przy stole',pcUpdate:'Zaktualizuj z konta',pcNew:'Nowa postać',pcSaveAcc:'Zapisz na koncie',pcOpenSheet:'Otwórz kartę',
  pcBanner:'Karta postaci na Twoim koncie — zmiany zapisują się same.',pcBack:'Moje kampanie',pcSaved:'zapisano',pcSaving:'zapisuję…',pcErr:'nie zapisano — ponawiam',
  pcLinkQ:'{0} jest już przy tym stole, ale wersja na Twoim koncie jest inna (konto: {1}, stół: {2}).',pcUseAcc:'Użyj wersji z konta',pcUseTable:'Zostaw wersję ze stołu',
  pcAskT:'{0}: gracz chce zaktualizować postać wersją ze swojego konta ({1})',pcUpdOk:'Zaktualizuj',pcUpdNo:'Odrzuć',pcUpdDone:'{0}: zaktualizowano wersją z konta gracza ({1}).',pcUpdDenied:'DM nie przyjął aktualizacji postaci {0}.',
  pcUpdWait:'Aktualizacja wysłana do DM-a.',pcCreated:'{0} — zapisano na Twoim koncie.',pcLoadErr:'Nie udało się wczytać postaci z konta.',pcLimit:'Masz już 30 postaci na koncie.',
  pcLogin:'Zaloguj się, żeby trzymać swoje postacie na koncie.',pcMissing:'{0} wpisów wymaga paczki, której tu nie ma.'});

const PC={id:(()=>{try{return new URLSearchParams(location.search).get('pc')}catch(e){return null}})(),list:null,byTok:new Map(),linked:new Set(),last:{},busy:{},err:false,asked:new Set(),state:null};
const pcMode=()=>!!(PC.id&&ON_SITE);
const pcIsChar=t=>!!(t&&t.sheet&&t.sheet.info&&Array.isArray(t.sheet.info.classes)&&t.sheet.info.classes.length&&!t.sheet.mon&&!t.sheet.summoner);
function pcSummary(t){const i=t.sheet.info||{};let sp='';try{sp=i.species?((spById(i.species.id||i.species)||{}).name||''):''}catch(e){}
  const cls=(i.classes||[]).map(c=>{let n=c.name;try{n=clsLabel(c.name)}catch(e){}return n+' '+c.level}).join(' / ');
  return{cls,species:sp,lvl:(i.classes||[]).reduce((a,c)=>a+(+c.level||0),0),hp:t.sheet.hp|0,maxHp:t.sheet.maxHp|0,ac:t.sheet.ac|0}}
const pcLvlTxt=s=>s?(s.cls||'')+(s.hp!=null&&s.maxHp?` · HP ${s.hp}/${s.maxHp}`:''):'';
/* postać do zapisu: ten sam format co kampania (odnośniki do paczek zamiast ich treści) */
function pcPack(t){const tc=JSON.parse(JSON.stringify(t));delete tc.x;delete tc.y;let ids=[];try{ids=typeof spIdsOf==='function'?spIdsOf(t.sheet):(t.sheet.spells||[])}catch(e){ids=t.sheet.spells||[]}
  const defs={};ids.forEach(id=>{const d=(S.defs&&S.defs[id])||(CAT.spells||[]).find(s=>s.id===id);if(d)defs[id]=d});
  return cgRedact({tokens:[tc],defs})}
function pcUnpack(data){const h=cgHydrate(JSON.parse(JSON.stringify(data||{tokens:[]})));return{t:(h.state.tokens||[])[0]||null,defs:h.state.defs||{},missing:h.missing||[]}}
/* porównanie postaci bez położenia i znaczników stołu */
const pcCore=t=>{if(!t)return'';const o=JSON.parse(JSON.stringify(t));['x','y','hid','owner','sel','__mv'].forEach(k=>delete o[k]);return JSON.stringify(o)};

async function pcApi(path,opt){const r=await fetch(path,Object.assign({cache:'no-store',credentials:'same-origin',headers:{'content-type':'application/json'}},opt||{}));let j=null;try{j=await r.json()}catch(e){}return{ok:r.ok,status:r.status,j}}
async function pcList(){if(!CG.me)return[];const r=await pcApi('/api/characters');PC.list=r.ok&&r.j?r.j.characters:[];PC.byTok=new Map(PC.list.filter(c=>c.tok).map(c=>[c.tok,c]));return PC.list}
async function pcCreate(t){const r=await pcApi('/api/characters',{method:'POST',body:JSON.stringify({name:t.name,tok:t.id,summary:pcSummary(t)})});
  if(r.status===409&&r.j&&r.j.id){await pcList();return PC.list.find(c=>c.id===r.j.id)}
  if(!r.ok){if(r.j&&r.j.error==='limit')say(tr('pcLimit'),'sys');return null}
  const c=r.j.character;PC.list=(PC.list||[]).concat(c);PC.byTok.set(t.id,c);return c}
async function pcPut(c,t){const body=JSON.stringify({name:t.name,tok:t.id,summary:pcSummary(t),data:pcPack(t)});
  const r=await pcApi('/api/characters/'+c.id,{method:'PUT',body});if(r.ok&&r.j&&r.j.character)Object.assign(c,r.j.character);return r.ok}

/* --- autozapis postaci połączonych z kontem --- */
function pcMineAtTable(){return S.tokens.filter(t=>pcIsChar(t)&&(pcMode()||(!isHost&&t.owner===me)))}
async function pcTick(){if(!CG.me||PC.list===null)return;
  for(const t of pcMineAtTable()){let c=PC.byTok.get(t.id);
    if(!c){if(PC.busy[t.id])continue;
      /* nowa postać gracza (np. z kreatora) — od razu na konto */
      PC.busy[t.id]=1;try{c=await pcCreate(t);if(c){PC.linked.add(t.id);say(tr('pcCreated',t.name),'sys');if(pcMode()&&PC.id==='new'){PC.id=c.id;history.replaceState(null,'','/table?pc='+c.id)}}}finally{PC.busy[t.id]=0}
      if(!c)continue}
    if(!PC.linked.has(t.id)){pcLinkAsk(t,c);continue}
    const cur=pcCore(t);if(cur===PC.last[t.id]||PC.busy[t.id])continue;
    PC.busy[t.id]=1;pcState('saving');try{const ok=await pcPut(c,t);if(ok){PC.last[t.id]=cur;PC.err=false}else PC.err=true}catch(e){PC.err=true}finally{PC.busy[t.id]=0;pcState()}}}
setInterval(()=>{pcTick().catch(()=>{})},4000);
window.addEventListener('beforeunload',()=>{try{if(!CG.me)return;pcMineAtTable().forEach(t=>{const c=PC.byTok.get(t.id);if(c&&PC.linked.has(t.id)&&pcCore(t)!==PC.last[t.id])
  fetch('/api/characters/'+c.id,{method:'PUT',keepalive:true,credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({name:t.name,tok:t.id,summary:pcSummary(t),data:pcPack(t)})})})}catch(e){}});

/* w sesji: postać z konta jest już przy stole — ta sama wersja łączy się sama; inna: gracz wybiera */
async function pcLinkAsk(t,c){if(PC.asked.has(t.id))return;PC.asked.add(t.id);
  const r=await pcApi('/api/characters/'+c.id);if(!r.ok){PC.asked.delete(t.id);return}
  const u=pcUnpack(r.j.data);if(!u.t||pcCore(Object.assign({},u.t,{id:t.id}))===pcCore(t)){PC.linked.add(t.id);PC.last[t.id]=pcCore(t);return}
  const box=hE('div',{className:'rxBox pcLink'},hE('b',{textContent:'🧙 '+tr('pcLinkQ',t.name,pcLvlTxt(pcSummary(u.t)),pcLvlTxt(pcSummary(t)))}));
  const row=hE('div',{className:'rxBtns'}),a=hE('button',{className:'primary',textContent:tr('pcUseAcc')}),b=hE('button',{textContent:tr('pcUseTable')});
  a.onclick=()=>{box.remove();PC.linked.add(t.id);PC.last[t.id]=pcCore(t);pcSyncReq(t,u)};
  b.onclick=()=>{box.remove();PC.linked.add(t.id)};row.append(a,b);box.append(row);document.body.append(box)}

/* aktualizacja postaci przy stole wersją z konta: gracz prosi, host decyduje (zasada „Postacie tworzone przez graczy”) */
function pcSyncReq(t,u){const nt=Object.assign({},u.t,{id:t.id,owner:t.owner});const a={k:'pcSyncReq',id:t.id,t:nt,defs:u.defs};
  if(isHost)return send(Object.assign({},a,{k:'pcSync'}));
  if(hostConn&&hostConn.open){hostConn.send({t:'act',a});say(tr('pcUpdWait'),'sys')}}
{const _hg97=hostGuard;hostGuard=function(a,c){try{if(a&&a.k==='pcSyncReq'){const cur=S.tokens.find(x=>x.id===a.id);
      if(!cur||!a.t||!a.t.sheet||(c&&c.__name&&cur.owner!==c.__name))return false;
      const go=()=>{send({k:'pcSync',id:a.id,t:a.t,defs:a.defs||{}});send({k:'sys',text:tr('pcUpdDone',esc(cur.name),esc(pcLvlTxt(pcSummary(a.t))))})};
      const mode=rm('pccreate');if(mode==='off'){send({k:'sys',text:tr('pcUpdDenied',esc(cur.name))});return false}
      if(mode==='ask'){const box=hE('div',{className:'rxBox plAsk'},hE('b',{textContent:'🧙 '+tr('pcAskT',cur.name,pcLvlTxt(pcSummary(a.t)))}));
        const row=hE('div',{className:'rxBtns'}),y=hE('button',{textContent:tr('pcUpdOk')}),n=hE('button',{textContent:tr('pcUpdNo')});
        y.onclick=()=>{box.remove();go()};n.onclick=()=>{box.remove();send({k:'sys',text:tr('pcUpdDenied',esc(cur.name))})};row.append(y,n);box.append(row);document.body.append(box);return false}
      go();return false}}catch(e){console.error(e)}return _hg97.apply(this,arguments)}}
{const _ap97=apply;apply=function(a){if(a&&a.k==='pcSync'){try{const cur=S.tokens.find(x=>x.id===a.id);if(cur&&a.t){const keep={x:cur.x,y:cur.y,hid:cur.hid,owner:cur.owner};
      Object.keys(cur).forEach(k=>{if(!(k in a.t))delete cur[k]});Object.assign(cur,JSON.parse(JSON.stringify(a.t)),keep);
      S.defs=Object.assign(S.defs||{},a.defs||{});render();try{if(typeof sheetIsOpen==='function'&&sheetIsOpen()&&smTokId===cur.id)openSheetModal(cur,true)}catch(e){}save()}}catch(e){console.error(e)}return}
  return _ap97.apply(this,arguments)}}
{const _ra97=typeof redactAct==='function'?redactAct:null;if(_ra97)redactAct=function(a){if(a&&(a.k==='pcSync'||a.k==='pcSyncReq'))return a;return _ra97.apply(this,arguments)}}

/* --- „Moje postacie” w sesji (gracz) --- */
async function pcDialog(){if(!CG.me){say(tr('pcLogin'),'sys');return}
  const old=$('#pcDlg');if(old)old.remove();const box=hE('div',{id:'pcDlg',className:'rxBox'},hE('b',{textContent:'🧙 '+tr('pcMineT')}));
  const L=hE('div',{className:'pcList'});box.append(L);const row=hE('div',{className:'rxBtns'}),cl=hE('button',{textContent:'OK'});cl.onclick=()=>box.remove();row.append(cl);box.append(row);document.body.append(box);
  await pcList();L.textContent='';if(!PC.list.length)L.append(hE('div',{className:'smd',textContent:tr('pcEmpty')}));
  PC.list.forEach(c=>{const at=S.tokens.find(x=>x.id===c.tok);const r=hE('div',{className:'pcRow'},hE('div',{},hE('b',{textContent:c.name}),hE('div',{className:'smd',textContent:pcLvlTxt(c.summary)})));
    const b=hE('button',{className:at?'':'primary',textContent:at?tr('pcUpdate'):tr('pcTake')});
    b.onclick=async()=>{b.disabled=true;const d=await pcApi('/api/characters/'+c.id);if(!d.ok){say(tr('pcLoadErr'),'sys');b.disabled=false;return}
      const u=pcUnpack(d.j.data);if(!u.t){say(tr('pcLoadErr'),'sys');return}if(u.missing.length)say(tr('pcMissing',u.missing.length),'sys');
      const cur=S.tokens.find(x=>x.id===c.tok);
      if(cur){PC.linked.add(cur.id);PC.last[cur.id]=pcCore(cur);pcSyncReq(cur,u)}
      else{const nt=Object.assign({},u.t,{id:c.tok||u.t.id,owner:me,x:0,y:0});PC.linked.add(nt.id);send({k:'add',defs:u.defs,t:nt})}
      box.remove()};
    r.append(b);L.append(r)});
  /* moje postacie przy stole, których nie ma na koncie */
  S.tokens.filter(t=>pcIsChar(t)&&t.owner===me&&!PC.byTok.has(t.id)).forEach(t=>{const r=hE('div',{className:'pcRow'},hE('div',{},hE('b',{textContent:t.name}),hE('div',{className:'smd',textContent:tr('pcAtTable')})));
    const b=hE('button',{textContent:tr('pcSaveAcc')});b.onclick=async()=>{b.disabled=true;const c=await pcCreate(t);if(c){PC.linked.add(t.id);await pcPut(c,t);PC.last[t.id]=pcCore(t);say(tr('pcCreated',t.name),'sys');box.remove()}else b.disabled=false};
    r.append(b);L.append(r)})}
(function(){try{const b=$('#bMyPc');if(!b)return;const x=hE('button',{id:'bMyChars',className:'player-only'});x.innerHTML='📜 <span data-i="pcMine"></span>';x.lastChild.textContent=tr('pcMine');
  b.after(x);x.onclick=pcDialog}catch(e){console.error(e)}})();

/* --- tryb karty postaci: /table?pc=<id> albo ?pc=new — sam stół z jedną postacią, bez pokoju --- */
function pcState(s){const el=$('#pcState');if(!el)return;el.textContent=s==='saving'?tr('pcSaving'):PC.err?tr('pcErr'):tr('pcSaved');el.classList.toggle('pcErr',!!PC.err&&s!=='saving')}
if(pcMode()){
  document.documentElement.classList.add('pcMode');
  {const _ld=load;load=async function(){if(PC.state){const s=PC.state;PC.state=null;return s}return _ld.apply(this,arguments)}}
  save=function(){};
  /* bez pokoju i bez połączenia: stół działa tylko u gracza */
  startHost=function(){isHost=true;peer={open:false,id:'',on(){},destroy(){},disconnect(){}};try{netStatus('pcBanner')}catch(e){}};
  meP.then(async u=>{if(!DM_NEED)return;if(!u){loginGo();return}
    await srdP;await loadCatalog();await pcList();
    const st={map:null,w:1400,h:900,grid:50,tokens:[],settings:{rulerVisible:'all',campName:''},defs:{}};
    let tok=null;
    if(PC.id!=='new'){const r=await pcApi('/api/characters/'+encodeURIComponent(PC.id));
      if(!r.ok){cgBox(tr('pcLoadErr'),[[tr('pcBack'),()=>location.href='/campaigns']]);return}
      const x=pcUnpack(r.j.data);if(x.t){tok=Object.assign(x.t,{owner:u.name.slice(0,20),x:st.grid*4,y:st.grid*3});st.tokens.push(tok);st.defs=x.defs;PC.linked.add(tok.id);PC.last[tok.id]=pcCore(tok)}
      if(x.missing.length)cgBox(tr('pcMissing',x.missing.length),[],x.missing.slice(0,12).join(', '))}
    PC.state=st;const n=$('#nick');if(n)n.value=u.name.slice(0,20);
    const bar=hE('div',{id:'pcBar'},hE('span',{textContent:'🧙 '+tr('pcBanner')}),hE('span',{id:'pcState',className:'smd'}),hE('a',{href:'/campaigns',className:'btn',textContent:tr('pcBack')}));document.body.append(bar);pcState();
    const g=$('#go');if(g&&$('#start')){g.__ok=1;g.click();g.__ok=0}
    setTimeout(()=>{try{if(tok){const t=S.tokens.find(x=>x.id===tok.id);if(t){selectToken(t);openSheets(t,false)}}else openWizard()}catch(e){console.error(e)}},400)})}
/* gracz w sesji: lista postaci z konta (do autozapisu) */
else meP.then(u=>{if(u)pcList().catch(()=>{})});

(()=>{const s=document.createElement('style');s.textContent=`#pcDlg{max-width:440px}#pcDlg .pcList{display:flex;flex-direction:column;gap:6px;margin:8px 0;max-height:50vh;overflow:auto}
#pcDlg .pcRow{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.08)}#pcDlg .pcRow:last-child{border-bottom:0}
#pcBar{position:fixed;left:50%;transform:translateX(-50%);bottom:12px;z-index:30;display:flex;gap:12px;align-items:center;padding:8px 14px;border-radius:12px;background:rgba(20,16,12,.92);border:1px solid var(--gold,#e0b25a);box-shadow:0 6px 24px rgba(0,0,0,.4);font-size:13.5px}
#pcBar .btn{padding:4px 12px;border:1px solid var(--gold,#e0b25a);border-radius:8px;color:var(--gold,#e0b25a);text-decoration:none}#pcState.pcErr{color:#ffb0a8}
.pcMode #bLink,.pcMode #roomChip,.pcMode #bMyChars,.pcMode .plPc,.pcMode #roHead{display:none!important}`;document.head.append(s)})();
