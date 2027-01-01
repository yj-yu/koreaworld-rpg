# Overture Maps buildings next to shops that stand on no chunk building -> JSON for add-seoul-gap-buildings.mjs --shops=<json>
# 1) node scripts/audit-shops-without-buildings.mjs --json --min=1 > /tmp/orph.json   (orphan shop clusters, local x/z)
# 2) python3 -I scripts/fetch-overture-shop-gap-buildings.py /tmp/orph.json /tmp/ov_near.json [release]
#    reads the Seoul box of the buildings theme anonymously from the public S3 bucket (about 30 s, 58 MB in memory), keeps buildings
#    whose bbox comes within 30 m of an orphan shop, writes [{id, h, f, c, s, src, P: [x, z, ...]}] in game coordinates
# 3) node scripts/add-seoul-gap-buildings.mjs --shops=/tmp/ov_near.json   (all the gap rules apply; heights estimated when missing)
# Source: Overture Maps Foundation buildings theme (ODbL-1.0; OpenStreetMap contributors, Microsoft/Google ML footprints, see sources)
import json, sys
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

ORPH, OUT = sys.argv[1], sys.argv[2]
REL = sys.argv[3] if len(sys.argv) > 3 else '2026-11-18.0'
W, S, E, N, R = 126.76, 37.42, 127.19, 37.71, 30.0
O = {'lat': 37.5665, 'lon': 126.978, 'kx': 88237.38, 'kz': 110950}
G = {}
for c in json.load(open(ORPH))['clusters']: G.setdefault((int(c['x'] // 100), int(c['z'] // 100)), []).append((c['x'], c['z']))
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=buildings/type=building/', filesystem=s3, format='parquet')
f = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
out = []
for r in d.to_table(filter=f, columns=['id', 'height', 'num_floors', 'class', 'subtype', 'sources', 'geometry']).to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda q: q.area)
    if g.geom_type != 'Polygon': continue
    P = [(round((x - O['lon']) * O['kx'], 1), round(-(y - O['lat']) * O['kz'], 1)) for x, y in list(g.exterior.coords)[:-1]]
    xs = [p[0] for p in P]; zs = [p[1] for p in P]
    x0, x1, z0, z1 = min(xs) - R, max(xs) + R, min(zs) - R, max(zs) + R
    if not any(x0 <= x <= x1 and z0 <= z <= z1 for i in range(int(x0 // 100), int(x1 // 100) + 1) for j in range(int(z0 // 100), int(z1 // 100) + 1) for x, z in G.get((i, j), [])): continue
    out.append({'id': r['id'], 'h': r['height'], 'f': r['num_floors'], 'c': r['class'], 's': r['subtype'], 'src': (r['sources'] or [{}])[0].get('dataset'), 'P': [v for p in P for v in p]})
out.sort(key=lambda o: o['id'])
json.dump(out, open(OUT, 'w'))
print(len(out), 'buildings near', sum(len(v) for v in G.values()), 'orphan shop spots')
