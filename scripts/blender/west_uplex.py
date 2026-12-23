"""신촌 유플렉스, Yonsei-ro 13. Blender 4.3, Pillow 11, Noto Sans CJK.

From the repository root, with an empty staging directory named out
nice -n 19 blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/west_uplex.py -- out/raw.glb
node_modules/.bin/gltfpack -i out/raw.glb -o out/uplex-sinchon.glb -km -vpi -vp 16 -vt 13 -vn 8
node scripts/validate-assets.mjs --file out/uplex-sinchon.glb --kind landmark

References checked 2026-12-16. No source imagery enters the GLB.
Store exterior, 2022-03-02 per official caption. The upper screen has fourteen
narrow glass bays, interrupted metal strips and an angled return at the right.
https://www.ehyundai.com/newPortal/uplex/DP/DP000000_V.do?branchCd=B00127100
https://www.ehyundai.com/attachfiles/branch/d6c2f053546b4608958a9fd7426d4df6.png
Store guide, undated. Twelve enclosed levels and a roof garden at level 13.
https://www.ehyundai.com/newPortal/uplex/DP/FG/FG000000_V.do?branchCd=B00127100

Seoul transport office, Jan 2014, from the station and the east pavement.
Vertical blades stop at two poster frames. The subway entrance has a shallow
metal awning next to the long red shop fascia at the northeast corner.
https://news.seoul.go.kr/traffic/archives/14232
https://news.seoul.go.kr/traffic/files/2014/01/noname05.jpg
https://news.seoul.go.kr/traffic/files/2014/01/noname06.jpg
Seoul Tourism Organization, 2019 and 2022 festivals. East at night, lights
on leading edges. In daylight, setback of blue glass behind the lower fins.
https://korean.visitseoul.net/events/제-5회-신촌-맥주축제/KOP030824
https://korean.visitseoul.net/events/2022-신촌물총축제/KOP040889

OSM / V-World shell in c_-8_2, h 59.7 m. This inline asset reuses the city's
shops, signs, roof and collision. Its shaped cladding stays above them.
The angle of the upper return is reduced to clear the opaque chunk. Hidden
north and west bays, storey heights, exact door positions and lights are
estimates. The narrow south lane overlaps the source block. Keep the new
street-level framing clear of it and of the path along Yonsei-ro.
Continuous fins run behind hanging signs. The plain GLB uses the embedded
colour and lighting sheets for glazing joints, outer alley shadow lines and
soffit trim. Mitred caps share vertices without a mesh compression extension.

Roof and relief, added 2026-12-23. Esri World Imagery (viewed only) shows a
lawn inside a pale parapet on the north half, following the cut northwest
corner, a plant yard on the south half and closely spaced uprights down the
west wall. Heights, unit sizes and planting positions on the roof are estimates.
The game mesh has a plain 7.6 m square, 3 m high block in the middle of this
roof, so the lift house encloses it.

Original palette maps and abstract graphics. No source image, shop logo,
advertising, freestanding artwork or festival installation is included.
"""
import json
import math
import os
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


FONT = os.environ.get('KO_FONT', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
DOWN = (0, -1, 0)
EXTENTS = {}
BASE, LIP, TOP, ROOF = 4.67, 24.62, 57.47, 59.7


def footprint():
    source = """
    import {readFileSync} from 'node:fs';
    import {decodeChunk} from './src/chunk-decode.js';
    const ch=decodeChunk(readFileSync('public/chunks/c_-8_2.bin'));
    const matching=ch.buildings.filter(b=>Math.abs(b.h-59.7)<.2 && b.pts.length===24);
    if(matching.length !== 1) throw Error('Uplex footprint changed');
    const o=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
    const m=JSON.parse(readFileSync('public/data/landmarks-meta.json')).meta.find(m=>m.id==='uplex-sinchon');
    const x=(m.lon-o.lon)*o.kx, z=(o.lat-m.lat)*o.kz;
    const pts=matching[0].pts;
    console.log(JSON.stringify(Array.from({length:12},(_,i)=>[pts[i*2]-x,pts[i*2+1]-z])));
    """
    ring = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', source], cwd=ROOT))
    # Preserve the chunk's first vertex, then run rightwards as seen from the street.
    ring = ring[:1] + ring[:0:-1]
    assert ring[10][0] == max(p[0] for p in ring) and ring[8][1] > 17
    return ring


def maps():
    day = Image.new('RGB', (512, 512), '#283844')
    night = Image.new('RGB', day.size, '#03080f')

    def layout(name, x, y, w, h):
        TILES[name] = (x+.5, 512-y-h+.5)
        EXTENTS[name] = (w-1)/57, (h-1)/57
        return Image.new('RGB', (w, h), '#15232d'), Image.new('RGB', (w, h), '#030609')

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

    def title(panel, body, pos, size, ink, shadow, anchor='mm'):
        d = ImageDraw.Draw(panel)
        d.fontmode = '1'
        font = ImageFont.truetype(FONT, size)
        x, y = pos
        d.text((x+2, y+2), body, shadow, font=font, anchor=anchor)
        d.text((x, y), body, ink, font=font, anchor=anchor)

    for idx, (key, offset, cols) in enumerate([('front', 4, 14), ('wing', 236, 16)]):
        pair = layout(key, offset, 4, cols*16, 224)
        d, n = map(ImageDraw.Draw, pair)
        for j in range(7):
            y = j*32
            for i in range(cols):
                x = i*16
                shade = (3*i+idx*2+j*5) % 9
                tone = ['#5b8199', '#456c83', '#3d5c74', '#345065', '#2b4456']
                d.rectangle((x, y, x+15, y+31), '#203548')
                d.rectangle((x+1, y+1, x+15, y+31), tone[min(4, j//2+(shade < 2))])
                d.line((x+2, y+1, x+2, y+31), '#527e99')
                d.rectangle((x+1, y+24, x+15, y+29), tone[min(4, j//2+1)])
                d.line((x, y+23, x+15, y+23), '#1c3446')
                d.line((x, y+30, x+15, y+30), '#2c4962')
                if idx and j <= 3 and (2*i+j) % 10 in (3, 4, 5, 6):
                    d.rectangle((x+3, y+2, x+15, y+22), '#6b8fa3' if j < 2 else '#527589')
                n.rectangle((x+1, y+2, x+15, y+22), '#192d49')
                n.rectangle((x+1, y+25, x+15, y+29), '#092037')
                if j == 0:
                    d.rectangle((x+2, 2, x+15, 5), '#a9c8d4')
                    n.rectangle((x+2, 2, x+15, 5), '#8ab9d6')
                if (j > 1 and (i//3+j*3+idx) % 4 == 1) or j == 5 and shade < 3:
                    n.rectangle((x+2, y+3, x+14, y+21), '#486176' if j % 3 else '#836e5e')
                    n.line((x+2, y+5, x+14, y+5), '#bcd7e3' if j % 3 else '#edcca4')
                    n.rectangle((x+2, y+17, x+14, y+21), '#2b3946')
                if j > 3 and (i*7) % 5 < 2:
                    d.rectangle((x+3, y+3, x+14, y+19), '#2b506d')
        # Vary the width and length of the perforated silver strips between floors.
        bars = [(3, 0, 3, 15), (10, 0, 3, 7), (2, 3, 6, 7), (6, 3, 6, 7),
                (11, 3, 6, 15), (4, 6, 7, 7), (9, 6, 7, 7)]
        if idx:
            bars = [(1, 0, 4, 8), (5, 0, 2, 14), (7, 1, 5, 7), (10, 0, 4, 7),
                    (13, 0, 3, 14), (3, 4, 7, 7), (11, 5, 7, 9), (14, 4, 7, 7)]
        for col, start, stop, width in bars:
            x = col*16+1
            for j in range(start, stop):
                y = j*32
                d.rectangle((x, y+1, x+width-1, y+31), '#b2bec0')
                d.rectangle((x, y+2, x, y+30), '#638396')
                d.rectangle((x, y+23, x+width-1, y+28), '#869daa')
                for k in range(4, 23, 3):
                    d.line((x+1, y+k, x+width-2, y+k), '#91a5ae')
                n.rectangle((x, y+1, x+width-1, y+30), '#263649')
                n.line((x+1, y+1, x+1, y+30), '#436080')
        if not idx:
            # Generic type on the curtain wall, without the emblem above it.
            for im in pair:
                title(im, 'U-PLEX', (117, 34), 25, '#faf8ee', '#162937')
                title(im, '현대백화점', (131, 54), 13, '#e4edf1', '#1b3040')
        paste(pair, offset, 4)

    pair = layout('showcase', 4, 236, 280, 140)
    d, n = map(ImageDraw.Draw, pair)
    for j in range(5):
        y = j*28
        for i in range(20):
            x = i*14
            # Darker reflected retail and short ceilings through the lower curtain wall.
            tone = ('#2b414f', '#3a5a6e', '#344f61', '#263c4c', '#4a6b7e')
            c = tone[(i//3+j*2+1) % 5]
            d.rectangle((x+1, y+1, x+13, y+27), c)
            d.line((x+2, y+2, x+2, y+26), '#52788c')
            d.rectangle((x+1, y+21, x+13, y+25), '#25394a')
            d.line((x+1, y+26, x+13, y+26), '#678495')
            n.rectangle((x+1, y+1, x+13, y+25), '#1b3448')
            if (i//4+j*2) % 4 == 0 or j == 4 and i % 4:
                n.rectangle((x+1, y+5, x+12, y+20), '#806c58' if j % 2 else '#526876')
                n.line((x+2, y+8, x+11, y+8), '#ebcd9a' if j % 2 else '#d4e8ee')
                n.rectangle((x+6, y+15, x+11, y+20), '#2e4658')
            # Baked fin centres and metallic highlights on the rear elevations.
            d.line((x+1, y+1, x+1, y+27), '#6b8292')
            for a in (d, n):
                a.line((x, y, x+13, y), '#142838')
                if j in (2, 4):
                    a.line((x+1, y+12, x+13, y+12), '#192c3a')
    paste(pair, 4, 236)

    # Contemporary abstract panels drawn here to preserve the size and colour contrast
    # of the suspended rectangular signs without reproducing commercial artwork.
    for j, y in enumerate((236, 308)):
        pair = layout('print'+str(j), 292, y, 216, 64)
        d = ImageDraw.Draw(pair[0])
        if j == 0:
            d.rectangle((0, 0, 215, 63), '#1a2c54')
            d.polygon(((80, 64), (140, 0), (179, 0), (138, 64)), '#764890')
            for k, c in enumerate(['#eb8379', '#efaf88', '#f1d69d']):
                d.ellipse((116+k*14, -31+k*2, 200+k*14, 53+k*2), fill=c)
            for k in range(6):
                d.line((0, 36+k*5, 93+k, -3), fill='#6967a1', width=2)
            title(pair[0], '신촌', (65, 31), 28, '#fff0dd', '#302550')
        else:
            d.rectangle((0, 0, 215, 63), '#b15859')
            d.ellipse((24, -24, 135, 87), '#f6cf94')
            for k, c in enumerate(('#c58789', '#755a7a', '#323f62')):
                d.polygon(((0, 45+k*8), (50, 14+k*9), (87, 43+k*6), (149, k*16),
                           (220, 58+k*5), (220, 64), (0, 64)), c)
            for k in range(5):
                d.polygon(((157+k*12, 5), (161+k*12, 5), (151+k*12, 30), (147+k*12, 30)),
                          '#efae9f')
        pair[1].paste(pair[0].point(lambda c: round(c*.77)), (0, 0))
        paste(pair, 292, y)

    for j, y in enumerate((384, 432)):
        pair = layout('name'+str(j), 264, y, 244, 40)
        for lit, panel in enumerate(pair):
            d = ImageDraw.Draw(panel)
            d.rectangle((0, 0, 243, 39), '#a72334' if not lit else '#88202c')
            d.line((0, 0, 243, 0), '#cc4552')
            if not j:
                title(panel, 'U-PLEX', (122, 18), 29, '#f9f2ee', '#5d1c2a')
            else:
                title(panel, '유플렉스 신촌점', (122, 19), 24, '#f6ebde', '#5d1c2a')
        paste(pair, 264, y)
    pair = layout('eave', 4, 384, 144, 88)
    for lit, panel in enumerate(pair):
        d = ImageDraw.Draw(panel)
        for i in range(4):
            for j in range(2):
                x, y = 18+i*36, 22+j*44
                d.rectangle((x-17, y-21, x+17, y+21), '#161b1d' if lit else '#62696b')
                for r, c in [(5, '#21292b'), (4, '#9c927c'), (3, '#fff2d1')]:
                    d.ellipse((x-r, y-r, x+r, y+r), c)
        # The steel divider is integral to the underside of each lit soffit.
        for x in (0, 142):
            d.rectangle((x, 0, x+1, 87), '#111b26')
        d.line((2, 0, 2, 87), '#31404e' if lit else '#a6bbca')
    paste(pair, 4, 384)

    pair = layout('screen', 156, 384, 100, 88)
    d = ImageDraw.Draw(pair[0])
    for y in range(0, 88, 5):
        d.rectangle((0, y, 99, y+1), '#596773')
        d.line((0, y+2, 99, y+2), '#354557')
    for x in (1, 50, 98):
        d.line((x, 0, x, 87), '#72818a')
    paste(pair, 156, 384)

    colours = [
        ('shade', '#283744'), ('charcoal', '#344657'),
        ('flank', '#526572'), ('rim', '#bdc8cf'), ('blade', '#879dad'),
        ('base', '#adb4b9'), ('joint', '#35434e'), ('dark', '#14171f'),
        ('trim', '#6a7f8b'),
        ('fin', '#afc6cf', '#abd4e4'), ('lamp', '#eee8d7', '#ffe3b8'),
        ('red', '#a72334', '#862232'), ('ice', '#a5c5d4', '#6ea9e2')
    ]
    for i, (key, tint, *glow) in enumerate(colours):
        pair = layout(key, 4+32*i, 480, 24, 28)
        pair[0].paste(tint, (0, 0, 24, 28))
        pair[1].paste(glow[0] if glow else '#000000', (0, 0, 24, 28))
        paste(pair, 4+32*i, 480)
    # Roof planting and gravel sit in the spare column right of the wing glass.
    for i, (key, tint, flecks) in enumerate([
            ('lawn', '#66794a', ('#738654', '#5a6d42')), ('hedge', '#46583a', ('#566a45', '#394a30')),
            ('deck', '#a19d92', ('#aba79c', '#96928a')), ('unit', '#c3c6c3', ('#c9ccc9', '#b7bab8'))]):
        pair = layout(key, 498, 7+38*i, 10, 28)
        pair[0].paste(tint, (0, 0, 10, 28))
        for k in range(36):
            pair[0].putpixel(((k*7) % 10, (k*11+k//10) % 28), tuple(bytes.fromhex(flecks[k % 2][1:])))
        pair[1].paste('#000000', (0, 0, 10, 28))
        paste(pair, 498, 7+38*i)
    # Ground-level kick panels continue the seven rear bays below the glass.
    pair = layout('sill', 420, 480, 85, 28)
    d = ImageDraw.Draw(pair[0])
    d.rectangle((0, 0, 84, 27), '#526572')
    for i in range(0, 85, 12):
        d.line((i, 0, i, 27), '#879dad')
        d.line((i+1, 0, i+1, 27), '#35434e')
    d.line((0, 0, 84, 0), '#1a2633')
    d.line((0, 26, 84, 26), '#35434e')
    paste(pair, 420, 480)
    return [im.quantize(colors=96 if k == 0 else 64, dither=Image.Dither.NONE)
            for k, im in enumerate((day, night))]


class Material(Batch):
    def panel(self, pts, normal, key, uv=UV):
        w, h = EXTENTS[key]
        super().face(pts, key, normal, [(u*w, v*h) for u, v in uv])


steel = Material('UplexSinchon_panel', .48, .35, False)
glass = Material('UplexSinchon_glow', .235, .25, True)


class Wall:
    """Metres from left as seen from the pavement. Positive depth projects outward."""
    def __init__(self, a, b):
        self.x, self.z = a
        dx, dz = b[0]-a[0], b[1]-a[1]
        self.width = math.hypot(dx, dz)
        self.c, self.s = dx/self.width, dz/self.width
        self.normal = (-self.s, 0, self.c)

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

    def rib(self, x, y, h, width, d, e, key, batch=steel):
        a, b = x-width*.5, x+width*.5
        self.face(a, b, y, h, e, key, batch)
        self.cheek(a, y, h, d, e, -1)
        self.cheek(b, y, h, d, e, 1, 'flank')

    def band(self, a, b, y, h, d, e, key):
        self.face(a, b, y, h, e, key)
        self.flat(a, b, y, d, e, DOWN, 'shade')
        self.flat(a, b, h, d, e, UP, 'trim')

    def bank(self, a, b, y, h, d, key, cols, rows, total_cols=16, total_rows=7, start=0):
        uv = [((start+cols*u)/total_cols, 1-rows*(1-v)/total_rows) for u, v in UV]
        self.face(a, b, y, h, d, key, glass, uv)


def offset(ring, depth):
    """Intersect neighbouring offsets, keeping the mitres watertight."""
    pairs = zip(ring, ring[1:]+ring[:1])
    normals = [Wall(a, b).normal for a, b in pairs]
    out = []
    for i, (x, z) in enumerate(ring):
        u, _, v = normals[i-1]
        a, _, b = normals[i]
        r = depth/(1+a*u+b*v)
        out.append((x+r*(a+u), z+r*(b+v)))
    return out


def strip(left, right, y, key, normal):
    # One solid colour across the closed loop also shares UVs at its mitres.
    steel.panel([(x, y, z) for x, z in (left[0], left[1], right[1], right[0])],
                normal, key, [(.5, .5)]*4)


def cornice(ring):
    inside, outside = offset(ring, -.247), offset(ring, .189)
    for i in range(len(ring)):
        a, b = (inside[i-1], inside[i]), (outside[i-1], outside[i])
        f = Wall(*b)
        f.face(0, f.width, TOP-.03, TOP+.155, 0, 'shade')
        strip(a, b, TOP-.03, 'shade', DOWN)
        strip(a, b, TOP+.155, 'trim', UP)


def tower():
    # A splayed east front just outside the stepped chunk. In street perspective
    # the short northeast return falls back towards the edge of the square.
    east = [(14.40, 18.14), (16.31, 1.24), (13.82, -5.13), (13.82, -18.42)]
    corners = [east[-1], (-6.26, -18.60), (-6.26, -17.89), (-20.40, -5.93),
               (-20.40, 11.49), (-14.70, 11.49), (-14.79, 18.00), east[0]]
    cornice(east[:-1]+corners[:-1])
    # Close the offset at the roof line for oblique views looking down the street.
    for a, b in zip(east, east[1:]):
        inside = [(13.15, a[1]), (13.15, b[1])]
        strip((a, b), inside, TOP+.115, 'flank', UP)
        strip((a, b), inside, LIP-.008, 'shade', DOWN)
    for j, (a, b) in enumerate(zip(east, east[1:])):
        f = Wall(a, b)
        w = f.width
        bays = (14, 5, 11)[j]
        f.bank(0, w, LIP, TOP, 0, 'front' if j == 0 else 'wing', bays, 7,
               14 if j == 0 else 16)
        # The two lines of standing type stay clear of the uprights.
        relief(f, 'front' if j == 0 else 'wing', 0, w, bays, 0, 2, (4, 6, 8, 10, 12) if j == 0 else ())
        # The glazing atlas contains the one-pixel edges and all seven rails.
        f.face(0, .093, LIP, TOP, .052, 'charcoal')
        f.face(0, w, TOP-.34, TOP-.251, .03, 'ice', glass)

    # One north face, the mapped diagonal, west and service returns, then south.
    # The podium and the upper storeys have different plans at the east edge.
    podium_ring = [(14.48, -18.42)]+corners[1:]
    liner = offset(podium_ring, -.291)
    liner[0] = (13.036, liner[0][1]-.011)
    liner[-1] = (13.036, liner[-1][1]-.006)
    for i in range(len(liner)):
        strip((podium_ring[i-1], podium_ring[i]), (liner[i-1], liner[i]), BASE, 'shade', DOWN)
    for j, (a, b) in enumerate(zip(corners, corners[1:])):
        f = Wall(a, b)
        w = f.width
        if j == 1:
            f.face(0, w, BASE, TOP, 0, 'shade')
            continue
        # Two rows of service screens at the southwest notch.
        service = j in (4, 5)
        stacks = 2 if w > 22 else 1
        cols = min(16, max(1, round(w/(1.28*stacks))))
        for k in range(stacks):
            l, r = k*w/stacks, (k+1)*w/stacks
            f.bank(l, r, LIP, TOP, 0, 'wing', cols, 7, start=min(16-cols, 2*k))
            f.bank(l, r, BASE, LIP, 0, 'showcase', cols, 4, 20, 5)
            relief(f, 'wing', l, r, cols, min(16-cols, 2*k))
            for q in (1, 2, 3):
                y = BASE+q*(LIP-BASE)/4
                f.band(l, r, y-.13, y+.11, 0, .15, 'trim')
        f.face(.015, .132, BASE, TOP, .042, 'charcoal')
        if service:
            for k in (0, 1):
                y = BASE+6.1*k
                f.face(.28, w-.28, y+.29, y+5.42, .064, 'screen')
        f.face(0, w, LIP-.31, LIP+.037, .079, 'charcoal')
        if j == 0:
            # Physical reveals remain on the north wall next to the doors.
            for k in range(4, cols, 2):
                f.rib(w*k/cols, 10.84, LIP-.36, .104, -.025, .306, 'blade')
        if j in (2, 3):
            # Alternate the full projecting uprights with baked shadow strips
            # in the narrow service alleys.
            for k in range(1, cols, 3):
                f.rib(w*k/cols, BASE+.08, LIP-.36, .104, -.025, .306, 'blade')
        if j == 6:
            f.rib(w*.29, LIP, TOP, .51, 0, .141, 'shade')
            f.face(w*.29+.19, w*.29+.31, LIP, TOP, .165, 'flank')


# Column, first row, last row and width in sixteenths of the painted silver strips.
STRIPS = {'front': [(3, 0, 3, 15), (10, 0, 3, 7), (2, 3, 6, 7), (6, 3, 6, 7),
                    (11, 3, 6, 15), (4, 6, 7, 7), (9, 6, 7, 7)],
          'wing': [(1, 0, 4, 8), (5, 0, 2, 14), (7, 1, 5, 7), (10, 0, 4, 7),
                   (13, 0, 3, 14), (3, 4, 7, 7), (11, 5, 7, 9), (14, 4, 7, 7)]}


def relief(f, key, l, r, cols, start=0, step=2, skip=()):
    """Uprights, floor rails and silver strips standing off the painted glass."""
    pitch, storey = (r-l)/cols, (TOP-LIP)/7
    for j in range(1, 6 if key == 'front' else 7):
        y = LIP+j*storey
        f.face(l, r, y-.16, y+.12, .17, 'trim')
        f.flat(l, r, y-.16, 0, .17, DOWN, 'shade')
        f.flat(l, r, y+.12, 0, .17, UP, 'flank')
    bars = [(c-start, a, b, w) for c, a, b, w in STRIPS[key] if start <= c < start+cols]
    for c, a, b, w in bars:
        if key == 'front' and c == 10:
            continue  # painted only, behind the end of the title
        x = l+pitch*(c+.06)
        f.rib(x+pitch*w/32, TOP-b*storey+.12, TOP-a*storey-(.36 if not a else .16),
              pitch*w/16, 0, .24, 'rim')
    for i in range(step, cols, step):
        if i not in skip:
            f.rib(l+i*pitch, LIP+.1, TOP-.35, .085, 0, .29, 'blade')


def media(f, a, b, lo, hi, index):
    # Front-lit rectangular hanging frames with shadowed sides and a slender white edge.
    f.face(a, b, lo, hi, .85, 'dark')
    f.face(a+.125, b-.125, lo+.109, hi-.11, .873, 'print'+str(index), glass)
    f.cheek(a, lo, hi, .065, .85, -1)
    f.cheek(b, lo, hi, .065, .85, 1)
    f.flat(a, b, lo, .065, .85, DOWN, 'shade')
    f.flat(a, b, hi, .065, .85, UP, 'trim')
    f.face(a+.05, b-.05, hi-.054, hi, .88, 'base')


def podium():
    # Yonsei-ro podium projecting slightly over the central shop bays.
    f = Wall((14.40, 18.14), (14.48, -18.42))
    w = f.width
    pitch = w/31
    for i in range(2):
        f.bank(i*w/2, (i+1)*w/2, BASE, LIP, 0, 'showcase', 16, 4, 20, 5, 4*i)
    f.flat(0, w, LIP, -1.32, 0, UP, 'joint')
    f.cheek(w, BASE, LIP, -.82, .012, 1, 'flank')
    f.band(-.04, w+.06, LIP-.23, LIP+.03, -.083, .717, 'shade')
    # The 32 front blade positions stay in relief, including the interrupted
    # strips at the edges. Behind the two signs the uprights run through.
    for i in range(32):
        x = i*pitch
        bottom = 5.55 if x < w-7.21 else 4.97
        breaks = [(bottom, LIP-.23)]
        if 5 <= i <= 20:
            breaks = [(bottom, 18.04)]
        elif i in (2, 3, 4, 21, 22, 29, 30, 31):
            breaks = [(bottom, 9.24), (10.54, 15.64), (16.86, LIP-.23)]
        for y, h in breaks:
            f.rib(x, y, h, .167, -.022, .615, 'fin', glass)
            # Only exposed breaks require an end face. The other sections
            # die into the cornice, sign or entrance canopy.
            if y != bottom or x < 4.22:
                start = 0 if y != bottom else .46
                f.flat(x-.0835, x+.0835, y, start, .615, DOWN, 'joint')
            if h in (9.24, 15.64):
                f.flat(x-.0835, x+.0835, h, 0, .615, UP, 'trim')
    media(f, pitch*4.49, pitch*20.55, 9.21, 14.48, 0)
    media(f, pitch*4.49, pitch*20.55, 18.02, 23.93, 1)
    f.face(pitch*4.49, pitch*20.55, 23.94, LIP-.218, .102, 'charcoal')
    for y in (7.51, 16.12, 21.03):
        f.face(pitch*23, pitch*28, y, y+.043, .642, 'ice', glass)
    # Short return turns the blades around the north street corner.
    f = Wall((14.48, -18.42), (9.16, -18.47))
    w = f.width
    for i in range(5):
        u = .42+i*.978
        f.rib(u, BASE+.02, LIP-.246, .13, -.04, .571, 'blade')
        f.flat(u-.065, u+.065, BASE+.02, .029, .571, DOWN, 'joint')
    f.bank(0, w, BASE, LIP-.07, .029, 'showcase', 5, 4, 20, 5)
    f.band(0, w, LIP-.246, LIP+.02, -.021, .64, 'joint')


def north_doors(ring):
    """The non-retail north wall beside the overhang and the diagonal rear service bay."""
    f = Wall(ring[2], ring[3])
    end = 12.27
    f.face(.015, end, .01, 4.7, .068, 'joint')
    f.bank(0, 9*1.348, .217, 3.866, .091, 'showcase', 9, 1, 20, 5)
    for i in range(10):
        u = i*1.348+.045
        if i in (0, 2, 4, 7, 9):
            f.rib(u, .13, 4.35, .089, .07, .202, 'base')
        else:
            f.face(u-.044, u+.044, .13, 4.35, .108, 'base')
    f.band(.004, end, 3.19, 3.32, .089, .176, 'blade')
    f.band(.004, end, 3.968, 4.59, .073, .228, 'shade')
    f.face(.41, 5.64, 4.40, 4.453, .247, 'lamp', glass)
    for pair in (2, 4):
        x = pair*1.348
        for sign in (-1, 1):
            u = x+sign*.168
            f.rib(u, 1.14, 2.16, .033, .095, .231, 'rim')
    # The rear lane falls below the required local y=0 cut. Preserve the shell
    # at grade and fit the dark solid sill and high glazing to that cut instead.
    f = Wall(ring[4], ring[5])
    w = f.width
    f.face(0, w, 0, 1.21, .114, 'sill')
    f.bank(0, w, 1.20, 4.19, .105, 'showcase', 14, 1, 20, 5, 4)
    f.face(0, w, 4.17, BASE, .109, 'shade')


def entry(ring):
    # The procedural shop slots rise to 4.2 m over local grade (+.24 m in the east).
    # The returns sit within a walker's radius, with no added steps or new barriers.
    for idx in (1, 9, 11):
        f = Wall(ring[idx], ring[(idx+1) % len(ring)])
        w = f.width
        # Omit the SE corner post above road 88, which crosses the old shell.
        for i in range(1 if idx == 9 else 0, 4):
            f.rib(.094+i*(w-.188)/3, 0, 4.52, .126, -.017, .137, 'blade')
        f.face(0, w, 4.52, BASE+.15, .137, 'flank')

    f = Wall((14.40, 18.14), (14.48, -18.42))
    w = f.width
    end = w-7.21
    # Narrow red band with a break below the lower poster and a steel soffit.
    for a, b, depth in [(0, 4.22, .46), (4.22, 21.11, 1.78), (21.11, end, .626)]:
        f.face(a, b, 4.68, 5.55, depth, 'red', glass)
        f.flat(a, b, 5.55, .02, depth, UP, 'shade')
        if a != 21.11:
            f.cheek(a, 4.68, 5.55, .46 if a else -.032, depth, -1)
        if b != 4.22:
            f.cheek(b, 4.68 if b == 21.11 else 4.97, 5.55,
                    .626 if b == 21.11 else -.032, depth, 1)
        n = max(1, round((b-a)/4))
        for k in range(n):
            f.flat(a+k*(b-a)/n, a+(k+1)*(b-a)/n, 4.652, -1.1, depth, DOWN, 'eave', glass)
        if a == 4.22:
            f.face(6.6, 11.84, 4.71, 5.514, depth+.022, 'name0', glass)
            f.face(13.47, 18.43, 4.71, 5.514, depth+.022, 'name1', glass)
            f.face(a, b, 4.64, 4.705, depth+.012, 'rim')
    # The compact silver awning is above the north end of the retail row.
    f.flat(end, w-.073, 4.49, -.99, 2.27, DOWN, 'eave', glass)
    f.flat(end, w-.073, 4.97, .003, 2.27, UP, 'trim')
    f.face(end, w-.073, 4.49, 4.97, 2.27, 'base')
    f.face(end+.125, w-.191, 4.51, 4.642, 2.283, 'shade')
    f.face(end+.64, w-.71, 4.521, 4.573, 2.294, 'lamp', glass)
    f.cheek(end, 4.49, 4.97, -.98, 2.27, -1, 'flank')
    f.cheek(w-.073, 4.49, 4.97, -.98, 2.27, 1, 'flank')


def solid(pts, y, h, side, top, batch=steel):
    """Upright prism on the roof. Convex plan, no underside."""
    cx, cz = (sum(p[i] for p in pts)/len(pts) for i in (0, 1))
    for (a, b), (c, d) in zip(pts, pts[1:]+pts[:1]):
        n = (d-b, 0, a-c)
        if n[0]*(a-cx)+n[2]*(b-cz) < 0:
            n = (b-d, 0, c-a)
        batch.panel([(a, y, b), (c, y, d), (c, h, d), (a, h, b)], n, side)
    if top:
        flatcap(pts, h, top)


def flatcap(pts, y, key):
    for i in range(1, len(pts)-1, 2):
        batch_pts = [(x, y, z) for x, z in [pts[0]]+pts[i:i+3]]
        steel.panel(batch_pts, UP, key, UV[:len(batch_pts)])


def rect(x, z, w, d):
    return [(x-w/2, z-d/2), (x+w/2, z-d/2), (x+w/2, z+d/2), (x-w/2, z+d/2)]


def shrub(x, z, r, h, y):
    rings = [[(x+r*k*math.cos(a*1.2566+x), z+r*k*math.sin(a*1.2566+x)) for a in range(5)] for k in (.75, 1)]
    for i in range(5):
        j = (i+1) % 5
        (a, b), (c, d) = rings[0][i], rings[0][j]
        (e, f), (g, k) = rings[1][i], rings[1][j]
        n = ((a+c)/2-x, 0, (b+d)/2-z)
        steel.panel([(a, y, b), (c, y, d), (g, y+h*.5, k), (e, y+h*.5, f)], n, 'hedge')
        steel.panel([(e, y+h*.5, f), (g, y+h*.5, k), (x, y+h, z)], (n[0], 1, n[2]), 'lawn', UV[:3])


def roof(ring):
    ring = [p for i, p in enumerate(ring) if math.dist(p, ring[i-1]) > 1]
    y = ROOF+.12
    inner = offset(ring, -.34)
    for i in range(len(ring)):
        f = Wall(ring[i-1], ring[i])
        f.face(0, f.width, ROOF, ROOF+1.32, .02, 'base')
        g = Wall(inner[i], inner[i-1])
        g.face(0, g.width, ROOF, ROOF+1.32, 0, 'unit')
        strip((ring[i-1], ring[i]), (inner[i-1], inner[i]), ROOF+1.32, 'rim', UP)
        # Glass rail on slim posts above the solid upstand.
        n = max(1, round(f.width/3.2))
        for k in range(n):
            f.rib(f.width*(k+.5)/n, ROOF+1.32, ROOF+1.92, .06, -.2, -.14, 'charcoal')
        f.face(0, f.width, ROOF+1.86, ROOF+1.93, -.13, 'blade')
        g.face(0, g.width, ROOF+1.86, ROOF+1.93, -.2, 'blade')
    # Roof deck, then the lawn inside its raised planted border.
    flatcap([(-19.7, -5.4), (13.0, -5.4), (13.0, 10.9), (-19.7, 10.9)], y, 'deck')
    flatcap([(-14.0, 10.9), (13.0, 10.9), (13.0, 17.4), (-14.0, 17.4)], y, 'deck')
    lawn = [(-6.1, -17.3), (12.7, -17.3), (12.7, -5.4), (-19.4, -5.4)]
    solid(lawn, ROOF, ROOF+.55, 'base', 'hedge')
    flatcap([(-5.0, -15.7), (11.0, -15.7), (11.0, -6.9), (-15.2, -6.9)], ROOF+.62, 'lawn')
    for i in range(9):
        shrub(-3.4+i*1.95, -16.6, .75+.15*(i % 3), 1.5+.35*(i*2 % 3), ROOF+.5)
    for i in range(7):
        shrub(-7.4-i*1.75, -15.3+i*1.5, .8+.12*(i % 3), 1.5+.4*(i % 2), ROOF+.5)
    # Lift house over the block in the shared city mesh.
    solid(rect(0, .1, 8.3, 8.3), ROOF, ROOF+4.0, 'unit', 'deck')
    solid(rect(0, .1, 8.9, 8.9), ROOF+3.75, ROOF+4.15, 'trim', 'base')
    for q, a in [((4.15, 4.25), (4.15, -4.05)), ((-4.15, 4.25), (4.15, 4.25)),
                 ((-4.15, -4.05), (-4.15, 4.25)), ((4.15, -4.05), (-4.15, -4.05))]:
        f = Wall(q, a)
        f.face(.7, 4.6, ROOF+.9, ROOF+3.3, .05, 'screen')
        f.face(5.6, 6.7, ROOF+.1, ROOF+2.3, .05, 'charcoal')
        f.face(5.5, 6.8, ROOF+2.3, ROOF+2.45, .3, 'trim')
        f.flat(5.5, 6.8, ROOF+2.45, 0, .3, UP, 'rim')
    # South plant yard, two ranks of cooling units behind a louvred screen.
    for i in range(6):
        x, z = -11.6+i*4.3, 14.6
        h = 2.3+.35*(i % 2)
        solid(rect(x, z, 3.3, 3.2), ROOF+.3, ROOF+h, 'screen', 'unit')
        ring8 = [(x+1.15*math.cos(a*math.pi/4), z+1.15*math.sin(a*math.pi/4)) for a in range(8)]
        solid(ring8, ROOF+h, ROOF+h+.4, 'rim', 'dark')
    for i in range(4):
        solid(rect(-16.6, -2.6+i*3.2, 4.0, 2.2), ROOF+.2, ROOF+1.9, 'unit', 'rim')
        solid(rect(9.2, -2.6+i*3.2, 3.2, 2.3), ROOF+.2, ROOF+1.7+.3*(i % 2), 'unit', 'rim')
    for z in (12.0, 11.3):
        solid(rect(-.4, z, 25.5, .45), ROOF+.5, ROOF+.95, 'rim', 'unit')
    solid(rect(-11.7, 4.4, .5, 13.4), ROOF+.5, ROOF+1.0, 'rim', 'unit')


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ring = footprint()
    maps_pair = maps()
    tower()
    north_doors(ring)
    entry(ring)
    podium()
    roof(ring)
    out.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=out.parent) as folder:
        images = []
        for im, name in zip(maps_pair, ('Yonsei cladding', 'Yonsei lighting')):
            path = Path(folder)/(name+'.png')
            im.save(path, optimize=True)
            images.append(bpy.data.images.load(str(path)))
            print(name, path.stat().st_size)
        for batch in (steel, glass):
            batch.finish(images)
            print(batch.label, sum(len(p)-2 for p in batch.polygons))
        # Keep the opaque cladding first whichever way this Blender sorts its objects.
        for i, batch in enumerate((steel, glass)):
            bpy.data.objects[batch.label].name = str(i)+'_'+batch.label
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
                                  export_animations=False, export_cameras=False, export_lights=False)


if __name__ == '__main__':
    build(Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'raw.glb'))
