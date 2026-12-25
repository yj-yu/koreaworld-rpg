#!/usr/bin/env python3
"""Keep the Korean part of Global Renewables Watch 2024 Q2: solar farm outlines and wind turbine points found in satellite images.

Source: Microsoft, The Nature Conservancy and Planet, https://github.com/microsoft/global-renewables-watch (MIT), release v1.0;
Robinson et al. 2025, arXiv:2503.14860. Outlines whose layer is "osm" come from OpenStreetMap (ODbL).
Output: raw/global-renewables-kr.json (outside git), input of scripts/bake-energy.mjs:
  { wind: [[lon, lat, year], ...], solar: [{ year, osm, rings: [[[lon, lat], ...], ...] }, ...] }
Standard library only. The two world files are 58 and 395 MB.
Usage: python3 scripts/fetch-global-renewables.py [folder with the two .gpkg files]
"""
import json
import math
import os
import sqlite3
import struct
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'raw')
BASE = 'https://github.com/microsoft/global-renewables-watch/releases/download/v1.0/'
EARTH = 6378137
ENVELOPE = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}  # bytes of the GeoPackage envelope by its flag


def lonlat(x, y):
    """Web Mercator metres to degrees, 1e-6 degree is about 0.1 m."""
    lat = 2 * math.atan(math.exp(y / EARTH)) - math.pi / 2
    return [round(math.degrees(x / EARTH), 6), round(math.degrees(lat), 6)]


def wkb(blob):
    """Offset of the plain geometry behind the GeoPackage header."""
    return 8 + ENVELOPE[blob[3] >> 1 & 7]


def point(blob):
    return lonlat(*struct.unpack_from('<2d', blob, wkb(blob) + 5))


def polygon(blob):
    at = wkb(blob)
    kind, count = struct.unpack_from('<2I', blob, at + 1)
    if blob[at] != 1 or kind != 3:
        raise ValueError(f'expected a little endian polygon, got {kind}')
    at += 9
    rings = []
    for _ in range(count):
        n, = struct.unpack_from('<I', blob, at)
        flat = struct.unpack_from(f'<{2 * n}d', blob, at + 4)
        at += 4 + 16 * n
        rings.append([lonlat(flat[i], flat[i + 1]) for i in range(0, 2 * n - 2, 2)])  # the last point repeats the first
    return rings


def rows(name, columns):
    file = f'{name}_all_2024q2'
    path = os.path.join(RAW, f'{file}_v1.gpkg')
    if not os.path.exists(path):
        os.makedirs(RAW, exist_ok=True)
        print('[energy] downloading', file, file=sys.stderr)
        urllib.request.urlretrieve(f'{BASE}{file}_v1.gpkg', path + '.part')
        os.replace(path + '.part', path)
    query = f'select {columns} from "{file}" where COUNTRY = ? order by fid'
    return sqlite3.connect(path).execute(query, ('South Korea',))


wind = [[*point(g), int(year or 0)] for g, year in rows('wind', 'geom, construction_year')]
solar = [{'year': int(year or 0), 'osm': layer == 'osm', 'rings': polygon(g)}
         for g, year, layer in rows('solar', 'geom, construction_year, layer')]
out = os.path.join(ROOT, 'raw', 'global-renewables-kr.json')
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, 'w', encoding='utf-8') as f:
    json.dump({'wind': wind, 'solar': solar}, f, separators=(',', ':'))
print(f'[energy] {len(wind)} turbines, {len(solar)} solar farms, {os.path.getsize(out) // 1024} KB')
