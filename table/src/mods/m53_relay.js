/* ================= m53: połączenie przez serwer pokoi (WebSocket) zamiast PeerJS, gdy gra stoi na własnym serwerze =================
   Ten sam interfejs co PeerJS (new Peer(id), on('open'|'connection'|'error'|'disconnected'), connect(), conn.on/send/close),
   więc reszta gry nic nie wie o zmianie. Gdy serwera nie ma (np. GitHub Pages) — zostaje PeerJS. */
/* Cloudflare przyjmuje przez WebSocket najwyżej 1 MiB w jednej wiadomości; JSON w JSON-ie może urosnąć przez znaki ucieczki — stąd zapas */
const RELAY_CHUNK=256*1024;
function relayUrlGuess(){try{const m=document.querySelector('meta[name="dm-relay"]');if(m&&m.content)return m.content.replace(/\/$/,'');
  if(window.DM_RELAY)return String(window.DM_RELAY).replace(/\/$/,'')}catch(e){}return''}
class RelayEm{constructor(){this._h={}}on(e,f){(this._h[e]=this._h[e]||[]).push(f);return this}_emit(e,...a){(this._h[e]||[]).forEach(f=>{try{f(...a)}catch(x){console.error(x)}})}}
class RelayConn extends RelayEm{
  constructor(peer,pid,ws){super();this.peer=pid;this.open=false;this._p=peer;this._ws=ws;this._parts={}}
  send(d){const s=JSON.stringify(d);if(s.length<=RELAY_CHUNK)return this._raw(s);const id=Math.random().toString(36).slice(2),n=Math.ceil(s.length/RELAY_CHUNK);
    for(let i=0;i<n;i++)this._raw(null,{id,i,n,s:s.slice(i*RELAY_CHUNK,(i+1)*RELAY_CHUNK)})}
  _raw(s,c){const ws=this._ws||this._p._ws;if(!ws||ws.readyState!==1)return;const o=c?{t:'msg',c}:{t:'msg',d:s};if(this._p._host)o.pid=this.peer;try{ws.send(JSON.stringify(o))}catch(e){}}
  _in(m){if(m.c){const c=m.c,b=this._parts[c.id]||(this._parts[c.id]=[]);b[c.i]=c.s;if(b.filter(x=>x!=null).length<c.n)return;delete this._parts[c.id];m={d:b.join('')}}
    let d;try{d=JSON.parse(m.d)}catch(e){return}this._emit('data',d)}
  close(){if(!this.open)return;this.open=false;if(this._p._host){try{this._p._ws.send(JSON.stringify({t:'kick',pid:this.peer}))}catch(e){}}else{try{this._ws.close(1000)}catch(e){}}this._emit('close')}
}
class RelayPeer extends RelayEm{
  constructor(id){super();this.id=id||('p'+Math.random().toString(36).slice(2,10));this.open=false;this.destroyed=false;this.disconnected=false;this._host=!!id;this._conns={};
    if(this._host)this._dialHost();else setTimeout(()=>{this.open=true;this._emit('open',this.id)},0)}
  _url(room,role){return`${RELAY}/room/${encodeURIComponent(room)}?role=${role}&pid=${encodeURIComponent(this.id)}`}
  _dialHost(){let ws;try{ws=new WebSocket(this._url(this.id,'host'))}catch(e){return this._emit('error',{type:'network'})}this._ws=ws;
    ws.onmessage=ev=>{let m;try{m=JSON.parse(ev.data)}catch(e){return}
      if(m.t==='ready'){const first=!this.open;this.open=true;this.disconnected=false;if(first)this._emit('open',this.id)}
      else if(m.t==='join'){const old=this._conns[m.pid];if(old&&old.open){old.open=false;old._emit('close')}const c=new RelayConn(this,m.pid,null);this._conns[m.pid]=c;this._emit('connection',c);setTimeout(()=>{c.open=true;c._emit('open')},0)}
      else if(m.t==='leave'){const c=this._conns[m.pid];if(c&&c.open){c.open=false;c._emit('close')}delete this._conns[m.pid]}
      else if(m.t==='msg'){const c=this._conns[m.pid];if(c)c._in(m)}};
    ws.onclose=ev=>{if(this.destroyed||ws!==this._ws)return;if(ev.code===4001)return;this.disconnected=true;Object.values(this._conns).forEach(c=>{if(c.open){c.open=false;c._emit('close')}});this._conns={};this._emit('disconnected')};
    ws.onerror=()=>{}}
  reconnect(){if(this.destroyed)return;if(this._host){if(!this._ws||this._ws.readyState>1)this._dialHost()}else{this.disconnected=false}}
  destroy(){this.destroyed=true;try{this._ws&&this._ws.close(1000)}catch(e){}Object.values(this._conns).forEach(c=>{try{c._ws&&c._ws.close(1000)}catch(e){}})}
  connect(room){let ws;const c=new RelayConn(this,room,null);try{ws=new WebSocket(this._url(room,'peer'))}catch(e){setTimeout(()=>this._emit('error',{type:'network'}),0);return c}c._ws=ws;
    ws.onmessage=ev=>{let m;try{m=JSON.parse(ev.data)}catch(e){return}
      if(m.t==='open'){c.open=true;c._emit('open')}
      else if(m.t==='err'){this._emit('error',{type:m.type||'peer-unavailable',max:m.max});if(m.type==='room-full')try{status('roomFull',m.max)}catch(e){}}
      else if(m.t==='hostgone'){if(c.open){c.open=false;c._emit('close')}try{ws.close(1000)}catch(e){}}
      else if(m.t==='msg')c._in(m)};
    ws.onclose=()=>{if(c.open){c.open=false;c._emit('close')}};ws.onerror=()=>{};
    /* podtrzymanie (proxy potrafią zrywać ciche połączenia) */
    const iv=setInterval(()=>{if(ws.readyState!==1)return clearInterval(iv);try{ws.send('{"t":"ping"}')}catch(e){}},25000);
    return c}
}
let RELAY=relayUrlGuess();
function relayInstall(){if(!RELAY)return false;window.Peer=RelayPeer;try{Peer=RelayPeer}catch(e){}document.documentElement.dataset.net='relay';return true}
if(!relayInstall()&&/^https?:$/.test(location.protocol)&&!/github\.io$|^localhost$|^127\./.test(location.hostname)){
  /* ta sama domena ma serwer pokoi? (Cloudflare Worker odpowiada na /health) */
  const ctl=new AbortController();setTimeout(()=>ctl.abort(),1500);
  fetch('/health',{cache:'no-store',signal:ctl.signal}).then(r=>r.ok?r.text():'').then(t=>{if(t.trim()==='ok'){RELAY=(location.protocol==='https:'?'wss://':'ws://')+location.host;relayInstall()}}).catch(()=>{})}
addI18n({roomFull:'This room is full ({0} players).'},{roomFull:'Pokój jest pełny ({0} graczy).'});
