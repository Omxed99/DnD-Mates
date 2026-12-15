/* ================= v20: kreator map — generatory ================= */
/* siatka materiałów + krawędzie (cienkie ściany, drzwi, okna) + obiekty + światła + zagrożenia + strefy startowe */
function mgRng(seed){let a=seed>>>0||1;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* materiały: s=solidny (ściana), d=trudny teren, mv=blokuje ruch (nie wzrok), hz=zagrożenie, out=naturalny (miękkie krawędzie) */
const MM={rock:{s:1},stone:{},wood:{},dirt:{out:1},grass:{out:1},road:{},sand:{out:1},snow:{d:1,out:1},ice:{d:1,out:1},mud:{d:1,out:1},shallow:{d:1,out:1},deep:{d:1,out:1,hz:'deep'},
  lava:{hz:'lava',out:1},chasm:{mv:1},rubble:{d:1},brush:{d:1,out:1},roof:{s:1},brick:{s:1},carpet:{},deck:{},tiles:{},forest:{s:0,d:1,out:1},cliff:{s:1,out:1}};
const MAT_IDS=Object.keys(MM),MG_MI=Object.fromEntries(MAT_IDS.map((k,i)=>[k,i]));
/* obiekty: b='all' blokuje ruch i wzrok, 'move' tylko ruch; d=trudny teren; cov=osłona; L=światło */
const MOBJ={table:{d:1,cov:'half'},chair:{d:1},barrel:{b:'move',cov:'half'},crate:{b:'move',cov:'half'},pillar:{b:'all'},statue:{b:'all'},bed:{d:1,cov:'half'},shelf:{b:'move',cov:'tq'},
  altar:{b:'move',cov:'half'},stalagmite:{b:'all'},boulder:{b:'move',cov:'tq'},tree:{d:1,cov:'half'},pine:{d:1,cov:'half'},deadtree:{d:1,cov:'half'},palm:{d:1,cov:'half'},bush:{d:1,cov:'half'},
  tent:{b:'all'},campfire:{L:'campfire'},torch:{L:'torch'},brazier:{L:'torch',b:'move'},lantern:{L:'lantern'},grave:{d:1,cov:'half'},cart:{b:'move',cov:'tq'},well:{b:'move',cov:'half'},
  fountain:{b:'move',cov:'half'},sarcophagus:{b:'move',cov:'half'},chest:{d:1},rug:{},counter:{b:'move',cov:'half'},stall:{b:'move',cov:'half'},mast:{b:'all'},rocks:{d:1,cov:'half'},reeds:{d:1,cov:'half'},
  stairs:{},anvil:{b:'move',cov:'half'},hay:{d:1,cov:'half'},log:{d:1,cov:'half'},mushroom:{L:'candle'},crystal:{L:'candle',b:'move'},bones:{d:1}};
const MG_TYPES={dungeon:'🏰',cave:'🕳',building:'🏠',tavern:'🍺',temple:'⛪',outdoor:'🌲',road:'🛤',river:'🏞',city:'🏘',swamp:'🐸',camp:'⛺',ruins:'🏛',graveyard:'🪦',ship:'⛵',desert:'🏜',winter:'❄',arena:'⚔'};
function mgNew(w,h,fill){return{w,h,c:new Uint8Array(w*h).fill(MG_MI[fill]),e:{},o:[],L:[],hz:[],sp:{p:[],m:[]},out:false}}
const mgIn=(G,x,y)=>x>=0&&y>=0&&x<G.w&&y<G.h;
const mgGet=(G,x,y)=>mgIn(G,x,y)?MAT_IDS[G.c[y*G.w+x]]:'rock';
function mgSet(G,x,y,m){if(mgIn(G,x,y))G.c[y*G.w+x]=MG_MI[m]}
const mgSolid=(G,x,y)=>!!(MM[mgGet(G,x,y)]||{}).s;
function mgRect(G,x,y,w,h,m){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)mgSet(G,i,j,m)}
function mgDisk(G,cx,cy,r,m,rng,jit){for(let j=Math.floor(cy-r-1);j<=cy+r+1;j++)for(let i=Math.floor(cx-r-1);i<=cx+r+1;i++){const d=Math.hypot(i+.5-cx,j+.5-cy)+(jit&&rng?(rng()-.5)*jit:0);if(d<=r)mgSet(G,i,j,m)}}
/* krawędź: 'h' = górna krawędź kratki (x,y), 'v' = lewa krawędź kratki (x,y) */
function mgEdge(G,d,x,y,k){G.e[d+':'+x+','+y]=k}
function mgObj(G,t,x,y,o){if(!mgIn(G,x,y))return;if(G.o.some(q=>q.x===x&&q.y===y))return;G.o.push(Object.assign({t,x,y},o||{}))}
const mgFree=(G,x,y)=>mgIn(G,x,y)&&!mgSolid(G,x,y)&&!(MM[mgGet(G,x,y)].mv)&&!MM[mgGet(G,x,y)].hz&&!G.o.some(o=>o.x===x&&o.y===y&&(MOBJ[o.t]||{}).b);
/* szum wartości (do naturalnych map) */
function mgNoise(w,h,rng,sc){const gw=Math.ceil(w/sc)+2,gh=Math.ceil(h/sc)+2,g=Array.from({length:gw*gh},rng);const sm=t=>t*t*(3-2*t);
  return(x,y)=>{const fx=x/sc,fy=y/sc,ix=Math.floor(fx),iy=Math.floor(fy),tx=sm(fx-ix),ty=sm(fy-iy),v=(a,b)=>g[(b%gh)*gw+(a%gw)];const a=v(ix,iy)*(1-tx)+v(ix+1,iy)*tx,b=v(ix,iy+1)*(1-tx)+v(ix+1,iy+1)*tx;return a*(1-ty)+b*ty}}
function mgFbm(w,h,rng,sc){const n1=mgNoise(w,h,rng,sc),n2=mgNoise(w,h,rng,sc/2),n3=mgNoise(w,h,rng,sc/4);return(x,y)=>(n1(x,y)*.6+n2(x,y)*.28+n3(x,y)*.12)}
/* BFS po kratkach przechodnich (do łączenia i odległości) */
function mgBfs(G,sx,sy,pass){const D=new Int32Array(G.w*G.h).fill(-1),q=[[sx,sy]];if(!mgIn(G,sx,sy))return D;D[sy*G.w+sx]=0;
  for(let h=0;h<q.length;h++){const[x,y]=q[h];[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const nx=x+dx,ny=y+dy;if(!mgIn(G,nx,ny)||D[ny*G.w+nx]>=0)return;
    const ek=dx===1?'v:'+(x+1)+','+y:dx===-1?'v:'+x+','+y:dy===1?'h:'+x+','+(y+1):'h:'+x+','+y,e=G.e[ek];if(e&&e!=='door'&&e!=='locked'&&e!=='secret')return;/* płot też blokuje */
    if(!(pass||mgFree)(G,nx,ny))return;D[ny*G.w+nx]=D[y*G.w+x]+1;q.push([nx,ny])})}return D}
function mgCells(G,f){const o=[];for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++)if(f(x,y))o.push([x,y]);return o}
const mgPick=(rng,a)=>a[Math.floor(rng()*a.length)];
function mgShuffle(rng,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
/* korytarz w kształcie L */
function mgCorr(G,x1,y1,x2,y2,m,wd,rng){const hFirst=rng()<.5;const line=(ax,ay,bx,by)=>{const dx=Math.sign(bx-ax),dy=Math.sign(by-ay);let x=ax,y=ay;for(let i=0;i<500;i++){for(let k=0;k<wd;k++)mgSet(G,x+(dy?k:0),y+(dx?k:0),m);if(x===bx&&y===by)break;x+=dx;y+=dy}};
  if(hFirst){line(x1,y1,x2,y1);line(x2,y1,x2,y2)}else{line(x1,y1,x1,y2);line(x1,y2,x2,y2)}}
/* drzwi na granicy pokoju: wejścia korytarza do sali */
function mgRoomDoors(G,r,rng,o){o=o||{};const cand=[];
  for(let x=r.x;x<r.x+r.w;x++){[[x,r.y-1,'h',x,r.y],[x,r.y+r.h,'h',x,r.y+r.h]].forEach(([cx,cy,d,ex,ey])=>{if(!mgSolid(G,cx,cy)&&!mgSolid(G,cx-1,cy)===false&&!mgSolid(G,cx+1,cy)===false)cand.push([d,ex,ey])})}
  for(let y=r.y;y<r.y+r.h;y++){[[r.x-1,y,'v',r.x,y],[r.x+r.w,y,'v',r.x+r.w,y]].forEach(([cx,cy,d,ex,ey])=>{if(!mgSolid(G,cx,cy)&&mgSolid(G,cx,cy-1)&&mgSolid(G,cx,cy+1))cand.push([d,ex,ey])})}
  cand.forEach(([d,x,y])=>{if(rng()<(o.p??.75)){const k=rng()<(o.secret??.08)?'secret':rng()<(o.locked??.12)?'locked':'door';mgEdge(G,d,x,y,k)}})}
/* ---------------- generatory ---------------- */
const MG_GEN={};
MG_GEN.dungeon=(G,rng,o)=>{
  const rooms=[],n=o.rooms||Math.max(4,Math.round(G.w*G.h/120));
  for(let t=0;t<n*30&&rooms.length<n;t++){const w=3+Math.floor(rng()*Math.min(8,G.w/4)),h=3+Math.floor(rng()*Math.min(7,G.h/4)),x=1+Math.floor(rng()*(G.w-w-2)),y=1+Math.floor(rng()*(G.h-h-2));
    if(rooms.some(r=>x<r.x+r.w+2&&x+w+2>r.x&&y<r.y+r.h+2&&y+h+2>r.y))continue;rooms.push({x,y,w,h,cx:Math.floor(x+w/2),cy:Math.floor(y+h/2)})}
  rooms.sort((a,b)=>a.cx-b.cx);rooms.forEach(r=>mgRect(G,r.x,r.y,r.w,r.h,'stone'));
  /* łączenie: najbliższy sąsiad (drzewo) + kilka pętli */
  const con=[0];const left=rooms.map((_,i)=>i).slice(1);while(left.length){let best=null;con.forEach(a=>left.forEach(b=>{const d=Math.abs(rooms[a].cx-rooms[b].cx)+Math.abs(rooms[a].cy-rooms[b].cy);if(!best||d<best[2])best=[a,b,d]}));
    mgCorr(G,rooms[best[0]].cx,rooms[best[0]].cy,rooms[best[1]].cx,rooms[best[1]].cy,'stone',1,rng);con.push(best[1]);left.splice(left.indexOf(best[1]),1)}
  for(let i=0;i<Math.floor(rooms.length/4);i++){const a=mgPick(rng,rooms),b=mgPick(rng,rooms);if(a!==b)mgCorr(G,a.cx,a.cy,b.cx,b.cy,'stone',1,rng)}
  rooms.forEach(r=>mgRoomDoors(G,r,rng));
  /* wyposażenie */
  rooms.forEach((r,i)=>{const big=r.w>=6&&r.h>=5,roll=rng();
    if(big&&roll<.35){for(let x=r.x+1;x<r.x+r.w-1;x+=3)[r.y+1,r.y+r.h-2].forEach(y=>mgObj(G,'pillar',x,y))}
    else if(roll<.5){[[r.x,r.y],[r.x+r.w-1,r.y],[r.x,r.y+r.h-1],[r.x+r.w-1,r.y+r.h-1]].forEach(([x,y])=>{if(rng()<.6)mgObj(G,rng()<.5?'barrel':'crate',x,y)})}
    else if(roll<.62){mgObj(G,rng()<.5?'altar':'sarcophagus',r.cx,r.y);if(rng()<.5){mgObj(G,'brazier',r.cx-1,r.y);mgObj(G,'brazier',r.cx+1,r.y)}}
    else if(roll<.72){for(let k=0;k<r.w*r.h/5;k++)mgSet(G,r.x+Math.floor(rng()*r.w),r.y+Math.floor(rng()*r.h),'rubble')}
    else if(roll<.78&&r.w>=5&&r.h>=5){mgRect(G,r.x+1,r.y+1,r.w-2,r.h-2,'chasm');mgRect(G,r.x+1,r.cy,r.w-2,1,'deck')}
    else if(roll<.84&&r.w>=4){mgRect(G,r.x+1,r.y+1,r.w-2,Math.max(1,r.h-3),'shallow')}
    if(rng()<.35)mgObj(G,'chest',r.x+Math.floor(rng()*r.w),r.y+Math.floor(rng()*r.h));if(rng()<.3)mgObj(G,'bones',r.x+Math.floor(rng()*r.w),r.y+Math.floor(rng()*r.h));
    /* pochodnie przy ścianach */
    if(rng()<.75)mgObj(G,'torch',r.x+Math.floor(rng()*r.w),r.y)});
  /* pułapki w korytarzach */
  const corr=mgCells(G,(x,y)=>mgGet(G,x,y)==='stone'&&!rooms.some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h));mgShuffle(rng,corr).slice(0,o.traps??Math.max(1,Math.round(rooms.length/3))).forEach(([x,y])=>G.hz.push({x,y,k:'trap'}));
  G.rooms=rooms;G.sp.p=[[rooms[0].cx,rooms[0].cy]];G.sp.m=rooms.slice(1).sort((a,b)=>(b.cx-rooms[0].cx)**2+(b.cy-rooms[0].cy)**2-((a.cx-rooms[0].cx)**2+(a.cy-rooms[0].cy)**2)).slice(0,3).map(r=>[r.cx,r.cy]);
};
MG_GEN.cave=(G,rng,o)=>{
  const W=G.w,H=G.h;let m=new Uint8Array(W*H);for(let i=0;i<W*H;i++)m[i]=rng()<(o.dens??.42)?1:0;
  const at=(x,y)=>x<0||y<0||x>=W||y>=H?1:m[y*W+x];
  for(let it=0;it<5;it++){const n=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)c+=at(x+i,y+j);n[y*W+x]=c>=5||(it<2&&c<=1)?1:0}m=n}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)mgSet(G,x,y,m[y*W+x]||x===0||y===0||x===W-1||y===H-1?'rock':'dirt');
  /* największy obszar zostaje, reszta zasypana; mniejsze łączymy tunelem */
  const seen=new Int32Array(W*H).fill(-1),regs=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(mgSolid(G,x,y)||seen[y*W+x]>=0)continue;const D=mgBfs(G,x,y,(G,a,b)=>!mgSolid(G,a,b)),cells=[];for(let i=0;i<W*H;i++)if(D[i]>=0){seen[i]=regs.length;cells.push(i)}regs.push(cells)}
  regs.sort((a,b)=>b.length-a.length);regs.slice(1).forEach(r=>{if(r.length<12){r.forEach(i=>G.c[i]=MG_MI.rock);return}const a=r[Math.floor(rng()*r.length)],b=regs[0][Math.floor(rng()*regs[0].length)];mgCorr(G,a%W,Math.floor(a/W),b%W,Math.floor(b/W),'dirt',2,rng)});
  const fl=mgCells(G,(x,y)=>!mgSolid(G,x,y)),nz=mgFbm(W,H,rng,7);
  fl.forEach(([x,y])=>{const v=nz(x,y);if(v<.3)mgSet(G,x,y,v<.22&&o.water!==false?'deep':'shallow');else if(v>.72)mgSet(G,x,y,'rubble')});
  if(o.lava){const n2=mgFbm(W,H,rng,9);fl.forEach(([x,y])=>{if(n2(x,y)>.74)mgSet(G,x,y,'lava')})}
  mgShuffle(rng,fl.slice()).slice(0,Math.round(fl.length/26)).forEach(([x,y])=>{if(!mgSolid(G,x,y)&&!MM[mgGet(G,x,y)].hz)mgObj(G,rng()<.6?'stalagmite':rng()<.5?'rocks':'mushroom',x,y)});
  mgShuffle(rng,fl.slice()).slice(0,Math.max(2,Math.round(fl.length/180))).forEach(([x,y])=>{if(mgFree(G,x,y))mgObj(G,rng()<.5?'crystal':'mushroom',x,y)});
  /* starty: skrajne punkty */
  const free=mgCells(G,(x,y)=>mgFree(G,x,y));free.sort((a,b)=>a[0]-b[0]);const p=free[Math.floor(free.length*.03)]||free[0];const D=mgBfs(G,p[0],p[1],(G,a,b)=>!mgSolid(G,a,b));
  const far=free.filter(([x,y])=>D[y*W+x]>=0).sort((a,b)=>D[b[1]*W+b[0]]-D[a[1]*W+a[0]]);G.sp.p=[p];G.sp.m=[far[0],far[Math.floor(far.length*.15)],far[Math.floor(far.length*.3)]].filter(Boolean);
};
/* budynek: pokoje dzielone cienkimi ścianami (BSP) */
function mgBuilding(G,rng,bx,by,bw,bh,o){
  o=o||{};const floor=o.floor||'wood';mgRect(G,bx,by,bw,bh,floor);
  for(let x=bx;x<bx+bw;x++){mgEdge(G,'h',x,by,'wall');mgEdge(G,'h',x,by+bh,'wall')}for(let y=by;y<by+bh;y++){mgEdge(G,'v',bx,y,'wall');mgEdge(G,'v',bx+bw,y,'wall')}
  const rooms=[],split=(x,y,w,h,d)=>{const can=w>=(o.min||4)*2||h>=(o.min||4)*2;if(d>(o.depth??4)||!can||(d>1&&rng()<.18)){rooms.push({x,y,w,h});return}
    const vert=w>h?true:h>w?false:rng()<.5;if(vert&&w>=(o.min||4)*2){const s=x+(o.min||4)+Math.floor(rng()*(w-2*(o.min||4)+1));for(let j=y;j<y+h;j++)mgEdge(G,'v',s,j,'wall');split(x,y,s-x,h,d+1);split(s,y,x+w-s,h,d+1)}
    else if(h>=(o.min||4)*2){const s=y+(o.min||4)+Math.floor(rng()*(h-2*(o.min||4)+1));for(let i=x;i<x+w;i++)mgEdge(G,'h',i,s,'wall');split(x,y,w,s-y,d+1);split(x,s,w,y+h-s,d+1)}else rooms.push({x,y,w,h})};
  if(o.hall){const hw=Math.max(5,Math.round(bw*.6));for(let j=by;j<by+bh;j++)mgEdge(G,'v',bx+hw,j,'wall');rooms.push({x:bx,y:by,w:hw,h:bh,hall:1});split(bx+hw,by,bw-hw,bh,1)}else split(bx,by,bw,bh,0);
  /* drzwi między sąsiednimi pokojami (każdy połączony) */
  const adj=(a,b)=>{const out=[];if(a.x+a.w===b.x||b.x+b.w===a.x){const ex=a.x+a.w===b.x?b.x:a.x;for(let y=Math.max(a.y,b.y);y<Math.min(a.y+a.h,b.y+b.h);y++)out.push(['v',ex,y])}
    if(a.y+a.h===b.y||b.y+b.h===a.y){const ey=a.y+a.h===b.y?b.y:a.y;for(let x=Math.max(a.x,b.x);x<Math.min(a.x+a.w,b.x+b.w);x++)out.push(['h',x,ey])}return out};
  const conn=new Set([0]);for(let it=0;it<rooms.length*3;it++){rooms.forEach((a,i)=>{if(!conn.has(i))return;rooms.forEach((b,j)=>{if(conn.has(j))return;const c=adj(a,b);if(c.length){const[d,x,y]=c[Math.floor(c.length/2)];mgEdge(G,d,x,y,rng()<.08?'locked':'door');conn.add(j)}})})}
  rooms.forEach((a,i)=>rooms.forEach((b,j)=>{if(j<=i||rng()>.15)return;const c=adj(a,b);if(c.length>2){const[d,x,y]=c[1];if(!G.e[d+':'+x+','+y]||G.e[d+':'+x+','+y]==='wall')mgEdge(G,d,x,y,'door')}}));
  /* wejście + okna */
  const ent=o.entry||'s',ex=bx+Math.floor(bw/2);if(ent==='s')mgEdge(G,'h',ex,by+bh,'door');else mgEdge(G,'v',bx,by+Math.floor(bh/2),'door');
  for(let x=bx+1;x<bx+bw-1;x+=3){if(rng()<.5&&G.e['h:'+x+','+by]==='wall')mgEdge(G,'h',x,by,'window');if(rng()<.4&&G.e['h:'+x+','+(by+bh)]==='wall')mgEdge(G,'h',x,by+bh,'window')}
  for(let y=by+1;y<by+bh-1;y+=3){if(rng()<.4&&G.e['v:'+bx+','+y]==='wall')mgEdge(G,'v',bx,y,'window');if(rng()<.4&&G.e['v:'+(bx+bw)+','+y]==='wall')mgEdge(G,'v',bx+bw,y,'window')}
  return rooms}
function mgFurnish(G,rng,rooms,kind){
  rooms.forEach((r,i)=>{const cx=r.x+Math.floor(r.w/2),cy=r.y+Math.floor(r.h/2);
    if(kind==='tavern'&&r.hall){for(let y=r.y+1;y<r.y+r.h-1;y+=3)for(let x=r.x+1;x<r.x+r.w-1;x+=3){mgObj(G,'table',x,y);if(rng()<.8)mgObj(G,'chair',x+1,y);if(rng()<.6)mgObj(G,'chair',x,y+1)}
      for(let y=r.y+1;y<r.y+r.h-1;y++)mgObj(G,'counter',r.x+r.w-1,y);mgObj(G,'brazier',r.x,r.y+Math.floor(r.h/2));mgSet(G,r.x+2,r.y+r.h-2,'carpet');return}
    if(kind==='temple'&&r.hall){mgRect(G,r.x,r.y,r.w,r.h,'tiles');for(let y=r.y+1;y<r.y+r.h-1;y+=2){mgObj(G,'pillar',r.x+1,y);mgObj(G,'pillar',r.x+r.w-2,y)}mgObj(G,'altar',r.x+Math.floor(r.w/2),r.y+1);mgObj(G,'brazier',r.x+Math.floor(r.w/2)-1,r.y+1);mgObj(G,'brazier',r.x+Math.floor(r.w/2)+1,r.y+1);
      for(let y=r.y+3;y<r.y+r.h-1;y+=2)for(let x=r.x+3;x<r.x+r.w-3;x++)if(x!==r.x+Math.floor(r.w/2))mgObj(G,'table',x,y);return}
    const roll=rng();
    if(r.w*r.h<=12){if(roll<.5){mgObj(G,'barrel',r.x,r.y);mgObj(G,'crate',r.x+r.w-1,r.y+r.h-1)}else{mgObj(G,'bed',r.x,r.y);mgObj(G,'chest',r.x+r.w-1,r.y)}}
    else if(roll<.3){mgObj(G,'bed',r.x,r.y);mgObj(G,'bed',r.x+2,r.y);mgObj(G,'chest',r.x+r.w-1,r.y+r.h-1);mgObj(G,'rug',cx,cy)}
    else if(roll<.55){mgObj(G,'table',cx,cy);mgObj(G,'chair',cx-1,cy);mgObj(G,'chair',cx+1,cy);for(let x=r.x;x<r.x+r.w;x+=2)if(rng()<.5)mgObj(G,'shelf',x,r.y)}
    else if(roll<.75){for(let k=0;k<4;k++)mgObj(G,rng()<.5?'barrel':'crate',r.x+Math.floor(rng()*r.w),r.y+Math.floor(rng()*r.h))}
    else{mgObj(G,'table',cx,cy);mgObj(G,'anvil',r.x,r.y)}
    if(rng()<.6)mgObj(G,rng()<.5?'lantern':'torch',r.x+Math.floor(rng()*r.w),r.y)})}
function mgOutdoorBase(G,rng,o){const nz=mgFbm(G.w,G.h,rng,8),nz2=mgFbm(G.w,G.h,rng,5);const base=o.base||'grass';
  for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){const v=nz(x,y);mgSet(G,x,y,v<.35&&o.dirt!==false?'dirt':base);if(o.brush!==false&&nz2(x,y)>.72)mgSet(G,x,y,'brush')}G.out=true;return nz}
function mgTrees(G,rng,dens,kind,avoid){const nz=mgFbm(G.w,G.h,rng,6);for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){if(avoid&&avoid(x,y))continue;if(nz(x,y)>1-dens&&rng()<.55&&mgFree(G,x,y)&&!['road','shallow','deep','deck'].includes(mgGet(G,x,y)))mgObj(G,typeof kind==='function'?kind(rng):kind,x,y)}}
function mgRoad(G,rng,horiz,wd){const pts=[];let p=horiz?Math.floor(G.h*(.3+rng()*.4)):Math.floor(G.w*(.3+rng()*.4));const n=horiz?G.w:G.h;
  for(let i=0;i<n;i++){if(rng()<.25)p+=rng()<.5?-1:1;p=Math.max(2,Math.min((horiz?G.h:G.w)-3-wd,p));for(let k=0;k<wd;k++){horiz?mgSet(G,i,p+k,'road'):mgSet(G,p+k,i,'road')}pts.push(p)}return pts}
function mgRiver(G,rng,horiz,wd){let p=horiz?Math.floor(G.h*(.3+rng()*.4)):Math.floor(G.w*(.3+rng()*.4));const n=horiz?G.w:G.h,pts=[];
  for(let i=0;i<n;i++){if(rng()<.35)p+=rng()<.5?-1:1;p=Math.max(1,Math.min((horiz?G.h:G.w)-2-wd,p));for(let k=-1;k<=wd;k++){const m=k<0||k===wd?'shallow':'deep';horiz?mgSet(G,i,p+k,m):mgSet(G,p+k,i,m)}pts.push(p)}return pts}
MG_GEN.outdoor=(G,rng,o)=>{mgOutdoorBase(G,rng,o);const cx=G.w/2,cy=G.h/2,cr=Math.min(G.w,G.h)*(o.clear??.28);
  mgTrees(G,rng,o.dens??.5,r=>r()<.15?'bush':'tree',(x,y)=>Math.hypot(x-cx,y-cy)<cr);
  mgShuffle(rng,mgCells(G,(x,y)=>mgFree(G,x,y))).slice(0,Math.round(G.w*G.h/90)).forEach(([x,y])=>mgObj(G,rng()<.5?'boulder':rng()<.5?'rocks':'log',x,y));
  if(rng()<.5){mgObj(G,'campfire',Math.floor(cx),Math.floor(cy))}
  G.sp.p=[[1,Math.floor(cy)]];G.sp.m=[[Math.floor(cx),Math.floor(cy)],[G.w-3,Math.floor(cy*0.6)],[G.w-3,Math.floor(cy*1.4)]]};
MG_GEN.road=(G,rng,o)=>{mgOutdoorBase(G,rng,o);const rp=mgRoad(G,rng,true,2);mgTrees(G,rng,o.dens??.55,r=>r()<.2?'bush':'tree',(x,y)=>Math.abs(y-rp[x]-.5)<3);
  mgShuffle(rng,mgCells(G,(x,y)=>mgFree(G,x,y))).slice(0,Math.round(G.w*G.h/110)).forEach(([x,y])=>mgObj(G,rng()<.5?'boulder':'log',x,y));
  const cx=Math.floor(G.w/2);mgObj(G,'cart',cx,rp[cx]);if(rng()<.6)mgObj(G,'crate',cx+1,rp[cx]+1);
  G.sp.p=[[1,rp[1]]];G.sp.m=[[cx,Math.max(1,rp[cx]-4)],[cx+3,Math.min(G.h-2,rp[cx]+5)],[G.w-3,rp[G.w-3]]]};
MG_GEN.river=(G,rng,o)=>{mgOutdoorBase(G,rng,o);const horiz=rng()<.5,rv=mgRiver(G,rng,!horiz,3);
  /* most */
  const bi=Math.floor((horiz?G.h:G.w)*(.35+rng()*.3));const p=rv[bi];for(let k=-2;k<=4;k++){for(let q=0;q<2;q++){horiz?mgSet(G,p+k,bi+q,'deck'):mgSet(G,bi+q,p+k,'deck')}}
  for(let k=-1;k<=3;k++){if(horiz){mgEdge(G,'h',p+k,bi,'fence');mgEdge(G,'h',p+k,bi+2,'fence')}else{mgEdge(G,'v',bi,p+k,'fence');mgEdge(G,'v',bi+2,p+k,'fence')}}
  mgTrees(G,rng,o.dens??.45,r=>r()<.25?'bush':'tree',(x,y)=>['shallow','deep','deck'].includes(mgGet(G,x,y)));
  mgCells(G,(x,y)=>mgGet(G,x,y)==='shallow').forEach(([x,y])=>{if(rng()<.12)mgObj(G,'reeds',x,y)});
  G.sp.p=horiz?[[Math.max(1,p-6),bi]]:[[bi,Math.max(1,p-6)]];G.sp.m=horiz?[[Math.min(G.w-2,p+9),bi],[Math.min(G.w-2,p+7),Math.max(1,bi-5)]]:[[bi,Math.min(G.h-2,p+9)],[Math.max(1,bi-5),Math.min(G.h-2,p+7)]]};
MG_GEN.swamp=(G,rng,o)=>{const nz=mgFbm(G.w,G.h,rng,6);G.out=true;for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){const v=nz(x,y);mgSet(G,x,y,v<.3?'deep':v<.45?'shallow':v<.6?'mud':'grass')}
  mgCells(G,(x,y)=>['shallow','mud'].includes(mgGet(G,x,y))).forEach(([x,y])=>{if(rng()<.1)mgObj(G,'reeds',x,y)});
  mgTrees(G,rng,.4,r=>r()<.5?'deadtree':'bush',(x,y)=>mgGet(G,x,y)!=='grass');
  const gr=mgCells(G,(x,y)=>mgGet(G,x,y)==='grass');gr.sort((a,b)=>a[0]-b[0]);G.sp.p=[gr[0]||[1,1]];G.sp.m=[gr[gr.length-1],gr[Math.floor(gr.length*.7)],gr[Math.floor(gr.length*.5)]].filter(Boolean)};
MG_GEN.camp=(G,rng,o)=>{mgOutdoorBase(G,rng,o);const cx=Math.floor(G.w/2),cy=Math.floor(G.h/2),R=Math.max(5,Math.floor(Math.min(G.w,G.h)*.33));
  mgDisk(G,cx,cy,R,'dirt');
  /* palisada (ściana z cienkich krawędzi wokół kwadratu) z bramą */
  const x0=cx-R,y0=cy-R,s=2*R;for(let i=0;i<s;i++){mgEdge(G,'h',x0+i,y0,'wall');mgEdge(G,'h',x0+i,y0+s,'wall');mgEdge(G,'v',x0,y0+i,'wall');mgEdge(G,'v',x0+s,y0+i,'wall')}
  mgEdge(G,'v',x0,cy,'door');mgEdge(G,'v',x0,cy-1,'door');
  mgObj(G,'campfire',cx,cy);const tents=[[cx-3,cy-3],[cx+3,cy-3],[cx-3,cy+3],[cx+3,cy+3],[cx,cy-R+2],[cx+R-2,cy]];tents.forEach(([x,y])=>{if(rng()<.85)mgObj(G,'tent',x,y)});
  for(let k=0;k<R*1.5;k++)mgObj(G,mgPick(rng,['crate','barrel','hay','log']),cx-R+1+Math.floor(rng()*(s-2)),cy-R+1+Math.floor(rng()*(s-2)));
  mgObj(G,'torch',x0+1,cy-2);mgObj(G,'torch',x0+1,cy+1);
  mgTrees(G,rng,.45,'tree',(x,y)=>x>=x0-1&&x<=x0+s&&y>=y0-1&&y<=y0+s);
  G.sp.p=[[Math.max(1,x0-5),cy]];G.sp.m=[[cx,cy+1],[cx+2,cy-2],[cx-2,cy+2]]};
MG_GEN.ruins=(G,rng,o)=>{mgOutdoorBase(G,rng,o);const n=2+Math.floor(rng()*3);
  for(let b=0;b<n;b++){const w=5+Math.floor(rng()*6),h=4+Math.floor(rng()*5),x=1+Math.floor(rng()*(G.w-w-2)),y=1+Math.floor(rng()*(G.h-h-2));mgRect(G,x,y,w,h,'stone');
    for(let i=0;i<w;i++){if(rng()<.65)mgEdge(G,'h',x+i,y,'wall');if(rng()<.65)mgEdge(G,'h',x+i,y+h,'wall')}for(let j=0;j<h;j++){if(rng()<.65)mgEdge(G,'v',x,y+j,'wall');if(rng()<.65)mgEdge(G,'v',x+w,y+j,'wall')}
    for(let k=0;k<w*h/4;k++)mgSet(G,x+Math.floor(rng()*w),y+Math.floor(rng()*h),'rubble');if(rng()<.6)mgObj(G,'pillar',x+1,y+1);if(rng()<.6)mgObj(G,'statue',x+w-2,y+h-2);if(rng()<.4)mgObj(G,'altar',x+Math.floor(w/2),y+1)}
  mgTrees(G,rng,.35,r=>r()<.4?'bush':'tree',(x,y)=>mgGet(G,x,y)==='stone'||mgGet(G,x,y)==='rubble');
  mgShuffle(rng,mgCells(G,(x,y)=>mgGet(G,x,y)==='stone')).slice(0,2).forEach(([x,y])=>G.hz.push({x,y,k:'trap'}));
  G.sp.p=[[1,Math.floor(G.h/2)]];G.sp.m=[[G.w-3,Math.floor(G.h/2)],[Math.floor(G.w/2),2],[Math.floor(G.w*.7),G.h-3]]};
MG_GEN.graveyard=(G,rng,o)=>{mgOutdoorBase(G,rng,Object.assign({brush:false},o));const x0=2,y0=2,w=G.w-4,h=G.h-4;
  for(let i=0;i<w;i++){mgEdge(G,'h',x0+i,y0,'fence');mgEdge(G,'h',x0+i,y0+h,'fence')}for(let j=0;j<h;j++){mgEdge(G,'v',x0,y0+j,'fence');mgEdge(G,'v',x0+w,y0+j,'fence')}
  const gy=y0+Math.floor(h/2);mgEdge(G,'v',x0,gy,'door');mgRect(G,x0,gy,Math.floor(w/2),1,'road');
  /* krypta */
  const cw=Math.min(8,Math.floor(w/3)),ch=Math.min(6,Math.floor(h/2.5)),cxx=x0+w-cw-2,cyy=y0+Math.floor((h-ch)/2);const rooms=mgBuilding(G,rng,cxx,cyy,cw,ch,{floor:'stone',entry:'w',min:3,depth:1});
  mgObj(G,'sarcophagus',cxx+Math.floor(cw/2),cyy+Math.floor(ch/2));mgObj(G,'brazier',cxx+1,cyy+1);mgObj(G,'stairs',cxx+cw-1,cyy+ch-1);
  for(let y=y0+2;y<y0+h-1;y+=2)for(let x=x0+2;x<cxx-2;x+=2){if(y===gy||y===gy+1)continue;if(rng()<.75)mgObj(G,'grave',x,y)}
  mgTrees(G,rng,.3,r=>r()<.5?'deadtree':'tree',(x,y)=>x>x0&&x<x0+w&&y>y0&&y<y0+h);mgObj(G,'lantern',x0+1,gy-1);
  G.sp.p=[[0,gy]];G.sp.m=[[cxx+2,cyy+2],[Math.floor(x0+w/2),gy-3],[Math.floor(x0+w/2),gy+3]];G.night=1};
MG_GEN.ship=(G,rng,o)=>{G.out=true;mgRect(G,0,0,G.w,G.h,'deep');const sw=Math.min(G.w-6,Math.max(14,Math.floor(G.w*.6))),sh=Math.min(G.h-4,Math.max(6,Math.floor(G.h*.35))),sx=Math.floor((G.w-sw)/2),sy=Math.floor(G.h*.15);
  const hull=(x0,y0,w,h)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){const t=(x-x0)/w,bow=t>.8?(t-.8)/.2:0,stern=t<.06?(.06-t)/.06:0,half=h/2,dy=Math.abs(y+.5-(y0+half));if(dy<=half*(1-bow*bow)-stern*.6)mgSet(G,x,y,'deck')}
    for(let y=y0-1;y<=y0+h;y++)for(let x=x0-1;x<=x0+w;x++){if(mgGet(G,x,y)!=='deck')continue;if(mgGet(G,x,y-1)!=='deck')mgEdge(G,'h',x,y,'fence');if(mgGet(G,x,y+1)!=='deck')mgEdge(G,'h',x,y+1,'fence');if(mgGet(G,x-1,y)!=='deck')mgEdge(G,'v',x,y,'fence');if(mgGet(G,x+1,y)!=='deck')mgEdge(G,'v',x+1,y,'fence')}
    [.3,.6].forEach(f=>mgObj(G,'mast',x0+Math.floor(w*f),y0+Math.floor(h/2)));for(let k=0;k<6;k++)mgObj(G,rng()<.5?'barrel':'crate',x0+2+Math.floor(rng()*(w-4)),y0+1+Math.floor(rng()*(h-2)));mgObj(G,'lantern',x0+2,y0+Math.floor(h/2))};
  hull(sx,sy,sw,sh);const two=o.two??rng()<.5;
  if(two){const s2y=sy+sh+2;if(s2y+sh<G.h){hull(sx+2,s2y,sw-4,sh);for(let k=0;k<3;k++){const x=sx+5+k*4;for(let y=sy+Math.floor(sh*.6);y<s2y+Math.floor(sh*.4);y++)if(mgGet(G,x,y)!=='deck')mgSet(G,x,y,'deck')}}}
  else{mgRect(G,0,G.h-4,G.w,4,'deck');for(let x=0;x<G.w;x++)mgEdge(G,'h',x,G.h-4,'fence');for(let x=sx+3;x<sx+5;x++)for(let y=sy+sh;y<G.h-4;y++)mgSet(G,x,y,'deck');mgEdge(G,'h',sx+3,G.h-4,'wall');for(let x=sx+3;x<sx+5;x++)delete G.e['h:'+x+','+(G.h-4)];
    for(let k=0;k<8;k++)mgObj(G,mgPick(rng,['crate','barrel','hay']),Math.floor(rng()*G.w),G.h-1-Math.floor(rng()*3))}
  Object.keys(G.e).forEach(k=>{if(G.e[k]!=='fence')return;const[d,xy]=k.split(':'),[x,y]=xy.split(',').map(Number);const a=mgGet(G,x,y),b=d==='h'?mgGet(G,x,y-1):mgGet(G,x-1,y);if(a==='deck'&&b==='deck')delete G.e[k]});
  const dk=mgCells(G,(x,y)=>mgGet(G,x,y)==='deck');dk.sort((a,b)=>b[1]-a[1]);G.sp.p=[dk[0]];G.sp.m=[[sx+Math.floor(sw*.5),sy+Math.floor(sh/2)],[sx+Math.floor(sw*.8),sy+Math.floor(sh/2)]]};
MG_GEN.desert=(G,rng,o)=>{const nz=mgFbm(G.w,G.h,rng,7);G.out=true;for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){const v=nz(x,y);mgSet(G,x,y,v>.66?'rubble':'sand')}
  const ox=Math.floor(G.w*(.3+rng()*.4)),oy=Math.floor(G.h*(.3+rng()*.4));mgDisk(G,ox,oy,3.2,'grass',rng,1.2);mgDisk(G,ox,oy,2,'shallow',rng,.8);mgDisk(G,ox,oy,1.2,'deep');
  for(let k=0;k<7;k++){const a=rng()*6.28;mgObj(G,'palm',Math.round(ox+Math.cos(a)*3.6),Math.round(oy+Math.sin(a)*3.6))}
  mgShuffle(rng,mgCells(G,(x,y)=>mgFree(G,x,y))).slice(0,Math.round(G.w*G.h/70)).forEach(([x,y])=>mgObj(G,rng()<.6?'rocks':rng()<.5?'boulder':'bones',x,y));
  if(rng()<.6){for(let k=0;k<4;k++)mgObj(G,'pillar',Math.floor(G.w*.75)+k*2,Math.floor(G.h*.25))}
  G.sp.p=[[1,Math.floor(G.h/2)]];G.sp.m=[[ox,oy+4],[G.w-3,Math.floor(G.h/2)],[Math.floor(G.w*.75),Math.floor(G.h*.25)+1]]};
MG_GEN.winter=(G,rng,o)=>{mgOutdoorBase(G,rng,Object.assign({base:'snow',dirt:false,brush:false},o));const nz=mgFbm(G.w,G.h,rng,9);
  for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){const v=nz(x,y);if(v<.32)mgSet(G,x,y,'ice')}
  mgTrees(G,rng,.45,'pine',(x,y)=>mgGet(G,x,y)==='ice');mgShuffle(rng,mgCells(G,(x,y)=>mgFree(G,x,y))).slice(0,Math.round(G.w*G.h/90)).forEach(([x,y])=>mgObj(G,rng()<.6?'boulder':'rocks',x,y));
  const fr=mgCells(G,(x,y)=>mgFree(G,x,y));fr.sort((a,b)=>a[0]-b[0]);G.sp.p=[fr[0]];G.sp.m=[fr[fr.length-1],fr[Math.floor(fr.length*.75)]]};
MG_GEN.arena=(G,rng,o)=>{mgRect(G,0,0,G.w,G.h,'rock');const cx=G.w/2,cy=G.h/2,rx=G.w/2-2,ry=G.h/2-2;
  for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){if(((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1)mgSet(G,x,y,'sand')}
  [[0,Math.floor(cy)],[G.w-1,Math.floor(cy)]].forEach(([x,y])=>{const dx=x?-1:1;let k=x;while(mgGet(G,k,y)!=='sand'&&mgIn(G,k,y)){mgSet(G,k,y,'stone');k+=dx}mgEdge(G,'v',x?x:1,y,'door')});
  for(let k=0;k<5;k++){const a=k/5*6.28+rng(),r=.45+rng()*.25;mgObj(G,rng()<.6?'pillar':'statue',Math.floor(cx+Math.cos(a)*rx*r),Math.floor(cy+Math.sin(a)*ry*r))}
  for(let k=0;k<Math.round(G.w*G.h/120);k++){const x=Math.floor(cx+(rng()-.5)*rx*1.6),y=Math.floor(cy+(rng()-.5)*ry*1.6);if(mgGet(G,x,y)==='sand')mgSet(G,x,y,'rubble')}
  mgObj(G,'brazier',Math.floor(cx),2);mgObj(G,'brazier',Math.floor(cx),G.h-3);G.sp.p=[[1,Math.floor(cy)]];G.sp.m=[[G.w-2,Math.floor(cy)]]};
MG_GEN.building=(G,rng,o,kind)=>{mgOutdoorBase(G,rng,o);const m=2,bw=G.w-2*m-1,bh=G.h-2*m-2;mgRect(G,Math.floor(G.w/2)-1,G.h-m-1,2,m+1,'road');
  const rooms=mgBuilding(G,rng,m,m,bw,bh,{floor:kind==='temple'?'tiles':'wood',hall:kind==='tavern'||kind==='temple',min:kind==='house'?3:4,depth:kind==='temple'?2:4,entry:'s'});
  mgFurnish(G,rng,rooms,kind);mgTrees(G,rng,.3,'tree',(x,y)=>x>=m-1&&x<=m+bw&&y>=m-1&&y<=m+bh+1);
  G.rooms=rooms;G.sp.p=[[Math.floor(G.w/2),G.h-1]];const rr=rooms.slice().sort((a,b)=>a.y-b.y);G.sp.m=rr.slice(0,3).map(r=>[r.x+Math.floor(r.w/2),r.y+Math.floor(r.h/2)])};
MG_GEN.tavern=(G,rng,o)=>MG_GEN.building(G,rng,o,'tavern');MG_GEN.temple=(G,rng,o)=>MG_GEN.building(G,rng,o,'temple');
MG_GEN.city=(G,rng,o)=>{mgRect(G,0,0,G.w,G.h,'road');G.out=true;const bl=[];
  /* bloki domów między ulicami */
  const xs=[0],ys=[0];for(let x=0;x<G.w;){x+=6+Math.floor(rng()*5);if(x<G.w-3)xs.push(x)}for(let y=0;y<G.h;){y+=5+Math.floor(rng()*4);if(y<G.h-3)ys.push(y)}xs.push(G.w);ys.push(G.h);
  const px=Math.floor(xs.length/2),py=Math.floor(ys.length/2);
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){const x0=xs[i]+(i?1:0)+1,y0=ys[j]+(j?1:0)+1,x1=xs[i+1]-1,y1=ys[j+1]-1;if(x1-x0<2||y1-y0<2)continue;
    if(i===px-1&&j===py-1){mgRect(G,x0-1,y0-1,x1-x0+2,y1-y0+2,'stone');mgObj(G,rng()<.5?'fountain':'well',Math.floor((x0+x1)/2),Math.floor((y0+y1)/2));for(let k=0;k<4;k++)mgObj(G,'stall',x0+Math.floor(rng()*(x1-x0)),y0+Math.floor(rng()*(y1-y0)));G.plaza=[Math.floor((x0+x1)/2),Math.floor((y0+y1)/2)];continue}
    /* blok dzielony na kamienice (dachy) z alejką */
    let x=x0;while(x<x1){const w=Math.min(x1-x,2+Math.floor(rng()*3));if(rng()<.12){x+=w;continue}for(let yy=y0;yy<y1;yy++)for(let xx=x;xx<x+w;xx++)mgSet(G,xx,yy,'roof');bl.push([x,y0,w,y1-y0]);x+=w}}
  G.houses=bl;
  /* jedno budynek z wnętrzem (np. sklep) */
  const big=bl.filter(b=>b[2]>=3&&b[3]>=3).sort((a,b)=>b[2]*b[3]-a[2]*a[3])[0];if(big){mgRect(G,big[0],big[1],big[2],big[3],'wood');mgBuilding(G,rng,big[0],big[1],big[2],big[3],{floor:'wood',min:3,depth:1,entry:'s'});mgObj(G,'counter',big[0]+1,big[1]+1);mgObj(G,'barrel',big[0],big[1])}
  for(let k=0;k<Math.round(G.w*G.h/80);k++){const x=Math.floor(rng()*G.w),y=Math.floor(rng()*G.h);if(mgGet(G,x,y)==='road')mgObj(G,mgPick(rng,['crate','barrel','cart','hay']),x,y)}
  for(let i=1;i<xs.length-1;i++)for(let j=1;j<ys.length-1;j++)if(rng()<.6)mgObj(G,'lantern',xs[i],ys[j]);
  G.sp.p=[[0,ys[1]||1]];G.sp.m=[G.plaza||[Math.floor(G.w/2),Math.floor(G.h/2)],[G.w-1,ys[ys.length-2]||G.h-2]];G.night=0};
MG_GEN.house=(G,rng,o)=>MG_GEN.building(G,rng,o,'house');
/* ---------------- składanie ---------------- */
function mgMake(o){const rng=mgRng(o.seed),G=mgNew(o.w,o.h,['dungeon','cave','arena'].includes(o.type)?'rock':'grass');G.type=o.type;G.seed=o.seed;
  (MG_GEN[o.type]||MG_GEN.dungeon)(G,rng,o);
  /* sprzątanie: obiekty na ścianach/wodzie głębokiej */
  G.o=G.o.filter(q=>!mgSolid(G,q.x,q.y)&&!['deep','chasm','lava'].includes(mgGet(G,q.x,q.y)));
  /* pułapki: parametry wg poziomu */
  const lv=o.lvl||3,mul=lv>=11?4:lv>=5?2:1,TR=[{n:'trapPit',sv:'dex',dc:13,d:'2d10',t:'bludgeoning'},{n:'trapNeedle',sv:'con',dc:13,d:'2d10',t:'poison'},{n:'trapFire',sv:'dex',dc:14,d:'3d6',t:'fire'},{n:'trapBlades',sv:'dex',dc:13,d:'2d10',t:'slashing'},{n:'trapNet',sv:'dex',dc:12,d:'',t:'',fx:'restrained'},{n:'trapRocks',sv:'dex',dc:14,d:'2d10',t:'bludgeoning'}];
  G.hz.forEach(h=>{if(h.k==='trap'&&!h.n){const t=mgPick(rng,TR);Object.assign(h,{n:t.n,sv:t.sv,dc:t.dc+(lv>=5?2:0)+(lv>=11?2:0),d:t.d?t.d.replace(/^(\d+)/,m=>String(+m*mul)):'',t:t.t,fx:t.fx||'',hid:1})}});
  return G}
addI18n({trapPit:'Hidden pit',trapNeedle:'Poison needle',trapFire:'Fire jet',trapBlades:'Swinging blades',trapNet:'Falling net',trapRocks:'Falling rocks'},
 {trapPit:'Ukryty dół',trapNeedle:'Zatruta igła',trapFire:'Strumień ognia',trapBlades:'Wahadłowe ostrza',trapNet:'Spadająca sieć',trapRocks:'Spadające kamienie'});
