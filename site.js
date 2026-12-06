{
const $=id=>document.getElementById(id);
const put=(id,s)=>{const e=$(id);if(e)e.insertAdjacentHTML('beforeend',s)};
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const f=n=>n.toFixed(1);
const pick=(r,a)=>a[Math.floor(r()*a.length)];

// textures: grains for soil and sand, aggregate for concrete
function dots(id,x,y,w,h,n,fills,rmin,rmax,seed){const r=rng(seed);let s='';for(let i=0;i<n;i++)s+=`<circle cx="${f(x+r()*w)}" cy="${f(y+r()*h)}" r="${f(rmin+r()*(rmax-rmin))}" fill="${pick(r,fills)}"/>`;put(id,s)}
// broken rubble chunks
function chunks(id,x,y,w,h,n,fills,smin,smax,seed){const r=rng(seed);let s='';for(let i=0;i<n;i++){const cx=x+r()*w,cy=y+r()*h,sz=smin+r()*(smax-smin),k=5+Math.floor(r()*3);let p='';for(let j=0;j<k;j++){const a=j/k*6.283+r()*.6,d=sz*(.6+r()*.5);p+=`${f(cx+Math.cos(a)*d)},${f(cy+Math.sin(a)*d*.7)} `}s+=`<polygon points="${p}" fill="${pick(r,fills)}"/>`}put(id,s)}

// Cicada: collapsed trench in soil
dots('c-tex',0,170,960,70,900,['#5b4733','#8d7556','#4a3a2a'],.6,1.9,41);
dots('c-tex',0,236,960,186,1700,['#e0cba3','#b59a71','#c9ae84','#9d835f'],.5,1.5,42);
dots('c-tex',0,418,960,122,700,['#7a644c','#5c4a38','#94806a'],.6,1.8,43);
chunks('c-tex',0,226,960,300,30,['#8f8c86','#7a776f','#a5a29a'],3,7,44);
dots('c-tex',458,180,154,250,520,['#7d6549','#c6ab82','#5e4a35','#9a8060'],.7,2.4,45);
chunks('c-tex',460,190,150,236,40,['#6c5a44','#8f8c86','#a28766','#5a4b3a'],3,8,46);
put('c-tex','<g fill="none" stroke="#3e3022" stroke-opacity=".55" stroke-width="1"><path d="M120 204c3 10-2 18 4 30"/><path d="M262 203c-4 12 3 20-1 32"/><path d="M820 203c2 10 7 16 3 28"/><path d="M688 200c-2 8 3 14 0 24"/></g><g fill="none" stroke="#6d5a44" stroke-opacity=".35"><path d="M0 312C200 318 380 306 452 312M616 312C760 318 880 306 960 312"/><path d="M0 372C180 366 360 378 452 372M616 372C760 366 880 378 960 372"/></g>');

// Onyx: pancaked building between standing ones
{const r=rng(61);let s='',x=150;while(x<830){const w=40+r()*70,h=90+r()*150;s+=`<rect x="${f(x)}" y="${f(470-h-120)}" width="${f(w)}" height="${f(h+120)}" fill="#a7adb2"/>`;x+=w+4+r()*10}put('o-city',s)}
{let s='';const win=(x0,x1,y0,y1,seed,broken)=>{const r=rng(seed);for(let y=y0;y<y1;y+=38)for(let x=x0;x<x1;x+=30){const b=broken&&r()<.18;s+=`<rect x="${x}" y="${y}" width="16" height="20" fill="${b?'#2a2e33':'#6f7a84'}" opacity="${b?.95:.55}"/>`}};win(10,126,140,450,62,1);win(846,950,112,450,63,1);put('o-win',s)}
chunks('o-voidrub',168,400,430,40,70,['#6b7074','#545a5f','#7d6f62','#4a4f54'],3,9,64);
chunks('o-voidrub',200,340,560,50,60,['#5a5f64','#6f7478','#4b5055'],3,10,65);
put('o-voidrub','<g stroke="#8a8f93" stroke-width="1" fill="none" opacity=".55"><path d="M240 392l22 14 18-6 20 12M360 404l16 8 30-4M520 414l20 6M300 330l40 12 30-6M560 352l40 18"/></g>');
dots('o-agg',140,270,680,200,900,['rgba(70,76,80,.45)','rgba(255,255,255,.4)','rgba(120,104,88,.35)'],.5,1.6,66);
put('o-agg','<g fill="none" stroke="#5c6166" stroke-width=".9" opacity=".7"><path d="M260 438l6 8-4 8M420 444l-5 9M640 446l7 9M330 376l6 10M520 390l-4 12M300 300l5 10M560 316l-4 10M680 336l5 12"/></g>');
chunks('o-rub',150,416,90,32,16,['#a9afb2','#8f9599','#a86a4f','#c0b8ad'],4,11,67);
chunks('o-rub',600,412,230,52,44,['#a9afb2','#8f9599','#a86a4f','#c0b8ad','#7c8286'],4,13,68);
chunks('o-rub',176,286,300,14,22,['#b7bcbf','#9aa0a4','#a86a4f'],3,7,69);
{const r=rng(71);let s='';for(let i=0;i<24;i++){const t=r(),x=476+t*286,y=292+t*62-4-r()*6;s+=`<polygon points="${f(x-5)},${f(y+4)} ${f(x-2)},${f(y-3)} ${f(x+4)},${f(y-2)} ${f(x+6)},${f(y+4)}" fill="${pick(r,['#b7bcbf','#9aa0a4','#8c6a55'])}"/>`}s+='<g stroke="#3a3f44" stroke-width="1.4" stroke-linecap="round"><path d="M470 300l-10-26M480 296l6-30M612 410l20-28M618 412l26-12M760 360l14-22M158 380l-18-14"/></g>';put('o-rub',s)}

// Trench Watch: hillside after a mudslide
{const r=rng(81);let s='';for(let i=0;i<620;i++){const x=r()*960,y=160+r()*380;s+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(.8+r()*2.2)}" fill="${pick(r,['#5d6140','#4f5536','#74774c','#686a43'])}"/>`}
for(let i=0;i<48;i++){const x=r()*960,y=190+r()*300,w=3+r()*8;s+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w)}" ry="${f(w*.55)}" fill="${pick(r,['#565d3a','#4a5232','#626a40'])}" opacity=".7"/>`}
for(let i=0;i<9;i++){const x=40+r()*880;if(x>300&&x<680)continue;const y=200+r()*40+(x<300?(300-x)*.2:0),h=20+r()*18;s+=`<g transform="translate(${f(x)} ${f(y)})"><rect x="-1.4" y="-${f(h*.5)}" width="2.8" height="${f(h*.5)}" fill="#4a3c2c"/><ellipse cy="-${f(h*.65)}" rx="${f(h*.32)}" ry="${f(h*.42)}" fill="#46502f"/></g>`}put('r-veg',s)}
{const r=rng(82);let s='<g fill="none">';for(let i=0;i<9;i++){const y=206+i*16+r()*6;let d=`M300 ${f(y)}`;for(let x=330;x<=690;x+=30)d+=` L${x} ${f(y+Math.sin(x/40+i)*3+r()*3)}`;s+=`<path d="${d}" stroke="${i%3?'#7d5d3e':'#5e4530'}" stroke-opacity=".55" stroke-width="${f(1+r()*1.6)}"/>`}
for(let i=0;i<16;i++){const x=340+r()*300,y=214+r()*110;s+=`<path d="M${f(x)} ${f(y)}l${f(-3+r()*6)} ${f(8+r()*16)}" stroke="#6a4e35" stroke-opacity=".5" stroke-width="1"/>`}s+='</g>';put('r-strata',s)
chunks('r-strata',320,200,340,150,26,['#9c7a58','#7f6145','#b08a62'],3,7,83);}
dots('r-deb',230,330,560,200,900,['#6d5440','#8b6c4e','#5a4433','#a08060'],.7,2.2,84);
chunks('r-deb',240,340,540,180,60,['#8e8b84','#77746d','#a3a097','#6a6862'],4,14,85);
put('r-deb','<g fill="none" stroke="#4f3b2a" stroke-opacity=".45" stroke-width="1.2"><path d="M300 470c60-10 140-8 220 0s160 6 220-6"/><path d="M330 430c50-8 120-6 190 2s130 4 180-6"/><path d="M380 384c40-6 100-6 150 0s80 2 110-4"/></g><g fill="#4b5b63" opacity=".55"><path d="M260 498c40-4 90-2 120 6-40 6-90 6-120-6z"/><path d="M600 506c30-4 70-2 90 4-30 6-60 4-90-4z"/></g>');

// header state, floating CTA, word reveal
const hdr=$('hdr'),fl=$('float'),hero=$('hero'),close=$('contact'),rv=$('reveal');
const heroStage=$('hero-stage'),heroGlow=$('hero-glow'),heroCopy=$('hero-copy'),more=$('more');
const heroSky=heroStage?heroStage.querySelector('.hero-sky'):null,heroModels=$('hero-models');
const hmCicada=$('hm-cicada'),hmOnyx=$('hm-onyx'),onyxAir=$('onyx-air'),onyxRest=$('onyx-rest');
const shCicada=$('sh-cicada'),shOnyx=$('sh-onyx'),ringsCicada=$('rings-cicada'),ringsOnyx=$('rings-onyx');
const capCicada=$('cap-cicada'),capOnyx=$('cap-onyx');
const sky=!!(hero&&heroStage);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let tick=null,raf=0;

// reveal section blocks and cards as they scroll in
const revEls=[...document.querySelectorAll('[data-reveal]')];
if(revEls.length){
  if(reduce||!('IntersectionObserver' in window)){
    revEls.forEach(el=>el.classList.add('in'));
  }else{
    const io=new IntersectionObserver(entries=>{
      entries.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}});
    },{threshold:.12,rootMargin:'0px 0px -40px 0px'});
    revEls.forEach((el,i)=>{el.style.transitionDelay=`${(i%3)*.06}s`;io.observe(el)});
  }
}

if(!reduce&&rv){
  const words=[];
  const wrap=n=>[...n.childNodes].forEach(c=>{
    if(c.nodeType!==3){wrap(c);return}
    const fr=document.createDocumentFragment();
    c.textContent.split(/(\s+)/).forEach(t=>{if(!t.trim()){fr.append(t);return}const s=document.createElement('span');s.className='w';s.textContent=t;words.push(s);fr.append(s)});
    c.replaceWith(fr)});
  wrap(rv);
  tick=()=>{const b=rv.getBoundingClientRect(),vh=innerHeight;const p=Math.min(1,Math.max(0,(vh*.85-b.top)/(b.height+vh*.35)));const n=Math.round(p*words.length);words.forEach((x,i)=>x.classList.toggle('dim',i>=n))};
}

// hero: seeds float behind the headline on load, then drop and settle as the page scrolls
const clamp=n=>Math.min(1,Math.max(0,n));
const range=(n,a,b)=>clamp((n-a)/(b-a));
const easeInOut2=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

let targetP=0,curP=0,targetX=0,targetY=0,curX=0,curY=0,animId=0;

const renderHeroScene=u=>{
  if(!sky||!hmCicada||!hmOnyx)return;
  const p=clamp(u);
  const vw=heroStage.clientWidth,vh=heroStage.clientHeight,mob=vw<=760;
  const cW=hmCicada.offsetWidth,cH=hmCicada.offsetHeight;
  const oW=hmOnyx.offsetWidth,oH=hmOnyx.offsetHeight;

  const settle=easeInOut2(range(p,.04,.72));
  const landed=range(p,.6,.82);

  // Cicada: starts upper right behind the headline, drops to the left of centre
  const cStartX=vw*(mob ? .76 : .78),cStartY=vh*(mob ? .7 : .34);
  const cEndX=vw*(mob ? .32 : .39),cEndY=vh*(mob ? .62 : .56);
  const cPx=curX*(1.1-.45*settle),cPy=curY*(.9-.55*settle);
  const cx=cStartX+(cEndX-cStartX)*settle+cPx;
  const cy=cStartY+(cEndY-cStartY)*settle+cPy;
  const cRot=(1-settle)*-6+curX*.06*(1-settle);
  const cScale=.86+.14*settle;
  hmCicada.style.transform=`translate3d(${cx-cW*.5}px,${cy-cH*.5}px,0) rotate(${cRot}deg) scale(${cScale})`;

  // Onyx: starts tilted mid left, settles flat to the right of centre
  const oStartX=vw*(mob ? .25 : .22),oStartY=vh*(mob ? .66 : .48);
  const oEndX=vw*(mob ? .7 : .61),oEndY=vh*(mob ? .67 : .64);
  const oPx=curX*(-.85+.2*settle),oPy=curY*(-.7+.35*settle);
  const ox=oStartX+(oEndX-oStartX)*settle+oPx;
  const oy=oStartY+(oEndY-oStartY)*settle+oPy;
  const oRot=(1-settle)*9-curX*.06*(1-settle);
  const oScale=.88+.12*settle;
  hmOnyx.style.transform=`translate3d(${ox-oW*.5}px,${oy-oH*.5}px,0) rotate(${oRot}deg) scale(${oScale})`;

  if(onyxAir&&onyxRest){
    const cross=range(p,.36,.72);
    onyxAir.style.opacity=String(1-cross);
    onyxRest.style.opacity=String(cross);
  }
  if(shCicada)shCicada.style.opacity=String(landed);
  if(shOnyx)shOnyx.style.opacity=String(landed);
  if(ringsCicada)ringsCicada.style.opacity=String(landed);
  if(ringsOnyx)ringsOnyx.style.opacity=String(landed);
  if(capCicada){capCicada.style.opacity=String(landed);capCicada.style.transform=`translateY(${(1-landed)*8}px)`}
  if(capOnyx){capOnyx.style.opacity=String(landed);capOnyx.style.transform=`translateY(${(1-landed)*8}px)`}

  if(heroCopy&&!reduce){
    const lift=easeInOut2(range(u,.12,.52));
    heroCopy.style.opacity=String(1-lift);
    heroCopy.style.visibility=lift>=.999?'hidden':'visible';
    heroCopy.style.transform=`translate3d(0,${-lift*38}px,0)`;
    heroCopy.style.pointerEvents=lift>.6?'none':'auto';
  }

  // fade the sky, glow and seeds into the page as the hero scrolls away
  if(!reduce){
    const skyOut=easeInOut2(range(u,.86,1.52));
    const modOut=easeInOut2(range(u,.98,1.62));
    if(heroSky)heroSky.style.opacity=String(1-skyOut);
    if(heroGlow)heroGlow.style.opacity=String(1-skyOut);
    if(heroModels){
      heroModels.style.opacity=String(1-modOut);
      heroModels.style.visibility=modOut>=.999?'hidden':'visible';
      heroModels.style.transform=`translate3d(0,${-modOut*24}px,0)`;
    }
  }
};

const stepHero=()=>{
  animId=0;
  curP+=(targetP-curP)*.16;
  curX+=(targetX-curX)*.14;
  curY+=(targetY-curY)*.14;
  if(Math.abs(targetP-curP)<.0004)curP=targetP;
  if(Math.abs(targetX-curX)<.04)curX=targetX;
  if(Math.abs(targetY-curY)<.04)curY=targetY;

  heroStage.style.setProperty('--px',`${curX}px`);
  heroStage.style.setProperty('--py',`${curY}px`);
  heroStage.style.setProperty('--sy',`${clamp(curP)*36}px`);
  renderHeroScene(curP);

  if(curP!==targetP||curX!==targetX||curY!==targetY)animId=requestAnimationFrame(stepHero);
};
const wakeHero=()=>{if(sky&&!reduce&&!animId)animId=requestAnimationFrame(stepHero)};

const getHeroU=()=>{
  const span=Math.max(1,hero.offsetHeight-innerHeight);
  return Math.min(2.2,Math.max(0,-hero.getBoundingClientRect().top/span));
};

const onScroll=()=>{raf=0;const hb=hero.getBoundingClientRect().bottom,ct=close.getBoundingClientRect().top;
  hdr.classList.toggle('clear',scrollY<24);
  fl.classList.toggle('off',hb>0||ct<innerHeight);
  if(sky){
    if(reduce){
      renderHeroScene(.95);
    }else{
      targetP=getHeroU();
      wakeHero();
    }
  }
  if(more)more.classList.toggle('gone',scrollY+innerHeight>=document.documentElement.scrollHeight-4);
  if(tick)tick()};
addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(onScroll)},{passive:true});
addEventListener('resize',()=>{onScroll();if(sky)renderHeroScene(reduce ? .95 : curP)});
if(sky){
  targetP=curP=reduce ? .95 : getHeroU();
  renderHeroScene(curP);
}
onScroll();

// cursor light and gentle parallax on devices with a mouse
if(sky&&!reduce){
  heroStage.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    const b=heroStage.getBoundingClientRect();
    const lx=e.clientX-b.left-360;
    const ly=e.clientY-b.top-360;
    if(heroGlow)heroGlow.style.transform=`translate3d(${lx}px,${ly}px,0)`;
    const nx=clamp((e.clientX-b.left)/b.width)-.5;
    const ny=clamp((e.clientY-b.top)/b.height)-.5;
    targetX=nx*24;
    targetY=ny*15;
    wakeHero();
  },{passive:true});
  heroStage.addEventListener('pointerleave',()=>{
    targetX=0;targetY=0;
    wakeHero();
  });
}

// scroll cue: one screen further down per click
if(more)more.addEventListener('click',()=>scrollBy({top:innerHeight*.85,behavior:reduce?'auto':'smooth'}));

// expandable panels for Cicada, Onyx and Trench Watch
const panels={
  cicada:{shell:$('cicada'),btn:$('cicada-btn'),drawer:$('drawer-cicada')},
  onyx:{shell:$('onyx'),btn:$('onyx-btn'),drawer:$('drawer-onyx')}
};

const setPanel=(key,open)=>{
  const item=panels[key];
  if(!item||!item.btn||!item.drawer)return;
  item.btn.setAttribute('aria-expanded',open?'true':'false');
  item.shell?.classList.toggle('is-open',open);
  item.drawer.classList.toggle('open',open);
  item.drawer.setAttribute('aria-hidden',open?'false':'true');
  item.drawer.inert=!open;
};

document.addEventListener('click',e=>{
  const tog=e.target.closest('[data-toggle]');
  if(tog){
    const key=tog.dataset.toggle;
    const isOpen=tog.getAttribute('aria-expanded')==='true';
    setPanel(key,!isOpen);
    return;
  }
  const openLink=e.target.closest('[data-open]');
  if(openLink)setPanel(openLink.dataset.open,true);
});

document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  Object.entries(panels).forEach(([k,item])=>{
    if(item.btn?.getAttribute('aria-expanded')==='true'){
      setPanel(k,false);
      item.btn.focus({preventScroll:true});
    }
  });
});

const syncHashPanel=()=>{
  const h=location.hash.replace('#','');
  const key=h==='trench'?'cicada':h;
  if(panels[key])setPanel(key,true);
};
addEventListener('hashchange',syncHashPanel);
syncHashPanel();

// intro background: ASCII continents drifting apart and back together
(()=>{
const cv=$('intro-ascii');if(!cv||!cv.getContext)return;
const ctx=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=rng(1907),N=48,PERIOD=70;
// each plate: a smoothed noise patch with a drift direction away from the supercontinent
const noise=()=>{const g=[];for(let i=0;i<N*N;i++)g.push(R());const o=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++){let t=0,c=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<N&&yy<N){t+=g[yy*N+xx];c++}}o.push(t/c)}let lo=Math.min(...o),hi=Math.max(...o);return o.map(v=>(v-lo)/(hi-lo))};
const plates=[[-.06,-.1,.2,.17,-.9,-.5],[.1,-.07,.18,.16,.9,-.45],[-.08,.1,.16,.18,-.75,.7],[.11,.11,.19,.15,.85,.6],[.01,0,.13,.12,.1,-.95],[-.19,.01,.12,.15,-1,.05]].map(p=>({x:p[0],y:p[1],rx:p[2],ry:p[3],dx:p[4],dy:p[5],n:noise(),rot:R()*6.28}));
const samp=(n,u,v)=>{u=Math.min(N-1.001,Math.max(0,u*(N-1)));v=Math.min(N-1.001,Math.max(0,v*(N-1)));const i=u|0,j=v|0,a=u-i,b=v-j;return n[j*N+i]*(1-a)*(1-b)+n[j*N+i+1]*a*(1-b)+n[j*N+N+i]*(1-a)*b+n[j*N+N+i+1]*a*b};
let W=0,H=0,cw=8,ch=14,cols=0,rows=0,dpr=1;
const size=()=>{const r=cv.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;const small=W<700;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.font=`${small?12:13}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;ctx.textBaseline='top';cw=ctx.measureText('M').width;ch=small?17:16;cols=Math.ceil(W/cw);rows=Math.ceil(H/ch)};
const LAND=':;+x*#',HIGH='^';
const frame=t=>{
  const k=.5-.5*Math.cos(t/PERIOD*6.283),aspect=W/H;
  const cx=W>900?.7:.5,cy=.5,sp=.36;
  const P=plates.map(p=>({x:cx+(p.x+p.dx*k*sp)/aspect*1.4,y:cy+p.y+p.dy*k*sp*.9,rx:p.rx/aspect*1.4,ry:p.ry,n:p.n,c:Math.cos(p.rot+k*.6),s:Math.sin(p.rot+k*.6)}));
  ctx.clearRect(0,0,W,H);
  const rowsO=[],rowsL=[],rowsH=[];
  for(let r=0;r<rows;r++){let o='',l='',h='';const v=(r+.5)/rows;
    for(let c=0;c<cols;c++){const u=(c+.5)/cols;let best=0,second=0;
      for(const p of P){let du=(u-p.x)/p.rx,dv=(v-p.y)/p.ry;const d2=du*du+dv*dv;if(d2>2.2)continue;const a=du*p.c-dv*p.s,b=du*p.s+dv*p.c;const e=(1-d2/2.2)*.78+.62*(samp(p.n,.5+a*.4,.5+b*.4)-.5);if(e>best){second=best;best=e}else if(e>second)second=e}
      let co=' ',cl=' ',chh=' ';
      if(best>.56&&second>.53)chh=HIGH;
      else if(best>.5){cl=LAND[Math.min(LAND.length-1,((best-.5)*14)|0)]}
      else if(best>.44)cl='.';
      else if(((c*7+r*13+((t*1.5)|0))%23)===0)co='~';
      o+=co;l+=cl;h+=chh}
    rowsO.push(o);rowsL.push(l);rowsH.push(h)}
  ctx.fillStyle='rgba(95,114,134,.26)';rowsO.forEach((s,i)=>ctx.fillText(s,0,i*ch));
  ctx.fillStyle='rgba(52,68,86,.46)';rowsL.forEach((s,i)=>ctx.fillText(s,0,i*ch));
  ctx.fillStyle='rgba(214,84,30,.6)';rowsH.forEach((s,i)=>ctx.fillText(s,0,i*ch));
};
size();
let vis=true,last=0,t0=performance.now()-PERIOD*1000*.18;
const loop=now=>{if(vis&&!document.hidden&&now-last>110){last=now;frame((now-t0)/1000)}requestAnimationFrame(loop)};
if(still)frame(PERIOD*.3);else{new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(cv);requestAnimationFrame(loop)}
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{size();frame(still?PERIOD*.3:(performance.now()-t0)/1000)},150)});
})();
}
