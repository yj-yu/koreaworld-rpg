"""Seoul Arts Center - Music Hall, Seoul Calligraphy Art Museum and World Music Fountain.

Build from the repository root with Blender 4.3.2, Pillow, Noto Sans CJK and Node.
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_a69_seoul_arts_center.py -- out/seoul-arts-center.glb
node scripts/compress-heroes.mjs out/seoul-arts-center.glb

seoul-arts-center at 37.478695, 127.011852. Origin height 76.88 m, ry 0.34.
The north wing is the Music Hall. The round Opera House is 179 m farther
east in this frame. See gen_seoul_arts_opera.py for that building and the road entrance.
The sloping forecourt and lamps use the original layout in sac_frontage.py.
Source checks 2026-12-16, undated photos unless noted:
https://www.sac.or.kr/site/main/welcome/welcome (campus key and orientation)
https://www.sac.or.kr/site/main/content/spaceGuideMap (rounded hall and roof fan)
https://www.sac.or.kr/site/main/content/musicSquare (daytime eaves, night lighting)
https://www.sac.or.kr/site/main/content/musicFountain (nozzles and illuminated spray)
https://www.sac.or.kr/site/main/content/stairsSquare (plaza terraces)
https://korean.visitseoul.net/attractions/SeoulCalligraphyMuseum/KOPx6grff
(2025 listing updated 2026, central drum, glazed ground storey and entrance)
https://en.wikipedia.org/wiki/File:Seoul_Arts_Center.jpg (2009, south foyer)
https://commons.wikimedia.org/wiki/File:Korea-Seoul.Arts.Center-02.jpg (2006, east eaves)
https://commons.wikimedia.org/wiki/File:Seoul_Arts_Center_10.JPG (2014, retaining wall)
https://commons.wikimedia.org/wiki/File:Seoul_Arts_Center_12.JPG (2014, west approach)
Footprint references from OpenStreetMap contributors, ODbL:
https://www.openstreetmap.org/copyright and /way/303947127, /way/321947902,
/way/486208518, /way/486208519, /way/485885917. Use the existing chunk for
the low pavilion #4 and actual game height tiles for the surrounding grade.

All surfaces are painted procedurally. Architectural dimensions, tile pitch,
western service elevations, roof equipment, reflections and lighting are
estimated. The stepped fountain and stone plinths accommodate the game's
interpolated topography. The prints are original. Relief artworks and trade signs are omitted.
"""
from functools import lru_cache
from math import ceil, cos, floor, hypot, pi, radians, sin, sqrt
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory
import json
import struct
import subprocess
import sys

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
ROOT = Path.cwd()
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from gen_seoul_city_hall import Batch, TILES, UV, UP  # noqa: E402


DOWN = (0, -1, 0)
FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
MUSIC = 2987.011809461575, 76.88, 9741.964749999546
OPERA = 3153.9586865187684, 75.65882034015603, 9677.328005858706
C, S = cos(.34), sin(.34)
TAU = 2*pi
EXTENTS = {}
STAIR_PLANS = []


def plan_point(x, z):
    """Platforms use east/south offsets from the pivot, not rotated mesh axes."""
    return round(C*x+S*z, 5), round(C*z-S*x, 5)


def local(x, z, origin):
    dx, dz = x-origin[0], z-origin[2]
    return dx*C-dz*S, dx*S+dz*C


@lru_cache(None)
def heights(tx, tz):
    data = (ROOT / f'public/chunks/height_{tx}_{tz}.bin').read_bytes()
    assert data[:4] == b'HDEM'
    g, n, halo = struct.unpack_from('<HHH', data, 10)
    return g, n, halo, struct.unpack_from(f'<{n*n}h', data, 16)


def ground(u, v, origin=MUSIC):
    x, z = origin[0]+u*C+v*S, origin[2]-u*S+v*C
    tx, tz = floor(x/1000), floor(z/1000)
    g, n, halo, h = heights(tx, tz)
    a, b = (x-1000*tx)/g+halo, (z-1000*tz)/g+halo
    i, j = int(a), int(b)
    s, t = a-i, b-j
    k = j*n+i
    A, B, F, G = h[k], h[k+1], h[k+n], h[k+n+1]
    y = A+(B-A)*s+(F-A)*t if s+t < 1 else G+(F-G)*(1-s)+(B-G)*(1-t)
    return .1*y-origin[1]


def footprint(index, origin):
    """Wind the decoded in-game walls so their exteriors face the viewer."""
    source = """
    import {readFileSync} from 'node:fs';
    import {decodeChunk} from './src/chunk-decode.js';
    const ch=decodeChunk(readFileSync('public/chunks/c_6_19.bin'));
    const b=ch.buildings[Number(process.argv[1])];
    console.log(JSON.stringify(Array.from(b.pts)));
    """
    a = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', source, str(index)], cwd=ROOT))
    pts = [local(x, z, origin) for x, z in zip(a[::2], a[1::2])]
    if sum(x*v-z*u for (x, z), (u, v) in edges(pts)) > 0:
        pts = pts[:1]+pts[:0:-1]
    return pts


def rgb(c, delta=0):
    if isinstance(c, str):
        c = bytes.fromhex(c.lstrip('#'))
    return tuple(max(0, min(255, round(v+delta))) for v in c)


def atlas(east=False):
    """One generated colour texture plus a separate map for night illumination."""
    size = 1024
    maps = Image.new('RGB', (size, size), '#7d7770'), Image.new('RGB', (size, size))
    rnd = Random(7382)

    def place(key, x, y, w, h, base, glow='#000000'):
        TILES[key] = ((x+.5)*512/size, (size-y-h+.5)*512/size)
        EXTENTS[key] = (w-1)*512/(size*57), (h-1)*512/(size*57)
        # Extrude four texels around each painted patch for trilinear filtering.
        pair = [Image.new('RGB', (w, h), col) for col in (base, glow)]

        def commit():
            for sheet, tile in zip(maps, pair):
                sheet.paste(tile, (x, y))
                for j in range(1, 5):
                    sheet.paste(tile.crop((0, 0, w, 1)), (x, y-j))
                    sheet.paste(tile.crop((0, h-1, w, h)), (x, y+h-1+j))
                for j in range(1, 5):
                    sheet.paste(sheet.crop((x, y-4, x+1, y+h+4)), (x-j, y-4))
                    sheet.paste(sheet.crop((x+w-1, y-4, x+w, y+h+4)), (x+w-1+j, y-4))

        return ImageDraw.Draw(pair[0]), ImageDraw.Draw(pair[1]), commit

    # Pale panelled granite and a coarser retaining course. The small patches
    # of uneven soot directly under each horizontal joint soften at distance.
    for k, (key, col, w, h) in enumerate([
        ('ashlar', '#d9d1c7', 24, 16), ('granite', '#b5a99a', 32, 16),
        ('fluted', '#dbd4c7', 12, 24), ('base', '#91877b', 48, 24),
        ('paving', '#cbc4b9', 24, 24),
    ]):
        d, n, commit = place(key, 6+k*204, 6, 192, 192, col)
        for j in range(0, 192, h):
            for i in range(0 if k != 3 or j % 48 else -w//2, 192, w):
                colour = rgb(col, rnd.choice([-5, -3, 0, 0, 2, 4]))
                d.rectangle((i, j, i+w-1, j+h-1), colour)
                d.line((i, j, i+w-1, j), rgb(colour, -34 if k != 3 else -54))
                d.line((i, j+1, i, j+h-1), rgb(colour, -23))
                d.line((i+1, j+h-1, i+w-1, j+h-1), rgb(colour, 7))
                if k in (1, 3):
                    for _ in range(4):
                        x, y = i+rnd.randint(1, w-3), j+rnd.randint(2, h-2)
                        d.line((x, y, x+rnd.randint(0, 2), y), rgb(colour, rnd.choice([-15, 11])))
                if k == 3:
                    d.line((i+1, j+1, i+w-1, j+1), rgb(colour, -22))
                    d.line((i+1, j+2, i+w-1, j+2), rgb(colour, 16))
        if k == 2:
            # A warm wash on the Opera House parapet. Subtler violet and
            # amber uplights on the tall fan above the Music Hall foyer.
            for j in range(192):
                if east:
                    c = (87-j//4, 63-j//5, 43-j//6)
                    n.line((0, j, 191, j), c)
                else:
                    violet = 47+j//17, 36+j//23, 78+j//9
                    amber = 72+j//10, 61+j//13, 35+j//19
                    for col in range(0, 192, 3):
                        mix = max(0, min(1, (col-38)/111))
                        c = tuple(round((1-mix)*a+mix*b) for a, b in zip(violet, amber))
                        n.line((col, j, col+2, j), c)
        commit()

    # Four window leaves per bay. Reflected horizon, deep mullions and
    # interior ledges read separately even when the night pass is off.
    for k, key in enumerate(('foyer', 'door', 'bay', 'ribbon', 'sky')):
        w, h = 192, 216
        d, n, commit = place(key, 6+204*k, 210, w, h, '#233c44')
        cold, warm = ('#71939c', '#43585f'), ('#a27851', '#574339')
        for col in range(4):
            x = col*48
            bias = (-10, 2, -4, 5)[col]
            for j in range(0, h, 4):
                shade = 5*round((h-j)/22)-13+bias
                palette = cold if k != 0 else warm
                colour = rgb(palette[k == 1 or j > (65 if k == 0 else 119)], shade)
                d.rectangle((x, j, x+47, j+3), colour)
                if k == 0 and j > 72:
                    for q in range(4):
                        u = x+q*12
                        v = (j//8+q*7+col*3) % 13
                        d.rectangle((u, j, u+11, j+3), rgb(colour, v-6))
                if k == 3 and j > 65:
                    d.line((x+6, j, x+6, j+3), rgb(colour, 12))
            if k in (0, 1, 2) or k == 3 and col in (1, 2):
                a = ['#cf8a4a', '#a97b50', '#a06f39', '#614730'][k]
                e = ['#754023', '#6a492d', '#402b20', '#382519'][k]
                if k == 1 and east:
                    a, e = '#90b9d9', '#365779'
                for y in range(0, h, 4):
                    t = y/h
                    cc = tuple(round((1-t)*p+t*q) for p, q in zip(rgb(a), rgb(e)))
                    n.rectangle((x, y, x+47, y+3), rgb(cc, bias))
                if k != 3:
                    for y in (14, 22, 34):
                        d.rectangle((x+5, y, x+43, y+1), '#928578')
                        n.rectangle((x+5, y, x+43, y+1), '#d7c8ac' if k == 1 and east else '#fed99a')
            # A broken line of trees or buildings, reflected at grazing angles.
            for j in range(0, 48, 6):
                mid = (137 if k != 4 else 112)+rnd.randrange(-8, 8)
                # A second, lower reflection softens the skyline transition.
                if k == 0:
                    d.rectangle((x+j, mid, x+j+5, 146), rgb('#644f43', bias))
                else:
                    d.rectangle((x+j, mid, x+j+5, 146), rgb('#435a5f', bias))
                if k in (1, 2, 4):
                    d.line((x+j, mid-1, x+j+5, mid-1), rgb('#6a8488', bias))
                    for q in range(2):
                        t = j+2*q+1
                        y = 152+(7*col+j+q*3) % 17
                        d.line((x+t, y, x+t, y+3), '#455956')
            for y in ((59, 149, 185) if k in (0, 2) else (47, 195) if k == 1 else (198,)):
                d.rectangle((x, y, x+47, y+2), '#263232')
                d.line((x, y+3, x+47, y+3), '#8b9390')
                if k != 4:
                    n.rectangle((x, y, x+47, y+3), '#261d18')
            if k == 0 and col == 1:
                # Suspended crystal chandeliers, seen through the Music Hall.
                cx = x+23
                for r in range(19, 1, -2):
                    y = 64-r
                    n.ellipse((cx-r, y-r//2, cx+r, y+r//2), rgb('#cf8548', 4*(20-r)))
                for j in range(15):
                    u, y = cx+rnd.randint(-13, 13), 36+rnd.randrange(0, 13)
                    d.rectangle((u, y, u+2, y+6), '#fae0a7')
                    n.rectangle((u, y, u+2, y+6), '#fffbd6')
                d.line((cx, 0, cx, 33), '#463829', 2)
            if k == 1:
                # Paired swing leaves with brass pull, glass marking and kick.
                for p, band, handle in ((d, '#bfc0af', '#d7c49d'), (n, '#2c332c', '#795839')):
                    p.rectangle((x+3, 52, x+44, 54), band)
                    p.rectangle((x+2, 122, x+45, 124), band)
                    p.rectangle((x+1, 205, x+46, 212), band)
                    q = x+(39 if col % 2 == 0 else 8)
                    p.rectangle((q-1, 99, q+1, 157), handle)
            d.rectangle((x, 0, x+1, h-1), '#1e282a')
            d.line((x+2, 0, x+2, h-1), '#aeb4ab')
            d.line((x+47, 0, x+47, h-1), '#1e282a')
            n.rectangle((x, 0, x+2, h-1), '#020303')
            n.line((x+47, 0, x+47, h-1), '#0c0907')
        commit()

    # Seamed oxidised metal, darker hat crown, barrel vault glazing and vents.
    for k, (key, col) in enumerate([('verdigris', '#7e9995'), ('pewter', '#848c8b'),
                                   ('cap', '#3b4645'), ('bronze', '#846b60'),
                                   ('louvre', '#41494a')]):
        d, n, commit = place(key, 6+k*204, 438, 192, 144, col)
        for i in range(0, 192, 16):
            for j in range(0, 144, 12):
                cc = rgb(col, rnd.randrange(-4, 5))
                d.rectangle((i, j, i+15, j+11), cc)
                d.line((i, j, i+15, j), rgb(col, -58 if k == 4 else -23))
                d.line((i, j+1, i+15, j+1), rgb(col, 29 if k == 4 else 8))
                if k != 4:
                    d.line((i, j, i, j+11), rgb(col, -15))
                    if i % 64 == 0:
                        d.line((i+1, j, i+1, j+11), rgb(col, 14))
        if k == 1 and east:
            for _ in range(43):
                u = rnd.randrange(192)
                v = rnd.randrange(29, 91)
                c = rgb(col, rnd.choice((-34, -12, 8)))
                d.line((u, 143, u, v), c)
        commit()

    # Coffers under the sweeping eaves, with an amber wash to one side.
    for k, key in enumerate(('coffer', 'lightwell', 'coolwell', 'ripple', 'hedge')):
        d, n, commit = place(key, 6+k*204, 594, 192, 120, '#9e9386')
        if k <= 2:
            for i in range(0, 192, 16 if k == 0 else 32):
                b = i+(15 if k == 0 else 31)
                for j in range(0, 120, 4):
                    d.rectangle((i, j, b, j+3), rgb('#a79c91' if k == 0 else '#d2d0c7', j//6))
                    c = '#d49b57' if k == 0 else '#f5cfa1' if k == 1 else '#cee7ff'
                    n.rectangle((i, j, b, j+3), rgb(c, -j//2))
                for j in range(0, 120, 24):
                    d.rectangle((i, j, b, j+2), '#655f56')
                    d.line((i+1, j+3, b, j+3), '#e0dbce')
                    n.rectangle((i, j, b, j+2), '#281e12')
                d.line((i, 0, i, 119), '#615e54', 2)
                n.line((i, 0, i, 119), '#110e09', 2)
        elif k == 3:
            d.rectangle((0, 0, 191, 119), '#538384')
            n.rectangle((0, 0, 191, 119), '#1c3b43')
            for i in range(610):
                x, y = rnd.randrange(192), rnd.randrange(120)
                q = x+rnd.randrange(1, 9)
                col = rnd.choice(['#3e6c73', '#79a5a4', '#5c9295', '#a7c4b8'])
                d.line((x, y, q, y), col)
                if i % 4 == 0:
                    n.line((x, y, q, y), '#af894f' if i % 16 == 0 else '#437178')
        else:
            d.rectangle((0, 0, 191, 119), '#394633')
            for i in range(580):
                x, y = rnd.randrange(192), rnd.randrange(120)
                d.ellipse((x, y, x+rnd.randint(3, 9), y+5),
                          rgb(rnd.choice(['#7d8645', '#526132', '#455835']), -y//7))
        commit()

    # Generic text wayfinding only, typeset independently in a public font.
    names = (['예술의전당', 'Seoul Arts Center', '오페라하우스', '비타민스테이션'] if east
             else ['음악당', 'Concert Hall', '서예박물관', 'Calligraphy Art Museum'])
    for k, text in enumerate(names):
        background = '#a09787' if east else '#354f50'
        d, n, commit = place('name'+str(k), 6+255*k, 728, 243, 56, background)
        size_pt = 44
        while True:
            f = ImageFont.truetype(FONT, size_pt, index=1)
            box = f.getbbox(text)
            if box[2]-box[0] < 226 and box[3]-box[1] < 49:
                break
            size_pt -= 1
        p = ((243-box[2]-box[0])//2, (56-box[3]-box[1])//2)
        if east:
            d.text((p[0]+2, p[1]+3), text, '#4a4843', font=f)
        d.text(p, text, '#fffcf2', font=f)
        n.text(p, text, '#fff4cc', font=f)
        commit()

    swatches = [
        ('ivory', '#dfdbd2'), ('trim', '#bdb6ab'), ('shadow', '#635d55'),
        ('edge', '#263132'), ('pale', '#cbc7c1'), ('brass', '#a78e66'),
        ('rim', '#455252'), ('zinc', '#9ea9a9'), ('reveal', '#746e63'),
        ('glass', '#3e636c'), ('frost', '#90a8aa'), ('mist', '#b4c5bf'),
        ('dark', '#2e3534'), ('gasket', '#172124'), ('inlet', '#374c53'),
        ('black', '#151e20'), ('steel', '#888983'), ('weather', '#b3a995'),
        ('garden', '#445035'), ('floor', '#a1998b'),
        ('lamp', '#ffe9c0', '#ffdc9e'), ('gold', '#ffd595', '#ffba57'),
        ('soft', '#dbc6ac', '#8e623a'), ('goldline', '#c8ae80', '#e5af6d'),
        ('blue', '#c3e1ef', '#93beff'), ('azure', '#a5c9cb', '#4f9eaf'),
        ('spark', '#ecf3f1', '#fff3cf'), ('spray', '#b7d6d8', '#c7dce3'),
        ('drip', '#a2c7c9', '#d49443'), ('shadowlit', '#948577', '#5a3929'),
    ]
    for k, (name, *col) in enumerate(swatches):
        if east:
            _, _, commit = place(name, 6+44*(k % 10), 800+61*(k//10), 32, 44, *col)
        else:
            _, _, commit = place(name, 6+101*(k % 10), 800+70*(k//10), 88, 55, *col)
        commit()

    if east:
        # Two different sightlines through the street glazing. The
        # vanishing point stays behind each door bank. The ceiling strips
        # and the tiled floor continue into the revealed jambs in geometry.
        for i, key in enumerate(('lobby', 'cafe')):
            d, n, commit = place(key, 448+184*i, 800, 172, 206, '#767370', '#6f5843')
            for b, night in ((d, False), (n, True)):
                def tone(day, lit):
                    return lit if night else day
                b.rectangle((0, 0, 172, 206), tone('#484847', '#54504a'))
                b.polygon([(0, 0), (172, 0), (134, 56), (39, 56)], tone('#979a94', '#cebba1'))
                b.rectangle((0, 148, 172, 206), tone('#7b7976', '#a8907c'))
                for u in range(-82, 249, 32):
                    a = round(86+.49*(u-86))
                    b.line((a, 148, 86+(u-86)*2, 206), tone('#666158', '#473527'))
                    if (u+82) % 64 == 0:
                        b.line((a, 54, u, 0), tone('#eaebd9', '#fff8e6'), 3)
                for v in (11, 32, 45):
                    b.rectangle((0, v, 172, v+1), tone('#747269', '#6d5840'))
                    for x in (17, 51, 87, 121, 155):
                        x = round(86+(x-86)*(1-v/110))
                        b.ellipse((x-4, v-4, x+3, v), tone('#ffffe7', '#fffffd'))
                for v in (153, 164, 183):
                    b.line((0, v, 172, v), tone('#65625b', '#533c2b'))
                for a in (5, 48, 91, 134):
                    b.rectangle((a, 56, a+35, 144), tone('#5a5854', '#ac8f75'))
                    b.rectangle((a+2, 61, a+34, 77), tone('#d8c6a1', '#fff6df'))
                    b.line((a+4, 78, a+32, 78), '#6f6652', 2)
                    b.line((a+17, 79, a+17, 143), tone('#4e4944', '#4d3723'), 2)
                    b.rectangle((a+5, 85, a+11, 117), tone('#9c8667', '#d78c64'))
                    if i:
                        b.rectangle((a-4, 112, a+35, 124), tone('#70574b', '#402910'))
                        for x in (-1, 11, 23):
                            b.line((a+x, 109, a+x, 150), tone('#423a35', '#171211'), 4)
                            b.line((a+x, 127, a+x+10, 127), tone('#574939', '#27190c'), 3)
                    else:
                        b.polygon([(a+4, 149), (a+28, 149), (a+34, 170), (a-2, 170)],
                                  tone('#978d79', '#946f4c'))
                if not night:
                    b.line((5, 0, 5, 204), '#738783', 6)
                    b.line((151, 0, 151, 94), '#829596', 2)
                else:
                    b.line((2, 44, 171, 44), '#fff0cc', 3)
                b.rectangle((0, 117, 171, 121), tone('#889796', '#634838'))
                for x in range(1, 172, 7):
                    b.line((x, 119, x+2, 119), tone('#eceae0', '#e0cba7'), 2)
            commit()

        # An original, unlettered score in the semicircular display.
        d, n, commit = place('score', 816, 800, 192, 86, '#613c4f', '#2d1722')
        for x in range(192):
            for v in range(2):
                b = n if v else d
                col = rgb('#762e53' if v else '#ad5663', 9*sin(.05*x)+7*cos(.28*x))
                b.line((x, 0, x, 85), col)
        for j in range(17):
            points = [(x, 33+.91*j+(10+j*.8)*sin(.047*x+.07*j)) for x in range(192)]
            d.line(points, '#9f625e' if j % 4 else '#edc38e')
            n.line(points, '#842c35' if j % 4 else '#ffbd74')
        for b in (d, n):
            b.ellipse((79, 18, 113, 52), '#f6dcb0')
            for x in range(27, 173, 8):
                b.rectangle((x, 68, x+5, 87), '#ac7b5c')
                b.line((x, 69, x, 82), '#ffc981')
        commit()

        d, n, commit = place('programme', 816, 896, 92, 112, '#91624a', '#9d5b3f')
        for b in (d, n):
            b.rectangle((0, 0, 91, 40), '#ecbf7a')
            b.ellipse((18, 13, 66, 59), '#fff0bb')
            for j in range(0, 48, 7):
                b.arc((j-45, 38+j/2, 141-j, 121+j/2), 180, 354, '#efd9a8', 2)
            b.rectangle((0, 86, 91, 111), '#785342')
            for x in (8, 35, 63):
                b.rectangle((x, 91, x+18, 104), '#fbe2b1')
        commit()
    return [p.quantize(colors=(192 if i == 0 else 96), dither=Image.Dither.NONE)
            for i, p in enumerate(maps)]


class Sheet(Batch):
    def face(self, pts, key, normal, uv=UV):
        w, h = EXTENTS[key]
        super().face(pts, key, normal, [(u*w, v*h) for u, v in uv])


stone = Sheet('ArtsGranite', .78, .045, False)
metal = Sheet('ArtsStandingSeam', .49, .39, False)
glass = Sheet('ArtsFoyer_glow', .21, .28, True)
light = Sheet('ArtsCanopy_glow', .71, .06, True)
BATCHES = stone, metal, glass, light


def save(out, maps):
    out.parent.mkdir(parents=True, exist_ok=True)
    out.with_suffix('.steps.json').write_text(json.dumps(STAIR_PLANS, separators=(',', ':')) + '\n')
    total = 0
    with TemporaryDirectory(dir=out.parent) as folder:
        images = []
        for tex, name in zip(maps, ('ArtsSurfaces', 'ArtsLight')):
            path = Path(folder)/(name+'.png')
            tex.save(path, optimize=True)
            print(name, path.stat().st_size)
            images.append(bpy.data.images.load(str(path)))
        for m in BATCHES:
            if not m.polygons:
                continue
            m.finish(images)
            count = sum(len(p)-2 for p in m.polygons)
            print(m.label, count)
            total += count
        print('Triangles', total)
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
                                  export_animations=False, export_cameras=False, export_lights=False)


def edges(pts):
    return zip(pts, pts[1:]+pts[:1])


def interval(a, b, n):
    return [a+(b-a)*i/n for i in range(n+1)]


def crop(x=0, y=0, w=1, h=1):
    return [(x+u*w, y+v*h) for u, v in UV]


def lift(xz, y):
    return xz[0], y, xz[1]


def radial(x, z, r, a):
    return x+r*sin(a), z-r*cos(a)


def loop(x, z, r, n):
    return [radial(x, z, r, -TAU*i/n) for i in range(n)]


def cap(p, y, key, batch=stone, normal=UP):
    """Planar fill for a convex polygon or a polygon with a visible centre."""
    x0, x1 = min(x for x, z in p), max(x for x, z in p)
    z0, z1 = min(z for x, z in p), max(z for x, z in p)
    c = sum(x for x, z in p)/len(p), sum(z for x, z in p)/len(p)
    for a, b in edges(p):
        points = [a, b, c]
        uv = [((x-x0)/(x1-x0), (z-z0)/(z1-z0)) for x, z in points]
        batch.face([lift(q, y) for q in points], key, normal, uv)


class Wall:
    """u runs towards the viewer's right. d measures outward from the wall."""
    def __init__(self, p, q):
        self.x, self.z = p
        dx, dz = q[0]-self.x, q[1]-self.z
        self.w = hypot(dx, dz)
        self.c, self.s = dx/self.w, dz/self.w
        self.n = -self.s, 0, self.c

    def xy(self, u, d=0):
        return self.x+u*self.c-d*self.s, self.z+u*self.s+d*self.c

    def p(self, u, y, d=0):
        return lift(self.xy(u, d), y)

    def face(self, a, b, y, h, d, key, batch=stone, uv=UV):
        batch.face([self.p(a, y, d), self.p(b, y, d), self.p(b, h, d), self.p(a, h, d)],
                   key, self.n, uv)

    def tiles(self, a, b, y, h, d, key='ashlar', batch=stone, dx=10, dy=8):
        nx, ny = max(1, ceil((b-a)/dx)), max(1, ceil((h-y)/dy))
        xs, ys = interval(a, b, nx), interval(y, h, ny)
        uv = crop(w=min(1, (b-a)/(dx*nx)*1.08), h=min(1, (h-y)/(dy*ny)*1.08))
        for l, r in zip(xs, xs[1:]):
            for lo, hi in zip(ys, ys[1:]):
                self.face(l, r, lo, hi, d, key, batch, uv)

    def soffit(self, a, b, y, d, e, key, batch=stone, normal=DOWN, uv=UV):
        batch.face([self.p(a, y, d), self.p(b, y, d), self.p(b, y, e), self.p(a, y, e)],
                   key, normal, uv)

    def jamb(self, u, y, h, d, e, side, key='shadow', batch=stone):
        batch.face([self.p(u, y, d), self.p(u, y, e), self.p(u, h, e), self.p(u, h, d)],
                   key, (self.c*side, 0, self.s*side))

    def band(self, a, b, y, h, d, e, key, batch=stone, ends=False, underside='shadow',
             underside_batch=stone, lid='trim', lid_batch=stone):
        self.face(a, b, y, h, e, key, batch)
        self.soffit(a, b, y, d, e, underside, underside_batch)
        self.soffit(a, b, h, d, e, lid, lid_batch, UP)
        if ends:
            self.jamb(a, y, h, d, e, -1, key, batch)
            self.jamb(b, y, h, d, e, 1, key, batch)

    def post(self, u, width, y, h, d, e, key, batch=stone):
        a, b = u-width*.5, u+width*.5
        self.face(a, b, y, h, e, key, batch)
        self.jamb(a, y, h, d, e, -1, key, batch)
        self.jamb(b, y, h, d, e, 1, key, batch)

    def reveal(self, a, b, y, h, d, e, key, batch=glass):
        self.face(a, b, y, h, d, key, batch)
        self.jamb(a, y, h, d, e, 1)
        self.jamb(b, y, h, d, e, -1)
        self.soffit(a, b, h, d, e, 'shadow')
        self.soffit(a, b, y, d, e, 'trim', normal=UP)


def pole(a, b, r, key, batch=metal, n=6, end=False, top=None):
    """Round or square member along an arbitrary 3D axis."""
    A, B = Vector(a), Vector(b)
    v = (B-A).normalized()
    u = v.cross(Vector(UP if abs(v.y) < .95 else (0, 0, 1))).normalized()
    w = v.cross(u)
    rings = [u*cos((i+.5)*TAU/n)+w*sin((i+.5)*TAU/n) for i in range(n)]
    outer = top if top is not None else r
    for l, t in edges(rings):
        batch.face([tuple(A+l*r), tuple(A+t*r), tuple(B+t*outer), tuple(B+l*outer)], key, tuple(l+t))
    if end:
        for p, radius, norm in [(A, r, -v), (B, outer, v)]:
            for k in range(1, n-1):
                batch.face([tuple(p+rings[i]*radius) for i in (0, k, k+1)], key, tuple(norm))


def column(p, y, h, r, capital=.85, n=12):
    pole(lift(p, y), lift(p, h-capital), r, 'pale', stone, n)
    if capital:
        pole(lift(p, h-capital), lift(p, h), r, 'ivory', stone, n, top=r+capital*.55)
        pole(lift(p, h-capital-.115), lift(p, h-capital+.04), r+.038, 'trim', stone, n)


def sweep(x, z, n, profile, a=-pi, b=pi):
    """Revolve a list of (radius, elevation, material, colour) sections.
    The material on each point covers the segment to the following point.
    Increasing height faces outward and decreasing radius faces upward.
    """
    angles = interval(a, b, n)
    for (r, y, batch, key), q in zip(profile, profile[1:]):
        R, h = q[:2]
        for t, v in zip(angles, angles[1:]):
            m = .5*(t+v)
            normal = ((h-y)*sin(m), r-R, -(h-y)*cos(m))
            batch.face([lift(radial(x, z, r, v), y), lift(radial(x, z, r, t), y),
                        lift(radial(x, z, R, t), h), lift(radial(x, z, R, v), h)],
                       key, normal)


def vault(f, cx, y, rx, ry, d, e, key, batch=metal, n=24, ends='sky', end_batch=glass):
    """Half barrel vault. The barrel runs perpendicular to the facade."""
    def point(a, off):
        return f.p(cx+rx*cos(a), y+ry*sin(a), off)

    arc = interval(0, pi, n)
    for t, v in zip(arc, arc[1:]):
        mid = (t+v)*.5
        norm = f.c*cos(mid), sin(mid), f.s*cos(mid)
        batch.face([point(t, d), point(t, e), point(v, e), point(v, d)], key, norm, crop(h=.24))
        if ends:
            for off, sign in [(d, -1), (e, 1)]:
                uv = [(.5, 0), (.5+.5*cos(t), sin(t)), (.5+.5*cos(v), sin(v))]
                end_batch.face([f.p(cx, y, off), point(t, off), point(v, off)], ends,
                               tuple(q*sign for q in f.n), uv)


def box(x0, x1, z0, z1, y, h, key, batch=stone, roof='trim', roof_batch=stone, tile=False,
        bottom=False):
    p = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]
    for a, b in edges(p):
        f = Wall(a, b)
        (f.tiles if tile else f.face)(0, f.w, y, h, 0, key, batch)
    roof_batch.face([lift(q, h) for q in p], roof, UP)
    if bottom:
        stone.face([lift(q, y) for q in p], 'shadow', DOWN)


def stairs(f, a, b, top, d, count, rise=.16, tread=.36, sides=True):
    """Open stone flight with continuous closed cheek walls at the edges."""
    # One plane quantised to these same treads. Use the outer end of the
    # run as the origin and project onto the inward normal in map space.
    end = d+count*tread
    plan = [plan_point(*f.xy(x, v)) for x, v in ((a, d), (b, d), (b, end), (a, end))]
    dx, dz = -f.n[0], -f.n[2]
    sx, sz = C*dx+S*dz, C*dz-S*dx
    ox, oz = plan_point(*f.xy((a+b)*.5, end-.0001))
    STAIR_PLANS.append(dict(pts=plan, slope=[round(top-(count-1)*rise, 5), round(sz*rise/tread, 9),
                                              -oz, round(sx*rise/tread, 9), -ox, rise]))
    for j in range(count):
        t = top-j*rise
        u = d+j*tread
        f.soffit(a, b, t, u, u+tread, 'paving', normal=UP, uv=crop(h=.08))
        f.face(a, b, t-rise, t, u+tread, 'trim')
        if sides:
            for x, sign in ((a, -1), (b, 1)):
                f.jamb(x, top-count*rise, t, u, u+tread, sign, 'granite')


# The Music Hall faces the square to the south. A single radial construction
# keeps its doors, column line, roof flashings and rounded fascia concentric.
HX, HZ, HR = 8.5, -114.3, 108
APERTURE = radians(32.4)
BAYS = 14
U = interval(-APERTURE, APERTURE, BAYS)
DECK = .14


def front(r, t):
    return HX+r*sin(t), HZ+r*cos(t)


def lobby_bay(i, t, v):
    a, b = front(HR, t), front(HR, v)
    f = Wall(a, b)
    w = f.w
    f.tiles(0, w, -11.2, DECK, 0, 'base', dx=10.8, dy=7.2)
    f.band(0, w, DECK-.28, DECK+.065, -.08, .19, 'trim')
    if 4 <= i < 10:
        # The high transparent foyer has no opaque lintel below its lights.
        f.face(0, w, DECK+.065, 3.08, 0, 'door' if 5 <= i <= 8 else 'bay', glass)
        f.face(0, w, 3.08, 8.65, 0, 'foyer', glass)
        f.face(0, w, 8.65, 10.12, 0, 'reveal')
        for k in range(1, 4):
            u = w*k/4
            f.post(u, .079, .08, 8.65, -.02, .106, 'zinc', metal)
            x = u+w/8
            if i in (5, 6, 7, 8) and k % 2:
                for g in (-1, 1):
                    q = x+g*.08
                    pole(f.p(q, .88, .162), f.p(q, 1.74, .162), .024, 'brass', metal, 5)
        f.band(0, w, 3.05, 3.17, 0, 2.08, 'zinc', metal, ends=i in (4, 9),
               underside='frost', underside_batch=glass, lid='glass', lid_batch=glass)
        f.face(0, w, 2.993, 3.05, 2.08, 'goldline', light)
        for c in range(5):
            x = w*(c+.5)/5
            pole(f.p(x, 3.05, .11), f.p(x, 3.05, 2.11), .045, 'zinc', metal, 4)
            if c % 2 == 0:
                pole(f.p(x, 5.37, .075), f.p(x, 3.17, 1.81), .032, 'steel', metal, 4)
        if i == 6:
            f.band(3.96, w-.36, 2.96, 3.91, 1.93, 2.14, 'rim', metal, ends=True)
            f.face(3.974, w-.375, 2.976, 3.895, 2.163, 'name0', light)
        if i == 7:
            f.band(.36, w-3.67, 2.96, 3.91, 1.93, 2.14, 'rim', metal, ends=True)
            f.face(.375, w-3.685, 2.976, 3.895, 2.163, 'name1', light)
    else:
        f.tiles(0, w, DECK+.065, 5.87, 0, 'ashlar')
        f.face(0, w, 5.87, 8.95, 0, 'ribbon', glass)
        f.face(0, w, 8.95, 10.12, 0, 'shadow')
        if i in (3, 10):
            # The decorative roundels are left uncarved.
            for x in (w*.27, w*.73):
                pole(f.p(x, 2.73, 0), f.p(x, 2.73, .17), .82, 'trim', stone, 18)
                pole(f.p(x, 2.73, .17), f.p(x, 2.73, .235), .74, 'ivory', stone, 18, end=True)
        if i == 12:
            f.band(2.15, w-2.15, 1.71, 1.96, -.01, 1.47, 'rim', metal, ends=True,
                   underside='lightwell', underside_batch=light)
            f.face(2.34, w-2.34, -1.472, 1.71, .212, 'door', glass)
            stairs(f, 2.13, w-2.13, -1.46, .198, 6, rise=.165, tread=.324)
            for x in (2.23, w-2.23):
                f.post(x, .24, -1.46, 1.71, -.015, .27, 'trim')
    if 4 <= i < 10:
        # Additional fluted bronze mullions at the joints between bays.
        f.post(w*.5, .15, 3.17, 8.65, .02, .18, 'rim', metal)
    if i in (5, 6, 7, 8):
        stairs(f, -.018, w+.018, DECK+.066, .18, (10, 5, 5, 7)[i-5], rise=.141, tread=.36)
    # The forward capitals flare where they carry the soffit.
    pts = [t]+([v] if i == BAYS-1 else [])
    for q in pts:
        col = front(HR+.46, q)
        y0 = min(DECK-.31, ground(*col)-.21)
        column(col, y0, 10.12, .61, 1.12)
        pole(lift(col, y0), lift(col, y0+.43), .68, 'trim', stone, 12)
    f.face(0, w, 9.71, 9.99, .02, 'soft', light)


def roof_section(a, b, normals, outer, inner, fraction=1):
    """Join two perpendicular profiles of the two rolled eave courses."""
    pieces = [
        (0, 10.08, light, 'coffer'), (4.12, 10.08, metal, 'edge'),
        (4.12, 10.29, metal, 'verdigris'), (3.87, 10.75, metal, 'verdigris'),
        (3.21, 11.37, metal, 'verdigris'), (2.16, 11.72, metal, 'rim'),
        (2.14, 11.84, metal, 'verdigris'), (1.78, 12.29, metal, 'verdigris'),
        (1.16, 12.61, metal, 'verdigris'), (.1, 12.72, metal, 'edge'),
        (.08, 12.96, metal, 'rim'), (-.28, 12.96),
    ]

    def point(p, n, d, y):
        return p[0]+n[0]*d, y, p[1]+n[1]*d

    for (d, y, mat, key), q in zip(pieces, pieces[1:]):
        D, h = q[:2]
        normal = ((h-y)*normals[0], d-D, (h-y)*normals[1])
        mat.face([point(a, outer, d, y), point(b, inner, d, y), point(b, inner, D, h),
                  point(a, outer, D, h)], key, normal, crop(w=fraction, h=min(1, hypot(h-y, D-d)/3.5)))


def side_bay(f, i, row):
    """Carved basement and glazing under the north, west and east eaves."""
    w = f.w
    ground_y = ground(*f.xy(w*.5))
    f.tiles(0, w, -17.6, -2.71, 0, 'base', dy=8.4)
    f.tiles(0, w, -2.71, 2.35, 0, 'granite')
    f.band(0, w, -2.99, -2.71, -.035, .2, 'trim')
    f.band(0, w, 2.08, 2.39, -.04, .16, 'pale')
    f.face(0, w, 2.39, 4.43, 0, 'ribbon', glass)
    f.tiles(0, w, 4.43, 8.11, 0, 'ashlar')
    f.face(0, w, 8.11, 10.1, 0, 'louvre', metal)
    if ground_y < -6.4:
        f.band(.3, w-.3, -6.04, -5.78, -.02, .23, 'trim', ends=True)
        f.face(.52, w-.52, -5.77, -3.18, .037, 'ribbon', glass)
        for u in (.48, w-.48, w*.5):
            f.post(u, .16, -5.78, -3.16, .02, .176, 'rim', metal)
    f.post(.32, .52, -16.31, 2.15, -.017, .326, 'granite')
    f.soffit(.06, .58, 2.15, -.01, .326, 'trim', normal=UP)
    if (row == 1 and i in (4, 9)) or row == 0 and i == 2 or row == 2 and i == 4:
        y0 = ground_y+.091
        f.band(.65, w-.36, y0+3.42, y0+3.83, -.01, 1.94, 'rim', metal, ends=True,
               underside='lightwell', underside_batch=light)
        f.face(.92, w-.56, y0-.04, y0+3.42, .254, 'door', glass)
        f.band(.72, w-.41, y0-1.97, y0, -.08, .61, 'granite', ends=True)
        count = 5 if row == 0 else 8
        stairs(f, .73, w-.42, y0+.014, .59, count, rise=.159, tread=.29)
        for u in (.86, w-.54):
            f.post(u, .29, y0, y0+3.42, .01, .34, 'trim')
    elif row == 1:
        # Secondary service openings set into the taller roadside stone base.
        h = -9.1 if i > 5 else -8.13
        f.face(.95, w-.82, h-2.06, h, .039, 'louvre', metal)
        f.band(.81, w-.66, h, h+.18, -.02, .23, 'trim', ends=True)
    column(f.xy(.36, .51), 2.32, 10.12, .53, .82, 10)


def mitres(path):
    """Outward angle bisector for a continuous eave or stone return."""
    walls = [Wall(a, b) for a, b in edges(path)]
    norms = []
    for i, f in enumerate(walls):
        n = walls[i-1].n
        d = 1+n[0]*f.n[0]+n[2]*f.n[2]
        norms.append(((n[0]+f.n[0])/d, (n[2]+f.n[2])/d))
    return norms


def roof_grid(path, height):
    def clip(pts, axis, threshold, direction):
        result = []
        for a, b in edges(pts):
            x = direction*(a[axis]-threshold)
            y = direction*(b[axis]-threshold)
            if x >= 0:
                result.append(a)
            if x*y < -1e-9:
                t = x/(x-y)
                result.append((a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t))
        return result

    for x in range(-55, 70, 14):
        section = clip(clip(path, 0, x, 1), 0, x+14, -1)
        for z in range(-90, 0, 12):
            part = clip(clip(section, 1, z, 1), 1, z+12, -1)
            for k in range(1, len(part)-1):
                tri = [part[i] for i in (0, k, k+1)]
                (a, b), (c, d), (e, f) = tri
                if abs((c-a)*(f-b)-(d-b)*(e-a)) > .0005:
                    metal.face([lift(q, height) for q in tri], 'verdigris', UP,
                               [((u-x)/14, (v-z)/12) for u, v in tri])


def hall():
    for i, (l, r) in enumerate(zip(U, U[1:])):
        lobby_bay(i, l, r)
    face = [front(HR, t) for t in U]
    side = [face[-1], (68.24, -83.41), (-48.03, -87.01), face[0]]
    path = list(face)
    n_bays = (6, 12, 6)
    for j, (l, r) in enumerate(zip(side, side[1:])):
        n = n_bays[j]
        f = Wall(l, r)
        xs = interval(0, f.w, n)
        for k in range(n):
            a, b = f.xy(xs[k]), f.xy(xs[k+1])
            side_bay(Wall(a, b), k, j)
            path.append(b)
    path.pop()
    nn = mitres(path)
    for i, (a, b) in enumerate(edges(path)):
        # Divide the long spans to keep the curved eave pattern at human scale.
        m = nn[(i+1) % len(nn)]
        f = Wall(a, b)
        roof_section(a, b, (f.n[0], f.n[2]), nn[i], m)
        n = 9 if i < BAYS else 5
        for j in range(n):
            u = f.w*(j+.5)/n
            v = .64+3.35*(1-j % 2*.12)
            f.post(u, .26, 9.92, 10.095, .28, v, 'trim')
            f.soffit(u-.13, u+.13, 9.92, .28, v, 'soft', light)
    # Clipped roof courses maintain the real panel pitch across the full span.
    roof_grid(path, 12.79)
    # Copper upstands and roof vents terminate beneath the higher fan.
    for x in (-42.2, 57.7):
        for z in (-72, -56, -40):
            box(x-1.7, x+1.7, z-3, z+3, 12.76, 13.42, 'louvre', metal, 'zinc', metal)
            for q in (-1.45, 1.45):
                pole((x, 13.42, z+q), (x, 13.57, z+q), 1.17, 'rim', metal, 12, True)


def fan():
    """The concert hall rises in a sloping fan, high at its convex end."""
    cx, cz = 9.3, -81.6
    ang = interval(-.622, .622, 18)

    def q(r, a):
        return cx+r*sin(a), cz+r*cos(a)

    def level(r):
        return 14.28+(r-11)*.324

    r0, r1 = 11, 65
    for i, (t, v) in enumerate(zip(ang, ang[1:])):
        a, b = q(r1, t), q(r1, v)
        f = Wall(a, b)
        f.tiles(0, f.w, 12.72, level(r1), 0, 'fluted', dx=10.6, dy=8.21)
        # Thin architectural wash over the granite. The stone behind it
        # remains a complete daylight shadow caster in the game.
        for y, h in zip((15.2, 20.6, 26.0), (20.6, 26.0, level(r1)-.28)):
            offset = min(.792, max(.015, (i-10)*.195+.015))
            f.face(-.003, f.w+.003, y, h, .019, 'fluted', light, crop(offset, 0, .191, .73))
        f.band(0, f.w, level(r1)-.28, level(r1), 0, .21, 'trim')
        g = Wall(q(r0, v), q(r0, t))
        g.face(0, g.w, 12.72, level(r0), 0, 'pale')
        metal.face([lift(q(r, alpha), level(r)) for r, alpha in
                    [(r0, t), (r0, v), (r1, v), (r1, t)]], 'pewter', UP)
        # Narrow equipment gallery tracing the high south elevation.
        inner = [q(69.3, t), q(69.3, v)]
        ff = Wall(*inner)
        ff.tiles(0, ff.w, 12.7, 17.44, 0, 'ashlar')
        if i % 5 == 1:
            ff.face(ff.w*.27, ff.w*.81, 13.4, 16.2, .036, 'ribbon', glass)
        ff.band(0, ff.w, 17.33, 17.61, -.08, .18, 'rim', metal)
        metal.face([lift(a, 17.99), lift(b, 17.99), lift(inner[1], 17.61),
                    lift(inner[0], 17.61)], 'verdigris', UP)
    for i, t in enumerate(ang[::3]):
        # Seven raised radial roof standing seams taper towards the back.
        rail = Wall(q(r0, t), q(r1, t))
        for sign in (-1, 1):
            s = .205*sign
            metal.face([rail.p(0, level(r0)-.04, s), rail.p(rail.w, level(r1)-.04, s*2),
                        rail.p(rail.w, level(r1)+.34, s*2), rail.p(0, level(r0)+.17, s)],
                       'rim', tuple(n*sign for n in rail.n))
        metal.face([rail.p(0, level(r0)+.17, -.205), rail.p(rail.w, level(r1)+.34, -.41),
                    rail.p(rail.w, level(r1)+.34, .41), rail.p(0, level(r0)+.17, .205)], 'zinc', UP)
        rail.jamb(rail.w, level(r1)-.04, level(r1)+.34, -.41, .41, 1, 'rim', metal)
    for sign in (-1, 1):
        t = ang[0] if sign < 0 else ang[-1]
        a, b = q(r0, t), q(r1, t)
        if sign > 0:
            a, b = b, a
        f = Wall(a, b)
        xs = interval(0, f.w, 6)
        for u, v in zip(xs, xs[1:]):
            lo = level(r0+u if sign < 0 else r1-u)
            hi = level(r0+v if sign < 0 else r1-v)
            ys = interval(12.7, max(lo, hi), max(1, ceil((max(lo, hi)-12.7)/8)))
            for y, h in zip(ys, ys[1:]):
                # Horizontal courses clipped at the raking roofline.
                vals = [(u, y), (v, y), (v, h), (u, h)]
                cut = []

                def margin(x, z):
                    return lo+(hi-lo)*(x-u)/(v-u)-z

                for A, B in edges(vals):
                    va, vb = margin(*A), margin(*B)
                    if va >= -1e-7:
                        cut.append(A)
                    if va*vb < -1e-7:
                        k = va/(va-vb)
                        cut.append((A[0]+k*(B[0]-A[0]), A[1]+k*(B[1]-A[1])))
                for j in range(1, len(cut)-1):
                    p = [cut[m] for m in (0, j, j+1)]
                    stone.face([f.p(*x) for x in p], 'ashlar', f.n,
                               [((x-u)/9, (z-y)/8) for x, z in p])
        g = Wall(q(65, t), q(69.3, t)) if sign < 0 else Wall(q(69.3, t), q(65, t))
        g.tiles(0, g.w, 12.74, 17.64, 0)
        pole(g.p(2.04, 16.5), g.p(2.04, 16.5, .26), .87, 'rim', metal, 18, True)
    # Projecting glazed loggia with two curved metal monitor caps.
    box(cx-9, cx+9, -17.88, -10.84, 12.77, 19.92, 'ashlar', tile=True)
    f = Wall((cx-9, -10.84), (cx+9, -10.84))
    for i in range(5):
        x = 1+i*3.2
        f.face(x, x+3.17, 13.27, 18.78, .037, 'bay', glass)
        f.post(x, .154, 13.18, 18.96, 0, .28, 'edge', metal)
    f.band(.77, 17.21, 18.81, 19.19, 0, .28, 'trim', ends=True)
    vault(Wall((cx+8.6, -11), (cx+8.6, -16.6)), 2.8, 19.92, 2.76, 2.41, -17.2, .06,
          'verdigris', n=20, ends='bay')
    box(cx-1.98, cx+1.98, -18.2, -15.25, 21.9, 27.84, 'bronze', metal,
        roof='rim', roof_batch=metal)
    vault(Wall((cx-2, -15.24), (cx+2, -15.24)), 2, 27.84, 1.98, 1.62, -3.03, 0,
          'bronze', n=18, ends='bronze', end_batch=metal)

def museum():
    """Curved reading room between paired masonry piers and a barrel vault."""
    cx = 1.0
    # Rear service elevation with recessed windows, stairs and air-handling.
    sectors = [
        (-60.61, -47.38, 29.13, 51.14, 14.44),
        (-47.38, -42.67, 35.04, 51.14, 13.42),
        (-42.67, -29.68, 30.01, 58.42, 15.37),
        (-29.68, -25.07, 35.53, 51.65, 13.42),
        (-25.07, -14.19, 30.91, 51.65, 15.85),
        (-14.19, -5.74, 31.32, 58.71, 20.26),
        (-5.74, 7.61, 31.76, 60.45, 19.76),
        (7.61, 15.74, 31.32, 59.87, 20.26),
        (15.74, 20.53, 33.35, 59.87, 14.29),
    ]
    for i, (x0, x1, z0, z1, h) in enumerate(sectors):
        a, b = x0+.23, x1-.23
        f = Wall((x1, z0), (x0, z0))
        g = Wall((x0, z1), (x1, z1))
        w = f.w
        for side, xpos in [(-1, x0), (1, x1)]:
            edge = Wall((xpos, z0), (xpos, z1)) if side < 0 else Wall((xpos, z1), (xpos, z0))
            edge.tiles(0, edge.w, -2.8, h, .008*i, 'ashlar')
            if i == 0 and side < 0 or i == len(sectors)-1 and side > 0:
                for t in range(4):
                    u = .7+(edge.w-1.2)*t/4
                    end = u+(edge.w-1.2)*.2
                    for y in (2.15, 6.32, 10.57):
                        edge.face(u, end, y, y+1.77, .105, 'ribbon', glass)
                        edge.band(u-.051, end+.051, y-.1, y, .08, .22, 'trim', ends=True)
                    edge.post(u-.25, .32, -.8, h-.43, .02, .36, 'granite')
        g.tiles(0, g.w, -2.8, h, 0, 'granite')
        for j in range(3):
            v = 1.64+j*4.36
            g.face(.51, w-.51, v, v+2.1, .032, 'ribbon', glass)
            g.band(.46, w-.46, v-.12, v, .01, .26, 'trim', ends=True)
            if i in (2, 6):
                for x in (1, w/3, w*2/3, w-1):
                    g.post(x, .13, v, v+2.1, .02, .126, 'reveal')
        g.band(0, w, h-.67, h-.28, -.01, .14, 'ivory', ends=True)
        stone.face([(x0, h, z0), (x1, h, z0), (x1, h, z1), (x0, h, z1)], 'paving', UP)
        for z in (z0, z1-.28):
            if i != 6:
                box(x0, x1, z, z+.28, h-.03, h+.24, 'trim')
        if i in (2, 4, 5, 7):
            box(a+1, b-1, z1-8.1, z1-3.9, h, h+.92, 'louvre', metal, 'zinc', metal)
            for k in (a+2.28, b-2.28):
                pole((k, h+.92, z1-6), (k, h+1.12, z1-6), .83, 'rim', metal, 10, True)
        if i == 6:
            # Ground entrance and two curved bands of ribbon windows below.
            f.tiles(0, w, -1.93, 19.76, 0)
            continue
        f.tiles(0, w, -2.4, 1.06, 0, 'base')
        if i in (5, 7):
            f.face(0, w, 1.06, 5.7, 0, 'bay', glass)
            f.tiles(0, w, 5.7, h, 0, 'fluted')
            # Blank side panels in place of temporary exhibition banners.
            for x in (.13, w-.13):
                f.post(x, .22, 5.71, h, -.01, .14, 'trim')
            for y in (6.04, h-.33):
                f.band(.21, w-.21, y, y+.082, 0, .19, 'steel', metal, ends=True)
            f.band(0, w, 4.31, 5.76, -.01, .17, 'glass', glass, ends=True)
        else:
            n = max(1, round(w/5.2))
            xs = interval(.158, w-.158, n)
            for j, (u, v) in enumerate(zip(xs, xs[1:])):
                for k in range(3):
                    lo = 1.06+(h-1.58)*k/3
                    hi = 1.06+(h-1.58)*(k+1)/3
                    key = 'sky' if k else 'bay' if i not in (1, 3) else 'door'
                    f.face(u, v, lo, hi, 0, key, glass)
                    f.band(u, v, hi-.131, hi, -.024, .127, 'edge', metal)
                for x in (u, (u+v)*.5):
                    f.post(x, .21, .76, h, -.023, .21, 'rim', metal)
            for x in (.09, w-.09):
                f.post(x, .18, .79, h, -.037, .27, 'trim')
            f.face(.1, w-.1, h-.52, h, .016, 'zinc', metal)
            if i in (1, 3):
                f.band(.14, w-.14, 4.32, 4.64, -.04, 1.81, 'rim', metal, ends=True,
                       underside='lightwell', underside_batch=light)
                stairs(f, .14, w-.14, 1.073, 0, 9, rise=.143)
    # The arch is supported by a lintel immediately behind the drum.
    f = Wall((7.65, 30.48), (-5.65, 30.48))
    box(-5.02, 6.98, 30.81, 31.83, 19.21, 19.78, 'trim', roof='granite')
    vault(f, f.w*.5, 19.76, 5.74, 5.06, -29.1, -.54, 'verdigris', ends='louvre', end_batch=metal)
    arc = interval(0, pi, 24)

    def crown(a, r, d):
        return f.p(f.w/2+5.77*r*cos(a), 19.76+5.09*r*sin(a), d)

    for i, (a, b) in enumerate(zip(arc, arc[1:])):
        stone.face([crown(a, .709, -.37), crown(a, 1, -.37), crown(b, 1, -.37),
                    crown(b, .709, -.37)], 'pale' if i % 3 else 'ivory', f.n)
        for r, k, s in [(.7, 'shadow', -1), (1, 'trim', 1)]:
            t = (a+b)/2
            stone.face([crown(a, r, -.37), crown(a, r, -.6), crown(b, r, -.6),
                        crown(b, r, -.37)], k, (-cos(t)*s, sin(t)*s, 0))
    radius, span = 12.74, .546
    angles = interval(-span, span, 12)
    center_z = 31.76+radius*cos(span)
    for j, (a, b) in enumerate(zip(angles, angles[1:])):
        g = Wall(radial(cx, center_z, radius, b), radial(cx, center_z, radius, a))
        w = g.w
        for y, h, key, mat in [(4.42, 7.71, 'bay', glass), (7.71, 9.99, 'ashlar', stone),
                                (9.99, 12.05, 'ribbon', glass), (12.05, 14.41, 'ashlar', stone),
                                (14.41, 16.52, 'ribbon', glass), (16.52, 19.62, 'ashlar', stone)]:
            if mat == glass:
                g.face(0, w, y, h, .009, key, mat, crop((j % 4)*.25, 0, .25))
                g.post(.021, .045, y, h, .004, .089, 'rim', metal)
            else:
                g.tiles(0, w, y, h, .134, key, mat)
                g.soffit(0, w, y, -.04, .16, 'shadow')
                g.soffit(0, w, h, -.04, .16, 'trim', normal=UP)
        # Stone coping closes the small arc between the drum and the vault.
        back = (cx, 32.11)
        stone.face([g.p(0, 19.62, .131), g.p(w, 19.62, .131), lift(back, 19.62)],
                   'granite', UP)
        for y in (8.27, 18.62):
            g.face(0, w, y, y+.025, .163, 'reveal')
    box(-5.78, 7.77, 30.69, 31.86, -1.87, 4.36, 'rim', metal)
    f.face(0, f.w, .932, 4.38, -.168, 'bay', glass)
    for x in (3.04, 6.64):
        f.face(x, x+3.6, .934, 4.16, -.041, 'door', glass)
        for u in (x, x+1.8):
            f.post(u, .11, .923, 4.19, -.19, .09, 'brass', metal)
    f.post(10.23, .11, .923, 4.19, -.19, .09, 'brass', metal)
    f.band(-1.82, f.w+1.82, 4.11, 5.19, -.75, 1.78, 'rim', metal, ends=True,
           underside='lightwell', underside_batch=light)
    f.face(-1.55, 7.43, 4.15, 5.16, 1.807, 'name3', light)
    f.face(9.01, f.w+1.52, 4.15, 5.16, 1.807, 'name2', light)
    stairs(f, -.123, f.w+.128, .942, -.2, 7, .13, .36)


def pavilion():
    """Glazed pavilion at the edge of the plaza. Keep chunk #4 in place."""
    ring = footprint(4, MUSIC)
    assert len(ring) == 4
    normals = mitres(ring)
    path = [(x+nx*.147, z+nz*.147) for (x, z), (nx, nz) in zip(ring, normals)]
    for a, b in edges(path):
        f = Wall(a, b)
        n = max(1, round(f.w/4.6))
        xs = interval(0, f.w, n)
        for i, (l, r) in enumerate(zip(xs, xs[1:])):
            y = ground(*f.xy((l+r)/2))+.106
            f.face(l, r, -1.9, y, 0, 'base')
            f.face(l, r, y, 3.29, 0, 'door' if i == n//2 else 'bay', glass)
            f.face(l, r, 3.29, 3.94, 0, 'louvre', metal)
            f.post(l+.08, .183, -1.31, 3.94, -.028, .163, 'bronze', metal)
            f.band(l, r, 3.49, 3.61, 0, .78, 'rim', metal,
                   underside='soft', underside_batch=light)
    x0, x1 = min(q[0] for q in path), max(q[0] for q in path)
    z0, z1 = min(q[1] for q in path), max(q[1] for q in path)
    box(x0-.92, x1+.92, z0-.53, z1+.58, 3.91, 4.21, 'rim', metal, 'pewter', metal, bottom=True)
    box(x0-.35, x1+.34, z0-.08, z1+.07, 4.21, 4.45, 'trim', stone, 'pewter', metal)


def fountain():
    """Three stepped water levels across 3.8 m of crossfall on the game DEM."""
    for j, (x0, x1, level) in enumerate(((72.77, 90.4, .38), (90.4, 101.6, 1.12), (101.6, 115.45, 1.99))):
        z0, z1 = 26.9, 42.22
        p = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]
        for k, (a, b) in enumerate(edges(p)):
            f = Wall(a, b)
            if k != 3 or not j:
                f.tiles(0, f.w, -2.61, level+.14, 0, 'granite')
            f.band(0, f.w, level+.072, level+.24, -.45, .096, 'trim',
                   underside='shadow', lid='paving')
            f.face(0, f.w, level-.67, level+.072, -.01, 'base')
            if k in (0, 2):
                # Clip the stone ledges into the downhill slope. Each visible
                # rise is independent of the waterline and of the hill behind.
                f.band(0, f.w, level-.16, level+.077, -.049, .29, 'ivory', ends=True)
                f.band(0, f.w, level-.73, level-.49, -.02, .43, 'trim', ends=True)
                f.face(.06, f.w-.06, level-.266, level-.23, .028, 'goldline', light)
                f.band(.08, f.w-.08, level+.27, level+.5, -.85, -.365, 'hedge', ends=True,
                       lid='hedge')
        # Ripple pattern is repeated across individual portions of the pool.
        for u in range(2):
            for v in range(3):
                xx, zz = (x1-x0)/2, (z1-z0)/3
                glass.face([(x0+xx*(u+i), level, z0+zz*(v+k)) for i, k in UV], 'ripple', UP)
        cx, cz = (x0+x1)/2, 34.1
        # Rings of chrysanthemum spray with warm-white nozzle lighting.
        for radius, count, height, spread in [(1.8, 16, 2.27, .25), (2.53, 18, 1.66, .87),
                                               (.82, 10, 3.42 if j != 1 else 5.2, .51)]:
            for i in range(count):
                angle = TAU*i/count
                q = radial(cx, cz, radius, angle)
                p0 = lift(q, level-.052)
                amp = height*(1+.09*sin(i*1.389))
                p1 = lift(radial(cx, cz, radius+spread*.19, angle), level+amp*.66)
                p2 = lift(radial(cx, cz, radius+spread, angle), level+amp)
                pole(p0, p1, .054, 'spark' if i % 4 else 'gold', light, 4, top=.076)
                pole(p1, p2, .076, 'spray' if j == 1 or i % 3 == 0 else 'drip', light, 4, top=.025)
        for i in range(14):
            angle = TAU*i/14
            height = (6.36 if j == 1 else 4.16)*(1+.09*cos(7*angle))
            q = radial(cx, cz, .36, angle)
            pole(lift(q, level), lift(radial(cx, cz, .69, angle), level+height), .078,
                 'spark' if i % 2 else 'spray', light, 5, top=.027)
        for i in range(8):
            # Deliberately static parabolic arcs instead of simulated droplets.
            t = TAU*i/8
            for k in range(6):
                def par(u):
                    return lift(radial(cx, cz, .5+4.15*u, t), level+13.12*u*(1-u))
                pole(par(k/6), par((k+1)/6), .041, 'spray', light, 4)
        sweep(cx, cz, 24, [(3.33, level-.021, light, 'azure'),
                            (3.31, level+.024, light, 'azure'), (3.19, level+.024)])
    # Stone end walls at the pool edges.
    for x in (72.64, 115.48):
        front_y = .33 if x < 90 else 1.99
        box(x-.27, x+.24, 26.64, 42.48, -2.31, front_y+.29, 'granite', roof='paving', tile=True)


def plaza_flight():
    """Grade-following granite stair next to the east path. No paving over its
    pedestrian lane. Crossfall is sampled separately on the two outer edges."""
    xs = [69.69, 71.91, 74.13]
    zz = interval(-62.6, -23.1, 44)
    # Here the treads are draped over the terrain, with different slopes on
    # both sides. Follow their midpoints, including the lateral crossfall.
    STAIR_PLANS.append(dict(pts=[plan_point(x, z) for x, z in (
        (xs[0], zz[0]), (xs[2], zz[0]), (xs[2], zz[-1]), (xs[0], zz[-1]))], d=.097))
    for j, (a, b) in enumerate(zip(zz, zz[1:])):
        for l, r in zip(xs, xs[1:]):
            y, h = ground(l, b)+.048, ground(r, b)+.048
            u, v = ground(l, a)+.041, ground(r, a)+.041
            stone.face([(l, y, a), (r, h, a), (r, h, b), (l, y, b)],
                       'paving', UP, crop(w=.55, h=.21))
            stone.face([(l, u, a), (r, v, a), (r, h, a), (l, y, a)],
                       'pale', (0, 0, -1))
            stone.face([(l, y+.006, a), (r, h+.006, a), (r, h+.006, a+.052),
                        (l, y+.006, a+.052)], 'brass' if j % 11 == 0 else 'trim', UP)
        for x, sign in ((xs[0], -1), (xs[-1], 1)):
            h = ground(x, b)+.05
            stone.face([(x, h, a), (x, h, b), (x, h-.51, b), (x, h-.51, a)],
                       'granite', (sign, 0, 0))
    for j in range(11):
        a, b = zz[j*4], zz[(j+1)*4]
        for x in (69.31, 74.51):
            y = max(ground(x, a), ground(x, b))+.49
            box(x-.38, x+.38, a+.014, b-.014, y-1.66, y, 'granite', roof='paving')
            box(x-.27, x+.27, a+.18, b-.18, y-.01, y+.28, 'hedge', roof='hedge')
            f = Wall((x+.38, a+.01), (x-.38, a+.01))
            f.face(.075, .685, y-.24, y-.121, .024, 'lamp', light)
    for x in (69.81, 74.01):
        for j in range(0, 44, 2):
            a, b = zz[j], zz[j+2]
            y, h = ground(x, a), ground(x, b)
            pole((x, y-.031, a), (x, y+.942, a), .044, 'rim', metal, 4)
            pole((x, y+.942, a), (x, h+.942, b), .065, 'steel', metal, 5)
        pole((x, ground(x, zz[-1]), zz[-1]), (x, ground(x, zz[-1])+.942, zz[-1]), .044, 'rim', metal, 4)



def trim(loop, axis, edge, sign):
    out = []
    for a, b in edges(loop):
        u, v = sign*(a[axis]-edge), sign*(b[axis]-edge)
        if u >= 0:
            out.append(a)
        if u*v < 0:
            t = u/(u-v)
            out.append(tuple(x+t*(y-x) for x, y in zip(a, b)))
    return out


def music_square(east=False):
    """Fit the original paving and paired lanterns to the detailed halls.

    Clip the stone courses against each terrain triangle before export. A
    bilinear height or one flat plane over the slope hides the lower flights.
    The granite is 35 mm above grade and leaves the stepped path clear.
    """
    from sac_frontage import MUSIC_SQUARE, SQUARE_LIGHTS, _lantern

    # Keep the shared layout in Music Hall coordinates. Place each half
    # with its own hall so a camera approaching the street sees both at once.
    dx, dz = local(OPERA[0], OPERA[2], MUSIC) if east else (0., 0.)
    dy = MUSIC[1]-OPERA[1] if east else 0.

    def pave(l, r, a, b, key, lift=.035):
        corners = [plan_point(x, z) for x in (l, r) for z in (a, b)]
        def cells(i):
            v = [floor((MUSIC[2*i]+p[i])/10) for p in corners]
            return range(min(v), max(v)+1)

        for i in cells(0):
            for j in cells(1):
                c = [local(x*10, z*10, MUSIC) for x, z in ((i, j), (i+1, j), (i, j+1), (i+1, j+1))]
                for tri in (c[:3], [c[1], c[2], c[3]]):
                    pts = trim(trim(trim(trim(tri, 0, l, 1), 0, r, -1), 1, a, 1), 1, b, -1)
                    for k in range(2, len(pts)):
                        path = [pts[0], pts[k-1], pts[k]]
                        # Drop sub-centimetre slivers at coincident grid
                        # corners before position quantization merges them.
                        if min(hypot(x-u, z-v) for (x,z),(u,v) in edges(path)) < .006:
                            continue
                        if abs(sum(x*v-z*u for (x,z),(u,v) in edges(path))) < .0008:
                            continue
                        stone.face([(x-dx, ground(x, z)+lift+dy, z-dz) for x, z in path], key, UP,
                                   [((x-l)/6, (z-a)/6) for x, z in path])

    for left, right, back, front in MUSIC_SQUARE:
        if (left == 159) != east:
            continue
        for x in range(left, right, 6):
            for z in range(back, front, 6):
                if east and z < -81:
                    continue  # Vitamin Station now covers the lower landing
                if x == 72 and z < -21:
                    continue  # timber rail and granite pedestrian stair
                if 78 <= x <= 102 and 27 <= z < 33:
                    continue  # inside pool
                k = 'granite' if (x-left) % 30 == 0 else 'paving'
                if (27 <= x < 63 and 15 <= z < 24) or (36 <= x < 66 and -6 <= z < 3):
                    k = 'hedge'
                pave(x, min(x+6, right), z, min(z+6, front), k)

    if east:
        # Run the clipped paving to the doors. The outer course has half
        # the height of the main surface, clearing the old path mesh inside
        # without leaving a single high step at the sidewalk.
        def marble(l, r, a, b, key, h):
            pave(dx+l, dx+r, dz+a, dz+b, key, h)

        for j in range(-3, 3):
            l = 6*j-.375
            for i in range(2):
                depth = -111.51-6*i
                marble(l, l+6, depth-6, depth, 'granite' if j in (-3, 2) else 'paving', .182)
            marble(l, l+6, -123.97, -123.51, 'ashlar', .091)
        for l in (-18.835, 17.625):
            marble(l, l+.46, -123.97, -111.51, 'ashlar', .091)

        def drop(p):
            return p[0], p[1]-.124, p[2]

        # Close the vertical lips, including the short edge facing uphill.
        # A sample every half metre keeps the joins behind the granite.
        for k in range(2):
            w, a, h = 18+.46*k, -123.51-.46*k, .182-.091*k
            b, l, r = -111.51, -.375-w, -.375+w
            for p, q in (((r, b), (r, a)), ((r, a), (l, a)), ((l, a), (l, b))):
                f = Wall(p, q)
                n = ceil(f.w/.5)
                for i in range(n):
                    ends = [f.xy(f.w*j/n) for j in (i, i+1)]
                    u, v = [(x, ground(x, z, OPERA)+h, z) for x, z in ends]
                    stone.face([u, v, drop(v), drop(u)], 'trim', f.n)

    class Frame:
        def __init__(self, surface, key):
            self.surface, self.key = surface, key

        def box(self, x, y, z, w, h, d, _colour, cap_bot=False):
            box(x-w/2, x+w/2, z-d/2, z+d/2, y, y+h, self.key, self.surface,
                self.key, self.surface, bottom=cap_bot)

    plinth, frame, panes = Frame(stone, 'granite'), Frame(metal, 'rim'), Frame(light, 'lamp')
    # Four of the northern lamps from the massing study are
    # inside the new vestibule. Retain the pair beyond the canopy.
    for x, z in ([(162, -69), (192, -69)] if east else SQUARE_LIGHTS):
        y = ground(x, z)+dy
        _lantern(plinth, frame, panes, x-dx, y-.045, z-dz)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    maps = atlas()
    hall()
    fan()
    museum()
    pavilion()
    fountain()
    plaza_flight()
    music_square()
    save(out, maps)


if __name__ == '__main__':
    from hero_output import export_hero
    export_hero(build, 'seoul-arts-center')
