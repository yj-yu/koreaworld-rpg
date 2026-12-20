"""Exercise a complete synthetic NGII release across a 4 km tile edge."""
import gzip
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

codes = json.loads(Path('data/ngii/hd-codes.json').read_text())['layers']
assert set(codes) == {'A1', 'A2', 'A3', 'A4', 'B2', 'B3', 'C1', 'C4'}
paints = codes['B2']['fields']['Type']['codes']
assert paints['123']['left'] == paints['224']['right'] == 'dashed'
assert [paints[t]['colour'] for t in ('111', '211', '311')] == ['yellow', 'white', 'blue']


def point(x, z, *h):
    return [126.978 + x / 88237.38064104556, 37.5665 - z / 110950, *h]


def box(r):
    return [point(x, z, 0) for x, z in [(-r, -r), (r, -r), (r, r), (-r, r), (-r, -r)]]


def feature(code, fid, coords, **attrs):
    geo = 'Point' if code in ('A1', 'C1') else (
        'MultiLineString' if code in ('B2', 'A2') else 'MultiPolygon')
    return dict(type='Feature', id=codes[code]['wfs'] + '.' + str(fid),
                properties={'id': code + str(fid), **attrs},
                geometry=dict(type=geo, coordinates=coords))


def archive(target, conflict=False):
    upper = feature('A2', 5, [[point(-4100, 0, 9.5), point(100, 0, 9.5)]],
                    roadtype='3', linktype='6', id='same', fromnodeid='A11')
    lower = feature('A2', 8, [[point(0, -20, -1.2), point(0, 20, 1.2)]],
                    roadtype='1', linktype='4', id='same')
    bad = feature('A2', 9, [[point(-3, 0, 18), point(-2, 0, 35), point(3, 0, 35)]])
    duplicate = {**upper, 'properties': {}} if conflict else upper
    data = {
        'A1': [feature('A1', 1, point(-4100, 0, 9.5))],
        'A2': [upper, lower, bad, duplicate],
        'A3': [feature('A3', 1, [[box(50), box(5)[::-1]]])],
        'A4': [feature('A4', 1, [[box(3)]], subtype='3')],
        'B2': [feature('B2', 1, [[point(-5, 2, -1), point(-3, 2), point(1, 2, -1.76)],
                                 [point(2, 2, 0), point(3, 2, 9999)]], kind='501', type='123')],
        'B3': [feature('B3', 1, [[box(1)]], kind='5321')],
        'C1': [feature('C1', 1, point(0, 0, 5.45), linkid='same')],
        'C4': [feature('C4', 7, [[box(2)]], type='2')],
    }
    # Early manifests omitted Seoul from files. Check the members and regional totals.
    counts = {codes[c]['alias']: len(f) for c, f in data.items()}
    manifest = dict(fetched='2026-12-13T00:00:00Z', srs='EPSG:4326 lon,lat',
                    license='KOGL Type 1', regions={'seoul': {'counts': counts}}, files=[])
    with zipfile.ZipFile(target, 'w') as f:
        f.writestr('manifest.json', json.dumps(manifest))
        for c, rows in data.items():
            alias = codes[c]['alias']
            head = dict(type='FeatureCollection', layer=alias, typename=codes[c]['wfs'],
                        license='KOGL Type 1', features=[])
            blob = json.dumps(head)[:-2] + '\n' + ',\n'.join(map(json.dumps, rows)) + '\n]}'
            f.writestr(f'seoul-{alias}-1.geojson.gz', gzip.compress(blob.encode(), mtime=0))


def run(*args, fails=None):
    result = subprocess.run([sys.executable, '-B', *args], capture_output=True, text=True)
    if fails:
        assert result.returncode and fails in result.stderr, (args, result.stderr)
    else:
        assert result.returncode == 0, (args, result.stderr)
    return result.stdout


with tempfile.TemporaryDirectory() as tmp:
    base = Path(tmp)
    source, root = base / 'test.zip', base / 'survey'
    archive(source)
    build = ['scripts/build-hd-survey.py', source, '--out', root]
    run(*build)
    run(*build, fails='will not be overwritten')
    meta = json.loads((root / 'index.json').read_text())
    assert len(meta['inputs']) == 8
    assert meta['layers']['A2']['counts']['duplicates'] == 1
    query = ['scripts/hd-survey.py', '--root', root]
    assert '10 objects' in run(*query, '--verify')
    centre = [*query, '--world', '0', '0', '--radius', '0.5']
    hits = json.loads(run(*centre, '--format', 'levels'))['crossings']
    assert len(hits) == 1 and hits[0]['separation'] == 9.5
    assert hits[0]['lower']['fid'] == 'A2.8' and hits[0]['upper']['fid'] == 'A2.5'
    region = json.loads(run(*centre, '--format', 'summary'))
    assert 'A3' not in region['objects'] and region['objects']['A2'] == 3
    assert region['flaggedObjects'] == {'steep_step': 1}
    assert len(json.loads(run(*centre, '--id', 'same'))['features']) == 2
    inside = [*query, '--near', *map(str, point(6, 6)), '--radius', '0.1']
    assert json.loads(run(*inside, '--format', 'summary'))['objects'] == {'A3': 1}
    bbox = [*map(str, point(-0.1, 2.1)), *map(str, point(0.1, 1.9))]
    args = [*query, '--bbox', *bbox, '--layers', 'B2', '--kind', '501']
    f = json.loads(run(*args, '--format', 'game'))['features'][0]
    assert f['properties']['warnings'] == ['missing_z', 'z_out_of_range']
    assert f['geometry']['coordinates'] == [
        [[-5, 2, -1], [-3, 2, None], [1, 2, -1.76]], [[2, 2, 0], [3, 2, None]]]
    target = base / 'mark.geojson'
    run(*args, '--out', target)
    run(*args, '--out', target, fails='[Errno 17]')
    geo = json.loads(target.read_text())['features'][0]['geometry']['coordinates']
    assert len(geo[0][1]) == 2 and geo[1][0][2] == 0
    assert math.dist(geo[0][2], point(1, 2, -1.76)) < 1e-9
    path = next((root / 'tiles').glob('*.gz'))
    path.write_bytes(path.read_bytes() + b'!')
    run(*query, '--verify', fails='Corrupt tile')
    archive(source, conflict=True)
    run(*build[:-1], base / 'corrupt', fails='Conflicting A2')
    assert not (base / 'corrupt').exists()
    print('hd-survey OK: eight layers, edge crossings, holes, height resets, codes and checksums')
