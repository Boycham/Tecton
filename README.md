# TecTon

Website for TecTon's sensor seeds: Cicada for soil and sand, and Onyx for collapsed buildings. They help rescue teams find people trapped underground.

The design comes from the team's Figma Make file "Prepare Import Setup" (Dec 3 2026).

## Files
- `index.html`: single-page site; the Cicada and Onyx tiles open one full-width details band at a time. Each band has a photo-style scene and a 3D model you can turn, move and zoom ("Below ground" for Cicada, "Inside the pile" for Onyx).
- `site.css`, `site.js`: shared styles, the scroll-driven hero, the details bands and the ASCII world map behind the team intro. No build step; fonts load from Google Fonts.
- `scene3d.js`: the two 3D models. It loads only when a 3D tab is opened, together with `vendor/three-kit.js` (the parts of three.js r187 the scenes use, bundled into one file so nothing comes from another site).
- `models/`: `cicada.glb` and `onyx.glb` are the outside surfaces of the team's CAD at true size; `pile.json` is the rubble pile for the Onyx scene, settled by a rigid-body simulation so that every piece rests on something.
- `tools/3d/`: the scripts that make those files (see below).
- `img/`: Blender renders of the team's CAD. `scene-below-ground-*` and `scene-inside-pile-*` are pictures of the 3D models, shown while they load and in browsers without WebGL. Two use-case scenes (`scene-trench-*`, `scene-quake-*`) are AI-generated photo-style backgrounds with the rendered CAD seeds composited in at true scale; the page labels them as illustrations.

## Run it
Serve the folder and open it, for example `python3 -m http.server 8765` then `http://127.0.0.1:8765/`. Opening `index.html` straight from disk still works for everything except the two 3D tabs: browsers do not load script modules from `file:` pages, so those tabs show their picture instead.

## The 3D scenes
- Everything is at true scale and in metres. Cicada stands with its spike in the soil and its foot on the surface; Onyx pucks rest on their points on the fallen slabs.
- Drag turns the model, right-drag or two fingers move it, and the wheel zooms once the model has been clicked (so the page still scrolls past it). The +, - and reset buttons and the keyboard (arrows, Shift+arrows, + and -, 0) do the same. Labels are ordinary buttons placed over the canvas; each one flies the camera to a close-up and shows its note.
- To rebuild the pieces, from `tools/3d/`:
  - `python3 export_seeds.py <cad folder> <out folder>` writes the two seed models from the CadQuery CAD (then `gltf-transform weld` and `quantize`, as the file's header says).
  - `node bake_pile.mjs ../../models/pile.json 7` settles the rubble pile (Rapier) and reports how each slab and puck came to rest.
  - `./build-kit.sh` rebuilds `vendor/three-kit.js`. If `scene3d.js` starts using another three.js class, add it to `kit-entry.js` first.
  - `python3 build_figures.py ../../index.html` rewrites the two 3D figures (labels, notes, alt text) in the page.
  - `node poster.js cicada out.png` saves the loading picture; `node check3d.js` checks turning, zooming, keys, labels and the no-WebGL fallback in a real browser.
- Wheel zoom needs a click on the model first; on touch screens an up-down swipe on the model scrolls the page, so start a turn sideways.

## Keeping the 3D smooth
- One drawing loop. Every request for a frame goes through `kick()` in `scene3d.js`, which books a frame only when none is booked. (The first version booked two per frame while the model glided to a stop, so the loops multiplied and the model was drawn dozens of times per screen refresh. `tools/3d/loopcheck.js` and a test now fail if a refresh ever gets more than one draw.)
- The model is drawn with fewer pixels while it moves and at full sharpness once it rests. The start-up measures how long a frame takes on this device and sets both budgets from that, and the loop lowers them again if frames still come late. Screens with dense pixels skip multisample smoothing, which they do not need.
- Labels, number badges and their leader lines are moved with `transform` only, so the browser never recalculates layout during a drag. Whether a label is hidden behind the model is checked for two labels per frame against a coarse copy of the ground, and for all of them once the model rests.
- `node tools/3d/perf.js cicada` prints frame gaps and budgets; add `GL=hw HEADED=1` on a machine with a graphics card to measure the real thing.

## Tests
`tests/` holds a Playwright suite: the page itself (loads without errors, every file answers, tiles, tabs, the down arrow, no contact details in the source) and both 3D scenes (mouse, wheel, keys, buttons, one and two fingers, every label, tab away and back, reduced motion, no WebGL).
- Run it: `cd tests && npm install && npx playwright install && npm test`. One browser: `npm test -- --project=webkit`.
- Projects: `chromium`, `firefox`, `webkit` (the Safari engine), `laptop-small`, `iphone`, `iphone-landscape`, `ipad`, `android`, `android-tablet`. The phone and tablet projects are Playwright's emulations (screen size, touch, user agent), not real devices.
- `.github/workflows/tests.yml` runs all of them on every pull request: Chromium and the Android sizes on Linux, WebKit and the iPhone and iPad sizes on macOS, Firefox on Windows and on Linux with a virtual screen (headless Firefox will not start WebGL on GitHub's Linux machines, and on the macOS ones it draws too slowly to load the model). `NEED_GL=1` there makes a browser without WebGL fail instead of skipping the 3D tests.
- The tests start their own server (`tests/serve.js`), which removes `upgrade-insecure-requests` from the page's policy. Without that, Safari turns every request on a plain `http://` preview into `https://` and loads nothing. If you preview in Safari with `python3 -m http.server`, use `node tests/serve.js 8770` instead.

## Hosting
GitHub Pages from `main` (root), custom domain `tecton.systems` (see `CNAME`). `.nojekyll` makes Pages serve the files as they are.

## Content rules
- Keep the site at overview level: no specifications, performance figures, prices, or progress claims.
- Do not show app screens; there is no app.
- Keep all use cases focused on civilian rescue.
- Contact: the team email and phone number. They are never written in plain text in this repo (see below).

## Contact details and scraping
- The email address and phone number are not in `index.html`. Once shown, each carries random hidden decoy characters (`.gx` ghost spans, hidden by CSS) so scraped page text gives a wrong address and number, and the `mailto:`/`tel:` link is set only for the moment of a real click. `site.js` keeps them XOR-encoded (the `C` object near the end) and fills in every `data-c` link only for a real visitor: after a trusted click, key press, touch, scroll-wheel turn or focus change, or once the contact area scrolls into view, and never when the browser reports automation (`navigator.webdriver`).
- To change them, encode the new values and replace the arrays in `C` (`u` = part before the @, `h` = domain, `t` = 10-digit US number):
  `python3 -c "K=[0x5a,0x13,0x2c,0x71];print([ord(c)^K[i%4] for i,c in enumerate('NEW_VALUE')])"`
- `robots.txt` lets search engines and AI search tools in and asks AI-training crawlers to stay out. It is a request that polite crawlers honour, not a lock.
- `index.html` carries a Content Security Policy and referrer policy as meta tags, because GitHub Pages cannot send real response headers.
