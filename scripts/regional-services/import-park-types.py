"""Join public urban park types and reference dates to the archived leisure pins.

Only the park row number, park type and reference date are saved. The portal
export can include operator contact data. Never persist the complete reply.
"""
from collections import defaultdict
from datetime import date
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import urlencode

from portal_source import LICENSE, ROOT, Table, get, header_codes

PUBLIC = Table(15012890, "전국도시공원정보표준데이터", "공원명", 15000)
PLACES = Path(__file__).resolve().parents[2] / "data/places"
TYPES = ("근린공원", "문화공원", "역사공원", "체육공원", "수변공원", "도시농업공원")


def identity(name, lat, lon):
    if not isinstance(name, str) or not name.strip():
        raise ValueError("Missing name")
    return "".join(name.split()), round(float(lat) * 1e6), round(float(lon) * 1e6)


def records(read=get):
    if not re.search(r"이용허락범위\s*제한 없음", read(PUBLIC.terms)):
        raise ValueError("Review the portal license")
    header = json.loads(read(f"{ROOT}/download/columList.json?pk={PUBLIC.pk}&ext=JSON"))
    fields = header_codes(header, PUBLIC)
    total = int(header["totalCount"])
    if not PUBLIC.minimum <= total <= 50000 or "공원구분" not in fields:
        raise ValueError("Check park export coverage")
    size = 10000
    args = dict(publicDataPk=PUBLIC.pk, colNmList=header["tableVO"]["colNmList"],
                totalCount=total, svcTableNm=header["tableVO"]["svcTableNm"], perPage=size)
    columns = [fields[k] for k in ["공원명", "위도", "경도", "공원구분", "데이터기준일자"]]
    for offset in range(0, total, size):
        args["page"] = offset // size + 1
        rows = json.loads(read(ROOT + "/download/standard.json?" + urlencode(args, doseq=True)))
        if not isinstance(rows, list) or len(rows) != min(size, total-offset):
            raise ValueError("Incomplete park export")
        for row in rows:
            yield tuple(row.get(col) for col in columns)


def project(source, data):
    if source["url"] != PUBLIC.url or source["license"] != LICENSE:
        raise ValueError("Incompatible park archive")
    found = defaultdict(list)
    for name, lat, lon, kind, stamp in data:
        try:
            key = identity(name, lat, lon)
        except (TypeError, ValueError, OverflowError):
            continue
        found[key].append((kind, stamp))
    pins = source["rows"]
    rows = []
    for i, pin in enumerate(pins):
        candidates = found[identity(*pin)]
        if len(candidates) != 1:
            continue
        kind, stamp = candidates[0]
        if kind not in TYPES or not re.fullmatch(r"20\d\d-\d\d-\d\d", str(stamp)):
            continue
        if date.fromisoformat(stamp) < date(2025, 1, 1):
            continue
        rows.append([i, TYPES.index(kind), stamp])
    sequence = [[n, round(a * 1e6), round(b * 1e6)] for n, a, b in pins]
    payload = json.dumps(sequence, ensure_ascii=False, separators=(",", ":")).encode()
    return dict(version=1, url=PUBLIC.url, license=LICENSE, types=TYPES,
                fields=["park", "type", "date"], sha256=hashlib.sha256(payload).hexdigest(), rows=rows)


def main():
    leisure = json.loads((PLACES / "portal-leisure.json").read_text(encoding="utf8"))
    result = project(leisure["groups"]["park"], records())
    if len(result["rows"]) < 3000:
        raise ValueError("Review park coverage before replacing the snapshot")
    text = json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n"
    (PLACES / "regional-park-types.json").write_text(text, encoding="utf8", newline="\n")
    print("Classified park pins", len(result["rows"]))


if __name__ == "__main__":
    main()
