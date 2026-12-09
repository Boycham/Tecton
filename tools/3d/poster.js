// Saves the loading picture of a 3D scene: the model alone at its home view, no labels or buttons.
// node poster.js <cicada|onyx> <out.png>     (site served on 127.0.0.1:8765)
const {chromium}=require('playwright');
const [,, which='cicada', out='poster.png']=process.argv;
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1.5,reducedMotion:'reduce'});
  p.on('pageerror',e=>console.log('[pageerror]',e.message.slice(0,400)));
  await p.goto('http://127.0.0.1:8765/index.html');await p.waitForTimeout(300);
  await p.evaluate(()=>{document.querySelectorAll('[data-reveal]').forEach(e=>e.classList.add('in'));document.documentElement.style.scrollBehavior='auto'});
  await p.click('#'+which);await p.waitForTimeout(900);
  const tab=which==='cicada'?'#tab-cic-a':'#tab-onx-a',fig=which==='cicada'?'#fig-cic-a':'#fig-onx';
  await p.click(tab);await p.waitForSelector(fig+'.s3d-on',{timeout:60000});
  await p.addStyleTag({content:`${fig} .cl,${fig} .mk,${fig} .bd,${fig} .scene-tools,${fig} .scene-tip,${fig} .scene-note,${fig} .scene-lines,${fig} .scene-info{display:none!important}${fig} .scene-media{border-radius:0!important;border:0!important;box-shadow:none!important}`});
  await p.waitForTimeout(2500);
  const box=await p.locator(fig+' .scene-media').boundingBox();console.log(JSON.stringify(box));
  await p.locator(fig+' .scene-media').screenshot({path:out});
  await b.close();
})();
