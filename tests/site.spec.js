// The page as a whole: it loads cleanly, fits the window, and its panels, tabs, pictures and arrow work.
const {test,expect}=require('@playwright/test');
const {SEED,openSite,openPanel}=require('./helpers');

test('the page loads without errors and fits the window',async({page})=>{
  const errs=await openSite(page);
  await expect(page).toHaveTitle(/TecTon/i);
  await page.waitForLoadState('load');await page.waitForTimeout(800);
  const over=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  expect(over,'the page must not scroll sideways').toBeLessThanOrEqual(1);
  expect(errs,'browser errors').toEqual([]);
});

test('every picture and file the page names is there',async({page,request})=>{
  await openSite(page);
  const urls=await page.evaluate(()=>{const u=new Set();
    document.querySelectorAll('img').forEach(i=>{if(i.getAttribute('src'))u.add(i.src);(i.getAttribute('srcset')||'').split(',').forEach(s=>{const p=s.trim().split(/\s+/)[0];if(p)u.add(new URL(p,location.href).href)})});
    document.querySelectorAll('link[rel~="stylesheet"],link[rel~="icon"],script[src]').forEach(e=>{const h=e.href||e.src;if(h&&h.startsWith(location.origin))u.add(h)});
    ['scene3d.js','vendor/three-kit.js','models/cicada.glb','models/onyx.glb','models/pile.json'].forEach(p=>u.add(new URL(p,location.href).href));
    return [...u].filter(h=>h.startsWith(location.origin))});
  expect(urls.length).toBeGreaterThan(10);
  for(const u of urls){const r=await request.get(u);expect(r.status(),u).toBe(200)}
});

test('contact details are not written in the page source',async({request})=>{
  const html=await (await request.get('/index.html')).text();
  expect(html).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
  expect(html).not.toMatch(/\(\d{3}\)\s?\d{3}[-\s]\d{4}/);
});

for(const which of ['cicada','onyx']){
  test(`${which}: the tile opens its panel, the tabs switch, the close button closes`,async({page})=>{
    const errs=await openSite(page);const s=await openPanel(page,which);
    await expect(page.locator(s.figPhoto)).toBeVisible();await expect(page.locator(s.fig3d)).toBeHidden();
    await page.locator(s.tab3d).click();
    await expect(page.locator(s.fig3d)).toBeVisible();await expect(page.locator(s.figPhoto)).toBeHidden();
    await expect(page.locator(s.tab3d)).toHaveAttribute('aria-selected','true');
    await page.locator(s.tabPhoto).click();await expect(page.locator(s.figPhoto)).toBeVisible();
    await page.locator(`${s.panel} .dt-close`).click();
    await expect(page.locator(s.panel)).not.toHaveClass(/\bopen\b/);
    expect(errs,'browser errors').toEqual([]);
  });

  test(`${which}: labels on the photo scene zoom in and come back`,async({page})=>{
    await openSite(page);const s=await openPanel(page,which);const fig=page.locator(s.figPhoto);
    const small=await fig.locator('.scene-key').isVisible();
    const first=small?fig.locator('.scene-key button[data-spot="0"]'):fig.locator('.scene-media .cl[data-spot="0"]');
    await first.scrollIntoViewIfNeeded();await first.click();
    await expect(fig).toHaveClass(/zoomed/);await expect(fig.locator('.scene-info .si-t')).toBeVisible();
    expect((await fig.locator('.scene-info .si-p').innerText()).length).toBeGreaterThan(20);
    await fig.locator('.scene-info .si-back').click();await expect(fig).not.toHaveClass(/zoomed/);
  });
}

test('only one seed panel is open at a time',async({page})=>{
  await openSite(page);await openPanel(page,'cicada');
  await page.locator('#onyx').scrollIntoViewIfNeeded();await page.locator('#onyx').click();
  await expect(page.locator('#detail-onyx')).toHaveClass(/\bopen\b/);await expect(page.locator('#detail-cicada')).not.toHaveClass(/\bopen\b/);
});

test('the down arrow walks the whole page to the footer',async({page})=>{
  await openSite(page);await page.waitForTimeout(500);
  const more=page.locator('#more');let steps=0;
  for(;steps<30;steps++){if(await more.evaluate(e=>e.classList.contains('gone')))break;await more.click({force:true});await page.waitForTimeout(1200)}
  expect(steps,'arrow presses used').toBeLessThan(30);expect(steps).toBeGreaterThan(2);
  const atEnd=await page.evaluate(()=>innerHeight+scrollY>=document.documentElement.scrollHeight-4);
  expect(atEnd,'the arrow ends at the bottom of the page').toBe(true);
});
