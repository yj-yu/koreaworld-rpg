# Renders the goods that only Seoul Jungang Market shows, seen from above, for the picture sheet of public/markets/jungang-*.js.
# Every thing is modelled here from simple shapes and dropped into its tray by the physics of Blender (pip install bpy). No photograph is used.
#   python3 scripts/markets/jungang-goods.py OUTDIR [name ...]
import bpy, json, sys, math, random, os
from mathutils import Vector, noise
out = sys.argv[1]; only = sys.argv[2:]; R = random.Random(5)
def reset(size=.5, res=320, ratio=1.0, samples=72, sun=(-.5, .6, 1.5), warm=(1, .93, .82)):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.render.resolution_x = res; s.render.resolution_y = round(res * ratio); s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.9, .95, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = size * max(1, ratio); o = bpy.data.objects.new('c', c); o.location = (0, 0, 3); s.collection.objects.link(o); s.camera = o
    l = bpy.data.lights.new('l', 'AREA'); l.energy = 16; l.size = .5; l.color = warm; o = bpy.data.objects.new('l', l); o.location = sun; o.rotation_euler = Vector((0, 0, 0)).__sub__(Vector(sun)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); return s
def mat(name, a, b=None, rough=.45, scale=40, sss=0, spec=.5, bump=0, coat=0, detail=4, alpha=1):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; p = N['Principled BSDF']; p.inputs['Roughness'].default_value = rough; p.inputs['Specular IOR Level'].default_value = spec; p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .12
    lin = lambda h: tuple(((v / 255) / 12.92 if v / 255 <= .04045 else ((v / 255 + .055) / 1.055) ** 2.4) for v in (h >> 16 & 255, h >> 8 & 255, h & 255)) + (1,)
    if b is None: p.inputs['Base Color'].default_value = lin(a)
    else:
        t = N.new('ShaderNodeTexCoord'); i = N.new('ShaderNodeObjectInfo'); add = N.new('ShaderNodeVectorMath'); add.operation = 'ADD'; L.new(t.outputs['Object'], add.inputs[0]); mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 37; L.new(i.outputs['Random'], mul.inputs[0]); L.new(mul.outputs[0], add.inputs[1])
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; L.new(add.outputs[0], n.inputs['Vector']); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .34; r.color_ramp.elements[1].position = .66; r.color_ramp.elements[0].color = lin(a); r.color_ramp.elements[1].color = lin(b); L.new(n.outputs[0], r.inputs[0])
        h = N.new('ShaderNodeHueSaturation'); v = N.new('ShaderNodeMapRange'); v.inputs[3].default_value = .8; v.inputs[4].default_value = 1.15; L.new(i.outputs['Random'], v.inputs[0]); L.new(v.outputs[0], h.inputs['Value']); L.new(r.outputs[0], h.inputs['Color']); L.new(h.outputs[0], p.inputs['Base Color'])
        if bump: q = N.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = .004; L.new(n.outputs[0], q.inputs['Height']); L.new(q.outputs[0], p.inputs['Normal'])
    if sss: p.inputs['Subsurface Weight'].default_value = sss; p.inputs['Subsurface Radius'].default_value = (.012, .005, .003); p.inputs['Subsurface Scale'].default_value = 1
    if alpha < 1: p.inputs['Transmission Weight'].default_value = alpha; p.inputs['IOR'].default_value = 1.12
    return m
def obj(name, V, F, m, smooth=True, sub=0):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for q in (m if isinstance(m, list) else [m]): me.materials.append(q)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    if sub: d = o.modifiers.new('s', 'SUBSURF'); d.levels = d.render_levels = sub
    return o
def tube(name, pts, rad, m, n=12, flat=1, sub=1, cap=True):
    """a body along points with radii; flat: height against width"""
    V = []; F = []
    for i, (p, r) in enumerate(zip(pts, rad)):
        a = Vector(pts[max(0, i - 1)]); b = Vector(pts[min(len(pts) - 1, i + 1)]); d = (b - a).normalized(); u = d.cross(Vector((0, 0, 1))); u = u.normalized() if u.length > .01 else Vector((1, 0, 0)); w = u.cross(d)
        for k in range(n): t = k / n * 2 * math.pi; V.append(Vector(p) + u * math.cos(t) * r + w * math.sin(t) * r * flat)
    for i in range(len(pts) - 1):
        for k in range(n): F.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    if cap: F.append(tuple(range(n))[::-1]); F.append(tuple((len(pts) - 1) * n + k for k in range(n)))
    return obj(name, V, F, m, sub=sub)
def ball(name, r, m, s=(1, 1, 1), rough=.0, seg=20, freq=3):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2 + 2, radius=r); o = bpy.context.object; off = Vector((R.random() * 99,) * 3)
    for v in o.data.vertices: k = 1 + rough * noise.noise(v.co / r * freq * .5 + off); v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2])) * k
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m); return o
def box(x, y, z, w, d, h, m, bev=.004):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m)
    if bev: q = o.modifiers.new('b', 'BEVEL'); q.width = bev; q.segments = 3
    return o
def join(l):
    bpy.ops.object.select_all(action='DESELECT')
    for o in l:
        bpy.context.view_layer.objects.active = o
        for q in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=q.name)
        o.select_set(True)
    bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.join(); bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY'); return l[0]
def copy(o, loc, rot, k=1): q = o.copy(); q.location = loc; q.rotation_euler = rot; q.scale = (k, k, k); bpy.context.scene.collection.objects.link(q); return q
def drop(kinds, n, w, d, floor=0, frames=90, high=.012, fric=.6, shape='CONVEX_HULL', upright=None):
    """lets n copies fall into a tray w x d"""
    s = bpy.context.scene; bpy.ops.rigidbody.world_add(); s.rigidbody_world.substeps_per_frame = 12; s.rigidbody_world.point_cache.frame_end = frames; made = []
    def solid(o, kind, sh): bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.rigidbody.object_add(type=kind); o.rigid_body.collision_shape = sh; o.rigid_body.friction = fric; o.rigid_body.use_margin = True; o.rigid_body.collision_margin = .0004; o.select_set(False)
    for x, y, a, b in [(0, 0, w + .2, d + .2)]: solid(box(x, y, floor - .05, a, b, .05, mat('f', 0x888888), 0), 'PASSIVE', 'BOX'); s.collection.objects[-1].hide_render = True
    for x, y, a, b in [(w / 2 + .02, 0, .04, d + .1), (-w / 2 - .02, 0, .04, d + .1), (0, d / 2 + .02, w + .1, .04), (0, -d / 2 - .02, w + .1, .04)]: o = box(x, y, floor, a, b, 2, mat('f', 0x888888), 0); solid(o, 'PASSIVE', 'BOX'); o.hide_render = True
    for i in range(n):
        src = R.choice(kinds); m = max(src.dimensions) / 2; q = copy(src, (R.uniform(-w / 2 + m * .8, w / 2 - m * .8), R.uniform(-d / 2 + m * .8, d / 2 - m * .8), floor + .03 + i * high), upright() if upright else (R.uniform(0, 6), R.uniform(0, 6), R.uniform(0, 6)), R.uniform(.88, 1.1)); solid(q, 'ACTIVE', shape); q.rigid_body.mass = .1; made.append(q)
    for k in kinds: k.hide_render = True; k.location = (9, 9, 0)
    for f in range(1, frames + 1): s.frame_set(f)
    return made
def relief(name, w=.5, d=.375):
    """17 x 13 heights from above, far edge first"""
    s = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get()
    for o in s.objects: o.hide_viewport = o.hide_render
    dg = bpy.context.evaluated_depsgraph_get(); H = []
    for j in range(13):
        for i in range(17):
            z = []
            for a, b in ((0, 0), (.3, .3), (-.3, .3), (.3, -.3), (-.3, -.3), (.4, 0), (-.4, 0), (0, .4), (0, -.4)):
                x = max(-w / 2 + .004, min(w / 2 - .004, -w / 2 + (i + a) / 16 * w)); y = max(-d / 2 + .004, min(d / 2 - .004, d / 2 - (j + b) / 12 * d)); h, p, *_ = s.ray_cast(dg, (x, y, 2.5), (0, 0, -1)); z.append(max(0, p.z) if h else 0)
            H.append(sum(z) / len(z))
    json.dump(H, open(os.path.join(out, name + '.json'), 'w'))
def shoot(name, rel=True):
    if rel: relief(name)
    s = bpy.context.scene; s.render.filepath = os.path.join(out, name + '.png'); bpy.ops.render.render(write_still=True); print('done', name, flush=True)

JOB = {}
def meta(parts, m, res=.004, thr=.6):
    """grown together from balls: (x, y, z, radius, (sx, sy, sz), turn about z)"""
    d = bpy.data.metaballs.new('m'); d.resolution = d.render_resolution = res; d.threshold = thr; o = bpy.data.objects.new('m', d); bpy.context.scene.collection.objects.link(o)
    for x, y, z, r, s, t in parts:
        e = d.elements.new(); e.type = 'ELLIPSOID'; e.co = (x, y, z); e.radius = r * 1.5; k = max(s); e.size_x, e.size_y, e.size_z = s; e.stiffness = 2
        from mathutils import Quaternion
        e.rotation = Quaternion((0, 0, 1), t)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); q = bpy.data.objects.new('mesh', me); bpy.context.scene.collection.objects.link(q); me.materials.clear(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    return q
def pores(m, scale=420, k=.35, wr=0):
    """fine pits of plucked skin, or wrinkles across"""
    N = m.node_tree.nodes; L = m.node_tree.links; p = N['Principled BSDF']; t = N.new('ShaderNodeTexCoord'); v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = scale; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 4 if wr else 1, 1); L.new(t.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], v.inputs['Vector']); b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = k; b.inputs['Distance'].default_value = .002; L.new(v.outputs['Distance'], b.inputs['Height'])
    if p.inputs['Normal'].links: L.new(p.inputs['Normal'].links[0].from_socket, b.inputs['Normal'])
    L.new(b.outputs[0], p.inputs['Normal']); return m
def job(f): JOB[f.__name__] = f; return f
def hen(s, bone, meat):
    P = []
    for q in (-1, 1):
        P += [(q * .023, .045, .05, .048, (.72, 1.15, .8), q * .12), (q * .026, -.01, .046, .05, (.8, 1.1, .75), 0)]
        P += [(q * .062, -.045, .045, .036, (.8, 1.25, .8), q * -.35), (q * .05, -.082, .058, .026, (.72, 1.3, .8), q * .5), (q * .03, -.112, .062, .017, (.75, 1.5, .8), q * .55)]
        P += [(q * .074, .052, .044, .02, (1.3, .8, .7), q * -.6), (q * .092, .026, .044, .014, (.7, 1.6, .7), q * .15), (q * .08, .0, .048, .011, (.7, 1.5, .7), q * -.6)]
    P += [(0, .02, .03, .06, (1.0, 1.6, .5), 0), (0, .095, .042, .026, (1.1, 1.0, .8), 0), (.004, .122, .036, .017, (.9, 1.3, .8), .1), (0, -.09, .035, .03, (1, .9, .6), 0)]
    b = meta(P, s); L = [b]
    for q in (-1, 1):
        L.append(tube('d', [(q * .062, -.052, .05), (q * .058, -.075, .058), (q * .044, -.1, .066), (q * .027, -.122, .068), (q * .017, -.134, .067)], [.018, .021, .018, .0115, .0105], s, 14)); o = ball('e', .0098, bone, (1, .7, .9), .2); o.location = (q * .0155, -.137, .067); L.append(o)
    L.append(tube('n', [(0, .085, .045), (.002, .112, .042), (.006, .13, .038)], [.02, .0165, .0135], s, 12)); o = ball('n', .0118, meat, (1, .3, .95), .25); o.location = (.007, .1335, .037); L.append(o); return join(L)
@job
def chicken():
    reset(.5, 360, .75); box(0, 0, -.02, .6, .5, .02, mat('ice', 0xcfdce2, 0xffffff, .2, 90, .2, .6, 1)); h = [hen(pores(mat('skin', a, b, .3, 24, .22, .5, .3, .35)), mat('bone', 0xd9b48e, 0xb5695a, .4, 80, .3), mat('mt', 0xb8564e, 0xd98d7e, .3, 90, .3)) for a, b in ((0xeab98f, 0xf4dcb8), (0xe9ae92, 0xf2d3b6))]
    for j in range(2):
        for i in range(4): copy(h[(i + j) % 2], (-.187 + i * .124 + R.uniform(-.005, .005), .092 - j * .186 + R.uniform(-.004, .004), 0), (R.uniform(-.08, .08), R.uniform(-.16, .16), R.uniform(-.1, .1)), R.uniform(.78, .84))
    for o in h: o.hide_render = True
    shoot('chicken')
@job
def giblets():
    reset(.5, 360, .75); m = [mat('g', 0x5e1418, 0x96313a, .16, 30, .25, .6, .4, .6), mat('h', 0x7d2328, 0xc77f70, .18, 22, .25, .6, .5, .5), mat('l', 0x3d0d10, 0x6b1a1c, .12, 30, .2, .6, .3, .7)]; box(0, 0, -.02, .6, .5, .02, m[2])
    K = [ball('a', .021, m[0], (1.3, 1, .6), .5), ball('b', .017, m[1], (1, 1, .85), .5), ball('c', .024, m[2], (1.5, .9, .45), .6), ball('d', .02, m[1], (1.2, 1, .7), .6)]; drop(K, 330, .5, .375, 0, 80, .006, .3); shoot('giblets')
@job
def feet():
    reset(.5, 360, .75); s = pores(mat('f', 0xe6bf8c, 0xf3e0bd, .3, 40, .3, .5, .6, .3), 260, .5, 1); n = mat('n', 0xcdb28a, None, .4); box(0, 0, -.02, .6, .5, .02, s); K = []
    for v in range(3):
        k = .8 + v * .25; P = [(0, -.05, 0, .013, (.8, 1.6, .8), 0), (0, -.025, .001, .012, (.8, 1.6, .8), 0), (0, 0, .002, .018, (1.1, 1, .7), 0), (.01 * k, -.014, -.004, .009, (.7, 1.5, .7), -.8)]; L = []
        for a in (-.55 * k, 0, .55 * k):
            for d, r in ((.016, .0105), (.028, .0098), (.04, .0088)): P.append((math.sin(a) * d, math.cos(a) * d, .003 - d * d * 2.4 * k, r, (.75, 1.3, .75), -a))
        L = [meta(P, s, .003)]
        for a in (-.55 * k, 0, .55 * k): L.append(tube('c', [(math.sin(a) * .046, math.cos(a) * .046, -.002), (math.sin(a) * .055, math.cos(a) * .055, -.006)], [.0032, .001], n, 6))
        K.append(join(L))
    drop(K, 210, .5, .375, 0, 80, .008, .5); shoot('feet')
@job
def trotters():
    reset(.5, 360, .75); s = pores(mat('p', 0x7a3c1c, 0xb8763f, .27, 26, .2, .5, .6, .35), 130, .55, 1); k = mat('k', 0x3a2015, 0x5a3823, .4, 30); f = mat('b', 0xd9b48c, 0xf0dcc0, .35, 30, .2); r = mat('r', 0x9a5a48, 0xbd8069, .4, 40, .2); w = mat('w', 0xeee3cc, 0xd8c3a0, .4, 60); box(0, 0, -.02, .6, .5, .02, mat('st', 0x4a2c1c, 0x7a4c2c, .3, 9)); K = []
    for v in range(2):
        P = [(0, -.07, 0, .044, (.95, 1, .9), 0), (.002, -.035, .002, .038, (.95, 1.1, .9), 0), (.005 * v, .0, .003, .03, (.9, 1.3, .9), 0), (0, .035, .003, .027, (1.05, 1.1, .85), 0)]
        for q in (-1, 1): P += [(q * .013, .062, .002, .02, (.8, 1.3, .8), q * -.08), (q * .014, .086, -.004, .016, (.75, 1.2, .75), q * -.05), (q * .026, .038, -.014, .0095, (.7, 1.3, .7), q * -.3)]
        L = [meta(P, s)]
        for q in (-1, 1): L.append(tube('n', [(q * .014, .092, -.003), (q * .0135, .108, -.006), (q * .011, .118, -.011)], [.0125, .0105, .005], k, 10, .8))
        for q, mm, y in ((.037, f, -.104), (.027, r, -.107), (.012, w, -.111)): c = ball('c', q, mm, (1, .16, .92), .14); c.location = (0, y, 0); L.append(c)
        K.append(join(L))
    drop(K, 24, .5, .375, 0, 90, .05, .5); shoot('trotters')
def fish(m, belly, l=.3, w=.032, flat=.42, tail=1, dark=None):
    """a fish lying on its side: back to +x, belly to -x"""
    P = [(0, .1, 0), (.03, .34, .02), (.1, .66, .05), (.2, .9, .03), (.34, 1, 0), (.52, .92, -.02), (.7, .62, 0), (.84, .34, .03), (.92, .24, .04)]
    o = tube('f', [(k * w, l / 2 - q * l, 0) for q, r, k in P], [r * w for q, r, k in P], [m], 18, flat, 2); L = [o]
    fin = lambda V, F: L.append(obj('n', V, F, belly, False))
    fin([(0, -l * .41, .001), (w * .95 * tail, -l * .54, .003), (w * .1, -l * .475, .001), (-w * .8 * tail, -l * .535, .003)], [(0, 1, 2), (0, 2, 3)])
    n = 9; V = []
    for i in range(n): t = i / (n - 1); y = l * (.24 - .5 * t); V += [(w * (.9 - .35 * t), y, .002), (w * (1.0 - .35 * t + .42 * math.sin(math.pi * min(1, t * 1.15 + .12)) * (.8 + .2 * (i % 2))), y - l * .02, .001)]
    fin(V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)]); fin([(-w * .8, l * .1, .002), (-w * 1.3, l * .03, .001), (-w * .8, l * .02, .002)], [(0, 1, 2)]); fin([(-w * .1, l * .19, w * flat + .001), (-w * .25, l * .05, w * flat * .98 + .002), (w * .22, l * .08, w * flat * .98 + .002)], [(0, 1, 2)])
    e = ball('e', w * .15, mat('e', 0x6e5a34, None, .15), (1, 1, .5), 0, 14); e.location = (w * .2, l * .405, w * flat * .6); L.append(e); e = ball('p', w * .1, mat('p', 0x08080a, None, .1), (1, 1, .5), 0, 12); e.location = (w * .2, l * .405, w * flat * .69); L.append(e)
    g = tube('g', [(w * .62, l * .3, w * flat * .45), (w * .3, l * .255, w * flat * .83), (-w * .1, l * .245, w * flat * .88), (-w * .55, l * .29, w * flat * .55)], [w * .022] * 4, dark or belly, 6, 1, 1); L.append(g)
    L.append(tube('q', [(-w * .02, l * .498, .002), (-w * .16, l * .445, w * flat * .3)], [w * .02] * 2, dark or belly, 6)); return join(L)
def shade(m, w, dark, spots=0):
    """darker along the back, paler towards the belly"""
    N = m.node_tree.nodes; L = m.node_tree.links; p = N['Principled BSDF']; t = N.new('ShaderNodeTexCoord'); x = N.new('ShaderNodeSeparateXYZ'); L.new(t.outputs['Object'], x.inputs[0]); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = -w * .35; r.inputs[2].default_value = w * .7; L.new(x.outputs[0], r.inputs[0]); q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; src = p.inputs['Base Color'].links[0].from_socket; L.new(r.outputs[0], q.inputs[0]); L.new(src, q.inputs[6]); lin = lambda v: (v / 255) ** 2.2; q.inputs[7].default_value = (lin(dark >> 16 & 255), lin(dark >> 8 & 255), lin(dark & 255), 1); L.new(q.outputs[2], p.inputs['Base Color']); return m
@job
def dryfish():
    reset(.5, 360, .75); m = shade(pores(mat('d', 0xb98d4c, 0xe2c58c, .36, 40, .12, .5, .5, .3), 330, .8), .036, 0x453b2a); b = mat('t', 0x8a6a3a, 0xb8935a, .5, 60); dk = mat('k', 0x5a452a, None, .6); st = mat('s', 0xb99a62, 0x9c7c48, .6, 60); box(0, 0, -.03, .6, .5, .01, mat('g', 0x55451f))
    for i in range(38): o = tube('w', [(-.3 + i * .0162, -.3, -.012), (-.3 + i * .0162, .3, -.012)], [.0052, .0052], st, 6, 1, 0)
    a = fish(m, b, .31, .037, .4, 1.1, dk)
    for j, y in enumerate((.02,)):
        for i in range(7): copy(a, (-.216 + i * .0725 + R.uniform(-.004, .004), y + R.uniform(-.012, .012), .004 + (i % 2) * .003), (R.uniform(-.03, .03), R.uniform(-.12, .12), R.uniform(-.05, .05)), R.uniform(.96, 1.06))
    a.hide_render = True; shoot('dryfish')
@job
def flatfish():
    reset(.5, 360, .75); box(0, 0, -.02, .6, .5, .02, mat('st', 0xdfe5e8, 0xffffff, .4, 50)); m = pores(mat('d', 0x8a7046, 0xc7a970, .42, 60, .1, .45, .5, .2), 500, .4); b = mat('t', 0x6b5533, 0xa58a58, .55, 70); y = mat('y', 0x8f7f52, None, .2); p = mat('p', 0x0b0a08, None, .1); d = mat('dk', 0x4a3920, None, .5); L = []
    P = [(0, .118, .006), (.06, .112, .017), (.16, .092, .032), (.3, .055, .043), (.46, .012, .047), (.62, -.03, .04), (.76, -.066, .025), (.87, -.09, .012), (.92, -.1, .0095)]
    L.append(tube('f', [(0, y0, 0) for q, y0, r in P], [r for q, y0, r in P], m, 18, .15, 2))
    for q in (-1, 1): # fringe of rays on both edges
        V = []; F = []; n = 30
        for i in range(n):
            t = i / (n - 1); y0 = .085 - t * .163; r = max(.012, .0475 * math.sin(math.pi * min(1, .2 + t * .74)) ** .8); V += [(q * r * .93, y0, .002), (q * (r + .013 * math.sin(math.pi * min(1, t + .06)) + (.0015 if i % 2 else 0)), y0 - .006, .0005)]
        for i in range(n - 1): F.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        L.append(obj('fr', V, F, b, False))
    V = [(0, -.096, .001)]; V += [(-.026 + i * .0065, -.138 - (.004 if i % 2 else 0) + abs(i - 4) * .0012, .001) for i in range(9)]; L.append(obj('tl', V, [(0, i, i + 1) for i in range(1, 9)], b, False))
    for x, yy in ((.006, .101), (.017, .092)): e = ball('e', .0036, y, (1, 1, .7), 0, 14); e.location = (x, yy, .0048); L.append(e); e = ball('p', .0025, p, (1, 1, .7), 0, 12); e.location = (x, yy, .0066); L.append(e)
    L.append(tube('mo', [(.003, .117, .002), (.012, .109, .0025)], [.0012] * 2, d, 6)); L.append(tube('li', [(.0, .064, .0066), (.003, .02, .0078), (0, -.04, .0062), (0, -.09, .002)], [.0007] * 4, d, 6))
    L.append(obj('pf', [(-.004, .055, .007), (-.016, .022, .0095), (.004, .024, .0095)], [(0, 1, 2)], b, False)); a = join(L)
    for i in range(12): copy(a, (-.19 + (i % 4) * .127 + R.uniform(-.006, .006), .098 - (i // 4) * .092, .004 + (i // 4) * .008), (.05, R.uniform(-.05, .05), R.uniform(-.16, .16)), R.uniform(.98, 1.08))
    a.hide_render = True; shoot('flatfish')
@job
def corn():
    reset(.5, 360, .75); g = mat('g', 0xe9dfae, 0xf3ecc9, .3, 26, .3, .5, 0, .2); p = mat('p', 0x4a2440, 0xe2d3b4, .3, 45, .25, .5, 0, .2, 1); K = []
    for q, m in enumerate((g, p)):
        V = tube('c', [(0, y, 0) for y in (-.082, -.06, 0, .06, .082)], [.012, .02, .0215, .018, .006], mat('cob', 0xe6dcb2), 14, 1, 1); L = [V]
        for j in range(20):
            y = -.073 + j * .0078; r = .0212 * (1 - max(0, (j - 11) / 9) ** 2 * .6) * (1 - max(0, (3 - j) / 3) * .25)
            for i in range(13): t = i / 13 * 2 * math.pi; o = ball('k', .0049, m, (1, .82, .8), 0, 8); o.rotation_euler = (0, math.pi / 2 - t, 0); o.location = (math.cos(t) * r, y, math.sin(t) * r); L.append(o)
        K.append(join(L))
    box(0, 0, -.02, .6, .5, .02, mat('st', 0xb9bdc0, None, .3)); drop(K, 30, .5, .36, 0, 80, .035, .5, upright=lambda: (0, R.uniform(0, 6), R.choice([math.pi / 2, math.pi / 2, .1]) + R.uniform(-.2, .2))); shoot('corn')
@job
def chestnuts():
    reset(.5, 360, .75); a = mat('c', 0x2f0f07, 0x6b2a12, .16, 14, 0, .5, 0, .7); b = mat('b', 0xb48a5c, 0x94683c, .7, 60); K = []
    for i in range(3): o = ball('n', .017, a, (1.05, .95, .72), .12); t = ball('t', .0145, b, (.8, .55, .4), .1); t.location = (0, -.0095, 0); K.append(join([o, t]))
    box(0, 0, -.02, .6, .5, .02, a); drop(K, 420, .5, .375, 0, 80, .005, .4); shoot('chestnuts')
@job
def yams():
    reset(.5, 360, .75); a = mat('y', 0x6e3038, 0x9c5a58, .6, 24, .05, .4, .9); K = [tube('y', [(R.uniform(-.004, .004), -.07 + i * .0233, R.uniform(-.004, .004)) for i in range(7)], [.007, .019 * q, .027 * q, .029 * q, .026 * q, .017, .006], a, 12) for q in (1, .85, 1.1)]; box(0, 0, -.02, .6, .5, .02, a); drop(K, 48, .5, .375, 0, 80, .028, .6); shoot('yams')
@job
def beans():
    reset(.5, 360, .75); K = [ball('b', .0132, mat('a', 0x5a1620, 0xe9d8c4, .25, 130, 0, .5, 0, .3, 1), (1.45, 1, .85)), ball('b', .0132, mat('b', 0xe9e2cf, 0x8c2f33, .25, 160, 0, .5, 0, .3, 1), (1.4, 1, .85))]; box(0, 0, -.02, .6, .5, .02, mat('st', 0x5a2a2a)); drop(K, 520, .5, .375, 0, 70, .004, .4); shoot('beans')
@job
def rice():
    s = reset(.5, 360, .75); wrap = mat('w', 0xffffff, None, .06, alpha=.96); tray = mat('t', 0xf7f7f4, None, .4); D = {'pink': (0xd9718f, 0xe58fa6), 'white': (0xf1ece0, 0xfaf7ee), 'yel': (0xe2b21c, 0xf2d04a), 'green': (0x2f5a2c, 0x4d7a3e), 'red': (0x5a2320, 0x7c3a30), 'tan': (0xc98e3e, 0xe0b063)}; M = {k: mat(k, *v, .42, 120, .2, .5, .9) for k, v in D.items()}
    box(0, 0, -.03, 1.2, .8, .01, mat('g', 0x26231f)); kinds = [('white', 'green', 'pink'), ('white',), ('yel',), ('white', 'tan'), ('green', 'white'), ('red',), ('tan',), ('pink', 'white')]
    for i in range(4):
        for j in range(3):
            x, y = -.1875 + i * .125, .125 - j * .125; box(x, y, 0, .118, .118, .006, tray, .008)
            for a, b, w, d in [(-.056, 0, .004, .118), (.056, 0, .004, .118), (0, .057, .115, .004), (0, -.057, .115, .004)]: box(x + a, y + b, .003, w, d, .016, tray, .0015)
            k = kinds[(i * 2 + j * 3) % 8]; loose = k[0] in ('red', 'tan') and len(k) == 1
            for a in range(2 if not loose else 3):
                for b in range(3 if not loose else 4):
                    c = M[k[b % len(k)]]; o = ball('r', .0182, c, (1.2, .95, .8), .12) if not loose else box(0, 0, 0, .031, .024, .02, c, .004); o.location = (x + ((a - .5) * .05 if not loose else (a - 1) * .034), y + ((b - 1) * .036 if not loose else (b - 1.5) * .027), .019); o.rotation_euler = (0, 0, R.uniform(-.2, .2))
            V = []; F = []; n = 14
            for q in range(n + 1):
                for r in range(n + 1): u, v = q / n - .5, r / n - .5; V.append((x + u * .115, y + v * .115, .028 + .006 * (1 - (2 * u) ** 4) * (1 - (2 * v) ** 4) + .0026 * noise.noise(Vector((u * 5 + i * 7, v * 9 + j * 5, 0)))))
            for q in range(n):
                for r in range(n): a = q * (n + 1) + r; F.append((a, a + n + 1, a + n + 2, a + 1))
            obj('w', V, F, wrap)
    shoot('rice')
@job
def twist():
    reset(.5, 360, .75); m = mat('d', 0x9a5418, 0xd9943e, .55, 40, .15, .4, 1); g = mat('s', 0xffffff, None, .3); L = []
    for q in (0, math.pi): L.append(tube('t', [(math.cos(i / 16 * 4 * math.pi + q) * .013, -.075 + i / 16 * .15, math.sin(i / 16 * 4 * math.pi + q) * .013) for i in range(17)], [.012] + [.0155] * 15 + [.012], m, 10))
    o = join(L); s = []; P = [v.co.copy() for v in o.data.vertices if True]
    for p in R.sample(P, 170): c = box(p.x, p.y, p.z, .0022, .0022, .0022, g, 0); c.rotation_euler = (R.random() * 3, R.random() * 3, 0); s.append(c)
    o = join([o] + s); box(0, 0, -.02, .6, .5, .02, mat('st', 0xc9ccce, None, .35))
    for j in range(2):
        for i in range(9): copy(o, (-.215 + i * .054 + (j % 2) * .0, .093 - j * .186, .02 + (i % 2) * .012), (0, R.uniform(-.4, .4), R.uniform(-.13, .13)))
    o.hide_render = True; shoot('twist')
@job
def gopchang():
    reset(.5, 360, .75); a = mat('a', 0xd8a596, 0xefd2c2, .14, 40, .4, .6, .6, .8); b = mat('b', 0xc78d7e, 0xe6beb0, .16, 50, .4, .6, .8, .8); box(0, 0, -.02, .6, .5, .02, b)
    for i in range(46):
        x, y, z = R.uniform(-.22, .22), R.uniform(-.16, .16), .012 + i * .0009; t = R.uniform(0, 6); P = []; k = R.uniform(-1.6, 1.6)
        for q in range(16): P.append((x, y, z + .006 * math.sin(q * 1.3 + i))); t += k * .45 + .5 * math.sin(q * .7 + i); x = max(-.235, min(.235, x + math.cos(t) * .026)); y = max(-.17, min(.17, y + math.sin(t) * .026))
        w = R.choice((.0095, .012, .015)); tube('g', P, [w * (1 + .18 * math.sin(q * 2.1 + i)) for q in range(16)], R.choice((a, a, b)), 10, .85, 2)
    shoot('gopchang')
@job
def greens():
    reset(.5, 360, .75); L = []; st = mat('s', 0x9fc06a, 0xd9e6b8, .4, 40, .2)
    for q in range(3):
        g = mat('g', 0x1c4a16, 0x3f7a26, .38, 30, .1, .5, 1); V = []; F = []; n = 10
        for i in range(n + 1):
            t = i / n; w = .022 * math.sin(math.pi * min(1, t * .9 + .08)) ** .7 * (1.2 - .4 * t)
            for j in range(5): u = j / 2 - 1; V.append((u * w, -.05 + t * .11, .012 * abs(u) + .012 * math.sin(t * 3 + q) + .004 * math.sin(i * 1.7 + j * 2 + q)))
        for i in range(n):
            for j in range(4): a = i * 5 + j; F.append((a, a + 1, a + 6, a + 5))
        o = obj('l', V, F, g, True, 1); L.append(join([o, tube('m', [(0, -.1, .0), (0, -.05, .004), (0, .02, .012)], [.0036, .003, .0012], st, 6)]))
    box(0, 0, -.02, .6, .5, .02, mat('st', 0x14300f))
    for i in range(330): copy(R.choice(L), (R.uniform(-.22, .22), R.uniform(-.15, .15), .004 + i * .00018), (R.uniform(-.5, .5), R.uniform(-.7, .7), R.gauss(.3 if i % 2 else 2.9, .5)), R.uniform(.8, 1.15))
    for o in L: o.hide_render = True
    shoot('greens')
# ---- seen from the front: x to the right, z up. A cell is w x .75 w metres
def front(w=1.6, amb=.35):
    s = reset(w, 360, .75, 96); s.camera.location = (0, -4, w * .375); s.camera.rotation_euler = (math.pi / 2, 0, 0); s.world.node_tree.nodes['Background'].inputs[1].default_value = amb
    for o in [o for o in s.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    return s
def lamp(x, y, z, e, col=(1, .8, .55), size=.25): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = (x, y, z); bpy.context.scene.collection.objects.link(o); return o
def pot(prof, m, x, y, z, k=1, n=28):
    V = []; F = []; c = len(prof)
    for r, h in prof:
        for i in range(n): t = i / n * 2 * math.pi; V.append((x + r * k * math.cos(t), y + r * k * math.sin(t), z + h * k))
    for j in range(c - 1):
        for i in range(n): F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    F.append(tuple(range(n))[::-1]); return obj('pot', V, F, m)
def shelf(w, rows, wall, wood, dep=.3):
    h = w * .75; box(0, dep, 0, w, .02, h, wall, 0); out = []
    for r in range(rows): z = .02 + r * h / rows; box(0, dep / 2, z - .02, w, dep, .02, wood, .002); lamp(0, -.02, z + h / rows - .05, 1.3 / rows * w, size=w * .7); out.append(z)
    return out
@job
def ceramics():
    front(1.6, .5); G = [mat('g%d' % i, a, b, r, 18, .1, .5, 0, .5) for i, (a, b, r) in enumerate([(0xe9e4d8, 0xf7f4ec, .25), (0x8fae9c, 0xb7cdbd, .2), (0x2f4a66, 0x4a6f8f, .2), (0xc9966a, 0xb37c50, .5), (0x2a2523, 0x463a34, .3), (0xd9c7a6, 0xb99f78, .4)])]
    BOWL = [(.0, 0), (.03, 0), (.032, .008), (.06, .03), (.072, .06), (.069, .06), (.055, .032), (.02, .014), (0, .012)]; VASE = [(0, 0), (.036, 0), (.058, .05), (.06, .09), (.04, .15), (.02, .18), (.019, .21), (.027, .225), (.022, .224), (.014, .205)]; CUP = [(0, 0), (.028, 0), (.034, .02), (.036, .075), (.033, .075), (.03, .02), (0, .012)]; JAR = [(0, 0), (.05, 0), (.085, .06), (.09, .11), (.062, .165), (.05, .172), (.054, .182), (.046, .182), (.04, .165)]; PL = [(0, .0), (.05, .0), (.1, .012), (.098, .015), (.05, .005), (0, .005)]
    for r, z in enumerate(shelf(1.6, 4, mat('w', 0xe6dfd0, None, .8), mat('wd', 0xb98d5c, 0xa3774a, .5, 6))):
        x = -.74
        while x < .74:
            k = R.choice([BOWL, VASE, CUP, JAR, BOWL, CUP]); w = max(p[0] for p in k); m = R.choice(G); x += w + .012; n = R.choice([1, 2, 3, 4]) if k is BOWL else 1
            for i in range(n): pot(k, m, x, .11 + R.uniform(-.02, .05), z + i * .022, 1.05)
            if R.random() < .5: pot(R.choice([VASE, JAR, CUP]), R.choice(G), x, .24, z, .9)
            x += w + .012
    shoot('ceramics', False)
@job
def glass():
    front(1.6, .7); C = [mat('c%d' % i, h, None, .03, alpha=.92) for i, h in enumerate((0x6fc3d9, 0xe6a23c, 0x7cc48a, 0xd96a7a, 0xf4f8fa, 0x5a7fd0, 0xb58be0))]; A = [(0, 0), (.04, 0), (.05, .03), (.05, .13), (.02, .18), (.018, .24), (.022, .25), (.016, .25), (.012, .19), (.043, .13), (.043, .03), (0, .01)]; B = [(0, 0), (.05, 0), (.085, .06), (.08, .12), (.05, .15), (.046, .15), (.074, .12), (.078, .06), (.045, .01), (0, .01)]; D = [(0, 0), (.03, 0), (.036, .1), (.033, .1), (.026, .008), (0, .008)]
    for r, z in enumerate(shelf(1.6, 4, mat('w', 0xf2f3f2, None, .8), mat('wd', 0xdfe5e6, None, .2))):
        x = -.72
        while x < .74: k = R.choice([A, B, D, D, A]); w = max(p[0] for p in k); x += w + .014; pot(k, R.choice(C), x, .12, z, 1); x += w + .014
    shoot('glass', False)
@job
def craft():
    front(1.6, .5); wd = mat('wd', 0xb98d5c, 0x9a6d40, .5, 6); box(0, .3, 0, 1.6, .02, 1.2, mat('w', 0xd9d2c4, 0xe6e0d2, .9, 12), 0); box(0, .1, .42, 1.6, .5, .05, wd); lamp(-.4, -.1, 1.15, 3, size=.2); lamp(.45, -.1, 1.15, 3, size=.2)
    for x in (-.74, .74): box(x, .1, 0, .06, .4, .42, wd)
    for i in range(13): x = -.68 + i * .095; box(x, .27, .74 + (i % 3) * .015, .012, .012, .2, wd); box(x, .27, .92, R.choice((.03, .05, .02)), .014, .06, mat('m', R.choice((0x8d9499, 0x3a3d40, 0xb23a2c, 0x2e5f8f)), None, .3))
    box(0, .27, 1.02, 1.36, .03, .02, wd)
    for i in range(9): c = R.choice((0xb8443a, 0x2f5f8a, 0xe0b040, 0x4b7d57, 0xe9e2d2, 0x6a4a80)); tube('sp', [(-.62 + i * .075, .24, .47), (-.62 + i * .075, .24, .57)], [.028, .028], mat('t', c, None, .8, 90), 14, 1, 0)
    for i in range(5): x = .18 + i * .11; box(x, .16, .47, .09, .2, R.uniform(.05, .16), mat('b', R.choice((0xc9a26c, 0x8a5a34, 0xd8d0bc, 0x37424a)), None, .6))
    pot([(0, 0), (.13, 0), (.13, .05), (0, .05)], mat('m', 0x7a7f83, None, .3), -.2, 0, .47); pot([(0, 0), (.05, 0), (.075, .05), (.07, .12), (.055, .14), (.05, .14), (.063, .12), (.065, .05), (0, .01)], mat('c', 0x9a7f66, 0x86694f, .35, 20), -.2, 0, .52); box(-.3, .1, .05, .5, .4, .3, mat('k', 0x5a4632, 0x6b543c, .7, 8)); box(.35, .1, .02, .4, .35, .26, mat('k', 0x8d9296, None, .5)); shoot('craft', False)
@job
def tank():
    front(1.2, .9); water = mat('w', 0x2f7f98, 0x4aa3b8, .4, 3); box(0, .55, 0, 1.2, .02, .9, water, 0); box(0, .3, 0, 1.2, .5, .02, mat('f', 0x6fb3c0, None, .4), 0); lamp(0, .1, 1.2, 14, (.75, .93, 1), 1); m = shade(mat('d', 0x9a9a86, 0xd6d6c6, .2, 40, .1, .5, .3, .4), .04, 0x34383a); b = mat('t', 0x5a5f58, None, .3); a = fish(m, b, .34, .058, .45, 1, b)
    for i in range(9): copy(a, (R.uniform(-.42, .42), R.uniform(.1, .42), .16 + (i % 5) * .13), (R.uniform(-.1, .1) + math.pi / 2, math.pi / 2 * 0 + R.uniform(-.2, .2), R.choice((-1, 1)) * math.pi / 2 * 0 + (0 if i % 2 else math.pi)), R.uniform(.75, 1.05)).rotation_euler = (math.pi / 2, (math.pi / 2 if i % 2 else -math.pi / 2) + R.uniform(-.15, .15), R.uniform(-.15, .15))
    a.hide_render = True; fl = mat('fl', 0x6b5a3c, 0x9a8458, .3, 50, 0, .5, .5); [setattr(ball('fl', .1, fl, (1.3, .8, .12), .1), 'location', (R.uniform(-.45, .45), R.uniform(.12, .4), .03 + i * .012)) for i in range(5)]; bub = mat('bb', 0xeafaff, None, .05); 
    for i in range(150): o = ball('b', R.uniform(.002, .006), bub, seg=8); o.location = (R.choice((-.4, .38)) + R.gauss(0, .025), R.uniform(.1, .3), R.uniform(.03, .86))
    shoot('tank', False)
def wide(): r = bpy.context.scene.render; r.resolution_x, r.resolution_y = 512, 384
def goods_box(x, y, z, w, h, d): o = box(x, y, z, w, d, h, mat('b', *R.choice([(0xb98a58, 0xa87a48), (0xc9a26c, 0xb58d58), (0xe6e2d6, 0xd6d0c2), (0xc23a30, 0xa82e28), (0x2c5f9a, 0x244e84), (0xe0b23a, 0xcc9c2c), (0x3f7d4c, 0x34683f)]), .6, 8)); R.random() < .7 and box(x, y - d / 2 - .002, z + h * .28, w * .66, .004, h * .42, mat('l', R.choice((0xf0ede2, 0xe8c23c, 0xc8322a, 0x2a57a0)), None, .5), 0); return o
def bulbs(*at):
    e = bpy.data.materials.new('bulb'); e.use_nodes = True; q = e.node_tree.nodes['Principled BSDF']; q.inputs['Emission Color'].default_value = (1, .78, .45, 1); q.inputs['Emission Strength'].default_value = 9
    for x, y, z in at: ball('bulb', .045, e, (1, 1, 1.25), seg=12).location = (x, y, z); box(x, y, z + .05, .012, .012, 2.6 - z, mat('wire', 0x151515, None, .7), 0); lamp(x, y - .06, z - .04, 10, (1, .77, .48), .12)
def packet(x, y, z, w, h, m, m2):
    """a filled plastic packet: fat in the middle, crimped above and below, with a band of print"""
    o = ball('pk', 1, m, (w / 2, w * .22, h / 2), .1, 14); o.location = (x, y, z + h / 2); o.rotation_euler = (R.uniform(-.1, .1), R.uniform(-.12, .12), R.uniform(-.25, .25)); o.modifiers.new('c', 'CAST').factor = .55; o.modifiers['c'].cast_type = 'CUBOID'; box(x, y - w * .2, z + h * .3, w * .6, .012, h * .3, m2, .003)
def shop_store(name, seed, cols):
    # the inside of a wholesaler of dried goods under bare bulbs: dark, narrow, every shelf crammed with packets, jars, tins and cartons, more hanging in front, sacks below
    global R
    R = random.Random(seed); front(3.2, .24); bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value = (1, .86, .7, 1); box(0, 1.0, 0, 3.4, .02, 2.5, mat('w', 0x6b5c4a, 0x574a3b, .9, 6), 0); box(0, .4, -.02, 3.4, 1.4, .02, mat('f', 0x5c5750, 0x48443f, .7, 5), 0); steel = mat('s', 0x7d7f7e, None, .5)
    P = [mat('pp%d' % i, *c, .22, 26, 0, .6) for i, c in enumerate(cols)]; W = [mat('pw%d' % i, h, None, .4) for i, h in enumerate((0xf2ecd8, 0xf0c83c, 0xc62a24, 0x2c56a0, 0x2f8048))]; jar = [(0, 0), (.05, 0), (.054, .02), (.054, .13), (.04, .15), (0, .15)]
    for x in (-1.6, -.52, .55, 1.6): box(x, .72, 0, .03, .3, 2.3, steel)
    Z = [.62, .93, 1.22, 1.50, 1.78, 2.06]
    for z in Z: box(0, .74, z - .018, 3.2, .42, .018, steel)
    for z in Z:
        x = -1.58
        while x < 1.55:
            k = R.random()
            if k < .5:
                w = R.uniform(.09, .17); m = R.choice(P); m2 = R.choice(W)
                for i in range(R.choice((2, 3, 4))): packet(x + w / 2, .66 + R.uniform(-.06, .06), z + R.choice((0, 0, .03)), w, R.uniform(.17, .25), m, m2); x += w * .82
            elif k < .72: w = R.uniform(.12, .26); n = R.choice((1, 2, 3)); [goods_box(x + w / 2, .70 + R.uniform(-.05, .05), z + i * .24 / n, w * .96, .24 / n * R.uniform(.75, .95), .24) for i in range(n)]; x += w + .008
            elif k < .9: m = R.choice(P); [(pot(jar, m, x + .055 + i * .11, .62, z, 1), pot([(0, .15), (.045, .15), (.045, .17), (0, .17)], W[2 - i % 2], x + .055 + i * .11, .62, z, 1)) for i in range(3)]; x += .34
            else: x += R.uniform(.05, .15)
    for i in range(17):   # packets on hooks before the shelves
        x = -1.5 + i * .19; [packet(x, .28, 2.02 - j * .23, .13, .2, R.choice(P), R.choice(W)) for j in range(R.choice((0, 0, 1, 2, 3)))]
    x = -1.58
    while x < 1.5:
        w = R.uniform(.34, .52); k = R.random(); y = R.uniform(.12, .4)
        if k < .45:
            m = mat('sack', *R.choice([(0xe4dcc6, 0xcabfa4), (0xd0ab74, 0xb18c58), (0xc8ced4, 0xaab6c2), (0xb8443a, 0x98362e)]), .85, 16)
            for i in range(R.choice((2, 3, 4))): o = ball('sack', w * .55, m, (1.0, .75, .36), .16); o.location = (x + w / 2 + R.uniform(-.02, .02), y, .09 + i * .155); o.rotation_euler = (0, R.uniform(-.07, .07), R.uniform(-.2, .2))
        else: [goods_box(x + w / 2 + R.uniform(-.02, .02), y, i * .19, w * .95, .185, .34) for i in range(R.choice((2, 3, 3)))]
        x += w + .01
    bulbs((-1.05, .1, 2.1), (.05, .02, 1.98), (1.12, .12, 2.12)); wide(); shoot(name, False)
@job
def store(): shop_store('store', 5, [(0xb3231c, 0x7e1712), (0xc98a2e, 0xa3661a), (0xd8c49a, 0xb89c68), (0x4a2a16, 0x6d4526), (0x5c7a30, 0x3f5a20), (0xe6dfc8, 0xc9bf9e), (0xd2562c, 0xa83c1c)])
@job
def kitchen(): shop_store('kitchen', 12, [(0xd9b070, 0xb58a4a), (0xe8dcc0, 0xcdbb92), (0x8a5a34, 0x6b4224), (0xc23a28, 0x9c281c), (0xe0c040, 0xc09c24), (0x2f3a30, 0x1c2620), (0xb9c4cc, 0x8f9ba4)])
@job
def diner():
    # the inside of a small eating place or butcher: tiles, a steel counter, a fridge full of bottles, menu strips on the wall, a stove hood
    front(3.2, .2); g = random.Random(3); box(0, 1.1, 0, 3.4, .02, 1.25, mat('t', 0xe9ece8, 0xdde2de, .2, 4), 0); box(0, 1.1, 1.25, 3.4, .02, 1.3, mat('w', 0xd9b98c, 0xc9a474, .7, 5), 0); box(0, .5, -.02, 3.4, 1.4, .02, mat('f', 0x7a736a, 0x68625a, .6, 5), 0); [lamp(x, .2, 2.32, 6, (1, .86, .66), .45) for x in (-1.1, 0, 1.1)]; grout = mat('gr', 0xb8bcb8, None, .8)
    for i in range(22): box(-1.65 + i * .15, 1.088, 0, .006, .004, 1.25, grout, 0)
    for i in range(9): box(0, 1.088, i * .15, 3.4, .004, .006, grout, 0)
    steel = mat('s', 0xaab0b3, None, .28); box(-.35, .7, 0, 1.7, .5, .86, steel); box(-.35, .68, .86, 1.8, .58, .04, steel); box(-.75, .9, 1.72, .9, .5, .3, steel, .03)
    for x, k in ((-1.0, 1.5), (-.6, 1.2), (.1, 1.0)): pot([(0, 0), (.13, 0), (.14, .16), (.15, .17), (.14, .18), (.05, .2), (0, .21)], steel, x, .7, .9, k)
    f = mat('fr', 0x2f3436, None, .3); box(1.05, .85, 0, .8, .5, 1.95, f); box(1.05, .60, .12, .7, .02, 1.6, mat('in', 0xdfe8ea, None, .5), 0); lamp(1.05, .5, 1.8, 3, (.9, .97, 1), .3); box(1.05, .59, 1.76, .72, .02, .16, mat('hd', 0xc62a2a, None, .4), 0)
    b = [(0, 0), (.032, 0), (.034, .15), (.013, .2), (.013, .24), (0, .24)]
    for r in range(5):
        box(1.05, .56, .14 + r * .31, .7, .06, .012, steel)
        for i in range(9): pot(b, mat('bt', g.choice((0x2f7a3c, 0x2f7a3c, 0x6b3a14, 0xd9d3b8, 0xb52a28)), None, .1), .75 + i * .075, .55, .152 + r * .31, 1)
    for i in range(9): x = -1.5 + i * .2; box(x, 1.075, 1.36 + (i % 2) * .02, .16, .006, .44, mat('mn', g.choice((0xf2ead2, 0xf4d23c, 0xf6f4ee)), None, .7), 0); [box(x, 1.07, 1.70 - k * .07, .05, .004, .04, mat('ik', g.choice((0x9c1f1c, 0x22222a)), None, .8), 0) for k in range(5)]
    for x in (-1.45, -1.2): box(x, .3, 0, .22, .22, .44, mat('st', 0xc3241f, None, .35), .02)
    bulbs((-.9, .3, 2.05), (.4, .3, 2.05)); wide(); shoot('diner', False)
@job
def butcher():
    # meat and chicken: white tiles, a rail with pieces on hooks, a steel cold counter with a glass front under rosy light, a chopping block
    front(3.2, .28); g = random.Random(6); box(0, 1.1, 0, 3.4, .02, 2.5, mat('t', 0xeef0ee, 0xe2e6e4, .2, 4), 0); box(0, .5, -.02, 3.4, 1.4, .02, mat('f', 0x8e8a82, 0x7a766e, .5, 5), 0); grout = mat('gr', 0xb8bcb8, None, .8)
    for i in range(17): box(-1.6 + i * .2, 1.088, 0, .006, .004, 2.5, grout, 0)
    for i in range(12): box(0, 1.088, i * .2, 3.4, .004, .006, grout, 0)
    [lamp(x, .1, 2.34, 8, (1, .9, .86), .45) for x in (-1.1, 0, 1.1)]; steel = mat('s', 0xb4babc, None, .28); red = mat('m', 0x9c2a26, 0xd99a8c, .35, 9, .15); pale = mat('p', 0xe8c4a4, 0xd9a888, .35, 12, .2); fat = mat('ft', 0xf0dccb, 0xc25a4c, .35, 7, .15)
    box(-.55, .85, 2.02, 1.9, .04, .04, steel)
    for i in range(8): x = -1.4 + i * .24; tube('hk', [(x, .83, 2.05), (x, .8, 1.9)], [.006, .006], steel, 6, 1, 0); L = g.uniform(.36, .62); tube('mt', [(x, .8, 1.92), (x + .01, .79, 1.92 - L * .3), (x, .78, 1.92 - L * .7), (x + .01, .79, 1.92 - L)], [.03, .075, .095, .035], [red, fat, pale][g.randrange(3)], 12, .7, 1)
    box(-.3, .45, 0, 2.3, .6, .42, steel); box(-.3, .46, .42, 2.3, .55, .5, mat('in', 0xf6eeee, None, .5), 0); lamp(-.3, .1, .95, 5, (1, .62, .6), .9); box(-.3, .44, .92, 2.36, .64, .05, steel)
    for i in range(10):
        x = -1.33 + i * .23; box(x, .17, .46, .2, .03, .02, mat('w', 0xf4f4f2, None, .4)); m = [red, pale, fat][g.randrange(3)]
        for k in range(5): o = ball('b', .06, m, (1, .6, .6), .3); o.location = (x + g.uniform(-.05, .05), .14, .5 + k * .06)
    f = mat('fr', 0xe9ecec, None, .3); box(1.2, .85, 0, .72, .5, 1.95, f); box(1.2, .595, .7, .62, .01, 1.15, mat('dr', 0xd2dadd, None, .3), .01); box(1.2, .595, .1, .62, .01, .5, mat('dr2', 0xd2dadd, None, .3), .01); box(.93, .57, .9, .025, .04, .5, steel)
    for i in range(3): box(-.9 + i * .5, 1.075, 2.1 + .02 * (i % 2), .34, .006, .2, mat('mn', (0xf4d23c, 0xf6f4ee, 0xc8322a)[i], None, .7), 0)
    wide(); shoot('butcher', False)
@job
def grocer():
    # vegetables by the crate and the net: stacks of plastic crates and cartons with radish, cabbage, onions, carrots, a scale on a table, a bare bulb
    front(3.2, .2); g = random.Random(9); box(0, 1.3, 0, 3.4, .02, 2.5, mat('w', 0x8f8674, 0x73695a, .8, 5), 0); box(0, .5, -.02, 3.4, 1.7, .02, mat('f', 0x77756e, 0x66645e, .7, 5), 0); [lamp(x, .0, 2.3, 5, (1, .85, .62), .3) for x in (-1, .1, 1.1)]
    V = [(mat('ca', 0x9cc06a, 0xdfe8b4, .5, 9), .1, (1, 1, .9)), (mat('ra', 0xf0f0e6, 0xcfe0b0, .4, 5), .075, (1.5, .8, .8)), (mat('on', 0xd9a45a, 0xb8782e, .4, 14), .055, (1, 1, .9)), (mat('ct', 0xe0752c, 0xc25a18, .5, 14), .045, (2.2, .8, .8)), (mat('po', 0xc9a878, 0xa98a5c, .7, 14), .055, (1.2, .9, .9)), (mat('sp', 0x2f6a2c, 0x1f4a1e, .6, 14), .07, (1.4, .9, .7)), (mat('pe', 0xc62a20, 0x9c1f16, .3, 14), .04, (2, .7, .7))]
    C = [mat('c%d' % i, h, None, .45) for i, h in enumerate((0x2c5fa8, 0x2f7d46, 0xb8322a, 0xc99a5c, 0xd9d5c8))]
    x = -1.6
    while x < 1.5:
        w = g.uniform(.42, .54); n = g.choice((2, 3, 4, 5)); y = .75; z = 0
        for k in range(n):
            c = g.choice(C); h = .26; box(x + w / 2, y, z, w * .97, .4, h, c, .01)
            for q in range(3): box(x + w / 2, y - .203, z + .05 + q * .065, w * .8, .006, .025, mat('dk', 0x1f2420, None, .8), 0)
            z += h + .008
        m, r, sc = g.choice(V)
        for i in range(16): o = ball('v', r, m, sc, .12, 14); o.location = (x + w / 2 + g.uniform(-.17, .17), y + g.uniform(-.17, .1), z + r * .6 + (i > 9) * r * 1.1); o.rotation_euler = (0, g.uniform(-.3, .3), g.uniform(-.6, .6))
        x += w + .03
    for i in range(3): o = ball('net', .22, V[2][0] if i % 2 else V[1][0], (1, .7, 1.2), .25, 26, 9); o.location = (-1.1 + i * 1.0, .32, .24)
    for i in range(7): box(-1.45 + i * .46, 1.28, 1.86, .3, .01, .3, mat('pp', (0xf4d23c, 0xf6f4ee, 0xe8e2d0)[i % 3], None, .8), 0)
    bulbs((-1.0, .3, 2.0), (.1, .25, 2.08), (1.1, .3, 1.98)); wide(); shoot('grocer', False)
@job
def piles():
    # four stacks that stand before a shop, 1.2 x .6 m each: snack boxes, egg trays, packets, cartons
    global R
    R = random.Random(21); s = front(4.8, .5); s.render.resolution_x, s.render.resolution_y = 1024, 128; s.camera.data.ortho_scale = 4.8; s.camera.location = (0, -4, .3); box(0, .3, 0, 4.9, .02, .7, mat('b', 0x2a2622, None, .9), 0); [lamp(x, -.8, 1.3, 9, (1, .88, .7), .4) for x in (-1.8, -.6, .6, 1.8)]
    x0 = -2.4; red = [mat('r%d' % i, h, None, .35) for i, h in enumerate((0xb3261e, 0xc2452a, 0x9c1f1c))]; lab = [mat('l%d' % i, h, None, .4) for i, h in enumerate((0xf3ead0, 0xf0c640, 0xf7f3e6))]
    for r in range(5):
        x = x0
        while x < x0 + 1.18: w = min(.16, x0 + 1.2 - x); box(x + w / 2, .1 + R.uniform(-.012, .012), r * .118, w * .97, .2, .115, R.choice(red), .003); box(x + w / 2, -.005, r * .118 + .03, w * .7, .004, .05, R.choice(lab), 0); box(x + w / 2, -.005, r * .118 + .088, w * .5, .004, .014, R.choice(lab), 0); x += w
    x0 = -1.2; tray = mat('tr', 0xb9a888, 0x9f8f70, .9, 30); egg = mat('eg', 0xd9a878, 0xc48f5e, .5, 9)
    for c in range(4):
        for r in range(8 if c != 2 else 6):
            box(x0 + .15 + c * .3, .15, r * .073, .29, .3, .025, tray, .004)
            for i in range(6): ball('e', .021, egg, (1, 1, 1.3), seg=10).location = (x0 + .04 + c * .3 + i * .045, .03, r * .073 + .045)
    P = [mat('pp%d' % i, *c, .22, 26, 0, .6) for i, c in enumerate([(0xd8c49a, 0xb89c68), (0xe0b23a, 0xc08a20), (0xb3231c, 0x7e1712), (0x6d7f3a, 0x4a5a24), (0xe9e2cc, 0xcfc4a2)])]
    for r in range(5):
        for i in range(9): packet(.07 + i * .132 + R.uniform(-.02, .02), .15 - r * .0 + R.uniform(-.03, .03), r * .105, .15, .2, P[(i // 2 + r) % 5], R.choice(lab + red))
    x = 1.2
    while x < 2.38:
        w = min(R.uniform(.3, .42), 2.4 - x); z = 0
        while z < .58: h = R.uniform(.16, .24); box(x + w / 2, .15 + R.uniform(-.02, .02), z, w * .98, .3, h, mat('ca', *R.choice([(0xb98a58, 0xa87a48), (0xc9a26c, 0xb58d58), (0xe2dccb, 0xcfc7b2)]), .6, 8), .004); box(x + w / 2, -.003, z + h * .3, w * .55, .004, h * .35, R.choice(red + lab), 0); z += h + .002
        x += w
    shoot('piles', False)
if __name__ == '__main__':
    for n in (only or JOB): JOB[n]()
