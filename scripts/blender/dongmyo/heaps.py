# Heaps of second-hand clothes: garments cut from flat patterns fall one after another onto what lies there already (own cloth solver below), then the
# heap is photographed from above into a picture with its light and shade, and a low surface follows its shape.
#   python3 heaps.py NAME SEED COUNT WIDTH DEPTH OUT     (bpy from pip, no screen)
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, numpy as np
from mathutils import Matrix, Vector, Euler
import pictures as pic
KIT = os.environ.get('KIT', '/tmp/kit')

SHIRT = [(-.27, 0), (-.27, .46), (-.52, .30), (-.60, .42), (-.30, .70), (-.10, .74), (.10, .74), (.30, .70), (.60, .42), (.52, .30), (.27, .46), (.27, 0)]
TROUSERS = [(-.24, 0), (-.23, .98), (.23, .98), (.24, 0), (.05, 0), (.0, .66), (-.05, 0)]
COAT = [(-.33, 0), (-.29, .58), (-.50, .22), (-.62, .30), (-.36, .86), (-.12, .92), (.12, .92), (.36, .86), (.62, .30), (.50, .22), (.29, .58), (.33, 0)]
SKIRT = [(-.36, 0), (-.18, .6), (.18, .6), (.36, 0)]
SCARF = [(-.15, 0), (-.15, 1.3), (.15, 1.3), (.15, 0)]
CUTS = [SHIRT, SHIRT, SHIRT, TROUSERS, TROUSERS, COAT, SKIRT, SCARF]
STEP = .034
LOOK = 'denim denimL denimD plaid0 plaid1 plaid2 plaid3 plaid4 stripe0 stripe1 stripe2 knit0 knit1 knit2 knit3 knit4 knit5 flower0 camo puffer puffer denim denimD #1c1d22 #26282e #20242f #e8e4da #d9d4c8 #6b2230 #2b3c5c #c7a9a0 #8a2f2a #4c5b46 #b89b6a #5a4a68 #3f4a50 #8d7f74 #73787d #2a2d33'.split()

def inside(x, y, P):
    n, c = len(P), False
    for i in range(n):
        (a, b), (d, e) = P[i], P[i - 1]
        if (b > y) != (e > y) and x < (d - a) * (y - b) / (e - b) + a: c = not c
    return c
def garment(cut, r, step=.034, crush=.62):
    # crushed in the hand before it is thrown: narrower than the pattern, with deep waves, so it lands in folds
    from mathutils import noise as N; o = Vector(r.uniform(-50, 50, 3)); a = r.uniform(0, 3.14)
    xs = [p[0] for p in cut]; ys = [p[1] for p in cut]; bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv'); V = {}; nx = int((max(xs) - min(xs)) / step) + 1; ny = int((max(ys) - min(ys)) / step) + 1; cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    def v(i, j):
        if (i, j) not in V: V[i, j] = bm.verts.new((min(xs) + i * step - cx, min(ys) + j * step - cy, 0))
        return V[i, j]
    for i in range(nx):
        for j in range(ny):
            if inside(min(xs) + (i + .5) * step, min(ys) + (j + .5) * step, cut): bm.faces.new([v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)])
    for f in bm.faces:
        f.smooth = True
        for l in f.loops: l[uv].uv = (l.vert.co.x / .62 + .5, l.vert.co.y / .62 + .5)
    for _ in range(3): # the steps of the grid at the edge become a cut line
        rim = [v for v in bm.verts if v.is_boundary]; to = [sum((e.other_vert(v).co for e in v.link_edges if e.is_boundary), Vector()) / 2 for v in rim]
        for v, q in zip(rim, to): v.co = v.co * .5 + q * .5
    flat = [list(w.co) for w in bm.verts]
    for w in bm.verts:
        p = Vector((w.co.x, w.co.y, 0)); u = p.x * math.cos(a) + p.y * math.sin(a); z = (.17 * N.noise(p * 3.6 + o) + .07 * N.noise(p * 8 + o) + .06 * math.sin(u * 19 + 3 * N.noise(p * 2 + o))); w.co = Vector((p.x * crush + .07 * N.noise(p * 3 - o), p.y * crush + .07 * N.noise(p * 3 + o * 2), z))
    m = bpy.data.meshes.new('garment'); bm.to_mesh(m); m['flat'] = flat; bm.free(); return m
def cloth_material(kind, r):
    m = bpy.data.materials.new(kind); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .95; b.inputs['Specular IOR Level'].default_value = .1; f = f'{KIT}/cloth-{kind.strip("#")}.png'
    if not os.path.exists(f): pic.save(pic.cloth(kind, r), f)
    i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f, check_existing=True); t.links.new(i.outputs['Color'], b.inputs['Base Color'])
    if kind == 'puffer': i2 = t.nodes.new('ShaderNodeMix'); i2.data_type = 'RGBA'; i2.blend_type = 'MULTIPLY'; i2.inputs[0].default_value = 1; i2.inputs[7].default_value = [(.02, .02, .03, 1), (.45, .03, .03, 1), (.03, .05, .16, 1)][r.integers(0, 3)]; t.links.new(i.outputs['Color'], i2.inputs[6]); t.links.new(i2.outputs[2], b.inputs['Base Color'])
    return m
def drop(m, M, land, steps=70, dt=.016, keep_=.93):
    """lets the garment fall and settle: points held by their distances (position based cloth), stopped by the surface below"""
    P = np.array([(M @ v.co)[:] for v in m.vertices]); rest = np.array([(v.co.x, v.co.y) for v in m.vertices]); flat = np.array([v[:] for v in m['flat']]); C = []
    E = {tuple(sorted(e.vertices)) for e in m.edges}; near = {}
    for x, y in E: near.setdefault(x, set()).add(y); near.setdefault(y, set()).add(x)
    for f in m.polygons: C += [(f.vertices[0], f.vertices[2], 1., 0), (f.vertices[1], f.vertices[3], 1., 0)]
    C += [(x, y, 1., 0) for x, y in E]; two = {(min(x, z), max(x, z)) for y in near for x in near[y] for z in near[y] if x != z and abs(np.linalg.norm(flat[x] - flat[z]) - 2 * STEP) < .004}; C += [(x, y, .5, 1) for x, y in two]
    A = np.array([c[0] for c in C]); B = np.array([c[1] for c in C]); K = np.array([c[2] for c in C]); bend = np.array([c[3] for c in C]) == 1; L0 = np.linalg.norm(flat[A] - flat[B], axis=1); crushed = np.linalg.norm(P[A] - P[B], axis=1); L0 = np.where(bend, L0 * (1 - keep_) + crushed * keep_, L0); n = len(P); cnt = np.bincount(A, minlength=n) + np.bincount(B, minlength=n); V = np.zeros_like(P)
    for t in range(steps):
        Q = P.copy(); V *= .985; V[:, 2] -= 9.8 * dt; P = P + V * dt
        for it in range(14):
            d = P[B] - P[A]; l = np.linalg.norm(d, axis=1) + 1e-9; w = np.where(bend & (l > L0), .25, K); c = (d / l[:, None]) * ((l - L0) * w * .5)[:, None]; P = P + np.stack([np.bincount(A, c[:, k], n) - np.bincount(B, c[:, k], n) for k in range(3)], 1) * (2.2 / cnt)[:, None]
            h = land.height(P[:, 0], P[:, 1]) + .007; hit = P[:, 2] < h; P[hit, 2] = h[hit]; P[hit, :2] = P[hit, :2] * .25 + Q[hit, :2] * .75 if it == 13 else P[hit, :2]
        V = (P - Q) / dt; v = np.linalg.norm(V, axis=1); V *= np.minimum(1, 3 / np.maximum(v, 1e-6))[:, None]
    for v, p in zip(m.vertices, P): v.co = p
    del m['flat']; m.update(); return m
class Land:
    """what lies there already, as one surface seen from above: cloth cannot slip through it"""
    def __init__(L, s, W, D, core=None, step=.02):
        L.s, L.step, L.nx, L.ny = s, step, int(W / step) + 1, int(D / step) + 1; L.x0, L.y0 = -W / 2, -D / 2; L.h = np.zeros((L.nx, L.ny)) if core is None else core(L.x0 + np.arange(L.nx)[:, None] * step, L.y0 + np.arange(L.ny)[None, :] * step)
    def add(L, m):
        from mathutils.bvhtree import BVHTree
        co = np.array([v.co[:] for v in m.vertices]); t = BVHTree.FromPolygons([tuple(c) for c in co], [tuple(p.vertices) for p in m.polygons]); lo = co.min(0); hi = co.max(0)
        for i in range(max(0, int((lo[0] - L.x0) / L.step)), min(L.nx, int((hi[0] - L.x0) / L.step) + 2)):
            for j in range(max(0, int((lo[1] - L.y0) / L.step)), min(L.ny, int((hi[1] - L.y0) / L.step) + 2)):
                q = t.ray_cast(Vector((L.x0 + i * L.step, L.y0 + j * L.step, 5)), Vector((0, 0, -1)))[0]
                if q: L.h[i, j] = max(L.h[i, j], q.z + .012)
    def height(L, x, y):
        u = ((x - L.x0) / L.step).clip(0, L.nx - 1.001); v = ((y - L.y0) / L.step).clip(0, L.ny - 1.001); i, j = u.astype(int), v.astype(int); a, b = u - i, v - j; h = L.h; return (h[i, j] * (1 - a) + h[i + 1, j] * a) * (1 - b) + (h[i, j + 1] * (1 - a) + h[i + 1, j + 1] * a) * b
    def over(L, m, M):
        """the same place, raised until the whole garment is clear of what lies there"""
        q = np.array([(M @ v.co)[:] for v in m.vertices]); i = ((q[:, 0] - L.x0) / L.step).round().astype(int).clip(0, L.nx - 1); j = ((q[:, 1] - L.y0) / L.step).round().astype(int).clip(0, L.ny - 1); return Matrix.Translation((0, 0, float((L.h[i, j] - q[:, 2]).max()) + .02)) @ M
    def top(L, x, y, k=.18):
        i, j, q = int((x - L.x0) / L.step), int((y - L.y0) / L.step), int(k / L.step); return float(L.h[max(0, i - q):i + q + 1, max(0, j - q):j + q + 1].max())
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; return s
def start(r, x, y, z):
    return Matrix.Translation((x, y, z)) @ Euler((r.uniform(-.5, .5), r.uniform(-.5, .5), r.uniform(0, 6.28))).to_matrix().to_4x4()

def heap(name, seed, count, W, D, out, high=.22):
    r = np.random.default_rng(seed); s = reset(); H = high; core = lambda x, y: H * np.clip(1 - (x / (W * .5)) ** 2 - (y / (D * .5)) ** 2, 0, 1) ** .8; land = Land(s, W + 1.2, D + 1.2, core); pile = []; t0 = time.time()
    for n in range(count):
        # wide below, narrow above
        k = n / count; a = n * 2.4 + r.uniform(-.5, .5); d = math.sqrt((1 - k) * .95 + .05 * r.random()) + r.normal(0, .06); x, y = math.cos(a) * d * (W / 2 - .2), math.sin(a) * d * (D / 2 - .18)
        top = land.top(x, y)
        kind = LOOK[r.integers(0, len(LOOK))]; m = garment(CUTS[r.integers(0, len(CUTS))], r); m.materials.append(cloth_material(kind, r)); m = drop(m, land.over(m, start(r, x, y, top)), land); o = bpy.data.objects.new('p', m); s.collection.objects.link(o); land.add(m); pile.append(o)
        if n % 8 == 7: print(name, n + 1, f'{time.time() - t0:.0f}s', 'top', round(float(land.h.max()), 2), flush=True)
    for o in pile: q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .006; q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1
    bpy.ops.wm.save_as_mainfile(filepath=f'{out}/{name}.blend')
def single(name, seed, out):
    """one garment dropped on the ground"""
    r = np.random.default_rng(seed); s = reset(); land = Land(s, 2.4, 2.4); kind, cut = [('plaid1', SHIRT), ('denim', TROUSERS), ('knit0', SHIRT), ('#26282e', COAT), ('#7a3a34', SHIRT), ('knit3', SCARF)][seed % 6]; m = garment(cut, r); m.materials.append(cloth_material(kind, r)); m = drop(m, land.over(m, start(r, 0, 0, .2)), land); o = bpy.data.objects.new('p', m); s.collection.objects.link(o); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .008; q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1; bpy.ops.wm.save_as_mainfile(filepath=f'{out}/{name}.blend')
if __name__ == '__main__':
    if len(sys.argv) == 4: single(sys.argv[1], int(sys.argv[2]), sys.argv[3]); sys.exit()
    n, seed, count, w, d, out = sys.argv[1:]; os.makedirs(out, exist_ok=True); heap(n, int(seed), int(count), float(w), float(d), out)
