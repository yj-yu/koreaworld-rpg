"""Gangneung Ice Arena and the speed skating oval, 2016 to 2017, as one site.

python3 scripts/blender/gen_hero_gangneung_ice_arena.py
node scripts/regional-landmarks/gangwon/finish.mjs gangneung-ice-arena

The origin lies between the halls and the file is not rotated: +X is east, +Z is south.
The oval lies on higher ground, 21 m above the arena base. Both plans follow a satellite
picture and the north and west sides an aerial photograph. Heights are estimates.
"""
from math import cos, hypot, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, mix, tint  # noqa: E402

WHITE = ['e8ebec', 'dde2e4', 'f0f2f1', 'd3d9dc']
STEEL, STONE = '86929a', 'aaa499'


def ringpt(a, hx, hz, p=2.8):
    """Rounded box outline. a = 0 is the +z tip."""
    s, c = sin(a), cos(a)
    r = (abs(s) ** p + abs(c) ** p) ** (-1 / p)
    return hx * r * s, hz * r * c


def outline(n, hx, hz, p):
    """Evenly spaced points along the outline."""
    raw = [ringpt(tau * i / 720, hx, hz, p) for i in range(721)]
    acc = [0]
    for a, b in zip(raw, raw[1:]):
        acc.append(acc[-1] + hypot(b[0] - a[0], b[1] - a[1]))
    out, j = [], 0
    for i in range(n):
        d = acc[-1] * i / n
        while acc[j + 1] < d:
            j += 1
        t = (d - acc[j]) / (acc[j + 1] - acc[j])
        out.append(tuple(u + (v - u) * t for u, v in zip(raw[j], raw[j + 1])))
    return out


def scale(p, k, d=0):
    r = hypot(*p) or 1
    return p[0] * k + p[0] / r * d, p[1] * k + p[1] / r * d


def trees_and_posts(k, pts, y):
    for x, z in pts:
        k.lathe([(.18, y), (.18, y + .5), (.08, y + .6), (.06, y + 6.4)], 'd3d8d9', 7, x, z)
        k.box(x - .7, x + .7, y + 6.4, y + 6.52, z - .14, z + .14, 'c2c9cb', '')
        k.box(x - .62, x + .62, y + 6.34, y + 6.4, z - .1, z + .1, 'f2f0e2', 't', glow=True)


def roof_y(q, hx, hz):
    d = min(1, (abs(q[0] / hx) ** 2.9 + abs(q[1] / hz) ** 2.9) ** (1 / 2.9))
    return 26.4 - 5 * d ** 2.2


def arena(k):
    n, hx, hz, p = 60, 48, 69, 2.9
    base = outline(n, hx, hz, p)
    k.prism([scale(q, 1, 4) for q in base], -12, 0, STONE, top='b7b2a6', foot='7d776c')

    def lip(i):
        """Lower edge of the white shell. It sweeps up and down in long waves."""
        a = tau * i / n
        return 8 + 2.4 * sin(2 * a + 1.1) + 1.6 * cos(a)

    def top(i):
        a = tau * i / n
        return 19.6 + 2.7 * sin(2 * a + .2) + .8 * cos(3 * a)

    def lean(t):
        return .955 + .075 * sin(pi * min(1, t * .72)) - .012 * t

    rows = 4
    for i in range(n):
        j = (i + 1) % n
        q0, q1 = base[i], base[j]
        out = (q0[0] + q1[0], 0, q0[1] + q1[1])
        u0, u1 = scale(q0, .925), scale(q1, .925)
        # Dark set-back floors under the shell: glass bands, slab edge and fins.
        l0, l1 = lip(i), lip(j)
        lit = i % 5 != 3
        for y0, y1a, y1b, c0, c1 in ((.5, 4.2, 4.2, '49575d', '7f9094'), (4.6, l0 + .4, l1 + .4, '3a474d', '66777d')):
            k.face([(u0[0], y0, u0[1]), (u1[0], y0, u1[1]), (u1[0], y1b, u1[1]), (u0[0], y1a, u0[1])], [c0, c0, c1, c1], out, lit)
        k.face([(u0[0], 0, u0[1]), (u1[0], 0, u1[1]), (u1[0], .5, u1[1]), (u0[0], .5, u0[1])], '5c6063', out)
        e0, e1 = scale(q0, .965), scale(q1, .965)
        k.beam((e0[0], 4.4, e0[1]), (e1[0], 4.4, e1[1]), .3, .5, 'c4cacb', ends=False)
        k.face([(u0[0], 4.2, u0[1]), (u1[0], 4.2, u1[1]), (e1[0], 4.2, e1[1]), (e0[0], 4.2, e0[1])], '7d8587', (0, -1, 0))
        k.face([(u0[0], 4.62, u0[1]), (u1[0], 4.62, u1[1]), (e1[0], 4.62, e1[1]), (e0[0], 4.62, e0[1])], 'a7adad', (0, 1, 0))
        m = scale(u0, 1, .12)
        if i % 2:
            k.beam((m[0], .1, m[1]), (m[0], l0 + .2, m[1]), .12, .3, 'aeb7ba', ends=False)
        if i % 4 == 0:
            m = scale(q0, .95)
            k.box(m[0] - .3, m[0] + .3, 0, 4.2, m[1] - .3, m[1] + .3, 'd3d6d5', 'bt')
        # Soffit and a thin line of light under the lip.
        s0, s1 = scale(q0, lean(0)), scale(q1, lean(0))
        k.face([(u0[0], l0 + .4, u0[1]), (u1[0], l1 + .4, u1[1]), (s1[0], l1, s1[1]), (s0[0], l0, s0[1])], 'aab2b5', (0, -1, 0))
        k.beam((s0[0], l0 + .05, s0[1]), (s1[0], l1 + .05, s1[1]), .1, .16, 'bfe2f2', glow=True, ends=False)
        # Smooth white shell in broad panels, brighter where it bellies out.
        for r in range(rows):
            t0, t1 = r / rows, (r + 1) / rows
            y = [l0 + (top(i) - l0) * t0, l1 + (top(j) - l1) * t0, l1 + (top(j) - l1) * t1, l0 + (top(i) - l0) * t1]
            P = [scale(q0, lean(t0)), scale(q1, lean(t0)), scale(q1, lean(t1)), scale(q0, lean(t1))]
            c = tint(WHITE[(i // 2 * 3 + r * 5) % 4], .93 + .025 * r)
            if r == 2 and i % 15 in (4, 5, 7):
                c = '4a5c66'
            k.face([(v[0], h, v[1]) for v, h in zip(P, y)], c, out)
        # Rolled rim, then the grey metal roof.
        r0, r1 = scale(q0, lean(1)), scale(q1, lean(1))
        k.beam((r0[0], top(i), r0[1]), (r1[0], top(j), r1[1]), .8, .6, 'f3f5f4', ends=False)
        prev = (r0, r1, top(i), top(j))
        for r, (kf, c) in enumerate(((.8, 'a9afb3'), (.5, 'b0b6b9'), (0, 'b6bbbe'))):
            a0, a1 = scale(q0, kf), scale(q1, kf)
            y0, y1 = roof_y(a0, hx, hz), roof_y(a1, hx, hz)
            pts = [(prev[0][0], prev[2], prev[0][1]), (prev[1][0], prev[3], prev[1][1]), (a1[0], y1, a1[1]), (a0[0], y0, a0[1])]
            k.face(pts if kf else pts[:3], tint(c, 1 if i % 2 else .96), (0, 1, 0))
            prev = (a0, a1, y0, y1)
    # Nine rows of paired dark roof slots across the hall.
    for r in range(9):
        z = -34 + r * 8.6
        w = (22, 27, 29, 30, 30, 29, 28, 26, 22)[r]
        for d in (-.9, .9):
            for s in range(4):
                xa, xb = -w + s * w / 2, -w + (s + 1) * w / 2
                ya, yb = roof_y((xa, z + d), hx, hz) + .3, roof_y((xb, z + d), hx, hz) + .3
                k.face([(xa, ya, z + d + .5), (xb, yb, z + d + .5), (xb, yb, z + d - .5), (xa, ya, z + d - .5)], '3f4649', (0, 1, 0))

    # South entrance: portal, doors, canopy, name and broad steps.
    with k.at(0, hz * .945, 0):
        k.box(-13, 13, 7.6, 8.2, -1, 9.5, 'eef1f1', '', top='cdd3d5')
        for i in range(8):
            k.box(-11.6 + i * 3.1, -10.2 + i * 3.1, 7.52, 7.6, 3.8, 4.1, 'f4f1e4', 't', glow=True)
        for x in (-12, -4, 4, 12):
            k.beam((x, 0, 8.6), (x * .93, 7.6, 7.4), .42, .42, 'dfe4e5')
        for i in range(9):
            x = -10.8 + i * 2.7
            k.box(x - .08, x + .08, 0, 7.6, .3, .6, STEEL, 'nb')
            if i < 8:
                k.face([(x + .1, .1, .45), (x + 2.6, .1, .45), (x + 2.6, 3, .45), (x + .1, 3, .45)], ['7f8f93', '7f8f93', 'b9c9c9', 'b9c9c9'], glow=True)
                k.box(x + 1.28, x + 1.42, .1, 3, .45, .56, 'd9dedf', 'nb')
        k.box(-11, 11, 3, 3.3, .3, .62, STEEL, 'n')
        k.box(-13, 13, 8.2, 8.5, 9.1, 9.4, 'dfe4e5', 'b')
        letters(k, '강릉 아이스아레나', 0, 8.55, 9.3, 1.9, '2a6c98', True, .11, 1.08)
    k.box(-15, 15, -12, .02, hz - 2, hz + 12, 'b1aca0', 'bn', foot='7d776c')
    for i in range(15):
        for j in range(5):
            k.box(-15 + i * 2 + .02, -13.02 + i * 2, 0, .05, hz + 2 + j * 2, hz + 3.97 + j * 2, ['bdb8ac', 'aca79b', 'c8c3b7'][(i + 2 * j) % 3], 'bnwes', vary=.04)
    k.steps(-12, 12, hz + 12, hz + 17, -2.4, .02, 14, 'bcb7ab', -12)
    for x in (-13.4, 13.4):
        k.box(x - 1.4, x + 1.4, -12, .6, hz + 12, hz + 17, 'a29c90', 'b')
        k.box(x - 1.2, x + 1.2, .6, .66, hz + 12.2, hz + 16.8, '5f7b45', 'b')
        k.pine(x, hz + 14.4, 6, (.3, .4), 1, int(x) + 40, .6)
    for x in (-6, 0, 6):
        k.rail([(x, .02, hz + 12), (x, -2.4, hz + 17)], 'c9cfd1', 1, 1.7, 2, .06)
    trees_and_posts(k, [(s * 13.5, hz + z) for s in (-1, 1) for z in (4, 9.5)], .02)


def oval(k):
    """Long vaulted skating hall: ribbed white roof, finned ends, stacked galleries to the north."""
    n, hx, hz, p = 72, 104, 55, 4.6
    base = outline(n, hx, hz, p)

    def vault(z):
        return 15 + 12.5 * (1 - min(1, abs(z) / 58) ** 2.3)

    k.prism([scale(q, 1, 3) for q in base], -14, 0, STONE, top='b7b2a6', foot='7d776c')
    for i in range(n):
        j = (i + 1) % n
        q0, q1 = scale(base[i], .975), scale(base[j], .975)
        if q0[1] < -50 and q1[1] < -50 and abs(q0[0]) < 82 and abs(q1[0]) < 82:
            continue
        out = (q0[0] + q1[0], 0, q0[1] + q1[1])
        south = q0[1] > 46 and q1[1] > 46

        def wall(t0, t1, y0, y1a, y1b, d, color, glow=False):
            pts = []
            for t, y in ((t0, y0), (t1, y0), (t1, y1b), (t0, y1a)):
                m = scale(tuple(u + (v - u) * t for u, v in zip(q0, q1)), 1, d)
                pts.append((m[0], y, m[1]))
            k.face(pts, color, out, glow)
        h0, h1 = vault(q0[1]), vault(q1[1])
        if south:
            # Plaza side: glazed concourse with a white fascia above.
            wall(0, 1, 0, 6.4, 6.4, 0, ['41565f', '41565f', '7f989f', '7f989f'], i % 4 != 1)
            wall(0, 1, 6.4, h0, h1, .5, ['cdd3d4', 'cdd3d4', 'e6e9e8', 'e6e9e8'])
            wall(0, 1, 9.4, 11.2, 11.2, .56, ['4d636c', '4d636c', '7b939a', '7b939a'], i % 3 == 0)
            for t in (0, .5):
                wall(t, t + .035, 0, 6.4, 6.4, .2, 'd5dadb')
            wall(0, 1, 3.3, 3.5, 3.5, .16, 'c3cacc')
            wall(0, 1, 0, .4, .4, .2, '5f6364')
        else:
            # Ends: upright white fins over grey-green panels, up to the curved roof edge.
            m = 2
            for s in range(m):
                a, b = s / m, (s + 1) / m
                ya, yb = h0 + (h1 - h0) * a, h0 + (h1 - h0) * b
                c = ['8b9a96', '9aa7a2', '7f8f8d'][(i + s) % 3]
                wall(a, b, 0, ya, yb, 0, [tint(c, .72)] * 2 + [c] * 2)
                k_ = a + .3 / m
                wall(a, k_, 0, ya, ya + (yb - ya) * .3, .7, ['d3d9d8', 'd3d9d8', 'eff2f1', 'eff2f1'])
                e0 = tuple(u + (v - u) * k_ for u, v in zip(q0, q1))
                e1 = scale(e0, 1, .7)
                k.face([(e1[0], 0, e1[1]), (e0[0], 0, e0[1]), (e0[0], ya, e0[1]), (e1[0], ya, e1[1])], 'a5aeae')
            wall(0, 1, 0, 1.2, 1.2, .8, '77756e')
    # Roof: bays between ribs, clipped by the rounded plan.
    zs = [-hz * sin(pi / 2 * v / 5) for v in range(5, 0, -1)] + [0] + [hz * sin(pi / 2 * v / 5) for v in range(1, 6)]

    def half(z):
        return hx * max(0, 1 - abs(z / hz) ** p) ** (1 / p)
    bays = 22
    for s, (za, zb) in enumerate(zip(zs, zs[1:])):
        xa, xb = max(half(za), 78), max(half(zb), 78)
        ya, yb = vault(za) + .9, vault(zb) + .9
        for i in range(bays):
            u0, u1 = -hx + 2 * hx * i / bays, -hx + 2 * hx * (i + 1) / bays
            P = [(max(-xb, min(xb, u0)), yb, zb), (max(-xb, min(xb, u1)), yb, zb), (max(-xa, min(xa, u1)), ya, za), (max(-xa, min(xa, u0)), ya, za)]
            if P[0][0] == P[1][0]:
                P = P[1:]
            elif P[2][0] == P[3][0]:
                P = P[:3]
            if len({(round(v[0], 3), round(v[2], 3)) for v in P}) < 3:
                continue
            k.face(P, tint('dfe3e4', .95 + .012 * 1.4 * min(s, 9 - s) - .02 * (i % 2)), (0, 1, 0))
            if 0 < i and abs(u0) <= min(xa, xb):
                k.face([(u0 - .22, yb + .06, zb), (u0 + .22, yb + .06, zb), (u0 + .22, ya + .06, za), (u0 - .22, ya + .06, za)], 'a4acb0', (0, 1, 0))
    rim = [(x, z) for x, z in base]
    for i in range(n):
        a, b = rim[i], rim[(i + 1) % n]
        k.beam((a[0], vault(a[1]) + .55, a[1]), (b[0], vault(b[1]) + .55, b[1]), .7, 1.1, 'f2f4f3', ends=False)
        c, d = scale(a, .97), scale(b, .97)
        k.face([(c[0], vault(c[1]), c[1]), (d[0], vault(d[1]), d[1]), (b[0], vault(b[1]), b[1]), (a[0], vault(a[1]), a[1])], '9aa3a6', (0, -1, 0))
    # North side: three recessed galleries between concrete bands, and the podium below.
    k.box(-83, 83, -14, vault(-52), -52.6, -52, '5a6467', 'sbtwe')
    for x in (-83, 83):
        k.box(x - .5, x + .5, 0, vault(-53), -58, -50, 'b4b9b8', 'bs')
    for f in range(3):
        y = f * 4.7
        k.box(-83, 83, y + 3.2, y + 5, -58.4, -57.8, ['a2a8a8', 'b0b5b4', 'bcc1c0'][f], 'bs')
        k.box(-83, 83, y + 3.2, y + 3.5, -57.8, -52.6, '8c9393', 's')
        for i in range(28):
            x = -83 + i * 166 / 28
            k.face([(x + .3, y + .2, -52.7), (x + 5.5, y + .2, -52.7), (x + 5.5, y + 3.1, -52.7), (x + .3, y + 3.1, -52.7)],
                   ['3f5058', '3f5058', '73888f', '73888f'], (0, 0, -1), (i * 3 + f) % 5 < 2)
            if i % 3 == 1:
                k.box(x - .18, x + .18, y + (0 if f else -.1), y + 3.2, -57.9, -57.5, 'c9cecd', 'btes')
                k.box(x - .06, x + .06, y + 3.2, y + 5, -58.45, -58.4, '878e8f', 'bts')
    k.box(-92, 96, -14, -.4, -72, -57.8, '8a8f8e', 'bs', top='a5a59d', foot='6c706f')
    for y in (-4.4, -9):
        k.box(-92, 96, y, y + 1.9, -72.5, -72, 'b2b6b4', 'bs')
        for i in range(24):
            k.box(-90 + i * 7.7, -84.5 + i * 7.7, y - 2.4, y - .1, -72.06, -72, '35434a', 'bst', glow=i % 3 == 0)
    k.rail([(-92, -.4, -71.8), (96, -.4, -71.8)], 'c9cfd1', 1.1, 7.7, 2, .08)
    # Plaza entrance.
    with k.at(0, hz * .975, 0):
        k.box(-26, 26, 6.4, 7.2, -1, 8, 'eef1f1', '', top='cdd3d5')
        for x in (-24.5, -15, -5, 5, 15, 24.5):
            k.lathe([(.34, 0), (.28, 6.4)], 'dfe4e5', 10, x, 7)
        for i in range(12):
            x = -15 + i * 2.5
            k.face([(x + .1, .1, .7), (x + 2.4, .1, .7), (x + 2.4, 3.2, .7), (x + .1, 3.2, .7)], ['7f8f93', '7f8f93', 'b9c9c9', 'b9c9c9'], glow=True)
            k.box(x - .06, x + .06, 0, 6.4, .5, .85, STEEL, 'nb')
            k.box(-20 + i * 3.5, -18.6 + i * 3.5, 6.33, 6.4, 3.8, 4.1, 'f4f1e4', 't', glow=True)
        letters(k, '강릉 스피드스케이트장', 0, 7.35, 7.75, 1.9, '2a6c98', True, .12, 1.08)
        k.box(-60, 60, -14, .02, 3, 14, 'b1aca0', 'bn', foot='7d776c')
        for i in range(20):
            k.box(-60 + i * 6, -57 + i * 6, .02, .05, 5, 14, ['8b8d8e', 'b98a72'][i < 8], 'bnwes')
        k.steps(-60, 60, 14, 17, -1.2, .02, 7, 'bcb7ab', -14)
        trees_and_posts(k, [(-30, 11), (30, 11)], .02)


if __name__ == '__main__':
    kit = Kit('Gangneung ice halls', (.44, .52, .56), .5, .08, 31)
    with kit.at(-134.4, -22, .39):
        arena(kit)
    with kit.at(124.5, 24, -.255, 21):
        oval(kit)
    kit.save('gangneung-ice-arena')
