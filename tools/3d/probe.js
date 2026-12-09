// node probe.js <cicada|onyx> "<js expression using fig>"  -> prints the value (after the 3D scene is up)
const {chromium}=require('playwright');
const [,, which, expr]=process.argv;
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('[pageerror]',e.message));
await p.goto('http://127.0.0.1:8765/index.html');await p.click('#'+which);await p.waitForTimeout(700);
const tab=which==='cicada'?'#tab-cic-a':'#tab-onx-a',fig=which==='cicada'?'#fig-cic-a':'#fig-onx';await p.click(tab);await p.waitForSelector(fig+'.s3d-on',{timeout:60000});await p.waitForTimeout(500);
console.log(JSON.stringify(await p.evaluate(([f,e])=>{const fig=document.querySelector(f);return eval(e)},[fig,expr])));await b.close()})();
