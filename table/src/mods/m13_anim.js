/* ================= v8: animacje i dźwięki ataków oraz czarów ================= */
const FXC={fire:'#ff7a2a',cold:'#8fd8ff',lightning:'#c9b2ff',thunder:'#c0c8ff',acid:'#a6e05a',poison:'#86c84a',necrotic:'#a46ad0',radiant:'#ffe27a',psychic:'#ff7ad0',force:'#9aa6ff',healing:'#6fe08a',temphp:'#6fd0e0',slashing:'#ffffff',piercing:'#f0f0f0',bludgeoning:'#e8e0d0'};
const reduceMo=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}})();
/* ---- dźwięki (synteza, miękkie obwiednie) ---- */
let SFX=null;
function sfxBus(){if(SFX)return SFX;AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createGain(),lim=AC.createDynamicsCompressor();o.gain.value=.5;lim.threshold.value=-10;lim.ratio.value=6;o.connect(lim);lim.connect(AC.destination);
  const n=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;SFX={out:o,noise:n};return SFX}
function env(g,t,a,peak,dec){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.setTargetAtTime(0,t+a,dec)}
function nz(t,dur,f0,f1,q,peak,a,dec,type){const B=sfxBus(),s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=B.noise;f.type=type||'bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
  env(g,t,a,peak,dec);s.connect(f);f.connect(g);g.connect(B.out);s.start(t,Math.random()*.5);s.stop(t+dur+dec*6)}
function tone(t,f0,f1,dur,peak,a,dec,type){const B=sfxBus(),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);env(g,t,a,peak,dec);o.connect(g);g.connect(B.out);o.start(t);o.stop(t+dur+dec*6)}
function sfx(kind,delay){
  if(!sndOn)return;try{sfxBus();if(AC.state==='suspended')AC.resume();const t=AC.currentTime+(delay||0)+.01;
  switch(kind){
    case 'swing':nz(t,.18,600,2600,1.2,.35,.03,.05);break;
    case 'shoot':nz(t,.12,2500,900,2,.25,.005,.04);tone(t,900,500,.08,.06,.003,.02,'triangle');break;
    case 'hit':tone(t,150,55,.18,.55,.004,.07);nz(t,.06,1800,500,1,.3,.002,.025);break;
    case 'crit':tone(t,170,50,.25,.7,.004,.09);nz(t,.08,2400,600,1,.4,.002,.03);tone(t+.03,1320,1320,.3,.08,.005,.12,'triangle');tone(t+.03,1980,1980,.3,.05,.005,.12);break;
    case 'miss':nz(t,.25,3000,1200,3,.12,.02,.06);break;
    case 'fire':nz(t,.6,300,1600,.6,.5,.04,.18,'lowpass');for(let i=0;i<6;i++)nz(t+.05+Math.random()*.4,.02,3000+Math.random()*2000,2000,2,.15,.001,.006);break;
    case 'boom':tone(t,90,30,.7,.8,.01,.25);nz(t,.9,1200,80,.7,.6,.01,.3,'lowpass');break;
    case 'cold':[1760,2349,2637,3136].forEach((f,i)=>tone(t+i*.04,f,f*1.01,.4,.06,.005,.15,'triangle'));nz(t,.4,6000,3000,4,.08,.02,.12);break;
    case 'lightning':for(let i=0;i<5;i++)nz(t+i*.035,.04,4000,1500,1.5,.35,.001,.012);tone(t,120,60,.3,.25,.005,.1,'sawtooth');break;
    case 'thunder':tone(t,70,35,.8,.7,.01,.35);nz(t,1,800,60,.6,.55,.02,.35,'lowpass');break;
    case 'radiant':case 'heal':[523,659,784,1047].forEach((f,i)=>tone(t+i*.07,f,f,.5,.11,.01,.25,'triangle'));break;
    case 'necrotic':case 'psychic':tone(t,110,80,.6,.25,.05,.25,'sawtooth');tone(t,116,84,.6,.2,.05,.25,'sawtooth');nz(t,.5,400,200,3,.1,.05,.2);break;
    case 'acid':case 'poison':for(let i=0;i<5;i++)tone(t+i*.06,300+Math.random()*500,900,.05,.12,.003,.02);break;
    case 'force':tone(t,400,1400,.18,.25,.005,.06,'square');tone(t+.02,600,1800,.15,.12,.005,.05);break;
    case 'zap':tone(t,1200,300,.2,.2,.003,.06,'triangle');break;
  }}catch(e){}
}
const typeSfx=ty=>({fire:'fire',cold:'cold',lightning:'lightning',thunder:'thunder',radiant:'radiant',healing:'heal',temphp:'heal',necrotic:'necrotic',psychic:'psychic',acid:'acid',poison:'poison',force:'force'})[ty]||'zap';
/* ---- warstwa animacji ---- */
function fxLayer(){let l=$('#fxLayer');if(!l){l=document.createElement('div');l.id='fxLayer';$('#map').append(l)}return l}
function fxEl(cls,x,y,css){const e=document.createElement('div');e.className='fxp '+cls;e.style.left=x+'px';e.style.top=y+'px';if(css)Object.entries(css).forEach(([k,v])=>k.startsWith('--')?e.style.setProperty(k,v):e.style[k]=v);fxLayer().append(e);return e}
function aBurst(p,r,col,dur,delay){if(reduceMo)return;setTimeout(()=>{const e=fxEl('fxBurst',p.x,p.y,{width:r*2+'px',height:r*2+'px',marginLeft:-r+'px',marginTop:-r+'px','--c':col});
  e.animate([{transform:'scale(.2)',opacity:.95},{transform:'scale(1)',opacity:.55,offset:.45},{transform:'scale(1.12)',opacity:0}],{duration:dur||650,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>e.remove()},delay||0)}
function aBolt(a,b,col,dur,cb){if(reduceMo){cb&&cb();return}const e=fxEl('fxBolt',a.x,a.y,{'--c':col});const ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
  e.animate([{transform:`translate(0,0) rotate(${ang}deg)`,opacity:.2},{transform:`translate(${b.x-a.x}px,${b.y-a.y}px) rotate(${ang}deg)`,opacity:1}],{duration:dur,easing:'cubic-bezier(.4,0,.9,.6)'}).onfinish=()=>{e.remove();cb&&cb()}}
function aBeam(a,b,col,dur){if(reduceMo)return;const L=Math.hypot(b.x-a.x,b.y-a.y),ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;const e=fxEl('fxBeam',a.x,a.y,{width:L+'px','--c':col,transform:`rotate(${ang}deg)`});
  e.animate([{opacity:0,transform:`rotate(${ang}deg) scaleX(.1)`},{opacity:1,transform:`rotate(${ang}deg) scaleX(1)`,offset:.3},{opacity:0,transform:`rotate(${ang}deg) scaleX(1)`}],{duration:dur||450}).onfinish=()=>e.remove()}
function aSlash(p,col,crit){if(reduceMo)return;const e=fxEl('fxSlash'+(crit?' crit':''),p.x,p.y,{'--c':col});const r=Math.random()*80-40;
  e.animate([{transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(.1)`,opacity:0},{transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(1)`,opacity:1,offset:.35},{transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(1.1)`,opacity:0}],{duration:380}).onfinish=()=>e.remove()}
function aSparkle(p,col,n){if(reduceMo)return;for(let i=0;i<(n||10);i++){const e=fxEl('fxSpark',p.x+(Math.random()-.5)*S.grid*.8,p.y+(Math.random()-.2)*S.grid*.5,{'--c':col});
  e.animate([{transform:'translateY(0) scale(.4)',opacity:0},{opacity:1,offset:.2},{transform:`translateY(${-30-Math.random()*40}px) scale(1)`,opacity:0}],{duration:800+Math.random()*500,delay:Math.random()*250,fill:'backwards'}).onfinish=()=>e.remove()}}
function aShake(){if(reduceMo)return;const s=$('#stage');s.animate([{transform:'translate(0,0)'},{transform:'translate(-6px,3px)'},{transform:'translate(5px,-3px)'},{transform:'translate(-3px,2px)'},{transform:'translate(0,0)'}],{duration:320})}
const ctr=id=>{const t=tokById(id);return t?tokenCenter(t):null};
/* ---- ataki ---- */
function animAtk(a){
  const A=ctr(a.aid);if(!A&&a.who!=='zone')return;const col=FXC[a.dt]||'#ffffff';
  (a.res||[]).forEach((x,i)=>{const B=ctr(x.id);if(!B)return;const d=i*120;
    const hit=x.out==='hit'||x.out==='crit'||x.out==='fail'||(x.t==='z'),crit=x.out==='crit',dmg=(x.parts||[]).reduce((s,p)=>s+p[0],0);
    if(a.who==='zone'){aBurst(B,S.grid*.7,FXC[(x.parts&&x.parts[0]&&x.parts[0][1])]||'#ffcc66',600,d);if(dmg)sfx(typeSfx(x.parts[0][1]),d/1000);return}
    if(x.t==='s'){aBolt(A,B,col,260,()=>aBurst(B,S.grid*.8,col,600));sfx(typeSfx(a.dt),d/1000);return}
    if(a.melee!==false){sfx('swing',d/1000);setTimeout(()=>{if(hit){aSlash(B,col,crit);sfx(crit?'crit':'hit');if(crit)aShake()}else{aBurst(B,S.grid*.35,'#c9cfe4',350);sfx('miss')}},d+120)}
    else{sfx('shoot',d/1000);setTimeout(()=>aBolt(A,B,hit?col:'#c9cfe4',280,()=>{if(hit){aBurst(B,S.grid*.45,col,450);sfx(crit?'crit':'hit');if(crit)aShake()}else sfx('miss')}),d)}});
}
/* ---- czary ---- */
function animCast(a){
  const def=getSpell(a.sid)||{},ty=a.type||def.type||'force',col=FXC[ty]||'#b48cff',C=ctr(a.cid),ids=a.ids||[];
  if(a.type==='healing'||a.type==='temphp'){ids.forEach((id,i)=>{const p=ctr(id);if(p){aSparkle(p,col,12);aBurst(p,S.grid*.6,col,700,i*80)}});sfx('heal');return}
  if(!C)return;
  if(a.geo&&(def.shape==='circle'||def.shape==='cube')){const g=a.geo,p=g.sh==='cube'?{x:g.x+g.s/2,y:g.y+g.s/2}:{x:g.x,y:g.y},r=g.sh==='cube'?g.s*.7:g.r;
    const far=Math.hypot(p.x-C.x,p.y-C.y)>S.grid;if(far){sfx('shoot');aBolt(C,p,col,380,()=>{aBurst(p,r,col,800);sfx(ty==='fire'?'boom':typeSfx(ty));if(r>S.grid*1.5)aShake()})}else{aBurst(p,r,col,800);sfx(typeSfx(ty))}return}
  if(def.shape==='cone'||def.shape==='line'){ids.forEach((id,i)=>{const p=ctr(id);if(p)(def.shape==='line'?aBeam(C,p,col,500):aBolt(C,p,col,240,()=>aBurst(p,S.grid*.5,col,500)))});sfx(typeSfx(ty));return}
  const beams=/ray|blast|bolt|beam/i.test(def.name||'');
  ids.forEach((id,i)=>{const p=ctr(id);if(!p)return;setTimeout(()=>{if(beams)aBeam(C,p,col,420);else aBolt(C,p,col,300,()=>aBurst(p,S.grid*.5,col,500));sfx(typeSfx(ty))},i*140)});
  if(!ids.length)aBurst(C,S.grid*.8,col,600);
}
const _apply13=apply;
apply=function(a){_apply13(a);try{if(a.k==='atk')animAtk(a);else if(a.k==='cast')animCast(a);else if(a.k==='zone'&&a.op==='add'){const z=a.z,p=z.sh==='cube'?{x:z.x+z.s/2,y:z.y+z.s/2}:zoneCenter(z);aBurst(p,z.r||z.s*.6||S.grid,z.col||'#fff',900)}}catch(e){console.error('anim',e)}};
/* dane dla animacji: typ obrażeń i czy wręcz */
const _ss13=strikeSend;
strikeSend=function(t,res,dice,extra){const o=K&&K.opt;_ss13(t,res,dice,Object.assign({melee:o?o.melee!==false&&o.kind!=='save':true,dt:o&&o.parts&&o.parts[0]?o.parts[0].type:''},extra||{}))};
