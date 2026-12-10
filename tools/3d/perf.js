// node perf.js <cicada|onyx> [WxH] [dpr] : drags the model, presses reset, and prints how the frames were paced.
// On a machine without a graphics card the numbers show relative cost only (set GL=hw to use the real GPU).
const {chromium}=require('playwright');
const [,, which='cicada', size='1440x900', dpr='1']=process.argv;const [w,h]=size.split('x').map(Number);
const SITE=process.env.SITE||'http://127.0.0.1:8765/index.html';
(async()=>{
  const b=await chromium.launch({channel:process.env.CHANNEL||'chrome',headless:!process.env.HEADED,args:process.env.GL==='hw'?[]:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:+dpr});
  p.on('pageerror',e=>console.log('[pageerror]',e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error')console.log('[console]',m.text().slice(0,300))});
  await p.goto(SITE);await p.waitForTimeout(300);
  await p.evaluate(()=>{document.querySelectorAll('[data-reveal]').forEach(e=>e.classList.add('in'));document.documentElement.style.scrollBehavior='auto'});
  await p.click('#'+which);await p.waitForTimeout(900);
  const tab=which==='cicada'?'#tab-cic-a':'#tab-onx-a',fig=which==='cicada'?'#fig-cic-a':'#fig-onx';
  await p.click(tab);await p.waitForSelector(fig+'.s3d-on',{timeout:90000});await p.waitForTimeout(1500);
  // time spent in script and layout per frame, from the browser's own long-frame record
  await p.evaluate(()=>{window.__busy=[];let last=performance.now();const tick=t=>{window.__busy.push(t-last);last=t;requestAnimationFrame(tick)};requestAnimationFrame(tick)});
  const stat=async label=>{const s=await p.evaluate(f=>document.querySelector(f).s3dStats(true),fig);const d=s.gaps.filter(x=>x>0&&x<2000).sort((a,b)=>a-b);
    const q=k=>d.length?String(d[Math.min(d.length-1,Math.floor(d.length*k))]).padStart(4):'   -';
    if(process.env.RAW)console.log(label,'gaps',s.gaps.join(' '));
    console.log(label.padEnd(8),'frames',String(s.frames).padStart(4),'| ms between frames p50',q(.5),'p90',q(.9),'max',q(1),'| pixel ratio',s.pr,'still',(s.budStill/1e6).toFixed(2)+'MP','moving',(s.budMove/1e6).toFixed(2)+'MP','gpu',s.gpuMs.toFixed(1)+'ms','lite',s.lite,'draws',s.calls,'tris',s.tris)};
  await stat('idle');
  const r=await p.locator(fig+' .scene-cv').boundingBox(),cx=r.x+r.width*.14,cy=r.y+r.height*.22;
  await p.mouse.move(cx,cy);await p.mouse.down();
  const t0=Date.now();let i=0;while(Date.now()-t0<4000){i++;await p.mouse.move(cx+120*Math.sin(i/9),cy+30*Math.sin(i/14))}
  await stat('drag');await p.mouse.up();
  await p.waitForTimeout(600);await stat('rest');
  await p.click(fig+' .scene-tools [data-act="home"]');await p.waitForTimeout(1400);await stat('reset');
  await b.close();
})();
