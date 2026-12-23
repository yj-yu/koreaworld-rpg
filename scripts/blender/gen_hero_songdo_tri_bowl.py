"""Tri-Bowl, Songdo. Run node scripts/regional-landmarks/build-bespoke.mjs songdo-tri-bowl.

Metres, +X east, Blender +Y north. Three bowls share one flat roof and stand
on three small feet in a square pool. The roof outline is the mapped one. The
bowl profile, height, pool size, bridge line, panels and lights are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/songdo-tri-bowl.glb'
RIM, TOP = 16.7, 18
RIMS = [  # roof edge of the north, west and south bowls, counterclockwise
    [(6.7, 12.6), (8.8, 13.8), (11, 15.4), (12.2, 18.3), (12.5, 22.9), (12.4, 28.3), (11.8, 31.6),
     (10.6, 34.4), (9.1, 36.5), (7.2, 38.6), (5, 39.7), (2.4, 40.5), (-1.3, 41), (-4.8, 40.4),
     (-8.2, 38.9), (-11.1, 36.5), (-12.6, 33.8), (-14, 30.5), (-14.5, 26.9), (-14.6, 23.8),
     (-15, 20.2), (-16.2, 18)],
    [(-16.2, 18), (-18.2, 16.6), (-21.8, 16), (-24.4, 15.8), (-28.5, 14.9), (-30.3, 13.2),
     (-33, 9.2), (-33.7, 5), (-33.8, 2.6), (-32.3, -1.5), (-28.8, -4.8), (-26, -6.1), (-22, -6.5),
     (-16.7, -6.3), (-14.3, -6.1), (-11.6, -7)],
    [(-11.6, -7), (-11.1, -13.5), (-12.1, -20.4), (-12.5, -24.7), (-12, -29.2), (-10.8, -32.5),
     (-9, -35.9), (-6.7, -39.1), (-3, -42.6), (-.1, -44.8), (2.1, -45.9), (7.3, -47.9),
     (10.8, -48.6), (14.7, -48.9), (18.4, -48.8), (21.6, -48), (25.1, -46.7), (27.6, -45.1),
     (30.4, -42.8), (32.8, -40.5), (34.3, -38.2), (35.7, -35.5), (36.8, -33.1), (37.6, -30),
     (37.9, -26.6), (38, -23), (37.7, -20.2), (37.1, -17.7), (36.4, -15.2), (34.7, -12),
     (31.8, -8.3), (29.1, -5.3), (25, -2.4), (20.5, .2), (15.4, 3.1), (11.4, 5.1), (8.5, 7.1),
     (6.7, 9.5), (6.7, 12.6)]]
FEET = [(-1, 27, 4.4), (-22, 5, 4.2), (13, -22, 8)]
HUB = (-6.5, 7.5)
POOL = (2, -4, 88, 106)
EDGE = [p for rim in RIMS for p in rim[:-1]]


def split(a, b, n):
    return [(a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n) for k in range(n)]


def share(x, y):
    """0 on a foot, 1 on the roof edge, continuous between the bowls."""
    foot = [max(0, hypot(x-a, y-b)-r) for a, b, r in FEET]
    near = min(foot)
    k = 5.
    for d in sorted(foot)[1:]:
        h = max(k-abs(near-d), 0)/k
        near = min(near, d) - h*h*k*.25
    near = max(near, 0) if min(foot) > .01 else 0
    rim = 1e9
    p = Vector((x, y))
    for a, b in zip(EDGE, EDGE[1:]+EDGE[:1]):
        a, b = Vector(a), Vector(b)
        t = max(0, min(1, (p-a).dot(b-a)/(b-a).length_squared))
        rim = min(rim, (a+(b-a)*t-p).length)
    return near/(near+rim+1e-6)


def under(x, y):
    s = share(x, y)
    return RIM*(1-max(0, 1-s**1.35)**.6)


def shell():
    """Underside of the bowls. Concrete low down, aluminium panels above."""
    rng = Random(2010)
    concrete = ['a9a8a3', 'a3a29e', 'afaea9']
    metal = ['c4cacd', 'b9c1c5', 'cdd2d4', 'bfc6ca']
    for (cx, cy, r), rim in zip(FEET, RIMS):
        loop = split(HUB, rim[0], 7)
        for a, b in zip(rim, rim[1:]):
            loop += split(a, b, max(1, round(hypot(a[0]-b[0], a[1]-b[1])/2.2)))
        loop += split(rim[-1], HUB, 7)
        rows = []
        for x, y in loop:
            d = hypot(x-cx, y-cy)
            f = r/d
            col = [(cx+(x-cx)*f*.98, cy+(y-cy)*f*.98, -1)]
            for t in (0, .13, .27, .41, .54, .66, .76, .84, .9, .945, .975, .992, 1):
                q = f+(1-f)*t
                px, py = cx+(x-cx)*q, cy+(y-cy)*q
                col.append((px, py, under(px, py)))
            rows.append(col)
        for i, a in enumerate(rows):
            b = rows[(i+1) % len(rows)]
            for k in range(len(a)-1):
                z = (a[k][2]+a[k+1][2]+b[k][2]+b[k+1][2])/4
                quad = [a[k], b[k], b[k+1], a[k+1]]
                panel.shell(rng.choice(concrete if z < 5.2 else metal), quad)


class Shell(Finish):
    """Adds soft normals on the bowls. Everything else stays flat."""
    def __init__(self, *args):
        super().__init__(*args)
        self.soft = {}

    def shell(self, color, points):
        start = len(self.vertices)
        if (Vector(points[2])-Vector(points[0])).cross(Vector(points[3])-Vector(points[1])).length < 1e-4:
            return
        points = [p for i, p in enumerate(points) if (Vector(p)-Vector(points[i-1])).length > .003]
        if len(points) < 3:
            return
        self.face(color, points)
        for i, p in enumerate(points):
            self.soft[start+i] = p

    def build(self):
        super().build()
        mesh = bpy.data.objects[self.name].data
        total = {}
        key = lambda p: tuple(round(v, 2) for v in p)
        for poly in mesh.polygons:
            for v in poly.vertices:
                if v in self.soft:
                    k = key(self.soft[v])
                    total[k] = total.get(k, Vector()) + poly.normal*poly.area
        normals = []
        for poly in mesh.polygons:
            for v in poly.vertices:
                normals.append(total[key(self.soft[v])].normalized() if v in self.soft else poly.normal.copy())
        mesh.normals_split_custom_set(normals)


def inset(plan, d):
    out = []
    for i, p in enumerate(plan):
        a, b = Vector(plan[i-1]), Vector(plan[(i+1) % len(plan)])
        t = (b-a).normalized()
        out.append((p[0]-t.y*d, p[1]+t.x*d))
    return out


def roof():
    lip, inner = inset(EDGE, -.12), inset(EDGE, .7)
    n = len(EDGE)
    for i in range(n):
        j = (i+1) % n
        a, b, c, d = EDGE[i], EDGE[j], inner[j], inner[i]
        glow.face('d8d4c4', [(*a, RIM), (*b, RIM), (*b, RIM+.18), (*a, RIM+.18)])
        panel.face('8f989c', [(*a, RIM+.18), (*b, RIM+.18), (*lip[j], RIM+.18), (*lip[i], RIM+.18)])
        panel.face('d3d7d8', [(*lip[i], RIM+.18), (*lip[j], RIM+.18), (*lip[j], TOP), (*lip[i], TOP)])
        panel.face('dadddd', [(*lip[i], TOP), (*lip[j], TOP), (*c, TOP), (*d, TOP)])
        panel.face('9aa1a3', [(*c, TOP-.7), (*d, TOP-.7), (*d, TOP), (*c, TOP)])
    # The deck is one polygon, so roof plant sits on it without overlap.
    panel.face('9b9d9a', [(*p, TOP-.7) for p in inner])
    for x, y, w, d, h in ((16, -27, 9, 5, .55), (6, -21, 4, 4, .4), (-23, 6, 5, 4, .4), (-1, 29, 5, 6, .5)):
        panel.box('b7bcbd', x, y, w, d, TOP-.7, TOP-.7+h)
        for k in range(3):
            panel.box('707a7f', x-w/3+k*w/3, y, w/3-.5, d-.8, TOP-.7+h, TOP-.6+h)


def pool():
    x, y, w, d = POOL
    solid(panel, '8e8f8c', rect(x, y, w, d), -1.2, .15)
    a, b = rect(x, y, w-1.6, d-1.6), rect(x, y, w-1.9, d-1.9)
    solid(water, '36474c', b, .1, .17)
    for i in range(4):
        j = (i+1) % 4
        panel.face('5d6263', [(*a[i], .155), (*a[j], .155), (*b[j], .155), (*b[i], .155)])
    # Uplights around the feet.
    for cx, cy, r in FEET:
        for k in range(10 if r < 6 else 16):
            t = 2*pi*k/(10 if r < 6 else 16)
            glow.box('e6e0cd', cx+(r+1.5)*cos(t), cy+(r+1.5)*sin(t), .34, .34, .17, .27)


def bridge():
    """Level walk from the north kerb, below the shells, to the door."""
    start, door = Vector((-32.6, 48.8)), Vector((7, -12.7))
    u = (door-start).normalized()
    v = Vector((-u.y, u.x))
    length = (door-start).length
    at = lambda s, t: tuple(start+u*s+v*t)
    solid(panel, 'a59f94', [at(0, -2), at(length, -2), at(length, 2), at(0, 2)], .1, .24)
    for s in range(1, int(length), 2):
        panel.face('8b857b', [(*at(s, -1.9), .25), (*at(s+.06, -1.9), .25), (*at(s+.06, 1.9), .25), (*at(s, 1.9), .25)])
    for side in (-1.92, 1.92):
        for a, b in ((side-.03, side+.03),):
            solid(panel, 'c9cdcd', [at(1, a), at(length-3, a), at(length-3, b), at(1, b)], 1.12, 1.18, bottom=True)
            solid(water, '9fb4b8', [at(1, a+.02), at(length-3, a+.02), at(length-3, b-.02), at(1, b-.02)], .34, 1.08, bottom=True)
        for k in range(int((length-4)/2.4)+1):
            s = 1+k*2.4
            solid(panel, '8c9698', [at(s, side-.05), at(s+.07, side-.05), at(s+.07, side+.05), at(s, side+.05)], .24, 1.12)
            if k % 2:
                w = side*.955
                solid(glow, 'e2d9bd', [at(s, w-.04), at(s+.6, w-.04), at(s+.6, w+.04), at(s, w+.04)], .25, .33)
    # Glazed porch that grows out of the south bowl.
    a, b, w = length-2.2, length+4.6, 3.6
    plan = [at(a, -w), at(b, -w), at(b, w), at(a, w)]
    solid(panel, '7d878b', [at(a-.9, -w-.35), at(b, -w-.35), at(b, w+.35), at(a-.9, w+.35)], 3.5, 3.95, bottom=True)
    for i, edge in enumerate(Bay(plan[k], plan[(k+1) % 4]) for k in range(4)):
        if i == 1:
            continue
        n = max(1, round(edge.width/1.44))
        for k in range(n):
            x = edge.width*k/n
            door_leaf = i == 3 and k in (2, 3)
            edge.panel(water if door_leaf else (glow if k % 2 else water),
                       'c9c2a8' if k % 2 and not door_leaf else '6d868d', x, edge.width/n, .24, 3.5)
            edge.panel(panel, '4a5357', x-.05, .1, .24, 3.5, .06)
        edge.panel(panel, '4a5357', 0, edge.width, 2.6, 2.7, .07)
    solid(panel, '8e8f8c', plan, .1, .25)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    panel = Shell('Aluminium and concrete shell', .42, .2)
    water = Shell('Pool and glazing', .12, .2)
    glow = Shell('Bowl edge glow', .4, .1, (.72, .66, .5))
    shell()
    roof()
    pool()
    bridge()
    for finish in (panel, water, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
