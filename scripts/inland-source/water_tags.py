"""Name and tag rules for the inland-water search bake."""

import re
import unicodedata


def clean(value):
    """Keep a single label, dropping aliases and hidden formatting characters."""
    text = unicodedata.normalize("NFC", value or "").partition(";")[0]
    text = " ".join(text.split())
    if not 1 < len(text) <= 64:
        return ""
    if any(unicodedata.category(c).startswith("C") or c in "<>" for c in text):
        return ""
    return text


def labels(tags):
    name = clean(tags.get("name:ko")) or clean(tags.get("name"))
    if not re.search("[가-힣]", name):
        return None
    if re.search(r"폐쇄|공사중|예정지|음용|접근금지|식수|생태계류시설", name):
        return None
    if re.fullmatch(r"(샘|샘터|약수터) *\(?[a-zA-Z]+\)?", name):
        return None
    if name.replace(" ", "") in {
        "약수터", "폭포", "저수지", "샘터", "습지", "호수", "샘물", "인공폭포",
        "무명", "이름없음", "이름 없음", "미상", "옹달샘", "무명폭포",
    }:
        return None
    en = clean(tags.get("name:en"))
    if not re.search("[a-zA-Z]", en) or re.search("[가-힣]", en):
        en = ""
    return name, en


def classify(tags):
    """Require an explicit feature type. A name suffix alone is not evidence."""
    if tags.get("access") in {"no", "private", "military", "customers", "permit"}:
        return None
    if tags.get("military") or tags.get("landuse") == "military":
        return None
    if any(tags.get(key) == "yes" for key in ("abandoned", "disused", "demolished")):
        return None
    natural = tags.get("natural")
    if tags.get("waterway") == "waterfall" or natural == "waterfall":
        return "waterfall"
    if natural == "spring":
        # Some legacy imports use spring for spa businesses or waterfalls.
        name = tags.get("name:ko") or tags.get("name", "")
        if "온천" in name or name.endswith("폭포") or tags.get("tourism") == "hotel":
            return None
        return "spring"
    if natural == "wetland":
        if tags.get("wetland") not in {"tidalflat", "saltmarsh", "mangrove"}:
            return "wetland"
    if tags.get("landuse") == "reservoir":
        return "reservoir"
    if natural == "water" and tags.get("water") in {"reservoir", "lake"}:
        return tags["water"]
    return None
