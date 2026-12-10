// Playwright runs the site in the three browser engines and at phone and tablet sizes with touch.
//   cd tests && npm install && npx playwright install && npm test
// One project:  npm test -- --project=webkit        One file:  npm test -- scene3d.spec.js
const {defineConfig,devices}=require('@playwright/test');
// On a machine without a graphics card (a CI runner, a cloud container) Chromium needs these to draw WebGL in software.
// Set GL=hw to leave them out and test on the real graphics card.
const SOFT=process.env.GL==='hw'?[]:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const chrome={launchOptions:{args:SOFT},...(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{})};
const PORT=8770;
module.exports=defineConfig({
  testDir:__dirname,
  timeout:150000,
  // on GitHub the whole run stops in time for the report to be written before the job's own limit
  globalTimeout:process.env.CI?30*60*1000:0,
  expect:{timeout:20000},
  fullyParallel:true,
  workers:process.env.CI?2:3,
  retries:process.env.CI?1:0,
  reporter:process.env.CI?[['github'],['list']]:[['list']],
  use:{baseURL:`http://127.0.0.1:${PORT}`,trace:'off',video:'off',screenshot:'only-on-failure',actionTimeout:30000},
  webServer:{command:`node serve.js ${PORT}`,url:`http://127.0.0.1:${PORT}/index.html`,reuseExistingServer:!process.env.CI,cwd:__dirname},
  projects:[
    {name:'chromium',use:{...devices['Desktop Chrome'],...chrome}},
    {name:'firefox',use:{...devices['Desktop Firefox'],launchOptions:{firefoxUserPrefs:{'webgl.force-enabled':true}}}},
    {name:'webkit',use:{...devices['Desktop Safari']}},
    {name:'laptop-small',use:{...devices['Desktop Chrome'],...chrome,viewport:{width:1024,height:640}}},
    {name:'iphone',use:{...devices['iPhone 14']}},
    {name:'iphone-landscape',use:{...devices['iPhone 14 landscape']}},
    {name:'ipad',use:{...devices['iPad (gen 7)']}},
    {name:'android',use:{...devices['Pixel 7'],...chrome}},
    {name:'android-tablet',use:{...devices['Galaxy Tab S4'],...chrome}},
  ],
});
