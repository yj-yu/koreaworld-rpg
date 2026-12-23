"""Gangneung Ice Arena and the speed skating oval, 2016 to 2017, as one site.

python3 scripts/blender/gen_hero_gangneung_ice_arena.py
node scripts/regional-landmarks/gangwon/finish.mjs gangneung-ice-arena

The origin lies between the halls and the file is not rotated: +X is east, +Z is south.
The oval stands on higher ground, 19 m above the arena base. Elevations are estimates.
"""
from math import atan2, cos, hypot, pi, sin, tau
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


def arena(k):
    n, hx, hz, p = 80, 46, 67, 2.7
    base = outline(n, hx, hz, p)
    k.prism([scale(q, 1, 3) for q in base], -12, 0, STONE, top='b7b2a6', foot='7d776c')

    def lip(i):
        """Lower edge of the white shell: it lifts over the south entrance and dips on the flanks."""
        a = tau * i / n
        return 5.4 + 3.4 * max(0, cos(a)) ** 5 + 1.1 * sin(2 * a + .6)

    def top(i):
        a = tau * i / n
        return 20.2 + 1.6 * sin(2 * a + .9) + 1.0 * cos(3 * a)

    def lean(t):
        return .965 + .06 * sin(pi * min(1, t * .8)) + .015 * t

    rows = 5
    for i in range(n):
        j = (i + 1) % n
        q0, q1 = base[i], base[j]
        out = (q0[0] + q1[0], 0, q0[1] + q1[1])
        u0, u1 = scale(q0, .945), scale(q1, .945)
        # Glazed ground floor, set back, with fins, transoms and a dark plinth.
        l0, l1 = lip(i), lip(j)
        lit = i % 5 != 3
        k.face([(u0[0], .5, u0[1]), (u1[0], .5, u1[1]), (u1[0], l1 + .3, u1[1]), (u0[0], l0 + .3, u0[1])],
               ['6e7f86', '6e7f86', 'a9bcc0', 'a9bcc0'] if lit else ['2f4350', '2f4350', '5f7c8c', '5f7c8c'], out, lit)
        k.face([(u0[0], 0, u0[1]), (u1[0], 0, u1[1]), (u1[0], .5, u1[1]), (u0[0], .5, u0[1])], '5c6063', out)
        for t in (0, .5):
            m = tuple(a + (b - a) * t for a, b in zip(u0, u1))
            m = scale(m, 1, .12)
            k.beam((m[0], .1, m[1]), (m[0], l0 + (l1 - l0) * t + .2, m[1]), .12, .3, 'd9dedf' if t == 0 else STEEL, ends=False)
        k.beam((*scale(u0, 1, .06)[:1], 3.1, scale(u0, 1, .06)[1]), (scale(u1, 1, .06)[0], 3.1, scale(u1, 1, .06)[1]), .12, .14, STEEL, ends=False)
        # Soffit and a thin line of light under the lip.
        s0, s1 = scale(q0, lean(0)), scale(q1, lean(0))
        k.face([(u0[0], l0 + .3, u0[1]), (u1[0], l1 + .3, u1[1]), (s1[0], l1, s1[1]), (s0[0], l0, s0[1])], 'aab2b5', (0, -1, 0))
        k.beam((s0[0], l0 + .05, s0[1]), (s1[0], l1 + .05, s1[1]), .1, .16, 'bfe2f2', glow=True, ends=False)
        # Faceted shell: each panel folds about a raised, off centre point like cut ice.
        for r in range(rows):
            t0, t1 = r / rows, (r + 1) / rows
            ya0, ya1, yb0, yb1 = (l0 + (top(i) - l0) * t0, l0 + (top(i) - l0) * t1, l1 + (top(j) - l1) * t0, l1 + (top(j) - l1) * t1)
            A, B, C, D = ((*scale(q0, lean(t0)), ya0), (*scale(q1, lean(t0)), yb0), (*scale(q1, lean(t1)), yb1), (*scale(q0, lean(t1)), ya1))
            A, B, C, D = [(v[0], v[2], v[1]) for v in (A, B, C, D)]
            # A diagonal glass ribbon rises round the hall.
            band = (r * 9 + i) % 40
            if band in (0, 1, 2) and r < rows - 1 and 6 < i < n - 7:
                k.face([A, B, C, D], ['4c7086', '4c7086', '86a9ba', '86a9ba'], out, True)
                continue
            w = .32 + .36 * ((i * 5 + r * 3) % 4) / 3
            m = [sum(v[c] for v in (A, B, C, D)) / 4 for c in range(3)]
            m = [m[c] + (B[c] + C[c] - A[c] - D[c]) * (w - .5) * .5 for c in range(3)]
            e = scale((m[0], m[2]), 1, .55)
            m = (e[0], m[1], e[1])
            c = WHITE[(i * 3 + r * 5) % 4]
            for (a, b), f in zip(((A, B), (B, C), (C, D), (D, A)), (.84, .94, 1.05, .97)):
                k.face([a, b, m], tint(c, f), out)
        # Rolled rim and roof with standing seams.
        r0, r1 = scale(q0, lean(1)), scale(q1, lean(1))
        k.beam((r0[0], top(i), r0[1]), (r1[0], top(j), r1[1]), .7, .5, 'f3f5f4', ends=False)
        prev = (r0, r1, top(i), top(j))
        for kf, y, c in ((.82, 22.6, 'c9d0d3'), (.55, 24.8, 'd2d8da'), (.26, 25.9, 'dadfe0'), (0, 26.2, 'dfe3e3')):
            a0, a1 = scale(q0, kf), scale(q1, kf)
            c = tint(c, 1 if i % 2 else .94)
            pts = [(prev[0][0], prev[2], prev[0][1]), (prev[1][0], prev[3], prev[1][1]), (a1[0], y, a1[1]), (a0[0], y, a0[1])]
            k.face(pts if kf else pts[:3], c, (0, 1, 0))
            prev = (a0, a1, y, y)
        if i % 4 == 0:
            a = scale(q0, .82)
            b = scale(q0, .55)
            k.beam((r0[0], top(i) + .1, r0[1]), (a[0], 22.7, a[1]), .3, .26, 'eef1f1', ends=False)
            k.beam((a[0], 22.7, a[1]), (b[0], 24.9, b[1]), .3, .26, 'eef1f1', ends=False)
    for x, z in ((-9, -20), (9, -20), (-9, 0), (9, 0), (-9, 20), (9, 20)):
        k.box(x - 1.6, x + 1.6, 24.6, 26.3, z - 1.2, z + 1.2, 'aeb7ba', 'b')
        for i in range(4):
            k.box(x - 1.62, x + 1.62, 25 + i * .3, 25.1 + i * .3, z - 1.22, z + 1.22, '6c777c', 'bt')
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
    """Long low hall: separate white masses with glass between them under a curved metal roof."""
    n, hx, hz, p = 96, 50, 104, 2.25
    base = outline(n, hx, hz, p)
    k.prism([scale(q, 1, 3.5) for q in base], -12, 0, STONE, top='b7b2a6', foot='7d776c')
    for i in range(n):
        j = (i + 1) % n
        q0, q1 = base[i], base[j]
        out = (q0[0] + q1[0], 0, q0[1] + q1[1])
        gap = i % 8 in (0, 1)
        a = tau * i / n
        eave = 15.5 + 1.2 * cos(2 * a)
        eave1 = 15.5 + 1.2 * cos(2 * (a + tau / n))

        def wall(t0, t1, y0, y1, k0, k1, d, color, glow=False):
            pts = []
            for t, y, kk in ((t0, y0, k0), (t1, y0, k0), (t1, y1, k1), (t0, y1, k1)):
                m = tuple(u + (v - u) * t for u, v in zip(q0, q1))
                m = scale(m, kk, d)
                pts.append((m[0], y, m[1]))
            k.face(pts, color, out, glow)
        if gap:
            wall(0, 1, 0, eave, .955, .955, 0, ['3f6074', '3f6074', '8fb4c4', '8fb4c4'], True)
            for t in (0, .33, .66):
                wall(t, t + .05, 0, eave, .955, .955, .12, 'cdd5d7')
            for y in (3.4, 6.8, 10.2, 13):
                wall(0, 1, y, y + .18, .955, .955, .1, STEEL)
        else:
            # Entrance storey under the mass, then stacked cladding courses.
            wall(0, 1, 0, 4.2, .965, .965, 0, ['37505f', '37505f', '6f8f9e', '6f8f9e'], i % 3 == 0)
            for t in (0, .5):
                wall(t, t + .04, 0, 4.2, .965, .965, .12, STEEL)
            wall(0, 1, 0, .7, .965, .965, .14, '6d6f6e')
            u0, u1 = scale(q0, .965), scale(q1, .965)
            v0, v1 = scale(q0, 1), scale(q1, 1)
            k.face([(u0[0], 4.2, u0[1]), (u1[0], 4.2, u1[1]), (v1[0], 4.2, v1[1]), (v0[0], 4.2, v0[1])], '9da5a8', (0, -1, 0))
            for r in range(6):
                y0, y1 = 4.2 + (eave - 4.2) * r / 6, 4.2 + (eave - 4.2) * (r + 1) / 6
                c = tint(WHITE[(i * 5 + r * 3) % 4], .9 + .025 * r)
                wall(0, .985, y0 + .05, y1, 1 + .004 * r, 1 + .004 * (r + 1), 0, c)
                wall(0, 1, y0, y0 + .05, 1 + .004 * r, 1 + .004 * r, -.02, '8e989c')
            if i % 8 in (3, 6):
                wall(.2, .8, 8, 9.1, 1.012, 1.013, .1, ['5d7f8f', '5d7f8f', '9bb6c0', '9bb6c0'], True)
            for side in ((0, i % 8 == 2), (1, i % 8 == 7)):
                if side[1]:
                    m = q0 if side[0] == 0 else q1
                    a0, a1 = scale(m, .955), scale(m, 1.02)
                    d = (q0[0] - q1[0], 0, q0[1] - q1[1]) if side[0] == 0 else (q1[0] - q0[0], 0, q1[1] - q0[1])
                    k.face([(a0[0], 0, a0[1]), (scale(m, 1)[0], 4.2, scale(m, 1)[1]), (a1[0], eave, a1[1]), (a0[0], eave, a0[1])], 'b9c1c4', d)
        # Broad eave and long curved roof with seams and light strips.
        e0, e1 = scale(q0, 1.05), scale(q1, 1.05)
        k.beam((e0[0], eave + .3, e0[1]), (e1[0], eave1 + .3, e1[1]), .5, .7, 'f2f4f3', ends=False)
        w0, w1 = scale(q0, .95), scale(q1, .95)
        k.face([(w0[0], eave, w0[1]), (w1[0], eave1, w1[1]), (e1[0], eave1, e1[1]), (e0[0], eave, e0[1])], 'b4bcbf', (0, -1, 0))
        prev = (e0, e1, eave + .6, eave1 + .6)
        for r, (kf, y, c) in enumerate(((.88, 19.4, 'bcc6ca'), (.68, 22.6, 'c6cfd2'), (.45, 24.7, 'd0d7d9'), (.2, 25.8, 'd8dddf'), (0, 26.1, 'dde1e2'))):
            a0, a1 = scale(q0, kf), scale(q1, kf)
            c = tint(c, 1.02 if i % 2 else .94)
            pts = [(prev[0][0], prev[2], prev[0][1]), (prev[1][0], prev[3], prev[1][1]), (a1[0], y, a1[1]), (a0[0], y, a0[1])]
            k.face(pts if kf else pts[:3], c, (0, 1, 0))
            if i % 4 == 0 and r < 3:
                k.beam((prev[0][0], prev[2] + .12, prev[0][1]), (a0[0], y + .12, a0[1]), .34, .3, 'eceff0', ends=False)
            prev = (a0, a1, y, y)
    for i in range(9):
        z = -56 + i * 14
        k.box(-5, 5, 24.4 if abs(z) > 45 else 25.1, 26.5, z - 1.1, z + 1.1, '9fb2ba', 'b')
    # West entrance toward the arena.
    with k.at(-hx * .965, 8, -pi / 2):
        k.box(-12, 12, 4.4, 5, -1, 8, 'eef1f1', '', top='cdd3d5')
        for x in (-11, -3.7, 3.7, 11):
            k.lathe([(.3, 0), (.24, 4.4)], 'dfe4e5', 10, x, 7)
        for i in range(8):
            x = -10 + i * 2.5
            k.face([(x + .1, .1, .3), (x + 2.4, .1, .3), (x + 2.4, 3.3, .3), (x + .1, 3.3, .3)], ['7f8f93', '7f8f93', 'b9c9c9', 'b9c9c9'], glow=True)
            k.box(x - .06, x + .06, 0, 4.4, .2, .45, STEEL, 'nb')
        for i in range(6):
            k.box(-9.2 + i * 3.4, -8 + i * 3.4, 4.33, 4.4, 3.8, 4.1, 'f4f1e4', 't', glow=True)
        k.box(-12, 12, 5, 5.3, 7.5, 7.8, 'dfe4e5', 'b')
        letters(k, '강릉 스피드스케이트장', 0, 5.35, 7.75, 1.45, '2a6c98', True, .12, 1.08)
        k.box(-13, 13, -12, .02, 1, 12, 'b1aca0', 'bn', foot='7d776c')
        k.steps(-12, 12, 12, 16, -2.4, .02, 14, 'bcb7ab', -12)
        trees_and_posts(k, [(-12, 10.5), (12, 10.5)], .02)


if __name__ == '__main__':
    kit = Kit('Gangneung ice halls', (.44, .52, .56), .5, .08, 31)
    with kit.at(-134.4, -20, atan2(.4, .917)):
        arena(kit)
    with kit.at(128, 10, .37, 19):
        oval(kit)
    kit.save('gangneung-ice-arena')
