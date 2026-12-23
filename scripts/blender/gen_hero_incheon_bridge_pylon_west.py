"""Incheon Bridge, west pylon with its half of the stays (the east pylon imports this file).

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-bridge-pylon-west.
Metres in true orientation, origin on the middle of the road deck at the pylon.
a runs along the deck toward Songdo, d is across it (north positive).
Site.deck(a) is the road of the game: keep it equal to public/structs/sea-decks.js.
The legs lean in slightly up to the road, pass outside it and then close to one shaft.
Deck level, leg sections, merge height, stay count and anchor steps are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish


HEROES = Path(__file__).resolve().parents[2] / 'public/models/heroes'
HALF_ROAD = 11.9
GRADE = .03
MERGE, TOP, SEA_BED = 154, 238.5, -4
STAY_EDGE = 16.2
BEND = 82


class Site:
    """Turns (along, across, height) into the frame of the model."""
    def __init__(self, ux, uz, top, crest, middle=0):
        n = hypot(ux, uz)
        self.ux, self.uz = ux/n, uz/n
        self.top, self.crest, self.middle = top, crest, middle

    def deck(self, a):
        """Just under the asphalt, on the crest curve over the middle of the main span."""
        d = abs(a-self.middle)
        return self.top-.15-GRADE*(d*d/(2*self.crest) if d < self.crest else d-self.crest/2)

    def at(self, a, d, h):
        return Vector((a*self.ux + d*self.uz, -a*self.uz + d*self.ux, h))

    def ring(self, a, d, w, t, h, cut=0):
        """Counterclockwise chamfered rectangle, w along the deck and t across it."""
        x, y, c = w/2, t/2, cut
        pts = [(-x+c, -y), (x-c, -y), (x, -y+c), (x, y-c), (x-c, y), (-x+c, y), (-x, y-c), (-x, -y+c)] \
            if cut else [(-x, -y), (x, -y), (x, y), (-x, y)]
        return [self.at(a+p, d+q, h) for p, q in pts]

    def disc(self, a, d, r, h, n):
        return [self.at(a+r*cos(2*pi*i/n), d+r*sin(2*pi*i/n), h) for i in range(n)]


def loft(mat, color, rings, top=True, bottom=False):
    """Skin over a stack of rings. color may be one tone for each course."""
    for k, (low, high) in enumerate(zip(rings, rings[1:])):
        c = color if isinstance(color, str) else color[k]
        for i in range(len(low)):
            mat.face(c, [low[i-1], low[i], high[i], high[i-1]])
    if top:
        mat.face(color if isinstance(color, str) else color[-1], rings[-1])
    if bottom:
        mat.face(color if isinstance(color, str) else color[0], rings[0][::-1])


def rod(mat, color, p, q, r, sides=3):
    axis = (q-p).normalized()
    u = axis.cross(Vector((0, 0, 1)) if abs(axis.z) < .95 else Vector((1, 0, 0))).normalized()
    v = axis.cross(u)
    off = [r*(cos(2*pi*i/sides)*u + sin(2*pi*i/sides)*v) for i in range(sides)]
    for i in range(sides):
        mat.face(color, [p+off[i-1], p+off[i], q+off[i], q+off[i-1]])


def brick(mat, color, s, a, d, w, t, lo, hi):
    loft(mat, color, [s.ring(a, d, w, t, lo), s.ring(a, d, w, t, hi)], bottom=True)


def fender(s, concrete, steel, glow, a, d, r, top=4.6, sides=14):
    """Sheet pile cell with a concrete cap, bollards and a marker light."""
    for k in range(sides):
        ring = [s.at(a+r*cos(2*pi*i/sides), d+r*sin(2*pi*i/sides), 0) for i in (k, k+1)]
        for lo, hi, c in [(SEA_BED, 1.1, '4c4a43'), (1.1, top-1.1, '7d6250' if k % 2 else '735a4a')]:
            steel.face(c, [(*p.xy, h) for p, h in zip(ring+ring[::-1], (lo, lo, hi, hi))])
    loft(concrete, 'aaa9a2', [s.disc(a, d, r, top-1.1, sides), s.disc(a, d, r+.45, top-1.1, sides),
                              s.disc(a, d, r+.45, top, sides)])
    loft(concrete, '96958e', [s.disc(a, d, r*.62, top, 12), s.disc(a, d, r*.6, top+.35, 12)])
    for k in range(4):
        x, y = a+.86*r*cos(pi/4+k*pi/2), d+.86*r*sin(pi/4+k*pi/2)
        loft(steel, '3e4347', [s.disc(x, y, .28, top, 6), s.disc(x, y, .4, top+.8, 6)])
    loft(steel, 'c7a234', [s.disc(a, d, .22, top+.35, 6), s.disc(a, d, .16, top+3.1, 6)])
    loft(glow, 'ffe2a0', [s.disc(a, d, .3, top+3.1, 6), s.disc(a, d, .22, top+3.6, 6)])


def edge_girder(s, steel, a0, a1, inner, outer, step):
    """Streamlined edge of the steel box, outside the road the game draws."""
    n = round((a1-a0)/step)
    edge = [(inner, -.45), (inner, -2.3), (outer-1.7, -1.9), (outer, -.8), (outer, -.35)]
    shade = ['737c80', '848d90', 'a9b1b2', 'c5cbca', 'aeb4b3']
    ends = [a0+(a1-a0)*i/n for i in range(n+1)]
    for side in (1, -1):
        for a, b in zip(ends, ends[1:]):
            y, z = s.deck(a), s.deck(b)
            for k in range(5):
                (d, h), (e, g) = edge[k], edge[(k+1) % 5]
                pts = [s.at(a, side*d, y+h), s.at(a, side*e, y+g), s.at(b, side*e, z+g), s.at(b, side*d, z+h)]
                steel.face(shade[k], pts if side == 1 else pts[::-1])
            # Inspection rail posts and the seam between deck units.
            brick(steel, '8f989b', s, a+.1, side*(outer-.2), .12, .12, y-.38, y+.72)
            for h in (.25, .7):
                rod(steel, 'a4adaf', s.at(a, side*(outer-.2), y+h), s.at(b, side*(outer-.2), z+h), .05, 4)
        for a, flip in ((a0, side == 1), (a1, side == -1)):
            cap = [s.at(a, side*d, s.deck(a)+h) for d, h in edge]
            steel.face('848d90', cap[::-1] if flip else cap)
    # Belly of the box between the two edges, seen from the water.
    for a, b in zip(ends, ends[1:]):
        y, z = s.deck(a), s.deck(b)
        for (d, h), (e, g) in (((-inner, -2.3), (-inner+4, -3)), ((-inner+4, -3), (inner-4, -3)), ((inner-4, -3), (inner, -2.3))):
            steel.face('8d9699', [s.at(a, d, y+h), s.at(b, d, z+h), s.at(b, e, z+g), s.at(a, e, y+g)])


def finish_file(name, finishes):
    for f in finishes:
        f.build()
    bpy.ops.export_scene.gltf(filepath=str(HEROES/f'{name}.glb'), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)


def start(metal):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    return (Finish('Pylon concrete', .82, .02), Finish('Painted steel and stays', .5, metal),
            Finish('Marker glow', .4, 0, (.85, .68, .4)))


def leg_centre(h):
    return 26+(21.8-26)*h/BEND if h < BEND else 21.8+(3.1-21.8)*(h-BEND)/(MERGE-BEND)


def pylon(s, concrete, steel, glow, rng):
    # Pile cap from the mapped foundation outline, 67 by 27 m, with a tide band.
    cap = [s.ring(0, 0, 27, 67, h, 5) for h in (SEA_BED, .7, 1.5, 2)]
    cap[-1] = s.ring(0, 0, 26, 66, 2, 5)
    loft(concrete, ['55564e', '7c7c73', 'b4b3ab'], cap)
    tones = ['c2c0b8', 'bcbab2', 'c7c5bd', 'bfbdb6']
    lifts = 36
    for side in (1, -1):
        rings = []
        for k in range(lifts+1):
            h = 2+(MERGE-2)*k/lifts
            t = h/MERGE
            rings.append(s.ring(0, side*leg_centre(h), 10.5-2*t, 7.6-1.5*t, h, .9))
        loft(concrete, [rng.choice(tones) for _ in range(lifts)], rings, top=False)
        # Plinth, access door and a recessed joint on the faces along the deck.
        loft(concrete, 'a9a89f', [s.ring(0, side*leg_centre(2), 13, 10, 2, 1), s.ring(0, side*leg_centre(3), 12.4, 9.4, 3.1, 1)])
        d = side*leg_centre(4.5)
        for f in (1, -1):
            brick(steel, '5f6a6e', s, f*5.27, d, .16, 1.2, 3.1, 5.4)
            brick(steel, '8c9699', s, f*5.7, d, 1.2, 2, 3.05, 3.2)
            brick(glow, 'ffe9c0', s, f*5.35, d, .2, .7, 5.6, 5.8)
            for i in range(18):
                p, q = [2+(MERGE-2)*(i+j)/18 for j in (.06, .94)]
                w = [10.5-2*h/MERGE for h in (p, q)]
                pts = [s.at(f*(w[0]/2+.03), side*leg_centre(p)-.35*f, p), s.at(f*(w[0]/2+.03), side*leg_centre(p)+.35*f, p),
                       s.at(f*(w[1]/2+.03), side*leg_centre(q)+.35*f, q), s.at(f*(w[1]/2+.03), side*leg_centre(q)-.35*f, q)]
                concrete.face('9b9a93', pts)
    # Crossbeam under the road.
    brick(concrete, 'b5b3ab', s, 0, 0, 6.5, 2*leg_centre(74)-5, s.deck(0)-9, s.deck(0)-3.1)
    # Single shaft above the legs, stepped in the anchor zone.
    levels = [(MERGE-9, 8.6, 11.6), (MERGE, 8.5, 12.3), (MERGE+6, 8.4, 10.2), (MERGE+15, 8.3, 8), (TOP-3, 7.4, 7), (TOP-1.2, 7.4, 7)]
    rings = []
    for (h0, w0, t0), (h1, w1, t1) in zip(levels, levels[1:]):
        m = max(1, round((h1-h0)/4))
        rings += [s.ring(0, 0, w0+(w1-w0)*i/m, t0+(t1-t0)*i/m, h0+(h1-h0)*i/m, .9) for i in range(m)]
    rings.append(s.ring(0, 0, 7.4, 7, TOP-1.2, .9))
    loft(concrete, [rng.choice(tones) for _ in rings[1:]], rings, bottom=True)
    loft(concrete, 'a5a49c', [s.ring(0, 0, 6, 5.6, TOP-1.2, .6), s.ring(0, 0, 5.6, 5.2, TOP-.5, .6)])
    for x, y in ((3.2, 3), (-3.2, 3), (3.2, -3), (-3.2, -3)):
        brick(steel, '8f989b', s, x, y, .14, .14, TOP-1.2, TOP-.35)
        brick(glow, 'ff8060', s, x, y, .5, .5, TOP-.5, TOP)
    for h in (BEND, MERGE):
        for side in (1, -1):
            d = side*(leg_centre(h)+(4.2 if h < MERGE else 3.3))
            brick(glow, 'ff8060', s, 0, d, .7, .5, h, h+.6)


def stays(s, steel, concrete, main, side_reach):
    """Two planes, 26 stays each way. The fan meets the edges of the road deck."""
    count = 26
    for way, reach in ((main, 391), (-main, side_reach)):
        for i in range(count):
            a = way*(20+(reach-20)*i/(count-1))
            h = MERGE+12+(TOP-9-MERGE-12)*i/(count-1)
            for side in (1, -1):
                low, high = s.at(a, side*STAY_EDGE, s.deck(a)-.2), s.at(way*4.05, side*1.9, h)
                rod(steel, 'dcdedb', low, high, .15)
                axis = (high-low).normalized()
                rod(steel, '59646a', low-axis*.4, low+axis*3.2, .27, 5)
                brick(steel, '9aa3a5', s, way*4.1, side*1.9, .5, .9, h-.7, h+.5)


def build(name, axis, main, marks):
    """main is +1 when the 800 m span lies toward +a, seen from this pylon."""
    s = Site(*axis, top=80, crest=740, middle=main*399.5)
    concrete, steel, glow = start(.25)
    rng = Random(238)
    pylon(s, concrete, steel, glow, rng)
    stays(s, steel, concrete, main, 270)
    a0, a1 = sorted((main*399.2, -main*276))
    edge_girder(s, steel, a0, a1, HALF_ROAD+.35, 17.2, 13.5)
    # Eight ship fenders round the pile cap, six along the first side pier.
    for f in (1, -1):
        for a, d in ((-31, 40), (-14, 62), (14, 62), (31, 40)):
            fender(s, concrete, steel, glow, a, f*d, 12.2)
        for k in marks:
            fender(s, concrete, steel, glow, -main*k, f*32, 10, sides=12)
    finish_file(name, (concrete, steel, glow))


AXIS = (680.62, 417.67)

if __name__ == '__main__':
    build('incheon-bridge-pylon-west', AXIS, 1, (206, 233, 260))
