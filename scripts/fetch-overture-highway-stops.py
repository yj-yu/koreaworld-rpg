# 전국 요금소 -> raw/overture/highway-stops.json (다음 단계는 node scripts/bake-highway-stops.mjs)
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). pyarrow 익명 S3 읽기.
#  tb: base/infrastructure class toll_booth (OSM barrier=toll_booth) 점, 이름
# 사용: python3 scripts/fetch-overture-highway-stops.py [release]
import json, sys, time, os
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('-') else '2026-11-18.0'
W, S, E, N = 124.48, 33.02, 131.97, 38.68
PUNCT = {0xb7: ',', 0x2013: '-', 0x2014: '-'}
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
bb = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
t0 = time.time()
di = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=base/type=infrastructure/', filesystem=s3, format='parquet')
tb = []
for r in di.to_table(filter=bb & (ds.field('class') == 'toll_booth'), columns=['names', 'geometry']).to_pylist():
    g = wkb.loads(r['geometry']).centroid
    tb.append({'nm': ((r['names'] or {}).get('primary') or '').translate(PUNCT), 'c': [round(g.x, 7), round(g.y, 7)]})
print(len(tb), 'toll booths', round(time.time() - t0), 's')
os.makedirs('raw/overture', exist_ok=True)
with open('raw/overture/highway-stops.json', 'w', encoding='utf-8') as f:
    json.dump({'release': REL, 'tb': tb}, f, ensure_ascii=False, separators=(',', ':'))
