// The two 3D models: they load and draw, they can be turned, moved and zoomed with mouse, keys and fingers,
// their labels work, the frame loop draws once per screen refresh, and browsers without WebGL get the picture.
const {test,expect}=require('@playwright/test');
const {SEED,watch,openSite,openPanel,open3d,view,stats,dist,az,el,turned,freeSpot,fingers}=require('./helpers');
// the camera has stopped and the sharp frame is back
const rested=fig=>expect.poll(async()=>(await stats(fig)).moving,{timeout:15000,message:'the model comes to rest'}).toBe(false);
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
      await fig.locator('.scene-tools [data-act="in"]').click();await page.waitForTimeout(700);
      const v1=await view(fig);expect(dist(v1)).toBeLessThan(dist(v0)*.9);
      await fig.locator('.scene-tools [data-act="out"]').click();await page.waitForTimeout(700);
      expect(dist(await view(fig))).toBeGreaterThan(dist(v1)*1.1);
      await fig.locator('.scene-tools [data-act="in"]').click();await page.waitForTimeout(500);
      await fig.locator('.scene-tools [data-act="home"]').click();await page.waitForTimeout(1500);
      const v3=await view(fig);expect(Math.abs(dist(v3)-dist(v0))).toBeLessThan(.05);expect(turned(v3,v0)).toBeLessThan(.03);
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
      await page.waitForTimeout(1100);expect(Math.abs(dist(await view(fig))-dist(v0)),'the camera went to a close-up').toBeGreaterThan(.2);
      await fig.locator('.scene-info .si-back').click();await expect(fig).not.toHaveClass(/zoomed/);
      await page.waitForTimeout(1500);expect(Math.abs(dist(await view(fig))-dist(v0))).toBeLessThan(.05);
    });

    test('mouse: drag turns, the wheel zooms only after a click, keys work',async({page,isMobile,hasTouch})=>{
      test.skip(!!hasTouch,'mouse and keyboard are tested on the desktop projects');
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      const v0=await view(fig);let [x,y]=await freeSpot(page,fig);
      await page.mouse.move(x,y);await page.mouse.wheel(0,-300);await page.waitForTimeout(500);
      expect(Math.abs(dist(await view(fig))-dist(v0)),'an unclaimed wheel leaves the model alone').toBeLessThan(.01);
      await expect(fig.locator('.scene-tip')).toHaveClass(/show/);
      [x,y]=await freeSpot(page,fig);                                                              // that wheel scrolled the page, as it should
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+150,y+12,{steps:10});
      const mid=await stats(fig);await page.mouse.up();await rested(fig);
      const v1=await view(fig);expect(turned(v1,v0),'drag turns the model').toBeGreaterThan(.2);
      const rest=await stats(fig);expect(mid.pr,'a moving frame never uses more pixels than a still one').toBeLessThanOrEqual(rest.pr);
      await page.mouse.wheel(0,-400);await page.waitForTimeout(800);
      const v2=await view(fig);expect(dist(v2),'wheel zooms in after a click').toBeLessThan(dist(v1)*.93);
      await page.mouse.wheel(0,800);await page.waitForTimeout(800);
      expect(dist(await view(fig)),'wheel zooms out').toBeGreaterThan(dist(v2)*1.07);
      // right-drag moves the model
      const t0=(await view(fig)).target;await page.mouse.down({button:'right'});await page.mouse.move(x+90,y+40,{steps:8});await page.mouse.up({button:'right'});await page.waitForTimeout(500);
      const t1=(await view(fig)).target;expect(Math.hypot(t1[0]-t0[0],t1[1]-t0[1],t1[2]-t0[2]),'right-drag moves the model').toBeGreaterThan(.05);
      // keys
      await fig.locator('.scene-cv').focus();await page.keyboard.press('Home');await page.waitForTimeout(1500);
      const h=await view(fig);expect(Math.abs(dist(h)-dist(v0))).toBeLessThan(.05);
      await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');await page.waitForTimeout(500);
      const k1=await view(fig);expect(turned(k1,h),'arrow keys turn').toBeGreaterThan(.05);
      await page.keyboard.press('ArrowUp');await page.waitForTimeout(400);expect(Math.abs(el(await view(fig))-el(k1)),'up arrow tilts').toBeGreaterThan(.02);
      await page.keyboard.press('Equal');await page.waitForTimeout(700);expect(dist(await view(fig)),'+ zooms').toBeLessThan(dist(k1)*.97);
    });

    test('fingers: one finger turns, two fingers zoom and move',async({page})=>{
      await openSite(page);const fig=await open3d(page,which);test.skip(!fig,NO_GL);
      const v0=await view(fig);
      await fingers(fig,[[.3,.3,.62,.34]]);await page.waitForTimeout(600);
      const v1=await view(fig);expect(turned(v1,v0),'one finger turns the model').toBeGreaterThan(.2);
      await fingers(fig,[[.42,.5,.22,.5],[.58,.5,.78,.5]]);await page.waitForTimeout(600);       // spread two fingers
      const v2=await view(fig);expect(dist(v2),'spreading two fingers zooms in').toBeLessThan(dist(v1)*.9);
      await fingers(fig,[[.2,.5,.42,.5],[.8,.5,.58,.5]]);await page.waitForTimeout(600);         // pinch
      const v3=await view(fig);expect(dist(v3),'pinching zooms out').toBeGreaterThan(dist(v2)*1.1);
      await fingers(fig,[[.4,.4,.55,.55],[.5,.4,.65,.55]]);await page.waitForTimeout(600);       // two fingers together
      const v4=await view(fig);expect(Math.hypot(v4.target[0]-v3.target[0],v4.target[1]-v3.target[1],v4.target[2]-v3.target[2]),'two fingers move the model').toBeGreaterThan(.03);
      await rested(fig);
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
      const v0=await view(fig);await fig.locator('.scene-tools [data-act="in"]').click();await page.waitForTimeout(700);expect(dist(await view(fig))).toBeLessThan(dist(v0)*.9);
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
      const st=await fig.evaluate(f=>{const im=f.querySelector('.scene-poster');return {img:im.complete&&im.naturalWidth>0&&getComputedStyle(im).opacity==='1',tip:f.querySelector('.scene-tip').textContent,
        stray:[...f.querySelectorAll('.scene-media .cl,.scene-media .bd,.scene-leads i')].some(e=>getComputedStyle(e).visibility==='visible'&&getComputedStyle(e).opacity!=='0'&&e.offsetParent)}});
      expect(st.img,'the picture of the model shows').toBe(true);expect(st.tip).toMatch(/picture/);expect(st.stray,'no labels float over the picture').toBe(false);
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
  await swipe(x-60,y,x+90,y+6);await rested(fig);
  const v1=await view(fig);expect(turned(v1,v0),'a sideways drag turns the model').toBeGreaterThan(.15);
  expect(Math.abs(await page.evaluate(()=>scrollY)-y0),'and does not scroll the page').toBeLessThan(8);
  [x,y]=await freeSpot(page,fig);await swipe(x,y+40,x+4,y-110);
  expect(Math.abs(await page.evaluate(()=>scrollY)-y0),'an up-down swipe on the model scrolls the page').toBeGreaterThan(40);
  await rested(fig);expect(turned(await view(fig),v1),'and leaves the model as it was').toBeLessThan(.05);
});
