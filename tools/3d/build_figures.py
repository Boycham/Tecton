"""Writes the two 3D scene figures into index.html (Cicada "Below ground", Onyx "Inside the pile").
The label texts and notes live here; where each label sits in the model is set in scene3d.js (the `spots` lists, same order).
Re-runnable: it replaces whatever figure currently has the ids fig-cic-a / fig-onx.

Run:  python build_figures.py /path/to/index.html
"""
import re, sys, html

PATH = sys.argv[1]
ARROW_L = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M8.5 3 4.5 7l4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
ARROW_R = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M5.5 3l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
INFO = ('<div class="scene-info" tabindex="-1" aria-label="About this part of the model"><div class="si-body" aria-live="polite" aria-atomic="true"><h4 class="si-t"></h4><p class="si-p"></p></div>'
        '<div class="si-nav"><button type="button" class="si-step" data-step="-1" aria-label="Previous label">' + ARROW_L + '</button>'
        '<button type="button" class="si-step" data-step="1" aria-label="Next label">' + ARROW_R + '</button><button type="button" class="si-back">Full view</button></div></div>')
ICON = lambda d: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="%s" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' % d
TOOLS = ('<div class="scene-tools" role="group" aria-label="View">'
         '<button type="button" data-act="in" aria-label="Zoom in">' + ICON('M8 3.5v9M3.5 8h9') + '</button>'
         '<button type="button" data-act="out" aria-label="Zoom out">' + ICON('M3.5 8h9') + '</button>'
         '<button type="button" data-act="home" aria-label="Reset the view">' + ICON('M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10') + '</button></div>')
KEYS = ' Use the arrow keys to turn it, plus and minus to zoom, Shift with the arrow keys to move it, and 0 to reset the view.'

SCENES = {
 'cic': dict(fig='fig-cic-a', tab='tab-cic-a', kind='cicada', img='scene-below-ground',
   note='3D model · everything at true scale',
   alt='3D model of a block of ground cut open through a collapsed trench. One wall has slipped in and filled the trench with loose soil. '
       'At the bottom a worker sits in a small space under a fallen shoring panel and knocks on a drain pipe. Rings of vibration spread through the soil layers '
       'to five small Cicada seeds standing on the surface, numbered in the order they feel it. An orange outline on the loose soil marks the likely area to dig, '
       'and a rescuer stands well back from the edge.',
   spots=[
    ('Likely area: dig here first', 'hot strong', 'A', 'The seeds nearest the tapping hear it first, and the ones further away hear it a moment later. From that order they mark a patch of ground where the tapping most likely comes from. It is an area, not an exact spot, so crews start digging here and narrow it down as they go.'),
    ('Trapped worker taps', '', 'B', 'A voice does not carry far through soil, so someone buried may not be heard from the surface. Knocking on a pipe, a tool or the trench wall does carry, as vibration through the ground. That knocking is what the seeds listen for.'),
    ('Air pocket', 'minor', '', 'A collapse does not always fill a trench completely. Here a shoring panel has fallen across the pipe and the soil has bridged over it, leaving a small space where a person can still breathe. That is why a fast dig in the right place matters so much.'),
    ('Collapsed trench, loose soil', 'minor', '', 'When a trench wall gives way, the soil that falls in is loose, and more can follow. Rescuers cannot safely stand in it or probe it straight away. Listening from the surface gives them a place to start without stepping in.'),
    ('Cicada seeds', '', 'C', 'Each Cicada is dropped by drone or set by hand. Four fins keep it upright, the steel spike drives into the ground and the round foot stops it at the surface, so it sits firmly in the soil with its antenna in the air. The numbers show the order in which the seeds hear a tap. The seeds are shown at their real size.'),
    ('Topsoil', 'minor', '', 'The loose top layer. Cicada\'s spike pushes into it and the foot rests on it, which holds the seed still enough to feel faint movement.'),
    ('Sand', 'minor', '', 'A looser layer underneath. Vibration moves through it differently than through the layers above and below, so a tap changes speed and direction as it crosses from one to the next.'),
    ('Damp clay', 'minor', '', 'A denser, wetter layer. Real ground is a stack of layers like these, and nobody knows the exact stack before they arrive. That is one reason the seeds mark a likely area and not a single point.'),
   ]),
 'onx': dict(fig='fig-onx', tab='tab-onx-a', kind='onyx', img='scene-inside-pile',
   note='3D model · everything at true scale',
   alt='3D model of a small concrete building that has collapsed. Its floors lie tilted on top of each other over broken columns, bricks and rubble. '
       'A person lies in a gap under the lowest floor and knocks on the concrete above. The vibration spreads along the slabs to orange Onyx pucks resting on the pile, '
       'numbered in the order they feel it. An orange outline marks the section most likely to hold someone.',
   spots=[
    ('Most likely section: search here first', 'hot strong', 'A', 'The pucks that pick up the knocking soonest point to one part of the pile. It is a section of the building, not an exact spot, so search teams and dogs start there and work outward.'),
    ('Onyx pucks', '', 'B', 'A spike cannot get into concrete, so Onyx is a low, round puck with steel points on both faces. It sits firmly on sloped or broken rubble whichever side lands down, which means a drone can place it and nobody has to climb the pile. The pucks are shown at their real size, resting where they came down.'),
    ('Person in a void', '', 'C', 'Fallen floors often leave gaps between them. Someone in a gap may not be able to shout through the debris, but knocking on concrete or pipe carries a long way.'),
    ('Pancaked floors', 'minor', '', 'Floors that have dropped onto each other. Solid slabs carry knocking well, which helps the pucks hear it. They also spread it out, which is why the pucks point to a section and not to one place.'),
   ]),
}

def figure(s):
    e = html.escape
    cl = ''.join('<button type="button" class="cl %s" data-spot="%d">%s</button>' % (c, i, e(t)) for i, (t, c, m, n) in enumerate(s['spots']))
    mk = ''.join('<button type="button" class="mk%s" data-spot="%d" aria-label="%s">%s</button>' % (' hot' if 'hot' in c else '', i, e(t), m)
                 for i, (t, c, m, n) in enumerate(s['spots']) if m)
    key = ''.join('<li><button type="button" data-spot="%d">%s<span>%s</span></button><p>%s</p></li>' % (
        i, ('<i class="mk%s" aria-hidden="true">%s</i>' % (' hot' if 'hot' in c else '', m)) if m else '', e(t), e(n, quote=False)) for i, (t, c, m, n) in enumerate(s['spots']))
    return ('<figure class="scene scene-3d" id="%(fig)s" role="tabpanel" aria-labelledby="%(tab)s" data-scene3d="%(kind)s" hidden>\n'
            '                <div class="scene-media">\n'
            '                  <img class="scene-poster" src="img/%(img)s-1600.webp" srcset="img/%(img)s-960.webp 960w, img/%(img)s-1600.webp 1600w" sizes="(max-width:760px) 100vw, 92vw" width="1600" height="1000" alt="%(alt)s" loading="lazy" decoding="async">\n'
            '                  <canvas class="scene-cv" tabindex="0" role="application" aria-label="%(alt)s%(keys)s"></canvas>\n'
            '                  <svg class="scene-lines" aria-hidden="true"></svg>\n'
            '                  %(cl)s\n'
            '                  %(mk)s\n'
            '                  %(tools)s\n'
            '                  <p class="scene-tip" role="status"></p>\n'
            '                  <span class="scene-note">%(note)s</span>\n'
            '                </div>\n'
            '                %(info)s\n'
            '                <ol class="scene-key">%(key)s</ol>\n'
            '              </figure>') % dict(s, alt=e(s['alt']), keys=e(KEYS), cl=cl, mk=mk, key=key, info=INFO, tools=TOOLS)

src = open(PATH, encoding='utf-8').read()
for s in SCENES.values():
    pat = re.compile(r'<figure class="scene[^"]*" id="%s".*?</figure>' % re.escape(s['fig']), re.S)
    assert pat.search(src), s['fig']
    src = pat.sub(lambda m: figure(s), src, count=1)
open(PATH, 'w', encoding='utf-8').write(src)
print('ok')
