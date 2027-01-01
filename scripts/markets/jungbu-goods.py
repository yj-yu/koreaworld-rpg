# Pictures of the goods of Jungbu market and Bangsan market, modelled here from numbers and lit softly by Cycles.
# Every fish, nut and roll is geometry made in this file: no photo is read. jungbu-sheet.py puts the results on one sheet.
#   python3 -I jungbu-goods.py OUTDIR [name ...]      (needs bpy, Blender as a Python module)
import sys, math, os, zlib
import numpy as np
import bpy
OUT, ONLY = sys.argv[1], sys.argv[2:]
R = np.random.default_rng(1)
TAU = math.tau

# ---- one mesh out of many small ones
class Heap:
    def __init__(s): s.v, s.f, s.c, s.n = [], [], [], 0
    def add(s, v, f, c):
        s.v.append(v); s.f.append(np.asarray(f) + s.n); s.c.append(np.broadcast_to(c, (len(v), 3)) if np.ndim(c) == 1 else c); s.n += len(v)
    def object(s, mat, smooth=True):
        me = bpy.data.meshes.new('h'); v = np.concatenate(s.v); f = np.concatenate(s.f); c = np.concatenate(s.c)
        me.from_pydata(v.tolist(), [], f.tolist()); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.hstack([np.clip(c, 0, 1) ** 2.2, np.ones((len(c), 1))]).astype(np.float32).ravel())
        if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
        o = bpy.data.objects.new('h', me); o.data.materials.append(mat); bpy.context.scene.collection.objects.link(o); return o
def rot(yaw, tilt=0, roll=0):
    cy, sy, ct, st, cr, sr = math.cos(yaw), math.sin(yaw), math.cos(tilt), math.sin(tilt), math.cos(roll), math.sin(roll)
    return np.array([[cy, -sy, 0], [sy, cy, 0], [0, 0, 1]]) @ np.array([[ct, 0, st], [0, 1, 0], [-st, 0, ct]]) @ np.array([[1, 0, 0], [0, cr, -sr], [0, sr, cr]])
def hexc(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def tube(path, ry, rz, n=8):
    """skin round a path (m,3) with half width ry and half height rz along it; returns v, f, and (along 0..1, up -1..1)"""
    m = len(path); d = np.gradient(path, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9
    up = np.array([0, 0, 1.]); s = np.cross(up, d); s /= np.linalg.norm(s, axis=1)[:, None] + 1e-9; u = np.cross(d, s)
    t = np.arange(n) / n * TAU
    v = path[:, None] + s[:, None] * (np.cos(t)[None, :, None] * ry[:, None, None]) + u[:, None] * (np.sin(t)[None, :, None] * rz[:, None, None])
    f = [[i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k] for i in range(m - 1) for k in range(n)]
    al = np.repeat(np.linspace(0, 1, m), n); side = np.tile(np.cos(t), m); upv = np.tile(np.sin(t), m)
    return v.reshape(-1, 3), f, al, side, upv
def ball(sub=10, ring=7):
    t = np.arange(sub) / sub * TAU; p = np.linspace(-math.pi / 2, math.pi / 2, ring)
    v = np.array([[math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a)] for a in p for b in t])
    f = [[i * sub + k, i * sub + (k + 1) % sub, (i + 1) * sub + (k + 1) % sub, (i + 1) * sub + k] for i in range(ring - 1) for k in range(sub)]
    return v, f
# ---- the things
def fish(L, fat, thick, back, side, belly, bend=0, m=16, n=10, tail=True, eye=True, spots=0):
    """lies on its side: length on x, back towards +y"""
    x = np.linspace(0, 1, m); w = fat * np.interp(x, [0, .05, .16, .35, .62, .82, .9, 1], [.10, .45, .82, 1, .72, .30, .24, .62 if tail else .1])
    z = thick * np.interp(x, [0, .06, .2, .4, .7, .88, 1], [.15, .55, 1, .95, .55, .18, .05])
    p = np.stack([(x - .5) * L, bend * L * (x - .5) ** 2 * 2, np.zeros(m)], 1)
    v, f, al, s, u = tube(p, w * L / 2, z * L / 2, n)
    k = np.clip(s, -1, 1)[:, None]; c = np.where(k > 0, side + (back - side) * np.clip(k * 1.5, 0, 1) ** 1.2, side + (belly - side) * np.clip(-k * 1.3, 0, 1))
    c = c * (1 - .25 * np.exp(-((al - .17) / .018) ** 2))[:, None] * (.93 + .14 * R.random((len(v), 1)))
    if spots: c = c * (1 - spots * (R.random((len(v), 1)) > .7))
    c[al > .92] *= .8; out = [(v, f, c)]
    if eye:
        b, bf = ball(8, 5); r = L * fat * .085; q = b * [r, r, r * .7] + [-.5 * L + L * .075, w[1] * L * .18, z[1] * L * .42]
        out.append((q, bf, np.where((b[:, 2:] > .55), .05, .75) * np.array([1, .97, .85])))
    return out
def put(h, parts, at, M):
    for v, f, c in parts: h.add(v @ M.T + at, f, c)
def scatter(h, make, count, tilt=.35, rise=.12, span=.62, kinds=14, z0=0, roll=.5):
    kit = [make() for _ in range(kinds)]
    for i in range(count):
        a, b = R.uniform(-span, span, 2); put(h, kit[R.integers(kinds)], np.array([a, b, z0 + rise * i / count]), rot(R.uniform(0, TAU), R.normal(0, tilt), R.normal(0, roll)))
def shrimp(L):
    a = np.linspace(0, 1, 12); t = a * 3.6; r = L * .32; p = np.stack([np.cos(t) * r, np.sin(t) * r, 0 * a], 1); w = L * .13 * np.interp(a, [0, .15, .5, .85, 1], [.35, 1, .85, .45, .8])
    v, f, al, s, u = tube(p, w, w * .75, 7); q = hexc('#e8905f') if R.random() < .75 else hexc('#eeb088'); c = q * (.82 + .3 * (np.sin(al * 45) > 0))[:, None]; c = np.where(s[:, None] > .5, c * [1.08, 1.15, 1.2], c); c[al < .1] *= .6
    out = [(v, f, c)]
    for k in range(4):
        g = R.uniform(-.6, .6); q2 = np.stack([r + np.linspace(0, 1, 4) * L * .5 * math.sin(g), -np.linspace(0, 1, 4) * L * .5, np.zeros(4)], 1); v, f, *_ = tube(q2, np.full(4, L * .012), np.full(4, L * .012), 3); out.append((v, f, hexc('#d98a63')))
    return out
def strand(L, w, cols, curl=.5):
    m = 14; a = np.linspace(0, 1, m); y = np.cumsum(np.cumsum(R.normal(0, curl, m))) / m / m; z = np.sin(a * R.uniform(2, 7) + R.uniform(0, 6)) * .02
    v, f, al, s, u = tube(np.stack([(a - .5) * L, y * L, z], 1), np.full(m, w) * R.uniform(.6, 1.3, m), np.full(m, w * .5), 5); c = cols[R.integers(len(cols))]
    return [(v, f, c * (.88 + .2 * R.random((len(v), 1))))]
def chilli():
    L = R.uniform(.22, .34); m = 14; a = np.linspace(0, 1, m); t = (a - .5) * R.uniform(-1.4, 1.4); p = np.stack([(a - .5) * L, L * .25 * np.cos(t * 2), 0 * a], 1); w = L * .085 * np.interp(a, [0, .1, .4, .8, 1], [.6, 1, .95, .5, .06]) * R.uniform(.82, 1.12, m)
    v, f, al, s, u = tube(p, w, w * .6, 9); c = [hexc('#a3140f'), hexc('#7e0f10'), hexc('#c22014')][R.integers(3)] * (.75 + .5 * R.random((len(v), 1)))
    q = np.stack([-.5 * L - np.linspace(0, .05, 4), L * .25 * np.cos(t[0] * 2) + 0 * np.linspace(0, 1, 4), 0 * np.linspace(0, 1, 4)], 1); v2, f2, *_ = tube(q, np.full(4, .005), np.full(4, .005), 5)
    return [(v, f, c), (v2, f2, hexc('#9a8448'))]
def nut(kind):
    v, f = ball(14, 10); d = v.copy()
    if kind == 'walnut':
        s = R.uniform(.030, .040); a = np.arctan2(v[:, 1], v[:, 0]); k = 1 + .16 * np.sin(a * 5 + v[:, 2] * 7) * np.cos(v[:, 2] * 9 + a * 2) - .22 * np.exp(-(v[:, 1] / .13) ** 2); d = v * [1.2, 1, .7] * k[:, None] * s; c = hexc('#c99b62') * (.45 + .6 * np.clip((k - .7) * 1.7, 0, 1))[:, None]
    elif kind == 'almond':
        s = R.uniform(.019, .024); d = v * [1.55, .85 - .0, .5]; d[:, 1] *= 1 - .45 * np.clip(v[:, 0], 0, 1); d *= s; c = hexc('#a5663a') * (.8 + .35 * np.abs(np.sin(np.arctan2(v[:, 1], v[:, 2]) * 9)))[:, None]
    elif kind == 'peanut':
        s = R.uniform(.016, .02); d = v * [1.35, .85, .8] * s; c = hexc('#e2bb84') * (.88 + .18 * R.random((len(v), 1)))
    elif kind == 'jujube':
        s = R.uniform(.026, .034); a = np.arctan2(v[:, 1], v[:, 2]); k = 1 + .09 * np.sin(a * 9 + v[:, 0] * 3) + R.normal(0, .02, len(v)); d = v * [1.35, .95, .85] * k[:, None] * s; c = hexc('#8a1d12') * (.55 + .6 * np.clip((k - .88) * 4, 0, 1))[:, None]
    else:
        s = R.uniform(.012, .015); d = v * [1.7, .8, .8]; d[:, 1:] *= (1 - .4 * np.clip(v[:, :1], 0, 1)); d *= s; c = hexc('#eed9a6') * (.9 + .12 * R.random((len(v), 1)))
    return [(d, f, c)]
def cap():
    s = R.uniform(.045, .075); n, m = 20, 8; t = np.arange(n) / n * TAU; w = 1 + .1 * np.sin(t * 3 + R.uniform(0, 6)) + .06 * np.sin(t * 7); v, c = [], []
    up = R.random() < .62
    for i in range(m):
        r = i / (m - 1); z = (.42 * (1 - r ** 2.4) - .12 * (r > .95)) * s if up else .14 * s * r ** 2; crack = R.random(n) < .3
        for k in range(n):
            v.append([math.cos(t[k]) * r * s * w[k], math.sin(t[k]) * r * s * w[k], z + R.normal(0, .012) * s]); c.append((hexc('#6e4426') * R.uniform(.6, 1.1) if not crack[k] or r < .1 else hexc('#c39a6c')) if up else hexc('#d9bd8d') * (.72 + .3 * (k % 2)))
    f = [[i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k] for i in range(m - 1) for k in range(n)]
    out = [(np.array(v), f, np.array(c))]
    if not up: p = np.stack([np.linspace(0, .4, 4) * s, 0 * np.arange(4), np.linspace(.05, .5, 4) * s], 1); a, b, *_ = tube(p, np.full(4, .16 * s), np.full(4, .16 * s), 8); out.append((a, b, hexc('#b08a5c')))
    return out
def sheetf(w, h, col, wav=.012, m=16, edge=.02):
    """flat dried leaf or squid body: a wavy grid cut to an outline"""
    a = np.linspace(-1, 1, m); X, Y = np.meshgrid(a, a, indexing='ij'); p1, p2, p3 = R.uniform(0, 6, 3)
    Z = wav * (np.sin(X * 3 + p1) + np.sin(Y * 4 + p2) + .6 * np.sin(X * 7 + Y * 5 + p3)); W = 1 + edge * np.sin(X * 9 + p1)
    v = np.stack([X * w / 2, Y * h / 2 * W, Z], -1).reshape(-1, 3); f = [[i * m + k, (i + 1) * m + k, (i + 1) * m + k + 1, i * m + k + 1] for i in range(m - 1) for k in range(m - 1)]
    return v, f, col * (.8 + .4 * R.random((len(v), 1)))
def fin(w, h, col, lean=.5):
    m = 9; a = np.linspace(0, 1, m); X, Y = np.meshgrid(a, a, indexing='ij'); top = np.interp(X, [0, .25, 1], [.55, 1, .35])
    v = np.stack([(X - .5) * w + Y * lean * h, Y * h * top, .003 * np.sin(X * 40)], -1).reshape(-1, 3); f = [[i * m + k, (i + 1) * m + k, (i + 1) * m + k + 1, i * m + k + 1] for i in range(m - 1) for k in range(m - 1)]
    return v, f, col * (.72 + .5 * (np.sin(X * 44) > 0).reshape(-1, 1)) * (.9 + .2 * R.random((m * m, 1)))
def squid(L=.42):
    m, n = 18, 11; a = np.linspace(0, 1, m); w = L * np.interp(a, [0, .06, .2, .3, .34, .6, .66], [.02, .16, .34, .36, .21, .24, .2]) if False else L * np.interp(a, [0, .08, .22, .30, .36, .8, 1], [.02, .20, .36, .30, .22, .235, .2]); body = .62 * L
    b = np.linspace(-1, 1, n); v = np.array([[(-.5 + 0) * L + a[i] * body, w[i] / 1.0 * b[k] * .95, .006 * math.sin(i * 1.1 + k) + .008 * (1 - b[k] ** 2)] for i in range(m) for k in range(n)]); f = [[i * n + k, (i + 1) * n + k, (i + 1) * n + k + 1, i * n + k + 1] for i in range(m - 1) for k in range(n - 1)]
    q = hexc('#c98a5a'); c = q * (.75 + .35 * R.random((len(v), 1))) * (1 - .22 * np.abs(np.tile(b, m))[:, None]) + .10 * (R.random((len(v), 1)) > .6); out = [(v, f, c)]
    hv, hf = ball(10, 6); out.append((hv * [L * .055, L * .07, .01] + [-.5 * L + body + L * .04, 0, .008], hf, hexc('#8f5534')))
    for k in range(9):
        s = (k - 4) / 4; t = np.linspace(0, 1, 9); p = np.stack([-.5 * L + body + L * .06 + t * L * .33 * (1.2 if k in (2, 6) else 1), s * L * (.05 + .10 * t) + .01 * np.sin(t * 6 + k), .006 + 0 * t], 1); x, y, *_ = tube(p, L * .017 * (1 - .6 * t), L * .01 * (1 - .5 * t), 6); out.append((x, y, hexc('#a8683f') * (.8 + .35 * R.random((len(x), 1)))))
    return out
# ---- materials, light, camera
def mat(rough=.55, bump=0, scale=60, spec=.4, sss=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; t.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Scale'].default_value = .02
    if bump: n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; k = t.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value = bump; k.inputs['Distance'].default_value = .01; t.links.new(n.outputs[0], k.inputs['Height']); t.links.new(k.outputs[0], b.inputs['Normal'])
    return m
def film(tint=(1, 1, 1), wrinkle=.5, scale=9, haze=.05):
    m = bpy.data.materials.new('film'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; out = N('ShaderNodeOutputMaterial'); mix = N('ShaderNodeMixShader'); tr = N('ShaderNodeBsdfTransparent'); gl = N('ShaderNodeBsdfGlossy'); fr = N('ShaderNodeFresnel'); no = N('ShaderNodeTexNoise'); bu = N('ShaderNodeBump'); ad = N('ShaderNodeMath')
    tr.inputs[0].default_value = (*tint, 1); gl.inputs['Roughness'].default_value = .12; fr.inputs[0].default_value = 1.5; no.inputs['Scale'].default_value = scale; no.inputs['Detail'].default_value = 3; no.inputs['Distortion'].default_value = 1.6; bu.inputs['Strength'].default_value = wrinkle; bu.inputs['Distance'].default_value = .05; ad.inputs[1].default_value = haze
    for a, b in ((no.outputs[0], bu.inputs['Height']), (bu.outputs[0], gl.inputs['Normal']), (bu.outputs[0], fr.inputs['Normal']), (fr.outputs[0], ad.inputs[0]), (ad.outputs[0], mix.inputs[0]), (tr.outputs[0], mix.inputs[1]), (gl.outputs[0], mix.inputs[2]), (mix.outputs[0], out.inputs[0])): t.links.new(a, b)
    return m
def stage(px, py, wide=1., look='top', power=1.):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.render.resolution_x, s.render.resolution_y = px * 2, py * 2; s.render.film_transparent = look == 'cut'; s.view_settings.view_transform = 'Standard'; s.render.threads_mode = 'FIXED'; s.render.threads = 2
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .62 * power
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(wide, wide * py / px); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o
    if look == 'front': o.location = (0, -5, 0); o.rotation_euler = (math.pi / 2, 0, 0)
    else: o.location = (0, 0, 5)
    for x, y, e, sz in ((-1.2, 1.4, 38, .5), (1.5, .3, 14, .25)):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e * power; l.size = sz; q = bpy.data.objects.new('l', l); s.collection.objects.link(q)
        q.location = (x, y, 2.4) if look != 'front' else (x, -2.4, y); d = -np.array(q.location); from mathutils import Vector; q.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
    return s
def floor(col, z=-.03, s=3):
    h = Heap(); h.add(np.array([[-s, -s, z], [s, -s, z], [s, s, z], [-s, s, z]], float), [[0, 1, 2, 3]], hexc(col)); return h.object(mat(.9))
def pillow(w, h, z, th=.05, m=40, wr=.006, mt=None):
    """clear bag lying over the goods, thin at its sealed edge"""
    a = np.linspace(-1, 1, m); X, Y = np.meshgrid(a, a, indexing='ij'); p = R.uniform(0, 6, 4); Z = z + th * ((1 - X ** 6) * (1 - Y ** 6)) ** .5 + wr * (np.sin(X * 9 + Y * 4 + p[0]) + np.sin(Y * 13 - X * 6 + p[1]) + .6 * np.sin(X * 23 + Y * 17 + p[2]))
    g = Heap(); g.add(np.stack([X * w / 2, Y * h / 2, Z], -1).reshape(-1, 3), [[i * m + k, (i + 1) * m + k, (i + 1) * m + k + 1, i * m + k + 1] for i in range(m - 1) for k in range(m - 1)], np.ones(3)); return g.object(mt or film())
JOB = {}
def job(px, py):
    def d(f): JOB[f.__name__] = (f, px, py); return f
    return d
ANCH = lambda L=.13: fish(L, .17, .11, hexc('#4f5a60'), hexc('#c2b89e'), hexc('#e4d7b6'), R.uniform(-.22, .22), 12, 8)
@job(144, 144)
def anchovy(): stage(144, 144, .8); h = Heap(); scatter(h, lambda: ANCH(R.uniform(.075, .10)), 2200, .25, .16, .46); h.object(mat(.38, 0, spec=.6)); floor('#8b8577')
@job(144, 144)
def anchovybig(): stage(144, 144, .8); h = Heap(); scatter(h, lambda: ANCH(R.uniform(.15, .2)), 800, .2, .16, .5); h.object(mat(.36, 0, spec=.6)); floor('#8b8577')
@job(144, 144)
def shrimps(): stage(144, 144, .8); h = Heap(); scatter(h, lambda: shrimp(R.uniform(.085, .12)), 1000, .5, .16, .46); h.object(mat(.45)); floor('#a35a38')
@job(144, 144)
def pollackshred(): stage(144, 144, .8); h = Heap(); q = [hexc(c) for c in ('#f0dba6', '#e6c885', '#f6ebc8', '#d9b672')]; scatter(h, lambda: strand(R.uniform(.25, .4), R.uniform(.005, .012), q, .9), 700, .12, .2, .5, 60); h.object(mat(.7)); floor('#c9a866')
@job(144, 144)
def squidshred(): stage(144, 144, .8); h = Heap(); q = [hexc(c) for c in ('#f1c890', '#eab573', '#f5dbb2', '#dca35e')]; scatter(h, lambda: strand(R.uniform(.25, .45), R.uniform(.004, .008), q, 1.3), 950, .12, .2, .5, 60); h.object(mat(.6)); floor('#b98548')
@job(144, 144)
def chillies(): stage(144, 144, .9); h = Heap(); scatter(h, chilli, 420, .25, .2, .56, 30); h.object(mat(.22, .15, 40, .6)); floor('#4d0c0a')
def nuts(kind, n, w=.6):
    stage(144, 144, w); h = Heap(); scatter(h, lambda: nut(kind), n, .5, .1, w * .56, 16); h.object(mat(.5 if kind != 'jujube' else .3, .25, 90)); floor('#5a3d22')
@job(144, 144)
def walnut(): nuts('walnut', 620)
@job(144, 144)
def almond(): nuts('almond', 1100)
@job(144, 144)
def peanut(): nuts('peanut', 1500)
@job(144, 144)
def jujube(): nuts('jujube', 700)
@job(144, 144)
def pinenut(): nuts('pine', 2600, .55)
@job(144, 144)
def shiitake(): stage(144, 144, .8); h = Heap(); scatter(h, cap, 330, .3, .16, .48, 24, roll=.3); h.object(mat(.75, .2, 80)); floor('#3d2716')
@job(144, 144)
def kelp():
    stage(144, 144, .8); h = Heap()
    for i in range(46): put(h, [sheetf(R.uniform(.22, .34), R.uniform(.12, .17), [hexc('#2e3a22'), hexc('#3e4628'), hexc('#22281b'), hexc('#59603f')][R.integers(4)], .01)], np.array([*R.uniform(-.45, .45, 2), i * .006]), rot(R.normal(0, .35) + (i % 2) * .2, R.normal(0, .06), R.normal(0, .06)))
    h.object(mat(.45, .4, 30)); floor('#1c2016')
def bag(fill, tint=(1, 1, 1), px=144, py=112, card='#e9e4d6', th=.06):
    stage(px, py, 1.0); w, hh = 1.0, py / px; h = Heap(); fill(h, w, hh); h.object(mat(.45)); floor(card, -.01); pillow(w * .99, hh * .98, .12, th * 1.3, wr=.006, mt=film(tint, .5, 6, .0))
    # the welded edge of the bag
    e = Heap()
    for x, y, a, b in ((0, hh / 2, w, .022), (0, -hh / 2, w, .022)): e.add(np.array([[x - a, y - b, .13], [x + a, y - b, .13], [x + a, y + b, .13], [x - a, y + b, .13]]), [[0, 1, 2, 3]], hexc('#dfe3e2'))
    e.object(mat(.25))
def spread(make, n, tilt=.2):
    def f(h, w, hh):
        kit = [make() for _ in range(18)]
        for i in range(n): put(h, kit[R.integers(18)], np.array([R.uniform(-w, w) * .47, R.uniform(-hh, hh) * .46, .07 * i / n]), rot(R.uniform(0, TAU), R.normal(0, tilt), R.normal(0, tilt)))
    return f
@job(144, 112)
def bagpollack(): bag(spread(lambda: strand(R.uniform(.3, .5), R.uniform(.008, .016), [hexc(c) for c in ('#f0dba6', '#e6c885', '#f6ebc8')], .9), 600, .1))
@job(144, 112)
def baganchovy(): bag(spread(lambda: ANCH(R.uniform(.13, .17)), 900), card='#cfd3cf')
@job(144, 112)
def bagshrimp(): bag(spread(lambda: shrimp(R.uniform(.12, .16)), 620, .4))
@job(144, 112)
def bagred(): bag(spread(lambda: strand(R.uniform(.25, .4), R.uniform(.009, .016), [hexc(c) for c in ('#b5301a', '#cf4a22', '#8e2314')], 1.2), 700, .1))
@job(144, 112)
def bagsquid():
    def f(h, w, hh):
        for i in range(5): put(h, squid(.98), np.array([0, (i - 2) * .11, .012 * i]), rot((i % 2) * math.pi + R.normal(0, .05)))
    bag(f)
@job(144, 112)
def bagjwipo():
    def f(h, w, hh):
        for i in range(16):
            v, fc, c = sheetf(.36, .27, hexc('#d08b4e'), .006, 14); x, y = v[:, 0] / .18, v[:, 1] / .135; k = np.sqrt(np.clip(1 - .5 * x * x, 0, 1)); v[:, 1] *= k; v[:, 0] *= np.sqrt(np.clip(1 - .5 * y * y, 0, 1)); put(h, [(v, fc, c)], np.array([-.36 + (i % 4) * .24 + R.normal(0, .02), -.26 + (i // 4) * .17, .004 * i]), rot(R.normal(0, .3)))
    bag(f)
@job(144, 112)
def bagmushroom(): bag(spread(lambda: [(v * 1.5, f, c) for v, f, c in cap()], 170, .3))
@job(144, 112)
def bagkelp():
    def f(h, w, hh):
        for i in range(12): put(h, [sheetf(.9, .16, [hexc('#26301d'), hexc('#3b4327'), hexc('#1b2016')][i % 3], .012)], np.array([0, -.33 + i * .06, .005 * i]), rot(R.normal(0, .06)))
    bag(f)
@job(160, 120)
def laver():
    """a bundle of a hundred sheets of laver with its paper band"""
    stage(160, 120, 1.); h = Heap(); 
    for i in range(7): h.add(*[x if k != 0 else x + np.array([R.normal(0, .006), R.normal(0, .006), i * .012]) for k, x in enumerate(sheetf(.98, .73, hexc('#15191a') if i % 2 else hexc('#1d2422'), .004, 40, .004))])
    h.object(mat(.33, .7, 45, .7)); floor('#111111'); pillow(1.0, .75, .085, .015, wr=.004, mt=film((1, 1, 1), .6, 6, .03))
@job(192, 64)
def hwangtae(): # a whole dried pollack, for the bundles that hang
    stage(192, 64, 1.02, 'cut'); h = Heap(); put(h, fish(1., .22, .14, hexc('#8d6a3a'), hexc('#d3aa66'), hexc('#ecd6a2'), .03, 40, 24, spots=.12), np.zeros(3), np.eye(3))
    for x, y, w, q, k in ((-.10, .085, .2, .06, 1), (.14, .055, .2, .045, 1), (.0, -.09, .1, .05, -1), (.18, -.045, .16, .045, -1)): v, f, c = fin(w, q, hexc('#b58d50')); v[:, 1] *= k; put(h, [(v, f, c)], np.array([x, y, .02]), np.eye(3))
    h.object(mat(.55, .5, 26))
@job(192, 64)
def gulbi(): # five yellow corvinas tied to a straw cord in a net bag, as they hang there (Kyunghyang weekly, June 2022). The knot is on the left
    stage(192, 64, 1.02, 'cut'); n = 60; t = np.linspace(0, 1, n); half = np.interp(t, [0, .05, .10, .16, .26, .8, .93, 1], [.085, .06, .022, .075, .138, .150, .128, .06]); half = half * (1 + .03 * np.sin(t * 40)); u = np.linspace(-1, 1, 24)
    def bagside(z, col): X = np.repeat((t - .5)[:, None], 24, 1); Y = half[:, None] * u[None]; Z = z * np.sqrt(np.clip(1 - (u[None] * .98) ** 2, 0, 1)) + .006 * np.sin(X * 60 + Y * 45); return np.stack([X, Y, Z], -1).reshape(-1, 3), [[a * 24 + k, (a + 1) * 24 + k, (a + 1) * 24 + k + 1, a * 24 + k + 1] for a in range(n - 1) for k in range(23)], hexc(col)
    h = Heap(); h.add(*bagside(-.05, '#979282'))
    for i in range(5): put(h, fish(.335, .36, .22, hexc('#565a5f'), hexc('#e2dfd4'), hexc('#d8bf74'), .05, 30, 20, spots=.1), np.array([-.24 + i * .155, 0, .02 + .012 * i]), rot(math.radians(118) + R.normal(0, .05)))
    q = np.linspace(-.36, .46, 40); h.add(*tube(np.stack([q, .007 * np.sin(q * 70), np.full(40, .115)], 1), np.full(40, .012), np.full(40, .012), 8)[:2], hexc('#efe2bd'))
    for i in range(5): h.add(*tube(np.stack([np.full(6, -.24 + i * .155) + np.linspace(-.03, .03, 6), np.linspace(-.045, .045, 6), np.full(6, .11)], 1), np.full(6, .009), np.full(6, .006), 6)[:2], hexc('#e8d7a6'))
    h.object(mat(.35, .4, 45, .6))
    m = Heap() # threads of the net
    for i in range(13):
        for d in (-1, 1):
            a = np.linspace(-1, 1, 14); x = -.42 + i * .077 + a * .10 * d; y = a * np.interp(x + .5, t, half); k = (x > -.42) & (x < .49)
            if k.sum() > 3: m.add(*tube(np.stack([x[k], y[k], .136 * np.sqrt(np.clip(1 - (a[k] * .98) ** 2, 0, 1)) + .004], 1), np.full(k.sum(), .0006), np.full(k.sum(), .0006), 4)[:2], hexc('#e6e2d4'))
    m.object(mat(.5))
# ---- salted seafood in steel pans, as sold from the middle row (Kyunghyang weekly, June 2022)
def sauced(make, n, floorcol, wide=.8, tilt=.25, kinds=24): stage(96, 64, wide); h = Heap(); scatter(h, make, n, tilt, .12, .5, kinds, roll=.2); h.object(mat(.13, .12, 70, .8)); floor(floorcol)
@job(96, 64)
def roe(): # pollack roe
    def sac(): b, f = ball(14, 9); L = R.uniform(.12, .17); b = b * [L, L * .34, L * .28]; b[:, 1] += .25 * b[:, 0] ** 2 / L; c = hexc(['#c93a2a', '#d9553c', '#b92a22', '#de6b4e'][R.integers(4)]); return [(b, f, c * (.88 + .2 * R.random((len(b), 1))))]
    stage(96, 64, .95); h = Heap(); kit = [sac() for _ in range(16)]
    for i in range(150): put(h, kit[R.integers(16)], np.array([R.uniform(-.55, .55), R.uniform(-.4, .4), .1 * i / 150]), rot(R.normal(.5, .28), R.normal(0, .1)))
    h.object(mat(.12, .1, 60, .8, .15)); floor('#7d1712')
@job(96, 64)
def changnan(): q = [hexc(c) for c in ('#c43a1d', '#d9552b', '#a92716', '#e0703c')]; sauced(lambda: strand(R.uniform(.12, .22), R.uniform(.016, .026), q, 1.6), 520, '#7a1a0e')
@job(96, 64)
def saeujeot(): sauced(lambda: [(v, f, np.clip(np.asarray(c) * .25 + hexc('#e6b9a6') * .75, 0, 1)) for v, f, c in shrimp(R.uniform(.07, .10))], 900, '#c69a88', .8, .4)
@job(96, 64)
def myeolchijeot(): sauced(lambda: [(v, f, np.asarray(c) * .45 + hexc('#6d4a35') * .45) for v, f, c in ANCH(R.uniform(.16, .22))], 420, '#4f3324')
# ---- Bangsan: seen from the front
def fbox(h, x, z, w, t, d, col, y=0):
    v = np.array([[x + a * w / 2, y + b * d / 2, z + c * t] for a in (-1, 1) for b in (-1, 1) for c in (0, 1)]); h.add(v, [[0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6], [1, 3, 7, 5], [0, 4, 6, 2]], col)
def roll(h, x, z, r, l, col, y=0, n=20, axis='z'):
    t = np.linspace(0, 1, 2); p = np.stack([0 * t + x, 0 * t + y, z + t * l], 1) if axis == 'z' else np.stack([0 * t + x, y - l / 2 + t * l, 0 * t + z], 1)
    a = np.arange(n) / n * TAU
    if axis == 'z': v = np.array([[x + r * math.cos(q), y + r * math.sin(q), z + k * l] for k in (0, 1) for q in a])
    else: v = np.array([[x + r * math.cos(q), y - l / 2 + k * l, z + r * math.sin(q)] for k in (0, 1) for q in a])
    h.add(v, [[k, (k + 1) % n, n + (k + 1) % n, n + k] for k in range(n)] + [list(range(n)), list(range(n, 2 * n))][0:0], col)
    for k in (0, 1):
        c = v[k * n:(k + 1) * n].mean(0); m = np.vstack([v[k * n:(k + 1) * n], c + (v[k * n:(k + 1) * n] - c) * .3, c + (v[k * n:(k + 1) * n] - c) * .3 + ([0, .05, 0] if axis != 'z' else [0, 0, -.05])]); f = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [[n + i, n + (i + 1) % n, 2 * n + (i + 1) % n, 2 * n + i] for i in range(n)]
        h.add(m, f, np.vstack([np.tile(np.asarray(col) * .5 + .45, (n, 1)), np.tile(hexc('#b28d5f'), (n, 1)), np.tile(hexc('#3c2f22'), (n, 1))]))
def shop(px, py, W, H, fill, back='#cfcdc4', depth=1.7, lamp=30):
    """a shop seen into from its open front, with walls, floor and ceiling lamps"""
    s = stage(px, py, W, 'front', .55); c = s.camera.data; c.type = 'PERSP'; c.sensor_width = 36; D = 3.2; s.camera.location = (0, -D, .1); c.lens = 36 * D / W; k = Heap()
    x, z = W / 2, H / 2
    for q, col in (([[-x, depth, -z], [x, depth, -z], [x, depth, z], [-x, depth, z]], back), ([[-x, 0, -z], [-x, depth, -z], [-x, depth, z], [-x, 0, z]], back), ([[x, 0, -z], [x, 0, z], [x, depth, z], [x, depth, -z]], back), ([[-x, 0, -z], [x, 0, -z], [x, depth, -z], [-x, depth, -z]], '#6d6a63'), ([[-x, 0, z], [-x, depth, z], [x, depth, z], [x, 0, z]], '#dedcd4')): k.add(np.array(q, float), [[0, 1, 2, 3]], hexc(col))
    k.object(mat(.8), False); h = Heap(); fill(h, W, H, depth); h.object(mat(.45, .05, 30), False)
    for y in (.45, 1.2):
        l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = W * .7; l.size_y = .08; l.energy = lamp; q = bpy.data.objects.new('l', l); q.location = (0, y, z - .06); s.collection.objects.link(q)
    return s
def rack(h, W, H, y, rows, fill, col='#b9bcbd'):
    n = len(rows)
    for i in range(n + 1): fbox(h, 0, -H / 2 + .12 + i * (H - .3) / n, W * .96, .02, .34, hexc(col), y)
    for x in (-W * .48, -W * .16, W * .16, W * .48): fbox(h, x, -H / 2, .025, H - .16, .03, hexc(col), y - .17)
    for i, r in enumerate(rows): fill(r, -H / 2 + .14 + i * (H - .3) / n, (H - .3) / n - .05)
BRIGHT = ['#d23a34', '#e8b32c', '#2b74b8', '#2e9a5a', '#e58aa8', '#f3f0e6', '#7b5aa6', '#ef8a2c', '#58b9cb', '#222629', '#c9ccd0', '#8a5a34']
def pick(a): return hexc(a[R.integers(len(a))]) * R.uniform(.85, 1.08)
@job(224, 176)
def inbox(): # boxes and paper bags
    def f(h, W, H, D):
        def row(r, z, t):
            x = -W * .46
            while x < W * .42:
                w = R.uniform(.12, .34); e = R.uniform(.55, 1) * t; c = pick(['#b98a56', '#c79a66', '#a87a48', '#efece2', '#c79a66', '#dfd8c8'] if r else BRIGHT); k = R.integers(1, 5)
                for j in range(k): fbox(h, x + w / 2, z + j * e / k, w * .96, e / k * .94, .3, c * R.uniform(.92, 1.05), D - .3 + R.uniform(-.03, .03))
                x += w + .012
        rack(h, W, H, D - .3, [1, 0, 1, 1, 0], row)
        for i in range(9): w = R.uniform(.3, .5); fbox(h, -W * .36 + (i % 3) * .5, -H / 2 + (i // 3) * .3, w, .28, .4, pick(['#b98a56', '#c79a66', '#a87a48']), D - .95 + R.uniform(-.1, .1))
        for i in range(8): fbox(h, W * .3 + R.uniform(-.02, .02), -H / 2 + i * .06, .55, .055, .5, pick(['#c79a66', '#b98a56']), .7)
    shop(224, 176, 3.2, 2.5, f)
@job(224, 176)
def invinyl(): # rolls of film, bags on shelves
    def f(h, W, H, D):
        def row(r, z, t):
            x = -W * .46
            while x < W * .45:
                if r: q = t * R.uniform(.36, .48); roll(h, x + q, z + q, q, .34, pick(['#e8eef0', '#dfe8ea', '#cfe0ee', '#f4f4ef', '#9fc3df', '#cfe6cf', '#f0d9d9', '#e2c23a']), D - .3, 18, 'y'); x += 2 * q + .01
                else:
                    w = R.uniform(.14, .26); c = pick(BRIGHT + ['#f4f4ef'] * 6)
                    for j in range(R.integers(4, 9)): fbox(h, x + w / 2, z + j * .026, w * .95, .022, .28, c * R.uniform(.9, 1.06), D - .3 + R.uniform(-.02, .02))
                    x += w + .015
        rack(h, W, H, D - .3, [1, 0, 1, 0, 1], row)
        for i in range(12): roll(h, -W * .42 + i * .13, -H / 2, .06, R.uniform(.8, 1.3), pick(['#e8eef0', '#dfe8ea', '#a8cbe6', '#f4f4ef', '#d8e8d0']), D - .75 + (i % 2) * .1)
        for i in range(9): w = .4; fbox(h, W * .3, -H / 2 + i * .07, w, .065, .4, pick(['#f3f3ee', '#dfe8ea', '#b9d6ea']), .6)
    shop(224, 176, 3.2, 2.5, f)
@job(224, 176)
def inpaper(): # wallpaper: racks of rolls seen from their ends, sample books
    def f(h, W, H, D):
        tone = ['#e9e2d3', '#d8cdb8', '#c9d3cf', '#b7c0c6', '#e6d6cf', '#cfc0a6', '#f1eee6', '#8f9a8b', '#a88f77', '#dcd9d2', '#6f7c88']
        for i in range(13):
            for j in range(24): roll(h, -W * .47 + j * .128 + (i % 2) * .03, -H / 2 + .1 + i * .115 + .055, .052, .5, pick(tone), D - .35, 14, 'y')
        for j in range(6): fbox(h, -W * .4 + j * .52, H * .24, .44, .02, .3, hexc('#8a6a44'), D - .3); fbox(h, -W * .4 + j * .52, H * .26, .4, .3, .05, pick(tone), D - .2)
        for i in range(10): fbox(h, W * .3, -H / 2 + .5 + i * .035, .5, .03, .38, pick(BRIGHT + tone * 2), .75)
        fbox(h, W * .3, -H / 2, .6, .5, .45, hexc('#7a5c3c'), .75)
    shop(224, 176, 3.2, 2.5, f, '#e4dfd3')
@job(224, 176)
def inbake(): # baking tins, moulds, jars of sprinkles, bags of flour
    def f(h, W, H, D):
        def row(r, z, t):
            x = -W * .46
            while x < W * .45:
                if r == 0:
                    q = R.uniform(.05, .11); k = R.integers(2, 6)
                    for j in range(k): roll(h, x + q, z + j * .05, q, .045, hexc('#c9ccd0') * R.uniform(.8, 1.05) if R.random() < .75 else pick(['#c9a04a', '#b8603a', '#33363a']), D - .3)
                    x += 2 * q + .02
                elif r == 1: roll(h, x + .045, z, .042, t * R.uniform(.5, .62), pick(BRIGHT), D - .34); roll(h, x + .045, z + t * .6, .043, .02, hexc('#f3f3ee'), D - .34); x += .098
                else: w = R.uniform(.16, .24); fbox(h, x + w / 2, z, w * .94, t * R.uniform(.6, .85), .2, pick(['#f3efe4', '#e9dcc0', '#d9b98a', '#f3efe4', '#c9443a', '#3a6ea8', '#6a4226']), D - .3); x += w + .01
        rack(h, W, H, D - .3, [2, 0, 1, 0, 1], row, '#e8e8e4')
        for i in range(6): fbox(h, -W * .3 + (i % 2) * .42, -H / 2 + (i // 2) * .17, .4, .16, .55, hexc('#efe7d4') * R.uniform(.9, 1), .7)
        for i in range(5): roll(h, W * .28, -H / 2 + .5 + i * .06, .17 - i * .015, .055, hexc('#c4c8cc'), .7)
        fbox(h, W * .28, -H / 2, .6, .5, .45, hexc('#d9d4c8'), .7)
    shop(224, 176, 3.2, 2.5, f, '#efece4')
@job(224, 176)
def indried(): # behind the stalls of the dried fish market: boards full of clear packs and jars to the ceiling, strips of small packs on hooks, a fridge
    def f(h, W, H, D):
        def row(r, z, t):
            x = -W * .47
            while x < W * .24:
                if r == 1: roll(h, x + .055, z, .05, t * .7, pick(['#c98a4a', '#a8552c', '#d9b070', '#7a3a1e', '#e0c08a', '#8a5a34']), D - .34, 12); roll(h, x + .055, z + t * .7, .053, .03, pick(['#c9372c', '#e8e8e4', '#2f7a4a', '#d9a92c']), D - .34, 12); x += .114
                elif r == 2:
                    w = R.uniform(.1, .15); c = pick(['#e6d3a8', '#d9b98a', '#c98a4a', '#a8552c', '#efe6cf', '#3b3a26', '#c9644a', '#e0c08a'])
                    for j in range(2): fbox(h, x + w / 2, z + j * t * .46, w * .92, t * .42, .06, c * R.uniform(.88, 1.06), D - .42 + R.uniform(-.02, .02)); fbox(h, x + w / 2, z + j * t * .46 + t * .34, w * .9, t * .08, .065, pick(['#c9372c', '#f3f1e8', '#2f6ea8', '#d9a92c', '#2f7a4a']), D - .42)
                    x += w + .01
                else: w = R.uniform(.18, .32); k = R.integers(1, 4); e = t * R.uniform(.7, .98); [fbox(h, x + w / 2, z + j * e / k, w * .96, e / k * .96, .3, pick(['#c79a66', '#efece2', '#c79a66', '#b98a56', '#e0b03a', '#c9372c', '#d9b98a']), D - .3) for j in range(k)]; x += w + .006
        rack(h, W * .74, H, D - .3, [0, 2, 1, 2, 2, 0], lambda r, z, t: row(r, z, t), '#9a9d9a')
        fbox(h, W * .36, -H / 2, .78, 2.0, .6, hexc('#dfe3e4'), D - .4); fbox(h, W * .36, H / 2 - .42, .7, .3, .5, hexc('#c79a66'), D - .4)
        for i in range(5):
            for j in range(6): fbox(h, W * .36 - .3 + j * .12, -H / 2 + .2 + i * .34, .11, R.uniform(.16, .27), .05, pick(['#e8dcc0', '#c98a4a', '#9a3a24', '#dfe3e2', '#3b4327', '#c9372c', '#d9b070']), D - .73)
        for i in range(12): fbox(h, -W * .38 + (i % 5) * .4, -H / 2 + (i // 5) * .25, .37, .24, .34, pick(['#c79a66', '#efece2', '#c79a66', '#b98a56', '#e0b03a']), .55 + R.uniform(-.08, .08))
    shop(224, 176, 3.2, 2.5, f, '#d9d5c6', lamp=34)
@job(224, 176)
def inred(): # ginseng shop: white shelves full of red and gold gift boxes and jars, rows of tubes on the ceiling
    def f(h, W, H, D):
        def row(r, z, t):
            x = -W * .47
            while x < W * .47:
                if r: q = R.uniform(.035, .05); roll(h, x + q, z, q * .95, t * R.uniform(.5, .66), pick(['#9a4a1c', '#7a2c14', '#c98a3a', '#5a1e12']), D - .34, 12); roll(h, x + q, z + t * .66, q, .03, pick(['#d9a92c', '#c9372c', '#efe9d8']), D - .34, 12); x += 2 * q + .008
                else:
                    w = R.uniform(.12, .3); k = R.integers(1, 4); c = pick(['#b81e28', '#c42a2e', '#a3151f', '#d8b04a', '#8a1220', '#e8dcc0', '#c42a2e']); e = t * R.uniform(.62, .94)
                    for j in range(k): fbox(h, x + w / 2, z + j * e / k, w * .95, e / k * .95, .28, c * R.uniform(.92, 1.06), D - .3 + R.uniform(-.02, .02)); fbox(h, x + w / 2, z + (j + .4) * e / k, w * .5, e / k * .2, .02, pick(['#e8c86a', '#f3ead0']), D - .46)
                    x += w + .006
        rack(h, W, H, D - .3, [0, 0, 1, 0, 1, 0], row, '#f0efea')
        for y in (.3, .62, .94, 1.26):
            for x in (-.32, .32): fbox(h, x * W * .72, H / 2 - .05, .95, .025, .04, np.array([6., 6., 6.]), y)
        fbox(h, -W * .2, -H / 2, 1.5, .62, .42, hexc('#e9e4d8'), .62)
        for i in range(12): fbox(h, -W * .2 - .66 + i * .12, -H / 2 + .62, .11, R.uniform(.12, .26), .2, pick(['#b81e28', '#d8b04a', '#8a1220', '#c42a2e']), .62)
    shop(224, 176, 3.2, 2.5, f, '#efeee8', lamp=34)
@job(224, 176)
def instock(): # a store crammed to the ceiling: clear packs on boards, cartons in towers, hanging bags
    def f(h, W, H, D):
        def row(r, z, t):
            x = -W * .47
            while x < W * .47:
                w = R.uniform(.16, .3); k = R.integers(2, 6); e = t * R.uniform(.7, 1.02); c = pick(['#d9b98a', '#c98a4a', '#e6d3a8', '#a8552c', '#efe6cf', '#3b3a26', '#b9a98a', '#d98a5a'] if r else ['#c79a66', '#efece2', '#b98a56', '#2f6ea8', '#c79a66', '#d9b98a', '#c9372c', '#c79a66'])
                for j in range(k): fbox(h, x + w / 2 + R.uniform(-.01, .01), z + j * e / k, w * .97, e / k * (.86 if r else .96), .3, c * R.uniform(.86, 1.08), D - .3 + R.uniform(-.04, .04))
                x += w + .004
        rack(h, W, H, D - .3, [0, 1, 1, 1, 0], row, '#8a6a46')
        for s in (-1, 1):
            for i in range(4):
                z = -H / 2
                while z < H * (.34 - i * .06): e = R.uniform(.2, .3); fbox(h, s * (W * .43 - R.uniform(0, .03)), z, .42, e * .97, .36, pick(['#c79a66', '#b98a56', '#efece2', '#c79a66', '#2f6ea8', '#a87a48']), D - .75 - i * .3); z += e
        for i in range(9): x = -W * .3 + i * .22; z = -H / 2; e = R.uniform(.3, .62); fbox(h, x, z, .2, e, .3, pick(['#e6d3a8', '#d9b98a', '#efe6cf', '#c98a4a', '#c79a66']), .75 + R.uniform(-.05, .05))
    shop(224, 176, 3.2, 2.5, f, '#c9bfa8', lamp=26)
@job(224, 176)
def incase(): # white tiled shop with a lit glass case of pans, scales and a board of wares
    def f(h, W, H, D):
        for i in range(11):
            for j in range(16): fbox(h, -W / 2 + .1 + j * .2, -H / 2 + i * .23, .194, .224, .01, hexc('#eceeea') * R.uniform(.95, 1.02), D - .01)
        fbox(h, -W * .05, -H / 2, W * .84, .62, .5, hexc('#d5d9da'), .55); fbox(h, -W * .05, -H / 2 + .2, W * .84, .16, .02, hexc('#b8242c'), .29)
        for j in range(2):
            for i in range(9): fbox(h, -W * .05 - 1.18 + i * .295, -H / 2 + .64 + j * .22, .27, .05, .3, hexc('#c2c7c9'), .5 + j * .2); [fbox(h, -W * .05 - 1.18 + i * .295 + R.uniform(-.09, .09), -H / 2 + .68 + j * .22, R.uniform(.05, .11), .05, .08, pick(['#b0342c', '#c25a44', '#8f2a22', '#d98a6a', '#c9a25a', '#3d5a30', '#b0342c']), .42 + j * .2 + R.uniform(0, .14)) for _ in range(9)]
        fbox(h, -W * .05, -H / 2 + 1.14, W * .84, .03, .5, hexc('#e6e9ea'), .55); fbox(h, W * .2, -H / 2 + 1.17, .34, .2, .26, hexc('#d9dcdc'), .5); fbox(h, W * .2, -H / 2 + 1.37, .26, .1, .03, hexc('#20342a'), .42)
        fbox(h, W * .36, -H / 2, .62, 1.95, .5, hexc('#e8ebec'), D - .3); fbox(h, W * .36 - .29, -H / 2 + .8, .02, .5, .03, hexc('#8c9294'), D - .57)
        fbox(h, -W * .22, .22, 1.3, .5, .03, hexc('#f4f2ea'), D - .05)
        for i in range(5): fbox(h, -W * .22 + (i % 2 - .5) * .6, .62 - (i // 2) * .16, .42, .05, .01, pick(['#b8242c', '#22409a', '#2b2b2b']), D - .08)
    shop(224, 176, 3.2, 2.5, f, '#eceeea', lamp=36)
@job(96, 160)
def bubble(): # a standing roll of bubble wrap, flat picture that is wrapped round a cylinder
    stage(96, 160, 1.); h = Heap(); v, f = ball(10, 6)
    for i in range(23):
        for j in range(40): h.add(v * [.02, .02, .010] + [-.5 + i * .046 + (j % 2) * .023, -.85 + j * .043, 0], f, hexc('#dfe9ec'))
    h.object(mat(.12, spec=.9)); floor('#b9c8cd', 0); pillow(1.3, 1.9, .012, 0, wr=.012, mt=film((.97, 1, 1), .7, 4, .1))
@job(96, 160)
def filmroll():
    stage(96, 160, 1.); h = Heap(); h.add(*sheetf(1.4, 2., hexc('#e7ecec'), .004, 30)); h.object(mat(.5)); pillow(1.3, 1.9, .03, 0, wr=.012, mt=film((.96, .98, 1), .9, 5, .16))
@job(96, 64)
def cloth(): # a tarpaulin pulled over a table, white: the market tints it
    stage(96, 64, 1.); a = np.linspace(-1, 1, 160); X, Y = np.meshgrid(a, a, indexing='ij'); Z = 0 * X
    for k in range(16): # creases that run between points where the cloth is held
        x0, y0, t = R.uniform(-1.1, 1.1), R.uniform(-1.1, 1.1), R.normal(.5, .5); u = (X - x0) * math.cos(t) + (Y - y0) * math.sin(t); v = -(X - x0) * math.sin(t) + (Y - y0) * math.cos(t); Z += R.uniform(.012, .035) * np.exp(-(v / R.uniform(.03, .10)) ** 2) * np.exp(-(u / R.uniform(.5, 1.2)) ** 2)
    h = Heap(); m = 160; h.add(np.stack([X * .55, Y * .4, Z], -1).reshape(-1, 3), [[i * m + k, (i + 1) * m + k, (i + 1) * m + k + 1, i * m + k + 1] for i in range(m - 1) for k in range(m - 1)], hexc('#e6e6e6')); h.object(mat(.35, .15, 60, .6))
@job(112, 96)
def bagrack(): # clothes bags and pouches on hooks
    stage(112, 96, 1., 'front'); h = Heap(); fbox(h, 0, -1, 3, 2, .02, hexc('#3b3d3f'), .3)
    for j in range(3):
        fbox(h, 0, .37 - j * .29, 1.1, .012, .012, hexc('#d9dcdd'), 0)
        for i in range(14): x = -.47 + i * .072; c = pick(BRIGHT); fbox(h, x + R.normal(0, .004), .13 - j * .29 + R.uniform(-.01, .02), .062, .23, .02, c, R.uniform(-.03, .03)); fbox(h, x, .2 - j * .29, .035, .06, .003, hexc('#f3f3ee'), -.045)
    h.object(mat(.35)); 
for name, (f, px, py) in JOB.items():
    if ONLY and name not in ONLY: continue
    R = np.random.default_rng(zlib.crc32(name.encode())); f(); s = bpy.context.scene; s.render.image_settings.file_format = 'PNG'; s.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
