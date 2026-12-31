"""Pictures of goods for Gwangjang Market, rendered from shapes made here (no photo is used).

  python scripts/blender/gwangjang_pictures.py OUT_DIR [name ...]      (pip install bpy; Blender 5, Cycles on the CPU)

Each picture is one tile of the sheet that gwangjang_market.py puts together: food on boards and in trays, cloth on shelves, rails with clothes.
What the shapes follow was looked at in the picture articles named in public/markets/gwangjang-plan.js; colours and patterns are estimates.
"""
import math, os, random, sys
import bpy, bmesh
from mathutils import Matrix, Vector, noise

sin, cos, pi = math.sin, math.cos, math.pi
OUT = sys.argv[1]; ONLY = sys.argv[2:]
R = random.Random(7)
MATS = {}


def lin(h):
    if isinstance(h, str): h = int(h.lstrip('#'), 16)
    c = [(h >> s & 255) / 255 for s in (16, 8, 0)]
    return [v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in c] + [1]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.9, .95, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55


def mat(col, rough=.6, metal=0, spec=.5, col2=None, scale=20, bump=0, kind='noise', sheen=0, alpha=1, contrast=.04, trans=0):
    """A plain, mottled or patterned surface. kind: noise, flower, stripe, check, weave, saek (rainbow stripes of sleeves)"""
    key = (str(col), rough, metal, str(col2), scale, bump, kind, sheen, alpha, trans)
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; N = t.nodes.new; L = t.links.new
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Alpha'].default_value = alpha; b.inputs['Transmission Weight'].default_value = trans
    c = lin(col); c2 = lin(col2) if col2 is not None else [v * (1 - contrast * 3) for v in c[:3]] + [1]
    co = N('ShaderNodeTexCoord').outputs['Object']; ramp = N('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = c; ramp.color_ramp.elements[1].color = c2
    e = ramp.color_ramp.elements
    if kind == 'noise':
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6; L(co, n.inputs[0]); L(n.outputs[0], ramp.inputs[0]); e[0].position = .38; e[1].position = .68
    elif kind == 'flower':
        n = N('ShaderNodeTexVoronoi'); n.inputs['Scale'].default_value = scale; L(co, n.inputs[0])
        q = N('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = scale * 3; L(co, q.inputs[0]); a = N('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; L(q.outputs[0], a.inputs[0]); a.inputs[1].default_value = .5; L(n.outputs[0], a.inputs[2])
        L(a.outputs[0], ramp.inputs[0]); e[0].position = .5; e[1].position = .54; e[0].color, e[1].color = c2, c
    elif kind in ('stripe', 'check', 'weave', 'saek'):
        w = N('ShaderNodeTexWave'); w.bands_direction = 'X'; w.inputs['Scale'].default_value = scale; w.inputs['Distortion'].default_value = .3 if kind != 'weave' else 2; L(co, w.inputs[0]); v = w.outputs[0]
        if kind != 'stripe' and kind != 'saek':
            w2 = N('ShaderNodeTexWave'); w2.bands_direction = 'Z'; w2.inputs['Scale'].default_value = scale; L(co, w2.inputs[0]); a = N('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; L(w2.outputs[0], a.inputs[0]); a.inputs[1].default_value = .5; g = N('ShaderNodeMath'); g.operation = 'MULTIPLY'; g.inputs[1].default_value = .5; L(v, g.inputs[0]); L(g.outputs[0], a.inputs[2]); v = a.outputs[0]
        L(v, ramp.inputs[0]); e[0].position = .45; e[1].position = .55
        if kind == 'saek':
            s = N('ShaderNodeSeparateXYZ'); L(co, s.inputs[0]); f = N('ShaderNodeMath'); f.operation = 'MULTIPLY'; f.inputs[1].default_value = scale; L(s.outputs[0], f.inputs[0]); g = N('ShaderNodeMath'); g.operation = 'FRACT'; L(f.outputs[0], g.inputs[0]); L(g.outputs[0], ramp.inputs[0]); ramp.color_ramp.interpolation = 'CONSTANT'
            cs = [0xc8283a, 0xf0c832, 0x2a6ab0, 0xf4f0ea, 0x3a9a5a, 0xe87aa0]
            e[0].position = 0; e[0].color = lin(cs[0]); e[1].position = 1 / 6; e[1].color = lin(cs[1])
            for i in range(2, 6): e.new(i / 6).color = lin(cs[i])
    L(ramp.outputs[0], b.inputs['Base Color'])
    if bump:
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale * 2.4; n.inputs['Detail'].default_value = 8; L(co, n.inputs[0]); u = N('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .01; L(n.outputs[0], u.inputs['Height']); L(u.outputs[0], b.inputs['Normal'])
    MATS[key] = m; return m


def obj(bm, m, at=(0, 0, 0), rot=(0, 0, 0), scale=1, smooth=True):
    me = bpy.data.meshes.new('x'); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('x', me); bpy.context.collection.objects.link(o)
    o.location = at; o.rotation_euler = rot; o.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    if m: me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o


def dup(o, at, rot=(0, 0, 0), scale=1, m=None):
    q = o.copy(); q.location = at; q.rotation_euler = rot; q.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale; bpy.context.collection.objects.link(q)
    if m: q.data = o.data.copy(); q.data.materials.clear(); q.data.materials.append(m)
    return q


def ball(m, r=1, sub=3, lump=0, freq=2, squash=(1, 1, 1), seed=0, **k):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts:
        d = 1 + lump * noise.noise(v.co * freq / r + Vector((seed * 7.1, seed * 3.3, 0))); v.co = Vector((v.co.x * squash[0], v.co.y * squash[1], v.co.z * squash[2])) * d
    return obj(bm, m, **k)


def box(m, x, y, z, w, d, h, bevel=.01, rot=(0, 0, 0), seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, w / 2.1, d / 2.1, h / 2.1), segments=seg, affect='EDGES', profile=.5)
    return obj(bm, m, (x, y, z), rot)


def tube(m, pts, r, n=10, taper=None):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = n // 4; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 3; c.use_fill_caps = True
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = taper(i / (len(pts) - 1)) if taper else 1
    o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); c.materials.append(m); return o


def lathe(m, prof, n=40, **k):
    bm = bmesh.new(); rings = []
    for r, z in prof: rings.append([bm.verts.new((r * cos(i / n * 2 * pi), r * sin(i / n * 2 * pi), z)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rings[0][::-1]); return obj(bm, m, **k)


def camera(w, h, top=True, tilt=0, height=5):
    """Straight down (top) or straight at the wall from -Y; tilt leans it for food on boards"""
    d = bpy.data.cameras.new('c'); d.type = 'ORTHO'; d.ortho_scale = max(w, h); o = bpy.data.objects.new('c', d); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o
    a = tilt if top else pi / 2; o.rotation_euler = (a, 0, 0); f = Matrix.Rotation(a, 3, 'X') @ Vector((0, 0, 1)); o.location = f * height + (Vector((0, 0, h / 2)) if not top else Vector()); d.clip_end = 50


def light(at, power, size, col=(1, 1, 1), aim=(0, 0, 0)):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = power; d.size = size; d.color = col; o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()


def render(name, w, h, samples=48, exposure=0, clear=False):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.render.resolution_x = w; s.render.resolution_y = h; s.render.film_transparent = clear
    s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = exposure; s.render.image_settings.file_format = 'PNG'; s.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------- food
def food_light(k=1):
    light((-1.2, 1.5, 2.6), 42 * k, 1.2, (1, .95, .86)); light((1.8, -1.2, 2), 12 * k, 1.5, (.9, .95, 1))


def plate(r=1, m=None): return lathe(m or mat(0xf6f6f2, .2), [(.02, .02), (r * .62, .02), (r * .7, .04), (r * .95, .13), (r, .16), (r * .97, .175), (r * .9, .14), (r * .66, .06), (.02, .05)], 64)


def twist(at, ang, tone=0):
    a = [0xb8742a, 0xa9621f, 0xc58436][tone % 3]; m = mat(a, .5, col2=0x8a4c14, scale=9, bump=.25)
    for e in (0, pi):
        P = []
        for i in range(25):
            t = i / 24; w = (t - .5); q = t * pi * 5 + e; r = .10 * (1 - abs(w * 2) ** 4 * .7); x, y, z = w * 1.1, cos(q) * r, sin(q) * r; P.append((at[0] + x * cos(ang) - y * sin(ang), at[1] + x * sin(ang) + y * cos(ang), at[2] + z))
        tube(m, P, .105, 12, lambda t: 1 - abs(t * 2 - 1) ** 5 * .5)


def sugar(n, area, z):
    g = ball(mat(0xffffff, .3), .008, 1)
    for _ in range(n): dup(g, (R.uniform(-area[0], area[0]), R.uniform(-area[1], area[1]), z + R.uniform(-.05, .1)))


def donuts():
    box(mat(0xf2ead8, .8), 0, 0, -.1, 4, 4, .1)
    for j in range(5):
        for i in range(3): twist((-1.05 + i * 1.02 + (j % 2) * .1, -.95 + j * .44, .1 + .04 * (i % 2)), R.uniform(-.12, .12), i + j)
    for j in range(3): twist((-.4 + j * .5, -.6 + j * .5, .32), .5 + R.uniform(-.3, .3), j)
    food_light(); camera(2.6, 1.95, tilt=.35); render('donut', 384, 288)


def pancake(at, r=.8, seed=1):
    bm = bmesh.new(); n = 72; K = 22; rings = []
    for k in range(K + 1):
        q = k / K; rr = r * q; ring = []
        for i in range(n):
            a = i / n * 2 * pi; f = 1 + .07 * noise.noise(Vector((cos(a) * 1.6, sin(a) * 1.6, seed))); x, y = cos(a) * rr * f, sin(a) * rr * f
            z = .11 * (1 - q ** 7) + .035 * noise.noise(Vector((x * 7, y * 7, seed))) + .022 * noise.noise(Vector((x * 19, y * 19, seed))); ring.append(bm.verts.new((x, y, z if k < K else 0)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    o = obj(bm, mat(0xd0983a, .38, col2=0x7e4312, scale=3.4, bump=.35), at)
    for i in range(46):
        a, q = R.random() * 7, r * .88 * math.sqrt(R.random()); p = (at[0] + cos(a) * q, at[1] + sin(a) * q, at[2] + .115); k = R.random()
        if k < .45: tube(mat(0x5f7f2a, .45), [(p[0], p[1], p[2]), (p[0] + R.uniform(-.09, .09), p[1] + R.uniform(-.09, .09), p[2] + .012), (p[0] + R.uniform(-.15, .15), p[1] + R.uniform(-.15, .15), p[2])], .013, 4)
        elif k < .75: tube(mat(0xe8ddb8, .4), [(p[0], p[1], p[2]), (p[0] + R.uniform(-.09, .09), p[1] + R.uniform(-.09, .09), p[2] + .012), (p[0] + R.uniform(-.17, .17), p[1] + R.uniform(-.17, .17), p[2])], .012, 4)
        else: ball(mat(0xc03a1c, .4), .03, 2, .3, 2, (1, .7, .25), i, at=p)
    return o


def cakes():
    box(mat(0x3a332c, .5), 0, 0, -.1, 6, 6, .1); plate(1.12); pancake((0, 0, .08), .86, 1); pancake((.05, -.03, .2), .84, 5)
    food_light(); camera(2.5, 1.9, tilt=.5); render('cakes', 384, 288)


def griddle():
    box(mat(0x1d1a18, .28, metal=.3, bump=.1), 0, 0, -.1, 8, 8, .1)
    for i, (x, y) in enumerate([(-1.7, .55), (0, .6), (1.72, .5), (-.9, -.85), (.88, -.8), (2.6, -.9), (-2.6, -.9)]): pancake((x, y, .0), .78, i + 2)
    food_light(1.2); light((0, 0, 4), 60, 3); camera(5, 2.5); render('griddle', 384, 192)


def beef():
    box(mat(0x7a5636, .6, col2=0x5a3c22, scale=3), 0, 0, -.1, 6, 6, .1); plate(1.12)
    pr = mat(0xd9dcb0, .35)
    for i in range(70):
        a, q = R.random() * 7, R.random() * .8; x, y = cos(a) * q, sin(a) * q; b = R.random() * 7; box(pr, x, y, .1 + R.random() * .05, .34, .032, .032, .008, (0, R.uniform(-.2, .2), b))
    ms = [mat(c, .28, col2=d, scale=8) for c, d in ((0x9c1a1a, 0x6a0c10), (0xb42822, 0x7c1214), (0x86141a, 0x5a090c), (0xc03c30, 0x8a1a1a))]
    for i in range(420):
        a, q = R.random() * 7, .66 * math.sqrt(R.random()); z = .16 + .42 * (1 - (q / .68) ** 2) * R.uniform(.75, 1.02); x, y = cos(a) * q, sin(a) * q; b, l = R.random() * 7, R.uniform(.1, .17); e = R.uniform(-.06, .06)
        tube(R.choice(ms), [(x - cos(b) * l, y - sin(b) * l, z - .02), (x + e, y - e, z + .03), (x + cos(b) * l, y + sin(b) * l, z - .02)], .024, 6)
    ball(mat(0xf3a012, .12), .17, 4, squash=(1, 1, .72), at=(0, 0, .66)); s = mat(0xf2e6c4, .4)
    for i in range(110): a, q = R.random() * 7, .6 * math.sqrt(R.random()); ball(s, .014, 1, squash=(1.6, 1, .6), at=(cos(a) * q, sin(a) * q, .6 - .42 * (q / .66) ** 2 + .02), rot=(0, 0, a * 3))
    for i in range(9): a = .8 + i * .1; tube(mat(0x4f8a2c, .4), [(.0 + cos(a) * .3, sin(a) * .3, .56), (cos(a) * .45, sin(a) * .45, .53)], .02, 6)
    food_light(); camera(2.5, 1.9, tilt=.55); render('beef', 384, 288)


def roll(at, rot, r=.13, l=.62):
    o = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = rot; kids = []
    kids.append(lathe(mat(0x16210f, .3, col2=0x26361a, scale=20), [(r * .96, 0), (r, .01), (r, l), (r * .96, l)], 24)); kids.append(lathe(mat(0xf6f1e4, .5, bump=.9, scale=30), [(.001, l - .004), (r * .95, l - .004), (r * .95, l + .006), (.001, l + .012)], 24))
    for a, c in ((0, 0xe8a51a), (2.1, 0xe06a24), (4.2, 0x4f8a30)): kids.append(lathe(mat(c, .4), [(.001, l), (r * .3, l), (r * .3, l + .02), (.001, l + .022)], 12, at=(cos(a) * r * .38, sin(a) * r * .38, 0)))
    for k in kids: k.parent = o


def gimbap():
    box(mat(0xc9ccd0, .3, metal=.8), 0, 0, -.1, 6, 6, .1)
    for j in range(5):
        for i in range(9 - j % 2): roll((-1.2 + i * .3 + (j % 2) * .15, -.1 + j * .2, .14 + j * .27), (pi / 2, 0, 0), .145, .7)
    s = mat(0xf4ead0, .4)
    for i in range(260): ball(s, .012, 1, squash=(1.7, 1, .6), at=(R.uniform(-1.4, 1.4), -.1 + (j := R.randrange(5)) * .2 - R.random() * .55, .29 + j * .27))
    food_light(1.1); camera(2.5, 1.9, tilt=1.15); bpy.context.scene.camera.location.z += .42; render('gimbap', 384, 288)


def noodles():
    box(mat(0xb98a55, .6, col2=0x8a6038, scale=3), 0, 0, -.1, 6, 6, .1); lathe(mat(0xf4f3ee, .2), [(.4, 0), (.8, .12), (1.05, .5), (1.1, .56), (1.05, .57), (.96, .46), (.001, .4)], 64)
    lathe(mat(0xe2d2a0, .12, col2=0xcdb87c, scale=4), [(.001, .43), (.98, .43), (.98, .44), (.001, .44)], 64); n = mat(0xf5ecd0, .35)
    for i in range(95):
        a, q = R.random() * 7, .55 * math.sqrt(R.random()); P = [(cos(a) * q, sin(a) * q, .46)]; b = R.random() * 7
        for k in range(5): b += R.uniform(-1, 1); X, Y = P[-1][0] + cos(b) * .2, P[-1][1] + sin(b) * .2; f = min(1, .66 / max(.01, math.hypot(X, Y))); P.append((X * f, Y * f, .45 + R.random() * .08))
        tube(n, P, .032, 6)
    for i in range(16): a, q = R.random() * 7, .45 * math.sqrt(R.random()); tube(mat(0x7ba23c, .35), [(cos(a) * q, sin(a) * q, .55), (cos(a) * q + R.uniform(-.2, .2), sin(a) * q + R.uniform(-.2, .2), .57)], .045, 8)
    for i in range(28): a, q = R.random() * 7, .3 * math.sqrt(R.random()); box(mat(0x18200f, .5), cos(a) * q, sin(a) * q, .6, .2, .03, .004, 0, (0, 0, a * 2))
    food_light(); camera(2.5, 1.9, tilt=.5); render('noodle', 384, 288)


def strands(at, w, d, ms, n, r=.03, l=.14, up=.12):
    for i in range(n):
        x, y = R.uniform(-w, w), R.uniform(-d, d); z = up * (1 - (x / w) ** 2 * .6 - (y / d) ** 2 * .4) * R.uniform(.7, 1.1); b = R.random() * 7; q = l * R.uniform(.6, 1.3)
        tube(R.choice(ms), [(at[0] + x - cos(b) * q, at[1] + y - sin(b) * q, at[2] + z - .02), (at[0] + x + R.uniform(-.05, .05), at[1] + y + R.uniform(-.05, .05), at[2] + z + .02), (at[0] + x + cos(b) * q, at[1] + y + sin(b) * q, at[2] + z - .02)], r * R.uniform(.6, 1.3), 6)


def lumps(at, w, d, ms, n, r, sq=(1, 1, .6), up=.12, lump=.35):
    base = [ball(m, r, 2, lump, 1.6, sq, i, at=(0, 0, -9)) for i, m in enumerate(ms)]
    for i in range(n):
        x, y = R.uniform(-w, w), R.uniform(-d, d); z = up * (1 - (x / w) ** 2 * .6 - (y / d) ** 2 * .4) * R.uniform(.75, 1.1); dup(R.choice(base), (at[0] + x, at[1] + y, at[2] + z), (R.random() * 6, R.random() * 6, R.random() * 6), R.uniform(.7, 1.25))


def tray(x, y, w, d, m=None):
    m = m or mat(0xb9bdc0, .3, metal=.9)
    for a, b, c, e in ((x, y - d / 2, w, .05), (x, y + d / 2, w, .05), (x - w / 2, y, .05, d), (x + w / 2, y, .05, d)): box(m, a, b, .12, c, e, .24, .015)
    box(m, x, y, 0, w, d, .02)


def side_dishes():
    """trays of side dishes and salted fish, seen from above"""
    box(mat(0x8f9498, .3, metal=.9), 0, 0, -.1, 9, 6, .1); red = [mat(c, .3, col2=0x7a1208, scale=8) for c in (0xc23a14, 0xa82410, 0xd85420)]; green = [mat(c, .35, col2=0x1e3410, scale=8) for c in (0x3f6424, 0x587a2c, 0x2f4a1c)]; brown = [mat(c, .3, col2=0x2a1408, scale=8) for c in (0x6a3a18, 0x8a5424, 0x4a260f)]; pale = [mat(c, .35, col2=0xb89a60, scale=8) for c in (0xeadfb8, 0xd8c890, 0xf0ead4)]
    jobs = [lambda c: strands(c, .5, .4, red + pale[:1], 170, .045, .13), lambda c: lumps(c, .5, .4, red, 150, .11), lambda c: strands(c, .5, .4, green, 200, .03, .16), lambda c: lumps(c, .5, .4, brown, 190, .085, (1.3, 1, .5)),
            lambda c: strands(c, .5, .4, red, 170, .035, .1), lambda c: strands(c, .5, .4, pale, 190, .03, .14), lambda c: lumps(c, .5, .4, [mat(0xb8421c, .25, col2=0x7a1c08, scale=6), mat(0xe0b088, .25)], 160, .09, (1.6, .8, .5)), lambda c: lumps(c, .5, .4, green, 120, .13, (1.4, 1, .14))]
    for i, j in enumerate(jobs): c = (-1.8 + i % 4 * 1.2, .52 - i // 4 * 1.04, .04); tray(c[0], c[1], 1.14, .98); j(c)
    food_light(1.6); light((0, 0, 5), 90, 4); camera(4.8, 2.08); render('banchan', 512, 222)


def nuts():
    """open sacks and boxes of nuts, dried fruit and small fish"""
    box(mat(0xa88450, .8), 0, 0, -.1, 9, 6, .1); K = [([0xc08a48, 0xa8702e], .075, (1.5, 1, .8)), ([0x7a4a26, 0x5c3216], .08, (1.5, 1, .7)), ([0xe2cfa0, 0xcfae74], .06, (1.6, .8, .6)), ([0x54221a, 0x7a3020], .1, (1.2, 1, .8)), ([0xc9ced2, 0x8f989e], .055, (3, .6, .4)), ([0xd86a1c, 0xb84a10], .11, (1.2, 1, .5)), ([0x9ab04a, 0x6e8a30], .06, (1.5, 1, .7)), ([0xf0e6cc, 0xd9c49a], .09, (1.3, 1, .4))]
    for i, (c, r, sq) in enumerate(K):
        p = (-1.8 + i % 4 * 1.2, .52 - i // 4 * 1.04, .06); tray(p[0], p[1], 1.14, .98, mat(0xe9e4d6, .7) if i % 2 else mat(0xb08a56, .85)); lumps(p, .5, .42, [mat(q, .45, col2=c[1], scale=9) for q in c], int(5.4 / (r * r) ** .9 * .35), r, sq, .2)
    food_light(1.6); light((0, 0, 5), 90, 4); camera(4.8, 2.08); render('nuts', 512, 222)


def snacks():
    """clear bags full of sweets and puffed snacks, piled up"""
    box(mat(0x6a4a2a, .9), 0, 0, -.2, 9, 6, .1); film = mat(0xffffff, .08, alpha=.16, spec=1)
    sets = [[0xe8c890, 0xc99a52], [0xf2e9d6, 0xe7c8b8], [0xe45a7a, 0xf4f0e8, 0x5ab0d8], [0xd8843a, 0xb8601c], [0x7a4a2a, 0xa8703a], [0xf0d65a, 0xe8a82a], [0x9ac25a, 0xf4f0e0, 0xe87a9a], [0xd8b070, 0xefdcae]]
    for i in range(58):
        x, y = -2.4 + (i % 9) * .6 + R.uniform(-.12, .12), -1.3 + (i // 9) * .46 + R.uniform(-.1, .1); z = .1 + (i % 4) * .09; a = R.uniform(-.7, .7); s = sets[i % 8]; r = R.choice([.05, .07, .09])
        for _ in range(int(.45 / r / r * .55)): u, v = R.uniform(-.27, .27), R.uniform(-.2, .2); ball(mat(R.choice(s), .5), r, 1, .2, 2, (1, 1, .8), at=(x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a), z + R.uniform(0, .18) * (1 - (u / .34) ** 2)))
        ball(film, .4, 4, .12, 3, (1, .74, .42), i, at=(x, y, z + .08), rot=(0, 0, a)); box(mat(R.choice([0xd8242a, 0xf2c81e, 0x2a7a3a, 0x2456a8, 0xffffff]), .4), x + .02, y, z + .25, .24, .13, .004, 0, (0, 0, a))
    food_light(1.6); light((0, 0, 5), 90, 4); camera(4.8, 2.4); render('snacks', 512, 256)


def fruit():
    box(mat(0x4a6a34, .8), 0, 0, -.1, 9, 6, .1)
    K = [(0xe8821a, 0xd06a0c, .17), (0xc4241e, 0x8f1410, .2), (0xd8b84a, 0xb89430, .21), (0x5a2a5a, 0x2e1430, .09), (0xe8941e, 0xc8701a, .2), (0x8ab43a, 0x5e8a20, .1)]
    for i, (a, b, r) in enumerate(K):
        X, Y = -1.6 + i % 3 * 1.6, .52 - i // 3 * 1.04; tray(X, Y, 1.55, .98, mat([0x2a6a3a, 0xd8d2c4, 0xb8562a][i % 3], .6)); m = [mat(a, .3, col2=b, scale=3, bump=.05), mat(b, .3, col2=a, scale=3)]; base = [ball(q, r, 3, .05, 1, (1, 1, .9), at=(0, 0, -9)) for q in m]
        for lay in range(2):
            nx, ny = int(1.35 / r / 2), int(.85 / r / 2)
            for u in range(nx - lay):
                for v in range(ny - lay): dup(R.choice(base[:1] * 4 + base[1:]), (X + (u - (nx - lay - 1) / 2) * r * 2.02 + R.uniform(-.02, .02), Y + (v - (ny - lay - 1) / 2) * r * 2.02, r + lay * r * 1.35), (R.random(), R.random(), R.random() * 6))
    food_light(1.6); light((0, 0, 5), 90, 4); camera(4.8, 2.08); render('fruit', 512, 222)


# ---------------------------------------------------------------- cloth
SILK = [0xb03a5a, 0x2f7a6a, 0xd8a838, 0x4a3f92, 0xe6dcea, 0xa8242c, 0x3f86a8, 0xe49ab0, 0x7f9a3a, 0xefe6d4, 0x23365e, 0x6a2a54, 0xd8743a, 0xc9d8dc, 0x8a6fb0, 0x1f5a44]
DULL = [0x8a4436, 0x34466a, 0xc2b28e, 0x58604a, 0x7a4654, 0xd4ccbe, 0x3c3c42, 0xa67c44, 0x62788e, 0x6a5040, 0x98a09c, 0x463850, 0xe6e2d8, 0x20242c, 0xb8958a, 0x5a6f5c]


def wall_light(k=1):
    light((-1.5, -4, 3.6), 130 * k, 2, (1, .97, .92), (0, 0, 1)); light((2.5, -4, 2), 55 * k, 2, (.93, .97, 1), (0, 0, 1))


def cloth_mat(c, i, silk):
    k = R.choice(['noise', 'noise', 'flower', 'flower', 'stripe'] if silk else ['noise', 'noise', 'noise', 'check', 'stripe', 'flower', 'weave']); c2 = [min(255, int((c >> s & 255) * 1.25 + 18)) for s in (16, 8, 0)]; c2 = c2[0] << 16 | c2[1] << 8 | c2[2]
    return mat(c, .32 if silk else .85, col2=c2 if k != 'noise' else None, scale=R.choice([9, 14, 22]), kind=k, sheen=.4 if silk else .1, contrast=.05)


def fold(x, z, w, h, d, m, y=0):
    """one folded length of cloth: a soft slab with the round fold to the front and its layers showing"""
    n = max(2, min(5, int(h / .022))); t = h / n
    for i in range(n): box(m, x + R.uniform(-.004, .004), y + R.uniform(-.008, .008), z + t * (i + .5), w * R.uniform(.97, 1), d, t * .98, t * .48, seg=3)


def silks():
    """lengths of silk folded on narrow shelves up to the ceiling, 2.4 x 1.8 m"""
    box(mat(0xe8e2d8, .6), 0, .3, .9, 2.6, .05, 2); wood = mat(0xd9d2c6, .5)
    for s in range(6):
        z = s * .3; box(wood, 0, .05, z + .012, 2.6, .5, .024, .004); x = -1.2
        while x < 1.16:
            w = R.uniform(.17, .23); top = R.uniform(.17, .262); q = z + .024
            while q < z + top: h = R.uniform(.03, .06); fold(x + w / 2, q, w - .008, h, .42, cloth_mat(R.choice(SILK), s, True)); q += h
            x += w + .004
    wall_light(); camera(2.4, 1.8, top=False); render('silks', 512, 384)


def rolls():
    """rolls of cloth standing close together, 2.4 x 1.8 m, their ends at the top"""
    box(mat(0x3a3028, .9), 0, .5, .9, 2.8, .05, 2.4)
    for row in range(2):
        x = -1.25
        while x < 1.25:
            r = R.uniform(.045, .075); h = R.uniform(1.2, 1.5) + (1 - row) * .26; m = cloth_mat(R.choice(DULL + SILK[:4]), 0, False); y = .3 - row * .24 + R.uniform(-.03, .03); lean = R.uniform(-.03, .03)
            bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=28, radius1=r, radius2=r, depth=h)
            obj(bm, m, (x + r, y, h / 2), (R.uniform(0, .05), lean, 0)); lathe(mat(0xb8976a, .9), [(.022, 0), (.022, h + .05), (.016, h + .05), (.016, h)], 14, at=(x + r, y - .01, 0), rot=(0, lean, 0))
            e = box(m, x + r * 1.55, y - r * .8, h * .5, r * .9, .008, h * .985, .003); e.rotation_euler = (0, 0, -.5); box(mat(0xfaf8f0, .8), x + r, y - r - .004, h * R.uniform(.55, .85), .05, .002, .07, 0); x += r * 2 + .004
    wall_light(); camera(2.4, 1.8, top=False); render('rolls', 512, 384)


def garment(kind, m, at, yaw=0, s=1, trim=None, hang=True):
    """Clothes on a hanger: front and back sheet with folds. kind: shirt, coat, dress, jeogori (short hanbok jacket with wide curved sleeves), chima (full pleated skirt)"""
    H = {'shirt': .66, 'coat': 1.0, 'dress': .98, 'jeogori': .4, 'chima': .95, 'vest': .5, 'trousers': .95}[kind]; seed = R.random() * 50; bm = bmesh.new(); nu, nv = 40, 26
    def half(v):  # half the width of the body at height v (0 top, 1 hem)
        if kind == 'chima': return .12 + .34 * v ** .8
        if kind == 'dress': return (.2 - .05 * sin(min(v / .4, 1) * pi) if v < .4 else .17 + .16 * (v - .4) / .6)
        if kind == 'trousers': return .17 + .03 * v
        if kind == 'jeogori': return .19 + .05 * v
        return .22 + .03 * v + (.02 if kind == 'coat' else 0)
    for side in (-1, 1):
        g = []
        for j in range(nv + 1):
            v = j / nv; row = []
            for i in range(nu + 1):
                u = i / nu * 2 - 1; x = u * half(v); z = -v * H - (abs(u) ** 1.6 * .075 if kind not in ('chima', 'trousers') else 0) * (1 - v * .7)
                f = (1 - u * u) ** .5 * (.045 + .06 * v * (2.2 if kind == 'chima' else 1)); w = (.012 + .02 * v) * sin(u * (22 if kind == 'chima' else 9) + seed + 2 * noise.noise(Vector((u * 2, v * 2, seed)))) * v ** .5 + .012 * noise.noise(Vector((u * 5, v * 5, seed)))
                row.append(bm.verts.new((x, side * (f + w * (1 - u ** 6)), z)))
            g.append(row)
        for a, b in zip(g, g[1:]):
            for i in range(nu): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]) if side < 0 else (a[i], b[i], b[i + 1], a[i + 1]))
        if kind not in ('chima', 'trousers', 'vest'):  # sleeves
            L, wide = {'jeogori': (.44, .13), 'coat': (.62, .085), 'shirt': (.5 if seed % 1 < .5 else .24, .085), 'dress': (.3, .08)}[kind]
            for e in (-1, 1):
                ang = .5 if kind == 'jeogori' else 1.18; g = []
                for j in range(13):
                    t = j / 12; row = []; hw = wide * (1 + (.35 * sin(t * pi) if kind == 'jeogori' else -.25 * t))
                    for i in range(9): q = i / 8 * 2 - 1; cx, cz = .19 + cos(ang) * L * t, -.055 - sin(ang) * L * t; f = (1 - q * q) ** .5 * .035 + .008 * noise.noise(Vector((q * 3, t * 7, seed + e))); row.append(bm.verts.new((e * (cx + sin(ang) * q * hw), side * f, cz + cos(ang) * q * hw - (.03 * t if q < 0 else 0))))
                    g.append(row)
                for a, b in zip(g, g[1:]):
                    for i in range(8): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]) if e * side > 0 else (a[i], b[i], b[i + 1], a[i + 1]))
    M = Matrix.Translation(at) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Scale(s, 4); o = obj(bm, m); o.matrix_world = M; parts = [o]
    if kind == 'jeogori' or kind == 'coat' or (kind == 'shirt' and R.random() < .5):
        t = trim or mat(0xf6f4ee, .7); parts.append(tube(t, [(-.06, -.052, .0), (-.02, -.064, -.07), (.03, -.075, -.16)] if kind == 'jeogori' else [(-.055, -.055, 0), (-.01, -.075, -.08), (0, -.075, -.12)], .013, 6)); parts.append(tube(t, [(.06, -.052, 0), (.02, -.06, -.06), (-.01, -.07, -.1)], .013, 6))
        if kind == 'jeogori': rb = trim or mat(R.choice(SILK), .4); parts.append(tube(rb, [(.02, -.09, -.17), (.05, -.1, -.3), (.04, -.1, -.52)], .014, 6)); parts.append(tube(rb, [(.02, -.09, -.17), (-.01, -.1, -.28), (.0, -.1, -.44)], .014, 6)); parts.append(ball(rb, .024, 2, at=(.02, -.09, -.17)))
    if hang:
        k = mat(0xf0f0ee, .4) if R.random() < .6 else mat(0x9a6a3a, .5); parts.append(tube(k, [(-.17, 0, -.05), (0, 0, .02), (.17, 0, -.05)], .008, 6)); parts.append(tube(mat(0xb8bcc0, .3, metal=1), [(0, 0, .01), (0, 0, .07), (.02, 0, .1), (0, 0, .125), (-.02, 0, .11)], .003, 6))
    for q in parts[1:]: q.matrix_world = M @ q.matrix_basis
    return o


def rail():
    """one rail of second-hand clothes seen from the front, 2.4 x 1.2 m"""
    box(mat(0x1c1917, .9), 0, .7, .6, 3, .05, 1.8); tube(mat(0xaab0b4, .25, metal=1), [(-1.4, 0, 1.12), (0, 0, 1.12), (1.4, 0, 1.12)], .013, 8); x = -1.24
    while x < 1.26:
        k = R.choice(['shirt', 'shirt', 'shirt', 'coat', 'dress']); garment(k, cloth_mat(R.choice(DULL), 0, False), (x, 0, 1.02), R.uniform(1.15, 1.5), R.uniform(.92, 1.08)); x += R.uniform(.035, .06)
    wall_light(1.1); camera(2.4, 1.2, top=False); render('rail', 512, 256)


def shirts():
    """second-hand clothes hung flat on the wall in two rows, 2.4 x 1.5 m"""
    box(mat(0x2a2522, .9), 0, .3, .75, 3, .05, 2)
    for row in range(2):
        for i in range(6): garment(R.choice(['shirt', 'dress', 'shirt', 'coat']) if not row else 'shirt', cloth_mat(R.choice(DULL + SILK[2:9]), 0, False), (-1.06 + i * .425 + R.uniform(-.02, .02), .1 * row, .92 + row * .55), R.uniform(-.2, .2), .86)
    wall_light(); camera(2.4, 1.5, top=False); render('shirts', 512, 320)


def gowns():
    """rows of hanbok jackets above, children's suits below, 2.4 x 1.8 m"""
    box(mat(0xe9e6e2, .6), 0, .4, .9, 3, .05, 2.4)
    for z in (1.66, 1.02): tube(mat(0xc8ccd0, .2, metal=1), [(-1.4, 0, z + .12), (0, 0, z + .12), (1.4, 0, z + .12)], .012, 8)
    for i in range(8): c = R.choice(SILK); garment('jeogori', cloth_mat(c, 0, True), (-1.1 + i * .31, .02 * (i % 2), 1.66), R.uniform(-.35, .35), .95)
    for i in range(10): x = -1.12 + i * .25; a = R.uniform(-.5, .5); garment('chima', cloth_mat(R.choice(SILK), 0, True), (x, .05, .86), a, .62, hang=False); garment('jeogori', cloth_mat(R.choice(SILK), 0, True) if i % 3 else mat(0xffffff, .4, scale=2.4, kind='saek'), (x, 0, 1.02), a, .68)
    wall_light(.62); camera(2.4, 1.8, top=False); render('gowns', 512, 384)


def quilts():
    """quilts and pillows, folded, some in clear bags, 2.4 x 1.8 m"""
    box(mat(0xd8d2c8, .7), 0, .5, .9, 3, .05, 2.4); C = [0xefe8e0, 0xc87a86, 0x8aa0bc, 0xf3efe6, 0xa88ac0, 0xdcc08a, 0x7aa898, 0xe6c6c0, 0x4a5a7a, 0xb85a4a, 0xf6f3ee]
    for col in range(4):
        z = 0
        while z < 1.62:
            h = R.uniform(.15, .24); c = R.choice(C); m = mat(c, .7, col2=R.choice(C), scale=R.choice([5, 8]), kind=R.choice(['noise', 'flower', 'flower', 'noise']), contrast=.04); w = .57; x = -.9 + col * .6
            for i in range(3):
                bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, .5, h / 3), verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=h / 6.2, segments=4, affect='EDGES'); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .2], cuts=22, use_grid_fill=True)
                for v in bm.verts: v.co += v.normal * (.003 * sin(v.co.x * 44) + .008 * noise.noise(v.co * 5 + Vector((z * 9, col, i)))) if abs(v.co.x) < w * .46 else Vector()
                obj(bm, m, (x + R.uniform(-.01, .01), 0, z + h / 3 * (i + .5)))
            if R.random() < .4: bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w * 1.02, .54, h * 1.03), verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.05, segments=4, affect='EDGES'); obj(bm, mat(0xffffff, .06, alpha=.13, spec=1), (x, 0, z + h / 2))
            z += h
    wall_light(); camera(2.4, 1.8, top=False); render('quilts', 512, 384)


def drapes():
    """samples of curtains hung side by side, 2.4 x 1.8 m"""
    x = -1.3; i = 0
    while x < 1.3:
        w = R.uniform(.26, .42); c = [0xcfc3ab, 0x7f8c80, 0xeae5da, 0xa67c6c, 0x54647e, 0xdad0b2, 0x9a8aa0, 0xf2efe8, 0x3a4a44][i % 9]; k = R.choice(['noise', 'flower', 'stripe', 'noise']); bm = bmesh.new(); g = []; n = 60; s = R.random() * 9
        for j in range(20):
            v = j / 19; g.append([bm.verts.new((x + u / n * w, -.05 * sin(u / n * 2 * pi * round(w / .07)) * (.55 + .45 * v) - .01 * noise.noise(Vector((u * .1, v * 3, s))), 1.84 - v * 1.9)) for u in range(n + 1)])
        for a, b in zip(g, g[1:]):
            for u in range(n): bm.faces.new((a[u], b[u], b[u + 1], a[u + 1]))
        obj(bm, mat(c, .8, col2=min(0xffffff, c + 0x0c0c0c) if k != 'noise' else None, scale=R.choice([8, 14]), kind=k, contrast=.04)); x += w; i += 1
    box(mat(0x4a4038, .9), 0, .3, .9, 3, .05, 2.4); wall_light(); camera(2.4, 1.8, top=False); render('drapes', 512, 384)


def buttons():
    """tubes and cards of buttons, lace on reels, 2.4 x 1.8 m"""
    box(mat(0xefeae0, .7), 0, .3, .9, 3, .05, 2.4)
    for r in range(9):
        z = r * .2; box(mat(0xd8cfc0, .6), 0, .1, z, 2.6, .3, .014, .002); i = 0; x = -1.2
        while x < 1.2:
            c = R.choice(SILK + DULL)
            if r % 3 == 1: o = lathe(mat(c, .6, kind='weave', scale=60), [(.02, 0), (.07, 0), (.075, .015), (.075, .05), (.07, .065), (.02, .065)], 24, at=(x + .08, .03, z + .09), rot=(pi / 2, 0, 0)); lathe(mat(0xf6f3ea, .5), [(.0, .066), (.026, .066), (.026, .07), (.0, .07)], 16, at=(x + .08, .03, z + .09), rot=(pi / 2, 0, 0)); x += .158
            else: box(mat(0xf8f6ee, .5), x + .055, 0, z + .09, .1, .1, .15, .004); [lathe(mat(c, .25, spec=.8), [(.0, .0), (.013, 0), (.015, .003), (.013, .006), (0, .005)], 12, at=(x + .03 + (k % 3) * .026, -.052, z + .045 + (k // 3) * .03), rot=(pi / 2, 0, 0)) for k in range(12)]; x += .112
    wall_light(); camera(2.4, 1.8, top=False); render('buttons', 384, 288)


def fish(at, l, ms, fat=1, bend=0):
    """one dried fish that hangs by its head: body, fins, tail"""
    x, y, z = at; m = R.choice(ms); e = R.uniform(-.012, .012) + bend; tube(m, [(x, y, z), (x + e * .4, y, z - l * .25), (x + e, y, z - l * .6), (x + e * .6, y, z - l * .9)], .027 * fat, 10, lambda t: .55 + 1.1 * sin(min(1, t * 1.25 + .12) * pi) ** .8 * (1 - t * .35))
    for a in (-1, 1): box(m, x + e * .6 + a * .012, y, z - l * .95, .012, .006, l * .16, 0, (0, a * -.35, 0))
    ball(mat(0x241c14, .3), .006, 1, at=(x + .012, y - .024 * fat, z - .035))


def seafood():
    """the wall of a dried fish shop: strings of dried croaker and pollack on a rail, under them bags of small fish and squid, bundles of laver, gift boxes; 3.04 x 1.9 m"""
    box(mat(0xcfc6b4, .85), 0, .5, .95, 3.4, .05, 2.4); rail_ = mat(0xaab0b4, .25, metal=1)
    for z in (1.84, ): tube(rail_, [(-1.7, 0, z), (0, 0, z), (1.7, 0, z)], .012, 8)
    gold = [mat(c, .38, col2=d, scale=14, spec=.6) for c, d in ((0xc9a45a, 0x8f6a34), (0xb98f4a, 0xdcc48a), (0xd6b878, 0xa07a42))]; pale = [mat(c, .7, col2=d, scale=12) for c, d in ((0xd9c08a, 0x9a7a48), (0xc7a86c, 0xe6d5a8))]; straw = [mat(c, .8) for c in (0xd9b44a, 0x5fa04a, 0xe0c46a)]; x = -1.42
    for n in range(12):
        if n % 3 < 2:  # twenty croakers plaited on one straw rope, two and two
            tube(straw[n % 3], [(x, .01, 1.84), (x + .01, .01, 1.45), (x, .01, .98)], .011, 6)
            for i in range(9):
                z = 1.76 - i * .082; box(straw[n % 3], x, -.02, z, .07, .03, .012, .003)
                for a in (-1, 1): fish((x + a * .03, -.03 - i * .002, z), .19, gold, .95, a * .05)
            x += .235
        else:  # ten pollacks tied at the mouth
            tube(straw[2], [(x + .02, 0, 1.84), (x + .02, 0, 1.76), (x + .02, 0, 1.7)], .008, 6)
            for i in range(10): fish((x - .075 + i % 5 * .045, -.05 + i // 5 * .05, 1.72 - R.uniform(0, .03)), R.uniform(.5, .6), pale, .95, (i % 5 - 2) * .012)
            box(straw[1], x + .015, -.02, 1.69, .22, .1, .022, .005); x += .28
    wood = mat(0xb58a56, .7, col2=0x94693c, scale=6); film = mat(0xffffff, .08, alpha=.14, spec=1)
    for s, z in enumerate((.02, .50)):
        box(wood, 0, .1, z, 3.2, .52, .025, .003); x = -1.5; q = s
        while x < 1.46:
            k = q % 4; q += 1
            if k in (0, 2):  # clear bags of anchovies, shrimps, squid
                c = R.choice([[0xc3c8cb, 0x8f989e], [0xd8804a, 0xe8a878], [0xd9bf8c, 0xb8945a], [0xe9dcc0, 0xcdb68a]])
                for b in range(2):
                    X = x + .13 + b * .25
                    for _ in range(90): ball(mat(R.choice(c), .5), .02, 1, .2, 2, (2.4, .6, .5), at=(X + R.uniform(-.1, .1), R.uniform(-.12, -.05), z + .03 + R.uniform(0, .25)), rot=(R.random(), R.uniform(-1, 1), R.random()))
                    ball(film, .17, 3, .1, 3, (.76, .5, 1), b + q, at=(X, -.06, z + .17)); box(mat(R.choice([0xc8242a, 0x1f6a3a, 0xf2f0e6]), .5), X, -.155, z + .15, .13, .003, .08, 0); box(mat(0xd8242a, .4), X, -.05, z + .335, .1, .03, .02, .005)
                x += .52
            elif k == 1:  # bundles of a hundred sheets of laver
                for i in range(5): box(mat([0x17241c, 0x1f2a24][i % 2], .35, col2=0x2f4032, scale=30), x + .16, -.03, z + .04 + i * .056, .29, .3, .05, .006, (0, 0, R.uniform(-.05, .05))); box(mat([0xf2f0e6, 0xc8242a, 0xe0b83a][i % 3], .5), x + .16, -.184, z + .04 + i * .056, .07, .004, .05, 0)
                x += .35
            else:  # gift boxes
                c = R.choice([0x8f1f26, 0x1f3f6a, 0xd8c9a2, 0x2f5a3a])
                for i in range(3): box(mat(c, .5), x + .2, -.02, z + .065 + i * .1, .37, .3, .095, .004); box(mat(0xf0dca0, .4), x + .2, -.172, z + .065 + i * .1, .18, .003, .035, 0)
                x += .43
    wall_light(1.25); camera(3.04, 1.9, top=False); render('seafood', 640, 400)


for f in (donuts, cakes, griddle, beef, gimbap, noodles, side_dishes, nuts, snacks, fruit, silks, rolls, rail, shirts, gowns, quilts, drapes, buttons, seafood):
    if ONLY and f.__name__ not in ONLY: continue
    R.seed(f.__name__); reset(); f(); print('DONE', f.__name__, flush=True)
