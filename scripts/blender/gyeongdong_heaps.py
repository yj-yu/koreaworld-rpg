"""Pictures of heaped herbs for the herb street of Gyeongdong Market, seen from straight above. Own work, no photographs. MIT License.

python scripts/blender/gyeongdong_heaps.py OUT_DIR [name ...]     (bpy, numpy)

Every herb is modelled as single pieces (berries, slices, roots, bark), a thousand or so are dropped on each other in random
positions and rendered with soft light. The pictures are drawn on the relief of the heaps in gen_gyeongdong_market.py.
Shapes and colours were compared by eye with photographs of the market. They are estimates, not botanical models.
"""
import math, os, random, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector, noise

SIZE = 384   # rendered, reduced to 192 in the atlas
lin = lambda h: tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))


def mesh(name, verts, faces, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata(verts, [], faces); m.update()
    for p in m.polygons: p.use_smooth = smooth
    return m


def ball(rx, ry, rz, wrinkle=0, seed=0, n=14, bend=0, point=0):
    V, F = [], []
    for j in range(n + 1):
        t = math.pi * j / n
        for i in range(n):
            a = 2 * math.pi * i / n; k = math.sin(t) ** (1 + point * .6)
            p = Vector((k * math.cos(a), k * math.sin(a), math.cos(t)))
            if wrinkle: p *= 1 + wrinkle * noise.noise(p * 2.6 + Vector((seed, 0, 0))) + wrinkle * .6 * noise.noise(Vector((p.x * 7, p.y * 7, p.z * 1.6 + seed)))
            V.append((p.x * rx + bend * (p.z ** 2), p.y * ry, p.z * rz))
    for j in range(n):
        for i in range(n): F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    return mesh('ball', V, F)


def slice_(rx, ry, th, seed=0, wob=.12, n=20, warp=.12):
    """a cut root: two faces and a rim"""
    V, F = [], []; R = [1 + wob * noise.noise(Vector((math.cos(2 * math.pi * i / n) * 1.3, math.sin(2 * math.pi * i / n) * 1.3, seed))) for i in range(n)]
    for z in (-1, 1):
        for q in (0, .55, .93, 1):
            for i in range(n):
                a = 2 * math.pi * i / n; x, y = math.cos(a) * rx * R[i] * q, math.sin(a) * ry * R[i] * q
                V.append((x, y, z * th * (.5 if q < 1 else .38) + warp * (x * x / rx - y * y / ry)))
    for s in (0, 1):
        for k in range(3):
            o = s * 4 * n + k * n
            for i in range(n):
                f = (o + i, o + (i + 1) % n, o + n + (i + 1) % n, o + n + i); F.append(f if s else f[::-1])
    for i in range(n): F.append((3 * n + i, 3 * n + (i + 1) % n, 7 * n + (i + 1) % n, 7 * n + i))
    m = mesh('slice', V, F); m.materials.append(None); m.materials.append(None)
    for p in m.polygons:
        r = max(math.hypot(m.vertices[i].co.x / rx, m.vertices[i].co.y / ry) for i in p.vertices); p.material_index = 1 if r > .97 and abs(p.normal.z) < .9 else 0
    return m


def root(L, r0, r1, seed, legs=0, wig=.18, n=8, rings=14):
    """a tapering root, with legs like ginseng when asked"""
    V, F = [], []
    def limb(p, d, L, r0, r1, s, rings):
        o = len(V); q = p.copy(); d = d.normalized(); side = d.orthogonal().normalized(); up = d.cross(side)
        for k in range(rings + 1):
            t = k / rings; r = (r0 + (r1 - r0) * t) * (1 + .12 * math.sin(k * 2.3 + s)) * (.45 if k == 0 else 1) * (.3 if k == rings else 1)
            for i in range(n):
                a = 2 * math.pi * i / n; V.append(tuple(q + (side * math.cos(a) + up * math.sin(a)) * r))
            d = (d + (side * noise.noise(Vector((s, t * 3, 0))) + up * noise.noise(Vector((s, 9, t * 3)))) * wig).normalized(); q = q + d * L / rings
        for k in range(rings):
            for i in range(n): F.append((o + k * n + i, o + k * n + (i + 1) % n, o + (k + 1) * n + (i + 1) % n, o + (k + 1) * n + i))
        return q, d
    q, d = limb(Vector((-L * .45, 0, 0)), Vector((1, 0, 0)), L * (.5 if legs else .95), r0, r1 if not legs else r0 * .85, seed, rings)
    R = random.Random(seed)
    for k in range(legs):
        a = (k - (legs - 1) / 2) * .55; limb(q - d * r0 * 1.1, Vector((1, math.sin(a), R.uniform(-.2, .2))), L * R.uniform(.35, .55), r0 * R.uniform(.45, .62), r0 * .09, seed + k * 7, 10)
        for _ in range(2): limb(q + d * L * R.uniform(.05, .25) + Vector((0, a * L * .2, 0)), Vector((1, a + R.uniform(-.8, .8), 0)), L * .22, r0 * .11, r0 * .03, seed + k + _, 5)
    return mesh('root', V, F)


def strip(L, w, th, curl, seed, n=10):
    """bark or a long slice, curled across its width"""
    V, F = [], []
    for k in range(n + 1):
        t = k / n
        for s in (0, 1):
            for i in range(7):
                a = (i / 6 - .5) * curl; r = w / max(curl, .01) - s * th if curl > .3 else 0
                y, z = (math.sin(a) * r, math.cos(a) * r - w / curl) if curl > .3 else ((i / 6 - .5) * w, s * -th)
                V.append(((t - .5) * L, y * (1 + .1 * noise.noise(Vector((t * 4, seed, 0)))), z + .05 * L * noise.noise(Vector((t * 2, 0, seed)))))
    for k in range(n):
        for s in (0, 1):
            for i in range(6):
                o = (k * 2 + s) * 7 + i; f = (o, o + 1, o + 15, o + 14); F.append(f if not s else f[::-1])
        for i, s in ((0, 1), (6, -1)):
            o = k * 14 + i; f = (o, o + 7, o + 21, o + 14); F.append(f if s > 0 else f[::-1])
    for k in (0, n):
        for i in range(6): o = k * 14 + i; F.append((o, o + 7, o + 8, o + 1) if not k else (o + 1, o + 8, o + 7, o))
    return mesh('strip', V, F, False)


def paint(name, a, b, rough=.7, scale=40, spots=None, bump=.3, ring=None, coat=0):
    """a and b: the two tones of a piece, mixed by grain and differing from piece to piece. ring: (colour, radius) of a core, for slices"""
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; P = N['Principled BSDF']
    ob = N.new('ShaderNodeObjectInfo'); co = N.new('ShaderNodeTexCoord'); no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = scale; no.inputs['Detail'].default_value = 5
    L.new(co.outputs['Object'], no.inputs['Vector'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; ad = N.new('ShaderNodeMath'); ad.operation = 'ADD'; sub = N.new('ShaderNodeMath'); sub.operation = 'MULTIPLY_ADD'; sub.inputs[1].default_value = .9; sub.inputs[2].default_value = -.45
    L.new(ob.outputs['Random'], sub.inputs[0]); L.new(no.outputs['Fac'], ad.inputs[0]); L.new(sub.outputs[0], ad.inputs[1]); ad.use_clamp = True
    L.new(ad.outputs[0], mx.inputs['Factor']); mx.inputs['A'].default_value = (*lin(a), 1); mx.inputs['B'].default_value = (*lin(b), 1); out = mx.outputs['Result']
    if ring:
        ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(co.outputs['Object'], ln.inputs[0]); rp = N.new('ShaderNodeValToRGB')
        rp.color_ramp.elements[0].position = ring[1] * .75; rp.color_ramp.elements[0].color = (1, 1, 1, 1); rp.color_ramp.elements[1].position = ring[1]; rp.color_ramp.elements[1].color = (0, 0, 0, 1)
        sc = N.new('ShaderNodeMath'); sc.operation = 'MULTIPLY'; sc.inputs[1].default_value = 10; L.new(ln.outputs['Value'], sc.inputs[0]); L.new(sc.outputs[0], rp.inputs[0])
        m2 = N.new('ShaderNodeMix'); m2.data_type = 'RGBA'; L.new(rp.outputs[0], m2.inputs['Factor']); L.new(out, m2.inputs['A']); m2.inputs['B'].default_value = (*lin(ring[0]), 1); out = m2.outputs['Result']
    L.new(out, P.inputs['Base Color']); P.inputs['Roughness'].default_value = rough; P.inputs['Coat Weight'].default_value = coat
    P.inputs['Subsurface Weight'].default_value = .08; P.inputs['Subsurface Scale'].default_value = .003
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump; bu.inputs['Distance'].default_value = .001; L.new(no.outputs['Fac'], bu.inputs['Height']); L.new(bu.outputs[0], P.inputs['Normal'])
    return m


# name: (pieces, tilt of the pieces, [meshes], [materials]). Metres. The picture shows WIDE metres.
WIDE = .30
def kinds():
    A = lambda f, n: [f(i) for i in range(n)]
    return {
        'licorice':  (620, .5, lambda: A(lambda i: slice_(.017, .008 + .001 * (i % 3), .003, i), 6), [paint('l', 'e3c06a', 'c89a42', scale=90, ring=('f0d892', .07)), paint('l2', '6b4a28', '8a6236')]),
        'angelica':  (430, .6, lambda: A(lambda i: slice_(.018, .011 + .003 * (i % 2), .003, i, .35, 24), 6), [paint('a', 'ead9b0', 'd2b67e', scale=70, ring=('c79c58', .07)), paint('a2', '6a4c2a', '94703f')]),
        'astragalus': (330, .3, lambda: A(lambda i: strip(.085, .010, .0018, .1, i), 6), [paint('s', 'eedfae', 'd8bd77', scale=60)]),
        'peony':     (620, .5, lambda: A(lambda i: slice_(.012, .010, .0025, i, .12), 5), [paint('p', 'e8cfbd', 'd3a892', scale=60, ring=('f1e2d4', .05)), paint('p2', '8f6350', 'a97c66')]),
        'atractylodes': (360, 1.4, lambda: A(lambda i: ball(.013, .011, .017, .5, i * 3.1), 6), [paint('t', 'cbb083', '9b7b4d', scale=60, bump=.8)]),
        'goji':      (1500, 1.5, lambda: A(lambda i: ball(.0042, .004, .0085, .35, i * 2.3, 10, .002), 6), [paint('g', 'c8281c', '8e120f', .42, 120, coat=.25)]),
        'cornus':    (1500, 1.5, lambda: A(lambda i: ball(.0055, .004, .0075, .75, i * 1.7, 12), 6), [paint('c', '7c1420', '3c0810', .4, 90, coat=.3)]),
        'omija':     (2100, 1.5, lambda: A(lambda i: ball(.0045, .0045, .0042, .4, i * 1.9, 10), 5), [paint('o', '6e1820', '2a090d', .45, 90, coat=.3)]),
        'jujube':    (340, 1.4, lambda: A(lambda i: ball(.011, .0105, .0155, .28, i * 2.9, 18), 6), [paint('j', '8c2414', '551008', .35, 45, bump=.7, coat=.4)]),
        'ophiopogon': (1300, 1.4, lambda: A(lambda i: ball(.0036, .0034, .011, .2, i, 10, .001, 1), 6), [paint('m', 'e2cd92', 'c19f5a', .5, 60, coat=.15)]),
        'cassia':    (3600, 1.5, lambda: A(lambda i: ball(.0026, .0022, .0044, .15, i, 8), 4), [paint('k', '6f4a22', '3a240f', .35, 60, coat=.4)]),
        'reishi':    (170, .35, lambda: A(lambda i: strip(.11, .013, .006, .1, i), 6), [paint('r', '8a5a34', '4a2a18', .55, 40)]),
        'cinnamon':  (120, .25, lambda: A(lambda i: strip(.13, .035, .002, 3.6 + .5 * (i % 3), i, 12), 6), [paint('n', '9a5a30', '61361c', .7, 40, bump=.6)]),
        'ginseng':   (46, .25, lambda: A(lambda i: root(.17, .0125 + .002 * (i % 3), .006, i * 5 + 1, 2 + i % 2), 7), [paint('i', 'efe0bd', 'd5b982', .6, 45, bump=.5)]),
        'peel':      (420, .8, lambda: A(lambda i: strip(.022, .017, .0014, 1.5, i, 6), 6), [paint('e', 'cf7a26', '96480f', .6, 70, bump=.8)]),
    }


def render(name, out):
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 48; S.cycles.use_denoising = False; S.cycles.device = 'CPU'
    S.render.resolution_x = S.render.resolution_y = SIZE; S.view_settings.view_transform = 'Standard'
    n, tilt, make, mats = kinds()[name]; R = random.Random(5); shapes = make()
    for m in shapes:
        while len(m.materials) < len(mats): m.materials.append(None)
        for i, q in enumerate(mats): m.materials[i] = q
    H = .05
    for i in range(int(n * 1.7)):
        o = bpy.data.objects.new('p', R.choice(shapes)); S.collection.objects.link(o); s = R.uniform(.8, 1.2)
        o.matrix_world = Matrix.Translation((R.uniform(-.6, .6) * WIDE, R.uniform(-.6, .6) * WIDE, H * (i / (n * 1.7)) ** .8)) @ Matrix.Rotation(R.uniform(0, 7), 4, 'Z') @ Matrix.Rotation(R.uniform(-tilt, tilt), 4, 'X') @ Matrix.Rotation(R.uniform(-tilt, tilt), 4, 'Y') @ Matrix.Scale(s, 4)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); g = bpy.context.object; g.data.materials.append(mats[0])
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.type = 'ORTHO'; c.data.ortho_scale = WIDE; c.location = (0, 0, 1); S.collection.objects.link(c); S.camera = c
    W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (1, .98, .95, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .75
    l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = 1.9; l.data.angle = .35; l.rotation_euler = (.45, -.35, 0); S.collection.objects.link(l)
    S.render.filepath = os.path.join(out, name + '.png'); bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or list(kinds()): render(name, out)
