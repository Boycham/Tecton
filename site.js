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

// soil cross-section
dots('x-soil',0,122,640,56,420,['#6f5c44','#a28a68','#5b4b38'],.7,2.2,41);
dots('x-soil',0,180,640,132,900,['#c4ad80','#e6d4ab','#b39b6e'],.5,1.6,42);
dots('x-soil',0,316,640,104,380,['#857456','#b2a17e','#6e6047'],.6,2,43);
chunks('x-soil',0,140,640,270,26,['#8f8c86','#7a776f','#a5a29a'],4,10,44);
put('x-soil','<g fill="none" stroke="#5b4b38" stroke-width="1"><path d="M70 122c4 16-2 26 6 40"/><path d="M420 122c-6 14 4 22-2 36"/><path d="M560 120c2 12 8 18 4 30"/></g>');
const cicX=x=>`<g transform="translate(${x} 120)"><path d="M-2 0v26l2 5 2-5V0z" fill="#3b3f45"/><rect x="-14" y="-3" width="28" height="3" fill="#2b3036"/><rect x="-6" y="-60" width="12" height="57" rx="2" fill="#a7adb3"/><path d="M-6-60l-12 4v10l12-2zM6-60l12 4v10l-12-2z" fill="#e8673a"/><path d="M0-60v-18" stroke="#2b3036" stroke-width="1.4"/><circle cx="0" cy="-30" r="2.2" fill="#ff5a1f"/></g>`;
put('x-cic',cicX(110)+cicX(300)+cicX(520));

// rubble cross-section
chunks('x-rub-back',300,330,340,60,40,['#9da3a6','#b7b0a6','#a0634a','#8a8f91'],6,16,51);
dots('x-agg',90,160,500,230,520,['rgba(80,86,90,.45)','rgba(255,255,255,.35)'],.6,1.8,52);
chunks('x-rub',150,372,480,22,46,['#a9afb2','#8f9599','#a86a4f','#c0b8ad'],5,13,53);
chunks('x-rub',10,362,48,28,10,['#a9afb2','#8f9599','#a86a4f'],5,12,54);
const onyX=(x,y,a)=>`<g transform="rotate(${a} ${x} ${y})"><rect x="${x-15}" y="${y-9}" width="30" height="9" rx="4" fill="#ff5a1f" stroke="#7a2a08"/><path d="M${x-15} ${y-4.5}h30" stroke="#7a2a08"/><path d="M${x-10} ${y}l2 3 2-3M${x+6} ${y}l2 3 2-3" fill="#0f141a"/></g>`;
put('x-onyx',onyX(180,175,5.3)+onyX(400,195,5.3)+onyX(82,120,0));

// trench
dots('t-soil',0,124,640,276,700,['#9c8869','#c8b592','#8a7759'],.6,1.9,71);
const cicT=x=>`<g transform="translate(${x} 120)"><rect x="-10" y="-2" width="20" height="2" fill="#2b3036"/><rect x="-4" y="-40" width="8" height="38" rx="1.5" fill="#a7adb3"/><path d="M-4-40l-8 3v7l8-1zM4-40l8 3v7l-8-1z" fill="#e8673a"/><circle cx="0" cy="-22" r="1.8" fill="#ff5a1f"/></g>`;
put('t-cic',`<g transform="rotate(4 192 120)">${cicT(192)}</g>`+cicT(440));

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
}
