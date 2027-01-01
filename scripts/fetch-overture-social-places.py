# Overture Maps places near Seoul used by the social problem lab (research/seoulsim/social.mjs):
# 119 safety centres and fire stations, senior centres (경로당, 노인복지관), welfare centres, bank branches,
# pharmacies, pediatric clinics, daycare centres and kindergartens, hospitals with emergency rooms (name based).
# -> data/social/overture-social-places.json
# Source: Overture Maps Foundation (CDLA-Permissive-2.0, parts OpenStreetMap contributors ODbL)
# Usage: python3 scripts/fetch-overture-social-places.py [release]   (needs pyarrow: uv venv /tmp/ovenv; uv pip install pyarrow)
import json, sys, time
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/', filesystem=s3, format='parquet')
f = ((ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S))
BANKS = ('은행', '농협', '새마을금고', '신협', '우체국')
def kind(n, c):
    if n.endswith('안전센터') and '119' in n or n.endswith('소방서') or n.endswith('119안전센터'): return 'fire'
    if '경로당' in n or n.endswith('노인정') or n.endswith('노인회') or '노인복지관' in n or '노인종합복지관' in n or '시니어' in n and '센터' in n or '노인복지센터' in n: return 'senior'
    if n.endswith('복지관') or '종합사회복지관' in n: return 'welfare'
    if n.endswith('지점') and any(b in n for b in BANKS) or (n.endswith('우체국') and len(n) <= 10) or c.startswith('bank'): return 'bank'
    if n.endswith('약국') or c.startswith('pharmacy'): return 'pharmacy'
    if (n.endswith('어린이집') or n.endswith('유치원') or c.startswith('child_care') or c.startswith('preschool') or c.startswith('kindergarten')) and '학원' not in n: return 'childcare'
    if any(x in n for x in ('치과', '한의원', '조리원')): return None
    if '소아' in n and ('의원' in n or '과' in n or '병원' in n) or c.startswith('pediatric'): return 'pediatric'
    if ('응급의료센터' in n or n.endswith('응급실')) and '이송' not in n: return 'er'
    return None
rows = []
for r in d.to_table(filter=f, columns=['names', 'taxonomy', 'basic_category', 'bbox', 'confidence']).to_pylist():
    t = r['taxonomy'] or {}; c = (t.get('primary') or r['basic_category'] or '') + ' ' + ' '.join(t.get('hierarchy') or [])
    n = ((r['names'] or {}).get('primary') or '').strip()
    if not n or '맞은편' in n or '입구' in n or '앞' == n[-1:] or '동물' in n: continue
    k = kind(n, c)
    if not k: continue
    lon, lat = round((r['bbox']['xmin'] + r['bbox']['xmax']) / 2, 6), round((r['bbox']['ymin'] + r['bbox']['ymax']) / 2, 6)
    rows.append([k, n, lat, lon])
rows = sorted({(x[0], x[1], round(x[2], 3), round(x[3], 3)): x for x in rows}.values())
json.dump({'release': REL, 'fetched': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'license': 'Overture Maps Foundation (CDLA-Permissive-2.0, OSM ODbL parts)', 'cols': ['kind', 'name', 'lat', 'lon'], 'rows': rows},
          open('data/social/overture-social-places.json', 'w'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(rows), Counter(x[0] for x in rows))
