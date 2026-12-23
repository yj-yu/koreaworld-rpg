"""Gangneung Jungang Market: two storey market hall, signed entrance and vaulted food arcade.

python3 scripts/blender/gen_hero_gangneung_jungang_market.py
node scripts/regional-landmarks/gangwon/finish.mjs gangneung-jungang-market

+Z faces the main street. The arcade runs along x behind the hall. The plan, 67 x 42 m,
follows the building footprint, everything above it is an estimate.
"""
from math import cos, pi, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, mix, tint  # noqa: E402

W, Z0, Z1 = 33, -13.2, 19.6
TILE, STONE, DARK, STEEL = 'cfc4b0', 'a79d8e', '3c4144', '87929a'
AWN = ['2f7460', 'b5483a', '2f6390', 'c98a2e', '7a4a78', '4c7a3c']
SHOPS = ['건어물', '수산', '김치', '나물', '반찬', '분식', '정육', '그릇', '젓갈', '의류']


def crate(k, x, z, y, w, d, goods, glow=False):
    k.box(x - w / 2, x + w / 2, y, y + .2, z - d / 2, z + d / 2, 'a98a5c', 'b')
    for i in range(3):
        for j in range(2):
            c = goods[(i + j) % len(goods)]
            a, b = x - w / 2 + .05 + i * (w - .1) / 3, z - d / 2 + .05 + j * (d - .1) / 2
            u, v = (w - .1) / 3 - .02, (d - .1) / 2 - .02
            k.face([(a, y + .2, b + v), (a + u, y + .2, b + v), (a + u / 2, y + .34, b + v / 2)], c)
            k.face([(a + u, y + .2, b + v), (a + u, y + .2, b), (a + u / 2, y + .34, b + v / 2)], tint(c, .85))
            k.face([(a + u, y + .2, b), (a, y + .2, b), (a + u / 2, y + .34, b + v / 2)], tint(c, .8))
            k.face([(a, y + .2, b), (a, y + .2, b + v), (a + u / 2, y + .34, b + v / 2)], tint(c, 1.1))


GOODS = [['c8472f', 'd96a35'], ['e0a83a', 'd8c04a'], ['5f8f3c', '7fa84a'], ['9fb0b6', 'c6cfd1'], ['8a5a3a', 'b0835a'], ['d8cdb8', 'efe6d2']]


def shopfront(k, x, w, i, stall=True):
    """One bay in the local frame, wall plane at z = 0."""
    k.box(x - w / 2, x - w / 2 + .3, 0, 3.9, 0, .28, STONE, 'nb', vary=.04)
    k.box(x - w / 2 + .3, x + w / 2, 3.0, 3.75, 0, .22, tint(AWN[i % 6], .9), 'n')
    # Recess with shelves and a lit back wall.
    a, b = x - w / 2 + .35, x + w / 2 - .05
    k.face([(a, .1, .02), (b, .1, .02), (b, 2.95, .02), (a, 2.95, .02)], ['6b5a44', '6b5a44', 'c8b187', 'c8b187'], glow=True)
    for q in (.33, .66):
        k.box(a + (b - a) * q - .03, a + (b - a) * q + .03, .1, 2.95, .02, .1, '6f777b', 'nb')
    for y in (1.1, 1.75):
        k.box(a, b, y, y + .05, .02, .3, '8d7354', 'n')
        for j in range(4):
            u = a + .2 + j * (b - a - .3) / 4
            c = GOODS[(i + j) % 6][j % 2]
            k.box(u, u + (b - a) / 7, y + .05, y + .3 + .1 * (j % 2), .05, .25, c, 'nb')
    if not stall:
        return
    # Awning with stripes and a valance.
    c, n = AWN[i % 6], 6
    for j in range(n):
        u, v = x - w / 2 + .1 + j * (w - .2) / n, x - w / 2 + .1 + (j + 1) * (w - .2) / n
        d = c if j % 2 else 'e9e4d8'
        k.face([(u, 2.45, 1.75), (v, 2.45, 1.75), (v, 3.05, .2), (u, 3.05, .2)], [d, d, tint(d, .82), tint(d, .82)], (0, 1, 0))
        k.face([(u, 2.22, 1.75), (v, 2.22, 1.75), (v, 2.45, 1.75), (u, 2.45, 1.75)], tint(d, .95))
    k.face([(x - w / 2 + .1, 2.42, 1.74), (x + w / 2 - .1, 2.42, 1.74), (x + w / 2 - .1, 3.0, .2), (x - w / 2 + .1, 3.0, .2)], tint(c, .5), (0, -1, 0))
    for j in range(3):
        u = x - w / 2 + .85 + j * (w - 1.2) / 3
        k.box(u - .5, u + .5, 0, .55 + .12 * (j % 2), .5, 1.25, ['7b8a90', '9a7b52', '5b7f94'][(i + j) % 3], 'b')
        crate(k, u, .88, .55 + .12 * (j % 2), 1.0, .72, GOODS[(i * 2 + j) % 6])


def window(k, x, y, w, h, lit):
    k.box(x - w / 2 - .1, x + w / 2 + .1, y - .1, y + h + .1, 0, .09, 'e6e3da', 'nb')
    for j in range(3):
        a, b = x - w / 2 + j * w / 3 + .03, x - w / 2 + (j + 1) * w / 3 - .03
        c = ['4a6270', '4a6270', '86a0a8', '86a0a8'] if not lit else ['8f8a74', '8f8a74', 'cdbf96', 'cdbf96']
        k.face([(a, y, .11), (b, y, .11), (b, y + h, .11), (a, y + h, .11)], c, glow=lit)
    k.box(x - w / 2 - .2, x + w / 2 + .2, y - .2, y - .1, 0, .22, 'b9b0a0', 'n')


def hall(k):
    k.box(-W, W, -3, .06, Z0, Z1, '8f877b', 'b')
    k.box(-W, W, .06, 9.6, Z0, Z1, TILE, 'bt', foot='b3a894')
    sides = [(0, 0, Z1, 2 * W, 14), (pi / 2, W, (Z0 + Z1) / 2, Z1 - Z0, 7), (-pi / 2, -W, (Z0 + Z1) / 2, Z1 - Z0, 7), (pi, 0, Z0, 2 * W, 14)]
    for s, (yaw, ox, oz, length, bays) in enumerate(sides):
        with k.at(ox, oz, yaw):
            bw = length / bays
            for i in range(bays):
                x = -length / 2 + (i + .5) * bw
                door = (s == 0 and i in (6, 7)) or (s in (1, 2) and i == 3)
                if not door:
                    shopfront(k, x, bw, i + s * 3, s != 3)
                    if s == 0 and i % 2 == 0 or s in (1, 2) and i in (1, 5):
                        letters(k, SHOPS[(i // 2 + s * 3) % 10], x + .1, 3.12, .24, .5, 'f4efdf', True, .1)
                window(k, x, 5.7, bw * .62, 1.75, (i * 3 + s) % 5 < 2)
                k.box(x - bw / 2 - .17, x - bw / 2 + .17, 3.9, 9.6, 0, .24, tint(TILE, .92), 'nb')
                if (i + s) % 3 == 0:
                    k.box(x + .5, x + 1.35, 4.45, 5.1, .1, .5, 'dadcd8', 'n')
                    k.box(x + .6, x + 1.2, 4.55, 5.0, .5, .51, '6d757a', 'nb')
            # Fascia, tile courses and coping.
            k.box(-length / 2, length / 2, 3.9, 4.25, 0, .34, STONE, 'n')
            for y in (5.1, 8.0, 8.6):
                k.box(-length / 2, length / 2, y, y + .06, 0, .05, tint(TILE, .8), 'nb')
            k.box(-length / 2 - .3, length / 2 + .3, 9.6, 10.1, -.4, .3, 'b9ad99', '')
            k.box(-length / 2 - .1, length / 2 + .1, 10.1, 10.6, -.3, .1, tint(TILE, .95), 'b')
            if s:
                k.box(-length / 2 + .4, -length / 2 + .52, .3, 9.6, .3, .42, STEEL, 'nb')
    k.face([(-W, 10.02, Z1), (W, 10.02, Z1), (W, 10.02, Z0), (-W, 10.02, Z0)], '7f8a80', (0, 1, 0))


def entrance(k):
    with k.at(0, Z1, 0):
        # Open lobby with stairs up and down behind four doors.
        k.face([(-4.5, .1, .03), (4.5, .1, .03), (4.5, 3.9, .03), (-4.5, 3.9, .03)], ['7d7058', '7d7058', 'd9c79c', 'd9c79c'], glow=True)
        for i in range(5):
            k.box(-4.5 + i * 2.2, -4.36 + i * 2.2, .06, 3.9, .02, .24, 'c9ced0', 'nb')
        k.box(-4.5, 4.5, 2.6, 2.72, .02, .22, 'c9ced0', 'n')
        for i in range(8):
            k.box(-1.9, 1.9, .06, .14 + i * .22, .04, .5 - i * .05, tint(STONE, .85 + .03 * i), 'nb')
        # Canopy on round posts with a barrel front.
        for x in (-5.4, -1.9, 1.9, 5.4):
            k.lathe([(.32, -.4), (.32, .35), (.17, .42), (.15, 3.8)], 'd7dadb', 12, x, 3.5)
        k.box(-6, 6, 3.75, 4.1, .1, 4.1, 'e5e6e2', '', top='9aa09c')
        for i in range(6):
            k.box(-5.2 + i * 1.9, -4.3 + i * 1.9, 3.7, 3.75, 1.8, 2.1, 'fff0cf', 't', glow=True)
        n = 16
        for i in range(n):
            a, b = pi * i / n, pi * (i + 1) / n
            p, q = (-6 * cos(a), 4.1 + 2.1 * sin(a)), (-6 * cos(b), 4.1 + 2.1 * sin(b))
            k.face([(p[0], 4.1, 4.02), (q[0], 4.1, 4.02), (q[0], q[1], 4.02), (p[0], p[1], 4.02)], '26506f', (0, 0, 1))
            k.face([(p[0], p[1], .1), (p[0], p[1], 4.1), (q[0], q[1], 4.1), (q[0], q[1], .1)], '5d86a0', (-cos((a + b) / 2), sin((a + b) / 2), 0))
            k.beam((p[0], p[1], 4.12), (q[0], q[1], 4.12), .16, .2, 'eef0ee', ends=False)
        letters(k, '중앙시장', 0, 4.28, 4.05, 1.25, 'f7e9c6', True, .11)
        # High sign on the parapet, seen from down the street.
        k.box(-9.6, 9.6, 8.7, 12.4, .3, .62, 'eceae2', '', foot='dedbd0')
        k.box(-9.6, 9.6, 8.7, 8.95, .62, .66, '2f7460', 'nb')
        k.box(-9.6, 9.6, 12.15, 12.4, .62, .66, '2f7460', 'nb')
        letters(k, '강릉중앙시장', 0, 9.35, .68, 2.45, '1f5a80', True, .11)
        for x in (-7.5, -2.5, 2.5, 7.5):
            k.beam((x, 10.6, -2.4), (x, 12.1, .3), .1, .12, STEEL)
            k.beam((x, 12.55, .5), (x, 12.75, 1.5), .06, .06, STEEL)
            k.box(x - .3, x + .3, 12.62, 12.76, 1.4, 1.7, STEEL, '')


def arcade(k):
    """Translucent vault on steel arches, 7.4 m wide, open at both ends."""
    za, zb = -20.6, Z0 - .25
    zm, half, n, m = (za + zb) / 2, (zb - za) / 2, 14, 10
    k.box(-W, W, -3, .05, za - .3, Z0, '9a9388', 'b')
    for i in range(33):
        for j in range(3):
            z = za + .4 + j * 2.2
            k.face([(-W + 2 * i + .02, .06, z + 2.17), (-W + 2 * i + 1.98, .06, z + 2.17), (-W + 2 * i + 1.98, .06, z), (-W + 2 * i + .02, .06, z)],
                   ['a89f92', 'b3aa9d', '9b9286', '8f7f72'][(i * 2 + j * 3) % 4], (0, 1, 0), vary=.04)

    def arc(t):
        return zm - half * cos(pi * t), 5.2 + 2.3 * sin(pi * t)
    for i in range(n):
        a, b = -W + 2 * W * i / n, -W + 2 * W * (i + 1) / n
        for j in range(m):
            (z, y), (u, v) = arc(j / m), arc((j + 1) / m)
            o = (0, sin(pi * (j + .5) / m), -cos(pi * (j + .5) / m))
            c = ['bcd0d6', 'c8dade'][(i + j) % 2] if j not in (0, 9) else '7f9aa6'
            k.face([(a, y, z), (b, y, z), (b, v, u), (a, v, u)], c, o)
            k.face([(a, y - .04, z), (b, y - .04, z), (b, v - .04, u), (a, v - .04, u)], tint(c, .92), [-e for e in o])
    for i in range(n + 1):
        x = -W + .08 + (2 * W - .16) * i / n
        for j in range(m):
            (z, y), (u, v) = arc(j / m), arc((j + 1) / m)
            k.beam((x, y - .12, z), (x, v - .12, u), .12, .18, 'e3e6e4', ends=False)
        k.box(x - .1, x + .1, .05, 5.2, za, za + .2, 'dfe2e0', 'bt')
        k.box(x - .04, x + .04, 5.1, 5.18, za, zb, 'c9cecc', '')
        if i < n:
            q = x + 2.35
            k.box(q - .7, q + .7, 4.78, 4.84, zm - .1, zm + .1, 'fff0cf', '', glow=True)
            for s in (-.6, .6):
                k.box(q + s - .015, q + s + .015, 4.84, 7.2, zm - .015, zm + .015, '6c7478', 'bt')
            # Hanging name boards, alternating colours.
            if i % 3 == 1:
                k.box(x + .1, x + .16, 3.7, 4.5, zm - 1.2, zm + 1.2, AWN[i % 6], '')
    # Food stalls along the outer edge, open to the lane.
    for i in range(n):
        x = -W + 2 * W * (i + .5) / n
        if i in (0, 6, 13):
            continue
        with k.at(x, za + .25, 0):
            c = AWN[(i * 5 + 1) % 6]
            k.box(-1.9, 1.9, .05, .95, .5, 1.3, ['b9bec0', 'a88762', '6f8f9b'][i % 3], 'b', foot='7e7a72')
            k.box(-2, 2, .95, 1.02, .4, 1.4, 'd9dcda', '')
            for j in range(3):
                crate(k, -1.2 + j * 1.2, .9, 1.02, .95, .6, GOODS[(i + j) % 6])
            k.box(-2, 2, .05, 3, .02, .08, '8a7357', 'b')
            k.face([(-1.8, 1.2, .1), (1.8, 1.2, .1), (1.8, 2.8, .1), (-1.8, 2.8, .1)], ['8c7552', '8c7552', 'd8c193', 'd8c193'], glow=True)
            k.box(-2, 2, 2.75, 3.3, 1.3, 1.42, c, '')
            k.box(-1.5, 1.5, 2.92, 3.12, 1.42, 1.44, 'f3ead2', 'nb', glow=True)
            k.face([(-2, 3.3, 1.42), (2, 3.3, 1.42), (2, 3.42, .02), (-2, 3.42, .02)], tint(c, .9), (0, 1, 0))
    # Portals at both ends.
    for s in (1, -1):
        with k.at(s * W, zm, s * pi / 2):
            for x in (-3.55, 3.55):
                k.box(x - .3, x + .3, -1, 5.3, .05, .55, '2f6390', 'b', foot='26506f')
                k.box(x - .38, x + .38, -1, .7, 0, .62, STONE, 'b')
            for j in range(m):
                p, q = (-3.85 * cos(pi * j / m), 5.2 + 2.6 * sin(pi * j / m)), (-3.85 * cos(pi * (j + 1) / m), 5.2 + 2.6 * sin(pi * (j + 1) / m))
                k.beam((p[0], p[1], .3), (q[0], q[1], .3), .5, .3, 'eef0ee', ends=False)
                k.face([(p[0], 5.2, .2), (q[0], 5.2, .2), (q[0], q[1], .2), (p[0], p[1], .2)], '2f6390', (0, 0, 1))
                k.face([(p[0], 5.2, .1), (q[0], 5.2, .1), (q[0], q[1], .1), (p[0], p[1], .1)], '26506f', (0, 0, -1))
            k.box(-3.85, 3.85, 4.7, 5.25, .1, .56, 'eef0ee', '')
            letters(k, '중앙시장', 0, 5.45, .24, 1.3, 'f7e9c6', True, .11)


def roof(k):
    y = 10.02
    k.box(-28, -20, y, y + 3.2, 2, 9, 'c2b8a5', 'b', top='7f8a80')
    k.box(-28.2, -19.8, y + 3.2, y + 3.4, 1.8, 9.2, 'a89d8a', '')
    k.box(-24.6, -23.4, y, y + 2.1, 9, 9.06, '5c6b70', 'nb')
    k.box(16, 22, y, y + 2.8, -6, 1, 'c2b8a5', 'b', top='7f8a80')
    for x, z in ((-12, -4), (-9, -4), (9, 8)):
        k.lathe([(1.15, y + .4), (1.2, y + 1.2), (1.15, y + 2.1), (.4, y + 2.5), (0, y + 2.55)], ['d8c24a', '4f82a8', 'd8c24a'][(x + 12) % 3], 14, x, z)
        k.box(x - 1, x + 1, y, y + .4, z - 1, z + 1, STONE, 'b')
    for i in range(7):
        x = -16 + i * 4.6
        k.box(x, x + 1.5, y + .15, y + 1.5, 13, 13.8, 'd7dad7', '')
        k.lathe([(.45, y + 1.52), (0, y + 1.53)], '59626a', 10, x + .75, 13.4)
        k.box(x + .1, x + 1.4, y + .3, y + 1.35, 13.8, 13.82, '8a9296', 'nb')
    for i in range(5):
        x = -6 + i * 4
        k.box(x, x + .5, y, y + .9, -9, -8.5, STEEL, 'b')
        k.lathe([(.4, y + .9), (.45, y + 1.1), (.3, y + 1.35), (0, y + 1.45)], 'b4bcbf', 10, x + .25, -8.75)
    k.box(-18, 16, y + .1, y + .4, -1.2, -.8, 'aab2b5', 'b')


if __name__ == '__main__':
    kit = Kit('Jungang Market', (.74, .58, .36), .8, 0, 13)
    hall(kit)
    entrance(kit)
    arcade(kit)
    roof(kit)
    kit.save('gangneung-jungang-market')
