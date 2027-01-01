"""Rebuild the KP-only source index. Run from a private, untracked cache directory."""
import hashlib
import json
import math
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
import sqlite3
import numpy as np
import osmium
import pyarrow.dataset as ds
import shapely as geom
from shapely.affinity import affine_transform, rotate

HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parents[1] / 'public'
OUT = Path('tiles')  # Intermediate 16 km cells, outside the served asset tree.
ORIGIN = json.loads((PUBLIC / 'chunks/manifest.json').read_text())['origin']
LAT, LON, KX, KZ = (ORIGIN[k] for k in ('lat', 'lon', 'kx', 'kz'))
FILES = json.loads((HERE / 'sources.json').read_text())
HERITAGE = json.loads((HERE / 'heritage.json').read_text())
MACRO = 16_000
SCENES = ('S2B_51SYD_20260514_0_L2A', 'S2C_51SYD_20250921_0_L2A')


def project(shape):
    return affine_transform(shape, [KX, 0, 0, -KZ, -LON * KX, LAT * KZ])


def lonlat(x, z):
    return LON + x / KX, LAT - z / KZ


def verified(item):
    name, (url, checksum) = item
    file = Path(name)
    file.parent.mkdir(exist_ok=True, parents=True)
    tmp = file.with_suffix(file.suffix + '.part')
    if not file.exists():
        with urlopen(url, timeout=240) as src, tmp.open('wb') as dst:
            while block := src.read(1024 * 1024):
                dst.write(block)
    with (file if file.exists() else tmp).open('rb') as f:
        calculated = hashlib.file_digest(f, 'sha256').hexdigest()
    if calculated != checksum:
        raise ValueError(f'Wrong checksum for {file}')
    if not file.exists():
        tmp.replace(file)


def divisions():
    d = ds.dataset(next(p for p in FILES if p.startswith('div-')), format='parquet')
    rows = d.to_table(columns=['names', 'subtype', 'region', 'geometry'],
                      filter=(ds.field('country') == 'KP') & (ds.field('class') == 'land')).to_pylist()
    return [(r['subtype'], r['region'], r['names']['primary'], geom.from_wkb(r['geometry'])) for r in rows]


def country():
    return next(p for t, _, _, p in divisions() if t == 'country')


def extract():
    # Keep the source IDs and tags in the local inventory, not in the player's download.
    boundary = country()
    geom.prepare(boundary)
    db = sqlite3.connect('north.sqlite')
    db.executescript('''
        PRAGMA journal_mode=OFF;
        PRAGMA synchronous=OFF;
        DROP TABLE IF EXISTS features;
        CREATE TABLE features(kind text, gx integer, gz integer, id text,
                              lon real, lat real, tags text, shape blob);
    ''')
    insert = db.cursor()
    stats = {}
    wkb = osmium.geom.WKBFactory()

    def store(kind, fid, lon, lat, tags, shape):
        gx = math.floor((lon - LON) * KX / MACRO)
        gz = math.floor((LAT - lat) * KZ / MACRO)
        insert.execute('INSERT INTO features VALUES (?,?,?,?,?,?,?,?)',
                       (kind, gx, gz, fid, lon, lat, json.dumps(tags, ensure_ascii=False), shape))
        stats[kind] = stats.get(kind, 0) + 1

    areas = ('building', 'building:part', 'landuse', 'natural', 'water', 'waterway',
             'leisure', 'amenity', 'man_made', 'highway', 'place', 'historic')
    keys = (*areas, 'railway', 'bridge', 'tourism')
    stream = (osmium.FileProcessor('north-korea.osm.pbf').with_locations('flex_mem')
              .with_areas(osmium.filter.KeyFilter(*areas)).with_filter(osmium.filter.KeyFilter(*keys)))
    for item in stream:
        t = item.tags
        if item.is_node():
            if 'name' in t and ('place' in t or 'historic' in t or 'tourism' in t or t.get('railway') == 'station'):
                x, y = item.location.lon, item.location.lat
                if geom.contains_xy(boundary, x, y):
                    store('point', 'n' + str(item.id), x, y, dict(t), None)
            continue
        if item.is_way():
            if 'highway' in t and t.get('area') != 'yes':
                kind = 'road'
            elif t.get('railway') in ('rail', 'tram', 'light_rail', 'narrow_gauge'):
                kind = 'rail'
            elif t.get('waterway') in ('river', 'canal', 'stream', 'drain'):
                kind = 'river'
            else:
                continue
            fid = 'w' + str(item.id)
            try:
                shape = bytes.fromhex(wkb.create_linestring(item))
            except (osmium.InvalidLocationError, RuntimeError):
                continue
        elif item.is_area():
            if t.get('building') and t.get('building') != 'no':
                kind = 'building'
            elif t.get('building:part'):
                kind = 'part'
            elif (t.get('natural') == 'water' or t.get('waterway') in ('riverbank', 'dock')
                  or t.get('landuse') in ('reservoir', 'basin')):
                kind = 'water'
            elif ('leisure' in t or 'landuse' in t or 'natural' in t or 'man_made' in t or
                  'place' in t or 'historic' in t or 'amenity' in t or t.get('area') == 'yes'):
                kind = 'ground'
            else:
                continue
            fid = ('w' if item.from_way() else 'r') + str(item.orig_id())
            try:
                shape = bytes.fromhex(wkb.create_multipolygon(item))
            except (osmium.InvalidLocationError, RuntimeError):
                continue
        else:
            continue
        geometry = geom.from_wkb(shape)
        if geometry.is_empty:
            continue
        a, b, c, d = geometry.bounds
        x, y = (a + c) / 2, (b + d) / 2
        if not geom.contains_xy(boundary, x, y):
            if kind in ('building', 'part') or not boundary.intersects(geometry):
                continue
        store(kind, fid, x, y, dict(t), shape)
        if stats.get(kind) % 100000 == 0:
            print(stats, flush=True)
    db.commit()
    print('OSM', stats, flush=True)
    # Only external footprints. The PBF is newer than the Overture OSM snapshot.
    overture = ds.dataset(sorted(p for p in FILES if p.startswith('part-')), format='parquet')
    west, south, east, north = boundary.bounds
    area = ((ds.field('bbox', 'xmin') < east) & (ds.field('bbox', 'xmax') > west) &
            (ds.field('bbox', 'ymin') < north) & (ds.field('bbox', 'ymax') > south))
    cols = ['geometry', 'id', 'height', 'num_floors', 'class', 'sources']
    for batch in overture.scanner(filter=area, columns=cols, batch_size=16384, use_threads=False).to_batches():
        if not batch.num_rows:
            continue
        shapes = geom.from_wkb(batch.column('geometry').to_numpy(zero_copy_only=False))
        x, y, r, q = geom.bounds(shapes).T
        cx, cy = (x + r) / 2, (y + q) / 2
        for i in np.flatnonzero(geom.contains_xy(boundary, cx, cy)).tolist():
            source = batch.column('sources')[i].as_py()[0]
            if source['dataset'] == 'OpenStreetMap':
                continue
            tags = {'source': source['dataset'], 'building': batch.column('class')[i].as_py() or 'yes',
                    'height': batch.column('height')[i].as_py(), 'building:levels': batch.column('num_floors')[i].as_py()}
            store('extra', batch.column('id')[i].as_py(), float(cx[i]), float(cy[i]),
                  {k: v for k, v in tags.items() if v is not None}, batch.column('geometry')[i].as_py())
    db.executescript('CREATE INDEX tiles ON features(gx,gz,kind); CREATE INDEX kinds ON features(kind); CREATE INDEX ids ON features(id);')
    db.close()
    print('Inventory', stats)


def landmarks(db):
    # Local ground corrections and planting clearances for capital landmarks.
    plazas = json.loads((HERE / 'plazas.json').read_text())
    for key, osm_id, ko, en, height, elevation, angle, *region in json.loads((HERE / 'landmarks.json').read_text()):
        # Koup is mapped only at the track. Estimate the hall in the bright strip
        # parallel to it on three 10 m Sentinel-2 observations, offset NE.
        estimate = key == 'goeup'
        kinds = ('point', 'point') if estimate else ('building', 'ground')
        row = db.execute("SELECT lat,lon,shape FROM features WHERE id=? AND kind IN (?,?)",
                         (osm_id, *kinds)).fetchone()
        if not row:
            raise ValueError(f'Missing footprint {osm_id}')
        lat, lon, raw = row
        if estimate:
            lat, lon = lat + 26 / KZ, lon + 26 / KX
            x, z = (lon - LON) * KX, (LAT - lat) * KZ
            shape = rotate(geom.box(x - 31, z - 5, x + 31, z + 5), angle)
        else:
            shape = project(geom.from_wkb(raw))
        # Centre the modelled piers between the two carriageways. The mapped
        # outer roof still defines the terrain pad, including its overhang.
        if key == 'arch':
            lon += 2.1 * math.cos(math.radians(angle)) / KX
            lat -= 2.1 * math.sin(math.radians(angle)) / KZ
        yield dict(key=key, id=osm_id, name=ko, en=en, lat=round(lat, 7), lon=round(lon, 7),
                   **({'axisEstimated': True} if key == 'arch' else {}),
                   **plazas.pop(key, {}),
                   **({'footprintEstimated': True} if estimate else {}),
                   h=height, y=elevation, angle=angle, **({'city': region[0]} if region else {})), shape
    if plazas:
        raise ValueError('Unknown plaza: ' + ', '.join(plazas))


if __name__ == '__main__':
    with ThreadPoolExecutor(4) as executor:
        list(executor.map(verified, FILES.items()))
    extract()
