"""Shared relation stream, geometry assembly and offline route CLI."""
from argparse import ArgumentParser
from collections import Counter
import json
from pathlib import Path
import sys

import osmium

from route_metrics import add_stats, clean_routes, length_m

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "trail-source"))
from route_geometry import assemble, read_ways


def relations(source, modes, metadata):
    stream = osmium.FileProcessor(str(source), osmium.osm.RELATION)
    selected = osmium.filter.TagFilter(*[("route", mode) for mode in modes])
    for relation in stream.with_filter(selected):
        tags = metadata(relation.tags)
        if not tags:
            continue
        # Nested relations preserve a gap, not an invented straight connector.
        members = [(m.ref, m.role) if m.type == "w" else (None, "")
                   for m in relation.members if m.type in ("w", "r")]
        if any(ref is not None for ref, _ in members):
            yield dict(tags, id=f"r{relation.id}", members=members)


def bake(source, modes, metadata, allow_way, min_path_m, min_total_m):
    candidates = list(relations(source, modes, metadata))
    refs = {ref for route in candidates for ref, _ in route["members"] if ref is not None}
    attributes = {}
    ways = read_ways(source, refs, allow_way, attributes)
    for route in candidates:
        members = route.pop("members")
        groups = []
        paths, used = assemble(members, ways, groups)
        route.update(paths=paths, ways=used, groups=groups)
        if len(paths) != 1 or len(used) != len(members):
            route["partial"] = True
    result = clean_routes(candidates, min_path_m, min_total_m)
    for route in result:
        add_stats(route, ways, attributes)
        for key in ("stepsM", "pavedM", "unpavedM", "surfaceM"):
            route[key] = sum(group[key] for group in route["pathStats"])
        del route["groups"]
    return result


def run(extractor, description):
    parser = ArgumentParser(description=description)
    parser.add_argument("pbf", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.output.suffix != ".json":
        parser.error("choose a .json target")
    routes = extractor(args.pbf)
    if not routes:
        parser.error("no named routes found")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(routes, ensure_ascii=False, separators=(",", ":")),
                           encoding="utf-8")
    print(dict(Counter(r["kind"] for r in routes)))
    paths = [path for route in routes for path in route["paths"]]
    print(len(paths), "paths,", round(sum(map(length_m, paths)) / 1000, 1), "mapped km")
