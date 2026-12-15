/* ---------- Ekwipunek (SRD 5.2): broń, pancerze, wyposażenie, przykładowe przedmioty magiczne ---------- */
const WP=(id,name,cat,dice,dtype,props,mastery,weight,x)=>Object.assign({id,name,kind:'weapon',cat,dice,dtype,props,mastery,weight},x||{});
const AR=(id,name,cat,base,dexMax,str,stealth,weight)=>({id,name,kind:cat==='shield'?'shield':'armor',cat,base,dexMax,str,stealth,weight});
const BASE_ITEMS=[
 WP('club','Club','simple','1d4','bludgeoning',['light'],'slow',2),WP('dagger','Dagger','simple','1d4','piercing',['finesse','light','thrown'],'nick',1,{range:'20/60'}),
 WP('greatclub','Greatclub','simple','1d8','bludgeoning',['two-handed'],'push',10),WP('handaxe','Handaxe','simple','1d6','slashing',['light','thrown'],'vex',2,{range:'20/60'}),
 WP('javelin','Javelin','simple','1d6','piercing',['thrown'],'slow',2,{range:'30/120'}),WP('light-hammer','Light Hammer','simple','1d4','bludgeoning',['light','thrown'],'nick',2,{range:'20/60'}),
 WP('mace','Mace','simple','1d6','bludgeoning',[],'sap',4),WP('quarterstaff','Quarterstaff','simple','1d6','bludgeoning',['versatile'],'topple',4,{vers:'1d8'}),
 WP('sickle','Sickle','simple','1d4','slashing',['light'],'nick',2),WP('spear','Spear','simple','1d6','piercing',['thrown','versatile'],'sap',3,{range:'20/60',vers:'1d8'}),
 WP('dart','Dart','simple','1d4','piercing',['finesse','thrown'],'vex',0.25,{range:'20/60'}),WP('light-crossbow','Light Crossbow','simple','1d8','piercing',['ammunition','loading','two-handed'],'slow',5,{range:'80/320',ranged:true}),
 WP('shortbow','Shortbow','simple','1d6','piercing',['ammunition','two-handed'],'vex',2,{range:'80/320',ranged:true}),WP('sling','Sling','simple','1d4','bludgeoning',['ammunition'],'slow',0,{range:'30/120',ranged:true}),
 WP('battleaxe','Battleaxe','martial','1d8','slashing',['versatile'],'topple',4,{vers:'1d10'}),WP('flail','Flail','martial','1d8','bludgeoning',[],'sap',2),
 WP('glaive','Glaive','martial','1d10','slashing',['heavy','reach','two-handed'],'graze',6),WP('greataxe','Greataxe','martial','1d12','slashing',['heavy','two-handed'],'cleave',7),
 WP('greatsword','Greatsword','martial','2d6','slashing',['heavy','two-handed'],'graze',6),WP('halberd','Halberd','martial','1d10','slashing',['heavy','reach','two-handed'],'cleave',6),
 WP('lance','Lance','martial','1d10','piercing',['heavy','reach','two-handed'],'topple',6),WP('longsword','Longsword','martial','1d8','slashing',['versatile'],'sap',3,{vers:'1d10'}),
 WP('maul','Maul','martial','2d6','bludgeoning',['heavy','two-handed'],'topple',10),WP('morningstar','Morningstar','martial','1d8','piercing',[],'sap',4),
 WP('pike','Pike','martial','1d10','piercing',['heavy','reach','two-handed'],'push',18),WP('rapier','Rapier','martial','1d8','piercing',['finesse'],'vex',2),
 WP('scimitar','Scimitar','martial','1d6','slashing',['finesse','light'],'nick',3),WP('shortsword','Shortsword','martial','1d6','piercing',['finesse','light'],'vex',2),
 WP('trident','Trident','martial','1d8','piercing',['thrown','versatile'],'topple',4,{range:'20/60',vers:'1d10'}),WP('warhammer','Warhammer','martial','1d8','bludgeoning',['versatile'],'push',5,{vers:'1d10'}),
 WP('war-pick','War Pick','martial','1d8','piercing',['versatile'],'sap',2,{vers:'1d10'}),WP('whip','Whip','martial','1d4','slashing',['finesse','reach'],'slow',3),
 WP('blowgun','Blowgun','martial','1','piercing',['ammunition','loading'],'vex',1,{range:'25/100',ranged:true}),WP('hand-crossbow','Hand Crossbow','martial','1d6','piercing',['ammunition','light','loading'],'vex',3,{range:'30/120',ranged:true}),
 WP('heavy-crossbow','Heavy Crossbow','martial','1d10','piercing',['ammunition','heavy','loading','two-handed'],'push',18,{range:'100/400',ranged:true}),
 WP('longbow','Longbow','martial','1d8','piercing',['ammunition','heavy','two-handed'],'slow',2,{range:'150/600',ranged:true}),
 WP('musket','Musket','martial','1d12','piercing',['ammunition','loading','two-handed'],'slow',10,{range:'40/120',ranged:true}),WP('pistol','Pistol','martial','1d10','piercing',['ammunition','loading'],'vex',3,{range:'30/90',ranged:true}),
 AR('padded','Padded Armor','light',11,99,0,true,8),AR('leather','Leather Armor','light',11,99,0,false,10),AR('studded-leather','Studded Leather Armor','light',12,99,0,false,13),
 AR('hide','Hide Armor','medium',12,2,0,false,12),AR('chain-shirt','Chain Shirt','medium',13,2,0,false,20),AR('scale-mail','Scale Mail','medium',14,2,0,true,45),
 AR('breastplate','Breastplate','medium',14,2,0,false,20),AR('half-plate','Half Plate Armor','medium',15,2,0,true,40),
 AR('ring-mail','Ring Mail','heavy',14,0,0,true,40),AR('chain-mail','Chain Mail','heavy',16,0,13,true,55),AR('splint','Splint Armor','heavy',17,0,15,true,60),AR('plate','Plate Armor','heavy',18,0,15,true,65),
 AR('shield','Shield','shield',2,0,0,false,6),
 ...[['backpack','Backpack',5],['bedroll','Bedroll',7],['rations','Rations (1 day)',2],['rope','Rope (50 ft)',5],['torch','Torch',1],['waterskin','Waterskin',5],['arrows','Arrows (20)',1],['bolts','Bolts (20)',1.5],
   ['component-pouch','Component Pouch',2],['arcane-focus','Arcane Focus',1],['holy-symbol','Holy Symbol',1],['druidic-focus','Druidic Focus',1],['spellbook','Spellbook',3],['thieves-tools',"Thieves' Tools",1],['healers-kit',"Healer's Kit",3],['tinderbox','Tinderbox',1]]
   .map(([id,name,weight])=>({id,name,kind:'gear',weight})),
 {id:'potion-of-healing',name:'Potion of Healing',kind:'consumable',heal:'2d4+2',weight:0.5,rarity:'common'},
 {id:'potion-of-greater-healing',name:'Potion of Greater Healing',kind:'consumable',heal:'4d4+4',weight:0.5,rarity:'uncommon'},
 {id:'potion-of-superior-healing',name:'Potion of Superior Healing',kind:'consumable',heal:'8d4+8',weight:0.5,rarity:'rare'},
 {id:'potion-of-supreme-healing',name:'Potion of Supreme Healing',kind:'consumable',heal:'10d4+20',weight:0.5,rarity:'very rare'},
 {id:'ring-of-protection',name:'Ring of Protection',kind:'magic',attune:true,acBonus:1,saveBonus:1,rarity:'rare',weight:0,desc:'+1 bonus to Armor Class and saving throws while worn.'},
 {id:'cloak-of-protection',name:'Cloak of Protection',kind:'magic',attune:true,acBonus:1,saveBonus:1,rarity:'uncommon',weight:1,desc:'+1 bonus to Armor Class and saving throws while worn.'},
 {id:'bracers-of-defense',name:'Bracers of Defense',kind:'magic',attune:true,acBonus:2,cond:'noArmor',rarity:'rare',weight:1,desc:'+2 bonus to AC while you wear no armor and use no Shield.'},
 {id:'wand-of-the-war-mage-1',name:'Wand of the War Mage +1',kind:'magic',attune:true,attuneBy:'Spellcaster',spellAtk:1,rarity:'uncommon',weight:1,desc:'While holding it, +1 to spell attack rolls; you ignore Half Cover when making spell attacks.'},
 {id:'rod-of-the-pact-keeper-1',name:'Rod of the Pact Keeper +1',kind:'magic',attune:true,attuneBy:'Warlock',spellAtk:1,spellDc:1,rarity:'uncommon',weight:2,desc:'While holding it, +1 to spell attack rolls and to the save DC of your Warlock spells. Once per Long Rest you can regain one Pact Magic slot as a Magic action.'},
 {id:'bag-of-holding',name:'Bag of Holding',kind:'magic',rarity:'uncommon',weight:5,desc:'Holds up to 500 lb (64 cubic feet) and always weighs 5 lb.'}];
const MASTERY={cleave:'Hit: make another attack roll against a second creature within 5 ft of the first and within reach; on a hit it takes the weapon\'s damage without your ability modifier. Once per turn.',
 graze:'Miss: the target still takes damage equal to the ability modifier you used for the attack roll.',
 nick:'The extra attack from the Light property can be part of the Attack action instead of a Bonus Action. Once per turn.',
 push:'Hit: push a Large or smaller creature up to 10 ft straight away from you.',
 sap:'Hit: the target has Disadvantage on its next attack roll before the start of your next turn.',
 slow:'Hit and damage: the target\'s Speed drops by 10 ft until the start of your next turn (does not stack).',
 topple:'Hit: the target makes a Constitution save (DC 8 + ability modifier + Proficiency Bonus) or has the Prone condition.',
 vex:'Hit and damage: Advantage on your next attack roll against that creature before the end of your next turn.'};
const CLASS_ARM={barbarian:['light','medium','shield'],bard:['light'],cleric:['light','medium','shield'],druid:['light','medium','shield'],fighter:['light','medium','heavy','shield'],monk:[],paladin:['light','medium','heavy','shield'],ranger:['light','medium','shield'],rogue:['light'],sorcerer:[],warlock:['light'],wizard:[]};
const CLASS_WPN={barbarian:'martial',bard:'simple',cleric:'simple',druid:'simple',fighter:'martial',monk:'monk',paladin:'martial',ranger:'martial',rogue:'rogue',sorcerer:'simple',warlock:'simple',wizard:'simple'};
function itemCatalog(){return(CAT.items&&CAT.items.length)?CAT.items:BASE_ITEMS}
const cap1=s=>s?s[0].toUpperCase()+s.slice(1):'';
function itemActive(it){return!!it.equipped&&(!it.attune||!!it.attuned)}
function wornArmor(info){return(info.items||[]).find(i=>i.kind==='armor'&&i.equipped)}
function wornShield(info){return(info.items||[]).find(i=>i.kind==='shield'&&i.equipped)}
function itemFx(info){const r={ac:0,save:0,atk:0,dc:0};(info.items||[]).forEach(it=>{if(!itemActive(it)||['weapon','armor','shield'].includes(it.kind))return;
  if(it.cond==='noArmor'&&(wornArmor(info)||wornShield(info)))return;r.ac+=+it.acBonus||0;r.save+=+it.saveBonus||0;r.atk+=+it.spellAtk||0;r.dc+=+it.spellDc||0});return r}
function attuneMax(info){return 3+(clsLv(info,'rogue')>=13&&/thief/i.test(info.subclass||'')?1:0)}
function attuneOk(info,by){const s=String(by).toLowerCase();if(/spellcaster/.test(s))return(info.classes||[]).some(hasSpellcasting);return(info.classes||[]).some(c=>s.includes(c.name))||!!(info.species&&s.includes(info.species.id))}
function itemWeight(info){const c=info.coins||{};return(info.items||[]).reduce((a,i)=>a+(+i.weight||0)*(+i.qty||0),0)+['cp','sp','ep','gp','pp'].reduce((a,k)=>a+(+c[k]||0),0)/50}
function carryCap(info){return(info.abilities.str||10)*15*(info.species&&info.species.id==='goliath'?2:1)}
function armorTrained(info,cat){return(info.classes||[]).some(c=>(CLASS_ARM[c.name]||[]).includes(cat))}
function wpnProf(info,w){return(info.classes||[]).some(c=>{const k=CLASS_WPN[c.name];if(k==='martial')return true;if(w.cat==='simple')return!!k;
  if(k==='monk')return(w.props||[]).includes('light');if(k==='rogue')return(w.props||[]).some(p=>p==='finesse'||p==='light');return false})}
function masteryMax(info){const b=clsLv(info,'barbarian'),f=clsLv(info,'fighter');
  return Math.max(b?(b>=10?4:b>=4?3:2):0,f?(f>=16?6:f>=10?5:f>=4?4:3):0,clsLv(info,'paladin')?2:0,clsLv(info,'ranger')?2:0,clsLv(info,'rogue')?2:0)}
const maDie=l=>l>=17?12:l>=11?10:l>=5?8:6;
function weaponAtk(info,w){
  const s=abMod(info.abilities.str||10),d=abMod(info.abilities.dex||10),pr=w.props||[],mk=clsLv(info,'monk');
  const monkW=mk&&!w.ranged&&(w.cat==='simple'||pr.includes('light'));
  const m=w.ranged?d:(pr.includes('finesse')||monkW)?Math.max(s,d):s;
  const b=+w.bonus||0,hit=m+(wpnProf(info,w)?info.prof:0)+b+(w.ranged&&(info.feats||[]).includes('archery')?2:0);
  let dice=w.dice||'1';if(monkW){const c=/d(\d+)/.exec(dice);if(!c||+c[1]<maDie(mk))dice='1d'+maDie(mk)}
  const f=x=>/d/.test(x)?`${x}${(m+b)?sg(m+b):''}`:String(Math.max(0,+x+m+b));
  return{hit,dmg:f(dice),vers:w.vers?f(w.vers):null};
}
function draconic(info){return/draconic/i.test(info.subclass||'')&&clsLv(info,'sorcerer')>=3}
function autoAc(info){
  const ab=info.abilities,dx=abMod(ab.dex||10),arm=wornArmor(info),sh=wornShield(info),parts=[];let ac;
  if(arm){const d=Math.min(dx,arm.dexMax??99);ac=arm.base+d+(+arm.bonus||0);parts.push(`${arm.name} ${arm.base}${arm.bonus?' +'+arm.bonus:''}`);if(arm.dexMax)parts.push(`DEX ${sg(d)}`)}
  else{const o=[[10+dx,`10 + DEX ${sg(dx)}`]];
    if(clsLv(info,'barbarian'))o.push([10+dx+abMod(ab.con||10),'Unarmored Defense: 10 + DEX + CON']);
    if(clsLv(info,'monk')&&!sh)o.push([10+dx+abMod(ab.wis||10),'Unarmored Defense: 10 + DEX + WIS']);
    if(draconic(info))o.push([10+dx+abMod(ab.cha||10),'Draconic Resilience: 10 + DEX + CHA']);
    o.sort((a,b)=>b[0]-a[0]);ac=o[0][0];parts.push(o[0][1])}
  if(sh){ac+=2+(+sh.bonus||0);parts.push(`${sh.name} +${2+(+sh.bonus||0)}`)}
  if(arm&&(info.feats||[]).includes('defense')){ac+=1;parts.push('Defense +1')}
  const fx=itemFx(info);if(fx.ac){ac+=fx.ac;parts.push(`${tr('k_magic')} +${fx.ac}`)}
  return{ac,parts};
}
