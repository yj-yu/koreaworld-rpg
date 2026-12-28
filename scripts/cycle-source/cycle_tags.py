"""Choose named OSM bicycle routes and exclude access-restricted geometry."""
import re
import unicodedata

REJECT = re.compile(r"임시|미지정|계획|예정|폐지|폐쇄|공사중|서울 구간")
ROUTE = re.compile(r"자전거\s*(?:길|도로|전용로|코스)")
INVENTORY = re.compile(r"자전거도로\s*(?:노선|\d+)\s*$")
UNSAFE = re.compile(r"[<>{}\\;\u2013\u2014\u00b7]|https?://")
COMMON_ROADS = {
    "cycleway", "living_street", "unclassified", "residential", "service",
    "primary", "primary_link", "secondary", "secondary_link",
    "tertiary", "tertiary_link", "track", "path",
}
BIKE_ACCESS = {"designated", "yes", "permissive", "official"}


def label(value):
    value = " ".join(unicodedata.normalize("NFC", value).split())
    return "" if UNSAFE.search(value) else value


def eligible(tags):
    if any(tags.get(key) not in (None, "no") for key in (
            "abandoned", "disused", "proposed", "construction", "military")):
        return False
    if tags.get("state") in {"proposed", "construction", "abandoned", "disused", "planned"}:
        return False
    return tags.get("access") in (None, "yes", "permissive", "designated")


def metadata(tags):
    if tags.get("type") != "route" or tags.get("route") != "bicycle":
        return None
    if not eligible(tags):
        return None
    name = label(tags.get("name:ko") or tags.get("name", ""))
    # Administrative inventories include numbered fragments of named
    # national routes. Avoid advertising each as a separate outing.
    if (not ROUTE.search(name) or REJECT.search(name) or INVENTORY.search(name)
            or ROUTE.fullmatch(name)):
        return None
    network = tags.get("network")
    return {
        "kind": "bicycle", "name": name, "en": label(tags.get("name:en", "")),
        "from": label(tags.get("from", "")), "to": label(tags.get("to", "")),
        "network": network if network in {"lcn", "rcn", "ncn", "icn"} else "",
    }


def allow_way(tags):
    # This is a map trace, not an assertion of current access or traffic
    # direction. A cycle relation cannot override a restriction on the way.
    if not eligible(tags) or tags.get("motorroad") == "yes":
        return False
    if tags.get("area") == "yes" or tags.get("route") == "ferry":
        return False
    if tags.get("access:conditional") or tags.get("bicycle:conditional"):
        return False
    bicycle = tags.get("bicycle")
    if bicycle is not None and bicycle not in BIKE_ACCESS:
        return False
    highway = tags.get("highway")
    if highway in ("footway", "pedestrian"):
        return bicycle in BIKE_ACCESS
    return highway in COMMON_ROADS
