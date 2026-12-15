
/* ================= m82: kreator map — styl „Malowany”: tekstury i rekwizyty z grafik projektu (art/map) ================= */
/* Tekstury: 512 px na 4 kratki, bezszwowe; przeskalowane raz na rozmiar kratki i próbkowane w pętli pikseli silnika (m30).
   Rekwizyty: wycięte sprite'y (128 px na kratkę), rysowane w miejscu obiektów zamiast kształtów; brak grafiki = dawny rysunek. */
let MG_ART=false,MG_GTYPE='';
const MGA={bases:['art/map/','https://omxed99.github.io/DnD-Mates/art/map/'],base:null,idx:null,tex:{},props:{},cache:new Map(),p:null,ok:false};
const mgArtReady=()=>MGA.ok;
function mgArtImg(u){return new Promise(ok=>{const i=new Image();i.decoding='async';if(/^https?:/.test(u)&&!u.startsWith(location.origin))i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=u})}
function mgArtLoad(){if(MGA.p)return MGA.p;MGA.p=(async()=>{
  for(const b of MGA.bases){try{const r=await fetch(b+'index.json',{cache:'force-cache'});if(r.ok){MGA.idx=await r.json();MGA.base=b;break}}catch(e){}}
  if(!MGA.idx)return false;const B=MGA.base;
  await Promise.all([...MGA.idx.tex.map(k=>mgArtImg(B+'tex/'+k+'.webp').then(i=>{if(i)MGA.tex[k]=i})),
    ...Object.keys(MGA.idx.props).map(k=>mgArtImg(B+'props/'+k+'.webp').then(i=>{if(i)MGA.props[k]=i}))]);
  MGA.ok=Object.keys(MGA.tex).length>0;return MGA.ok})();return MGA.p}
/* materiał kreatora → tekstura (zależnie od typu mapy) */
const MGA_CITY=new Set(['city','ruins','graveyard','arena','building','tavern','temple','dungeon']);
function mgArtMat(m){if(m==='road')return MGA_CITY.has(MG_GTYPE)?'cobble':'road';if(m==='dirt'&&MG_GTYPE==='cave')return'cave';if(m==='field')return null;return m}
function mgArtTex(m,g){const k=mgArtMat(m);if(!k)return null;const img=MGA.tex[k];if(!img)return null;const s=Math.max(4,Math.round(4*g)),key=k+'|'+s;let T=MGA.cache.get(key);
  if(!T){const c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(img,0,0,s,s);
    T={s,d:x.getImageData(0,0,s,s).data};if(MGA.cache.size>80)MGA.cache.clear();MGA.cache.set(key,T)}return T}
/* typ obiektu → warianty grafik [klucz, rozmiar w kratkach, obrót: 0 brak | 4 co 90° | 1 dowolny]; osobne warianty dla biomów */
const MGA_OBJ={
  table:[['table-round',.95,1],['table-square',.95,4],['table-candle',.9,4]],chair:[['chair',.62,4],['bar-stool',.55,1],['stool',.55,1]],
  barrel:[['barrel',.8,1],['water-barrel',.8,1],['barrel-ship',.82,4]],crate:[['crate',.82,4],['crate-supplies',.85,4],['crates',.9,4],['crate-bottles',.85,4]],
  pillar:[['pillar-base',.95,1],['pillar-stump',.9,1]],statue:[['statue',1.25,0],['angel-statue',1,0]],bed:[['bed',1,0]],shelf:[['bookshelf',.95,0],['wardrobe',.95,0],['drawers',.9,0]],
  altar:[['altar',1,0]],stalagmite:[['stalagmite',.95,1],['stalagmites',1,1],['stalagmite-broken',.9,1]],boulder:[['boulder',1.2,1],['boulder-moss',.95,1]],
  tree:[['oak',2.2,1],['birch',1.8,1]],pine:[['pine',1.8,1]],deadtree:[['deadtree',1.7,1]],palm:[['palm',1.9,1]],bush:[['bush',.9,1],['bush-flower',.9,1],['fern',.85,1]],
  tent:[['tent',1.45,4],['tent-small',1.1,4]],campfire:[['campfire',.95,1]],torch:[['torch-stand',.6,1]],brazier:[['brazier',.8,1]],lantern:[['lantern',.55,1]],
  grave:[['headstone',.7,0],['headstone-cracked',.7,0],['grave-cross',.75,0],['grave-wood',.7,0]],opengrave:[['open-grave',.95,0]],cart:[['wagon',1.7,4],['handcart',.95,4]],
  well:[['well',1.15,1],['well-old',.95,1]],fountain:[['fountain',1.35,1]],sarcophagus:[['sarcophagus',1,4]],chest:[['chest',.75,4],['chest-open',.75,4]],
  rug:[['rug',1,4],['rug-ornate',1,4]],stall:[['stall',1.05,0]],mast:[['mast',1,1]],rocks:[['rocks',.85,1],['rocks-loose',.85,1]],stairs:[['stairs',1,0]],
  anvil:[['anvil',.7,4]],hay:[['hay',.85,4]],log:[['log',1,1]],mushroom:[['mushrooms-glow',.75,1],['giant-mushrooms',.85,1]],crystal:[['crystal-blue',.8,1],['crystal-purple',.8,1]],
  bones:[['bones',.8,1],['bones-small',.75,1]],fireplace:[['fireplace',1,0]],woodpile:[['woodpile',.85,4],['woodpile-camp',.85,4]],throne:[['throne',.95,0]],bench:[['bench',.95,4]],
  rack:[['rack-swords',.9,4],['rack-spears',.9,4]],cauldron:[['cauldron',.8,1]],bookpile:[['bookpile',.7,1]],rubblepile:[['rubble',.85,1]],cage:[['cage',.9,4]],
  banner:[['banner',.8,0],['banner-pole',.8,0]],candles:[['candles',.6,1]],pew:[['pew',1,0]]};
const MGA_BIOME={winter:{tree:[['pine-snow',1.8,1]],pine:[['pine-snow',1.8,1]],bush:[['bush-snow',.9,1]],rocks:[['rock-snow',.9,1]],boulder:[['rock-snow',1.1,1]],crate:[['crate-snow',.85,4]],
    barrel:[['barrel-frozen',.8,1]],campfire:[['campfire-frozen',.95,1]],tent:[['tent-snow',1.2,4]],woodpile:[['firewood-snow',.85,4]],log:[['stump-snow',.8,1]]},
  desert:{bush:[['dry-bush',.85,1],['succulent',.75,1]],rocks:[['sandstone',.85,1]],boulder:[['sandstone',1.1,1]],pillar:[['pillar-sandstone',.9,1]],bones:[['bones-sand',.85,1],['beast-skull',1.4,1]],
    tent:[['tent-desert',1.3,4]],well:[['well-dry',.95,1]],rug:[['trade-rug',1,4]],barrel:[['amphora',.7,1],['pots',.8,1]],statue:[['obelisk',1,0]]},
  cave:{rocks:[['rocks-loose',.85,1],['rock-damp',.85,1]],boulder:[['rock-pillar',1,1]],crystal:[['crystal-blue',.8,1],['crystal-purple',.8,1],['crystal-big',1.3,1]],bones:[['bones-cave',.85,1]]},
  graveyard:{deadtree:[['deadtree',1.7,1]],bush:[['deadbush',.85,1]],lantern:[['lantern-post',.6,1]],bones:[['bones-small',.75,1]],statue:[['angel-statue',1,0]]},
  ship:{barrel:[['barrel-ship',.82,4]],crate:[['crates',.9,4],['cargo-net',.9,4]],lantern:[['lantern-hook',.6,1]],rocks:[['rope-coil',.75,1]]},
  arena:{pillar:[['pillar-stump',.9,1],['pillar-ivy',.9,1]],statue:[['statue-broken',1,1]],rack:[['rack-swords',.9,4]]},
  ruins:{pillar:[['pillar-ivy',.9,1],['pillar-stump',.9,1]],statue:[['statue-broken',1,1],['statue-head',.9,1]],rubblepile:[['rubble',.85,1],['wall-corner',.95,4],['arch-piece',.95,1]]},
  temple:{candles:[['candles',.6,1],['candelabra',.65,1]],rug:[['rug-ornate',1,4]]},swamp:{bush:[['bramble',.9,1],['fern',.85,1]],rocks:[['boulder-moss',.85,1]]},
  outdoor:{bush:[['bush',.9,1],['bush-flower',.9,1],['fern',.85,1],['bramble',.85,1]]}};
const mgaH=(x,y,k)=>{let h=(x*374761393+y*668265263+k*1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
function mgArtObj(c,o,g){const B=(MGA_BIOME[MG_GTYPE]||{})[o.t],L=B||MGA_OBJ[o.t];if(!L)return false;const opts=L.filter(v=>MGA.props[v[0]]);if(!opts.length)return false;
  const [k,sz,rot]=opts[Math.floor(mgaH(o.x,o.y,3)*opts.length)],img=MGA.props[k],X=o.x*g+g/2,Y=o.y*g+g/2,box=sz*g*(1+(mgaH(o.x,o.y,5)-.5)*(rot===1?.12:0)),sc=box/Math.max(img.width,img.height);
  c.save();c.translate(X,Y);if(rot===1)c.rotate(mgaH(o.x,o.y,7)*Math.PI*2);else if(rot===4)c.rotate(Math.floor(mgaH(o.x,o.y,7)*4)*Math.PI/2);
  c.imageSmoothingQuality='high';c.drawImage(img,-img.width*sc/2,-img.height*sc/2,img.width*sc,img.height*sc);c.restore();return true}
/* kreator: przy stylu „Malowany” najpierw wczytaj grafiki (podgląd odświeży się sam), przed wstawieniem na stół poczekaj na nie */
{const _mr=mgRender;mgRender=function(G,g,style){if(style==='art'&&!MGA.ok)mgArtLoad().then(ok=>{if(ok&&$('#mgBox'))try{mgDraw()}catch(e){}});return _mr.apply(this,arguments)}}
{const _ma=mgApply;mgApply=async function(){if(MGS.style==='art')await mgArtLoad();return _ma.apply(this,arguments)}}
