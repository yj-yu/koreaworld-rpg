"""거리 단위 히어로 GLB 생성기: 명동 노점 거리, 강남대로 G-LIGHT 미디어폴, 여의도 한강공원 여의나루 입구 (Blender 4.2 bpy, 헤드리스)

사용: /tmp/bpyvenv/bin/python scripts/gwanghwamun/gen_streets.py myeongdong|gangnam|yeouido-park   (/tmp에서 실행)

입력
  data/gwanghwamun/overture-{area}.json   Overture Maps 2026-11-18.0 (OSM 유래, ODbL): 거리 중심선(이름), 공원 잔디, 보행 면
  public/chunks/c_*.bin                   차도 리본 폭 (dump-roads.mjs): 미디어폴을 보도 위에 세우고, 명동 큰길(c <= 3)을 재분류 범위에서 뺀다
  public/chunks/height_*.bin              게임 DEM
  data/gwanghwamun/streets.json           OSM에 없는 배치 규칙(노점 간격, 미디어폴 수와 간격, 공원 조명, 벤치 간격)과 근거, estimated 플래그
출력
  public/models/heroes/{area}-street.glb  (gltfpack 전 원본)
  build/gwanghwamun/{area}-street.meta.json  앵커, 충돌, 제외 면(작은 상자: 거리 소품만 얹고 건물은 지우지 않는다), 재분류 면(reclass)
"""
import json, math, os, subprocess, sys
import numpy as np
from shapely.geometry import Polygon, Point, LineString, box as sbox
from shapely.ops import unary_union
sys.path.insert(0, os.path.dirname(__file__))
import plaza_kit as K
from plaza_kit import STONE, GLOW, WATER, COLL, box, cyl, blob, quad, lin, L as _L

AREA = sys.argv[-1]
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BUILD = os.path.join(ROOT, 'build', 'gwanghwamun')
OUT = os.path.join(ROOT, 'public', 'models', 'heroes', AREA + '-street.glb')
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
SRC = json.load(open(os.path.join(ROOT, f'data/gwanghwamun/overture-{AREA}.json')))
LAY = json.load(open(os.path.join(ROOT, 'data/gwanghwamun/streets.json')))[AREA]
toX = lambda lon: (lon - O['lon']) * O['kx']
toZ = lambda lat: (O['lat'] - lat) * O['kz']


def ring_of(g):
    if g['t'] == 'multi': g = g['parts'][0]
    c = g['c']
    while isinstance(c[0][0], list): c = c[0]
    return [(toX(lo), toZ(la)) for la, lo in c]


def line_of(e):
    return LineString([(toX(lo), toZ(la)) for la, lo in e['g']['c']])


def node(script, payload):
    r = subprocess.run(['node', os.path.join(ROOT, script)], input=json.dumps(payload), capture_output=True, text=True, check=True, cwd=ROOT)
    return json.loads(r.stdout)


# ── 대상 자료 ──
if AREA == 'myeongdong':
    lines = [line_of(e) for e in SRC['segments'] if (e['name'] or '').startswith('명동') and '지하' not in e['name'] and e['class'] in ('residential', 'pedestrian', 'living_street')]
    sb = sbox(*LAY['stall_box'])
    stall_lines = [g for e in SRC['segments'] if e['name'] in LAY['stall_streets'] for g in [line_of(e).intersection(sb)] if g.geom_type == 'LineString' and g.length > 8]
    zone = unary_union(lines).convex_hull.buffer(3)
elif AREA == 'gangnam':
    gl = [line_of(e) for e in SRC['segments'] if e['name'] == '강남대로' and e['class'] == 'primary']
    zone = unary_union(gl).buffer(40)
else:
    park = [Polygon(ring_of(e['g'])) for e in SRC['land_use'] if e['class'] in ('grass', 'pedestrian') and e['g']['t'] != 'multi']
    park = [p.buffer(0) for p in park if p.area > 300 and p.centroid.distance(Point(*LAY['park_center'])) < LAY['park_r']]
    zone = unary_union([p.buffer(20) for p in park])
x0, z0, x1, z1 = zone.bounds
roads_all = node('scripts/gwanghwamun/dump-roads.mjs', [x0, z0, x1, z1, 9])
roads = [r for r in roads_all if r['c'] <= 5]
big = unary_union([LineString(r['pts']).buffer(r['w'] / 2 + 1.0, cap_style=2) for r in roads if r['c'] <= 3 and len(r['pts']) > 1])
allr = unary_union([LineString(r['pts']).buffer(r['w'] / 2, cap_style=2) for r in roads if len(r['pts']) > 1])

# ── DEM: 필요한 점만 표본 (2 m 격자, 대상 띠 안) ──
STEP = 2.0
GX0, GZ0 = math.floor(x0) - 4, math.floor(z0) - 4
nx, nz = int((x1 - GX0) / STEP) + 6, int((z1 - GZ0) / STEP) + 6
HG = np.array([v if v is not None else np.nan for v in node('scripts/palaces/sample-dem.mjs', [[GX0 + i * STEP, GZ0 + j * STEP] for j in range(nz) for i in range(nx)])], np.float64).reshape(nz, nx)
AX, AZ = LAY['anchor']


def Hw(x, z):
    fx = min(max((x - GX0) / STEP, 0), nx - 1.001); fz = min(max((z - GZ0) / STEP, 0), nz - 1.001)
    i, j = int(fx), int(fz); u, v = fx - i, fz - j
    a, b, c, d = HG[j, i], HG[j, i + 1], HG[j + 1, i], HG[j + 1, i + 1]
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v


DEMY = Hw(AX, AZ)
H = lambda x, z: Hw(x, z) - DEMY
K.init(AX, AZ, H, BUILD, 77)
L = K.L
info = {}


def stall(x, z, yaw, k):
    """노점 수레: 스테인리스 몸체, 상판 진열, 줄무늬 차양, 전구 (크기 추정)."""
    y = H(x, z) + 0.12
    ca, sa = math.cos(yaw), math.sin(yaw)
    P = lambda u, v: (x + u * ca - v * sa, z + u * sa + v * ca)
    body = [0xb8bcc0, 0x9aa0a6, 0xc9cdd1][k % 3]
    cx, cz = P(0, 0)
    box(STONE, cx, cz, 2.2, 1.3, y + 0.25, y + 0.95, body, yaw=yaw)
    box(STONE, cx, cz, 2.3, 1.4, y + 0.95, y + 1.0, 0x6b6e72, yaw=yaw)
    for u, v in ((-0.9, -0.5), (0.9, -0.5), (-0.9, 0.5), (0.9, 0.5)):
        wx, wz = P(u, v); cyl(STONE, wx, wz, 0.16, 0.16, y, y + 0.28, 0x2a2c2e, n=6)
    for i in range(5):   # 진열 음식 (꼬치, 떡볶이 판 같은 색 덩어리)
        fx, fz = P(-0.85 + i * 0.42, K.rng.uniform(-0.3, 0.3))
        blob(STONE, fx, y + 1.08, fz, 0.17, 0.07, 0.17, K.rng.choice([0xc8402a, 0xe0a040, 0xf0e0c0, 0x8a4a2a, 0xd86040]), jit=0.2, sub=0)
    for u in (-1.05, 1.05):
        for v in (-0.6, 0.6):
            px, pz = P(u, v); cyl(STONE, px, pz, 0.025, 0.025, y + 1.0, y + 2.25, 0x8a8e92, n=4, top=False)
    stripes = [0xc8302a, 0xf2eee6] if k % 2 else [0x2a5ab0, 0xf2eee6]
    for i in range(6):   # 줄무늬 차양
        u0 = -1.2 + i * 0.4
        a0, a1 = P(u0, -0.8), P(u0 + 0.4, -0.8); b0, b1 = P(u0, 0.8), P(u0 + 0.4, 0.8)
        quad(STONE, L(a0[0], a0[1], y + 2.2), L(a1[0], a1[1], y + 2.2), L(b1[0], b1[1], y + 2.4), L(b0[0], b0[1], y + 2.4), stripes[i % 2], (0, 1, 0))
        quad(STONE, L(a0[0], a0[1], y + 2.2), L(b0[0], b0[1], y + 2.4), L(b1[0], b1[1], y + 2.4), L(a1[0], a1[1], y + 2.2), stripes[i % 2], (0, -1, 0))
    gx_, gz_ = P(0, 0)
    blob(GLOW, gx_, y + 2.05, gz_, 0.12, 0.12, 0.12, 0xffd890, jit=0.05, sub=0)


if AREA == 'myeongdong':
    # 명동길, 명동8길 가운데 한 줄 노점 (서울시 노점 실명제 거리, 위치와 간격 추정)
    k = 0; sp = LAY['stall_step']
    for ln in stall_lines:
        for s in np.arange(LAY['stall_end_gap'], ln.length - LAY['stall_end_gap'], sp):
            p = ln.interpolate(s); q = ln.interpolate(min(ln.length, s + 1.0))
            if big.buffer(6).contains(p): continue
            yaw = math.atan2(q.y - p.y, q.x - p.x)
            stall(p.x, p.y, yaw, k); k += 1
    info['stalls'] = k
    # 보행 거리 가로등 (명동길 계열 중심선 따라 30 m, 추정)
    n = 0; lb = sbox(*LAY['stall_box']).buffer(60)
    for ln in lines:
        for s in np.arange(10, ln.length - 5, 30.0):
            p = ln.interpolate(s); q = ln.interpolate(min(ln.length, s + 1.0))
            if big.buffer(4).contains(p) or not lb.contains(p): continue
            yaw = math.atan2(q.y - p.y, q.x - p.x)
            ox, oz = -math.sin(yaw) * 2.6, math.cos(yaw) * 2.6
            K.light_pole(p.x + ox, p.y + oz, 6.0); n += 1
    info['lights'] = n
    reclass = zone.difference(big)
elif AREA == 'gangnam':
    # G-LIGHT 미디어폴 18기 (강남구청 2022.05 보도자료: 강남역 ~ 신논현역 약 760 m, 3면 기둥, 하단 키오스크). 높이, 간격, 좌우 배분은 추정
    axis = LineString(LAY['axis'])
    n = 0
    for s in np.linspace(LAY['pole_from'], axis.length - LAY['pole_to_gap'], LAY['poles_per_side']):
        p = axis.interpolate(s); q = axis.interpolate(s + 1)
        ux, uz = q.x - p.x, q.y - p.y; ln_ = math.hypot(ux, uz); ux, uz = ux / ln_, uz / ln_
        nxv, nzv = -uz, ux
        for side in (-1, 1):
            d = 8.0
            while d < 45 and allr.contains(Point(p.x + side * nxv * d, p.y + side * nzv * d)): d += 0.5
            d += LAY['pole_curb_offset']
            px, pz = p.x + side * nxv * d, p.y + side * nzv * d
            if allr.contains(Point(px, pz)): continue
            y = H(px, pz) + 0.1; yaw = math.atan2(uz, ux)
            hgt = LAY['pole_h']
            box(STONE, px, pz, 1.5, 1.5, y, y + 1.9, 0x2c2f33, yaw=yaw)                           # 하단 키오스크 몸체
            box(GLOW, px + side * nxv * 0.76, pz + side * nzv * 0.76, 0.02, 1.0, y + 0.9, y + 1.6, 0xdfeaff, yaw=yaw)   # 키오스크 화면
            tri = [(px + 0.95 * math.cos(yaw + a), pz + 0.95 * math.sin(yaw + a)) for a in (0, 2.094, 4.189)]
            K.prism(STONE, tri, y + 1.9, y + hgt, 0x1e2124)                                         # 3면 기둥
            for i in range(3):   # 3면 LED (면마다 발광 판)
                a, b = tri[i], tri[(i + 1) % 3]
                mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
                ox, oz = mx - px, mz - pz; ol = math.hypot(ox, oz); ox, oz = ox / ol * 0.03, oz / ol * 0.03
                sa_, sb_ = (a[0] + (b[0] - a[0]) * 0.08 + ox, a[1] + (b[1] - a[1]) * 0.08 + oz), (b[0] + (a[0] - b[0]) * 0.08 + ox, b[1] + (a[1] - b[1]) * 0.08 + oz)
                col = [0x7fb2ff, 0xffc27a, 0xd890ff][(n + i) % 3]
                quad(GLOW, L(sa_[0], sa_[1], y + 2.3), L(sb_[0], sb_[1], y + 2.3), L(sb_[0], sb_[1], y + hgt - 0.4), L(sa_[0], sa_[1], y + hgt - 0.4), col, (ox, 0, oz))
            box(STONE, px, pz, 2.0, 2.0, y + hgt, y + hgt + 0.25, 0x3a3d41, yaw=yaw)
            COLL.append([round(px - 0.8 - AX, 2), round(px + 0.8 - AX, 2), round(pz - 0.8 - AZ, 2), round(pz + 0.8 - AZ, 2), round(y + hgt, 2)])
            n += 1
    info['poles'] = n
    reclass = None
else:
    # 여의도 한강공원 여의나루 입구: 공원 보행로(OSM footway, path) 흙색 → 포장 재분류 + 산책로 조명, 벤치 (간격 추정)
    rl = [LineString(r['pts']) for r in roads_all if r['c'] in LAY['reclass_from'] and len(r['pts']) > 1]
    print('park polys', len(park), 'zone', round(zone.area), 'paths', len(rl))
    n = b = 0
    for ln in rl:
        if not zone.contains(ln.interpolate(0.5, normalized=True)): continue
        for s in np.arange(6, ln.length - 3, LAY['light_step']):
            p = ln.interpolate(s); q = ln.interpolate(min(ln.length, s + 1.0))
            yaw = math.atan2(q.y - p.y, q.x - p.x); ox, oz = -math.sin(yaw) * 2.4, math.cos(yaw) * 2.4
            if allr.contains(Point(p.x + ox, p.y + oz)): continue
            K.light_pole(p.x + ox, p.y + oz, 5.0); n += 1
            bx, bz = p.x - ox, p.y - oz
            if not allr.contains(Point(bx, bz)) and K.rng.random() < 0.5:
                y = H(bx, bz) + 0.05
                box(STONE, bx, bz, 1.8, 0.5, y, y + 0.42, 0x8a6a4c, yaw=yaw)
                box(STONE, bx - math.sin(yaw) * -0.22, bz + math.cos(yaw) * -0.22, 1.8, 0.08, y + 0.42, y + 0.85, 0x8a6a4c, yaw=yaw)
                b += 1
    info.update(lights=n, benches=b)
    reclass = zone

# ── 내보내기 ──
for ob in list(K.bpy.data.objects): K.bpy.data.objects.remove(ob)
pfx = AREA.replace('-', '') + 'street'
obs = [K.make_obj(pfx + '_stone', STONE, K.material('Street_Stone', None, 0.7)),
       K.make_obj(pfx + '_glow', GLOW, K.material('Street_Glow_Emissive', None, 0.4, emissive=0xfff0d8))]
K.bpy.ops.object.select_all(action='DESELECT')
for ob in obs:
    if ob: ob.select_set(True)
K.bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_normals=True,
                            export_texcoords=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
ex = sbox(AX - 1.0, AZ - 1.0, AX + 1.0, AZ + 1.0)   # 2 m 상자 (districts.js 면적 검사 > 1 m2)
pts_all = [Point(x, z) for acc in (STONE, GLOW) for x, _, z in [(v[0] + AX, 0, v[2] + AZ) for v in acc.v[::7]]]
meta = {'anchor': {'x': AX, 'z': AZ, 'lat': round(O['lat'] - AZ / O['kz'], 7), 'lon': round(O['lon'] + AX / O['kx'], 7)}, 'demY': round(DEMY, 2),
        'faces': {'stone': len(STONE.f), 'glow': len(GLOW.f)}, 'coll': COLL,
        'excl': [[round(O['lat'] - z / O['kz'], 7), round(O['lon'] + x / O['kx'], 7)] for x, z in list(ex.exterior.coords)[:-1]],
        'r': round(max(math.hypot(p.x - AX, p.y - AZ) for p in pts_all)) + 5, **info}
if reclass is not None and not reclass.is_empty:
    g = max(getattr(reclass, 'geoms', [reclass]), key=lambda g: g.area) if reclass.geom_type == 'MultiPolygon' else reclass
    meta['reclass'] = {'from': LAY['reclass_from'], 'to': 6, 'polys': [[[round(x, 1), round(z, 1)] for x, z in list(p.exterior.coords)[:-1]]
                       for p in getattr(reclass.simplify(1.0), 'geoms', [reclass.simplify(1.0)]) if p.area > 50]}
json.dump(meta, open(os.path.join(BUILD, AREA + '-street.meta.json'), 'w'))
print(AREA, meta['faces'], info, 'r', meta['r'], '->', OUT)
os._exit(0)
