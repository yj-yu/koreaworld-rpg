#!/usr/bin/env python3
"""Wind turbines and solar parks of South Korea out of two open data sets -> data/energy/*.csv, solar-parks.json

1. Global Renewables Watch v1.0 (Microsoft, The Nature Conservancy, Planet; MIT): turbines and solar parks found on satellite pictures of 2024 Q2.
   https://github.com/microsoft/global-renewables-watch/releases/tag/v1.0
   Its solar outlines marked "osm" come from OpenStreetMap contributors (ODbL 1.0); the file keeps that mark.
2. Korea Energy Agency, places of wind turbines (data.go.kr 15085304, no restriction on use): name of the farm, unit, month of completion, place.
   Read from the copy with coordinates in https://github.com/david-rokmc856/wind-map-korea (780 units), because the file on the portal has no coordinates.

Usage: pip install shapely, download the two .gpkg files, clone the map, then
  python3 -I scripts/fetch-renewables.py wind_all_2024q2_v1.gpkg wind-map-korea/index.html solar_all_2024q2_v1.gpkg
Next: node scripts/bake-wind-farms.mjs, node scripts/bake-solar-parks.mjs
"""
import json, math, pathlib, re, sqlite3, struct, sys
import shapely

OUT = pathlib.Path(__file__).resolve().parent.parent / 'data/energy'
KX, KZ, LON, LAT, R = 88237.38064104556, 110950, 126.978, 37.5665, 6378137


def korean(lon, lat):
    """South Korea with its islands; leaves out Tsushima and Kyushu."""
    return 33 < lat < 38.7 and 124.5 < lon < 132 and not (lat < 34.85 and lon > 128.95)


def lonlat(x, y):
    return math.degrees(x / R), math.degrees(2 * math.atan(math.exp(y / R)) - math.pi / 2)


def body(blob):
    """The WKB behind the header of a GeoPackage geometry."""
    return blob[8 + [0, 32, 48, 48, 64][blob[3] >> 1 & 7]:]


def table(path):
    db = sqlite3.connect(path)
    return db, db.execute('select table_name from gpkg_contents').fetchone()[0]


def turbines(path):
    db, name = table(path)
    rows = []
    for geom, year in db.execute(f"select geom, construction_year from \"{name}\" where local_utm_crs in ('EPSG:32651', 'EPSG:32652')"):
        lon, lat = lonlat(*struct.unpack_from('<2d', body(geom), 5))
        if korean(lon, lat):
            rows.append((round(lat, 6), round(lon, 6), int(year)))
    rows.sort()
    text = 'lat,lon,year\n' + ''.join(f'{a},{o},{y}\n' for a, o, y in rows)
    (OUT / 'turbines-satellite.csv').write_text(text, 'utf-8')
    return len(rows)


def units(path):
    rows = []
    for line in pathlib.Path(path).read_text('utf-8').split('\n'):
        if re.match(r'^\d+,[^,]+,\d+,', line):
            c = [v.strip() for v in line.split(',')]
            rows.append((c[1], int(c[2]), c[3][:7], 'sea' if c[4] == '해상' else 'land', c[-2], c[-1]))
    text = 'farm,unit,since,registered,lat,lon\n' + ''.join(','.join(map(str, r)) + '\n' for r in rows)
    (OUT / 'turbines-registered.csv').write_text(text, 'utf-8')
    return len(rows)


def parks(path):
    """Outlines in game metres (whole metres, simplified to 4 m); [source is OpenStreetMap, year, outline, holes...]"""
    db, name = table(path)
    out = []
    for geom, layer, year in db.execute(f"select geom, layer, construction_year from \"{name}\" where COUNTRY = 'South Korea'"):
        g = shapely.from_wkb(body(geom))
        c = lonlat(g.centroid.x, g.centroid.y)
        if not korean(*c):
            continue
        g = shapely.transform(g, lambda P: [[(math.degrees(x / R) - LON) * KX, -(lonlat(0, y)[1] - LAT) * KZ] for x, y in P])
        g = g.simplify(4)
        if g.geom_type != 'Polygon' or g.area < 5000:
            continue
        rings = [[round(v) for p in r.coords[:-1] for v in p] for r in [g.exterior, *g.interiors] if shapely.Polygon(r).area > 300]
        out.append([int(layer == 'osm'), int(year or 0), *rings])
    out.sort(key=lambda r: (r[2][1] // 16000, r[2][0] // 16000, r[2][1], r[2][0]))
    (OUT / 'solar-parks.json').write_text('[\n' + ',\n'.join(json.dumps(r, separators=(',', ':')) for r in out) + '\n]\n', 'utf-8')
    return len(out)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    print('satellite turbines', turbines(sys.argv[1]), 'registered units', units(sys.argv[2]), 'solar parks', parks(sys.argv[3]))
