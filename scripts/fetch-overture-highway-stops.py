# 전국 고속도로 요금소와 휴게소 -> raw/overture/highway-stops.json (다음 단계: node scripts/bake-highway-stops.mjs)
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기.
#  tb: base/infrastructure class toll_booth (OSM barrier=toll_booth) 점, 이름
#  rest: places 중 이름이 '휴게소'로 끝나거나 '휴게소 ('를 품은 곳 (고속도로 옆인지는 bake 단계에서 도로 등급 0 거리로 거른다)
#  lots: 휴게소 점 600 m 안 base/infrastructure class parking 면 (지하,다층,옥상 뺌)
# 사용: python3 scripts/fetch-overture-highway-stops.py [release]
import json, sys, time, os, math
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('-') else '2026-11-18.0'
W, S, E, N = 124.48, 33.02, 131.97, 38.68
PUNCT = {0xb7: ',', 0x2013: '-', 0x2014: '-'}
SKIP = {'underground', 'multi-storey', 'rooftop', 'garage_boxes'}
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
bb = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
t0 = time.time()
di = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
tb = []
for r in di.to_table(filter=bb & (ds.field('class') == 'toll_booth'), columns=['names', 'geometry']).to_pylist():
    g = wkb.loads(r['geometry']).centroid
    tb.append({'nm': ((r['names'] or {}).get('primary') or '').translate(PUNCT), 'c': [round(g.x, 7), round(g.y, 7)]})
print(len(tb), 'toll booths', round(time.time() - t0), 's')
dp = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/', filesystem=s3, format='parquet')
rest = []
for r in dp.to_table(filter=bb, columns=['names', 'taxonomy', 'geometry']).to_pylist():
    nm = ((r['names'] or {}).get('primary') or '').strip()
    if not (nm.endswith('휴게소') or '휴게소 (' in nm or '휴게소(' in nm): continue
    g = wkb.loads(r['geometry'])
    rest.append({'nm': nm.translate(PUNCT), 'cat': (r['taxonomy'] or {}).get('primary'), 'c': [round(g.x, 7), round(g.y, 7)]})
print(len(rest), 'rest-area places', round(time.time() - t0), 's')
cell = lambda x, y: (math.floor(x / 0.01), math.floor(y / 0.01))
near = set()
for q in rest:
    cx, cy = cell(*q['c'])
    for a in (-1, 0, 1):
        for b in (-1, 0, 1): near.add((cx + a, cy + b))
lots = []
for r in di.to_table(filter=bb & (ds.field('class') == 'parking'), columns=['geometry', 'source_tags']).to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda p: p.area)
    if g.geom_type != 'Polygon': continue
    c = g.centroid
    if cell(c.x, c.y) not in near: continue
    tags = dict(r['source_tags'] or [])
    if tags.get('parking') in SKIP or tags.get('location') == 'underground' or tags.get('layer', '0').startswith('-'): continue
    lots.append({'ring': [[round(x, 7), round(y, 7)] for x, y in g.exterior.coords]})
print(len(lots), 'parking lots near rest places', round(time.time() - t0), 's')
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'tb': tb, 'rest': rest, 'lots': lots},
          open('raw/overture/highway-stops.json', 'w'), ensure_ascii=False, separators=(',', ':'))
