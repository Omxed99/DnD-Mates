
/* ================= m79: goblinvtt.com/table — konta MG, kod pokoju, kampanie w chmurze (bez treści paczek), SRD wczytywane samo ================= */
const ON_SITE=/^https?:$/.test(location.protocol)&&(!/github\.io$|^localhost$|^127\./.test(location.hostname)||(()=>{try{return localStorage.getItem('gvSite')==='1'}catch(e){return false}})());
const CG={id:new URLSearchParams(location.search).get('c'),me:null,ready:false,dirty:false,t:null,last:0,saving:false,err:'',name:'',missing:[]};
let DM_NEED=false;
const siteP=ON_SITE?fetch('/health',{cache:'no-store'}).then(r=>{DM_NEED=r.ok&&/account/.test(r.headers.get('x-dm-auth')||'');return DM_NEED}).catch(()=>false):Promise.resolve(false);
const meP=siteP.then(need=>need?fetch('/api/me',{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():{}).then(j=>CG.me=j.user||null).catch(()=>null):null);
const loginGo=()=>{location.href='/?login=1&next='+encodeURIComponent(location.pathname+location.search)};
const tableBase=()=>location.origin+(ON_SITE?'/table':location.pathname);

/* --- kod pokoju: krótki, czytelny (bez 0/O/1/I) --- */
const RC_AB='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newRoomCode=()=>{const r=crypto.getRandomValues(new Uint8Array(8));return[...r].map(b=>RC_AB[b%RC_AB.length]).join('').replace(/^(.{4})/,'$1-')};
const isCode=s=>/^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(s||'');
/* szybki stół (bez kampanii): nowy pokój przy każdym otwarciu stołu; kod trzyma się tylko w tej karcie, więc odświeżenie nie zmienia linku graczy.
   Kampania ma swój stały kod w zapisie kampanii. */
const RC_TAB='gvRoomTab';const rcTabGet=()=>{try{return sessionStorage.getItem(RC_TAB)}catch(e){return null}},rcTabSet=c=>{try{sessionStorage.setItem(RC_TAB,c)}catch(e){}};
/* szybki stół: każde otwarcie stołu = nowy kod; ten sam kod tylko po odświeżeniu strony (gracze nie wypadają) */
try{const nv=performance.getEntriesByType('navigation')[0];if(!nv||nv.type!=='reload')sessionStorage.removeItem(RC_TAB)}catch(e){}
{const _sh=startHost;startHost=function(){try{if(DM_NEED){let code=CG.id&&S.settings&&S.settings.roomCode;const v=rcTabGet();
  if(!isCode(code))code=isCode(v)&&!CG.id?v:newRoomCode();if(CG.id)S.settings.roomCode=code;else rcTabSet(code);try{localStorage.setItem('vttid',code)}catch(e){}}}catch(e){}
  _sh.apply(this,arguments);setTimeout(codeChip,300);try{if(CG.id&&CG.ready)cgDirty()}catch(e){}}}
roomLink=function(){try{if(!isHost||!peer||!peer.open||!peer.id)return'';return tableBase()+'#room='+peer.id+(typeof iceHash==='function'?iceHash():'')}catch(e){return''}};

/* --- połączenie MG: /ws/host/… (sesja konta); gracz: /room/… --- */
if(typeof RelayPeer!=='undefined'){RelayPeer.prototype._url=function(room,role){return`${RELAY}/${role==='host'?'ws/host':'room'}/${encodeURIComponent(room)}?pid=${encodeURIComponent(this.id)}`};
  const _dh=RelayPeer.prototype._dialHost;RelayPeer.prototype._dialHost=function(){_dh.call(this);const ws=this._ws;if(!ws)return;let ready=false;
    ws.addEventListener('message',ev=>{if(String(ev.data).includes('"ready"'))ready=true});
    ws.addEventListener('close',()=>{if(ready||this.destroyed||!DM_NEED)return;fetch('/api/me',{cache:'no-store'}).then(r=>{if(!r.ok){this.destroyed=true;cgBox(tr('clLoginLost'),[[tr('clLogin'),loginGo]]);return}
      /* zalogowany, a serwer i tak odmawia: pokój mógł należeć do innego konta (np. logowanie przez Discord zamiast e-maila) */
      return fetch('/ws/host/'+encodeURIComponent(this.id)+'?check=1',{cache:'no-store'}).then(q=>q.ok?q.json():null).then(j=>{if(j&&j.owned&&!j.mine&&!this.destroyed&&peer===this){this.destroyed=true;roomOwnedBox(this.id)}})}).catch(()=>{})})}}
/* pokój innego konta: nowy kod (gracze dostają nowy link) albo zmiana konta */
function roomOwnedBox(code){if(!CG.id){roomNewCode();return}try{netStatus('roomOwned',code)}catch(e){}
  cgBox(tr('clRoomOwned',code),[[tr('clNewCode'),roomNewCode],[tr('clSwitchAcc'),()=>{location.href='/campaigns'}]],tr('clRoomOwnedWhy'))}
function roomNewCode(){const code=newRoomCode();try{localStorage.setItem('vttid',code)}catch(e){}if(CG.id&&S.settings){S.settings.roomCode=code;try{cgDirty()}catch(e){}}else rcTabSet(code);
  try{peer.destroy()}catch(e){}startHost();say(tr('clNewCodeDone',code),'sys')}
/* „Utwórz pokój” wymaga konta MG */
document.addEventListener('click',ev=>{const g=ev.target&&ev.target.closest&&ev.target.closest('#go');if(!g||roomId||!ON_SITE||g.__ok)return;
  ev.preventDefault();ev.stopImmediatePropagation();g.disabled=true;
  meP.then(u=>{g.disabled=false;if(!DM_NEED||u){g.__ok=1;g.click();g.__ok=0}else loginGo()})},true);
/* --- ustawienia gracza przy koncie: motyw, głośność, ikony, animacje, język --- */
const PREF_KEYS=['lang','snd','gvSfx','gvLook','gvIcons','dmAnim','mpVol','gvVol2','gvDice3d','gvDiceTheme','gvGrim'];
const prefT=()=>{try{return +localStorage.getItem('gvPrefsT')||0}catch(e){return 0}};
let prefTimer=null,prefSync=false;
function prefsLocal(){const o={};PREF_KEYS.forEach(k=>{try{const v=localStorage.getItem(k);if(v!=null)o[k]=v}catch(e){}});o._t=prefT();return o}
function prefsPush(){clearTimeout(prefTimer);prefTimer=setTimeout(()=>{if(!CG.me)return;fetch('/api/me',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({prefs:prefsLocal()}),credentials:'same-origin'}).catch(()=>{})},1500)}
try{const _si=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){const mine=this===window.localStorage&&PREF_KEYS.includes(k);let old=null;if(mine)try{old=this.getItem(k)}catch(e){}
  _si.call(this,k,v);if(mine&&!prefSync&&String(v)!==old){_si.call(this,'gvPrefsT',String(Date.now()));if(CG.me)prefsPush()}}}catch(e){}
if(ON_SITE)meP.then(u=>{if(!u)return;const sp=u.prefs,lt=prefT(),st=sp?+sp._t||0:0;
  if(sp&&st>lt){let ch=false;prefSync=true;try{PREF_KEYS.forEach(k=>{const v=sp[k];if(v!=null&&localStorage.getItem(k)!==String(v)){localStorage.setItem(k,String(v));ch=true}});localStorage.setItem('gvPrefsT',String(st))}catch(e){}prefSync=false;
    if(!ch)return;let again=false;try{again=sessionStorage.getItem('gvPrefsRl')===String(st);sessionStorage.setItem('gvPrefsRl',String(st))}catch(e){}
    if($('#start')&&!again){location.reload();return}try{say(tr('prefsLater'),'sys')}catch(e){}}
  else if(!sp||lt>st){if(!lt)try{prefSync=true;localStorage.setItem('gvPrefsT',String(Date.now()))}catch(e){}finally{prefSync=false}prefsPush()}});

/* ekran startowy */
function dmStartUi(){if(!ON_SITE||roomId||!DM_NEED||!$('#start'))return;const u=CG.me,g=$('#go'),h=$('#hint');let p=$('#dmWho');if(!p){p=hE('div',{id:'dmWho',className:'smd'});if(h)h.before(p);else return}
  p.textContent='';if(u){p.append(document.createTextNode('🔓 '+tr('clAs',u.name)+' · '),hE('a',{href:'/campaigns',textContent:tr('clCamps')}))}else{p.textContent=tr('clNeed');if(g)g.textContent='🔒 '+tr('clLoginCreate')}}
{const _al=applyLang;applyLang=function(){_al.apply(this,arguments);try{dmStartUi()}catch(e){}}}
if(ON_SITE&&!roomId)meP.then(u=>{if(!DM_NEED)return;dmStartUi();const n=$('#nick');if(u&&n&&!n.value)n.value=u.name.slice(0,20);if(u&&CG.id)cgOpen()});

/* --- SRD 5.2 wczytuje się samo, jeśli nie ma żadnej paczki --- */
async function srdAuto(){try{const ps=await packsOp('readonly',s=>s.getAll());
  /* starsza nazwa paczki SRD → „SRD 5.2 (2024 rules)” */
  for(const p of ps||[])if(/^D&D 5e SRD/.test(p.name||'')){p.name=p.name.replace(/^D&D 5e /,'');await packsOp('readwrite',s=>s.put(p))}
  if(!/^https?:$/.test(location.protocol))return;if(ps&&ps.length)return;
  const r=await fetch(ON_SITE?'/srd-5.2-pack.json':'srd-5.2-pack.json');if(!r.ok)return;const p=cleanPack(await r.json());await packsOp('readwrite',s=>s.put(p));await loadCatalog();try{packsRender()}catch(e){}
  say(tr('clSrd'),'sys')}catch(e){}}
const srdP=srdAuto();

/* --- zapis bez treści paczek: odnośnik do wpisu + tylko to, co MG/gra zmieniła --- */
const jEq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
function diffOf(o,base){const p={},del=[];Object.keys(o).forEach(k=>{if(!jEq(o[k],base[k]))p[k]=o[k]});Object.keys(base).forEach(k=>{if(!(k in o))del.push(k)});return{p,del}}
function undiff(base,d){const o=JSON.parse(JSON.stringify(base));Object.assign(o,d.p||{});(d.del||[]).forEach(k=>delete o[k]);return o}
const MON_KEEP=['name','size','type','cr','ac','hp','speed','stats'];
function cgRedact(st){const o=JSON.parse(JSON.stringify(st));const monCat=new Map((CAT.monsters||[]).map(m=>[m.id,m])),spCat=new Map((CAT.spells||[]).map(s=>[s.id,s]));
  const itD=id=>{try{return typeof itemDef==='function'?itemDef(id):null}catch(e){return null}};
  (o.tokens||[]).forEach(t=>{const s=t.sheet;if(!s)return;const m=s.mon;
    if(m&&m.missing&&m.__ref0){s.mon=m.__ref0}
    else if(m&&m.id&&monCat.has(m.id)){const d=diffOf(m,monSnap(monCat.get(m.id)));const r={__ref:m.id,__p:d.p,__del:d.del};MON_KEEP.forEach(k=>{if(!(k in d.p)&&m[k]!=null)r[k]=m[k]});s.mon=r}
    const its=s.info&&s.info.items;if(Array.isArray(its))s.info.items=its.map(it=>{if(it&&it.__ref0)return it.__ref0;const c=it&&it.ref&&itD(it.ref);if(!c)return it;const b=Object.assign({},c);delete b.id;const d=diffOf(it,b);return{__iref:it.ref,__p:d.p,__del:d.del}})});
  if(o.defs){const refs=[];Object.keys(o.defs).forEach(id=>{const c=spCat.get(id);if(c&&jEq(c,o.defs[id])){refs.push(id);delete o.defs[id]}});o.__defRefs=refs}
  o.__cloud=2;return o}
function cgHydrate(o){const miss=new Set();const monCat=new Map((CAT.monsters||[]).map(m=>[m.id,m])),spCat=new Map((CAT.spells||[]).map(s=>[s.id,s]));
  const itD=id=>{try{return typeof itemDef==='function'?itemDef(id):null}catch(e){return null}};
  (o.tokens||[]).forEach(t=>{const s=t.sheet;if(!s)return;const r=s.mon;
    if(r&&r.__ref){const c=monCat.get(r.__ref);
      if(c)s.mon=undiff(monSnap(c),{p:r.__p,del:r.__del});
      else{miss.add(r.name||(r.__p&&r.__p.name)||r.__ref);s.mon=Object.assign({id:r.__ref,name:r.__ref,size:'Medium',type:'',cr:0,ac:10,hp:10,speed:{walk:30},stats:{str:10,dex:10,con:10,int:10,wis:10,cha:10},
        traits:[{name:tr('clMissT'),desc:tr('clMissD')}],actions:[],bonusActions:[],reactions:[],legendary:[],resist:[],vulnerable:[],immune:[],rech:{},uses:{},leg:0},
        ...MON_KEEP.filter(k=>r[k]!=null).map(k=>({[k]:r[k]})),r.__p||{},{missing:1,__ref0:r})}}
    const its=s.info&&s.info.items;if(Array.isArray(its))s.info.items=its.map(it=>{if(!it||!it.__iref)return it;const c=itD(it.__iref);
      if(c){const b=Object.assign({},c);delete b.id;return undiff(b,{p:it.__p,del:it.__del})}
      miss.add((it.__p&&it.__p.name)||it.__iref);return Object.assign({ref:it.__iref,name:it.__iref,kind:'gear',qty:1,desc:tr('clMissI')},it.__p||{},{__ref0:it})})});
  o.defs=o.defs||{};(o.__defRefs||[]).forEach(id=>{const c=spCat.get(id);if(c)o.defs[id]=c;else miss.add(id)});delete o.__defRefs;delete o.__cloud;
  return{state:o,missing:[...miss]}}

/* --- wczytanie kampanii z chmury (stół gra na kopii pod osobnym kluczem — lokalna szybka gra zostaje nietknięta) --- */
const cgKey=()=>'cloud:'+CG.id;
async function cgOpen(){if(CG.loading)return;CG.loading=1;try{
  const ir=await fetch('/api/campaigns/'+encodeURIComponent(CG.id),{cache:'no-store'}).catch(()=>null);
  if(ir&&(ir.status===404||ir.status===403)){cgBox(tr('clNoCamp'),[[tr('clCamps'),()=>location.href='/campaigns']]);return}
  if(ir&&ir.status===401){loginGo();return}
  let data=null,off=false;
  if(ir&&ir.ok){const info=await ir.json();CG.name=info.campaign&&info.campaign.name||'';
    const dr=await fetch('/api/campaigns/'+encodeURIComponent(CG.id)+'/data',{cache:'no-store'}).catch(()=>null);if(dr&&dr.ok)data=await dr.json();else off=true}else off=true;
  await srdP;await loadCatalog();
  let st;
  if(off){const c=await kvGet(cgKey());if(!c){cgBox(tr('clLoadErr'),[]);return}st=c;CG.name=CG.name||(c.settings&&c.settings.campName)||'';cgBox(tr('clOffline'),[])}
  else if(data&&data.tokens){const h=cgHydrate(data);st=h.state;CG.missing=h.missing}
  else st={map:null,w:1400,h:900,grid:50,tokens:[],settings:{rulerVisible:'all'},defs:{}};
  st.settings=st.settings||{};if(CG.name)st.settings.campName=CG.name;CG.state=st;CG.ready=true;CG.last=off?0:Date.now();if(off)CG.dirty=true;
  if(CG.missing.length)cgBox(tr('clMissH',CG.missing.length),[[tr('clPacks'),()=>{try{$('#bPacks').click()}catch(e){}}]],CG.missing.slice(0,12).join(', ')+(CG.missing.length>12?'…':''));
  /* od razu otwórz stół */
  const n=$('#nick');if(n&&!n.value&&CG.me)n.value=CG.me.name.slice(0,20);const g=$('#go');if(g&&$('#start')){g.__ok=1;g.click();g.__ok=0}
  cgChip()}catch(e){console.error(e);cgBox(tr('clLoadErr'),[])}finally{CG.loading=0}}
if(CG.id&&ON_SITE){
  {const _ld=load;load=async function(){if(CG.state){const s=CG.state;CG.state=null;return s}return _ld.apply(this,arguments)}}
  let cst;save=function(){if(!CG.ready)return;clearTimeout(cst);cst=setTimeout(()=>{try{kvPut(cgKey(),JSON.parse(JSON.stringify(S)))}catch(e){}},500);cgDirty()};
}
/* --- autozapis: po zmianie najpóźniej po 15 s; przy zamykaniu karty od razu --- */
function cgDirty(){if(!CG.ready||!isHost)return;CG.dirty=true;clearTimeout(CG.t);CG.t=setTimeout(cgSave,Date.now()-CG.last>60000?3000:15000);cgChip()}
async function cgSave(){if(!CG.ready||!CG.dirty||CG.saving)return;CG.saving=true;CG.dirty=false;cgChip();
  try{const body=JSON.stringify(cgRedact(S));const r=await fetch('/api/campaigns/'+encodeURIComponent(CG.id)+'/data',{method:'PUT',headers:{'content-type':'application/json'},body,credentials:'same-origin'});
    if(r.status===401){CG.err='login';cgBox(tr('clLoginLost'),[[tr('clLogin'),loginGo]])}else if(!r.ok){CG.err=r.status===413?'big':'net';CG.dirty=true}else{CG.err='';CG.last=Date.now()}}
  catch(e){CG.err='net';CG.dirty=true}finally{CG.saving=false;cgChip();if(CG.dirty&&CG.err==='net'){clearTimeout(CG.t);CG.t=setTimeout(cgSave,30000)}}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&CG.dirty)cgSave()});
window.addEventListener('beforeunload',e=>{if(CG.id&&(CG.dirty||CG.saving)){cgSave();e.preventDefault();e.returnValue=''}});

/* --- nagłówek: kod pokoju i stan zapisu --- */
function codeChip(){const t=$('#hTitle');if(!t||!isHost)return;let c=$('#roomChip');if(!c){c=hE('button',{id:'roomChip',title:tr('clCodeT')});t.after(c);c.onclick=()=>{const b=$('#bLink');if(b)b.click()}}
  const id=peer&&peer.id;c.hidden=!id;c.textContent='🔑 '+(id||'');}
function cgChip(){if(!CG.id)return;const t=$('#hTitle');if(!t)return;let c=$('#cgChip');if(!c){c=hE('button',{id:'cgChip'});(($('#roomChip'))||t).after(c);c.onclick=()=>{if(CG.dirty||CG.err)cgSave();else location.href='/campaigns'}}
  const tm=CG.last?new Date(CG.last).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
  c.textContent=CG.saving?'☁ '+tr('clSaving'):CG.err==='big'?'⚠ '+tr('clBig'):CG.err?'⚠ '+tr('clErr'):CG.dirty?'☁ '+tr('clDirty'):'☁ '+tr('clSaved',tm);
  c.title=(CG.name?CG.name+' — ':'')+tr('clChipT');c.className=CG.err?'clErr':''}
function cgBox(msg,btns,extra){const o=$('#cgBox');if(o)o.remove();const b=hE('div',{id:'cgBox',className:'rxBox'},hE('b',{textContent:'☁ '+msg}));if(extra)b.append(hE('div',{className:'smd',textContent:extra}));
  const row=hE('div',{className:'cbBtns'});btns.forEach(([l,f])=>{const x=hE('button',{className:'primary',textContent:l});x.onclick=()=>{b.remove();f()};row.append(x)});
  const n=hE('button',{textContent:'OK'});n.onclick=()=>b.remove();row.append(n);b.append(row);document.body.append(b)}
(()=>{const s=document.createElement('style');s.textContent='#roomChip,#cgChip{margin-left:8px;padding:2px 10px;border-radius:999px;font:600 12.5px system-ui;letter-spacing:.4px}#cgChip.clErr{border-color:#a33;color:#ffb0a8}#dmWho{margin:4px 0}#dmWho a{color:var(--gold,#e0b85c)}';document.head.append(s)})();
addI18n({clAs:'Signed in as DM: {0}',clCamps:'My campaigns',clNeed:'Opening a table requires a DM account. Players join with the code or link from the DM.',clLoginCreate:'Sign in and open a table',clLogin:'Sign in',
  clLoginLost:'Your DM session has expired — sign in again to continue the table.',clRoomOwned:'Room {0} belongs to another GoblinVTT account, so it cannot be opened here.',clRoomOwnedWhy:'This usually happens after signing in a different way (e.g. Discord instead of e-mail). Create a new room code and send players the new link, or switch to the account that created this room.',clNewCode:'New room code',clSwitchAcc:'Switch account',clNewCodeDone:'New room code: {0}. Copy the room link and send it to your players.',roomOwned:'Room {0} belongs to another account',clSrd:'📦 SRD 5.2 data loaded automatically.',clNoCamp:'This campaign does not exist or belongs to another account.',
  clMissH:'{0} entries need a pack that is not loaded on this computer',clMissT:'Missing pack',clMissD:'This creature comes from a pack that is not loaded on this computer. Load the pack and reopen the campaign to restore its statistics.',
  clPacks:'Open packs',clMissI:'This item comes from a pack that is not loaded on this computer.',clLoadErr:'Could not load the campaign from the cloud.',clOffline:'No connection to the server — opened the last copy from this computer. Changes will be sent when the connection returns.',clSaving:'saving…',clSaved:'saved {0}',clDirty:'changes…',clErr:'not saved — click to retry',clBig:'campaign too big (max 32 MB)',
  clChipT:'Cloud save. Click to save now or go back to your campaigns.',clCodeT:'Room code — click to copy the link for players',prefsLater:'⚙ Your account settings were loaded — they will apply after the page reloads.'},
 {clAs:'Zalogowany jako MG: {0}',clCamps:'Moje kampanie',clNeed:'Otwarcie stołu wymaga konta MG. Gracze dołączają kodem albo linkiem od MG.',clLoginCreate:'Zaloguj się i otwórz stół',clLogin:'Zaloguj się',
  clLoginLost:'Sesja MG wygasła — zaloguj się ponownie, żeby prowadzić dalej.',clRoomOwned:'Pokój {0} należy do innego konta GoblinVTT, więc nie da się go tu otworzyć.',clRoomOwnedWhy:'Zwykle dzieje się tak po zalogowaniu w inny sposób (np. przez Discord zamiast e-maila). Utwórz nowy kod pokoju i wyślij graczom nowy link albo przełącz się na konto, które ten pokój założyło.',clNewCode:'Nowy kod pokoju',clSwitchAcc:'Przełącz konto',clNewCodeDone:'Nowy kod pokoju: {0}. Skopiuj link do pokoju i wyślij go graczom.',roomOwned:'Pokój {0} należy do innego konta',clSrd:'📦 Dane SRD 5.2 wczytały się automatycznie.',clNoCamp:'Ta kampania nie istnieje albo należy do innego konta.',
  clMissH:'{0} wpisów wymaga paczki, której nie ma na tym komputerze',clMissT:'Brak paczki',clMissD:'Ta istota pochodzi z paczki, której nie ma na tym komputerze. Wczytaj paczkę i otwórz kampanię ponownie, żeby wróciły statystyki.',
  clPacks:'Otwórz paczki',clMissI:'Ten przedmiot pochodzi z paczki, której nie ma na tym komputerze.',clLoadErr:'Nie udało się wczytać kampanii z chmury.',clOffline:'Brak połączenia z serwerem — otwieram ostatnią kopię z tego komputera. Zmiany wyślę, gdy połączenie wróci.',clSaving:'zapisuję…',clSaved:'zapisano {0}',clDirty:'zmiany…',clErr:'nie zapisano — kliknij, aby ponowić',clBig:'kampania za duża (maks. 32 MB)',
  clChipT:'Zapis w chmurze. Kliknij, aby zapisać teraz albo wrócić do kampanii.',clCodeT:'Kod pokoju — kliknij, aby skopiować link dla graczy',prefsLater:'⚙ Wczytano ustawienia z konta — zadziałają po odświeżeniu strony.'});
