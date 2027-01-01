"""Peace and ecology exhibition hall, Aegibong, Gimpo. Metres, +X east.

Run node scripts/regional-landmarks/build-bespoke.mjs gimpo-aegibong-peace-park.
A travel report describes a low building of board-marked concrete set into
the slope. The visitor guide names one glass wall towards the river. The
four pale fingers follow the map outline. A satellite picture shows the low
dark roof that joins them, its curved southern edge, two pale bridges and the
planted court. Heights and windows are estimates.
"""
from math import hypot
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, solid


GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/gimpo-aegibong-peace-park.glb'
BASE = -11
# Map frame: x east, z south, from the point 37.7531 N, 126.5938 E.
CENTRE = (30, 0)
BOARDS = ['a4a29b', '9e9c95', 'a9a79f', '9a9891', 'a19f98', 'aca9a2']
rng = Random(1410)


def local(points, centre=CENTRE):
    """Map points to counterclockwise Blender points."""
    p = [(x-centre[0], centre[1]-z) for x, z in points]
    area = sum(a[0]*b[1]-a[1]*b[0] for a, b in zip(p, p[1:]+p[:1]))
    return p if area > 0 else p[::-1]


class Kit:
    """Concrete, glass and lamps shared by the two Aegibong buildings."""
    def __init__(self):
        self.stone = Finish('Board-marked concrete', .88, 0)
        self.glass = Finish('Large clear windows', .2, .28)
        self.glow = Finish('Gallery glow', .35, .1, (.55, .45, .29))

    def boards(self, bay, lo, hi, lift=.7):
        """Rough boards, bay by bay, with a pour joint at each lift."""
        n = max(1, round(bay.width/3.4))
        w = bay.width/n
        rows = max(1, round((hi-lo)/lift))
        for k in range(n):
            for r in range(rows):
                c = rng.choice(BOARDS)
                z = lo+(hi-lo)*r/rows
                self.stone.face(c, [bay.at(k*w, z), bay.at(k*w+w, z), bay.at(k*w+w, z+(hi-lo)/rows), bay.at(k*w, z+(hi-lo)/rows)])
            if k:
                bay.panel(self.stone, '7f7d77', k*w-.025, .05, lo, hi, .015)
        z = lo+2.8
        while z < hi-1:
            bay.panel(self.stone, '87857e', 0, bay.width, z, z+.05, .012)
            z += 2.8

    def mass(self, plan, top, roof='8d8a80', base=BASE, bottom=None):
        """Walls, thick parapet and gravel roof."""
        low = base if bottom is None else bottom
        for bay in [Bay(a, b) for a, b in zip(plan, plan[1:]+plan[:1])]:
            self.boards(bay, low, top)
        cx, cy = [sum(p[k] for p in plan)/len(plan) for k in (0, 1)]
        inner = []
        for x, y in plan:
            d = hypot(cx-x, cy-y)
            inner.append((x+(cx-x)*.55/d, y+(cy-y)*.55/d))
        for i in range(len(plan)):
            a, b, c, d = plan[i-1], plan[i], inner[i], inner[i-1]
            self.stone.face('bab8b0', [(*a, top), (*b, top), (*c, top), (*d, top)])
            self.stone.face('85837c', [(*c, top-.55), (*d, top-.55), (*d, top), (*c, top)])
        self.stone.face(roof, [(*p, top-.55) for p in inner])
        if bottom is not None:
            self.stone.face('77756e', [(*p, bottom) for p in reversed(plan)])

    def window(self, bay, x, w, lo, hi, depth=.45, lit=.4, module=2.2):
        """Deep concrete frame around full-height panes."""
        t = .28
        for a, b, c, d in [(x-t, t, lo-t, hi+t), (x+w, t, lo-t, hi+t), (x, w, lo-t, lo), (x, w, hi, hi+t)]:
            bay.ledge(self.stone, 'b3b1a9', a, b, c, d, depth)
        n = max(1, round(w/module))
        for k in range(n):
            a = x+w*k/n
            on = rng.random() < lit
            low, high = ('b39a72', '7d8f91') if on else rng.choice([('6f8f9b', '32505d'), ('7a98a2', '3a5966')])
            bay.panel(self.glow if on else self.glass, [low]*2+[high]*2, a, w/n, lo, hi, .06)
            if k:
                bay.ledge(self.stone, '3a4043', a-.04, .08, lo, hi, .2)
        bay.panel(self.stone, '3a4043', x, w, lo, lo+.1, .1)
        if hi-lo > 3.4:
            bay.panel(self.stone, '3a4043', x, w, lo+2.5, lo+2.57, .12)

    def doors(self, bay, x, count):
        for k in range(count):
            a = x+k*1.05
            bay.panel(self.glow, ['c4ae84']*2+['8b8c7a']*2, a, 1.05, .05, 2.5, .24)
            bay.ledge(self.stone, '33383b', a-.03, .07, 0, 2.55, .3)
            bay.panel(self.stone, 'd9dada', a+(.86 if k % 2 == 0 else .12), .05, .85, 1.6, .29)
        bay.ledge(self.stone, '33383b', x-.03, count*1.05+.1, 2.5, 2.6, .3)

    def rail(self, a, b, z0, z1=None, step=1.6):
        """Dark steel guard rail between two points."""
        z1 = z0 if z1 is None else z1
        for p, q, u, v in ((a, b, z0, z1), (b, a, z1, z0)):
            bay = Bay(p, q)
            for h in (.15, .45, .75, 1.08):
                self.stone.face('3a3f41', [bay.at(0, u+h), bay.at(bay.width, v+h), bay.at(bay.width, v+h+.05), bay.at(0, u+h+.05)])
            n = max(1, round(bay.width/step))
            for k in range(n+1):
                x = min(k*bay.width/n, bay.width-.05)
                h = u+(v-u)*x/bay.width
                bay.panel(self.stone, '3a3f41', x, .05, h, h+1.1, .01)

    def blade(self, a, b, za, zb, thick=.45, base=BASE):
        """Free-standing wall whose top falls from za to zb."""
        side = Bay(a, b)
        n = max(2, round(side.width/3))
        ring = [side.at(0, 0, thick/2)[:2], side.at(side.width, 0, thick/2)[:2], side.at(side.width, 0, -thick/2)[:2], side.at(0, 0, -thick/2)[:2]]
        for p, q, u, v in ((ring[0], ring[1], za, zb), (ring[1], ring[2], zb, zb), (ring[2], ring[3], zb, za), (ring[3], ring[0], za, za)):
            bay = Bay(p, q)
            m = n if bay.width > 1 else 1
            for k in range(m):
                x0, x1 = bay.width*k/m, bay.width*(k+1)/m
                h0, h1 = u+(v-u)*k/m, u+(v-u)*(k+1)/m
                self.stone.face(rng.choice(BOARDS), [bay.at(x0, base), bay.at(x1, base), bay.at(x1, h1), bay.at(x0, h0)])
        self.stone.face('bab8b0', [(*ring[0], za), (*ring[1], zb), (*ring[2], zb), (*ring[3], za)])

    def finish(self):
        for part in (self.stone, self.glass, self.glow):
            part.build()


def edge(a, b, centre=CENTRE):
    """Facade between two map points, outside on the right hand."""
    (ax, az), (bx, bz) = a, b
    return Bay((ax-centre[0], centre[1]-az), (bx-centre[0], centre[1]-bz))


VOLUMES = {
    'west': ([(-4.6, -2.6), (-12.8, 11.6), (-1.9, 19.9), (6.5, 7.5)], 5.8),
    'river west': ([(9.7, -17.7), (-.2, -12.4), (10.2, 3.6), (20, -2.4)], 5.2),
    'river middle': ([(25.6, -29.3), (16.4, -20.7), (28.4, -7.4), (37.8, -16.2)], 6.4),
    'river east': ([(57.2, -35.7), (39.6, -31.4), (43.4, -19.8), (61.4, -24.2)], 5.6),
}
# Low dark roof between the fingers: north side, then the curved south edge.
SPINE = [(-2, 18.8), (6.4, 6.6), (10.2, 3.6), (20, -2.4), (28.4, -7.4), (37.8, -16.2), (43.4, -19.8), (61.2, -24.4)]
CURVE = [(60.4, -19.6), (52, -16.6), (45.6, -13.4), (41.6, -9.6), (37.6, -5), (33.8, .4), (30, 3.6), (17.6, 10), (5.4, 16.8)]
LOW, FLOOR = 3.9, .1


def lift(plan, z):
    return [(*p, z) for p in plan]


def spine(kit):
    """Joining hall with a flat dark roof and a curved glass front."""
    plan = local(SPINE+CURVE)
    kit.mass(plan, LOW, '55655d')
    curve = CURVE[::-1]
    for k, (a, b) in enumerate(zip(curve, curve[1:])):
        bay = edge(a, b)
        if bay.width > 9:
            for j in range(2):
                kit.window(bay, .5+j*bay.width/2, bay.width/2-1, .1, 3.1, .3, .6, 1.8)
        else:
            kit.window(bay, .4, bay.width-.8, .1, 3.1, .3, .6, 1.8)
        # Pale coping that draws the curve from above.
        bay.ledge(kit.stone, 'd2cec2', 0, bay.width, LOW-.12, LOW+.28, .5)
    # Two pale bridges cross the dark roof. The wider one shelters the door.
    for ring, top in [([(28.6, -5.6), (33.4, -9), (38.2, -2), (34, 1.4)], LOW+.45), ([(51.4, -17.6), (59.4, -20.4), (60.4, -18.4), (51.6, -15.4)], LOW+.35)]:
        solid(kit.stone, 'c9c4b6', local(ring), LOW-.3, top, bottom=True)
    door = edge((33.8, .4), (37.6, -5))
    kit.doors(door, 1.2, 4)
    porch = [door.at(-.6, 0, 3.4)[:2], door.at(door.width+.4, 0, 3.4)[:2], door.at(door.width+.4, 0, 0)[:2], door.at(-.6, 0, 0)[:2]]
    solid(kit.stone, 'c9c4b6', porch, 3.3, 3.62, bottom=True)
    kit.glow.face('ead9b0', [door.at(.4, 3.28, 1.6), door.at(6, 3.28, 1.6), door.at(6, 3.28, 1.9), door.at(.4, 3.28, 1.9)])
    for x in (0, door.width-.2):
        q = door.at(x, 0, 3.1)
        solid(kit.stone, 'b0aea6', [(q[0]-.14, q[1]-.14), (q[0]+.14, q[1]-.14), (q[0]+.14, q[1]+.14), (q[0]-.14, q[1]+.14)], BASE, 3.3)


def court(kit):
    """Planted beds south of the glass, held by a low wall on the plaza."""
    rim = [(6.4, 18), (9.6, 16.6), (12, 18.3), (21.8, 11.9), (28.9, 16.4), (42.2, -1.4), (41.5, -3.2), (49.3, -6.4), (55.1, -1.6), (60.1, -7.9), (53.4, -12.8), (53.2, -14.4)]
    # Paving in front of the glass, then two beds.
    path = [(5.4, 16.8), (17.6, 10), (30, 3.6), (33.8, .4), (37.6, -5), (41.6, -9.6), (45.6, -13.4), (52, -16.6), (53, -14.6), (47, -11.2), (43.4, -7.4), (39.8, -3), (36, 2.6), (31.4, 6), (18.8, 12), (6.4, 18)]
    solid(kit.stone, 'a49f92', local(path), BASE+7, .06)
    beds = [[(18.8, 12), (31.4, 6), (36, 2.6), (39.8, -3), (42, -1.8), (28.8, 15.8), (21.8, 11.4)],
            [(43.4, -7.4), (47, -11.2), (53, -14.6), (53.2, -12.8), (59.6, -7.9), (55, -2.2), (49.4, -7), (42.6, -4.4)]]
    for bed in beds:
        solid(kit.stone, '5d6046', local(bed), BASE+7, .3)
    leaf = ['566440', '6a7048', '4d5a3c', '77754e']
    spots = [(24, 11.6), (27, 10), (29.4, 12.4), (32, 8.8), (35, 6.4), (37.6, 2.4), (40, -.6), (45, -7.8), (47.6, -9), (50, -10.6), (52.6, -9.6), (54.4, -6.4), (56.6, -8.4), (51.4, -7)]
    for x, z in spots:
        q, h = rng.uniform(.6, 1.1), rng.uniform(.5, 1)
        plan = local([(x-q, z), (x-q*.4, z-q), (x+q*.7, z-q*.8), (x+q, z+.2), (x+q*.2, z+q), (x-q*.7, z+q*.7)])
        cx, cy = x-CENTRE[0], CENTRE[1]-z
        tone = rng.choice(leaf)
        for a, b in zip(plan, plan[1:]+plan[:1]):
            m, n = [(cx+(p[0]-cx)*.55, cy+(p[1]-cy)*.55) for p in (a, b)]
            kit.stone.face([tone]*2+['8a8a5e']*2, [(*a, .28), (*b, .28), (*n, .3+h), (*m, .3+h)])
            kit.stone.face('8a8a5e', [(*m, .3+h), (*n, .3+h), (cx, cy, .4+h)])
    L = lambda p: (p[0]-CENTRE[0], CENTRE[1]-p[1])
    for a, b in zip(rim[3:], rim[4:]):
        kit.blade(L(a), L(b), .95, .95, .35, BASE+7)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    kit = Kit()
    for points, top in VOLUMES.values():
        kit.mass(local(points), top, 'b3b2a9')
    spine(kit)
    court(kit)
    # A broad pale band closes each finger roof towards the slope.
    for a, b, top in [((-1.9, 19.9), (6.5, 7.5), 5.8), ((10.2, 3.6), (20, -2.4), 5.2), ((28.4, -7.4), (37.8, -16.2), 6.4), ((43.4, -19.8), (61.4, -24.2), 5.6)]:
        bay = edge(a, b)
        ring = [bay.at(0, 0, .25)[:2], bay.at(bay.width, 0, .25)[:2], bay.at(bay.width, 0, -2)[:2], bay.at(0, 0, -2)[:2]]
        solid(kit.stone, 'd8d4c9', ring, top-.7, top+.18, bottom=True)
    # Each finger ends in one framed view of the river, over a lower window.
    for a, b, top in [((9.7, -17.7), (-.2, -12.4), 4.3), ((25.6, -29.3), (16.4, -20.7), 5.4), ((57.2, -35.7), (39.6, -31.4), 4.6)]:
        bay = edge(a, b)
        kit.window(bay, .9, bay.width-1.8, .3, top, .75, .45)
        kit.window(bay, 1.8, bay.width-3.6, -3.6, -1, .3, .35)
    # Tall slits light the galleries from the sides.
    for a, b, spots in [((37.8, -16.2), (25.6, -29.3), (5, 11)), ((16.4, -20.7), (28.4, -7.4), (4.5,)),
                        ((-.2, -12.4), (10.2, 3.6), (4,)), ((20, -2.4), (9.7, -17.7), (11,)),
                        ((61.4, -24.2), (57.2, -35.7), (3, 7)), ((-4.6, -2.6), (-12.8, 11.6), (3.5, 10.5))]:
        bay = edge(a, b)
        for x in spots:
            kit.window(bay, x, .9, .4, 3.1, .2, .5)
    kit.window(edge((-12.8, 11.6), (-1.9, 19.9)), 2.5, 8, .5, 3, .4, .4)
    # Long garden walls hold the slope on both ends, in pairs.
    L = lambda x, z: (x-CENTRE[0], CENTRE[1]-z)
    kit.blade(L(-1.6, 20.4), L(-7.6, 33.6), 4.2, 3)
    kit.blade(L(2.8, 20), L(-5, 34.2), 2.4, 1.6)
    kit.blade(L(60.6, -16.2), L(76.6, -30.8), 2.6, -2.2)
    kit.blade(L(62.4, -14.2), L(78.8, -28.6), 1.3, -2.8)
    kit.rail(L(18.8, -21), L(25.6, -27.6), 6.05)
    kit.rail(L(41, -30.6), L(56.6, -34.4), 5.25)
    kit.finish()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
