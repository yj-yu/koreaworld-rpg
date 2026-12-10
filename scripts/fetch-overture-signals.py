# Overture Maps base/infrastructure 신호등 점(OSM highway=traffic_signals, crossing=traffic_signals) -> raw/overture/signals.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기.
# 서울시 교차로,횡단보도 엑셀에 빠진 신호 교차로를 채우는 데 씁니다 (scripts/build-osm-signal-gaps.mjs).
# 사용: python3 scripts/fetch-overture-signals.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & ds.field('class').isin(['traffic_signals', 'crossing']))
t0 = time.time()
rows = []
for r in d.to_table(filter=f, columns=['class', 'source_tags', 'bbox']).to_pylist():
    t = dict(r['source_tags'] or [])
    if r['class'] == 'crossing' and t.get('crossing') != 'traffic_signals' and t.get('crossing:signals') != 'yes':
        continue
    b = r['bbox']
    rows.append([1 if r['class'] == 'traffic_signals' else 0, round((b['ymin'] + b['ymax']) / 2, 7), round((b['xmin'] + b['xmax']) / 2, 7)])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'cols': ['isSignalNode', 'lat', 'lon'], 'rows': rows},
          open('raw/overture/signals.json', 'w'))
print(len(rows), 'rows in', round(time.time() - t0), 's')
