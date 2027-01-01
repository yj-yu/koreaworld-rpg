"""Read only district, year and classification fields from KHOA's DBF table."""
from collections import Counter, defaultdict
from hashlib import sha256

DBF_DIGEST = "1edc6553e8aa74f7bd73b4e7ab6ed3561ba4bf2305d0a677a40923f889ead429"
TYPES = (
    "마을어업", "패류양식업", "해조류양식", "복합양식업", "어류등양식업",
    "정치망어업", "협동양식업", "외해양식업",
)
REGIONS = {
    "강원도": "강원", "경기도": "경기", "경상남도": "경남", "경상북도": "경북",
    "울산광역시": "울산", "부산광역시": "부산", "인천광역시": "인천", "전라남도": "전남",
    "전라북도": "전북", "제주특별자치도": "제주", "충청남도": "충남",
}
COLUMNS = ("rgn_nm", "admdst_nm", "sgg_nm", "ctpv_nm", "rvsn_yr", "fids_knd", "farm_knd")


def rows(dbf):
    if sha256(dbf).hexdigest() != DBF_DIGEST:
        raise ValueError("Review revised KHOA survey before importing")
    start = int.from_bytes(dbf[8:10], "little")
    width = int.from_bytes(dbf[10:12], "little")
    count = int.from_bytes(dbf[4:8], "little")
    fields = {}
    offset = 1
    for i in range(32, start-1, 32):
        key = dbf[i:i+11].split(b"\0")[0].decode("ascii")
        size = dbf[i+16]
        if key in COLUMNS:
            fields[key] = slice(offset, offset+size)
        offset += size
    if count != 14858 or width != offset or set(fields) != set(COLUMNS):
        raise ValueError("Unexpected fisheries table")
    for i in range(start, start+count*width, width):
        record = memoryview(dbf)[i:i+width]
        if len(record) != width or record[0] != 32:
            raise ValueError("Deleted or truncated row")
        yield tuple(bytes(record[fields[k]]).strip().decode("cp949") for k in COLUMNS)


def aggregate(records):
    totals = defaultdict(Counter)
    dates = defaultdict(Counter)
    species = defaultdict(Counter)
    for label, region, admin, province, year, category, target in records:
        parts = label.split()
        if (label != admin or region != province or region not in REGIONS or
                len(parts) != 2 or parts[0] != region):
            raise ValueError("Review the province and district")
        area = REGIONS[region] + " " + parts[1]
        if category not in TYPES or year not in {"2020", "2021", "2022", "2023"}:
            raise ValueError("Unexpected survey category or revision")
        totals[area][category] += 1
        dates[area][int(year)] += 1
        if target:
            species[area][target] += 1
    return totals, dates, species
