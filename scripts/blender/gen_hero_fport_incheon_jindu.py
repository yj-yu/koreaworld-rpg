"""Jindu harbour, Yeongheung island: the fisheries co-op direct sales market on the quay.

Run node scripts/regional-landmarks/build-bespoke.mjs fport-incheon-jindu.
The 31 by 88 m outline comes from the map. City sources describe stalls on both
sides of a seated aisle and the rebuilding after the fires of 2021 and 2022.
The blue gabled sheet roof with six small ridge vents follows a satellite
picture. Height, bays, wall colours and quay side equipment are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gyeonggi_market_port_kit import At, Finish, export, frame, grid, shade, shopfront, start, text, windows

# Every 15 m, 60 m out from the centre, metres above the centre.
GROUND = [[-6, -5.8, -5.8, -5.2, -4.6, -4.3, -3.8, -3.8, -4.4], [-6.7, -6, -5.6, -4.2, -3.6, -3.6, -3.6, -3.6, -3.9], [-6.8, -6.6, -5.4, -3.2, -2.3, -2.3, -2.3, -2.4, -2.9],
          [-6.6, -6.4, -5.1, -2.1, -.7, -.5, -.7, -1.1, -1.8], [-5.5, -5.1, -4.2, -2, 0, .8, 0, -.6, -.7], [-3.9, -2.7, -2.9, -1.8, .5, 1.4, 1.1, .5, .3],
          [-1.6, -1.9, -2.8, -2, .2, 2.1, 2.3, 2.1, 1.5], [-.3, -1.3, -2.8, -2.3, -.4, 1.7, 3.1, 3.4, 3.4], [-1.1, -1.5, -3.2, -3.6, -1.9, .6, 2.7, 4.5, 5.2]]
W, D, TURN = 31.6, 88.4, .005
EAVE, RIDGE = 8.6, 11.6
WALL, NAVY, CONC = 'e4e6e3', '27506e', '9b9c97'
rng = Random(109)


def ground(x, y):
    return grid(GROUND, 15, x, -y)


def side(e):
    """Long quay front, e = 1 east. Doors follow the slope of the quay in steps."""
    n = 14
    b = D/n
    for i in range(n):
        v = (-D/2+b*(i+.5))
        g = max(ground(e*W/2, v+q) for q in (-b/2, 0, b/2))
        head = g+3.5
        fr = frame((solid, sheet, glow), e*W/2, v, TURN+e*pi/2)
        k = 'dgdsdgdddgdsdg'[i if e > 0 else -1-i]
        shopfront(fr, b, 1, head, EAVE, WALL, lambda u, v=v: ground(e*W/2, v+u*e), rng, k, -6, awning=('d7dad6', NAVY) if k == 'd' else None, reach=1.9)
        if EAVE-head > 2.3:
            fr[0].box(NAVY, 0, -.05, b, .1, head+.25, head+1.05)
            if k == 'd':
                fr[2].box('ffe9bd', 0, -.14, b*.6, .08, head+.58, head+.7)
        # Narrow high lights below the eaves.
        if EAVE-head > 1.9:
            windows(fr, b*.8, 2, EAVE-1.0, EAVE-.35, rng, .2, w=.8)


def gable(e):
    """Glazed entrance end, e = -1 faces the sea to the south."""
    y = e*D/2
    fr = frame((solid, sheet, glow), 0, y, TURN+(0 if e < 0 else pi))
    s, g, l = fr
    sill = max(ground(x, y) for x in (-6, 0, 6))+.15
    outer = lambda u: ground(-u*e, y)
    head = min(sill+4.1, 6.4)
    for x in (-1, 1):
        part = frame((solid, sheet, glow), *s.p((x*(W/4+2.3), 0, 0))[:2], TURN+(0 if e < 0 else pi))
        shopfront(part, W/2-4.6, 2, min(EAVE-1, max(outer(x*8), outer(x*14))+3.4), EAVE, WALL, lambda u, x=x: outer(u+x*(W/4+2.3)), rng, 'gs', -6)
    # Tall lobby with mullions under the gable.
    s.box(WALL, 0, .4, 9.2, .5, -6, sill)
    for i in range(6):
        u = -4.6+9.2*(i+.5)/6
        for z0, z1 in ((sill, sill+2.5), (sill+2.5, EAVE)):
            lit = z0 == sill or rng.random() < .3
            (l if lit else g).face(['c1a06a' if lit else '587581']*2+['dbbd87' if lit else '3f5966']*2, [(u-.77, .1, z0), (u+.77, .1, z0), (u+.77, .1, z1), (u-.77, .1, z1)])
        s.box('6d787c', -4.6+9.2*i/6, .05, .1, .16, sill, EAVE)
    s.box('6d787c', 0, .05, 9.2, .18, sill+2.45, sill+2.6)
    s.face('d7dcda', [(-W/2, -.02, EAVE), (W/2, -.02, EAVE), (0, -.02, RIDGE)])
    s.box(NAVY, 0, -.12, 12, .2, EAVE-.1, EAVE+1.3)
    t = TURN+(0 if e < 0 else pi)
    text(solid.mat, 'f2f4f0', '수산물직판장', s.p((0, -.24, EAVE+.6)), .98, (cos(t), sin(t)), (sin(t), -cos(t)))
    # Canopy over the doors on four slim posts, steps where the quay is lower.
    s.box('dfe3e1', 0, -2.2, 12.5, 4.4, sill+3.0, sill+3.3)
    s.box(NAVY, 0, -4.42, 12.5, .06, sill+2.95, sill+3.35)
    for x in (-5.6, -1.9, 1.9, 5.6):
        s.tube('6d787c', x, -4, .12, -6, sill+3.0, 8, cap=False)
        p = s.p((x, -4, 0))
        posts.append((round(p[0], 2), round(-p[1], 2), round(sill+3, 2)))
        l.box('ffe9bd', x*.8, -2, .9, .12, sill+2.95, sill+3.0)
    low = min(ground(*s.p((x, -5, 0))[:2]) for x in (-5, 0, 5))
    n = max(1, min(14, int((sill-low)/.17)+1))
    s.box(CONC, 0, -2.2, 12.5, 4.4, -7, sill)
    steps.append((e, round(sill, 2), n))
    for i in range(n):
        s.box(shade(CONC, 1.05 if i % 2 else .96), 0, -4.4-.16-.32*i, 12.5, .32, -7, sill-.17*(i+1), False)


def roof():
    n = 22
    for e in (-1, 1):
        for i in range(n):
            y0, y1 = [-D/2-.9+(D+1.8)*t/n for t in (i, i+1)]
            c = shade('649fcd', 1.03 if i % 2 else .97)
            q = [(e*(W/2+1), y0, EAVE-.1), (e*(W/2+1), y1, EAVE-.1), (e*1.7, y1, RIDGE-.32), (e*1.7, y0, RIDGE-.32)]
            solid.face(c, q if e > 0 else q[::-1])
            under = [(x, y, z-.12) for x, y, z in q]
            if i in (0, n-1):
                solid.face('b9c1c2', under[::-1] if e > 0 else under)
            solid.bar('5790bd', (e*(W/2+1), y0, EAVE-.06), (e*1.7, y0, RIDGE-.28), .1, .1)
        solid.face('c5cbcb', [(e*(W/2+1), y, EAVE-.22) for y in ((-D/2-.9, D/2+.9) if e < 0 else (D/2+.9, -D/2-.9))]+[(e*(W/2-.1), y, EAVE-.05) for y in ((D/2+.9, -D/2-.9) if e < 0 else (-D/2-.9, D/2+.9))])
        solid.bar(NAVY, (e*(W/2+1.02), -D/2-.9, EAVE-.12), (e*(W/2+1.02), D/2+.9, EAVE-.12), .16, .3)
        for y in (-D/2-.9, D/2+.9):
            solid.bar(NAVY, (e*(W/2+1), y, EAVE-.1), (e*1.5, y, RIDGE-.26), .14, .34)
    # Low folded ridge cap and six small turbine vents along it.
    y = D/2+.9
    for e in (-1, 1):
        q = [(e*1.8, -y, RIDGE-.3), (e*1.8, y, RIDGE-.3), (0, y, RIDGE-.04), (0, -y, RIDGE-.04)]
        solid.face('5b93c0', q if e > 0 else q[::-1])
    for e in (-1, 1):
        q = [(-1.8*e, e*y, RIDGE-.3), (1.8*e, e*y, RIDGE-.3), (0, e*y, RIDGE-.04)]
        solid.face('4a7ca6', q[::-1] if e > 0 else q)
    for k in range(6):
        v = 30.8-13.5*k
        solid.box('d9dedd', 0, v, 1.5, 1.5, RIDGE-.4, RIDGE+.25)
        solid.tube('c3cac9', 0, v, .5, RIDGE+.2, RIDGE+.62, 10, cap=False)
        solid.tube('eef0ee', 0, v, .78, RIDGE+.6, RIDGE+1.05, 12)
        solid.tube('aab4b5', 0, v, .4, RIDGE+1.05, RIDGE+1.18, 10)
    # Snow guards and seams stay in the colour of the sheets.
    for e in (-1, 1):
        solid.bar('4f86b2', (e*(W/2-1.5), -D/2, EAVE+.32), (e*(W/2-1.5), D/2, EAVE+.32), .07, .09)


def quay():
    """Seawater tanks, fish boxes and pipes beside the doors."""
    for e, vs in ((1, (-33, -20.5, -8, 11, 23.5)), (-1, (-27, -2, 17, 36))):
        for v in vs:
            x = e*(W/2+1.6)
            z = ground(x, v)
            kind = rng.randrange(3)
            if kind == 0:
                solid.tube('3f86a8', x, v, .95, z-.8, z+1.05, 12)
                solid.tube('bcd7dc', x, v, .82, z+1.05, z+1.07, 12)
                solid.bar('dfe3e1', (x, v, z+1.0), (x-e*1.4, v, z+2.4), .09)
            elif kind == 1:
                for k in range(5):
                    solid.box(rng.choice(['3a7ca0', 'c45a35', '3a7ca0']), x, v-.9+.62*(k % 3), .85, .56, z+.4*(k//3)-(.4 if k < 3 else 0), z+.4*(k//3)+.38)
            else:
                solid.box('e7e9e6', x, v, .9, 2.1, z-.6, z+.95)
                solid.box('b9cfd4', x, v, .74, 1.94, z+.95, z+.97)
            boxes.append((round(x, 2), round(-v, 2), round(z+1, 2)))


def build():
    global solid, sheet, glow
    start()
    mats = [Finish('Painted panel walls and roof', .55, .08), Finish('Market glazing', .28, .15), Finish('Market interior glow', .5, 0, (.8, .62, .36))]
    solid, sheet, glow = [At(m) for m in mats]
    solid.box('6f7473', 0, 0, W-1.6, D-1.6, -7, EAVE-.4, False)
    for e in (1, -1):
        side(e)
        gable(e)
    roof()
    quay()
    for m in mats:
        m.build()


posts, boxes, steps = [], [], []
if __name__ == '__main__':
    build()
    if '--plan' in sys.argv:
        import json
        print('PLAN', json.dumps({'posts': posts, 'boxes': boxes, 'steps': steps}))
    else:
        export('fport-incheon-jindu.glb')
