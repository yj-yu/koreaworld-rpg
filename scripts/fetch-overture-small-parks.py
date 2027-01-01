# Seoul small parks (children's and neighbourhood parks, 300 to 30,000 m2) from Overture Maps land use -> public/data/seoul-small-parks.json
# Source: Overture Maps Foundation base land_use, subtype park, class park (OpenStreetMap contributors, ODbL). pyarrow anonymous S3 read.
# Leaves out parks that overlap the six big parks drawn by src/props/park-props.js (public/data/seoul-park-boundaries.json).
# Rings are simplified to 1.5 m and stored as local metres [x, z] (manifest origin) rounded to 1 m. What stands inside
# (pergola, exercise yard, benches, edge trees) is placed at run time by public/props-ext/small-parks-seoul.js and is an estimate.
# Use: /tmp/ov/bin/python scripts/fetch-overture-small-parks.py [release]
import json, sys
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb
from shapely.geometry import Point, Polygon
from shapely.ops import transform

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
# manifest origin (public/chunks/manifest.json origin)
O = {'lat': 37.5665, 'lon': 126.978, 'kx': 88237.38, 'kz': 110950}
loc = lambda x, y, z=None: ((x - O['lon']) * O['kx'], -(y - O['lat']) * O['kz'])
big = [transform(loc, Polygon([(p[1], p[0]) for p in r])) for p in json.load(open('public/data/seoul-park-boundaries.json', encoding='utf-8'))['parks'] for r in p['rings']]
# unnamed outlines that are the garden of a building; small-parks-seoul.js keeps exercise yards out of them by name
GARDENS = [('서울시립 남서울미술관', 127, 10020)]
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=land_use/', filesystem=s3, format='parquet')
f = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S) & (ds.field('subtype') == 'park') & (ds.field('class') == 'park')
out = []
for r in d.to_table(filter=f, columns=['id', 'names', 'geometry']).to_pylist():
    g = wkb.loads(r['geometry'])
    if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda q: q.area)
    if g.geom_type != 'Polygon': continue
    g = transform(loc, Polygon(g.exterior.coords))
    if not (300 <= g.area <= 30000) or any(g.intersects(b) for b in big): continue
    s = g.simplify(1.5)
    if s.geom_type != 'Polygon' or s.is_empty: continue
    pts = [v for p in list(s.exterior.coords)[:-1] for v in (round(p[0]), round(p[1]))]
    name = (r['names'] or {}).get('primary') or next((n for n, x, z in GARDENS if s.contains(Point(x, z))), '')
    out.append([name, round(g.area), pts, r['id']])
out.sort(key=lambda o: o[3])
J = {'src': f'Overture Maps base land_use park {REL} (OpenStreetMap contributors, ODbL)', 'note': 'park outlines only; furniture inside is estimated at run time', 'p': [o[:3] for o in out]}
open('public/data/seoul-small-parks.json', 'w', encoding='utf-8').write(json.dumps(J, ensure_ascii=False, separators=(',', ':')) + '\n')
print(len(out), 'parks')
