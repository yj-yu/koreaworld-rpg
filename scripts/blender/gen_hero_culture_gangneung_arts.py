"""Gangneung Arts Center: teal glass theatre box, tall stone stage tower and the older tiled-roof hall.

blender -b -t 1 --factory-startup -P scripts/blender/gen_hero_culture_gangneung_arts.py
node scripts/regional-landmarks/gangwon/finish.mjs culture-gangneung-arts

+Z faces the plaza (east by north), +X is north. The plan follows a satellite picture,
the fronts follow a photograph. Heights come from shadows and are estimates.
"""
from contextlib import contextmanager
from math import pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, tint  # noqa: E402
from gen_hero_jeju_dream_tower import Surface  # noqa: E402

GLASS = ['568e9f', '6b9ba5', '598d9a', '71a4b1', '6797a7']
STONE = ['b7bbbd', 'b0b4b7', 'bfc2c3', 'b3b7ba']
NAVY, STEEL, FRAME = '2b3547', '7f8b92', 'b8cfd1'

BX0, BX1, BZ0, BZ1, BH = -8.4, 28.6, -7.2, 30.4, 20
CANOPY = 5


@contextmanager
def detail(k):
    """Keep the same winding, surface helpers and colours at both ranges."""
    wall, lamp = k.matte, k.lamp
    k.matte, k.lamp = k.reveals, k.icons
    try:
        yield
    finally:
        k.matte, k.lamp = wall, lamp


def pane(k, x0, x1, y0, y1, z, bottom, top):
    k.face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)],
           [bottom, bottom, top, top])


def glass_wall(k, length, floor, height, cols, rows, frit):
    """Blue curtain wall with bands of screened glass and a broken skyline."""
    w, h = length / cols, (height - floor) / rows
    for i in range(cols):
        x = -length/2 + i*w
        for j in range(rows):
            y = floor + j*h
            # A reflected silhouette, darker behind the printed inner band.
            level = .82 if (i//3 + j > 7 and i < 15 and j <= 5) else 1
            a = GLASS[(i*7+j*3+i*j) % len(GLASS)]
            gain = level * (.71 + .044*j + .03*((i*3) % 4))
            pane(k, x, x+w, y, y+h, 0, tint(a, gain*.91), tint(a, gain*1.07))
            if frit and 1 <= j <= 5 and 3 <= i < cols-3:
                with detail(k):
                    for n in range(3):
                        v = y + h*(.18+.31*n)
                        pane(k, x+.035, x+w-.035, v, v+.048, .017, '669997', '80aeac')
            elif i % 4 == 1 and j % 3 == 0:
                with detail(k):
                    pane(k, x+w*.27, x+w*.29, y+.21, y+h-.26, .02, '76a1a5', '8cbdbe')
    # Shorten the end mullions to avoid two faces fighting at the glass corner.
    for i in range(cols+1):
        x = -length/2+i*w
        k.box(x-.031, x+.031, floor, height, .02, .105, '334955', 'nbt')
    for j in range(rows+1):
        y = floor+j*h
        k.box(-length/2, length/2, y-.036, y+.036, .01, .075, '395363', 'nwe')
    with detail(k):
        for i in range(1, cols):
            x = -length/2+i*w
            pane(k, x-.023, x-.009, floor+.07, height-.07, .12, '65868b', 'a3b5b6')


def doors(k, l, r, y, front, count):
    pitch = (r-l)/count
    # Front frame, sill, transom and inset pairs of glass doors.
    for x in (l-.09, r+.09):
        k.box(x-.09, x+.09, y, y+3.51, front-.55, front+.09, 'b3c0bd', 'ntb')
    k.box(l-.18, r+.18, y+3.5, y+3.69, front-.52, front+.11, 'bfc7be', 'n')
    k.box(l, r, y, y+.053, front-.1, front+.114, 'a19f91', 'nb')
    for i in range(count):
        x = l+i*pitch
        c = '243b43' if i % 3 else '31494f'
        pane(k, x, x+pitch, y+.048, y+2.88, front, c, '779597')
        pane(k, x, x+pitch, y+2.88, y+3.5, front, '9d9d81', 'e0d1ac')
        if i:
            k.box(x-.037, x+.037, y+.046, y+3.49, front, front+.068, 'adbbb8', 'ntb')
        with detail(k):
            pane(k, x+.08, x+pitch-.08, y+.24, y+1.95, front+.012, '34474d', '526469')
            pane(k, x+.095, x+pitch-.095, y+1.3, y+1.347, front+.026, '88a4a1', 'a1bbba')
            side = x+pitch-.18 if i%2==0 else x+.18
            k.box(side-.025, side+.025, y+.76, y+1.65, front+.062, front+.115, 'd7d4bd', '')
            for level in (.82, 1.58):
                k.box(side-.024, side+.024, y+level, y+level+.042, front, front+.075, STEEL, 'ns')
            k.box(x+.06, x+pitch-.06, y+2.59, y+2.66, front+.002, front+.045, '5a686a', 'n')
    k.box(l, r, y+2.8, y+2.9, front+.065, front+.09, 'aeb9b8', 'nwte')
    k.box(l+.02, r-.02, y+3.424, y+3.471, front+.02, front+.094, 'ffedce', 'nwe', glow=True)


def ground_floor(k, length, entry=False):
    """Recessed lobby behind the original navy canopy."""
    half = length/2
    # Side return at either end of the recessed door opening.
    if entry:
        doors(k, 5.6, 14.4, 0, 1.62, 6)
        for x in (5.418, 14.582):
            k.face([(x, 0, 0), (x, 0, 1.62), (x, 3.69, 1.62), (x, 3.69, 0)],
                   ['384750', '425863', '99aca2', '718183'], (x-10, 0, 0))
        k.box(5.42, 14.58, 3.61, 3.71, -.006, 1.64, '697073', 'nsb')
        pane(k, 5.42, 14.58, 3.69, 4.25, 0, '827d6d', 'c1b39b')
    spans = [(-half, 5.42), (14.58, half)] if entry else [(-half, half)]
    for l, r in spans:
        n = max(1, round((r-l)/1.73))
        w = (r-l)/n
        for i in range(n):
            x = l+i*w
            lo = ['1f363a','2c4042','233e49','385154'][(i*3)%4]
            pane(k, x, x+w, 0, 3.12, 0, lo, tint('6e8781', .71+.09*(i%4)))
            pane(k, x, x+w, 3.12, 4.25, 0, 'a29b83', 'beb192')
            k.box(x-.043, x+.043, .01, 4.25, -.024, .084, '748184', 'ntb')
            with detail(k):
                pane(k, x+.097, x+w-.097, .2, .45, .009, '3b4b4f', '495e63')
                if i%3:
                    pane(k, x+.18, x+.236, .19, 2.85, .016, '425659', '769b9e')
                pane(k, x+.07, x+w-.07, 3.23, 3.31, .013, 'c1b9a6', 'f2e5c2')
        k.box(r-.043, r+.043, .006, 4.25, -.04, .085, '738084', 'ntb')
        k.box(l, r, 3.01, 3.115, 0, .137, '828987', 'nwe')
        k.box(l, r, 0, .127, 0, .107, '4e5456', 'nwe')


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
    # Mitred soffit line. Cover the two recessed returns of the old glazing.
    k.box(BX0-.9, BX1, 4.25, 5.35, BZ1-.9, BZ1+2.6, NAVY, '', top='46505f')
    k.box(BX0-2.4, BX0-.9, 4.25, 5.35, BZ1-.9, BZ1+2.6, NAVY, 'e', top='46505f')
    k.box(BX0-2.4, BX0+.9, 4.25, 5.35, BZ0+8, BZ1-.9, NAVY, 's', top='46505f')
    k.box(BX0, BX0+.9, 0, 5.01, BZ0, BZ0+8, '4b6268', 'bt')
    k.box(BX1-.9, BX1, 0, 4.25, BZ1-.9, BZ1, '5e7477', 'bnwt')
    # A clear band in front of the reflected roof just above the blue fascia.
    pane(k, BX0-2.36, BX0+.78, 5.35, 6.09, BZ1+2.53, '468991', '8ac5c6')
    with k.at(BX0-2.34, 16.85, -pi/2):
        pane(k, -15.91, 16.08, 5.35, 6.09, 0, '4a959d', '86bfc6')
        k.box(-15.9, 16.08, 6.082, 6.14, -.05, .039, '91aaae', 'nwe')
        with detail(k):
            for i in range(17):
                x = -15.9+i*1.99
                pane(k, x-.022, x+.022, 5.35, 6.08, .012, '4c6b6d', '93afaa')
    with detail(k):
        for start, yaw, length, n in (((8.9, 33), 0, 39.4, 16), ((-10.8, 15.15), -pi/2, 28.7, 12)):
            with k.at(*start, yaw):
                for i in range(n):
                    a, b = -length/2+length*i/n, -length/2+length*(i+1)/n
                    pane(k, a+.019, b-.019, 4.29, 5.32, .014, '29394b', '43576b')
                    k.box(a+.12, b-.09, 4.204, 4.246, -2.79, -2.71, 'd3cfb7', 't')
                    if i%2==0 or yaw:
                        k.box(a+.39, a+.59, 4.19, 4.25, -1.48, -1.28, 'ffebc6', 't', glow=True)
                k.box(-length/2, length/2, 4.239, 4.29, -.05, .032, '829399', 'nwe')
                k.box(-length/2, length/2, 5.323, 5.36, -.04, .03, '4b6275', 'nwe')
    for i in range(4):
        # Empty inset showcase frames, without posters or invented lettering.
        x = -2.95+i*6.48
        k.box(x-.86, x+.86, 0, 2.88, 29.57, 29.86, '253137', 'nb')
        pane(k, x-.746, x+.746, .38, 2.69, 29.874, '294351', '50787a')
        with detail(k):
            pane(k, x-.69, x+.69, 2.54, 2.61, 29.89, 'd2d8cf', 'a0c2be')
            pane(k, x-.67, x+.67, .49, 2.48, 29.89, '344d54', '8ab0ae')
    with k.at(BX0 - 2.42, cz, -pi / 2):
        letters(k, '강릉아트센터', 9.6, CANOPY - .42, 0, .62, 'e9ecec', True, .12)
    # Close the back of the glass shell where the adjoining tower steps in.
    k.box(BX0, BX1, 0, BH, BZ0-.14, BZ0, '939b9d', 'bt')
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
                    with detail(k):
                        k.box(s - .03, s + .03, v, v + h, 0, .03, tint(c, .78), 'nbtwe')
            if r:
                with detail(k):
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
    base, y0, y1 = 2.1, 9.1, 14.6
    k.box(x0, x1, -9, base, back, 4.6, 'a19c92', 'bn', foot='77726a', top='b3aea4')
    k.box(x0 + 1, x1 - 1, base, y0 - .4, back, -4.4, '4a4744', 'bn')
    cols = 9
    pitch0 = pitch = (x1 - x0 - 3) / cols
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
    # Lower and upper granite stairs share their dimensions with the survey.
    # Each top and riser is exposed once, with solid sloping stone cheeks.
    for l,r,a,b,lo,hi,n in [(-48,-34,14,17,0,.9,6), (-47.5,-34.5,4.6,8.4,.9,base,8)]:
        pitch, rise = (b-a)/n, (hi-lo)/n
        for i in range(n):
            z = b-i*pitch
            y = lo+(i+1)*rise
            pane(k, l, r, y-rise, y, z, '706958', '9b998b')
            k.face([(l,y,z), (r,y,z), (r,y,z-pitch), (l,y,z-pitch)], 'c2c1b5')
            with detail(k):
                k.face([(l+.05,y+.009,z-.017), (r-.05,y+.009,z-.017),
                        (r-.05,y+.009,z-.071), (l+.05,y+.009,z-.071)], 'e0dac7')
                for j in range(1,6):
                    x = l+j*(r-l)/6
                    k.face([(x,y+.007,z-.084), (x+.02,y+.007,z-.084),
                            (x+.02,y+.007,z-pitch+.015), (x,y+.007,z-pitch+.015)], '998f81')
        for x in (l-.32,r+.32):
            for p in (x-.32,x+.32):
                k.face([(p,-2,a),(p,hi+.42,a),(p,lo+.31,b),(p,-2,b)],
                       ['675f59','aaa7a0','9a9a93','675f59'], (p-x,0,0))
            k.face([(x-.32,lo+.31,b),(x+.32,lo+.31,b),(x+.32,hi+.42,a),
                    (x-.32,hi+.42,a)], 'd2d2ca', (0,1,0))
            pane(k, x-.32, x+.32, -2, lo+.31, b, '746b62', 'adada3')
            with detail(k):
                k.beam((x,lo+.308,b), (x,hi+.42,a), .684, .066, 'd8d6ca')
                for j in range(n//2):
                    v = b-(j*2+.5)*pitch
                    y = lo+(j*2+.5)*rise
                    side = x+.329 if x< -41 else x-.329
                    k.box(side-.012,side+.012,y+.196,y+.267,v-.094,v+.094,'f6dfac','ntb',True)
    k.box(-49, -33, -4, .9, 8.4, 14, 'a7a298', 'bn', top='b8b5aa', foot='84776a')
    with detail(k):
        joints(k, -48.9, -33.1, .9, 8.44, 13.97, 10, 5)
        joints(k, -60.9, -20.78, base, -4.39, 4.59, 22, 7)
    # Deep central door inside the old hall. The adjacent bays retain their
    # old framing and dark glass. The underside is visible from the stairs.
    for x in (-43.02,-38.98):
        k.box(x-.08,x+.08,base,6.15,-4.26,-2.86,'26373c','b')
    k.box(-43.15,-38.85,5.77,6.26,-4.22,-2.66,'233038','n')
    doors(k, -42.82,-39.18,base,-2.96,4)
    k.box(-60.6,-21.4,7.78,7.96,-4.41,2.07,'594c3e','nt')
    with detail(k):
        for i in range(cols):
            x = x0+1.5+(i+.5)*pitch0
            k.box(x-1.77,x+1.77,7.68,7.79,-1.78,-1.64,'a38363','t')
            for j in range(4):
                p = x-1.49+j
                k.box(p-.045,p+.045,7.59,7.73,-4.27,1.95,'584432','t')
            k.box(x-.16,x+.16,7.54,7.74,-.65,-.34,'ffebc6','t',True)
        for i in range(cols+1):
            x = x0+1.5+i*pitch0
            k.box(x-.623,x+.623,base,2.42,-.273,.973,'8f8c83','b')
            k.box(x-.589,x+.589,2.42,2.503,-.232,.932,'c8c4b6','b')
            for y in (3.81,5.26,6.72):
                pane(k, x-.55,x+.55,y,y+.027,.915,'867d70','a59e91')
    # Keep the short margins next to the landings solid all the way
    # to the garden walls, without extending any tread into a planting bed.
    for side in (-1, 1):
        outer = -41+side*8.4
        for extent, a, b in ((7.14,4.6,8.4),(8,8.4,14)):
            l,r = sorted((outer, -41+side*extent))
            k.box(l,r,-3,.9,a,b,'948e82','bn',top='bcb6a8')
        l,r = sorted((outer, -41+side*7.64))
        k.face([(l,0,17),(r,0,17),(r,.9,14),(l,.9,14)], '988f82')
        k.face([(outer,-3,14),(outer,.9,14),(outer,0,17),(outer,-3,17)],
               '9f9789',(side,0,0))
    # The west lawn rises into the neighbouring hillside.
    for a,b in ((-61.5,-50), (-50,-49.4), (-32.6,-12.5)):
        h0,h1 = [lawn(x) for x in (a,b)]
        k.face([(a,h0,15),(b,h1,15),(b,h1,5),(a,h0,5)], '748844',(0,1,0))
        k.face([(a,-4,15),(b,-4,15),(b,h1,15),(a,h0,15)], ['655b52','655b52','968875','968875'])
        for x,h in ((a,h0),(b,h1)):
            if x != -50:
                k.face([(x,-4,5),(x,h,5),(x,h,15),(x,-4,15)], 'a1988c',(x-a-.01,0,0))
        k.box(a,b,-4,2.106,4.6,5,'978d80','bn',top='c2bcad')
    # Guard the upper terrace above the two planted strips.
    for a,b in ((-61.48,-48.18),(-33.82,-20.58)):
        k.box(a,b,2.85,2.922,4.43,4.528,'6a625b','b')
        for i in range(7):
            x = a+.06+i*(b-a-.12)/6
            k.box(x-.036,x+.036,base,2.85,4.44,4.514,'736761','tb')
        with detail(k):
            for y in (2.37,2.61):
                k.box(a,b,y,y+.033,4.457,4.505,'8e8780','we')
    for x,z,h in ((-56,10,8),(-28.5,11,9.5),(-22,8.4,10.5),(-17,12,8.5)):
        k.pine(x,z,h,(.4,.3),1.05,int(-x),lawn(x)-.18)
    # Bollard pairs just outside the walking line, as in the exterior view.
    for x in (-48.58,-33.42):
        k.post(x,13.18,.099,.9,1.99,'745143',8)
        k.post(x,13.18,.106,1.91,2.02,'ffebc6',8,glow=True)


    for x in (-52.5, -30.6):
        k.box(x - .07, x + .07, .7, 6.3, 15.4, 15.54, '23272c', 'b')
        k.lathe([(0, 6.2), (.3, 6.35), (.24, 6.9), (0, 7.1)], 'fff0cf', 8, x, 15.47, glow=True)
        for s in (-1, 1):
            k.box(x + s * .7 - .5, x + s * .7 + .5, 2.6, 5.6, 15.45, 15.5, '6d4aa0', '')


def joints(k, l, r, y, a, b, columns, rows):
    for i in range(1, columns):
        x = l+i*(r-l)/columns
        k.box(x,x+.021,y+.009,y+.013,a,b,'90887d','bnwes')
    for j in range(1, rows):
        z = a+j*(b-a)/rows
        k.box(l,r,y+.01,y+.019,z,z+.022,'837f76','bnwes')


def lawn(x):
    return .7+max(0,-x-50)*.116


def paving(k, l, r, a, b, columns, rows):
    for i in range(columns):
        x0 = l+i*(r-l)/columns
        x1 = l+(i+1)*(r-l)/columns
        for j in range(rows):
            z0,z1 = a+j*(b-a)/rows,a+(j+1)*(b-a)/rows
            c = ['b9b8ae', 'aeaca4', 'c1c0b5', 'b8b6aa'][(i*3+2*j)%4]
            k.face([(x0,0,z1),(x1,0,z1),(x1,0,z0),(x0,0,z0)], c)
    with detail(k):
        joints(k,l,r,0,a,b,columns*2,rows*2)


def plaza(k):
    # Connect both entrances with the court, meeting the native hill on
    # the way back to the road. Lower edges extend past both terrain heights.
    paving(k,-49,-9.4,17,31.4,16,6)
    paving(k,-32.9,-9.4,15,17,10,1)
    paving(k,-12.5,-9.4,4.6,15,2,5)
    paving(k,-9.4,29.6,31.4,44,13,4)
    k.box(-49,-9.4,-4,0,17,31.4,'998c80','sbt')
    k.box(-32.9,-9.4,-4,0,15,17,'998c80','sbt')
    k.box(-12.5,-9.4,-4,0,4.6,15,'9d9081','sbt')
    k.box(-9.4,29.6,-9,0,31.4,44,'969588','bnt',foot='705f56')
    for l,r,a,b in ((-49,-9.4,31.4,44), (-23,-9.4,44,55)):
        def p(x,z,dy=0):
            return x, -.12*(z-31.4)+dy, z
        for i in range(6):
            v,z = a+(b-a)*i/6, a+(b-a)*(i+1)/6
            k.face([p(l,z),p(r,z),p(r,v),p(l,v)], 'b6b4ab' if i%2==0 else 'b9b7ac')
            with detail(k):
                k.face([p(l,z,.01),p(r,z,.01),p(r,z-.04,.01),p(l,z-.04,.01)], '918777')
        with detail(k):
            for i in range(1,round((r-l)/1.8)):
                x = l+(r-l)*i/round((r-l)/1.8)
                k.face([p(x,b,.014),p(x+.022,b,.014),p(x+.022,a,.014),p(x,a,.014)], 'a99c89')
        # Close the thin side of the ramp until it meets grade, including
        # the short outer lip exposed east of the second section.
        for x in ([l,r] if a == 44 else [l]):
            k.face([(x,-4,a),p(x,a),p(x,b),(x,-4,b)], '968777', (1 if x == r else -1,0,0))
    # Low edging at the exposed end of the eastern apron and its return.
    for u,v,angle,length in ((10.08,43.79,0,38.94), (29.37,33.96,pi/2,19.45),
                             (-9.22,37.55,-pi/2,12.49)):
        with k.at(u,v,angle):
            l,r = -length/2,length/2
            k.box(l,r,-.05,.45,-.145,.146,'948d80','b')
            k.box(l,r,.45,.513,-.166,.166,'b8b4ac','b')
            k.box(l,r,.99,1.042,-.04,.04,'5e635f','we')
            for i in range(round(length/2)+1):
                x = l+(r-l)*i/round(length/2)
                k.box(x-.04,x+.04,.507,.995,-.036,.036,'595e5b','bt')
    # Granite planters with low flowering shrubs beside the inset lobby.
    for i in range(3):
        z = 4.82+i*3
        k.box(-11.64,-9.65,-1,.91,z,z+2.43,'a9abaa','b',top='534639')
        k.box(-11.54,-9.77,.9,1.13,z+.13,z+2.31,'657338','b',top='7d8741')
        with detail(k):
            k.box(-11.69,-9.61,.846,.947,z-.046,z+2.471,'c6c8c2','bt')
            for j in range(5):
                u = -11.15+(j%3)*.52
                v = z+.42+j*.38
                k.lathe([(.32,1),(.38,1.33),(.173,1.57+(j%3)*.12),(0,1.63+(j%3)*.12)],
                        ('727c38','536a38','899348')[j%3],5,u,v,vary=.19)
            for j in range(9):
                k.box(-11.567,-11.464,1.03,1.147+(j%3)*.063,z+.2+j*.241,z+.335+j*.241,
                      ['d37648','c78651','a55a39'][j%3],'bnte')


if __name__ == '__main__':
    kit = Kit('Gangneung Arts Center', (.5, .56, .5), .55, .05, 17)
    kit.reveals = Surface('Close profiles', .55, .05)
    kit.icons = Surface('Close fittings', .4, 0, (.5, .56, .5))
    glass_box(kit)
    tower(kit)
    old_hall(kit)
    plaza(kit)
    kit.reveals.build()
    kit.icons.build()
    kit.save('culture-gangneung-arts')
