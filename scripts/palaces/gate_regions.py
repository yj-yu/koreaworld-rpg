"""한양도성 문루(혜화문, 광희문, 창의문, 숙정문) 궁역을 석축 크기의 회전 사각형으로 맞춘다.

Overture 문루 footprint(data/palaces/overture-palaces.json)와 가장 가까운 성곽 선(data/palaces/hanyang-wall.json)의
방향으로 석축을 잡는다: 성곽 방향 폭 = 문루 폭 + 9 m, 깊이 = 문루 깊이 + 3.4 m (석축 크기는 비례 추정).
결과는 data/palaces/regions.json 의 gate-* 항목. fetch_overture_palaces.py 다음, prepare_palaces.py 전에 실행.
"""
import json, math, os
from shapely.geometry import Polygon, LineString, Point
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
GATES = {'gate-hyehwamun': '혜화문', 'gate-gwanghuimun': '광희문', 'gate-changuimun': '창의문', 'gate-sukjeongmun': '숙정문'}
LAT0, LON0, KX, KZ = 37.5665, 126.978, 88237.38, 110950
toXZ = lambda la, lo: ((lo - LON0) * KX, (LAT0 - la) * KZ)
toLL = lambda x, z: [round(LAT0 - z / KZ, 7), round(x / KX + LON0, 7)]
REGP = os.path.join(ROOT, 'data/palaces/regions.json')
REG = json.load(open(REGP))
SRC = json.load(open(os.path.join(ROOT, 'data/palaces/overture-palaces.json')))
WALL = [LineString([toXZ(*p) for p in l['line']]) for l in json.load(open(os.path.join(ROOT, 'data/palaces/hanyang-wall.json')))['lines']]


def gate_frame(name):
    """문루 footprint 중심, 성곽 방향 각 a, 폭 w(성곽 방향), 깊이 d. 없으면 None."""
    b = next((b for b in SRC['buildings'] if b['name'] == name), None)
    if not b: return None
    P = Polygon([toXZ(*p) for p in b['ring']])
    c = P.centroid
    wl = min(WALL, key=lambda l: l.distance(c))
    t = wl.project(c)
    p0, p1 = wl.interpolate(max(0, t - 6)), wl.interpolate(min(wl.length, t + 6))
    a = math.atan2(p1.y - p0.y, p1.x - p0.x)
    ca, sa = math.cos(a), math.sin(a)
    us = [(x - c.x) * ca + (z - c.y) * sa for x, z in P.exterior.coords]
    vs = [-(x - c.x) * sa + (z - c.y) * ca for x, z in P.exterior.coords]
    return c.x, c.y, a, max(us) - min(us), max(vs) - min(vs), wl.distance(c)


def main():
    for gid, name in GATES.items():
        f = gate_frame(name)
        if not f: print(gid, 'no footprint'); continue
        cx, cz, a, w, d, dist = f
        bu, bv = w / 2 + 4.5, d / 2 + 1.7
        ca, sa = math.cos(a), math.sin(a)
        REG[gid] = [toLL(cx + u * ca - v * sa, cz + u * sa + v * ca) for u, v in ((-bu, -bv), (bu, -bv), (bu, bv), (-bu, bv))]
        print(gid, name, 'w %.1f d %.1f wall %.1f m' % (w, d, dist))
    json.dump(REG, open(REGP, 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
