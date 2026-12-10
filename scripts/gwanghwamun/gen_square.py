"""광화문광장(2022 재구조화 + 2023 월대 복원) 전용 히어로 GLB 생성기 (Blender 4.2 bpy, 헤드리스)

입력
  data/gwanghwamun/overture-square.json  Overture Maps 2026-11-18.0 (OSM 유래, ODbL): 광장 경계(광화문광장 pedestrian 면),
                                          화단, 잔디, 동상 기단, 해치마당 구멍, 월대 면, 버스 정류장 승강장, 나무 점
  public/chunks/height_*.bin             게임 DEM (scripts/palaces/sample-dem.mjs와 같은 보간)
  data/gwanghwamun/layout.json            OSM에 없는 배치(분수, 역사물길, 해치상 등) 근거와 estimated 플래그
출력
  public/models/heroes/gwanghwamun-square.glb  (gltfpack 전 원본, build-square.sh가 양자화)
  build/gwanghwamun/square.meta.json           앵커, 충돌, 보행 단(plat), 면수

구성 (재질 4개 = 근거리 4 DC)
  Square_Pave   광장 화강석 판석 (절차 생성 512px 텍스처, 월드 UV 4.8 m 반복, 남북 줄눈 엇갈림 쌓기)
  Square_Stone  정점색 단색: 화단 경계석, 월대 장대석과 난간석, 해치상, 서수상, 조명주, 나무, 벤치, 정류장
  Square_Water  역사물길, 명량분수, 터널분수 물줄기
  Square_Glow   야간 조명 (조명주 등기구, 정류장 조명, 월대 난간 아래 간접등)

좌표: three.js (X 동, Y 위, Z 남), 앵커 (AX, AZ) 기준 로컬 m, ry = 0.
Copy-First: Acc, make_obj, material 구조는 scripts/blender/gen_palaces.py(같은 저장소, 궁궐 스레드)에서 가져와 줄였다.
사용: /tmp/bpyvenv/bin/python scripts/gwanghwamun/gen_square.py   (bpy==4.2.0, shapely, numpy)
"""
import json, math, os, subprocess, random
import numpy as np
import bpy
from shapely.geometry import Polygon, Point, box as sbox, LineString
from shapely.ops import unary_union
import shapely

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BUILD = os.path.join(ROOT, 'build', 'gwanghwamun')
OUT = os.path.join(ROOT, 'public', 'models', 'heroes', 'gwanghwamun-square.glb')
os.makedirs(BUILD, exist_ok=True)
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
SRC = json.load(open(os.path.join(ROOT, 'data/gwanghwamun/overture-square.json')))
LAY = json.load(open(os.path.join(ROOT, 'data/gwanghwamun/layout.json')))
toX = lambda lon: (lon - O['lon']) * O['kx']
toZ = lambda lat: (O['lat'] - lat) * O['kz']
AX, AZ = LAY['anchor']['x'], LAY['anchor']['z']
rng = random.Random(1392)

# ── DEM: 1 m 격자 표본 → 쌍선형 보간 ─────────────────────────────────────────
GX0, GX1, GZ0, GZ1 = -150, -66, -1062, -420
gx = np.arange(GX0, GX1 + 1, 1.0); gz = np.arange(GZ0, GZ1 + 1, 1.0)
pts = [[float(x), float(z)] for z in gz for x in gx]
r = subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps(pts),
                   capture_output=True, text=True, check=True, cwd=ROOT)
HG = np.array([v if v is not None else np.nan for v in json.loads(r.stdout)], np.float64).reshape(len(gz), len(gx))
DEMY = float(HG[int(AZ - GZ0), int(AX - GX0)])


def H(x, z):
    fx = min(max(x - GX0, 0), len(gx) - 1.001); fz = min(max(z - GZ0, 0), len(gz) - 1.001)
    i, j = int(fx), int(fz); u, v = fx - i, fz - j
    a, b, c, d = HG[j, i], HG[j, i + 1], HG[j + 1, i], HG[j + 1, i + 1]
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v - DEMY + LIFT


LIFT = 0.07   # 광장 바닥(+0.06)이 OSM 보행로 리본(지형 +0.075)과 차도(+0.11)를 덮도록 전체를 들어올림


def Hmax(poly, step=1.0):
    x0, z0, x1, z1 = poly.bounds
    best = -1e9
    for x in np.arange(x0, x1 + 0.01, step):
        for z in np.arange(z0, z1 + 0.01, step):
            if poly.buffer(0.5).contains(Point(x, z)): best = max(best, H(x, z))
    return best


# ── 색, 누적기 ────────────────────────────────────────────────────────────────
def lin(h, k=1.0):
    def f(c):
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (min(1, f((h >> 16) & 255) * k), min(1, f((h >> 8) & 255) * k), min(1, f(h & 255) * k), 1.0)


class Acc:
    def __init__(self):
        self.v, self.f, self.c, self.uv, self.sm = [], [], [], [], []

    def mesh(self, P, F, C):
        """공유 정점 매끈 면 (잎 덩어리): 정점마다 색, 법선은 Blender가 평균."""
        b0 = len(self.v)
        self.v.extend(P); self.c.extend(C); self.uv.extend([(0.0, 0.0)] * len(P))
        for f in F:
            self.f.append(tuple(b0 + i for i in f)); self.sm.append(True)

    def poly(self, P, col, uvs=None, up=None):
        """P: 로컬 three 좌표 목록. up: 바깥 법선 힌트(뒤집힘 방지)."""
        P = [tuple(map(float, p)) for p in P]
        if up is not None and len(P) >= 3:
            a = np.subtract(P[1], P[0]); b = np.subtract(P[2], P[0]); n = np.cross(a, b)
            if np.linalg.norm(n) < 1e-12:
                return
            if np.dot(n, up) < 0:
                P = P[::-1]
                if uvs: uvs = uvs[::-1]
        b0 = len(self.v)
        self.v.extend(P); self.f.append(tuple(range(b0, b0 + len(P)))); self.sm.append(False)
        cc = lin(col) if isinstance(col, int) else col
        self.c.extend([cc] * len(P))
        self.uv.extend(uvs if uvs else [(0.0, 0.0)] * len(P))


PAVE, STONE, WATER, GLOW = Acc(), Acc(), Acc(), Acc()
COLL, PLAT = [], []
L = lambda x, z, y: (x - AX, y, z - AZ)   # 월드 x, z + 로컬 y → 로컬 three 좌표

# 팔레트 (sRGB hex). 광장 화강석은 밝은 회백, 월대와 난간은 거창석 계열 회황색
C_CURB = 0xc9c4ba; C_CURB_D = 0xa8a39a; C_CAP = 0xd8d3c9; C_SOIL = 0x5a4a38; C_GRASS = 0x6f8f4a; C_GRASS2 = 0x5d7d3e
C_WOLDAE = 0xcfc6b4; C_WOLDAE_D = 0xb3aa98; C_RAIL = 0xdcd4c2; C_HAECHI = 0xd9d2c3; C_POLE = 0x6b6e72; C_POLE_L = 0x8c9095
C_WOOD = 0x9a7550; C_BARK = 0x5b4636; C_LEAF = [0x4f7a3a, 0x5a8540, 0x46703a, 0x638c45]; C_PINE = [0x2f5232, 0x355a36, 0x2b4a2e]
C_PINE_BARK = 0x7a4f35; C_GLASS = 0x8fa6ad; C_DARK = 0x3a3d40; C_SCREEN = 0x1d2836; C_WATER = 0x5d8fa6; C_JET = 0xcfe6ef
C_CHANNEL = 0x8e8a82; C_SLAB = 0x9d978c; C_NOZZLE = 0xbfbab0; C_FOUNTAIN = 0x8a877f


def quad(acc, a, b, c, d, col, up, uvs=None):
    acc.poly([a, b, c, d], col, uvs, up)


def prism(acc, ring, y0, y1, col, top=True, colTop=None, sides=True):
    """ring: 월드 [(x, z)] 반시계/시계 무관. y0, y1: 로컬 높이(스칼라 또는 함수 (x, z) → y)."""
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


def cyl(acc, x, z, r0, r1, y0, y1, col, n=8, top=True, rz=None):
    rz0 = r0 if rz is None else rz
    pts0 = [(x + r0 * math.cos(2 * math.pi * i / n), z + rz0 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    pts1 = [(x + r1 * math.cos(2 * math.pi * i / n), z + r1 * (rz0 / r0 if r0 else 1) * math.sin(2 * math.pi * i / n)) for i in range(n)]
    for i in range(n):
        a0, b0, a1, b1 = pts0[i], pts0[(i + 1) % n], pts1[i], pts1[(i + 1) % n]
        mx, mz = (a0[0] + b0[0]) / 2 - x, (a0[1] + b0[1]) / 2 - z
        quad(acc, L(a0[0], a0[1], y0), L(b0[0], b0[1], y0), L(b1[0], b1[1], y1), L(a1[0], a1[1], y1), col, (mx, 0, mz))
    if top and r1 > 0.01:
        acc.poly([L(px, pz, y1) for px, pz in pts1], col, None, (0, 1, 0))


def blob(acc, x, y, z, rx, ry, rz, col, jit=0.12, sub=1):
    """잎 덩어리: 정이십면체(세분 1) 타원체, 정점 흔들림."""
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
    C = [tuple(min(1, k * (0.78 + 0.34 * (v[1] + 1) / 2 + 0.06 * (rng.random() - 0.5))) for k in base) + (1.0,) for v in V]   # 위쪽 잎이 밝다
    # 면 방향: 바깥(정이십면체 원 배열이 바깥 법선 기준 반시계)
    acc.mesh(P, F, C)


# ── 광장 바닥 텍스처 (화강석 판석, 남북 엇갈림 쌓기) ────────────────────────────
def pave_texture():
    S = 512; px_m = S / 4.8
    a = np.zeros((S, S, 3), np.float32)
    rs = np.random.default_rng(22)
    tones = np.array([[0.80, 0.79, 0.76], [0.77, 0.76, 0.73], [0.83, 0.82, 0.79], [0.75, 0.74, 0.71], [0.79, 0.775, 0.745]], np.float32)
    sw, sl = 0.6, 1.2   # 판석 동서 폭 0.6 m, 남북 길이 1.2 m
    ncol = int(round(4.8 / sw)); nrow = int(round(4.8 / sl))
    tone = rs.integers(0, len(tones), (ncol, nrow + 1))
    X, Y = np.meshgrid(np.arange(S), np.arange(S))
    xm, ym = X / px_m, Y / px_m
    ci = (xm // sw).astype(int) % ncol
    off = np.where(ci % 2 == 0, 0.0, sl / 2)
    rj = (((ym + off) // sl).astype(int)) % (nrow + 1)
    base = tones[tone[ci, rj]]
    grain = rs.normal(0, 0.035, (S, S)).astype(np.float32)
    grain += 0.5 * np.repeat(np.repeat(rs.normal(0, 0.03, (S // 4, S // 4)), 4, 0), 4, 1).astype(np.float32)
    spk = (rs.random((S, S)) < 0.012).astype(np.float32) * -0.18 + (rs.random((S, S)) < 0.01).astype(np.float32) * 0.08
    a = base * (1 + grain + spk)[:, :, None]
    gx_ = np.abs(((xm + 1e-6) % sw)) * px_m; gy_ = np.abs(((ym + off) % sl)) * px_m
    joint = (gx_ < 1.2) | (gx_ > sw * px_m - 0.8) | (gy_ < 1.2) | (gy_ > sl * px_m - 0.8)
    a[joint] *= 0.74
    a = np.clip(a, 0, 1)
    rgba = np.ones((S, S, 4), np.float32); rgba[:, :, :3] = a[::-1]
    img = bpy.data.images.new('square_pave', S, S, alpha=False)
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = os.path.join(BUILD, 'square_pave.png'); img.file_format = 'PNG'; img.save()
    return img


def puv(x, z, s=4.8):
    return (x / s, -z / s)


def deck(poly, y_off=0.06, cell=3.0, col=0xffffff, scale=4.8, yfun=None):
    """다각형을 cell m 격자로 잘라 DEM을 따라 까는 포장면 (PAVE)."""
    if poly.is_empty: return
    yf = yfun or (lambda x, z: H(x, z) + y_off)
    x0, z0, x1, z1 = poly.bounds
    for cx in np.arange(math.floor(x0 / cell) * cell, x1, cell):
        for cz in np.arange(math.floor(z0 / cell) * cell, z1, cell):
            piece = poly.intersection(sbox(cx, cz, cx + cell, cz + cell))
            if piece.is_empty or piece.area < 1e-4: continue
            for g in getattr(piece, 'geoms', [piece]):
                if g.geom_type != 'Polygon' or g.area < 1e-4: continue
                for t in shapely.constrained_delaunay_triangles(g).geoms:
                    c = list(t.exterior.coords)[:3]
                    PAVE.poly([L(x, z, yf(x, z)) for x, z in c], col, [puv(x, z, scale) for x, z in c], (0, 1, 0))


def ring_of(g):
    return [(toX(lo), toZ(la)) for la, lo in g]


# ── 원천 면 ───────────────────────────────────────────────────────────────────
plaza = None; north = None; woldae = None
for e in SRC['land_use']:
    g = e['g']
    if e['subtype'] != 'pedestrian' or g['t'] != 'poly': continue
    P = Polygon(ring_of(g['c']))
    if e['name'] == '광화문광장': plaza, holes = P, [Polygon(ring_of(h)) for h in g['holes']]
    elif P.contains(Point(-105, -1015)) and P.area < 2000: woldae = P
    elif P.contains(Point(-85, -1040)): north = P
assert plaza and north and woldae, 'overture-square.json 광장, 월대 면 없음'
north = north.intersection(sbox(-136, -1047, -78, -983)).difference(woldae.buffer(0.02))
HOLE = {k: None for k in ('h_south', 'bed_a', 'yi', 'haechi', 'bed_b', 'bed_c', 'bed_d', 'bed_e', 'sajeong', 'bed_f', 'sejong', 'lawn')}
for h in holes:
    c = h.centroid
    key = min(LAY['holes'], key=lambda k: math.hypot(LAY['holes'][k][0] - c.x, LAY['holes'][k][1] - c.y))
    HOLE[key] = h
missing = [k for k, v in HOLE.items() if v is None]
assert not missing, missing

# 광장 바닥: 화단, 잔디, 해치마당, 동상 기단, 분수, 정류장 승강장은 따로
fountain = None
for e in SRC['infra']:
    if e['name'] == '광화문광장 12.23분수': fountain = Polygon(ring_of(e['g']['c']))
cut = unary_union([h for k, h in HOLE.items()])
plaza_floor = plaza.difference(cut)
floor_all = unary_union([plaza_floor, north])

# ── 1. 광장 판석 포장 + 동서 방향 짙은 화강석 띠 ────────────────────────────────
deck(floor_all)
for z in np.arange(-940, -440, 36.0):
    band = sbox(-150, z - 0.3, -70, z + 0.3).intersection(plaza_floor)
    for g in getattr(band, 'geoms', [band]):
        if g.geom_type == 'Polygon' and g.area > 0.05:
            prism(STONE, list(g.exterior.coords)[:-1], lambda x, z_: H(x, z_) + 0.06, lambda x, z_: H(x, z_) + 0.075, C_CURB_D, sides=False)
# 광장 동쪽 가장자리 경계석 (차도 쪽 보도와 구분)
edge = LineString(list(plaza.exterior.coords))


# ── 2. 화단 (화강석 경계석 앉음턱 + 흙 + 나무) ─────────────────────────────────
def planter(h, kind, curb_h=0.45, w=0.42, trees=True):
    inner = h.buffer(-w, join_style=2)
    if inner.is_empty: inner = h.buffer(-0.15, join_style=2)
    base = lambda x, z: H(x, z) + 0.02
    ring = h.difference(inner)
    for g in getattr(ring, 'geoms', [ring]):
        P = Polygon(g.exterior.coords)
        # 경계석 몸체 (외곽 옆면) + 상판
        prism(STONE, list(h.exterior.coords)[:-1], base, lambda x, z: H(x, z) + curb_h, C_CURB, top=False)
    prism(STONE, list(inner.exterior.coords)[:-1], lambda x, z: H(x, z) + curb_h - 0.12, lambda x, z: H(x, z) + curb_h, C_CURB_D, top=False)
    # 상판 띠 (외곽 - 안쪽)
    for t in shapely.constrained_delaunay_triangles(ring).geoms:
        c = list(t.exterior.coords)[:3]
        STONE.poly([L(x, z, H(x, z) + curb_h) for x, z in c], C_CAP, None, (0, 1, 0))
    # 흙/지피 (잔디보다 짙은 초록 바탕)
    for t in shapely.constrained_delaunay_triangles(inner).geoms:
        c = list(t.exterior.coords)[:3]
        STONE.poly([L(x, z, H(x, z) + curb_h - 0.12) for x, z in c], C_GRASS2 if kind != 'pine' else 0x5e6b3e, None, (0, 1, 0))
    # 나무 판 앉음 (긴 변 동쪽 면, 화단 경계석 위 목재 상판 1.6 m 조각)
    x0, z0, x1, z1 = h.bounds
    if z1 - z0 > 15:
        for zz in np.arange(z0 + 3, z1 - 3, 7.5):
            if h.contains(Point(x1 - 0.25, zz)) or h.buffer(0.3).contains(Point(x1 - 0.2, zz)):
                box(STONE, x1 - 0.22, zz, 0.5, 2.2, H(x1, zz) + curb_h, H(x1, zz) + curb_h + 0.06, C_WOOD)
                box(GLOW, x1 + 0.01, zz, 0.03, 2.0, H(x1, zz) + curb_h - 0.1, H(x1, zz) + curb_h - 0.04, 0xffd9a0)   # 앉음턱 아래 간접등
    PLAT.append({'pts': [[round(x - AX, 2), round(z - AZ, 2)] for x, z in list(h.exterior.coords)[:-1]], 'h': round(Hmax(h) + curb_h, 2)})
    if not trees: return
    # 나무: 지터 격자 (근거: 2022 재구조화 5,000그루, 개별 위치 자료 없음 → estimated)
    sp = 5.2 if kind != 'pine' else 4.6
    for xx in np.arange(x0 + 2.2, x1 - 1.5, sp):
        for zz in np.arange(z0 + 2.2, z1 - 1.5, sp):
            px, pz = xx + rng.uniform(-1.2, 1.2), zz + rng.uniform(-1.2, 1.2)
            if inner.buffer(-0.9).contains(Point(px, pz)):
                (pine if kind == 'pine' else tree)(px, pz, H(px, pz) + curb_h - 0.12)


NTREE = [0]


def tree(x, z, y, s=None):
    NTREE[0] += 1
    s = s or rng.uniform(0.85, 1.15)
    th = 3.4 * s
    cyl(STONE, x, z, 0.16 * s, 0.11 * s, y, y + th, C_BARK, n=6, top=False)
    col = rng.choice(C_LEAF)
    for dx, dy, dz, rr in ((0, 1.7, 0, 2.2), (1.3, 1.2, 0.6, 1.5), (-1.2, 1.3, -0.7, 1.5), (0.2, 2.9, -0.2, 1.6)):
        a = rng.uniform(0, 6.28); ca, sa = math.cos(a), math.sin(a)
        blob(STONE, x + (dx * ca - dz * sa) * s, y + th + dy * s, z + (dx * sa + dz * ca) * s, rr * s, rr * 0.78 * s, rr * s, col, jit=0.18)
    for a in (0.4, 2.5, 4.6):   # 굵은 가지
        a += rng.uniform(-0.4, 0.4)
        bx, bz = x + math.cos(a) * 1.0 * s, z + math.sin(a) * 1.0 * s
        STONE.poly([L(x, z, y + th - 0.3), L(bx, bz, y + th + 1.1 * s), L(bx + 0.08, bz, y + th + 1.1 * s), L(x + 0.1, z, y + th - 0.3)], C_BARK, None, (math.cos(a + 1.57), 0, math.sin(a + 1.57)))


def pine(x, z, y):
    s = rng.uniform(0.85, 1.2)
    lean = rng.uniform(-0.6, 0.6)
    cyl(STONE, x, z, 0.16 * s, 0.11 * s, y, y + 2.6 * s, C_PINE_BARK, n=6, top=False)
    cyl(STONE, x, z, 0.11 * s, 0.08 * s, y + 2.6 * s, y + 4.6 * s, C_PINE_BARK, n=6, top=False)
    col = rng.choice(C_PINE)
    for k, (dy, rr) in enumerate(((3.2, 1.9), (4.3, 1.6), (5.3, 1.1))):
        blob(STONE, x + lean * k * 0.3, y + dy * s, z + rng.uniform(-0.3, 0.3), rr * s, 0.55 * s, rr * s * 0.9, col, jit=0.2)


for k, kind in LAY['beds'].items():
    planter(HOLE[k], kind)

# 육조마당 잔디 (경계석과 거의 같은 높이, 낮은 화강석 테두리)
lawn = HOLE['lawn']
prism(STONE, list(lawn.exterior.coords)[:-1], lambda x, z: H(x, z) + 0.02, lambda x, z: H(x, z) + 0.12, C_CAP, top=False)
lin_lawn = lawn.buffer(-0.3, join_style=2)
prism(STONE, list(lawn.exterior.coords)[:-1], lambda x, z: H(x, z) + 0.02, lambda x, z: H(x, z) + 0.12, C_CAP, top=False)
for t in shapely.constrained_delaunay_triangles(lawn.difference(lin_lawn)).geoms:
    c = list(t.exterior.coords)[:3]
    STONE.poly([L(x, z, H(x, z) + 0.12) for x, z in c], C_CAP, None, (0, 1, 0))
x0, z0, x1, z1 = lin_lawn.bounds
for cx in np.arange(x0, x1, 2.0):
    for cz in np.arange(z0, z1, 2.0):
        piece = lin_lawn.intersection(sbox(cx, cz, cx + 2, cz + 2))
        if piece.is_empty: continue
        for g in getattr(piece, 'geoms', [piece]):
            if g.geom_type != 'Polygon': continue
            col = lin(C_GRASS, rng.uniform(0.9, 1.08))
            for t in shapely.constrained_delaunay_triangles(g).geoms:
                c = list(t.exterior.coords)[:3]
                STONE.poly([L(x, z, H(x, z) + 0.1) for x, z in c], col, None, (0, 1, 0))

# ── 3. 시간의 정원: 사헌부 문터 유구 (OSM 시간의 정원 면, 실제는 낮게 파인 전시. 지형에 구멍이 없어 지면 높이로 표현) ─
sj = HOLE['sajeong']
prism(STONE, list(sj.exterior.coords)[:-1], lambda x, z: H(x, z) + 0.02, lambda x, z: H(x, z) + 0.35, C_CURB, top=False)
inner = sj.buffer(-0.35, join_style=2)
for t in shapely.constrained_delaunay_triangles(sj.difference(inner)).geoms:
    c = list(t.exterior.coords)[:3]
    STONE.poly([L(x, z, H(x, z) + 0.35) for x, z in c], C_CAP, None, (0, 1, 0))
for t in shapely.constrained_delaunay_triangles(inner).geoms:
    c = list(t.exterior.coords)[:3]
    STONE.poly([L(x, z, H(x, z) + 0.08) for x, z in c], 0x8a7a62, None, (0, 1, 0))
x0, z0, x1, z1 = inner.bounds
for i in range(60):   # 문터 기초석, 배수로 석렬 (추정 배치)
    px, pz = rng.uniform(x0 + 1, x1 - 1), rng.uniform(z0 + 1, z1 - 1)
    box(STONE, px, pz, rng.uniform(0.4, 0.9), rng.uniform(0.4, 0.8), H(px, pz) + 0.08, H(px, pz) + rng.uniform(0.16, 0.32), rng.choice([0x9c958a, 0x8a8478, 0xaaa395]), yaw=rng.uniform(0, 3.14))
for zz in np.arange(z0 + 2, z1 - 1, 4.0):   # 동서 석렬 두 줄
    box(STONE, (x0 + x1) / 2, zz, (x1 - x0) * 0.8, 0.5, H((x0 + x1) / 2, zz) + 0.08, H((x0 + x1) / 2, zz) + 0.22, 0x948d80)
# 안전 난간 (낮은 금속)
for a, b in zip(list(sj.exterior.coords)[:-1], list(sj.exterior.coords)[1:]):
    n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5))
    for i in range(n + 1):
        px, pz = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n
        cyl(STONE, px, pz, 0.03, 0.03, H(px, pz) + 0.35, H(px, pz) + 1.1, C_POLE, n=4, top=False)

# ── 4. 해치마당 (광화문역 연결 경사로, 지형 구멍이 없어 지면 높이 + 난간, 미디어월, 출입구로 표현) ───────────
hm = HOLE['haechi']
x0, z0, x1, z1 = hm.bounds
deck(hm, y_off=0.06, col=lin(0xb8b4ac), scale=3.0)
for zz in np.arange(z0 + 1.0, z1 - 6, 1.2):   # 계단식 앉음터 디딤 줄 (서쪽 절반)
    seg = sbox(x0, zz, (x0 + x1) / 2, zz + 0.12).intersection(hm)
    if seg.is_empty or seg.geom_type != 'Polygon': continue
    prism(STONE, list(seg.exterior.coords)[:-1], lambda x, z: H(x, z) + 0.06, lambda x, z: H(x, z) + 0.08, C_CURB_D, sides=False)
# 동쪽 미디어월 (영상창): 벽 상단만 지상 1.1 m 노출, 서쪽 면 어두운 화면
mx = x1 - 0.6
box(STONE, mx, (z0 + z1) / 2 + 3, 0.5, (z1 - z0) - 8, lambda x, z: H(x, z) + 0.02, lambda x, z: H(x, z) + 1.1, C_CURB)
box(STONE, mx - 0.27, (z0 + z1) / 2 + 3, 0.04, (z1 - z0) - 10, lambda x, z: H(x, z) + 0.15, lambda x, z: H(x, z) + 0.95, C_SCREEN)
COLL.append([round(mx - 0.25 - AX, 2), round(mx + 0.25 - AX, 2), round(z0 + 4 - AZ, 2), round(z1 - 2 - AZ, 2), round(Hmax(sbox(mx - .3, z0 + 4, mx + .3, z1 - 2)) + 1.1, 2)])
# 둘레 유리 난간 (기둥 + 상부 손스침)
for a, b in zip(list(hm.exterior.coords)[:-1], list(hm.exterior.coords)[1:]):
    Lg = math.hypot(b[0] - a[0], b[1] - a[1])
    if Lg < 0.5: continue
    n = max(1, int(Lg / 1.8))
    for i in range(n + 1):
        px, pz = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n
        cyl(STONE, px, pz, 0.035, 0.035, H(px, pz) + 0.06, H(px, pz) + 1.1, C_POLE_L, n=4, top=False)
# 북쪽 끝 지하 출입구 (유리 캐노피)
ex, ez = (x0 + x1) / 2, z0 + 2.5
box(STONE, ex, ez, (x1 - x0) * 0.7, 4.2, lambda x, z: H(x, z) + 2.9, lambda x, z: H(x, z) + 3.1, C_DARK)
for dx in (-1, 1):
    box(STONE, ex + dx * (x1 - x0) * 0.33, ez, 0.25, 0.25, lambda x, z: H(x, z) + 0.06, lambda x, z: H(x, z) + 2.9, C_DARK)
for k in range(-3, 4):   # 출입구 유리문 틀 (불투명 유리판은 시야를 막아 틀만)
    box(STONE, ex + k * (x1 - x0) * 0.1, ez - 2.0, 0.08, 0.08, lambda x, z: H(x, z) + 0.06, lambda x, z: H(x, z) + 2.9, C_DARK)
box(GLOW, ex, ez, (x1 - x0) * 0.6, 0.3, lambda x, z: H(x, z) + 2.86, lambda x, z: H(x, z) + 2.9, 0xffe2b0)
# 광화문계단 쉼터 느티나무 (OSM 나무 점, 해치마당 서쪽)
for e in SRC['land']:
    if e['subtype'] == 'tree' and e['g']['t'] == 'pt':
        la, lo = e['g']['c']; px, pz = toX(lo), toZ(la)
        if hm.buffer(3).contains(Point(px, pz)) or (plaza.contains(Point(px, pz)) and not cut.contains(Point(px, pz))):
            tree(px, pz, H(px, pz) + 0.06, 1.1)

# ── 5. 월대 (2023 복원, 길이 48.7 m, 폭 29.7 m, 높이 0.7 m, 어도 폭 7 m) ─────────────
wx0, wz0, wx1, wz1 = woldae.bounds
wcx = (wx0 + wx1) / 2
wd = woldae.buffer(0)
# 상면: 남북 기울기 평면 (DEM 굴곡을 따라가지 않는 반듯한 석축), 지형보다 최소 0.4 m 위
zs = np.linspace(wz0, wz1, 12); xs = np.linspace(wx0, wx1, 8)
samp = [(x, z, H(x, z)) for x in xs for z in zs]
A = np.array([[1, z] for x, z, h in samp]); bv = np.array([h for x, z, h in samp])
c0, c1 = np.linalg.lstsq(A, bv, rcond=None)[0]
off = max(0.7, max(h - (c0 + c1 * z) for x, z, h in samp) + 0.4)
WT = lambda x, z: c0 + c1 * z + off
platform = Polygon([(wx0, wz0), (wx1, wz0), (wx1, min(wz1, -997.6)), (wx0, min(wz1, -997.6))]).intersection(wd)
pz0, pz1 = platform.bounds[1], platform.bounds[3]
# 장대석 석축 (두 켜) + 상면 박석
prism(STONE, list(platform.exterior.coords)[:-1], lambda x, z: H(x, z) - 0.4, lambda x, z: WT(x, z) - 0.36, C_WOLDAE_D, top=False)
prism(STONE, list(platform.exterior.coords)[:-1], lambda x, z: WT(x, z) - 0.36, lambda x, z: WT(x, z) - 0.02, C_WOLDAE, top=False)
deck(platform, col=lin(0xd9cdb6), scale=3.6, yfun=lambda x, z: WT(x, z))
# 어도 (중앙 7 m, 0.12 m 높고 양쪽 경계석)
eodo = sbox(wcx - 3.5, pz0, wcx + 3.5, pz1 - 0.1)
prism(STONE, list(eodo.exterior.coords)[:-1], lambda x, z: WT(x, z), lambda x, z: WT(x, z) + 0.12, C_WOLDAE_D, top=False)
deck(eodo, col=lin(0xe4dccb), scale=3.0, yfun=lambda x, z: WT(x, z) + 0.12)
for dx in (-3.5, 3.5):
    box(STONE, wcx + dx, (pz0 + pz1) / 2, 0.35, pz1 - pz0 - 0.2, lambda x, z: WT(x, z), lambda x, z: WT(x, z) + 0.16, C_RAIL)
# 남쪽 계단: 어도 경사로(소맷돌) + 양쪽 3단 계단
front = pz1
y_top = WT(wcx, front); y_bot = H(wcx, front + 6.8)
n = 4
for i in range(n):   # 중앙 어도 계단 7 m 폭, 남쪽으로 7 m
    zz0 = front + i * 1.75; yy = y_top + 0.12 - (y_top + 0.12 - y_bot) * (i + 1) / (n + 0.5)
    box(STONE, wcx, zz0 + 0.875, 7.0, 1.75, lambda x, z: H(x, z) - 0.2, yy, C_WOLDAE)
for dx in (-1, 1):   # 소맷돌 (경사 측면 돌)
    xx = wcx + dx * 3.7
    for i in range(n):
        zz = front + i * 1.75 + 0.875
        box(STONE, xx, zz, 0.45, 1.75, lambda x, z: H(x, z) - 0.2, y_top + 0.5 - (y_top + 0.5 - y_bot - 0.3) * (i + 0.5) / n, C_RAIL)
    # 서수상 (소맷돌 끝, 이건희 유족 기증 2점, 형태는 단순화)
    sx, sz = xx, front + n * 1.75 - 0.4
    sy = H(sx, sz)
    box(STONE, sx, sz, 0.9, 1.4, sy - 0.1, sy + 0.55, C_HAECHI)
    blob(STONE, sx, sy + 1.0, sz + 0.05, 0.42, 0.45, 0.62, C_HAECHI, jit=0.08, sub=1)
    blob(STONE, sx, sy + 1.45, sz + 0.5, 0.3, 0.3, 0.3, C_HAECHI, jit=0.06, sub=1)
# 측면 계단 (어도 좌우 4 m 폭, 3단)
for dx in (-1, 1):
    cx_ = wcx + dx * 10.0
    for i in range(3):
        zz = front + 0.5 + i * 0.6
        box(STONE, cx_, zz, 4.0, 0.6, lambda x, z: H(x, z) - 0.2, y_top - (y_top - H(cx_, front + 2.0)) * (i + 1) / 3.5, C_WOLDAE)
# 난간석: 동자주 2.2 m 간격 + 돌란대, 남쪽은 계단 자리 비움
def rail(ax, az, bx, bz):
    Lg = math.hypot(bx - ax, bz - az)
    n = max(1, int(round(Lg / 2.2)))
    pts_ = [(ax + (bx - ax) * i / n, az + (bz - az) * i / n) for i in range(n + 1)]
    for px, pz in pts_:
        box(STONE, px, pz, 0.26, 0.26, WT(px, pz) - 0.02, WT(px, pz) + 0.95, C_RAIL)
        box(STONE, px, pz, 0.32, 0.32, WT(px, pz) + 0.95, WT(px, pz) + 1.05, C_CAP)
    yaw = math.atan2(bz - az, bx - ax)
    for (px, pz), (qx, qz) in zip(pts_[:-1], pts_[1:]):
        mx_, mz_ = (px + qx) / 2, (pz + qz) / 2
        box(STONE, mx_, mz_, Lg / n - 0.26, 0.14, WT(mx_, mz_) + 0.62, WT(mx_, mz_) + 0.76, C_RAIL, yaw=yaw)
        box(STONE, mx_, mz_, Lg / n - 0.5, 0.2, WT(mx_, mz_) - 0.02, WT(mx_, mz_) + 0.2, C_WOLDAE_D, yaw=yaw)   # 하엽 받침
        box(STONE, mx_, mz_, 0.16, 0.16, WT(mx_, mz_) + 0.2, WT(mx_, mz_) + 0.62, C_RAIL, yaw=yaw)   # 하엽 동자
rail(wx0 + 0.2, pz0 + 1.0, wx0 + 0.2, front - 0.2)
rail(wx1 - 0.2, pz0 + 1.0, wx1 - 0.2, front - 0.2)
for a_, b_ in ((wx0 + 0.2, wcx - 12.3), (wcx - 7.7, wcx - 4.2), (wcx + 4.2, wcx + 7.7), (wcx + 12.3, wx1 - 0.2)):
    rail(a_, front - 0.2, b_, front - 0.2)
# 월대 아래 간접등 (남쪽 석축 상단 띠)
box(GLOW, wcx, front + 0.05, wx1 - wx0 - 1.0, 0.06, lambda x, z: WT(x, z) - 0.36, lambda x, z: WT(x, z) - 0.3, 0xffd9a0)
PLAT.append({'pts': [[round(x - AX, 2), round(z - AZ, 2)] for x, z in list(platform.exterior.coords)[:-1]], 'h': round(max(WT(x, z) for x, z in list(platform.exterior.coords)), 2), 'slope': [round(c0 + off, 3), round(c1, 5), round(AZ, 2)]})
# 해치상 (월대 앞으로 옮겨짐, 위치는 사진 대조 추정: layout.json haechi)
for hx, hz in LAY['haechi']:
    hy = H(hx, hz)
    box(STONE, hx, hz, 2.6, 3.4, hy - 0.2, hy + 0.55, C_WOLDAE_D)
    box(STONE, hx, hz, 2.2, 3.0, hy + 0.55, hy + 1.35, C_HAECHI)
    blob(STONE, hx, hy + 2.05, hz + 0.1, 0.85, 0.75, 1.25, C_HAECHI, jit=0.08)     # 몸통 (앉은 자세)
    blob(STONE, hx, hy + 2.85, hz + 0.95, 0.75, 0.7, 0.68, C_HAECHI, jit=0.1)      # 갈기 머리
    blob(STONE, hx, hy + 2.65, hz + 1.55, 0.42, 0.34, 0.38, 0xcfc7b6, jit=0.05)   # 주둥이
    for dx in (-0.45, 0.45):
        cyl(STONE, hx + dx, hz + 1.0, 0.2, 0.17, hy + 1.35, hy + 2.2, C_HAECHI, n=6, top=False)   # 앞다리
    COLL.append([round(hx - 1.3 - AX, 2), round(hx + 1.3 - AX, 2), round(hz - 1.7 - AZ, 2), round(hz + 1.7 - AZ, 2), round(hy + 3.3, 2)])

# ── 6. 분수 ──────────────────────────────────────────────────────────────────
# 명량분수 (12.23분수, 이순신 동상 앞 바닥분수, 133개 노즐 = 명량 133척): OSM 12.23분수 면 중 동상 기단 남쪽
mf = fountain.intersection(sbox(-120, -486.5, -70, -455))
deck(mf, y_off=0.075, col=lin(0x8e8b84), scale=2.4)
fx0, fz0, fx1, fz1 = mf.bounds
nz_ = []
for zz in np.linspace(fz0 + 1.0, fz1 - 1.0, 19):
    for xx in np.linspace(fx0 + 0.8, fx1 - 0.8, 7):
        if mf.buffer(-0.5).contains(Point(xx, zz)): nz_.append((xx, zz))
for xx, zz in nz_[:133]:
    cyl(STONE, xx, zz, 0.09, 0.09, H(xx, zz) + 0.075, H(xx, zz) + 0.09, C_NOZZLE, n=6)
for i, (xx, zz) in enumerate(nz_[:133:4]):   # 물줄기 일부 (낮 시간 상시 분사 표현)
    hj = 1.2 + 1.6 * ((i * 7) % 5) / 4
    cyl(WATER, xx, zz, 0.07, 0.025, H(xx, zz) + 0.09, H(xx, zz) + hj, C_JET, n=5, top=False)
# 승전비 (분수 양옆 낮은 돌 판, 23전 23승 기록석)
for dx in (-1, 1):
    for k in range(4):
        zz = fz0 + 3 + k * (fz1 - fz0 - 6) / 3
        xx = (fx0 - 1.1) if dx < 0 else (fx1 + 1.1)
        box(STONE, xx, zz, 0.35, 1.6, H(xx, zz) + 0.06, H(xx, zz) + 0.9, 0x6f6c66)
# 터널분수 (열린마당, 77줄기 아치): 두 줄 노즐에서 마주 뻗는 물 아치 (위치 추정)
tz0, tz1 = LAY['tunnel']['z']; txa, txb = LAY['tunnel']['x']
for zz in np.linspace(tz0, tz1, 11):
    for side in (0, 1):
        xa, xb = (txa, txb) if side == 0 else (txb, txa)
        prev = None
        for k in range(9):
            t = k / 8
            px = xa + (xb - xa) * t * 0.62
            py = H(px, zz) + 0.1 + 3.4 * math.sin(math.pi * t * 0.62 / 0.62 * 0.5 + 0.0) * (1 - (t * 0.62 - 0.31) ** 2 / 0.1 * 0.25)
            py = H(px, zz) + 0.1 + 3.3 * math.sin(math.pi * min(t * 0.62 / 0.62, 1) * 0.5) - 1.6 * t * t
            if prev:
                ax_, ay_ = prev
                WATER.poly([L(ax_, zz - 0.05, ay_), L(px, zz - 0.05, py), L(px, zz + 0.05, py), L(ax_, zz + 0.05, ay_)], C_JET, None, (0, 1, 0))
                WATER.poly([L(ax_, zz + 0.05, ay_), L(px, zz + 0.05, py), L(px, zz - 0.05, py), L(ax_, zz - 0.05, ay_)], C_JET, None, (0, -1, 0))
            prev = (px, py)
        cyl(STONE, xa, zz, 0.12, 0.12, H(xa, zz) + 0.06, H(xa, zz) + 0.1, C_NOZZLE, n=6)
deck(sbox(txa - 0.6, tz0 - 1.2, txb + 0.6, tz1 + 1.2).intersection(plaza_floor), y_off=0.075, col=lin(0x9c9890), scale=2.4)

# ── 7. 역사물길 (육조마당 가장자리에서 남쪽으로, 조선 건국 1392 ~ 2022 연표 각석) ───────────
hx_ = LAY['waterway']['x']; hz0, hz1 = LAY['waterway']['z']
ch = sbox(hx_ - 0.55, hz0, hx_ + 0.55, hz1).intersection(plaza_floor.buffer(0.01))
for g in getattr(ch, 'geoms', [ch]):
    if g.geom_type != 'Polygon' or g.area < 0.3: continue
    prism(STONE, list(g.exterior.coords)[:-1], lambda x, z: H(x, z) + 0.06, lambda x, z: H(x, z) + 0.11, C_CHANNEL, top=False)
    lip = g.difference(g.buffer(-0.14, join_style=2))
    for t in shapely.constrained_delaunay_triangles(lip).geoms:
        c = list(t.exterior.coords)[:3]
        STONE.poly([L(x, z, H(x, z) + 0.11) for x, z in c], C_CAP, None, (0, 1, 0))
    wat = g.buffer(-0.14, join_style=2)
    if not wat.is_empty:
        for t in shapely.constrained_delaunay_triangles(wat).geoms:
            c = list(t.exterior.coords)[:3]
            WATER.poly([L(x, z, H(x, z) + 0.085) for x, z in c], C_WATER, None, (0, 1, 0))
for zz in np.arange(hz0 + 1.0, hz1 - 1.0, 2.4):   # 연표 각석 (물길 동쪽, 짙은 판석)
    p = Point(hx_ + 1.1, zz)
    if plaza_floor.buffer(-0.4).contains(p):
        box(STONE, hx_ + 1.1, zz, 1.0, 1.4, lambda x, z: H(x, z) + 0.06, lambda x, z: H(x, z) + 0.08, C_SLAB)

# ── 8. 문화쉼터 와이드벤치, 샘물탁자 (대극장 앞, 위치 추정) ──────────────────────
for bx, bz in LAY['benches']:
    by = H(bx, bz)
    box(STONE, bx, bz, 1.8, 4.2, by + 0.06, by + 0.38, C_CURB)
    box(STONE, bx, bz, 1.9, 4.3, by + 0.38, by + 0.46, C_WOOD)
    PLAT.append({'pts': [[round(bx - .95 - AX, 2), round(bz - 2.15 - AZ, 2)], [round(bx + .95 - AX, 2), round(bz - 2.15 - AZ, 2)], [round(bx + .95 - AX, 2), round(bz + 2.15 - AZ, 2)], [round(bx - .95 - AX, 2), round(bz + 2.15 - AZ, 2)]], 'h': round(by + 0.46, 2)})
for tx_, tz_ in LAY['water_tables']:
    ty = H(tx_, tz_)
    box(STONE, tx_, tz_, 1.3, 3.2, ty + 0.06, ty + 0.78, C_CURB)
    box(WATER, tx_, tz_, 1.1, 3.0, ty + 0.78, ty + 0.8, C_WATER)

# ── 9. 조명주 (광장 동쪽 가장자리와 중앙 보행축, 28 m 간격) ────────────────────
for lx_, (lz0, lz1) in LAY['lights']:
    for zz in np.arange(lz0, lz1, 28.0):
        p = Point(lx_, zz)
        if not plaza_floor.buffer(-0.6).contains(p): continue
        yy = H(lx_, zz) + 0.06
        cyl(STONE, lx_, zz, 0.14, 0.14, yy, yy + 0.5, C_POLE, n=8)
        cyl(STONE, lx_, zz, 0.08, 0.06, yy + 0.5, yy + 9.0, C_POLE_L, n=8)
        box(STONE, lx_, zz, 0.22, 1.3, yy + 9.0, yy + 9.18, C_POLE)
        box(GLOW, lx_, zz, 0.2, 1.2, yy + 8.9, yy + 9.0, 0xfff0d0)
        cyl(GLOW, lx_, zz, 0.09, 0.09, yy + 2.6, yy + 3.8, 0xfff0d0, n=8, top=False)

# ── 10. 버스 정류장 (세종문화회관, 광장 동쪽 승강장) ─────────────────────────
for e in SRC['infra']:
    if e['subtype'] == 'transit' and e['class'] == 'platform' and e['g']['t'] == 'poly':
        P = Polygon(ring_of(e['g']['c']))
        if not plaza.buffer(6).contains(P.centroid): continue
        cx_, cz_ = P.centroid.x, P.centroid.y
        sx0, sz0, sx1, sz1 = P.bounds
        ln = sz1 - sz0; yy = H(cx_, cz_) + 0.15
        prism(STONE, list(P.exterior.coords)[:-1], lambda x, z: H(x, z) - 0.1, lambda x, z: H(x, z) + 0.15, C_CURB, colTop=0xb9b4aa)
        for k in (-1, 1):
            for zz in (cz_ - ln * 0.35, cz_, cz_ + ln * 0.35):
                cyl(STONE, cx_ + k * 0.7, zz, 0.07, 0.07, yy, yy + 2.7, C_DARK, n=6, top=False)
        box(STONE, cx_, cz_, 2.6, ln * 0.85, yy + 2.7, yy + 2.86, C_DARK)
        box(STONE, cx_ - 0.75, cz_, 0.05, ln * 0.6, yy + 0.3, yy + 2.5, C_GLASS)
        box(STONE, cx_ - 0.3, cz_, 0.4, ln * 0.5, yy + 0.42, yy + 0.48, C_WOOD)
        box(GLOW, cx_, cz_, 2.2, ln * 0.7, yy + 2.66, yy + 2.7, 0xfff3dd)
        COLL.append([round(cx_ - 0.8 - AX, 2), round(cx_ - 0.7 - AX, 2), round(cz_ - ln * 0.3 - AZ, 2), round(cz_ + ln * 0.3 - AZ, 2), round(yy + 2.5, 2)])

# ── 11. 차양 쉼터 (OSM building=roof 면, 시간의 정원 북쪽, 높이 추정 4 m) ───────────
for e in SRC['buildings']:
    if e.get('class') == 'roof' and e['g']['t'] == 'poly':
        P = Polygon(ring_of(e['g']['c']))
        if not plaza.contains(P.centroid): continue
        yy = Hmax(P)
        prism(STONE, list(P.exterior.coords)[:-1], yy + 3.8, yy + 4.0, 0xe2e0da)
        x0_, z0_, x1_, z1_ = P.bounds
        for px in (x0_ + 0.6, x1_ - 0.6):
            for pz in np.linspace(z0_ + 0.6, z1_ - 0.6, 3):
                cyl(STONE, px, pz, 0.1, 0.1, H(px, pz) + 0.06, yy + 3.8, 0xd8d6d0, n=6, top=False)
        box(GLOW, P.centroid.x, P.centroid.y, (x1_ - x0_) * 0.7, (z1_ - z0_) * 0.7, yy + 3.76, yy + 3.8, 0xffe6bf)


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
img = pave_texture()
obs = [make_obj('square_pave', PAVE, material('Square_Pave', img, 0.86), True),
       make_obj('square_stone', STONE, material('Square_Stone', None, 0.82)),
       make_obj('square_water', WATER, material('Square_Water', None, 0.12, 0.25)),
       make_obj('square_glow', GLOW, material('Square_Glow_Emissive', None, 0.4, emissive=0xffd9a0))]
bpy.ops.object.select_all(action='DESELECT')
for ob in obs:
    if ob: ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                          export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG',
                          export_jpeg_quality=82, export_image_quality=82, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
faces = sum(len(a.f) for a in (PAVE, STONE, WATER, GLOW))
lat, lon = O['lat'] - AZ / O['kz'], O['lon'] + AX / O['kx']
excl = unary_union([plaza, north, woldae, sbox(-125, -990, -88, -948)]).buffer(0.5).simplify(0.3)  # 율곡로 횡단부로 남북을 이어 한 면
meta = {'anchor': {'x': AX, 'z': AZ, 'lat': round(lat, 7), 'lon': round(lon, 7)}, 'demY': round(DEMY, 2), 'faces': faces,
        'coll': COLL, 'plat': PLAT + [{'pts': [[round(x - AX, 2), round(z - AZ, 2)] for x, z in list(g.exterior.coords)[:-1]], 'd': round(LIFT + 0.06, 2)}
                                      for g0 in (plaza.simplify(0.2), north.simplify(0.2)) for g in getattr(g0, 'geoms', [g0]) if g.area > 20],
        'excl': [[round(O['lat'] - z / O['kz'], 7), round(O['lon'] + x / O['kx'], 7)] for x, z in list(excl.exterior.coords)[:-1]],
        'r': round(max(math.hypot(x - AX, z - AZ) for x, z in excl.exterior.coords))}
json.dump(meta, open(os.path.join(BUILD, 'square.meta.json'), 'w'))
print('trees', NTREE[0], 'faces', faces, 'pave', len(PAVE.f), 'stone', len(STONE.f), 'water', len(WATER.f), 'glow', len(GLOW.f), 'coll', len(COLL), 'plat', len(PLAT), '->', OUT)
