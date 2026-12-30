"""Load the Q3 2026 MOIS good-price listings, without exporting addresses."""
from csv import reader
from hashlib import sha256
from io import StringIO
from json import load
from urllib.request import urlopen

PORTAL = "https://www.data.go.kr"
DETAIL = PORTAL + "/data/3045247/fileData.do"
LICENSE = PORTAL + "/catalog/3045247/fileData.json"
DOWNLOAD = PORTAL + "/cmm/cmm/fileDownload.do?atchFileId=FILE_000000007728892&fileDetailSn=1&insertDataPrcus=N"
DIGEST = "69b72468bc1bcd2c97d6d7f1604d54cf359054defcf36acdafd69ef8c27e305a"
FIELDS = ["시도", "시군", "업종", "업소명", "주소"]
for index in range(1, 5):
    FIELDS.extend([f"메뉴{index}", f"가격{index}"])

CATEGORIES = ["한식", "중식", "일식", "양식", "기타요식업", "베이커리"]
PROVINCES = {
    "전남광주통합특별시": ("jg", "Jeonnam and Gwangju"),
    "경상북도": ("gb", "Gyeongbuk"),
    "경상남도": ("gn", "Gyeongnam"),
    "전북특별자치도": ("jb", "Jeonbuk"),
    "강원특별자치도": ("gw", "Gangwon"),
    "충청남도": ("cn", "Chungnam"),
    "충청북도": ("cb", "Chungbuk"),
    "제주특별자치도": ("jj", "Jeju"),
    "경기도": ("gg", "Gyeonggi"),
    "인천광역시": ("ic", "Incheon"),
    "대구광역시": ("dg", "Daegu"),
    "부산광역시": ("bs", "Busan"),
    "울산광역시": ("us", "Ulsan"),
    "대전광역시": ("dj", "Daejeon"),
    "세종특별자치시": ("sj", "Sejong"),
}


def download():
    with urlopen(LICENSE, timeout=30) as response:
        if load(response)["license"]["name"] != "이용허락범위 제한 없음":
            raise ValueError("Check current MOIS license")
    with urlopen(DOWNLOAD, timeout=45) as response:
        return response.read(4_000_000)


def parse(raw):
    if sha256(raw).hexdigest() != DIGEST:
        raise ValueError("Review new MOIS release")
    csv = reader(StringIO(raw.decode("utf-8-sig"), newline=""))
    if next(csv) != FIELDS:
        raise ValueError("Review source columns")
    for row in csv:
        if len(row) != len(FIELDS):
            raise ValueError("Malformed source row")
        province, district, category, name, _, *entries = [word.strip() for word in row]
        if province == "서울특별시" or category not in CATEGORIES:
            continue
        if province not in PROVINCES or not district or not name:
            raise ValueError("Incomplete district or business")
        yield province, district, category, name, entries
