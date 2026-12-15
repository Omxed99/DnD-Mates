/* ---------- kości 3D: moduł dice3d.js (three.js + cannon-es) ładowany leniwie; kości 2D zostają jako zapas ----------
   Wynik losuje się tutaj (albo przychodzi od MG), moduł 3D tylko pokazuje rzut kończący się na tych liczbach. */
const D3_THEMES=['ivory','obsidian','ruby','sapphire','emerald','gold-metal','bone','marble','galaxy'];
const D3_OK=[4,6,8,10,12,20,100];
function d3Mode(){try{return localStorage.getItem('gvDice3d')==='off'?'off':'on'}catch(e){return'on'}}
function d3Theme(){try{const v=localStorage.getItem('gvDiceTheme');return D3_THEMES.includes(v)?v:'ivory'}catch(e){return'ivory'}}
let D3=null,D3_ST='idle';
function d3Load(){if(D3_ST!=='idle'||d3Mode()==='off')return Promise.resolve(D3_ST==='ok');D3_ST='loading';
  return import('./dice3d.js').then(m=>m.default.ready().then(ok=>{if(ok){D3=m.default;try{D3.setTheme(d3Theme())}catch(e){}D3_ST='ok'}else D3_ST='fail';return ok}))
    .catch(()=>{D3_ST='fail';return false})}
/* czy ten rzut da się pokazać w 3D: obsługiwane kości, poprawne wyniki, najwyżej 24 bryły (k100 = dwie) */
function d3Fits(dice){let n=0;for(const d of dice){if(!D3_OK.includes(d.s))return false;if(d.v!=null&&!(Number.isInteger(d.v)&&d.v>=1&&d.v<=d.s))return false;n+=d.s===100?2:1}return n>0&&n<=24}
/* wygląd kości rzucającego: dołączany do wysyłanych rzutów (dt), u odbiorców używany zamiast ich własnego */
let D3_NEXT=null;
const D3_SEND_K=['roll','cast','atk'];
const _snd83=send;send=function(a){if(a&&D3_SEND_K.includes(a.k)&&!a.dt&&(a.by==null||a.by===me))a=Object.assign({},a,{dt:d3Theme()});return _snd83.apply(this,[a].concat([].slice.call(arguments,1)))};
const _ap83=apply;apply=function(a){const p=D3_NEXT;D3_NEXT=a&&D3_THEMES.includes(a.dt)?a.dt:null;try{return _ap83.apply(this,arguments)}finally{D3_NEXT=p}};
const _dfx83=diceFx;
diceFx=function(dice,total,label,onDone){
  if(D3_ST!=='ok'||d3Mode()==='off'||!d3Fits(dice))return _dfx83.apply(this,arguments);
  if(dicePending){const pf=dicePending;dicePending=null;pf()}
  clearTimeout(diceT);cancelAnimationFrame(diceRaf);{const cv=$('#diceCv');if(cv)cv.style.display='none';const b=$('#diceFx');if(b){b.hidden=true;b.innerHTML=''}}
  const vals=dice.map(d=>d.v!=null?d.v:1+Math.floor(Math.random()*d.s));
  const tv=typeof total==='function'?total(vals):total;
  let done=false;const mine=()=>{try{D3.finish()}catch(e){}};
  const fin=()=>{if(done)return;done=true;if(dicePending===mine)dicePending=null;onDone&&onDone(vals)};
  dicePending=mine;
  const th=D3_NEXT;let p;try{p=D3.roll(dice.map((d,i)=>th?{s:d.s,v:vals[i],theme:th}:{s:d.s,v:vals[i]}),{label:label||'',total:tv==null?null:tv,from:'random',area:()=>{const st=$('#stage');return st?st.getBoundingClientRect():null},
    onImpact:(s,k)=>{try{clack(Math.max(.2,s),k==='wall'?'w':k==='die'?'d':'c')}catch(e){}}})}catch(e){p=Promise.reject(e)}
  p.then(fin,()=>{if(done)return;if(dicePending===mine)dicePending=null;done=true;_dfx83(dice.map((d,i)=>({s:d.s,v:vals[i]})),total,label,onDone)});
};
/* wczytanie w tle po starcie strony, żeby pierwszy rzut był już w 3D */
setTimeout(()=>{(window.requestIdleCallback||(f=>setTimeout(f,0)))(()=>d3Load())},1500);

/* ustawienia: tryb kości i ich wygląd (okno 🎚 Ustawienia) */
const _lo83=lookOpen;lookOpen=function(){_lo83.apply(this,arguments);const m=$('#lookBox');if(!m)return;
  const sel=(label,opts,val,fn,id)=>{const s=hE('select');s.id=id;opts.forEach(([v,t])=>s.append(new Option(t,v)));s.value=val;s.onchange=()=>fn(s.value);const l=hE('label',{className:'smRow'},hE('span',{textContent:label}),s);l.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px';return l};
  const rows=[hE('h4',{textContent:tr('d3H')}),
    sel(tr('d3Mode'),[['on',tr('d3On')],['off',tr('d3Off')]],d3Mode(),v=>{try{localStorage.setItem('gvDice3d',v)}catch(e){}if(v==='on')d3Load();else try{D3&&D3.finish()}catch(e){}},'d3ModeSel'),
    sel(tr('d3Theme'),D3_THEMES.map(v=>[v,tr('d3t_'+v.replace('-','_'))]),d3Theme(),v=>{try{localStorage.setItem('gvDiceTheme',v)}catch(e){}try{D3&&D3.setTheme(v)}catch(e){}},'d3ThemeSel')];
  if(D3_ST==='fail')rows.push(hE('div',{className:'smd',textContent:tr('d3Fail')}));
  const snd=[...m.querySelectorAll('h4')].find(h=>h.textContent===tr('lookSnd'));
  rows.forEach(r=>snd?m.insertBefore(r,snd):m.append(r))};
addI18n({d3H:'Dice',d3Mode:'Dice animation',d3On:'3D (physics)',d3Off:'2D (lighter)',d3Theme:'Dice look',d3Fail:'This device cannot show 3D dice, so 2D dice are used.',
  d3t_ivory:'Ivory',d3t_obsidian:'Obsidian',d3t_ruby:'Ruby',d3t_sapphire:'Sapphire',d3t_emerald:'Emerald',d3t_gold_metal:'Gold (metal)',d3t_bone:'Bone',d3t_marble:'Marble',d3t_galaxy:'Galaxy'},
 {d3H:'Kości',d3Mode:'Animacja kości',d3On:'3D (fizyka)',d3Off:'2D (lżejsze)',d3Theme:'Wygląd kości',d3Fail:'To urządzenie nie wyświetli kości 3D, więc używane są kości 2D.',
  d3t_ivory:'Kość słoniowa',d3t_obsidian:'Obsydian',d3t_ruby:'Rubin',d3t_sapphire:'Szafir',d3t_emerald:'Szmaragd',d3t_gold_metal:'Złoto (metal)',d3t_bone:'Kość',d3t_marble:'Marmur',d3t_galaxy:'Galaktyka'});
