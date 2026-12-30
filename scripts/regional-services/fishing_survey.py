"""Bake district totals from the Korea Hydrographic and Oceanographic Agency survey."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryFile
from urllib.request import urlopen
from zipfile import ZipFile

from fishing_register import TYPES, aggregate, rows

ROOT = Path(__file__).resolve().parents[2]
SOURCE = "https://www.data.go.kr/data/15130109/fileData.do"
TERMS = "https://www.data.go.kr/catalog/15130109/fileData.json"
ARCHIVE = ("https://www.data.go.kr/cmm/cmm/fileDownload.do?"
           "atchFileId=FILE_000000003213398&fileDetailSn=1&insertDataPrcus=N")
KOGL = "공공저작물 : 출처표시 (제 1유형)"
EXAMPLES = (
    "굴", "전복", "바지락", "김", "피조개", "우렁쉥이", "미역", "다시마", "해삼", "홍합",
    "꼬막", "미더덕", "톳", "파래", "매생이", "가리비", "키조개", "새우", "참모자반",
    "진주조개", "방어", "새조개", "뱀장어", "멍게", "새꼬막", "청각",
)


# Scoped English avoids ambiguous dictionary senses such as 굴 (cave/oyster).
TYPE_NAMES = (
    "Village fisheries", "Shellfish farming", "Seaweed farming", "Mixed aquaculture",
    "Fish and related farming", "Set net fishing", "Cooperative aquaculture", "Offshore aquaculture",
)
EXAMPLE_NAMES = (
    "Oysters", "Abalone", "Manila clams", "Laver", "Ark shells", "Sea squirts", "Sea mustard",
    "Kelp", "Sea cucumbers", "Mussels", "Cockles", "Mideodeok", "Hijiki", "Green laver",
    "Maesaengi", "Scallops", "Pen shells", "Shrimp", "Gulfweed", "Pearl oysters", "Yellowtail",
    "Japanese cockles", "Freshwater eels", "Meongge", "Blood cockles", "Codium",
)


def download():
    with urlopen(TERMS, timeout=30) as response:
        if json.load(response)["license"]["name"] != KOGL:
            raise ValueError("Review revised terms")
    with TemporaryFile() as archive:
        with urlopen(ARCHIVE, timeout=60) as response:
            while block := response.read(256*1024):
                if archive.tell()+len(block) > 64*1024*1024:
                    raise ValueError("Review changed archive")
                archive.write(block)
        with ZipFile(archive) as bundle:
            [table] = [f for f in bundle.infolist() if f.filename.endswith("TL_DIST_FSHFRM.dbf")]
            if table.file_size != 29657370:
                raise ValueError("Review changed KHOA table")
            return aggregate(rows(bundle.read(table)))


def district(county):
    return " ".join(county.split()[:2])


def export(groups, harbours):
    totals, dates, species = groups
    names = [district(area) for area in harbours["counties"]]
    result = {}
    for name in sorted(set(names) & totals.keys()):
        # Count rows, never estimated catches, active licenses or polygons.
        kinds = [totals[name][t] for t in TYPES]
        years = [dates[name][year] for year in range(2020, 2024)]
        if sum(kinds) != sum(years):
            raise ValueError("Inconsistent counts")
        # Selected exact labels only. Do not split mixed or ambiguous records.
        samples = [(i, species[name][t]) for i, t in enumerate(EXAMPLES) if species[name][t]]
        result[name] = [kinds, years, sorted(samples, key=lambda pair: (-pair[1], pair[0]))]
    return {
        "version": 1,
        "types": list(zip(TYPES, TYPE_NAMES, strict=True)),
        "examples": list(zip(EXAMPLES, EXAMPLE_NAMES, strict=True)),
        "districts": result,
    }


def main():
    args = ArgumentParser(description=__doc__)
    args.add_argument("--download", required=True, action="store_true")
    args.add_argument("--check", action="store_true")
    cli = args.parse_args()
    country = ROOT / "public/data/country"
    harbours = json.loads((country / "harbours.json").read_bytes())
    data = export(download(), harbours)
    content = (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    target = country / "fishing-survey.json"
    if cli.check:
        if target.read_bytes() != content:
            raise ValueError("Rebuild the shore survey")
    else:
        target.write_bytes(content)
    print("Districts", len(data["districts"]), "bytes", len(content), sha256(content).hexdigest())


if __name__ == "__main__":
    main()
