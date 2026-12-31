"""Download the same public JSON tables as the portal's standard data export.

Do not store raw records. Some tables include phone numbers or personal names.
The column allowlist discards those fields before anything reaches the snapshot.
"""

from dataclasses import dataclass
import json
import re
from urllib.parse import urlencode
from urllib.request import urlopen


ROOT = "https://www.data.go.kr"
LICENSE = "이용허락범위 제한 없음"


@dataclass(frozen=True)
class Table:
    pk: int
    title: str
    name: str
    minimum: int
    village_programs: bool = False

    def __post_init__(self):
        if self.village_programs and self.pk != 15013113:
            raise ValueError("Only the village table provides program categories")

    @property
    def url(self):
        return f"{ROOT}/data/{self.pk}/standard.do"

    @property
    def terms(self):
        return f"{ROOT}/data/{self.pk}/fileData.do"


TABLES = {
    "library": Table(15013109, "전국도서관표준데이터", "도서관명", 2300),
    "village": Table(15013113, "전국농어촌체험휴양마을표준데이터", "체험마을명", 900),
    "forest": Table(15013111, "전국휴양림표준데이터", "휴양림명", 100),
    "touristinfo": Table(15013112, "전국관광안내소표준데이터", "관광안내소명", 350),
    "traditional": Table(15012894, "전국전통시장표준데이터", "시장명", 900),
}


def get(url):
    with urlopen(url, timeout=60) as response:
        body = response.read(16_777_217)
    if len(body) > 16_777_216:
        raise ValueError("Unexpected size of standard data response")
    return body.decode("utf-8-sig")


def header_codes(header, table):
    if header["fileName"] != table.title:
        raise ValueError(f"Unexpected portal table for {table.pk}")
    codes = {c["columNm"]: c["columCode"] for c in header["columList"]}
    required = {table.name, "위도", "경도", "데이터기준일자", "소재지도로명주소"}
    if table.name not in {"시장명", "공원명", "시설명", "개방장소명"}:
        required.add("시도명")
    else:
        required.add("소재지지번주소")
    if not required <= codes.keys():
        raise ValueError(f"Missing portal fields for {table.pk}")
    return codes


def region(item, codes):
    # Some tables do not have a province field. Use only the first
    # token of an address, not a rectangle that would discard island towns.
    for field in ("시도명", "소재지도로명주소", "소재지지번주소"):
        token = (item.get(codes.get(field)) or "").strip()
        if token:
            return token.split()[0]
    return ""


def download(table, read=get, *, classify_library=False, classify_sports=False, classify_markets=False,
             classify_desks=False, classify_museums=False, park_types=False, play_equipment=False):
    if (park_types or play_equipment) and table.pk != 15012890:
        raise ValueError("Park classification requires the urban parks register")
    if classify_desks and table != TABLES["touristinfo"]:
        raise ValueError("Expected a tourist information centre")
    if classify_museums and table.pk != 15017323:
        raise ValueError("Expected a museum or gallery")
    if classify_markets and table != TABLES["traditional"]:
        raise ValueError("Expected a traditional market")
    if classify_sports and table.pk not in (15012890, 15013117):
        raise ValueError("Expected a public park or open facility")
    if classify_library and table != TABLES["library"]:
        raise ValueError("Library classification requires table 15013109")
    terms = read(table.terms)
    if not re.search(r"이용허락범위\s*제한 없음", terms):
        raise ValueError(f"Recheck terms at {table.terms}")
    header = json.loads(read(f"{ROOT}/download/columList.json?pk={table.pk}&ext=JSON"))
    codes = header_codes(header, table)
    total = int(header["totalCount"])
    if not table.minimum <= total <= 50000:
        raise ValueError("Review portal export size")
    per_page = 10000
    query = {
        "publicDataPk": table.pk,
        "colNmList": header["tableVO"]["colNmList"],
        "totalCount": total,
        "svcTableNm": header["tableVO"]["svcTableNm"],
        "perPage": per_page,
    }
    rows = []
    for offset in range(0, total, per_page):
        query["page"] = offset // per_page + 1
        body = read(ROOT + "/download/standard.json?" + urlencode(query, doseq=True))
        items = json.loads(body)
        if not isinstance(items, list) or len(items) != min(per_page, total - offset):
            raise ValueError(f"Incomplete portal page for {table.pk}")
        for item in items:
            rows.append({
                **({"programs": item[codes["체험프로그램구분"]]} if table.village_programs else {}),
                "name": item[codes[table.name]],
                "lat": item.get(codes["위도"]),
                "lon": item.get(codes["경도"]),
                "date": item[codes["데이터기준일자"]],
                "province": region(item, codes),
            })
            if classify_desks:
                rows[-1].update(
                    languages=[item[k + "_GUIDANCE_YN"] for k in ("ENG", "JP", "CH")],
                    summer=[item["SUMMER_OPER_OPEN_HHMM"], item["SUMMER_OPER_CLOSE_HHMM"]],
                    winter=[item["WINTER_OPER_OPEN_HHMM"], item["WINTER_OPER_CLOSE_HHMM"]],
                    holidays=item["RSTDE"],
                )
            if classify_museums:
                rows[-1].update(
                    operator=item[codes["박물관미술관구분"]],
                    facilities=item.get(codes["편의시설정보"]),
                    area=tuple((item.get(codes["소재지도로명주소"]) or "").split()[:3]),
                )
            if play_equipment:
                rows[-1]["play"] = item[codes["공원보유시설(유희시설)"]]
            if park_types:
                rows[-1]["type"] = item[codes["공원구분"]]
            if classify_sports:
                if table.pk == 15012890:
                    rows[-1].update(sports=item[codes["공원보유시설(운동시설)"]], free=False)
                else:
                    rows[-1].update(
                        sports=item[codes["개방시설유형구분"]],
                        free=item[codes["유료사용여부"]] == "N" and
                        item[codes["사용료"]] in ("", "0") and
                        item[codes["초과사용료"]] in ("", "0"),
                    )
            if classify_library:
                rows[-1].update(
                    kind=item[codes["도서관유형"]],
                    seats=item.get(codes["열람좌석수"]),
                    books=item.get(codes["자료수(도서)"]),
                    district=item[codes["시군구명"]],
                    unavailable=bool(re.search(
                        r"폐관|임시휴관|폐업|운영중단|리모델링|장기휴관",
                        str(item.get(codes["휴관일"]) or "").replace(" ", ""),
                    )),
                )
            if classify_markets:
                rows[-1].update(
                    type=item[codes["시장유형"]],
                    cycle=item[codes["시장개설주기"]],
                    goods=item[codes["취급품목"]],
                )
    return rows
