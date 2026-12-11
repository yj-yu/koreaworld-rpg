# Overture Maps base/infrastructure 버스정류장 이름, 정류장 번호(ref), 노선 번호(route_ref) → raw/overture/bus-boards.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기.
# 사용: python3 scripts/fetch-overture-bus-boards.py [release] [--korea]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

# --korea: 대한민국 전체 -> raw/overture/bus-boards-korea.json
KOREA = '--korea' in sys.argv
args = [a for a in sys.argv[1:] if not a.startswith('--')]
REL = args[0] if args else '2026-11-18.0'
W, S, E, N = (124.48, 33.02, 131.97, 38.68) if KOREA else (126.76, 37.42, 127.19, 37.71)
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & (ds.field('class') == 'bus_stop'))
t0 = time.time()
rows = []
for r in d.to_table(filter=f, columns=['id', 'geometry', 'names', 'source_tags']).to_pylist():
    g = wkb.loads(r['geometry']); t = dict(r['source_tags'] or [])
    p = g if g.geom_type == 'Point' else g.centroid
    nm = ((r['names'] or {}).get('primary') or '').replace(',', '.')
    rows.append({'id': r['id'], 'lon': round(p.x, 7), 'lat': round(p.y, 7), 'name': nm, 'ref': t.get('ref'), 'routes': t.get('route_ref'), **({'shelter': t.get('shelter')} if KOREA else {})})
rows.sort(key=lambda r: r['id'])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open('raw/overture/bus-boards-korea.json' if KOREA else 'raw/overture/bus-boards.json', 'w'))
print(len(rows), 'stops,', sum(1 for r in rows if r['routes']), 'with routes,', sum(1 for r in rows if r['ref']), 'with ref in', round(time.time() - t0), 's')
