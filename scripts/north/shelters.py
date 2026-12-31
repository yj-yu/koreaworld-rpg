"""Bake KP roadside shelters after the atlas. Run in the pinned source directory.

Only OSM platform nodes with an explicit roof, on the mapped side of the road.
A tram stop_position can be on the rail centreline and is never a shelter anchor.
The drawing, orientation and dimensions are estimates. No service is implied.
"""
import argparse
from collections import Counter
from functools import lru_cache
import hashlib
import json
import math
from pathlib import Path
import re
import struct
import zlib

import numpy as np
import osmium as osm
import shapely as geom
from paging import decode
from sources import FILES, KX, KZ, LON, LAT, MACRO, PUBLIC, country

# Deliberately conservative. Allow unnamed platforms and reviewed, ordinary
# place names. Keep the names, IDs and exclusion geometry out of the game asset.
ORDINARY = set(('덕성려관 포항 흥덕 역천 구오동 성천 만포역 경루동 남청진 경암공원 별오동 서문동 '
                '상수 1백 송평 회양 청암 함흥본궁 서함흥 사포 숨족').split())
OMIT = re.compile(
    '군부|군사|보위|보안|군관|부대|사령|경찰|공항|비행장|교도|연구|영사관|대사관|군수|병원|경비|군용|참모|'
    '인민군|훈련|실험|병기|military|defen[cs]e|embassy|barracks|prison|police|hospital', re.I)

# Centimetres above ground at the anchor from the near worker road mesh.
# Repeat this check if road profiles change. The posts span kerb-height changes.
PAVING = {
    2874278333: 25, 7836109326: 24, 8395421254: 25, 8422242754: 25, 8422242767: 25,
    8648355239: 24, 8698175874: 24, 8754226053: 23, 8754226054: 25, 8807680613: 24,
    9670666462: 24, 10016736303: 24, 10016736309: 24, 10016736311: 25, 10016736313: 25,
    10016736315: 25, 10016792717: 25, 10016792718: 24, 10016829551: 24, 10081124784: 25,
    10309052544: 25, 10309052546: 24, 10309163937: 25, 10309755648: 24, 10309851318: 24,
    10309851332: 25, 10309851333: 25, 10309851334: 26, 10309851335: 25, 10309875189: 24,
    10309875193: 25, 10309875195: 24, 10310745449: 25, 10310745451: 24, 10310745454: 25,
    10310745459: 24, 10310745464: 24, 10313234992: 24, 10313234994: 24, 10313235002: 25,
    10313266522: 24, 10543189692: 25, 11126565995: 25,
}


def xy(loc):
    return (loc.lon-LON)*KX, (LAT-loc.lat)*KZ


def private(t, name):
    return ('military' in t or 'aeroway' in t or 'diplomatic' in t or t.get('access') == 'military'
            or t.get('landuse') in ('military', 'defence') or t.get('office') in ('diplomatic', 'government')
            or t.get('amenity') in ('embassy', 'police', 'prison', 'hospital', 'courthouse', 'fire_station')
            or t.get('power') in ('substation', 'plant') or t.get('boundary') == 'military' or OMIT.search(name))


# Small corrections in centimetres to the model centre, in game x and z.
# Six pads intersect the current buildings. Two more straddle the kerb.
# Keep the platform's road tangent and recheck the entire shifted footprint.
SHELTER_SHIFT = {
    10313235001: (-28, -191),
    10309052544: (98, 31),
    9855885111: (179, -292),
    8807679755: (-6, 63),
    8807671164: (352, -171),
    8807680613: (-67, 62),
    8807680614: (617, 25),
    8807713420: (168, 315),
}


def public_nodes(select, shifts=None):
    """Keep selected KP nodes outside the same private areas in both street layers."""
    path = Path('north-korea.osm.pbf')
    with path.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != FILES[path.name][1]:
            raise ValueError('The OSM snapshot must match sources.json')
    candidates, avoid = [], []
    border = country()
    geom.prepare(border)
    keys = 'shelter name name:ko military landuse amenity office aeroway access diplomatic power boundary'
    stream = (osm.FileProcessor(str(path)).with_locations('flex_mem')
              .with_filter(osm.filter.EntityFilter(osm.osm.NODE | osm.osm.WAY))
              .with_filter(osm.filter.KeyFilter(*keys.split())))
    for obj in stream:
        tags = obj.tags
        name = tags.get('name:ko', tags.get('name', ''))
        if private(tags, name):
            if obj.is_node():
                avoid.append(geom.Point(xy(obj.location)))
            else:
                line = [xy(n.location) for n in obj.nodes if n.location.valid()]
                if len(line) > 1:
                    closed = len(line) > 3 and line[0] == line[-1]
                    avoid.append(geom.Polygon(line) if closed else geom.LineString(line))
        elif obj.is_node() and tags.get('access') not in ('private', 'no'):
            data = select(tags, name)
            if data is not None and geom.contains_xy(border, obj.location.lon, obj.location.lat):
                candidates.append((obj.id, xy(obj.location), data))
    tree = geom.STRtree(avoid)

    def clear(item):
        fid, pos, _ = item
        extra = math.hypot(*shifts.get(fid, (0, 0))) / 100 if shifts else 0
        return not len(tree.query(geom.Point(pos), predicate='dwithin', distance=140 + extra))

    return [item for item in candidates if clear(item)]


def platforms():
    def select(tags, name):
        if (tags.get('public_transport') == 'platform' and tags.get('shelter') == 'yes'
                and tags.get('highway') == 'bus_stop' and tags.get('tram') != 'yes'
                and (not name or name in ORDINARY)
                and (tags.get('bus') == 'yes' or tags.get('trolleybus') == 'yes')):
            # Bit 2 denotes an illustrative exterior, bits 0 and 1 are mapped attributes.
            return 4 | int(tags.get('trolleybus') == 'yes') | (2 if tags.get('bench') == 'yes' else 0)
    return public_nodes(select, SHELTER_SHIFT)


def axes(angle):
    c, s = math.cos(angle), math.sin(angle)
    return np.array([[c, s], [-s, c]])


def rectangle(p, m, w, d):
    corners = np.array([[-w, -d], [w, -d], [w, d], [-w, d]]) / 2
    return geom.Polygon(p + corners @ m)


def courts(sites):
    areas = []
    for site in sites:
        p = np.array([(site['lon']-LON)*KX, (LAT-site['lat'])*KZ])
        yaw = math.radians(site.get('angle', 0))
        m = axes(yaw)
        for box in site.get('pads', []) + site.get('clear', []):
            x, z, w, d = box[:4]
            a = math.radians(box[6]) if len(box) > 6 else 0
            areas.append(rectangle(p + [x, z] @ m, axes(yaw+a), w, d))
        for line in site.get('walks', []):
            areas.append(geom.LineString(p + np.array(line).reshape((-1, 2)) @ m))
    return geom.STRtree(areas)


class World:
    """Read the packed game cells, including trimmed roads and multipart footprints."""
    def __init__(self, root):
        self.root = root
        atlas = json.loads(zlib.decompress((root / 'atlas.bin').read_bytes(), -15))
        self.courts = courts(atlas['sites'])
        self.keys = {}
        for page, *row in atlas['pages']:
            off = 0
            for i in range(0, len(row), 4):
                kind, gx, gz, end = row[i:i+4]
                self.keys[('t', 'r', 'rw', 'm')[kind], gx, gz] = (page, off, end)
                off = end

    @lru_cache(12)
    def tile(self, kind, gx, gz):
        ref = self.keys.get((kind, gx, gz))
        if ref:
            page, a, b = ref
            with (self.root / f'p_{page}.bin').open('rb') as f:
                f.seek(a)
                return decode(zlib.decompress(f.read(b-a), -15))

    @lru_cache(4)
    def terrain(self, gx, gz):
        data = self.tile('t', gx, gz)
        if not data:
            return
        cell, res = struct.unpack_from('<HH', data, 4)
        n = MACRO//cell + 1
        raw = np.frombuffer(data, 'u1', n*n*2, 8).reshape(2, n, n).astype('i2')
        h = (raw[0] + raw[1]*256).cumsum(1).cumsum(0) * .5
        lc = np.frombuffer(data, 'u1', offset=8+2*n*n).reshape(MACRO//res+1, -1)
        return cell, res, h, lc

    def sample(self, x, z):
        gx, gz = math.floor(x/MACRO), math.floor(z/MACRO)
        field = self.terrain(gx, gz)
        if not field:
            return
        cell, res, h, lc = field
        u, v = x-gx*MACRO, z-gz*MACRO
        if lc[math.floor(v/res+.5), math.floor(u/res+.5)] == 3:
            return
        i, j = int(u//cell), int(v//cell)
        dx, dz = u/cell-i, v/cell-j
        return float((h[j, i]*(1-dx)+h[j, i+1]*dx)*(1-dz) + (h[j+1, i]*(1-dx)+h[j+1, i+1]*dx)*dz)

    def floor(self, x, z):
        # 10 m terrain vertices, decimetre quantisation and the dry-cell
        # triangle diagonal shared by north-world.js and chunk-decode.js.
        i, j = math.floor(x/10), math.floor(z/10)
        h = [self.sample(10*a, 10*b) for a, b in [(i, j), (i+1, j), (i, j+1), (i+1, j+1)]]
        if None in h:
            return
        a, b, c, d = (math.floor(max(1, y)*10+.5)/10 for y in h)
        u, v = x/10-i, z/10-j
        if u+v <= 1:
            return a + (b-a)*u + (c-a)*v
        return d + (c-d)*(1-u) + (b-d)*(1-v)

    @lru_cache(12)
    def tracks(self, gx, gz):
        raw = self.tile('rw', gx, gz)
        if not raw:
            return []
        return [geom.LineString(np.array(line).reshape((-1, 3))[:, :2].cumsum(0)/10)
                for _, line in json.loads(raw)['t']]

    @lru_cache(32)
    def slot(self, kind, tx, tz):
        data = self.tile(kind, tx >> 5, tz >> 5)
        if not data:
            return []
        slot = (tz & 31)*32 + (tx & 31)
        i, end = struct.unpack_from('<II', data, 4+slot*4)
        if i == end:
            return []
        q = []
        i += 2
        while i < end:
            if kind == 'r':
                c, flags, width, n = struct.unpack_from('<BBHH', data, i)
                i += 6
                pts = np.frombuffer(data, '<i2', n*2, i).reshape((-1, 2))/10 + [tx*500+250, tz*500+250]
                q.append(('bridge' if flags & 1 else 'road' if c < 6 else 'path',
                          c, width/20, geom.LineString(pts)))
            else:
                n = data[i] & 15
                i += 4
                pts = np.frombuffer(data, '<u2', n*2, i).reshape((-1, 2))/64 + [tx*500-250, tz*500-250]
                q.append(('building', 0, 0, geom.Polygon(pts)))
            i += 4*n
        assert i == end
        return q

    def near(self, p):
        tx, tz = math.floor(p.x/500), math.floor(p.y/500)
        for i in range(tx-1, tx+2):
            for j in range(tz-1, tz+2):
                for k in ('m', 'r'):
                    objects = self.slot(k, i, j)
                    if objects:
                        ds = geom.distance([obj[-1] for obj in objects], p)
                        for n in np.flatnonzero(ds < 55):
                            yield *objects[n], ds[n]
        for gx in range(math.floor((p.x-200)/MACRO), math.floor((p.x+200)/MACRO)+1):
            for gz in range(math.floor((p.y-200)/MACRO), math.floor((p.y+200)/MACRO)+1):
                for line in self.tracks(gx, gz):
                    if line.distance(p) < 40:
                        yield 'rail', 0, 0, line, line.distance(p)


def fit(world, item):
    fid, pos, flags = item
    point = geom.Point(pos)
    near = list(world.near(point))
    roads = [r for r in near if r[0] == 'road' and r[1] < 5]
    if not roads:
        return 'no road'
    _, _, half, line, dist = min(roads, key=lambda r: r[-1]-r[2])
    if dist-half > 13:
        return 'setback'
    d = line.project(point)
    a, b = (line.interpolate(v).coords[0] for v in (max(0, d-1.8), min(d+1.8, line.length)))
    if math.dist(a, b) < .1:
        return 'short road'
    angle = math.atan2(b[1]-a[1], b[0]-a[0])
    if np.subtract(pos, line.interpolate(d).coords[0]) @ axes(angle)[1] < 0:
        angle += math.pi
    # Limit rounding to centimetres and a hundredth of a degree. Always
    # check the final encoded footprint on its actual side of the road.
    x, z = (round(v*100) for v in pos)
    deg = round(math.degrees(angle)*100) % 36000
    dx, dz = SHELTER_SHIFT.get(fid, (0, 0))
    x += dx
    z += dz
    p = np.array([x, z])/100
    if dx or dz:
        centre = geom.Point(p)
        if line.distance(centre)-half > 13:
            return 'setback'
        near = list(world.near(centre))
    rect = rectangle(p, axes(math.radians(deg/100)), 4.2, 1.5)
    margin = {'road': 1.1, 'bridge': 1.3, 'path': .35, 'building': .45, 'rail': 3.1}
    for kind, _, w, shape, _ in near:
        if rect.distance(shape) < w+margin[kind]:
            return kind
    if len(world.courts.query(rect, predicate='dwithin', distance=1.25)):
        return 'court'
    corners = list(rect.exterior.coords)[:4] + [p]
    for sampler in (world.sample, world.floor):
        h = [sampler(*pt) for pt in corners]
        if None in h or max(h)-min(h) > .25:
            return 'ground'
    return [x, z, round(h[-1]*100)+PAVING.get(fid, 0), deg, flags]


def build(world, candidates):
    skipped = Counter()
    out = {}
    for item in sorted(candidates, key=lambda r: (r[1][0]//MACRO, r[1][1]//MACRO, r[0])):
        row = fit(world, item)
        if isinstance(row, str):
            skipped[row] += 1
        else:
            out[item[0]] = row
    if not out:
        raise ValueError('No eligible platforms')
    print(len(out), 'shelters,', sum(bool(r[4] & 2) for r in out.values()), 'benches. Skipped', dict(skipped))
    return out


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--world', type=Path, default=PUBLIC / 'north')
    parser.add_argument('-o', '--output', type=Path, default=PUBLIC / 'north/stops.bin')
    args = parser.parse_args()
    rows = build(World(args.world), platforms())
    raw = json.dumps(list(rows.values()), separators=(',', ':')).encode()
    args.output.write_bytes(zlib.compress(raw, 9, wbits=-15))
