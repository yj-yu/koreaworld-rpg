"""Yongsan Prugio Summit office and residential suites, 69 Hangang-daero, Seoul.

From the repository root with Blender 4.3, Pillow and Node installed
nice -n 19 env OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/west_prugio.py -- build/summit/raw.glb
node_modules/.bin/gltfpack -i build/summit/raw.glb -o build/summit/yongsan-prugio-summit.glb -km -vpi -vp 16 -vt 13 -vn 8
node scripts/validate-assets.mjs --file build/summit/yongsan-prugio-summit.glb --kind landmark

References consulted 2026-12-16, for shape and colour only
https://www.prugiosummit.com/brand/portfolio-yongsan
Official gallery, image files last modified 2018-02-13, capture dates unknown.
The two towers, Hangang-daero and the silver ribs on the retail frontage
https://www.prugiosummit.com/resources/images/brand/yongsan_sec3_img1.jpg
Courtyard fins, vent strip, staggered faces and office corner
https://www.prugiosummit.com/resources/images/brand/yongsan_slide_img1.jpg
https://www.prugiosummit.com/resources/images/brand/yongsan_pop_img5.jpg
Lifted curtain wall and outward opening lights
https://www.prugiosummit.com/resources/images/brand/yongsan_pop_img2.jpg
https://www.prugiosummit.com/resources/images/brand/yongsan_sec5_img2.jpg
Base, fins, dark grilles and canopy colours by day and evening
https://www.prugiosummit.com/resources/images/brand/yongsan_pop_img6.jpg
https://www.prugiosummit.com/resources/images/brand/yongsan_pop_img7.jpg
https://www.prugiosummit.com/resources/images/brand/yongsan_slide_img3.jpg
Floor uses, three mixed levels, eleven office and twenty-five upper suites
https://ko.wikipedia.org/wiki/용산_푸르지오_써밋

Inline elevation for public/chunks/c_-3_8.bin, map from OSM / V-World.
Keep the 155 m solid, collision, mapped shop signs and rooftop sign.
The commercial glass in yongsan_pop_img6 is applied to the mapped two
retail faces. Its exact extent and panes along the court are estimated.
The approach at ground level matches the separate glass canopy at site
-1096.8, 18.4, 4346.8, yaw 0.94 (public/chunks/bake_-2_4.json, slot 4).
Only the office tower is covered. The separate residential tower and real
connecting retail wing lie outside this shell. Positions of returns, awning,
folds, floor heights, wayfinding, reflections and lamps are estimated. No
photographs, trademarks or public artworks are embedded. All pixels are
constructed below. Two draws, one opaque skin and one lit glazing material.
Plain quantized GLB for the public contribution route. The fine mullions
and sill lips are shaded into the maps between three-dimensional fins.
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

# Local +X east, +Y up and +Z south, in metres.
# Include the slope in the game. The southwest shop sign reaches
# local y=5.68. Leave the retail wing and entrance at their original level.
SILLS = (4.94, 4.94, 5.85, 4.94)
PODIUM, OFFICES, SUITES, TOP = 15.46, 59.13, 148.38, 152.58
W, H = 512, 1024
COL, ROW = 14, 21
BODY, GLAZING = gp.Acc(), gp.Acc()
WHITE, EDGE, DARK = 0xffffff, 0x56636b, 0x202933
SILVER, STEEL, SOFFIT = 0xc3cacf, 0x929fa6, 0x34404a
BRIGHT, REVEAL, RIM = 0xe2e2de, 0x151d27, 0x85969e
FINISH = [EDGE, DARK, SILVER, STEEL, SOFFIT, BRIGHT, REVEAL, RIM, 0x384349, 0x323e46]
BROW = (459, 961, 507, 1023)


def ring():
    """Read all four map edges. The short sides differ slightly in length."""
    js = """
    import { readFileSync } from 'node:fs';
    import { decodeChunk } from './src/chunk-decode.js';
    const raw = readFileSync('public/chunks/c_-3_8.bin');
    const chunk = decodeChunk(new Uint8Array(raw).buffer);
    const found = chunk.buildings.filter(b => Math.abs(b.h - 155) < .2 && b.pts.length === 8);
    if (found.length !== 1) throw Error('Check Summit office footprint');
    console.log(JSON.stringify([...found[0].pts]));
    """
    coords = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', js], cwd=ROOT))
    x, z = sum(coords[::2])/4, sum(coords[1::2])/4
    points = [(a-x, b-z) for a, b in zip(coords[::2], coords[1::2])]
    assert points[0][0] > 27 and points[1][1] < -25
    assert points[2][0] < -27 and points[3][1] > 25
    return points


def atlas():
    """Paired colour and emission maps. Pixel coordinates start at the sill."""
    day = Image.new('RGB', (W, H), '#263746')
    night = Image.new('RGB', (W, H), '#020305')
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    rng = random.Random(391)

    def box(draw, x, y, w, h, colour):
        draw.rectangle((x, y, x+w-1, y+h-1), '#' + colour)

    glass = ['283c4b', '2c4659', '314f63', '395d72', '456e83', '547d91',
             '658b9d', '779baa', '86a8b8', '98b7c6', 'abc3cd']
    edge = ['526675', '697e8b', '8299a4', 'a6b7bc']
    # Each of the 36 tower floors has its own sill, transom, reflections,
    # operable lights and room-scale lighting. Shared across the four faces.
    for j in range(36):
        for i in range(32):
            x, y = i*COL, j*ROW
            office = j < 11
            reflection = 2 + (j+3)//5
            if j < [7, 12, 9, 5, 16, 10, 14, 7][i//4]:
                reflection -= 2
            if (i+2) % 7 in (1, 2):
                reflection += 1
            k = max(1, min(9, reflection))
            if i % 2 == 0:
                blind = rng.random() < 0.18
                lit = rng.random() < (0.33 if office else 0.21)
                warm = rng.random() < (0.37 if office else 0.78)
            box(d, x, y, COL, ROW, glass[k])
            box(d, x, y, COL, 1, '13232f')
            box(d, x, y+1, COL, 1, edge[k//3])
            box(d, x, y+13, COL, 1, '23323c')
            box(d, x, y+14, COL, 6, glass[k-1 if office else k])
            box(d, x, y+20, COL, 1, '16222e')
            if blind:
                box(d, x, y+9, COL, 4, edge[k//3])
            box(d, x, y, 1, ROW, '172634')
            if 13 <= i:
                box(d, x+1, y+1, 1, ROW-1, 'b3c4ca')
            elif i % 3 == 0:
                box(d, x+1, y+2, 1, ROW-3, edge[k//3])
            if lit:
                c = 'ad8b69' if warm else '78919d'
                box(n, x+2, y+3, 11, 10, c)
                box(n, x+2, y+11, 11, 1, 'ddbc90' if warm else 'b2c5cb')
                box(n, x+2, y+3, 11, 2, '60534c' if warm else '475768')
                if blind:
                    box(n, x+2, y+9, 11, 4, '645952' if warm else '4a5964')
                if (i+j) % 4 == 2:
                    box(n, x+2, y+3, 3, 5, '1f2933')
            # The shallow black awning windows appear in paired and offset rows.
            if (office and (i%5 in (0, 2)) and j%3 != 0) or (
                    not office and (i%5 == 3 or i%6 == 1) and rng.random() < 0.36):
                box(d, x+1, y+14, 13, 6, '101c24')
                box(d, x+1, y+14, 13, 1, '657a85')
                box(d, x+2, y+16, 11, 1, '31414b')
                box(d, x+1, y+19, 13, 1, 'd3d7d4')

            # Specialise the first twelve columns for the horizontal
            # sills, with a lower shadow and a thin reflective bevel.
            if i < 12 and not office:
                box(d, x, y, COL, 2, '101921')
                box(d, x, y+2, COL, 1, edge[k//4])
                box(d, x, y+20, COL, 1, '1b2730')

    # Static fluted dark blade, ventilation screens and the top grille.
    for y in range(0, 756, 3):
        box(d, 448, y, 64, 3, '27333d')
        box(d, 448, y+2, 64, 1, '58606a')
    for x in range(448, 512, 8):
        box(d, x, 0, 1, 756, '19242f')
    for x in range(0, 512, 8):
        box(d, x, 764, 8, 56, '526470')
        box(d, x, 764, 2, 56, 'bcc5c9')
        box(d, x+2, 764, 1, 56, '273542')
        box(d, x, 767, 8, 2, '93a2a8')
        box(d, x, 775, 8, 2, '56636b')
        box(d, x, 813, 8, 2, 'adb9bd')
        box(d, x, 816, 8, 4, '263c4b')

    # Keep the crown's three and four-panel rhythm in its existing
    # grille strip. At 150 m, the old 2 cm raised joints cost ten quads.
    for x in (128,256,384):
        box(d, x-1, 766, 2, 50, 'e2e2de')

    # Twelve retail lights. Two storeys over the existing ground band.
    for i in range(12):
        x = 28*i
        k = (i//3 + (i%4 == 1)) % 4
        for j in range(2):
            y = 832 + 61*j
            box(d, x, y, 28, 61, ('385460', '4c6470', '637982', '89979a')[k])
            box(d, x, y, 28, 3, '19242d')
            box(d, x, y+4, 28, 1, '9ba8ac')
            box(d, x, y+41, 28, 1, '203039')
            box(d, x, y+54, 28, 7, '2c404c')
            box(d, x, y, 1, 61, '1b2531')
            box(d, x+1, y+4, 2, 55, 'c2cacf')
            box(d, x+3, y+4, 1, 55, '687b82')
            box(d, x+26, y+3, 2, 57, '2c404c')
            if (i+j)%3 != 1:
                box(d, x+2, y+14, 24, 17, glass[3+k])
                box(d, x+12, y+13, 2, 17, glass[4+k])
            box(n, x+2, y+5, 24, 49, ('584940', '2d3f4c', '847565', '40505c')[k])
            box(n, x+2, y+42, 24, 2, 'd6bd99' if k != 1 else '65848f')
            box(n, x+2, y+5, 24, 8, '1d2630')
            if i % 4 == 2:
                box(n, x+5, y+11, 3, 30, '172433')
            if i % 3 == 0:
                box(n, x+11, y+9, 15, 13, '242d38')
            box(n, x+1, y+40, 26, 2, '15222b')
            box(n, x+1, y, 2, 61, '0f181e')

    # The glazing behind the already mapped entrance canopy. Faint lobby
    # reflections and the ceiling are original, with no private features.
    for j in range(4):
        x = 344 + j*40
        box(d, x, 831, 40, 124, '233845')
        box(d, x+1, 834, 38, 116, ('374954', '2b4350')[j%2])
        box(d, x+1, 849, 38, 54, '344954')
        box(d, x+1, 875, 38, 16, '455d67')
        for k in (4, 32):
            box(d, x+k, 846, 2, 68, '293b46')
        box(n, x+2, 838, 36, 96, '444446')
        box(n, x+2, 870, 36, 46, '8b795f')
        box(n, x+6, 853, 4, 57, '504843')
        box(n, x+14, 855, 24, 8, '232c34')
        box(n, x+2, 888, 36, 2, '413b39')
        for screen, tint in ((n, 'eddaa0'), (d, '9ca59c')):
            box(screen, x+7, 911, 20, 3, tint)
            box(screen, x+14, 919, 18, 1, tint)

    # Pair of silver pulls and a shadowed transom in the shared portal.
    for draw, trim, bar in ((d, '1b2531', 'bcc5c9'), (n, '15222b', '584940')):
        box(draw, 384, 903, 80, 3, trim)
        for x in (420,426):
            box(draw, x, 863, 2, 16, bar)

    # Recessed downlights, stainless fasteners, simple address digits.
    box(d, 0, 960, 256, 64, '2f373f')
    for i in range(8):
        x = i*32
        box(d, x, 960, 1, 64, '161e27')
        for y in (976, 1008):
            for draw, c in ((d, 'c0ac95'), (n, 'edcf9e')):
                box(draw, x+13, y-2, 6, 4, c)
                box(draw, x+14, y-3, 4, 6, c)
    box(d, 256, 960, 128, 64, '192833')
    # Original number strokes on the address plate.
    for x, off in ((305, 0), (323, 1)):
        for draw, c in ((d, 'd1d1c9'), (n, 'dac9ac')):
            box(draw, x, 977, 14, 3, c)
            box(draw, x, 991, 14, 3, c)
            box(draw, x, 1005, 14, 3, c)
            box(draw, x+11*off, 979, 3, 27, c)
            box(draw, x+11*(1-off), 979+14*off, 3, 14, c)
    box(d, 395, 963, 48, 58, 'dfd8c8')
    box(n, 395, 963, 48, 58, 'd3b791')
    # The recessed retail bays reuse the six plain modules. The second
    # 168 pixels store the projecting fluted frontage and its shading.
    for img in (day, night):
        strip = img.crop((0, 832, 308, 954)).resize((168, 122), Image.Resampling.NEAREST)
        img.paste(strip, (168, 832))
    for k in range(26):
        x = 169+round(164*k/25)
        box(d, x-1, 833, 3, 120, '2c3a44')
        box(d, x, 833, 1, 120, '627982')
        box(d, x+1, 833, 1, 120, '53656f')
        box(n, x, 833, 1, 120, '0c161b')
    # Three brushed bands of the curved awning, separated by fine shadow lines.
    for y, h, c in ((961, 15, '929fa6'), (976, 24, '813b49'), (1000, 23, 'e2e2de')):
        box(d, 458, y, 51, h, c)
        box(d, 458, y, 51, 1, '34404a')
    # Tiny solid-colour chips replace the frame's vertex-colour stream.
    for i, color in enumerate(FINISH):
        box(d, 24+47*i, 822, 46, 8, f'{color:06x}')
    return [img.transpose(Image.Transpose.FLIP_TOP_BOTTOM).quantize(
        colors=80, dither=Image.Dither.NONE) for img in (day, night)]


def surface(pts, normal, colour=WHITE, rect=None, lit=False):
    if rect:
        u, v, a, b = rect
        left, right = (u+0.45)/W, (a-0.45)/W
        low, high = (v+0.45)/H, (b-0.45)/H
        uv = [(left, low), (right, low), (right, high), (left, high)]
    else:
        x, y = 47+47*FINISH.index(colour), 826
        uv = [((x+a)/W, (y+b)/H) for a, b in ((-.3, -.3), (.3, -.3), (.3, .3), (-.3, .3))]
    (GLAZING if lit else BODY).poly(pts, colour, uv, normal)


class Elevation:
    """An edge of the existing shell. u right from outside, d towards the viewer."""
    def __init__(self, a, b):
        self.x, self.z = a
        self.w = math.dist(a, b)
        self.dx = (b[0]-a[0])/self.w
        self.dz = (b[1]-a[1])/self.w

    def p(self, u, y, d):
        return self.x+self.dx*u-self.dz*d, y, self.z+self.dz*u+self.dx*d

    def quad(self, pts, colour=WHITE, normal=(0, 0, 1), rect=None, lit=False):
        a, b, c = normal
        n = self.dx*a-self.dz*c, b, self.dz*a+self.dx*c
        surface([self.p(*p) for p in pts], n, colour, rect, lit)

    def plane(self, l, r, low, high, d, colour=WHITE, rect=None, lit=False):
        self.quad([(l, low, d), (r, low, d), (r, high, d), (l, high, d)],
                  colour, rect=rect, lit=lit)

    def end(self, u, low, high, back, front, sign, colour):
        self.quad([(u, low, back), (u, low, front),
                   (u, high, front), (u, high, back)], colour, (sign, 0, 0))

    def cap(self, l, r, y, back, front, sign, colour=WHITE, rect=None, lit=False):
        self.quad([(l, y, back), (r, y, back), (r, y, front), (l, y, front)],
                  colour, (0, sign, 0), rect, lit)

    def fin(self, l, r, low, high, back, front, colour=SILVER):
        self.plane(l, r, low, high, front, colour)
        self.end(l, low, high, back, front, -1, EDGE)
        self.end(r, low, high, back, front, 1, SOFFIT)

    def ledge(self, l, r, low, high, back, front, colour=EDGE):
        self.plane(l, r, low, high, front, colour)
        self.cap(l, r, low, back, front, -1, SOFFIT)
        self.cap(l, r, high, back, front, 1, STEEL)

    def glass(self, l, r, low, high, d, col, cols, first, floors,
              colour=WHITE, end_depth=None):
        x, y = col*COL, first*ROW
        a = d if end_depth is None else end_depth
        assert x+cols*COL <= 448 and y+floors*ROW <= 756
        w = cols*COL
        self.quad([(l, low, d), (r, low, a), (r, high, a), (l, high, d)],
                  colour, rect=(x, y, x+w, y+floors*ROW), lit=True)

    def raised(self, l, r, low, high, back, front):
        """Charcoal shadow box under the offset glazed wing."""
        self.end(l, low, high, back, front, -1, EDGE)
        self.end(r, low, high, back, front, 1, SOFFIT)
        self.cap(l, r, low, back, front, -1, DARK)
        self.cap(l, r, high, back, front, 1, STEEL)
        if low < OFFICES:
            self.plane(l, r, low, low+0.135, front+0.018, DARK)

    def rails(self, l, r, low, high, d, count, width=0.095):
        bays = 4 if count > 22 else 3
        for k in range(bays+1):
            u = l+(r-l)*round(k*count/bays)/count
            self.fin(u-width/2, u+width/2, low, high,
                     d-0.015, d+0.146, BRIGHT if k%3 else SILVER)

    def lip_rows(self, l, r, d, low=OFFICES, high=SUITES, count=25):
        for j in range(0, count, 24):
            y = low+(high-low)*j/count
            self.plane(l, r, y+0.05, y+0.26, d+0.18, DARK)
            self.cap(l, r, y+0.05, d-0.005, d+0.18, -1, REVEAL)


def retail(f, l, r, top, bays, door):
    """The terrain slopes up behind the mapped tenant boards. Reuse
    the canopy glazing below them with a shallow steel edge at the top.
    The worker has no shop quads on these faces, just apartment walls.
    """
    for j in range(bays):
        x = 28*(j%3)
        uv = (344, 832, 504, 954) if j == door else (x, 832, x+112, 893)
        f.plane(l+(r-l)*j/bays, l+(r-l)*(j+1)/bays, 0, top, 0.064, WHITE, uv, True)


def podium(f, side):
    """Two retail rows above the open shop band, fluted lantern on the avenue."""
    w = f.w
    BASE = SILLS[side]
    n = 30 if side%2 == 0 else 23
    l = w*.493 if side == 3 else 0.
    n = 12 if side == 3 else n
    for i in range(0, n, 6):
        end = min(n, i+6)
        f.plane(l+(w-l)*i/n, l+(w-l)*end/n, BASE, PODIUM, 0.28,
                WHITE, (0, 832, 28*(end-i), 954), True)
    f.plane(-0.03, w+0.03, BASE-0.022, BASE+0.20, 0.41, DARK)
    f.cap(-0.03, w+0.03, BASE+0.20, 0.07, 0.41, 1, STEEL)
    f.cap(0, w, BASE-0.022, 0.048, 0.82 if side == 3 else 0.43, -1,
          WHITE, (0, 960, 256, 1024), True)
    f.plane(0, w, PODIUM-1.08, PODIUM, 0.36, WHITE, (449, 0, 510, 29))
    f.ledge(0, w, PODIUM-0.08, PODIUM+0.16, 0.16, 0.51, EDGE)
    if side == 3:
        # The shopping wing in the photographs continues past this edge.
        # Keep only its return onto the existing Hangang-daero facade.
        end = w*0.493
        f.raised(0.02, end, BASE+0.20, PODIUM-0.45, 0.28, 0.76)
        f.plane(0.02, end, BASE+0.20, PODIUM-0.45, 0.76,
                0xf3f4ef, (168, 832, 336, 954), True)
        # Keep every physical silver face where the player can look up
        # from the canopy. Shade the intermediate returns on the glass.
        for j in range(26):
            u = .11+(end-.22)*j/25
            if j in (0, 25):
                f.fin(u-.062, u+.062, BASE+.21, PODIUM-1.15, .745, .906)
            else:
                f.plane(u-.062, u+.062, BASE+.21, PODIUM-1.15, .906, BRIGHT)
        f.plane(-0.02, end+0.04, PODIUM-1.21, PODIUM-0.04,
                0.937, WHITE, (449, 15, 511, 49))
        f.plane(end-6.50, end-1.86, PODIUM-1.18, PODIUM-0.06,
                0.987, WHITE, (256, 960, 384, 1024), True)
        f.rails(end+0.21, w-0.10, BASE+0.15, PODIUM-1.08, 0.28, 11)
        entrance(f)
        retail(f, 0.82, 16.30-2.778, BASE, 2, 0)
        retail(f, 16.30+2.778, w-0.82, BASE, 2, None)
        # Only these two corners have positive terrain relative to the
        # existing yOff. The uphill piers reach y=0 without hanging in air.
        for l, r in ((0.014, 0.826), (w-0.826, w-0.014)):
            f.fin(l, r, 0, BASE, -0.08, 0.395, 0x384349)
            f.plane(l+0.052, r-0.052, 0.58, BASE-0.12, 0.407, SOFFIT)
            for k in range(1, 4):
                u = l+k*(r-l)/4
                f.plane(u-0.017, u+0.017, 0.62, BASE-0.15, 0.425, STEEL)
    elif side == 0:
        f.rails(0.065, w-0.065, BASE+0.18, PODIUM-1.11, 0.28, n)
        f.ledge(0.02, w-0.02, 9.65, 9.75, 0.26, 0.50, 0x323e46)
    elif side == 1:
        f.rails(0.082, w-0.083, BASE+0.201, PODIUM-1.11, 0.28, n)
        f.ledge(0.05, w-0.05, 9.64, 9.79, 0.21, 0.53)
    else:
        retail(f, 0.0, w, BASE, 7, 2)
        f.plane(0.04, w*0.26, BASE+0.12, PODIUM-0.05,
                0.384, WHITE, (449, 4, 510, 188))
        for j in (2, 4, 6, 8):
            x = w*j/9
            f.fin(x-0.057, x+0.057, BASE+0.21, PODIUM-0.12, 0.24, 0.403, STEEL)


def entrance(f):
    """A curved reveal on the existing canopy, with doors behind its columns.

    Slot 4 has its own frame, roof, tie rods and side supports. The fascia
    starts outside the 2.66 m canopy, with slim returns past its 6.46 m span.
    The street still uses the same collision and ground fixtures.
    """
    mid = 16.30
    l, r = mid-2.778, mid+2.778
    f.plane(l, r, 0.06, 3.594, 0.066, WHITE, (344, 832, 504, 954), True)
    for j in range(5):
        x = l+(r-l)*j/4
        f.fin(x-0.037, x+0.037, 0.11, 3.62, 0.052, 0.117, EDGE)
    f.ledge(l, r, 3.038, 3.155, 0.058, 0.152, SILVER)
    # The dark transom meets the underside of the upper commercial band.
    f.plane(l, r, 3.155, SILLS[3], 0.126, DARK)
    f.plane(l, r, 0.327, 0.527, 0.094, DARK)
    for sign in (-1, 1):
        u = mid+0.106*sign
        f.fin(u-0.014, u+0.014, 1.056, 1.864, 0.088, 0.166, BRIGHT)
        f.plane(mid+0.18*sign-0.127, mid+0.18*sign+0.127, 1.940, 1.976, 0.107, STEEL)

    profile = [(mid-3.52, 0.408), (mid-3.38, 0.195), (mid-3.12, 0.043),
               (mid-2.72, 0), (mid+2.72, 0), (mid+3.12, 0.043),
               (mid+3.38, 0.195), (mid+3.52, 0.408)]
    for (a, h), (b, k) in zip(profile, profile[1:]):
        f.quad([(a, h+3.773, 2.781), (b, k+3.773, 2.781),
                (b, k+4.151, 2.781), (a, h+4.151, 2.781)], rect=BROW)
        for y, sign in ((3.773, -1), (4.151, 1)):
            f.quad([(a, h+y, 2.734), (b, k+y, 2.734),
                    (b, k+y, 2.781), (a, h+y, 2.781)],
                   SILVER, (0, sign, 0))
        f.quad([(a, h+3.773, 2.734), (b, k+3.773, 2.734),
                (b, k+4.151, 2.734), (a, h+4.151, 2.734)], EDGE, (0, 0, -1))
    for sign in (-1, 1):
        u = mid+3.52*sign
        f.fin(u-0.056, u+0.056, 4.182, 4.56, 0.041, 2.776, RIM)
        f.cap(u-0.056, u+0.056, 4.182, 0.041, 2.776, -1, DARK)
        f.cap(u-0.056, u+0.056, 4.56, 0.041, 2.776, 1, STEEL)
    f.plane(mid-2.56, mid+2.56, 3.783, 3.83, 2.804,
            WHITE, (403, 975, 431, 1009), True)


def avenue(f):
    """Short southeast face. The horizontal projecting wing meets a tall fin wall."""
    w = f.w
    joint = w*10/22
    f.glass(0, joint, PODIUM, OFFICES, 0.25, 2, 10, 0, 11)
    f.glass(joint, w, PODIUM, SUITES, 0.25, 19, 12, 0, 36, 0xe2eff9)
    f.rails(joint+0.115, w-0.065, PODIUM+0.10, SUITES, 0.25, 12)
    f.glass(0, joint, OFFICES, SUITES, 0.97, 2, 10, 11, 25)
    f.raised(0, joint, OFFICES, SUITES, 0.22, 0.97)
    f.lip_rows(0, joint-0.18, 0.97)
    f.fin(joint-0.153, joint-0.022, OFFICES, SUITES, 0.91, 1.205, SILVER)
    f.fin(joint+0.22, joint+0.48, OFFICES, SUITES, 0.26, 0.39, EDGE)
    f.fin(-0.028, 0.123, OFFICES, SUITES, 0.88, 1.22, STEEL)
    # A fine shadow line at the office / residential change.
    f.ledge(0.08, joint-0.07, OFFICES-0.38, OFFICES-0.17, 0.235, 0.59, DARK)


def station(f):
    """Short northwest elevation, stepped middle seam and a narrow glass return."""
    w = f.w
    joint = w*0.446
    f.glass(0.0, w, PODIUM, OFFICES, 0.25, 8, 22, 0, 11, 0xdce6ec)
    f.glass(0.0, joint, OFFICES, SUITES, 0.25, 20, 10, 11, 25)
    f.rails(0.09, joint-0.12, OFFICES-0.04, SUITES, 0.25, 10)
    f.glass(joint, w, OFFICES, SUITES, 0.74, 0, 12, 11, 25)
    f.raised(joint, w, OFFICES, SUITES, 0.23, 0.74)
    f.lip_rows(joint, w, 0.74)
    f.lip_rows(0, w, 0.25, PODIUM, OFFICES, 11)
    f.fin(joint-0.025, joint+0.144, OFFICES, SUITES, 0.611, 0.941, BRIGHT)
    f.fin(w-0.13, w+0.025, OFFICES, SUITES, 0.644, 0.941, STEEL)
    f.plane(0, w*0.15, PODIUM, OFFICES-0.05, 0.39,
            WHITE, (449, 27, 510, 752))


def folded(f, left, right, depth, seed, colour):
    """Four shallow, glazed sawteeth above an exposed charcoal soffit."""
    a, b = OFFICES, SUITES
    for i in range(4):
        l = left+(right-left)*i/4
        r = left+(right-left)*(i+1)/4
        lo = depth + i*0.057
        hi = lo + 0.56
        f.glass(l, r, a, b, lo, seed+i*2, 2, 11, 25, colour, hi)
        f.end(r, a, b, lo+0.057, hi, 1, SOFFIT)
        f.plane(r-0.084, r+0.03, a, b, hi+0.016, SILVER)
        for y, sign in ((a, -1), (b, 1)):
            f.quad([(l, y, 0.20), (r, y, 0.20), (r, y, hi), (l, y, lo)],
                   SOFFIT if sign < 0 else STEEL, (0, sign, 0))
    f.end(left, a, b, 0.18, depth, -1, DARK)
    f.end(right, a, b, 0.18, depth+4*0.057, 1, EDGE)


def court(f):
    """Southwest face. A graphite screen borders the folded inner wall."""
    w = f.w
    u, v, k = w*0.19, w*0.46, w*0.76
    f.glass(0, w, PODIUM, OFFICES, 0.25, 2, 30, 0, 11, 0xdde4e4)
    f.glass(0, u, OFFICES, SUITES, 0.25, 8, 6, 11, 25, 0xbccbd2)
    f.glass(u, v, OFFICES, SUITES, 0.25, 13, 8, 11, 25, 0xc7d4df)
    f.plane(0.39, u-0.39, PODIUM, SUITES, 0.402, WHITE, (449, 1, 510, 755))
    for x in (0.321, u-0.35, v-0.018):
        f.fin(x-0.061, x+0.061, PODIUM, SUITES, 0.22, 0.46, STEEL)
    for j in range(11):
        y = PODIUM+(OFFICES-PODIUM)*j/11
        f.plane(u, w-0.01, y+0.445, y+1.36, 0.29,
                0xbdd0da, (451, 1, 508, 18))
    folded(f, v, k, 0.48, 13, 0xf3f8fa)
    f.glass(k, w, OFFICES, SUITES, 0.78, 1, 7, 11, 25, 0xb5cbd7)
    f.raised(k, w, OFFICES, SUITES, 0.20, 0.78)
    f.lip_rows(k, w, 0.78)


def boulevard(f):
    """Northeast elevation facing the plaza and Sinyongsan approach."""
    w = f.w
    a, b = w*11/30, w*19/30
    f.glass(0, a, PODIUM, SUITES, 0.25, 13, 11, 0, 36)
    f.rails(0.085, a-0.084, PODIUM, SUITES, 0.25, 11)
    f.glass(a, w, PODIUM, OFFICES, 0.43, 10, 19, 0, 11)
    f.raised(a, w, PODIUM, OFFICES, 0.24, 0.43)
    folded(f, a, b, 0.36, 19, 0xe4edf1)
    f.glass(b, w, OFFICES, SUITES, 0.31, 21, 11, 11, 25)
    f.rails(b+0.125, w-0.089, OFFICES, SUITES, 0.31, 11)
    f.fin(a-0.051, a+0.077, PODIUM, SUITES, 0.24, 0.696, BRIGHT)
    f.fin(w-0.143, w+0.025, PODIUM+0.163, SUITES, 0.25, 0.555, STEEL)


def crown(f, side):
    """A pale vented screen below the two-metre sign reserve."""
    w = f.w
    n = 4 if side in (0, 2) else 3
    f.plane(0, w, SUITES, TOP-0.043, 0.25, WHITE, (0, 764, n*128, 820))
    f.ledge(0, w, SUITES-0.084, SUITES+0.193, 0.18, 0.654, EDGE)
    f.ledge(0, w, TOP-0.233, TOP, 0.18, 0.588, SILVER)
    for i in (0, 1):
        u = w*(0.24 + i*0.52)
        f.plane(u-w*0.17, u+w*0.17, TOP-0.436, TOP-0.363, 0.318,
                WHITE, (403, 975, 431, 1009), True)


def corners(edges):
    """Wrap the otherwise open strips where two elevations meet."""
    for i, f in enumerate(edges):
        g = edges[(i+1)%4]
        sill = min(SILLS[i], SILLS[(i+1)%4])
        for low, high, d in ((sill, PODIUM, 0.28), (PODIUM, TOP, 0.25)):
            normal = (-f.dz-g.dz, 0, f.dx+g.dx)
            surface([f.p(f.w, low, d), g.p(0, low, d),
                     g.p(0, high, d), f.p(f.w, high, d)], normal, EDGE)


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    out.parent.mkdir(exist_ok=True, parents=True)
    gp.BUILD = str(out.parent)
    footprint = ring()
    edges = [Elevation(a, b) for a, b in zip(footprint, footprint[1:]+footprint[:1])]
    for i, finish in enumerate((boulevard, station, court, avenue)):
        f = edges[i]
        podium(f, i)
        finish(f)
        crown(f, i)
    corners(edges)
    print('Summit, pre-weld triangles', sum(len(q)-2 for q in BODY.f + GLAZING.f))
    with tempfile.TemporaryDirectory(dir=out.parent) as folder:
        images = []
        for key, img in zip(('Summit glass and metal', 'Summit evening'), atlas()):
            path = Path(folder) / (key+'.png')
            img.save(path, optimize=True)
            images.append(bpy.data.images.load(str(path)))
        day, night = images
        frame = gp.material('Summit panels', day, 0.50)
        pane = gp.material('Summit lights', day, 0.29)
        tree = pane.node_tree
        light = tree.nodes.new('ShaderNodeTexImage')
        light.image = night
        bsdf = tree.nodes['Principled BSDF']
        tree.links.new(light.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = 1
        tree = frame.node_tree
        tree.links.new(tree.nodes['Image Texture'].outputs['Color'],
                       tree.nodes['Principled BSDF'].inputs['Base Color'])
        obj = gp.make_obj('Summit metal', BODY, frame)
        attrs = obj.data.color_attributes
        attrs.remove(attrs['Col'])
        gp.make_obj('Summit glass', GLAZING, pane)
        bpy.ops.export_scene.gltf(
            filepath=str(out), export_format='GLB', export_yup=True,
            export_vertex_color='ACTIVE', export_all_vertex_colors=False,
            export_image_format='AUTO', export_animations=False,
            export_cameras=False, export_lights=False)


if __name__ == '__main__':
    export(Path(sys.argv[sys.argv.index('--')+1]).resolve())
