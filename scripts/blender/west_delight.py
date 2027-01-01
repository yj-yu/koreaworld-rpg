"""합정 딜라이트스퀘어 and 마포 한강 푸르지오 1차, 월드컵로1길 14.

Blender 4.3, Pillow and Noto Sans CJK Bold (SIL OFL). Run these commands from the project root.
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/west_delight.py -- raw.glb raw-upper.glb coll.json
node_modules/.bin/gltfpack -i raw.glb -o hapjeong-delight-tower.glb -km -vpi -vp 16 -vt 13 -vn 8
cp raw-upper.glb hapjeong-mapohangang.glb
node scripts/compress-heroes.mjs hapjeong-mapohangang.glb

For just the community podium, supply only raw.glb to Blender and run the
gltfpack command. The upper building uses its own, unchanged export path.

References inspected 2026-12-16. Procedural geometry and textures. The base
and the two tower plans are adapted from the game and OpenStreetMap.
https://www.haeahn.com/en/project/detail.do?prjctSeq=918
https://www.haeahn.com/ko/project/detail.do?prjctSeq=918
  Architect's page, 2011 design and 2015 completion. Confirms alternate
  open balconies and curved galleries. The four architect photographs have
  2015-07-09 file IDs, with exact capture dates unavailable.
https://www.haeahn.com/upload/prjctmain/20150709143350746839.jpg
  Both elevations, white blade crowns and three banks of high louvres.
https://www.haeahn.com/upload/prjctmain/20150709143350751840.jpg
  View up from the inner court.
https://www.haeahn.com/upload/prjctmain/20150709143350756841.jpg
  Copper-coloured gallery screens, silver stone and dark horizontal bands.
https://www.haeahn.com/upload/prjctmain/20150709143350761842.jpg
  Steel and glass link over the car approach.
https://www.prugio.com/brand/record.aspx?page=1&gbn=&srchText=마포
  Builder's record for phase 1, completed 2015-04. 37 floors, six basements,
  198 apartments. Estimated 33 residential levels of three units per tower.
https://commons.wikimedia.org/wiki/File:Seoul-metro-Hapjeong-station-entrance-8-20191022-081720.jpg
  2019-10-22, street approach, edge of the podium seen over exit 8.
https://commons.wikimedia.org/wiki/File:Hapjeong,_Seoul.jpg
  2020-07-15, view from Yanghwa Bridge, separate crowns and the two blocks.
https://ko.wikipedia.org/w/index.php?title=마포한강푸르지오&oldid=39473575
  Street address only, phase 1 on 월드컵로1길, phase 2 on 월드컵로3길.
https://www.openstreetmap.org/node/5896881186
  2018-09-10, placement of Delight Square on this site.
https://www.openstreetmap.org/way/322662076
https://www.openstreetmap.org/way/322662077
  OpenStreetMap contributors, ODbL. Ways dated 2025-08-23 showing
  101동 and 102동, both with 37 storeys, 99 flats and height 122 m.
  c_-12_3 building 383 supplies the original 57-point lower footprint.
  Shift the nine-point tower outlines together by (-6.45, +0.40) metres
  so the eastern tip has bearing on the in-game podium. Preserve their gap.
  Use yOff 0.99 m and the existing origin (37.5500189, 126.9122607) for both
  assets. coll.json holds only the upper footprints in local east/south m.
  Collision heights start at the landmark DEM, before applying yOff.

Estimates include a 14.2 m podium on the existing DEM, the two 122.3 m
crowns from the previous chunk height, individual storey heights, lighting,
storefronts and roof details. The open courts and basement shops are suggested
in the outside cladding because the game's base remains solid. Only neutral
typesetting for the address and building name. No copied commercial marks.
"""
import json
import math
from pathlib import Path
import random
import sys
import tempfile

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path.cwd() / 'scripts' / 'blender'))
from west_roofs import landing
from station_coex import Layer, SIZE, UV

FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
# Both assets use the same local frame in metres, +X east, +Z south.
LIFT = .99
DECK = 14.2 - LIFT
CROWN = 122.3 - LIFT

PODIUM = [
    (-57.63636, -20.57805), (-43.83636, 37.42195), (-42.83636, 37.12195),
    (-42.33636, 39.22195), (-43.03636, 39.52195), (-41.83636, 44.12195),
    (-40.03636, 44.62195), (-36.43636, 45.22195), (-32.93636, 45.82195),
    (-26.83636, 46.22195), (-21.23636, 46.22195), (-14.33636, 45.62195),
    (-9.23636, 44.72195), (-4.33636, 43.52195), (0.86364, 41.72195),
    (6.26364, 39.42195), (10.96364, 36.92195), (15.76364, 33.92195),
    (22.46364, 29.32195), (28.26364, 23.42195), (34.26364, 16.32195),
    (38.56364, 8.72195), (33.76364, 5.82195), (30.06364, -4.67805),
    (30.86364, -5.37805), (32.76364, -7.37805), (33.86364, -8.77805),
    (35.76364, -12.17805), (36.96364, -15.67805), (37.16364, -19.17805),
    (36.96364, -21.97805), (36.16364, -24.77805), (32.76364, -24.97805),
    (30.06364, -24.67805), (27.66364, -23.87805), (25.26364, -22.97805),
    (22.96364, -21.67805), (21.06364, -20.07805), (19.56364, -18.57805),
    (13.06364, -23.27805), (18.26364, -28.67805), (10.76364, -35.07805),
    (8.96364, -33.47805), (5.66364, -30.67805), (1.36364, -27.77805),
    (-2.13636, -25.87805), (-5.93636, -24.77805), (-10.73636, -23.97805),
    (-14.53636, -23.97805), (-19.33636, -25.67805), (-21.63636, -27.07805),
    (-24.43636, -29.67805), (-27.23636, -33.37805), (-36.83636, -26.97805),
    (-37.43636, -27.47805), (-41.13636, -25.17805), (-40.73636, -24.67805),
]
TOWERS = [
    [
        (-26.692, -12.792), (-12.582, -14.312), (-11.577, -5.147),
        (-24.9, -3.705), (-33.38, 13.403), (-43.448, 8.666),
        (-34.871, -8.62), (-43.395, -20.037), (-36.071, -25.318),
    ],
    [
        (-3.626, -4.737), (-0.971, -13.524), (14.409, -8.454),
        (28.174, -20.969), (34.545, -13.913), (20.259, -0.92),
        (24.31, 16.21), (15.451, 18.274), (11.224, 0.234),
    ],
]


def uv(left=0, right=1, bottom=0, top=1):
    return [(left, bottom), (right, bottom), (right, top), (left, top)]


def flat(local, y, key, up=True):
    """Triangulate even the concave bearing slabs with deterministic winding."""
    vectors = [Vector((x, y, z)) for x, z in local]
    for ids in tessellate_polygon([vectors]):
        stone.panel([vectors[j] for j in ids], (0, 1 if up else -1, 0), key)


class Edge:
    """Right-handed local frontage with end mitres at the polygon vertices."""
    def __init__(self, plan, i, rotate=False):
        self.i = i
        count = len(plan)
        a, b = i % count, (i + 1) % count
        if rotate:
            a, b = b, a
        self.x, self.z = plan[a]
        dx, dz = plan[b][0] - self.x, plan[b][1] - self.z
        self.w = math.hypot(dx, dz)
        self.u, self.v = dx / self.w, dz / self.w
        self.normal = (-self.v, 0, self.u)
        self.tangent = (self.u, 0, self.v)
        self.ends = []
        for left, right in [((2 * a - b) % count, a), (b, (2 * b - a) % count)]:
            x, z = plan[left]
            u, v = plan[right][0] - x, plan[right][1] - z
            dot = self.u * u + self.v * v
            self.ends.append((self.v * u - self.u * v) / (math.hypot(u, v) + dot))

    def p(self, t, h, d):
        if abs(t) < 1.e-5:
            t += self.ends[0] * d
        elif abs(self.w - t) < 1.e-5:
            t += self.ends[1] * d
        return (self.x + self.u * t - self.v * d, h,
                self.z + self.v * t + self.u * d)

    def front(self, a, b, y, h, d, key, coords=None, night=None, glow=None):
        layer = light if night else stone
        layer.panel([self.p(a, y, d), self.p(b, y, d),
                     self.p(b, h, d), self.p(a, h, d)],
                    self.normal, key, coords, night, glow)

    def side(self, t, y, h, d, e, key, right):
        n = self.tangent if right else tuple(-j for j in self.tangent)
        stone.panel([self.p(t, y, d), self.p(t, y, e),
                     self.p(t, h, e), self.p(t, h, d)], n, key)

    def ledge(self, a, b, y, d, e, key='smoke', up=False, night=None):
        layer = light if night else stone
        layer.panel([self.p(a, y, d), self.p(b, y, d),
                     self.p(b, y, e), self.p(a, y, e)],
                    (0, 1 if up else -1, 0), key, lit=night)

    def trim(self, a, b, y, h, d, e, key, under='smoke', cap=True, coords=None):
        self.front(a, b, y, h, e, key, coords)
        self.ledge(a, b, y, d, e, under)
        if cap:
            self.ledge(a, b, h, d, e, 'frost', True)
        if a > .001:
            self.side(a, y, h, d, e, 'edge', False)
        if b < self.w - .001:
            self.side(b, y, h, d, e, 'edge', True)


class Sheet:
    """One colour-indexed texture per asset with paired lighting coordinates."""
    def __init__(self):
        self.im = Image.new('RGB', (SIZE, SIZE), '#07131f')
        self.draw = ImageDraw.Draw(self.im)
        UV.clear()

    def fill(self, x, y, w, h, color):
        self.draw.rectangle((x, y, x + w - 1, y + h - 1), fill=color)

    def tile(self, name, x, y, w, h):
        UV[name] = (x, y, w, h)

    def swatches(self):
        colors = {
            'snow': '#e7e6df', 'frost': '#c9cfd1', 'stone': '#acb6b8',
            'grey': '#909ba6', 'edge': '#657584', 'smoke': '#3d4954',
            'marine': '#19374c', 'iron': '#262f3c', 'deep': '#101c26',
            'clay': '#905d4d', 'burnish': '#ba8775', 'coffee': '#603e35',
            'oak': '#73583f', 'silver': '#acbdc4', 'cool': '#94b3bc',
            'bulb': '#ffdead', 'pearl': '#e3eff9', 'ash': '#525c66',
            'blue': '#476578', 'bluegrey': '#687e8e', 'cream': '#d8d1c4',
            'ink': '#293b50', 'sand': '#c1ad90', 'shade': '#394656',
        }
        for i, (key, color) in enumerate(colors.items()):
            x, y = (i % 12) * 84, 940 + i // 12 * 40
            self.fill(x, y, 84, 40, color)
            self.tile(key, x + 42, y + 20, 0, 0)

    def word(self, key, txt, x, y, width, h, bg, fg, ratio=.7):
        self.tile(key, x + 3, y + 3, width - 6, h - 6)
        self.fill(x, y, width, h, bg)
        font = ImageFont.truetype(FONT, round(h * ratio), index=1)
        if font.getlength(txt) > width - 22:
            font = ImageFont.truetype(FONT, int(font.size * (width - 22) / font.getlength(txt)), index=1)
        self.draw.text((x + width // 2, y + h * .44), txt, anchor='mm', fill=fg, font=font)


def retail_sheet():
    a = Sheet()
    a.swatches()
    d, f = a.draw, a.fill
    rng = random.Random(2015)
    for offset, key in [(0, 'shop'), (512, 'shop-lit')]:
        a.tile(key, offset, 0, 512, 176)
    # Retail glass looks into differently furnished units through the shade
    # of the bronze gallery. Generic displays, rails, shelves and transoms.
    for kind in range(4):
        xx, y = kind * 64, 0
        for lit, base, low, rim in [(0, '#446370', '#2a414d', '#8da4a8'),
                                    (1, ['#dba974', '#e9c595', '#afc0cc', '#cfa982'][kind],
                                     ['#785d46', '#a47f5b', '#546777', '#9f805c'][kind],
                                     '#ffedc1')]:
            x = xx + lit * 512
            frame = '#07101b' if lit else '#aab6ba'
            ink = '#362e2b' if lit else '#132635'
            f(x, y, 64, 176, ink)
            f(x + 2, 2, 60, 165, base)
            f(x + 2, 35, 60, 117, low)
            f(x + 3, 146, 58, 12, ink)
            f(x + 3, 153, 58, 11, low)
            for j in (0, 1, 2):
                f(x + 7 + j * 20, 21 + j % 2 * 4, 9, 2, rim)
            if kind in (0, 2):
                for z in range(3):
                    t = 66 + z * 25
                    f(x + 6, t, 48, 3, ink)
                    for v in range(9, 49, 9):
                        h = 6 + (v * 13 + z * 7) % 14
                        f(x + v, t - h, 6, h, ink)
                    f(x + 7, t + 3, 46, 1, rim)
            if kind == 1:
                f(x + 5, 110, 50, 27, ink)
                f(x + 8, 111, 46, 2, rim)
                f(x + 16, 98, 12, 12, ink)
                f(x + 27, 62, 2, 17, ink)
                d.polygon([(x + 16, 75), (x + 39, 75), (x + 27, 62)], fill=ink)
                f(x + 20, 76, 14, 3, rim)
            if kind == 3:
                f(x + 5, 121, 54, 24, ink)
                f(x + 32, 72, 2, 56, ink)
                for _ in range(17):
                    r, t = x + rng.randint(11, 51), rng.randint(57, 112)
                    d.line((x + 32, 119, r, t), fill=ink, width=2)
                    d.ellipse((r - 5, t - 5, r + 6, t + 4), fill=ink)
            if not lit:
                f(x + 43, 3, 4, 142, '#47606b')
                f(x + 48, 3, 1, 142, '#687e84')
            f(x, 0, 2, 175, frame)
            f(x + 2, 3, 1, 171, ink)
            f(x, 35, 64, 3, frame)
            f(x, 158, 64, 3, frame)
            f(x + 31, 36, 2, 125, frame)
            f(x + 29, 38, 1, 119, ink)

    # Large entrance panes and the distant inner set of doors. Eye-height
    # manifestation stripes are broken on either side of the real handles.
    for day in (True, False):
        x = 256 if day else 768
        frame = '#8da3aa' if day else '#2f2c26'
        ink = '#122c3c' if day else '#241d1c'
        ceiling = '#547283' if day else '#efcd97'
        foyer = '#334e5a' if day else '#ae8b68'
        door = '#283d49' if day else '#826043'
        f(x, 0, 256, 176, ink)
        f(x + 2, 3, 252, 115, ceiling)
        f(x + 2, 40, 252, 74, foyer)
        for col in range(4):
            t = x + col * 64
            f(t + 8, 10, 48, 2, '#e2ddd4' if day else '#fff4ca')
            f(t + 21, 34, 28, 2, '#a5b7ba' if day else '#fff4ca')
            f(t + 11, 48, 44, 53, door)
            f(t + 12, 48, 42, 2, frame)
            f(t + 33, 49, 1, 52, ink)
            for u in (10, 54):
                f(t + u, 47, 2, 55, ink)
                f(t + u + 1, 47, 1, 55, frame)
            f(t + 4, 81, 56, 4, '#91a5ae' if day else '#ded5c2')
            for j in range(12, 55, 6):
                f(t + j, 79, 3, 1, '#b0c6ce' if day else '#f0ddbd')
            f(t, 31, 2, 89, frame)
            f(t + 2, 31, 1, 87, ink)
            if day:
                f(t + 39, 31, 4, 86, '#496673')
        f(x, 25, 256, 3, frame)
        f(x, 28, 256, 2, ink)
        f(x, 107, 256, 3, frame)
        f(x, 110, 256, 2, ink)
        f(x, 117, 256, 59, door)
        f(x, 139, 256, 2, ink)
    for x, key in [(0, 'gallery'), (512, 'gallery-lit')]:
        a.tile(key, x, 184, 512, 128)
        for col in range(8):
            k = x + col * 64
            f(k, 184, 64, 128, '#07111c' if x else '#23323f')
            f(k + 1, 186, 62, 15, '#2e2620' if x else '#554533')
            f(k + 12, 189, 36, 2, '#fff4ca' if x else '#9e987d')
            f(k + 4, 206, 55, 82, ('#af8b63' if col % 3 else '#606e78') if x else '#395363')
            f(k + 7, 235, 49, 53, '#514134' if x else '#152a38')
            for t in (220, 242, 266):
                f(k + 3, t, 56, 3, '#151d22')
                f(k + 8, t + 3, 44, 1, '#d6b183' if x else '#536b73')
            f(k + 30, 207, 3, 81, '#0a1118' if x else '#75848a')
            f(k, 269, 64, 3, '#1f2024' if x else '#b5ced2')
            f(k, 272, 64, 27, '#162834' if x else '#6d8b92')
            f(k + 1, 271, 2, 28, '#283443' if x else '#b7c8cb')
            f(k + 4, 275, 28, 2, '#405460' if x else '#89a8ae')

    for x, key, color, seam, edge in [
            (0, 'bronze', '#a07160', '#744c40', '#c18d78'),
            (512, 'pewter', '#656864', '#30383b', '#939188')]:
        a.tile(key, x, 320, 512, 172)
        for i in range(16):
            t = x + i * 32
            f(t, 320, 32, 172, color)
            f(t, 320, 1, 172, seam)
            f(t + 1, 320, 2, 172, edge)
            f(t + 2, 321 + 28 * (i % 5), 30, 1, seam)
            f(t + 26, 320, 6, 172, '#956855' if x == 0 else '#5b605d')
        f(x, 489, 512, 3, seam)
    for x, key in [(0, 'granite'), (512, 'vents')]:
        a.tile(key, x, 500, 512, 128)
        if x:
            f(x, 500, 512, 128, '#192733')
            for y in range(502, 624, 8):
                f(x, y, 512, 3, '#7a8589')
                f(x, y + 3, 512, 2, '#44525a')
        else:
            for y in range(500, 628, 32):
                f(x, y, 512, 32, '#a8b3b6')
                f(x, y + 1, 512, 2, '#c4cacb')
                f(x, y + 31, 512, 1, '#737f84')
            f(x, 548, 512, 18, '#263647')
        for k in range(x, x + 512, 64):
            f(k, 500, 1, 128, '#859096')
    a.tile('soffit', 0, 636, 512, 108)
    f(0, 636, 512, 108, '#6d4d34')
    for y in range(639, 743, 9):
        f(0, y, 512, 2, '#967457')
        f(0, y + 2, 512, 1, '#45382c')
    a.tile('shutter', 512, 636, 512, 108)
    f(512, 636, 512, 108, '#53626b')
    for x in range(514, 1022, 13):
        f(x, 636, 2, 108, '#a0aab0')
        f(x + 2, 636, 3, 108, '#283843')
    # The folded station-side metal differs from the warm courtyard cladding.
    a.tile('fold', 392, 836, 240, 78)
    f(392, 836, 240, 78, '#998c82')
    d.polygon([(392, 836), (489, 836), (552, 914), (392, 914)], fill='#87786b')
    d.polygon([(492, 836), (568, 836), (582, 914), (542, 914)], fill='#938578')
    d.polygon([(392, 859), (510, 869), (567, 893), (632, 876),
               (632, 895), (579, 902), (515, 881), (392, 872)], fill='#796e63')
    f(392, 893, 240, 20, '#70645c')
    f(392, 890, 240, 2, '#bbab99')
    for x in range(392, 632, 10):
        f(x, 837, 1, 77, '#726458')
        f(x + 1, 837, 1, 77, '#aa9c8d')
    # The two canopy lights share the same type with their daytime face.
    a.word('name', '딜라이트스퀘어', 0, 750, 478, 72, '#172630', '#ffefd8', .73)
    a.word('street', '월드컵로1길 14', 0, 836, 374, 72, '#172630', '#ffefd8', .68)
    # The glazing and the gallery share one surface from base to sill. The
    # fascia sits 5.24 m above the pivot on the station side, 4.68 at the rear.
    shop = a.im.crop((0, 0, 1024, 176))
    gallery = a.im.crop((0, 184, 1024, 312))
    a.im.paste(gallery.resize((1024, 136), Image.Resampling.NEAREST), (0, 0))
    a.im.paste(shop, (0, 136))
    for x, suffix in ((0, ''), (512, '-lit')):
        a.tile('bays' + suffix, x, 0, 512, 312)
        a.tile('rear' + suffix, x, 0, 512, 274)
    # Four small spots at the entrance use one long UV island.
    a.tile('dots', 4, 916, 512, 14)
    f(0, 915, 526, 20, '#0b1419')
    for i in range(4):
        f(36 + i * 128, 916, 60, 16, '#ffdeab')
    a.tile('edge-strip', 540, 917, 50, 13)
    f(536, 915, 60, 19, '#905d4d')
    f(541, 915, 9, 19, '#ba8775')
    f(582, 915, 6, 19, '#613c32')
    return a.im.quantize(66, dither=Image.Dither.NONE)


def shopfront(w, lo, lintel):
    # This 57-corner shell is residential class k=1. The worker supplies
    # the continuous wall and collision, but no procedural k=3 shops.
    count = max(1, round(w.w / 2.12))
    for start in range(0, count, 8):
        n = min(8, count - start)
        a, b = w.w * start / count, w.w * (start + n) / count
        if w.i in (18, 20):
            rect = uv(.5, 1)
        elif n <= 4:
            index = (w.i * 3 + start) % (5 - n)
            rect = uv(index / 8, (index + n) / 8)
        else:
            index = (w.i * 3 + start) % (9 - n)
            rect = uv(index / 8, (index + n) / 8)
        key = 'bays' if lintel > 5 else 'rear'
        w.front(a, b, lo, 9.31, .179, key, rect, key + '-lit')


def copper(w, y, h, top, lower, key):
    # Splayed rain-screen cassettes facing the station and plaza.
    k = min(1, w.w / 10)
    left = right = h
    if key == 'fold':
        left, right = h - (21 - w.i) * .647, h - (20 - w.i) * .647
        top_left, top_right = top - .19 * (21 - w.i), top - .19 * (20 - w.i)
    else:
        top_left = top_right = top
    corners = [w.p(0, y, lower), w.p(w.w, y, lower),
               w.p(w.w, right, top_right), w.p(0, left, top_left)]
    coords = uv((w.i - 17) / 4, (w.i - 16) / 4) if key == 'fold' else uv(0, k)
    stone.panel(corners, w.normal, key, coords)
    stone.panel([w.p(0, y, .153), w.p(w.w, y, .153),
                 w.p(w.w, y, lower), w.p(0, y, lower)],
                (0, -1, 0), 'soffit', uv(w.i % 2, 1 - w.i % 2))
    stone.panel([w.p(0, left, .15), w.p(w.w, right, .15),
                 corners[2], corners[3]], (0, 1, 0), 'edge')
    if key == 'fold':
        stone.panel([corners[3], corners[2], w.p(w.w, right + .045, top_right),
                     w.p(0, left + .045, top_left)], w.normal, 'silver')
    for t, side in [(0, -1), (w.w, 1)]:
        if side == -1 and key != 'fold':
            continue  # The taller end piece closes the riser and both upper bands.
        if (side == 1 and 16 <= w.i < 20) or (side == -1 and 17 <= w.i <= 20):
            continue
        h = left if side == -1 else right
        stone.panel([w.p(t, y, .15), w.p(t, y, lower),
                     corners[3] if side == -1 else corners[2], w.p(t, h, .15)],
                    tuple(side * q for q in w.tangent), 'coffee')


def gallery_joint(w):
    # The stepped gallery and the taller wedge meet at the corner of 16 and
    # 17. Expose just the five visible patches on the common mitre plane.
    def panel(y, h, inner, outer, right):
        def pair(j):
            return [w.p(w.w, j, fn(j)) for fn in (inner, outer)]
        n = w.tangent if right else tuple(-v for v in w.tangent)
        stone.panel(pair(y) + pair(h)[::-1], n, 'coffee')

    def wall(y):
        return .15

    def lower(y):
        return .494 + (.813 - .494) * (y - 5.67) / 1.64

    def upper(y):
        return .483 + (.79 - .483) * (y - 9.08) / 3.08

    def wedge(y):
        return .46 + (.66 - .46) * (y - 6.53) / (9.532 - 6.53)

    panel(5.67, 6.53, wall, lower, True)
    panel(6.53, 7.31, wedge, lower, True)
    panel(7.31, 9.08, wall, wedge, False)
    panel(9.08, 9.532, upper, wedge, False)
    panel(9.532, 12.16, wall, upper, True)


def entry(w, label):
    a, b = .31, w.w - .31
    c = w.w * .5
    # Two pairs of handles under a shallow floating copper hood.
    w.trim(a, b, 4.48, 5.1, .24, 1.97, 'iron', 'soffit')
    w.front(a, b, 5.05, 5.17, 1.997, 'burnish')
    span = min(2.08, (b - a) * .39)
    w.front(c - span, c + span, 4.49, 5.04, 1.997, label, night=label)
    w.ledge(a, b, 4.45, 1.45, 1.56, 'dots', night='dots')
    for k in (a, c, b):
        w.front(k - .105, k + .105, 0, 4.48, .351, 'iron')
        for side in (-1, 1):
            w.side(k + .105 * side, 0, 4.48, .179, .351, 'edge', side > 0)
    for x in (c / 2, 1.5 * c):
        for dx in (-.143, .143):
            t = x + dx
            w.front(t - .027, t + .027, 2.55, 3.31, .259, 'burnish')
            w.side(t + (.027 if dx > 0 else -.027), 2.55, 3.31, .179, .259, 'edge', dx > 0)


def retail():
    for i in range(len(PODIUM)):
        w = Edge(PODIUM, i)
        b = w.w
        # Keep the baked glass canopy on edge 56 and the raised street's
        # grooved service podium along the west, away from the shop bays.
        lo = 3.62 if i == 56 else 0
        lintel = 5.24 if 5 <= i <= 22 else 4.68
        if i in (0, 1, 2, 3, 4, 52, 53, 54, 55, 56):
            n = max(1, round(b / 10))
            for k in range(n):
                a, z = b * k / n, b * (k + 1) / n
                w.front(a, z, lo, 12.12, .157, 'granite')
                if z - a > 4:
                    w.front(a + .6, z - .6, 6.8, 9.5, .194, 'vents')
                    if i == 0 and k in (0, 1, 4):
                        w.front(a + .6, z - .6, 0, 4.9, .184, 'shutter')
            if i not in (1, 2, 3, 4):  # The other four soffits are below grade.
                w.ledge(0, b, lo, -.03, .157, 'edge')
            continue
        shopfront(w, lo, lintel)
        return_bay = i in (6, 8, 10, 12, 14, 16, 22, 39, 41, 45, 47, 49, 51)
        if not (24 <= i <= 37 or return_bay):
            w.front(0, b, 9.31, 12.12, .152, 'granite', uv(0, min(1, b / 9)))
        if 24 <= i <= 37:
            # Rounded end of the east elevation and curved head of the stair.
            w.front(0, b, 9.21, 12.17, .31, 'bronze', uv(0, min(1, b / 10)))
            w.ledge(0, b, 9.21, .167, .31, 'smoke')
            continue
        if i in (17, 18, 19, 20):
            copper(w, 6.53, 12.12, 1.42, .46, 'fold')
            w.front(0, b, 6.08, 6.54, .413, 'vents')
        elif return_bay:
            copper(w, 9.08, 12.16, .79, .483, 'bronze')
            copper(w, lintel + .43, lintel + 2.07, .813, .494, 'pewter')
            if i == 16:
                gallery_joint(w)
            w.front(0, b, lintel - .035, lintel + .46, .447, 'vents')
            # Broad warm end returns framing the sloped gallery parapets.
            w.side(0, lintel + .01, 12.16, .15, .856, 'coffee', False)
            w.front(0, .384, lintel + .01, 12.16, .856, 'edge-strip')
            w.side(.384, lintel + .01, 12.16, .179, .856, 'coffee', True)
        else:
            w.front(0, b, 9.22, 9.91, .26, 'iron')
            if i in (42, 43, 44):
                for k in range(5):
                    t = (.5 + k) / 5 * b
                    w.front(t - .06, t + .06, lintel, 9.23, .196, 'stone')
        if i not in (18, 20):
            w.front(0, b, lintel - .33, lintel + .01, .503, 'clay' if i % 2 == 0 else 'ash')
            # Mirror the transverse battens so that mitres share their UVs.
            stone.panel([w.p(0, lintel - .33, .148), w.p(b, lintel - .33, .148),
                         w.p(b, lintel - .33, .503), w.p(0, lintel - .33, .503)],
                        (0, -1, 0), 'soffit', uv(i % 2, 1 - i % 2))
        if b > 3 and i not in (42, 43, 44):
            depth = .344 if 17 <= i <= 20 else .196
            w.front(.05, .326, lo, 9.51, depth, 'edge-strip' if i % 3 else 'stone')
            if i in (17, 18, 19, 20):
                w.side(.326, lo, 9.51, .161, .344, 'smoke', True)
                w.side(.05, lo, 9.51, .161, .344, 'edge', False)
        if i in (18, 20):
            entry(w, 'name' if i == 18 else 'street')


def write_model(out, upper=False):
    global stone, light, guard
    bpy.ops.wm.read_factory_settings(use_empty=True)
    name = 'Mapo' if upper else 'Delight'
    stone = Layer(name + '_structure', .56, .11 if upper else .17)
    light = Layer(name + '_windows', .265, .22, 1)
    im = housing_sheet() if upper else retail_sheet()
    if upper:
        guard = Layer('Mapo_guard_glass', .17, .24)
        coll = housing()
    else:
        coll = []
        retail()
    out = out.resolve()
    with tempfile.TemporaryDirectory(dir=out.parent) as temp:
        file = Path(temp) / (name + '.png')
        im.save(file, optimize=True)
        tex = bpy.data.images.load(str(file))
        layers = (stone, light, guard) if upper else (stone, light)
        for layer in layers:
            layer.build(tex)
        if upper:
            mat = bpy.data.materials[guard.name]
            mat.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .47
            mat.surface_render_method = 'BLENDED'
        triangles = sum(len(face) - 2 for layer in layers for face in layer.faces)
        print(name, triangles, 'triangles and', file.stat().st_size, 'PNG bytes')
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB',
                                  export_image_format='AUTO', export_texcoords=True,
                                  export_materials='EXPORT', export_normals=True,
                                  export_yup=True, export_tangents=False,
                                  export_animations=False, export_cameras=False,
                                  export_lights=False)
    return coll


BASE = 16.62
PITCH = 2.91
LEVELS = 33
ROOF = BASE + LEVELS * PITCH
# Panel name, horizontal texture span, pane groups and vertical divisions.
WINDOWS = [
    ('living', 0, 192, [3, 2, 3], True), ('pair', 192, 56, [2], True),
    ('wide', 248, 76, [3], True), ('kitchen', 324, 46, [2], False),
    ('slot', 370, 32, [1], False), ('back', 402, 76, [2], True),
    ('vent', 478, 34, [2], False),
]


def housing_sheet():
    """Original independent day and room-light tiles, eleven storeys high."""
    a = Sheet()
    a.swatches()
    f = a.fill
    rng = random.Random(19837)
    for key, x0, width, groups, transom in WINDOWS:
        a.tile(key, x0, 0, width, 704)
        a.tile(key + '-on', x0 + 512, 0, width, 704)
        pitch = width / sum(groups)
        for row in range(11):
            y = row * 64
            f(x0, y, width, 64, '#283f56' if key == 'living' else '#566b7b')
            f(x0 + 512, y, width, 64, '#01060e')
            start = x0
            for panes in groups:
                w = round(panes * pitch)
                lit = rng.random() < (.32 if key != 'living' else .49)
                pane = rng.choice(['#3e6076', '#37596c', '#638496', '#35566d', '#436d85'])
                bright, low = rng.choice([
                    ('#efcf9a', '#83644d'), ('#f4ddb9', '#816545'),
                    ('#bbd4e4', '#536879'), ('#f8dcb1', '#675040'),
                    ('#cc996e', '#61493a')])
                blind = rng.randrange(6)
                for night in [False, True]:
                    t = start + 512 * night
                    frame = '#111820' if night else '#d2dde0'
                    edge = '#010610' if night else '#263544'
                    f(t + 1, y + 1, w - 2, 62, frame)
                    f(t + 3, y + 3, w - 6, 58, edge)
                    lower = (low if lit else '#02060d') if night else pane
                    upper = (bright if lit else '#050a16') if night else '#5e849c'
                    f(t + 4, y + 5, w - 8, 54, lower)
                    f(t + 4, y + 5, w - 8, 26 if transom else 38, upper)
                    if night and lit:
                        f(t + 7, y + 10, w - 14, 2, '#ffedc9')
                        f(t + 6, y + 48, w // 3, 11, '#463936')
                        f(t + 8, y + 46, w // 3, 2, '#aa8f73')
                    if not night:
                        f(t + w - 10, y + 4, 3, 51, '#7795a3')
                        f(t + 6, y + 33, w // 3, 22, '#47677d')
                    if blind in (1, 4, 5):
                        color = ('#745749' if lit else '#060c17') if night else '#889da6'
                        f(t + 4, y + 5, w // 4, 54, color)
                    elif blind == 3:
                        color = ('#695746' if lit else '#040b11') if night else '#8a9da5'
                        for s in range(5, 29, 4):
                            f(t + 4, y + s, w - 8, 3, color)
                    if transom:
                        f(t + 2, y + 33, w - 4, 2, edge)
                        f(t + 2, y + 31, w - 4, 2, frame)
                    for j in range(1, panes):
                        z = t + round(w * j / panes)
                        f(z - 2, y + 3, 3, 58, edge)
                        f(z, y + 2, 2, 60, frame)
                start += w

    a.tile('spandrel', 770, 822, 240, 16)
    f(770, 822, 240, 16, '#1f3955')
    for j in range(8):
        x = 770 + j * 30
        f(x, 822, 2, 16, '#a3b5c9')
        f(x + 2, 822, 2, 16, '#152437')
        f(x + 4, 823, 26, 2, '#324d6d')
    f(770, 822, 240, 1, '#aabecf')
    f(770, 837, 240, 1, '#102439')
    # Four rows of panel joints per level and a separate roof-plant tile.
    for i, (key, paint, seam, lip) in enumerate([
            ('chalk', '#e6e6e2', '#c8ced0', '#f5f6f5'),
            ('tin', '#999fa9', '#7a8490', '#b6bbc1'),
            ('flint', '#6f8499', '#5e728a', '#798ba2'),
            ('lapis', '#32557a', '#1c3e5c', '#486a84'),
            ('nacre', '#c6cbd1', '#a4b0b8', '#dde0e3')]):
        x = i * 152
        a.tile(key, x, 714, 152, 220)
        f(x, 714, 152, 220, paint)
        for k in range(44):
            y = 714 + k * 5
            f(x, y + 1, 152, 1, lip)
            f(x, y, 152, 1, seam)
            f(x + 37 + k % 3 * 35, y, 1, 5, seam)
    a.tile('grille', 766, 716, 240, 104)
    f(766, 716, 240, 104, '#151f2a')
    for y in range(717, 820, 8):
        f(766, y, 240, 2, '#51606f')
        f(766, y + 2, 240, 2, '#354454')
    for k in range(770, 1007, 30):
        f(k, 716, 2, 104, '#26374a')
    for x, key in [(768, 'lobby'), (896, 'lobby-on')]:
        on = x == 896
        a.tile(key, x, 840, 128, 90)
        for col in range(4):
            m = x + col * 32
            f(m, 840, 32, 90, '#090f15' if on else '#273b48')
            f(m + 2, 842, 28, 81, '#d2b281' if on else '#365368')
            f(m + 2, 866, 28, 57, '#795e45' if on else '#244051')
            f(m + 5, 848, 22, 2, '#ffedbf' if on else '#8395a0')
            f(m + 4, 908, 24, 15, '#4f3d36' if on else '#173044')
            f(m, 863, 32, 3, '#0c1216' if on else '#74808c')
    return a.im.quantize(128, dither=Image.Dither.NONE)


def back_wall(w, a, b, key, d=.21):
    # The panel texture contains eleven storeys. Its 44 shallow courses are
    # visible on the otherwise blank ends and along the two stair spines.
    for level in range(0, LEVELS, 11):
        y = BASE + level * PITCH
        w.front(a, b, y, y + 11 * PITCH, d, key, uv(0, min(1, (b - a) / 5.6)))


def stack(w, a, b, key, paint, depth=.21):
    """One inset window per floor and genuine returns over each spandrel."""
    bottom, head = {
        'living': (.73, 2.80), 'pair': (.74, 2.40), 'wide': (.72, 2.50),
        'kitchen': (.96, 2.26), 'slot': (.98, 2.38), 'back': (.76, 2.31),
        'vent': (1.48, 2.13)
    }[key]
    w.side(a, BASE, ROOF, 0, depth, 'edge', True)
    w.side(b, BASE, ROOF, 0, depth, 'grey', False)
    low = BASE
    aperture = uv(0, min(1, (b - a) / 5.6), 0, .044)
    for k in range(LEVELS):
        y = BASE + k * PITCH
        sill, lintel = y + bottom, y + head
        # Select separate day and night rows to vary curtains and occupancy
        # across stacks without a repeating eleven-storey band of lit rooms.
        coords = []
        for _ in range(2):
            shift = occupancy.randrange(11)
            right = occupancy.randrange(2)
            coords.append(uv(1 - right, right, shift / 11, (shift + 1) / 11))
        w.front(a, b, sill, lintel, 0, key, coords[0], key + '-on', coords[1])
        tint = 'spandrel' if key == 'living' and k >= 10 else paint
        w.front(a, b, low, sill, depth, tint, None if tint == 'spandrel' else aperture)
        w.ledge(a, b, sill, 0, depth, 'stone', True)
        if k:
            w.ledge(a, b, low, 0, depth, 'edge')
        low = lintel
    w.front(a, b, low, ROOF, depth, paint, aperture)
    w.ledge(a, b, low, 0, depth, 'edge')


def elevation(w, steps, mirror=False):
    """Sequence of point fractions. Solid fields alternate with window stacks."""
    start = 0
    for end, paint, *window in steps:
        a, b = w.w * start, w.w * end
        if mirror:
            a, b = w.w - b, w.w - a
        if window:
            stack(w, a, b, window[0], paint)
        else:
            back_wall(w, a, b, paint)
        start = end


def balconies(w, a, b, *, enclosed=False):
    # Alternate floors project a shallow balcony with a blue glass guard.
    # The rear stacks wrap the next floor in a projecting opaque screen.
    out = 1.2 if not enclosed else .98
    for k in range(0, LEVELS, 2):
        y = BASE + k * PITCH
        top = y + (.48 if not enclosed else .3)
        w.trim(a, b, y - .19, top, .156, out, 'snow', 'grey')
        n = out - .055
        h = y + 1.27
        guard.panel([w.p(a, top, n), w.p(b, top, n),
                     w.p(b, h, n), w.p(a, h, n)], w.normal, 'cool')
        for t, sign in [(a, -1), (b, 1)]:
            normal = tuple(sign * q for q in w.tangent)
            guard.panel([w.p(t, top, .21), w.p(t, top, n),
                         w.p(t, h, n), w.p(t, h, .21)], normal, 'cool')
            w.side(t, h - .04, h + .041, .21, out, 'stone', t == b)
        w.front(a, b, h - .046, h + .041, out, 'silver')
        for t in [a, (a + b) / 2, b]:
            w.front(t - .029, t + .029, top, h, out, 'silver')
        if enclosed and k + 1 < LEVELS:
            w.trim(a, b, y + PITCH - .16, y + PITCH * 2 - .19,
                   .181, out, 'nacre', 'smoke', False, uv(0, 1, 0, .091))


def tower_walls(walls, east):
    south, central, inside, outside, rear, back, exterior, inner, blank = (
        (6, 8, 7, 5, 3, 1, 4, 2, 0) if east else (4, 2, 3, 5, 7, 0, 6, 8, 1))
    w = walls[south]
    elevation(w, [(.095, 'chalk'), (.905, 'lapis', 'living'), (1, 'chalk')])
    balconies(w, .39 * w.w, .61 * w.w)
    # The recessed return to the inner elbow is blue. The broad white flank
    # of the eastern block includes another alternating stack of balconies.
    w = walls[inside]
    elevation(w, [
        (.087, 'chalk'), (.184, 'chalk', 'pair') if east else (.184, 'chalk'),
        (.30, 'chalk'), (.356, 'chalk', 'kitchen'), (.49, 'chalk'),
        (.62, 'chalk', 'back'), (.685, 'chalk'), (.723, 'flint'),
        (.77, 'flint', 'slot'), (1, 'lapis'),
    ], east)
    if east:
        balconies(w, .805 * w.w, .923 * w.w)
    w = walls[central]
    elevation(w, [
        (.058, 'flint'), (.194, 'flint', 'pair'), (.257, 'flint'),
        (.316, 'chalk'), (.565, 'chalk', 'wide'), (.61, 'chalk'),
        (.710, 'tin'), (.859, 'tin', 'pair'), (.933, 'tin'),
        (1, 'lapis'),
    ], east)
    # Vertical shadow at the join with the blank stair end.
    x = (.069 if east else .931) * w.w
    w.trim(x - .068, x + .068, BASE, ROOF, .167, .349, 'nacre')
    # Outer wall, service strip and more closely spaced secondary windows.
    w = walls[outside]
    elevation(w, [
        (.036, 'tin'), (.184, 'tin', 'pair'), (.282, 'tin'),
        (.354, 'tin', 'kitchen'), (.395, 'tin'), (.46, 'chalk'),
        (.577, 'chalk', 'pair'), (.713, 'chalk'),
        (.786, 'chalk', 'vent'), (1, 'chalk'),
    ], not east)
    w = walls[rear]
    elevation(w, [
        (.24, 'nacre'), (.333, 'flint'), (.426, 'flint', 'slot'),
        (.548, 'flint'), (.683, 'flint', 'back'), (.764, 'flint'),
        (.804, 'chalk'), (.937, 'chalk', 'kitchen'), (1, 'chalk'),
    ], east)
    balconies(w, .265 * w.w, .753 * w.w, enclosed=True)
    w = walls[inner]
    elevation(w, [
        (.071, 'nacre'), (.161, 'nacre', 'kitchen'), (.354, 'chalk'),
        (.423, 'chalk', 'vent'), (.507, 'chalk'), (.58, 'flint'),
        (.747, 'flint', 'back'), (.856, 'flint'),
        (.914, 'flint', 'slot'), (1, 'flint'),
    ], not east)
    w = walls[back]
    elevation(w, [
        (.043, 'lapis'), (.116, 'lapis', 'slot'), (.158, 'lapis'),
        (.22, 'chalk'), (.345, 'chalk', 'pair'), (.433, 'chalk'),
        (.53, 'tin'), (.595, 'tin', 'vent'), (.655, 'tin'),
        (.718, 'flint'), (.865, 'flint', 'back'), (1, 'flint'),
    ], east)
    w = walls[exterior]
    elevation(w, [
        (.055, 'tin'), (.199, 'tin', 'back'), (.319, 'tin'),
        (.375, 'chalk'), (.44, 'chalk', 'vent'), (.529, 'chalk'),
        (.613, 'chalk', 'kitchen'), (.806, 'chalk'), (1, 'nacre'),
    ], east)
    # Alternating stripes at three-storey intervals on the stair columns.
    w = walls[blank]
    elevation(w, [
        (.065, 'lapis'), (.117, 'lapis', 'slot'),
        (.192, 'lapis'), (.865, 'tin'), (1, 'flint'),
    ], east)
    for i in (exterior, inner, back, blank):
        w = walls[i]
        for j in range(3, LEVELS, 3):
            y = BASE + j * PITCH
            w.front(0, w.w, y - .105, y + .125, .237, 'frost')


def podium_connection(plan, east):
    # A glazed transfer storey sits on the k=1 procedural roof at y=13.21.
    # The procedural central room reaches y=16.21 and projects to x=8.945,
    # z=-8.945. Recess the second support around it. Nothing in this part
    # touches the procedural tank at x=-4.832, z=-10.789 or the perimeter.
    bearing = plan
    if east:
        bearing = [(-2.256, -9.27)] + plan[1:] + [(9.27, -.42), (9.27, -9.27)]
    for i in range(len(bearing)):
        w = Edge(bearing, i, True)
        n = max(1, round(w.w / 4.25))
        for j in range(n):
            a, b = w.w * j / n, w.w * (j + 1) / n
            w.front(a, b, DECK - .05, BASE - .26, 0, 'lobby', night='lobby-on')
            if b - a > 1:
                w.trim(a + .06, a + .36, DECK - .04, BASE - .26, 0, .115,
                       'grey', cap=False)
    flat(plan, BASE - .26, 'smoke', False)
    for i in range(len(plan)):
        w = Edge(plan, i, True)
        w.trim(0, w.w, BASE - .26, BASE, 0, .262, 'tin', coords=uv(0, 1, 0, .014))


def local_frame(w):
    return lambda t, y, d: (w.x + w.u * t - w.v * d, y, w.z + w.v * t + w.u * d)


def roof(plan, walls, east, coll):
    def cap(x, y, z, width, height, depth, key, frame):
        stone.box(x, y, z, width, height, depth, key, frame)
        coll.append(landing(frame, x - width/2, x + width/2, z - depth/2, z + depth/2,
                            ROOF, y + height, LIFT))

    flat(plan, ROOF, 'grey')
    for w in walls:
        # Slender metal cap and inward parapet return.
        w.front(0, w.w, ROOF, ROOF + .76, .21, 'nacre', uv(0, 1, 0, .024))
        w.ledge(0, w.w, ROOF + .76, 0, .21, 'frost', True)
        coll.append(landing(w.p, 0, w.w, 0, .21, ROOF, ROOF + .76, LIFT))
        stone.panel([w.p(0, ROOF, 0), w.p(w.w, ROOF, 0),
                     w.p(w.w, ROOF + .76, 0), w.p(0, ROOF + .76, 0)],
                    tuple(-t for t in w.normal), 'stone')
    # Three dark bands behind the slightly projecting white blade edges.
    w = walls[6 if east else 4]
    f = local_frame(w)
    left, right = .18, w.w - .18
    breadth = right - left
    h = CROWN - ROOF
    length = 13.58 if east else 14.24
    for x in (left + .285, right - .285):
        stone.box(x, ROOF - .026, -.5 * length + .31, .57,
                  h - .056, length + .56, 'snow', f)
    mid = w.w / 2
    stone.box(mid, ROOF - .035, -.5 * length - .22, breadth - .68,
              h - .48, length - .29, 'shade', f)
    cap(mid, CROWN - .5, -.5 * length + .11, breadth + .11, .5, length + 1.11, 'frost', f)
    a, b = left + .56, right - .56
    for k in range(3):
        y = ROOF + .81 + k * (h - 1.27) / 3
        top = ROOF + .81 + (k + 1) * (h - 1.27) / 3
        w.front(a, b, y, top, -.03, 'grille')
        w.trim(a, b, y, y + .25, -.04, .48, 'snow')
        for j in range(6):
            lo = y + .41 + j * (top - y - .31) / 6
            w.front(a, b, lo, lo + .095, .29, 'ash')
            w.ledge(a, b, lo, -.03, .29, 'iron')
            w.ledge(a, b, lo + .095, -.03, .29, 'grey', True)
    for k in range(1, 7):
        x = a + k / 7 * (b - a)
        w.front(x - .042, x + .042, ROOF + .82, CROWN - .46, .187, 'edge')
    # Shorter stepped lift housings at the rear, their heights estimated
    # from the side silhouette. Service vents are faced into the roof.
    w = walls[8 if east else 2]
    f = local_frame(w)
    for j, (t, paint, rise) in enumerate([(.16, 'flint', 2.41), (.44, 'chalk', 1.45),
                                          (.78, 'tin', 3.16)]):
        x = t * w.w
        if east:
            x = w.w - x
        width = w.w * (.273 if j != 2 else .336)
        stone.box(x, ROOF - .024, -2.29, width, rise + .032, 4.49, 'grey', f)
        w.front(x - width / 2, x + width / 2, ROOF + .755, ROOF + rise, .194,
                paint, uv(0, .62, 0, rise / 32))
        cap(x, ROOF + rise - .048, -2.27, width + .12, .137, 5.03, 'frost', f)
    w = walls[3 if east else 7]
    f = local_frame(w)
    stone.box(w.w * .53, ROOF - .03, -4.25, w.w * .77, 2.60, 7.63, 'stone', f)
    cap(w.w * .53, ROOF + 2.54, -4.23, w.w * .81, .20, 8.08, 'frost', f)
    w.front(.21 * w.w, .85 * w.w, ROOF + .88, ROOF + 2.48, -.42, 'grille')
    for t in (.25, .55, .78):
        x = w.w * t
        stone.box(x, ROOF + 2.72, -3.48, 1.17, .51, 2.32, 'grey', f)
        cap(x, ROOF + 3.21, -3.48, 1.28, .108, 2.42, 'stone', f)


def housing():
    global occupancy
    occupancy = random.Random(322662076)
    coll = [dict(pts=q, h=round(ROOF + LIFT, 3)) for q in TOWERS]
    for east, plan in enumerate(TOWERS):
        walls = [Edge(plan, i, True) for i in range(len(plan))]
        podium_connection(plan, east)
        tower_walls(walls, east)
        roof(plan, walls, east, coll)
    return coll


if __name__ == '__main__':
    paths = [Path(f) for f in sys.argv[sys.argv.index('--') + 1:]]
    write_model(paths[0])
    if len(paths) > 1:
        coll = write_model(paths[1], upper=True)
    if len(paths) > 2:
        paths[2].write_text(json.dumps(coll) + '\n')
