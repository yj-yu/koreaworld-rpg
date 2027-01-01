"""Seoul Museum of History, Saemunan-ro. Static geometry in metres, glTF +X east.

Blender 4.3 with Pillow, NumPy and Noto Sans CJK Bold (SIL OFL 1.1).
    blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/walk_history.py -- out/raw.glb
    cp out/raw.glb out/seoul-museum-of-history.glb
    node scripts/compress-heroes.mjs out/seoul-museum-of-history.glb

Visual references only. No image, poster, logo or font file from the site is used.
* East entrance, red steel and granite, 2020-03-11. 17 mm lens, looking west
  from 37.570402, 126.971573. Clock position estimated by apparent size and bearing.
  https://commons.wikimedia.org/wiki/File:서울역사박물관.jpg
* High east approach, 2026-03-31. Divided roof lights, gate and plaza.
  https://commons.wikimedia.org/wiki/File:Seoul_Museum_of_History1.jpg
* Forecourt, 2018-09-15. Canopy depth, 2025-08-26. South approach, 2026-01-15.
  https://commons.wikimedia.org/wiki/File:Seoul_Museum_of_History_20180915_130332.jpg
  https://commons.wikimedia.org/wiki/File:Seoul_Museum_of_History_in_2025.jpg
  https://commons.wikimedia.org/wiki/File:Seoul_Museum_of_History_2026.jpg
* Early oblique east view, file dated 2002, title says 1998. North return,
  2025-08-26. Only the upper wall and vaults can be seen above the trees.
  https://commons.wikimedia.org/wiki/File:1998_Seoul_Museum_of_History_01.jpg
  https://commons.wikimedia.org/wiki/File:Seoul_CBD_from_Backyard_of_the_Seoul_Museum_of_History.jpg
* Tram 381, 2011 (dates in August and September disagree) and 2016-01-09.
  https://commons.wikimedia.org/wiki/File:Tram_Seoul_Car_381.JPG
  https://commons.wikimedia.org/wiki/File:Seoul_Tram.jpg
* Museum entrance and guides, accessed 2026. U plan, staggered wings, gallery
  across the west court, east porch, tram south of the building.
  https://museum.seoul.go.kr/eng/about/welcome.jsp
  https://museum.seoul.go.kr/eng/visit/floor/floor1st.jsp
  https://museum.seoul.go.kr/eng/visit/floor/floor3rd.jsp
  https://museum.seoul.go.kr/eng/exhibition/outdoorExhibitArea.jsp
* OpenStreetMap contributors (ODbL), 2026. The two tram pins differ by about
  11 m. The display runs parallel to the road near their midpoint. Compare
  the mapped forecourt, fountain and three-storey building with the guides.
  https://www.openstreetmap.org/node/5930628876
  https://www.openstreetmap.org/node/13763115401
  https://www.openstreetmap.org/way/768444113
  https://www.openstreetmap.org/relation/8448914

Three existing collision rectangles constrain the gallery dimensions. The tram
is separate at local glTF XZ (66.5, 61.7), ry 0.66. The clock has a 2.2 m square
base at (96.5, 22.5). Gallery sections, returns behind trees,
hidden west walls, stair rises, clock size and fixed time, lamps and paving extents
are estimates. The apron follows the game's DEM, not spot elevations on site.
The two exhibition banners are original abstract designs.
"""
from math import cos, sin, pi, floor, hypot
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import struct
import sys

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[2]
FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
NAME = '서울역사박물관'
UV = ((0, 0), (1, 0), (1, 1), (0, 1))
TILES = {}
SOLID = set()
SIZE = (1024, 512)
UP = (0, 0, 1)
DOWN = (0, 0, -1)


def atlas(folder):
    """Albedo and light masks share the same UVs. Leave a rim for filtering."""
    day = Image.new('RGB', SIZE, '#56504c')
    night = Image.new('RGB', SIZE, 'black')

    def put(name, x, y, image, light=None):
        w, h = image.size
        assert name not in TILES and x + w <= SIZE[0] and y + h <= SIZE[1]
        TILES[name] = x + 3.5, y + h - 3.5, w - 7, h - 7
        day.paste(image, (x, y))
        if light:
            night.paste(light, (x, y))

    def tile(name, rgb, glow=0):
        def make(value):
            a = np.broadcast_to(value, (64, 64, 3))
            return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
        n = len(TILES)
        assert n < 64
        put(name, n % 8 * 64, n // 8 * 64, make(rgb), make(glow))

    for key, color, *lamp in [
        ('brick', '8e383a'), ('edge', 'aa5049'), ('web', '64242b'), ('wine', '47262b'),
        ('black', '242528'), ('shadow', '3c3635'), ('slab', 'b3a797'), ('stone', 'd2c6b4'),
        ('coping', 'd8d4c9'), ('iron', '494d51'), ('tin', '899093'), ('silver', 'c6c9c8'),
        ('bronze', '806346'), ('brass', 'd4a86b'), ('seat', '786557'), ('sill', 'a59b8f'),
        ('teal', '2e504c'), ('tealEdge', '426560'), ('tealShade', '203634'), ('ivory', 'ebdbb1'),
        ('rim', 'd1c5a7'), ('coal', '2b3132'), ('rubber', '171b20'), ('type', '5b6165', 'e5d1aa'),
        ('lamp', 'f3e5c2', 'ffe2a0'), ('warm', 'bc9374', 'eba75c'), ('strip', 'b7ae95', 'ffd18a'),
        ('mark', 'e5b44b'), ('joint', '6e6861'), ('soil', '574333'), ('leaves', '395333'),
        ('fern', '4c6838'), ('flower', 'a8373f'), ('blossom', 'e6a458'),
    ]:
        tile(key, tuple(bytes.fromhex(color)), tuple(bytes.fromhex(lamp[0])) if lamp else 0)
        SOLID.add(key)

    y, x = np.mgrid[:64, :64]
    u = np.clip((x - 3) / 57, 0, 1)
    v = np.clip((60 - y) / 57, 0, 1)
    edge = np.minimum.reduce([u, 1-u, v, 1-v])
    grain = np.random.default_rng(381).choice([-.025, 0, .02], size=u.shape, p=[.15, .7, .15])

    def value(rgb, factor):
        return np.asarray(rgb) * np.asarray(factor)[..., None]

    for key, color, cols, rows in [
        ('ashlar', (220, 209, 189), 5, 5), ('reveal', (169, 156, 142), 5, 5),
        ('sawn', (160, 155, 149), 6, 3), ('base', (102, 96, 91), 6, 3),
        ('soffit', (197, 186, 165), 5, 5), ('roof', (166, 167, 167), 5, 5),
        ('zinc', (192, 193, 187), 6, 2), ('plaza', (182, 178, 169), 10, 15),
        ('run', (161, 141, 126), 10, 15), ('grid', (95, 119, 120), 9, 9),
    ]:
        a, b = u*cols + .04, v*rows + .04
        f = 1 + grain + .027*np.sin(15*np.floor(a) + 7*np.floor(b))
        joint = (a % 1 < cols/58) | (b % 1 < rows/58)
        f *= np.where(joint, .85 if key != 'zinc' else .73, 1)
        if key in ('ashlar', 'reveal', 'grid'):
            f *= .78 + .22*np.clip(edge*7, 0, 1)
        if key == 'zinc':
            f *= .89 + .13*np.sin(9*u)**2
        tile(key, value(color, f))
    tile('dots', value((223, 164, 47), 1-.27*((u*5 % 1 < .27) & (v*10 % 1 < .4))))
    tile('grille', value((91, 91, 86), np.where(y % 4 < 2, .48, 1)))
    tile('darkroof', value((86, 91, 92), .73 + grain + .26*np.sin(8*v)**2))
    tile('coalglass', value((55, 71, 73), .68+.47*v+.13*np.cos(3*u)))
    tile('lawn', value((102, 123, 65), .94 + 5*grain + .04*np.sin(19*u+10*v)))
    tile('bush', value((71, 93, 45), .82 + 9*grain + .23*v))
    # The split between cool reflected sky, trees and amber ceiling strips is
    # local to each pane. The surrounding mullions, sills and reveals are 3D.
    for i in range(8):
        reflection = .75 + .46*v + .075*np.sin(4*u+i)
        horizon = .31+.12*np.sin(4*u+1.7*i)+.041*np.cos(19*u+4*i)
        reflect_trees = np.clip((horizon+grain-v)*11, 0, 1)
        reflection *= 1-.25*reflect_trees
        reflection *= np.where(edge < .027, .55, 1)
        reflection *= np.where((u+.29*v+i*.4) % 1 < .12, 1.13, 1)
        base = [(66, 84, 98), (84, 106, 119), (89, 102, 104), (71, 86, 91)][i % 4]
        reflected = value(base, reflection) + value((1, 10, -2), reflect_trees)
        energy = [0, 0, .12, .26, .41, .73, .86, .76][i]
        f = (.32 + .46*v + .06*np.cos(4*u+i)) * (.64+.36*np.minimum(edge*9, 1))
        f += .13*np.exp(-((v-.81)**2/.06+(u-.52)**2/.11))
        f += .39*((v > .78) & (v < .814) & (abs(u-.5) < .27))
        tile('pane'+str(i), reflected, value((255, 196, 127), f*energy))
    for i in range(2):
        clearance = ((u*2+.03) % 1 < .068) | (edge < .043) | (abs(v-.64) < .026)
        f = .65 + .43*v + .15*np.sin(4*u+2*i)
        tile('sash'+str(i), value((78, 101, 109), np.where(clearance, .47, f)),
             value((198, 157, 102), np.where(clearance, .015, f*.43*i)))
    # Reflected tree line in the deep porch, with spaced pools of ceiling light.
    for i in range(4):
        canopy = .53 + .14*np.sin(4*u+i*3) + .053*np.cos(u*18-i) + grain*1.9
        leaves = np.clip((canopy-v)*17, 0, 1)
        f = .72+.33*v + .065*np.sin(3*u+i)
        f *= np.where(edge < .04, .72, 1)
        sky = value((88, 112, 123), f) + value((-21, -27, -50), leaves)
        inside = .28+.31*v + .075*np.cos(u*6+i) - .08*leaves
        inside *= np.where((v < .29) & (np.cos(u*5+i) > -.4), .6, 1)
        inside *= np.where(abs(u-(.17+i*.17)) < .028, .59, 1)
        inside *= np.where((v > .53) & (v < .567), .61, 1)
        inside += .58*((v > .8) & (v < .845) & (abs(u-.55) < .23))
        inside *= .6+.4*np.minimum(edge*8, 1)
        tile('lobby'+str(i), sky, value((255, 193, 120), inside*[.84, .96, .65, 1][i]))

    def label(img, point, word, px, ink, anchor='mm'):
        draw = ImageDraw.Draw(img)
        font = ImageFont.truetype(FONT, px, index=1)
        draw.text(point, word, font=font, anchor=anchor, fill=ink)

    def lettering(name, pos, dims, word, px, base, fg, glow):
        a, b = Image.new('RGB', dims, base), Image.new('RGB', dims, 'black')
        w, h = dims
        label(a, (w/2+2, h/2+2), word, px, '#242427')
        label(a, (w/2, h/2-1), word, px, fg)
        label(b, (w/2, h/2-1), word, px, glow)
        put(name, *pos, a, b)

    lettering('title', (512, 0), (512, 72), NAME, 45, '#3c4144', '#f8f6ee', '#fff5df')
    lettering('number', (872, 72), (144, 54), '381', 39, '#2e504c', '#fcf5dd', '#000000')
    lettering('destination', (856, 126), (160, 60), '광화문', 37, '#e2d5b5', '#a93635', '#653324')
    lettering('threshold', (724, 186), (292, 44), '들어가는 곳', 23, '#6c3231', '#faf1da', '#fce6c1')
    sign = Image.new('RGB', (80, 432), '#303338')
    text = Image.new('RGB', sign.size, 'black')
    for i, char in enumerate(NAME):
        label(sign, (43, 37+i*59), char, 53, '#1a1715')
        label(sign, (40, 35+i*59), char, 53, '#f3eee3')
        label(text, (40, 35+i*59), char, 53, '#ddcfac')
    put('tower', 512, 72, sign, text)
    dial = Image.new('RGB', (128, 128), '#e8e3d8')
    dial_light = Image.new('RGB', dial.size, '#efd6a5')
    for a in (dial, dial_light):
        pen = ImageDraw.Draw(a)
        for i in range(60):
            angle = i*pi/30
            def tick(r):
                return (64+r*sin(angle), 64-r*cos(angle))
            if i % 15 == 0:
                label(a, tick(43), str(i//5 or 12), 18, '#242428')
            else:
                pen.line([tick(40 if i % 5 == 0 else 49), tick(53)],
                         fill='#302f30', width=4 if i % 5 == 0 else 1)
        pen.line([(65, 65), (37, 47)], fill='#282525', width=6)
        pen.line([(65, 65), (101, 42)], fill='#282525', width=4)
        pen.ellipse([59, 59, 69, 69], '#883939')
    put('dial', 592, 72, dial, dial_light)

    # Independent abstract banners, deliberately without advertising or event copy.
    for i, (bg, sun, waves) in enumerate([
        ('#1e555d', '#f6bd68', ['#38666b', '#78a194', '#e5e1c7', '#c9875b']),
        ('#eee1ba', '#b43d31', ['#dba352', '#ae5140', '#6a4652', '#263950'])
    ]):
        img = Image.new('RGB', (210, 272), bg)
        pen = ImageDraw.Draw(img)
        off = 52*i
        pen.ellipse([34+off, 34, 108+off, 108], sun)
        for j, ink in enumerate(waves):
            line = [(k, int(137+24*j+19*sin(k*.023+j+i))) for k in range(210)]
            pen.polygon(line+[(210, 272), (0, 272)], ink)
            for r in range(3):
                pen.line([(k, yy+r*4+5) for k, yy in line], bg, width=1)
        for q in range(4):
            pen.line([(22+q*6, 23), (22+q*6, 102-q*14)], waves[2], width=2)
        pen.rectangle((10, 10, 199, 261), outline='#eddbb3', width=2)
        beam = .11 + .31*np.exp(-((u-.5)**2/.22 + (1-v)**2/.22))
        mask = np.asarray(Image.fromarray((beam*255).astype('uint8')).resize(img.size))/255
        lighting = Image.fromarray((np.asarray(img)*mask[..., None]).astype('uint8'))
        put('banner'+str(i), 596+i*212, 235, img, lighting)

    def save(img, name, entries):
        path = folder / (name + '.png')
        img.quantize(entries, dither=Image.Dither.NONE).save(path, optimize=True)
        return bpy.data.images.load(str(path))

    return save(day, 'Museum', 256), save(night, 'Evening', 256)


class Batch:
    """Local axes run north, west and up. Rotate the model once on export."""
    def __init__(self, name, roughness, metallic, intensity=0):
        self.name = name
        self.roughness, self.metallic, self.intensity = roughness, metallic, intensity
        self.vertices = {}
        self.faces = []
        self.surfaces = set()
        self.pose = None
        self.texcoords = []

    def face(self, points, key, normal=None, uv=None):
        if uv is None:
            uv = UV[:len(points)]
        if normal is not None:
            a, b, c = map(Vector, points[:3])
            if (b-a).cross(c-a).dot(Vector(normal)) < 0:
                points, uv = points[::-1], uv[::-1]
        assert len(uv) == len(points)
        if self.pose:
            cx, cy, c, s = self.pose
            points = [(cx+c*x-s*y, cy+s*x+c*y, z) for x, y, z in points]
        ids = [self.vertices.setdefault((-y, x, z), len(self.vertices)) for x, y, z in points]
        # Box sections in neighbouring bays share end plates.
        boundary = tuple(sorted(ids))
        if boundary in self.surfaces:
            return
        self.surfaces.add(boundary)
        self.faces.append(ids)
        l, b, w, h = TILES[key]
        if key in SOLID:
            uv = [(.5, .5)]*len(points)
        self.texcoords.extend(((l+u*w)/SIZE[0], 1-(b-v*h)/SIZE[1]) for u, v in uv)

    def prism(self, ring, bottom, top, key, cap=True, base=True, omit=()):
        lo = [(x, y, bottom) for x, y in ring]
        hi = [(x, y, top) for x, y in ring]
        count = len(ring)
        for i in range(count):
            if i not in omit:
                j = (i+1) % count
                self.face([lo[i], lo[j], hi[j], hi[i]], key)
        if cap:
            self.face(hi, key)
        if base:
            self.face(lo[::-1], key)

    def box(self, a, b, c, d, h, k, key, **kw):
        assert b > a and d > c and k > h, (a, b, c, d, h, k, key)
        self.prism([(a, c), (b, c), (b, d), (a, d)], h, k, key, **kw)

    def rod(self, p, q, radius, key, n=4, caps=False, end=None):
        a, b = Vector(p), Vector(q)
        v = (b-a).normalized()
        axis = Vector(UP if abs(v.z) < .95 else (0, 1, 0))
        side = v.cross(axis).normalized()
        plane = v.cross(side)
        ring = [side*cos((i+.5)*2*pi/n) + plane*sin((i+.5)*2*pi/n) for i in range(n)]
        first, last = [a+r*radius for r in ring], [b+r*(radius if end is None else end) for r in ring]
        for i in range(n):
            self.face([first[i-1], first[i], last[i], last[i-1]], key)
        if caps:
            tex = [(.5+.49*cos(i*2*pi/n), .5+.49*sin(i*2*pi/n)) for i in range(n)]
            self.face(first[::-1], key, uv=tex)
            self.face(last, key, uv=tex)

    def finish(self, images):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(list(self.vertices), [], self.faces)
        assert not mesh.validate(verbose=True)
        mesh.update()
        layer = mesh.uv_layers.new(name='Atlas')
        layer.data.foreach_set('uv', np.asarray(self.texcoords, dtype='float32').ravel())
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        tree = mat.node_tree
        shader = tree.nodes['Principled BSDF']
        shader.inputs['Roughness'].default_value = self.roughness
        shader.inputs['Metallic'].default_value = self.metallic
        for slot, image in zip(['Base Color', 'Emission Color'], images if self.intensity else images[:1]):
            node = tree.nodes.new('ShaderNodeTexImage')
            node.image = image
            tree.links.new(node.outputs['Color'], shader.inputs[slot])
        shader.inputs['Emission Strength'].default_value = self.intensity
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        count = sum(len(face)-2 for face in self.faces)
        print(f'{self.name}: {count:,} triangles')
        return count


stone = Batch('Limestone_and_paving', .82, .025)
steel = Batch('Oxide_red_steel_and_zinc', .45, .38)
glass = Batch('Daylight_glass', .21, .29)
lit = Batch('Museum_glow', .31, .13, 1.32)
batches = [stone, steel, glass, lit]


class Wall:
    """A run of wall. Horizontal distance reads left to right from outside."""
    def __init__(self, p, q):
        self.x, self.y = p
        a, b = q[0]-self.x, q[1]-self.y
        self.length = hypot(a, b)
        self.axis = a/self.length, b/self.length

    def point(self, t, depth):
        a, b = self.axis
        return self.x+a*t+b*depth, self.y+b*t-a*depth

    def panel(self, mesh, l, r, depth, h, k, key):
        x, y = self.point(l, depth)
        a, b = self.point(r, depth)
        mesh.face([(x, y, h), (a, b, h), (a, b, k), (x, y, k)], key)

    def box(self, mesh, l, r, back, front, h, k, key, **kw):
        ring = [self.point(t, v) for t, v in [(l, front), (r, front), (r, back), (l, back)]]
        mesh.prism(ring, h, k, key, **kw)


class Ground:
    """Read the local 10 m terrain grid used by sampleTri in src/streamer.js."""
    def __init__(self):
        root = ROOT / 'public/chunks'
        ref = json.loads((root / 'manifest.json').read_text())['origin']
        dx = (126.970322-ref['lon'])*ref['kx']
        dz = (ref['lat']-37.570495)*ref['kz']
        data = (root / 'height_-1_-1.bin').read_bytes()
        magic, version, tx, tz, cell, n, halo = struct.unpack_from('<4sHhhHHH', data)
        assert (magic, version, cell) == (b'HDEM', 1, 10)
        self.x0 = dz-tz*1000 + halo*cell
        self.y0 = dx-tx*1000 + halo*cell
        self.h = np.frombuffer(data, '<i2', count=n*n, offset=16).reshape((n, n))*.1
        cover = np.frombuffer(data, 'u1', count=n*n, offset=16+2*n*n).reshape((n, n))
        # This land-only site has no water cells with alternate diagonals.
        assert not np.any(cover[49:68, 28:45] == 3)
        self.offset = 0
        self.offset = self.height(0, 0)

    def grid(self, x, y):
        return (self.x0-x)/10, (self.y0-y)/10

    def height(self, x, y):
        a, b = self.grid(x, y)
        i, j = floor(a), floor(b)
        u, v = a-i, b-j
        p, q, r, s = self.h[i:i+2, j:j+2].ravel()
        h = p + (r-p)*u + (q-p)*v if u+v <= 1 else s + (q-s)*(1-u) + (r-s)*(1-v)
        return h-self.offset

    def pave(self, outline, key, lift=.046, mesh=stone):
        # Clip the design against both triangles of each terrain cell. Only the
        # central threshold behind the collision boundary uses level stairs.
        def clip(poly, axis):
            result = []
            for k, q in enumerate(poly):
                p = poly[k-1]
                a, b = axis(*p), axis(*q)
                if a*b < 0:
                    result.append(tuple(x+(y-x)*a/(a-b) for x, y in zip(p, q)))
                if b >= 0:
                    result.append(q)
            return result

        rows, cols = zip(*(self.grid(*p) for p in outline))
        for i in range(floor(min(rows)), floor(max(rows))+1):
            for j in range(floor(min(cols)), floor(max(cols))+1):
                x0, y0 = self.x0-i*10, self.y0-j*10
                poly = outline
                for axis in [lambda x, y: x0-x, lambda x, y: x-x0+10,
                             lambda x, y: y0-y, lambda x, y: y-y0+10]:
                    poly = clip(poly, axis)
                for direction in (1, -1):
                    patch = clip(poly, lambda x, y: direction*(x+y-x0-y0+10))
                    # A diagonal through a cell corner can return the same
                    # endpoint twice with sub-micron floating point differences.
                    patch = list(dict.fromkeys((round(x, 5), round(y, 5)) for x, y in patch))
                    if len(patch) < 3:
                        continue
                    xyz = [(x, y, self.height(x, y)+lift) for x, y in patch]
                    uv = [((x0-x)*.1, (y0-y)*.1) for x, y in patch]
                    mesh.face(xyz, key, UP, uv)

    def kerb(self, p, q, width=.25, height=.10):
        """Low sloped stone edging. Break at the grid lines and each diagonal."""
        px, py = p
        dx, dy = q[0]-px, q[1]-py
        length = hypot(dx, dy)
        breaks = {0, 1}
        sx, sy = -dy*width/length, dx*width/length
        for start, step, ref in [(px, dx, self.x0), (py, dy, self.y0),
                                 (px+py, dx+dy, self.x0+self.y0),
                                 (px+sx, dx, self.x0), (py+sy, dy, self.y0),
                                 (px+py+sx+sy, dx+dy, self.x0+self.y0)]:
            if step:
                a, b = sorted(((ref-start)/10, (ref-start-step)/10))
                for i in range(floor(a)+1, floor(b)+1):
                    breaks.add((ref-i*10-start)/step)
        profile = []
        for t in sorted(breaks):
            x, y = px+t*dx, py+t*dy
            z = self.height(x, y)
            profile.append([(x, y, z-.12), (x, y, z+height),
                            (x+sx, y+sy, self.height(x+sx, y+sy)+height)])
        for a, b in zip(profile, profile[1:]):
            stone.face([a[0], b[0], b[1], a[1]], 'joint')
            stone.face([a[1], b[1], b[2], a[2]], 'sawn')
            stone.face([a[2], b[2], b[0], a[0]], 'sill')


def plaza(ground):
    def apron(a, b, c, d, key='plaza'):
        ground.pave([(a, c), (b, c), (b, d), (a, d)], key)

    apron(-27, 24, -74, -45.72)
    ground.pave([(-27, -74), (-20, -87), (0, -87), (24, -74)], 'plaza')
    apron(-20, 0, -97, -87)
    apron(-36, -27, -65, -32.1)
    apron(-27, -22, -45.72, -36)
    # Grass backs the clock and the lawn end of the parallel paving strips.
    ground.pave([(-32, -95), (-20, -97), (-20, -87), (-27, -74), (-36, -78)], 'lawn', .028)
    ground.pave([(0, -97), (8, -90), (23, -74.57), (0, -87)], 'lawn', .028)
    # Follow the diagonal public approach from the road up to the entry.
    ground.pave([(-53, -61), (-50, -50), (-36, -50), (-36, -65)], 'plaza')
    for t in [-19, -7, 5, 17]:
        ground.pave([(t, -74), (t+.48, -74), (t+.48, -45.72), (t, -45.72)], 'run', .066)
    for y in [-69, -59, -49]:
        ground.pave([(-27, y), (24, y), (24, y+.38), (-27, y+.38)], 'run', .073)
    ground.pave([(-43, -61.9), (-43, -61.51), (-.19, -49.08), (.19, -49.36)], 'mark', .096)
    ground.pave([(-.19, -49.08), (.19, -49.36), (.19, -45.72), (-.19, -45.72)], 'dots', .096)
    # The line from the clock to the porch also closes the exposed paving lip.
    for points in [[(-36, -32.1), (-36, -50), (-50, -50), (-53, -61), (-36, -65),
                    (-27, -65), (-27, -74), (-20, -87), (-20, -97)],
                   [(0, -97), (0, -87), (24, -74), (24, -45.72)]]:
        for p, q in zip(points, points[1:]):
            ground.kerb(p, q)
    ground.kerb((-20, -97), (0, -97), .16, .055)
    # Flush fountain panel only. The map artwork is not reproduced.
    ground.pave([(-19, -82), (-10, -82), (-10, -74), (-19, -74)], 'sawn', .064)
    ground.pave([(-18.6, -81.6), (-10.4, -81.6), (-10.4, -74.4), (-18.6, -74.4)],
                'grid', .078, glass)
    # Paved court under the high link. Keep the west end free for park traffic.
    apron(-18.25, 18.22, -3.82, 17.63)
    apron(-18.25, 18.22, 17.63, 21.18, 'run')


def clock(ground):
    """Square clock face and vertical name on a dark shaft, static display."""
    x, y = -22.5, -96.5
    h = ground.height(x, y)
    stone.box(x-1.1, x+1.1, y-1.1, y+1.1, h-.55, h+.30, 'sawn', base=False)
    stone.box(x-1.05, x+1.05, y-1.05, y+1.05, h+.30, h+.65, 'bush', base=False)
    steel.box(x-.69, x+.69, y-.69, y+.69, h+.54, h+.85, 'iron')
    steel.box(x-.65, x+.65, y-.65, y+.65, h+.8, 3.50, 'coal')
    steel.box(x-.69, x+.69, y-.69, y+.69, 3.49, 3.57, 'silver')
    steel.box(x-.67, x+.67, y-.67, y+.67, 3.57, 4.91, 'tin')
    steel.box(x-.70, x+.70, y-.70, y+.70, 4.91, 4.95, 'silver')
    corners = [(x+i*.65, y+j*.65) for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    for i in range(4):
        w = Wall(corners[i-1], corners[i])
        w.panel(lit, .22, 1.08, .014, h+1.18, 3.13, 'tower')
        w.box(steel, .035, 1.265, .016, .058, 3.625, 4.855, 'shadow')
        w.panel(lit, .073, 1.227, .066, 3.663, 4.817, 'dial')


def beam(wall, x, low, high, radius=.21):
    """Flanges stand forward of the recessed web on the red steel piers."""
    wall.box(steel, x-radius, x+radius, -.22, .20, low, high, 'brick', base=False)
    for t in [x-radius, x+radius]:
        wall.box(steel, t-.032, t+.032, .171, .248, low, high, 'edge', omit=(2,), base=False)


def gallery(wall, layout, top, base=-2.3):
    """S solid, G inset divided glass, H half-glazed, L low windows, D door."""
    count = len(layout)
    span = wall.length/count
    joint = min(9.62, top*.565)
    for i in range(count+1):
        beam(wall, i*span, max(.3, base), top, .165)
    for h, k, key, depth in [
        (base, 2.0, 'base', -.06), (2.0, 2.19, 'sill', .01),
        (joint-.39, joint+.32, 'web', .12), (joint+.24, joint+.36, 'edge', .17),
        (top-.96, top, 'brick', .14), (top-.06, top+.09, 'edge', .24),
    ]:
        if k > base:
            mesh = stone if key in ('base', 'sill') else steel
            wall.box(mesh, 0, wall.length, -.37, depth, max(h, base), k, key)
    for i, kind in enumerate(layout):
        a, b = i*span+.14, (i+1)*span-.14
        if kind == 'D':
            # Bronze double door on a deeply shadowed service opening.
            c = (a+b)/2
            for dx in (-1, 1):
                x = c + .715*dx
                wall.box(steel, x-.71, x+.71, -.41, .037, base, 4.16, 'iron', base=False)
                wall.panel(glass, x-.61, x+.61, .046, 1.82, 3.91, 'coalglass')
                wall.box(steel, x-.58*dx-.022, x-.58*dx+.022, .043, .11, 1.15, 2, 'silver')
            wall.box(steel, c-1.61, c+1.61, -.14, .28, 4.1, 4.25, 'web')
        for row, (h, k) in enumerate([(2.18, joint-.32), (joint+.30, top-.89)]):
            h = max(h, base)
            if k <= h:
                continue
            opened = kind == 'G' or (kind in 'LD' and row == 0) or kind == 'H'
            cut = a if kind != 'H' else a+span*.43
            if not opened:
                middle = h + .37*(k-h)
                for low, high in [(h, middle), (middle, k)]:
                    wall.panel(stone, a, b, -.08, low, high, 'ashlar')
                wall.box(steel, a, b, -.11, -.025, middle-.105, middle+.105,
                         'brick', omit=(2,))
                continue
            if cut > a:
                wall.panel(stone, a, cut, -.07, h, k, 'ashlar')
            # Spread the transom shadow over the returns, not over the glass.
            for x in [cut, b]:
                wall.box(steel, x-.071, x+.071, -.37, .018, h, k,
                         'iron', cap=False, base=False)
            middle = h+(k-h)*.45
            for t in [h, middle, k-.11]:
                wall.box(steel, cut, b, -.38, .022, t, t+.108, 'iron', omit=(2,))
            split = 2 if b-cut > 4.4 else 1
            for part in range(split):
                l = cut+(b-cut)*part/split
                r = cut+(b-cut)*(part+1)/split
                for j, (z, z1) in enumerate([(h, middle), (middle, k)]):
                    warm = ((i*7 + row*11 + part*5 + j*3) % 8 in (1, 4, 7))
                    wall.panel(lit if warm else glass, l, r, -.30, z, z1, 'sash1' if warm else 'sash0')
                if part:
                    wall.box(steel, l-.047, l+.047, -.32, -.129, h, k, 'iron', cap=False, base=False)


def roof(a, b, c, d, top):
    """Recessed roof trays and metal parapet caps."""
    nx, ny = int((b-a)/8)+1, int((d-c)/9)+1
    for i in range(nx):
        for j in range(ny):
            stone.face([(a+(i+u)*(b-a)/nx, c+(j+v)*(d-c)/ny, top-.48)
                        for u, v in UV], 'roof')
    for x in [a, b]:
        steel.box(x-.11, x+.11, c, d, top-.53, top-.065, 'iron', base=False)
    for y in [c, d]:
        steel.box(a, b, y-.11, y+.11, top-.53, top-.07, 'iron', base=False)


def gallery_wings():
    # The outer returns descend in two steps towards the north-west annex.
    # No continuous slab spans the open western side of the plan.
    gallery(Wall((-49.58, -25.6), (-29.24, -25.6)), 'SHS', 17.58)
    gallery(Wall((-49.58, 24.12), (-49.58, -25.6)), 'SSLGSSS', 17.58)
    gallery(Wall((-18.42, 24.12), (-49.58, 24.12)), 'SHSS', 17.58)
    gallery(Wall((-18.42, -3.67), (-18.42, 24.12)), 'SGGH', 17.58)
    gallery(Wall((-29.24, -25.6), (-29.24, -38.34)), 'HS', 18.71)
    gallery(Wall((-18.42, -3.67), (-29.24, -3.67)), 'SS', 18.71, 17.55)
    roof(-49.58, -29.24, -25.6, -3.67, 17.58)
    roof(-49.58, -18.42, -3.67, 24.12, 17.58)

    # The low south pavilion steps out in front of the exhibition wall.
    a, b, c, d = -49.57, -29.27, -32.18, -25.59
    for p, q, spec in [((a, c), (b, c), 'SHD'), ((a, d), (a, c), 'S')]:
        w = Wall(p, q)
        step = w.length/len(spec)
        for i, kind in enumerate(spec):
            l, r = i*step, (i+1)*step
            w.panel(stone, l, r, -.12, -1.5, 7.55, 'ashlar')
            if kind != 'S':
                lo = 1.86 if kind == 'D' else 3.28
                w.box(steel, l+.44, r-.44, -.15, .02, lo, 6.85, 'iron')
                for j in range(3):
                    t = l+.5+(step-1)*j/3
                    w.panel(glass, t, t+(step-1)/3-.08, .041, lo+.09, 6.76, 'pane1')
            beam(w, l, .36, 7.56)
        beam(w, w.length, .36, 7.56)
        w.box(steel, 0, w.length, -.37, .23, 7.1, 7.8, 'brick')
    stone.box(a, b, c, d, 7.38, 7.74, 'stone')
    glass.box(a+.43, b-.43, c+.55, d, 7.74, 8.75, 'sash0')
    for i in range(13):
        x = a+.46+i*(b-a-.92)/12
        steel.box(x-.047, x+.047, c+.49, c+.55, 7.74, 8.75, 'iron')
    steel.box(a+.08, b-.08, c+.34, d, 8.71, 8.9, 'silver')
    for pair in [[(a, c), (b, c)], [(b, c), (b, d)], [(b, d), (a, d)], [(a, d), (a, c)]]:
        pts = [(x, y, 8.9) for x, y in pair]
        pts.extend([(x+(3 if x == a else -3), (c+d)/2, 10.12) for x, y in pair[::-1]])
        if pts[2] == pts[-1]:
            pts.pop()
        steel.face(pts, 'zinc', UP)

    # The west court is a through space below the link.
    gallery(Wall((18.38, -3.67), (-18.42, -3.67)), 'HGDGH', 18.71)
    gallery(Wall((29.24, -38.34), (29.24, -10.22)), 'HSSL', 18.71)
    gallery(Wall((18.38, -3.67), (18.38, 45.90)), 'SGGHSSG', 15.4)
    gallery(Wall((64.81, 45.90), (18.38, 45.90)), 'SSHSGS', 15.4)
    gallery(Wall((64.81, -10.22), (64.81, 45.90)), 'SSGSLGSS', 15.4)
    gallery(Wall((29.24, -10.22), (64.81, -10.22)), 'SHGSS', 15.4)
    gallery(Wall((29.24, -10.22), (29.24, -3.67)), 'S', 18.71, 15.36)
    gallery(Wall((29.24, -3.67), (18.38, -3.67)), 'SS', 18.71, 15.36)
    roof(18.38, 29.24, -3.67, 45.90, 15.4)
    roof(29.24, 64.81, -10.22, 45.90, 15.4)
    roof(-29.24, 29.24, -38.34, -3.67, 18.71)


def link():
    """Triangulated elevated crosswalk. Keep the yard open at grade."""
    a, b = -18.54, 18.52
    y0, y1 = 14.10, 17.24
    steel.box(a, b, y0, y1, 10.24, 10.65, 'iron', omit=(1, 3))
    steel.box(a, b, y0, y1, 14.22, 14.46, 'tin', omit=(1, 3))
    for side, y in [(-1, y0), (1, y1)]:
        for h in [10.29, 14.10]:
            steel.box(a, b, y-.105, y+.105, h, h+.235, 'brick', omit=(1, 3))
        for i in range(10):
            x, r = a+i*(b-a)/10, a+(i+1)*(b-a)/10
            j, k = (x, r) if i % 2 else (r, x)
            steel.rod((j, y, 10.5), (k, y, 14.18), .145, 'brick')
            steel.box(x-.067, x+.067, y-.065, y+.065, 10.48, 14.1, 'brick',
                      cap=False, base=False)
            p = y-.23*side
            mesh, key = (lit, 'sash1') if i % 3 == 1 else (glass, 'sash0')
            mesh.face([(x, p, 10.47), (r, p, 10.47), (r, p, 14.22), (x, p, 14.22)],
                      key, (0, side, 0))


def vaulted_pair(a, b, y0, y1, roofline, rise):
    """Two quarter cylinders face each other across a narrow glazed slot."""
    count = max(1, round((y1-y0)/8))
    span = (y1-y0)/count
    width = min((b-a)*.345, 3.55)
    for x, side in [(a+width, -1), (b-width, 1)]:
        def arc(i, y, off=0):
            t = i*pi/16
            return (x+side*(width+off)*cos(t), y, roofline-.41+(rise+off)*sin(t))

        for j in range(count):
            p = y0+j*span
            q = p+span
            for i in range(8):
                steel.face([arc(i, p), arc(i+1, p), arc(i+1, q), arc(i, q)],
                           'zinc', (side, 0, 1))
            # Inset high side glass in the shadow of the metal coping.
            for k in range(3):
                l, r = p+k*span/3, p+(k+1)*span/3
                t = x+.065*side
                lo, hi = roofline-.42, roofline+rise-.52
                glass.face([(t, l, lo), (t, r, lo), (t, r, hi), (t, l, hi)],
                           'pane1', (-side, 0, 0))
                steel.box(x-.09, x+.09, l-.052, l+.052, lo, hi, 'iron', cap=False, base=False)
        steel.box(x-.14, x+.14, y0, y1, roofline+rise-.57, roofline+rise-.35, 'tin')
        for j in range(count+1):
            y = y0 + j*span
            for i in range(8):
                steel.face([arc(i, y-.065, .037), arc(i+1, y-.065, .037),
                            arc(i+1, y+.065, .037), arc(i, y+.065, .037)],
                           'tin', (side, 0, 1))
        for y, out in [(y0, -1), (y1, 1)]:
            corners = [(x, y, roofline-.44)] + [arc(i, y) for i in range(9)]
            uv = [(.04, .05)] + [(.04+.92*cos(i*pi/16), .05+.90*sin(i*pi/16)) for i in range(9)]
            stone.face(corners, 'sawn', (0, out, 0), uv)


def skylights():
    vaulted_pair(-28.98, -14.89, -37.63, -4.26, 18.71, 4.09)
    vaulted_pair(14.89, 28.98, -37.63, -4.26, 18.71, 4.09)
    vaulted_pair(-31.62, -18.97, -3.49, 23.56, 17.58, 3.29)
    vaulted_pair(-47.99, -35.60, -24.92, 23.56, 17.58, 2.84)
    vaulted_pair(18.81, 29.62, -3.49, 45.37, 15.4, 2.89)
    vaulted_pair(32.61, 45.92, -9.65, 45.37, 15.4, 2.88)
    vaulted_pair(48.41, 61.74, -9.65, 45.37, 15.4, 2.88)
    # Short gabled monitors in four groups above the lobby.
    for x in [-12.36, -7.74, -4.47, 4.47, 7.74, 12.36]:
        for j in range(4):
            lo, hi = -36.43+j*7.4, -29.34+j*7.4
            steel.box(x-1.56, x+1.56, lo, hi, 18.21, 18.54, 'tin', base=False)
            glass.box(x-1.35, x+1.35, lo+.1, hi-.1, 18.54, 19.53, 'sash0', base=False)
            for direction in (-1, 1):
                q = x+direction*1.57
                steel.face([(q, lo, 19.53), (q, hi, 19.53), (x, hi, 20.18), (x, lo, 20.18)],
                           'darkroof', UP)
                steel.box(q-.043, q+.043, lo, hi, 19.44, 19.58, 'iron', base=False)
            for t, sense in [(lo, -1), (hi, 1)]:
                steel.face([(x-1.57, t, 19.53), (x+1.57, t, 19.53), (x, t, 20.18)],
                           'iron', (0, sense, 0))


def east_front():
    # Eight bays across the upper floor. The four central bays have a
    # four-light sash with a pair of small opening vents over the middle.
    w = Wall((0, -38.34), (29.24, -38.34))
    for i in range(-4, 5):
        beam(w, i*7.31, -1.36 if abs(i) > 2 else .79, 18.73)
    for h, k, key, depth in [
        (9.24, 10.12, 'brick', .20), (10.08, 10.21, 'edge', .24),
        (17.64, 18.69, 'brick', .10), (18.62, 18.79, 'edge', .235),
    ]:
        w.box(steel, -29.24, 29.24, -.50, depth, h, k, key)
    for i in range(-4, 4):
        l, r = i*7.31+.17, (i+1)*7.31-.17
        if i in (-4, 3):
            sign = -1 if i < 0 else 1
            split = (l+r)/2
            a, b, c, d = (l, split, split, r) if sign == -1 else (split, r, l, split)
            w.panel(stone, a, b, -.17, -2.4, 17.7, 'ashlar')
            for h, k in [(1, 4.2), (4.2, 9.52), (9.62, 12.34), (12.34, 17.71)]:
                w.panel(glass, c, d, -.32, h, k, 'grid')
                w.box(steel, c, d, -.39, -.05, h, h+.13, 'iron')
                if h in (4.2, 12.34):
                    w.box(steel, a, b, -.18, .01, h, h+.27, 'brick')
            for t in [c, (c+d)/2, d]:
                w.box(steel, t-.056, t+.056, -.36, -.14, 1, 17.7, 'iron', base=False, cap=False)
            w.box(stone, c, d, -.42, .01, -2.1, 1.15, 'base')
        elif i in (-3, 2):
            w.panel(stone, l, r, -.11, 10.12, 12.34, 'ashlar')
            w.panel(stone, l, r, -.11, 12.33, 17.7, 'ashlar')
            w.box(steel, l, r, -.14, .016, 12.2, 12.49, 'brick')
        else:
            span = (r-l)/4
            for j in range(4):
                a, b = l+j*span, l+(j+1)*span
                for row, (h, k) in enumerate([(10.12, 12.3), (12.3, 15.47), (15.47, 17.72)]):
                    # The top row is mostly dark after hours.
                    tone = [[4, 5, 4, 2], [5, 6, 5, 4], [1, 2, 2, 0]][row][(i+j) % 4]
                    w.panel(lit if tone >= 2 else glass, a, b, -.36, h, k, 'pane'+str(tone))
                if j in (1, 2):
                    w.box(steel, a, b, -.38, -.154, 16.47, 16.56, 'iron', omit=(2,))
                    w.box(steel, a+.06, b-.06, -.33, -.154, 17.49, 17.61, 'tin', omit=(2,))
            for j in range(5):
                x = l+j*span
                w.box(steel, x-.068, x+.068, -.42, -.084, 10.08, 17.78, 'iron',
                      cap=False, base=False)
            for h in (10.16, 12.26, 15.4, 17.57):
                w.box(steel, l, r, -.41, -.053, h, h+.12, 'iron', omit=(2,))
            w.box(steel, l, r, -.16, .01, 12.17, 12.47, 'web')

    # Bronze vestibule and full-height upper lobby panes.
    for i in range(-2, 2):
        l, r = 7.31*i+.168, 7.31*(i+1)-.168
        mid = (l+r)/2
        for j in range(3):
            a, b = l+j*(r-l)/3, l+(j+1)*(r-l)/3
            w.panel(lit, a, b, -.21, 4.45, 9.30, 'lobby'+str((i+j) % 4))
            w.box(steel, a-.03, a+.062, -.25, -.066, 4.38, 9.4, 'iron', cap=False, base=False)
        w.box(steel, l, r, -.3, .024, 3.84, 4.52, 'web')
        if i in (-1, 0):
            w.panel(lit, mid-1.73, mid+1.73, .041, 3.91, 4.42, 'threshold')
        for j in range(6):
            a, b = l+(r-l)*j/6, l+(r-l)*(j+1)/6
            w.box(steel, a, b, -.22, -.033, .80, 3.85, 'bronze', base=False)
            w.panel(lit, a+.053, b-.054, -.016, .98, 3.75, 'lobby'+str((j+i+1) % 4))
            w.panel(steel, a+.055, b-.055, -.009, 2.12, 2.17, 'silver')
            if j in (2, 3):
                x = b-.13 if j == 2 else a+.13
                w.box(steel, x-.023, x+.023, .046, .095, 1.45, 2.50, 'brass')
                for h in (1.55, 2.4):
                    w.box(steel, x-.032, x+.032, -.036, .062, h, h+.04, 'brass')
    w.box(stone, -14.65, 14.65, -.48, .06, -2.2, .84, 'base', base=False)
    w.box(steel, -14.65, 14.65, -.33, .12, 9.07, 9.34, 'web')
    w.box(steel, -14.65, 14.65, -.38, .14, 4.42, 4.55, 'brick')


def planter(x, y, h):
    """Low ceramic bowl with three clustered plants. Inside the entrance bounds."""
    stone.rod((x, y, h), (x, y, h+.45), .38, 'shadow', 10, end=.62)
    stone.rod((x, y, h+.44), (x, y, h+.50), .64, 'joint', 10, True)
    for i in range(3):
        a = i*2*pi/3
        p, q = x+.25*cos(a), y+.24*sin(a)
        stone.rod((p, q, h+.48), (p, q, h+.85+.07*i), .31,
                  'fern' if i % 2 else 'leaves', 5, True, .19)
        for j in range(2):
            s, t = p+sin(j*4+i)*.13, q+cos(j*4+i)*.15
            stone.rod((s, t, h+.81+.07*i), (s, t, h+.93+.07*i), .073,
                      'flower' if i+j != 2 else 'blossom', 4, True, .043)


def porch():
    # Six spans at ground level, full-height stone abutments bookend the porch.
    # Columns are kept inside the east edge of the existing solid footprint.
    front = Wall((0, -45.62), (1, -45.62))
    for j, side in enumerate((-1, 1)):
        a, b = sorted((side*21.90, side*14.62))
        stone.box(a, b, -45.53, -38.11, -2.2, 9.68, 'reveal', base=False)
        for x in (a, b):
            beam(front, x, -1.73, 10.24)
        for h in [1.31, 4.23]:
            steel.box(a-.03, b+.03, -45.58, -38.42, h, h+.26, 'brick', omit=(0, 2))
        front.box(steel, a, b, -.111, .016, -.64, 9.32, 'web', base=False)
        low = 1.72 if side < 0 else .12
        front.box(steel, a+.26, b-.26, -.024, .078, low, 9.04, 'silver')
        front.panel(lit, a+.315, b-.315, .094, low+.062, 8.985, 'banner'+str(j))
        for k in range(4):
            x = a+1.25+1.57*k
            steel.rod((x, -45.8, 9.29), (x, -45.97, 9.14), .038, 'iron')
            steel.box(x-.183, x+.183, -45.995, -45.87, 9.035, 9.155, 'iron')
            lit.box(x-.133, x+.133, -45.963, -45.9, 9.01, 9.041, 'lamp', cap=False)

    # Pressed metal valance, flush dark sign, flashing and a luminous ceiling.
    steel.box(-22.08, 22.08, -45.78, -38.31, 9.18, 10.18, 'brick')
    steel.box(-22.15, 22.15, -45.89, -38.36, 10.13, 10.26, 'edge')
    steel.box(-21.77, 21.77, -45.53, -38.64, 10.26, 10.31, 'darkroof', base=False)
    front.box(steel, -14.5, 14.5, .11, .21, 9.12, 10.03, 'iron')
    front.panel(lit, -3.5, 3.5, .225, 9.135, 10.02, 'title')
    for x in (-7.31, 7.31):
        beam(front, x, -1.55, 10.13, .255)
        steel.box(x-.232, x+.232, -45.37, -45.12, -1.55, 9.17, 'web', cap=False, base=False)
        stone.box(x-.35, x+.35, -45.956, -45.065, -1.57, .921, 'base', base=False)
        steel.box(x-.364, x+.364, -45.97, -45.06, .92, .992, 'iron')
    for i in range(-2, 2):
        a, b = 7.31*i, 7.31*(i+1)
        stone.face([(a, -38.25, 9.165), (b, -38.25, 9.165),
                    (b, -45.78, 9.165), (a, -45.78, 9.165)], 'soffit')
        for dx in (1.3, 3.65, 6.0):
            for y in (-44.6, -42.2, -39.8):
                x = a+dx
                steel.box(x-.135, x+.135, y-.135, y+.135, 9.12, 9.18, 'iron', cap=False)
                lit.face([(x+(u-.5)*.171, y+(v-.5)*.171, 9.109) for u, v in UV], 'lamp', DOWN)

    # The slope falls to the right. Lower treads die into the terrain as they
    # reach the south abutment. The player approaches over the draped paving.
    stone.box(-14.7, 14.7, -42.14, -38.17, -1.6, .84, 'sawn', base=False)
    for i in range(11):
        y = -42.14-i*.34
        h = .84-.162*i
        stone.box(-14.6, 14.6, y-.34, y, -1.61, h, 'sawn', omit=(2,), base=False)
        stone.box(-14.61, 14.61, y-.362, y-.29, h-.045, h+.01, 'coping', omit=(2,))
    for x in [-10.8, -3.64, 3.64, 10.8]:
        planter(x, -41.2, .84)
    for side in [-1, 1]:
        x = side*13.86
        for i in range(5):
            y = -45.53+i*.83
            h = -.72+i*.394
            steel.rod((x, y, h), (x, y, h+.91), .054, 'tin')
        steel.rod((x, -45.59, .157), (x, -42.1, 1.822), .066, 'silver', caps=True)


def roof_letters():
    """Plain type on metal rails above the south gallery."""
    curve = bpy.data.curves.new('Roof letters', 'FONT')
    curve.font = bpy.data.fonts.load(FONT)
    curve.body, curve.space_character, curve.resolution_u = NAME, 1.11, 2
    obj = bpy.data.objects.new('Text jig', curve)
    bpy.context.collection.objects.link(obj)
    sample = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    data = sample.to_mesh()
    xs, ys = zip(*[(v.co.x, v.co.y) for v in data.vertices])
    scale = 12/(max(xs)-min(xs))
    for face in data.polygons:
        if face.area < 1e-8:
            continue
        coords = [(-43.80 + (xs[i]-min(xs))*scale, -25.45, 18.10+(ys[i]-min(ys))*scale)
                  for i in face.vertices]
        lit.face(coords, 'type', (0, -1, 0))
    sample.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)
    for y in [18.27, 19.34]:
        steel.box(-43.91, -31.65, -25.35, -25.25, y, y+.058, 'iron')
    for x in [-43.34, -41.21, -39.05, -37.01, -34.94, -32.89]:
        steel.box(x-.039, x+.039, -25.31, -25.24, 17.06, 19.39, 'iron', cap=False, base=False)


def tram_window(w, a, b, h, k, depth, divide=True):
    """A cream reveal and rounded upper corners on the old car's sash."""
    def rounded(mesh, l, r, height, top, front, key):
        radius = min(.12, (r-l)*.27)
        points = [(l, height), (r, height)]
        for c, start in [(r-radius, 0), (l+radius, pi/2)]:
            for i in range(4):
                t = start+i*pi/6
                points.append((c+radius*cos(t), top-radius*(1-sin(t))))
        mesh.face([(*w.point(t, front), z) for t, z in points], key,
                  uv=[((t-l)/(r-l), (z-height)/(top-height)) for t, z in points])

    rounded(steel, a, b, h, k, depth+.014, 'rim')
    rounded(glass, a+.033, b-.033, h+.052, k-.028, depth+.022, 'coalglass')
    if divide:
        y = h+(k-h)*.615
        w.box(steel, a, b, depth+.021, depth+.051, y, y+.037, 'ivory',
              omit=(1, 2, 3))


def streetcar():
    """381. The diagonal trackbed follows the axis of Saemunan-ro."""
    for batch in batches:
        batch.pose = (-61.7, -66.5, cos(.66), sin(.66))
    x, y, h = 0, 0, -1.73
    stone.box(-3.36, 3.36, -8.96, 8.96, -2.34, h-.125, 'base', base=False)
    stone.box(-3.33, 3.33, -8.92, 8.92, h-.13, h, 'sawn', base=False)
    for i in range(3):
        stone.face([(x+(u-.5)*5.83, y-8.73+5.82*(i+v), h+.012)
                    for u, v in UV], 'base')
    for d in (-.63, .63):
        steel.box(x+d-.072, x+d+.072, y-8.38, y+8.38, h+.006, h+.053, 'iron', base=False)
        steel.box(x+d-.032, x+d+.032, y-8.38, y+8.38, h+.052, h+.074, 'tin', base=False)

    # Cut away the skirt over both bogies so the wheels and axle boxes read.
    steel.box(x-.93, x+.93, y-5.58, y+5.58, h+.57, h+1.03, 'coal')
    for station in (-3.43, 3.43):
        yc = y+station
        steel.box(x-1.01, x+1.01, yc-1.33, yc+1.33, h+.34, h+.67, 'shadow')
        for side in (-1, 1):
            for axis in (-.79, .79):
                c = yc+axis
                steel.rod((x+.56*side, c, h+.41), (x+.77*side, c, h+.41),
                          .342, 'rubber', 12, True)
                steel.rod((x+.77*side, c, h+.41), (x+1.046*side, c, h+.41),
                          .179, 'iron', 8, True)
                steel.rod((x+1.04*side, c, h+.41), (x+1.09*side, c, h+.41),
                          .094, 'tin', 8, True)
            xx = x+side*1.025
            for j in range(4):
                z = h+.39+j*.069
                steel.box(xx-.042, xx+.042, yc-.38, yc+.38, z, z+.041, 'iron')
    # Polygonal rounded ends. Short corner facets sit under the cream belt.
    ring = [(x+dx, y+dy) for dx, dy in [
        (-1.21, -5.95), (-1.04, -6.24), (-.47, -6.47), (.47, -6.47),
        (1.04, -6.24), (1.21, -5.95), (1.21, 5.95), (1.04, 6.24),
        (.47, 6.47), (-.47, 6.47), (-1.04, 6.24), (-1.21, 5.95)]]
    steel.face([(a, b, h+.773) for a, b in ring], 'tealShade', DOWN,
               [(.5, .5)]*len(ring))
    for i in range(len(ring)):
        p, q = ring[i-1], ring[i]
        w = Wall(p, q)
        length = w.length
        for lo, hi, key, depth in [
            (.77, 1.665, 'teal', 0), (1.665, 1.75, 'rim', .023),
            (1.75, 3.16, 'ivory', 0), (3.16, 3.48, 'ivory', .007),
            (3.48, 3.54, 'rim', .024),
        ]:
            w.panel(steel, 0, length, depth, h+lo, h+hi, key)
        for z in [1.71, 3.13]:
            w.box(steel, 0, length, -.018, .042, h+z, h+z+.047, 'rim', omit=(1, 2, 3))
        if length < 2:
            w.panel(steel, 0, length, 0, h+.38, h+.77, 'teal')
            w.box(steel, 0, length, -.03, .11, h+.41, h+.62, 'tealEdge', omit=(2,))
            if length < .40:
                continue
            tram_window(w, .053, length-.053, h+1.785, h+3.115, .01, False)
            if length > .8:
                w.panel(steel, .039, length-.039, .026, h+3.175, h+3.46, 'destination')
                w.panel(steel, .178, length-.178, .028, h+1.391, h+1.634, 'number')
                # Cream windshield channel and dark, angled wiper arm.
                for t in [.053, length-.053]:
                    w.box(steel, t-.026, t+.026, .019, .055, h+1.758, h+3.14, 'rim')
                for a, b, lo, hi, r in [(.46, .67, 1.81, 2.43, .016), (.62, .77, 2.17, 2.82, .019)]:
                    steel.rod((*w.point(a, .073), h+lo), (*w.point(b, .073), h+hi), r, 'rubber')
                w.box(steel, .35, .59, .111, .13, h+.48, h+.54, 'black', omit=(2,))
                for d0, d1, radius, mesh, key in [
                    (0, .114, .211, steel, 'black'), (.12, .153, .151, steel, 'silver'),
                    (.153, .18, .115, lit, 'lamp'),
                ]:
                    p = (*w.point(.47, d0), h+1.095)
                    q = (*w.point(.47, d1), h+1.095)
                    mesh.rod(p, q, radius, key, 12, True)
            continue

        # One narrow cab light, passenger sashes and two double-leaf doors.
        for l, r in [(0, 1.1), (4.04, 7.89), (10.71, length)]:
            w.box(steel, l, r, -.22, 0, h+.315, h+.773, 'teal', cap=False)
        for start, stop, n in [(.032, .54, 1), (.59, 5.10, 5), (6.51, 10.54, 5)]:
            step = (stop-start)/n
            for j in range(n):
                a, b = start+step*j, start+step*(j+1)
                tram_window(w, a+.034, b-.032, h+1.792, h+3.116, .006)
            if n > 1:
                p, q = [(*w.point(t, .078), h+2.113) for t in [start, stop]]
                steel.rod(p, q, .018, 'rim', 5)
                for t in [start, (start+stop)/2, stop]:
                    w.box(steel, t-.021, t+.021, .02, .086, h+2.09, h+2.14, 'rim')
        w.panel(steel, 6.85, 7.48, .018, h+1.15, h+1.424, 'number')
        for left, right in [(5.16, 6.45), (10.60, 11.85)]:
            mid = (left+right)/2
            w.box(steel, left, right, -.03, .045, h+.32, h+3.147, 'tealShade')
            for l, r in [(left, mid), (mid, right)]:
                w.box(steel, l+.012, r-.012, .039, .061, h+.48, h+1.758, 'teal')
                w.panel(steel, l+.083, r-.083, .073, h+.606, h+1.61, 'tealShade')
                w.box(steel, l+.012, r-.012, .039, .065, h+1.745, h+3.14, 'ivory')
                tram_window(w, l+.082, r-.082, h+1.807, h+3.08, .064, False)
            w.box(steel, left, right, .012, .107, h+.427, h+.484, 'tin')
            for t in (left+.15, right-.15):
                w.box(steel, t-.02, t+.02, .067, .096, h+.71, h+1.10, 'tealEdge')

    # The convex roof runs down over the rounded ends. The trolley bow is
    # triangulated from two pairs of legs, with the contact bar across the top.
    for i in range(10):
        a, b = pi*i/10, pi*(i+1)/10
        for dy, dy1, scale, scale1 in [(-6.47, -5.93, .39, 1), (-5.93, 5.93, 1, 1),
                                       (5.93, 6.47, 1, .39)]:
            def profile(angle, offset, scale):
                return (x+1.24*scale*cos(angle), y+offset, h+3.535+.267*scale*sin(angle))
            steel.face([profile(a, dy, scale), profile(b, dy, scale),
                        profile(b, dy1, scale1), profile(a, dy1, scale1)], 'darkroof', UP)
    for side in (-1, 1):
        t = y+6.47*side
        steel.face([(x-.49, t, h+3.52), (x+.49, t, h+3.52), (x, t, h+3.66)],
                   'iron', (0, side, 0))
    for d in [-4.7, -3.7, 3.3]:
        steel.box(x-.39, x+.39, y+d, y+d+.34, h+3.758, h+3.868, 'iron')
        for j in range(4):
            t = y+d+.068*j
            steel.box(x-.356, x+.356, t, t+.033, h+3.867, h+3.892, 'coal', base=False)
    steel.box(x-.37, x+.37, y-.45, y+.45, h+3.774, h+3.964, 'coal')
    for side in [-1, 1]:
        leg = (x+.27*side, y+.18, h+3.96)
        pivot = (x+.43*side, y+.78, h+4.51)
        tip = (x+.71*side, y-.19, h+5.36)
        steel.rod(leg, pivot, .041, 'coal')
        steel.rod(pivot, tip, .026, 'coal')
        steel.rod((x+.27*side, y-.19, h+3.96), pivot, .019, 'coal')
    for width, t, height, r in [(.44, .78, 4.51, .029), (.79, -.19, 5.36, .052)]:
        steel.rod((x-width, y+t, h+height), (x+width, y+t, h+height), r, 'black', caps=True)
    for batch in batches:
        batch.pose = None


def main():
    target = Path(sys.argv[sys.argv.index('--')+1]).resolve()
    target.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ground = Ground()
    with TemporaryDirectory(dir=target.parent) as scratch:
        textures = atlas(Path(scratch))
        plaza(ground)
        clock(ground)
        gallery_wings()
        link()
        skylights()
        east_front()
        porch()
        roof_letters()
        streetcar()
        total = sum(batch.finish(textures) for batch in batches)
        print(f'Museum: {total:,} triangles, ground at {ground.offset:.3f} m')
        bpy.ops.export_scene.gltf(
            filepath=str(target), export_format='GLB', export_yup=True,
            export_apply=True, export_materials='EXPORT', export_texcoords=True,
            export_image_format='AUTO', export_normals=True, export_tangents=False,
            export_cameras=False, export_lights=False, export_animations=False)


if __name__ == '__main__':
    main()
