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
    # 경주 교촌마을 (경주향교 일대), 황남동 한옥지구 (황리단길 포석로 양쪽): 추정 상자
    'kr-hanok-gyochon': {'poly': [(35.8310, 129.2130), (35.8310, 129.2175), (35.8285, 129.2175), (35.8285, 129.2130)], 'cell': 300},
    'kr-hanok-hwangnam': {'poly': [(35.8395, 129.2085), (35.8395, 129.2130), (35.8355, 129.2130), (35.8355, 129.2085)], 'cell': 300},
    # 안동 하회마을: Overture land_use '하회마을' 경계 (OpenStreetMap contributors, ODbL, 4e-5도 단순화). 실제는 초가가 많으나 기와 한옥으로 근사
    # 서울 북촌 (가회동, 계동, 삼청동 남쪽, 원서동 서쪽): 추정 경계. 서울 청크 건물 중 5.5 m 이하(단층, 건물 자료 높이)만 한옥으로.
    # 정독도서관, 중앙고, 헌법재판소 같은 큰 필지는 높이로 걸러지거나 다른 히어로 배제로 빠진다
    'hanok-bukchon': {'poly': [(37.5850, 126.9812), (37.5850, 126.9893), (37.5792, 126.9893), (37.5792, 126.9812)], 'cell': 400, 'maxH': 5.5},
    'kr-hanok-hahoe': {'poly': [(36.541332, 128.525531), (36.541289, 128.524673), (36.541728, 128.523965), (36.541857, 128.5236), (36.541478, 128.52301), (36.540977, 128.521174), (36.540852, 128.517077), (36.540599, 128.51636), (36.540314, 128.515851), (36.539899, 128.515418), (36.539673, 128.515266), (36.538604, 128.515002), (36.537755, 128.515485), (36.537421, 128.515861), (36.536202, 128.5183), (36.536198, 128.518406), (36.537155, 128.518822), (36.537006, 128.51953), (36.537127, 128.519611), (36.537397, 128.51928), (36.537692, 128.519347), (36.537529, 128.51973), (36.537835, 128.520034), (36.537726, 128.520498), (36.537013, 128.520493), (36.536661, 128.520355), (36.536595, 128.520811), (36.537322, 128.520914), (36.537386, 128.520701), (36.537658, 128.520749), (36.537636, 128.521005), (36.538162, 128.521225), (36.537873, 128.521957), (36.537471, 128.521957), (36.537588, 128.522519), (36.537947, 128.522557), (36.538103, 128.522464), (36.538509, 128.522705), (36.538705, 128.521694), (36.538434, 128.521648), (36.538325, 128.521171), (36.538863, 128.521272), (36.539248, 128.520766), (36.53953, 128.521094), (36.539815, 128.520801), (36.54011, 128.520904), (36.540023, 128.52188), (36.5401, 128.522517), (36.540375, 128.523085), (36.540385, 128.523389), (36.5405, 128.523763), (36.540411, 128.523931), (36.54022, 128.524053), (36.54034, 128.525097), (36.540781, 128.525823)], 'cell': 300},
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
    others = [Polygon([((lo2 - O['lon']) * O['kx'], (O['lat'] - la2) * O['kz']) for la2, lo2 in v]) for k, v in reg.items() if not k.startswith(('kr-hanok-', 'hanok-'))]
    others += [Polygon([((lo2 - O['lon']) * O['kx'], (O['lat'] - la2) * O['kz']) for la2, lo2 in h['exclusionPoly']]) for h in ws['heroLandmarks']
               if isinstance(h.get('exclusionPoly'), list) and not h['id'].startswith(('palace-', 'kr-hwaseong-wall-'))]
    for pid, cfg in HANOK.items():
        for k in [k for k in reg if k.startswith(pid + '-')]: del reg[k]
        V = Polygon([((lo2 - O['lon']) * O['kx'], (O['lat'] - la2) * O['kz']) for la2, lo2 in cfg['poly']])
        V = V.difference(unary_union([o.buffer(3) for o in others if o.intersects(V)]))
        x0, z0, x1, z1 = V.bounds
        import subprocess
        dump = 'dump-korea-buildings.mjs' if pid.startswith('kr-') else 'dump-chunk-buildings.mjs'  # 서울은 청크 건물
        mb = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces', dump), str(x0), str(z0), str(x1), str(z1)],
                                       capture_output=True, text=True, check=True).stdout)
        mc = [Polygon([(b['pts'][i], b['pts'][i + 1]) for i in range(0, len(b['pts']), 2)]).centroid for b in mb if b['h'] <= cfg.get('maxH', 9.5)]
        c, n = cfg['cell'], 0
        for j in range(int((z1 - z0) // c) + 1):
            for i in range(int((x1 - x0) // c) + 1):
                g = V.intersection(box(x0 + i * c, z0 + j * c, x0 + (i + 1) * c, z0 + (j + 1) * c))
                for q in getattr(g, 'geoms', [g]):
                    if q.geom_type != 'Polygon' or q.area < 2000 or not any(q.contains(m) for m in mc): continue  # 한옥으로 바꿀 건물이 없는 구역은 뺀다
                    q = q.simplify(0.5)
                    n += 1
                    reg[f'{pid}-{n}'] = [[round(O['lat'] - z / O['kz'], 7), round(O['lon'] + x / O['kx'], 7)] for x, z in q.exterior.coords]
        print(pid, n, 'tiles, area', round(V.area))
    open(REG_PATH, 'w').write(json.dumps(reg, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main()
