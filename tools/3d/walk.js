// (3D tabs added: modes cicada-3d and onyx-3d open the 3D view before walking; site served over http)
// Walks the site with the down arrow at several window sizes, with panels closed and open.
// At every stop it checks the section in view: fully inside the window (below the header) and
// no text or picture covered by the arrow / "Work with us" button.
const {chromium}=require('playwright');
const SHOTS=process.argv[2]||'walk';
const sizes=[['1440x900',{width:1440,height:900}],['1280x720',{width:1280,height:720}],['1024x768',{width:1024,height:768}],['768x1024',{width:768,height:1024}],['390x844',{width:390,height:844}],['375x667',{width:375,height:667}]];
const BLOCKS=[['intro','.intro-in','.intro-in'],['hero','#hero-copy .eyebrow','.hmodel-onyx figcaption'],['state','#state .wrap','#state .wrap'],['how','#how .dark-panel','#how .dark-panel'],
  ['seeds','#seeds .sech','.prods'],['cicada panel','#detail-cicada.open .detail-in','#detail-cicada.open .detail-in'],['onyx panel','#detail-onyx.open .detail-in','#detail-onyx.open .detail-in'],
  ['contact','#contact [data-reveal]','#contact [data-reveal]'],['footer','footer .wrap','footer .wrap']];
const check=(BLOCKS)=>{
  const hh=document.querySelector('header').offsetHeight,H=innerHeight;
  const ov=[...document.querySelectorAll('#more:not(.gone),#float:not(.off)')].map(e=>e.getBoundingClientRect()).filter(r=>r.width);
  const out=[];
  for(const [name,a,b] of BLOCKS){
    const A=document.querySelector(a),B=document.querySelector(b);if(!A||!B)continue;if(+getComputedStyle(A.closest('#hero-copy')||A).opacity<.3)continue;
    const top=A.getBoundingClientRect().top,bot=B.getBoundingClientRect().bottom,h=bot-top;
    const vis=Math.max(0,Math.min(bot,H)-Math.max(top,hh));if(vis<Math.min(h,H-hh)*0.5)continue; // not the section in view
    if(out.length&&top>hh+(H-hh)/2)continue; // the next section peeking in below the one in view
    const probs=[];
    if(top<hh-1)probs.push(`top hidden ${Math.round(hh-top)}px`);
    if(bot>H+1)probs.push(`bottom cut ${Math.round(bot-H)}px`);
    const root=A.closest('section,footer,.detail')||A;
    const items=[...root.querySelectorAll('h1,h2,h3,p,li,a,button:not(.dt-close),img,figure,.lv div')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>top+1&&r.top<bot-1&&r.bottom>hh&&r.top<H&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]')&&!e.closest('.more')&&!e.closest('.detail:not(.open)')});
    for(const e of items){const r=e.getBoundingClientRect();for(const o of ov){if(r.left<o.right&&r.right>o.left&&r.top<o.bottom&&r.bottom>o.top){probs.push(`covered: ${e.tagName.toLowerCase()}${e.className?'.'+String(e.className).split(' ')[0]:''} "${(e.textContent||e.alt||'').trim().slice(0,30)}"`);break;}}}
    out.push({name,h:Math.round(h),avail:H-hh,probs:[...new Set(probs)].slice(0,4)});
  }
  return out;
};
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let fails=0;
for(const [n,vp] of sizes){
  for(const mode0 of ['closed','cicada','onyx','cicada-3d','onyx-3d']){const mode=mode0.split('-')[0],three=mode0.endsWith('-3d');
    const p=await b.newPage({viewport:vp,reducedMotion:'reduce'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.goto(process.env.SITE||'http://127.0.0.1:8765/index.html');await p.waitForTimeout(300);
    await p.evaluate(()=>{document.querySelectorAll('[data-reveal]').forEach(e=>e.classList.add('in'));document.documentElement.style.scrollBehavior='auto'});
    if(mode!=='closed'){await p.click('#'+mode);await p.waitForTimeout(900);if(three){await p.click(mode==='cicada'?'#tab-cic-a':'#tab-onx-a');await p.waitForSelector((mode==='cicada'?'#fig-cic-a':'#fig-onx')+'.s3d-on',{timeout:60000});await p.waitForTimeout(400)}await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300);}
    const log=[];let last=-1;
    for(let i=0;i<30;i++){
      const y=await p.evaluate(()=>scrollY);
      const atEnd=await p.evaluate(()=>document.getElementById('more').classList.contains('gone'));
      const res=await p.evaluate(check,atEnd?BLOCKS.filter(b=>b[0]==='footer'):BLOCKS);
      const bad=res.filter(r=>r.probs.length);fails+=bad.length;
      log.push(`  stop ${i} y=${y}: `+res.map(r=>r.name+(r.probs.length?' ✗ '+r.probs.join('; '):' ✓')).join(' | '));
      if(mode==='closed'||res.some(r=>r.name.includes('panel')))await p.screenshot({path:`${SHOTS}-${n}-${mode0}-${i}.png`});
      const gone=await p.evaluate(()=>document.getElementById('more').classList.contains('gone'));
      if(gone||y===last)break;last=y;
      await p.click('#more',{force:true});await p.waitForTimeout(1300);
    }
    console.log(`${n} [${mode0}]${errs.length?' ERR '+errs:''}\n`+log.join('\n'));
    await p.close();
  }
}
console.log('problems:',fails);await b.close()})();
