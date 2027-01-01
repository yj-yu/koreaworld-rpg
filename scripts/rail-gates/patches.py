"""Preserve all untouched rail geometry and guard against a new OSM release."""
from collections import Counter
from hashlib import sha256
import json

from tiles import ROOT, KOREA

SOURCE = ROOT / 'data' / 'roads' / 'korail-gates.json'
PATCHES = ROOT / 'data' / 'roads' / 'korail-fits.json'


def binary(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf-8')


def signature(values):
    return sha256(binary(values)).hexdigest()


def difference(site, key, track, before, after, center):
    # Cut only on point boundaries. The outgoing delta after a new
    # crossing changes too, even where the following point stayed still.
    start = 0
    while before[start:start + 3] == after[start:start + 3]:
        start += 3
        if start >= len(before):
            raise ValueError('Missing crossing')
    end = 0
    while end + start < len(before):
        if before[len(before)-end-3:len(before)-end] != after[len(after)-end-3:len(after)-end]:
            break
        end += 3
    return {
        'site': site, 'tile': key, 'track': track, 'center': list(center),
        'base': signature(before), 'result': signature(after),
        'offset': start, 'old': before[start:len(before)-end], 'new': after[start:len(after)-end],
    }


def patch(values, item, *, undo=False):
    old, new = ('new', 'old') if undo else ('old', 'new')
    base, result = ('result', 'base') if undo else ('base', 'result')
    now = signature(values)
    if now == item[result]:
        return
    k = item['offset']
    if now != item[base] or values[k:k + len(item[old])] != item[old]:
        raise ValueError('Crossing collision in ' + item['tile'])
    values[k:k + len(item[old])] = item[new]
    if signature(values) != item[result]:
        raise ValueError('Incorrect crossing result')


def load_tiles(items, data):
    for row in items:
        key = row['tile']
        if key not in data:
            data[key] = json.loads((KOREA / f'rw_{key}.json').read_bytes())
        yield data[key]['t'][row['track']][1], row


def unique(items):
    pairs = Counter((r['tile'], r['track']) for r in items)
    return [r for r in items if pairs[r['tile'], r['track']] == 1]
