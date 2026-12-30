"""Match actual surveyed vertices without interpolating gaps in the paths."""
from collections import defaultdict
from math import cos, radians, hypot
from pathlib import Path
import argparse
import json
import subprocess

from portal import TITLE, SOURCE, download, source

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parents[1] / 'data/places/cycle-atlas.json'
TYPES = ['인증센터', '화장실', '급수대', '공기주입기']


def point(latitude, longitude):
    try:
        lat, lon = float(latitude), float(longitude)
    except ValueError:
        return None
    if 33 < lat < 39 and 124 < lon < 132:
        return round(lat * 1e6), round(lon * 1e6)
    return None


def index_lines(lines, names):
    cells = defaultdict(list)
    for order, code, latitude, longitude in lines:
        coord = point(latitude, longitude)
        if not coord or int(code) not in names:
            continue
        lat, lon = coord
        cells[lat // 5000, lon // 5000].append((lat, lon, int(code), int(order)))
    return cells


def nearby(cells, lat, lon, allowed):
    # A 0.005-degree cell is over 420 m wide throughout this coverage.
    xscale = 0.11132 * cos(radians(lat / 1e6))
    for y in range(lat // 5000 - 1, lat // 5000 + 2):
        for x in range(lon // 5000 - 1, lon // 5000 + 2):
            for a, b, code, order in cells.get((y, x), ()):
                if allowed and code not in allowed:
                    continue
                distance = hypot((lat - a) * 0.1112, (lon - b) * xscale)
                if distance <= 250:
                    yield distance, code, order


def associate(names, lines, services):
    cells = index_lines(lines, names)
    by_name = {v.replace('자전거길', '길'): k for k, v in names.items()}
    sites = defaultdict(set)
    for kind, label, longitude, latitude in services:
        coord = point(latitude, longitude)
        if not coord or kind not in TYPES or not label.strip():
            continue
        if kind != TYPES[0] and label not in by_name:
            continue
        sites[(*coord, TYPES.index(kind))].add(label.strip())
    records = []
    for (lat, lon, kind), labels in sorted(sites.items()):
        if not kind and len(labels) != 1:
            continue
        # Only certification centres lack a route field in the service table.
        # For those centres report the closest surveyed line as proximity.
        allowed = {by_name[label] for label in labels} if kind else set()
        best = min(nearby(cells, lat, lon, allowed), default=None)
        if best:
            distance, code, order = best
            records.append([lat, lon, kind, '' if kind else min(labels), code, order, round(distance)])
    return records


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--archive', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    names, lines, facilities = source(args.archive.read_bytes() if args.archive else download())
    matches = associate(names, lines, facilities)
    data = subprocess.run(['node', str(HERE / 'districts.mjs')], check=True,
                          input=json.dumps(matches).encode(), stdout=subprocess.PIPE)
    rows = json.loads(data.stdout)
    snapshot = dict(v=1, source=SOURCE, title=TITLE, roads=names, types=TYPES, sites=rows)
    if args.check:
        if json.loads(OUTPUT.read_text('utf8')) != json.loads(json.dumps(snapshot)):
            raise ValueError('Stale cycling register')
    else:
        OUTPUT.write_text(json.dumps(snapshot, ensure_ascii=False, separators=(',', ':')) + '\n',
                          encoding='utf8', newline='\n')
    print(len(facilities), 'reports,', len(matches), 'matched,', len(rows), 'outside Seoul')


if __name__ == '__main__':
    main()
