/* ================= m92: kinowe animacje czarów SRD (grimuar) — rysowane na mapie, w skali obszaru czaru, z poświatą ================= */
const GRIM=(()=>{
let ctx=null;const origin={x:0,y:0},target={x:0,y:0},G={single:0,lanes:0,chain:null,smoke:.45};
const tau=2*Math.PI,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
function random(i) {
  const n = Math.sin(i * 127.1 + 17.9) * 43758.5453;
  return n - Math.floor(n);
}
function glow(x, y, radius, alpha, stops) {
  if (radius < .2 || alpha <= 0) return;
  ctx.globalAlpha = alpha;
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (const [pos, color] of stops) light.addColorStop(pos, color);
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
const flame = [[0,'#fffbd7'], [.2,'#ffd56a'], [.52,'#ff7623'], [.8,'#ba321a88'], [1,'#a9231000']];
const smoke = [[0,'#403537'], [.58,'#372e2f99'], [1,'#2d292900']];
function stroke(x, y, dx, dy, color, width, opacity) {
  ctx.globalAlpha = clamp(opacity, 0, 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx, y + dy);
  ctx.stroke();
}
function ring(age, radius, opacity, color) {
  ctx.globalAlpha = clamp(opacity, 0, 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4 - Math.min(age, 1) * 1.5;
  ctx.beginPath();
  for (let i = 0; i <= 100; i++) {
    const angle = tau * i / 100;
    const r = radius + Math.sin(angle * 9 + age * 23) * 1.8 + Math.cos(angle * 17 - age * 13);
    const x = target.x + Math.cos(angle) * r;
    const y = target.y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

const fireImage = new Image();

function texturedFlame(x, y, width, height, rotation, opacity) {
  if (!fireImage.complete || !fireImage.naturalWidth || opacity <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = clamp(opacity, 0, 1);
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.drawImage(fireImage, -width/2, -height/2, width, height);
  ctx.restore();
}

function effects(elapsed) {
  const flight = .52;
  if (elapsed < flight) {
    const dx = target.x - origin.x, dy = target.y - origin.y;
    const length = Math.hypot(dx, dy) || 1;
    for (let i = 56; i >= 0; i--) {
      const trail = i / 56;
      const u = elapsed / flight - trail * .48;
      if (u < 0) continue;
      const twist = Math.sin(i * .49 - elapsed * 39) * (4 + 19 * trail);
      const x = origin.x + dx * u - dy / length * twist;
      const y = origin.y + dy * u + dx / length * twist;

      if (i % 5 === 0) {
        const size = 8 + (1 - trail) * 20;
        texturedFlame(x, y, size * 2.45, size, Math.atan2(dy, dx) + twist * .023, (1-trail) * .62);
      }
      if (i % 3 === 0) stroke(x, y, -dx / length * 9, -dy / length * 9, '#ffa24e', 1, (1-trail)*.62);
    }
    const x = origin.x + dx * elapsed / flight;
    const y = origin.y + dy * elapsed / flight;

    texturedFlame(x, y, 66, 34, Math.atan2(dy, dx), .87);
    texturedFlame(x, y, 29, 29, elapsed * 8, .75);
    return;
  }
  const age = elapsed - flight;
  if (age >= 2.42) return;
  const expand = 1 - Math.exp(-age * 5.2);
  const smokeFade = clamp(age * 5, 0, 1) * Math.pow(1 - age / 2.42, 1.25);
  for (let i = 0; i < 80; i++) {
    const angle = random(i + 150) * tau;
    const reach = 25 + random(i + 260) * 157;
    const bend = Math.sin(i * 3) * age * .28;
    const x = target.x + Math.cos(angle + bend) * reach * expand + age * 6;
    const y = target.y + Math.sin(angle + bend) * reach * expand - age * 10;
    glow(x, y, 13 + random(i + 490) * 26 + age * 9, smokeFade * .37 * G.smoke, smoke);
  }
  ctx.globalCompositeOperation = 'screen';
  glow(target.x, target.y, 48 + expand * 120, Math.max(0, .62 - age * 1.25), flame);

  const fireFade = Math.max(0, 1 - age / .89);
  const coreSize = 48 + expand * 271;
  texturedFlame(target.x, target.y, coreSize, coreSize * .93, -.28 + age * .43, fireFade * .98);
  for (let i = 0; i < 54; i++) {
    const angle = i * tau / 54 + random(i + 810) * .24;
    const life = .43 + random(i + 470) * .59;
    const opacity = Math.max(0, 1 - age / life) * Math.min(1, age * 28) * .36;
    const reach = 54 + random(i + 330) * 113;
    const size = 24 + expand * (26 + random(i + 660) * 66);
    texturedFlame(target.x + Math.cos(angle) * reach * expand,
                  target.y + Math.sin(angle) * reach * expand,
                  size * 1.24, size * .82, angle + age * (i % 2 ? 1.9 : -1.6), opacity);
  }
  glow(target.x, target.y, 37 + 38 * expand, Math.max(0, .54 - age * 6.8), flame);
  ring(age, 24 + expand * 180, Math.max(0, .83 - age * 1.9), '#ffd190');
  if (age > .07) ring(age, 17 + (1 - Math.exp(-(age - .07) * 5)) * 178, Math.max(0, .42 - age * .84), '#e99051');
  for (let i = 0; i < 115; i++) {
    const angle = random(i + 2510) * tau;
    const reach = 65 + random(i + 2740) * 177;
    const x = target.x + Math.cos(angle) * reach * expand;
    const y = target.y + Math.sin(angle) * reach * expand;
    const life = .47 + random(i + 3830) * 1.7;
    const alpha = clamp(1 - age / life, 0, 1);
    if (!alpha) continue;
    const tail = (5 + random(i + 9010) * 23) * Math.exp(-age * 1.7);
    stroke(x, y, -Math.cos(angle) * tail, -Math.sin(angle) * tail,
           i % 5 ? '#ff8b38' : '#fff1be', i % 5 ? 1 : 1.7, alpha);
    if (i % 4 === 0) glow(x, y, 3.5, alpha, flame);
  }
  ctx.globalCompositeOperation = 'source-over';
}
function particles(t) {
  const age=t-.52;
  ctx.save();
  ctx.globalCompositeOperation='screen';
  if(age<0){
    const dx=target.x-origin.x,dy=target.y-origin.y,len=Math.hypot(dx,dy)||1;
    for(let i=0;i<165;i++){
      const lag=random(i+32)*.24, u=(t-lag)/.52;
      if(u<0)continue;
      const spread=(Math.sin(lag*51+i*.17+t*17)+random(i+56)-.5)*(3+lag*63);
      const x=origin.x+dx*u-dy/len*spread,y=origin.y+dy*u+dx/len*spread;
      stroke(x,y,-dx/len*(4+random(i)*13),-dy/len*(4+random(i)*13),i%4?'#ff741b':'#ffdf86',.8+random(i+19)*1.8,(1-lag/.24)*.86);
    }
  }else{
    for(let i=0;i<680;i++){
      const birth=Math.pow(random(i+42),2)*.58, a=age-birth;
      const life=.28+random(i+88)*1.52;
      if(a<=0||a>=life)continue;
      const speed=44+random(i+100)*163,base=i*2.39996, twist=(random(i+246)-.5)*1.1;
      const pos=s=>{
        const angle=base+twist*Math.sin(s*3.4+base)+.06*Math.sin(s*13+base);
        const r=speed*(1-Math.exp(-3.3*s))+birth*34;
        return [target.x+r*Math.cos(angle)+s*s*6,target.y+r*Math.sin(angle)-s*s*10];
      };
      const [x,y]=pos(a),[px,py]=pos(Math.max(0,a-.018-random(i+9)*.055));
      const fade=Math.sin(Math.PI*Math.min(1,a/.045)*.5)*Math.pow(1-a/life,.85);
      stroke(px,py,x-px,y-py,i%7===0?'#ffe9aa':i%3?'#ff932d':'#f44918',(.65+random(i+70)*2.1)*(.5+fade*.5),fade*.92);
    }
  }
  ctx.restore();
}


const groups={
 fire:['ff7135','ffe595','0 Fire Bolt|0 Produce Flame|1 Burning Hands|2 Scorching Ray|2 Flaming Sphere|3 Fireball|4 Wall of Fire|5 Flame Strike|7 Fire Storm|8 Incendiary Cloud|9 Meteor Swarm'],
 frost:['74cfff','e1ffff','0 Ray of Frost|4 Ice Storm|5 Cone of Cold|6 Wall of Ice|6 Freezing Sphere'],
 storm:['7e91ff','e9fcff','0 Shocking Grasp|1 Thunderwave|2 Shatter|3 Lightning Bolt|3 Call Lightning|6 Chain Lightning'],
 arcane:['ab73fc','ffe8ff','0 Eldritch Blast|1 Magic Missile|1 Shield|2 Misty Step|3 Counterspell|3 Dispel Magic|4 Dimension Door|5 Wall of Force|5 Teleportation Circle|7 Teleport|9 Gate'],
 light:['ffc86f','fff6cf','0 Light|0 Sacred Flame|0 Dancing Lights|1 Guiding Bolt|1 Bless|2 Moonbeam|3 Daylight|3 Spirit Guardians|6 Sunbeam|8 Sunburst'],
 life:['5cdbaa','f4ffce','0 Guidance|0 Spare the Dying|1 Cure Wounds|1 Healing Word|2 Lesser Restoration|3 Mass Healing Word|3 Revivify|5 Mass Cure Wounds|5 Greater Restoration|6 Heal|9 Mass Heal'],
 decay:['aa68c9','d5ffbc','0 Chill Touch|1 Ray of Sickness|2 Ray of Enfeeblement|3 Vampiric Touch|4 Blight|6 Circle of Death|7 Finger of Death'],
 nature:['91c45d','f2ed96','0 Acid Splash|0 Poison Spray|1 Entangle|2 Spike Growth|2 Web|3 Stinking Cloud|5 Cloudkill|6 Wall of Thorns'],
 force:['8bdbe0','fff4db','1 Fog Cloud|2 Gust of Wind|3 Sleet Storm|4 Ice Storm|5 Cone of Cold|6 Blade Barrier|7 Reverse Gravity|8 Earthquake|9 Storm of Vengeance']
};
const spells=new Map();for(const [family,[low,high,rows]] of Object.entries(groups))for(const row of rows.split('|')){const name=row.slice(2);if(!spells.has(name))spells.set(name,{name,level:+row[0],family,low:'#'+low,high:'#'+high})}
spells.set("Mage Hand",{name:"Mage Hand",level:0,family:"arcane",form:"hand",low:"#"+groups.arcane[0],high:"#"+groups.arcane[1]});
spells.set("Arcane Eye",{name:"Arcane Eye",level:4,family:"arcane",form:"eye",low:"#"+groups.arcane[0],high:"#"+groups.arcane[1]});
spells.set("See Invisibility",{name:"See Invisibility",level:2,family:"arcane",form:"eye",low:"#"+groups.arcane[0],high:"#"+groups.arcane[1]});
spells.set("Detect Magic",{name:"Detect Magic",level:1,family:"arcane",form:"scan",low:"#"+groups.arcane[0],high:"#"+groups.arcane[1]});
spells.set("Detect Poison and Disease",{name:"Detect Poison and Disease",level:1,family:"life",form:"scan",low:"#"+groups.life[0],high:"#"+groups.life[1]});
spells.set("Detect Evil and Good",{name:"Detect Evil and Good",level:1,family:"light",form:"scan",low:"#"+groups.light[0],high:"#"+groups.light[1]});
spells.set("Spiritual Weapon",{name:"Spiritual Weapon",level:2,family:"light",form:"sword",low:"#"+groups.light[0],high:"#"+groups.light[1]});
spells.set("Arcane Sword",{name:"Arcane Sword",level:7,family:"arcane",form:"sword",low:"#"+groups.arcane[0],high:"#"+groups.arcane[1]});
spells.set("Flame Blade",{name:"Flame Blade",level:2,family:"fire",form:"sword",low:"#"+groups.fire[0],high:"#"+groups.fire[1]});
spells.set("True Strike",{name:"True Strike",level:0,family:"light",form:"sword",low:"#"+groups.light[0],high:"#"+groups.light[1]});
spells.set("Prismatic Spray",{name:"Prismatic Spray",level:7,family:"arcane",form:"rainbow",low:"#"+groups.arcane[0],high:"#"+groups.arcane[1]});
spells.set("Grease",{name:"Grease",level:1,family:"nature",form:"pool",low:"#"+groups.nature[0],high:"#"+groups.nature[1]});
spells.set("Create Food and Water",{name:"Create Food and Water",level:3,family:"force",form:"spring",low:"#"+groups.force[0],high:"#"+groups.force[1]});
spells.set("Create or Destroy Water",{name:"Create or Destroy Water",level:1,family:"force",form:"spring",low:"#"+groups.force[0],high:"#"+groups.force[1]});
spells.set("Plant Growth",{name:"Plant Growth",level:3,family:"nature",form:"bloom",low:"#"+groups.nature[0],high:"#"+groups.nature[1]});
spells.set("Druidcraft",{name:"Druidcraft",level:0,family:"life",form:"bloom",low:"#"+groups.life[0],high:"#"+groups.life[1]});
spells.set("Barkskin",{name:"Barkskin",level:2,family:"nature",form:"bark",low:"#"+groups.nature[0],high:"#"+groups.nature[1]});
spells.set("Stoneskin",{name:"Stoneskin",level:4,family:"force",form:"bark",low:"#"+groups.force[0],high:"#"+groups.force[1]});
spells.set("Silence",{name:"Silence",level:2,family:"storm",form:"quiet",low:"#"+groups.storm[0],high:"#"+groups.storm[1]});
spells.set("Knock",{name:"Knock",level:2,family:"arcane",form:"key",low:"#"+groups.arcane[0],high:"#"+groups.arcane[1]});
spells.set("Arcane Lock",{name:"Arcane Lock",level:2,family:"arcane",form:"key",low:"#"+groups.arcane[0],high:"#"+groups.arcane[1]});
spells.set("Bestow Curse",{name:"Bestow Curse",level:3,family:"decay",form:"seal",low:"#"+groups.decay[0],high:"#"+groups.decay[1]});
spells.set("Remove Curse",{name:"Remove Curse",level:3,family:"light",form:"seal",low:"#"+groups.light[0],high:"#"+groups.light[1]});
spells.set("Fly",{name:"Fly",level:3,family:"arcane",form:"wing",low:"#"+groups.arcane[0],high:"#"+groups.arcane[1]});
spells.set("Feather Fall",{name:"Feather Fall",level:1,family:"force",form:"feather",low:"#"+groups.force[0],high:"#"+groups.force[1]});
spells.set("False Life",{name:"False Life",level:1,family:"decay",form:"seal",low:"#"+groups.decay[0],high:"#"+groups.decay[1]});
spells.set("Insect Plague",{name:"Insect Plague",level:5,family:"nature",form:"swarm",low:"#"+groups.nature[0],high:"#"+groups.nature[1]});
spells.set("Mirror Image",{name:"Mirror Image",level:2,family:"arcane",form:"mirror",low:"#"+groups.arcane[0],high:"#"+groups.arcane[1]});
spells.set("Continual Flame",{name:"Continual Flame",level:2,family:"light",form:"wick",low:"#"+groups.light[0],high:"#"+groups.light[1]});
spells.set("Beacon of Hope",{name:"Beacon of Hope",level:3,family:"life",form:"beacon",low:"#"+groups.life[0],high:"#"+groups.life[1]});
const catalogue=[...spells.values()].sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name));
const forms={
 bolt:'Fire Bolt|Produce Flame|Scorching Ray|Eldritch Blast|Magic Missile|Guiding Bolt|Ice Knife|Ray of Sickness|Ray of Enfeeblement|Finger of Death|Ray of Frost|Sunbeam|Vampiric Touch',
 arc:'Lightning Bolt|Chain Lightning|Shocking Grasp|Call Lightning|Storm of Vengeance',
 fan:'Cone of Cold|Burning Hands|Poison Spray|Gust of Wind',
 wall:'Wall of Fire|Wall of Force|Wall of Ice|Blade Barrier|Wall of Thorns',
 gate:'Misty Step|Dimension Door|Teleport|Teleportation Circle|Gate',
 garden:'Entangle|Spike Growth|Web|Blight|Chill Touch',
 sky:'Flame Strike|Meteor Swarm|Fire Storm|Ice Storm|Sleet Storm|Sacred Flame|Moonbeam|Reverse Gravity',
 fog:'Fog Cloud|Stinking Cloud|Cloudkill|Incendiary Cloud',
 halo:'Shield|Spirit Guardians|Dancing Lights|Light|Daylight|Bless|Guidance|Spare the Dying|Cure Wounds|Healing Word|Lesser Restoration|Mass Healing Word|Revivify|Mass Cure Wounds|Greater Restoration|Heal|Mass Heal',
 pulse:'Thunderwave|Shatter|Earthquake|Sunburst|Circle of Death|Counterspell|Dispel Magic|Freezing Sphere|Acid Splash|Flaming Sphere|Fireball'
};
for(const [form,names] of Object.entries(forms))for(const name of names.split('|'))if(spells.has(name))spells.get(name).form=form;
const layers=new Map();
function noise(x,y,seed){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),n=(a,b)=>random(seed+a*31+b*71);return (n(ix,iy)*(1-u)+n(ix+1,iy)*u)*(1-v)+(n(ix,iy+1)*(1-u)+n(ix+1,iy+1)*u)*v}
function cloud(s){
if(layers.has(s.name))return layers.get(s.name);
const tile=document.createElement('canvas'),size=112;tile.width=tile.height=size;
const c=tile.getContext('2d'),im=c.createImageData(size,size),rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),base=rgb(s.low),tip=rgb(s.high);
const seed=s.name.split('').reduce((v,ch)=>v+ch.charCodeAt(0),0);
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
const nx=(x+.5)/size*2-1,ny=(y+.5)/size*2-1,dist=Math.hypot(nx,ny);
if(dist>=1)continue;
const wx=noise(nx*3,ny*3,seed)*2,wy=noise(nx*3+12,ny*3,seed)*2;
let vapor=0,amp=.53,scale=3;for(let j=0;j<4;j++){vapor+=amp*noise(nx*scale+wx,ny*scale+wy,seed+7*j);scale*=2.1;amp*=.5}
const rim=clamp((1-dist)*3),density=clamp((vapor-.25)*2.1)*rim;
const hot=clamp((1-dist)*.72+(vapor-.46)*2.6),ridge=Math.exp(-Math.abs(vapor-.55)*26)*rim;
const p=(y*size+x)*4;for(let k=0;k<3;k++)im.data[p+k]=(base[k]*(1-hot)+tip[k]*hot)*(.48+.48*hot+.18*ridge);
im.data[p+3]=255*density*clamp((1-dist)*1.5);
}c.putImageData(im,0,0);layers.set(s.name,tile);return tile}
function puff(s,x,y,r,a,angle=0){if(a<=0||r<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=clamp(a);ctx.drawImage(cloud(s),-r,-r,r*2,r*2);ctx.restore()}
function path(points,color,w,a,close=false){ctx.globalAlpha=clamp(a);ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath();ctx.stroke()}
function loop(x,y,r,ys,spin,n,s,a,w=1){path(Array.from({length:n},(_,i)=>[x+r*Math.cos(spin+i*tau/n),y+ys*r*Math.sin(spin+i*tau/n)]),s,w,a,true)}
function spray(s,x,y,t,R,count=180,angle=0,spread=tau){for(let i=0;i<count;i++){const age=t-random(i+45)**2*.38,life=.35+random(i+85)*1.25;if(age<=0||age>=life)continue;const theta=angle+(random(i+12)-.5)*spread+.09*Math.sin(age*5+i),reach=R*(.17+.84*random(i+190))*(1-Math.exp(-age*3)),dx=Math.cos(theta),dy=Math.sin(theta),a=(1-age/life);stroke(x+reach*dx,y+reach*dy,-dx*(2+10*a),-dy*(2+10*a),i%4?s.low:s.high,.6+random(i+5)*1.6,a)}}
function castFrame(s,t){if(s.name==='Fireball'){effects(t);particles(t);return}
let x=target.x,y=target.y,ox=origin.x,oy=origin.y,dx=x-ox,dy=y-oy,dir=Math.atan2(dy,dx),id=catalogue.indexOf(s),R=56+5*s.level,age=t-.55,fade=clamp(t*7)*clamp((3-t)*2),u=clamp(t/.55);
const {name:n,form:f,low,high}=s;ctx.globalCompositeOperation='screen';
if(t<.5){loop(ox,oy,8+u*12,.8,t*3,6,high,1-u);puff(s,ox,oy,17+12*u,1-u)}
if(f==='bolt'){const num=G.lanes||(n==='Magic Missile'||n==='Scorching Ray'?3:1);
for(let j=0;j<num;j++){const h=t-j*.13;if(h<0)continue;const point=v=>[ox+dx*v-Math.sin(dir)*Math.sin(v*Math.PI)*(j-1)*(num>1?55:0),oy+dy*v+Math.cos(dir)*Math.sin(v*Math.PI)*(j-1)*(num>1?55:0)];
for(let i=0;i<26;i++){const v=(h-i*.009)/.55;if(v<0||v>1)continue;const [px,py]=point(v);puff(s,px,py,6+(26-i)*.37,(1-i/27)*.62,dir+i*.22);if(i%3===0)stroke(px,py,-Math.cos(dir)*6,-Math.sin(dir)*6,high,1.3,1-i/27)}
spray(s,x,y,h-.55,R*.8,120,dir,4.5)}}
if(f==='arc'){const pts=[[ox,oy],[x,y]];if(n==='Call Lightning'||n==='Storm of Vengeance')pts[0]=[x-20,-10];if(n==='Chain Lightning')pts.push([x+62,y-55],[x+99,y+22]);for(let k=1;k<pts.length;k++){let a=t-.22*k;if(a<0||a>1.3)continue;let [sx,sy]=pts[k-1],[ex,ey]=pts[k],phase=Math.floor(a*12),points=[];for(let i=0;i<=24;i++){let v=i/24,j=(random(i+phase*93)-.5)*26*Math.sin(Math.PI*v);points.push([sx+(ex-sx)*v+j,sy+(ey-sy)*v-j]);if(i%5===3){let [px,py]=points[i];path([[px,py],[px+8,py-9],[px+j+18,py-15]],low,1.5,1-a/1.3)}}for(const [w,b] of [[10,.13],[4,.65],[1.3,1]])path(points,w>2?low:high,w,b*(1-a/1.3));spray(s,ex,ey,a,R*.6,75)}}
if(f==='fan'){const len=Math.min(250,Math.max(90,Math.hypot(dx,dy)));for(let i=0;i<120;i++){let a=t-random(i+82)*.65;if(a<0||a>1)continue;let th=dir+(random(i+9)-.5)*.86,r=len*(1-(1-a)**2);puff(s,ox+Math.cos(th)*r,oy+Math.sin(th)*r,8+22*a,Math.sin(Math.PI*a)*.46,th+i)}spray(s,ox,oy,t,len,330,dir,.92)}
if(f==='wall'){for(let i=-16;i<=16;i++){let a=t-Math.abs(i)*.035;if(a<0)continue;const px=x-Math.sin(dir)*i*6,py=y+Math.cos(dir)*i*6,h=(18+random(i+90)*21)*clamp(a*3);if(s.family==='fire'){texturedFlame(px,py-h*.3,35,h*1.6,i*.2+Math.sin(t*7+i)*.3,fade*.9)}else{loop(px,py-h*.35,h*.48,.6,t*(n==='Blade Barrier'?6:.12)+i*.3,n==='Wall of Ice'?6:3,high,fade*.72);path([[px,py],[px-6,py-h*.4],[px+5,py-h]],low,2,fade)}puff(s,px,py,24,fade*.3)}}
if(f==='gate'){for(const [cx,cy] of [[ox,oy],[x,y]]){let r=R*clamp(t*3)*fade;puff(s,cx,cy,r,.75);for(let j=0;j<4;j++)loop(cx,cy,r*(1-j*.1),.68,t*(j%2?1:-1),j===1?6:72,j%2?low:high,fade*.7);for(let j=0;j<24;j++){const a=j*tau/24+t;stroke(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.68,Math.cos(a)*5,Math.sin(a)*4,high,1,fade)}spray(s,cx,cy,t-.25,R,110)}}
if(f==='garden'){for(let i=0;i<36;i++){const th=i*2.4,r=R*(.35+.75*random(i+9)),pts=[];for(let j=0;j<=16;j++){let v=j/16*clamp(t*1.8-i*.016),a=th+.16*Math.sin(v*5+i);pts.push([x+Math.cos(a)*v*r,y+Math.sin(a)*v*r])}path(pts,low,1+i%3,fade);const [px,py]=pts.at(-1);if(n==='Web'){path([[px,py],[x+Math.cos(th+.6)*r*.8,y+Math.sin(th+.6)*r*.8]],high,.7,fade*.7)}else loop(px,py,4,.5,th,3,high,fade)}}
if(f==='sky'){const num=n==='Meteor Swarm'?4:n==='Ice Storm'||n==='Sleet Storm'?28:n==='Fire Storm'?8:1;for(let i=0;i<num;i++){let a=t-(num===1?0:i/num*.95),px=x+(num===1?0:(random(i+4)-.5)*R*2),py=y+(num===1?0:(random(i+76)-.5)*R*1.6);if(a<0)continue;const v=clamp(a/.5),h=(1-v)*210;if(a<.55){if(num===1)path([[px+h*.32,py-h-65],[px+h*.22,py-h]],low,num===1?15:4,.64);puff(s,px+h*.22,py-h,num===1?32:17,.95)}if(num===1&&a>.42){for(let j=0;j<9;j++)stroke(px+j*3-12,py,0,-230,j%3?low:high,2,fade*.32);puff(s,px,py,R,fade)}spray(s,px,py,a-.5,R*(num===1?1:.6),num>10?30:140)}}
if(f==='fog'){for(let i=0;i<56;i++){let a=t-random(i+44)*.55;if(a<0)continue;let th=i*2.4+a*.15,r=R*Math.sqrt(random(i+21))*clamp(a*2);puff(s,x+Math.cos(th)*r,y+Math.sin(th)*r*.75,24+15*a,fade*.42,th+a*.3)}}
if(f==='halo'){const mass=!G.single&&(n.startsWith('Mass')||n==='Bless'),num=mass?3:1;for(let k=0;k<num;k++){const px=x+(k?Math.cos(k*2)*76:0),py=y+(k?Math.sin(k*2)*48:0),r=(mass?30:R*.7)*clamp(t*3);for(let j=0;j<3;j++){loop(px,py-j*4,r*(1-j*.12),n==='Shield'?.95:.53,t*.5+j, j===2?6:72,low,fade*.7)}for(let i=0;i<62;i++){let v=(t*.46+random(i+2))%1,a=i*2.4+t,r1=r*(.4+random(i+78)*.65),sx=px+Math.cos(a)*r1,sy=py+Math.sin(a)*r1*.49-v*46;stroke(sx,sy,0,2+4*v,high,1.2,fade*Math.sin(Math.PI*v))}for(let j=0;j<(n==='Dancing Lights'?4:3);j++){let a=t*2+j*tau/(n==='Dancing Lights'?4:3);puff(s,px+Math.cos(a)*r,py+Math.sin(a)*r*.55,16,fade)}puff(s,px,py,r,fade*.45)}}
if(f==='pulse'){let a=age+.27,r=R*(1-Math.exp(-Math.max(0,a)*3));if(n==='Flaming Sphere'){texturedFlame(x,y,82,82,t*.5,fade);spray(s,x,y,t-.3,54,170)}else if(a>=0){for(let i=0;i<4;i++){const radius=r*(1-i*.12);loop(x,y,radius,n==='Thunderwave'?.76:1,i*.5+t*.1,n==='Thunderwave'?4:n==='Shatter'?9:80,i%2?high:low,clamp(1-a*.8),2)}for(let i=0;i<24;i++){const th=i*2.4;puff(s,x+Math.cos(th)*r*.7,y+Math.sin(th)*r*.7,15+12*a,clamp(1-a)*.64,i+a)}spray(s,x,y,a,R*1.45,320);if(n==='Earthquake')for(let j=0;j<10;j++){let pts=[];for(let k=0;k<8;k++){let th=j*.63+random(j+k)*.17;pts.push([x+Math.cos(th)*r*k/6,y+Math.sin(th)*r*k/6])}path(pts,'#e1ba86',2,fade)}}}
}
function detail(s,t){
const n=s.name,x=target.x,y=target.y,a=t-.28,f=clamp(a*4)*clamp((2.9-t)*1.8);
if(!f)return;
ctx.globalCompositeOperation='screen';

if(['hand','eye','scan','sword','knives','pool','spring','bloom','bark','quiet','key','seal','wing','feather','swarm','mirror','wick','beacon'].includes(s.form)){
const {form,low,high}=s,r=(35+3*s.level)*clamp(t*3),px=x,py=y-Math.sin(t*2)*4;
const line=(points,w=2,b=1)=>path(points.map(([xx,yy])=>[px+xx,py+yy]),high,w,b*f);
puff(s,px,py,r*1.35,f*.56,t*.2);
if(form==='eye'){for(let j of [-1,1])line(Array.from({length:33},(_,i)=>[-r+2*r*i/32,j*Math.sin(i*Math.PI/32)*r*.44]));loop(px+Math.sin(t*3)*6,py,r*.24,1,t,48,low,f,3);loop(px+Math.sin(t*3)*6,py,r*.09,1,0,20,high,f,3)}
if(form==='hand'){line([[-12,26],[-18,9],[-27,-2],[-24,-8],[-12,0],[-13,-22],[-10,-27],[-7,-23],[-5,-6],[-4,-30],[0,-34],[3,-29],[4,-7],[6,-26],[10,-28],[12,-24],[12,-6],[15,-18],[20,-19],[21,-15],[17,9],[10,25],[-12,26]]);spray(s,x,y,t-.4,38,70)}
if(form==='scan'||form==='quiet'){for(let j=0;j<4;j++){let v=(t*.48+j*.25)%1;loop(px,py,form==='quiet'?r*(1-v):8+v*r*2,.82,0,72,low,f*(1-v),2)}if(form==='quiet')line([[-22,0],[-10,0],[-6,-3],[0,2],[5,0],[22,0]])}
if(form==='sword'||form==='knives'){const num=form==='knives'?9:1;for(let i=0;i<num;i++){const th=i*tau/num+t*(num>1?2.7:1.5),rr=num>1?r*.9:0;ctx.save();ctx.translate(px+Math.cos(th)*rr,py+Math.sin(th)*rr);ctx.rotate(th-.9);let z=num>1?.46:1;ctx.scale(z,z);path([[-3,12],[-4,-23],[0,-41],[4,-23],[3,12],[-3,12]],high,2.2,f,true);path([[-12,8],[0,12],[12,8]],low,4,f);path([[0,12],[0,25]],high,3,f);if(n==='Flame Blade')texturedFlame(0,-10,20,53,t*.4,f*.72);ctx.restore()}spray(s,x,y,t-.4,r*1.3,100)}
if(form==='pool'||form==='spring'){for(let i=0;i<32;i++){const th=i*2.4,v=(t*.68+random(i+55))%1,rr=r*Math.sqrt(random(i+7));const xx=px+Math.cos(th)*rr,yy=py+Math.sin(th)*rr*.63;loop(xx,yy,(form==='pool'?8:4)*v+2,.45,0,20,low,f*(1-v));if(form==='spring')stroke(xx,yy-45*(1-v),1,-7,high,1.3,f*v)}}
if(form==='bloom'){for(let i=0;i<23;i++){const th=i*2.4,rr=r*Math.sqrt(i/23)*1.5,cx=px+Math.cos(th)*rr,cy=py+Math.sin(th)*rr;for(let j=0;j<5;j++){const h=j*tau/5;loop(cx+Math.cos(h)*3,cy+Math.sin(h)*3,3,.8,h,6,i%2?low:high,f)}}}
if(form==='bark'){for(let j=0;j<31;j++){const th=j*2.4,rr=r*Math.sqrt(j/31);loop(px+Math.cos(th)*rr,py+Math.sin(th)*rr,6+random(j)*4,n==='Barkskin'?1.5:.85,th*.17,n==='Barkskin'?4:6,j%4?low:high,f)}}
if(form==='key'){ctx.save();ctx.translate(px,py);ctx.rotate(n==='Knock'?-.65+t*.3:.65-t*.3);loop(-13,0,9,1,0,8,high,f,2.5);path([[-4,0],[23,0],[23,8],[18,8],[18,4],[12,4]],high,2.5,f);ctx.restore();loop(px,py,r,.95,t*.4,48,low,f*.65)}
if(form==='seal'){for(let j=0;j<3;j++){loop(px,py,r*(1-j*.19),1,t*.34+j, j===0?80:3,j%2?high:low,f)}spray(s,px,py,t-.65,r*1.6,100)}
if(form==='wing'||form==='feather'){for(const k of (form==='wing'?[-1,1]:[1])){const off=Math.sin(t*3)*5;line([[0,13],[k*10,-3],[k*34,-19+off],[k*45,-26+off]]);for(let j=0;j<9;j++){let xx=6+j*4,yy=7-j*3+off*j/9;line([[k*xx,yy],[k*(xx+8),yy+4],[k*(xx+13),yy-1]],1.5)}}}
if(form==='swarm'){for(let i=0;i<120;i++){let th=i*2.4+t*(1+random(i)),rr=r*Math.sqrt(random(i+4)),xx=px+Math.cos(th)*rr,yy=py+Math.sin(th)*rr+4*Math.sin(i+t*13);path([[xx-2,yy-2],[xx,yy],[xx+2,yy-2*Math.sin(t*32+i)]],i%4?low:high,1,f)}}
if(form==='mirror'){for(let i=0;i<3;i++){let h=i*tau/3+t*.8,cx=px+Math.cos(h)*r,cy=py+Math.sin(h)*r*.6;loop(cx,cy-8,6,1,0,30,high,f);path([[cx-12,cy+13],[cx-8,cy+2],[cx+8,cy+2],[cx+12,cy+13]],low,2,f)}}
if(form==='wick'||form==='beacon'){for(let i=0;i<9;i++){let th=i*2.4;const xx=px+Math.cos(th)*7,yy=py-4*i;form==='wick'?texturedFlame(xx,yy,21,32,Math.sin(t*3+i)*.3,f*.8):puff(s,xx,yy,17+12*Math.sin(i*.4),f*.7)}if(form==='beacon')for(let j=0;j<12;j++){let th=j*tau/12+t*.3;stroke(px,py-20,Math.cos(th)*r,Math.sin(th)*r,high,1.2,f*.7)}}
}

if(s.form==='rainbow'){const dir=Math.atan2(y-origin.y,x-origin.x);for(let i=0;i<7;i++){const th=dir+(i-3)*.125,len=(135+8*Math.cos(i))*clamp(a*3),color=['#ff514d','#ffa13e','#ffe95c','#77ef74','#61cdff','#8087ff','#df78ff'][i];for(let j=0;j<20;j++){const v=j/19,px=origin.x+Math.cos(th)*len*v,py=origin.y+Math.sin(th)*len*v;stroke(px,py,Math.cos(th)*6,Math.sin(th)*6,color,2+5*v,f*.7)}spray({...s,low:color},origin.x,origin.y,a,160,40,th,.12)}}
if(n==='Acid Splash'||n==='Poison Spray'){for(let i=0;i<32;i++){const v=(a*.8+random(i+5))%1,r=8+44*random(i+23),th=i*2.4;loop(x+Math.cos(th)*r,y+Math.sin(th)*r-v*22,(1-v)*5+.5,1,0,14,s.high,f*(1-v))}}
if(n==='Shield'){for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){if(j*j+k*k>6)continue;loop(x+j*13,y+k*14+(j%2)*7,8,.95,0,6,s.high,f*(.35+.24*Math.cos(k+t*5)))}}
if(n==='Spirit Guardians'){for(let i=0;i<3;i++){const th=i*tau/3+t*2,px=x+Math.cos(th)*60,py=y+Math.sin(th)*34;for(let side of [-1,1])path([[px,py],[px+side*9,py-6],[px+side*17,py-16],[px+side*12,py+1],[px,py+7]],s.high,2,f);puff(s,px,py,14,f)}}
if(n==='Counterspell'||n==='Dispel Magic'){for(let i=0;i<9;i++){let th=i*tau/9,r=n==='Counterspell'?65*(1-clamp(a)) +9:24+a*19;path([[x+Math.cos(th)*r,y+Math.sin(th)*r],[x+Math.cos(th+.22)*r,y+Math.sin(th+.22)*r],[x+Math.cos(th+.35)*(r+5),y+Math.sin(th+.35)*(r+5)]],s.high,2,f)}}
if(n==='Revivify'||n==='Spare the Dying'){let points=[];for(let i=0;i<=60;i++){let v=i/60,beat=Math.exp(-((v-.52)**2)/.012)*Math.sin(v*30);points.push([x+(v-.5)*68,y-beat*20*Math.sin(a*4)])}path(points,s.high,2,f)}
if(n.includes('Restoration')){for(let i=0;i<24;i++){let th=i*2.4,r=22+24*a;loop(x+Math.cos(th)*r,y+Math.sin(th)*r,3*clamp(1.6-a),.7,th+a,4,s.high,clamp(1-a*.7))}}
if(n==='Moonbeam'||n==='Sunbeam'||n==='Ray of Frost'){const sx=n==='Moonbeam'?x+25:origin.x,sy=n==='Moonbeam'?-20:origin.y;for(let i=0;i<9;i++){const w=(i-4)*1.3;path([[sx+w,sy],[x+w,y]],i%2?s.low:s.high,1.3,f*(.24+.19*Math.sin(i+t*13)))}}
if(n==='Ray of Frost'||n==='Cone of Cold'||n==='Freezing Sphere'){for(let i=0;i<19;i++){const r=random(i+7)*55,th=i*2.4,px=x+Math.cos(th)*r,py=y+Math.sin(th)*r;for(let j=0;j<3;j++){const h=j*Math.PI/3+i,l=2+random(i+3)*5;stroke(px-l*Math.cos(h),py-l*Math.sin(h),2*l*Math.cos(h),2*l*Math.sin(h),s.high,1,f*.75)}}}
if(n==='Chill Touch'){for(let i=0;i<5;i++){const px=x+(i-2)*5;path([[x,y+12],[px,y+2],[px+(i-2)*3,y-14],[px+(i-2)*4+3,y-23+i%2*4]],s.high,2.4,f)}}
}
const pigments = {
  'Magic Missile':['#db5bf4','#fff0ff'], 'Eldritch Blast':['#4dd8a0','#d3ffe4'],
  'Guiding Bolt':['#ffbb63','#fff6da'], 'Misty Step':['#75b7b3','#e1fff5'],
  'Dimension Door':['#bb6bec','#ffe7ff'], 'Teleport':['#5f91ff','#d7ecff'],
  'Moonbeam':['#a7b6ff','#f2f7ff'], 'Stinking Cloud':['#a69b43','#e4df80'],
  'Cloudkill':['#a3bb36','#edff85'], 'Blight':['#8b5274','#dfbb81'],
  'Thunderwave':['#869db0','#e4effa'], 'Shatter':['#4a9eb8','#c4faff'],
  'Ray of Sickness':['#94b84a','#edffa3'], 'Finger of Death':['#aa383e','#ffe1b3'],
  'Spirit Guardians':['#d0a578','#fff3d4'], 'Shield':['#47a3c6','#bdf3ff']
};
for(const [name,colors] of Object.entries(pigments)){const spell=spells.get(name);if(spell)[spell.low,spell.high]=colors}
const motifs=new Map();
function material(s,kind){
  const key=s.low+kind;if(motifs.has(key))return motifs.get(key);
  const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.translate(48,48);
  function face(points,fill){g.fillStyle=fill;g.beginPath();for(const [i,p] of points.entries())i?g.lineTo(...p):g.moveTo(...p);g.closePath();g.fill()}
  if(kind==='shard'){
    const tip=[42,-2],tail=[-36,4],ridge=[12,0];
    face([tail,[-16,-12],[21,-8],tip,ridge],s.high);
    face([tail,ridge,tip,[3,12],[-20,14]],s.low);
    face([tail,[-13,3],ridge,[-20,14]],'#164451');
    face([[-16,-12],[21,-8],ridge],s.low);
    face([ridge,tip,[9,4]],'#ffffff');
  }else if(kind==='petal'){
    const grad=g.createLinearGradient(-30,20,20,-21);grad.addColorStop(0,'#1a3330');grad.addColorStop(.52,s.low);grad.addColorStop(.56,s.high);grad.addColorStop(1,s.low);
    g.fillStyle=grad;g.beginPath();g.moveTo(-38,6);g.bezierCurveTo(-8,-21,18,-20,38,-8);g.bezierCurveTo(22,10,-8,28,-38,6);g.fill();
    g.strokeStyle=s.high;g.lineWidth=.9;for(let i=-23;i<20;i+=7){g.beginPath();g.moveTo(i,4-i*.2);g.lineTo(i+10,-9-i*.15);g.stroke()}
  }else{
    const halo=g.createRadialGradient(0,0,0,0,0,45);halo.addColorStop(0,s.high);halo.addColorStop(.08,s.high+'f0');halo.addColorStop(.25,s.low+'77');halo.addColorStop(.65,s.low+'19');halo.addColorStop(1,s.low+'00');g.fillStyle=halo;g.fillRect(-48,-48,96,96);
    face([[-39,0],[-3,-1.7],[0,-19],[2,-1.7],[38,0],[2,1.5],[0,19],[-2,1.5]],s.high);
  }
  motifs.set(key,c);return c
}
function stamp(s,kind,x,y,w,h,ang,alpha){
  if(w<=0||h<=0||alpha<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.globalAlpha=clamp(alpha);ctx.drawImage(material(s,kind),-w/2,-h/2,w,h);ctx.restore()
}
// A tapered strip with independently sampled edges keeps fast motion legible between frames.
function silk(s,points,w,opacity){
  if(points.length<2||opacity<=0)return;const left=[],right=[];
  for(let i=0;i<points.length;i++){const p=points[i],next=points[Math.min(i+1,points.length-1)],prev=points[Math.max(0,i-1)],dx=next[0]-prev[0],dy=next[1]-prev[1],scale=w*Math.sin(Math.PI*(i+.1)/(points.length-.8)) / (Math.hypot(dx,dy)||1);
    left.push([p[0]-dy*scale,p[1]+dx*scale]);right.push([p[0]+dy*scale,p[1]-dx*scale])}
  ctx.globalAlpha=clamp(opacity);ctx.fillStyle=s.low;ctx.beginPath();for(const [i,p] of left.concat(right.reverse()).entries())i?ctx.lineTo(...p):ctx.moveTo(...p);ctx.closePath();ctx.fill();
  path(left,s.high,.65,opacity*.85)
}
function illumination(s,x,y,r,intensity,squash=.74){
  if(r<1||intensity<=0)return;ctx.save();ctx.translate(x,y);ctx.scale(1,squash);
  glow(0,0,r,clamp(intensity),[[0,s.low+'a0'],[.42,s.low+'53'],[1,s.low+'00']]);ctx.restore()
}
function ribbon(s,cx,cy,r,t,phase,amount,flatten=1){
  const pts=[];for(let k=0;k<=33;k++){const v=k/33,th=phase+v*amount+t*.95,rad=r*(.84+.16*Math.sin(v*3+t+phase));
    pts.push([cx+Math.cos(th)*rad,cy+Math.sin(th)*rad*flatten-5*Math.sin(2*th+t)])}
  silk(s,pts,1.6+r*.017,.62);return pts.at(-1)
}
function portal(s,t,x,y){
  const envelope=clamp(t*3)*clamp((2.92-t)*2.1),r=(45+s.level*4)*envelope;if(r<1)return;
  ctx.save();ctx.translate(x,y);ctx.scale(1,.72);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=envelope;
  const g=ctx.createRadialGradient(-r*.22,-r*.13,0,0,0,r);g.addColorStop(0,'#060915');g.addColorStop(.70,'#151826');g.addColorStop(.92,s.low+'b0');g.addColorStop(1,s.low+'00');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();
  ctx.globalCompositeOperation='screen';for(let i=0;i<130;i++){const th=i*2.4+t*.22,rr=r*Math.sqrt(random(i+7))*.95,px=rr*Math.cos(th),py=rr*Math.sin(th);ctx.globalAlpha=envelope*(.24+.56*random(i+89));ctx.fillStyle=i%4?s.high:s.low;const k=.5+random(i+12)*1.25;ctx.fillRect(px,py,k,k)}
  for(let j=0;j<12;j++){const h=ribbon(s,0,0,r*(.85+.22*random(j+24)),t*.9,j*2.4,.8+random(j+91)*1.8);stamp(s,'star',...h,12,8,t, .68*envelope)}
  ctx.restore()
}
function projectile(s,t){
  const count=G.lanes||(['Magic Missile','Scorching Ray'].includes(s.name)?3:1),dx=target.x-origin.x,dy=target.y-origin.y,dir=Math.atan2(dy,dx);
  for(let j=0;j<count;j++){
    const age=t-j*.13;if(age<0)continue;
    const pos=v=>{const off=count===3?(j-1)*55*Math.sin(v*Math.PI):0;return [origin.x+dx*v-Math.sin(dir)*off,origin.y+dy*v+Math.cos(dir)*off]};
    if(age<.71){for(let strand=0;strand<4;strand++){const pts=[];
      for(let k=0;k<28;k++){const v=(age-(27-k)*.006)/.55;if(v<0||v>1)continue;const p=pos(v),bend=Math.sin(v*15+strand*1.58)*4.5*Math.sin(v*Math.PI);pts.push([p[0]-Math.sin(dir)*bend,p[1]+Math.cos(dir)*bend])}
      silk(s,pts,1.2+strand*.5,.84)}
      if(age<=.55){const [x,y]=pos(age/.55);stamp(s,s.family==='frost'?'shard':'star',x,y,43,23,dir,1);if(s.family==='fire')texturedFlame(x,y,48,23,dir,1)}
    }
    const a=age-.55;if(a>0&&a<1.6){illumination(s,target.x,target.y,72+40*a,Math.exp(-a*3.8)*.9);stamp(s,'star',target.x,target.y,100,58,dir,Math.exp(-a*8));for(let i=0;i<23;i++){const theta=i*2.4+dir,rad=(16+random(i+49)*49)*(1-Math.exp(-a*4));stamp(s,s.family==='frost'?'shard':'star',target.x+rad*Math.cos(theta),target.y+rad*Math.sin(theta)+a*a*8,4+10*random(i),3+i%4,theta+a,clamp(1-a/(.45+random(i+7))))}}
  }
}
function enhancement(s,t){
  const x=target.x,y=target.y,f=s.form,n=s.name,R=50+s.level*4,fade=clamp(t*4)*clamp((2.98-t)*2.5);
  if(!fade)return;
  ctx.save();ctx.globalCompositeOperation='screen';
  if(f==='bolt')projectile(s,t);
  else if(f==='gate'){portal(s,t,origin.x,origin.y);portal(s,Math.max(0,t-.11),x,y)}
  else if(f==='sky'&&['Meteor Swarm','Ice Storm','Sleet Storm','Fire Storm'].includes(n)){
    const count=n==='Meteor Swarm'?4:n==='Fire Storm'?8:28,rad=56+5*s.level;
    for(let i=0;i<count;i++){const a=t-i/count*.95,px=x+(random(i+4)-.5)*rad*2,py=y+(random(i+76)-.5)*rad*1.6,h=210*(1-clamp(a/.5));if(a<0)continue;
      if(a<.5){if(s.family==='fire'){for(let j=5;j>=0;j--)texturedFlame(px+h*.22+j*2,py-h-j*8,29-j*2,35-j*3,i+a*3,.83-j*.1);stamp(s,'shard',px+h*.22,py-h,23,17,1.75,1)}else stamp(s,'shard',px+h*.22,py-h,19,10,1.76,.96)}
      else {const b=a-.5;illumination(s,px,py,35+b*12,Math.exp(-b*4)*.8);if(s.family==='fire'&&b<1){for(let j=0;j<7;j++){const th=j*2.4+i,rr=28*(1-Math.exp(-b*6));texturedFlame(px+rr*Math.cos(th),py+rr*Math.sin(th),32+b*18,29+b*18,th+b,clamp(1-b)*.64)}}}
    }
  }else if(f==='fan'||s.family==='frost'||n==='Wall of Ice'){
    const angle=Math.atan2(y-origin.y,x-origin.x),wall=f==='wall',fan=f==='fan',base=fan?origin:target;
    for(let i=0;i<65;i++){const lag=random(i+33)*.46,age=t-lag;if(age<=0)continue;const th=fan?angle+(random(i+72)-.5)*.84:i*2.4,reach=fan?Math.min(250,Math.max(90,Math.hypot(x-origin.x,y-origin.y))):R;
      const r=reach*(.15+.85*random(i+6))*(1-Math.exp(-age*3.7)),px=wall?x-Math.sin(angle)*(i-32)*3:base.x+r*Math.cos(th),py=wall?y+Math.cos(angle)*(i-32)*3:base.y+r*Math.sin(th);
      const alpha=wall?fade:clamp(1-age/1.36);if(s.family==='fire'){texturedFlame(px,py,18+age*28,12+age*19,th+age,alpha*.67)}else stamp(s,s.family==='frost'?'shard':'petal',px,py,wall?36:8+random(i+40)*18,wall?20:9,wall?-1.35+random(i)*.45:th,alpha*.95)}
  }else if(f==='fog'||n==='Fireball'){
    const age=t-(n==='Fireball'?.55:.05);if(age>0){const expansion=1-Math.exp(-age*3);
      for(let i=0;i<42;i++){const th=i*2.4+age*.16,r=R*(n==='Fireball'?2.15:1.04)*Math.sqrt(random(i+18))*expansion,px=x+Math.cos(th)*r,py=y+Math.sin(th)*r-age*5;
        if(f==='fog'){ctx.globalCompositeOperation='source-over';puff(s,px,py,24+age*8,fade*.48,th+age*.2);ctx.globalCompositeOperation='screen'}
        else stamp(s,'star',px,py,6+random(i+61)*10,7,th,clamp(1-age/(.5+random(i+80)*1.7)))}}
  }else if(f==='garden'||f==='bloom'||f==='bark'){
    const grown=clamp(t*1.7),kind=f==='bark'?'shard':'petal';
    for(let i=0;i<64;i++){const th=i*2.39996,rr=R*Math.sqrt(random(i+48))*grown,px=x+Math.cos(th)*rr,py=y+Math.sin(th)*rr;if(n==='Web')stamp(s,'star',px,py,4,4,th,fade*.7);else stamp(s,kind,px,py,8+random(i+95)*16,5+random(i+11)*9,th+.16*Math.sin(t*3+i),fade*.85)}
  }else if(f==='arc'){const h=t-.22;if(h>0&&h<1.5){illumination(s,x,y,R*1.5,clamp(1-h*.68)*.7);stamp(s,'star',x,y,80+16*Math.sin(h*21),38,-.2,clamp(1-h*.7));for(let i=0;i<6;i++){const th=i*2.4+.12*Math.floor(h*12),r=28+random(i+6)*37,pts=[[x,y]];for(let k=1;k<=8;k++){const v=k/8,a=th+(random(k+Math.floor(h*8)*3+i)-.5)*.35;pts.push([x+r*v*Math.cos(a),y+r*v*Math.sin(a)])}silk(s,pts,1.4,clamp(1-h*.75))}}}
  else if(f==='halo'||f==='beacon'||s.family==='life'){
    const mass=!G.single&&(n.startsWith('Mass')||n==='Bless');for(let j=0;j<(mass?3:1);j++){
      const cx=x+(j?Math.cos(j*2)*76:0),cy=y+(j?Math.sin(j*2)*48:0),rad=mass?25:R*.66;
      for(let i=0;i<3;i++){const head=ribbon(s,cx,cy-7,rad*(.8+i*.13)*fade,t*1.2,i*tau/3,1.7,.58);stamp(s,'star',...head,21,14,-.3,fade)}
      for(let i=0;i<32;i++){const v=(t*.47+random(i+2))%1,th=i*2.4+v*2.8,rr=rad*(1-v*.62);stamp(s,s.family==='life'?'petal':'star',cx+Math.cos(th)*rr,cy+Math.sin(th)*rr*.47-54*v,6+5*random(i+5),4+3*random(i+3),th,fade*Math.sin(Math.PI*v))}
    }
  }else{
    const seed=n.charCodeAt(0)+n.length,rad=R*(f==='pulse'?1.25:.84),exp=1-Math.exp(-t*3);
    for(let i=0;i<36;i++){const v=(t*.44+random(i+seed))%1,th=i*2.4+seed+v*.85,rr=rad*(f==='scan'||f==='quiet'?1-v:.35+.65*v)*exp;
      stamp(s,f==='wall'||f==='pulse'?'shard':'star',x+Math.cos(th)*rr,y+Math.sin(th)*rr*.78,4+random(i+13)*9,3+random(i+17)*5,th,fade*Math.sin(Math.PI*v)*.85)}
  }
  ctx.restore()
}

function emblem(s,t){
  const n=s.name,x=target.x,y=target.y,fade=clamp(t*4)*clamp((2.96-t)*2.8);
  if(!fade)return;
  ctx.save();ctx.globalCompositeOperation='screen';
  if(n==='Shield'){
    const r=51*(1-Math.exp(-t*7));ctx.translate(x,y);
    const sheen=ctx.createRadialGradient(-r*.34,-r*.45,1,0,0,r);
    sheen.addColorStop(0,'#a5efff40');sheen.addColorStop(.54,'#2885af0c');sheen.addColorStop(.85,'#398ec635');sheen.addColorStop(.96,'#a1efffa0');sheen.addColorStop(1,'#52d7ff00');
    ctx.fillStyle=sheen;ctx.globalAlpha=fade;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();
    for(let i=0;i<4;i++){const a=t*1.6+i*1.56,pts=[];for(let j=0;j<=18;j++){const h=a+j*.045;pts.push([r*Math.cos(h),r*Math.sin(h)])}silk(s,pts,1.3,fade)}
  }else if(n==='Moonbeam'||n==='Flame Strike'||n==='Sacred Flame'||n==='Beacon of Hope'){
    const r=n==='Flame Strike'?31:21;ctx.translate(x,y);const beam=ctx.createLinearGradient(-r-24,-90,r+24,-90);beam.addColorStop(0,s.low+'00');beam.addColorStop(.28,s.low+'2b');beam.addColorStop(.48,s.high+'69');beam.addColorStop(.72,s.low+'22');beam.addColorStop(1,s.low+'00');
    ctx.fillStyle=beam;ctx.globalAlpha=fade*.74;ctx.beginPath();ctx.moveTo(-r*.8,0);ctx.lineTo(-r-24,-230);ctx.lineTo(r+24,-230);ctx.lineTo(r*.8,0);ctx.closePath();ctx.fill();illumination(s,0,0,r*2.7,.8*fade,.44);
    for(let i=0;i<41;i++){const v=(random(i+1)+t*(.25+.18*random(i+5)))%1,xx=Math.sin(i*2.4+v*1.6)*r*.9;stamp(s,'star',xx,-v*160,3+6*random(i+4),8,0,fade*Math.sin(Math.PI*v))}
  }else if(n==='Arcane Eye'||n==='See Invisibility'){
    const radius=14*clamp(t*4);ctx.translate(x+Math.sin(t*3)*6,y-Math.sin(t*2)*4);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=fade;
    const iris=ctx.createRadialGradient(-3,-4,1,0,0,radius);iris.addColorStop(0,'#101125');iris.addColorStop(.37,'#292139');iris.addColorStop(.48,s.high);iris.addColorStop(.8,s.low);iris.addColorStop(1,'#20162e');
    ctx.fillStyle=iris;ctx.beginPath();ctx.arc(0,0,radius,0,tau);ctx.fill();
    for(let i=0;i<50;i++){const a=i*tau/50,k=radius*.48;stroke(Math.cos(a)*k,Math.sin(a)*k,Math.cos(a+.12)*k*.8,Math.sin(a+.12)*k*.8,s.high,.65,fade*(.2+.45*random(i)))}
    ctx.globalAlpha=fade;ctx.fillStyle='#100c1e';ctx.beginPath();ctx.ellipse(0,0,3.8,9,0,0,tau);ctx.fill();stamp(s,'star',-3,-5,9,7,0,fade)
  }else if(n==='Thunderwave'||n==='Shatter'||n==='Earthquake'){
    const age=t-.25;if(age>=0){
      const size=n==='Earthquake'?115:75,spread=size*(1-Math.exp(-age*3.6));
      for(let i=0;i<23;i++){const th=i*2.39996,max=spread*(.45+.56*random(i+6)),pts=[];for(let j=0;j<7;j++){const rad=max*j/6,ang=th+(random(i*11+j+3)-.5)*.24;pts.push([x+rad*Math.cos(ang),y+rad*Math.sin(ang)])}
        ctx.globalCompositeOperation='source-over';path(pts,'#090e12',2.6,fade);ctx.globalCompositeOperation='screen';path(pts,s.low,.7,fade*.9)}
    }
  }else if(n==='Flame Blade'||n==='Arcane Sword'||n==='Spiritual Weapon'||n==='True Strike'){
    ctx.translate(x,y-Math.sin(t*2)*4);ctx.rotate(t*1.5-.9);const g=ctx.createLinearGradient(-5,0,5,0);g.addColorStop(0,s.low);g.addColorStop(.42,s.high);g.addColorStop(.5,'#ffffff');g.addColorStop(.56,s.low);g.addColorStop(1,'#493f5c');ctx.fillStyle=g;ctx.globalAlpha=fade;
    ctx.beginPath();ctx.moveTo(0,-40);ctx.lineTo(4,-22);ctx.lineTo(3,10);ctx.lineTo(-3,10);ctx.lineTo(-4,-22);ctx.closePath();ctx.fill();stamp(s,'star',0,10,19,12,0,fade)
  }
  ctx.restore()
}
const materialAtlas = new Image();

const materialSpells = new Map();
for (const [kind, names] of Object.entries({
  ice: 'Ray of Frost|Cone of Cold|Freezing Sphere|Wall of Ice|Ice Storm',
  acid: 'Acid Splash',
  shade: 'Chill Touch|Blight|Circle of Death|Finger of Death|Vampiric Touch|Magic Missile|Eldritch Blast',
  spark: 'Lightning Bolt|Chain Lightning|Call Lightning|Shocking Grasp|Storm of Vengeance'
})) for (const name of names.split('|')) materialSpells.set(name, kind);
const materialIndex = {ice:0, acid:1, shade:2, spark:3};
function paintMaterial(kind,x,y,width,height,angle,alpha) {
  if (alpha<=0 || width<.25 || height<.25) return;
  const index=materialIndex[kind], w=materialAtlas.naturalWidth/2, h=materialAtlas.naturalHeight/2;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.globalAlpha=clamp(alpha);
  ctx.drawImage(materialAtlas,(index%2)*w,Math.floor(index/2)*h,w,h,-width/2,-height/2,width,height);
  ctx.restore();
}
function iceRupture(x,y,age,radius) {
  if(age<=0)return;
  const open=1-Math.exp(-age*9), fade=clamp((2.25-age)*1.4);
  paintMaterial('ice',x,y,radius*1.65*open,radius*1.38*open,.17,fade);
  for(let i=0;i<34;i++){
    const a=age-random(i+17)*.15;
    if(a<=0)continue;
    const angle=i*2.39996, distance=radius*(.3+random(i+21))*(1-Math.exp(-a*4));
    const size=5+random(i+13)*19, lift=26*Math.sin(Math.PI*clamp(a/.62));
    paintMaterial('ice',x+Math.cos(angle)*distance,y+Math.sin(angle)*distance*.82-lift,size,size*.45,angle+a*2,clamp(1-a/1.35));
  }
}
function frostCast(s,t,angle){
  if(s.form==='wall'||s.form==='fan'||s.form==='sky'){
    const wall=s.form==='wall', fan=s.form==='fan', count=wall?15:fan?42:19;
    for(let i=0;i<count;i++){
      const progress=wall?(i-7)/7:Math.sqrt(random(i+71));
      const bearing=angle+(random(i+32)-.5)*.88;
      const reach=Math.min(260,Math.max(65,Math.hypot(target.x-origin.x,target.y-origin.y)))*progress;
      const x=wall?target.x-Math.sin(angle)*progress*91:fan?origin.x+Math.cos(bearing)*reach:target.x+(random(i+62)-.5)*159;
      const y=wall?target.y+Math.cos(angle)*progress*91:fan?origin.y+Math.sin(bearing)*reach:target.y+(random(i+99)-.5)*116;
      const age=t-(wall?Math.abs(progress)*.35:fan?progress*.62:i*.063);
      if(age<=0)continue;
      if(!wall&&!fan&&age<.4){
        const height=(1-age/.4)*150;
        paintMaterial('ice',x+height*.3,y-height,37,18,1.9,1);
        continue;
      }
      const growth=clamp((age-(wall||fan?0:.4))*6), size=(wall?53:fan?32:42)*growth;
      paintMaterial('ice',x,y,size,size*(wall?1.23:.86),i*2.4,clamp((2.92-t)*2)*(fan?.75:1));
    }
  }else{
    const u=clamp(t/.5),x=origin.x+(target.x-origin.x)*u,y=origin.y+(target.y-origin.y)*u;
    if(t<.5){
      for(let j=0;j<12;j++){const v=clamp(u-j*.016);paintMaterial('ice',origin.x+(target.x-origin.x)*v,origin.y+(target.y-origin.y)*v,31-j,13-j*.7,angle,1-j/12)}
      paintMaterial('ice',x,y,46,22,angle,1);
    }
    iceRupture(target.x,target.y,t-.5,s.form==='pulse'?101:49);
  }
}
function acidCast(t,angle){
  const u=clamp(t/.53),x=origin.x+(target.x-origin.x)*u,y=origin.y+(target.y-origin.y)*u-43*Math.sin(u*Math.PI);
  if(t<.53){paintMaterial('acid',x,y,30,20,angle,1);return}
  const age=t-.53,spread=1-Math.exp(-age*8),fade=clamp((2.9-t)*2);
  paintMaterial('acid',target.x,target.y,147*spread,109*spread,.09,fade);
  for(let i=0;i<32;i++){
    const th=i*2.39996,life=.35+.44*random(i+12),v=clamp(age/life),dist=(35+random(i+75)*48)*v;
    const size=4+random(i+31)*11;
    paintMaterial('acid',target.x+Math.cos(th)*dist,target.y+Math.sin(th)*dist*.7-44*Math.sin(Math.PI*v),size*(.6+.5*v),size*(1.15-.6*v),th,fade);
  }
  for(let i=0;i<16;i++){
    const phase=(age*.95+random(i+61))%1, th=i*2.4, r=random(i+72)*48*spread;
    loop(target.x+Math.cos(th)*r,target.y+Math.sin(th)*r*.65,phase*5,.69,0,20,'#d7ff70',fade*(1-phase)*spread*.65,.8);
  }
}
function spectralCast(s,t,dir){
  const missile=s.name==='Magic Missile',drain=s.name==='Vampiric Touch',bolt=s.form==='bolt';
  const lanes=G.lanes||(missile?3:1);
  for(let lane=0;lane<lanes;lane++){
    const age=t-lane*.15,travel=.59;
    if(age<0)continue;
    if(bolt){
      for(let j=12;j>=0;j--){
        const v=(age-j*.012)/travel;
        if(v<0||v>1)continue;
        const bow=(lane-1)*(missile?58:0)*Math.sin(Math.PI*v);
        const x=origin.x+(target.x-origin.x)*v-Math.sin(dir)*bow,y=origin.y+(target.y-origin.y)*v+Math.cos(dir)*bow;
        paintMaterial('shade',x,y,45-j*1.5,26-j,dir+.25*Math.sin(v*8),.9-j*.06);
      }
    }
    const a=age-(bolt?travel:.08);
    if(a<0)continue;
    const radius=s.name==='Circle of Death'?105:s.name==='Blight'?64:41,fade=clamp(a*9)*clamp((2.4-a)*1.25);
    for(let i=0;i<8;i++){
      const th=i*2.4+a*.65,r=radius*(.32+.52*random(i+9))*(1-Math.exp(-a*4));
      paintMaterial('shade',target.x+Math.cos(th)*r,target.y+Math.sin(th)*r*.77, radius*.97,radius*.7,th+.7+a*.4,fade*.8);
    }
    if(drain)for(let i=0;i<14;i++){
      const v=clamp((a-i*.048)/.8);
      paintMaterial('shade',target.x+(origin.x-target.x)*v,target.y+(origin.y-target.y)*v-24*Math.sin(v*Math.PI),26,14,dir,fade*Math.sin(Math.PI*v));
    }
  }
}
function electricCast(s,t){
  const sky=s.name==='Call Lightning'||s.name==='Storm of Vengeance';
  const start=sky?[target.x-37,-24]:[origin.x,origin.y],end=[target.x,target.y];
  const segments=[[start,end,0]];
  if(s.name==='Chain Lightning'&&G.chain)G.chain.forEach((p,i)=>segments.push([end,p,.18+i*.16]));
  else if(s.name==='Chain Lightning')for(let i=0;i<3;i++){
    const th=i*2.3-.9;
    segments.push([end,[end[0]+Math.cos(th)*70,end[1]+Math.sin(th)*59],.13+i*.04]);
  }
  for(const [from,to,delay] of segments){
    const age=t-delay-.12;
    if(age<0)continue;
    const pulse=age%(sky?.62:.39),amplitude=clamp(1-age/(sky?2.45:1.55))*Math.exp(-pulse*10);
    if(amplitude<.01)continue;
    const dx=to[0]-from[0],dy=to[1]-from[1],length=Math.hypot(dx,dy)||1,points=[];
    for(let i=0;i<=24;i++){
      const v=i/24,offset=(random(i+31*Math.floor(age*12))-.5)*Math.min(31,length*.25)*Math.sin(Math.PI*v);
      const x=from[0]+dx*v-dy/length*offset,y=from[1]+dy*v+dx/length*offset;points.push([x,y]);
      if(i%5===2)paintMaterial('spark',x,y,39,23,Math.atan2(dy,dx)+i,amplitude*.85);
    }
    path(points,'#3758ef',5,amplitude*.66);path(points,'#a9ccff',2.4,amplitude);path(points,'#f2ffff',.95,amplitude);
    const size=(s.name==='Shocking Grasp'?58:93)*(1+pulse);
    paintMaterial('spark',to[0],to[1],size,size,age*1.4,amplitude);
  }
}
function renderMaterialSpell(s,t){
  const kind=materialSpells.get(s.name);
  if(!kind||!materialAtlas.naturalWidth)return false;
  const angle=Math.atan2(target.y-origin.y,target.x-origin.x);
  ctx.save();
  try{
    ctx.globalCompositeOperation='screen';
    if(kind==='ice')frostCast(s,t,angle);
    if(kind==='acid')acidCast(t,angle);
    if(kind==='shade')spectralCast(s,t,angle);
    if(kind==='spark')electricCast(s,t);
  }finally{ctx.restore()}
  return true;
}

// Each strip follows the same volume from ignition through dissipation.
const castAtlas = new Image();

const attackStyles = new Map();
for (const [style, names] of Object.entries({
  shot:'Fire Bolt|Produce Flame|Scorching Ray|Guiding Bolt|Ray of Sickness',
  breath:'Burning Hands|Poison Spray',
  barrage:'Meteor Swarm|Fire Storm',
  pillar:'Sacred Flame|Flame Strike|Moonbeam',
  field:'Cloudkill|Incendiary Cloud|Wall of Fire|Flaming Sphere',
  rupture:'Shatter|Earthquake|Thunderwave|Sunburst',
  beam:'Sunbeam|Prismatic Spray'
})) for (const name of names.split('|')) attackStyles.set(name,style);

function volume(row,phase,x,y,w,h,angle,opacity){
  if(opacity<=.002||w<=0||h<=0)return;
  const frame=clamp(phase)*3,k=Math.floor(frame),mix=frame-k;
  const cell=castAtlas.naturalWidth/4;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  for(let i=0;i<2;i++){
    const weight=i?mix:1-mix;
    if(weight<.003)continue;
    ctx.globalAlpha=clamp(opacity*weight);
    ctx.drawImage(castAtlas,Math.min(3,k+i)*cell+.5,row*cell+.5,cell-1,cell-1,-w/2,-h/2,w,h);
  }
  ctx.restore();
}
function impact(x,y,a,r,row,seed){
  if(a<0||a>2)return;
  const grow=1-Math.exp(-a*11),fade=clamp((1.68-a)*1.3);
  const colors=['#ffc16c','#c3ab8d','#fff3ad','#b9ee58'];
  volume(row,clamp(a*.92),x,y,r*(.27+grow*1.65),r*(.3+grow*1.45),seed,fade);
  for(let i=0;i<27;i++){
    const u=a-random(i+seed)*.10,life=.35+random(i+47)*.83;
    if(u<0||u>=life)continue;
    const theta=i*2.39996+seed,speed=r*(.45+random(i+13)*.98),dist=speed*(1-Math.exp(-u*4.6));
    const dx=Math.cos(theta),dy=Math.sin(theta)*.78;
    const px=x+dx*dist,py=y+dy*dist-18*u+28*u*u;
    stroke(px,py,-dx*(1+7*Math.exp(-u*4)), -dy*(1+7*Math.exp(-u*4)),colors[row],.6+random(i+5),1-u/life);
  }
}
function offensiveShot(s,t,dir,row){
  const rays=G.lanes||(s.name==='Scorching Ray'?3:1);
  for(let i=0;i<rays;i++){
    const time=t-i*.16,launch=.19,flight=.48;
    if(time<0)continue;
    const lane=i-(rays-1)/2;
    const position=u=>{
      const bend=lane*30*Math.sin(u*Math.PI);
      return [origin.x+(target.x-origin.x)*u-Math.sin(dir)*bend,origin.y+(target.y-origin.y)*u+Math.cos(dir)*bend];
    };
    const size=s.name==='Produce Flame'?40:30;
    volume(row,.18,origin.x,origin.y,size,size,dir,time<launch?clamp(time*15):clamp(1-(time-launch)*6));
    for(let j=14;j>=0;j--){
      const u=(time-launch-j*.009)/flight;
      if(u<0||u>1)continue;
      const [x,y]=position(u),tail=1-j/15;
      volume(row,.1+j*.038,x,y,size*(.58+tail),size*(.32+.34*tail),dir,tail*.83);
    }
    impact(target.x,target.y,time-launch-flight,rays===3?39:row===2?65:52,row,4+i);
  }
}
function offensiveBreath(t,dir,row,length){
  for(let i=0;i<65;i++){
    const a=t-.055-random(i+47)*.84;if(a<=0||a>=1.55)continue;
    const v=1-Math.exp(-a*3.1),th=dir+(random(i+15)-.5)*.88;
    const r=length*v*(.2+.8*random(i+95)),size=(10+38*v)*(1+.25*random(i+3));
    volume(row,a*.65,origin.x+Math.cos(th)*r,origin.y+Math.sin(th)*r,size*1.28,size,th+i*.2,clamp(a*13)*clamp((1.55-a)*1.55)*.76);
  }
}
function fallingStars(s,t){
  const meteor=s.name==='Meteor Swarm',count=meteor?4:9;
  for(let i=0;i<count;i++){
    const a=t-i*(meteor?.24:.113),flight=meteor?.56:.35;
    const th=i*2.39996,rr=i===0?0:30+random(i+35)*56;
    const x=target.x+Math.cos(th)*rr,y=target.y+Math.sin(th)*rr*.74;
    if(a<0)continue;
    for(let j=8;j>=0;j--){
      const u=(a-j*.014)/flight;
      if(u<0||u>1)continue;
      const drop=1-u*u;
      volume(0,.14+j*.065,x-86*drop,y-196*drop,meteor?57-j*2:32-j,meteor?33-j:18-j*.6,1.15,.96-j*.09);
    }
    if(meteor&&a<=flight){
      const drop=1-(a/flight)**2,px=x-86*drop,py=y-196*drop;
      ctx.save();ctx.translate(px,py);ctx.rotate(1.15+a*2);
      ctx.beginPath();
      for(let j=0;j<10;j++){
        const ang=j*tau/10,r=8+random(i*17+j)*4;
        const vx=r*Math.cos(ang),vy=r*.76*Math.sin(ang);
        if(j)ctx.lineTo(vx,vy);else ctx.moveTo(vx,vy);
      }
      ctx.closePath();const crust=ctx.createLinearGradient(-11,-9,10,7);
      crust.addColorStop(0,'#ffb449');crust.addColorStop(.38,'#953d1b');crust.addColorStop(.7,'#3f2625');crust.addColorStop(1,'#ffbb51');
      ctx.globalAlpha=clamp(a*20);ctx.fillStyle=crust;ctx.fill();
      path([[-7,-3],[-1,-1],[2,4],[7,4]],'#ffba4d',1.2,clamp(a*20));ctx.restore();
    }
    const age=a-flight,r=meteor?73:48;
    if(age>0)volume(1,age*.65,x,y+5,r*(.6+Math.min(age,1)*2.6),r*(.4+Math.min(age,1)*1.75),i,clamp((1.88-age)*1.6)*.81);
    impact(x,y,age,r,0,i+2);
  }
}
function holyColumn(s,t){
  const moon=s.name==='Moonbeam', strike=s.name==='Flame Strike',width=moon?28:strike?40:19;
  const fade=clamp((t-.10)*7)*clamp(((moon?2.75:1.55)-t)*2.1);
  const x=target.x,y=target.y;
  ctx.save();ctx.translate(x,y);ctx.transform(1,0,.13,1,0,0);
  const color=moon?'190,219,255':'255,220,132';
  const g=ctx.createLinearGradient(-width,0,width,0);
  for(const [offset,alpha] of [[0,0],[.18,.16],[.45,.58],[.54,.65],[.81,.21],[1,0]])g.addColorStop(offset,'rgba('+color+','+alpha+')');
  ctx.fillStyle=g;for(let q=0;q<14;q++){ctx.globalAlpha=fade*Math.min(1,(14-q)/8);ctx.fillRect(-width,-(q+1)*30,width*2,30.5)}
  for(let i=0;i<24;i++){
    const v=(random(i+88)+t*(.55+random(i+17)))%1,l=2+random(i+31)*22;
    stroke((random(i+22)-.5)*width*1.8,-v*230,0,-l,'rgb('+color+')',.7,fade*Math.sin(Math.PI*v));
  }
  ctx.restore();
  if(moon){
    for(let i=0;i<3;i++)loop(x,y,22+i*6,.42,0,60,'#d7eaff',fade*(.65-i*.15),1);
    glow(x,y,46,fade*.9,[[0,'#e4faff'],[.25,'#aad7ffbb'],[1,'#7899ff00']]);
  }else impact(x,y,t-.23,strike?71:40,strike?0:2,2);
}
function offensiveField(s,t,dir){
  const wall=s.name==='Wall of Fire',orb=s.name==='Flaming Sphere',gas=s.name==='Cloudkill';
  const fade=clamp(t*4)*clamp((2.96-t)*2.4);
  if(orb){
    const u=clamp(t/.78),x=origin.x+(target.x-origin.x)*u,y=origin.y+(target.y-origin.y)*u;
    volume(0,.32+.14*Math.sin(t*5),x,y-8*Math.sin(Math.PI*u),78,78,t*.78,fade);
    impact(x,y,t-.78,40,0,9);return;
  }
  for(let i=0;i<(wall?22:30);i++){
    const k=wall?(i-10.5)/10.5:Math.sqrt(random(i+54)),age=t-Math.abs(k)*.35;
    if(age<=0)continue;
    const a=i*2.39996+age*.16,r=78*k*(1-Math.exp(-age*2.3));
    const x=target.x+(wall?-Math.sin(dir)*k*103:Math.cos(a)*r);
    const y=target.y+(wall?Math.cos(dir)*k*103:Math.sin(a)*r*.75);
    const wave=.5+.5*Math.sin(age*3.6+i*2),size=(wall?36:62)*(1+.24*wave)*clamp(age*4);
    volume(gas?3:0,.14+.43*wave,x,y-(wall?11:0),size,size*(wall?1.55:.91),wall?-.05*Math.cos(i):a,fade*.84);
  }
}
function groundShock(s,t,dir){
  const wave=s.name==='Thunderwave',sun=s.name==='Sunburst',quake=s.name==='Earthquake';
  const x=wave?origin.x:target.x,y=wave?origin.y:target.y,a=t-.18;
  if(a<0)return;
  const age=quake?a% .79:a,power=quake?clamp((2.8-a)*.8):1;
  const radius=(quake?118:wave?132:94)*(1-Math.exp(-age*4.8));
  if(!wave)impact(x,y,a,sun?104:54,sun?2:1,12);
  const points=[];
  for(let i=0;i<=52;i++){
    const th=wave?dir+(i/52-.5)*1.85:i/52*tau;
    points.push([x+radius*Math.cos(th),y+radius*Math.sin(th)*(wave?1:.78)]);
    if(i%2|| (i===52&&!wave))continue;
    const size=(sun?20:29)*(1+age*.6);
    volume(sun?2:1,age*.95,x+radius*Math.cos(th),y+radius*Math.sin(th)*(wave?1:.78),size,size*.73,th,power*clamp((1.21-age)*1.65)*clamp(age*16)*.76);
  }
  path(points,sun?'#fff7b6':'#d6d5bd',2.4,Math.exp(-age*4)*power);
  if(quake||s.name==='Shatter'){
    const strength=clamp((2.8-a)*1.25);
    for(let i=0;i<13;i++){
      const fissure=[],reach=(quake?87:52)*(.5+.5*random(i+32))*(1-Math.exp(-a*6));
      for(let j=0;j<=7;j++){
        const angle=i*2.39996+(random(i*11+j+8)-.5)*.24,r=reach*j/7;
        fissure.push([x+r*Math.cos(angle),y+r*Math.sin(angle)*.76]);
      }
      path(fissure,'#a49d83',1.8,strength*.52);
      path(fissure.map(([px,py])=>[px,py+.65]),'#10191a',1.45,strength*.95);
    }
  }
}
function directedLight(s,t,dir,len){
  const prism=s.name==='Prismatic Spray',colors=prism?['#ff544d','#ff9d47','#fff481','#90feaf','#65e8ff','#939dff','#de89ff']:['#fff2a1'];
  for(let i=0;i<colors.length;i++){
    const th=dir+(i-(colors.length-1)/2)*.116,a=t-.15-i*.025;
    if(a<=0)continue;
    const power=clamp(a*13)*clamp((1.46-a)*2.3),reach=len*clamp(a*5),dx=Math.cos(th),dy=Math.sin(th);
    for(const [w,alpha] of [[19,.09],[8,.29],[2,.95]])stroke(origin.x,origin.y,dx*reach,dy*reach,colors[i],w,power*alpha);
    const x=origin.x+dx*reach,y=origin.y+dy*reach;
    if(prism)glow(x,y,23,power,[[0,'#ffffff'],[.19,colors[i]],[1,colors[i]+'00']]);
    else volume(2,.25+.16*Math.sin(a*7),x,y,89,80,a*.3,power);
  }
}
function cinematicAttack(s,t){
  const style=attackStyles.get(s.name);
  if(!style||!castAtlas.naturalWidth)return false;
  const dx=target.x-origin.x,dy=target.y-origin.y,dir=Math.atan2(dy,dx),len=Math.hypot(dx,dy);
  ctx.save();
  try{
    switch(style){
      case 'shot':offensiveShot(s,t,dir,s.name==='Guiding Bolt'?2:s.name==='Ray of Sickness'?3:0);break;
      case 'breath':offensiveBreath(t,dir,s.name==='Poison Spray'?3:0,Math.max(46,Math.min(255,len)));break;
      case 'barrage':fallingStars(s,t);break;
      case 'pillar':holyColumn(s,t);break;
      case 'field':offensiveField(s,t,dir);break;
      case 'rupture':groundShock(s,t,dir);break;
      case 'beam':directedLight(s,t,dir,len);break;
    }
  }finally{ctx.restore()}
  return true;
}


/* --- obrazy: wczytywane leniwie z serwera (art/fx); bez nich rdzeń rysuje proceduralnie --- */
const base=(()=>{try{return new URL('./art/fx/',location.href).href}catch(e){return 'art/fx/'}})();
let loading=0;
function load(){if(loading)return;loading=1;fireImage.src=base+'grim-fire.webp';materialAtlas.src=base+'grim-material.webp';castAtlas.src=base+'grim-cast.webp'}
/* --- promień „śladu na ziemi” każdego efektu w jednostkach grimuara (zmierzony automatycznie, 90% jasności) --- */
const NAT={'Shocking Grasp':18,'Ray of Frost':26,'Lightning Bolt':29,'Call Lightning':29,'Eldritch Blast':29,'Magic Missile':29,'Chill Touch':29,'Vampiric Touch':29,'Finger of Death':29,'Storm of Vengeance':29,'Mage Hand':30,'Scorching Ray':32,'Flaming Sphere':32,'Sacred Flame':32,'Sunbeam':32,'Feather Fall':32,'Moonbeam':35,'See Invisibility':35,'True Strike':35,'Grease':35,'Create or Destroy Water':36,'Spiritual Weapon':38,'Flame Blade':38,'Beacon of Hope':38,'Silence':39,'Continual Flame':39,'Create Food and Water':40,'Knock':40,'False Life':40,'Guidance':41,'Spare the Dying':41,'Arcane Lock':41,'Light':42,'Fly':42,'Fire Bolt':43,'Produce Flame':43,'Ray of Sickness':43,'Dancing Lights':44,'Ray of Enfeeblement':44,'Blight':44,'Arcane Eye':44,'Bestow Curse':45,'Remove Curse':45,'Bless':46,'Mass Healing Word':46,'Mass Cure Wounds':46,'Mass Heal':46,'Arcane Sword':46,'Cure Wounds':47,'Healing Word':47,'Mirror Image':47,'Shield':49,'Druidcraft':49,'Insect Plague':49,'Misty Step':50,'Lesser Restoration':50,'Acid Splash':50,'Freezing Sphere':51,'Daylight':53,'Revivify':53,'Entangle':53,'Detect Poison and Disease':53,'Detect Evil and Good':53,'Barkskin':53,'Dimension Door':54,'Flame Strike':55,'Guiding Bolt':55,'Poison Spray':55,'Web':55,'Detect Magic':55,'Burning Hands':56,'Spike Growth':57,'Teleportation Circle':59,'Greater Restoration':59,'Heal':62,'Plant Growth':62,'Stoneskin':62,'Spirit Guardians':63,'Reverse Gravity':63,'Teleport':64,'Prismatic Spray':64,'Ice Storm':65,'Gust of Wind':70,'Gate':71,'Circle of Death':74,'Fog Cloud':77,'Chain Lightning':78,'Dispel Magic':80,'Sleet Storm':81,'Incendiary Cloud':82,'Cloudkill':82,'Wall of Thorns':86,'Sunburst':87,'Counterspell':88,'Wall of Force':88,'Blade Barrier':88,'Stinking Cloud':89,'Fire Storm':90,'Shatter':95,'Wall of Ice':97,'Wall of Fire':100,'Earthquake':119,'Meteor Swarm':121,'Fireball':165};
/* czary, które biją od rzucającego (stożek/fala) — skala wg długości: grimuar rysuje stożek najdalej na ~250 jednostek (REACH) */
const FROM_CASTER=new Set(['Burning Hands','Cone of Cold','Gust of Wind','Prismatic Spray','Sunbeam','Thunderwave','Poison Spray']);
/* moment trafienia (s) — dla dźwięku, odrzutu i liczb */
function hitAt(sp){const n=sp.name,st=attackStyles.get(n),mk=materialSpells.get(n),f=sp.form;
  if(st==='shot')return .67;if(st==='barrage')return .62;if(st==='pillar')return .22;if(st==='rupture')return .25;if(st==='beam')return .22;if(st==='breath')return .3;if(st==='field')return n==='Flaming Sphere'?.78:.35;
  if(mk==='ice')return f==='bolt'?.5:.45;if(mk==='acid')return .53;if(mk==='shade')return f==='bolt'?.6:.15;if(mk==='spark')return .16;
  if(n==='Fireball')return .55;if(f==='bolt')return .55;if(f==='sky')return .5;return .3}
/* --- jeden efekt: kotwica (punkt 0,0 grimuara na mapie), skala s (px mapy na jednostkę), punkty w jednostkach --- */
const TOP=330;
function make(sp,O,T,s,opt){opt=opt||{};const ax=T.x-400*s,ay=T.y-TOP*s,L=p=>({x:(p.x-ax)/s,y:(p.y-ay)/s});
  return{sp,s,ax,ay,o:L(O),t:L(T),single:opt.single?1:0,lanes:opt.lanes||0,chain:opt.chain?opt.chain.map(L).map(p=>[p.x,p.y]):null,bc:null,bb:null,slow:0,slowN:0}}
function paint(E,c,t){ctx=c;origin.x=E.o.x;origin.y=E.o.y;target.x=E.t.x;target.y=E.t.y;G.single=E.single;G.lanes=E.lanes;G.chain=E.chain;c.save();
  try{const sp=E.sp;if(!cinematicAttack(sp,t)&&!renderMaterialSpell(sp,t)){castFrame(sp,t);detail(sp,t);enhancement(sp,t);emblem(sp,t)}}
  finally{c.restore();G.single=0;G.lanes=0;G.chain=null}}
/* klatka: poświata z małego płótna (rozmyta), potem ostry efekt prosto na płótnie efektów mapy */
function draw(E,c,t){const k=(typeof VX!=='undefined'&&VX.k)||1,t0=performance.now();
  if(!E.slow){try{bloom(E,c,t,k)}catch(e){E.slow=1}}
  c.save();c.translate(E.ax,E.ay);c.scale(E.s,E.s);try{paint(E,c,t)}finally{c.restore()}
  if(performance.now()-t0>24&&++E.slowN>4)E.slow=1}
function bloom(E,c,t,k){const pad=300,minX=Math.min(E.o.x,E.t.x)-pad,minY=Math.min(E.o.y,E.t.y)-TOP,maxX=Math.max(E.o.x,E.t.x)+pad,maxY=Math.max(E.o.y,E.t.y)+pad;
  const Wu=maxX-minX,Hu=maxY-minY,r=Math.min(E.s*k/5,560/Wu,560/Hu);if(r<=0)return;const W=Math.ceil(Wu*r),H=Math.ceil(Hu*r);
  if(!E.bc)E.bc=document.createElement('canvas');const b=E.bc;if(b.width!==W||b.height!==H){b.width=W;b.height=H}
  const g=b.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.filter='none';g.clearRect(0,0,W,H);
  g.setTransform(r,0,0,r,-minX*r,-minY*r);paint(E,g,t);
  if(!E.bb){E.bb=document.createElement('canvas')}const bb=E.bb;if(bb.width!==W||bb.height!==H){bb.width=W;bb.height=H}
  const h=bb.getContext('2d');h.setTransform(1,0,0,1,0,0);h.clearRect(0,0,W,H);h.filter='blur(2px)';h.drawImage(b,0,0);h.filter='none';
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.74;c.drawImage(bb,E.ax+minX*E.s,E.ay+minY*E.s,Wu*E.s,Hu*E.s);c.restore()}
function free(E){if(E.bc){E.bc.width=E.bc.height=0;E.bc=null}if(E.bb){E.bb.width=E.bb.height=0;E.bb=null}}
return{spells,load,hitAt,make,draw,free,NAT,FROM_CASTER,G}
})();

const REACH=250;
/* --- ustawienie: kinowe animacje czarów (domyślnie włączone) --- */
const grimOn=()=>{try{return localStorage.getItem('gvGrim')!=='0'}catch(e){return true}};
const grimSp=a=>{const def=getSpell(a.sid)||{};return GRIM.spells.get(def.name)||null};
/* skala: obszar czaru → promień śladu; pojedynczy cel → ok. ¾ pola (×rozmiar tokenu) */
function grimScale(sp,R){const n=GRIM.NAT[sp.name]||50;return Math.max(S.grid/110,Math.min(S.grid/5,R/n))}
const grimCells=id=>{const t=tokById(id);try{return t?Math.max(1,tokCells(t)):1}catch(e){return 1}};
function grimPlay(sp,O,T,s,opt){GRIM.load();const E=GRIM.make(sp,O,T,s,opt);FX_({dur:3,draw:(c,k)=>GRIM.draw(E,c,k*3),end:()=>GRIM.free(E)});return GRIM.hitAt(sp)*1000}
/* odrzut, unik, liczby — jak w zwykłych animacjach */
function grimImpact(id,C,out,dmg,crit,ty,k){const p=ctr2(id);if(!p)return;if(out==='miss'){dodge(id,C||p);sfx('miss');return}
  if(C)knock(id,C,crit?16:9);sfx(crit?'crit':typeSfx(ty));if(dmg)vNum(p,'-'+dmg,crit?'#ffd24a':'#fff',k||0);if(crit){vText(p,tr('critBig'),'#ffd24a',30);aShake()}}
function grimCast(a){
  if(!grimOn()||reduceMo||ANIM!=='full')return false;const sp=grimSp(a);if(!sp)return false;
  const def=getSpell(a.sid)||{},ty=a.type||def.type||'force',heal=a.type==='healing'||a.type==='temphp',g=a.geo;
  const C=ctr2(a.leap&&a.from?a.from:a.cid),ids=(a.ids||[]).filter(id=>ctr2(id)),one=S.grid*.75;
  const near=T=>({x:T.x-S.grid*2.2,y:T.y+S.grid*.6});
  const dmgOf={};(a.per||[]).forEach(x=>{if(x&&typeof x.dmg==='number')dmgOf[x.id]=x.dmg});
  /* 1) obszar: koło / sześcian */
  if(g&&(g.sh==='circle'||g.sh==='cube')&&!(heal&&ids.length)){const T=g.sh==='cube'?{x:g.x+g.s/2,y:g.y+g.s/2}:{x:g.x,y:g.y},rad=g.sh==='cube'?g.s*.62:g.r;
    if(GRIM.FROM_CASTER.has(sp.name)&&C){const dx=T.x-C.x,dy=T.y-C.y,d=Math.hypot(dx,dy)||1,L=Math.max(S.grid*1.5,d+rad),s=L/REACH;
      const ht=grimPlay(sp,C,{x:C.x+dx/d*L,y:C.y+dy/d*L},s);setTimeout(()=>{sfx(typeSfx(ty));ids.forEach(id=>{if(C&&!heal)knock(id,C,8)})},ht);return true}
    const ht=grimPlay(sp,C||near(T),T,grimScale(sp,rad));
    setTimeout(()=>{sfx(ty==='fire'?'boom':heal?'heal':typeSfx(ty));if(rad>S.grid*2.4&&!heal)aShake();ids.forEach(id=>{if(!heal)knock(id,T,8)})},ht);return true}
  /* 2) stożek / linia */
  const cone=def.shape==='cone',line=def.shape==='line';
  if((cone||line||GRIM.FROM_CASTER.has(sp.name))&&C&&!(a.atk&&a.atk.length>1)){
    let ex,ey;if(g&&(g.sh==='cone'||g.sh==='line')){ex=g.ex;ey=g.ey}
    else{const tg=ids.map(ctr2).filter(Boolean),far=tg.length?tg.reduce((m,p)=>Math.hypot(p.x-C.x,p.y-C.y)>Math.hypot(m.x-C.x,m.y-C.y)?p:m,tg[0]):{x:C.x+S.grid*3,y:C.y};
      const len=cone||line?(def.size||15)*S.grid/5:Math.max(S.grid*2,Math.hypot(far.x-C.x,far.y-C.y)+S.grid*.4),an=Math.atan2(far.y-C.y,far.x-C.x);ex=C.x+Math.cos(an)*len;ey=C.y+Math.sin(an)*len}
    const L=Math.hypot(ex-C.x,ey-C.y)||S.grid*3,s=line&&!GRIM.FROM_CASTER.has(sp.name)?grimScale(sp,one*1.6):L/REACH;
    const T=line&&!GRIM.FROM_CASTER.has(sp.name)?{x:ex,y:ey}:{x:C.x+(ex-C.x)/L*REACH*s,y:C.y+(ey-C.y)/L*REACH*s};
    const ht=grimPlay(sp,C,T,s);setTimeout(()=>{sfx(typeSfx(ty));ids.forEach(id=>{if(!heal)knock(id,C,8)})},ht);return true}
  /* 3) wiele pocisków / promieni (Magic Missile, Scorching Ray, Eldritch Blast) — każdy osobno, po kolei */
  if(C&&a.atk&&(a.atk.length>1||def.rays)){const gap=/magic missile/i.test(sp.name)?150:/eldritch/i.test(sp.name)?300:230,cnt={};
    a.atk.forEach((x,i)=>{const id=x[0],out=x[4],dmg=x[5]||0,p=ctr2(id);if(!p)return;const k=cnt[id]=(cnt[id]||0)+1,miss=out==='miss',an=Math.atan2(p.y-C.y,p.x-C.x);
      const T=miss?{x:p.x+Math.cos(an+R(-.35,.35))*S.grid*1.4,y:p.y+Math.sin(an+R(-.35,.35))*S.grid*1.4}:p;
      setTimeout(()=>{const ht=grimPlay(sp,C,T,grimScale(sp,one*grimCells(id)),{lanes:1});sfx(typeSfx(ty));setTimeout(()=>grimImpact(id,C,out,dmg,out==='crit',ty,k-1),ht)},i*gap)});return true}
  /* 4) łańcuch (Chain Lightning) — pierwszy cel, potem przeskoki do prawdziwych celów */
  if(C&&/chain lightning/i.test(sp.name)&&ids.length>1&&!a.atk){const sv={};(a.sv||[]).forEach(x=>sv[x[0]]=x[3]);const T=ctr2(ids[0]),rest=ids.slice(1).map(ctr2).filter(Boolean);
    const ht=grimPlay(sp,C,T,grimScale(sp,one*1.6*grimCells(ids[0])),{chain:rest});
    ids.forEach((id,i)=>setTimeout(()=>{const pass=!!sv[id],d=dmgOf[id];knock(id,i?T:C,pass?4:10);sfx(typeSfx(ty));if(typeof d==='number'&&d)vNum(ctr2(id)||T,'-'+(pass?Math.floor(d/2):d),'#fff',0)},ht+(i?180+i*160:0)));return true}
  /* 5) cele pojedyncze (albo rzucający, gdy brak celu) */
  const hits={};(a.atk||[]).forEach(x=>{hits[x[0]]=x});const list=ids.length?[...new Set(ids)]:(C?[a.leap&&a.from?a.from:a.cid]:[]);if(!list.length)return false;
  list.forEach((id,i)=>{const p=ctr2(id);if(!p)return;const h=hits[id],out=h?h[4]:null,miss=out==='miss',an=C?Math.atan2(p.y-C.y,p.x-C.x):0;
    const T=miss?{x:p.x+Math.cos(an+R(-.4,.4))*S.grid*1.3,y:p.y+Math.sin(an+R(-.4,.4))*S.grid*1.3}:p;
    setTimeout(()=>{const ht=grimPlay(sp,C||near(T),T,grimScale(sp,one*grimCells(id)),{single:list.length>1});if(!heal&&sp.form==='bolt')sfx('shoot');
      setTimeout(()=>{if(heal){sfx('heal');return}if(!def.dice&&!a.type){sfx(typeSfx(ty));return}grimImpact(id,C,out,h?h[5]:dmgOf[id],out==='crit',ty,0)},ht)},i*140)});
  return true}
{const _ac=animCast;animCast=function(a){try{if(grimCast(a))return}catch(e){console.error('grim',e)}return _ac(a)}}
/* atlasy w tle po starcie strony — pierwszy czar od razu w pełnej jakości */
setTimeout(()=>{if(grimOn()&&!reduceMo)(window.requestIdleCallback||(f=>setTimeout(f,0)))(()=>GRIM.load())},4000);
/* ustawienia: okno 🎚 Ustawienia, nad dźwiękami */
{const _lo92=lookOpen;lookOpen=function(){_lo92.apply(this,arguments);const m=$('#lookBox');if(!m||$('#grimSel'))return;
  const s=hE('select');s.id='grimSel';[['on',tr('grOn')],['off',tr('grOff')]].forEach(([v,t])=>s.append(new Option(t,v)));s.value=grimOn()?'on':'off';
  s.onchange=()=>{try{localStorage.setItem('gvGrim',s.value==='on'?'1':'0')}catch(e){}if(s.value==='on')GRIM.load()};
  const l=hE('label',{className:'smRow'},hE('span',{textContent:tr('grMode')}),s);l.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px';
  const rows=[hE('h4',{textContent:tr('grH')}),l,hE('div',{className:'smd',textContent:tr('grNote')})];
  const snd=[...m.querySelectorAll('h4')].find(h=>h.textContent===tr('lookSnd'));rows.forEach(r=>snd?m.insertBefore(r,snd):m.append(r))}}
addI18n({grH:'Spells',grMode:'Spell animations',grOn:'Cinematic',grOff:'Classic (lighter)',grNote:'Cinematic animations cover SRD spells; other spells use the classic effects. Turning animations off in the toolbar turns these off too.'},
 {grH:'Czary',grMode:'Animacje czarów',grOn:'Kinowe',grOff:'Klasyczne (lżejsze)',grNote:'Kinowe animacje obejmują czary z SRD; pozostałe czary mają klasyczne efekty. Wyłączenie animacji na pasku wyłącza też te.'});
