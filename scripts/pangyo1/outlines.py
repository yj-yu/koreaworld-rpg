#!/usr/bin/env python3
"""Writes outlines.json: building outlines, names, heights and storeys of the first Pangyo Techno Valley.

  python3 -I scripts/pangyo1/outlines.py building.json     the rows of the Overture Maps layer buildings/building inside
                                                            127.0975,37.3955,127.1175,37.4090 (release 2026-12-16.0), geometry as GeoJSON
Nearly all rows come from OpenStreetMap (OpenStreetMap contributors, ODbL). `source` tells the others apart: outlines traced
from aerial pictures by a program, which are estimates.
"""
import json, pathlib, sys
from collections import Counter
root = pathlib.Path(__file__).resolve().parents[2]
o = json.loads((root / 'public/chunks/manifest.json').read_text())['origin']
rows = []
for r in json.load(open(sys.argv[1])):
    g = r['geometry']; rings = [g['coordinates'][0]] if g['type'] == 'Polygon' else [p[0] for p in g['coordinates']]
    for ring in rings:
        p = [[round((x - o['lon']) * o['kx'], 1), round((o['lat'] - y) * o['kz'], 1)] for x, y, *_ in ring[:-1]]
        a = sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2
        cx = sum((p[i][0] + p[(i + 1) % len(p)][0]) * (p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1]) for i in range(len(p))) / 6 / a
        cz = sum((p[i][1] + p[(i + 1) % len(p)][1]) * (p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1]) for i in range(len(p))) / 6 / a
        if not (10480 < cx < 11900 and 17680 < cz < 18600) or abs(a) < 80 or r['class'] == 'apartments' or (cx < 10840 and cz > 18340): continue
        rows.append({'at': [round(cx, 1), round(cz, 1)], 'area': round(abs(a)), 'name': (r['names'] or {}).get('primary'), 'h': r['height'], 'floors': r['num_floors'],
                     **({} if r['sources'][0]['dataset'] == 'OpenStreetMap' else {'source': r['sources'][0]['dataset']}), 'ring': p})
rows.sort(key=lambda r: (r['at'][0], r['at'][1]))
pathlib.Path(__file__).with_name('outlines.json').write_text('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
print(len(rows), Counter(r.get('source', 'OpenStreetMap') for r in rows))
