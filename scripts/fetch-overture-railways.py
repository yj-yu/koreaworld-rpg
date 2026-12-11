# Overture Maps transportation/segment subtype=rail(지상 철도 선로)와 base/infrastructure catenary_mast(전차선 전주), platform(승강장 면) -> raw/overture/railways.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기.
# 터널, 덮개(is_covered), 지하 층(level < 0), 폐선, 공사 중 구간은 between 범위째 뺀다(빼는 일은 build-railways.mjs).
# 사용: python3 scripts/fetch-overture-railways.py [release] [--korea]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

# --korea: 대한민국 전체(korea-atlas bounds) -> raw/overture/railways-korea.json
KOREA = '--korea' in sys.argv
args = [a for a in sys.argv[1:] if not a.startswith('--')]
REL = args[0] if args else '2026-11-18.0'
W, S, E, N = (124.48, 33.02, 131.97, 38.68) if KOREA else (126.76, 37.41, 127.19, 37.72)
OUTF = 'raw/overture/railways-korea.json' if KOREA else 'raw/overture/railways.json'
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
bb = lambda: (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
t0 = time.time()
seg = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=transportation/type=segment/', filesystem=s3, format='parquet')
tb = seg.to_table(filter=bb() & (ds.field('subtype') == 'rail'), columns=['id', 'class', 'geometry', 'rail_flags', 'level_rules', 'names', 'sources'])
rails = []
for r in tb.to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type != 'LineString': continue
    fl = [[f['values'], f['between']] for f in (r['rail_flags'] or [])]
    lv = [[l['value'], l['between']] for l in (r['level_rules'] or [])]
    osm = next((s['record_id'] for s in (r['sources'] or []) if s.get('dataset') == 'OpenStreetMap'), None)
    rails.append({'id': r['id'], 'osm': osm, 'cls': r['class'], 'name': (r['names'] or {}).get('primary'), 'fl': fl, 'lv': lv,
                  'pts': [[round(x, 7), round(y, 7)] for x, y in g.coords]})
inf = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
tm = inf.to_table(filter=bb() & (ds.field('class') == 'catenary_mast'), columns=['id', 'geometry'])
masts = []
for r in tm.to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type == 'Point': masts.append([round(g.x, 7), round(g.y, 7)])
# 승강장 면(railway=platform 다각형). 지하(layer,level < 0), 터널, 실내는 뺀다
tp = inf.to_table(filter=bb() & (ds.field('class') == 'platform'), columns=['id', 'geometry', 'source_tags'])
plats = []
neg = lambda v: any(c.strip().lstrip('-').replace('.', '').isdigit() and float(c) < 0 for c in str(v or '0').split(';'))
for r in tp.to_pylist():
    g = wkb.loads(r['geometry']); t = dict(r['source_tags'] or [])
    if g.geom_type != 'Polygon' or not (t.get('railway') == 'platform' or t.get('train') == 'yes' or t.get('subway') == 'yes'): continue
    if t.get('tunnel') == 'yes' or t.get('indoor') or neg(t.get('layer')) or neg(t.get('level')): continue
    plats.append({'id': r['id'], 'ref': t.get('ref'), 'covered': t.get('covered') == 'yes' or t.get('shelter') == 'yes', 'pts': [[round(x, 7), round(y, 7)] for x, y in g.exterior.coords]})
rails.sort(key=lambda r: r['id']); masts.sort(); plats.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rails': rails, 'masts': masts, 'platforms': plats}, open(OUTF, 'w'))
from collections import Counter
print(len(rails), 'rail segments', Counter(r['cls'] for r in rails).most_common(8), len(masts), 'catenary masts', len(plats), 'platforms in', round(time.time() - t0), 's')
