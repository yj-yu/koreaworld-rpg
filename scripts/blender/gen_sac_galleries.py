"""Hangaram Art Museum and Hangaram Design Museum, Seoul Arts Center.

From the repository root after node scripts/patch-landmark-podiums.mjs
  blender -b -t 1 --factory-startup -P scripts/blender/gen_sac_galleries.py -- art out/art.glb
  blender -b -t 1 --factory-startup -P scripts/blender/gen_sac_galleries.py -- design out/design.glb
Compress each raw GLB with scripts/compress-heroes.mjs and mark as usual.
The JSON alongside the export records the corresponding map shapes.

Sources consulted December 2026
https://www.sac.or.kr/site/main/content/hangaramGallery
https://www.sac.or.kr/site/main/content/hangaramDesign
Official entrance photographs and floor plans, stepped galleries, stone cores,
frosted lobby, vertical mullions, overhead glass and steel connections.
https://www.sac.or.kr/site/main/content/spaceGuideMap (site layout)
https://commons.wikimedia.org/wiki/File:Seoul_Arts_Center_20.JPG (2014, street)
https://data.seoul.go.kr/dataList/OA-22424/S/1/datasetView.do (heights)
https://data.seoul.go.kr/dataList/OA-22425/S/1/datasetView.do (floor uses)
Seocho-dong 700, 1023114149 and 1023114147, 23.3 m, both recorded at this lot.
Matching the records to wings is an inference from plans and floor areas.
The street datum, floor divisions, setbacks, roof plant, internal displays,
lighting, stair flights and the unseen sides are estimates. The graphics
are original. There is no reproduction of exhibit or advertising artwork.
Map geometry from the local chunks and OpenStreetMap contributors, ODbL
https://www.openstreetmap.org/way/261206138
https://www.openstreetmap.org/way/261206139
https://www.openstreetmap.org/way/485799012
"""
from math import ceil, cos, floor, hypot, pi, sin
from pathlib import Path
from random import Random
import json
import subprocess
import sys

import bpy
from mathutils.geometry import tessellate_polygon
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_a69_seoul_arts_center import (  # noqa: E402
    EXTENTS, FONT, TILES, UP, Wall, box, edges, glass, heights, light,
    metal, mitres, pole, rgb, save, stone, trim,
)


def materials():
    """One UV layout with two generated, padded 1024 x 768 sheets."""
    w, h = 1024, 768
    maps = [Image.new('RGB', (w, h), c) for c in ('#93867c', '#000000')]
    rng = Random(513)

    def tile(key, x, y, width, height, colour, lit='#000000'):
        TILES[key] = ((x+.5)*512/w, (h-y-height+.5)*512/h)
        EXTENTS[key] = (width-1)*512/(57*w), (height-1)*512/(57*h)
        patch = [Image.new('RGB', (width, height), c) for c in (colour, lit)]

        def close():
            for dst, img in zip(maps, patch):
                dst.paste(img, (x, y))
                for j in range(1, 5):
                    dst.paste(img.crop((0, 0, width, 1)), (x, y-j))
                    dst.paste(img.crop((0, height-1, width, height)), (x, y+height-1+j))
                for j in range(1, 5):
                    dst.paste(dst.crop((x, y-4, x+1, y+height+4)), (x-j, y-4))
                    dst.paste(dst.crop((x+width-1, y-4, x+width, y+height+4)),
                              (x+width-1+j, y-4))
        return ImageDraw.Draw(patch[0]), ImageDraw.Draw(patch[1]), close

    # Honed pink granite. Narrower facings wrap the piers, with darkened
    # joints and rain streaks on the parapets instead of uniform noise.
    for k, (name, value) in enumerate((('rose', '#d1bfb2'), ('base', '#a79d92'),
                                      ('roof', '#b9b6af'), ('sand', '#cdbfb5'))):
        b, _, close = tile(name, 6+254*k, 6, 242, 180, value)
        W, H = ((30, 22), (61, 30), (48, 89), (41, 30))[k]
        for a in range(0, 242, W):
            for t in range(0, 180, H):
                c = rgb(value, rng.randint(-7, 5))
                b.rectangle((a, t, a+W-1, t+H-1), c)
                b.line((a, t, a+W-1, t), rgb(c, -42))
                b.line((a, t, a, t+H), rgb(c, -31))
                b.line((a+1, t+1, a+W-1, t+1), rgb(c, 11))
                if k != 2:
                    for _ in range(7):
                        x = a+rng.randrange(1, W)
                        length = rng.randint(2, H-1)
                        b.line((x, t+2, x, t+length), rgb(c, rng.choice([-12, -6, 5])))
                if k == 3:
                    b.point((a+4, t+4), '#97847b')
                    b.point((a+W-4, t+4), '#97847b')
        close()

    # Clearstory and satin glass. Transom shadow, internal floor edges,
    # soft reflections and diffused evening light are painted separately.
    for k, key in enumerate(('haze', 'frit', 'opal', 'bay', 'night')):
        b, n, close = tile(key, 6+203*k, 198, 190, 174, '#729399')
        for col in range(4):
            x = 48*col
            colour = ('#98b1b7', '#bcd4d4', '#c9c2b7', '#607780', '#729092')[k]
            glow = ('#927d60', '#41646b', '#b19975', '#58432b', '#213137')[k]
            for j in range(0, 174, 3):
                tone = round(17*cos(j*.021)+9*cos(.036*j+.57*k)-.065*j)+(0, 8, -1, 4)[col]
                b.rectangle((x, j, x+47, j+2), rgb(colour, tone))
                n.rectangle((x, j, x+47, j+2), rgb(glow, round(13*sin(j*.051)-.12*j)-col*4))
            for i, v in enumerate((36, 86, 144)):
                for d, c in ((b, rgb(colour, -46)), (n, rgb(glow, -25))):
                    d.rectangle((x, v, x+47, v+2), c)
                if k in (0, 2, 3) and (col+k+i) % 3:
                    n.rectangle((x+4, v+6, x+41, v+8), '#e7c589' if k == 2 else '#cca86d')
            for j in (2, 12, 35, 45):
                b.line((x+j, 21, x+j, 163), rgb(colour, -21))
            if k in (3, 4):
                for j in range(x, x+48, 6):
                    y = rng.randrange(83, 126)
                    b.rectangle((j, y, j+5, 171), rgb('#364a50', rng.randint(-5, 10)))
                    n.rectangle((j, y+4, j+5, 173), '#192731')
                    if (j+x) % 8 == 2:
                        n.rectangle((j+1, y+9, j+4, y+13), '#a0876a')
            for j in (7, 168):
                b.ellipse((x+4, j, x+6, j+2), '#384952')
                b.ellipse((x+42, j, x+44, j+2), '#384952')
            for d, c in ((b, '#687877'), (n, '#2b2821')):
                d.line((x, 0, x, 173), c, 2)
        close()

    # The entrance faces an interior bookshop and ticket foyer. Different
    # rhythms in each bay reduce the repeated reflections when walking past.
    for i in range(3):
        b, n, close = tile('shop'+str(i), 6+202*i, 385, 190, 166, '#637274', '#61513d')
        for draw, late in ((b, False), (n, True)):
            def paint(a, e):
                return e if late else a

            draw.rectangle((0, 0, 189, 35), paint('#b3bcb2', '#b59b76'))
            draw.rectangle((0, 120, 189, 165), paint('#777775', '#8e6e49'))
            for x in range(8, 190, 44):
                k = round((x-94)*.68)+94
                draw.line((x, 1, k, 35), paint('#e8eae1', '#fffde9'), 3)
                draw.line((x-3, 165, k, 121), paint('#5c5652', '#645347'), 2)
            for j in range(0, 190, 38):
                draw.rectangle((j, 34, j+37, 119), paint('#676963', '#765438'))
                draw.rectangle((j+4, 39, j+33, 49), paint('#dfd2a8', '#fff9ce'))
                if i != 0:
                    for y in range(64, 108, 14):
                        for x in range(j+3, j+36, 5):
                            c = rng.choice(['#886036', '#7f3631', '#e3b576', '#af9773', '#486167'])
                            draw.rectangle((x, y-9, x+3, y), c)
                        draw.rectangle((j, y+1, j+37, y+3), '#302f2b')
                else:
                    draw.rectangle((j+4, 53, j+34, 118), paint('#56605c', '#c88c53'))
                    draw.rectangle((j+6, 55, j+32, 64), paint('#b4b8a5', '#fff4c3'))
                    draw.line((j+19, 53, j+19, 118), '#2e3937', 3)
                draw.rectangle((j, 35, j+2, 120), '#393f3e')
            if i == 2:
                draw.rectangle((0, 91, 189, 127), paint('#76827f', '#923e2c'))
                draw.rectangle((0, 91, 189, 95), paint('#aeae95', '#ffd69f'))
            if i == 0:
                for x in range(2, 188, 7):
                    draw.line((x, 92, x+3, 92), '#dedfce', 2)
        close()

    # Hand-coded geometric print series for temporary banner frames.
    for i in range(3):
        fg = ['#edd38d', '#cbe0d5', '#ed9676'][i]
        bg = ['#834633', '#276773', '#363d60'][i]
        b, n, close = tile('print'+str(i), 613+135*i, 385, 126, 166, bg, rgb(bg, -31))
        for a in (b, n):
            for v in range(0, 122, 7):
                x = round(35*sin(v*.042+i*2.1))
                a.arc((x-43, v-24, x+176, v+49), 0, 180, fg, 2)
            a.ellipse((42-9*i, 38+16*i, 99-9*i, 95+16*i), fg)
            a.polygon([(64, 12), (88, 144), (44, 123)], '#c76244' if i == 1 else '#394862')
            for x in range(10, 114, 19):
                a.rectangle((x, 146, x+12, 151), fg)
        close()

    for i, caption in enumerate(('한가람미술관', '한가람디자인미술관',
                                 'HANGARAM ART MUSEUM', 'HANGARAM DESIGN MUSEUM')):
        H = 61 if i < 2 else 39
        b, n, close = tile('name'+str(i), 6+i%2*340, 564+73*(i//2), 326, H, '#455858')
        pt = 50
        while True:
            font = ImageFont.truetype(FONT, pt, index=1)
            x, y, r, t = font.getbbox(caption)
            if r-x < 308 and t-y < H-5:
                break
            pt -= 1
        o = ((326-x-r)//2, (H-y-t)//2)
        b.text((o[0]+2, o[1]+3), caption, '#253334', font=font)
        b.text(o, caption, '#fff7e6', font=font)
        n.text(o, caption, '#fff4ca', font=font)
        close()

    for i, (name, *colours) in enumerate([
        ('shadow', '#524841'), ('coal', '#242b2c'), ('trim', '#bbb6ad'),
        ('bronze', '#88745f'), ('silver', '#acaea9'), ('deep', '#3e4b4b'),
        ('stone', '#ccc0b3'), ('warm', '#ffe6c1', '#ffcd88'), ('frame', '#4b5351'),
        ('cool', '#eeffff', '#dce8ff'), ('lintel', '#d3d4cf'), ('well', '#7a7b74'),
        ('mesh', '#676461'), ('copper', '#a27252'), ('light', '#faecca', '#fff8d8'),
        ('pale', '#ece0ce'), ('rubber', '#192225'), ('green', '#506444')
    ]):
        _, _, close = tile(name, 688+i%6*56, 565+(i//6)*64, 45, 52, *colours)
        close()
    # Entrance paving, light from the glazed canopy and the cast shadow of
    # its crossbars. Keep both light maps in the same 1024 by 768 sheet.
    b, n, close = tile('court', 6, 687, 666, 76, '#aba399')
    for row in range(8):
        for col in range(-1, 16):
            x, y = 42*col+21*(row % 2), row*10
            k = rng.randrange(-6, 8)
            for t in range(10):
                step = y+t
                for u in range(max(0, x), min(x+42, 666)):
                    edge = min(1., (334-abs(u-333))/67)
                    lamp = max(0, 1-abs(step-29)/60)
                    window = max(0, 1-step/74)
                    strip = (cos(u*.096)+1)*.5
                    seam = -14 if u == x or t == 0 else 0
                    shadow = 16 if step < 57 and (strip < .06 or step in (14, 36, 54)) else 0
                    bounce = (lamp*(43+39*strip)+67*window)*edge
                    b.point((u, step), rgb('#c2bdb6', round(k+seam-edge*(shadow+window*39))))
                    n.point((u, step), tuple(max(0, round(c*bounce+seam*.81)) for c in (1, .80, .59)))
    close()
    return [im.quantize(colors=224 if i == 0 else 128, dither=Image.Dither.NONE)
            for i, im in enumerate(maps)]


def footprint(index):
    cmd = """
    import { decodeChunk } from './src/chunk-decode.js';
    import { readFileSync } from 'node:fs';
    const { buildings, roads } = decodeChunk(readFileSync('public/chunks/c_6_19.bin'));
    const b=buildings[+process.argv[1]];
    if(b.k || Math.abs(b.h-2.8)>.01) throw Error('Run scripts/patch-landmark-podiums.mjs');
    console.log(JSON.stringify([Array.from(b.pts), Array.from(roads[34].pts)]));
    """
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', cmd, str(index)]))


class Gallery:
    def __init__(self, design):
        self.design = design
        if design:
            self.x, self.z = 3066.48338, 9607.056644
            self.y, self.angle = 62.69, .362884181
            self.street, self.deck = 57.64, 69.12
        else:
            self.x, self.z = 3181.050547, 9568.063779
            self.y, self.angle = 55.86, .360376579
            self.street, self.deck = 55.87, 65.63
        self.c, self.s = cos(self.angle), sin(self.angle)
        self.deck -= self.y
        self.top = self.street+23.3-self.y
        self.far, self.coll, self.plat = [], [], []
        outline, path = footprint(1 if design else 2)
        self.steps = [self.local(x, z) for x, z in zip(path[::2], path[1::2])]
        ring = [self.local(x, z) for x, z in zip(outline[::2], outline[1::2])]
        assert len(ring) == (29 if design else 24)
        ring = ring[:1]+ring[:0:-1]
        assert sum(x*b-z*a for (x, z), (a, b) in edges(ring)) < 0
        # The ordinary worker renders the foot of this same wall. Wrap its
        # corners with the granite shell, keeping the passage on the east open.
        self.ring = [(x+u*.103, z+v*.103) for (x, z), (u, v) in zip(ring, mitres(ring))]

    def local(self, x, z):
        a, b = x-self.x, z-self.z
        return a*self.c-b*self.s, a*self.s+b*self.c

    def offset(self, p):
        x, z = p
        return [round(x*self.c+z*self.s, 6), round(z*self.c-x*self.s, 6)]

    def terrain(self, p):
        x, z = self.offset(p)
        g, n, halo, hs = heights(3, 9)
        u, v = (self.x+x-3000)/g+halo, (self.z+z-9000)/g+halo
        i, j = floor(u), floor(v)
        assert 0 <= i < n-1 and 0 <= j < n-1
        k = j*n+i
        a, b, c, d = [hs[k+t]*.1 for t in (0, 1, n, n+1)]
        u, v = u-i, v-j
        h = a+(b-a)*u+(c-a)*v if u+v < 1 else d+(c-d)*(1-u)+(b-d)*(1-v)
        return h-self.y

    def mass(self, l, r, a, b, low, high, colour=0xb8ab9f):
        x, z = self.offset(((l+r)/2, (a+b)/2))
        self.far.append(['b', round(x, 3), round(low, 3), round(z, 3), round(r-l, 3),
                         round(high-low, 3), round(b-a, 3), self.angle, colour])

    def facade(self):
        path, top = self.ring, self.deck
        tri = tessellate_polygon([[Vector(p) for p in path]])
        assert len(tri) == len(path)-2
        for t in tri:
            stone.face([(path[i][0], top, path[i][1]) for i in t], 'roof', UP,
                       [(path[i][0]/102+.5, path[i][1]/122+.5) for i in t])
        self.coll.append(dict(pts=[[round(v, 4) for v in p] for p in path], h=round(top, 3)))
        low = self.street-self.y-2.6
        if self.design:
            self.mass(-32, 19.4, -20, 8, low, top)
            self.mass(-21, 5.4, 8, 22, low, top)
            self.mass(-6, 5.4, 22, 35.1, low, top)
            self.mass(-40, -32, -11, -.7, low, top)
        else:
            self.mass(-36, 37, -24, 2, low, top)
            self.mass(-18, 9, 2, 13, low, top)
            self.mass(9, 45.8, -15, 40, low, top)
            self.mass(27, 45.8, 40, 57.7, low, top)
        for i, (p, v) in enumerate(edges(path)):
            f = Wall(p, v)
            entry = i == (24 if self.design else 10)
            main = i == 0
            side = (i in (23, 25, 26) if self.design else i in (9, 11, 12))
            lo = min(self.terrain(f.xy(f.w*j/6)) for j in range(7))-.59
            f.tiles(0, f.w, lo, top-.48, -.005, 'rose' if i % 3 else 'sand')
            f.face(0, f.w, top-.48, top-.11, -.005, 'base')
            f.band(0, f.w, top-.11, top+.04, -.256, .082, 'trim', ends=True)
            if entry:
                self.entrance(f)
            elif main:
                self.avenue(f)
            elif side:
                self.shop(f)
            else:
                self.service(f, i)

    def shop(self, f):
        w = f.w
        n = max(2, round(w/4.46))
        h = self.deck-.5
        for j in range(n):
            a, b = w*j/n, w*(j+1)/n
            floor_y = self.terrain(f.xy(.5*(a+b)))
            low = min(h-1.72, floor_y+.228)
            cap = min(low+3.55, h-.93)
            # Individual joints return to the recessed stone face.
            f.face(a, b, low-.6, low, .013, 'base')
            f.face(a, b, low, cap, .014, 'shop'+str(1+(j % 2)), glass)
            f.face(a, b, cap+.113, h, .024, 'opal' if j % 3 else 'frit', glass)
            f.band(a, b, cap, cap+.113, .005, .075, 'silver', metal)
            for j0 in range(4):
                x = a+(b-a)*j0/4+.037
                f.post(x, .072, low, h, -.004, .107, 'silver', metal)
            f.band(a, b, low, low+.09, -.005, .095, 'silver', metal)
        f.post(w-.046, .084, low, h, -.011, .11, 'silver', metal)

    def service(self, f, i):
        h = self.deck
        w = f.w
        m = max(1, round(w/5.2))
        for j in range(m):
            l, r = w*j/m, w*(j+1)/m
            t = self.terrain(f.xy((l+r)*.5))
            f.post(l+.084, .136, t-1.12, h-.2, -.13, .053, 'sand')
            if h-t < 2.5 or r-l < 2.35:
                continue
            floor_y = min(h-2.76, t+.028)
            if w > 12 and j % 3 != 1:
                f.face(l+.19, r-.2, floor_y+.03, floor_y+2.34, .023, 'bay', glass)
                for a in (l+.19, r-.2):
                    f.post(a, .084, floor_y-.213, floor_y+2.42, -.025, .11, 'silver', metal)
                f.band(l+.13, r-.14, floor_y+2.34, floor_y+2.44, -.021, .172, 'trim')
            elif (j+i) % 3 == 0:
                f.face(l+.42, r-.43, h-2.25, h-1.13, .021, 'rubber')
                for j0 in range(7):
                    y = h-2.21+j0*.154
                    f.face(l+.43, r-.44, y, y+.102, .043, 'mesh', metal)

    def avenue(self, f):
        """Masonry facing Nambusunhwan-ro, with changing exhibit panels."""
        n = 9 if self.design else 13
        h = self.deck
        for j in range(n):
            l, r = f.w*j/n, f.w*(j+1)/n
            mid = (l+r)/2
            t = self.terrain(f.xy(mid))
            y = t+.136
            f.face(l, r, y-.96, y+.44, .033, 'base')
            f.post(l+.086, .148, t-.38, h-.147, -.12, .104, 'stone')
            if j in ([0, 1, 7] if self.design else [1, 2, 3, 8, 10, 11]):
                a, b = l+.48, r-.3
                bottom, top = h-7.97, h-.68
                f.band(a, b, bottom, top, .01, .099, 'coal', metal, ends=True)
                f.face(a+.085, b-.085, bottom+.095, top-.08, .128,
                       'print'+str((j+self.design) % 3), light)
                f.band(a, b, top+.06, top+.184, -.011, .43, 'silver', metal, True, 'warm', light)
            elif 2 <= j <= 6:
                f.face(l+.11, r-.025, y+.042, y+3.52, .054, 'shop'+str(j % 3), glass)
                f.face(l+.11, r-.025, y+3.61, y+4.87, .051, 'frit', glass)
                for a in range(5):
                    f.post(l+.15+(r-l-.22)*a/4, .097, y-.01, y+4.89, -.03, .142, 'silver', metal)
                f.band(l+.11, r-.025, y+3.52, y+3.61, -.043, .163, 'trim', metal)
                f.band(l, r, y+4.856, y+5.102, -.08, .305, 'bronze', metal, True)
            else:
                for x in (l+.55, mid, r-.49):
                    f.post(x, .219, y+1.14, h-1.4, -.074, .048, 'deep', metal)

        y = self.street-self.y+5.25
        mid = f.w*(.52 if self.design else .42)
        width = 13.21 if self.design else 9.81
        a, b = mid-width/2, mid+width/2
        f.band(a-.28, b+.28, y, y+2.198, .021, .23, 'frame', metal, True)
        f.face(a, b, y+.704, y+2.137, .27, 'name'+str(int(self.design)), light)
        f.face(a, b, y+.113, y+.694, .27, 'name'+str(2+self.design), light)

    def forecourt(self, f):
        """A shallow stone threshold, folded to the terrain below the glass."""
        a, b = f.w*.5-7.72, f.w*.5+7.72
        m, n, step = .012, 5.02, .091
        corners = [self.offset(f.xy(x, z)) for x in (a, b) for z in (m, n)]
        self.plat.append(dict(pts=[corners[j] for j in (0, 2, 3, 1)], d=step))

        def grid(i, j):
            x, z = self.local(i*10, j*10)
            return (x-f.x)*f.c+(z-f.z)*f.s, (z-f.z)*f.c-(x-f.x)*f.s

        def cells(k, origin):
            v = [floor((origin+p[k])/10) for p in corners]
            return range(min(v), max(v)+1)

        def paving(x, z, sub=0):
            return f.p(x, self.terrain(f.xy(x, z))+step-sub, z)

        # Clip in wall coordinates, with the same diagonal as sampleTri.
        for i in cells(0, self.x):
            for j in cells(1, self.z):
                c = [grid(i, j), grid(i+1, j), grid(i, j+1), grid(i+1, j+1)]
                for tri in (c[:3], c[1:]):
                    poly = trim(trim(trim(trim(tri, 0, a, 1), 0, b, -1), 1, m, 1), 1, n, -1)
                    for k in range(2, len(poly)):
                        pts = [poly[0], poly[k-1], poly[k]]
                        if min(hypot(x-u, z-v) for (x, z), (u, v) in edges(pts)) < .008:
                            continue
                        light.face([paving(x, z) for x, z in pts], 'court', UP,
                                   [((x-a)/(b-a), 1-(z-m)/(n-m)) for x, z in pts])
        # Close the three exposed edges down to the original paving.
        for (l, u), (r, v) in [((a, m), (a, n)), ((a, n), (b, n)), ((b, n), (b, m))]:
            count = ceil(hypot(r-l, v-u)*2)
            wall = Wall(f.xy(l, u), f.xy(r, v))
            for j in range(count):
                p, q = [(l+(r-l)*k/count, u+(v-u)*k/count) for k in (j, j+1)]
                stone.face([paving(*p), paving(*q), paving(*q, .133), paving(*p, .133)],
                           'base', wall.n)

    def entrance(self, f):
        """A two-bank glazed foyer inside the stepped gallery corner."""
        w, top = f.w, self.deck
        d = self.terrain(f.xy(w*.5))+.165
        cap = min(top-.83, d+3.86)
        # The central doors and the outer shop windows have separate sills.
        n = 6 if self.design else 8
        for j in range(n):
            l, r = w*j/n, w*(j+1)/n
            door = j in (n//2-1, n//2)
            t = d if door else self.terrain(f.xy((l+r)*.5))+.183
            h = cap+.047
            f.face(l, r, t-.95, t, .023, 'base')
            f.face(l, r, t, h, .024, 'shop'+str(0 if door else 1+j % 2), glass)
            f.face(l, r, h, top-.48, .052, 'opal' if door else 'frit', glass)
            f.band(l, r, h-.105, h+.012, .003, .162, 'silver', metal)
            f.band(l, r, t, t+.087, .005, .103, 'silver', metal)
            for k in range(3):
                x = l+.032+(r-l)*k/3
                f.post(x, .061, t, top-.48, -.064, .129, 'silver', metal)
            if not door:
                continue
            for sign in (-1, 1):
                x = (l+r)*.5+sign*.125
                pole(f.p(x, t+.75, .16), f.p(x, t+1.4, .16), .037, 'bronze', metal, 6, True)
                for j1 in (.81, 1.34):
                    pole(f.p(x, t+j1, .055), f.p(x, t+j1, .16), .025, 'bronze', metal, 4)

        # Laminated glass, with the open lower grid carried by the two stone
        # piers. Thin rods carry the leading edge back to the facade.
        self.forecourt(f)
        mid, y = w*.5, cap-.478
        l, r = mid-6.84, mid+6.84
        for i in range(10):
            a = l+(r-l)*i/9
            f.band(a-.046, a+.046, y-.193, y+.088, .083, 3.91, 'silver', metal,
                   True, 'silver', metal, 'silver', metal)
            if i % 2 == 0:
                pole(f.p(a, y+.93, .093), f.p(a, y+.07, 3.6), .038, 'silver', metal, 5)
            if i == 9:
                break
            b = l+(r-l)*(i+1)/9
            f.soffit(a+.046, b-.046, y, .11, 3.85, 'frit', glass, UP)
            f.soffit(a+.046, b-.046, y-.031, .11, 3.85, 'haze', glass)
            for u in (.61, 2.85):
                f.band(a+.19, b-.19, y-.19, y-.043, u, u+.226, 'silver', metal, True,
                       'warm', light)
                f.soffit(a+.22, b-.22, y-.198, u+.02, u+.206, 'light', light)
            for u in (1.05, 2.47, 3.69):
                f.band(a+.046, b-.046, y-.18, y+.065, u, u+.103, 'silver', metal, False,
                       'silver', metal, 'silver', metal)
            pole(f.p(a, y-.49, 3.694), f.p(b, y-.169, 3.694), .044, 'silver', metal, 5)
            pole(f.p(a, y-.169, 3.694), f.p(b, y-.49, 3.694), .044, 'silver', metal, 5)
        f.band(l, r, y-.53, y-.37, 3.59, 3.83, 'silver', metal, True)
        f.band(l, r, y-.11, y+.131, 3.812, 3.95, 'lintel', metal, True)
        f.band(mid-3.68, mid+3.68, y+.061, y+1.05, 3.66, 3.86, 'deep', metal, True)
        f.face(mid-3.56, mid+3.56, y+.389, y+1.012, 3.904, 'name'+str(int(self.design)), light)
        f.face(mid-3.56, mid+3.56, y+.101, y+.389, 3.904, 'name'+str(2+self.design), light)
        for k in range(2):
            u = mid+(-6.27 if k == 0 else 6.27)
            low = self.terrain(f.xy(u, 3.21))
            # Piers have an inner steel connection, a granite sleeve on
            # four sides, joint lines, a metal plinth and recessed uplights.
            pole(f.p(u, low, 3.21), f.p(u, y-.081, 3.21), .139, 'silver', metal, 8)
            for j in range(4):
                x, z = f.xy(u, 3.21)
                ux, uz = .278*cos(pi*j/2), .278*sin(pi*j/2)
                side = Wall((x-ux-uz, z+ux-uz), (x+ux-uz, z+ux+uz))
                side.face(0, side.w, low-.01, low+.335, 0, 'silver', metal)
                side.face(0, side.w, low+.335, y-.342, 0, 'sand')
                side.face(0, side.w, y-.342, y-.197, 0, 'deep', metal)
                side.face(.039, side.w-.039, y-.301, y-.225, .006, 'warm', light)
            f.soffit(u-.278, u+.278, y-.197, 2.932, 3.488, 'silver', metal, UP)
            x, z = f.xy(u, 3.21)
            self.coll.append(dict(pts=[[round(v, 4) for v in f.xy(u+dx, 3.21+dz)]
                                       for dx, dz in ((-.278, -.278), (.278, -.278),
                                                      (.278, .278), (-.278, .278))],
                                  h=round(y-.077, 4)))

    def skylight(self, l, r, a, b, y):
        """Raised banks of rolled aluminium and sloping roof lights."""
        along_x = r-l > b-a
        f = Wall((l, b), (r, b)) if along_x else Wall((l, a), (l, b))
        span = b-a if along_x else r-l
        count = ceil((f.w-2.4)/2.26)
        width = min(3.2, span*.44)
        mid = -span*.5
        for k in range(count):
            u = 1.2+(f.w-2.4)*k/count
            v = 1.2+(f.w-2.4)*(k+1)/count
            e, ridge, h = y+.31, y+.83, width*.5
            for s in (-1, 1):
                d = mid+s*h
                glass.face([f.p(u, e, d), f.p(v, e, d), f.p(v, ridge, mid), f.p(u, ridge, mid)],
                           'bay', UP)
                p = f.p(u, e+.024, d)
                pole(p, f.p(u, ridge+.024, mid), .056, 'silver', metal, 4)
                metal.face([f.p(u, y-.015, d), f.p(v, y-.015, d), f.p(v, e, d), f.p(u, e, d)],
                           'mesh', (f.n[0]*s, 0, f.n[2]*s))
            if k in (0, count-1):
                t = u if k == 0 else v
                sign = -1 if k == 0 else 1
                normal = (f.c*sign, 0, f.s*sign)
                metal.face([f.p(t, e, mid-h), f.p(t, e, mid+h), f.p(t, ridge, mid)],
                           'silver', normal)
                metal.face([f.p(t, y, mid-h), f.p(t, y, mid+h), f.p(t, e, mid+h),
                            f.p(t, e, mid-h)], 'frame', normal)
        pole(f.p(1.18, y+.833, mid), f.p(f.w-1.18, y+.833, mid), .087, 'silver', metal, 6, True)

    def wing(self, l, r, a, b, height, solid=(), key='haze', roof_light=False):
        """A long, translucent room between solid circulation cores."""
        y = self.deck+.006
        high = self.top-height
        self.mass(l, r, a, b, y, high, 0xb7ada3 if len(solid) > 2 else 0x91a7ac)
        self.coll.append([l, r, a, b, round(high, 4)])
        rect = [(l, b), (r, b), (r, a), (l, a)]
        for i, (p, q) in enumerate(edges(rect)):
            f = Wall(p, q)
            w = f.w
            f.band(0, w, y-.09, y+.205, -.18, .051, 'trim', metal)
            if i in solid:
                f.tiles(0, w, y+.205, high, 0, 'rose')
                for j in range(1, ceil(w/5.6)):
                    u = j*w/ceil(w/5.6)
                    f.post(u, .064, y+.206, high-.14, -.024, .034, 'shadow')
                f.face(0, w, high-.382, high-.31, .035, 'shadow')
                f.band(0, w, high-.139, high+.066, -.159, .123, 'trim', metal)
                continue
            panels = max(3, round(w/1.316))
            n = max(1, panels//4)
            for j in range(n):
                u, v = w*j/n, w*(j+1)/n
                colour = key if j % 4 != 2 else ('haze' if key == 'opal' else 'frit')
                f.face(u, v, y+.205, high-.16, -.013, colour, glass)
            for j in range(panels+1):
                # Fins project a dark, changing grid onto the pale glass.
                width = .103 if j % 4 == 0 else .064
                u = width/2+(w-width)*j/panels
                f.post(u, width, y+.176, high-.058, -.05, .146, 'deep', metal)
            for t in (.41, .754):
                v = y+(high-y)*t
                f.band(0, w, v-.055, v+.044, -.052, .085, 'deep', metal)
            f.band(0, w, high-.168, high+.081, -.16, .159, 'frame', metal)
            f.face(0, w, high-.22, high-.179, .018, 'silver', metal)
        rows = ceil((b-a)/7)
        cols = ceil((r-l)/8)
        for i in range(rows):
            left, right = a+i*(b-a)/rows, a+(i+1)*(b-a)/rows
            for j in range(cols):
                u, v = l+j*(r-l)/cols, l+(j+1)*(r-l)/cols
                stone.face([(u, high, left), (v, high, left), (v, high, right), (u, high, right)],
                           'roof', UP)
        if roof_light:
            self.skylight(l, r, a, b, high)
        elif height > 1:
            # Small paired extraction cowls and a shadow gap under each lid.
            x, z = (r+l)/2, (a+b)/2
            for s in (-1, 1):
                u = x+s*1.04
                box(u-.83, u+.83, z-1.02, z+1.02, high, high+.56, 'mesh', metal, 'deep', metal)
                box(u-.894, u+.894, z-1.071, z+1.071, high+.55, high+.65,
                    'frame', metal, 'silver', metal)
                for i in range(7):
                    metal.face([(u+dx, high+.663, z+.247*i-.82+v)
                                for dx, v in ((-.76, 0), (.76, 0), (.76, .081), (-.76, .081))],
                               'mesh', UP)

    def galleries(self):
        masonry = (0, 1, 2, 3)
        if self.design:
            self.wing(-30.48, -23.02, -19.71, -1.1, 2.6, masonry)
            self.wing(-22.84, .12, -19.64, 3.11, 1.45, (2, 3), 'opal', True)
            self.wing(.29, 14.02, -19.63, 16.58, 2.89, (2,), 'haze', True)
            self.wing(14.24, 19.13, -19.6, -8.22, .82, masonry)
            self.wing(14.27, 19.09, -7.99, 7.66, 4.12, masonry)
            self.wing(-13.69, -5.07, 3.37, 21.39, 3.98, (3,), 'frit')
            self.wing(-4.71, -.12, 3.35, 16.57, 0, masonry)
            self.wing(-4.55, 4.96, 16.93, 31.13, 4.18, (3,), 'opal')
            self.terraces()
        else:
            self.wing(-35.39, -27.57, -23.42, -6.08, .44, masonry)
            self.wing(-27.21, 9.81, -23.35, 3.65, 1.36, (2,), 'opal', True)
            self.wing(10.05, 36.43, -23.63, -7.52, 3.02, (2, 1), 'haze', True)
            self.wing(37.21, 45.45, -14.79, -4.73, .15, masonry)
            self.wing(27.57, 45.47, -4.39, 33.61, 1.54, (1,), 'opal', True)
            self.wing(10.1, 27.25, -7.17, 11.05, 2.66, (), 'frit', True)
            self.wing(-17.51, 2.16, 3.99, 12.82, 5.34, (3,), 'frit')
            self.wing(2.4, 8.57, 4.09, 12.7, 0, masonry)
            self.wing(9.39, 17.58, 11.44, 33.99, 6.26, (1,), 'haze')
            self.wing(17.91, 27.25, 11.39, 33.96, .68, masonry)
            self.wing(18.32, 34.77, 34.49, 48.22, 2.21, (0,), 'opal', True)
            self.wing(35.11, 45.4, 34.42, 57.04, 3.18, (1,), 'haze', True)
            self.wing(27.42, 34.77, 48.91, 57.07, .39, masonry)
    def terraces(self):
        # Keep the measured footpath centreline and endpoints. It is a
        # stair in OSM, with no individual tread survey. Heights in metres
        # are fitted to the game terrain and the old walking surface.
        path = Wall(*self.steps)
        assert abs(path.w-39.538) < .01
        half = 1.524
        flights = [
            # Start, end, tread count, first level and rise per tread.
            (.27, .59, 1, 57.609, 0), (.59, 7.88, 13, 57.761, .132),
            (7.88, 8.95, 1, 59.488, 0), (8.95, 19.12, 11, 59.593, .134),
            (19.12, 20.49, 1, 61.053, 0), (20.49, 31.6, 12, 61.173, .149),
            (31.6, 33.04, 1, 62.944, 0), (33.04, 38.04, 5, 63.051, .106)
        ]
        direction = self.offset((path.c, path.s))
        for a, b, count, low, rise in flights:
            tread = (b-a)/count
            y = low-self.y
            surface = dict(pts=[self.offset(path.xy(t, u))
                                for t, u in ((a, -half), (a, half), (b, half), (b, -half))])
            if rise:
                ex, ez = direction
                x0, z0 = self.offset(path.xy(a-.0001))
                surface['slope'] = [round(y, 6), round(ez*rise/tread, 9), -z0,
                                    round(ex*rise/tread, 9), -x0, rise]
            else:
                surface['h'] = round(y, 6)
            self.plat.append(surface)
            for j in range(count):
                u, v = a+j*tread, a+(j+1)*tread
                h = y+j*rise
                path.soffit(u, v, h, -half, half, 'rose' if rise else 'sand', normal=UP)
                path.jamb(u, h-.226, h, -half, half, -1, 'base')
                path.soffit(u+.012, u+.057, h+.006, -half+.02, half-.02, 'shadow', normal=UP)
                for sign in (-1, 1):
                    side = half*sign
                    x = path.p(u, h, side)
                    z = path.p(v, h, side)
                    stone.face([x, z, path.p(v, h-.76, side), path.p(u, h-.76, side)],
                               'base', tuple(p*sign for p in path.n))
                    if j % 3 == 1:
                        path.jamb(u-.012, h-.098, h-.053, side*.8, side*.953, -1, 'warm', light)
        path.jamb(38.04, 63.17-self.y, 63.475-self.y, -half, half, 1, 'base')

        # Handrails follow the rakes instead of jumping with the treads.
        # Treat the two edges as narrow strips, not as a solid stair block.
        for sign in (-1, 1):
            s = sign*(half-.091)
            stations = []
            for a, b, count, low, rise in flights[1:]:
                if count < 2:
                    continue
                stations.append((a, low-self.y))
                pieces = ceil((b-a)/2.39)
                for j in range(1, pieces+1):
                    stations.append((a+(b-a)*j/pieces, low-self.y+(count-1)*rise*j/pieces))
                corners = [path.xy(t, u) for t, u in
                           ((a, s-.054), (a, s+.054), (b, s+.054), (b, s-.054))]
                self.coll.append(dict(pts=[[round(x, 5), round(z, 5)] for x,z in corners],
                                      h=round(low-self.y+(count-1)*rise+1.01, 3)))
            for t, v in stations:
                pole(path.p(t, v-.16, s), path.p(t, v+1, s), .049, 'bronze', metal, 6)
                pole(path.p(t, v-.075, s), path.p(t, v+.124, s), .085, 'frame', metal, 6, True)
            for (x, y), (u, v) in zip(stations, stations[1:]):
                for k in (.47, 1):
                    pole(path.p(x, y+k, s), path.p(u, v+k, s), .053 if k == 1 else .031,
                         'silver', metal, 6)


def build(which, out):
    if which not in ('art', 'design'):
        raise ValueError('Choose art or design')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    maps = materials()
    g = Gallery(which == 'design')
    g.facade()
    g.galleries()
    save(out, maps)
    info = dict(h=round(g.top, 4), ry=g.angle, coll=g.coll, far=g.far, plat=g.plat)
    out.with_suffix('.json').write_text(json.dumps(info, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    mode, target = sys.argv[sys.argv.index('--')+1:]
    build(mode, Path(target).resolve())
