"""서울광장, 청계광장 전용 히어로 GLB 생성기 (Blender 4.2 bpy, 헤드리스)

사용: /tmp/bpyvenv/bin/python scripts/gwanghwamun/gen_city_plazas.py seoul-plaza|cheonggye-plaza   (bpy==4.2.0, shapely, numpy, /tmp에서 실행)

입력
  data/gwanghwamun/overture-seoul-plaza.json  Overture Maps 2026-11-18.0 (OSM 유래, ODbL): 서울광장 보행 면, 잔디(park 서울광장),
                                              청계광장 면(plaza 청계광장), 화단, 잔디, 스프링 점, 중학천 물길
  public/chunks/c_*.bin                       차도(c <= 5) 리본 폭: 광장 판석이 차도를 덮지 않게 뺀다 (dump-roads.mjs)
  public/chunks/height_*.bin                  게임 DEM (서울광장은 flatten_seoul_plaza_dem.py로 구덩이를 메운 뒤)
  data/gwanghwamun/city-plazas.json           OSM에 없는 배치(소나무, 느티나무 화분, 이동식 화분, 목재길, 캔들분수, 팔석담, 조명) 근거와 estimated 플래그
출력
  public/models/heroes/{area}.glb             (gltfpack 전 원본, build-city-plazas.sh가 양자화)
  build/gwanghwamun/{area}.meta.json          앵커, 충돌, 보행 단(plat), 제외 면

재질 (근거리 DC): Plaza_Pave(판석 텍스처), Plaza_Lawn(잔디 텍스처, 서울광장만), Plaza_Stone(정점색), Plaza_Water, Plaza_Glow
Copy-First: Acc, prism, box, cyl, blob, deck, tree, pine, make_obj, material, 판석 텍스처는 scripts/gwanghwamun/gen_square.py(같은 저장소)에서 가져왔다.
"""
import json, math, os, subprocess, random, sys
import numpy as np
import bpy
from shapely.geometry import Polygon, Point, box as sbox, LineString
from shapely.ops import unary_union
import shapely

AREA = sys.argv[-1]
assert AREA in ('seoul-plaza', 'cheonggye-plaza'), AREA
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BUILD = os.path.join(ROOT, 'build', 'gwanghwamun')
OUT = os.path.join(ROOT, 'public', 'models', 'heroes', AREA + '.glb')
os.makedirs(BUILD, exist_ok=True)
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
SRC = json.load(open(os.path.join(ROOT, 'data/gwanghwamun/overture-seoul-plaza.json')))
LAY = json.load(open(os.path.join(ROOT, 'data/gwanghwamun/city-plazas.json')))[AREA]
CG = json.load(open(os.path.join(ROOT, 'public/data/cheonggyecheon.json')))   # 청계천 석축 수로 (다른 스레드, 머리 위치와 깊이만 읽음)
toX = lambda lon: (lon - O['lon']) * O['kx']
toZ = lambda lat: (O['lat'] - lat) * O['kz']
AX, AZ = LAY['anchor']
rng = random.Random(2004 if AREA == 'seoul-plaza' else 2005)
LIFT = 0.07   # 판석(+0.06)이 보행로 리본(+0.075), 차도(+0.11) 위로 오도록 (광화문광장과 같은 값)


def ring_of(g):
    if g['t'] == 'multi': g = g['parts'][0]
    c = g['c']
    while isinstance(c[0][0], list): c = c[0]
    return [(toX(lo), toZ(la)) for la, lo in c]


def find_poly(kind, cls, bounds):
    for e in SRC['land_use']:
        if e['g']['t'] != 'poly' or e['class'] != cls: continue
        P = Polygon(ring_of(e['g']))
        if [round(v) for v in P.bounds] == bounds: return P.buffer(0)
    raise SystemExit(f'{kind} {cls} {bounds} 없음')


if AREA == 'seoul-plaza':
    plaza = find_poly('광장', 'pedestrian', [-60, 28, 80, 164])
    lawn = find_poly('잔디', 'park', [-35, 56, 33, 139])
    beds = [find_poly('화단', 'grass', [-51, 119, -37, 143])]
else:
    plaza = find_poly('광장', 'plaza', [-52, -316, 49, -284])
    lawn = None
    beds = [find_poly('화단', 'garden', [-51, -315, -41, -292]), find_poly('잔디', 'grass', [-34, -310, -14, -294]).difference(Point(*LAY['spring']).buffer(4.3, 24))]
x0_, z0_, x1_, z1_ = plaza.bounds

# ── 차도 리본 빼기 ────────────────────────────────────────────────────────────
r = subprocess.run(['node', os.path.join(ROOT, 'scripts/gwanghwamun/dump-roads.mjs')], input=json.dumps([x0_, z0_, x1_, z1_]),
                   capture_output=True, text=True, check=True, cwd=ROOT)
roads = unary_union([LineString(rd['pts']).buffer(rd['w'] / 2 + 0.3, cap_style=2) for rd in json.loads(r.stdout) if len(rd['pts']) > 1])
if AREA == 'cheonggye-plaza':   # 광장 판석을 수로 머리 벽까지 잇는다
    s0 = CG['s'][0]
    plaza = unary_union([plaza, sbox(x1_ - 8, s0[1] - s0[3], s0[0] - 0.6, s0[1] + s0[2])])
plaza = plaza.difference(roads)
if plaza.geom_type == 'MultiPolygon': plaza = max(plaza.geoms, key=lambda g: g.area)
plaza = plaza.buffer(0.3).buffer(-0.3).simplify(0.15)
beds = [b.intersection(plaza.buffer(-0.3)) for b in beds]
beds = [max(getattr(b, 'geoms', [b]), key=lambda g: g.area) for b in beds if not b.is_empty]

# ── DEM: 1 m 격자 표본 → 쌍선형 보간 ─────────────────────────────────────────
GX0, GZ0 = math.floor(x0_) - 8, math.floor(z0_) - 8
gx = np.arange(GX0, math.ceil(x1_) + 9, 1.0); gz = np.arange(GZ0, math.ceil(z1_) + 9, 1.0)
r = subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps([[float(x), float(z)] for z in gz for x in gx]),
                   capture_output=True, text=True, check=True, cwd=ROOT)
HG = np.array(json.loads(r.stdout), np.float64).reshape(len(gz), len(gx))
DEMY = float(HG[int(AZ - GZ0), int(AX - GX0)])


def H(x, z):
    fx = min(max(x - GX0, 0), len(gx) - 1.001); fz = min(max(z - GZ0, 0), len(gz) - 1.001)
    i, j = int(fx), int(fz); u, v = fx - i, fz - j
    a, b, c, d = HG[j, i], HG[j, i + 1], HG[j + 1, i], HG[j + 1, i + 1]
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v - DEMY + LIFT


def Hmax(poly, step=1.0):
    x0, z0, x1, z1 = poly.bounds
    return max(H(x, z) for x in np.arange(x0, x1 + 0.01, step) for z in np.arange(z0, z1 + 0.01, step) if poly.buffer(0.5).contains(Point(x, z)))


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


# ════════════════════════════════════════════════════════════════════════════
if AREA == 'seoul-plaza':
    beds_u = unary_union(beds)
    floor = plaza.difference(lawn.buffer(0.02)).difference(beds_u)
    deck(PAVE, floor, col=lin(0xf2f0ec))
    # 잔디 둘레 화강석 경계석 (폭 0.35 m, 판석보다 3 cm 높음)
    rim = lawn.difference(lawn.buffer(-0.35))
    tri_fill(STONE, rim, lambda x, z: H(x, z) + 0.09, C_CAP)
    prism(STONE, list(lawn.exterior.coords)[:-1], lambda x, z: H(x, z) + 0.04, lambda x, z: H(x, z) + 0.09, C_CURB, top=False)
    turf = lawn.buffer(-0.35)
    walk = None
    if LAY.get('boardwalk'):
        (bx0, bz0), (bx1, bz1) = LAY['boardwalk']['line']
        walk = LineString([(bx0, bz0), (bx1, bz1)]).buffer(LAY['boardwalk']['w'] / 2, cap_style=2).intersection(turf)
        turf = turf.difference(walk)
    deck(LAWN, turf, y_off=0.075, cell=4.0, scale=8.0)
    if walk is not None and not walk.is_empty:   # 낙엽송 목재길 (판재 0.15 m 폭 줄눈 = 짙은 띠)
        tri_fill(STONE, walk, lambda x, z: H(x, z) + 0.1, C_LARCH)
        prism(STONE, list(walk.exterior.coords)[:-1], lambda x, z: H(x, z) + 0.06, lambda x, z: H(x, z) + 0.1, 0x6e5238, top=False)
        (bx0, bz0), (bx1, bz1) = LAY['boardwalk']['line']
        Lw = math.hypot(bx1 - bx0, bz1 - bz0); ux, uz = (bx1 - bx0) / Lw, (bz1 - bz0) / Lw
        for s in np.arange(0.6, Lw, 1.2):
            px, pz = bx0 + ux * s, bz0 + uz * s
            seg = LineString([(px - uz * 2, pz + ux * 2), (px + uz * 2, pz - ux * 2)]).buffer(0.03, cap_style=2).intersection(walk)
            if not seg.is_empty and seg.geom_type == 'Polygon':
                tri_fill(STONE, seg, lambda x, z: H(x, z) + 0.102, 0x5e4630)
    # 화단 (잔디 서쪽 작은 녹지): 낮은 경계석 + 관목
    for b in beds:
        prism(STONE, list(b.exterior.coords)[:-1], lambda x, z: H(x, z) + 0.02, lambda x, z: H(x, z) + 0.3, C_CURB, colTop=C_GRASS2)
        bx0, bz0, bx1, bz1 = b.bounds
        for k in range(10):
            px, pz = rng.uniform(bx0 + 1, bx1 - 1), rng.uniform(bz0 + 1, bz1 - 1)
            if b.buffer(-0.8).contains(Point(px, pz)): blob(STONE, px, H(px, pz) + 0.6, pz, 0.8, 0.5, 0.8, rng.choice(C_LEAF), sub=0)
    # 소나무 24그루 (2023 식재, 광장 양쪽: 잔디 서쪽, 동쪽 끝 무리, 위치 추정)
    for gx_, gz_, n in LAY['pines']:
        k = 0
        for _ in range(200):
            if k >= n: break
            px, pz = gx_ + rng.gauss(0, 5.0), gz_ + rng.gauss(0, 8.0)
            if not lawn.buffer(-1.5).contains(Point(px, pz)): continue
            if walk is not None and walk.buffer(1.5).contains(Point(px, pz)): continue
            pine(px, pz, H(px, pz) + 0.075); k += 1
    # 느티나무 화분대 6곳 (2025.11 ~ 2026.04 2차 조성, 광장 동쪽, 위치 추정)
    for px, pz in LAY['zelkova']:
        if not floor.buffer(-0.4).contains(sbox(px - 2.5, pz - 2.5, px + 2.5, pz + 2.5)): print('skip zelkova', px, pz); continue
        top = planter_box(px, pz, 5.0, 5.0)
        zelkova(px, pz, top)
        COLL.append([round(px - 0.35 - AX, 2), round(px + 0.35 - AX, 2), round(pz - 0.35 - AZ, 2), round(pz + 0.35 - AZ, 2), round(top + 3, 2)])
    # 이동식 화분 (약 300개 중 잔디 둘레 일부, 위치 추정)
    edge = lawn.buffer(LAY['pots_offset']).exterior
    k = 0
    for s in np.arange(0, edge.length, LAY['pots_step']):
        p = edge.interpolate(s)
        if floor.buffer(-0.8).contains(p): pot(p.x, p.y, k); k += 1
    NPOT = k
    # 조명주 (광장 둘레, 28 m 간격, 위치 추정)
    ring = plaza.buffer(-2.5).exterior
    for s in np.arange(5, ring.length, 28.0):
        p = ring.interpolate(s)
        if floor.buffer(-0.5).contains(p): light_pole(p.x, p.y, 9.0)
    # 잔디 둘레 바닥 매립등 (야간 타원 윤곽)
    for s in np.arange(0, lawn.exterior.length, 3.0):
        p = lawn.buffer(0.6).exterior.interpolate(s * lawn.buffer(0.6).exterior.length / lawn.exterior.length)
        box(GLOW, p.x, p.y, 0.25, 0.25, H(p.x, p.y) + 0.06, H(p.x, p.y) + 0.075, 0xfff3dd)
    excl_src = unary_union([plaza.buffer(0.5)])
    plat_d = [plaza.simplify(0.2)]
    info = {'pots': NPOT}
else:
    # ── 청계광장 ───────────────────────────────────────────────────────────────
    beds_u = unary_union(beds)
    ff = LAY['fountain']; fx0, fz0, fx1, fz1 = ff['box']
    fpool = sbox(fx0, fz0, fx1, fz1)
    floor = plaza.difference(beds_u).difference(fpool)
    deck(PAVE, floor, col=lin(0xf4f2ee))
    # 짙은 화강석 남북 띠 (8 m 간격, 줄눈 리듬, 추정)
    for xx in np.arange(x0_ + 4, x1_, 8.0):
        band = sbox(xx - 0.3, z0_, xx + 0.3, z1_).intersection(floor.buffer(-0.2))
        for g in getattr(band, 'geoms', [band]):
            if g.geom_type == 'Polygon' and g.area > 0.05: tri_fill(STONE, g, lambda x, z: H(x, z) + 0.072, C_CURB_D)
    # 서쪽 화단 (OSM garden), 스프링 둘레 잔디 (OSM grass)
    for b in beds:
        flower = b.bounds[2] < -40
        prism(STONE, list(b.exterior.coords)[:-1], lambda x, z: H(x, z) + 0.02, lambda x, z: H(x, z) + (0.4 if flower else 0.14), C_CURB, top=False)
        inner = b.buffer(-0.3, join_style=2)
        tri_fill(STONE, b.difference(inner), lambda x, z: H(x, z) + (0.4 if flower else 0.14), C_CAP)
        if flower:
            tri_fill(STONE, inner, lambda x, z: H(x, z) + 0.34, C_SOIL)
            bx0, bz0, bx1, bz1 = inner.bounds
            for k in range(36):
                px, pz = rng.uniform(bx0 + 0.4, bx1 - 0.4), rng.uniform(bz0 + 0.4, bz1 - 0.4)
                if inner.buffer(-0.4).contains(Point(px, pz)):
                    blob(STONE, px, H(px, pz) + 0.55, pz, 0.55, 0.32, 0.55, rng.choice([0x5a8540, 0x4f7a3a, 0xc04a5a, 0xe0b040, 0xd06a30]), jit=0.25, sub=0)
        else:
            deck(LAWN, inner, y_off=0.12, cell=4.0, scale=8.0)
    # 스프링 받침 원형 기단 (조형물 자체는 cheonggye-spring 히어로)
    sx, sz = LAY['spring']
    cyl(STONE, sx, sz, 4.2, 4.2, H(sx, sz) + 0.04, H(sx, sz) + 0.32, C_CURB_D, n=24)
    cyl(STONE, sx, sz, 3.8, 3.8, H(sx, sz) + 0.32, H(sx, sz) + 0.34, C_CAP, n=24)
    for k in range(10):   # 기단 둘레 상향 조명
        a = 2 * math.pi * k / 10
        box(GLOW, sx + 4.0 * math.cos(a), sz + 4.0 * math.sin(a), 0.3, 0.3, H(sx, sz) + 0.34, H(sx, sz) + 0.36, 0xfff0d0)
    PLAT.append({'pts': [[round(sx + 4.2 * math.cos(2 * math.pi * k / 12) - AX, 2), round(sz + 4.2 * math.sin(2 * math.pi * k / 12) - AZ, 2)] for k in range(12)], 'h': round(Hmax(Point(sx, sz).buffer(4.2)) + 0.34, 2)})
    # 캔들분수: 얕은 수반 + 세 줄 물기둥 + 수반 테두리 3색 조명 (위치, 크기 추정)
    fy = Hmax(fpool) + 0.0
    prism(STONE, list(fpool.exterior.coords)[:-1], lambda x, z: H(x, z) + 0.02, fy + 0.42, C_CURB, top=False)
    inner = fpool.buffer(-0.45, join_style=2)
    tri_fill(STONE, fpool.difference(inner), lambda x, z: fy + 0.42, C_CAP)
    tri_fill(WATER, inner, lambda x, z: fy + 0.36, C_WATER)
    for row, zz in enumerate(np.linspace(fz0 + 1.6, fz1 - 1.6, 3)):
        for xx in np.arange(fx0 + 1.4, fx1 - 1.0, 1.6):
            hgt = 1.6 if row == 1 else 1.1
            cyl(WATER, xx, zz, 0.09, 0.03, fy + 0.36, fy + 0.36 + hgt, C_JET, n=6, top=False)
            blob(WATER, xx, fy + 0.4, zz, 0.28, 0.08, 0.28, C_JET, jit=0.3, sub=0)
            cyl(GLOW, xx, zz, 0.14, 0.14, fy + 0.34, fy + 0.37, 0xfff0d0, n=6)
    COLL.append([round(fx0 - AX, 2), round(fx1 - AX, 2), round(fz0 - AZ, 2), round(fz1 - AZ, 2), round(fy + 0.42, 2)])
    # 팔석담과 2단 폭포: 청계천 수로 머리(public/data/cheonggyecheon.json 첫 점, 도로보다 depth m 낮은 석축 수로) 벽에서
    # 광장 높이 → 중간 단 → 수로 물길로 떨어지는 2단 낙수. 머리 벽, 중간 단, 팔석담 8도석은 이 GLB가 그린다 (너비, 단 높이 추정).
    wf = LAY['falls']; hx = CG['s'][0][0]; hz = CG['s'][0][1]; czn, czs = hz - CG['s'][0][3], hz + CG['s'][0][2]
    top = CG['s'][0][4] - DEMY + LIFT; flo = top - CG['depth']; wz0, wz1 = wf['z']; lx = hx + wf['ledge']
    ymid = flo + (top - flo) * 0.5
    box(STONE, hx - 0.3, (czn + czs) / 2, 0.6, czs - czn, flo - 0.3, top + 0.06, 0x8f8a80)                     # 머리 석축 벽
    box(STONE, (hx + lx) / 2, (wz0 + wz1) / 2, lx - hx, wz1 - wz0 + 1.2, flo - 0.3, ymid - 0.05, 0x6f6c66)          # 중간 단
    box(WATER, (hx + lx) / 2, (wz0 + wz1) / 2, lx - hx - 0.2, wz1 - wz0, ymid - 0.05, ymid + 0.02, C_WATER)      # 중간 단 물
    for xa, ya, yb in ((hx + 0.02, top, ymid), (lx + 0.02, ymid, flo + 0.12)):
        quad(WATER, L(xa, wz0, ya), L(xa, wz1, ya), L(xa + 0.25, wz1, yb), L(xa + 0.25, wz0, yb), C_JET, (1, 0.2, 0))   # 낙수 막
        box(WATER, xa + 0.6, (wz0 + wz1) / 2, 0.9, wz1 - wz0, yb - 0.02, yb + 0.07, 0xe8f4f8)                          # 물보라
        box(GLOW, xa - 0.03, (wz0 + wz1) / 2, 0.04, wz1 - wz0 - 0.4, ya - 0.14, ya - 0.06, 0xbfe6ff)                   # 낙수 윗턱 조명
    stone_cols = [0xb9b2a6, 0x8e8a83, 0xa59a8a, 0x7d7a74, 0xc2b8a8, 0x96887a, 0xaaa59c, 0x847d70]
    k = 0
    for zz in (wz0 - 1.0, wz1 + 1.0):                                                                           # 팔석담: 폭포 양옆 8도석
        for i in range(4):
            px = hx + 0.9 + i * 1.5
            box(STONE, px, zz + rng.uniform(-0.3, 0.3), rng.uniform(1.0, 1.4), rng.uniform(0.9, 1.3), flo + 0.2, flo + 0.4 + rng.uniform(0.6, 1.6) * (1 - i * 0.15), stone_cols[k], yaw=rng.uniform(-0.3, 0.3)); k += 1
    # 수로 머리 위 난간 (광장 끝)
    for zz in np.arange(czn + 0.3, czs, 1.6):
        cyl(STONE, hx - 0.35, zz, 0.04, 0.04, top + 0.06, top + 1.1, 0xb8bcc0, n=5, top=False)
    box(STONE, hx - 0.35, (czn + czs) / 2, 0.08, czs - czn, top + 1.06, top + 1.12, 0xb8bcc0)
    COLL.append([round(hx - 0.6 - AX, 2), round(hx - AX, 2), round(czn - AZ, 2), round(czs - AZ, 2), round(top + 1.1, 2)])
    # 화강석 벤치 (광장 남북 가장자리, 위치 추정)
    for bx, bz in LAY['benches']:
        if not floor.buffer(-0.2).contains(sbox(bx - 1.6, bz - 0.5, bx + 1.6, bz + 0.5)): print('skip bench', bx, bz); continue
        by = H(bx, bz)
        box(STONE, bx, bz, 3.0, 0.9, by + 0.06, by + 0.44, C_CURB)
        box(STONE, bx, bz, 3.1, 1.0, by + 0.44, by + 0.5, C_WOOD)
        PLAT.append({'pts': [[round(bx - 1.55 - AX, 2), round(bz - .5 - AZ, 2)], [round(bx + 1.55 - AX, 2), round(bz - .5 - AZ, 2)], [round(bx + 1.55 - AX, 2), round(bz + .5 - AZ, 2)], [round(bx - 1.55 - AX, 2), round(bz + .5 - AZ, 2)]], 'h': round(by + 0.5, 2)})
    # 조명주 (광장 둘레 22 m 간격, 위치 추정)
    ring = plaza.buffer(-1.2).exterior
    for t in np.arange(4, ring.length, 22.0):
        p = ring.interpolate(t)
        if floor.buffer(-0.4).contains(p) and p.x < fx0 - 1: light_pole(p.x, p.y, 8.0)
    excl_src = plaza.buffer(0.5)
    plat_d = [plaza.simplify(0.2)]
    info = {}


# ── Blender 조립, 내보내기 ─────────────────────────────────────────────────────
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


for ob in list(bpy.context.scene.objects): bpy.data.objects.remove(ob)
pfx = 'seoulplaza' if AREA == 'seoul-plaza' else 'cheonggyeplaza'
obs = [make_obj(pfx + '_pave', PAVE, material('Plaza_Pave', texture(pfx + '_pave', 512, pave_px), 0.86), True),
       make_obj(pfx + '_lawn', LAWN, material('Plaza_Lawn', texture(pfx + '_lawn', 256, lawn_px), 0.95), True) if LAWN.f else None,
       make_obj(pfx + '_stone', STONE, material('Plaza_Stone', None, 0.82)),
       make_obj(pfx + '_water', WATER, material('Plaza_Water', None, 0.12, 0.25)),
       make_obj(pfx + '_glow', GLOW, material('Plaza_Glow_Emissive', None, 0.4, emissive=0xffe2b0))]
bpy.ops.object.select_all(action='DESELECT')
for ob in obs:
    if ob: ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                          export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG',
                          export_jpeg_quality=82, export_image_quality=82, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
faces = {k: len(a.f) for k, a in (('pave', PAVE), ('lawn', LAWN), ('stone', STONE), ('water', WATER), ('glow', GLOW))}
lat, lon = O['lat'] - AZ / O['kz'], O['lon'] + AX / O['kx']
excl = excl_src.simplify(0.3)
meta = {'anchor': {'x': AX, 'z': AZ, 'lat': round(lat, 7), 'lon': round(lon, 7)}, 'demY': round(DEMY, 2), 'faces': faces, 'coll': COLL,
        'plat': PLAT + [{'pts': [[round(x - AX, 2), round(z - AZ, 2)] for x, z in list(g.exterior.coords)[:-1]], 'd': round(LIFT + 0.06, 2)}
                        for g0 in plat_d for g in getattr(g0, 'geoms', [g0]) if g.area > 20],
        'excl': [[round(O['lat'] - z / O['kz'], 7), round(O['lon'] + x / O['kx'], 7)] for x, z in list(excl.exterior.coords)[:-1]],
        'r': round(max(math.hypot(x - AX, z - AZ) for x, z in excl.exterior.coords)), **info}
json.dump(meta, open(os.path.join(BUILD, AREA + '.meta.json'), 'w'))
print(AREA, 'faces', faces, 'coll', len(COLL), 'plat', len(PLAT), 'r', meta['r'], info, '->', OUT)
os._exit(0)   # bpy 4.2 pip 모듈이 종료 정리에서 가끔 segfault를 내 빌드 스크립트가 멈추지 않게
