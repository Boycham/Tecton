// Checks the two 3D scenes in the real page: loads, drag turns, wheel zooms only after a click, keys work, labels open and close,
// tab switch and Escape reset, and the picture stays when WebGL is off.   node check3d.js   (site on 127.0.0.1:8765)
const {chromium}=require('playwright');
const GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
let bad=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)bad++};
const dist=v=>Math.hypot(v.pos[0]-v.target[0],v.pos[1]-v.target[1],v.pos[2]-v.target[2]);
const az=v=>Math.atan2(v.pos[0]-v.target[0],v.pos[2]-v.target[2]);
async function open(b,which,opt={}){
  const p=await b.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce',...opt});const errs=[];
  p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));p.on('requestfailed',r=>errs.push('request failed '+r.url()));
  await p.goto('http://127.0.0.1:8765/index.html');await p.waitForTimeout(300);
  await p.evaluate(()=>{document.querySelectorAll('[data-reveal]').forEach(e=>e.classList.add('in'));document.documentElement.style.scrollBehavior='auto'});
  await p.click('#'+which);await p.waitForTimeout(800);
  const tab=which==='cicada'?'#tab-cic-a':'#tab-onx-a',fig=which==='cicada'?'#fig-cic-a':'#fig-onx';
  await p.click(tab);return {p,errs,fig,tab};
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:GL});
  for(const which of ['cicada','onyx']){
    const {p,errs,fig}=await open(b,which);
    await p.waitForSelector(fig+'.s3d-on',{timeout:60000});await p.waitForTimeout(800);
    const view=()=>p.evaluate(f=>document.querySelector(f).s3dView(),fig);
    const at=async()=>{await p.locator(fig+' .scene-cv').scrollIntoViewIfNeeded();const r=await p.locator(fig+' .scene-cv').boundingBox();return [r.x+r.width*.14,r.y+r.height*.22]};let [cx,cy]=await at();   // a spot with no label over it
    const v0=await view();
    await p.mouse.move(cx,cy);await p.mouse.wheel(0,-400);await p.waitForTimeout(500);
    const v1=await view();ok(Math.abs(dist(v1)-dist(v0))<1e-3,which+': wheel before a click leaves the model alone (page can scroll)');
    ok(await p.evaluate(f=>document.querySelector(f+' .scene-tip').classList.contains('show'),fig),which+': tip explains how to zoom');
    [cx,cy]=await at();await p.mouse.move(cx,cy);   // the unclaimed wheel scrolled the page, as it should
    await p.mouse.down();await p.mouse.move(cx+160,cy+10,{steps:8});await p.mouse.up();await p.waitForTimeout(600);
    const v2=await view();ok(Math.abs(az(v2)-az(v0))>.2,which+': drag turns the model');
    await p.mouse.wheel(0,-500);await p.waitForTimeout(700);
    const v3=await view();ok(dist(v3)<dist(v2)*.9,which+': wheel zooms in after a click');
    await p.mouse.wheel(0,900);await p.waitForTimeout(700);
    const v4=await view();ok(dist(v4)>dist(v3)*1.1,which+': wheel zooms out');
    await p.click(fig+' .scene-tools [data-act="in"]');await p.waitForTimeout(500);ok(dist(await view())<dist(v4)*.95,which+': + button zooms in');
    await p.click(fig+' .scene-tools [data-act="home"]');await p.waitForTimeout(600);
    const v5=await view();ok(Math.abs(dist(v5)-dist(v0))<.02&&Math.abs(az(v5)-az(v0))<.02,which+': reset button returns to the full view');
    await p.focus(fig+' .scene-cv');await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(500);
    ok(Math.abs(az(await view())-az(v5))>.05,which+': arrow keys turn the model');
    await p.keyboard.press('Equal');await p.waitForTimeout(500);ok(dist(await view())<dist(v5)*.97,which+': + key zooms');
    await p.keyboard.press('Home');await p.waitForTimeout(600);
    const n=await p.locator(fig+' .scene-media .cl').count();
    for(let i=0;i<n;i++){await p.evaluate(([f,i])=>document.querySelector(`${f} .cl[data-spot="${i}"]`).click(),[fig,i]);await p.waitForTimeout(350);
      const st=await p.evaluate(f=>{const g=document.querySelector(f),inf=g.querySelector('.scene-info');return {z:g.classList.contains('zoomed'),t:inf.querySelector('.si-t').textContent,vis:getComputedStyle(inf).visibility}},fig);
      ok(st.z&&st.vis==='visible'&&st.t.length>2,`${which}: label ${i} opens "${st.t}"`)}
    await p.keyboard.press('Escape');await p.waitForTimeout(500);
    ok(!(await p.evaluate(f=>document.querySelector(f).classList.contains('zoomed'),fig)),which+': Escape closes the close-up');
    ok(Math.abs(dist(await view())-dist(v0))<.02,which+': and returns to the full view');
    // visible labels at the full view
    const lab=await p.evaluate(f=>[...document.querySelectorAll(f+' .scene-media .cl')].map(e=>[e.textContent.trim(),!e.classList.contains('away')&&getComputedStyle(e).visibility==='visible']),fig);
    ok(lab.every(l=>l[1]),which+': every label shows at the full view '+JSON.stringify(lab.filter(l=>!l[1]).map(l=>l[0])));
    // switching tab away and back keeps one canvas and a working scene
    const other=which==='cicada'?'#tab-cic-p':'#tab-onx-p';await p.click(other);await p.waitForTimeout(300);await p.click(which==='cicada'?'#tab-cic-a':'#tab-onx-a');await p.waitForTimeout(500);
    ok(await p.evaluate(f=>!document.querySelector(f).hidden&&document.querySelectorAll(f+' canvas').length===1,fig),which+': tab away and back');
    ok(errs.length===0,which+': no console errors '+errs.slice(0,3).join(' | '));
    await p.close();
  }
  await b.close();
  // no WebGL: the picture stays and a line says so
  const b2=await chromium.launch({channel:'chrome',args:['--disable-3d-apis','--disable-gpu']});
  for(const which of ['cicada','onyx']){const {p,fig}=await open(b2,which);await p.waitForSelector(fig+'.s3d-off',{timeout:30000}).catch(()=>{});
    const st=await p.evaluate(f=>{const g=document.querySelector(f),im=g.querySelector('.scene-poster');return {off:g.classList.contains('s3d-off'),img:im.complete&&im.naturalWidth>0&&getComputedStyle(im).opacity==='1',tip:g.querySelector('.scene-tip').textContent,labels:[...g.querySelectorAll('.scene-media .cl')].some(e=>getComputedStyle(e).visibility==='visible')}},fig);
    ok(st.off&&st.img&&!st.labels,which+': without WebGL the picture stays, no stray labels ("'+st.tip+'")');await p.close()}
  await b2.close();
  console.log(bad?`${bad} problem(s)`:'0 problems');process.exit(bad?1:0);
})();
