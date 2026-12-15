/* ---------- Muzyka i klimat: wspólny odtwarzacz (YouTube zsynchronizowany, Spotify wspólnie przełączany) + generowane tło dźwiękowe ---------- */
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},LSset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let mpVol=LS('mpVol',{m:25,a:30,mute:false}),mKey='',ytP=null,ytReady=false,ytApiP=null,mFade=1,mBlocked=false,mLastIdx=-1,mLastVid='';
const AMB_LAYERS=['rain','wind','fire','stream','cave','storm'];
const AMB_PRESETS=[['scStorm',{storm:80,wind:55}],['scCamp',{fire:80,wind:20}],['scCave',{cave:85}],['scForest',{wind:35,stream:45}],['scRain',{rain:70}],['scCalm',{}]];
function parseMusicUrl(u){
  u=String(u||'').trim();let m;
  if((m=/^spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]+)/.exec(u)))return{src:'sp',type:m[1],id:m[2]};
  if((m=/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/.exec(u)))return{src:'sp',type:m[1],id:m[2]};
  let url;try{url=new URL(u)}catch(e){return null}
  const h=url.hostname.replace(/^www\.|^m\.|^music\./,'');if(!/^(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(h))return null;
  let v=null;const list=url.searchParams.get('list');
  if(h==='youtu.be')v=url.pathname.slice(1).split('/')[0];
  else if(url.pathname==='/watch')v=url.searchParams.get('v');
  else if((m=/^\/(?:embed|shorts|live)\/([\w-]{6,})/.exec(url.pathname)))v=m[1]==='videoseries'?null:m[1];
  if(v&&!/^[\w-]{6,20}$/.test(v))v=null;if(!v&&!(list&&/^[\w-]{10,64}$/.test(list)))return null;
  const ts=url.searchParams.get('t')||url.searchParams.get('start');
  return{src:'yt',v,list:list&&/^[\w-]{10,64}$/.test(list)?list:null,start:ts?(parseInt(ts)||0):0};
}
const mTarget=m=>Math.max(0,m.playing?m.t+(Date.now()-m.at)/1000:m.t);
function loadYtApi(){
  if(window.YT&&YT.Player)return Promise.resolve();
  if(ytApiP)return ytApiP;
  ytApiP=new Promise((res,rej)=>{const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{if(prev)try{prev()}catch(e){}res()};
    const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{ytApiP=null;rej(new Error('yt'))};document.head.append(s)});
  return ytApiP;
}
function ytVolApply(){if(ytReady&&ytP&&ytP.setVolume)try{ytP.setVolume(mpVol.mute?0:Math.round(mpVol.m*mFade))}catch(e){}}
function mFadeTo(to,ms){return new Promise(r=>{const from=mFade,t0=performance.now();const st=()=>{const k=Math.min(1,(performance.now()-t0)/ms);mFade=from+(to-from)*k;ytVolApply();if(k<1)setTimeout(st,50);else r()};st()})}
function mNote(txt){const n=$('#mpNote');if(n)n.textContent=txt||''}
function mLoad(m){
  const yt=$('#mpYt'),sp=$('#mpSp');ytReady=false;try{ytP&&ytP.destroy&&ytP.destroy()}catch(e){}ytP=null;yt.innerHTML='';sp.innerHTML='';mNote('');mLastIdx=-1;mLastVid='';
  $('#mpPlayer').dataset.src=m&&m.src||'';
  if(!m||!m.src){mpInfo();return}
  if(m.src==='sp'){
    const f=document.createElement('iframe');f.src=`https://open.spotify.com/embed/${m.type}/${m.id}?utm_source=generator&theme=0`;
    f.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';f.loading='lazy';f.height=m.type==='track'||m.type==='episode'?152:352;f.width='100%';f.style.border='0';f.style.borderRadius='12px';
    sp.append(f);mNote(tr('mpSpNote'));mpInfo();return}
  if(location.protocol==='file:')mNote(tr('mpFile'));
  const o=/^https?:/.test(location.protocol)?'&origin='+encodeURIComponent(location.origin):'',st=Math.floor(mTarget(m));
  const f=document.createElement('iframe');
  f.src=(m.v?`https://www.youtube.com/embed/${m.v}?`+(m.list?`list=${m.list}&`:''):`https://www.youtube.com/embed/videoseries?list=${m.list}&`)+`enablejsapi=1&playsinline=1&rel=0&start=${st}${o}`;
  f.allow='autoplay; encrypted-media; picture-in-picture';f.referrerPolicy='strict-origin-when-cross-origin';f.width=256;f.height=200;f.style.border='0';f.id='mpYtF';
  yt.append(f);mFade=0;
  loadYtApi().then(()=>{if($('#mpYtF')!==f)return;
    ytP=new YT.Player(f,{events:{
      onReady:()=>{ytReady=true;ytVolApply();try{ytP.setLoop(!!(S.music&&S.music.loop))}catch(e){}mApplyYt(S.music,true);mFadeTo(1,1200);mpInfo()},
      onStateChange:ytState,
      onError:e=>mNote(tr('ytErr',e.data,tr({2:'ytE2',5:'ytE5',100:'ytE100',101:'ytE101',150:'ytE101',153:'ytE153'}[e.data]||'ytE2')))}})
  }).catch(()=>mNote(tr('ytNoApi')));
  mpInfo();
}
function mApplyYt(m,force){
  if(!m||m.src!=='yt'||!ytReady||!ytP)return;
  try{
    if(m.list&&m.idx!=null&&ytP.getPlaylistIndex&&ytP.getPlaylistIndex()!==m.idx&&m.idx>=0){ytP.playVideoAt(m.idx);setTimeout(()=>mApplyYt(S.music),900);return}
    if(!isHost||force){const tg=mTarget(m),cur=ytP.getCurrentTime()||0;if(Math.abs(cur-tg)>2.5)ytP.seekTo(tg,true)}
    const st=ytP.getPlayerState();
    if(m.playing&&st!==1&&st!==3)ytP.playVideo();
    if(!m.playing&&(st===1||st===3))ytP.pauseVideo();
    if(m.playing)setTimeout(mCheckBlocked,1800);else mSetBlocked(false);
  }catch(e){}
}
function mCheckBlocked(){if(!S.music||!S.music.playing||S.music.src!=='yt'||!ytReady)return mSetBlocked(false);let st=-1;try{st=ytP.getPlayerState()}catch(e){}mSetBlocked(st!==1&&st!==3)}
function mSetBlocked(b){mBlocked=b;$('#mpUnlock').hidden=!b&&!(AC&&AC.state==='suspended'&&ambActive());$('#bMusic').classList.toggle('pulse',!$('#mpUnlock').hidden)}
function ytState(e){
  mpInfo();
  if(e.data===1){mSetBlocked(false);const idx=ytP.getPlaylistIndex?ytP.getPlaylistIndex():-1,vid=(ytP.getVideoData()||{}).video_id||'';
    if(isHost&&S.music&&S.music.src==='yt'&&S.music.list&&idx>=0&&idx!==S.music.idx)mSend({idx,playing:true,t:ytP.getCurrentTime()||0});
    mLastIdx=idx;mLastVid=vid}
  if(e.data===0&&isHost&&S.music&&S.music.loop&&!S.music.list){ytP.seekTo(0,true);ytP.playVideo();mSend({t:0,playing:true})}
}
function mSend(patch){if(!isHost)return;const m=Object.assign({},S.music||{},patch);if(patch.t==null&&ytReady&&m.src==='yt')try{m.t=ytP.getCurrentTime()||0}catch(e){}m.at=Date.now();m.rev=((S.music&&S.music.rev)||0)+1;send({k:'music',m})}
function musicSync(){
  const m=S.music,key=m&&m.src?(m.src==='yt'?'yt:'+(m.list||m.v):'sp:'+m.type+':'+m.id):'';
  if(key!==mKey){mKey=key;if(ytReady&&key&&key.startsWith('yt')&&(mpVol.m*mFade)>0){const keep=m;mFadeTo(0,700).then(()=>{if(S.music===keep)mLoad(keep)})}else mLoad(m);return}
  if(m&&m.src==='yt'){try{ytP&&ytP.setLoop&&ytP.setLoop(!!m.loop)}catch(e){}mApplyYt(m)}
  mpInfo();
}
/* host: co 15 s przypomina pozycję utworu (wyrównuje opóźnienia i reklamy) */
setInterval(()=>{if(isHost&&S.music&&S.music.src==='yt'&&S.music.playing&&ytReady)try{const t=ytP.getCurrentTime();if(Math.abs(t-mTarget(S.music))>1.5||Date.now()-S.music.at>60000)mSend({t})}catch(e){}},15000);
function mpInfo(){
  const m=S.music,now=$('#mpNow');if(!now)return;
  let title='';if(m&&m.src==='yt'&&ytReady)try{title=(ytP.getVideoData()||{}).title||''}catch(e){}
  now.textContent=!m||!m.src?tr('mpNothing'):m.src==='sp'?`Spotify · ${m.type}`:`${m.playing?'▶':'⏸'} ${title||'YouTube'}`;
  $('#mpPlay').textContent=m&&m.playing?'⏸':'▶';$('#mpLoop').checked=!!(m&&m.loop);
  $('#mpYtCtl').hidden=!(m&&m.src==='yt');
  $('#bMusic').classList.toggle('on',!!(m&&m.src)||ambActive());
}
setInterval(()=>{const r=$('#mpSeek');if(!r||!ytReady||!S.music||S.music.src!=='yt'||document.activeElement===r)return;try{const d=ytP.getDuration()||0,c=ytP.getCurrentTime()||0;r.max=Math.max(1,Math.floor(d));r.value=Math.floor(c);$('#mpTime').textContent=`${fmtT(c)} / ${fmtT(d)}`}catch(e){}},1000);
const fmtT=s=>{s=Math.floor(s||0);return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
