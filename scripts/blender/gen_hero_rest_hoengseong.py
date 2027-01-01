"""Hoengseong Service Area, Gangneung bound: long food hall, stall front, restroom wing and car park.

python3 scripts/blender/gen_hero_rest_hoengseong.py
node scripts/regional-landmarks/gangwon/finish.mjs rest-hoengseong

Metres, +Y up, the car park faces +Z. Plan and roofs follow the mapped footprint and satellite imagery, the elevations are estimates.
The car, sign and glazing helpers are shared by the other Pyeongchang road and rail sites.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_gangneung_ktx_station as station  # noqa: E402
from gen_hero_gangneung_ktx_station import LEADS, TAILS, VOWELS, Kit, tint  # noqa: E402

SPLIT = {'ㅚ': ('ㅗ', 'ㅣ'), 'ㅟ': ('ㅜ', 'ㅣ'), 'ㅘ': ('ㅗ', 'ㅏ'), 'ㅢ': ('ㅡ', 'ㅣ')}

VOWEL = {'ㅛ': [[(0, 0), (1, 0)], [(.33, 1), (.33, 0)], [(.67, 1), (.67, 0)]], 'ㅑ': [[(.4, 1), (.4, 0)], [(.4, .66), (1, .66)], [(.4, .34), (1, .34)]]}


def stroke(k, a, b, z, w, color, glow, deep):
    dx, dy = b[0] - a[0], b[1] - a[1]
    d = (dx * dx + dy * dy) ** .5 or 1
    ux, uy = dx / d * w / 2, dy / d * w / 2
    p = [(a[0] - ux + uy, a[1] - uy - ux), (b[0] + ux + uy, b[1] + uy - ux),
         (b[0] + ux - uy, b[1] + uy + ux), (a[0] - ux - uy, a[1] - uy + ux)]
    k.face([(x, y, z) for x, y in p], color, (0, 0, 1), glow)
    if deep:
        for i, j in ((0, 1), (2, 3)):
            k.face([(*p[i], z - deep), (*p[j], z - deep), (*p[j], z), (*p[i], z)], tint(color, .6))


def sign(k, text, x, y, z, size, color, glow=True, gap=1.1, weight=.1, deep=0):
    """Hangul, Latin capitals and digits as raised strokes, centred on x with the baseline at y."""
    n = len(text)
    for i, ch in enumerate(text):
        cx = x + (i - (n - 1) / 2) * size * gap
        code = ord(ch) - 0xAC00
        if ch == ' ':
            continue
        if not 0 <= code < 11172:
            for path in station.JAMO.get(ch) or LATIN[ch]:
                q = [(cx + (u - .5) * size * .62, y + v * size * .9) for u, v in path]
                for a, b in zip(q, q[1:]):
                    stroke(k, a, b, z, weight * size, color, glow, deep)
            continue
        lead, vowel, tail = LEADS[code // 588], VOWELS[code % 588 // 28], TAILS[code % 28].strip()
        low, top = (.36, .95) if tail else (.03, .95)
        parts = []
        if vowel in SPLIT:
            a, b = SPLIT[vowel]
            mid = low + (top - low) * .42
            parts = [(lead, .08, mid + .04, .5, top - mid - .04), (a, .02, low, .64, mid - low - .02), (b, .7, low, .3, top - low)]
        elif vowel in 'ㅗㅜㅡㅠㅛ':
            mid = low + (top - low) * .44
            parts = [(lead, .2, mid + .06, .6, top - mid - .06), (vowel, .03, low, .94, mid - low - .04)]
        else:
            parts = [(lead, .04, low + .05, .46, top - low - .08), (vowel, .56, low, .4, top - low + .03)]
        if tail:
            parts.append((tail, .24, .0, .58, .28))
        for jamo, px, py, w, h in parts:
            for path in {**VOWEL, **station.JAMO}[jamo]:
                if path == 'O':
                    s = .78 if jamo == 'ㅎ' else 1
                    q = [(px + w / 2 + w / 2 * sin(2 * pi * t / 10), py + h * s / 2 * (1 + cos(2 * pi * t / 10))) for t in range(11)]
                else:
                    q = [(px + u * w, py + v * h) for u, v in path]
                q = [(cx + (u - .5) * size, y + v * size) for u, v in q]
                for a, b in zip(q, q[1:]):
                    stroke(k, a, b, z, weight * size, color, glow, 0 if path == 'O' else deep)


LATIN = {
    'H': [[(0, 0), (0, 1)], [(1, 0), (1, 1)], [(0, .5), (1, .5)]], 'A': [[(0, 0), (.5, 1), (1, 0)], [(.2, .36), (.8, .36)]],
    'P': [[(0, 0), (0, 1), (.85, 1), (1, .9), (1, .6), (.85, .5), (0, .5)]], 'Y': [[(0, 1), (.5, .5), (1, 1)], [(.5, .5), (.5, 0)]],
    'O': [[(.2, 0), (.8, 0), (1, .2), (1, .8), (.8, 1), (.2, 1), (0, .8), (0, .2), (.2, 0)]],
    'N': [[(0, 0), (0, 1), (1, 0), (1, 1)]], 'G': [[(1, .85), (.8, 1), (.2, 1), (0, .8), (0, .2), (.2, 0), (1, 0), (1, .5), (.55, .5)]],
    'E': [[(1, 1), (0, 1), (0, 0), (1, 0)], [(0, .5), (.8, .5)]], 'C': [[(1, .85), (.8, 1), (.2, 1), (0, .8), (0, .2), (.2, 0), (.8, 0), (1, .15)]],
    '7': [[(0, 1), (1, 1), (.4, 0)]], '0': [[(.2, 0), (.8, 0), (1, .2), (1, .8), (.8, 1), (.2, 1), (0, .8), (0, .2), (.2, 0)]],
    'W': [[(0, 1), (.25, 0), (.5, .7), (.75, 0), (1, 1)]], 'I': [[(.5, 0), (.5, 1)]],
}


def glazing(k, x0, x1, y0, y1, z, n, rows=(), frame='59646b', lit=.5, room='6f7f84', transom=None):
    """Glass bay seen from +Z: dark foot, sky tint above, mullions with returns, a few lit panes."""
    w = (x1 - x0) / n
    for i in range(n):
        a, b = x0 + i * w, x0 + (i + 1) * w
        t = ['34505f', '3b5868', '304a5a'][(i * 7 + int(y0 * 3)) % 3]
        k.face([(a, y0, z), (b, y0, z), (b, y1, z), (a, y1, z)], [tint(t, .6)] * 2 + [tint(t, 1.45)] * 2)
        if k.rng.random() < lit:
            h = y0 + (y1 - y0) * .52
            k.face([(a + .12, h, z + .02), (b - .12, h, z + .02), (b - .12, y1 - .2, z + .02), (a + .12, y1 - .2, z + .02)],
                   tint(room, k.rng.uniform(.85, 1.15)), glow=True)
    for i in range(n + 1):
        a = x0 + i * w
        k.box(a - .045, a + .045, y0, y1, z, z + .14, frame, 'btn')
    for y in rows:
        k.box(x0, x1, y - .045, y + .045, z, z + .11, frame, 'nwe')


def car(k, x, z, yaw, color, y=0, long=4.6, tall=1.45):
    """Parked saloon or van, nose towards local +Z."""
    with k.at(x, z, yaw, y):
        h, w = long / 2, .9
        for s in (-1, 1):
            for e in (-1, 1):
                k.box(s * w - .1, s * w + .1, 0, .62, e * h * .6 - .31, e * h * .6 + .31, '17181a', 'bt' + ('e' if s < 0 else 'w'))
        k.box(-w, w, .26, .86, -h, h, color, '', top=tint(color, 1.08), foot=tint(color, .7))
        a, b = -h * .82, h * .42
        lo = [(-w + .06, .86, a), (w - .06, .86, a), (w - .06, .86, b), (-w + .06, .86, b)]
        hi = [(-w + .2, tall, a + .42), (w - .2, tall, a + .42), (w - .2, tall, b - .75), (-w + .2, tall, b - .75)]
        for i in range(4):
            j = (i + 1) % 4
            cx, cz = (lo[i][0] + lo[j][0]) / 2, (lo[i][2] + lo[j][2]) / 2 - (a + b) / 2
            k.face([lo[i], lo[j], hi[j], hi[i]], ['20292f', '20292f', '4c5d68', '4c5d68'], (cx, 0, cz))
        k.face(hi, tint(color, 1.12), (0, 1, 0))
        k.face([(-.78, .55, h + .01), (.78, .55, h + .01), (.78, .72, h + .01), (-.78, .72, h + .01)], 'b9bfc0', (0, 0, 1))
        k.face([(-.78, .6, -h - .01), (.78, .6, -h - .01), (.78, .74, -h - .01), (-.78, .74, -h - .01)], '6f1d1b', (0, 0, -1))


PAINT = ['d9dad7', '8f9498', '2a2c30', 'e4e3de', '3b4f6b', '6c6f72', '7a2b2a', 'c9c7bf', '1f2226']


def bays(k, x0, x1, z, d, y=0, step=2.5, fill=.6, yaw=0, long=4.6):
    """A row of painted parking bays with cars in some of them."""
    n = int((x1 - x0) / step)
    for i in range(n + 1):
        a = x0 + i * step
        k.face([(a - .06, y + .02, z), (a + .06, y + .02, z), (a + .06, y + .02, z - d), (a - .06, y + .02, z - d)], 'd9d9d2', (0, 1, 0))
        if i < n and k.rng.random() < fill:
            car(k, a + step / 2 + k.rng.uniform(-.1, .1), z - d / 2 + k.rng.uniform(-.15, .15), yaw + (pi if k.rng.random() < .25 else 0),
                k.rng.choice(PAINT), y, long, k.rng.choice([1.45, 1.45, 1.68, 1.85]))


def slab(k, x0, x1, z0, z1, y, color, cells=(6, 3), deep=3, vary=.05):
    """Paving with slightly uneven tone and a buried skirt."""
    nx, nz = cells
    for i in range(nx):
        for j in range(nz):
            a, b = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx
            c, d = z0 + (z1 - z0) * j / nz, z0 + (z1 - z0) * (j + 1) / nz
            k.face([(a, y, d), (b, y, d), (b, y, c), (a, y, c)], color, vary=vary)
    k.box(x0, x1, y - deep, y, z0, z1, tint(color, .8), 'bt')


def lamp(k, x, z, y=0, h=8, arm=1.6, yaw=0):
    with k.at(x, z, yaw, y):
        k.box(-.3, .3, 0, .4, -.3, .3, '8c8d88')
        k.post(0, 0, .09, .4, h, '6d757a', 6, False, r1=.06)
        k.box(-.06, .06, h - .1, h, -.05, arm, '6d757a', '')
        k.box(-.16, .16, h - .16, h - .06, arm - .5, arm + .2, 'e9e4d2', 't', glow=True)


def seams(k, x0, x1, z0, y0, z1, y1, color, step=1.2, thick=.3, out=(0, 1, 0), soffit='cbbda6'):
    """Sloped sheet roof between a front line (z1, y1) and a back line (z0, y0) with standing seams."""
    n = max(1, round((x1 - x0) / step))
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        k.face([(a, y1, z1), (b, y1, z1), (b, y0, z0), (a, y0, z0)], [color, color, tint(color, .9), tint(color, .9)], out, vary=.04)
        if i:
            k.beam((a, y1 + .05, z1), (a, y0 + .05, z0), .07, .12, tint(color, 1.12), ends=False)
    k.face([(x0, y1 - thick, z1), (x1, y1 - thick, z1), (x1, y0 - thick, z0), (x0, y0 - thick, z0)], soffit, (0, -1, 0))
    for x, o in ((x0, -1), (x1, 1)):
        k.face([(x, y1 - thick, z1), (x, y0 - thick, z0), (x, y0, z0), (x, y1, z1)], tint(color, 1.1), (o, 0, 0))


ROOF, WHITE, WOOD, STONE = '69757c', 'dcdcd6', '99714c', 'a69f93'


def stall(k, x, w, z, board, awning):
    """Open snack counter: hatch, shelf, menu light and striped awning."""
    a, b = x - w / 2, x + w / 2
    k.box(a, b, 0, 1.02, z, z + .55, '8a6545', 'bn', top='c9c6bd', foot='5d4632')
    for i in range(4):
        u = a + (b - a) * (i + .5) / 4
        k.box(u - .28, u + .28, 1.02, 1.3, z + .08, z + .42, ['b9793a', 'c9a35a', 'd6d0c0', '8e4a2c'][i], 'bn')
    k.face([(a, 1.02, z + .03), (b, 1.02, z + .03), (b, 2.6, z + .03), (a, 2.6, z + .03)], ['3a2f28', '3a2f28', '6b5842', '6b5842'])
    k.face([(a + .1, 2.05, z + .06), (b - .1, 2.05, z + .06), (b - .1, 2.55, z + .06), (a + .1, 2.55, z + .06)], 'd8c79a', glow=True)
    n = max(4, round(w / .45))
    for i in range(n):
        u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
        c = awning if i % 2 else 'e6e3da'
        k.face([(u, 2.62, z + 1.5), (v, 2.62, z + 1.5), (v, 3.1, z + .05), (u, 3.1, z + .05)], c, (0, 1, .3))
        k.face([(u, 2.4, z + 1.5), (v, 2.4, z + 1.5), (v, 2.62, z + 1.5), (u, 2.62, z + 1.5)], tint(c, .9))
    k.box(a, b, 3.18, 3.86, z, z + .16, board, 'bn')
    k.face([(a + .3, 3.32, z + .18), (b - .3, 3.32, z + .18), (b - .3, 3.7, z + .18), (a + .3, 3.7, z + .18)], tint(board, 1.7), glow=True)
    m = max(2, int(w / .75))
    for i in range(m):
        u = a + .55 + (w - 1.1) * i / (m - 1)
        k.box(u - .16, u + .16, 3.4, 3.62, z + .18, z + .21, 'f2efe4', 'bnt')


def table(k, x, z, y=0):
    k.box(x - .75, x + .75, y + .68, y + .74, z - .4, z + .4, 'a7825a', '')
    k.box(x - .05, x + .05, y, y + .68, z - .3, z + .3, '4d5256', 'bt')
    for s in (-1, 1):
        k.box(x - .75, x + .75, y + .4, y + .46, z + s * .78 - .16, z + s * .78 + .16, 'a7825a', '')
        k.box(x - .5, x + .5, y, y + .4, z + s * .78 - .04, z + s * .78 + .04, '4d5256', 'bt')


GREEN, BLUE, BROWN = '4f8a63', '3f6695', '9a6a4a'


def flat(k, x0, x1, z0, z1, h, wall=WHITE, deck=GREEN, base=-4, rim=.5, skip=''):
    """Plain block with a coated flat roof inside a pale parapet."""
    k.box(x0, x1, base, h + rim, z0, z1, wall, 'bt' + skip, foot=tint(wall, .82))
    k.face([(x0, h + rim, z1), (x1, h + rim, z1), (x1, h + rim, z0), (x0, h + rim, z0)], 'dfe1dc', (0, 1, 0))
    k.face([(x0 + .5, h + rim + .02, z1 - .5), (x1 - .5, h + rim + .02, z1 - .5), (x1 - .5, h + rim + .02, z0 + .5), (x0 + .5, h + rim + .02, z0 + .5)], deck, (0, 1, 0))


def plant(k, x, z, w, y):
    k.box(x - w / 2, x + w / 2, y, y + 1.6, z - 1.1, z + 1.1, 'b3b7b6', 'b', vary=.06)
    for j in range(3):
        k.box(x - w / 2 + .2, x + w / 2 - .2, y + .4 + j * .35, y + .55 + j * .35, z + 1.1, z + 1.14, '5b6266', 'btn')


def hall(k):
    # Plan and roof colours follow the satellite picture: green flat roofs, a raised brown strip, blue sheet lean-tos.
    k.box(-40.3, 46, -6, .3, -16.6, 7, '8d877c', 'bt')
    flat(k, -39, -5.5, -16.4, 6.6, 5.2)
    flat(k, -5.5, 33, -17, 6.8, 5.4)
    flat(k, 33, 46.2, -2, 6.8, 4.9, deck='c9cdcb')
    for z in (-7, ):
        k.box(-39, -5.5, 5.6, 6, z - .3, z + .3, 'dfe1dc', 'b')
    for i in range(18):
        a = -36.5 + i * 3.9
        k.box(a - .9, a + .9, 2.4, 3.7, -17.1 if a > -5.5 else -16.5, -16.4, '46565f', 'bts')
    # Raised strip over the food hall: clerestory below, brown boarded fascia with the name above.
    k.box(-6, 35, 5.4, 9.2, -6.4, -2, BROWN, 'b', top='7a6256', foot='855a3e')
    for i in range(16):
        a = -5.6 + i * 2.55
        k.face([(a, 6.2, -1.97), (a + 2.3, 6.2, -1.97), (a + 2.3, 7.1, -1.97), (a, 7.1, -1.97)], ['3b5868', '44606e', 'a99868'][i % 3], (0, 0, 1), i % 3 == 2)
    sign(k, '횡성휴게소', 9, 7.35, -1.92, 1.5, 'f3f3ee', True, 1.2, .13)
    # Blue sheet roof over the walk along the front, on pale V columns.
    seams(k, -23, 23, 6.7, 5.7, 13.2, 4.7, BLUE, 2.3, .3)
    k.box(-23, 23, 4.35, 4.75, 13.2, 13.32, 'cfd2cf', '', top=WHITE)
    k.box(-23, 23, 4.3, 4.36, 13.1, 13.3, 'f3dfae', 'n', glow=True)
    for x in (-20, -13.4, -6.8, -.2, 6.4, 13):
        for t in (-1, 1):
            k.beam((x, .2, 12.2), (x + t * .8, 4.5, 12.5), .2, .24, 'dcdcd4', ends=False)
        k.box(x - .4, x + .4, 0, .5, 11.8, 12.6, '918d84', 'b')
    k.box(-23, -5.5, 5.72, 6.2, 4.2, 7.2, 'e6e8e5', 'b')
    # Glass front with two vestibules.
    glazing(k, -5, 20, .3, 4.3, 6.82, 14, (2.7,), lit=.7, room='8d8266')
    for x in (.5, 12):
        k.box(x - 2.4, x + 2.4, .3, 3.1, 6.8, 9, '3f5a69', 'bts', foot='263842')
        glazing(k, x - 2.4, x + 2.4, .3, 2.7, 9, 4, (1.2,), lit=1, room='a99868')
        k.box(x - 2.6, x + 2.6, 2.7, 3.2, 6.8, 9.35, 'd0d2ce', 'n', top='a9adab', foot='c0c2be')
    boards = ['9b3b2a', '2f6a4d', 'b5812c', '34548a']
    for i in range(4):
        stall(k, -24.4 + i * 4.9, 4.4, 6.62, boards[i], boards[i])
    # Taller front pavilion at the west end.
    flat(k, -39.2, -28, -.2, 10.2, 7.6, wall='d3d0c6', deck='7f9a86')
    glazing(k, -38.4, -28.8, .4, 6.6, 10.22, 6, (2.7, 4.6), lit=.5)
    # Blue lean-tos at the west side, at the back and in the east yard.
    k.box(-46.4, -39.2, -5, 3.4, -7, 11, 'b1aca0', 'bt', vary=.03)
    k.box(-46.8, -39.2, 3.4, 3.9, -7.4, 11.4, BLUE, 'b')
    k.box(-39.8, -9.3, -5, 3.4, -21.5, -17, 'b1aca0', 'bt', vary=.03)
    seams(k, -40.2, -8.9, -22, 3.2, -16.6, 4.1, '7f9ab8', 2.6)
    k.box(33.3, 40.2, -5, 3.4, -20, -2, 'b7b2a6', 'bt')
    k.box(33, 42, 3.4, 3.8, -20.4, -2, '5d86ab', 'b')
    k.box(-57, -43.6, -6, 2.4, -14.4, -8.8, 'b7b2a6', 'b', top='92a7bd')
    for x, z, w in ((-24, -9, 3.4), (6, -11.5, 3), (-14, -12, 2.6), (13, -12, 4), (24, -12, 4)):
        plant(k, x, z, w, 5.7)


def east(k):
    # White arcade between two more green roofed blocks, behind a long white wall.
    k.box(46.2, 48.4, -5, 5.6, -15, 6.8, 'dfe0dc', 'b')
    flat(k, 48.4, 71, -12.6, -1.4, 4.6, base=-5)
    flat(k, 48.4, 67.4, 7.2, 16.6, 4.6, base=-5, wall='c9c4b8')
    slab(k, 46, 76, -1.4, 18.4, .1, 'aca79c', (6, 4), 5)
    k.box(46.5, 78, 4.9, 5.3, -1.2, 7, 'eceeeb', '')
    for x in range(52, 78, 5):
        for z in (-.8, 6.6):
            k.post(x, z, .11, .1, 4.9, 'c9ccca', 6, False)
    for i in range(5):
        k.box(50.6 + i * 3.4, 52.4 + i * 3.4, 2.6, 3.7, 16.6, 16.66, '596b75', 'bn')
    for x, c in ((54.5, '2c5b94'), (62, 'a9414a')):
        k.box(x - .9, x + .9, .1, 2.4, 16.6, 16.7, '2c2a28', 'bn')
        k.box(x - 1.1, x + 1.1, 4, 4.5, 16.62, 16.8, c, 'bn')


def carport(k, x0, x1, z0, z1, y=0):
    """Parking bays under a long roof of dark solar panels."""
    n = round((x1 - x0) / 4.4)
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
        k.face([(a + .08, y + 3.1, z1), (b - .08, y + 3.1, z1), (b - .08, y + 4.4, z0), (a + .08, y + 4.4, z0)], '34505f', (0, 1, .1), vary=.08)
    k.face([(x0, y + 4.3, z0), (x1, y + 4.3, z0), (x1, y + 3, z1), (x0, y + 3, z1)], '7f888c', (0, -1, 0))
    k.box(x0, x1, y + 2.94, y + 3.12, z1 - .02, z1 + .08, 'c3c8c8', '')
    k.box(x0, x1, y + 4.24, y + 4.42, z0 - .08, z0 + .02, 'c3c8c8', '')
    m = max(2, round((x1 - x0) / 8.4))
    for i in range(m + 1):
        x = x0 + .6 + (x1 - x0 - 1.2) * i / m
        k.box(x - .13, x + .13, y - 3, y + 3.6, (z0 + z1) / 2 - .13, (z0 + z1) / 2 + .13, '9aa2a4', 'bt')
        k.beam((x, y + 3.05, z1 - .4), (x, y + 4.2, z0 + .4), .14, .16, '9aa2a4', ends=False)


def restrooms(k):
    # The low block in front of the west wing.
    x0, x1, z0, z1 = 20.2, 46, 7, 16.4
    k.box(x0, x1, -6, .3, z0, z1, '8d877c', 'btn')
    k.box(x0, x1, .3, 4.3, z0, z1, STONE, 'btn', foot='857e73')
    for i in range(9):
        for j in range(4):
            a, b, y = x0 + (x1 - x0) * i / 9, x0 + (x1 - x0) * (i + 1) / 9, .3 + j
            off = .02 if (i + j) % 2 else .05
            k.face([(a + .03, y + .03, z1 + off), (b - .03, y + .03, z1 + off), (b - .03, y + .97, z1 + off), (a + .03, y + .97, z1 + off)], STONE, vary=.12)
    k.box(x0 - .8, x1 + .8, 4.3, 4.9, z0 - .2, z1 + 1.6, 'e9ebe8', '', top='e6e8e5', foot='a9adab')
    k.box(x0 - .8, x1 + .8, 4.24, 4.3, z1 + 1.2, z1 + 1.4, 'f3dfae', 't', glow=True)
    for x, c in ((26, '2c5b94'), (33.2, '7a7f82'), (40.4, 'a9414a')):
        w = 2.3 if x != 33.2 else 1.1
        k.box(x - w, x + w, .3, 3.2, z1 - .2, z1 + .08, '2c2a28', 'bn', foot='1b1a19')
        k.box(x - w, x - w + .7, .3, 3, z1 + .02, z1 + .3, c, 'bn')
        k.box(x - w - .15, x + w + .15, 3.2, 3.95, z1 + .05, z1 + .22, c, 'bn')
        # Plain standing figure on each entrance board.
        k.box(x - .1, x + .1, 3.32, 3.62, z1 + .22, z1 + .26, 'f3f2ea', 'bn', glow=True)
        k.lathe([(.001, 3.68), (.075, 3.75), (.001, 3.83)], 'f3f2ea', 6, x, z1 + .25, glow=True)
    for i in range(6):
        a = x0 + 2.4 + i * 4.2
        k.box(a - .8, a + .8, 3.3, 3.9, z1 + .02, z1 + .06, '596b75', 'bn') if i not in (1, 3, 5) else None


def forecourt(k):
    slab(k, -41, 46, 7, 18.4, .14, 'aca79c', (15, 3), 4)
    k.box(-41, 76, .02, .2, 18.4, 18.7, 'c5c2b8', 'b')
    slab(k, -38, 76, 18.7, 51, .06, '55585a', (13, 5), 4, .07)
    bays(k, -32, 74, 27, 5, .06, step=2.65, fill=.3, yaw=pi)
    for x0, x1 in ((-35.5, 8), (25, 75.5)):
        bays(k, x0, x1, 41.4, 5, .06, step=2.9, fill=.2, yaw=pi)
        carport(k, x0, x1, 36, 47, .06)
        carport(k, x0, x1, 54, 65, -.2)
    for x in (-15, 17, 41):
        lamp(k, x, 33, .06, 9)
    # Pale crossings between the rows, as laid in the car park.
    for x, w in ((-35, 3.4), (-16.6, 5), (15.8, 3.6), (41, 6)):
        k.face([(x - w / 2, .09, 34), (x + w / 2, .09, 34), (x + w / 2, .09, 28), (x - w / 2, .09, 28)], 'b3a68c', (0, 1, 0))
    for x in (-36, -31):
        table(k, x, 14.8, .14)
        k.post(x, 14.8, .03, .8, 2.9, 'd8d8d2', 5, False)
        k.lathe([(1.7, 2.45), (.02, 3.05)], 'b5523c' if x < -33 else '3f7a5b', 8, x, 14.8)
        k.lathe([(.02, 3.0), (1.7, 2.42)], '6b655a', 8, x, 14.8)
    for x in range(-12, 18, 5):
        k.post(x, 17.9, .07, .14, .95, 'c9b24a', 6)


if __name__ == '__main__':
    kit = Kit('Hoengseong Service Area', (.95, .76, .46), seed=17)
    hall(kit)
    restrooms(kit)
    east(kit)
    forecourt(kit)
    kit.save('rest-hoengseong')
