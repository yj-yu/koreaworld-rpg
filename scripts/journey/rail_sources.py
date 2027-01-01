"""Fetch two pinned public CSVs. Do not persist addresses or the original histories."""
import csv
import io
import json
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = "https://www.data.go.kr"
# Source releases, file handles, row count and the only fields we consume.
COUNTS = (15029727, "한국철도공사_역별 승하차 현황_20251231", "FILE_000000007681492", 257,
          ("역명", "단위", "승차인원", "하차인원"))
STATIONS = (15067652, "국가철도공단_철도역 정보_20261125", "FILE_000000007775616", 185,
            ("역이름", "위도좌표", "경도좌표", "역연혁"))


def download(url):
    with urlopen(url, timeout=45) as response:
        raw = response.read(1500001)
    if len(raw) > 1500000:
        raise ValueError("Unexpected railway file size")
    try:
        return raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        return raw.decode("cp949")


def register(table, read=download):
    pk, title, handle, count, fields = table
    meta = json.loads(read(f"{ROOT}/catalog/{pk}/fileData.json"))
    if (meta["alternateName"] != title or meta["encodingFormat"].upper() != "CSV"
            or meta["license"]["name"] != "이용허락범위 제한 없음"):
        raise ValueError(f"Review source or reuse terms at {ROOT}/data/{pk}/fileData.do")
    params = urlencode(dict(atchFileId=handle, fileDetailSn=1, insertDataPrcus="N"))
    rows = csv.DictReader(io.StringIO(read(f"{ROOT}/cmm/cmm/fileDownload.do?{params}"), newline=""))
    if not set(fields).issubset(rows.fieldnames or ()):
        raise ValueError("Unexpected railway columns")
    output = [{key: row[key] for key in fields} for row in rows]
    if len(output) != count:
        raise ValueError("Unexpected railway snapshot length")
    return output
