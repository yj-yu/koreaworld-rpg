"""Yeongdong-daero works islands. All geometry is inside the unused strip.

A pair of painted corrugated modules, wrapped bundles, deck and work lamps
share a single material. Everything is baked relative to the same triangle
samples as the existing western and eastern carriageways.
"""
import json
from math import cos, exp, floor, sin
from pathlib import Path
import random
import struct
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, SIZE, UV

X, Z = 7390, 6108
C, S = cos(.382), sin(.382)
WIDTH = 4.08
# Small openings by survey markings, plus the full staggered crossing at 0.
# The centre line follows the changing separation of the two roads.
axis = [(-246.742, -5.518), (-195.415, -4.908), (-162.639, -4.604), (-25.628, -1.02),
        (25.329, .278), (44.847, .843), (111.775, 3.268), (209.438, 6.818)]
spans = [(-244, -230), (-211, -188), (-174, -153), (-140, -117), (-104, -84),
         (-71, -59), (-46, -28), (46, 85), (94, 114), (127, 150), (166, 206)]


def at(v):
    for (a, x), (b, y) in zip(axis, axis[1:]):
        if a <= v <= b:
            return x + (v-a)*(y-x)/(b-a)
    raise ValueError(v)


def load(k):
    data = Path('public/chunks/height_7_%d.bin' % k).read_bytes()
    assert struct.unpack_from('<4sHhhHHH', data) == (b'HDEM', 1, 7, k, 10, 105, 2)
    return struct.unpack_from('<11025h', data, 16)


height = {k: load(k) for k in (5, 6)}


def sample(u, v):
    x, z = X+C*u+S*v, Z-S*u+C*v
    a, b = floor(x/10), floor(z/10)
    k = b//100
    dem = height[k]
    i = a-698+(b-100*k+2)*105
    p, q = x/10-a, z/10-b
    if p+q <= 1:
        return ((1-p-q)*dem[i] + p*dem[i+1] + q*dem[i+105])*.1
    return ((1-q)*dem[i+1] + (1-p)*dem[i+105] + (p+q-1)*dem[i+106])*.1


Y = sample(0, 0)
HOT = {'amber': 'amber', 'led': 'led', 'cabin': 'window', 'tape': 'reflect'}


class Works(Layer):
    def panel(self, points, outward, key, uv=None, lit=None, uv2=None):
        super().panel(points, outward, key, uv, lit or HOT.get(key, 'black'), uv2)


site = Works('Yeongdong street works', .62, .16, 1.28)
coll = []


def color(a, k=1):
    return tuple(max(0, min(255, round(x*k))) for x in a)


def atlas():
    base = Image.new('RGB', (512, 512), (15, 22, 28))
    rand = random.Random(514)
    # Eight texels of wrapped padding on both axes for the road view.
    def add(name, tile, x, y):
        w, h = tile.size
        UV[name] = tuple(t*(SIZE//512) for t in (x+8, y+8, w, h))
        base.paste(tile, (x+8, y+8))
        for i in (0, w-1):
            pad = tile.crop((i, 0, i+1, h)).resize((8, h))
            base.paste(pad, (x if i == 0 else x+8+w, y+8))
        for j in (0, h-1):
            pad = base.crop((x, y+8+j, x+w+16, y+9+j))
            base.paste(pad.resize((w+16, 8)), (x, y if j == 0 else y+8+h))

    # Deck panels. Iron-oxide red, scuffed seams, cross straps, tie-down sockets.
    deck = Image.new('RGB', (240, 240))
    d = ImageDraw.Draw(deck)
    for x in range(0, 240, 60):
        for y in range(0, 240, 120):
            c = color((132, 89, 77), rand.uniform(.87, 1.13))
            d.rectangle((x, y, x+59, y+119), color(c, .47))
            d.rectangle((x+1, y+1, x+58, y+118), c)
            d.line((x+1, y+1, x+58, y+1), color(c, 1.39))
            for j in range(5, 117, 5):
                d.line((x+3, y+j, x+56, y+j), color(c, .93))
            for _ in range(80):
                i, j = x+rand.randint(4, 55), y+rand.randint(3, 109)
                d.line((i, j, i, j+rand.randint(1, 8)), color(c, rand.uniform(.69, 1.38)))
            for i in (x+5, x+50):
                for j in (y+6, y+108):
                    d.rounded_rectangle((i, j, i+4, j+5), radius=2, fill='#3a332e')
    add('deck', deck, 0, 0)
    # Flexible white and red water barriers and tiny dazzle reflectors.
    for glow in (0, 1):
        row = Image.new('RGB', (240, 48))
        d = ImageDraw.Draw(row)
        for i in range(4):
            c = (226, 222, 205) if i % 2 else (215, 66, 47)
            if not glow:
                for j in range(48):
                    k = 1.16 if j < 4 else .93 if j < 31 else 1.04 if j < 40 else .6
                    d.line((i*60, j, i*60+58, j), color(c, k))
                for a in (i*60+6, i*60+52):
                    d.line((a, 6, a, 28), color(c, .76), 2)
                    d.line((a+1, 6, a+1, 28), color(c, 1.1))
                d.rectangle((i*60+12, 43, i*60+22, 48), '#302d2b')
                d.rectangle((i*60+36, 43, i*60+46, 48), '#302d2b')
            else:
                d.rectangle((i*60, 0, i*60+59, 47), color(c, .15))
            d.rectangle((i*60+21, 8, i*60+38, 13), '#f7cf76' if i % 2 else '#ff8062')
        add('reflect' if glow else 'tape', row, 256, 64*glow)
    # The cabin and its sparse warm light share the same two panes.
    for off, key, c in ((0, 'cabin', (206, 213, 207)), (1, 'window', (0, 0, 0)),
                        (2, 'blue', (52, 99, 145)), (3, 'tin', (169, 188, 197))):
        tile = Image.new('RGB', (240, 112), c)
        d = ImageDraw.Draw(tile)
        if key != 'window':
            for x in range(0, 240, 8):
                for j, k in enumerate((.67, .74, .82, 1.19, 1.09, 1, .97, .96)):
                    d.line((x+j, 0, x+j, 112), color(c, k))
            for x in (1, 237):
                d.line((x, 0, x, 111), '#5c717d', 4)
            for y in (1, 107):
                d.rectangle((0, y, 239, y+4), '#4f6273')
        if off < 2:
            if off == 0:
                d.rectangle((178, 12, 220, 106), '#586776')
                d.rectangle((181, 15, 217, 104), '#a9b7bd')
                d.line((184, 63, 189, 63), '#24354e', 3)
            for x in (22, 95):
                if off == 0:
                    d.rectangle((x-4, 19, x+56, 67), '#758994')
                    d.rectangle((x-3, 19, x+54, 62), '#dce3df')
                for q in (x, x+27):
                    for y in range(23, 60):
                        paint = color((49, 75, 93), 1.38-y*.009)
                        if off == 1:
                            paint = color((216, 190, 127), (.69 if x == 22 else .16)*(1.18-y*.008))
                        d.line((q, y, q+23, y), color(paint, .62 if y % 7 == 0 else 1))
        add(key, tile, 256 if off < 3 else 0, 128+off*128 if off < 3 else 256)

    # Rolled tarps, ribbed perimeter wall, striped end cap.
    for col, key in enumerate(('jade', 'guard')):
        mat = Image.new('RGB', (112, 48))
        d = ImageDraw.Draw(mat)
        if key == 'jade':
            for i in range(112):
                for j in range(48):
                    t = sin((i-.11*j)*.8+cos(.17*i+.43*j))*.11+sin(.17*i+.07*j)*.13
                    mat.putpixel((i, j), color((34, 116, 101), 1+t))
            for i in range(8, 112, 24):
                d.line((i, 0, i, 48), '#cad3bc')
                d.line((i-1, 0, i-1, 48), '#284448')
        else:
            for j in range(48):
                for i in range(112):
                    c = (244, 169, 62) if (i-j//2) % 27 < 13 else (37, 45, 56)
                    mat.putpixel((i, j), color(c, 1-j*.007))
        add(key, mat, 128*col, 384)
    for i, (key, tone) in enumerate([
            ('black', '#030406'), ('grey', '#918f8a'), ('rail', '#687889'),
            ('pipe', '#a5b9c7'), ('rust', '#9f5f49'), ('steel', '#434c54'),
            ('orange', '#f0823b'), ('slate', '#28323e'), ('led', '#def1ff'),
            ('amber', '#ffb232'), ('dust', '#655f5f'), ('chalk', '#dad7c4')]):
        add(key, Image.new('RGB', (24, 48), tone), i*40, 448)
    return base


# Geometry in local coordinates. Along a long bay take the height of each
# end separately. A cabin, light or truss takes one level datum.
def world(x, v, d, k=None):
    ref = k if k is not None else v
    return at(v)+x, sample(at(ref), ref)-Y+d, v


def panel(a, b, w, top, paint):
    pts = [world(x, v, top)
           for x, v in ((-w, a), (w, a), (w, b), (-w, b))]
    site.panel(pts, (0, 1, 0), paint)


def box(x, v, y, w, h, length, key, bottom=None):
    floor_y = bottom if bottom is not None else world(0, v, 0)[1]
    site.box(x, y, v, w, h, length, key, lambda u, d, t: (at(t)+u, d+floor_y, t))


def wall(x, y, z, length, w, h, side, top):
    def p(r, i, j):
        return world(x+r*w/2, z+i*length/2, y+j*h, z)
    for s in (-1, 1):
        site.panel([p(s,-1,0), p(s,1,0), p(s,1,1), p(s,-1,1)], (s,0,0), side)
        site.panel([p(-1,s,0), p(1,s,0), p(1,s,1), p(-1,s,1)], (0,0,s), top)
    site.panel([p(-1,-1,1), p(1,-1,1), p(1,1,1), p(-1,1,1)], (0,1,0), top)


def concrete(side, a, b, n):
    def pos(top, z, ox=0):
        x = side * (WIDTH - (.115 if top else 0) - ox)
        return world(x, z, .983 if top else -.12)
    for i in range(n):
        v, w = a+(b-a)*i/n, a+(b-a)*(i+1)/n
        site.panel([pos(False, v), pos(False, w), pos(True, w), pos(True, v)],
                   (side, 0, 0), 'tape')
        site.panel([pos(False, w, .56), pos(False, v, .56), pos(True, v, .34), pos(True, w, .34)],
                   (-side, 0, 0), 'grey')
        site.panel([pos(True, v), pos(True, w), pos(True, w, .34), pos(True, v, .34)],
                   (0, 1, 0), 'pipe')
        if i and (n <= 3 or i % 2 == 1):
            box(side*3.8, v, .98, .15, .17, .17, 'amber')
        if side > 0:
            panel(v, w, 3.89, .15, 'deck')
    # Striped crash cushions at both ends leave the gaps fully open.
    if side > 0:
        for s, v in ((-1,a), (1,b)):
            c = v-s*.3
            box(0, c, -.095, 7.98, 1.105, .6, 'guard')
            for x in (-3.28, 3.28):
                box(x, c, 1, .16, .18, .21, 'amber')


def truss(x, z, base, width, depth):
    y = world(0, z, 0)[1]
    box(x, z, base, width, .36, depth, 'slate', y)
    box(x, z, base+.37, width-.35, .035, depth-.5, 'black', y)
    for s in (-1, 1):
        box(x+s*width*.5, z, base+.12, .23, .62, depth+.48, 'rail', y)
        box(x, z+s*depth*.5, base+.14, width, .6, .24, 'chalk', y)
        box(x+s*(width-.04)*.5, z, base+.71, .23, .13, depth+.47, 'blue', y)
    for i in range(-2, 3):
        v = z+i*(depth-2)/4
        box(x, v, base+.43, width, .12, .18, 'rust' if i else 'pipe', y)
    for s in (-1, 1):
        for d in (-1, 1):
            box(x+s*width*.5, z+d*(depth*.5-.25), base+.78, .16, .2, .16, 'orange', y)


def packs(x, v, length, first):
    if first:
        # Bundles of yellow crane track and stacked lengths of steel.
        for i, k in enumerate(('rust', 'steel', 'orange')):
            box(x+i*.54-.54, v, .14, .49, .37+i*.057, length, k)
        for j in (-1, 1):
            box(x, v+j*length*.32, .49, 1.68, .1, .1, 'slate')
        return
    # Crates under a folded canvas. Ridge and two angular shoulders.
    y = world(0, v, 0)[1]
    box(x, v, .13, 2.03, .83, length, 'jade', y)
    for s in (-1,1):
        def p(d, t):
            return world(x+s*1.08*d, v+t*length/2, 1.28-.33*d, v)
        site.panel([p(0,-1),p(1,-1),p(1,1),p(0,1)], (s,1,0), 'jade')
        site.panel([world(x-1.08, v+s*length/2, .95, v), world(x+1.08, v+s*length/2, .95, v), p(0,s)],
                   (0,0,s), 'jade')


def light(x, v):
    y = world(0, v, 0)[1]
    h = 3.78
    box(x, v, .14, .57, .58, .49, 'pipe', y)
    box(x, v, .71, .1, h-.71, .1, 'rail', y)
    box(x, v, h-.02, .4, .26, .78, 'slate', y)
    box(x, v, h-.07, .47, .15, .84, 'led', y)


def build_bay(i, a, b):
    start = len(site.verts)
    for s in (-1, 1):
        concrete(s, a, b, max(2, round((b-a)/5.8)))
    mid = (a+b)/2
    side = 1 if i % 3 == 1 else -1
    if b-a < 13:
        wall(-1.53, .13, mid, 5.53, 2.59, 1.64, 'blue', 'tin')
        packs(1.54, mid, 6.87, True)
    elif i % 4 == 1 or b-a > 30:
        # A shallow, dark inspection well framed by exposed cross beams.
        truss(0, mid+(1 if b-a < 30 else 0), .15, 5.1, min(12, (b-a)*.36))
        wall(side*1.44, .13, a+4.5, 5.64, 2.62, 2.51, 'cabin', 'tin')
        packs(-side*1.3, a+4.4, 5.1, False)
        if b-a > 30:
            wall(-side*1.78, .13, b-5.6, 7.9, 2.87, 1.9, 'blue', 'tin')
            packs(side*1.43, b-5.7, 7.76, True)
        else:
            packs(side*.9, b-2.75, 2.8, True)
    elif i % 2 == 0:
        wall(1.78*side, .12, mid+.97, 5.82, 2.69, 2.51, 'cabin', 'tin')
        packs(-1.22*side, mid-1, (b-a)*.57, False)
        if b-a > 15:
            packs(1.69*side, a+3.03, 3.84, True)
            wall(-side*1.38, .14, b-3.51, 3.6, 2.45, 1.55, 'blue', 'blue')
    else:
        wall(-1.41*side, .14, a+5.63, 7.65, 2.42, 2.12, 'blue', 'blue')
        packs(1.28*side, a+5.61, 6.87, True)
        packs(0, b-4.12, 4.63, False)
    if b-a >= 21:
        light(3.22, a+1.25)
        light(-3.22, b-1.25)
    # Corners follow the two edges. A change of slope in the long axis
    # adds a vertex only where needed. No continuous invisible strip.
    cuts = [a] + [v for v,_ in axis if a < v < b] + [b]
    pts = [[round(at(v)+s*WIDTH, 3), round(v,3)] for s in (-1,1) for v in cuts[::s]]
    coll.append(dict(pts=pts, h=round(max(p[2] for p in site.verts[start:]), 3)))


def shade():
    mesh = bpy.data.objects[site.name].data
    mesh.materials[0]['receiveShadow'] = True
    ao = mesh.color_attributes.new(name='AO', type='BYTE_COLOR', domain='POINT')
    for i, (u, z, y) in enumerate(site.verts):
        x, v = u-at(-z), -z
        contact = sample(at(v), v)-Y
        t = .94 - .55*exp(-max(0, y-contact)*3.76)
        if y-contact < .18:
            t *= 1-.42*exp(-(WIDTH-abs(x))*1.73)
        ao.data[i].color = (t, t, t, 1)


def export(out, metadata):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        texture = Path(tmp)/'modules.png'
        atlas().quantize(256, dither=Image.Dither.NONE).save(texture, optimize=True)
        for i, (lo, hi) in enumerate(spans):
            build_bay(i, lo, hi)
        site.build(bpy.data.images.load(str(texture)))
        shade()
        raw = Path(tmp)/'works.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_vertex_color='ACTIVE', export_extras=True,
                                  export_animations=False, export_cameras=False, export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack', '-i', raw, '-o', out, '-ke', '-km', '-cc',
                        '-vp', '16', '-vt', '14', '-vn', '8'], check=True)
    placement = dict(anchor=[X,Z], dem=round(Y, 5), h=max(bay['h'] for bay in coll), coll=coll)
    Path(metadata).write_text(json.dumps(placement, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    export(*sys.argv[sys.argv.index('--')+1:])
