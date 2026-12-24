"""N Seoul Tower. One mesh, one material, night light in the emissive map.

python scripts/blender/gen_hero_namsan_tower.py [out.glb]   (Blender 4.2+ as a module)

Published: concrete body 135.7 m, steel mast 101 m, 236.7 m in all, shaft about 10 m and
the widest storey under 30 m (en.wikipedia.org N Seoul Tower, great-towers.com).
Plan: OpenStreetMap ways 370286009 (shaft), 1214950322 and 1214950323 (observation drums),
304260841 (base drum), 1214950316 (plaza building), ODbL.
Storey heights, relay decks, mast platforms, window bays and the base facade are estimates.
Entrance and stair references, for visual comparison only. The photo dates and poses are unknown.
https://japanese.visitseoul.net/attractions/namsan-seoul-tower-jp/JPP000036
https://escapadecoree.fr/seoul/parcs-de-seoul/parc-namsan/
https://seoulshopper.com/blogs/attraction/namsan-mountain-park-feat-n-seoul-tower-at-night
The two stair profiles follow the game terrain and are estimates. Use --update-site to refresh
the corresponding collision bounds and walking surfaces in the landmark metadata.
After export run node scripts/watermark-assets.mjs --register public/models/heroes/namsan-tower.glb
Night: the blue shaft light that marks a clean air day, levels estimated.
"""
import math
import sys
from pathlib import Path

import numpy as np
from shapely import constrained_delaunay_triangles
from shapely.geometry import Polygon, box
from shapely.geometry.polygon import orient

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hero_pbr import ROOT, Atlas, Model, export, noise, rgb
import namsan_plaza as plaza
from namsan_plaza import PLAN, ROOF

CX, CZ = 2., .3

SHAFT = (15., 101.)
TAU = math.tau
rng = np.random.default_rng(2367)


def plaster(r, tone, rough=.8, grain=.02, stain=.1, run=8):
    r.fill(tone, rough)
    h, w = r.color.shape[:2]
    r.shade(1+stain*(noise(rng, h, w, 80)-.5)+stain*(noise(rng, h, w, 22, 3, (run, 1))-.5)
            + grain*rng.normal(0, 1, (h, w)).astype(np.float32))
    return r


def groove(r, axis, pitch, depth=.012, dark=.75, width=.02):
    q = (r.X if axis == 'x' else r.Y) % pitch
    px = r.px if axis == 'x' else r.py
    line = np.minimum(q, pitch-q) < max(width/2, .5/px)
    r.color[line] *= dark
    r.height[line] -= depth


def paint():
    a = Atlas(1024, 1024, 4)
    # Painted concrete shaft, half the way round, one lift every 3 m.
    r = plaster(a.region('shaft', 0, 0, 232, 1024, (15.4, SHAFT[1]-SHAFT[0])), '#d9d8d2', .82, .012, .15, 14)
    for i in range(29):
        r.shade(np.where((r.Y//3).astype(int) == i, 1+rng.normal(0, .02), 1))
    groove(r, 'y', 3., .012, .84, .05)
    groove(r, 'x', 15.4/8, .02, .86, .08)
    for x, y in [(1, 21), (1, 48), (5, 66), (5, 84)]:      # small service windows
        r.paint(x*1.925+.7, y, x*1.925+1.25, y+1.3, '#2a3034', -.06, .3, 0)
    up, down = np.exp(-r.Y/34), np.exp(-(r.size[1]-r.Y)/16)
    r.light(.34+.75*up+.45*down, '#2f7dff')
    # Flared head under the observation drum, ribbed cladding.
    r = plaster(a.region('cone', 232, 0, 256, 128, (20., 13.)), '#dddcd7', .6, .01, .08)
    groove(r, 'x', 1.25, .05, .66, .12)
    groove(r, 'y', 3.3, .02, .8, .05)
    r.shade(.72+.28*np.exp(-r.Y/6))
    r.light(.75+.25*np.exp(-r.Y/4), '#3d8bff')
    # Window ring: eight bays, tilted panes, dim ceiling lights and people sized clutter.
    r = a.region('glass', 488, 0, 536, 100, (20.8, 3.5)).fill('#2b3a42', .08)
    k = r.Y/3.5
    r.color[:] = rgb('#1d282e')+(rgb('#7f9ba7')-rgb('#1d282e'))*(k[..., None]**1.2)*.8
    low = noise(rng, *r.X.shape, 40, 3, (9, .12))
    r.color[:] = np.where(((k < .16+.26*low) & (k < .34))[..., None], rgb('#20221f'), r.color)
    lamp = .44+.26*k**2
    r.glow[:] = rgb('#ffe6c2')*np.where((k < .16+.26*low) & (k < .34), .26, lamp)[..., None]
    for i in range(16):
        r.shade(np.where((r.X//1.3).astype(int) == i, 1+rng.normal(0, .06), 1))
    for x in np.arange(0, 20.81, 1.3):
        r.paint(max(x-.05, 0), 0, x+.05, 3.5, '#565e61', .04, .4, .5, '#0a0d10')
    for y0, y1 in [(0, .10), (.98, 1.06), (3.4, 3.5)]:
        r.paint(0, y0, 20.8, y1, '#565e61', .03, .4, .5, '#0a0d10')
    # White enamel fascia with a joint in every bay and a drip line under it.
    r = plaster(a.region('fascia', 488, 100, 536, 40, (20.8, 1.2)), '#e3e3df', .42, .008, .09, 4)
    groove(r, 'x', 2.6, .012, .62, .05)
    r.shade(1-.22*np.exp(-r.Y/.10))
    r.light(.26+.55*np.exp(-r.Y/.35), '#8fc0ff')
    # Ribs and pale steelwork, then grey steel, red and white mast paint.
    for name, x, tone, rough, metal, amount in [('rib', 232, '#e4e4e0', .45, 0, .34), ('steel', 296, '#8f989c', .5, .35, .10),
                                                ('red', 360, '#bd3022', .55, 0, .5), ('white', 424, '#e2e1dc', .55, 0, .40)]:
        r = plaster(a.region(name, x, 128, 64, 64, (2, 2)), tone, rough, .012, .16, 5)
        r.metal[:] = metal
        r.light(np.full(r.X.shape, amount), '#cfe0ff' if name != 'rib' else '#7fb4ff')
    # Louvred plant room under the mast and the undersides.
    r = plaster(a.region('louvre', 488, 140, 256, 52, (8, 1.6)), '#a9afb0', .5)
    q = (r.Y % .16)/.16
    r.shade(.55+.5*q)
    r.height[:] = .03*q
    groove(r, 'x', 2., .03, .5, .08)
    r.light(np.full(r.X.shape, .10), '#9cc4ff')
    r = plaster(a.region('soffit', 744, 140, 128, 52, (5, 2)), '#a3a6a5', .8)
    groove(r, 'x', 1.25, .01, .7, .04)
    r.light(np.full(r.X.shape, .45), '#4d95ff')
    # Lamps: warm strip, red beacon.
    a.region('lamp', 872, 140, 48, 48, (1, 1)).fill('#e9e2d2', .5).glow[:] = rgb('#cfe6ff')
    a.region('beacon', 920, 140, 48, 48, (1, 1)).fill('#a3241b', .3).glow[:] = rgb('#ff3a22')
    r = a.region('dark', 968, 140, 52, 48, (1, 1)).fill('#2b3032', .7)

    # Plaza building: two glazed storeys over a stone one, 5.6 m bays.
    r = plaster(a.region('facade', 232, 192, 792, 300, (28., ROOF)), '#bdb6a8', .75, .02, .10, 5)
    groove(r, 'y', .6, .008, .82, .015)
    groove(r, 'x', 1.4, .008, .82, .015)
    # Ground floor openings, then two ribbon storeys set between pale slab edges.
    openings = [(i*5.6+x0, .35, i*5.6+x1, 2.9, 3) for i in range(5) for x0, x1 in [(1.4, 4.2)]]
    openings += [(i*5.6, y, i*5.6+5.6, y+2.75, 4) for i in range(5) for y in (4.15, 7.75)]
    for x0, y0, x1, y1, n in openings:
        cut = r.rect(x0, y0, x1, y1)
        t = (r.Y[cut]-y0)/(y1-y0)
        pane = np.clip(((r.X[cut]-x0)/(x1-x0)*n).astype(int), 0, n-1)
        tone = 1+rng.normal(0, .09, n)[pane]
        r.color[cut] = (rgb('#243036')+(rgb('#7b929c')-rgb('#243036'))*(t[..., None]**1.4)*.7)*tone[..., None]
        r.rough[cut], r.height[cut] = .09, -.10
        on = rng.random() < .7
        r.glow[cut] = rgb('#ffd9a0')*((.34+.34*t)*np.where(tone > .97, 1, .7))[..., None] if on else rgb('#0b0f13')
        for q in np.linspace(x0, x1, n+1):
            r.paint(max(q-.045, 0), y0, min(q+.045, 28), y1, '#a9b0b1', .02, .4, .4, '#16181a')
        r.paint(x0, y0+.80, x1, y0+.88, '#a9b0b1', 0, .4, .4, '#16181a')
        r.color[r.rect(x0, y1-.22, x1, y1)] *= .5
    for y in (3.55, 6.9, 10.5):
        r.paint(0, y, 28, y+.42, '#d9d7d0', .12, .6, 0)
        r.color[r.rect(0, y-.14, 28, y)] *= .55
    r.shade(1-.22*np.exp(-r.Y/.5))
    wall = r.glow.sum(-1) == 0
    r.glow[wall] = (np.clip(r.color, 0, 1)*rgb('#ffe9cf')*.30)[wall]
    # Retaining wall on the slope: coursed granite blocks.
    r = plaster(a.region('stone', 232, 492, 400, 266, (12., 8.)), '#a09a8d', .88, .035, .16, 4)
    for j in range(16):
        x = -(j % 2)*.45
        while x < 12:
            w = rng.uniform(.75, 1.15)
            cut = r.rect(max(x, 0), j*.5, min(x+w, 12), j*.5+.5)
            r.color[cut] *= 1+rng.normal(0, .06)
            r.color[r.rect(max(x, 0), j*.5, max(x, 0)+.03, j*.5+.5)] *= .6
            r.height[r.rect(max(x, 0), j*.5, max(x, 0)+.03, j*.5+.5)] = -.02
            x += w
        r.color[r.rect(0, j*.5, 12, j*.5+.03)] *= .6
        r.height[r.rect(0, j*.5, 12, j*.5+.03)] = -.02
    r.light(np.full(r.X.shape, .05), '#ffe9cf')
    # Roof terrace: decking boards beside pavers.
    r = plaster(a.region('deck', 632, 492, 388, 388, (12., 12.)), '#a5a096', .85, .03, .16, 1)
    for i in range(20):
        for j in range(20):
            r.color[r.rect(i*.6, j*.6, i*.6+.6, j*.6+.6)] *= 1+rng.normal(0, .035)
    groove(r, 'x', .6, .006, .74, .02)
    groove(r, 'y', .6, .006, .74, .02)
    r.light(np.full(r.X.shape, .10), '#dfe8ff')
    # Glass balustrade seen from outside: rail, posts, pale panes.
    r = a.region('rail', 232, 758, 400, 44, (12., 1.2)).fill('#8a979b', .2)
    r.color[:] *= (.82+.25*r.Y/1.2)[..., None]
    for x in np.arange(0, 12.01, 1.5):
        r.paint(max(x-.04, 0), 0, x+.04, 1.2, '#4c5356', .03, .4, .5)
    r.paint(0, 1.1, 12, 1.2, '#c3c7c7', .04, .35, .5)
    r.light(np.full(r.X.shape, .14), '#cfe0ff')
    plaza.paint_plaza(a)
    return a


def ring(m, r0, y0, r1, y1, sides, region, repeat, v=(0, 1), shade=1., smooth=True):
    m.lathe(CX, CZ, [(r0, y0), (r1, y1)], sides, region, repeat=repeat, vs=list(v), shade=shade, smooth=smooth)


def p(t, r, y):
    return CX+r*math.sin(t), y, CZ+r*math.cos(t)


def disc(m, r0, r1, y, region, sides, up=True, shade=(1., 1.)):
    pair = [(r1, y), (r0, y)] if up else [(r0, y), (r1, y)]
    m.lathe(CX, CZ, pair, sides, region, repeat=sides//4, shade=list(shade if up else shade[::-1]))


def drum(m, y0, y1, r0, r1, bays):
    """One storey: leaning panes between white ribs."""
    ring(m, r0, y0, r1, y1, bays*2, 'glass', bays/8, shade=[1., .72])
    for i in range(bays):
        t = TAU*i/bays
        w = .15/r0
        for a, b, ra, rb in [(-w, w, .38, .38), (w, w, .38, -.05), (-w, -w, -.05, .38)]:
            m.face([p(t+a, r0+ra, y0), p(t+b, r0+rb, y0), p(t+b, r1+rb, y1), p(t+a, r1+ra, y1)], 'rib',
                   ((0, 0), (.2, 0), (.2, 1), (0, 1)), shade=1. if a != b else .8)


def slab(m, y0, y1, r, inner, sides=64):
    """White fascia with its underside and top."""
    ring(m, r, y0, r, y1, sides, 'fascia', 8)
    disc(m, inner, r, y0, 'soffit', sides, False, (.6, .9))
    disc(m, inner, r, y1, 'fascia', sides, True, (.7, 1.))


def dish(m, t, y, r, size):
    """Shrouded microwave dish: a short drum facing out."""
    c, s = math.cos(t), math.sin(t)
    n = 16
    rim = [(size*math.cos(TAU*i/n), size*math.sin(TAU*i/n)) for i in range(n)]

    def q(k, d):
        w, h = rim[k % n]
        x, _, z = p(t, r+d, 0)
        return x+w*c, y+h, z-w*s
    hub = p(t, r+size*.62, y)
    back = p(t, r-size*.35, y)
    for i in range(n):
        lit = .82+.18*math.sin(TAU*(i+.5)/n)
        m.face([q(i, 0), q(i+1, 0), q(i+1, size*.6), q(i, size*.6)], 'white', shade=lit)
        m.face([q(i, size*.6), q(i+1, size*.6), hub], 'white', ((.4, .4), (.6, .4), (.5, .6)), shade=.94)
        m.face([q(i+1, 0), q(i, 0), back], 'steel', shade=.7)
    m.rod(back, p(t, 6.9, y), .1, 'steel')


def base(m):
    plan = orient(Polygon([(x, -z) for x, z in PLAN]))
    ring_ = [(x, -y) for x, y in plan.exterior.coords[:-1]]
    assert ring_ == PLAN and plan.is_valid
    plaza.paving(m)
    plaza.add_stair(m)
    for edge, (a,b) in enumerate(zip(ring_, ring_[1:]+ring_[:1])):
        a, b = np.array(a), np.array(b)
        length = math.dist(a,b)
        if edge == plaza.EAST:
            plaza.lower_plaza(m)
        elif edge in plaza.STAIR_WALLS or edge == plaza.END_WALL:
            m.wall(a, b, 0, ROOF, 'stone', (0, length/12), shade=.83)
        else:
            bays = max(1, round(length/5.6))
            for start in range(0, bays, 5):
                n = min(5, bays-start)
                q, w = a+(b-a)*start/bays, a+(b-a)*(start+n)/bays
                m.wall(q, w, 0, ROOF, 'facade', (0, n/5))
            if edge in (6, 8, 10, 11):
                plaza.galleries(m, a, b, north=edge == 11)
        parts = max(1, math.ceil(length/12))
        for i in range(parts):
            q, w = a+(b-a)*i/parts, a+(b-a)*(i+1)/parts
            for y1, y0 in [(0, -8), (-8, -16), (-16, -20)]:
                m.wall(q, w, y0, y1, 'stone', (0, length/parts/12), (1-(y1-y0)/8, 1))
        if edge != plaza.END_WALL:
            plaza.guard(m,a,b,locked=edge in (0,1,16))
    x0, y0, x1, y1 = plan.bounds
    for i in range(math.ceil((x1-x0)/12)):
        for j in range(math.ceil((y1-y0)/12)):
            cell = box(x0+12*i, y0+12*j, x0+12*i+12, y0+12*j+12)
            piece = cell.intersection(plan)
            for part in getattr(piece, 'geoms', [piece]):
                if part.geom_type != 'Polygon' or part.area < .01:
                    continue
                for tri in constrained_delaunay_triangles(part).geoms:
                    c = list(orient(tri).exterior.coords)[:3]
                    near = [.62+.38*min(1, max(0, math.hypot(x-CX, -y-CZ)-12.5)/6) for x, y in c]
                    m.flat([(x, -y) for x, y in c], ROOF, 'deck',
                           [((x-x0)/12-i, (y-y0)/12-j) for x, y in c], shade=near)
    # Lobby drum round the foot of the shaft.
    ring(m, 12.4, ROOF, 12.4, ROOF+3.5, 48, 'glass', 4)
    for i in range(24):
        t = TAU*i/24
        m.rod(p(t, 12.75, ROOF), p(t, 12.75, ROOF+3.5), .16, 'rib', sides=6)
    slab(m, ROOF+3.5, ROOF+4.7, 13.6, 4.7, 48)


def build(m):
    base(m)
    # Shaft, very slightly tapered, with eight shallow fins.
    y0, y1 = SHAFT
    m.lathe(CX, CZ, [(5.6, y0), (5.1, 40), (4.9, 72), (4.9, y1)], 32, 'shaft', repeat=2,
            vs=[0, 25/86, 57/86, 1], shade=[.72, 1, 1, .9])
    # Relay storeys: ring decks on brackets, railings and dishes.
    for y in (39.5, 45., 50.5):
        ring(m, 8.9, y, 8.9, y+.35, 32, 'steel', 8)
        disc(m, 4.9, 8.9, y+.35, 'steel', 32, True, (.55, .95))
        disc(m, 4.9, 8.9, y, 'steel', 32, False, (.4, .7))
        for i in range(16):
            t = TAU*i/16
            m.rod(p(t, 5.0, y-2.2), p(t, 8.7, y), .11, 'steel')
            m.rod(p(t, 8.75, y+.35), p(t, 8.75, y+1.5), .05, 'steel')
        for h in (.95, 1.5):
            for i in range(32):
                m.rod(p(TAU*i/32, 8.75, y+h), p(TAU*(i+1)/32, 8.75, y+h), .035, 'steel')
    for i in range(16):
        m.rod(p(TAU*(i+.5)/16, 7.2, 39.8), p(TAU*(i+.5)/16, 7.2, 50.5), .11, 'steel')
    for t, y, size in [(.3, 42.6, 1.3), (1.1, 48.0, 1.0), (1.75, 42.4, .9), (2.5, 47.9, 1.35), (3.3, 42.6, 1.15), (3.9, 48., .85),
                       (4.6, 42.5, 1.3), (5.3, 47.9, 1.1), (5.9, 42.3, .8), (.75, 53., 1.2), (2.9, 53., .95), (4.9, 53., 1.25)]:
        dish(m, t, y, 8.2, size)

    # Observation drum: ribbed flare, three storeys, a set back, two more storeys.
    m.lathe(CX, CZ, [(4.9, 100.2), (5.5, 102.6), (7.3, 105.6), (9.8, 108.2), (12.5, 110.4)], 64, 'cone', repeat=4, shade=[1, 1, .95, .85, .72])
    for i in range(32):
        t = TAU*(i+.5)/32
        for (r0, a), (r1, b) in [((4.95, 100.5), (7.4, 105.5)), ((7.4, 105.5), (12.5, 110.3))]:
            m.rod(p(t, r0+.12, a), p(t, r1+.12, b), .13, 'rib', shade=.95)
    slab(m, 110.3, 111.5, 13.2, 11.8)
    for y in (111.5, 115.9, 120.3):
        drum(m, y, y+3.3, 12.5, 12.95, 32)
        slab(m, y+3.3, y+4.4, 13.7 if y < 120 else 14.2, 11.8)
    ring(m, 13.75, 124.72, 13.75, 124.9, 64, 'lamp', 8)
    ring(m, 11.9, 124.7, 10.1, 125.9, 64, 'fascia', 8, shade=.9)
    for y in (125.9, 130.):
        drum(m, y, y+3.1, 9.7, 10.0, 24)
        slab(m, y+3.1, y+4.1, 10.7 if y < 130 else 11., 9.)
    disc(m, 0, 9.4, 134.1, 'deck', 32, True, (.7, .9))
    ring(m, 6.2, 134.1, 6.2, 136.6, 32, 'louvre', 5)
    disc(m, 0, 6.2, 136.6, 'steel', 32, True, (.6, .9))
    for i in range(32):
        t, k = TAU*i/32, TAU*(i+1)/32
        m.rod(p(t, 10.8, 134.1), p(t, 10.8, 135.3), .05, 'steel')
        for y in (134.7, 135.3):
            m.rod(p(t, 10.8, y), p(k, 10.8, y), .04, 'steel')
    for t, w, h in [(.5, 1.6, 1.3), (1.9, 1.2, 1.9), (3.4, 2., 1.2), (4.7, 1.3, 1.6)]:
        x, _, z = p(t, 8., 0)
        m.box(lambda u, v: (x+u*math.cos(t)+v*math.sin(t), z-u*math.sin(t)+v*math.cos(t)), 0, 0, w, 134.1, 134.1+h, 1.2, 'louvre')

    # Mast: a solid drum, a square lattice in seven painted bands, then the pole.
    top, bands = 236.7, 7
    colour = lambda y: 'red' if int((y-136.6)/((top-136.6)/bands)) % 2 == 0 else 'white'
    ring(m, 2.8, 136.6, 2.8, 141., 24, 'white', 6)
    disc(m, 0, 3.3, 141., 'steel', 24, True)
    ring(m, 3.3, 140.6, 3.3, 141., 24, 'steel', 6)
    disc(m, 2.8, 3.3, 140.6, 'steel', 24, False)
    levels = [141+(203-141)*i/20 for i in range(21)]
    half = lambda y: 2.35-1.45*(y-141)/62
    c = lambda k, y: p(TAU*(k+.5)/4, half(y)*math.sqrt(2), y)
    for a, b in zip(levels, levels[1:]):
        tone = colour((a+b)/2)
        for k in range(4):
            m.rod(c(k, a), c(k, b), .24, tone)
            m.rod(c(k, b), c(k+1, b), .14, tone)
            m.rod(c(k, a), c(k+1, b), .12, tone)
            m.rod(c(k+1, a), c(k, b), .12, tone)
    m.rod(p(0, 0, 141), p(0, 0, 203), .22, 'steel', sides=6)
    for y in (152., 164.5, 177., 189.5, 202.):
        r = half(y)*math.sqrt(2)+.9
        ring(m, r, y, r, y+.25, 16, 'steel', 4)
        disc(m, 0, r, y+.25, 'steel', 16, True)
        disc(m, 0, r, y, 'steel', 16, False, (.5, .8))
        for i in range(16):
            m.rod(p(TAU*i/16, r-.05, y+1.3), p(TAU*(i+1)/16, r-.05, y+1.3), .035, 'steel')
            if i % 2 == 0:
                m.rod(p(TAU*i/16, r-.05, y+.25), p(TAU*i/16, r-.05, y+1.3), .035, 'steel')
        if y < 200:                         # panel aerials on the four faces
            for k in range(4):
                t = TAU*k/4
                for n in range(3):
                    h = y+2.+n*2.7
                    x, _, z = p(t, half(h)+.55, 0)
                    f = lambda u, v, x=x, z=z, t=t: (x+u*math.cos(t)+v*math.sin(t), z-u*math.sin(t)+v*math.cos(t))
                    for s in (-.48, .48):
                        m.box(f, s, 0, .62, h, h+2.2, .24, colour(h+1.2), bottom=True, shade=.97)
        for k in range(4):
            t = TAU*(k+.5)/4
            m.rod(p(t, r, y+1.3), p(t, r, y+1.75), .16, 'beacon', sides=6)
    levels = [203, 207, 208.2, 222.4, 235.8]
    for a, b in zip(levels, levels[1:]):
        r = .62 if a < 222 else .38
        m.rod(p(0, 0, a), p(0, 0, b), r, colour((a+b)/2), sides=10, end=r*.92)
    for y in np.arange(205., 220., 3.4):    # dipoles round the pole
        for k in range(4):
            t = TAU*k/4+.4
            m.rod(p(t, .5, y), p(t, 1.5, y), .05, 'steel')
            m.rod(p(t, 1.5, y-.8), p(t, 1.5, y+.8), .06, 'white')
    m.rod(p(0, 0, 235.8), p(0, 0, top), .34, 'beacon', sides=8, end=.12)


if __name__ == '__main__':
    out = next((Path(a).resolve() for a in sys.argv[1:] if a.endswith('.glb')), ROOT/'public/models/heroes/namsan-tower.glb')
    plaza.sync('--update-site' in sys.argv)
    model = Model(paint())
    build(model)
    export(model, out, 'N_Seoul_Tower')
