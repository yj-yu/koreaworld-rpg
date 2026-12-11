"""Pack the Seoul district coverage from a pinned admdongkor GeoJSON.
Usage: python scripts/pack-district-boundaries.py <HangJeongDong_ver20260701.geojson>
Requires Shapely 2.1 or newer.
"""
import base64
from collections import defaultdict
import json
from pathlib import Path
import sys

from shapely import coverage_is_valid, coverage_simplify, unary_union
from shapely.geometry import shape


def pack_ring(ring):
    payload = bytearray()
    previous = [0, 0]
    for lon, lat in list(ring.coords)[:-1]:
        for axis, coordinate in enumerate((lon - 126.7, lat - 37.4)):
            value = round(coordinate * 50_000)
            delta = value - previous[axis]
            previous[axis] = value
            code = 2 * delta if delta >= 0 else -2 * delta - 1
            while code >= 128:
                payload.append(128 | (code & 127))
                code >>= 7
            payload.append(code)
    return base64.b64encode(payload).decode('ascii')


def main():
    data = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig'))
    groups = defaultdict(list)
    for feature in data['features']:
        props = feature['properties']
        if props['sido'] == '11':
            groups[props['sggnm']].append(shape(feature['geometry']))
    names = sorted(groups)
    districts = [unary_union(groups[name]) for name in names]
    if len(names) != 25 or not coverage_is_valid(districts):
        raise ValueError('Expected a valid coverage of 25 Seoul districts')
    simplified = coverage_simplify(districts, 0.00005)
    output = {}
    for name, geometry in zip(names, simplified):
        polygons = geometry.geoms if geometry.geom_type == 'MultiPolygon' else [geometry]
        output[name] = [[pack_ring(poly.exterior), *map(pack_ring, poly.interiors)] for poly in polygons]
    target = Path(__file__).resolve().parents[1] / 'public' / 'data' / 'seoul-district-boundaries.json'
    target.write_text(
        json.dumps(output, ensure_ascii=False, separators=(',', ':')) + '\n',
        encoding='utf-8', newline='\n',
    )


if __name__ == '__main__':
    main()
