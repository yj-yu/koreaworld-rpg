# Overture Maps 건물 이름(서울 범위) 중 꼭대기 간판을 다는 이름(빌딩, 타워, 병원, 호텔 등) -> raw/overture/building-names.json
# 행: [lat, lon, name, height, floors]. lat, lon은 건물 외곽선에서 가장 긴 변의 가운데(외벽 위 점, 간판 배치기가 16m 안 외벽을 찾음)
# 출처: Overture Maps Foundation (ODbL, OpenStreetMap 기여자 포함). 쓰는 곳: scripts/add-overture-shops.mjs --buildings
# 사용: python3 scripts/fetch-overture-building-names.py [release]
import json, sys, time, os, re, math
import pyarrow.fs as pafs, pyarrow.dataset as ds
from shapely import wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
TOP = re.compile(r'(병원|호텔|빌딩|타워|프라자|플라자|웨딩홀|백화점|증권|컨벤션|교회)$|^.{2,4}은행$')
PUNCT = {0xb7: ',', 0x2013: '-', 0x2014: '-'}
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=buildings/type=building/', filesystem=s3, format='parquet')
f = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
t0 = time.time(); rows = []; n = 0
for b in d.to_batches(filter=f, columns=['names', 'height', 'num_floors', 'geometry']):
    for r in b.to_pylist():
        n += 1
        nm = ((r['names'] or {}).get('primary') or '').translate(PUNCT).strip()
        if not nm or not TOP.search(nm) or len(nm) > 12: continue
        g = wkb.loads(r['geometry'])
        poly = max(g.geoms, key=lambda p: p.area) if g.geom_type == 'MultiPolygon' else g
        if poly.geom_type != 'Polygon': continue
        c = list(poly.exterior.coords)
        best = max(range(len(c) - 1), key=lambda i: math.hypot((c[i + 1][0] - c[i][0]) * 88.2, c[i + 1][1] - c[i][1]))
        lon, lat = (c[best][0] + c[best + 1][0]) / 2, (c[best][1] + c[best + 1][1]) / 2
        rows.append([round(lat, 7), round(lon, 7), nm, r['height'], r['num_floors']])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'cols': ['lat', 'lon', 'name', 'height', 'floors'], 'rows': rows},
          open('raw/overture/building-names.json', 'w'), ensure_ascii=False)
print(n, 'buildings scanned,', len(rows), 'name boards in', round(time.time() - t0), 's')
