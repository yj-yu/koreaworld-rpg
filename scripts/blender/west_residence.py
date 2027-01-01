"""Yongsan Prugio Summit, southwest residential tower, Hangangno 2-ga, Seoul.

From the repository root with Blender 4.3, Pillow and Node
nice -n 12 blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/west_residence.py -- build/residence/raw.glb
cp build/residence/raw.glb build/residence/yongsan-summit-residence.glb
node scripts/compress-heroes.mjs build/residence/yongsan-summit-residence.glb

References consulted 2026-12-16 for the outward form and materials
https://www.prugiosummit.com/brand/portfolio-yongsan
https://www.prugiosummit.com/sale/sale
Official views, image files last modified 2018-02-13, capture dates unknown
Paired towers, street facade, fluted cladding and shop windows
https://www.prugiosummit.com/resources/images/brand/yongsan_sec3_img1.jpg
Station approach, pilasters, shadow gaps, white frieze and crowned parapet
https://www.prugiosummit.com/resources/images/brand/yongsan_slide_img1.jpg
https://www.prugiosummit.com/resources/images/brand/yongsan_slide_img2.jpg
https://www.prugiosummit.com/resources/images/brand/yongsan_pop_img3.jpg
Inner court, graphite recess, vent stacks and pale green residential glazing
https://www.prugiosummit.com/resources/images/brand/yongsan_pop_img5.jpg
Approximate programme from the facilities table, three storeys of shops,
fourth-floor club, 34 residential floors including the penthouses
https://ko.wikipedia.org/wiki/용산_푸르지오_써밋

The local 147 m map height takes precedence over the 150 m secondary estimate.
Sixteen faces follow c_-3_8.bin, building 212, about the mean of its vertices.
Map data from OSM / V-World. Retain the native roof, balcony collision,
glass canopy at the west door and the 155 m office building to the northeast.
The lobby skirt starts 1.15 m below the central DEM to meet the south pavement.
The full connecting retail terrace would occupy open space on this map.
Only dress the existing tower. Floor divisions, window patterns on unseen
sides, frieze widths, louvres, doors, lighting and relief depths are estimates.
All pixels are built here without logos, photographs or private interiors.
"""
import json
import math
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw

ROOT = Path.cwd()
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / 'scripts/blender'))
import gen_palaces as gp  # noqa: E402

# Local X east, Y up, Z south. Dimensions in metres.
BASE, MEZZ, CLUB, HOME, CAP, TOP = 5.84, 10.50, 15.27, 20.12, 140.90, 144.86
ROWS, PITCH = 34, 28
W, H, SIDE = 768, 1280, 1024
BODY, GLAZING = gp.Acc(), gp.Acc()
WHITE, MARBLE, STONE, ASH = 0xffffff, 0xe4e3dc, 0xcacac5, 0x989896
REVEAL, DARK, SMOKE, GREY = 0x756e6a, 0x23292c, 0x3f4a4c, 0x657072
TRIM, SILVER, BEIGE, BRONZE = 0x8c9696, 0xc3cccc, 0xe1d5c0, 0x504846
TILE = (496, 974, 747, 1050)
FINS = (496, 1063, 747, 1142)
VENT = (496, 1150, 747, 1219)
LIGHT = (500, 1240, 557, 1264)


def outline():
    """Read the mapped shell, including its eight reentrant corners."""
    js = """
    import { readFileSync } from 'node:fs';
    import { decodeChunk } from './src/chunk-decode.js';
    const raw = readFileSync('public/chunks/c_-3_8.bin');
    const chunk = decodeChunk(new Uint8Array(raw).buffer);
    const found = chunk.buildings.filter(b => b.h === 147 && b.pts.length === 32);
    if (found.length !== 1 || found[0].k !== 1) throw Error('Check residential footprint');
    console.log(JSON.stringify([...found[0].pts]));
    """
    coords = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', js], cwd=ROOT))
    x, z = sum(coords[::2])/16, sum(coords[1::2])/16
    assert abs(x+1155.4625) < 0.01 and abs(z-4378.04375) < 0.01
    pts = [(a-x, b-z) for a, b in zip(coords[::2], coords[1::2])]
    assert pts[0][1] < -23 and pts[4][0] < -24
    assert pts[8][1] > 23 and pts[12][0] > 23
    return pts


def atlas():
    """Day and evening share UVs. Rows are painted upwards from the sill."""
    day = Image.new('RGB', (W, H), '#d7d5cd')
    night = Image.new('RGB', (W, H), '#000000')
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    rng = random.Random(147391)

    def rect(draw, x, y, w, h, col):
        draw.rectangle((x, y, x+w-1, y+h-1), '#'+col)

    def body(x, y, w, h, col):
        rect(d, x, y, w, h, col)

    def glow(x, y, w, h, col):
        rect(n, x, y, w, h, col)

    # Seven wide living room bays, five paired lights and two ventilator
    # stacks. Open casements at irregular heights break up sky reflections.
    sky = ['344e50', '405f61', '507472', '5b8282', '669192', '709da1',
           '83acaf', '93b9bc', 'a7c3c5', 'b5cdcf', 'c4d3d1']
    for j in range(ROWS):
        y = j*PITCH
        body(0, y, W, 1, '9a9189')
        body(0, y+1, W, 1, 'ece8dd')
        body(0, y+2, W, 26, 'dad7ce')
        high = j >= 23
        for i in range(12):
            x = i*52
            sill = y+(9 if high else 5)
            h = y+26-sill
            body(x+24, y+1, 1, 3 if not high else 7, 'b3aea6')
            body(x+1, sill-1, 50, h+2, 'f6f1e6')
            body(x+2, sill, 48, h+1, '797b77')
            body(x+3, sill+1, 46, h-1, 'abb3af')
            body(x+2, sill+h-1, 48, 2, '615953')
            body(x+3, sill+h-2, 46, 1, '383b39')
            light = rng.random() < 0.29
            warm = rng.random() < 0.77
            blind = rng.choice((0, 0, 0, 0, 4, 7, 10))
            k = 2 + j//5 - (j < [12, 7, 19, 17, 6, 15][i%6]) + (i%3 == 1)
            spans = [(4, 17), (19, 34), (36, 48)] if i < 7 else [(4, 25), (27, 48)]
            for a, b in spans:
                w = b-a
                lo = sill+1
                r = min(9, k+int(a > 17))
                body(x+a, lo, w, h-3, sky[r])
                body(x+a, lo, 1, h-3, sky[r-1])
                body(x+b-1, lo, 1, h-3, sky[r+1])
                body(x+a, lo, w, 1, '8ba49f')
                body(x+b, lo, 1, h-2, '9b907f')
                if j < 16 and (i%4 == 2 or j == 0):
                    body(x+a+1, lo+2, 2, h-6, sky[r-1])
                    body(x+a+4, lo+2, 1, h-6, sky[r+1])
                if light:
                    glow(x+a+1, lo+1, w-2, h-5, 'b89168' if warm else '81999f')
                    glow(x+a+1, lo+h-6, w-2, 2, 'dfc396' if warm else 'b3c5cb')
                    glow(x+a+1, lo+1, w-2, 2, '77644a' if warm else '55676b')
                if blind:
                    body(x+a, lo+h-3-blind, w, blind, '95a7a0' if j < 14 else 'b2bfba')
                    body(x+a, lo+h-3-blind, w, 1, '738783')
                    if light:
                        glow(x+a, lo+h-3-blind, w, blind, '695e4c' if warm else '505d62')
                if a == 4 or i >= 7:
                    t = lo+(7 if high else 10)
                    body(x+a, t, w, 2, 'b2afa1')
                    body(x+a, t+1, w, 1, '686f6d')
                    glow(x+a, t, w, 2, '000000')
                    if rng.random() < 0.53:
                        body(x+a, y+23, w, 2, '202522')
                        body(x+a, y+22, w, 1, '465856')
                        body(x+a, y+21, w, 1, 'b3bdb7')
                        glow(x+a, y+21, w, 4, '000000')

        # Photographs show paired circular outlets above each service vent.
        for i in range(2):
            x = 624+36*i
            body(x, y+2, 36, 26, 'b2b0a7')
            body(x+3, y+6, 30, 21, '323231')
            if (i+j)%4 != 0 and j < 28:
                for k in range(8):
                    body(x+5, y+8+k*2, 26, 1, '756f67')
            for t in (9, 22):
                body(x+t, y+2, 5, 3, '5b5850')
                body(x+t+1, y+3, 3, 1, '383735')
        # Repetitive, shallow grooves in the limestone piers and central rib.
        body(703, y+1, 53, 27, 'dedbd3')
        body(704, y+1, 2, 27, 'c6c1b7')
        body(751, y+1, 3, 27, 'eee9df')
        body(704, y+15, 50, 1, 'b9b5ac')
        if j >= 31:
            body(0, y+1, 697, 2, '46413d')

    street(body, glow)
    return [pack(img) for img in (day, night)]


def pack(img):
    """Fit the shops sideways beside the 34 residential rows in a square."""
    result = Image.new('RGB', (SIDE, SIDE), img.getpixel((0, 0)))
    result.paste(img.crop((0, 0, W, 960)))
    shops = img.crop((0, 964, W, 1220))
    result.paste(shops.transpose(Image.Transpose.ROTATE_270), (W, 0))
    result.paste(img.crop((0, 1230, W, H)), (0, 970))
    return result.transpose(Image.Transpose.FLIP_TOP_BOTTOM).quantize(
        colors=64, dither=Image.Dither.NONE)


def coords(x, y):
    if 964 <= y < 1220:
        return (SIDE+964-y)/SIDE, x/SIDE
    if y >= 1230:
        y -= 260
    return x/SIDE, y/SIDE


def street(body, glow):
    """Street glazing and the lighter second-storey shop strip."""
    for i in range(12):
        x = i*40
        for y, h in ((968, 142), (1120, 100)):
            panel = y == 1120
            foot = 7 if panel else 14
            body(x, y, 40, h, '293638')
            body(x+2, y+1, 37, h-2, '455357')
            body(x+3, y+foot, 36, h-foot-8, '526c6b' if panel else '374c50')
            body(x+3, y+foot, 36, 4, '70817e')
            body(x+3, y+foot+4, 36, 3, '273a3e')
            body(x+3, y+h-21, 36, 12, '6a8282' if panel else '526465')
            body(x+3, y+h-24, 36, 3, '1e2c2f')
            body(x+3, y+h-25, 36, 1, 'a2aaa4')
            body(x+3, y+h-6, 36, 2, '151d21')
            body(x+1, y, 1, h, '687377')
            body(x+36, y+foot, 1, h-foot-9, '7b8a87')
            # Dim reflections, jambs, a lamp under the transom and low
            # shelving in the display glazing. No lettering.
            tall = (i%5)*3 + (12 if panel else 26)
            body(x+4, y+foot+11, 31, tall, '425653')
            for u in (6, 19, 26):
                body(x+u, y+foot+8, 2, h-foot-34, '394948' if not panel else '607c79')
            body(x+4, y+h-37, 30, 2, '938979')
            body(x+7, y+h-36, 21, 1, 'c6b8a2')
            if not panel:
                for k in range(2):
                    t = 18 + ((i*3 + k*7)%6)*4
                    body(x+5+16*k, y+foot+19, 12, t, '525b58')
                    body(x+6+16*k, y+foot+19+t, 11, 2, '778280')
                body(x+4, y+foot+9, 32, 3, '253332')
                body(x+4, y+foot+20, 32, 2, '899693')
            if i not in (2, 3, 9):
                glow(x+4, y+foot+3, 31, h-foot-31, '5c5140' if panel else '4e4033')
                glow(x+6, y+h-53, 28, 25, '81705b')
                glow(x+7, y+h-37, 21, 2, 'eac793')
                glow(x+6, y+foot+8, 28, 7, '43382e')
                glow(x+7, y+foot+19, 24, 2, '8d775c')
                if not panel:
                    for u in (7, 18, 26):
                        t = (i*11+u)%19
                        glow(x+u, y+foot+21, 7, t+5, '2a2b2b')
                    glow(x+4, y+foot+18, 30, 2, '86765d')
                glow(x+19, y+foot+6, 2, h-foot-34, '273131')
            if panel and 4 <= i <= 8:
                for j in range(11):
                    body(x+3, y+24+j*5, 36, 1, '778e88')

    # Slim horizontal ribs on an ivory parapet ventilation screen.
    for i in range(12):
        x = i*40
        body(x, 1232, 40, 39, 'ede9de')
        body(x+1, 1233, 38, 31, '84857f')
        for j in range(5):
            body(x+2, 1239+j*5, 37, 3, 'd8d6ca')
        body(x, 1265, 40, 2, '574e47')
        body(x+1, 1268, 38, 2, 'f1ece1')

    # Seam grids in the stone fascia, upright anodized ribs, dark vents.
    body(486, 967, 278, 89, 'dfded5')
    for x in range(494, 757, 42):
        body(x, 974, 1, 76, 'a6a19a')
        body(x+1, 974, 1, 76, 'e8e7df')
    for y in range(974, 1051, 19):
        body(492, y, 260, 1, 'a9a69f')
        body(492, y+1, 260, 1, 'e9e8df')
    for x in range(492, 758, 7):
        body(x, 1060, 7, 86, '6d706d')
        body(x, 1060, 3, 86, 'd4d7d3')
        body(x+2, 1060, 1, 86, 'f0f0e5')
        body(x+3, 1060, 1, 86, '989f9f')
    for y in range(1148, 1226, 4):
        body(490, y, 267, 4, '303634')
        body(490, y+2, 267, 1, '7d807b')
    for x in range(494, 758, 34):
        body(x, 1148, 2, 76, '494847')
    body(495, 1233, 70, 39, 'd2cab8')
    glow(495, 1233, 70, 39, 'c49867')
    body(592, 1230, 160, 49, 'ffffff')


def surface(pts, normal, colour, rect=None, lit=False):
    if rect:
        u, v, a, b = rect
        l, r = u+0.45, a-0.45
        low, high = v+0.45, b-0.45
        uv = [coords(l, low), coords(r, low), coords(r, high), coords(l, high)]
    else:
        uv = [coords(668, 1256)]*len(pts)
    (GLAZING if lit else BODY).poly(pts, colour, uv, normal)


class Face:
    """Metres from the left edge, looking at the building from outdoors."""
    def __init__(self, ring, i):
        self.i = i
        a, b = ring[i], ring[(i+1)%len(ring)]
        self.x, self.z = a
        self.w = math.dist(a, b)
        self.dx, self.dz = (b[0]-a[0])/self.w, (b[1]-a[1])/self.w

        def mitre(p, q):
            length = math.dist(p, q)
            dx, dz = (q[0]-p[0])/length, (q[1]-p[1])/length
            return (dx*self.dz-dz*self.dx)/(1+dx*self.dx+dz*self.dz)

        self.left = mitre(ring[i-1], a)
        self.right = mitre(b, ring[(i+2)%len(ring)])

    def p(self, u, y, d):
        # Meet adjacent offsets at both convex and reentrant corners.
        if u == 0:
            u += d*self.left
        elif u == self.w:
            u += d*self.right
        return self.x+self.dx*u-self.dz*d, y, self.z+self.dz*u+self.dx*d

    def quad(self, pts, colour, normal=(0, 0, 1), rect=None, lit=False):
        a, b, c = normal
        hint = self.dx*a-self.dz*c, b, self.dz*a+self.dx*c
        surface([self.p(*p) for p in pts], hint, colour, rect, lit)

    def wall(self, l, r, low, high, d, colour=WHITE, rect=None, lit=False):
        self.quad([(l, low, d), (r, low, d), (r, high, d), (l, high, d)],
                  colour, rect=rect, lit=lit)

    def end(self, u, low, high, back, front, sign, colour):
        self.quad([(u, low, back), (u, low, front),
                   (u, high, front), (u, high, back)], colour, (sign, 0, 0))

    def cap(self, l, r, y, back, front, sign, colour, rect=None, lit=False):
        self.quad([(l, y, back), (r, y, back), (r, y, front), (l, y, front)],
                  colour, (0, sign, 0), rect, lit)

    def pier(self, l, r, low, high, back, front, colour, rect=None, shade=REVEAL):
        self.wall(l, r, low, high, front, colour, rect)
        if l != 0:
            self.end(l, low, high, back, front, -1, shade)
        if r != self.w:
            self.end(r, low, high, back, front, 1, shade)

    def band(self, low, high, back, front, colour):
        self.wall(0, self.w, low, high, front, colour)
        self.cap(0, self.w, low, back, front, -1, DARK)
        self.cap(0, self.w, high, back, front, 1, STONE)


def apartments(f):
    """Deep splayed courts with wide, paired and louvred bays."""
    w, i = f.w, f.i
    # From the station (northwest), the narrow return is on the left
    # and the paired outlets and service shaft are on the right.
    pattern = (
        'WWP', 'WP', 'PW', 'WVS', 'PWW', 'SVO', 'PW', 'WP',
        'WWP', 'WP', 'PW', 'WP', 'PWW', 'WVS', 'SVO', 'PW'
    )[i]
    # A large and a small bay in view together always have different
    # blind settings and evening occupancy. Vent slots consume no light.
    columns = (
        (0, 1, 7), (2, 8), (9, 3), (4, None, 10),
        (11, 5, 6), (7, None, 0), (8, 1), (2, 9),
        (3, 4, 10), (5, 11), (7, 6), (0, 8),
        (9, 1, 2), (3, None, 10), (11, None, 4), (7, 5)
    )[i]
    scale = {'W': 4.25, 'P': 2.66, 'S': 1.60, 'V': 1.45, 'O': 3.87}
    margin = w*(0.105 if i%4 == 0 else 0.084)
    gap = w*(0.087 if i%4 == 2 else 0.056)
    unit = (w-2*margin-gap*(len(pattern)-1))/sum(scale[k] for k in pattern)
    face_tint = 0xeee8e3 if i in (3, 5, 13, 15) else WHITE
    shaft = (704, 0, 754, ROWS*PITCH)
    u = margin
    f.pier(0, u, HOME, CAP, 0.30, 0.478, face_tint, shaft)
    for k, kind in enumerate(pattern):
        right = u+unit*scale[kind]
        if kind == 'V':
            x = 624+36*((i//2)%2)
            f.wall(u, right, HOME, CAP, 0.32, WHITE, (x, 0, x+36, ROWS*PITCH))
        else:
            x = 52*columns[k]
            end = x+(26 if kind == 'S' else 52)
            f.wall(u, right, HOME, CAP, 0.32, face_tint,
                   (x, 0, end, ROWS*PITCH), True)
        u = w if k == len(pattern)-1 else right+gap
        if kind == 'V' and i in (5, 13):
            f.pier(right, u, HOME, CAP, 0.31, 0.478, SMOKE, shaft)
            for t in (right+0.054, u-0.054):
                f.pier(t-0.023, t+0.023, HOME, CAP, 0.462, 0.543, TRIM, shade=SMOKE)
        else:
            f.pier(right, u, HOME, CAP, 0.31, 0.478, face_tint, shaft)

    # Two lower shadow courses. A stepped triple cornice crowns the tower.
    pitch = (CAP-HOME)/ROWS
    for j in (1, 2, 31, 32, 33):
        y = HOME+pitch*j
        f.band(y-0.042, y+0.115, 0.286, 0.647, BRONZE)
    f.band(CAP-0.094, CAP+0.153, 0.25, 0.71, BRONZE)
    f.wall(0, w, CAP+0.153, TOP-0.2, 0.304, WHITE, (0, 1232, 480, 1270))
    for k in range(1, 3):
        u = w*k/3
        f.pier(u-0.067, u+0.067, CAP+0.153, TOP-0.20,
               0.285, 0.483, MARBLE, shade=ASH)
    f.band(TOP-0.2, TOP, 0.032, 0.564, MARBLE)


def shop(f, a, b, low, high, width, front, seed, retail=True):
    """Recessed panes with a paired metal frame at street level."""
    count = min(12, max(2, round((b-a)/width)))
    u = ((seed*7)%(13-count))*40
    y, v = (968, 1110) if retail else (1120, 1220)
    f.wall(a, b, low, high, front, WHITE, (u, y, u+count*40, v), True)
    for j in range(1, count):
        if not retail and j%2:
            continue
        x = a+(b-a)*j/count
        s = 0.065 if j%3 == 0 else 0.035
        f.pier(x-s, x+s, low, high, front, front+0.072, GREY, shade=SMOKE)


def west_door(f):
    """Keep the projection, supports, anchors and frames of the baked canopy.

    Slot 4 in bake_-2_4.json sits at -1178.4,18.6,4380 with yaw -1.42.
    The dark reveal is deliberately open beside and above the doors where
    the native frame and tie rods meet the mapped wall.
    """
    mid = 6.7895
    l, r = mid-2.77, mid+2.77
    f.wall(l, r, 0.43, 4.695, 0.239, WHITE, (160, 968, 320, 1110), True)
    for j in range(5):
        u = l+(r-l)*j/4
        f.pier(u-0.036, u+0.036, 0.437, 4.69, 0.227, 0.306, SMOKE, shade=DARK)
    f.wall(l, r, 4.10, 4.196, 0.323, SILVER)
    f.cap(l, r, 4.10, 0.232, 0.323, -1, DARK)
    f.wall(l, r, 1.754, 1.874, 0.32, GREY)
    f.wall(l+0.15, r-0.15, 4.212, 4.267, 0.317, WHITE, LIGHT, True)
    f.wall(l, r, 1.41, 1.66, 0.335, SMOKE)
    f.wall(l, r, 2.773, 2.803, 0.329, SILVER)
    for a, b in ((l+0.082, mid-1.44), (mid+1.44, r-0.082)):
        f.wall(a, b, 2.881, 3.066, 0.27, SILVER)
        f.wall(a+0.095, b-0.095, 2.938, 2.991, 0.296, WHITE, LIGHT, True)
    for sign in (-1, 1):
        u = mid+sign*0.163
        f.pier(u-0.021, u+0.021, 2.259, 3.217, 0.305, 0.377, BEIGE)
        for y in (2.275, 3.148):
            f.pier(u-0.016, u+0.016, y, y+0.045, 0.23, 0.323, TRIM)
        u = mid+sign*3.435
        f.pier(u-0.12, u+0.12, 0, BASE, 0.235, 0.426, TRIM, shade=SMOKE)
    # Extended returns at the two shop bays outside the canopy drip line.
    for a, b in ((0, mid-3.30), (mid+3.30, f.w)):
        shop(f, a, b, 0, BASE, 1.6, 0.267, 4)
        f.end(b if a == 0 else a, 0, BASE, 0.02, 0.272, 1 if a == 0 else -1, DARK)
    f.cap(mid-3.30, mid+3.30, BASE, 0.013, 0.236, -1, DARK)


def station_screen(f):
    """Upright louvres and paired stone piers facing the station."""
    w = f.w
    f.wall(0, w, BASE, CLUB+1.09, 0.265, WHITE, FINS)
    for a, b in ((0, w*0.091), (w*0.248, w*0.337),
                 (w*0.663, w*0.752), (w*0.909, w)):
        f.pier(a, b, BASE, CLUB+1.09, 0.264, 0.561, WHITE, TILE)
    for end, sign in ((0, -1), (w, 1)):
        f.end(end, BASE+0.318, CLUB+1.09, 0.254, 0.561, sign, REVEAL)
    for y in (MEZZ-0.6, CLUB-1.53):
        f.wall(w*0.07, w*0.93, y, y+0.88, 0.505, MARBLE)
        f.cap(w*0.07, w*0.93, y, 0.285, 0.505, -1, REVEAL)
        f.cap(w*0.07, w*0.93, y+0.88, 0.285, 0.505, 1, MARBLE)
    for j in range(1, 27):
        x = w*j/27
        f.pier(x-0.016, x+0.016, BASE+0.07, CLUB-0.032,
               0.562, 0.602, SILVER, shade=GREY)
    f.wall(0, w, CLUB-0.051, CLUB+0.034, 0.624, MARBLE)
    f.wall(0.15, w-0.15, CLUB-0.137, CLUB-0.084, 0.621, WHITE, LIGHT, True)


def frieze(f):
    """Lifted stone band wrapping the three wall returns of the NW recess."""
    w, i = f.w, f.i
    if i in (1, 3):
        f.wall(0, w, CLUB+0.156, CLUB+1.09, 0.288, WHITE, VENT)
        for u in (0.63, w*0.5, w-0.63):
            f.pier(u-0.16, u+0.16, CLUB+0.156, CLUB+1.09, 0.265, 0.581, STONE)
        f.end(0 if i == 1 else w, CLUB+1.09, HOME-0.13, 0.287, 0.65,
              -1 if i == 1 else 1, TRIM)
    f.wall(0, w, CLUB+1.09, HOME-0.13, 0.65, WHITE, TILE)
    f.cap(0, w, CLUB+1.09, 0.245, 0.65, -1, BRONZE)
    f.cap(0.63, w-0.63, CLUB+1.065, 0.468, 0.535, -1, WHITE, LIGHT, True)


def base(f):
    """Retail and common floors confined to the sixteen existing faces."""
    w, i = f.w, f.i
    if i == 4:
        west_door(f)
    else:
        shop(f, 0, w, 0, BASE, 1.69, 0.268, i)
    for a, b in ((0, 0.48), (w-0.48, w)):
        f.pier(a, b, 0, BASE, 0.258, 0.418, TRIM, TILE, SMOKE)
    f.band(BASE, BASE+0.315, 0.236, 0.524, DARK)
    if i in (1, 2, 3, 4, 8, 9, 10, 11, 12):
        f.wall(0.56, w-0.56, BASE+0.046, BASE+0.092, 0.546, WHITE, LIGHT, True)
    if i == 2:
        station_screen(f)
    else:
        # The low Hangang-daero frontage has glass under a fluted fascia.
        shop(f, 0, w, BASE+0.315, MEZZ, 1.74, 0.282, 1+i, False)
        f.band(MEZZ-0.13, MEZZ+0.126, 0.241, 0.444, TRIM)
        if i in (8, 9, 10, 11, 12):
            f.wall(0, w, MEZZ+0.126, CLUB, 0.298, WHITE, FINS)
            count = round(w/0.71)
            for j in range(1, count):
                u = w*j/count
                f.pier(u-0.045, u+0.045, MEZZ+0.147, CLUB,
                       0.276, 0.512, SILVER, shade=GREY)
        elif i in (1, 3):
            f.wall(0, w, MEZZ+0.126, CLUB, 0.298, 0xb8c0cb, TILE)
        elif i in (5, 13):
            f.wall(0, w, MEZZ+0.126, CLUB, 0.298, WHITE, VENT)
        else:
            f.wall(0, w, MEZZ+0.126, CLUB, 0.298, WHITE, TILE)
        f.band(CLUB, CLUB+0.156, 0.262, 0.444, SMOKE)
        if i not in (1, 3):
            f.wall(0, w, CLUB+0.156, HOME, 0.288, WHITE, TILE)
    if i in (1, 2, 3):
        frieze(f)
    f.band(HOME-0.13, HOME+0.162, 0.242, 0.68, GREY)


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    out.parent.mkdir(exist_ok=True, parents=True)
    gp.BUILD = str(out.parent)
    pts = outline()
    for i in range(len(pts)):
        face = Face(pts, i)
        base(face)
        apartments(face)
    print('Residence, pre-weld triangles', sum(len(q)-2 for q in BODY.f + GLAZING.f))
    with tempfile.TemporaryDirectory(dir=out.parent) as folder:
        images = []
        for key, img in zip(('Residence glass and stone', 'Residence evening'), atlas()):
            path = Path(folder) / (key+'.png')
            img.save(path, optimize=True)
            images.append(bpy.data.images.load(str(path)))
        day, night = images
        frame = gp.material('Residence panels', day, 0.50)
        pane = gp.material('Residence lights', day, 0.29)
        tree = pane.node_tree
        light = tree.nodes.new('ShaderNodeTexImage')
        light.image = night
        bsdf = tree.nodes['Principled BSDF']
        tree.links.new(light.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = 1
        gp.make_obj('Residence stone', BODY, frame)
        gp.make_obj('Residence glass', GLAZING, pane)
        bpy.ops.export_scene.gltf(
            filepath=str(out), export_format='GLB', export_yup=True,
            export_vertex_color='ACTIVE', export_all_vertex_colors=False,
            export_image_format='AUTO', export_animations=False,
            export_cameras=False, export_lights=False)


if __name__ == '__main__':
    export(Path(sys.argv[sys.argv.index('--')+1]).resolve())
