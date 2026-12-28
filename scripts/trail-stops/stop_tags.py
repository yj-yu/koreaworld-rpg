"""OSM feature selection for the route detail bake. No access or supply guarantees."""

import re
import unicodedata

# Per-class maximum lateral separation and minimum spacing between similar pins,
# in metres. These thresholds control map density, not real travel distances.
LIMITS = {
    "guidepost": (15, 55),
    "trailhead": (25, 40),
    "map": (20, 50),
    "viewpoint": (35, 65),
    "shelter": (30, 85),
    "toilets": (40, 70),
    "drinking_water": (25, 60),
    "bicycle_repair_station": (40, 25),
    "bicycle_parking": (20, 90),
    "picnic_site": (30, 90),
    "bench": (8, 250),
}

TAGS = {
    "amenity": ("toilets", "drinking_water", "bicycle_repair_station",
                "bicycle_parking", "shelter", "bench"),
    "information": ("guidepost", "map"),
    "tourism": ("viewpoint", "picnic_site"),
    "highway": ("trailhead",),
}

SHELTER_TYPES = {
    None, "gazebo", "picnic_shelter", "pavilion", "sun_shelter",
    "lean_to", "weather_shelter", "basic_hut", "pergola",
}


def clean(value):
    """Never forward contact fields, invisible formatting or multiline labels."""
    text = unicodedata.normalize("NFC", value or "").strip().partition(";")[0]
    if any(unicodedata.category(c).startswith("C") for c in text):
        return ""
    text = " ".join(text.split())
    if not text or len(text) > 42 or re.search(r"[<>&@]|https?:|www[.]", text, re.I):
        return ""
    if re.search(r"(?:[0-9][ .()/+-]*){7}", text):
        return ""
    return re.sub(r"[\u2013\u2014\u00b7]", " ", text)


def labels(tags, kind):
    name = clean(tags.get("name:ko")) or clean(tags.get("name"))
    en = clean(tags.get("name:en"))
    if not re.search("[a-zA-Z]", en) or re.search("[가-힣]", en):
        en = ""
    if not re.search("[가-힣]", name):
        if not en and re.search("[a-zA-Z]", name):
            en = name
        name = ""
    if not name and kind == "guidepost":
        ref = clean(tags.get("ref"))
        if re.fullmatch(r"[가-힣A-Za-z0-9 -]{2,20}", ref):
            name = ref
    return name, en


def classify(tags):
    if tags.get("access") not in (None, "yes", "permissive", "public", "designated"):
        return None
    if tags.get("foot") in ("no", "private") or tags.get("access:conditional"):
        return None
    if tags.get("level") not in (None, "0") or tags.get("location") in ("underground", "indoor"):
        return None
    if tags.get("military") or tags.get("landuse") == "military":
        return None
    if tags.get("construction") or tags.get("opening_hours") in ("closed", "off"):
        return None
    if any(tags.get(k) == "yes" for k in (
            "abandoned", "disused", "demolished", "proposed", "indoor", "ruins")):
        return None
    title = (tags.get("name") or "") + (tags.get("name:ko") or "")
    if re.search(r"폐쇄|공사중|금지|예정지|음용불가|사용불가", title):
        return None
    for key, values in TAGS.items():
        kind = tags.get(key)
        if kind not in values:
            continue
        if kind == "shelter" and (tags.get("shelter_type") not in SHELTER_TYPES
                                  or tags.get("public_transport")
                                  or tags.get("highway") == "bus_stop"):
            return None
        if kind == "drinking_water":
            # Some taps are explicitly for washing. Omit inspection claims,
            # business names and emergency supplies from this leisure layer.
            if tags.get("drinking_water") not in (None, "yes") or tags.get("shop"):
                return None
            if re.search(r"세족|족욕|세면|비상|적합|계수대|세척|부적절", title):
                return None
            if title and not re.search(r"약수|급수|음수|식수|샘|우물|아리수|water", title, re.I):
                return None
        return kind
    return None
