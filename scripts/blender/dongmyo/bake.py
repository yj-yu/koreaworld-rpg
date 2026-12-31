# Photographs and bakes every piece into tiles: python3 bake.py PART OF   (PART of OF, so that several can run side by side)
#   tiles/NAME.png  the picture, tiles/NAME.npz  the low shape that wears it (pos, nor, uv 0..1 of the tile, idx)
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from mathutils import Vector
import pieces as P, pictures as pic
KIT = P.KIT; OUT = KIT + '/tiles'; PX = 168
FLAT = dict(watches=(.44, .32), rings=(.44, .32), coins=(.44, .32), knives=(.44, .32), tools=(.62, .46), phones=(.46, .32))
HEAPS = dict(A=(960, 38), B=(600, 28), g0=(200, 9), g1=(200, 9), g2=(200, 9), g3=(200, 9), g4=(200, 9), g5=(200, 9))

def studio(top=1.0, low=.32, sun=0):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'
    w = bpy.data.worlds.new('w'); w.use_nodes = True; t = w.node_tree; g = t.nodes.new('ShaderNodeTexCoord'); q = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeValToRGB'); m = t.nodes.new('ShaderNodeMapRange'); m.inputs['From Min'].default_value = -1; e = r.color_ramp.elements; e[0].position = .3; e[0].color = (low, low * .96, low * .9, 1); e[1].position = .8; e[1].color = (top, top, top, 1)
    n = e.new(.52); n.color = (low * 1.5, low * 1.5, low * 1.5, 1); n = e.new(.6); n.color = (top * 1.15,) * 3 + (1,)
    t.links.new(g.outputs['Generated'], q.inputs[0]); t.links.new(q.outputs['Z'], m.inputs['Value']); t.links.new(m.outputs['Result'], r.inputs['Fac']); t.links.new(r.outputs['Color'], t.nodes['Background'].inputs['Color']); t.nodes['Background'].inputs['Strength'].default_value = 1.15; s.world = w
    if sun: l = bpy.data.lights.new('l', 'SUN'); l.energy = sun; l.angle = .5; o = bpy.data.objects.new('l', l); o.rotation_euler = (.5, .35, 0); s.collection.objects.link(o)
    return s
def shoot(s, f, w, h, px, front=False, z=0):
    """a straight photograph from above (or from the front), w x h metres"""
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; s.render.film_transparent = True; s.render.resolution_x = int(px); s.render.resolution_y = int(round(px * h / w)); s.render.filepath = f
    if front: o.location = (0, -6, z + h / 2); o.rotation_euler = (math.pi / 2, 0, 0)
    else: o.location = (0, 0, 6)
    bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
def spread(f):
    """colour carried past the edge of the cut-out, so that mips do not pull in black"""
    from PIL import Image
    def blur(v, k):
        for ax in (0, 1): p = np.pad(v, [(k + 1, k) if q == ax else (0, 0) for q in range(v.ndim)]); c = np.cumsum(p, ax); v = (np.take(c, range(2 * k + 1, c.shape[ax]), ax) - np.take(c, range(0, c.shape[ax] - 2 * k - 1), ax)) / (2 * k + 1)
        return v
    im = Image.open(f).convert('RGBA'); a = np.asarray(im).astype(float); al = a[..., 3:] / 255; c = a[..., :3] * al; col, sw = c.copy(), al.copy()
    for k in (2, 5, 12, 40): b, q = blur(c, k), blur(al, k); m = (sw < .02) & (q > 1e-4); col = np.where(m, b / np.maximum(q, 1e-4), col); sw = np.where(m, 1, sw)
    col = np.where(al > .02, a[..., :3], col); Image.fromarray(np.concatenate([col.clip(0, 255), a[..., 3:]], -1).astype('uint8'), 'RGBA').save(f)
def keep(name, pos, nor, uv, idx): np.savez(f'{OUT}/{name}.npz', pos=np.array(pos, 'float32'), nor=np.array(nor, 'float32'), uv=np.array(uv, 'float32'), idx=np.array(idx, 'int32'))
def corners(o, uvname):
    """the mesh as shared corners: position, normal, uv"""
    m = o.data; m.calc_loop_triangles(); u = m.uv_layers[uvname].data; seen, pos, nor, uv, idx = {}, [], [], [], []
    for t in m.loop_triangles:
        for l in t.loops:
            v = m.vertices[m.loops[l].vertex_index].co; n = m.corner_normals[l].vector; q = u[l].uv; k = (*[round(c, 4) for c in v], *[round(c, 2) for c in n], *[round(c, 3) for c in q])
            if k not in seen: seen[k] = len(pos); pos.append(v[:]); nor.append(n[:]); uv.append(q[:])
            idx.append(seen[k])
    return pos, nor, uv, idx
def seen(o, f, px):
    """the unused part of a tile takes the colour of what is next to it"""
    from PIL import Image, ImageDraw
    m = Image.new('L', (px, px)); d = ImageDraw.Draw(m); u = o.data.uv_layers['tile'].data
    for p in o.data.polygons: d.polygon([(u[l].uv.x * px, (1 - u[l].uv.y) * px) for l in p.loop_indices], 255)
    im = Image.open(f).convert('RGB'); im.putalpha(m); im.save(f); spread(f); Image.open(f).convert('RGB').save(f)
def heap(name):
    px, n = HEAPS[name]; bpy.ops.wm.open_mainfile(filepath=f'{KIT}/heap/{name}.blend'); s = studio(1, .5, 1.6); d = bpy.context.evaluated_depsgraph_get(); lo = np.full(3, 9.); hi = -lo
    for o in s.objects:
        if o.type == 'MESH': b = np.array([o.matrix_world @ Vector(c) for c in o.bound_box]); lo = np.minimum(lo, b.min(0)); hi = np.maximum(hi, b.max(0))
    c = (lo + hi) / 2; w, h = (hi - lo)[:2] + .03
    for o in s.objects:
        if o.type == 'MESH': o.location.x -= c[0]; o.location.y -= c[1]
    bpy.context.view_layer.update(); bpy.ops.mesh.primitive_plane_add(size=20); g = bpy.context.object; g.is_shadow_catcher = False; g.visible_camera = False; shoot(s, f'{OUT}/{name}.png', w, h, px); bpy.data.objects.remove(g); spread(f'{OUT}/{name}.png')
    m = max(4, round(n * h / w)); Z = np.zeros((n + 1, m + 1)); d = bpy.context.evaluated_depsgraph_get()
    for i in range(n + 1):
        for j in range(m + 1):
            z = [];  x0, y0 = (i / n - .5) * w, (j / m - .5) * h
            for a, b in ((0, 0), (.3, 0), (-.3, 0), (0, .3), (0, -.3)): q = s.ray_cast(d, Vector((x0 + a * w / n, y0 + b * h / m, 5)), Vector((0, 0, -1))); z.append(q[1].z if q[0] else 0)
            Z[i, j] = max(z[0], np.mean(z)) if max(z) > 0 else 0
    pos = [((i / n - .5) * w, (j / m - .5) * h, Z[i, j]) for i in range(n + 1) for j in range(m + 1)]; gx = np.gradient(Z, w / n, axis=0); gy = np.gradient(Z, h / m, axis=1); nor = np.stack([-gx, -gy, np.ones_like(gx) * 1.3], -1).reshape(-1, 3); nor /= np.linalg.norm(nor, axis=1)[:, None]; idx = []
    for i in range(n):
        for j in range(m):
            if Z[i:i + 2, j:j + 2].max() <= 0: continue
            a, b, c_, e = i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1; idx += [a, b, c_, a, c_, e] if abs(Z[i, j] - Z[i + 1, j + 1]) < abs(Z[i + 1, j] - Z[i, j + 1]) else [a, b, e, b, c_, e]
    use = sorted(set(idx)); at = {v: k for k, v in enumerate(use)}; keep(name, [pos[v] for v in use], nor[use], [((v // (m + 1)) / n, (v % (m + 1)) / m) for v in use], [at[v] for v in idx])
def flat(name, w, h):
    """many tiny things: their photograph on a plain tray or cloth"""
    s = studio(1, .5, 1.4); o = P.build(name)
    if name in ('tools', 'phones'):
        bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0, -.002)); bpy.context.object.data.materials.append(P.mat('tarp' if name == 'tools' else 'felt'))
    shoot(s, f'{OUT}/{name}.png', w, h, 230); a, b, z = w / 2, h / 2, .045 if name not in ('tools', 'phones') else .012; e = .03; U = [(0, 0), (1, 0), (1, 1), (0, 1)]; pos = [(-a, -b, z), (a, -b, z), (a, b, z), (-a, b, z)]; nor = [(0, 0, 1)] * 4; uv = list(U); idx = [0, 1, 2, 0, 2, 3]
    for (i, j, n, q) in ((0, 1, (0, -1, 0), [(0, 0), (1, 0), (1, e), (0, e)]), (1, 2, (1, 0, 0), [(1 - e, 0), (1 - e, 1), (1, 1), (1, 0)]), (2, 3, (0, 1, 0), [(1, 1 - e), (0, 1 - e), (0, 1), (1, 1)]), (3, 0, (-1, 0, 0), [(e, 1), (e, 0), (0, 0), (0, 1)])): k = len(pos); p, r = pos[i], pos[j]; pos += [(p[0], p[1], 0), (r[0], r[1], 0), r, p]; nor += [n] * 4; uv += q; idx += [k, k + 1, k + 2, k, k + 2, k + 3]
    keep(name, pos, nor, uv, idx)
def unfold(m, big, px):
    """cuts the skin into pieces that face about the same way and lays each one flat"""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(m); u = bm.loops.layers.uv['tile']; left = set(bm.faces); isles = []; bm.faces.ensure_lookup_table()
    for f0 in bm.faces:
        if f0 not in left: continue
        left.discard(f0); isle, todo, n0 = [f0], [f0], f0.normal.copy()
        while todo:
            f = todo.pop()
            for e in f.edges:
                for g in e.link_faces:
                    if g in left and g.normal.dot(n0) > .42 and g.normal.dot(f.normal) > .5: left.discard(g); isle.append(g); todo.append(g)
        n = sum((g.normal * max(g.calc_area(), 1e-9) for g in isle), Vector()).normalized(); a = (Vector((1, 0, 0)) if abs(n.x) < .75 else Vector((0, 1, 0))); a = (a - n * a.dot(n)).normalized(); b = n.cross(a)
        L = [l for g in isle for l in g.loops]; q = np.array([(l.vert.co.dot(a), l.vert.co.dot(b)) for l in L]) * (1.7 if f0.material_index in big else 1)
        th = min(np.linspace(0, 1.5, 16), key=lambda t: np.ptp(q @ (math.cos(t), math.sin(t))) * np.ptp(q @ (-math.sin(t), math.cos(t)))); q = np.stack([q @ (math.cos(th), math.sin(th)), q @ (-math.sin(th), math.cos(th))], 1); q -= q.min(0); q = q[:, ::-1] * (1, -1) + (0, q[:, 0].max()) if q[:, 1].max() > q[:, 0].max() else q; isles.append((q[:, 0].max(), q[:, 1].max(), L, q))
    isles.sort(key=lambda i: -i[1]); g = 2.5 / px
    def place(k):
        x = y = g; row = 0; at = []
        for w, h, *_ in isles:
            w, h = w * k, h * k
            if x + w + g > 1:
                # a flat strip may still fit on an older shelf
                x = g; y += row + g; row = 0
            if w + 2 * g > 1 or y + h + g > 1: return None
            at.append((x, y)); x += w + g; row = max(row, h)
        return at
    lo, hi = 0, 60 / max(i[0] for i in isles)
    for _ in range(30): k = (lo + hi) / 2; lo, hi = (k, hi) if place(k) else (lo, k)
    for (w, h, L, q), (x, y) in zip(isles, place(lo)):
        for l, v in zip(L, q * lo + (x, y)): l[u].uv = v
    bm.to_mesh(m); bm.free()
def baked(name, size):
    s = studio(); o = P.build(name); bpy.context.view_layer.objects.active = o; o.select_set(True); m = o.data; m.uv_layers.new(name='tile'); m.uv_layers.active = m.uv_layers['tile']; unfold(m, [i for i, q in enumerate(m.materials) if q.name.startswith('pic-') and 'pages' not in q.name], int(PX * size))
    px = int(PX * size); im = bpy.data.images.new('t', px, px); m.uv_layers['pic'].active_render = True
    for q in m.materials: n = q.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; q.node_tree.nodes.active = n; n.select = True
    for q in m.materials:
        for l in list(q.node_tree.links):
            if l.to_node.type == 'TEX_IMAGE': pass
        for n in q.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image != im and not n.inputs[0].links: v = q.node_tree.nodes.new('ShaderNodeUVMap'); v.uv_map = 'pic'; q.node_tree.links.new(v.outputs[0], n.inputs[0])
    b = s.render.bake; b.margin = 3; b.margin_type = 'EXTEND'; s.cycles.samples = 64; m.uv_layers.active = m.uv_layers['tile']; bpy.ops.object.bake(type='COMBINED'); im.filepath_raw = f'{OUT}/{name}.png'; im.file_format = 'PNG'; im.save(); seen(o, f'{OUT}/{name}.png', px); keep(name, *corners(o, 'tile'))
WALLS = dict(shelfA=(1.8, 2.1, 'celadon moonjar bluevase onggi bell kettle bowls candle smallchest mask ox lantern millstone'.split()), shelfB=(1.8, 2.1, 'radio boombox wallclock pendulum alarm dialphone turntable camera typewriter tv sewing iron scale suitcase'.split()), shelfC=(1.8, 2.1, None))
def wall(name):
    """shelves packed to the ceiling, photographed from the front, with their relief"""
    W, H, names = WALLS[name]; r = np.random.default_rng(sum(map(ord, name))); s = studio(1.05, .5); p = P.Piece(); D = .36; hs = [0, .37, .73, 1.08, 1.43, 1.77] if names else [0, .42, .84, 1.26, 1.68]
    p.box(W, .02, H, 'dark', 0, D / 2, 0)
    for z in hs[1:]: p.box(W, D, .025, 'lightwood' if name != 'shelfB' else 'pale', 0, 0, z - .025)
    p.made('rack'); src = {n: P.build(n) for n in names or []}
    for o in src.values(): o.location = (0, 0, -50)
    for k, z in enumerate(hs):
        top = (hs[k + 1] if k + 1 < len(hs) else H) - z - .04; x = -W / 2 + .01
        if not names:
            q = P.Piece()
            while x < W / 2 - .03:
                if r.random() < .24:
                    w = .22; zz = z
                    while zz < z + top - .05: h = r.uniform(.014, .04); P.book(q, r.uniform(.19, .22), .16, h, int(r.integers(0, 64)), x + .11 + r.normal(0, .005), -.06, zz, r.normal(0, .05)); zz += h
                    x += w + .01
                else: h = r.uniform(.014, .036); hh = r.uniform(.2, .27); P.book(q, hh, .16, h, int(r.integers(0, 64)), x, -.06 + r.normal(0, .012), z + hh / 2, 0, 0, math.pi / 2 + r.normal(0, .03)); x += h + .001
            x = -W / 2 + .1
            while x < W / 2 - .15: P.book(q, r.uniform(.19, .24), .16, r.uniform(.02, .04), int(r.integers(0, 64)), x, -.05, z + .27, r.normal(0, .1), 0, r.normal(0, .06)); x += r.uniform(.2, .4)
            q.made('books'); continue
        while x < W / 2 - .08:
            n = names[r.integers(0, len(names))]; o = src[n]; w, d, h = o.dimensions; k_ = min(1, top / h)
            if x + w * k_ > W / 2: x += .03; continue
            for back in ((1, 0) if h * k_ < top * .75 and d < .16 else (0,)): c = bpy.data.objects.new(n, o.data); s.collection.objects.link(c); c.scale = (k_,) * 3; b = np.array(o.bound_box); c.location = (x - b[:, 0].min() * k_, -.07 + back * .15 + r.normal(0, .01), z + (.05 if back else 0)); c.rotation_euler.z = r.normal(0, .12)
            x += w * k_ + r.uniform(.004, .03)
    bpy.context.view_layer.update(); shoot(s, f'{OUT}/{name}.png', W, H, 400, True); d = bpy.context.evaluated_depsgraph_get(); n, m = 24, 26; pos, uv, idx = [], [], []
    from PIL import Image
    Y = np.array([[(lambda q: q[1].y if q[0] else D / 2)(s.ray_cast(d, Vector(((i / n - .5) * W * .998, -5, j / m * H * .998 + .001)), Vector((0, 1, 0)))) for j in range(m + 1)] for i in range(n + 1)]).clip(-.3, D / 2); pos = [((i / n - .5) * W, Y[i, j], j / m * H) for i in range(n + 1) for j in range(m + 1)]; gx = np.gradient(Y, W / n, axis=0) * .35; gz = np.gradient(Y, H / m, axis=1) * .35; nor = np.stack([gx, -np.ones_like(gx), gz], -1).reshape(-1, 3); nor /= np.linalg.norm(nor, axis=1)[:, None]
    for i in range(n):
        for j in range(m): a, b = i * (m + 1) + j, (i + 1) * (m + 1) + j; idx += [a, b, b + 1, a, b + 1, a + 1]
    keep(name, pos, nor, [(i / n, j / m) for i in range(n + 1) for j in range(m + 1)], idx)
def main():
    a, n = int(sys.argv[1]), int(sys.argv[2]); os.makedirs(OUT, exist_ok=True); only = sys.argv[3:]; jobs = [('wall', k) for k in WALLS] + [('heap', k) for k in HEAPS] + [('flat', k) for k in FLAT] + [('bake', k) for k in P.MAKE if k not in FLAT]; t = time.time()
    for i, (how, k) in enumerate(jobs):
        if (only and k not in only) or i % n != a: continue
        if not only and os.path.exists(f'{OUT}/{k}.npz'): continue
        bpy.ops.wm.read_factory_settings(use_empty=True); P.MATS.clear(); P.R = np.random.default_rng(5)
        wall(k) if how == 'wall' else heap(k) if how == 'heap' else flat(k, *FLAT[k]) if how == 'flat' else baked(k, P.MAKE[k][1]); print(k, round(time.time() - t), flush=True)
if __name__ == '__main__': main()
