"""1937 Chungbuk provincial office in Cheongju, now the Picture Book Garden.

Run node scripts/regional-landmarks/chungcheong/cheongju.mjs civic-chungbuk-office.
+Z faces the garden. Retain the former model's mapped plan, axis, blue roof,
five front slots and two signs. Window depth, mouldings, planting and the grade
between the garden, porch and north square are proportional reconstructions.
Sources and limits are recorded in contributions/assets/civic-chungbuk-office.json.
"""
import json
import sys
from contextlib import contextmanager
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters  # noqa: E402
import gen_hero_lit_wonju_parkkyongni  # noqa: E402,F401  (adds two compound vowels)


class Hall(Kit):
    """Use Blender's tessellation, normals and per-point paint on both LODs."""
    def __init__(self):
        super().__init__('Chungbuk provincial office', seed=41)
        self.trim = False
        self.groups = {self.lamp: [], self.matte: []}
        self.walk = []
        self.walls = []
        self.view = []

    @contextmanager
    def extra(self):
        old, self.trim = self.trim, True
        try:
            yield
        finally:
            self.trim = old

    def face(self, pts, color, out=None, glow=False, vary=0, uv=None):
        super().face(pts, color, out, bool(glow), vary)
        surface = self.lamp if glow else self.matte
        label = glow if isinstance(glow, str) else ('bulb' if glow else 'matte')
        self.groups[surface].append((self.trim, label, uv))

    def wall(self, a, b, z, w, h, low=None, view=True):
        if view:
            self.view.append(len(self.walls))
        self.walls.append([a, b, z, w, h] if low is None else [a, b, z, w, h, low])

    def surface(self, profile, shade='c4bdaf', layer='paving'):
        self.walk.append(profile)
        self.face([(u, h, v) for u, v, h in profile], shade, (0, 1, 0), layer)

    def pad(self, a, b, z, w, y, end=None, shade='c4bdaf', layer='paving'):
        if end is None:
            end = y
        self.surface([(a, z, y), (a, w, end), (b, w, end), (b, z, y)], shade, layer)

    def bake(self, target):
        rows = [[], []]
        for surface, groups in self.groups.items():
            surface.build()
            mesh = bpy.data.objects[surface.name].data
            mesh.calc_loop_triangles()
            xyz = [v.co[:] for v in mesh.vertices]
            faces = [f.vertices[0] for f in mesh.polygons]
            for t in mesh.loop_triangles:
                near, label, corners = groups[t.polygon_index]
                first = faces[t.polygon_index]
                n = t.normal
                if n.length < .5:
                    continue
                tri = []
                for i in t.vertices:
                    x, y, z = xyz[i]
                    # Preserve a face's UV seam even when two panes meet.
                    uv = corners[i - first] if corners else ((0, 0), (1, 0), (1, 1), (0, 1))[(i - first) % 4]
                    tri.append([x, z, -y, int.from_bytes(surface.colors[i], 'big'),
                                *uv] if label not in ('matte', 'bulb') else
                               [x, z, -y, int.from_bytes(surface.colors[i], 'big'), 0, 0])
                rows[near].append([n.x, n.z, -n.y, label, *tri])
        Path(target).write_text(json.dumps(dict(rows=rows, walk=self.walk, coll=self.walls,
                                                viewColl=self.view), separators=(',', ':')))


CX = -1.6
PARCHMENT, BRONZE, NICKEL = 'e4dfd1', '423d36', 'a9b1ad'
COAT, BLUE, STONE = 'e9e6df', '4580ae', 'd8d6cb'
WHITE = 'ffffff'


def quad(k, a, b, y0, y1, z, color, glow=False, vary=0):
    k.face([(a, y0, z), (b, y0, z), (b, y1, z), (a, y1, z)], color, glow=glow, vary=vary)


def return_face(k, x, y, t, a, b, colors, layer=False):
    k.face([(x, y, a), (x, y, b), (x, t, b), (x, t, a)], colors, glow=layer)


def slab(k, a, b, z, w, y, color, layer=False, up=True):
    k.face([(a, y, z), (a, y, w), (b, y, w), (b, y, z)], color, (0, 1 if up else -1, 0), layer)


def tile(k, a, b, y, t, z, tinting='fdfaf5', inset=None):
    """Line up the incised courses across all four faces around an opening."""
    x0, x1, y0, y1 = inset or (a, b, y, t)
    corners = [((u - x0) / (x1 - x0), (h - y0) / (y1 - y0))
               for u, h in [(a, y), (b, y), (b, t), (a, t)]]
    k.face([(a, y, z), (b, y, z), (b, t, z), (a, t, z)], tinting, glow='tile', uv=corners)


def window(k, a, b, y, t, z, lit=False, color=BRONZE, detail=True, reveal=.24):
    """An outer stone return, a recessed sash and an operable lower pane."""
    side = 'a47a54'
    glass = k.rng.choice(['bdc9d0', 'dedfdb', 'e3e5e2', 'efeeea'])
    p = z - reveal
    if reveal:
        for x in (a, b):
            return_face(k, x, y, t, z, p, [side, '5e422e', '57402c', side])
        slab(k, a, b, p, z, y, 'b49977')
        slab(k, a, b, p, z, t, '694b36', up=False)
    quad(k, a, b, y, t, p, glass, 'read' if lit else 'closed')
    if not detail:
        return
    with k.extra():
        x = (a + b) / 2
        h = y + .665 * (t - y)
        # Slim shadow line, projecting masonry sill and metal glazing bars.
        quad(k, a - .09, b + .09, y - .164, y, z + .07, ['755238'] * 2 + ['a78361'] * 2)
        slab(k, a - .09, b + .09, z, z + .07, y, 'c5a585')
        for u in (a + .044, b - .044, x):
            quad(k, u - .045, u + .045, y, t, p + .024, color)
        for v in (y + .042, h, t - .042):
            quad(k, a, b, v - .043, v + .043, p + .044, color)
        quad(k, a + .07, b - .07, h - .082, h - .05, p + .024, '999d98')


def bays(k, a, b, n, right=False):
    """Each side of the main front is built around the voids, not raised panes."""
    pitch = (b - a) / n
    for i in range(n):
        x = a + pitch * i
        w = x + pitch
        left, edge = x + pitch / 2 - .945, x + pitch / 2 + .945
        for row in range(3):
            y = .63 + row * 4.4
            t = y + 4.4
            bottom = y + .77
            # Leave the glazing above the garden rising towards the east lane.
            if right and row == 0:
                bottom += max(0, (i - 1) * .175)
            top = y + 3.27
            tone = k.rng.choice(['fffaf6', 'fdfbf9', 'faf8f7'])
            for u, v, low, hi in [(x, left, y, t), (edge, w, y, t),
                                  (left, edge, y, bottom), (left, edge, top, t)]:
                tile(k, u, v, low, hi, 10.4, tone, (x, w, y, t))
            window(k, left, edge, bottom, top, 10.4, (i + row * 3 + right) % 5 in (0, 3))
        tile(k, x, w, 13.83, 14.67, 10.4, 'ebded0', (x, w, 10.27, 14.67))
        quad(k, x, w, .36, .63, 10.4, 'f0e2d1', 'soldier')
    quad(k, a, b, -4, .36, 10.4, ['72635a'] * 2 + ['a59984'] * 2)
    k.box(a, b, 14.64, 14.84, 10.18, 10.62, COAT, skip='n')
    with k.extra():
        k.box(a, b, 14.49, 14.57, 10.34, 10.47, '6e533a', skip='n')


def slots(k, cx, z, count, pitch, width, y, top, panes, silver=False):
    """Glazed strips between tiled piers, white spandrels on the east link."""
    for i in range(count):
        x = cx + pitch * (i - (count - 1) * .5)
        a, b = x - width / 2, x + width / 2
        # These vertical slots open between a pair of narrow projecting rails.
        for u, v in [(a - .126, a), (b, b + .126)]:
            k.box(u, v, y, top, z - .04, z + .19, 'c18c59',
                  skip='ne' if v == a else 'nw', foot='926138')
        for u in (a, b):
            return_face(k, u, y, top, z, z + .19, ['504136', '8c6545', '9f734d', '645644'])
        quad(k, a, b, y, top, z + .012, ['666665', '666665', '969696', '969696']
             if not silver else ['b9bbb5'] * 2 + ['e9e8e1'] * 2)
        for j, (low, high) in enumerate(panes):
            window(k, a, b, low, high, z + .059, (i + j) % 3 == 0,
                   NICKEL if silver else BRONZE, reveal=0)
        with k.extra():
            for u in (-.25, .25):
                quad(k, x + u - .014, x + u + .014, y, top, z + .03,
                     '8c8c89' if not silver else 'dcdcd7')


def centre(k):
    a, b = -9.4, 6.2
    k.wall(a, b, -2, 11.75, 17.95)
    k.box(a, b, -4, 17.1, -2, 11.6, 'a97950', skip='bs', top=BLUE)
    for i in range(4):
        x = a + i * 3.9
        for j in range(4):
            tile(k, x, x + 3.9, .43 + j * 4.29, .43 + (j + 1) * 4.29, 11.6)
    quad(k, a, b, -4, .43, 11.6, '9e9282')
    k.box(a, b, 17.1, 17.59, -2, 11.6, 'b88759', skip='bst')
    k.box(a - .19, b + .19, 17.59, 17.933, -2.18, 11.86, COAT, skip='', top=BLUE)
    with k.extra():
        quad(k, a, b, 17.27, 17.57, 11.614, ['b78b59'] * 2 + ['8c5e39'] * 2)
        for x in (a + .11, b - .11):
            slab(k, x - .26, x + .26, -2.18, 11.86, 17.95, 'd1d5ce')
        for z in (-1.94, 11.59):
            slab(k, a + .36, b - .36, z - .24, z + .24, 17.95, 'd1d5ce')
    slots(k, CX, 11.6, 5, 2.82, 1.36, 5.03, 15.62, [(5.9, 8.59), (10.55, 13.25)])
    for side in (-1, 1):
        u = CX + side * 5.86
        window(k, u - .77, u + .77, 1.25, 4, 11.68, True, reveal=0)
    k.box(a - .25, b + .25, 4.91, 5.18, 11.55, 12.16, COAT, skip='n')
    with k.extra():
        letters(k, '충청북도', CX - 5, 16.18, 11.66, .82, 'f9f8ea', 'letter', weight=.092)


def portal(k):
    """Roadway visible in the heritage gallery's east connection photograph."""
    a, b, x, y = 39.6, 48.53, 41.64, 46.51
    z, w, under = -.22, 10.39, 6.84
    # Bound the underslung cross beams and the 8 cm side rails as well
    # as the wall. Allow 28 mm under the beams for a grazing camera lens.
    k.wall(x, y, z, w, 17.56, under - .12)
    for p, q in ((a, x), (y, b)):
        k.wall(p if p == a else p - .08, q if q == b else q + .08, z, w, 17.56)
        k.box(p, q, -4, 17.25, z, w, '9a6740', skip='bstw' if p == a else 'bst')
        for i in range(4):
            tile(k, p, q, .3 + i * 4.24, .3 + (i + 1) * 4.24, w, 'f5e8d8', (p, p+4.1, .3 + i*4.24, 4.54+i*4.24))
        quad(k, p, q, -4, .3, w, '877963')
    # The western cheek rises above the adjoining wing.
    return_face(k, a, 14.67, 17.25, z, w, 'c59262')
    k.box(x, y, under, 17.26, z, w, 'a77242', skip='btwes')
    for i in range(3):
        tile(k, x, y, under + i * 3.47, under + (i + 1) * 3.47, w, 'f8e9d9')
    slab(k, x, y, z, w, under, 'c6bcab', 'arch', up=False)
    k.box(a - .06, b + .08, 17.21, 17.56, z - .1, w + .14, 'd2cbb9', top='719a82')
    slots(k, (x+y)/2, w, 3, 1.6, 1.095, under + .05, 15.96,
          [(7.44, 9.38), (10.64, 12.54), (13.69, 15.61)], True)
    with k.extra():
        for x1, x2 in [(x, x+.08), (y-.08, y)]:
            return_face(k, (x1+x2)/2, .3, 6.67, z, w, 'd4b288', 'arch')
            k.box(x1, x2, -3, .31, z, w, '8e806e', skip='b')
            for v in [z + 2.15, z + 5.21, z + 8.27]:
                k.box(x1, x2, .3, 6.74, v - .04, v + .04, '875f40', skip='bt')
        for x1, x2 in [(x, x+.08), (y-.08, y)]:
            for h in [2.04, 4.55, 6.68]:
                k.box(x1, x2, h, h + .058, z, w, '72533b')
        for v in (2.93, 6.87):
            k.box(x, y, under - .092, under + .02, v - .088, v + .088, '94785c', skip='tew')
        for v in [1.04, 4.92, 8.81]:
            k.box(43.49, 44.66, under - .086, under - .03, v - .067, v + .067, 'f5d89e', 't', 'bulb')
        for side in (-1, 1):
            for i in range(3):
                u = 44.07 + 1.19 * side
                with k.at(u, z, pi):
                    window(k, -.48, .48, 7.59 + i * 2.88, 9.71 + i * 2.88, .04, i == 0, reveal=0)

def fabric(k):
    """Keep the surveyed outline and the three setbacks facing the upper court."""
    # North wall run, seen left to right from the south. Service wings and stair towers
    # interrupt the long glazed rear elevation.
    plan = [(-42, 10.4), (-42, -6.4), (-26.2, -6.4), (-26.2, 1.4),
            (-9.1, 1.4), (-9.1, -6.7), (2.4, -6.7), (2.4, -.2),
            (26.4, -.2), (26.4, -6.6), (31.8, -6.6), (31.8, -3.4),
            (39.6, -3.4), (39.6, 10.4)]
    for wall in [(-42, -26.2, -6.4, 10.4, 14.84), (-26.2, -9.1, 1.4, 10.4, 14.84),
                 (-9.1, 2.4, -6.83, 10.4, 14.84), (2.4, 26.4, -.2, 10.4, 14.84),
                 (26.4, 31.8, -6.6, 10.4, 15.1), (31.8, 39.6, -3.4, 10.4, 14.84)]:
        k.wall(*wall)
    center = [(x, 14.01, z) for x, z in plan]
    k.face(center, BLUE, (0, 1, 0))
    for index, ((x, z), (u, v)) in enumerate(zip(plan, plan[1:])):
        w = hypot(u - x, v - z)
        with k.at(x, z, -atan2(v - z, u - x)):
            # Negative Z is the exterior on this run.
            with k.at(w, 0, pi):
                quad(k, 0, w, -4, 1.51, 0, ['746451'] * 2 + ['aea28f'] * 2)
                plaster = index != 0
                if plaster:
                    quad(k, 0, w, 1.51, 14.66, 0, ['c3ae90'] * 2 + ['e3d1ac'] * 2)
                else:
                    for i in range(4):
                        for j in range(3):
                            tile(k, w*i/4, w*(i+1)/4, 1.51+j*4.39, 5.9+j*4.39, 0)
                k.box(0, w, 14, 14.69, -.34, -.01, 'b5b4ad', skip='bs')
                k.box(0, w, 14.65, 14.84, -.4, .107, COAT)
                if index != 12:
                    bays_n = round(w / 4)
                    for col in range(bays_n):
                        u0 = (col + .5) * w / bays_n
                        for f in range(3):
                            # Leave the doors to the public square and the
                            # partial overlap of the taller centre block clear.
                            if index == 5 and f == 0 and abs(2.4 - u0 - CX) < 3.4:
                                continue
                            if index == 7 and u0 > w - 3.8:
                                continue
                            if index == 0 and abs(u0 - w/2) < 2 and f == 0:
                                continue
                            if index == 6 and u0 < 2:
                                continue
                            y = 1.77 + f * 4.12
                            window(k, u0 - .88, u0 + .88, y, y + 2.53, .053,
                                   (f + col + index) % 5 == 2, detail=w >= 5, reveal=0)
                if index in (1, 3, 5, 7, 9, 11):
                    with k.extra():
                        gutter = w - .35
                        k.post(gutter, .075, .075, -.25, 14.69, '6f726a', 6, cap=False)
                        for h in (2.2, 6.3, 10.4):
                            k.box(gutter - .106, gutter + .106, h, h + .091, .021, .178,
                                  '7b7e75', skip='nwbe')
                if index == 0:
                    window(k, w/2 - 1.6, w/2 + 1.6, .26, 4.11, .08, True, reveal=0)
    # A second, dark coping and an inset blue roof behind the white edge.
    k.box(-42, 39.6, 14, 14.68, 9.72, 10.37, 'c2beb2', skip='bs')
    k.box(26.33, 31.85, 14.01, 15.1, -6.65, -.19, COAT, top='6f9ab1')
    bays(k, -42, -9.4, 8)
    bays(k, 6.2, 39.6, 8, right=True)
    centre(k)
    portal(k)
    with k.extra():
        # Narrow folded standing seams on the exposed blue roof pans.
        for i in range(24):
            x = -40 + i * 3.39
            if -9.5 < x < 6.42:
                continue
            z = -6.01 if x < -26.6 else 1.78 if x < 0 else .17 if x < 32.24 else -3.02
            slab(k, x, x + .051, z, 9.73, 14.043, '9dbcc6')


def glass_doors(k, x, y, z, half, h, turns):
    """Paired bronze doors. Put the vertical pulls on the meeting edges."""
    with k.at(x, z, turns, y):
        a, b = -half, half
        quad(k, a, b, 0, h, .012, '30342e')
        for i in range(4):
            u = a + i * half/2
            v = u + half / 2
            quad(k, u + .052, v - .052, .17, 2.74, .042, WHITE,
                 'door' if i in (1, 2) else 'books')
            quad(k, u + .052, v - .052, 2.88, h - .12, .042, 'e6e8e6', 'clerestory')
        with k.extra():
            for i in range(5):
                u = a + i * half/2
                k.box(u - .053, u + .053, .01, h, .036, .108, '694e35',
                      skip='bnt', foot='473627')
                quad(k, u - .035, u - .009, .04, h - .04, .118, 'c6b187')
            for dy in (.13, 2.82, h - .07):
                k.box(a, b, dy - .06, dy + .06, .028, .132, '90744e', skip='new')
            for sign in (-1, 1):
                u = sign * .16
                k.box(u - .033, u + .033, .75, 1.75, .11, .154, 'cfb26e', skip='', glow='edge')
                for h0 in (.82, 1.68):
                    k.box(u - .04, u + .04, h0 - .048, h0 + .048, .031, .121, '85683a')
                for h0 in (.038, 2.622):
                    k.box(u - .08, u + .08, h0, h0 + .061, .036, .093, '966e3b')
            for i in range(4):
                left = a + i * half/2 + .12
                quad(k, left, left + half / 2 - .24, 1.01, 1.054, .063, 'c6cdbd')


def porch(k):
    k.wall(CX - 5.14, CX + 5.14, 11.6, 16.92, 6.57, 4.28)
    for a, b in [(CX - 5, CX - 3.02), (CX + 3.02, CX + 5)]:
        k.wall(a - .085, b + .085, 11.6, 16.83, 4.4)
        k.box(a - .083, b + .083, -4, .61, 11.598, 16.83, 'b0a89c',
              skip='n', glow='plinth', foot='6d665c')
        k.box(a, b, .61, 4.44, 11.602, 16.74, STONE, skip='bnt', glow='stone')
        # Inner returns and lintel joints set off the deeper entrance.
        u = b if b < CX else a
        with k.extra():
            k.box(u - .05, u + .05, .62, 4.35, 15.97, 16.25, 'c6bbab',
                  skip='bt', glow='stone')
            for y in [.65, 4.23]:
                k.box(a - .05, b + .05, y, y + .11, 11.61, 16.78,
                      'ebe8e1', skip='n', glow='plinth')
    k.box(CX - 5, CX + 5, 4.44, 6.19, 11.603, 16.74, STONE, skip='bnt', glow='lintel')
    k.box(CX - 5.15, CX + 5.15, 6.18, 6.54, 11.6, 16.92, 'e9e8e3', 'n', top='aaaca2')
    k.box(CX - 3.02, CX + 3.02, 4.348, 4.453, 11.6, 16.66, 'b0ab9e', 'btn')
    slab(k, CX - 3.02, CX + 3.02, 11.62, 16.68, 4.358, 'eee6da', 'soffit', up=False)
    glass_doors(k, CX, .08, 11.6, 3, 4.22, 0)
    with k.extra():
        for s in (-1, 1):
            k.box(CX + 2.86*s - .115, CX + 2.86*s + .115, 4.28, 4.35,
                  11.75, 16.59, '926f43', 't')
            for z in (12.8, 14.95):
                k.box(CX + s*1.63 - .156, CX + s*1.63 + .156, 4.325, 4.369,
                      z - .156, z + .156, '775e43', skip='t')
                slab(k, CX + s*1.63 - .097, CX + s*1.63 + .097, z - .097, z + .097,
                     4.318, 'fff1cc', 'bulb', up=False)
        k.box(CX - 5.04, CX + 5.04, 6.036, 6.094, 11.61, 16.81, 'a89f90', 'n')
        k.box(CX - 2.43, CX + 2.43, 4.8, 5.91, 16.724, 16.842, '674736', 'n')
        for h in (4.856, 5.839):
            quad(k, CX - 2.38, CX + 2.38, h, h + .024, 16.853, 'cca871')
        letters(k, '그림책정원', CX, 5.002, 16.89, .72, 'fff7de', 'letter', weight=.092)
    # The rear entry and upper lobby face Culture Square 815 on the official plan.
    glass_doors(k, CX, 1.34, -6.7, 2.19, 3.37, pi)
    k.box(CX - 2.85, CX + 2.85, 4.91, 5.12, -8.95, -6.69,
          '616c69', '', top='63859a')
    k.wall(CX - 2.85, CX + 2.85, -8.95, -6.68, 5.12, 4.87)
    slab(k, CX - 2.68, CX + 2.68, -8.84, -6.71, 4.894, PARCHMENT, 'soffit', up=False)
    with k.extra():
        for u in (CX - 2.33, CX + 2.33):
            k.beam((u, 5.13, -8.67), (u, 6.01, -6.73), .064, .062, '736e60')
            k.box(u - .114, u + .114, 1.17, 4.9, -6.843, -6.694, 'b69e7a', skip='bts')
        k.box(CX - 1.62, CX + 1.62, 4.862, 4.9, -8.63, -8.56, 'ffeac6', 't', 'bulb')

def flank(k, x, outer, v, w, y, t, edge):
    k.surface([(x, v, y), (x, w, t), (outer, w, edge)])
    k.surface([(x, v, y), (outer, w, edge), (outer, v, edge)])


def approach(k):
    # The treads taper into the side paving at both feet of the granite frame.
    a, b = CX - 2.98, CX + 2.98
    head = 16.75
    end = head + 5 * .4
    k.pad(a, b, 11.59, head, .08, shade='d6cdbf', layer='welcome')
    for i in range(5):
        v = head + i * .4
        y = .08 - .15*i
        k.pad(a, b, v, v + .4, y - .15, shade='d1c5b2', layer='step')
        quad(k, a, b, y - .15, y, v, ['887e6e'] * 2 + ['b0a493'] * 2, 'riser')
        with k.extra():
            quad(k, a, b, y - .053, y - .017, v + .018, 'd2bfa2', 'edge')
    k.pad(a, b, end, 21.31, -.67, -.96)
    for x, out in ((a, a - 2.16), (b, b + 2.16)):
        # Narrow sloping verge, the same level as the nearest stair nosing.
        k.surface([(x, head, .08), (x, end, -.67), (out, end, -.89)])
        k.surface([(x, head, .08), (out, end, -.89), (out, head, -.89)])
        k.surface([(x, end, -.67), (x, 21.31, -.96), (out, end, -.89)])
        for i in range(5):
            v = head + .4*i
            y = .08 - i * .15
            k.face([(x, y, v), (x, y - .15, v + .4), (x, y - .15, v)],
                   '9f927c', (CX - x, 0, 0))
    # The north square is higher than the front garden. A broad landing
    # and splayed corners let the approach merge with both terrain grids.
    a, b = CX - 2.44, CX + 2.44
    k.pad(a, b, -8.81, -6.69, 1.34, shade='d4cebd', layer='welcome')
    k.pad(a, b, -18.66, -8.81, -.09, 1.34)
    for x, out in ((a, a - 2.93), (b, b + 2.93)):
        k.surface([(x, -6.69, 1.34), (x, -8.81, 1.34),
                   (out, -8.81, -.09), (out, -6.69, -.09)])
        flank(k, x, out, -8.81, -18.66, 1.34, -.09, -.09)


def garden(k):
    """Rounded clipped shrubs outside the portico, without the old solid hedge strip."""
    for sign in [-1, 1]:
        x, z = CX + sign * 8.32, 14.76
        k.wall(x - 2.28, x + 2.28, z - 2.26, z + 2.26, 3.33)
        profile = [(1.97, -2.8, '303d25'), (2.29, .28, '384425'),
                   (2.26, 1.34, '4c5b2a'), (1.93, 2.36, '687839'),
                   (1.13, 3.02, '7b8947'), (0, 3.31, '99a154')]
        k.lathe(profile, '425835', 16, x, z, glow='leaves', vary=.06)
        with k.extra():
            # A low, scalloped planting edge follows the garden-facing curve.
            for i in range(8):
                a = (i - 3.5) * .349
                h = .46 + .10 * sin(i*7.38)
                k.lathe([(.45, -1.25, '343f21'), (.52, h-.24, '4a552a'),
                         (.39, h+.044, '617138'), (0, h+.16, '838244')],
                        '50672d', 7, x + sin(a)*2.114, z + cos(a)*2.114,
                        glow='leaves', vary=.12)
    # The former clipped planting on the flanks is broken into individual
    # specimens, with passage between them and a clear view down the axis.
    for x, top in [(-34.1, 7.36), (-25.84, 7.48), (22.91, 7.71), (31.24, 8.18)]:
        z = 12.37
        k.post(x, z, .21, -2.95, top-.69, '64553a', 6, cap=False, r1=.1)
        k.wall(x - .22, x + .22, z - .22, z + .22, top)
        bottom = top - 4.02
        k.wall(x - 1.21, x + 1.21, z - 1.21, z + 1.21, top, bottom - .04)
        k.lathe([(.61, bottom, '2b3b21'), (.88, bottom + .52, '3c5230'),
                 (.66, bottom + 1.5, '38472c'), (.73, top - 1.34, '455636'),
                 (.54, top - .46, '587040'), (.29, top - .152, '6b8248'),
                 (0, top, '839158')], '4e5c31', 7, x, z, glow='leaves', vary=.12)
        with k.extra():
            # Three unevenly pruned crowns. Offset each tier slightly so that
            # their outer contours break up against the grid of the windows.
            for j in range(3):
                h = bottom + .52 + j * 1.028
                width = .993 - j * .069
                phase = x + j * 4.17
                profile = [(.48, -.476, '2c3d23'), (.88, -.341, '324324'),
                           (1, .037, '465c31'), (.907, .316, '596c36'),
                           (.39, .591, '6f8345')]
                rim = None
                for r, y, colour in profile:
                    pts = []
                    for i in range(8):
                        a = phase + tau * i / 8
                        radius = r * (width + .053*sin(i*2.46+y*3.1))
                        pts.append((x + .083*sin(phase) + radius*cos(a),
                                    h + y + .081*sin(a*3.22),
                                    z + .114*cos(phase) + radius*sin(a)))
                    if rim:
                        for i in range(8):
                            k.face([rim[i], rim[i-1], pts[i-1], pts[i]],
                                   [prev, prev, colour, colour], glow='leaves', vary=.076)
                    rim, prev = pts, colour


def main(path):
    k = Hall()
    fabric(k)
    porch(k)
    approach(k)
    garden(k)
    k.bake(path)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1])
