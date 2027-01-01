#!/usr/bin/env python3
"""Cooked food of the markets as pictures with relief: every piece is modelled here from code, lit and rendered in Blender (Cycles) from straight above.

  pip install bpy pillow numpy
  python3 scripts/markets/cooked-food.py render OUT [name ...]     one PNG and one height grid for each piece (some seconds each)
  python3 scripts/markets/cooked-food.py pack OUT                  the sheets and their tables in public/markets/sheets/ (read by kit/sheets.js)

No photograph and no foreign model is used. What the food looks like was judged by eye; sizes are of ordinary market trays (estimates).
"""
import json, math, os, random, sys
import numpy as np

W, H, GX, GY = 256, 192, 17, 13            # dots of a cell, points of its height grid
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
# name: width and depth in metres, round (a disc: pan, pot, plate), what it stands on: steel, dark (griddle), paper, wood, none
FOODS = {}
def food(name, w=.40, round=False, base='steel'):
    def keep(f): FOODS[name] = dict(w=w, d=w * .75, round=round, base=base, make=f); return f
    return keep

if len(sys.argv) > 1 and sys.argv[1] == 'render':
    import bpy, bmesh
    from mathutils import Vector, Euler, noise

R = random.Random(1)
def u(a, b): return R.uniform(a, b)

# ---- materials
def lin(h): return tuple(((v / 255) / 12.92 if v / 255 <= .04045 else ((v / 255 + .055) / 1.055) ** 2.4) for v in (h >> 16 & 255, h >> 8 & 255, h & 255)) + (1,)
MATS = {}
def mat(key, colours, scale=30, rough=.5, coat=0., sss=.0, bump=.3, bscale=None, metal=0., spots=None, trans=0.):
    """colours: [(place 0 to 1, hex)] along a noise. spots: (hex, share, scale) dark or light specks over it"""
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new(key); m.use_nodes = True; t = m.node_tree; n = t.nodes; b = n['Principled BSDF']
    co = n.new('ShaderNodeTexCoord'); ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = scale; ns.inputs['Detail'].default_value = 6; ns.inputs['Roughness'].default_value = .62
    info = n.new('ShaderNodeObjectInfo'); add = n.new('ShaderNodeVectorMath'); add.operation = 'ADD'; mul = n.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 37
    t.links.new(info.outputs['Random'], mul.inputs[0]); t.links.new(co.outputs['Object'], add.inputs[0]); t.links.new(mul.outputs[0], add.inputs[1]); t.links.new(add.outputs[0], ns.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(colours): e.new(.5)
    for q, (p, c) in zip(e, colours): q.position = p; q.color = lin(c)
    t.links.new(ns.outputs[0], r.inputs[0]); out = r.outputs[0]
    # every piece a little lighter or darker than its neighbour
    hs = n.new('ShaderNodeHueSaturation'); mr = n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .78; mr.inputs['To Max'].default_value = 1.18; t.links.new(info.outputs['Random'], mr.inputs[0]); t.links.new(mr.outputs[0], hs.inputs['Value']); t.links.new(out, hs.inputs['Color']); out = hs.outputs[0]
    if spots:
        s2 = n.new('ShaderNodeTexNoise'); s2.inputs['Scale'].default_value = spots[2]; s2.inputs['Detail'].default_value = 2; t.links.new(add.outputs[0], s2.inputs['Vector'])
        st = n.new('ShaderNodeValToRGB'); st.color_ramp.elements[0].position = spots[1]; st.color_ramp.elements[1].position = min(1, spots[1] + .05); t.links.new(s2.outputs[0], st.inputs[0])
        mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; t.links.new(st.outputs[0], mx.inputs[0]); t.links.new(out, mx.inputs[6]); mx.inputs[7].default_value = lin(spots[0]); out = mx.outputs[2]
    t.links.new(out, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.01, .005, .003)
    if trans: b.inputs['Transmission Weight'].default_value = trans
    if bump:
        bn = n.new('ShaderNodeTexNoise'); bn.inputs['Scale'].default_value = bscale or scale * 4; bn.inputs['Detail'].default_value = 5; t.links.new(add.outputs[0], bn.inputs['Vector'])
        bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .004; t.links.new(bn.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal'])
    MATS[key] = m; return m

# ---- shapes. All in metres
def put(me, m, at, rot=(0, 0, 0), sc=(1, 1, 1)):
    o = bpy.data.objects.new('p', me); o.location = at; o.rotation_euler = rot; o.scale = sc if hasattr(sc, '__len__') else (sc,) * 3
    if not me.materials: me.materials.append(m)
    elif me.materials[0] != m: o.data = me = me.copy(); me.materials[0] = m
    bpy.context.scene.collection.objects.link(o); return o
def smooth(me):
    for p in me.polygons: p.use_smooth = True
    return me
def lump(r, rough=.25, freq=1.6, sq=(1, 1, 1), sub=4, fine=.0):
    """an uneven ball: fried pieces, patties, potatoes"""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); off = Vector((u(-99, 99), u(-99, 99), u(-99, 99)))
    for v in bm.verts:
        d = v.co.normalized(); k = 1 + rough * noise.fractal(d * freq + off, 1., 2., 4) + fine * noise.noise(d * freq * 7 + off)
        v.co = Vector((d.x * sq[0], d.y * sq[1], d.z * sq[2])) * k * r
    me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); return smooth(me)
def tube(pts, r, seg=10, taper=None, flat=1.):
    """a rope through points; r a number, or f(t)"""
    P = [Vector(p) for p in pts]; bm = bmesh.new(); rings = []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); a = d.cross(Vector((0, 0, 1))); a = a.normalized() if a.length > 1e-4 else Vector((1, 0, 0)); b = a.cross(d); q = r(i / (len(P) - 1)) if callable(r) else r
        rings.append([bm.verts.new(p + a * math.cos(t) * q + b * math.sin(t) * q * flat) for t in [k * 2 * math.pi / seg for k in range(seg)]])
    for A, B in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); return smooth(me)
def coin(r, h, wob=.05, n=40, dome=.0, edge=.25):
    """a flat round thing with a soft edge"""
    bm = bmesh.new(); f = [u(0, 6.3) for _ in range(4)]; prof = [(0, 1), (.55, 1), (1 - edge, .95), (1 - edge * .3, .7), (1, .35), (.97, 0)]; rings = []
    for k, (q, z) in enumerate(prof):
        if q == 0: rings.append([bm.verts.new((0, 0, h * (1 + dome)))]); continue
        rings.append([bm.verts.new((math.cos(t) * r * q * (1 + wob * (math.sin(2 * t + f[0]) + .6 * math.sin(3 * t + f[1]) + .5 * math.sin(7 * t + f[2]))), math.sin(t) * r * q * (1 + wob * (math.sin(2 * t + f[0]) + .6 * math.sin(3 * t + f[1]) + .5 * math.sin(7 * t + f[2]))), h * z * (1 + dome * (1 - q)) * (1 + .12 * noise.noise(Vector((math.cos(t) * q * 3, math.sin(t) * q * 3, f[3])))))) for t in [i * 2 * math.pi / n for i in range(n)]])
    for A, B in zip(rings, rings[1:]):
        for i in range(n):
            if len(A) == 1: bm.faces.new((A[0], B[i], B[(i + 1) % n]))
            else: bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); return smooth(me)
def rbox(w, d, h, r=.006):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=3, profile=.5, affect='EDGES'); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); return smooth(me)
SPIN = lambda: (u(0, 6.3), u(0, 6.3), u(0, 6.3))
def pile(F, meshes, m, n, high, size, spin=SPIN, flat=.0, sc=(.85, 1.15), edge=.02, low=0.):
    """n pieces in a heap that is `high` in the middle: laid from the bottom up, each in the freest of a few places"""
    w, d = F['w'] / 2 - edge, F['d'] / 2 - edge; done = []
    top = lambda x, y: high * max(0, 1 - (abs(x) / (w + .02)) ** 2.4) * max(0, 1 - (abs(y) / (d + .02)) ** 2.4)
    for i in range(n):
        best = None; lay = low + (1 - low) * i / n
        for _ in range(12):
            x, y = u(-w, w), u(-d, d)
            if F['round'] and math.hypot(x, y) > d: continue
            z = size * .7 + lay * top(x, y); g = min([math.dist((x, y, z), q) for q in done[-160:]] or [9])
            if best is None or g > best[0]: best = (g, x, y, z)
        if not best: continue
        _, x, y, z = best; done.append((x, y, z)); s = u(*sc); r = spin(); put(R.choice(meshes), R.choice(m) if isinstance(m, list) else m, (x, y, z), (r[0] * (1 - flat) if flat else r[0], r[1] * (1 - flat) if flat else r[1], r[2]), s)
def grid(F, nx, ny, f, jit=.004, edge=.012, stag=False):
    w, d = F['w'] - 2 * edge, F['d'] - 2 * edge
    for j in range(ny):
        for i in range(nx): f(-w / 2 + w * (i + .5 + (.25 if stag and j % 2 else -.25 if stag else 0)) / nx + u(-jit, jit), -d / 2 + d * (j + .5) / ny + u(-jit, jit), i, j)
def scatter(F, me, m, n, z, sc=(.7, 1.3), edge=.02):
    for _ in range(n):
        x, y = u(-F['w'] / 2 + edge, F['w'] / 2 - edge), u(-F['d'] / 2 + edge, F['d'] / 2 - edge)
        hit = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, y, 1)), Vector((0, 0, -1)))
        if hit[0] and hit[1].z > z: put(R.choice(me) if isinstance(me, list) else me, R.choice(m) if isinstance(m, list) else m, hit[1] + Vector((0, 0, .0008)), (u(-.4, .4), u(-.4, .4), u(0, 6.3)), u(*sc))
def settle(): bpy.context.view_layer.update()

SESAME = lambda: (lump(.0019, .05, 1, (1, .6, .5), 2), mat('sesame', [(.3, 0xe8d6a8), (.7, 0xf6ecd0)], rough=.5, bump=0))
def leek(F, n=60, z=.02):
    settle(); scatter(F, [tube([(0, 0, 0), (0, 0, .003)], .0035, 8), tube([(0, 0, 0), (.001, .001, .003)], .0027, 8)], [mat('leek', [(.3, 0x4f8a2a), (.7, 0x9cc45a)], 60, rough=.45, bump=0), mat('leekw', [(.3, 0xbcd48a), (.7, 0xe2ecc4)], 60, rough=.45, bump=0)], n, z)
def sesame(F, n=160, z=.02): settle(); a, b = SESAME(); scatter(F, a, b, n, z)
def sheet(F, z, m, wave=.0, cut=None):
    """the surface of a sauce, a soup or an oil"""
    n = 60; bm = bmesh.new(); V = [[bm.verts.new((F['w'] * (i / n - .5), F['d'] * (j / n - .5), z + wave * noise.noise(Vector((i * .16, j * .13, 3))))) for i in range(n + 1)] for j in range(n + 1)]
    for j in range(n):
        for i in range(n): bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
    me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); put(smooth(me), m, (0, 0, 0))
CRUMB = lambda key, a, b, c: mat(key, [(.25, a), (.5, b), (.78, c)], 55, rough=.62, bump=.9, bscale=420, sss=.05)

# ---- the food
def chicken(F, key, cols, coat, extra):
    m = [mat(key, cols, 34, rough=.42, coat=coat, bump=.75, bscale=240, sss=.06), mat(key + '2', [(p, c) for p, c in zip([.2, .45, .8], [cols[1][1], cols[2][1], cols[1][1]])], 26, rough=.4, coat=coat, bump=.8, bscale=300, sss=.06)]
    pile(F, [lump(.024, .55, 1.5, (1.15, .9, .72), 4, .10) for _ in range(9)], m, 150, .085, .024); extra(F)
@food('chicken-red')
def _(F): chicken(F, 'ckr', [(.25, 0x6e1206), (.5, 0xa8240a), (.75, 0xd2501a)], .9, lambda F: (sesame(F, 260, .03), leek(F, 26, .04)))
@food('chicken-gold')
def _(F): chicken(F, 'ckg', [(.25, 0x9c5a16), (.5, 0xc98528), (.75, 0xe8b653)], .1, lambda F: None)
@food('chicken-soy')
def _(F): chicken(F, 'cks', [(.25, 0x4c2408), (.5, 0x864511), (.75, 0xb9731f)], .8, lambda F: (sesame(F, 200, .03), scatter(F, tube([(-.006, 0, 0), (0, .001, .001), (.006, 0, 0)], .003, 8), mat('chilli', [(.3, 0xb01a10), (.7, 0xd6362a)], rough=.3, bump=0), 34, .04)))
@food('croquette')
def _(F):
    M = [lump(.047, .05, 1.3, (1, .82, .5), 5, .012) for _ in range(6)]; m = CRUMB('goro', 0xa8641c, 0xcf8f35, 0xe6b45c)
    grid(F, 4, 4, lambda x, y, i, j: put(R.choice(M), m, (x, y, .024), (u(-.1, .1), u(-.12, .12), u(-.2, .2))), .003); grid(dict(F, w=.31, d=.22), 3, 3, lambda x, y, i, j: put(R.choice(M), m, (x, y, .062), (u(-.15, .15), u(-.15, .15), u(-.4, .4))), .006)
@food('twist')
def _(F):
    m = mat('dough', [(.25, 0xa5601f), (.5, 0xc98a3a), (.78, 0xe0ad62)], 24, rough=.55, bump=.3, bscale=180, sss=.1); s = mat('sugar', [(.2, 0xf4efe6), (.8, 0xffffff)], rough=.35, bump=0)
    def tw(x, y, z, a):
        for k in (0, math.pi): put(tube([(-.075 + .15 * t, .0125 * math.sin(t * 13 + k), .0105 * math.cos(t * 13 + k)) for t in [q / 34 for q in range(35)]], lambda t: .0165 * (1 - .45 * abs(2 * t - 1) ** 3), 12), m, (x, y, z), (u(-.4, .4), 0, a))
    for j in range(5): tw(-.10 + u(-.006, .006), -.115 + j * .057, .026, u(-.08, .08)); tw(.10 + u(-.006, .006), -.115 + j * .057, .026, u(-.08, .08))
    for j in range(4): tw(u(-.05, .05), -.085 + j * .056, .066, u(-.3, .3))
    settle(); scatter(F, lump(.0009, .1, 1, sub=1), s, 2600, .02, (.6, 1.5))
@food('corndog')
def _(F):
    m = CRUMB('cdog', 0x9a5518, 0xc78330, 0xe4b05a); w = mat('stick', [(.3, 0xd8b98a), (.7, 0xe9d3ab)], 20, rough=.6, bump=.1)
    for k in range(2):
        for i in range(7):
            x = -.165 + i * .055 + k * .02; o = lump(.026, .07, 1.2, (1, 2.75, 1), 5, .03); put(o, m, (x, .02 + u(-.006, .006), .028 + k * .042), (0, 0, u(-.04, .04))); put(tube([(0, -.06, 0), (0, -.125, 0)], .003, 8), w, (x, .02, .028 + k * .042))
@food('hotteok', .44, base='dark')
def _(F):
    m = mat('hott', [(.3, 0xb8691d), (.48, 0xd79a45), (.62, 0xeccb8c), (.8, 0xf2deb0)], 13, rough=.38, coat=.45, bump=.25, bscale=90, sss=.12)
    grid(F, 4, 3, lambda x, y, i, j: put(coin(.05, .013, .025, dome=.2), m, (x, y, .001), (0, 0, u(0, 6))), .005)
@food('tteokbokki', .48)
def _(F):
    sheet(F, .026, mat('gochu', [(.3, 0x6a1402), (.6, 0x8e2203), (.8, 0xa83206)], 14, rough=.4, coat=.12, bump=.2, bscale=60), .008)
    m = mat('ttk', [(.25, 0x781502), (.5, 0x9c2604), (.68, 0xb94212), (.85, 0xd98a58)], 22, rough=.38, coat=.22, bump=.1, sss=.04); f = mat('eomukr', [(.3, 0x8f3a10), (.7, 0xc07030)], 20, rough=.38, coat=.4, bump=.2)
    end = lambda t: .0125 * (1 - .35 * abs(2 * t - 1) ** 14)
    pile(F, [tube([(-.043 + .086 * t, c * math.sin(t * 3.1), 0) for t in [q / 16 for q in range(17)]], end, 16) for c in (0, .003, -.004, .006)], m, 120, .03, .024, lambda: (u(-.12, .12), u(-.14, .14), R.gauss(.5, .75)))
    pile(F, [rbox(.062, .042, .004, .0015) for _ in range(2)], f, 16, .035, .04, lambda: (u(-.35, .35), u(-.35, .35), u(0, 6.3))); leek(F, 110, .02); sesame(F, 120, .025)
@food('sundae', .44)
def _(F):
    def one(x, y, z, a, t):
        r = .0205; put(coin(r, .016, .03, edge=.12), mat('sskin', [(.3, 0x1d0f0d), (.7, 0x3b211b)], 40, rough=.3, coat=.6, bump=.1), (x, y, z), (t, 0, a)); put(coin(r * .86, .0168, .05, edge=.1), mat('sfill', [(.35, 0x2a1512), (.5, 0x5b3a30), (.6, 0xb7a08c), (.72, 0x4a2a22)], 210, rough=.35, coat=.4, bump=.4, bscale=500), (x, y, z), (t, 0, a))
    for j in range(8):
        for i in range(17): one(-.195 + i * .0243 + u(-.002, .002), -.138 + j * .039 + u(-.003, .003), .012 + .02 * (1 - (i / 8 - 1) ** 2) + u(0, .004), u(0, 6), u(.35, .7))
@food('fishcake', .48)
def _(F):
    m = mat('eomuk', [(.3, 0xb9762f), (.5, 0xd59c53), (.75, 0xe8c284)], 22, rough=.35, coat=.35, bump=.3, bscale=160, sss=.1); w = mat('stick', [(.3, 0xd8b98a), (.7, 0xe9d3ab)], 20)
    sheet(F, .03, mat('broth', [(.3, 0x8a6428), (.7, 0xb48a45)], 8, rough=.05, coat=1, bump=.05, bscale=20), .003)
    for i in range(11):
        x = -.205 + i * .041; put(tube([(0, -.05 + .25 * t, .009 * math.sin(t * 19)) for t in [q / 40 for q in range(41)]], lambda t: .0165, 12, flat=.42), m, (x, u(-.05, -.02), .034 + u(0, .006)), (0, u(-.25, .25), u(-.03, .03))); put(tube([(0, .1, 0), (0, .178, .012)], .0028, 8), w, (x, 0, .036))
@food('bindae', .44, base='dark')
def _(F):
    m = mat('bind', [(.22, 0x6e3c0e), (.42, 0xb5741f), (.58, 0xd9a03a), (.8, 0xeccb76)], 36, rough=.5, coat=.35, bump=1., bscale=130); g = mat('sprout', [(.3, 0xcfae62), (.7, 0xf0e0aa)], 40, rough=.4, bump=0)
    for x, y in ((-.13, -.07), (.03, -.075), (.155, .02), (-.055, .078), (-.17, .09), (.09, .1), (.17, -.115)): put(coin(.072 * u(.95, 1.06), .02, .06, 60, .1, .2), m, (x, y, .001), (0, 0, u(0, 6)))
    settle(); scatter(F, [tube([(-.01, 0, 0), (0, .003, .001), (.01, 0, 0)], .0012, 6), tube([(-.013, 0, 0), (0, -.004, .001), (.013, .002, 0)], .0012, 6)], [g, g, mat('leekj', [(.3, 0x3c6b22), (.7, 0x6d9440)], 60, bump=0)], 190, .012)
@food('smalljeon')
def _(F):
    def col(m, x, y, j, i): put(coin(.0245, .009, .06, 36, .15), m, (x, y, .006 + (i % 2) * .003), (u(-.25, .0), 0, u(0, 6)))
    egg = [(.25, 0xb97a1c), (.5, 0xe0aa3a), (.8, 0xf4d376)]; A = mat('jm', egg, 26, rough=.45, coat=.25, bump=.5, bscale=150, spots=(0x7a3b1c, .56, 70)); B = mat('jz', egg, 20, rough=.4, coat=.3, bump=.3, bscale=120); C = mat('jr', egg, 26, rough=.45, coat=.25, bump=.5, bscale=150, spots=(0xc23a20, .55, 60)); g = mat('zucc', [(.3, 0x9fbf58), (.7, 0xdbe6a2)], 30, rough=.35, bump=.1)
    def f(x, y, i, j):
        k = j // 2; col([A, B, C][k % 3], x, y, j, i)
        if k == 1: put(coin(.015, .0098, .02, 30), g, (x, y, .0065 + (i % 2) * .003), (-.12, 0, 0))
    grid(F, 9, 6, f, .002)
@food('kimbap')
def _(F):
    nori = mat('nori', [(.3, 0x0c130a), (.7, 0x1f2c16)], 60, rough=.35, coat=.4, bump=.3); rice = mat('rice', [(.3, 0xe9e4d6), (.7, 0xffffff)], 260, rough=.4, bump=.9, bscale=330, sss=.2)
    fill = [mat('radish', [(.3, 0xe8b80c), (.7, 0xf9d83a)], rough=.3, bump=0), mat('carrot', [(.3, 0xd6560c), (.7, 0xee8430)], rough=.35, bump=0), mat('spin', [(.3, 0x1f4a12), (.7, 0x3f7a26)], 80, rough=.4), mat('hamk', [(.3, 0xd37a72), (.7, 0xeaa49a)], rough=.4, bump=0), mat('eggk', [(.3, 0xf0c63e), (.7, 0xfae28a)], rough=.4, bump=0)]
    for j in range(5):
        for i in range(17):
            x, y, z, t = -.178 + i * .0222, -.112 + j * .056, .026 + (.0 if j % 2 else .004), .95; r = .0235
            rot = (.6, 0, math.pi / 2 + u(-.06, .06)); q = Euler(rot).to_matrix(); a = u(0, 6)
            put(coin(r, .02, .015, 36, 0, .06), nori, (x, y, z), rot); put(coin(r * .93, .0206, .02, 36, 0, .05), rice, (x, y, z), rot)
            for k, fm in enumerate(fill): put(rbox(.0085, .0085, .0214, .001), fm, Vector((x, y, z)) + q @ Vector((math.cos(a + k * 1.257) * .0078, math.sin(a + k * 1.257) * .0078, .0106)), Euler(rot).to_matrix().to_euler())
@food('patty', .42, base='dark')
def _(F):
    m = mat('galbi', [(.2, 0x240d05), (.42, 0x5a2510), (.62, 0x8f4a20), (.82, 0xb6733a)], 40, rough=.35, coat=.7, bump=.9, bscale=210)
    grid(F, 4, 3, lambda x, y, i, j: put(lump(.043, .06, 2, (1, .8, .3), 5, .03), m, (x, y, .014), (0, 0, u(-.2, .2))), .004); sesame(F, 90, .015); leek(F, 24, .015)
@food('dumpling', .42, base='wood')
def _(F):
    m = mat('mandu', [(.3, 0xd9d0b6), (.6, 0xf0ead8), (.85, 0xfbf8ee)], 12, rough=.3, coat=.35, bump=.08, bscale=60, sss=.3)
    def one(x, y, i, j):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=24, radius=1)
        for v in bm.verts:
            a = math.atan2(v.co.y, v.co.x); q = math.hypot(v.co.x, v.co.y); top = max(0, v.co.z); k = 1 + .10 * math.sin(a * 15 + top * 5) * top ** 1.2 * (1 if q > .03 else 0)
            v.co = Vector((v.co.x * k, v.co.y * k, v.co.z * .68 + .14 * max(0, 1 - q * 4)))* .041
        me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); put(smooth(me), m, (x, y, .022), (u(-.05, .05), u(-.05, .05), u(0, 6)))
    grid(F, 4, 3, one, .003)
@food('chilli-fry')
def _(F):
    m = CRUMB('tempura', 0xb8781f, 0xdca540, 0xf3d488); g = mat('pep', [(.3, 0x2f6a1c), (.7, 0x5b9a35)], 20, rough=.3, coat=.4)
    for k in range(2):
        for i in range(8 - k):
            x = -.165 + i * .047 + k * .023; put(lump(.02, .14, 2.2, (1, 4.7 - k * .4, .9), 5, .09), m, (x, u(-.012, .012), .021 + k * .034), (0, 0, u(-.08, .08))); put(tube([(0, .088, 0), (0, .118, .004)], lambda t: .008 - .003 * t, 10), g, (x, 0, .021 + k * .034))
@food('ricecake-rolls')
def _(F):
    m = mat('garae', [(.3, 0xeeeae0), (.7, 0xffffff)], 10, rough=.25, coat=.5, bump=.02, sss=.3)
    for k in range(3):
        for i in range(12 - k): put(tube([(0, -.135, 0), (0, 0, u(-.001, .001)), (0, .135, 0)], .0135, 16), m, (-.16 + i * .029 + k * .0145, u(-.004, .004), .0135 + k * .024))
@food('ricecake-bean')
def _(F):
    m = mat('injeol', [(.25, 0xb68a42), (.5, 0xd8b06a), (.8, 0xeed29a)], 70, rough=.95, bump=1., bscale=520); 
    grid(F, 9, 7, lambda x, y, i, j: put(rbox(.036, .034, .026, .009), m, (x, y, .014), (u(-.06, .06), u(-.06, .06), u(-.12, .12))), .002); grid(dict(F, w=.30, d=.2), 6, 4, lambda x, y, i, j: put(rbox(.036, .034, .026, .009), m, (x, y, .038), (u(-.12, .12), u(-.12, .12), u(-.5, .5))), .005)
@food('ricecake-half')
def _(F):
    m = [mat('sp' + str(k), [(.3, a), (.7, b)], 14, rough=.22, coat=.7, bump=.04, sss=.25) for k, (a, b) in enumerate(((0xe8e2d2, 0xfaf7ee), (0x5f8a3a, 0x8db25a), (0xd98aa0, 0xf0b4c2), (0xd9a93c, 0xf0cc70)))]
    pile(F, [lump(.0225, .05, 1.2, (1.25, .72, .7), 4) for _ in range(5)], m, 190, .055, .02, lambda: (u(-.5, .5), u(-.4, .4), u(0, 6.3)))
@food('noodles', .30, round=True, base='bowl')
def _(F):
    m = mat('myeon', [(.3, 0xe4d6ae), (.7, 0xf8efd4)], 12, rough=.3, coat=.4, bump=.05, sss=.2); sheet(F, .02, mat('soup', [(.3, 0xcdb887), (.7, 0xe6d8b0)], 6, rough=.08, coat=1, bump=.03, bscale=15), .001)
    for _ in range(80):
        a, r, s = u(0, 6.3), u(.0, .083), u(.4, 1.3) * R.choice((-1, 1)); put(tube([(math.cos(a + s * t * 2.4) * (r + .02 * math.sin(t * 5 + a)), math.sin(a + s * t * 2.4) * (r + .02 * math.cos(t * 4 + a)), .016 + .014 * math.sin(t * 3.1) + u(-.001, .001)) for t in [q / 18 for q in range(19)]], .0028, 8, flat=.6), m, (0, 0, u(0, .006)))
    z = mat('zs', [(.3, 0x86ab42), (.7, 0xd7e39c)], 40, rough=.35, bump=0); settle(); scatter(dict(F, w=.13, d=.13), tube([(-.014, 0, 0), (0, .001, .001), (.014, 0, 0)], .0018, 6), [z, z, mat('carrot', [(.3, 0xd6560c), (.7, 0xee8430)], rough=.35, bump=0)], 55, .015); scatter(dict(F, w=.10, d=.09), [rbox(.014, .009, .0006, .0002)], mat('nori', [(.3, 0x0c130a), (.7, 0x1f2c16)], 60), 24, .02); leek(dict(F, w=.17, d=.17), 34, .012)
def dark(h, k=.55): return int((h >> 16) * k) << 16 | int((h >> 8 & 255) * k) << 8 | int((h & 255) * k)
def mound(F, high, m):
    """the inside of a heap, so that no tray shows between thin threads"""
    n = 40; w, d = F['w'] / 2 - .014, F['d'] / 2 - .014; bm = bmesh.new(); f = lambda x, y: high * max(0, 1 - abs(x / w) ** 3) ** .6 * max(0, 1 - abs(y / d) ** 3) ** .6 * (1 + .12 * noise.noise(Vector((x * 60, y * 60, 1))))
    V = [[bm.verts.new((w * (2 * i / n - 1), d * (2 * j / n - 1), .001 + f(w * (2 * i / n - 1), d * (2 * j / n - 1)))) for i in range(n + 1)] for j in range(n + 1)]
    for j in range(n):
        for i in range(n): bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
    me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); put(smooth(me), m, (0, 0, 0))
def shreds(F, key, cols, n, r, l, high, coat=.5, curl=.4, flat=1., spin=None):
    m = mat(key, cols, 40, rough=.32, coat=coat, bump=.25, bscale=200, sss=.05); mound(F, high * .62, mat(key + '0', [(p, dark(c)) for p, c in cols], 60, rough=.6, bump=1., bscale=260))
    pile(F, [tube([(l * (t - .5), curl * l * .3 * math.sin(t * 3 + a), curl * l * .16 * math.sin(t * 5 + a * 2)) for t in [q / 10 for q in range(11)]], r, 8, flat=flat) for a in range(8)], m, n, high, r * 2, spin or (lambda: (u(-.5, .5), u(-.45, .45), u(0, 6.3))), sc=(.6, 1.2), low=.6)
@food('namul-spinach')
def _(F): shreds(F, 'spinach', [(.3, 0x12300a), (.55, 0x255316), (.8, 0x4c7d2c)], 520, .0042, .06, .06, .6, .9, .45); sesame(F, 200, .02)
@food('sprouts')
def _(F):
    shreds(F, 'kong', [(.3, 0xd9cf9e), (.7, 0xf6f0d2)], 560, .0016, .06, .055, .5, .9); settle(); scatter(F, lump(.0042, .1, 1, (1.3, 1, .8), 3), mat('beanhead', [(.3, 0xd8b23a), (.7, 0xf0d470)], rough=.3, coat=.4, bump=0), 230, .02); leek(F, 50, .02)
@food('bracken')
def _(F): shreds(F, 'gosari', [(.3, 0x2c1a0c), (.6, 0x57381c), (.85, 0x7d5930)], 520, .0025, .065, .055, .6, .8); sesame(F, 120, .02)
@food('squid-red')
def _(F): shreds(F, 'jinmi', [(.3, 0x8f1505), (.55, 0xc2330d), (.8, 0xe5702c)], 560, .0019, .055, .06, .9, .8, .6); sesame(F, 300, .02)
@food('anchovy')
def _(F):
    mound(F, .032, mat('myeol0', [(.3, 0x3a2812), (.7, 0x6b5028)], 90, rough=.6, bump=1., bscale=260))
    pile(F, [tube([(-.014, 0, 0), (-.004, .002, 0), (.006, .0018, 0), (.014, -.002, 0)], lambda t: .0026 * (1 - .7 * t), 8) for _ in range(5)], mat('myeol', [(.3, 0x6b4a22), (.5, 0xa98148), (.8, 0xd9bd86)], 90, rough=.3, coat=.8, bump=.2), 1300, .055, .003, lambda: (u(-.4, .4), u(-.4, .4), u(0, 6.3)), low=.55)
    settle(); scatter(F, tube([(-.004, 0, 0), (.004, 0, 0)], .0036, 8), mat('ggwari', [(.3, 0x2c5a16), (.7, 0x55852c)], rough=.3, coat=.5, bump=0), 60, .02); sesame(F, 160, .02)
@food('black-bean')
def _(F): mound(F, .034, mat('kong0', [(.3, 0x060302), (.7, 0x140a07)], 60, rough=.4, bump=1., bscale=200)); pile(F, [lump(.0062, .06, 1.2, (1.1, 1, .9), 3) for _ in range(4)], mat('kongja', [(.3, 0x0c0605), (.7, 0x2c1712)], 60, rough=.18, coat=1, bump=.12), 1150, .05, .006, low=.6); sesame(F, 180, .02)
@food('lotus')
def _(F):
    m = mat('yeon', [(.3, 0x3e1c08), (.6, 0x74400f), (.85, 0xa56a24)], 26, rough=.2, coat=1, bump=.15); h = mat('hole', [(.3, 0x160903), (.7, 0x241006)], rough=.5, bump=0); C = [coin(.027, .006, .03, 36, 0, .1) for _ in range(4)]; D = [coin(.0036, .0064, .1, 10) for _ in range(2)]
    for i in range(190):
        x, y = u(-.17, .17), u(-.12, .12); z = .006 + i / 190 * .045 * (1 - (x / .2) ** 2) * (1 - (y / .15) ** 2); e = Euler((u(-.45, .45), u(-.45, .45), u(0, 6))); q = e.to_matrix(); put(R.choice(C), m, (x, y, z), e); put(D[0], h, (x, y, z), e)
        for k in range(7): put(D[k % 2], h, Vector((x, y, z)) + q @ Vector((math.cos(k * .898) * .0145, math.sin(k * .898) * .0145, 0)), e)
    sesame(F, 120, .02)
@food('kimchi')
def _(F):
    red = [mat('kim' + str(k), [(.25, a), (.5, b), (.8, c)], 20, rough=.32, coat=.5, bump=.4, bscale=90, sss=.1) for k, (a, b, c) in enumerate(((0x9a1c04, 0xc93c0c, 0xe8823a), (0xa82404, 0xd2551a, 0xeeb070)))]; stem = mat('kims', [(.25, 0xd2541c), (.45, 0xeba868), (.7, 0xf8e6c4)], 11, rough=.3, coat=.5, bump=.2, bscale=60, sss=.2)
    def leaf(l, w, t, wave):
        n = 14; bm = bmesh.new(); s = u(0, 99); V = [[bm.verts.new(((i / n - .5) * l, (j / n - .5) * w * (1 + .12 * math.sin(i + s)), wave * noise.noise(Vector((i * .32, j * .5, s))) + .16 * w * (2 * j / n - 1) ** 2 + .25 * wave * math.sin(j * 1.5 + s))) for i in range(n + 1)] for j in range(n + 1)]
        for j in range(n):
            for i in range(n): bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=t); me = bpy.data.meshes.new('k'); bm.to_mesh(me); bm.free(); return smooth(me)
    lie = lambda: (u(-.3, .3), u(-.3, .3), R.gauss(0, .5))
    pile(F, [leaf(.075, .055, .003, .02) for _ in range(8)], red, 95, .05, .02, lie); pile(F, [leaf(.07, .036, .006, .006) for _ in range(6)], stem, 46, .058, .034, lie); pile(F, [leaf(.06, .045, .003, .02) for _ in range(6)], red, 26, .062, .05, lie); leek(F, 60, .02); sesame(F, 90, .02)
@food('glass-noodle')
def _(F):
    shreds(F, 'dang', [(.3, 0x6a4418), (.6, 0xa9803c), (.85, 0xcda75e)], 480, .0017, .085, .06, .9, 1.); settle()
    scatter(F, [tube([(-.018, 0, 0), (0, .003, .002), (.018, 0, 0)], .0021, 6), tube([(-.014, 0, 0), (0, -.003, .002), (.014, 0, 0)], .0024, 6)], [mat('carrot', [(.3, 0xd6560c), (.7, 0xee8430)], rough=.35, bump=0), mat('spin', [(.3, 0x1f4a12), (.7, 0x3f7a26)], 80, rough=.4), mat('mush', [(.3, 0x2a1a12), (.7, 0x55382a)], rough=.4, bump=0), mat('paprika', [(.3, 0xc22014), (.7, 0xe04a30)], rough=.3, bump=0)], 230, .02); sesame(F, 200, .02)
@food('egg-roll')
def _(F):
    y1 = mat('gm', [(.3, 0xe8b42c), (.55, 0xf5d158), (.8, 0xfbe490)], 30, rough=.4, coat=.2, bump=.15, sss=.15, spots=(0xd96a24, .64, 90)); s = mat('gms', [(.3, 0xc98a22), (.7, 0xe6b544)], 40, rough=.45, bump=.2)
    for j in range(4):
        for i in range(13): put(rbox(.021, .055, .036, .009), y1 if i % 1 == 0 else s, (-.17 + i * .0283, -.105 + j * .07, .02), (0, u(.3, .5), u(-.05, .05)))
@food('trotters', .44)
def _(F):
    sk = mat('jok', [(.3, 0x4a1d0b), (.6, 0x7c3a17), (.85, 0xa65f2c)], 18, rough=.15, coat=1, bump=.06); me = mat('jokm', [(.3, 0xa9785a), (.6, 0xd0a283), (.85, 0xe6c6aa)], 50, rough=.4, coat=.2, bump=.35, bscale=160, sss=.15)
    for j in range(4):
        for i in range(15): a = u(-.12, .12); x, y, z = -.185 + i * .0265, -.118 + j * .078, .016 + u(0, .004); put(coin(.037, .007, .08, 36, 0, .12), sk, (x, y, z), (0, .5, a), (.72, 1, 1)); put(coin(.0315, .0078, .10, 36, 0, .1), me, (x + .0006, y, z + .0005), (0, .5, a), (.70, 1, 1))
    leek(F, 26, .015)
@food('beef', .44, base='bowl')
def _(F):   # thin slices with white marbling, laid in rows that overlap
    m = mat('hanwoo', [(.42, 0x7c0d12), (.55, 0xa81f22), (.64, 0xd98a80), (.72, 0xf6ded4)], 34, rough=.28, coat=.5, bump=.25, bscale=120, sss=.1); f = mat('fat', [(.3, 0xf0d9cb), (.7, 0xfff3ea)], 20, rough=.4, sss=.2)
    for j in range(3):
        for i in range(12): a = u(-.12, .12); x, y, z = -.18 + i * .0325, -.105 + j * .106, .012 + u(0, .003); put(lump(.05, .16, 2.2, (.62, 1.05, .10), 4), m, (x, y, z), (0, .28, a)); put(lump(.05, .16, 2.2, (.64, .16, .09), 3), f, (x - .002, y + .05, z), (0, .28, a))
@food('pork', .44, base='bowl')
def _(F):   # pork belly: bands of lean and fat
    L = [mat('po%d' % k, [(.3, c), (.7, d)], 40, rough=.32, coat=.4, bump=.25, bscale=150, sss=.15) for k, (c, d) in enumerate(((0xe9c9b8, 0xf6dfd2), (0xb8504a, 0xd4776c), (0xf1ddd0, 0xfdf1e8), (0xa8403e, 0xc9655c), (0xf0d8ca, 0xfbece2)))]
    for j in range(3):
        for i in range(17):
            a = u(-.06, .06); x, y, z = -.19 + i * .0238, -.112 + j * .11, .014 + u(0, .003); q = -.048
            for k, w in enumerate((.01, .024, .016, .026, .018)): put(rbox(.03, w + .002, .0075, .003), L[k], (x + a * -(q + w / 2), y + q + w / 2, z), (0, .42, a)); q += w
@food('soup-red', .36, round=True, base='bowl')
def _(F):
    sheet(F, .03, mat('jjigae', [(.3, 0x7a1204), (.6, 0xb22a08), (.85, 0xd65a1c)], 18, rough=.08, coat=1, bump=.12, bscale=40), .003); pile(dict(F, w=.27, d=.26), [rbox(.032, .026, .012, .002) for _ in range(2)], mat('tofu', [(.3, 0xf0e6cc), (.7, 0xfffaf0)], 30, rough=.4, sss=.2), 13, .022, .028, lambda: (u(-.2, .2), u(-.2, .2), u(0, 6.3))); leek(dict(F, w=.27, d=.26), 90, .02)
@food('spring-greens')
def _(F): shreds(F, 'geot', [(.3, 0x6a1405), (.5, 0x9a2c0c), (.65, 0x3f6a1e), (.85, 0x7da03e)], 470, .0036, .065, .06, .8, .9, .5); sesame(F, 160, .02)
@food('mixed-fry')
def _(F):
    m = CRUMB('tempura', 0xb8781f, 0xdca540, 0xf3d488); o = mat('kima', [(.35, 0x1c2412), (.55, 0x3a3a1a), (.68, 0xd8a64a), (.85, 0xf0cf84)], 48, rough=.5, coat=.2, bump=.8, bscale=260); s = mat('swp', [(.3, 0xc9821c), (.55, 0xe8b13a), (.8, 0xf6d880)], 22, rough=.5, bump=.6, bscale=220)
    for i in range(7): put(lump(.017, .12, 2, (1, 3.4, .9), 5, .08), m, (-.17 + i * .036, .07 + u(-.004, .004), .02), (0, 0, u(-.1, .1)))
    for i in range(6): put(tube([(0, -.04, 0), (0, .04, 0)], .0155, 14), o, (.1 + (i % 3) * .035, .07, .018 + (i // 3) * .027), (0, u(0, 6), u(-.05, .05)))
    for i in range(9): put(coin(.034, .011, .05, 40), s, (-.165 + i * .04, -.03, .012), (0, .4, u(-.2, .2)), (1, .8, 1))
    for i in range(11): put(lump(.014, .3, 2.4, (1, 2.3, .8), 5, .15), m, (-.17 + i * .034, -.105 + u(-.004, .004), .018), (0, 0, u(-.2, .2)))

# ---- the tray under it, light, camera
def scene(F):
    for c in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for x in list(c): c.remove(x)
    MATS.clear(); s = bpy.context.scene
    base = {'steel': ([(.3, 0x6d7072), (.7, 0x8b8e90)], .35, .9), 'dark': ([(.3, 0x171412), (.7, 0x2b2622)], .4, .3), 'wood': ([(.3, 0x9c7440), (.7, 0xc49a5c)], .7, 0), 'bowl': ([(.3, 0xd9d6cc), (.7, 0xefece4)], .3, 0)}[F['base']]
    bpy.ops.mesh.primitive_plane_add(size=1.4); bpy.context.object.data.materials.append(mat('base', base[0], 9, rough=base[1], metal=base[2], coat=.2, bump=.05))
    F['make'](F)
    w = s.world or bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .97, .92, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .85
    for at, e, size in (((-.5, .45, 1.1), 9, .5), ((.6, .1, 1.2), 3.5, .8)):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (Vector((0, 0, 0)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = F['w']; o = bpy.data.objects.new('c', c); o.location = (0, 0, 1); s.collection.objects.link(o); s.camera = o
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.render.resolution_x, s.render.resolution_y = W * 2, H * 2; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'; s.render.threads_mode = 'FIXED'; s.render.threads = 1
    return s
def heights(F):
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); s = bpy.context.scene; g = np.zeros((GY, GX))
    for j in range(GY):
        for i in range(GX):
            q = []
            for a in (-.3, 0, .3):
                for b in (-.3, 0, .3):
                    x, y = F['w'] * min(.499, max(-.499, (i + a) / (GX - 1) - .5)), F['d'] * min(.499, max(-.499, .5 - (j + b) / (GY - 1))); hit = s.ray_cast(dg, Vector((x, y, .9)), Vector((0, 0, -1))); q.append(hit[1].z if hit[0] else 0)
            g[j, i] = sorted(q)[5]
    return g
def render(out, names):
    os.makedirs(out, exist_ok=True)
    for n in names or FOODS:
        F = FOODS[n]; R.seed(n); s = scene(F); s.render.filepath = os.path.abspath(f'{out}/{n}.png'); np.save(f'{out}/{n}.npy', heights(F)); bpy.ops.render.render(write_still=True); print(n, 'done', flush=True)

# ---- the sheets: 1024 x 1024, 4 x 5 cells of 256 x 192, a strip of plain materials below (public/markets/kit/sheets.js)
SHEETS = {
    'cooked': 'chicken-red chicken-gold chicken-soy croquette twist corndog hotteok tteokbokki sundae fishcake bindae smalljeon kimbap patty dumpling chilli-fry mixed-fry trotters noodles soup-red'.split(),
    'sides': 'kimchi glass-noodle namul-spinach sprouts bracken squid-red anchovy black-bean lotus spring-greens egg-roll ricecake-rolls ricecake-bean ricecake-half photo-chicken photo-croquette photo-pancake photo-tteok beef pork'.split(),
    'backs': 'back-kitchen back-kitchen-warm back-butcher back-produce back-goods back-bedding back-fish back-noodle-room curtain cover quilts wares'.split(),
    'backs2': 'back-shoes back-fruit back-greens back-dried back-banchan back-clothes back-office shoes-a shoes-b folded stacks'.split(),
}
def pack(out, only=()):
    import base64
    from PIL import Image, ImageDraw, ImageEnhance
    to = os.path.join(ROOT, 'public', 'markets', 'sheets'); os.makedirs(to, exist_ok=True)
    for sheet, names in SHEETS.items():
        if only and sheet not in only: continue
        im = Image.new('RGBA', (1024, 1024), (255, 255, 255, 255)); rows = []
        for i, n in enumerate(names):
            back = n.startswith('back-'); q = Image.open(f'{out}/{n[5:] if back else n}.png').convert('RGBA')
            if back: row = dict(at=i * 2, across=2, w=3.2, d=1.6, up=0, view='front')
            elif sheet.startswith('backs'): row = dict(at=i + sum(q.startswith('back-') for q in names), w={'curtain': .42, 'cover': 2.8}.get(n, .8), d=2.1 if n in ('curtain', 'cover') else .6, up=0, view='front')
            elif n.startswith('photo'): row = dict(at=i, w=.8, d=.6, up=0, view='front')
            else:
                F, g = FOODS[n], np.load(f'{out}/{n}.npy'); up = float(max(.004, g.max())); row = dict(at=i, w=F['w'], d=round(F['d'], 3), up=round(up, 4), view='top', **({'round': 1} if F['round'] else {}), h=base64.b64encode(np.clip(np.round(g / up * 255), 0, 255).astype('u1').tobytes()).decode())
            alpha = q.getchannel('A').resize((W * 2 if back else W, H), Image.LANCZOS); q = ImageEnhance.Color(ImageEnhance.Contrast(q.convert('RGB').resize((W * 2 if back else W, H), Image.LANCZOS)).enhance(1.1)).enhance(1.08); q = q.convert('RGBA'); q.putalpha(alpha)
            if row.get('round'): a = Image.new('L', (W * 4, H * 4), 0); ImageDraw.Draw(a).ellipse(((W - H) * 2 + 6, 6, (W + H) * 2 - 6, H * 4 - 6), fill=255); q.putalpha(a.resize((W, H), Image.LANCZOS))
            im.paste(q, (row['at'] % 4 * W, row['at'] // 4 * H)); rows.append(f"  '{n}': {json.dumps(row, separators=(',', ':'))},")
        im.save(f'{to}/{sheet}.webp', quality=88, method=6)
        open(f'{to}/{sheet}.js', 'w').write(f'// Made by scripts/markets/{"shop-backs" if sheet.startswith("backs") else "cooked-food"}.py: do not edit. at: cell, w, d: metres, up: height of the relief, h: 17 x 13 bytes, row by row from the far edge. Modelled and rendered from code, sizes are estimates.\nexport default {{\n' + '\n'.join(rows) + '\n};\n'); print(sheet, len(rows), os.path.getsize(f'{to}/{sheet}.webp') // 1024, 'KB')

if __name__ == '__main__' and len(sys.argv) > 2: render(sys.argv[2], sys.argv[3:]) if sys.argv[1] == 'render' else pack(sys.argv[2], sys.argv[3:])
