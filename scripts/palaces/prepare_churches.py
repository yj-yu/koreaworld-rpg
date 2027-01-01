"""근대 성당 히어로 준비: data/palaces/overture-churches.json (Overture footprint, ODbL) → build/churches/<id>.json.

footprint를 직사각형으로 나누고(prepare_palaces.decompose), 정면(종탑 쪽)은 가까운 차도 쪽 짧은 변으로 잡는다.
높이, 종탑, 첨탑 치수는 사진 비례로 잡은 추정값 (approxDims).
사용: python3 scripts/palaces/prepare_churches.py
"""
import json, math, os, subprocess, sys
from shapely.geometry import Polygon, LineString, Point
sys.path.insert(0, os.path.dirname(__file__))
from prepare_palaces import decompose, dem, toX, toZ, O, rect_world_pts  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'build', 'churches')
SRC = json.load(open(os.path.join(ROOT, 'data/palaces/overture-churches.json')))['buildings'] + \
    json.load(open(os.path.join(ROOT, 'data/palaces/overture-korea.json')))['buildings']  # 서울 밖 (church-kr-)
# id: (Overture 이름, 표시 이름, 양식, 처마 높이 m, 종탑 높이 m (0 = 없음), 첨탑 높이 m)
CHURCHES = {
    'church-yakhyeon': ('중림동 약현성당 본당', '중림동 약현성당', 'gothic', 8.5, 17.0, 9.0),
    'church-anglican': ('서울성공회교회당', '대한성공회 서울주교좌성당', 'romanesque', 10.5, 0.0, 0.0),
    # 정동제일교회 벧엘예배당 (1897, 사적): 정면 한쪽 모서리 사각 종탑, 낮은 사각뿔 지붕
    'church-jeongdong': ('정동교회', '정동제일교회 벧엘예배당', 'gothic', 7.0, 18.0, 3.2),
    # 전주 전동성당 (1914, 사적): 붉은 벽돌, 정면 가운데 종탑 위 둥근 지붕 (팔각 낮은 뿔로 근사)
    'church-kr-jeondong': ('전동성당', '전주 전동성당', 'gothic', 10.0, 21.0, 5.0),
}
# 서울 밖: 표시 시군구 (detect-gu는 서울 자치구만 안다)
KR_GU = {'church-kr-jeondong': '전북 전주시'}
# 종탑 위치(주 몸채 폭 방향, -1/0/1), 탑 지붕 면 수
EXTRA = {'church-jeongdong': {'towerV': 1, 'capSides': 4, 'pitch': 0.27}, 'church-kr-jeondong': {'capSides': 8}}


def main():
    os.makedirs(OUT, exist_ok=True)
    for cid, (oname, label, style, eave, tower, spire) in CHURCHES.items():
        b = next(b for b in SRC if b['name'] == oname)
        poly = Polygon([(toX(lo), toZ(la)) for la, lo in b['ring']]).buffer(0)
        cx, cz = poly.centroid.x, poly.centroid.y
        rects, ang, c, ratio = decompose(poly)
        rr = []
        for r in rects:
            wx, wz, w, d, a = r[:5]
            if d > w: w, d, a = d, w, a + math.pi / 2
            rr.append({'x': round(wx - cx, 2), 'z': round(wz - cz, 2), 'w': round(w, 2), 'd': round(d, 2), 'a': round(a, 5)})
        rr.sort(key=lambda r: -r['w'] * r['d'])
        main_r = rr[0]
        # 정면: 주 몸채 짧은 변 두 곳 중 가까운 차도(c<=7)까지 거리가 짧은 쪽
        x0, z0, x1, z1 = poly.bounds
        roads = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/' + ('dump-korea-roads.mjs' if cid in KR_GU else 'dump-chunk-roads.mjs')), str(x0 - 120), str(z0 - 120), str(x1 + 120), str(z1 + 120)],
                                          capture_output=True, text=True, check=True).stdout)
        lines = [LineString([(r['pts'][i], r['pts'][i + 1]) for i in range(0, len(r['pts']), 2)]) for r in roads if len(r['pts']) >= 4]
        ca, sa = math.cos(main_r['a']), math.sin(main_r['a'])
        ends = [Point(cx + main_r['x'] + s * main_r['w'] / 2 * ca, cz + main_r['z'] + s * main_r['w'] / 2 * sa) for s in (1, -1)]
        dist = [min((l.distance(e) for l in lines), default=1e9) for e in ends]
        front = 1 if dist[0] <= dist[1] else -1
        pts = [p for r in rr for p in rect_world_pts((r['x'] + cx, r['z'] + cz, r['w'], r['d'], r['a']))]
        hs = dem([[x, z] for x, z in pts] + [[cx, cz]])
        y0 = hs[-1]
        g = [h - y0 for h in hs[:-1] if h is not None]
        excl = poly.buffer(-1.0).simplify(0.3)  # 맞닿은 이웃 건물(겹침 0)이 변 교차로 지워지지 않게 1 m 안쪽
        data = {'id': cid, 'name': label, 'style': style, 'eave': eave, 'tower': tower, 'spire': spire, 'front': front,
                'lat': round(O['lat'] - cz / O['kz'], 7), 'lon': round(O['lon'] + cx / O['kx'], 7), 'demY': round(y0, 2),
                'gmin': round(min(g), 2), 'gmax': round(max(g), 2), 'rects': rr, **EXTRA.get(cid, {}), **({'gu': KR_GU[cid], 'kr': 1} if cid in KR_GU else {}),
                'excl': [[round(O['lat'] - z / O['kz'], 7), round(O['lon'] + x / O['kx'], 7)] for x, z in excl.exterior.coords][:-1],
                'r': round(max(math.hypot(x - cx, z - cz) for x, z in poly.exterior.coords) + 3, 1)}
        json.dump(data, open(os.path.join(OUT, cid + '.json'), 'w'), ensure_ascii=False)
        print(cid, len(rr), 'rects, front', front, 'road dist', [round(v) for v in dist], 'g', data['gmin'], data['gmax'])


if __name__ == '__main__':
    main()
