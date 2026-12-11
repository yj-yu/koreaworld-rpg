"""궁궐 전용 에셋 준비: Overture/OSM 전각 footprint → Blender 입력 JSON + 히어로 메타.

입력: data/palaces/overture-palaces.json (fetch_overture_palaces.py), data/palaces/regions.json (궁역 경계),
      public/data/world-static.json (기존 히어로 배제 영역), public/chunks/height_*.bin (DEM, sample-dem.mjs)
출력: build/palaces/<id>.json (gen_palaces.py 입력), --meta 시 landmarks-meta.json, world-static.json 갱신

처리:
  1. 궁역 안 footprint 선택, 기존 히어로(광화문, 인정전, 돈화문, 창경궁, 종묘, 대한문 등) 배제 영역 안은 건너뜀 (고품질 유지)
  2. 주축 회전 후 격자 분해로 ㄱ, ㄷ, ㅁ자 행각 고리를 직사각형 띠로 쪼갬 (최소 외접 사각형이 마당을 덮는 문제 방지)
  3. 이름과 비례로 전각 종류(정전, 문, 정자, 누, 행각)와 지붕(팔작, 우진각, 맞배), 중층, 무량각, 백골집 판정
  4. 높이는 실측 자료가 없어 비례 추정 (estimated 플래그)
사용: python3 scripts/palaces/prepare_palaces.py [--meta]
"""
import json, math, os, subprocess, sys
from shapely.geometry import Polygon, Point, LineString, MultiPoint
from shapely import affinity
from shapely.ops import unary_union, nearest_points

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = json.load(open(os.path.join(ROOT, 'data/palaces/overture-palaces.json')))
# 서울 밖 문화유산 (kr- 접두, fetch_overture_korea.py): 같은 형식이라 건물, 담장 목록을 이어 붙인다
_KR = json.load(open(os.path.join(ROOT, 'data/palaces/overture-korea.json')))
SRC = {**SRC, 'buildings': SRC['buildings'] + _KR['buildings'], 'walls': SRC['walls'] + _KR['walls']}
REG = json.load(open(os.path.join(ROOT, 'data/palaces/regions.json')))
WS_PATH = os.path.join(ROOT, 'public/data/world-static.json')
LM_PATH = os.path.join(ROOT, 'public/data/landmarks-meta.json')
WS = json.load(open(WS_PATH))
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
toX = lambda lon: (lon - O['lon']) * O['kx']
toZ = lambda lat: (O['lat'] - lat) * O['kz']
OUT_DIR = os.path.join(ROOT, 'build/palaces')
os.makedirs(OUT_DIR, exist_ok=True)

PALACES = {
    'gyeongbokgung': ('경복궁 전각', '종로구'),
    'changdeokgung': ('창덕궁 전각', '종로구'),
    'huwon': ('창덕궁 후원', '종로구'),
    'changgyeonggung': ('창경궁 전각', '종로구'),
    'jongmyo': ('종묘 영녕전, 부속 건물', '종로구'),
    'deoksugung': ('덕수궁 전각', '중구'),
    'unhyeongung': ('운현궁', '종로구'),
    'sajikdan': ('사직단', '종로구'),
    'bongeunsa': ('봉은사', '강남구'),
    'jogyesa-gate': ('조계사 일주문', '종로구'),
    'ujeongchongguk': ('우정총국', '종로구'),
    'seonjeongneung': ('선정릉', '강남구'),
    'munmyo': ('성균관 문묘', '종로구'),
    'hwangudan': ('환구단', '중구'),
    'tapgol': ('탑골공원', '종로구'),
    'dongmyo': ('동관왕묘', '종로구'),
    'bugak-palgakjeong': ('북악 팔각정', '종로구'),
    'sayuksinmyo': ('사육신묘', '동작구'),
    'yeonsangunmyo': ('연산군묘', '도봉구'),
    'hwanghakjeong': ('황학정', '종로구'),
    'house-honggeonik': ('홍건익 가옥', '종로구'),
    'house-leejungu': ('가회동 이준구 가옥', '종로구'),
    'chilgung': ('칠궁', '종로구'),
    'gate-hyehwamun': ('혜화문', '성북구'),
    'gate-gwanghuimun': ('광희문', '중구'),
    'gate-changuimun': ('창의문', '종로구'),
    'gate-sukjeongmun': ('숙정문', '종로구'),
    'jeongneung': ('정릉', '성북구'),
    'uireung': ('의릉', '성북구'),
    'taereung': ('태릉', '노원구'),
    'gangneung': ('강릉', '노원구'),
    'heoninneung': ('헌릉, 인릉', '서초구'),
    'hongneung': ('홍릉 영휘원, 숭인원', '동대문구'),
    'temple-hwagyesa': ('화계사', '강북구'),
    'temple-doseonsa': ('도선사', '강북구'),
    'temple-bongwonsa': ('봉원사', '서대문구'),
    'temple-jingwansa': ('진관사', '은평구'),
    'temple-mitasa': ('미타사', '성동구'),
    'temple-cheongnyangsa': ('청량사', '동대문구'),
    'temple-samcheonsa': ('삼천사', '은평구'),
    'temple-jeonggaksa': ('정각사', '서초구'),
    'temple-cheongaesa': ('천개사', '서초구'),
    'temple-gwaneumsa-gwanak': ('관음사', '관악구'),
    'temple-mitasa-gangseo': ('미타사', '강서구'),
    'temple-yaksasa': ('약사사', '강서구'),
    'temple-bodeoksa': ('보덕사', '은평구'),
    'temple-yeoraesa': ('여래사', '성북구'),
    'temple-seollimsa': ('선림사', '은평구'),
    'temple-yeonhwasa': ('연화사', '은평구'),
    'temple-yaksusa': ('약수사', '은평구'),
    'temple-gwaneumsa-eunpyeong': ('관음사', '은평구'),
    'temple-bongeunsa-eunpyeong': ('봉은사', '은평구'),
    'temple-naewonsa': ('내원사', '성북구'),
    'temple-yeongchwisa': ('영취사', '성북구'),
    'temple-baekhwasa': ('백화사', '은평구'),
    'temple-wontongsa': ('원통사', '도봉구'),
    'temple-seungnaksa': ('승락사', '도봉구'),
    'temple-hangnimsa': ('학림사', '노원구'),
    'temple-songamsa': ('송암사', '노원구'),
    'temple-doseonsa-nowon': ('도선사', '노원구'),
    # 서울 밖 (gu 자리에 시군구, 런타임 전국 청크는 korea-stream이 히어로 배제 구역 건물을 뺀다)
    'kr-bulguksa': ('경주 불국사', '경북 경주시'),
    'kr-hwaseong-haenggung': ('수원 화성행궁', '경기 수원시'),
    'kr-gyeonggijeon': ('전주 경기전', '전북 전주시'),
    'kr-beomeosa': ('부산 범어사', '부산 금정구'),
    'kr-dosanseowon': ('안동 도산서원', '경북 안동시'),
    'kr-gate-janganmun': ('수원 화성 장안문', '경기 수원시'),
    'kr-gate-paldalmun': ('수원 화성 팔달문', '경기 수원시'),
    'kr-gate-hwaseomun': ('수원 화성 화서문', '경기 수원시'),
    'kr-gate-changnyongmun': ('수원 화성 창룡문', '경기 수원시'),
    'kr-jangdae-seo': ('수원 화성 서장대', '경기 수원시'),
    'kr-jangdae-dong': ('수원 화성 동장대', '경기 수원시'),
}
# 한옥마을 구역 (kr_regions.py HANOK, kr-hanok-<마을>-<n>): 매크로 건물만 백골집 한옥 부속채로 (Overture 전각, 담장 안 씀)
HANOK_VILLAGE = {'kr-hanok-jeonju': ('전주 한옥마을', '전북 전주시'), 'kr-hanok-gyochon': ('경주 교촌마을', '경북 경주시'),
                 'kr-hanok-hwangnam': ('경주 황남동 한옥지구', '경북 경주시'), 'kr-hanok-hahoe': ('안동 하회마을', '경북 안동시'),
                 'hanok-bukchon': ('북촌 한옥마을', '서울 종로구')}
# 마을별 한옥 전환 높이 상한: 하회마을은 다층 현대 건물이 없는 보존 마을이라 매크로 기본 높이(10.5 m 등 추정치)도 모두 한옥으로
VILLAGE_MAXH = {'kr-hanok-hahoe': 99.0, 'hanok-bukchon': 5.5}  # 북촌: 서울 건물 자료 높이로 단층만
for _k in REG:
    _v = next((v for p, v in HANOK_VILLAGE.items() if _k.startswith(p + '-')), None)
    if _v: PALACES[_k] = (f'{_v[0]} {_k.rsplit("-", 1)[1]}구역', _v[1])
SITES = json.load(open(os.path.join(ROOT, 'data/palaces/sites.json')))
MODERN_CLS = ('school', 'university', 'apartments', 'commercial', 'office', 'hotel', 'retail', 'kindergarten', 'hospital', 'parking')
MODERN = ('양관', '박물관', '미술관', '석조전', '돈덕전', '정관헌', '대온실', '화장실', '매표', '관리소', '안내', '경찰', '카페', '유림회관', '진사식당', '영빈관', '원각사비', '지킴터')
# 이름별 특수 규칙 (문화재청 공개 설명 기준, 치수는 비례 추정)
DOUBLE = {'장안문', '팔달문', '서장대', '환구단', '북악 팔각정', '근정전', '근정문', '흥례문', '경회루', '향원정', '주합루', '석어당', '존덕정', '승화루', '취규정'}
NO_RIDGE = {'강녕전', '교태전', '대조전', '통명전', '경춘전', '환경전', '함원전'}
PLAIN = {'장안당', '곤녕합', '복수당', '정화당', '녹금당', '옥호루', '추수부용루', '연경당', '선향재', '농수정', '낙선재', '석복헌',
         '수강재', '취운정', '한정당', '석어당', '영춘헌', '집복헌', '관물헌', '의두합', '기오헌', '운경거'}
BLUE_ROOF = {'선정전'}
WOLDAE = {'근정전': 2, '중화전': 2, '사정전': 1, '강녕전': 1, '교태전': 1, '자경전': 1, '문정전': 1, '선정전': 1, '희정당': 1,
          '대조전': 1, '통명전': 1, '영녕전': 1, '수정전': 1, '함화당': 0, '대성전': 1, '명륜당': 1}
RAISED = {'경회루': 3.6}  # 돌기둥 위 마루 (m)
HEX = {'향원정': 6, '육각정': 6, '존덕정': 6, '취규정': 4, '환구단': 8, '탑골공원 팔각정': 8, '북악 팔각정': 8}
# 한양도성 문루 석축 높이 (m, 성곽 높이 5 m에 맞춘 추정)
FORT = {'혜화문': 5.0, '광희문': 4.8, '창의문': 5.0, '숙정문': 4.6,
        # 수원 화성 (성벽 4~6 m, 홍예 석축 높이는 비례 추정)
        '장안문': 5.6, '팔달문': 5.6, '화서문': 4.8, '창룡문': 4.8}
UJINGAK_GATES = {'근정문', '흥례문', '광명문', '중화문', '인정문', '홍화문', '건춘문', '영추문', '신무문', '돈화문'}


def dem(points):
    r = subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps(points),
                       capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def hero_exclusions():
    out = []
    for l in WS['heroLandmarks']:
        x, z = toX(l['lon']), toZ(l['lat'])
        if isinstance(l.get('exclusionPoly'), list):
            p = Polygon([(toX(lo), toZ(la)) for la, lo in l['exclusionPoly']])
        elif isinstance(l.get('exclusionOutline'), list):
            k = l.get('exclusionScale', 1)
            p = Polygon([(x + dx * k, z + dz * k) for dx, dz in l['exclusionOutline']])
        else:
            p = Point(x, z).buffer(l.get('exclusionRadius', 52), 24)
        out.append((l['id'], p.buffer(l.get('exclusionMargin', 0) or 0)))
    return out


def principal_angle(poly):
    r = poly.minimum_rotated_rectangle
    c = list(r.exterior.coords)
    e = [(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]) for i in range(2)]
    e.sort(key=lambda v: -math.hypot(*v))
    return math.atan2(e[0][1], e[0][0])


def cluster(vals, tol=0.7):
    vals = sorted(vals)
    out = [vals[0]]
    for v in vals[1:]:
        if v - out[-1] > tol: out.append(v)
        else: out[-1] = (out[-1] + v) / 2
    return out


def decompose(poly):
    """다각형을 주축 프레임의 직사각형 목록 [(cx, cz, w, d, ang)]로 분해 (w: 주축 방향 길이)."""
    ang = principal_angle(poly)
    c = poly.centroid
    rp = affinity.rotate(poly, -ang, origin=c, use_radians=True)
    mrr_ratio = poly.area / poly.minimum_rotated_rectangle.area
    if mrr_ratio > 0.86:
        x0, z0, x1, z1 = rp.bounds
        lx, lz = (x0 + x1) / 2 - c.x, (z0 + z1) / 2 - c.y
        wx = c.x + lx * math.cos(ang) - lz * math.sin(ang)
        wz = c.y + lx * math.sin(ang) + lz * math.cos(ang)
        return [(wx, wz, x1 - x0, z1 - z0, ang, lx, lz)], ang, c, mrr_ratio
    allc = list(rp.exterior.coords) + [q for h in rp.interiors for q in h.coords]
    xs = cluster([p[0] for p in allc])
    zs = cluster([p[1] for p in allc])
    nx, nz = len(xs) - 1, len(zs) - 1
    inside = [[rp.contains(Point((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) for i in range(nx)] for j in range(nz)]
    used = [[False] * nx for _ in range(nz)]
    rects = []
    # 가장 긴 띠부터: 행, 열 방향으로 최대 직사각형을 탐욕적으로 뽑는다
    while True:
        best = None
        for j in range(nz):
            for i in range(nx):
                if not inside[j][i] or used[j][i]: continue
                # 가로 확장
                i2 = i
                while i2 + 1 < nx and inside[j][i2 + 1] and not used[j][i2 + 1]: i2 += 1
                j2 = j
                while j2 + 1 < nz and all(inside[j2 + 1][k] and not used[j2 + 1][k] for k in range(i, i2 + 1)): j2 += 1
                a = (xs[i2 + 1] - xs[i]) * (zs[j2 + 1] - zs[j])
                # 세로 확장 우선 후보
                j3 = j
                while j3 + 1 < nz and inside[j3 + 1][i] and not used[j3 + 1][i]: j3 += 1
                i3 = i
                while i3 + 1 < nx and all(inside[k][i3 + 1] and not used[k][i3 + 1] for k in range(j, j3 + 1)): i3 += 1
                b = (xs[i3 + 1] - xs[i]) * (zs[j3 + 1] - zs[j])
                for (ii, jj, area) in ((i2, j2, a), (i3, j3, b)):
                    if best is None or area > best[0]: best = (area, i, j, ii, jj)
        if best is None: break
        _, i, j, i2, j2 = best
        for jj in range(j, j2 + 1):
            for ii in range(i, i2 + 1): used[jj][ii] = True
        x0, x1, z0, z1 = xs[i], xs[i2 + 1], zs[j], zs[j2 + 1]
        if min(x1 - x0, z1 - z0) < 2.2 or (x1 - x0) * (z1 - z0) < 10: continue
        lx, lz = (x0 + x1) / 2 - c.x, (z0 + z1) / 2 - c.y
        # 회전 프레임 → 월드
        wx = c.x + lx * math.cos(ang) - lz * math.sin(ang)
        wz = c.y + lx * math.sin(ang) + lz * math.cos(ang)
        rects.append((wx, wz, x1 - x0, z1 - z0, ang, lx, lz))
    return rects, ang, c, mrr_ratio


def kind_of(name, w, d, n_rects):
    n = name or ''
    short, long_ = min(w, d), max(w, d)
    if '행각' in n or (n_rects > 1 and short < 7.5) or (short < 6.2 and long_ > 3.2 * short and not n.endswith('문')):
        return 'corridor'
    if n.endswith('문') or n.endswith('門'):
        return 'gate'
    if n.endswith('정') and not n.endswith('전정') or n.endswith('루') or n.endswith('대') and short < 8:
        return 'pavilion'
    if not n and short < 5.5 and long_ < 9:
        return 'annex'
    return 'hall'


def rect_world_pts(r):
    wx, wz, w, d, ang = r[:5]
    ca, sa = math.cos(ang), math.sin(ang)
    return [(wx + sx * w / 2 * ca - sz * d / 2 * sa, wz + sx * w / 2 * sa + sz * d / 2 * ca) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


CACHE_PATH = os.path.join(ROOT, 'data/palaces/chunk-cache.json')
CACHE = json.load(open(CACHE_PATH)) if os.path.exists(CACHE_PATH) else {}


def chunk_buildings(pid, reg):
    """궁역에 걸리는 청크 건물. 궁역 정리(audit-conflicts --fix)가 청크에서 지운 뒤에도 같은 결과가 나오게
    처음 읽은 목록을 data/palaces/chunk-cache.json에 고정한다 (없으면 그 GLB가 처음 들어오기 전 커밋 청크에서 읽음)."""
    if pid in CACHE: return CACHE[pid]
    x0, z0, x1, z1 = reg.bounds
    if pid.startswith('kr-'):  # 서울 밖: 전국 매크로 건물 (public/korea/m_*.bin)
        cb = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/dump-korea-buildings.mjs'), str(x0 - 200), str(z0 - 200), str(x1 + 200), str(z1 + 200)],
                                       capture_output=True, text=True, check=True).stdout)
        near = reg.buffer(1)
        CACHE[pid] = [c for c in cb if Polygon([(c['pts'][i], c['pts'][i + 1]) for i in range(0, len(c['pts']), 2)]).buffer(0).intersects(near)]
        json.dump(dict(sorted(CACHE.items())), open(CACHE_PATH, 'w'), ensure_ascii=False, separators=(',', ':'))
        return CACHE[pid]
    ref = subprocess.run(['git', 'log', '--format=%h', '--diff-filter=A', '--', f'public/models/heroes/palace-{pid}.glb'], cwd=ROOT, capture_output=True, text=True).stdout.split()
    env = dict(os.environ, CHUNK_REF=ref[-1] + '^') if ref and not os.environ.get('CHUNK_CACHE_NOREF') else os.environ
    cb = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/dump-chunk-buildings.mjs'), str(x0 - 200), str(z0 - 200), str(x1 + 200), str(z1 + 200)],
                                   capture_output=True, text=True, check=True, env=env).stdout)
    near = reg.buffer(1)
    cb = [c for c in cb if Polygon([(c['pts'][i], c['pts'][i + 1]) for i in range(0, len(c['pts']), 2)]).buffer(0).intersects(near)]
    CACHE[pid] = cb
    json.dump(dict(sorted(CACHE.items())), open(CACHE_PATH, 'w'), ensure_ascii=False, separators=(',', ':'))
    return cb


def build(pid, heroes, report):
    reg = Polygon([(toX(lo), toZ(la)) for la, lo in REG[pid]])
    cx, cz = reg.centroid.x, reg.centroid.y
    blds = []
    skipped = {'hero': [], 'modern': []}
    modern_polys = []
    village = pid.startswith(('kr-hanok-', 'hanok-'))
    for b in ([] if village else SRC['buildings']):
        poly = Polygon([(toX(lo), toZ(la)) for la, lo in b['ring']], [[(toX(lo), toZ(la)) for la, lo in h] for h in b.get('holes', [])]).buffer(0)
        if poly.is_empty or poly.area < 6: continue
        if not reg.contains(poly.centroid): continue
        name = b['name'] or ''
        hit = next((hid for hid, hp in heroes if hp.contains(poly.centroid) or hp.intersection(poly).area > 0.4 * poly.area), None)
        if hit:
            skipped['hero'].append((name, hit)); continue
        if any(m in name for m in MODERN) or b.get('cls') in MODERN_CLS or (b.get('h') or 0) > 12 or (SITES.get(pid, {}).get('namedOnly') and not name):
            skipped['modern'].append(name); modern_polys.append(poly); continue
        blds.append((b, poly))
    out = []
    samples = []
    others = unary_union([pl for _, pl in blds])
    for b, poly in blds:
        name = b['name'] or ''
        rects, ang, c, ratio = decompose(poly)
        if not rects: continue
        bigw = max(max(r[2], r[3]) for r in rects)
        mr = poly.minimum_rotated_rectangle
        mc = list(mr.exterior.coords)
        e1, e2 = math.dist(mc[0], mc[1]), math.dist(mc[1], mc[2])
        k = kind_of(name, e1, e2, len(rects)) if (len(rects) == 1 or name) else 'corridor'
        if name in HEX: k = 'hex'
        if name in RAISED: k = 'raised'
        if len(rects) > 1 and name.endswith('문') and len(rects) <= 3: k = 'gate'
        rec = {'name': name, 'kind': k, 'osm': b['id'], 'area': round(poly.area, 1), 'ratio': round(ratio, 2),
               'double': name in DOUBLE, 'noRidge': name in NO_RIDGE, 'plain': name in PLAIN, 'blue': name in BLUE_ROOF,
               'woldae': WOLDAE.get(name, 0), 'raise': RAISED.get(name, 0), 'hex': HEX.get(name, 0),
               'ujingak': name in UJINGAK_GATES, 'rects': [], 'poly': [[round(x - cx, 2), round(z - cz, 2)] for x, z in poly.exterior.coords][:-1]}
        for r in rects:
            wx, wz, w, d, a = r[:5]
            # 긴 변을 w로
            if d > w: w, d, a = d, w, a + math.pi / 2
            # 정면: 앞쪽 6~14 m가 비어 있는 쪽 (마당), 같으면 남향 (z+)
            vx, vz = -math.sin(a), math.cos(a)
            score = []
            for sg in (1, -1):
                hits = 0
                for dist in (d / 2 + 4, d / 2 + 8, d / 2 + 13):
                    for off in (-w / 4, 0, w / 4):
                        px = wx + sg * vx * dist + off * math.cos(a); pz = wz + sg * vz * dist + off * math.sin(a)
                        if others.contains(Point(px, pz)) or not reg.contains(Point(px, pz)): hits += 1
                score.append(hits - (0.5 if sg * vz > 0.3 else 0))
            front = 1 if score[0] <= score[1] else -1
            rec['rects'].append({'x': round(wx - cx, 2), 'z': round(wz - cz, 2), 'w': round(w, 2), 'd': round(d, 2), 'a': round(a, 5), 'f': front})
            for px, pz in rect_world_pts((wx, wz, w, d, a)) + [(wx, wz)]:
                samples.append((len(out), px, pz))
        if name in FORT and pid.startswith(('gate-', 'kr-gate-')):
            # 도성 문루: 성곽 방향으로 석축 위 문루 하나 (gate_regions.py와 같은 프레임)
            import gate_regions as GR
            gx, gz, a, w, d, _ = GR.gate_frame(name)
            rec.update(kind='gate', fort=FORT[name], double=name in DOUBLE,
                       rects=[{'x': round(gx - cx, 2), 'z': round(gz - cz, 2), 'w': round(w, 2), 'd': round(d, 2), 'a': round(a, 5), 'f': 1}])
            for px, pz in rect_world_pts((gx, gz, w + 9, d + 3.4, a)):
                samples.append((len(out), px, pz))
        out.append(rec)
    # 청크 건물 대조: 궁역에 걸리는 청크 건물 중 OSM 전각과 안 겹치는 것
    #  - 대부분 궁역 안: 부속 건물로 다시 만든다 (높이 9 m 이하 한옥 부속채, 그보다 높으면 현대식 상자)
    #  - 대부분 궁역 밖(담장 걸침): 배제 다각형에서 빼서 청크 건물 그대로 둔다
    mine = unary_union([Polygon([(x + cx, z + cz) for x, z in r['poly']]).buffer(0) for r in out])
    x0, z0, x1, z1 = reg.bounds
    cb = chunk_buildings(pid, reg)
    keep_out = []
    extra = 0
    modern_u = unary_union(modern_polys) if modern_polys else Polygon()
    for c in cb:
        P = Polygon([(c['pts'][i], c['pts'][i + 1]) for i in range(0, len(c['pts']), 2)]).buffer(0)
        if P.is_empty or not P.intersects(reg): continue
        if any(hp.contains(P.centroid) for _, hp in heroes): continue
        if P.intersection(mine).area > 0.3 * P.area: continue
        if 'chunk:' + c['c'] + ':' + str(c['i']) in SITES.get(pid, {}).get('skipChunk', []): continue  # 제단처럼 시설로 따로 만드는 것
        inside = P.intersection(reg).area / P.area
        # 담장 걸침, 현대 건물(박물관, 관리소 등 OSM 이름 또는 9.5 m 넘는 높이)은 청크 건물 그대로
        if inside < 0.5 or c['h'] > next((h for p, h in VILLAGE_MAXH.items() if pid.startswith(p + '-')), 9.5) or SITES.get(pid, {}).get('namedOnly') or P.intersection(modern_u).area > 0.3 * P.area:
            keep_out.append(P.buffer(1.0)); continue
        rects, ang, cc, ratio = decompose(P)
        if not rects: continue
        rec = {'name': '', 'kind': 'annex', 'osm': 'chunk:' + c['c'] + ':' + str(c['i']), 'area': round(P.area, 1), 'ratio': round(ratio, 2),
               'double': False, 'noRidge': False, 'plain': False, 'blue': False, 'woldae': 0, 'raise': 0, 'hex': 0, 'ujingak': False, 'h': c['h'],
               'rects': [], 'poly': [[round(x - cx, 2), round(z - cz, 2)] for x, z in P.exterior.coords][:-1]}
        for r in rects:
            wx, wz, w, d, a = r[:5]
            if d > w: w, d, a = d, w, a + math.pi / 2
            rec['rects'].append({'x': round(wx - cx, 2), 'z': round(wz - cz, 2), 'w': round(w, 2), 'd': round(d, 2), 'a': round(a, 5), 'f': 1})
            for px, pz in rect_world_pts((wx, wz, w, d, a)) + [(wx, wz)]:
                samples.append((len(out), px, pz))
        out.append(rec)
        extra += 1
    if pid.startswith('kr-'):  # 서울 밖은 런타임 OSM(MVT) 건물도 배제되므로 현대 건물(박물관 등)을 배제 구역에서 뺀다
        keep_out += [p.buffer(1.0) for p in modern_polys]
    excl = reg.difference(unary_union(keep_out)) if keep_out else reg
    if excl.geom_type != 'Polygon': excl = max(excl.geoms, key=lambda g: g.area)
    excl = excl.simplify(0.8)
    # 히어로 배제는 고리 하나만 받으므로 구멍(남길 청크 건물)은 가장 가까운 바깥 경계로 0.3 m 틈을 내 열어 준다
    while excl.interiors:
        hole = Polygon(excl.interiors[0])
        p1, p2 = nearest_points(hole.exterior, excl.exterior)
        d = (p2.x - p1.x, p2.y - p1.y); L = math.hypot(*d) or 1
        cut = LineString([(p1.x - d[0] / L * 0.5, p1.y - d[1] / L * 0.5), (p2.x + d[0] / L * 0.5, p2.y + d[1] / L * 0.5)]).buffer(0.15, cap_style=2)
        e2 = excl.difference(cut)
        excl = max(e2.geoms, key=lambda g: g.area) if e2.geom_type != 'Polygon' else e2
    # 담장 (궁장 city_wall, 내부 담 wall): 궁역 버퍼 안, 히어로 배제 밖 구간만
    walls = []
    regb = reg.buffer(10)
    hero_union = unary_union([hp for _, hp in heroes])
    for wl in ([] if SITES.get(pid, {}).get('noWalls') or village else SRC['walls']):
        line = LineString([(toX(lo), toZ(la)) for la, lo in wl['line']])
        g = line.intersection(regb).difference(hero_union.buffer(1.5))
        for seg in (g.geoms if hasattr(g, 'geoms') else [g]):
            if seg.is_empty or seg.geom_type != 'LineString' or seg.length < 4: continue
            pts = [seg.interpolate(t * seg.length / max(1, math.ceil(seg.length / 8))) for t in range(math.ceil(seg.length / 8) + 1)]
            walls.append({'cls': wl['cls'], 'pts': [[p.x, p.y] for p in pts]})
    # DEM
    hs = dem([[x, z] for _, x, z in samples] + [[cx, cz]] + [[x, z] for w in walls for x, z in w['pts']])
    y0 = hs[len(samples)]
    gmin = {}
    gmax = {}
    for (i, _, _), h in zip(samples, hs):
        if h is None: continue
        gmin[i] = min(gmin.get(i, 1e9), h)
        gmax[i] = max(gmax.get(i, -1e9), h)
    for i, rec in enumerate(out):
        rec['g0'] = round(gmin.get(i, y0) - y0, 2)
        rec['g1'] = round(gmax.get(i, y0) - y0, 2)
        if village and rec['g1'] - rec['g0'] > 2.5:  # 마을 집: 강가, 절벽 DEM 표본 하나로 생기는 높은 기단을 2.5 m로 자른다
            rec['g0'] = round(rec['g1'] - 2.5, 2)
    k = len(samples) + 1
    for w in walls:
        for p in w['pts']:
            h = hs[k]; k += 1
            p[0] = round(p[0] - cx, 2); p[1] = round(p[1] - cz, 2); p.append(round((h if h is not None else y0) - y0, 2))
    site = SITES.get(pid, {})
    feats = []
    for f in site.get('features', []):
        fx, fz = toX(f['lon']), toZ(f['lat'])
        feats.append({**{k: v for k, v in f.items() if k not in ('lat', 'lon')}, 'x': round(fx - cx, 2), 'z': round(fz - cz, 2)})
    if feats:
        fh = dem([[f['x'] + cx, f['z'] + cz] for f in feats])
        for f, h in zip(feats, fh): f['g'] = round((h if h is not None else y0) - y0, 2)
    if village:  # 배제 다각형이 쪼개져 큰 조각만 남으면 그 밖 집은 원래 건물이 남으므로 한옥을 만들지 않는다 (겹침 방지)
        EX = excl.buffer(0)
        out = [r for r in out if EX.contains(Polygon([(x + cx, z + cz) for x, z in r['poly']]).buffer(0).centroid)]
    if site.get('plain') or village:
        for r in out: r['plain'] = True
    lat = O['lat'] - cz / O['kz']
    lon = O['lon'] + cx / O['kx']
    report[pid] = {'n': len(out), 'extra': extra, 'keepOut': len(keep_out), 'walls': len(walls), 'skipHero': skipped['hero'], 'skipModern': skipped['modern'],
                   'kinds': {kk: sum(1 for r in out if r['kind'] == kk) for kk in {r['kind'] for r in out}}}
    data = {'id': pid, 'lat': round(lat, 6), 'lon': round(lon, 6), 'demY': round(y0, 2), 'buildings': out, 'walls': walls,
            'features': feats, 'wallH': site.get('wallH'),
            'region': [[round(x - cx, 2), round(z - cz, 2)] for x, z in reg.exterior.coords][:-1],
            'excl': [[round(x - cx, 2), round(z - cz, 2)] for x, z in excl.exterior.coords][:-1]}
    json.dump(data, open(os.path.join(OUT_DIR, pid + '.json'), 'w'), ensure_ascii=False)
    return data


if __name__ == '__main__':
    heroes = [(i, p) for i, p in hero_exclusions() if not i.startswith('palace-')]
    report = {}
    only = [a for a in sys.argv[1:] if not a.startswith('--')]
    for pid in PALACES:
        if only and pid not in only: continue
        build(pid, heroes, report)
    for pid, r in report.items():
        print(pid, r['n'], 'extra', r['extra'], 'keepOut', r['keepOut'], 'walls', r['walls'], r['kinds'])
        print('   skip hero:', sorted({f'{n}@{h}' for n, h in r['skipHero']})[:30])
        print('   skip modern:', r['skipModern'])
