"""광장, 거리 생성기 공용 도구 (gen_city_plazas.py에서 떼어 낸 Acc, prism, box, cyl, blob, deck, 텍스처, 나무, 조명, Blender 내보내기).

쓰는 쪽에서 init(ax, az, H, build_dir, seed)로 앵커, 지형 함수, 출력 폴더를 넣는다. 함수들은 이 모듈 전역(AX, AZ, H, rng, PAVE ...)을 호출 때 읽는다.
"""
import math, os, random
import numpy as np
import bpy
from shapely.geometry import Polygon, Point, box as sbox
import shapely

AX = AZ = 0.0
H = None
BUILD = '/tmp'
rng = random.Random(1)


def init(ax, az, hfun, build_dir, seed):
    global AX, AZ, H, BUILD, rng
    AX, AZ, H, BUILD, rng = ax, az, hfun, build_dir, random.Random(seed)


def lin(h, k=1.0):
    def f(c):
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (min(1, f((h >> 16) & 255) * k), min(1, f((h >> 8) & 255) * k), min(1, f(h & 255) * k), 1.0)


class Acc:
    def __init__(self):
        self.v, self.f, self.c, self.uv, self.sm = [], [], [], [], []

    def mesh(self, P, F, C):
        b0 = len(self.v)
        self.v.extend(P); self.c.extend(C); self.uv.extend([(0.0, 0.0)] * len(P))
        for f in F:
            self.f.append(tuple(b0 + i for i in f)); self.sm.append(True)

    def poly(self, P, col, uvs=None, up=None):
        P = [tuple(map(float, p)) for p in P]
        if up is not None and len(P) >= 3:
            a = np.subtract(P[1], P[0]); b = np.subtract(P[2], P[0]); n = np.cross(a, b)
            if np.linalg.norm(n) < 1e-12: return
            if np.dot(n, up) < 0:
                P = P[::-1]
                if uvs: uvs = uvs[::-1]
        b0 = len(self.v)
        self.v.extend(P); self.f.append(tuple(range(b0, b0 + len(P)))); self.sm.append(False)
        cc = lin(col) if isinstance(col, int) else col
        self.c.extend([cc] * len(P))
        self.uv.extend(uvs if uvs else [(0.0, 0.0)] * len(P))


PAVE, LAWN, STONE, WATER, GLOW = Acc(), Acc(), Acc(), Acc(), Acc()
COLL, PLAT = [], []
L = lambda x, z, y: (x - AX, y, z - AZ)

C_CURB = 0xc9c4ba; C_CURB_D = 0x8f8b84; C_CAP = 0xd8d3c9; C_SOIL = 0x5a4a38; C_GRASS2 = 0x5d7d3e
C_POLE = 0x55585c; C_POLE_L = 0x7d8186; C_WOOD = 0x9a7550; C_LARCH = 0x8a6a4c; C_BARK = 0x5b4636
C_LEAF = [0x4f7a3a, 0x5a8540, 0x46703a, 0x638c45]; C_PINE = [0x2f5232, 0x355a36, 0x2b4a2e]; C_PINE_BARK = 0x7a4f35
C_WATER = 0x4f8aa6; C_JET = 0xd6ecf3; C_POT = [0x6d6a66, 0x8a6f5a, 0x3f4347, 0xa39d92]


def quad(acc, a, b, c, d, col, up, uvs=None):
    acc.poly([a, b, c, d], col, uvs, up)


def prism(acc, ring, y0, y1, col, top=True, colTop=None, sides=True):
    yf0 = y0 if callable(y0) else (lambda x, z, v=y0: v)
    yf1 = y1 if callable(y1) else (lambda x, z, v=y1: v)
    P = Polygon(ring)
    if not P.is_valid or P.area < 1e-6: return
    ring = list(P.exterior.coords)[:-1]
    cx, cz = P.centroid.x, P.centroid.y
    if sides:
        n = len(ring)
        for i in range(n):
            (ax, az), (bx, bz) = ring[i], ring[(i + 1) % n]
            nx, nz = bz - az, -(bx - ax)
            if (nx * ((ax + bx) / 2 - cx) + nz * ((az + bz) / 2 - cz)) < 0: nx, nz = -nx, -nz
            quad(acc, L(ax, az, yf0(ax, az)), L(bx, bz, yf0(bx, bz)), L(bx, bz, yf1(bx, bz)), L(ax, az, yf1(ax, az)), col, (nx, 0, nz))
    if top:
        for t in shapely.constrained_delaunay_triangles(P).geoms:
            c = list(t.exterior.coords)[:3]
            acc.poly([L(x, z, yf1(x, z)) for x, z in c], colTop if colTop is not None else col, None, (0, 1, 0))


def box(acc, x, z, w, d, y0, y1, col, yaw=0.0, top=True):
    ca, sa = math.cos(yaw), math.sin(yaw)
    ring = [(x + u * ca - v * sa, z + u * sa + v * ca) for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))]
    prism(acc, ring, y0, y1, col, top)


def cyl(acc, x, z, r0, r1, y0, y1, col, n=8, top=True):
    pts0 = [(x + r0 * math.cos(2 * math.pi * i / n), z + r0 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    pts1 = [(x + r1 * math.cos(2 * math.pi * i / n), z + r1 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    for i in range(n):
        a0, b0, a1, b1 = pts0[i], pts0[(i + 1) % n], pts1[i], pts1[(i + 1) % n]
        mx, mz = (a0[0] + b0[0]) / 2 - x, (a0[1] + b0[1]) / 2 - z
        quad(acc, L(a0[0], a0[1], y0), L(b0[0], b0[1], y0), L(b1[0], b1[1], y1), L(a1[0], a1[1], y1), col, (mx, 0, mz))
    if top and r1 > 0.01:
        acc.poly([L(px, pz, y1) for px, pz in pts1], col, None, (0, 1, 0))


def blob(acc, x, y, z, rx, ry, rz, col, jit=0.12, sub=1):
    t = (1 + 5 ** 0.5) / 2
    V = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    V = [tuple(np.array(v) / np.linalg.norm(v)) for v in V]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
         (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for _ in range(sub):
        mid = {}
        def m(a, b):
            k = (min(a, b), max(a, b))
            if k not in mid:
                p = (np.array(V[a]) + np.array(V[b])) / 2; V.append(tuple(p / np.linalg.norm(p))); mid[k] = len(V) - 1
            return mid[k]
        F = [f for a, b, c in F for f in ((a, m(a, b), m(c, a)), (b, m(b, c), m(a, b)), (c, m(c, a), m(b, c)), (m(a, b), m(b, c), m(c, a)))]
    J = [1 + jit * (rng.random() - 0.5) * 2 for _ in V]
    P = [(x - AX + v[0] * rx * J[i], y + v[1] * ry * J[i] * (0.8 if v[1] < 0 else 1), z - AZ + v[2] * rz * J[i]) for i, v in enumerate(V)]
    base = lin(col)[:3]
    C = [tuple(min(1, k * (0.78 + 0.34 * (v[1] + 1) / 2 + 0.06 * (rng.random() - 0.5))) for k in base) + (1.0,) for v in V]
    acc.mesh(P, F, C)


def tri_fill(acc, poly, yf, col, uvf=None):
    for g in getattr(poly, 'geoms', [poly]):
        if g.geom_type != 'Polygon' or g.area < 1e-4: continue
        for t in shapely.constrained_delaunay_triangles(g).geoms:
            c = list(t.exterior.coords)[:3]
            acc.poly([L(x, z, yf(x, z)) for x, z in c], col, [uvf(x, z) for x, z in c] if uvf else None, (0, 1, 0))


def deck(acc, poly, y_off=0.06, cell=3.0, col=0xffffff, scale=4.8):
    """다각형을 cell m 격자로 잘라 DEM을 따라 까는 텍스처 면."""
    if poly.is_empty: return
    x0, z0, x1, z1 = poly.bounds
    for cx in np.arange(math.floor(x0 / cell) * cell, x1, cell):
        for cz in np.arange(math.floor(z0 / cell) * cell, z1, cell):
            piece = poly.intersection(sbox(cx, cz, cx + cell, cz + cell))
            if not piece.is_empty and piece.area > 1e-4:
                tri_fill(acc, piece, lambda x, z: H(x, z) + y_off, col, lambda x, z: (x / scale, -z / scale))


def texture(name, S, fn):
    a = np.clip(fn(S), 0, 1)
    rgba = np.ones((S, S, 4), np.float32); rgba[:, :, :3] = a[::-1]
    img = bpy.data.images.new(name, S, S, alpha=False)
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = os.path.join(BUILD, name + '.png'); img.file_format = 'PNG'; img.save()
    return img


def pave_px(S):
    """화강석 판석: 0.6 x 0.6 m 정방형 바둑판 (서울광장, 청계광장 바닥 줄눈), 4.8 m 반복."""
    px_m = S / 4.8; rs = np.random.default_rng(7)
    tones = np.array([[0.75, 0.735, 0.71], [0.73, 0.715, 0.69], [0.77, 0.755, 0.73], [0.72, 0.705, 0.685], [0.745, 0.73, 0.705]], np.float32)
    sw = 0.6; n = 8
    X, Y = np.meshgrid(np.arange(S), np.arange(S)); xm, ym = X / px_m, Y / px_m
    ci = (xm // sw).astype(int) % n; cj = (ym // sw).astype(int) % n
    base = tones[rs.integers(0, len(tones), (n, n))[ci, cj]]
    grain = rs.normal(0, 0.03, (S, S)).astype(np.float32) + 0.5 * np.repeat(np.repeat(rs.normal(0, 0.03, (S // 4, S // 4)), 4, 0), 4, 1).astype(np.float32)
    spk = (rs.random((S, S)) < 0.012) * -0.16 + (rs.random((S, S)) < 0.01) * 0.08
    a = base * (1 + grain + spk)[:, :, None]
    gx_ = (xm % sw) * px_m; gy_ = (ym % sw) * px_m
    a[(gx_ < 1.1) | (gy_ < 1.1)] *= 0.8
    return a


def lawn_px(S):
    """난지형 잔디: 8 m 반복, 2 m 폭 깎은 결 줄무늬 (밝음, 어두움 교대) + 잎 잡음."""
    rs = np.random.default_rng(11); px_m = S / 8.0
    X, Y = np.meshgrid(np.arange(S), np.arange(S))
    stripe = np.where(((Y / px_m) // 2).astype(int) % 2 == 0, 1.06, 0.93)[:, :, None]
    base = np.array([0.30, 0.45, 0.17], np.float32)
    n1 = rs.normal(0, 0.07, (S, S)); n2 = np.repeat(np.repeat(rs.normal(0, 0.06, (S // 8, S // 8)), 8, 0), 8, 1)
    a = base * stripe * (1 + n1 + n2)[:, :, None]
    a[..., 0] += 0.04 * np.repeat(np.repeat(rs.random((S // 16, S // 16)), 16, 0), 16, 1)   # 마른 잎 반점
    return a


def tree(x, z, y, s=None, col=None):
    s = s or rng.uniform(0.85, 1.15)
    th = 3.4 * s
    cyl(STONE, x, z, 0.17 * s, 0.12 * s, y, y + th, C_BARK, n=6, top=False)
    col = col or rng.choice(C_LEAF)
    for dx, dy, dz, rr in ((0, 1.7, 0, 2.3), (1.4, 1.2, 0.6, 1.6), (-1.3, 1.3, -0.7, 1.6), (0.2, 3.0, -0.2, 1.7)):
        a = rng.uniform(0, 6.28); ca, sa = math.cos(a), math.sin(a)
        blob(STONE, x + (dx * ca - dz * sa) * s, y + th + dy * s, z + (dx * sa + dz * ca) * s, rr * s, rr * 0.78 * s, rr * s, col, jit=0.18)


def zelkova(x, z, y):
    """느티나무: 굵은 줄기에서 가지가 퍼지는 넓은 우산형 수관."""
    s = rng.uniform(1.0, 1.15)
    cyl(STONE, x, z, 0.26 * s, 0.18 * s, y, y + 2.8 * s, C_BARK, n=7, top=False)
    for a in np.linspace(0, 6.28, 5)[:-1] + rng.uniform(0, 1):
        bx, bz = x + math.cos(a) * 1.8 * s, z + math.sin(a) * 1.8 * s
        STONE.poly([L(x, z, y + 2.6 * s), L(bx, bz, y + 4.6 * s), L(bx + 0.12, bz + 0.12, y + 4.6 * s), L(x + 0.15, z + 0.15, y + 2.6 * s)], C_BARK, None, (math.cos(a + 1.57), 0, math.sin(a + 1.57)))
    col = rng.choice(C_LEAF)
    for dx, dy, dz, rr in ((0, 5.6, 0, 3.4), (2.3, 5.0, 0.8, 2.4), (-2.2, 5.1, -0.9, 2.4), (0.6, 5.2, 2.3, 2.3), (-0.7, 5.3, -2.3, 2.3), (0, 6.8, 0, 2.2)):
        blob(STONE, x + dx * s, y + dy * s, z + dz * s, rr * s, rr * 0.62 * s, rr * s, col, jit=0.16)


def pine(x, z, y, s=None):
    s = s or rng.uniform(0.95, 1.3)
    lean = rng.uniform(-0.8, 0.8); lz = rng.uniform(-0.5, 0.5)
    cyl(STONE, x, z, 0.2 * s, 0.14 * s, y, y + 3.0 * s, C_PINE_BARK, n=6, top=False)
    cyl(STONE, x + lean * 0.5, z + lz * 0.5, 0.14 * s, 0.09 * s, y + 3.0 * s, y + 5.6 * s, C_PINE_BARK, n=6, top=False)
    col = rng.choice(C_PINE)
    for k, (dy, rr) in enumerate(((3.6, 2.2), (4.7, 1.9), (5.8, 1.4), (6.6, 0.9))):
        blob(STONE, x + lean * k * 0.35 + rng.uniform(-0.3, 0.3), y + dy * s, z + lz * k * 0.3 + rng.uniform(-0.3, 0.3), rr * s, 0.6 * s, rr * s * 0.9, col, jit=0.22)


def light_pole(x, z, h=8.0):
    y = H(x, z) + 0.06
    cyl(STONE, x, z, 0.15, 0.15, y, y + 0.45, C_POLE, n=8)
    cyl(STONE, x, z, 0.08, 0.06, y + 0.45, y + h, C_POLE_L, n=8, top=False)
    box(STONE, x, z, 1.4, 0.24, y + h, y + h + 0.16, C_POLE)
    box(GLOW, x, z, 1.3, 0.2, y + h - 0.08, y + h, 0xfff0d0)


def planter_box(x, z, w, d, curb=0.45, seat=True):
    """화강석 화분대 (위 목재 앉음판), 보행 단(plat)으로 올라설 수 있다."""
    y = H(x, z)
    box(STONE, x, z, w, d, y + 0.02, y + curb, C_CURB)
    box(STONE, x, z, w - 0.9, d - 0.9, y + curb - 0.02, y + curb + 0.01, C_GRASS2)
    if seat:
        for sx, sz, sw, sd in ((0, -(d / 2 - 0.22), w, 0.44), (0, d / 2 - 0.22, w, 0.44), (-(w / 2 - 0.22), 0, 0.44, d - 0.88), (w / 2 - 0.22, 0, 0.44, d - 0.88)):
            box(STONE, x + sx, z + sz, sw, sd, y + curb, y + curb + 0.05, C_WOOD)
    PLAT.append({'pts': [[round(x + u - AX, 2), round(z + v - AZ, 2)] for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))], 'h': round(y + curb + 0.05, 2)})
    return y + curb


def pot(x, z, k):
    """이동식 화분: 원통 화분 + 둥근 관목 또는 작은 나무 (산단풍, 마가목)."""
    y = H(x, z) + 0.06
    r0 = rng.uniform(0.38, 0.5); ph = r0 * 1.3
    cyl(STONE, x, z, r0 * 0.82, r0, y, y + ph, C_POT[k % len(C_POT)], n=10)
    cyl(STONE, x, z, r0 * 0.92, r0 * 0.92, y + ph - 0.05, y + ph - 0.04, C_SOIL, n=10)
    if k % 3 == 0:
        cyl(STONE, x, z, 0.045, 0.035, y + ph, y + 1.5, C_BARK, n=5, top=False)
        col = rng.choice([0x9a4a30, 0x6b8a3a, 0xb0603a, 0x5a8540])
        for dx, dy, dz, rr in ((0, 1.85, 0, 0.55), (0.3, 1.65, 0.2, 0.4), (-0.25, 1.7, -0.2, 0.4)):
            blob(STONE, x + dx, y + dy, z + dz, rr, rr * 0.8, rr, col, jit=0.15)
    else:
        blob(STONE, x, y + ph + 0.12, z, r0 * 0.85, 0.26, r0 * 0.85, rng.choice([0x5a8540, 0x6a8f45, 0x4f7a3a]), jit=0.15)
        for _ in range(4):   # 꽃 송이
            a = rng.uniform(0, 6.28); rr = rng.uniform(0.1, r0 * 0.6)
            blob(STONE, x + rr * math.cos(a), y + ph + 0.3, z + rr * math.sin(a), 0.11, 0.07, 0.11, rng.choice([0xc0405a, 0xe0b040, 0xf0f0e8, 0x9a5ab0]), jit=0.1, sub=0)


def to_b(p):
    return (p[0], -p[2], p[1])


def make_obj(name, acc, mat, textured=False):
    if not acc.f: return None
    me = bpy.data.meshes.new(name)
    me.from_pydata([to_b(p) for p in acc.v], [], acc.f)
    me.update()
    col = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    lv = np.zeros(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', lv)
    col.data.foreach_set('color', np.array(acc.c, np.float32)[lv].ravel())
    if textured:
        uv = me.uv_layers.new(name='UVMap')
        uv.data.foreach_set('uv', np.array(acc.uv, np.float32)[lv].ravel())
    me.polygons.foreach_set('use_smooth', acc.sm)
    me.materials.append(mat)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def material(name, img=None, rough=0.8, metal=0.0, emissive=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True; m.use_backface_culling = True
    nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = rough; bsdf.inputs['Metallic'].default_value = metal
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    if img is not None:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img; tx.extension = 'REPEAT'
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        nt.links.new(tx.outputs['Color'], mix.inputs[6]); nt.links.new(vc.outputs['Color'], mix.inputs[7])
        nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
    else:
        nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    if emissive:
        bsdf.inputs['Emission Color'].default_value = lin(emissive)
        bsdf.inputs['Emission Strength'].default_value = 1.0
    return m


