/* ---------- Połączenie (PeerJS) ---------- */
function startHost(){
  isHost=true;let id;try{id=localStorage.getItem('vttid')}catch(e){}
  id=id||'stol-'+uid();try{localStorage.setItem('vttid',id)}catch(e){}
  peer=new Peer(id);
  peer.on('open',id=>{
    const link=location.href.split('#')[0]+'#room='+id+iceHash();
    $('#bLink').onclick=()=>navigator.clipboard.writeText(link).then(()=>status('linkCopied'));
    status('youAreDm');
  });
  peer.on('connection',c=>{
    c.on('open',()=>{conns.push(c);c.send({t:'state',s:redactState()});send({k:'sys',key:'joined'})});
    c.on('data',d=>{if(d.t==='hello'){c.__name=String(d.name||'').slice(0,40);return}if(d.t==='act'){if(d.a&&(d.a.k==='music'||d.a.k==='amb'))return;apply(d.a);if(!(d.a.k==='ruler'&&S.settings.rulerVisible!=='all')){const o=redactAct(d.a);if(o)bc({t:'act',a:o},c)}}});
    c.on('close',()=>conns=conns.filter(x=>x!==c));
  });
  peer.on('error',e=>{if(e.type==='unavailable-id'){try{localStorage.removeItem('vttid')}catch(x){}startHost()}else status('connErr',e.type)});
}
function startJoin(){
  document.body.classList.add('isPlayer');
  document.querySelectorAll('.host-only').forEach(e=>e.style.display='none');
  $('#bLink').style.display='none';
  peer=new Peer();
  peer.on('open',()=>{
    hostConn=peer.connect(roomId,{reliable:true});
    hostConn.on('open',()=>{status('connected');hostConn.send({t:'hello',name:me})});
    hostConn.on('data',d=>{if(d.t==='state'){S=d.s;selected=null;render()}else if(d.t==='act')apply(d.a)});
    hostConn.on('close',()=>status('dmLeft'));
  });
  peer.on('error',e=>e.type==='peer-unavailable'?status('noRoom'):status('err',e.type));
}

