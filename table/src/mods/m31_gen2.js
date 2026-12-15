/* ================= v22: kreator map — mądrzejsze generatory (loch z komnatami, jaskinia z rzeką i przepaścią, plener z klifami, budynki z rozkładem) ================= */
(()=>{
const pick=mgPick,shuf=mgShuffle;
const inR=(r,x,y)=>r.cells.has(x+','+y);
function roomCells(G,r){return[...r.cells].map(k=>k.split(',').map(Number))}
/* kratki pokoju przy ścianie (sąsiad pełny lub cienka ściana), bez kratek przy drzwiach */
function wallCells(G,r){const out=[];roomCells(G,r).forEach(([x,y])=>{const nb=[[0,-1,'h',x,y],[0,1,'h',x,y+1],[-1,0,'v',x,y],[1,0,'v',x+1,y]];let wall=false,door=false;
  nb.forEach(([dx,dy,d,ex,ey])=>{const e=G.e[d+':'+ex+','+ey];if(e==='door'||e==='locked'||e==='secret')door=true;else if(mgSolid(G,x+dx,y+dy)||e==='wall'||!inR(r,x+dx,y+dy))wall=true});
  if(wall&&!door&&!G.o.some(o=>o.x===x&&o.y===y))out.push([x,y])});return out}
const freeIn=(G,r)=>roomCells(G,r).filter(([x,y])=>!G.o.some(o=>o.x===x&&o.y===y)&&!MM[mgGet(G,x,y)].s);
function along(G,r,t,n,rng,side){let c=wallCells(G,r);if(side==='top')c=c.filter(([x,y])=>y===r.y);if(side==='bottom')c=c.filter(([x,y])=>y===r.y+r.h-1);shuf(rng,c).slice(0,n).forEach(([x,y])=>mgObj(G,t,x,y))}
/* ----- kształty sal ----- */
function carveRoom(G,r,mat){const cells=new Set();const put=(x,y)=>{if(x>0&&y>0&&x<G.w-1&&y<G.h-1){mgSet(G,x,y,mat);cells.add(x+','+y)}};
  if(r.sh==='circle'){const cx=r.x+r.w/2,cy=r.y+r.h/2,R=Math.min(r.w,r.h)/2;for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)if(Math.hypot(x+.5-cx,y+.5-cy)<=R+.15)put(x,y)}
  else if(r.sh==='oct'){const c=Math.max(1,Math.floor(Math.min(r.w,r.h)/3));for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){const dx=Math.min(x-r.x,r.x+r.w-1-x),dy=Math.min(y-r.y,r.y+r.h-1-y);if(dx+dy>=c)put(x,y)}}
  else if(r.sh==='cross'){const tw=Math.max(2,Math.floor(r.w/3)),th=Math.max(2,Math.floor(r.h/3));for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){const inX=x>=r.x+tw&&x<r.x+r.w-tw,inY=y>=r.y+th&&y<r.y+r.h-th;if(inX||inY)put(x,y)}}
  else for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)put(x,y);
  r.cells=cells;r.cx=Math.floor(r.x+r.w/2);r.cy=Math.floor(r.y+r.h/2);return r}
/* korytarz: kopanie w kształcie L, oznaczamy kratki korytarza */
function dig(G,a,b,wd,rng,corr){const pts=[];let x=a[0],y=a[1];const hx=rng()<.5;const go=(tx,ty)=>{while(x!==tx||y!==ty){if(x!==tx)x+=Math.sign(tx-x);else y+=Math.sign(ty-y);pts.push([x,y])}};if(hx){go(b[0],y);go(b[0],b[1])}else{go(x,b[1]);go(b[0],b[1])}
  pts.forEach(([px,py])=>{for(let k=0;k<wd;k++){const qx=px+(hx?0:k),qy=py+(hx?k:0);if(mgSolid(G,qx,qy)&&qx>0&&qy>0&&qx<G.w-1&&qy<G.h-1){mgSet(G,qx,qy,'stone');corr.add(qx+','+qy)}}})}
/* drzwi tam, gdzie wąski korytarz wchodzi do sali */
function placeDoors(G,rooms,corr,rng){const room=(x,y)=>rooms.find(r=>inR(r,x,y));const seen=new Set();
  corr.forEach(k=>{const[x,y]=k.split(',').map(Number);[[1,0,'v',x+1,y],[-1,0,'v',x,y],[0,1,'h',x,y+1],[0,-1,'h',x,y]].forEach(([dx,dy,d,ex,ey])=>{const r=room(x+dx,y+dy);if(!r||room(x,y))return;
    const narrow=dx?mgSolid(G,x,y-1)&&mgSolid(G,x,y+1):mgSolid(G,x-1,y)&&mgSolid(G,x+1,y);if(!narrow)return;const key=r.id+':'+Math.round(x/3)+','+Math.round(y/3);if(seen.has(key))return;seen.add(key);
    if(rng()<(r.role==='treasure'?1:.7))mgEdge(G,d,ex,ey,r.role==='treasure'||r.role==='prison'&&rng()<.5?'locked':rng()<.06?'secret':'door')})})}
const ROLES=['library','prison','crypt','storage','barracks','shrine','treasure','flooded','collapsed','alchemy','storage','empty'];
function furnishDungeon(G,r,rng){const fr=()=>freeIn(G,r),W=r.w,Hh=r.h;
  const torch=n=>along(G,r,'torch',n,rng);
  switch(r.role){
    case 'entrance':mgObj(G,'stairs',r.x+1,r.y+1);torch(2);along(G,r,rng()<.5?'barrel':'crate',2,rng);break;
    case 'throne':{const ty=r.y+1,tx=r.cx;for(let y=ty+1;y<r.y+Hh-1;y++)if(inR(r,tx,y))mgSet(G,tx,y,'carpet');mgObj(G,'throne',tx,ty);mgObj(G,'brazier',tx-2,ty);mgObj(G,'brazier',tx+2,ty);
      for(let y=r.y+2;y<r.y+Hh-1;y+=2){[tx-3,tx+3].forEach(x=>{if(inR(r,x,y)&&inR(r,x-1,y)&&inR(r,x+1,y))mgObj(G,'pillar',x,y)})}along(G,r,'banner',3,rng,'top');break}
    case 'library':along(G,r,'shelf',Math.round(wallCells(G,r).length*.6),rng);for(let k=0;k<Math.max(1,Math.floor(W*Hh/14));k++){const c=pick(rng,fr());if(c){mgObj(G,'table',c[0],c[1]);mgObj(G,'chair',c[0]+1,c[1]);mgObj(G,'candles',c[0],c[1]-1)}}
      for(let k=0;k<3;k++){const c=pick(rng,fr());if(c)mgObj(G,'bookpile',c[0],c[1])}break;
    case 'prison':{/* cele z kratami wzdłuż górnej ściany */const y0=r.y,ch=Math.min(2,Hh-2);if(Hh>=4&&W>=4){for(let x=r.x;x<r.x+W;x++)if(inR(r,x,y0+ch))mgEdge(G,'h',x,y0+ch,'bars');for(let x=r.x+2;x<r.x+W;x+=2)for(let y=y0;y<y0+ch;y++)mgEdge(G,'v',x,y,'wall');
      for(let x=r.x;x<r.x+W;x+=2){if(inR(r,x,y0+ch))mgEdge(G,'h',x,y0+ch,'locked');if(rng()<.5)mgObj(G,rng()<.5?'bones':'hay',x+(W>x-r.x+1?1:0),y0)}}torch(2);mgObj(G,'table',r.cx,r.y+Hh-1);mgObj(G,'rack',r.x+W-1,r.y+Hh-1);break}
    case 'crypt':for(let y=r.y+1;y<r.y+Hh-1;y+=2)for(let x=r.x+1;x<r.x+W-1;x+=3)if(inR(r,x,y))mgObj(G,'sarcophagus',x,y);along(G,r,'candles',2,rng);for(let k=0;k<3;k++){const c=pick(rng,fr());if(c)mgObj(G,'bones',c[0],c[1])}break;
    case 'storage':along(G,r,'crate',Math.round(wallCells(G,r).length*.4),rng);along(G,r,'barrel',Math.round(wallCells(G,r).length*.25),rng);if(rng()<.5){const c=pick(rng,fr());if(c)mgObj(G,'hay',c[0],c[1])}torch(1);break;
    case 'barracks':along(G,r,'bed',Math.round(wallCells(G,r).length*.4),rng);mgObj(G,'table',r.cx,r.cy);mgObj(G,'chair',r.cx-1,r.cy);mgObj(G,'chair',r.cx+1,r.cy);mgObj(G,'rack',r.x,r.y+Hh-1);along(G,r,'chest',2,rng);torch(2);break;
    case 'shrine':mgObj(G,'altar',r.cx,r.y);mgObj(G,'brazier',r.cx-1,r.y);mgObj(G,'brazier',r.cx+1,r.y);for(let y=r.y+2;y<r.y+Hh-1;y+=2)for(let x=r.x+1;x<r.x+W-1;x++)if(x!==r.cx&&inR(r,x,y))mgObj(G,'pew',x,y);break;
    case 'treasure':{const c=fr();shuf(rng,c).slice(0,3).forEach(([x,y])=>mgObj(G,'chest',x,y));if(W>=5)[[r.x+1,r.y+1],[r.x+W-2,r.y+1],[r.x+1,r.y+Hh-2],[r.x+W-2,r.y+Hh-2]].forEach(([x,y])=>{if(inR(r,x,y))mgObj(G,'pillar',x,y)});mgObj(G,'statue',r.cx,r.cy);
      const e=wallCells(G,r)[0];if(e)G.hz.push({x:r.cx,y:r.y+Hh-1,k:'trap'});break}
    case 'flooded':{const cs=roomCells(G,r),nz=mgFbm(G.w,G.h,rng,3);cs.forEach(([x,y])=>{const v=nz(x,y);if(v<.45)mgSet(G,x,y,'shallow');if(v<.3)mgSet(G,x,y,'deep')});break}
    case 'collapsed':{roomCells(G,r).forEach(([x,y])=>{if(rng()<.35)mgSet(G,x,y,'rubble')});for(let k=0;k<3;k++){const c=pick(rng,fr());if(c)mgObj(G,rng()<.5?'rubblepile':'boulder',c[0],c[1])}break}
    case 'alchemy':along(G,r,'shelf',3,rng);mgObj(G,'cauldron',r.cx,r.cy);mgObj(G,'table',r.cx+1,r.cy);mgObj(G,'table',r.cx-1,r.cy);mgObj(G,'crystal',r.x,r.y);mgObj(G,'candles',r.cx+1,r.cy+1);mgObj(G,'bookpile',r.x+W-1,r.y+Hh-1);break;
    default:if(rng()<.5)along(G,r,rng()<.5?'barrel':'crate',2,rng);torch(1);if(rng()<.4){const c=pick(rng,fr());if(c)mgObj(G,'bones',c[0],c[1])}}
  if(r.role!=='prison'&&r.role!=='flooded'&&rng()<.3){const c=pick(rng,fr());if(c)mgObj(G,'rubblepile',c[0],c[1])}}
MG_GEN.dungeon=(G,rng,o)=>{const rooms=[],n=o.rooms||Math.max(5,Math.round(G.w*G.h/95)),SH=['rect','rect','rect','circle','oct','cross'];
  for(let t=0;t<n*60&&rooms.length<n;t++){const sh=rooms.length===0?'rect':pick(rng,SH),big=rooms.length===1,w=(big?8:4)+Math.floor(rng()*(big?5:5)),h=(big?7:4)+Math.floor(rng()*(big?4:4)),x=1+Math.floor(rng()*(G.w-w-2)),y=1+Math.floor(rng()*(G.h-h-2));
    if(x+w>G.w-1||y+h>G.h-1)continue;if(rooms.some(r=>x<r.x+r.w+2&&x+w+2>r.x&&y<r.y+r.h+2&&y+h+2>r.y))continue;rooms.push({id:rooms.length,x,y,w,h,sh:sh==='cross'&&(w<6||h<6)?'rect':sh==='circle'&&(w<5||h<5)?'oct':sh})}
  rooms.forEach(r=>carveRoom(G,r,'stone'));
  /* role: wejście, największa = sala tronowa, reszta losowo */
  rooms[0].role='entrance';const bySize=rooms.slice(1).sort((a,b)=>b.cells.size-a.cells.size);if(bySize[0])bySize[0].role='throne';const roles=shuf(rng,ROLES.slice());bySize.slice(1).forEach((r,i)=>r.role=roles[i%roles.length]);
  rooms.forEach(r=>{if(['shrine','crypt','throne'].includes(r.role))r.cells.forEach(k=>{const[x,y]=k.split(',').map(Number);mgSet(G,x,y,'tiles')})});
  /* korytarze: drzewo najbliższych + pętle; szersze do sali tronowej */
  const corr=new Set(),con=[0],left=rooms.map((_,i)=>i).slice(1);while(left.length){let best=null;con.forEach(a=>left.forEach(b=>{const d=Math.abs(rooms[a].cx-rooms[b].cx)+Math.abs(rooms[a].cy-rooms[b].cy);if(!best||d<best[2])best=[a,b,d]}));
    const A=rooms[best[0]],B=rooms[best[1]];dig(G,[A.cx,A.cy],[B.cx,B.cy],(A.role==='throne'||B.role==='throne')&&rng()<.6?2:1,rng,corr);con.push(best[1]);left.splice(left.indexOf(best[1]),1)}
  for(let i=0;i<Math.floor(rooms.length/3);i++){const a=pick(rng,rooms),b=pick(rng,rooms);if(a!==b)dig(G,[a.cx,a.cy],[b.cx,b.cy],1,rng,corr)}
  rooms.forEach(r=>r.cells.forEach(k=>corr.delete(k)));placeDoors(G,rooms,corr,rng);
  rooms.forEach(r=>furnishDungeon(G,r,rng));
  /* pułapki w korytarzach, czasem gruz */
  const cc=[...corr].map(k=>k.split(',').map(Number));shuf(rng,cc).slice(0,o.traps??Math.max(1,Math.round(rooms.length/3))).forEach(([x,y])=>G.hz.push({x,y,k:'trap'}));cc.forEach(([x,y])=>{if(rng()<.06)mgSet(G,x,y,'rubble')});
  G.rooms=rooms;G.sp.p=[[rooms[0].cx,rooms[0].cy]];const far=rooms.slice(1).sort((a,b)=>(b.cx-rooms[0].cx)**2+(b.cy-rooms[0].cy)**2-((a.cx-rooms[0].cx)**2+(a.cy-rooms[0].cy)**2));
  G.sp.m=[bySize[0],...far.filter(r=>r!==bySize[0])].filter(Boolean).slice(0,3).map(r=>[r.cx,r.cy+1])};
/* ----- jaskinia: komory + tunele + rzeka / przepaść / grota grzybów ----- */
MG_GEN.cave=(G,rng,o)=>{const W=G.w,Hh=G.h;mgRect(G,0,0,W,Hh,'rock');const ch=[],n=o.rooms||Math.max(5,Math.round(W*Hh/70));
  for(let t=0;t<n*40&&ch.length<n;t++){const r=2+rng()*(Math.min(W,Hh)/8.5),x=r+2+rng()*(W-2*r-4),y=r+2+rng()*(Hh-2*r-4);if(ch.some(c=>Math.hypot(c.x-x,c.y-y)<c.r+r+2))continue;ch.push({x,y,r})}
  ch.forEach(c=>{for(let k=0;k<4;k++){const ox=c.x+(rng()-.5)*c.r,oy=c.y+(rng()-.5)*c.r;mgDisk(G,ox,oy,c.r*(.55+rng()*.4),'dirt',rng,1.2)}});
  /* tunele: kręte, szerokość 2 */
  const walk=(a,b)=>{let x=a.x,y=a.y;for(let i=0;i<600&&Math.hypot(b.x-x,b.y-y)>1;i++){const ang=Math.atan2(b.y-y,b.x-x)+(rng()-.5)*1.4;x+=Math.cos(ang);y+=Math.sin(ang);mgDisk(G,x,y,1.5+rng()*.6,'dirt')}};
  const con=[0];const left=ch.map((_,i)=>i).slice(1);while(left.length){let best=null;con.forEach(a=>left.forEach(b=>{const d=Math.hypot(ch[a].x-ch[b].x,ch[a].y-ch[b].y);if(!best||d<best[2])best=[a,b,d]}));walk(ch[best[0]],ch[best[1]]);con.push(best[1]);left.splice(left.indexOf(best[1]),1)}
  if(ch.length>3)walk(ch[ch.length-1],ch[1]);
  /* wygładzenie */
  for(let it=0;it<1;it++){const cp=Uint8Array.from(G.c);const S=(x,y)=>x<0||y<0||x>=W||y>=Hh?1:MAT_IDS[cp[y*W+x]]==='rock'?1:0;for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){let c=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)c+=S(x+i,y+j);if(c>=7)mgSet(G,x,y,'rock');else if(c<=2)mgSet(G,x,y,'dirt')}}
  for(let x=0;x<W;x++){mgSet(G,x,0,'rock');mgSet(G,x,Hh-1,'rock')}for(let y=0;y<Hh;y++){mgSet(G,0,y,'rock');mgSet(G,W-1,y,'rock')}
  const fl=()=>mgCells(G,(x,y)=>!mgSolid(G,x,y));
  {const nz=mgFbm(W,Hh,rng,5);fl().forEach(([x,y])=>{const v=nz(x,y);if(v>.72)mgSet(G,x,y,'mud');else if(v<.22)mgSet(G,x,y,'rubble')})}
  /* podziemna rzeka (albo lawa) z kamiennym mostem */
  if(o.water!==false&&rng()<.75||o.lava){const lava=!!o.lava,horiz=W>=Hh;let p=Math.floor((horiz?Hh:W)*(.35+rng()*.3));const bridges=new Set([Math.floor((horiz?W:Hh)*(.3+rng()*.15)),Math.floor((horiz?W:Hh)*(.6+rng()*.2))]);
    for(let i=1;i<(horiz?W:Hh)-1;i++){if(rng()<.35)p+=rng()<.5?-1:1;p=Math.max(3,Math.min((horiz?Hh:W)-4,p));for(let k=-2;k<=2;k++){const x=horiz?i:p+k,y=horiz?p+k:i;const m=Math.abs(k)===2?(lava?'rubble':'shallow'):lava?'lava':Math.abs(k)===1&&!lava?'shallow':'deep';
      if(bridges.has(i)&&Math.abs(k)<=1)mgSet(G,x,y,'rubble');else if(Math.abs(k)<=1||!mgSolid(G,x,y))mgSet(G,x,y,m)}
      if(bridges.has(i)){for(let k=-3;k<=3;k++){const x=horiz?i:p+k,y=horiz?p+k:i;if(mgSolid(G,x,y))mgSet(G,x,y,'dirt')}}}}
  /* przepaść w jednej z komór z naturalnym mostem */
  const big=ch.slice().sort((a,b)=>b.r-a.r);if(big[1]&&rng()<.6){const c=big[1];mgDisk(G,c.x,c.y,c.r*.55,'chasm',rng,.8);for(let x=Math.floor(c.x-c.r);x<=c.x+c.r;x++){if(mgGet(G,x,Math.floor(c.y))==='chasm')mgSet(G,x,Math.floor(c.y),'rubble')}}
  /* grota grzybów, kryształy, stalagmity, gruz przy ścianach */
  const grove=big[2]||big[0];if(grove)for(let k=0;k<grove.r*2.5;k++){const a=rng()*6.28,d=rng()*grove.r,x=Math.floor(grove.x+Math.cos(a)*d),y=Math.floor(grove.y+Math.sin(a)*d);if(mgFree(G,x,y))mgObj(G,rng()<.8?'mushroom':'crystal',x,y)}
  const f=fl();shuf(rng,f.slice()).slice(0,Math.round(f.length/22)).forEach(([x,y])=>{if(mgFree(G,x,y)){let near=0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(mgSolid(G,x+dx,y+dy))near++;if(near)mgObj(G,rng()<.55?'stalagmite':rng()<.5?'rocks':'rubblepile',x,y);else if(rng()<.3)mgObj(G,'boulder',x,y)}});
  f.forEach(([x,y])=>{if(mgGet(G,x,y)==='dirt'){let near=0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(mgSolid(G,x+dx,y+dy))near++;if(near&&rng()<.22)mgSet(G,x,y,'rubble')}});
  shuf(rng,f.slice()).slice(0,Math.max(2,Math.round(f.length/160))).forEach(([x,y])=>{if(mgFree(G,x,y))mgObj(G,'crystal',x,y)});
  if(rng()<.5){const c=pick(rng,ch);mgObj(G,'campfire',Math.floor(c.x),Math.floor(c.y));for(let k=0;k<3;k++)mgObj(G,pick(rng,['bones','chest','bookpile','crate']),Math.floor(c.x+(rng()-.5)*c.r),Math.floor(c.y+(rng()-.5)*c.r))}
  const free=mgCells(G,(x,y)=>mgFree(G,x,y)&&!['deep','lava','chasm'].includes(mgGet(G,x,y)));free.sort((a,b)=>a[0]-b[0]);const p0=free[Math.floor(free.length*.02)]||free[0];const D=mgBfs(G,p0[0],p0[1],(G,a,b)=>!mgSolid(G,a,b)&&!['chasm'].includes(mgGet(G,a,b)));
  const far=free.filter(([x,y])=>D[y*W+x]>=0).sort((a,b)=>D[b[1]*W+b[0]]-D[a[1]*W+a[0]]);G.sp.p=[p0];G.sp.m=[far[0],far[Math.floor(far.length*.12)],far[Math.floor(far.length*.28)]].filter(Boolean)};
/* ----- plener z wysokością terenu i klifami ----- */
function heightCliffs(G,rng,o,keep){const nz=mgFbm(G.w,G.h,rng,11),W=G.w,Hh=G.h;let lv=new Uint8Array(W*Hh);const th=o.cliffs===false?9:.58;
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++)lv[y*W+x]=nz(x,y)>th?1:0;
  for(let it=0;it<3;it++){const n=new Uint8Array(W*Hh);for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){let c=0,t=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const xx=x+i,yy=y+j;if(xx<0||yy<0||xx>=W||yy>=Hh)continue;t++;c+=lv[yy*W+xx]}n[y*W+x]=c*2>t?1:0}lv=n}
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++)if(keep&&keep(x,y))lv[y*W+x]=0;
  /* usuń małe wysepki */
  const seen=new Uint8Array(W*Hh);for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){if(!lv[y*W+x]||seen[y*W+x])continue;const q=[[x,y]],reg=[];seen[y*W+x]=1;for(let h=0;h<q.length;h++){const[a,b]=q[h];reg.push(h);[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const nx=a+dx,ny=b+dy;if(nx<0||ny<0||nx>=W||ny>=Hh||seen[ny*W+nx]||!lv[ny*W+nx])return;seen[ny*W+nx]=1;q.push([nx,ny])})}if(q.length<10)q.forEach(([a,b])=>lv[b*W+a]=0)}
  const edges=[];for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const a=lv[y*W+x];if(x+1<W&&lv[y*W+x+1]!==a)edges.push(['v',x+1,y]);if(y+1<Hh&&lv[(y+1)*W+x]!==a)edges.push(['h',x,y+1])}
  const ramps=[];shuf(rng,edges.slice()).slice(0,Math.max(2,Math.round(edges.length/22))).forEach(([d,x,y])=>{if(ramps.some(([a,b])=>Math.abs(a-x)+Math.abs(b-y)<6))return;ramps.push([x,y])});
  edges.forEach(([d,x,y])=>{if(ramps.some(([a,b])=>Math.abs(a-x)<=1&&Math.abs(b-y)<=1))return;mgEdge(G,d,x,y,'cliff')});
  G.lv=Array.from(lv);G.ramps=ramps;return lv}
const H2=(x,y)=>{let h=(x*73856093^y*19349663)>>>0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
function path(G,a,b,rng,mat,wd){let x=a[0],y=a[1];for(let i=0;i<2000&&(Math.abs(x-b[0])+Math.abs(y-b[1])>0);i++){const ang=Math.atan2(b[1]-y,b[0]-x)+(rng()-.5)*1.2;const nx=Math.round(x+Math.cos(ang)),ny=Math.round(y+Math.sin(ang));if(nx===x&&ny===y){x+=Math.sign(b[0]-x);y+=Math.sign(b[1]-y)}else{x=nx;y=ny}
  for(let k=0;k<wd;k++)for(let j=0;j<wd;j++)if(mgIn(G,x+k,y+j)&&!['deep','shallow'].includes(mgGet(G,x+k,y+j)))mgSet(G,x+k,y+j,mat)}}
MG_GEN.outdoor=(G,rng,o)=>{mgOutdoorBase(G,rng,o);const cx=Math.floor(G.w/2),cy=Math.floor(G.h/2),cr=Math.min(G.w,G.h)*(o.clear??.22);
  /* staw */
  if(rng()<.6){const px=Math.floor(G.w*(.2+rng()*.6)),py=Math.floor(G.h*(.2+rng()*.6));if(Math.hypot(px-cx,py-cy)>cr+3){mgDisk(G,px,py,2.6+rng()*1.5,'shallow',rng,1.4);mgDisk(G,px,py,1.4+rng(),'deep',rng,1)}}
  const start=[1,cy];path(G,start,[cx,cy],rng,'dirt',2);path(G,[cx,cy],[G.w-2,Math.floor(G.h*(.2+rng()*.6))],rng,'dirt',1);
  const pathC=new Set(mgCells(G,(x,y)=>mgGet(G,x,y)==='dirt').map(([x,y])=>x+','+y));
  heightCliffs(G,rng,o,(x,y)=>Math.hypot(x-cx,y-cy)<cr||pathC.has(x+','+y)||x<3);
  mgTrees(G,rng,o.dens??.55,r=>r()<.12?'bush':r()<.15?'pine':'tree',(x,y)=>Math.hypot(x-cx,y-cy)<cr||pathC.has(x+','+y));
  shuf(rng,mgCells(G,(x,y)=>mgFree(G,x,y))).slice(0,Math.round(G.w*G.h/80)).forEach(([x,y])=>mgObj(G,pick(rng,['boulder','rocks','log','bush','rocks']),x,y));
  const poi=rng();if(poi<.35){mgObj(G,'campfire',cx,cy);[[cx-2,cy],[cx+2,cy],[cx,cy+2]].forEach(([x,y])=>mgObj(G,'log',x,y));mgObj(G,'tent',cx+2,cy-2)}else if(poi<.65){for(let a=0;a<6;a++)mgObj(G,a%2?'boulder':'pillar',Math.round(cx+Math.cos(a/6*6.28)*2.5),Math.round(cy+Math.sin(a/6*6.28)*2.5));mgObj(G,'altar',cx,cy)}else{mgObj(G,'well',cx,cy);mgObj(G,'cart',cx+2,cy+1)}
  G.sp.p=[start];G.sp.m=[[cx,cy+1],[G.w-3,Math.floor(cy*.6)],[G.w-3,Math.floor(cy*1.4)]]};
{const _road=MG_GEN.road;MG_GEN.road=(G,rng,o)=>{_road(G,rng,o);const rc=new Set(mgCells(G,(x,y)=>mgGet(G,x,y)==='road').map(([x,y])=>x+','+y));
  heightCliffs(G,rng,o,(x,y)=>{for(let j=-2;j<=2;j++)if(rc.has(x+','+(y+j)))return true;return x<2||x>G.w-3});
  G.o=G.o.filter(q=>!(MOBJ[q.t]||{}).b||!Object.keys(G.e).some(k=>G.e[k]==='cliff'&&false))}}
/* ----- budynki z rozkładem pomieszczeń ----- */
function furnishRoom(G,r,role,rng){r.cells=new Set();for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)r.cells.add(x+','+y);r.cx=r.x+Math.floor(r.w/2);r.cy=r.y+Math.floor(r.h/2);r.role=role;const fr=()=>freeIn(G,r);
  switch(role){
    case 'hall':{const tables=[];for(let y=r.y+1;y<r.y+r.h-1;y+=3)for(let x=r.x+1;x<r.x+r.w-2;x+=3)tables.push([x,y]);tables.forEach(([x,y])=>{mgObj(G,'table',x,y);mgObj(G,'chair',x+1,y);mgObj(G,'chair',x,y+1);if(rng()<.6)mgObj(G,'candles',x+1,y+1)});
      const bx=r.x+r.w-1;for(let y=r.y+1;y<r.y+r.h-2;y++)mgObj(G,'counter',bx,y);mgObj(G,'barrel',bx,r.y+r.h-1);mgObj(G,'brazier',r.x,r.cy);along(G,r,'lantern',2,rng,'top');break}
    case 'kitchen':mgObj(G,'cauldron',r.cx,r.y);mgObj(G,'table',r.cx,r.cy);along(G,r,'barrel',2,rng);along(G,r,'shelf',2,rng);along(G,r,'crate',1,rng);mgObj(G,'lantern',r.x,r.y);break;
    case 'bedroom':along(G,r,'bed',r.w*r.h>16?2:1,rng,'top');along(G,r,'chest',1,rng);if(r.w*r.h>9){mgObj(G,'rug',r.cx,r.cy+1);along(G,r,'shelf',1,rng)}mgObj(G,'candles',r.x+r.w-1,r.y);break;
    case 'storage':along(G,r,'crate',Math.round(wallCells(G,r).length*.5),rng);along(G,r,'barrel',2,rng);break;
    case 'library':along(G,r,'shelf',Math.round(wallCells(G,r).length*.6),rng);mgObj(G,'table',r.cx,r.cy);mgObj(G,'chair',r.cx,r.cy+1);mgObj(G,'candles',r.cx+1,r.cy);break;
    case 'dining':for(let x=r.x+1;x<r.x+r.w-1;x++){mgObj(G,'table',x,r.cy);if(r.cy-1>=r.y)mgObj(G,'chair',x,r.cy-1);if(r.cy+1<r.y+r.h)mgObj(G,'chair',x,r.cy+1)}mgObj(G,'brazier',r.x,r.y);mgObj(G,'candles',r.cx,r.cy);break;
    case 'nave':{for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)mgSet(G,x,y,'tiles');for(let y=r.y+1;y<r.y+r.h;y++)mgSet(G,r.cx,y,'carpet');mgObj(G,'altar',r.cx,r.y);mgObj(G,'brazier',r.cx-1,r.y);mgObj(G,'brazier',r.cx+1,r.y);mgObj(G,'candles',r.cx-2,r.y);mgObj(G,'candles',r.cx+2,r.y);
      for(let y=r.y+1;y<r.y+r.h-1;y+=2){mgObj(G,'pillar',r.x,y);mgObj(G,'pillar',r.x+r.w-1,y)}for(let y=r.y+3;y<r.y+r.h-1;y+=2)for(let x=r.x+2;x<r.x+r.w-2;x++)if(x!==r.cx)mgObj(G,'pew',x,y);break}
    case 'study':mgObj(G,'table',r.cx,r.cy);mgObj(G,'chair',r.cx,r.cy+1);along(G,r,'shelf',2,rng);along(G,r,'chest',1,rng);mgObj(G,'candles',r.cx+1,r.cy);break;
    case 'entry':along(G,r,'rack',1,rng);along(G,r,'chest',1,rng);mgObj(G,'rug',r.cx,r.cy);mgObj(G,'lantern',r.x,r.y);break;
    default:along(G,r,rng()<.5?'crate':'barrel',2,rng)}}
const PLAN={house:['hall','bedroom','kitchen','storage','bedroom'],building:['hall','dining','library','bedroom','kitchen','study','bedroom','storage'],tavern:['hall','kitchen','storage','bedroom','bedroom','bedroom','bedroom'],temple:['nave','study','bedroom','storage','library']};
function building2(G,rng,o,kind){mgOutdoorBase(G,rng,o);const m=2,bw=Math.min(G.w-2*m-1,kind==='house'?Math.max(10,Math.floor(G.w*.55)):G.w-2*m-1),bh=Math.min(G.h-2*m-2,kind==='house'?Math.max(8,Math.floor(G.h*.6)):G.h-2*m-2),bx=Math.floor((G.w-bw)/2),by=m;
  const rooms=mgBuilding(G,rng,bx,by,bw,bh,{floor:'wood',hall:kind==='tavern'||kind==='temple'||kind==='building',min:kind==='house'?3:4,depth:kind==='temple'?2:4,entry:'s'});
  /* droga do drzwi */const ex=bx+Math.floor(bw/2);for(let y=by+bh;y<G.h;y++){mgSet(G,ex,y,'road');mgSet(G,ex-1,y,'road')}
  /* role: sala z wejściem / największa = główna */
  const main=rooms.find(r=>r.hall)||rooms.slice().sort((a,b)=>b.w*b.h-a.w*a.h)[0];const plan=PLAN[kind]||PLAN.building;const rest=rooms.filter(r=>r!==main).sort((a,b)=>b.w*b.h-a.w*a.h);
  furnishRoom(G,main,plan[0],rng);rest.forEach((r,i)=>furnishRoom(G,r,plan[1+i]||pick(rng,['storage','bedroom','study']),rng));
  /* otoczenie: płot, studnia, drzewa, stóg */
  mgTrees(G,rng,.32,r=>r()<.3?'bush':'tree',(x,y)=>x>=bx-1&&x<=bx+bw&&y>=by-1&&y<=by+bh+1||Math.abs(x-ex)<2);if(kind!=='temple'&&rng()<.7){mgObj(G,'well',bx-1>1?bx-1:bx+bw+1,by+bh+1);mgObj(G,'hay',bx+bw+1,by+2)}if(kind==='temple')for(let k=0;k<6;k++)mgObj(G,'grave',bx+bw+1+(k%2),by+1+k*2);
  G.rooms=rooms;G.sp.p=[[ex,G.h-1]];G.sp.m=[[main.x+Math.floor(main.w/2),main.y+Math.floor(main.h/2)],...rest.slice(0,2).map(r=>[r.x+Math.floor(r.w/2),r.y+Math.floor(r.h/2)])]}
MG_GEN.house=(G,rng,o)=>building2(G,rng,o,'house');MG_GEN.building=(G,rng,o)=>building2(G,rng,o,'building');MG_GEN.tavern=(G,rng,o)=>building2(G,rng,o,'tavern');MG_GEN.temple=(G,rng,o)=>building2(G,rng,o,'temple');
})();
