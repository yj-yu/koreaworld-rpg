# NPC 생활 장면 자리 (Overture Maps places) -> data/places/overture-npc-scenes.json
#   cv: 편의점, lu: 식당 밀집 거리의 식당 (100m 칸에 식당 6곳 이상인 칸에서 신뢰도 높은 순 2곳),
#   mk: 이름이 '시장'으로 끝나는 시장 (전시장, 주차장 등 제외) 과 farmers/flea market, ch: 교회, 성당 (0), 절 (1)
# 좌표는 정수 [lat*1e5 - 3742000, lon*1e5 - 12676000] 를 이어 붙인 평평한 배열. 출처: Overture Maps (CDLA-Permissive-2.0, OSM ODbL 포함)
# 사용: python3 scripts/fetch-overture-npc-scenes.py [release]
import json, sys, time, collections
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/', filesystem=s3, format='parquet')
f = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
rows = d.to_table(filter=f, columns=['taxonomy', 'names', 'bbox', 'confidence']).to_pylist()
q = lambda r: [round(r['bbox']['ymin'] * 1e5) - 3742000, round(r['bbox']['xmin'] * 1e5) - 12676000]
cat = lambda r: (r['taxonomy'] or {}).get('primary') or ''
nm = lambda r: ((r['names'] or {}).get('primary') or '').strip()
conf = lambda r: r['confidence'] or 0
CH = {'christian_place_of_worship', 'roman_catholic_place_of_worship', 'baptist_place_of_worship', 'protestant_place_of_worship', 'anglican_or_episcopal_place_of_worship', 'pentecostal_place_of_worship'}
NOT_MK = ('전시장', '주차장', '도시장', '대리점')
out = {'cv': [], 'lu': [], 'mk': [], 'ch': []}
cells = collections.defaultdict(list)
for r in rows:
    c, n = cat(r), nm(r)
    if conf(r) < .5: continue
    if c == 'convenience_store': out['cv'] += q(r)
    elif c.endswith('restaurant'): cells[(int(r['bbox']['ymin'] * 900), int(r['bbox']['xmin'] * 1130))].append(r)
    elif c in ('farmers_market', 'flea_market') or (n.endswith('시장') and not n.endswith(NOT_MK) and 'marketing' not in c and 'agency' not in c): out['mk'] += q(r)
    elif c in CH: out['ch'] += q(r) + [0]
    elif c == 'buddhist_place_of_worship': out['ch'] += q(r) + [1]
for v in cells.values():
    if len(v) >= 6:
        for r in sorted(v, key=conf, reverse=True)[:2]: out['lu'] += q(r)
out.update(source=f'Overture Maps places {REL} (CDLA-Permissive-2.0; contains OpenStreetMap data, ODbL)', fetched=time.strftime('%Y-%m-%d'))
json.dump(out, open('data/places/overture-npc-scenes.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print({k: len(v) // (3 if k == 'ch' else 2) for k, v in out.items() if isinstance(v, list)})
