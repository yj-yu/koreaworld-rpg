#!/usr/bin/env python3
"""Seafood of the fish market, modelled and rendered from above (or from the side, in a tank) for the picture sheet of public/markets/noryangjin.

  PYTHONPATH=<bpy> python3 scripts/blender/gen_noryangjin_seafood.py OUT_DIR [name ...]

Writes OUT_DIR/<name>.png and OUT_DIR/<name>.json (relief: 17 x 13 heights in metres, far edge first, only for heaps). Everything is made here
from curves and noise after looking at photographs of the market; no photograph is used as a picture. Sizes are those of the real animals.
"""
import bpy, json, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix, noise
pi, sin, cos = math.pi, math.sin, math.cos
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); ONLY = sys.argv[2:]
R = random.Random(5)

def lin(h):
    c = [(h >> s & 255) / 255 for s in (16, 8, 0)]; return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)
def mix(a, b, k): k = max(0, min(1, k)); return tuple(x + (y - x) * k for x, y in zip(a, b))
def step(a, b, x): k = max(0, min(1, (x - a) / (b - a))) if a != b else float(x > a); return k * k * (3 - 2 * k)
def nz(p, s=1., o=0): return noise.noise(Vector((p[0] * s + o, p[1] * s + o * 1.7, p[2] * s - o)))

# ---- materials: the colours sit on the corners, a fine bump on top
MATS = {}
def mat(name, rough=.3, bump=0., scale=400., kind='noise', sss=0., trans=0., coat=.0, metal=0.):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
    t.links.new(a.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in (('Subsurface Weight', sss), ('Transmission Weight', trans), ('Coat Weight', coat)):
        if k in b.inputs: b.inputs[k].default_value = v
    if sss: b.inputs['Subsurface Radius'].default_value = (.01, .005, .003)
    if bump:
        n = t.nodes.new('ShaderNodeTexVoronoi' if kind == 'scale' else 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; g = t.nodes.new('ShaderNodeTexCoord'); t.links.new(g.outputs['Object'], n.inputs['Vector'])
        u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .002; t.links.new(n.outputs[0], u.inputs['Height']); t.links.new(u.outputs['Normal'], b.inputs['Normal'])
    MATS[name] = m; return m

class Mesh:
    def __init__(s): s.v = []; s.c = []; s.f = []
    def rings(s, rings, cols, close=True, cap=True):
        """rings: lists of points of one length; cols: the colour of each"""
        n = len(rings[0]); b = len(s.v)
        for r, c in zip(rings, cols): s.v += [tuple(p) for p in r]; s.c += c
        for i in range(len(rings) - 1):
            for j in range(n if close else n - 1): k = (j + 1) % n; s.f.append((b + i * n + j, b + i * n + k, b + (i + 1) * n + k, b + (i + 1) * n + j))
        if cap and close: s.f.append(tuple(b + j for j in range(n))[::-1]); s.f.append(tuple(b + (len(rings) - 1) * n + j for j in range(n)))
    def tube(s, pts, rad, col, n=8, flat=1.):
        P = [Vector(p) for p in pts]; rings, cols = [], []; up = Vector((0, 0, 1))
        for i, p in enumerate(P):
            d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]); d = d.normalized() if d.length > 1e-9 else Vector((1, 0, 0)); a = d.cross(up); a = a.normalized() if a.length > 1e-4 else Vector((0, 1, 0)); b = a.cross(d); t = i / (len(P) - 1); r = rad(t)
            ring = [p + a * cos(2 * pi * j / n) * r + b * sin(2 * pi * j / n) * r * flat for j in range(n)]; rings.append(ring); cols.append([col(t, j / n, q) for j, q in enumerate(ring)])
        s.rings(rings, cols)
    def ball(s, c, r, col, n=16, m=10, dent=None):
        rings, cols = [], []
        for i in range(m + 1):
            a = pi * (i + .02) / (m + .04); ring = []
            for j in range(n):
                b = 2 * pi * j / n; d = Vector((sin(a) * cos(b), sin(a) * sin(b), cos(a))); k = 1 + (dent(d) if dent else 0); ring.append(Vector(c) + Vector((d.x * r[0], d.y * r[1], d.z * r[2])) * k)
            rings.append(ring); cols.append([col((q - Vector(c)), q) for q in ring])
        s.rings(rings, cols)
    def sheet(s, a, b, col, thick=.0006):
        """a fin between two lines of points"""
        n = len(a); base = len(s.v)
        for o in (thick, -thick):
            for p in a: s.v.append((p[0], p[1], p[2] + o)); s.c.append(col(0, p))
            for p in b: s.v.append((p[0], p[1], p[2] + o)); s.c.append(col(1, p))
        for o in (0, 2 * n):
            for i in range(n - 1): f = (base + o + i, base + o + i + 1, base + o + n + i + 1, base + o + n + i); s.f.append(f if o == 0 else f[::-1])
    def make(s, name, m):
        d = bpy.data.meshes.new(name); d.from_pydata([tuple(p) for p in s.v], [], s.f); d.validate(clean_customdata=False); a = d.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.array([(*c[:3], 1) for c in s.c], dtype=np.float32).ravel())
        for p in d.polygons: p.use_smooth = True
        d.materials.append(m); return d

def put(data, x, y, z, yaw=0, pitch=0, roll=0, k=1.):
    o = bpy.data.objects.new(data.name, data); bpy.context.scene.collection.objects.link(o); o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'Y') @ Matrix.Rotation(roll, 4, 'X') @ Matrix.Diagonal((*(k if isinstance(k, tuple) else (k, k, k)), 1)); return o

# ---- animals
def fish(name, L, H, T, back, side, belly, pattern=None, fins=None, rough=.22, shape=None, m=None, bend=0., tail=1., eye=.016):
    """lies on its side: length along x, back towards +y, looking to +x"""
    P = shape or [(0, .10), (.06, .11), (.16, .20), (.32, .40), (.48, .50), (.62, .50), (.76, .43), (.88, .30), (.95, .19), (1, .05)]; M = Mesh(); N, K = 88, 40; back, side, belly = map(lin, (back, side, belly)); fins = lin(fins) if fins else back; o = R.random() * 90
    def half(t):
        for (a, u), (b, w) in zip(P, P[1:]):
            if t <= b: k = (t - a) / (b - a); return u + (w - u) * k * k * (3 - 2 * k) if False else u + (w - u) * k
        return P[-1][1]
    hs = [half(i / N) for i in range(N + 1)]
    for _ in range(3): hs = [hs[0]] + [(hs[i - 1] + 2 * hs[i] + hs[i + 1]) / 4 for i in range(1, N)] + [hs[-1]]
    wob = lambda t: bend * sin((t - .3) * 2.6) * L
    rings, cols = [], []
    for i in range(N + 1):
        t = i / N; x = (t - .5) * L; h = hs[i] * H; w = min(h, T * (.18 + .82 * step(0, .45, t)) * (1 - .55 * step(.8, 1, t))) if t > .02 else h * .3; ring, col = [], []
        for j in range(K):
            a = 2 * pi * j / K; y = cos(a) * h * (1 if cos(a) > 0 else .96); z = sin(a) * w; p = Vector((x, y + wob(t), z)); ring.append(p); u = cos(a); c = mix(side, back, step(.15, .62, u)); c = mix(c, belly, step(-.12, -.6, u))
            c = mix(c, tuple(v * .72 for v in c), .5 + .9 * nz(p, 26 / L * .3, o)); g = (t - .77 - .035 * (1 - u * u)) / .006; c = mix(c, tuple(v * .35 for v in c), math.exp(-g * g) * .75 * (abs(u) < .75))   # gill cover
            if t > .955: c = mix(c, tuple(v * .5 for v in c), .4)
            if pattern: c = pattern(c, t, u, p, o)
            col.append(c)
        rings.append(ring); cols.append(col)
    M.rings(rings, cols)
    ray = lambda k, p: mix(fins, tuple(v * .45 for v in fins), .5 + .5 * sin((p[0] * 3 + p[1]) * 900 / 6) * .6) if True else fins
    def fin(t0, t1, sgn, size, lean=.25, n=16):
        A, B = [], []
        for i in range(n):
            k = i / (n - 1); t = t0 + (t1 - t0) * k; h = hs[int(t * N)] * H * .93; x = (t - .5) * L; e = size * H * (sin(pi * min(1, .12 + (1 - k) * .95)) ** .6) * (.86 + .14 * (i % 2)); A.append((x, sgn * h + wob(t), 0)); B.append((x - lean * e, sgn * (h + e) + wob(t), .001))
        M.sheet(A, B, ray)
    fin(.70, .26, 1, .2); fin(.42, .2, -1, .2); fin(.68, .6, -1, .16, .9, 8)
    A, B = [], []
    for i in range(15): k = i / 14 * 2 - 1; A.append((-.49 * L, k * hs[1] * H * .9 + wob(0), 0)); B.append((-.5 * L - tail * H * (.30 + .26 * abs(k) ** 1.4), k * H * .47 * tail + wob(0), 0))
    M.sheet(A, B, ray)
    pec = [(.215 * L, -.03 * H, T * .86), (.21 * L, -.12 * H, T * .8)]; A = [tuple(np.array(pec[0]) * (1 - i / 7) + np.array(pec[1]) * i / 7) for i in range(8)]; B = [(p[0] - .13 * L * (.8 + .4 * sin(pi * i / 7)), p[1] - .02 * H - .12 * H * i / 7, T * 1.03) for i, p in enumerate(A)]; M.sheet(A, B, ray); M.sheet([(a, b, -c) for a, b, c in A], [(a, b, -c) for a, b, c in B], ray)
    e = Vector((.405 * L, .10 * H, 0)); w = T * (.18 + .82) * (1 - .55 * step(.8, 1, .905)); r = eye * (L / .35) ** .7; white, ink = lin(0x8d8a74), lin(0x07090a)
    for sg in (1, -1): M.ball((e.x, e.y, sg * w * .80), (r, r, r * .55), lambda d, q: ink if math.hypot(d.x, d.y) < r * .7 else white, 18, 12)
    return M.make(name, m or mat('skin', rough, .25, 260 / L * .35, 'scale', coat=.5))

def flat(name, L=.42):
    M = Mesh(); N, K = 60, 40; o = R.random() * 50; ground, dark, pale = lin(0x6b5433), lin(0x352718), lin(0xb59a68)
    edge = lambda t: (sin(pi * min(1, t * 1.02)) ** .72) * (.27 + .03 * sin(pi * t)) * L
    def col(p, rim):
        c = mix(ground, dark, .55 + 1.2 * nz(p, 22, o)); c = mix(c, pale, step(.28, .55, nz(p, 60, o + 3)) * .8); c = mix(c, dark, step(.35, .6, nz(p, 34, o + 9)) * .9); return mix(c, tuple(v * .75 for v in c), rim)
    rings, cols = [], []
    for i in range(N + 1):
        t = .02 + .96 * i / N; x = (t - .5) * L * .84 + .06 * L; e = edge(t) * .8 + .004; ring = []
        for j in range(K): a = 2 * pi * j / K; ring.append(Vector((x, cos(a) * e, (sin(a) * (.022 if sin(a) > 0 else .004)) * sin(pi * t) ** .5 * L / .42)))
        rings.append(ring); cols.append([col(p, 0) for p in ring])
    M.rings(rings, cols)
    for sg in (1, -1):
        A, B = [], []
        for i in range(46): t = .1 + .84 * i / 45; x = (t - .5) * L * .84 + .06 * L; A.append((x, sg * edge(t) * .77, .002)); B.append((x - .012 * L, sg * edge(t) * (1.06 + .05 * (i % 2)), .0015))
        M.sheet(A, B, lambda k, p: col(p, .4 + .3 * k))
    A, B = [], []
    for i in range(12): k = i / 11 * 2 - 1; A.append((-.35 * L, k * .035 * L, .003)); B.append((-.5 * L + .02 * L * abs(k), k * .1 * L, .002))
    M.sheet(A, B, lambda k, p: col(p, .5))
    for y in (.02, .055): M.ball((.37 * L, y * L, .017 * L / .42), (.011 * L / .42,) * 3, lambda d, q: lin(0x0b0a08) if d.z > .005 * L / .42 else ground, 12, 8)
    return M.make(name, mat('flat', .34, .4, 420, coat=.12))

def spiral(name, S=.05, a=0x6b4a30, b=0xb59b78, lip=0xd08a4a, ridge=1.):
    """a whelk or turban shell, on its side"""
    M = Mesh(); n, turns = 150, 3.6; o = R.random() * 50; ca, cb, cl = map(lin, (a, b, lip)); rings, cols = [], []
    for i in range(n + 1):
        t = i / n; th = t * turns * 2 * pi; r = S * .52 * math.exp((t - 1) * 3.1); d = r * .80; z = -S * .95 * math.exp((t - 1) * 3.1) * 1.05; c = Vector((cos(th) * d, sin(th) * d, z)); e = Vector((cos(th), sin(th), 0)); ring, col = [], []
        for j in range(20):
            q = 2 * pi * j / 20; k = 1 + ridge * (.34 * max(0, cos(q - .9)) ** 3 * max(0, sin(th * 5)) ** 2 + .07 * cos(q * 7) + .05 * sin(th * 26)) + .05 * nz((th, q, 0), 1.6, o); p = c + e * cos(q) * r * k + Vector((0, 0, 1)) * sin(q) * r * 1.25 * k; ring.append(p); w = .5 + .5 * cos(q * 7); g = mix(ca, cb, .05 + .55 * w + .9 * nz(p, 45 * .05 / S, o)); col.append(mix(g, tuple(v * .5 for v in g), step(.1, .5, nz(p, 130 * .05 / S, o + 4))))
        rings.append(ring); cols.append(col)
    c = sum(rings[-1], Vector()) / 20
    for k, q in ((.88, 0), (.55, .5), (.1, 1)): rings.append([c + (p - c) * k + Vector((0, 0, .004 * q)) for p in rings[n]]); cols.append([mix(cl, lin(0x2c160c), q) if k < .8 else lin(0xe8d2b0) for _ in range(20)])
    M.rings(rings, cols); return M.make(name, mat('shell', .38, .5, 500, coat=.25))

def clam(name, S=.036, tones=(0x8a7a64, 0xcabfa6, 0x4c4036), ribs=0, long=1.28, fat=.36, green=0):
    M = Mesh(); o = R.random() * 90; a, b, d = map(lin, tones)
    for side in (1, -1):
        rings, cols = [], []
        for i in range(15):
            t = i / 14; ring, col = [], []
            for j in range(36):
                q = 2 * pi * j / 36; rx = S * .5 * long * t; ry = S * .5 * t; bx = -S * .16 * (1 - t) * long; by = S * .34 * (1 - t); rib = 1 + ribs * .045 * cos(q * 22) * t; p = Vector((bx + cos(q) * rx * rib, by + sin(q) * ry * rib, side * S * fat * .5 * (1 - t ** 2.6) ** .6 * (1 + ribs * .06 * cos(q * 22))))
                ring.append(p); k = .5 + .5 * sin(t * 34 + 2 * nz(p, 60, o)); c = mix(a, b, k * .7 + .5 * nz((q * 1.4, t, o), 1.3)); c = mix(c, d, step(.05, .45, nz((cos(q) * 2, sin(q) * 2, t * 1.5 + o), 1.7)) * .85); col.append(mix(c, d, step(.93, 1, t) * .5))
            rings.append(ring); cols.append(col)
        M.rings(rings, cols, cap=False)
    return M.make(name, mat('clam', .3, .3, 700, coat=.4))

def abalone(name, S=.085):
    M = Mesh(); o = R.random() * 60; a, b, g = lin(0x4a4030), lin(0x8a6f52), lin(0x5f7a66)
    def dent(d): return .06 * sin(math.atan2(d.y, d.x) * 3 + d.z * 9) + .05 * nz(d, 4, o)
    M.ball((0, 0, 0), (S * .5, S * .36, S * .17), lambda d, q: mix(mix(a, b, .5 + 1.1 * nz(q, 60, o)), g, step(.1, .5, nz(q, 38, o + 5)) * .8), 44, 24, dent)
    for i in range(6): t = i / 5; M.ball((-S * .32 + t * S * .55, S * (.20 + .08 * sin(t * 3)), S * .115 - .014 * (t - .5) ** 2), (.0032, .0032, .003), lambda d, q: lin(0x1a120c) if d.z > .001 else b, 8, 6)
    M.tube([(cos(q / 24 * 2 * pi) * S * .49, sin(q / 24 * 2 * pi) * S * .355, -S * .05) for q in range(25)], lambda t: .005, lambda t, u, p: mix(lin(0x2b2218), lin(0xc7a878), .4 + nz(p, 200, o)), 8); return M.make(name, mat('abalone', .42, .7, 260, coat=.35))

def squirt(name, S=.08):
    M = Mesh(); o = R.random() * 60; pts = [Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized() for _ in range(38)]
    bumps = lambda d: sum(.24 * math.exp(-((d - p).length / .17) ** 2) for p in pts)
    M.ball((0, 0, 0), (S * .46, S * .38, S * .36), lambda d, q: mix(lin(0xa8260e), lin(0xe8791c), min(1, bumps(Vector((d.x / S / .46, d.y / S / .38, d.z / S / .36)).normalized()) * 4.4)), 72, 44, bumps); return M.make(name, mat('squirt', .16, .1, 200, sss=.2, coat=.8))

def squid(name, L=.24):
    M = Mesh(); o = R.random() * 60; a, b, c = lin(0xe9dcd6), lin(0xc99a92), lin(0x7a4a4c)
    def col(p, k=0): return mix(mix(a, b, .25 + .9 * nz(p, 40, o) + k), c, step(.22, .5, nz(p, 260, o + 2)) * .55)
    M.tube([((-.5 + .62 * t) * L, .006 * sin(t * 3 + o), .018 * sin(pi * min(1, t + .2)) + .004) for t in [i / 26 for i in range(27)]], lambda t: L * .115 * min(1, (t * 3.4) ** .75) * (1 - .12 * step(.7, 1, t)) + .001, lambda t, u, p: col(p, .1 * sin(u * 2 * pi)), 20, .75)
    A = [((-.49 + .26 * i / 12) * L, .0, .016) for i in range(13)]
    for sg in (1, -1): M.sheet([(p[0], sg * L * .05 * min(1, i / 3), .014) for i, p in enumerate(A)], [(p[0] + .02 * L, sg * L * .2 * sin(pi * (i + .6) / 13) ** .7, .006) for i, p in enumerate(A)], lambda k, p: col(p, .12 * k), .0012)
    M.ball((.17 * L, 0, .013), (L * .07, L * .066, L * .055), lambda d, q: col(q, .2), 20, 12)
    for y in (1, -1): M.ball((.17 * L, y * L * .055, .017), (.0075, .005, .0075), lambda d, q: lin(0x0a0a10) if d.length < .0062 else lin(0xd8d8cc), 12, 8)
    for i in range(9):
        w = (i - 4) / 4; l = L * (.30 if i % 4 else .55); q = R.random() * 6; M.tube([(.21 * L + t * l, w * L * .055 + sin(t * 4 + q) * .012 * t + w * .03 * t, .012 * (1 - t) + .004) for t in [k / 14 for k in range(15)]], lambda t: .0055 * (1 - .78 * t), lambda t, u, p: col(p, .2), 8)
    return M.make(name, mat('squid', .16, .15, 200, sss=.35, coat=.8))

def octopus(name, S=.2, tones=(0x9a7f72, 0xc9b3a4, 0x5c4440)):
    M = Mesh(); o = R.random() * 60; a, b, c = map(lin, tones); col = lambda p, k=0: mix(mix(a, b, .4 + 1.1 * nz(p, 32, o) + k), c, step(.15, .5, nz(p, 120, o)) * .6)
    M.ball((-S * .18, 0, .03), (S * .2, S * .14, S * .12), lambda d, q: col(q), 28, 18, lambda d: .12 * nz(d, 2, o))
    for i in range(8):
        q = -1.5 + 3.0 * i / 7 + R.uniform(-.2, .2); x, y, h, w = 0., 0., q, R.uniform(-7, 7); P = []
        for k in range(26): P.append((x, y, .018 * (1 - k / 26) + .006 + .008 * abs(sin(k * .5 + i)))); h += w * .04 + .22 * sin(k * .35 + i); x += cos(h) * S * .045; y += sin(h) * S * .045
        M.tube(P, lambda t: S * .046 * (1 - .86 * t), lambda t, u, p: mix(col(p), lin(0xe8dcd2), .75 * (.55 < u < .95)), 10)
    return M.make(name, mat('octo', .14, .25, 240, sss=.25, coat=.9))

def shrimp(name, L=.11, tones=(0xb9a08e, 0xe2cfc0, 0x7a5a50)):
    M = Mesh(); o = R.random() * 60; a, b, c = map(lin, tones); arc = lambda t: Vector((cos(2.7 * t + .2) * L * .3, sin(2.7 * t + .2) * L * .3, .008)); W = lambda t: L * (.075 if t < .35 else .07 * (1.32 - .95 * t)) * min(1, (t * 9 + .12)) * (1 + .1 * abs(sin(t * 19)))
    M.tube([arc(i / 48) for i in range(49)], W, lambda t, u, p: mix(mix(a, b, .5 + .5 * abs(sin(t * 19)) - .3 * (t < .3)), c, .55 * step(.9, 1, abs(cos(t * 19))) + .4 * step(.1, .5, nz(p, 170, o))), 14, .85)
    for i in range(5): q = arc(1) + Vector((0, 0, 0)); g = 2.7 + 1.77 + (i - 2) * .3; M.tube([q + Vector((cos(g), sin(g), 0)) * L * .17 * t for t in (0, .5, 1)], lambda t: .0052 * sin(pi * (.2 + .7 * t)), lambda t, u, p: mix(a, lin(0x9a3a24), t), 6, .3)
    for i in range(5): t = .12 + .05 * i; p = arc(t); M.tube([p, p * .7 + Vector((0, 0, -.002)), p * .5], lambda t: .0014, lambda t, u, q: b, 5)
    for s in (1, -1): p = arc(0); M.tube([p, p + Vector((.012, -L * .3, .004)), p + Vector((-.03 * s, -L * .62, .003)), p + Vector((-.07 * s - .02, -L * .7, .001))], lambda t: .0008, lambda t, u, q: lin(0xa8604a), 5)
    M.ball(arc(.05) + Vector((.0, .0, .007)), (.0028,) * 3, lambda d, q: lin(0x080808), 8, 6); return M.make(name, mat('shrimp', .17, .1, 300, sss=.3, coat=.8))

def crab(name, S=.16, tones=(0x5b5a3c, 0x8f8a63, 0x3f6f8a), leg=.62, thick=1., spikes=0, wide=1.):
    M = Mesh(); o = R.random() * 60; a, b, c = map(lin, tones); col = lambda p, k=0: mix(mix(a, b, .45 + 1.1 * nz(p, 30, o)), c, max(k, .7 * step(.2, .5, nz(p, 75, o))))
    pts = [Vector((R.gauss(0, 1), R.gauss(0, 1), abs(R.gauss(0, 1)))).normalized() for _ in range(60)]
    def dent(d): return .05 * nz(d, 3, o) + (.42 * max(0, abs(d.y) - .8) / .2 * (1 - abs(d.z)) - .10 * (abs(d.y) > .55) * (d.x < 0) + .05 * max(0, sin(math.atan2(d.y, d.x) * 18)) * (d.x > .1) * (abs(d.z) < .5) if not spikes else sum(.15 * math.exp(-((d - p).length / .07) ** 2) for p in pts))
    M.ball((0, 0, .02), (S * .23, S * .5 * wide * .8, S * .1), lambda d, q: mix(col(q), lin(0xe5dcc6), step(-.2, -.6, d.z / (S * .1))), 64, 34, dent)
    def limb(P, r, tip, k=0): M.tube(P, lambda t: r * thick * (1 - .72 * t) * (1 + .28 * (abs((t * 3) % 1 - .5) < .1)), lambda t, u, p: mix(col(p, k * t), tip, step(.72, 1, t) * .8), 9, .75)
    for s in (1, -1):
        for i in range(4):
            q = -.75 + i * .42; y0 = s * S * .34 * wide; l = S * leg * (1 - .1 * abs(i - 1.5)); d = Vector((-sin(q) * .9, s * cos(q), 0)); r1 = d * l * .5 + Vector((0, 0, S * .1)); limb([Vector((-S * .02 * i + S * .04, y0, .02)) + d * 0, Vector((-S * .03 * i + S * .04, y0, .02)) + r1 * .5, Vector((-S * .03 * i, y0, .02)) + r1, Vector((-S * .05 * i, y0, .008)) + d * l * .8, Vector((-S * .09 * i, y0, .002)) + d * l * 1.02], S * .042, c)
        P = [Vector((S * .13, s * S * .3 * wide, .02)), Vector((S * .26, s * S * .46 * wide, .035)), Vector((S * .42, s * S * .36 * wide, .03))]; M.tube(P, lambda t: S * .055 * thick, lambda t, u, p: col(p, .3 * t), 10, .8)
        e = P[-1]; M.ball(e + Vector((S * .06, -s * S * .03, 0)), (S * .13, S * .065, S * .05), lambda d, q: col(q, .35), 24, 14); limb([e + Vector((S * .12, -s * S * .06, .004)), e + Vector((S * .2, -s * S * .09, .004)), e + Vector((S * .26, -s * S * .06, .002))], S * .03, lin(0xe0c8b0), .4); limb([e + Vector((S * .12, 0, .004)), e + Vector((S * .2, s * S * .01, .006)), e + Vector((S * .27, -s * S * .035, .002))], S * .026, lin(0xe0c8b0), .4)
    return M.make(name, mat('crab', .3, .55, 330, coat=.4))

def fillet(name, L=.26, W=.13):
    M = Mesh(); o = R.random() * 60; a, b, w = lin(0xe2561c), lin(0xf08a4c), lin(0xf6d2b4); N, K = 60, 60; rings, cols = [], []
    def top(x, y):
        v = 1 - abs(y); h = .034 * min(1, (1 - abs(x)) * 9) ** .5 * min(1, v * 4) ** .5 * (.75 + .25 * y); q = abs((x * 1.0 + abs(y - .1) * .55 + .04 * nz((x, y, o), 3)) * 11 % 1 - .5) * 2; c = mix(mix(a, b, .3 + .5 * nz((x, y, o), 5)), w, step(.83, .97, q) * .85); c = mix(c, w, math.exp(-((y - .1) / .03) ** 2) * .9); return h + .0012 * (q < .8), c
    for i in range(N + 1):
        x = i / N * 2 - 1; ring, col = [], []
        for j in range(K + 1): y = j / K * 2 - 1; h, c = top(x, y); ring.append((x * L / 2, y * W / 2 * (1 - .12 * x), h)); col.append(c)
        rings.append(ring); cols.append(col)
    M.rings(rings, cols, close=False); return M.make(name, mat('fillet', .2, .12, 150, sss=.25, coat=.7))

def ice(name, S=.022):
    M = Mesh(); o = R.random() * 90; k = lambda d: .5 * nz(d, 1.3, o) + .22 * nz(d, 3.2, o); M.ball((0, 0, 0), (S * .5, S * .42, S * .36), lambda d, q: mix(lin(0xc4d8e4), lin(0xffffff), .55 + nz(q, 160, o)), 12, 8, k); d = M.make(name, mat('ice', .08, 0, trans=.45, coat=.6))
    for p in d.polygons: p.use_smooth = R.random() < .4
    return d

# ---- setting: a square of w x h metres seen from above, or a tank seen from the side
def ground(w, h, hexv, z=0., rough=.5): M = Mesh(); M.v = [(-w, -h, z), (w, -h, z), (w, h, z), (-w, h, z)]; M.c = [lin(hexv)] * 4; M.f = [(0, 1, 2, 3)]; put(M.make('ground', mat('ground%d' % int(rough * 10), rough)), 0, 0, 0)
def heap(kinds, w, h, pitch, layers=2, tilt=.5, z0=0., up=.5, k=(.85, 1.15), yaw=None, mound=.0, flip=False, rnd=.45):
    """layers of things on a loose grid, higher in the middle"""
    for l in range(layers):
        n, m = int(w / pitch[0]) + 2, int(h / pitch[1]) + 2
        for i in range(n):
            for j in range(m):
                x = (i - (n - 1) / 2 + .5 * (j % 2) - .25 + R.uniform(-rnd, rnd)) * pitch[0]; y = (j - (m - 1) / 2 + R.uniform(-rnd, rnd)) * pitch[1]; r = max(abs(x) / w, abs(y) / h) * 2
                if l and mound and r > 1.05 - .22 * l: continue
                put(R.choice(kinds), x, y, z0 + l * up * pitch[0] + mound * max(0, 1 - r * r) + R.uniform(0, .15) * pitch[0], R.uniform(0, 2 * pi) if yaw is None else yaw + R.uniform(-.16, .16), R.uniform(-tilt, tilt) + (pi if flip and R.random() < .5 else 0), R.uniform(-tilt, tilt), R.uniform(*k))
def bed(w, h, n=1500, z=.0): c = [ice('ice%d' % i) for i in range(7)]; ground(w, h, 0xd9e6ec, z - .012, .2); [put(R.choice(c), R.uniform(-w / 2, w / 2), R.uniform(-h / 2, h / 2), z + R.uniform(-.008, .006), R.random() * 6, R.random() * 6, R.random() * 6, R.uniform(.6, 1.5)) for _ in range(n)]
def rows(kinds, w, h, dx, dy, z, yaw=0, jitter=.12, lay=1, rise=.02, tilt=.08):
    for l in range(lay):
        for i in range(-int(w / dx / 2) - 1, int(w / dx / 2) + 2):
            for j in range(-int(h / dy / 2) - 1, int(h / dy / 2) + 2): put(R.choice(kinds), (i + .5 * (l % 2) + R.uniform(-jitter, jitter) * .4) * dx, (j + .5 * (l % 2) + R.uniform(-jitter, jitter)) * dy, z + l * rise + R.uniform(0, .004), yaw + R.uniform(-jitter, jitter) * .7, R.uniform(-tilt, tilt), R.uniform(-tilt, tilt) + .16, R.uniform(.9, 1.08))

dots = lambda hexv, s, lo, hi, k=.8: (lambda c, t, u, p, o: mix(c, lin(hexv), step(lo, hi, nz(p, s, o + 20)) * k))
def bars(hexv, n, k=.7, w=.55): return lambda c, t, u, p, o: mix(c, lin(hexv), step(w, w + .25, sin(t * n * 2 * pi + 1.2 * nz(p, 18, o))) * k * step(-.45, .1, u) * step(.1, .2, t) * (t < .8))
def tiger(c, t, u, p, o): return mix(c, lin(0x122a36), step(.1, .4, sin(t * 58 + 4 * sin(u * 6) + 3 * nz(p, 30, o))) * step(.12, .35, u) * .95)
MACK = lambda: [fish('mack%d' % i, .33, .075, .024, 0x1f5566, 0xc3d2d6, 0xf2f4f2, tiger, 0x6d8086) for i in range(3)]
CROAK = lambda: [fish('croak%d' % i, .25, .07, .021, 0x8a7a55, 0xd8c078, 0xe9b94c, dots(0x6c5c3a, 160, .1, .5, .4), 0xc9a050) for i in range(3)]
SEAB = lambda: [fish('bream%d' % i, .42, .185, .04, 0x8c3a34, 0xc48478, 0xe2d0c6, dots(0x5f8fd0, 150, .42, .55, .8), 0x9c5048) for i in range(2)]
ROCK = lambda: [fish('rock%d' % i, .34, .125, .042, 0x25221e, 0x4c453a, 0x8c8474, dots(0x14120f, 44, .0, .35, .85), 0x2f2a24, shape=[(0, .13), (.07, .14), (.2, .26), (.38, .43), (.55, .5), (.7, .49), (.82, .42), (.92, .28), (1, .09)]) for i in range(2)]
YELL = lambda: [fish('yell%d' % i, .8, .19, .06, 0x25485a, 0x9fb4b8, 0xeef2ee, lambda c, t, u, p, o: mix(c, lin(0xd6b83e), math.exp(-((u - .1) / .1) ** 2) * .75), 0xc9a83c, eye=.013) for i in range(2)]
BASS = lambda: [fish('bass%d' % i, .55, .13, .045, 0x4a5a5c, 0xb8c2c0, 0xf0f2ee, dots(0x22302f, 60, .38, .5, .7), 0x5a6868) for i in range(2)]
STRIPE = lambda: [fish('stripe%d' % i, .4, .18, .04, 0x3c444a, 0xb9c0be, 0xdfe2dc, bars(0x15181c, 7, .92, .1), 0x2c3034) for i in range(2)]

def water(z, hexv, a):
    m = bpy.data.materials.new('water'); m.use_nodes = True; t = m.node_tree; o = t.nodes['Material Output']; x = t.nodes.new('ShaderNodeMixShader'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*lin(hexv), 1); e.inputs[1].default_value = .8; x.inputs[0].default_value = a; t.links.new(t.nodes.new('ShaderNodeBsdfTransparent').outputs[0], x.inputs[1]); t.links.new(e.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], o.inputs['Surface'])
    M = Mesh(); M.v = [(-2, -2, z), (2, -2, z), (2, 2, z), (-2, 2, z)]; M.c = [(0, 0, 0)] * 4; M.f = [(0, 1, 2, 3)]; q = put(M.make('water', m), 0, 0, 0); q.visible_shadow = False; q.visible_diffuse = False; q.visible_glossy = False

def mackerel(): bed(.7, .7, 1100); rows(MACK(), .62, .56, .36, .066, .03, .0, .10, 2, .022)
def croaker(): bed(.7, .7, 1100); rows(CROAK(), .6, .56, .235, .058, .03, 0, .10, 2, .022)
def bream(): bed(.7, .7, 1500); [put(q, x, y, .05, a) for q, x, y, a in zip(SEAB() + SEAB(), (-.03, .06, -.1, .16), (.17, -.02, -.2, -.24), (.12, .05, .2, -.1))]
def hairtail():
    bed(.7, .7, 800); M = Mesh(); sil = lin(0xc9d2d8)
    H = [fish('hair%d' % i, 1.0, .062, .012, 0xb4c0c8, 0xdde4e8, 0xf4f7f8, None, 0xa9b4bc, .08, [(0, .02), (.3, .24), (.6, .46), (.85, .5), (.94, .36), (1, .08)], mat('silver', .2, .1, 200, metal=.3), tail=.05, eye=.0042) for i in range(3)]; rows(H, .4, .56, .8, .052, .035, 0, .1, 2, .014, .05)
def salmon(): bed(.7, .7, 1700); [put(fillet('fil%d' % i), (i % 2 - .5) * .29 + R.uniform(-.01, .01), (i // 2 - 1) * .165 + R.uniform(-.01, .01), .012, R.uniform(-.12, .12)) for i in range(6)]
def icebed(): bed(.7, .7, 2600)
def conch(): ground(1, 1, 0x20150f); heap([spiral('conch%d' % i, .062, 0x33301f, 0x9a8a62) for i in range(6)], .6, .6, (.062, .058), 3, 1.4, .02, .42, mound=.03)
def whelk(): ground(1, 1, 0x4a4238); heap([spiral('whelk%d' % i, .05, 0x9a8258, 0xe4d6b4, 0xf0d8b0, .25) for i in range(6)], .6, .6, (.052, .05), 3, 1.4, .02, .42, mound=.03)
def clams(): ground(1, 1, 0x1c1814); heap([clam('clam%d' % i, .036, t) for i, t in enumerate([(0x8a7a64, 0xcabfa6, 0x4c4036), (0x6c675c, 0xa8a496, 0x2f2c28), (0xa58a66, 0xdccaa6, 0x6a4a30), (0x4f4a44, 0x8c857a, 0x24211e), (0x9c8f7c, 0xe2dac8, 0x55493c)])], .6, .6, (.036, .032), 3, .7, .012, .4, mound=.02, flip=True)
def mussel(): ground(1, 1, 0x0c0d10); heap([clam('mus%d' % i, .036, (0x14161c, 0x2c313c, 0x090a0c), 0, 2.0, .62) for i in range(5)], .6, .6, (.05, .036), 3, .8, .014, .4, mound=.02, flip=True)
def scallop(): ground(1, 1, 0x2a2018); heap([clam('scal%d' % i, .085, t, 1, 1.0, .3) for i, t in enumerate([(0xa8664a, 0xe0b494, 0x6a3024), (0xc49a7c, 0xf0dcc6, 0x8a5a44), (0x7c4a40, 0xc08a76, 0x4c2620)])], .6, .6, (.08, .072), 3, .45, .02, .3, mound=.02, flip=True)
def abal(): ground(1, 1, 0x23303a); heap([abalone('ab%d' % i) for i in range(6)], .6, .6, (.088, .068), 2, .35, .02, .28)
def razor():
    ground(1, 1, 0x3a2c1a); Q = []
    for i in range(6):
        M = Mesh(); o = i * 7.; a, b, c = lin(0x8a6a30), lin(0xc9a860), lin(0x4c3a1c); M.tube([(x * .055, .002 * x * x, 0) for x in [k / 10 - 1 for k in range(21)]], lambda t: .0095 * (1 if .04 < t < .96 else .6), lambda t, u, p: mix(mix(a, b, .5 + .5 * sin(t * 30 + 3 * nz(p, 30, o))), c, step(.1, .5, nz(p, 60, o))), 12, .55); M.ball((.058, 0, 0), (.012, .006, .005), lambda d, q: lin(0xe8d8bc), 10, 8); Q.append(M.make('razor%d' % i, mat('razor', .22, .1, 300, coat=.6)))
    heap(Q, .6, .6, (.10, .022), 3, .2, .01, .16, yaw=.35)
def seasquirt(): ground(1, 1, 0x3a0e06); heap([squirt('sq%d' % i) for i in range(5)], .6, .6, (.078, .07), 2, 1.2, .03, .4, mound=.02)
def squids(): bed(.7, .7, 700); rows([squid('squid%d' % i) for i in range(4)], .6, .56, .25, .066, .025, .05, .16, 2, .022)
def octo(): ground(1, 1, 0x35506a, 0, .3); heap([octopus('oct%d' % i, .2) for i in range(5)], .6, .6, (.13, .12), 2, .15, .005, .12)
def bigocto(): bed(.7, .7, 900); heap([octopus('boct%d' % i, .42, (0x7a2a22, 0xa8483a, 0x3c1210)) for i in range(3)], .5, .5, (.3, .3), 2, .12, .01, .08)
def shrimps(): bed(.7, .7, 500); heap([shrimp('shr%d' % i) for i in range(5)], .6, .6, (.062, .055), 3, .35, .012, .22)
def bluecrab(): ground(1, 1, 0x23364a, 0, .3); rows([crab('bc%d' % i, .17) for i in range(4)], .6, .6, .15, .2, .02, .0, .3, 2, .045, .2)
def kingcrab(): ground(1, 1, 0x0f3044, 0, .15); [put(crab('kc%d' % i, .30, (0x6a1a14, 0xa03a28, 0xc8683c), 1.05, 1.35, 1, .82), x, y, z, a) for i, (x, y, z, a) in enumerate([(-.12, .13, .03, .6), (.17, -.1, .03, 2.6), (.1, .24, .09, 4.2), (-.2, -.2, .09, 5.4), (-.02, -.02, .15, 1.2)])]
def snowcrab(): bed(.7, .7, 500); [put(crab('sc%d' % i, .22, (0xb0602c, 0xdc9a5c, 0xe8b888), .98, .9, 0, .75), R.uniform(-.26, .26), R.uniform(-.26, .26), .03 + .035 * (i // 4), R.random() * 6) for i in range(12)]
def oyster():
    ground(1, 1, 0x2a2a26); K = []
    for i in range(5):
        M = Mesh(); o = i * 11.3; M.ball((0, 0, 0), (.05, .03, .013), lambda d, q: mix(mix(lin(0x5c5a50), lin(0xb4ae9c), .5 + 1.2 * nz(q, 90, o)), lin(0x2f2e2a), step(.1, .5, nz(q, 160, o)) * .8), 40, 20, lambda d: .5 * nz(d, 2, o) + .2 * nz(d, 6, o)); K.append(M.make('oy%d' % i, mat('oyster', .5, 1., 200)))
    heap(K, .6, .6, (.075, .05), 3, .5, .015, .25, mound=.02, flip=True)
# tanks from above: flatfish and others lying on the bottom under water
def flattop(): ground(1, 1, 0x3f6f86, 0, .5); [put(flat('fl%d' % i, R.uniform(.34, .46)), x, y, .004 + .012 * i, a) for i, (x, y, a) in enumerate([(-.18, .18, .4), (.16, .2, 2.9), (.02, -.02, 1.4), (-.2, -.17, 5.2), (.2, -.2, 3.8), (-.02, .24, 5.9)])]
def rocktop():
    ground(1, 1, 0x2f5e74, 0, .5); K = ROCK() + STRIPE() + SEAB()
    for i in range(9): put(R.choice(K), R.uniform(-.26, .26), R.uniform(-.26, .26), .08 + .01 * i, R.choice((0, pi)) + R.uniform(-.7, .7), 0, 1.35 + R.uniform(-.1, .1), R.uniform(.75, 1))
# tanks from the side, 1.2 x .6 m: water that darkens towards the back
def tank(kinds, n, bed_=None, size=(.7, 1.), seed=3):
    R.seed(seed)
    for i in range(n): d = R.uniform(0, .45); put(R.choice(kinds), R.uniform(-.56, .56), -.2 + .42 * ((i * .618) % 1) + R.uniform(-.03, .03), -d, 0, pi if R.random() < .5 else 0, 0, R.uniform(*size)).rotation_mode = 'XYZ'
    if bed_: bed_()
def sidemix(): tank(ROCK() + SEAB() + STRIPE(), 17)
def sidebig(): tank(YELL() + BASS(), 9, None, (.8, 1.05), 8)
def sideflat():
    def b(): [put(flat('sf%d' % i, .4), -.55 + i * .16, -.225 + .035 * (i % 3), -.1 - .12 * (i % 2), R.uniform(-.1, .1), 0, -1.25, 1) for i in range(8)]
    tank(ROCK() + BASS(), 6, b, (.6, .85), 5)
def sideabal(): ground(1, 1, 0x2b5468, -.03); [put(abalone('sa%d' % i), R.uniform(-.6, .6), R.uniform(-.3, .3), -.01, R.random() * 6) for i in range(95)]
def sidecrab(): [put(crab('sk%d' % i, .28, (0x6a1a14, 0xa03a28, 0xc8683c), 1.0, 1.3, 1, .82), -.5 + .2 * i, -.12 + .16 * (i % 2) + .02 * i % .05, -.12 - .1 * (i % 3), R.uniform(-.5, .5) + (pi if i % 2 else 0)) for i in range(6)]

# what stands on the tables upstairs, on the dark stone of the table
def slab(name, l, w, t, col, m):   # one slice of raw fish, a little bent
    M = Mesh(); rings, cols = [], []; o = R.random() * 50
    for i in range(9):
        k = i / 8 * 2 - 1; ring = []
        for j in range(20): a = 2 * pi * j / 20; ring.append(Vector((k * l / 2, w / 2 * (abs(cos(a)) ** .6) * (1 if cos(a) > 0 else -1) * (1 - .25 * abs(k) ** 4), t / 2 * (abs(sin(a)) ** .6) * (1 if sin(a) > 0 else -1) + .10 * l * (1 - k * k))))
        rings.append(ring); cols.append([col(k, p.y / w * 2, p, o) for p in ring])
    M.rings(rings, cols); return M.make(name, m)
def plate(rx, ry, z=0., col=0xf4f5f3, rim=0x2f5fa6, tail=False):
    M = Mesh(); P = [(0, .006), (.72, .006), (.84, .012), (.97, .022), (1, .021), (.98, .015), (.8, .002)]; rings, cols = [], []; f = lambda a: 1 + (.0 if not tail else .30 * math.exp(-((abs(a - pi) - .34) / .16) ** 2) - .34 * math.exp(-((abs(a - pi) - .72) / .3) ** 2) - .06 * math.exp(-((a - pi) / .12) ** 2))
    for r, h in P: rings.append([Vector((cos(2 * pi * j / 72) * rx * r * f(2 * pi * j / 72), sin(2 * pi * j / 72) * ry * r * f(2 * pi * j / 72), z + h)) for j in range(72)]); cols.append([mix(lin(col), lin(rim), .85 * (.86 < r < .99) * (.5 + .5 * sin(j * 1.6)) if rim else 0) for j in range(72)])
    M.rings(rings, cols, cap=False); put(M.make('plate', mat('china', .12, coat=.8)), 0, 0, 0)
def stone(w, h):
    M = Mesh(); n = 60
    for i in range(n): 
        for j in range(n): p = (i / (n - 1) * w - w / 2, j / (n - 1) * h - h / 2, 0); M.v.append(p); M.c.append(mix(lin(0x1f2022), lin(0x55565a), step(.1, .55, nz(p, 260)) * .8))
    M.f = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(n - 1) for j in range(n - 1)]; put(M.make('stone', mat('stone', .25)), 0, 0, 0)
FLESH = lambda: mat('flesh', .18, .08, 160, sss=.4, coat=.6)
def cuts():
    W, m = lambda c, d, e: (lambda k, v, p, o: mix(mix(lin(c), lin(d), step(.25, .9, v + .25 * nz(p, 90, o))), lin(e), .7 * step(.55, .95, sin(v * 9 + k * 2 + o)))), FLESH(); return dict(flat=[slab('flat%d' % i, .062, .03, .0045, W(0xeee6de, 0xe2cfc4, 0xfaf6f0), m) for i in range(4)], bream=[slab('br%d' % i, .06, .029, .005, W(0xf2e4dc, 0xd86a5c, 0xfaf0ea), m) for i in range(4)], sal=[slab('sal%d' % i, .06, .032, .006, W(0xec7230, 0xf08848, 0xf8c8a0), m) for i in range(4)], tuna=[slab('tu%d' % i, .055, .03, .007, W(0x9c1f24, 0xb0303a, 0xc85a5c), m) for i in range(3)])
def threads(cx, cy, rx, ry, z, n=150):
    M = Mesh()
    for _ in range(n): a, r = R.random() * 6.28, R.random() ** .5; x, y, d = cx + cos(a) * r * rx, cy + sin(a) * r * ry, R.random() * 6.28; M.tube([(x + cos(d + .5 * sin(t * 4)) * .05 * t, y + sin(d + .5 * sin(t * 4)) * .05 * t, z + .008 * sin(t * 3) + R.random() * .006) for t in (-.5, -.25, 0, .25, .5)], lambda t: .0011, lambda t, u, p: lin(0xf6f8f2), 5)
    put(M.make('threads', mat('radish', .2, sss=.4)), 0, 0, 0)
def leaf(x, y, z, a, s=.075, c=(0x2f6a26, 0x5f9a3c)):
    M = Mesh(); A, B, C = [], [], []
    for i in range(16): t = i / 15; w = s * .42 * sin(pi * t ** .8) * (1 + .1 * (i % 2)); A.append((t * s, w, .006 + .010 * t)); B.append((t * s, 0, .004)); C.append((t * s, -w, .006 + .008 * t))
    f = lambda k, p: mix(lin(c[0]), lin(c[1]), .4 + nz(p, 90)); M.sheet(A, B, f); M.sheet(B, C, f); put(M.make('leaf', mat('leaf', .35, .3, 200)), x, y, z, a)
def lemon(x, y, z): M = Mesh(); M.tube([(0, 0, 0), (0, 0, .003), (0, 0, .004)], lambda t: .02, lambda t, u, p: mix(lin(0xf4e08a), lin(0xe8b81c), step(.8, .95, math.hypot(p.x, p.y) / .02)), 24); put(M.make('lemon', mat('lemon', .25)), x, y, z)
def sashimi(full=True):
    stone(.7, .4); plate(.27, .125, tail=True); C = cuts(); threads(.0, .0, .17, .07, .014, 260); [leaf(x, y, .018, a) for x, y, a in ((-.13, .03, 2.2), (-.12, -.05, 3.9), (.13, .06, .6), (.12, -.055, 5.6))]
    if not full: return
    for q, y, x0 in (('flat', .046, -.10), ('bream', .004, -.12), ('sal', -.042, -.09)):
        for i in range(11): put(R.choice(C[q]), x0 + i * .0205, y + .002 * sin(i), .026 + .0012 * (i % 2), pi / 2 + .35 + R.uniform(-.06, .06), 0, .38)
    for i in range(5): put(R.choice(C['tuna']), .155 + .012 * i, -.02 + .02 * (i % 3), .024 + .002 * i, 1.9, 0, .35)
    lemon(.17, .045, .022); lemon(-.155, -.005, .02); M = Mesh(); M.ball((.20, .0, .022), (.013, .011, .012), lambda d, q: mix(lin(0x7fae3c), lin(0xa8cf66), .5 + nz(q, 200)), 16, 10, lambda d: .2 * nz(d, 3)); put(M.make('wasabi', mat('wasabi', .5, .5, 300)), 0, 0, 0)
def steamed():
    stone(.5, .4); plate(.19, .145, col=0xf6f6f3); [leaf(x, y, .018, a, .09) for x, y, a in ((-.12, .06, 2.4), (.12, -.06, 5.5), (.1, .07, .7), (-.1, -.07, 3.8))]; put(crab('steam', .34, (0xc23a14, 0xe8662a, 0xf0a070), .28, 1.3, 1, .82), -.02, 0, .03, pi / 2); lemon(.13, .03, .024); lemon(-.13, -.02, .024)
def soup():
    stone(.4, .4); M = Mesh(); P = [(.0, .03), (.150, .03), (.155, .06), (.166, .064), (.17, .06), (.168, .0)]; M.rings([[Vector((cos(2 * pi * j / 60) * r, sin(2 * pi * j / 60) * r, z)) for j in range(60)] for r, z in P], [[lin(0xc9cdd0)] * 60 for _ in P], cap=False); put(M.make('pot', mat('pot', .22, .1, 60, metal=.9)), 0, 0, 0)
    for s in (1, -1): M = Mesh(); M.tube([(s * .165, -.03, .055), (s * .19, -.025, .056), (s * .19, .025, .056), (s * .165, .03, .055)], lambda t: .006, lambda t, u, p: lin(0x9aa0a4), 8); put(M.make('ear', mat('pot')), 0, 0, 0)
    M = Mesh(); n = 48; M.rings([[Vector((cos(2 * pi * j / n) * r, sin(2 * pi * j / n) * r, .047 + .003 * nz((cos(j) * r, sin(j) * r, 0), 60))) for j in range(n)] for r in [i / 14 * .152 + .0001 for i in range(15)]], [[mix(lin(0x8c1c08), lin(0xd1481a), .5 + nz((i, j, 0), .4)) for j in range(n)] for i in range(15)], cap=False); put(M.make('broth', mat('broth', .1, .2, 90, coat=1)), 0, 0, 0)
    c = cuts(); t = mat('tofu', .4, sss=.3)
    for i in range(9): M = Mesh(); M.ball((0, 0, 0), (.022, .016, .011), lambda d, q: lin(0xf0e2cc), 14, 8, lambda d: .15 * nz(d, 2, i)); a = i * 2.4; put(M.make('piece', t), cos(a) * .035 * (i ** .5), sin(a) * .035 * (i ** .5), .05, a)
    for i in range(26): M = Mesh(); a, r = R.random() * 6.3, .13 * R.random() ** .5; d = R.random() * 6; k = i % 3; M.tube([(cos(a) * r + cos(d) * q, sin(a) * r + sin(d) * q, .054) for q in (-.02, 0, .02)], lambda t: (.0035, .0024, .003)[k], lambda t, u, p: lin((0x3c7a24, 0xc02a14, 0x6aa03c)[k]), 6); put(M.make('green', mat('green', .3)), 0, 0, 0)
    for i in range(5): q = fish('head%d' % i, .16, .07, .025, 0x6a4a3c, 0xb09080, 0xe0d0c0); put(q, .02 * i - .05, .05 - .025 * i, .052, 1.1 * i, 0, .3) if i < 2 else None
def sides():
    stone(.5, .25)
    for i, (x, y) in enumerate(((-.17, .055), (-.055, .06), (.06, .055), (.18, .06), (-.17, -.06), (-.05, -.055), (.07, -.06), (.185, -.055))):
        M = Mesh(); P = [(0, .006), (.036, .006), (.048, .018), (.05, .017), (.04, .0)]; M.rings([[Vector((x + cos(2 * pi * j / 40) * r, y + sin(2 * pi * j / 40) * r, z)) for j in range(40)] for r, z in P], [[lin(0xf6f6f2)] * 40 for _ in P], cap=False); put(M.make('dish', mat('china', .12, coat=.8)), 0, 0, 0)
        c = [(0xb02a12, 0xe06a34), (0x3c1a0c, 0x4a2410), (0x9c1408, 0xc02a14), (0xe8c878, 0xf4e4b0), (0x3f7a2a, 0x6fa84a), (0xb8341c, 0xe8b89c), (0xf2eee0, 0xffffff), (0xd9b04a, 0xeccf7c)][i]; m = mat('side%d' % (i % 4), .25, .4, 200, coat=.5)
        if i in (1, 2): M = Mesh(); M.ball((x, y, .008), (.036, .036, .006), lambda d, q: lin(c[0]), 30, 8); put(M.make('sauce', mat('sauce', .06, coat=1)), 0, 0, 0); continue
        for _ in range(34): M = Mesh(); a, r = R.random() * 6.3, .03 * R.random() ** .5; k = R.random(); M.ball((0, 0, 0), (.011, .007, .005), lambda d, q: mix(lin(c[0]), lin(c[1]), k + .4 * nz(q, 150)), 10, 7, lambda d: .3 * nz(d, 2, k * 50)); put(M.make('bit', m), x + cos(a) * r, y + sin(a) * r, .012 + .012 * R.random() * (1 - r / .035), R.random() * 6, R.uniform(-.5, .5))
FOOD = dict(sashimi=(sashimi, .60, .30, (256, 128)), bare=(lambda: sashimi(False), .60, .30, (256, 128)), steamed=(steamed, .42, .315, (256, 192)), soup=(soup, .38, .38, (128, 128)), sides=(sides, .48, .24, (192, 96)))

TOP = dict(mackerel=mackerel, croaker=croaker, bream=bream, hairtail=hairtail, salmon=salmon, ice=icebed, conch=conch, whelk=whelk, clam=clams, mussel=mussel, scallop=scallop, abalone=abal, razor=razor, squirt=seasquirt, squid=squids, octopus=octo, bigocto=bigocto, shrimp=shrimps, bluecrab=bluecrab, kingcrab=kingcrab, snowcrab=snowcrab, oyster=oyster, flattop=flattop, rocktop=rocktop)
SIDE = dict(sidemix=sidemix, sidebig=sidebig, sideflat=sideflat, sideabal=sideabal, sidecrab=sidecrab)

def shoot(name, build, side):
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); R.seed(len(name) * 7 + ord(name[0])); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 56; s.cycles.max_bounces = 6; s.view_settings.view_transform = 'Standard'
    try: s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: s.cycles.use_denoising = False
    build()
    if side == 1: [water(z, 0x16323c, a) for z, a in ((-.05, .16), (-.16, .22), (-.28, .3), (-.4, .4), (-.62, 1))]
    w, h, px = (1.2, .6, (512, 256)) if side == 1 else (*FOOD[name][1:3], FOOD[name][3]) if side else (.56, .42, (256, 192))
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(w, h); o = bpy.data.objects.new('c', cam); o.location = (0, 0, 2); s.collection.objects.link(o); s.camera = o; s.render.resolution_x, s.render.resolution_y = px; s.render.resolution_percentage = 100
    W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; b = W.node_tree.nodes['Background']; b.inputs[0].default_value = (.9, .95, 1, 1); b.inputs[1].default_value = .3
    for x, y, e, sx, sy in ((-.5, .9, 8.5, 1.6, .4), (.7, -.4, 5, 1.4, .3), (0, .1, 3.5, .3, 1.6)):   # the tubes over the stalls
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; q = bpy.data.objects.new('l', l); q.location = (x, y, 1.3); q.rotation_euler = (Vector((0, 0, 0)) - q.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(q)
    s.view_layers[0].use_pass_z = True; s.render.image_settings.file_format = 'PNG'; s.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
    if side: return
    g = bpy.context.evaluated_depsgraph_get(); grid = []
    for j in range(12, -1, -1):
        row = []
        for i in range(17):
            z = []
            for a in (-.011, .011):
                for c in (-.011, .011): hit, p, *_ = s.ray_cast(g, Vector(((i / 16 - .5) * w * .98 + a, (j / 12 - .5) * h * .98 + c, 1)), Vector((0, 0, -1))); z.append(p.z if hit else 0)
            row.append(round(sum(z) / 4, 4))
        grid.append(row)
    json.dump(grid, open(os.path.join(OUT, name + '.json'), 'w'))
for n, f in [*TOP.items(), *SIDE.items(), *((k, v[0]) for k, v in FOOD.items())]:
    if not ONLY or n in ONLY: shoot(n, f, 1 if n in SIDE else 2 if n in FOOD else 0); print('made', n, flush=True)
