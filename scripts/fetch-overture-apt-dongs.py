# Overture Maps buildings 중 이름에 'N동'(아파트 동 번호)이 있는 건물 대표점 → raw/overture/apt-dongs.json
# 출처: Overture Maps Foundation, OpenStreetMap 기여자 (ODbL). 아파트 벽 동 번호 글자(scripts/build-apt-dong-numbers.mjs)에 쓴다.
# 사용: python3 scripts/fetch-overture-apt-dongs.py [release]
import json, sys, time, os, re
import pyarrow.fs as pafs, pyarrow.dataset as ds
import shapely.wkb as wkb

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=buildings/type=building/', filesystem=s3, format='parquet')
f = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
rows = []
for r in d.to_table(filter=f, columns=['id', 'names', 'geometry']).to_pylist():
    n = (r['names'] or {}).get('primary') or ''
    m = re.search(r'(?:^|\s)(\d{1,4})동$', n.strip()) or re.fullmatch(r'(\d{1,4})동', n.strip())
    if not m: continue
    p = wkb.loads(r['geometry']).representative_point()
    rows.append({'id': r['id'], 'num': m.group(1), 'lat': round(p.y, 7), 'lon': round(p.x, 7)})
os.makedirs('raw/overture', exist_ok=True)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'rows': rows}, open('raw/overture/apt-dongs.json', 'w'))
print(len(rows), 'apartment buildings with dong numbers')
