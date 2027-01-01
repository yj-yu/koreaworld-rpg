"""Place estimated public storefronts on uniquely matching, street-facing KP footprints."""

import json
import math
import re
import sqlite3
import struct
import zlib
from collections import Counter, defaultdict

import numpy as np
import osmium
import shapely as geom
from buildings import EXCLUDE
from sources import HERITAGE, KX, KZ, LAT, LON, MACRO, OUT, PUBLIC, country
from streets import road_spec

# A shop category is evidence of land use, not of a particular trading name.
# No names, contact details, opening hours, prices or node IDs in the game.
KINDS = {
    "restaurant": "meal",
    "fast_food": "meal",
    "food_court": "meal",
    "cafe": "cafe",
    "ice_cream": "cafe",
    "tea": "cafe",
    "pharmacy": "pharmacy",
    "chemist": "goods",
    "books": "book",
    "stationery": "book",
    "photo": "photo",
    "hairdresser": "barber",
    "florist": "flower",
    "clothes": "cloth",
    "shoes": "goods",
    "fabric": "cloth",
    "department_store": "department",
    "convenience": "shop",
    "general": "goods",
    "yes": "shop",
    "variety_store": "goods",
    "greengrocer": "fruit",
    "supermarket": "shop",
    "seafood": "food",
    "butcher": "food",
    "bakery": "bakery",
    "confectionery": "food",
    "dairy": "food",
    "food": "food",
    "beverages": "drink",
    "kiosk": "shop",
    "mall": "shop",
    "gift": "goods",
}
OTHER = {
    "library",
    "theatre",
    "school",
    "clinic",
    "bank",
    "social_centre",
    "marketplace",
    "post_office",
    "hospital",
    "doctors",
    "university",
    "kindergarten",
    "cinema",
    "arts_centre",
    "place_of_worship",
}
BLOCKS = {
    "yes",
    "commercial",
    "retail",
    "shop",
    "restaurant",
    "supermarket",
    "cafe",
    "kiosk",
}
counts = Counter()


def category(t):
    typ = (
        t.get("shop")
        if t.get("shop") not in (None, "yes")
        else t.get("amenity", t.get("shop"))
    )
    if typ not in KINDS:
        return
    name = t.get("name:ko") or t.get("name") or ""
    if (
        not re.search("[가-힣]", name)
        or len(name) > 40
        or re.search(
            "연구소|병원|철도|병영|관사|사령부|공장|학교|[0-9]{4}|https?|@", name
        )
    ):
        return
    if (
        t.get("location") == "underground"
        or t.get("indoor") == "yes"
        or t.get("level", "0") != "0"
    ):
        return
    if (
        t.get("access") in ("private", "no")
        or t.get("military")
        or t.get("disused") == "yes"
    ):
        return
    if re.search(
        "려관|호텔|건강쎈터|샘물공급소|시장$|전시장|종합편의|사택|교육관", name
    ):
        return
    # Stop at the class of premises. Names can differ across map editions.
    for token, kind in (
        ("백화점", "department"),
        ("꽃상점", "flower"),
        ("식료품", "food"),
        ("수산물", "fish"),
        ("고기상점", "meat"),
    ):
        if token in name.replace(" ", "") and typ not in (
            "restaurant",
            "fast_food",
            "cafe",
        ):
            return kind
    if typ == "department_store":
        return "shop"
    return KINDS[typ]


def nodes():
    boundary = country()
    geom.prepare(boundary)
    pts = defaultdict(list)
    stream = osmium.FileProcessor("north-korea.osm.pbf", osmium.osm.NODE)
    for item in stream.with_filter(
        osmium.filter.KeyFilter("shop", "amenity", "tourism")
    ):
        t = item.tags
        if (
            "shop" not in t
            and t.get("amenity") not in KINDS
            and t.get("amenity") not in OTHER
            and "tourism" not in t
        ):
            continue
        lo, la = item.location.lon, item.location.lat
        if not geom.contains_xy(boundary, lo, la):
            continue
        x, z = (lo - LON) * KX, (LAT - la) * KZ
        rec = ("n" + str(item.id), category(t), x, z)
        if rec[1]:
            counts["nodes"] += 1
        for a in range(
            math.floor((x - 320) / MACRO), math.floor((x + 320) / MACRO) + 1
        ):
            for b in range(
                math.floor((z - 320) / MACRO), math.floor((z + 320) / MACRO) + 1
            ):
                pts[a, b].append(rec)
    return pts


def vectorized(blobs):
    return geom.transform(geom.from_wkb(blobs), lambda a: (a - [LON, LAT]) * [KX, -KZ])


def inventory(db):
    raw = nodes()
    by_way = defaultdict(dict)
    for (
        gx,
        gz,
        fid,
        t,
    ) in db.execute("""SELECT gx,gz,id,tags FROM features WHERE kind='building'
                                   AND (instr(tags,'"shop"') OR instr(tags,'"amenity"')) ORDER BY id"""):
        kind = category(json.loads(t))
        if kind:
            by_way[gx, gz][fid] = kind
            counts["buildings"] += 1
    tiles = set(by_way) | {k for k, pts in raw.items() if any(x[1] for x in pts)}
    print("Candidate cells", len(tiles), counts, flush=True)
    targets = {}
    # All possible containing polygons in this or a neighbouring cell, even
    # when one of the footprints is an excluded landmark or private home.
    contains = defaultdict(set)
    rejected = Counter()
    for cell in sorted(tiles):
        batch = db.execute(
            """SELECT id,tags,shape FROM features WHERE gx=? AND gz=? AND kind='building'
                            ORDER BY id""",
            cell,
        ).fetchall()
        if not batch:
            continue
        polygons = vectorized([b[2] for b in batch])
        pts = raw[cell]
        tenants = defaultdict(list)
        if pts:
            pt = geom.points([(p[2], p[3]) for p in pts])
            ii, jj = geom.STRtree(polygons).query(pt, predicate="within")
            for i, j in zip(ii, jj):
                tenants[j].append(pts[i])
                contains[pts[i][0]].add(batch[j][0])
        for j, (fid, tags, _) in enumerate(batch):
            kind = by_way[cell].get(fid)
            group = tenants.get(j, [])
            if not kind and not any(n[1] for n in group):
                continue
            if fid in EXCLUDE:
                rejected["custom"] += 1
                continue
            if len(group) > 1:
                rejected["shared"] += 1
                continue
            if group and (group[0][1] is None or kind and group[0][1] != kind):
                rejected["conflict"] += 1
                continue
            if group:
                kind = group[0][1]
            t = json.loads(tags)
            if t.get("building") not in BLOCKS:
                rejected["type_" + t.get("building", "")] += 1
                continue
            if (
                t.get("location") == "underground"
                or t.get("level", "0") != "0"
                or t.get("access") in ("private", "no")
                or any(
                    k in t
                    for k in (
                        "office",
                        "power",
                        "tourism",
                        "military",
                        "historic",
                        "religion",
                        "healthcare",
                        "industrial",
                    )
                )
            ):
                rejected["other"] += 1
                continue
            if ("amenity" in t or "shop" in t) and not category(t):
                rejected["ambiguous"] += 1
                continue
            poly = polygons[j]
            if poly.geom_type == "MultiPolygon" and len(poly.geoms) == 1:
                poly = poly.geoms[0]
            if (
                not poly.is_valid
                or poly.geom_type != "Polygon"
                or len(poly.interiors)
                or not (23 < poly.area < 4700)
            ):
                rejected["shape"] += 1
                continue
            targets[fid] = (kind, poly, group[0] if group else None, cell)
    result = {
        fid: v for fid, v in targets.items() if not v[2] or len(contains[v[2][0]]) == 1
    }
    print("Rejected", rejected, flush=True)
    print(
        "Unambiguous", len(result), Counter(v[0] for v in result.values()), flush=True
    )
    return result


def neighbours(targets):
    cells = defaultdict(set)
    for _, poly, _, _ in targets.values():
        x, z = poly.centroid.coords[0]
        for i in range(math.floor(x / 500) - 1, math.floor(x / 500) + 2):
            for j in range(math.floor(z / 500) - 1, math.floor(z / 500) + 2):
                cells[i >> 5, j >> 5].add((i, j))
    return cells


def packed(cells):
    # Quantize the same way as readSlot(), including half ties below zero.
    for (gx, gz), slots in sorted(cells.items()):
        file = OUT / f"m_{gx}_{gz}.bin"
        if not file.exists():
            continue
        b = zlib.decompress(file.read_bytes(), -15)
        assert b[:4] == b"SKRB"
        for tx, tz in sorted(slots):
            slot = (tz & 31) * 32 + (tx & 31)
            pos, end = struct.unpack_from("<II", b, 4 + slot * 4)
            if pos == end:
                continue
            (n,) = struct.unpack_from("<H", b, pos)
            pos += 2
            for _ in range(n):
                hd, h8, _ = struct.unpack_from("<HBB", b, pos)
                nv = hd & 15
                pos += 4
                if not nv:
                    raise ValueError("Expected a polygon")
                pts = struct.unpack_from(f"<{nv * 2}H", b, pos)
                pos += nv * 4
                ring = tuple(
                    (v * 10 + 32) // 64 + ((tz if k & 1 else tx) * 500 - 250) * 10
                    for k, v in enumerate(pts)
                )
                poly = geom.Polygon(np.reshape(ring, (-1, 2)) * 0.1)
                if poly.is_valid:
                    yield poly, (tx, tz), ring, (hd >> 4) & 7, h8, hd >> 13 & 3
            assert pos == end


def street_segments(db, cells):
    skip = {fid for s in HERITAGE for fid in s.get("ways", [])}
    for tile in sorted(cells):
        batch = db.execute(
            """SELECT id,tags,shape FROM features WHERE gx=? AND gz=?
                            AND kind='road' ORDER BY id""",
            tile,
        ).fetchall()
        if not batch:
            continue
        lines = vectorized([r[2] for r in batch])
        for (fid, t, _), line in zip(batch, lines):
            if fid in skip:
                continue
            tags = json.loads(t)
            kind = tags.get("highway")
            if (
                not kind
                or kind in ("steps", "cycleway", "track", "path")
                or kind.endswith("_link")
            ):
                continue
            if (
                tags.get("tunnel", "no") != "no"
                or tags.get("bridge", "no") != "no"
                or tags.get("location") == "underground"
            ):
                continue
            if tags.get("access") in ("private", "no"):
                continue
            spec = road_spec(tags, fid)
            if spec and 1 <= spec[0] <= 6:
                yield line, spec[2] / 20, spec[0], fid


def choose(poly, streets, roads, buildings):
    options = []
    ring = poly.exterior
    winding = 1 if ring.is_ccw else -1
    for i, ((a, b), (c, d)) in enumerate(zip(ring.coords, ring.coords[1:])):
        size = math.hypot(c - a, d - b)
        if size < 5.7:
            continue
        ux, uz = (c - a) / size, (d - b) / size
        nx, nz = uz * winding, -ux * winding
        x, z = (a + c) * 0.5, (b + d) * 0.5
        center = geom.Point(x, z)
        near = streets.query(center, predicate="dwithin", distance=57)
        if not len(near):
            continue
        # The canopy and shopfront stay outside the wall and face an open
        # path. A courtyard wall that looks through its own building fails.
        half = min(size * 0.44, 5.4)

        def at(u, v, x=x, z=z, ux=ux, uz=uz, nx=nx, nz=nz):
            return (x + u * ux + v * nx, z + u * uz + v * nz)

        apron = geom.Polygon(
            [at(-half, 0.06), at(half, 0.06), at(half, 1.22), at(-half, 1.22)]
        )
        if len(buildings.query(apron, predicate="intersects")):
            continue
        # Keep the projection out of intersecting road surfaces too.
        if any(
            roads[j][2] < 6 and apron.distance(roads[j][0]) < roads[j][1] for j in near
        ):
            continue
        for j in near:
            line, r, kind, fid = roads[j]
            point = line.interpolate(line.project(center))
            dx, dz = point.x - x, point.y - z
            distance = math.hypot(dx, dz)
            if distance < max(r + 1.32, 2.45):
                continue
            align = (nx * dx + nz * dz) / distance
            if align < 0.69:
                continue
            sight = geom.Polygon(
                [at(-half * 0.82, 0.19), at(half * 0.82, 0.19), point.coords[0]]
            )
            if len(buildings.query(sight, predicate="intersects")):
                continue
            grade = (
                (distance - r)
                + 16 * (1 - align)
                + min(kind, 5) * 0.67
                - min(20, size) * 0.36
            )
            options.append(
                (grade, i, fid, round(size, 2), round(distance - r, 2), x, z, nx, nz)
            )
    return min(options) if options else None


def arrange(db, targets):
    cells = neighbours(targets)
    records = list(packed(cells))
    print("Nearby packed footprints", len(records), flush=True)
    tree = geom.STRtree([r[0] for r in records])
    seen = Counter(r[2][:4] for r in records)
    ways = list(street_segments(db, cells))
    roads = geom.STRtree([r[0] for r in ways])
    rows = []
    for fid, (name, p, source, _) in sorted(targets.items()):
        overlap = []
        for j in tree.query(p, predicate="intersects"):
            q = records[j][0]
            area = p.intersection(q).area
            if area / (p.area + q.area - area) > 0.94:
                overlap.append(j)
        if len(overlap) != 1:
            counts["part or missing"] += 1
            continue
        poly, slot, ring, k, h8, shape = records[overlap[0]]
        if seen[ring[:4]] != 1 or k in (4, 5, 6, 7) or shape == 3:
            counts["ambiguous block"] += 1
            continue
        side = choose(poly, roads, ways, tree)
        if side is None:
            counts["no open frontage"] += 1
            continue
        if (
            fid == "w595030682"
            and source
            and source[0] == "n2935190511"
            and name == "book"
        ):
            # The lettering is legible in a separate photograph. See NORTH.md.
            name = "foreign"
        edge = (side[1] + 1) * (-1 if poly.exterior.is_ccw else 1)
        rows.append(
            (
                slot,
                ring[:4],
                edge,
                name,
                fid,
                source and source[0],
                side[2:],
                k,
                h8,
                shape,
            )
        )
    return sorted(rows)


def main():
    counts.clear()
    with sqlite3.connect("north.sqlite") as db:
        rows = arrange(db, inventory(db))
    grouped = defaultdict(list)
    for slot, ring, edge, kind, *_ in rows:
        grouped[slot].append([*ring, edge, kind])
    if not grouped:
        raise ValueError("No street-facing shops")
    # Only the worker in a cell with these public places imports the table.
    # The world index holds a sparse list of cell coordinates, not identities.
    data = "// OpenStreetMap contributors, ODbL 1.0. Generated by scripts/north/fronts.py.\n"
    data += "// Edge orientation and ground-floor layouts are estimates.\n"
    lines = [
        json.dumps([*slot, items], separators=(",", ":"))
        for slot, items in sorted(grouped.items())
    ]
    data += "export const counters = [\n  " + ",\n  ".join(lines) + "\n];\n"
    (PUBLIC / "app-ext/north-shops.js").write_text(data, encoding="utf-8")
    (OUT / "front-cells.json").write_text(
        json.dumps(sorted(grouped), separators=(",", ":"))
    )
    print(
        "Shopfronts",
        len(rows),
        "cells",
        len(grouped),
        counts,
        Counter(q[3] for q in rows),
    )
    return rows


if __name__ == "__main__":
    main()
