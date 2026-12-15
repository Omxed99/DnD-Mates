/* ================= v23: budynki z kilku skrzydeł (L, T, U, krzyż), różne wnętrza, nieregularny cmentarz, miasto z rynkiem i kamienicami ================= */
if(!MAT_IDS.includes('field')){MM.field={out:1};MAT_IDS.push('field');MG_MI.field=MAT_IDS.length-1}
(()=>{
const pick=mgPick,shuf=mgShuffle,EK=(x,y,dx,dy)=>dx===1?'v:'+(x+1)+','+y:dx===-1?'v:'+x+','+y:dy===1?'h:'+x+','+(y+1):'h:'+x+','+y;
const inR=(r,x,y)=>r.cells.has(x+','+y);
function wallCells(G,r){const out=[];r.cells.forEach(k=>{const[x,y]=k.split(',').map(Number);let wall=false,door=false;[[0,-1],[0,1],[-1,0],[1,0]].forEach(([dx,dy])=>{const e=G.e[EK(x,y,dx,dy)];if(e==='door'||e==='locked'||e==='secret')door=true;else if(e||!inR(r,x+dx,y+dy))wall=true});
  if(wall&&!door&&!G.o.some(o=>o.x===x&&o.y===y))out.push([x,y])});return out}
const freeIn=(G,r)=>[...r.cells].map(k=>k.split(',').map(Number)).filter(([x,y])=>!G.o.some(o=>o.x===x&&o.y===y));
function along(G,r,t,n,rng,side){let c=wallCells(G,r);if(side==='top')c=c.filter(([x,y])=>y===r.y);if(side==='bottom')c=c.filter(([x,y])=>y===r.y+r.h-1);if(side==='left')c=c.filter(([x,y])=>x===r.x);if(side==='right')c=c.filter(([x,y])=>x===r.x+r.w-1);shuf(rng,c).slice(0,n).forEach(([x,y])=>mgObj(G,t,x,y))}
/* ---------- budowniczy: skrzydła → obrys → pokoje → połączenia ---------- */
function bld(G,rng,wings,o){o=o||{};const W=G.w,id=new Int16Array(W*G.h).fill(-1);
  wings.forEach((r,i)=>{for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)if(mgIn(G,x,y)&&id[y*W+x]<0){id[y*W+x]=i;mgSet(G,x,y,r.mat||o.mat||'wood')}});
  const inB=(x,y)=>mgIn(G,x,y)&&id[y*W+x]>=0,wid=(x,y)=>inB(x,y)?id[y*W+x]:-1;
  for(let y=0;y<G.h;y++)for(let x=0;x<W;x++){if(!inB(x,y))continue;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{if(!inB(x+dx,y+dy))G.e[EK(x,y,dx,dy)]='wall';else if(wid(x+dx,y+dy)!==wid(x,y)&&(dx>0||dy>0))G.e[EK(x,y,dx,dy)]='wall'})}
  /* podział skrzydeł na pokoje */
  const rooms=[];wings.forEach((r,i)=>{const mine=(x,y)=>wid(x,y)===i;
    const wall=(d,x,y)=>{const a=d==='v'?[x-1,y]:[x,y-1];if(mine(x,y)&&mine(a[0],a[1]))G.e[d+':'+x+','+y]='wall'};
    if(r.corridor){/* korytarz wzdłuż dłuższego boku, pokoje po obu stronach */const hz=r.w>=r.h,cy=hz?r.y+Math.floor(r.h/2):r.x+Math.floor(r.w/2),len=hz?r.w:r.h,st=hz?r.x:r.y,rw=r.roomW||3;
      for(let i2=0;i2<len;i2++){if(hz){wall('h',st+i2,cy);wall('h',st+i2,cy+1)}else{wall('v',cy,st+i2);wall('v',cy+1,st+i2)}}
      const cor={x:hz?r.x:cy,y:hz?cy:r.y,w:hz?r.w:1,h:hz?1:r.h,role:'corridor'};rooms.push(cor);
      [[hz?r.y:r.x,cy-(hz?r.y:r.x)],[cy+1,(hz?r.y+r.h:r.x+r.w)-cy-1]].forEach(([s0,dep])=>{if(dep<2)return;for(let a=st;a<st+len;a+=rw){const w2=Math.min(rw,st+len-a);if(w2<2)continue;
        if(a>st){for(let k=0;k<dep;k++){if(hz)wall('v',a,s0+k);else wall('h',s0+k,a)}}rooms.push(hz?{x:a,y:s0,w:w2,h:dep,role:r.sub||'bedroom'}:{x:s0,y:a,w:dep,h:w2,role:r.sub||'bedroom'})}});return}
    const min=r.min||3,maxD=r.depth??3;const split=(x,y,w,h,d)=>{const can=w>=min*2||h>=min*2;if(r.noSplit||d>=maxD||!can||(d>0&&rng()<.22)){rooms.push({x,y,w,h,role:d===0?r.role:null});return}
      const vert=w>h?true:h>w?false:rng()<.5;if(vert&&w>=min*2){const s=x+min+Math.floor(rng()*(w-2*min+1));for(let j=y;j<y+h;j++)wall('v',s,j);split(x,y,s-x,h,d+1);split(s,y,x+w-s,h,d+1)}
      else if(h>=min*2){const s=y+min+Math.floor(rng()*(h-2*min+1));for(let i2=x;i2<x+w;i2++)wall('h',i2,s);split(x,y,w,s-y,d+1);split(x,s,w,y+h-s,d+1)}else rooms.push({x,y,w,h,role:null})};
    if(r.keep){/* główna sala zostaje w całości, a reszta skrzydła jest dzielona */const k=r.keep;rooms.push({x:k.x,y:k.y,w:k.w,h:k.h,role:r.role,main:1});
      if(k.w<r.w){const sx=k.x===r.x?r.x+k.w:r.x;const sw=r.w-k.w;for(let j=r.y;j<r.y+r.h;j++)wall('v',k.x===r.x?r.x+k.w:k.x,j);split(sx,r.y,sw,r.h,1)}
      else if(k.h<r.h){const sy=k.y===r.y?r.y+k.h:r.y;const sh=r.h-k.h;for(let i2=r.x;i2<r.x+r.w;i2++)wall('h',i2,k.y===r.y?r.y+k.h:k.y);split(r.x,sy,r.w,sh,1)}}
    else split(r.x,r.y,r.w,r.h,0)});
  rooms.forEach(r=>{r.cells=new Set();for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)if(inB(x,y))r.cells.add(x+','+y);r.cx=r.x+Math.floor(r.w/2);r.cy=r.y+Math.floor(r.h/2)});
  /* wejście */
  const ent=o.entry;if(ent)G.e[EK(ent[0],ent[1],ent[2],ent[3])]='door';
  /* połączenia: każdy pokój osiągalny od wejścia */
  const start=ent?[ent[0],ent[1]]:[wings[0].x,wings[0].y];
  for(let it=0;it<300;it++){const seen=new Uint8Array(W*G.h),q=[start];seen[start[1]*W+start[0]]=1;for(let h=0;h<q.length;h++){const[x,y]=q[h];[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const nx=x+dx,ny=y+dy;if(!inB(nx,ny)||seen[ny*W+nx])return;const e=G.e[EK(x,y,dx,dy)];if(e&&e!=='door'&&e!=='locked'&&e!=='secret')return;seen[ny*W+nx]=1;q.push([nx,ny])})}
    const cand=[];q.forEach(([x,y])=>[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const nx=x+dx,ny=y+dy;if(inB(nx,ny)&&!seen[ny*W+nx]&&G.e[EK(x,y,dx,dy)]==='wall')cand.push([x,y,dx,dy])}));if(!cand.length)break;
    const good=cand.filter(([x,y,dx,dy])=>{const k=EK(x,y,dx,dy);const near=[[dy,dx],[-dy,-dx]].some(([a,b])=>{const e=G.e[EK(x+a,y+b,dx,dy)];return e==='door'||e==='locked'});return!near});const c=pick(rng,good.length?good:cand);G.e[EK(c[0],c[1],c[2],c[3])]='door'}
  /* okna na zewnętrznych ścianach */
  for(let y=0;y<G.h;y++)for(let x=0;x<W;x++){if(!inB(x,y))continue;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{if(inB(x+dx,y+dy))return;const k=EK(x,y,dx,dy);if(G.e[k]==='wall'&&rng()<(o.win??.22)&&(x+y)%2)G.e[k]='window'})}
  return{rooms,inB,id}}
/* droga od drzwi do krawędzi mapy */
function roadFrom(G,x,y,dx,dy,mat){let cx=x+dx,cy=y+dy;for(let i=0;i<80&&mgIn(G,cx,cy);i++){if(mgGet(G,cx,cy)==='wood'||mgGet(G,cx,cy)==='tiles'||mgGet(G,cx,cy)==='stone'&&i>0&&G.e[EK(cx-dx,cy-dy,dx,dy)])break;mgSet(G,cx,cy,mat||'road');if(dx)mgSet(G,cx,cy+1,mat||'road');else mgSet(G,cx+1,cy,mat||'road');cx+=dx;cy+=dy}}
/* ---------- wyposażenie wg roli ---------- */
function scatterTables(G,r,rng,withCandles){const fr=freeIn(G,r).filter(([x,y])=>x>r.x&&x<r.x+r.w-1&&y>r.y&&y<r.y+r.h-1);shuf(rng,fr);const placed=[];
  fr.forEach(([x,y])=>{if(placed.some(([a,b])=>Math.abs(a-x)<3&&Math.abs(b-y)<3))return;placed.push([x,y]);mgObj(G,'table',x,y);[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{if(rng()<.6&&inR(r,x+a,y+b))mgObj(G,'chair',x+a,y+b)});if(withCandles&&rng()<.6)mgObj(G,'candles',x+1,y+1)})}
function furnish(G,r,rng){const fr=()=>freeIn(G,r);switch(r.role){
  case 'taproom':{/* lada w kształcie L w rogu, kominek na ścianie, stoły rozrzucone, schody */const right=rng()<.5,cx0=right?r.x+r.w-2:r.x+1;for(let y=r.y;y<r.y+Math.min(r.h-1,4);y++)mgObj(G,'counter',cx0,y);for(let x=Math.min(cx0,right?r.x+r.w-1:r.x);x<=Math.max(cx0,right?r.x+r.w-1:r.x);x++)mgObj(G,'counter',x,r.y+Math.min(r.h-1,4));
    for(let y=r.y;y<r.y+3;y++)mgObj(G,'barrel',right?r.x+r.w-1:r.x,y);mgObj(G,'fireplace',right?r.x:r.x+r.w-1,r.cy);mgObj(G,'stairs',right?r.x:r.x+r.w-1,r.y+r.h-1);scatterTables(G,r,rng,true);along(G,r,'lantern',2,rng);mgObj(G,'rug',r.cx,r.cy);break}
  case 'kitchen':mgObj(G,'fireplace',r.x,r.y);mgObj(G,'cauldron',r.x+1,r.y);mgObj(G,'table',r.cx,r.cy);along(G,r,'barrel',2,rng);along(G,r,'shelf',2,rng);along(G,r,'crate',1,rng);break;
  case 'bedroom':along(G,r,'bed',r.w*r.h>14?2:1,rng);along(G,r,'chest',1,rng);if(r.w*r.h>8)mgObj(G,'rug',r.cx,r.cy);mgObj(G,'candles',r.x,r.y);break;
  case 'storage':case 'pantry':along(G,r,'crate',Math.round(wallCells(G,r).length*.45),rng);along(G,r,'barrel',2,rng);if(r.role==='pantry')along(G,r,'shelf',2,rng);break;
  case 'living':mgObj(G,'fireplace',r.x+(rng()<.5?0:r.w-1),r.y);mgObj(G,'table',r.cx,r.cy);mgObj(G,'chair',r.cx-1,r.cy);mgObj(G,'chair',r.cx+1,r.cy);mgObj(G,'rug',r.cx,r.cy+1);along(G,r,'shelf',1,rng);along(G,r,'chest',1,rng);break;
  case 'library':along(G,r,'shelf',Math.round(wallCells(G,r).length*.65),rng);mgObj(G,'table',r.cx,r.cy);mgObj(G,'chair',r.cx,r.cy+1);mgObj(G,'candles',r.cx+1,r.cy);mgObj(G,'bookpile',r.cx-1,r.cy);break;
  case 'dining':{const hz=r.w>=r.h;for(let i=1;i<(hz?r.w:r.h)-1;i++){const x=hz?r.x+i:r.cx,y=hz?r.cy:r.y+i;mgObj(G,'table',x,y);if(hz){mgObj(G,'chair',x,y-1);mgObj(G,'chair',x,y+1)}else{mgObj(G,'chair',x-1,y);mgObj(G,'chair',x+1,y)}if(i%2)mgObj(G,'candles',x,y)}mgObj(G,'fireplace',r.x,r.y);break}
  case 'study':mgObj(G,'table',r.cx,r.cy);mgObj(G,'chair',r.cx,r.cy+1);along(G,r,'shelf',2,rng);along(G,r,'chest',1,rng);mgObj(G,'candles',r.cx+1,r.cy);break;
  case 'gallery':along(G,r,'statue',Math.round(wallCells(G,r).length*.3),rng);mgObj(G,'rug',r.cx,r.cy);break;
  case 'entry':along(G,r,'rack',1,rng);mgObj(G,'rug',r.cx,r.cy);mgObj(G,'lantern',r.x,r.y);break;
  case 'stable':for(let x=r.x;x<r.x+r.w;x+=2)mgObj(G,'hay',x,r.y);along(G,r,'barrel',1,rng);mgObj(G,'cart',r.cx,r.y+r.h-1);break;
  case 'chapel':mgObj(G,'altar',r.cx,r.y);mgObj(G,'candles',r.cx-1,r.y);mgObj(G,'candles',r.cx+1,r.y);mgObj(G,'statue',r.x,r.y+r.h-1);break;
  case 'sacristy':along(G,r,'shelf',2,rng);along(G,r,'chest',2,rng);mgObj(G,'table',r.cx,r.cy);break;
  case 'tower':mgObj(G,'stairs',r.cx,r.cy);break;
  case 'corridor':if(rng()<.6)along(G,r,'lantern',1,rng);break;
  default:if(rng()<.6)along(G,r,rng()<.5?'crate':'barrel',2,rng)}}
/* ---------- kształty ---------- */
function shapeWings(rng,bx,by,bw,bh,kind){const s=pick(rng,kind==='house'?['L','L','rect','T']:kind==='manor'?['U','H','L','T']:['L','T','U','rect','L']);const W2=Math.floor(bw*.5),H2=Math.floor(bh*.5);
  switch(s){case 'L':{const fx=rng()<.5,fy=rng()<.5;const a={x:bx,y:by,w:bw,h:Math.max(4,Math.floor(bh*.5))},b={x:fx?bx+bw-Math.max(4,Math.floor(bw*.4)):bx,y:by,w:Math.max(4,Math.floor(bw*.4)),h:bh};if(fy){a.y=by+bh-a.h}return{shape:s,wings:[a,b]}}
    case 'T':{const a={x:bx,y:by,w:bw,h:Math.max(4,Math.floor(bh*.45))},b={x:bx+Math.floor((bw-Math.max(4,Math.floor(bw*.4)))/2),y:by,w:Math.max(4,Math.floor(bw*.4)),h:bh};if(rng()<.5)a.y=by+bh-a.h;return{shape:s,wings:[a,b]}}
    case 'U':{const ww=Math.max(4,Math.floor(bw*.3)),a={x:bx,y:by,w:bw,h:Math.max(4,Math.floor(bh*.4))},b={x:bx,y:by,w:ww,h:bh},c={x:bx+bw-ww,y:by,w:ww,h:bh};return{shape:s,wings:[a,b,c],court:{x:bx+ww,y:by+a.h,w:bw-2*ww,h:bh-a.h}}}
    case 'H':{const ww=Math.max(4,Math.floor(bw*.28)),hh=Math.max(4,Math.floor(bh*.36));return{shape:s,wings:[{x:bx+ww,y:by+Math.floor((bh-hh)/2),w:bw-2*ww,h:hh},{x:bx,y:by,w:ww,h:bh},{x:bx+bw-ww,y:by,w:ww,h:bh}]}}
    default:return{shape:'rect',wings:[{x:bx,y:by,w:bw,h:bh}]}}}
/* ---------- typy budynków ---------- */
function yard(G,rng,inB,kind){const fr=mgCells(G,(x,y)=>!inB(x,y)&&mgGet(G,x,y)!=='road'&&mgFree(G,x,y));
  if(kind!=='temple'){/* ogródek warzywny */const gx=pick(rng,fr);if(gx){const gw=4+Math.floor(rng()*3),gh=3+Math.floor(rng()*2);let ok=true;for(let y=gx[1];y<gx[1]+gh;y++)for(let x=gx[0];x<gx[0]+gw;x++)if(!mgIn(G,x,y)||inB(x,y)||mgGet(G,x,y)==='road')ok=false;
    if(ok){for(let y=gx[1];y<gx[1]+gh;y++)for(let x=gx[0];x<gx[0]+gw;x++)mgSet(G,x,y,'field');for(let x=gx[0];x<gx[0]+gw;x++){mgEdge(G,'h',x,gx[1],'fence');mgEdge(G,'h',x,gx[1]+gh,'fence')}for(let y=gx[1];y<gx[1]+gh;y++){mgEdge(G,'v',gx[0],y,'fence');mgEdge(G,'v',gx[0]+gw,y,'fence')}delete G.e['h:'+gx[0]+','+(gx[1]+gh)]}}}
  shuf(rng,fr).slice(0,4).forEach(([x,y],i)=>{if(!inB(x,y)&&mgFree(G,x,y))mgObj(G,['well','woodpile','hay','cart'][i],x,y)})}
function house2(G,rng,o,kind){mgOutdoorBase(G,rng,Object.assign({},o,{brush:false}));const big=kind!=='house';
  const bw=big?Math.min(G.w-6,Math.max(14,Math.floor(G.w*.72))):Math.min(G.w-8,Math.max(9,Math.floor(G.w*.42))),bh=big?Math.min(G.h-6,Math.max(10,Math.floor(G.h*.68))):Math.min(G.h-7,Math.max(7,Math.floor(G.h*.48)));
  const bx=Math.floor((G.w-bw)/2)+(big?0:Math.floor((rng()-.5)*4)),by=Math.floor((G.h-bh)/2)-1;const sh=shapeWings(rng,bx,by,bw,bh,kind==='building'?'manor':kind);
  const wings=sh.wings;let roles;
  if(kind==='tavern'){wings[0].role='taproom';wings[0].noSplit=wings[0].w*wings[0].h<=110;if(!wings[0].noSplit)wings[0].keep={x:wings[0].x,y:wings[0].y,w:Math.max(7,Math.floor(wings[0].w*.65)),h:wings[0].h};
    if(wings[1]){wings[1].corridor=wings[1].w>=7||wings[1].h>=7;wings[1].sub='bedroom'}if(wings[2])wings[2].role='stable'}
  else if(kind==='building'){wings[0].role='hall';wings[0].keep={x:wings[0].x,y:wings[0].y,w:Math.max(5,Math.floor(wings[0].w*.4)),h:wings[0].h};wings.slice(1).forEach(w=>{if(w.w>=8||w.h>=8){w.corridor=true;w.sub=null}})}
  else{wings[0].role='living';wings[0].depth=2;wings.forEach(w=>{w.min=3})}
  /* wejście na dole głównego skrzydła */
  const w0=wings[0],ex=w0.x+Math.floor(w0.w/2),downFree=w0.y+w0.h<=G.h-2;const entry=downFree?[ex,w0.y+w0.h-1,0,1]:[ex,w0.y,0,-1];
  const B=bld(G,rng,wings,{mat:'wood',entry,win:.25});const rooms=B.rooms;
  const plan={tavern:['kitchen','storage','pantry','bedroom'],building:['dining','library','study','gallery','bedroom','bedroom','kitchen','storage','entry'],house:['bedroom','pantry','storage','bedroom']}[kind]||['storage'];let pi=0;
  const mainRole={tavern:'taproom',building:'entry',house:'living'}[kind];const cand=rooms.filter(r=>r.role!=='corridor'&&r.role!=='bedroom'||r.main);
  const main=rooms.find(r=>r.main)||rooms.filter(r=>r.role!=='corridor'&&B.id[r.cy*G.w+r.cx]===0).sort((a,b)=>b.cells.size-a.cells.size)[0];if(main)main.role=mainRole;
  rooms.forEach(r=>{if(r.role==='hall'||r.role==='living'&&r!==main||r.role==='taproom'&&r!==main)r.role=null;if(!r.role){r.role=r.w*r.h<=4?'storage':plan[pi++%plan.length]}});
  rooms.forEach(r=>furnish(G,r,rng));
  if(sh.court){for(let y=sh.court.y;y<sh.court.y+sh.court.h;y++)for(let x=sh.court.x;x<sh.court.x+sh.court.w;x++)if(!B.inB(x,y))mgSet(G,x,y,'grass');mgObj(G,'fountain',sh.court.x+Math.floor(sh.court.w/2),sh.court.y+Math.floor(sh.court.h/2));
    for(let k=0;k<4;k++){const x=sh.court.x+1+Math.floor(rng()*Math.max(1,sh.court.w-2)),y=sh.court.y+1+Math.floor(rng()*Math.max(1,sh.court.h-2));if(!B.inB(x,y))mgObj(G,'bush',x,y)}}
  roadFrom(G,entry[0],entry[1],entry[2],entry[3],kind==='house'?'dirt':'road');
  yard(G,rng,B.inB,kind);mgTrees(G,rng,.3,r=>r()<.3?'bush':'tree',(x,y)=>B.inB(x,y)||Math.abs(x-ex)<3||(sh.court&&x>=sh.court.x&&x<sh.court.x+sh.court.w&&y>=sh.court.y&&y<sh.court.y+sh.court.h));
  G.rooms=rooms;G.sp.p=[[ex,entry[3]>0?G.h-1:0]];G.sp.m=rooms.filter(r=>r.role!=='corridor').slice(0,3).map(r=>[r.cx,r.cy])}
function temple2(G,rng,o){mgOutdoorBase(G,rng,Object.assign({},o,{brush:false}));const hz=rng()<.5;/* hz: nawa pozioma */
  const L=hz?Math.min(G.w-6,Math.max(16,Math.floor(G.w*.7))):Math.min(G.h-4,Math.max(14,Math.floor(G.h*.82))),Wd=Math.max(6,Math.min(9,Math.floor((hz?G.h:G.w)*.34)));
  const cx=Math.floor(G.w/2),cy=Math.floor(G.h/2),wings=[];
  const nave=hz?{x:cx-Math.floor(L/2),y:cy-Math.floor(Wd/2),w:L,h:Wd}:{x:cx-Math.floor(Wd/2),y:cy-Math.floor(L/2),w:Wd,h:L};nave.mat='tiles';nave.noSplit=true;nave.role='nave';wings.push(nave);
  const apse=Math.max(3,Math.floor(Wd*.6)),apD=3;/* absyda na końcu przy ołtarzu: wschód (prawo) albo północ */
  const ap=hz?{x:nave.x+nave.w,y:cy-Math.floor(apse/2),w:apD,h:apse}:{x:cx-Math.floor(apse/2),y:nave.y-apD,w:apse,h:apD};ap.mat='tiles';ap.noSplit=true;ap.role='apse';if(mgIn(G,ap.x,ap.y)&&mgIn(G,ap.x+ap.w-1,ap.y+ap.h-1))wings.push(ap);
  if(rng()<.65){/* transept: kaplice po bokach */const tw=4,tl=4;const at=hz?nave.x+Math.floor(L*.68):nave.y+Math.floor(L*.3);
    const t1=hz?{x:at,y:nave.y-tl,w:tw,h:tl}:{x:nave.x-tl,y:at,w:tl,h:tw},t2=hz?{x:at,y:nave.y+nave.h,w:tw,h:tl}:{x:nave.x+nave.w,y:at,w:tl,h:tw};[t1,t2].forEach(t=>{t.mat='tiles';t.role='chapel';t.noSplit=true;if(mgIn(G,t.x,t.y)&&mgIn(G,t.x+t.w-1,t.y+t.h-1))wings.push(t)})}
  /* zakrystia przy absydzie i dzwonnica przy wejściu */
  const sac=hz?{x:nave.x+nave.w-5,y:nave.y+nave.h,w:5,h:3}:{x:nave.x+nave.w,y:nave.y,w:3,h:5};sac.role='sacristy';sac.noSplit=true;if(!wings.some(w=>w.role==='chapel'&&(hz?w.y===nave.y+nave.h:w.x===nave.x+nave.w))&&mgIn(G,sac.x+sac.w-1,sac.y+sac.h-1))wings.push(sac);
  const tow=hz?{x:nave.x-3,y:nave.y+(rng()<.5?0:nave.h-3),w:3,h:3}:{x:nave.x+(rng()<.5?0:nave.w-3),y:nave.y+nave.h,w:3,h:3};tow.role='tower';tow.mat='stone';tow.noSplit=true;if(mgIn(G,tow.x,tow.y)&&mgIn(G,tow.x+2,tow.y+2))wings.push(tow);
  const entry=hz?[nave.x,cy,-1,0]:[cx,nave.y+nave.h-1,0,1];const B=bld(G,rng,wings,{mat:'tiles',entry,win:.35});
  /* wnętrze nawy: kolumny wzdłuż naw bocznych, ławki w poprzek, chodnik do ołtarza */
  const along2=(f)=>{for(let i=0;i<L;i++)f(i)};
  along2(i=>{const x=hz?nave.x+i:cx,y=hz?cy:nave.y+i;mgSet(G,x,y,'carpet')});
  for(let i=2;i<L-1;i+=2){const p1=hz?[nave.x+i,nave.y+1]:[nave.x+1,nave.y+i],p2=hz?[nave.x+i,nave.y+nave.h-2]:[nave.x+nave.w-2,nave.y+i];mgObj(G,'pillar',p1[0],p1[1]);mgObj(G,'pillar',p2[0],p2[1])}
  for(let i=1;i<L-4;i+=2){for(let k=2;k<Wd-2;k++){const x=hz?nave.x+i:nave.x+k,y=hz?nave.y+k:nave.y+nave.h-1-i;if(hz?y===cy:x===cx)continue;mgObj(G,'pew',x,y)}}
  const alt=hz?[nave.x+nave.w-1,cy]:[cx,nave.y];if(wings.includes(ap)){const a2=hz?[ap.x+1,cy]:[cx,ap.y+1];mgObj(G,'altar',a2[0],a2[1]);mgObj(G,'candles',a2[0]+(hz?0:-1),a2[1]+(hz?-1:0));mgObj(G,'candles',a2[0]+(hz?0:1),a2[1]+(hz?1:0))}else mgObj(G,'altar',alt[0],alt[1]);
  mgObj(G,'brazier',alt[0]+(hz?0:-2),alt[1]+(hz?-2:0));mgObj(G,'brazier',alt[0]+(hz?0:2),alt[1]+(hz?2:0));
  B.rooms.forEach(r=>{if(r.role==='chapel'||r.role==='sacristy'||r.role==='tower')furnish(G,r,rng)});
  roadFrom(G,entry[0],entry[1],entry[2],entry[3],'road');
  /* przykościelny cmentarzyk */const gr=mgCells(G,(x,y)=>!B.inB(x,y)&&mgFree(G,x,y)&&mgGet(G,x,y)!=='road');shuf(rng,gr).slice(0,10).forEach(([x,y])=>{let ok=true;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(B.inB(x+i,y+j))ok=false;if(ok)mgObj(G,'grave',x,y)});
  mgTrees(G,rng,.25,r=>r()<.4?'bush':'tree',(x,y)=>{for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(B.inB(x+i,y+j))return true;return mgGet(G,x,y)==='road'});
  G.rooms=B.rooms;G.sp.p=[hz?[0,cy]:[cx,G.h-1]];G.sp.m=[[alt[0]+(hz?-2:0),alt[1]+(hz?0:2)],[nave.x+Math.floor(nave.w/2),nave.y+Math.floor(nave.h/2)]]}
MG_GEN.house=(G,rng,o)=>house2(G,rng,o,'house');MG_GEN.tavern=(G,rng,o)=>house2(G,rng,o,'tavern');MG_GEN.building=(G,rng,o)=>house2(G,rng,o,'building');MG_GEN.temple=(G,rng,o)=>temple2(G,rng,o);
/* ---------- cmentarz: nieregularny płot, kwatery i rozrzucone groby, mauzoleum, kręta ścieżka ---------- */
MG_GEN.graveyard=(G,rng,o)=>{mgOutdoorBase(G,rng,Object.assign({brush:false},o));const W=G.w,Hh=G.h,cx=W/2+(rng()-.5)*W*.1,cy=Hh/2+(rng()-.5)*Hh*.1,rx=W*.44,ry=Hh*.42,nz=mgFbm(W,Hh,rng,6);
  const inside=new Uint8Array(W*Hh);for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){const a=Math.atan2(y+.5-cy,x+.5-cx),wob=1+(nz(Math.floor(cx+Math.cos(a)*rx*.8),Math.floor(cy+Math.sin(a)*ry*.8))-.5)*.5;const d=((x+.5-cx)/(rx*wob))**2+((y+.5-cy)/(ry*wob))**2;if(d<1)inside[y*W+x]=1}
  const IN=(x,y)=>mgIn(G,x,y)&&inside[y*W+x];
  /* płot po obrysie; brama po stronie zachodniej lub południowej */
  const fe=[];for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){if(!IN(x,y))continue;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{if(!IN(x+dx,y+dy)){const k=EK(x,y,dx,dy);G.e[k]='fence';fe.push([k,x,y,dx,dy])}})}
  const side=rng()<.5?'w':'s';const gate=fe.filter(([k,x,y,dx,dy])=>side==='w'?dx===-1:dy===1).sort((a,b)=>side==='w'?Math.abs(a[2]-cy)-Math.abs(b[2]-cy):Math.abs(a[1]-cx)-Math.abs(b[1]-cx))[0];
  if(gate){G.e[gate[0]]='door';const g2=fe.find(f=>f!==gate&&(side==='w'?f[3]===-1&&Math.abs(f[2]-gate[2])===1:f[4]===1&&Math.abs(f[1]-gate[1])===1));if(g2)G.e[g2[0]]='door'}
  /* mauzoleum / krypta w losowym miejscu daleko od bramy */
  const cw=5+Math.floor(rng()*3),ch=4+Math.floor(rng()*2);let best=null;for(let t=0;t<60;t++){const x=2+Math.floor(rng()*(W-cw-4)),y=2+Math.floor(rng()*(Hh-ch-4));let ok=true;for(let j=-1;j<=ch;j++)for(let i=-1;i<=cw;i++)if(!IN(x+i,y+j))ok=false;if(!ok)continue;const d=gate?Math.hypot(x-gate[1],y-gate[2]):0;if(!best||d>best[2])best=[x,y,d]}
  let crypt=null;if(best){const[x,y]=best;const B=bld(G,rng,[{x,y,w:cw,h:ch,mat:'stone',noSplit:cw*ch<24,depth:1,min:2}],{entry:[x+Math.floor(cw/2),y+ch-1,0,1],win:0});crypt={x,y,w:cw,h:ch,B};
    const r=B.rooms.sort((a,b)=>b.cells.size-a.cells.size)[0];mgObj(G,'sarcophagus',r.cx,r.cy);mgObj(G,'candles',r.x,r.y);mgObj(G,'stairs',r.x+r.w-1,r.y);if(B.rooms[1])mgObj(G,'sarcophagus',B.rooms[1].cx,B.rooms[1].cy)}
  /* kręta ścieżka od bramy do krypty */
  const pth=new Set();if(gate&&crypt){let x=gate[1],y=gate[2];const tx=crypt.x+Math.floor(cw/2),ty=crypt.y+ch;for(let i=0;i<400&&(Math.abs(x-tx)+Math.abs(y-ty)>0);i++){const ang=Math.atan2(ty-y,tx-x)+(rng()-.5)*1.1,nx=Math.round(x+Math.cos(ang)),ny=Math.round(y+Math.sin(ang));if(nx===x&&ny===y){x+=Math.sign(tx-x);y+=Math.sign(ty-y)}else{x=nx;y=ny}if(IN(x,y)&&!(crypt.B.inB(x,y))){mgSet(G,x,y,'road');pth.add(x+','+y)}}}
  /* kwatery z rzędami + groby rozrzucone wg szumu */
  const free=(x,y)=>IN(x,y)&&mgFree(G,x,y)&&!pth.has(x+','+y)&&!(crypt&&crypt.B.inB(x,y))&&mgGet(G,x,y)!=='road';const gn=mgFbm(W,Hh,rng,4);
  for(let q=0;q<3+Math.floor(rng()*2);q++){const qx=2+Math.floor(rng()*(W-10)),qy=2+Math.floor(rng()*(Hh-8)),qw=4+Math.floor(rng()*4),qh=3+Math.floor(rng()*3);for(let y=qy;y<qy+qh;y+=2)for(let x=qx;x<qx+qw;x++)if(free(x,y)&&free(x,y+1)&&rng()<.8)mgObj(G,'grave',x,y)}
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){if(!free(x,y))continue;if(gn(x,y)>.45&&rng()<.55&&!G.o.some(q=>Math.abs(q.x-x)<=1&&Math.abs(q.y-y)<=1&&(q.x!==x||Math.abs(q.y-y)<1)))mgObj(G,rng()<.08?'opengrave':'grave',x,y)}
  /* drzewa, latarnie przy ścieżce, ziemia przy grobach */
  mgTrees(G,rng,.35,r=>r()<.55?'deadtree':r()<.5?'tree':'bush',(x,y)=>IN(x,y)&&!(rng()<.12));
  [...pth].forEach((k,i)=>{if(i%6===3){const[x,y]=k.split(',').map(Number);for(const[dx,dy]of[[1,0],[0,1],[-1,0],[0,-1]])if(free(x+dx,y+dy)){mgObj(G,'lantern',x+dx,y+dy);break}}});
  G.o.filter(q=>q.t==='grave').forEach(q=>{if(rng()<.5&&mgGet(G,q.x,q.y+1)==='grass')mgSet(G,q.x,q.y+1,'dirt')});
  G.sp.p=gate?[[side==='w'?Math.max(0,gate[1]-2):gate[1],side==='w'?gate[2]:Math.min(Hh-1,gate[2]+2)]]:[[0,Math.floor(cy)]];G.sp.m=crypt?[[crypt.x+Math.floor(cw/2),crypt.y+1],[Math.floor(cx),Math.floor(cy)]]:[[Math.floor(cx),Math.floor(cy)]]};
/* ---------- miasto: duży rynek, ulice, pierzeje kamienic, podwórka ---------- */
MG_GEN.city=(G,rng,o)=>{G.out=true;const W=G.w,Hh=G.h;mgRect(G,0,0,W,Hh,'road');
  const sw=Math.max(10,Math.floor(W*(.36+rng()*.12))),shh=Math.max(8,Math.floor(Hh*(.36+rng()*.12))),sx=Math.floor((W-sw)/2+(rng()-.5)*W*.12),sy=Math.floor((Hh-shh)/2+(rng()-.5)*Hh*.12);
  const sq={x:Math.max(3,sx),y:Math.max(3,sy),w:sw,h:shh};mgRect(G,sq.x,sq.y,sq.w,sq.h,'stone');
  /* ulice od rynku: szerokość 2-3, z lekkim skrętem */
  const streets=[];const st=(x0,y0,dx,dy,wd)=>{let x=x0,y=y0,off=0;for(let i=0;i<80;i++){if(!mgIn(G,x,y))break;for(let k=0;k<wd;k++){if(dx)streets.push([x,y+k+off]);else streets.push([x+k+off,y])}if(rng()<.08)off+=rng()<.5?-1:1;off=Math.max(-2,Math.min(2,off));x+=dx;y+=dy}};
  const mid=(a,b)=>a+Math.floor(b/2)-1;st(sq.x-1,mid(sq.y,sq.h),-1,0,3);st(sq.x+sq.w,mid(sq.y,sq.h)+(rng()<.5?-2:1),1,0,2+(rng()<.5?1:0));st(mid(sq.x,sq.w)+(rng()<.5?-3:2),sq.y-1,0,-1,2);st(mid(sq.x,sq.w),sq.y+sq.h,0,1,3);
  const isStreet=new Set(streets.map(([x,y])=>x+','+y));
  /* bloki = wszystko poza rynkiem i ulicami (z jednokratkowym chodnikiem wokół rynku) */
  const free=new Uint8Array(W*Hh);for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const inSq=x>=sq.x-1&&x<sq.x+sq.w+1&&y>=sq.y-1&&y<sq.y+sq.h+1;free[y*W+x]=!inSq&&!isStreet.has(x+','+y)?1:0}
  const F=(x,y)=>mgIn(G,x,y)&&free[y*W+x];
  /* kamienice: wąskie (2-3), głębokie (4-6), frontem do ulicy/rynku; tyły = podwórka */
  const houses=[],taken=new Uint8Array(W*Hh);const T=(x,y)=>taken[y*W+x];
  const tryHouse=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(!F(i,j)||T(i,j))return false;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){taken[j*W+i]=1;mgSet(G,i,j,'roof')}houses.push([x,y,w,h]);return true};
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){if(!F(x,y)||T(x,y))continue;const dep=4+Math.floor(rng()*3),wd=2+Math.floor(rng()*2);
    if(!F(x,y-1)&&F(x,y+1)){/* front od góry: dom w dół */let d=dep;while(d>2&&!tryHouse(x,y,wd,d))d--;if(d<=2)tryHouse(x,y,2,2)}
    else if(!F(x,y+1)&&F(x,y-1)){let d=dep;while(d>2&&!tryHouse(x,y-d+1,wd,d))d--}
    else if(!F(x-1,y)&&F(x+1,y)){let d=dep;while(d>2&&!tryHouse(x,y,d,wd))d--}
    else if(!F(x+1,y)&&F(x-1,y)){let d=dep;while(d>2&&!tryHouse(x-d+1,y,d,wd))d--}}
  /* podwórka: ziemia/trawa, płoty, drobiazgi */
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++)if(F(x,y)&&!T(x,y)){mgSet(G,x,y,rng()<.6?'dirt':'grass');if(rng()<.05)mgObj(G,pick(rng,['well','woodpile','crate','barrel','tree','cart','hay']),x,y)}
  G.houses=houses;
  /* dwa budynki z wnętrzem przy rynku (sklep i karczma) */
  const big=houses.filter(h=>h[2]>=3&&h[3]>=4||h[2]>=4&&h[3]>=3).filter(h=>{const[x,y,w,hh]=h;return x+w>=sq.x-2&&x<=sq.x+sq.w+1&&y+hh>=sq.y-2&&y<=sq.y+sq.h+1}).slice(0,2);
  big.forEach((h,i)=>{const[x,y,w,hh]=h;G.houses=G.houses.filter(q=>q!==h);for(let j=y;j<y+hh;j++)for(let k=x;k<x+w;k++)mgSet(G,k,j,'wood');
    const dir=y>=sq.y+sq.h?[0,-1]:y+hh<=sq.y?[0,1]:x>=sq.x+sq.w?[-1,0]:[1,0];const ex=dir[0]?(dir[0]<0?x:x+w-1):x+Math.floor(w/2),ey=dir[1]?(dir[1]<0?y:y+hh-1):y+Math.floor(hh/2);
    const B=bld(G,rng,[{x,y,w,h:hh,mat:'wood',noSplit:true}],{entry:[ex,ey,dir[0],dir[1]],win:.3});const r=B.rooms[0];if(i===0){mgObj(G,'counter',r.cx,r.cy);along(G,r,'shelf',3,rng);along(G,r,'barrel',1,rng)}else{scatterTables(G,r,rng,true);mgObj(G,'fireplace',r.x,r.y)}});
  /* rynek: fontanna/pomnik, rzędy straganów, wozy, latarnie */
  const scx=sq.x+Math.floor(sq.w/2),scy=sq.y+Math.floor(sq.h/2);mgObj(G,rng()<.6?'fountain':'statue',scx,scy);if(rng()<.5)mgObj(G,'well',sq.x+2,sq.y+2);
  for(let y=sq.y+1;y<sq.y+sq.h-1;y+=3)for(let x=sq.x+1;x<sq.x+sq.w-1;x+=2){if(Math.abs(x-scx)<=2&&Math.abs(y-scy)<=2)continue;if(rng()<.55)mgObj(G,'stall',x,y);else if(rng()<.15)mgObj(G,pick(rng,['crate','barrel','cart','hay']),x,y)}
  [[sq.x,sq.y],[sq.x+sq.w-1,sq.y],[sq.x,sq.y+sq.h-1],[sq.x+sq.w-1,sq.y+sq.h-1]].forEach(([x,y])=>mgObj(G,'lantern',x,y));
  streets.forEach(([x,y],i)=>{if(i%17===5&&mgIn(G,x,y)&&mgGet(G,x,y)==='road')mgObj(G,'lantern',x,y)});
  G.sp.p=[[0,mid(sq.y,sq.h)]];G.sp.m=[[scx,scy+2],[scx+3,scy-2],[scx-3,scy+1]]};
})();
