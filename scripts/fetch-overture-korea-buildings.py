# Overture Maps buildings(type=building) 중 서울 밖 지역 도심 표본 상자의 외곽선 -> 로컬 parquet (저장소 밖에 둠)
# 1) STAC 색인(collections.parquet)으로 상자와 겹치는 building 파일만 고른다 (2026-11-18.0 기준 한국은 2개, 약 1.0 GB)
# 2) 익명 HTTPS로 RAW_DIR에 내려받는다 (이미 있으면 건너뜀). 키, 로그인 없음
# 3) 로컬에서 상자 필터 후 출력 열: id, height, num_floors, class, subtype, ds(첫 출처 dataset), ring("lon,lat,..." 바깥 고리), bbox
# 출처: Overture Maps Foundation buildings theme (ODbL-1.0; OpenStreetMap contributors, Microsoft Global ML Building Footprints,
#   doi:10.5281/zenodo.8174931 East Asia building footprints CC BY 4.0 등)
# 사용: python3 -I scripts/fetch-overture-korea-buildings.py <RAW_DIR> <out.parquet> [boxes.json]
#   (pip install overturemaps 로 pyarrow, shapely가 함께 깔림; MIT, Apache-2.0, BSD)
import json, os, sys, time, urllib.request
from collections import Counter
import pyarrow as pa, pyarrow.parquet as pq, pyarrow.dataset as ds
import shapely

RAW, OUT = sys.argv[1], sys.argv[2]
BOX = json.load(open(sys.argv[3] if len(sys.argv) > 3 else 'data/overture-korea-cores.json'))
REL = BOX.get('release', '2026-11-18.0')
HTTP = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
os.makedirs(RAW, exist_ok=True)
t0 = time.time()

def get(url, dst):
    if os.path.exists(dst) and os.path.getsize(dst) > 0: return
    urllib.request.urlretrieve(url, dst + '.part'); os.replace(dst + '.part', dst)

idx = os.path.join(RAW, f'stac-{REL}.parquet')
get(f'https://stac.overturemaps.org/{REL}/collections.parquet', idx)
items = pq.read_table(idx, columns=['collection', 'assets', 'bbox']).to_pylist()
hit = lambda b, w, s, e, n: b['xmin'] < e and b['xmax'] > w and b['ymin'] < n and b['ymax'] > s
files = []
for it in items:
    if it['collection'] != 'building': continue
    if not any(hit(it['bbox'], *b['bbox']) for b in BOX['boxes']): continue
    href = it['assets']['aws']['alternate']['s3']['href']  # s3://overturemaps-us-west-2/release/...
    key = href.split('overturemaps-us-west-2/', 1)[1]
    dst = os.path.join(RAW, key.rsplit('/', 1)[1])
    get(HTTP + key, dst); files.append(dst)
print(f'{len(files)} building files, {sum(os.path.getsize(f) for f in files) / 1e9:.2f} GB', flush=True)

d = ds.dataset(sorted(files), format='parquet')
f = None
for b in BOX['boxes']:
    W, S, E, N = b['bbox']
    g = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
    f = g if f is None else (f | g)
f = f & ((ds.field('is_underground') != True) | ds.field('is_underground').is_null())
rows = {k: [] for k in ['id', 'height', 'num_floors', 'class', 'subtype', 'ds', 'ring', 'xmin', 'xmax', 'ymin', 'ymax']}
for batch in d.scanner(filter=f, columns=['id', 'height', 'num_floors', 'class', 'subtype', 'sources', 'geometry'], batch_size=100000).to_batches():
    if not batch.num_rows: continue
    geoms = shapely.from_wkb(batch.column('geometry').to_numpy(zero_copy_only=False))
    ids, hs, fl, cl, sb, src = (batch.column(c).to_pylist() for c in ['id', 'height', 'num_floors', 'class', 'subtype', 'sources'])
    for i, g in enumerate(geoms):
        if g is None: continue
        polys = [g] if g.geom_type == 'Polygon' else list(g.geoms) if g.geom_type == 'MultiPolygon' else []
        for k, p in enumerate(polys):
            c = p.exterior.coords
            if len(c) < 4: continue
            rows['id'].append(ids[i] if len(polys) == 1 else f'{ids[i]}#{k}')
            rows['height'].append(hs[i]); rows['num_floors'].append(fl[i]); rows['class'].append(cl[i]); rows['subtype'].append(sb[i])
            rows['ds'].append(((src[i] or [{}])[0] or {}).get('dataset'))
            rows['ring'].append(','.join(f'{v:.7f}' for xy in c for v in xy[:2]))
            x0, y0, x1, y1 = p.bounds
            rows['xmin'].append(x0); rows['xmax'].append(x1); rows['ymin'].append(y0); rows['ymax'].append(y1)
t = pa.table({k: rows[k] for k in ['id', 'height', 'num_floors', 'class', 'subtype', 'ds', 'ring']})
bb = pa.StructArray.from_arrays([pa.array(rows[k], pa.float64()) for k in ('xmin', 'xmax', 'ymin', 'ymax')], names=['xmin', 'xmax', 'ymin', 'ymax'])
t = t.append_column('bbox', bb).sort_by('id')
pq.write_table(t, OUT, compression='zstd')
print(json.dumps({'release': REL, 'rows': t.num_rows, 'out_bytes': os.path.getsize(OUT), 'sec': round(time.time() - t0),
                  'datasets': Counter(rows['ds']).most_common(8), 'with_height': sum(1 for h in rows['height'] if h), 'with_floors': sum(1 for h in rows['num_floors'] if h)}, ensure_ascii=False))
