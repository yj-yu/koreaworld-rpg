"""Nam June Paik Art Center, Yongin.

Run build-bespoke.mjs yongin-nam-june-paik-art-center. Metres, +X east,
Blender +Y north toward the road. The plan follows satellite pictures: a bar
with a gently waved north side whose south side swells into a round lobe, like
a grand piano, under one white roof with plant at its west end. Dark
reflective and printed glass hangs in several layers in front of the walls.
Height, pane module, print pattern and entrance are estimates.
"""
from math import hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/yongin-nam-june-paik-art-center.glb'
BASE, TOP = -4, 14.2
EAST, SOUTHWEST = (36.4, 3.9), (-38.3, 8.3)
NORTH = [EAST, (25, 6.9), (13.3, 10), (3.3, 12.6), (-6.7, 13.9), (-15, 15.4), (-25, 18.4), (-35.2, 21.1)]
SWELL = [(-25, 5.4), (-14.2, 2.5), (-7.5, .8), (-3.3, -2.1), (-.4, -6.7), (.8, -13.3), (2.1, -21.7), (4.6, -26.7),
         (8.3, -29.4), (13.3, -30.4), (19.2, -29.2), (25, -25.4), (29.6, -19.6), (32.1, -12.5), (34.2, -4.2), EAST]
INK = ['26343a', '2b3b41', '30424a', '29383d', '35484f', '2c3d45']
EDGE, STEEL = '5d7472', '8b9393'
TIERS = [(.55, 4.75), (4.85, 9.35), (9.45, TOP)]
ENTRY = (-17, -4)
rng = Random(1932)


def spline(points, per=6):
    out = []
    ends = [points[0]]+points+[points[-1]]
    for a, b, c, d in zip(ends, ends[1:], ends[2:], ends[3:]):
        for i in range(per):
            t = i/per
            out.append(tuple(.5*(2*q+(r-p)*t+(2*p-5*q+4*r-s)*t*t+(3*q-p-3*r+s)*t**3)
                             for p, q, r, s in zip(a, b, c, d)))
    return out+[points[-1]]


def walk(line, step):
    """Even stations along a polyline, so every pane has the same width."""
    run = [0]
    for a, b in zip(line, line[1:]):
        run.append(run[-1]+hypot(b[0]-a[0], b[1]-a[1]))
    n, k, out = round(run[-1]/step), 0, []
    for i in range(n+1):
        s = run[-1]*i/n
        while k < len(line)-2 and run[k+1] < s:
            k += 1
        t = (s-run[k])/(run[k+1]-run[k])
        out.append(tuple(a+(b-a)*t for a, b in zip(line[k], line[k+1])))
    return out


def plan():
    north, swell = spline(NORTH), spline(SWELL)
    return (walk(north, 1.9)[:-1] + walk([NORTH[-1], SOUTHWEST], 1.9)[:-1]
            + walk([SOUTHWEST]+swell, 1.9)[:-1])


def entry(bay):
    x, y = bay.at(bay.width/2, 0)[:2]
    return ENTRY[0] < x < ENTRY[1] and y > 11


def skin(shape):
    """Inner wall, then panes at three distances with a printed line matrix."""
    count = len(shape)
    for i, bay in enumerate(bays(shape)):
        w = bay.width
        bay.panel(frame, '74756f', 0, w, BASE, .55)
        for t, (lo, hi) in enumerate(TIERS):
            if t == 0 and entry(bay):
                continue
            wave = sin(2*pi*i/count*5+t*1.7)+.55*sin(2*pi*i/count*13+t)
            # Rooms behind the glass glow through the thin layer only.
            thin = wave < -.35
            lit = thin and rng.random() < .62
            bay.panel(lamp if lit else glass, '3c4c51' if lit else '1f2a2e', 0, w, lo-.1, hi+.05)
            layers = 1 if thin else 2 if wave < .7 else 3
            depth = .2
            for k in range(layers):
                cut = rng.uniform(0, .55)*(hi-lo) if k else 0
                a, b = (lo+cut, hi) if rng.random() < .5 else (lo, hi-cut)
                if k == 0 and lit:
                    # Clear strip between two printed strips.
                    a, b = lo, lo+(hi-lo)*.38
                c = rng.choice(INK)
                top = '40545b' if k else '536a73'
                bay.panel(glass, [c, c, top, top], .04, w-.08, a, b, depth)
                for u in (.04, w-.04):
                    p, q = bay.at(u, 0, 0)[:2], bay.at(u, 0, depth)[:2]
                    pair = (p, q) if u < 1 else (q, p)
                    frame.wall(*pair, a, b, EDGE, EDGE)
                m = 5 if (i+t+k) % 3 else 9
                if (i*7+t*3+k) % 5 < 3:
                    # Ceramic print, denser toward the ground.
                    for j in range(m):
                        z = a+.18+(b-a-.4)*(j/m)**1.35
                        bay.panel(frame, ['8d9c99', '7d8c8a', '6b7a78'][k], .12, w-.24, z, z+.05, depth+.012)
                depth += .28
        bay.panel(frame, STEEL, 0, w, 4.75, 4.85, .24)
        bay.panel(frame, STEEL, 0, w, 9.35, 9.45, .24)
        # Fine steel hangers hold the outer panes at each joint.
        if i % 2 == 0:
            bay.ledge(frame, '4b5657', -.03, .06, .55, TOP+.1, .3)
        bay.ledge(frame, '39474a', 0, w, TOP, TOP+.55, .95 if not entry(bay) else 1.1)


def entrance(shape):
    faces = [b for b in bays(shape) if entry(b)]
    first, last = faces[0], faces[-1]
    end = last.at(last.width, 0)[:2]
    bay = Bay(first.at(0, 0)[:2], end)
    w = bay.width
    # Recessed doors, side walls and a dark ceiling.
    n = 8
    for i in range(n):
        u = i*w/n
        bay.panel(lamp if i % 4 != 0 else glass, ['7f8c86']*2+['4c5a58']*2, u+.06, w/n-.12, .12, 3.2, -2.6)
        bay.panel(lamp, 'a39c88', u+.06, w/n-.12, 3.3, 4.6, -2.6)
        bay.panel(frame, '2c3233', u-.06, .12, .1, 4.75, -2.55)
        bay.panel(frame, 'b9beba', u+w/n-.32, .07, .9, 2.1, -2.5)
    bay.panel(frame, '2c3233', 0, w, 3.2, 3.3, -2.55)
    for u, flip in ((0, 0), (w, 1)):
        p, q = bay.at(u, 0, -2.6)[:2], bay.at(u, 0, 0)[:2]
        frame.wall(*((q, p) if flip else (p, q))[::-1], .1, 4.75, '596363', '3c4647')
    floor = [bay.at(0, .12, 3.4), bay.at(w, .12, 3.4), bay.at(w, .12, -2.6), bay.at(0, .12, -2.6)]
    frame.face('a3a29c', floor)
    frame.face('454d4e', [(*p[:2], 4.75) for p in
                         (bay.at(0, 0, -2.6), bay.at(w, 0, -2.6), bay.at(w, 0, 0), bay.at(0, 0, 0))])
    for k in range(3):
        bay.ledge(frame, ['a3a29c', '93928d'][k % 2], -.5*k, w+k, BASE, .1-.14*k, 3.4+.45*k)
    # Glass canopy on slim steel blades.
    bay.ledge(glass, '4a6163', -.8, w+1.6, 4.35, 4.47, 3.2)
    bay.ledge(frame, STEEL, -.8, w+1.6, 4.47, 4.6, 3.3)
    for i in range(5):
        bay.ledge(frame, STEEL, i*(w-.12)/4, .12, 4.02, 4.35, 3.1)
    for u in (.4, w-.55):
        bay.ledge(frame, '535c5c', u, .15, BASE, 4.05, 3)
        bay.ledge(lamp, 'e2d8bd', u-.05, .25, 3.7, 4, 3.05)
    for i in range(6):
        x, y, _ = bay.at((i+.5)*w/6, 0, 1.5)
        lamp.box('e6dcc4', x, y, .22, .22, 4.3, 4.36)


def roof(shape):
    frame.face('cfd2ce', [(*p, TOP+.1) for p in shape])
    for bay in bays(shape):
        bay.panel(frame, '39474a', 0, bay.width, TOP+.1, TOP+.55, -.35)
        a, b = bay.at(0, 0, -.35)[:2], bay.at(bay.width, 0, -.35)[:2]
        frame.wall(b, a, TOP+.1, TOP+.55, '4b5455', '586262')
        frame.face('4e5b5c', [bay.at(0, TOP+.55), bay.at(bay.width, TOP+.55), (*b, TOP+.55), (*a, TOP+.55)])
    # Plant on a low frame at the west end, then a few vents and hatches.
    ux, uy = .966, -.258

    def unit(c, x, y, w, d, lo, hi):
        pts = [(x+ux*s*w/2-uy*t*d/2, y+uy*s*w/2+ux*t*d/2) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        solid(frame, c, pts, TOP+lo, TOP+hi)
    unit('8a9190', -26, 14.4, 8.6, 6.4, .3, .42)
    for x, y, w, d, h, c in ((-26.4, 16.6, 2.4, 1.8, 2, 'b6bbb9'), (-23.4, 15.2, 1.3, 3, 1.7, '9aa1a1'), (-28.8, 13.6, 1.6, 2.2, 1.6, 'a9afad'),
                             (-26.6, 13, 2, 1.4, 1.3, 'c1c5c2'), (-31.2, 10.6, 2.6, 1.4, 1.2, '868d8d'), (-24.6, 17.6, 4.2, .5, 1.2, '8f9797'),
                             (-12, 9.2, 1.6, 1, 1.1, '7b8283'), (6.3, 6.4, .9, 1.5, 1.2, '7f8686'), (25.4, 1.2, .7, 3, .9, '868d8d'),
                             (25.6, -1.6, 1.3, 1.1, 1, 'd9dad6'), (16.4, -.6, 1.4, 1.2, .8, 'e0e1dd'), (11.6, -16.2, 1.5, 1, .8, 'e0e1dd'),
                             (20, -18, 1.2, .8, .7, '8d9493'), (24.6, -20.6, .9, .9, .7, '8d9493')):
        unit(c, x, y, w, d, .1, h)
        unit('5f6869', x, y, w*.7, d*.7, h, h+.12)
    for i in range(6):
        unit('6f7777', -30+i*1.7, 14.6-i*.45, .14, .14, .1, 1.5)
    unit('a9ada9', -18.6, 11.8, 7, .3, .1, .4)
    # Welded seams of the white membrane.
    for i in range(24):
        x = -34+i*3
        edge = [p for p in zip(shape, shape[1:]+shape[:1])]
        ys = []
        for a, b in edge:
            if (a[0] < x) != (b[0] < x):
                ys.append(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))
        if len(ys) == 2:
            lo, hi = min(ys)+.5, max(ys)-.5
            frame.face('bcc0bc', [(x, lo, TOP+.115), (x+.07, lo, TOP+.115), (x+.07, hi, TOP+.115), (x, hi, TOP+.115)])


def build():
    global glass, frame, lamp
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass = Finish('Dark layered glass', .16, .35)
    frame = Finish('Print, steel and concrete', .62, .1)
    lamp = Finish('Gallery window glow', .3, .1, (.6, .53, .38))
    shape = plan()
    skin(shape)
    entrance(shape)
    roof(shape)
    for finish in (glass, frame, lamp):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
