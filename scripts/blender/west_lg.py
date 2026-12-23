"""LG 팰리스, 156 Yanghwa-ro, Hongik University Station exit 9.

Run at the repository root with Blender 4.3, Pillow 11 and Noto Sans CJK.
nice -n 12 blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/west_lg.py -- out/raw.glb
cp out/raw.glb out/lg-palace-hongdae.glb
Keep standard glTF accessors for direct NodeIO in tests/hongdae-station.mjs.

Yanghwa-ro, from the west, 22 February 2018. Blue-green glass wraps the
corner, with pale paired stone courses, short dark slots, a colonnaded roof
gallery, an oculus and a triangular cap at the west end.
https://commons.wikimedia.org/wiki/File:National_Route_6_in_Mapo,_Seoul_(Korea).jpg

From Eoulmadang-ro, 3 May 2018. Reverse side, wing setbacks, strip
windows, typical pane divisions, contrasting darker commercial storeys.
https://commons.wikimedia.org/wiki/File:Hongdae_area_cityscape.jpg

Ground floor looking northeast, 21 November 2018. Light stone piers,
joint lines, overhanging soffit, inset warm downlights and a thin awning.
https://commons.wikimedia.org/wiki/File:Hongik-university-station-entrance-9-20181121-083316.jpg

Original UV paintings and geometry. Building name in ordinary type.
No copied photograph, logo, outdoor artwork, business sign or poster.
The chunk retains its opaque 71.9 m mass, shop doors, all 11 signs, roof
and collisions. Fit 16 office ribbons and a gable relief beneath the rooftop
reserve. The roof voids and recessed shop threshold are shallow. East end,
hidden bays, module dimensions, reflected light and occupancy are estimates.

Esri World Imagery (for the eye only) shows the roof: a long dark glazed
ridge beside Yanghwa-ro, a green landing mark in a white frame, trellises over
the SE terrace, and stone courses that stand proud of the ribbon windows with
one break near the middle of the wall. The landing mark sits about 8 m further
NE than in the picture to clear the plant box of the chunk. Roof parts have no
collision of their own. Their heights are estimates.
"""
import json
import math
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import bpy
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
ROOT = Path.cwd()
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from gen_seoul_city_hall import Batch, TILES, UV, UP  # noqa: E402


FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
BUNDLED = not Path(FONT).exists()
if BUNDLED:
    # The regular weight of the same family ships with Blender itself.
    FONT = str(Path(bpy.utils.resource_path('LOCAL'))/'datafiles/fonts/Noto Sans CJK Regular.woff2')
DOWN = (0, -1, 0)
EXTENTS = {}
BASE, OFFICE, STEP, TOP = 4.68, 12.59, 3.065, 69.64
EAVES = OFFICE+16*STEP


def footprint():
    source = """
    import {readFileSync} from 'node:fs';
    import {decodeChunk} from './src/chunk-decode.js';
    const ch=decodeChunk(readFileSync('public/chunks/c_-10_2.bin'));
    const matching=ch.buildings.filter(b=>Math.abs(b.h-71.9)<.2 && b.pts.length===48);
    if(matching.length !== 1) throw Error('LG Palace footprint changed');
    const o=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
    const m=JSON.parse(readFileSync('public/data/landmarks-meta.json')).meta.find(m=>m.id==='lg-palace-hongdae');
    const x=(m.lon-o.lon)*o.kx, z=(o.lat-m.lat)*o.kz;
    const pts=matching[0].pts;
    console.log(JSON.stringify(Array.from({length:24},(_,i)=>[pts[i*2]-x,pts[i*2+1]-z])));
    """
    ring = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', source], cwd=ROOT))
    # Preserve the chunk's first vertex, then run rightwards as seen from the street.
    ring = ring[:1] + ring[:0:-1]
    assert abs(ring[2][0]-ring[3][0]-31.5) < .01 and abs(ring[2][1]-ring[3][1]+29.6) < .01
    return ring


def maps():
    day = Image.new('RGB', (512, 512), '#283844')
    night = Image.new('RGB', day.size, '#000000')

    def layout(name, x, y, w, h):
        TILES[name] = (x+.5, 512-y-h+.5)
        EXTENTS[name] = (w-1)/57, (h-1)/57
        return Image.new('RGB', (w, h), '#15232d'), Image.new('RGB', (w, h), '#000000')

    def paste(pair, x, y):
        for im, panel in zip((day, night), pair):
            w, h = panel.size
            im.paste(panel, (x, y))
            # Extrude the UV border by three pixels before quantizing for mipmaps.
            for k in (1, 2, 3):
                im.paste(panel.crop((0, 0, w, 1)), (x, y-k))
                im.paste(panel.crop((0, h-1, w, h)), (x, y+h-1+k))
                im.paste(im.crop((x, y-3, x+1, y+h+3)), (x-k, y-3))
                im.paste(im.crop((x+w-1, y-3, x+w, y+h+3)), (x+w-1+k, y-3))

    # 30 panes in the main 43.23 m bay. Horizontal returns continue the
    # same courses. The tiny stepped lights between panes are opening vents.
    pair = layout('floors', 4, 4, 360, 256)
    d, n = map(ImageDraw.Draw, pair)
    sea = ['#86b4bd', '#719eac', '#628f9d', '#517c89',
           '#486876', '#3f5c6b', '#314954', '#263944']
    on = {}
    for j in range(16):
        y = j*16
        lo = y+(11 if j > 10 or j == 0 else 9)
        d.rectangle((0, lo, 359, y+15), '#e5dfd4')
        d.line((0, lo, 359, lo), '#aaa89f')
        d.line((0, y+12, 359, y+12), '#ccc7bd')
        d.line((0, y+15, 359, y+15), '#f3efea')
        # Offset the rows of lit rooms. A second group appears around the back.
        left = (j*13+4*j*j+1) % 24
        right = left+2+(j % 4)
        on[j] = left, right
        for i in range(30):
            x = i*12
            k = (i*3+j*7+i*j) % 19
            # The darker reflection at the lower floors wraps the corners.
            r = min(6, j//5+int(j > 9)+int(j > 11)+(k < 3)+(i > 23))
            d.rectangle((x, y, x+11, lo-1), sea[r])
            d.line((x, y+1, x, lo-1), sea[r+1])
            d.line((x, y, x+11, y), sea[min(7, r+2)])
            d.line((x, lo+1, x, y+14), '#ccc7bd')
            if i % 3 == 1:
                d.rectangle((x, lo-3, x+11, lo-1), outline=sea[r+1])
            if j < 10 and 8 <= i < 22:
                d.line((x, lo-2, x+11, lo-2), '#243b44')
                d.line((x, lo-1, x+11, lo-1), '#839ca2')
            if left <= i < right or (i-j*2) % 23 in (10, 11):
                lamp = ['#e6ce94', '#a6bdbd', '#ecc595', '#85afc5'][j % 4]
                dim = ['#9c8262', '#60777d', '#92694c', '#54748a'][j % 4]
                n.rectangle((x+1, y+1, x+11, lo-2), dim)
                n.rectangle((x+2, y+2, x+10, lo-4), lamp)
                n.line((x+3, y+2, x+9, y+2), '#fff4d7')
                if k < 7:
                    n.rectangle((x+1, lo-5, x+5, lo-2), '#243b44')
    paste(pair, 4, 4)

    # Two-storey shopfront with an opaque sign rail, deep transoms, vertical
    # mullions, blind blades, warm rooms, and cold reflections on the street.
    pair = layout('shops', 4, 268, 480, 88)
    d, n = map(ImageDraw.Draw, pair)
    for j in range(2):
        y = j*44
        for i in range(30):
            x = i*16
            k = (17*i+6*j+i*i) % 13
            d.rectangle((x, y, x+15, y+43), '#ddd9d0')
            d.line((x, y, x, y+43), '#afa99d')
            d.line((x, y+1, x+15, y+1), '#f3efea')
            d.line((x, y+6, x+15, y+6), '#c2c0b9')
            d.line((x, y+7, x+15, y+7), '#898780')
            d.rectangle((x, y+8, x+15, y+41), '#24333e')
            d.rectangle((x+1, y+10, x+14, y+40), '#516672')
            d.rectangle((x+2, y+11, x+13, y+39), '#334d5d' if k < 8 else '#3f5c6b')
            d.line((x+1, y+10, x+1, y+40), '#a1aeb1')
            d.line((x+1, y+10, x+14, y+10), '#71939f')
            d.line((x+1, y+16, x+14, y+16), '#24333e')
            d.line((x+1, y+17, x+14, y+17), '#71939f')
            if k < 6:
                for l in range(18, 25+(i % 4)*3, 2):
                    d.line((x+2, y+l, x+13, y+l), '#627986')
            else:
                h = 24+2*((i//3+j*6) % 5)
                d.rectangle((x+2, y+h, x+13, y+39), '#263f4f')
                d.rectangle((x+8, y+h-3, x+13, y+h+1), '#263f4f')
            # Fine highlights at the opaque underside of the transom, and
            # reflected split windows that diminish into the sill shadow.
            d.line((x+2, y+36, x+13, y+36), '#15232d')
            d.line((x+2, y+38, x+13, y+38), '#24333e')
            d.line((x+2, y+39, x+13, y+39), '#3f5c6b')
            d.line((x+3, y+11, x+9, y+11), '#86b4bd')
            d.line((x+10, y+13, x+13, y+13), '#516672')
            d.line((x+13, y+19, x+13, y+34), '#24333e')
            if k >= 6:
                d.line((x+2, y+18, x+13, y+18), '#627986')
                d.line((x+3, y+19, x+3, y+31), '#486876')
                for r in range(3, 12, 4):
                    d.line((x+r, y+31, x+r+1, y+31), '#3f5c6b')
                    d.line((x+r, y+34, x+r+1, y+34), '#3f5c6b')
            if (i, j) in ((6, 1), (22, 0)):
                d.rectangle((x+5, y+23, x+9, y+29), '#516672')
                d.line((x+5, y+24, x+9, y+24), '#71939f')
            if (i//3+3*j) % 5 in (1, 2, 4):
                tint = ['#e6ce94', '#a6bdbd'][(i//3+j) % 2]
                n.rectangle((x+2, y+11, x+13, y+15), '#60777d')
                n.rectangle((x+2, y+18, x+13, y+35), '#54748a')
                n.rectangle((x+2, y+19, x+13, y+30), tint)
                n.line((x+3, y+19, x+12, y+19), '#fff4d7')
                if k < 6:
                    for l in range(20, 28, 2):
                        n.line((x+2, y+l, x+13, y+l), '#60777d')
                else:
                    n.rectangle((x+2, y+28, x+9, y+35), '#243b44')
    paste(pair, 4, 268)

    # Setback roof gallery and the broad open slots beneath its projecting cap.
    pair = layout('roof', 4, 364, 336, 40)
    d = ImageDraw.Draw(pair[0])
    d.rectangle((0, 0, 335, 39), '#d5d0c8')
    for i in range(7):
        x = 48*i
        d.rectangle((x+3, 5, x+44, 31), '#25343c')
        d.rectangle((x+4, 5, x+43, 12), '#18252b')
        d.rectangle((x+4, 24, x+43, 31), '#516672')
        d.line((x+4, 23, x+43, 23), '#a1aeb1')
        d.line((x+2, 5, x+2, 31), '#938e84')
        for k in (0, 16, 32):
            d.line((x+k, 32, x+k, 39), '#afa99d')
    d.line((0, 4, 335, 4), '#938e84')
    d.line((0, 32, 335, 32), '#f3efea')
    paste(pair, 4, 364)

    # The directory on the pier is a pattern of metal slots. The city
    # creates the retail lettering separately on the 43 m wall.
    pair = layout('directory', 410, 172, 48, 84)
    d = ImageDraw.Draw(pair[0])
    d.rectangle((0, 0, 47, 83), '#263944')
    for j in range(5):
        y = 3+j*16
        d.rectangle((2, y, 45, y+13), '#d5d0c8' if j else '#afc5d1')
        d.rectangle((5, y+3, 12, y+10), '#486876' if j else '#99594e')
        d.rectangle((16, y+4, 40, y+5), '#627986')
        d.rectangle((16, y+8, 34, y+9), '#aaa89f')
    paste(pair, 410, 172)

    # West crown. Plain lettering is confined to the architectural name.
    pair = layout('gable', 4, 412, 288, 96)
    d = ImageDraw.Draw(pair[0])
    d.rectangle((0, 0, 287, 95), '#e8e3d8')
    for i in range(0, 288, 18):
        d.line((i, 0, i, 95), '#d5d0c8')
    for j in range(0, 96, 8):
        d.line((0, j, 287, j), '#d5d0c8')
    d.ellipse((124, 18, 164, 58), '#b3b5ab', '#817f79', 2)
    d.ellipse((126, 20, 162, 56), '#39707e', '#2b4d56', 2)
    d.line((144, 21, 144, 55), '#2b4d56')
    d.line((127, 38, 161, 38), '#2b4d56')
    d.fontmode = '1'
    d.text((144, 66), 'LG 팰리스', '#99594e', anchor='mm',
           font=ImageFont.truetype(FONT, 15), stroke_width=.4 if BUNDLED else 0)
    for a, b in [(10, 103), (111, 134), (154, 177), (185, 277)]:
        d.rectangle((a, 77, b, 91), '#486876' if b-a > 30 else '#263944')
    paste(pair, 4, 412)
    pair = layout('pier', 372, 4, 30, 244)
    d = ImageDraw.Draw(pair[0])
    d.rectangle((0, 0, 29, 243), '#dedad3')
    d.rectangle((0, 0, 2, 243), '#b7b2a8')
    d.rectangle((26, 0, 29, 243), '#f3efea')
    for k in range(15, 244, 18):
        d.line((0, k, 29, k), '#a9a397')
        d.line((0, k+1, 29, k+1), '#f3efea')
    d.rectangle((0, 230, 29, 243), '#7e8080')
    paste(pair, 372, 4)

    pair = layout('apron', 410, 4, 96, 32)
    d = ImageDraw.Draw(pair[0])
    d.rectangle((0, 0, 95, 31), '#ddd9d0')
    d.line((0, 1, 95, 1), '#f3efea')
    d.line((0, 15, 95, 15), '#c2c0b9')
    d.line((0, 29, 95, 29), '#928c86')
    for i in range(4):
        d.line((i*24, 0, i*24, 31), '#c2c0b9')
    paste(pair, 410, 4)

    pair = layout('awning', 300, 412, 208, 36)
    d, n = map(ImageDraw.Draw, pair)
    d.rectangle((0, 0, 207, 35), '#8b8e8e')
    for x in range(13, 208, 26):
        d.line((x-13, 0, x-13, 35), '#727678')
        d.ellipse((x-4, 14, x+4, 22), '#b9a483', '#454443')
        d.ellipse((x-2, 16, x+2, 20), '#f6e8c2')
        n.ellipse((x-11, 6, x+11, 30), '#2b2119')
        n.ellipse((x-6, 12, x+6, 24), '#9c8262')
        n.ellipse((x-3, 15, x+3, 21), '#fff4d7')
    paste(pair, 300, 412)

    pair = layout('padmark', 304, 456, 24, 24)
    pair[0].paste('#6f9a86', (0, 0, 24, 24))
    paste(pair, 304, 456)
    pair = layout('vault', 340, 456, 128, 44)
    d = ImageDraw.Draw(pair[0])
    d.rectangle((0, 0, 127, 43), '#314954')
    for x in range(0, 128, 8):
        d.rectangle((x+1, 1, x+7, 42), ['#314954', '#263944', '#3f5c6b'][(x//8*5) % 3])
        d.line((x, 0, x, 43), '#627986')
    for y in (0, 21, 43):
        d.line((0, y, 127, y), '#627986')
    paste(pair, 340, 456)

    colours = [('shade', '#817f79'), ('flank', '#aaa89f'), ('trim', '#e8e3d8'),
               ('metal', '#727678'), ('joint', '#263944'), ('back', '#455563'),
               ('lamp', '#eedfc3', '#fff4d7'), ('rim', '#f3efea')]
    for i, (key, tint, *glow) in enumerate(colours):
        x, y = 410+32*(i % 3), 48+40*(i//3)
        pair = layout(key, x, y, 24, 32)
        pair[0].paste(tint, (0, 0, 24, 32))
        pair[1].paste(glow[0] if glow else '#000000', (0, 0, 24, 32))
        paste(pair, x, y)
    return [image.quantize(colors=64 if k == 0 else 16, dither=Image.Dither.NONE)
            for k, image in enumerate((day, night))], on


class Material(Batch):
    def panel(self, pts, normal, key, uv=UV):
        w, h = EXTENTS[key]
        super().face(pts, key, normal, [(u*w, v*h) for u, v in uv])


steel = Material('LgPalace_panel', .61, .12, False)
glass = Material('LgPalace_glow', .23, .34, True)


class Wall:
    """Metres from left as seen from the pavement. Positive depth projects outward."""
    def __init__(self, a, b):
        self.x, self.z = a
        dx, dz = b[0]-a[0], b[1]-a[1]
        self.width = math.hypot(dx, dz)
        self.c, self.s = dx/self.width, dz/self.width
        self.normal = (-self.s, 0, self.c)

    def span(self, d):
        # Offset the perimeter by d and meet the adjacent planes at the
        # angle bisectors. This also handles the reentrant return corners.
        return self.left*d, self.width+self.right*d

    def p(self, u, y, d=0):
        return (self.x+self.c*u-self.s*d, y, self.z+self.s*u+self.c*d)

    def face(self, a, b, y, h, d, key, batch=steel, uv=UV):
        batch.panel([self.p(a, y, d), self.p(b, y, d), self.p(b, h, d), self.p(a, h, d)],
                    self.normal, key, uv)

    def cheek(self, x, y, h, d, e, sign, key='shade'):
        steel.panel([self.p(x, y, d), self.p(x, y, e), self.p(x, h, e), self.p(x, h, d)],
                    (self.c*sign, 0, self.s*sign), key)

    def flat(self, a, b, y, d, e, normal, key, batch=steel):
        batch.panel([self.p(a, y, d), self.p(b, y, d), self.p(b, y, e), self.p(a, y, e)],
                    normal, key)

    def rib(self, x, y, h, width, d, e, key):
        a, b = x-width*.5, x+width*.5
        self.face(a, b, y, h, e, key)
        self.cheek(a, y, h, d, e, -1)
        self.cheek(b, y, h, d, e, 1, 'flank')

    def band(self, a, b, y, h, d, e, key):
        self.face(a, b, y, h, e, key)
        self.flat(a, b, y, d, e, DOWN, 'shade')
        self.flat(a, b, h, d, e, UP, 'trim')


def crop(u=0, v=0, w=1, h=1):
    return [(u+x*w, v+y*h) for x, y in UV]


def rooms(f, on):
    """One static course per floor. Only illuminated panes have a second surface."""
    for j, (a, b) in on.items():
        y = OFFICE+(15-j)*STEP
        f.face(*f.span(.074), y, y+STEP, .074, 'floors', steel, crop(0, (15-j)/16, 1, 1/16))
        a, b = a/30, b/30
        lo = 5 if j == 0 or j > 10 else 7
        y0, h = (lo+.15)/16, (15.85-lo)/16
        l, r = f.span(.074)
        f.face(l+(r-l)*a, l+(r-l)*b, y+y0*STEP, y+(y0+h)*STEP, .098,
               'floors', glass, crop(a, (15-j+y0)/16, b-a, h/16))
    # Thin projecting metal lips below the long opening lights.
    for j in range(1, 10):
        y = EAVES-(j+.48)*STEP
        f.face(f.width*.267, f.width*.733, y, y+.11, .135, 'joint')


def courses(f, i, crops):
    """Stone sill courses stand proud of the glass, with metal posts between."""
    w, d, e = f.width, .074, .26
    left, cols = crops
    parts = [(0., .5-.35/w), (.5+.35/w, 1.)] if i == 2 else [(0., 1.)]
    for j in range(16):
        y, h = OFFICE+(15-j)*STEP, (5 if j == 0 or j > 10 else 7)/16*STEP
        (l0, r0), (l1, r1) = f.span(d), f.span(e)
        for p, q in parts:
            a, b = l1+(r1-l1)*p, l1+(r1-l1)*q
            a0, b0 = l0+(r0-l0)*p, l0+(r0-l0)*q
            f.face(a, b, y, y+h, e, 'floors', steel,
                   crop((left+cols*p)/30, (15-j)/16, cols*(q-p)/30, h/STEP/16))
            for z, normal, key in ((y+h, UP, 'trim'), (y, DOWN, 'shade')):
                steel.panel([f.p(a0, z, d), f.p(b0, z, d), f.p(b, z, e), f.p(a, z, e)], normal, key)
    for k in range(1, cols):
        if i == 2 and k == 15:
            f.rib(w/2, OFFICE, EAVES, .7, d, .3, 'pier')
        else:
            f.rib(w*k/cols, OFFICE, EAVES, .07, d, .17, 'metal')


def solid(f, a, b, y, h, d, e, key, top=None):
    """Closed box without an underside in wall coordinates, d < e."""
    f.face(a, b, y, h, e, key)
    steel.panel([f.p(b, y, d), f.p(a, y, d), f.p(a, h, d), f.p(b, h, d)],
                tuple(-n for n in f.normal), key)
    f.cheek(a, y, h, d, e, -1, key)
    f.cheek(b, y, h, d, e, 1, key)
    f.flat(a, b, h, d, e, UP, top or key)


def roofscape(f):
    """Roof parts laid out from the Yanghwa-ro wall. Depth runs inwards."""
    deck, w = 71.88, f.width
    # Long glazed ridge with low side walls and closed ends.
    a, b, near, far, mid = 1., w-1., -1.5, -7., -4.25
    eave, ridge = deck+1.15, deck+2.75
    solid(f, a, b, deck, eave, far, near, 'joint')
    for d, sign in ((near, 1), (far, -1)):
        n = (f.normal[0]*sign, 1.5, f.normal[2]*sign)
        for k in range(3):
            u, v = a+(b-a)*k/3, a+(b-a)*(k+1)/3
            steel.panel([f.p(u, eave, d), f.p(v, eave, d), f.p(v, ridge, mid), f.p(u, ridge, mid)], n, 'vault')
    for u, sign in ((a, -1), (b, 1)):
        steel.panel([f.p(u, eave, near), f.p(u, eave, far), f.p(u, ridge, mid)],
                    (f.c*sign, 0, f.s*sign), 'joint', UV[:3])
    solid(f, a, b, ridge-.04, ridge+.1, mid-.2, mid+.2, 'metal', 'rim')
    # Plant court round the stock machine room.
    l, r, top = 16.9, 37.3, deck+3.5
    for x, y, d, e in ((l, r, -7.75, -7.4), (l, r, -27.6, -27.25),
                       (l, l+.35, -27.25, -7.75), (r-.35, r, -27.25, -7.75)):
        solid(f, x, y, deck, top, d, e, 'apron', 'rim')
    for k in range(6):
        solid(f, l+1.+k*3.2, l+3.2+k*3.2, deck, deck+3.1, -26.9, -24.9, 'metal', 'back')
    # Landing mark: paint on a slab one step high, in a white frame.
    x, z, half = 9., -21.5, 5.2
    solid(f, x-half-.9, x+half+.9, deck, deck+.14, z-half-.9, z+half+.9, 'rim')
    f.flat(x-half, x+half, deck+.2, z-half, z+half, UP, 'padmark')
    y = deck+.26
    f.flat(x-1.75, x-1.15, y, z-2., z+2., UP, 'rim')
    f.flat(x+1.15, x+1.75, y, z-2., z+2., UP, 'rim')
    f.flat(x-1.15, x+1.15, y, z-.3, z+.3, UP, 'rim')
    for k in range(20):
        t, v = math.tau*k/20, math.tau*(k+1)/20
        steel.panel([f.p(x+q*math.cos(g), y, z+q*math.sin(g))
                     for q, g in ((3.7, t), (4.05, t), (4.05, v), (3.7, v))], UP, 'rim')
    # Trellis over the terrace on the quiet side.
    for u in (2., 8., 14., 20., 26., 32., 38.):
        for d in (-32.8, -28.6):
            solid(f, u-.11, u+.11, deck, deck+2.5, d-.11, d+.11, 'flank')
        solid(f, u-.11, u+.11, deck+2.5, deck+2.72, -33.2, -28.2, 'trim')
        f.flat(u-.11, u+.11, deck+2.5, -33.2, -28.2, DOWN, 'shade')
    for d in (-32.8, -30.7, -28.6):
        solid(f, 1.5, 38.5, deck+2.72, deck+2.86, d-.08, d+.08, 'trim')
        f.flat(1.5, 38.5, deck+2.72, d-.08, d+.08, DOWN, 'shade')


def cornice(f, i):
    """Stone cap over the plain parapet strip left by the chunk."""
    w, top = f.width, 72.05
    (a, b), (l, r) = f.span(.34), f.span(-.45)
    f.face(a, b, TOP, top, .34, 'apron')
    if w > 3:
        f.face(a, b, TOP+.75, TOP+.95, .36, 'shade')
    steel.panel([f.p(a, top, .34), f.p(b, top, .34), f.p(r, top, -.45), f.p(l, top, -.45)], UP, 'trim')
    a0, b0 = f.span(.076)
    steel.panel([f.p(a, TOP, .34), f.p(b, TOP, .34), f.p(b0, TOP, .076), f.p(a0, TOP, .076)], DOWN, 'shade')


def gallery(f, i):
    w = f.width
    if i in (2, 16):
        l, r = f.span(.076)
        for a, b, n in [(l, w*3/7, 3), (w*3/7, r, 4)]:
            f.face(a, b, EAVES, TOP, .076, 'roof', steel, crop(0, 0, n/7))
        for k in range(1, 7):
            f.rib(k*w/7, EAVES+1.4, TOP-.7, .64, .076, .32, 'apron')
        f.band(0, w, TOP-.71, TOP, .02, .34, 'trim')
    elif i == 9:
        gable(f)
    elif w > 3:
        n = max(1, round(w/6))
        f.face(*f.span(.076), EAVES, TOP, .076, 'roof', steel, crop(0, 0, n/7))
        for k in range(n+1):
            f.rib(min(w-.3, max(.3, k*w/n)), EAVES+1.4, TOP, .6, .076, .3, 'apron')
        f.band(0, w, EAVES-.1, EAVES+1.4, .076, .32, 'apron')
    else:
        f.face(*f.span(.076), EAVES, TOP, .076, 'flank')


def gable(f):
    # A projecting west pediment with a circular light. The solid underlying
    # chunk still occupies the two upper corners behind the sloping edges.
    w = f.width
    y0, knee, peak = EAVES+.12, EAVES+2.66, TOP-.08
    f.face(*f.span(.076), EAVES, TOP, .076, 'back')
    path = [(0, y0), (w, y0), (w, knee), (w/2, peak), (0, knee)]
    steel.panel([f.p(u, y, .245) for u, y in path], f.normal, 'gable',
                [(u/w, (y-y0)/(peak-y0)) for u, y in path])
    for a, b, y, h in [(0, w/2, knee, peak), (w/2, w, peak, knee)]:
        steel.panel([f.p(a, y-.38, .39), f.p(b, h-.38, .39),
                     f.p(b, h, .39), f.p(a, y, .39)], f.normal, 'rim')
        for delta, direction in [(0, UP), (-.38, DOWN)]:
            steel.panel([f.p(a, y+delta, .2), f.p(b, h+delta, .2),
                         f.p(b, h+delta, .39), f.p(a, y+delta, .39)],
                        direction, 'trim' if not delta else 'shade')
    f.band(0, w, EAVES-.25, EAVES+.25, .03, .33, 'trim')


def canopy(f, a, b, y, d, lights):
    # Give the lintel a real underside, fascia and two visible end plates.
    f.face(a, b, y, y+.54, d, 'apron')
    f.flat(a, b, y, .001, d, DOWN, 'awning', glass)
    f.flat(a, b, y+.54, .002, d, UP, 'metal')
    if lights:
        f.face(a, b, y+.06, y+.12, d+.014, 'lamp', glass)
    if d > .3:
        f.cheek(a, y, y+.54, .001, d, -1)
        f.cheek(b, y, y+.54, .001, d, 1)


def railing(f, u):
    # Short stainless returns parallel to the pier cheeks. The handrails
    # rise toward the existing shop threshold. No added tread across a door.
    for x, sign in [(u-.032, -1), (u+.032, 1)]:
        steel.panel([f.p(x, 1.93, 0), f.p(x, 1.985, 0),
                     f.p(x, 1.71, .69), f.p(x, 1.655, .69)],
                    (f.c*sign, 0, f.s*sign), 'shade')
    for h, normal, key in [(1.985, UP, 'rim'), (1.93, DOWN, 'metal')]:
        steel.panel([f.p(u-.032, h, 0), f.p(u+.032, h, 0),
                     f.p(u+.032, h-.275, .69), f.p(u-.032, h-.275, .69)],
                    normal, key)
    f.face(u-.032, u+.032, 1.655, 1.71, .69, 'trim')
    f.rib(u, .52, 1.684, .052, .595, .647, 'metal')


def frontage(f, i):
    w = f.width
    # Existing signs are measured from the west. Face coordinates start
    # at the east corner. Leave both channel rails and both projecting
    # pharmacy panels clear, including the underlying terrain offset.
    if i == 2:
        f.face(0, w, BASE, 8.62, .007, 'back')
        f.face(*f.span(.017), BASE, 8.62, .017, 'shops', glass, crop(0, 0, 1, .5))
        f.face(*f.span(.054), 8.62, OFFICE, .054, 'shops', glass, crop(0, .5, 1, .5))
        f.band(0, w, 8.59, 8.99, .012, .31, 'trim')
        f.band(0, w, 12.14, OFFICE, .051, .285, 'apron')
        for left, right in [(0, 12.78), (13.68, 27.08), (27.98, w)]:
            canopy(f, w-right, w-left, BASE, .44, True)
        # Upper framing piers terminate above the ten shop bays.
        for k in range(1, 10):
            u = w*k/10
            y = 8.99 if k in (5, 6, 7) else BASE+.54
            if k % 2:
                f.rib(u, y, 12.14, .085, .016, .14, 'metal')
            else:
                f.rib(u, y, 12.14, .21, .015, .224, 'pier')
        f.rib(w-.43, 0, 12.14, .68, 0, .36, 'pier')
        # The northeast pavement falls six centimetres below the origin.
        # Return the toe of the wall-mounted pier back into the host wall.
        f.rib(.43, -.038, 12.14, .68, 0, .36, 'pier')
        f.flat(.09, .77, -.038, 0, .36, DOWN, 'shade')
        for x in (8.405, 17.805):
            f.rib(w-x, 0, BASE, .18, 0, .225, 'pier')
    elif i in (0, 4):
        f.face(*f.span(.054), BASE, OFFICE, .054, 'shops', glass, crop(.1, 0, .2))
        canopy(f, 0, w, BASE, .86, False)
        f.band(0, w, 8.59, 9.11, .05, .32, 'trim')
        for u in (.39, w-.39):
            f.rib(u, 0 if i == 4 else BASE, OFFICE, .69, 0, .39, 'pier')
        if i == 4:
            # Brush-finished channels at the outside of each threshold.
            for u in (.772, w-.772):
                f.rib(u, .45, BASE, .061, 0, .248, 'metal')
            f.rib(w*.5, 0, 8.59, .46, 0, .47, 'pier')
            f.face(w*.5-.194, w*.5+.194, 2.05, 2.86, .483, 'directory')
            f.face(.12, w-.12, BASE+.06, BASE+.115, .882, 'metal')
            f.face(.12, w-.12, BASE+.15, BASE+.20, .882, 'rim')
            for x in (.84, w*.5+.34):
                railing(f, x)
    elif w >= 3:
        f.face(*f.span(.054), BASE, OFFICE, .054, 'shops', glass,
               crop(0, 0, min(1, max(3, round(w/1.44))/30)))
    else:
        f.face(*f.span(.054), BASE, OFFICE, .054, 'shade')


def facade(ring, on):
    for i, (a, b) in enumerate(zip(ring, ring[1:]+ring[:1])):
        f = Wall(a, b)
        prev, nxt = Wall(ring[i-1], a), Wall(b, ring[(i+2) % len(ring)])
        for name, neighbor in [('left', prev), ('right', nxt)]:
            dot = f.c*neighbor.c+f.s*neighbor.s
            cross = f.s*neighbor.c-f.c*neighbor.s
            setattr(f, name, cross/(1+dot))
        w = f.width
        frontage(f, i)
        if i == 2:
            rooms(f, on)
            courses(f, i, (0, 30))
        else:
            cols = min(30, max(1, round(w/1.44)))
            # Cut side panels directly from the common 16-storey elevation.
            # Use quiet return walls between widely separated lit rooms.
            batch = steel if w < 4 or i in (0, 4, 6) else glass
            offset = min(30-cols, (i*5) % 21)
            f.face(*f.span(.074), OFFICE, EAVES, .074, 'floors', batch,
                   crop(offset/30, 0, cols/30))
            if w >= 3:
                courses(f, i, (offset, cols))
            if i in (0, 4):
                # A few lights in each short corner bay, using the same
                # cropped course and sill height as the long elevation.
                for j in range(16):
                    if (offset+2-j*2) % 23 not in (9, 10, 11, 12):
                        continue
                    y = OFFICE+(15-j)*STEP
                    f.face(0, w, y+.08, y+STEP-.08, .099, 'floors', glass,
                           crop(offset/30, (15.026-j)/16, cols/30, .948/16))
        gallery(f, i)
        cornice(f, i)
        if i == 2:
            roofscape(f)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ring = footprint()
    maps_pair, on = maps()
    facade(ring, on)
    out.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=out.parent) as folder:
        images = []
        for im, name in zip(maps_pair, ('Palace cladding', 'Palace lighting')):
            path = Path(folder)/(name+'.png')
            im.save(path, optimize=True)
            images.append(bpy.data.images.load(str(path)))
            print(name, path.stat().st_size)
        for batch in (steel, glass):
            batch.finish(images)
            print(batch.label, sum(len(p)-2 for p in batch.polygons))
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
                                  export_animations=False, export_cameras=False, export_lights=False)


if __name__ == '__main__':
    build(Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'raw.glb'))
