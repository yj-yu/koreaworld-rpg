"""Bake bus route variants from Geofabrik's South Korea extract."""
import argparse
import hashlib
import json
from collections import defaultdict
from pathlib import Path

import osmium as osm

from osm_stops import clean, direction, directional_calls, distance, extract, ordered_stops, service_type

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/data/regional-transit"
# Shard by service name, grouping both directions together even if the last
# stop is in another county. Unrecognized networks are left out.
SERVICES = """
경주 포항 영덕 울진 청송 울릉 원주 평택 천안 익산 서산 계룡 세종 인천 대전 광주 울산 부산
하남 부천 용인 군포 파주 김포 안양 수원 성남 남양주 의왕 안산 고양 화성 오산 시흥
""".split()


def service_area(tags, stops):
    name = tags.get("name:ko") or tags.get("name", "")
    token = name.split(" ")[0]
    for area in SERVICES:
        if token in (area, area + "시", area + "군", area + "버스", area + "광역시"):
            # Avoid combining Gyeonggi's Gwangju and Gwangju Metropolitan City.
            if area == "광주" and stops[0]["lat"] > 36:
                return "경기 광주"
            return area
    return None


def pack(name, source, variants):
    slug = "osm-" + name.encode().hex()
    stops, routes, indices = [], [], {}
    seen = set()
    for rid, tags, calls, estimated in sorted(variants, key=lambda row: row[0]):
        label = clean(tags["ref"])
        signature = label, tuple(stop["id"] for stop in calls)
        if not label or signature in seen:
            continue
        seen.add(signature)
        sequence = []
        for stop in calls:
            if stop["id"] not in indices:
                indices[stop["id"]] = len(stops)
                stops.append(stop)
            sequence.append(indices[stop["id"]])
        routes.append(dict(id=f"r{rid}", name=label, direction=direction(tags, calls),
                           kind=service_type(tags), stops=sequence, orderEstimated=estimated))
    return dict(id=slug, name=name, source=source, stops=stops, routes=routes)


def encode(value):
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n").encode()


def bake(filename, output):
    reader = osm.io.Reader(str(filename))
    timestamp = reader.header().get("osmosis_replication_timestamp")
    reader.close()
    if not timestamp:
        raise ValueError("Expected a dated Geofabrik extract")
    source = f"© OpenStreetMap contributors, ODbL 1.0, Geofabrik {timestamp[:10]}"
    groups = defaultdict(list)
    relations, nodes = extract(filename)
    for rid, tags, members in relations:
        if sum(ref in nodes for ref, role in members) < .8 * len(members):
            continue
        calls = ordered_stops(members, nodes)
        if not calls:
            continue
        estimated = any(not role or ref not in nodes for ref, role in members)
        if not any(role for _, role in members):
            calls = directional_calls(tags, calls)
        if len(calls) < 5 or any(distance(a, b) > 8000 for a, b in zip(calls, calls[1:])):
            continue
        if any("하차전용" in stop["name"] for stop in calls[:-1]):
            continue
        area = service_area(tags, calls)
        if area:
            groups[area].append((rid, tags, calls, estimated))
    if not groups:
        raise ValueError("No usable bus relations")
    files, regions = {}, []
    for name, variants in sorted(groups.items()):
        data = pack(name, source, variants)
        lon = [stop["lon"] for stop in data["stops"]]
        lat = [stop["lat"] for stop in data["stops"]]
        bounds = [min(lon), min(lat), max(lon), max(lat)]
        content = encode(data)
        if len(content) > 650_000:
            raise ValueError(f"Review {name} pack size before publishing")
        files[data["id"] + ".json"] = content
        regions.append(dict(id=data["id"], name=name, bbox=bounds,
                            stops=len(lat), routes=len(data["routes"])))
        print(name, len(lat), len(data["routes"]), len(content))

    checksum = hashlib.sha256()
    with filename.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            checksum.update(block)
    files["index.json"] = encode(dict(
        source=source, license="https://www.openstreetmap.org/copyright",
        extract="https://download.geofabrik.de/asia/south-korea.html",
        timestamp=timestamp, sha256=checksum.hexdigest(), regions=regions))
    output.mkdir(exist_ok=True, parents=True)
    for key, content in files.items():
        (output / key).write_bytes(content)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("extract", type=Path)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    bake(args.extract, args.output)
