/* ================= v20b: kreator map — rysowanie (pastelowy / planszowy / pergamin) ================= */
const MG_PAL={
  pastel:{stone:'#dcd6ea',wood:'#ecd3b2',dirt:'#e9d6bb',grass:'#c4e6b6',road:'#ddd4c8',sand:'#f5e6bb',snow:'#f6f9fd',ice:'#d3ecf7',mud:'#c9b398',shallow:'#addcef',deep:'#86bfe0',lava:'#ffa477',chasm:'#3f3a55',
    rubble:'#d6cdc4',brush:'#b2dba3',roof:'#e9aaa2',brick:'#9890b3',rock:'#8f87a8',carpet:'#eaaabb',deck:'#dfba95',tiles:'#ece7f5',forest:'#9fcf92',cliff:'#8f87a8',
    wall:'#5d5675',wallHi:'#8e86a8',door:'#c99a6b',doorD:'#8d6644',glass:'#bfe6f5',ink:'#4d4660',shadow:'rgba(55,40,85,.38)',leaf:['#a6d99a','#93cc8a','#b9e3a8'],leafD:'#6fa86a',trunk:'#a98463',canvas:['#f3c9a5','#c9d9f0','#e8c3e0','#f3e3a5'],
    metal:'#a9a6c0',cloth:'#c9a3d9',fire:'#ffb36b',glow:'rgba(255,214,150,.42)',tint:0},
  board:{stone:'#8f8b84',wood:'#a87a4d',dirt:'#8c6c48',grass:'#6f9a4d',road:'#8a8172',sand:'#d7b979',snow:'#e9eef3',ice:'#a9d2e3',mud:'#6b5640',shallow:'#4d8eb3',deep:'#2f6c95',lava:'#ff6b2b',chasm:'#141218',
    rubble:'#7d776f',brush:'#5d8740',roof:'#9b4d3a',brick:'#4a4440',rock:'#3d3833',carpet:'#8e2f3a',deck:'#9a6f45',tiles:'#b8b1a6',forest:'#4f7a38',cliff:'#3d3833',
    wall:'#2b2622',wallHi:'#5e554d',door:'#7a5232',doorD:'#4b311c',glass:'#9fd2e8',ink:'#1e1a16',shadow:'rgba(0,0,0,.5)',leaf:['#4f8a3a','#5f9a45','#3f7a30'],leafD:'#2d5a22',trunk:'#5b3f26',canvas:['#c9a67a','#8d9fb8','#a77d6a','#c8b878'],
    metal:'#8a8a92',cloth:'#7a3b6a',fire:'#ff8a2b',glow:'rgba(255,170,80,.38)',tint:0},
  parch:{stone:'#f1e6cc',wood:'#efe1c2',dirt:'#efe2c6',grass:'#ece3c4',road:'#ece0c3',sand:'#f2e6c6',snow:'#f5ecd6',ice:'#e8e4d4',mud:'#e3d4b4',shallow:'#dfe2d4',deep:'#cfd6cc',lava:'#e9c3a0',chasm:'#3b3125',
    rubble:'#e9dcbd',brush:'#e6dcbc',roof:'#e2d2b0',brick:'#f6eedb',rock:'#f6eedb',carpet:'#e9d6bb',deck:'#ecdcbb',tiles:'#f0e5cb',forest:'#e2d8b6',cliff:'#f6eedb',
    wall:'#2b2118',wallHi:'#2b2118',door:'#f1e6cc',doorD:'#2b2118',glass:'#f1e6cc',ink:'#2b2118',shadow:'rgba(60,40,20,.18)',leaf:['#e4d9b5','#ddd1aa','#e8dfbd'],leafD:'#2b2118',trunk:'#2b2118',canvas:['#e8dcbf','#e8dcbf','#e8dcbf','#e8dcbf'],
    metal:'#2b2118',cloth:'#d8c8a8',fire:'#c9572b',glow:'rgba(255,180,90,.18)',tint:0,line:1}};
const hs=(x,y,k)=>{let h=(x*374761393+y*668265263+(k||0)*2147483647)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const t=f<0?0:255,p=Math.abs(f);r=Math.round((t-r)*p+r);g=Math.round((t-g)*p+g);b=Math.round((t-b)*p+b);return'#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1)}
/* tekstury pojedynczych kratek */
function mgTex(c,P,m,x,y,g,st){c.save();c.beginPath();c.rect(x*g,y*g,g+.5,g+.5);c.clip();mgTex0(c,P,m,x,y,g,st);c.restore()}
function mgTex0(c,P,m,x,y,g,st){const X=x*g,Y=y*g,r=k=>hs(x,y,k),base=P[m]||P.stone;
  const v=(MM[m]&&MM[m].out)||['lava'].includes(m)?0:(r(1)-.5)*.07;c.fillStyle=shade(base,v);c.fillRect(X,Y,g+.5,g+.5);const lw=Math.max(.6,g/45);
  if(P.line){ /* pergamin: tylko oszczędne kreski */
    c.strokeStyle='rgba(43,33,24,.35)';c.lineWidth=lw;
    if(m==='wood'||m==='deck'){for(let i=1;i<4;i++){c.beginPath();c.moveTo(X,Y+i*g/4);c.lineTo(X+g,Y+i*g/4);c.stroke()}}
    else if(m==='stone'||m==='tiles'){c.strokeStyle='rgba(43,33,24,.18)';c.strokeRect(X+.5,Y+.5,g-1,g-1)}
    else if(m==='shallow'||m==='deep'){c.strokeStyle='rgba(43,33,24,.45)';for(let i=0;i<(m==='deep'?4:2);i++){const yy=Y+(i+.5)*g/(m==='deep'?4:2);c.beginPath();c.moveTo(X+g*.15,yy);c.quadraticCurveTo(X+g*.5,yy-g*.08,X+g*.85,yy);c.stroke()}}
    else if(m==='grass'||m==='brush'||m==='forest'){for(let i=0;i<2;i++){const a=X+r(10+i)*g,b=Y+r(20+i)*g;c.beginPath();c.moveTo(a-g*.05,b);c.lineTo(a,b-g*.1);c.lineTo(a+g*.05,b);c.stroke()}}
    else if(m==='rubble'){for(let i=0;i<3;i++){c.beginPath();c.arc(X+r(30+i)*g,Y+r(40+i)*g,g*.07,0,7);c.stroke()}}
    else if(m==='lava'){c.fillStyle='rgba(201,87,43,.35)';c.fillRect(X,Y,g,g)}
    return}
  switch(m){
    case 'stone':case 'tiles':{const n=m==='tiles'?2:2;c.strokeStyle=shade(base,-.18);c.lineWidth=lw*1.2;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const s=g/n,ox=(j%2&&m==='stone')?s*.5:0;c.fillStyle=shade(base,(r(50+i*3+j)-.5)*.1+(m==='tiles'&&(i+j+x+y)%2?-.06:0));c.fillRect(X+i*s+1,Y+j*s+1,s-2,s-2)}
      c.strokeRect(X+.5,Y+.5,g-1,g-1);if(r(7)<.15){c.beginPath();c.moveTo(X+r(8)*g,Y+r(9)*g);c.lineTo(X+r(11)*g,Y+r(12)*g);c.lineTo(X+r(13)*g,Y+r(14)*g);c.stroke()}break}
    case 'wood':case 'deck':{const n=4,s=g/n;for(let i=0;i<n;i++){c.fillStyle=shade(base,(r(60+i)-.5)*.12);c.fillRect(X,Y+i*s,g,s-.6);c.strokeStyle=shade(base,-.2);c.lineWidth=lw;c.beginPath();c.moveTo(X,Y+(i+1)*s-.3);c.lineTo(X+g,Y+(i+1)*s-.3);c.stroke();
      if(r(70+i)<.5){const ex=X+r(80+i)*g;c.beginPath();c.moveTo(ex,Y+i*s);c.lineTo(ex,Y+(i+1)*s);c.stroke()}c.strokeStyle=shade(base,-.08);c.beginPath();c.moveTo(X+r(90+i)*g*.4,Y+i*s+s*.5);c.lineTo(X+g*.5+r(95+i)*g*.4,Y+i*s+s*.45);c.stroke()}break}
    case 'road':{c.fillStyle=shade(base,-.12);c.fillRect(X,Y,g,g);for(let i=0;i<3;i++)for(let j=0;j<3;j++){const s=g/3;c.fillStyle=shade(base,(r(100+i*3+j)-.5)*.14);c.beginPath();c.ellipse(X+i*s+s/2+(r(110+i+j)-.5)*s*.2,Y+j*s+s/2,s*.44,s*.4,0,0,7);c.fill()}break}
    case 'grass':case 'brush':case 'forest':{for(let i=0;i<5;i++){c.fillStyle=shade(base,(r(120+i)-.5)*.16);c.beginPath();c.arc(X+r(130+i)*g,Y+r(140+i)*g,g*(.15+r(150+i)*.2),0,7);c.fill()}
      c.strokeStyle=shade(base,-.22);c.lineWidth=lw;for(let i=0;i<3;i++){const a=X+r(160+i)*g,b=Y+r(170+i)*g;c.beginPath();c.moveTo(a-g*.05,b);c.lineTo(a-g*.02,b-g*.1);c.moveTo(a,b);c.lineTo(a+.01*g,b-g*.12);c.moveTo(a+g*.05,b);c.lineTo(a+g*.03,b-g*.09);c.stroke()}
      if(m==='brush'){for(let i=0;i<3;i++){c.fillStyle=shade(P.leafD||'#6a6',(r(180+i)-.5)*.2+.1);c.beginPath();c.arc(X+g*(.25+r(185+i)*.5),Y+g*(.25+r(190+i)*.5),g*.18,0,7);c.fill()}}break}
    case 'dirt':case 'mud':case 'sand':case 'snow':{for(let i=0;i<7;i++){c.fillStyle=shade(base,(r(200+i)-.5)*(m==='snow'?.05:.18));c.beginPath();c.arc(X+r(210+i)*g,Y+r(220+i)*g,g*(.03+r(230+i)*.09),0,7);c.fill()}
      if(m==='sand'){c.strokeStyle=shade(base,-.08);c.lineWidth=lw;c.beginPath();const yy=Y+r(240)*g;c.moveTo(X,yy);c.quadraticCurveTo(X+g/2,yy-g*.1,X+g,yy);c.stroke()}if(m==='mud'&&r(246)<.4){c.fillStyle='rgba(90,70,50,.12)';c.beginPath();c.ellipse(X+r(247)*g,Y+r(248)*g,g*.22,g*.12,r(245)*3,0,7);c.fill()}break}
    case 'ice':{c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=lw;c.beginPath();c.moveTo(X+r(250)*g,Y);c.lineTo(X+r(251)*g,Y+g*.5);c.lineTo(X+r(252)*g,Y+g);c.stroke();break}
    case 'rubble':{for(let i=0;i<4;i++){c.fillStyle=shade(base,(r(260+i)-.5)*.3-.05);const cx=X+r(270+i)*g,cy=Y+r(280+i)*g,s=g*(.06+r(290+i)*.1);c.beginPath();c.moveTo(cx-s,cy);c.lineTo(cx-s*.3,cy-s);c.lineTo(cx+s,cy-s*.4);c.lineTo(cx+s*.6,cy+s*.8);c.closePath();c.fill()}break}
    case 'carpet':{c.fillStyle=shade(base,-.12);c.fillRect(X+g*.08,Y+g*.08,g*.84,g*.84);c.fillStyle=base;c.fillRect(X+g*.16,Y+g*.16,g*.68,g*.68);c.strokeStyle=shade(base,.3);c.lineWidth=lw;c.strokeRect(X+g*.25,Y+g*.25,g*.5,g*.5);break}
    case 'roof':{const hi=MG_HOUSE?MG_HOUSE.get(x+','+y):undefined,hb=hi!=null&&MG_HOUSES?MG_HOUSES[hi]:null,hue=hi!=null?hs(hi,7,7):hs(Math.floor(x/3),Math.floor(y/4),7),rc=[P.roof,shade(P.roof,-.12),'#b9c7e8','#c9b4e0','#e8c79a'][Math.floor(hue*5)];c.fillStyle=rc;c.fillRect(X,Y,g+.5,g+.5);
      c.strokeStyle=shade(rc,-.2);c.lineWidth=lw;for(let i=1;i<4;i++){c.beginPath();c.moveTo(X,Y+i*g/4);c.lineTo(X+g,Y+i*g/4);c.stroke()}for(let i=0;i<4;i++)for(let j=0;j<2;j++){const xx=X+(j+(i%2)*.5)*g/2;c.beginPath();c.moveTo(xx,Y+i*g/4);c.lineTo(xx,Y+(i+1)*g/4);c.stroke()}
      if(hb){const vert=hb[3]>=hb[2],mid=vert?(hb[0]+hb[2]/2)*g:(hb[1]+hb[3]/2)*g;c.fillStyle='rgba(0,0,0,.12)';if(vert){if(X+g>mid)c.fillRect(Math.max(X,mid),Y,X+g-Math.max(X,mid),g)}else{if(Y+g>mid)c.fillRect(X,Math.max(Y,mid),g,Y+g-Math.max(Y,mid))}
        c.strokeStyle=shade(rc,-.35);c.lineWidth=lw*2;c.beginPath();if(vert&&Math.abs(X+g/2-mid)<=g/2){c.moveTo(mid,Y);c.lineTo(mid,Y+g)}else if(!vert&&Math.abs(Y+g/2-mid)<=g/2){c.moveTo(X,mid);c.lineTo(X+g,mid)}c.stroke();c.strokeStyle=shade(rc,-.45);c.lineWidth=Math.max(1.5,g/18);c.beginPath();if(x===hb[0]){c.moveTo(X,Y);c.lineTo(X,Y+g)}if(x===hb[0]+hb[2]-1){c.moveTo(X+g,Y);c.lineTo(X+g,Y+g)}if(y===hb[1]){c.moveTo(X,Y);c.lineTo(X+g,Y)}if(y===hb[1]+hb[3]-1){c.moveTo(X,Y+g);c.lineTo(X+g,Y+g)}c.stroke()}break}
    case 'rock':case 'brick':case 'cliff':{for(let i=0;i<4;i++){c.fillStyle=shade(base,(r(300+i)-.5)*.07);c.beginPath();c.arc(X+r(310+i)*g,Y+r(320+i)*g,g*(.15+r(330+i)*.25),0,7);c.fill()}
      if(m==='brick'){c.strokeStyle=shade(base,-.2);c.lineWidth=lw;for(let i=0;i<4;i++){c.beginPath();c.moveTo(X,Y+i*g/4);c.lineTo(X+g,Y+i*g/4);c.stroke();const o=(i%2)*g/4;for(let k=0;k<2;k++){c.beginPath();c.moveTo(X+o+k*g/2,Y+i*g/4);c.lineTo(X+o+k*g/2,Y+(i+1)*g/4);c.stroke()}}}break}
    case 'lava':{c.fillStyle='#e85a2a';c.fillRect(X,Y,g,g);for(let i=0;i<3;i++){c.fillStyle=shade('#7a3020',(r(340+i)-.5)*.2);c.beginPath();c.arc(X+r(350+i)*g,Y+r(360+i)*g,g*(.12+r(370+i)*.15),0,7);c.fill()}break}
    case 'chasm':{const gr=c.createLinearGradient(X,Y,X,Y+g);gr.addColorStop(0,shade(base,.1));gr.addColorStop(1,shade(base,-.5));c.fillStyle=gr;c.fillRect(X,Y,g,g);break}
  }}
/* próg alfa: z rozmytej maski robi gładki, ale ostry kształt */
function mgThr(c,W,H){const d=c.getImageData(0,0,W,H),a=d.data;for(let i=3;i<a.length;i+=4){const v=a[i];a[i]=v<100?0:v>150?255:(v-100)*5.1}c.putImageData(d,0,0)}
/* organiczna maska dla naturalnych materiałów */
function mgShape(c,cells,g,organic,set){c.beginPath();cells.forEach(([x,y])=>{if(!organic){c.rect(x*g,y*g,g+.5,g+.5);return}
  const has=(a,b)=>set.has(a+','+b);c.moveTo(x*g+g/2+g*.72,y*g+g/2);c.arc(x*g+g/2,y*g+g/2,g*.72,0,7);
  if(has(x+1,y))c.rect(x*g+g/2,y*g+g*.05,g,g*.9);if(has(x,y+1))c.rect(x*g+g*.05,y*g+g/2,g*.9,g);if(has(x+1,y)&&has(x,y+1)&&has(x+1,y+1))c.rect(x*g+g/2,y*g+g/2,g,g)})}
const MG_ORDER=['grass','dirt','sand','snow','stone','tiles','wood','deck','road','carpet','mud','brush','forest','rubble','ice','shallow','deep','lava','chasm','rock','cliff','brick','roof'];
let MG_HOUSE=null,MG_HOUSES=null;
function mgRender(G,g,style){MG_HOUSES=G.houses||null;MG_HOUSE=null;if(MG_HOUSES){MG_HOUSE=new Map();MG_HOUSES.forEach(([x,y,w,h],i)=>{for(let j=y;j<y+h;j++)for(let k=x;k<x+w;k++)MG_HOUSE.set(k+','+j,i)})}
  const P=MG_PAL[style]||MG_PAL.pastel,W=G.w*g,H=G.h*g,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  const by={};for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){const m=mgGet(G,x,y);(by[m]=by[m]||[]).push([x,y])}
  const base=Object.keys(by).filter(m=>!MM[m].s).sort((a,b)=>by[b].length-by[a].length)[0]||'stone';
  /* 1. podłoga bazowa */
  for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++)mgTex(c,P,base,x,y,g,style);
  /* 2. pozostałe materiały, naturalne z miękkimi brzegami */
  const tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;const t=tmp.getContext('2d');const mk2=document.createElement('canvas');mk2.width=W;mk2.height=H;const mkC=mk2.getContext('2d');
  MG_ORDER.concat(Object.keys(by).filter(m=>!MG_ORDER.includes(m))).forEach(m=>{if(m===base||!by[m]||MM[m].s)return;const cells=by[m],set=new Set(cells.map(([x,y])=>x+','+y)),org=(!!MM[m].out||((G.out||G.type==='cave')&&['rubble','stone','tiles'].includes(m)))&&m!=='road';
    t.clearRect(0,0,W,H);const done=new Set();cells.forEach(([x,y])=>{for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!org&&(i||j))continue;const k=(x+i)+','+(y+j);if(done.has(k)||!mgIn(G,x+i,y+j))continue;done.add(k);mgTex(t,P,m,x+i,y+j,g,style)}});
    t.globalCompositeOperation='destination-in';
    if(org){mkC.clearRect(0,0,W,H);mkC.filter=`blur(${Math.max(1,g*.38)}px)`;mkC.fillStyle='#000';mkC.beginPath();cells.forEach(([x,y])=>mkC.rect(x*g-g*.08,y*g-g*.08,g*1.16,g*1.16));mkC.fill();mkC.filter='none';mgThr(mkC,W,H);t.drawImage(mk2,0,0)}
    else{t.fillStyle='#000';mgShape(t,cells,g,false,set);t.fill()}t.globalCompositeOperation='source-over';
    if(m==='shallow'||m==='deep'){c.save();c.shadowColor=P.line?'transparent':'rgba(255,255,255,.6)';c.shadowBlur=g*.25;c.drawImage(tmp,0,0);c.restore();
      if(!P.line){c.save();c.globalAlpha=.35;c.strokeStyle='#fff';c.lineWidth=Math.max(1,g/30);cells.forEach(([x,y])=>{if(hs(x,y,500)<.35){const X=x*g+hs(x,y,501)*g*.6,Y=y*g+hs(x,y,502)*g;c.beginPath();c.moveTo(X,Y);c.quadraticCurveTo(X+g*.15,Y-g*.06,X+g*.3,Y);c.stroke()}});c.restore()}}
    else if(m==='lava'){c.save();c.shadowColor='#ff7a2a';c.shadowBlur=g*.6;c.drawImage(tmp,0,0);c.restore()}
    else if(m==='chasm'){c.save();c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=g*.3;c.drawImage(tmp,0,0);c.restore()}
    else c.drawImage(tmp,0,0)});
  /* 3. bryły (skała, mur, dachy) z cieniem na podłogę */
  const sol=Object.keys(by).filter(m=>MM[m].s);if(sol.length){t.clearRect(0,0,W,H);const cv0=G.type==='cave'||G.type==='arena',dn=new Set();sol.forEach(m=>by[m].forEach(([x,y])=>{for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!cv0&&(i||j))continue;const k=(x+i)+','+(y+j);if(dn.has(k)||!mgIn(G,x+i,y+j))continue;dn.add(k);mgTex(t,P,m,x+i,y+j,g,style)}}));
    const msk=document.createElement('canvas');msk.width=W;msk.height=H;const mk=msk.getContext('2d');mk.fillStyle='#000';
    const cave=G.type==='cave'||G.type==='arena';sol.forEach(m=>{const set=new Set(by[m].map(([x,y])=>x+','+y));
      if(cave&&m==='rock'){mk.filter=`blur(${Math.max(1,g*.3)}px)`;mk.beginPath();by[m].forEach(([x,y])=>mk.rect(x*g-g*.12,y*g-g*.12,g*1.24,g*1.24));mk.fill();mk.filter='none';mgThr(mk,W,H)}
      else{mgShape(mk,by[m],g,false,set);mk.fill()}});
    t.globalCompositeOperation='destination-in';t.drawImage(msk,0,0);t.globalCompositeOperation='source-over';
    if(P.line){ /* pergamin: szrafowanie przy ścianach */
      const hz=document.createElement('canvas');hz.width=W;hz.height=H;const hc=hz.getContext('2d');hc.fillStyle=P.rock;hc.fillRect(0,0,W,H);hc.strokeStyle='rgba(43,33,24,.55)';hc.lineWidth=Math.max(.7,g/40);
      for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){if(!mgSolid(G,x,y))continue;let near=false;for(let j=-1;j<=1&&!near;j++)for(let i=-1;i<=1;i++)if(mgIn(G,x+i,y+j)&&!mgSolid(G,x+i,y+j)){near=true;break}if(!near)continue;
        const a=hs(x,y,600)*Math.PI;for(let k=0;k<4;k++){const o=(k-1.5)*g/4,cx=x*g+g/2,cy=y*g+g/2;hc.beginPath();hc.moveTo(cx+Math.cos(a)*-g*.5-Math.sin(a)*o,cy+Math.sin(a)*-g*.5+Math.cos(a)*o);hc.lineTo(cx+Math.cos(a)*g*.5-Math.sin(a)*o,cy+Math.sin(a)*g*.5+Math.cos(a)*o);hc.stroke()}}
      hc.globalCompositeOperation='destination-in';hc.drawImage(msk,0,0);
      if(cave){const ed=document.createElement('canvas');ed.width=W;ed.height=H;const ec=ed.getContext('2d');ec.drawImage(msk,0,0);ec.globalCompositeOperation='source-in';ec.fillStyle=P.ink;ec.fillRect(0,0,W,H);
        for(const[ox,oy]of[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]])c.drawImage(ed,ox*Math.max(1.5,g*.07),oy*Math.max(1.5,g*.07))}
      c.drawImage(hz,0,0)}
    else{c.save();c.shadowColor=P.shadow;c.shadowBlur=g*.7;c.shadowOffsetY=g*.08;c.drawImage(tmp,0,0);c.drawImage(tmp,0,0);c.restore();c.drawImage(tmp,0,0)}
    /* obrys brył */
    c.save();c.strokeStyle=P.line?P.ink:P.wall;c.lineWidth=P.line?Math.max(1.5,g/14):Math.max(2,g*.13);c.lineJoin='round';c.lineCap='square';
    for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++){if(!mgSolid(G,x,y)||cave)continue;[[0,-1,x,y,x+1,y],[0,1,x,y+1,x+1,y+1],[-1,0,x,y,x,y+1],[1,0,x+1,y,x+1,y+1]].forEach(([dx,dy,a,b,cc,d])=>{if(mgIn(G,x+dx,y+dy)&&!mgSolid(G,x+dx,y+dy)){c.beginPath();c.moveTo(a*g,b*g);c.lineTo(cc*g,d*g);c.stroke()}})}
    if(cave&&!P.line){c.lineWidth=P.line?Math.max(1.5,g/14):Math.max(1.2,g/20);const st=new Set();sol.forEach(m=>by[m].forEach(([x,y])=>st.add(x+','+y)));mk.clearRect(0,0,W,H);
      /* kontur organiczny: rysujemy różnicę maski */const ed=document.createElement('canvas');ed.width=W;ed.height=H;const ec=ed.getContext('2d');ec.drawImage(msk,0,0);ec.globalCompositeOperation='source-in';ec.fillStyle=P.line?P.ink:P.wall;ec.fillRect(0,0,W,H);
      c.globalAlpha=.85;for(const[ox,oy]of[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){c.drawImage(ed,ox*g*.065,oy*g*.065)}c.globalAlpha=1;c.drawImage(tmp,0,0)}
    c.restore()}
  /* 4. dywany i schody pod obiektami */
  G.o.filter(o=>o.t==='rug'||o.t==='stairs').forEach(o=>mgDrawObj(c,P,o,g));
  /* 5. cienkie ściany, drzwi, okna */
  const ed=Object.entries(G.e);const seg=k=>{const[d,xy]=k.split(':'),[x,y]=xy.split(',').map(Number);return d==='h'?[x*g,y*g,(x+1)*g,y*g,d]:[x*g,y*g,x*g,(y+1)*g,d]};
  const ww=Math.max(3,g*.17);
  c.save();c.lineCap='round';
  if(!P.line){c.strokeStyle=P.shadow;c.lineWidth=ww*1.6;c.filter=`blur(${Math.max(1,g*.08)}px)`;ed.forEach(([k,v])=>{if(v==='wall'||v==='secret'||v==='window'){const[a,b,cc,d]=seg(k);c.beginPath();c.moveTo(a+g*.04,b+g*.06);c.lineTo(cc+g*.04,d+g*.06);c.stroke()}});c.filter='none'}
  ed.forEach(([k,v])=>{const[a,b,cc,d,dir]=seg(k);if(v==='wall'||v==='secret'){c.strokeStyle=P.wall;c.lineWidth=ww;c.beginPath();c.moveTo(a,b);c.lineTo(cc,d);c.stroke();if(!P.line){c.strokeStyle=P.wallHi;c.lineWidth=ww*.35;c.beginPath();c.moveTo(a,b-ww*.12);c.lineTo(cc,d-ww*.12);c.stroke()}}
    else if(v==='window'||v==='fence'||v==='bars'||v==='cliff'){c.strokeStyle=P.wall;c.lineWidth=ww;c.beginPath();c.moveTo(a,b);c.lineTo(cc,d);c.stroke();c.strokeStyle=P.glass;c.lineWidth=ww*.4;c.lineCap='butt';c.beginPath();c.moveTo(a+(cc-a)*.18,b+(d-b)*.18);c.lineTo(a+(cc-a)*.82,b+(d-b)*.82);c.stroke();c.lineCap='round'}
    else if(v==='door'||v==='locked'){c.strokeStyle=P.wall;c.lineWidth=ww;[[0,.12],[.88,1]].forEach(([p,q])=>{c.beginPath();c.moveTo(a+(cc-a)*p,b+(d-b)*p);c.lineTo(a+(cc-a)*q,b+(d-b)*q);c.stroke()});
      const L=g*.76,T=ww*1.15,mx=(a+cc)/2,my=(b+d)/2;c.save();c.translate(mx,my);if(dir==='v')c.rotate(Math.PI/2);c.fillStyle=P.door;c.strokeStyle=P.doorD;c.lineWidth=Math.max(1,g/30);c.fillRect(-L/2,-T/2,L,T);c.strokeRect(-L/2,-T/2,L,T);
      if(!P.line){c.beginPath();c.moveTo(-L/6,-T/2);c.lineTo(-L/6,T/2);c.moveTo(L/6,-T/2);c.lineTo(L/6,T/2);c.stroke()}if(v==='locked'){c.fillStyle=P.metal;c.beginPath();c.arc(L*.3,0,T*.28,0,7);c.fill()}c.restore()}});
  c.restore();
  /* 6. obiekty */
  G.o.filter(o=>o.t!=='rug'&&o.t!=='stairs').sort((a,b)=>(['tree','pine','palm','deadtree'].includes(a.t)?1:0)-(['tree','pine','palm','deadtree'].includes(b.t)?1:0)||a.y-b.y).forEach(o=>mgDrawObj(c,P,o,g));
  /* 7. poświata świateł */
  if(!P.line){c.save();c.globalCompositeOperation='screen';G.o.forEach(o=>{const L=(MOBJ[o.t]||{}).L;if(!L)return;const X=o.x*g+g/2,Y=o.y*g+g/2,R=g*(L==='campfire'?3:L==='candle'?1.2:2.2),gr=c.createRadialGradient(X,Y,0,X,Y,R);
    gr.addColorStop(0,L==='candle'?'rgba(180,230,255,.45)':P.glow);gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(X-R,Y-R,2*R,2*R)});c.restore()}
  /* 8. winieta i ziarno papieru */
  c.save();const vg=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,P.line?'rgba(120,90,50,.25)':'rgba(40,30,60,.18)');c.fillStyle=vg;c.fillRect(0,0,W,H);c.restore();
  return cv}
/* ---------- obiekty ---------- */
function mgDrawObj(c,P,o,g){const X=o.x*g+g/2,Y=o.y*g+g/2,r=k=>hs(o.x,o.y,k),lw=Math.max(1,g/28),ink=P.line?P.ink:null;
  const sh=(w,h,ox,oy)=>{if(P.line)return;c.save();c.fillStyle=P.shadow;c.filter=`blur(${Math.max(1,g*.06)}px)`;c.beginPath();c.ellipse(X+(ox??g*.08),Y+(oy??g*.1),w,h,0,0,7);c.fill();c.restore()};
  const fs=(fill,stroke)=>{c.fillStyle=fill;c.fill();c.strokeStyle=ink||stroke||shade(fill,-.3);c.lineWidth=lw;c.stroke()};
  const rr=(x,y,w,h,rad)=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,rad):c.rect(x,y,w,h)};
  c.save();
  switch(o.t){
    case 'tree':case 'palm':case 'deadtree':case 'pine':{const R=g*(.62+r(1)*.25);
      if(o.t==='deadtree'){sh(R*.5,R*.3);c.strokeStyle=ink||P.trunk;c.lineCap='round';for(let i=0;i<6;i++){const a=r(10+i)*6.28;c.lineWidth=lw*(3-i*.3);c.beginPath();c.moveTo(X,Y);c.lineTo(X+Math.cos(a)*R*.9,Y+Math.sin(a)*R*.9);c.stroke()}break}
      sh(R*.95,R*.8,g*.16,g*.2);
      if(o.t==='pine'){for(let k=3;k>=1;k--){c.beginPath();const rk=R*k/3;for(let i=0;i<=16;i++){const a=i/16*6.28,rad=i%2?rk*.6:rk;c.lineTo(X+Math.cos(a)*rad,Y+Math.sin(a)*rad)}fs(shade(P.leaf[1],-.15+k*.05),P.leafD)}break}
      if(o.t==='palm'){c.strokeStyle=ink||P.leafD;c.lineWidth=lw;for(let i=0;i<7;i++){const a=i/7*6.28+r(2);c.beginPath();c.moveTo(X,Y);c.quadraticCurveTo(X+Math.cos(a+.3)*R*.6,Y+Math.sin(a+.3)*R*.6,X+Math.cos(a)*R,Y+Math.sin(a)*R);c.lineTo(X+Math.cos(a+.25)*R*.5,Y+Math.sin(a+.25)*R*.5);c.closePath();fs(P.leaf[i%3],P.leafD)}c.beginPath();c.arc(X,Y,g*.08,0,7);fs(P.trunk);break}
      for(let i=0;i<6;i++){const a=r(20+i)*6.28,d=R*.42,rad=R*(.45+r(30+i)*.2);c.beginPath();c.arc(X+Math.cos(a)*d,Y+Math.sin(a)*d,rad,0,7);fs(P.leaf[i%3],P.leafD)}
      c.beginPath();c.arc(X-R*.12,Y-R*.12,R*.55,0,7);fs(shade(P.leaf[2],.08),P.leafD);if(!P.line){c.fillStyle='rgba(255,255,255,.18)';c.beginPath();c.arc(X-R*.25,Y-R*.3,R*.25,0,7);c.fill()}break}
    case 'bush':case 'reeds':{if(o.t==='reeds'){c.strokeStyle=ink||P.leafD;c.lineWidth=lw;for(let i=0;i<7;i++){const a=X+(r(40+i)-.5)*g*.6;c.beginPath();c.moveTo(a,Y+g*.3);c.quadraticCurveTo(a+g*.05,Y,a+(r(50+i)-.5)*g*.2,Y-g*.3);c.stroke()}break}
      sh(g*.38,g*.3);for(let i=0;i<4;i++){c.beginPath();c.arc(X+(r(60+i)-.5)*g*.35,Y+(r(70+i)-.5)*g*.35,g*.22,0,7);fs(P.leaf[i%3],P.leafD)}break}
    case 'table':case 'counter':{sh(g*.38,g*.3);rr(X-g*.38,Y-g*.3,g*.76,g*.6,g*.08);fs(shade(P.wood,-.08));if(!P.line){c.fillStyle='rgba(255,255,255,.15)';c.fillRect(X-g*.34,Y-g*.26,g*.68,g*.08)}if(o.t==='table'&&r(3)<.6){c.beginPath();c.arc(X+g*.1,Y,g*.07,0,7);fs(P.metal)}break}
    case 'chair':{sh(g*.18,g*.15);rr(X-g*.17,Y-g*.17,g*.34,g*.34,g*.05);fs(shade(P.wood,-.15));break}
    case 'barrel':{sh(g*.3,g*.25);c.beginPath();c.arc(X,Y,g*.3,0,7);fs(shade(P.wood,-.1));c.strokeStyle=ink||P.metal;c.lineWidth=lw*1.3;c.beginPath();c.arc(X,Y,g*.22,0,7);c.stroke();c.beginPath();c.arc(X,Y,g*.1,0,7);c.stroke();break}
    case 'crate':case 'chest':{const s=o.t==='chest'?g*.28:g*.34;sh(s,s*.8);rr(X-s,Y-s*(o.t==='chest'?.7:1),s*2,s*2*(o.t==='chest'?.7:1),g*.04);fs(o.t==='chest'?shade(P.door,-.1):shade(P.wood,-.05));
      c.strokeStyle=ink||shade(P.wood,-.35);c.lineWidth=lw;if(o.t==='crate'){c.beginPath();c.moveTo(X-s,Y-s);c.lineTo(X+s,Y+s);c.moveTo(X+s,Y-s);c.lineTo(X-s,Y+s);c.stroke()}else{c.strokeStyle=ink||P.metal;c.beginPath();c.moveTo(X-s,Y);c.lineTo(X+s,Y);c.stroke();c.fillStyle=P.metal;c.fillRect(X-g*.04,Y-g*.04,g*.08,g*.08)}break}
    case 'pillar':case 'mast':{sh(g*.36,g*.3);c.beginPath();c.arc(X,Y,g*.36,0,7);fs(o.t==='mast'?P.wood:shade(P.stone,-.05));c.beginPath();c.arc(X,Y,g*.26,0,7);fs(o.t==='mast'?shade(P.wood,.1):shade(P.stone,.08));
      if(o.t==='mast'){c.strokeStyle=ink||P.trunk;c.lineWidth=lw*2;c.beginPath();c.moveTo(X-g*1.2,Y);c.lineTo(X+g*1.2,Y);c.stroke()}break}
    case 'statue':{sh(g*.4,g*.32);rr(X-g*.38,Y-g*.38,g*.76,g*.76,g*.06);fs(shade(P.stone,-.12));c.beginPath();c.arc(X,Y-g*.05,g*.2,0,7);fs(shade(P.stone,.12));c.beginPath();c.ellipse(X,Y+g*.15,g*.22,g*.12,0,0,7);fs(shade(P.stone,.05));break}
    case 'bed':{sh(g*.35,g*.4);rr(X-g*.32,Y-g*.42,g*.64,g*.84,g*.06);fs(shade(P.wood,-.1));rr(X-g*.26,Y-g*.36,g*.52,g*.2,g*.05);fs('#f4f2fa');rr(X-g*.28,Y-g*.1,g*.56,g*.48,g*.05);fs(P.canvas[Math.floor(r(4)*4)]);break}
    case 'shelf':{sh(g*.42,g*.2);rr(X-g*.45,Y-g*.22,g*.9,g*.44,g*.03);fs(shade(P.wood,-.2));for(let i=0;i<6;i++){c.fillStyle=ink?P.cloth:P.canvas[i%4];c.fillRect(X-g*.4+i*g*.13,Y-g*.17,g*.1,g*.34)}break}
    case 'altar':case 'sarcophagus':{sh(g*.42,g*.32);rr(X-g*.42,Y-g*.3,g*.84,g*.6,g*.08);fs(shade(P.stone,-.08));if(o.t==='altar'){rr(X-g*.3,Y-g*.3,g*.6,g*.6,0);fs(P.cloth)}else{c.strokeStyle=ink||shade(P.stone,-.3);c.lineWidth=lw;c.strokeRect(X-g*.32,Y-g*.2,g*.64,g*.4);c.beginPath();c.moveTo(X,Y-g*.2);c.lineTo(X,Y+g*.2);c.stroke()}break}
    case 'stalagmite':case 'boulder':case 'rocks':{const n=o.t==='rocks'?3:1;for(let k=0;k<n;k++){const cx=X+(n>1?(r(80+k)-.5)*g*.5:0),cy=Y+(n>1?(r(90+k)-.5)*g*.5:0),R=g*(o.t==='boulder'?.42:o.t==='rocks'?.15:.34);sh(R,R*.8,g*.06,g*.08);
      c.beginPath();for(let i=0;i<7;i++){const a=i/7*6.28,rad=R*(.75+r(100+i+k*7)*.3);c.lineTo(cx+Math.cos(a)*rad,cy+Math.sin(a)*rad)}c.closePath();fs(shade(P.rock||P.stone,o.t==='stalagmite'?.1:.25));
      if(o.t==='stalagmite'){c.beginPath();c.arc(cx-R*.15,cy-R*.15,R*.35,0,7);fs(shade(P.rock||P.stone,.4))}}break}
    case 'tent':{sh(g*.6,g*.45);const col=P.canvas[Math.floor(r(5)*4)];c.beginPath();c.moveTo(X,Y-g*.55);c.lineTo(X+g*.55,Y);c.lineTo(X,Y+g*.55);c.lineTo(X-g*.55,Y);c.closePath();fs(col);
      c.beginPath();c.moveTo(X,Y-g*.55);c.lineTo(X,Y+g*.55);c.strokeStyle=ink||shade(col,-.3);c.stroke();c.beginPath();c.moveTo(X,Y-g*.55);c.lineTo(X+g*.55,Y);c.lineTo(X,Y+g*.55);c.closePath();c.fillStyle='rgba(0,0,0,.1)';c.fill();break}
    case 'campfire':case 'brazier':{if(o.t==='campfire'){for(let i=0;i<8;i++){const a=i/8*6.28;c.beginPath();c.arc(X+Math.cos(a)*g*.3,Y+Math.sin(a)*g*.3,g*.08,0,7);fs(shade(P.stone,-.15))}c.strokeStyle=ink||P.trunk;c.lineWidth=lw*3;c.beginPath();c.moveTo(X-g*.2,Y-g*.1);c.lineTo(X+g*.2,Y+g*.1);c.moveTo(X-g*.2,Y+g*.1);c.lineTo(X+g*.2,Y-g*.1);c.stroke()}
      else{c.beginPath();c.arc(X,Y,g*.26,0,7);fs(P.metal)}
      const fg=c.createRadialGradient(X,Y,0,X,Y,g*.22);fg.addColorStop(0,'#fff6c8');fg.addColorStop(.5,P.fire);fg.addColorStop(1,'rgba(255,120,40,0)');c.fillStyle=fg;c.beginPath();c.arc(X,Y,g*.22,0,7);c.fill();break}
    case 'torch':case 'lantern':case 'mushroom':case 'crystal':{
      if(o.t==='mushroom'){for(let i=0;i<3;i++){c.beginPath();c.arc(X+(r(110+i)-.5)*g*.4,Y+(r(120+i)-.5)*g*.4,g*.1,0,7);fs(P.line?P.cloth:'#b9e6ff','#6aa6c8')}break}
      if(o.t==='crystal'){c.beginPath();c.moveTo(X,Y-g*.32);c.lineTo(X+g*.16,Y);c.lineTo(X,Y+g*.22);c.lineTo(X-g*.16,Y);c.closePath();fs(P.line?P.glass:'#c9b6ff','#7f6ab8');break}
      c.beginPath();c.arc(X,Y,g*.1,0,7);fs(o.t==='lantern'?P.metal:P.trunk);const fg=c.createRadialGradient(X,Y,0,X,Y,g*.18);fg.addColorStop(0,'#fff6c8');fg.addColorStop(1,'rgba(255,170,80,0)');c.fillStyle=fg;c.beginPath();c.arc(X,Y,g*.18,0,7);c.fill();break}
    case 'grave':{sh(g*.28,g*.2);c.beginPath();c.ellipse(X,Y+g*.12,g*.24,g*.3,0,0,7);fs(shade(P.dirt||P.grass,-.08));rr(X-g*.2,Y-g*.38,g*.4,g*.22,g*.1);fs(shade(P.stone,-.05));break}
    case 'cart':{sh(g*.45,g*.3);rr(X-g*.4,Y-g*.28,g*.8,g*.56,g*.04);fs(P.wood);[[-.3,-.34],[.3,-.34],[-.3,.34],[.3,.34]].forEach(([a,b])=>{c.beginPath();c.ellipse(X+a*g,Y+b*g,g*.12,g*.05,0,0,7);fs(shade(P.wood,-.3))});c.fillStyle=P.line?P.cloth:'rgba(255,255,255,.15)';c.fillRect(X-g*.34,Y-g*.22,g*.68,g*.1);break}
    case 'well':case 'fountain':{sh(g*.42,g*.36);c.beginPath();c.arc(X,Y,g*.42,0,7);fs(shade(P.stone,-.08));c.beginPath();c.arc(X,Y,g*.3,0,7);fs(o.t==='fountain'?P.shallow:shade(P.chasm||'#333',.1));if(o.t==='fountain'){c.beginPath();c.arc(X,Y,g*.08,0,7);fs(P.stone)}break}
    case 'rug':{c.globalAlpha=.9;rr(X-g*.45,Y-g*.45,g*.9,g*.9,g*.05);fs(P.carpet||'#c88');c.strokeStyle=ink||shade(P.carpet||'#c88',.3);c.strokeRect(X-g*.32,Y-g*.32,g*.64,g*.64);break}
    case 'stall':{sh(g*.45,g*.35);for(let i=0;i<4;i++){c.fillStyle=i%2?'#fff':P.canvas[Math.floor(r(6)*4)];c.fillRect(X-g*.45+i*g*.225,Y-g*.4,g*.225,g*.8)}c.strokeStyle=ink||shade(P.wood,-.3);c.lineWidth=lw;c.strokeRect(X-g*.45,Y-g*.4,g*.9,g*.8);break}
    case 'stairs':{c.fillStyle=shade(P.stone,-.15);c.fillRect(X-g*.45,Y-g*.45,g*.9,g*.9);c.strokeStyle=ink||shade(P.stone,-.4);c.lineWidth=lw;for(let i=0;i<6;i++){const yy=Y-g*.45+i*g*.15;c.beginPath();c.moveTo(X-g*.45,yy);c.lineTo(X+g*.45,yy);c.stroke()}break}
    case 'anvil':{sh(g*.3,g*.2);rr(X-g*.28,Y-g*.14,g*.56,g*.28,g*.04);fs(P.metal);break}
    case 'hay':{sh(g*.35,g*.28);rr(X-g*.36,Y-g*.26,g*.72,g*.52,g*.08);fs(P.line?P.cloth:'#f1d77a');c.strokeStyle=ink||'#c9a94a';c.lineWidth=lw;c.beginPath();c.moveTo(X-g*.12,Y-g*.26);c.lineTo(X-g*.12,Y+g*.26);c.moveTo(X+g*.12,Y-g*.26);c.lineTo(X+g*.12,Y+g*.26);c.stroke();break}
    case 'log':{sh(g*.42,g*.16);rr(X-g*.44,Y-g*.13,g*.88,g*.26,g*.12);fs(P.trunk);c.beginPath();c.ellipse(X+g*.4,Y,g*.06,g*.12,0,0,7);fs(shade(P.wood,.15));break}
    case 'bones':{c.strokeStyle=ink||'#f4f0e6';c.lineWidth=lw*2;c.lineCap='round';for(let i=0;i<3;i++){const a=r(130+i)*3.14,cx=X+(r(140+i)-.5)*g*.4,cy=Y+(r(150+i)-.5)*g*.4;c.beginPath();c.moveTo(cx-Math.cos(a)*g*.15,cy-Math.sin(a)*g*.15);c.lineTo(cx+Math.cos(a)*g*.15,cy+Math.sin(a)*g*.15);c.stroke()}break}
  }
  c.restore()}
