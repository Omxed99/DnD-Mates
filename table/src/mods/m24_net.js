/* ================= v18: hosting — przekaźnik TURN (ICE), link z ustawieniami, test połączenia, eksport homebrew ================= */
const ICE_DEF=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}];
function iceCfg(){try{const j=JSON.parse(localStorage.getItem('dmIce')||'null');return j&&j.urls&&j.urls.length?j:null}catch(e){return null}}
function iceList(c){c=c===undefined?iceCfg():c;return c?ICE_DEF.concat([{urls:c.urls,username:c.username,credential:c.credential}]):ICE_DEF}
const b64u=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ub64=s=>decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));
function iceHash(){const c=iceCfg();return c?'&ice='+b64u(JSON.stringify(c)):''}
/* gracz: link #room=ID&ice=… — zapamiętaj przekaźnik i wyczyść identyfikator pokoju */
if(roomId&&roomId.includes('&')){const [id,...rest]=roomId.split('&');roomId=id;rest.forEach(p=>{if(p.startsWith('ice=')){try{const c=JSON.parse(ub64(p.slice(4)));if(c&&c.urls)localStorage.setItem('dmIce',JSON.stringify(c))}catch(e){}}})}
/* każdy Peer dostaje serwery ICE */
if(typeof Peer==='function'&&!Peer.__ice){const _Pr=Peer;const W=function(id,opts){if(id&&typeof id==='object'){opts=id;id=undefined}opts=Object.assign({},opts||{});opts.config=Object.assign({iceServers:iceList()},opts.config||{});return new _Pr(id,opts)};W.__ice=1;W.prototype=_Pr.prototype;try{window.Peer=W;Peer=W}catch(e){}}
/* test: czy przekaźnik daje kandydata 'relay' */
function iceTest(c){return new Promise(ok=>{let done=false,pc;const fin=r=>{if(done)return;done=true;try{pc.close()}catch(e){}ok(r)};
  try{pc=new RTCPeerConnection({iceServers:[{urls:c.urls,username:c.username,credential:c.credential}],iceTransportPolicy:'relay'})}catch(e){return ok({ok:false,why:String(e.message||e)})}
  pc.onicecandidate=e=>{if(e.candidate&&/ relay /.test(e.candidate.candidate))fin({ok:true})};pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')setTimeout(()=>fin({ok:false,why:tr('iceNoRelay')}),50)};
  pc.createDataChannel('t');pc.createOffer().then(o=>pc.setLocalDescription(o)).catch(e=>fin({ok:false,why:String(e)}));setTimeout(()=>fin({ok:false,why:tr('iceTimeout')}),8000)})}
function netOpen(){let box=$('#netBox');if(box)box.remove();box=hE('div',{id:'netBox',className:'hbModal'});document.body.append(box);const c=iceCfg()||{urls:[],username:'',credential:''};
  const card=hE('div',{className:'hbCard'});box.append(card);
  card.append(hE('div',{className:'fpHead'},hE('b',{textContent:'🌐 '+tr('netT')}),Object.assign(hE('button',{textContent:'×'}),{onclick:()=>box.remove()})));
  card.append(hE('div',{className:'smd',innerHTML:tr('netHelp')}));
  const urls=hE('textarea',{rows:3,value:(c.urls||[]).join('\n'),placeholder:'turn:relay1.expressturn.com:3478?transport=udp\nturn:relay1.expressturn.com:3478?transport=tcp\nturns:relay1.expressturn.com:443?transport=tcp'});
  const us=hE('input',{value:c.username||'',autocomplete:'off'}),pw=hE('input',{type:'password',value:c.credential||'',autocomplete:'new-password'});
  const F=(l,i)=>hE('label',{className:'hbF'},hE('span',{textContent:l}),i);card.append(F(tr('netUrls'),urls),hE('div',{className:'hbGrid'},F(tr('netUser'),us),F(tr('netPass'),pw)));
  const res=hE('div',{className:'smd netRes'});card.append(res);
  const read=()=>({urls:urls.value.split(/[\n,]+/).map(s=>s.trim()).filter(s=>/^turns?:/.test(s)),username:us.value.trim(),credential:pw.value});
  const test=hE('button',{textContent:'🔌 '+tr('netTest')});test.onclick=async()=>{const v=read();if(!v.urls.length){res.textContent=tr('netNoUrl');return}res.textContent='⏳ '+tr('netTesting');const r=await iceTest(v);res.innerHTML=r.ok?'✅ '+esc(tr('netOk')):'❌ '+esc(tr('netBad'))+' <small>'+esc(r.why||'')+'</small>'};
  const save=hE('button',{className:'primary',textContent:'💾 '+tr('hbSave')});save.onclick=()=>{const v=read();try{if(v.urls.length)localStorage.setItem('dmIce',JSON.stringify(v));else localStorage.removeItem('dmIce')}catch(e){}res.innerHTML='✅ '+esc(tr('netSaved'));netBtn()};
  const clr=hE('button',{textContent:'🧹 '+tr('netClear')});clr.onclick=()=>{try{localStorage.removeItem('dmIce')}catch(e){}urls.value='';us.value='';pw.value='';res.textContent=tr('netSaved');netBtn()};
  card.append(hE('div',{className:'hbBtns'},clr,test,save));
  card.append(hE('div',{className:'smd',innerHTML:`${esc(tr('netNow'))}: <b>${iceCfg()?'✅ '+esc(tr('netOn')):'— '+esc(tr('netOff'))}</b> · ${location.protocol==='file:'?'⚠ '+esc(tr('netFile')):'🌍 '+esc(location.host)}`}))}
function netBtn(){const b=$('#bNet');if(b)b.textContent=(iceCfg()?'🌐✅ ':'🌐 ')+tr('netB')}
/* eksport homebrew jako paczka (np. przy przenosinach na hosting) */
const _hbo24=hbOpen;hbOpen=function(){_hbo24();setTimeout(()=>{const h=$('#hbBox .fpHead');if(!h||h.querySelector('.hbExp'))return;const b=hE('button',{className:'hbExp',textContent:'💾 '+tr('hbExport')});
  b.onclick=async()=>{const p=await hbGet();if(!p){say(tr('stNone'),'sys');return}const o={format:'dndmates-pack',version:1,name:'Homebrew',spells:p.spells,monsters:p.monsters,items:p.items,feats:p.feats||[],species:p.species||[]};
    const a=hE('a',{href:URL.createObjectURL(new Blob([JSON.stringify(o,null,1)],{type:'application/json'})),download:'homebrew-pack.json'});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)};h.insertBefore(b,h.lastChild)},300)};
setTimeout(()=>{const ht=$('#hdrTools .host-only');if(ht&&!$('#bNet')){const b=hE('button',{id:'bNet'});b.onclick=netOpen;ht.append(b);netBtn()}},0);
addI18n({netB:'Connection',netT:'Connection & relay (TURN)',netHelp:'Players on mobile data, corporate or university networks often cannot connect directly to the DM. A <b>TURN relay</b> fixes that. Free option: create an account at <b>expressturn.com</b> (or <b>metered.ca → Open Relay</b>), copy the TURN addresses, username and password here, click <i>Test</i>, then <i>Save</i>. Then <b>copy the room link again</b> — the new link carries the relay settings to players. The game data is tiny, so free limits are plenty.',
  netUrls:'TURN addresses (one per line)',netUser:'Username',netPass:'Password',netTest:'Test',netTesting:'testing the relay…',netOk:'The relay works.',netBad:'The relay did not answer.',netNoUrl:'Enter at least one turn: address.',netSaved:'Saved. Refresh the page, then copy the room link again for players.',netClear:'Remove',netNow:'Now',netOn:'relay enabled',netOff:'direct connections only',netFile:'opened from a local file',iceNoRelay:'no relay candidate (wrong password or address?)',iceTimeout:'no answer within 8 s',hbExport:'Export pack'},
 {netB:'Połączenie',netT:'Połączenie i przekaźnik (TURN)',netHelp:'Gracze z internetu komórkowego, sieci firmowej czy akademika często nie mogą połączyć się z DM-em bezpośrednio. Rozwiązuje to <b>przekaźnik TURN</b>. Darmowa opcja: załóż konto na <b>expressturn.com</b> (albo <b>metered.ca → Open Relay</b>), skopiuj tutaj adresy TURN, nazwę użytkownika i hasło, kliknij <i>Testuj</i>, potem <i>Zapisz</i>. Następnie <b>skopiuj link do pokoju jeszcze raz</b> — nowy link przekazuje graczom ustawienia przekaźnika. Dane gry są malutkie, więc darmowe limity w zupełności wystarczą.',
  netUrls:'Adresy TURN (jeden na linię)',netUser:'Nazwa użytkownika',netPass:'Hasło',netTest:'Testuj',netTesting:'sprawdzam przekaźnik…',netOk:'Przekaźnik działa.',netBad:'Przekaźnik nie odpowiedział.',netNoUrl:'Wpisz co najmniej jeden adres turn:.',netSaved:'Zapisano. Odśwież stronę i skopiuj graczom link do pokoju jeszcze raz.',netClear:'Usuń',netNow:'Teraz',netOn:'przekaźnik włączony',netOff:'tylko połączenia bezpośrednie',netFile:'otwarte z pliku lokalnego',iceNoRelay:'brak kandydata relay (złe hasło lub adres?)',iceTimeout:'brak odpowiedzi w 8 s',hbExport:'Eksportuj paczkę'});
