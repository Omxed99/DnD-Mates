/* ---------- generowane tło dźwiękowe (Web Audio) v2 ----------
   Tekstury (trzaski ognia, krople, bąbelki, grzmoty) są renderowane z góry do buforów z dokładnością do próbki,
   pętle mają płynne przenikanie na łączeniu, a całość przechodzi przez filtr DC i limiter — bez kliknięć i przesterów.
   Zdarzenia (krople w jaskini, grzmoty, podmuchy wiatru) planuje zegar audio z wyprzedzeniem, więc dławienie
   timerów w kartach w tle nie psuje rytmu. */
let AMB=null,ambT={};
function ambActive(){return AMB_LAYERS.some(k=>((S.amb||{})[k]||0)>0)}
function ambCtx(){AC=AC||new(window.AudioContext||window.webkitAudioContext)();return AC}
const AMR={r:Math.random,u:(a,b)=>a+Math.random()*(b-a),e:m=>-Math.log(1-Math.random())*m};
/* filtry do renderowania offline */
function bqBP(sr,f,q){const w=2*Math.PI*f/sr,al=Math.sin(w)/(2*q),a0=1+al;return{b0:al/a0,b2:-al/a0,a1:-2*Math.cos(w)/a0,a2:(1-al)/a0,x1:0,x2:0,y1:0,y2:0}}
function bqRun(s,x){const y=s.b0*x+s.b2*s.x2-s.a1*s.y1-s.a2*s.y2;s.x2=s.x1;s.x1=x;s.y2=s.y1;s.y1=y;return y}
/* bufor pętli: fn wypełnia L,R (długość N+X), potem przenikanie łączenia i normalizacja */
function ambRender(c,sec,fn,norm){
  const sr=c.sampleRate,N=Math.floor(sr*sec),X=Math.floor(sr*.35),L=new Float32Array(N+X),R=new Float32Array(N+X);
  fn(L,R,sr,N+X);
  const b=c.createBuffer(2,N,sr);[[L,0],[R,1]].forEach(([a,ch])=>{
    let hp=0,px=0;for(let i=0;i<a.length;i++){const x=a[i];hp=.9985*(hp+x-px);px=x;a[i]=hp} /* usuń DC */
    const o=b.getChannelData(ch);for(let i=0;i<N;i++){if(i<X){const t=i/X,gi=Math.sin(t*Math.PI/2),go=Math.cos(t*Math.PI/2);o[i]=a[i]*gi+a[N+i]*go}else o[i]=a[i]}});
  let pk=0,ss=0;for(let ch=0;ch<2;ch++){const o=b.getChannelData(ch);for(let i=0;i<N;i++){const v=Math.abs(o[i]);if(v>pk)pk=v;ss+=o[i]*o[i]}}
  const rms=Math.sqrt(ss/(2*N))||1,k=norm&&norm.rms?Math.min(norm.rms/rms,.95/(pk||1)):.9/(pk||1);
  for(let ch=0;ch<2;ch++){const o=b.getChannelData(ch);for(let i=0;i<N;i++)o[i]*=k}
  return b;
}
/* szumy stereo */
function nzFill(kind){return(L,R,sr,n)=>{[L,R].forEach(a=>{let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0,last=0;
  for(let i=0;i<n;i++){const w=Math.random()*2-1;
    if(kind==='pink'){b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;a[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11;b6=w*.115926}
    else if(kind==='brown'){last=(last+.02*w)/1.02;a[i]=last*3.5}else a[i]=w*.5}})}}
/* pojedyncze zdarzenie: szum przez rezonans, gładki atak (półokres cosinusa) i wykładnicze wybrzmienie */
function evNoise(L,R,sr,at,o){
  const st=Math.floor(at*sr),atk=Math.max(2,Math.floor(o.atk*sr)),len=Math.floor((o.atk+o.tau*7)*sr),f=bqBP(sr,o.f,o.q||1.5),
    pan=o.pan==null?AMR.u(-.8,.8):o.pan,gl=Math.cos((pan+1)*Math.PI/4)*o.a,gr=Math.sin((pan+1)*Math.PI/4)*o.a;
  for(let i=0;i<len&&st+i<L.length;i++){const env=i<atk?.5-.5*Math.cos(Math.PI*i/atk):Math.exp(-(i-atk)/(o.tau*sr));const y=bqRun(f,(Math.random()*2-1))*env;L[st+i]+=y*gl;R[st+i]+=y*gr}
}
/* bąbelek / kropla: sinus z rosnącą wysokością (rezonans Minnaerta) */
function evTone(L,R,sr,at,o){
  const st=Math.floor(at*sr),atk=Math.max(2,Math.floor((o.atk||.0015)*sr)),len=Math.floor((o.tau*7+.002)*sr),pan=o.pan==null?AMR.u(-.7,.7):o.pan,
    gl=Math.cos((pan+1)*Math.PI/4)*o.a,gr=Math.sin((pan+1)*Math.PI/4)*o.a;let ph=0;
  for(let i=0;i<len&&st+i<L.length;i++){const t=i/sr,f=o.f*(1+o.rise*t);ph+=2*Math.PI*f/sr;const env=i<atk?.5-.5*Math.cos(Math.PI*i/atk):Math.exp(-(i-atk)/(o.tau*sr));const y=Math.sin(ph)*env;L[st+i]+=y*gl;R[st+i]+=y*gr}
}
const TEX={
  /* trzaski ogniska: drobne trzaski, serie i rzadkie „strzały” żywicy */
  crackle:(L,R,sr,n)=>{const T=n/sr;let t=0;
    while((t+=AMR.e(1/7))<T)evNoise(L,R,sr,t,{f:AMR.u(1800,6500),q:AMR.u(1,3),atk:AMR.u(.0004,.0012),tau:AMR.u(.0008,.004),a:AMR.u(.05,.35)*Math.pow(AMR.r(),1.5)+.03});
    t=0;while((t+=AMR.e(1/.9))<T){const k=2+Math.floor(AMR.r()*6),c0=AMR.u(-.6,.6);let u=t;for(let j=0;j<k;j++){u+=AMR.e(.025);evNoise(L,R,sr,u,{f:AMR.u(1200,5000),q:AMR.u(1,2.5),atk:AMR.u(.0004,.001),tau:AMR.u(.001,.005),a:AMR.u(.15,.5),pan:c0+AMR.u(-.15,.15)})}}
    t=0;while((t+=AMR.e(1/.35))<T){evNoise(L,R,sr,t,{f:AMR.u(350,1100),q:AMR.u(1.5,4),atk:.0012,tau:AMR.u(.006,.018),a:AMR.u(.5,.9)});evNoise(L,R,sr,t+.001,{f:AMR.u(2500,5000),q:1,atk:.0006,tau:.002,a:.3})}},
  /* krople deszczu na liściach i ziemi */
  drops:(L,R,sr,n)=>{const T=n/sr;let t=0;
    while((t+=AMR.e(1/260))<T)evNoise(L,R,sr,t,{f:AMR.u(2500,9000),q:AMR.u(.8,2),atk:.0005,tau:AMR.u(.0004,.0018),a:AMR.u(.02,.12)});
    t=0;while((t+=AMR.e(1/9))<T)evNoise(L,R,sr,t,{f:AMR.u(700,2600),q:AMR.u(2,5),atk:.0008,tau:AMR.u(.003,.012),a:AMR.u(.1,.3)})},
  /* bąbelki strumienia */
  bubbles:(L,R,sr,n)=>{const T=n/sr;let t=0;
    while((t+=AMR.e(1/22))<T)evTone(L,R,sr,t,{f:AMR.u(450,1900),rise:AMR.u(3,14),tau:AMR.u(.004,.016),a:AMR.u(.05,.25)});
    t=0;while((t+=AMR.e(1/2.5))<T)evTone(L,R,sr,t,{f:AMR.u(250,600),rise:AMR.u(2,6),tau:AMR.u(.015,.04),a:AMR.u(.15,.35)})},
  /* grzmot: opcjonalny trzask + kilka przetoczeń niskiego szumu z gładkimi obwiedniami */
  thunder:close=>(L,R,sr,n)=>{
    const T=n/sr,rolls=3+Math.floor(AMR.r()*4),env=new Float32Array(n);
    for(let j=0;j<rolls;j++){const t0=(close?.05:.3)+AMR.u(0,T*.45),a=AMR.u(.35,1)*(j?1:1.3),up=AMR.u(.08,.5),dn=AMR.u(.7,2.2);
      for(let i=Math.floor(t0*sr);i<n;i++){const t=i/sr-t0;env[i]+=a*(t<up?.5-.5*Math.cos(Math.PI*t/up):Math.exp(-(t-up)/dn))}}
    [L,R].forEach((a,ch)=>{let b=0,l1=0,l2=0;const fc=close?.03:.012;for(let i=0;i<n;i++){const w=Math.random()*2-1;b=(b+.02*w)/1.02;l1+=fc*(b*3.5-l1);l2+=fc*(l1-l2);
      const fade=i>n-sr?(n-i)/sr:1;a[i]=l2*env[i]*fade*(ch?AMR.u(.97,1):1)}});
    if(close){const st=0,len=Math.floor(.6*sr);[L,R].forEach(a=>{let lp=0;for(let i=0;i<len;i++){const t=i/sr,e=(t<.004?t/.004:Math.exp(-(t-.004)/.12));lp+=.35*((Math.random()*2-1)-lp);a[st+i]+=lp*e*.6}})}}
};
function ambBuild(){
  if(AMB)return AMB;const c=ambCtx();
  const out=c.createGain(),hp=c.createBiquadFilter(),lim=c.createDynamicsCompressor();
  hp.type='highpass';hp.frequency.value=28;lim.threshold.value=-12;lim.knee.value=8;lim.ratio.value=8;lim.attack.value=.004;lim.release.value=.3;
  hp.connect(lim);lim.connect(out);out.connect(c.destination);
  const rev=c.createConvolver();{const n=Math.floor(c.sampleRate*3.2),ir=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let lp=0;
    for(let i=0;i<n;i++){const t=i/n,damp=.6-.5*t;lp+=damp*((Math.random()*2-1)-lp);d[i]=lp*Math.pow(1-t,2.6)*(i<c.sampleRate*.012?i/(c.sampleRate*.012):1)}}rev.buffer=ir}
  const revG=c.createGain();revG.gain.value=.55;rev.connect(revG);revG.connect(hp);
  const L={};AMB_LAYERS.forEach(k=>{L[k]=c.createGain();L[k].gain.value=0;L[k].connect(hp)});
  AMB={c,out,master:out,hp,rev,L,built:{},bufs:{},lv:{},ev:{},thBufs:[]};
  ambT.tick=setInterval(ambTick,250);
  return AMB;
}
function aBuf(key,sec,fn,norm){const A=AMB;return A.bufs[key]||(A.bufs[key]=ambRender(A.c,sec,fn,norm))}
function aLoop(buf,dest,o){const c=AMB.c,s=c.createBufferSource();s.buffer=buf;s.loop=true;s.playbackRate.value=(o&&o.rate)||1;
  let n=s;((o&&o.chain)||[]).forEach(x=>{n.connect(x);n=x});n.connect(dest);s.start(c.currentTime+.05,AMR.u(0,buf.duration));return s}
function aF(type,f,q){const x=AMB.c.createBiquadFilter();x.type=type;x.frequency.value=f;if(q!=null)x.Q.value=q;return x}
function aG(v){const g=AMB.c.createGain();g.gain.value=v;return g}
function aPan(v){const c=AMB.c;if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=v||0;return p}return aG(1)}
/* budowa warstw na żądanie (renderowanie trwa chwilę, więc tylko to, co faktycznie gra) */
const AMB_MAKE={
  rain(d){const pink=aBuf('pink',11,nzFill('pink')),drops=aBuf('drops',12.7,TEX.drops);
    aLoop(pink,d,{chain:[aF('highpass',450),aF('lowpass',6500),aG(.45)]});aLoop(pink,d,{rate:.73,chain:[aF('lowpass',900),aG(.24)]});
    aLoop(drops,d,{chain:[aG(.8)]})},
  wind(d){const br=aBuf('brown',13,nzFill('brown')),pink=aBuf('pink',11,nzFill('pink'));
    const bp=aF('bandpass',380,.8),g=aG(.7),pn=aPan(0);aLoop(br,d,{chain:[bp,g,pn]});
    const wh=aF('bandpass',900,7),wg=aG(.0),wp=aPan(0);aLoop(pink,d,{rate:.9,chain:[wh,wg,wp]});
    AMB.ev.wind={bp,g,pn,wh,wg,wp,next:0}},
  fire(d){const br=aBuf('brown',13,nzFill('brown')),cr1=aBuf('crackle',13.3,TEX.crackle),cr2=aBuf('crackle2',17.9,TEX.crackle),pink=aBuf('pink',11,nzFill('pink'));
    const roarG=aG(.55);aLoop(br,d,{rate:1.6,chain:[aF('lowpass',520),aF('highpass',60),roarG]});
    const hiss=aG(.05);aLoop(pink,d,{rate:1.13,chain:[aF('bandpass',3200,.7),hiss]});
    aLoop(cr1,d,{chain:[aF('lowpass',9000),aG(.5)]});aLoop(cr2,d,{chain:[aF('lowpass',7000),aG(.32)]});
    AMB.ev.fire={roarG,hiss,next:0}},
  stream(d){const pink=aBuf('pink',11,nzFill('pink')),bub=aBuf('bubbles',14.1,TEX.bubbles);
    const f1=aF('bandpass',700,.7),g1=aG(.4),f2=aF('bandpass',2200,1),g2=aG(.2);
    aLoop(pink,d,{rate:1.07,chain:[f1,g1]});aLoop(pink,d,{rate:.94,chain:[f2,g2]});aLoop(bub,d,{chain:[aF('highpass',200),aG(.85)]});
    AMB.ev.stream={f1,g1,f2,g2,next:0}},
  cave(d){const br=aBuf('brown',13,nzFill('brown')),pink=aBuf('pink',11,nzFill('pink'));
    aLoop(br,d,{rate:.6,chain:[aF('lowpass',140),aG(.3)]});aLoop(pink,d,{rate:.5,chain:[aF('bandpass',320,1.2),aG(.04)]});
    const wet=aG(.9);wet.connect(AMB.rev);AMB.ev.cave={wet,next:AMB.c.currentTime+.6}},
  storm(d){const pink=aBuf('pink',11,nzFill('pink')),br=aBuf('brown',13,nzFill('brown')),drops=aBuf('drops',12.7,TEX.drops);
    aLoop(pink,d,{rate:.88,chain:[aF('highpass',300),aF('lowpass',5200),aG(.42)]});aLoop(drops,d,{rate:.85,chain:[aG(.6)]});
    aLoop(br,d,{rate:.7,chain:[aF('lowpass',180),aG(.35)]});
    const send=aG(.35);send.connect(AMB.rev);
    AMB.ev.storm={send,next:AMB.c.currentTime+AMR.u(3,8)}}
};
function ambEnsure(k){if(AMB.built[k])return;AMB.built[k]=1;try{AMB_MAKE[k](AMB.L[k])}catch(e){console.error('amb',k,e)}}
/* planista: płynne zmiany parametrów i zdarzenia rozmieszczone na zegarze audio (~2 s naprzód) */
function ambTick(){
  const A=AMB;if(!A||A.c.state!=='running')return;const c=A.c,now=c.currentTime,H=now+2,on=k=>(A.lv[k]||0)>0;
  const w=A.ev.wind;if(w&&on('wind')&&now>=w.next-.3){const t=Math.max(now,w.next),gust=AMR.r()<.25;
    w.bp.frequency.setTargetAtTime(AMR.u(gust?450:260,gust?750:520),t,1.2);w.g.gain.setTargetAtTime(gust?AMR.u(.85,1):AMR.u(.45,.75),t,gust?.7:1.6);
    w.pn.pan&&w.pn.pan.setTargetAtTime(AMR.u(-.5,.5),t,2.5);w.wh.frequency.setTargetAtTime(AMR.u(650,1300),t,1.5);w.wg.gain.setTargetAtTime(gust?AMR.u(.03,.07):AMR.u(0,.02),t,1.2);
    w.wp.pan&&w.wp.pan.setTargetAtTime(AMR.u(-.7,.7),t,2);w.next=t+AMR.u(1.5,4)}
  const f=A.ev.fire;if(f&&on('fire')&&now>=f.next-.3){const t=Math.max(now,f.next);f.roarG.gain.setTargetAtTime(AMR.u(.38,.62),t,.35);f.hiss.gain.setTargetAtTime(AMR.u(.02,.07),t,.5);f.next=t+AMR.u(.4,1.4)}
  const s=A.ev.stream;if(s&&on('stream')&&now>=s.next-.2){const t=Math.max(now,s.next);s.f1.frequency.setTargetAtTime(AMR.u(450,1000),t,.12);s.g1.gain.setTargetAtTime(AMR.u(.26,.48),t,.15);
    s.f2.frequency.setTargetAtTime(AMR.u(1500,3200),t,.1);s.g2.gain.setTargetAtTime(AMR.u(.1,.26),t,.12);s.next=t+AMR.u(.12,.35)}
  const cv=A.ev.cave;if(cv&&on('cave'))while(cv.next<H){const t=Math.max(cv.next,now+.02),far=AMR.r()<.4;
    const o=c.createOscillator(),g=c.createGain(),p=aPan(AMR.u(-.8,.8)),f0=AMR.u(900,2400)*(far?.8:1),tau=AMR.u(.03,.07);
    o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f0*AMR.u(1.25,1.6),t+tau*3);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(far?.05:AMR.u(.1,.18),t+.003);g.gain.setTargetAtTime(0,t+.003,tau);
    o.connect(g);g.connect(p);p.connect(A.L.cave);p.connect(cv.wet);o.start(t);o.stop(t+tau*9+.05);
    cv.next=t+(AMR.r()<.15?AMR.u(.12,.3):AMR.u(.8,3.2))}
  const st=A.ev.storm;if(st&&on('storm')&&st.next<H){const t=Math.max(st.next,now+.02),close=AMR.r()<.35;
    if(!A.thBufs.length||A.thBufs.length<4&&AMR.r()<.5)A.thBufs.push({b:ambRender(c,AMR.u(6,9),TEX.thunder(close)),close});
    const th=A.thBufs[Math.floor(AMR.r()*A.thBufs.length)],src=c.createBufferSource(),g=c.createGain(),p=aPan(AMR.u(-.6,.6));src.buffer=th.b;src.playbackRate.value=AMR.u(.85,1.1);
    g.gain.value=th.close?AMR.u(.7,.9):AMR.u(.35,.65);src.connect(g);g.connect(p);p.connect(A.L.storm);p.connect(st.send);src.start(t);
    st.next=t+AMR.u(12,32)}
}
function ambSync(){
  const a=S.amb||{},on=ambActive();
  if(on||AMB){const A=ambBuild(),t=A.c.currentTime;if(A.c.state==='suspended')A.c.resume().catch(()=>{});
    const mv=mpVol.mute?0:mpVol.a/100;
    AMB_LAYERS.forEach(k=>{const v=(a[k]||0)/100;A.lv[k]=v;if(v>0)ambEnsure(k);
      A.L[k].gain.cancelScheduledValues(t);A.L[k].gain.setValueAtTime(A.L[k].gain.value,t);A.L[k].gain.setTargetAtTime(Math.pow(v,1.6)*mv,t,.6)});
    ambTick()}
  setTimeout(()=>{if(AMB&&AMB.c.state==='suspended')mSetBlocked(mBlocked)},600);
  mpAmbUi();mpInfo();
}
function mpAmbUi(){
  const box=$('#mpAmb');if(!box)return;const a=S.amb||{};
  if(box.childElementCount!==AMB_LAYERS.length){box.innerHTML='';AMB_LAYERS.forEach(k=>{const r=document.createElement('input');r.type='range';r.min=0;r.max=100;r.dataset.k=k;
    let tm=0;r.oninput=()=>{if(!isHost)return;clearTimeout(tm);tm=setTimeout(()=>send({k:'amb',amb:Object.assign({},S.amb||{},{[k]:+r.value})}),120)};
    const l=document.createElement('label');l.append(Object.assign(document.createElement('span'),{textContent:tr('amb_'+k)}),r);box.append(l)})}
  box.querySelectorAll('input').forEach(r=>{if(document.activeElement!==r)r.value=a[r.dataset.k]||0;r.disabled=!isHost;r.previousSibling.textContent=tr('amb_'+r.dataset.k)});
}
function mpScenes(){
  const box=$('#mpScenes');if(!box)return;box.innerHTML='';
  const lib=LS('mpLib',[]),mk=(label,sc,del)=>{const b=document.createElement('button');b.textContent=label;b.title=sc.url||'';
    b.onclick=()=>{send({k:'amb',amb:Object.assign(Object.fromEntries(AMB_LAYERS.map(k=>[k,0])),sc.amb||{})});if(sc.url){const p=parseMusicUrl(sc.url);if(p)mStart(p,sc.url)}};
    if(del)b.oncontextmenu=e=>{e.preventDefault();LSset('mpLib',LS('mpLib',[]).filter(x=>x!==sc&&x.name!==sc.name));mpScenes()};box.append(b)};
  AMB_PRESETS.forEach(([k,amb])=>mk(tr(k),{amb}));lib.forEach(sc=>mk('★ '+sc.name,sc,true));
}
function mStart(p,url){send({k:'music',m:Object.assign({},p,{url,playing:true,t:p.start||0,at:Date.now(),idx:p.list&&!p.v?0:null,loop:!!(S.music&&S.music.loop),rev:((S.music&&S.music.rev)||0)+1})})}
/* panel */
function mpOpen(show){const p=$('#musicPanel');p.classList.toggle('off',!show);if(show){mpAmbUi();mpScenes();mpInfo();if(AC&&AC.state==='suspended')AC.resume().catch(()=>{})}}
$('#bMusic').onclick=()=>mpOpen($('#musicPanel').classList.contains('off'));
$('#mpX').onclick=()=>mpOpen(false);
$('#mpMin').onclick=()=>$('#musicPanel').classList.toggle('mini');
$('#mpGo').onclick=()=>{const u=$('#mpUrl').value,p=parseMusicUrl(u);if(!p){mNote(tr('mpBad'));return}mStart(p,u)};
$('#mpUrl').onkeydown=e=>{if(e.key==='Enter')$('#mpGo').click()};
$('#mpStop').onclick=()=>send({k:'music',m:null});
$('#mpPlay').onclick=()=>{if(!S.music||!S.music.src)return;const pl=!S.music.playing;if(S.music.src==='yt'&&ytReady)try{pl?ytP.playVideo():ytP.pauseVideo()}catch(e){}mSend({playing:pl})};
$('#mpNext').onclick=()=>{if(ytReady&&S.music&&S.music.list)try{ytP.nextVideo()}catch(e){}};
$('#mpPrev').onclick=()=>{if(!ytReady)return;try{if(S.music&&S.music.list&&ytP.getCurrentTime()<4)ytP.previousVideo();else{ytP.seekTo(0,true);mSend({t:0})}}catch(e){}};
$('#mpLoop').onchange=()=>{try{ytP&&ytP.setLoop&&ytP.setLoop($('#mpLoop').checked)}catch(e){}mSend({loop:$('#mpLoop').checked})};
$('#mpSeek').onchange=()=>{const t=+$('#mpSeek').value;if(ytReady)try{ytP.seekTo(t,true)}catch(e){}mSend({t})};
$('#mpSave').onclick=()=>{const n=$('#mpSceneName').value.trim().slice(0,40);if(!n)return;const lib=LS('mpLib',[]).filter(x=>x.name!==n);
  lib.push({name:n,url:S.music&&S.music.url||'',amb:Object.assign({},S.amb||{})});LSset('mpLib',lib);$('#mpSceneName').value='';mpScenes()};
$('#mpUnlock').onclick=()=>{try{ambCtx().resume()}catch(e){}if(S.music&&S.music.src==='yt'&&ytReady)try{ytP.playVideo();mApplyYt(S.music,true)}catch(e){}ambSync();setTimeout(mCheckBlocked,1200)};
[['#mpVolM','m'],['#mpVolA','a']].forEach(([q,k])=>{const r=$(q);r.value=mpVol[k];r.oninput=()=>{mpVol[k]=+r.value;LSset('mpVol',mpVol);ytVolApply();ambSync()}});
$('#mpMute').checked=!!mpVol.mute;$('#mpMute').onchange=()=>{mpVol.mute=$('#mpMute').checked;LSset('mpVol',mpVol);ytVolApply();ambSync()};
document.addEventListener('pointerdown',()=>{if(AC&&AC.state==='suspended'&&ambActive())AC.resume().then(()=>mSetBlocked(mBlocked)).catch(()=>{})},true);
let ambSig='';function ambMaybe(){const x=JSON.stringify(S.amb||{});if(x!==ambSig){ambSig=x;ambSync()}}
syncSnd();
