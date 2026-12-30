"""Project Korea Post's 2026-08-31 register onto game district labels."""
from csv import reader
from hashlib import sha256
from io import StringIO
from json import load
from re import fullmatch, search
from urllib.request import urlopen

DETAIL = "https://www.data.go.kr/data/15070368/fileData.do"
LICENSE = "https://www.data.go.kr/catalog/15070368/fileData.json"
SNAPSHOT = "https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=FILE_000000007682872&fileDetailSn=1&insertDataPrcus=N"
SHA = "1a1a9cdd581788781f959f809d270df51b126cb394e151f3ccca440d3624662e"
FIELDS = ["지방우정청", "총괄국명", "우체국명", "우편번호", "주소(도로명)", "전화번호"]
PROVINCES = {
    "전남광주통합특별시": "전남", "경상북도": "경북", "경상남도": "경남", "전북특별자치도": "전북",
    "충청북도": "충북", "충청남도": "충남", "강원특별자치도": "강원", "제주특별자치도": "제주",
    "울산광역시": "울산", "경기도": "경기", "인천광역시": "인천", "대구광역시": "대구", "부산광역시": "부산",
}


def download():
    with urlopen(LICENSE, timeout=25) as response:
        if load(response)["license"]["name"] != "이용허락범위 제한 없음":
            raise ValueError("Review Korea Post usage terms")
    with urlopen(SNAPSHOT, timeout=45) as response:
        return response.read(2_000_000)


def records(raw):
    if sha256(raw).hexdigest() != SHA:
        raise ValueError("Review new Korea Post release")
    rows = reader(StringIO(raw.decode("utf-8-sig"), newline=""))
    if [value.strip() for value in next(rows)] != FIELDS:
        raise ValueError("Check Korea Post columns")
    for row in rows:
        _, center, name, code, address, _ = [value.strip() for value in row]
        if not name.endswith(("우체국", "취급국")):
            continue
        if search("군사|사단|부대|공군|해군|육군|사령부|교도소|교정|출장|사서함", name + center):
            continue
        if search("중지|중단|폐쇄|휴업|임시|군사|부대|교도소|사서함", address):
            continue
        parts = address.split()
        if len(parts) < 3 or parts[0] not in PROVINCES:
            continue
        province, county = PROVINCES[parts[0]], parts[1]
        if not fullmatch("[가-힣]+[군시구]", county):
            continue
        if not fullmatch("[0-9]{5}", code) or not 1 <= len(name) <= 40:
            raise ValueError("Missing office label or five-digit postcode")
        # Keep all leading zeroes. An office postcode is not a service area.
        yield province, county, name, code
