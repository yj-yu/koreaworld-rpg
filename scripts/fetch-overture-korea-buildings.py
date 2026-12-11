# Overture Maps buildings(type=building) 중 서울 밖 남한 건물 외곽선 -> 로컬 parquet (저장소 밖에 둠)
# 1) STAC 색인(collections.parquet)으로 대상 범위와 겹치는 building 파일만 고른다
#    (2026-11-18.0 기준 남한 전역은 5개, 약 2.56 GB: 제주 남쪽, 남부, 백령도, 중부, 울릉도와 독도)
# 2) 익명 HTTPS로 RAW_DIR에 내려받는다 (이미 있으면 건너뜀). 키, 로그인 없음
# 3) 로컬에서 범위 필터 후 출력 열: id, height, num_floors, class, subtype, ds(첫 출처 dataset), ring("lon,lat,..." 바깥 고리), bbox,
#    gx, gz(외접 상자 중심의 매크로타일, 16 km). 타일 순, 그 안은 id 순으로 정렬해 타일별 읽기가 행 그룹을 건너뛰게 한다
# 4) --rm-raw: 다 쓴 원본 building 파일을 바로 지운다 (디스크 여유 확보)
# 범위: data/overture-korea-cores.json
#   "region"이 있으면 남한 규칙(위경도 상자, 군사분계선 꺾은선 남쪽, 일본 쪽 상자 제외, 서해 5도 상자 포함)으로 외접 상자 중심을 거른다
#   없으면 예전 방식대로 "boxes" 상자 합집합과 겹치는 건물
# 출처: Overture Maps Foundation buildings theme (ODbL-1.0; OpenStreetMap contributors, Microsoft Global ML Building Footprints,
#   doi:10.5281/zenodo.8174931 East Asia building footprints CC BY 4.0 등)
# 사용: python3 -I scripts/fetch-overture-korea-buildings.py <RAW_DIR> <out.parquet> [cores.json] [--rm-raw]
#   (pip install overturemaps duckdb 로 pyarrow, shapely, duckdb가 함께 깔림; MIT, Apache-2.0, BSD)
import json, math, os, sys, time, urllib.request
from collections import Counter
import pyarrow as pa, pyarrow.parquet as pq, pyarrow.dataset as ds
import shapely

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
RM_RAW = '--rm-raw' in sys.argv
RAW, OUT = ARGS[0], ARGS[1]
CFG = json.load(open(ARGS[2] if len(ARGS) > 2 else 'data/overture-korea-cores.json'))
REL = CFG.get('release', '2026-11-18.0')
REGION = CFG.get('region')
HTTP = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
O_LAT, O_LON = 37.5665, 126.9780
KX, KZ = 111320 * math.cos(O_LAT * math.pi / 180), 110950
TILE = 500 * 32
os.makedirs(RAW, exist_ok=True)
t0 = time.time()

# patch-korea-buildings-overture.mjs inRegion()과 같은 규칙
def in_region(lon, lat):
    W, S, E, N = REGION['bbox']
    if not (W <= lon <= E and S <= lat <= N): return False
    if any(w <= lon <= e and s <= lat <= n for w, s, e, n in REGION['keep']): return True
    if any(w <= lon <= e and s <= lat <= n for w, s, e, n in REGION['drop']): return False
    L = REGION['mdl']
    for (x0, y0), (x1, y1) in zip(L, L[1:]):
        if x0 <= lon <= x1: return lat < y0 + (y1 - y0) * (lon - x0) / (x1 - x0)
    return True

AREAS = [REGION['bbox']] if REGION else [b['bbox'] for b in CFG['boxes']]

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
    if not any(hit(it['bbox'], *b) for b in AREAS): continue
    href = it['assets']['aws']['alternate']['s3']['href']  # s3://overturemaps-us-west-2/release/...
    key = href.split('overturemaps-us-west-2/', 1)[1]
    dst = os.path.join(RAW, key.rsplit('/', 1)[1])
    get(HTTP + key, dst); files.append(dst)
print(f'{len(files)} building files, {sum(os.path.getsize(f) for f in files) / 1e9:.2f} GB', flush=True)

d = ds.dataset(sorted(files), format='parquet')
f = None
for W, S, E, N in AREAS:
    g = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
    f = g if f is None else (f | g)
f = f & ((ds.field('is_underground') != True) | ds.field('is_underground').is_null())
COLS = ['id', 'height', 'num_floors', 'class', 'subtype', 'ds', 'ring']
SCHEMA = pa.schema([('id', pa.string()), ('height', pa.float64()), ('num_floors', pa.int32()), ('class', pa.string()), ('subtype', pa.string()),
                    ('ds', pa.string()), ('ring', pa.string()),
                    ('bbox', pa.struct([('xmin', pa.float64()), ('xmax', pa.float64()), ('ymin', pa.float64()), ('ymax', pa.float64())])),
                    ('gx', pa.int32()), ('gz', pa.int32())])
tmp = OUT + '.unsorted.parquet'
wr = pq.ParquetWriter(tmp, SCHEMA, compression='zstd')
dsc, nh, nf, nrows = Counter(), 0, 0, 0
for batch in d.scanner(filter=f, columns=['id', 'height', 'num_floors', 'class', 'subtype', 'sources', 'geometry'], batch_size=100000).to_batches():
    if not batch.num_rows: continue
    geoms = shapely.from_wkb(batch.column('geometry').to_numpy(zero_copy_only=False))
    ids, hs, fl, cl, sb, src = (batch.column(c).to_pylist() for c in ['id', 'height', 'num_floors', 'class', 'subtype', 'sources'])
    rows = {k: [] for k in COLS + ['xmin', 'xmax', 'ymin', 'ymax', 'gx', 'gz']}
    for i, g in enumerate(geoms):
        if g is None: continue
        polys = [g] if g.geom_type == 'Polygon' else list(g.geoms) if g.geom_type == 'MultiPolygon' else []
        for k, p in enumerate(polys):
            c = p.exterior.coords
            if len(c) < 4: continue
            x0, y0, x1, y1 = p.bounds
            if REGION and not in_region((x0 + x1) / 2, (y0 + y1) / 2): continue
            rows['id'].append(ids[i] if len(polys) == 1 else f'{ids[i]}#{k}')
            rows['height'].append(hs[i]); rows['num_floors'].append(fl[i]); rows['class'].append(cl[i]); rows['subtype'].append(sb[i])
            rows['ds'].append(((src[i] or [{}])[0] or {}).get('dataset'))
            rows['ring'].append(','.join(f'{v:.7f}' for xy in c for v in xy[:2]))
            rows['xmin'].append(x0); rows['xmax'].append(x1); rows['ymin'].append(y0); rows['ymax'].append(y1)
            cx, cz = ((x0 + x1) / 2 - O_LON) * KX, -((y0 + y1) / 2 - O_LAT) * KZ
            rows['gx'].append(math.floor(cx / TILE)); rows['gz'].append(math.floor(cz / TILE))
    if not rows['id']: continue
    dsc.update(rows['ds']); nh += sum(1 for h in rows['height'] if h); nf += sum(1 for h in rows['num_floors'] if h); nrows += len(rows['id'])
    bb = pa.StructArray.from_arrays([pa.array(rows[k], pa.float64()) for k in ('xmin', 'xmax', 'ymin', 'ymax')], names=['xmin', 'xmax', 'ymin', 'ymax'])
    wr.write_table(pa.table({**{k: rows[k] for k in COLS}, 'bbox': bb, 'gx': rows['gx'], 'gz': rows['gz']}, schema=SCHEMA))
wr.close()
print(f'{nrows} rows scanned in {round(time.time() - t0)}s', flush=True)
if RM_RAW:
    for p in files: os.remove(p)
    print(f'removed {len(files)} raw files', flush=True)
import duckdb
con = duckdb.connect()
con.execute("SET threads=8; SET memory_limit='4GB'; SET preserve_insertion_order=false")
con.execute(f"COPY (SELECT * FROM read_parquet('{tmp}') ORDER BY gz, gx, id) TO '{OUT}' (FORMAT parquet, COMPRESSION zstd, ROW_GROUP_SIZE 50000)")
os.remove(tmp)
print(json.dumps({'release': REL, 'rows': nrows, 'out_bytes': os.path.getsize(OUT), 'sec': round(time.time() - t0),
                  'datasets': dsc.most_common(8), 'with_height': nh, 'with_floors': nf}, ensure_ascii=False))
