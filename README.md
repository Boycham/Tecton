# TecTon

Website for TecTon's sensor seeds: Cicada for soil and sand, and Onyx for collapsed buildings. They help rescue teams find people trapped underground.

The design comes from the team's Figma Make file "Prepare Import Setup" (Dec 3 2026).

## Files
- `index.html`: single-page site; the Cicada and Onyx tiles open one full-width details band at a time (Trench Watch sits inside Cicada).
- `site.css`, `site.js`: shared styles, the scroll-driven hero, the details bands and the ASCII world map behind the team intro. No build step; fonts load from Google Fonts.
- `img/`: Blender renders of the team's CAD. Two use-case scenes (`scene-trench-*`, `scene-quake-*`) are AI-generated photo-style backgrounds with the rendered CAD seeds composited in at true scale; the page labels them as illustrations.

## Run it
Open `index.html` in a browser.

## Hosting
GitHub Pages from `main` (root), custom domain `tecton.systems` (see `CNAME`). `.nojekyll` makes Pages serve the files as they are.

## Content rules
- Keep the site at overview level: no specifications, performance figures, prices, or progress claims.
- Do not show app screens; there is no app.
- Keep all use cases focused on civilian rescue.
- Contact: team@tecton.systems, (510) 878-5395.
