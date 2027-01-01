"""National Palace Museum of Korea (국립고궁박물관), Gyeongbokgung, Jongno-gu, Seoul.

Output: public/models/heroes/national-palace-museum.glb (origin 37.576591, 126.974975, ry +0.022 rad).
Usage (repository root):
  python scripts/blender/gen_a71_national_palace_museum.py                  build, compress and install
  python scripts/blender/gen_a71_national_palace_museum.py -- /tmp/x.glb    raw file for inspection

Known facts
  - The museum uses the former building of the National Museum inside Gyeongbokgung. It opened on
    15 August 2005 and all three floors on 28 November 2007: basement, first and second floor
    (encykorea.aks.ac.kr/Article/E0069253, mediahub.seoul.go.kr/archives/2012932).
  - Outline: the 42-point building outline used by the earlier model (main block, north-east wing,
    south-east entrance hall, east portico). Ground: the game height model, falling from +2.5 m in
    the north-west to -4 m in the east. The lower floor therefore shows on the east side.

Estimates (no drawing or measured photograph was available): every height, the number of bays and
columns, window pattern, the tiled roof band round a flat roof, the raised hall in the middle, the
stairs and the place of the sign. The outer heights follow the colliders in landmarks-meta.json.
The sign carries the name of the museum only.

Meshes: NPM_Pale_Granite (stone, metal and trim), NPM_Giwa_Dark_Slate, NPM_Bronze_Glass,
NPM_Heritage_Warm_Glow and NPM_Gallery_Clerestory_Glow (window panes, lit after sunset).
Textures: only the shared pictures tex/palace-atlas.jpg and tex/palace-giwa.jpg, by external uri.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import gen_palaces as gp  # noqa: E402
from gen_hero_bugak_palgakjeong import bar, reset, rib, ridge, write_glb  # noqa: E402
from hero_output import export_hero  # noqa: E402

# Factors on the shared ashlar picture (warm grey) and plain colours of the same stone
ASH, ASH_B, ASH_LOW = 0xd6dadf, 0xccd0d5, 0xa9afb6
STONE, STONE_T, STONE_D = 0xbfbab0, 0xcac6bd, 0x9f9a90
PLASTER, BRONZE, STEEL, ROOFING = 0xb3aea4, 0x2b2d2f, 0x83888b, 0x7d7c78
PANE, PANE_UP, GLASS_C = 0x38434b, 0x414c54, 0x27323b

DECK, ROW, WALL0 = 2.8, 1.2, 3.8          # terrace level, height of two stone courses, foot of the walls
HALL, PORCH = .4, .2                      # floors of the entrance hall and of the east portico
SOFFIT, EAVE, OVER, RUN, RISE, FLAT = 15.6, 16.0, 2.6, 7.6, 2.9, 17.9
PITCH = .88                               # tile rows are drawn about twice as wide as real ones to save triangles
F0 = gp.Frame(0, 0, 0)

WALLS = [(-45.6, 28.9), (38, 28.9), (38, -21.2), (47, -21.2), (47, -41.8), (9.2, -41.8), (9.2, -36.3), (-45.6, -36.3)]
ROOF = [(-1.6, 42.7), (30.4, 42.7), (30.4, 28.9), (38, 28.9), (38, 6.8), (42.6, 6.8), (42.6, -13.6), (38, -13.6),
        (38, -21.2), (47, -21.2), (47, -41.8), (9.2, -41.8), (9.2, -36.3), (-45.6, -36.3), (-45.6, 28.9), (-1.6, 28.9)]
CROWN = (-3.8, -3.7, 26., 10.)            # raised hall in the middle: centre and half sizes
GLASS, CLERE = gp.Acc(), gp.Acc()


class Edge:
    """Wall line seen from outside: s along it, d outwards."""

    def __init__(self, a, b):
        self.a, self.L = a, math.dist(a, b)
        self.t = ((b[0] - a[0]) / self.L, (b[1] - a[1]) / self.L)
        self.n = (-self.t[1], self.t[0])

    def p(self, s, y, d=0.):
        return (self.a[0] + self.t[0] * s + self.n[0] * d, y, self.a[1] + self.t[1] * s + self.n[1] * d)

    def v(self, dt=0., up=0., dn=0.):
        return (self.t[0] * dt + self.n[0] * dn, up, self.t[1] * dt + self.n[1] * dn)

    def quad(self, s0, s1, y0, y1, d, col, reg=None, acc=None):
        q = [self.p(s0, y0, d), self.p(s1, y0, d), self.p(s1, y1, d), self.p(s0, y1, d)]
        if reg: gp.ATL.poly(q, col, reg, self.v(dn=1))
        else: gp._wpoly(acc or gp.ATL, q, col, self.v(dn=1))

    def flat(self, s0, s1, d0, d1, y, col, up=1):
        gp._wpoly(gp.ATL, [self.p(s0, y, d0), self.p(s1, y, d0), self.p(s1, y, d1), self.p(s0, y, d1)], col, (0, up, 0))

    def side(self, s, d0, d1, y0, y1, col, g, reg=None):
        q = [self.p(s, y0, d0), self.p(s, y0, d1), self.p(s, y1, d1), self.p(s, y1, d0)]
        if reg: gp.ATL.poly(q, col, reg, self.v(dt=g))
        else: gp._wpoly(gp.ATL, q, col, self.v(dt=g))

    def block(self, s0, s1, y0, y1, d0, d1, col, parts='fstb'):
        if 'f' in parts: self.quad(s0, s1, y0, y1, d1, col)
        if 's' in parts: self.side(s0, d0, d1, y0, y1, col, -1); self.side(s1, d0, d1, y0, y1, col, 1)
        if 't' in parts: self.flat(s0, s1, d0, d1, y1, col)
        if 'b' in parts: self.flat(s0, s1, d0, d1, y0, col, -1)


def edges(poly): return [Edge(a, b) for a, b in zip(poly, poly[1:] + poly[:1])]


def grown(poly, d):
    """The same outline moved outwards by d (right angles only)."""
    e = edges(poly)
    return [(p[0] + d * (e[i - 1].n[0] + e[i].n[0]), p[1] + d * (e[i - 1].n[1] + e[i].n[1])) for i, p in enumerate(poly)]


def ashlar(s0, s1, k): return [gp.uvr('ashlar', s / 4.6 + k * .37, v) for s, v in ((s0, .06), (s1, .06), (s1, .97), (s0, .97))]
def shaft(y0, y1, k=0.): return [gp.uvr('ashlar', y / 4.6 + k, v) for y, v in ((y0, .58), (y0, .96), (y1, .96), (y1, .58))]


def masonry(e, y0, rows, holes=(), s0=0., s1=None, cols=(ASH, ASH_B)):
    """Coursed granite with openings (s0, s1, row0, row1)."""
    s1 = e.L if s1 is None else s1
    for r in range(rows):
        cuts, s = [], s0
        for h in sorted(holes):
            if h[2] <= r < h[3]:
                cuts.append((s, h[0]))
                s = h[1]
        for a, b in cuts + [(s, s1)]:
            if b - a > .01: e.quad(a, b, y0 + ROW * r, y0 + ROW * (r + 1), 0, cols[r % 2], ashlar(a, b, r))


def window(e, s0, s1, y0, y1, acc, col, deep=.38, bays=3, bars=(.7,), sill=True):
    """Pane set back in the stone, with frame, mullions and transoms."""
    for s, g in ((s0, 1), (s1, -1)): e.side(s, -deep, 0, y0, y1, STONE_D, g)
    e.flat(s0, s1, -deep, 0, y1, STONE_D, -1)
    if sill: e.block(s0 - .1, s1 + .1, y0 - .16, y0 + .02, -deep, .1, STONE_T, 'ft')
    else: e.flat(s0, s1, -deep, 0, y0, STONE_D)
    e.quad(s0, s1, y0, y1, -deep, col, acc=acc)
    for i in range(bays + 1):
        s, w = s0 + (s1 - s0) * i / bays, .05
        a, b = max(s0, s - w), min(s1, s + w)
        e.quad(a, b, y0, y1, .09 - deep, BRONZE)
        if i: e.side(a, -deep, .09 - deep, y0, y1, BRONZE, -1)
        if i < bays: e.side(b, -deep, .09 - deep, y0, y1, BRONZE, 1)
    for y in [y0 + .05, y1 - .05] + [y0 + (y1 - y0) * f for f in bars]:
        e.block(s0, s1, y - .05, y + .05, -deep, .08 - deep, BRONZE, 'ft')


def facade(a, b, bays, lower):
    """One wall between two corners: piers, panels or windows below, gallery windows above."""
    e, holes = Edge(a, b), []
    w = e.L / bays
    half = min(1.6, w / 2 - .85)
    for i in range(bays):
        c = w * (i + .5)
        holes += [(c - half, c + half, 1, 4), (c - half, c + half, 6, 8)]
    masonry(e, WALL0, 9, holes)
    for s0, s1, r0, r1 in holes:
        y0, y1 = WALL0 + ROW * r0, WALL0 + ROW * r1
        if r0 == 6: window(e, s0, s1, y0, y1, CLERE, PANE_UP, bays=2, bars=())
        elif lower: window(e, s0, s1, y0, y1, GLASS, GLASS_C, bars=(.72,))
        else:                                                    # sunk stone panel
            for s, g in ((s0, 1), (s1, -1)): e.side(s, -.16, 0, y0, y1, STONE_D, g)
            e.flat(s0, s1, -.16, 0, y1, STONE_D, -1)
            e.flat(s0, s1, -.16, 0, y0, STONE_T)
            for r in range(r0, r1): e.quad(s0, s1, WALL0 + ROW * r, WALL0 + ROW * (r + 1), -.16, 0xc4c6c8, ashlar(s0, s1, r + .4))
    for i in range(bays + 1):                                    # piers
        c = min(e.L - .45, max(.45, w * i))
        e.quad(c - .45, c + .45, DECK + .9, 14.7, .42, ASH, shaft(DECK + .9, 14.7, i * .3))
        for s, g in ((c - .45, -1), (c + .45, 1)): e.side(s, 0, .42, DECK + .9, 14.7, ASH_B, g, shaft(DECK + .9, 14.7, i * .3))
        e.block(c - .55, c + .55, DECK, DECK + .9, 0, .54, STONE_T, 'fst')
        e.block(c - .55, c + .55, 14.3, 14.7, 0, .54, STONE_T, 'fsb')


def course(poly, y0, y1, d0, d1, col, parts='ftb'):
    """Moulding all round an outline."""
    a, b = grown(poly, d0), grown(poly, d1)
    for i, e in enumerate(edges(b)):
        j = (i + 1) % len(b)
        if 'f' in parts: e.quad(0, e.L, y0, y1, 0, col)
        for on, y, up in (('t', y1, 1), ('b', y0, -1)):
            if on in parts: gp._wpoly(gp.ATL, [(p[0], y, p[1]) for p in (a[i], a[j], b[j], b[i])], col, (0, up, 0))


# ------------------------------------------------------------------------------------------- roofs
def tiled_band(poly, over, run, rise, y0, up, soffit, wall_y, rafters, segs=2, span=None, tile_ends=True):
    """Tiled slope round an outline, with hips, valleys, curved eaves, soffit and rows of convex tiles."""
    span = span or run
    eave = grown(poly, over)
    E = edges(eave)
    n = len(E)
    convex = [E[i - 1].t[0] * E[i].t[1] - E[i - 1].t[1] * E[i].t[0] < 0 for i in range(n)]
    prof = lambda d: rise * (.6 * d / span + .4 * (d / span) ** 2)

    def P(i, s, d):
        e = E[i]
        a, b = (d if convex[i] else -d), e.L - (d if convex[(i + 1) % n] else -d)
        y, reach = y0 + prof(d), min(9., e.L / 2)
        for on, dist in ((convex[i], s - a), (convex[(i + 1) % n], b - s)):
            if on: y += up * max(0., 1 - max(0., dist) / reach) ** 2.4 * max(0., 1 - d / run) ** 2
        return e.p(s, y, -d)

    for i, e in enumerate(E):
        k = (i + 1) % n
        lo, hi = (lambda d: d if convex[i] else -d), (lambda d: e.L - (d if convex[k] else -d))
        cut = sorted(set([0., 1.] + ([min(.45, q / e.L) for q in (1.6, 4.2, 9.)] if convex[i] else []) + ([1 - min(.45, q / e.L) for q in (1.6, 4.2, 9.)] if convex[k] else [])))
        for j in range(segs):
            d0, d1 = run * j / segs, run * (j + 1) / segs
            for f, g in zip(cut, cut[1:]):
                q = [(lo(d) + (hi(d) - lo(d)) * h, d) for h, d in ((f, d0), (g, d0), (g, d1), (f, d1))]
                gp.GIWA.poly([P(i, *c) for c in q], gp.C_GIWA, [(s / (4 * PITCH), d * 1.08 / 2.1) for s, d in q], e.v(up=3, dn=1), smooth=True)
        # eave edge and soffit
        wall = edges(poly)[i]
        for f, g in zip(cut, cut[1:]):
            A, B = P(i, f * e.L, 0), P(i, g * e.L, 0)
            down = lambda p, h: (p[0], p[1] - h, p[2])
            u = [(h * e.L / (PITCH / 2) - .5) / 16 for h in (f, g)]
            if tile_ends:
                gp.ATL.poly([down(A, .22), down(B, .22), down(B, -.05), down(A, -.05)], gp.C_WHITE,
                            [gp.uvr('tileend', u[0], 0), gp.uvr('tileend', u[1], 0), gp.uvr('tileend', u[1], 1), gp.uvr('tileend', u[0], 1)], e.v(dn=1))
            back = lambda h, y: (lambda p: (p[0], P(i, h * e.L, 0)[1] - y, p[2]))(e.p(h * e.L, 0, -.16))
            gp._wpoly(gp.ATL, [down(A, .22), down(B, .22), back(g, .22), back(f, .22)], STONE_D, (0, -1, 0))
            gp._wpoly(gp.ATL, [back(f, .42), back(g, .42), back(g, .22), back(f, .22)], STONE_T, e.v(dn=1))
            a, b = wall.p(f * wall.L, wall_y), wall.p(g * wall.L, wall_y)
            gp._wpoly(gp.ATL, [back(f, .42), back(g, .42), b, a], PLASTER, (0, -1, 0))
        m = round(wall.L / rafters)
        for j in range(m):                                       # concrete rafters under the eave
            s = wall.L * (j + .5) / m
            f = s / wall.L * e.L
            o = P(i, f, 0)
            q = e.p(f, 0, -.2)
            bar(wall.p(s, wall_y + .02), (q[0], o[1] - .4, q[2]), .24, .2, STONE_T, 'bse')
        # rows of convex tiles between the hips and valleys
        q = 0 if convex[i] else -int(run / PITCH)
        while True:
            s = (q + .5) * PITCH
            q += 1
            if s > e.L + (0 if convex[k] else run): break
            d0 = max(0., 0. if convex[i] else -s, 0. if convex[k] else s - e.L)
            d1 = min(run, s if convex[i] else run, e.L - s if convex[k] else run)
            if d1 - d0 < .5: continue
            steps = 2 if d1 - d0 > run * .45 else 1
            rib([P(i, s, d0 + (d1 - d0) * j / steps) for j in range(steps + 1)], (e.t[0], 0, e.t[1]), .38, .17)
    for i in range(n):                                           # hips, and trough tiles in the valleys
        path = [P(i, run * j / segs if convex[i] else -run * j / segs, run * j / segs) for j in range(segs + 1)]
        if convex[i]: ridge(path, .2, .42)
        else: ridge([(p[0], p[1] - .02, p[2]) for p in path], .22, .07, 0x4a4e52, 0x4a4e52)
    return grown(eave, -run), y0 + prof(run)


def roofs():
    inner, y = tiled_band(ROOF, OVER, RUN, RISE, EAVE, .5, SOFFIT, SOFFIT + .02, 2.9)
    for e in edges(inner):
        ridge([e.p(-.1, y), e.p(e.L / 2, y), e.p(e.L + .1, y)], .26, .55)
        gp._wpoly(gp.ATL, [e.p(0, FLAT, -.2), e.p(e.L, FLAT, -.2), e.p(e.L, y, -.2), e.p(0, y, -.2)], PLASTER, e.v(dn=-1))
    gp._wpoly(gp.ATL, [(x, FLAT, z) for x, z in grown(inner, -.1)], ROOFING, (0, 1, 0))
    # raised hall with a band of windows and a hipped and gabled roof
    cx, cz, a, b = CROWN
    box = [(cx - a, cz + b), (cx + a, cz + b), (cx + a, cz - b), (cx - a, cz - b)]
    for e in edges(box):
        e.quad(0, e.L, FLAT, 18.25, .1, STONE)
        e.flat(0, e.L, 0, .1, 18.25, STONE_T)
        e.quad(0, e.L, 18.25, 19.1, 0, PANE_UP, acc=CLERE)
        e.quad(0, e.L, 19.1, 19.3, .08, STONE_T)
        m = round(e.L / 3.4)
        for i in range(m + 1): e.block(e.L * i / m - .09, e.L * i / m + .09, 18.25, 19.1, 0, .08, BRONZE if 0 < i < m else STONE, 'fs')
    half = b + 2.5
    y0 = 19.6
    inner, y = tiled_band(box, 2.5, 8.6, 3.6, y0, .45, 19.3, 19.3, 3.4, span=half)
    peak = y0 + 3.6
    gx = a + 2.5 - 8.6
    for sg in (1, -1):                                           # upper slopes above the gables
        z0 = half - 8.6
        q = [(cx - gx * sg, y, cz + sg * z0), (cx + gx * sg, y, cz + sg * z0), (cx + gx * sg, peak, cz), (cx - gx * sg, peak, cz)]
        gp.GIWA.poly(q, gp.C_GIWA, [(0, 4.4), (2 * gx / (4 * PITCH), 4.4), (2 * gx / (4 * PITCH), 6.4), (0, 6.4)], (0, 3, sg))
        for j in range(int(2 * gx / PITCH)):
            x = cx - gx + (j + .5) * PITCH
            rib([(x, y, cz + sg * z0), (x, peak, cz)], (1, 0, 0), .38, .17)
        g = sg * (gx - .5)
        gp.ATL.poly([(cx + g, y - .3, cz - z0), (cx + g, y - .3, cz + z0), (cx + g, peak - .05, cz)], ASH_B,
                    [gp.uvr('ashlar', 0, .06), gp.uvr('ashlar', 1.6, .06), gp.uvr('ashlar', .8, .97)], (sg, 0, 0))
        for s in (1, -1): ridge([(cx + sg * gx, y, cz + s * z0), (cx + sg * gx, (y + peak) / 2, cz + s * z0 / 2), (cx + sg * gx, peak, cz)], .2, .4)
    ridge([(cx - gx - .3, peak + .12, cz), (cx - gx + 2, peak, cz), (cx + gx - 2, peak, cz), (cx + gx + .3, peak + .12, cz)], .32, .6)
    # plant on the flat roof
    for x, z, w, d, h in ((-32, 20, 5, 3, 1.3), (-32, -26, 6, 3, 1.2), (28, -28, 5, 3.4, 1.2), (24, 18, 3, 3, 1.1)):
        gp.box(F0, x - w / 2, x + w / 2, z - d / 2, z + d / 2, FLAT, FLAT + h, STEEL, topcol=0x6d7173)
        for i in range(4): gp.box(F0, x - w / 2 + .4, x + w / 2 - .4, z + d / 2, z + d / 2 + .05, FLAT + .25 + .22 * i, FLAT + .35 + .22 * i, BRONZE)
    for x in (-24, -8, 8):
        gp.box(F0, x - 3, x + 3, 13, 16, FLAT, FLAT + .4, STONE, topcol=GLASS_C)


# ------------------------------------------------------------------------------------- base and walls
def terrace():
    low = -4.6
    for i, e in enumerate(edges(grown(WALLS, .4))):
        holes = []
        if i == 1:                                               # the lower floor looks out where the ground falls away
            holes = [(2.6 + 4.4 * j, 4.9 + 4.4 * j, 2, 4) for j in range(4)]
        masonry(e, low, 6, holes, cols=(ASH_LOW, 0xa1a7ae))
        for s0, s1, r0, r1 in holes: window(e, s0, s1, low + ROW * r0, low + ROW * r1, GLASS, GLASS_C, bays=2, bars=())
    course(WALLS, 2.6, DECK, 0, .5, STONE_T)
    course(WALLS, DECK, WALL0, 0, .2, STONE, 'ft')
    course(WALLS, 9.0, 9.45, 0, .24, STONE_T)
    course(WALLS, 14.6, 15.1, 0, .16, STONE_T)
    course(WALLS, 15.1, SOFFIT + .1, 0, .3, STONE, 'fb')


def walls():
    for a, b, bays, lower in (
            ((-45.6, 28.9), (-1.6, 28.9), 10, True), ((30.4, 28.9), (38, 28.9), 2, True), ((38, 28.9), (38, 6.8), 5, True),
            ((38, -13.6), (38, -21.2), 2, False), ((38, -21.2), (47, -21.2), 2, True), ((47, -21.2), (47, -41.8), 5, False),
            ((47, -41.8), (9.2, -41.8), 9, False), ((9.2, -41.8), (9.2, -36.3), 1, False), ((9.2, -36.3), (-45.6, -36.3), 12, False),
            ((-45.6, -36.3), (-45.6, 28.9), 14, False)):
        facade(a, b, bays, lower)
    for a, b in (((-1.6, 28.9), (1.2, 28.9)), ((27.6, 28.9), (30.4, 28.9)), ((38, 6.8), (38, 5.6)), ((38, -12.4), (38, -13.6))):
        masonry(Edge(a, b), WALL0, 9)


def pier(x, z, y0, y1, r):
    """Square granite column with a base, joints and a stepped capital."""
    gp.box(F0, x - r - .22, x + r + .22, z - r - .22, z + r + .22, y0, y0 + .35, STONE_T)
    gp.box(F0, x - r - .1, x + r + .1, z - r - .1, z + r + .1, y0 + .35, y0 + .6, STONE)
    for e in edges([(x - r, z + r), (x + r, z + r), (x + r, z - r), (x - r, z - r)]):
        e.quad(0, e.L, y0 + .6, y1 - .6, 0, ASH, shaft(y0 + .6, y1 - .6, x * .13 + z * .07))
    for a, b, k in ((.6, .32, .1), (.32, 0, .24)):
        gp.box(F0, x - r - k, x + r + k, z - r - k, z + r + k, y1 - a, y1 - b, STONE_T, top=False, bottom=True)


def curtain(e, y0, y1, bays, doors=()):
    """Glazed front in storeys: lit panes at the floors people use, dark glass and a spandrel between."""
    lv = [y0, y0 + 3., y0 + 3.7, y0 + 7.2, y0 + 8.1, y0 + 11.4, y1]
    for k, (a, b) in enumerate(zip(lv, lv[1:])):
        if k == 3: e.block(0, e.L, a, b, 0, .06, 0x4a4d4e, 'ft')
        elif k in (1, 5): e.quad(0, e.L, a, b, 0, GLASS_C, acc=GLASS)
        else: e.quad(0, e.L, a, b, 0, PANE, acc=gp.GLOW)
    for i in range(bays + 1):
        s = e.L * i / bays
        e.block(s - .09, s + .09, y0, y1, 0, .24, BRONZE, 'fs')
        if i < bays:
            for f in ((1 / 3, 2 / 3) if i not in doors else ()):
                e.block(s + e.L / bays * f - .035, s + e.L / bays * f + .035, y0, y1, 0, .12, BRONZE, 'fs')
    for y in lv[1:-1] + [y0 + 5.4, y0 + 9.7]: e.block(0, e.L, y - .06, y + .06, 0, .14, BRONZE, 'ftb')
    e.block(0, e.L, y0, y0 + .14, 0, .14, BRONZE, 'ft')
    for i in doors:                                              # pairs of glass doors with pull handles
        a, b = e.L * i / bays + .09, e.L * (i + 1) / bays - .09
        c = (a + b) / 2
        e.block(c - .03, c + .03, y0 + 3, y1, 0, .12, BRONZE, 'fs')
        for s in (a + .7, c, b - .7): e.block(s - .05, s + .05, y0, y0 + 2.94, 0, .13, STEEL, 'fs')
        e.block(a + .7, b - .7, y0 + 2.3, y0 + 2.4, 0, .12, STEEL, 'ftb')
        for s in (c - .2, c + .2): e.block(s - .025, s + .025, y0 + .85, y0 + 1.6, .1, .2, 0xaab0b2, 'fstb')


def lintel(poly_edge, s0, s1, y0, y1, thick):
    """Stone beam over a colonnade, with an inner face."""
    e = poly_edge
    for k in range(2):
        a, b = y0 + (y1 - y0) * k / 2, y0 + (y1 - y0) * (k + 1) / 2
        e.quad(s0, s1, a, b, 0, STONE_T if k else STONE)
    e.block(s0, s1, y0 + .62, y0 + .74, 0, .06, STONE_T, 'ftb')
    gp._wpoly(gp.ATL, [e.p(s0, y0, -thick), e.p(s1, y0, -thick), e.p(s1, y1, -thick), e.p(s0, y1, -thick)], STONE, e.v(dn=-1))
    e.flat(s0, s1, -thick, 0, y0, STONE_D, -1)


def railing(a, b, step=1.5):
    """Steel railing between two points on the ground."""
    up = lambda p, h: (p[0], p[1] + h, p[2])
    for h in (1.05, .7, .38): bar(up(a, h), up(b, h), .05, .05, STEEL, 'tbs')
    n = max(1, round(math.dist(a, b) / step))
    for i in range(n + 1):
        x, y, z = (p + (q - p) * i / n for p, q in zip(a, b))
        gp.box(F0, x - .03, x + .03, z - .03, z + .03, y, y + 1.02, STEEL, top=False)


def lettering(text, x, y, z, size):
    curve = bpy.data.curves.new('Name', 'FONT')                  # the built-in font falls back to a Korean face
    curve.body, curve.size, curve.align_x, curve.resolution_u, curve.offset = text, size, 'CENTER', 1, .018 * size
    curve.space_character = 1.08
    ob = bpy.data.objects.new('Name', curve)
    bpy.context.scene.collection.objects.link(ob)
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    me.calc_loop_triangles()
    P = [v.co for v in me.vertices]
    for t in me.loop_triangles: gp._wpoly(gp.ATL, [(x + P[i][0], y + P[i][1], z) for i in t.vertices], 0x35322e, (0, 0, 1))
    print('lettering', len(me.loop_triangles))
    bpy.data.objects.remove(ob)


def paving(x0, x1, z0, z1, y, step):
    nx, nz = max(1, round((x1 - x0) / step)), max(1, round((z1 - z0) / step))
    for i in range(nx):
        for j in range(nz):
            gp._wpoly(gp.ATL, [(x0 + (x1 - x0) * a / nx, y, z0 + (z1 - z0) * b / nz) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))],
                      (0xa9a59c, 0xb1ada4)[(i + j) % 2], (0, 1, 0))


def entrance_hall():
    y = HALL
    base = [(-2.2, 43.2), (31, 43.2), (31, 29.2), (-2.2, 29.2)]
    for i, e in enumerate(edges(base)):
        if i == 2: continue
        masonry(e, y - .2 - 4 * ROW, 4, cols=(ASH_LOW, 0xa1a7ae))
        e.block(0, e.L, y - .2, y, -.3, .06, STONE_T, 'fb')
    paving(-2.26, 31.06, 29.2, 43.26, y, 4.2)
    for i in range(8): pier(-.75 + 4.329 * i, 41.9, y, 14.2, .62)
    for z in (37.6, 33.3):
        for x in (-.75, 29.55): pier(x, z, y, 14.2, .62)
    for a, b in (((-1.6, 28.9), (-1.6, 42.7)), ((-1.6, 42.7), (30.4, 42.7)), ((30.4, 42.7), (30.4, 28.9))):
        e = Edge(a, b)
        lintel(e, 0, e.L, 14.2, SOFFIT + .1, 1.6)
    gp._wpoly(gp.ATL, [(-1.6, 14.9, 28.9), (30.4, 14.9, 28.9), (30.4, 14.9, 42.7), (-1.6, 14.9, 42.7)], PLASTER, (0, -1, 0))
    curtain(Edge((1.2, 39.2), (27.6, 39.2)), y, 14.9, 7, doors=(2, 3, 4))
    for a, b in (((1.2, 28.9), (1.2, 39.2)), ((27.6, 39.2), (27.6, 28.9))): curtain(Edge(a, b), y, 14.9, 3)
    e = Edge((8.6, 39.2), (20.2, 39.2))                          # canopy over the doors
    e.block(0, e.L, y + 3.2, y + 3.5, 0, 1.9, 0x54585a)
    gp.GLOW.poly([e.p(.4, y + 3.19, .3), e.p(e.L - .4, y + 3.19, .3), e.p(e.L - .4, y + 3.19, .5), e.p(.4, y + 3.19, .5)], 0xb9ad96, None, (0, -1, 0))
    lettering('국립고궁박물관', 14.4, 14.98, 42.79, .62)
    # wide steps down to the south court, cheek walls with lanterns, two hand rails
    n, rise, go = 15, .16, .315
    for i in range(n):
        z, h = 43.26 + go * i, y - rise * i
        gp._wpoly(gp.ATL, [(0, h - rise, z), (28.8, h - rise, z), (28.8, h, z), (0, h, z)], STONE_D, (0, 0, 1))
        if i < n - 1: gp._wpoly(gp.ATL, [(0, h - rise, z), (28.8, h - rise, z), (28.8, h - rise, z + go), (0, h - rise, z + go)], STONE_T, (0, 1, 0))
    for x0, x1 in ((-1.4, 0), (28.8, 30.2)):
        prof = [(43.2, y + .5), (43.8, y + .5), (46.6, -.85), (47.9, -.85), (47.9, -4.2), (43.2, -4.2)]
        for x, g in ((x0, -1), (x1, 1)): gp._wpoly(gp.ATL, [(x, h, z) for z, h in prof], STONE, (g, 0, 0))
        for (za, ya), (zb, yb) in zip(prof[:4], prof[1:5]):
            gp._wpoly(gp.ATL, [(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)], STONE_T if yb > -2 else STONE, (0, zb - za + .001, ya - yb))
        F = gp.Frame((x0 + x1) / 2, 47.25, 0)
        gp.taper(F, 0, 0, -.85, -.6, .5, .5, .42, .42, STONE_T)
        gp.taper(F, 0, 0, -.6, .35, .2, .2, .16, .16, STONE, top=False)
        gp.taper(F, 0, 0, .35, .5, .2, .2, .42, .42, STONE_T)
        for i, e in enumerate(edges([(-.27, .27), (.27, .27), (.27, -.27), (-.27, -.27)])):
            gp.GLOW.poly([F.p(p[0], p[1], p[2]) for p in (e.p(0, .5), e.p(e.L, .5), e.p(e.L, 1.05), e.p(0, 1.05))], 0xb9ad96, None, e.v(dn=1))
            for s in (0, e.L): gp.box(F, e.p(s, 0)[0] - .04, e.p(s, 0)[0] + .04, e.p(s, 0)[2] - .04, e.p(s, 0)[2] + .04, .5, 1.05, STONE_D, top=False)
        gp.taper(F, 0, 0, 1.05, 1.15, .4, .4, .55, .55, STONE_T, top=False)
        gp.taper(F, 0, 0, 1.15, 1.5, .55, .55, .1, .1, 0x565b5f)
    for x in (9.6, 19.2): railing((x, y - rise, 43.4), (x, y - rise * n + .05, 43.2 + go * n), 1.6)


def east_portico():
    y = PORCH
    base = [(38.4, 7.4), (43.2, 7.4), (43.2, -14.2), (38.4, -14.2)]
    for i, e in enumerate(edges(base)[:3]):
        masonry(e, y - .2 - 4 * ROW, 4, cols=(ASH_LOW, 0xa1a7ae))
        e.block(0, e.L, y - .2, y, -.3, .06, STONE_T, 'fb')
    paving(38.4, 43.26, -14.26, 7.46, y, 2.7)
    for i in range(6): pier(41.9, -12.85 + 3.78 * i, y, 14.2, .56)
    for a, b in (((38, 6.8), (42.6, 6.8)), ((42.6, 6.8), (42.6, -13.6)), ((42.6, -13.6), (38, -13.6))):
        e = Edge(a, b)
        lintel(e, 0, e.L, 14.2, SOFFIT + .1, 1.4)
    gp._wpoly(gp.ATL, [(38, 14.9, -13.6), (42.6, 14.9, -13.6), (42.6, 14.9, 6.8), (38, 14.9, 6.8)], PLASTER, (0, -1, 0))
    curtain(Edge((39.4, 5.6), (39.4, -12.4)), y, 14.9, 5, doors=(2,))
    for a, b in (((38, 5.6), (39.4, 5.6)), ((39.4, -12.4), (38, -12.4))): curtain(Edge(a, b), y, 14.9, 1)
    # double flight along the terrace down to the palace side
    x0, x1, mid, land, n, go = 43.26, 45.1, -3.4, 1.4, 24, .29
    rise = 3.95 / n
    gp.box(F0, x0, x1, mid - land, mid + land, -4.6, y, STONE, topcol=STONE_T, sides=(0, 0, 0, 0))
    for sg in (1, -1):
        for i in range(n):
            z, h = mid + sg * (land + go * i), y - rise * i
            gp._wpoly(gp.ATL, [(x0, h - rise, z), (x1, h - rise, z), (x1, h, z), (x0, h, z)], STONE_D, (0, 0, sg))
            gp._wpoly(gp.ATL, [(x0, h - rise, z), (x1, h - rise, z), (x1, h - rise, z + sg * go), (x0, h - rise, z + sg * go)], STONE_T, (0, 1, 0))
        end = mid + sg * (land + go * n)
        run = [(mid, y + 1.), (mid + sg * land, y + 1.), (end, y - rise * n + 1.)]
        for k in range(5):                                       # outer parapet in level courses
            lo, hi = -4.6 + ROW * k, min(y + 1, -4.6 + ROW * (k + 1))
            q = [(mid, -4.6), (end, -4.6)] + [run[2], run[1], run[0]]
            for lim, g in ((lo, 1), (hi, -1)):
                keep = []
                for a, b in zip(q, q[1:] + q[:1]):
                    ia, ib = (a[1] - lim) * g >= 0, (b[1] - lim) * g >= 0
                    if ia: keep.append(a)
                    if ia != ib: keep.append((a[0] + (b[0] - a[0]) * (lim - a[1]) / (b[1] - a[1]), lim))
                q = keep
            if len(q) < 3: continue
            uv = [gp.uvr('ashlar', z / 4.6 + k * .37, .06 + .91 * (h - lo) / ROW) for z, h in q]
            for x, g in ((x1, -1), (x1 + .22, 1)): gp.ATL.poly([(x, h, z) for z, h in q], (ASH, ASH_B)[k % 2], uv, (g, 0, 0))
        for (za, ya), (zb, yb) in zip(run, run[1:]):
            bar((x1 + .11, ya + .12, za), (x1 + .11, yb + .12, zb), .34, .14, STONE_T, 'tbs')
        gp._wpoly(gp.ATL, [(x1, -4.6, end), (x1 + .22, -4.6, end), (x1 + .22, y - rise * n + 1, end), (x1, y - rise * n + 1, end)], STONE, (0, 0, sg))
        railing((43.1, y, mid + sg * land), (43.1, y, 7.3 if sg > 0 else -14.1), 2.2)
    railing((43.1, y, 7.3), (39.9, y, 7.3), 1.6)
    railing((43.1, y, -14.1), (39.9, y, -14.1), 1.6)


def uplights():
    """Slim light strips on top of the upper moulding, hidden from below by day."""
    for e in edges(grown(WALLS, .32)):
        for i in range(round(e.L / 9.2)):
            c = (i + .5) * e.L / round(e.L / 9.2)
            gp.GLOW.poly([e.p(c - 1.1, 15.2, .01), e.p(c + 1.1, 15.2, .01), e.p(c + 1.1, 15.32, .01), e.p(c - 1.1, 15.32, .01)], 0xb9ad96, None, e.v(dn=1))


def build(out):
    global GLASS, CLERE
    bpy.ops.wm.read_factory_settings(use_empty=True)
    reset()
    GLASS, CLERE = gp.Acc(), gp.Acc()
    parts = lambda: sum(sum(len(f) - 2 for f in a.f) for a in (gp.ATL, gp.GIWA, gp.GLOW, GLASS, CLERE))
    for step in (terrace, walls, entrance_hall, east_portico, uplights, roofs):
        n = parts()
        step()
        print(step.__name__, parts() - n)
    tex = lambda n: gp.load_canonical_tex(n, None)[0]

    def plain(name, rough, metal, light=None, power=0.):
        m = gp.material(name, None, rough)
        b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Metallic'].default_value = metal
        if light and not os.environ.get('DAY'):
            b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value = (*light, 1), power
        return m
    write_glb([gp.make_obj('NPM_Pale_Granite', gp.ATL, gp.material('NPM_Pale_Granite', tex('palace-atlas'), .74)),
               gp.make_obj('NPM_Giwa_Dark_Slate', gp.GIWA, gp.material('NPM_Giwa_Dark_Slate', tex('palace-giwa'), .72)),
               gp.make_obj('NPM_Bronze_Glass', GLASS, plain('NPM_Bronze_Glass', .14, .5)),
               gp.make_obj('NPM_Heritage_Warm_Glow', gp.GLOW, plain('NPM_Heritage_Warm_Glow', .2, .1, (1., .78, .42), 1.78)),
               gp.make_obj('NPM_Gallery_Clerestory_Glow', CLERE, plain('NPM_Gallery_Clerestory_Glow', .18, .1, (.98, .94, .84), 1.65))], out)


if __name__ == '__main__':
    export_hero(build, 'national-palace-museum')
