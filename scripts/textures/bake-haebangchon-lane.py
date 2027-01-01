"""Pictures of the lane of Sinheung Market (Haebangchon): shop fronts with a room behind them, sign boards, walls, plants and fittings.

pip install bpy pillow numpy          (Blender as a module, 5.3)
python3 scripts/textures/bake-haebangchon-lane.py FONT_DIR /tmp/lane [name ...]      one cell or all, `all` packs only what is there
FONT_DIR: Google Fonts, SIL OFL 1.1 (https://github.com/google/fonts/tree/main/ofl), the files in FONT below.
Writes public/textures/haebangchon_lane.webp (day) and haebangchon_lane_glow.webp (what shines at night, half the size).
CELLS is copied by hand to public/markets/haebangchon-cells.js; tests/market-haebangchon.mjs compares the two.

Everything is modelled here. Photographs and road view of the market were looked at for kinds of boards, doors and walls; none is in the picture.
The fronts of neigh, oriole, cueva, studio, hof and hoe follow city photos of 2024 to 2026 and road view of July 2026. The boards over the shops are not pictures: haebangchon-signs.js.
The rooms come from bake-shop-rooms.py. Metres, a front looks down -Y and stands on z = 0.
"""
import importlib.util, math, os, random, sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('rooms', os.path.join(HERE, 'bake-shop-rooms.py')); R = importlib.util.module_from_spec(spec); spec.loader.exec_module(R)
block, rod, cyl, oval, area, bottle, plant = R.block, R.rod, R.cyl, R.oval, R.area, R.bottle, R.plant
pi, sin, cos = math.pi, math.sin, math.cos
lamp = R.area
def area(p, target, power, size, tint='ffe5c6', height=None):
    if NIGHT and p[1] < -1: return                     # the daylight of the rooms
    lamp(p, target, power, size, tint, height); bpy.context.collection.objects[-1].visible_glossy = False # no pale squares in the panes
R.area = area
W, H = 2048, 2048
FONT = dict(boldital='Poppins-BoldItalic', bagel='BagelFatOne-Regular', heavy='BlackHanSans-Regular', brush='NanumBrushScript-Regular', dokdo='EastSeaDokdo-Regular', serif='SongMyung-Regular', square='DoHyeon-Regular', round='Jua-Regular', gothic='GothicA1-Bold', pen='NanumPenScript-Regular', old='YeonSung-Regular', latin='PlayfairDisplay', tube='Jua-Regular', kirang='KirangHaerang-Regular')
FW, FH = 3.3, 2.45                                     # a front in metres
# name: [x, y, w, h] in pixels from the top left, metres wide, metres high
CELLS, SIZE = {}, {}
def cell(n, x, y, w, h, mw, mh): CELLS[n] = [x, y, w, h]; SIZE[n] = (mw, mh)
for i, n in enumerate(['toast', 'grill', 'hof', 'noodle', 'wine', 'shop', 'arcade', 'den']): cell(n, 4 + i % 4 * 512, 4 + i // 4 * 384, 504, 376, FW, FH)
for i, n in enumerate(['neigh', 'oriole', 'cueva', 'studio']): cell(n, 4 + i*512, 1540, 504, 376, FW, FH)
cell('hoe', 4, 772, 392, 291, FW, FH); cell('nbf', 404, 772, 504, 90, 3.2, .571); cell('cuevab', 404, 868, 130, 200, .52, .8); cell('festa', 542, 868, 130, 200, .52, .8); cell('notice', 680, 868, 300, 184, .98, .6); cell('meat', 1000, 826, 320, 238, FW, FH); cell('pane', 1328, 826, 240, 150, 1.6, 1.0); cell('chung', 1650, 772, 392, 291, FW, FH)
for i, n in enumerate(['lw', 'lc', 'ly', 'lr', 'lt', 'lo']): cell(n, 1000 + i*48, 776, 40, 40, .1, .1)      # plain colours that shine at night: letters read them
cell('shut', 4, 1072, 330, 246, FW, FH); cell('up', 342, 1080, 300, 220, 3.0, 2.2); cell('pave', 650, 1080, 256, 256, 2.4, 2.4); cell('brick', 914, 1080, 240, 256, 1.5, 1.6)
cell('chalk', 1242, 1176, 130, 200, .52, .8); cell('menu', 1380, 1176, 130, 200, .52, .8)
cell('ac', 1752, 1106, 160, 116, .82, .595); cell('meter', 1920, 1106, 56, 76, .22, .3); cell('box', 1984, 1106, 52, 76, .2, .29)
cell('palm', 1516, 1230, 150, 298, .6, 1.19); cell('bush', 1674, 1230, 180, 180, .8, .8); cell('vine', 1862, 1230, 176, 180, .7, .716)
cell('stripe', 4, 1326, 160, 96, 1.6, .96); cell('red', 172, 1326, 160, 96, 1.6, .96); cell('green', 4, 1430, 160, 96, 1.6, .96); cell('cream', 172, 1430, 160, 96, 1.6, .96)
cell('duct', 342, 1308, 120, 220, .4, .733); cell('wood', 470, 1344, 170, 184, 1, 1.08); cell('plaster', 650, 1344, 256, 184, 2.4, 1.725); cell('crate', 914, 1344, 120, 90, .44, .33); cell('tin', 1042, 1344, 112, 90, 1, .8)
cell('slat', 914, 1442, 240, 86, 1.5, .5375); cell('white', 1244, 1386, 52, 60, .1, .1); cell('warm', 1244, 1456, 52, 60, .1, .1); cell('fan', 1306, 1384, 120, 120, .5, .5); cell('fire', 1434, 1384, 76, 144, .22, .417)
GLOW = {'toast', 'grill', 'hof', 'noodle', 'wine', 'shop', 'arcade', 'den', 'neigh', 'oriole', 'cueva', 'studio', 'hoe', 'meat', 'chung', 'nbf', 'up', 'warm'}
LIT = dict(lw='fbf6ea', lc='f3dfae', ly='f6c64a', lr='e8402c', lt='4fd8b0', lo='f08a2a')
CLEAR = {'palm', 'bush', 'vine'}                       # leaves on nothing
rng = random.Random()

# ---------------------------------------------------------------- materials
def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; return m, t, t.nodes['Principled BSDF']
def rgba(h): return (*R.linear(h), 1)
def noise(t, scale, detail=6, stretch=(1, 1, 1), rough=.6):
    c = t.nodes.new('ShaderNodeTexCoord'); k = t.nodes.new('ShaderNodeMapping'); k.inputs['Scale'].default_value = stretch; n = t.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    t.links.new(c.outputs['Object'], k.inputs[0]); t.links.new(k.outputs[0], n.inputs['Vector']); return n.outputs[0]
def ramp(t, v, stops):
    r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (p, c) in zip(e, stops): q.position = p; q.color = rgba(c)
    t.links.new(v, r.inputs[0]); return r.outputs[0]
def mul(t, a, b, k=1.):
    m = t.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'; m.inputs[0].default_value = k; t.links.new(a, m.inputs[6]); t.links.new(b, m.inputs[7]); return m.outputs[2]
def bump(t, s, v, k, d=.004):
    b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = k; b.inputs['Distance'].default_value = d; t.links.new(v, b.inputs['Height']); t.links.new(b.outputs[0], s.inputs['Normal'])
def flat(t, h): n = t.nodes.new('ShaderNodeRGB'); n.outputs[0].default_value = rgba(h); return n.outputs[0]
def dirt(t, k=.55): # rain runs from above, blotches, dust at the foot
    a = ramp(t, noise(t, 2.2, 9, (3, 3, .3), .7), [(.3, 'a59c8d'), (.52, 'ffffff')]); b = ramp(t, noise(t, 1.9, 10, rough=.65), [(.3, 'b3aa9b'), (.58, 'ffffff')]); return mul(t, a, b, k)

def material(name):
    """hex: paint. !hex: lamp. kind:hex for the rest"""
    m, t, s = nodes(name); kind, _, tint = name.partition(':'); L = t.links.new
    if name[0] == '!':
        k, _, power = name[1:].partition('*'); s.inputs['Emission Color'].default_value = rgba(k); s.inputs['Emission Strength'].default_value = float(power or 4.3) * (1 if NIGHT else .75); s.inputs['Base Color'].default_value = rgba(k); return m
    if kind == 'wood':
        g = ramp(t, noise(t, 9, 10, (15, 15, .8)), [(.3, '6b625a'), (.5, 'd6cec6'), (.68, 'ffffff')]); L(mul(t, mul(t, flat(t, tint), g, .75), dirt(t), .35), s.inputs[0]); s.inputs['Roughness'].default_value = .42; bump(t, s, noise(t, 9, 10, (15, 15, .8)), .25)
    elif kind == 'plank':
        g = ramp(t, noise(t, 9, 10, (.8, 15, 15)), [(.3, '6b625a'), (.5, 'd6cec6'), (.68, 'ffffff')]); L(mul(t, mul(t, flat(t, tint), g, .8), dirt(t), .3), s.inputs[0]); s.inputs['Roughness'].default_value = .5; bump(t, s, noise(t, 9, 10, (.8, 15, 15)), .3)
    elif kind in ('brick', 'tile'):
        c = t.nodes.new('ShaderNodeTexCoord'); q = t.nodes.new('ShaderNodeMapping'); q.inputs['Rotation'].default_value = (-pi/2, 0, 0); b = t.nodes.new('ShaderNodeTexBrick'); L(c.outputs['Object'], q.inputs[0]); L(q.outputs[0], b.inputs[0])
        a, d, joint = tint.split('/'); b.inputs[1].default_value = rgba(a); b.inputs[2].default_value = rgba(d); b.inputs[3].default_value = rgba(joint); b.inputs['Scale'].default_value = 1
        b.inputs['Brick Width'].default_value, b.inputs['Row Height'].default_value, b.inputs['Mortar Size'].default_value = (.2, .067, .0055) if kind == 'brick' else (.2, .1, .003); b.inputs['Mortar Smooth'].default_value = .25
        v = ramp(t, noise(t, 14, 8), [(.3, '9a9088'), (.65, 'ffffff')]); L(mul(t, mul(t, b.outputs[0], v, .8), dirt(t), .6 if kind == 'brick' else .3), s.inputs[0]); s.inputs['Roughness'].default_value = .85 if kind == 'brick' else .25
        inv = t.nodes.new('ShaderNodeInvert'); L(b.outputs[1], inv.inputs[1]); bump(t, s, inv.outputs[0], .7, .008)
    elif kind in ('plaster', 'concrete'):
        L(mul(t, mul(t, flat(t, tint), dirt(t), .95), ramp(t, noise(t, 26, 8), [(.3, 'cfc8bc'), (.6, 'ffffff')]), .8), s.inputs[0]); s.inputs['Roughness'].default_value = .9; bump(t, s, noise(t, 38, 10), .35)
    elif kind == 'metal': # painted steel, a little chipped and run with rust
        v = noise(t, 7, 12, rough=.75); L(mul(t, mul(t, flat(t, tint), dirt(t), .2), ramp(t, v, [(.0, '3a1c10'), (.31, '6e3c22'), (.355, 'ffffff')]), .8), s.inputs[0]); s.inputs['Roughness'].default_value = .5; s.inputs['Specular IOR Level'].default_value = .2; bump(t, s, noise(t, 60, 3), .06)
    elif kind == 'steel':
        L(mul(t, flat(t, tint or 'c9cdd0'), ramp(t, noise(t, 6, 8, (1, 1, 5)), [(.3, 'a5a5a5'), (.7, 'ffffff')]), .8), s.inputs[0]); s.inputs['Metallic'].default_value = .9; s.inputs['Roughness'].default_value = .3
    elif kind == 'brass': s.inputs[0].default_value = rgba('d8a95c'); s.inputs['Metallic'].default_value = .85; s.inputs['Roughness'].default_value = .28
    elif kind == 'lacquer': L(mul(t, flat(t, tint), dirt(t), .35), s.inputs[0]); s.inputs['Roughness'].default_value = .16; s.inputs['Specular IOR Level'].default_value = .25; s.inputs['Coat Weight'].default_value = .12
    elif kind == 'cloth':
        L(mul(t, mul(t, flat(t, tint), dirt(t), .5), ramp(t, noise(t, 260, 2), [(.35, 'd5d5d5'), (.6, 'ffffff')]), .6), s.inputs[0]); s.inputs['Roughness'].default_value = .95
    elif kind == 'glass':
        for l in list(t.links): t.links.remove(l)
        o = t.nodes['Material Output']; a, g, x, f = (t.nodes.new('ShaderNode' + n) for n in ('BsdfTransparent', 'BsdfGlossy', 'MixShader', 'Fresnel')); a.inputs[0].default_value = rgba(tint or 'e6eeec'); g.inputs['Roughness'].default_value = .02; f.inputs[0].default_value = 1.5
        L(f.outputs[0], x.inputs[0]); L(a.outputs[0], x.inputs[1]); L(g.outputs[0], x.inputs[2]); L(x.outputs[0], o.inputs[0])
    elif kind == 'frost': s.inputs[0].default_value = rgba(tint); s.inputs['Alpha'].default_value = .82; s.inputs['Roughness'].default_value = .5
    elif kind == 'leaf': L(mul(t, flat(t, tint), ramp(t, noise(t, 20, 4), [(.3, 'a8a890'), (.7, 'ffffff')]), .9), s.inputs[0]); s.inputs['Roughness'].default_value = .45; s.inputs['Transmission Weight'].default_value = 0
    elif kind == 'granite':
        L(mul(t, mul(t, flat(t, tint), ramp(t, noise(t, 210, 3), [(.32, 'a9a7a2'), (.55, 'ffffff')]), .8), ramp(t, noise(t, 1.7, 9), [(.32, 'a29c90'), (.6, 'ffffff')]), .8), s.inputs[0]); s.inputs['Roughness'].default_value = .8; bump(t, s, noise(t, 170, 3), .2, .002)
    else:
        col = name if len(name) == 6 else 'ff00ff'; s.inputs[0].default_value = rgba(col); metal = name in (R.bronze, R.iron); s.inputs['Roughness'].default_value = .32 if metal else .55; s.inputs['Metallic'].default_value = .78 if metal else 0
    return m

LETTERS = []
def word(text, x, z, size, mat, font='gothic', y=-.02, deep=.012, wide=None, stand=False, tilt=0, gap=1., bevel=.002):
    """raised letters, their middle at (x, z), size = height of a letter. y: how far before the plane; deep: thickness"""
    LETTERS.append((text, x, z, size, mat, font, y, deep, wide, stand, tilt, gap, bevel))

def letters(fonts):
    for text, x, z, size, mat, font, y, deep, wide, stand, tilt, gap, bevel in LETTERS:
        c = bpy.data.curves.new(text, 'FONT'); c.font = bpy.data.fonts.load(os.path.join(fonts, FONT[font] + '.ttf'), check_existing=True); c.body = '\n'.join(text) if stand else text
        if font == 'tube': c.fill_mode = 'NONE'
        c.size = 1; c.align_x = 'CENTER'; c.space_character = gap; c.space_line = .95; c.extrude = deep / 2 / size; c.bevel_depth = 0 if font in ('serif', 'brush', 'dokdo', 'kirang', 'old') else bevel / size; c.resolution_u = 8
        o = bpy.data.objects.new(text, c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
        b = [Vector(v) for v in o.bound_box]; lo, hi = [min(v[k] for v in b) for k in (0, 1)], [max(v[k] for v in b) for k in (0, 1)]; k = size / ((hi[1] - lo[1]) / (len(text) if stand else 1)); kx = min(k, wide / (hi[0] - lo[0])) if wide else k
        o.rotation_euler = (pi/2, tilt, 0); o.scale = (kx, k, k); q = Vector(((lo[0] + hi[0]) / 2 * kx, 0, (lo[1] + hi[1]) / 2 * k)); q.rotate(__import__('mathutils').Euler((0, tilt, 0))); o.location = Vector((x, y, z)) - q; c.materials.append(MAT(mat))
        if font == 'tube': # one short tube for each step of the outline: a bevel over a sharp corner grows a spike
            c.bevel_depth = 0; bpy.context.view_layer.update(); M = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); t = bpy.data.curves.new('tube', 'CURVE'); t.dimensions = '3D'; t.bevel_depth = bevel; t.use_fill_caps = True; t.materials.append(MAT(mat))
            for e in M.edges:
                l = t.splines.new('POLY'); l.points.add(1)
                for i in (0, 1): l.points[i].co = (*(o.matrix_world @ M.vertices[e.vertices[i]].co), 1)
            bpy.context.collection.objects.link(bpy.data.objects.new('tube', t)); bpy.data.objects.remove(o)

MATS = {}
def MAT(n):
    if n not in MATS: MATS[n] = material(n)
    return MATS[n]

# ---------------------------------------------------------------- parts of a front. The wall plane is y = 0, the room behind starts at .25
def frame(x0, x1, z0, z1, mat, bars=(), rails=(), t=.05, y=.04, pane='glass:e9f0ee', d=.07):
    for x in (x0 + t/2, x1 - t/2, *bars): block(mat, x, y, (z0 + z1)/2, t if x in (x0 + t/2, x1 - t/2) else t*.7, d, z1 - z0)
    for z in (z0 + t/2, z1 - t/2, *rails): block(mat, (x0 + x1)/2, y, z, x1 - x0, d*.96, t if z in (z0 + t/2, z1 - t/2) else t*.6)
    if pane: block(pane, (x0 + x1)/2, y + .012, (z0 + z1)/2, x1 - x0 - t, .004, z1 - z0 - t)
def wall(mat, holes, x0=-1.8, x1=1.8, z1=2.75, d=.2):
    """a wall with rectangular holes [x0, x1, z0, z1], left to right"""
    at = x0
    for a, b, lo, hi in holes:
        block(mat, (at + a)/2, d/2, z1/2, a - at, d, z1)
        if lo > .001: block(mat, (a + b)/2, d/2, lo/2, b - a, d, lo)
        block(mat, (a + b)/2, d/2, (hi + z1)/2, b - a, d, z1 - hi); at = b
    block(mat, (at + x1)/2, d/2, z1/2, x1 - at, d, z1)
def handle(x, z, mat='brass', h=.36): rod(mat, (x, -.05, z - h/2), (x, -.05, z + h/2), .011); [rod(mat, (x, -.05, z + s*h*.4), (x, .02, z + s*h*.4), .008) for s in (-1, 1)]
def paper(x, z, w, h, tint='f1ead9', y=-.012, turn=0, rows=5, ink='3a332b'):
    block(tint, x, y, z, w, .002, h)
    for i in range(rows): k = rng.uniform(.4, .8); block(ink, x - w*(.4 - k*.4), y - .002, z + h*(.36 - i*.72/max(1, rows - 1)), w*k, .001, h*.035)
def sconce(x, z, power=9):
    block('metal:2c2a28', x, -.02, z, .07, .04, .12); cyl('metal:2c2a28', x, -.1, z + .06, .075, .03, .02); cyl('!ffc877*7', x, -.1, z - .05, .05, .1); area((x, -.18, z), (x, .1, z - .6), power, .1, 'ffb45e')
def lantern(x, y, z, r=.13, c='!e0402a*1.6'):
    oval(c, (x, y, z), (r, r, r*1.1), n=20); cyl('2a2420', x, y, z + r*1.02, r*.45, .03); cyl('2a2420', x, y, z - r*1.12, r*.4, .03); rod('2a2420', (x, y, z + r), (x, y, 2.9), .004)
def glassware(x, y, z, n, r=.035):
    for i in range(n): cyl('frost:e8f0ee', x + i*.085, y, z, r*.8, .11, r); cyl('frost:e8f0ee', x + i*.085, y + .08, z, r*.8, .11, r)
def plates(x, y, z, n=12): [cyl('f3efe6', x, y, z + i*.013, .07, .009, .105) for i in range(n)]
def fern(x, y, z, s=.35, n=16):
    for i in range(n):
        a, k = rng.random()*2*pi, rng.uniform(.5, 1)*s; q = [(x + cos(a)*k*t, y + sin(a)*k*t*.6, z + s*.75*math.sin(t*2.1)*rng.uniform(.95, 1.05)) for t in (0, .35, .7, 1)]
        for a0, b0 in zip(q, q[1:]): rod('leaf:4c6b35', a0, b0, .003, n=5)
        for t in range(1, 10): u = t/10*3; j = min(2, int(u)); p = Vector(q[j]).lerp(Vector(q[j + 1]), u - j); oval(rng.choice(['leaf:587a3a', 'leaf:46672f', 'leaf:6c8c48']), tuple(p), (.05*s/.35, .015*s/.35, .003), (rng.uniform(-.7, .7), rng.uniform(-.5, .5), a + (1.1 if t % 2 else -1.1)), n=6)
def hangplant(x, y, z, s=.3): cyl('9a6a4a', x, y, z, .07, .1, .09); [rod('leaf:5d7a3e', (x, y, z + .1), (x + cos(i)*.16*s/.3, y + sin(i)*.12, z - rng.uniform(.05, .5)*s/.3), .006, .002, 5) for i in range(26)]
def string(z=2.2, n=9, y=.7):
    for i in range(n): x = -1.6 + i*3.2/(n - 1); oval('!ffc56a*14', (x, y, z - .05*(i % 2)), (.028, .028, .036)); rod('26231f', (x, y, z), (x, y, z + .4), .004)

def toast():
    R.cafe(); wall('plaster:d8d0c0', [(-1.5, 1.52, 0, 2.3)]); wood = 'wood:a85c2a'
    for i in range(4): x = -1.5 + i*.755; frame(x, x + .755, .03, 2.3, wood, rails=(.62,), t=.085); block(wood, x + .3775, .05, .33, .6, .03, .5)
    for x in (-.8, .71): handle(x, 1.1)
    paper(-1.12, 1.35, .22, .3); paper(1.15, 1.5, .18, .24, 'e8d9a8', rows=4); block('f7f3ea', .3, .028, 1.55, .2, .002, .2); string(2.15); block('wood:9c5a2c', 0, -.05, .02, 3.1, .16, .04)
def grill():
    R.dining(); wall('concrete:8f8a82', [(-1.56, .55, .78, 2.32), (.68, 1.54, 0, 2.32)]); k = 'metal:2b2d2c'
    frame(-1.56, .55, .78, 2.32, k, bars=(-1.03, -.5, .02), rails=(1.9,), t=.045); frame(.68, 1.54, .02, 2.32, k, rails=(.5, 1.9), t=.06); block(k, 1.11, .05, .26, .76, .02, .44); handle(.78, 1.12, 'steel:', .5)
    block('plank:7b4a2c', -.5, -.06, .76, 2.2, .26, .05); [lantern(x, .55, 1.95) for x in (-1.2, -.5, .2)]; block('brick:69342a/803f30/7a7268', -.505, -.012, .36, 2.12, .03, .72)
    for i in range(3): bottle(-1.4 + i*.09, -.06, .79, .24, '3f5b35', .032)
    glassware(-.2, -.1, .79, 4); paper(.3, 1.4, .2, .28, 'f4e3b0', y=.02)
def hof(): # the dried pollack shop: green folding doors, then glass under a paper lattice with the menu in red
    R.dining(); area((0, 1.2, 2.8), (0, 2, .5), 110, 2, 'ff9a58'); g = 'metal:1c5230'; b = 'wood:2e1a12'; wall(b, [(-1.55, .1, .9, 2.3), (.22, 1.56, 0, 2.3)])
    frame(-1.55, .1, .9, 2.3, g, bars=(-1.14, -.725, -.31), t=.07, pane=None); [frame(-1.55 + i*.09, -1.36 + i*.09, .95, 2.24, g, t=.04, y=-.04 - i*.03) for i in range(2)]; block('plank:8a5a34', -.725, -.1, .9, 1.7, .36, .05)
    for i in range(16): block(g, -1.5 + i*.105, -.006, .45, .09, .02, .86)
    frame(.22, .89, .02, 2.3, b, rails=(.5,), t=.07); frame(.89, 1.56, .02, 2.3, b, rails=(.5,), t=.07); [block('!f3dcae*.55' if NIGHT else 'd9c9a4', x, .07, 1.38, .58, .006, 1.72) for x in (.555, 1.225)]; [block('wood:3a2216', x, .04, .26, .56, .03, .42) for x in (.555, 1.225)]
    for x in (.555, 1.225): # lattice
        for q in (-.2, .0, .2): block('8f7a58', x + q, .058, 1.4, .014, .008, 1.66)
        for i in range(8): block('8f7a58', x + (-.1 if i % 2 else .1), .057, .72 + i*.2, .36, .008, .014)
    for i, t in enumerate(['노가리', '구운김', '군라면', '빠삭이', '생맥주']): word(t, 1.21, 1.95 - i*.24, .15, 'b0281c', 'brush', .05, .002, .46, bevel=0)
    [lantern(-1.25 + i*.52, .45, 2.05, .1, '!ffb347*2.4') for i in range(3)]; handle(.84, 1.1, 'metal:1b1b1b', .3)
    for i in range(3): x = -1.2 + i*.42; cyl('glass:f6e7b8', x, -.12, .925, .038, .13, .045); cyl('d99a2e', x, -.12, .93, .034, .1, .04); cyl('fbf5e4', x, -.12, 1.03, .042, .028)
def noodle():
    R.canteen(); k = 'steel:b9bcba'; wall('tile:d9dcd2/cfd6cb/a9a69a', [(-1.52, 1.52, .06, 2.32)])
    for i in range(4): x = -1.52 + i*.76; frame(x, x + .76, .06, 1.95, k, rails=(.85,), t=.055, y=.04 + .05*(i in (1, 2))); block('frost:dfe6e2', x + .38, .045 + .05*(i in (1, 2)), .47, .66, .006, .74)
    frame(-1.52, 1.52, 1.95, 2.32, k, bars=(-.76, 0, .76), t=.05)
    handle(-.1, 1.0, 'steel:', .2); handle(.1, 1.0, 'steel:', .2); paper(1.2, .55, .2, .26, 'f6f1e2')
def wine():
    R.bar(); wall('brick:6f3a2c/8c4a37/857c70', [(-1.5, .5, .95, 2.3), (.72, 1.5, 0, 2.3)]); k = 'wood:33251d'
    frame(-1.5, .5, .95, 2.3, k, bars=(-.83, -.16), t=.08, pane=None); frame(.72, 1.5, .02, 2.3, k, rails=(.8,), t=.09); block(k, 1.11, .05, .43, .62, .03, .7); handle(.83, 1.12)
    block('plank:8d5a36', -.5, .12, .94, 2.05, .5, .05); block('plank:6e452b', -.5, .3, 2.0, 2.0, .2, .03)
    for i in range(15): bottle(-1.38 + i*.125, .3, 2.015, rng.uniform(.17, .24), rng.choice(['6a1f22', 'c9a24a', '2f4a35', 'b0482a', 'd9d2bc', '233a55']), .03)
    glassware(-1.36, .02, .965, 3); plates(-.92, .08, .965); fern(-.4, .16, .98, .22, 14); fern(.05, .16, .98, .24, 14); hangplant(.38, .2, 2.05); hangplant(-1.44, .2, 2.05, .2); [rod('26231f', (x, .5, 2.2), (x, .5, 3), .004) or oval('!ffbe66*9', (x, .5, 2.16), (.045, .045, .06)) for x in (-1.0, -.1)]
    sconce(.61, 1.75); paper(-1.42, 1.3, .1, .2, y=-.01)
def shop():
    R.boutique(); wall('brick:7a4030/98573f/8d8478', [(-1.5, .1, .5, 2.2), (.55, 1.4, 0, 2.2)]); k = 'wood:5b2f22'
    frame(-1.5, .1, .5, 2.2, k, bars=(-.7,), rails=(1.75,), t=.08); block(k, -.7, -.04, .47, 1.75, .18, .07); block(k, .975, .1, 2.13, .9, .1, .14); [block(k, x, .06, 1.1, .1, .16, 2.2) for x in (.55, 1.4)]
    block(k, .42, -.12, 1.08, .05, .5, 2.1); sconce(.33, 1.7); sconce(1.56, 1.7, 7); hangplant(-1.35, -.1, 1.85, .3)
def arcade():
    R.room('2a2340', '1c1830', '3a3444', '1b1a26', 'c48aff', 60)
    for i in range(5):
        x = -1.9 + i*.95; c = ['d2407a', '3a78c8', 'd8a030', '3fae8a', '8a4ac0'][i]; block('25222c', x, 2.6, .9, .7, .7, 1.8); block(c, x, 2.24, .45, .62, .02, .7); block('!' + ['7fe0ff', 'ffd25a', 'ff7ab0', '9dff9a', 'ffb060'][i] + '*3', x, 2.23, 1.28, .5, .02, .38); block('!' + c + '*4', x, 2.2, 1.7, .64, .05, .16); block('17151b', x, 2.12, .93, .66, .28, .05)
        for j in range(4): cyl(['e04a3a', 'e8c23a', '4a9ae0', '4ac06a'][j], x - .1 + j*.1, 2.08, .955, .026, .02)
        cyl('8a2a35', x, 1.55, .5, .17, .06); cyl(R.iron, x, 1.55, 0, .03, .5)
    area((-1, 1, 2.6), (-1, 2.5, 1), 60, 1.5, 'ff4aa8'); area((1.2, 1, 2.6), (1, 2.5, 1), 60, 1.5, '3ac8ff'); k = 'metal:23232b'; wall('tile:2c2f45/353a55/1a1a22', [(-1.5, .56, .5, 2.28), (.68, 1.52, 0, 2.28)])
    frame(-1.5, .56, .5, 2.28, k, bars=(-.47,), t=.06); frame(.68, 1.52, .02, 2.28, k, rails=(.3,), t=.07); handle(.8, 1.1, 'steel:', .5)
    for z, c in ((.44, 'ff5ab8'), (2.36, '4ad8ff')): rod('!' + c + '*9', (-1.55, -.03, z), (.6, -.03, z), .012)
    pass
def den():
    R.bookseller(); k = 'metal:2f5a48'; wall('metal:35634f', [(-1.5, .52, .62, 2.26), (.68, 1.5, 0, 2.26)]); frame(-1.5, .52, .62, 2.26, k, bars=(-.83, -.16), rails=(1.85,), t=.07); frame(.68, 1.5, .02, 2.26, 'wood:b0743c', rails=(.75,), t=.1); block('wood:b0743c', 1.09, .05, .4, .62, .03, .62); handle(.8, 1.1)
    for x in (-1.0, -.0): block(k, x, -.012, .32, .82, .02, .4); block('metal:3d7059', x, -.024, .32, .7, .01, .28)
    paper(1.09, 1.5, .26, .34, 'f3e8cc'); [oval('!ffd08a*8', (x, .6, 2.05), (.06, .06, .06)) for x in (-1.1, -.5, .1)]; block('plank:8d5a36', -.49, -.05, .6, 2.1, .2, .04)
    for i in range(6): block(['b0493a', '3d6d86', 'd0a03e', '597d55', '7a5788', 'c27a4a'][i], -1.3 + i*.31, .2, .75, .24, .1, .22)

# ---------------------------------------------------------------- fronts after photos of the market (2024 to 2026)
def archtop(m, x0, x1, z, rise, top, d=.2, n=26):
    """fills the wall over an arched opening: the arch starts at z and is rise high"""
    for i in range(n): x = x0 + (i + .5)*(x1 - x0)/n; q = z + rise*math.sqrt(max(0, 1 - ((x - (x0 + x1)/2)/((x1 - x0)/2))**2)); block(m, x, d/2 + .001, (q + top)/2, (x1 - x0)/n + .002, d, top - q)
def ribs(m, x0, x1, z, rise, r=.028, y=-.01, n=22):
    P = [(x0 + (i/n)*(x1 - x0), y, z + rise*math.sqrt(max(0, 1 - (2*i/n - 1)**2))) for i in range(n + 1)]; [rod(m, a, b, r, n=8) for a, b in zip(P, P[1:])]; [rod(m, (x, y, .02), (x, y, z), r, n=8) for x in (x0, x1)]
def neigh(): # open to the lane under a wooden soffit, a blue grey tiled pillar, black folding doors pushed aside
    R.cafe(); wall('tile:9fb2ae/8ba39f/b3beb8', [(-1.36, 1.6, 0, 2.3)]); k = 'metal:1d1e1e'; block('wood:b4793f', .12, .16, 2.36, 2.96, .5, .1); block('wood:b4793f', .12, .3, 2.24, 2.96, .1, .14)
    for i in range(3): frame(-1.36 + i*.1, -1.28 + i*.1 + .1, .03, 2.2, k, t=.035, y=.1 + i*.05); frame(1.3 + i*.1, 1.42 + i*.1, .03, 2.2, k, t=.035, y=.2 - i*.05)
    block('plank:8f5a30', -.25, .55, .98, 1.5, .5, .05); block('tile:c79a3c/b88a30/d0a650', -.25, .6, .48, 1.42, .36, .95); plates(-.75, .5, 1.0, 7); glassware(-.1, .45, 1.0, 5); paper(.28, 1.12, .18, .24, 'f7f1e2', y=.32)
    [rod(k, (x, .9, 2.2), (x, .9, 3), .006) or cyl(k, x, .9, 2.02, .12, .16, .03) or oval('!ffd08a*9', (x, .9, 2.0), (.05, .05, .05)) for x in (-.7, .1, .9)]; fern(1.12, .3, .02, .5, 18); hangplant(-1.12, .02, 2.1, .4); block('wood:9a5f33', .1, -.03, .015, 3.0, .24, .03)
def oriole(): # chestnut wood with arched door and windows, plates on shelves behind
    R.canteen(); m = 'wood:5a2c1a'; f = 'wood:7a4022'; O = [(-1.5, -.52, .0, 2.2), (-.42, .56, .0, 2.2), (.66, 1.52, .0, 2.2)]; wall(m, O)
    for a, b, _, hi in O: archtop(m, a, b, 1.78, .4, hi + .02); ribs(f, a + .02, b - .02, 1.76, .39)
    for a, b in ((-1.48, -.54), (.68, 1.5)): block(f, (a + b)/2, .06, .36, b - a, .06, .7); block('wood:6a3620', (a + b)/2, .02, .36, b - a - .2, .03, .5); block(f, (a + b)/2, .05, .73, b - a, .1, .05); block('glass:e9efe6', (a + b)/2, .08, 1.4, b - a, .004, 1.3); block(f, (a + b)/2, .06, 1.45, .035, .05, 1.42)
    for s in (-1, 1): block(f, .07 + s*.42, .24, .98, .05, .45, 1.92, s*.0); block('glass:e9efe6', .07 + s*.41, .24, 1.2, .004, .36, 1.2)
    for z in (1.1, 1.42, 1.74): block('plank:9a6538', .1, 1.5, z, 2.9, .3, .03); [plates(-1.2 + i*.24, 1.45, z + .016, 5 + i*3 % 7) for i in range(11)]
    block('a81e18', -.92, .04, 1.0, .3, .012, .16); word('OPEN', -.92, 1.0, .07, 'f6efe0', 'gothic', .03, .001, .24, bevel=0); [oval('!ffc98a*9', (x, .9, 2.12), (.06, .06, .06)) for x in (-1, 0, 1)]; sconce(-.47, 1.85, 5); sconce(.61, 1.85, 5); paper(1.1, 1.35, .22, .3, 'f3e6c4', y=.07)
def cueva(): # brick wall, a black arch, a carved wardrobe that is the door, lanterns
    R.bookseller(); b = 'brick:a85f38/bd7a4c/8d5130'; wall(b, [(-1.52, -.92, 0, 2.2), (.3, 1.34, 0, 2.2)]); archtop(b, -1.52, -.92, 1.72, .3, 2.22); block('0b0a09', -1.22, .17, 1, .6, .02, 2.0); block('wood:3a1d12', -1.22, .08, .03, .62, .2, .06)
    w = 'wood:4a2012'; block(w, .82, -.05, 2.22, 1.2, .26, .14); block(w, .82, -.07, 2.32, 1.0, .2, .08); [block(w, x, -.02, 1.08, .09, .22, 2.16) for x in (.27, 1.37)]; [oval(w, (.82 + s*.24, -.1, 2.36), (.2, .04, .07)) for s in (-1, 1)]; oval('brass', (.82, -.13, 2.36), (.05, .03, .05))
    for s in (-1, 1): # both doors stand open into the room
        block(w, .82 + s*.47, .33, 1.06, .05, .5, 2.0); block('wood:63301c', .82 + s*.44, .33, 1.5, .02, .36, .8); block('wood:63301c', .82 + s*.44, .33, .5, .02, .36, .6)
    [block(['3b4d6b', '7a2f2a', 'cbbf9f', '2f3a30', '8a6a3a', '20242c'][i], .52 + i*.12, .75, 1.35, .05, .4, 1.0) for i in range(6)]; rod('brass', (.3, .75, 1.9), (1.34, .75, 1.9), .012)
    archtop('concrete:c9b496', -.62, -.22, 1.5, .18, 1.72, .02); block('concrete:c9b496', -.42, -.012, 1.12, .46, .03, .06); [block('concrete:c9b496', x, -.012, 1.3, .06, .03, .42) for x in (-.64, -.2)]; block('brick:7d4a2e/8d5a3a/6d3f28', -.42, .0, 1.35, .4, .012, .45)
    sconce(-.42, 1.95, 7); sconce(.12, 1.9, 7); oval('b5231c', (.12, -.12, 1.62), (.07, .05, .13)); rod('b5231c', (.12, -.12, 1.5), (.12, -.12, 1.25), .02, .035); paper(-1.62, 1.35, .12, .16, 'e9dcbc', rows=3)
def studio(): # a photo studio behind dark brown panels, its door open on a white room
    R.room('e9ecef', 'f3f5f7', 'b9b6b0', 'f2f2f0', 'dfe8ff', 260); m = 'wood:5a2e20'; wall(m, [(-1.48, -1.08, .85, 2.0), (-.3, .32, 0, 2.05), (.78, 1.4, .9, 1.75)]); t = 'wood:6c3a29'
    for x0, x1, z0, z1 in ((-1.55, -1.01, .78, 2.07), (.71, 1.47, .83, 1.82)): [block(t, x, -.012, (z0 + z1)/2, .05, .04, z1 - z0) for x in (x0, x1)]; [block(t, (x0 + x1)/2, -.012, z, x1 - x0 + .05, .04, .05) for z in (z0, z1)]
    for z0, z1, x0, x1 in ((.15, .68, -1.5, -.45), (.15, .72, .5, 1.5), (1.95, 2.28, .6, 1.5), (.85, 2.0, -.9, -.42)): [block(t, x, -.006, (z0 + z1)/2, .025, .02, z1 - z0) for x in (x0, x1)]; [block(t, (x0 + x1)/2, -.006, z, x1 - x0, .02, .025) for z in (z0, z1)]
    block('!f4f7ff*2.2', -1.28, .12, 1.72, .38, .02, .22); block('!fff0e4*1.6', -1.28, .12, 1.42, .38, .02, .16); block('b8231d', -1.28, .1, 1.08, .38, .02, .4); block('!e9e4d4*1.1', 1.09, .14, 1.32, .6, .02, .84); block('cloth:20242c', -.18, .3, 1.02, .2, .08, 2.0); block('metal:2a2a2c', .01, .02, 2.03, .66, .1, .05); block('brass', -.62, -.014, 1.68, .12, .01, .07); word('1107', -.62, 1.68, .04, '1d1512', 'gothic', -.022, .001, bevel=0)
    paper(.0, 0, .01, .01, rows=1); block('d9c79c', .55, -.012, 1.1, .16, .006, .36)
def hoe(): # the raw fish shop: aluminium doors, blue below, its name in round letters on the glass, a tank
    R.canteen(); k = 'steel:c4c8c8'; wall('tile:dfe4e2/d3dad8/aab0ae', [(-1.54, 1.54, .04, 2.3)])
    for i in range(4): x = -1.54 + i*.77; frame(x, x + .77, .04, 1.98, k, rails=(.86,), t=.055, y=.04 + .05*(i in (1, 2))); block('2f6fb4', x + .385, .03 + .05*(i in (1, 2)), .45, .66, .01, .78)
    frame(-1.54, 1.54, 1.98, 2.3, k, bars=(-.77, 0, .77), t=.05)
    for s, x, c in (('시', -1.15, '0f3f8c'), ('장', -.385, '0f3f8c'), ('횟', .385, 'a81410'), ('집', 1.15, 'a81410')): word(s, x, 1.42, .4, c, 'round', .015 + .05*(abs(x) < .5), .002, bevel=0)
    block('steel:', .98, -.24, .3, 1.0, .4, .6); block('!6fc8e8*1.5', .98, -.2, .86, .94, .3, .5); block('glass:bfe6ee', .98, -.42, .86, .98, .01, .52); [block(k, x, -.42, .86, .03, .03, .56) for x in (.49, 1.47)]
    for i in range(8): # flatfish on the floor of the tank, slim fish above
        x = .62 + (i*.41 % .74); z = .66 + (i % 2)*.02 if i < 4 else .84 + (i*.17 % .2); e = 1 if i % 2 else -1; c = ['5d5a48', '6e6852', '4c4f45', '77715a', '7f8a90', '8d979b', '6a767d', '98a1a4'][i]
        oval(c, (x, -.36, z), (.095, .02, .022 if i < 4 else .026)); R.solid(c, [(x + e*.08, -.36, z), (x + e*.135, -.36, z + .03), (x + e*.135, -.36, z - .03)], [(0, 1, 2), (0, 2, 1)]); oval('1a1c1e', (x - e*.07, -.378, z + .008), (.006, .004, .006))
    for i in range(24): oval('!e8fbff*1.2', (1.38 + rng.uniform(-.03, .03), -.38, .64 + i*.021), (.006, .006, .006))
    [block('2b62ad', -1.2, -.2, .14 + i*.29, .5, .36, .26) for i in range(2)]; [block('22508f', -1.2, -.385, .14 + i*.29 + j*.07, .46, .01, .02) for i in range(2) for j in (-1, 1)]; handle(-.06, 1.0, 'steel:', .2); handle(.06, 1.0, 'steel:', .2); paper(-1.38, 1.75, .16, .22, 'f6e88a', y=.0)
def meat(): # the butcher: aluminium doors, a glass case with meat under red light, price slips on the glass
    R.canteen(); k = 'steel:b4b8b8'; wall('concrete:8f8a82', [(-1.56, 1.56, .04, 2.32)]); area((-.4, .3, 2.2), (-.4, 1.2, .8), 60, 1.2, 'ff8a7a')
    for a, b in ((-1.56, .1), (.1, .82), (.82, 1.56)): frame(a, b, .04, 1.96, k, rails=(.5,), t=.06)
    frame(-1.56, 1.56, 1.96, 2.32, k, bars=(-.5, .5), t=.05); block('steel:', -.72, .3, .5, 1.5, .5, .95); block('!ffd9d0*1.6', -.72, .1, 1.36, 1.46, .06, .05); block('glass:e8f2f2', -.72, .06, 1.17, 1.5, .005, .4)
    for i in range(12): x = -1.36 + i*.116; c = ['a8322e', 'c4504a', '8e2622', 'd98a80'][i % 4]; oval(c, (x, .22, 1.02 + (i % 2)*.02), (.052, .1, .035)); block('f2efe6', x, .12, 1.0, .1, .16, .012)
    for x, z, w, h, c in ((.46, 1.45, .3, .5, 'd8465a'), (1.2, 1.5, .26, .36, 'f0dc3a'), (1.18, 1.05, .22, .3, 'f4f1e8'), (-1.3, 1.72, .2, .26, 'f4f1e8')): paper(x, z, w, h, c, y=.02, rows=4, ink='7a1f1f' if c != 'd8465a' else 'fff4ea')
    word('계란', 1.2, .8, .11, 'f6f2e4', 'round', .02, .001, bevel=0); word('한우', .46, .95, .13, 'c22a22', 'heavy', .02, .001, bevel=0); word('돼지', .46, .78, .13, 'c22a22', 'heavy', .02, .001, bevel=0); handle(.76, 1.1, 'steel:', .4)
def chung(): # the old butcher in the lane: pale green tiles, a white door pushed open on a store of boxes, one large window with cut letters on the glass, clutter behind it
    R.canteen(); k = 'steel:c9ccc6'; wall('tile:9fd0c8/b4dad2/8a8f86', [(-1.55, -.5, .03, 2.2), (-.1, 1.5, .58, 2.15)]); block('concrete:8d8a80', .7, -.03, .55, 1.72, .14, .07)
    frame(-1.55, -.5, 1.85, 2.2, 'metal:eceae2', bars=(-1.02,), t=.05); frame(-1.55, -.96, .03, 1.85, 'metal:eceae2', rails=(.62,), t=.06); block('metal:e6e4da', -1.255, .03, .33, .5, .02, .52); block('metal:e9e8e2', -.72, .5, .5, .46, .5, .95); block('3a78a8', -.72, .24, .45, .36, .01, .5)
    for i in range(7): block(['b98a55', 'c7a06c', 'e6e2d6', '5a7f9a'][i % 4], -.92 + (i % 3)*.17, .62, 1.12 + (i//3)*.2, .16, .3, .17)
    frame(-.1, 1.5, .58, 2.15, k, t=.06); block('8fb7ac', 1.36, .2, 1.36, .2, .04, 1.4); block('plank:9a7a55', .7, .3, .62, 1.55, .42, .05)
    for i in range(13): c = ['e8c832', '2f9a5a', 'd8d4c6', 'b98a55', 'c23a2e', '3a78c8'][i*5 % 6]; h = rng.uniform(.07, .22); block(c, .0 + i*.11, .22 + (i % 3)*.07, .65 + h/2, .1, .14, h)
    for i in range(6): rod('5a4636', (.02 + i*.05, .3, .85), (.02 + i*.05, .3, 1.15 + (i % 2)*.05), .008)
    word('충남정육점', .7, 1.62, .23, 'e9c98a', 'gothic', .02, .001, 1.2, bevel=0); word('닭팝니다', .7, 1.36, .18, '1fae7a', 'heavy', .02, .001, .8, bevel=0); paper(.62, .86, .26, .19, 'f2f4f6', y=.022, rows=3, ink='2a4a9a'); paper(-1.25, 1.2, .22, .16, 'f4f2ea', y=.02, rows=3, ink='a83a3a')
    block('metal:f0efe6', -.3, -.05, 1.12, .28, .12, .22); block('d8d4c4', -.3, -.12, 1.13, .2, .004, .1); block('e0a93a', -.3, -.02, 1.7, .06, .01, .36); handle(-1.02, 1.0, 'steel:', .14)
def pane(): # an old aluminium window of two sashes, grey with dust
    block('4a5254', 0, .06, .5, 1.6, .02, 1.0); [block(['7d888a', '6b7678'][i], -.4 + i*.8, .04 - i*.01, .5, .76, .01, .92) for i in (0, 1)]; [paper(-.6 + i*.31, .3 + (i*7 % 3)*.05, .2, .14, ['8d9492', '99a09c', '858c8c'][i % 3], y=.024, rows=2, ink='7a8284') for i in range(4)]; k = 'steel:8a8d8c'
    for a, b, y in ((-.8, .02, .02), (-.02, .8, .0)): [block(k, x, y, .5, .05, .04, 1.0) for x in (a + .025, b - .025)]; [block(k, (a + b)/2, y, z, b - a, .04, .05) for z in (.025, .975)]
def nbf(): # long yellow tiles, laid flat
    block('6b531f', 0, .05, .285, 3.3, .06, .7)
    for j in range(9):
        for i in range(-8, 9): block('lacquer:' + rng.choice(['c99a35', 'd1a23c', 'c4922d', 'd6ab4a', 'bd8d2c']), i*.215 + (j % 2)*.107, .015 + rng.uniform(-.001, .001), .032 + j*.0655, .209, .03, .0595)
    if NIGHT: [area((x, -.5, .8), (x, 0, .25), 7, .2, 'ffcf86') for x in (-1.1, 0, 1.1)]
def cuevab():
    block('wood:6d4630', 0, .02, .4, .52, .04, .8); block('24292a', 0, -.003, .4, .44, .008, .72); c = 'ded8c6'; word('옷장속동굴', -.03, .68, .07, c, 'pen', -.01, .001, .3, bevel=0); word('카페', -.13, .59, .06, c, 'pen', -.01, .001, bevel=0); word('꾸에바', .0, .46, .14, 'c9b79a', 'pen', -.012, .01, .38); word('마테라', .0, .29, .14, 'c9b79a', 'pen', -.012, .01, .38); word('OPEN', .0, .12, .08, '4f8a76', 'pen', -.01, .001, .28, bevel=0)
def festa():
    block('e8b32a', 0, 0, .4, .52, .004, .8); [block(c, 0, -.003 - i*.0005, .1 + i*.03, .52, .002, .06) for i, c in enumerate(['b8501f', 'd4741f', 'e2932a'])]
    [cyl_y(c, .0, .21, r, -.004 - k*.0006, 0) for k, (c, r) in enumerate((('d4741f', .13), ('e8b32a', .1), ('c23a22', .085)))]; word('신흥시장', 0, .21, .035, 'fbf3e0', 'serif', -.008, .001, bevel=0)
    word('2026', -.12, .72, .05, 'c23a22', 'latin', -.008, .001, bevel=0); word('SHINHEUNG', -.0, .645, .062, 'c23a22', 'latin', -.008, .001, .42, bevel=0); word('MARKET', -.07, .57, .062, 'c23a22', 'latin', -.008, .001, .29, bevel=0); word('GLOBAL LOCAL FESTA', 0, .505, .03, 'c23a22', 'gothic', -.008, .001, .42, bevel=0); word('10.1 THU - 10.3 SAT', -.03, .455, .03, '3a2a1c', 'gothic', -.008, .001, .36, bevel=0)
def notice(): block('metal:dfe3e6', 0, .02, .3, .98, .03, .6); word('시장지역은 화재위험이', 0, .49, .075, 'b8322c', 'gothic', -.002, .001, .84, bevel=0); word('높은 곳으로', 0, .365, .075, 'b8322c', 'gothic', -.002, .001, bevel=0); word('사전예방이 최선입니다.', 0, .24, .075, 'b8322c', 'gothic', -.002, .001, .84, bevel=0); word('용산소방서', 0, .1, .085, '2a55a0', 'gothic', -.002, .001, bevel=0)
for n in LIT: globals()[n] = lambda: None

def folds(m, w=2.9, h=.518, z0=0):
    n = 90; v = []
    for i in range(n + 1): x = -w/2 + w*i/n; y = .01*sin(x*23) + .006*sin(x*51 + 1); v += [(x, y - .01, z0), (x, y*.4, z0 + h)]
    R.solid(m, v, [(2*i, 2*i + 2, 2*i + 3, 2*i + 1) for i in range(n)])
def shut():
    block('4a4f4d', 0, .05, 1.2, 3.4, .02, 2.6)
    for i in range(35): z = .035 + i*.07; rod('metal:7f8f8a', (-1.7, .02, z), (1.7, .02, z), .036, n=14)
    block('metal:59615e', 0, -.02, .03, 3.3, .07, .06); [block('metal:59615e', s*1.62, -.02, 1.22, .07, .08, 2.45) for s in (-1, 1)]; block('steel:', 0, -.05, .16, .16, .02, .05)
    for i, c in enumerate(['b8402f', 'd9a93a', '35608c']): [block('metal:' + c, 0, -.017, .77 + i*.14 + j*.07, 3.17, .004, .038) for j in range(2)]
    paper(.75, 1.5, .21, .3, 'f5f0e2', y=-.022, rows=7); paper(.5, 1.44, .16, .22, 'f0d77a', y=-.022, rows=4); [block(rng.choice(['c8402f', 'e8e2d0', '3a6ea0', 'e0b23a', '2b2b2b']), rng.uniform(-1.4, 1.4), -.021, rng.uniform(1.2, 2.1), rng.uniform(.05, .11), .002, rng.uniform(.04, .1)) for _ in range(9)]
def up():
    block('brick:743c2e/924f3b/867d71', 0, .12, 1.1, 3.1, .2, 2.3)
    for x, on in ((-.72, 1), (.78, 0)):
        block('1f2428', x, .03, 1.2, 1.0, .02, 1.12); block('!f3cf8c*1.3' if on and NIGHT else 'd8cdb6' if on else '6f7d84', x, .02, 1.2, .96, .01, 1.08); [block('c9b899' if on else '87949a', x - .4 + i*.1, .012, 1.2, .05, .012, 1.06) for i in range(9 if on else 0)]
        frame(x - .52, x + .52, .62, 1.78, 'metal:e4e2db', bars=(x,), t=.055, y=-.01, pane='glass:dfe8ea'); block('concrete:b5aea1', x, -.03, .58, 1.2, .12, .07)
    block('concrete:aaa396', 0, .0, 2.13, 3.1, .12, .14); rod('steel:9aa0a3', (.05, -.05, 0), (.05, -.05, 2.2), .035); [rod('26231f', (-1.5, -.02, .2 + k*.03), (1.5, -.02, .28 + k*.02), .007) for k in range(3)]
def flatplane(m, w, h): block(m, 0, .03, h/2, w + .1, .06, h + .1)
def pave(): # looked at from above: x east, z north
    block('4d4a44', 0, .06, 1.2, 2.6, .06, 2.6)
    for j in range(8):
        for i in range(-3, 3): block('granite:' + ['b1aea7', 'a7a49d', 'b9b5ac', '9f9c96', 'aba79e'][(i*3 + j*7) % 5], (i + .5)*.6 + (j % 2)*.3 - (0 if j % 2 == 0 else .0), .03 + rng.uniform(-.0015, .0015), (j + .5)*.3, .594, .05, .294)
def brick(): flatplane('brick:743c2e/924f3b/867d71', 1.5, 1.6)
def plaster(): flatplane('concrete:d5cdbd', 2.4, 1.725)
def wood(): flatplane('3a2415', 1, 1.2); [block('wood:a8703f', (i - 2.5)*.18, .01, .54, .177, .05, 1.2) for i in range(6)]
def tin(): flatplane('metal:e2e0d8', 1, .8)
def slat(): block('2a2622', 0, .06, .27, 1.6, .02, .7); [block('plank:9a6538', 0, .02, .045 + i*.0896, 1.6, .04, .076) for i in range(6)]
def chalk():
    block('wood:7c4e2c', 0, .02, .4, .52, .04, .8); block('2a302c', 0, -.003, .42, .44, .008, .68); c = 'e9e6d8'; word('오늘의 메뉴', 0, .69, .07, 'f0c56a', 'pen', -.01, .001, bevel=0)
    for i, (a, b) in enumerate([('버터 토스트', '6.5'), ('유자차', '4.5'), ('커피', '4.5'), ('생맥주', '5.0'), ('닭구이', '14.0')]): word(a, -.07, .58 - i*.085, .05, c, 'pen', -.01, .001, .24, bevel=0); word(b, .15, .58 - i*.085, .042, c, 'pen', -.01, .001, bevel=0)
    word('어서 와요', 0, .145, .06, 'e88a7a', 'pen', -.01, .001, bevel=0)
def menu():
    block('metal:2b2b2b', 0, .02, .4, .52, .04, .8); block('f4efe2', 0, -.003, .4, .46, .008, .74); block('b5342a', 0, -.009, .7, .46, .004, .14); word('술과 안주', 0, .7, .08, 'f6f0e0', 'heavy', -.015, .001, bevel=0)
    for i, (a, b) in enumerate([('노가리', '9'), ('먹태', '16'), ('골뱅이', '19'), ('생맥주', '5'), ('하이볼', '8')]): oval(['b9854a', 'd8b070', 'c87048', 'd99a2e', 'e8d9a0'][i], (-.15, -.012, .57 - i*.1), (.035, .006, .03)); word(a, .0, .57 - i*.1, .045, '2a2420', 'gothic', -.01, .001, .16, bevel=0); word(b, .17, .57 - i*.1, .045, 'b5342a', 'gothic', -.01, .001, bevel=0)
def ac():
    block('metal:dcd9ce', 0, .1, .2975, .82, .2, .595); c = (-.14, .2975); cyl_y('26282a', *c, .225, -.002, .01)
    for r in (.06, .1, .14, .18, .215): [rod('c9c6bb', (c[0] + cos(i*pi/18)*r, -.012, c[1] + sin(i*pi/18)*r), (c[0] + cos((i + 1)*pi/18)*r, -.012, c[1] + sin((i + 1)*pi/18)*r), .0035, n=6) for i in range(36)]
    [rod('c9c6bb', (c[0], -.014, c[1]), (c[0] + cos(i*pi/6)*.225, -.014, c[1] + sin(i*pi/6)*.225), .004, n=6) for i in range(12)]; [rod('4a4d4f', (c[0], -.006, c[1]), (c[0] + cos(i*2*pi/3 + .4)*.19, -.006, c[1] + sin(i*2*pi/3 + .4)*.19), .035, .05, 6) for i in range(3)]
    [block('b9b6ab', .26, -.002, .12 + i*.05, .2, .006, .008) for i in range(8)]
def cyl_y(m, x, z, r, y0, y1): rod(m, (x, y1, z), (x, y0, z), r, n=40)
def meter(): block('metal:c9c8c0', 0, .05, .15, .24, .1, .32); block('e9e7dc', 0, -.004, .2, .13, .008, .07); block('26282a', 0, -.01, .205, .1, .004, .025); [block('f3f0e4', -.036 + i*.018, -.013, .205, .012, .002, .018) for i in range(5)]; cyl_y('bdbcb2', 0, .09, .055, -.02, .01); cyl_y('a3a298', 0, .09, .02, -.03, .01)
def box(): block('metal:bcbdb7', 0, .05, .145, .22, .1, .31); block('metal:cfd0ca', 0, -.004, .15, .16, .01, .21); block('e6c23a', .03, -.012, .2, .05, .002, .04); block('c23a2c', -.03, -.012, .11, .06, .002, .03); cyl_y('33353a', .065, .15, .009, -.02, 0)
def cloth(m): folds(m, 1.7, 1.06, -.05)
def stripe(): [R.solid('cloth:' + ('ece6d8' if i % 2 else '33373a'), [(x, 0, -.05), (x + .1, 0, -.05), (x + .1, 0, 1.01), (x, 0, 1.01)], [(0, 1, 2, 3)]) for i in range(17) for x in [-.85 + i*.1]]
def red(): cloth('cloth:b02a20')
def green(): cloth('cloth:27754a')
def cream(): cloth('cloth:dccba6')
def duct(): # spiral folded silver pipe laid flat: ribs across
    n = 60; v = []
    for i in range(n + 1): z = -.02 + .78*i/n; b = .012*(1 if i % 6 == 0 else 0); v += [(-.25, -b, z - .03), (.25, -b, z + .03)]
    R.solid('steel:d2d6d8', v, [(2*i, 2*i + 1, 2*i + 3, 2*i + 2) for i in range(n)])
def crate():
    y = 'd8b021'; block('6b5510', 0, .1, .165, .42, .02, .31); [block(y, 0, 0, z, .44, .04, .03) for z in (.015, .11, .315)]; [block(y, x, -.003, .165, .032, .044, .34) for x in (-.206, .206)]; [block(y, -.16 + i*.064, .012, .06, .018, .03, .1) for i in range(6)]; block(y, 0, .0, .21, .44, .03, .02); [block(y, -.12 + i*.12, .01, .26, .02, .03, .1) for i in range(3)]; [bottle(-.16 + i*.08, .06, .12, .2, '4a2c14', .03) for i in range(5)]
def fan(): cyl_y('metal:e6e5de', 0, .25, .235, -.01, .04); cyl_y('7b7d7c', 0, .25, .205, -.014, 0); [rod('f0efe8', (cos(i*pi/14)*.05, -.02, .25 + sin(i*pi/14)*.05), (cos(i*pi/14)*.21, -.02, .25 + sin(i*pi/14)*.21), .0035, n=6) for i in range(28)]; cyl_y('e6e5de', 0, .25, .055, -.03, 0)
def fire(): block('plaster:d5cdbd', 0, .2, .2, .4, .02, .6); cyl('lacquer:b51d16', 0, 0, .02, .075, .27); oval('lacquer:b51d16', (0, 0, .29), (.075, .075, .05), n=24); cyl('2a2a2a', 0, 0, .33, .022, .04); block('2a2a2a', .02, 0, .385, .1, .03, .016); rod('222222', (.03, -.02, .36), (.085, -.02, .22), .009); rod('222222', (.085, -.02, .22), (.08, -.03, .07), .009, .014); block('f3efe2', 0, -.078, .17, .075, .003, .1)
def white(): flatplane('ffffff', .1, .1) # painted white by pack(): plain parts read their colour here
def warm(): flatplane('!ffc070*1' if NIGHT else 'f0cf94', .1, .1)
def leafblade(m, a, b, wide, drop=0): # a folded leaf from a to b
    a, b = Vector(a), Vector(b); d = b - a; s = Vector((-d.z, 0, d.x)).normalized()*wide; v = [a, a + d*.35 + s + Vector((0, -.01, 0)), b, a + d*.35 - s + Vector((0, .012, 0)), a + d*.4 + Vector((0, .008, 0))]; R.solid(m, [tuple(q) for q in v], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)])
def palm():
    for i in range(9):
        a = -.62 + i*.155 + rng.uniform(-.05, .05); k = rng.uniform(.86, 1.12)*(1.05 - abs(a)*.28); pts = [(sin(a)*k*t*(1 + .35*t) * .5, -.02*i*t, k*(t - .28*abs(a)*t*t)) for t in [j/14 for j in range(15)]]
        for p, q in zip(pts, pts[1:]): rod('leaf:6d8246', p, q, .004, n=5)
        for j in range(3, 14):
            t = j/14; L = .2*sin(pi*min(1, t*.86 + .12)); p = pts[j]
            for s in (-1, 1): leafblade(rng.choice(['leaf:4f7a37', 'leaf:3f6a2e', 'leaf:67904a', 'leaf:35592a']), p, (p[0] + s*L*cos(a) + L*.5*sin(a), p[1] - .03, p[2] + L*.35 - .05*L), .011)
def bush():
    for i in range(210): a, k = rng.uniform(-1.45, 1.45), rng.uniform(.15, .72)**.8; p = (sin(a)*k*.52, rng.uniform(-.2, .2), .02 + cos(a)*k*.98); b = a + rng.uniform(-.9, .9); L = rng.uniform(.05, .095); leafblade(rng.choice(['leaf:4b6f34', 'leaf:5f8541', 'leaf:3a5a2b', 'leaf:7b9a50', 'leaf:2f4d26']), p, (p[0] + sin(b)*L, p[1] - .02, min(.79, p[2] + cos(b)*L)), L*.28)
    for i in range(9): a = -1 + i*.25; rod('5b4a34', (0, .05, 0), (sin(a)*.3, .1, cos(a)*.55), .008, .004, 6)
def vine():
    for i in range(16):
        x, z = rng.uniform(-.3, .3), .71; L = rng.uniform(.25, .69)
        for j in range(int(L/.035)): x += rng.uniform(-.012, .012); z -= .035; s = 1 if j % 2 else -1; x = max(-.31, min(.31, x)); rod('5e6b3a', (x, 0, z + .035), (x, 0, z), .003, n=5); leafblade(rng.choice(['leaf:5c8240', 'leaf:496b32', 'leaf:7fa055', 'leaf:3b5b2b']), (x, -rng.uniform(0, .1), z), (x + s*.035, -.05, z - .035), .014)

# ---------------------------------------------------------------- one picture
def shoot(name, night, out, fonts, samples):
    global NIGHT
    NIGHT = night; x, y, w, h = CELLS[name]; mw, mh = SIZE[name]; bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); LETTERS.clear(); R.boards.clear(); R.rng.seed(41); rng.seed(sum(map(ord, name)))
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.cycles.transparent_max_bounces = 16; S.cycles.sample_clamp_indirect = 3; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False
    front = name in FRONTS
    if front or night: S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
    else: S.view_settings.view_transform = 'Standard'
    S.render.resolution_x, S.render.resolution_y = w*2, h*2; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA' if name in CLEAR else 'RGB'; S.render.film_transparent = name in CLEAR
    V = bpy.data.worlds.new('sky'); S.world = V; V.use_nodes = True; bg = V.node_tree.nodes['Background']; k = 0. if night else .62; bg.inputs[0].default_value = (.93, .97, 1, 1); bg.inputs[1].default_value = k
    c = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(cam); S.camera = cam; cam.rotation_euler.x = pi/2
    if front: cam.location = (0, -6.2, 1.5); c.lens = 6.2*36/mw; c.shift_y = (mh/2 - 1.5)/mw
    else: c.type = 'ORTHO'; c.ortho_scale = max(mw, mh); cam.location = (0, -4, mh/2)
    if w < h and not front: c.sensor_fit = 'VERTICAL'
    globals()[name]()
    if not night and front: area((-1.6, -4.2, 4.6), (0, 0, mh*.45), 330, 1.6, 'fff6ea')
    elif not night: d = bpy.data.lights.new('sun', 'SUN'); d.energy = 2.3; d.angle = .25; d.color = (1, .97, .93); o = bpy.data.objects.new('sun', d); bpy.context.collection.objects.link(o); o.rotation_euler = (.85, 0, -.45)
    for m, (v, f) in R.boards.items():
        g = bpy.data.meshes.new(m); g.from_pydata(v, [], f); o = bpy.data.objects.new(m, g); bpy.context.collection.objects.link(o); g.materials.append(MAT(m))
        if len(v) < 6000 and not m.startswith(('glass', 'leaf', 'cloth')): b = o.modifiers.new('b', 'BEVEL'); b.width = .004; b.segments = 2; b.limit_method = 'ANGLE'
        if m.startswith(('steel:b', 'steel:9', 'cloth', 'steel:d')): [setattr(p, 'use_smooth', True) for p in g.polygons]
    letters(fonts); S.view_settings.exposure = (.2 if front else -.1) if not night else .1
    S.render.filepath = os.path.join(out, name + ('-night' if night else '') + '.png'); bpy.ops.render.render(write_still=True)

FRONTS = ('toast', 'grill', 'hof', 'noodle', 'wine', 'shop', 'arcade', 'den', 'neigh', 'oriole', 'cueva', 'studio', 'hoe', 'meat', 'chung')
def pack(out):
    from PIL import Image, ImageEnhance
    import numpy as np
    day, glow = Image.new('RGBA', (W, H), (128, 122, 114, 255)), Image.new('RGB', (W//2, H//2))
    for n, (x, y, w, h) in CELLS.items():
        if n in LIT: day.paste('#' + LIT[n], (x - 3, y - 3, x + w + 3, y + h + 3)); glow.paste('#' + LIT[n], ((x - 2)//2, (y - 2)//2, (x + w + 2)//2, (y + h + 2)//2)); continue
        p = os.path.join(out, n + '.png')
        if not os.path.exists(p): print('missing', n); continue
        i = Image.open(p).convert('RGBA').resize((w, h), Image.LANCZOS)
        if n in FRONTS: # brick and wood come out too orange under the warm lamps
            i = Image.merge('RGBA', (*ImageEnhance.Brightness(ImageEnhance.Color(i.convert('RGB')).enhance(.76)).enhance(.9).split(), i.split()[3]))
        if n in CLEAR: # colour runs on under the clear part, or the edges of the leaves turn grey in the distance
            a = np.asarray(i).astype(float); q = a[..., 3] > 90; a[~q, :3] = a[q][:, :3].mean(0); i = Image.fromarray(a.astype('uint8'))
        else: day.paste(i.resize((w + 6, h + 6)), (x - 3, y - 3)) # a rim against bleeding
        if n in ('white', 'warm'): i = Image.new('RGBA', (w, h), (255, 255, 255, 255) if n == 'white' else (240, 206, 148, 255)); day.paste(i.resize((w + 4, h + 6)), (x - 2, y - 3))
        day.paste(i, (x, y)); p = p[:-4] + '-night.png'
        if n in GLOW and os.path.exists(p): glow.paste(Image.open(p).convert('RGB').resize((w//2, h//2), Image.LANCZOS), (x//2, y//2))
    root = os.path.join(HERE, '../../public/textures'); day.save(os.path.join(root, 'haebangchon_lane.webp'), quality=86, method=6, alpha_quality=80); glow.save(os.path.join(root, 'haebangchon_lane_glow.webp'), quality=82, method=6); day.convert('RGB').save(os.path.join(out, 'sheet.jpg')); glow.save(os.path.join(out, 'sheet-glow.jpg'))

NIGHT = False
if __name__ == '__main__':
    fonts, out, *names = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    if names == ['cells']: import json; print(json.dumps(CELLS)); sys.exit()
    if names != ['pack']:
        for n in names or CELLS:
            big = n in FRONTS
            for night in (False, True):
                if night and n not in GLOW: continue
                shoot(n, night, out, fonts, int(os.environ.get('SAMPLES', 48 if big else 40)))
    else: pack(out)
