# Overture Maps buildings of South Korea that carry a name -> raw/overture/korea-building-names.json
# Every named building of the country, unfiltered: scripts/bake-regional-names.mjs decides which are block numbers and which are tower names.
# Source: Overture Maps Foundation, buildings theme, OpenStreetMap contributors (ODbL-1.0). Anonymous HTTPS, no key.
# Range: the "region" box of data/overture-korea-cores.json. The STAC index names the files that touch it, and only the row groups inside
# the box are read, so the 2.5 GB of parquet are not downloaded whole.
# Usage: python3 scripts/fetch-overture-korea-names.py [release]   (pip install pyarrow shapely fsspec aiohttp requests)
import io, json, os, sys, time
import fsspec, requests, shapely, shapely.wkb
import pyarrow.compute as pc, pyarrow.parquet as pq

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-12-16.0'
OUT = 'raw/overture/korea-building-names.json'
HTTP = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
W, S, E, N = json.load(open('data/overture-korea-cores.json'))['region']['bbox']
LIGHT = ['names', 'bbox']
FULL = ['id', 'names', 'height', 'num_floors', 'class', 'subtype', 'sources', 'geometry']


def korean(names):
    """The Korean name when the mapper gave one beside the primary name."""
    common = names.get('common') or []
    return next((v for k, v in (common.items() if isinstance(common, dict) else common) if k == 'ko'), None)


def inside(box):
    return box['xmin'] < E and box['xmax'] > W and box['ymin'] < N and box['ymax'] > S


def group_box(meta, i):
    """Extent of a row group from the statistics of its bbox columns."""
    g, out = meta.row_group(i), {}
    for c in range(g.num_columns):
        col = g.column(c)
        if col.path_in_schema.startswith('bbox.') and col.statistics:
            key = col.path_in_schema[5:]
            out[key] = col.statistics.min if key.endswith('min') else col.statistics.max
    return out


def named(table):
    """Indices of the rows with a primary name inside the range."""
    b = table['bbox'].combine_chunks()
    has = pc.is_valid(pc.struct_field(table['names'].combine_chunks(), 'primary'))
    hit = pc.and_(pc.less(b.field('xmin'), E), pc.greater(b.field('xmax'), W))
    hit = pc.and_(hit, pc.and_(pc.less(b.field('ymin'), N), pc.greater(b.field('ymax'), S)))
    return pc.indices_nonzero(pc.and_(has, hit))


def row(r):
    p = shapely.wkb.loads(r['geometry'])
    q = p.representative_point()
    return {'id': r['id'], 'name': r['names']['primary'].strip(), 'ko': korean(r['names']), 'h': r['height'], 'fl': r['num_floors'],
            'cls': r['class'], 'sub': r['subtype'], 'src': r['sources'][0]['dataset'], 'lat': round(q.y, 7), 'lon': round(q.x, 7)}


index = requests.get(f'https://stac.overturemaps.org/{REL}/collections.parquet', timeout=120)
index.raise_for_status()
items = pq.read_table(io.BytesIO(index.content), columns=['collection', 'assets', 'bbox']).to_pylist()
keys = [i['assets']['aws']['alternate']['s3']['href'].split('overturemaps-us-west-2/', 1)[1] for i in items if i['collection'] == 'building' and inside(i['bbox'])]
web, rows, t0 = fsspec.filesystem('https', client_kwargs={'trust_env': True}), [], time.time()
for key in keys:
    f = pq.ParquetFile(web.open(HTTP + key, block_size=4 << 20), pre_buffer=True)
    groups = [i for i in range(f.metadata.num_row_groups) if inside(group_box(f.metadata, i))]
    before = len(rows)
    for i in groups:
        at = named(f.read_row_group(i, columns=LIGHT))
        if len(at):
            rows += [row(r) for r in f.read_row_group(i, columns=FULL).take(at).to_pylist()]
    print(f'{key[-24:]}: {len(groups)} of {f.metadata.num_row_groups} row groups, {len(rows) - before} named, {time.time() - t0:.0f} s', flush=True)
rows.sort(key=lambda r: r['id'])
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open(OUT, 'w'), ensure_ascii=False)
print(len(rows), 'named buildings')
