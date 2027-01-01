# Two trays for Yeongcheon Market, seen from straight above: loaves of bread and twisted doughnuts with sugar. Every piece is a model; shapes are estimates.
#   python3 scripts/markets/yeongcheon-bread.py OUT      writes loaf.png, twist.png and their heights (13 rows of 17, metres)
import bpy, sys, math, random, json, os
from mathutils import Vector, noise
OUT, W, D = sys.argv[1], .5, .375; R = random.Random(4)
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 64; s.cycles.max_bounces = 4; s.render.resolution_x, s.render.resolution_y = 512, 384; s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value = .55; b.inputs[0].default_value = (1, .98, .95, 1)
    if not w.node_tree.links: o = w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(b.outputs[0], o.inputs[0])
    l = bpy.data.lights.new('l', 'AREA'); l.energy = 7; l.size = .6; o = bpy.data.objects.new('l', l); o.location = (-.5, .5, 1); o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = W; o = bpy.data.objects.new('c', c); o.location = (0, 0, 2); s.collection.objects.link(o); s.camera = o; return s
def mat(name, cols, scale, rough=.5, bump=.4, coat=0, spots=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; p = N['Principled BSDF']; p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = coat
    t = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6; L.new(t.outputs['Object'], n.inputs['Vector']); r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = .32, .68; e[0].color, e[1].color = (*cols[0], 1), (*cols[1], 1); L.new(n.outputs[0], r.inputs[0]); c = r.outputs[0]
    g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], s.inputs[0]); k = N.new('ShaderNodeMapRange'); k.inputs[1].default_value = -.1 if name == 'crust' else .15; k.inputs[2].default_value = .55 if name == 'crust' else .9; L.new(s.outputs[2], k.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(k.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = (*cols[2], 1); L.new(c, mx.inputs[7]); c = mx.outputs[2]
    if spots:
        v = N.new('ShaderNodeTexNoise'); v.inputs['Scale'].default_value = spots; L.new(t.outputs['Object'], v.inputs['Vector']); q = N.new('ShaderNodeMapRange'); q.inputs[1].default_value = .56; q.inputs[2].default_value = .64; L.new(v.outputs[0], q.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(q.outputs[0], mu.inputs[0]); L.new(k.outputs[0], mu.inputs[1]); m2 = N.new('ShaderNodeMix'); m2.data_type = 'RGBA'; L.new(mu.outputs[0], m2.inputs[0]); L.new(c, m2.inputs[6]); m2.inputs[7].default_value = (.93, .88, .78, 1); c = m2.outputs[2]
    L.new(c, p.inputs['Base Color']); b = N.new('ShaderNodeBump'); b.inputs[0].default_value = bump; b.inputs[1].default_value = .003; L.new(n.outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal']); return m
def grid(f, nu, nv, m, closed=False):
    V = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + (0 if closed else 1))]; k = nu + (0 if closed else 1); F = [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new('g'); me.from_pydata(V, [], F); me.update(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(m); o = bpy.data.objects.new('g', me); bpy.context.scene.collection.objects.link(o); return o
def floor(col):
    m = bpy.data.materials.new('f'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*col, 1); grid(lambda u, v: ((u - .5) * 2, (v - .5) * 2, 0), 1, 1, m)
def loaf():      # tins of three humps, brown on top, paler at the sides, four wide and two deep
    floor((.42, .30, .18)); m = mat('crust', [(.20, .055, .012), (.44, .16, .04), (.78, .52, .24)], 14, .5, .3, .12)
    for j in range(2):
        for i in range(4):
            cx, cy, w, l, s = (i - 1.5) * .122, (j - .5) * .184, .054, .083, R.random() * 9
            def f(u, v):
                a, b = u * 2 - 1, v * 2 - 1; h = min(2.9999, v * 3) % 1 * 2 - 1; dome = (max(0, 1 - abs(a) ** 2.6)) ** .5 * (.45 + .55 * max(0, 1 - abs(h) ** 2.4) ** .5); pinch = 1 - .07 * abs(h) ** 6
                q = noise.noise(Vector((a * 2 + s, b * 2, 0))) * .008; return (cx + a * w * pinch, cy + b * l, dome * .10 + q * dome)
            grid(f, 30, 60, m)
def twist():     # two strands wound round each other, fried brown, sugar on top, in two layers
    floor((.55, .53, .48)); m = mat('dough', [(.34, .13, .035), (.56, .27, .08), (.72, .42, .17)], 30, .55, .5, .1, 260)
    for n in range(28):
        k = n < 18; r, c = (n % 6, n // 6) if k else ((n - 18) % 5, (n - 18) // 5); x0 = (r - 2.5) * .083 if k else (r - 2) * .087; y0 = (c - 1) * .125 if k else (c - .5) * .15; z0 = .020 if k else .052; an = math.pi / 2 + R.uniform(-.16, .16); L = .062
        for ph in (0, math.pi):
            def f(u, v):
                t = v * 2 - 1; w = ph + t * math.pi * 2.6; q = .0115 * (1 - abs(t) ** 6 * .75); s = .0145 * (1 - abs(t) ** 4 * .4); a = u * 2 * math.pi; lx, ly, lz = t * L, math.cos(w) * q + math.cos(a) * s, math.sin(w) * q * .8 + math.sin(a) * s * .95; return (x0 + lx * math.cos(an) - ly * math.sin(an), y0 + lx * math.sin(an) + ly * math.cos(an), z0 + lz)
            grid(f, 14, 44, m, True)
for n, f in (('loaf', loaf), ('twist', twist)):
    s = scene(); f(); s.render.filepath = os.path.abspath(f'{OUT}/{n}.png'); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); H = []
    for j in range(13):
        H.append([round(max(0, s.ray_cast(dg, ((i / 16 - .5) * W * .985, (.5 - j / 12) * D * .985, 1), (0, 0, -1))[1].z), 4) for i in range(17)])
    json.dump(H, open(f'{OUT}/{n}.json', 'w')); bpy.ops.render.render(write_still=True); print(n)
