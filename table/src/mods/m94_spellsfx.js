/* ================= m94: dźwięki czarów z plików (rzucenie → lot → trafienie), zgrane z animacjami, z panoramą ================= */
/* pliki: sfx/spell/<nazwa>.mp3 — można je podmienić lepszymi nagraniami pod tymi samymi nazwami */
const SPS_FILES=['cast_fire','cast_frost','cast_storm','cast_arcane','cast_light','cast_life','cast_decay','cast_nature','cast_force',
  'whoosh_fire','whoosh_ice','whoosh_arcane','whoosh_dark','beam','zap',
  'hit_fire','boom_fire','roar_fire','column_fire','hit_ice','blast_cold','hail','strike_lightning','boom_thunder','shatter','zap_touch',
  'hit_force','ward','blink','dispel','psychic','hit_radiant','pillar_light','bless','heal','heal_big','hit_necrotic','drain','doom',
  'hit_acid','gas','vines','web','gust','quake','blades','gravity','detect','buff'];
const SPS={buf:{},loading:null,muteUntil:0,base:(()=>{try{return new URL('./sfx/spell/',location.href).href}catch(e){return 'sfx/spell/'}})()};
/* rodzina → dźwięk rzucenia; typ obrażeń → rodzina */
const SPS_FAM_CAST={fire:'cast_fire',frost:'cast_frost',storm:'cast_storm',arcane:'cast_arcane',light:'cast_light',life:'cast_life',decay:'cast_decay',nature:'cast_nature',force:'cast_force'};
const SPS_TYPE_FAM={fire:'fire',cold:'frost',lightning:'storm',thunder:'storm',force:'arcane',radiant:'light',healing:'life',temphp:'life',necrotic:'decay',psychic:'arcane',acid:'nature',poison:'nature',bludgeoning:'force',piercing:'force',slashing:'force'};
const SPS_SCHOOL_FAM={abjuration:'arcane',conjuration:'arcane',divination:'arcane',enchantment:'light',evocation:'arcane',illusion:'arcane',necromancy:'decay',transmutation:'nature'};
/* czary z własnym zestawem: c = rzucenie, v = lot, h = trafienie (null = brak warstwy) */
const SPS_MAP={
  'Fire Bolt':{v:'whoosh_fire',h:'hit_fire'},'Produce Flame':{v:'whoosh_fire',h:'hit_fire'},'Burning Hands':{h:'roar_fire'},'Scorching Ray':{v:'whoosh_fire',h:'hit_fire'},
  'Flaming Sphere':{h:'roar_fire'},'Fireball':{v:'whoosh_fire',h:'boom_fire'},'Wall of Fire':{h:'roar_fire'},'Flame Strike':{h:'column_fire'},'Fire Storm':{h:'boom_fire'},
  'Incendiary Cloud':{h:'roar_fire'},'Meteor Swarm':{h:'boom_fire'},'Flame Blade':{h:'roar_fire'},'Continual Flame':{h:'hit_fire'},
  'Ray of Frost':{v:'whoosh_ice',h:'hit_ice'},'Ice Storm':{h:'hail'},'Cone of Cold':{h:'blast_cold'},'Wall of Ice':{h:'hit_ice'},'Freezing Sphere':{v:'whoosh_ice',h:'blast_cold'},'Sleet Storm':{h:'hail'},
  'Shocking Grasp':{c:null,h:'zap_touch'},'Thunderwave':{h:'boom_thunder'},'Shatter':{h:'shatter'},'Lightning Bolt':{h:'strike_lightning'},'Call Lightning':{h:'strike_lightning'},'Chain Lightning':{h:'strike_lightning'},
  'Storm of Vengeance':{h:'strike_lightning'},
  'Eldritch Blast':{v:'beam',h:'hit_force'},'Magic Missile':{v:'whoosh_arcane',h:'hit_force'},'Shield':{c:null,h:'ward'},'Misty Step':{c:null,h:'blink'},'Counterspell':{c:null,h:'dispel'},
  'Dispel Magic':{h:'dispel'},'Dimension Door':{h:'blink'},'Wall of Force':{h:'ward'},'Teleportation Circle':{h:'blink'},'Teleport':{h:'blink'},'Gate':{h:'gravity'},
  'Mage Hand':{h:'buff'},'Arcane Eye':{h:'detect'},'See Invisibility':{h:'detect'},'Detect Magic':{h:'detect'},'Detect Evil and Good':{h:'detect'},'Detect Poison and Disease':{h:'detect'},
  'Arcane Lock':{h:'ward'},'Knock':{h:'shatter'},'Arcane Sword':{h:'blades'},'Spiritual Weapon':{h:'blades'},'Mirror Image':{h:'buff'},'Fly':{h:'gust'},'Feather Fall':{c:null,h:'gust'},
  'True Strike':{h:'buff'},'Silence':{h:'dispel'},'Reverse Gravity':{h:'gravity'},'Earthquake':{h:'quake'},'Blade Barrier':{h:'blades'},'Gust of Wind':{h:'gust'},'Fog Cloud':{h:'gust'},
  'Light':{h:'bless'},'Dancing Lights':{h:'bless'},'Sacred Flame':{h:'hit_radiant'},'Guiding Bolt':{v:'whoosh_arcane',h:'hit_radiant'},'Bless':{h:'bless'},'Moonbeam':{h:'pillar_light'},
  'Daylight':{h:'pillar_light'},'Spirit Guardians':{h:'pillar_light'},'Sunbeam':{h:'pillar_light'},'Sunburst':{h:'pillar_light'},'Beacon of Hope':{h:'bless'},'Remove Curse':{h:'dispel'},
  'Guidance':{h:'bless'},'Spare the Dying':{h:'heal'},'Cure Wounds':{h:'heal'},'Healing Word':{h:'heal'},'Lesser Restoration':{h:'heal'},'Mass Healing Word':{h:'heal_big'},'Revivify':{h:'heal_big'},
  'Mass Cure Wounds':{h:'heal_big'},'Greater Restoration':{h:'heal_big'},'Heal':{h:'heal_big'},'Mass Heal':{h:'heal_big'},'False Life':{h:'drain'},'Create Food and Water':{h:'bless'},
  'Chill Touch':{v:'whoosh_dark',h:'hit_necrotic'},'Ray of Sickness':{v:'whoosh_dark',h:'gas'},'Ray of Enfeeblement':{v:'whoosh_dark',h:'hit_necrotic'},'Vampiric Touch':{h:'drain'},
  'Blight':{h:'hit_necrotic'},'Circle of Death':{h:'doom'},'Finger of Death':{h:'doom'},'Bestow Curse':{h:'hit_necrotic'},
  'Acid Splash':{v:'whoosh_ice',h:'hit_acid'},'Poison Spray':{h:'gas'},'Entangle':{h:'vines'},'Spike Growth':{h:'vines'},'Web':{h:'web'},'Stinking Cloud':{h:'gas'},'Cloudkill':{h:'gas'},
  'Wall of Thorns':{h:'vines'},'Plant Growth':{h:'vines'},'Barkskin':{h:'vines'},'Druidcraft':{h:'buff'},'Insect Plague':{h:'gas'},'Grease':{h:'hit_acid'},'Stoneskin':{h:'quake'},
  'Create or Destroy Water':{h:'hit_acid'},
  /* spoza grimuara, ale z SRD i bez typu obrażeń w danych */
  'Ice Knife':{c:'cast_frost',v:'whoosh_ice',h:'hit_ice'},'Hellish Rebuke':{c:null,h:'hit_fire'},'Inflict Wounds':{h:'drain'},'Hold Person':{h:'psychic'},'Hold Monster':{h:'psychic'},'Sleep':{h:'bless'},'Thunderous Smite':{c:null,h:'boom_thunder'},'Searing Smite':{c:null,h:'hit_fire'},'Wrathful Smite':{c:null,h:'psychic'},'Divine Smite':{c:null,h:'hit_radiant'}};
const SPS_HEAL=/cure wounds|healing word|^heal$|mass heal|revivify|restoration|spare the dying|aid|regenerate|prayer of healing|raise dead|resurrection/i;
/* plan dźwięków czaru: {c,v,h,hitAt} */
function spsPlan(a){const def=getSpell(a.sid)||{},nm=def.name||'',sp=typeof GRIM!=='undefined'&&GRIM.spells.get(nm),m=SPS_MAP[nm]||{};
  const ty=a.type||def.type,heal=ty==='healing'||ty==='temphp'||SPS_HEAL.test(nm);
  const fam=(sp&&sp.family)||(heal?'life':SPS_TYPE_FAM[ty])||SPS_SCHOOL_FAM[def.school]||'arcane';
  let h=m.h,v=m.v;const big=(def.shape==='circle'&&(def.size||0)>=15)||(def.level||0)>=5;
  if(h===undefined){
    if(heal)h=big||/mass/i.test(nm)?'heal_big':'heal';
    else if(ty==='fire')h=def.shape==='cone'||def.shape==='line'?'roar_fire':def.shape==='circle'||def.shape==='cube'?(big?'boom_fire':'hit_fire'):'hit_fire';
    else if(ty==='cold')h=def.shape==='cone'?'blast_cold':def.shape==='circle'&&big?'hail':'hit_ice';
    else if(ty==='lightning')h=def.attack==='melee'?'zap_touch':'strike_lightning';
    else if(ty==='thunder')h='boom_thunder';
    else if(ty==='radiant')h=def.shape==='circle'||def.shape==='cube'?'pillar_light':'hit_radiant';
    else if(ty==='necrotic')h=big&&def.shape==='circle'?'doom':def.attack==='melee'?'drain':'hit_necrotic';
    else if(ty==='acid')h='hit_acid';
    else if(ty==='poison')h=def.shape==='circle'||def.shape==='cube'||def.shape==='cone'?'gas':'hit_acid';
    else if(ty==='psychic')h='psychic';
    else if(ty==='force')h='hit_force';
    else if(ty==='bludgeoning')h=def.shape==='circle'||def.shape==='cube'?'quake':'hit_force';
    else if(ty==='piercing'||ty==='slashing')h=def.shape&&def.shape!=='single'?'blades':'hit_force';
    else h=({abjuration:'ward',conjuration:'blink',divination:'detect',enchantment:'bless',evocation:'buff',illusion:'buff',necromancy:'drain',transmutation:'buff'})[def.school]||'buff'}
  if(v===undefined){const ranged=(def.attack==='ranged'||def.shape==='single'||def.rays)&&ty&&!heal&&(def.range||0)>5;
    v=ranged?(ty==='fire'?'whoosh_fire':ty==='cold'?'whoosh_ice':ty==='necrotic'?'whoosh_dark':ty==='lightning'?'zap':'whoosh_arcane'):null}
  const c=m.c===null?null:(m.c||SPS_FAM_CAST[fam]||'cast_arcane');
  let hitAt=sp&&typeof GRIM!=='undefined'?GRIM.hitAt(sp):v?.45:.18;
  /* natychmiastowe uderzenie (błyskawica, kolumna): bez warstwy lotu */
  if(hitAt<.2&&!m.v)v=null;
  return{c,v,h,hitAt,lvl:def.level|0,name:nm,grim:!!sp}}
/* wczytanie wszystkich plików (raz, w tle) */
function spsLoad(){if(SPS.loading)return SPS.loading;try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return Promise.resolve()}
  SPS.loading=Promise.all(SPS_FILES.map(n=>fetch(SPS.base+n+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>new Promise((ok,no)=>AC.decodeAudioData(b,ok,no))).then(d=>{SPS.buf[n]=d}).catch(()=>{})));return SPS.loading}
const spsReady=(...n)=>n.filter(Boolean).every(k=>SPS.buf[k]);
/* panorama: położenie punktu na ekranie (-0.7 … 0.7) */
function spsPan(p){try{if(!p)return 0;const x=(p.x*V.z+V.x)/Math.max(1,stage.clientWidth);return Math.max(-.7,Math.min(.7,(x*2-1)*.8))}catch(e){return 0}}
function spsPlay(name,delay,pan,gain){if(!name||!sndOn||!SPS.buf[name])return;try{sfxBus();if(typeof sfxVolNode==='function')sfxVolNode();if(AC.state==='suspended')AC.resume();
  const s=AC.createBufferSource(),g=AC.createGain();s.buffer=SPS.buf[name];s.playbackRate.value=1+(Math.random()-.5)*.07;g.gain.value=(gain==null?1:gain)*(1+(Math.random()-.5)*.15);
  let node=g;if(AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=pan||0;g.connect(p);node=p}
  s.connect(g);node.connect(sfxBus().out);s.start(AC.currentTime+Math.max(0,delay||0)+.005)}catch(e){}}
/* lot + trafienie jednego efektu (pocisk, promień, wybuch) */
function spsShot(P,O,T,startMs){const lv=.8+.035*P.lvl,ht=P.hitAt;if(P.v)spsPlay(P.v,startMs/1000+.04,(spsPan(O)+spsPan(T))/2,.55*lv);spsPlay(P.h,startMs/1000+ht,spsPan(T),1.0*lv)}
/* zwykłe syntezatory żywiołów milkną, gdy grają nagrania (zostają: trafienie bronią, krytyk, pudło) */
const SPS_ELEM=new Set(['fire','boom','cold','lightning','thunder','radiant','heal','necrotic','psychic','acid','poison','force','zap','shoot']);
{const _sfx94=sfx;sfx=function(kind){if(SPS_ELEM.has(kind)&&performance.now()<SPS.muteUntil)return;return _sfx94.apply(this,arguments)}}
let SPS_CUR=null;
{const _ac94=animCast;animCast=function(a){try{if(sndOn&&a&&a.sid){const P=spsPlan(a);
    if(spsReady(P.c,P.v,P.h)){SPS_CUR={P,shots:0,at:performance.now()};SPS.muteUntil=performance.now()+3200;const C=ctr2(a.leap&&a.from?a.from:a.cid);
      spsPlay(P.c,0,spsPan(C),.5*(.85+.03*P.lvl));
      /* czary bez animacji grimuara: trafienie w każdy cel albo w środek obszaru */
      if(!P.grim||!(typeof grimOn==='function'&&grimOn()&&!reduceMo&&ANIM==='full'))setTimeout(()=>{try{spsClassic(a,P,C)}catch(e){}},0)}
    else spsLoad()}}catch(e){console.error(e)}
  return _ac94.apply(this,arguments)}}
function spsClassic(a,P,C){const g=a.geo;if(g&&(g.sh==='circle'||g.sh==='cube')){const T=g.sh==='cube'?{x:g.x+g.s/2,y:g.y+g.s/2}:{x:g.x,y:g.y};spsShot(P,C||T,T,0);return}
  if(g&&(g.sh==='cone'||g.sh==='line')){spsShot(P,C,{x:(g.x+g.ex)/2,y:(g.y+g.ey)/2},0);return}
  const ids=[...new Set((a.atk&&a.atk.length?a.atk.map(x=>x[0]):a.ids)||[])].filter(id=>ctr2(id));if(!ids.length){spsShot(P,C,C,0);return}
  const gap=a.atk&&a.atk.length>1?200:140;(a.atk&&a.atk.length>1?a.atk.map(x=>x[0]):ids).slice(0,8).forEach((id,i)=>spsShot(P,C,ctr2(id),i*gap))}
/* animacje grimuara: każdy pocisk/efekt dostaje swój lot i trafienie, w rytmie animacji */
if(typeof grimPlay==='function'){const _gp94=grimPlay;grimPlay=function(sp,O,T){const r=_gp94.apply(this,arguments);try{
  if(SPS_CUR&&SPS_CUR.P.name===sp.name&&performance.now()-SPS_CUR.at<4000){SPS_CUR.shots++;SPS.muteUntil=Math.max(SPS.muteUntil,performance.now()+2500);spsShot(SPS_CUR.P,O,T,0);
    const opt=arguments[4]||{};if(opt.chain)opt.chain.forEach((q,i)=>spsPlay('zap',SPS_CUR.P.hitAt+.18+i*.16,spsPan(q),.7))}}catch(e){}return r}}
/* wczytanie w tle po starcie i przy pierwszym kliknięciu (przeglądarki odblokowują dźwięk dopiero po geście) */
setTimeout(()=>{if(sndOn)spsLoad()},5000);
document.addEventListener('pointerdown',()=>{if(sndOn)spsLoad()},{once:true,capture:true});
