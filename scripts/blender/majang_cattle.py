"""Pictures of cattle and meadows for the signboards of Majang market, rendered from models made here (nothing comes from a photograph).
   python -m pip install bpy numpy, then: python scripts/blender/majang_cattle.py OUT [name]   writes herd, field, tree, bull .png
   scripts/markets/majang-pictures.py puts them on the sheet; the boards of the market fade them with the years."""
import bpy, math, random, sys
from mathutils import Vector, noise
OUT = sys.argv[1]; ONLY = sys.argv[2:]
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mat(name, col, rough=.9, vary=None, scale=3.):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Base Color'].default_value = (*col, 1)
    if vary:
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .72; c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], n.inputs['Vector'])
        r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = .36, (*col, 1); e[1].position, e[1].color = .64, (*vary, 1); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Base Color'])
    return m
def cow(name, m, graze, dark, step=0.):
    """a hanwoo cow of 1.35 m at the withers, looking along +x: one skin over balls, then horns, hooves, eyes"""
    d = bpy.data.metaballs.new(name); d.resolution = .05; d.render_resolution = .035; d.threshold = .12; o = link(bpy.data.objects.new(name, d))
    def ball(x, y, z, a, b, c, tilt=0., s=2.): e = d.elements.new(type='ELLIPSOID'); e.co = (x, y, z); e.radius = 1.; e.size_x, e.size_y, e.size_z = a * 1.22, b * 1.22, c * 1.22; e.stiffness = s; e.rotation = (math.cos(tilt / 2), 0, math.sin(tilt / 2), 0)
    ball(0, 0, .95, .72, .33, .36); ball(.45, 0, 1.0, .36, .31, .40); ball(-.5, 0, 1.0, .36, .31, .36); ball(.0, 0, .84, .55, .34, .30); ball(.5, 0, 1.24, .3, .15, .14); ball(-.62, 0, 1.2, .24, .22, .14)
    if graze: neck = [(.82, .98), (1.0, .78), (1.13, .56)]; head = (1.25, .3, .95)
    else: neck = [(.8, 1.18), (.98, 1.31), (1.1, 1.42)]; head = (1.3, 1.42, .42)
    for i, (x, z) in enumerate(neck): ball(x, 0, z, .24 - .02 * i, .16 - .015 * i, .25 - .03 * i)
    hx, hz, t = head; c, s = math.cos(t), math.sin(t); ball(hx, 0, hz, .22, .125, .14, t); ball(hx + .2 * c, 0, hz - .2 * s, .15, .085, .095, t); ball(hx + .31 * c, 0, hz - .31 * s, .075, .085, .08, t)
    for y in (-1, 1): ball(hx - .13 * c, y * .19, hz + .12 * s + .03, .05, .13, .055)
    for k, (x, y) in enumerate([(.55, .19), (.42, -.19), (-.6, .19), (-.74, -.19)]):
        q = step * (1 if k % 2 else -1); ball(x, y, .72, .13, .1, .24); ball(x + q * .4, y, .45, .07, .065, .22); ball(x + q, y, .2, .052, .052, .2); ball(x + q + .02, y, .05, .07, .06, .05)
    ball(-.86, 0, .92, .04, .035, .34); ball(-.88, 0, .55, .055, .05, .12)
    d.materials.append(m)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); q = bpy.data.objects.new(name, me)
    for p in me.polygons: p.use_smooth = True
    parts = [me]
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); base = len(bm.faces)
    def add(fn, i):
        n = len(bm.faces); fn(); bm.faces.ensure_lookup_table()
        for f in bm.faces[n:]: f.material_index = i; f.smooth = True
    from mathutils import Matrix
    for y in (-1, 1):
        P = Vector((hx - .1 * c + .1 * s, y * .1, hz + .1 * s + .12 * c)); add(lambda: bmesh.ops.create_cone(bm, segments=8, radius1=.03, radius2=.006, depth=.2, matrix=Matrix.Translation(P + Vector((.02, y * .06, .05))) @ Matrix.Rotation(-y * .9, 4, 'X')), 1)
        add(lambda: bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=.024, matrix=Matrix.Translation((hx + .06 * c + .05 * s, y * .108, hz - .06 * s + .05 * c))), 2)
    bm.to_mesh(me); bm.free(); me.materials.append(mat('horn', (.62, .52, .36))); me.materials.append(dark); return q
def ground(m, size=150, n=260, high=1., cut=0.):
    v = []; f = []
    for i in range(n + 1):
        for j in range(n + 1):
            x = (i / n - .5) * size * 1.6; y = (j / n) ** 1.7 * size - 6; h = noise.fractal(Vector((x * .035, y * .035, 3)), 1., 2., 4) * 1.1 * high + max(0, y - 38) ** 1.25 * .055 * high * (1 + .8 * noise.noise(Vector((x * .03, y * .02, 9)))); v.append((x, y, h * min(1, max(0, (y - 4) / 14))))
    for i in range(n):
        for j in range(n): a = i * (n + 1) + j; f.append((a, a + n + 1, a + n + 2, a + 1))
    me = bpy.data.meshes.new('ground'); me.from_pydata(v, [], f); [setattr(p, 'use_smooth', True) for p in me.polygons]; me.materials.append(m); o = link(bpy.data.objects.new('ground', me)); return o, lambda x, y: noise.fractal(Vector((x * .035, y * .035, 3)), 1., 2., 4) * 1.1 * high * min(1, max(0, (y - 4) / 14)) + max(0, y - 38) ** 1.25 * .055 * high * (1 + .8 * noise.noise(Vector((x * .03, y * .02, 9))))
def grass(o, R, m, n, dens=26000):
    """blades near the camera: triangles strewn over the ground"""
    v = []; f = []
    for _ in range(dens):
        y = 2.5 + R.random() ** 2.2 * 34; x = (R.random() - .5) * (y + 5) * 1.5; h = R.uniform(.05, .17) * (1 + y * .02); a = R.random() * 6.28; w = .012 + y * .0014; z = o(x, y); k = len(v); v += [(x - math.cos(a) * w, y - math.sin(a) * w, z), (x + math.cos(a) * w, y + math.sin(a) * w, z), (x + R.uniform(-.06, .06), y + R.uniform(-.06, .06), z + h)]; f.append((k, k + 1, k + 2))
    me = bpy.data.meshes.new('grass'); me.from_pydata(v, [], f); me.materials.append(m); link(bpy.data.objects.new('grass', me))
def tree(x, y, z, s, R, leaf, bark):
    v = []; f = []; c = [(R.gauss(0, .9) * s, R.gauss(0, .7) * s, (2.5 + R.gauss(0, .55)) * s, R.uniform(.5, .95) * s) for _ in range(15)]
    for _ in range(9000):
        a = R.choice(c); d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, .8))).normalized() * a[3] * R.uniform(.75, 1.05); p = Vector(a[:3]) + d; q = [Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))) * .055 * s for _ in range(3)]; k = len(v); v += [tuple(p + e) for e in q]; f.append((k, k + 1, k + 2))
    me = bpy.data.meshes.new('leaves'); me.from_pydata(v, [], f); me.materials.append(leaf); o = link(bpy.data.objects.new('leaves', me)); o.location = (x, y, z)
    bpy.ops.mesh.primitive_cone_add(vertices=9, radius1=.2 * s, radius2=.09 * s, depth=2.2 * s, location=(x, y, z + 1.05 * s)); bpy.context.object.data.materials.append(bark)
def scene(sky=(.36, .56, .86), sun=(55, 0, 40), power=3.6):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; t = w.node_tree; b = t.nodes['Background']; g = t.nodes.new('ShaderNodeTexCoord'); x = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = .0, (.86, .9, .95, 1); e[1].position, e[1].color = .38, (*sky, 1)
    n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3.4; n.inputs['Detail'].default_value = 9; mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 3.2); q = t.nodes.new('ShaderNodeValToRGB'); k = q.color_ramp.elements; k[0].position, k[0].color = .5, (0, 0, 0, 1); k[1].position, k[1].color = .68, (1, 1, 1, 1); mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[7].default_value = (1, 1, 1, 1)
    t.links.new(g.outputs['Generated'], x.inputs[0]); t.links.new(x.outputs[2], r.inputs[0]); t.links.new(g.outputs['Generated'], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs['Vector']); t.links.new(n.outputs[0], q.inputs[0]); t.links.new(q.outputs[0], mx.inputs[0]); t.links.new(r.outputs[0], mx.inputs[6]); t.links.new(mx.outputs[2], b.inputs[0]); b.inputs[1].default_value = .9
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.angle = .02; l.color = (1, .95, .86); o = link(bpy.data.objects.new('sun', l)); o.rotation_euler = [math.radians(v) for v in sun]; return s
def shoot(s, name, w, h, at, to, lens, samples=48, flat=False):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = link(bpy.data.objects.new('c', c)); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = False; s.render.resolution_x, s.render.resolution_y = w * 2, h * 2; s.view_settings.view_transform = 'Standard'; s.render.filepath = f'{OUT}/{name}.png'; s.render.film_transparent = flat; bpy.ops.render.render(write_still=True); print('rendered', name)
def cattle(R, n, z, y0, y1, wide, big=1.):
    brown = [mat(f'b{i}', c, .75, v, 5.) for i, (c, v) in enumerate([((.30, .105, .035), (.40, .155, .055)), ((.24, .08, .028), (.34, .12, .042)), ((.38, .15, .055), (.47, .21, .085))])]; dark = mat('dark', (.02, .012, .01), .3); kinds = [cow(f'c{i}{g}', b, g, dark, st) for i, b in enumerate(brown) for g, st in ((0, .1), (1, .07))]; put = []
    for _ in range(4000):
        if len(put) >= n: break
        y = R.uniform(y0, y1); x = R.uniform(-1, 1) * wide * y
        if any(abs(x - a) < 1.75 and abs(y - b) < 1.3 for a, b in put): continue
        put.append((x, y)); o = link(bpy.data.objects.new('cow', R.choice(kinds).data)); o.location = (x, y, z(x, y) - .02); o.rotation_euler = (0, 0, R.choice([0, math.pi]) + R.uniform(-.6, .6)); k = R.uniform(.85, 1.08) * big; o.scale = (k, k, k)
for name in ONLY or ['herd', 'field', 'tree', 'bull']:
    R = random.Random({'herd': 3, 'field': 8, 'tree': 5, 'bull': 1}[name])
    if name == 'bull':
        s = scene((.9, .9, .9), (50, 0, -35), 4.2); m = mat('w', (.55, .55, .55), .8, (.9, .9, .9), 2.2); o = link(cow('bull', m, 0, mat('dark', (.02, .02, .02), .3))); shoot(s, 'bull', 150, 200, (3.6, -1.5, 1.62), (1.22, 0, 1.33), 135, 64, True); continue
    s = scene(sun=(58, 0, {'herd': 35, 'field': -50, 'tree': 60}[name])); g, z = ground(mat('g', (.06, .125, .012), 1., (.16, .23, .035), .5), high={'herd': .8, 'field': 1.25, 'tree': .9}[name]); grass(z, R, mat('gr', (.09, .17, .018), .8, (.24, .29, .06), .8), 0, 60000)
    leaf = mat('leaf', (.025, .06, .012), .9, (.07, .13, .025), 1.2); bark = mat('bark', (.09, .06, .04))
    if name == 'herd': cattle(R, 26, z, 6.5, 26, .52); [tree(x, y, z(x, y), R.uniform(1.2, 2.2), R, leaf, bark) for x, y in ((-30, 58), (-22, 62), (24, 60), (33, 57), (6, 70))]; shoot(s, 'herd', 512, 144, (0, 0, 2.5), (0, 14, .75), 34)
    if name == 'field': cattle(R, 4, z, 9, 17, .42); [tree(x, y, z(x, y), R.uniform(1.4, 2.6), R, leaf, bark) for x, y in ((-34, 50), (-29, 54), (26, 46), (38, 60), (45, 58), (-4, 74))]; shoot(s, 'field', 512, 144, (0, 0, 1.9), (0, 14, 1.35), 32)
    if name == 'tree': tree(-1.8, 15, z(-1.8, 15), 1.35, R, leaf, bark); tree(8, 34, z(8, 34), 1.8, R, leaf, bark); tree(11, 36, z(11, 36), 1.5, R, leaf, bark); shoot(s, 'tree', 256, 144, (0, 0, 1.7), (0, 14, 2.1), 34)
