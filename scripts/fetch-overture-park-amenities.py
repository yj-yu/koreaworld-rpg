# Overture Maps base/infrastructure 음수대(drinking_water), 분수(fountain), 안내판(information: board, map), 이정표(guidepost),
#   분리수거 수거함(recycling, recycling_type=container), 우체통(post_box) → raw/overture/park-amenities.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기. 실내,지하는 뺀다.
# 사용: python3 scripts/fetch-overture-park-amenities.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & ds.field('class').isin(['drinking_water', 'fountain', 'information', 'recycling', 'post_box']))
t0 = time.time(); rows = []; from collections import Counter; sk = Counter()
for r in d.to_table(filter=f, columns=['id', 'class', 'geometry', 'source_tags']).to_pylist():
    g = wkb.loads(r['geometry']); t = dict(r['source_tags'] or [])
    if t.get('indoor') in ('yes', 'room') or t.get('location') in ('indoor', 'underground') or t.get('level', '0').startswith('-'): sk['indoor'] += 1; continue
    c = r['class']
    if c == 'recycling':
        if t.get('recycling_type') != 'container': sk['recycling:' + str(t.get('recycling_type'))] += 1; continue
        c = 'clothes_bin' if t.get('recycling:clothes') == 'yes' and t.get('recycling:plastic') != 'yes' else 'recycling'  # 의류수거함 / 분리수거함
    if c == 'information':
        if t.get('information') == 'guidepost': c = 'guidepost'
        elif t.get('information') not in ('board', 'map'): sk['info:' + str(t.get('information'))] += 1; continue
    p = g if g.geom_type == 'Point' else g.centroid
    row = {'id': r['id'], 'c': c, 'lon': round(p.x, 7), 'lat': round(p.y, 7)}
    if g.geom_type in ('Polygon', 'MultiPolygon'):
        gg = g if g.geom_type == 'Polygon' else max(g.geoms, key=lambda q: q.area)
        row['ring'] = [[round(x, 7), round(y, 7)] for x, y in gg.exterior.coords]
    if t.get('direction'): row['dir'] = t['direction']
    rows.append(row)
rows.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open('raw/overture/park-amenities.json', 'w'))
print(Counter(r['c'] + (':area' if 'ring' in r else '') for r in rows), sk.most_common(6), round(time.time() - t0), 's')
