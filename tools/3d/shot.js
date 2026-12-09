// Opens the site, shows one 3D scene and saves pictures of it.  node shot.js <cicada|onyx> <out-prefix> [WxH] [steps...]
// steps: "spot:N" opens label N, "orbit:az,el,dist" sets a view, "home". A picture is saved after each step.
const {chromium}=require('playwright');
const [,, which='cicada', out='shot', size='1440x900', ...steps]=process.argv;
const [w,h]=size.split('x').map(Number);
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:+(process.env.DPR||1),reducedMotion:process.env.REDUCE?'reduce':'no-preference'});
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('['+m.type()+']',m.text().slice(0,400))});
  p.on('pageerror',e=>console.log('[pageerror]',e.message.slice(0,600)));
  await p.goto('http://127.0.0.1:8765/index.html');await p.waitForTimeout(300);
  await p.evaluate(()=>{document.querySelectorAll('[data-reveal]').forEach(e=>e.classList.add('in'));document.documentElement.style.scrollBehavior='auto'});
  await p.click('#'+which);await p.waitForTimeout(900);
  const tab=which==='cicada'?'#tab-cic-a':'#tab-onx-a',fig=which==='cicada'?'#fig-cic-a':'#fig-onx';
  await p.click(tab);
  try{await p.waitForSelector(fig+'.s3d-on',{timeout:60000})}catch(e){console.log('3D did not start:',await p.evaluate(f=>document.querySelector(f).className,fig))}
  await p.waitForTimeout(+(process.env.WAIT||1500));
  const snap=async n=>{await p.screenshot({path:`${out}-${n}.png`});console.log('saved',`${out}-${n}.png`)};
  await snap(0);let i=1;
  for(const s of steps){
    const [k,v]=s.split(':');
    if(k==='spot'){await p.evaluate(([f,n])=>document.querySelector(`${f} button[data-spot="${n}"]`).click(),[fig,v]);await p.waitForTimeout(1700)}
    else if(k==='home'){await p.evaluate(f=>document.querySelector(f+' .si-back').click(),fig);await p.waitForTimeout(1700)}
    else if(k==='drag'){const [dx,dy]=v.split(',').map(Number);const r=await p.locator(fig+' .scene-cv').boundingBox();const cx=r.x+r.width/2,cy=r.y+r.height/2;
      await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+dx,cy+dy,{steps:12});await p.mouse.up();await p.waitForTimeout(900)}
    else if(k==='orbit'){const a=v.split(',').map(Number);await p.evaluate(([f,a])=>document.querySelector(f).s3dOrbit(a[0],a[1],a[2],a.length>5?a.slice(3,6):null),[fig,a]);await p.waitForTimeout(700)}
    else if(k==='wheel'){const r=await p.locator(fig+' .scene-cv').boundingBox();await p.mouse.move(r.x+r.width*.5,r.y+r.height*.5);await p.mouse.wheel(0,+v);await p.waitForTimeout(900)}
    else if(k==='key'){await p.focus(fig+' .scene-cv');for(const c of v.split(','))await p.keyboard.press(c);await p.waitForTimeout(900)}
    await snap(i++);
  }
  console.log(JSON.stringify(await p.evaluate(f=>{const g=document.querySelector(f);return g.s3dView?g.s3dView():null},fig)));
  await b.close();
})();
