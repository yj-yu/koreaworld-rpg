"""Extract ordered stops only. Ways and unnamed relation members are not inferred."""
from math import hypot
import re


def clean(value):
    return re.sub(r"[\u2013\u2014]", "-", value.replace("\u00b7", ",")).strip()


def distance(a, b):
    return hypot((a["lat"] - b["lat"]) * 110950, (a["lon"] - b["lon"]) * 88237)


def extract(filename):
    import osmium as osm
    relations, wanted, nodes = [], set(), {}
    reader = osm.FileProcessor(str(filename), osm.osm.RELATION)
    for relation in reader.with_filter(osm.filter.TagFilter(("route", "bus"))):
        tags = dict(relation.tags)
        if tags.get("type") != "route" or not tags.get("ref"):
            continue
        if tags.get("access") in ("no", "private") or tags.get("reservation") == "required":
            continue
        members = [(m.ref, m.role) for m in relation.members if m.type == "n"]
        if len(members) < 3 or any("backward" in role for _, role in members):
            continue
        wanted.update(ref for ref, _ in members)
        relations.append((relation.id, tags, members))

    reader = osm.FileProcessor(str(filename), osm.osm.NODE)
    for node in reader.with_filter(osm.filter.IdFilter(list(wanted))):
        tags = node.tags
        label = clean(tags.get("name:ko") or tags.get("name", ""))
        if not label or not node.location.valid():
            continue
        kind = tags.get("public_transport")
        if kind not in ("stop_position", "platform") and tags.get("highway") != "bus_stop":
            continue
        stop = dict(id=f"n{node.id}", name=label, lat=node.location.lat, lon=node.location.lon)
        nodes[node.id] = stop, kind == "stop_position"
    return relations, nodes


def ordered_stops(members, nodes):
    # PTv2 may list a stop_position on the carriageway followed by its platform.
    # Prefer the kerb only for adjacent pairs, never merge two actual platforms.
    visits = []
    for ref, role in members:
        if ref not in nodes or role in ("via", "road", "route"):
            continue
        stop, on_road = nodes[ref]
        if visits:
            prev, road, old_role = visits[-1]
            if prev["id"] == stop["id"]:
                continue
            if road and not on_road and distance(prev, stop) < 45 and (
                prev["name"] == stop["name"] or role.startswith("platform")
            ):
                visits.pop()
                role = role if role.endswith("_only") else old_role
        visits.append((stop, on_road, role))

    if len(visits) < 3:
        return []
    # The runtime cannot authorize intermediate entry-only or exit-only calls.
    for i, (_, _, role) in enumerate(visits):
        if role.endswith("exit_only") and i != len(visits) - 1:
            return []
        if role.endswith("entry_only") and i != 0:
            return []
    result = [stop for stop, _, _ in visits]
    if len({s["id"] for s in result}) < 3:
        return []
    if any(distance(a, b) > 8000 or a["id"] == b["id"] for a, b in zip(result, result[1:])):
        return []
    return result


def service_type(tags):
    text = tags.get("name", "") + " " + tags.get("network", "")
    for key, code in (("마을버스", "village"), ("농어촌", "rural"), ("지선", "branch")):
        if key in text:
            return code
    return "bus"


def direction(tags, stops):
    if tags.get("roundtrip") == "yes" or stops[0]["id"] == stops[-1]["id"]:
        return "loop"
    return {"상행": "up", "하행": "down"}.get(tags.get("direction"), "unknown")


def directional_calls(tags, calls):
    """Some older OSM relations list both sides together in survey order."""
    origin, dest = tags.get("from"), tags.get("to")
    first = [s["name"] for s in calls[:3]]
    last = [s["name"] for s in calls[-3:]]
    if dest in first and origin in last and dest not in last and origin not in first:
        calls = calls[::-1]
    if origin and origin != dest:
        for i, stop in enumerate(calls[:3]):
            if stop["name"] == origin:
                calls = calls[i:]
                break
    # Never use an alight-only platform as an intermediate boarding point.
    calls = [s for i, s in enumerate(calls)
             if i == len(calls) - 1 or "하차전용" not in s["name"]]
    groups = []
    for stop in calls:
        if (groups and groups[-1][0]["name"] == stop["name"]
                and distance(groups[-1][0], stop) <= 130):
            groups[-1].append(stop)
        else:
            groups.append([stop])
    if len(groups) < 3:
        return []
    result = []
    for i, group in enumerate(groups):
        if len(group) == 1:
            result.append(group[0])
            continue
        # Cross product in (east, north) coordinates. The most negative
        # projection is on the right side of the local travel direction.
        before = groups[max(i - 1, 0)][0]
        after = groups[min(i + 1, len(groups) - 1)][0]
        dx, dy = after["lon"] - before["lon"], after["lat"] - before["lat"]
        result.append(min(group, key=lambda s: dx * (s["lat"] - before["lat"])
                          - dy * (s["lon"] - before["lon"])))
    return result
