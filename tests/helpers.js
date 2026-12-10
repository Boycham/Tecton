// Shared steps for the tests.
const {expect}=require('@playwright/test');
const SEED={
  cicada:{tile:'#cicada',panel:'#detail-cicada',tabPhoto:'#tab-cic-p',tab3d:'#tab-cic-a',figPhoto:'#fig-cic-p',fig3d:'#fig-cic-a'},
  onyx:{tile:'#onyx',panel:'#detail-onyx',tabPhoto:'#tab-onx-p',tab3d:'#tab-onx-a',figPhoto:'#fig-onx-p',fig3d:'#fig-onx'},
};
// Problems the browser reports while a test runs. Font files come from Google; a machine that blocks them is not a site fault.
function watch(page){
  const errs=[];const skip=t=>/fonts\.(googleapis|gstatic)\.com/.test(t);
  page.on('pageerror',e=>errs.push('error: '+e.message));
  page.on('console',m=>{if(m.type()==='error'&&!skip(m.text())&&!skip(m.location().url||''))errs.push('console: '+m.text())});
  page.on('requestfailed',r=>{if(!skip(r.url()))errs.push('request failed: '+r.url())});
  page.on('response',r=>{if(r.status()>=400&&!skip(r.url()))errs.push(r.status()+' '+r.url())});
  return errs;
}
async function openSite(page){const errs=watch(page);await page.goto('/index.html');await expect(page.locator('#h1')).toBeAttached();return errs}
async function openPanel(page,which){const s=SEED[which];await page.locator(s.tile).click();await expect(page.locator(s.panel)).toHaveClass(/\bopen\b/);await page.waitForTimeout(900);return s}
// Opens the 3D tab and waits for the model. Returns null when this browser has no WebGL at all (the page then shows its picture).
async function open3d(page,which){
  const s=await openPanel(page,which);await page.locator(s.tab3d).click();
  const fig=page.locator(s.fig3d);await expect(fig).toHaveClass(/s3d-on|s3d-off/,{timeout:90000});
  if(await fig.evaluate(f=>f.classList.contains('s3d-off'))){
    // NEED_GL=1 (set on GitHub) turns "this test browser has no WebGL" into a failure, so a run can never look green while it skipped the 3D tests
    if(process.env.NEED_GL){
      const why=await fig.evaluate(f=>{const t=n=>{try{return !!document.createElement('canvas').getContext(n)}catch(e){return 'threw '+e.message}};
        return {tip:(f.querySelector('.scene-tip')||{}).textContent,webgl2:t('webgl2'),webgl:t('webgl')}});
      throw new Error('The 3D view did not start in this test browser: '+JSON.stringify(why))}
    return null}
  await page.waitForTimeout(500);return fig;
}
const view=fig=>fig.evaluate(f=>f.s3dView());
const stats=(fig,reset)=>fig.evaluate((f,r)=>f.s3dStats(r),!!reset);
// Waits until the view satisfies `ok` and the model has come to rest, then returns that view.
// A test machine without a graphics card draws only a few frames per second, so a fixed wait is never the right length.
async function after(fig,ok,message){
  let v,s;
  try{await expect.poll(async()=>{v=await view(fig);s=await stats(fig);return !!ok(v)&&!s.moving},{timeout:+(process.env.AFTER_MS||30000),message}).toBe(true)}
  catch(e){
    // say what the page looked like when the wait ran out, so a failure on a machine nobody can watch explains itself
    const r=a=>a&&a.map(n=>Math.round(n*1000)/1000);
    // is the page shown, is the model on screen, and does the browser still hand out animation frames?
    const page=await fig.evaluate(async f=>{const c=f.querySelector('.scene-cv').getBoundingClientRect(),n0=f.s3dStats().frames;let raf=0,go=true;const tick=()=>{raf++;if(go)requestAnimationFrame(tick)};requestAnimationFrame(tick);
      await new Promise(d=>setTimeout(d,600));go=false;const st=f.s3dStats();
      return {hidden:document.hidden,focus:document.hasFocus(),scrollY:Math.round(scrollY),canvas:[Math.round(c.top),Math.round(c.bottom)],windowHeight:innerHeight,framesFromBrowserIn600ms:raf,modelFramesIn600ms:st.frames-n0,
        inView:st.vis,flying:st.fly,frameBooked:st.booked,wheel:window.__wheel||null}}).catch(x=>String(x));
    e.message+=`\nlast view: camera ${JSON.stringify(r(v&&v.pos))} looking at ${JSON.stringify(r(v&&v.target))}; moving ${s&&s.moving}, pixel ratio ${s&&s.pr}, lite ${s&&s.lite}; page ${JSON.stringify(page)}`;throw e}
  return v}
const dist=v=>Math.hypot(v.pos[0]-v.target[0],v.pos[1]-v.target[1],v.pos[2]-v.target[2]);
const az=v=>Math.atan2(v.pos[0]-v.target[0],v.pos[2]-v.target[2]);
const el=v=>Math.asin((v.pos[1]-v.target[1])/dist(v));
const turned=(a,b)=>{let d=Math.abs(az(a)-az(b));if(d>Math.PI)d=2*Math.PI-d;return d};
// A point of the canvas with no label or button over it, in page coordinates.
async function freeSpot(page,fig){
  const cv=fig.locator('.scene-cv');await cv.scrollIntoViewIfNeeded();
  return cv.evaluate(c=>{const r=c.getBoundingClientRect();
    for(const [fx,fy] of [[.14,.22],[.5,.12],[.86,.2],[.5,.5],[.12,.6],[.88,.6],[.3,.3],[.7,.3]]){const x=r.left+r.width*fx,y=r.top+r.height*fy;if(y<70||y>innerHeight-90)continue;if(document.elementFromPoint(x,y)===c)return [x,y]}
    return [r.left+r.width*.5,r.top+r.height*.5]});
}
// Finger gestures made of pointer events, the same in every engine. A made-up finger cannot be "captured", so that one call is stubbed.
async function fingers(fig,paths,steps=14){
  await fig.locator('.scene-cv').evaluate(async (c,{paths,steps})=>{
    c.setPointerCapture=()=>{};c.releasePointerCapture=()=>{};
    const r=c.getBoundingClientRect(),P=(type,id,x,y)=>c.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:id===21,clientX:r.left+x,clientY:r.top+y,bubbles:true,cancelable:true,composed:true,button:type==='pointermove'?-1:0,buttons:type==='pointerup'?0:1,width:20,height:20,pressure:type==='pointerup'?0:.5}));
    const frame=()=>new Promise(f=>requestAnimationFrame(f));
    paths.forEach((p,i)=>P('pointerdown',21+i,p[0]*r.width,p[1]*r.height));await frame();
    for(let k=1;k<=steps;k++){paths.forEach((p,i)=>P('pointermove',21+i,(p[0]+(p[2]-p[0])*k/steps)*r.width,(p[1]+(p[3]-p[1])*k/steps)*r.height));await frame()}
    paths.forEach((p,i)=>P('pointerup',21+i,p[2]*r.width,p[3]*r.height));await frame();
  },{paths,steps});
}
module.exports={SEED,watch,openSite,openPanel,open3d,view,stats,after,dist,az,el,turned,freeSpot,fingers};
