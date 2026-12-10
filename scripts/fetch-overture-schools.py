# Overture Maps places 학교 점(초,중,고) -> data/places/overture-schools.json
# 출처: Overture Maps Foundation places (CDLA-Permissive-2.0, 일부 OpenStreetMap ODbL). pyarrow 익명 S3 읽기.
# NPC 일상(등하교 시간 학교 앞 아이들, 학생)에 쓴다. 사용: python3 scripts/fetch-overture-schools.py [release]
import json, sys, time, math
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
LV = {'elementary_school': 0, 'middle_school': 1, 'high_school': 2}
SUF = ('초등학교', '중학교', '고등학교')
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
     & ds.field('taxonomy', 'primary').isin(list(LV)))
tb = d.to_table(filter=f, columns=['names', 'taxonomy', 'bbox', 'confidence'])
rows = []
for r in sorted(tb.to_pylist(), key=lambda r: -(r['confidence'] or 0)):
    n = ((r['names'] or {}).get('primary') or '').strip().replace(',', ',')
    if not n.endswith(SUF):  # 학원, 교습소 등 제외
        continue
    lat, lon = round(r['bbox']['ymin'], 5), round(r['bbox']['xmin'], 5)
    if any(o[3] == n and abs(o[0] - lat) < .002 and abs(o[1] - lon) < .002 for o in rows):
        continue
    rows.append([lat, lon, LV[r['taxonomy']['primary']], n])
rows.sort()
json.dump({'source': f'Overture Maps places {REL} (CDLA-Permissive-2.0; contains OpenStreetMap data, ODbL)', 'fetched': time.strftime('%Y-%m-%d'),
           'fields': ['lat', 'lon', 'level 0 elementary 1 middle 2 high', 'name'], 'rows': rows},
          open('data/places/overture-schools.json', 'w'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(rows), Counter(r[2] for r in rows))
