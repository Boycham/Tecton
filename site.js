{
const $=id=>document.getElementById(id);

// header state, floating CTA, word reveal
const hdr=$('hdr'),fl=$('float'),hero=$('hero'),close=$('contact'),rv=$('reveal');
const panel=document.querySelector('.dark-panel');
const heroStage=$('hero-stage'),heroGlow=$('hero-glow'),more=$('more');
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

const onScroll=()=>{raf=0;const hb=hero.getBoundingClientRect().bottom,ct=close.getBoundingClientRect().top;
  hdr.classList.toggle('clear',scrollY<24);
  fl.classList.toggle('off',hb>0||ct<innerHeight);
  if(more)more.classList.toggle('gone',scrollY+innerHeight>=document.documentElement.scrollHeight-4);
  // page tone: dim the page while the dark panel holds the screen, cool it on the way into contact
  if(panel&&!reduce){
    const vh=innerHeight,p=panel.getBoundingClientRect(),od=document.querySelector('.detail.open');
    const dark=p.top<vh*.55&&p.bottom>vh*.45&&hb<=0&&ct>=vh&&(!od||od.getBoundingClientRect().top>=vh);
    document.body.classList.toggle('tone-dark',dark);
    document.body.classList.toggle('tone-cool',!dark&&ct<vh*.72);
  }
  if(tick)tick()};
addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(onScroll)},{passive:true});
addEventListener('resize',onScroll);
onScroll();

// cursor light on the hero sky, on devices with a mouse
if(heroStage&&heroGlow&&!reduce){
  heroStage.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    const b=heroStage.getBoundingClientRect();
    heroGlow.style.transform=`translate3d(${e.clientX-b.left-360}px,${e.clientY-b.top-360}px,0)`;
  },{passive:true});
}

// seed tiles: each plays its rendered drop on a loop while it is on screen (frames flattened for blending, see site.css).
// Without this (no script, reduced motion) the tile keeps a still frame of the seed in place.
if(!reduce&&'IntersectionObserver' in window){
  const FPS=24,PRE=.3,HOLD=1.7,FADE=.6,FIT=1.06,tiles=[];
  document.querySelectorAll('.prod[data-seq]').forEach((btn,k)=>{
    const cv=btn.querySelector('.prod-cv'),ctx=cv&&cv.getContext&&cv.getContext('2d');if(!ctx)return;
    const n=+btn.dataset.frames,imgs=[],play=n/FPS,cycle=PRE+play+HOLD+FADE;
    const st={vis:false,ok:0,key:'',t0:0,W:0,H:0};
    const size=()=>{const d=Math.min(2,devicePixelRatio||1),r=cv.parentNode.getBoundingClientRect();st.W=cv.width=Math.round(r.width*d);st.H=cv.height=Math.round(r.height*d);st.key=''};
    const put=(i,a)=>{const im=imgs[i],h=st.H*FIT,w=h*im.width/im.height;ctx.globalAlpha=a;ctx.drawImage(im,(st.W-w)/2,(st.H-h)/2,w,h)};
    st.load=()=>{if(imgs.length)return;size();
      const dir='img/seq/'+btn.dataset.seq+(st.H*FIT>760?'/':'-s/');
      for(let i=0;i<n;i++){const im=new Image();im.decoding='async';
        im.onload=()=>{if(++st.ok===n){st.t0=performance.now()/1000-(PRE+play+HOLD)+k*.9;btn.classList.add('prod-live');kickTiles()}}; // first loop starts on the hand-over from the still
        im.src=dir+'f'+String(i).padStart(3,'0')+'.webp';imgs.push(im)}};
    st.draw=now=>{
      if(st.ok<n||!st.W)return;
      let t=(now-st.t0)%cycle;if(t<0)t+=cycle;
      const f=t<PRE?0:t<PRE+play?Math.min(n-1,Math.floor((t-PRE)*FPS)):n-1,a=t>PRE+play+HOLD?(t-PRE-play-HOLD)/FADE:0;
      const key=f+':'+a.toFixed(3);if(key===st.key)return;st.key=key;
      ctx.clearRect(0,0,st.W,st.H);put(f,1);if(a>0)put(0,a*a*(3-2*a));ctx.globalAlpha=1;
    };
    st.size=size;tiles.push(st);
    new IntersectionObserver(en=>{st.vis=en[0].isIntersecting;if(st.vis){st.load();kickTiles()}},{rootMargin:'60% 0px'}).observe(btn);
  });
  let tRaf=0;
  const tLoop=ms=>{tRaf=0;if(document.hidden)return;let on=false;
    for(const st of tiles)if(st.vis){st.draw(ms/1000);on=true}
    if(on)tRaf=requestAnimationFrame(tLoop)};
  function kickTiles(){if(!tRaf)tRaf=requestAnimationFrame(tLoop)}
  addEventListener('resize',()=>{tiles.forEach(st=>{if(st.ok)st.size()});kickTiles()});
  document.addEventListener('visibilitychange',kickTiles);
}

// scroll cue: each press moves to the next section and frames it in the clear part of the window
// (below the header, above the bottom buttons). An open Cicada/Onyx panel is its own stop.
const BOTTOM_CLEAR=76;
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
  if(hero)ys.push(hero.offsetTop);
  ys.push(frame(q('#state .wrap'),q('#state .wrap')));
  ys.push(frame(q('#how .dark-panel'),q('#how .dark-panel')));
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

// picture labels: selecting one zooms the picture to that spot and shows a fuller note about it.
// The notes sit in each figure's key list; the same list becomes the row of buttons on small screens.
const scenes=[...document.querySelectorAll('figure.scene')].map(fig=>{
  const zoom=fig.querySelector('.scene-zoom'),info=fig.querySelector('.scene-info'),items=[...fig.querySelectorAll('.scene-key li')];
  if(!zoom||!info||!items.length)return null;
  const title=info.querySelector('.si-t'),text=info.querySelector('.si-p'),marks=[...fig.querySelectorAll('[data-spot]')];
  const sc={fig,n:items.length,cur:-1,from:null};
  sc.show=(i,from)=>{
    const li=items[i],[fx,fy]=li.dataset.at.split(',').map(Number);
    const small=getComputedStyle(info).position==='static',z=+li.dataset.zoom*(small?1.15:1);
    const right=fx<50,cx=small?50:right?35:65; // the note sits on the side away from the spot, and the spot is centred in what is left
    const tx=Math.min(0,Math.max(100-100*z,cx-fx*z)),ty=Math.min(0,Math.max(100-100*z,50-fy*z));
    zoom.style.setProperty('--z',z);
    zoom.style.transform=`translate(${tx.toFixed(2)}%,${ty.toFixed(2)}%) scale(${z})`;
    title.textContent=li.querySelector('button span').textContent;text.textContent=li.querySelector('p').textContent;
    fig.classList.add('zoomed');fig.classList.toggle('info-right',right);
    marks.forEach(el=>{const on=+el.dataset.spot===i;el.classList.toggle('on',on);if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',on?'true':'false')});
    if(from){sc.from=from;if(!small)info.focus({preventScroll:true})}
    sc.cur=i;
  };
  sc.reset=refocus=>{
    if(sc.cur<0)return;
    sc.cur=-1;zoom.style.transform='';zoom.style.removeProperty('--z');fig.classList.remove('zoomed');
    marks.forEach(el=>{el.classList.remove('on');if(el.tagName==='BUTTON')el.setAttribute('aria-pressed','false')});
    if(refocus&&sc.from&&sc.from.offsetParent)sc.from.focus({preventScroll:true});
    sc.from=null;
  };
  marks.forEach(el=>{if(el.tagName==='BUTTON')el.setAttribute('aria-pressed','false')});
  fig.addEventListener('click',e=>{
    const spot=e.target.closest('button[data-spot]'),step=e.target.closest('.si-step');
    if(spot)sc.cur===+spot.dataset.spot?sc.reset():sc.show(+spot.dataset.spot,spot);
    else if(step)sc.show((sc.cur+ +step.dataset.step+sc.n)%sc.n);
    else if(e.target.closest('.si-back'))sc.reset(true);
    else if(sc.cur>=0&&e.target.closest('.scene-media'))sc.reset(true); // a click on the picture goes back to the full view
  });
  return sc;
}).filter(Boolean);
addEventListener('resize',()=>scenes.forEach(sc=>{if(sc.cur>=0)sc.show(sc.cur)}));

// 3D scenes: the model and its code load the first time their tab is shown; scene3d.js adds each one to `scenes`,
// so Escape, tab changes and closing a panel treat a 3D close-up like any other
// The model files are fetched alongside the code, not after it, and as soon as a pointer or the keyboard reaches a 3D tab.
// With the browser's data saver on, the picture stays and a button loads the model only when asked for.
const MODELS={cicada:['models/cicada.glb'],onyx:['models/pile.json','models/onyx.glb']};
const saveData=!!(navigator.connection&&navigator.connection.saveData);
const prefetch3d=fig=>{
  if(!fig||!MODELS[fig.dataset.scene3d]||fig.s3dPre||(saveData&&!fig.s3dAsked))return;
  fig.s3dPre={};for(const u of MODELS[fig.dataset.scene3d])fig.s3dPre[u]=fetch(u).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  import('./vendor/three-kit.js').catch(()=>{});
};
const load3d=fig=>{
  if(!fig||!fig.dataset.scene3d||fig.s3d)return;
  if(saveData&&!fig.s3dAsked){
    if(!fig.querySelector('.s3d-go')){const b=document.createElement('button');b.type='button';b.className='s3d-go';b.textContent='Show the 3D model';
      b.addEventListener('click',()=>{fig.s3dAsked=true;b.remove();load3d(fig);const cv=fig.querySelector('.scene-cv');if(cv)cv.focus({preventScroll:true})});
      fig.querySelector('.scene-media').append(b)}
    return}
  prefetch3d(fig);
  fig.s3d=import('./scene3d.js').then(m=>m.mount(fig,scenes)).catch(e=>{
    console.error('3D view:',e);
    fig.classList.remove('s3d-loading');fig.classList.add('s3d-off');
    const tip=fig.querySelector('.scene-tip');if(tip){tip.textContent='The 3D view could not load, so this is a picture of it.';tip.classList.add('show')}
  });
};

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
  scenes.forEach(sc=>sc.reset());
  if(open&&scroll&&prods){
    // the band is one screen tall: line its top up under the header so it fills the view
    const hh=parseFloat(getComputedStyle(document.querySelector('header')).height)||56;
    const y=prods.getBoundingClientRect().bottom+scrollY-hh;
    if(Math.abs(y-scrollY)>4)scrollTo({top:y,behavior:reduce?'auto':'smooth'});
  }
};

// each seed's scenes share one stage; its tabs swap the picture (only within that seed's own tab list)
const setView=view=>{
  const tab=document.querySelector(`[data-view="${view}"]`);if(!tab)return;
  scenes.forEach(sc=>sc.reset());
  tab.closest('[role="tablist"]').querySelectorAll('[data-view]').forEach(t=>{
    const on=t.dataset.view===view;
    t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1;
    const fig=$(t.getAttribute('aria-controls'));if(fig){fig.hidden=!on;if(on)load3d(fig)}
    document.querySelectorAll(`[data-cap="${t.dataset.view}"]`).forEach(c=>c.hidden=!on);
  });
};
document.querySelectorAll('[role="tab"][aria-controls]').forEach(t=>{const fig=$(t.getAttribute('aria-controls'));
  if(fig&&fig.dataset.scene3d)for(const ev of ['pointerenter','pointerdown','focus'])t.addEventListener(ev,()=>prefetch3d(fig),{passive:true})});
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
  const zoomed=scenes.find(sc=>sc.cur>=0);
  if(zoomed){zoomed.reset(true);return} // first Escape leaves the close-up, the next closes the panel
  Object.entries(panels).forEach(([k,item])=>{
    if(item.btn?.getAttribute('aria-expanded')==='true'){
      setPanel(k,false);
      item.btn.focus({preventScroll:true});
    }
  });
});

const syncHashPanel=()=>{
  const h=location.hash.replace('#','');
  const key=h==='trench'?'cicada':h; // old links to the Trench Watch view open Cicada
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

// contact details: kept out of the HTML so address harvesters find nothing to copy.
// Once shown they carry hidden decoy characters, and the mailto/tel link is set only during a click.
// They are put together only for a real visitor: after a trusted click, key, touch or wheel, or once
// the contact area scrolls into view, and never in a browser that reports automation.
{
const K=[0x5a,0x13,0x2c,0x71],d=a=>a.map((n,i)=>String.fromCharCode(n^K[i%4])).join('');
const C={u:[46,118,77,28],h:[46,118,79,5,53,125,2,2,35,96,88,20,55,96],t:[111,34,28,73,109,43,25,66,99,38]};
const links=[...document.querySelectorAll('[data-c]')];
const zone=[...document.querySelectorAll('#contact,footer')];
const evs=['pointerdown','keydown','touchstart','wheel','focusin'];
let done=false,io=null;
const show=()=>{
  if(done||navigator.webdriver)return;done=true;
  evs.forEach(e=>removeEventListener(e,onEv,true));io&&io.disconnect();
  const mail=d(C.u)+String.fromCharCode(64)+d(C.h),t=d(C.t);
  const tel=`(${t.slice(0,3)}) ${t.slice(3,6)}-${t.slice(6)}`;
  // ghost spans: random decoy characters that the CSS hides (.gx), so a scraper reading the
  // page text or markup copies a wrong address or number while people see the real one
  const R=(set,n)=>Array.from({length:n},()=>set[Math.random()*set.length|0]).join('');
  const ghost=(str,set)=>{const f=document.createDocumentFragment();[...str].forEach((ch,i)=>{
    if(i&&i<str.length-1&&Math.random()<.45){const g=document.createElement('span');g.className='gx';g.setAttribute('aria-hidden','true');g.textContent=R(set,1+(Math.random()*2|0));f.append(g)}
    f.append(ch)});return f};
  links.forEach(a=>{
    const m=a.dataset.c==='mail';
    // the real link only exists for the moment of a real click or Enter, never in the page
    a.addEventListener('click',e=>{if(!e.isTrusted)return;a.href=m?'mailto:'+mail:'tel:+1'+t;setTimeout(()=>{a.href='#contact'},0)});
    if(a.hasAttribute('data-c-text')){a.textContent='';a.append(ghost(m?mail:tel,m?'abcdefghijklmnopqrstuvwxyz':'0123456789'))}
  });
};
const onEv=e=>{if(e.isTrusted)show()};
evs.forEach(e=>addEventListener(e,onEv,{capture:true,passive:true}));
if('IntersectionObserver' in window){io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting))show()});zone.forEach(z=>io.observe(z))}
}
