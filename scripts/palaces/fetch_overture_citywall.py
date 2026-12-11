"""성곽선 (한양도성, WALL=hwaseong 이면 수원 화성): Overture Maps(ODbL, OSM 유래) barrier city_wall 선을 data/palaces/hanyang-wall.json으로 추출.

사용: python3 scripts/palaces/fetch_overture_citywall.py [release]
출처 표기: Overture Maps Foundation, OpenStreetMap contributors (ODbL).
"""
import json, os, sys
import shapely.wkb as WKB
sys.path.insert(0, os.path.dirname(__file__))
import fetch_overture_palaces as F
from walls import W  # WALL=hwaseong 이면 수원 화성

F.BBOX = W['bbox']  # 한양: 인왕산, 북악산, 낙산, 남산을 잇는 도성 전체
OUT = os.path.join(os.path.dirname(__file__), '..', '..', W['src'])
out = {'source': f'Overture Maps {F.REL} (OpenStreetMap contributors, ODbL)', 'bbox': list(F.BBOX), 'lines': [], 'gates': []}
for r in F.rows('theme=base/type=infrastructure', ['id', 'geometry', 'bbox', 'class', 'subtype', 'names']):
    if r['subtype'] != 'barrier' or r['class'] not in ('city_wall', 'gate'): continue
    g = WKB.loads(r['geometry'])
    if r['class'] == 'gate':
        if g.geom_type == 'Point': out['gates'].append([round(g.y, 7), round(g.x, 7)])
        continue
    for l in (g.geoms if g.geom_type.startswith('Multi') else [g]):
        if l.geom_type == 'Polygon': l = l.exterior
        if l.geom_type in ('LineString', 'LinearRing'): out['lines'].append({'id': r['id'], 'line': F.ring(l.coords)})
# 성곽선 위 문(암문 등)만 남김 (약 8 m 안)
from shapely.geometry import LineString, Point
from shapely.ops import unary_union
U = unary_union([LineString([(lo, la) for la, lo in l['line']]) for l in out['lines']])
out['gates'] = [g for g in out['gates'] if U.distance(Point(g[1], g[0])) < 8e-5]
json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print('lines', len(out['lines']), 'gates', len(out['gates']), '->', OUT)
