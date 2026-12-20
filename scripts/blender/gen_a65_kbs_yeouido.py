"""여의도 KBS 본관. +X along the building towards the Assembly, +Z towards Yeouido Park.

Run from the repo root with Blender 4.3, Pillow, numpy and Noto Sans CJK Bold (SIL OFL).
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_a65_kbs_yeouido.py -- raw.glb
cp raw.glb kbs-yeouido.glb
node scripts/compress-heroes.mjs kbs-yeouido.glb

Public references studied on 2026-12-16. All texture art and meshes generated here.
* KBS visitor guide, undated. The tour hall's stepped blue portal and adjacent
  radio window, station 8 on the walk. The main entrance and stair, station 1.
  https://audiencecenter.kbs.co.kr/kbstourhall
  https://static.kbs.co.kr/audiencecenter/kbson/202408/20240830165302800939.jpg
  https://audiencecenter.kbs.co.kr/kbstourhall/dulegilGuide
  https://audiencecenter.kbs.co.kr/static/images/bg/img_dulegil01-4-pc.jpg
  https://audiencecenter.kbs.co.kr/static/images/bg/img_dulegil07-3-pc.jpg
  https://audiencecenter.kbs.co.kr/static/images/bg/img_dulegil08-2-pc.jpg
  https://about.kbs.co.kr/index.html?sname=kbs&stype=location
* 2025-03-01. Colonnade and soffit, southwest approach, parking and old wing.
  https://commons.wikimedia.org/wiki/File:KBS본관_전경.jpg
  https://commons.wikimedia.org/wiki/File:KBS본관건물.jpg
  https://commons.wikimedia.org/wiki/File:KBS본관_건물주변.jpg
  https://commons.wikimedia.org/wiki/File:KBS본관_주차장.jpg
* 2018-03-31, back and southwest office bands. 2022-09-18, northeast deck.
  https://commons.wikimedia.org/wiki/File:KBS_Main_Building_in_2018.jpg
  https://commons.wikimedia.org/wiki/File:Korea_Public_Broadcasting_Corporation_KBS.jpg
* 2008-10-04, northeast wall, roof and earlier antenna. The long antenna tip
  is absent in the 2025 close-up. 2018-05-06, miniature only, three stairs.
  https://commons.wikimedia.org/wiki/File:Korea_Broadcasting_System_(KBS)_한국방송공사_(5481447848).jpg
  https://commons.wikimedia.org/wiki/File:KBS_본관.jpg
* Plan adapted from OpenStreetMap contributors (ODbL). The 2018 building
  relation, 14 portico piers (ways 461120772 to 461120785, 2021-07-22),
  2019-04-09 tower position and 2023-10-16 cornice, apron and planting beds.
  https://www.openstreetmap.org/relation/8814871
  https://www.openstreetmap.org/way/634089289
  https://www.openstreetmap.org/way/461120772
  https://www.openstreetmap.org/way/461120786
  https://www.openstreetmap.org/way/461120787
  https://www.openstreetmap.org/way/1216017755
  https://www.openstreetmap.org/way/1216017759

Heights are estimates from the photographed proportions and mapped 9 m bays.
The visible front has lobby glazing and three office bands above the deck.
The 2025 photo of the colonnade with mast tip fits about 70 m overall at the
mapped mast location. OSM height fields for this part are inconsistent.
The hidden roof plant, rear infill, terrace limits, steps, flags, accessories,
glazing and night lighting are approximations. Plain lettering replaces logos.
The game DEM constrains the paving, terrace and stair feet. The separate glass
wing and pedestrian bridges already in the game are outside this model.
"""
from math import cos, sin, pi, floor, hypot, atan2
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory
import json
import struct
import sys

import bpy
from mathutils import Vector
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageColor

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path.cwd() / 'scripts' / 'blender'))
from station_coex import Layer, SIZE, UV


FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
UP = (0, 1, 0)
DOWN = (0, -1, 0)
DECK = 3.14
SOFFIT = 20.98
ROOF = 23.48
PITCH = 9.02
MX, MZ = 2.4, -9.5
CX = 1.23
STONE = Layer('Yeouido limestone and tile', .65, .05)
METAL = Layer('Enamel and aluminium', .35, .43)
LIGHT = Layer('Rooms and lanterns', .235, .19, 1.24)
PINE = Layer('Pine and planting', .93, 0)
LAYERS = STONE, METAL, LIGHT, PINE

PALETTE = {
    'salt': '#f2eee2', 'chalk': '#e3e0d7', 'dust': '#c5c3bc', 'sand': '#a3a19a',
    'ash': '#85888b', 'slate': '#545764', 'lead': '#404452', 'black': '#171d27',
    'night': '#030508', 'navy': '#1a2847', 'sky': '#1482cf', 'bay': '#085592',
    'sea': '#16489e', 'lilac': '#7599bc', 'stainless': '#b2bcc0', 'pewter': '#727e89',
    'basalt': '#343844', 'mist': '#949aa4', 'zinc': '#70717e', 'olive': '#607156',
    'moss': '#405333', 'green': '#314637', 'fir': '#203d33', 'dry': '#84804d',
    'bark': '#654537', 'twig': '#422f27', 'soil': '#453b2f', 'roof': '#698984',
    'terracotta': '#ae3930', 'oxide': '#c95442', 'red': '#fc2924', 'scarlet': '#ff9170',
    'ivory': '#fff2cf', 'custard': '#ffdf9b', 'sun': '#c59757', 'chalklit': '#e9f5ff',
    'fog': '#aab6c3', 'tungsten': '#d89852', 'chocolate': '#744c3c', 'teak': '#896650',
    'lampblue': '#549be0', 'drip': '#344451', 'silver': '#d4d8d9', 'glass': '#3b525e',
}


def rgb(key):
    return ImageColor.getrgb(PALETTE.get(key, key))


def tint(key, t):
    return tuple(min(255, max(0, round(c*t))) for c in rgb(key))


def paint(day, mask, rect, color, lit=None):
    day.rectangle(rect, fill=rgb(color))
    if lit:
        mask.rectangle(rect, fill=rgb(lit))


class Atlas:
    """Pad each piece before palette reduction so oblique views keep their edges."""
    def __init__(self):
        self.tiles = {}
        UV.clear()

    def tile(self, key, w, h, colour):
        self.tiles[key] = im = Image.new('RGB', (w, h), rgb(colour))
        return ImageDraw.Draw(im)

    def finish(self):
        sheet = Image.new('RGB', (SIZE, SIZE), '#4a5056')
        brush = ImageDraw.Draw(sheet)
        for i, (k, colour) in enumerate(PALETTE.items()):
            a, b = i % 32 * 32, i // 32 * 32
            brush.rectangle((a, b, a+31, b+31), fill=colour)
            UV[k] = a+16, b+16, 0, 0
        skyline = [64] * SIZE
        for key, im in sorted(self.tiles.items(), key=lambda e: -e[1].height):
            w, h = im.size
            bottom, left = min((max(skyline[j:j+w+8]), j) for j in range(0, SIZE-w-7, 4))
            assert bottom+h+8 <= SIZE, key
            for j in range(left, left+w+8):
                skyline[j] = bottom+h+8
            x, y = left+4, bottom+4
            UV[key] = x+.5, y+.5, w-1, h-1
            for dx, dy in ((0, -4), (0, 4), (-4, 0), (4, 0)):
                sheet.paste(im, (x+dx, y+dy))
            sheet.paste(im, (x, y))
        return sheet.quantize(colors=184, dither=Image.Dither.NONE)

    def granite(self, key, base, w, h, cols, rows, age=False):
        dr = self.tile(key, w, h, base)
        rng = Random(key)
        for i in range(cols):
            for j in range(rows):
                x, y = round(w*i/cols), round(h*j/rows)
                r, s = round(w*(i+1)/cols)-1, round(h*(j+1)/rows)-1
                factor = rng.uniform(.966, 1.034)
                dr.rectangle((x, y, r, s), fill=tint(base, factor))
                if age:
                    for k in range(x, r, 2):
                        length = int(rng.betavariate(1, 5)*(s-y))
                        dr.line((k, y, k, y+length), fill=tint(base, factor*.938))
                for _ in range((s-y)*(r-x)//39):
                    dr.point((rng.randint(x, r), rng.randint(y, s)),
                             fill=tint(base, rng.choice((.89, 1.06))*factor))
                dr.line((x, y, r, y), fill=tint(base, .52 if key == 'pier' and j % 3 == 0 else .73))
                dr.line((x, y, x, s), fill=tint(base, .79))
                dr.line((r, y+1, r, s), fill=tint(base, 1.09))
                dr.line((x+1, s, r, s), fill=tint(base, 1.08))

    def word(self, key, text, w, h, ink, backing, size=.77):
        dr = self.tile(key, w, h, backing)
        font = ImageFont.truetype(FONT, round(h*size), index=1)
        if font.getlength(text) > w-10:
            font = ImageFont.truetype(FONT, int(font.size*(w-10)/font.getlength(text)), index=1)
        x0, y0, x1, y1 = dr.textbbox((0, 0), text, font=font)
        dr.text(((w-x1-x0)//2, (h-y1-y0)//2), text, fill=rgb(ink), font=font)

    def windows(self):
        for i, colour in enumerate(('#303c49', '#5e747e', '#85949a', '#989787',
                                    '#8d9289', '#3b3643', '#586365', '#29384a')):
            d = self.tile('lite'+str(i), 64, 92, colour)
            rng = Random(27*i)
            for y in range(92):
                d.line((0, y, 63, y), fill=tint(colour, 1.17-y*.004))
            blind = [5, 24, 48, 81, 84, 72, 55, 8][i]
            for y in range(4, blind, 3):
                d.line((3, y, 60, y), fill=tint(colour, .87))
                d.line((3, y+1, 60, y+1), fill=tint(colour, 1.055))
            if blind < 65:
                for x in range(5, 61, 13):
                    d.rectangle((x, rng.randint(51, 74), x+10, 90), fill=tint(colour, .65))
                    d.rectangle((x+1, 76, x+4, 90), fill=tint(colour, .93))
                if i % 2:
                    d.polygon([(9, 29), (45, 30), (49, 32), (14, 31)], fill='#c0cfcf')
            d.line((60, 6, 60, 86), fill=tint(colour, .73), width=2)
            d.rectangle((0, 0, 63, 3), fill=rgb('black'))
            d.rectangle((0, 88, 63, 91), fill=rgb('lead'))
            d.line((4, 86, 58, 86), fill=rgb('mist'))
            for x in (0, 63):
                d.line((x, 0, x, 91), fill=rgb('black'), width=3)
        for i, colour in enumerate(('#f8c585', '#a8c3cc', '#886348', '#202d39')):
            d = self.tile('night'+str(i), 64, 92, 'night')
            for y in range(6, 86):
                k = 1.05-abs(y-31)*.009
                d.line((4, y, 58, y), fill=tint(colour, k*(.87 if y % 4 == 0 else 1)))
            if i != 3:
                d.polygon([(8, 16), (41, 16), (52, 20), (19, 20)], fill=tint(colour, 1.6))
                for x in range(6, 55, 21):
                    d.rectangle((x, 74+x%7, x+16, 86), fill=tint(colour, .32))
            d.line((53, 6, 53, 84), fill=tint(colour, .44))

    def outer_lobby(self, d, n, i):
        day, night = ('#405b6a', '#9d7b49') if i == 3 else ('#354252', '#695541')
        for y in range(164):
            d.line((0, y, 95, y), fill=tint(day, 1.12-y*.003))
            n.line((0, y, 95, y), fill=tint(night, 1.05-y*.002))
        for y in [10, 28, 39, 45]:
            paint(d, n, (0, y, 95, y+2), 'pewter', '#67533e')
            paint(d, n, (26, y-1, 56, y), 'fog', 'ivory')
        if i == 3:
            for j in range(7):
                paint(d, n, (j*14, 55, j*14+5, 126), 'drip', '#67533f')
            paint(d, n, (0, 106, 66, 128), 'glass', '#44392f')
        else:
            paint(d, n, (12, 46, 34, 127), 'glass', '#b39774')
            paint(d, n, (16, 46, 19, 127), 'pewter', '#d5b38b')
            paint(d, n, (52, 60, 95, 109), 'navy', '#223f58')
        paint(d, n, (0, 128, 95, 131), 'basalt', '#5d4333')
        d.polygon([(25, 0), (29, 0), (15, 161), (11, 161)], fill='#4a6273')
        d.ellipse((39, 104, 56, 121), outline='#cfad5e', width=3)
        for g in (d, n):
            g.rectangle((0, 0, 95, 163), outline=rgb('black' if g is d else 'night'), width=3)

    def entry(self):
        for i in range(5):
            d = self.tile('lobby'+str(i), 96, 164, 'glass')
            n = self.tile('interior'+str(i), 96, 164, 'night')
            if i >= 3:
                self.outer_lobby(d, n, i)
                continue
            for y in range(163):
                d.line((0, y, 95, y), fill=tint('#324a5e', .69+abs(97-y)*.005))
            # Reflected light, receding ceiling fins, floors and internal joinery.
            for y in [11, 24, 33, 40, 46]:
                paint(d, n, (0, y, 95, y+2), 'pewter', '#754e34')
                paint(d, n, (22, y-1, 34, y), 'silver', 'ivory')
                paint(d, n, (63, y-1, 74, y), 'fog', 'ivory')
            paint(d, n, (4, 50, 92, 127), ['#33495d', '#243852', '#243136'][i],
                  ['#c5b48e', '#5a87a1', '#a06944'][i])
            for x in [4, 52]:
                paint(d, n, (x, 62, x+37, 116), ['#31505d', '#1a4679', '#243a4c'][i],
                      ['#544638', '#235986', '#453a37'][i])
                paint(d, n, (x+7, 69, x+26, 72), '#839492', 'fog')
                paint(d, n, (x+6, 77, x+27, 78), '#6d8891', 'lilac')
            paint(d, n, (2, 128, 92, 160), '#56616b', '#654a39')
            paint(d, n, (32, 104, 92, 117), '#293440', '#674536')
            paint(d, n, (28, 101, 94, 104), '#6d808d', '#c3af88')
            for x in range(4, 93, 4):
                h = int(44+sin(.5+x*.1+i)*8+sin(1.7*x)*5)
                d.line((x, h, x+3, h), fill='#859b96', width=2)
                d.line((x, h+3, x+3, h+4), fill='#2c3c3a', width=3)
            d.polygon([(26, 0), (30, 0), (15, 161), (11, 161)], fill='#516577')
            for g in (d, n):
                g.rectangle((0, 0, 95, 163), outline=rgb('black' if g is d else 'night'), width=3)
            if i != 2:
                d.ellipse((39, 104, 56, 121), outline='#cfad5e', width=3)
                n.ellipse((39, 104, 56, 121), outline='#a58245', width=2)

    def details(self):
        self.granite('timber', '#7a5241', 142, 94, 9, 1, True)
        self.granite('pier', '#ded7c9', 50, 492, 1, 27)
        wash = self.tile('wash', 50, 492, 'night')
        for y in range(492):
            k = (1.0 if y % 18 else .67)*(.125+.28*y/492)
            wash.line((0, y, 49, y), fill=tint('#bea17a', k))
        self.granite('dressed', '#dddcd8', 111, 208, 3, 8)
        self.granite('course', '#dcdcd9', 134, 50, 3, 1)
        self.granite('deck', '#c5bfb5', 174, 122, 8, 5)
        self.granite('sawn', '#c9c5ba', 130, 48, 5, 2)
        self.granite('paving', '#b9b3a9', 232, 232, 14, 14)
        self.granite('fascia', '#c5c7c6', 198, 63, 2, 1, True)
        self.granite('plinth', '#b3ada4', 143, 83, 5, 5, True)
        self.granite('stair', '#d8d1c0', 224, 16, 8, 1)
        self.granite('membrane', '#789995', 125, 125, 6, 5)
        self.granite('cladding', '#717b89', 132, 59, 7, 1)
        d = self.tile('spandrel', 121, 62, 'lead')
        for i in range(3):
            for j in range(3):
                x, y = i*40, j*21
                d.rectangle((x, y, x+39, y+20), fill=tint('#514f5c', .88+.04*j+.03*i))
                d.rectangle((x+1, y, x+39, y+19), outline=rgb('basalt'))
                d.line((x+1, y+2, x+38, y+2), fill='#72717a')
                d.line((x+2, y+18, x+38, y+18), fill='#2d2e37')
        d = self.tile('duct', 88, 53, 'black')
        for j in range(4, 48, 4):
            d.line((3, j, 84, j), fill=rgb('ash'))
            d.line((3, j+1, 84, j+1), fill=rgb('lead'))
        d.rectangle((0, 0, 87, 52), outline=rgb('pewter'), width=2)
        d = self.tile('roofscreen', 162, 63, 'pewter')
        for x in range(0, 165, 18):
            d.rectangle((x, 2, x+17, 59), fill='#96a5a8', outline='#717e86')
            d.line((x+2, 5, x+2, 58), fill='#b9c4c4')
            d.line((x+16, 5, x+16, 59), fill='#61747a', width=2)
        d.rectangle((0, 0, 161, 5), fill='#455867')
        d = self.tile('flute', 120, 64, 'dust')
        for i in range(0, 120, 5):
            d.line((i, 0, i, 64), fill=rgb('ash'))
            d.line((i+1, 0, i+1, 64), fill=rgb('chalk'))
        d = self.tile('tactile', 96, 18, '#c3964d')
        for x in range(4, 96, 8):
            for y in [5, 13]:
                d.ellipse((x-2, y-2, x+2, y+2), fill='#ead085')
        self.word('litname', 'KBS', 217, 80, 'fog', '#1f2731', .94)
        self.word('litkorean', '한국방송', 246, 66, 'lampblue', '#1f2731', .83)
        self.word('initials', 'KBS', 217, 80, 'navy', '#dad8d2', .94)
        self.word('hangeul', '한국방송', 246, 66, '#1163a1', '#dad8d2', .83)
        self.word('tour', 'KBS 견학홀', 298, 59, 'salt', 'sky')
        self.word('radio', 'KBS CoolFM', 198, 40, 'chalk', 'bay')
        self.word('tourlit', 'KBS 견학홀', 298, 59, 'chalklit', '#124f7a')
        self.word('guide', '견학홀', 142, 48, 'ivory', 'navy')
        for i in (1, 8):
            d = self.tile('walk'+str(i), 88, 204, 'navy')
            d.polygon([(0, 0), (0, 204), (58, 204)], fill='#233b75')
            font = ImageFont.truetype(FONT, 33, index=1)
            d.ellipse((21, 10, 65, 54), fill='#eaebe9')
            d.text((43, 27), str(i), fill=rgb('navy'), anchor='mm', font=font)
            d.line((16, 86, 44, 86, 44, 110, 72, 110, 72, 71, 16, 71, 16, 86),
                   fill=rgb('lilac'), width=3)
            for p in [(16, 86), (44, 110), (72, 71)]:
                d.ellipse((p[0]-3, p[1]-3, p[0]+3, p[1]+3), fill=rgb('salt'))
            font = ImageFont.truetype(FONT, 21, index=1)
            for j, text in enumerate(['KBS', '둘레길']):
                d.text((44, 142+j*24), text, fill=rgb('chalk'), anchor='mm', font=font)
        # Taegeukgi. Plain blue cloth on the two flanking poles.
        d = self.tile('flag', 162, 108, 'salt')
        a = atan2(2, 3)
        def xy(x, y):
            return (81+x*cos(a)-y*sin(a), 54+x*sin(a)+y*cos(a))
        d.ellipse((54, 27, 108, 81), fill='#18428a')
        d.pieslice((54, 27, 108, 81), 180+a*180/pi, 360+a*180/pi, fill='#c82e42')
        for sign, c in [(-1, '#c82e42'), (1, '#18428a')]:
            x, y = xy(sign*13.5, 0)
            d.ellipse((x-13.5, y-13.5, x+13.5, y+13.5), fill=c)
        for sx, sy, broken in [(-1, -1, ()), (1, 1, (0, 1, 2)), (1, -1, (0, 2)), (-1, 1, (1,))]:
            for i in range(3):
                # Radial direction to the corner and perpendicular strokes.
                for start, end in ([(-13, -1.6), (1.6, 13)] if i in broken else [(-13, 13)]):
                    x0 = 41+i*6
                    d.polygon([(81+sx*(x*cos(a)-y*sin(a)), 54+sy*(x*sin(a)+y*cos(a)))
                               for x, y in [(x0, start), (x0, end), (x0+4, end), (x0+4, start)]],
                              fill='#202331')


def uv(a=0, b=1, c=0, d=1):
    return [(a, c), (b, c), (b, d), (a, d)]


class Wall:
    """Horizontal position along a wall, altitude and normal offset in metres."""
    def __init__(self, x=0, z=0, dx=1, dz=0):
        self.x, self.z, self.dx, self.dz = x, z, dx, dz
        self.out = -dz, 0, dx

    def at(self, x, y, z):
        return (self.x+self.dx*x-self.dz*z, y, self.z+self.dz*x+self.dx*z)

    def face(self, a, b, y, h, d, key, layer=STONE, night=None, coords=None):
        layer.panel([self.at(a, y, d), self.at(b, y, d), self.at(b, h, d), self.at(a, h, d)],
                    self.out, key, coords, night)

    def side(self, x, y, h, d, e, key, sign=1, layer=STONE):
        layer.panel([self.at(x, y, d), self.at(x, y, e), self.at(x, h, e), self.at(x, h, d)],
                    (self.dx*sign, 0, self.dz*sign), key)

    def ledge(self, a, b, y, d, e, key, upward, layer=STONE, night=None):
        layer.panel([self.at(a, y, d), self.at(b, y, d), self.at(b, y, e), self.at(a, y, e)],
                    UP if upward else DOWN, key, lit=night)

    def strip(self, a, b, y, h, d, e, key, layer=STONE, caps=True):
        self.face(a, b, y, h, e, key, layer)
        self.side(a, y, h, d, e, key, -1, layer)
        self.side(b, y, h, d, e, key, 1, layer)
        if caps:
            self.ledge(a, b, y, d, e, key, False, layer)
            self.ledge(a, b, h, d, e, key, True, layer)

    def slope(self, a, b, y, h, d, e, key, layer=STONE):
        layer.panel([self.at(a, y, d), self.at(b, y, d), self.at(b, h, e), self.at(a, h, e)],
                    self.out, key)


def rod(a, b, r, key='stainless', layer=METAL, n=4, top=False, r2=None, foot=False):
    axis = (Vector(b)-Vector(a)).normalized()
    x = axis.orthogonal().normalized()
    z = x.cross(axis).normalized()
    ring = [x*cos(i*2*pi/n)+z*sin(i*2*pi/n) for i in range(n)]
    low = [Vector(a)+p*r for p in ring]
    high = [Vector(b)+p*(r if r2 is None else r2) for p in ring]
    for i in range(n):
        layer.panel([low[i-1], low[i], high[i], high[i-1]], ring[i]+ring[i-1], key)
    if top:
        layer.panel(high, axis, key, [(.5, .5)]*n)
    if foot:
        layer.panel(low, -axis, key, [(.5, .5)]*n)


def box(a, b, y, h, z, d, key, layer=STONE):
    layer.box((a+b)/2, y, (z+d)/2, b-a, h-y, d-z, key)


def walls(a, b, z, d):
    return [(Wall(a, d), b-a), (Wall(b, d, 0, -1), d-z),
            (Wall(b, z, -1, 0), b-a), (Wall(a, z, 0, 1), d-z)]


class Ground:
    """Use the exact terrain triangles, accounting for the landmark rotation."""
    def __init__(self):
        root = Path.cwd()/'public/chunks'
        ref = json.loads((root/'manifest.json').read_text())['origin']
        dx = (126.916772-ref['lon'])*ref['kx']
        dz = (ref['lat']-37.524631)*ref['kz']
        data = (root/'height_-6_4.bin').read_bytes()
        magic, version, tx, tz, cell, n, halo = struct.unpack_from('<4sHhhHHH', data)
        assert (magic, version, cell) == (b'HDEM', 1, 10)
        self.x0 = dx-tx*1000 + halo*cell
        self.z0 = dz-tz*1000 + halo*cell
        self.h = np.frombuffer(data, '<i2', count=n*n, offset=16).reshape((n, n))*.1
        self.c, self.s = cos(.666), sin(.666)
        self.offset = 0
        self.offset = self.height(0, 0)

    def grid(self, x, z):
        return (self.x0+x*self.c+z*self.s)/10, (self.z0+z*self.c-x*self.s)/10

    def height(self, x, z):
        a, b = self.grid(x, z)
        i, j = floor(a), floor(b)
        u, v = a-i, b-j
        p, q, r, s = self.h[j:j+2, i:i+2].ravel()
        return (p+(q-p)*u+(r-p)*v if u+v <= 1 else s+(r-s)*(1-u)+(q-s)*(1-v))-self.offset

    def breaks(self, a, b, z):
        def grid(x):
            j, k = self.grid(x, z)
            return j, k, j+k
        marks = [a, b]
        for u, v in zip(grid(a), grid(b)):
            for j in range(floor(min(u, v))+1, floor(max(u, v))+1):
                marks.append(a+(b-a)*(j-u)/(v-u))
        return sorted(marks)

    def pave(self, a, b, c, d, key='paving', lift=.046):
        def clip(poly, f):
            result = []
            for k, p in enumerate(poly):
                q = poly[k-1]
                u, v = f(*q), f(*p)
                if u*v < 0:
                    result.append(tuple(x+(y-x)*u/(u-v) for x, y in zip(q, p)))
                if v >= 0:
                    result.append(p)
            return result

        x0, z0 = floor(a/10), floor(c/10)
        for gx in range(x0, floor(b/10)+1):
            for gz in range(z0, floor(d/10)+1):
                patch = [(max(a, gx*10), max(c, gz*10)), (min(b, gx*10+10), max(c, gz*10)),
                         (min(b, gx*10+10), min(d, gz*10+10)), (max(a, gx*10), min(d, gz*10+10))]
                cols, rows = zip(*(self.grid(*p) for p in patch))
                for i in range(floor(min(cols)), floor(max(cols))+1):
                    for j in range(floor(min(rows)), floor(max(rows))+1):
                        poly = patch
                        for f in (lambda x, z: self.grid(x, z)[0]-i,
                                  lambda x, z: i+1-self.grid(x, z)[0],
                                  lambda x, z: self.grid(x, z)[1]-j,
                                  lambda x, z: j+1-self.grid(x, z)[1]):
                            poly = clip(poly, f)
                        for sign in (-1, 1):
                            triangle = clip(poly, lambda x, z: sign*(sum(self.grid(x, z))-i-j-1))
                            vs = list(dict.fromkeys((round(x, 5), round(z, 5)) for x, z in triangle))
                            if len(vs) < 3:
                                continue
                            pos = [(x, self.height(x, z)+lift, z) for x, z in vs]
                            tex = [(x/10-gx, z/10-gz) for x, z in vs]
                            for t in range(1, len(vs)-1):
                                ix = [0, t, t+1]
                                p, q, r = [Vector(pos[k]) for k in ix]
                                if (q-p).cross(r-p).length < .00025:
                                    continue
                                STONE.panel([pos[k] for k in ix], UP, key, [tex[k] for k in ix])


def cornice():
    # Dark soffit, lightly fluted fascia and a deep outward cant under the coping.
    rings = [(20.98, 0), (21.05, .12), (21.18, .12), (21.26, 0),
             (22.42, 0), (22.5, .13), (23.24, 1.04), (23.49, 1.04),
             (23.49, .68), (23.02, .68)]
    names = ['basalt', 'silver', 'ash', 'fascia', 'dust', 'flute', 'chalk', 'silver', 'ash']
    x0, x1, z0, z1 = -61.12, 63.28, -49.24, 42.82
    Wall().ledge(x0, x1, SOFFIT, z0, z1, 'basalt', False, METAL)
    for i, (wall, width) in enumerate(walls(x0, x1, z0, z1)):
        for (y, d), (h, e), key in zip(rings, rings[1:], names):
            n = (13 if i % 2 == 0 else 9) if key in ('fascia', 'flute') else 1
            normal = UP if h == y else tuple(q*(1 if h > y else -1) for q in wall.out)
            for j in range(n):
                a, b = j/n, (j+1)/n
                METAL.panel([wall.at(t*(width+2*s)-s, r, s) for t, r, s in
                             [(a, y, d), (b, y, d), (b, h, e), (a, h, e)]], normal, key)
    for i in range(5):
        a = x0-.68+(x1-x0+1.36)*i/5
        b = x0-.68+(x1-x0+1.36)*(i+1)/5
        Wall().ledge(a, b, 23.02, z0-.68, z1+.68, 'membrane', True)
    # Raised central roof lantern with close-set vertical screens.
    box(-40.2, 42.7, 23.015, 23.46, -19.7, 24.6, 'pewter', METAL)
    for i, (w, width) in enumerate(walls(-39.42, 41.9, -19.06, 23.82)):
        n = 9 if i % 2 == 0 else 5
        for m in range(n):
            w.face(width*m/n, width*(m+1)/n, 23.46, 26.62, 0, 'roofscreen', METAL)
        for j in range(1, n*2):
            x = width*j/(2*n)
            w.strip(x-.12, x+.12, 23.46, 26.62, 0, .19, 'silver', METAL, False)
    box(-40.04, 42.52, 26.62, 26.9, -19.68, 24.44, 'lead', METAL)
    box(-40.21, 42.68, 26.9, 27.72, -19.85, 24.60, 'silver', METAL)
    box(-40.32, 42.79, 27.72, 27.87, -19.99, 24.73, 'chalk', METAL)
    Wall().ledge(-39.91, 42.39, 27.875, -19.57, 24.32, 'membrane', True)
    # Low screened fan housings, estimated on the side away from the park.
    for i in range(4):
        x = -34+22.5*i
        box(x-5.3, x+5.3, 23.01, 24.75, -39, -30, 'cladding', METAL)
        box(x-5.48, x+5.48, 24.75, 24.96, -39.18, -29.82, 'silver', METAL)
        for side in (-1, 1):
            cx = x+2.5*side
            rod((cx, 24.95, -34), (cx, 25.28, -34), 1.9, 'ash', METAL, 10)
            rod((cx, 25.27, -34), (cx, 25.35, -34), 1.76, 'lead', METAL, 10, True)
            rod((cx, 25.34, -34), (cx, 25.5, -34), .39, 'dust', METAL, 6, True)
    for sign in (-1, 1):
        box(1+6*sign-2, 1+6*sign+2, 27.87, 28.07, -18.7, 8, 'pewter', METAL)


def panes(w, a, b, y, h, d, rng, busy=False):
    """Individually authored day panes and off, warm or cool night treatments."""
    count = 6 if busy else 5
    n = rng.choice([0, 1, 2])
    blind = rng.choice([0, 1, 2, 3, 4, 5, 6])
    for i in range(count):
        x, r = a+(b-a)*i/count, a+(b-a)*(i+1)/count
        key = blind if rng.random() < .6 else rng.randint(0, 7)
        light = n if rng.random() < (.30 if busy else .23) else 3
        w.face(x, r, y, h, d, 'lite'+str(key), LIGHT, 'night'+str(light))
        if i and busy and y < 10:
            w.strip(x-.043, x+.043, 6.90, 20.27, d, .177, 'basalt', METAL, False)
    w.ledge(a, b, y, d, .11, 'zinc', True, METAL)
    w.ledge(a, b, h, d, .11, 'black', False, METAL)
    w.side(a, y, h, d, .11, 'lead', 1, METAL)
    w.side(b, y, h, d, .11, 'lead', -1, METAL)


def nameplate(w, centre):
    # Name in plain, non-brand typography, leaving out the emblem.
    w.face(centre-2.90, centre+2.90, 16.31, 18.53, .122, 'initials', LIGHT, 'litname')
    w.face(centre-3.00, centre+3.00, 13.7, 15.35, .122, 'hangeul', LIGHT, 'litkorean')


def portico(w, centre, variant):
    # Each lobby bay has 6 deep panes rather than a baked elevation.
    a, b = centre-3.99, centre+3.99
    entry = variant == 2
    studio = variant == 3
    treatment = 2 if studio else 1 if entry else 0
    d = -.53 if entry or studio else -.22
    w.side(a, DECK, 6.9, d, .11, 'dust', 1)
    w.side(b, DECK, 6.9, d, .11, 'dust', -1)
    w.ledge(a, b, 6.9, d, .11, 'ash', False)
    w.ledge(a, b, DECK+.017, d, .11, 'sawn', True)
    for i in range(6):
        x, r = a+(b-a)*i/6, a+(b-a)*(i+1)/6
        tone = treatment if entry or studio else [3, 4, 0, 0, 3, 4][(i+variant*2) % 6]
        mask = 'interior'+str(tone) if variant <= 8 or i < 3 else 'night3'
        w.face(x, r, DECK+.018, 5.4, d, 'lobby'+str(tone), LIGHT, mask)
        w.face(x, r, 5.4, 6.90, d, 'lite'+str((variant+i) % 3), LIGHT,
               'night1' if (i+variant) % 4 == 0 else 'night2')
        if i:
            w.strip(x-.047, x+.047, DECK+.017, 6.90, d, d+.13, 'silver', METAL, False)
        if i in [1, 2, 3, 4] and not studio:
            t = r-.13 if i % 2 else x+.13
            rod(w.at(t, 4.02, d+.16), w.at(t, 4.75, d+.16), .039, 'stainless')
            for y in (4.08, 4.71):
                rod(w.at(t, y, d), w.at(t, y, d+.16), .031, 'pewter', METAL, 3)
    w.strip(a, b, 5.38, 5.66, d+.09, d+.16, 'silver', METAL)
    if entry:
        # Four distinct receding blue portals at the left visitor entrance.
        for i in range(4):
            q = 3.90-.36*i
            h = 6.67-.26*i
            e = 1.61-.53*i
            for side in (-1, 1):
                x = centre+(q-.165)*side
                w.strip(x-.165, x+.165, DECK, h-.29, e-.39, e, 'sky', METAL)
            w.strip(centre-q, centre+q, h-.29, h, e-.39, e, 'sky', METAL)
        w.strip(centre-.16, centre+.16, DECK, 5.52, d, d+.19, 'sky', METAL)
        w.strip(centre-3.91, centre+3.91, 6.28, 6.90, 1.56, 1.68, 'sky', METAL)
        w.face(centre-3.69, centre-.47, 6.29, 6.89, 1.70, 'tour', LIGHT, 'tourlit')
    if studio:
        w.strip(a, b, 5.41, 6.89, d+.165, .016, 'course')
        w.strip(a+.25, b-.25, 6.39, 6.56, .017, 1.19, 'basalt', METAL)
        w.ledge(a+.48, b-.48, 6.378, .62, .88, 'ivory', False, LIGHT, 'custard')
        w.face(centre-1.23, centre+1.23, 5.72, 6.22, .048, 'radio', LIGHT, 'radio')
        for x in (centre-2.17, centre+2.17):
            rod(w.at(x, 6.54, 1.11), w.at(x, 7.49, .12), .032, 'lead')


def elevations():
    rng = Random(916772)
    x0, x1 = CX-PITCH*6.5, CX+PITCH*6.5
    for side, (w, width) in enumerate(walls(x0, x1, -45.62, 35.91)):
        front = side == 0
        count = 13 if side % 2 == 0 else 9
        span = width/count
        for i in range(count):
            a, b, mid = i*span, (i+1)*span, (i+.5)*span
            port = front and 2 <= i <= 10
            blank = (front and not port) or (side == 3 and i == 4)
            if blank:
                w.face(a, b, DECK, 20.30, .1, 'dressed')
                if (front and i == 1) or side == 3:
                    nameplate(w, mid)
            else:
                x, r = a+.525, b-.525
                if port:
                    portico(w, mid, i)
                else:
                    w.face(a, b, DECK, 6.90, .10, 'course')
                    if side == 2 and i in (3, 5, 9):
                        w.strip(mid-1.7, mid+1.7, DECK, 5.98, .11, .21, 'lead', METAL)
                        for j in (-1, 1):
                            q = mid+.79*j
                            w.face(q-.75, q+.75, DECK+.08, 5.89, .225,
                                   'lobby2', LIGHT, 'interior2')
                        w.strip(mid-2, mid+2, 6.1, 6.32, .1, 1.16, 'ash', METAL)
                narrow = (side == 2 or (side == 3 and i < 4))
                windows = [(8.60, 10.45), (12.86, 14.70), (17.05, 18.96)]
                if narrow:
                    windows = ([(13.84, 14.78)] if i % 3 == 0 or side == 3 else []) + [windows[-1]]
                key = 'spandrel' if port else 'course'
                y = 6.9
                for low, high in windows:
                    if low-y > 3:
                        w.face(a, b, y, low, .10, 'dressed')
                    else:
                        w.face(a, mid, y, low, .10, key, METAL if port else STONE)
                        w.face(mid, b, y, low, .10, key, METAL if port else STONE)
                    panes(w, x, r, low, high, -.105, rng, port)
                    y = high
                w.face(a, b, y, 20.30, .10, key, METAL if port else STONE)
            # Protruding stone comb under the dark roof soffit.
            w.face(a, b, 20.30, SOFFIT, .1, 'basalt')
            n = 18 if front else 16
            for j in range(n):
                p = a+(b-a)*(j+.5)/n
                l, r = p-.104, p+.104
                h, d = 20.27, .99
                w.ledge(l, r, h, .1, d, 'dust', False)
                w.face(l, r, h, SOFFIT, d, 'chalk')
                w.side(l, h, SOFFIT, .1, d, 'dust', -1)
                w.side(r, h, SOFFIT, .1, d, 'dust', 1)
        for i in range(count+1):
            x = span*i
            # Pilasters continue around the back with no colonnade.
            if (0 < i < count) or side % 2 == 0:
                w.strip(x-.53, x+.53, DECK-.05, 20.35, -.53, .55, 'pier', STONE, False)
            if front:
                w.face(x-.68, x+.68, DECK, SOFFIT, 5.54, 'pier', LIGHT, 'wash')
                for sign in (-1, 1):
                    w.side(x+sign*.68, DECK, SOFFIT, 3.94, 5.54, 'pier', sign)
                STONE.panel([w.at(t, y, 3.94) for t, y in
                             [(x-.68, DECK), (x+.68, DECK), (x+.68, SOFFIT), (x-.68, SOFFIT)]],
                            (0, 0, -1), 'pier')
                w.strip(x-.71, x+.71, DECK, DECK+.18, 3.94, 5.58, 'ash', METAL)
                if 1 < i < 12:
                    w.strip(x-.28, x+.28, 5.06, 6.07, 5.54, 5.79, 'silver', METAL)
                    w.face(x-.255, x+.255, 5.09, 6.04, 5.80, 'chalk', LIGHT, 'ivory')
            if i < count and front:
                for u in (.25, .75):
                    ctr = x+span*u
                    w.ledge(ctr-.205, ctr+.205, SOFFIT-.018, 2.66, 3.07, 'ivory', False, LIGHT, 'custard')


def mast():
    """Four tapering legs, triangulated bracing, two catwalks, short current tip."""
    def p(x, y, z):
        return MX+x, y, MZ+z
    levels = [(27.87, 5.64), (32, 3.94), (36.2, 2.90), (40.4, 2.14),
              (44.4, 1.74), (48.8, 1.48), (53.2, 1.31), (57.2, 1.05),
              (61.1, .86), (64.2, .69), (67.55, .59)]
    corners = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    for u, v in corners:
        STONE.box(MX+5.64*u, 27.87, MZ+5.64*v, 1.90, .72, 1.90, 'dust')
    for i, ((y, a), (h, b)) in enumerate(zip(levels, levels[1:])):
        paint = ('oxide', 'oxide', 'chalk', 'chalk', 'terracotta', 'terracotta',
                 'silver', 'silver', 'oxide', 'oxide')[i]
        r = .217 if i < 3 else .146 if i < 6 else .103
        for j, (u, v) in enumerate(corners):
            l, q = corners[j-1]
            t = p(b*u, h, b*v)
            rod(p(a*u, y, a*v), t, r, paint)
            rod(t, p(b*l, h, b*q), r*.78, paint)
            rod(p(a*l, y, a*q), t, r*.62, paint, METAL, 3)
            rod(p(a*u, y, a*v), p(b*l, h, b*q), r*.62, paint, METAL, 3)
    rod(p(0, 27.87, 0), p(0, 67.58, 0), .29, 'ash')
    for y, radius, colour in [(40.4, 3.64, 'chalk'), (53.2, 2.66, 'silver'),
                               (67.55, 1.09, 'terracotta')]:
        rod(p(0, y-.2, 0), p(0, y+.1, 0), radius, colour, METAL, 8, True, foot=True)
        if y < 60:
            for sign in (-1, 1):
                x, z = sign*radius*.71, sign*radius*.71
                rod(p(x, y+.7, z), p(x, y+1.24, z), .16, 'red', LIGHT, 6, True)
        vertices = [(cos(i*pi/4)*radius, sin(i*pi/4)*radius) for i in range(8)]
        for i, (x, z) in enumerate(vertices):
            rod(p(x, y, z), p(x, y+.89, z), .053, colour, METAL, 3)
            rod(p(x, y+.89, z), p(vertices[i-1][0], y+.89, vertices[i-1][1]), .055,
                colour, METAL, 3)
    # Small directional dishes fixed to the central lattice.
    for y, angle, radius in [(43.8, .18, 1.35), (47.60, -.76, .97), (50.8, .55, 1.12)]:
        d = Vector((sin(angle), -.19, cos(angle))).normalized()
        u = Vector((cos(angle), 0, -sin(angle)))
        v = d.cross(u)
        centre = Vector(p(0, y, 0))+d*2.44
        disk = [centre+radius*(cos(i*pi/6)*u+sin(i*pi/6)*v)+d*.44 for i in range(12)]
        for i, a in enumerate(disk):
            b = disk[i-1]
            METAL.panel([centre, a, b], d, 'silver')
            METAL.panel([centre-d*.21, a, b], -d, 'ash')
        rod(centre-d*1.9, centre+d*.96, .104, 'pewter', METAL, 5, True)
    rod(p(0, 67.55, 0), p(0, 69.62, 0), .16, 'chalk', METAL, 6)
    rod(p(0, 69.55, 0), p(0, 70, 0), .235, 'red', LIGHT, 6, True)


# Narrow planted aprons flank the broad flight and the two outer approaches.
# Their lip turns outward in section and wraps around the planted roof edge.
def podium():
    w = Wall()
    a, b = -61.48, 62.48
    for i in range(14):
        x, r = a+(b-a)*i/14, a+(b-a)*(i+1)/14
        w.ledge(x, r, DECK, -43, 36.52, 'deck', True)
        for j in range(3):
            w.ledge(x, r, DECK, 36.52+15.44*j/3, 36.52+15.44*(j+1)/3, 'deck', True)
    w.ledge(-58.05, 60.50, DECK, -46.15, -43.0, 'deck', True)
    for i, (wall, width) in enumerate(walls(a, b, -43.0, 51.96)):
        if i == 0:
            wall.face(0, width, -2.5, DECK, 0, 'plinth')
            continue
        n = 13 if i == 2 else 10
        for j in range(n):
            x, r = width*j/n, width*(j+1)/n
            wall.face(x, r, -2.6, DECK-.4, 0, 'plinth')
            if i != 2:
                for u in (x+1.17, x+5.43):
                    wall.face(u, u+2.06, .67, 2.25, .043,
                              'duct' if j % 3 == 0 else 'lite1', METAL)
                    if j % 3:
                        wall.strip(u+.98, u+1.08, .67, 2.25, .043, .1, 'pewter', METAL, False)
                    wall.strip(u-.075, u+2.135, .57, .68, .01, .13, 'sand')
            wall.face(x, r, DECK-.40, DECK, .01, 'course')
        if i != 2:
            for j in range(0, n*2):
                x, r = width*j/(n*2), width*(j+1)/(n*2)
                wall.strip(x-.05, x+.05, DECK, DECK+.95, -.13, -.023, 'ash', METAL, False)
                for y in (DECK+.47, DECK+.95):
                    rod(wall.at(x, y, -.064), wall.at(r, y, -.064), .067, 'silver')
    for i, (wall, width) in enumerate(walls(-58.05, 60.5, -46.15, -43.0)):
        if i:
            wall.face(0, width, -2.6, DECK, 0, 'plinth')
    for l, r, z in [(-61.48, -39, 57.82), (-29.72, -12.25, 58.45),
                    (12.83, 32.1, 58.45), (39.49, 62.48, 57.82)]:
        for j, (wall, width) in enumerate(walls(l, r, 51.96, z)):
            if j == 2:
                continue
            n = max(1, round(width/5.8))
            for i in range(n):
                x, q = width*i/n, width*(i+1)/n
                wall.face(x, q, -3.25, 1.89, 0, 'plinth')
                if j == 0:
                    mid = (x+q)*.5
                    if i % 3 != 1:
                        wall.face(mid-1.07, mid+1.07, .05, 1.34, .028, 'duct', METAL)
                    else:
                        for sign in (-1, 1):
                            p = mid+.536*sign
                            wall.face(p-.532, p+.532, .05, 1.34, .028, 'lite0', METAL)
                        wall.strip(mid-.042, mid+.042, .05, 1.34, .028, .083, 'ash', METAL, False)
                        wall.strip(mid-1.13, mid+1.13, 1.34, 1.44, 0, .095, 'silver', METAL)
                    wall.strip(mid-1.16, mid+1.16, -.06, .05, 0, .16, 'sand')
                wall.face(x, q, 1.89, 2.16, 0, 'lead')
                wall.face(x, q, 2.16, 2.73, 0, 'course')
                wall.slope(x, q, 2.73, 3.32, 0, .52, 'flute')
                wall.face(x, q, 3.32, 3.51, .52, 'sawn')
                wall.ledge(x, q, 3.51, -.54, .52, 'dust', True)
                STONE.panel([wall.at(t, y, -.54) for t, y in [(x, DECK), (q, DECK),
                             (q, 3.51), (x, 3.51)]], tuple(-v for v in wall.out), 'sand')
        for x, sign in [(l, -1), (r, 1)]:
            # Return the chamfer around each of the two outer corners.
            u = x+.52*sign
            STONE.panel([(x, 2.73, z), (x, 3.32, z+.52), (u, 3.32, z)], (sign, 0, 1), 'flute')
            STONE.panel([(x, 3.32, z+.52), (u, 3.32, z), (u, 3.51, z), (x, 3.51, z+.52)],
                        (sign, 0, 1), 'sawn')
            STONE.panel([(x, 3.51, z+.52), (x, 3.51, z), (u, 3.51, z)], UP, 'dust')
        w.ledge(l+.03, r-.03, DECK, 51.96, z-.39, 'deck', True)
        w.ledge(l+.52, r-.52, 3.36, z-3.34, z-.45, 'soil', True, PINE)
        box(l+.17, r-.17, 3.1, 3.5, z-3.69, z-3.32, 'sawn')
        size = (r-l-1.18)/5
        for i in range(5):
            mid = l+.59+size*(i+.5)
            m = .16 if i % 2 else .08
            box(mid-.497*size, mid+.497*size, 3.35, 3.72+m, z-1.22, z-.54, 'moss', PINE)


def stair(ground, a, b, z, count, handrails):
    # Terrain breakpoints make the foot meet the actual game surface. The
    # small lateral height difference disappears gradually towards the deck.
    y0 = lambda x: ground.height(x, z)+.046
    marks = [a]
    for x in sorted(ground.breaks(a, b, z)+[a+(b-a)*t/3 for t in (1, 2)]):
        if x-marks[-1] > .06 and b-x > .06:
            marks.append(x)
    marks.append(b)
    depth = (z-51.96)/count
    for i in range(count):
        def y(x, t=i):
            # Level out residual terrain camber within the flight's lower half.
            base = (y0(a)+y0(b))/2
            return base+(DECK-base)*t/count+(y0(x)-base)*max(0, 1-t/13)
        v, u = z-i*depth, z-(i+1)*depth
        for l, r in zip(marks, marks[1:]):
            tex = uv((l-a)/(b-a), (r-a)/(b-a))
            p, q = (l, y(l, i+1), v), (r, y(r, i+1), v)
            STONE.panel([(l, y(l)-(.16 if not i else 0), v), (r, y(r)-(.16 if not i else 0), v),
                         q, p], (0, 0, 1), 'sand')
            STONE.panel([p, q, (r, q[1], u), (l, p[1], u)], UP, 'stair', tex)
        for x, sign in ((a, -1), (b, 1)):
            STONE.panel([(x, -2.8, v), (x, -2.8, u), (x, y(x, i+1), u), (x, y(x, i+1), v)],
                        (sign, 0, 0), 'sawn')
    wall = Wall()
    for j in range(round((b-a)/3)):
        q = round((b-a)/3)
        wall.ledge(a+(b-a)*j/q, a+(b-a)*(j+1)/q, DECK+.016,
                   51.28, 51.73, 'tactile', True)
    if handrails:
        for x in (a+.24, b-.24):
            sign = 1 if x < (a+b)/2 else -1
            for q in [1.0, .68, .34]:
                rod((x, DECK+q, 51.95), (x, y0(x)+q, z), .063 if q == 1 else .04,
                    'stainless' if q == 1 else 'chocolate', METAL, 5, True)
            for j in range(7):
                v = z-(j+.25)*(z-51.96)/6.45
                h = y0(x)+(DECK-y0(x))*(z-v)/(z-51.96)
                rod((x, h-.19, v), (x, h+1, v), .073, 'chocolate')
                rod((x, h+.9, v), (x+sign*.11, h+.9, v), .038, 'ash')
    else:
        for x in (a+.20, b-.20):
            y = y0(x)
            q = .47
            STONE.panel([(x-q, y+.38, z), (x+q, y+.38, z), (x+q, DECK+.19, 51.96),
                         (x-q, DECK+.19, 51.96)], UP, 'sawn')
            for u in (-q, q):
                STONE.panel([(x+u, -2.7, z), (x+u, y+.38, z), (x+u, DECK+.19, 51.96),
                             (x+u, -2.7, 51.96)], (u, 0, 0), 'plinth')
            wall.face(x-q, x+q, y-.2, y+.38, z, 'dust')


def ramp(ground):
    # Fold the brown-panelled approach back on itself to span the game grade.
    a, b, c, e = -32, -29.72, -14.74, -12.87
    z, t, d = 59.01, 60.94, 62.90
    bottom = ground.height(a, t)+.062
    grade = ground.height(a, d)-ground.height(a, t)
    turn = (DECK+bottom)*.5
    low = -2.8

    def run(l, r, p, q, back, front, crossfall=0):
        STONE.panel([(l, p, back), (r, q, back), (r, q, front)], UP, 'deck', uv()[:3])
        STONE.panel([(l, p, back), (r, q, front), (l, p+crossfall, front)],
                    UP, 'deck', [(0, 0), (1, 1), (0, 1)])
        count = max(1, round((r-l)/4.1))
        for j in range(count):
            x, y = l+(r-l)*j/count, p+(q-p)*j/count
            u, h = l+(r-l)*(j+1)/count, p+(q-p)*(j+1)/count
            for v, direction in [(back, -1), (front, 1)]:
                if direction == 1:
                    y += crossfall*(1-j/count)
                    h += crossfall*(1-(j+1)/count)
                STONE.panel([(x, low, v), (u, low, v), (u, h, v), (x, y, v)],
                            (0, 0, direction), 'timber')
                rod((x, y, v), (u, h, v), .063, 'teak')
        for x, sign, y in ((l, -1, p), (r, 1, q)):
            h = y+crossfall if x == l else y
            STONE.panel([(x, low, back), (x, low, front), (x, h, front), (x, y, back)],
                        (sign, 0, 0), 'sawn')

    def rail(l, r, p, q, back, front):
        length = hypot(r-l, front-back)
        n = max(1, round(length/1.5))
        for y in (.31, .63, .95):
            rod((l, p+y, back), (r, q+y, front), .065 if y > .9 else .047,
                'stainless' if y > .9 else 'chocolate', METAL, 4, True)
        for i in range(n+1):
            x, z, y = l+(r-l)*i/n, back+(front-back)*i/n, p+(q-p)*i/n
            rod((x, y-.05, z), (x, y+.95, z), .073, 'basalt')

    run(a, b, DECK, DECK, 51.96, t)
    run(b, c, DECK, turn, z, t)
    run(c, e, turn, turn, z, d)
    run(a, c, bottom, turn, t, d, grade)
    rail(a+.08, a+.08, DECK, DECK, 52.04, t-.07)
    rail(b, c, DECK, turn, z+.07, z+.07)
    rail(a+.07, b, DECK, DECK, t-.07, t-.07)
    rail(b+.02, c, DECK, turn, t-.07, t-.07)
    rail(a+.07, c, bottom+grade, turn, d-.08, d-.08)
    rail(e-.09, e-.09, turn, turn, z+.07, d-.08)
    for q in (z+.07, d-.08):
        rail(c+.02, e-.14, turn, turn, q, q)
    x = a+3.02
    h = ground.height(x, d)
    rod((x, h-.32, d), (x, h+2.82, d), .098, 'stainless', METAL, 6, True)
    box(x-2.62, x, h+1.56, h+2.78, d-.116, d+.062, 'silver', METAL)
    w = Wall()
    w.face(x-2.56, x-.06, h+1.94, h+2.72, d+.075, 'guide', LIGHT, 'guide')
    w.face(x-2.26, x-.57, h+1.71, h+1.80, d+.075, 'oxide')
    STONE.panel([(x-2.46, h+1.76, d+.085), (x-2.1, h+1.63, d+.085),
                 (x-2.1, h+1.89, d+.085)], w.out, 'oxide')


def flagpole(x, z, i):
    height = 13.85 if i else 14.60
    rod((x, DECK, z), (x, height, z), .121, 'silver', METAL, 6, True, .066)
    rod((x, height, z), (x, height+.18, z), .14, 'custard', METAL, 6, True)
    box(x-.29, x+.29, DECK, DECK+.43, z-.29, z+.29, 'ash')
    key = ['flag', 'sky', 'sea'][i]
    def pt(u, v):
        return (x-2.02*u, height-.26-1.78*v-.91*u-.08*sin(u*3*pi+v*2+i),
                z+u*.96+.17*sin(4*pi*u+i)*u+v*.1)
    for j in range(8):
        a, b = j/8, (j+1)/8
        p = [pt(a, 1), pt(b, 1), pt(b, 0), pt(a, 0)]
        for sign in (1, -1):
            STONE.panel(p, (0, 0, sign), key, uv(1-a, 1-b))


def lighting(x, z, pole):
    y = 3.36
    if pole:
        rod((x, y, z), (x, 6.12, z), .091, 'stainless', METAL, 5)
        for i in (-1, 1):
            rod((x, 5.42, z), (x+i*.255, 6.16, z), .04)
        rod((x, 6.06, z), (x, 6.23, z), .218, 'silver', METAL, 7)
        rod((x, 6.21, z), (x, 6.45, z), .21, 'custard', LIGHT, 8, False, .373)
        rod((x, 6.45, z), (x, 6.66, z), .373, 'custard', LIGHT, 8, False, .291)
        rod((x, 6.66, z), (x, 6.83, z), .291, 'ivory', LIGHT, 8, True, .091)
    else:
        rod((x, y, z), (x, 4.98, z), .109, 'pewter')
        rod((x-.96, 4.97, z), (x+.96, 4.97, z), .094, 'stainless')
        for sign in (-1, 1):
            t = x+.61*sign
            rod((t, 4.96, z), (t, 5.43, z), .092, 'pewter')
            box(t-.46, t+.46, 5.23, 5.98, z-.22, z+.23, 'black', METAL)
            Wall().face(t-.42, t+.42, 5.28, 5.93, z+.247, 'duct', METAL)
            Wall(t, z, -1).face(-.422, .422, 5.29, 5.92, .235, 'fog', LIGHT, 'custard')


def shrub(x, y, z, width, height, depth, rng):
    count = 7
    points = []
    for j in range(count):
        a = (j+rng.uniform(-.25, .25))*2*pi/count
        points.append(Vector((width*cos(a), height*rng.uniform(-.18, .18), depth*sin(a))))
    center = Vector((x, y, z))
    high, low = center+Vector(UP)*height, center+Vector(DOWN)*height*.84
    upper = [center+p*rng.uniform(.59, .80)+Vector(UP)*height*.71 for p in points]
    for j in range(count):
        a, b = points[j-1], points[j]
        PINE.panel([center+a, center+b, low], DOWN, rng.choice(['fir', 'green', 'green']))
        u, v = upper[j-1], upper[j]
        PINE.panel([center+a, center+b, v, u], a+b, rng.choice(['moss', 'green', 'moss', 'olive']))
        PINE.panel([u, v, high], UP, rng.choice(['moss', 'olive', 'dry', 'olive']))


def pine(x, z, scale, seed):
    rng = Random(seed)
    base = Vector((x, 3.28, z))
    first = base+Vector((rng.uniform(-.43, .43), 1.05, .17))*scale
    rod(base, first, .255*scale, 'bark', PINE, 6, False, .22)
    for i in range(4):
        a = (i+.08)*pi*.5+rng.uniform(-.14, .14)
        width = 1.83 if i < 3 else .86
        rise = rng.uniform(.68, 1.42)
        step = Vector((cos(a)*width, rise, sin(a)*.94))*scale
        fork = first+step
        rod(first, fork, .156*scale, 'bark', PINE, 5, False, .125)
        for j in [-1, 1]:
            t = fork+Vector((j*.71, rng.uniform(.68, 1.4), rng.uniform(-.5, .5)))*scale
            rod(fork, t, .119*scale, rng.choice(['bark', 'twig']), PINE, 4, False, .061)
            shrub(*t, 1.29*scale, .63*scale, 1.04*scale, rng)
            if j == 1:
                shrub(t.x-.63, t.y+.18, t.z+.25, 1.19*scale, .77*scale, .87*scale, rng)


def terraces():
    rng = Random(1455)
    for j, (x, s) in enumerate([(-56, 1.12), (-47.5, .89), (-24.6, .92),
                                (21.5, .82), (47, .96), (56.6, 1.12)]):
        z = 55.68 if abs(x) > 39 else 56.26
        pine(x, z, s, j+16)
        for i in [-1, 1]:
            shrub(x+3.19*i, 4.05, z, 1.67, 1.25, 1.28, rng)
    for sign in (-1, 1):
        for i in (-1, 0, 1):
            flagpole(sign*18.92+i*3.55, 52.96, i % 3)
        for i, x in enumerate([13.92, 27.7, 30.61, 40.88, 49.62, 51.92]):
            lighting(sign*x, 55.05 if x > 39 else 56.05, i % 2 == 0)
    for x, n in [(-27.84, 8), (13.15, 1)]:
        box(x-.58, x+.58, DECK, 5.65, 51.11, 51.45, 'navy', METAL)
        Wall().face(x-.53, x+.53, 3.21, 5.58, 51.47, 'walk'+str(n))


def main(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sheet = Atlas()
    sheet.windows()
    sheet.entry()
    sheet.details()
    img = sheet.finish()
    ground = Ground()
    def stats(name):
        counts = [sum(len(f)-2 for f in l.faces) for l in LAYERS]
        print('triangles', name, sum(counts), counts, flush=True)
    elevations()
    stats('wall')
    cornice()
    stats('roof')
    mast()
    stats('mast')
    podium()
    stats('podium')
    stair(ground, -12.25, 12.83, 61.05, 23, False)
    stair(ground, -39, -32, 58.92, 25, True)
    stair(ground, 32.1, 39.49, 60.16, 20, True)
    ramp(ground)
    stats('approach')
    terraces()
    stats('terrace')
    ground.pave(-65, 65, 56.84, 68.40)
    ground.pave(-65, -61.4, -39.43, 56.84)
    ground.pave(62.39, 65, -39.43, 56.84)
    # Inlaid paving bands. All are below pedestrian ankle height.
    for x in [-38.95, -32.06, -12.2, 12.83, 32.10, 39.49]:
        ground.pave(x-.135, x+.135, 58.09, 68.10, 'ash', .062)
    ground.pave(-64.73, 64.73, 68.11, 68.34, 'sand', .062)
    for x in (-35.5, .31, 35.79):
        ground.pave(x-.21, x+.21, 58.11, 68.08, 'tactile', .070)
    stats('all')
    with TemporaryDirectory(dir=out.parent) as tmp:
        file = Path(tmp)/'Yeouido.png'
        img.save(file, optimize=True)
        print('atlas', file.stat().st_size, 'bytes')
        texture = bpy.data.images.load(str(file))
        for layer in LAYERS:
            layer.build(texture)
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB',
                                  export_image_format='AUTO', export_texcoords=True,
                                  export_materials='EXPORT', export_normals=True,
                                  export_yup=True, export_tangents=False,
                                  export_animations=False, export_cameras=False,
                                  export_lights=False)


if __name__ == '__main__':
    from hero_output import export_hero
    export_hero(main, 'kbs-yeouido')
