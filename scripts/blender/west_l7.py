"""L7 Hongdae, 141 Yanghwa-ro, Seoul. Inline facade for the live chunk.

Blender 4.3, Pillow, Node. From the repository root, run
  nice -n 12 blender -b -t 1 --python-exit-code 1 -P scripts/blender/west_l7.py -- raw.glb
The same folder receives l7-hongdae.glb, packed with normalized unsigned short
UVs. Positions and normals stay in float metres for tests/hongdae-station.mjs,
which reads an uncompressed GLB using NodeIO without compression extensions.

Reference images for proportions and colours only, viewed December 2026.
  https://l7-hongdae.seoulhotelspage.com/en/
  https://www.seoulhotelspage.com/p/1imhuzm2afjaa.webp
    Daylight panorama across Yanghwa-ro. The SE facade is twelve bays wide.
    SW flank, staggered bevels and tall transfer level, glazed retail box and
    projecting frame left of centre. Photo date unspecified.
  https://l7-hongdae.seoulhotelspage.com/p/3k1p2jua8gglj.webp
    Evening view across the junction. Thirteen tiers of scattered room lights,
    short white strips on the roof colonnade, cool windows and a warm entrance.
    The display in the photo mentions April 2018. Capture date unconfirmed.
  https://www.hotelscombined.com/Hotel/L7_Hongdae.htm
    Address, upper terrace opening and comparatively deep roof piers, undated.
No photos or corporate marks are included. The generic Korean hotel lettering
is original. Entrance use, module depths, lights, all hidden sides and heights
are estimates (approxDims and approxFacade). The shared 80 m OSM / V-World
block in public/chunks/c_-10_2.bin retains its entrances, signs and collision.
The podium ledge suggests the real setback within that solid shell.

Esri World Imagery (for the eye only) shows the roof: an open frame of white
beams round the street side and the SW end, a walled plant court behind it and
slabs that step sideways from floor to floor on the SW end. Bay piers taper to
a narrow nose and swap between wide and narrow on each storey. Frame heights,
plant and louvre spacing are estimates. The chunk keeps the roof collision.

Meter conventions follow scripts/blender/block_meritz.py (MIT). Ground, roof
and band limits follow scripts/gen-hongdae-station.mjs and the station tests.
"""
import json
from math import hypot
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw


W, H = 512, 736
ROOMS = 21.
PITCH = 3.4
BAND = .32
LOUNGE_SILL = .87
TOP = 77.64
DECK = 15.36
LOUNGE = ROOMS + 13*PITCH
PANEL = 'L7_Hongdae_fins'
GLOW = 'L7_Hongdae_glow'
UV = {}


def footprint():
    """Use actual quantized positions from the same building as the loader."""
    script = """
    import {readFileSync} from 'node:fs';
    import {decodeChunk} from './src/chunk-decode.js';
    const c=decodeChunk(readFileSync('public/chunks/c_-10_2.bin'));
    const b=c.buildings.filter(q=>q.h===80 && q.pts.length===20);
    if(b.length!==1) throw Error('L7 shell changed');
    console.log(JSON.stringify([...b[0].pts]));
    """
    pts = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script]))
    x, z = sum(pts[::2])/10, sum(pts[1::2])/10
    p = [(a-x, b-z) for a, b in zip(pts[::2], pts[1::2])]
    # The long Yanghwa-ro edge goes NE to SW. Keep the small jog at the SW end.
    assert p[4][0] > 34 and p[5][1] > 23 and p[3][1] < -30
    return p


def atlas():
    """Each pair of images shares UVs. All colours are sRGB."""
    day, night = Image.new('RGB', (W, H), '#27313f'), Image.new('RGB', (W, H))
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)

    def rect(x, y, w, h, color, light=None):
        p = (x, y, x+w-1, y+h-1)
        d.rectangle(p, '#'+color)
        if light:
            n.rectangle(p, '#'+light)

    def box(x, y, w, h, color):
        n.rectangle((x, y, x+w-1, y+h-1), '#'+color)

    def poly(pts, color):
        d.polygon(pts, '#'+color)

    # A room is one 40 x 28 cell. The light and dark metal returns reverse
    # handedness at the next floor, with uninterrupted glass at the SW corner.
    occupied = ['010100001010', '001001010001', '010010110010', '010010101100',
                '001001010010', '001100101100', '010010010101', '101000110010',
                '010100001001', '011010100010', '000101011001', '101001001010',
                '010100100100']
    for j, row in enumerate(occupied):
        y = 4 + j*28
        UV['row'+str(j)] = (8, y+2, 488, y+26)
        for i, light in enumerate(row):
            x, hand = 8+i*40, (i+j) % 2
            # Deep champagne metal cheek, glazed jamb, suspended upper rail.
            rect(x, y, 40, 28, '343e49')
            rect(x, y, 40, 1, '1f2937')
            rect(x, y+1, 40, 1, 'e0e2df')
            rect(x, y+26, 40, 1, 'dbe1e1')
            rect(x, y+27, 40, 1, 'a3afba')
            rect(x, y+2, 40, 24, '596878')
            rect(x+1, y+2, 38, 24, 'cdd5df')
            left, right = x+4+5*hand, x+31+5*hand
            if i == 0:
                left = x+1
            poly([(x+1, y+2), (left, y+6), (left, y+22), (x+1, y+25)], 'e2e7e8')
            poly([(x+38, y+2), (right, y+6), (right, y+22), (x+38, y+25)], '747f90')
            poly([(x+1, y+2), (x+38, y+2), (right, y+6), (left, y+6)], '455261')
            poly([(x+1, y+25), (x+38, y+25), (right, y+22), (left, y+22)], 'f3f5f6')
            a, b = left+1, right-1
            width = b-a
            rect(left, y+4, width+2, 20, '303944')
            tint = ('65839b', '7792a8', '8fa7ba', '526981')[(j + 3*i + i*j) % 4]
            if j >= 10:
                tint = ('354657', '4a5c6d', '586877')[(i+2*j) % 3]
            rect(a, y+5, width, 18, tint)
            rect(a, y+5, width, 2, '465666')
            rect(a, y+7, width, 2, '627d95')
            rect(a+1, y+7, 2, 16, '95a8b8')
            if (j + i*7) % 3 == 2:
                rect(b-6, y+8, 5, 14, 'a1a9a7')
                rect(b-5, y+9, 1, 13, '737f88')
            if (i+3*j) % 5 < 2:
                rect(a+5, y+7, width-8, 4+(i % 4), '8796a3')
            if j == 11 or (i > 7 and j >= 8):
                # Reflections of the darker podium across the street.
                rect(a+2, y+16, width-3, 2, '364957')
                rect(a+5, y+12, width-6, 2, '465769')
            # A lit room includes a warm desk or bedside light, curtains
            # and a thin cold reflection on one edge. Other panes stay dark.
            if light == '1':
                warm = (2*i+j) % 5 != 0
                tall = (2*j+i) % 3
                box(a, y+5, width, 18, '957958' if warm else '626b7e')
                shade = (i*5+j*7+i*j) % 4
                fill = ('e6cca1', '907459', 'c4a375', '786449')[shade] if warm else '98a6b1'
                box(a+2, y+6, width-5, 14, fill)
                box(a+2, y+6, width-5, 1, 'fff1c6' if warm else 'e1f7ff')
                box(a, y+6, 4+3*tall, 17, '393132')
                for k in range(1+tall):
                    box(a+1+3*k, y+6, 1, 13, '786449')
                box(a+3+3*tall, y+6, 1, 14, 'c29e73')
                if not tall or shade == 3:
                    box(b-7, y+6, 7, 17, '584735')
                    box(b-6, y+6, 1, 13, '927351')
                box(a+1, y+19, width-2, 4, '463832')
                if shade != 1:
                    box(b-11, y+13+tall, 4, 3, 'fff1c6')
                    box(b-10, y+16+tall, 1, 4, 'ab8d63')
                if (j+i) % 2:
                    box(a+3, y+17, width//2, 2, '7d694f')
            if i == 0:
                rect(x+1, y+2, 3, 24, '73889d')
            for k in (a+5, b-5):
                rect(k, y+5, 1, 18, '38495d', '131921')
            rect(a, y+20, width, 1, '465769', '323947')

    # Crown. Top openings over a taller glass lounge. The white vertical
    # night strips are geometry, with this texture directly behind them.
    for i in range(12):
        x = 8 + i*40
        rect(x, 376, 40, 88, '34424e')
        rect(x+1, 376, 38, 88, 'c8cdd1')
        rect(x+5, 380, 31, 31, '19212e', '2a233b')
        rect(x+5, 381, 31, 2, '525969', 'a56663')
        rect(x+5, 398, 31, 13, '3d5061', '35344a')
        rect(x+5, 398, 31, 1, '8f9da4', '463553')
        rect(x+5, 413, 31, 51, '546a80', '111b28')
        rect(x+6, 429, 30, 17, '657b91')
        for j in (424, 445):
            rect(x+4, j, 33, 2, '293849')
        if i % 3 != 2:
            box(x+9, 421, 24, 1, 'a89879')
        rect(x+9, 414, 1, 50, '354858')
        rect(x+31, 414, 1, 50, '354858')

    # The high transitional storey has pairs of mullions. Four bays at the
    # right retain a lower tier of room-sized punched openings.
    for i in range(12):
        x = 8+i*40
        rect(x, 472, 40, 44, 'a8b8c4')
        rect(x+3, 472, 34, 44, '263848', '10161d')
        rect(x+4, 472, 32, 17, '3a4e5b')
        rect(x+6, 493, 29, 22, '435b69')
        if i >= 8:
            rect(x, 492, 40, 5, 'd6dee1')
            rect(x, 497, 40, 1, '242d37')
            if i in (9, 11):
                box(x+6, 475, 27, 15, '98794d')
                box(x+6, 475, 27, 1, 'fff1c6')
        for u in (8, 20, 31):
            rect(x+u, 472, 1, 44, '172432', '0b1019')

    # Two glazed shopping levels. Let the furniture span several panes,
    # then draw mullions across the counter, blinds and lamps.
    rect(5, 525, 487, 124, '293139')
    rect(5, 530, 487, 15, 'c5cfd2')
    rect(5, 531, 487, 1, 'e3e6e7')
    for y, units in ((546, (0, 1, 0, 2, 2, 3)), (593, (3, 3, 1, 2, 1, 0))):
        for i, style in enumerate(units):
            x = 8 + 80*i
            rect(x, y, 80, 42, ('394452','293b4c','445263','ccd2cf')[style],
                 ('574636','20212a','72503b','937e64')[style])
            rect(x, y, 80, 5, '242c34', '2f2423')
            rect(x, y+36, 80, 6, '4d5963', '31282a')
            if style == 0:
                # Suspended lights over low tables.
                for u in (10, 34, 58):
                    rect(x+u+1, y+1, 1, 10, '171e26', '160f0c')
                    rect(x+u-2, y+11, 7, 3, 'd7c9ad', 'ffe4ad')
                    rect(x+u-3, y+14, 9, 1, 'e5d9c6', 'fff5db')
                    rect(x+u-6, y+27, 15, 2, '88786c', '2c1e17')
                    rect(x+u+1, y+28, 2, 8, '22282d', '231b14')
                    for v in (-8, 10):
                        rect(x+u+v, y+24, 2, 13, '25292e', '251c15')
                        rect(x+u+v-1, y+30, 4, 2, '5c5046', '38291a')
            elif style == 1:
                # Reflection over a dark service bay.
                for u in range(0, 80, 8):
                    rect(x+u, y+6, 4, 30, '4e606a', '201e20')
                rect(x+16, y+5, 51, 1, '97a4a8', 'af9a7a')
                rect(x+31, y+7, 2, 28, '657480', '625549')
            elif style == 2:
                # Illuminated shelves and a long timber counter.
                for v in (9, 15, 21):
                    rect(x+9, y+v, 61, 1, 'aa9679', 'efd2a3')
                    rect(x+9, y+v+1, 61, 1, '363633', '403126')
                    for u in range(11+v % 3, 69, 5):
                        if (u+v) % 4:
                            rect(x+u, y+v-3, 2, 3, '7b8180', '5a4330')
                rect(x+3, y+25, 70, 2, 'c5b698', 'edcf93')
                rect(x+3, y+27, 70, 10, '796858', '443429')
                for u in range(7, 73, 4):
                    rect(x+u, y+28, 1, 8, '5b4943', '291c17')
            else:
                for u in (2, 35, 62):
                    rect(x+u, y+8, 14, 28, 'b3c0c4', '796c5b')
                    rect(x+u, y+8, 2, 28, '9ca7a8', '685641')
                rect(x+2, y+3, 77, 2, 'dedcd4', 'f9e4c3')
                rect(x+17, y+12, 38, 18, '6e7a80', '423a33')
                rect(x+20, y+14, 32, 14, 'bbc2bf', '968067')
            for u in (3, 73):
                rect(x+u, y+7, 2, 31, '717f87', '3d3934')
    rect(5, 588, 487, 5, 'abb7c0', '15171c')
    rect(5, 590, 487, 2, 'dbe2e3', '252020')
    rect(5, 640, 487, 6, '69727a')
    for y in (554, 581, 603, 628):
        rect(5, y, 487, 1, '67737d', '211e1e')
    for i in range(25):
        x = 8+i*20
        rect(x, 528, 1, 118, '252e36', '13171c')
        rect(x+1, 528, 1, 118, '78868d', '23221f')
    UV['shops'] = (8, 528, 488, 646)

    for i, (name, hue, brightness) in enumerate((
            ('light', 'e5e6e4', None), ('alloy', 'b8c1c4', None),
            ('shade', '626e7c', None), ('dark', '24313f', None),
            ('silver', 'dce1df', 'fff9ef'), ('sky', 'abb6c7', 'f5dbbf'),
            ('warm', 'ece2c6', 'ffe4b2'), ('bronze', '86674d', None),
            ('trim', '34393f', None), ('pier', 'e5dfd4', None),
            ('flank', '87949f', None), ('undercut', '434951', None))):
        x = 8+i*40
        rect(x, 652, 40, 26, hue, brightness)
        UV[name] = (x+14, 661, x+26, 668)
    UV['fascia'] = (8, 686, 200, 712)
    UV['down'] = (210, 686, 399, 728)
    rect(6, 684, 196, 30, '343236', '1a1514')
    rect(7, 685, 194, 2, 'ab9070', 'c8ac7d')
    rect(7, 711, 194, 2, '91775f', '796148')
    # Generic hotel wayfinding. Original monoline Korean type, no brand.
    def stroke(x, y, w, h):
        rect(83+x, 688+y, w, h, 'ede3c4', 'fff0cf')
        # The two gold characters sit in adjacent lounge bays on the
        # street face only. Roof and shop signage are separate game data.
        u = 58+x if x < 20 else 76+x
        rect(u+1, 418+y, w, h, '283038', '1a1513')
        rect(u, 417+y, w, h, 'ffd764', 'ffcf60')
    stroke(7, 0, 6, 2)
    stroke(2, 3, 16, 2)
    for layer, color in ((d, '#ede3c4'), (n, '#fff0cf')):
        layer.ellipse((87, 694, 99, 701), outline=color, width=2)
        layer.ellipse((63, 424, 75, 431), outline='#232a2e', width=2)
        layer.ellipse((62, 423, 74, 430), outline='#ffd764', width=2)
    stroke(9, 15, 2, 4)
    stroke(0, 19, 20, 2)
    stroke(24, 1, 2, 10)
    for y in (1, 5, 9):
        stroke(24, y, 8, 2)
    stroke(34, 0, 2, 12)
    stroke(38, 0, 2, 12)
    stroke(32, 5, 3, 2)
    for y in (13, 16, 20):
        stroke(26, y, 14, 2)
    stroke(38, 13, 2, 4)
    stroke(26, 16, 2, 5)
    rect(206, 682, 196, 50, '423c37', '130d0b')
    for x in range(209, 401, 6):
        rect(x, 685, 2, 45, '725b47')
    for x in (230, 280, 330, 380):
        for y in (695, 718):
            rect(x, y, 4, 3, 'fff3d9', 'fff0cf')
    return day.quantize(colors=64), night.quantize(colors=32)


class Batch:
    """One texture pair per UV set, one draw per material."""
    def __init__(self, name):
        self.name = name
        self.coords, self.faces, self.uv = [], [], []

    def quad(self, points, tile, normal):
        a, b, c, _ = map(Vector, points)
        n = (b-a).cross(c-a)
        assert abs(n.dot(normal)) > 1e-6
        first = len(self.coords)
        order = list(range(first, first+4))
        self.faces.append(order if n.dot(normal) > 0 else order[::-1])
        self.coords.extend((x, -z, y) for x, y, z in points)
        x, y, right, bottom = UV[tile] if isinstance(tile, str) else tile
        self.uv.extend(((u+.5)/W, 1-(v+.5)/H) for u, v in
                       ((x, bottom-1), (right-1, bottom-1), (right-1, y), (x, y)))

    def emit(self, material_maps):
        m = bpy.data.meshes.new(self.name)
        m.from_pydata(self.coords, [], self.faces)
        m.update()
        assert not m.validate()
        uv = m.uv_layers.new()
        for loop in m.loops:
            uv.data[loop.index].uv = self.uv[loop.vertex_index]
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = mat.use_backface_culling = True
        nt = mat.node_tree
        p = nt.nodes['Principled BSDF']
        p.inputs['Roughness'].default_value = .34 if self.name == GLOW else .54
        p.inputs['Metallic'].default_value = .25 if self.name == GLOW else .18
        for key, img in zip(('Base Color', 'Emission Color'), material_maps):
            tex = nt.nodes.new('ShaderNodeTexImage')
            tex.image = img
            nt.links.new(tex.outputs['Color'], p.inputs[key])
        if self.name == GLOW:
            p.inputs['Emission Strength'].default_value = 1.
        m.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, m))


def tapered(f, count, first=0):
    """Solid splayed piers over the painted cheeks, wide then narrow by floor."""
    w = f.w
    for j in range(13):
        low, high = ROOMS+(12-j)*PITCH+BAND, ROOMS+(13-j)*PITCH
        for k in range(count+1):
            wide = (first+k-1+j) % 2 == 0
            half = (9 if wide else 4)/40*w/count
            u = w*k/count
            a, b = max(-.07, u-half), min(w+.13, u+half)
            nose = .09 if wide else .13
            l, r = max(a, u-nose), min(b, u+nose)
            f.face(l, r, low, high, .46, 'light')
            for p, q, d, e, tile in ((a, l, .165, .46, 'silver'), (r, b, .46, .165, 'shade')):
                if q-p > .02:
                    n = f.n + f.u*(-1 if d < e else 1)*.5
                    f.wall.quad([f.pt(p, low, d), f.pt(q, low, e), f.pt(q, high, e), f.pt(p, high, d)],
                                tile, n)


def ledges(f, count):
    """Plain rear and side walls: thin floor edges and continuous slim piers."""
    w = f.w
    for j in range(14):
        y, h = ROOMS+j*PITCH, BAND if j < 13 else LOUNGE_SILL
        f.face(-.07, w+.13, y, y+h, .3, 'alloy')
        f.horizontal(-.07, w+.13, y, .15, .3, 'undercut', -1)
        f.horizontal(-.07, w+.13, y+h, .15, .3, 'light')
    for k in range(count+1):
        u = min(w-.12, max(.12, w*k/count))
        f.blade(u-.12, u+.12, ROOMS, TOP-.38, .16, .27, 'alloy')
        if k < count:
            # The short lamps under the roof line, visible from above.
            for t in (.3, .7):
                v = w*(k+t)/count
                f.face(v-.07, v+.07, TOP-1.9, TOP-.5, .27, 'silver', True)


def solid(f, a, b, y0, y1, d0, d1, tile, top=None):
    """Closed box in wall coordinates, no underside. d0 < d1."""
    f.blade(a, b, y0, y1, d0, d1, tile)
    f.wall.quad([f.pt(u, y, d0) for u, y in ((a, y0), (b, y0), (b, y1), (a, y1))], tile, -f.n)
    f.horizontal(a, b, y1, d0, d1, top or tile)


def beam(f, a, b, y0, y1, d0, d1):
    solid(f, a, b, y0, y1, d0, d1, 'light')
    f.horizontal(a, b, y0, d0, d1, 'shade', -1)


def roofscape(f, end):
    """Open white frame along Yanghwa-ro and the SW end round a plant court."""
    w, low, high = f.w, 82.5, 83.05
    # f runs SW to NE along the street, end runs from the back to the street.
    beam(f, -.1, w+.1, low, high, -.55, .2)
    beam(end, -.1, end.w-.6, low, high, -.55, .2)
    for g, n in ((f, 12), (end, 6)):
        for k in range(n+(g is f)):
            u = .3+k*(g.w-.6)/n
            g.blade(u-.16, u+.16, 80., low, -.4, -.05, 'light')
            g.wall.quad([g.pt(v, y, -.4) for v, y in ((u-.16, 80.), (u+.16, 80.), (u+.16, low), (u-.16, low))],
                        'shade', -g.n)
    # Court walls, open to the sky. The stock 3 m plant box stands inside.
    a, b, back, front, top = 6.6, 37., -23.4, -6.4, 83.6
    for k in range(1, 13):
        u = k*(w-.6)/12+.3
        if u < b:
            beam(f, u-.13, u+.13, low+.1, high, front, -.5)
    for k in range(1, 6):
        d = front-(k-.5)*(front-back)/5
        beam(f, .2, a, low+.1, high, d-.13, d+.13)
    for l, r, d0, d1 in ((a, b, front-.35, front), (a, b, back, back+.35),
                         (a, a+.35, back+.35, front-.35), (b-.35, b, back+.35, front-.35)):
        solid(f, l, r, 80., top, d0, d1, 'alloy', 'light')
    for k in range(5):
        y = 80.55+k*.55
        f.face(a+.3, b-.3, y, y+.3, front+.06, 'flank')
        f.wall.quad([f.pt(u, h, back-.06) for u, h in ((a+.3, y), (b-.3, y), (b-.3, y+.3), (a+.3, y+.3))],
                    'flank', -f.n)
    for u in (28.4, 33.2):
        solid(f, u-1.7, u+1.7, 80., 82.6, -20., -11.4, 'flank', 'silver')
        for d in (-17.8, -13.6):
            solid(f, u-1.15, u+1.15, 82.6, 83., d-1.15, d+1.15, 'trim', 'dark')
    for d in (-19., -10.):
        beam(f, a+.35, b-.35, 83.15, 83.5, d-.12, d+.12)
    # Lift overrun beside the court, low planting along the terrace.
    solid(f, 41., 47., 80., 80.5, -5.4, -3.2, 'pier', 'shade')
    solid(f, 41., 47., 80., 80.5, -12., -9.8, 'pier', 'shade')


class Elevation:
    """u increases rightward to a viewer in the street, d is wall standoff."""
    def __init__(self, a, b, wall, light):
        self.x, self.z = a
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.w = hypot(dx, dz)
        self.u = Vector((dx/self.w, 0, dz/self.w))
        self.n = Vector((-dz/self.w, 0, dx/self.w))
        self.wall, self.light = wall, light

    def pt(self, u, y, d):
        return Vector((self.x, y, self.z)) + self.u*u + self.n*d

    def face(self, a, b, low, high, d, tile, glow=False):
        assert b > a and high > low
        mesh = self.light if glow else self.wall
        mesh.quad([self.pt(u, y, d) for u, y in
                   ((a, low), (b, low), (b, high), (a, high))], tile, self.n)

    def horizontal(self, a, b, y, d0, d1, tile, up=1, glow=False):
        mesh = self.light if glow else self.wall
        mesh.quad([self.pt(u, y, d) for u, d in
                   ((a, d1), (b, d1), (b, d0), (a, d0))], tile, Vector((0, up, 0)))

    def jamb(self, u, y0, y1, d0, d1, sign, tile='shade'):
        self.wall.quad([self.pt(u, y, d) for d, y in
                        ((d0, y0), (d1, y0), (d1, y1), (d0, y1))], tile, self.u*sign)

    def blade(self, a, b, y0, y1, d0, d1, tint='alloy'):
        self.face(a, b, y0, y1, d1, tint)
        self.jamb(a, y0, y1, d0, d1, -1)
        self.jamb(b, y0, y1, d0, d1, 1, 'flank')


def street(f):
    """Yanghwa-ro. Thirteen occupied strips alternate with real projecting sills."""
    w = f.w
    f.face(-.05, w+.10, ROOMS, LOUNGE+BAND, .063, 'dark')
    for i in range(14):
        y = ROOMS + i*PITCH
        sill = BAND if i < 13 else LOUNGE_SILL
        f.face(-.1, w+.17, y, y+sill, .48, 'alloy')
        f.horizontal(-.1, w+.17, y, .06, .48, 'undercut', -1)
        f.horizontal(-.1, w+.17, y+sill, .06, .48, 'light')
        if i < 13:
            f.face(-.07, w+.13, y+BAND+.012, y+PITCH-.012, .16, 'row'+str(12-i), True)

    tapered(f, 12)
    f.face(-.1, w+.12, DECK, ROOMS, .16, (8, 472, 488, 516), True)
    for i in range(0, 13):
        u = min(w-.31, max(.31, w*i/12))
        f.blade(u-.31, u+.31, DECK, ROOMS, .16, .46, 'light')
    # The lower edge of the shared retail shell is 0.84 m above local zero
    # at the midpoint. The shop texture is 4.2 m tall here. Leave it exposed.
    f.face(-.11, w+.17, 5.12, DECK, .166, 'shops', True)
    for a in (0., w-.51):
        f.blade(a, a+.51, 0., 5.14, .0, .32, 'pier')
    for i in range(1, 12):
        u = w*i/12
        f.blade(u-.06, u+.06, 5.11, DECK-.45, .166, .36, 'trim')
    # A real slab edge between the two shopping levels.
    f.face(-.11, w+.17, 10.03, 10.42, .3, 'alloy')
    f.horizontal(-.11, w+.17, 10.42, .166, .3, 'light')
    f.horizontal(-.11, w+.17, 10.03, .166, .3, 'shade', -1)
    f.face(-.11, w+.17, 5.08, 5.26, .31, 'shade')
    f.face(-.13, w+.19, DECK-.45, DECK, .55, 'light')
    f.horizontal(-.13, w+.19, DECK-.45, .15, .55, 'shade', -1)
    f.horizontal(-.13, w+.19, DECK, .15, .55, 'flank')

    # The street photo shows a broad framed slot left of the tower axis.
    # A thin bronze canopy returns to the wall, above the stock doors.
    a, b = .388*w, .509*w
    f.face(a, b, 5.25, 6.34, .41, 'trim')
    for x in (a, b-.22):
        f.blade(x, x+.22, 4.68, 6.24, .08, .77, 'bronze')
        f.face(x+.05, x+.17, 4.71, 6.21, .79, 'warm', True)
    f.face(a-.08, b+.08, 5.77, 6.52, 1.86, 'fascia', True)
    f.horizontal(a-.08, b+.08, 5.77, .165, 1.86, 'down', -1, True)
    f.horizontal(a-.08, b+.08, 6.52, .165, 1.86, 'trim')
    f.jamb(a-.08, 5.77, 6.52, .16, 1.86, -1, 'bronze')
    f.jamb(b+.08, 5.77, 6.52, .16, 1.86, 1, 'bronze')
    for u in (a+.34, b-.34):
        # Tension straps from the projecting lip back to the glazed retail wall.
        pts = [f.pt(u+t, y, d) for t, y, d in
               ((-.048, 6.51, 1.72), (.048, 6.51, 1.72), (.048, 7.92, .17), (-.048, 7.92, .17))]
        for sign in (-1, 1):
            f.wall.quad(pts, 'bronze', f.n*sign)
    crown(f, 12)


def crown(f, count):
    """Deep upper colonnade with separate short lamps. The roof stays exposed."""
    w = f.w
    f.face(-.07, w+.15, LOUNGE+LOUNGE_SILL, TOP, .16, (488-40*count, 376, 488, 464), True)
    f.face(-.1, w+.15, TOP-.3, TOP, .46, 'alloy')
    f.face(0., w, TOP-.55, TOP-.33, .38, 'sky', True)
    f.horizontal(-.1, w+.15, TOP-.3, .12, .46, 'dark', -1)
    for i in range(count + 1):
        u = .32 + i*(w-.64)/count
        f.face(u-.284, u+.284, TOP-4.88, TOP-.28, .455, 'light')
        f.face(u-.144, u+.144, TOP-4.67, TOP-.48, .52, 'silver', True)
        f.jamb(u-.284, TOP-4.88, TOP-.28, .16, .455, -1, 'shade')
        f.jamb(u+.284, TOP-4.88, TOP-.28, .16, .455, 1, 'flank')
    # Slim glazing posts down to the lounge sill, two in every bay.
    for i in range(count):
        for t in (.235, .785):
            u = w*(i+t)/count
            f.face(u-.04, u+.04, LOUNGE+LOUNGE_SILL, TOP-.55, .24, 'trim')
    # Coping over the plain parapet that the chunk leaves below its roof.
    f.face(-.1, w+.15, TOP, 80.12, .2, 'light')
    f.horizontal(-.1, w+.15, 80.12, -.3, .2, 'silver')


def side(f, i):
    """Side elevations meet the actual jogs in the footprint at each corner."""
    w = f.w
    if i == 6:
        # Narrow glazed SW corner return between the two longer walls.
        f.face(-.085, w+.13, 5.08, DECK, .16, (8, 528, 24, 646))
        f.face(-.085, w+.13, DECK, ROOMS, .16, (8, 472, 24, 516))
        f.face(-.085, w+.13, ROOMS, LOUNGE+BAND, .16, (8, 4, 24, 368))
        f.face(-.085, w+.13, LOUNGE+BAND, TOP, .16, (8, 376, 24, 464))
        return
    if w < 3:
        # Includes the two returns to the SE face. Do not wrap room lights
        # around these thin edges or duplicate the live shop doors.
        f.face(-.1, w+.14, 5.08, TOP, .16, 'flank' if i % 2 else 'alloy')
        return
    count = max(1, round(w / 4.3))
    # The two NW elevations carry generated rails on the second floor.
    # Keep their glass inside the 30 mm offset of those rails.
    depth = .014 if i in (0, 2) else .16
    start = {7: 4.9, 3: 4.75}.get(i, 4.7)
    f.face(-.07, w+.13, start, DECK, depth, (8, 528, 8+40*count, 646), True)
    f.face(-.1, w+.14, DECK, ROOMS, .16, (8, 472, 8+40*count, 516), True)
    if i == 7:
        f.blade(w-.58, w, 0., start+.01, 0., .31, 'pier')
        f.blade(.05, .58, .07, start+.01, 0., .31, 'pier')
        f.face(-.08, w+.15, DECK-.45, DECK, .41, 'light')
        f.horizontal(-.08, w+.15, DECK-.45, .13, .41, 'shade', -1)
        for k in range(1, count):
            u = w*k/count
            f.face(u-.05, u+.05, start, DECK-.45, .27, 'trim')
    first = (12-count if i in (7, 0) else 2)
    f.face(-.06, w+.14, ROOMS, LOUNGE+BAND, .16,
           (8+40*first, 4, 8+40*(first+count), 368), True)
    if i == 7:
        for k in range(14):
            y = ROOMS+k*PITCH
            f.face(-.08, w+.14, y, y+(BAND if k < 13 else LOUNGE_SILL), .43, 'flank')
            f.horizontal(-.08, w+.14, y, .15, .43, 'undercut', -1)
        tapered(f, count, 12-count)
        crown(f, count)
    else:
        ledges(f, count)
        f.face(-.07, w+.13, TOP, 80.12, .2, 'alloy')
        f.horizontal(-.07, w+.13, 80.12, -.3, .2, 'silver')
        f.face(-.07, w+.13, LOUNGE+BAND, TOP, .16, (488-40*count, 376, 488, 464), True)
        f.face(-.07, w+.13, TOP-.38, TOP, .26, 'shade')
        if i == 3:
            for k in range(count):
                u = (k+.37)*w/count
                f.face(u-.10, u+.1, TOP-4.6, TOP-.58, .25, 'sky', True)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    points = footprint()
    wall, panes = Batch(PANEL), Batch(GLOW)
    with tempfile.TemporaryDirectory(dir=out.parent) as folder:
        textures = []
        for img, key in zip(atlas(), ('Folded_frame', 'Rooms_at_night')):
            path = Path(folder)/(key+'.png')
            img.save(path, optimize=True)
            print(key, path.stat().st_size, 'bytes')
            data = bpy.data.images.load(str(path))
            data.pack()
            textures.append(data)
        for i, end in enumerate(points):
            f = Elevation(points[(i+1) % len(points)], end, wall, panes)
            if i == 4:
                street(f)
            else:
                side(f, i)
            if i == 7:
                end_wall = f
        roofscape(Elevation(points[5], points[4], wall, panes), end_wall)
        total = sum(len(b.faces)*2 for b in (wall, panes))
        print('L7 Hongdae', total, 'triangles')
        assert total <= 4486
        wall.emit(textures[:1])
        panes.emit(textures)
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
                                  export_normals=True, export_texcoords=True, export_materials='EXPORT',
                                  export_animations=False, export_cameras=False, export_lights=False)
    return total


def pack(src, dest):
    """Use glTF's native normalized UV representation, no decoder needed."""
    script = """
    import {NodeIO, VertexLayout} from '@gltf-transform/core';
    const io=new NodeIO().setVertexLayout(VertexLayout.SEPARATE);
    const doc=await io.read(process.argv[1]);
    for(const mesh of doc.getRoot().listMeshes()){
      for(const p of mesh.listPrimitives()){
        const uv=p.getAttribute('TEXCOORD_0'), v=uv.getArray();
        if(v.some(t=>t<0||t>1)) throw Error('UV outside atlas');
        uv.setArray(Uint16Array.from(v,t=>Math.round(t*65535))).setNormalized(true);
      }
    }
    await io.write(process.argv[2],doc);
    const root=(await io.read(process.argv[2])).getRoot();
    if(root.listMeshes().length!==2 || root.listTextures().length!==2) throw Error('L7 layers changed');
    """
    subprocess.run(['node', '--input-type=module', '-e', script, str(src), str(dest)], check=True)
    print(src.stat().st_size, 'raw bytes,', dest.stat().st_size, 'packed bytes')
    assert dest.stat().st_size <= 320000


if __name__ == '__main__':
    output = Path(sys.argv[sys.argv.index('--')+1]).resolve()
    packed = output.with_name('l7-hongdae.glb')
    assert output != packed
    build(output)
    pack(output, packed)
