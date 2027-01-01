# Raw rows for scripts/nature/hill-walks.mjs: deck walks (the parts of foot ways flagged as bridge), rest pavilions, springs, viewpoints, trail boards, guide posts and benches in and round Seoul.
#   Source: Overture Maps Foundation, transportation, base infrastructure and buildings (all hold OpenStreetMap data, ODbL 1.0).
# Usage: python3 scripts/nature/hill-walks.py [release] > raw.json      (needs pyarrow and shapely)
import json, sys
import pyarrow.fs as pafs, pyarrow.dataset as ds
from shapely import wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
O = json.load(open('public/chunks/manifest.json'))['origin']
xz = lambda x, y: [round((x - O['lon']) * O['kx'], 1), round(-(y - O['lat']) * O['kz'], 1)]
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
def rows(kind, cols, cls):
    d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme={kind}/', filesystem=s3, format='parquet')
    b = lambda k: ds.field('bbox', k)
    return d.to_table(filter=(b('xmin') < E) & (b('xmax') > W) & (b('ymin') < N) & (b('ymax') > S) & ds.field('class').isin(cls), columns=cols).to_pylist()
name = lambda r: ((r['names'] or {}).get('primary') or '').strip()
out = {'release': REL, 'decks': [], 'pavilions': [], 'points': []}
for r in rows('transportation/type=segment', ['class', 'names', 'road_flags', 'geometry'], ['footway', 'path', 'steps', 'pedestrian']):
    # the flag covers a share of the segment, from .. to
    cut = [v.get('between') or [0, 1] for v in r['road_flags'] or [] if 'is_bridge' in v['values']]
    if cut: out['decks'].append([r['class'], name(r), [xz(*p) for p in wkb.loads(r['geometry']).coords], cut])
for r in rows('buildings/type=building', ['class', 'names', 'geometry'], ['shelter', 'pavilion', 'roof']):
    g = wkb.loads(r['geometry'])
    if g.geom_type == 'Polygon':
        out['pavilions'].append([r['class'], name(r), xz(g.centroid.x, g.centroid.y), [xz(*p) for p in g.exterior.coords[:-1]]])
for r in rows('base/type=infrastructure', ['class', 'names', 'source_tags', 'geometry'], ['drinking_water', 'viewpoint', 'information', 'bench']):
    g, t = wkb.loads(r['geometry']).centroid, dict(r['source_tags'] or [])
    out['points'].append([r['class'], name(r) or t.get('operator', ''), xz(g.x, g.y), t.get('information') or t.get('direction') or t.get('backrest') or ''])
json.dump(out, sys.stdout, ensure_ascii=False)
