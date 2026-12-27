# Overture Maps places(상점,식당,카페,병원 등 점) 서울 범위 -> raw/overture/places.json
# 출처: Overture Maps Foundation (CDLA Permissive 2.0, 일부 ODbL), pyarrow 익명 S3 읽기
# 쓰는 곳: scripts/add-overture-shops.mjs (상가정보 간판 자료가 한 주소에 4개까지만 남은 건물을 보충)
# 사용: python3 scripts/fetch-overture-places.py [release] [korea]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
ALL = 'korea' in sys.argv[2:]  # 전국: raw/overture/places-korea.json (scripts/build-regional-shops.mjs)
W, S, E, N = (124.4, 33.0, 131.9, 38.7) if ALL else (126.76, 37.42, 127.19, 37.71)
OUT = 'raw/overture/places-korea.json' if ALL else 'raw/overture/places.json'
PUNCT = {0xb7: ',', 0x2013: '-', 0x2014: '-'}
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/', filesystem=s3, format='parquet')
f = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S) & (ds.field('confidence') >= 0.5)
t0 = time.time()
tb = d.to_table(filter=f, columns=['names', 'basic_category', 'confidence', 'bbox', 'operating_status'])
rows = []
for r in tb.to_pylist():
    nm = ((r['names'] or {}).get('primary') or '').translate(PUNCT)  # 저장소 규칙: 가운뎃점, 긴 줄표 금지
    if not nm or r['operating_status'] in ('permanently_closed', 'temporarily_closed'): continue
    b = r['bbox']
    rows.append([round((b['ymin'] + b['ymax']) / 2, 7), round((b['xmin'] + b['xmax']) / 2, 7), r['basic_category'] or '', nm, round(r['confidence'], 2)])
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'cols': ['lat', 'lon', 'cat', 'name', 'conf'], 'rows': rows},
          open(OUT, 'w'), ensure_ascii=False)
print(len(rows), 'rows in', round(time.time() - t0), 's')
