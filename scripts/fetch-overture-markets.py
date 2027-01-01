# Seoul traditional markets (전통시장) by name from Overture Maps places -> public/data/market-gates-seoul.json
# Source: Overture Maps Foundation places (OpenStreetMap contributors and others, ODbL / CDLA). pyarrow anonymous S3 read.
# Keeps places whose primary name ends in 시장 with a market or shop category, drops wholesale, car, flea, night and
# fashion building markets, and markets drawn by hero models (public/data/seoul-markets.json). Same name within about 500 m is one market.
# The point is the market's place point, not its entrance: public/props-ext/market-gates-seoul.js estimates the entrances at run time.
# Use: /tmp/ov/bin/python scripts/fetch-overture-markets.py [release]
import json, re, sys
import pyarrow.fs as pafs, pyarrow.dataset as ds

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.76, 37.42, 127.19, 37.71
OK = {'shopping', 'market', 'farmers_market', '', 'food_and_beverage_store'}
BAD = re.compile('전시장|도매|매매|야시장|수산|농산물|중고|자동차|가구|공구|청과|꽃|축산|시장실|벼룩|어시장|한약|약령|^시장$|공판|플리|마켓|띵굴|평화시장')
HERO = {m['name'] for m in json.load(open('public/data/seoul-markets.json', encoding='utf-8'))} | {'경동시장', '서교시장', '신흥시장', '태릉시장'}  # 태릉시장: booths and pillars on 중랑역로, no arch over any way (public/markets/taereung.js). 서교시장: a building on Hongdae's Red Road, no arch over the street. 신흥시장: its gates are drawn by markets/haebangchon.js
# Place points that lie in another part of the city than the market of that name: (name, lat, lon) -> the mapped market, or None to leave it out.
WRONG = [('동부시장', 37.5938, 127.0773, None), # 면목동: flats and tyre shops there in road view of 2026-06, no arch
         ('구로시장', 37.5689, 126.977, None), ('인현시장', 37.515, 127.0166, None), ('정릉시장&마을인시장', 37.5803, 126.9848, None),
         ('독립문 영천시장', 37.5589, 126.9999, (37.5702, 126.9619))]  # OpenStreetMap way 303313567 (ODbL)
s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=places/type=place/', filesystem=s3, format='parquet')
f = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)
rows = []
for r in d.to_table(filter=f, columns=['names', 'basic_category', 'bbox']).to_pylist():
    n = ((r['names'] or {}).get('primary') or '').strip()
    if not n.endswith('시장') or len(n) > 12 or (r['basic_category'] or '') not in OK or BAD.search(n) or n in HERO: continue
    rows.append([n, round(r['bbox']['ymin'], 6), round(r['bbox']['xmin'], 6)])
moved = []
for n, la, lo in rows:
    to = next((w[3] for w in WRONG if w[0] == n and abs(w[1] - la) < .002 and abs(w[2] - lo) < .002), (la, lo))
    if to: moved.append([n, *to])
rows = sorted(moved)
out = []
for n, la, lo in rows:
    if any(o[0] == n and abs(o[1] - la) < .005 and abs(o[2] - lo) < .006 for o in out): continue
    out.append([n, la, lo])
J = {'src': f'Overture Maps places {REL} (ODbL), names ending in 시장', 'note': 'market place points, entrances estimated at run time', 'm': out}
open('public/data/market-gates-seoul.json', 'w', encoding='utf-8').write(json.dumps(J, ensure_ascii=False, separators=(',', ':')) + '\n')
print(len(out), 'markets')
