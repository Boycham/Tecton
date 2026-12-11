// The two 3D scenes in the seed panels: Cicada "Below ground" and Onyx "Inside the pile".
// Everything is drawn at true scale in metres (y up). The seeds are the team's CAD (models/*.glb, exported by
// tools/3d/export_seeds.py); the Onyx rubble pile is the resting state of a rigid-body run (models/pile.json,
// tools/3d/bake_pile.mjs), so no piece floats or overlaps. site.js loads this file the first time a 3D tab is shown.
import * as T from './vendor/three-kit.js';

const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
// What draws this. A phone or tablet gets fewer pixels a frame, a smaller shadow map, no request for the fastest GPU, and a rest
// when left alone: its screen is small and dense, its GPU runs on the battery, and Safari closes pages that hold too much GPU memory.
// A phone renders at 1.5x with multisampling, which a phone GPU resolves on chip; that looks cleaner than 2x without it and costs less.
const touch=matchMedia('(pointer:coarse)').matches,phone=touch&&Math.min(screen.width,screen.height)<600;
const DEV=phone?{kind:'phone',dpr:1.5,aa:true,still:1e6,move:5e5,shadow:1024,nap:30000}
  :touch?{kind:'tablet',dpr:2,aa:false,still:1.6e6,move:7e5,shadow:1024,nap:30000}
  :{kind:'desktop',dpr:2,aa:(devicePixelRatio||1)<1.5,still:2.4e6,move:1.2e6,shadow:2048,nap:0};
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const rng=seed=>{let s=seed>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
// value noise in the plane, for ground heights and colours
const h2=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const n2=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  return (h2(xi,yi)*(1-u)+h2(xi+1,yi)*u)*(1-v)+(h2(xi,yi+1)*(1-u)+h2(xi+1,yi+1)*u)*v};
const col=h=>new T.Color(h);

// ------------------------------------------------------------------ materials
// Shared shader pieces: world position, grain noise, and the vibration rings that spread from where someone knocks.
// The rings are drawn only on solid ground or concrete, because that is what carries the vibration.
// Grain comes from one small 3D texture of random values: a single filtered lookup where the shader used to hash eight corners.
const noiseTex=(()=>{const N=32,d=new Uint8Array(N*N*N),r=rng(91);for(let i=0;i<d.length;i++)d[i]=r()*256;
  const t=new T.Data3DTexture(d,N,N,N);t.format=T.RedFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;
  t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t})();
const wave={uSrc:{value:V()},uPhase:{value:0},uLam:{value:.9},uReach:{value:6},uGain:{value:1},uNoise:{value:noiseTex}};
const GLSL_COMMON=`
varying vec3 vWp;
uniform vec3 uSrc;uniform float uPhase,uLam,uReach,uGain;uniform highp sampler3D uNoise;
float ringK=1.;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(uNoise,(i+f+.5)*.03125,0.).r;}
float stones(vec3 p,float s){vec3 q=p*s,c=floor(q),f=fract(q);vec3 o=.3+.4*vec3(h31(c),h31(c+11.3),h31(c+23.7));
  float r=.1+.17*h31(c+5.1);return step(.62,h31(c+41.))*(1.-smoothstep(r*.75,r,length(f-o)));}
float ringAt(vec3 p){float d=distance(p,uSrc);float x=fract(d/uLam-uPhase)*uLam;x=min(x,uLam-x);
  float w=max(.011,1.25*fwidth(d));return (1.-smoothstep(w*.55,w,x))*smoothstep(uReach,uReach*.45,d)*smoothstep(.12,.3,d);}
`;
const VERT_WP=`#include <project_vertex>
{vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
vWp=(modelMatrix*wp).xyz;}`;
// patch a standard material: `body` runs after the base colour is known and may change diffuseColor.rgb; `ring` scales the rings
function patch(mat,{uniforms={},decl='',body='',ring=1,ao=null}={}){
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,wave,uniforms);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>',VERT_WP);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+GLSL_COMMON+decl)
      .replace('#include <color_fragment>','#include <color_fragment>\n'+body)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.36,.1)*ringAt(vWp)*uGain*ringK*${ring.toFixed(2)};`);
    if(ao!=null)sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=${ao.toFixed(2)};reflectedLight.indirectSpecular*=${ao.toFixed(2)};`);
  };
  mat.customProgramCacheKey=()=>decl+body+ring+ao;
  return mat;
}
// ground: flat or gently sloping faces take their colour from the mesh (grass, bare earth, loose fill);
// steep and cut faces show the layers by depth, with loose fill where the trench and the slipped wedge are
function earthMaterial(p){
  const u={uL1:{value:p.l1},uL2:{value:p.l2},uC0:{value:col(p.c[0])},uC1:{value:col(p.c[1])},uC2:{value:col(p.c[2])},uCf:{value:col(p.fill||p.c[1])},
    uTr:{value:new T.Vector4(...(p.trench||[9,9,0,0]))}};
  return patch(new T.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0,side:p.side||T.FrontSide}),{uniforms:u,
    decl:`uniform float uL1,uL2;uniform vec3 uC0,uC1,uC2,uCf;uniform vec4 uTr;
float crest(float z){return uTr.z+.1*sin(z*1.1+.4)+.05*sin(z*2.7);}
vec3 layers(vec3 p){float w=(vn(vec3(p.xz*.6,1.))-.5)*.2+(vn(vec3(p.xz*2.4,4.))-.5)*.05;float d=-p.y+w;
  vec3 c=mix(uC0,uC1,smoothstep(uL1-.015,uL1+.015,d));c=mix(c,uC2,smoothstep(uL2-.03,uL2+.03,d));
  c*=1.-.3*stones(p,14.)*step(uL1,d)-.22*stones(p+3.7,31.);
  return c*(.9+.2*vn(p*34.))*(.95+.1*vn(p*2.2));}
vec3 loose(vec3 p){float a=vn(p*6.),b=vn(p*19.);vec3 c=uCf*(.76+.4*a);c=mix(c,uC0,smoothstep(.62,.8,b)*.5);c*=1.-.3*stones(p,17.);return c*(.9+.2*vn(p*47.));}`,
    body:`{vec3 gn=normalize(cross(dFdx(vWp),dFdy(vWp)));float cut=smoothstep(.82,.55,abs(gn.y));
  float xs=crest(vWp.z),xw=uTr.x,xe=uTr.y;float sl=0.;
  if(vWp.x>xs&&vWp.x<xw)sl=-uTr.w*.77*pow((vWp.x-xs)/(xw-xs),.6);else if(vWp.x>=xw&&vWp.x<xe-.02)sl=-uTr.w;
  vec3 flatc=diffuseColor.rgb*(.86+.28*vn(vWp*23.))*(.94+.12*vn(vWp*3.1));
  if(cut>.004){vec3 cutc;if(vWp.y>sl+.03)cutc=loose(vWp);else cutc=layers(vWp);flatc=mix(flatc,cutc,cut);}
  diffuseColor.rgb=flatc;ringK=mix(.5,1.,cut);}`,ring:p.ring??1,ao:p.ao});
}
function concreteMaterial(hex,o={}){
  return patch(new T.MeshStandardMaterial({color:hex,roughness:.92,metalness:0,...(o.params||{})}),{
    body:`{float a=vn(vWp*2.6),b=vn(vWp*53.);diffuseColor.rgb*=(.88+.2*a)*(.93+.14*b);diffuseColor.rgb*=1.-.16*stones(vWp,26.)-.1*stones(vWp+1.9,61.);}`,ring:o.ring??1,ao:o.ao});
}
function brickMaterial(){
  return patch(new T.MeshStandardMaterial({color:0xa5563a,roughness:.9}),{
    body:`{float row=floor(vWp.y/.075);float fy=fract(vWp.y/.075);float along=(abs(dFdx(vWp.x))+abs(dFdy(vWp.x))>abs(dFdx(vWp.z))+abs(dFdy(vWp.z))?vWp.x:vWp.z)/.215+mod(row,2.)*.5;
  float m=max(smoothstep(.86,.93,fy),smoothstep(.955,.985,fract(along)));
  float topF=step(.6,abs(normalize(cross(dFdx(vWp),dFdy(vWp))).y));m=mix(m,.82,topF);diffuseColor.rgb*=.8+.4*h31(vec3(floor(along),row,2.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.7,.66),m);diffuseColor.rgb*=.92+.16*vn(vWp*37.);}`,ring:.6});
}
const std=(hex,rough=.8,metal=0,more={})=>new T.MeshStandardMaterial({color:hex,roughness:rough,metalness:metal,...more});
const shade=o=>{o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});return o};

// ------------------------------------------------------------------ people
// A plain jointed figure, built from the joint positions of a pose (metres, in the figure's own frame).
function person(J,look,ao){
  const g=new T.Group(),mk=c=>{const m=std(c,.85);return ao!=null?patch(m,{ring:0,ao}):m};
  const M={top:mk(look.top),legs:mk(look.legs),skin:mk(look.skin||0xc99a7c),hat:mk(look.hat||0),boot:mk(look.boot||0x26221f),band:mk(look.band||0xd9dde0)};
  const seg=(a,b,r,m,sx=1,sz=1,parent=g)=>{const A=V(...a),B=V(...b),me=new T.Mesh(new T.CapsuleGeometry(r,A.distanceTo(B),6,14),m);
    me.position.copy(A).add(B).multiplyScalar(.5);me.quaternion.setFromUnitVectors(V(0,1,0),B.clone().sub(A).normalize());me.scale.set(sx,1,sz);parent.add(me);return me};
  const ball=(p,r,m,parent=g)=>{const me=new T.Mesh(new T.SphereGeometry(r,18,12),m);me.position.set(...p);parent.add(me);return me};
  seg(J.pelvis,J.chest,.128,M.top,1.32,.92);ball(J.pelvis,.15,M.legs).scale.set(1.12,.82,.9);
  seg(J.chest,J.neck,.05,M.skin);ball(J.head,.1,M.skin);
  // helmet: a dome and a brim, set along the line of the neck
  const up=V(...J.head).sub(V(...J.neck)).normalize(),hq=new T.Quaternion().setFromUnitVectors(V(0,1,0),up);
  if(look.hat!=null){const dome=new T.Mesh(new T.SphereGeometry(.119,20,10,0,Math.PI*2,0,Math.PI*.56),M.hat);dome.position.set(...J.head).addScaledVector(up,.012);dome.quaternion.copy(hq);g.add(dome);
    const brim=new T.Mesh(new T.CylinderGeometry(.136,.136,.012,24),M.hat);brim.position.set(...J.head).addScaledVector(up,.018);brim.quaternion.copy(hq);g.add(brim)}
  else{const hair=new T.Mesh(new T.SphereGeometry(.106,20,10,0,Math.PI*2,0,Math.PI*.6),mk(look.hair||0x2a211b));hair.position.set(...J.head);
    hair.quaternion.copy(hq).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),-.5));g.add(hair)}
  // a reflective band round the chest
  const mid=V(...J.pelvis).lerp(V(...J.chest),.62),band=new T.Mesh(new T.CylinderGeometry(.133,.133,.045,20),M.band);
  band.position.copy(mid);band.quaternion.setFromUnitVectors(V(0,1,0),V(...J.chest).sub(V(...J.pelvis)).normalize());band.scale.set(1.32,1,.92);g.add(band);
  for(const s of ['L','R']){
    seg(J['hip'+s],J['kn'+s],.074,M.legs);seg(J['kn'+s],J['an'+s],.056,M.legs);seg(J['an'+s],J['toe'+s],.05,M.boot,1.1,1);
    seg(J['sh'+s],J['el'+s],.05,M.top);
    const piv=new T.Group();piv.position.set(...J['el'+s]);g.add(piv);
    const rel=p=>[p[0]-J['el'+s][0],p[1]-J['el'+s][1],p[2]-J['el'+s][2]];
    seg([0,0,0],rel(J['ha'+s]),.042,M.top,1,1,piv);ball(rel(J['ha'+s]),.047,M.skin,piv);
    g['arm'+s]=piv;g['hand'+s]=rel(J['ha'+s]);
  }
  return shade(g);
}
const POSE={
  stand:{pelvis:[0,.95,0],chest:[0,1.37,.01],neck:[0,1.5,.02],head:[0,1.62,.035],
    shL:[.19,1.43,.01],elL:[.235,1.15,.02],haL:[.22,.9,.09],shR:[-.19,1.43,.01],elR:[-.235,1.15,.02],haR:[-.22,.9,.09],
    hipL:[.09,.93,0],knL:[.1,.5,.03],anL:[.1,.08,0],toeL:[.11,.045,.15],hipR:[-.09,.93,0],knR:[-.1,.5,.03],anR:[-.1,.08,0],toeR:[-.11,.045,.15]},
  // sitting hunched in a low space, knees up, right hand raised to knock on something beside them
  sit:{pelvis:[0,.14,0],chest:[0,.5,.04],neck:[0,.62,.09],head:[0,.72,.14],
    shL:[.18,.55,.05],elL:[.25,.36,.16],haL:[.17,.34,.4],shR:[-.18,.55,.05],elR:[-.31,.4,.1],haR:[-.33,.47,.33],
    hipL:[.09,.12,.05],knL:[.14,.33,.42],anL:[.13,.07,.76],toeL:[.14,.13,.9],hipR:[-.09,.12,.05],knR:[-.13,.31,.44],anR:[-.12,.07,.78],toeR:[-.13,.13,.92]},
  // lying on their back, one arm up to knock on the concrete overhead
  lie:{pelvis:[0,.13,0],chest:[0,.16,.42],neck:[0,.17,.55],head:[0,.165,.67],
    shL:[.19,.17,.47],elL:[.3,.12,.24],haL:[.14,.26,.12],shR:[-.19,.17,.47],elR:[-.32,.3,.4],haR:[-.3,.52,.5],
    hipL:[.09,.12,-.03],knL:[.13,.19,-.46],anL:[.11,.07,-.86],toeL:[.13,.2,-.9],hipR:[-.09,.12,-.03],knR:[-.12,.26,-.42],anR:[-.11,.07,-.8],toeR:[-.13,.2,-.85]}
};

// ------------------------------------------------------------------ scene: Cicada, below ground
async function belowGround(ctx){
  const g=new T.Group();
  const X0=-2.95,X1=2.95,Z0=-1.95,Z1=1.95,YB=-3.05;           // the block of ground that is shown
  const XW=-.2,XE=.8,TD=2.6;                               // trench: west wall, east wall, depth
  const crest=z=>-1.62+.1*Math.sin(z*1.1+.4)+.05*Math.sin(z*2.7);  // where the west wall broke away, back from the edge
  const slip=(x,z)=>{const s=crest(z);return x<=s?0:x>=XW?-TD:-TD*.77*Math.pow((x-s)/(XW-s),.6)};
  const spoil=(x,z)=>{const c=1.92+.1*Math.sin(z*1.3+2)+.12*(n2(z*1.1,4)-.5);return .47*Math.exp(-(((x-c)/.37)**2))*(.72+.28*Math.sin(z*1.7+1)+.3*(n2(z*2.3,9)-.5))*(.9+.2*n2(x*4,z*4))+.02*(n2(x*11,z*11)-.5)*Math.exp(-(((x-c)/.6)**2))};
  const base=(x,z)=>.03*Math.sin(x*.8+1.2)*Math.cos(z*.9-.3)+.036*(n2(x*1.3+5,z*1.3)-.5);
  // height of the surface, and what it is made of there
  const ground=(x,z)=>{
    const s=crest(z),b=base(x,z);
    if(x>s&&x<XE){
      const t=smooth((x-(s+.15))/(.5-(s+.15)));
      let deb=-.55-.4*t+.09*(n2(x*2.7+3,z*2.7)-.5)+.03*(n2(x*9,z*9)-.5);
      if(x>.5)deb+=(x-.5)/.3*.06;
      const sl=slip(x,z);
      return x<XW&&sl>deb?{h:sl+b*.3,k:'scarp'}:{h:deb,k:'fill'};
    }
    const sp=spoil(x,z);
    if(x>=XE)return {h:b+sp,k:sp>.04?'spoil':'dirt'};
    return {h:b,k:x>s-.34-.12*n2(x*2,z*2)?'dirt':'grass'};
  };
  const H=(x,z)=>ground(x,z).h;
  const earth=earthMaterial({l1:.28,l2:1.3,c:[0x3a2b1e,0xa98f6a,0x6d655c],fill:0x86694a,trench:[XW,XE,-1.62,TD]});

  // top surface: a height grid, finer than the scarp and the wall step need
  const xs=[],zs=[];for(let x=X0;x<X1-1e-6;x+=.04)xs.push(+x.toFixed(3));xs.push(X1,XE-.004,XE+.004);xs.sort((a,b)=>a-b);
  for(let z=Z0;z<Z1-1e-6;z+=.055)zs.push(+z.toFixed(4));zs.push(Z1);
  {const nx=xs.length,nz=zs.length,pos=new Float32Array(nx*nz*3),colr=new Float32Array(nx*nz*3),idx=[];
   const C={grass:[col(0x7c8a4a),col(0x66763c)],dirt:[col(0x9c8767),col(0x8a7355)],fill:[col(0x86694a),col(0x6b5238)],spoil:[col(0xa58e6c),col(0x8f7758)],scarp:[col(0x6b5238),col(0x6b5238)]};
   const c=new T.Color();
   zs.forEach((z,j)=>xs.forEach((x,i)=>{const o=(j*nx+i)*3,gr=ground(x,z);pos[o]=x;pos[o+1]=gr.h;pos[o+2]=z;
     c.copy(C[gr.k][0]).lerp(C[gr.k][1],n2(x*1.9+11,z*1.9));if(gr.k==='grass')c.lerp(col(0x8f9a58),.5*n2(x*7,z*7));
     colr[o]=c.r;colr[o+1]=c.g;colr[o+2]=c.b}));
   for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,d=a+nx,e=d+1;idx.push(a,d,b,b,d,e)}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(colr,3));geo.setIndex(idx);geo.computeVertexNormals();
   const top=new T.Mesh(geo,earth);top.castShadow=top.receiveShadow=true;g.add(top);
   // labels ask "is my point behind the ground?" many times a second: a coarse copy of the surface answers that, a few centimetres low so a point on the ground is never hidden by it
   const px=[],pz=[];for(let x=X0;x<X1-1e-6;x+=.2)px.push(x);px.push(X1,XW,XE-.004,XE+.004);px.sort((a,b)=>a-b);for(let z=Z0;z<Z1-1e-6;z+=.22)pz.push(z);pz.push(Z1);
   const pp=new Float32Array(px.length*pz.length*3),pi=[];pz.forEach((z,j)=>px.forEach((x,i)=>{const o=(j*px.length+i)*3;pp[o]=x;pp[o+1]=H(x,z)-.04;pp[o+2]=z}));
   for(let j=0;j<pz.length-1;j++)for(let i=0;i<px.length-1;i++){const a=j*px.length+i,b=a+1,d=a+px.length,e=d+1;pi.push(a,d,b,b,d,e)}
   const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setIndex(pi);ctx.occluders.push(new T.Mesh(pg,new T.MeshBasicMaterial({side:T.DoubleSide})))}

  // the void: a shoring panel fell across the trench and came to rest on the pipe and the far wall, so the soil bridged over it
  const PIPE={x:.16,y:-TD+.16,r:.16};
  const A=[-.134,-TD],F=[XE,-TD],B=[XE,-1.15];           // panel foot on the floor, wall foot, panel top on the wall
  const ZBK=.6,ZBT=.3;                                    // how far back the void runs, at the floor and under the panel
  // cut faces of the block
  const white=geo=>{const n=geo.getAttribute('position').count,a=new Float32Array(n*3).fill(1);geo.setAttribute('color',new T.BufferAttribute(a,3));return geo};
  const wallShape=(us,hOf,u0,u1,hole)=>{const sh=new T.Shape();sh.moveTo(u0,YB);sh.lineTo(u1,YB);for(let i=us.length-1;i>=0;i--)sh.lineTo(us[i],hOf(us[i]));sh.closePath();
    if(hole){const hp=new T.Path();hp.moveTo(...hole[0]);hole.slice(1).forEach(p=>hp.lineTo(...p));hp.closePath();sh.holes.push(hp)}return white(new T.ShapeGeometry(sh))};
  const addWall=geo=>{const m=new T.Mesh(geo,earth);m.castShadow=m.receiveShadow=true;g.add(m);ctx.occluders.push(m);return m};
  addWall(wallShape(xs,x=>H(x,Z1),X0,X1,[A,F,B]).translate(0,0,Z1));
  addWall(wallShape(xs.map(x=>-x).reverse(),x=>H(-x,Z0),-X1,-X0).rotateY(Math.PI).translate(0,0,Z0));
  addWall(wallShape(zs.map(z=>-z).reverse(),u=>H(X1,-u),-Z1,-Z0).rotateY(Math.PI/2).translate(X1,0,0));
  addWall(wallShape(zs,u=>H(X0,u),Z0,Z1).rotateY(-Math.PI/2).translate(X0,0,0));
  {const bt=new T.Mesh(white(new T.PlaneGeometry(X1-X0,Z1-Z0)).rotateX(Math.PI/2),std(0x4a443d,1));bt.position.set(0,YB,0);g.add(bt)}
  // inside of the void: floor, far wall and the soil that ran in at the back
  {const P=(p,z)=>[p[0],p[1],z],quad=(a,b,c,d)=>[...a,...b,...c,...a,...c,...d];
   const v=[...quad(P(A,Z1),P(F,Z1),P(F,ZBK),P(A,ZBK)),...quad(P(F,Z1),P(B,Z1),P(B,ZBT),P(F,ZBK)),...P(A,ZBK),...P(F,ZBK),...P(B,ZBT)];
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(v),3));
   const cc=new Float32Array(v.length);const k=col(0x6d655c);for(let i=0;i<cc.length;i+=3){cc[i]=k.r;cc[i+1]=k.g;cc[i+2]=k.b}
   geo.setAttribute('color',new T.BufferAttribute(cc,3));geo.computeVertexNormals();
   const m=new T.Mesh(geo,earthMaterial({l1:.28,l2:1.3,c:[0x3a2b1e,0xa98f6a,0x6d655c],fill:0x86694a,trench:[XW,XE,-1.62,TD],side:T.DoubleSide,ao:.3,ring:.8}));m.receiveShadow=true;g.add(m)}
  // drain pipe along the trench floor
  {const pm=concreteMaterial(0x9a9c9b,{ao:.45,ring:.9});const L=Z1-Z0;
   const outer=new T.Mesh(new T.CylinderGeometry(PIPE.r,PIPE.r,L,40,1,true).rotateX(Math.PI/2),pm);outer.position.set(PIPE.x,PIPE.y,(Z0+Z1)/2+.002);
   const inner=new T.Mesh(new T.CylinderGeometry(PIPE.r-.032,PIPE.r-.032,L,32,1,true).rotateX(Math.PI/2),std(0x2b2d2e,1,0,{side:T.BackSide}));inner.position.copy(outer.position);
   const lip=new T.Mesh(new T.RingGeometry(PIPE.r-.032,PIPE.r,40),pm);lip.position.set(PIPE.x,PIPE.y,Z1+.002);
   outer.castShadow=outer.receiveShadow=true;g.add(outer,inner,lip)}
  // the fallen panel: a sheet with two rails, lying on the line from the floor to the far wall
  {const dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy),ang=Math.atan2(dy,dx),nx=-dy/len,ny=dx/len,z0=.05,zl=Z1+.002-z0;
   const pm=patch(std(0xa58a61,1,0,{envMapIntensity:.25}),{ring:0,ao:.5,body:`diffuseColor.rgb*=.86+.24*vn(vec3(vWp.z*2.,vWp.y*30.,vWp.x*30.));`});
   const panel=new T.Group();panel.position.set((A[0]+B[0])/2,(A[1]+B[1])/2,z0+zl/2);panel.rotation.z=ang;
   const sheet=new T.Mesh(new T.BoxGeometry(len,.036,zl),pm);sheet.position.y=.018;panel.add(sheet);
   for(const u of [-.42,.4]){const rail=new T.Mesh(new T.BoxGeometry(.09,.07,zl),pm);rail.position.set(u*len,.071,0);panel.add(rail)}
   g.add(shade(panel));void nx,ny}
  // the trapped worker, sitting under the panel and knocking on the pipe with a wrench
  const worker=person(POSE.sit,{top:0xd7d43a,legs:0x39424d,hat:0xf2f2ee},.42);
  worker.position.set(.585,-TD,1.1);g.add(worker);
  {const wr=new T.Mesh(new T.CylinderGeometry(.012,.014,.26,8),patch(std(0x8b9097,.4,1),{ring:0,ao:.6}));const hp=worker.handR;
   wr.position.set(hp[0]-.045,hp[1]-.075,hp[2]+.04);wr.rotation.set(.5,0,.55);wr.castShadow=true;worker.armR.add(wr)}
  const src=V(PIPE.x+.07,PIPE.y+PIPE.r-.02,1.1+.36);
  const lamp=new T.PointLight(0xffe2b8,1.1,3.2,1.6);lamp.position.set(.5,-TD+.78,1.42);g.add(lamp);

  // on the surface: clods on the loose soil, broken boards, grass, cracks behind the scarp
  const R=rng(11);
  {const geo=new T.DodecahedronGeometry(1,0),mat=patch(std(0xffffff,1),{ring:0,body:`diffuseColor.rgb*=.85+.3*vn(vWp*29.);`}),N=420,im=new T.InstancedMesh(geo,mat,N),d=new T.Object3D(),c=new T.Color();
   for(let i=0;i<N;i++){let x,z,gr;do{x=X0+.1+R()*(X1-X0-.2);z=Z0+.1+R()*(Z1-Z0-.2);gr=ground(x,z)}while(!(gr.k==='fill'||gr.k==='spoil'||(gr.k==='dirt'&&R()<.12)||(gr.k==='scarp'&&R()<.3)));
     const s=gr.k==='fill'?.02+R()*R()*.085:.012+R()*.035;d.position.set(x,gr.h+s*.35,z);d.rotation.set(R()*6,R()*6,R()*6);d.scale.set(s*(.7+R()*.6),s*(.5+R()*.4),s*(.7+R()*.6));d.updateMatrix();im.setMatrixAt(i,d.matrix);
     im.setColorAt(i,c.set(R()<.2?0x8b8478:gr.k==='spoil'?0x9c8767:0x77603f).multiplyScalar(.8+R()*.4))}
   im.castShadow=im.receiveShadow=true;g.add(im)}
  {const wood=patch(std(0xb0895a,.9),{ring:0,body:`diffuseColor.rgb*=.82+.3*vn(vec3(vWp.x*3.,vWp.y*40.,vWp.z*40.));`});
   const board=(x,z,len,w,rx,ry,rz,sink)=>{const m=new T.Mesh(new T.BoxGeometry(len,.038,w),wood);m.position.set(x,H(x,z)+sink,z);m.rotation.set(rx,ry,rz);g.add(shade(m))};
   board(.25,-.35,1.7,.19,.05,.5,.34,.16);board(-.5,.45,1.3,.19,-.1,-1.1,-.12,.05);board(.42,-1.45,2.0,.19,.1,1.45,.5,.3);board(-.05,1.75,1.1,.14,.3,.2,-.2,.02);
   const strut=new T.Mesh(new T.CylinderGeometry(.03,.03,.95,12),std(0xb4b8bd,.4,1));strut.position.set(.3,H(.3,.75)+.02,.75);strut.rotation.set(1.45,0,.9);g.add(shade(strut))}
  {const blade=new T.BufferGeometry();const v=[];for(let k=0;k<4;k++){const a=k*1.7+.3,c=Math.cos(a),s=Math.sin(a),l=.5+.5*((k*7)%3)/2;v.push(-.11*c,0,-.11*s,.11*c,0,.11*s,.55*s*l,l,-.55*c*l)}
   blade.setAttribute('position',new T.BufferAttribute(new Float32Array(v),3));blade.computeVertexNormals();
   const N=2600,im=new T.InstancedMesh(blade,std(0xffffff,.9,0,{side:T.DoubleSide}),N),d=new T.Object3D(),c=new T.Color();
   for(let i=0;i<N;i++){let x,z,gr;do{x=X0+.03+R()*(X1-X0-.06);z=Z0+.03+R()*(Z1-Z0-.06);gr=ground(x,z)}while(gr.k!=='grass');
     const s=.028+R()*.034;d.position.set(x,gr.h-.003,z);d.rotation.set(0,R()*6.28,0);d.scale.set(s,s*(.8+R()*.6),s);d.updateMatrix();im.setMatrixAt(i,d.matrix);im.setColorAt(i,c.set(0x73833f).lerp(col(0x9aa35e),R()))}
   im.receiveShadow=true;g.add(im)}
  {// tension cracks in the turf behind the scarp: narrow dark strips lying on the ground
   const v=[];const strip=(z0,z1,off,w)=>{let px=null;for(let z=z0;z<=z1;z+=.07){const x=crest(z)-off+.09*(n2(z*5,off*9)-.5)+.03*(n2(z*19,off)-.5),wd=w*(.25+1.5*n2(z*7,2)),y=H(x,z)+.006;
     if(px){v.push(px[0]-px[3],px[1],px[2],px[0]+px[3],px[1],px[2],x+wd,y,z,px[0]-px[3],px[1],px[2],x+wd,y,z,x-wd,y,z)}px=[x,y,z,wd]}};
   strip(-1.5,.7,.24,.006);strip(-.2,1.7,.42,.004);strip(-1.85,-.9,.5,.0035);
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(v),3));geo.computeVertexNormals();
   g.add(new T.Mesh(geo,std(0x1c1611,1,0,{side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2})))}

  // Cicada seeds, planted: spike in the soil, foot on the surface, a few degrees off upright as they land
  const glb=await ctx.load('models/cicada.glb');
  const SPOTS=[[1.1,.5],[-2.1,1.25],[-2.45,-1.0],[2.5,-1.35],[2.55,1.4]],seeds=[];
  SPOTS.forEach(([x,z],i)=>{const s=glb.clone(true),y=H(x,z);
    const e=.03,n=V(H(x-e,z)-H(x+e,z),2*e,H(x,z-e)-H(x,z+e)).normalize();          // stand on the local slope
    const lean=new T.Quaternion().setFromAxisAngle(V(Math.cos(i*2.4),0,Math.sin(i*2.4)),(.02+.045*R()));
    s.quaternion.setFromUnitVectors(V(0,1,0),n).multiply(lean).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),R()*6.28));
    s.position.set(x,y-.004,z);g.add(shade(s));seeds.push({pos:V(x,y,z),top:V(x,y+.24,z),d:V(x,y,z).distanceTo(src)})});
  // a rescuer standing well back from the edge
  const rescuer=person(POSE.stand,{top:0x25344a,legs:0x1f2a3a,hat:0xe9c63a,band:0xd9dd4a});
  rescuer.position.set(2.55,H(2.55,-.1),-.1);rescuer.rotation.y=-1.7;g.add(rescuer);

  // the area the seeds point to, drawn on the surface over the buried worker
  const zone=surfaceZone({cx:.1,cz:1.0,rx:.6,rz:.8,H});g.add(zone);

  let tPrev=0;
  return {group:g,src,seeds,lam:.9,reach:5.6,
    box:new T.Box3(V(X0,YB,Z0),V(X1,.5,Z1)),
    home:{az:-.3,el:.3,target:V(0,-1.1,0)},sun:V(.55,1.05,.62),
    spots:[
      {a:V(.1,H(.1,1.0)+.05,1.0),off:[-26,-92],cls:'a-cb',cam:{t:V(.15,-.9,1.0),az:.5,el:.72,d:5}},
      {a:V(.56,-TD+.74,Z1),off:[96,44],cls:'a-rt',cam:{t:V(.42,-2.12,1.6),az:.1,el:.07,d:3.1}},
      {a:V(.7,-1.6,Z1),off:[96,-6],cls:'a-rt',cam:{t:V(.45,-1.95,1.7),az:-.3,el:.2,d:3.8}},
      {a:V(-.5,-1.2,Z1),off:[-30,150],cls:'a-ct',cam:{t:V(-.35,-.95,1.3),az:-.5,el:.5,d:5.4}},
      {a:seeds[4].pos.clone().add(V(0,.1,0)),off:[56,-34],cls:'a-rb',cam:{t:seeds[4].pos.clone().add(V(0,.07,0)),az:-.7,el:.3,d:.95}},
      {a:V(X0,-.13,Z1),off:[-30,-6],cls:'a-lt',cam:{t:V(X0+.5,-.2,Z1),az:-.28,el:.12,d:3}},
      {a:V(X0,-.8,Z1),off:[-30,0],cls:'a-lt',cam:{t:V(X0+.5,-.8,Z1),az:-.28,el:.1,d:3.2}},
      {a:V(X0,-2.1,Z1),off:[-30,0],cls:'a-lt',cam:{t:V(X0+.5,-2,Z1),az:-.28,el:.08,d:3.4}}],
    update(t,phase){const s=phase-Math.floor(phase),lift=s<.82?smooth(s/.82):1-smooth((s-.82)/.18);worker.armR.rotation.x=-.42*lift;void tPrev;tPrev=t},
    still(){worker.armR.rotation.x=-.2}};
}

// a dashed outline with a faint fill, laid on a surface given by its height function
function surfaceZone({cx,cz,rx,rz,H}){
  const g=new T.Group(),N=96,w=.022,lift=.035,line=[],fill=[];
  const pt=k=>{const a=k/N*Math.PI*2,x=cx+rx*Math.cos(a),z=cz+rz*Math.sin(a);return V(x,H(x,z)+lift,z)};
  const cen=V(cx,H(cx,cz)+lift,cz);
  for(let k=0;k<N;k++){const p=pt(k),q=pt(k+1);
    fill.push(cen.x,cen.y,cen.z,q.x,q.y,q.z,p.x,p.y,p.z);
    if(k%4>1)continue;                                                // dashes: two segments on, two off
    const dir=q.clone().sub(p).normalize(),side=V(0,1,0).cross(dir).normalize().multiplyScalar(w);
    const a=p.clone().sub(side),b=p.clone().add(side),c=q.clone().add(side),d=q.clone().sub(side);
    line.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,a.x,a.y,a.z,c.x,c.y,c.z,d.x,d.y,d.z)}
  const geoOf=v=>{const ge=new T.BufferGeometry();ge.setAttribute('position',new T.BufferAttribute(new Float32Array(v),3));return ge};
  const f=new T.Mesh(geoOf(fill),new T.MeshBasicMaterial({color:0xff5a1f,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}));
  const l=new T.Mesh(geoOf(line),new T.MeshBasicMaterial({color:0xff6a2c,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3}));
  f.renderOrder=2;l.renderOrder=3;g.add(f,l);return g;
}

// ------------------------------------------------------------------ scene: Onyx, inside the pile
async function insidePile(ctx){
  const g=new T.Group(),pile=await ctx.json('models/pile.json'),glb=await ctx.load('models/onyx.glb');
  const X=4.05,Z=3.3,YB=-.7;
  // the ground under the building: floor slab, hardcore, soil
  const earth=earthMaterial({l1:.13,l2:.42,c:[0xa7a6a0,0x9a8468,0x5d5043],ring:.55});
  {const geo=new T.BoxGeometry(2*X,-YB,2*Z,1,1,1).translate(0,YB/2,0),n=geo.getAttribute('position').count,c=new Float32Array(n*3),k=col(0xa9a7a0);
   for(let i=0;i<n;i++){c[i*3]=k.r;c[i*3+1]=k.g;c[i*3+2]=k.b}geo.setAttribute('color',new T.BufferAttribute(c,3));
   const pad=new T.Mesh(geo,earth);pad.receiveShadow=true;pad.castShadow=true;g.add(pad);ctx.occluders.push(pad)}
  const conc=concreteMaterial(0xb9b8b1),concDark=concreteMaterial(0xa3a29b),brick=brickMaterial(),brickLoose=std(0xa5563a,.9);
  const q=new T.Quaternion(),p=V(),one=V(1,1,1),m4=new T.Matrix4();
  const place=(o,it)=>{o.position.set(...it.p);o.quaternion.set(...it.q);return o};
  const bars=[];   // reinforcing bars sticking out of broken concrete: [matrix of the piece, start, direction, length]
  const R=rng(5);
  const chunkSets=pile.shapes.map(()=>[]),bricks=[];
  const pucks=[],slabs=[],puckBox=new T.Box3().setFromObject(glb);
  const contactGeo=(()=>{const N=40,r0=.036,r1=.082,v=[],c=[];const ring=(ra,aa,rb,ab)=>{for(let k=0;k<N;k++){const a=k/N*Math.PI*2,b=(k+1)/N*Math.PI*2;
      const P=(r,t)=>[r*Math.cos(t),0,-r*Math.sin(t)];v.push(...P(ra,a),...P(rb,a),...P(rb,b),...P(ra,a),...P(rb,b),...P(ra,b));for(const al of [aa,ab,ab,aa,ab,aa])c.push(.07,.06,.05,al)}};
    ring(0,.5,r0,.5);ring(r0,.5,.054,.34);ring(.054,.34,r1,0);
    const ge=new T.BufferGeometry();ge.setAttribute('position',new T.BufferAttribute(new Float32Array(v),3));ge.setAttribute('color',new T.BufferAttribute(new Float32Array(c),4));return ge})();
  const contactMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  for(const it of pile.items){
    if(it.k==='slab'){
      const sh=new T.Shape();it.o.forEach(([x,z],i)=>i?sh.lineTo(x,z):sh.moveTo(x,z));sh.closePath();
      const geo=new T.ExtrudeGeometry(sh,{depth:it.t,bevelEnabled:false}).rotateX(Math.PI/2).translate(0,it.t/2,0);
      const me=place(new T.Mesh(geo,conc),it);me.castShadow=me.receiveShadow=true;g.add(me);ctx.occluders.push(me);slabs.push(me);me.updateMatrixWorld();
      (it.e||[]).forEach(i=>{const a=it.o[i],b=it.o[(i+1)%it.o.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),nx=dz/L,nz=-dx/L,cx=it.o.reduce((s,v)=>s+v[0],0)/it.o.length,cz=it.o.reduce((s,v)=>s+v[1],0)/it.o.length;
        const sgn=((a[0]+b[0])/2-cx)*nx+((a[1]+b[1])/2-cz)*nz>0?1:-1;
        for(let u=.12;u<L-.08;u+=.2+R()*.06){const s=V(a[0]+dx*u/L,(R()<.5?-1:1)*it.t*.22,a[1]+dz*u/L),d=V(nx*sgn,(R()-.6)*.9,nz*sgn+(R()-.5)*.5).normalize();
          bars.push([me.matrixWorld.clone(),s,d,.08+R()*.16])}});
    }else if(it.k==='chunk'){chunkSets[it.s].push(it)}
    else if(it.k==='brick'){bricks.push(it)}
    else if(it.k==='puck'){const o=place(glb.clone(true),it);g.add(shade(o));pucks.push(o);const c=place(new T.Mesh(contactGeo,contactMat),it);c.translateY((V(0,1,0).applyQuaternion(c.quaternion).y>0?1:-1)*(puckBox.min.y+.003));c.renderOrder=1;g.add(c)}
    else{ // beams, broken columns, standing stubs, wall remnants
      const me=place(new T.Mesh(new T.BoxGeometry(...it.b),it.k==='wall'?brick:it.k==='beam'?concDark:conc),it);me.castShadow=me.receiveShadow=true;g.add(me);ctx.occluders.push(me);me.updateMatrixWorld();
      if(it.k==='stub'||it.k==='column'){const [w,h,d]=it.b;for(const sx of [-1,1])for(const sz of [-1,1])for(const end of (it.k==='stub'?[1]:[-1,1])){
        bars.push([me.matrixWorld.clone(),V(sx*(w/2-.05),end*h/2-.02*end,sz*(d/2-.05)),V((R()-.5)*.7,end,(R()-.5)*.7).normalize(),.12+R()*.2])}}
      if(it.k==='beam'){const [w,h,d]=it.b,long=w>d?0:2;for(const end of [-1,1])for(const a of [-1,1])for(const b of [-1,1]){
        const s=V(),dir=V();if(long===0){s.set(end*w/2,a*(h/2-.05),b*(d/2-.05));dir.set(end,(R()-.5)*.8,(R()-.5)*.8)}else{s.set(b*(w/2-.05),a*(h/2-.05),end*d/2);dir.set((R()-.5)*.8,(R()-.5)*.8,end)}
        bars.push([me.matrixWorld.clone(),s,dir.normalize(),.08+R()*.16])}}
    }
  }
  // loose rubble, one instanced mesh per chunk shape
  const tint=new T.Color();
  pile.shapes.forEach((tri,si)=>{const set=chunkSets[si];if(!set.length)return;
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(tri),3));geo.computeVertexNormals();
    const im=new T.InstancedMesh(geo,concreteMaterial(0xffffff),set.length);
    set.forEach((it,i)=>{m4.compose(p.set(...it.p),q.set(...it.q),one.set(it.z,it.z,it.z));im.setMatrixAt(i,m4);im.setColorAt(i,it.c?tint.set(0xa5563a).multiplyScalar(.8+R()*.35):tint.set(0xb4b3ac).multiplyScalar(.82+R()*.3))});
    im.castShadow=im.receiveShadow=true;g.add(im)});
  if(bricks.length){const im=new T.InstancedMesh(new T.BoxGeometry(.2,.07,.1),brickLoose,bricks.length);
    bricks.forEach((it,i)=>{m4.compose(p.set(...it.p),q.set(...it.q),one.set(1,1,1));im.setMatrixAt(i,m4);im.setColorAt(i,tint.set(0xffffff).multiplyScalar(.78+R()*.4))});im.castShadow=im.receiveShadow=true;g.add(im)}
  if(bars.length){const im=new T.InstancedMesh(new T.CylinderGeometry(.007,.007,1,6).translate(0,.5,0),std(0x4a3327,.7,.6),bars.length),lq=new T.Quaternion(),lm=new T.Matrix4();
    bars.forEach(([mw,s,d,len],i)=>{lq.setFromUnitVectors(V(0,1,0),d);lm.compose(s,lq,one.set(1,len,1));im.setMatrixAt(i,m4.multiplyMatrices(mw,lm))});im.castShadow=true;g.add(im)}

  // the trapped person, lying in the gap the fallen floor left against the standing wall
  const P=pile.person,trapped=person(POSE.lie,{top:0x4f6f8f,legs:0x3a3f47,hat:null,band:0x4f6f8f},.4);
  trapped.position.set(P.x,0,P.z+(P.flip?.1:-.1));if(P.flip)trapped.rotation.y=Math.PI;g.add(trapped);
  {const rock=new T.Mesh(new T.DodecahedronGeometry(.05,0),concreteMaterial(0x9d9c96,{ring:0,ao:.5}));const hp=trapped.handR;rock.position.set(hp[0],hp[1]+.05,hp[2]);rock.scale.set(1,.8,1.1);trapped.armR.add(rock)}
  trapped.updateMatrixWorld(true);
  const src=trapped.armR.localToWorld(V(...trapped.handR).add(V(0,.1,0)));
  const lamp=new T.PointLight(0xffe2b8,.9,3,1.6);lamp.position.set(P.x+.1,.6,P.z+.3);g.add(lamp);

  // the part of the pile the pucks point to: an outlined block of space, not a point
  const S=pile.section||{min:[.35,0,-1.9],max:[2.7,1.9,.9]};
  {const sz=V(S.max[0]-S.min[0],S.max[1]-S.min[1],S.max[2]-S.min[2]),c=V((S.max[0]+S.min[0])/2,(S.max[1]+S.min[1])/2,(S.max[2]+S.min[2])/2),bg=new T.BoxGeometry(sz.x,sz.y,sz.z);
   const edges=edgeTubes(new T.EdgesGeometry(bg),.011);edges.position.copy(c);g.add(edges);
   const f=new T.Mesh(bg,new T.MeshBasicMaterial({color:0xff5a1f,transparent:true,opacity:.07,depthWrite:false,side:T.DoubleSide}));f.position.copy(c);f.renderOrder=2;g.add(f)}

  const top=pile.top||2.4;
  const seeds=pucks.map(o=>({pos:o.position.clone(),top:o.position.clone().add(V(0,.09,0)),d:o.position.distanceTo(src)}));
  const near=seeds.slice().sort((a,b)=>a.d-b.d)[0];
  let hero=pile.hero!=null?seeds[pile.hero]:near;
  return {group:g,src,seeds,lam:.8,reach:6.5,
    box:new T.Box3(V(-X,YB,-Z),V(X,top,Z)),
    home:{az:1.18,el:.3,target:V(0,.3,0)},
    spots:[
      {a:V(S.max[0],S.max[1],(S.min[2]+S.max[2])/2-.5),off:[-40,-72],cls:'a-cb',cam:{t:V((S.min[0]+S.max[0])/2,.8,(S.min[2]+S.max[2])/2),az:1.3,el:.34,d:6.6}},
      {a:hero.pos.clone().add(V(0,.03,0)),off:[84,-30],cls:'a-rb',cam:{t:hero.pos.clone(),az:-.6,el:.4,d:.78}},
      {a:trapped.localToWorld(V(0,.2,.4)),off:[40,84],cls:'a-ct',cam:{t:V(P.x,.3,P.z),az:1.42,el:.34,d:3.1}},
      {a:V(-1.15,.64,1.9),off:[-64,60],cls:'a-ct',cam:{t:V(-1,.6,.6),az:-.6,el:.14,d:5}}],
    update(t,phase){const s=phase-Math.floor(phase),lift=s<.82?smooth(s/.82):1-smooth((s-.82)/.18);trapped.armR.rotation.x=.3*lift},
    still(){trapped.armR.rotation.x=.12}};
}
// box edges as thin tubes, so the outline keeps a real width when the camera comes close
function edgeTubes(edgeGeo,r){
  const pa=edgeGeo.getAttribute('position'),n=pa.count/2,im=new T.InstancedMesh(new T.CylinderGeometry(r,r,1,6),new T.MeshBasicMaterial({color:0xff6a2c}),n),a=V(),b=V(),m=new T.Matrix4(),q=new T.Quaternion();
  for(let i=0;i<n;i++){a.fromBufferAttribute(pa,i*2);b.fromBufferAttribute(pa,i*2+1);const d=b.clone().sub(a),L=d.length();q.setFromUnitVectors(V(0,1,0),d.normalize());m.compose(a.clone().add(b).multiplyScalar(.5),q,V(1,L,1));im.setMatrixAt(i,m)}
  im.renderOrder=3;return im;
}

const SCENES={cicada:belowGround,onyx:insidePile};

// ------------------------------------------------------------------ the stage: renderer, camera, controls, labels
export async function mount(fig,registry){
  const media=fig.querySelector('.scene-media'),cv=fig.querySelector('.scene-cv'),info=fig.querySelector('.scene-info'),tip=fig.querySelector('.scene-tip');
  const items=[...fig.querySelectorAll('.scene-key li')],title=info.querySelector('.si-t'),text=info.querySelector('.si-p');
  const marks=[...fig.querySelectorAll('[data-spot]')],leads=document.createElement('div');leads.className='scene-leads';leads.setAttribute('aria-hidden','true');media.insertBefore(leads,media.querySelector('.cl,.mk,.scene-tools'));
  const say=(msg,ms)=>{if(!tip)return;tip.textContent=msg;tip.classList.add('show');clearTimeout(say.t);if(ms)say.t=setTimeout(()=>tip.classList.remove('show'),ms)};
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas:cv,antialias:DEV.aa,alpha:true,powerPreference:touch?'default':'high-performance'})}
  catch(e){fig.classList.add('s3d-off');say('This browser cannot show the 3D view, so this is a picture of it.');return}
  fig.classList.add('s3d-loading');say('Loading the 3D model');
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.02;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  renderer.setClearColor(0,0);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1.6,.04,90);
  // the soft room light on every surface; made again if the browser drops the GPU context, since it is drawn, not loaded
  const makeEnv=()=>{const pm=new T.PMREMGenerator(renderer);if(scene.environment)scene.environment.dispose();scene.environment=pm.fromScene(new T.RoomEnvironment(),.04).texture;scene.environmentIntensity=.3;pm.dispose()};
  makeEnv();
  scene.add(new T.HemisphereLight(0xdfe9f5,0x8a7d6b,.62));
  const sun=new T.DirectionalLight(0xfff1dc,3.1);sun.castShadow=true;sun.shadow.mapSize.set(DEV.shadow,DEV.shadow);sun.shadow.bias=-.0004;sun.shadow.normalBias=.012;sun.shadow.radius=2.2;scene.add(sun,sun.target);

  // site.js starts fetching the model files while this code is still on its way (fig.s3dPre); anything it did not fetch, or failed to, is fetched here
  const loader=new T.GLTFLoader();
  const bytes=url=>Promise.resolve(fig.s3dPre&&fig.s3dPre[url]).then(b=>b||Promise.reject()).catch(()=>fetch(url).then(r=>{if(!r.ok)throw new Error(url);return r.arrayBuffer()}));
  const ctx={occluders:[],load:url=>bytes(url).then(b=>loader.parseAsync(b,'')).then(r=>r.scene),json:url=>bytes(url).then(b=>JSON.parse(new TextDecoder().decode(b)))};
  let def;
  try{def=await SCENES[fig.dataset.scene3d](ctx)}
  catch(e){fig.classList.remove('s3d-loading');fig.classList.add('s3d-off');say('The 3D view could not load, so this is a picture of it.');renderer.dispose();throw e}
  scene.add(def.group);fig.s3dPre={};   // the fetched bytes are parsed now; let them go
  // sun from the front left, so the cut face is lit; its shadow box covers the whole model
  {const c=def.box.getCenter(V()),r=def.box.getSize(V()).length()/2;sun.target.position.copy(c);sun.position.copy(c).add((def.sun||V(-.5,1.05,.62)).normalize().multiplyScalar(r*2.2));
   Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.1,far:r*4.6});sun.shadow.camera.updateProjectionMatrix()}
  // a soft shadow under the model, on the page
  {const sz=def.box.getSize(V()),c=def.box.getCenter(V()),m=1.1,geo=new T.PlaneGeometry(sz.x+2*m,sz.z+2*m,36,36).rotateX(-Math.PI/2),pa=geo.getAttribute('position'),a=new Float32Array(pa.count*4);
   for(let i=0;i<pa.count;i++){const dx=Math.max(0,Math.abs(pa.getX(i))-sz.x/2+.25),dz=Math.max(0,Math.abs(pa.getZ(i))-sz.z/2+.25),d=Math.hypot(dx,dz)/(m+.25);a[i*4]=.06;a[i*4+1]=.08;a[i*4+2]=.1;a[i*4+3]=.3*Math.pow(clamp(1-d,0,1),2)}
   geo.setAttribute('color',new T.BufferAttribute(a,4));const sh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));sh.position.set(c.x,def.box.min.y-.02,c.z);scene.add(sh)}
  wave.uSrc.value=def.src;   // set per frame below, since both scenes share the uniforms

  const controls=new T.OrbitControls(camera,cv);
  Object.assign(controls,{enableDamping:true,dampingFactor:.1,rotateSpeed:.75,zoomSpeed:1.1,zoomToCursor:true,minDistance:.22,maxPolarAngle:Math.PI*.53,minPolarAngle:.12,screenSpacePanning:true});
  controls.touches={ONE:T.TOUCH.ROTATE,TWO:T.TOUCH.DOLLY_PAN};
  cv.style.touchAction='pan-y';   // a vertical swipe still scrolls the page; sideways drags and two fingers move the model
  // OrbitControls turns by the drag's share of the canvas height, so on a short phone canvas a small swipe spun the model half round.
  // A finger turns it by about as much per centimetre as a mouse does on a desktop-sized canvas.
  const spin=e=>{controls.rotateSpeed=e.pointerType==='touch'?.75*clamp(H/560,.4,1):.75};

  // ---- camera: home view fitted to the frame, close-ups, and easing between them
  const dirOf=(az,el)=>V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
  const corners=[];for(const x of [def.box.min.x,def.box.max.x])for(const y of [def.box.min.y,def.box.max.y])for(const z of [def.box.min.z,def.box.max.z])corners.push(V(x,y,z));
  const small=()=>getComputedStyle(info).position==='static';
  const homeView=()=>{
    const dir=dirOf(def.home.az,def.home.el),t=def.home.target,cam=camera.clone();cam.clearViewOffset();cam.aspect=camera.aspect;cam.updateProjectionMatrix();
    const fits=d=>{cam.position.copy(t).addScaledVector(dir,d);cam.lookAt(t);cam.updateMatrixWorld();const v=V();return corners.every(c=>{v.copy(c).project(cam);return Math.abs(v.x)<.93&&v.y<.84&&v.y>-.93})};
    let lo=1,hi=70;for(let i=0;i<22;i++){const mid=(lo+hi)/2;fits(mid)?hi=mid:lo=mid}
    return {pos:t.clone().addScaledVector(dir,hi),target:t.clone(),d:hi};
  };
  const spotView=i=>{const c=def.spots[i].cam,k=small()?1.25:1;return {pos:c.t.clone().addScaledVector(dirOf(c.az,c.el),c.d*k),target:c.t.clone()}};
  let W=0,H=0,atHome=true,fly=null,shift=0,shiftTo=0,dirty=true,cur=-1,from=null,engaged=false;
  const setShift=px=>{shift=px;if(Math.abs(px)<.5)camera.clearViewOffset();else camera.setViewOffset(W,H,-px,0,W,H)};
  const flyTo=(view,ms=950)=>{
    if(reduce||!W){camera.position.copy(view.pos);controls.target.copy(view.target);setShift(shiftTo);controls.update();occAll=true;calm=true;dirty=true;kick();return}
    const t0=controls.target.clone(),o0=camera.position.clone().sub(t0),o1=view.pos.clone().sub(view.target);
    fly={t:performance.now(),ms,t0,t1:view.target.clone(),q:new T.Quaternion().setFromUnitVectors(o0.clone().normalize(),o1.clone().normalize()),o0,d0:o0.length(),d1:o1.length(),s0:shift,s1:shiftTo};
    controls.enabled=false;kick();
  };
  const goHome=ms=>{atHome=true;shiftTo=0;flyTo(homeView(),ms)};

  // ---- labels: buttons pinned to points in the model
  // Everything that rides on the model is moved with transforms only, so a moving camera never makes the page lay itself out again.
  const ANCHOR={'a-rt':' translate(6px,-50%)','a-rb':' translate(6px,-50%)','a-lt':' translate(calc(-100% - 6px),-50%)','a-lb':' translate(calc(-100% - 6px),-50%)','a-cb':' translate(-50%,calc(-100% - 6px))','a-ct':' translate(-50%,6px)'};
  const put=(el,key,v)=>{if(el[key]!==v){el[key]=v;el.style.transform=v}},flag=(el,key,on)=>{if(el[key]!==on){el[key]=on;el.classList.toggle('away',on)}};
  const at=(x,y)=>`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
  const L=def.spots.map((sp,i)=>{const o={sp,cl:fig.querySelector(`.cl[data-spot="${i}"]`),mk:fig.querySelector(`.scene-media .mk[data-spot="${i}"]`),hid:false};
    if(o.cl){o.cl.classList.add(sp.cls);o.tail=ANCHOR[sp.cls]||'';const kind=o.cl.classList.contains('hot')?' hot':o.cl.classList.contains('minor')?' minor':'';
      o.ln=document.createElement('i');o.ln.className='ld'+kind;o.dot=document.createElement('i');o.dot.className='dot'+kind;leads.append(o.ln,o.dot)}
    return o});
  const order=def.seeds.map((s,i)=>i).sort((a,b)=>def.seeds[a].d-def.seeds[b].d);
  const badges=order.map((si,rank)=>{const b=document.createElement('span');b.className='bd'+(rank?'':' hot');b.textContent=rank+1;b.setAttribute('aria-hidden','true');media.insertBefore(b,media.querySelector('.cl,.mk,.scene-tools'));return {el:b,s:def.seeds[si]}});
  const ray=new T.Raycaster(),pv=V(),pd=V(),vt=V(),qt=new T.Quaternion(),pCam=V(),pTgt=V();
  const hidden=a=>{pd.copy(a).sub(camera.position);const dist=pd.length();ray.set(camera.position,pd.normalize());ray.far=dist-.06;return ray.intersectObjects(ctx.occluders,false).length>0};
  // "is this point behind the model?" is asked for two points a frame, in turn, so the answer for every point stays fresh without a pause
  const pins=[...L.map(o=>({o,a:o.sp.a})),...badges.map(b=>({o:b,a:b.s.top}))];let pinI=0,occAll=true;
  const onScreen=()=>!(pv.z>1||Math.abs(pv.x)>1.02||Math.abs(pv.y)>1.02);
  const placeLabels=()=>{
    for(let k=occAll?pins.length:2;k>0;k--){const p=pins[pinI=(pinI+1)%pins.length];pv.copy(p.a).project(camera);p.o.hid=onScreen()&&hidden(p.a)}
    occAll=false;
    const sc=clamp(W/1000,.62,1.15);
    for(const o of L){pv.copy(o.sp.a).project(camera);const off=!onScreen()||o.hid,x=(pv.x*.5+.5)*W,y=(-pv.y*.5+.5)*H;
      if(o.cl){flag(o.cl,'_a',off);flag(o.ln,'_a',off);flag(o.dot,'_a',off);
        if(!off||o.cl._t===undefined){const lx=clamp(x+o.sp.off[0]*sc,8,W-8),ly=clamp(y+o.sp.off[1]*sc,14,H-14),dx=lx-x,dy=ly-y;
          put(o.cl,'_t',at(lx,ly)+o.tail);put(o.dot,'_t',at(x,y));put(o.ln,'_t',`${at(x,y)} rotate(${Math.atan2(dy,dx).toFixed(4)}rad) scaleX(${Math.hypot(dx,dy).toFixed(1)})`)}}
      if(o.mk){flag(o.mk,'_a',off);if(!off||o.mk._t===undefined)put(o.mk,'_t',at(x,y))}}
    for(const b of badges){pv.copy(b.s.top).project(camera);const off=!onScreen()||b.hid;flag(b.el,'_a',off);b.x=(pv.x*.5+.5)*W;b.y=(-pv.y*.5+.5)*H-16}
  };

  // ---- drawing: only while the figure is on screen; continuously when the rings move, otherwise on change.
  // How many pixels a frame gets is a budget, not the screen's full density: a still view gets the larger one and is sharp,
  // a moving view gets the smaller one so turning stays smooth, and the sharp frame comes back the moment the camera rests.
  // calibrate() times a few frames at start to set both for this machine; the pacer lowers them if frames still arrive late.
  const DPR=Math.min(devicePixelRatio||1,DEV.dpr),F=.5,ST={n:0,gaps:[]};   // F: knocks per second; ST: counters for the test scripts
  let vis=false,rafId=0,pr=0,tLast=0,tRaf=0,lite=reduce,calm=true,moving=false,tMove=0,ranMove=false,ranIdle=false;
  let budStill=DEV.still,budMove=DEV.move,emaM=0,nM=0,emaI=0,nI=0,tried=null,locked=false,gpuMs=0;
  // the rest: on a phone or tablet, after a while with no touch the knocking stops where it is and nothing is drawn until the next touch
  let nap=DEV.nap,asleep=false,napPhase=0,tAct=performance.now(),lost=false;
  const wake=()=>{tAct=performance.now();if(asleep){asleep=false;dirty=true;kick()}};
  const prFor=b=>Math.round(clamp(Math.sqrt(b/(W*H)),.5,DPR)*20)/20;
  const setPr=v=>{if(v===pr)return;pr=v;renderer.setPixelRatio(pr);renderer.setSize(W,H,false)};
  const resize=()=>{const r=media.getBoundingClientRect();if(!r.width||!r.height)return;W=r.width;H=r.height;pr=0;setPr(prFor(budStill));camera.aspect=W/H;setShift(shift);camera.updateProjectionMatrix();
    if(atHome&&!fly){const h=homeView();camera.position.copy(h.pos);controls.target.copy(h.target);controls.update()}
    controls.maxDistance=homeView().d*1.5;occAll=true;calm=true;dirty=true;kick()};
  const draw=(now,phase)=>{
    wave.uSrc.value=def.src;wave.uPhase.value=phase;wave.uLam.value=def.lam;wave.uReach.value=def.reach;
    if(lite)def.still();else def.update(now/1000,phase);
    renderer.render(scene,camera)};
  const calibrate=()=>{
    const gl=renderer.getContext(),px=new Uint8Array(4),ts=[];
    draw(performance.now(),.35);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);              // the first frame also builds the shaders and the shadow map, so it does not count
    for(let i=0;i<3;i++){const t=performance.now();draw(t,.35);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const d=performance.now()-t;ts.push(d);if(d>150)break}
    gpuMs=Math.min(...ts);if(gpuMs<.5)return;                      // too quick to measure: leave the budgets as they are
    const perPx=gpuMs/(W*H*pr*pr);
    if(gpuMs>24)budStill=clamp(22/perPx,1e6,budStill);
    budMove=clamp(8/perPx,4.5e5,budStill);
    const p1=prFor(budStill);if(perPx*W*H*p1*p1>60)lite=true;                                  // even the smaller still frame is too slow to animate the rings: keep them still
  };
  const frame=now=>{
    rafId=0;if(!vis||document.hidden||lost)return;
    const gap=tRaf?now-tRaf:0;tRaf=now;
    if(fly){const k=clamp((now-fly.t)/fly.ms,0,1),e=1-Math.pow(1-k,4);
      qt.identity().slerp(fly.q,e);vt.copy(fly.o0).normalize().applyQuaternion(qt).multiplyScalar(fly.d0*Math.pow(fly.d1/fly.d0,e));
      controls.target.lerpVectors(fly.t0,fly.t1,e);camera.position.copy(controls.target).add(vt);camera.lookAt(controls.target);setShift(fly.s0+(fly.s1-fly.s0)*e);camera.updateProjectionMatrix();
      if(k>=1){fly=null;controls.enabled=true;controls.update()}dirty=true}
    else{
      // the glide after a drag is timed by the clock, not counted in frames: a device that draws few frames per second would otherwise keep gliding for many seconds
      controls.dampingFactor=1-Math.pow(.9,clamp(gap||16.7,8,250)/16.7);
      if(controls.update())dirty=true}
    // keep the pivot inside the model so it cannot be lost off screen
    if(!fly){const t=controls.target,b=def.box;const cx=clamp(t.x,b.min.x,b.max.x),cy=clamp(t.y,b.min.y,b.max.y),cz=clamp(t.z,b.min.z,b.max.z);
      if(cx!==t.x||cy!==t.y||cz!==t.z){camera.position.x+=cx-t.x;camera.position.y+=cy-t.y;camera.position.z+=cz-t.z;t.set(cx,cy,cz);dirty=true}}
    // roughly how many pixels the picture moved since the last frame
    const step=(camera.position.distanceTo(pCam)+controls.target.distanceTo(pTgt))/camera.position.distanceTo(controls.target)*H*1.87;pCam.copy(camera.position);pTgt.copy(controls.target);
    if(!fly&&dirty&&step>0&&step<.1){controls.enableDamping=false;controls.update();controls.enableDamping=true}   // the glide after a drag has slowed to a crawl: end it
    if(dirty&&!calm&&(fly||step>.5)){moving=true;tMove=now}
    else if(moving&&now-tMove>180){moving=false;dirty=true;occAll=true}                      // the camera has come to rest: draw the sharp frame
    // the pacer: how long after a drawn frame did the next one get its turn?
    if(gap&&ranMove&&moving&&dirty){emaM=nM++?emaM+(Math.min(gap,120)-emaM)*.15:gap;
      if(nM>=12&&emaM>21&&!locked){
        if(tried&&emaM>tried.ema*.88){budMove=tried.bud;locked=true}                         // fewer pixels did not help, so something else sets the rate (a 30 Hz screen, a power-saving mode)
        else if(prFor(budMove)>.5&&budMove>4.5e5){tried={bud:budMove,ema:emaM};budMove=Math.max(4.5e5,budMove*.66);nM=0}
        else locked=true}}
    if(gap&&ranIdle&&!lite){emaI=nI++?emaI+(Math.min(gap,200)-emaI)*.15:gap;
      if(nI>=20&&emaI>45){nI=0;if(budStill>1.05e6&&prFor(budStill)>.75){budStill=Math.max(1e6,budStill*.66);budMove=Math.min(budMove,budStill);calm=true;dirty=true}else{lite=true;calm=true;dirty=true}}}
    ranMove=ranIdle=false;
    if(nap&&!asleep&&!lite&&!moving&&!fly&&now-tAct>nap){asleep=true;napPhase=now/1000*F;dirty=true}
    const still=lite||asleep;
    if(!dirty&&(still||now-tLast<31)){if(!still||moving||fly)kick();else tRaf=0;return}
    setPr(prFor(moving?Math.min(budMove,budStill):budStill));
    const phase=lite?.35:asleep?napPhase:now/1000*F;
    draw(now,phase);placeLabels();
    for(const b of badges){if(b.el._a)continue;const s=b.s.d/def.lam-phase,f=s-Math.floor(s),hit=lite?0:Math.round(Math.exp(-(f>.5?1-f:f)*14)*clamp(1.2-b.s.d/def.reach,0,1)*10)/10;
      put(b.el,'_t',`${at(b.x,b.y)} scale(${(1+.3*hit).toFixed(2)})`);if(b.hit!==hit){b.hit=hit;b.el.style.setProperty('--hit',hit)}}
    if(moving&&dirty)ranMove=true;else if(!dirty)ranIdle=true;
    ST.n++;if(gap)ST.gaps.push(Math.round(gap));
    tLast=now;dirty=false;calm=false;
    if(!still||moving||fly)kick();else if(!rafId)tRaf=0;
  };
  // one loop only: every request for a frame goes through here, and a frame that is already booked is not booked twice
  function kick(){if(!rafId&&vis&&!lost)rafId=requestAnimationFrame(frame)}
  // for the test scripts: what the stage is doing
  // draws one frame and reads a grid of pixels back: how many different colours the model shows (0 or 1 means a blank canvas)
  fig.s3dProbe=()=>{const gl=renderer.getContext(),px=new Uint8Array(4),seen=new Set(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;draw(performance.now(),.35);
    for(let i=1;i<8;i++)for(let j=1;j<8;j++){gl.readPixels(Math.floor(w*i/8),Math.floor(h*j/8),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(px[3]>8)seen.add(px[0]>>3<<10|px[1]>>3<<5|px[2]>>3)}
    calm=true;dirty=true;kick();return seen.size};
  fig.s3dStats=reset=>{const o={vis,fly:!!fly,booked:!!rafId,frames:ST.n,gaps:ST.gaps.slice(-600),pr,lite,moving,budStill,budMove,gpuMs,locked,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,
    dev:DEV.kind,aa:renderer.getContextAttributes()?.antialias,shadow:sun.shadow.mapSize.x,asleep,lost};if(reset){ST.n=0;ST.gaps=[]}return o};
  fig.s3dNap=ms=>{nap=ms;wake()};   // for the tests: how long before the rest (0: never)
  controls.addEventListener('change',()=>{dirty=true;kick()});
  controls.addEventListener('start',()=>{atHome=false;if(fly){fly=null;controls.enabled=true}engage()});
  for(const t of ['pointerdown','keydown','click','wheel'])fig.addEventListener(t,wake,{capture:true,passive:true});
  new ResizeObserver(resize).observe(media);
  new IntersectionObserver(en=>{vis=en[0].isIntersecting;if(vis){tLast=0;tRaf=0;calm=true;dirty=true;wake();kick()}else disengage()},{threshold:.02}).observe(media);
  // A phone may take the GPU back (memory pressure, a long time in the background). The picture shows meanwhile, and the model
  // comes back when the browser returns the context; three.js uploads the meshes again, the room light and shadows are redrawn here.
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;if(rafId){cancelAnimationFrame(rafId);rafId=0}fig.classList.remove('s3d-on');fig.classList.add('s3d-lost')});
  cv.addEventListener('webglcontextrestored',()=>{lost=false;makeEnv();renderer.shadowMap.needsUpdate=true;fig.classList.remove('s3d-lost');fig.classList.add('s3d-on');occAll=true;calm=true;dirty=true;wake();kick()});
  document.addEventListener('visibilitychange',()=>{tLast=0;tRaf=0;kick()});

  // ---- zoom: the wheel belongs to the page until the model has been clicked or dragged; pinch always zooms
  function engage(){if(engaged)return;engaged=true;fig.classList.add('s3d-engaged');tip&&tip.classList.remove('show')}
  function disengage(){engaged=false;fig.classList.remove('s3d-engaged')}
  // (listened for on the frame around the canvas, in the capture phase, so it is settled before the controls see the event in every browser)
  media.addEventListener('wheel',e=>{if(e.target!==cv)return;const ok=engaged||e.ctrlKey;controls.enableZoom=ok;if(ok)atHome=false;else say('Click the model, then scroll to zoom',2200)},{capture:true,passive:true});
  media.addEventListener('pointerdown',e=>{if(e.target!==cv)return;spin(e);controls.enableZoom=true;engage()},{capture:true});
  fig.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')disengage()});
  cv.addEventListener('blur',disengage);
  const dolly=f=>{atHome=false;const o=camera.position.clone().sub(controls.target),d=clamp(o.length()*f,controls.minDistance,controls.maxDistance);
    flyTo({pos:controls.target.clone().add(o.setLength(d)),target:controls.target.clone()},reduce?0:320)};
  cv.addEventListener('keydown',e=>{
    const k=e.key,step=.12;let hit=true;
    if(e.shiftKey&&k.startsWith('Arrow'))controls.pan(k==='ArrowLeft'?40:k==='ArrowRight'?-40:0,k==='ArrowUp'?40:k==='ArrowDown'?-40:0);
    else if(k==='ArrowLeft')controls.rotateLeft(step);else if(k==='ArrowRight')controls.rotateLeft(-step);
    else if(k==='ArrowUp')controls.rotateUp(step);else if(k==='ArrowDown')controls.rotateUp(-step);
    else if(k==='+'||k==='=')dolly(.8);else if(k==='-'||k==='_')dolly(1.25);
    else if(k==='0'||k==='Home'){sc.cur>=0?sc.reset():goHome()}
    else hit=false;
    if(hit){e.preventDefault();atHome=false;engage();controls.update();dirty=true;kick()}
  });
  fig.querySelector('.scene-tools').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;engage();
    if(b.dataset.act==='in')dolly(.7);else if(b.dataset.act==='out')dolly(1.43);else{sc.cur>=0?sc.reset():goHome()}});

  // ---- label notes, as on the other pictures: a label flies the camera to its spot and opens the note
  const sc={fig,n:items.length,cur:-1};
  sc.show=(i,src)=>{
    const li=items[i];title.textContent=li.querySelector('button span').textContent;text.textContent=li.querySelector('p').textContent;
    fig.classList.add('zoomed');atHome=false;
    shiftTo=small()?0:(info.offsetWidth+24)/2;flyTo(spotView(i));
    marks.forEach(el=>{const on=+el.dataset.spot===i;el.classList.toggle('on',on);if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',on?'true':'false')});
    if(src){from=src;if(!small())info.focus({preventScroll:true})}
    sc.cur=cur=i;
  };
  sc.reset=refocus=>{
    if(sc.cur<0)return;sc.cur=cur=-1;fig.classList.remove('zoomed');
    marks.forEach(el=>{el.classList.remove('on');if(el.tagName==='BUTTON')el.setAttribute('aria-pressed','false')});
    goHome();if(refocus&&from&&from.offsetParent)from.focus({preventScroll:true});from=null;
  };
  marks.forEach(el=>{if(el.tagName==='BUTTON')el.setAttribute('aria-pressed','false')});
  fig.addEventListener('click',e=>{
    const spot=e.target.closest('button[data-spot]'),step=e.target.closest('.si-step');
    if(spot)sc.cur===+spot.dataset.spot?sc.reset():sc.show(+spot.dataset.spot,spot);
    else if(step)sc.show((sc.cur+ +step.dataset.step+sc.n)%sc.n);
    else if(e.target.closest('.si-back'))sc.reset(true);
  });
  registry.push(sc);

  resize();{const h=homeView();camera.position.copy(h.pos);controls.target.copy(h.target);controls.update()}
  renderer.shadowMap.needsUpdate=true;
  renderer.compile(scene,camera);
  fig.classList.remove('s3d-loading');fig.classList.add('s3d-on');tip&&tip.classList.remove('show');
  if(tip&&matchMedia('(pointer:coarse)').matches)say('Drag to turn · pinch to zoom',3600);
  vis=true;calm=true;dirty=true;calibrate();pr=0;setPr(prFor(budStill));kick();
  // for the poster and test scripts: the current view, and where a point of the model is on screen
  fig.s3dView=()=>({pos:camera.position.toArray(),target:controls.target.toArray(),W,H});
  fig.s3dOrbit=(az,el,d,t)=>{atHome=false;if(t)controls.target.set(...t);const D=d||camera.position.distanceTo(controls.target);camera.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(D).add(controls.target);controls.update();dirty=true;kick()};
  fig.s3dPick=(px,py)=>{ray.setFromCamera({x:px/W*2-1,y:-(py/H*2-1)},camera);ray.far=1e3;const h=ray.intersectObjects(ctx.occluders,false)[0];return h?h.point.toArray().map(v=>+v.toFixed(3)):null};
  fig.s3dAt=(x,y,z)=>{const v=V(x,y,z).project(camera);return [(v.x*.5+.5)*W,(-v.y*.5+.5)*H]};
  return sc;
}
