"""Overture Maps(ODbL, OSM 유래) 종로 북촌, 서촌, 익선동 일대에서 한옥 근거가 있는 건물 footprint를 추출.

근거: roof_material == roof_tiles, 또는 roof_shape가 gabled/hipped/half_hipped 이면서 높이 8m 이하(또는 미상),
또는 이름에 '한옥'이 들어간 건물. 결과 data/palaces/hanok-evidence.json.
사용: python3 scripts/palaces/fetch_overture_hanok.py [release]
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import shapely.wkb as WKB
import fetch_overture_palaces as F

F.BBOX = (126.962, 37.570, 127.002, 37.590)
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'palaces', 'hanok-evidence.json')
out = {'source': f'Overture Maps {F.REL} (OpenStreetMap contributors, ODbL)', 'bbox': list(F.BBOX), 'buildings': []}
for r in F.rows('theme=buildings/type=building', ['id', 'geometry', 'bbox', 'names', 'class', 'height', 'num_floors', 'roof_shape', 'roof_material']):
    name = (r['names'] or {}).get('primary') or ''
    rs, rm, h = r['roof_shape'], r['roof_material'], r['height']
    why = 'roof_tiles' if rm == 'roof_tiles' else rs if rs in ('gabled', 'hipped', 'half_hipped') and (h is None or h <= 8) and (r['num_floors'] or 1) <= 2 else 'name' if '한옥' in name else None
    if not why: continue
    g = WKB.loads(r['geometry'])
    for p in (list(g.geoms) if g.geom_type == 'MultiPolygon' else [g]):
        out['buildings'].append({'id': r['id'], 'why': why, 'name': name or None, 'h': h, 'ring': F.ring(p.exterior.coords)})
json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(out['buildings']), Counter(b['why'] for b in out['buildings']))
