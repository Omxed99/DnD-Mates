/* ================= v20d: ruch po drodze (A*), podgląd trasy, pułapki i lawa, drzwi zamknięte/sekretne, automatyczna osłona ================= */
const hzs=()=>S.hazards||(S.hazards=[]);
/* --- indeks ścian po kratkach --- */
let PFX={sig:'',b:null};
function pfIndex(){const segs=moveSegs(),sig=segs.length+':'+segs.map(s=>(s.id||'')+(s.open?1:0)).join(',')+':'+S.grid+':'+S.w;if(PFX.sig===sig)return PFX;
  const g=S.grid,b=new Map();segs.forEach(s=>{const x0=Math.floor((Math.min(s.x1,s.x2)-1)/g),x1=Math.floor((Math.max(s.x1,s.x2)+1)/g),y0=Math.floor((Math.min(s.y1,s.y2)-1)/g),y1=Math.floor((Math.max(s.y1,s.y2)+1)/g);
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const k=x+','+y;if(!b.has(k))b.set(k,[]);b.get(k).push(s)}});PFX={sig,b};return PFX}
function pfBlocked(ax,ay,bx,by){const g=S.grid,p0={x:ax*g+g/2,y:ay*g+g/2},p1={x:bx*g+g/2,y:by*g+g/2},ix=pfIndex().b,seen=new Set();
  for(const k of[ax+','+ay,bx+','+by,ax+','+by,bx+','+ay]){const l=ix.get(k);if(!l)continue;for(const s of l){if(seen.has(s))continue;seen.add(s);if(segX(p0,p1,{x:s.x1,y:s.y1},{x:s.x2,y:s.y2}))return true}}return false}
const pfDiff=(x,y)=>difficultAt(x*S.grid+S.grid/2,y*S.grid+S.grid/2);
/* A*: koszt 5 ft za kratkę (także po skosie), 10 ft w trudnym terenie */
function pfPath(sx,sy,tx,ty,maxN){const W=Math.ceil(S.w/S.grid),H=Math.ceil(S.h/S.grid);if(tx<0||ty<0||tx>=W||ty>=H)return null;if(sx===tx&&sy===ty)return{pts:[[sx,sy]],cost:0};
  const N=W*H,gS=new Float64Array(N).fill(Infinity),from=new Int32Array(N).fill(-1),closed=new Uint8Array(N),id=(x,y)=>y*W+x,h=(x,y)=>Math.max(Math.abs(x-tx),Math.abs(y-ty))*5;
  const heap=[];const push=(f,i)=>{heap.push([f,i]);let k=heap.length-1;while(k){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return top};
  const s0=id(sx,sy);gS[s0]=0;push(h(sx,sy),s0);let n=0;
  while(heap.length){const[,cur]=pop();if(closed[cur])continue;closed[cur]=1;if(++n>(maxN||20000))break;const cx=cur%W,cy=(cur-cx)/W;if(cx===tx&&cy===ty)break;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const ni=id(nx,ny);if(closed[ni])continue;
      if(pfBlocked(cx,cy,nx,ny))continue;if(dx&&dy&&(pfBlocked(cx,cy,nx,cy)||pfBlocked(cx,cy,cx,ny)))continue;
      const ng=gS[cur]+(pfDiff(nx,ny)?10:5)+(dx&&dy?.01:0);if(ng<gS[ni]){gS[ni]=ng;from[ni]=cur;push(ng+h(nx,ny),ni)}}}
  const t=id(tx,ty);if(!isFinite(gS[t]))return null;const pts=[];for(let k=t;k>=0;k=from[k])pts.unshift([k%W,Math.floor(k/W)]);return{pts,cost:Math.round(gS[t])}}
const pfNeed=t=>t&&t.sheet!==undefined&&(moveSegs().length||terr().length);
/* --- wysyłanie ruchu: trasa po kratkach --- */
const _send29=send;
send=function(a){
  if(a&&a.k==='move'&&!a.forced&&!a.path&&!(isHost&&altHeld)){const t=tokById(a.id);if(pfNeed(t)){const g=S.grid,sx=Math.round(t.x/g),sy=Math.round(t.y/g),tx=Math.round(a.x/g),ty=Math.round(a.y/g);
    if(sx!==tx||sy!==ty){const p=pfPath(sx,sy,tx,ty,0,tokCells(t));if(!p){say(tr('blockedMove'),'sys');render();return}a=Object.assign({},a,{path:p.pts,cost:p.cost})}}}
  if(a&&a.k==='wall'&&a.op==='upd'&&a.p&&'open' in a.p&&!isHost){const w=walls().find(w=>w.id===a.id);if(w&&w.locked&&a.p.open){say(tr('doorLocked'),'sys');return}}
  _send29(a)};
{const _mc=moveCost;moveCost=function(t,a){if(a.cost==null)return _mc(t,a);const c=S.combat;if(!c||!c.started||!t.sheet||!t.sheet.econ)return;const cur=c.l[c.t];if(!cur||cur.id!==t.id)return;
  t.sheet.econ.mv=(t.sheet.econ.mv||0)-a.cost;if(isHost&&t.sheet.econ.mv<0&&!t.sheet.econ.warned){t.sheet.econ.warned=1;setTimeout(()=>send({k:'sys',text:tr('overMove',t.name)}),0)}}}
/* --- podgląd trasy podczas przeciągania --- */
let pfLast='';
document.addEventListener('pointermove',e=>{const el=document.querySelector('.tok.drag');if(!el){pfClear();return}const t=tokById(el.id.slice(1));if(!t||!pfNeed(t)&&!(S.combat&&S.combat.started)){pfClear();return}
  const g=S.grid,tx=Math.max(0,Math.round((parseFloat(el.style.left)-3)/g)),ty=Math.max(0,Math.round((parseFloat(el.style.top)-3)/g)),sx=Math.round(t.x/g),sy=Math.round(t.y/g),k=tx+','+ty;if(k===pfLast)return;pfLast=k;
  const p=pfNeed(t)?pfPath(sx,sy,tx,ty,6000,tokCells(t)):{pts:[[sx,sy],[tx,ty]],cost:gridFt(tx-sx,ty-sy)};pfShow(t,p,tx,ty)},true);
document.addEventListener('pointerup',()=>setTimeout(pfClear,30),true);
function pfShow(t,p,tx,ty){const m=$('#map');if(!m)return;let s=$('#pathSvg');if(!s){s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.id='pathSvg';m.append(s)}
  s.setAttribute('width',S.w);s.setAttribute('height',S.h);s.style.cssText=`position:absolute;left:0;top:0;width:${S.w}px;height:${S.h}px;pointer-events:none;z-index:9`;const g=S.grid;
  if(!p){s.innerHTML=`<circle cx="${tx*g+g/2}" cy="${ty*g+g/2}" r="${g*.3}" fill="none" stroke="#ff5a5a" stroke-width="4"/><line x1="${tx*g+g*.3}" y1="${ty*g+g*.3}" x2="${tx*g+g*.7}" y2="${ty*g+g*.7}" stroke="#ff5a5a" stroke-width="4"/>`;return}
  const left=S.combat&&S.combat.started&&t.sheet&&t.sheet.econ?Math.round(t.sheet.econ.mv||0):null,over=left!=null&&p.cost>left,col=over?'#ff6a5a':'#ffd24a';
  const pts=p.pts.map(([x,y])=>`${x*g+g/2},${y*g+g/2}`).join(' '),[ex,ey]=p.pts[p.pts.length-1];
  s.innerHTML=`<polyline points="${pts}" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="${g*.16}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="${g*.08}" stroke-dasharray="${g*.18} ${g*.14}" stroke-linecap="round" stroke-linejoin="round"/>`+
    p.pts.slice(1).map(([x,y])=>pfDiff(x,y)?`<circle cx="${x*g+g/2}" cy="${y*g+g/2}" r="${g*.1}" fill="#c98a3a"/>`:'').join('')+
    `<g transform="translate(${ex*g+g/2},${ey*g-g*.15})"><rect x="-${g*.62}" y="-${g*.26}" width="${g*1.24}" height="${g*.44}" rx="${g*.12}" fill="rgba(20,22,31,.9)" stroke="${col}"/><text text-anchor="middle" y="${g*.07}" font-size="${g*.28}" font-weight="700" fill="${col}">${p.cost} ft${left!=null?' / '+Math.max(0,left):''}</text></g>`}
function pfClear(){pfLast='';const s=$('#pathSvg');if(s)s.innerHTML=''}
/* animacja ruchu po trasie */
{const _ma=moveAnim;moveAnim=function(a,from){if(!a.path||a.path.length<2)return _ma(a,from);const el=$('#t'+a.id),t=tokById(a.id);if(!el||!t)return;const g=S.grid;
  const pts=a.path.map(([x,y])=>({x:x*g,y:y*g}));if(Math.hypot(from.x-pts[0].x,from.y-pts[0].y)>g*.6)pts[0]={x:from.x,y:from.y};
  const n=pts.length-1,step=Math.max(70,Math.min(150,1000/n)),dur=step*n+40,kf=[];
  pts.forEach((p,i)=>{if(i){const q=pts[i-1];kf.push({translate:`${(q.x+p.x)/2-t.x}px ${(q.y+p.y)/2-t.y-g*.12}px`,scale:'1.07',offset:(i-.5)/n})}kf.push({translate:`${p.x-t.x}px ${p.y-t.y}px`,scale:'1',offset:i/n})});
  el.animate(kf,{duration:dur,easing:'linear'});const half=g/2;pts.forEach((p,i)=>setTimeout(()=>{for(let k=0;k<2;k++)P({x:p.x+half+R(-g*.25,g*.25),y:p.y+g*.85,vx:R(-30,30),vy:R(-25,-5),life:.7,max:.7,sz:R(4,8),grow:1.2,t:'smoke',add:0,col:'#8a7c66',a:.8})},i*step))}}
/* --- pułapki, lawa, wykrywanie (u DM-a) --- */
const _ap29=apply;
apply=function(a){let prev=null;if(a.k==='move'){const t=tokById(a.id);if(t)prev={x:t.x,y:t.y}}
  _ap29(a);
  if(a.k==='hz'){S.hazards=a.list||[];if(isHost)save();mapDraw()}
  if(a.k==='move'&&isHost&&prev)try{hzMove(a,prev)}catch(e){console.error(e)}};
function hzCells(a,prev){const g=S.grid;if(a.path)return a.path.slice(1).map(([x,y])=>x+','+y);const sx=Math.round(prev.x/g),sy=Math.round(prev.y/g),tx=Math.round(a.x/g),ty=Math.round(a.y/g),n=Math.max(Math.abs(tx-sx),Math.abs(ty-sy)),o=[];
  for(let i=1;i<=n;i++)o.push(Math.round(sx+(tx-sx)*i/n)+','+Math.round(sy+(ty-sy)*i/n));return o}
function hzMove(a,prev){const t=tokById(a.id);if(!t||!t.sheet||!hzs().length)return;const cells=hzCells(a,prev),g=S.grid;let ch=false;
  /* bierna percepcja: postacie graczy zauważają ukryte pułapki w promieniu 10 ft */
  if(isPc(t)){const pp=10+((typeof skillOf==='function'?skillOf(t,'perception'):0)||0),cx=Math.round(t.x/g),cy=Math.round(t.y/g);
    hzs().forEach(h=>{if(h.k!=='trap'||!h.hid||h.off)return;const[x,y]=h.cells[0].split(',').map(Number);if(Math.max(Math.abs(x-cx),Math.abs(y-cy))<=2&&pp>=h.dc){h.hid=0;ch=true;send({k:'sys',text:tr('trapSpot',t.name,tr(h.n)||h.n)})}})}
  for(const k of cells){const h=hzs().find(h=>!h.off&&h.cells.includes(k));if(!h)continue;
    if(h.k==='lava'){const dmg=rollExprs([h.d||'4d10']);send({k:'atk',aid:t.id,an:tr('lavaN'),wn:'🔥 '+tr('lavaN'),res:[{id:t.id,t:'z',parts:[[dmg,'fire']]}],dice:[],total:dmg,who:'zone'});break}
    if(h.k==='trap'){h.hid=0;h.off=1;ch=true;const r=h.sv?rollSaveFor(t,h.sv,h.dc):{pass:false,r:0,m:0,mode:'n'};let parts=[];if(h.d){const tot=rollExprs([h.d]);const amt=r.pass?Math.floor(tot/2):tot;if(amt)parts=[[amt,h.t||'piercing']]}
      send({k:'sys',text:tr('trapHit',t.name,tr(h.n)||h.n)});
      send({k:'atk',aid:t.id,an:tr(h.n)||h.n,wn:'⚠ '+(tr(h.n)||h.n),res:[{id:t.id,t:'s',r:r.r,m:r.m,mode:r.mode,dc:h.dc,pass:r.pass,out:r.pass?'pass':'fail',parts}],dice:[],total:parts.reduce((s,p)=>s+p[0],0),dc:h.dc,ab:h.sv,who:'zone'});
      if(h.fx&&!r.pass)try{addFx(t.id,{c:h.fx,esc:{dc:h.dc,ab:'str'}})}catch(e){}
      break}}
  if(ch)send({k:'hz',list:hzs()})}
{const _ra29=redactAct;redactAct=function(a){if(a&&a.k==='hz')return Object.assign({},a,{list:(a.list||[]).filter(h=>!h.hid)});return _ra29(a)}}
/* --- znaczniki pułapek, drzwi zamknięte i sekretne --- */
{const _md=mapDraw;mapDraw=function(){_md();const m=$('#map');if(!m)return;m.querySelectorAll('.hzB').forEach(e=>e.remove());const g=S.grid;
  hzs().forEach(h=>{if(h.k!=='trap')return;if(!isHost&&h.hid)return;const[x,y]=h.cells[0].split(',').map(Number),b=document.createElement('button');b.className='hzB'+(h.hid?' hid':'')+(h.off?' off':'');b.textContent=h.off?'✖':'⚠';
    b.style.left=(x*g+g/2)+'px';b.style.top=(y*g+g/2)+'px';b.title=`${tr(h.n)||h.n}${h.sv?` · ${tr('saveLabel')} ${h.sv.toUpperCase()} DC ${h.dc}`:''}${h.d?` · ${h.d} ${dmgName(h.t)}`:''}${h.hid?' · '+tr('trapHidden'):''}`;
    if(isHost)b.onclick=e=>{e.stopPropagation();const i=prompt(tr('trapMenu'),'');if(i==='1'){h.hid=h.hid?0:1}else if(i==='2'){h.off=h.off?0:1}else if(i==='3'){S.hazards=hzs().filter(x=>x!==h)}else return;send({k:'hz',list:hzs()})};m.append(b)});
  m.querySelectorAll('.doorB').forEach(b=>{const x=parseFloat(b.style.left),y=parseFloat(b.style.top),w=walls().find(w=>w.type==='door'&&Math.abs((w.x1+w.x2)/2-x)<1&&Math.abs((w.y1+w.y2)/2-y)<1);if(!w)return;
    if(w.secret&&!isHost&&!w.found){b.remove();return}if(w.locked&&!w.open)b.textContent='🔐';if(w.secret&&isHost){b.classList.add('secret');b.title=tr('doorSecretT')}
    if(isHost&&(w.locked||w.secret))b.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();const i=prompt(tr('doorMenu'),'');if(i==='1')send({k:'wall',op:'upd',id:w.id,p:{locked:w.locked?0:1}});else if(i==='2')send({k:'wall',op:'upd',id:w.id,p:{found:w.found?0:1}})}})}}
/* --- automatyczna osłona z obiektów i stworzeń na linii strzału --- */
function autoCover(att,tgt){if(!att||!tgt||att===tgt)return'';const g=S.grid,a=tokenCenter(att),b=tokenCenter(tgt),d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d/(g/4));let best='',why='';
  const ac=Math.round(att.x/g)+','+Math.round(att.y/g),tc=Math.round(tgt.x/g)+','+Math.round(tgt.y/g),seen=new Set();
  for(let i=1;i<n;i++){const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n,cx=Math.floor(x/g),cy=Math.floor(y/g),k=cx+','+cy;if(k===ac||k===tc||seen.has(k))continue;seen.add(k);
    /* tylko kratki przylegające do celu dają osłonę z obiektów (bliżej strzelca — strzela się ponad) */
    const near=Math.max(Math.abs(cx-Math.round(tgt.x/g)),Math.abs(cy-Math.round(tgt.y/g)))<=1;
    const o=(S.mobj||[]).find(o=>o.x===cx&&o.y===cy);if(o&&near){if(o.cov==='tq'){best='tq';why=tr('mo_'+o.t)}else if(!best){best='half';why=tr('mo_'+o.t)}}
    if(!best){const c=S.tokens.find(t=>t!==att&&t!==tgt&&t.sheet&&!(t.sheet.death&&t.sheet.death.dead)&&Math.round(t.x/g)===cx&&Math.round(t.y/g)===cy);if(c){best='half';why=c.name}}}
  return best?{k:best,why}:''}
function autoCoverSet(att,tgt){if(!tgt||!tgt.sheet)return;const cur=fxOf(tgt).find(f=>f.cov);if(cur&&!cur.autoCov)return;const r=autoCover(att,tgt),k=r?r.k:'';if((cur?cur.cov:'')===k)return;
  const fx=fxOf(tgt).filter(f=>!f.cov);if(k){const c=COVER[k];fx.push({id:uid(),c:'custom',n:c.n,cov:k,ac:c.ac,svFix:{dex:c.dx},autoCov:1});say(tr('autoCov',tgt.name,k==='half'?'½':'¾',r.why),'sys')}send({k:'sp',id:tgt.id,p:{fx}})}
{const _sp=strikePick;strikePick=function(t){_sp(t);try{if(K&&K.att&&K.opt&&!['grapple','shove'].includes(K.opt.kind))(K.tg||[]).forEach(id=>autoCoverSet(K.att,tokById(id)))}catch(e){}}}
{const _at=addTarget;addTarget=function(t){_at(t);try{if(castSpell&&selected&&cast&&cast.targets&&cast.targets.includes(t.id)&&(castSpell.attack||castSpell.save==='dex'))autoCoverSet(selected,t)}catch(e){}}}
addI18n({doorLocked:'🔐 This door is locked — the DM has to open it (key, Thieves\' Tools, Knock…).',doorSecretT:'Secret door — players do not see it. Right-click: 1 lock/unlock, 2 mark as found.',doorMenu:'1 = lock / unlock · 2 = found by players (show) / hide',
  trapSpot:'👁 {0} notices a trap: {1}!',trapHit:'⚠ {0} triggers a trap: {1}!',trapHidden:'hidden',trapMenu:'Trap: 1 = show / hide for players · 2 = disarm / arm · 3 = delete',lavaN:'Lava',autoCov:'🧱 Auto cover: {0} has {1} cover ({2}).'},
 {doorLocked:'🔐 Te drzwi są zamknięte na klucz — musi je otworzyć DM (klucz, narzędzia złodziejskie, Knock…).',doorSecretT:'Sekretne drzwi — gracze ich nie widzą. Prawy klik: 1 zamknij/otwórz zamek, 2 oznacz jako odkryte.',doorMenu:'1 = zamek zamknij / otwórz · 2 = odkryte przez graczy (pokaż) / ukryj',
  trapSpot:'👁 {0} zauważa pułapkę: {1}!',trapHit:'⚠ {0} uruchamia pułapkę: {1}!',trapHidden:'ukryta',trapMenu:'Pułapka: 1 = pokaż / ukryj graczom · 2 = rozbrój / uzbrój · 3 = usuń',lavaN:'Lawa',autoCov:'🧱 Auto-osłona: {0} ma osłonę {1} ({2}).'});
