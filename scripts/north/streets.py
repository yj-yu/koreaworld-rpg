"""OSM roads and above-ground rail. Preserve junction, one-way and bridge topology."""
from collections import Counter, defaultdict
import json
import math
from pathlib import Path
import re
import sqlite3
import struct
import zlib
import numpy as np
import shapely as geom
from shapely.ops import substring
from sources import KX, KZ, LAT, LON, MACRO, OUT, country, project, HERITAGE

# Class defaults are visual estimates used only in the absence of tagged widths / lane counts.
WIDTH = {'motorway': (0, 11), 'trunk': (0, 12), 'primary': (1, 14), 'secondary': (2, 10.5),
         'tertiary': (3, 7), 'unclassified': (4, 5.6), 'residential': (4, 5.6),
         'living_street': (4, 4.5), 'service': (5, 3.7), 'track': (5, 3.2),
         'pedestrian': (6, 4), 'footway': (6, 2.1), 'cycleway': (6, 2.2),
         'path': (7, 1.6), 'steps': (7, 2.4), 'bridleway': (7, 1.6)}


def num(value):
    match = re.match(r'^\s*(\d+(?:[.,]\d+)?)\s*(?:m|metres|meters)?\s*$', str(value))
    return float(match[1].replace(',', '.')) if match else 0


def write_macro(prefix, magic, tile, slots):
    gx, gz = tile
    offsets = [4104]
    body = bytearray()
    for i in range(1024):
        records = slots.get(i)
        if records:
            body.extend(struct.pack('<H', len(records)))
            body.extend(b''.join(records))
        offsets.append(4104 + len(body))
    header = struct.pack('<4s1025I', magic, *offsets)
    (OUT / f'{prefix}_{gx}_{gz}.bin').write_bytes(zlib.compress(header + body, 9, wbits=-15))


def split(p, step):
    # Split only on chunk changes. Short segments whose midpoint owns the geometry
    # follow the same rule as the game's other regional road segments.
    start = 0
    previous = None
    for i, (a, b) in enumerate(zip(p, p[1:])):
        tile = ((a[0] + b[0]) // (20 * step), (a[1] + b[1]) // (20 * step))
        if previous and tile != previous:
            yield previous, p[start:i+1], start > 0, True
            start = i
        previous = tile
    if previous:
        yield previous, p[start:], start > 0, False


# Ponghwa Street has six lanes. Across the river the mapped footways
# on Moranbong Street continue 12 to 16 m from its centre line.
MORANBONG = {'w4915486', 'w178788150', 'w4915487', 'w832025163', 'w833420055', 'w178788152'}


# These surface sections of Hamhung's trolley route are tagged trunk.
# The 2015 station photo shows an open kerb, including at the stop.
# Keep the trunk overview, widths and bridges. Class 0 in the detailed
# road mesh would put motorway barriers across the three vehicle doors.
HAMHUNG_TROLLEY = {
    'w170477820', 'w170477812', 'w170477814', 'w1374738614', 'w901402095',
    'w903975674', 'w86296589', 'w170645623', 'w901402098',
}


# AH6 between Sabong and South Chongjin. Both tracks cross or run
# beside this 12 m carriageway. As in Hamhung, leave the trunk in
# the overview but omit the inferred motorway dividers at grade.
CHONGJIN_TRAM = {'w830931944', 'w176200841', 'w220957775'}


def road_spec(t, fid=None):
    kind = t['highway']
    link = kind.endswith('_link')
    base = kind.removesuffix('_link')
    if base not in WIDTH:
        return
    c, default = WIDTH[base]
    if c < 6 and (t.get('motor_vehicle') == 'no' or t.get('motorcar') == 'no'):
        c, default = 6, 3
    if t.get('footway') == 'crossing':
        return
    one = t.get('oneway', 'yes' if base == 'motorway' or t.get('junction') == 'roundabout' else '') in ('yes', '1', 'true', '-1')
    lanes = num(t.get('lanes'))
    if link or one:
        default = 4.5 if link else max(3.6, default * .62)
    if c < 6 and 1 <= lanes <= 12:
        default = lanes * (3.5 if c == 0 else 3.25) + (.8 if c < 4 else .3)
    # The Yalu bridge shares its 14 m truss with the adjacent railway.
    if not lanes and t.get('bridge') == 'yes' and t.get('wikidata') == 'Q317453':
        default = 5.6
    # Mansu Bridge carries the continuation of the six mapped lanes of
    # Ponghwa Street. The two independent footways define its outer deck.
    if fid in MORANBONG and not lanes:
        default = 20.3
    # The unmarked approach at Tumangang station passes the entrance steps.
    # Estimate two 3 m lanes from the apron. Respect explicit survey values.
    if fid == 'w1568665854' and not lanes:
        default = 6
    # The lane at Kyongsong Hyanggyo runs between two columns about
    # 2.5 m apart. Keep the mapped driveway and its narrow dirt approaches.
    if fid in ('w533556675', 'w533556676', 'w533556680') and not lanes:
        default = 2.2
    width = num(t.get('width'))
    return c, one, round(10 * (width if .6 <= width <= 60 else default)), bool(.6 <= width <= 60)


def approaches(line, ranges):
    """Keep surveyed approaches without joining across an authored span."""
    parts = []
    points = list(line.coords)
    if not ranges:
        raise ValueError('An empty approach must be declared in ways')
    if not isinstance(ranges[0], list):
        ranges = [ranges]
    last = 0
    for start, stop in ranges:
        a, b, _ = slice(start, stop).indices(len(points))
        if b-a < 2 or (parts and a < last):
            raise ValueError(f'Invalid approach {ranges} for {len(points)} nodes')
        parts.append(geom.LineString(points[a:b]))
        last = b
    return parts[0] if len(parts) == 1 else geom.MultiLineString(parts)


def rail_parts(line, t):
    br = t.get('bridge', 'no') not in ('no', 'abandoned')
    c = int(t.get('railway') in ('tram', 'light_rail'))
    state = 1 + (65 << 2) if br else 0
    pts = np.rint(geom.get_coordinates(line.simplify(.3).segmentize(75)) * 10).astype(int).tolist()
    for tile, p, _, _ in split(pts, MACRO):
        buf = [*p[0], state]
        for (ax, az), (bx, bz) in zip(p, p[1:]):
            buf.extend((bx-ax, bz-az, 0))
        yield tile, [c, buf]


def lines(db, rail_only=False):
    bounds = project(country())
    geom.prepare(bounds)
    # These one-way roads meet in the open ground-level vault under the
    # Arch of Triumph. The generic building colliders elsewhere are solid.
    passages = {'w26401659', 'w285041896', 'w290012234', 'w290012236'}
    authored = {'w288979790', 'w148256117', 'w300974596'}
    trimmed = {}
    for site in HERITAGE:
        authored.update(site.get('ways', []))
        trimmed.update(site.get('trim', {}))
    for fid, kind, tag, data in db.execute("SELECT id,kind,tags,shape FROM features WHERE kind IN ('road','rail')"):
        if rail_only and kind != 'rail':
            continue
        # Authored decks and paths replace the overlapping generic surface.
        if fid in authored:
            continue
        t = json.loads(tag)
        open_arch = kind == 'road' and fid in passages and t.get('tunnel') == 'building_passage'
        if (t.get('tunnel', 'no') != 'no' and not open_arch) or t.get('location') == 'underground':
            continue
        p = geom.transform(geom.from_wkb(data), lambda a: (a - [LON, LAT]) * [KX, -KZ])
        if fid in trimmed:
            # Keep each land approach up to the node where the bridge
            # or mountain path takes over, even on a single through way.
            p = approaches(p, trimmed[fid])
        # The coarse shore cuts right across Bipa Island. Keep the road on
        # the ridge, ending it where the modelled approach meets the bank.
        if fid == 'w98326628':
            p = substring(p, 0, p.length - 61.1)
        elif not bounds.contains(p):
            p = p.intersection(bounds)
        for line in geom.get_parts(p):
            if line.geom_type == 'LineString' and line.length > .5:
                yield fid, kind, line, t


# Raksan. Two older centre lines cut across the corners of several
# surveyed homes. Preserve every shared node. End the cul-de-sac
# before w508942212. Leave any future resurvey alone.
def raksan_lane(fid, pts):
    origin = np.array([2832100, -5057000])
    local = (np.asarray(pts) - origin).tolist()
    if fid == 'w242492662' and local == [
            [-48, 142], [-130, 18], [-168, -31], [-253, -168], [-367, -392]]:
        local[1:4] = [[-148, 77], [-232, -33], [-284, -191]]
    elif fid == 'w242492663' and local == [
            [-7, 561], [-40, 340], [-63, 216], [-48, 142], [-40, 101],
            [36, 57], [211, 4], [296, -53], [353, -243], [462, -530],
            [684, -693], [808, -746], [1125, -826]]:
        local[6:9] = [[174, 0], [243, -74], [286, -245]]
        local[10:] = [[603, -736], [779, -765], [1040, -837]]
    else:
        return pts
    return (np.asarray(local) + origin).tolist()


def main():
    OUT.mkdir(exist_ok=True)
    roads = defaultdict(lambda: defaultdict(list))
    rails = defaultdict(list)
    highways = defaultdict(list)
    totals = Counter()
    db = sqlite3.connect('north.sqlite')
    for fid, kind, line, t in lines(db):
        if kind == 'rail':
            for tile, record in rail_parts(line, t):
                rails[tile].append(record)
            totals['railWays'] += 1
            continue
        br = int(t.get('bridge', 'no') != 'no' and t.get('bridge') != 'abandoned')
        spec = road_spec(t, fid)
        if spec is None:
            continue
        c, one, width, tagged = spec
        if br and fid == 'w4915486' and not tagged:
            # One structural surface carries both promenades. Publish the
            # full slab here only. The trolley path uses road_spec above.
            width = 288
        totals['roadWays'] += 1
        totals['bridgeWays'] += br
        totals['widthTagged'] += tagged
        if c <= 2 and not t['highway'].endswith('_link'):
            highways[c].append(line)
        if fid in HAMHUNG_TROLLEY and not br and t['highway'] == 'trunk' and t.get('trolley_wire') == 'yes':
            c = 1
        if fid in CHONGJIN_TRAM and not br and t['highway'] == 'trunk':
            c = 1
        # Keep the two shared endpoints and every intermediate intersection node.
        pts = np.rint(geom.get_coordinates(line.segmentize(95)) * 10).astype(int).tolist()
        if fid in ('w242492662', 'w242492663'):
            pts = raksan_lane(fid, pts)
        if fid in ('w426116870', 'w178788150'):
            # Join the end faces squarely. At the unmodified angle the
            # outer edge of a tyre crosses a 22 cm triangle of bare ground.
            # Preserve the surveyed joints. Bend only the last 12 metres.
            front = fid == 'w178788150'
            x, z = pts[0 if front else -1]
            sign = 1 if front else -1
            pts.insert(1 if front else -1, [x+90*sign, z-80*sign])
        if t.get('oneway') == '-1':
            pts.reverse()
        for (tx, tz), p, prev, nxt in split(pts, 500):
            x, z = tx * 5000 + 2500, tz * 5000 + 2500
            flags = br | (2 if one else 0)
            if br:
                flags |= 128 | (8 if prev else 0) | (16 if nxt else 0)
                flags |= max(0, min(2, int(num(t.get('layer')) or 1) - 1)) << 5
            values = []
            for a, b in p:
                if len(values) < 2 or (values[-2], values[-1]) != (a-x, b-z):
                    values.extend((a-x, b-z))
            if len(values) < 4:
                continue
            slot = (tz & 31) * 32 + (tx & 31)
            roads[tx >> 5, tz >> 5][slot].append(struct.pack(f'<BBHH{len(values)}h', c, flags, width, len(values)//2, *values))
            totals['roadRecords'] += 1
    db.close()
    for tile, slots in roads.items():
        write_macro('r', b'SKRR', tile, slots)
    for (gx, gz), tracks in rails.items():
        packet = json.dumps({'t': tracks, 'm': [], 'p': []}, separators=(',', ':')).encode()
        (OUT / f'rw_{gx}_{gz}.bin').write_bytes(zlib.compress(packet, 9, wbits=-15))
    atlas = []
    for c in sorted(highways):
        for geom_line in geom.get_parts(geom.line_merge(geom.MultiLineString(highways[c]))):
            if geom_line.length >= 500:
                line = geom_line.simplify(110)
                atlas.append([c, int((12, 14, 10)[c]), *np.rint(geom.get_coordinates(line)).astype(int).ravel().tolist()])
    Path('network.json').write_text(json.dumps({'roads': atlas, 'totals': totals}, separators=(',', ':')))
    print(totals, len(roads), len(rails), len(atlas))


if __name__ == '__main__':
    main()
