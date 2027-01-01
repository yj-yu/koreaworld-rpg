"""Rebuild only missing crossings in existing regional railway tiles."""
import argparse
import json

from fit import select
from patches import SOURCE, PATCHES, KOREA, difference, load_tiles, patch, binary, unique


def rebuild(source, prior):
    restored = {}
    for values, row in load_tiles(prior, restored):
        patch(values, row, undo=True)
    chosen = []
    for site, (_, _, lon, lat) in enumerate(source['rows']):
        x = (lon - 126.978) * 88237.38064104556
        z = (37.5665 - lat) * 110950
        result = select(x, z, restored)
        if result:
            chosen.append(difference(site, *result))
    items = unique(chosen)
    for values, row in load_tiles(items, restored):
        patch(values, row)
    return items, restored


def main(check):
    source = json.loads(SOURCE.read_bytes())
    prior = json.loads(PATCHES.read_bytes()) if PATCHES.exists() else []
    items, data = rebuild(source, prior)
    outputs = {PATCHES: binary(items) + b'\n'}
    for key, value in data.items():
        outputs[KOREA / f'rw_{key}.json'] = binary(value)
    for path, raw in outputs.items():
        if path.exists() and path.read_bytes() == raw:
            continue
        if check:
            raise ValueError('Stale regional crossing ' + path.name)
        path.write_bytes(raw)
    print(len(items), 'matches across', len({r['tile'] for r in items}), 'tiles')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    main(parser.parse_args().check)
