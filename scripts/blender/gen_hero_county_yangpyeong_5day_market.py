"""Mulmalgeun rest square in Yangpyeong market, where the five day market gathers.

Run node scripts/regional-landmarks/build-bespoke.mjs county-yangpyeong-5day-market.
The county gives 1,048 square metres and 15.9 m for the ETFE roof on curved
steel, and news reports call it a renewed rest area in the middle of the market.
The spot is the round plaza that a satellite picture shows there. The exact
turn of the roof, the three shells, the columns and the stalls are estimates.
"""
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gyeonggi_market_port_kit import At, Finish, export, frame, grid, shade, start, text

GROUND = [[-1.8, -1.8, -2.2, -2.6, -2.7, -2.8, -2.8],
          [-1.2, -1.1, -1.6, -2.0, -2.1, -2.4, -2.7],
          [-0.5, -0.4, -0.7, -1.0, -1.3, -1.7, -1.9],
          [0.2, 0.2, 0.2, 0, -0.4, -0.7, -1.0],
          [0.9, 0.9, 0.9, 0.9, 0.8, 0.3, -0.2],
          [1.5, 1.5, 1.5, 1.5, 1.5, 1.1, 0.4],
          [2.0, 2.0, 2.0, 2.0, 2.0, 1.6, 1.1]]
TURN = atan2(-.545, .84)  # Long side along the row of shops.
LENGTH, WIDTH, TOP = 37, 26, 15.9
UP = 1.3  # The plaza centre lies this much above the level of the model.
STEEL, FOIL = 'e3e6e4', 'dfeaec'
PARASOL = [('b9473d', 'e8e2d3'), ('3d6c9a', 'e6e6df'), ('d39a37', 'efe6cf'), ('4b8258', 'e6e6d8'), ('8a4f78', 'e7dfe2')]
FOOD = ['6d8f3c', 'b5452f', 'd08a35', 'd9c15a', '8a5a34', 'e3dccb', '4c6b34', 'a9382d']
rng = Random(38)


def ground(x, y):
    p = here.p((x, y, 0))
    return UP+grid(GROUND, 10, p[0], -p[1])


def shell(x0, x1, edge, crown, tint):
    """Pillow foil on curved pipes. The open ends flare upwards."""
    nu, nv = 8, 3

    def at(i, j):
        u, v = -1+2*i/nu, j/nv
        flare = (2*v-1)**2
        z = edge+(crown-.7-edge)*(1-u*u)+.7*flare*(1-.45*abs(u))
        lean = 1+.03*flare
        return (x0+(x1-x0)*v+(.9*(2*v-1)*(1-u*u)), u*WIDTH/2*lean/1.03, z)
    for i in range(nu):
        for j in range(nv):
            q = [at(i, j), at(i, j+1), at(i+1, j+1), at(i+1, j)]
            c = shade(FOIL, tint-.03*((i+j) % 2))
            m = tuple(sum(p[k] for p in q)/4+(.22 if k == 2 else 0) for k in range(3))
            for a, b in zip(q, q[1:]+q[:1]):
                sheet.face([c, c, 'f7fbfb'], [a, b, m])
            sheet.face('eef4f4', q[::-1])
    for j in range(nv+1):
        for i in range(nu):
            a, b = at(i, j), at(i+1, j)
            solid.bar(STEEL, a, b, .2 if j in (0, nv) else .14)
            if j in (0, nv):
                lo = [(p[0], p[1], p[2]-.13) for p in (a, b)]
                glow.bar('cfe4ee', lo[0], lo[1], .07)
    for i in range(nu+1):
        for j in range(nv):
            solid.bar(STEEL, at(i, j), at(i, j+1), .2 if i in (0, nu) else .1)
    # Tree columns: one leaning trunk and two curved arms on each corner.
    for s in (-1, 1):
        for j in (0, nv):
            head = at(0 if s < 0 else nu, j)
            fx = (x0+x1)/2+(j/nv-.5)*(x1-x0)*.66
            foot = (fx, s*(WIDTH/2-1.6))
            z = ground(*foot)
            solid.box('a9a8a2', *foot, .95, .95, -2.2, z+.42)
            knee = (fx+(head[0]-fx)*.25, s*(WIDTH/2-1.15), edge*.66)
            solid.bar(STEEL, (*foot, z+.4), knee, .32)
            solid.bar(STEEL, knee, head, .24)
            inner = at(2 if s < 0 else nu-2, 1 if j == 0 else nv-1)
            mid = (knee[0]*.5+inner[0]*.5, knee[1]*.62+inner[1]*.38, (knee[2]+inner[2])/2+.5)
            solid.bar(STEEL, knee, mid, .2)
            solid.bar(STEEL, mid, inner, .16)
            p = here.p((*foot, 0))
            columns.append((round(p[0], 2), round(-p[1], 2)))


def stall(x, y, turn, k):
    z = ground(x, y)
    f = At(solid.mat, *here.p((x, y, 0))[:2], TURN+turn, z)
    a, b = PARASOL[k % 5]
    f.tube('c9ccca', 0, .3, .04, -.4, 2.5, 5, cap=False)
    for i in range(8):
        p, q = [(1.75*cos(2*pi*t/8), .3+1.75*sin(2*pi*t/8), 2.18) for t in (i, i+1)]
        c = b if i % 2 else a
        f.face(c, [p, q, (0, .3, 2.95)])
        f.face(shade(c, .75), [q, p, (0, .3, 2.88)])
    f.box('5d7f95' if k % 2 else 'a9a294', 0, -.35, 2.5, 1.05, -.5, .62)
    for i in range(4):
        c = rng.choice(FOOD)
        f.tube(c, -.92+.61*i, -.35, .27, .62, .86, 6, .09)
    if k % 2:
        f.box(rng.choice(['c98d3b', '4d7f58', '9c4a3f']), 1.65, .4, .55, .75, -.4, .55)
    q = [f.p((u, v, 0)) for u, v in ((-1.25, -.88), (1.25, -.88), (1.25, .18), (-1.25, .18))]
    tables.append(([[round(p[0], 2), round(-p[1], 2)] for p in q], round(z+.62, 2)))


def square():
    # Timber stage where the plaza had its small stage house.
    x, y0 = -11.2, 3.6
    z = ground(x, y0)
    solid.box('9b7b57', x, y0, 5.2, 9, -2.4, z+.5)
    for i in range(9):
        solid.box(['8f6f4d', 'a68560'][i % 2], x-2.3+i*.575, y0, .52, 8.9, z+.5, z+.53)
    glow.box('ffe2ab', x+2.62, y0, .05, 8.6, z+.1, z+.2)
    for i in (1, 2):
        solid.box('a9a8a2', x+2.6+.35*i, y0, .36, 4, -2.4, z+.5-.17*i)
    q = [here.p((x+u, y0+v, 0)) for u, v in ((-2.6, -4.5), (2.6, -4.5), (2.6, 4.5), (-2.6, 4.5))]
    stage.append(([[round(p[0], 2), round(-p[1], 2)] for p in q], round(z+.53, 2)))
    # Round benches at the foot of the inner columns, then the market day rows.
    for u in (-4.8, 2.6, 9.8):
        z = ground(u, 0)
        f = At(solid.mat, *here.p((u, 0, 0))[:2], TURN, z)
        f.tube('a07f5a', 0, 0, 1.15, .36, .46, 10)
        f.tube('8c8b86', 0, 0, .85, -.8, .36, 10, cap=False)
        f.tube('5a4a38', 0, 0, .07, .36, 2.1, 5, cap=False)
        for r0, r1, a, b in ((.5, .95, 1.7, 2.2), (.95, .85, 2.2, 2.8), (.85, .25, 2.8, 3.35)):
            f.tube('5d7a45' if a > 2 else '4c6639', 0, 0, r0, a, b, 7, r1)
        p = here.p((u, 0, 0))
        benches.append((round(p[0], 2), round(-p[1], 2), round(z+.46, 2)))
    k = 0
    for s in (-1, 1):
        for u in (-13, -8.6, -4.6, -.2, 4.2, 8.6, 13):
            if s > 0 and u < -5:
                continue
            stall(u, s*6.6, 0 if s > 0 else pi, k)
            k += 1
    for u in (-6, -.5, 5):
        stall(u, 15.2, pi, k+1)
        k += 1
    # Name pylon on the lane side.
    x, y = -21.8, -9.5
    z = ground(x, y)
    f, _, g = frame((solid, sheet, glow), *here.p((x, y, 0))[:2], TURN-pi/2, z)
    f.box('3f6f86', 0, 0, .5, .38, -1.4, 5)
    f.box('e9ece8', .75, 0, .95, .24, .9, 4.8)
    h = TURN-pi/2
    for s in (1, -1):
        out = (sin(h)*s, -cos(h)*s)
        for i, ch in enumerate('물맑은시장'):
            c = f.p((.75, -.135*s, 4.36-.72*i))
            text(solid.mat, '28566e', ch, c, .58, (cos(h)*s, sin(h)*s), out)
    g.box('ffe2ab', .75, 0, .8, .3, .8, .9)
    p = f.p((.4, 0, 0))
    pylon.append((round(p[0], 2), round(-p[1], 2)))


def build():
    global solid, sheet, glow, here
    start()
    mats = [Finish('Painted steel, timber and stalls', .55, .08), Finish('Foil cushions', .28, .02), Finish('Square light glow', .5, 0, (.62, .66, .6))]
    here = At(None, 0, 0, TURN)
    solid, sheet, glow = [At(m, 0, 0, TURN) for m in mats]
    shell(-LENGTH/2, -6.2, UP+6.1, UP+13.1, .97)
    shell(6.2, LENGTH/2, UP+5.7, UP+12.2, .97)
    shell(-7.6, 7.6, UP+8.1, UP+TOP-.24, 1)
    square()
    for m in mats:
        m.build()


columns, tables, stage, benches, pylon = [], [], [], [], []
if __name__ == '__main__':
    build()
    if '--plan' in sys.argv:
        import json
        print('PLAN', json.dumps({'columns': columns, 'tables': tables, 'stage': stage, 'benches': benches, 'pylon': pylon}))
    else:
        export('county-yangpyeong-5day-market.glb')
