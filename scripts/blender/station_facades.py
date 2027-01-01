"""Shared centimetre-scale joinery and one-sheet export for station landmarks.

Local units are metres in the existing game frame (+Y up, +Z towards the
street). Only the GLB needs to be shipped. The atlas and night masks are
drawn here from primitives, with no photographic textures or font files.
Run a gen_*.py entry point from the repository root with Blender, Pillow
and the repository's gltfpack. Optional arguments after -- are the output
GLB and an editable Blender file.
"""
from math import hypot, pi
from pathlib import Path
from random import Random
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw
from station_coex import Layer, SIZE, UP, UV, direction, frame


def mix(a, b, f):
    return tuple(round(v+(w-v)*f) for v, w in zip(a, b))


def scale(rgb, f):
    return tuple(max(0, min(255, round(v*f))) for v in rgb)


def gradient(d, bounds, top, bottom):
    x, y, r, b = bounds
    for j in range(y, b+1):
        d.line((x, j, r, j), mix(top, bottom, (j-y)/(b-y)))


def region(key, x, y, w, h, pad=1):
    UV[key] = x+pad, y+pad, w-pad*2, h-pad*2


def lobby(im):
    """Wide perspective, with a continuous interior behind a bank of panes."""
    rng = Random(412)
    tile = Image.new('RGB', (384, 256))
    d = ImageDraw.Draw(tile)
    # Warm recessed ceiling and clerestory light. The reflection is cooled
    # separately for daylight. The night layer keeps the light behind the glass.
    gradient(d, (0, 0, 383, 237), (38, 39, 39), (144, 116, 83))
    for i in range(-3, 11):
        x = i*54
        d.line((x, 0, 185+(x-185)*.39, 78), (39, 37, 35), 2)
        for y in (15, 51, 69):
            u = round(185+(x-185)*(1-y/132))
            d.line((u-5, y, u+6, y), (251, 227, 193), 2)
    gradient(d, (0, 78, 383, 87), (230, 211, 175), (107, 90, 69))
    gradient(d, (0, 88, 383, 205), (142, 117, 93), (91, 80, 68))
    for x in range(0, 384, 11):
        d.line((x, 88, x, 205), (66, 53, 41))
    for x in (57, 170, 209, 324):
        d.rectangle((x, 110, x+34, 205), fill=(39, 38, 37), outline=(161, 150, 131))
        d.line((x+17, 116, x+17, 200), (70, 63, 59))
        d.line((x+13, 103, x+21, 103), (245, 216, 178), 2)
    gradient(d, (0, 206, 383, 255), (111, 95, 77), (36, 37, 40))
    for i in range(20):
        x = i*23-12
        d.line((x, 206, x+(x-183)*.6, 255), (67, 65, 60))
    for y in (212, 223, 239):
        d.line((0, y, 383, y), (88, 82, 75))
    for x in (28, 134, 267, 368):
        gradient(d, (x, 58, x+19, 219), (202, 191, 170), (123, 108, 93))
        d.rectangle((x+14, 58, x+19, 219), (87, 78, 66))
        gradient(d, (x, 220, x+19, 249), (144, 119, 87), (59, 52, 49))
    for x in (-21, 279):
        d.rectangle((x, 170, x+112, 219), (69, 59, 45))
        for u in range(x+2, x+112, 4):
            d.line((u, 172, u, 216), (102, 78, 56))
        d.line((x, 173, x+112, 173), (247, 198, 133), 3)
        d.rectangle((x+31, 158, x+54, 169), (26, 28, 29))
    reflection = Image.new('RGB', tile.size)
    rd = ImageDraw.Draw(reflection)
    gradient(rd, (0, 0, 383, 255), (53, 75, 92), (167, 197, 212))
    for x, width, y in [(-2, 71, 58), (68, 65, 13), (132, 38, 119),
                        (166, 87, 95), (254, 104, 44), (354, 32, 0)]:
        rd.rectangle((x, y, x+width, 205), (65, 84, 99))
        for k in range(y+3, 197, 12):
            rd.rectangle((x+2, k, x+width-6, k+8), (36, 56, 68))
            for u in range(x+3, x+width-7, 13):
                rd.line((u, k, u, k+8), (79, 94, 104))
    for x in (78, 248, 309):
        rd.line((x, 158, x-6, 221), (39, 46, 46), 3)
        for i in range(70):
            u, v, r = x+rng.randrange(-26, 26), rng.randrange(120, 174), rng.randint(4, 9)
            rd.ellipse((u-r, v-r, u+r, v+r), fill=rng.choice([(52, 74, 62), (68, 88, 74)]))
    for night in (False, True):
        x = 384*night
        im.paste(tile if night else Image.blend(tile, reflection, .61), (x, 768))
        region('hall-night' if night else 'hall', x, 768, 384, 256, 2)
        for i in range(3):
            region(('inside' if night else 'shop')+str(i), x+128*i, 768, 128, 256, 2)


def sheet():
    UV.clear()
    im = Image.new('RGB', (SIZE, SIZE), (26, 31, 38))
    lobby(im)
    d = ImageDraw.Draw(im)
    palette = {
        'limestone': (214, 211, 201), 'ash': (156, 156, 152), 'coal': (45, 53, 61),
        'aluminium': (199, 207, 213), 'nickel': (135, 149, 158), 'steel': (72, 85, 96),
        'porcelain': (236, 234, 226), 'lamp': (255, 229, 181), 'dark': (23, 30, 34),
        'zinc': (105, 112, 119), 'soffit': (179, 173, 158), 'granite': (115, 116, 116),
    }
    for i, (key, rgb) in enumerate(palette.items()):
        x, y = 768+i%4*64, 768+i//4*64
        d.rectangle((x, y, x+63, y+63), rgb)
        region(key, x, y, 64, 64, 24)
    # Roof grilles and ceramic tile joints.
    for x, key, col in [(768, 'grille', (72, 82, 87)), (896, 'paving', (162, 160, 155))]:
        d.rectangle((x, 960, x+127, 1023), col)
        for y in range(960, 1024, 6 if key == 'grille' else 32):
            d.line((x, y, x+127, y), scale(col, .48))
            d.line((x, y+1, x+127, y+1), scale(col, 1.24))
        for u in range(x, x+128, 32):
            d.line((u, 960, u, 1023), scale(col, .69))
        region(key, x, 960, 128, 64, .5)
    return im


def edges(x, z, w, d):
    for i, (u, v, length) in enumerate([(0, d/2, w), (w/2, 0, d), (0, -d/2, w), (-w/2, 0, d)]):
        yield frame(x+u, z+v, i*pi/2), length


def panel(layer, p, a, b, y, top, v, key, lit=None, uv=None, uv2=None):
    layer.panel([p(a, y, v), p(b, y, v), p(b, top, v), p(a, top, v)],
                direction(p), key, uv=uv, lit=lit, uv2=uv2)


def beam(layer, p, a, y, b, top, v, width, depth, key):
    """Square rail or inclined frame, including its end cuts."""
    length = hypot(b-a, top-y)
    s, c = (top-y)/length, (b-a)/length
    def rail(x, h, z):
        return p(a+c*x-s*h, y+s*x+c*h, v+z)
    layer.box(length/2, -width/2, 0, length, width, depth, key, rail)


class Building:
    def __init__(self, name, light=1.15):
        self.name = name
        self.extra = []
        self.hosts = []
        self.tex = sheet()
        self.stone = Layer('Masonry', .66, .03)
        self.trim = Layer('Window frames', .34, .32)
        self.glass = Layer('Sky glazing', .24, .04, light)
        self.lamp = Layer('Recessed lights', .37, .1, 1.55)

    def lobby(self, p, w, lo, hi, bays, rows=1, z=0, bars='steel'):
        """Glass behind the posts. Keep real depth at the corners of the shop windows."""
        for j in range(rows):
            y = lo+(hi-lo)*j/rows
            top = lo+(hi-lo)*(j+1)/rows
            banks = max(1, round(w/15))
            for i in range(banks):
                u = w*(i/banks-.5)
                a, e = (0, 1) if (i+j)%2 == 0 else (1, 0)
                v = .0 if j == 0 else .29 if j%2 else .12
                uv = [(a, v), (e, v), (e, 1), (a, 1)]
                panel(self.glass, p, u, u+w/banks, y, top, z, 'hall', 'hall-night', uv)
            self.trim.box(0, y, z+.035, w, .095, .14, bars, p, wall=True)
        for i in range(bays+1):
            self.trim.box(w*(i/bays-.5), lo, z+.04, .083, hi-lo, .16, bars, p, wall=True, ends=False)
        self.trim.box(0, hi-.12, z+.035, w, .12, .16, bars, p, wall=True)

    def entrance(self, p, width, floor, reach, count=3, steps=4, height=4.18, rim='aluminium', foyer=False):
        """Paired doors, recessed handles, stone stair, canopy and underside spots."""
        door = min(2.68, (width-1)/count)
        for j in range(count):
            u = (j-(count-1)/2)*door
            if foyer:
                a, c = j/count, (j+1)/count
                panel(self.glass, p, u-door/2, u+door/2, floor, floor+3.15, .24,
                      'foyer', 'litFoyer', [(a,0),(c,0),(c,1),(a,1)])
            else:
                panel(self.glass, p, u-door/2, u+door/2, floor, floor+3.15, .24, 'shop1', 'inside1')
            for side in (-1, 1):
                box = self.trim.box
                box(u+side*door/2, floor, .19, .138, 3.26, .31, rim, p, wall=True)
                box(u+side*.16, floor+.64, .38, .045, 1.36, .058, 'aluminium', p)
                for h in (.73, 1.86):
                    box(u+side*.16, floor+h, .322, .04, .034, .12, 'steel', p)
            box(u, floor, .28, .057, 3.16, .09, 'steel', p, wall=True, ends=False)
            box(u, floor+1.16, .277, door-.15, .062, .033, 'aluminium', p, wall=True)
        for dy, h in [(0, .13), (3.09, .22)]:
            self.trim.box(0, floor+dy, .18, count*door+.12, h, .41, rim, p, wall=True)
        self.stone.box(0, floor+height, reach/2, width, .23, reach, 'soffit', p, wall=True)
        self.trim.box(0, floor+height-.025, reach, width+.07, .36, .19, rim, p)
        for side in (-1, 1):
            self.trim.box(side*width/2, floor+height-.025, reach/2, .1, .36, reach, rim, p)
        for i in range(count*2):
            for v in (.28, .81):
                x = width*((i+.5)/(count*2)-.5)
                self.lamp.panel([p(x+a, floor+height-.022, reach*v+b)
                                 for a, b in [(-.1,-.1),(.1,-.1),(.1,.1),(-.1,.1)]], (0,-1,0), 'lamp')
        for j in range(steps+1):
            depth = reach*.55+.36*j
            y = floor-.16*j
            self.stone.box(0, y-(.16 if j < steps else 2.5), depth/2, width+.28,
                           .16 if j < steps else 2.5, depth, 'ash', p, wall=True)
            self.trim.box(0, y-.04, depth, width+.29, .04, .048, 'limestone', p, wall=True)

    def export(self):
        args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
        rel = 'models/heroes/'+self.name+'.glb'
        out = Path(args[0] if args else 'public/'+rel).resolve()
        bpy.ops.wm.read_factory_settings(use_empty=True)
        with tempfile.TemporaryDirectory() as tmp:
            tex = Path(tmp)/(self.name+'.png')
            self.tex.save(tex, optimize=True)
            image = bpy.data.images.load(str(tex))
            for layer in (self.stone, self.trim, self.glass, self.lamp, *self.extra):
                if layer.faces:
                    layer.build(image)
            raw = Path(tmp)/'raw.glb'
            bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                      export_animations=False, export_cameras=False, export_lights=False)
            subprocess.run(['node', 'node_modules/gltfpack/cli.js', '-i', raw, '-o', out,
                            '-km', '-vp', '16', '-vt', '14', '-vn', '8'], check=True)
            if not args or out == Path('public/'+rel).resolve():
                subprocess.run(['node', 'scripts/watermark-assets.mjs', '--file', out, '--id', rel],
                               check=True)
            if len(args) > 1:
                # Reference massing for the editable scene only. The shipped
                # game already owns these roofs, walls, shops and colliders.
                if self.hosts:
                    ref = bpy.data.collections.new('Existing buildings, reference only')
                    bpy.context.scene.collection.children.link(ref)
                    for name, ring, base, top in self.hosts:
                        n = len(ring)
                        verts = [(x,-z,h) for h in (base,top) for x,z in ring]
                        faces = [(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
                        faces.extend([list(range(n)), list(range(2*n-1,n-1,-1))])
                        mesh = bpy.data.meshes.new(name)
                        mesh.from_pydata(verts, [], faces)
                        mesh.update()
                        ref.objects.link(bpy.data.objects.new(name, mesh))
                image.pack()
                image.filepath = '//'+tex.name
                bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[1]).resolve()))
