"""Jumunjin Lighthouse, 1918: white brick tower, outside stair, pedimented door and iron lantern.

python3 scripts/blender/gen_hero_gangneung_jumunjin_lighthouse.py
node scripts/regional-landmarks/gangwon/finish.mjs gangneung-jumunjin-lighthouse

The door and the 15 steps face +Z. The heritage page of the lighthouse association gives
a 6.5 m tower on a 3.15 m base, 3.2 m across, and a 3.17 m lantern 1.7 m across.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, tint  # noqa: E402

WHITE, BLACK, IRON = 'e9e8e1', '2c2e30', 'dfe2df'
B = 3.15


def brickwork(k, r0, r1, y0, y1, courses, n, gap=None):
    """Painted brick: each course sits proud of a dark bed joint, headers staggered."""
    h = (y1 - y0) / courses
    for c in range(courses):
        y, t = y0 + c * h, (c + .5) / courses
        r = r0 + (r1 - r0) * t
        shift = .5 * (c % 2)
        for i in range(n):
            a, b = tau * (i + shift) / n, tau * (i + 1 + shift) / n
            m = (a + b) / 2 % tau
            if gap and min(m, tau - m) < gap[2] and gap[0] < y + h / 2 < gap[1]:
                continue
            v = 1 + .055 * (((i * 7 + c * 13) % 9) / 4 - 1)
            col = tint(WHITE, v * (.93 + .07 * min(1, c / 3)))
            if (i * 31 + c * 17) % 101 < 3:
                col = 'a9a297'  # old scars in the brick
            p = lambda ang, rr, yy: (rr * sin(ang), yy, rr * cos(ang))  # noqa: E731
            k.face([p(a, r, y + .022), p(b, r, y + .022), p(b, r, y + h), p(a, r, y + h)], col)
            k.face([p(a, r - .014, y), p(b, r - .014, y), p(b, r, y + .022), p(a, r, y + .022)], 'b0aea6')


def tower(k):
    k.lathe([(2.75, -6), (2.75, .12), (2.62, .2), (2.62, .45), (2.42, .52)], 'cfcdc5', 32, vary=.03)
    brickwork(k, 2.42, 2.36, .52, 2.78, 13, 30)
    k.lathe([(2.36, 2.78), (2.5, 2.82), (2.5, 2.92), (2.66, 3.0), (2.66, B), (1.4, B)], 'eeede7', 32)
    # Shaft, black band, dentil course and gallery.
    brickwork(k, 1.62, 1.56, B, 5.42, 13, 24, (B, 5.3, .42))
    k.lathe([(1.57, 5.42), (1.66, 5.44), (1.66, 5.74), (1.57, 5.76)], BLACK, 32)
    brickwork(k, 1.56, 1.55, 5.76, 6.0, 2, 24)
    k.lathe([(1.55, 6.0), (1.64, 6.03), (1.64, 6.1)], 'eeede7', 32)
    for i in range(32):
        a = tau * i / 32
        with k.at(1.62 * sin(a), 1.62 * cos(a), a):
            k.box(-.075, .075, 6.1, 6.27, -.1, .13, 'eeede7', 'nt')
    k.lathe([(1.62, 6.1), (1.62, 6.27)], 'b9b7af', 32)
    k.lathe([(1.62, 6.27), (1.86, 6.29), (1.95, 6.4), (1.95, 6.5), (.8, 6.52)], 'f0efe9', 32)
    k.lathe([(1.9, 6.505), (.8, 6.53)], BLACK, 32)
    # Gallery rail in iron.
    for i in range(12):
        a, b = tau * i / 12, tau * (i + 1) / 12
        p, q = (1.82 * sin(a), 1.82 * cos(a)), (1.82 * sin(b), 1.82 * cos(b))
        k.post(*p, .028, 6.5, 7.45, IRON, 6)
        k.lathe([(0, 7.42), (.05, 7.46), (0, 7.53)], IRON, 5, *p)
        for h, w in ((7.4, .045), (7.1, .025), (6.8, .025)):
            k.beam((p[0], h, p[1]), (q[0], h, q[1]), w, w, IRON, ends=False)


def door(k):
    k.box(-.62, .62, B, 5.3, 1.05, 1.44, '3b3a37', 'nbt')
    k.box(-.46, .46, B + .04, 4.95, 1.44, 1.5, '5f7a72', 'nb')
    for x in (-.23, .23):
        for y, h in ((3.35, .62), (4.1, .7)):
            k.box(x - .16, x + .16, y, y + h, 1.5, 1.525, '6f8b82', 'nb')
    k.box(.33, .38, 4.0, 4.14, 1.5, 1.58, 'c0a25a', 'nb')
    # Pilasters with bases and caps, entablature and triangular pediment.
    for s in (-1, 1):
        k.box(s * .62 - .13, s * .62 + .13, B, 4.86, 1.36, 1.72, 'f0efe9', 'nb')
        k.box(s * .62 - .18, s * .62 + .18, B, 3.36, 1.36, 1.78, 'e2e0d8', 'nb')
        k.box(s * .62 - .17, s * .62 + .17, 4.7, 4.86, 1.36, 1.77, 'e2e0d8', 'n')
    k.box(-.86, .86, 4.86, 5.08, 1.3, 1.76, 'f0efe9', 'n')
    k.box(-.96, .96, 5.08, 5.17, 1.2, 1.86, 'f4f3ee', 'n')
    k.face([(-.86, 5.17, 1.72), (.86, 5.17, 1.72), (0, 5.55, 1.72)], 'd6d4cb', (0, 0, 1))
    for s in (-1, 1):
        k.beam((s * 1.0, 5.2, 1.6), (0, 5.62, 1.6), .54, .1, 'f4f3ee')
    k.box(-.34, .34, 4.97, 5.06, 1.76, 1.78, '8d8a80', 'n')


def stair(k):
    rise, run, z = B / 15, .3, 2.5
    for i in range(15):
        y = B - rise * i
        a = z + run * i
        k.box(-.72, .72, -.5, y, a, a + run, 'c8c5bb', 'bn', vary=.05, foot='a9a59b')
        k.box(-.74, .74, y - .035, y + .003, a + run - .05, a + run + .03, 'dedbd2', 'n')
    k.box(-.72, .72, B - .1, B, 1.5, z, 'c8c5bb', 'bn')
    for s in (-1, 1):
        x0, x1 = sorted((s * .72, s * .98))
        # Sloping parapet with coping.
        p = [(z - .1, B + .55), (z + 4.5, .55), (z + 4.5, -1), (z - .1, -1)]
        for x, o in ((x0, -1), (x1, 1)):
            k.face([(x, y, a) for a, y in p], ['e6e5de', 'e6e5de', 'bcb9af', 'c9c6bd'], (o, 0, 0))
        k.beam(((x0 + x1) / 2, B + .6, z - .12), ((x0 + x1) / 2, .6, z + 4.55), .36, .12, 'f1f0ea')
        k.box(x0 - .06, x1 + .06, -1, 1.05, z + 4.5, z + 4.95, 'e9e8e1', 'b', foot='c4c1b7')
        k.box(x0 - .12, x1 + .12, 1.05, 1.17, z + 4.44, z + 5.01, 'f1f0ea', '')
        for t in (0, .33, .66, 1):
            k.box((x0 + x1) / 2 - .025, (x0 + x1) / 2 + .025, B * (1 - t) + .6, B * (1 - t) + 1.15, z + 4.4 * t - .02, z + 4.4 * t + .03, IRON, 'b')
        k.beam(((x0 + x1) / 2, B + 1.15, z), ((x0 + x1) / 2, 1.15, z + 4.4), .05, .05, IRON)


def lantern(k):
    n, r = 16, .85
    k.lathe([(1.0, 6.5), (1.0, 6.62), (r, 6.64), (r, 7.35), (r + .07, 7.37), (r + .07, 7.45)], 'e8e9e5', n)
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        p = lambda t, y, d=0: ((r - .02 + d) * sin(t), y, (r - .02 + d) * cos(t))  # noqa: E731
        k.face([p(a, 7.45), p(b, 7.45), p(b, 8.55), p(a, 8.55)], ['91a7ae', '91a7ae', 'c4d2d3', 'c4d2d3'], glow=True)
        k.beam(p(a, 7.45, .03), p(a, 8.55, .03), .04, .05, 'f0f1ed', ends=False)
        k.beam(p(a, 8.0, .03), p(b, 8.0, .03), .03, .03, 'f0f1ed', ends=False)
    k.lathe([(.86, 8.55), (1.1, 8.57), (1.12, 8.68), (1.02, 8.74), (.78, 8.98), (.42, 9.16), (.17, 9.23), (.17, 9.36), (.25, 9.42), (.2, 9.56), (0, 9.62)],
            'e4e6e2', n)
    k.lathe([(.86, 8.55), (0, 8.55)], '8c9294', n)
    k.beam((0, 9.6, 0), (0, 10.25, 0), .035, .035, BLACK)
    for i in range(8):
        a, b = tau * i / 8, tau * (i + .06) / 8
        k.beam((1.05 * sin(a), 8.73, 1.05 * cos(a)), (.4 * sin(b), 9.18, .4 * cos(b)), .03, .03, 'c6cac7', ends=False)


def yard(k):
    plan = [(-13, -7), (-9.5, -9.5), (6.5, -9.5), (10, -6), (10, 8), (7, 11.5), (-9, 11.5), (-13, 8)]
    k.prism(plan, -6, -.03, '938e83', top='8d9270', foot='6f6a60')
    # Coursed facing on the retaining wall.
    for (ax, az), (bx, bz) in zip(plan, plan[1:] + plan[:1]):
        length = ((bx - ax) ** 2 + (bz - az) ** 2) ** .5
        n = max(2, round(length / 1.4))
        for row in range(5):
            for i in range(n):
                t0, t1 = (i + .03) / n, (i + .97) / n
                p, q = (ax + (bx - ax) * t0, az + (bz - az) * t0), (ax + (bx - ax) * t1, az + (bz - az) * t1)
                ox, oz = -(bz - az) / length * -.05, -(bx - ax) / length * .05
                s = 1 if (ox * (ax + bx) + oz * (az + bz)) > 0 else -1
                y = -2.6 + row * .5
                k.face([(p[0] + s * ox, y, p[1] + s * oz), (q[0] + s * ox, y, q[1] + s * oz),
                        (q[0] + s * ox, y + .46, q[1] + s * oz), (p[0] + s * ox, y + .46, p[1] + s * oz)],
                       ['a8a294', '9b9588', 'b0aa9d', '918b7f'][(i * 3 + row) % 4], (s * ox, 0, s * oz), vary=.06)
    # Round paving about the tower and the walk to the steps.
    for ring, (r0, r1, n) in enumerate(((2.75, 3.9, 18), (3.92, 5.1, 24))):
        for i in range(n):
            a, b = tau * (i + .02) / n, tau * (i + .98) / n
            if min((a + b) / 2, tau - (a + b) / 2) < .32:
                continue
            k.face([(r * sin(t), .02, r * cos(t)) for r, t in ((r1, a), (r1, b), (r0, b), (r0, a))],
                   ['b9b4a8', 'aca79b', 'c2bdb1'][(i + ring) % 3], (0, 1, 0), vary=.05)
    k.face([(5.1 * sin(tau * i / 24), .0, 5.1 * cos(tau * i / 24)) for i in range(24)], '7f7b71', (0, 1, 0))
    for i in range(5):
        for x in (-1.25, 0, 1.25):
            k.box(x - .6, x + .6, -.1, .03, 7.6 + i * .8, 8.36 + i * .8, ['b9b4a8', 'aca79b', 'c2bdb1'][(i + int(x * 2)) % 3], 'b', vary=.05)
    # White railing on the sea side and low white walls by the gate.
    k.rail([(-12.7, 0, 7.8), (-12.7, 0, -6.8), (-9.4, 0, -9.2), (6.4, 0, -9.2), (9.7, 0, -5.9), (9.7, 0, 7.9), (6.9, 0, 11.2), (3.2, 0, 11.2)],
           'e3e5e2', 1.1, 1.75, 3, .06)
    for s in (-1, 1):
        k.box(s * 2.2 - .28, s * 2.2 + .28, -2, 1.6, 10.7, 11.26, 'e6e4dc', 'b', foot='bdbab0')
        k.box(s * 2.2 - .36, s * 2.2 + .36, 1.6, 1.72, 10.62, 11.34, 'f1f0ea', '')
        k.lathe([(.05, 1.72), (.16, 1.8), (.18, 2.0), (0, 2.12)], 'f7e8c6', 8, s * 2.2, 10.98, glow=True)
    k.box(-8.8, -2.5, -1, .85, 10.9, 11.15, 'dedcd3', 'b')
    k.box(-8.8, -2.5, .85, .95, 10.84, 11.21, 'f0efe9', '')


def keeper(k):
    """One storey brick keeper's store with a tiled gable roof."""
    with k.at(-8.6, -3.6, pi / 2 - .15):
        w, d, h = 3.4, 2.2, 2.7
        k.box(-w - .1, w + .1, -1, .25, -d - .1, d + .1, 'a59f93', 'b')
        k.box(-w, w, .25, h, -d, d, '9c5a47', 'bt', foot='7d483a')
        for s in (1, -1):
            with k.at(0, 0, 0 if s > 0 else pi):
                for c in range(12):
                    y = .25 + c * .204
                    k.box(-w, w, y + .185, y + .204, d, d + .006, 'c0a696', 'nbt')
                    for i in range(9):
                        if (i + c) % 2:
                            k.box(-w + i * .755 + .3 * (c % 2), min(w, -w + (i + 1) * .755), y + .01, y + .18, d, d + .008,
                                  ['aa6650', '8f5040', 'b27059'][(i + c) % 3], 'nbt')
                for x in ((-2.1, 2.1) if s > 0 else (-1.6, 1.6)):
                    k.box(x - .6, x + .6, 1.0, 2.15, d, d + .08, 'ece9e0', 'nb')
                    for q in (-.29, .29):
                        k.face([(x + q - .24, 1.08, d + .09), (x + q + .24, 1.08, d + .09), (x + q + .24, 2.07, d + .09), (x + q - .24, 2.07, d + .09)],
                               ['5f7076', '5f7076', '9db0b2', '9db0b2'], glow=True)
                    k.box(x - .72, x + .72, .9, 1.0, d, d + .16, 'cfc9bb', 'nb')
                if s > 0:
                    k.box(-.55, .55, .25, 2.3, d, d + .09, 'ece9e0', 'nb')
                    k.box(-.44, .44, .3, 2.2, d + .09, d + .12, '4f6a60', 'nb')
                    k.box(-.9, .9, 2.4, 2.5, d, d + .7, 'cfc9bb', 'n')
                # Corrugated tile slope.
                for i in range(18):
                    a, b = -w - .35 + i * .417, -w - .35 + (i + 1) * .417
                    m = (a + b) / 2
                    lo, hi, z = h - .16, h + 1.35, d + .45
                    c = ['7a4238', '864b3f', '713c33'][i % 3]
                    k.face([(a, lo, z), (m, lo + .08, z), (m, hi + .08, 0), (a, hi, 0)], [tint(c, .85)] * 2 + [c] * 2, (0, 1, 0))
                    k.face([(m, lo + .08, z), (b, lo, z), (b, hi, 0), (m, hi + .08, 0)], [tint(c, .7)] * 2 + [tint(c, .85)] * 2, (0, 1, 0))
                k.box(-w - .35, w + .35, h - .26, h - .15, d + .38, d + .47, 'e4e1d8', 'n')
                k.face([(-w - .35, h - .2, d + .4), (w + .35, h - .2, d + .4), (w + .35, h + 1.28, 0), (-w - .35, h + 1.28, 0)], '6d6458', (0, -1, 0))
        for s in (1, -1):
            k.face([(s * w, h, -d), (s * w, h, d), (s * w, h + 1.22, 0)], '9c5a47', (s, 0, 0))
        k.beam((-w - .37, h + 1.42, 0), (w + .37, h + 1.42, 0), .26, .16, '5d322b')


def details(k):
    # Viewer, information panel, benches, lamp and wind-bent pines.
    k.lathe([(.22, 0), (.2, .08), (.07, .14), (.07, 1.15), (.12, 1.2)], '5b6a72', 8, 4.2, -8.1)
    k.box(4.02, 4.38, 1.2, 1.5, -8.4, -7.85, '3f6f8f', '')
    for x in (4.11, 4.29):
        k.box(x - .06, x + .06, 1.27, 1.42, -8.55, -8.4, '22282c', '')
    with k.at(5.6, 8.6, -.5):
        for x in (-.75, .75):
            k.box(x - .05, x + .05, -.1, 1.5, -.05, .05, '6b5a48', 'b')
        k.box(-.9, .9, .75, 1.6, .05, .1, 'e7e4da', '')
        for j in range(5):
            k.box(-.7, .3 + .1 * (j % 3), .88 + j * .12, .91 + j * .12, .1, .105, '6d7072', 'nb')
        k.box(.45, .75, .9, 1.45, .1, .105, 'a5b8bb', 'nb')
    for x, z, a in ((-3.5, -7.6, pi), (1.2, -7.6, pi), (7.9, 2.5, pi / 2)):
        with k.at(x, z, a):
            for q in (-.6, .6):
                k.box(q - .09, q + .09, 0, .4, -.2, .2, '9a958a', 'b')
            for j in range(3):
                k.box(-.85, .85, .4, .46, -.22 + j * .15, -.09 + j * .15, '94694a', 'b', vary=.08)
    k.pine(7.4, -5.6, 5.2, (.9, .5), 1, 3)
    k.pine(-10.6, 5.6, 6.4, (-.4, .7), 1.05, 8)
    k.pine(-6.6, 8.4, 4.6, (.5, .7), .9, 12)
    k.pine(7.8, 6.4, 4.2, (.6, -.3), .9, 17)


if __name__ == '__main__':
    kit = Kit('Jumunjin Lighthouse', (.98, .84, .55), .8, 0, 4)
    tower(kit)
    door(kit)
    stair(kit)
    lantern(kit)
    yard(kit)
    keeper(kit)
    details(kit)
    kit.save('gangneung-jumunjin-lighthouse')
