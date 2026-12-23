"""The stone seaside villa known as the Castle at Hwajinpo, rebuilt on its 1938 plan.

python3 scripts/blender/gen_hero_goseong_hwajinpo_castle.py
Front (+Z) looks over the beach to the north. The hill rises behind.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_sokcho_eye_wheel import Kit
from gen_hero_sokcho_abai_gaetbae import rock

STONES = ('a39c8f', '8c867b', 'b3a795', '7d7a72', '9a8b76', 'aba59a', '857868')
MORTAR = '6b665d'
F1, F2, F3, TOP = 0.0, 3.25, 6.5, 9.7


def wall(k, p, q, y0, y1, windows=(), course=.46, stone=.86):
    """Rubble wall from p to q, outside on the right hand when walking p to q."""
    (x0, z0), (x1, z1) = p, q
    L = hypot(x1-x0, z1-z0)
    ux, uz = (x1-x0)/L, (z1-z0)/L
    nx, nz = -uz, ux
    yaw = atan2(nx, nz)

    def at(u, y, d=0):
        return (x0+ux*u+nx*d, y, z0+uz*u+nz*d)
    # Mortar plane first, cut round the openings by horizontal bands.
    cuts = sorted({y0, y1, *[w[1] for w in windows], *[w[1]+w[3] for w in windows]})
    for a, b in zip(cuts, cuts[1:]):
        spans = sorted((w[0]-w[2]/2, w[0]+w[2]/2) for w in windows if w[1] < b-.01 and w[1]+w[3] > a+.01)
        u = 0
        for s, e in spans+[(L, L)]:
            if s-u > .02:
                k.quad(MORTAR, at(u, a), at(s, a), at(s, b), at(u, b))
            u = max(u, e)
    rows = max(1, round((y1-y0)/course))
    h = (y1-y0)/rows
    for r in range(rows):
        y = y0+r*h
        # Fill the free lengths between openings, so jambs are stone too.
        blocks = sorted((a-c/2-.02, a+c/2+.02) for a, b, c, d, *_ in windows if y+h > b-.05 and y < b+d+.10)
        free, u = [], 0
        for lo, hi in blocks+[(L, L)]:
            if lo-u > .09:
                free.append((u, lo))
            u = max(u, hi)
        for u, end in free:
            while u < end-.05:
                w = min(end-u, stone*k.rng.uniform(.6, 1.45))
                if end-u-w < .25:
                    w = end-u
                d = k.rng.uniform(.025, .07)

                def j(m=.05):
                    return k.rng.uniform(.012, min(m, w*.12))
                k.quad(k.rng.choice(STONES), at(u+j(), y+j(.07), d), at(u+w-j(), y+j(.07), d*.8),
                       at(u+w-j(.09), y+h-j(.06), d), at(u+j(.09), y+h-j(.06), d*.9), vary=.14)
                u += w
    for a, b, c, d, *style in windows:
        lit = style[0] if style else None
        # Deep reveal, stone lintel and sill, white sashes.
        for u, face in ((a-c/2, 1), (a+c/2, -1)):
            pts = [at(u, b), at(u, b, -.28), at(u, b+d, -.28), at(u, b+d)]
            k.quad('6d675d', *(pts if face > 0 else pts[::-1]))
        x, y, z = at(a, b, .03)
        k.box('b9b2a3', x, b-.14, z, c+.34, .15, .26, yaw)
        k.box('b9b2a3', x, b+d, z, c+.44, .24, .20, yaw, vary=.08)
        x, y, z = at(a, b, -.20)
        k.window(x, b, z, c, d, yaw, frame='f0eee6', glass='2e424a', lit='ffd79a' if lit else None,
                 bars=(2 if c > 1.3 else 1, 2 if d > 1.7 else 1))


def bay_plan(cx, cz, r, n=9):
    """Half round, from the left springing to the right one, seen from outside."""
    return [(cx-r*cos(pi*i/n), cz+r*sin(pi*i/n)) for i in range(n+1)]


def coping(k, path, y, t=.52, h=.20, color='c2bbac'):
    for p, q in zip(path, path[1:]):
        k.beam(color, (p[0], y+h/2, p[1]), (q[0], y+h/2, q[1]), t, h, caps=True, vary=.05)


def body(k):
    X0, X1, Z0, Z1 = -5.4, 5.4, -7.4, 4.6
    bx, r = -1.7, 2.9
    base = -5.0
    front = [(X0, Z1), (bx-r, Z1)]
    bay = bay_plan(bx, Z1, r)
    ridge = [(bx+r, Z1), (X1, Z1)]
    # Main block, two storeys above a battered basement, bay rising one more.
    wall(k, *front, base, F3+.9, [(.42, F1+1, .55, 1.5, 0), (.42, F2+.9, .55, 1.5, 0)] if bx-r-X0 > 1.2 else ())
    for i, (p, q) in enumerate(zip(bay, bay[1:])):
        w = hypot(q[0]-p[0], q[1]-p[1])
        wins = [(w/2, F1+.75, .64, 1.95, i in (3, 5)), (w/2, F2+.75, .64, 1.95, i in (2, 4, 6)),
                (w/2, F3+.75, .64, 1.85, i in (4,))] if 0 < i < 8 else ()
        wall(k, p, q, base, TOP+.75, wins, stone=.62)
    wall(k, *ridge, base, F3+.9, [(1.15, F1+.95, 1.1, 1.6, 1), (1.15, F2+.95, 1.1, 1.6, 0), (3.05, F2+.95, 1.1, 1.6, 1),
                                (3.05, F1+.05, 1.15, 2.25, 0)])
    side = Z1-Z0
    wall(k, (X1, Z1), (X1, Z0), base, F3+.9, [(2.0, F1+.95, 1.3, 1.5, 0), (5.2, F1+.95, 1.3, 1.5, 1), (9.2, F1+1.4, .8, 1.1, 0),
                                            (2.0, F2+.95, 1.3, 1.5, 1), (5.2, F2+.95, 1.3, 1.5, 0), (9.2, F2+.95, 1.3, 1.5, 0)])
    wall(k, (X1, Z0), (X0, Z0), base, F3+.9, [(2.4, F2+1, 1.1, 1.4, 0), (5.4, F2+.05, 1.1, 2.2, 0), (8.4, F2+1, 1.1, 1.4, 1)])
    wall(k, (X0, Z0), (X0, Z1), base, F3+.9, [(2.4, F2+.95, 1.3, 1.5, 0), (6.2, F2+.95, 1.3, 1.5, 1), (9.6, F2+.95, 1.3, 1.5, 0),
                                            (6.2, F1+.95, 1.3, 1.5, 0), (9.6, F1+.95, 1.3, 1.5, 1)])
    # Third storey set back behind the bay, leaving a roof terrace on two sides.
    U0, U1, V0 = -4.6, 2.6, -4.6
    roof = [(X0, Z1), (X1, Z1), (X1, Z0), (X0, Z0)]
    k.prism('8f8a7e', roof, F3+.05, F3+.10)
    for i in range(10):  # Terrace paving
        k.box('9d988b', X0+.6+i*1.08, F3+.10, (Z0+Z1)/2, 1.05, .02, Z1-Z0-.6, vary=.08, skip='bfklr')
    wall(k, (bx+r, Z1-.35), (U1, Z1-.35), F3, TOP, ()) if U1-bx-r > .3 else None
    wall(k, (U1, Z1-.4), (U1, V0), F3, TOP, [(1.6, F3+.10, 1.0, 2.2, 1), (4.2, F3+.9, 1.5, 1.4, 0), (7.0, F3+.9, 1.5, 1.4, 1)])
    wall(k, (U1, V0), (U0, V0), F3, TOP, [(2.0, F3+.9, 1.2, 1.3, 0), (5.2, F3+.9, 1.2, 1.3, 0)])
    wall(k, (U0, V0), (U0, Z1), F3, TOP, [(2.4, F3+.9, 1.3, 1.4, 0), (6.0, F3+.9, 1.3, 1.4, 1)])
    k.box('a8a294', (U0+U1)/2, TOP-.06, (V0+Z1)/2, U1-U0+.9, .30, Z1-V0+.7, vary=.03)
    k.box('8c877b', (U0+U1)/2, TOP+.24, (V0+Z1)/2, U1-U0+.5, .05, Z1-V0+.3)
    k.prism('8f8a7e', bay, TOP+.24, TOP+.30)
    coping(k, bay, TOP+.75)
    # Inner face of the bay parapet and return over the flat roof.
    inner = bay_plan(bx, Z1, r-.32)
    for p, q in zip(inner, inner[1:]):
        k.quad('8c877b', (q[0], TOP+.24, q[1]), (p[0], TOP+.24, p[1]), (p[0], TOP+.8, p[1]), (q[0], TOP+.8, q[1]))
    # Terrace parapet: inner faces, coping and a slim rail.
    path = [(bx+r+.05, Z1), (X1, Z1), (X1, Z0), (X0, Z0), (X0, V0-.2)]
    coping(k, path, F3+.9)
    for p, q in zip(path, path[1:]):
        cx, cz = (p[0]+q[0])/2, (p[1]+q[1])/2
        horizontal = p[1] == q[1]
        ox = 0 if horizontal else (-.17 if cx > 0 else .17)
        oz = (-.17 if cz > 0 else .17) if horizontal else 0
        k.box('8c877b', cx+ox, F3+.08, cz+oz, abs(q[0]-p[0]) if horizontal else .30, .84,
              .30 if horizontal else abs(q[1]-p[1]), skip='bt')
        k.rail('43494a', [(p[0], F3+1.1, p[1]), (q[0], F3+1.1, q[1])], h=.34, post=1.8, r=.025, bars=0)
    # Dressed quoins at the four corners and string courses.
    for x, z in roof:
        for i in range(20):
            y = -2.4+i*.49
            if y > F3+.5:
                break
            a = .62 if i % 2 else .40
            k.box('b7af9f', x-(a/2-.09)*(1 if x > 0 else -1), y, z-((1.02-a)/2-.09)*(1 if z > 0 else -1), a, .46, 1.02-a,
                  vary=.13, skip='bt')
    for y in (F2-.12, F3-.12):
        coping(k, bay_plan(bx, Z1, r+.05), y, .24, .16)
        for p, q in (((X0-.04, Z1+.04), front[1]), ((bx+r, Z1+.04), (X1+.04, Z1+.04)), ((X1+.04, Z1), (X1+.04, Z0)),
                     ((X1, Z0-.04), (X0, Z0-.04)), ((X0-.04, Z0), (X0-.04, Z1))):
            k.beam('b7af9f', (p[0], y+.08, p[1]), (q[0], y+.08, q[1]), .22, .16, caps=True)
    # Chimney stack at the rear and the lit front door under a slab hood.
    for s in range(6):
        k.box(k.rng.choice(STONES), -3.4, TOP-.3+s*.44, -3.7, 1.0, .43, .8, vary=.1, skip='b')
    k.box('b7af9f', -3.4, TOP+2.34, -3.7, 1.24, .16, 1.04)
    dx = bx+r+3.05
    k.box('c2bbac', dx, F1+2.62, Z1+.65, 2.2, .18, 1.5)
    for u in (-.8, .8):
        k.beam('6b4a33', (dx+u, F1+1.9, Z1+.08), (dx+u, F1+2.6, Z1+1.1), .12)
    k.box('5b3c29', dx, F1+.05, Z1-.16, 1.08, 2.18, .08)
    for u in (-.27, .27):
        k.box('74503a', dx+u, F1+.2, Z1-.11, .42, .85, .03)
        k.box('ffd79a', dx+u, F1+1.2, Z1-.115, .36, .85, .02, mat='glow')
    k.box('ffd79a', dx+.95, F1+1.95, Z1+.2, .18, .28, .18, mat='glow')


def terrace(k):
    """Retained forecourt and the long stone stair from the beach path."""
    zf = 9.6
    k.quad('9b9586', (-7.6, -.02, zf), (7.6, -.02, zf), (7.6, -.02, -7.6), (-7.6, -.02, -7.6))
    for i in range(14):
        for j in range(5):
            k.quad('a9a392', *[(-7.4+i*1.06+u, .0, 4.9+j*.93+v) for u, v in ((.02, .90), (1.03, .90), (1.03, .02), (.02, .02))], vary=.12)
    wall(k, (-7.6, zf), (2.7, zf), -5, .55, course=.55, stone=1.1)
    wall(k, (5.3, zf), (7.6, zf), -5, .55, course=.55, stone=1.1)
    wall(k, (7.6, zf), (7.6, -2), -5, .55, course=.55, stone=1.3)
    wall(k, (-7.6, -2), (-7.6, zf), -5, .55, course=.55, stone=1.3)
    for p, q in (((-7.6, zf-.15), (2.7, zf-.15)), ((5.3, zf-.15), (7.6, zf-.15)), ((7.45, zf), (7.45, -2)), ((-7.45, zf), (-7.45, -2))):
        coping(k, [p, q], .50, .42, .16)
        k.rail('3f4546', [(p[0], .62, p[1]), (q[0], .62, q[1])], h=.55, post=1.7, r=.026, bars=1)
    n = 24
    for i in range(n):  # Stair drops with the slope towards the beach
        y = -(i+1)*.165
        k.box('8f887b', 4.0, y-3, zf+.18+i*.36, 2.5, 3, .37, skip='b', vary=.08)
    for x in (2.6, 5.4):
        k.beam('8d877a', (x, -.15, zf), (x, -n*.165-.15, zf+n*.36), .36, 1.1, caps=True)
        k.rail('3f4546', [(x, .4, zf), (x, -n*.165+.4, zf+n*.36)], h=.65, post=1.6, r=.026, bars=1)
    for x, z in ((2.2, 9.2), (5.8, 9.2), (-7.0, 9.1)):
        k.box('4a4f50', x, 0, z, .12, 2.3, .12)
        k.box('4a4f50', x, 2.72, z, .34, .08, .34)
        k.box('ffd79a', x, 2.3, z, .22, .42, .22, mat='glow')
    for i in range(16):  # Bedrock breaking out beneath the retaining walls
        s = -1 if i % 2 else 1
        rock(k, s*k.rng.uniform(7.9, 9.4), -2.0+.25*(6-i % 8), 9-i*1.0, k.rng.uniform(.6, 1.3), color='79746a')


if __name__ == '__main__':
    k = Kit(1938)
    body(k)
    terrace(k)
    k.export('goseong-hwajinpo-castle', rough=.92, emission=(1, .76, .44))
