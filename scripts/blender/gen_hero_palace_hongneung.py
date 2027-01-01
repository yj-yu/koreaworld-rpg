"""영휘원과 숭인원 (Yeonghwiwon and Sunginwon, Cheongnyangni): palace-hongneung.glb.

cd <repo>; python scripts/blender/gen_hero_palace_hongneung.py -- /tmp/out/palace-hongneung.glb
then scripts/palaces/share-textures.mjs, compress-heroes.mjs, far-detail.mjs (see export()).
A sidecar <out>.meta.json holds colliders and far shapes that belong to this layout.

What is known, and from where
  satellite picture (Esri World Imagery, looked at only): both T-shaped halls face west-south-west with their
    ridges along the slope, plastered ridges, the stele houses on the south-east flank, the stone path that meets the
    porch of Yeonghwiwon and turns round its corner to the south-east stairs, both mounds INSIDE their curved walls,
    the stone figures beside the wall ends, the tiled gatehouse in the south wall.
  Overture / OpenStreetMap outlines (data/palaces/overture-palaces.json): place, angle and size of halls and stele houses.
  namu.wiki and mediahub.seoul.go.kr (read as text): kerb stones round the Yeonghwiwon mound, none at Sunginwon; one each
    of table and lantern, pairs of civil officials, horses, posts and tigers, a pair of sheep only at Yeonghwiwon;
    one plain tablet in each stele house; Sunginwon has a spirit path but no king's path and is smaller all round.
Estimates: every height, bay widths, timber sizes, sizes and exact places of the stone figures, the place of both
  red gates along the axis (trees hide them), the elevation of the gatehouse, all colours.
Ground heights are read from the game's own terrain tiles (scripts/palaces/sample-dem.mjs).
"""
import json
import math
import os
import subprocess
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_palaces as P  # noqa: E402
from gen_palaces import ATL, GIWA, C_WHITE, Frame, box, uvr, quad_uv, rq, beam, coursed, column, taper, lin  # noqa: E402

ROOT = P.ROOT
CX, CZ, BASE = 5788.372, -2510.798, 27.13            # game position of the origin, landmarkDemY
PAL = dict(P.RICH_PAL['shrine'], paper=0xcfc4a8, wall=0xd8cdb4, frame=0x6a2c23, bar=0x4c7762, panel=0x446c58)
STONE, STONE_D, STONE_L = 0xbdb6a9, 0x9d968a, 0xcfc8bb
FIG, FIG_D = 0xaaa79d, 0x8d8a81
RED, RED_D = 0x92352a, 0x6d281f
COLL, FAR = [], []


# -- ground -------------------------------------------------------------------------------------------------------
X0, X1, Z0, Z1 = -72, 56, -100, 128
_pts = [[CX + x, CZ + z] for z in range(Z0, Z1 + 1) for x in range(X0, X1 + 1)]
_h = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps(_pts),
                               capture_output=True, text=True, check=True).stdout)


def ground(x, z):
    x, z = min(X1 - 1e-3, max(X0, x)) - X0, min(Z1 - 1e-3, max(Z0, z)) - Z0
    i, j, n = int(x), int(z), X1 - X0 + 1
    a, b = x - i, z - j
    g = lambda i, j: _h[j * n + i]
    return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b - BASE


def gr(F, u, v):
    p = F.p(u, 0, v)
    return ground(p[0], p[2])


def span(F, u0, u1, v0, v1):
    h = [gr(F, u0 + (u1 - u0) * i / 4, v0 + (v1 - v0) * j / 4) for i in range(5) for j in range(5)]
    return min(h), max(h)


def coll(F, u0, u1, v0, v1, top):
    COLL.append({'pts': [[round(c, 2) for c in F.p(u, 0, v)[::2]] for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))], 'h': round(top, 2)})


# -- parts --------------------------------------------------------------------------------------------------------
def loft(F, rings, n, col, axis='y', smooth=True, caps=(0, 1), rot=.5):
    """Rounded solid through elliptical rings. axis y: (y, u, v, ru, rv); axis u: (u, y, v, ry, rv)."""
    def pt(r, i):
        c, s = math.cos(2 * math.pi * (i + rot) / n), math.sin(2 * math.pi * (i + rot) / n)
        return F.p(r[1] + r[3] * c, r[0], r[2] + r[4] * s) if axis == 'y' else F.p(r[0], r[1] + r[3] * c, r[2] + r[4] * s)
    mid = lambda r: F.p(r[1], r[0], r[2]) if axis == 'y' else F.p(r[0], r[1], r[2])
    for a, b in zip(rings, rings[1:]):
        ma, mb = mid(a), mid(b); m = [(p + q) / 2 for p, q in zip(ma, mb)]
        for i in range(n):
            q = [pt(a, i), pt(a, i + 1), pt(b, i + 1), pt(b, i)]
            ATL.poly(q, col, None, [sum(p[k] for p in q) / 4 - m[k] for k in range(3)], smooth=smooth)
    for e, r, o in ((caps[0], rings[0], rings[1]), (caps[1], rings[-1], rings[-2])):
        if e: a, b = mid(r), mid(o); ATL.poly([pt(r, i) for i in range(n)], col, None, [a[k] - b[k] for k in range(3)])


def post(F, u, v, y0, y1, r, n=8, foot=True):
    """Red column on a round-cornered base stone, foot painted white as at the royal tombs."""
    s = r + .12
    taper(F, u, v, y0, y0 + .13, s, s, s - .05, s - .05, STONE_L)
    if foot:
        column(F, u, v, y0 + .12, y0 + .62, r + .004, 0xd9d3c4, n)
        column(F, u, v, y0 + .62, y1, r, P.C_COLUMN, n)
    else: column(F, u, v, y0 + .12, y1, r, P.C_COLUMN, n)


def steps(F, u, w, v, y_top, n_max=9):
    foot = lambda vv: gr(F, u, vv)
    P.flight(F, u, w, v, y_top, foot, -9, 2, most=n_max)


def rot_frame(F, u, v, da):
    p = F.p(u, 0, v)
    return Frame(p[0], p[2], math.atan2(F.sa, F.ca) + da)


def cull(marks, dead):
    """Drop the faces made since marks for which dead(points) holds."""
    for acc, m in zip((ATL, GIWA), marks):
        keep = [k for k in range(m, len(acc.f)) if not dead([acc.v[i] for i in acc.f[k]])]
        acc.f[m:], acc.sm[m:] = [acc.f[k] for k in keep], [acc.sm[k] for k in keep]


def marks(): return len(ATL.f), len(GIWA.f)


def loc(F, p):
    dx, dz = p[0] - F.x, p[2] - F.z
    return dx * F.ca + dz * F.sa, p[1], -dx * F.sa + dz * F.ca


def seam(F, u0, u1, y0, y1, v, col=0x2c211b): rq(F, u0, u1, y0, y1, v, col)


# Lighter ridges and gable ends for the roofs of gen_palaces.py: twelve plastered ridges and fourteen gable ends stand on this site.
def light_ridge(F, path, hw, h, white, lv, cap=True):
    n = []
    for i in range(len(path)):
        a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
        L = math.hypot(b[0] - a[0], b[2] - a[2]) or 1; n.append((-(b[2] - a[2]) / L, (b[0] - a[0]) / L))
    A = lambda i, k, y: F.p(path[i][0] + n[i][0] * hw * k, path[i][1] + h * y, path[i][2] + n[i][1] * hw * k)
    c = LIME if white else P.C_TILE_M
    for i in range(len(path) - 1):
        for s in (1, -1):
            d = F.d(n[i][0] * s, n[i][1] * s)
            ATL.poly([A(i, s, -.6), A(i + 1, s, -.6), A(i + 1, s * .86, .74), A(i, s * .86, .74)], c, None, d)
            ATL.poly([A(i, s, .74), A(i + 1, s, .74), A(i + 1, 0, 1), A(i, 0, 1)], P.C_TILE_L, None, (d[0] * .8, 1, d[2] * .8), smooth=True)
    for i, j in ((0, 1), (len(path) - 1, len(path) - 2)):
        ATL.poly([A(i, -1, -.4), A(i, 1, -.4), A(i, 1, .74), A(i, 0, 1), A(i, -1, .74)], c, None, F.d(path[i][0] - path[j][0], path[i][2] - path[j][2]))


def light_gables(F, R, lv, pal, white, hw, hh, wall):
    """Gable end of a shrine hall: turned edge tiles, bargeboard, hanging wind boards (풍판) with a bowed foot, plastered verge."""
    n = 3; line = [(R.D / 2 * (1 - j / n), R.y(1, j / n)) for j in range(n + 1)]
    foot = lambda v: R.y(1, 0, False) - .34 - .42 * math.cos(math.pi * v / R.D)
    for sg in (1, -1):
        x = sg * R.W / 2; out = F.d(sg, 0); G = lambda d, y, v: F.p(x - sg * d, y, v)
        for sv in (1, -1):
            for (v0, y0), (v1, y1) in zip(line, line[1:]):
                L = (v0 - v1) / 4
                ATL.poly([G(0, y0 - .2, sv * v0), G(0, y1 - .2, sv * v1), G(0, y1, sv * v1), G(0, y0, sv * v0)], C_WHITE, quad_uv('tileend', 0, L), out)
                ATL.poly([G(.05, y0 - .56, sv * v0), G(.05, y1 - .56, sv * v1), G(.05, y1 - .19, sv * v1), G(.05, y0 - .19, sv * v0)], pal['barge'], None, out)
                w0, w1 = min(v0, R.D / 2 - .3), v1
                f0, f1 = foot(w0), foot(w1); t0 = y0 + (y1 - y0) * (v0 - w0) / (v0 - v1) - .22
                ATL.poly([G(.12, f0, sv * w0), G(.12, f1, sv * w1), G(.12, y1 - .22, sv * w1), G(.12, max(t0, f0 + .02), sv * w0)], C_WHITE,
                         [uvr('gable', a, b) for a, b in ((w0 / 4, .15), (w1 / 4, .15), (w1 / 4, .9), (w0 / 4, .9))], out)
            b = R.D / 2 - .3; c = [(v, y - .22) for v, y in line[2:0:-1]]
            ATL.poly([G(.17, foot(b), sv * b), G(.17, foot(0), 0), G(.17, R.yr - .22, 0), *[G(.17, y, sv * v) for v, y in c]], 0x5c2019, None, F.d(-sg, 0))
            path = [(x - sg * .16, y, sv * max(v, .02)) for v, y in line[::-1]]
            light_ridge(F, path, hw, hh * .95, white, lv)


LIME = 0xcdc7ba
_tail = P.ridge_tail
P.rich_ridge, P.gables, P.ridge_tail = light_ridge, light_gables, lambda *q: _tail(*q[:-1], 1)


def doors(G, a, b, y0, y1, n):
    """n lattice leaves with a boarded foot between two posts, red frame, green lattice, transom light above."""
    yh = y0 + (y1 - y0) * .8; fr = PAL['frame']
    rq(G, a, b, y0, y1, -.1, fr)
    beam(G, a, b, y0 - .02, y0 + .15, -.1, .05, fr, top=True)
    beam(G, a, b, yh, yh + .12, -.1, .03, fr, top=True, bot=True)
    rq(G, a + .06, b - .06, yh + .18, y1 - .06, -.085, PAL['paper'])
    k = 3 * n
    for i in range(1, k): u = a + (b - a) * i / k; rq(G, u - .02, u + .02, yh + .12, y1, -.07, PAL['bar'])
    w = (b - a) / n; ph = y0 + .75
    for i in range(n):
        u0, u1 = a + w * i + .02, a + w * (i + 1) - .02
        rq(G, u0, u1, y0 + .15, yh, -.075, 0x446c58)
        rq(G, u0 + .07, u1 - .07, y0 + .24, ph - .08, -.06, 0x7d3a2c)
        rq(G, u0 + .07, u1 - .07, ph, yh - .08, -.06, PAL['paper'])
        for j in range(1, 5): u = u0 + .07 + (u1 - u0 - .14) * j / 5; rq(G, u - .013, u + .013, ph, yh - .08, -.045, PAL['bar'])
        for h in (.2, .5, .8): y = ph + (yh - .08 - ph) * h; rq(G, u0 + .07, u1 - .07, y - .014, y + .014, -.04, PAL['bar'])


# -- the T-shaped hall ----------------------------------------------------------------------------------------------
def jeongjagak(x, z, a, W, D, Wp, Vp, B, over, hc, H, lv):
    """x, z: middle of the main hall. W x D its columns (3 x 2 bays), Wp the porch, Vp the porch front columns in front of the
    middle, B half depth of the main roof, over the gable overhang."""
    F = Frame(x, z, a)
    hp, vb, vf = Wp / 2, -D / 2, D / 2
    ph = W / 2 + 1.15                                   # platform half widths
    pw = hp + 1.55
    lo, hi = span(F, -ph, ph, vb - 1.1, vf + 1.0)
    lo = min(lo, span(F, -pw, pw, vf, Vp + 1.2)[0])
    f = hi + .16
    # platform in two parts, the porch part one step lower stone line but the same height
    P.platform(F, ph, vb - 1.1, vf + 1.0, lo - .7, f, 2, col=STONE)
    coursed(F, -pw, pw, vf + 1.06, Vp + 1.2, lo - .7, f - .2, STONE, sides=(1, 0, 1, 1))
    box(F, -pw - .06, pw + .06, vf + 1.06, Vp + 1.26, f - .2, f, P.C_STONE_TOP, 'ashlar', top=False, bottom=True, tile=4, sides=(1, 0, 1, 1))
    P.paving(F, -pw - .06, pw + .06, vf + 1.06, Vp + 1.26, f, P.C_STONE_TOP)
    # stairs: spirit stair with side stones and king's stair on the south-east, one service stair on the north-west
    E, L = rot_frame(F, 0, 0, -math.pi / 2), rot_frame(F, 0, 0, math.pi / 2)
    vm = (vf + 1.06 + Vp + 1.2) / 2
    steps(E, -vm - .85, .62, pw + .06, f)
    steps(E, -vm + .95, .5, pw + .06, f)
    steps(L, vb + .9, .5, ph + .06, f)
    # columns
    us = [-W / 2, -W / 6, W / 6, W / 2]
    y1 = f + hc
    for u in us:
        post(F, u, vf, f, y1, .17)
        post(F, u, vb, f, y1, .17, 6, False)
    for u in (us[0], us[3]): post(F, u, 0, f, y1, .17, 6, False)
    pv = [Vp, (Vp + vf) / 2 + .1]
    for s in (-1, 1):
        for v in pv: post(F, s * hp, v, f, y1, .165)
    # walls between the columns: lattice doors in front, brick and plaster elsewhere, spirit door at the back
    r = .16
    S = P.Side(x, z, a, 'front', W, D)
    for i in range(3): doors(S.F, us[i] + r, us[i + 1] - r, f, y1 - .24, 4 if i == 1 else 2)
    S = P.Side(x, z, a, 'back', W, D)
    for i in range(3): P.wall_bay(S, us[i] + r, us[i + 1] - r, f, y1 - .24, 2, PAL, 'door' if i == 1 else None)
    for w in ('left', 'right'):
        S = P.Side(x, z, a, w, W, D)
        for a0, a1 in ((-D / 2 + r, -r), (r, D / 2 - r)): P.wall_bay(S, a0, a1, f, y1 - .24, 2, PAL)
    # head beam in red, painted tie beam above it, bracket tongues at the front
    yb, yt = y1 - .24, y1 + .34
    for w, half in (('front', W / 2), ('back', W / 2), ('left', D / 2), ('right', D / 2)):
        S = P.Side(x, z, a, w, W, D); G = S.F
        beam(G, -half - .12, half + .12, yb, y1, -.1, .1, PAL['frame'], bot=True, ends=w in ('front', 'back'))
        rq(G, -half - .13, half + .13, y1, yt, .13, C_WHITE, 'band', ru=(0, round(half * 2 / 2.9)))
        if w == 'front':
            for u in us:
                if abs(u) > hp + .1: P.bracket(S, u, y1 - .02, yt, .5, 1, 2, PAL)
    G = Frame(*F.p(0, 0, Vp)[::2], a)
    for u0, u1, FF in ((-hp, hp, G),):
        beam(FF, u0 - .5, u1 + .5, yb, y1, -.1, .1, PAL['frame'], bot=True, ends=True)
        rq(FF, u0 - .13, u1 + .13, y1, yt, .12, C_WHITE, 'band', ru=(0, 1))
        rq(rot_frame(FF, 0, 0, math.pi), -u1, -u0, y1, yt, .1, C_WHITE, 'band', ru=(0, 1))
    Q = P.Side(*F.p(0, 0, Vp)[::2], a, 'front', Wp, 0)
    for s in (-1, 1): P.bracket(Q, s * hp, y1 - .02, yt, .5, 1, 2, PAL)
    for s, FF in ((1, E), (-1, L)):
        K = Frame(*FF.p(0, 0, hp)[::2], math.atan2(FF.sa, FF.ca))
        a0, a1 = sorted((-s * vf, -s * Vp))
        beam(K, a0, a1, yb, y1, -.1, .1, PAL['frame'], bot=True)
        rq(rot_frame(K, 0, 0, math.pi), -a1, -a0, yb, yt, .1, PAL['frame'])
        rq(K, a0, a1, y1, yt, .12, C_WHITE, 'band', ru=(0, 2))
    # porch ceiling, tie beam across the middle
    ATL.poly([F.p(-hp, yt - .06, vf), F.p(hp, yt - .06, vf), F.p(hp, yt - .06, Vp), F.p(-hp, yt - .06, Vp)], 0xb9c0ae,
             [uvr('rafter', p, q) for p, q in ((0, 0), (0, 1), (1.6, 1), (1.6, 0))], (0, -1, 0))
    box(F, -hp, hp, pv[1] - .1, pv[1] + .1, yb, y1 + .02, PAL['frame'], top=False, sides=(1, 1, 0, 0), bottom=True)
    # roofs
    th = .26
    def shape(Wr, half, wall, rise):
        R = P.RoofShape(Wr, 2 * half, 0, rise, 'matbae', th)
        R.ye = yt + th + .02 - R.H * P.g_prof(1 - wall / half); R.yr = R.ye + rise; R.wall_top = yt - .02
        return R
    R = shape(W + 2 * over, B, vf, H)
    m = marks()
    P.rich_roof(F, R, 2, PAL, True, wall=(W, D))
    seg = R.W / max(6, min(12, round(R.W / 3)))         # width of one strip of the roof grid
    def under_porch(pts):
        q = [loc(F, p) for p in pts]
        return all(abs(u) < 2 * seg + .02 for u, _, _ in q) and all(v > vf - .5 and y < R.at(0, v, 'l') - .02 or v > B - .06 and y <= R.ye + .1 for _, y, v in q) \
            and max(abs(u) for u, _, _ in q) < seg + .02 + (seg if seg < 1.4 else 0)
    n0 = len(GIWA.f); cull((m[0], n0), under_porch)
    vr, ve = .6, Vp + over * .85
    Rp = shape(ve - vr, hp + (B - vf) * .93, hp, H * .86)
    Rp.ye = min(Rp.ye, R.yr - .28 - Rp.H); Rp.yr = Rp.ye + Rp.H
    FP = rot_frame(F, 0, (ve + vr) / 2, math.pi / 2)      # +u of this frame runs to the porch front
    m = marks()
    P.rich_roof(FP, Rp, 2, PAL, True, wall=(2 * (Vp - (ve + vr) / 2), Wp))
    def hidden(pts):
        q = [loc(F, p) for p in pts]
        if all(v < vr + .45 for _, _, v in q): return True
        if all(v < vf + .2 for _, _, v in q) and max(y for _, y, _ in q) < R.ye + .8: return True
        return all(v < B and y < R.at(u, v, 'l') + (.0 if v > 1 else .3) for u, y, v in q)
    cull(m, hidden)
    # seated clay figures on the front and rear verges
    for s in (-1, 1):
        for sv in (1, -1):
            for k in range(3):
                t = .1 + .085 * k; taper(F, s * (R.W / 2 - .16), sv * B * (1 - t), R.y(1, t) + .28, R.y(1, t) + .66, .1, .1, .045, .06, P.C_JAPSANG, top=False)
    top = R.yr + .8
    coll(F, -ph, ph, vb - 1.1, vf + 1.06, top); coll(F, -pw, pw, vf + 1.06, Vp + 1.26, top - .5)
    p = F.p(0, 0, 0)
    ry = -a
    FAR.append(['b', p[0], lo, p[2], W, yt - lo, D, ry, 0x9a3a2a]); FAR.append(['f', p[0], yt - .3, p[2], R.W, 2 * B, R.W * .96, .6, H + .5, 4, ry, 0x4b5159])
    return F, f, Vp + 1.26, lo


# -- stele house ----------------------------------------------------------------------------------------------------
def bigak(x, z, a, s):
    F = Frame(x, z, a)
    w = 1.45 * s; pw = w + .95
    lo, hi = span(F, -pw, pw, -pw, pw)
    f = hi + .16
    P.platform(F, pw, -pw, pw, lo - .6, f, 1, col=STONE)
    steps(F, 0, .6, pw + .06, f)
    hc = 2.35 * s + .2; y1 = f + hc; yt = y1 + .3
    for u in (-w, w):
        for v in (-w, w): post(F, u, v, f, y1, .14, 6, v > 0)
    for i, wh in enumerate(('front', 'right', 'back', 'left')):
        S = P.Side(x, z, a, wh, 2 * w, 2 * w); G = S.F
        apron = f + (.12 if i == 0 else .95)
        if i:
            coursed(G, -w + .1, w - .1, -.12, .1, f, apron, 0xa39c90, step=.5, tile=2.4, sides=(1, 0, 0, 0))
            rq(rot_frame(G, 0, 0, math.pi), -w + .1, w - .1, f, apron, .12, 0xa39c90)
        beam(G, -w, w, apron, apron + .13, -.1, .11, PAL['frame'], top=True)
        beam(G, -w, w, y1 - .2, y1, -.09, .09, PAL['frame'], bot=True)
        rq(G, -w - .12, w + .12, y1, yt, .12, C_WHITE, 'band', ru=(0, 1))
        rq(rot_frame(G, 0, 0, math.pi), -w, w, y1 - .2, yt, .09, PAL['frame'])
        n = 10 if i == 0 else 7                          # upright red bars, open between them
        ext = {'front': (1, 1, 1), 'right': (1, 0, 1), 'back': (0, 0, 0), 'left': (1, 1, 0)}[wh]
        for k in range(1, n):
            u = -w + 2 * w * k / n
            box(G, u - .032, u + .032, -.032, .032, apron + .13, y1 - .2, RED, top=False, sides=(1, i == 0, 1, 1) if i == 0 else (1, 1, 0, 0))
        rq(G, -w, w, apron + (y1 - apron) * .55, apron + (y1 - apron) * .55 + .07, .04, RED_D)
        if i == 0:
            for u in (-w, w): P.bracket(S, u, y1 - .02, yt, .4, 1, 2, PAL)
    # tablet under a stone roof
    box(F, -.55 * s, .55 * s, -.36 * s, .36 * s, f, f + .42 * s, STONE_L, sides=(1, 1, 1, 1))
    box(F, -.3 * s, .3 * s, -.11 * s, .11 * s, f + .42 * s, f + 1.72 * s, 0xd4cfc4, top=False)
    y = f + 1.72 * s
    taper(F, 0, 0, y, y + .1 * s, .42 * s, .24 * s, .47 * s, .3 * s, STONE_L, top=False)
    taper(F, 0, 0, y + .1 * s, y + .42 * s, .47 * s, .3 * s, .26 * s, .05 * s, STONE_L)
    for g in (-1, 1):                                    # columns of cut seal letters, only hinted at
        G = rot_frame(F, 0, 0, 0 if g > 0 else math.pi)
        rq(G, -.09 * s, .09 * s, f + .6 * s, f + 1.58 * s, .114 * s, 0x8f8a80)
    th = .22; B = w + 1.25 * s
    R = P.RoofShape(2 * w + 2 * .95 * s, 2 * B, 0, 1.75 * s, 'matbae', th)
    R.ye = yt + th + .02 - R.H * P.g_prof(1 - w / B); R.yr = R.ye + R.H; R.wall_top = yt - .02
    P.rich_roof(F, R, 1, PAL, True, wall=(2 * w, 2 * w))
    ATL.poly([F.p(-w, yt - .05, -w), F.p(w, yt - .05, -w), F.p(w, yt - .05, w), F.p(-w, yt - .05, w)], 0x8d9484, [uvr('rafter', p, q) for p, q in ((0, 0), (1, 0), (1, 1), (0, 1))], (0, -1, 0))
    coll(F, -pw, pw, -pw, pw, R.yr + .6)


# -- red gate, paths ------------------------------------------------------------------------------------------------
def hongsal(x, z, a, s=1.0):
    F = Frame(x, z, a); hw, H = 2.1 * s, 6.0 * s
    g = min(gr(F, -hw, 0), gr(F, hw, 0)); G = max(gr(F, -hw, 0), gr(F, hw, 0))
    for u in (-hw, hw):
        taper(F, u, 0, g - .5, G + .34, .4, .4, .34, .34, STONE_L)
        loft(F, [(G + .3, u, 0, .19, .19), (G + H, u, 0, .155, .155)], 8, RED)
        coll(F, u - .35, u + .35, -.35, .35, G + H)
    yb, yt = G + H - 1.55 * s, G + H - .5 * s
    box(F, -hw - .5, hw + .5, -.08, .08, yb, yb + .2, RED, bottom=True)
    box(F, -hw - .35, hw + .35, -.07, .07, yt, yt + .18, RED, bottom=True)
    n = 9
    for k in range(n):
        u = -hw + 2 * hw * (k + 1) / (n + 1); tip = G + H + (.42 if k % 2 else .3)
        if k == n // 2: tip += .75
        taper(F, u, 0, yb - .12, tip - .2, .032, .032, .028, .028, RED, top=False)
        taper(F, u, 0, tip - .22, tip, .05, .03, .004, .004, RED_D, top=False)
    c = yb + .62 * s; r = .36 * s                      # two-coloured disc and trident
    for sg in (1, -1):
        for h, col in ((0, 0x9c3028), (1, 0x2c4a7c)):
            q = [F.p(r * math.cos(math.pi * (i / 6 + h)), c + r * math.sin(math.pi * (i / 6 + h)), sg * .1) for i in range(7)]
            ATL.poly(q, col, None, F.d(0, sg))
    box(F, -.3 * s, .3 * s, -.03, .03, yt + .75 * s, yt + .82 * s, RED, bottom=True)
    for u in (-.28 * s, .28 * s): taper(F, u, 0, yt + .8 * s, yt + 1.25 * s, .03, .03, .006, .006, RED, top=False)
    return g


def path(pts, lanes, lo=.5):
    """Raised stone path over the ground. lanes: (left, right, height, colour), seen walking along pts."""
    dense = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        n = max(1, round(math.dist(a, b) / 4.2)); dense += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    n = len(dense); nm = []
    for i in range(n):
        a, b, c = dense[max(0, i - 1)], dense[i], dense[min(n - 1, i + 1)]
        d0 = (b[0] - a[0], b[1] - a[1]) if i else (c[0] - b[0], c[1] - b[1]); d1 = (c[0] - b[0], c[1] - b[1]) if i < n - 1 else d0
        l0, l1 = math.hypot(*d0), math.hypot(*d1); k = (d0[0] / l0 + d1[0] / l1, d0[1] / l0 + d1[1] / l1); l = math.hypot(*k)
        k = (k[0] / l, k[1] / l); co = max(.6, k[0] * d1[0] / l1 + k[1] * d1[1] / l1)
        nm.append((-k[1] / co, k[0] / co))
    w0, w1 = lanes[0][0], lanes[-1][1]
    g = [max(ground(p[0] + m[0] * w, p[1] + m[1] * w) for w in (w0, 0, w1)) for p, m in zip(dense, nm)]
    at = lambda i, w, y: (dense[i][0] + nm[i][0] * w, g[i] + y, dense[i][1] + nm[i][1] * w)
    run = 0
    for i in range(n - 1):
        L = math.dist(dense[i], dense[i + 1])
        for k, (a, b, h, c) in enumerate(lanes):
            ATL.poly([at(i, a, h), at(i, b, h), at(i + 1, b, h), at(i + 1, a, h)], c,
                     [uvr('ashlar', p / 3.2, q) for p, q in ((run, 0), (run, 1), (run + L, 1), (run + L, 0))], (0, 1, 0))
            for w, o, h2 in ((a, -1, lanes[k - 1][2] if k else -lo), (b, 1, lanes[k + 1][2] if k + 1 < len(lanes) else -lo)):
                if h2 < h - .02: ATL.poly([at(i, w, h2), at(i + 1, w, h2), at(i + 1, w, h), at(i, w, h)], STONE_D, None, (nm[i][0] * o, 0, nm[i][1] * o))
        run += L
    for i, j in ((0, 1), (n - 1, n - 2)):
        o = (dense[i][0] - dense[j][0], 0, dense[i][1] - dense[j][1])
        for a, b, h, c in lanes: ATL.poly([at(i, a, -lo), at(i, b, -lo), at(i, b, h), at(i, a, h)], STONE_D, None, o)


# -- walls ----------------------------------------------------------------------------------------------------------
def wall(pts, h, t, sub=9.0, stone=.45, solid=True, closed_ends=(1, 1), up=0xc9bda4, reg='plaster'):
    """Tiled wall that follows the ground: stone foot, upper part, little tile roof with a plastered ridge."""
    P2 = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        n = max(1, round(math.dist(a, b) / sub)); P2 += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    n = len(P2); nm = []
    for i in range(n):
        a, b, c = P2[max(0, i - 1)], P2[i], P2[min(n - 1, i + 1)]
        d0 = (b[0] - a[0], b[1] - a[1]) if i else (c[0] - b[0], c[1] - b[1]); d1 = (c[0] - b[0], c[1] - b[1]) if i < n - 1 else d0
        l0, l1 = math.hypot(*d0), math.hypot(*d1); k = (d0[0] / l0 + d1[0] / l1, d0[1] / l0 + d1[1] / l1); l = math.hypot(*k)
        k = (k[0] / l, k[1] / l); co = max(.6, k[0] * d1[0] / l1 + k[1] * d1[1] / l1); nm.append((-k[1] / co, k[0] / co))
    g = [ground(*p) for p in P2]
    lows = [min(ground(p[0] + m[0] * s * t, p[1] + m[1] * s * t) for s in (-1, 1)) for p, m in zip(P2, nm)]
    top = [max(q, l + h - .5) + 0 for q, l in zip([v + h for v in g], lows)]
    at = lambda i, w, y: (P2[i][0] + nm[i][0] * w, y, P2[i][1] + nm[i][1] * w)
    ht, e, rh, run = t / 2, t / 2 + .3, .34, 0
    for i in range(n - 1):
        j, L = i + 1, math.dist(P2[i], P2[i + 1])
        for s in (-1, 1):
            o = (nm[i][0] * s, 0, nm[i][1] * s); q = lambda w0, y0, w1, y1, c, uv=None, hint=o, acc=ATL: acc.poly([at(i, s * w0, y0[i]), at(j, s * w0, y0[j]), at(j, s * w1, y1[j]), at(i, s * w1, y1[i])], c, uv, hint)
            tile = lambda r, k, a=0, b=1: [uvr(r, run / k, a), uvr(r, (run + L) / k, a), uvr(r, (run + L) / k, b), uvr(r, run / k, b)]
            mid = [T - h * (1 - stone) for T in top]; bot = [l - .7 for l in lows]
            q(ht + .03, bot, ht + .005, mid, STONE, tile('ashlar', 3.6))
            q(ht, mid, ht, top, up, tile(reg, 3.0))
            q(ht, top, e, [T - .02 for T in top], 0x7d7466, None, (0, -1, 0))
            q(e, [T - .02 for T in top], e, [T + .13 for T in top], C_WHITE, tile('tileend', 4))
            a, b = run / 1.35, (run + L) / 1.35
            q(e, [T + .13 for T in top], .1, [T + .13 + rh for T in top], lin(P.C_GIWA), [(a, 0), (b, 0), (b, .35), (a, .35)], (o[0] * .5, 1, o[2] * .5), GIWA)
            q(.13, [T + rh for T in top], .1, [T + rh + .27 for T in top], P.C_TILE_M)
        ATL.poly([at(i, -.1, top[i] + rh + .27), at(j, -.1, top[j] + rh + .27), at(j, .1, top[j] + rh + .27), at(i, .1, top[i] + rh + .27)], P.C_TILE_L, None, (0, 1, 0))
        run += L
    for i, k in ((0, 1), (n - 1, n - 2)):
        if not closed_ends[0 if i == 0 else 1]: continue
        o = (P2[i][0] - P2[k][0], 0, P2[i][1] - P2[k][1]); T = top[i]
        ATL.poly([at(i, -ht, lows[i] - .7), at(i, ht, lows[i] - .7), at(i, ht, T), at(i, -ht, T)], STONE, quad_uv('ashlar', 0, .2), o)
        ATL.poly([at(i, -e, T - .02), at(i, e, T - .02), at(i, e, T + .13), at(i, .1, T + .13 + rh), at(i, .1, T + rh + .27), at(i, -.1, T + rh + .27), at(i, -.1, T + .13 + rh), at(i, -e, T + .13)], P.C_TILE_D, None, o)
    k0 = 0
    for a, b in zip(pts, pts[1:]):                       # one collider for each straight run, as before
        L = math.dist(a, b); d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); w = max(t / 2 + .05, .3); m = (-d[1] * w, d[0] * w)
        near = [top[i] for i, p in enumerate(P2) if abs((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) < .05 and -.1 < (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] < L + .1]
        COLL.append({'pts': [[round(v, 2) for v in q] for q in ((a[0] + m[0], a[1] + m[1]), (b[0] + m[0], b[1] + m[1]), (b[0] - m[0], b[1] - m[1]), (a[0] - m[0], a[1] - m[1]))], 'h': round(max(near) + .5, 2)})


# -- tomb: mound and stone figures ----------------------------------------------------------------------------------
def official(F, u, v, s):                                # civil official holding a tablet
    y = gr(F, u, v)
    box(F, u - .4 * s, u + .4 * s, v - .34 * s, v + .34 * s, y - .3, y + .14, STONE_D)
    y += .13
    k = lambda h, ru, rv, dv=0: (y + h * s, u, v + dv * s, ru * s, rv * s)
    loft(F, [k(0, .33, .27), k(.8, .3, .25), k(1.2, .34, .25), k(1.36, .16, .15)], 6, FIG, caps=(0, 0), rot=0)
    loft(F, [k(1.34, .13, .13), k(1.44, .17, .17, .02), k(1.68, .175, .165)], 6, FIG, caps=(0, 1), rot=0)
    taper(F, u, v, y + 1.68 * s, y + 1.9 * s, .15 * s, .1 * s, .12 * s, .06 * s, FIG_D)
    box(F, u - .19 * s, u + .19 * s, v + .1 * s, v + .32 * s, y + .86 * s, y + 1.04 * s, FIG, sides=(1, 0, 1, 1), bottom=True)
    taper(F, u, v + .3 * s, y + .92 * s, y + 1.36 * s, .05 * s, .025 * s, .04 * s, .02 * s, FIG_D)


def beast(F0, u, v, da, s, kind):                        # looks along +u of its own frame
    F = rot_frame(F0, u, v, da); y = gr(F0, u, v)
    if kind == 'tiger':                                  # seated
        box(F, -.42 * s, .42 * s, -.28 * s, .28 * s, y - .3, y + .1, STONE_D); y += .1
        loft(F, [(y, -.12 * s, 0, .32 * s, .26 * s), (y + .4 * s, -.06 * s, 0, .27 * s, .23 * s), (y + .78 * s, .1 * s, 0, .16 * s, .17 * s)], 6, FIG, caps=(0, 0))
        loft(F, [(-.04 * s, y + .86 * s, 0, .15 * s, .16 * s), (.14 * s, y + .9 * s, 0, .19 * s, .2 * s), (.32 * s, y + .86 * s, 0, .16 * s, .16 * s), (.42 * s, y + .82 * s, 0, .09 * s, .1 * s)], 6, FIG, 'u', caps=(1, 1))
        for w in (-.13, .13): taper(F, .24 * s, w * s, y, y + .55 * s, .07 * s, .06 * s, .06 * s, .05 * s, FIG, top=False)
        return
    L, h = (.62, .62) if kind == 'horse' else (.46, .42)
    L, h = L * s, h * s; b = .24 * s if kind == 'horse' else .2 * s
    box(F, -L * 1.2, L * 1.25, -b * 1.35, b * 1.35, y - .3, y + .1, STONE_D); y += .1
    yc = y + h + b * .85
    loft(F, [(-L, yc, 0, b * .8, b * .7), (-L * .6, yc + .02, 0, b * 1.1, b), (L * .4, yc, 0, b, b * .95), (L * .85, yc + .06 * s, 0, b * .95, b * .75)], 6, FIG, 'u', caps=(1, 0))
    box(F, -L * .75, L * .65, -b * .45, b * .45, y, yc - b * .5, FIG_D, top=False, sides=(1, 1, 1, 1))    # stone left between the legs
    for a in (-L * .74, L * .62): taper(F, a, 0, y, yc - b * .3, .08 * s, b * .85, .1 * s, b * .9, FIG, top=False)
    if kind == 'horse':
        loft(F, [(L * .62, yc + b * .25, 0, b * .95, b * .62), (L * .98, yc + b * 1.6, 0, b * .72, b * .5), (L * 1.16, yc + b * 2.35, 0, b * .5, b * .42)], 6, FIG, 'u', caps=(0, 1))
        loft(F, [(L * .98, yc + b * 2.3, 0, b * .5, b * .42), (L * 1.3, yc + b * 2.0, 0, b * .42, b * .36), (L * 1.55, yc + b * 1.62, 0, b * .28, b * .26)], 6, FIG, 'u', caps=(0, 1))
    else:
        loft(F, [(L * .62, yc + b * .3, 0, b * .9, b * .7), (L * 1.02, yc + b * 1.1, 0, b * .62, b * .55), (L * 1.42, yc + b * .8, 0, b * .36, b * .32)], 6, FIG, 'u', caps=(0, 1))
        for w in (-1, 1): box(F, L * .86, L * 1.12, w * b * .6 - .05 * s, w * b * .6 + .05 * s, yc + b * .7, yc + b * 1.3, FIG_D)


def lantern(F, u, v, s):                                 # 장명등, four-sided as on tombs of the time
    y = gr(F, u, v) - .02; B = lambda r0, r1, a, b, c=FIG, t=True: taper(F, u, v, y + a * s, y + b * s, r0 * s, r0 * s, r1 * s, r1 * s, c, top=t)
    B(.44, .42, -.3, .22, STONE_D); B(.36, .24, .22, .42); B(.24, .24, .42, .78, t=False); B(.26, .4, .78, 1.0)
    B(.27, .27, 1.0, 1.42, 0x2f2b27, False)
    for a in (-1, 1):
        for b in (-1, 1): taper(F, u + a * .235 * s, v + b * .235 * s, y + 1.0 * s, y + 1.42 * s, .06 * s, .06 * s, .06 * s, .06 * s, FIG, top=False)
    box(F, u - .5 * s, u + .5 * s, v - .5 * s, v + .5 * s, y + 1.42 * s, y + 1.52 * s, FIG, top=False, bottom=True)
    B(.5, .12, 1.52, 1.86, FIG_D); B(.13, .02, 1.86, 2.12)


def tomb(x, z, a, R, H, s, kerb, sheep):
    F = Frame(x, z, a); lo, hi = span(F, -R, R, -R, R); y = (lo + hi) / 2 + .1
    k = lambda h, r: (y + h * H, 0, 0, r * R, r * R); n = 12
    if kerb:
        loft(F, [(lo - .4, 0, 0, R * 1.05, R * 1.05), (y + .26, 0, 0, R * 1.03, R * 1.03)], 12, STONE, caps=(0, 1), smooth=False)
    prof = [(.0, 1.0), (.3, .955), (.58, .83), (.8, .63), (.94, .37), (1.0, .0)]
    cols = [0x6d7c42, 0x74844a, 0x7c8b50, 0x818f54, 0x84915a]
    base = [(lo - .4 - y) / H] if not kerb else [.12]
    rings = [(base[0], 1.0)] + ([] if kerb else [(.0, 1.0)]) + prof[1:-1]
    for (h0, r0), (h1, r1), c in zip(rings, rings[1:], [cols[0]] * (len(rings) - 4) + cols[1:]):
        loft(F, [k(h0, r0), k(h1, r1)], n, c, caps=(0, 0))
    for i in range(n):
        q = [F.p(R * .37 * math.cos(2 * math.pi * (j + .5) / n), y + .94 * H, R * .37 * math.sin(2 * math.pi * (j + .5) / n)) for j in (i, i + 1)]
        ATL.poly([F.p(0, y + H, 0), *q], cols[4], None, (0, 1, 0), smooth=True)
    # table on four drum stones
    v = R + 1.15 * s; g = gr(F, 0, v)
    for u in (-.75, .75):
        for w in (-.32, .32): taper(F, u * s, v + w * s, g - .3, g + .34 * s, .15 * s, .15 * s, .17 * s, .17 * s, STONE_D, top=False)
    box(F, -1.15 * s, 1.15 * s, v - .6 * s, v + .6 * s, g + .34 * s, g + .66 * s, FIG, bottom=True)
    lantern(F, 0, R + 4.2 * s, s)
    for u in (-1, 1):
        w = R + 2.6 * s; g = gr(F, u * 3.5 * s, w)       # 망주석
        loft(F, [(g - .3, u * 3.5 * s, w, .34 * s, .34 * s), (g + .3 * s, u * 3.5 * s, w, .3 * s, .3 * s), (g + .5 * s, u * 3.5 * s, w, .16 * s, .16 * s), (g + 1.72 * s, u * 3.5 * s, w, .14 * s, .14 * s),
                 (g + 1.82 * s, u * 3.5 * s, w, .22 * s, .22 * s), (g + 2.2 * s, u * 3.5 * s, w, .09 * s, .09 * s)], 6, FIG, smooth=False)
        official(F, u * 4.1 * s, R + 4.3 * s, s)
        beast(F, u * 5.3 * s, R + 4.2 * s, math.pi / 2, s, 'horse')
        out = 0 if u > 0 else math.pi                    # the animals beside the mound look outwards
        beast(F, u * (R + 1.35 * s), -R * .1 if sheep else R * .25, out, s, 'tiger')
        if sheep: beast(F, u * (R + 1.35 * s), R * .5, out, s, 'sheep')
    coll(F, -R * .8, R * .8, -R * .8, R * .8, y + H * .9)
    FAR.append(['b', x, lo, z, R * 1.6, H, R * 1.6, -a, 0x6f7d45])


# -- gatehouse in the south wall ------------------------------------------------------------------------------------
def gatehouse(x, z, a, W, D):
    F = Frame(x, z, a); w, d = W / 2, D / 2
    lo, hi = span(F, -w - .8, w + .8, -d - .8, d + .8); f = hi + .14
    P.platform(F, w + .75, -d - .75, d + .75, lo - .7, f, 1, col=STONE)
    y1 = f + 2.75; us = [-w + 2 * w * i / 5 for i in range(6)]
    for u in us:                                         # square posts
        for v in (-d, d): box(F, u - .12, u + .12, v - .12, v + .12, f, y1, P.C_COLUMN, top=False, sides=(v > 0, v < 0, u > 0 and u == us[-1], u == us[0]))
    for wh in ('front', 'back'):
        S = P.Side(x, z, a, wh, W, D)
        for i in range(5):
            b0, b1 = us[i] + .05, us[i + 1] - .05
            if i == 2:                                   # plank gate leaves with iron studs, in a red frame
                rq(S.F, b0, b1, f, y1 - .2, -.12, C_WHITE, 'gate', ru=(0, .5))
                beam(S.F, b0, b1, f - .02, f + .18, -.12, .06, PAL['frame'], top=True)
                rq(S.F, -.012, .012, f + .18, y1 - .2, -.11, 0x1d1512)
            else: P.wall_bay(S, b0, b1, f, y1 - .2, 2, dict(PAL, brick=False), 'window' if i in (1, 3) and wh == 'front' else None)
        beam(S.F, -w - .1, w + .1, y1 - .2, y1 + .05, -.1, .1, PAL['frame'], bot=True, ends=True)
        rq(S.F, -w - .1, w + .1, y1 + .05, y1 + .22, .09, PAL['arm'][0])
        steps(S.F, 0, .8, .81, f, 7)
    for wh in ('left', 'right'):
        S = P.Side(x, z, a, wh, W, D)
        P.wall_bay(S, -d + .1, d - .1, f, y1 - .2, 2, PAL); beam(S.F, -d, d, y1 - .2, y1 + .22, -.1, .09, PAL['frame'])
    B, th = d + 1.15, .22
    R = P.RoofShape(W + 1.7, 2 * B, 0, 1.75, 'matbae', th)
    R.ye = y1 + .2 + th - R.H * P.g_prof(1 - d / B); R.yr = R.ye + R.H; R.wall_top = y1 + .2
    P.rich_roof(F, R, 2, PAL, False, wall=(W, D))
    coll(F, -w - .75, w + .75, -d - .75, d + .75, R.yr + .4)


def build():
    AN, AS = 1.024, 1.07                                 # front directions (-.855, .52) and (-.877, .48)
    fn, fs = (-math.sin(AN), math.cos(AN)), (-math.sin(AS), math.cos(AS))
    # Yeonghwiwon, the northern and larger one
    F, f, vf, lo = jeongjagak(-5.9, -50.4, AN, 9.0, 5.4, 3.8, 8.35, 4.5, 1.35, 2.95, 3.25, 2)
    p = lambda u, v: F.p(u, 0, v)[::2]
    lanes = [(-1.25, .05, .2, 0xc8c1b3), (.05, 1.15, .1, 0xb4ada0)]
    path([p(.55, 38.2), p(.55, vf + 2.0), p(6.0, vf + 2.0), p(6.0, 6.6)], [(-l1, -l0, h, c) for l0, l1, h, c in lanes[::-1]])
    hongsal(*p(.55, 39.0), AN)
    bigak(4.2, -32.0, AN, 1.0)
    # Sunginwon, for the child prince: smaller, spirit path only
    F, f, vf, lo = jeongjagak(8.9, 49.05, AS, 7.2, 4.7, 3.2, 6.75, 3.95, 1.15, 2.75, 2.8, 2)
    p = lambda u, v: F.p(u, 0, v)[::2]
    path([p(0, 29.2), p(0, vf + 1.5), p(4.6, vf + 1.5), p(4.6, 5.6)], [(-.65, .65, .17, 0xc3bcae)])
    hongsal(*p(0, 30.0), AS, .92)
    bigak(15.9, 61.35, AS, .88)
    # curved walls behind the mounds (places from the outlines used before)
    wall([(29.38, -79.84), (35.38, -83.22), (41.8, -81.39), (45.48, -75.47), (42.95, -69.54), (36.9, -66.08)], 2.0, .56, 9, .5, up=0xa99e90, reg='ashlar')
    wall([(27.73, 32.79), (33.77, 30.4), (38.87, 33.8), (38.84, 39.8), (33.32, 43.19)], 1.8, .52, 9, .5, up=0xa99e90, reg='ashlar')
    tomb(38.7, -75.4, AN, 3.35, 2.35, 1.0, True, True)
    tomb(33.6, 36.35, AS, 2.65, 1.85, .84, False, False)
    # garden walls: beside the gatehouse in the south-west, and round the keepers' house in the north-west
    wall([(-62.06, 48.78), (-57.19, 87.01), (-54.41, 92.35), (-46.9, 91.5)], 2.2, .5, 13)
    wall([(-33.9, 90.26), (-27.13, 89.66), (-22.3, 91.31), (-21.72, 104.97)], 2.2, .5, 14)
    wall([(-54.51, -56.94), (-49.06, -55.66), (-40.02, -67.84), (-38.73, -73.55), (-62.06, -92.96)], 2.1, .5, 15)
    gatehouse(-40.34, 90.9, -.098, 11.2, 4.6)


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    img = lambda n: P.load_canonical_tex(n, None)[0]
    obs = [P.make_obj('palace_atlas', ATL, P.material('Palace_Atlas', img('palace-atlas'), .78)),
           P.make_obj('palace_giwa', GIWA, P.material('Palace_Giwa', img('palace-giwa'), .72), smooth=True)]
    for ob in obs: ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_normals=True, export_texcoords=True,
                              export_materials='EXPORT', export_image_format='AUTO', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    rd = lambda q: round(q, 4) if isinstance(q, float) else q
    json.dump({'coll': COLL, 'farShapes': [[rd(q) for q in s] for s in FAR]}, open(out + '.meta.json', 'w'))
    print('triangles', sum(len(q) - 2 for a in (ATL, GIWA) for q in a.f), 'colliders', len(COLL))


if __name__ == '__main__':
    out = os.path.abspath(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else '/tmp/palace-hongneung.glb'
    os.makedirs(os.path.dirname(out), exist_ok=True)
    export(out)
