"""POSCO Tower-Songdo. Run node scripts/regional-landmarks/build-bespoke.mjs posco-tower-songdo.

Metres, +X east, Blender +Y north. The mapped six-corner base (a trapezoid
with two clipped corners) turns into a triangle at the roof, so the skin is a
set of large flat triangular planes. Storey heights, the exact roof triangle,
shades, lobby, plant floors and lights are estimates.
"""
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/posco-tower-songdo.glb'
FOOT, LOBBY, DECK, TOP = -2, 13, 296, 305
GROUND = [(13.5, 32.4), (-.2, 36.6), (-32.9, -3.6), (-29.5, -16.8), (12.6, -38.1), (36.3, -10.7)]
CROWN = [(16.5, 21.5), (12.5, 23), (-26, -4.6), (-25, -9.4), (20.5, -21), (22.6, -18.6)]
PALE, STEEL, DARK = 'c3ccd0', '8b9aa3', '3a4a56'
TINTS = ['627e8d', '6a8694', '5a7583', '718c98', '607b8a', '67828f']


def clip(poly, side):
    out = []
    for p, q in zip(poly[-1:] + poly[:-1], poly):
        a, b = side(p), side(q)
        if (a < 0) != (b < 0):
            out.append(p + (q - p) * (a / (a - b)))
        if b >= 0:
            out.append(q)
    return [q for i, q in enumerate(out) if (q - out[i-1]).length > .004]


class Plane:
    """One flat facet, cut into bands and panes in its own coordinates."""
    def __init__(self, points):
        self.pts = [Vector(p) for p in points]
        a, b, c = self.pts[:3]
        self.n = (b - a).cross(c - a).normalized()
        self.u = Vector((-self.n.y, self.n.x, 0)).normalized()
        self.lo = min(p.dot(self.u) for p in self.pts)
        self.hi = max(p.dot(self.u) for p in self.pts)

    def part(self, mat, color, z0, z1, u0=-999, u1=999, depth=0):
        poly = self.pts
        for f in (lambda p: p.z - z0, lambda p: z1 - p.z,
                  lambda p: p.dot(self.u) - u0, lambda p: u1 - p.dot(self.u)):
            poly = clip(poly, f)
            if len(poly) < 3:
                return []
        poly = [p + self.n * depth for p in poly]
        mat.face(color, poly)
        return poly

    def span(self, z):
        cut = []
        for p, q in zip(self.pts, self.pts[1:] + self.pts[:1]):
            if (p.z - z) * (q.z - z) < 0:
                cut.append(p + (q - p) * ((z - p.z) / (q.z - p.z)))
        return sorted(cut, key=lambda p: p.dot(self.u)) if len(cut) == 2 else None

    def blade(self, mat, color, z, high, depth):
        """Horizontal sun shade with a face and a top."""
        s = self.span(z)
        if not s or (s[1] - s[0]).length < 1:
            return
        a, b = s
        out = Vector((self.n.x, self.n.y, 0)).normalized() * depth
        up = Vector((0, 0, high))
        mat.face(color, [a + out, b + out, b + out + up, a + out + up])
        mat.face('6a7881', [b, b + out, a + out, a])
        mat.face(color, [a + out + up, b + out + up, b + up, a + up])


def ring(t, inset=0):
    """Plan at a share t of the height. Used inside the skin only."""
    pts = [(a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t) for a, b in zip(GROUND, CROWN)]
    cx, cy = sum(p[0] for p in pts)/6, sum(p[1] for p in pts)/6
    return [(cx + (x-cx)*(1-inset), cy + (y-cy)*(1-inset)) for x, y in pts]


def facets():
    # Split every side along the diagonal that folds outward.
    for i in range(6):
        j = (i + 1) % 6
        a, b = (Vector((*GROUND[k], 0)) for k in (i, j))
        d, c = (Vector((*CROWN[k], TOP)) for k in (i, j))
        if (d - a).dot((b - a).cross(c - a)) <= 0:
            yield Plane([a, b, c])
            yield Plane([a, c, d])
        else:
            yield Plane([a, b, d])
            yield Plane([b, c, d])


def storeys():
    z = LOBBY
    for n in range(2, 69):
        h = 4.45 if n < 34 else 4.07
        yield n, z, z + h
        z += h


def skin():
    rng = Random(305)
    planes = list(facets())
    for plane in planes:
        w = plane.hi - plane.lo
        count = max(1, round(w / 6))
        for n, lo, hi in storeys():
            hi = min(hi, DECK)
            if lo >= DECK - .5:
                break
            if n in (30, 34, 60, 65):       # shelter and outrigger floors
                plane.part(steel, '586871', lo, hi)
                plane.blade(steel, PALE, lo + .2, .35, .4)
                plane.blade(steel, STEEL, lo + 2.2, .35, .4)
                continue
            plane.part(steel, '7f929d', lo, lo + .95)
            for k in range(count):
                u0, u1 = plane.lo + w*k/count, plane.lo + w*(k+1)/count
                lit = rng.random() < (.13 if n < 34 else .2)
                c = rng.choice(TINTS)
                plane.part(glow if lit else glass, c, lo + .95, hi, u0, u1)
            if n % 2 == 0:
                plane.blade(steel, PALE, lo + .95, .22, .42)
        plane.part(glass, '7d9dab', DECK, TOP - 1)
        plane.part(glow, 'b9c9cf', TOP - 1, TOP - .45)
        plane.part(steel, PALE, TOP - .45, TOP)
        # Fine vertical fins that keep the facet edges readable.
        for k in range(1, count):
            u = plane.lo + w*k/count
            plane.part(steel, 'a9b7be', LOBBY, TOP - 1, u - .09, u + .09, .12)
    # Slim metal covers along every fold of the crystal.
    edges = {}
    for plane in planes:
        for p, q in zip(plane.pts, plane.pts[1:] + plane.pts[:1]):
            if abs(p.z - q.z) > 1:
                key = tuple(sorted((tuple(p), tuple(q)), key=lambda v: v[2]))
                edges.setdefault(key, []).append(plane)
    for (p, q), pair in edges.items():
        p, q = Vector(p), Vector(q)
        p = p + (q - p) * (LOBBY / TOP)
        if len(pair) != 2:
            continue
        axis = (q - p).normalized()
        mid = sum((pl.n for pl in pair), Vector()).normalized() * .16
        for pl in pair:
            side = axis.cross(pl.n)
            centre = sum(pl.pts, Vector()) / len(pl.pts)
            if side.dot(centre - p) < 0:
                side = -side
            a = side * .42 + pl.n * .1
            quad = [p + mid, p + a, q + a, q + mid]
            if (quad[1]-quad[0]).cross(quad[2]-quad[0]).dot(pl.n) < 0:
                quad.reverse()
            steel.face('d0d7d9', quad)


def lobby():
    t = LOBBY / TOP
    outer, wall = ring(0), ring(0, .09)
    solid(steel, '8d8f8e', ring(0, -.05), FOOT, .12)
    head = ring(t)
    steel.face('59666e', [(*p, LOBBY) for p in reversed(head)])
    solid(steel, '4c565c', ring(0, .35), .1, LOBBY)
    for i in range(6):
        bay = Bay(wall[i], wall[(i+1) % 6])
        n = max(3, round(bay.width / 3))
        w = bay.width / n
        for k in range(n):
            warm = k % 3 == 1
            bay.panel(glass, ['4b6675', '4b6675', '7797a3', '7797a3'], k*w, w, .12, 8.6)
            bay.panel(glow if warm else glass, 'a99f89' if warm else '86a3ac', k*w, w, 8.6, LOBBY)
            bay.panel(steel, STEEL, k*w - .07, .14, .12, LOBBY, .1)
        for h in (3.1, 5.8, 8.6):
            bay.panel(steel, 'a5b1b6', 0, bay.width, h, h + .12, .12)
        # A band of light shades runs under the first office floor.
        x, y = outer[i]
        q = ring(t)[i]
        base, cap = rect(x*.965, y*.965, 1.9, 1.9, .4), rect(q[0]*.965, q[1]*.965, 1.9, 1.9, .4)
        for k in range(8):
            steel.face('b4bfc3', [(*base[k-1], .1), (*base[k], .1), (*cap[k], LOBBY), (*cap[k-1], LOBBY)])
    # Three separate doors: offices, hotel and residences.
    for i, width in ((4, 18), (2, 8), (1, 20), (5, 16)):
        bay = Bay(wall[i], wall[(i+1) % 6])
        u = (bay.width - width) / 2
        for y0, y1, d0, d1, mat, c in ((4.5, 4.95, 0, 9.5, steel, PALE), (4.44, 4.49, .6, 9, glow, 'd9cfb6')):
            p = [bay.at(u, 0, d1)[:2], bay.at(u+width, 0, d1)[:2], bay.at(u+width, 0, d0)[:2], bay.at(u, 0, d0)[:2]]
            solid(mat, c, p, y0, y1, bottom=True)
        for k in range(4):
            v = u + width*(k + .5)/4
            bay.ledge(steel, '55636b', v - 1.3, 2.6, .12, 3, .25)
            bay.panel(glass, '86a2ab', v - 1.18, 1.1, .16, 2.85, .27)
            bay.panel(glass, '86a2ab', v + .08, 1.1, .16, 2.85, .27)
        for v in (u + .6, u + width - .6):
            x, y, _ = bay.at(v, 0, 8.9)
            steel.box(STEEL, x, y, .28, .28, .1, 4.5)


def roof():
    deck, inner = ring(DECK/TOP), ring(1, .035)
    steel.face('767f82', [(*p, DECK + .2) for p in deck])
    crown = ring(1)
    for i in range(6):
        j = (i + 1) % 6
        steel.face('d0d7d9', [(*crown[i], TOP), (*crown[j], TOP), (*inner[j], TOP), (*inner[i], TOP)])
        steel.face('8f9ca2', [(*inner[j], DECK), (*inner[i], DECK), (*inner[i], TOP), (*inner[j], TOP)])
    solid(steel, '68757c', ring(1, .5), DECK, 302.2)
    for x, y in ((2, -8), (8, 6), (13, -10)):
        steel.box('a7b0b3', x, y, 4.2, 4.2, 302.2, 303.4)
        steel.box(DARK, x, y, 3.2, 3.2, 303.4, 303.6)
    solid(glow, 'b34436', rect(16, -14, .5, .5), 302.2, 304.6)


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = 'METRIC'
glass = Finish('Songdo tower glazing', .2, .3)
steel = Finish('Aluminium shades and frames', .45, .35)
glow = Finish('Tower window glow', .3, .15, (.62, .5, .32))
skin()
lobby()
roof()
for finish in (glass, steel, glow):
    finish.build()
bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                          export_vertex_color='ACTIVE', export_texcoords=False,
                          export_extras=True, export_animations=False)
