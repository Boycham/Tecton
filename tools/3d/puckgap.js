// node puckgap.js pile.json : how far each puck's centre is above the slab face it lies on (25 mm = resting on its points)
const THREE=require('three');const d=require(require('path').resolve(process.argv[2]));
const slabs=d.items.filter(i=>i.k==='slab');
for(const pk of d.items.filter(i=>i.k==='puck')){const P=new THREE.Vector3(...pk.p);let best=null;
 for(const s of slabs){const q=new THREE.Quaternion(...s.q).invert();const l=P.clone().sub(new THREE.Vector3(...s.p)).applyQuaternion(q);
  let inside=true,sg=0;const o=s.o;for(let i=0;i<o.length;i++){const a=o[i],b=o[(i+1)%o.length];const cr=(b[0]-a[0])*(l.z-a[1])-(b[1]-a[1])*(l.x-a[0]);if(i===0)sg=Math.sign(cr);else if(Math.sign(cr)!==sg)inside=false}
  if(inside){const gap=l.y-s.t/2;if(gap>-0.1&&(!best||gap<best.gap))best={n:s.n,gap:+gap.toFixed(4)}}}
 console.log(pk.p.join(', '),JSON.stringify(best))}
