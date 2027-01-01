"""Read public education records and check reuse terms on each provider's own sheet."""

import json
import re
from urllib.parse import urlencode
from urllib.request import urlopen

from portal_source import ROOT, LICENSE, get

PK = 15107729
TITLE = "전국폐교재산기본정보표준데이터"
FIELDS = ("CTPV_CD CTPV_NM SGG_CD SGG_NM CLS_CO_NM CLS_CO_YR "
          "SCHL_RK_SE_NM CRTR_YMD CTPV_ED_NM ED_NM").split()


def form(path, **params):
    with urlopen(ROOT + "/tcs/dss/" + path + ".do", data=urlencode(params).encode(), timeout=45) as r:
        body = r.read(500001)
    if len(body) > 500000:
        raise ValueError("Unexpected education provider response size")
    return body.decode("utf-8-sig")


def providers(request=form):
    # The national index links to the general policy. Check the same detail
    # sheets that open when selecting each education office below the table.
    offices = set()
    visited = set()
    for page in range(1, 41):
        listing = request("stdFileList", publicDataPk=PK, pageIndex=page, searchKeyword2="")
        ids = re.findall(r'data-public-pk="(uddi:[a-f0-9-]{36})"', listing)
        if not ids:
            if len(visited) < 40:
                raise ValueError("Check provider catalogue coverage")
            return offices
        for key in ids:
            if key in visited:
                raise ValueError("Education office list changed during export")
            visited.add(key)
            html = request("selectDpkDetailInfo", publicDataDetailPk=key)
            text = " ".join(re.sub("<[^>]+>", " ", html).split())
            match = re.search(r"제공기관 (.*?) 관리부서명", text)
            if not match or TITLE not in text or LICENSE not in text:
                raise ValueError("Review education office reuse terms for " + key)
            offices.add(match[1])
    raise ValueError("Provider catalogue page limit exceeded")


def download(read=get):
    # Request only identifiers, dates and education fields. Never request
    # streets, parcels, contacts or information about current occupants.
    meta = json.loads(read(f"{ROOT}/download/columList.json?pk={PK}&ext=JSON"))
    size = int(meta["totalCount"])
    table = meta["tableVO"]
    if (meta["fileName"] != TITLE or not 1000 <= size <= 5000 or
            not set(FIELDS).issubset(table["colNmList"])):
        raise ValueError("Review historical school schema")
    query = dict(publicDataPk=PK, colNmList=FIELDS, totalCount=size,
                 svcTableNm=table["svcTableNm"], perPage=10000, page=1)
    rows = json.loads(read(ROOT + "/download/standard.json?" + urlencode(query, doseq=True)))
    if not isinstance(rows, list) or len(rows) != size:
        raise ValueError("Incomplete school register")
    return [{key: row[key] for key in FIELDS} for row in rows]
