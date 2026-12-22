#!/usr/bin/env python3
"""Reefs, shoals and small rocks around the Korean coast -> public/data/sea-rocks.bin

Source: Overture Maps base theme (land: reef, islet, rock; water: shoal), taken from OpenStreetMap contributors (ODbL 1.0).
Outlines are the mapped ones, simplified to about 3 m. A rock mapped as a single point gets a 6 m circle (estimated).
Water depth is not in the data: the game treats every reef and shoal as too shallow for a boat (estimated).

  'ROCK' u32, u16 version, u16 0, u32 count, then per outline: i32 x*10, i32 z*10 (centre), u8 kind (0 reef, 1 shoal, 2 islet or rock),
  u8 corners, corners x (i16 dx*4, i16 dz*4). x, z are game metres (public/airports/layout.js uses the same grid).

Usage: pip install pyarrow shapely, then python3 scripts/bake-sea-rocks.py [release, default 2026-12-16.0]
"""
import math, os, pathlib, struct, sys
import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as pafs, shapely
from shapely import affinity

RELEASE = sys.argv[1] if len(sys.argv) > 1 else '2026-12-16.0'
OUT = pathlib.Path(__file__).resolve().parent.parent / 'public/data/sea-rocks.bin'
BOX = (124.5, 33.0, 131.95, 38.7)
KX, KZ, LON, LAT = 88237.38064104556, 110950, 126.978, 37.5665
MAX_ISLET = 60000  # m2: larger islets are already land in the game terrain


def korean(lon, lat):
    """Leave out Tsushima and Kyushu, keep Ulleungdo and Dokdo."""
    return not (lat < 34.85 and lon > 128.95)


def read(kind, columns=('subtype', 'class', 'geometry')):
    fs = pafs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY') or None)
    data = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme=base/type={kind}/', filesystem=fs, format='parquet')
    f = pc.field
    box = (f('bbox', 'xmin') < BOX[2]) & (f('bbox', 'xmax') > BOX[0]) & (f('bbox', 'ymin') < BOX[3]) & (f('bbox', 'ymax') > BOX[1])
    want = f('class').isin(['reef', 'islet', 'rock', 'bare_rock', 'stone', 'shoal', 'ocean'])
    return [(r['class'], shapely.from_wkb(r['geometry'])) for r in data.to_table(filter=box & want, columns=list(columns)).to_pylist()]


def main():
    land, water = read('land'), read('water')
    sea = shapely.STRtree([g for c, g in water if c == 'ocean' and g.geom_type in ('Polygon', 'MultiPolygon')])
    rows, count = [], {}
    for cls, geo in land + water:
        if cls == 'ocean':
            continue
        p = geo.representative_point()
        at_sea = len(sea.query(p, predicate='within')) > 0
        # rocks on land are mountain rock faces; reefs, shoals and islets are at sea by definition
        if not korean(p.x, p.y) or (cls in ('rock', 'bare_rock', 'stone') and not at_sea):
            continue
        geo = affinity.affine_transform(geo, [KX, 0, 0, -KZ, -LON * KX, LAT * KZ])
        if geo.geom_type == 'Point':
            geo = geo.buffer(6, quad_segs=2)
        for part in getattr(geo, 'geoms', [geo]):
            if part.geom_type != 'Polygon' or part.area < 4 or (cls == 'islet' and part.area > MAX_ISLET):
                continue
            tol = 3
            ring = shapely.Polygon(part.exterior).simplify(tol)
            while len(ring.exterior.coords) > 60:
                tol *= 1.5
                ring = shapely.Polygon(part.exterior).simplify(tol)
            if ring.is_empty or ring.area < 4:
                continue
            c, pts = ring.centroid, list(ring.exterior.coords)[:-1]
            if max(max(abs(x - c.x), abs(z - c.y)) for x, z in pts) > 8000:
                continue
            kind = 0 if cls == 'reef' else 1 if cls == 'shoal' else 2
            count[kind] = count.get(kind, 0) + 1
            rows.append((round(c.x * 10), round(c.y * 10), kind, [(round((x - c.x) * 4), round((z - c.y) * 4)) for x, z in pts]))
    rows.sort()
    buf = bytearray(struct.pack('<4sHHI', b'ROCK', 1, 0, len(rows)))
    for x, z, kind, pts in rows:
        buf += struct.pack('<iiBB', x, z, kind, len(pts))
        for d in pts:
            buf += struct.pack('<hh', *d)
    OUT.write_bytes(buf)
    print(f'[sea-rocks] {len(rows)} outlines (reef, shoal, islet {count}), {len(buf)} B')


if __name__ == '__main__':
    main()
