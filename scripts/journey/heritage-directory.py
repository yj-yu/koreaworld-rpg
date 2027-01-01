"""Build optional provincial photo destinations offline, Python 3.10+.

python -B scripts/journey/heritage-directory.py CACHE [--check] [--audit report.json]

CACHE contains KHS SearchKindOpenapiList.do XML, pageUnit=5000, pageIndex=1,
ccbaKdcd=N, named N.xml. Additional pages may be saved as N-2.xml etc.
This is a curated subset. The audit reports unfetched pages and rejects.
The game receives only identifiers, public names, categories and coordinates.
"""
import argparse
import csv
import gzip
import json
import re
from collections import Counter, defaultdict
from math import floor, hypot
from pathlib import Path
from xml.etree import ElementTree

from heritage import ROOT, on_land

DEST = ROOT / "public/data/heritage-local"
PROVINCES = dict(zip("경기 강원 충북 충남 전북 전남 경북 경남 제주".split(),
                     "gg gw cb cn jb jn gb gn jeju".split()))
KINDS = (13, 15, 11, 12, 23, 31, 21, 79, 16)
LIMIT = 30 * 1024
SEPARATION = 125
# A matching register entry does not guarantee a plausible location.
# Gyeongsan Hwasan Seodang's published point lies 40 km northwest of
# Gyeongsan City Hall. Keep it out until the coordinates can be resolved.
DISPUTED_LOCATIONS = {"3413702200000"}

# A site can lend its name to a portable object or a private address.
# Exclude these first, before looking for words like temple or pagoda.
MOVABLE = re.compile(
    "유물|영정|초상|문서|교서|목판|책판|화첩|부도전기|소장|병풍도|출토|탱화|불화|복장|목조.*상|"
    "보살|여래|좌상|입상|시왕상|십왕도|명문|석경|동종|범종|괘불|벽화|의궤|조각상|행장|현판|"
    "초조본|고문서|회화|일괄|목각|불도$|불상|사경$|권[0-9]+|유품|장서|전적류|소장품|복제품|"
    "사리장엄|탑재|교지$|제기$|석수$|벼루|불탱|회상도|관음도|존불|교서|의복|교첩"
)
SENSITIVE = re.compile(
    "해역|해저|수중|해상|바닷길|어장|동굴|용암동|서식|도래지|번식|군락|자생|희귀|보호구역|"
    "비무장|군사|군부대|군용|전방|전초|지뢰|접경|민통|통제|출입|비행장|방공|격납|진지|"
    "개인|사유지|가옥|고택|종택|생가|주택|고가$|관사|학교 본관|묘소|묘역|선생묘|"
    "경찰서|지서 망루|대통령|별장|방어시설|전투시설|병원|갱생원|야생|산란지|원시림"
)

# Prefer an explicit physical feature over a generic designation. For example
# the subject of an entry for a stone pagoda at a temple is the pagoda.
FEATURES = [
    ("bridge", r"석교$|돌다리|구름다리|무지개다리|교량|철교$"),
    ("pagoda", r"석탑|층탑|전탑|승탑|모전탑|부도$|부도군"),
    ("tower", r"봉수|봉화대|첨성대|등대$|망루$|종탑$"),
    ("monument", r"당간|탑비|석등|신도비|비석|비각$|비군$|선정비|기념비|사적비|묘정비|척화비|석인상|원정비$|석비$|서원비$|석교비$"),
    ("tomb", r"고분|왕릉|왕묘|지석묘|고인돌|석실분|석관묘|분묘군|돌무지무덤|릉$"),
    ("shrine", r"성당$|순교성지|배론성지|원불교|천주교"),
    ("garden", r"원림|정원$|별서|연못|소쇄원|림$|숲$|광한루원"),
    ("pavilion", r"누각|정자$|정자각$|[가-힣]정$|[가-힣]루$|객사$|동헌$"),
    ("fort", r"산성|읍성|토성|성곽|왜성|진성|성터|장성$|성문$|보루|관문$|돈대$|성지$"),
    ("school", r"향교|서원|서당$|학당$|서재$|강당$|명륜당|대성전"),
    ("archaeology", r"사지$|유적|요지$|가마터|가마지|선사|패총|주거지|옛터|절터|암각화|바위그림|전적지$"),
    ("shrine", r"사당|재실|영당|묘당|충렬사|충민사|신당$|제단$|정려각|홍살문"),
    ("temple", r"대웅전|극락전|대웅보전|명부전|일주문|금강문|천왕문|석굴암|사찰|법당|대적광전|산신각"),
    ("landscape", r"폭포|계곡|협곡|폭포수|주상절리|절벽|해안단구|전망대|봉우리|오름$|옛길|바위$"),
]
RULES = [(key, re.compile(pattern)) for key, pattern in FEATURES]


def load(name):
    return json.loads((ROOT / name).read_text("utf8"))


def canonical(title):
    return re.sub(r"[\s\u00b7\u2013\u2014\u2027]", "", title)


def province(value):
    return "전남" if value == "전남광주" else value


def snapshot():
    """Cross-check both county names, title and position in the CSV export."""
    records = defaultdict(list)
    with (ROOT / "data/heritage/khs-sites.csv").open(encoding="utf8", newline="") as stream:
        for r in csv.DictReader(stream):
            key = province(r["province"]), r["county"], canonical(r["name"]), r["kind_code"], r["number"]
            records[key].append((float(r["lat"]), float(r["lon"])))
    return records


def source(cache, gaps):
    for kind in KINDS:
        page = 1
        count = 0
        while True:
            suffix = "" if page == 1 else "-" + str(page)
            path = cache / f"{kind}{suffix}.xml"
            if page > 1 and not path.exists():
                gaps[str(kind)] = total - count
                break
            doc = ElementTree.parse(path)
            rows = doc.findall("item")
            total = int(doc.findtext("totalCnt"))
            if not rows or count + len(rows) != min(page * 5000, total):
                raise ValueError(f"Incomplete or unexpected page: {path.name}")
            for item in rows:
                r = {field.tag: (field.text or "").strip() for field in item}
                if r["ccbaKdcd"] != str(kind):
                    raise ValueError(f"Mixed classes in {path.name}")
                yield r
            count += len(rows)
            if count == total:
                break
            page += 1


def classify(name, kind):
    if kind == "16":
        return "landscape" if re.search("나무$|숲$|림$|주상절리|계곡|오름$|폭포", name) else None
    for key, rule in RULES:
        if rule.search(name):
            return key
    if kind == "15":
        return "landscape"
    if kind == "13" and re.search("궁지|왕경|궁궐|유허|도성|전적$|원지$|성터", name):
        return "archaeology"
    return None


def collect(cache):
    origin = load("public/chunks/manifest.json")["origin"]
    units = {(province(u["short"]), u["name"]): u for u in load("public/data/gov/korea-gov.json")["units"]
             if u["name"].endswith(("시", "군"))}
    text = (ROOT / "public/journey/city-data.js").read_text("utf8")
    cities = json.loads(text.split("export const CITY_DATA = ", 1)[1].strip().rstrip(";"))["cities"]
    stamps = {(lat, lon) for city in cities for _, _, lat, lon, *_ in city["spots"]}
    register = snapshot()
    rejected = defaultdict(list)
    gaps = {}
    valid = []
    for r in source(cache, gaps):
        province_name = province(r["ccbaCtcdNm"])
        county = r["ccsiName"]
        if province_name not in PROVINCES or county.endswith("구"):
            continue
        ref = r["ccbaCpno"]
        name = " ".join(re.sub(r"[\u00b7\u2013\u2014\u2027]", " ", r["ccbaMnm1"]).split())
        kind = r["ccbaKdcd"]
        unit = units.get((province_name, county))
        key = province_name, county, canonical(name), kind, r["ccbaAsno"]
        if r["ccbaCncl"] != "N":
            rejected["withdrawn"].append(ref)
        elif ref in DISPUTED_LOCATIONS:
            rejected["disputed_location"].append(ref)
        elif not unit or not re.fullmatch(r"[0-9]{13}", ref) or not re.fullmatch(r"[가-힣0-9A-Za-z ()-]{2,45}", name):
            rejected["ambiguous"].append(ref)
        elif SENSITIVE.search(name):
            rejected["sensitive"].append(ref)
        elif MOVABLE.search(name):
            rejected["movable"].append(ref)
        elif not (feature := classify(name, kind)):
            rejected["unclassified"].append(ref)
        else:
            lat = round(float(r["latitude"] or 0), 5)
            lon = round(float(r["longitude"] or 0), 5)
            if not (33 < lat < 38.7 and 124.5 < lon < 132):
                rejected["missing_position"].append(ref)
                continue
            matches = sum(abs(a - lat) < 0.0000051 and abs(b - lon) < 0.0000051 for a, b in register.get(key, ()))
            if matches != 1 or hypot((lat - unit["lat"]) * 111, (lon - unit["lon"]) * 89) > 45:
                rejected["ambiguous"].append(ref)
                continue
            row = [ref, county, name, feature, lat, lon]
            if not on_land(row, origin):
                rejected["water"].append(ref)
                continue
            if (lat, lon) in stamps:
                row.append(1)
            valid.append((province_name, KINDS.index(int(kind)), row))
    return valid, rejected, gaps


def deduplicate(valid, rejected):
    """Resolve shared compounds deterministically, even across province edges."""
    names = set()
    occupied = defaultdict(list)
    ids = Counter(row[0] for _, _, row in valid)
    groups = defaultdict(list)
    # Existing stamp locations first, then national before regional classes.
    for region, _, row in sorted(valid, key=lambda r: (-len(r[2]), r[1], r[2][0])):
        ref, county, name, _, lat, lon = row[:6]
        if ids[ref] != 1:
            rejected["ambiguous_id"].append(ref)
            continue
        x, z = lon * 89000, lat * 111000
        tx, tz = floor(x / SEPARATION), floor(z / SEPARATION)
        near = ((a, b) for i in range(tx - 1, tx + 2) for j in range(tz - 1, tz + 2)
                for a, b in occupied.get((i, j), ()))
        key = region, county, canonical(name)
        if key in names or any(hypot(a - x, b - z) < SEPARATION for a, b in near):
            rejected["duplicate"].append(ref)
            continue
        occupied[tx, tz].append((x, z))
        names.add(key)
        groups[region].append(row)
    return groups


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--audit", type=Path)
    args = parser.parse_args()
    valid, rejected, gaps = collect(args.cache)
    groups = deduplicate(valid, rejected)
    outputs = {}
    for region, code in PROVINCES.items():
        rows = sorted(groups[region], key=lambda row: (row[1], row[2], row[0]))
        doc = {"v": 1, "province": region, "rows": rows}
        data = json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n"
        size = len(gzip.compress(data.encode("utf8"), compresslevel=6, mtime=0))
        if not rows or size > LIMIT:
            raise ValueError(f"{region}: empty or over budget ({size} compressed bytes)")
        outputs[DEST / f"{code}.json"] = data
        print(code, len(rows), "sites,", len({r[1] for r in rows}), "municipalities,", size, "gzip bytes")
    if not args.check:
        DEST.mkdir(parents=True, exist_ok=True)
    for file, data in outputs.items():
        if args.check:
            if file.read_text("utf8") != data:
                raise ValueError(f"Stale directory: {file.name}")
        else:
            file.write_text(data, encoding="utf8", newline="\n")
    print("Unfetched rows by class:", gaps)
    print("Omissions:", {reason: len(values) for reason, values in rejected.items()})
    if args.audit:
        report = {"unfetched": gaps, "rejected": rejected}
        args.audit.write_text(json.dumps(report, indent=2) + "\n", encoding="utf8")


if __name__ == "__main__":
    main()
