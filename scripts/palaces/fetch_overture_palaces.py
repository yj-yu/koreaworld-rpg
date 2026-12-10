"""Overture Maps(ODbL, OSM 유래) 서울 궁궐 일대 건물 footprint와 담장 선을 data/palaces/overture-palaces.json으로 추출.

사용: python3 scripts/palaces/fetch_overture_palaces.py [release]
의존: pyarrow, shapely (S3 익명 접근, HTTPS_PROXY 있으면 사용)
출처 표기: Overture Maps Foundation, OpenStreetMap contributors (ODbL).
"""
import json, os, sys
import pyarrow.fs as pafs
import pyarrow.parquet as pq
import shapely.wkb as WKB
from shapely.geometry import Polygon, LineString
from shapely.ops import unary_union
from concurrent.futures import ThreadPoolExecutor

REL = sys.argv[1] if len(sys.argv) > 1 else '2026-11-18.0'
W, S, E, N = 126.962, 37.562, 127.000, 37.590
BBOX = (W, S, E, N)
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'palaces', 'overture-palaces.json')
REG = json.load(open(os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'palaces', 'regions.json')))
AREA = unary_union([Polygon([(lo, la) for la, lo in v]) for v in REG.values()]).buffer(0.0004)
# 궁역 전체를 덮는 bbox (봉은사처럼 강남 쪽 궁역이 있어도 받도록)
_b = AREA.bounds
W, S, E, N = min(W, _b[0]), min(S, _b[1]), max(E, _b[2]), max(N, _b[3])
BBOX = (W, S, E, N)
kw = dict(anonymous=True, region='us-west-2')
if os.environ.get('HTTPS_PROXY'): kw['proxy_options'] = os.environ['HTTPS_PROXY']
fs = pafs.S3FileSystem(**kw)


def parts(theme):
    W, S, E, N = BBOX
    base = f'overturemaps-us-west-2/release/{REL}/{theme}/'
    files = [f.path for f in fs.get_file_info(pafs.FileSelector(base)) if f.path.endswith('.parquet')]

    def chk(p):
        md = pq.ParquetFile(p, filesystem=fs).metadata
        idx = {md.schema.column(i).path: i for i in range(md.num_columns)}
        hits = []
        for r in range(md.num_row_groups):
            rg = md.row_group(r)
            st = lambda n: rg.column(idx[n]).statistics
            try:
                if st('bbox.xmax').max >= W and st('bbox.xmin').min <= E and st('bbox.ymax').max >= S and st('bbox.ymin').min <= N: hits.append(r)
            except Exception:
                pass
        return p, hits
    with ThreadPoolExecutor(32) as ex:
        return [r for r in ex.map(chk, files) if r[1]]


def rows(theme, cols):
    W, S, E, N = BBOX
    for p, rgs in parts(theme):
        for r in pq.ParquetFile(p, filesystem=fs).read_row_groups(rgs, columns=cols).to_pylist():
            b = r['bbox']
            if b['xmax'] < W or b['xmin'] > E or b['ymax'] < S or b['ymin'] > N: continue
            yield r


def ring(c):
    return [[round(y, 7), round(x, 7)] for x, y in c]


def main():
    out = {'source': f'Overture Maps {REL} (OpenStreetMap contributors, ODbL)', 'bbox': [W, S, E, N], 'buildings': [], 'walls': []}
    for r in rows('theme=buildings/type=building', ['id', 'geometry', 'bbox', 'names', 'class', 'height', 'sources']):
        g = WKB.loads(r['geometry'])
        polys = list(g.geoms) if g.geom_type == 'MultiPolygon' else [g]
        for p in polys:
            if not AREA.contains(p.centroid): continue
            out['buildings'].append({'id': r['id'], 'name': (r['names'] or {}).get('primary'), 'cls': r['class'], 'h': r['height'],
                                     'osm': any((s.get('dataset') == 'OpenStreetMap') for s in (r['sources'] or [])),
                                     'ring': ring(p.exterior.coords), **({'holes': [ring(h.coords) for h in p.interiors]} if p.interiors else {})})
    for r in rows('theme=base/type=infrastructure', ['id', 'geometry', 'bbox', 'class', 'subtype']):
        if r['subtype'] != 'barrier' or r['class'] not in ('wall', 'city_wall'): continue
        g = WKB.loads(r['geometry'])
        if not AREA.intersects(g): continue
        for l in (g.geoms if g.geom_type.startswith('Multi') else [g]):
            if l.geom_type == 'LineString': out['walls'].append({'cls': r['class'], 'line': ring(l.coords)})
            elif l.geom_type == 'Polygon': out['walls'].append({'cls': r['class'], 'line': ring(l.exterior.coords)})
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('buildings', len(out['buildings']), 'walls', len(out['walls']), '->', OUT)


if __name__ == '__main__':
    main()
