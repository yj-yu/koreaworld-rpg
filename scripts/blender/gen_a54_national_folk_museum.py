"""National Folk Museum of Korea (국립민속박물관), Gyeongbokgung, Jongno-gu, Seoul.

Replaces the first block model. Same origin (37.5815, 126.979), same meta turn
(ry -0.073), same footprint, same 4 m skirt under y = 0 and the same spire top.

What is known
  - Reinforced concrete museum by Kang Bong-jin (competition 1966, opened 1972 as
    the National Museum, folk museum since 1993). The brief asked for copies of
    heritage exteriors, so one building joins the five-storey Palsangjeon of
    Beopjusa, the three-storey Mireukjeon of Geumsansa, the two-storey
    Gakhwangjeon of Hwaeomsa and the stone stairs of Bulguksa.
    Source: https://www.khan.co.kr/article/202109132137005/amp
  - Plan outline: the OpenStreetMap building already used by the game, a long
    central arm with a wing on each side and the stair arms on the south front.
  - Bay counts follow the copied halls: Palsangjeon 5, 5, 3, 3, 2; Mireukjeon
    5 x 4 with a 3 bay top; Gakhwangjeon 7 x 5.
  - Roof plan from the Esri World Imagery satellite picture, looked at only:
    the south arm steps up in three terraces with one narrow stair in the
    middle, balustrades along the south edges and gallery windows in the
    long sides; the pagoda is slim and stands on the top terrace; the hall on
    the east wing has its ridge north to south; the wide hall in the north-west has
    its ridge east to west and reaches over the junction; all other roofs are
    flat and pale, with a field of diagonal saw-tooth roof lights in the middle.

Estimates, not survey: every height and level, the window rhythm, the number
of roof lights and all colours. That the east hall is the three-storey one and
the north-west hall the two-storey one is read from size and shadow in the
picture. The terrace fronts keep the lines of the colliders and may stand up to 4 m
too far north. The glazed lobby before the west wing and the low
wing south of the east wing are outside this file. No plaque is modelled
because its wording was not checked.

Five draws: Palace_Atlas and Palace_Giwa read the shared pictures
tex/palace-atlas.jpg and tex/palace-giwa.jpg, Museum_Granite and
Gilt_Pagoda_Spire are vertex colour, Night_Glow_Museum_Pagoda lights after dark.

Usage: python scripts/blender/gen_a54_national_folk_museum.py [-- raw.glb]
"""
import json
import math
import os
import struct
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_palaces as P  # noqa: E402
from hero_output import export_hero  # noqa: E402

A, T = P.Acc(), P.Acc()               # painted atlas, roof tile
S, G, N = P.Acc(), P.Acc(), P.Acc()   # granite, gilt, night glass
P.ATL, P.GIWA, P.GLOW = A, T, N
P.C_RIDGE_W, P.C_RIDGE_T = 0x81868a, 0x5a5f64   # bare tile ridges, not palace plaster

SKIRT = -4.0
WHITE = 0xffffff
STONE, STONE_LT, STONE_DK = 0xaeaba4, 0xbdbab2, 0x8c8982
ASHLAR = 0xc9cbcd
RED, RED_DK = 0x7f3427, 0x59261d
GLASS, FRAME = 0x232c33, 0x3a3532
TILE = 0xb9c4c8
EAVE = .30


def quad(acc, pts, col, n, uvs=None, smooth=False):
    acc.poly(pts, col, uvs, n, smooth)


def block(F, u0, u1, v0, v1, y0, y1, col, top=True, sides=(1, 1, 1, 1), bottom=False, acc=None):
    """Box with only the asked faces. sides: +v, -v, +u, -u."""
    acc = acc or S
    p = F.p
    if sides[0]: quad(acc, [p(u0, y0, v1), p(u1, y0, v1), p(u1, y1, v1), p(u0, y1, v1)], col, F.d(0, 1))
    if sides[1]: quad(acc, [p(u0, y0, v0), p(u1, y0, v0), p(u1, y1, v0), p(u0, y1, v0)], col, F.d(0, -1))
    if sides[2]: quad(acc, [p(u1, y0, v0), p(u1, y0, v1), p(u1, y1, v1), p(u1, y1, v0)], col, F.d(1, 0))
    if sides[3]: quad(acc, [p(u0, y0, v0), p(u0, y0, v1), p(u0, y1, v1), p(u0, y1, v0)], col, F.d(-1, 0))
    if top: quad(acc, [p(u0, y1, v0), p(u1, y1, v0), p(u1, y1, v1), p(u0, y1, v1)], col, (0, 1, 0))
    if bottom: quad(acc, [p(u0, y0, v0), p(u1, y0, v0), p(u1, y0, v1), p(u0, y0, v1)], col, (0, -1, 0))


class Face:
    """One wall seen from outside: s runs along it, o points out of it."""

    def __init__(self, x0, z0, x1, z1):
        self.L = math.hypot(x1 - x0, z1 - z0)
        self.a, self.t = (x0, z0), ((x1 - x0) / self.L, (z1 - z0) / self.L)
        self.n = (-self.t[1], self.t[0])     # left to right, seen from outside
        self.out = (self.n[0], 0, self.n[1])

    def p(self, s, y, o=0.0):
        return (self.a[0] + self.t[0] * s + self.n[0] * o, y, self.a[1] + self.t[1] * s + self.n[1] * o)

    def rect(self, acc, s0, s1, y0, y1, col, o=0.0, uvs=None):
        quad(acc, [self.p(s0, y0, o), self.p(s1, y0, o), self.p(s1, y1, o), self.p(s0, y1, o)], col, self.out, uvs)

    def bar(self, s0, s1, y0, y1, o, col, ends=True, top=True, bottom=False, acc=None):
        """Piece standing o in front of the wall."""
        acc = acc or S
        self.rect(acc, s0, s1, y0, y1, col, o)
        if ends:
            quad(acc, [self.p(s0, y0), self.p(s0, y0, o), self.p(s0, y1, o), self.p(s0, y1)], col, (-self.t[0], 0, -self.t[1]))
            quad(acc, [self.p(s1, y0), self.p(s1, y0, o), self.p(s1, y1, o), self.p(s1, y1)], col, (self.t[0], 0, self.t[1]))
        if top: quad(acc, [self.p(s0, y1), self.p(s1, y1), self.p(s1, y1, o), self.p(s0, y1, o)], col, (0, 1, 0))
        if bottom: quad(acc, [self.p(s0, y0), self.p(s1, y0), self.p(s1, y0, o), self.p(s0, y0, o)], col, (0, -1, 0))

    def ashlar(self, s0, s1, y0, y1, tint=ASHLAR, o=0.0, h=1.5):
        """Coursed stone from the atlas strip: two courses in each h metres."""
        y = y1
        while y > y0 + 1e-3:
            b = max(y0, y - h)
            v = 1 - (y - b) / h
            k = (s0 / 5.0, s1 / 5.0)
            uv = [P.uvr('ashlar', k[0], v), P.uvr('ashlar', k[1], v), P.uvr('ashlar', k[1], 1), P.uvr('ashlar', k[0], 1)]
            self.rect(A, s0, s1, b, y, tint, o, uv)
            y = b


def faces(x0, x1, z0, z1):
    """South, east, north, west faces of a rectangle, each running left to right."""
    return Face(x0, z1, x1, z1), Face(x1, z1, x1, z0), Face(x1, z0, x0, z0), Face(x0, z0, x0, z1)


def podium_face(f, y1, posts=True, s0=0.0, s1=None, y0=SKIRT):
    """Stone framed like the Bulguksa terrace: pillars and a tie beam in front of coursed infill, a coping on top."""
    s1 = f.L if s1 is None else s1
    f.ashlar(s0, s1, y0, y1 - .42)
    f.bar(s0, s1, y1 - .42, y1, .22, STONE_LT, bottom=True)
    if not posts: return
    f.bar(s0, s1, y1 - 2.15, y1 - 1.85, .10, STONE_LT, ends=False)
    k = max(1, round((s1 - s0) / 7))
    for i in range(k + 1):
        c = min(s1 - .25, max(s0 + .25, s0 + (s1 - s0) * i / k))
        f.bar(c - .25, c + .25, y0, y1 - .42, .16, STONE_LT, top=False)


WIN = 0


def gallery_face(f, y0, y1, bays, s0=0.0, s1=None, doors=(), blank=False):
    """Exhibition floor wall: stone piers, deep window openings, dark framed glass."""
    global WIN
    s1 = f.L if s1 is None else s1
    top = y1 - .5
    f.bar(s0, s1, top, y1, .34, STONE_LT, bottom=True)            # cornice
    if blank:
        f.ashlar(s0, s1, y0, top)
        return
    w = (s1 - s0) / bays
    side = .19
    f.ashlar(s0, s0 + w * side, y0, top, h=2.0); f.ashlar(s1 - w * side, s1, y0, top, h=2.0)
    for i in range(bays):
        a, b = s0 + w * i, s0 + w * (i + 1)
        door = i in doors
        j0, j1 = a + w * side, b - w * side
        sill, head = (y0 + .12 if door else y0 + (top - y0) * .28), top - (top - y0) * .16
        f.ashlar(j0, j1, y0, sill, h=2.0)
        f.ashlar(j0, j1, head, top, h=2.0)
        if i < bays - 1: f.ashlar(j1, j1 + 2 * w * side, y0, top, h=2.0)
        r = -.42                                                    # reveal
        quad(S, [f.p(j0, sill), f.p(j1, sill), f.p(j1, sill, r), f.p(j0, sill, r)], STONE_LT, (0, 1, 0))
        quad(S, [f.p(j0, head), f.p(j1, head), f.p(j1, head, r), f.p(j0, head, r)], STONE_DK, (0, -1, 0))
        quad(S, [f.p(j0, sill), f.p(j0, sill, r), f.p(j0, head, r), f.p(j0, head)], STONE, (f.t[0], 0, f.t[1]))
        quad(S, [f.p(j1, sill), f.p(j1, sill, r), f.p(j1, head, r), f.p(j1, head)], STONE, (-f.t[0], 0, -f.t[1]))
        WIN += 1
        f.rect(S, j0, j1, sill, head, FRAME, r)                     # frame, then the glass inside it
        f.rect(N if door or WIN % 5 in (1, 3, 4) else S, j0 + .14, j1 - .14, sill + (.3 if door else .14), head - .14, GLASS, r + .04)
        for t in ((.5,) if door else (1 / 3, 2 / 3)):
            c = j0 + (j1 - j0) * t
            f.rect(S, c - .06, c + .06, sill, head, FRAME, r + .09)
        ty = sill + (head - sill) * .70
        f.rect(S, j0 + .08, j1 - .08, ty - .06, ty + .06, FRAME, r + .10)
        if not door: f.bar(j0 - .12, j1 + .12, sill - .2, sill, .14, STONE_LT, ends=False)
    for i in range(bays + 1):                                       # engaged piers carry the cornice
        c = min(s1 - .27, max(s0 + .27, s0 + w * i))
        f.bar(c - .27, c + .27, y0, top, .2, STONE_LT, top=False)


def post(x, z, y, h=1.05):
    F = P.Frame(x, z, 0)
    c4 = lambda a: [(-a, a), (a, a), (a, -a), (-a, -a)]
    lo, hi = c4(.17), c4(.20)
    for i, n in enumerate(((0, 1), (1, 0), (0, -1), (-1, 0))):
        j = (i + 1) % 4
        quad(S, [F.p(lo[i][0], y, lo[i][1]), F.p(lo[j][0], y, lo[j][1]), F.p(hi[j][0], y + h * .8, hi[j][1]), F.p(hi[i][0], y + h * .8, hi[i][1])], STONE_LT, F.d(*n))
        quad(S, [F.p(hi[i][0], y + h * .8, hi[i][1]), F.p(hi[j][0], y + h * .8, hi[j][1]), F.p(0, y + h * 1.08, 0)], STONE, (n[0], .8, n[1]))


def rail(p0, p1, y0, y1, step=4.6, first=True, last=True):
    """Stone balustrade after Geunjeongjeon: capped posts, one long rail, a small baluster between posts. Follows a stair when y0 != y1."""
    L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    t = ((p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L); n = (-t[1], t[0])
    k = max(1, round(L / step))
    at = lambda q: (p0[0] + (p1[0] - p0[0]) * q, p0[1] + (p1[1] - p0[1]) * q, y0 + (y1 - y0) * q)
    for i in range(k + 1):
        if (i == 0 and not first) or (i == k and not last): continue
        x, z, y = at(i / k); post(x, z, y)
    for i in range(k):
        x, z, y = at((i + .5) / k)
        for sg in (-1, 1):                                          # flared baluster, the thin ends are never seen
            c = lambda a, h: (x + t[0] * a + n[0] * sg * .08, y + h, z + t[1] * a + n[1] * sg * .08)
            quad(S, [c(-.12, -.05), c(.12, -.05), c(.24, .57), c(-.24, .57)], STONE_DK, (n[0] * sg, 0, n[1] * sg))
    pt = lambda e, o, h: (e[0] + n[0] * o, e[2] + h, e[1] + n[1] * o)
    a, b = at(0), at(1)
    for (o0, h0), (o1, h1), nn in (((.1, .56), (.1, .74), 1), ((-.1, .56), (-.1, .74), -1)):
        quad(S, [pt(a, o0, h0), pt(b, o0, h0), pt(b, o1, h1), pt(a, o1, h1)], STONE_LT, (n[0] * nn, 0, n[1] * nn))
    quad(S, [pt(a, .1, .74), pt(b, .1, .74), pt(b, -.1, .74), pt(a, -.1, .74)], STONE_LT, (0, 1, 0))
    quad(S, [pt(a, .1, .56), pt(b, .1, .56), pt(b, -.1, .56), pt(a, -.1, .56)], STONE_DK, (0, -1, 0))


def stair(cx, half, z_top, z_bot, y_top, y_bot, foot, lanes=(-1, -.34, .34, 1)):
    """Broad flight in three lanes between four stone balustrades. All steps are real."""
    n = round((y_top - y_bot) / .168)
    r, d = (y_top - y_bot) / n, (z_bot - z_top) / n
    F = P.Frame(cx, 0, 0)
    for i in range(n):
        y, z = y_top - r * i, z_top + d * i
        c = STONE_LT if i else STONE
        if i: quad(S, [F.p(-half, y, z - d), F.p(half, y, z - d), F.p(half, y, z), F.p(-half, y, z)], c, (0, 1, 0))
        quad(S, [F.p(-half, y - r, z), F.p(half, y - r, z), F.p(half, y, z), F.p(-half, y, z)], STONE_DK, (0, 0, 1))
    # flank walls: courses are cut along the string line
    for sg in (-1, 1):
        x = sg * (half + .32)
        k = 5
        for j in range(k):
            za, zb = z_top + (z_bot - z_top) * j / k, z_top + (z_bot - z_top) * (j + 1) / k
            ya, yb = y_top + (y_bot - y_top) * j / k, y_top + (y_bot - y_top) * (j + 1) / k
            y = foot
            while y < ya - 1e-3:
                e = min(y + 1.5, ya)
                cut = lambda h: za + (zb - za) * min(1, max(0, (ya - h) / (ya - yb)))
                poly = [(za, y), (cut(y), y), (cut(e), e), (za, e)]
                if y < yb < e: poly = [(za, y), (zb, y), (zb, yb), (cut(e), e), (za, e)]
                uv = [P.uvr('ashlar', q[0] / 5, (q[1] - y) / 1.5) for q in poly]
                quad(A, [F.p(x, q[1], q[0]) for q in poly], ASHLAR, (sg, 0, 0), uv)
                y = e
    for q in lanes:
        x = q * (half + (.0 if abs(q) == 1 else 0))
        w = .32
        curb = [(z_top - .02, y_top + .06), (z_bot, y_bot + .22), (z_bot + .3, y_bot + .22)]
        for (za, ya), (zb, yb) in zip(curb, curb[1:]):              # sloped curb stones
            quad(S, [F.p(x - w, ya, za), F.p(x + w, ya, za), F.p(x + w, yb, zb), F.p(x - w, yb, zb)], STONE_LT, (0, 1, 0))
            for sg in (-1, 1):
                quad(S, [F.p(x + sg * w, ya, za), F.p(x + sg * w, yb, zb), F.p(x + sg * w, yb - .5, zb), F.p(x + sg * w, ya - .5, za)], STONE, (sg, 0, 0))
        block(F, x - w, x + w, z_bot, z_bot + .3, foot, y_bot + .22, STONE_LT, top=False, sides=(1, 0, 1, 1))
        rail((cx + x, z_top + .2), (cx + x, z_bot + .1), y_top + .06, y_bot + .22, step=3.8)


# ---- halls ------------------------------------------------------------------
def spans(w, n, mid=1.18):
    """Column lines over width w, the middle bay a little wider."""
    if n < 3: return [-w / 2 + w * i / n for i in range(n + 1)]
    b = [1.0] * n
    b[n // 2] = mid
    if n % 2 == 0: b[n // 2 - 1] = mid
    k = w / sum(b); r = [-w / 2]
    for q in b: r.append(r[-1] + q * k)
    return r


def storey(F, W, D, nu, nv, y0, y1, y2, r, out, doors=True, lower=True, around=False):
    """Columns, infill and brackets of one storey. y1: column head, y2: bracket head."""
    us, vs = spans(W, nu), spans(D, nv)
    ring = [(u, v) for v in (vs[0], vs[-1]) for u in us] + [(u, v) for u in (us[0], us[-1]) for v in vs[1:-1]]
    for u, v in ring:                                               # six-sided shafts, no faces inside the wall
        eu, ev = (abs(u) > W / 2 - .01) * math.copysign(1, u), (abs(v) > D / 2 - .01) * math.copysign(1, v)
        q = [(r * math.cos(math.pi * (i + .5) / 3), r * math.sin(math.pi * (i + .5) / 3)) for i in range(6)]
        for (a, b), (c, d) in zip(q, q[1:] + q[:1]):
            m = (a + c, b + d)
            if max(m[0] * eu if eu else -1, m[1] * ev if ev else -1) > .05 * r:
                quad(A, [F.p(u + a, y0, v + b), F.p(u + c, y0, v + d), F.p(u + c, y1, v + d), F.p(u + a, y1, v + b)], RED, F.d(*m), None, True)
    ho = .42
    for (ls, fixed, long) in ((us, vs[-1], 1), (us, vs[0], 1), (vs, us[-1], 0), (vs, us[0], 0)):
        sg = 1 if fixed > 0 else -1
        e = fixed - sg * r * .55
        for i in range(len(ls) - 1):
            a, b = ls[i], ls[i + 1]
            mid = abs(a + b) < (b - a) * 1.9 or len(ls) < 4
            reg = 'doors' if doors and (long or mid or around) else 'wall'
            pp = (lambda s, y: F.p(s, y, e)) if long else (lambda s, y: F.p(e, y, s))
            uv = P.quad_uv(reg, 0, 1)
            if not lower and reg == 'doors':                       # upper floors: lattice only, no foot panel
                uv = [P.uvr('doors', 0, .24), P.uvr('doors', 1, .24), P.uvr('doors', 1, 1), P.uvr('doors', 0, 1)]
            c = 0xb9b4ac if reg == 'doors' else 0xcfcac0
            quad(A, [pp(a, y0), pp(b, y0), pp(b, y1 - ho * .6), pp(a, y1 - ho * .6)], c, F.d(0, sg) if long else F.d(sg, 0), uv)
        if lower:                                                   # rail between the leaves and the upper lights
            h, k = y0 + (y1 - y0) * .70, e + sg * .07
            pp = (lambda s, y: F.p(s, y, k)) if long else (lambda s, y: F.p(k, y, s))
            quad(A, [pp(ls[0], h), pp(ls[-1], h), pp(ls[-1], h + .2), pp(ls[0], h + .2)], RED_DK, F.d(0, sg) if long else F.d(sg, 0))
    P.band(F, us, vs, y1 - ho, y1 + .12, 'band', out=.14)
    P.brackets(F, W, D, y1 + .12, y2, out, max(1, round(W / 4.2)), max(1, round(D / 4.2)))
    return us, vs


def eave_line(F, W, D, ye, lift, side, s):
    """Eave edge, bowed in plan and lifted at the corners. side: +v, -v, +u, -u."""
    y = ye + lift * abs(s) ** 2.6
    if side < 2: return (s * W / 2, y, (1, -1)[side] * (D / 2 - .02 * W * (1 - s * s)))
    return ((1, -1)[side - 2] * (W / 2 - .02 * D * (1 - s * s)), y, s * D / 2)


OUTS = ((0, 1), (0, -1), (1, 0), (-1, 0))


def under_eave(F, W, D, ye, lift, ns, Wi, Di, yi):
    """Tile ends on the edge and a soffit of painted rafters back to the bracket head, so no sky shows between."""
    for side in range(4):
        n = ns[side // 2]
        o = F.d(*OUTS[side])
        for i in range(n):
            sa, sb = -1 + 2 * i / n, -1 + 2 * (i + 1) / n
            a, b = eave_line(F, W, D, ye, lift, side, sa), eave_line(F, W, D, ye, lift, side, sb)
            inner = lambda s: (s * Wi / 2, yi, OUTS[side][1] * Di / 2) if side < 2 else (OUTS[side][0] * Wi / 2, yi, s * Di / 2)
            c, d = inner(sb), inner(sa)
            L = (W if side < 2 else D) / 2
            ua, ub = sa * L / 4, sb * L / 4
            dn = lambda q: F.p(q[0], q[1] - EAVE, q[2])
            quad(A, [F.p(*a), F.p(*b), dn(b), dn(a)], WHITE, o,
                 [P.uvr('tileend', ua, 1), P.uvr('tileend', ub, 1), P.uvr('tileend', ub, 0), P.uvr('tileend', ua, 0)])
            k = (Wi if side < 2 else Di) / (W if side < 2 else D)
            quad(A, [dn(a), dn(b), F.p(*c), F.p(*d)], 0xc4c0b8, (0, -1, 0),
                 [P.uvr('rafter', ua, 0), P.uvr('rafter', ub, 0), P.uvr('rafter', ub * k, 1), P.uvr('rafter', ua * k, 1)])


def hip_ridges(F, fn, segs):
    for su in (1, -1):
        for sv in (1, -1):
            path = [fn(su, sv, t) for t in segs]
            P.ridge_strip(F, path, .24, .40)
            u, y, v = path[0]
            P.taper(F, u - su * .2, v - sv * .2, y + .1, y + .78, .22, .22, .1, .1, 0x6a6f73)   # end tile


def skirt(F, W, D, Wi, Di, ye, yi, lift, Wb, Db, yb, ns=(6, 6)):
    """Lower roof running up to the walls of the next storey."""
    nt = 2
    slope = math.hypot((D - Di) / 2, yi - ye)
    for side in range(4):
        n = ns[side // 2]
        o = F.d(*OUTS[side])
        L = (W if side < 2 else D) / 2

        def q(s, t):
            e = eave_line(F, W, D, ye, 0, side, s)
            i = (s * Wi / 2, 0, OUTS[side][1] * Di / 2) if side < 2 else (OUTS[side][0] * Wi / 2, 0, s * Di / 2)
            y = ye + (yi - ye) * P.g_prof(t) + lift * abs(s) ** 2.6 * (1 - t) ** 2
            return (e[0] + (i[0] - e[0]) * t, y, e[2] + (i[2] - e[2]) * t)
        for j in range(nt):
            for i in range(n):
                sa, sb, ta, tb = -1 + 2 * i / n, -1 + 2 * (i + 1) / n, j / nt, (j + 1) / nt
                pts = [q(sa, ta), q(sb, ta), q(sb, tb), q(sa, tb)]
                along = 0 if side < 2 else 2
                uv = [(p[along] / 1.35, t * slope / 1.35) for p, t in zip(pts, (ta, ta, tb, tb))]
                quad(T, [F.p(*p) for p in pts], TILE, (o[0] * .3, 1, o[2] * .3), uv, True)
    under_eave(F, W, D, ye, lift, ns, Wb, Db, yb)
    hip_ridges(F, lambda su, sv, t: (su * (W + (Wi - W) * t) / 2, ye + (yi - ye) * P.g_prof(t) + lift * (1 - t) ** 2, sv * (D + (Di - D) * t) / 2), (0, .5, 1))
    for (a, b) in (((-Wi, Di), (Wi, Di)), ((Wi, -Di), (-Wi, -Di)), ((Wi, Di), (Wi, -Di)), ((-Wi, -Di), (-Wi, Di))):
        P.ridge_strip(F, [(a[0] / 2, yi, a[1] / 2), (b[0] / 2, yi, b[1] / 2)], .24, .34)


def top_roof(F, W, D, ye, yr, lift, Wb, Db, yb, kind='paljak', shape=None):
    ns = (max(3, min(8, round(W / 5.5))), max(2, min(5, round(D / 5.0))))
    P.roof(F, W, D, ye, yr, kind, tint=TILE, soffit_to=0, lift=lift, shape=shape)
    under_eave(F, W, D, ye, lift, ns, Wb, Db, yb)
    if kind == 'paljak':
        xg = shape[0] if shape else max(.8, W / 2 - D * .35)
        h = min(1.1, .35 + .025 * D)
        for sg in (1, -1):                                          # ridge-end tiles
            P.taper(F, sg * (xg - .1), 0, yr + h - .1, yr + h + .75, .42, .3, .2, .16, 0x5f6468)
    tg = .58 if kind == 'paljak' else 1
    for su in (1, -1):
        for sv in (1, -1):
            P.taper(F, su * (W / 2 - .25), sv * (D / 2 - .25), ye + lift + .05, ye + lift + .75, .22, .22, .1, .1, 0x6a6f73)


def eave_light(F, W, D, y):
    """Thin uplights on the lintel, dark by day."""
    for su, sv in OUTS:
        a, b = (W / 2 - .6, D / 2 + .24) if sv else (D / 2 - .6, W / 2 + .24)
        f = (lambda s, h: F.p(s, h, sv * b)) if sv else (lambda s, h: F.p(su * b, h, s))
        quad(N, [f(-a, y), f(a, y), f(a, y + .12), f(-a, y + .12)], GLASS, F.d(su, sv))


def step_base(F, W, D, y0, y1, n, gap, turned=False):
    """Low stone stylobate with a small flight on the south side."""
    a, b = (D, W) if turned else (W, D)
    fs = faces(F.x - a / 2, F.x + a / 2, F.z - b / 2, F.z + b / 2)
    for f in fs:
        f.ashlar(0, f.L, y0, y1 - .25); f.bar(0, f.L, y1 - .25, y1, .12, STONE_LT, bottom=True)
    block(F, -W / 2, W / 2, -D / 2, D / 2, y1 - .1, y1, STONE, sides=(0, 0, 0, 0))
    r, d = (y1 - y0) / n, .34
    for i in range(1, n):
        block(F, -gap, gap, D / 2, D / 2 + d * (n - i), y0 + r * (i - 1), y0 + r * i, STONE_LT if i % 2 else STONE, sides=(1, 0, 1, 1))


def pagoda(cx, cz, y):
    F = P.Frame(cx, cz, 0)
    step_base(F, 15.6, 15.6, y, y + 1.6, 9, 1.9)
    y += 1.6
    #        wall  bays  foot   head   bracket eave   width  up     inner  lift
    tiers = ((12.6, 5, y, y + 3.45, y + 4.35, y + 4.15, 18.6, y + 6.5, 10.4, .85),
             (9.9, 5, y + 6.4, y + 8.25, y + 9.0, y + 8.85, 15.2, y + 10.9, 8.0, .75),
             (7.5, 3, y + 10.8, y + 12.35, y + 13.05, y + 12.9, 12.1, y + 14.7, 5.9, .65),
             (5.4, 3, y + 14.6, y + 15.9, y + 16.5, y + 16.35, 9.3, y + 17.9, 4.1, .55),
             (3.7, 2, y + 17.8, y + 18.9, y + 19.45, y + 19.3, 7.0, 0, 0, .48))
    for i, (w, n, a, b, c, e, W, up, inn, lf) in enumerate(tiers):
        r = .32 - .035 * i
        o = 1.1 - .12 * i
        storey(F, w, w, n, n, a, b, c, r, o, lower=(i == 0), around=True)
        eave_light(F, w, w, b + .14)
        if up: skirt(F, W, W, inn, inn, e, up, lf, w + 2 * o, w + 2 * o, c, ns=(6, 6) if i < 2 else (4, 4))
        else:
            top_roof(F, W, W, e, 36.0, lf, w + 2 * o, w + 2 * o, c, kind='pyramid')
    # Finial: dew basin, inverted bowl, stacked rings, jewel
    P.ATL = G
    P._lathe(F, 0, 0, [(36.0, .62), (36.35, .66), (36.42, .5), (36.62, .42), (36.8, .12)], 6, 0xb98d3e)
    for k in range(4):
        yy, r = 36.92 + k * .33, .42 - k * .06
        P._lathe(F, 0, 0, [(yy, r * .5), (yy + .07, r), (yy + .16, r * .5), (yy + .33, .07)], 6, 0xc49a4a, cap_top=False)
    P._lathe(F, 0, 0, [(38.2, .07), (38.38, .2), (38.55, .16), (38.8, .01)], 6, 0xcba456, cap_top=False)
    P.ATL = A


def three_tier_hall(cx, cz, y):
    F = P.Frame(cx, cz, math.pi / 2)
    step_base(F, 30.4, 23.0, y, y + .75, 4, 2.6, True)
    y += .75
    storey(F, 27, 19.6, 5, 4, y, y + 3.2, y + 4.1, .33, 1.25)
    eave_light(F, 27, 19.6, y + 3.34)
    skirt(F, 33.6, 26.2, 23.2, 15.8, y + 3.9, y + 6.2, .95, 29.5, 22.1, y + 4.1, ns=(8, 6))
    storey(F, 22.6, 15.2, 5, 4, y + 6.1, y + 7.5, y + 8.3, .3, 1.15, lower=False)
    eave_light(F, 22.6, 15.2, y + 7.64)
    skirt(F, 28.4, 21, 15.8, 8.4, y + 8.1, y + 10.4, .85, 24.9, 17.5, y + 8.3, ns=(6, 6))
    storey(F, 15.2, 7.8, 3, 2, y + 10.3, y + 11.5, y + 12.2, .27, 1.05, lower=False)
    eave_light(F, 15.2, 7.8, y + 11.64)
    top_roof(F, 20.6, 13.2, y + 12.05, y + 15.5, .8, 17.3, 9.9, y + 12.2)


def two_tier_hall(cx, cz, y):
    """Seven by five bays, ridge east to west."""
    F = P.Frame(cx, cz, 0)
    fs = faces(cx - 14.6, cx + 14.6, cz - 9.6, cz + 9.6)
    for f in fs:
        f.ashlar(0, f.L, y, y + .5); f.bar(0, f.L, y + .5, y + .75, .12, STONE_LT, bottom=True)
    block(F, -14.6, 14.6, -9.6, 9.6, y + .65, y + .75, STONE, sides=(0, 0, 0, 0))
    y += .75
    storey(F, 26.4, 17.0, 7, 5, y, y + 3.3, y + 4.2, .34, 1.3)
    eave_light(F, 26.4, 17.0, y + 3.44)
    skirt(F, 33.0, 23.4, 22.4, 13.0, y + 4.0, y + 6.4, 1.0, 29.0, 19.6, y + 4.2, ns=(8, 6))
    storey(F, 21.6, 12.2, 7, 3, y + 6.3, y + 7.9, y + 8.7, .3, 1.2, lower=False)
    eave_light(F, 21.6, 12.2, y + 8.04)
    top_roof(F, 28.0, 18.4, y + 8.5, y + 12.7, .95, 24.0, 14.6, y + 8.7)


def saw_lights(y):
    """Diagonal rows of roof lights: a sloping back and a steep glass face to the north-west."""
    F = P.Frame(0, -24, -math.pi / 4)
    # u runs along a row, south-west to north-east, v steps south-east. The field is cut off by a line on
    # the south-west side, by the flat roof in the north and by the east hall.
    w, h = 3.45, 1.9
    for i in range(11):
        v = -24.0 + i * w
        a, b = .2 * v - 6.8, min(v + 17.0, 28.3 - v - w)
        q = F.p
        m = v + .7 + (w - .7) * .28                                 # sheet metal back with a darker upper lap
        quad(S, [q(a, y, v + w), q(b, y, v + w), q(b, y + h * .72, m), q(a, y + h * .72, m)], 0x7c7c70, (.3, 1, .3))
        quad(S, [q(a, y + h * .72, m), q(b, y + h * .72, m), q(b, y + h, v + .7), q(a, y + h, v + .7)], 0x5f6058, (.3, 1, .3))
        quad(S, [q(a, y, v), q(b, y, v), q(b, y + h, v + .7), q(a, y + h, v + .7)], FRAME, F.d(0, -1))
        o = -.05
        quad(N, [q(a + .2, y + .25, v + .1 + o), q(b - .2, y + .25, v + .1 + o), q(b - .2, y + h - .2, v + .62 + o), q(a + .2, y + h - .2, v + .62 + o)], GLASS, F.d(0, -1))
        for u, n in ((a, -1), (b, 1)):
            quad(S, [q(u, y, v), q(u, y, v + w), q(u, y + h, v + .7)], 0xb9b8b0, F.d(n, 0))


def flat_roof(x0, x1, z0, z1, y, sides='nsew', col=0xbdbcb5):
    """Pale roof membrane with a low parapet on the asked sides."""
    paving(x0, x1, z0, z1, y)
    for f, k in zip(faces(x0, x1, z0, z1), 'senw'):
        if k in sides:
            f.rect(S, 0, f.L, y, y + .45, STONE_LT, 0)
            Face(*f.p(f.L, 0, -.35)[::2], *f.p(0, 0, -.35)[::2]).rect(S, 0, f.L, y, y + .45, STONE)
            quad(S, [f.p(0, y + .45), f.p(f.L, y + .45), f.p(f.L, y + .45, -.35), f.p(0, y + .45, -.35)], STONE_LT, (0, 1, 0))


def paving(x0, x1, z0, z1, y):
    """Terrace floor: large slabs in two close tones, so the deck is not one blank sheet."""
    F = P.Frame(0, 0, 0)
    nz = max(1, round((z1 - z0) / 4.5))
    for i in range(nz):
        a, b = z0 + (z1 - z0) * i / nz, z0 + (z1 - z0) * (i + 1) / nz
        quad(A, [F.p(x0, y, b), F.p(x1, y, b), F.p(x1, y, a), F.p(x0, y, a)], 0xcfd1d2 if i % 2 else 0xbfc1c2, (0, 1, 0),
             P.quad_uv('ashlar', x0 / 5 + i * .37, x1 / 5 + i * .37))


def museum():
    O = P.Frame(0, 0, 0)
    cx, i = -6.8, .35
    X0, X1, Z0, Z1 = -25.6, 12.2, -48.7, 45.8
    Y1, Y2, Y3, YR = 4.45, 8.15, 11.8, 9.3                         # three terraces, main roof
    H, U = 7.4, 2.5                                                # half widths of the outer and the upper stairs
    # First terrace
    s, e, n, w = faces(X0, X1, Z0, Z1)
    podium_face(s, Y1, s1=cx - H - .32 - X0)
    podium_face(s, Y1, s0=cx + H + .32 - X0)
    s.ashlar(cx - H - .32 - X0, cx + H + .32 - X0, SKIRT, Y1 - 1)
    podium_face(e, Y1, s1=Z1 + 9.7)
    podium_face(w, Y1, s0=.4 - Z0)
    n.ashlar(0, X1 + 6.2, SKIRT, Y1)
    # Second and third terrace: x0, x1, front, back
    A0, A1, AZ, AB = -21.9, 8.4, 29.4, -9.7
    B0, B1, BZ, BB = -18.4, 4.9, 17.6, -5.6
    paving(X0, X1, AZ, Z1, Y1); paving(X0, A0, .4, AZ, Y1); paving(A1, X1, AB, AZ, Y1)
    s, e, n, w = faces(A0, A1, AB, AZ)
    for f in (s,):
        podium_face(f, Y2, s1=cx - U - .3 - A0, y0=Y1); podium_face(f, Y2, s0=cx + U + .3 - A0, y0=Y1)
    gallery_face(e, Y1, Y2, 8); gallery_face(w, Y1, Y2, 6, s0=.4 - AB)
    w.ashlar(0, .4 - AB, YR - 1, Y2)
    paving(A0, A1, BZ, AZ, Y2); paving(A0, B0, AB, BZ, Y2); paving(B1, A1, AB, BZ, Y2)
    s, e, n, w = faces(B0, B1, BB, BZ)
    podium_face(s, Y3, s1=cx - U - .3 - B0, y0=Y2); podium_face(s, Y3, s0=cx + U + .3 - B0, y0=Y2)
    gallery_face(e, Y2, Y3, 5); gallery_face(w, Y2, Y3, 5); gallery_face(n, Y2, Y3, 4, blank=True)
    paving(B0, B1, BB, BZ, Y3)
    stair(cx, H, Z1, 63.4, Y1, -1.6, SKIRT)
    stair(cx, U, BZ, 25.8, Y3, Y2, Y2, lanes=(-1, 1))
    stair(cx, U, AZ, 37.6, Y2, Y1, Y1, lanes=(-1, 1))
    for f0, f1, y in ((BZ + 8.5, AZ, Y2), (AZ + 8.5, Z1, Y1)):      # paved way between the flights
        quad(S, [O.p(cx - U, y + .02, f1), O.p(cx + U, y + .02, f1), O.p(cx + U, y + .02, f0), O.p(cx - U, y + .02, f0)], 0xb8b09c, (0, 1, 0))
    for a, b, y in (((X0 + i, .9), (X0 + i, Z1 - i), Y1), ((X1 - i, -9.2), (X1 - i, Z1 - i), Y1),
                    ((A0 + i, .8), (A0 + i, AZ - i), Y2), ((A1 - i, AB + 1), (A1 - i, AZ - i), Y2),
                    ((B0 + i, BB + i), (B0 + i, BZ - i), Y3), ((B1 - i, BB + i), (B1 - i, BZ - i), Y3)):
        rail(a, b, y, y, last=False, step=5.6)
    for x0, x1, z, y, h in ((X0 + i, X1 - i, Z1 - i, Y1, H), (A0 + i, A1 - i, AZ - i, Y2, U), (B0 + i, B1 - i, BZ - i, Y3, U)):
        rail((x0, z), (cx - h, z), y, y, last=False)
        rail((cx + h, z), (x1, z), y, y, first=False)
    pagoda(cx, 6.0, Y3)

    # Main block between the wings: flat roof with the diagonal roof lights
    s, e, n, w = faces(X0 + .4, X1, Z0, AB)
    s.ashlar(0, s.L, Y1, YR, h=2.4)
    n.ashlar(0, n.L, 3.0, YR, h=2.4)
    n.bar(0, n.L, YR - .3, YR, .25, STONE_LT, bottom=True)
    s.bar(0, s.L, YR - .3, YR, .25, STONE_LT, bottom=True)
    flat_roof(X0 + .4, X1 + 4, Z0, AB, YR, 'n')
    rail((A1 + .5, AB - i), (X1 + 1.2, AB - i), YR, YR)
    saw_lights(YR + .02)

    # East wing, three-storey hall
    ex0, ex1, ez0, ez1, yb, yt = 12.2, 56.7, -48.7, -9.7, 3.85, 9.3
    s, e, n, w = faces(ex0, ex1, ez0, ez1)
    for f in (s, e, n): podium_face(f, yb, posts=f is not n)
    g = 1.1
    s, e, n, w = faces(ex0, ex1 - g, ez0 + g, ez1 - g)
    paving(ex0, ex1, ez1 - g, ez1, yb)
    block(O, ex1 - g, ex1, ez0, ez1 - g, yb - .1, yb, STONE, sides=(0, 0, 0, 0))
    block(O, ex0, ex1 - g, ez0, ez0 + g, yb - .1, yb, STONE, sides=(0, 0, 0, 0))
    gallery_face(s, yb, yt, 7, doors=(3,))
    gallery_face(e, yb, yt, 6)
    gallery_face(n, yb, yt, 6)
    Face(ex0, ez1 - g, ex0, ez1).ashlar(0, g, yb, yt); Face(ex0, ez0 + g, ex0, ez0).ashlar(0, 0.01, yb, yt)
    paving(ex0 + 4, ex1 - g, ez0 + g, ez1 - g, yt)
    rail((ex0 + 1.4, ez1 - g - i), (ex1 - g - i, ez1 - g - i), yt, yt, 5.0, first=False)
    rail((ex1 - g - i, ez1 - g - i), (ex1 - g - i, ez0 + g + i), yt, yt, 5.6, first=False)
    three_tier_hall(37.0, -29.4, yt)

    # West wing: flat roof to the south, two-storey hall to the north
    wx0, wx1, wz0, wz1, yb, yt = -51.7, -25.3, -64.9, .4, 4.05, 9.3
    s, e, n, w = faces(wx0, wx1, wz0, wz1)
    for f in (s, w, n): podium_face(f, yb, posts=f is not n)
    e.ashlar(wz1 - Z0, e.L, SKIRT, yb)
    e.ashlar(0, wz1 - AB, SKIRT, yb)
    g = 1.0
    s, e, n, w = faces(wx0 + g, wx1, wz0 + g, wz1 - g)
    paving(wx0, wx1, wz1 - g, wz1, yb)
    block(O, wx0, wx0 + g, wz0, wz1 - g, yb - .1, yb, STONE, sides=(0, 0, 0, 0))
    gallery_face(s, yb, yt, 5, doors=(2,))
    gallery_face(w, yb, yt, 9)
    gallery_face(n, yb, yt, 4)
    Face(wx1, wz1 - g, wx1, AB).ashlar(0, wz1 - g - AB, yb, yt, h=2.6)
    paving(wx0 + g, wx1 + .4, wz0 + g, wz1 - g, yt)
    rail((wx0 + g + i, -34.5), (wx0 + g + i, wz1 - g - i), yt, yt, 5.6)
    rail((wx0 + g + i, wz1 - g - i), (wx1 - .3, wz1 - g - i), yt, yt, 4.8, first=False)
    two_tier_hall(-31.6, -46.6, yt)

    # Small rear annex, flat roofed, with a strip of planting
    s, e, n, w = faces(-25.3, -6.2, -64.9, -48.7)
    for f in (e, n): podium_face(f, 3.85, posts=False)
    s, e, n, w = faces(-25.3, -7.0, -64.1, -48.7)
    gallery_face(e, 3.85, YR, 2); gallery_face(n, 3.85, YR, 3)
    block(O, -25.3, -6.2, -64.9, -48.7, 3.8, 3.86, STONE, sides=(0, 0, 0, 0))
    flat_roof(-25.3, -7.0, -64.1, -48.7, YR, 'en')
    block(O, -13.2, -8.4, -63.0, -50.4, YR, YR + .25, STONE_LT)
    block(O, -12.9, -8.7, -62.7, -50.7, YR + .2, YR + .3, 0x59664c, sides=(0, 0, 0, 0))


# ---- export -----------------------------------------------------------------
def share_textures(path):
    """Point the two pictures at tex/*.jpg and drop their bytes from the file."""
    raw = open(path, 'rb').read()
    n = struct.unpack_from('<I', raw, 12)[0]
    j = json.loads(raw[20:20 + n]); blob = raw[28 + n:]
    drop = {im.pop('bufferView') for im in j['images']}
    for im in j['images']:
        im.pop('mimeType', None)
        im['uri'] = 'tex/' + im['name'].replace('.jpg', '') + '.jpg'
    out, views, remap = b'', [], {}
    for i, v in enumerate(j['bufferViews']):
        if i in drop: continue
        o = v.get('byteOffset', 0)
        out += b'\0' * (-len(out) % 4)
        remap[i] = len(views)
        views.append({**v, 'byteOffset': len(out)}); out += blob[o:o + v['byteLength']]
    for a in j['accessors']: a['bufferView'] = remap[a['bufferView']]
    out += b'\0' * (-len(out) % 4)
    j['bufferViews'] = views; j['buffers'] = [{'byteLength': len(out)}]
    js = json.dumps(j, ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546c67, 2, 28 + len(js) + len(out)))
        f.write(struct.pack('<II', len(js), 0x4e4f534a) + js + struct.pack('<II', len(out), 0x004e4942) + out)


def build(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    P.set_layout(False)
    P.C_RIDGE_W, P.C_RIDGE_T = 0x81868a, 0x5a5f64
    museum()
    img = {k: P.load_canonical_tex(k, None)[0] for k in ('palace-atlas', 'palace-giwa')}
    gilt = P.material('Gilt_Pagoda_Spire', None, .42)
    gilt.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .75
    glow = P.material('Night_Glow_Museum_Pagoda', None, .22, emissive=0xffe6b0)
    glow.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.5
    for name, acc, mat, sm in (('museum_painted', A, P.material('Palace_Atlas', img['palace-atlas'], .8), False),
                               ('museum_tiles', T, P.material('Palace_Giwa', img['palace-giwa'], .74), True),
                               ('museum_granite', S, P.material('Museum_Granite', None, .82), False),
                               ('museum_finial', G, gilt, True), ('museum_night_glow', N, glow, False)):
        ob = P.make_obj(name, acc, mat, smooth=sm)
        print(name, sum(len(p.vertices) - 2 for p in ob.data.polygons), 'triangles')
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True, export_apply=True,
                              export_normals=True, export_texcoords=True, export_materials='EXPORT',
                              export_image_format='AUTO', export_vertex_color='ACTIVE',
                              export_all_vertex_colors=False)
    share_textures(path)
    tex = os.path.join(os.path.dirname(os.path.abspath(path)), 'tex')   # the compressor reads the shared pictures beside the file
    if not os.path.exists(tex): os.symlink(os.path.join(P.OUT, 'tex'), tex)


if __name__ == '__main__':
    export_hero(build, 'national-folk-museum')
