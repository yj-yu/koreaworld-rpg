#!/usr/bin/env python3
"""Lower the nationwide building boxes that stand inside a railway shed (public/props-ext/depot-sheds.js).

The nationwide tiles give a depot shed one flat box. The shed is drawn round it, so the box must stay under the eaves. Seoul's own chunks have
scripts/set-depot-kind.mjs for this. Safe to run again.
Usage: python3 scripts/lower-regional-depots.py [--check]
"""
import importlib.util, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HEIGHT = 10  # m, under the lowest eaves drawn over these boxes (10.6 m)
SHEDS = [(6730.7, -15251.3), (6437.6, -14767.9)]  # Dobong depot of line 7: centre of the box, m


def main():
    spec = importlib.util.spec_from_file_location('fill', os.path.join(ROOT, 'scripts', 'fill-korea-heights.py'))
    fill = importlib.util.module_from_spec(spec); spec.loader.exec_module(fill)
    left = 0
    for gx, gz, path in fill.tiles():
        mine = [s for s in SHEDS if (s[0] // 16000, s[1] // 16000) == (gx, gz)]
        if not mine: continue
        raw, buildings = fill.decode(path, gx, gz)
        for sx, sz in mine:
            hit = [b for b in buildings if abs(b[3] - sx) < 1 and abs(b[4] - sz) < 1]
            assert len(hit) == 1, f'{len(hit)} boxes at {sx}, {sz}'
            if hit[0][2] == HEIGHT * 2: continue
            left += 1; raw[hit[0][0] + 2] = HEIGHT * 2
        if left and '--check' not in sys.argv: open(path, 'wb').write(fill.encode(raw))
    print(f'[lower-regional-depots] {left} boxes above the eaves')
    if left and '--check' in sys.argv: sys.exit(1)


if __name__ == '__main__':
    main()
