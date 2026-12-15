/* ================= v21: kreator map — silnik rysowania 2 (tekstury per piksel, cienie, woda z głębią, światło z cieniami, detale) ================= */
let MG_TOD='day';
(()=>{
/* ---------- szum ---------- */
const PRM=new Uint8Array(512),VAL=new Float32Array(256);{const r=mgRng(1337),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)PRM[i]=p[i&255];for(let i=0;i<256;i++)VAL[i]=r()}
function N(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),X=xi&255,Y=yi&255,a=VAL[PRM[PRM[X]+Y]],b=VAL[PRM[PRM[X+1]+Y]],c=VAL[PRM[PRM[X]+Y+1]],d=VAL[PRM[PRM[X+1]+Y+1]];return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
const F3=(x,y)=>N(x,y)*.55+N(x*2.03+17.1,y*2.03+9.3)*.28+N(x*4.11+31.7,y*4.11+3.9)*.17;
const H=(a,b,k)=>{let h=(a*374761393+b*668265263+k*1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const sm=(e0,e1,x)=>{const t=Math.max(0,Math.min(1,(x-e0)/(e1-e0)));return t*t*(3-2*t)};
/* ---------- odległość (Felzenszwalb EDT) ---------- */
function edt(src,W,Hh){const INF=1e20,n=Math.max(W,Hh),f=new Float64Array(n),d=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1),o=new Float32Array(W*Hh);
  const one=len=>{let k=0;v[0]=0;z[0]=-INF;z[1]=INF;for(let q=1;q<len;q++){let s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);while(s<=z[k]){k--;s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k])}k++;v[k]=q;z[k]=s;z[k+1]=INF}k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;d[q]=(q-v[k])*(q-v[k])+f[v[k]]}};
  for(let x=0;x<W;x++){for(let y=0;y<Hh;y++)f[y]=src[y*W+x]?0:INF;one(Hh);for(let y=0;y<Hh;y++)o[y*W+x]=d[y]}
  for(let y=0;y<Hh;y++){for(let x=0;x<W;x++)f[x]=o[y*W+x];one(W);for(let x=0;x<W;x++)o[y*W+x]=Math.sqrt(d[x])}return o}
const SUB=4;
function samp(D,SW,SH,cx,cy){const x=cx*SUB-.5,y=cy*SUB-.5,x0=Math.max(0,Math.min(SW-1,Math.floor(x))),y0=Math.max(0,Math.min(SH-1,Math.floor(y))),x1=Math.min(SW-1,x0+1),y1=Math.min(SH-1,y0+1),fx=Math.max(0,Math.min(1,x-x0)),fy=Math.max(0,Math.min(1,y-y0));
  const a=D[y0*SW+x0],b=D[y0*SW+x1],c=D[y1*SW+x0],d=D[y1*SW+x1];return((a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy)/SUB}
/* ---------- palety ---------- */
const hex=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]};
const PALS={
  pastel:{grass:['#bfe3ae','#a9d79b','#d3edc2'],dirt:['#e6d0b0','#d9bf98','#efdcc0'],sand:['#f5e5b7','#ead49a'],snow:['#f7fafd','#e3ebf5'],ice:['#d0ebf7','#b4dcee'],mud:['#c4ad90','#a98f72'],shallow:['#b5e2f2'],deep:['#6fb0dc'],
    stone:['#dcd6ea','#cec6e0','#b5acc9'],tiles:['#ece7f5','#d9d1ea','#b9b0cc'],wood:['#ecd0aa','#ddb98b','#b98f63'],deck:['#e3bf96','#cfa679','#a87f57'],road:['#ddd5cb','#c7bdb0','#a79c8f'],carpet:['#e8a7b8','#d48aa0','#f3cfd9'],
    rubble:['#d9d0c6','#bfb3a6'],brush:['#b2dba3','#8fc583'],field:['#d9bf98','#a9d38f','#c2a57d'],lava:['#ff9a52','#7a2f20'],chasm:['#3f3a55'],rock:['#9a92b4','#8a82a6','#b4add0'],cliff:['#a59cbe','#8f87a8','#c2bbdb'],brick:['#a79fc0','#958cb2','#c3bcda'],roof:['#e9aaa2'],
    ink:'#4d4660',wall:'#5d5675',amb:{day:1,dusk:.82,night:.66,under:.6},lightA:.55},
  board:{grass:['#6f9a4d','#5e8a40','#86ad5f'],dirt:['#8c6c48','#7a5c3b','#a2825c'],sand:['#d7b979','#c4a564'],snow:['#eef2f6','#d6dee8'],ice:['#a9d2e3','#8bbfd6'],mud:['#5f4a35','#4d3b2a'],shallow:['#5a9fc2'],deep:['#1f5a85'],
    stone:['#8f8b84','#7d7972','#5f5b55'],tiles:['#b8b1a6','#9f988d','#7c766d'],wood:['#a87a4d','#94673d','#6e4a29'],deck:['#9a6f45','#855c36','#5f3f22'],road:['#8a8172','#776e60','#5c5448'],carpet:['#8e2f3a','#74222d','#b8864a'],
    rubble:['#7d776f','#625c55'],brush:['#5d8740','#4a7032'],field:['#7a5c3b','#5e8a40','#5f4830'],lava:['#ff6b2b','#3a120a'],chasm:['#101014'],rock:['#3d3833','#332f2b','#5c564f'],cliff:['#5d564e','#4a443e','#7a7268'],brick:['#5a524c','#4a433e','#7a716a'],roof:['#9b4d3a'],
    ink:'#1e1a16',wall:'#2b2622',amb:{day:1,dusk:.72,night:.45,under:.36},lightA:.75},
  parch:{grass:['#efe4c6'],dirt:['#efe2c6'],sand:['#f2e6c6'],snow:['#f5ecd6'],ice:['#ece6d4'],mud:['#e5d6b6'],shallow:['#e6e4d2'],deep:['#d9dacb'],stone:['#f1e6cc'],tiles:['#f1e6cc'],wood:['#efe1c2'],deck:['#ecdcbb'],road:['#ece0c3'],carpet:['#e9d6bb'],
    rubble:['#e9dcbd'],brush:['#e9dfbf'],field:['#ece0c3'],lava:['#e9c3a0'],chasm:['#3b3125'],rock:['#f6eedb'],cliff:['#f6eedb'],brick:['#f6eedb'],roof:['#e2d2b0'],ink:'#2b2118',wall:'#2b2118',amb:{day:1,dusk:.95,night:.9,under:.9},lightA:.15}};
const PC={};Object.keys(PALS).forEach(s=>{PC[s]={};Object.keys(PALS[s]).forEach(k=>{if(Array.isArray(PALS[s][k]))PC[s][k]=PALS[s][k].map(hex)})});
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
/* ---------- tekstura materiału w pikselu ---------- */
function texel(m,S,x,y,g,ctx){if(MG_ART){const T=mgArtTex(m,g);if(T){const s=T.s,d=T.d,i=((y%s)*s+(x%s))*4;return[d[i],d[i+1],d[i+2]]}}const C=PC[S][m]||PC[S].stone,u=x/g,v=y/g,cx=Math.floor(u),cy=Math.floor(v),lu=u-cx,lv=v-cy;let c,k;
  if(S==='parch'){c=C[0].slice();const n=F3(x*.01,y*.01);c=[c[0]-n*10,c[1]-n*10,c[2]-n*12];
    if(m==='stone'||m==='tiles'||m==='road'){const bu=Math.min(lu,1-lu),bv=Math.min(lv,1-lv);if(Math.min(bu,bv)<.012)c=[c[0]-35,c[1]-35,c[2]-35]}
    else if(m==='wood'||m==='deck'){if(((v*4)%1)<.03)c=[c[0]-40,c[1]-40,c[2]-40]}
    else if(m==='shallow'||m==='deep'){const w=Math.sin(x*.12+N(x*.02,y*.05)*6);if(Math.abs(w)<.06&&(Math.floor(y/(g*.25))%2===0))c=[c[0]-60,c[1]-55,c[2]-50]}
    else if(m==='lava'){c=[c[0]+10,c[1]-25,c[2]-40]}
    return c}
  switch(m){
    case 'grass':case 'brush':{const n=F3(x*.012,y*.012),n2=N(x*.3,y*.3);c=mix(C[0],C[1],sm(.3,.75,n));c=mix(c,C[2]||C[1],sm(.62,.9,N(x*.03+40,y*.03))*.6);const s=(n2-.5)*14;c=[c[0]+s,c[1]+s,c[2]+s*.6];
      if(N(x*.55,y*.17)>.8)c=mix(c,C[2]||C[1],.5);
      if(m==='brush')c=[c[0]*.9,c[1]*.95,c[2]*.88];
      return c}
    case 'dirt':case 'mud':{const n=F3(x*.015,y*.015);c=mix(C[0],C[1],sm(.25,.8,n));if(C[2])c=mix(c,C[2],sm(.65,.9,N(x*.04,y*.04))*.5);const s=(N(x*.4,y*.4)-.5)*16;c=[c[0]+s,c[1]+s,c[2]+s];
      const p=N(x*.18+7,y*.18+3);if(p>.82){const t=sm(.82,.9,p);c=mix(c,[c[0]-30,c[1]-30,c[2]-28],t*.6)}
      if(m==='mud'){const w=F3(x*.03+11,y*.03);if(w>.6){c=mix(c,[c[0]*.75,c[1]*.75,c[2]*.78],sm(.6,.7,w));if(N(x*.2,y*.2)>.85)c=mix(c,[255,255,255],.18)}}return c}
    case 'sand':{const n=F3(x*.01,y*.01);c=mix(C[0],C[1],sm(.3,.8,n));const r=Math.sin(x*.09+y*.03+F3(x*.02,y*.02)*7);c=mix(c,C[1],sm(.6,1,r)*.35);const s=(N(x*.6,y*.6)-.5)*10;return[c[0]+s,c[1]+s,c[2]+s]}
    case 'snow':{const n=F3(x*.012,y*.012);c=mix(C[0],C[1],sm(.45,.85,n));if(N(x*.8,y*.8)>.9)c=[255,255,255];return c}
    case 'ice':{const n=F3(x*.01,y*.01);c=mix(C[0],C[1],n);const r=Math.abs(N(x*.03,y*.03)-.5);if(r<.012)c=mix(c,[255,255,255],.8);else if(r<.03)c=mix(c,[255,255,255],.25);return c}
    case 'stone':case 'tiles':{ /* płyty: biegnący wątek, fazowanie, fugi */
      const sz=m==='tiles'?.5:.5,row=Math.floor(v/sz),off=m==='tiles'?0:(row%2)*sz*.5,su=(u+off)/sz,sv=v/sz,sx=Math.floor(su),sy=Math.floor(sv),fu=su-sx,fv=sv-sy,id=H(sx,sy,3);
      const e=Math.min(fu,1-fu,fv,1-fv);c=mix(C[0],C[1],id*.8);if(m==='tiles'&&(sx+sy)%2)c=mix(c,C[1],.6);
      const n=F3(x*.05,y*.05);c=[c[0]+(n-.5)*14,c[1]+(n-.5)*14,c[2]+(n-.5)*14];
      const bev=.09;if(fu<bev||fv<bev){const t=1-Math.min(fu,fv)/bev;c=mix(c,[255,255,255],t*.22)}if(1-fu<bev||1-fv<bev){const t=1-Math.min(1-fu,1-fv)/bev;c=mix(c,[0,0,0],t*.16)}
      if(e<.035)c=mix(C[2],[0,0,0],.15);
      if(id<.12&&Math.abs(N(x*.06+id*50,y*.06)-.5)<.012)c=mix(c,C[2],.85);return c}
    case 'road':{ /* kocie łby: Voronoi */
      const q=3,X=u*q,Y=v*q,ix=Math.floor(X),iy=Math.floor(Y);let d1=9,d2=9,best=0,bx=0,by=0;
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const gx=ix+i,gy=iy+j,px=gx+.2+H(gx,gy,5)*.6,py=gy+.2+H(gx,gy,6)*.6,dx=X-px,dy=Y-py,d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d;best=H(gx,gy,7);bx=dx;by=dy}else if(d<d2)d2=d}
      const ed=Math.sqrt(d2)-Math.sqrt(d1);c=mix(C[0],C[1],best);const L=(-bx-by)*.6;c=[c[0]+L*40,c[1]+L*40,c[2]+L*40];if(ed<.1)c=mix(C[2],c,ed/.1*.5);return c}
    case 'wood':case 'deck':{const ph=m==='deck'?.33:.25,row=Math.floor(v/ph),fv=(v/ph)%1,L=1.6+H(row,0,8)*2.2,o=H(row,1,9)*L,su=(u+o)/L,sx=Math.floor(su),fu=su-sx,id=H(row,sx,10);
      c=mix(C[0],C[1],id*.9);const gr=Math.sin((fv*3.2+N(x*.015+id*20,y*.15)*5)*3.1);c=mix(c,C[2],sm(.55,1,gr)*.28);
      if(fv<.07)c=mix(C[2],[0,0,0],.25);else if(fv<.16)c=mix(c,[255,255,255],.1);if(fu*L<.04||fu*L>L-.02)c=mix(C[2],[0,0,0],.2);
      if(H(row,sx,11)<.2){const kx=(H(row,sx,12)*L-o)*g+cx*0,kd=Math.hypot((u+o-sx*L-H(row,sx,12)*L)*g,(fv-.5)*ph*g);if(kd<g*.05)c=mix(c,C[2],.6)}return c}
    case 'carpet':{const b=Math.min(lu,1-lu,lv,1-lv);c=C[0].slice();const d=Math.abs(lu-.5)+Math.abs(lv-.5);if(Math.abs(d-.28)<.04)c=C[2];if(b<.08)c=C[1];else if(b<.12)c=C[2];const n=N(x*.5,y*.5);return[c[0]+(n-.5)*10,c[1]+(n-.5)*10,c[2]+(n-.5)*10]}
    case 'rubble':{const base=texel('dirt',S,x,y,g),q=2.4,X=u*q,Y=v*q,ix=Math.floor(X),iy=Math.floor(Y);let d1=9,d2=9,best=0,bx=0,by=0;
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const gx=ix+i,gy=iy+j,px=gx+.15+H(gx,gy,15)*.7,py=gy+.15+H(gx,gy,16)*.7,dx=X-px,dy=Y-py,d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d;best=H(gx,gy,17);bx=dx;by=dy}else if(d<d2)d2=d}
      const rad=.22+best*.25;if(Math.sqrt(d1)<rad&&best>.25){c=mix(C[0],C[1],best);const L=(-bx-by)/rad*.5;c=[c[0]+L*40,c[1]+L*40,c[2]+L*40];return c}
      if(Math.sqrt(d1)<rad+.06&&best>.25)return mix(base,[0,0,0],.25);return base}
    case 'lava':{const n=F3(x*.02,y*.02),r=Math.abs(N(x*.04+n*3,y*.04)-.5);c=mix(C[1],C[0],sm(.0,.08,.08-r));if(r<.03)c=mix(c,[255,240,170],1-r/.03);return c}
    case 'chasm':{const n=F3(x*.03,y*.03);return mix(C[0],[0,0,0],.5+n*.3)}
    case 'roof':{const hi=MG_HOUSE?MG_HOUSE.get(cx+','+cy):undefined,hb=hi!=null&&MG_HOUSES?MG_HOUSES[hi]:null,hue=hi!=null?H(hi,7,7):H(Math.floor(cx/3),Math.floor(cy/4),7);
      const R=[C[0],[200,140,120],[185,199,232],[201,180,224],[232,199,154]];c=R[Math.floor(hue*5)].slice();if(S==='board')c=c.map(q=>q*.72);
      const sh=.2,rv=(v*5)%1,ru=(u*4+(Math.floor(v*5)%2)*.5)%1;if(rv<.12)c=mix(c,[0,0,0],.25);else if(ru<.06)c=mix(c,[0,0,0],.15);c=mix(c,[255,255,255],(1-rv)*.08);
      if(hb){const vert=hb[3]>=hb[2],mid=vert?hb[0]+hb[2]/2:hb[1]+hb[3]/2,s=vert?u:v;if(s>mid)c=mix(c,[0,0,0],.14);if(Math.abs(s-mid)<.05)c=mix(c,[0,0,0],.35);
        const eu=Math.min(u-hb[0],hb[0]+hb[2]-u),ev=Math.min(v-hb[1],hb[1]+hb[3]-v);if(Math.min(eu,ev)<.06)c=mix(c,[0,0,0],.4)}return c}
    case 'field':{const fr=(v*3)%1,ridge=Math.abs(fr-.5)<.22;c=ridge?mix(C[0],[255,255,255],.06):C[2]||C[0];const n=N(x*.3,y*.3);c=[c[0]+(n-.5)*14,c[1]+(n-.5)*14,c[2]+(n-.5)*12];
      if(ridge&&C[1]){const p=N(x*.35+3,y*.9);if(p>.55)c=mix(c,C[1],sm(.55,.75,p))}return c}
    case 'rock':case 'cliff':case 'brick':{const n=F3(x*.02,y*.02),r=Math.abs(N(x*.05,y*.05)-.5);c=mix(C[0],C[1],n);if(r<.04)c=mix(c,C[1],.6*(1-r/.04));const s=(N(x*.3,y*.3)-.5)*10;return[c[0]+s,c[1]+s,c[2]+s]}
  }
  return(PC[S].stone||[[200,200,200]])[0]}
/* ---------- główne rysowanie ---------- */
mgRender=function(G,g,style){
  MG_ART=style==='art'&&mgArtReady();MG_GTYPE=G.type||'';const S=MG_ART||style==='art'?'board':PALS[style]?style:'pastel',P=MG_PAL[S==='parch'?'parch':S]||MG_PAL.pastel,W=G.w*g,Hh=G.h*g,cv=document.createElement('canvas');cv.width=W;cv.height=Hh;const c=cv.getContext('2d');
  MG_HOUSES=G.houses||null;MG_HOUSE=null;if(MG_HOUSES){MG_HOUSE=new Map();MG_HOUSES.forEach(([x,y,w,h],i)=>{for(let j=y;j<y+h;j++)for(let k=x;k<x+w;k++)MG_HOUSE.set(k+','+j,i)})}
  const cave=G.type==='cave'||G.type==='arena',mats=Array.from(G.c,i=>MAT_IDS[i]),matAt=(cx,cy)=>cx<0||cy<0||cx>=G.w||cy>=G.h?(cave||G.type==='dungeon'?'rock':mats[Math.max(0,Math.min(G.h-1,cy))*G.w+Math.max(0,Math.min(G.w-1,cx))]):mats[cy*G.w+cx];
  const nat=m=>!!(MM[m]&&MM[m].out)||((cave||G.out)&&(m==='rubble'||m==='road'||m==='stone'||m==='chasm'))||(cave&&m==='dirt');
  const solid=m=>!!(MM[m]&&MM[m].s),water=m=>m==='shallow'||m==='deep';
  /* siatki pomocnicze */
  const SW=G.w*SUB,SH=G.h*SUB,blk=new Uint8Array(SW*SH),flr=new Uint8Array(SW*SH),wat=new Uint8Array(SW*SH),nwat=new Uint8Array(SW*SH),nch=new Uint8Array(SW*SH);
  for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){const m=mats[y*G.w+x],s=solid(m),w=water(m);for(let j=0;j<SUB;j++)for(let i=0;i<SUB;i++){const k=(y*SUB+j)*SW+x*SUB+i;blk[k]=s?1:0;flr[k]=s?0:1;wat[k]=w?1:0;nwat[k]=w?0:1;nch[k]=m==='chasm'?0:1}}
  const mark=(sx,sy)=>{if(sx>=0&&sy>=0&&sx<SW&&sy<SH)blk[sy*SW+sx]=1};
  Object.entries(G.e).forEach(([k,v])=>{if(v==='fence'||v==='cliff'||v==='bars')return;const[d,xy]=k.split(':'),[x,y]=xy.split(',').map(Number);for(let i=0;i<SUB;i++){if(d==='h'){mark(x*SUB+i,y*SUB-1);mark(x*SUB+i,y*SUB)}else{mark(x*SUB-1,y*SUB+i);mark(x*SUB,y*SUB+i)}}});
  G.o.forEach(o=>{if((MOBJ[o.t]||{}).b==='all')for(let j=1;j<SUB-1;j++)for(let i=1;i<SUB-1;i++)mark(o.x*SUB+i,o.y*SUB+j)});
  const Dblk=edt(blk,SW,SH),Dflr=edt(flr,SW,SH),Dnw=edt(nwat,SW,SH),Dw=edt(wat,SW,SH),Dch=edt(nch,SW,SH);
  let Dhi=null,Dlo=null;const RAMP=(G.ramps||[]).map(([x,y])=>[x,y]);if(G.lv){const hi=new Uint8Array(SW*SH),lo=new Uint8Array(SW*SH);for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){const l=G.lv[y*G.w+x];for(let j=0;j<SUB;j++)for(let i=0;i<SUB;i++){const k=(y*SUB+j)*SW+x*SUB+i;hi[k]=l;lo[k]=l?0:1}}Dhi=edt(hi,SW,SH);Dlo=edt(lo,SW,SH)}
  /* piksele */
  const sol=new Uint8Array(SW*SH);for(let i=0;i<sol.length;i++)sol[i]=flr[i]?0:1;const Dsol=edt(sol,SW,SH);
  const img=c.createImageData(W,Hh),D=img.data,AO=S==='parch'?0:S==='board'?.5:.38,MIX=new Int32Array(4),WGT=new Float32Array(4),half=.5/SUB;
  const midx=m=>MG_MI[m]||0,orgSolid=cave;
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){
    const u=x/g,v=y/g,cx=Math.floor(u),cy=Math.floor(v);let m=matAt(cx,cy),isS=solid(m),di=0;
    if(orgSolid){const a=samp(Dflr,SW,SH,u,v)-half,b=samp(Dsol,SW,SH,u,v)-half;let sd=a>0?a:-Math.max(0,b);sd+=(F3(u*.75+2.2,v*.75)-.5)*1.15+(F3(u*2.2+9,v*2.2)-.5)*.3+(N(u*5,v*5)-.5)*.04;
      if(sd>0){isS=true;di=sd;if(!solid(m))m='rock'}else{isS=false;if(solid(m)){m='dirt';for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const q=matAt(cx+i,cy+j);if(!solid(q)){m=q;i=j=2}}}}}
    else if(isS)di=samp(Dflr,SW,SH,u,v)-half;
    if(!isS&&nat(m)){ /* płynne mieszanie naturalnych materiałów: wagi z 4 sąsiednich kratek + szum */
      const fx=u-.5,fy=v-.5,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;let n=0;
      for(let q=0;q<4;q++){const qx=ix+(q&1),qy=iy+(q>>1),mm=matAt(qx,qy);if(solid(mm)||!nat(mm))continue;const w=(q&1?tx:1-tx)*(q>>1?ty:1-ty);let f=-1;for(let r=0;r<n;r++)if(MIX[r]===MG_MI[mm]){f=r;break}if(f<0){MIX[n]=MG_MI[mm];WGT[n]=w;n++}else WGT[f]+=w}
      if(n>1){let best=-9,bm=m;for(let r=0;r<n;r++){const sc=WGT[r]+(N(u*1.7+MIX[r]*13.7,v*1.7+MIX[r]*5.3)-.5)*.62+(N(u*6+MIX[r]*3.1,v*6)-.5)*.12;if(sc>best){best=sc;bm=MAT_IDS[MIX[r]]}}m=bm}}
    let col;
    if(m==='carpet'&&S!=='parch'&&!MG_ART){const C=PC[S].carpet,fu=u-cx,fv=v-cy;let e=9;if(matAt(cx-1,cy)!=='carpet')e=Math.min(e,fu);if(matAt(cx+1,cy)!=='carpet')e=Math.min(e,1-fu);if(matAt(cx,cy-1)!=='carpet')e=Math.min(e,fv);if(matAt(cx,cy+1)!=='carpet')e=Math.min(e,1-fv);
      col=C[0].slice();const pat=Math.abs(((u*2)%1)-.5)+Math.abs(((v*2)%1)-.5);if(Math.abs(pat-.3)<.05)col=mix(col,C[2],.6);if(e<.1)col=C[1];else if(e<.15)col=C[2];const nn=N(x*.5,y*.5);col=[col[0]+(nn-.5)*10,col[1]+(nn-.5)*10,col[2]+(nn-.5)*10];
      if(AO){const db=samp(Dblk,SW,SH,u,v)-half;const ao=sm(.6,.0,db)*AO;if(ao>0)col=mix(col,S==='board'?[0,0,0]:hex(PALS[S].ink),ao)}const k=(y*W+x)*4;D[k]=col[0];D[k+1]=col[1];D[k+2]=col[2];D[k+3]=255;continue}
    if(isS){col=texel(m,S,x,y,g);
      if(S==='parch'){col=PC.parch.rock[0].slice();if(di<.06)col=[43,33,24];else if(di<.75){const hl=((x+y)%Math.round(g*.16+3))<1.4&&N(x*.05,y*.05)>.25;if(hl)col=[90,70,50]}}
      else{const cw=cave?.22:.3;if(di<.045)col=mix(hex(PALS[S].ink),[0,0,0],.2);else if(di<cw){const nn=N(x*.25,y*.25),br=!cave&&((Math.floor(x/(g*.33))+Math.floor(y/(g*.15)))%2===0)?.04:0;let cap=mix(col,[255,255,255],(S==='board'?.2:.34)+br+(nn-.5)*.08);cap=mix(cap,[255,255,255],sm(cw,.05,di)*.12);col=di>cw-.035?mix(hex(PALS[S].ink),col,.45):cap}else col=mix(col,[0,0,0],sm(cw,2.5,di)*(S==='board'?.55:.3))}}
    else{col=texel(m,S,x,y,g);
      if(water(m)){const dep=samp(Dnw,SW,SH,u,v)-half;const C=PC[S],sc=C.shallow[0],dc=C.deep[0];let t=sm(0,m==='deep'?1.6:3.5,dep+(N(u*2,v*2)-.5)*.3);if(m==='deep')t=Math.max(t,.55);col=S==='parch'?col:MG_ART?mix(mix(texel('shallow',S,x,y,g),[58,104,112],.24),texel('deep',S,x,y,g),t):mix(sc,dc,t);
        if(MG_ART){if(dep<.22){const w=sm(.22,0,dep);col=mix(col,[col[0]*.62,col[1]*.66,col[2]*.68],w*.55);const fo=sm(.07,0,dep)*sm(.45,.75,N(x*.15,y*.15));col=mix(col,[214,226,224],Math.min(.28,fo*.35))}}
          else if(S!=='parch'){const cs=Math.sin(x*.11+N(x*.03,y*.03)*6)*Math.sin(y*.13+N(x*.03+5,y*.03)*6);if(cs>.82)col=mix(col,[255,255,255],.22*(1-t));
          if(dep<.16){const f=sm(.16,.02,dep)*(.55+N(x*.2,y*.2)*.5);col=mix(col,[255,255,255],Math.min(.75,f))}}}
      else if(m==='chasm'&&S!=='parch'){const dc=samp(Dch,SW,SH,u,v)-half+(N(u*3,v*3)-.5)*.25,base=texel('rock',S,x,y,g);col=dc<.06?mix(hex(PALS[S].ink),[0,0,0],.3):dc<.5?mix(mix(base,[255,255,255],.12),[0,0,0],sm(.06,.5,dc)*.75):mix([20,16,30],[0,0,0],sm(.5,2,dc))}
      else if(S!=='parch'){const dw=samp(Dw,SW,SH,u,v)-half;if(dw<.3&&!['stone','tiles','wood','deck','carpet'].includes(m))col=mix(col,[col[0]*.78,col[1]*.8,col[2]*.85],sm(.3,.02,dw))}
      if(AO){const db=orgSolid?Math.min(samp(Dblk,SW,SH,u,v),samp(Dsol,SW,SH,u,v)-((F3(u*.75+2.2,v*.75)-.5)*1.15+(F3(u*2.2+9,v*2.2)-.5)*.3))-half:samp(Dblk,SW,SH,u,v)-half;const ao=sm(.6,.0,db)*AO;if(ao>0)col=mix(col,S==='board'?[0,0,0]:hex(PALS[S].ink),ao)}
      if(S==='parch'){const db=samp(Dblk,SW,SH,u,v)-half;if(db<.05&&!orgSolid)col=[43,33,24]}}
    if(Dhi&&!isS&&!water(m)){const a=samp(Dlo,SW,SH,u,v)-half,b=samp(Dhi,SW,SH,u,v)-half;let sd=(a>0?a:-Math.max(0,b))+(F3(u*.9+5,v*.9)-.5)*.7+(N(u*4,v*4)-.5)*.06;
      let rd=9;for(let r=0;r<RAMP.length;r++){const dx=u-RAMP[r][0],dy=v-RAMP[r][1];const d=Math.sqrt(dx*dx+dy*dy);if(d<rd)rd=d}
      const ramp=sm(1.6,2.4,rd);
      if(sd>0)col=mix(col,[255,255,255],S==='parch'?0:.08);
      else if(sd>-.45&&ramp>0){const t=-sd/.45,CC=PC[S].cliff||PC[S].rock;let f=S==='parch'?[241,230,204]:mix(mix(CC[2]||CC[0],CC[1],t),[0,0,0],t*.25);const st=Math.abs(((u*3+N(u*2,v*2)*1.5)%1)-.5);if(st<.08)f=mix(f,S==='parch'?[43,33,24]:[0,0,0],S==='parch'?.6:.18);
        if(sd>-.05)f=S==='parch'?[43,33,24]:mix(hex(PALS[S].ink),[0,0,0],.2);col=mix(col,f,ramp)}
      else if(sd>-.9&&ramp>0&&S!=='parch')col=mix(col,[col[0]*.7,col[1]*.7,col[2]*.78],sm(-.9,-.45,sd)*ramp*.8);
      else if(sd>-.45&&S!=='parch'){col=mix(col,[col[0]*.92,col[1]*.9,col[2]*.86],1-sm(-.45,0,sd))}}
    const k=(y*W+x)*4;D[k]=col[0];D[k+1]=col[1];D[k+2]=col[2];D[k+3]=255}
  c.putImageData(img,0,0);
  /* detale (naklejki) pod obiektami */
  mgDecals(c,G,g,S,P,matAt,Dblk,SW,SH);
  /* cienkie ściany, drzwi, okna */
  mgEdges2(c,G,g,S,P);
  /* obiekty */
  G.o.filter(o=>o.t==='rug'||o.t==='stairs').forEach(o=>mgDrawObj(c,P,o,g));
  G.o.filter(o=>o.t!=='rug'&&o.t!=='stairs').sort((a,b)=>(TALL.has(a.t)?1:0)-(TALL.has(b.t)?1:0)||a.y-b.y).forEach(o=>mgDrawObj(c,P,o,g));
  /* światło */
  mgLight(c,G,g,S,P);
  /* winieta */
  c.save();const vg=c.createRadialGradient(W/2,Hh/2,Math.min(W,Hh)*.4,W/2,Hh/2,Math.max(W,Hh)*.78);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,S==='parch'?'rgba(120,90,50,.28)':'rgba(30,20,50,.22)');c.fillStyle=vg;c.fillRect(0,0,W,Hh);c.restore();
  return cv};
const TALL=new Set(['tree','pine','palm','deadtree','mast','tent']);
/* ---------- ściany na krawędziach ---------- */
let BRICK={};
function brickPat(c,S,g){const key=S+g;if(BRICK[key])return BRICK[key];const t=document.createElement('canvas'),s=Math.max(8,Math.round(g*.5));t.width=s*2;t.height=s;const x=t.getContext('2d');
  const base=S==='board'?'#6b625a':S==='parch'?'#2b2118':'#8f86ab',line=S==='board'?'#3b342f':S==='parch'?'#2b2118':'#6a6188';x.fillStyle=base;x.fillRect(0,0,s*2,s);if(S!=='parch'){x.strokeStyle=line;x.lineWidth=Math.max(1,s/10);
  for(let r=0;r<2;r++){x.beginPath();x.moveTo(0,r*s/2+.5);x.lineTo(s*2,r*s/2+.5);x.stroke();for(let k=0;k<3;k++){const xx=k*s*.75+(r%2)*s*.37;x.beginPath();x.moveTo(xx,r*s/2);x.lineTo(xx,(r+1)*s/2);x.stroke()}}
  for(let i=0;i<30;i++){x.fillStyle=`rgba(255,255,255,${Math.random()*.08})`;x.fillRect(Math.random()*s*2,Math.random()*s,2,2)}}return BRICK[key]=c.createPattern(t,'repeat')}
function mgEdges2(c,G,g,S,P){
  /* scalanie współliniowych krawędzi tego samego rodzaju */
  /* klify: ściana skalna po niższej stronie */
  if(false&&G.lv){const lvA=(x,y)=>x<0||y<0||x>=G.w||y>=G.h?0:G.lv[y*G.w+x];const RC=S==='board'?['#6b645b','#4a443e','#2a2622']:S==='parch'?['#f6eedb','#2b2118','#2b2118']:['#b7aecf','#8f87a8','#5d5675'];
    Object.entries(G.e).forEach(([k,v])=>{if(v!=='cliff')return;const[d,xy]=k.split(':'),[x,y]=xy.split(',').map(Number);const fw=g*.32;let x0,y0,w,h,dir;
      if(d==='h'){const up=lvA(x,y-1),dn=lvA(x,y);dir=up>dn?1:-1;x0=x*g;w=g;h=fw;y0=dir>0?y*g:y*g-fw}else{const lf=lvA(x-1,y),rt=lvA(x,y);dir=lf>rt?1:-1;y0=y*g;h=g;w=fw;x0=dir>0?x*g:x*g-fw}
      if(S!=='parch'){c.save();c.fillStyle='rgba(20,10,30,.28)';c.filter=`blur(${Math.max(1,g*.1)}px)`;if(d==='h')c.fillRect(x0,dir>0?y0+fw:y0-fw*.6,w,fw*.6);else c.fillRect(dir>0?x0+fw:x0-fw*.6,y0,fw*.6,h);c.restore()}
      const gr=d==='h'?c.createLinearGradient(0,y0,0,y0+h):c.createLinearGradient(x0,0,x0+w,0);gr.addColorStop(dir>0?0:1,RC[0]);gr.addColorStop(dir>0?1:0,RC[1]);c.fillStyle=gr;c.fillRect(x0,y0,w,h);
      c.strokeStyle=RC[2];c.lineWidth=Math.max(1,g/30);for(let i=0;i<4;i++){const t=(i+.3+H(x,y,i)*.4)/4;c.beginPath();if(d==='h'){c.moveTo(x0+t*w,y0);c.lineTo(x0+t*w+(H(x,y,i+5)-.5)*g*.1,y0+h)}else{c.moveTo(x0,y0+t*h);c.lineTo(x0+w,y0+t*h+(H(x,y,i+5)-.5)*g*.1)}c.stroke()}
      c.lineWidth=Math.max(1.5,g/22);c.beginPath();if(d==='h'){c.moveTo(x0,y*g);c.lineTo(x0+w,y*g)}else{c.moveTo(x*g,y0);c.lineTo(x*g,y0+h)}c.stroke()})}
  /* płoty: łańcuchy krawędzi wygładzone (Chaikin), z palikami */
  {const adj=new Map(),add=(a,b)=>{(adj.get(a)||adj.set(a,[]).get(a)).push(b)};Object.entries(G.e).forEach(([k,v])=>{if(v!=='fence')return;const[d,xy]=k.split(':'),[x,y]=xy.split(',').map(Number),a=x+','+y,b=d==='h'?(x+1)+','+y:x+','+(y+1);add(a,b);add(b,a)});
    const usedE=new Set(),ek=(a,b)=>a<b?a+'|'+b:b+'|'+a,chains=[];
    const starts=[...adj.keys()].sort((a,b)=>(adj.get(a).length===1?0:1)-(adj.get(b).length===1?0:1));
    starts.forEach(s0=>{adj.get(s0).forEach(n0=>{if(usedE.has(ek(s0,n0)))return;const ch=[s0];let a=s0,b=n0;while(b&&!usedE.has(ek(a,b))){usedE.add(ek(a,b));ch.push(b);const nx=(adj.get(b)||[]).find(n=>n!==a&&!usedE.has(ek(b,n)));a=b;b=nx}chains.push(ch)})});
    const WC=S==='board'?['#6e4a29','#9a6a3e']:S==='parch'?['#2b2118','#2b2118']:['#a87b52','#d9ae7e'];
    chains.forEach(ch=>{let pts=ch.map(k=>k.split(',').map(Number)).map(([x,y])=>[x*g,y*g]);const closed=ch[0]===ch[ch.length-1];
      for(let it=0;it<2;it++){const o=[];if(!closed)o.push(pts[0]);for(let i=0;i<pts.length-1;i++){const[a1,b1]=pts[i],[a2,b2]=pts[i+1];o.push([a1*.75+a2*.25,b1*.75+b2*.25],[a1*.25+a2*.75,b1*.25+b2*.75])}if(!closed)o.push(pts[pts.length-1]);else o.push(o[0]);pts=o}
      c.save();c.lineCap='round';c.lineJoin='round';if(S!=='parch'){c.strokeStyle='rgba(20,10,30,.25)';c.lineWidth=Math.max(2,g*.07);c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x+g*.04,y+g*.06):c.moveTo(x+g*.04,y+g*.06));c.stroke()}
      c.strokeStyle=WC[1];c.lineWidth=Math.max(1.5,g*.06);c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
      let acc=0;for(let i=1;i<pts.length;i++){const d=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);acc+=d;if(acc>=g*.5){acc=0;c.fillStyle=WC[0];c.beginPath();c.arc(pts[i][0],pts[i][1],g*.06,0,7);c.fill()}}c.restore()})}
  const ed=G.e,used=new Set(),runs=[];Object.keys(ed).forEach(k=>{if(used.has(k)||ed[k]==='cliff'||ed[k]==='fence')return;const v=ed[k],[d,xy]=k.split(':'),[x,y]=xy.split(',').map(Number);used.add(k);
    if(v==='door'||v==='locked'){runs.push({d,a:d==='h'?x:y,b:d==='h'?x:y,f:d==='h'?y:x,v});return}const kind=v==='secret'?'wall':v,K=i=>d==='h'?'h:'+i+','+y:'v:'+x+','+i,same=i=>{const w=ed[K(i)];return w&&(w==='secret'?'wall':w)===kind&&!used.has(K(i))};
    let a=d==='h'?x:y,b=a;while(same(a-1)){a--;used.add(K(a))}while(same(b+1)){b++;used.add(K(b))}runs.push({d,a,b,f:d==='h'?y:x,v:kind})});
  const ww=Math.max(4,g*.24),seg=r=>r.d==='h'?[r.a*g,r.f*g,(r.b+1)*g,r.f*g]:[r.f*g,r.a*g,r.f*g,(r.b+1)*g];
  c.save();c.lineCap='square';
  /* cień */
  if(S!=='parch'){c.save();c.filter=`blur(${Math.max(1,g*.12)}px)`;c.strokeStyle='rgba(20,10,40,.45)';c.lineWidth=ww*1.25;runs.forEach(r=>{if(r.v==='door'||r.v==='locked')return;const[a,b,cc,d]=seg(r);c.beginPath();c.moveTo(a+g*.05,b+g*.08);c.lineTo(cc+g*.05,d+g*.08);c.stroke()});c.restore()}
  const pat=brickPat(c,S,g);
  const palis=G.type==='camp',WC=S==='board'?['#6e4a29','#9a6a3e','#3b2614']:S==='parch'?['#2b2118','#f1e6cc','#2b2118']:['#a87b52','#d9ae7e','#6e4a2e'];
  runs.forEach(r=>{const[a,b,cc,d]=seg(r);if(r.v==='door'||r.v==='locked')return;
    if(palis&&r.v==='wall'){const L=Math.hypot(cc-a,d-b),n=Math.max(1,Math.round(L/(g*.26)));for(let i=0;i<n;i++){const t=(i+.5)/n,px=a+(cc-a)*t,py=b+(d-b)*t,rr=g*.15*(.9+H(i,Math.round(a+b),3)*.2);
      if(S!=='parch'){c.fillStyle='rgba(20,10,30,.35)';c.beginPath();c.arc(px+g*.06,py+g*.08,rr,0,7);c.fill()}const gr=c.createRadialGradient(px-rr*.3,py-rr*.3,0,px,py,rr);gr.addColorStop(0,WC[1]);gr.addColorStop(1,WC[0]);c.fillStyle=S==='parch'?'#f1e6cc':gr;c.beginPath();c.arc(px,py,rr,0,7);c.fill();c.strokeStyle=WC[2];c.lineWidth=Math.max(1,g/30);c.stroke();
      c.beginPath();c.arc(px,py,rr*.45,0,7);c.stroke()}return}
    if(r.v==='bars'){const L=Math.hypot(cc-a,d-b),n=Math.max(2,Math.round(L/(g*.16)));c.lineCap='round';c.strokeStyle=S==='parch'?P.ink:'rgba(20,10,30,.35)';c.lineWidth=Math.max(1.5,g*.05);c.beginPath();c.moveTo(a+g*.03,b+g*.05);c.lineTo(cc+g*.03,d+g*.05);c.stroke();
      c.strokeStyle=S==='board'?'#5a5a64':S==='parch'?P.ink:'#7d7a96';c.lineWidth=Math.max(1.5,g*.045);c.beginPath();c.moveTo(a,b);c.lineTo(cc,d);c.stroke();for(let i=0;i<=n;i++){const t=i/n;c.fillStyle=S==='board'?'#8a8a94':S==='parch'?P.ink:'#b6b3cc';c.beginPath();c.arc(a+(cc-a)*t,b+(d-b)*t,g*.04,0,7);c.fill()}c.lineCap='square';return}
    if(r.v==='fence'){c.lineCap='round';c.lineWidth=Math.max(2,g*.07);c.strokeStyle=S==='parch'?P.ink:'rgba(20,10,30,.3)';c.beginPath();c.moveTo(a+g*.04,b+g*.06);c.lineTo(cc+g*.04,d+g*.06);c.stroke();c.strokeStyle=WC[1];c.beginPath();c.moveTo(a,b);c.lineTo(cc,d);c.stroke();
      const L=Math.hypot(cc-a,d-b),n=Math.max(1,Math.round(L/(g*.5)));for(let i=0;i<=n;i++){const t=i/n,px=a+(cc-a)*t,py=b+(d-b)*t;c.fillStyle=WC[0];c.beginPath();c.arc(px,py,g*.065,0,7);c.fill()}c.lineCap='square';return}
    c.lineWidth=ww+Math.max(2,g*.05);c.strokeStyle=S==='parch'?P.ink:PALS[S].ink;c.beginPath();c.moveTo(a,b);c.lineTo(cc,d);c.stroke();
    c.lineWidth=ww;c.strokeStyle=pat;c.beginPath();c.moveTo(a,b);c.lineTo(cc,d);c.stroke();
    if(S!=='parch'){c.lineWidth=Math.max(1,ww*.18);c.strokeStyle='rgba(255,255,255,.28)';c.beginPath();if(r.d==='h'){c.moveTo(a,b-ww*.32);c.lineTo(cc,d-ww*.32)}else{c.moveTo(a-ww*.32,b);c.lineTo(cc-ww*.32,d)}c.stroke()}
    if(r.v==='window'){const L=(r.b-r.a+1);for(let i=0;i<L;i++){const s0=(r.a+i+.22)*g,s1=(r.a+i+.78)*g;c.lineCap='butt';c.lineWidth=ww*.42;c.strokeStyle=S==='parch'?'#f1e6cc':'#cdeefa';c.beginPath();if(r.d==='h'){c.moveTo(s0,r.f*g);c.lineTo(s1,r.f*g)}else{c.moveTo(r.f*g,s0);c.lineTo(r.f*g,s1)}c.stroke();
      if(S!=='parch'){c.lineWidth=1;c.strokeStyle='rgba(255,255,255,.8)';c.beginPath();if(r.d==='h'){c.moveTo(s0+g*.05,r.f*g-ww*.1);c.lineTo(s0+g*.2,r.f*g-ww*.1)}else{c.moveTo(r.f*g-ww*.1,s0+g*.05);c.lineTo(r.f*g-ww*.1,s0+g*.2)}c.stroke()}c.lineCap='square'}}});
  /* drzwi */
  runs.filter(r=>r.v==='door'||r.v==='locked').forEach(r=>{const mx=r.d==='h'?(r.a+.5)*g:r.f*g,my=r.d==='h'?r.f*g:(r.a+.5)*g;c.save();c.translate(mx,my);if(r.d==='v')c.rotate(Math.PI/2);
    const L=g*.8,T=ww*.95;c.lineCap='butt';c.fillStyle=S==='parch'?P.ink:PALS[S].ink;c.fillRect(-g/2,-ww*.6,g*.12,ww*1.2);c.fillRect(g/2-g*.12,-ww*.6,g*.12,ww*1.2);
    if(S!=='parch'){c.fillStyle='rgba(0,0,0,.3)';c.fillRect(-L/2+2,-T/2+3,L,T)}
    const dc=S==='board'?'#7a5232':S==='parch'?'#f1e6cc':'#c99a6b';c.fillStyle=dc;c.fillRect(-L/2,-T/2,L,T);c.strokeStyle=S==='parch'?P.ink:'rgba(60,35,20,.8)';c.lineWidth=Math.max(1,g/28);c.strokeRect(-L/2,-T/2,L,T);
    if(S!=='parch'){for(let i=1;i<4;i++){c.beginPath();c.moveTo(-L/2+i*L/4,-T/2);c.lineTo(-L/2+i*L/4,T/2);c.stroke()}c.fillStyle='rgba(255,255,255,.18)';c.fillRect(-L/2,-T/2,L,T*.25)}
    if(r.v==='locked'){c.fillStyle=S==='parch'?P.ink:'#5c5a6e';c.fillRect(-L/2,-T*.12,L,T*.24);c.beginPath();c.arc(L*.28,0,T*.32,0,7);c.fillStyle=S==='parch'?P.ink:'#d6c26a';c.fill()}
    else{c.beginPath();c.arc(L*.32,0,Math.max(1.2,T*.18),0,7);c.fillStyle=S==='parch'?P.ink:'#d6c26a';c.fill()}c.restore()});
  c.restore()}
/* ---------- naklejki: pęknięcia, mech, kamyki, liście, kwiaty, pajęczyny, lilie ---------- */
function mgDecals(c,G,g,S,P,matAt,Dblk,SW,SH){if(S==='parch')return;c.save();const lw=Math.max(1,g/30);
  const trees=new Set(G.o.filter(o=>['tree','pine','deadtree','palm'].includes(o.t)).map(o=>o.x+','+o.y));
  for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){const m=matAt(x,y),h=k=>H(x,y,100+k),X=x*g,Y=y*g;if(MM[m]&&MM[m].s)continue;
    if((m==='stone'||m==='tiles')&&h(0)<.06){c.strokeStyle='rgba(60,50,80,.45)';c.lineWidth=lw;c.beginPath();let px=X+h(1)*g,py=Y+h(2)*g;c.moveTo(px,py);for(let i=0;i<4;i++){px+=(h(3+i)-.5)*g*.4;py+=(h(8+i)-.5)*g*.4;c.lineTo(px,py)}c.stroke()}
    if((m==='stone'||m==='dirt'||m==='rubble')&&G.type!=='city'){const db=samp(Dblk,SW,SH,x+.5,y+.5);if(db<.8&&h(13)<(G.type==='cave'||G.type==='ruins'?.5:.07)){c.fillStyle=S==='board'?'rgba(70,110,50,.18)':'rgba(120,175,110,.2)';for(let i=0;i<7;i++){c.beginPath();c.arc(X+h(14+i%4)*g+(h(40+i)-.5)*g*.2,Y+h(20+i%4)*g+(h(45+i)-.5)*g*.2,g*(.05+h(26+i%4)*.08),0,7);c.fill()}}}
    if((m==='dirt'||m==='sand'||m==='rubble')&&h(30)<.3){for(let i=0;i<3;i++){const px=X+h(31+i)*g,py=Y+h(35+i)*g,r=g*(.03+h(39+i)*.04);c.fillStyle='rgba(0,0,0,.18)';c.beginPath();c.arc(px+r*.4,py+r*.4,r,0,7);c.fill();c.fillStyle=S==='board'?'#9a948a':'#d8d0dc';c.beginPath();c.arc(px,py,r,0,7);c.fill()}}
    if(m==='grass'){if(h(50)<.07){const cols=S==='board'?['#e8d35a','#e86a6a','#f2f2f2','#b98ae8']:['#fff3a8','#ffc0cf','#ffffff','#d9c2ff'];for(let i=0;i<5;i++){c.fillStyle=cols[Math.floor(h(51)*4)];c.beginPath();c.arc(X+(h(52)+(h(53+i)-.5)*.3)*g,Y+(h(58)+(h(59+i)-.5)*.3)*g,g*.035,0,7);c.fill()}}
      let near=false;for(let j=-1;j<=1&&!near;j++)for(let i=-1;i<=1;i++)if(trees.has((x+i)+','+(y+j))){near=true;break}
      if(near&&h(70)<.7){for(let i=0;i<4;i++){c.save();c.translate(X+h(71+i)*g,Y+h(76+i)*g);c.rotate(h(81+i)*6.28);c.fillStyle=S==='board'?['#8a6a2a','#a8842e','#6f8a35'][i%3]:['#e9c27a','#d9a66a','#b9d98a'][i%3];c.beginPath();c.ellipse(0,0,g*.06,g*.03,0,0,7);c.fill();c.restore()}}}
    if(m==='shallow'&&(G.type==='swamp'||G.type==='river')&&h(90)<.12){const px=X+h(91)*g,py=Y+h(92)*g,r=g*(.12+h(93)*.08);c.fillStyle=S==='board'?'#4f8a3a':'#9fd38f';c.beginPath();c.moveTo(px,py);c.arc(px,py,r,.4,6.0);c.closePath();c.fill();if(h(94)<.3){c.fillStyle='#ffd0e0';c.beginPath();c.arc(px,py,r*.3,0,7);c.fill()}}
    /* pajęczyny w narożnikach lochu */
    if(G.type==='dungeon'||G.type==='graveyard'||G.type==='ruins'){const sU=MM[matAt(x,y-1)]?.s,sL=MM[matAt(x-1,y)]?.s,sR=MM[matAt(x+1,y)]?.s;const corner=sU&&sL?[X,Y,1,1]:sU&&sR?[X+g,Y,-1,1]:null;
      if(corner&&h(95)<.45){const[cx0,cy0,sx,sy]=corner;c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=Math.max(.6,g/60);for(let i=0;i<5;i++){const a=i/4*Math.PI/2;c.beginPath();c.moveTo(cx0,cy0);c.lineTo(cx0+sx*Math.cos(a)*g*.55,cy0+sy*Math.sin(a)*g*.55);c.stroke()}
        for(let r=1;r<=3;r++){c.beginPath();for(let i=0;i<5;i++){const a=i/4*Math.PI/2,rr=r*g*.15;const px=cx0+sx*Math.cos(a)*rr,py=cy0+sy*Math.sin(a)*rr;i?c.lineTo(px,py):c.moveTo(px,py)}c.stroke()}}}}
  c.restore()}
/* ---------- światło z cieniami ścian ---------- */
function mgLight(c,G,g,S,P){if(S==='parch')return;const tod=MG_TOD||'day',A=PALS[S].amb[tod]??1;const L=G.o.filter(o=>(MOBJ[o.t]||{}).L);if(A>=1&&!L.length)return;
  const W=c.canvas.width,Hh=c.canvas.height,sc=.5,lc=document.createElement('canvas');lc.width=Math.ceil(W*sc);lc.height=Math.ceil(Hh*sc);const l=lc.getContext('2d');const a255=Math.round(A*255);
  l.fillStyle=tod==='night'?`rgb(${a255*.85|0},${a255*.9|0},${Math.min(255,a255*1.15)|0})`:tod==='dusk'?`rgb(${Math.min(255,a255*1.08)|0},${a255*.94|0},${a255*.86|0})`:`rgb(${a255},${a255},${a255})`;l.fillRect(0,0,lc.width,lc.height);
  /* odcinki blokujące światło */
  const segs=[];const sol=(x,y)=>mgSolid(G,x,y);for(let y=0;y<=G.h;y++)for(let x=0;x<=G.w;x++){if(x<G.w&&sol(x,y)!==sol(x,y-1))segs.push([x*g,y*g,(x+1)*g,y*g]);if(y<G.h&&sol(x,y)!==sol(x-1,y))segs.push([x*g,y*g,x*g,(y+1)*g])}
  Object.entries(G.e).forEach(([k,v])=>{if(v==='window'||v==='fence'||v==='bars'||v==='cliff')return;const[d,xy]=k.split(':'),[x,y]=xy.split(',').map(Number);segs.push(d==='h'?[x*g,y*g,(x+1)*g,y*g]:[x*g,y*g,x*g,(y+1)*g])});
  G.o.forEach(o=>{if((MOBJ[o.t]||{}).b==='all'){const X=o.x*g+g*.2,Y=o.y*g+g*.2,s=g*.6;segs.push([X,Y,X+s,Y],[X+s,Y,X+s,Y+s],[X+s,Y+s,X,Y+s],[X,Y+s,X,Y])}});
  const LK={torch:[4.5,'255,190,120'],lantern:[6,'255,220,160'],candle:[2.6,'255,214,150'],glow:[2.4,'150,210,255'],campfire:[6.5,'255,170,100']};
  l.globalCompositeOperation='lighter';
  L.forEach(o=>{const k=['mushroom','crystal'].includes(o.t)?'glow':MOBJ[o.t].L,[rc,col]=LK[k]||LK.torch,R=rc*g,ox=o.x*g+g/2,oy=o.y*g+g/2;
    const near=segs.filter(s=>Math.min(s[0],s[2])<ox+R&&Math.max(s[0],s[2])>ox-R&&Math.min(s[1],s[3])<oy+R&&Math.max(s[1],s[3])>oy-R).map(s=>({x1:s[0],y1:s[1],x2:s[2],y2:s[3]}));
    /* źródło lekko odsunięte od ściany, żeby nie siedziało w niej */
    const poly=lightPoly({x:ox+.01,y:oy+.013},near,R);l.save();l.scale(sc,sc);l.beginPath();poly.forEach((p,i)=>i?l.lineTo(p.x,p.y):l.moveTo(p.x,p.y));l.closePath();l.clip();
    const gr=l.createRadialGradient(ox,oy,0,ox,oy,R),a=PALS[S].lightA*(tod==='day'?.35:1);gr.addColorStop(0,`rgba(${col},${a})`);gr.addColorStop(.45,`rgba(${col},${a*.55})`);gr.addColorStop(1,`rgba(${col},0)`);l.fillStyle=gr;l.fillRect(ox-R,oy-R,R*2,R*2);l.restore()});
  c.save();c.globalCompositeOperation='multiply';c.imageSmoothingEnabled=true;c.filter=`blur(${Math.max(1,g*.22)}px)`;c.drawImage(lc,0,0,W,Hh);c.filter='none';
  /* poświata (miękki blask nad źródłami) */
  c.globalCompositeOperation='screen';L.forEach(o=>{const k=['mushroom','crystal'].includes(o.t)?'glow':MOBJ[o.t].L,[rc,col]=LK[k]||LK.torch,ox=o.x*g+g/2,oy=o.y*g+g/2,R=g*.7,gr=c.createRadialGradient(ox,oy,0,ox,oy,R);gr.addColorStop(0,`rgba(${col},${S==='parch'?.1:.35})`);gr.addColorStop(1,`rgba(${col},0)`);c.fillStyle=gr;c.fillRect(ox-R,oy-R,R*2,R*2)});c.restore()}
function lightPoly(o,segs,R){const box=[{x1:o.x-R,y1:o.y-R,x2:o.x+R,y2:o.y-R},{x1:o.x+R,y1:o.y-R,x2:o.x+R,y2:o.y+R},{x1:o.x+R,y1:o.y+R,x2:o.x-R,y2:o.y+R},{x1:o.x-R,y1:o.y+R,x2:o.x-R,y2:o.y-R}],all=segs.concat(box),angs=[];
  all.forEach(s=>{[[s.x1,s.y1],[s.x2,s.y2]].forEach(([x,y])=>{const a=Math.atan2(y-o.y,x-o.x);angs.push(a-1e-4,a,a+1e-4)})});for(let i=0;i<32;i++)angs.push(i/32*Math.PI*2-Math.PI);
  const pts=[];angs.sort((a,b)=>a-b).forEach(a=>{const e={x:o.x+Math.cos(a)*R*2,y:o.y+Math.sin(a)*R*2};let best=null;all.forEach(s=>{const h=segX(o,e,{x:s.x1,y:s.y1},{x:s.x2,y:s.y2});if(h&&(!best||h.u<best.u))best=h});if(best)pts.push(best)});return pts}
})();
/* ================= obiekty 2: cieniowane, ze światłem z lewej góry ================= */
Object.assign(MOBJ,{opengrave:{d:1},fireplace:{b:'move',L:'torch'},woodpile:{b:'move',cov:'half'},throne:{b:'move',cov:'half'},bench:{d:1,cov:'half'},rack:{b:'move',cov:'half'},cauldron:{b:'move',cov:'half'},bookpile:{d:1},rubblepile:{d:1,cov:'half'},cage:{b:'move',cov:'tq'},banner:{},candles:{L:'candle'},pew:{d:1,cov:'half'}});
(()=>{
const H=(a,b,k)=>{let h=(a*374761393+b*668265263+k*1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const SH=(hex,f)=>shade(hex,f);
const old=mgDrawObj;
const PALO={pastel:{wood:'#d9ae7e',woodD:'#a87b52',metal:'#9a98b4',stone:'#d2cbe2',stoneD:'#a69dbe',leaf:['#9fd492','#8bc982','#b5e2a4','#a8dc9a'],leafD:'#5f9a5c',trunk:'#a07a58',cloth:['#e9a7b8','#a7c6ea','#c9b0e6','#f1d7a0','#a9dcc0'],fire:'#ffb36b',dark:'#4d4660'},
  board:{wood:'#9a6a3e',woodD:'#5e3f22',metal:'#7c7c86',stone:'#8e8a83',stoneD:'#5a5650',leaf:['#4f8a3a','#5f9a45','#3f7a30','#6aa34d'],leafD:'#2a5420',trunk:'#5b3f26',cloth:['#8e2f3a','#2f5a8e','#6a3f8e','#b8864a','#2f7a55'],fire:'#ff8a2b',dark:'#1e1a16'}};
function shadowEll(c,X,Y,rx,ry,g,a){c.save();c.fillStyle=`rgba(20,10,40,${a||.35})`;c.filter=`blur(${Math.max(1,g*.07)}px)`;c.beginPath();c.ellipse(X+g*.14,Y+g*.17,rx,ry,0,0,7);c.fill();c.restore()}
function ball(c,X,Y,r,col,dk){const gr=c.createRadialGradient(X-r*.35,Y-r*.4,r*.1,X,Y,r);gr.addColorStop(0,SH(col,.22));gr.addColorStop(.65,col);gr.addColorStop(1,dk||SH(col,-.25));c.fillStyle=gr;c.beginPath();c.arc(X,Y,r,0,7);c.fill()}
function rrect(c,x,y,w,h,r){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)}
function boxShade(c,x,y,w,h,r,col,g){const gr=c.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,SH(col,.15));gr.addColorStop(1,SH(col,-.15));c.fillStyle=gr;rrect(c,x,y,w,h,r);c.fill();c.strokeStyle=SH(col,-.45);c.lineWidth=Math.max(1,g/30);c.stroke()}
function flame(c,X,Y,s,P){const gr=c.createRadialGradient(X,Y,0,X,Y,s);gr.addColorStop(0,'#fffbe0');gr.addColorStop(.35,'#ffd56b');gr.addColorStop(.7,P.fire);gr.addColorStop(1,'rgba(255,120,40,0)');c.fillStyle=gr;c.beginPath();c.arc(X,Y,s,0,7);c.fill()}
mgDrawObj=function(c,Pm,o,g){if(Pm&&Pm.line)return old(c,Pm,o,g);if(MG_ART&&mgArtObj(c,o,g))return;const S=Pm===MG_PAL.board?'board':'pastel',P=PALO[S],X=o.x*g+g/2,Y=o.y*g+g/2,r=k=>H(o.x,o.y,k),lw=Math.max(1,g/32);c.save();c.lineJoin='round';
  switch(o.t){
  case 'tree':{const R=g*(.72+r(1)*.38),base=P.leaf[Math.floor(r(2)*4)];shadowEll(c,X,Y,R*.95,R*.85,g,.38);
    c.fillStyle=SH(P.leafD,-.1);c.beginPath();for(let i=0;i<=24;i++){const a=i/24*6.283,rr=R*(.92+(H(o.x,o.y,10+i%9)-.5)*.16);c.lineTo(X+Math.cos(a)*rr,Y+Math.sin(a)*rr)}c.fill();
    const n=7;for(let i=0;i<n;i++){const a=i/n*6.283+r(3)*6,d=R*.48,rr=R*(.42+r(20+i)*.14);ball(c,X+Math.cos(a)*d,Y+Math.sin(a)*d,rr,SH(base,(r(30+i)-.5)*.12),SH(base,-.28))}
    ball(c,X-R*.08,Y-R*.1,R*.5,SH(base,.06),SH(base,-.22));for(let i=0;i<5;i++){c.fillStyle='rgba(255,255,255,.16)';c.beginPath();c.arc(X-R*.3+r(40+i)*R*.5,Y-R*.4+r(45+i)*R*.45,R*.1,0,7);c.fill()}break}
  case 'pine':{const R=g*(.66+r(1)*.3);shadowEll(c,X,Y,R*.85,R*.75,g,.4);for(let k=0;k<3;k++){const rk=R*(1-k*.28),col=SH(P.leaf[2],-.25+k*.12);c.beginPath();for(let i=0;i<=20;i++){const a=i/20*6.283+k*.3,rad=i%2?rk*.62:rk;c.lineTo(X+Math.cos(a)*rad,Y+Math.sin(a)*rad)}c.closePath();
      const gr=c.createRadialGradient(X-rk*.3,Y-rk*.3,0,X,Y,rk);gr.addColorStop(0,SH(col,.18));gr.addColorStop(1,SH(col,-.15));c.fillStyle=gr;c.fill();c.strokeStyle=SH(P.leafD,-.1);c.lineWidth=lw;c.stroke()}c.fillStyle=P.trunk;c.beginPath();c.arc(X,Y,g*.06,0,7);c.fill();break}
  case 'deadtree':{shadowEll(c,X,Y,g*.4,g*.3,g,.25);c.strokeStyle=SH(P.trunk,-.2);c.lineCap='round';const br=(x,y,a,len,w,d)=>{if(d>3||len<g*.06)return;const x2=x+Math.cos(a)*len,y2=y+Math.sin(a)*len;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();br(x2,y2,a-.5,len*.62,w*.65,d+1);br(x2,y2,a+.45,len*.58,w*.65,d+1)};
    for(let i=0;i<4;i++)br(X,Y,i/4*6.28+r(5)*2,g*.42,lw*3.2,0);c.fillStyle=P.trunk;c.beginPath();c.arc(X,Y,g*.1,0,7);c.fill();break}
  case 'palm':{shadowEll(c,X,Y,g*.7,g*.55,g,.3);for(let i=0;i<8;i++){const a=i/8*6.283+r(2),L=g*(.75+r(10+i)*.2),col=P.leaf[i%4];c.save();c.translate(X,Y);c.rotate(a);c.fillStyle=col;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(L*.5,-g*.18,L,0);c.quadraticCurveTo(L*.5,g*.18,0,0);c.fill();c.strokeStyle=SH(col,-.3);c.lineWidth=lw;c.beginPath();c.moveTo(0,0);c.lineTo(L,0);c.stroke();c.restore()}ball(c,X,Y,g*.1,P.trunk);break}
  case 'bush':{const R=g*.36;shadowEll(c,X,Y,R*1.1,R*.9,g,.3);const base=P.leaf[Math.floor(r(2)*4)];for(let i=0;i<5;i++){const a=i/5*6.283+r(3)*6;ball(c,X+Math.cos(a)*R*.45,Y+Math.sin(a)*R*.45,R*.55,SH(base,-.05),SH(base,-.3))}ball(c,X-R*.1,Y-R*.12,R*.5,base);
    if(r(9)<.35)for(let i=0;i<5;i++){c.fillStyle=S==='board'?'#c02a3a':'#ff8fa6';c.beginPath();c.arc(X+(r(50+i)-.5)*R*1.3,Y+(r(55+i)-.5)*R*1.3,g*.03,0,7);c.fill()}break}
  case 'boulder':case 'rocks':case 'rubblepile':{const n=o.t==='rocks'?3:o.t==='rubblepile'?6:1;for(let k=0;k<n;k++){const R=g*(o.t==='boulder'?.42:o.t==='rocks'?.17:.13+r(60+k)*.08),cx=X+(n>1?(r(70+k)-.5)*g*.6:0),cy=Y+(n>1?(r(80+k)-.5)*g*.6:0);shadowEll(c,cx,cy,R,R*.8,g,.32);
      const pts=[];const m=7;for(let i=0;i<m;i++){const a=i/m*6.283+r(90+k),rad=R*(.78+H(o.x+k,o.y,100+i)*.28);pts.push([cx+Math.cos(a)*rad,cy+Math.sin(a)*rad])}
      c.fillStyle=SH(P.stone,-.08);c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill();c.strokeStyle=SH(P.stoneD,-.35);c.lineWidth=lw;c.stroke();
      for(let i=0;i<m;i++){const[a1,b1]=pts[i],[a2,b2]=pts[(i+1)%m],mx=(a1+a2)/2-cx,my=(b1+b2)/2-cy,lit=(-mx-my)/(R*1.4);c.fillStyle=lit>0?`rgba(255,255,255,${Math.min(.35,lit*.4)})`:`rgba(0,0,0,${Math.min(.3,-lit*.3)})`;c.beginPath();c.moveTo(cx+(a1-cx)*.35,cy+(b1-cy)*.35);c.lineTo(a1,b1);c.lineTo(a2,b2);c.lineTo(cx+(a2-cx)*.35,cy+(b2-cy)*.35);c.closePath();c.fill()}
      if(o.t==='boulder'&&r(7)<.4){c.fillStyle=S==='board'?'rgba(80,120,50,.5)':'rgba(140,200,120,.55)';c.beginPath();c.arc(cx-R*.2,cy-R*.25,R*.3,0,7);c.fill()}}break}
  case 'stalagmite':{const R=g*.36;shadowEll(c,X,Y,R,R*.8,g,.35);for(let k=3;k>=0;k--){ball(c,X-k*R*.04,Y-k*R*.05,R*(.4+k*.2),SH(P.stone,-.1+(3-k)*.08),SH(P.stoneD,-.2))}break}
  case 'barrel':{const R=g*.31;shadowEll(c,X,Y,R,R*.9,g);ball(c,X,Y,R,P.wood,SH(P.woodD,-.1));c.strokeStyle=SH(P.woodD,-.2);c.lineWidth=lw;for(let i=-2;i<=2;i++){const xx=X+i*R*.34;const hh=Math.sqrt(Math.max(0,R*R-(i*R*.34)**2));c.beginPath();c.moveTo(xx,Y-hh);c.lineTo(xx,Y+hh);c.stroke()}
    c.strokeStyle=P.metal;c.lineWidth=lw*1.8;c.beginPath();c.arc(X,Y,R*.97,0,7);c.stroke();c.beginPath();c.arc(X,Y,R*.62,0,7);c.stroke();c.fillStyle=SH(P.woodD,-.3);c.beginPath();c.arc(X+R*.25,Y-R*.2,R*.07,0,7);c.fill();break}
  case 'crate':{const s=g*.34;shadowEll(c,X,Y,s*1.1,s,g);boxShade(c,X-s,Y-s,s*2,s*2,g*.03,P.wood,g);c.strokeStyle=SH(P.woodD,-.15);c.lineWidth=lw;for(let i=1;i<3;i++){c.beginPath();c.moveTo(X-s,Y-s+i*s*2/3);c.lineTo(X+s,Y-s+i*s*2/3);c.stroke()}
    c.lineWidth=lw*2.2;c.strokeStyle=SH(P.woodD,0);c.strokeRect(X-s+lw,Y-s+lw,s*2-2*lw,s*2-2*lw);c.beginPath();c.moveTo(X-s,Y-s);c.lineTo(X+s,Y+s);c.stroke();c.fillStyle=P.metal;[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{c.beginPath();c.arc(X+a*s*.8,Y+b*s*.8,g*.02,0,7);c.fill()});break}
  case 'chest':{const w=g*.3,h=g*.2;shadowEll(c,X,Y,w,h,g);boxShade(c,X-w,Y-h,w*2,h*2,g*.04,S==='board'?'#7a4b28':'#c98f5c',g);c.fillStyle=P.metal;c.fillRect(X-w,Y-h*.15,w*2,h*.3);c.fillRect(X-w*.55,Y-h,w*.14,h*2);c.fillRect(X+w*.41,Y-h,w*.14,h*2);c.fillStyle=S==='board'?'#d6b24a':'#f3d36b';c.fillRect(X-g*.035,Y-g*.04,g*.07,g*.08);break}
  case 'table':case 'counter':{const w=g*(o.t==='counter'?.45:.4),h=g*.32;shadowEll(c,X,Y,w,h,g);boxShade(c,X-w,Y-h,w*2,h*2,g*.06,P.wood,g);c.strokeStyle=SH(P.woodD,-.05);c.lineWidth=lw;for(let i=1;i<3;i++){c.beginPath();c.moveTo(X-w,Y-h+i*h*2/3);c.lineTo(X+w,Y-h+i*h*2/3);c.stroke()}
    if(o.t==='table'){const it=Math.floor(r(4)*4);if(it===0){ball(c,X-w*.4,Y-h*.2,g*.06,'#e8e4f0');ball(c,X+w*.35,Y+h*.1,g*.05,S==='board'?'#9a7a4a':'#e6c98f')}else if(it===1){c.fillStyle='#f4f0e6';c.save();c.translate(X,Y);c.rotate(r(5));c.fillRect(-g*.12,-g*.08,g*.24,g*.16);c.restore()}else if(it===2){flame(c,X,Y,g*.08,P)}}break}
  case 'chair':case 'bench':case 'pew':{const w=o.t==='chair'?g*.17:g*.42,h=g*.15;shadowEll(c,X,Y,w,h,g,.25);boxShade(c,X-w,Y-h,w*2,h*2,g*.04,SH(P.wood,-.08),g);c.fillStyle=SH(P.woodD,-.15);c.fillRect(X-w,Y-h,w*2,h*.4);break}
  case 'bed':{const w=g*.33,h=g*.44;shadowEll(c,X,Y,w,h,g);boxShade(c,X-w,Y-h,w*2,h*2,g*.05,P.woodD,g);rrect(c,X-w*.85,Y-h*.9,w*1.7,h*.42,g*.06);c.fillStyle='#f6f3fb';c.fill();c.strokeStyle='rgba(0,0,0,.15)';c.stroke();
    const bc=P.cloth[Math.floor(r(6)*5)];const gr=c.createLinearGradient(X,Y-h*.3,X,Y+h);gr.addColorStop(0,SH(bc,.15));gr.addColorStop(1,SH(bc,-.1));c.fillStyle=gr;rrect(c,X-w*.9,Y-h*.38,w*1.8,h*1.28,g*.05);c.fill();c.fillStyle='rgba(255,255,255,.35)';c.fillRect(X-w*.9,Y-h*.38,w*1.8,h*.14);break}
  case 'shelf':{const w=g*.46,h=g*.2;shadowEll(c,X,Y,w,h,g);boxShade(c,X-w,Y-h,w*2,h*2,g*.03,P.woodD,g);for(let i=0;i<9;i++){c.fillStyle=SH(P.cloth[(i+Math.floor(r(1)*5))%5],(r(10+i)-.5)*.3);c.fillRect(X-w*.9+i*w*.2,Y-h*.65,w*.17,h*1.3)}break}
  case 'bookpile':{for(let i=0;i<4;i++){c.save();c.translate(X+(r(i)-.5)*g*.3,Y+(r(i+5)-.5)*g*.3);c.rotate(r(i+9)*3);c.fillStyle=P.cloth[i%5];c.fillRect(-g*.1,-g*.07,g*.2,g*.14);c.fillStyle='#f6f0e0';c.fillRect(-g*.1,g*.04,g*.2,g*.03);c.restore()}break}
  case 'pillar':{const R=g*.38;shadowEll(c,X,Y,R*1.05,R,g,.4);c.fillStyle=SH(P.stoneD,-.05);rrect(c,X-R,Y-R,R*2,R*2,g*.05);c.fill();ball(c,X,Y,R*.78,P.stone,P.stoneD);c.strokeStyle=SH(P.stoneD,-.15);c.lineWidth=lw;for(let i=0;i<12;i++){const a=i/12*6.283;c.beginPath();c.moveTo(X+Math.cos(a)*R*.35,Y+Math.sin(a)*R*.35);c.lineTo(X+Math.cos(a)*R*.75,Y+Math.sin(a)*R*.75);c.stroke()}break}
  case 'statue':{const R=g*.4;shadowEll(c,X,Y,R,R*.9,g,.4);boxShade(c,X-R,Y-R,R*2,R*2,g*.05,P.stoneD,g);ball(c,X,Y+R*.15,R*.55,P.stone,P.stoneD);ball(c,X,Y-R*.25,R*.3,SH(P.stone,.05),P.stoneD);break}
  case 'throne':{const w=g*.38;shadowEll(c,X,Y,w,w,g,.4);boxShade(c,X-w,Y-w*.8,w*2,w*1.8,g*.08,S==='board'?'#8a6a2a':'#e6c98f',g);c.fillStyle=P.cloth[0];rrect(c,X-w*.65,Y-w*.35,w*1.3,w*1.1,g*.05);c.fill();c.fillStyle=S==='board'?'#d6b24a':'#ffe08a';[-.7,0,.7].forEach(k=>{c.beginPath();c.arc(X+k*w,Y-w*.85,g*.06,0,7);c.fill()});break}
  case 'altar':{const w=g*.42,h=g*.3;shadowEll(c,X,Y,w,h,g,.4);boxShade(c,X-w,Y-h,w*2,h*2,g*.04,P.stone,g);c.fillStyle=P.cloth[2];c.fillRect(X-w*.35,Y-h,w*.7,h*2);c.fillStyle=S==='board'?'#d6b24a':'#ffe08a';c.fillRect(X-g*.03,Y-h*.6,g*.06,h*1.2);c.fillRect(X-g*.1,Y-h*.25,g*.2,g*.05);flame(c,X-w*.75,Y-h*.5,g*.07,P);flame(c,X+w*.75,Y-h*.5,g*.07,P);break}
  case 'sarcophagus':{const w=g*.42,h=g*.3;shadowEll(c,X,Y,w,h,g,.4);boxShade(c,X-w,Y-h,w*2,h*2,g*.1,P.stone,g);c.strokeStyle=SH(P.stoneD,-.2);c.lineWidth=lw;rrect(c,X-w*.8,Y-h*.7,w*1.6,h*1.4,g*.08);c.stroke();ball(c,X-w*.5,Y,h*.35,SH(P.stone,.05),P.stoneD);c.beginPath();c.moveTo(X-w*.2,Y);c.lineTo(X+w*.65,Y);c.stroke();break}
  case 'brazier':case 'cauldron':{const R=g*.27;shadowEll(c,X,Y,R,R,g);ball(c,X,Y,R,SH(P.metal,-.2),SH(P.metal,-.5));c.fillStyle=o.t==='cauldron'?(S==='board'?'#3f7a30':'#9fe08a'):'#3a2018';c.beginPath();c.arc(X,Y,R*.72,0,7);c.fill();if(o.t==='brazier'){for(let i=0;i<5;i++){c.fillStyle=i%2?'#ff7a2a':'#ffb347';c.beginPath();c.arc(X+(r(i)-.5)*R*.8,Y+(r(i+5)-.5)*R*.8,R*.18,0,7);c.fill()}flame(c,X,Y,R*.9,P)}else{c.fillStyle='rgba(255,255,255,.4)';c.beginPath();c.arc(X-R*.2,Y-R*.15,R*.15,0,7);c.fill()}break}
  case 'campfire':{for(let i=0;i<9;i++){const a=i/9*6.283;ball(c,X+Math.cos(a)*g*.32,Y+Math.sin(a)*g*.32,g*.08,P.stone,P.stoneD)}c.fillStyle='#2a1a12';c.beginPath();c.arc(X,Y,g*.24,0,7);c.fill();c.strokeStyle=P.trunk;c.lineCap='round';c.lineWidth=g*.08;[[-.2,-.12,.2,.12],[-.2,.12,.2,-.12],[0,-.22,0,.22]].forEach(([a,b,d,e])=>{c.beginPath();c.moveTo(X+a*g,Y+b*g);c.lineTo(X+d*g,Y+e*g);c.stroke()});flame(c,X,Y,g*.3,P);break}
  case 'torch':case 'lantern':case 'candles':{if(o.t==='candles'){for(let i=0;i<3;i++){const cx=X+(r(i)-.5)*g*.4,cy=Y+(r(i+4)-.5)*g*.4;c.fillStyle='#f4f0e6';c.beginPath();c.arc(cx,cy,g*.04,0,7);c.fill();flame(c,cx,cy,g*.07,P)}break}
    c.fillStyle=o.t==='lantern'?P.metal:P.trunk;c.beginPath();c.arc(X,Y,g*.08,0,7);c.fill();flame(c,X,Y,g*.15,P);break}
  case 'tent':{const R=g*.62,col=P.cloth[Math.floor(r(5)*5)];shadowEll(c,X,Y,R*.9,R*.8,g,.35);const pts=[[X,Y-R],[X+R,Y],[X,Y+R],[X-R,Y]];
    [[0,1,.18],[1,2,-.12],[2,3,-.22],[3,0,.08]].forEach(([a,b,f])=>{c.fillStyle=SH(col,f);c.beginPath();c.moveTo(X,Y);c.lineTo(...pts[a]);c.lineTo(...pts[b]);c.closePath();c.fill()});c.strokeStyle=SH(col,-.4);c.lineWidth=lw;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.stroke();
    c.beginPath();c.moveTo(pts[0][0],pts[0][1]);c.lineTo(pts[2][0],pts[2][1]);c.moveTo(pts[1][0],pts[1][1]);c.lineTo(pts[3][0],pts[3][1]);c.stroke();ball(c,X,Y,g*.05,SH(P.wood,-.1));break}
  case 'well':case 'fountain':{const R=g*.44;shadowEll(c,X,Y,R,R,g,.4);c.fillStyle=SH(P.stoneD,-.05);c.beginPath();c.arc(X,Y,R,0,7);c.fill();c.strokeStyle=SH(P.stoneD,-.3);c.lineWidth=lw;for(let i=0;i<12;i++){const a=i/12*6.283;c.beginPath();c.moveTo(X+Math.cos(a)*R*.7,Y+Math.sin(a)*R*.7);c.lineTo(X+Math.cos(a)*R,Y+Math.sin(a)*R);c.stroke()}
    const gr=c.createRadialGradient(X-R*.2,Y-R*.2,0,X,Y,R*.7);gr.addColorStop(0,o.t==='fountain'?'#d6f2fb':'#3a4a6a');gr.addColorStop(1,o.t==='fountain'?'#7fbfe0':'#141a2a');c.fillStyle=gr;c.beginPath();c.arc(X,Y,R*.68,0,7);c.fill();
    if(o.t==='fountain'){ball(c,X,Y,R*.18,P.stone,P.stoneD);c.strokeStyle='rgba(255,255,255,.6)';c.beginPath();c.arc(X,Y,R*.38,0,7);c.stroke()}break}
  case 'cart':{const w=g*.42,h=g*.3;shadowEll(c,X,Y,w,h,g);[[-.32,-1.05],[.32,-1.05],[-.32,1.05],[.32,1.05]].forEach(([a,b])=>{c.fillStyle=SH(P.woodD,-.2);rrect(c,X+a*g-g*.1,Y+b*h-g*.04,g*.2,g*.08,g*.03);c.fill()});boxShade(c,X-w,Y-h,w*2,h*2,g*.03,P.wood,g);
    c.strokeStyle=SH(P.woodD,0);c.lineWidth=lw;for(let i=1;i<4;i++){c.beginPath();c.moveTo(X-w+i*w/2,Y-h);c.lineTo(X-w+i*w/2,Y+h);c.stroke()}c.lineWidth=lw*2;c.beginPath();c.moveTo(X+w,Y-h*.4);c.lineTo(X+w+g*.3,Y-h*.4);c.moveTo(X+w,Y+h*.4);c.lineTo(X+w+g*.3,Y+h*.4);c.stroke();if(r(3)<.6){ball(c,X-w*.4,Y,g*.1,'#e6c98f');ball(c,X+w*.3,Y-h*.2,g*.09,P.cloth[1])}break}
  case 'stall':{const w=g*.46,h=g*.4,col=P.cloth[Math.floor(r(6)*5)];shadowEll(c,X,Y,w,h,g);for(let i=0;i<6;i++){c.fillStyle=i%2?'#f6f3fb':col;c.fillRect(X-w+i*w/3,Y-h,w/3,h*2)}c.strokeStyle=SH(col,-.4);c.lineWidth=lw;c.strokeRect(X-w,Y-h,w*2,h*2);c.fillStyle='rgba(255,255,255,.2)';c.fillRect(X-w,Y-h,w*2,h*.5);
    for(let i=0;i<6;i++){c.fillStyle=i%2?'#f6f3fb':col;c.beginPath();c.arc(X-w+(i+.5)*w/3,Y+h,w/6,0,Math.PI);c.fill()}break}
  case 'opengrave':{shadowEll(c,X,Y,g*.25,g*.4,g,.2);c.fillStyle=S==='board'?'#3a2a1a':'#5a4636';rrect(c,X-g*.2,Y-g*.38,g*.4,g*.76,g*.04);c.fill();c.fillStyle=S==='board'?'#7a5c3b':'#c9ad8a';c.beginPath();c.ellipse(X+g*.33,Y,g*.14,g*.36,0,0,7);c.fill();break}
  case 'fireplace':{const w=g*.42;shadowEll(c,X,Y,w,g*.25,g,.4);boxShade(c,X-w,Y-g*.3,w*2,g*.6,g*.04,P.stoneD,g);c.fillStyle='#2a1a12';c.fillRect(X-w*.6,Y-g*.12,w*1.2,g*.32);flame(c,X,Y+g*.05,g*.22,P);break}
  case 'woodpile':{for(let i=0;i<5;i++){const yy=Y-g*.25+i*g*.12;c.fillStyle=SH(P.trunk,(i%2?-.1:.05));rrect(c,X-g*.38,yy,g*.76,g*.1,g*.05);c.fill();c.fillStyle=SH(P.wood,.15);c.beginPath();c.arc(X+g*.36,yy+g*.05,g*.05,0,7);c.fill()}break}
  case 'grave':{const vt=Math.floor(r(77)*4),w=g*.22;if(vt===1){shadowEll(c,X,Y,g*.2,g*.3,g,.25);c.fillStyle=S==='board'?'#6a5a40':'#cdb89a';c.beginPath();c.ellipse(X,Y+g*.1,g*.2,g*.3,0,0,7);c.fill();c.fillStyle=SH(P.stone,-.05);c.fillRect(X-g*.04,Y-g*.42,g*.08,g*.36);c.fillRect(X-g*.15,Y-g*.32,g*.3,g*.08);c.strokeStyle=SH(P.stoneD,-.3);c.lineWidth=lw;c.strokeRect(X-g*.04,Y-g*.42,g*.08,g*.36);break}
    if(vt===2){shadowEll(c,X,Y,g*.2,g*.2,g,.35);boxShade(c,X-g*.16,Y-g*.16,g*.32,g*.32,g*.02,P.stone,g);c.fillStyle=SH(P.stone,.15);c.beginPath();c.moveTo(X-g*.16,Y-g*.16);c.lineTo(X,Y);c.lineTo(X+g*.16,Y-g*.16);c.closePath();c.fill();break}
    if(vt===3){shadowEll(c,X,Y,g*.22,g*.38,g,.25);boxShade(c,X-g*.2,Y-g*.38,g*.4,g*.76,g*.04,SH(P.stone,-.05),g);c.strokeStyle=SH(P.stoneD,-.25);c.lineWidth=lw;c.beginPath();c.moveTo(X,Y-g*.28);c.lineTo(X,Y+g*.1);c.moveTo(X-g*.1,Y-g*.16);c.lineTo(X+g*.1,Y-g*.16);c.stroke();break}
    shadowEll(c,X,Y,w,g*.32,g,.25);c.fillStyle=S==='board'?'#6a5a40':'#cdb89a';c.beginPath();c.ellipse(X,Y+g*.12,w*1.05,g*.3,0,0,7);c.fill();boxShade(c,X-w*.9,Y-g*.4,w*1.8,g*.22,g*.08,P.stone,g);break}
  case 'grave_old':{const w=g*.22;shadowEll(c,X,Y,w,g*.32,g,.25);c.fillStyle=S==='board'?'#6a5a40':'#cdb89a';c.beginPath();c.ellipse(X,Y+g*.12,w*1.05,g*.3,0,0,7);c.fill();boxShade(c,X-w*.9,Y-g*.4,w*1.8,g*.22,g*.08,P.stone,g);c.strokeStyle=SH(P.stoneD,-.3);c.beginPath();c.moveTo(X,Y-g*.36);c.lineTo(X,Y-g*.22);c.moveTo(X-g*.05,Y-g*.3);c.lineTo(X+g*.05,Y-g*.3);c.stroke();break}
  case 'log':{const w=g*.45,h=g*.13;c.save();c.translate(X,Y);c.rotate((r(1)-.5)*1.2);shadowEll(c,0,0,w,h,g,.3);const gr=c.createLinearGradient(0,-h,0,h);gr.addColorStop(0,SH(P.trunk,.2));gr.addColorStop(1,SH(P.trunk,-.25));c.fillStyle=gr;rrect(c,-w,-h,w*2,h*2,h);c.fill();
    c.strokeStyle=SH(P.trunk,-.35);c.lineWidth=lw;for(let i=0;i<4;i++){c.beginPath();c.moveTo(-w*.7+i*w*.45,-h*.6);c.lineTo(-w*.5+i*w*.45,h*.5);c.stroke()}c.fillStyle=SH(P.wood,.15);c.beginPath();c.ellipse(w-h*.4,0,h*.4,h*.95,0,0,7);c.fill();c.strokeStyle=SH(P.woodD,0);c.beginPath();c.ellipse(w-h*.4,0,h*.2,h*.5,0,0,7);c.stroke();c.restore();break}
  case 'hay':{const w=g*.38,h=g*.27;shadowEll(c,X,Y,w,h,g);boxShade(c,X-w,Y-h,w*2,h*2,g*.08,S==='board'?'#c9a94a':'#f3dc8a',g);c.strokeStyle='rgba(120,90,30,.45)';c.lineWidth=lw;for(let i=0;i<9;i++){c.beginPath();c.moveTo(X-w+r(i)*w*2,Y-h);c.lineTo(X-w+r(i+9)*w*2,Y+h);c.stroke()}c.strokeStyle=SH(P.woodD,-.2);c.lineWidth=lw*1.5;c.beginPath();c.moveTo(X-w*.4,Y-h);c.lineTo(X-w*.4,Y+h);c.moveTo(X+w*.4,Y-h);c.lineTo(X+w*.4,Y+h);c.stroke();break}
  case 'mushroom':case 'crystal':{if(o.t==='mushroom'){for(let i=0;i<4;i++){const cx=X+(r(i)-.5)*g*.55,cy=Y+(r(i+4)-.5)*g*.55,rr=g*(.06+r(i+8)*.06);ball(c,cx,cy,rr,S==='board'?'#4fb6d6':'#b9ecff','#5aa6c8');c.fillStyle='rgba(255,255,255,.7)';c.beginPath();c.arc(cx-rr*.3,cy-rr*.3,rr*.25,0,7);c.fill()}break}
    const col=S==='board'?'#8a6ad6':'#cdb8ff';for(let i=0;i<3;i++){c.save();c.translate(X+(r(i)-.5)*g*.3,Y+(r(i+3)-.5)*g*.3);c.rotate(r(i+6)*6);const L=g*(.18+r(i+9)*.14);c.fillStyle=col;c.beginPath();c.moveTo(0,-L);c.lineTo(L*.35,0);c.lineTo(0,L*.4);c.lineTo(-L*.35,0);c.closePath();c.fill();c.fillStyle='rgba(255,255,255,.5)';c.beginPath();c.moveTo(0,-L);c.lineTo(L*.35,0);c.lineTo(0,0);c.closePath();c.fill();c.restore()}break}
  case 'rack':{const w=g*.42;shadowEll(c,X,Y,w,g*.12,g);c.fillStyle=P.woodD;c.fillRect(X-w,Y-g*.06,w*2,g*.12);c.strokeStyle=P.metal;c.lineWidth=lw*1.6;for(let i=0;i<4;i++){const xx=X-w*.75+i*w*.5;c.beginPath();c.moveTo(xx,Y-g*.32);c.lineTo(xx,Y+g*.3);c.stroke()}break}
  case 'cage':{const w=g*.4;shadowEll(c,X,Y,w,w,g);c.strokeStyle=P.metal;c.lineWidth=lw*1.6;c.strokeRect(X-w,Y-w,w*2,w*2);for(let i=1;i<5;i++){c.beginPath();c.moveTo(X-w+i*w*.4,Y-w);c.lineTo(X-w+i*w*.4,Y+w);c.stroke()}break}
  case 'banner':{c.fillStyle=P.cloth[Math.floor(r(1)*5)];c.fillRect(X-g*.2,Y-g*.45,g*.4,g*.22);c.fillStyle=S==='board'?'#d6b24a':'#ffe08a';c.fillRect(X-g*.22,Y-g*.47,g*.44,g*.04);break}
  case 'mast':{ball(c,X,Y,g*.2,P.wood,P.woodD);c.strokeStyle=P.woodD;c.lineWidth=g*.08;c.beginPath();c.moveTo(X-g*1.3,Y);c.lineTo(X+g*1.3,Y);c.stroke();c.strokeStyle='rgba(240,230,210,.8)';c.lineWidth=lw;for(let i=-1;i<=1;i+=2){c.beginPath();c.moveTo(X,Y);c.lineTo(X+i*g*1.3,Y+g*.6);c.stroke()}break}
  case 'bones':{c.strokeStyle='#f4f0e6';c.lineCap='round';c.lineWidth=lw*2.2;for(let i=0;i<3;i++){const a=r(i)*3.14,cx=X+(r(i+3)-.5)*g*.4,cy=Y+(r(i+6)-.5)*g*.4;c.beginPath();c.moveTo(cx-Math.cos(a)*g*.13,cy-Math.sin(a)*g*.13);c.lineTo(cx+Math.cos(a)*g*.13,cy+Math.sin(a)*g*.13);c.stroke()}ball(c,X+g*.12,Y-g*.1,g*.08,'#f4f0e6','#cfc8b8');c.fillStyle='#3a3040';c.beginPath();c.arc(X+g*.1,Y-g*.11,g*.018,0,7);c.arc(X+g*.15,Y-g*.11,g*.018,0,7);c.fill();break}
  default:c.restore();return old(c,Pm,o,g)}
  c.restore()};
addI18n({mo_opengrave:'Open grave',mo_fireplace:'Fireplace',mo_woodpile:'Woodpile',mo_throne:'Throne',mo_bench:'Bench',mo_rack:'Weapon rack',mo_cauldron:'Cauldron',mo_bookpile:'Pile of books',mo_rubblepile:'Rubble pile',mo_cage:'Cage',mo_banner:'Banner',mo_candles:'Candles',mo_pew:'Pew'},
 {mo_opengrave:'Otwarty grób',mo_fireplace:'Kominek',mo_woodpile:'Stos drewna',mo_throne:'Tron',mo_bench:'Ława',mo_rack:'Stojak na broń',mo_cauldron:'Kocioł',mo_bookpile:'Stos ksiąg',mo_rubblepile:'Kupa gruzu',mo_cage:'Klatka',mo_banner:'Sztandar',mo_candles:'Świece',mo_pew:'Ławka kościelna'});
})();
