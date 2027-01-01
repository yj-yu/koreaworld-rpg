# Overture Maps transportation/segment road routes (OSM route relations: national roads, expressways) for Seoul
# -> raw/overture/road-routes.json {segments: [{net, ref, name, pts}]}
# Source: Overture Maps Foundation, OpenStreetMap contributors (ODbL). Anonymous pyarrow S3 read.
# Usage: python3 scripts/fetch-overture-road-routes.py [release]   next: node scripts/build-route-shields.mjs
import json, sys, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.41, 127.19, 37.72
NETS = ('KR:national', 'KR:expressway')
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
bb = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
seg = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=transportation/type=segment/', filesystem=s3, format='parquet')
tb = seg.to_table(filter=bb & (ds.field('subtype') == 'road'), columns=['geometry', 'routes'])
out = []
for g, rs in zip(tb.column('geometry').to_pylist(), tb.column('routes').to_pylist()):
    if not rs: continue
    keep = [r for r in rs if r.get('network') in NETS and r.get('ref')]
    if not keep: continue
    pts = [[round(x, 6), round(y, 6)] for x, y in wkb.loads(g).coords]
    for r in keep:
        out.append({'net': r['network'], 'ref': r['ref'], 'name': r.get('name') or '', 'pts': pts})
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'segments': out}, open('raw/overture/road-routes.json', 'w'), ensure_ascii=False)
print(len(out), 'route pieces')
