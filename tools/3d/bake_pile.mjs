// Builds the Onyx "Inside the pile" rubble pile with a rigid-body simulation, so nothing floats or overlaps.
// A small two-storey concrete frame building has lost its columns on one side:
//   1. loose rubble and the broken first floor come down onto what is left of the columns and walls,
//   2. the roof comes down on top of that, with more rubble,
//   3. once everything is at rest, Onyx pucks are let go just above the pile, as from a hovering drone, and settle.
// The trapped person is a fixed shape from the start, so the debris ends up around them and never inside them;
// the script reports anything heavy left resting on them.
// Writes pile.json: every piece with its final position and rotation. Sizes in metres, y up, ground at y = 0.
//
// Run:  node bake_pile.mjs <out.json> [seed]      (needs @dimforge/rapier3d-compat and three)
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import {ConvexGeometry} from 'three/examples/jsm/geometries/ConvexGeometry.js';
import fs from 'node:fs';

const OUT=process.argv[2]||'pile.json',SEED=+(process.argv[3]||7);
let s=SEED>>>0;const rnd=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const R=(a,b)=>a+(b-a)*rnd();

await RAPIER.init();
const world=new RAPIER.World({x:0,y:-9.81,z:0});
world.timestep=1/240;
world.numSolverIterations=12;

const bodies=[];
const quat=(ax,ay,az,ang)=>{const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(ax,ay,az).normalize(),ang);return{x:q.x,y:q.y,z:q.z,w:q.w}};
const eul=(x,y,z)=>{const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z));return{x:q.x,y:q.y,z:q.z,w:q.w}};
const FR=.85;   // broken concrete on broken concrete

function fixedBox(kind,hx,hy,hz,x,y,z,extra={}){
  const b=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x,y,z));
  world.createCollider(RAPIER.ColliderDesc.cuboid(hx,hy,hz).setFriction(FR).setRestitution(.02),b);
  if(kind)bodies.push({kind,box:[hx*2,hy*2,hz*2],body:b,fixed:true,...extra});
  return b;
}
function dyn(kind,desc,x,y,z,q,density,extra={},fr=FR){
  const b=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation(q).setLinearDamping(.03).setAngularDamping(extra.adamp??.08).setCcdEnabled(!!extra.ccd));
  const col=world.createCollider(desc.setFriction(fr).setRestitution(.02).setDensity(density),b);
  const o={kind,body:b,col,...extra};bodies.push(o);return o;
}

// ---- ground
fixedBox(null,15,.5,15,0,-.5,0);

// ---- what is left standing, all still tied into the foundation: column stubs and broken brick infill walls
const COLS=[[2.45,-1.85,1.6],[2.45,1.85,1.2],[-2.45,-1.85,.42],[-2.45,1.85,.3]];
COLS.forEach(([x,z,h],i)=>fixedBox('stub',.2,h/2,.2,x,h/2,z,{id:i}));
// back wall, broken off in steps; and a low piece of the east wall
[[.55,1.15,.55],[1.15,1.75,1.05],[1.75,2.25,1.5]].forEach(([x0,x1,h])=>fixedBox('wall',(x1-x0)/2,h/2,.11,(x0+x1)/2,h/2,-1.95));
[[-.2,.5,.45],[.5,1.2,.75]].forEach(([z0,z1,h])=>fixedBox('wall',.11,h/2,(z1-z0)/2,2.5,h/2,(z0+z1)/2));

// ---- the trapped person: lying along the back wall's shelter, under the high side of the leaning floor
const PERSON={x:1.55,z:-.75,len:1.66,r:.17};
{const b=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(PERSON.x,PERSON.r+.02,PERSON.z).setRotation(quat(1,0,0,Math.PI/2)));
 PERSON.col=world.createCollider(RAPIER.ColliderDesc.capsule(PERSON.len/2-PERSON.r,PERSON.r+.06),b);
 // room for the arm that reaches up to knock
 const a=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(PERSON.x-.3,.42,PERSON.z+.38));
 PERSON.arm=world.createCollider(RAPIER.ColliderDesc.ball(.2),a)}

// ---- concrete pieces. A slab piece is a convex outline (x,z) with a thickness.
const CONC=2400;
const cen=p=>{let x=0,z=0;p.forEach(q=>{x+=q[0];z+=q[1]});return[x/p.length,z/p.length]};
const perimeter=(a,b)=>(Math.abs(a[0])>2.5&&Math.abs(b[0])>2.5)||(Math.abs(a[1])>2.0&&Math.abs(b[1])>2.0);
function addSlab(name,pts,t,y,q,vel,dx=0,dz=0){
  const c=cen(pts),loc=pts.map(p=>[+(p[0]-c[0]).toFixed(3),+(p[1]-c[1]).toFixed(3)]);
  const broken=pts.map((p,i)=>perimeter(p,pts[(i+1)%pts.length])?-1:i).filter(i=>i>=0);     // edges where the slab tore: bars stick out there
  const v=[];for(const [x,z] of loc){v.push(x,-t/2,z,x,t/2,z)}
  const o=dyn('slab',RAPIER.ColliderDesc.convexHull(new Float32Array(v)),c[0]+dx,y,c[1]+dz,q,CONC,{pts:loc,t,name,broken});
  if(vel){o.body.setLinvel({x:vel[0],y:vel[1],z:vel[2]},true);o.body.setAngvel({x:vel[3],y:vel[4],z:vel[5]},true)}
  return o;
}
function addBox(kind,hx,hy,hz,x,y,z,q,extra={}){return dyn(kind,RAPIER.ColliderDesc.cuboid(hx,hy,hz),x,y,z,q,CONC,{box:[hx*2,hy*2,hz*2],...extra})}
// loose rubble: a small set of irregular convex shapes, reused at different sizes
const SHAPES=[];
for(let i=0;i<9;i++){
  const pts=[];const n=9+Math.floor(rnd()*5);const sq=[R(.7,1.25),R(.45,1),R(.7,1.2)];
  for(let k=0;k<n;k++){const u=rnd()*2-1,th=rnd()*6.283,r=Math.sqrt(1-u*u),m=R(.78,1);pts.push([r*Math.cos(th)*sq[0]*m*.5,u*sq[1]*m*.5,r*Math.sin(th)*sq[2]*m*.5])}
  const g=new ConvexGeometry(pts.map(p=>new THREE.Vector3(...p)));
  SHAPES.push({pts,tri:[...g.getAttribute('position').array].map(v=>+v.toFixed(3))});
}
function addChunk(shape,size,x,y,z,tone){
  const v=new Float32Array(SHAPES[shape].pts.flat().map(c=>c*size));
  return dyn('chunk',RAPIER.ColliderDesc.convexHull(v),x,y,z,eul(R(0,6.28),R(0,6.28),R(0,6.28)),tone==='brick'?1800:CONC*.9,{shape,size:+size.toFixed(3),tone});
}
const nearPerson=(x,z)=>Math.abs(x-PERSON.x)<.75&&Math.abs(z-PERSON.z)<1.35;
const topAt=(x,z)=>{const hit=world.castRayAndGetNormal(new RAPIER.Ray({x,y:12,z},{x:0,y:-1,z:0}),20,true);return hit?{y:12-hit.timeOfImpact,n:hit.normal,col:hit.collider}:{y:0,n:{x:0,y:1,z:0}}};
const step=(sec,label)=>{const n=Math.round(sec/world.timestep);for(let i=0;i<n;i++)world.step();
  let mv=0,mx=0;bodies.forEach(o=>{if(o.fixed)return;const v=o.body.linvel();const sp=Math.hypot(v.x,v.y,v.z);if(sp>.02)mv++;mx=Math.max(mx,sp)});
  console.log(label.padEnd(10),'still moving:',mv,'fastest',mx.toFixed(3),'m/s');return mx};
// run until nothing has moved more than a millimetre over two seconds (velocity alone is noisy in a resting stack)
const settle=(label,max=40)=>{let t=0,worst=1,snap;
  while(t<max&&worst>.001){snap=bodies.map(o=>({...o.body.translation()}));step(2,label);t+=2;
    worst=0;bodies.forEach((o,i)=>{if(o.fixed)return;const p=o.body.translation();o.drift=Math.hypot(p.x-snap[i].x,p.y-snap[i].y,p.z-snap[i].z);worst=Math.max(worst,o.drift)})}
  console.log(label.padEnd(10),'largest movement in the last 2 s:',(worst*1000).toFixed(2),'mm');
  bodies.forEach(o=>{if(!o.fixed&&o.drift>.001){const p=o.body.translation();console.log('   still creeping:',o.kind,o.name||'',(o.drift*1000).toFixed(1),'mm at',p.x.toFixed(2),p.y.toFixed(2),p.z.toFixed(2))}})};

// ---- 1. rubble on the ground, then the first floor: it broke along a crack; the east piece hangs on the east columns
for(let i=0;i<30;i++){let x,z;do{x=R(-3.0,3.0);z=R(-2.4,2.4)}while(nearPerson(x,z));addChunk(i%9,R(.14,.42),x,R(.3,1.2),z,rnd()<.35?'brick':'conc')}
for(let i=0;i<40;i++){const o=addBox('brick',.1,.035,.05,R(-.1,2.9),R(.3,1.6),R(-2.7,-1.4),eul(R(0,6),R(0,6),R(0,6)));o.body.setLinvel({x:R(-.4,.4),y:0,z:R(-1.4,.8)},true)}
for(let i=0;i<14;i++){const o=addBox('brick',.1,.035,.05,R(2.2,3.2),R(.3,1.2),R(-.6,1.6),eul(R(0,6),R(0,6),R(0,6)));o.body.setLinvel({x:R(-.2,1.2),y:0,z:R(-.4,.4)},true)}
addBox('column',.2,.62,.2,-2.7,.9,-1.6,eul(.4,.2,1.35));
addBox('column',.2,.55,.2,-2.6,.8,2.0,eul(-.3,.5,1.45));
step(3,'rubble');
const crack=[[-.35,-2.1],[-.1,-.9],[-.5,.2],[-.2,1.2],[-.45,2.1]];
addSlab('floor-east',[[2.62,-2.1],[2.62,2.1],...crack.slice().reverse().map(([x,z])=>[x+.04,z])],.2,2.35,quat(0,0,1,.3),[0,0,0,0,0,.3]);
addSlab('floor-west',[...crack.map(([x,z])=>[x-.04,z]),[-2.62,2.1],[-2.62,-.4],[-2.2,-2.1]],.2,1.5,quat(0,0,1,-.12),[0,0,0,.05,0,-.2]);
addBox('beam',.15,.2,1.9,2.45,2.9,.1,eul(.1,.03,.2));
step(6,'floor');
// ---- 2. rubble between the floors, then the roof in three pieces, let go a little above where each will land
for(let i=0;i<22;i++){const x=R(-2.4,2.3),z=R(-1.9,1.9);addChunk((i+3)%9,R(.14,.46),x,topAt(x,z).y+R(.3,.8),z,rnd()<.3?'brick':'conc')}
addBox('beam',1.5,.2,.15,-.7,topAt(-.7,1.7).y+.6,1.7,eul(.05,.1,.1));
step(3,'between');
const roof=[['roof-east',[[2.7,-2.15],[2.7,2.15],[.9,2.15],[.55,.4],[.95,-2.15]],.25,.12],
            ['roof-mid',[[.85,-2.15],[.45,.4],[.8,2.15],[-1.1,2.15],[-.8,-.2],[-1.25,-2.15]],.05,-.06],
            ['roof-west',[[-1.35,-2.15],[-.9,-.2],[-1.2,2.15],[-2.7,2.15],[-2.7,-2.15]],-.18,-.1]];
for(const [name,pts,tilt,sh] of roof){const c=cen(pts);let y=0;for(const [x,z] of pts)y=Math.max(y,topAt(x*.9,z*.9).y);y=Math.max(y,topAt(c[0],c[1]).y);
  addSlab(name,pts,.18,y+.75,quat(0,0,1,tilt),[0,0,0,R(-.05,.05),0,R(-.1,.1)],sh,0)}
step(6,'roof');
for(let i=0;i<26;i++){const x=R(-2.7,2.7),z=R(-2.2,2.2);addChunk((i+5)%9,R(.1,.4),x,topAt(x,z).y+R(.4,1.2),z,rnd()<.25?'brick':'conc')}
addBox('column',.2,.5,.2,2.3,topAt(2.3,-1.2).y+.8,-1.2,eul(.3,.2,1.2));
step(8,'top');

// pieces that rolled off the site are cleared away, as they would lie outside the picture
const inSite=o=>{const p=o.body.translation();return Math.abs(p.x)<3.75&&Math.abs(p.z)<3.05&&p.y>-.2};
for(let i=bodies.length-1;i>=0;i--){if(!bodies[i].fixed&&!inSite(bodies[i])){bodies[i].body.setEnabled(false);bodies.splice(i,1)}}
// the pile is at rest in reality; a little extra damping lets the solver's last jitter die out
bodies.forEach(o=>{if(!o.fixed){o.body.setLinearDamping(.6);o.body.setAngularDamping(.8)}});
settle('cleared',12);

// is anything actually pressing on the person?
const touching=col=>{const out=[];for(const o of bodies){if(!o.col)continue;world.contactPair(col,o.col,(m)=>{if(m.numContacts()>0)out.push(o.kind+(o.name?':'+o.name:''))})}return out};
const onP=[...touching(PERSON.col),...touching(PERSON.arm)];
console.log('resting against the person:',onP.join(', ')||'nothing');
const heavy=onP.filter(k=>/slab|beam|column/.test(k));if(heavy.length)console.log('!! heavy piece on the person:',heavy.join(', '));

// ---- 3. Onyx pucks: places on the upward faces of the pile, spread out, the first one over the trapped person's part of it
const cand=[];
for(let x=-2.5;x<=2.6;x+=.18)for(let z=-1.9;z<=1.9;z+=.18){const t=topAt(x,z);if(!t.col)continue;const o=bodies.find(b=>b.col&&b.col.handle===t.col.handle);
  if(!o||o.kind!=='slab'||t.n.y<.9||t.y<.5)continue;
  // keep clear of the slab's edge and of anything standing next to the spot
  let ok=true;for(const [dx,dz] of [[.3,0],[-.3,0],[0,.3],[0,-.3],[.12,.12],[-.12,-.12],[.12,-.12],[-.12,.12]]){const u=topAt(x+dx,z+dz);if(!u.col||u.col.handle!==t.col.handle)ok=false}
  if(ok)cand.push({x,z,y:t.y})}
const picks=[];
{const first=cand.slice().sort((a,b)=>Math.hypot(a.x-(PERSON.x-.4),a.z-PERSON.z)-Math.hypot(b.x-(PERSON.x-.4),b.z-PERSON.z))[0];picks.push(first);
 while(picks.length<6){let best=null,bd=-1;for(const c of cand){const d=Math.min(...picks.map(p=>Math.hypot(p.x-c.x,p.z-c.z)));if(d>bd){bd=d;best=c}}if(!best||bd<.9)break;picks.push(best)}}
console.log('puck spots:',picks.map(p=>`(${p.x.toFixed(2)}, ${p.z.toFixed(2)}) at ${p.y.toFixed(2)} m`).join('  '));
const prof=[];{const Ro=.05,H=.023,C=.008;for(let k=0;k<=4;k++){const a=k/4*Math.PI/2;prof.push([Ro-C+C*Math.cos(a),H-C+C*Math.sin(a)])}}
const FEET=[[0,-.038],[-.03291,.019],[.03291,.019]];
const pv=[];for(let k=0;k<20;k++){const th=k/20*6.283;for(const [r,y] of prof){pv.push(r*Math.cos(th),y,r*Math.sin(th),r*Math.cos(th),-y,r*Math.sin(th))}}
for(const [x,z] of FEET){pv.push(x,.025,z,x,-.025,z)}
const puckVol=Math.PI*.05*.05*.046*.93;
picks.forEach((c,i)=>{
  // steel points bite into concrete, so the puck grips better than plastic would
  dyn('puck',RAPIER.ColliderDesc.roundCylinder(.017,.042,.008),c.x,c.y+R(.14,.22),c.z,eul(R(-.05,.05)+(i%3===1?Math.PI:0),R(0,6.28),R(-.05,.05)),.418/puckVol,{ccd:true,drop:[c.x,c.z],adamp:.5},1.0);
});
settle('pucks',6);
// The solver leaves some small pieces a few millimetres to centimetres inside the slab they landed on. A puck at rest on a slab
// stands on its points, flat to the face, so each puck is seated that way on the face it came to rest on (same place, same way up).
for(const o of bodies.filter(b=>b.kind==='puck')){
  const p=o.body.translation(),r=o.body.rotation(),P=new THREE.Vector3(p.x,p.y,p.z),Qp=new THREE.Quaternion(r.x,r.y,r.z,r.w);let best=null;
  for(const s of bodies.filter(b=>b.kind==='slab')){const sp=s.body.translation(),sr=s.body.rotation(),Qs=new THREE.Quaternion(sr.x,sr.y,sr.z,sr.w);
    const l=P.clone().sub(new THREE.Vector3(sp.x,sp.y,sp.z)).applyQuaternion(Qs.clone().invert());let inside=true,sg=0;
    s.pts.forEach((a,i)=>{const b=s.pts[(i+1)%s.pts.length],cr=(b[0]-a[0])*(l.z-a[1])-(b[1]-a[1])*(l.x-a[0]);if(i===0)sg=Math.sign(cr);else if(Math.sign(cr)!==sg)inside=false});
    const gap=l.y-s.t/2;if(inside&&Math.abs(gap-.025)<.06&&(!best||Math.abs(gap-.025)<Math.abs(best.gap-.025)))best={s,l,gap,Qs,sp}}
  if(!best){console.log('!! puck not on a slab face at',p.x.toFixed(2),p.z.toFixed(2));continue}
  const n=new THREE.Vector3(0,1,0).applyQuaternion(best.Qs),up=new THREE.Vector3(0,1,0).applyQuaternion(Qp),sgn=up.dot(n)<0?-1:1;
  const fix=new THREE.Quaternion().setFromUnitVectors(up.clone().multiplyScalar(sgn),n),Q=fix.multiply(Qp);
  const at=new THREE.Vector3(best.l.x,best.s.t/2+.025,best.l.z).applyQuaternion(best.Qs).add(new THREE.Vector3(best.sp.x,best.sp.y,best.sp.z));
  console.log('puck seated on',best.s.name,'moved',(at.distanceTo(P)*1000).toFixed(1),'mm, slope',(Math.acos(Math.abs(n.y))*57.3).toFixed(1)+'°');
  o.body.setBodyType(RAPIER.RigidBodyType.Fixed,true);o.body.setTranslation({x:at.x,y:at.y,z:at.z},true);o.body.setRotation({x:Q.x,y:Q.y,z:Q.z,w:Q.w},true);
}

// ---- report and write
const r3=v=>+v.toFixed(3),r4=v=>+v.toFixed(4);
const out={seed:SEED,shapes:SHAPES.map(s=>s.tri),person:{x:PERSON.x,z:PERSON.z,len:PERSON.len},items:[]};
let top=0;
for(const o of bodies){
  const p=o.body.translation(),q=o.body.rotation();
  const it={k:o.kind,p:[r3(p.x),r3(p.y),r3(p.z)],q:[r4(q.x),r4(q.y),r4(q.z),r4(q.w)]};
  if(o.box)it.b=o.box.map(r3);if(o.pts){it.o=o.pts;it.t=o.t;it.n=o.name;it.e=o.broken}if(o.shape!=null){it.s=o.shape;it.z=o.size;it.c=o.tone==='brick'?1:0}
  const Q=new THREE.Quaternion(q.x,q.y,q.z,q.w),up=new THREE.Vector3(0,1,0).applyQuaternion(Q);
  if(o.kind==='slab'){for(const [x,z] of o.pts)for(const y of [-o.t/2,o.t/2])top=Math.max(top,new THREE.Vector3(x,y,z).applyQuaternion(Q).y+p.y);
    console.log(o.name.padEnd(10),'centre',r3(p.x),r3(p.y),r3(p.z),'tilt',(Math.acos(Math.abs(up.y))*57.3).toFixed(1)+'°')}
  else if(o.box)top=Math.max(top,p.y+Math.max(...o.box)/2*Math.abs(up.y)+.1);
  if(o.kind==='puck'){const v=o.body.linvel();
    console.log('puck',it.p.join(', ').padEnd(24),'tilt',(Math.acos(Math.abs(up.y))*57.3).toFixed(1).padStart(5)+'°',up.y<0?'face B up':'face A up','moved',Math.hypot(p.x-o.drop[0],p.z-o.drop[1]).toFixed(2),'m, speed',Math.hypot(v.x,v.y,v.z).toFixed(3))}
  out.items.push(it)}
out.top=r3(top);
fs.writeFileSync(OUT,JSON.stringify(out));
console.log('pieces',out.items.length,'top of pile',top.toFixed(2),'m, file',fs.statSync(OUT).size,'bytes');
