"""Select named Korean coastal features for the regional search bake."""
import re
import unicodedata

# A ferry terminal often also carries harbour or pier tags. A pier alone
# does not establish passenger service, nor does a sightseeing boat.
GENERIC = {"선착장", "유람선", "선박", "여객선터미널", "섬", "부두", "해수욕장", "모래사장"}
REJECT = re.compile(r"추측|미확인|전용|해경|군항|해군|폐쇄|공사중|예정|\(구\)|\(주\)")
ROMAN_SUFFIX = re.compile(r"\s*\([A-Za-z '-]+\)$")
UNSAFE = re.compile(r"[<>\\;{}\u2013\u2014\u00b7]")


def clean(value):
    return " ".join(unicodedata.normalize("NFC", value).split())


def kind_for(tags, name):
    if tags.get("amenity") == "ferry_terminal":
        return "ferry"
    if tags.get("place") in ("island", "islet"):
        return "island"
    if tags.get("natural") in ("cape", "beach"):
        return tags["natural"]
    if (tags.get("harbour") == "yes"
            or tags.get("landuse") == "harbour"
            or tags.get("seamark:type") == "harbour"
            or tags.get("water") == "harbour"
            or tags.get("leisure") == "marina"):
        return "harbour"
    # Exclude bare docks and industrial berths. Some small fishing ports
    # have only the name of the harbour on a pier or dock.
    if (tags.get("man_made") == "pier" or tags.get("waterway") == "dock"):
        if name.endswith(("항", "포구", "항구")):
            return "harbour"
    return None


def select_feature(key, tags, lon, lat):
    if tags.get("access") in ("no", "private", "military"):
        return None
    if tags.get("landuse") == "military" or tags.get("industrial") == "port":
        return None
    if any(tags.get(k) not in (None, "no") for k in (
            "military", "abandoned", "disused", "construction", "proposed")):
        return None
    name = clean(tags.get("name:ko") or tags.get("name", ""))
    name = ROMAN_SUFFIX.sub("", name)
    if not re.search("[가-힣]", name) or name.replace(" ", "") in GENERIC:
        return None
    if REJECT.search(name) or UNSAFE.search(name) or name.endswith("유람선"):
        return None
    kind = kind_for(tags, name)
    if kind is None:
        return None
    english = clean(tags.get("name:en", ""))
    if UNSAFE.search(english) or english == name:
        english = ""
    return dict(id=key, kind=kind, name=name, en=english, lon=round(lon, 6), lat=round(lat, 6))
