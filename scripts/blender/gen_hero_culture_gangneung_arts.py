"""Gangneung Arts Center: teal glass theatre box, tall stone stage tower and the older tiled-roof hall.

python3 scripts/blender/gen_hero_culture_gangneung_arts.py
node scripts/regional-landmarks/gangwon/finish.mjs culture-gangneung-arts

+Z faces the plaza (east by north), +X is north. The plan follows a satellite picture,
the fronts follow a photograph. Heights come from shadows and are estimates.
"""
from math import pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, tint  # noqa: E402

GLASS = ['5f97a0', '6fa7ae', '548a96', '7db3b7', '659da3']
STONE = ['b7bbbd', 'b0b4b7', 'bfc2c3', 'b3b7ba']
NAVY, STEEL, FRAME = '2b3547', '7f8b92', 'b8cfd1'

BX0, BX1, BZ0, BZ1, BH = -8.4, 28.6, -7.2, 30.4, 20
CANOPY = 5


def glass_wall(k, length, floor, height, cols, rows, frit):
    """Curtain wall on z = 0, x from -length/2, with a fritted middle zone."""
    w, h = length / cols, (height - floor) / rows
    for r in range(rows):
        for i in range(cols):
            x, y = -length / 2 + i * w, floor + r * h
            c = GLASS[(i * 3 + r * 5 + i * r) % 5]
            inner = frit and 1 <= r <= 5 and 2 <= i < cols - 2
            lo, hi = tint(c, .86 + .035 * r), tint(c, .94 + .04 * r)
            if inner:
                lo, hi = tint(lo, .9), tint(hi, .9)
            k.face([(x, y, 0), (x + w, y, 0), (x + w, y + h, 0), (x, y + h, 0)], [lo, tint(lo, 1.06), hi, tint(hi, .96)],
                   glow=(i * 7 + r * 11) % 5 < 2)
            if inner and (i + r) % 2:
                for j in range(2):
                    v = y + h * (.3 + .4 * j)
                    k.face([(x + .1, v, .02), (x + w - .1, v, .02), (x + w - .1, v + .12, .02), (x + .1, v + .12, .02)], '87b0b1')
    for i in range(cols + 1):
        x = -length / 2 + i * w
        k.box(x - .035, x + .035, floor, height, 0, .12, FRAME, 'nbt')
    for r in range(rows + 1):
        y = floor + r * h
        k.box(-length / 2, length / 2, y - .035, y + .035, 0, .09, FRAME, 'nwe')


def ground_floor(k, length, doors=False):
    """Set-back glazed ground floor below the canopy."""
    k.face([(-length / 2, .1, 0), (length / 2, .1, 0), (length / 2, CANOPY - .7, 0), (-length / 2, CANOPY - .7, 0)],
           ['62705f', '62705f', 'bdb28d', 'bdb28d'], glow=True)
    n = round(length / 1.9)
    for i in range(n + 1):
        x = -length / 2 + i * length / n
        k.box(x - .05, x + .05, .1, CANOPY - .7, 0, .16, 'c6cfcd', 'nbt')
    k.box(-length / 2, length / 2, 3, 3.12, 0, .14, 'c6cfcd', 'nwe')
    k.box(-length / 2, length / 2, 0, .25, 0, .18, '4e5456', 'nwe')
    if doors:
        k.box(5.4, 14.6, .1, 3.9, .16, 1.6, 'cfd7d6', 'bns')
        for i in range(6):
            x = 5.6 + i * 1.5
            k.face([(x, .1, 1.62), (x + 1.35, .1, 1.62), (x + 1.35, 2.9, 1.62), (x, 2.9, 1.62)], ['3c5054', '3c5054', '7d9390', '7d9390'])
            k.face([(x, 3, 1.62), (x + 1.35, 3, 1.62), (x + 1.35, 3.8, 1.62), (x, 3.8, 1.62)], '9aaca8', glow=True)
            k.box(x + .62, x + .7, .1, 2.9, 1.62, 1.68, 'd9dfdd', 'nb')


def glass_box(k):
    cx, cz, lx, lz = (BX0 + BX1) / 2, (BZ0 + BZ1) / 2, BX1 - BX0, BZ1 - BZ0
    k.box(BX0 - 1, BX1 + 1, -9, 0, BZ0, BZ1 + 1, '8d8c86', 'b', foot='6b6962')
    # East front and south side are glass, the north side turns to stone half way.
    for x, z, yaw, length, frit in ((cx, BZ1, 0, lx, True), (BX0, cz, -pi / 2, lz, True)):
        with k.at(x, z, yaw):
            glass_wall(k, length, CANOPY, BH, 20, 8, frit)
        with k.at(x, z, yaw):
            with k.at(0, -.9):
                ground_floor(k, length - 1.8, yaw != 0)
    with k.at(BX1, BZ1 - 9, pi / 2):
        glass_wall(k, 18, 0, BH, 9, 10, False)
    stone(k, BX1, BZ0, BZ1 - 18, 'n', 0, BH + 2.6)
    # Navy canopy round the south-east corner.
    for a, b, c, d in ((BX0 - 2.4, BX1 + .3, BZ1 - .9, BZ1 + 2.6), (BX0 - 2.4, BX0 + .9, BZ0 + 8, BZ1 - .9)):
        k.box(a, b, CANOPY - .75, CANOPY + .35, c, d, NAVY, '', top='46505f')
    for i in range(9):
        k.box(BX0 + 2 + i * 4, BX0 + 2.5 + i * 4, CANOPY - .8, CANOPY - .75, BZ1 + 1, BZ1 + 1.5, 'fff0cf', 't', glow=True)
    with k.at(BX0 - 2.42, cz, -pi / 2):
        letters(k, '강릉아트센터', 9.6, CANOPY - .42, 0, .62, 'e9ecec', True, .12)
    # Roof with parapets, two set-back planes and a sunken plant yard.
    k.face([(BX0, BH - .3, BZ1), (BX1, BH - .3, BZ1), (BX1, BH - .3, BZ0), (BX0, BH - .3, BZ0)], 'b4a68f', (0, 1, 0))
    for a, b, c, d in ((BX0, BX1, BZ1 - .35, BZ1), (BX0, BX0 + .35, BZ0, BZ1), (BX1 - .35, BX1, BZ0, BZ1)):
        k.box(a, b, BH - .3, BH + .25, c, d, 'd5dcda')
    k.box(BX0 + 3.2, BX1 - 9.5, BH - .3, BH + 2.4, BZ0, BZ1 - 13, STONE[0], 'bn', top='baab93')
    k.box(BX1 - 3, BX1, BH - .3, BH + 2.6, BZ0, BZ1 - 18, STONE[1], 'be', top='a9adad')
    for i in range(4):
        k.box(BX1 - 8, BX1 - 4.4, BH - .3, BH + 1.5, BZ0 + 1.4 + i * 4.6, BZ0 + 4.6 + i * 4.6, '8f9998', 'b')
    with k.at(cx, BZ1 + .16, 0):
        letters(k, '강릉아트센터', -lx / 2 + 6.8, BH - 2.6, 0, 1.7, 'eef1f0', True, .13)
    for x, z in ((BX0 + .5, BZ1 - .5), (BX1 - .5, BZ1 - .5)):
        k.box(x - .04, x + .04, BH, BH + 4, z - .04, z + .04, '596166', 'b')


def stone(k, at, a, b, side, y0, y1):
    """Stone cladding with staggered upright joints. side: n s (x fixed) or e w (z fixed)."""
    yaw = {'e': 0, 'n': pi / 2, 'w': pi, 's': -pi / 2}[side]
    mid = (a + b) / 2
    x, z = (at, mid) if side in 'ns' else (mid, at)
    with k.at(x, z, yaw):
        L = b - a
        rows, cols = max(1, round((y1 - y0) / 3)), max(1, round(L / 2.9))
        h, w = (y1 - y0) / rows, L / cols
        for r in range(rows):
            for i in range(cols):
                u, v = -L / 2 + i * w, y0 + r * h
                c = tint(STONE[(i * 5 + r * 3 + i * r) % 4], .86 + .14 * (r + 1) / rows)
                k.face([(u, v, 0), (u + w, v, 0), (u + w, v + h, 0), (u, v + h, 0)], c, vary=.02)
                if y1 > 24 or i % 2:
                    s = u + w * (.33 if r % 2 else .62)
                    k.box(s - .03, s + .03, v, v + h, 0, .03, tint(c, .78), 'nbtwe')
            if r:
                k.box(-L / 2, L / 2, y0 + r * h - .03, y0 + r * h + .03, 0, .035, tint(STONE[0], .76), 'nbtwe')


def tower(k):
    x0, x1, z0, z1, h = -15.2, 24.8, -30.8, -10.3, 33
    stone(k, x0, z0, z1, 's', -8, h)
    stone(k, x1, z0, z1, 'n', -8, h)
    stone(k, z1, x0, x1, 'e', -8, h)
    stone(k, z0, x0, x1, 'w', -8, h)
    for a, b, c, d in ((x0, x1, z1 - .4, z1), (x0, x1, z0, z0 + .4), (x0, x0 + .4, z0, z1), (x1 - .4, x1, z0, z1)):
        k.box(a, b, h - .8, h + .05, c, d, 'cdd1d0')
    k.face([(x0, h - .8, z1), (x1, h - .8, z1), (x1, h - .8, z0), (x0, h - .8, z0)], '8e9391', (0, 1, 0))
    solar(k, x0 + 1.2, x1 - 1.2, z0 + 1, z1 - 1, h - .8, 13, (4, 15, z0 + 1, z0 + 10))
    k.box(6, 12, h - .8, h + 1.4, z0 + 2.5, z0 + 7, 'c3c4bd', 'b')
    # Service riser and ladder on the plaza side.
    k.box(4.6, 5, BH + 2, h - 2, z1, z1 + .25, '6d7d86', 'nb')
    k.box(18.2, 19.2, h - 5, h - 1.4, z1, z1 + .4, '84919a', 'n')
    # Lower west wing with its own panels, and the joint between tower and theatre.
    k.box(0, 27, -9, 24, -44, z0, 'a2a5a5', 'bs', top='8e9391', foot='85888a')
    solar(k, 1, 26, -43, z0 - 1, 24, 9)
    k.box(BX0 + 1.5, 26, -8, 17, z1, BZ0, '9a9fa2', 'bns', top='7d8486')


def solar(k, x0, x1, z0, z1, y, n, gap=None):
    p = (x1 - x0) / n
    for i in range(n):
        a = x0 + i * p
        lo = gap[3] if gap and gap[0] < a + p / 2 < gap[1] else z0
        k.face([(a, y + .35, lo), (a, y + .35, z1), (a + p * .62, y + 1.15, z1), (a + p * .62, y + 1.15, lo)], '26384c', (-.5, 1, 0))
        k.face([(a + p * .62, y, lo), (a + p * .62, y, z1), (a + p * .62, y + 1.15, z1), (a + p * .62, y + 1.15, lo)], '6a7276', (1, 0, 0))


def old_hall(k):
    """The former culture hall: one long tiled slope over a deep colonnade, flat halls behind."""
    x0, x1, back, eave = -61.5, -20.5, -10.5, 3.2
    base, y0, y1 = 2.4, 9.1, 14.6
    k.box(x0, x1, -9, base, back, 4.6, 'a19c92', 'bn', foot='77726a', top='b3aea4')
    k.box(x0 + 1, x1 - 1, base, y0 - .4, back, -4.4, '4a4744', 'bn')
    cols = 9
    pitch = (x1 - x0 - 3) / cols
    for i in range(cols + 1):
        x = x0 + 1.5 + i * pitch
        k.box(x - .55, x + .55, base, y0 - 1.9, -.2, .9, 'b9b6ad', 'b', foot='98958d')
        k.box(x - .95, x + .95, y0 - 1.9, y0 - 1.4, -.5, 1.2, 'aaa79f', '')
        k.box(x - .2, x + .2, y0 - 1.4, y0 - .55, -3, 2.6, '6d6862', 'nt')
        if i < cols:
            m = x + pitch / 2
            door = 3 <= i <= 5
            top = 5.6 if door else 6.4
            k.face([(m - 1.6, base + (.1 if door else 1), -4.35), (m + 1.6, base + (.1 if door else 1), -4.35), (m + 1.6, top, -4.35), (m - 1.6, top, -4.35)],
                   ['6f6a55', '6f6a55', 'c2b48d', 'c2b48d'] if door or i % 3 == 1 else ['26323a', '26323a', '51666f', '51666f'], glow=door or i % 3 == 1)
            for j in range(4):
                u = m - 1.6 + j * 3.2 / 3
                k.box(u - .06, u + .06, base, top, -4.35, -4.22, '2d2a28', 'nbt')
            k.box(m - 1.7, m + 1.7, top, top + .2, -4.35, -4.15, '2d2a28', 'n')
    k.box(x0 + .6, x1 - .6, y0 - 1.2, y0 - .5, 0, .7, 'b4b1a8', '')
    # Tile slope: round cover tiles running down over a darker bed.
    n = 52
    w = (x1 - x0) / n
    def at(t):
        return y0 + (y1 - y0) * (.82 * t + .18 * t * t), eave + (back + 1 - eave) * t
    for i in range(n):
        x = x0 + i * w
        c = ['7b6a69', '87736f', '74666a', '80706c'][(i * 3 + i // 5) % 4]
        for s in range(3):
            (ya, za), (yb, zb) = at(s / 3), at((s + 1) / 3)
            kk = (.95, 1.02, 1.08)[s]
            q = (x, x + w * .45, x + w)
            k.face([(q[0], ya, za), (q[1], ya + .2, za), (q[1], yb + .2, zb), (q[0], yb, zb)], tint(c, kk * 1.12), (0, 1, 0))
            k.face([(q[1], ya + .2, za), (q[2], ya, za), (q[2], yb, zb), (q[1], yb + .2, zb)], tint(c, kk * .66), (0, 1, 0))
        k.face([(x, y0 - .38, eave), (x + w, y0 - .38, eave), (x + w, y0, eave), (x + w * .45, y0 + .2, eave), (x, y0, eave)], '4a4342', (0, 0, 1))
        if i % 2:
            k.box(x, x + .22, y0 - .62, y0 - .36, .8, eave - .1, '57504b', 'nt')
    k.face([(x0, y0 - .38, eave), (x1, y0 - .38, eave), (x1, y0 - .38, -4.4), (x0, y0 - .38, -4.4)], '59524d', (0, -1, 0))
    for i in range(3):
        k.box(x0, x1, y1 - .1 + i * .28, y1 + .16 + i * .28, back + .5 + .1 * i, back + 1.5 - .1 * i, ['383a40', '4b4a4e', '33363c'][i], 'b')
    for x, s in ((x0, -1), (x1, 1)):
        k.face([(x, y0 - .4, eave), (x, y0 - .4, back), (x, y1, back), (x, y1, back + 1)], 'a8a59d', (s, 0, 0))
        k.beam((x, y0 + .25, eave), (x, y1 + .2, back + 1), .5, .4, '3b3c41')
    k.box(x0 - .3, x1 + .3, -9, y1 + 1.9, back - .5, back, 'bfc6c9', 'b', foot='8d9294')
    # Auditorium and rear stage, white membrane roofs.
    k.box(-57, -23.5, -9, 17.5, -31, back - .5, 'b7b7b1', 'bs', top='e2e4e3', foot='8f8f89')
    k.box(-60, -25, -9, 14.5, -46, -31, 'adaea8', 'bs', top='dcdfde', foot='8a8a84')
    k.box(-68, -57, -9, 10.5, -40, -13, 'b1b0a9', 'be', top='d5d8d7', foot='8a8a84')
    for i in range(6):
        k.box(-59 + i * 5.6, -56 + i * 5.6, 5, 7, -46.05, -46, '37454c', 'sbt')
    # Two flights of granite steps with sloping cheeks, planted banks and pines.
    k.steps(-47.5, -34.5, 4.6, 8.4, .9, base, 8, 'b2aea5', -9)
    k.box(-49, -33, -9, .9, 8.4, 14, 'a7a298', 'bn', top='bab6ac')
    k.steps(-48, -34, 14, 17, -.1, .9, 6, 'b2aea5', -9)
    for x in (-49, -33):
        k.beam((x, 2.4, 4.6), (x, 1.1, 8.4), .8, 1, 'c9c5bb')
        k.beam((x, 1.1, 14), (x, .1, 17), .8, .8, 'c9c5bb')
    for a, b in ((-61.5, -49.4), (-32.6, -12.5)):
        k.box(a, b, -9, .7, 5, 15, '8f8a7f', 'bn', top='6f8b4a')
        k.box(a, b, .7, 1.5, 4.6, 5.4, 'a19c92', 'b')
    for x, z, h in ((-56, 10, 8), (-28.5, 11, 9.5), (-22, 8.4, 10.5), (-17, 12, 8.5)):
        k.pine(x, z, h, (.4, .3), 1.05, int(-x), .6)
    for x in (-52.5, -30.6):
        k.box(x - .07, x + .07, .7, 6.3, 15.4, 15.54, '23272c', 'b')
        k.lathe([(0, 6.2), (.3, 6.35), (.24, 6.9), (0, 7.1)], 'fff0cf', 8, x, 15.47, glow=True)
        for s in (-1, 1):
            k.box(x + s * .7 - .5, x + s * .7 + .5, 2.6, 5.6, 15.45, 15.5, '6d4aa0', '')


def plaza(k):
    k.box(-12, 29, -9, -.02, BZ1 + 1, 44, '94938c', 'btn', foot='6e6c66')
    for i in range(10):
        for j in range(3):
            c = ['b9b8b1', 'aeada7', 'c2c1ba'][(i + 2 * j) % 3]
            k.box(-12 + i * 4.1, -7.95 + i * 4.1, -.02, .02, 31.4 + j * 4.2, 35.55 + j * 4.2, c, 'bnwes', vary=.03)
    for i in range(3):
        k.box(-11.5, -9.7, 0, 1, 4 + i * 3, 6.4 + i * 3, 'a9abaa', 'b', top='6d8a45')


if __name__ == '__main__':
    kit = Kit('Gangneung Arts Center', (.5, .56, .5), .55, .05, 17)
    glass_box(kit)
    tower(kit)
    old_hall(kit)
    plaza(kit)
    kit.save('culture-gangneung-arts')
