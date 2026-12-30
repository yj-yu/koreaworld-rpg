"""Build independent SKRB macros, with OSM first and East Asia for gaps only."""
from collections import Counter, defaultdict
import argparse
from concurrent.futures import ProcessPoolExecutor
import json
import math
from pathlib import Path
import re
import sqlite3
import struct
import zlib
from scipy.ndimage import uniform_filter
import numpy as np
import shapely as geom
from sources import KX, KZ, LAT, LON, MACRO, OUT, HERE, HERITAGE
from heights import Heights
from streets import num, write_macro
from terrain import central

EXCLUDE = {r[1] for r in json.loads((HERE / 'landmarks.json').read_text())}
for site in HERITAGE:
    EXCLUDE.add(site['id'])
    EXCLUDE.update(site.get('exclude', []))
# A covered footway under the three bays of the Haean Park entrance.
EXCLUDE.add('w1159666901')
# Square perimeter, reviewing terrace, two museums and Kwaksan's signal tower.
EXCLUDE.update(('w119268977','w594258033','w594289526','r2637289','r6150373','w1571869391',
                'w594260893','w594260895','w594323369','w594323370'))
# Four cross-shaped lamp clusters, cast by terrace-lamps.mjs.
EXCLUDE.update(('w1220624642', 'w1220624643', 'w1220624644', 'w1220624645'))
# The two secondary footprints cover the open sidewalk in front of
# the museums. See the west and square views in NORTH_HERITAGE.md.
EXCLUDE.update(('a47baba5-d674-44de-b717-1e79b985b566', '0a4b1492-1fed-4ca7-b631-027efc79f7d5'))
# Raised gallery at the Sci-Tech Complex and two roofs with surveyed outlines.
EXCLUDE.update(('r10861491', 'r10861492', 'w940418225'))
# Each pair of Ryomyong towers shares a single mapped shopping podium.
EXCLUDE.update(('w1176255373', 'w1176290148', 'w1178153346'))
# The supplementary outline extends 8.5 m into the six lanes of Ponghwa
# Street (w776601926). Keep the mapped 16-storey w362489724 behind it.
EXCLUDE.add('bdf8e511-5917-47df-87f2-751ecf1d2b36')
# The supplemental polygon covers the open pitch inside r2108737.
EXCLUDE.add('21884722-59d8-4f2a-a494-99c16b1e1936')
# The maze and the smaller pavilion behind Songdowon pond sit below
# the surrounding tree canopy. These photo estimates only apply where
# no height or level count is mapped. The aviary has a dedicated roof.
# Six more matches at the camp exceed 45 m. Neither the view down
# the track nor the aerial view shows the corresponding towers. Use
# low-rise estimates, with additional headroom for the large L-shaped
# building. Retain the mapped heights and storey counts first.
SONGDOWON_HEIGHT = {
    'w718369133': 4.0, 'w718369134': 5.5,
    'w591394390': 11.5, 'w591394388': 6.5, 'w1080204025': 6.5,
    'w1109229337': 5.5, 'w1109229343': 5.5, 'w1109229322': 4.5,
}
# The photograph shows low, dark pitched roofs east of Ryongtong. The
# three adjoining blocks further uphill have no identifiable roof colour.
# https://www.bulkyo21.com/news/articleView.html?idxno=51670
RYONGTONG_EAST = {'w1121007713': 6.0, 'w1121007720': 5.5, 'w1121007721': 6.0, 'w1121007722': 5.5}
RYONGTONG_UPHILL = {'w1121007708': 5.0, 'w1121007709': 5.0, 'w1121007710': 6.5}
# Three groups on each side of the seaward approach to Pohang Plaza.
# The two leading drums show about thirteen horizontal bands. Step the
# adjoining wings down as in the view from the crossing. Heights behind
# them are estimates as well. Keep the wavy low podium at its own height.
# https://koryogroup.com/travel-guide/chongjin-central-square-north-korea-travel-guide
POHANG_ROWS = {
    'w739667796': 40.5, 'w739667797': 37.5,
    'w1150527798': 34.5, 'w739667799': 31.5,
    'w1150527797': 34.5, 'w1150527796': 31.5,
    'w1083515283': 40.5, 'w1083515284': 37.5, 'w1083515285': 37.5,
    'w1150527803': 34.5, 'w1150527805': 31.5, 'w1150527804': 31.5,
    'w1150527800': 34.5, 'w1150527802': 28.0, 'w1150527801': 31.5,
    # A 125 m match behind the west row. Keep it below the front drum.
    'w134112908': 34.5,
}
# The four outlines north of the junction in Chongsan-ri. The row of
# buildings past the store follows the slope leading away from the tower.
# Estimates from the street and the lane, see docs/NORTH_PHOTOS.md.
# Keep mapped heights, colours and roof shapes where they are given.
CHONGSAN_LANE = {
    'w1075612412': (9.5, 7, 2),
    'w1075612413': (3.5, 6, 1),
    'w1075612561': (8.5, 7, 2),
    'w1075612416': (9, 6, 1),
}
# Three lanes of one-storey houses and their adjoining sheds. The
# end pair has the reverse order in OSM. Allow two storeys on the sides and
# three beyond the southern road. Ridge heights and finish by type
# estimated from the farm photographs at https://yle.fi/a/3-8860905
JANGCHON_HOMES = {
    **{f'w{i}': 5.0 for i in range(1248926313, 1248926371, 2)},
    **{f'w{i}': 3.5 for i in range(1248926314, 1248926371, 2)},
    'w1248926371': 3.5, 'w1248926372': 5.0,
    **{f'w{i}': 8.5 for i in (627536922, 627536924, *range(627536926, 627536933),
                              1248926373, 1248926374)},
    **{f'w{i}': 11.5 for i in range(627536933, 627536936)},
}
# The two rows of garden plots on each side of the lane at Ryonpho.
# Ridge or parapet heights, roof colours and forms inferred from the
# October 2022 photographs. See NORTH_PHOTOS.md.
RYONPHO_HOMES = {
    'w1230696208': (5.5, 14, 0),
    'w1230696216': (6, 6, 1),
    'w1230696210': (6, 14, 0),
    'w1230696213': (6.5, 6, 1),
    'w1230696211': (5, 14, 0),
    'w1230696212': (6.5, 6, 1),
    'w1230696217': (5.5, 6, 1),
    'w1230696209': (6, 14, 0),
    'w1230696201': (6, 3, 1),
    'w1230696214': (5.5, 14, 0),
    'w1230696215': (6.5, 3, 1),
    'w1230696207': (5.5, 14, 0),
    'w1230696219': (5.5, 11, 1),
    'w1230696206': (5.5, 6, 1),
    'w1230696202': (5.5, 14, 0),
    'w1230696203': (6.5, 6, 1),
    'w1230696220': (5.5, 11, 1),
    'w1230696221': (5.5, 14, 0),
    'w1230696218': (6, 14, 0),
    'w1230696205': (6, 6, 1),
    'w1230696204': (6, 3, 1),
}
# The two rows between the shore and the bend south of Rajin. All twelve
# have the same stepped plan. The one-storey profiles and tiled roofs
# are estimates from nearby villages. See NORTH_PHOTOS.md.
RAJIN_SHORE_HOMES = {
    f'w{n}': (5.0, 8, 2) for n in range(1147457776, 1147457788)
}
# Eight attached-front houses and the circular building at the west
# end of Jungphyong. Ridge estimates from the winter street view.
# The inner pairs have red roofs and the outer pairs green in both
# the farm photograph and 2025 Sentinel-2 colours. See NORTH_PHOTOS.md.
JUNGPHYONG_LANE = {
    'w813712713': (8.5, 1, 0),
    **{f'w{i}': (9.0, 6 if 813712717 <= i <= 813712720 else 1, 1)
       for i in range(813712715, 813712723)},
}
# The ridge above Sungyang has no tall silhouette in the gate views.
# The winter Sentinel-2 scenes do not resolve floors. Keep both footprints
# and use low-rise estimates only in place of the high raster matches.
SUNGYANG_RIDGE = {'w976065488': 9.5, 'w1080006954': 7.5}
# The wooded campus at Tokwon has a cluster of unlikely 32 to 113 m
# raster heights. Even the two-storey seminary had a 77 m match before
# modelling. Use low-rise estimates for the eight other untagged buildings
# only. The church and school history and the satellite scene are linked
# in NORTH_HERITAGE.md. Keep explicit heights and storey counts first.
TOKWON_CAMPUS = {
    'w761714965': 10.5, 'w761714964': 9.0,
    'w761714961': 5.0, 'w761714959': 9.0, 'w761714955': 7.5, 'w761714953': 7.5,
    '666008f2-02f5-490d-af3d-a3928280f2c8': 5.0,
    'bbcd2539-eafb-4c75-ba34-d3d53451b4ed': 3.5,
}
# The low roof behind the playground and the narrow building across
# the gate are silhouette estimates. See the Gyenam farm photographs.
GYENAM_GATE = {'w588002140', 'w588002142'}
# Separate service buildings from farmhouses (building=farm). At Gyenam
# the livestock rows are single-storey even where the raster suggests towers.
FARM_SHEDS = ('stable', 'cowshed', 'farm_auxiliary')
INDUSTRY = re.compile('industrial|warehouse|factory|manufactur|barn|greenhouse|shed|창고|공장')
CIVIC = re.compile('school|university|college|hospital|civic|government|public|religious|church|temple|cultural|학교|병원|대학|학원|도서관|극장|문화회관')
BUSINESS = re.compile('commercial|retail|office|hotel|supermarket|kiosk|service|train_station|호텔|백화점|상점|시장')
ROOFS = {'red': 6, 'brown': 15, 'blue': 11, 'green': 1, 'grey': 3, 'gray': 3, 'black': 8, 'white': 14}


# The small square-ended buildings at the ends of large linked greenhouses
# are estimated as single-storey workrooms from the two farm photographs.
# Keep a new building type, height or floor count if one is mapped later.
GLASSHOUSE_ROOMS = {
    'w813713096', 'w813713097', 'w813713098', 'w813713099', 'w813713100',
    'w813713103', 'w813713104', 'w813713105', 'w813713106', 'w813713107',
    'w813713136', 'w813713137', 'w813713138', 'w813713140', 'w813713143',
    'w813713144', 'w813713145', 'w813713146', 'w813713157',
    'w1230593865', 'w1230593866', 'w1230593867', 'w1230593868', 'w1230593869',
    'w1230593870', 'w1230593871', 'w1230593872', 'w1230593873', 'w1230593874',
    'w1230593875', 'w1230593876', 'w1230593877', 'w1230593878', 'w1230593879',
    'w1230593880', 'w1230593882', 'w1230593883',
}


def glasshouse_tags(t, fid):
    if (fid in GLASSHOUSE_ROOMS and t.get('building') == 'yes'
            and not t.get('height') and not t.get('building:levels')):
        return dict(t, building='shed')
    return t


def init():
    global db, model, local
    db = sqlite3.connect('north.sqlite')
    model = Heights()
    local = json.loads(Path('calibrated.json').read_text())


def kind_of(t, area, h):
    b = t.get('building', '')
    text = ' '.join([b, t.get('amenity', ''), t.get('name', '')])
    if b in FARM_SHEDS or INDUSTRY.search(text):
        return 6
    if CIVIC.search(text):
        return 4
    if BUSINESS.search(text):
        return 3
    if b in ('apartments', 'dormitory') or h >= 15:
        return 1
    return 2 if area < 280 else 0


def height_of(t, area, estimated, prior, fid=None):
    raw = num(t.get('height'))
    floors = num(t.get('building:levels'))
    if 2.5 <= raw <= 450:
        return raw, 'height'
    if 0 < floors < 105:
        return floors * 3.1, 'floors'
    if fid in GYENAM_GATE:
        return 4.5, 'photoEstimate'
    if t.get('building') in FARM_SHEDS:
        return (4.5 if area >= 90 else 3.5), 'outbuilding'
    if t.get('building') in ('greenhouse', 'barn', 'shed', 'garage', 'garages'):
        return 3.5, 'outbuilding'
    if fid in SONGDOWON_HEIGHT:
        return SONGDOWON_HEIGHT[fid], 'photoEstimate'
    if fid in POHANG_ROWS:
        return POHANG_ROWS[fid], 'photoEstimate'
    # Haeju Hotel has four full storeys and a partial top storey
    # over the staircase. Keep mapped dimensions when they exist.
    if fid == 'w1024098227' and t.get('building') == 'hotel':
        return 18.0, 'photoEstimate'
    if fid in RAJIN_SHORE_HOMES and t.get('building') == 'yes':
        return RAJIN_SHORE_HOMES[fid][0], 'photoEstimate'
    if fid in RYONPHO_HOMES and t.get('building') == 'yes':
        return RYONPHO_HOMES[fid][0], 'photoEstimate'
    if fid in CHONGSAN_LANE and t.get('building') == 'yes':
        return CHONGSAN_LANE[fid][0], 'photoEstimate'
    if fid in JUNGPHYONG_LANE and t.get('building') == 'yes':
        return JUNGPHYONG_LANE[fid][0], 'photoEstimate'
    if fid in JANGCHON_HOMES and t.get('building') == 'yes':
        return JANGCHON_HOMES[fid], 'photoEstimate'
    # The 235 m strip west of the seafront has a 135 m global match.
    # No comparable tower shadow in the 2025 or 2026 overhead views.
    # Use the large-building fallback of its neighbours for this strip.
    if fid == 'w104016147' and prior and prior > 24 and not estimated:
        return 10, 'size'
    if estimated:
        return estimated, 'calibrated'
    if prior and prior > 24 and fid in TOKWON_CAMPUS:
        return TOKWON_CAMPUS[fid], 'hillsideEstimate'
    if prior and prior > 12:
        # The narrow building behind Chongsan-ri museum does not rise
        # above the central cornice in photo 31722920. Retain its map
        # footprint and use the low-rise fallback for its area class.
        if fid == 'w1075612563':
            return 6.5, 'photoEstimate'
        if fid in RYONGTONG_EAST:
            return RYONGTONG_EAST[fid], 'photoEstimate'
        if fid in RYONGTONG_UPHILL:
            return RYONGTONG_UPHILL[fid], 'hillsideEstimate'
        if fid in SUNGYANG_RIDGE:
            return SUNGYANG_RIDGE[fid], 'hillsideEstimate'
    if prior and area > 15:
        return prior, 'gloBFP'
    # Unknown heights outside the calibration domain. Do not infer high rises from area alone.
    return (4 if area < 75 else 6.5 if area < 350 else 10), 'size'


def parts_of(p):
    if p.is_empty or p.area < 9:
        return
    if p.geom_type == 'Polygon':
        yield p
    elif hasattr(p, 'geoms'):
        for poly in p.geoms:
            yield from parts_of(poly)


def simple(p, depth=0):
    # Ears lost at the 15-vertex limit would close large courtyards. Split around them first.
    x0, z0, x1, z1 = p.bounds
    holes = [geom.Polygon(r) for r in p.interiors if geom.Polygon(r).area > 36]
    huge = x1-x0 > 440 or z1-z0 > 440
    if (holes or huge) and depth < 7:
        if holes and not huge:
            hole = max(holes, key=lambda g: g.area)
            cx = hole.representative_point().x
            clip = geom.box(x0-1, z0-1, cx, z1+1)
        elif x1-x0 > z1-z0:
            clip = geom.box(x0-1, z0-1, (x0+x1)/2, z1+1)
        else:
            clip = geom.box(x0-1, z0-1, x1+1, (z0+z1)/2)
        for half in (p.intersection(clip), p.difference(clip)):
            for g in parts_of(half):
                yield from simple(g, depth+1)
        return
    g = p
    tolerance = .32
    while len(g.exterior.coords) > 16:
        g = p.simplify(tolerance)
        tolerance *= 1.45
    if g.area >= 9:
        yield g


def components(p, parts, records, h, source):
    if parts is None:
        yield p, h, source
        return
    children = []
    for i in parts.query(p):
        tags, child = records[i]
        height = num(tags.get('height'))
        child_h = height or num(tags.get('building:levels')) * 3.1
        if not 3 <= child_h <= 440 or child.area < 24 or not p.contains(child.representative_point()):
            continue
        if child_h - num(tags.get('min_height')) < 2:
            continue
        children.append((child_h, child, 'height' if height else 'floors'))
    if not children:
        yield p, h, source
        return
    # Disjoint upright volumes, highest first. Neither a double shell nor a roof in an open court.
    rest = p
    for top, child, method in sorted(children, key=lambda r: -r[0]):
        overlap = rest.intersection(child)
        if overlap.area < 15:
            continue
        for piece in parts_of(overlap):
            yield piece, top, method
        rest = rest.difference(child)
        if rest.area < 15:
            return
    for piece in parts_of(rest):
        yield piece, h, source


def nearby_fields(gx, gz):
    """Share of cropland and built surface in a roughly 200 m neighbourhood."""
    fn = OUT / f't_{gx}_{gz}.bin'
    if not fn.is_file():
        return None
    raw = zlib.decompress(fn.read_bytes(), -15)
    magic, _, step = struct.unpack_from('<4sHH', raw)
    if magic != b'KPT1':
        raise ValueError(fn)
    n = MACRO//step+1
    cover = np.frombuffer(raw, 'u1', n*n, offset=len(raw)-n*n).reshape(n,n)
    # Group on a common 40 m grid even where the central terrain is denser.
    a = cover[::40//step, ::40//step]
    return tuple(uniform_filter((a == code).astype('f4'), 5, mode='nearest') for code in (11, 0))


def roof_form(t, area, h, kind, color, village):
    """0 flat or ordinary, 1 gable, 2 hip, 3 barrel. Never override a shape tag."""
    tag = t.get('roof:shape')
    if tag:
        return {'gabled': 1, 'hipped': 2, 'half-hipped': 2, 'hipped-and-gabled': 2,
                'pyramidal': 2, 'round': 3}.get(tag, 0)
    if t.get('building') == 'greenhouse':
        return 3
    if kind == 6:
        return int(h <= 10 and area >= 26)
    if kind == 2 and h <= 10.5 and area >= 18:
        if color in (8,15):
            return 2
        if village or t.get('building') in ('detached', 'house', 'bungalow'):
            return 2 if color in (3,5,6,7) and area > 78 else 1
        if color in (6,9,11) and h < 8:
            return 1
    if kind == 0 and village and h <= 8:
        return 1
    return 0


def build(tile):
    gx, gz = tile
    rows = db.execute("""SELECT id,kind,tags,shape FROM features WHERE gx=? AND gz=?
                         AND kind IN ('building','extra','part') ORDER BY kind,id""", tile).fetchall()
    polygons = geom.transform(geom.from_wkb([r[3] for r in rows]), lambda a: (a - [LON, LAT]) * [KX, -KZ])
    invalid = ~geom.is_valid(polygons)
    polygons[invalid] = geom.make_valid(polygons[invalid])
    tags = [json.loads(r[2]) for r in rows]
    boxes = geom.bounds(polygons)
    matched = model.match(boxes)
    size = geom.area(polygons)
    primary = [i for i, r in enumerate(rows) if r[1] == 'building']
    extra = [i for i, r in enumerate(rows) if r[1] == 'extra']
    parts = [(tags[i], polygons[i]) for i, r in enumerate(rows) if r[1] == 'part']
    part_tree = geom.STRtree([p for t, p in parts]) if parts else None
    # De-duplicate the two vintages. Retain an external building only if no OSM footprint occupies it.
    duplicates = set()
    if primary and extra:
        left, right = geom.STRtree(polygons[primary]).query(polygons[extra], predicate='intersects')
        ii, jj = np.asarray(extra)[left], np.asarray(primary)[right]
        intr = geom.area(geom.intersection(polygons[ii], polygons[jj]))
        duplicates.update(ii[intr > np.minimum(size[ii], size[jj]) * .12].tolist())
    stats = Counter()
    slots = defaultdict(list)
    core = central(gx, gz)
    roofs = np.load(f'roofs/{gx}_{gz}.npy') if core else None
    density = nearby_fields(gx,gz)
    # Sort order is stable for the two vintages of footprint. Reject evidence
    # outside the polygon, including holes, then test the final clipped part.
    with np.load(f'roofs/observed_{gx}_{gz}.npz') as cache:
        if int(cache['count']) != len(primary)+len(extra):
            raise ValueError('Run regional_roofs.py again for this building inventory')
        ids, sx, sz, colors = (cache[k] for k in ('i','x','z','color'))
    valid = geom.contains_xy(polygons[ids], sx, sz)
    ids, sx, sz, colors = (a[valid] for a in (ids, sx, sz, colors))
    candidates = np.searchsorted(ids, np.arange(len(primary)+len(extra)+1))
    far = []
    for i in primary + extra:
        fid = rows[i][0]
        t = tags[i]
        if fid in EXCLUDE:
            stats['specialSites'] += 1
            continue
        if i in duplicates:
            stats['duplicateExtras'] += 1
            continue
        if size[i] < 9 or t.get('building') in ('roof', 'collapsed', 'demolished', 'ruins', 'ship') or t.get('location') == 'underground':
            stats['smallOrOpen'] += 1
            continue
        t = glasshouse_tags(t, fid)
        if fid == 'w1024098227' and t.get('building') == 'yes' and t.get('tourism') == 'hotel':
            t = dict(t, building='hotel')
        height, method = height_of(t, size[i], local.get(fid), matched[i], fid)
        color = ROOFS.get(t.get('roof:colour'))
        if method == 'photoEstimate' and fid in RYONGTONG_EAST and not t.get('roof:colour'):
            color = 8
        farm_home = (CHONGSAN_LANE.get(fid) or JUNGPHYONG_LANE.get(fid) or
                     RYONPHO_HOMES.get(fid) or RAJIN_SHORE_HOMES.get(fid)) if method == 'photoEstimate' else None
        if farm_home and not t.get('roof:colour'):
            color = farm_home[1]
        lane = method == 'photoEstimate' and fid in JANGCHON_HOMES
        if lane and not t.get('roof:colour'):
            color = 6 if height >= 8.5 else 11
        seen = False
        for footprint in parts_of(polygons[i]):
            for part, elev, source in components(footprint, part_tree, parts, height, method):
                for poly in simple(part):
                    a, b, c, d = poly.bounds
                    cx, cz = (a+c)/2, (b+d)/2
                    tx, tz = math.floor(cx/500), math.floor(cz/500)
                    # Keep multi-parts owned by their source macro unless a large geometry spans another one.
                    if (tx >> 5, tz >> 5) != tile:
                        tx, tz = min(max(tx, gx*32), gx*32+31), min(max(tz, gz*32), gz*32+31)
                    x0, z0 = tx*500 - 250, tz*500 - 250
                    pts = [(round((x-x0)*64), round((z-z0)*64)) for x, z in list(poly.exterior.coords)[:-1]]
                    if any(min(p) < 0 or max(p) > 65535 for p in pts):
                        stats['outOfSlot'] += 1
                        continue
                    if len(set(pts)) < 3:
                        continue
                    roof = color
                    if not roof and roofs is not None and poly.area >= 65:
                        col, row = round((cx-gx*MACRO)/10), round((cz-gz*MACRO)/10)
                        if 0 <= row <= 1600 and 0 <= col <= 1600 and geom.contains_xy(poly, gx*MACRO+col*10, gz*MACRO+row*10):
                            roof = int(roofs[row, col])
                            if roof:
                                stats['spectralRoof' if core else 'regionalRoof'] += 1
                    if not roof and poly.area >= 65:
                        for obs in range(candidates[i], candidates[i+1]):
                            if geom.contains_xy(poly, sx[obs], sz[obs]):
                                roof = int(colors[obs])
                                stats['nativeRoof'] += 1
                                break
                    kind = kind_of(t, size[i], elev)
                    # Small courtyard houses in the photographed Kaesong old town.
                    # A dark roof class is a visual estimate, never an individual
                    # historic designation. Keep known colour, height and storey tags.
                    if (tile == (-3,-3) and kind == 2 and not color and roof in (None,0,3,5)
                            and size[i] <= 210 and elev <= 11.5
                            and (126.5498-LON)*KX < cx < (126.5658-LON)*KX
                            and (LAT-37.9810)*KZ < cz < (LAT-37.9722)*KZ):
                        roof = 8
                        if source in ('gloBFP', 'size') and elev > 6:
                            elev = 5.5
                            source = 'oldTownEstimate'
                        stats['darkTile'] += 1
                    if not roof:
                        # Retain the previous light sheet fallback when reclassifying a farm row.
                        metal = kind == 6 and t.get('building') not in ('stable', 'farm_auxiliary')
                        roof = 10 if elev > 35 else 4 if metal else 3 if size[i] > 130 else 5
                    glass = t.get('building:material') == 'glass'
                    elev = min(max(elev, 3.5), 465)
                    code = round(2*elev) if elev <= 90 else 180 + round((elev-90)/5)
                    village = False
                    if density is not None and kind in (0,2):
                        u = min(400, max(0, round((cx-gx*MACRO)/40)))
                        v = min(400, max(0, round((cz-gz*MACRO)/40)))
                        village = density[0][v,u] >= .12 or density[1][v,u] < .50
                    shape = roof_form(t, size[i], elev, kind, roof, village)
                    estimated = not t.get('roof:shape')
                    if farm_home and estimated:
                        shape = farm_home[2]
                    if lane and estimated:
                        shape = 1
                    stats[('flatOrOther','gabled','hipped','barrel')[shape]] += 1
                    if not estimated:
                        stats['shapeTag'] += 1
                    # KP-only SKRB extension. Bits 13,14 select the profile,
                    # bit 15 distinguishes inference from a mapped roof shape.
                    hd = (len(pts) | (kind << 4) | (glass << 7) | (roof << 8) |
                          ((source != 'height') << 12) | (shape << 13) | (estimated << 15))
                    buf = struct.pack(f'<HBB{len(pts)*2}H', hd, code, 0, *(v for p in pts for v in p))
                    slots[(tz & 31)*32+(tx & 31)].append(buf)
                    seen = True
                    stats['volumes'] += 1
                    stats[source] += 1
                    if core and (elev >= 17 or poly.area >= 380):
                        rect = geom.oriented_envelope(poly)
                        coords = list(rect.exterior.coords)
                        width = math.dist(coords[0], coords[1])
                        depth = math.dist(coords[1], coords[2])
                        if min(width, depth) >= 4:
                            angle = math.atan2(coords[1][1]-coords[0][1], coords[1][0]-coords[0][0])
                            far.append([round(rect.centroid.x), round(rect.centroid.y), round(width), round(depth),
                                        round(elev), round(angle*180/math.pi) % 180, roof, kind])
        if seen:
            stats[rows[i][1]] += 1
    if slots:
        write_macro('m', b'SKRB', tile, slots)
    if core:
        Path(f'roofs/far_{gx}_{gz}.json').write_text(json.dumps(far, separators=(',', ':')))
    return stats, max(map(len, slots.values()), default=0)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--central', action='store_true')
    parser.add_argument('--jobs', type=int, default=3)
    args = parser.parse_args()
    db = sqlite3.connect('north.sqlite')
    keys = db.execute("SELECT DISTINCT gx,gz FROM features WHERE kind IN ('building','extra')").fetchall()
    db.close()
    keys = sorted(t for t in keys if not args.central or central(*t))
    keys.sort(key=lambda t: not central(*t))
    totals = Counter()
    maximum = 0
    with ProcessPoolExecutor(args.jobs, initializer=init) as pool:
        for i, (n, count) in enumerate(pool.map(build, keys)):
            totals.update(n)
            maximum = max(maximum, count)
            if i < 4 or i % 50 == 0:
                print(i, keys[i], n, count, flush=True)
    print('Total', totals, 'max', maximum)
    Path('buildings.json').write_text(json.dumps(dict(totals, maxPerSlot=maximum)))


if __name__ == '__main__':
    main()
