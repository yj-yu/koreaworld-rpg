"""Gangneung Jungang Market: two storey market hall under purple canopies with a basket sign.

python3 scripts/blender/gen_hero_gangneung_jungang_market.py
node scripts/regional-landmarks/gangwon/finish.mjs gangneung-jungang-market

+Z faces the main street. Plan and roof follow a satellite picture, the gate a photograph.
Heights, shop order and the other sides are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, mix, tint  # noqa: E402

W, Z0, Z1 = 30, -17.5, 17.5
TILE, STONE, DARK, STEEL = 'c3c9cb', 'a3a4a2', '3c4144', '87929a'
PURPLE, LILAC, PIPE = '7d5aa8', 'd3c4da', 'e4e4e2'
AWN = ['2f7460', 'b5483a', '2f6390', 'c98a2e', '7a4a78', '4c7a3c']
SHOPS = ['건어물', '수산', '김치', '나물', '반찬', '분식', '정육', '그릇', '젓갈', '의류']


def crate(k, x, z, y, w, d, goods, glow=False):
    k.box(x - w / 2, x + w / 2, y, y + .2, z - d / 2, z + d / 2, 'a98a5c', 'b')
    for i in range(3):
        for j in range(1):
            c = goods[(i + j) % len(goods)]
            a, b = x - w / 2 + .05 + i * (w - .1) / 3, z - d / 2 + .05
            u, v = (w - .1) / 3 - .02, d - .12
            k.face([(a, y + .2, b + v), (a + u, y + .2, b + v), (a + u / 2, y + .34, b + v / 2)], c)
            k.face([(a + u, y + .2, b + v), (a + u, y + .2, b), (a + u / 2, y + .34, b + v / 2)], tint(c, .85))
            k.face([(a + u, y + .2, b), (a, y + .2, b), (a + u / 2, y + .34, b + v / 2)], tint(c, .8))
            k.face([(a, y + .2, b), (a, y + .2, b + v), (a + u / 2, y + .34, b + v / 2)], tint(c, 1.1))


GOODS = [['c8472f', 'd96a35'], ['e0a83a', 'd8c04a'], ['5f8f3c', '7fa84a'], ['9fb0b6', 'c6cfd1'], ['8a5a3a', 'b0835a'], ['d8cdb8', 'efe6d2']]


def shopfront(k, x, w, i, stall=True):
    """One bay in the local frame, wall plane at z = 0."""
    k.box(x - w / 2, x - w / 2 + .3, 0, 3.9, 0, .28, STONE, 'nb', vary=.04)
    k.box(x - w / 2 + .3, x + w / 2, 2.95, 3.6, 0, .22, ['e9e6e2', 'e08a2e', 'dfe5e6', 'c94f46', 'efe9d8', '3f7f62'][i % 6], 'n')
    # Recess with shelves and a lit back wall.
    a, b = x - w / 2 + .35, x + w / 2 - .05
    k.face([(a, .1, .02), (b, .1, .02), (b, 2.95, .02), (a, 2.95, .02)], ['6b5a44', '6b5a44', 'c8b187', 'c8b187'], glow=True)
    for q in (.33, .66):
        k.box(a + (b - a) * q - .03, a + (b - a) * q + .03, .1, 2.95, .02, .1, '6f777b', 'nb')
    for y in (1.1, 1.75):
        k.box(a, b, y, y + .05, .02, .3, '8d7354', 'nbwe')
        for j in range(4):
            u = a + .2 + j * (b - a - .3) / 4
            c = GOODS[(i + j) % 6][j % 2]
            k.box(u, u + (b - a) / 7, y + .05, y + .3 + .1 * (j % 2), .05, .25, c, 'nbtwe')
    if not stall:
        return
    for j in range(3):
        u = x - w / 2 + .85 + j * (w - 1.2) / 3
        k.box(u - .5, u + .5, 0, .55 + .12 * (j % 2), .5, 1.25, ['7b8a90', '9a7b52', '5b7f94'][(i + j) % 3], 'b')
        crate(k, u, .88, .55 + .12 * (j % 2), 1.0, .72, GOODS[(i * 2 + j) % 6])


def window(k, x, y, w, h, lit):
    k.box(x - w / 2 - .1, x + w / 2 + .1, y - .1, y + h + .1, 0, .09, 'e6e3da', 'nbtwe')
    for j in range(3):
        a, b = x - w / 2 + j * w / 3 + .03, x - w / 2 + (j + 1) * w / 3 - .03
        c = ['4a6270', '4a6270', '86a0a8', '86a0a8'] if not lit else ['8f8a74', '8f8a74', 'cdbf96', 'cdbf96']
        k.face([(a, y, .11), (b, y, .11), (b, y + h, .11), (a, y + h, .11)], c, glow=lit)
    k.box(x - w / 2 - .2, x + w / 2 + .2, y - .2, y - .1, 0, .22, 'b9b0a0', 'nwe')


def canopy(k, length, gap=None):
    """Curved purple sheet on white pipes along one side, in the frame of that wall."""
    n = round(length / 3.2)
    p = length / n

    def arc(t):
        return 3.75 + 1.55 * sin(pi / 2 * (1 - t)), .1 + 3.6 * t ** .9
    for i in range(n):
        a, b = -length / 2 + i * p, -length / 2 + (i + 1) * p
        for j in range(3):
            (y0, z0), (y1, z1) = arc(j / 3), arc((j + 1) / 3)
            c = tint(PURPLE, 1.12 - .05 * j + .05 * (i % 2))
            k.face([(a, y1, z1), (b, y1, z1), (b, y0, z0), (a, y0, z0)], c, (0, 1, .3))
            if i % 2 == 0:
                k.beam((a, y0 + .04, z0), (a, y1 + .04, z1), .12, .14, PIPE, ends=False)
        if i % 2 == 0 and not (gap and gap[0] < a < gap[1]):
            k.box(a - .1, a + .1, -.5, 3.3, 3.4, 3.6, PIPE, 'bt')
        if i % 2:
            k.box((a + b) / 2 - .6, (a + b) / 2 + .6, 3.05, 3.12, 1.8, 1.95, 'fff0cf', 't', glow=True)
    k.box(-length / 2, length / 2, 5.25, 5.45, .05, .25, PIPE, 'n')
    k.box(-length / 2, length / 2, 3.1, 3.8, 3.55, 3.68, LILAC, '')


def hall(k):
    k.box(-W - 3.6, W + 3.6, -3, .06, Z0 - 3.6, Z1 + 3.6, '9d9a94', 'b')
    k.box(-W, W, .06, 9.2, Z0, Z1, TILE, 'bt', foot='a9adae')
    sides = [(0, 0, Z1, 2 * W, 13), (pi / 2, W, 0, Z1 - Z0, 7), (-pi / 2, -W, 0, Z1 - Z0, 7), (pi, 0, Z0, 2 * W, 13)]
    for s, (yaw, ox, oz, length, bays) in enumerate(sides):
        with k.at(ox, oz, yaw):
            bw = length / bays
            for i in range(bays):
                x = -length / 2 + (i + .5) * bw
                if not ((s in (0, 3) and i == 6) or (s in (1, 2) and i == 3)):
                    shopfront(k, x, bw, i + s * 3, s == 0 or i % 2 == 0)
                    if s == 0 and i % 2 == 0 or s in (1, 2) and i in (1, 5):
                        letters(k, SHOPS[(i // 2 + s * 3) % 10], x + .1, 3.06, .24, .42, '4a3040', False, .1)
                if not (s == 0 and 5 <= i <= 7):
                    window(k, x, 5.9, bw * .62, 1.5, (i * 3 + s) % 5 < 2)
                k.box(x - bw / 2 - .17, x - bw / 2 + .17, 5.4, 9.2, 0, .2, tint(TILE, .92), 'nb')
                if (i + s) % 3 == 0:
                    k.box(x + .5, x + 1.35, 7.7, 8.3, .1, .5, 'dadcd8', 'n')
            for y in (7.6, 8.7):
                k.box(-length / 2, length / 2, y, y + .06, 0, .05, tint(TILE, .8), 'nb')
            k.box(-length / 2 - .25, length / 2 + .25, 9.2, 10.1, -.35, .25, 'b7bcbd', '')
            canopy(k, length + (7.2 if s in (0, 3) else 0), (-4, 4))
    k.face([(-W, 9.5, Z1), (W, 9.5, Z1), (W, 9.5, Z0), (-W, 9.5, Z0)], '86ab91', (0, 1, 0))


def gate(k):
    """Main gate: gabled block over the canopy with a woven basket sign full of produce."""
    with k.at(0, Z1, 0):
        k.face([(-2.2, .1, .03), (2.2, .1, .03), (2.2, 3.6, .03), (-2.2, 3.6, .03)], ['4b463d', '4b463d', '9a8a68', '9a8a68'], glow=True)
        for x in (-2.3, -.8, .8, 2.2):
            k.box(x - .06, x + .06, .06, 3.6, .02, .2, 'c9ced0', 'nb')
        # Bevelled white block with a louvre.
        k.prism([(-4.6, -2.5), (4.6, -2.5), (4.6, 1.2), (-4.6, 1.2)], 5.2, 7.6, 'dfe2e2', top='')
        plan = [(-4.6, 7.6), (4.6, 7.6), (4.6, 9.4), (3.2, 10.9), (-3.2, 10.9), (-4.6, 9.4)]
        k.face([(x, y, 1.2) for x, y in plan], 'e3e6e6', (0, 0, 1))
        k.face([(x, y, -2.5) for x, y in plan], 'c9cecf', (0, 0, -1))
        for (ax, ay), (bx, by) in zip(plan[1:], plan[2:] + plan[:1]):
            k.face([(ax, ay, 1.2), (bx, by, 1.2), (bx, by, -2.5), (ax, ay, -2.5)], 'd2d7d8', (by - ay, ax - bx, 0))
        k.box(-4.8, 4.8, 7.5, 7.7, -2.6, 1.35, 'b98f6a', '')
        k.box(-3.6, 3.6, 5.7, 7.1, 1.2, 1.26, 'f1f2f0', 'nb')
        for i in range(6):
            k.box(-3.3, 3.3, 5.85 + i * .19, 5.95 + i * .19, 1.26, 1.32, '4a4f50', 'nb')
        # Basket: tapered bowl with rounded base, brown binding and an open weave.
        z = 1.5
        half = 3.75
        def bowl(g, n=10):
            pts = [(-half - g, 13.1 + g * .6), (half + g, 13.1 + g * .6)]
            for i in range(n + 1):
                a = pi * i / n
                c, s = cos(a), sin(a)
                pts.append(((half - .25 + g) * abs(c) ** .55 * (1 if c > 0 else -1), 11.2 - (2.9 + g) * s ** .8))
            return pts
        rim = bowl(.22)
        k.face([(x, y, z) for x, y in rim], '6e4a3e', (0, 0, 1))
        k.face([(x, y, z - .3) for x, y in rim], '5b3c33', (0, 0, -1))
        for (ax, ay), (bx, by) in zip(rim, rim[1:] + rim[:1]):
            k.face([(ax, ay, z), (bx, by, z), (bx, by, z - .3), (ax, ay, z - .3)], '6e4a3e', (ax + bx, ay + by - 22, 0))
        k.face([(x, y, z + .03) for x, y in bowl(0)], 'eebf3a', (0, 0, 1), True)
        for r in range(11):
            y = 8.75 + r * .4
            w = half - .3 if y > 11.2 else (half - .35) * max(0, 1 - ((11.2 - y) / 2.9) ** 2.2) ** .45
            m = int(w / .42)
            for i in range(-m, m + 1):
                if 10.1 < y < 12.1 and abs(i) < 7:
                    continue
                k.face([(i * .4 - .1, y - .1, z + .05), (i * .4 + .1, y - .1, z + .05), (i * .4 + .1, y + .1, z + .05), (i * .4 - .1, y + .1, z + .05)], '7a5a22', (0, 0, 1))
        letters(k, '중앙시장', 0, 10.35, z + .09, 1.35, 'c33a5e', True, .17, 1.05)
        # Handle.
        for i in range(12):
            a, b = pi * i / 12, pi * (i + 1) / 12
            k.beam((-1.95 * cos(a), 12.6 + 2.9 * sin(a) ** .8, z + .2), (-1.95 * cos(b), 12.6 + 2.9 * sin(b) ** .8, z + .2), .22, .36, '7b5346', ends=False)
        # Cabbage, carrot, radish, greens and a silver fish as flat cut-outs.
        def cut(pts, c, d):
            k.face([(x, y, z - d) for x, y in pts], c, (0, 0, 1))
            k.face([(x, y, z - d - .1) for x, y in pts], tint(c, .8), (0, 0, -1))
        def blob(x, y, a, b, n=12):
            return [(x + a * cos(2 * pi * i / n), y + b * sin(2 * pi * i / n)) for i in range(n)]
        cut(blob(-2.7, 13.4, 1.1, 1.2), '69b04a', .05)
        for i in range(4):
            k.beam((-2.7, 13.1, z - .02), (-3.4 + i * .5, 14.2, z - .02), .05, .02, 'c8e3a4', ends=False)
        cut([(-1.5, 13), (-.2, 13), (.05, 14.2), (-.2, 14.85), (-.7, 14.9), (-1.2, 14.3)], 'ef8a45', .08)
        cut(blob(.6, 13.2, .85, 1.0), 'd64468', .11)
        cut([(1.6, 13), (2.3, 13), (3.0, 14.4), (2.7, 15.2), (2.2, 15.7), (1.7, 15.2), (1.3, 14.4)], '4f9a49', .05)
        cut([(2.2, 13), (3.5, 13), (3.85, 14.2), (3.8, 14.8), (3.2, 14.5), (2.6, 13.8)], 'dfe6ea', .02)
        k.box(3.5, 3.62, 14.35, 14.47, z - .01, z + .02, '23282b', 'nb')
        # Gate boards on the canopy fascia.
        k.box(-5.4, 4.2, 3.05, 3.95, 3.68, 3.76, 'e9e2ef', 'n')
        letters(k, '강릉중앙시장', -1.6, 3.2, 3.78, .58, '3b4a78', False, .12)
        k.box(2.3, 3.9, 2.55, 4.35, 3.76, 3.84, '2a63a8', 'n')
        three(k, 3.1, 2.75, 3.86)
        # Basement fish market arch beside the gate.
        k.box(5, 5.3, 0, 2.2, 3.3, 3.6, 'e0b23a', 'b')
        k.box(9.7, 10, 0, 2.2, 3.3, 3.6, 'e0b23a', 'b')
        n = 10
        for i in range(n):
            a, b = pi * i / n, pi * (i + 1) / n
            P = [(7.5 - r * cos(t), 2.05 + (.95 if r > 2 else .55) * sin(t)) for t, r in ((a, 2.5), (b, 2.5), (b, 2.1), (a, 2.1))]
            k.face([(x, y, 3.62) for x, y in P], 'e5b52f', (0, 0, 1))
        k.box(5.6, 9.4, 2.2, 2.85, 3.5, 3.6, 'e5b52f', 'b')
        letters(k, '지하어시장', 7.5, 2.26, 3.64, .52, '2a2622', False, .13)


def three(k, x, y, z):
    pts = [(-.4, 1.3), (.1, 1.45), (.4, 1.15), (.05, .78), (.45, .4), (.1, 0), (-.4, .15)]
    for a, b in zip(pts, pts[1:]):
        k.beam((x + a[0], y + a[1], z), (x + b[0], y + b[1], z), .06, .26, 'f4f6f7')


def roof(k):
    """Green deck with two white barrel vaults, a ribbed green shed and small plant."""
    for cx in (17.7, -1.9):
        n, r, h, za, zb = 10, 6.9, 5.4, -14, 8.2
        for i in range(n):
            a, b = pi * i / n, pi * (i + 1) / n
            p, q = (cx - r * cos(a), 9.5 + h * sin(a)), (cx - r * cos(b), 9.5 + h * sin(b))
            o = (-cos((a + b) / 2), sin((a + b) / 2), 0)
            for j in range(2):
                z0, z1 = za + (zb - za) * j / 2, za + (zb - za) * (j + 1) / 2
                k.face([(*p, z0), (*p, z1), (*q, z1), (*q, z0)], ['e6e5e0', 'dedfdc'][j % 2], o)
            for z, s, c in ((zb, 1, 'aab4b2'), (za, -1, 'b9c0be')):
                k.face([(p[0], 9.5, z), (q[0], 9.5, z), (*q, z), (*p, z)], c, (0, 0, s))
        for z in (za, zb):
            for i in range(n):
                a, b = pi * i / n, pi * (i + 1) / n
                k.beam((cx - r * cos(a), 9.5 + h * sin(a), z), (cx - r * cos(b), 9.5 + h * sin(b), z), .2, .2, 'c7ccca', ends=False)
        k.box(cx - 1.6, cx + 1.6, 9.5, 12, zb, zb + .06, '5a6a6d', 'nb')
    k.box(-26, -11.5, 9.5, 11.6, -8.5, 13, 'a9bfb0', 'b', top='6f9c80')
    for i in range(14):
        k.box(-25.6 + i * 1.02, -25.45 + i * 1.02, 11.6, 11.72, -8.5, 13, '5d8a6e', 'bns')
    k.box(6, 9.6, 9.5, 12, -9, 0, '4f74b0', 'b', top='4a6eb2')
    k.box(26, 28.5, 9.5, 11.2, -13, -4, '7c5a48', 'b')
    k.box(-28, -23, 9.5, 12.6, -16, -11.5, 'cfd3d2', 'b', top='9fb8a6')
    for i in range(6):
        k.box(-9 + i * 5.6, -7.8 + i * 5.6, 9.5, 10.5, 13.4, 14.4, 'cdd2d2', 'b')
    for i in range(5):
        k.box(-8 + i * 7, -6.8 + i * 7, 9.5, 10.5, -16.6, -15.6, 'cdd2d2', 'b')


if __name__ == '__main__':
    kit = Kit('Gangneung Jungang Market', (.95, .74, .46), .68, .03, 5)
    hall(kit)
    gate(kit)
    roof(kit)
    kit.save('gangneung-jungang-market')
