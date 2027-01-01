"""Tri-Bowl, Songdo. Run node scripts/regional-landmarks/build-bespoke.mjs songdo-tri-bowl.

Metres, +X east, Blender +Y north. Three bowls share one flat roof and stand
on three small feet in a shallow pool. The roof outline is the mapped one. Pool
edge, bridge line, roof joints and skylights follow a satellite picture. The
bowl profile, height, panel size and lights are estimates.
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
POOL = [(0, -69), (17, -53), (41, -34), (42, -14), (26, 1), (11, 34), (-4, 51), (-29, 47),
        (-43, 32), (-43, 17), (-17, -32)]
SKYLIGHTS = [(1, 35), (-3, 31), (4, 29), (-4, 26.5), (3, 23.5), (-25, 7), (-17.5, 8.5), (-23, 2),
             (-19, 1.5), (-2, -2), (1, -24.5), (25.5, -25), (23.5, -36)]
JOINTS = [((-9.8, 33), (9.6, 29)), ((-11.4, 23), (9.4, 20)), ((-17, 13), (7, 8)), ((-17, 1), (26, -8)),
          ((-6, -11.5), (33, -20)), ((-7, -23), (34, -30)), ((-2.5, -34), (30, -42))]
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
    concrete = ['a5a49f', 'a3a29d', 'a7a6a1']
    metal = ['868a8c', '82868a', '8a8e90', '7e8285']
    for (cx, cy, r), rim in zip(FEET, RIMS):
        loop = split(HUB, rim[0], 7)
        for a, b in zip(rim, rim[1:]):
            loop += split(a, b, max(1, round(hypot(a[0]-b[0], a[1]-b[1])/2.2)))
        loop += split(rim[-1], HUB, 7)
        rows, last = [], len(loop)-10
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
                # The saddles between the bowls stay cast concrete up to the roof.
                tiled = z > 5.2 and 9 <= i < last
                panel.shell(rng.choice(metal if tiled else concrete), quad)
                if tiled and k > 2 and k % 2:
                    joint(a[k], b[k], a[k+1])
                if tiled and i % 2:
                    joint(a[k], a[k+1], b[k])


def joint(a, b, side, w=.07, lift=.035):
    """Dark seam from a to b, on the outer face of the shell."""
    a, b, side = Vector(a), Vector(b), Vector(side)
    if (b-a).length < .05:
        return
    u = (b-a).normalized()
    v = side-a-u*(side-a).dot(u)
    if v.length < .02:
        return
    v = v.normalized()*w
    n = u.cross(v).normalized()
    if n.z > 0:
        n = -n
    pts = [a+n*lift, b+n*lift, b+v+n*lift, a+v+n*lift]
    if (pts[1]-pts[0]).cross(pts[2]-pts[1]).dot(n) < 0:
        pts.reverse()
    panel.face('4d5153', [tuple(q) for q in pts])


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
    lip, inner = inset(EDGE, -.12), inset(EDGE, 1.9)
    n = len(EDGE)
    for i in range(n):
        j = (i+1) % n
        a, b, c, d = EDGE[i], EDGE[j], inner[j], inner[i]
        panel.face('6c7072', [(*a, RIM), (*b, RIM), (*b, RIM+.18), (*a, RIM+.18)])
        panel.face('a2a39e', [(*lip[i], RIM+.18), (*lip[j], RIM+.18), (*lip[j], TOP), (*lip[i], TOP)])
        panel.face('6c7072', [(*a, RIM+.18), (*b, RIM+.18), (*lip[j], RIM+.18), (*lip[i], RIM+.18)])
        panel.face('b9baae', [(*lip[i], TOP), (*lip[j], TOP), (*c, TOP-.12), (*d, TOP-.12)])
        panel.face('6f716c', [(*c, TOP-.4), (*d, TOP-.4), (*d, TOP-.12), (*c, TOP-.12)])
    deck = TOP-.4
    panel.face('b1b2a5', [(*p, deck) for p in inner])
    for a, b in JOINTS:
        a, b = Vector(a), Vector(b)
        v = (b-a).normalized()
        v = Vector((-v.y, v.x))*.14
        panel.face('85867d', [(*q, deck+.02) for q in (a-v, b-v, b+v, a+v)])
    # Prism skylights. The bright slope looks southeast.
    for x, y in SKYLIGHTS:
        a, b, c = (x-1.7, y-1.7, deck), (x+2.2, y+.3, deck), (x-1.6, y+2.1, deck)
        top = (x-1.2, y+1.2, deck+2.1)
        panel.face('eceae2', [a, b, top])
        panel.face('8d8f88', [b, c, top])
        panel.face('8d8f88', [c, a, top])


def pool():
    solid(panel, '8e8f8c', POOL, -1.2, .15)
    a, b = inset(POOL, .8), inset(POOL, .95)
    solid(water, '36474c', b, .1, .17)
    n = len(POOL)
    for i in range(n):
        j = (i+1) % n
        panel.face('5d6263', [(*a[i], .155), (*a[j], .155), (*b[j], .155), (*b[i], .155)])
    # Rail on the promenade side, open where the walk starts.
    for a, b in ((POOL[-1], (-10.8, -45.6)), ((-8.4, -50.8), POOL[0]), (POOL[-2], POOL[-1])):
        a, b = Vector(a), Vector(b)
        u = (b-a).normalized()
        v = Vector((-u.y, u.x))
        at = lambda s, t: tuple(a+u*s+v*t)
        size = (b-a).length
        for s in range(1, int(size)-1, 3):
            solid(panel, '4a4e50', [at(s, .3), at(s+.07, .3), at(s+.07, .37), at(s, .37)], .15, 1.05)
        for z in (.62, 1.05):
            solid(panel, '55595b', [at(1, .3), at(size-1, .3), at(size-1, .37), at(1, .37)], z, z+.05, bottom=True)
    # Small lights around the feet.
    for cx, cy, r in FEET:
        for k in range(8 if r < 6 else 12):
            t = 2*pi*k/(8 if r < 6 else 12)
            glow.box('e6e0cd', cx+(r+1.5)*cos(t), cy+(r+1.5)*sin(t), .3, .3, .17, .22)


def walk(a, b, w):
    """Low concrete walk with a raised kerb. Returns its local frame."""
    a, b = Vector(a), Vector(b)
    u = (b-a).normalized()
    v = Vector((-u.y, u.x))
    size = (b-a).length
    at = lambda s, t: tuple(a+u*s+v*t)
    solid(panel, 'b5ad9d', [at(0, -w), at(size, -w), at(size, w), at(0, w)], .1, .42)
    for s in range(3, int(size), 3):
        panel.face('918a7d', [(*at(s, -w), .43), (*at(s+.06, -w), .43), (*at(s+.06, w), .43), (*at(s, w), .43)])
    return at, size


def bridge():
    """Walk from the promenade, below the big bowl's rim, then to the door."""
    corner, door = (-9, -9.5), (4.6, -17)
    walk((-9.8, -50), corner, 1.5)
    at, length = walk(corner, door, 1.5)
    # Glazed porch that grows out of the south bowl.
    a, b, w = length-2.2, length+4.6, 3
    plan = [at(a, -w), at(b, -w), at(b, w), at(a, w)]
    solid(panel, '7d8284', [at(a-.9, -w-.35), at(b, -w-.35), at(b, w+.35), at(a-.9, w+.35)], 3.3, 3.7, bottom=True)
    for i, edge in enumerate(Bay(plan[k], plan[(k+1) % 4]) for k in range(4)):
        if i == 1:
            continue
        n = max(1, round(edge.width/1.44))
        for k in range(n):
            x = edge.width*k/n
            leaf = i == 3 and k in (1, 2)
            edge.panel(water if leaf else (glow if k % 2 else water),
                       'c9c2a8' if k % 2 and not leaf else '6d868d', x, edge.width/n, .24, 3.3)
            edge.panel(panel, '4a5357', x-.05, .1, .24, 3.3, .06)
        edge.panel(panel, '4a5357', 0, edge.width, 2.5, 2.6, .07)
    solid(panel, '8e8f8c', plan, .1, .43)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    panel = Shell('Aluminium and concrete shell', .55, .1)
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
