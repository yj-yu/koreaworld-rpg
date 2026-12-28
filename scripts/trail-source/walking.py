"""Tag policies for extracting walking routes, without asserting public access."""

import re
import unicodedata


ALLOWED_FOOT = {"yes", "designated", "permissive", "official"}
LOCAL_ROADS = {
    "footway", "pedestrian", "steps", "path", "track", "living_street", "service",
    "residential", "unclassified", "tertiary", "secondary", "tertiary_link",
}
EXPLICIT_ONLY = {"cycleway", "secondary_link", "primary", "primary_link"}
LABEL = re.compile(r"[가-힣A-Za-z0-9 .,'()\[\]-]{2,84}")
LATIN = re.compile(r"[A-Za-z0-9 .,'()\[\]-]{2,84}")


def access(tags):
    if any(k in tags for k in ("military", "construction", "proposed", "disused:highway",
                               "access:conditional", "foot:conditional")):
        return False
    if tags.get("landuse") == "military" or tags.get("area") == "yes":
        return False
    if tags.get("access") not in ALLOWED_FOOT | {None}:
        return False
    if tags.get("foot") not in ALLOWED_FOOT | {None}:
        return False
    return tags.get("state") in (None, "active", "alternate")


def walking_way(tags):
    if not access(tags):
        return False
    road = tags.get("highway")
    return road in LOCAL_ROADS or (road in EXPLICIT_ONLY and tags.get("foot") in ALLOWED_FOOT)


def text(value):
    value = unicodedata.normalize("NFC", value or "")
    value = value.replace("\u2013", "-").replace("\u2014", "-").replace("\xb7", ",")
    value = " ".join(value.split())
    if not LABEL.fullmatch(value) or re.search(r"\d{5}", value):
        return ""
    return value


def route_metadata(tags):
    """Use mapped from/to pairs where a trail segment has no title."""
    if tags.get("type") != "route" or tags.get("route") not in ("hiking", "foot"):
        return None
    if not access(tags):
        return None
    start = text(tags.get("from"))
    end = text(tags.get("to"))
    name = text(tags.get("name:ko") or tags.get("name"))
    if not name and start and end and start != end:
        name = f"{start} - {end}"
    if not name or re.fullmatch(r"[0-9. ]+(?:코스|km)", name):
        return None
    if "서울" in name or "seoul" in name.lower() or "guesthouse" in name.lower():
        return None
    if "wheelchair" in tags.get("name", "").lower():
        # This subset carries a distinct accessibility claim the map cannot verify.
        return None
    name = re.sub(r" \(Ollegil \d+\)$", "", name)
    en = text(tags.get("name:en") or tags.get("name:ko-Latn"))
    if not LATIN.fullmatch(en):
        en = name if LATIN.fullmatch(name) else ""
    network = tags.get("network")
    return {
        "name": name, "en": en, "from": start, "to": end,
        "network": network if network in ("iwn", "nwn", "rwn", "lwn") else "",
        "kind": tags["route"], "partial": bool(tags.get("fixme")),
    }
