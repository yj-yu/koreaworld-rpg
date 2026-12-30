"""Compile additional mapped bathing areas without changing curated beaches.

Python 3.10+, osmium 4.4.0, shapely 2.1.2
python scripts/bathing-areas/extract.py south-korea-261210.osm.pbf [--check]
OpenStreetMap contributors (ODbL 1.0), Geofabrik South Korea.
The geometries describe beach features, not verified swimming conditions.
"""
from argparse import ArgumentParser
from collections import Counter
import json
from pathlib import Path
import re
import unicodedata

import osmium
import shapely

ROOT = Path(__file__).resolve().parents[2]
CURATED = ROOT / "data/osm-beaches.json"
OUTPUT = ROOT / "data/osm-bathing-areas.json"
NAME = re.compile(r"해수욕장|해변|모래사장|비치")
REJECT = re.compile(r"폐쇄|공사중|예정|임시|금지|[<>;\u2013\u2014\u00b7]")


def accepted_name(tags):
    """Keep Korean names for mapped beaches, excluding restricted areas."""
    if tags.get("natural") != "beach":
        return None
    if tags.get("access") not in (None, "yes", "permissive", "public"):
        return None
    if tags.get("swimming") == "no" or tags.get("area") == "no":
        return None
    if any(tags.get(key) not in (None, "no") for key in (
            "military", "disused", "proposed", "abandoned", "construction")):
        return None
    name = unicodedata.normalize("NFC", tags.get("name:ko") or tags.get("name", ""))
    name = " ".join(name.split())
    if not NAME.search(name) or NAME.fullmatch(name) or REJECT.search(name):
        return None
    return name


def read_areas(source, regions=None):
    factory = osmium.geom.WKBFactory()
    tags = [("natural", "beach")]
    if regions is not None:
        tags.append(("admin_level", "4"))
    stream = (
        osmium.FileProcessor(str(source))
        .with_locations("sparse_mem_array")
        .with_areas(osmium.filter.TagFilter(*tags))
        .with_filter(osmium.filter.EntityFilter(osmium.osm.AREA))
        .with_filter(osmium.filter.TagFilter(*tags))
    )
    for area in stream:
        if (regions is not None and area.tags.get("admin_level") == "4"
                and area.tags.get("boundary") == "administrative" and not area.from_way()):
            name = area.tags.get("name:ko") or area.tags.get("name")
            if name:
                shape = shapely.from_wkb(factory.create_multipolygon(area))
                if not shape.is_valid:
                    shape = shapely.make_valid(shape)
                shapely.prepare(shape)
                regions.append((name, shape))
            continue
        name = accepted_name(area.tags)
        if not name:
            continue
        key = ("way/" if area.from_way() else "relation/") + str(area.orig_id())
        # libosmium builds closed rings and attaches inner rings to the
        # correct outer component. Never synthesize a shore from an open way.
        try:
            geometry = shapely.from_wkb(factory.create_multipolygon(area))
        except (RuntimeError, shapely.GEOSException) as error:
            raise ValueError(f"Cannot assemble {key}") from error
        yield key, name, geometry


def polygons(shape):
    """Explicit [outer, hole, ...] arrays per connected component, in WGS84."""
    if shape.geom_type not in ("Polygon", "MultiPolygon") or shape.is_empty or not shape.is_valid:
        raise ValueError("Expected valid non-empty polygon geometry")
    return [
        [list(ring.coords) for ring in (part.exterior, *part.interiors)]
        for part in shapely.get_parts(shapely.normalize(shape))
    ]


def compile_sites(areas, curated):
    reserved = [shapely.Polygon(row["ring"]) for row in curated.values()]
    counts = Counter()
    sites = []
    accepted = []
    region = shapely.box(124, 33, 132, 39)
    for key, name, shape in areas:
        if shape.is_empty or not shape.is_valid:
            counts["invalid"] += 1
            continue
        if not region.covers(shape):
            counts["outside"] += 1
            continue
        if any(old.intersects(shape) for old in reserved):
            counts["curated overlap"] += 1
            continue
        sites.append({"id": key, "name": name, "polygons": polygons(shape)})
        accepted.append(shape)
    # A multipolygon's tagged outer way can also appear as its own
    # beach. Combining them silently would fill the relation's holes.
    tree = shapely.STRtree(accepted)
    for i, shape in enumerate(accepted):
        for j in tree.query(shape):
            if j < i and shape.intersection(accepted[j]).area > 0:
                raise ValueError(f"Review overlapping beaches {sites[i]['id']} and {sites[j]['id']}")
    sites.sort(key=lambda site: site["id"])
    if not sites or len(sites) != len({site["id"] for site in sites}):
        raise ValueError("Empty or duplicated beach source")
    return sites, counts


def coverage(sites, regions):
    """Count a named site once, even when several polygons form it."""
    totals = Counter()
    for site in sites:
        shape = shapely.MultiPolygon([
            shapely.Polygon(p[0], p[1:]) for p in site["polygons"]
        ])
        label = shapely.point_on_surface(shape)
        matches = [name for name, region in regions if region.contains(label)]
        totals[matches[0] if len(matches) == 1 else "unassigned"] += 1
    return totals


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("pbf", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--regions", action="store_true", help="Report area counts from OSM level 4")
    args = parser.parse_args()
    with osmium.io.Reader(str(args.pbf)) as reader:
        stamp = reader.header().get("osmosis_replication_timestamp")
    metadata = {
        "source": "OpenStreetMap contributors (ODbL 1.0), Geofabrik South Korea, natural=beach",
        "timestamp": stamp,
        "coordinates": "WGS84 [lon,lat], polygons [outer, hole, ...]",
    }
    curated = json.loads(CURATED.read_text(encoding="utf8"))["beaches"]
    regions = [] if args.regions else None
    sites, counts = compile_sites(read_areas(args.pbf, regions), curated)
    if args.regions:
        print(coverage(sites, regions))
    raw = json.dumps({**metadata, "sites": sites}, ensure_ascii=False, separators=(",", ":"))
    if args.check:
        if OUTPUT.read_bytes() != raw.encode("utf8"):
            raise SystemExit("Rebuild data/osm-bathing-areas.json")
    else:
        OUTPUT.write_text(raw, encoding="utf8")
    print(len(sites), "sites", dict(counts))


if __name__ == "__main__":
    main()
