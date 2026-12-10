# Overture Maps base/infrastructure 횡단보도 점(class crossing, OSM highway=crossing) → raw/overture/crossings.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기.
# 사용: python3 scripts/fetch-overture-crossings.py [release]   다음: node scripts/build-seoul-crossings.mjs
import json, sys, os
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('class') == 'crossing'))
rows = []
for r in d.to_table(filter=f, columns=['bbox', 'source_tags']).to_pylist():
    b = r['bbox']; tg = dict(r['source_tags'] or [])
    rows.append([round((b['ymin'] + b['ymax']) / 2, 7), round((b['xmin'] + b['xmax']) / 2, 7), tg.get('crossing') or '', tg.get('crossing:markings') or ''])
rows.sort()
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'rows': rows}, open('raw/overture/crossings.json', 'w'))
print(len(rows), 'crossings')
