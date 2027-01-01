"""Read only the columns required for the review. Never persist website HTML or raw records."""
from collections import Counter
from html.parser import HTMLParser
import json
import re
from urllib.parse import urlencode

from portal_source import TABLES, ROOT, get, header_codes

COUNTY_DATES = ("2025-09-16", "2026-08-19")
# These are the reported addresses, not replacement locations.
EXPECTED = {
    "북삼도서관": ("칠곡군 석적읍 남중리2길 25", 36.074491, 128.409165, COUNTY_DATES),
    "석적도서관": ("칠곡군 북삼읍 인평2길 2", 36.062692, 128.341827, COUNTY_DATES),
    "칠곡군립도서관": ("칠곡군 왜관읍 달오1길 6-7", 35.975295, 128.399556, COUNTY_DATES),
    "영양공공도서관": ("영양군 영양읍 팔수로 538", 36.661428, 129.111239, ("2025-12-03",)),
    "경상북도교육청 영양도서관": ("영양군 영양읍 팔수로 538", 36.661461, 129.111239, ("2025-06-26",)),
}


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, text):
        self.parts.append(text)

    @classmethod
    def load(cls, url):
        parser = cls()
        parser.feed(get(url))
        parser.close()
        return "".join("".join(parser.parts).split())


def check_operators(history, facility, county):
    if ("03.11경상북도교육청영양도서관이전개관" not in history.partition("2026")[2]
            or "영양군영양읍동서대로93-6" not in facility):
        raise ValueError("Review the Yeongyang move")
    for name, street in [("북삼도서관", "북삼읍인평2길2"), ("석적도서관", "석적읍남중리2길25"),
                         ("칠곡군립도서관", "왜관읍달오1길6-7")]:
        if not re.search(name + r"\(\d{5}\)경상북도칠곡군" + street + name, county):
            raise ValueError("Review the Chilgok branches")


def review(items, columns):
    seen = Counter()
    for row in items:
        def value(label):
            return str(row.get(columns[label]) or "").strip()

        name = value("도서관명")
        if name not in EXPECTED or value("시군구명") not in ("칠곡군", "영양군"):
            continue
        address, lat, lon, dates = EXPECTED[name]
        stamp = value("데이터기준일자")
        if (value("소재지도로명주소") != "경상북도 " + address
                or value("시군구명") != address.split()[0] or value("도서관유형") != "공공도서관"
                or stamp not in dates or round(float(value("위도")), 6) != lat
                or round(float(value("경도")), 6) != lon):
            raise ValueError("Review county library location and edition")
        if name == "칠곡군립도서관" and (value("열람좌석수"), value("자료수(도서)")) != ("582", "94567"):
            raise ValueError("Review Chilgok inventory")
        seen[name, stamp] += 1
    if seen != Counter((name, stamp) for name, facts in EXPECTED.items() for stamp in facts[3]):
        raise ValueError("Duplicate or missing county library record")


def check():
    table = TABLES["library"]
    if not re.search(r"이용허락범위\s*제한 없음", get(table.terms)):
        raise ValueError("Review portal terms")
    header = json.loads(get(f"{ROOT}/download/columList.json?pk={table.pk}&ext=JSON"))
    columns = header_codes(header, table)
    fields = ["도서관명", "시군구명", "도서관유형", "위도", "경도", "데이터기준일자",
              "소재지도로명주소", "열람좌석수", "자료수(도서)"]
    total = header["totalCount"]
    if not table.minimum <= total <= 10000:
        raise ValueError("Review export size")
    query = dict(publicDataPk=table.pk, colNmList=[columns[k] for k in fields], totalCount=total,
                 svcTableNm=header["tableVO"]["svcTableNm"], perPage=10000, page=1)
    rows = json.loads(get(ROOT + "/download/standard.json?" + urlencode(query, doseq=True)))
    if len(rows) != total:
        raise ValueError("Incomplete export")
    review(rows, columns)
    check_operators(Text.load("https://www.gbelib.kr/yy/html.do?menu_idx=98"),
                    Text.load("https://www.gbelib.kr/yy/html.do?menu_idx=110"),
                    Text.load("https://library.chilgok.go.kr/cg/html.do?menu_idx=343"))


if __name__ == "__main__":
    check()
    print("Checked eight published rows and three operator pages")
