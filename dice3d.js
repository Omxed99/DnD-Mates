import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/+esm';
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js/+esm';
import * as C from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js';

const step = 1 / 120, limit = 480, tau = 2 * Math.PI;
// Strojenie wyglądu i rzutu (rozmiar kości, odbicia, celowanie w środek, jasność).
const TUNE = {view:17, viewPer:5, rest:.45, height:3.4, up:1.2, aim:2.6, shift:.12, speed0:2, speedK:1.05,
  slide:.8, spin:.95, g:44, sleep:.8, exposure:.82, env:.5, key:2.1, fill:.8};
const sides = [4, 6, 8, 10, 12, 20, 100];
const themes = {
  ivory: ['#e7d4ae', '#fdf4d7', '#302018', .28, .02, 0],
  obsidian: ['#171823', '#464053', '#f5daa0', .17, .12, 0],
  ruby: ['#780f32', '#e95767', '#fff1cb', .18, .03, .17],
  sapphire: ['#113869', '#509dc9', '#fff3ce', .18, .04, .18],
  emerald: ['#115548', '#61b79a', '#fff2bf', .19, .04, .17],
  'gold-metal': ['#b4843d', '#f1d392', '#241a12', .24, .91, 0],
  bone: ['#ccba98', '#f4e3ba', '#3e3027', .58, 0, 0],
  marble: ['#e5e3db', '#59636a', '#281f27', .24, .02, 0],
  galaxy: ['#151531', '#805f99', '#fff1c8', .2, .14, 0]
};
const vec = (x, y, z) => new T.Vector3(x, y, z);
const quat = () => new T.Quaternion();
const models = new Map();
const digit = (s, value) => s === 10 ? value % 10 : value;

function generator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let x = Math.imul(state ^ state >>> 15, 1 | state);
    x ^= x + Math.imul(x ^ x >>> 7, 61 | x);
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
}

function vertices(s) {
  const p = [], signs = [-1, 1], phi = (1 + Math.sqrt(5)) / 2;
  for (const a of signs) for (const b of signs) {
    if (s === 4) p.push(vec(a, b, a * b));
    if (s === 6 || s === 12) for (const c of signs) p.push(vec(a, b, c));
    if (s === 12 || s === 20) {
      const t = s === 12 ? a / phi : a;
      p.push(vec(0, t, b * phi), vec(t, b * phi, 0), vec(b * phi, 0, t));
    }
  }
  if (s === 8) for (const a of signs) p.push(vec(a, 0, 0), vec(0, a, 0), vec(0, 0, a));
  if (s === 10) {
    // Biegun i dwa pierścienie tworzą współpłaszczyznowe deltoidy.
    const h = .115, c = Math.cos(Math.PI / 5);
    const pole = h * (1 + c) / (1 - c);
    p.push(vec(0, pole, 0), vec(0, -pole, 0));
    for (let i = 0; i < 10; i++) p.push(vec(Math.cos(i * tau / 10), i % 2 ? -h : h, Math.sin(i * tau / 10)));
  }
  const scale = 1 / Math.max(...p.map(v => v.length()));
  return p.map(v => v.multiplyScalar(scale));
}

function frame(n, tangent) {
  const y = tangent.clone().addScaledVector(n, -n.dot(tangent)).normalize();
  const x = vec().crossVectors(y, n);
  return quat().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, n));
}

function model(s) {
  if (models.has(s)) return models.get(s);
  const p = vertices(s), faces = [], normals = [], known = new Set();
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) for (let k = j + 1; k < p.length; k++) {
    const n = p[j].clone().sub(p[i]).cross(p[k].clone().sub(p[i])).normalize();
    if (n.dot(p[i]) < 0) n.negate();
    const d = p.map(v => n.dot(v) - n.dot(p[i]));
    if (n.lengthSq() < .9 || Math.max(...d) > 1e-6) continue;
    const ids = p.map((_, a) => a).filter(a => Math.abs(d[a]) < 1e-6);
    const key = ids.join(',');
    if (known.has(key)) continue;
    known.add(key);
    const center = vec().addScaledVector(n, n.dot(p[i]));
    const x = p[ids[0]].clone().sub(center).normalize(), y = vec().crossVectors(n, x);
    ids.sort((a, b) => Math.atan2(y.dot(p[a]), x.dot(p[a])) - Math.atan2(y.dot(p[b]), x.dot(p[b])));
    faces.push(ids);
    normals.push(n);
  }
  const axes = s === 4 ? p : normals;
  const labels = Array(axes.length).fill(null);
  let next = s === 10 ? 0 : 1;
  for (let i = 0; i < axes.length; i++) {
    if (labels[i] !== null) continue;
    labels[i] = next++;
    if (s !== 4) {
      const opposite = axes.findIndex(n => n.dot(axes[i]) < -.99999);
      labels[opposite] = (s === 10 ? 9 : s + 1) - labels[i];
    }
  }
  // Każda zapamiętana rotacja przenosi również wszystkie wierzchołki bryły.
  const markers = i => s === 4 ? p.filter((_, j) => j !== i) : faces[i].map(j => p[j]);
  const reference = frame(axes[0], markers(0)[0]).invert();
  const rotations = axes.map((n, i) => {
    for (const v of markers(i)) {
      const q = frame(n, v).multiply(reference);
      if (p.every(a => {
        const b = a.clone().applyQuaternion(q);
        return p.some(c => c.distanceToSquared(b) < 1e-9);
      })) return q;
    }
    throw Error('Invalid solid symmetry');
  });
  const shape = new C.ConvexPolyhedron({vertices:p.map(v => new C.Vec3(v.x,v.y,v.z)), faces});
  // Osie równoległe dają ten sam test rozdzielający niezależnie od znaku.
  const distinct = (v,i,all) => !all.slice(0,i).some(u => Math.abs(u.dot(v))>.999999);
  shape.uniqueAxes=shape.faceNormals.filter(distinct);
  shape.uniqueEdges=shape.uniqueEdges.filter(distinct);
  const data = {s, p, faces, normals, axes, labels, rotations, shape};
  models.set(s, data);
  return data;
}

function top(m, q) {
  const up = vec(0, 1, 0).applyQuaternion(q.clone().invert());
  let best = 0;
  for (let i = 1; i < m.axes.length; i++) if (up.dot(m.axes[i]) > up.dot(m.axes[best])) best = i;
  return best;
}

function requests(dice, random) {
  if (!Array.isArray(dice)) throw Error('Expected an array of dice');
  const parts = [], values = [];
  dice.forEach(({s, v, theme}, index) => {
    if (!sides.includes(s)) throw Error('Unsupported die: ' + s);
    if (v !== undefined && (!Number.isInteger(v) || v < 1 || v > s)) throw Error('Invalid forced result');
    if (theme !== undefined && !Object.hasOwn(themes, theme)) throw Error('Unknown theme');
    const value = v ?? (1 + Math.floor(random() * s));
    values.push(value);
    function add(type, target, tens = false) {
      parts.push({m:model(type), target, tens, index, theme});
    }
    if (s === 100) {
      add(10, Math.floor(value % 100 / 10), true);
      add(10, value % 10);
    } else add(s, digit(s, value));
  });
  return {parts, values};
}

function cameraFor(aspect, count) {
  const camera = new T.PerspectiveCamera(32, aspect, .1, 500);
  const distance = Math.max(TUNE.view, Math.sqrt(count) * TUNE.viewPer) / (Math.min(1, aspect) * Math.tan(16 * Math.PI / 180) * 2);
  const angle = 65 * Math.PI / 180;
  camera.position.set(0, distance * Math.sin(angle), distance * Math.cos(angle));
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
}

function boundary(camera) {
  const corners = [[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,y]) => {
    const ray = vec(x,y,.5).unproject(camera).sub(camera.position);
    return camera.position.clone().addScaledVector(ray, -camera.position.y / ray.y);
  });
  return corners.map((a,i) => {
    const b = corners[(i+1)%4], delta = b.clone().sub(a);
    return {a, b, normal:vec(-delta.z,0,delta.x).normalize()};
  });
}

class TableBroadphase extends C.SAPBroadphase {
  needBroadphaseCollision(a,b) {
    if (!super.needBroadphaseCollision(a,b)) return false;
    const plane=a.inward?a:b.inward?b:null;
    if (!plane) return true;
    const other=plane===a?b:a;
    return plane.inward.dot(other.position)-plane.offset<=other.boundingRadius+.015;
  }
}

function simulate(parts, camera, opts, random) {
  const world = new C.World({gravity:new C.Vec3(0,-TUNE.g,0), allowSleep:true});
  world.broadphase = new TableBroadphase(world);
  world.solver.iterations = 6;
  const contact = world.defaultContactMaterial;
  contact.friction = .44;
  contact.restitution = TUNE.rest;
  contact.contactEquationStiffness = 2e7;
  const edges = boundary(camera), impacts = [];
  function plane(point, n, group, kind) {
    const body = new C.Body({mass:0, shape:new C.Plane(), collisionFilterGroup:group, collisionFilterMask:1});
    body.position.set(point.x,point.y,point.z);
    body.quaternion.setFromVectors(new C.Vec3(0,0,1), new C.Vec3(n.x,n.y,n.z));
    body.kind = kind;
    body.inward = new C.Vec3(n.x,n.y,n.z);
    body.offset = body.inward.dot(body.position);
    world.addBody(body);
  }
  plane(vec(), vec(0,1,0), 2, 'table');
  edges.forEach((e,i) => plane(e.a.clone().addScaledVector(e.normal,.32), e.normal, 4 << i, 'wall'));
  const names = ['top','right','bottom','left'];
  const side = names.includes(opts.from) ? names.indexOf(opts.from) : Math.floor(random()*4);
  const gate = edges[side], gateBit = 4 << side;
  const lanes = Math.max(1, Math.floor(gate.a.distanceTo(gate.b) / 2.45));
  const across = edges[(side+2)%4].a.clone().sub(gate.a).dot(gate.normal);
  let tick = 0, loudest = null;
  // Garść kości startuje skupiona przy środku krawędzi i leci w stronę środka stołu.
  const edgeLen = gate.a.distanceTo(gate.b), cols = Math.min(lanes, Math.max(2, Math.ceil(Math.sqrt(parts.length))));
  const aim = vec((random()-.5)*TUNE.aim, 0, (random()-.5)*TUNE.aim*.6);
  const bodies = parts.map(({m},i) => {
    const row = Math.floor(i / cols);
    const occupied = Math.min(cols, parts.length-row*cols);
    const t = .5 + TUNE.shift*(random()-.5) + ((i%cols+.5)/occupied-.5)*occupied*2.3/edgeLen + (random()-.5)*.15/edgeLen;
    const start = gate.a.clone().lerp(gate.b,t).addScaledVector(gate.normal,-1.7-row*2.15);
    const body = new C.Body({mass:1, shape:m.shape, collisionFilterGroup:1, collisionFilterMask:63 ^ gateBit,
      linearDamping:.29, angularDamping:.32, sleepSpeedLimit:TUNE.sleep, sleepTimeLimit:.12});
    body.position.set(start.x,TUNE.height+random()*1.5,start.z);
    const u = random(), a = tau*random(), b = tau*random();
    body.quaternion.set(Math.sqrt(1-u)*Math.sin(a),Math.sqrt(1-u)*Math.cos(a),Math.sqrt(u)*Math.sin(b),Math.sqrt(u)*Math.cos(b));
    // Kierunek: od miejsca startu do punktu w pobliżu środka (każda kość z małym rozrzutem).
    const goal = aim.clone().add(vec((random()-.5)*1.6,0,(random()-.5)*1.6)), dir = goal.sub(start).setY(0);
    const dist = dir.length(); dir.normalize();
    const speed = TUNE.speed0 + dist*(TUNE.speedK+.18*random()) + row*1.2;
    body.velocity.set(dir.x*speed,TUNE.up+2*random(),dir.z*speed);
    body.angularVelocity.set(...Array.from({length:3}, () => (random()<.5?-1:1)*(4+random()*10)));
    body.addEventListener('collide', ({contact,body:other}) => {
      const strength = Math.min(1, Math.abs(contact.getImpactVelocityAlongNormal()) / 17);
      if (strength > .16 && (!loudest || strength > loudest.strength)) loudest = {tick,strength,kind:other.kind || 'die'};
    });
    world.addBody(body);
    return body;
  });
  const stride = 7*bodies.length, track = new Float32Array((limit+1)*stride);
  function record() {
    let k = tick*stride;
    for (const b of bodies) {
      const p = b.position, q = b.quaternion;
      track[k++]=p.x; track[k++]=p.y; track[k++]=p.z;
      track[k++]=q.x; track[k++]=q.y; track[k++]=q.z; track[k++]=q.w;
    }
  }
  record();
  while (tick < limit) {
    tick++;
    loudest = null;
    world.step(step);
    // Opór toczenia i skręcania działa tylko podczas kontaktu z podłożem.
    for (const b of bodies) {
      if (b.position.y>1.08 || Math.abs(b.velocity.y)>3) { b.linearDamping=.29; b.angularDamping=.32; }
    }
    for (const c of world.contacts) {
      const b=c.bi.kind==='table'?c.bj:c.bj.kind==='table'?c.bi:null;
      if (b && Math.abs(b.velocity.y)<2.8) {
        b.linearDamping=TUNE.slide; b.angularDamping=TUNE.spin;
      }
    }
    for (const b of bodies) {
      if (!(b.collisionFilterMask & gateBit) &&
          (b.position.x-gate.a.x)*gate.normal.x+(b.position.z-gate.a.z)*gate.normal.z > 1.4) b.collisionFilterMask |= gateBit;
    }
    if (loudest) impacts.push(loudest);
    record();
    if (bodies.every(b => b.sleepState === C.Body.SLEEPING)) break;
  }
  const sym = parts.map(({m,target},i) => {
    const q = quat().fromArray(track,tick*stride+i*7+3).normalize();
    return m.rotations[top(m,q)].clone().multiply(m.rotations[m.labels.indexOf(target)].clone().invert());
  });
  return {tick, track, stride, sym, impacts};
}

// Wspólny atlas zawiera także cztery ściany czworościanu z cyframi przy wierzchołkach.
const size = 2048, cell = 256, blank = 63;
const tileUV = (tile,x,y) => [(tile%8+x)/8,1-(Math.floor(tile/8)+y)/8];
function surface(w,h=w) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  return canvas.getContext('2d',{willReadFrequently:true});
}
function layout(m,f) {
  const ids=m.faces[f], n=m.normals[f], points=ids.map(i=>m.p[i]);
  const center=points.reduce((a,b)=>a.add(b),vec()).divideScalar(ids.length);
  const y=points[0].clone().sub(center).normalize(), x=vec().crossVectors(y,n);
  const radius=Math.max(...points.map(p=>p.distanceTo(center)));
  return points.map(p=>[.5+.46*x.dot(p.clone().sub(center))/radius,.5-.46*y.dot(p.clone().sub(center))/radius]);
}
function atlas(renderer) {
  const ctx=surface(size);
  ctx.fillStyle='black'; ctx.fillRect(0,0,size,size);
  ctx.fillStyle='white'; ctx.strokeStyle='white';
  function glyph(text,x,y,height,angle=0) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    ctx.font='bold '+height+'px Georgia, serif';
    ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    const metrics=ctx.measureText(text);
    const baseline=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
    ctx.fillText(text,0,baseline);
    if (text==='6' || text==='9') ctx.fillRect(-height*.18,baseline+height*.065,height*.36,Math.max(2,height*.04));
    ctx.restore();
  }
  for (let i=0;i<35;i++) {
    ctx.save(); ctx.translate(i%8*cell, Math.floor(i/8)*cell);
    if (i<31) glyph(i<=20?String(i):String((i-21)*10).padStart(2,'0'),128,128,i<10?82:68);
    else {
      const m=model(4), f=i-31;
      layout(m,f).forEach(([x,y],j)=>{
        glyph(String(m.labels[m.faces[f][j]]),128+(x-.5)*cell*.54,128+(y-.5)*cell*.54,44,Math.atan2(x-.5,.5-y));
      });
    }
    ctx.restore();
  }
  const ink=new T.CanvasTexture(ctx.canvas);
  const height=ctx.getImageData(0,0,size,size).data;
  const normalPixels=new Uint8Array(size*size*4);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const k=4*(y*size+x);
    const dx=(height[k+(x<size-1?4:0)]-height[k-(x?4:0)])/230;
    const dy=(height[k-(y?size*4:0)]-height[k+(y<size-1?size*4:0)])/230;
    const len=dx || dy ? Math.hypot(dx,dy,1) : 1;
    normalPixels[k]=128+127*dx/len; normalPixels[k+1]=128+127*dy/len;
    normalPixels[k+2]=128+127/len; normalPixels[k+3]=255;
  }
  const normal=new T.DataTexture(normalPixels,size,size);
  normal.flipY=true;
  for (const tex of [ink,normal]) {
    tex.generateMipmaps=true; tex.minFilter=T.LinearMipmapLinearFilter; tex.magFilter=T.LinearFilter;
    tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); tex.needsUpdate=true;
  }
  return {ink,normal};
}

function geometry(m,tens) {
  const positions=[], normals=[], uvs=[], patches=[], rims=m.p.map(()=>[]);
  const edges=new Map(), empty=tileUV(blank,.5,.5);
  function triangle(a,b,c,na,nb,nc,ua=empty,ub=empty,uc=empty) {
    if (b.clone().sub(a).cross(c.clone().sub(a)).dot(na.clone().add(nb).add(nc))<0) {
      [b,c]=[c,b]; [nb,nc]=[nc,nb]; [ub,uc]=[uc,ub];
    }
    for (const p of [a,b,c]) positions.push(p.x,p.y,p.z);
    for (const n of [na,nb,nc]) normals.push(n.x,n.y,n.z);
    uvs.push(...ua,...ub,...uc);
  }
  const shrink=.934, radius=(1-shrink)*m.normals[0].dot(m.p[m.faces[0][0]]);
  const point=(i,n)=>m.p[i].clone().multiplyScalar(shrink).addScaledVector(n,radius);
  m.faces.forEach((ids,f)=>{
    const n=m.normals[f], label=m.labels[f], tile=m.s===4?31+f:tens?21+label:label;
    const uv=layout(m,f).map(([x,y])=>tileUV(tile,x,y));
    const start=positions.length/3;
    for(let i=1;i<ids.length-1;i++) triangle(point(ids[0],n),point(ids[i],n),point(ids[i+1],n),n,n,n,uv[0],uv[i],uv[i+1]);
    patches.push([start,positions.length/3-start]);
    ids.forEach((a,i)=>{
      const b=ids[(i+1)%ids.length], key=[Math.min(a,b),Math.max(a,b)].join(',');
      if (!edges.has(key)) edges.set(key,{a,b,ns:[]});
      edges.get(key).ns.push(n);
    });
  });
  for (const {a,b,ns:[u,v]} of edges.values()) {
    let n=u;
    for(let i=1;i<=4;i++) {
      const t=u.clone().lerp(v,i/4).normalize();
      triangle(point(a,n),point(b,n),point(a,t),n,n,t);
      triangle(point(b,n),point(b,t),point(a,t),n,t,t);
      for(const j of [a,b]) rims[j].push([n,t]);
      n=t;
    }
  }
  rims.forEach((pairs,i)=>{
    const axis=m.p[i].clone().normalize();
    for(const [a,b] of pairs) triangle(point(i,axis),point(i,a),point(i,b),axis,a,b);
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  g.computeBoundingSphere();
  return {g,patches};
}

function material(name, maps) {
  const [base, vein, ink, roughness, metalness, transmission]=themes[name];
  const mat=new T.MeshPhysicalMaterial({
    roughness, metalness, transmission, thickness:.9, ior:1.49,
    clearcoat:name==='bone'?.12:.88, clearcoatRoughness:.19,
    normalMap:maps.normal, normalScale:new T.Vector2(.85,.85)
  });
  const mode=name==='galaxy'?2:name==='marble'?1:0;
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      dye:{value:new T.Color(base)}, vein:{value:new T.Color(vein)}, paint:{value:new T.Color(ink)},
      letters:{value:maps.ink}, styleId:{value:mode}
    });
    shader.vertexShader='varying vec3 stone; varying vec2 lettering;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n stone=position; lettering=uv;');
    shader.fragmentShader=`varying vec3 stone; varying vec2 lettering;
      uniform vec3 dye, vein, paint; uniform sampler2D letters; uniform int styleId;
      float hash3(vec3 p){
        p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z);
      }
      float grain(vec3 p){
        vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),
                       mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),
                       mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1)),f.x),f.y),f.z);
      }\n`+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float mark=texture2D(letters,lettering).r;
        float cloud=grain(stone*2.7)+.42*grain(stone*6.2)+.18*grain(stone*14.);
        float wave=abs(sin(stone.x*4.+stone.z*3.+stone.y*2.+cloud*6.));
        float mixDye=.26*cloud+.08*wave;
        if(styleId==1) mixDye=.08*cloud+.7*(1.-smoothstep(.012,.17,wave));
        if(styleId==2) mixDye=smoothstep(.47,1.14,cloud)*.83;
        vec3 resin=mix(dye,vein,mixDye);
        if(styleId==2){
          vec3 dust=stone*36.; float aa=max(.02,length(fwidth(dust))*.4);
          float speck=1.-smoothstep(.12-aa,.19+aa,length(fract(dust)-.5));
          resin+=vec3(.8,.56,.27)*speck*step(.81,hash3(floor(dust)));
        }
        diffuseColor.rgb=mix(resin,paint,mark);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.64,mark);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor*=1.-mark;');
  };
  return mat;
}

let engine=null, current=null, selected='ivory', lost=false, raf=0, hold=0, fade=0;
const clock=()=>performance.now();
function stop() {
  cancelAnimationFrame(raf); clearTimeout(hold); clearTimeout(fade);
  raf=hold=fade=0;
}
function dropRoll() {
  stop();
  if (!current) return;
  const r=current;
  current=null;
  r.root.removeFromParent();
  r.ui.remove();
  for (const resource of r.owned) resource.dispose();
  if (engine) {
    engine.key.color.set(0xffe6c6);
    engine.rim.intensity=0;
    engine.host.style.display='none';
  }
  r.resolve(r.values.slice());
}
function clear() {
  dropRoll();
  models.clear();
  if (!engine) return;
  const e=engine;
  engine=null;
  window.removeEventListener('resize',resize);
  e.canvas.removeEventListener('webglcontextlost',contextLost);
  e.host.remove();
  for (const v of e.resources) v.dispose();
  e.renderer.dispose();
  if (!e.renderer.getContext().isContextLost() && e.renderer.getContext().getExtension('WEBGL_lose_context')) e.renderer.forceContextLoss();
}
function contextLost(event) {
  event.preventDefault();
  lost=true;
  dropRoll();
  clear();
}
function makeEngine() {
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});
  if (!gl) return false;
  const renderer=new T.WebGLRenderer({canvas, context:gl, alpha:true,antialias:true});
  const host=document.createElement('div');
  host.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:39;display:none;isolation:isolate';
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  host.append(canvas); document.body.append(host);
  const scene=new T.Scene(), resources=[];
  engine={canvas, renderer, host, scene, resources, geometries:new Map(), materials:new Map()};
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=TUNE.exposure;
  renderer.setClearColor(0,0);
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  const room=new RoomEnvironment(), pmrem=new T.PMREMGenerator(renderer);
  let env;
  try { env=pmrem.fromScene(room,.025); } finally { room.dispose(); pmrem.dispose(); }
  scene.environment=env.texture; scene.environmentIntensity=TUNE.env;
  resources.push(env);
  const key=new T.DirectionalLight(0xffe6c6,TUNE.key), fill=new T.DirectionalLight(0xb9d7ff,TUNE.fill);
  const rim=new T.DirectionalLight(0xffc460,0);
  key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.normalBias=.025; key.shadow.bias=-.0002;
  fill.position.set(6,7,-4); rim.position.set(2,3,-7);
  scene.add(key,fill,rim); resources.push(key.shadow);
  const floor=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShadowMaterial({opacity:.27,depthWrite:false}));
  floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
  resources.push(floor.geometry,floor.material);
  Object.assign(engine,{key,rim,floor,maps:atlas(renderer)});
  resources.push(engine.maps.ink,engine.maps.normal);
  resize();
  canvas.addEventListener('webglcontextlost',contextLost);
  window.addEventListener('resize',resize);
  return true;
}
async function ready() {
  if (lost) return false;
  if (engine) return true;
  try { return makeEngine(); } catch(error) { clear(); throw error; }
}

function trayMaterials(e) {
  if(e.tray) return e.tray;
  const random=generator(3291);
  function texture(wood) {
    const ctx=surface(256), img=ctx.createImageData(256,256);
    for(let y=0;y<256;y++) for(let x=0;x<256;x++) {
      const i=(y*256+x)*4;
      const grain=wood ? 10*Math.sin(y*tau/32+1.6*Math.sin(x*tau/256))+5*Math.sin(y*tau/8)+random()*9 :
        11*random()+3*Math.sin((x+y)*Math.PI/2)+3*Math.cos(y*Math.PI);
      const color=wood?[63,38,25]:[23,54,46];
      for(let j=0;j<3;j++) img.data[i+j]=color[j]+grain;
      img.data[i+3]=255;
    }
    ctx.putImageData(img,0,0);
    const tex=new T.CanvasTexture(ctx.canvas);
    tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.colorSpace=T.SRGBColorSpace;
    tex.repeat.set(3,3);
    const mat=new T.MeshStandardMaterial({map:tex,roughness:wood?.39:.96,bumpMap:tex,bumpScale:wood?.026:.014});
    e.resources.push(tex,mat);
    return mat;
  }
  return e.tray={felt:texture(false),wood:texture(true)};
}
function buildTray(r,edges) {
  const materials=trayMaterials(engine);
  const floor=new T.Mesh(new T.PlaneGeometry(1,1),materials.felt);
  floor.scale.copy(engine.floor.scale); floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true; r.root.add(floor); r.owned.push(floor.geometry);
  for(const e of edges) {
    const delta=e.b.clone().sub(e.a);
    const g=new T.BoxGeometry(delta.length()+.38,.46,.39), rail=new T.Mesh(g,materials.wood);
    rail.position.copy(e.a).lerp(e.b,.5).addScaledVector(e.normal,.125); rail.position.y=.23;
    rail.rotation.y=-Math.atan2(delta.z,delta.x); rail.receiveShadow=rail.castShadow=true;
    r.root.add(rail); r.owned.push(g);
  }
}
// Obszar rzutu: prostokąt na ekranie (opts.area — obiekt albo funkcja zwracająca getBoundingClientRect), domyślnie całe okno.
let AREA={x:0,y:0,w:innerWidth,h:innerHeight}, areaSrc=null;
function measure() {
  let a=null;
  try { a=typeof areaSrc==='function'?areaSrc():areaSrc; } catch { a=null; }
  AREA=a && a.width>60 && a.height>60 ? {x:a.left,y:a.top,w:a.width,h:a.height} : {x:0,y:0,w:innerWidth,h:innerHeight};
  if (engine) Object.assign(engine.host.style,{left:AREA.x+'px',top:AREA.y+'px',width:AREA.w+'px',height:AREA.h+'px'});
}
function resize() {
  if (!engine) return;
  measure();
  const {renderer}=engine;
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio || 1));
  renderer.setSize(AREA.w,AREA.h,false);
  if (!current) return;
  const r=current, aspect=AREA.w/Math.max(1,AREA.h);
  // Przy zmianie proporcji zachowujemy w kadrze cały obszar pierwotnego rzutu.
  r.camera.aspect=aspect;
  r.camera.position.copy(r.eye).multiplyScalar(Math.max(1,r.aspect/aspect));
  r.camera.updateProjectionMatrix(); r.camera.updateMatrixWorld();
  draw(r,r.frame,r.reveal);
}

function tag(ui,text) {
  const node=document.createElement('span');
  node.textContent=text;
  node.style.cssText='position:absolute;left:0;top:0;padding:2px 6px;border-radius:4px;background:#1a1b20e8;color:#fff4da;border:1px solid #e8ce923d;font:600 12px/1.3 system-ui;white-space:nowrap;will-change:transform';
  ui.append(node); return node;
}
function makeRoll(plan,camera,sim,opts,resolve) {
  const e=engine, root=new T.Group(), ui=document.createElement('div');
  ui.style.cssText='position:absolute;inset:0;z-index:1;opacity:0;pointer-events:none';
  const r={...plan,camera,sim,opts,root,ui,resolve,owned:[],items:[],frame:0,reveal:0,
    eye:camera.position.clone(),aspect:camera.aspect,impact:0,lastImpact:-Infinity,done:false};
  current=r;
  e.scene.add(root); e.host.append(ui);
  Object.assign(e.host.style,{display:'block',transition:'none',opacity:'1'});
  const edges=boundary(camera), extent=Math.max(...edges.flatMap(({a})=>[Math.abs(a.x),Math.abs(a.z)]))+3;
  e.floor.scale.setScalar(2.6*extent); e.floor.visible=!opts.tray;
  e.key.position.set(-extent*.55,extent*1.6,extent*.6);
  Object.assign(e.key.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,far:extent*4+10});
  e.key.shadow.camera.updateProjectionMatrix();
  if(opts.tray) buildTray(r,edges);
  r.glow=new T.MeshBasicMaterial({color:0xffe9ad,transparent:true,opacity:0,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  r.lowGlow=r.glow.clone(); r.lowGlow.color.set(0xa32b33);
  r.owned.push(r.glow,r.lowGlow);
  const starPositions=[];
  for(const [i,part] of plan.parts.entries()) {
    const {m,target,tens}=part, key=m.s+'/'+tens, name=part.theme??selected;
    if(!e.geometries.has(key)) {
      const geom=geometry(m,tens);
      e.geometries.set(key,geom); e.resources.push(geom.g);
    }
    if(!e.materials.has(name)) {
      const mat=material(name,e.maps); e.materials.set(name,mat); e.resources.push(mat);
    }
    const {g,patches}=e.geometries.get(key), mesh=new T.Mesh(g,e.materials.get(name));
    mesh.castShadow=mesh.receiveShadow=true; root.add(mesh);
    const index=m.labels.indexOf(target);
    const faces=m.s===4?m.faces.map((ids,f)=>ids.includes(index)?f:-1).filter(f=>f>=0):[index];
    const glowPositions=[];
    for(const f of faces) {
      const [start,count]=patches[f], data=g.attributes.position.array;
      glowPositions.push(...data.subarray(start*3,(start+count)*3));
    }
    const patch=new T.BufferGeometry();
    patch.setAttribute('position',new T.Float32BufferAttribute(glowPositions,3));
    const highlight=new T.Mesh(patch,r.glow);
    highlight.visible=false; mesh.add(highlight); r.owned.push(patch);
    const isCrit=opts.crit || (m.s===20 && target===20);
    const isLow=m.s===20 && target===1 && !isCrit;
    if(isLow) highlight.material=r.lowGlow;
    const label=tag(ui,tens?String(target*10).padStart(2,'0'):m.s===10 && !plan.percent.has(part.index)?String(plan.values[part.index]):String(target));
    if(isCrit) label.style.color='#ffdf85';
    if(isLow) label.style.color='#ffaca0';
    r.items.push({mesh,label,highlight,isLow});
    if(isCrit) {
      e.rim.intensity=0;
      const offset=sim.tick*sim.stride+i*7, p=vec().fromArray(sim.track,offset);
      for(let j=0;j<18;j++) {
        const a=j*2.39996, h=(j+.5)/18;
        starPositions.push(p.x+Math.cos(a)*(1-h*.4)*1.25,p.y+.2+1.7*h,p.z+Math.sin(a)*1.25);
      }
    }
  }
  if(starPositions.length) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(starPositions,3));
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{pulse:{value:0},pixel:{value:e.renderer.getPixelRatio()}},
      vertexShader:`uniform float pulse,pixel; varying float lightness;
        void main(){vec3 p=position;p.y+=.45*pulse;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        lightness=.5+.5*sin(p.x*17.+p.y*4.+pulse*9.);
        gl_PointSize=pixel*(1.5+3.*lightness);}`,
      fragmentShader:`uniform float pulse;varying float lightness;
        void main(){vec2 p=abs(gl_PointCoord-.5)*2.;
        float ray=pow(max(0.,1.-min(p.x,p.y)),5.)*max(0.,1.-length(p));
        gl_FragColor=vec4(1.,.79,.38,ray*lightness*(1.-pulse));}`});
    r.stars=new T.Points(g,mat); r.stars.visible=false; root.add(r.stars); r.owned.push(g,mat);
  }
  // opts.total: suma podana przez stół (z modyfikatorami); null = bez sumy
  const sum=opts.total===undefined?plan.values.reduce((a,b)=>a+b,0):opts.total;
  if(opts.label || sum!=null) {
    r.caption=tag(ui,[opts.label,sum].filter(x=>x!=null && x!=='').map(String).join(' · '));
    r.caption.style.padding='5px 10px';
  }
  return r;
}

const p1=vec(),q1=quat(),projected=vec(),middle=vec();
function draw(r,frame,reveal) {
  const {track,stride,tick,sym}=r.sim;
  r.frame=frame; r.reveal=reveal;
  const a=Math.floor(frame), b=Math.min(a+1,tick), mix=frame-a;
  r.camera.zoom=1+.016*reveal; r.camera.updateProjectionMatrix();
  r.glow.opacity=.065*reveal;
  r.lowGlow.opacity=.045*reveal+.19*Math.sin(Math.PI*reveal);
  r.ui.style.opacity=String(Math.min(1,4*reveal));
  middle.set(0,0,0);
  for(const [i,item] of r.items.entries()) {
    const {mesh,highlight,label}=item, j=a*stride+i*7, k=b*stride+i*7;
    mesh.position.fromArray(track,j).lerp(p1.fromArray(track,k),mix);
    mesh.quaternion.fromArray(track,j+3).slerp(q1.fromArray(track,k+3),mix).multiply(sym[i]).normalize();
    highlight.visible=reveal>0;
    if(reveal>0) {
      projected.copy(mesh.position); projected.y+=1.38; projected.project(r.camera);
      const x=Math.max(16,Math.min(AREA.w-16,(projected.x+1)*AREA.w/2));
      const y=Math.max(12,Math.min(AREA.h-12,(1-projected.y)*AREA.h/2));
      label.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';
      if(item.isLow) label.style.background='rgba(93,26,34,'+(.65+.25*Math.sin(reveal*Math.PI))+')';
      middle.add(mesh.position);
    }
  }
  if(r.caption && reveal>0) {
    middle.divideScalar(r.items.length); middle.y-=1.3; middle.project(r.camera);
    const width=r.caption.offsetWidth, x=Math.max(width/2,Math.min(AREA.w-width/2,(middle.x+1)*AREA.w/2));
    r.caption.style.transform='translate('+x+'px,'+Math.min(AREA.h-28,(1-middle.y)*AREA.h/2+12)+'px) translateX(-50%)';
  }
  if(r.stars) {
    r.stars.visible=reveal>0 && reveal<1;
    r.stars.material.uniforms.pulse.value=reveal;
    engine.rim.intensity=1.8*reveal;
  }
  engine.renderer.render(engine.scene,r.camera);
}
function rest(r) {
  if(r.done) return;
  r.done=true;
  r.resolve(r.values.slice());
  hold=setTimeout(()=>{
    if(current!==r) return;
    engine.host.style.transition='opacity 240ms ease-out';
    engine.host.style.opacity='0';
    fade=setTimeout(dropRoll,250);
  },2500);
}
function finish() {
  const r=current;
  if(!r || r.done) return;
  cancelAnimationFrame(raf); raf=0;
  draw(r,r.sim.tick,1); rest(r);
}
function play(r) {
  let start;
  const scale=r.opts.durationScale??1;
  function animate(now) {
    if(current!==r) return;
    start??=now;
    const position=(now-start)/(1000*step*scale), frame=Math.min(r.sim.tick,position);
    const reveal=Math.min(1,Math.max(0,(position-r.sim.tick)*step/.25));
    let hit=null;
    while(r.impact<r.sim.impacts.length && r.sim.impacts[r.impact].tick<=frame) {
      const h=r.sim.impacts[r.impact++];
      if(!hit || h.strength>hit.strength) hit=h;
    }
    draw(r,frame,reveal*(2-reveal));
    if(hit && now-r.lastImpact>=1000/12 && typeof r.opts.onImpact==='function') {
      r.lastImpact=now;
      try { r.opts.onImpact(hit.strength,hit.kind); } catch { /* Błąd odbiorcy nie przerywa odtwarzania. */ }
    }
    if(current!==r || r.done) return;
    if(reveal===1) rest(r); else raf=requestAnimationFrame(animate);
  }
  raf=requestAnimationFrame(animate);
}
async function roll(dice,opts={}) {
  finish(); dropRoll();
  const random=generator(opts.seed??crypto.getRandomValues(new Uint32Array(1))[0]);
  const plan=requests(dice,random);
  if(!plan.parts.length) return [];
  if(opts.durationScale!==undefined && (!Number.isFinite(opts.durationScale) || opts.durationScale<0)) throw Error('Invalid duration scale');
  // Inicjalizacja jest synchroniczna, więc drugi rzut zawsze widzi poprzedni.
  if(lost || (!engine && !makeEngine())) throw Error('WebGL2 unavailable');
  areaSrc=opts.area??null; resize();
  const camera=cameraFor(AREA.w/Math.max(1,AREA.h),plan.parts.length);
  const sim=simulate(plan.parts,camera,opts,random);
  plan.percent=new Set(dice.flatMap((d,i)=>d.s===100?[i]:[]));
  return new Promise((resolve,reject)=>{
    try {
      const r=makeRoll(plan,camera,sim,opts,resolve);
      if(opts.durationScale===0 || matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
      else play(r);
    } catch(error) { reject(error); dropRoll(); }
  });
}
function setTheme(name) {
  if(!Object.hasOwn(themes,name)) throw Error('Unknown theme');
  selected=name;
}
async function _selfTest(n=1000) {
  if(!Number.isSafeInteger(n) || n<1) throw Error('Expected a positive run count');
  const random=generator(0xa6c041), report={runs:n,mismatches:0,avgSettleMs:0,maxSettleMs:0};
  let batch=clock();
  for(let run=0;run<n;run++) {
    const dice=Array.from({length:1+run%5},(_,i)=>{
      const s=sides[(run+i*3)%sides.length];
      return {s,v:1+Math.floor(random()*s)};
    });
    const {parts}=requests(dice,random), sim=simulate(parts,cameraFor(1.6,parts.length),{},random);
    const actual=Array(dice.length).fill(0);
    parts.forEach(({m,index,tens},i)=>{
      const q=quat().fromArray(sim.track,sim.tick*sim.stride+i*7+3).multiply(sim.sym[i]).normalize();
      const v=m.labels[top(m,q)];
      actual[index]+=dice[index].s===100?(tens?v*10:v):v || 10;
    });
    dice.forEach(({s,v},i)=>{if((s===100?(actual[i] || 100):actual[i])!==v) report.mismatches++;});
    const ms=sim.tick*step*1000;
    report.avgSettleMs+=ms/n; report.maxSettleMs=Math.max(report.maxSettleMs,ms);
    if(clock()-batch>16) { await new Promise(resolve=>setTimeout(resolve,0)); batch=clock(); }
  }
  return report;
}
// Statystyki do strojenia: gdzie kończą kości (0 = środek, 1 = krawędź), ile razy uderzają w stół, czas.
function _stats(n=200,count=3,set) {
  if(set) Object.assign(TUNE,set);
  const random=generator(77), out={runs:n,meanR:0,maxR:0,hits:0,wallHits:0,avgMs:0,maxMs:0};
  for(let run=0;run<n;run++) {
    const dice=Array.from({length:count},(_,i)=>({s:sides[(run+i)%6]}));
    const cam=cameraFor(1.7,count), {parts}=requests(dice,random), sim=simulate(parts,cam,{},random);
    const e=boundary(cam), hx=Math.max(...e.map(x=>Math.abs(x.a.x))), hz=Math.max(...e.map(x=>Math.abs(x.a.z)));
    parts.forEach((_,i)=>{const o=sim.tick*sim.stride+i*7, r=Math.max(Math.abs(sim.track[o])/hx,Math.abs(sim.track[o+2])/hz);
      out.meanR+=r/(n*count); out.maxR=Math.max(out.maxR,r);});
    out.hits+=sim.impacts.filter(h=>h.kind==='table').length/n; out.wallHits+=sim.impacts.filter(h=>h.kind==='wall').length/n;
    const ms=sim.tick*step*1000; out.avgMs+=ms/n; out.maxMs=Math.max(out.maxMs,ms);
  }
  return out;
}
export default {ready, roll, finish, clear, setTheme, _selfTest, _stats};