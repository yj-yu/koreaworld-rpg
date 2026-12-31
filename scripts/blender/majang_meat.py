"""Pictures of meat for Majang market, rendered from models made here (nothing comes from a photograph).
   python -m pip install bpy numpy, then: python scripts/blender/majang_meat.py OUT [name]   writes beef, pork, loose, heap .png
   Seen straight from above, 290 pixels a metre and twice that while rendering. scripts/markets/majang-pictures.py puts them on one sheet."""
import json, bpy, bmesh, math, random, sys, os
from mathutils import noise, Vector
OUT = sys.argv[1]; ONLY = sys.argv[2:]
R = random.Random(9)

def mat(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; build(t, b); return m
def ramp(t, a, stops, x=0):
    r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (p, c) in zip(e, stops): q.position = p; q.color = (*c, 1)
    t.links.new(a, r.inputs[0]); return r.outputs[0]
def tex(t, scale, detail=6, rough=.6, stretch=(1, 1, 1), distort=0.):
    n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = distort
    m = t.nodes.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = stretch; c = t.nodes.new('ShaderNodeTexCoord'); o = t.nodes.new('ShaderNodeObjectInfo'); v = t.nodes.new('ShaderNodeVectorMath'); s = t.nodes.new('ShaderNodeVectorMath'); s.operation = 'SCALE'; s.inputs['Scale'].default_value = 37.
    t.links.new(o.outputs['Random'], s.inputs[0]); t.links.new(c.outputs['Object'], v.inputs[0]); t.links.new(s.outputs[0], v.inputs[1]); t.links.new(v.outputs[0], m.inputs[0]); t.links.new(m.outputs[0], n.inputs['Vector']); return n.outputs[0]
def mix(t, f, a, b):
    n = t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; t.links.new(f, n.inputs[0]); (t.links.new(a, n.inputs[6]) if not isinstance(a, tuple) else setattr(n.inputs[6], 'default_value', (*a, 1))); (t.links.new(b, n.inputs[7]) if not isinstance(b, tuple) else setattr(n.inputs[7], 'default_value', (*b, 1))); return n.outputs[2]
def wet(t, b, bump, k=.25, rough=.28):
    b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = .5; b.inputs['Coat Roughness'].default_value = .12
    n = t.nodes.new('ShaderNodeBump'); n.inputs['Strength'].default_value = k; n.inputs['Distance'].default_value = .004; t.links.new(bump, n.inputs['Height']); t.links.new(n.outputs[0], b.inputs['Normal'])
FAT = (.72, .53, .43)
def beef(fine, base=(.36, .022, .028), deep=(.17, .008, .012)):
    def f(t, b):
        grain = tex(t, 70, 5, .7, (1, .25, 1)); red = mix(t, grain, deep, base)
        # marbling: thin branching lines where a stretched noise crosses its middle
        a = tex(t, fine, 7, .68, (1, .55, 1), 1.4); lines = ramp(t, a, [(.455, (0, 0, 0)), (.488, (.95, .95, .95)), (.5, (.95, .95, .95)), (.525, (0, 0, 0))])
        c = tex(t, fine * 2.6, 6, .7, (1, .5, 1), 1.); small = ramp(t, c, [(.475, (0, 0, 0)), (.5, (.6, .6, .6)), (.52, (0, 0, 0))])
        s = mix(t, small, red, (.70, .40, .34)); s = mix(t, lines, s, FAT)
        rim = t.nodes.new('ShaderNodeAttribute'); rim.attribute_name = 'rim'; s = mix(t, rim.outputs['Fac'], s, FAT); t.links.new(s, b.inputs['Base Color']); wet(t, b, a)
    return f
def belly(t, b):
    # layers of lean and fat across the slab
    w = tex(t, 9, 5, .55, (.35, 2.6, 1), .8); c = ramp(t, w, [(.3, (.70, .47, .39)), (.43, (.74, .53, .44)), (.47, (.50, .10, .085)), (.55, (.42, .07, .06)), (.6, (.73, .50, .42)), (.72, (.48, .095, .08))]); t.links.new(c, b.inputs['Base Color']); wet(t, b, tex(t, 60, 4), .2)
def lean(t, b):
    w = tex(t, 14, 6, .6, (1, .5, 1), 1.2); c = ramp(t, w, [(.3, (.42, .085, .07)), (.5, (.55, .16, .13)), (.62, (.74, .47, .39)), (.7, (.50, .13, .105))]); t.links.new(c, b.inputs['Base Color']); wet(t, b, tex(t, 40, 5), .4)
def bone(t, b): t.links.new(ramp(t, tex(t, 60, 4), [(.35, (.55, .30, .24)), (.55, (.86, .78, .68))]), b.inputs['Base Color']); wet(t, b, tex(t, 50), .2, .4)
def gut(t, b): t.links.new(ramp(t, tex(t, 25, 5), [(.3, (.60, .33, .27)), (.6, (.76, .57, .48))]), b.inputs['Base Color']); wet(t, b, tex(t, 90), .5, .2)
def plain(col, rough=.5):
    def f(t, b): b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    return f
def wrap(t, b):
    b.inputs['Base Color'].default_value = (1, 1, 1, 1); b.inputs['Alpha'].default_value = .05; b.inputs['Roughness'].default_value = .08; n = t.nodes.new('ShaderNodeBump'); n.inputs['Strength'].default_value = .9; n.inputs['Distance'].default_value = .006; t.links.new(tex(t, 14, 4, .5, (1, .4, 1), 2), n.inputs['Height']); t.links.new(n.outputs[0], b.inputs['Normal'])

def new(name, bm, m, x, y, z, yaw=0, tilt=(0, 0)):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); [setattr(p, 'use_smooth', True) for p in me.polygons]; o = bpy.data.objects.new(name, me); o.location = (x, y, z); o.rotation_euler = (*tilt, yaw); bpy.context.collection.objects.link(o); return o
def slab(m, x, y, z, a, b, h, yaw=0, tilt=(0, 0), rough=.12, rim=.0, side=0, square=2.4):
    """a cut of meat: a rounded slab a x b (half sizes), h thick, with an uneven outline; rim: width of the fat along one side"""
    bm = bmesh.new(); N, K = 56, 14; s = R.random() * 99; rows = []; layer = bm.verts.layers.float.new('rim')
    for k in range(K + 1):
        r = k / K; row = []
        for i in range(N):
            t = 2 * math.pi * i / N; c, q = math.cos(t), math.sin(t); e = (abs(c) ** square + abs(q) ** square) ** (-1 / square); w = 1 + rough * noise.noise(Vector((c * 1.4 + s, q * 1.4, 0))) + rough * .4 * noise.noise(Vector((c * 5 + s, q * 5, 3)))
            px, py = a * e * c * w * r, b * e * q * w * r; top = h * (1 - r ** 7) ** .5 + h * .16 * noise.noise(Vector((px * 26 + s, py * 26, 1))) * (1 - r ** 4)
            v = bm.verts.new((px, py, top)); f = (r - 1 + rim * (1.1 + noise.noise(Vector((t * 2 + s, 0, 0))) * .8)) / .05 if rim else 0; f *= 1 if side == 0 or math.cos(t - side) > -.1 else 0; v[layer] = max(0, min(1, f)); row.append(v)
        rows.append(row)
    for k in range(K):
        for i in range(N):
            j = (i + 1) % N
            if k == 0:
                if i % 2 == 0: pass
            bm.faces.new((rows[k][i], rows[k + 1][i], rows[k + 1][j], rows[k][j]))
    return new('cut', bm, m, x, y, z, yaw, tilt)
def box(m, x, y, z, w, d, h, bev=.004, yaw=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=3, affect='EDGES'); return new('box', bm, m, x, y, z + h / 2, yaw)
def tube(m, pts, r):
    c = bpy.data.curves.new('gut', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1); p.radius = R.uniform(.8, 1.25)
    c.materials.append(m); o = bpy.data.objects.new('gut', c); bpy.context.collection.objects.link(o)

def scene(w, h, px):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 72; s.cycles.use_denoising = True; s.cycles.device = 'CPU'; s.view_settings.view_transform = 'Standard'
    s.render.resolution_x = round(w * px); s.render.resolution_y = round(h * px); cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(w, h); cam.location = (w / 2, h / 2, 3); bpy.context.collection.objects.link(cam); s.camera = cam
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = .32
    for x, y, e, a in ((w * .5, h + .35, 5.2, .16), (w * .2, -.5, 1.6, .5)):       # the lamp tube of the case behind, the street in front
        l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = w * 1.2; l.size_y = a; l.energy = e * w; o = bpy.data.objects.new('l', l); o.location = (x, y, .8); o.rotation_euler = Vector((x - w / 2 if 0 else 0, y - h / 2, .8)).to_track_quat('Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
def tray(x, y, kind, M, w=.205, d=.29):
    box(M['tray'], x, y, 0, w, d, .012, .01); 
    for q in (-1, 1): box(M['tray'], x + q * (w / 2 - .006), y, 0, .012, d, .028, .005); box(M['tray'], x, y + q * (d / 2 - .006), 0, w, .012, .028, .005)
    if kind == 'sirloin':
        for i in range(3): slab(M['fine'], x + R.uniform(-.006, .006), y + .082 - i * .078, .012 + i * .007, .082, .062, .016, R.uniform(-.12, .12), (-.12, 0), .14, .16, 1.6)
    elif kind == 'steak': [slab(M['fine'] if i else M['mid'], x + R.uniform(-.004, .004), y + .066 - i * .132, .012, .085, .058, .028, R.uniform(-.1, .1), (0, 0), .16, .2, 1.3) for i in range(2)]
    elif kind == 'thin':
        for i in range(8): slab(M['fine'], x + R.uniform(-.006, .006), y + .11 - i * .031, .01 + i * .003, .083, .035, .009, R.uniform(-.09, .09), (-.35, 0), .1, .12, 1.6, 3)
    elif kind == 'cubes':
        for i in range(5):
            for j in range(7): slab(M['lean2'], x - .072 + i * .036 + R.uniform(-.006, .006), y - .11 + j * .037 + R.uniform(-.006, .006), .012 + R.uniform(0, .012), .019, .018, .024, R.uniform(0, 3), (R.uniform(-.3, .3), 0), .2, 0, 0, 4)
    elif kind == 'belly': [slab(M['belly'], x + R.uniform(-.004, .004), y + .093 - i * .062, .012, .086, .031, .022, R.uniform(-.05, .05), (0, 0), .07, 0, 0, 5) for i in range(4)]
    elif kind == 'neck': [slab(M['lean'], x + R.uniform(-.006, .006), y + .08 - i * .08, .012 + i * .005, .083, .055, .018, R.uniform(-.2, .2), (-.1, 0), .16, .1, 2) for i in range(3)]
    elif kind == 'ribs':
        for i in range(4):
            slab(M['mid'], x, y + .1 - i * .066, .012, .088, .031, .014, R.uniform(-.05, .05), (0, 0), .1, .1, 1.5, 4)
            for k in (-1, 0, 1): slab(M['bone'], x + k * .055 + R.uniform(-.004, .004), y + .115 - i * .066, .022, .013, .009, .008, 0, (0, 0), .1)
    if R.random() < .8: box(M['label'], x + w * .22, y - d * .36, .046, .062, .04, .001, .0004)
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=2, y_segments=2, size=.5); bmesh.ops.scale(bm, vec=(w * .97, d * .97, 1), verts=bm.verts); new('wrap', bm, M['wrap'], x, y, .044)
def mats(): return {'fine': mat('fine', beef(34)), 'mid': mat('mid', beef(20)), 'lean2': mat('lean2', beef(14, (.38, .03, .03))), 'belly': mat('belly', belly), 'lean': mat('lean', lean), 'bone': mat('bone', bone), 'gut': mat('gut', gut), 'tray': mat('tray', plain((.012, .012, .013), .35)), 'label': mat('label', plain((.9, .9, .88))), 'wrap': mat('wrap', wrap), 'mat': mat('mat', plain((.012, .20, .075), .7)), 'board': mat('board', plain((.70, .70, .67), .45)), 'yellow': mat('yellow', plain((.85, .55, .03)))}
def grass(M, w, h):
    box(M['mat'], w / 2, h / 2, -.012, w + .1, h + .1, .01, .001); bm = bmesh.new()
    for i in range(int(w * h * 26000)):
        x, y, a = R.uniform(0, w), R.uniform(0, h), R.uniform(0, 7); r = .0045; q = [bm.verts.new((x + math.cos(a + k) * r * (k < 2.5), y + math.sin(a + k) * r * (k < 2.5), .009 if k == 3 else -.002)) for k in (0, 2, 3)]; bm.faces.new(q)
    new('grass', bm, M['mat'], 0, 0, 0)
CELLS = {'beef': (.44, .33, 4), 'pork': (.44, .33, 4), 'loose': (.44, .33, 4), 'heap': (.8, .6, 1), 'offal': (.8, .6, 1)}      # cells of the shared sheet (public/markets/sheets): width, depth, how many side by side
def heights(name):
    """17 x 13 heights in metres of every cell, from the far edge, by rays from above: scripts/markets/majang-sheet.py packs them"""
    bpy.context.view_layer.update(); s = bpy.context.scene; d = bpy.context.evaluated_depsgraph_get(); w, h, n = CELLS[name]; m = .001; x0 = .05 if n == 1 else 0
    def up(x, y): hit, p, *_ = s.ray_cast(d, (min(max(x, m), 1.759), min(max(y, m), h - m), 2), (0, 0, -1)); return round(max(0, p.z), 4) if hit else 0
    json.dump([[up(x0 + (k + i / 16) * w, h * (1 - j / 12)) for j in range(13) for i in range(17)] for k in range(n)], open(os.path.join(OUT, name + '.json'), 'w'))
def render(name):
    heights(name)
    if os.environ.get('HEIGHTS'): return
    bpy.context.scene.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True); print('rendered', name)

PX = 580
if not ONLY or 'beef' in ONLY:
    scene(1.76, .33, PX); M = mats(); box(M['board'], .88, .165, -.02, 2, .5, .01)
    for i, k in enumerate(['sirloin', 'steak', 'thin', 'sirloin', 'cubes', 'steak', 'sirloin', 'thin']): tray(.11 + i * .22, .165, k, M)
    render('beef')
if not ONLY or 'pork' in ONLY:
    scene(1.76, .33, PX); M = mats(); box(M['board'], .88, .165, -.02, 2, .5, .01)
    for i, k in enumerate(['belly', 'neck', 'belly', 'ribs', 'neck', 'belly', 'ribs', 'neck']): tray(.11 + i * .22, .165, k, M)
    render('pork')
if not ONLY or 'loose' in ONLY:
    scene(1.76, .33, PX); M = mats(); grass(M, 1.76, .33); x = .1
    for i, (k, a) in enumerate([('mid', .15), ('belly', .17), ('fine', .11), ('lean', .13), ('mid', .13), ('belly', .15)]):
        slab(M[k], x + a, .165 + R.uniform(-.015, .015), 0, a * .95, .115, .07, R.uniform(-.08, .08), (0, 0), .22, .12 if k not in ('belly',) else 0, 1.5, 3); x += a * 2 + .012
    render('loose')
if not ONLY or 'heap' in ONLY:
    scene(.9, .6, PX); M = mats(); box(M['board'], .45, .3, -.02, 2, 2, .02)
    for i in range(120):
        a = R.uniform(0, 7); r = R.random() ** .6; slab(M[R.choice(['lean', 'lean', 'belly', 'mid', 'lean2'])], .45 + math.cos(a) * r * .43, .3 + math.sin(a) * r * .28, max(0, .13 * (1 - r)) + R.uniform(0, .03), R.uniform(.05, .1), R.uniform(.03, .05), R.uniform(.02, .04), R.uniform(0, 6), (R.uniform(-.4, .4), R.uniform(-.4, .4)), .3, R.choice([0, .15]), 2)
    render('heap')
if not ONLY or 'offal' in ONLY:
    scene(.9, .6, PX); M = mats(); box(M['board'], .45, .3, -.02, 2, 2, .02)
    for k in range(64):
        a, cx, cy = R.uniform(0, 7), R.uniform(.05, .85), R.uniform(.05, .55); P = []
        for i in range(12): a += R.uniform(-1.3, 1.3); cx += math.cos(a) * .045; cy += math.sin(a) * .045; P.append((cx, cy, .015 + R.uniform(0, .06)))
        tube(M['gut'], P, R.uniform(.011, .017))
    render('offal')
