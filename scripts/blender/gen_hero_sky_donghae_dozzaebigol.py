"""Dojjaebigol Sky Valley skywalk, slide tower and cable cycles. python3 scripts/blender/gen_hero_sky_donghae_dozzaebigol.py

Local +X runs east from the lighthouse ridge to the sea. Heights in the parts are measured from
the valley floor at the origin. LIFT raises the model so the lowest footing stays within the skirt limit.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_donghae_mukho_lighthouse import GLASS, STEEL, WHITE, Kit

LIFT = 8
FRAME, TEAL, WOOD, DARK = 'e4e8e8', '2f8f9d', '8d6b4a', '46535a'


def edges(path, w):
    """Mitred left and right edges of a walkway given as (x, y, z) points."""
    left, right = [], []
    closed = path[0] == path[-1]
    for i, p in enumerate(path):
        a = path[i - 1] if i else (path[-2] if closed else p)
        b = path[i + 1] if i < len(path) - 1 else (path[1] if closed else p)
        ux, uz = b[0] - a[0], b[2] - a[2]
        n = hypot(ux, uz)
        nx, nz = -uz / n, ux / n
        ww = w(i) if callable(w) else w
        left.append((p[0] - nx * ww / 2, p[1], p[2] - nz * ww / 2))
        right.append((p[0] + nx * ww / 2, p[1], p[2] + nz * ww / 2))
    return left, right


def deck(k, path, w, surface, *, depth=.35, side=FRAME, plank=1.0, under=True, vary=.12):
    left, right = edges(path, w)
    for i in range(len(path) - 1):
        n = max(1, round(hypot(path[i + 1][0] - path[i][0], path[i + 1][2] - path[i][2]) / plank))
        color = surface(i) if callable(surface) else surface

        def at(s, t):
            return tuple(a + (b - a) * t for a, b in zip(s[i], s[i + 1]))
        for j in range(n):
            a, b = j / n, (j + 1) / n
            k.quad(color, [at(left, a), at(right, a), at(right, b), at(left, b)][::-1], vary=vary)
        for s, turn in ((left, 1), (right, -1)):
            p, q = s[i], s[i + 1]
            k.quad(side, [p, q, (q[0], q[1] - depth, q[2]), (p[0], p[1] - depth, p[2])][::turn])
        if under:
            k.quad(side, [(x, y - depth, z) for x, y, z in (left[i], right[i], right[i + 1], left[i + 1])], shade=lambda *_: .7)
    return left, right


def pylon(k, x, z, foot, head, spread=2.6, r=.42):
    """Twin raking tubes on a pad, tied by cross braces, under a crosshead."""
    k.box('9c9a92', x, foot - 3, z, 4.2, 3.7, spread * 2 + 2.4, vary=.08)
    for s in (-1, 1):
        k.tube(FRAME, [(x, foot, z + s * spread), (x, head - .9, z + s * 1.0)], r, 10)
        k.lathe(DARK, x, z + s * spread, [(foot + .6, r * 1.7), (foot + .8, r * 1.7), (foot + 1.3, r * 1.1)], 10)
    n = max(2, round((head - foot) / 6))
    for i in range(n):
        a, b = (i + .15) / n, (i + .95) / n
        wa, wb = (spread + (1 - spread) * t for t in (a, b))
        ya, yb = (foot + (head - foot - .9) * t for t in (a, b))
        k.beam(FRAME, (x, yb, z - wb), (x, yb, z + wb), .22, .26)
        for s in (-1, 1):
            k.beam(STEEL, (x, ya, z - s * wa), (x, yb, z + s * wb), .13, .13)
    k.box(FRAME, x, head - 1.0, z, .7, .65, 3.6, bottom=True)


def skywalk(k):
    H = 14.6
    ground = {-29: 1.6, -10: -.3, 12: -5.5, 34: -16}
    turn = [(47 + 9.5 * cos(a), H, -4 + 9.5 * sin(a)) for a in [pi + tau * i / 20 for i in range(21)]]
    path = [(-52, H, 2), (-32, H, 1), (-10, H, -2), (12, H, -4.5), (34, H, -4.4), (36.9, H, -4)]
    for route, w in ((path, 3.0), (turn, 2.6)):
        glass = {4} if route is path else set(range(5, 15))
        left, right = deck(k, route, w, lambda i: '7fa4ac' if i in glass else 'b3b5ae', depth=.42, plank=1.3)
        for s in (left, right):
            for a, b in zip(s, s[1:]):
                if route is turn and hypot(a[0] - 47, a[2] + 4) > 9.5 and max(a[0], b[0]) < 39.6 and abs(a[2] + b[2] + 8) < 3.2:
                    continue  # the walkway enters the ring here
                k.rail(FRAME, [a, b], 1.25, 2.2, rows=(1, .12), t=.06)
                k.quad('9fc3ca', [(a[0], H + .22, a[2]), (b[0], H + .22, b[2]), (b[0], H + 1.12, b[2]), (a[0], H + 1.12, a[2])], vary=.03)
    # Pratt truss carrying the straight run.
    for a, b in zip(path, path[1:]):
        n = max(1, round((b[0] - a[0]) / 3.6))
        for i in range(n):
            p, q = ([a[c] + (b[c] - a[c]) * t for c in range(3)] for t in (i / n, (i + 1) / n))
            for s in (-1.1, 1.1):
                k.beam(FRAME, (p[0], H - 1.75, p[2] + s), (q[0], H - 1.75, q[2] + s), .2, .2, ends=False)
                k.beam(FRAME, (p[0], H - .4, p[2] + s), (p[0], H - 1.75, p[2] + s), .13, .13, ends=False)
                k.beam(STEEL, (p[0], H - 1.75, p[2] + s), (q[0], H - .4, q[2] + s), .11, .11, ends=False)
            k.beam(STEEL, (p[0], H - 1.75, p[2] - 1.1), (p[0], H - 1.75, p[2] + 1.1), .12, .12, ends=False)
    # Ring girder, spokes and glowing edge line at the lookout over the sea.
    ring = [(47 + 9.5 * cos(tau * i / 24), H - .85, -4 + 9.5 * sin(tau * i / 24)) for i in range(25)]
    k.tube(FRAME, ring, .34, 8)
    for i in range(0, 24, 2):
        x, _, z = ring[i]
        k.beam(STEEL, (x, H - .85, z), (47, H - 3.6, -4), .16, .16)
    k.tube('ffe3b0', [(47 + 8.1 * cos(tau * i / 24), H - .15, -4 + 8.1 * sin(tau * i / 24)) for i in range(25)], .05, 4, glow=True)
    for x, z in ((-29, .6), (-10, -2), (12, -4.5)):
        pylon(k, x, z, ground[x], H - .9)
    pylon(k, 34, -4.4, ground[34], H - .9, 3.4, .5)
    # Single mast under the ring, stayed back to the truss.
    k.lathe(FRAME, 47, -4, [(-24, 1.7), (-20, 1.5), (H - 6, 1.0), (H - 3.3, 1.5), (H - 3.1, 1.5)], 20)
    k.box('9c9a92', 47, -27.9, -4, 7, 5.6, 7)
    for a in range(4):
        t = pi / 4 + a * pi / 2
        k.beam(FRAME, (47 + cos(t), H - 8, -4 + sin(t)), (47 + 9.3 * cos(t), H - 1, -4 + 9.3 * sin(t)), .3, .3)
    # Ticket hall and terrace on the ridge.
    k.push(12, 0, -11.5)
    k.prism('a7a49a', [(-84, 3), (-64, 3), (-64, 24), (-84, 24)], -2, H - .05, shade=lambda x, y, z: .7 if y < 5 else 1)
    k.box(WHITE, -76, H, 13.5, 11, 4.0, 12)
    k.box(TEAL, -76, H + 4, 13.5, 12.4, .35, 13.4, bottom=True)
    for j in range(5):
        z = 9.1 + j * 2.2
        k.quad('ffdca0' if j % 2 else GLASS, [(-70.46, H + .5, z + .95), (-70.46, H + .5, z - .95), (-70.46, H + 3.2, z - .95), (-70.46, H + 3.2, z + .95)], glow=bool(j % 2))
        k.box(FRAME, -70.42, H, z + 1.1, .16, 3.7, .16)
    for j in range(4):
        x = -80 + j * 2.7
        for s in (-1, 1):
            k.quad(GLASS, [(x - s * .9, H + 1, 13.5 + s * 6.03), (x + s * .9, H + 1, 13.5 + s * 6.03), (x + s * .9, H + 3, 13.5 + s * 6.03), (x - s * .9, H + 3, 13.5 + s * 6.03)])
    k.rail(FRAME, [(-67, H, 3.2), (-64.2, H, 3.2), (-64.2, H, 9.6)], 1.2, 1.6, infill=.35)
    k.rail(FRAME, [(-64.2, H, 14.4), (-64.2, H, 23.8), (-83.8, H, 23.8)], 1.2, 1.6, infill=.35)
    k.pop()


def slide_tower(k):
    """Open lift and stair frame with two enclosed tube slides winding to the valley floor."""
    H, x0, z0, foot = 14.6, 22, 14, -13
    k.box('9c9a92', x0, foot - 4, z0, 9.5, 4.3, 9.5)
    for sx in (-3, 3):
        for sz in (-3, 3):
            k.box(FRAME, x0 + sx, foot, z0 + sz, .5, H + 4.4 - foot, .5)
    n = 6
    for i in range(1, n + 1):
        y = foot + (H - foot) * i / n
        for s in (-3, 3):
            k.beam(FRAME, (x0 - 3, y, z0 + s), (x0 + 3, y, z0 + s), .28, .34)
            k.beam(FRAME, (x0 + s, y, z0 - 3), (x0 + s, y, z0 + 3), .28, .34)
            y1 = y - (H - foot) / n
            k.beam(STEEL, (x0 - 3, y1, z0 + s), (x0 + 3, y, z0 + s), .12, .12)
            k.beam(STEEL, (x0 + s, y1, z0 + 3), (x0 + s, y, z0 - 3), .12, .12)
    k.box('6f929b', x0 - 1, foot, z0 - 1, 2.2, H + 3.6 - foot, 2.2, shade=lambda x, y, z: .85)
    for i in range(12):
        k.box(FRAME, x0 - 1, foot + 1.5 + i * 2.1, z0 - 1, 2.3, .14, 2.3)
    k.box('b3b5ae', x0, H - .3, z0, 6.8, .3, 6.8, bottom=True)
    k.rail(FRAME, [(x0 - 3.3, H, z0 - 3.3), (x0 + 3.3, H, z0 - 3.3), (x0 + 3.3, H, z0 + 3.3), (x0 - 3.3, H, z0 + 3.3)], 1.2, 1.3, infill=.4)
    k.box(TEAL, x0, H + 4.2, z0, 8, .3, 8, bottom=True)
    for c, off, turns, r in (('e08a2c', 0, 3.1, 5.6), ('3a93b5', pi, 3.1, 6.9)):
        pts = []
        for i in range(61):
            t = i / 60
            a = off + turns * tau * t
            rr = 2.8 + (r - 2.8) * min(1, t * 6)
            pts.append((x0 + rr * cos(a), H + 1 - (H + 1.6 - foot) * t, z0 + rr * sin(a)))
        k.tube(c, pts, .62, 8, vary=.02)
        for i in range(6, 60, 9):
            p, q = pts[i], pts[i + 1]
            d = [b - a for a, b in zip(p, q)]
            m = hypot(*d)
            k.tube('e9ebe8', [p, tuple(a + b / m * .16 for a, b in zip(p, d))], .69, 8)
            a = atan2(p[2] - z0, p[0] - x0)
            k.beam(STEEL, p, (x0 + 3.2 * cos(a), p[1] - .7, z0 + 3.2 * sin(a)), .12, .12)
    # Link bridge back to the skywalk.
    left, right = deck(k, [(x0, H, z0 - 3.4), (x0, H, -3.0)], 2.2, 'b3b5ae', plank=1.4)
    for s in (left, right):
        k.rail(FRAME, s, 1.2, 1.7, rows=(1, .55, .12))


def sky_cycle(k):
    """Portal frames each side of the valley with two cables and hanging bicycles."""
    a, b = (-44, 7, 25), (-8, 5.5, -44)
    for x, y, z in (a, b):
        top = 21.0
        k.push(x, 0, z, atan2(b[0] - a[0], b[2] - a[2]))
        for s in (-2.2, 2.2):
            k.box(FRAME, s, y - 6, 0, .45, top - y + 6, .45)
        k.box(TEAL, 0, top - .3, 0, 5.4, .5, .7, bottom=True)
        k.box('b3b5ae', 0, top - 4.2, 0, 4.4, .25, 3.6, bottom=True)
        for s in (-2.2, 2.2):
            k.rail(FRAME, [(s, top - 3.95, -1.8), (s, top - 3.95, 1.8)], 1.1, 1.2)
        k.steps('a7a49a', (3.4, y, 5), (3.4, top - 3.95, -1), 1.2, 24, skirt=.3)
        k.pop()
    for s in (-1, 1):
        dx = s * .9
        for y in (20.6, 18.5):
            k.tube(DARK, [(a[0] + dx + (b[0] - a[0]) * t, y - 1.1 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t) for t in [i / 12 for i in range(13)]], .035, 3)
    # Two cycles out on the wire.
    for t, s, c in ((.16, -1, 'c8452f'), (.72, 1, '2f7fb0')):
        x, z = a[0] + s * .9 + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t
        k.push(x, 18.5 - 4.4 * t * (1 - t), z, atan2(b[0] - a[0], b[2] - a[2]))
        for d in (-.52, .52):
            k.push(0, .33, d, pi / 2)
            k.tube(DARK, [(.33 * cos(tau * i / 12), .33 * sin(tau * i / 12), 0) for i in range(13)], .035, 4)
            k.pop()
        for p, q in (((0, .33, -.52), (0, .85, -.2)), ((0, .85, -.2), (0, .33, 0)), ((0, .33, 0), (0, .9, .4)), ((0, .85, -.2), (0, .9, .4)), ((0, .33, .52), (0, 1.1, .38)), ((-.3, 1.1, .36), (.3, 1.1, .36)), ((0, .95, -.22), (0, 2.3, -.1))):
            k.beam(c, p, q, .05, .05)
        k.box(DARK, 0, .9, -.24, .2, .08, .3)
        k.pop()


def build():
    k = Kit('sky-donghae-dozzaebigol', 5)
    k.push(0, LIFT, 0)
    for part in (skywalk, slide_tower, sky_cycle):
        part(k)
        print(part.__name__, k.tris())
    return k


if __name__ == '__main__':
    build().export()
