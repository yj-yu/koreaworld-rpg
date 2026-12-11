# Overture Maps transportation/segment 중 교량,터널 구간과 계단,보행로, base/infrastructure 방음벽 → raw/overture/structures.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기.
# 사용: python3 scripts/fetch-overture-structures.py [release]   (다음 단계: node scripts/build-road-structures.mjs)
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
from shapely import wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
import re
STRUCT_NM = re.compile('터널|지하차도|지하도로|굴다리|지하도')
PUNCT = {0xb7: ',', 0x2013: '-', 0x2014: '-'}  # 저장소 규칙: 가운뎃점, 긴 줄표 금지
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=transportation/type=segment/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('subtype') == 'road'))
t0 = time.time()
tb = d.to_table(filter=f, columns=['id', 'class', 'names', 'road_flags', 'geometry'])
rows = []
for r in tb.to_pylist():
    fl = [x for x in (r['road_flags'] or []) if set(x.get('values') or []) & {'is_bridge', 'is_tunnel'}]
    if not fl and r['class'] not in ('steps', 'footway', 'path'):
        continue
    g = wkb.loads(r['geometry'])
    rows.append({
        'cls': r['class'], 'nm': ((r['names'] or {}).get('primary') or '').translate(PUNCT),
        # 구간 이름(터널,지하차도 이름은 도로 이름과 따로 구간 규칙으로 붙는 경우가 많다)
        'nr': [[x['value'].translate(PUNCT), x.get('between')] for x in ((r['names'] or {}).get('rules') or [])
               if x.get('language') in (None, 'ko') and STRUCT_NM.search(x.get('value') or '')],
        'fl': [[sorted(set(x['values']) & {'is_bridge', 'is_tunnel'}), x.get('between')] for x in fl],
        'c': [[round(x, 7), round(y, 7)] for x, y in g.coords],
    })
# 방음벽: base/infrastructure barrier 중 OSM wall=noise_barrier (높이는 OSM height가 있으면 그 값)
di = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
fi = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
      & (ds.field('class') == 'wall'))
nb = []
for r in di.to_table(filter=fi, columns=['source_tags', 'height', 'geometry']).to_pylist():
    tags = dict(r['source_tags'] or [])
    if tags.get('wall') != 'noise_barrier':
        continue
    g = wkb.loads(r['geometry'])
    if g.geom_type != 'LineString':
        g = g.exterior if g.geom_type == 'Polygon' else None
    if g is None:
        continue
    nb.append({'h': r['height'], 'c': [[round(x, 7), round(y, 7)] for x, y in g.coords]})
print(len(nb), 'noise barriers')
# 옹벽 (OSM barrier=retaining_wall): 선 방향 오른쪽이 낮은 쪽 (OSM 규약), 높이는 OSM height가 있으면 그 값
fr = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
      & (ds.field('class') == 'retaining_wall'))
rw = []
for r in di.to_table(filter=fr, columns=['height', 'geometry']).to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type == 'Polygon':
        g = g.exterior
    if g.geom_type != 'LineString':
        continue
    rw.append({'h': r['height'], 'c': [[round(x, 7), round(y, 7)] for x, y in g.coords]})
print(len(rw), 'retaining walls')
# 가드레일 (OSM barrier=guard_rail), 콘크리트 방호벽 (barrier=jersey_barrier): 선
fg = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
      & ds.field('class').isin(['guard_rail', 'jersey_barrier']))
gr = []
for r in di.to_table(filter=fg, columns=['class', 'geometry']).to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type == 'Polygon':
        g = g.exterior
    if g.geom_type != 'LineString':
        continue
    gr.append({'k': 2 if r['class'] == 'jersey_barrier' else 1, 'c': [[round(x, 7), round(y, 7)] for x, y in g.coords]})
print(len(gr), 'guard rails and jersey barriers')
# 데크길 (OSM bridge=boardwalk 보행로): 선, 폭(OSM width가 있으면)
fw = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
      & (ds.field('class') == 'boardwalk'))
bw = []
for r in di.to_table(filter=fw, columns=['source_tags', 'geometry']).to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type != 'LineString':
        continue
    try:
        wd = float(dict(r['source_tags'] or []).get('width', '0').replace('m', '').strip() or 0)
    except ValueError:
        wd = 0
    bw.append({'w': wd, 'c': [[round(x, 7), round(y, 7)] for x, y in g.coords]})
print(len(bw), 'boardwalks')
# 고속도로 나들목,분기점 (OSM highway=motorway_junction): 이름과 출구 번호가 있는 점
fj = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
      & (ds.field('class') == 'motorway_junction'))
mj = []
for r in di.to_table(filter=fj, columns=['names', 'source_tags', 'geometry']).to_pylist():
    nm = ((r['names'] or {}).get('primary') or '').translate(PUNCT)
    if not nm:
        continue
    g = wkb.loads(r['geometry'])
    mj.append({'nm': nm, 'ref': dict(r['source_tags'] or []).get('ref', ''), 'c': [round(g.x, 7), round(g.y, 7)]})
print(len(mj), 'motorway junctions')
# 요금소 (OSM barrier=toll_booth): 점 또는 부스 면(가운데 점), 이름
ft = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
      & (ds.field('class') == 'toll_booth'))
tb = []
for r in di.to_table(filter=ft, columns=['names', 'geometry']).to_pylist():
    g = wkb.loads(r['geometry']).centroid
    tb.append({'nm': ((r['names'] or {}).get('primary') or '').translate(PUNCT), 'c': [round(g.x, 7), round(g.y, 7)]})
print(len(tb), 'toll booths')
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows, 'nb': nb, 'mj': mj, 'tb': tb, 'rw': rw, 'gr': gr, 'bw': bw},
          open('raw/overture/structures.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'rows in', round(time.time() - t0), 's')
