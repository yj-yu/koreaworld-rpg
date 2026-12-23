"""Art Center Incheon concert hall. Run node scripts/regional-landmarks/build-bespoke.mjs incheon-art-center.

Metres, +X east, Blender +Y north. Tall curved shells of tinted concrete stand
around a glazed foyer like the fingers of a conductor's raised hands. Plan and
height follow the map and the architects' data. Number, size and lean of the
shells, floors, doors, colours and lights are estimates.
"""
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid
from gen_hero_songdo_tri_bowl import Shell, inset

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/incheon-art-center.glb'
FOOT, DECK, TOP = -1.5, 29.5, 42.8
SITE = [(25.2, 47.4), (-24.6, 54.9), (-45.5, 14.5), (-36.6, -29.5), (15, -30.9), (30.3, 5.7)]
# start, end along the wall, height, second height, lift of the lower edge, distance out
HANDS = [(1.8, 29.3, 31, 37, 0, 0), (26.6, 51.5, 37, 45.8, 0, 1.7),
         (55.1, 77.3, 41, 37.5, 4.6, 0), (74.6, 96.8, 38, 42.2, 5.2, 1.7),
         (100.3, 122.5, 40, 34, 4.6, 0), (120.8, 142.1, 33.5, 29, 0, 1.7),
         (168.7, 193.6, 27, 36, 0, 0.3), (215.8, 236.2, 35, 40.5, 0, 0.8)]
CLAY = ['ada08e', 'aa9c89', 'b1a491', 'a89a87', 'afa28f']


def rounded(plan, passes=3):
    for _ in range(passes):
        out = []
        for a, b in zip(plan, plan[1:]+plan[:1]):
            for t in (.2, .8):
                out.append((a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t))
        plan = out
    return plan


class Path2:
    """Closed line measured in metres, with an outward direction."""
    def __init__(self, plan):
        self.p = [Vector(q) for q in plan]
        self.d = [0]
        for a, b in zip(self.p, self.p[1:]+self.p[:1]):
            self.d.append(self.d[-1]+(b-a).length)
        self.length = self.d[-1]

    def spot(self, s):
        s %= self.length
        i = next(k for k in range(len(self.p)) if self.d[k+1] >= s)
        a, b = self.p[i], self.p[(i+1) % len(self.p)]
        return a+(b-a)*((s-self.d[i])/(self.d[i+1]-self.d[i]))

    def at(self, s, out, z):
        t = (self.spot(s+1.5)-self.spot(s-1.5)).normalized()
        p = self.spot(s)+Vector((t.y, -t.x))*out
        return (p.x, p.y, z)


def hand(line, spec, rng):
    """One finger: cupped in plan, flaring outward, with a rounded top."""
    s0, s1, h0, h1, lift, gap = spec
    nu, nz = 12, 9

    def point(u, w, inner):
        top = h0+(h1-h0)*u
        top -= top*.13*abs(2*u-1)**3.2
        top = min(top, TOP)
        low = lift*(1-abs(2*u-1)**2.4)-(0 if lift else 1.5)
        z = low+(top-low)*w
        cup = 2.2*(1-(2*u-1)**2)
        out = gap-1.2+cup*(.35+.65*w)+3.6*w**1.8-(.9 if inner else 0)
        return line.at(s0+(s1-s0)*u, out, z)

    grid = [[[point(i/nu, k/nz, side) for k in range(nz+1)] for i in range(nu+1)] for side in (False, True)]
    for i in range(nu):
        for k in range(nz):
            for side in (0, 1):
                g = grid[side]
                q = [g[i][k], g[i+1][k], g[i+1][k+1], g[i][k+1]]
                stone.shell(rng.choice(CLAY) if not side else '908675', q[::-1] if side else q)
    o, n = grid
    for i in range(nu):
        stone.face('c2b7a6', [o[i][nz], o[i+1][nz], n[i+1][nz], n[i][nz]])
        if lift:
            glow.face('cdbb9b', [o[i+1][0], o[i][0], n[i][0], n[i+1][0]])
    for k in range(nz):
        stone.face('9c907e', [n[0][k], o[0][k], o[0][k+1], n[0][k+1]])
        stone.face('9c907e', [o[nu][k], n[nu][k], n[nu][k+1], o[nu][k+1]])
    # Pour joints as fine shadow lines on the outside.
    for w in (.25, .5, .75):
        for i in range(nu):
            a, b = Vector(point(i/nu, w, 0)), Vector(point((i+1)/nu, w, 0))
            t = (b-a).normalized()
            d = Vector((t.y, -t.x, 0)).normalized()*.05
            up = Vector((0, 0, .09))
            stone.face('7d7365', [a+d, b+d, b+d+up, a+d+up])


def foyer(line):
    """Glazed volume between the fingers, seven storeys behind full-height frames."""
    rng = Random(1759)
    n = 92
    floors = [.15, 5.6, 9.6, 13.6, 17.6, 21.6, 25.6, DECK]
    pts = [line.at(line.length*i/n, -4.2, 0)[:2] for i in range(n)]
    for i in range(n):
        bay = Bay(pts[i], pts[(i+1) % n])
        w = bay.width
        for k, (lo, hi) in enumerate(zip(floors, floors[1:])):
            lit = rng.random() < (.5 if k == 0 else .22)
            c = '8d9890' if lit else rng.choice(['5f7a84', '6b868f', '577079', '738c94'])
            bay.panel(glow if lit else glass, c, 0, w, lo+(0 if k == 0 else .55), hi)
            if k:
                bay.panel(stone, '838a8b', 0, w, lo, lo+.55)
        bay.panel(stone, 'c0c4c3', 0, .14, .15, DECK, .16)
        bay.panel(stone, 'b9bdbb', 0, w, DECK, DECK+1.1, .1)
        back = Bay(pts[(i+1) % n], pts[i])
        back.panel(stone, '8c8f8d', 0, w, DECK, DECK+1.1, .1)
    stone.face('8f918d', [(*p, DECK) for p in pts])


def hall():
    """The concert hall itself rises through the roof as a smooth block."""
    plan = rounded([(14, 30), (-16, 35), (-29, 10), (-22, -14), (6, -15), (16, 5)], 2)
    top = inset(plan, 2.4)
    n = len(plan)
    for i in range(n):
        a, b, c, d = plan[i], plan[(i+1) % n], top[(i+1) % n], top[i]
        stone.shell('b3a792', [(*a, DECK), (*b, DECK), (*b, 36.4), (*a, 36.4)])
        stone.face('c1b7a5', [(*a, 36.4), (*b, 36.4), (*c, 38.6), (*d, 38.6)])
    stone.face('a6a094', [(*p, 38.6) for p in top])
    for x, y, w, d in ((-8, 18, 9, 6), (-12, 3, 7, 5), (4, 8, 5, 5)):
        stone.box('9a9d9b', x, y, w, d, 38.6, 40.2)
        for k in range(4):
            stone.box('6f7674', x-w/2+w*(k+.5)/4, y, w/4-.4, d-.6, 40.2, 40.4)
    for x, y in ((20.5, 9), (-31, -13)):
        stone.box('a0a3a1', x, y, 4, 4, DECK, DECK+2.4)


def ground(line):
    solid(stone, '9d978c', [line.at(line.length*i/46, 2.6, 0)[:2] for i in range(46)], FOOT, .12)
    # East entrance: deep canopy and doors between the two hands.
    for s, width in ((204.5, 17), (156, 12), (97.5, 7)):
        a, b = Vector(line.at(s-width/2, -3.9, 0)[:2]), Vector(line.at(s+width/2, -3.9, 0)[:2])
        bay = Bay(a, b)
        w = bay.width
        reach = 9 if width > 9 else 3
        p = [bay.at(0, 0, reach)[:2], bay.at(w, 0, reach)[:2], bay.at(w, 0, -.4)[:2], bay.at(0, 0, -.4)[:2]]
        solid(stone, 'c6b7a2', p, 4.7, 5.35, bottom=True)
        for k in range(4):
            q = [bay.at(w*(k+.3)/4, 0, reach-.8)[:2], bay.at(w*(k+.7)/4, 0, reach-.8)[:2],
                 bay.at(w*(k+.7)/4, 0, .8)[:2], bay.at(w*(k+.3)/4, 0, .8)[:2]]
            glow.face('e2d6bb', [(*v, 4.68) for v in reversed(q)])
        n = int(w/2.2)
        for k in range(n):
            x = w*(k+.5)/n-1
            bay.ledge(stone, '4e4c48', x, 2, .12, 3.1, .3)
            for d in (.12, 1.05):
                bay.panel(glass, '8ea3a8', x+d, .83, .2, 2.95, .32)
        if reach > 5:
            for x in (.7, w-.7):
                q = bay.at(x, 0, reach-.8)
                solid(stone, 'bcab95', rect(q[0], q[1], .7, .7, .18), FOOT, 4.7)
    # Low lamps along the lake promenade.
    for k in range(16):
        x, y, _ = line.at(46+k*5.5, 1.9, 0)
        stone.box('5a5c5b', x, y, .16, .16, .12, .8)
        glow.box('eadfc4', x, y, .2, .2, .8, .95)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Shell('Tinted exposed concrete', .8, 0)
    glass = Finish('Foyer glazing', .15, .25)
    glow = Finish('Foyer glow', .35, .1, (.78, .6, .36))
    wall = Path2(inset(rounded(SITE), 1.6))
    chance = Random(37)
    for spec in HANDS:
        hand(wall, spec, chance)
    foyer(wall)
    hall()
    ground(wall)
    for finish in (stone, glass, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
