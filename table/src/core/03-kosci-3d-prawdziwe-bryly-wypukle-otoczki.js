/* ---------- Kości 3D: prawdziwe bryły (wypukłe otoczki), obrót + tor lotu z podskokami ---------- */
const V3={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},
  mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k]};
function dieVerts(s){
  const P=(1+Math.sqrt(5))/2,v=[];
  if(s===4)return[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
  if(s===8)return[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  if(s===12){for(const a of[1,-1])for(const b of[1,-1]){for(const c of[1,-1])v.push([a,b,c]);v.push([0,a/P,b*P],[a/P,b*P,0],[a*P,0,b/P])}return v}
  if(s===20){for(const a of[1,-1])for(const b of[1,-1]){v.push([0,a,b*P],[a,b*P,0],[b*P,0,a])}return v}
  if(s===10||s===100){const c=Math.cos(Math.PI/5),a=.1,hh=a*(1+2*c/(1-c));
    v.push([0,0,hh],[0,0,-hh]);for(let k=0;k<10;k++){const t=k*Math.PI/5;v.push([Math.cos(t),Math.sin(t),k%2?-a:a])}return v}
  for(const x of[1,-1])for(const y of[1,-1])for(const z of[1,-1])v.push([x,y,z]);return v;
}
const DIE_CACHE={};
function dieGeom(s){
  const key=s===100?10:[4,8,10,12,20].includes(s)?s:6;if(DIE_CACHE[key])return DIE_CACHE[key];
  const V=key===10?dieVerts(key):dieVerts(key).map(V3.norm),faces=new Map(),eps=1e-4;
  for(let a=0;a<V.length;a++)for(let b=a+1;b<V.length;b++)for(let c=b+1;c<V.length;c++){
    let n=V3.cross(V3.sub(V[b],V[a]),V3.sub(V[c],V[a]));if(V3.len(n)<1e-6)continue;n=V3.norm(n);let d=V3.dot(n,V[a]),pos=0,neg=0;
    for(const w of V){const q=V3.dot(n,w)-d;if(q>eps)pos++;else if(q<-eps)neg++}
    if(pos&&neg)continue;if(d<0){n=V3.mul(n,-1);d=-d}
    const idx=[];V.forEach((w,k)=>{if(Math.abs(V3.dot(n,w)-d)<eps)idx.push(k)});faces.set(idx.join(),{idx,n})}
  const F=[...faces.values()].map(f=>{
    const cen=V3.mul(f.idx.reduce((a,k)=>[a[0]+V[k][0],a[1]+V[k][1],a[2]+V[k][2]],[0,0,0]),1/f.idx.length);
    let e1=V3.norm(V3.sub(V[f.idx[0]],cen)),e2=V3.cross(e1,f.n);
    f.idx.sort((p,q)=>{const A=V3.sub(V[p],cen),B=V3.sub(V[q],cen);return Math.atan2(V3.dot(A,e1),V3.dot(A,e2))-Math.atan2(V3.dot(B,e1),V3.dot(B,e2))});
    if(key===6&&f.idx.length===4){const m=V3.mul([0,1,2].map(c=>V[f.idx[0]][c]+V[f.idx[1]][c]),.5);e1=V3.norm(V3.sub(m,cen));e2=V3.cross(e1,f.n)}
    const rad=f.idx.reduce((a,k)=>a+V3.len(V3.sub(V[k],cen)),0)/f.idx.length;
    return{idx:f.idx,n:f.n,cen,e1,e2,rad}});
  return DIE_CACHE[key]={V,F};
}
/* macierz obrotu 3x3 (wiersze) wokół osi */
function rotAxis(u,t){const c=Math.cos(t),s=Math.sin(t),x=u[0],y=u[1],z=u[2],o=1-c;
  return[[c+x*x*o,x*y*o-z*s,x*z*o+y*s],[y*x*o+z*s,c+y*y*o,y*z*o-x*s],[z*x*o-y*s,z*y*o+x*s,c+z*z*o]]}
const mulM=(A,B)=>A.map((r,i)=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j]));
const mulV=(M,v)=>[M[0][0]*v[0]+M[0][1]*v[1]+M[0][2]*v[2],M[1][0]*v[0]+M[1][1]*v[1]+M[1][2]*v[2],M[2][0]*v[0]+M[2][1]*v[1]+M[2][2]*v[2]];

/* Tacka do kości w stylu RPG: sześciokątna, składana. Czarna skóra ze ściegiem i czerwonym lamowaniem,
   czerwony aksamit w środku, srebrne napy w narożnikach. Widok z góry z lekkim cieniowaniem ścianek. */
function makeTray(R,dpr){
  const WALL=Math.round(R*.2),EDGE=Math.round(R*.1),Ro=R+WALL+EDGE,M=46,w=Math.ceil(Ro*2+M*2),h=Math.ceil(Ro*1.7321+M*2),
    c=document.createElement('canvas');c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);c.cw=w;c.ch=h;
  const g=c.getContext('2d');g.scale(dpr,dpr);const cx=w/2,cy=h/2;
  const hv=(r,i)=>[cx+r*Math.cos(i*Math.PI/3),cy+r*Math.sin(i*Math.PI/3)];
  const hexPath=r=>{g.beginPath();for(let i=0;i<6;i++){const p=hv(r,i);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.closePath()};
  /* cień pod tacką + skórzana obwódka z zaokrąglonymi rogami */
  g.save();g.shadowColor='rgba(0,0,0,.65)';g.shadowBlur=34;g.shadowOffsetY=14;hexPath(Ro-6);g.fillStyle='#111';g.strokeStyle='#111';g.lineWidth=12;g.lineJoin='round';g.fill();g.stroke();g.restore();
  const lg=g.createLinearGradient(0,cy-Ro,0,cy+Ro);lg.addColorStop(0,'#2b2b2f');lg.addColorStop(.55,'#19191c');lg.addColorStop(1,'#0e0e10');
  hexPath(Ro-6);g.fillStyle=lg;g.strokeStyle=lg;g.lineWidth=12;g.lineJoin='round';g.fill();g.stroke();
  g.save();hexPath(Ro+5);g.clip();for(let i=0;i<Math.round(w*h/260);i++){g.fillStyle=Math.random()<.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.18)';g.fillRect(Math.random()*w,Math.random()*h,1.3,1.3)}g.restore();
  /* czerwone lamowanie przy zewnętrznej krawędzi i ścieg */
  hexPath(Ro-3);g.lineJoin='round';g.lineWidth=3.2;g.strokeStyle='#d2122f';g.stroke();
  hexPath(Ro-3-EDGE*.45);g.setLineDash([6,5]);g.lineWidth=1.6;g.strokeStyle='rgba(205,60,75,.8)';g.stroke();g.setLineDash([]);
  /* ścianki: sześć trapezów, jaśniejsze od strony światła (lewy-góra) */
  const Lx=-.5,Ly=-.7;
  for(let i=0;i<6;i++){
    const a=hv(R,i),b=hv(R,i+1),c2=hv(R+WALL,i+1),d=hv(R+WALL,i),ang=(i*60+30)*Math.PI/180,inx=-Math.cos(ang),iny=-Math.sin(ang);
    const sh=.56+.44*(.5+.5*(inx*Lx+iny*Ly)),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,ox=(c2[0]+d[0])/2,oy=(c2[1]+d[1])/2;
    const gr=g.createLinearGradient(mx,my,ox,oy);gr.addColorStop(0,`rgb(${150*sh|0},${12*sh|0},${30*sh|0})`);gr.addColorStop(1,`rgb(${205*sh|0},${26*sh|0},${48*sh|0})`);
    g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c2[0],c2[1]);g.lineTo(d[0],d[1]);g.closePath();g.fillStyle=gr;g.fill();
    g.lineWidth=1;g.strokeStyle='rgba(0,0,0,.35)';g.stroke();
  }
  /* podłoga: czerwony aksamit */
  g.save();hexPath(R);g.clip();
  const fg=g.createRadialGradient(cx,cy,R*.1,cx,cy,R*1.05);fg.addColorStop(0,'#c2152f');fg.addColorStop(1,'#6b0a1a');g.fillStyle=fg;g.fillRect(0,0,w,h);
  for(let i=0;i<Math.round(R*R*.7);i++){g.fillStyle=Math.random()<.5?'rgba(255,170,170,.05)':'rgba(40,0,0,.10)';g.fillRect(cx-R+Math.random()*2*R,cy-R+Math.random()*2*R,1.4,1.4)}
  g.shadowColor='rgba(30,0,5,.85)';g.shadowBlur=26;g.lineWidth=16;g.strokeStyle='#300';hexPath(R+8);g.stroke();
  g.restore();
  hexPath(R);g.lineWidth=1.6;g.strokeStyle='rgba(30,0,5,.7)';g.lineJoin='round';g.stroke();
  /* srebrne napy w narożnikach */
  for(let i=0;i<6;i++){const p=hv(Ro-EDGE*.55,i),r=Math.max(6,R*.045);
    const ng=g.createRadialGradient(p[0]-r*.3,p[1]-r*.35,r*.1,p[0],p[1],r);ng.addColorStop(0,'#fafafa');ng.addColorStop(.5,'#b9bcc2');ng.addColorStop(1,'#6b6e75');
    g.beginPath();g.arc(p[0],p[1],r,0,7);g.fillStyle=ng;g.fill();g.lineWidth=1.2;g.strokeStyle='rgba(0,0,0,.6)';g.stroke()}
  c.R=R;c.Ro=Ro;return c;
}
/* Dźwięk stukania kości (syntezowany, bez plików); przełącznik w nagłówku */
let AC=null,sndOn=(()=>{try{return localStorage.getItem('snd')!=='0'}catch(e){return true}})();
function clack(v,kind){
  if(!sndOn)return;
  try{
    AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
    const t=AC.currentTime,len=kind==='w'?.09:.06,buf=AC.createBuffer(1,Math.max(1,AC.sampleRate*len|0),AC.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);
    const src=AC.createBufferSource();src.buffer=buf;const bp=AC.createBiquadFilter();bp.type='bandpass';
    bp.frequency.value=(kind==='w'?700:kind==='c'?3000:1800)+Math.random()*1300;bp.Q.value=1.3;
    const g=AC.createGain();g.gain.value=.55*Math.max(.15,v);src.connect(bp);bp.connect(g);g.connect(AC.destination);src.start(t);
    if(v>.3){const o=AC.createOscillator(),og=AC.createGain();o.frequency.value=(kind==='w'?90:150)+Math.random()*60;og.gain.setValueAtTime(.22*v,t);
      og.gain.exponentialRampToValueAtTime(.001,t+.1);o.connect(og);og.connect(AC.destination);o.start(t);o.stop(t+.11)}
  }catch(e){}
}
function syncSnd(){const b=$('#bSnd');b.textContent=sndOn?'🔊':'🔇'}
$('#bSnd').onclick=()=>{sndOn=!sndOn;try{localStorage.setItem('snd',sndOn?'1':'0')}catch(e){}syncSnd();if(sndOn)clack(.8,'d')};
