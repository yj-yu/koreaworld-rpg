# Overture Maps places 중 서울 근처 병원(응급실 있는 곳 우선)과 소방서 → public/data/seoul-emergency.json
# 출처: Overture Maps Foundation (CDLA-Permissive-2.0, 일부 OpenStreetMap 기여자 ODbL). 구급 이송, 화재 출동 임무(public/carjack)가 쓴다.
# 사용: python3 scripts/fetch-overture-emergency.py [release]
import json, sys, time
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S))
H, F = [], []
for r in d.to_table(filter=f, columns=['names', 'taxonomy', 'basic_category', 'bbox', 'confidence']).to_pylist():
    t = r['taxonomy'] or {}; c = t.get('primary') or r['basic_category'] or ''; hi = ' '.join(t.get('hierarchy') or [])
    n = ((r['names'] or {}).get('primary') or '').strip()
    if not n: continue
    lon, lat = round((r['bbox']['xmin'] + r['bbox']['xmax']) / 2, 6), round((r['bbox']['ymin'] + r['bbox']['ymax']) / 2, 6)
    if ('hospital' in c or 'hospital' in hi) and ('병원' in n or '의료원' in n) and not any(k in n for k in ('동물', '요양', '한방', '치과', '한의', '여성', '산부인과', '정신', '재활', '안과', '피부', '성형', '소아', '척추', '관절', '마음')) and (r['confidence'] or 0) >= 0.5:
        H.append([n, lat, lon])
    elif ('소방서' in n or '안전센터' in n or '안전센타' in n) and '맞은편' not in n:
        F.append([n, lat, lon])
dedup = lambda a: list({x[0]: x for x in a}.values())
H, F = dedup(H), dedup(F)
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'license': 'Overture Maps Foundation (CDLA-Permissive-2.0, OSM ODbL parts)', 'cols': ['name', 'lat', 'lon'], 'hospitals': H, 'fire': F},
          open('public/data/seoul-emergency.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(H), 'hospitals', len(F), 'fire')
