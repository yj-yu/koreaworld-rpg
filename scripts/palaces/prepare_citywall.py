"""한양도성 성곽 구간 준비: data/palaces/hanyang-wall.json (Overture city_wall 선) → build/citywall/<id>.json.

처리:
  1. 궁역(궁궐 담장으로 이미 생성)과 기존 히어로(숭례문, 흥인지문 등 성곽 날개 포함) 근처 구간 제외
  2. 같은 성벽을 두 번 그린 선(약 3 km) 제거: 긴 선부터 받고, 이미 받은 선 4 m 안 부분은 버림
  3. 성곽 위 문 점(암문 등)에서 3.6 m 끊어 통로를 비움
  4. 600 m 안팎 구간으로 나눠 구간마다 히어로 1개 (근거리 지연 로드, 배제 다각형 = 성벽 폭 버퍼)
  5. 바깥쪽 판정: 도성 중심(종로 일대)에서 먼 쪽이 바깥 (여장 위치). 높이 5 m, 폭 2.4 m는 추정
사용: python3 scripts/palaces/prepare_citywall.py
"""
import json, math, os, subprocess, sys
from shapely.geometry import LineString, Point, Polygon, MultiLineString
from shapely.ops import unary_union, linemerge, substring

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.dirname(__file__))
from walls import W  # WALL=hwaseong: 수원 화성 (서울 밖, 전국 매크로 도로)
SRC = json.load(open(os.path.join(ROOT, W['src'])))
REG = json.load(open(os.path.join(ROOT, 'data/palaces/regions.json')))
WS = json.load(open(os.path.join(ROOT, 'public/data/world-static.json')))
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
toX = lambda lon: (lon - O['lon']) * O['kx']
toZ = lambda lat: (O['lat'] - lat) * O['kz']
OUT_DIR = os.path.join(ROOT, W['build'])
PREFIX = W['prefix']
CENTER = (toX(W['center'][1]), toZ(W['center'][0]))  # 도성 안쪽 기준점 (한양: 종로3가 북쪽)
TILE = 600.0


def dem(points):
    r = subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps(points),
                       capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def hero_polys():
    out = []
    for l in WS['heroLandmarks']:
        if l['id'].startswith(PREFIX) or 'wall-' in l['id']: continue  # 성곽 구간끼리는 서로 막지 않는다
        if l['id'].startswith('palace-'): continue  # 궁역은 REG로 따로 뺀다 (궁역 배제 다각형은 담장 밖이 잘림)
        x, z = toX(l['lon']), toZ(l['lat'])
        if isinstance(l.get('exclusionPoly'), list):
            p = Polygon([(toX(lo), toZ(la)) for la, lo in l['exclusionPoly']])
        elif isinstance(l.get('exclusionOutline'), list):
            k = l.get('exclusionScale', 1)
            p = Polygon([(x + dx * k, z + dz * k) for dx, dz in l['exclusionOutline']])
        else:
            p = Point(x, z).buffer(l.get('exclusionRadius', 52), 24)
        out.append(p.buffer(0))
    return unary_union(out)


def main():
    # 닫힌 고리(동관왕묘 담 등 city_wall로 잘못 표시된 담, 열린 동묘 담 335 m는 dongmyo 궁역 경계로 빠짐)와 도성 안쪽 1.2 km 이내 조각(궁궐 주변 담)은 제외
    lines = [LineString([(toX(lo), toZ(la)) for la, lo in l['line']]) for l in SRC['lines'] if len(l['line']) >= 2 and l['line'][0] != l['line'][-1]]
    lines = [g for g in lines if Point(CENTER).distance(g.centroid) > W['innerSkip']]
    block = unary_union([Polygon([(toX(lo), toZ(la)) for la, lo in v]).buffer(0.3 if k.startswith(('gate-', 'kr-gate-', 'kr-jangdae-')) else 12) for k, v in REG.items()] + [hero_polys().buffer(2)])
    gates = unary_union([Point(toX(lo), toZ(la)).buffer(1.8) for la, lo in SRC['gates']]) if SRC['gates'] else Polygon()
    # 차도(c 6 이하)가 성곽선을 가로지르는 곳은 차도 폭 + 3 m를 비운다 (성벽 충돌이 길을 막지 않게, 실제로도 도로가 성벽을 끊은 자리)
    U = unary_union(lines)
    x0, z0, x1, z1 = U.bounds
    roads = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/' + ('dump-korea-roads.mjs' if W['kr'] else 'dump-chunk-roads.mjs')), str(x0 - 20), str(z0 - 20), str(x1 + 20), str(z1 + 20)],
                                      capture_output=True, text=True, check=True).stdout)
    cuts = []
    for r in roads:
        if r['c'] > 6 or len(r['pts']) < 4: continue
        rl = LineString([(r['pts'][i], r['pts'][i + 1]) for i in range(0, len(r['pts']), 2)])
        if rl.intersects(U):
            if W['kr']:  # 전국 도로는 성곽을 따라 나란히 놓인 곳이 많다: 가로지르는 교차점 둘레만 비운다
                xs = rl.intersection(U)
                pts = [g for g in getattr(xs, 'geoms', [xs]) if g.geom_type == 'Point']
                if pts: cuts.append(unary_union([q.buffer(r['w'] / 2 + 1.5) for q in pts]))
            else:
                cuts.append(rl.buffer(r['w'] / 2 + 1.5))
    gates = gates.union(unary_union(cuts)) if cuts else gates
    acc, keep = Polygon(), []
    for l in sorted(lines, key=lambda g: -g.length):
        piece = l.difference(acc).difference(block).difference(gates)
        acc = acc.union(l.buffer(4.0))
        for g in getattr(piece, 'geoms', [piece]):
            if g.geom_type == 'LineString' and g.length >= 12: keep.append(g)
    merged = linemerge(MultiLineString(keep)) if len(keep) > 1 else (keep[0] if keep else None)
    parts = list(getattr(merged, 'geoms', [merged])) if merged else []
    tiles = []
    for g in parts:
        n = max(1, round(g.length / TILE))
        for k in range(n):
            s = substring(g, g.length * k / n, g.length * (k + 1) / n)
            if s.length >= 12: tiles.append(s)
    # 서에서 동, 북에서 남 순서로 안정된 번호
    tiles.sort(key=lambda s: (round(s.centroid.x / 400), s.centroid.y))
    os.makedirs(OUT_DIR, exist_ok=True)
    for f in os.listdir(OUT_DIR): os.remove(os.path.join(OUT_DIR, f))
    allp = []
    for i, s in enumerate(tiles):
        L = s.length
        m = max(1, math.ceil(L / 5.0))
        pts = [s.interpolate(L * j / m) for j in range(m + 1)]
        allp.append((i, pts))
    flat = [[p.x, p.y] for _, pts in allp for p in pts]
    cent = [[s.centroid.x, s.centroid.y] for s in tiles]
    hs = dem(flat + cent)
    k = 0
    total = 0
    for (i, pts), s in zip(allp, tiles):
        L = s.length
        cx, cz = s.centroid.x, s.centroid.y
        y0 = hs[len(flat) + i]
        y0 = y0 if y0 is not None else 0
        P = []
        for p in pts:
            h = hs[k]; k += 1
            P.append([round(p.x - cx, 2), round(p.y - cz, 2), round((h if h is not None else y0) - y0, 2)])
        # 바깥쪽: 선 왼쪽 법선 (-dz, dx)이 중심에서 멀어지면 +1
        a, b = pts[0], pts[-1]
        mid = s.interpolate(0.5, normalized=True)
        dx, dz = b.x - a.x, b.y - a.y
        nl = (-dz, dx)
        away = (mid.x - CENTER[0], mid.y - CENTER[1])
        side = 1 if nl[0] * away[0] + nl[1] * away[1] > 0 else -1
        excl = s.buffer(2.2, cap_style=2, join_style=2).simplify(0.5)
        if excl.geom_type != 'Polygon': excl = max(excl.geoms, key=lambda g: g.area)
        lat, lon = O['lat'] - cz / O['kz'], O['lon'] + cx / O['kx']
        data = {'id': f'{PREFIX}{i + 1}', 'lat': round(lat, 6), 'lon': round(lon, 6), 'demY': round(y0, 2), 'out': side, 'pts': P,
                'excl': [[round(O['lat'] - z / O['kz'], 7), round(O['lon'] + x / O['kx'], 7)] for x, z in excl.exterior.coords][:-1],
                'r': round(max(math.hypot(x, z) for x, z, _ in P) + 4, 1), 'len': round(L, 1)}
        json.dump(data, open(os.path.join(OUT_DIR, data['id'] + '.json'), 'w'), ensure_ascii=False)
        total += L
    print('tiles', len(tiles), 'length', round(total), 'm (raw', round(sum(l.length for l in lines)), 'm)')


if __name__ == '__main__':
    main()
