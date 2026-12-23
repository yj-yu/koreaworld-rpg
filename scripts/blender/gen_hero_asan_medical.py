"""Asan Medical Center, Pungnap-dong, Seoul: east, west and new wings (Blender 4.2+, bpy).

blender -b -P scripts/blender/gen_hero_asan_medical.py               writes and compresses the public GLB
blender -b -P scripts/blender/gen_hero_asan_medical.py -- out.glb    writes a raw file for inspection

Frame: metres, +X along the campus towards the north-east, +Z the forecourt
(south-east), -Z the Han river side. The game turns it by ry = 0.8935.

Read by eye from satellite pictures (Esri World Imagery, zoom 19), turned into
this frame and corrected for the lean of the tall parts: plan of the podiums,
the slab and stem of each tower, the lower stem of the new wing, the three
square helipads, cooling towers, solar roofs, white roof pergolas, planted
terraces, the long white canopy over the front walk with its two green roofs,
and the vertical piers on the river side of the older towers. Nothing from the
pictures is copied: both small maps are painted below.

Estimates: every height (kept under the boxes in landmarks-meta.json), storey
and bay sizes, the forecourt faces, doors, facade colours and lit windows.
The lobby follows the game's terrain along the front walk.

Five draws. Night_Glow_Warm holds every punched window: a 4 x 4 bay day map
and a 16 x 8 bay map of lit rooms, 128 px wide and repeated. Its UV counts
64 bays by 64 storeys, so it stays inside 0..1 and quantizes well.
"""
from math import cos, dist, pi, sin
from pathlib import Path
from random import Random
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hero_output import export_hero

BAY, UVN = 3.2, 64
CREAM, CREAM2, WHITE, STONE = 'd6d2c7', 'c9c5ba', 'e6e6e2', 'a9a59c'
SKIRT, PAVE, GREEN, REDROOF = '74767a', 'b9b4a8', '83a68f', '85584a'
GRASS, TREES, SOLAR = '66704a', ('46552f', '54633a', '5f6236', '4d5a38', '6a5238'), '3c4552'
GLASS, FRAME, DARK, GREY = '35484f', '8d969b', '3f474d', '9aa1a4'
# Ground beside the forecourt walk, from the game's terrain tile (x, y).
WALK = [(-170, -.8), (-150, -.8), (-130, -1), (-120, -2.2), (-110, -3.4), (-90, -3.7), (-70, -2.6), (-57, -1.5),
        (-40, -.7), (-20, -.7), (0, -1.1), (20, -1.4), (90, -1.0), (110, -.7), (130, -1.1), (150, -1.4), (170, -1.4)]


def ground(x):
    for (a, h), (b, k) in zip(WALK, WALK[1:]):
        if x <= b:
            return h + (k-h)*max(0, x-a)/(b-a)
    return WALK[-1][1]


def lit_rooms():
    """Wards share light in runs of two to four rooms. True where a room is lit."""
    r, rows = Random(7), []
    for _ in range(8):
        row = []
        while len(row) < 16:
            row += [r.random() < .56]*r.randint(1, 4)
        rows.append(row[:16])
    return rows


LIT = lit_rooms()


def maps(folder):
    r = Random(3)
    day = Image.new('RGB', (128, 128), '#dcdad4')
    d = ImageDraw.Draw(day)
    for j in range(4):
        for i in range(4):
            x, y = 32*i, 32*j
            d.line((x, y+31, x+31, y+31), '#b9b6af')
            d.rectangle((x+5, y+2, x+26, y+22), '#30383c')
            for k in range(18):
                t = k/17
                c = tuple(round(a+(b-a)*t) for a, b in zip((112, 136, 146), (54, 72, 79)))
                d.line((x+7, y+4+k, x+24, y+4+k), c)
            d.rectangle((x+7, y+4, x+24, y+5), '#33434a')
            blind = r.choice((0, 0, 3, 5, 8))
            if blind:
                side = r.choice((7, 16))
                d.rectangle((x+side, y+5, x+side+8, y+5+blind), '#a9aca6')
            d.line((x+15, y+4, x+15, y+21), '#a7acac')
            d.line((x+16, y+4, x+16, y+21), '#59646a')
            d.line((x+7, y+16, x+24, y+16), '#8f989a')
            d.line((x+4, y+23, x+27, y+23), '#f0eee8')
            d.line((x+4, y+24, x+27, y+24), '#a19e97')
    night = Image.new('RGB', (128, 64), '#020305')
    n = ImageDraw.Draw(night)
    for j, row in enumerate(LIT):
        for i, on in enumerate(row):
            x, y = 8*i, 8*j
            if on:
                top, low = r.choice((('#f7e3b8', '#c9a873'), ('#f4ead2', '#b9aa8a'), ('#dfe9ea', '#93a3a8')))
                n.rectangle((x+2, y+1, x+6, y+5), low)
                n.line((x+2, y+1, x+6, y+1), top)
                n.line((x+4, y+2, x+4, y+5), '#6d6350')
            else:
                n.rectangle((x+2, y+1, x+6, y+5), '#0a1016')
    day.save(folder/'day.png')
    night.convert('P', palette=Image.Palette.ADAPTIVE, colors=32).save(folder/'night.png', optimize=True)


class Part:
    def __init__(self, name, rough, metal, glow=None, strength=1.0):
        self.name, self.rough, self.metal, self.glow, self.strength = name, rough, metal, glow, strength
        self.v, self.f, self.c, self.uv = [], [], [], []

    def quad(self, a, b, c, d, color, shade=1.0, uv=None):
        i = len(self.v)
        self.v += [(x, -z, y) for x, y, z in (a, b, c, d)]
        self.f.append((i, i+1, i+2, i+3))
        self.c += [tuple(min(1, int(color[k:k+2], 16)/255*shade) for k in (0, 2, 4)) + (1,)]*4
        if self.glow == 'maps':
            self.uv += uv

    def tri(self, a, b, c, color, shade=1.0):
        i = len(self.v)
        self.v += [(x, -z, y) for x, y, z in (a, b, c)]
        self.f.append((i, i+1, i+2))
        self.c += [tuple(min(1, int(color[k:k+2], 16)/255*shade) for k in (0, 2, 4)) + (1,)]*3

    def wall(self, a, b, y0, y1, color, shade=1.0, uv=None, y0b=None):
        """Outside is on the right of a -> b seen from above with +Z down."""
        self.quad((a[0], y0, a[1]), (b[0], y0 if y0b is None else y0b, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]), color, shade, uv)

    def flat(self, x0, x1, z0, z1, y, color, shade=1.0, down=False):
        p = (x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)
        self.quad(*(p[::-1] if down else p), color, shade)

    def box(self, x0, x1, z0, z1, y0, y1, color, shade=1.0, top=True, bottom=False, sides='snew'):
        if 's' in sides:
            self.wall((x0, z1), (x1, z1), y0, y1, color, shade)
        if 'n' in sides:
            self.wall((x1, z0), (x0, z0), y0, y1, color, shade)
        if 'e' in sides:
            self.wall((x1, z1), (x1, z0), y0, y1, color, shade)
        if 'w' in sides:
            self.wall((x0, z0), (x0, z1), y0, y1, color, shade)
        if top:
            self.flat(x0, x1, z0, z1, y1, color, shade)
        if bottom:
            self.flat(x0, x1, z0, z1, y0, color, shade*.8, True)

    def make(self, folder):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v, [], self.f)
        col = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
        for c, item in zip(self.c, col.data):
            item.color_srgb = c
        mesh.color_attributes.active_color = col
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        nt = mat.node_tree
        p = nt.nodes['Principled BSDF']
        p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value = self.rough, self.metal
        vc = nt.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = 'Color'
        if self.glow == 'maps':
            layer = mesh.uv_layers.new(name='UVMap')
            for uv, item in zip(self.uv, layer.data):
                item.uv = uv
            for key, tu, tv in (('day', UVN/4, UVN/4), ('night', UVN/16, UVN/8)):
                uvn, mp, im = (nt.nodes.new('ShaderNode'+k) for k in ('UVMap', 'Mapping', 'TexImage'))
                uvn.uv_map = 'UVMap'
                mp.inputs['Scale'].default_value = (tu, tv, 1)
                im.image = bpy.data.images.load(str(folder/(key+'.png')))
                nt.links.new(uvn.outputs['UV'], mp.inputs['Vector'])
                nt.links.new(mp.outputs['Vector'], im.inputs['Vector'])
                if key == 'day':
                    mix = nt.nodes.new('ShaderNodeMix')
                    mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
                    mix.inputs[0].default_value = 1
                    nt.links.new(im.outputs['Color'], mix.inputs[6])
                    nt.links.new(vc.outputs['Color'], mix.inputs[7])
                    nt.links.new(mix.outputs[2], p.inputs['Base Color'])
                else:
                    nt.links.new(im.outputs['Color'], p.inputs['Emission Color'])
            p.inputs['Emission Strength'].default_value = self.strength
        else:
            nt.links.new(vc.outputs['Color'], p.inputs['Base Color'])
            if self.glow:
                p.inputs['Emission Color'].default_value = (*self.glow, 1)
                p.inputs['Emission Strength'].default_value = self.strength
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)


stone = Part('Granite_Precast', .82, .02)
glass = Part('Medical_Glass', .16, .35)
trim = Part('Hospital_Trim', .42, .35)
win = Part('Night_Glow_Warm', .34, .08, 'maps', 1.15)
sig = Part('Night_Glow_Signal', .4, .05, (.24, .94, .76), 1.4)
rng = Random(11)


def uv_run(bays, floors):
    """Offset each face on whole bays so rooms differ but frames still line up."""
    i, j = rng.randrange(0, UVN-bays-1) if bays < UVN-1 else 0, rng.randrange(0, UVN-floors-1)
    a, b, c, d = i/UVN, (i+bays)/UVN, j/UVN, (j+floors)/UVN
    return [(a, c), (b, c), (b, d), (a, d)]


def lit_pane():
    """The clear part of one lit room, for lobbies without punched frames."""
    while True:
        i, j = rng.randrange(16), rng.randrange(8)
        if LIT[j][i]:
            a, b, c, d = i+.28, i+.45, 7-j+.36, 7-j+.80
            return [(a/UVN, c/UVN), (b/UVN, c/UVN), (b/UVN, d/UVN), (a/UVN, d/UVN)]


def along(a, b, t, out=0.0):
    """Point t metres from a towards b, moved outwards."""
    n = dist(a, b)
    ux, uz = (b[0]-a[0])/n, (b[1]-a[1])/n
    return a[0]+ux*t-uz*out, a[1]+uz*t+ux*out


def face(a, b, y0, y1, storey, color, piers=1, ribs=0, depth=.45, width=.95):
    """A window wall. Piers every n bays, thin sills every n storeys."""
    n = dist(a, b)
    bays, floors = max(1, round(n/BAY)), max(1, round((y1-y0)/storey))
    win.wall(a, b, y0, y1, color, .88 if piers == 1 else .97, uv_run(bays, floors))
    if piers:
        w = n/bays
        for k in range(0, bays+1, piers):
            t = min(max(k*w, width/2), n-width/2)
            p, q = along(a, b, t-width/2, depth), along(a, b, t+width/2, depth)
            trim_side = along(a, b, t-width/2), along(a, b, t+width/2)
            stone.wall(p, q, y0, y1, color, 1.04)
            if k:
                stone.wall(trim_side[0], p, y0, y1, color, .9)
            if k < bays:
                stone.wall(q, trim_side[1], y0, y1, color, .9)
    if ribs:
        h = (y1-y0)/floors
        for k in range(0, floors, ribs):
            y = y0 + k*h
            p, q = along(a, b, 0, .4), along(a, b, n, .4)
            stone.wall(p, q, y-.12, y+.5, color, 1.06)
            stone.quad((a[0], y-.12, a[1]), (b[0], y-.12, b[1]), (q[0], y-.12, q[1]), (p[0], y-.12, p[1]), color, .7)
            stone.quad((p[0], y+.5, p[1]), (q[0], y+.5, q[1]), (b[0], y+.5, b[1]), (a[0], y+.5, a[1]), color, 1)


def outline(pts):
    return list(zip(pts, pts[1:]+pts[:1]))


def rect(x0, x1, z0, z1):
    """South, east, north and west walls in order."""
    return outline([(x0, z1), (x1, z1), (x1, z0), (x0, z0)])


def crown(pts, y, h, color, t=.5, out=.5, skip=()):
    """Parapet band with thickness, sitting proud of the wall."""
    for i, (a, b) in enumerate(outline(pts)):
        if i in skip:
            continue

        def corner(k, d):
            p, q, r = pts[k-1], pts[k % len(pts)], pts[(k+1) % len(pts)]
            m, n = dist(p, q), dist(q, r)
            # All corners are square, so both offsets add up.
            return (q[0]-(q[1]-p[1])/m*d-(r[1]-q[1])/n*d, q[1]+(q[0]-p[0])/m*d+(r[0]-q[0])/n*d)
        oa, ob, ia, ib = corner(i, out), corner(i+1, out), corner(i, -t), corner(i+1, -t)
        stone.wall(oa, ob, y, y+h, color, 1.06)
        stone.wall(ib, ia, y+.3, y+h, color, .85)
        stone.quad((oa[0], y+h, oa[1]), (ob[0], y+h, ob[1]), (ib[0], y+h, ib[1]), (ia[0], y+h, ia[1]), color, 1.1)
        stone.quad((a[0], y, a[1]), (b[0], y, b[1]), (ob[0], y, ob[1]), (oa[0], y, oa[1]), color, .7)


def helipad(cx, cz, r, y, apron):
    """Square pale deck, white border, ring and H, edge lights and net frame."""
    trim.box(cx-r-.9, cx+r+.9, cz-r-.9, cz+r+.9, y-.5, y-.1, 'dfe3e2', 1, top=False, bottom=True)
    trim.flat(cx-r-.9, cx+r+.9, cz-r-.9, cz+r+.9, y-.1, 'dfe3e2')
    stone.box(cx-r, cx+r, cz-r, cz+r, y-.1, y+.1, apron)
    m = y+.14
    e = r-1.6
    for s in (-1, 1):
        stone.flat(cx-e, cx+e, cz+s*e-.2, cz+s*e+.2, m, WHITE, 1.1)
        stone.flat(cx+s*e-.2, cx+s*e+.2, cz-e, cz+e, m, WHITE, 1.1)
        stone.flat(cx+s*1.5-.35, cx+s*1.5+.35, cz-2.3, cz+2.3, m, WHITE, 1.1)
    stone.flat(cx-1.15, cx+1.15, cz-.35, cz+.35, m, WHITE, 1.1)
    ring = [[(cx+q*cos(k*pi/6), m, cz-q*sin(k*pi/6)) for k in range(12)] for q in (3.9, 4.6)]
    for k in range(12):
        stone.quad(ring[0][k], ring[1][k], ring[1][(k+1) % 12], ring[0][(k+1) % 12], WHITE, 1.1)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = cx+sx*(r-.4), cz+sz*(r-.4)
            sig.box(x-.18, x+.18, z-.18, z+.18, y+.1, y+.4, 'a9d8c2')


def fans(x0, z0, nx, nz, y, size=3.0, gap=.35, color='c9cbc6'):
    """Cooling towers with a dark fan throat."""
    w = nx*size+(nx-1)*gap
    for j in range(nz):
        z = z0+j*(size+2.2)
        trim.box(x0, x0+w, z, z+size, y, y+3.1, color)
        for i in range(nx):
            c, d = x0+size/2+i*(size+gap), z+size/2
            hexa = [(c+1.15*cos(k*pi/3), y+3.14, d-1.15*sin(k*pi/3)) for k in range(6)]
            stone.quad(*hexa[:4], '2f3437')
            stone.quad(hexa[3], hexa[4], hexa[5], hexa[0], '2f3437')


def tree(x, z, y, r):
    """Five sided crown in two rounded tiers under a leaning flat top."""
    color, h = rng.choice(TREES), r*rng.uniform(1.7, 2.2)
    turn = rng.random()
    rings = []
    for q, u in ((.72, .1), (1, .48), (.52, .95)):
        rings.append([(x+r*q*rng.uniform(.86, 1.1)*cos((k+turn)*2*pi/5)+r*.1*u, y+h*u*rng.uniform(.95, 1.05),
                       z-r*q*rng.uniform(.86, 1.1)*sin((k+turn)*2*pi/5)) for k in range(5)])
    for low, high, shade in ((rings[0], rings[1], .72), (rings[1], rings[2], 1)):
        for k in range(5):
            n = (k+1) % 5
            stone.quad(low[k], low[n], high[n], high[k], color, shade*rng.uniform(.93, 1.05))
    t = rings[2]
    stone.quad(t[0], t[1], t[2], t[3], color, 1.15)
    stone.tri(t[3], t[4], t[0], color, 1.15)


def planter(x0, x1, z0, z1, y, trees=0, r=2.0):
    stone.box(x0, x1, z0, z1, y, y+.55, PAVE, sides='snew', top=False)
    stone.flat(x0, x1, z0, z1, y+.55, GRASS)
    for k in range(trees):
        tree(x0+(k+.5+rng.uniform(-.25, .25))*(x1-x0)/trees, (z0+z1)/2+rng.uniform(-.3, .3)*(z1-z0), y+.4, r*rng.uniform(.75, 1.15))


def solar(x0, x1, z0, z1, y, rows):
    d = (z1-z0)/rows
    for k in range(rows):
        a, b = z0+k*d+.2, z0+(k+1)*d-.5
        glass.quad((x0, y+.5, b), (x1, y+.5, b), (x1, y+1.3, a), (x0, y+1.3, a), SOLAR, 1)
        if not k:
            trim.quad((x1, y+.1, a), (x0, y+.1, a), (x0, y+1.3, a), (x1, y+1.3, a), GREY, .8)


def front(x0, x1, z, top, doors=()):
    """Tall lobby glazing that steps with the walk, in four metre bays, with real doors."""
    n = round((x1-x0)/4)
    w = (x1-x0)/n
    for k in range(n):
        a, b = x0+k*w, x0+(k+1)*w
        low = max(ground(a), ground(b))
        door = any(abs((a+b)/2-d) < 2.1 for d in doors)
        sill = low+(.04 if door else .45)
        stone.box(a, b, z-.7, z+.3, -4.8, sill, STONE, .95, sides='s')
        stone.wall((a, z), (b, z), top, 4.6, CREAM)
        win.wall((a, z-.28), (b, z-.28), sill, top, 'aebcbe', 1, lit_pane())
        head = sill+2.7
        trim.box(a-.1, a+.1, z-.28, z+.12, sill, top, FRAME, top=False, sides='sew')
        trim.wall((a, z-.05), (b, z-.05), head, head+.16, FRAME, 1)
        if door:
            for q in (.24, .5, .76):
                trim.wall((a+q*w-.06, z-.1), (a+q*w+.06, z-.1), sill, head, 'c9ced0')
            for q in (.44, .53):
                trim.box(a+q*w, a+q*w+.07, z-.1, z+.02, sill+.8, sill+1.7, WHITE, top=False, sides='sew')
            trim.wall((a, z-.1), (b, z-.1), sill, sill+.22, 'b5babc')
        else:
            trim.wall((a+w/2-.05, z-.12), (a+w/2+.05, z-.12), sill, top, FRAME, .9)


def canopy(x0, x1, z0, z1, y, h, roof, step=8.0, lights=True):
    """Thin roof on slim columns along the outer edge of the front walk."""
    trim.box(x0, x1, z0, z1, y, y+h, 'eceeec', top=False, bottom=True)
    stone.flat(x0, x1, z0, z1, y+h, roof)
    n = max(1, round((x1-x0-2)/step))
    for k in range(n+1):
        x = x0+1+k*(x1-x0-2)/n
        trim.box(x-.17, x+.17, z1-1.05, z1-.71, ground(x)-.4, y, 'dfe2e1', top=False)
    if lights:
        uv = lit_pane()
        for k in range(n):
            x = x0+1+(k+.5)*(x1-x0-2)/n
            win.quad((x-1.2, y-.02, z0+2.8), (x+1.2, y-.02, z0+2.8), (x+1.2, y-.02, z0+3.1), (x-1.2, y-.02, z0+3.1), WHITE, 1, uv)


def podium(pts, top, skip=(), storey=4.2, color=CREAM, roof=GREEN):
    """Granite base on the slope, one window band above another, solid ground floor."""
    for i, (a, b) in enumerate(outline(pts)):
        if i in skip:
            continue
        stone.wall(a, b, -4.8, .4, SKIRT, .95)
        p, q = along(a, b, 0, .12), along(a, b, dist(a, b), .12)
        stone.wall(p, q, .1, .6, STONE, 1.05)
        n = round((top-.6)/storey)
        face(a, b, .6, top, (top-.6)/n, color, piers=3, ribs=1, width=.8, depth=.4)
    crown(pts, top, 1.1, color, skip=skip)


def east():
    # Podium behind the tower: 18 m, planted and solar roofs around the stem.
    back = [(-164, 27), (-62.8, 27), (-62.8, -50.2), (-164, -50.2)]
    podium(back, 16.8, skip=(0,))
    stone.flat(-164, -62.8, -50.2, 27, 17.1, '7d8c74')
    planter(-161, -121, -47.6, -38.5, 17.1)
    stone.box(-120.4, -119.6, -48, -38, 17.1, 19, WHITE)
    planter(-99, -67, -46, -38, 17.1, 3)
    planter(-97, -68, -22, -6, 17.1, 3, 3)
    stone.flat(-96, -69, -33, -26, 17.14, PAVE)
    stone.box(-162, -139, -35.5, -34.7, 17.1, 19, WHITE)
    solar(-161, -141, -33, -17, 17.1, 4)
    stone.flat(-162, -134, -14, -2, 17.14, '9cc7ab')
    # Slab across the full width, stem to the river, helipad where they meet.
    top, color = 72.6, CREAM
    slab = [(-163.4, 27.5), (-64, 27.5), (-64, 3), (-101.5, 3), (-101.5, -27), (-115, -27), (-115, -24), (-128.5, -24), (-128.5, 3), (-163.4, 3)]
    for i, (a, b) in enumerate(outline(slab)):
        face(a, b, 8.8 if i == 0 else 17.1, top, 4.0, color)
    crown(slab, top, 1.3, CREAM2)
    stone.flat(-163.4, -139, 3, 27.5, top+.3, REDROOF)
    stone.flat(-139, -64, 3, 27.5, top+.3, GREEN)
    stone.flat(-128.5, -101.5, -27, 3, top+.3, REDROOF, .95)
    face((-128.5, 21), (-101.5, 21), top+.3, 79, 4, CREAM2, 0)
    for a, b in rect(-128.5, -101.5, -4.5, 21)[1:]:
        stone.wall(a, b, top+.3, 79, CREAM2, .98)
    helipad(-115, 8.2, 12.7, 79.6, 'b4cdb2')
    fans(-97, 19.5, 3, 1, top+.3)
    fans(-86, 19.5, 3, 1, top+.3)
    for x in (-97, -92.5, -86, -81.5):
        trim.box(x, x+3.2, 7, 12, top+.3, top+3.2, 'd4d5d0')
    trim.box(-76, -72, 9, 22, top+.3, top+4, 'cfd2b8')
    for k in range(4):
        trim.box(-141, -138.4, 5+k*3.4, 7.6+k*3.4, top+.3, top+2.6, 'd4d5d0')
    for x, z in ((-118, -15), (-110, -14), (-151, 12)):
        trim.box(x, x+3.4, z, z+1, top+.3, top+1.6, WHITE)
    # Two storey front with a garden on top and a taller block at its end.
    lane(-164, -62.8, 51.6, 8.8, (-114, -110), -82)
    planter(-160, -140, 43, 49, 8.8, 3)
    planter(-134, -104, 44.5, 49.5, 8.8, 3)
    planter(-101, -84, 43, 49, 8.8, 3)
    for a, b in rect(-81, -65, 32, 51)[:4]:
        face(a, b, 8.8, 13.4, 4.6, WHITE, 0)
    crown([(-81, 51), (-65, 51), (-65, 32), (-81, 32)], 13.4, .8, WHITE)
    stone.flat(-81, -65, 32, 51, 13.7, '4f8f4b')


def lane(x0, x1, z1, top, doors, blank=None, color=CREAM):
    """Front building between tower and walk: lobby below, one window storey, terrace above."""
    front(x0, x1, z1, 3.4, doors)
    face((x0, z1), (x1, z1), 4.6, top, 4.2, color, piers=2, ribs=1, width=.6, depth=.35)
    for a, b in ((x1, z1), (x1, 27)), ((x0, 27), (x0, z1)):
        stone.wall(a, b, -4.8, .6, SKIRT, .95)
        face(a, b, .6, top, 4.2, color, piers=2, width=.6, depth=.35)
    pts = [(x0, z1), (x1, z1), (x1, 27), (x0, 27)]
    crown(pts, top, 1.0, color, skip=(2,))
    stone.flat(x0, x1, 27, z1, top+.02, PAVE)


def west():
    back = [(-51, 30.8), (51, 30.8), (51, -50.5), (-51, -50.5)]
    podium(back, 21.6, skip=(0,))
    stone.flat(-51, 51, -50.5, 30.8, 21.9, '7f8f7e')
    stone.flat(-49, -19, -41, -21, 21.94, '9fbb98')
    stone.flat(17, 47, -40, -7, 21.94, '86a88c')
    stone.box(-49, 49, -42, -41.3, 21.9, 23.6, CREAM2)
    planter(-48, -22, -17, -4, 21.9, 3, 2.8)
    planter(22, 46, -4, 2, 21.9, 2)
    trim.box(-14, -6, -38, -31, 21.9, 24.4, GREY)
    top = 54.0
    slab = [(-50.4, 30.8), (50.4, 30.8), (50.4, 6.5), (11.5, 6.5), (11.5, -26), (1, -26), (1, -22), (-14.5, -22), (-14.5, 6.5), (-50.4, 6.5)]
    for i, (a, b) in enumerate(outline(slab)):
        face(a, b, 8.8 if i == 0 else 21.9, top, 4.0, CREAM)
    crown(slab, top, 1.2, CREAM2)
    stone.flat(-50.4, 50.4, 6.5, 30.8, top+.3, GREEN)
    stone.flat(-14.5, 11.5, -26, 6.5, top+.3, GREEN, .95)
    # The deck runs back over the stem.
    stone.box(-14.3, 11.3, -7, 22.5, top+.3, 56.9, 'c2cdbf', top=False)
    stone.flat(-14.3, 11.3, -7, 22.5, 56.9, '9fc6a8')
    helipad(-1.5, 11.4, 10.4, 57.3, 'a5cbae')
    fans(-48, 9.5, 4, 3, top+.3, 2.9)
    fans(21, 9.5, 4, 3, top+.3, 2.9)
    for x, z, w, d in ((-31, 9, 4, 8), (38, 10, 7, 5), (39, 18, 8, 8), (-10, -18, 5, 3), (3, -20, 5, 8)):
        trim.box(x, x+w, z, z+d, top+.3, top+2.7, 'c4cbc3')
    lane(-51, 51, 53.5, 8.8, (-2, 2, 34))
    for x in (-25, 6):
        for k in range(5):
            trim.box(x+k*3.8, x+k*3.8+3.2, 34, 36.5, 8.85, 9.4, WHITE)
    planter(-49, -30, 40, 50, 8.8, 3)
    planter(-27, -8, 45, 51, 8.8, 3)
    planter(8, 26, 45, 51, 8.8, 3)
    planter(30, 49, 40, 50, 8.8, 3)


def new():
    # The river corner steps back three times.
    foot = [(64, 31), (164.4, 31), (164.4, -15.5), (149, -15.5), (149, -24), (132.5, -24), (132.5, -44.8), (64, -44.8)]
    podium(foot, 21.6, skip=(0,), color=WHITE)
    stone.flat(64, 132.5, -44.8, 31, 21.9, '76836a')
    stone.flat(132.5, 149, -24, 31, 21.9, '76836a')
    stone.flat(149, 164.4, -15.5, 31, 21.9, PAVE)
    planter(68, 100, -42, -31, 21.9, 3, 2.6)
    planter(105, 129, -42, -33, 21.9, 2, 2.6)
    planter(68, 98, -22, -6, 21.9, 3, 2.9)
    planter(135, 146, -20, 2, 21.9, 1, 2.6)
    # Lower stem with its own helipad.
    for a, b in rect(104, 130, -23, 4)[1:]:
        face(a, b, 21.9, 43.4, 4.2, WHITE, 0, ribs=1)
    crown([(104, 4), (130, 4), (130, -23), (104, -23)], 43.4, .9, WHITE)
    stone.flat(104, 130, -23, 4, 43.7, GREEN)
    helipad(117, -10, 11.4, 45.6, 'b2cfb4')
    # Long slab under the solar roof.
    top = 66.0
    slab = [(64.4, 31), (128, 31), (128, 4), (64.4, 4)]
    for i, (a, b) in enumerate(outline(slab)):
        if i != 1:
            face(a, b, 8.8 if i == 0 else 21.9, top, 4.2, WHITE, 0, ribs=1)
    crown(slab, top, 1.6, WHITE, t=1.3)
    stone.flat(64.4, 128, 4, 31, top+.3, 'b9bab4')
    for k in range(8):
        solar(66.4+k*7.6, 73.6+k*7.6, 6, 24, top+.4, 3)
    for k in range(19):
        x = 66.5+k*3.2
        trim.box(x, x+.5, 25.4, 29.4, top+.3, top+1.5, WHITE)
    trim.box(66, 126, 25, 25.5, top+.3, top+1.7, WHITE)
    # South corner tower: plain centre block and white beams over the setbacks.
    corner = [(128, 53.6), (164.4, 53.6), (164.4, 8), (128, 8)]
    for i, (a, b) in enumerate(outline(corner)):
        a = (128, 31) if i == 3 else a
        face(a, b, 4.6 if i == 0 else 21.9, 66, 4.2, WHITE, 3 if i < 2 else 0, ribs=1, width=1.3, depth=.7)
    face((164.4, 53.6), (164.4, 31), .6, 21.9, 4.2, WHITE, 2, ribs=1)
    stone.wall((164.4, 53.6), (164.4, 31), -4.8, .6, SKIRT)
    stone.wall((128, 8), (128, 4), 21.9, top, WHITE)
    front(128, 164.4, 53.6, 3.4, (146,))
    stone.flat(128, 164.4, 8, 53.6, 66.05, '8b8d88')
    crown(corner, 66, .7, WHITE)
    stone.box(130, 151, 21, 50, 66.05, 70.4, 'cbb492')
    stone.box(129.6, 151.4, 20.6, 50.4, 70.4, 70.9, 'd6c3a4')
    for k in range(7):
        beam(134+k*3.3, 136.2+k*3.3, 7.4, 20, 70.9)
    for k in range(9):
        z = 20.5+k*3.3
        beam(152, 164.6, z, z+2, 70.9)
    beam(151, 152.5, 8, 53, 69.6)
    beam(132, 163.5, 19.2, 20.6, 69.6)
    for x in (134.6, 143.5, 152):
        for z in (8.2, 19.6):
            trim.box(x, x+.6, z, z+.6, 66.1, 70, WHITE, top=False)
    for z in (21, 34, 47.5):
        trim.box(163.4, 164, z, z+.6, 66.1, 70.9, WHITE, top=False)
    # Two storey front with its planted roof.
    lane(64, 128, 53.6, 8.8, (96, 100), color=WHITE)
    planter(68, 92, 36, 40, 8.8)
    planter(70, 96, 46, 51, 8.8, 3, 1.8)
    planter(100, 124, 46, 51, 8.8, 3, 1.7)
    stone.flat(72, 124, 41, 44, 8.86, 'a08a68')


def beam(x0, x1, z0, z1, y):
    trim.box(x0, x1, z0, z1, y, y+.9, 'eef0ee', bottom=True)


def links():
    """Bases, bridges and the tower link across the two gaps."""
    for x0, x1, z0, z1 in ((-63, -50.8, -48, -20), (-63, -50.8, 4, 40), (50.8, 64.2, -28, -4), (50.8, 64.2, 10, 38)):
        stone.box(x0, x1, z0, z1, -4.8, .4, SKIRT, .95, sides='sn')
        stone.flat(x0, x1, z0, z1, .4, PAVE, .9)
    for x0, x1, z0, z1, y0, y1 in ((-62.8, -51, -30, -21, 4.8, 13.2), (-64, -50.4, 9, 24, 4.8, 48.8),
                                   (51, 64, -22, -13, 4.8, 13.2), (50.4, 64.4, 12, 26, 4.8, 46.8)):
        face((x0, z1), (x1, z1), y0, y1, 4.2, CREAM2, 0, ribs=1)
        face((x1, z0), (x0, z0), y0, y1, 4.2, CREAM2, 0, ribs=1)
        stone.flat(x0, x1, z0, z1, y1, GREEN)
        stone.flat(x0, x1, z0, z1, y0-.12, CREAM2, .7, True)
        for z in (z0, z1-.4):
            stone.box(x0, x1, z, z+.4, y1, y1+1, CREAM2)


def walk():
    y = 3.75
    for x0, x1, z in ((-163, -129, 52.1), (-99, -52, 52.1), (-50.5, -19.5, 54), (20.5, 63, 54), (64, 163, 54.1)):
        canopy(x0, x1, z, 61.1, y, .4, 'e2e3df')
    for x0, x1, z in ((-128.6, -99.4, 52.1), (-19, 20, 54)):
        canopy(x0, x1, z, 61.1, 4.4, .55, '4f9150', 9.5)
        trim.box(x0-.1, x1+.1, 61, 61.17, 4.3, 5.25, 'f0f2f0')
        sig.wall((x0+.5, 61.18), (x1-.5, 61.18), 4.42, 4.56, '7fb39d')


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    east()
    west()
    new()
    links()
    walk()
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        maps(folder)
        for part in (stone, glass, trim, win, sig):
            part.make(folder)
        print('triangles', {p.name: sum(len(f)-2 for f in p.f) for p in (stone, glass, trim, win, sig)})
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_vertex_color='ACTIVE',
                                  export_image_format='AUTO', export_animations=False)


export_hero(build, 'asan-medical')
