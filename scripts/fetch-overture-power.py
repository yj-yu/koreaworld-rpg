# Overture Maps base/infrastructure 송전탑(power_tower), 송전선(power_line) → raw/overture/power.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기.
# 사용: python3 scripts/fetch-overture-power.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.70, 37.38, 127.25, 37.75
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & ds.field('class').isin(['power_tower', 'power_line']))
t0 = time.time()
tb = d.to_table(filter=f, columns=['id', 'class', 'geometry', 'source_tags', 'height'])
towers, lines = [], []
for r in tb.to_pylist():
    g = wkb.loads(r['geometry']); tags = dict(r['source_tags'] or [])
    if r['class'] == 'power_tower' and g.geom_type == 'Point':
        towers.append({'id': r['id'], 'lon': round(g.x, 7), 'lat': round(g.y, 7), 'h': r['height'] or tags.get('height'), 'design': tags.get('design'), 'line': tags.get('line'), 'struct': tags.get('structure')})
    elif r['class'] == 'power_line' and g.geom_type == 'LineString':
        lines.append({'id': r['id'], 'pts': [[round(x, 7), round(y, 7)] for x, y in g.coords], 'v': tags.get('voltage'), 'cables': tags.get('cables'), 'circuits': tags.get('circuits'), 'name': tags.get('name')})
towers.sort(key=lambda r: r['id']); lines.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'towers': towers, 'lines': lines}, open('raw/overture/power.json', 'w'))
from collections import Counter
print(len(towers), 'towers', len(lines), 'lines', Counter(l['v'] for l in lines).most_common(8), Counter(t['h'] for t in towers).most_common(6), sum(len(l['pts']) for l in lines), 'line pts in', round(time.time() - t0), 's')
