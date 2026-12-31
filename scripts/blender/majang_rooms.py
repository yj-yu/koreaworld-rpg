"""Rooms behind the shop fronts of Majang market, rendered from models made here: what is seen through the open front of a butcher's.
   python scripts/blender/majang_rooms.py OUT [name]     bright, white, glazed, passage .png, 1024 x 660: a front of 4 x 2.58 m
   What stands in them was read by eye from road view of July 2026: tiled walls, tubes on cables, steel tables, a cold room door, crates, aprons on hooks,
   sheets of clear plastic. No name, price or brand is written anywhere."""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1]; ONLY = sys.argv[2:]; R = random.Random(4)
W, H = 4., 2.58
def mat(name, col, rough=.5, metal=0, emit=0, alpha=1, tile=None, bump=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Alpha'].default_value = alpha
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 8; c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], n.inputs['Vector'])
    if tile:
        k = t.nodes.new('ShaderNodeTexBrick'); k.offset = 0 if tile[1] == tile[0] else .5; k.inputs['Scale'].default_value = 1; k.inputs['Brick Width'].default_value = tile[0]; k.inputs['Row Height'].default_value = tile[1]; k.inputs['Mortar Size'].default_value = .004; k.inputs['Color1'].default_value = (*col, 1); k.inputs['Color2'].default_value = (*[v * .9 for v in col], 1); k.inputs['Mortar'].default_value = (*[v * .42 for v in col], 1)
        q = t.nodes.new('ShaderNodeMapping'); q.inputs['Rotation'].default_value = tile[2]; t.links.new(c.outputs['Object'], q.inputs[0]); t.links.new(q.outputs[0], k.inputs['Vector']); src = k.outputs[0]
    else: src = None
    if not emit:
        r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[0].color = (.62, .6, .57, 1); r.color_ramp.elements[1].position = .62; r.color_ramp.elements[1].color = (1, 1, 1, 1); t.links.new(n.outputs[0], r.inputs[0])
        x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = .7; t.links.new(r.outputs[0], x.inputs[7]); (t.links.new(src, x.inputs[6]) if src else setattr(x.inputs[6], 'default_value', (*col, 1))); t.links.new(x.outputs[2], b.inputs['Base Color'])
    if bump: u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; n2 = t.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 9; t.links.new(n2.outputs[0], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal'])
    return m
def put(o, m): o.data.materials.append(m); bpy.context.collection.objects.link(o); return o
def box(m, x, y, z, w, d, h, bev=.006, rot=(0, 0, 0)):
    """x across, y into the room, z up from the floor; standing on z"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(w, d, h) * .3), segments=2, affect='EDGES')
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('b', me); o.location = (x, y, z + h / 2); o.rotation_euler = rot; return put(o, m)
def cyl(m, x, y, z, r, h, r2=None, rot=(0, 0, 0), n=24):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r2 or r, depth=h); me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in me.polygons]; o = bpy.data.objects.new('c', me); o.location = (x, y, z + h / 2); o.rotation_euler = rot; return put(o, m)
def cloth(m, x, y, z, w, h, seed):
    """an apron or a coat on a hook"""
    bm = bmesh.new(); N, K = 14, 16; g = [[bm.verts.new(((i / N - .5) * w * (.25 + .75 * min(1, k / 5)), .03 * math.sin(i * 1.7 + seed) * k / K + .02 * math.sin(i * .8 + k * .3), -k / K * h)) for i in range(N + 1)] for k in range(K + 1)]
    for k in range(K):
        for i in range(N): bm.faces.new((g[k][i], g[k + 1][i], g[k + 1][i + 1], g[k][i + 1]))
    me = bpy.data.meshes.new('cl'); bm.to_mesh(me); bm.free(); [setattr(p, 'use_smooth', True) for p in me.polygons]; o = bpy.data.objects.new('cl', me); o.location = (x, y, z); put(o, m)
def lump(m, x, y, z, a, b, h):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1, location=(x, y, z + h * .4)); o = bpy.context.object; o.scale = (a, b, h); o.rotation_euler.z = R.uniform(0, 6); d = o.modifiers.new('d', 'DISPLACE'); t = bpy.data.textures.new('t', 'CLOUDS'); t.noise_scale = .5; d.texture = t; d.strength = .5; d.texture_coords = 'GLOBAL'; bpy.ops.object.shade_smooth(); o.data.materials.append(m)
def crate(m, x, y, z, w=.5, d=.36, h=.3, rot=0):
    c = math.cos(rot); s = math.sin(rot); P = lambda u, v: (x + u * c - v * s, y + u * s + v * c)
    for k in range(4):
        for u, v, a, b in ((0, -d / 2, w, .014), (0, d / 2, w, .014), (-w / 2, 0, .014, d), (w / 2, 0, .014, d)): box(m, *P(u, v), z + k * h / 3.4, a, b, .035 if k < 3 else .05, .003, (0, 0, rot))
    for i in range(7): box(m, *P((i / 6 - .5) * w, -d / 2), z, .016, .012, h, .002, (0, 0, rot))
    box(m, x, y, z, w, d, .012, .002, (0, 0, rot))
def tubes(m, xs, y, z, l):
    for x in xs: cyl(m, x, y, z, .016, l, rot=(0, math.pi / 2, 0)).location = (x, y, z)
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 90; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.resolution_x = 1024; s.render.resolution_y = 660
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); D = 4.2; c.location = (0, -D, 1.6); c.rotation_euler = (math.pi / 2, 0, 0); c.data.sensor_width = 36; c.data.lens = 36 * D / W; c.data.shift_y = (H / 2 - 1.6) / W; bpy.context.collection.objects.link(c); s.camera = c
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.8, .86, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
def kit():
    return dict(wall=mat('wall', (.74, .76, .74), .25, tile=(.2, .2, (math.pi / 2, 0, 0))), side=mat('side', (.74, .76, .74), .25, tile=(.2, .2, (math.pi / 2, math.pi / 2, 0))), floor=mat('floor', (.20, .19, .17), .18, tile=(.3, .3, (0, 0, 0))), ceil=mat('ceil', (.55, .56, .54), .8), steel=mat('steel', (.52, .54, .55), .28, .9), dark=mat('dark', (.03, .03, .032), .5), white=mat('white', (.78, .78, .75), .4), cream=mat('cream', (.66, .58, .40), .5), red=mat('red', (.45, .02, .025), .45), yellow=mat('yellow', (.80, .30, .012), .45), blue=mat('blue', (.02, .10, .36), .45), green=mat('green', (.02, .22, .09), .5), lamp=mat('lamp', (1, .97, .9), emit=26), pink=mat('pink', (1, .30, .42), emit=5), meat=mat('meat', (.36, .05, .045), .3), fat=mat('fat', (.62, .32, .26), .35), brown=mat('brown', (.17, .035, .02), .5), foam=mat('foam', (.82, .83, .82), .7), box=mat('box', (.38, .22, .11), .8), clear=mat('clear', (.92, .95, .96), .1, alpha=.16, bump=1.), glass=mat('glass', (.6, .72, .70), .03, alpha=.22), alu=mat('alu', (.40, .37, .33), .35, .7), wood=mat('wood', (.30, .15, .07), .6), conc=mat('conc', (.24, .235, .225), .8))
def shell(M, depth, wall='wall', side='side', floor='floor'):
    box(M[floor], 0, depth / 2, -.1, W + .6, depth + .4, .1, 0); box(M['ceil'], 0, depth / 2, 2.75, W + .6, depth + .4, .1, 0); box(M[wall], 0, depth + .05, 0, W + .6, .1, 2.8, 0)
    for q in (-1, 1): box(M[side], q * (W / 2 + .06), depth / 2, 0, .1, depth + .2, 2.8, 0)
def table(M, x, y, w, d, top='steel', stock=True):
    box(M[top], x, y, .82, w, d, .05); box(M['steel'], x, y, .2, w * .94, d * .9, .025)
    for a in (-1, 1):
        for b in (-1, 1): cyl(M['steel'], x + a * w * .46, y + b * d * .42, 0, .02, .82)
    if stock:
        for i in range(int(w * 6)): lump(M[R.choice(['meat', 'fat', 'fat'])], x + R.uniform(-.42, .42) * w, y + R.uniform(-.3, .3) * d, .88, R.uniform(.05, .11), R.uniform(.05, .09), R.uniform(.025, .05))
def bright(M):
    shell(M, 4.4); tubes(M['lamp'], [-1.2, .2, 1.5], 1.1, 2.45, 1.15); tubes(M['lamp'], [-1, .9], 3, 2.5, 1.15)
    table(M, -1.45, 1.9, .8, 2.4, 'white'); table(M, 1.45, 2.3, .85, 2.6); table(M, .1, 3.3, 1.2, .7, 'white')
    box(M['steel'], .55, 4.25, 0, 1.15, .16, 2.05); box(M['white'], .55, 4.16, .1, .95, .04, 1.85); box(M['steel'], .95, 4.1, 1., .06, .05, .28)                                          # cold room
    box(M['white'], -1.2, 4.1, 0, 1.0, .6, 1.95); box(M['dark'], -1.2, 3.79, 1.62, .5, .01, .1); box(M['steel'], -.76, 3.77, .9, .03, .04, .5)                                                 # fridge
    box(M['steel'], 1.55, 1.05, .87, .34, .42, .1); box(M['steel'], 1.68, 1.15, .95, .1, .16, .72); box(M['steel'], 1.52, 1.1, 1.6, .42, .2, .22, .05); box(M['steel'], 1.45, 1.05, .97, .012, .02, .62)  # band saw
    for i in range(4): crate(M['yellow'], -.35, 3.9, i * .24)
    for i, c in enumerate(['white', 'red', 'blue', 'white', 'brown']): cloth(M[c], -1.92 + .01 * i, .75 + i * .42, 1.95, .42, .95, i)
    for i in range(3): cloth(M['white' if i % 2 else 'dark'], 1.88, 3.3 + i * .35, 1.95, .4, 1., i + 5)
    for x, y, z, w, h, c in ((-1.93, 0, 0, 0, 0, 'red'),): pass
    box(M['red'], 1.35, 4.38, 1.5, .5, .02, .7, .002); box(M['white'], 1.35, 4.36, 1.56, .42, .01, .3, .002); box(M['yellow'], 1.75, 4.38, 1.62, .22, .02, .5, .002)
    box(M['foam'], 1.6, 3.9, 0, .5, .36, .3); box(M['foam'], 1.58, 3.9, .3, .5, .36, .3); box(M['foam'], 1.62, 3.88, .6, .5, .36, .3)
    box(M['steel'], -1.5, 1.2, .87, .3, .3, .06); box(M['white'], -1.5, 1.32, .93, .06, .04, .34); box(M['dark'], -1.5, 1.3, 1.25, .26, .03, .13)
    cyl(M['brown'], -.75, 1.3, 0, .24, .36, .3); cyl(M['blue'], .75, 1.5, 0, .15, .34, .19)
def white(M):
    shell(M, 3.4); tubes(M['lamp'], [-1.3, 0, 1.3], .8, 2.5, 1.2); tubes(M['lamp'], [0], 2.4, 2.5, 1.2)
    for x, h in ((-1.35, .0), (.05, .0)):                                              # glass front fridges with cuts that ripen
        box(M['steel'], x, 3.1, h, 1.2, .55, 2.1); box(M['dark'], x, 2.82, .35, 1.06, .02, 1.6); box(M['pink'], x, 2.8, 1.88, .96, .02, .03, .001)
        for k in range(4):
            box(M['steel'], x, 2.8, .45 + k * .38, 1.02, .03, .015, .002)
            for i in range(4): lump(M['meat' if (i + k) % 3 else 'fat'], x - .38 + i * .25, 2.78, .47 + k * .38, .1, .03, .1)
        box(M['steel'], x, 2.79, .3, .03, .03, 1.7)
    table(M, 1.5, 1.7, .8, 2.2, 'white'); table(M, -1.5, 1.2, .8, 1.3, 'steel')
    box(M['red'], 1.35, 3.38, 1.35, .9, .02, .95, .002); box(M['white'], 1.35, 3.36, 1.42, .78, .01, .5, .002)
    for i in range(3):
        for k in range(3): box(M['foam'], 1.2 + i * .3 - .1, 3.1, k * .28, .28, .4, .27)
    for i, c in enumerate(['white', 'red', 'white']): cloth(M[c], 1.9, .5 + i * .4, 1.95, .42, .95, i)
    box(M['box'], -1.75, 2.6, .85, .4, .3, .3); box(M['steel'], -1.4, .9, .87, .3, .3, .06); box(M['white'], -1.4, 1.02, .93, .06, .04, .34); box(M['dark'], -1.4, 1.0, 1.25, .26, .03, .13); cyl(M['white'], -.6, .9, 0, .16, .42, .17)
    for x in (-.62, .62): box(M['clear'], x, .15, 0, .3, .004, 2.55, 0)
def glazed(M):
    shell(M, 4, floor='conc'); tubes(M['lamp'], [-.9, .9], 2.3, 2.5, 1.15); table(M, -1.1, 2.2, 1., 1.8, 'white'); table(M, 1.2, 2.4, 1., 1.6); box(M['white'], .1, 3.7, 0, 1.0, .5, 1.95)
    for i in range(5): crate(M['yellow' if i % 3 else 'green'], .35, 1.2, i * .24)
    for i, c in enumerate(['white', 'dark', 'red']): cloth(M[c], -1.9, .8 + i * .4, 1.95, .42, .95, i)
    for i in range(5): box(M['alu'], -2 + i, 0, 0, .06, .06, 2.58)                               # sliding doors: glass above, ribbed sheet below
    for z, h in ((0, .07), (.72, .06), (1.98, .07), (2.5, .08)): box(M['alu'], 0, 0, z, 4, .05, h)
    for i in range(4):
        for k in range(12): box(M['alu'], -1.93 + i + k * .079, .012, .06, .066, .012, .68, .004)
        box(M['glass'], -1.5 + i, 0, .78, .94, .006, 1.2, 0); box(M['glass'], -1.5 + i, 0, 2.05, .94, .006, .46, 0); box(M['alu'], -1.5 + i + (.4 if i % 2 else -.4), -.04, 1.05, .025, .03, .22)
    box(M['white'], -.62, -.012, 1.35, .3, .003, .42, 0); box(M['yellow'], .55, -.012, 1.3, .24, .003, .34, 0); box(M['red'], 1.6, -.012, 1.55, .5, .003, .14, 0)
def passage(M):
    shell(M, 9, 'conc', 'conc', 'conc'); box(M['wall'], -1.45, .1, 0, 1.2, .1, 2.8, 0); tubes(M['lamp'], [.5], 6.2, 2.4, 1.1)
    for k in range(9): box(M['conc'], 1.35, 2.2 + k * .27, k * .18, 1.1, .3, .18, .004)                       # stairs to the floor above
    box(M['steel'], .8, 1.9, 0, .04, .04, 1.); box(M['steel'], .8, 3.4, .9, .04, 3.2, .04, .004, (.58, 0, 0)); box(M['cream'], -1.35, .02, .02, .84, .06, 2.0, .01); box(M['steel'], -1.02, -.03, .95, .05, .06, .22); box(M['steel'], -1.7, -.02, .5, .1, .03, .06); box(M['steel'], -1.7, -.02, 1.6, .1, .03, .06)
    for i in range(6): crate(M['yellow'], -.35, 1.6, i * .23)
    for i in range(3): crate(M['blue'], -.4, 2.5, i * .24)
    cyl(M['brown'], .35, 2.8, 0, .26, .4, .33); box(M['foam'], -.45, 4.2, 0, .5, .4, .3); box(M['foam'], -.42, 4.2, .3, .5, .4, .3); [cloth(M['dark' if i % 2 else 'white'], -.78, 2 + i * .5, 1.9, .4, .95, i) for i in range(3)]
for name, f in (('bright', bright), ('white', white), ('glazed', glazed), ('passage', passage)):
    if ONLY and name not in ONLY: continue
    scene(); f(kit()); bpy.context.scene.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True); print('rendered', name)
