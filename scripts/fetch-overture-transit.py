# Overture Maps base/infrastructure 대중교통 시설 점(버스정류장, 따릉이 대여소, 지하철역) → raw/overture/transit.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기(duckdb 확장 불필요).
# 사용: python3 scripts/fetch-overture-transit.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds, pyarrow.compute as pc

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
KEEP = {'bus_stop', 'bicycle_rental', 'subway_station', 'railway_station'}
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & ds.field('class').isin(list(KEEP)))
t0 = time.time()
tb = d.to_table(filter=f, columns=['id', 'class', 'names', 'source_tags', 'bbox'])
rows = []
for r in tb.to_pylist():
    b = r['bbox']; tags = dict(r['source_tags'] or [])
    rows.append({
        'id': r['id'], 'class': r['class'], 'name': ((r['names'] or {}).get('primary') or '').replace('\u00b7', ',') or None,  # 저장소 규칙: 가운뎃점 금지
        'lat': round((b['ymin'] + b['ymax']) / 2, 7), 'lon': round((b['xmin'] + b['xmax']) / 2, 7),
        'ref': tags.get('ref') or tags.get('local_ref'), 'network': tags.get('network'), 'operator': tags.get('operator'),
        'subway': tags.get('subway'), 'station': tags.get('station'),
    })
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows},
          open('raw/overture/transit.json', 'w'), ensure_ascii=False)
from collections import Counter
print(len(rows), 'rows in', round(time.time() - t0), 's', dict(Counter(r['class'] for r in rows)))
