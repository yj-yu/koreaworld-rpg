"""서울 밖 문화유산 궁역 경계 (data/palaces/regions.json의 kr- 항목) 만들기.

공개 경계 자료가 cloud에서 안 닿아(Overture land_use에 경내 다각형이 없음), 사이트 중심 기준 상자 안
Overture 건물(OSM) footprint를 모은 볼록 껍질에 여유 BUF m를 더한 추정 경계다 (sites.json regionEst 표기).
사용: python3 scripts/palaces/kr_regions.py
"""
import json, os
from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = json.load(open(os.path.join(ROOT, 'data/palaces/overture-korea.json')))
REG_PATH = os.path.join(ROOT, 'data/palaces/regions.json')
O = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json')))['origin']
# pid: (중심 lat, lon, 로컬 상자 [x0, z0, x1, z1] m (x 동쪽, z 남쪽), 여유 m, 뺄 이름)
SITES = {
    'kr-bulguksa': (35.7901, 129.3321, [-200, -95, 45, 100], 7, ()),
    'kr-hwaseong-haenggung': (37.2820, 127.0138, [-90, -50, 72, 60], 6, ('화성행궁 관광안내소',)),
    'kr-gyeonggijeon': (35.8154, 127.1497, [-62, -22, 40, 86], 6, ('게스트하우스 시우',)),
    'kr-beomeosa': (35.2840, 129.0687, [-105, -112, 100, 112], 7, ()),
    'kr-dosanseowon': (36.7266, 128.8435, [-30, -115, 34, -14], 5, ()),
}
# 이름으로 고르는 단일 건물 사이트: pid: (이름, 여유 m)
NAMED = {'kr-jangdae-seo': ('서장대', 6), 'kr-jangdae-dong': ('동장대', 6)}
# 한옥마을: 추정 경계(공개 경계 자료 없음, 지도 대조 추정)를 cell m 격자로 나눈 구역 kr-hanok-<마을>-<n>.
# 안의 전국 매크로 건물(9.5 m 이하)을 한옥 부속채로 다시 만든다 (prepare_palaces 마을 모드). 다른 궁역, 히어로는 뺀다.
HANOK = {
    # 전주 한옥마을: 태조로 서쪽 끝(경기전 서담), 충경로 남쪽, 오목대, 전주천 북쪽
    'kr-hanok-jeonju': {'poly': [(35.8172, 127.1490), (35.8168, 127.1555), (35.8100, 127.1578), (35.8090, 127.1520), (35.8115, 127.1492)], 'cell': 300},
}


def main():
    reg = json.load(open(REG_PATH))
    for pid, (la, lo, (x0, z0, x1, z1), buf, skip) in SITES.items():
        cx, cz = (lo - O['lon']) * O['kx'], (O['lat'] - la) * O['kz']
        ps = []
        for b in SRC['buildings']:
            if (b['name'] or '') in skip: continue
            p = Polygon([((lo2 - O['lon']) * O['kx'] - cx, (O['lat'] - la2) * O['kz'] - cz) for la2, lo2 in b['ring']]).buffer(0)
            c = p.centroid
            if x0 <= c.x <= x1 and z0 <= c.y <= z1: ps.append(p)
        hull = unary_union(ps).convex_hull.buffer(buf, join_style=2).simplify(1.0)
        reg[pid] = [[round(O['lat'] - (z + cz) / O['kz'], 7), round(O['lon'] + (x + cx) / O['kx'], 7)] for x, z in hull.exterior.coords]
        print(pid, len(ps), 'buildings, area', round(hull.area))
    for pid, (nm, buf) in NAMED.items():
        ps = [Polygon([((lo2 - O['lon']) * O['kx'], (O['lat'] - la2) * O['kz']) for la2, lo2 in b['ring']]).buffer(0) for b in SRC['buildings'] if b['name'] == nm]
        hull = unary_union(ps).convex_hull.buffer(buf, join_style=2).simplify(1.0)
        reg[pid] = [[round(O['lat'] - z / O['kz'], 7), round(O['lon'] + x / O['kx'], 7)] for x, z in hull.exterior.coords]
        print(pid, len(ps), 'buildings, area', round(hull.area))
    from shapely.geometry import box
    ws = json.load(open(os.path.join(ROOT, 'public/data/world-static.json')))
    others = [Polygon([((lo2 - O['lon']) * O['kx'], (O['lat'] - la2) * O['kz']) for la2, lo2 in v]) for k, v in reg.items() if not k.startswith('kr-hanok-')]
    others += [Polygon([((lo2 - O['lon']) * O['kx'], (O['lat'] - la2) * O['kz']) for la2, lo2 in h['exclusionPoly']]) for h in ws['heroLandmarks']
               if isinstance(h.get('exclusionPoly'), list) and not h['id'].startswith(('palace-', 'kr-hwaseong-wall-'))]
    for pid, cfg in HANOK.items():
        for k in [k for k in reg if k.startswith(pid + '-')]: del reg[k]
        V = Polygon([((lo2 - O['lon']) * O['kx'], (O['lat'] - la2) * O['kz']) for la2, lo2 in cfg['poly']])
        V = V.difference(unary_union([o.buffer(3) for o in others if o.intersects(V)]))
        x0, z0, x1, z1 = V.bounds
        c, n = cfg['cell'], 0
        for j in range(int((z1 - z0) // c) + 1):
            for i in range(int((x1 - x0) // c) + 1):
                g = V.intersection(box(x0 + i * c, z0 + j * c, x0 + (i + 1) * c, z0 + (j + 1) * c))
                for q in getattr(g, 'geoms', [g]):
                    if q.geom_type != 'Polygon' or q.area < 2000: continue
                    q = q.simplify(0.5)
                    n += 1
                    reg[f'{pid}-{n}'] = [[round(O['lat'] - z / O['kz'], 7), round(O['lon'] + x / O['kx'], 7)] for x, z in q.exterior.coords]
        print(pid, n, 'tiles, area', round(V.area))
    open(REG_PATH, 'w').write(json.dumps(reg, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main()
