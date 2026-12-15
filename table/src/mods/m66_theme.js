/* ================= m66: wygląd — motywy (ciemny, jasny, z drewnianą ramą, klasyczny), okno ustawień wyglądu ================= */
/*NOTHEME*/
const THEMES=['dark','light','wood-dark','wood-light','classic'];
{const st=document.createElement('style');st.id='themeCss';st.textContent=`
body.th-wd{--bg:#080605;--panel:#2a1d14;--panel2:#33241a;--line:#5a412d;--text:#f5efe6;--mute:#c2af98;--acc:#e3ac62;--gold:#e9bb62;--gridLine:rgba(255,232,196,.10);--woodTone:#1e140d;--btn:#3b2a1e;--btnLine:#6a4c33;--msg:#2e2016;
  --wood:url(WOOD_DARK_URI);/*PALETTE_WD*/}
body.th-wl{--bg:#ffffff;--panel:#f1e6d2;--panel2:#eadcc3;--line:#bfa27c;--text:#140e08;--mute:#4f3d2b;--acc:#8a5423;--gold:#8f5f16;--gridLine:rgba(70,45,20,.18);--woodTone:#e2c89f;--btn:#fffaf2;--btnLine:#b9986c;--msg:#fffaf2;
  --wood:url(WOOD_LIGHT_URI);/*PALETTE_WL*/}
body:is(.th-wd,.th-wl){background:var(--bg)}
body.th-wd #map{background-color:#0d0a08}
body.th-wl #map{background-color:#fbf8f2}
/* okna i panele: pełny kolor (czytelnie) */
body:is(.th-wd,.th-wl) :is(header,aside,#hud,.hbCard,.rxBox,.hmPanel,#diceWin,#castBar,#cbPanel,#musicPanel,#rulesBox,#plBox,#pdfMenu,#tools,#lookBox,#start>div){background-color:var(--panel)!important;background-image:none!important}
body:is(.th-wd,.th-wl) :is(#hud,#castBar,.hbCard,.rxBox,.hmPanel,#diceWin,#lookBox){border:1px solid var(--line)!important}
body:is(.th-wd,.th-wl) header{border-bottom:1px solid var(--line)}
body:is(.th-wd,.th-wl) aside{border-left:1px solid var(--line)}
/* rama z drewna: tylko pasek górny, panel czatu i tło ekranu startowego */
html body.th-wood.th-wood :is(header,#_x){background-color:var(--woodTone)!important;background-image:linear-gradient(180deg,rgba(255,255,255,.05),rgba(0,0,0,.12)),var(--wood)!important;background-size:auto,1024px 512px!important}
/* czat bez drewna — tylko drewniana listwa jako rama między mapą a czatem i pod paskiem */
html body.th-wood.th-wood aside{border-left:0!important;padding-left:12px;position:relative}
html body.th-wood.th-wood aside::before{content:'';position:absolute;left:0;top:0;bottom:0;width:10px;background:var(--wood) 0 0/1024px 512px;box-shadow:inset -1px 0 0 #0006,inset 1px 0 0 #fff2,2px 0 6px #0004;z-index:2;pointer-events:none}
html body.th-wood.th-wood header{border-bottom:0!important;box-shadow:0 3px 8px #0005;position:relative;z-index:5}
body.th-wood header :is(#status,#hTitle){text-shadow:0 1px 2px var(--bg)}
body.th-wood.th-wl header #status{color:#2a1c10;font-weight:600}
/* kontrolki */
body:is(.th-wd,.th-wl) :is(button,.btn,select,input,textarea){background-color:var(--btn);border-color:var(--btnLine);color:var(--text);background-image:none}
body:is(.th-wd,.th-wl) :is(button,.btn):hover{border-color:var(--acc);filter:brightness(1.06)}
body:is(.th-wd,.th-wl) .m{background:var(--msg);border:1px solid var(--line)}
body:is(.th-wd,.th-wl) .m.sys{background:none;border:0}
body:is(.th-wd,.th-wl) :is(#status,.smd){color:var(--mute)}
body.th-wl small{color:#4a3826}
body.th-wl .tok small{color:#140e08;text-shadow:0 1px 2px #fff,0 0 3px #fff}
body.th-wl :is(h1,#hTitle){color:#22160b}
body:is(.th-wd,.th-wl) #bTray{background:var(--panel);border:2px solid var(--gold)}
body:is(.th-wd,.th-wl) .hbModal{background:#0007}
body.th-wl ::placeholder{color:#7d6852}
body.th-wl #tools button img{filter:brightness(.35) sepia(.4)}
body:is(.th-wd,.th-wl) #tools button{background:var(--btn);border:1px solid var(--btnLine)}
body:is(.th-wd,.th-wl) #tools button.on{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold) inset}
body:is(.th-wd,.th-wl) :is(.rulesRow,.plRow,#hudMore,.dmSec,.pgCard,.rpBtn,.bkStat,.lkOpt){background-color:var(--panel2)}
body:is(.th-wd,.th-wl) .rxBox{border-color:var(--gold)!important}
body:is(.th-wd,.th-wl) :is(.rxBox>b,.fpHead b){color:var(--gold)}
body.th-wl #start>div :is(div,p,small,span,a):not(button *){color:#2e2014}
body.th-wd #start{background:radial-gradient(ellipse at center,#1c130c 0%,#060403 75%)}
body.th-wl #start{background:radial-gradient(ellipse at center,#ffffff 0%,#f1ebe1 80%)}
body.th-wood.th-wd #start{background:linear-gradient(#000a,#000d),var(--wood) 0 0/1024px 512px}
body.th-wood.th-wl #start{background:linear-gradient(#fff8,#fffb),var(--wood) 0 0/1024px 512px}
body:is(.th-wd,.th-wl) #start>div{box-shadow:0 20px 60px #0007;border:1px solid var(--line)}
.stLogo{display:block;width:230px;height:230px;margin:-130px auto -40px;filter:drop-shadow(0 6px 12px #0007)}
body.th-wd .stLogo,body.th-wd .hLogo{filter:drop-shadow(0 0 1.5px #ffffff55) drop-shadow(0 4px 10px #000a)}
#start h1{text-align:center;letter-spacing:.5px}
.hLogo{width:40px;height:40px;vertical-align:-12px;margin:-6px 4px -6px -4px;filter:drop-shadow(0 1px 2px #0006)}
/* okno Wygląd */
#lookBox{position:fixed;right:16px;top:64px;z-index:9500;width:min(440px,94vw);max-height:84vh;overflow:auto;background:var(--panel,#1b2030);color:var(--text);border:1px solid var(--line);border-radius:12px;padding:12px 14px;box-shadow:0 14px 40px #0009;display:flex;flex-direction:column;gap:8px}
#lookBox h4{margin:6px 0 2px;color:var(--gold)}
.lkGrid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.lkOpt{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:3px;padding:8px 9px;border-radius:9px;white-space:normal}
.lkOpt.on{outline:2px solid var(--gold);outline-offset:-1px}
.lkOpt small{opacity:.85;font-size:11.5px;line-height:1.3}
.lkSw{width:100%;height:26px;border-radius:6px;border:1px solid #0003}
body.fs-s{font-size:13px}body.fs-l{font-size:17px}
`;document.head.append(st)}
const LOOK_SW={dark:'linear-gradient(90deg,#080605 0 30%,#2a1d14 30% 70%,#f5efe6 70%)',light:'linear-gradient(90deg,#fff 0 30%,#f1e6d2 30% 70%,#140e08 70%)',
  'wood-dark':'url(WOOD_DARK_URI) 0 0/400px 200px','wood-light':'url(WOOD_LIGHT_URI) 0 0/400px 200px',classic:'linear-gradient(90deg,#12161f 0 30%,#1b2030 30% 70%,#8ea2ff 70%)'};
function lookGet(){let o={};try{o=JSON.parse(localStorage.getItem('gvLook')||'{}')||{}}catch(e){}
  if(!THEMES.includes(o.theme))o.theme='dark';if(!['s','m','l'].includes(o.fs))o.fs='m';return o}
function lookPut(p){const o=Object.assign(lookGet(),p);try{localStorage.setItem('gvLook',JSON.stringify(o))}catch(e){}return o}
const themeGet=()=>lookGet().theme;
function themeSet(v){if(!THEMES.includes(v))v='dark';const B=document.body.classList,dk=v==='dark'||v==='wood-dark',lt=v==='light'||v==='wood-light';
  B.toggle('th-wd',dk);B.toggle('th-wl',lt);B.toggle('th-wood',v.startsWith('wood'));lookPut({theme:v});
  let m=document.querySelector('meta[name=theme-color]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.append(m)}
  m.content=lt?'#f1e6d2':dk?'#2a1d14':'#1b2030';try{render()}catch(e){}}
function fsSet(v){document.body.classList.toggle('fs-s',v==='s');document.body.classList.toggle('fs-l',v==='l');lookPut({fs:v})}
themeSet(themeGet());fsSet(lookGet().fs);
/* okno ustawień wyglądu (każdy gracz osobno, zapamiętywane w tej przeglądarce) */
function lookOpen(){let m=$('#lookBox');if(m){m.remove();return}const L=lookGet();
  m=hE('div',{id:'lookBox'});const head=hE('div',{className:'fpHead'},hE('b',{textContent:'🎚 '+tr('lookH')}),hE('button',{className:'x',textContent:'×'}));head.querySelector('.x').onclick=()=>m.remove();
  m.append(head,hE('div',{className:'smd',textContent:tr('lookHint')}),hE('h4',{textContent:tr('lookTheme')}));
  const g=hE('div',{className:'lkGrid'});THEMES.forEach(v=>{const sw=hE('span',{className:'lkSw'});sw.style.background=LOOK_SW[v];
    const b=hE('button',{className:'lkOpt'+(v===L.theme?' on':'')},sw,hE('b',{textContent:tr('th_'+v)}),hE('small',{textContent:tr('thd_'+v)}));b.dataset.th=v;
    b.onclick=()=>{themeSet(v);m.remove();lookOpen()};g.append(b)});m.append(g);
  const sel=(label,opts,val,fn)=>{const s=hE('select');opts.forEach(([v,t])=>s.append(new Option(t,v)));s.value=val;s.onchange=()=>fn(s.value);const l=hE('label',{className:'smRow'},hE('span',{textContent:label}),s);l.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px';return l};
  m.append(hE('h4',{textContent:tr('lookMore')}),
    sel(tr('icT'),IC_MODES.map(v=>[v,tr('ic_'+v)]),icMode(),v=>{try{localStorage.setItem('gvIcons',v)}catch(e){}location.reload()}),
    sel(tr('lookFs'),[['s',tr('fs_s')],['m',tr('fs_m')],['l',tr('fs_l')]],L.fs,fsSet));
  const an=$('#animSel');if(an)m.append(sel(tr('lookAnim'),[...an.options].map(o=>[o.value,o.text]),an.value,v=>{an.value=v;an.dispatchEvent(new Event('change',{bubbles:true}))}));
  const ls=document.querySelector('#hdrTop .langSel');if(ls)m.append(sel(tr('lookLang'),[...ls.options].map(o=>[o.value,o.text]),ls.value,v=>{ls.value=v;ls.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(()=>{$('#lookBox')&&$('#lookBox').remove();lookOpen()},120)}));
  m.append(hE('h4',{textContent:tr('lookSnd')}),volRow(tr('volMusic'),mpVol.m,v=>mpVolSet('m',v)),volRow(tr('volAmb'),mpVol.a,v=>mpVolSet('a',v)),volRow(tr('volSfx'),sfxVolGet(),sfxVolSet));
  document.body.append(m)}
function lookUi(){if($('#bLook'))return;const a=$('#animSel');if(!a)return;
  const b=hE('button',{id:'bLook',title:tr('lookH'),textContent:'🎚 '+tr('lookB')});b.onclick=lookOpen;a.before(b);a.style.display='none';
  ['#bSnd','#hdrTop .langSel'].forEach(q=>{const e=$(q)||document.querySelector(q);if(e)e.style.display='none'})}
addI18n({lookLang:'Language',lookSnd:'Sound',volMusic:'Music',volAmb:'Ambience',volSfx:'Dice and effects',lookB:'Settings',lookH:'Settings',lookHint:'Only for you, remembered in this browser — every player sets their own look and volume.',lookTheme:'Theme',lookMore:'More',lookFs:'Text size',lookAnim:'Animations',fs_s:'Small',fs_m:'Normal',fs_l:'Large',
  th_dark:'Dark',th_light:'Light',['th_wood-dark']:'Dark with wood',['th_wood-light']:'Light with wood',th_classic:'Classic',
  thd_dark:'Black background, brown windows, light text.',thd_light:'White background, beige windows, dark text.',['thd_wood-dark']:'Like Dark, with a dark walnut wood frame around the table.',['thd_wood-light']:'Like Light, with a light oak wood frame around the table.',thd_classic:'The original navy look.'},
 {lookLang:'Język',lookSnd:'Dźwięk',volMusic:'Muzyka',volAmb:'Ambient',volSfx:'Kości i efekty',lookB:'Ustawienia',lookH:'Ustawienia',lookHint:'Tylko dla Ciebie, zapamiętane w tej przeglądarce — każdy gracz sam ustawia wygląd i głośność.',lookTheme:'Motyw',lookMore:'Więcej',lookFs:'Wielkość tekstu',lookAnim:'Animacje',fs_s:'Mały',fs_m:'Normalny',fs_l:'Duży',
  th_dark:'Ciemny',th_light:'Jasny',['th_wood-dark']:'Ciemny z drewnem',['th_wood-light']:'Jasny z drewnem',th_classic:'Klasyczny',
  thd_dark:'Czarne tło, brązowe okna, jasny tekst.',thd_light:'Białe tło, beżowe okna, ciemny tekst.',['thd_wood-dark']:'Jak Ciemny, z ramą z ciemnego orzecha wokół stołu.',['thd_wood-light']:'Jak Jasny, z ramą z jasnego dębu wokół stołu.',thd_classic:'Pierwotny granatowy wygląd.'});
lookUi();setTimeout(lookUi,600);
/* ---------- dźwięk: efekty przez wspólny węzeł głośności; muzyka/ambient przez istniejące suwaki odtwarzacza ---------- */
const sfxVolGet=()=>{try{const v=localStorage.getItem('gvSfx');return v==null?40:Math.max(0,Math.min(100,+v||0))}catch(e){return 40}};
function sfxVolNode(){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(!AC.__vg){const real=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'destination').get.call(AC);
  const g=AC.createGain();g.connect(real);Object.defineProperty(AC,'destination',{value:g,configurable:true});AC.__vg=g}AC.__vg.gain.value=sfxVolGet()/100}catch(e){}}
{const _c66=clack;clack=function(){sfxVolNode();return _c66.apply(this,arguments)};const _s66=sfx;sfx=function(){sfxVolNode();return _s66.apply(this,arguments)}}
function sfxVolSet(v){try{localStorage.setItem('gvSfx',String(v));localStorage.setItem('snd',v>0?'1':'0')}catch(e){}sndOn=v>0;sfxVolNode()}
/* jednorazowo ścisz zbyt głośne stare ustawienia */
try{if(!localStorage.getItem('gvVol2')){localStorage.setItem('gvVol2','1');mpVol.m=Math.min(mpVol.m,25);mpVol.a=Math.min(mpVol.a,30);LSset('mpVol',mpVol)}}catch(e){}
const SPK=w=>`<svg viewBox="0 0 24 24" class="lic" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/>${w?'<path d="M14.5 9.5a3.5 3.5 0 0 1 0 5"/><path d="M17.2 7a7 7 0 0 1 0 10"/><path d="M19.9 4.5a10.5 10.5 0 0 1 0 15"/>':'<line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>'}</svg>`;
function volRow(label,val,fn){const r=hE('div',{className:'lkVol'});r.innerHTML=`<span class="lkVl"></span><button class="lkV0" title="0%">${SPK(0)}</button><input type="range" min="0" max="100" step="1"><button class="lkV1" title="100%">${SPK(1)}</button><b class="lkVn"></b>`;
  r.querySelector('.lkVl').textContent=label;const i=r.querySelector('input'),n=r.querySelector('.lkVn'),set=v=>{v=Math.max(0,Math.min(100,Math.round(v)));i.value=v;n.textContent=v+'%';fn(v)};
  i.value=val;n.textContent=val+'%';i.oninput=()=>set(+i.value);r.querySelector('.lkV0').onclick=()=>set(0);r.querySelector('.lkV1').onclick=()=>set(100);return r}
function mpVolSet(k,v){const r=$(k==='m'?'#mpVolM':'#mpVolA');if(r){r.value=v;r.dispatchEvent(new Event('input'))}else{mpVol[k]=v;LSset('mpVol',mpVol);try{ytVolApply();ambSync()}catch(e){}}}
{const st=document.createElement('style');st.textContent=`.lkVol{display:grid;grid-template-columns:112px auto 1fr auto 42px;align-items:center;gap:6px}.lkVol button{padding:3px 6px;line-height:0}.lkVol .lic{margin:0;width:18px;height:18px}
.lkVol input{width:100%;accent-color:var(--gold)}.lkVn{text-align:right;font-variant-numeric:tabular-nums}.lkVl{font-size:13px}`;document.head.append(st)}
/*/NOTHEME*/
