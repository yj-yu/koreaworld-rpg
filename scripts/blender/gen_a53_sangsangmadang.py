"""
KT&G Sangsangmadang Hongdae (홍대 상상마당), Eoulmadang-ro 65, opened 2007.

  /tmp/bv/bin/python scripts/blender/gen_a53_sangsangmadang.py -- out.glb   (raw file to inspect)
  /tmp/bv/bin/python scripts/blender/gen_a53_sangsangmadang.py              (compressed, in place)

Facts and where they come from
  - Seven storeys above ground, four below: Yonsei Chunchu 11937, bravo.etoday.co.kr 6147.
  - "Why Butter" by architect Bae Dae-yong. The front is glass; load bearing curved concrete runs
    over it like butter on bread and like open butterfly wings, and the pattern gathers at the ground
    floor shop: getabout.hanatour.com 123833. Lonely Planet describes the same concrete pattern.
  - Satellite picture (Esri World Imagery, looked at, not stored): flat grey roof, light concrete
    parapet, light coloured plant. Too blurred here to read the facade.
Estimates: the course of every single concrete vein (no photograph was available, only the
  descriptions), how far the pattern turns the south corner, window layout of the side and rear walls,
  storey heights, roof plant. The box of 19 x 19 x 28.1 m, the origin and the collider are unchanged.
"""
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from hero_output import export_hero
from gen_a58_sarang_church import Bucket, export, wall

CONC, CONC2, JOINT = 0xb4b1a9, 0xa3a098, 0x807e78
GLASS, FRAME, SLAB = 0x3c4f58, 0x2b2f33, 0x4b4f52
E, TOP, ROOF = 9.5, 26.6, 25.5
FLOORS = [.25] + [4.5 + 3.5 * k for k in range(7)]
CELL = .15


def veins():
    """Concrete lines on the unrolled front: u 0 at the south east corner, 19 at the north end,
    negative u on the south side. Yields point lists with half widths."""
    def q(a, c, b, w0, w1):
        t = np.linspace(0, 1, 26)[:, None]
        a, b, c = map(np.array, (a, b, c))
        return (1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b, w0 + (w1 - w0) * t[:, 0]
    # wings: long veins leave the body above the entrance and open towards the edges
    L = [q((8.8, 5.3), (8.2, 18), (5.6, 27), .36, .27),
         q((8.3, 4.9), (6.2, 15), (.6, 27), .36, .27),
         q((7.9, 4.4), (3.6, 13.5), (-6.5, 25.5), .36, .27),
         q((7.4, 3.8), (2.2, 9.8), (-10, 18.2), .36, .28),
         q((7.0, 3.0), (.5, 5.6), (-10, 10.8), .4, .3)]
    R = [q((10.4, 5.3), (10.4, 17), (12.2, 27), .36, .27),
         q((11.0, 4.8), (12.6, 14), (17.2, 27), .36, .27),
         q((11.6, 4.0), (14.4, 11), (19.4, 20.4), .36, .28),
         q((12.1, 3.0), (15.6, 6.4), (19.4, 12.2), .4, .3)]
    yield from L + R
    # cross veins: bowed ties between neighbours, staggered so that the cells look grown
    for S, at in ((L, ((.36, .68), (.27, .52, .8), (.4, .66, .88), (.3, .56, .8))),
                  (R, ((.33, .62, .86), (.45, .74), (.34, .66)))):
        for (a, b), ts in zip(zip(S, S[1:]), at):
            for t in ts:
                p, r = a[0][int(t * 25)], b[0][int(min(1, t + .05) * 25)]
                m = (p + r) / 2 + (p + r - 2 * np.array([9.5, 4])) * .045
                yield q(p, m, r, .27, .27)
    p, r = L[0][0][12], R[0][0][14]
    yield q(p, (9.4, 17.6), r, .3, .3)
    p, r = L[0][0][20], R[0][0][21]
    yield q(p, (9.0, 24.4), r, .26, .26)
    # legs: the lines come down on both sides of the shop front
    yield q((6.0, 0), (9.6, 11), (13.2, 0), .42, .42)
    yield q((.2, 7.2), (1.5, 3.4), (.3, 0), .3, .5)
    yield q((18.6, 10.8), (17.4, 4), (18.8, 0), .3, .45)
    # frame: coping, corner post, ends
    for a, b, w in (((-9.4, TOP), (19, TOP), 1.24), ((0, 0), (0, 27), .42), ((19, 0), (19, 27), .4), ((-9.4, 0), (-9.4, 27), .3)):
        yield q(a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), b, w, w)


def field(u0, u1, v0, v1):
    """Signed distance to the concrete with soft joints. Negative is solid."""
    U = np.linspace(u0, u1, round((u1 - u0) / CELL) + 1)
    V = np.linspace(v0, v1, round((v1 - v0) / CELL) + 1)
    g = np.stack(np.meshgrid(U, V, indexing='ij'), -1)
    k, acc = .2, np.zeros(g.shape[:2])
    for P, w in veins():
        d = np.full(g.shape[:2], 99.)
        for a, b, wa, wb in zip(P, P[1:], w, w[1:]):
            ab = b - a
            t = np.clip(((g - a) @ ab) / (ab @ ab), 0, 1)
            d = np.minimum(d, np.linalg.norm(g - a - t[..., None] * ab, axis=-1) - wa - (wb - wa) * t)
        acc += np.exp(-np.clip(d, -3, 60) / k)
    f = -k * np.log(acc + 1e-30)
    f[0], f[-1], f[:, 0], f[:, -1] = (np.minimum(x, -.02) for x in (f[0], f[-1], f[:, 0], f[:, -1]))
    return U, V, f


def openings(u0, u1, v0, v1, tol=.022):
    """Trace the glass openings between the veins (marching squares) and thin the outline."""
    U, V, f = field(u0, u1, v0, v1)
    link, pos = {}, {}

    def cut(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in pos:
            (i, j), (m, n) = k
            t = f[i, j] / (f[i, j] - f[m, n])
            pos[k] = (U[i] + (U[m] - U[i]) * t, V[j] + (V[n] - V[j]) * t)
        return k
    for i in range(len(U) - 1):
        for j in range(len(V) - 1):
            c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            s = [f[p] > 0 for p in c]
            out = [cut(c[e], c[(e + 1) % 4]) for e in range(4) if s[e] and not s[(e + 1) % 4]]
            inn = [cut(c[e], c[(e + 1) % 4]) for e in range(4) if not s[e] and s[(e + 1) % 4]]
            if len(out) == 1:
                link[out[0]] = inn[0]
            elif len(out) == 2:
                link[out[0]], link[out[1]] = inn[0], inn[1]
    loops = []
    while link:
        k = s = next(iter(link))
        L = []
        while k in link:
            L.append(pos[k])
            k = link.pop(k)
        L = np.array(L)
        x, y = L.T
        if abs(np.sum(x * np.roll(y, -1) - y * np.roll(x, -1))) / 2 < .5:
            continue

        def thin(P):
            if len(P) < 3:
                return [P[0]]
            d = P[-1] - P[0]
            h = np.abs((P[:, 0] - P[0, 0]) * d[1] - (P[:, 1] - P[0, 1]) * d[0]) / max(1e-9, np.hypot(*d))
            m = int(h.argmax())
            return thin(P[:m + 1]) + thin(P[m:]) if h[m] > tol else [P[0]]
        far = int(np.linalg.norm(L - L[0], axis=1).argmax())
        loops.append([tuple(p) for p in thin(L[:far + 1]) + thin(np.vstack([L[far:], L[:1]]))])
    return loops


# sides: u grows to the right of someone facing the wall, o is outwards from the wall line
SIDE = {'e': lambda u, v, o: (E + o, v, E - u), 's': lambda u, v, o: (E + u, v, E + o),
        'n': lambda u, v, o: (E - u, v, -E - o), 'w': lambda u, v, o: (-E - o, v, -E + u)}


def quad(B, at, u0, u1, v0, v1, o, col, s=1.0):
    B.poly([at(u0, v0, o), at(u1, v0, o), at(u1, v1, o), at(u0, v1, o)], col, s)


def pierced(B, at, u0, u1, v0, v1, holes, depth, col):
    """Wall of real thickness with openings: face and reveals."""
    from mathutils import Vector
    from mathutils.geometry import tessellate_polygon
    loops = [[(u0, v0), (u1, v0), (u1, v1), (u0, v1)]] + holes
    flat = [p for l in loops for p in l]
    for t in tessellate_polygon([[Vector((*p, 0)) for p in l] for l in loops]):
        a, b, c = (flat[i] for i in t)
        k = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(k) > 1e-7:
            B.poly([at(*p, 0) for p in ((a, b, c) if k > 0 else (a, c, b))], col)
    for h in holes:
        area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(h, h[1:] + h[:1]))
        h = h if area > 0 else h[::-1]
        for p, q in zip(h, h[1:] + h[:1]):
            # light from above: sills are pale, heads are dark
            s = .84 + .12 * (q[0] - p[0]) / math.dist(p, q)
            B.poly([at(*p, 0), at(*q, 0), at(*q, -depth), at(*p, -depth)], col, s)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rnd = random.Random(53)
    C = Bucket('Curved_Concrete', .86, 0)
    T = Bucket('Dark_Steel_Trim', .45, .5)
    G = Bucket('Gallery_Curtainwall_Glass', .12, .4)
    P = Bucket('Roof_Paving_Plant', .8, .05)
    L = Bucket('Night_Glow_Gallery_Warm', .12, .4, (1, .84, .54), 2)
    box = [(-E, -E), (-E, E), (E, E), (E, -E)]
    wall(P, box, -3.5, .25, 0x4a4b4c)
    P.cap([box], .25, 0x8f8c85)

    # glass skin behind the veins, floor edges, mullions, lit rooms
    IN = -.62
    for side, u0, u1 in (('e', 0.6, 18.75), ('s', -9.4, -.6)):
        at = SIDE[side]
        pierced(C, at, 0 if side == 'e' else -9.4, 19 if side == 'e' else 0, .25, TOP,
                openings(0 if side == 'e' else -9.4, 19 if side == 'e' else 0, .25, TOP), .55, CONC)
        n = round((u1 - u0) / 1.5)
        w = (u1 - u0) / n
        for f in range(7):
            a, b = FLOORS[f], FLOORS[f + 1]
            for k in range(n):
                door = side == 'e' and f == 0 and 5 <= k <= 6
                lit = rnd.random() < (.7 if f < 2 else .3)
                quad(L if lit or door else G, at, u0 + k * w, u0 + (k + 1) * w, a, b, IN, GLASS, .85 + .3 * rnd.random())
            quad(P, at, u0, u1, b - .3, b + .12, IN + .05, SLAB)
            if f:
                quad(T, at, u0, u1, a + 1.05, a + 1.12, IN + .05, FRAME)
        for k in range(n + 1):
            u = u0 + k * w
            for x, y0 in ((u, .25),):
                quad(T, at, x - .04, x + .04, y0, ROOF, IN + .07, FRAME)
    at = SIDE['e']
    # entrance: two pairs of glass doors, head, pulls, flat steel canopy, one low step
    u0, w = .6 + 5 * 18.15 / 12, 18.15 / 12
    for k in range(5):
        x = u0 + k * w / 2
        quad(T, at, x - .06, x + .06, .25, 2.95, IN + .1, FRAME, .8)
        if k % 2:
            for s in (-.14, .14):
                quad(T, at, x + s - .025, x + s + .025, 1.0, 2.0, IN + .13, 0xaeb2b4, 1.1)
    quad(T, at, u0 - .06, u0 + 2 * w + .06, 2.85, 3.15, IN + .11, FRAME, .8)
    T.box(E - .5, E + 1.15, 3.35, 3.52, E - u0 - 2 * w - .12, E - u0 + .12, FRAME)
    quad(L, lambda a, b, o: (b, o, E - a), u0, u0 + 2 * w, E + .5, E + .62, 3.34, 0xb9b2a2)
    P.box(E, E + .7, -.4, .1, E - u0 - 2 * w - .3, E - u0 + .3, 0x9b9890, 1, 'wb')

    # plain concrete walls: formwork joints, windows with reveals, sills
    def plain(side, u0, u1, cols, ww, hh, skipf=()):
        at, H = SIDE[side], []
        for f in range(1, 7):
            for c in cols:
                if (f, c) not in skipf:
                    a = FLOORS[f] + 1.0
                    H.append([(c, a), (c + ww, a), (c + ww, a + hh), (c, a + hh)])
        pierced(C, at, u0, u1, .25, TOP, H, .3, CONC2)
        for h in H:
            (a, b), (c, d) = h[0], h[2]
            quad(L if rnd.random() < .35 else G, at, a, c, b, d, -.3, GLASS, .8 + .3 * rnd.random())
            m = a + (c - a) * .5
            quad(T, at, m - .035, m + .035, b, d, -.26, FRAME)
            quad(T, at, a, c, b, b + .07, -.25, FRAME)
        for f in range(1, 7):
            quad(P, at, u0, u1, FLOORS[f] - .03, FLOORS[f] + .03, .006, JOINT)
        u = u0 + 3.1
        while u < u1 - .5:
            if not any(c - .1 < u < c + ww + .1 for c in cols):
                quad(P, at, u - .02, u + .02, .25, TOP, .006, JOINT)
            u += 3.1
    plain('s', -19, -9.4, (-17.6, -13.2), 2.4, 1.5)
    plain('w', 0, 19, (2.0, 7.9, 13.8), 2.2, 1.3, {(f, 2.0) for f in range(1, 7)})
    plain('n', 0, 19, (1.6, 8.4, 14.6), 2.2, 1.3, {(f, 14.6) for f in (1, 2, 5)})
    # rear service door and louvre, side door
    for side, a, b, h, c in (('w', 3, 5.2, 2.6, 0x5a5f62), ('s', -12, -11, 2.4, 0x5a5f62), ('n', 9, 12.4, 2.9, 0x6b7073)):
        at = SIDE[side]
        quad(T, at, a - .1, b + .1, .25, .25 + h + .1, .02, FRAME)
        quad(T, at, a, b, .25, .25 + h, .04, c)
        for k in range(1, 5 if side == 'n' else 2):
            quad(T, at, a, b, .25 + h * k / 5, .29 + h * k / 5, .05, FRAME)
    for side, u in (('w', 6.2), ('n', 6.2)):
        x, y, z = SIDE[side](u, 0, .08)
        T.box(x - .07, x + .07, .3, ROOF, z - .07, z + .07, 0x8b8d8c, 1, 'tb')

    # roof: thick parapet, grey deck, stair and lift house, plant on plinths
    ins = [(-E + .4, -E + .4), (-E + .4, E - .4), (E - .4, E - .4), (E - .4, -E + .4)]
    P.cap([ins], ROOF, 0x82837f)
    wall(C, ins, ROOF, TOP, CONC, .85, inside=True)
    for i in range(4):
        j = (i + 1) % 4
        C.poly([(ins[i][0], TOP, ins[i][1]), (box[i][0], TOP, box[i][1]), (box[j][0], TOP, box[j][1]), (ins[j][0], TOP, ins[j][1])], CONC, 1.06)
    C.box(-8.6, -2.6, ROOF, 27.95, -8.6, -2.4, CONC, .97, 'tb')
    C.box(-8.8, -2.4, 27.9, 28.1, -8.8, -2.2, CONC, 1.04, '')
    quad(T, lambda u, v, o: (u, v, -2.4 + o), -5, -4, ROOF, 27.6, .02, 0x5a5f62)
    for k in range(6):
        T.box(-2.6, -2.55, 26 + k * .25, 26.12 + k * .25, -7, -4.4, 0x6b7073, 1, 'wb')
    for x, z, w, h, d in ((1, -6.8, 2.2, 1.7, 1.2), (4.2, -6.8, 2.2, 1.7, 1.2), (1, -4.4, 2.2, 1.7, 1.2), (4.2, -4.4, 2.2, 1.7, 1.2), (-7, 2.4, 1.6, 1.3, 2.6)):
        P.box(x, x + w, ROOF, ROOF + .15, z, z + d, 0x6e6f6b, 1, 'b')
        P.box(x + .08, x + w - .08, ROOF + .15, ROOF + h, z + .08, z + d - .08, 0xc9cac5, 1, 'b')
        quad(T, lambda u, v, o: (u, v, z + d - .08 + o), x + .25, x + w - .25, ROOF + .4, ROOF + h - .25, .01, 0x55595b)
        for c in (.28, .72):
            q = [(x + w * c + .38 * math.cos(-t * math.pi / 4), ROOF + h + .01, z + d / 2 + .38 * math.sin(-t * math.pi / 4)) for t in range(8)]
            T.poly(q, 0x3a3e40)
    T.box(-2.5, 1, ROOF + .3, ROOF + .55, -6.3, -5.9, 0xa5a8a6, 1, 'b')
    # cafe side deck with a rail behind the front parapet
    P.box(-1.5, 8.4, ROOF, ROOF + .12, 0, 8.4, 0x77695a, 1, 'b')
    rail = [(-1.5, 8.7), (8.7, 8.7), (8.7, -8.7)]
    for a, b in zip(rail, rail[1:]):
        x0, x1, z0, z1 = min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]), max(a[1], b[1])
        T.box(x0 - .03, x1 + .03, TOP + .42, TOP + .48, z0 - .03, z1 + .03, 0x7e8487)
    for k in range(6):
        T.box(8.67, 8.73, ROOF, TOP + .42, 8.6 - k * 3.4, 8.66 - k * 3.4, 0x7e8487, 1, 'tb')
        T.box(6.4 - k * 1.6, 6.46 - k * 1.6, ROOF, TOP + .42, 8.67, 8.73, 0x7e8487, 1, 'tb')
    export([C, T, G, P, L], out)


if __name__ == '__main__':
    export_hero(build, 'sangsangmadang')
