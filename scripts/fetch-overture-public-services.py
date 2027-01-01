# Overture Maps places 중 서울 근처 공공 서비스 시설: 경찰서, 지구대, 파출소, 구청, 주민센터(행정복지센터), 보건소, 공공도서관
# -> data/gov/overture-public-services.json (정부 시뮬레이션 research/seoulsim/governance.mjs 입력)
# 출처: Overture Maps Foundation (CDLA-Permissive-2.0, 일부 OpenStreetMap 기여자 ODbL)
# 사용: python3 scripts/fetch-overture-public-services.py [release]
import json, sys, time
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S))
def kind(n, c):
    if n.endswith('경찰서'): return 'police_hq'
    if n.endswith('지구대') or n.endswith('파출소') or n.endswith('치안센터'): return 'police'
    if n.endswith('구청') and len(n) <= 6: return 'gu_office'
    if n.endswith('주민센터') or n.endswith('행정복지센터'): return 'dong_office'
    if n.endswith('보건소') or n.endswith('보건지소'): return 'health_center'
    if n.endswith('도서관') and ('구립' in n or '시립' in n or '공공' in n or 'library' in c): return 'library'
    return None
rows = []
for r in d.to_table(filter=f, columns=['names', 'taxonomy', 'basic_category', 'bbox', 'confidence']).to_pylist():
    t = r['taxonomy'] or {}; c = (t.get('primary') or r['basic_category'] or '') + ' ' + ' '.join(t.get('hierarchy') or [])
    n = ((r['names'] or {}).get('primary') or '').strip()
    if not n or '맞은편' in n or '입구' in n or '앞' == n[-1:]: continue
    k = kind(n, c)
    if not k: continue
    lon, lat = round((r['bbox']['xmin'] + r['bbox']['xmax']) / 2, 6), round((r['bbox']['ymin'] + r['bbox']['ymax']) / 2, 6)
    rows.append([k, n, lat, lon])
rows = sorted({(x[0], x[1]): x for x in rows}.values())
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'license': 'Overture Maps Foundation (CDLA-Permissive-2.0, OSM ODbL parts)', 'cols': ['kind', 'name', 'lat', 'lon'], 'rows': rows},
          open('data/gov/overture-public-services.json', 'w'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(rows), Counter(x[0] for x in rows))
