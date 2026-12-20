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
if AREA in ('myeongdong', 'namdaemun', 'mangwon', 'gwangjang'):
    PFX_ = LAY.get('prefix', '명동'); CLS_ = LAY.get('classes', ['residential', 'pedestrian', 'living_street'])
    lines = [line_of(e) for e in SRC['segments'] if ((e['name'] or '') in LAY['streets'] if 'streets' in LAY else (e['name'] or '').startswith(PFX_)) and '지하' not in (e['name'] or '') and e['class'] in CLS_]
    sb = sbox(*LAY['stall_box']) if 'stall_box' in LAY else unary_union(lines).envelope.buffer(5)
    stall_lines = [g for e in SRC['segments'] if e['name'] in LAY['stall_streets'] for g in [line_of(e).intersection(sb)] if g.geom_type == 'LineString' and g.length > 8]
    zone = unary_union(lines).convex_hull.buffer(3)
elif AREA == 'gangnam':
    gl = [line_of(e) for e in SRC['segments'] if e['name'] == '강남대로' and e['class'] == 'primary']
    zone = unary_union(gl).buffer(40)
elif AREA in ('insadong', 'itaewon', 'hongdae', 'garosugil', 'seongsu', 'apgujeong', 'euljiro', 'seochon', 'gyeongnidan', 'saenae', 'sinchon', 'konkuk', 'yeonnamdong', 'ikseon', 'bukchon', 'daehakro', 'mullae', 'jonggak', 'sindang', 'gangnam-alley', 'haeundae', 'seomyeon', 'dongseongno', 'jeonju-hanok'):
    lines = [line_of(e) for e in SRC['segments'] if e.get('name') in LAY['streets'] and e['class'] in LAY['classes']]
    zone = unary_union([l.buffer(LAY['half_w'], cap_style=2) for l in lines])
    blds = unary_union([Polygon(ring_of(e['g'])).buffer(0) for e in SRC['buildings'] if e['g']['t'] != 'multi' and len(ring_of(e['g'])) > 2])
elif AREA in ('ddp', 'lotte-mall', 'seoul-station', 'coex'):
    lu = [(e['class'], Polygon(ring_of(e['g'])).buffer(0)) for e in SRC['land_use']]
    blds = unary_union([Polygon(ring_of(e['g'])).buffer(0) for e in SRC['buildings'] if len(ring_of(e['g'])) > 2 and e.get('name') not in LAY.get('underground', [])])   # 지하 시설(별마당도서관 등)은 광장 위를 막지 않음
    C0 = Point(*LAY['center'])
    base = unary_union([p for c, p in lu if c in LAY['base_class'] and p.centroid.distance(C0) < LAY['r']])
    green = unary_union([p for c, p in lu if c in ('grass', 'garden', 'park') and p.area < 20000])
    zone = base.difference(blds.buffer(1.0)).difference(green.buffer(0.5))
    for cx_, cz_, cr_ in LAY.get('avoid', []):   # 기존 히어로 랜드마크 바닥은 피한다
        zone = zone.difference(Point(cx_, cz_).buffer(cr_))
else:
    park = [Polygon(ring_of(e['g'])) for e in SRC['land_use'] if (e['class'] in ('grass', 'pedestrian') and 'park_name' not in LAY or e.get('name') == LAY.get('park_name')) and e['g']['t'] != 'multi']
    park = [p.buffer(0) for p in park if p.area > 300 and p.centroid.distance(Point(*LAY['park_center'])) < LAY['park_r']]
    zone = unary_union([p.buffer(20) for p in park])
x0, z0, x1, z1 = zone.bounds
roads_all = node('scripts/gwanghwamun/dump-roads.mjs', [x0, z0, x1, z1, 9])
roads = [r for r in roads_all if r['c'] <= 5]
big = unary_union([LineString(r['pts']).buffer(r['w'] / 2 + 1.0, cap_style=2) for r in roads if r['c'] <= LAY.get('big_c', 3) and len(r['pts']) > 1])   # 전국 도로 타일은 골목도 c3이라 big_c 2로 낮춘다

def save_street(meta, reclass):
    if reclass is not None and not reclass.is_empty:
        geom = reclass.simplify(1.0)
        meta['reclass'] = {
            'from': LAY['reclass_from'], 'to': 6,
            'polys': [[[round(x, 1), round(z, 1)] for x, z in list(p.exterior.coords)[:-1]]
                      for p in getattr(geom, 'geoms', [geom]) if p.area > 50],
        }
    os.makedirs(BUILD, exist_ok=True)
    with open(os.path.join(BUILD, AREA + '-street.meta.json'), 'w') as f:
        json.dump(meta, f)


if AREA == 'myeongdong':
    # Keep the pedestrian classification from Overture. The dedicated
    # exporter lays out both storefront rows, the poles and the carts.
    os.chdir(ROOT)
    sys.path.insert(0, os.path.join(ROOT, 'scripts', 'blender'))
    from myeongdong_street import export
    export(OUT)
    save_street({}, zone.difference(big))
    subprocess.run(['node', 'scripts/fit-myeongdong-stalls.mjs', '--write'], check=True)
    os._exit(0)

allr = unary_union([LineString(r['pts']).buffer(r['w'] / 2, cap_style=2) for r in roads if len(r['pts']) > 1])

# ── DEM: 필요한 점만 표본 (2 m 격자, 대상 띠 안) ──
STEP = 2.0
GX0, GZ0 = math.floor(x0) - 4, math.floor(z0) - 4
nx, nz = int((x1 - GX0) / STEP) + 6, int((z1 - GZ0) / STEP) + 6
HG = np.array([v if v is not None else np.nan for v in node('scripts/palaces/sample-dem.mjs', [[GX0 + i * STEP, GZ0 + j * STEP] for j in range(nz) for i in range(nx)])], np.float64).reshape(nz, nx)
if np.isnan(HG).all():   # 서울 밖: 런타임 전국 지형(Terrarium z14, 10 m 격자)과 같은 표본
    import korea_dem
    HG = np.array(korea_dem.heights([(GX0 + i * STEP, GZ0 + j * STEP) for j in range(nz) for i in range(nx)], lambda x, z: (O['lat'] - z / O['kz'], O['lon'] + x / O['kx'])), np.float64).reshape(nz, nx)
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
STREET_TREES = []   # 히어로가 직접 심은 가로수 (월드 좌표, 가로수 회귀 테스트가 절차 가로수와 함께 센다)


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
        # 아랫면은 3 cm 아래에 따로 둔다 (make_obj의 remove_doubles가 겹친 양면 사각형을 하나로 지우지 않게)
        quad(STONE, L(a0[0], a0[1], y + 2.17), L(b0[0], b0[1], y + 2.37), L(b1[0], b1[1], y + 2.37), L(a1[0], a1[1], y + 2.17), stripes[i % 2], (0, -1, 0))
    gx_, gz_ = P(0, 0)
    blob(GLOW, gx_, y + 2.05, gz_, 0.12, 0.12, 0.12, 0xffd890, jit=0.05, sub=0)


if AREA in ('namdaemun', 'mangwon', 'gwangjang'):
    # 보행길 가운데 한 줄 노점 (위치와 간격 추정)
    k = 0; sp = LAY['stall_step']
    for ln in stall_lines:
        for s in np.arange(LAY['stall_end_gap'], ln.length - LAY['stall_end_gap'], sp):
            p = ln.interpolate(s); q = ln.interpolate(min(ln.length, s + 1.0))
            if big.buffer(6).contains(p): continue
            yaw = math.atan2(q.y - p.y, q.x - p.x)
            stall(p.x, p.y, yaw, k); k += 1
    info['stalls'] = k
    if LAY.get('arcade'):
        # 시장 골목 아케이드 지붕: 기둥 줄과 반투명 박공 지붕 (망원시장, 광장시장 지붕, 높이와 폭 추정)
        aw, ah = LAY['arcade_w'], LAY['arcade_h']
        for ln in stall_lines:
            for s0 in np.arange(0, ln.length - 0.5, 4.0):
                p = ln.interpolate(s0); q = ln.interpolate(min(ln.length, s0 + 4.0))
                if q.distance(p) < 0.5: continue
                yaw = math.atan2(q.y - p.y, q.x - p.x); nx_, nz_ = -math.sin(yaw), math.cos(yaw)
                y0 = H(p.x, p.y) + ah; y1 = H(q.x, q.y) + ah
                for sd in (-1, 1):
                    a0 = (p.x + nx_ * sd * aw / 2, p.y + nz_ * sd * aw / 2); a1 = (q.x + nx_ * sd * aw / 2, q.y + nz_ * sd * aw / 2)
                    quad(STONE, L(a0[0], a0[1], y0), L(a1[0], a1[1], y1), L(q.x, q.y, y1 + 0.9), L(p.x, p.y, y0 + 0.9), LAY['arcade_col'], (0, 1, 0))
                    quad(STONE, L(p.x, p.y, y0 + 0.86), L(q.x, q.y, y1 + 0.86), L(a1[0], a1[1], y1 - 0.04), L(a0[0], a0[1], y0 - 0.04), 0x9a9e9c, (0, -1, 0))
                    if int(s0 / 4.0) % 2 == 0:
                        cyl(STONE, a0[0], a0[1], 0.08, 0.08, H(*a0), y0, 0x6a6e72, n=6, top=False)
                        box(GLOW, p.x, p.y, 0.6, 0.12, y0 + 0.55, y0 + 0.62, 0xfff2d8, yaw=yaw)
    # 보행 거리 가로등 (중심선 따라 30 m, 추정)
    n = 0; lb = sb.buffer(60)
    for ln in (lines if LAY.get('lights', True) else []):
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
elif AREA in ('ddp', 'lotte-mall', 'seoul-station', 'coex'):
    # 광장 바닥: Overture 보행 면(또는 몰 부지)에서 건물, 잔디, 차도를 뺀 면에 판석 (판석 크기 추정)
    deckz = zone.difference(allr.buffer(0.8)).buffer(0)
    deckz = unary_union([g for g in getattr(deckz, 'geoms', [deckz]) if g.area > 40])
    K.deck(K.PAVE, deckz, y_off=0.09, cell=4.0, col=lin(0xf0eeea))
    inner = deckz.buffer(-2.5); n = t = b = 0
    gx0, gz0, gx1, gz1 = deckz.bounds
    for gx in np.arange(gx0 + 8, gx1, LAY['light_grid']):
        for gz in np.arange(gz0 + 8, gz1, LAY['light_grid']):
            if inner.contains(Point(gx, gz)): K.light_pole(gx, gz, 7.0); n += 1
            tx, tz = gx + LAY['light_grid'] / 2, gz + LAY['light_grid'] / 2
            if deckz.buffer(-4).contains(Point(tx, tz)) and K.rng.random() < LAY['tree_p']:
                y = H(tx, tz) + 0.09
                cyl(STONE, tx, tz, 1.2, 1.2, y, y + 0.08, 0x6a665e, n=10)
                K.tree(tx, tz, y + 0.08)
                COLL.append([round(tx - 0.3 - AX, 2), round(tx + 0.3 - AX, 2), round(tz - 0.3 - AZ, 2), round(tz + 0.3 - AZ, 2), round(y + 3, 2)]); t += 1
    for e in SRC['infra']:   # 벤치: Overture(OSM) 실측 지점
        if e.get('class') != 'bench': continue
        la, lo = e['g']['c'] if isinstance(e['g']['c'][0], (int, float)) else e['g']['c'][0]
        bx_, bz_ = toX(lo), toZ(la)
        if not deckz.buffer(3).contains(Point(bx_, bz_)): continue
        y = H(bx_, bz_) + 0.09
        box(STONE, bx_, bz_, 1.8, 0.5, y, y + 0.44, 0x8a6a4c); box(STONE, bx_, bz_, 1.9, 0.6, y, y + 0.12, 0x5a5650); b += 1
    info.update(lights=n, trees=t, benches=b, deck_m2=round(deckz.area))
    reclass = base.buffer(0) if LAY.get('reclass_from') else None
elif AREA in ('insadong', 'itaewon', 'hongdae', 'garosugil', 'seongsu', 'apgujeong', 'euljiro', 'seochon', 'gyeongnidan', 'saenae', 'sinchon', 'konkuk', 'yeonnamdong', 'ikseon', 'bukchon', 'daehakro', 'mullae', 'jonggak', 'sindang', 'gangnam-alley', 'haeundae', 'seomyeon', 'dongseongno', 'jeonju-hanok'):
    def plastic(x, z, yaw, k):
        """을지로 노가리 골목 바깥 자리: 낮은 플라스틱 탁자, 등받이 없는 의자, 맥주 상자 (색과 배치 추정)."""
        y = H(x, z) + 0.06; ca, sa = math.cos(yaw), math.sin(yaw)
        box(STONE, x, z, 0.75, 0.75, y + 0.62, y + 0.66, [0xd8d4c8, 0x3a6ab0, 0xc8302a][k % 3], yaw=yaw)
        for u, v in ((-0.3, -0.3), (0.3, -0.3), (-0.3, 0.3), (0.3, 0.3)):
            box(STONE, x + u * ca - v * sa, z + u * sa + v * ca, 0.05, 0.05, y, y + 0.62, 0xb8b4a8, yaw=yaw, top=False)
        for u, v in ((-0.7, 0), (0.7, 0), (0, -0.7), (0, 0.7)):
            box(STONE, x + u * ca - v * sa, z + u * sa + v * ca, 0.32, 0.32, y, y + 0.42, [0x2a5ab0, 0xc83028, 0x2a8a4a][(k + int(u * 3 + v * 7)) % 3], yaw=yaw)
        if k % 3 == 0:
            box(STONE, x + 0.9 * sa, z - 0.9 * ca, 0.5, 0.35, y, y + 0.3, 0x1e6a3a, yaw=yaw); box(STONE, x + 0.9 * sa, z - 0.9 * ca, 0.5, 0.35, y + 0.3, y + 0.6, 0x1e6a3a, yaw=yaw)
    def terrace(x, z, yaw, k):
        """카페 바깥 자리: 둥근 탁자, 의자 둘, 파라솔 (모양과 위치 추정)."""
        # At the Gangnam crossing this terrace straddles a raised road
        # triangle and a lower pavement. Local planes fitted to the game
        # mesh (metres), with a 14 mm inset. Keep the seats level.
        crossing = AREA == 'gangnam-alley' and math.hypot(x - 4424.7, z - 7552.48) < .2
        y = 28.27 - DEMY if crossing else H(x, z) + 0.06
        def foot(px, pz):
            if not crossing:
                return y
            dx, dz = px - 4424.7, pz - 7552.48
            h = 28.27 + .082 * dx - .057 * dz if dz < .25 else 28.20 + .077 * dx - .05 * dz
            return h - DEMY - .014
        cyl(STONE, x, z, 0.04, 0.04, foot(x, z), y + 0.72, 0x2a2a2a, n=5, top=False)
        cyl(STONE, x, z, 0.4, 0.4, y + 0.72, y + 0.76, [0xe8e4dc, 0x3a3634, 0xa07850][k % 3], n=10)
        for sgn in (-1, 1):   # 의자: 앉음판과 가운데 다리 하나 (다리 넷)
            cx, cz = x + math.cos(yaw) * 0.65 * sgn, z + math.sin(yaw) * 0.65 * sgn
            box(STONE, cx, cz, 0.42, 0.42, y + 0.42, y + 0.46, 0x2e2c2a, yaw=yaw)
            for u, v in ((-0.18, -0.18), (0.18, -0.18), (-0.18, 0.18), (0.18, 0.18)):   # 다리 넷 (가까이서 보이는 품질 유지)
                px = cx + u * math.cos(yaw) - v * math.sin(yaw)
                pz = cz + u * math.sin(yaw) + v * math.cos(yaw)
                box(STONE, px, pz, 0.04, 0.04, foot(px, pz), y + 0.42, 0x2e2c2a, yaw=yaw, top=False)
        if k % 2 == 0:
            cyl(STONE, x, z, 0.025, 0.025, y + 0.76, y + 2.3, 0xd8d4cc, n=4, top=False)
            cyl(STONE, x, z, 1.25, 0.05, y + 2.0, y + 2.45, [0xf0ece2, 0x2f4a3a, 0x7a2a22][(k // 2) % 3], n=6)
    def lpot(x, z, k):
        """가벼운 가게 앞 화분: 8각 화분, 수관 덩어리 하나, 꽃 둘 (K.pot보다 면 약 1/3)."""
        y = H(x, z) + 0.06; r0 = K.rng.uniform(0.36, 0.48); ph = r0 * 1.3
        cyl(STONE, x, z, r0 * 0.82, r0, y, y + ph, [0x6d6a66, 0x8a6f5a, 0x3f4347, 0xa39d92][k % 4], n=8)
        blob(STONE, x, y + ph + 0.16, z, r0 * 0.9, 0.3, r0 * 0.9, K.rng.choice([0x5a8540, 0x6a8f45, 0x4f7a3a]), jit=0.18, sub=0)
        for _ in range(1):   # 꽃 한 송이 무리 (면 수 절약, 의자 다리 대신 여기서 줄인다)
            a = K.rng.uniform(0, 6.28); rr = K.rng.uniform(0.1, r0 * 0.5)
            blob(STONE, x + rr * math.cos(a), y + ph + 0.36, z + rr * math.sin(a), 0.12, 0.08, 0.12, K.rng.choice([0xc0405a, 0xe0b040, 0xf0f0e8, 0x9a5ab0]), jit=0.1, sub=0)
    def ginkgo(x, z, y):
        """은행나무: 곧은 줄기, 좁은 원뿔 수관 (가로수길 은행나무, 서울시 가로수 자료 OA-22904 수종)."""
        s = K.rng.uniform(0.9, 1.15)
        STREET_TREES.append([round(x, 1), round(z, 1)])
        cyl(STONE, x, z, 0.16 * s, 0.1 * s, y, y + 7.5 * s, 0x5a4a3c, n=6, top=False)
        col = K.rng.choice([0x5e7a2e, 0x6a822e, 0x7a8a30])
        for i_ in range(9):   # 가지 끝마다 작은 덩어리를 엇갈려 붙인 성긴 기둥형 수관
            f = i_ / 8.0; a_ = K.rng.uniform(0, 6.28); rr = (1.7 - 1.1 * f) * s; off = rr * K.rng.uniform(0.3, 0.7)
            blob(STONE, x + math.cos(a_) * off, y + (3.0 + 5.0 * f) * s, z + math.sin(a_) * off, rr * K.rng.uniform(0.6, 0.85), rr * 0.7, rr * K.rng.uniform(0.6, 0.85), col, jit=0.3, sub=0)
        COLL.append([round(x - 0.25 - AX, 2), round(x + 0.25 - AX, 2), round(z - 0.25 - AZ, 2), round(z + 0.25 - AZ, 2), round(y + 3, 2)])
    def facade(px, pz, nx_, nz_, cap):
        d = 1.0
        while d < cap and not blds.contains(Point(px + nx_ * d, pz + nz_ * d)): d += 0.5
        return d - 0.6
    n = 0
    for ln in lines:
        for s_ in np.arange(LAY['step'] / 2, ln.length - 2, LAY['step']):
            p = ln.interpolate(s_); q = ln.interpolate(min(ln.length, s_ + 1.0))
            if AREA not in ('garosugil', 'seongsu', 'gyeongnidan', 'sinchon', 'haeundae') and big.buffer(3).contains(p): continue
            yaw = math.atan2(q.y - p.y, q.x - p.x); nx_, nz_ = -math.sin(yaw), math.cos(yaw)
            if AREA in ('garosugil', 'seongsu', 'apgujeong', 'euljiro', 'seochon', 'gyeongnidan', 'saenae', 'sinchon', 'konkuk', 'yeonnamdong', 'ikseon', 'bukchon', 'daehakro', 'mullae', 'jonggak', 'sindang', 'gangnam-alley', 'haeundae', 'seomyeon', 'dongseongno'):
                for side in (-1, 1):
                    d = facade(p.x, p.y, nx_ * side, nz_ * side, 14)
                    cx_, cz_ = p.x + nx_ * side * d, p.y + nz_ * side * d
                    if d < (3 if AREA in ('garosugil', 'seongsu', 'apgujeong', 'euljiro') else 1.4) or (allr.contains(Point(cx_, cz_)) and LAY.get('style') != 'plastic' and d >= 3): continue
                    if AREA in ('garosugil', 'haeundae'):
                        # 차도 끝에서 0.8 m 보도 안쪽에 은행나무 (해운대 구남로는 넓은 수관 가로수, 수종 추정), 그 사이 가로등 (간격 추정)
                        e_ = 1.0
                        while e_ < d and allr.contains(Point(p.x + nx_ * side * e_, p.y + nz_ * side * e_)): e_ += 0.25
                        tx, tz = p.x + nx_ * side * (e_ + 0.8), p.y + nz_ * side * (e_ + 0.8)
                        if e_ + 0.8 < d - 0.5:
                            if AREA == 'haeundae': STREET_TREES.append([round(tx, 1), round(tz, 1)]); K.zelkova(tx, tz, H(tx, tz) + 0.1)
                            else: ginkgo(tx, tz, H(tx, tz) + 0.1)
                        if n % 3 == 0:
                            q3 = ln.interpolate(min(ln.length, s_ + LAY['step'] / 2))
                            K.light_pole(q3.x + nx_ * side * (e_ + 0.6), q3.y + nz_ * side * (e_ + 0.6), 6.0)
                    else:
                        # 성수 연무장길, 압구정 로데오: 건물 앞 카페 바깥 자리 / 을지로: 골목 플라스틱 자리 (확률과 위치 추정)
                        if allr.contains(Point(p.x + nx_ * side * (d - 0.9), p.y + nz_ * side * (d - 0.9))) and AREA != 'euljiro':
                            # Overture 건물선이 게임 보도와 어긋나면 차도 끝 바깥 보도로 옮긴다
                            e_ = 0.5
                            while e_ < 14 and allr.contains(Point(p.x + nx_ * side * e_, p.y + nz_ * side * e_)): e_ += 0.25
                            d = e_ + 1.6
                        if K.rng.random() < LAY['terrace_p']:
                            fx, fz = p.x + nx_ * side * (d - 0.9), p.y + nz_ * side * (d - 0.9)
                            if AREA == 'euljiro' or (LAY.get('style') == 'plastic' and not allr.contains(Point(fx, fz))): plastic(fx, fz, yaw, n)
                            elif not allr.contains(Point(fx, fz)): terrace(fx, fz, yaw, n)
                        elif K.rng.random() < LAY.get('pot_p', 0):
                            # 가게 앞 화분과 입간판 (밀도 보강, 위치 추정)
                            fx, fz = p.x + nx_ * side * (d - 0.6), p.y + nz_ * side * (d - 0.6)
                            if not allr.contains(Point(fx, fz)):
                                lpot(fx, fz, n)
                                bx2, bz2 = fx + math.cos(yaw) * 1.4, fz + math.sin(yaw) * 1.4
                                yb2 = H(bx2, bz2) + 0.04
                                K.prism(STONE, [(bx2 + 0.3 * math.cos(yaw + a_) , bz2 + 0.3 * math.sin(yaw + a_)) for a_ in (0, 3.14159)] + [(bx2 + 0.3 * math.cos(yaw + 3.14159) + 0.25 * nx_ * side, bz2 + 0.3 * math.sin(yaw + 3.14159) + 0.25 * nz_ * side)], yb2, yb2 + 0.95, [0x2a2a2a, 0xf0ece4, 0x1e4a8a][n % 3])
                        if LAY.get('lamp_every') and n % LAY['lamp_every'] == 0:
                            lx_, lz_ = p.x + nx_ * side * (d - 0.4), p.y + nz_ * side * (d - 0.4)
                            if not allr.contains(Point(lx_, lz_)): K.light_pole(lx_, lz_, 5.5)
                n += 1
                continue
            if AREA == 'itaewon':
                # 세계음식거리 머리 위 전구 줄 (지그재그, 높이와 간격 추정)
                a = facade(p.x, p.y, nx_, nz_, 7); b = facade(p.x, p.y, -nx_, -nz_, 7)
                q2 = ln.interpolate(min(ln.length, s_ + LAY['step'] * 0.5))
                A_ = (p.x + nx_ * a, p.y + nz_ * a); B_ = (q2.x - nx_ * b, q2.y - nz_ * b)
                ya = H(*A_) + LAY['wire_h']; yb = H(*B_) + LAY['wire_h']
                m = 9
                for i in range(m + 1):
                    t = i / m; x_ = A_[0] + (B_[0] - A_[0]) * t; z_ = A_[1] + (B_[1] - A_[1]) * t
                    y_ = ya + (yb - ya) * t - 0.6 * 4 * t * (1 - t)
                    blob(GLOW, x_, y_ - 0.12, z_, 0.09, 0.11, 0.09, [0xffd27a, 0xff9a6a, 0x9ad8ff, 0xfff2c0][(i + n) % 4], jit=0.0, sub=0)
                    if i < m:
                        t2 = (i + 1) / m; x2 = A_[0] + (B_[0] - A_[0]) * t2; z2 = A_[1] + (B_[1] - A_[1]) * t2
                        y2 = ya + (yb - ya) * t2 - 0.6 * 4 * t2 * (1 - t2)
                        box(STONE, (x_ + x2) / 2, (z_ + z2) / 2, math.hypot(x2 - x_, z2 - z_), 0.03, (y_ + y2) / 2 - 0.015, (y_ + y2) / 2 + 0.015, 0x202224, yaw=math.atan2(z2 - z_, x2 - x_), top=False)
                n += 1
            else:
                side = 1 if (n % 2 == 0) else -1
                d = min(facade(p.x, p.y, nx_ * side, nz_ * side, LAY['half_w'] + 2), LAY['lamp_off'])
                lx, lz = p.x + nx_ * side * d, p.y + nz_ * side * d
                if allr.contains(Point(lx, lz)) and AREA == 'hongdae': n += 1; continue
                y = H(lx, lz) + 0.05
                if AREA in ('insadong', 'jeonju-hanok'):
                    # 전통 등 모양 가로등: 검은 기둥, 나무색 팔, 사각 등갓과 한지색 등 (모양 추정)
                    cyl(STONE, lx, lz, 0.09, 0.07, y, y + 3.6, 0x24211e, n=6)
                    box(STONE, lx, lz, 0.5, 0.5, y + 3.55, y + 3.62, 0x5a3a22, yaw=yaw)
                    box(GLOW, lx, lz, 0.36, 0.36, y + 3.62, y + 4.12, 0xffe2b0, yaw=yaw)
                    K.prism(STONE, [(lx + 0.34 * math.cos(yaw + a_), lz + 0.34 * math.sin(yaw + a_)) for a_ in (0.785, 2.356, 3.927, 5.498)], y + 4.12, y + 4.2, 0x3a2a1c)
                    cyl(STONE, lx, lz, 0.05, 0.01, y + 4.2, y + 4.45, 0x3a2a1c, n=4)
                    COLL.append([round(lx - 0.15 - AX, 2), round(lx + 0.15 - AX, 2), round(lz - 0.15 - AZ, 2), round(lz + 0.15 - AZ, 2), round(y + 4.4, 2)])
                    if n % 3 == 1:   # 돌 화분 (추정)
                        bx_, bz_ = p.x - nx_ * side * d, p.y - nz_ * side * d
                        if not allr.contains(Point(bx_, bz_)) or True:
                            yb_ = H(bx_, bz_) + 0.02
                            box(STONE, bx_, bz_, 1.0, 1.0, yb_, yb_ + 0.55, 0x8e8a82, yaw=yaw)
                            blob(STONE, bx_, yb_ + 0.85, bz_, 0.5, 0.35, 0.5, 0x3f6a36, jit=0.2, sub=0)
                            COLL.append([round(bx_ - 0.5 - AX, 2), round(bx_ + 0.5 - AX, 2), round(bz_ - 0.5 - AZ, 2), round(bz_ + 0.5 - AZ, 2), round(yb_ + 0.55, 2)])
                else:
                    K.light_pole(lx, lz, 5.5)
                n += 1
    # 가운데 돌 배수 줄 (인사동길, 추정)
    if AREA == 'insadong':
        for ln in lines:
            for s_ in np.arange(0, ln.length - 1.5, 1.5):
                p = ln.interpolate(s_); q = ln.interpolate(s_ + 1.5)
                if big.buffer(2).contains(p): continue
                yaw = math.atan2(q.y - p.y, q.x - p.x)
                box(STONE, (p.x + q.x) / 2, (p.y + q.y) / 2, 1.5, 0.45, H((p.x + q.x) / 2, (p.y + q.y) / 2) + 0.085, H((p.x + q.x) / 2, (p.y + q.y) / 2) + 0.095, 0x9c968c, yaw=yaw)
    # 홍대 걷고싶은거리: Overture 벤치 지점 (OSM 실측 위치)
    b = 0
    if AREA in ('hongdae', 'haeundae', 'seomyeon', 'dongseongno', 'jeonju-hanok'):
        for e in SRC['infra']:
            if e.get('class') != 'bench': continue
            la, lo = e['g']['c'] if isinstance(e['g']['c'][0], (int, float)) else e['g']['c'][0]
            bx_, bz_ = toX(lo), toZ(la)
            if not zone.buffer(120).contains(Point(bx_, bz_)) or allr.contains(Point(bx_, bz_)) or blds.contains(Point(bx_, bz_)): continue
            y = H(bx_, bz_) + 0.03; nr = min(lines, key=lambda l: l.distance(Point(bx_, bz_)))
            pr = nr.interpolate(nr.project(Point(bx_, bz_))); pr2 = nr.interpolate(nr.project(Point(bx_, bz_)) + 1)
            yaw = math.atan2(pr2.y - pr.y, pr2.x - pr.x)
            box(STONE, bx_, bz_, 1.8, 0.5, y, y + 0.44, 0x8a6a4c, yaw=yaw)
            box(STONE, bx_, bz_, 1.9, 0.6, y, y + 0.12, 0x5a5650, yaw=yaw)
            b += 1
    info.update(lights=n, benches=b)
    reclass = zone.difference(big)
else:
    # 여의도 한강공원 여의나루 입구: 공원 보행로(OSM footway, path) 흙색 → 포장 재분류 + 산책로 조명, 벤치 (간격 추정)
    rl = [LineString(r['pts']) for r in roads_all if r['c'] in set(LAY['reclass_from']) | {6} and len(r['pts']) > 1]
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
            elif LAY.get('tree_p') and not allr.buffer(1.5).contains(Point(bx, bz)) and K.rng.random() < LAY['tree_p']:
                tx_, tz_ = p.x - ox * 1.6, p.y - oz * 1.6   # 산책로 옆 나무 (경의선숲길 느티, 벚나무 줄, 위치 추정)
                if not allr.buffer(1.5).contains(Point(tx_, tz_)):
                    K.tree(tx_, tz_, H(tx_, tz_)); COLL.append([round(tx_ - 0.3 - AX, 2), round(tx_ + 0.3 - AX, 2), round(tz_ - 0.3 - AZ, 2), round(tz_ + 0.3 - AZ, 2), round(H(tx_, tz_) + 3, 2)])
    t = 0
    if LAY.get('tree_step'):
        # 숲길 밀도: 산책로 양쪽 나무 줄 + 잔디 안 성긴 숲 (간격 추정, 차도와 산책로 1.5 m 밖)
        keep = allr.buffer(1.5)
        pz_ = unary_union(park)
        bl_ = [Polygon(ring_of(e['g'])).buffer(0) for e in SRC['buildings'] if e['g']['t'] != 'multi' and len(ring_of(e['g'])) > 2]
        pz_ = pz_.difference(unary_union([b_ for b_ in bl_ if b_.intersects(pz_.buffer(5))]).buffer(1.5))

        def ltree(x, z, sc):
            # 가벼운 숲길 나무: 줄기와 거친 수관 덩어리 둘 (면 수 절약)
            y = H(x, z)
            cyl(STONE, x, z, 0.16 * sc, 0.1 * sc, y, y + 3.2 * sc, 0x5a4636, n=5, top=False)
            col = K.rng.choice([0x3f6a30, 0x4a7434, 0x55803a, 0x37602c])
            blob(STONE, x, y + 4.3 * sc, z, 2.2 * sc, 1.6 * sc, 2.2 * sc, col, jit=0.25, sub=0)
            blob(STONE, x + K.rng.uniform(-0.8, 0.8), y + 5.4 * sc, z + K.rng.uniform(-0.8, 0.8), 1.5 * sc, 1.1 * sc, 1.5 * sc, col, jit=0.25, sub=0)
        for ln in rl:
            if not zone.contains(ln.interpolate(0.5, normalized=True)): continue
            for s in np.arange(3, ln.length - 2, LAY['tree_step']):
                p = ln.interpolate(s); q = ln.interpolate(min(ln.length, s + 1.0))
                yaw = math.atan2(q.y - p.y, q.x - p.x)
                for sd in (-1, 1):
                    off = LAY['tree_off'] + K.rng.uniform(-0.6, 0.6)
                    tx_, tz_ = p.x - math.sin(yaw) * off * sd, p.y + math.cos(yaw) * off * sd
                    if keep.contains(Point(tx_, tz_)) or not pz_.contains(Point(tx_, tz_)): continue
                    ltree(tx_, tz_, K.rng.uniform(0.9, 1.3)); t += 1
        gx0, gz0, gx1, gz1 = pz_.bounds
        inner = pz_.buffer(-3)
        for gx in np.arange(gx0, gx1, LAY['grove_step']):
            for gz in np.arange(gz0, gz1, LAY['grove_step']):
                tx_, tz_ = gx + K.rng.uniform(-3, 3), gz + K.rng.uniform(-3, 3)
                if inner.contains(Point(tx_, tz_)) and not keep.buffer(2).contains(Point(tx_, tz_)):
                    ltree(tx_, tz_, K.rng.uniform(0.9, 1.4)); t += 1
    info.update(lights=n, benches=b, trees=t)
    reclass = zone

# ── 내보내기 ──
for ob in list(K.bpy.data.objects): K.bpy.data.objects.remove(ob)
pfx = AREA.replace('-', '') + 'street'
obs = [K.make_obj(pfx + '_stone', STONE, K.material('Street_Stone', None, 0.7)),
       K.make_obj(pfx + '_pave', K.PAVE, K.material('Street_Pave', K.texture(pfx + '_pave', 512, K.pave_px), 0.86), True) if K.PAVE.f else None,
       K.make_obj(pfx + '_glow', GLOW, K.material('Street_Glow_Emissive', None, 0.4, emissive=0xfff0d8))]
K.bpy.ops.object.select_all(action='DESELECT')
for ob in obs:
    if ob: ob.select_set(True)
K.bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_normals=True,
                            export_texcoords=bool(K.PAVE.f), export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
ex = sbox(AX - 1.0, AZ - 1.0, AX + 1.0, AZ + 1.0)   # 2 m 상자 (districts.js 면적 검사 > 1 m2)
pts_all = [Point(x, z) for acc in (STONE, GLOW, K.PAVE) for x, _, z in [(v[0] + AX, 0, v[2] + AZ) for v in acc.v[::7]]]
meta = {'anchor': {'x': AX, 'z': AZ, 'lat': round(O['lat'] - AZ / O['kz'], 7), 'lon': round(O['lon'] + AX / O['kx'], 7)}, 'demY': round(DEMY, 2),
        'faces': {'stone': len(STONE.f), 'glow': len(GLOW.f)}, 'coll': COLL,
        'excl': [[round(O['lat'] - z / O['kz'], 7), round(O['lon'] + x / O['kx'], 7)] for x, z in list(ex.exterior.coords)[:-1]],
        'r': round(max(math.hypot(p.x - AX, p.y - AZ) for p in pts_all)) + 5, **info}
if STREET_TREES: meta['streetTrees'] = STREET_TREES
if AREA == 'garosugil':   # 절차 가로수와 겹치지 않게 거리 중심선 따라 수목 제외 원 (landmark-tree-clear.json)
    meta['tree_clear'] = [[round(O['lat'] - q.y / O['kz'], 6), round(O['lon'] + q.x / O['kx'], 6), 16]
                          for ln in lines for q in [ln.interpolate(t_) for t_ in np.arange(0, ln.length + 1, 24.0)]]
save_street(meta, reclass)
print(AREA, meta['faces'], info, 'r', meta['r'], '->', OUT)
os._exit(0)
