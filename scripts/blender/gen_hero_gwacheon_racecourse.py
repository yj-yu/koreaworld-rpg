"""Seoul racecourse grandstands, Gwacheon. Run build-bespoke.mjs gwacheon-racecourse.

Metres, +X east, Blender +Y north. Two joined stands on their mapped outlines,
both looking east over the track. South: the 1988 stand with two open tiers
under a long white roof with a low ridge. North: the 2002 stand with a glazed
viewing front, blue grey metal eaves round a flat brown roof, green stair heads
and plant decks. Roof layout and colours follow satellite pictures. Six storeys
each. Sections, tiers, facade bays and heights are estimates.
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/gwacheon-racecourse.glb'
SOUTH, JOINT, NORTH = (-4.9, -199.7), (31.9, 19.5), (56.2, 186.4)
BASE = -6
WHITE, PALE, CONC, DARK, INK = 'e3e4e1', 'cfd1cd', 'c3bba9', '7d7e7c', '27333b'
SEATS = ['b9bbb6', 'c6c6bf', 'aeb1ad']


def pieces(pts, size):
    """Triangles of a flat outline, halved until no edge is longer than size.
    Small pieces stay when most of a large sheet is covered by other parts."""
    todo = [[pts[i] for i in t] for t in tessellate_polygon([[Vector((*p, 0)) for p in pts]])]
    out = []
    while todo:
        t = todo.pop()
        k = max(range(3), key=lambda i: hypot(t[i][0]-t[i-1][0], t[i][1]-t[i-1][1]))
        a, b, c = t[k-1], t[k], t[k-2]
        if hypot(a[0]-b[0], a[1]-b[1]) <= size:
            turn = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
            out.append([a, b, c] if turn > 0 else [a, c, b])
            continue
        m = ((a[0]+b[0])/2, (a[1]+b[1])/2)
        todo += [[a, m, c], [m, b, c]]
    return out


class Stand:
    """Local frame: u north along the track front, v back from it, z up."""
    def __init__(self, a, b, depth):
        self.a, self.w, self.d = a, hypot(b[0]-a[0], b[1]-a[1]), depth
        t = atan2(b[1]-a[1], b[0]-a[0])
        self.c, self.s = cos(t), sin(t)

    def at(self, u, v, z):
        return self.a[0]+u*self.c-v*self.s, self.a[1]+u*self.s+v*self.c, z

    def strip(self, mat, color, p, q, u0=0, u1=None):
        """Quad between two section points. Its face is left of the way p to q."""
        u1 = self.w if u1 is None else u1
        c = color if isinstance(color, str) else [color[0]]*2+[color[1]]*2
        mat.face(c, [self.at(u0, *p), self.at(u1, *p), self.at(u1, *q), self.at(u0, *q)])

    def section(self, mat, color, points, u0, u1, edge=None):
        """Solid prism along u from a section that runs up the front and down the back."""
        for p, q in zip(points, points[1:]+points[:1]):
            self.strip(mat, edge or color, p, q, u0, u1)
        mat.face(color, [self.at(u1, *p) for p in points])
        mat.face(color, [self.at(u0, *p) for p in reversed(points)])

    def end(self, u, points, side):
        """End wall over a section, in small pieces. side 1 looks north, -1 south."""
        for t in pieces(points, 9):
            wall.face(PALE, [self.at(u, *p) for p in t[::side]])

    def box(self, mat, color, u0, u1, v0, v1, lo, hi):
        self.section(mat, color, [(v0, lo), (v0, hi), (v1, hi), (v1, lo)], u0, u1)

    def back(self, v, u0, u1):
        return Bay(self.at(u1, v, 0)[:2], self.at(u0, v, 0)[:2])


def tier(s, v, z, rows, run, rise, rng):
    """Stepped terrace with a bench on every row and stairs every 12 m."""
    aisles = round(s.w/12)
    step = s.w/aisles
    for r in range(rows):
        a, h = v+r*run, z+r*rise
        s.strip(wall, (DARK, CONC), (a, h), (a, h+rise))
        s.strip(wall, CONC, (a, h+rise), (a+run, h+rise))
        for i in range(aisles):
            u0, u1 = i*step+.75, (i+1)*step-.75
            c = rng.choice(SEATS)
            s.strip(wall, c, (a+.42, h+rise), (a+.42, h+rise+.42), u0, u1)
            s.strip(wall, c, (a+.42, h+rise+.42), (a+.84, h+rise+.42), u0, u1)
    for i in range(1, aisles):
        for r in range(0, rows, 2):
            a, h = v+r*run, z+(r+1)*rise
            s.strip(wall, 'd8cf9f', (a+.03, h+.02), (a+.2, h+.02), i*step-.7, i*step+.7)
    return v+rows*run, z+rows*rise


def rail(s, v, z, u0=0, u1=None):
    u1 = s.w if u1 is None else u1
    s.box(wall, PALE, u0, u1, v, v+.07, z+1.02, z+1.1)
    s.box(wall, PALE, u0, u1, v+.02, v+.05, z+.5, z+.55)
    n = round((u1-u0)/6)
    for i in range(n+1):
        u = u0+(u1-u0-.08)*i/n
        s.box(wall, PALE, u, u+.08, v, v+.07, z, z+1.05)


def glazing(s, p, q, rng, bay, lit=.3, u0=0, u1=None):
    """Glass band between two section points, mullions standing just in front."""
    u1 = s.w if u1 is None else u1
    n = round((u1-u0)/bay)
    k = (u1-u0)/n
    for i in range(n):
        tint = rng.choice(['5b7785', '66828f', '506c7a', '708b96'])
        s.strip(lamps if rng.random() < lit else glass, (tint, INK), p, q, u0+i*k, u0+(i+1)*k)
        f = [(p[0]-.12, p[1]), (q[0]-.12, q[1])]
        s.strip(wall, WHITE, *f, u0+i*k, u0+i*k+.16)
        s.strip(wall, DARK, *f, u0+(i+.5)*k, u0+(i+.5)*k+.09)
    s.strip(wall, WHITE, (p[0]-.1, p[1]+1.05), (p[0]-.1, p[1]+1.15), u0, u1)


def rear(s, v, top, rng, u0, u1):
    """West side: six storeys of ribbon windows between pale spandrels."""
    face = s.back(v, u0, u1)
    n, floors = round(face.width/8), round(top/4.9)
    bay, step = face.width/n, top/floors
    face.panel(wall, CONC, 0, face.width, BASE, 0)
    for f in range(floors):
        lo = f*step
        sill = .5 if f == 0 else 1.5
        face.panel(wall, [PALE, PALE, WHITE, WHITE], 0, face.width, lo, lo+sill, .25)
        wall.face(PALE, [face.at(0, lo+sill, .25), face.at(face.width, lo+sill, .25),
                         face.at(face.width, lo+sill, 0), face.at(0, lo+sill, 0)])
        face.panel(wall, PALE, 0, face.width, lo+step-.6, lo+step, .25)
        for i in range(n):
            c = rng.choice(['4d646f', '58707b', '475c66'])
            face.panel(lamps if rng.random() < (.6 if f == 0 else .22) else glass, [c, c, INK, INK],
                       i*bay, bay, lo+sill, lo+step-.6)
            face.panel(wall, DARK, (i+.5)*bay-.06, .12, lo+sill, lo+step-.6, .06)
    for i in range(n+1):
        face.ledge(wall, WHITE, min(i*bay, face.width-.6), .6, 0, top, .7)


def gate(s, v, c):
    """Entrance hall in front of the west side, with a flat canopy."""
    f = s.back(v, c-14, c+14)
    f.ledge(wall, WHITE, 0, 28, 5.4, 6.4, 7)
    f.ledge(lamps, 'dcc79a', 2, 24, 5.3, 5.42, 6.4)
    for i in range(5):
        x, y, _ = f.at(1+i*6.5, 0, 6.2)
        for side in bays([(x-.35, y-.35), (x+.35, y-.35), (x+.35, y+.35), (x-.35, y+.35)]):
            side.panel(wall, PALE, 0, side.width, BASE, 5.4)
    f.panel(lamps, 'a08c67', 2, 24, .1, 3.6, .3)
    for i in range(13):
        f.panel(wall, DARK, 2+i*24/12-.06, .12, 0, 4.4, .34)
    f.panel(wall, DARK, 2, 24, 2.6, 2.75, .36)


def cap(s, color, u0, u1, v0, v1, lo, hi, top=None, kerb=.35):
    """Raised roof block with a kerb and a coloured deck inside it."""
    s.box(wall, color, u0, u1, v0, v1, lo, hi)
    s.box(wall, WHITE, u0-.12, u1+.12, v0-.12, v1+.12, hi-.7, hi)
    if top:
        s.strip(wall, top, (v0+kerb, hi+.02), (v1-kerb, hi+.02), u0+kerb, u1-kerb)


def coolers(s, u, v, n, m, z, step=2.6):
    """Bank of air handling units on a low steel frame."""
    for i in range(n):
        for j in range(m):
            a, b = u+i*step, v+j*step
            s.box(wall, 'aeb4b4', a, a+step*.78, b, b+step*.78, z+.3, z+1.9)
            s.strip(wall, '454c50', (b+.35, z+1.92), (b+step*.78-.35, z+1.92), a+.35, a+step*.78-.35)


def south_stand():
    s, rng = Stand(SOUTH, JOINT, 49.2), Random(8)
    s.strip(wall, CONC, (0, BASE), (0, 1))
    s.strip(wall, CONC, (0, 1), (1, 1))
    v, z = tier(s, 1, 1, 14, .95, .42, rng)
    rail(s, .1, 1)
    s.strip(wall, CONC, (v, z), (18, z))
    glazing(s, (18, z), (18, 12.4), rng, 6, .45)
    # Upper tier with its parapet, above the glazed concourse.
    s.strip(wall, (DARK, CONC), (18, 12.4), (11, 12.9))
    s.strip(wall, (PALE, WHITE), (11, 12.9), (11, 14.8))
    s.strip(wall, WHITE, (11, 14.8), (11.4, 14.8))
    s.strip(wall, CONC, (11.4, 14.8), (11.4, 14))
    s.strip(wall, CONC, (11.4, 14), (12.4, 14))
    v2, z2 = tier(s, 12.4, 14, 12, .95, .52, rng)
    s.strip(wall, CONC, (v2, z2), (25, z2))
    glazing(s, (25, z2), (25.4, 28), rng, 6, .3)
    s.strip(wall, WHITE, (25.4, 28), (25.4, 32))
    # The back block carries the plant deck. A low arcade runs along the west.
    s.strip(wall, 'c9c9c4', (25.4, 31.4), (40.5, 31.4))
    s.box(wall, WHITE, 0, s.w, 40.2, 40.6, 31, 32.3)
    rear(s, 40.5, 31.4, rng, 0, s.w)
    rear(s, 49.2, 9.8, rng, 0, s.w)
    s.strip(wall, 'b9b9b3', (40.5, 9.8), (49.2, 9.8))
    for c in (40, 111, 182):
        gate(s, 49.2, c)
    body = [(0, BASE), (0, 1), (v, z), (18, z), (18, 12.4), (11, 12.9), (11, 14), (v2, z2), (25, z2), (25.4, 28), (25.4, 32), (40.5, 32), (40.5, BASE)]
    arcade = [(40.5, BASE), (40.5, 9.8), (49.2, 9.8), (49.2, BASE)]
    for part in (body, arcade):
        s.end(0, part, -1)
        s.end(s.w, part, 1)
    # Long white metal roof with a low ridge, on frames 10 m apart.
    roof = [(2.6, 34.3), (2.6, 34.8), (13.5, 36.3), (25.8, 34.9), (25.8, 34.3), (13.5, 35.6)]
    s.section(wall, 'f1f1ee', roof, -.6, s.w+.6)
    n = 22
    for i in range(n+1):
        u = .4+(s.w-.8)*i/n
        s.section(wall, WHITE, [(3.2, 33.6), (3.2, 34.4), (13.5, 35.65), (25, 34.4), (25, 31.4), (24.2, 31.4), (22.6, 33.2), (13.5, 34.3)], u-.22, u+.22)
        s.box(wall, 'c9ccca', u-.12, u+.12, 1.2, 2.7, 34.45, 34.65)       # lamp arm over the eaves
        s.box(lamps, 'e6e2d0', u-.5, u+.5, 1., 1.5, 34.3, 34.5)
        if i < n:
            s.strip(wall, 'dcdedc', (2.8, 34.85), (13.5, 36.33), u+5, u+5.18)
            s.strip(wall, 'dcdedc', (13.5, 36.33), (25.6, 34.95), u+5, u+5.18)
    s.box(wall, 'b9bdbc', 0, s.w, 2.3, 2.6, 34.2, 34.75)                   # eaves gutter
    s.box(wall, 'd0d2cf', 0, s.w, 25.8, 26.3, 31.4, 34.9)
    for u, w, v0, d, h in ((55, 14, 33, 7.4, 3.6), (108, 15.5, 29.5, 11, 3.8), (164, 14, 33.2, 7.2, 3.6), (204, 9, 30, 9, 3)):
        cap(s, 'e8e8e4', u, u+w, v0, v0+d, 31.4, 31.4+h, 'd7d8d4')
    for u in (6, 36, 76, 98, 136, 188):
        coolers(s, u, 31, 2, 2, 31.4)
    for u in (24, 88, 150, 180):
        s.box(wall, 'dfe0dc', u, u+3, 28, 38, 31.4, 32.6)
    return s


def north_stand():
    s, rng = Stand(JOINT, NORTH, 69), Random(21)
    U, D, TOP = 25.5, 69, 30.5          # the wide block starts north of the link
    s.strip(wall, CONC, (0, BASE), (0, 1))
    s.strip(wall, CONC, (0, 1), (1, 1))
    v, z = tier(s, 1, 1, 12, .95, .42, rng)
    rail(s, .1, 1)
    s.strip(wall, CONC, (v, z), (18, z))
    # Five glazed floors lean back, each behind an open balcony.
    levels = [z, 10.6, 15.2, 19.8, 24.6, 29.6]
    for i, (lo, hi) in enumerate(zip(levels, levels[1:])):
        p, q = (15.5+i*.7, lo), (16.2+i*.7, hi)
        glazing(s, p, q, rng, 5.6, .4, U)
        if i:
            s.section(wall, WHITE, [(p[0]-3, lo-.55), (p[0]-3, lo+.1), (p[0]+.2, lo+.1), (p[0]+.2, lo-.8)], U, s.w)
            rail(s, p[0]-2.95, lo+.1, U)
    rear(s, D, TOP, rng, U, s.w)
    for c in (66, 126):
        gate(s, D, c)
    body = [(0, BASE), (0, 1), (v, z), (15.5, z), (19, TOP), (D, TOP), (D, BASE)]
    s.end(s.w, body, 1)
    s.end(U, body, -1)
    end = Bay(s.at(s.w, 20, 0)[:2], s.at(s.w, D, 0)[:2])
    for f in range(6):
        for i in range(8):
            c = rng.choice(['4d646f', '58707b', '475c66'])
            end.panel(lamps if rng.random() < .25 else glass, [c, c, INK, INK], 2+i*5.8, 4.4, 1.6+f*4.9, 4.2+f*4.9, .05)
        end.ledge(wall, WHITE, 0, end.width, 4.6+f*4.9, 5+f*4.9, .3)
    # Blue grey metal eaves on both long sides of a flat brown roof.
    metal, seam = '93a3ba', '7f8fa6'
    east = [(2.8, 32), (2.8, 32.9), (12.5, 35.2), (12.5, 31.6)]
    west = [(64.5, 31.6), (64.5, 35), (73, 33.2), (73, 32.2)]
    for part in (east, west):
        s.section(wall, metal, part, U-.8, s.w+1.2)
    s.box(wall, 'dfe3e6', U-.8, s.w+1.2, 2.5, 2.8, 31.9, 33.1)
    for i in range(24):
        u = U+3+i*(s.w-U-5)/23
        s.strip(wall, seam, (2.9, 32.95), (12.5, 35.22), u, u+.16)
        s.section(wall, WHITE, [(4, 31.6), (4, 32.1), (12.5, 31.7), (18.2, 30), (18.2, 28.6), (12.5, 30.9)], u-.16, u+.16)
        if i % 2 == 0:
            s.box(lamps, 'e6e2d0', u+1.5, u+4.5, 4, 4.4, 31.85, 32.02)
            s.box(wall, WHITE, u-.1, u+.1, 10.4, 12.2, 34.9, 35.6)
    for u0, u1 in ((U+1.5, 51), (80, 121)):       # louvre rows in the west eaves
        k = round((u1-u0)/2.4)
        for i in range(k):
            u = u0+(u1-u0)*i/k
            s.section(wall, '39424f', [(65, 34.95), (65, 35.5), (72.6, 33.9), (72.6, 33.35)], u, u+1.25)
    main = (52, 152)
    s.box(wall, 'd9d9d2', *main, 12.5, 64.5, TOP, 35.6)
    s.strip(wall, '706c5a', (12.5, 35.63), (64.5, 35.63), *main)
    s.strip(wall, 'b9b6a6', (12.9, 35.66), (64.1, 35.66), 98, 98.35)
    s.strip(wall, '6f9b80', (46, 35.65), (56, 35.65), 53, 58)
    for u in (59, 125):                            # stair heads with green decks
        cap(s, 'cfd3cb', u, u+12.4, 46.5, 64.8, 35.6, 38.6, '86bf9c')
    # Open plant decks at both ends of the brown roof.
    s.strip(wall, 'e7e7e3', (12.5, 31.7), (64.5, 31.7), U, main[0])
    s.box(wall, 'dadbd7', U-.4, U, 12.5, 64.5, TOP, 32.8)
    s.box(wall, 'dadbd7', U, main[0], 38, 38.5, 31.7, 33)
    for u, w in ((29, 27), (29, 49), (39, 27), (39, 49)):
        coolers(s, u, w, 3, 3, 31.7)
    cap(s, 'e3e4e0', 45, 51.5, 54, 60, 31.7, 34.2, '86bf9c')
    s.strip(wall, '79b08f', (12.5, 31.7), (64.5, 31.7), main[1], s.w)
    s.box(wall, 'dadbd7', s.w-.1, s.w+.3, 12.5, 64.5, TOP, 32.8)
    cap(s, 'cfd3cb', 153.5, 168.2, 22, 38, 31.7, 37.2, '86bf9c')
    cap(s, 'cfd3cb', 153.5, 160, 13.5, 20, 31.7, 33.6, '86bf9c')
    coolers(s, 154, 41, 2, 3, 31.7, 3)
    coolers(s, 162, 44, 2, 5, 31.7, 3)
    s.strip(wall, WHITE, (12.5, TOP), (64.5, TOP), U, s.w)


def link(s):
    """Stepped white hall between the two stands, set in front of the north one."""
    n = Stand(JOINT, NORTH, 69)
    rng = Random(5)
    rear(n, 48, 26, rng, 0, 26.5)
    n.box(wall, WHITE, 1.4, 25.4, 24, 48, 20, 27)
    n.strip(wall, 'e9e9e5', (24.4, 27.03), (47.6, 27.03), 1.8, 25)
    side = Bay(n.at(1.4, 48, 0)[:2], n.at(1.4, 24, 0)[:2])
    side.panel(wall, PALE, 0, side.width, BASE, 20)
    cap(n, 'd9dad5', 6, 19, 26, 46, 27, 31.6, '6b675c')
    # Terraced glass front with a white frame at every step.
    steps = [(16.5, 5.9, 11), (18.5, 11, 16), (20.5, 16, 21), (22.5, 21, 27)]
    for i, (v, lo, hi) in enumerate(steps):
        glazing(n, (v, lo), (v, hi), rng, 5, .4, 1.4, 25.4)
        n.box(wall, WHITE, 1.4, 25.4, v-.7, v+2.2, hi-.5, hi)
        rail(n, v-.6, hi, 1.4, 25.4)
    for u in (1.2, 24.9):
        n.section(wall, WHITE, [(15.8, BASE), (15.8, 11.4), (18, 16.4), (20, 21.4), (22, 27.6), (24, 27.6), (24, BASE)], u, u+.7)


def build():
    global wall, glass, lamps
    bpy.ops.wm.read_factory_settings(use_empty=True)
    wall = Finish('Painted concrete and steel', .74, .03)
    glass = Finish('Viewing glass', .28, .28)
    lamps = Finish('Lounge glow', .35, .1, (.8, .62, .38))
    link(south_stand())
    north_stand()
    for finish in (wall, glass, lamps):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True, export_vertex_color='ACTIVE',
                              export_texcoords=False, export_extras=True, export_animations=False)
