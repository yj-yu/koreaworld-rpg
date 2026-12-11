"""Overture Maps(ODbL, OSM 유래) 서울 밖 문화유산 일대 건물 footprint, 담장 선, 이름 있는 토지이용 경계를
data/palaces/overture-korea.json으로 추출 (fetch_overture_palaces.py의 전국판, 같은 형식).

사용: python3 scripts/palaces/fetch_overture_korea.py [release]
사이트 중심과 반경은 아래 SITES (lat, lon, 반경 m). 궁역 경계(regions.json) 후보를 고를 때 landuse 목록을 본다.
출처 표기: Overture Maps Foundation, OpenStreetMap contributors (ODbL).
"""
import json, os, sys, math
import shapely.wkb as WKB
from shapely.geometry import box
import fetch_overture_palaces as F

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
SITES = {
    'kr-bulguksa': (35.7901, 129.3321, 700),
    'kr-hwaseong-haenggung': (37.2820, 127.0138, 500),
    'kr-gyeonggijeon': (35.8154, 127.1497, 400),
    'kr-beomeosa': (35.2840, 129.0687, 600),
    'kr-dosanseowon': (36.7266, 128.8435, 400),
}
# 이름 있는 건물만 받는 넓은 상자 (성곽 문루, 장대, 각루 등: 도심 건물 전체를 받지 않게)
NAMED = {
    'kr-hwaseong': (37.2870, 127.0150, 1300),
}
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'palaces', 'overture-korea.json')


def bb(la, lo, r):
    dla, dlo = r / 110950, r / (111320 * math.cos(math.radians(la)))
    return (lo - dlo, la - dla, lo + dlo, la + dla)


def main():
    out = {'source': f'Overture Maps {REL} (OpenStreetMap contributors, ODbL)', 'sites': {}, 'buildings': [], 'walls': [], 'landuse': []}
    boxes = {k: box(*bb(*v)) for k, v in {**SITES, **NAMED}.items()}
    for k, v in {**SITES, **NAMED}.items():
        out['sites'][k] = list(bb(*v))
    seen = set()
    for sid, bx in boxes.items():
        F.BBOX = bx.bounds
        for r in F.rows('theme=buildings/type=building', ['id', 'geometry', 'bbox', 'names', 'class', 'height', 'sources']):
            g = WKB.loads(r['geometry'])
            if sid in NAMED and not (r['names'] or {}).get('primary'): continue
            if r['id'] in seen: continue
            seen.add(r['id'])
            for p in (list(g.geoms) if g.geom_type == 'MultiPolygon' else [g]):
                if not bx.contains(p.centroid): continue
                out['buildings'].append({**({'site': sid} if sid in NAMED else {}), 'id': r['id'], 'name': (r['names'] or {}).get('primary'), 'cls': r['class'], 'h': r['height'],
                                         'osm': any((s.get('dataset') == 'OpenStreetMap') for s in (r['sources'] or [])),
                                         'ring': F.ring(p.exterior.coords), **({'holes': [F.ring(h.coords) for h in p.interiors]} if p.interiors else {})})
        if sid in NAMED:  # 담장, 토지이용은 사이트 상자에서만 (겹치는 상자 중복 방지)
            print(sid, 'named buildings', sum(1 for b in out['buildings'] if b.get('site') == sid), flush=True); continue
        for r in F.rows('theme=base/type=infrastructure', ['id', 'geometry', 'bbox', 'class', 'subtype']):
            if r['subtype'] != 'barrier' or r['class'] not in ('wall', 'city_wall'): continue
            g = WKB.loads(r['geometry'])
            if not bx.intersects(g): continue
            for l in (g.geoms if g.geom_type.startswith('Multi') else [g]):
                c = l.coords if l.geom_type == 'LineString' else l.exterior.coords
                out['walls'].append({'cls': r['class'], 'line': F.ring(c)})
        for r in F.rows('theme=base/type=land_use', ['id', 'geometry', 'bbox', 'class', 'subtype', 'names']):
            nm = (r['names'] or {}).get('primary')
            if not nm: continue
            g = WKB.loads(r['geometry'])
            if not bx.intersects(g) or g.geom_type not in ('Polygon', 'MultiPolygon'): continue
            for p in (list(g.geoms) if g.geom_type == 'MultiPolygon' else [g]):
                out['landuse'].append({'site': sid, 'name': nm, 'cls': r['class'], 'sub': r['subtype'], 'ring': F.ring(p.exterior.coords)})
        print(sid, 'buildings', sum(1 for b in out['buildings']), 'landuse', sum(1 for l in out['landuse'] if l['site'] == sid), flush=True)
    json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('->', OUT, os.path.getsize(OUT))


if __name__ == '__main__':
    main()
