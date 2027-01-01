"""Read and verify the KRC facility snapshot and Korean legal district names."""
from csv import reader
from hashlib import sha256
from io import BytesIO
from json import load
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zipfile import ZipFile

PORTAL = "https://www.data.go.kr"
SOURCE = PORTAL + "/data/15117184/fileData.do"
LICENSE = PORTAL + "/catalog/15117184/fileData.json"
DOWNLOAD = PORTAL + "/cmm/cmm/fileDownload.do?atchFileId=FILE_000000003670447&fileDetailSn=1&insertDataPrcus=N"
CODES = "https://www.code.go.kr/stdcode/regCodeL.do"
DIGEST = "df2125859ce950cbc93bf9e44685c78e3fa2406adec52ad9349cb6896c30f52b"
HEADERS = ["표준코드", "수원공타입", "시설명", "유역면적_헥타르", "수혜면적_헥타르", "유효저수량_천세제곱미터", "주소코드"]


def facilities(raw):
    if sha256(raw).hexdigest() != DIGEST:
        raise ValueError("Review the new facility release before importing")
    rows = reader(raw.decode("cp949").splitlines())
    if next(rows) != HEADERS:
        raise ValueError("Unexpected columns")
    return [row for row in rows if row]


def districts(raw):
    with ZipFile(BytesIO(raw)) as archive:
        [item] = archive.infolist()
        if item.file_size > 5_000_000:
            raise ValueError("Review code table size")
        table = archive.read(item).decode("cp949").splitlines()
    if table[0].split("\t") != ["법정동코드", "법정동명", "폐지여부"]:
        raise ValueError("Unexpected district table")
    codes = {}
    for line in table[1:]:
        if not line:
            continue
        key, name, status = line.split("\t")
        if key in codes or status not in {"존재", "폐지"}:
            raise ValueError("Unknown or duplicate district")
        # Retired names are necessary to interpret the historical agency codes.
        codes[key] = name
    return codes


def download():
    with urlopen(LICENSE, timeout=25) as response:
        if load(response)["license"]["name"] != "이용허락범위 제한 없음":
            raise ValueError("Review the new license")
    with urlopen(DOWNLOAD, timeout=45) as response:
        records = facilities(response.read(512_000))
    request = Request("https://www.code.go.kr/etc/codeFullDown.do",
                      data=urlencode({"codeseId": "법정동코드"}).encode("ascii"),
                      headers={"Referer": CODES})
    with urlopen(request, timeout=45) as response:
        return records, districts(response.read(1_000_000))
