// node loopcheck.js <cicada|onyx> : counts how many times the model is drawn per screen refresh while it is dragged and reset.
// One is right. More means several frame loops are running at once.
const {chromium}=require('playwright');
const [,, which='cicada']=process.argv;const SITE=process.env.SITE||'http://127.0.0.1:8765/index.html';
(async()=>{
  const b=await chromium.launch({channel:process.env.CHANNEL||'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:+(process.env.VW||1280),height:+(process.env.VH||800)}});
  await p.addInitScript(()=>{window.__clears=0;const P=WebGL2RenderingContext.prototype,c=P.clear;P.clear=function(...a){if(this.canvas&&this.canvas.classList&&this.canvas.classList.contains('scene-cv')&&this.getParameter(this.FRAMEBUFFER_BINDING)===null)window.__clears++;return c.apply(this,a)};
    window.__ticks=[];const tick=()=>{window.__ticks.push(window.__clears);window.__clears=0;requestAnimationFrame(tick)};requestAnimationFrame(tick)});
  await p.goto(SITE);await p.waitForTimeout(300);
  await p.evaluate(()=>{document.querySelectorAll('[data-reveal]').forEach(e=>e.classList.add('in'));document.documentElement.style.scrollBehavior='auto'});
  await p.click('#'+which);await p.waitForTimeout(900);
  const tab=which==='cicada'?'#tab-cic-a':'#tab-onx-a',fig=which==='cicada'?'#fig-cic-a':'#fig-onx';
  await p.click(tab);await p.waitForSelector(fig+'.s3d-on',{timeout:90000});await p.waitForTimeout(1500);
  const take=async label=>{const t=await p.evaluate(()=>{const t=window.__ticks;window.__ticks=[];return t});const drawn=t.filter(x=>x>0);
    console.log(label.padEnd(6),'refreshes',String(t.length).padStart(4),'with a draw',String(drawn.length).padStart(4),'most draws in one refresh',Math.max(0,...t),'total draws',t.reduce((a,b)=>a+b,0));return Math.max(0,...t)};
  await take('idle');let worst=0;
  const r=await p.locator(fig+' .scene-cv').boundingBox(),cx=r.x+r.width*.14,cy=r.y+r.height*.22;
  for(let k=0;k<3;k++){await p.mouse.move(cx,cy);await p.mouse.down();for(let i=0;i<25;i++)await p.mouse.move(cx+6*i,cy+2*i);await p.mouse.up();await p.waitForTimeout(700)}
  worst=Math.max(worst,await take('drag'));
  await p.click(fig+' .scene-tools [data-act="home"]');await p.waitForTimeout(1600);worst=Math.max(worst,await take('reset'));
  await b.close();console.log(worst<=1?'ok: one draw per refresh':'PROBLEM: up to '+worst+' draws per refresh');process.exit(worst<=1?0:1);
})();
