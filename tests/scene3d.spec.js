// The two 3D models: they load and draw, they can be turned, moved and zoomed with mouse, keys and fingers,
// their labels work, the frame loop draws once per screen refresh, and browsers without WebGL get the picture.
const {test,expect}=require('@playwright/test');
const {SEED,watch,openSite,openPanel,open3d,view,stats,after,dist,az,el,turned,freeSpot,fingers}=require('./helpers');
// the camera has stopped and the sharp frame is back
const rested=fig=>expect.poll(async()=>(await stats(fig)).moving,{timeout:30000,message:'the model comes to rest'}).toBe(false);
const NO_GL='This test browser has no WebGL, so the page shows its picture instead (checked in its own test)';

for(const which of ['cicada','onyx']){
  test.describe(which,()=>{
    test('loads, draws the model and shows its labels',async({page})=>{
      const errs=await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      expect(await fig.evaluate(f=>f.s3dProbe()),'different colours on the canvas').toBeGreaterThan(4);
      const s=await stats(fig);expect(s.tris).toBeGreaterThan(20000);
      const small=await fig.locator('.scene-key').isVisible();
      if(small)await expect(fig.locator('.scene-key button[data-spot="0"]')).toBeVisible();
      else{await expect(fig.locator('.scene-media .cl[data-spot="0"]')).toBeVisible();
        const lost=await fig.evaluate(f=>[...f.querySelectorAll('.scene-media .cl')].filter(e=>e.classList.contains('away')).map(e=>e.textContent.trim()));
        expect(lost,'labels hidden at the opening view').toEqual([])}
      // the model sits inside its frame
      const box=await fig.locator('.scene-cv').boundingBox(),m=await fig.locator('.scene-media').boundingBox();
      expect(Math.abs(box.width-m.width)).toBeLessThan(2);expect(box.height).toBeGreaterThan(150);
      expect(errs,'browser errors').toEqual([]);
    });

    test('buttons zoom in, zoom out and reset',async({page})=>{
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      const v0=await view(fig);
      await fig.locator('.scene-tools [data-act="in"]').click();
      const v1=await after(fig,v=>dist(v)<dist(v0)*.9,'+ zooms in');
      await fig.locator('.scene-tools [data-act="out"]').click();
      const v2=await after(fig,v=>dist(v)>dist(v1)*1.1,'- zooms out');
      await fig.locator('.scene-tools [data-act="in"]').click();await after(fig,v=>dist(v)<dist(v2)*.95,'+ zooms in again');
      await fig.locator('.scene-tools [data-act="home"]').click();
      await after(fig,v=>Math.abs(dist(v)-dist(v0))<.05&&turned(v,v0)<.03,'reset returns to the opening view');
    });

    test('every label opens its note and the way back works',async({page})=>{
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      const small=await fig.locator('.scene-key').isVisible(),v0=await view(fig);
      const sel=i=>small?`.scene-key button[data-spot="${i}"]`:`.scene-media .cl[data-spot="${i}"]`;
      const n=await fig.locator(small?'.scene-key button[data-spot]':'.scene-media .cl[data-spot]').count();expect(n).toBeGreaterThan(2);
      await fig.locator(sel(0)).scrollIntoViewIfNeeded();await fig.locator(sel(0)).click();          // a real press on the first one
      await expect(fig).toHaveClass(/zoomed/);await expect(fig.locator('.scene-info .si-t')).toBeVisible();
      const titles=new Set([await fig.locator('.scene-info .si-t').innerText()]);
      for(let i=1;i<n;i++){await fig.locator('.scene-info .si-step[data-step="1"]').click();await page.waitForTimeout(250);
        titles.add(await fig.locator('.scene-info .si-t').innerText());expect((await fig.locator('.scene-info .si-p').innerText()).length).toBeGreaterThan(20)}
      expect(titles.size,'each label has its own note').toBe(n);
      await after(fig,v=>Math.abs(dist(v)-dist(v0))>.2,'the camera went to a close-up');
      await fig.locator('.scene-info .si-back').click();await expect(fig).not.toHaveClass(/zoomed/);
      await after(fig,v=>Math.abs(dist(v)-dist(v0))<.05,'the way back returns to the opening view');
    });

    test('mouse: drag turns, the wheel zooms only after a click, keys work',async({page,isMobile,hasTouch})=>{
      test.skip(!!hasTouch,'mouse and keyboard are tested on the desktop projects');
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      // keeps the wheel events the model's frame saw (what they landed on, their size, whether the model took them) for the message of a failed wait
      await fig.evaluate(f=>{window.__wheel=[];f.querySelector('.scene-media').addEventListener('wheel',e=>window.__wheel.push([String(e.target.className).slice(0,24),Math.round(e.deltaY),e.deltaMode,e.defaultPrevented]))});
      const v0=await view(fig);let [x,y]=await freeSpot(page,fig);
      await page.mouse.move(x,y);await page.mouse.wheel(0,-300);await page.waitForTimeout(500);
      expect(Math.abs(dist(await view(fig))-dist(v0)),'an unclaimed wheel leaves the model alone').toBeLessThan(.01);
      await expect(fig.locator('.scene-tip')).toHaveClass(/show/);
      [x,y]=await freeSpot(page,fig);                                                              // that wheel scrolled the page, as it should
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+150,y+12,{steps:10});
      const mid=await stats(fig);await page.mouse.up();
      const v1=await after(fig,v=>turned(v,v0)>.2,'drag turns the model');
      const rest=await stats(fig);expect(mid.pr,'a moving frame never uses more pixels than a still one').toBeLessThanOrEqual(rest.pr);
      await page.mouse.wheel(0,-400);
      const v2=await after(fig,v=>dist(v)<dist(v1)*.93,'wheel zooms in after a click');
      await page.mouse.wheel(0,800);await after(fig,v=>dist(v)>dist(v2)*1.07,'wheel zooms out');
      // right-drag moves the model
      const t0=(await view(fig)).target;await page.mouse.down({button:'right'});await page.mouse.move(x+90,y+40,{steps:8});await page.mouse.up({button:'right'});
      await after(fig,v=>Math.hypot(v.target[0]-t0[0],v.target[1]-t0[1],v.target[2]-t0[2])>.05,'right-drag moves the model');
      // keys
      await fig.locator('.scene-cv').focus();await page.keyboard.press('Home');
      const h=await after(fig,v=>Math.abs(dist(v)-dist(v0))<.05,'Home returns to the opening view');
      await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');
      const k1=await after(fig,v=>turned(v,h)>.05,'arrow keys turn');
      await page.keyboard.press('ArrowUp');const k2=await after(fig,v=>Math.abs(el(v)-el(k1))>.02,'up arrow tilts');
      await page.keyboard.press('Equal');await after(fig,v=>dist(v)<dist(k2)*.97,'+ zooms');
    });

    test('fingers: one finger turns, two fingers zoom and move',async({page})=>{
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      const v0=await view(fig);
      await fingers(fig,[[.3,.3,.62,.34]]);
      const v1=await after(fig,v=>turned(v,v0)>.2,'one finger turns the model');
      await fingers(fig,[[.42,.5,.22,.5],[.58,.5,.78,.5]]);                                        // spread two fingers
      const v2=await after(fig,v=>dist(v)<dist(v1)*.9,'spreading two fingers zooms in');
      await fingers(fig,[[.2,.5,.42,.5],[.8,.5,.58,.5]]);                                          // pinch
      const v3=await after(fig,v=>dist(v)>dist(v2)*1.1,'pinching zooms out');
      await fingers(fig,[[.4,.4,.55,.55],[.5,.4,.65,.55]]);                                        // two fingers together
      await after(fig,v=>Math.hypot(v.target[0]-v3.target[0],v.target[1]-v3.target[1],v.target[2]-v3.target[2])>.03,'two fingers move the model');
    });

    test('the model is drawn once per screen refresh while it is dragged and reset',async({page,hasTouch})=>{
      // counts real WebGL clears of the canvas, so it does not rely on the page's own counters
      await page.addInitScript(()=>{window.__clears=0;window.__ticks=[];
        const P=window.WebGL2RenderingContext&&WebGL2RenderingContext.prototype;if(!P)return;const c=P.clear;
        P.clear=function(...a){if(this.canvas&&this.canvas.classList&&this.canvas.classList.contains('scene-cv')&&this.getParameter(this.FRAMEBUFFER_BINDING)===null)window.__clears++;return c.apply(this,a)};
        const tick=()=>{window.__ticks.push(window.__clears);window.__clears=0;requestAnimationFrame(tick)};requestAnimationFrame(tick)});
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      await page.waitForTimeout(800);await page.evaluate(()=>{window.__ticks=[]});
      for(let k=0;k<3;k++){
        if(hasTouch)await fingers(fig,[[.3,.3,.6,.36]],20);
        else{const [x,y]=await freeSpot(page,fig);await page.mouse.move(x,y);await page.mouse.down();for(let i=1;i<=20;i++)await page.mouse.move(x+7*i,y+2*i);await page.mouse.up()}
        await page.waitForTimeout(500)}
      await fig.locator('.scene-tools [data-act="home"]').click();await page.waitForTimeout(1500);
      const t=await page.evaluate(()=>window.__ticks);
      expect(t.reduce((a,b)=>a+b,0),'the model was redrawn while it moved').toBeGreaterThan(10);
      expect(Math.max(...t),'draws in a single screen refresh').toBeLessThanOrEqual(1);
    });

    test('leaving the tab and coming back keeps one working model',async({page})=>{
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);const s=SEED[which];
      await page.locator(s.tabPhoto).click();await expect(fig).toBeHidden();
      await page.locator(s.tab3d).click();await expect(fig).toBeVisible();await page.waitForTimeout(500);
      expect(await fig.locator('canvas').count()).toBe(1);expect(await fig.evaluate(f=>f.s3dProbe())).toBeGreaterThan(4);
      await page.locator(`${s.panel} .dt-close`).click();await expect(page.locator(s.panel)).not.toHaveClass(/\bopen\b/);
      await openPanel(page,which);await page.locator(s.tab3d).click();await expect(fig).toBeVisible();await page.waitForTimeout(500);
      expect(await fig.evaluate(f=>f.s3dProbe())).toBeGreaterThan(4);
      const v0=await view(fig);await fig.locator('.scene-tools [data-act="in"]').click();await after(fig,v=>dist(v)<dist(v0)*.9,'the model still answers after coming back');
    });

    test('reduced motion: the rings hold still and a label jumps straight to its close-up',async({page})=>{
      await page.emulateMedia({reducedMotion:'reduce'});
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      expect((await stats(fig)).lite).toBe(true);
      const v0=await view(fig);await fig.evaluate(f=>f.querySelector('button[data-spot="1"]').click());await page.waitForTimeout(120);
      expect(Math.abs(dist(await view(fig))-dist(v0)),'no flight, the view changes at once').toBeGreaterThan(.2);
      await stats(fig,true);await page.waitForTimeout(900);expect((await stats(fig)).frames,'nothing keeps animating').toBeLessThanOrEqual(2);
    });

    test('without WebGL the picture stays and a line says why',async({page})=>{
      await page.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/i.test(t)?null:g.call(this,t,...a)}});
      await openSite(page);const s=await openPanel(page,which);await page.locator(s.tab3d).click();const fig=page.locator(s.fig3d);
      await expect(fig).toHaveClass(/s3d-off/,{timeout:60000});
      // the picture may still be arriving or fading in at this moment, so wait for it instead of reading once
      await expect.poll(()=>fig.evaluate(f=>{const im=f.querySelector('.scene-poster');return im.complete&&im.naturalWidth>0&&getComputedStyle(im).opacity==='1'}),{timeout:20000,message:'the picture of the model shows'}).toBe(true);
      const st=await fig.evaluate(f=>{return {tip:f.querySelector('.scene-tip').textContent,
        stray:[...f.querySelectorAll('.scene-media .cl,.scene-media .bd,.scene-leads i')].some(e=>getComputedStyle(e).visibility==='visible'&&getComputedStyle(e).opacity!=='0'&&e.offsetParent)}});
      expect(st.tip).toMatch(/picture/);expect(st.stray,'no labels float over the picture').toBe(false);
    });

    // ---- phones and tablets
    test('a phone or tablet gets fewer pixels and a smaller shadow map; a desktop keeps the full set',async({page,hasTouch,viewport})=>{
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      const s=await stats(fig),phone=hasTouch&&Math.min(viewport.width,viewport.height)<600;
      expect(s.dev).toBe(phone?'phone':hasTouch?'tablet':'desktop');
      expect(s.shadow).toBe(hasTouch?1024:2048);
      if(phone){expect(s.pr,'a phone draws at most 1.5 pixels per CSS pixel').toBeLessThanOrEqual(1.5);expect(s.aa,'with multisampling').toBe(true)}
      else expect(s.pr).toBeLessThanOrEqual(2);
      expect(await fig.evaluate(f=>f.s3dProbe())).toBeGreaterThan(4);
    });

    test('touch screens: left alone, the knocking rests and stops drawing; a touch wakes it',async({page,hasTouch})=>{
      test.skip(!hasTouch,'the rest is for phones and tablets');
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      const SLOW='this test machine draws too slowly to animate the knocking at all, so there is nothing to rest';
      test.skip((await stats(fig)).lite,SLOW);
      await fig.evaluate(f=>f.s3dNap(1200));
      let st;await expect.poll(async()=>(st=await stats(fig)).asleep||st.lite,{timeout:30000,message:'the knocking rests'}).toBe(true);
      test.skip(!st.asleep,SLOW);
      await page.waitForTimeout(400);await stats(fig,true);await page.waitForTimeout(1500);
      expect((await stats(fig)).frames,'nothing is drawn while it rests').toBeLessThanOrEqual(1);
      const v0=await view(fig);await fingers(fig,[[.3,.3,.62,.34]]);
      expect((await stats(fig)).asleep,'a touch wakes it').toBe(false);
      await after(fig,v=>turned(v,v0)>.2,'and the touch turns the model as usual');
    });

    test('a finger turns the model by a steady amount on a short phone canvas',async({page,hasTouch})=>{
      test.skip(!hasTouch,'touch only');
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      const v0=await view(fig),w=(await fig.locator('.scene-cv').boundingBox()).width;
      await fingers(fig,[[.4,.5,.4+100/w,.5]]);                                                     // a 100 px sideways drag
      const v1=await after(fig,v=>turned(v,v0)>.1,'the drag turns the model');
      expect(turned(v1,v0),'100 px of finger turns it less than 70 degrees').toBeLessThan(1.22);
    });

    test('the model comes back after the browser takes the GPU away',async({page})=>{
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      await fig.evaluate(f=>{const gl=f.querySelector('.scene-cv').getContext('webgl2');window.__lose=gl.getExtension('WEBGL_lose_context');window.__lose.loseContext()});
      await expect(fig).toHaveClass(/s3d-lost/);
      await expect.poll(()=>fig.evaluate(f=>getComputedStyle(f.querySelector('.scene-poster')).visibility),{message:'the picture shows meanwhile'}).toBe('visible');
      await page.evaluate(()=>window.__lose.restoreContext());
      await expect(fig).toHaveClass(/s3d-on/);await expect(fig).not.toHaveClass(/s3d-lost/);
      await expect.poll(()=>fig.evaluate(f=>f.s3dProbe()),{timeout:30000,message:'the model is drawn again'}).toBeGreaterThan(4);
      const v0=await view(fig);await fig.locator('.scene-tools [data-act="in"]').click();await after(fig,v=>dist(v)<dist(v0)*.9,'and still answers');
    });

    test('with the data saver on, the picture stays until the model is asked for',async({page})=>{
      await page.addInitScript(()=>{Object.defineProperty(navigator,'connection',{configurable:true,get:()=>({saveData:true,effectiveType:'4g'})})});
      const models=[];page.on('request',r=>{if(/\/models\/|three-kit|scene3d/.test(r.url()))models.push(r.url())});
      await openSite(page);const s=await openPanel(page,which);await page.locator(s.tab3d).click();const fig=page.locator(s.fig3d);
      const go=fig.locator('.s3d-go');await expect(go).toBeVisible();await page.waitForTimeout(600);
      expect(models,'nothing of the model was downloaded').toEqual([]);
      await go.click();await expect(fig).toHaveClass(/s3d-on|s3d-off/,{timeout:90000});
      if(await fig.evaluate(f=>f.classList.contains('s3d-off')))return;
      expect(await fig.evaluate(f=>f.s3dProbe())).toBeGreaterThan(4);await expect(go).toHaveCount(0);
    });
  });
}

test('real touch on a phone: a sideways drag turns the model and an up-down swipe still scrolls the page',async({page,browserName,hasTouch})=>{
  test.skip(browserName!=='chromium'||!hasTouch,'needs real touch input, which only Chromium can be sent from a test');
  await openSite(page);const fig=await open3d(page,'onyx');test.skip(!fig,NO_GL);
  const cdp=await page.context().newCDPSession(page);
  const swipe=async(x0,y0,x1,y1)=>{const P=(x,y)=>[{x,y,id:1,radiusX:8,radiusY:8,force:.5}];
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:P(x0,y0)});
    for(let i=1;i<=12;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:P(x0+(x1-x0)*i/12,y0+(y1-y0)*i/12)});await page.waitForTimeout(16)}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(700)};
  let [x,y]=await freeSpot(page,fig);const v0=await view(fig),y0=await page.evaluate(()=>scrollY);
  await swipe(x-60,y,x+90,y+6);
  const v1=await after(fig,v=>turned(v,v0)>.15,'a sideways drag turns the model');
  expect(Math.abs(await page.evaluate(()=>scrollY)-y0),'and does not scroll the page').toBeLessThan(8);
  [x,y]=await freeSpot(page,fig);await swipe(x,y+40,x+4,y-110);
  expect(Math.abs(await page.evaluate(()=>scrollY)-y0),'an up-down swipe on the model scrolls the page').toBeGreaterThan(40);
  await rested(fig);expect(turned(await view(fig),v1),'and leaves the model as it was').toBeLessThan(.05);
});
