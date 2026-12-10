"""조선 왕릉 터(정릉, 의릉, 태릉, 강릉, 헌인릉, 홍릉)의 봉분과 홍살문 위치를 정해 data/palaces/sites.json에 쓴다.

정자각은 T자 평면이다: 정전(가로 몸채)이 봉분 쪽, 배위청(세로 돌출)이 홍살문 쪽.
Overture 정자각 footprint의 면적 중심에서 최소 외접 사각형 중심을 빼면 정전 쪽을 가리키므로 그 방향을 능역 축으로 쓴다.
봉분은 축 방향 MOUND_D m, 홍살문은 반대쪽 GATE_D m에 놓고 est: true로 표시한다 (실측 아님).
Overture에 봉분 다각형이 있으면(정릉 신덕왕후릉) 그 위치를 쓴다.
"""
import json, math, os, subprocess
from shapely.geometry import Polygon
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
LAT0, LON0, KX, KZ = 37.5665, 126.978, 88237.38, 110950
toXZ = lambda la, lo: ((lo - LON0) * KX, (LAT0 - la) * KZ)
toLL = lambda x, z: (round(LAT0 - z / KZ, 7), round(x / KX + LON0, 7))
MOUND_D, GATE_D = 70.0, 60.0
# 정자각 이름 -> (봉분 이름, 알려진 봉분 위치 또는 None)
TOMBS = {
    'jeongneung': [('정릉 정자각', '정릉 (신덕왕후)', (37.60216, 127.0056))],
    'uireung': [('정자각', '의릉', None)],
    'taereung': [('태릉 정자각', '태릉', None)],
    'gangneung': [('강릉 정자각', '강릉', None)],
    'heoninneung': [('헌릉 정자각', '헌릉', None), ('헌인릉 정자각', '인릉', None)],
    'hongneung': [('영휘원 정자각', '영휘원', None), ('숭인원 정자각', '숭인원', None)],
}


def dem(points):
    r = subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps(points), capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def axis_of(P):
    c, m = P.centroid, P.minimum_rotated_rectangle.centroid
    return math.atan2(c.y - m.y, c.x - m.x), math.hypot(c.y - m.y, c.x - m.x)


def main(check=None):
    src = json.load(open(os.path.join(ROOT, 'data/palaces/overture-palaces.json')))
    sp = os.path.join(ROOT, 'data/palaces/sites.json')
    S = json.load(open(sp))
    REG = json.load(open(os.path.join(ROOT, 'data/palaces/regions.json')))
    for pid, items in TOMBS.items():
        feats = []
        for jname, mname, known in items:
            reg = Polygon([toXZ(*p) for p in REG[pid]])
            b = next(b for b in src['buildings'] if b['name'] == jname and reg.contains(Polygon([toXZ(*p) for p in b['ring']]).centroid))
            P = Polygon([toXZ(*p) for p in b['ring']])
            c = P.centroid
            if known:
                mx, mz = toXZ(*known); a = math.atan2(mz - c.y, mx - c.x); est = False
            else:
                a, off = axis_of(P)
                if off < 0.3:  # 네모 정자각(T자가 안 보임): 긴 변에 수직인 두 방향 중 오르막 쪽 (봉분은 언덕 위)
                    mc = list(P.minimum_rotated_rectangle.exterior.coords)
                    e = max(((mc[i], mc[i + 1]) for i in range(2)), key=lambda q: math.dist(*q))
                    a0 = math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]) + math.pi / 2
                    hs = dem([[c.x + 70 * math.cos(a0 + k * math.pi), c.y + 70 * math.sin(a0 + k * math.pi)] for k in (0, 1)])
                    a = a0 if hs[0] >= hs[1] else a0 + math.pi
                mx, mz = c.x + MOUND_D * math.cos(a), c.y + MOUND_D * math.sin(a); est = True
                print(pid, jname, 'axis %.2f rad, T offset %.2f m' % (a, off))
            gx, gz = c.x - GATE_D * math.cos(a), c.y - GATE_D * math.sin(a)
            la, lo = toLL(mx, mz); gla, glo = toLL(gx, gz)
            feats.append({'t': 'hongsal', 'lat': gla, 'lon': glo, 'a': round(a + math.pi / 2, 5), 'w': 4.4, 'h': 6.6, 'est': True})
            feats.append({'t': 'mound', 'name': mname, 'lat': la, 'lon': lo, 'a': round(a, 5), 'r': 8.5, 'h': 4.0, 'est': est})
        S[pid] = {'features': feats, '_doc': '봉분, 홍살문 위치는 scripts/palaces/tomb_sites.py 추정 (est)'}
    json.dump(S, open(sp, 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
