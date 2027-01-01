"""Read-only check of northern survey stops and their map/search copies."""
import argparse
import ast
import json
from pathlib import Path
import subprocess
import tempfile
import zlib

SOURCE = Path('scripts/north/atlas.py')
PACK = Path('public/north/atlas.bin')
SEARCH = Path('public/data/peninsula.json')


def survey(source):
    # Never import the generator. It uses a local survey database and extra packages.
    lists = [node.value for node in ast.walk(ast.parse(source))
             if isinstance(node, ast.keyword) and node.arg == 'places']
    if len(lists) != 1:
        raise ValueError(f'{SOURCE}: expected one literal places list')
    rows = ast.literal_eval(lists[0])
    seen = [set(), set(), set()]
    for row in rows:
        if not isinstance(row, list) or len(row) != 5:
            raise ValueError(f'Unexpected survey row: {row!r}')
        for key, values in zip((row[0], row[1], tuple(row[2:4])), seen):
            if key in values:
                raise ValueError(f'Duplicate survey name or point: {row!r}')
            values.add(key)
    return rows


def retain(label, before, after):
    pending = iter(after)
    for row in before:
        if row not in pending:
            raise ValueError(f'{label}: lost, changed or reordered {row!r}')


def parents():
    # merge-main commits when it can settle every path. Otherwise the merge is open.
    pending = subprocess.run(['git', 'rev-parse', '--verify', '--quiet', 'MERGE_HEAD'],
                             capture_output=True, text=True)
    if pending.returncode == 0:
        return 'HEAD', 'MERGE_HEAD'
    commit = subprocess.check_output(['git', 'rev-list', '--parents', '-1', 'HEAD'], text=True)
    if len(commit.split()) != 3:
        raise ValueError('Expected a merge in progress or a two-parent HEAD')
    return 'HEAD^1', 'HEAD^2'


def check_merge(rows, base, left, right):
    # Exclude edits and removals even if the other side still has the old value.
    for label, parent in [('first parent', left), ('second parent', right)]:
        retain('base to ' + label, base, parent)
        retain(label + ' to result', parent, rows)
    for row in rows:
        if row not in left and row not in right:
            raise ValueError(f'Row absent from both parents: {row!r}')


def compare(path, actual, expected):
    for number, (got, want) in enumerate(zip(actual, expected), 1):
        if got != want:
            raise ValueError(f'{path}, row {number}: expected {want!r}, found {got!r}')
    if len(actual) != len(expected):
        raise ValueError(f'{path}: expected {len(expected)} rows, found {len(actual)}')


def candidate(rows, refs, sources):
    # Keep every byte outside the one literal array. Require the same template
    # on all sides, including the original common ancestor.
    def encode(items):
        return json.dumps(items, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode()

    def template(ref, source):
        packed = subprocess.check_output(['git', 'show', f'{ref}:{PACK.as_posix()}'])
        raw = zlib.decompress(packed, -15)
        marker = b'"places":' + encode(source)
        if raw.count(marker) != 1 or json.loads(raw)['places'] != source:
            raise ValueError(f'{ref}: survey differs from packed rows or their encoding')
        return raw.split(marker)

    first, left, right = map(template, refs, sources)
    if first != left or first != right:
        raise ValueError('Other atlas fields changed. Review them and rebuild from source.')
    raw = (b'"places":' + encode(rows)).join(first)
    compare(PACK, json.loads(raw)['places'], rows)
    zipper = zlib.compressobj(9, wbits=-15)
    data = zipper.compress(raw) + zipper.flush()
    with tempfile.NamedTemporaryFile(prefix='koop-atlas-', suffix='.bin', delete=False) as out:
        out.write(data)
    print(out.name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--merge', action='store_true',
                      help='also check the parents of an active or just committed additions-only merge')
    mode.add_argument('--candidate', action='store_true',
                      help='write only a temporary atlas from the resolved survey order')
    args = parser.parse_args()
    rows = survey(SOURCE.read_bytes())
    if args.merge or args.candidate:
        left, right = parents()
        base = subprocess.check_output(['git', 'merge-base', left, right], text=True).strip()
        refs = [base, left, right]
        sources = [survey(subprocess.check_output(['git', 'show', f'{ref}:{SOURCE.as_posix()}']))
                   for ref in refs]
        check_merge(rows, *sources)
        if args.candidate:
            return candidate(rows, refs, sources)
    atlas = json.loads(zlib.decompress(PACK.read_bytes(), -15))
    pins = json.loads(SEARCH.read_bytes())
    compare(PACK, atlas['places'], rows)
    sites = [[s['name'], s['en'], s['lat'], s['lon'], 'l', s.get('city') or '평양시']
             for s in atlas['sites']]
    compare(SEARCH, pins['places'], rows + sites)
    print(f"OK: {len(rows)} survey places, {len(sites)} sites, {len(pins['places'])} search pins")


if __name__ == '__main__':
    try:
        main()
    except (OSError, SyntaxError, ValueError, TypeError, KeyError, zlib.error,
            subprocess.CalledProcessError) as error:
        raise SystemExit(f'Place check failed: {error}') from None
