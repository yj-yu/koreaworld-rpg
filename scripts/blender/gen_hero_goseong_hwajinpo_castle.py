"""The stone seaside villa known as the Castle at Hwajinpo, rebuilt on its 1938 plan.

python3 scripts/blender/gen_hero_goseong_hwajinpo_castle.py
Front (+Z) looks over the beach to the north, +X is the west flank with the balcony. The hill rises behind.
Plan and massing follow satellite pictures and a published aerial photograph; heights are estimates.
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
F1, F2, F3 = 0.0, 3.25, 6.5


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
    X0, X1, Z0, Z1 = -4.1, 3.3, -9.2, 4.8
    bx, r = -1.2, 2.9
    base, cap = -5.0, F3+.85
    bay = bay_plan(bx, Z1, r)
    # Two storeys over a battered basement: round tower at the front, long narrow block behind it.
    for i, (p, q) in enumerate(zip(bay, bay[1:])):
        w = hypot(q[0]-p[0], q[1]-p[1])
        wins = [(w/2, F1+.9, .72, 1.6, i in (3, 5)), (w/2, F2+.95, .72, 1.6, i in (2, 4, 6))] if 0 < i < 8 else ()
        wall(k, p, q, base, cap, wins, stone=.62)
    wall(k, (bx+r, Z1), (X1, Z1), base, cap, [(.8, F1+.95, .7, 1.5, 0), (.8, F2+.95, .7, 1.5, 1)])
    wall(k, (X1, Z1), (X1, Z0), base, cap, [(2.0, F1+.05, 1.1, 2.2, 0), (5.4, F1+.95, 1.3, 1.4, 1), (8.4, F1+.95, 1.3, 1.4, 0), (11.6, F1+.95, 1.3, 1.4, 0),
                                          (2.0, F2+.05, 1.2, 2.2, 1), (5.4, F2+.95, 1.3, 1.4, 0), (8.4, F2+.95, 1.3, 1.4, 1), (11.6, F2+.95, 1.3, 1.4, 0)])
    wall(k, (X1, Z0), (X0, Z0), base, cap, [(2.2, F2+1, 1.1, 1.4, 0), (5.2, F2+1, 1.1, 1.4, 1)])
    wall(k, (X0, Z0), (X0, Z1), base, cap, [(3.0, F2+.95, 1.3, 1.4, 0), (6.8, F2+.95, 1.3, 1.4, 1), (10.8, F2+.95, 1.3, 1.4, 0), (10.8, F1+.95, 1.3, 1.4, 1)])
    # Pale roof deck inside a crenellated parapet
    k.prism('b9bcbb', [(X0, Z1), (X1, Z1), (X1, Z0), (X0, Z0)], F3+.05, F3+.10)
    k.prism('b9bcbb', bay, F3+.05, F3+.10)
    inner = bay_plan(bx, Z1, r-.36)
    for p, q in zip(inner, inner[1:]):
        k.quad('8c877b', (q[0], F3+.1, q[1]), (p[0], F3+.1, p[1]), (p[0], cap, p[1]), (q[0], cap, q[1]))
    rest = [(bx+r, Z1), (X1, Z1), (X1, Z0), (X0, Z0), (X0, Z1)]
    for p, q in zip(rest, rest[1:]):
        flat = p[1] == q[1]
        cx, cz = (p[0]+q[0])/2, (p[1]+q[1])/2
        k.box('8c877b', cx+(0 if flat else (-.2 if cx > 0 else .2)), F3+.08, cz+((-.2 if cz > 0 else .2) if flat else 0),
              abs(q[0]-p[0]) if flat else .36, cap-F3-.08, .36 if flat else abs(q[1]-p[1]), skip='bt')
    for path, step in ((bay, 1), (rest, 0)):
        coping(k, path, cap, .46, .12)
        for p, q in zip(path, path[1:]):
            L = hypot(q[0]-p[0], q[1]-p[1])
            n = 1 if step else max(1, round(L/1.25))
            for i in range(n):
                t = (i+.5)/n
                k.box(k.rng.choice(STONES), p[0]+(q[0]-p[0])*t, cap+.12, p[1]+(q[1]-p[1])*t, .62, .42, .42,
                      atan2(-(q[1]-p[1]), q[0]-p[0]), vary=.1, skip='b')
    # White lantern room at the rear of the deck under a thin slab roof
    u0, u1, v0, v1, top = -3.4, 2.5, -8.8, -4.6, 9.15
    k.box('e4e2da', (u0+u1)/2, F3+.1, (v0+v1)/2, u1-u0, top-F3-.1, v1-v0, skip='bt')
    k.box('9b9d9b', (u0+u1)/2, top, (v0+v1)/2, u1-u0+.7, .26, v1-v0+.8, vary=.03)
    for u, w, h, y in ((-1.6, 2.2, 2.0, F3+.2), (1.2, 1.4, 1.2, F3+.95)):
        k.window(u, y, v1+.05, w, h, 0, frame='f4f3ee', glass='2e424a', lit='ffd79a' if w > 2 else None, bars=(2, 1))
    k.window(u1+.05, F3+.95, -6.7, 1.6, 1.2, pi/2, frame='f4f3ee', glass='2e424a', bars=(2, 1))
    # Dressed corners and string courses
    for x, z in ((X1, Z1), (X1, Z0), (X0, Z0)):
        for i in range(18):
            y = -2.4+i*.49
            if y > F3+.3:
                break
            a = .62 if i % 2 else .40
            k.box('b7af9f', x-(a/2-.09)*(1 if x > 0 else -1), y, z-((1.02-a)/2-.09)*(1 if z > 0 else -1), a, .46, 1.02-a,
                  vary=.13, skip='bt')
    coping(k, bay_plan(bx, Z1, r+.05), F2-.12, .24, .16)
    # Stone chimney on the west parapet
    for i in range(5):
        k.box(k.rng.choice(STONES), X1-.75, F3+.1+i*.44, -1.6, .95, .43, .8, vary=.1, skip='b')
    k.box('b7af9f', X1-.75, F3+2.3, -1.6, 1.2, .14, 1.0)
    # White balcony over the west door, with its stair running down along the wall
    zb = Z1-2.0
    k.box('dcdad2', X1+.8, F2-.2, zb, 1.7, .2, 2.4)
    for z in (zb-1.1, zb+1.1):
        k.box('dcdad2', X1+1.5, 0, z, .16, F2-.2, .16, skip='bt')
    k.rail('43494a', [(X1+.05, F2+.05, zb+1.15), (X1+1.6, F2+.05, zb+1.15), (X1+1.6, F2+.05, zb-1.15)], h=.95, post=1.0, r=.03, bars=2)
    for i in range(12):
        k.box('cfccc2', X1+.8, F2-.2-(i+1)*.255, zb-1.35-i*.3, 1.3, .16, .34)
    k.rail('43494a', [(X1+1.5, F2-.1, zb-1.2), (X1+1.5, .1, zb-1.2-12*.3)], h=.9, post=1.2, r=.03, bars=1)
    k.box('5b3c29', X1-.16, F1+.05, zb, .08, 2.18, 1.04)
    k.box('ffd79a', X1+.12, F1+2.35, zb, .18, .26, .18, mat='glow')


def terrace(k):
    """Retained forecourt and the long stone stair from the beach path."""
    zf = 9.6
    k.quad('7a4a3c', (-7.6, -.02, zf), (7.6, -.02, zf), (7.6, -.02, -9.6), (-7.6, -.02, -9.6))
    for i in range(14):
        for j in range(5):
            k.quad('845142', *[(-7.4+i*1.06+u, .0, 4.9+j*.93+v) for u, v in ((.02, .90), (1.03, .90), (1.03, .02), (.02, .02))], vary=.12)
    wall(k, (-7.6, zf), (2.7, zf), -5, .55, course=.55, stone=1.1)
    wall(k, (5.3, zf), (7.6, zf), -5, .55, course=.55, stone=1.1)
    wall(k, (7.6, zf), (7.6, -2), -5, .55, course=.55, stone=1.3)
    wall(k, (-7.6, -2), (-7.6, zf), -5, .55, course=.55, stone=1.3)
    for p, q in (((-7.6, zf-.15), (2.7, zf-.15)), ((5.3, zf-.15), (7.6, zf-.15)), ((7.45, zf), (7.45, -2)), ((-7.45, zf), (-7.45, -2))):
        coping(k, [p, q], .50, .42, .16)
        k.rail('3f4546', [(p[0], .62, p[1]), (q[0], .62, q[1])], h=.55, post=1.7, r=.026, bars=1)
    n, rise = 34, .2
    for i in range(n):  # Stair drops with the slope towards the beach
        y = -(i+1)*rise
        k.box('8f887b', 4.0, y-3, zf+.18+i*.36, 2.5, 3, .37, skip='b', vary=.08)
    for x in (2.6, 5.4):
        k.beam('8d877a', (x, -.15, zf), (x, -n*rise-.15, zf+n*.36), .36, 1.1, caps=True)
        k.rail('3f4546', [(x, .4, zf), (x, -n*rise+.4, zf+n*.36)], h=.65, post=1.6, r=.026, bars=1)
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
