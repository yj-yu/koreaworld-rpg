# Overture Maps places 중 전국(남한) 공공 서비스 시설 좌표: 경찰서, 지구대 파출소, 소방서 안전센터, 병원, 보건소, 학교, 주민센터 읍면사무소, 시군구청, 도서관
# -> data/gov/overture-korea-services.json (전국 시정 시뮬레이션 research/seoulsim/governance-korea.mjs 입력)
# 출처: Overture Maps Foundation (CDLA-Permissive-2.0, 일부 OpenStreetMap 기여자 ODbL)
# 사용: python3 scripts/fetch-overture-korea-services.py [release]
import json, sys, time
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 124.5, 33.0, 132.0, 38.7
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S))
BAD = ('맞은편', '입구', '사거리', '삼거리', '정류장', '주차장', '버스', '앞')
EXCL_H = ('동물', '요양', '한방', '치과', '한의', '산부인과', '정신', '재활', '안과', '피부', '성형', '척추', '관절', '마음', '의원')
def kind(n, c):
    if n.endswith('경찰서'): return 'police_hq'
    if n.endswith('지구대') or n.endswith('파출소') or n.endswith('치안센터'): return 'police'
    if n.endswith('소방서') or n.endswith('안전센터') or n.endswith('119지역대'): return 'fire'
    if (n.endswith('시청') or n.endswith('군청') or n.endswith('구청')) and len(n) <= 7: return 'gu_office'
    if n.endswith('주민센터') or n.endswith('행정복지센터') or n.endswith('읍사무소') or n.endswith('면사무소'): return 'dong_office'
    if n.endswith('보건소') or n.endswith('보건지소') or n.endswith('보건진료소'): return 'health_center'
    if n.endswith('병원') or n.endswith('의료원'):
        if not any(k in n for k in EXCL_H) and ('hospital' in c): return 'hospital'
        return None
    if n.endswith('초등학교') or n.endswith('중학교') or n.endswith('고등학교'): return 'school'
    if n.endswith('도서관') and ('library' in c or '시립' in n or '구립' in n or '군립' in n or '공공' in n): return 'library'
    return None
rows = {}
sc = d.scanner(filter=f, columns=['names', 'taxonomy', 'basic_category', 'bbox'], batch_size=200000)
for b in sc.to_batches():
    for r in b.to_pylist():
        n = ((r['names'] or {}).get('primary') or '').strip()
        if not n or len(n) > 30 or any(k in n for k in BAD): continue
        t = r['taxonomy'] or {}; c = (t.get('primary') or r['basic_category'] or '') + ' ' + ' '.join(t.get('hierarchy') or [])
        k = kind(n, c)
        if not k: continue
        lon, lat = round((r['bbox']['xmin'] + r['bbox']['xmax']) / 2, 5), round((r['bbox']['ymin'] + r['bbox']['ymax']) / 2, 5)
        rows[(k, n, round(lat, 2), round(lon, 2))] = [k, lat, lon]
out = sorted(rows.values())
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'license': 'Overture Maps Foundation (CDLA-Permissive-2.0, OSM ODbL parts)', 'cols': ['kind', 'lat', 'lon'], 'rows': out},
          open('data/gov/overture-korea-services.json', 'w'), separators=(',', ':'))
from collections import Counter
print(len(out), Counter(x[0] for x in out))
