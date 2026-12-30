"""Map OpenStreetMap upland nodes to searchable Korean place names."""

import re
import unicodedata

TAG_PAIRS = (
    ("natural", "peak"),
    ("natural", "saddle"),
    ("mountain_pass", "yes"),
    ("tourism", "viewpoint"),
)

# Bare terrain labels and survey marks are numerous but have no local name.
GENERIC = re.compile(
    r"(?:제?\d+)?(?:삼각점|기준점|정상|무명봉|무명산|고개|안부|조망점|조망바위|"
    r"전망|전망대|전망바위|데크전망대|전망데크|전망쉼터|정자|상점|폭포|쉼터)\d*"
    r"|\d+(?:\.\d+)?[mM]?봉"
)
# Some imports append a radio summit identifier to the actual name.
CALL_SIGN = re.compile(r"\s*\(?(?:SOTA\s+)?HL[/-][A-Z]{2}-\d+(?:\s+SOTA)?\)?$", re.I)
# The tourism tag also appears on warehouses, junctions and other unrelated
# POIs. Only surface named lookouts and scenic formations in this category.
SCENIC = re.compile(
    r"(?:전망|조망|관망|경관|해맞이|일출|낙조|스카이워크|주상절리|"
    r"바위$|봉수대$|대$|루$|절벽$|구름다리$|출렁다리$)"
)
RESTRICTED = {"no", "private", "military", "permit", "customers"}
UNSAFE = re.compile(r"[\x00-\x1f\x7f<>@:/\\?]|\d{5}")


def classify(tags):
    """Use landform over tourism where a summit is also a viewpoint."""
    if tags.get("access") in RESTRICTED or tags.get("foot") in RESTRICTED:
        return None
    if "military" in tags or tags.get("landuse") == "military":
        return None
    if tags.get("natural") == "peak":
        return "peak"
    if tags.get("natural") == "saddle" or tags.get("mountain_pass") == "yes":
        return "pass"
    if tags.get("tourism") == "viewpoint":
        return "viewpoint"
    return None


def clean(value):
    value = unicodedata.normalize("NFC", value or "")
    value = CALL_SIGN.sub("", value.strip())
    if UNSAFE.search(value):
        return ""
    return " ".join(value.split())


def korean_name(tags):
    name = clean(tags.get("name:ko") or tags.get("name"))
    # Drop appended transliterations and survey notes, keep Korean aliases.
    name = re.sub(r"\s*\((?:[A-Za-z .'-]+|삼각점)\)$", "", name)
    if not re.fullmatch(r"[가-힣0-9 ()]{2,36}", name):
        return ""
    if len(re.findall(r"[가-힣]", name)) < 2 or GENERIC.fullmatch(name.replace(" ", "")):
        return ""
    if any(note in name for note in ("촬영장소", "붕괴현장", "진입금지", "출입금지")):
        return ""
    return name


def english_name(tags):
    name = clean(tags.get("name:en"))
    if not re.search("[A-Za-z]", name) or not re.fullmatch(r"[\w .,'()-]{2,64}", name):
        return ""
    return name


def place(node):
    tags = node.tags
    kind = classify(tags)
    name = korean_name(tags)
    if not kind or not name or not node.location.valid():
        return None
    if kind == "viewpoint" and (not SCENIC.search(name) or len(name) > 15):
        return None
    return {
        "id": f"n{node.id}",
        "kind": kind,
        "name": name,
        "en": english_name(tags),
        "lon": node.location.lon,
        "lat": node.location.lat,
    }
