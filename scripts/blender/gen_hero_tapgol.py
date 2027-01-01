"""탑골공원 (Tapgol Park): 팔각정, 삼일문, park office, stele of Wongaksa and the park wall. palace-tapgol.glb.

  /tmp/bv/bin/python scripts/blender/gen_hero_tapgol.py              writes public/models/heroes
  ... -- /tmp/x.glb                                                  raw export for inspection

The ten-storey pagoda in its glass case is another model (seoul-wongaksa) and is not drawn here.

Facts
  팔각정 (Korean Wikipedia "탑골공원 팔각정", Encykorea E0058836): built 1902; five stepped courses of long
  stone all round; no timber floor, stone flags instead; outer posts 11 ja high and 12 ja apart, inner posts
  14 ja high (1 ja = 0.303 m); 몰익공 brackets; octagonal roof with double eaves; two-tier 절병통 finial; 토수.
  원각사비 (Encykorea E0014630): 1471, marble, 4.9 m in all, body 1.3 m wide; tortoise base whose shell has long
  parallel lines instead of hexagons, lotus-leaf saddle; dome-shaped head with two dragons and a pearl, cut
  from the same stone. Its place: OSM "서울원각사지대원각사비".
  삼일문: main gate on Jongno. Name, place and outline: OSM.
Estimates (no measured source found)
  the gate's roof (gabled, read from its plain rectangular outline), heights, doors and lettering; the whole
  look of the office; the house over the stele but for its outline (its
  drawn-in sides are those of tiled eaves); the wall's height and stone pattern; how far in the inner posts of the pavilion
  stand; the thickness of posts. The west, north and east gates, the 1966 relief panels
  and the statue are left out: their exact places are not known to us.
Ground heights along the wall are samples of the game terrain (scripts/palaces/sample-dem.mjs).
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ujeongchongguk import (  # noqa: E402
    C_W, G, GREEN, GREEN_D, LIME, PITCH, RED, RED_D, RED_L, STONE, STONE_D, STONE_T, TILE, TILE_D, TILE_L,
    Frame, Slope, board, box, export, export_hero, hip, hip_rafter, ikgong, lathe, lintel, ngon, paljak, plate,
    plaster, podium, poly, post, purlin, quad_uv, ridge, strip, strut, sweep, turned, uvr, wall_bay, window_bay, door_bay)

TAN = math.tan(math.pi / 8)
MARBLE, MARBLE_D = 0x9c988d, 0x807c72


def pavilion():
    O = Frame(-12.24, -8.29, 0.); faces = [turned(O, k * math.pi / 4) for k in range(8)]
    top, foot = .84, -.7
    ap = [4.86 + .235 * i for i in range(5)]; tops = [top - .2 * i for i in range(5)]
    for F in faces:
        for i, (a, y) in enumerate(zip(ap, tops)):
            w = a * TAN; low = tops[i + 1] - .01 if i < 4 else foot
            poly([F.p(-w, low, a), F.p(w, low, a), F.p(w, y, a), F.p(-w, y, a)], STONE if i % 2 else 0xa9a59c, F.d(0, 1),
                 [uvr('ashlar', u / 3.6 + .17 * i, v) for u, v in ((-w, .53), (w, .53), (w, 1), (-w, 1))])
            b = ap[i - 1] - .01 if i else 3.95; e = b * TAN
            poly([F.p(-w, y, a), F.p(w, y, a), F.p(e, y, b), F.p(-e, y, b)], STONE_T, (0, 1, 0))
    poly([O.p(3.95 / math.cos(math.pi / 8) * math.cos(math.tau * (i + .5) / 8), top, 3.95 / math.cos(math.pi / 8) * math.sin(math.tau * (i + .5) / 8)) for i in range(8)], 0x99958b, (0, 1, 0))
    for i in range(-4, 5):                           # flagstone joints
        h = math.sqrt(3.95 ** 2 - (i * .86) ** 2); strip(O, (-h, i * .86), (h, i * .86), top + .004, .012, 0x77736a)
        for j in range(-4, 4):
            u = (j + .5 * (i % 2)) * 1.05
            if math.hypot(u, abs(i) * .86 + .86) < 3.9: strip(O, (u, i * .86), (u, i * .86 + .86), top + .004, .012, 0x77736a)
    R = 12 * .303 / 2 / math.sin(math.pi / 8); wall = R * math.cos(math.pi / 8); half = R * math.sin(math.pi / 8)
    r2 = 2.72; h1, h2 = top + 11 * .303, top + 14 * .303; pl = h1 + .5
    for k, F in enumerate(faces):
        c = turned(O, (k + .5) * math.pi / 4)        # frame looking out through one corner
        post(c, 0, R, top, h1, .165, n=8); post(c, 0, r2, top, h2, .175, n=6)
        E = turned(c, 0, 0, R); ikgong(E, 0, h1 - .02, .82)
        sweep(c, [(0, h1 + .5, R - .1), (0, h1 + .5, r2)], [(-.1, .13), (-.1, -.15), (.1, -.15), (.1, .13)], GREEN)
        plate(c, [(r2 - .16, h2 - .32), (r2 - .42, h2 - .05), (r2 - .42, h2 + .1), (r2 + .42, h2 + .1), (r2 + .42, h2 - .05), (r2 + .16, h2 - .32)], 0, .13, GREEN, edge=0x9a5a44)
        W = turned(F, 0, 0, wall); lintel(W, -half, half, h1 - .27, h1, .1)
        strut(W, 0, h1, pl - .25, .5, True); purlin(W, -half, half, pl)
        plaster(W, -half, half, pl + .1, pl + .38, -.02)
        w2, d2 = r2 * math.sin(math.pi / 8), r2 * math.cos(math.pi / 8); I = turned(F, 0, 0, d2)
        lintel(I, -w2, w2, h2 - .24, h2 - .0, .08); purlin(I, -w2, w2, h2 + .36, .12, plain=True)
        A = 6.38
        S = Slope(F, A * TAN, A, 4.24, 4.45, .13, .3, 1., .42, .13, .5)
        S.tiles(4, 3, 2); S.eave(4, .93, 0x5d7467, 3)
        S.rafters(wall, half, .5, .06, reach=.62, dy=-.33, tip=False)
        S.rafters(wall, half, .44, .042, True, .08, .17, tip=False)
        hip(S, 1, 0, .95, 4, slim=True); hip_rafter(S, wall, half, 1)
    y = 4.24 + 4.45 - .22
    lathe(O, 0, 0, [(.62, y - .1), (.66, y + .12), (.42, y + .24), (.36, y + .34), (.5, y + .52), (.52, y + .68), (.34, y + .86), (.2, y + .95),
                    (.33, y + 1.08), (.35, y + 1.2), (.2, y + 1.36), (.09, y + 1.46), (.12, y + 1.55), (0, y + 1.78)], 9, TILE)
    lathe(O, 0, 0, [(.13, h2 + .5), (.13, y)], 6, RED)    # 찰주
    for k in range(4):
        c = turned(O, (k + .5) * math.pi / 4); sweep(c, [(0, h2 + .62, -r2), (0, h2 + .62, r2)], [(-.08, .1), (-.08, -.12), (.08, -.12), (.08, .1)], RED_D)


def plank_leaf(F, u0, u1, y0, y1, v=0., n=4):
    """판문: planks on cross battens with iron studs, seen from both sides."""
    box(F, u0, u1, v - .03, v + .03, y0, y1, RED)
    for i in range(1, n):
        u = u0 + (u1 - u0) * i / n
        for s in (-1, 1): poly([F.p(u - .007, y0, v + s * .032), F.p(u + .007, y0, v + s * .032), F.p(u + .007, y1, v + s * .032), F.p(u - .007, y1, v + s * .032)], 0x351411, F.d(0, s))
    for f in (.12, .5, .86):
        y = y0 + (y1 - y0) * f
        box(F, u0 + .02, u1 - .02, v + .03, v + .05, y - .045, y + .045, RED_D, 'b')
        for i in range(n):
            u = u0 + (u1 - u0) * (i + .5) / n; poly([F.p(u - .024, y, v + .052), F.p(u, y - .024, v + .052), F.p(u + .024, y, v + .052), F.p(u, y + .024, v + .052)], 0x2f2c29, F.d(0, 1))


def spikes(F, u0, u1, y0, y1, n):
    """홍살: a row of red bars above the door head."""
    for i in range(n):
        u = u0 + (u1 - u0) * (i + .5) / n; box(F, u - .022, u + .022, -.022, .022, y0, y1, RED_L, 'td')


def gate():
    F = Frame(11.97, 83.55, math.radians(-7.3)); W, D = 14.05, 5.85
    us, vs = [-5.9, -2.1, 2.1, 5.9], [-1.8, 0, 1.8]; base, foot, head = -.42, -1.29, 2.78
    for s in (-1, 1):                                # plinths under the side bays, the middle is level with the ground
        a, b = sorted((s * 1.78, s * 6.45))
        box(F, a, b, -2.35, 2.35, foot, base, STONE, 'd', 'ashlar', 4.6, (.53, 1), STONE_T)
        for i in range(1, 5): strip(F, (a + (b - a) * i / 5, -2.35), (a + (b - a) * i / 5, 2.35), base + .004, .009, 0x77736a)
    box(F, -1.78, 1.78, -2.35, 2.35, foot, -.585, 0x9c988f, 'dlr')
    for i in range(-2, 3): strip(F, (-1.78, i * .8), (1.78, i * .8), -.58, .009, 0x77736a)
    for u in us:
        for v in vs: post(F, u, v, base, head if v else 3.6, .17, n=8 if v else 6)
    ye, yr = 3.42, 5.5; pl = head + .42
    roofs = []
    for a in (0, math.pi):
        S = Slope(turned(F, a), W / 2, D / 2, ye, yr - ye, W / 2, 0, 0, .12, 0, .62)
        S.tiles(4, 3, 2); S.eave(6, .97, 0xa8a08c, 3); S.rafters(.12, W / 2 - .3, .45, tip=False); roofs.append(S)
        E = turned(F, a, 0, 1.8)
        for i in range(3):
            lintel(E, us[i], us[i + 1], head - .27, head, .1); purlin(E, us[i], us[i + 1], pl, .12)
            for k in ((-.5, .5) if i == 1 else (0,)): strut(E, (us[i] + us[i + 1]) / 2 + k * 1.4, head, pl - .24, .42, True)
        for u in us: ikgong(E, u, head, .66)
        for s in (-1, 1): purlin(E, *sorted((s * 5.9, s * 6.75)), pl, .12, plain=True)
    for u in us:                                     # beams across the depth, king post
        sweep(F, [(u, head + .3, -1.75), (u, head + .3, 1.75)], [(-.1, .15), (-.1, -.17), (.1, -.17), (.1, .15)], GREEN)
        box(F, u - .1, u + .1, -.1, .1, 3.6, yr - .45, GREEN_D, 'td')
    purlin(F, -6.75, 6.75, yr - .42, .12, plain=True)
    C = turned(F, 0)                                 # door wall under the ridge
    for i in range(3):
        a, b = us[i] + .16, us[i + 1] - .16
        box(C, a, b, -.09, .09, 2.32, 2.5, RED, 'lr'); box(C, a, b, -.07, .07, 3.1, 3.24, RED, 'lr'); spikes(C, a, b, 2.5, 3.1, 10)
        if i != 1:
            box(C, a, b, -.08, .08, base, base + .16, RED, 'dlr')
            for p in (a, b - .1): box(C, p, p + .1, -.08, .08, base + .16, 2.32, RED, 'td')
            m = (a + b) / 2
            for p, q, s in ((a + .1, m, 1), (m, b - .1, -1)):
                plank_leaf(C, p, q, base + .16, 2.32)
                if s > 0: poly([C.p(m + x, y, .036) for x, y in ((-.012, base + .16), (.012, base + .16), (.012, 2.32), (-.012, 2.32))], 0x24100d, C.d(0, 1))
                u = m - s * .16; box(C, u - .05, u + .05, .03, .06, .72, .82, 0x2b2927, 'b')
        else:                                        # the middle pair stands open, folded back into the park
            for s, p in ((-1, a), (1, b)):
                L = turned(F, -math.pi / 2, 0, p); plank_leaf(L, .06, 1.85, base - .1, 2.3)
    for s in (-1, 1):
        E = turned(F, -s * math.pi / 2, 0, 5.9)      # end walls
        for a, b in ((-1.64, -.16), (.16, 1.64)):
            wall_bay(E, a, b, base, head - .24)
            poly([E.p(a, base, -.045), E.p(b, base, -.045), E.p(b, head - .24, -.045), E.p(a, head - .24, -.045)], LIME, E.d(0, -1), quad_uv('plaster', 0, .5))
        lintel(E, -1.8, 1.8, head - .24, head, .1)
        poly([E.p(-1.8, head, 0), E.p(1.8, head, 0), E.p(0, yr - .5, 0)], LIME, E.d(0, 1), [uvr('plaster', 0, 0), uvr('plaster', 1, 0), uvr('plaster', .5, 1)])
        # 박공 and 풍판: barge boards, battened wind board hanging under them
        S = roofs[0]; g = turned(F, -s * math.pi / 2, 0, W / 2 - .08); n = 6
        for half in (-1, 1):
            Y = lambda t: S.pos(S.A, t)[1]
            for j in range(n):
                t, T = .12 + .88 * j / n, .12 + .88 * (j + 1) / n; a, b = half * D / 2 * (1 - t), half * D / 2 * (1 - T)
                for q, h in ((0, 1), (-.05, -1)):
                    poly([g.p(a, 3.02, q), g.p(b, 3.02, q), g.p(b, Y(T) - .06, q), g.p(a, Y(t) - .06, q)], 0xb9b2aa, g.d(0, h),
                         [uvr('gable', a / 4, .12), uvr('gable', b / 4, .12), uvr('gable', b / 4, 1), uvr('gable', a / 4, 1)])
            path = [(half * D / 2 * (1 - j / 4) * .995, Y(j / 4), .07) for j in range(5)]
            sweep(g, path, [(-.04, .03), (-.04, -.3), (.04, -.3), (.04, .03)], RED_D, caps='s')
            ridge(roofs[0].F if half == 1 else roofs[1].F, [((roofs[0] if half == 1 else roofs[1]).pos((s if half == 1 else -s) * (W / 2 - .12), j / 4, -.03)) for j in range(5)], .75, .55, caps='s', slim=True)
        poly([g.p(-D / 2 * .88, 3.02, -.05), g.p(D / 2 * .88, 3.02, -.05), g.p(D / 2 * .88, 3.02, 0), g.p(-D / 2 * .88, 3.02, 0)], RED_D, (0, -1, 0))
    ridge(F, [(u * (W / 2 + .02), yr - .06 + .17 * abs(u) ** 2.4, 0) for u in (-1, -.6, 0, .6, 1)], 1., 1., skirt=.16)
    board(turned(F, 0, 0, 1.8), '삼일문', 1.75, .56, head + .13, .5, .22, size=.74)


def office():
    F = Frame(-9.47, 78.76, math.atan2(10.6, 1.31)); floor = .02
    podium(F, 10.6, 6.75, [-.3, floor], -1.06)
    W, D = 8.9, 5.1; us = [-W / 2 + W * i / 3 for i in range(4)]; vs = [-D / 2, 0, D / 2]; head = floor + 2.75; pl = head + .22
    for u in us:
        for v in vs:
            if v and True or u in (us[0], us[-1]): post(F, u, v, floor, head, .15, round_=False)
    for a, d, line, kind in ((0, D / 2, us, 'ppp'), (math.pi, D / 2, us, 'wdw'), (-math.pi / 2, W / 2, vs, 'pp'), (math.pi / 2, W / 2, vs, 'pp')):
        E = turned(F, a, 0, d)
        for i, k in enumerate(kind):
            u0, u1 = line[i] + .12, line[i + 1] - .12
            {'d': door_bay, 'w': window_bay, 'p': wall_bay}[k](E, u0, u1, floor + .04, head, **({'n': 2} if k == 'd' else {'nv': 5} if k == 'w' else {}))
            purlin(E, line[i], line[i + 1], pl, .12, plain=True); plaster(E, line[i], line[i + 1], head - .02, pl + .42, -.09)
    paljak(F, 10.95, 7.15, 3.05, 5.95, 3.45, .5, .36, .14, 5, 0, (W / 2, D / 2), 0, eave_ns=5, slim=True)
    E = turned(F, math.pi, 0, 6.75 / 2)
    box(E, -.9, .9, 0, .35, -1.06, -.2, STONE, 'bd', topcol=STONE_T)


def stele_house():
    """The stele under its tiled house: open bays with red bars. The outline has the drawn-in eaves of such a roof; the rest is an estimate."""
    F = Frame(16., 19.2, math.radians(-21)); floor = .5; W, D = 8.4, 8.
    podium(F, W + 1.7, D + 1.7, [floor], -.75)
    head = floor + 3.5; pl = head + .22
    us, vs = [-W / 2, -1.4, 1.4, W / 2], [-D / 2, -1.33, 1.33, D / 2]
    for u in us:
        for v in vs:
            if u in (us[0], us[-1]) or v in (vs[0], vs[-1]): post(F, u, v, floor, head, .17, n=6)
    for a, d, line in ((0, D / 2, us), (math.pi, D / 2, us), (-math.pi / 2, W / 2, vs), (math.pi / 2, W / 2, vs)):
        E = turned(F, a, 0, d)
        for i in range(3):
            u0, u1 = line[i], line[i + 1]; lintel(E, u0, u1, head - .27, head, .1)
            plaster(E, u0, u1, head - .02, pl + .42, -.09)
            if a == 0 and i == 1: continue                                      # way in
            for y in (floor + .06, floor + 1.95): box(E, u0 + .15, u1 - .15, -.05, .05, y, y + .12, RED, 'lr')
            spikes(E, u0 + .15, u1 - .15, floor + .18, floor + 2.25, 6)
    paljak(F, 12.5, 12.1, pl + .06, 8.3, 3.7, .5, .5, .4, 4, 0, (W / 2, D / 2), 0, eave_ns=4, slim=True)
    stele(F, floor)


def stele(F, y0):
    """Tortoise, slab and dragon head. +v is the front."""
    box(F, -1.05, 1.05, -1.6, 1.6, y0, y0 + .2, MARBLE_D, 'd', topcol=MARBLE)
    y = y0 + .2; n = 10; rings = [(.86, .06), (.98, .3), (.95, .5), (.72, .78), (.36, .93)]
    P = lambda k, i: F.p(.92 * rings[k][0] * math.cos(math.tau * i / n), y + rings[k][1], 1.32 * rings[k][0] * math.sin(math.tau * i / n))
    for k in range(4):
        for i in range(n):
            a = math.tau * (i + .5) / n; h = F.d(math.cos(a), math.sin(a)); poly([P(k, i), P(k, i + 1), P(k + 1, i + 1), P(k + 1, i)], MARBLE if k else MARBLE_D, (h[0], .5, h[2]), smooth=True)
    poly([P(4, i) for i in range(n)], MARBLE, (0, 1, 0))
    for i in range(-3, 4):                           # the long parallel lines of the shell
        u = i * .2; q = [(u, y + .3 + .62 * math.sqrt(max(0, 1 - (u / .95) ** 2 - (v / 1.36) ** 2)) + .012, v) for v in (-1.0, -.5, 0, .5, 1.0) if (u / .95) ** 2 + (v / 1.36) ** 2 < .93]
        sweep(F, q, [(-.025, -.02), (0, .025), (.025, -.02)], MARBLE_D)
    sweep(F, [(0, y + .42, 1.1), (0, y + .62, 1.42), (0, y + .8, 1.62)], ngon(8, .24, .2), MARBLE, closed=True, smooth=True)
    sweep(F, [(0, y + .8, 1.5), (0, y + .84, 1.72), (0, y + .8, 1.98)], [(-.25, .16), (-.25, -.14), (.25, -.14), (.25, .16), (0, .24)], MARBLE, closed=True, caps='se', smooth=False)
    for s in (-1, 1):
        box(F, s * .15 - .04, s * .15 + .04, 1.93, 2.0, y + .84, y + .92, 0x55524b, 'b')
        for v in (-.95, .95): lathe(F, s * .82, v, [(.26, y), (.24, y + .16), (.1, y + .3)], 7, MARBLE_D)
    sweep(F, [(0, y + .3, -1.2), (.12, y + .16, -1.45), (.3, y + .12, -1.55)], ngon(5, .1), MARBLE_D, closed=True, caps='e')
    b = y + .86
    box(F, -.8, .8, -.36, .36, b - .16, b + .02, MARBLE_D, 'd'); box(F, -.74, .74, -.29, .29, b + .02, b + .12, MARBLE, 'd')
    b += .12; t = b + 2.5
    box(F, -.65, .65, -.17, .17, b, t, 0xa5a196, 'td')
    for i in range(9):                               # worn columns of writing
        u = -.5 + i * .125; poly([F.p(u - .012, b + .2, .172), F.p(u + .012, b + .2, .172), F.p(u + .012, t - .2, .172), F.p(u - .012, t - .2, .172)], 0x99958a, F.d(0, 1))
    m = 10; dome = [(-.74, 0)] + [(-.74 * math.cos(math.pi * i / m), .34 + .78 * math.sin(math.pi * i / m)) for i in range(m + 1)] + [(.74, 0)]
    for s in (-1, 1): poly([F.p(u, t + h, s * .23) for u, h in dome], MARBLE, F.d(0, s))
    for (u, h), (U, H) in zip(dome, dome[1:]):
        q = F.d(-(H - h), 0); q2 = (-q[0], U - u, -q[2]); poly([F.p(u, t + h, -.23), F.p(U, t + H, -.23), F.p(U, t + H, .23), F.p(u, t + h, .23)], MARBLE_D, (q[0], U - u, q[2]))
    for s in (-1, 1):
        for side in (-1, 1):                         # two dragons coiling up to the pearl, worn soft
            path = [(side * u, t + h, s * .235) for u, h in ((.24, .04), (.5, .1), (.62, .3), (.5, .5), (.34, .56), (.36, .74), (.2, .9))]
            for k, ((a, h, v), (A, H, V)) in enumerate(zip(path, path[1:])):
                L = math.hypot(A - a, H - h); w0, w1 = (.05 + .012 * k) if k < 5 else .1, (.05 + .012 * (k + 1)) if k < 4 else .1; nx, ny = -(H - h) / L, (A - a) / L
                for q in (-1, 1):
                    poly([F.p(a + nx * w0 * q, h + ny * w0 * q, v), F.p(a, h, v + s * .07), F.p(A, H, V + s * .07), F.p(A + nx * w1 * q, H + ny * w1 * q, V)],
                         MARBLE if q > 0 else MARBLE_D, F.d(nx * q, s), smooth=True)
        poly([F.p(a * .11, t + .86 + h * .11, s * .3) for a, h in ngon(8, 1)], 0xbcb8ac, F.d(0, s))
        poly([F.p(a, t + h, s * .236) for a, h in ((-.2, .06), (.2, .06), (.2, .46), (-.2, .46))], 0x9d998e, F.d(0, s))


WALL = [(21.18, 85.37, -.71), (26.02, 81.78, -.76), (26.19, 73.81, -.92), (26.35, 65.84, -1.35), (26.52, 57.87, -1.55), (26.85, 41.93, -.31),
        (27.02, 33.97, -.04), (27.35, 18.03, -.26), (28.02, -13.85, -.27), (24.37, -29.36, -.04), (22.55, -37.12, -.14), (14.08, -50.63, .22),
        (8.77, -56.48, .08), (2.64, -61.57, 0.), (-4.37, -65.34, .02), (-12.16, -66.87, .33), (-19.94, -68.4, .84), (-27.86, -68.21, .96),
        (-35.62, -66.43, .57), (-42.82, -63.19, .31), (-49.05, -58.28, .25), (-54.21, -52.22, .22), (-59.13, -37.16, .22), (-53.94, 82.23, -.16),
        (-50.33, 89.23, -.18), (5.35, 87.3, -.55)]


def wall():
    """사괴석 wall on two courses of long stone, tiled coping. It stops at the gate and turns in to its end walls."""
    g = Frame(11.97, 83.55, math.radians(-7.3)); e = lambda u, v: (g.p(u, 0, v)[0], g.p(u, 0, v)[2])
    pts = [(*e(6.12, .0), -.69), (*e(7.45, .0), -.69), (*e(7.45, 2.9), -.69)] + WALL[:-1] + [(*e(-7.45, 2.9), -.6), (*e(-7.45, 0), -.58), (*e(-6.12, 0), -.56)]
    pts = [p for i, p in enumerate(pts) if i == 0 or math.dist(p[:2], pts[i - 1][:2]) > .35]
    T, top = .28, 1.98; n = len(pts); nrm = []
    for a, b in zip(pts, pts[1:]): L = math.dist(a[:2], b[:2]); nrm.append((-(b[1] - a[1]) / L, (b[0] - a[0]) / L))
    mit = []
    for i in range(n):
        p, q = nrm[max(0, i - 1)], nrm[min(i, n - 2)]; k = 1 + p[0] * q[0] + p[1] * q[1]; mit.append(((p[0] + q[0]) / k, (p[1] + q[1]) / k))
    P = lambda i, y, s: (pts[i][0] + mit[i][0] * s, pts[i][2] + y, pts[i][1] + mit[i][1] * s)
    run = 0.
    for i in range(n - 1):
        L = math.dist(pts[i][:2], pts[i + 1][:2]); N = nrm[i]
        for s in (-1, 1):
            h = (N[0] * s, 0, N[1] * s)
            def face(y0, y1, w0, w1, col, uv, hint=h, acc=None): poly([P(i, y0, s * w0), P(i + 1, y0, s * w0), P(i + 1, y1, s * w1), P(i, y1, s * w1)], col, hint, uv, acc)
            def tex(reg, m, a, b): return [uvr(reg, run / m, a), uvr(reg, (run + L) / m, a), uvr(reg, (run + L) / m, b), uvr(reg, run / m, b)]
            face(-.62, -.02, T + .05, T + .05, STONE_D, tex('ashlar', 4.4, 0, .47)); face(-.02, .3, T + .05, T + .05, STONE, tex('ashlar', 5.2, .53, 1))
            face(.3, .3, T + .05, T, STONE_T, None, (0, 1, 0))
            for j in range(3): face(.3 + .56 * j, .3 + .56 * (j + 1), T, T, (0xb5b0a6, 0xaba69c, 0xb1aca2)[j], tex('ashlar', 1.25, 0, 1))
            face(top, top, T, .55, TILE_D, None, (0, -1, 0))
            face(top, top + .15, .55, .55, C_W, tex('tileend', 16 * PITCH, 0, 1))
            face(top + .15, top + .47, .55, .1, G.C_GIWA, [(run / 1.35, 0), ((run + L) / 1.35, 0), ((run + L) / 1.35, .42), (run / 1.35, .42)], (h[0], 1, h[2]), G.GIWA)
        pr = [(-.13, .4), (-.13, .52), (-.07, .6), (.07, .6), (.13, .52), (.13, .4)]; c = (LIME, TILE, TILE_L, TILE, LIME)
        for j in range(5):
            (a, y), (b, Y) = pr[j], pr[j + 1]
            poly([P(i, top + y, a), P(i + 1, top + y, a), P(i + 1, top + Y, b), P(i, top + Y, b)], c[j], (N[0] * (a + b), .1 if j in (0, 4) else 1, N[1] * (a + b)))
        # raised rolls on the street side along Jongno, where people walk past
        if min(pts[i][1], pts[i + 1][1]) > 81 and 0 < i < n - 2:
            F = Frame(pts[i][0], pts[i][1], math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]))
            sgn = 1 if N[0] * (pts[i][0] + 16) + N[1] * (pts[i][1] - 10) > 0 else -1      # away from the park
            u = (math.ceil(run / PITCH - .5) + .5) * PITCH - run
            while u < L - .05:
                yy = pts[i][2] + (pts[i + 1][2] - pts[i][2]) * u / L + top
                sweep(F, [(u, yy + .15, sgn * .57), (u, yy + .47, sgn * .1)], [(-.085, 0), (0, .085), (.085, 0)], G.C_GIWA, acc=G.GIWA, smooth=True,
                      uv=lambda i_, j: [(.07 + .055 * b, e_) for b, e_ in ((j, 0), (j + 1, 0), (j + 1, .42), (j, .42))])
                u += PITCH
        run += L
    for i, d in ((0, -1), (n - 1, 1)):               # end faces at the gate
        k = 0 if d < 0 else n - 1; j = min(k, n - 2); D = (nrm[j][1] * d, 0, -nrm[j][0] * d)
        poly([P(k, -.62, -T), P(k, -.62, T), P(k, top, T), P(k, top, -T)], STONE, D)


def build(path):
    for f in (pavilion, gate, office, stele_house, wall):
        a = [len(p) - 2 for acc in (G.ATL, G.GIWA) for p in acc.f]; f()
        print(f.__name__, sum(len(p) - 2 for acc in (G.ATL, G.GIWA) for p in acc.f) - sum(a), 'triangles')
    export(path)


if __name__ == '__main__':
    export_hero(build, 'palace-tapgol')
