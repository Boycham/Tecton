{
const $=id=>document.getElementById(id);

// header state, floating CTA, word reveal
const hdr=$('hdr'),fl=$('float'),hero=$('hero'),close=$('contact'),rv=$('reveal');
const panel=document.querySelector('.dark-panel');
const chOnyx=$('ch-onyx');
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
  // page tone: dim the page while the dark panel holds the screen, cool it on the way into contact
  if(panel&&!reduce){
    const vh=innerHeight,p=panel.getBoundingClientRect(),od=document.querySelector('.detail.open');
    const cr=chOnyx&&chOnyx.classList.contains('chap-live')?chOnyx.getBoundingClientRect():null;
    const onyx=!!cr&&cr.top<vh*.7&&cr.bottom>vh*.4;
    const dark=onyx||(p.top<vh*.55&&p.bottom>vh*.45&&hb<=0&&ct>=vh&&(!od||od.getBoundingClientRect().top>=vh));
    document.body.classList.toggle('tone-dark',dark);
    document.body.classList.toggle('tone-onyx',onyx);
    document.body.classList.toggle('tone-cool',!dark&&ct<vh*.72);
  }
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

// seed chapters: scrolling plays a rendered frame sequence on a canvas while three lines of text hand over.
// Without this (no script, reduced motion) each chapter stays a still picture beside its text.
const chapters=[];
if(!reduce&&'IntersectionObserver' in window){
  const smst=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  document.querySelectorAll('.chap[data-seq]').forEach(sec=>{
    const cv=sec.querySelector('.chap-cv'),ctx=cv&&cv.getContext&&cv.getContext('2d');if(!ctx)return;
    const n=+sec.dataset.frames,name=sec.dataset.seq,imgs=new Array(n),beats=[...sec.querySelectorAll('.beat')].map(el=>({el,a:+el.dataset.in,b:+el.dataset.out}));
    const st={sec,cur:-1,target:0,loaded:false,near:false,W:0,H:0};
    const size=()=>{const d=Math.min(2,devicePixelRatio||1),r=cv.getBoundingClientRect();st.W=cv.width=Math.round(r.width*d);st.H=cv.height=Math.round(r.height*d);st.top=matchMedia('(max-width:900px)').matches;st.cur=-1;st.fx=null};
    const load=()=>{if(st.loaded)return;st.loaded=true;
      const dir='img/seq/'+name+(innerWidth<700?'-s/':'/');
      for(let i=0;i<n;i++){const im=new Image();im.decoding='async';im.onload=()=>{im.ok=true;if(Math.abs(i-st.cur*(n-1))<1.5){st.cur=-1;st.fx=null}kick()};im.src=dir+'f'+String(i).padStart(3,'0')+'.webp';if(im.decode)im.decode().catch(()=>{});imgs[i]=im}};
    const pick=i=>{for(let k=i;k>=0;k--)if(imgs[k]&&imgs[k].ok)return imgs[k];for(let k=i+1;k<n;k++)if(imgs[k]&&imgs[k].ok)return imgs[k];return null};
    const put=(im,alpha)=>{if(!im)return;
      const narrow=st.W<st.H*.92,s=Math.min(st.H/im.height*(narrow?1.04:1),st.W/(im.width*(narrow?.72:.6))),w=im.width*s,h=im.height*s;
      ctx.globalAlpha=alpha;ctx.drawImage(im,(st.W-w)/2,(st.H-h)/2+(narrow?st.H*.07:0),w,h)};
    st.n=n;
    st.draw=(p,fx)=>{
      const x=Math.min(n-1,Math.max(0,fx)),i=Math.floor(x),t=x-i; // fx is the frame position: it follows the scroll and settles on a whole frame
      ctx.clearRect(0,0,st.W,st.H);put(pick(i),1);
      if(t>.02&&i+1<n&&imgs[i+1]&&imgs[i+1].ok&&imgs[i]&&imgs[i].ok)put(imgs[i+1],t); // blend neighbours so slow scrolling stays smooth
      ctx.globalAlpha=1;
      for(const b of beats){
        const o=smst(b.a,b.a+.07,p)*(1-smst(b.b,b.b+.07,p)),dir=p<(b.a+b.b)/2?1:-1,off=(1-o)*26*dir;
        b.el.style.opacity=o.toFixed(3);
        b.el.style.transform=(st.top?'':'translateY(-50%) ')+'translateY('+off.toFixed(1)+'px)';
        b.el.style.filter=o>.98?'':'blur('+((1-o)*7).toFixed(1)+'px)';
        b.el.classList.toggle('on',o>.6);
      }
    };
    st.measure=()=>{const r=sec.getBoundingClientRect(),run=sec.offsetHeight-innerHeight;st.target=Math.min(1,Math.max(0,-r.top/Math.max(1,run)));st.near=r.top<innerHeight*2.5&&r.bottom>-innerHeight;if(st.near)load()};
    sec.classList.add('chap-live');size();st.size=size;chapters.push(st);
  });
}
let chapRaf=0;
const chapLoop=()=>{chapRaf=0;let again=false;
  for(const st of chapters){
    if(!st.near)continue;
    const first=st.cur<0,next=first?st.target:st.cur+(st.target-st.cur)*.2;
    const done=Math.abs(next-st.target)<.0006,p=done?st.target:next;
    // while scrolling the frame position tracks the scroll and neighbours blend; once still it eases onto the nearest whole frame
    const goal=done?Math.round(p*(st.n-1)):p*(st.n-1);
    let fx=first||st.fx==null?goal:st.fx+(goal-st.fx)*(done?.18:1);
    const settled=Math.abs(fx-goal)<.012;if(settled)fx=goal;
    if(p!==st.cur||fx!==st.fx){st.cur=p;st.fx=fx;st.draw(p,fx)}
    if(!done||!settled)again=true;
  }
  if(again)chapRaf=requestAnimationFrame(chapLoop)};
function kick(){if(!chapRaf)chapRaf=requestAnimationFrame(chapLoop)}
if(chapters.length){
  const upd=()=>{chapters.forEach(st=>st.measure());kick()};
  addEventListener('scroll',upd,{passive:true});
  addEventListener('resize',()=>{chapters.forEach(st=>st.size());upd()});
  upd();
}

// scroll cue: each press moves to the next section and frames it in the clear part of the window
// (below the header, above the bottom buttons). An open Cicada/Onyx panel is its own stop.
const BOTTOM_CLEAR=76;
const CHAP_STOPS=[.12,.49,.9];
const sectionStops=()=>{
  const hh=hdr?hdr.offsetHeight:56,max=document.documentElement.scrollHeight-innerHeight;
  const abs=el=>{const r=el.getBoundingClientRect();return {top:r.top+scrollY,bottom:r.bottom+scrollY}};
  const frame=(a,b)=>{ // centre a block in the clear area, or line up its top when it is taller
    if(!a||!b)return null;
    const top=abs(a).top,bottom=abs(b).bottom,avail=innerHeight-hh-BOTTOM_CLEAR,h=bottom-top;
    return top-hh-(h<avail?(avail-h)/2:12);
  };
  const q=sel=>document.querySelector(sel);
  const ys=[0];
  if(hero){ys.push(hero.offsetTop,hero.offsetTop+Math.max(0,hero.offsetHeight-innerHeight))}
  ys.push(frame(q('#state .wrap'),q('#state .wrap')));
  ys.push(frame(q('#how .dark-panel'),q('#how .dark-panel')));
  document.querySelectorAll('.chap-live').forEach(c=>{ // one stop per line of the chapter
    const t=abs(c).top,run=c.offsetHeight-innerHeight;CHAP_STOPS.forEach(f=>ys.push(t+run*f));
  });
  ys.push(frame(q('#seeds .sech'),q('.prods')));
  const open=q('.detail.open .detail-in');
  if(open)ys.push(abs(open).top-hh);
  // contact and footer share the last stop when both fit in the clear area
  const ct=q('#contact [data-reveal]');
  if(ct&&document.documentElement.scrollHeight-abs(ct).top>innerHeight-hh)ys.push(frame(ct,ct)); // at the very bottom the arrow is gone
  ys.push(max);
  return [...new Set(ys.filter(y=>y!=null).map(y=>Math.round(Math.min(max,Math.max(0,y)))))].sort((a,b)=>a-b);
};
const nextStop=()=>sectionStops().find(y=>y>scrollY+24);
if(more)more.addEventListener('click',()=>{
  const y=nextStop();
  if(y!=null)scrollTo({top:y,behavior:reduce?'auto':'smooth'});
});

// product tiles open one full-width details band at a time
const prods=document.querySelector('.prods');
const panels={
  cicada:{btn:$('cicada'),drawer:$('detail-cicada')},
  onyx:{btn:$('onyx'),drawer:$('detail-onyx')}
};

const setPanel=(key,open,scroll)=>{
  const item=panels[key];
  if(!item||!item.btn||!item.drawer)return;
  if(open)Object.keys(panels).forEach(k=>{if(k!==key)setPanel(k,false)});
  item.btn.setAttribute('aria-expanded',open?'true':'false');
  item.drawer.classList.toggle('open',open);
  item.drawer.setAttribute('aria-hidden',open?'false':'true');
  item.drawer.inert=!open;
  if(open&&scroll&&prods){
    // the band is one screen tall: line its top up under the header so it fills the view
    const hh=parseFloat(getComputedStyle(document.querySelector('header')).height)||56;
    const y=prods.getBoundingClientRect().bottom+scrollY-hh;
    if(Math.abs(y-scrollY)>4)scrollTo({top:y,behavior:reduce?'auto':'smooth'});
  }
};

// Cicada's two scenes share one stage; the tabs swap the picture and its caption together
const setView=view=>{
  document.querySelectorAll('[data-view]').forEach(t=>{
    const on=t.dataset.view===view;
    t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1;
    const fig=$(t.getAttribute('aria-controls'));if(fig)fig.hidden=!on;
    document.querySelectorAll(`[data-cap="${t.dataset.view}"]`).forEach(c=>c.hidden=!on);
  });
};
document.querySelectorAll('[role="tablist"]').forEach(list=>{
  list.addEventListener('click',e=>{const t=e.target.closest('[data-view]');if(t)setView(t.dataset.view)});
  list.addEventListener('keydown',e=>{
    if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
    const tabs=[...list.querySelectorAll('[role="tab"]')],i=tabs.indexOf(document.activeElement);if(i<0)return;
    const n=tabs[(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];n.focus();setView(n.dataset.view);e.preventDefault();
  });
});

document.addEventListener('click',e=>{
  const tog=e.target.closest('[data-toggle]');
  if(tog){
    const key=tog.dataset.toggle,item=panels[key];
    const isOpen=item?.btn.getAttribute('aria-expanded')==='true';
    setPanel(key,!isOpen,!isOpen);
    if(isOpen&&tog!==item?.btn)item.btn.focus({preventScroll:true});
    return;
  }
  const openLink=e.target.closest('[data-open]');
  if(openLink&&panels[openLink.dataset.open]){
    e.preventDefault();history.replaceState(null,'','#'+openLink.dataset.open);
    setPanel(openLink.dataset.open,true,true);
  }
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
  if(h==='trench')setView('cic-b');
  if(panels[key])setPanel(key,true,true);
};
addEventListener('hashchange',syncHashPanel);
syncHashPanel();

// intro background: ASCII world map; the continents drift back toward Pangaea and return, over open water
(()=>{
const cv=$('intro-ascii');if(!cv||!cv.getContext)return;
const ctx=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
// land mask, 2 degree cells, lat 82N..58S, lon 180W..180E (Natural Earth 1:110m via world-atlas, public domain); letters = plates
const RAW='43.N.11N2.19N6E54.E42.|37.2N4.3N.5N4.21N3E16.5E37.4E38.|30.2N10.N2.5N4.23N4E17.E42.2E37.|34.3N3.N.N.6N11.16N3E38.2E13.13E13.3E.2E15.|28.3N.N3.N3.N.2N.4N.2N10.15N2E37.2E12.21E.2E26.|N10.2N15.N2.7N4.2N2.8N10.13N.E23.2E13.E5.3E.48E4N.|8.69N22E9.12E3.E2.E47.E5.|3.74N20E14.E.E12.E53.|2N2.73N19E5.2E4.E.E70.|8.37N9.2N.N7.4N25.5E2.74E5N|7.7N.28N8.4N11.3N24.6E2.67E2.E.3EN4.|9.4N8.22N8.4N2.N35.6E3.59E5.E3.E9.|11.N11.22N7.7N28.2E5.E.2E3.58E9.4E8.|8.N16.24N2.10N25.3E5.E5.58E10.3E9.|25.24N2.11N23.2E.2E2.70E6.E11.|26.36N26.2E.69E.E18.|27.N.27N.N3.2N26.71E.E18.|28.30N5.N25.70E2.E18.|28.28N.2N30.7E.8E2.E.5E2.42E22.|28.27N30.7E3.2E2.5E6.4E2.41E3.2E18.|28.26N32.4E4.E2.2E.4E.10E2.38E5.E19.|28.24N33.5E8.E.2E.12E2.32E4.E6.E19.|29.23N35.2E4.3E.E6.11E2.34E2.2E3.2E20.|30.22N35.8A7.A3.A.42E3.E2.4E20.|31.19N36.10A12.42E5.2E23.|32.17N36.14A.4A.2A44E29.|34.8N7.N35.22A7E.36E29.|33.N.6N8.N33.24A.7E2.6E13I14E30.|34.N.5N42.24A2.7E.E5.13I14E30.|37.4N7.2N32.25AE.11E5.11I12E2.E29.|37.4N4.2N4.N29.26A2E.9E6.9I2.8E36.|38.4N2.2N8.N27.25A2E2.8E7.6I5.6E.E35.|40.6N36.25A2E2.6E10.4I6.7E6.E29.|44.4N33.26A3E.4E12.3I9.5E6.E29.|46.2S34.25A4E.E14.3I9.6E5.E29.|47.S4.4S26.30A2.2A12.2I9.E2.2E8.E27.|48.S.S.8S23.32A13.I.I8.E2.E37.|51.10S23.31A15.I21.E27.|51.13S21.2A.A4.21A24.E.2E5.2E31.|51.14S30.18A26.E.E4.3E31.|50.15S30.17A27.2E4.4E.E29.|50.17S27.17A29.2E3.4E6.2E23.|50.20S25.15A31.2E2.3E.2E3.E.E.3E19.|49.23S24.14A32.E8.E7.4E17.|50.23S23.14A33.3E13.5E4.E11.|51.21S24.14A38.E3.E7.2E.E6.E9.|51.20S26.13A70.|52.19S25.14A4.A40.3U3.U18.|52.19S25.14A4.A37.6U3.2U10.U6.|54.16S26.13A3.3A36.8U2.2U17.|55.15S26.12A4.3A36.12U17.|55.15S27.11A4.2A34.17U7.U7.|55.13S29.11A4.2A33.18U15.|55.11S31.10A5.A34.19U14.|55.11S32.8A41.20U13.|54.11S33.8A41.20U13.|54.11S34.6A43.19U13.|54.10S35.5A44.4U5.9U14.|54.7S87.U10.6U11.U3.|53.9S98.5U12.U2.|53.6S118.2U.|53.4S.S103.2U12.2U2.|54.4S105.U11.2U3.|53.4S117.2U4.|53.4S123.|52.4S68.E55.|52.3S125.|53.3S124.|54.2S124.|180.';
const MW=180,MH=70,RES=2,LAT0=82;
const M=RAW.split('|').map(r=>r.replace(/(\d+)(.)/g,(_,n,c)=>c.repeat(+n)));
const at=(lon,lat)=>{let c=Math.floor((lon+180)/RES),r=Math.floor((LAT0-lat)/RES);if(r<0||r>=MH)return'.';c=((c%MW)+MW)%MW;return M[r][c]||'.'};
// rough Pangaea offsets per plate: [dlon, dlat, rotation deg, centre lon, centre lat]
const PL={N:[30,-10,-20,-95,48],S:[44,10,-42,-60,-15],A:[0,-6,0,18,4],E:[-6,2,6,80,48],I:[-34,-40,32,78,18],U:[-64,-14,22,134,-25]};
const keys=Object.keys(PL),PERIOD=80;
let W=0,H=0,cw=8,ch=16,cols=0,rows=0,small=false;
const size=()=>{const r=cv.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;small=W<700;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.font=`${small?11:13}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;ctx.textBaseline='top';cw=ctx.measureText('M').width;ch=small?15:16;cols=Math.ceil(W/cw);rows=Math.ceil(H/ch)};
const frame=t=>{
  const k=.5-.5*Math.cos(t/PERIOD*6.283);
  const lonA=small?-112:-180,lonB=small?62:180,span=lonB-lonA;
  const degPerPx=span/W,latTop=12+(H*degPerPx)/2;   // centre the map a little north of the equator
  const tf=keys.map(p=>{const[dx,dy,rot,cx,cy]=PL[p],a=-rot*k*Math.PI/180;return{p,dx:dx*k,dy:dy*k,cx,cy,c:Math.cos(a),s:Math.sin(a)}});
  ctx.clearRect(0,0,W,H);
  const land=new Uint8Array(cols*rows);
  for(let r=0;r<rows;r++){const lat=latTop-(r+.5)*ch*degPerPx;
    for(let c=0;c<cols;c++){const lon=lonA+(c+.5)*cw*degPerPx;let n=0;
      for(const q of tf){const x=lon-q.dx-q.cx,y=lat-q.dy-q.cy;const sx=q.cx+x*q.c-y*q.s,sy=q.cy+x*q.s+y*q.c;if(at(sx,sy)===q.p)n++}
      land[r*cols+c]=n}}
  const sea=[],coast=[],inl=[],ridge=[];
  for(let r=0;r<rows;r++){let a='',b='',d='',e='';
    for(let c=0;c<cols;c++){const v=land[r*cols+c];let A=' ',B=' ',Dd=' ',E=' ';
      if(v>=2)E='^';
      else if(v===1){const nb=(c>0&&land[r*cols+c-1])&&(c<cols-1&&land[r*cols+c+1])&&(r>0&&land[(r-1)*cols+c])&&(r<rows-1&&land[(r+1)*cols+c]);
        if(nb)Dd=((c*13+r*7)%11===0)?'%':'#';else B=':'}
      else{const w=Math.sin(c*.36+r*1.3-t*1.4)+Math.sin(c*.09-r*.55+t*.6)*.8;A=w>1.35?'~':w>1.05?'-':w<-1.6?'.':' '}
      a+=A;b+=B;d+=Dd;e+=E}
    sea.push(a);coast.push(b);inl.push(d);ridge.push(e)}
  const draw=(arr,st)=>{ctx.fillStyle=st;arr.forEach((s,i)=>ctx.fillText(s,0,i*ch))};
  draw(sea,'rgba(64,110,156,.42)');draw(coast,'rgba(52,70,88,.5)');draw(inl,'rgba(44,60,76,.58)');draw(ridge,'rgba(214,84,30,.7)');
};
size();
let vis=true,last=0;const t0=performance.now();
const loop=now=>{if(vis&&!document.hidden&&now-last>110){last=now;frame((now-t0)/1000)}requestAnimationFrame(loop)};
if(still)frame(0);else{new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(cv);requestAnimationFrame(loop)}
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{size();frame(still?0:(performance.now()-t0)/1000)},150)});
})();
}
