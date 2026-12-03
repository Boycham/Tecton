{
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
// a row of city blocks with windows
function city(id,y0,hmin,hmax,fill,win,lit,gap,seed,skip){const r=rng(seed);let s='',x=-10;while(x<1450){const w=38+r()*70,h=hmin+r()*(hmax-hmin);if(!(skip&&x+w>skip[0]&&x<skip[1])){s+=`<rect x="${f(x)}" y="${f(y0-h)}" width="${f(w)}" height="${f(h+60)}" fill="${fill}"/>`;if(win)for(let wy=y0-h+10;wy<y0-8;wy+=14)for(let wx=x+7;wx<x+w-9;wx+=11)s+=`<rect x="${f(wx)}" y="${f(wy)}" width="5" height="7" fill="${r()<lit?'rgba(255,226,180,.55)':win}"/>`;if(r()<.25)s+=`<rect x="${f(x+w*.3)}" y="${f(y0-h-14)}" width="3" height="14" fill="${fill}"/>`}x+=w+gap*r()}put(id,s)}

// hero
city('h-far',470,150,300,'#93a5ba',null,0,6,11);
city('h-mid',470,80,210,'#2f3a46','rgba(160,180,200,.12)',.06,24,7,[760,1200]);
chunks('h-rub',820,410,360,56,70,['#1f262e','#2a333c','#343e48','#3b2f2a'],4,12,5);
dots('h-soil',0,476,700,44,260,['rgba(255,230,200,.10)','rgba(0,0,0,.25)'],.6,1.8,3);
const cic=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><rect x="-3" y="-34" width="6" height="34"/><path d="M-3-34l-9 3v6l9-1zM3-34l9 3v6l-9-1z"/><path d="M0-34v-14" stroke="${c}" stroke-width="1.2"/><rect x="-8" y="-2" width="16" height="2.5"/><circle cx="0" cy="-20" r="1.6" fill="#ff5a1f"/></g>`;
put('h-cic',[[160,470],[330,468],[500,470]].map(([x,y],i)=>cic(x,y,1.6,'#141a20')+`<circle class="ring" cx="${x}" cy="${y-30}" r="10" fill="none" stroke="#ff5a1f" stroke-width="1.4" style="animation-delay:${i*.9}s"/>`).join(''));
const onyx=(x,y)=>`<g><ellipse cx="${x}" cy="${y}" rx="11" ry="4.5" fill="#ff5a1f"/><path d="M${x-11} ${y}h22" stroke="#7a2a08" stroke-width="1.2"/><circle class="ring" cx="${x}" cy="${y-2}" r="10" fill="none" stroke="#ff5a1f" stroke-width="1.4"/></g>`;
put('h-onyx',onyx(916,334)+onyx(1086,394)+onyx(960,412));

// drawing grounds
dots('c-soil',0,456,460,184,520,['rgba(255,220,170,.22)','rgba(255,220,170,.12)','rgba(0,0,0,.4)'],.6,2.2,21);
chunks('c-soil',0,470,460,160,22,['rgba(255,255,255,.08)','rgba(255,220,170,.1)'],3,7,22);
dots('o-slab',120,300,540,36,260,['rgba(255,255,255,.18)','rgba(0,0,0,.35)','rgba(255,255,255,.08)'],.6,2.4,31);

// soil cross-section
dots('x-soil',0,122,640,56,420,['#6f5c44','#a28a68','#5b4b38'],.7,2.2,41);
dots('x-soil',0,180,640,132,900,['#c4ad80','#e6d4ab','#b39b6e'],.5,1.6,42);
dots('x-soil',0,316,640,104,380,['#857456','#b2a17e','#6e6047'],.6,2,43);
chunks('x-soil',0,140,640,270,26,['#8f8c86','#7a776f','#a5a29a'],4,10,44);
put('x-soil','<g fill="none" stroke="#5b4b38" stroke-width="1"><path d="M70 122c4 16-2 26 6 40"/><path d="M420 122c-6 14 4 22-2 36"/><path d="M560 120c2 12 8 18 4 30"/></g>');
const cicX=x=>`<g transform="translate(${x} 120)"><path d="M-2 0v26l2 5 2-5V0z" fill="#3b3f45"/><rect x="-14" y="-3" width="28" height="3" fill="#0f141a"/><rect x="-6" y="-60" width="12" height="57" rx="2" fill="#0f141a"/><path d="M-6-60l-12 4v10l12-2zM6-60l12 4v10l-12-2z" fill="#0f141a"/><path d="M0-60v-18" stroke="#0f141a" stroke-width="1.4"/><circle cx="0" cy="-30" r="2.2" fill="#ff5a1f"/></g>`;
put('x-cic',cicX(110)+cicX(300)+cicX(520));

// rubble cross-section
chunks('x-rub-back',300,330,340,60,40,['#9da3a6','#b7b0a6','#a0634a','#8a8f91'],6,16,51);
dots('x-agg',90,160,500,230,520,['rgba(80,86,90,.45)','rgba(255,255,255,.35)'],.6,1.8,52);
chunks('x-rub',150,372,480,22,46,['#a9afb2','#8f9599','#a86a4f','#c0b8ad'],5,13,53);
chunks('x-rub',10,362,48,28,10,['#a9afb2','#8f9599','#a86a4f'],5,12,54);
const onyX=(x,y,a)=>`<g transform="rotate(${a} ${x} ${y})"><rect x="${x-15}" y="${y-9}" width="30" height="9" rx="4" fill="#ff5a1f" stroke="#7a2a08"/><path d="M${x-15} ${y-4.5}h30" stroke="#7a2a08"/><path d="M${x-10} ${y}l2 3 2-3M${x+6} ${y}l2 3 2-3" fill="#0f141a"/></g>`;
put('x-onyx',onyX(180,175,5.3)+onyX(400,195,5.3)+onyX(82,120,0));

// step illustrations
dots('s-soil',0,252,190,48,160,['rgba(255,230,200,.18)','rgba(255,230,200,.08)'],.6,1.6,61);
{const r=rng(62);let w='';for(let i=0;i<70;i++){const x=24+i*5,k=[50,56,62].includes(i),h=k?46:3+r()*12;w+=`<path d="M${x} ${f(196-h)}V${f(196+h)}" stroke="${k?'#ff5a1f':'rgba(255,255,255,.4)'}"/>`}put('s-wave',w)}

// trench
dots('t-soil',0,124,640,276,700,['#9c8869','#c8b592','#8a7759'],.6,1.9,71);
const cicT=x=>`<g transform="translate(${x} 120)"><rect x="-10" y="-2" width="20" height="2" fill="#0f141a"/><rect x="-4" y="-40" width="8" height="38" rx="1.5" fill="#0f141a"/><path d="M-4-40l-8 3v7l8-1zM4-40l8 3v7l-8-1z" fill="#0f141a"/><circle cx="0" cy="-22" r="1.8" fill="#ff5a1f"/></g>`;
put('t-cic',`<g transform="rotate(4 192 120)">${cicT(192)}</g>`+cicT(440));

// closing skyline
city('c-sky',200,40,150,'#93a5ba',null,0,10,81);
city('c-sky',200,30,110,'#1a2027','rgba(160,180,200,.1)',.08,40,82);

// header state, floating CTA, word reveal
const hdr=$('hdr'),fl=$('float'),hero=$('hero'),close=$('contact'),rv=$('reveal'),sky=hero.classList.contains('hero');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let tick=null,raf=0,spy=null;
const tabs=[...document.querySelectorAll('.subnav a')];
if(tabs.length)spy=()=>{let cur=tabs[0];for(const a of tabs){const t=document.querySelector(a.hash);if(t&&t.getBoundingClientRect().top<160)cur=a}tabs.forEach(a=>a.classList.toggle('on',a===cur))};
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
  hdr.classList.toggle('clear',sky&&hb>140);fl.classList.toggle('off',hb>0||ct<innerHeight);if(tick)tick();if(spy)spy()};
addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(onScroll)},{passive:true});
addEventListener('resize',onScroll);
onScroll();
}
}
