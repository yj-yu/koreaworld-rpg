"""Convert the measured Korean statistics already in the repo into research/nationsim/data/kosis_calib.json.

    python research/nationsim/build_kosis.py           # writes the file (deterministic bytes)
    python research/nationsim/build_kosis.py --check   # exit 1 if the file on disk differs from a fresh build

Inputs (read only, all in the repo; no download):
- research/seoulsim/data/korea-targets.json, ageStructure.registration2024: KOSIS DT_1B04005N, Ministry of the
  Interior and Safety resident registration population by province (sido), sex and 5 year age, end of December 2024.
  Gives the sido totals (sum 51,217,221) and the age table.
- public/data/social/korea-social.json, units: resident registration population per sigungu (228 units, Korean
  nationals, end of November 2026, jumin.mois.go.kr age CSV) with the 65+ count. Only the shares of each sigungu
  inside its sido and the 65+ share are used (the totals come from the 2024 sido table, so years are not mixed in
  the totals).
- research/seoulsim/data/economy-kr.json, national: jobs by sido (Census on Establishments 2023, KOSIS DT_1K52D01,
  all industries) and the measured commuting flows between Seoul, Incheon and Gyeonggi (2020 Population and Housing
  Census, commuters only, thousands, as tabulated by KIRI 2021-12-06).
- public/data/korea-atlas.json regions and public/data/world-static.json districts: the nationsim region keys.

Region mapping (sigungu -> nationsim region, regions.py keys "sido/name"): Seoul gu map 1:1 to "서울/<gu>". Elsewhere
a sigungu maps to every atlas region of the same sido whose first name token equals the sigungu name (수원시 -> the
four 수원시 entries); a sigungu without such an entry goes to the atlas region of its sido nearest to the sigungu
centre. The 2026 sigungu table lists Gwangju under the merged 전남광주 province; its five gu (동구, 서구, 남구, 북구,
광산구) go to 광주 and the rest to 전남, matching the 2024 tables. calib.py splits a sigungu over several targets by
building capacity.

The derived file holds no new measurement: every number is copied or summed from the files above.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent / "data" / "kosis_calib.json"
SRC = {
    "targets": "research/seoulsim/data/korea-targets.json",
    "social": "public/data/social/korea-social.json",
    "economy": "research/seoulsim/data/economy-kr.json",
    "atlas": "public/data/korea-atlas.json",
    "world": "public/data/world-static.json",
}
GWANGJU_GU = ("동구", "서구", "남구", "북구", "광산구")
# nationsim population.AGE_BANDS from the 21 five year bands of the registration table
AGE_BANDS = ("0-9", "10-14", "15-19", "20-24", "25-29", "30-34", "35-39", "40-44", "45-49", "50-54", "55-59",
             "60-64", "65-69", "70+")
BAND_MAP = [(0, 2)] + [(i, i + 1) for i in range(2, 14)] + [(14, 21)]  # slices of the 21 registration bands
LICENCE = ("Korean government statistics (Statistics Korea KOSIS, Ministry of the Interior and Safety resident "
           "registration). The source files in the repo do not record a licence; KOSIS and jumin.mois.go.kr publish "
           "these tables for free reuse with attribution of the source agency. Not re-verified here.")


def _input_hashes(raw, atlas, seoul_gu):
    # Only these two indexes enter the region mapping. Both JSON files
    # also change when unrelated landmarks or texture packs are added.
    inputs = {**raw,
              "atlas": dumps([r[:4] for r in atlas]),
              "world": dumps(sorted(seoul_gu))}
    return {k: hashlib.sha256(b).hexdigest()[:16] for k, b in sorted(inputs.items())}


def build(root: Path = ROOT) -> dict:
    raw = {k: (root / v).read_bytes() for k, v in SRC.items()}
    js = {k: json.loads(b) for k, b in raw.items()}
    tg = js["targets"]
    sido = list(tg["provinces"])
    reg = tg["ageStructure"]["registration2024"]
    assert reg["bands"][0] == "0-4" and len(reg["bands"]) == 21
    age = []
    for m, f in zip(reg["male"], reg["female"]):
        both = [a + b for a, b in zip(m, f)]
        age.append([sum(both[a:b]) for a, b in BAND_MAP])
    pop = [sum(r) for r in age]
    assert sum(pop) == reg["nationalMale"] + reg["nationalFemale"]

    eco = js["economy"]["national"]
    assert eco["ids"] == sido
    jobs = [int(sum(r)) for r in eco["jobs"]]
    commute = [[a, b, int(round(v * 1000))] for a, b, v in eco["commuteMeasured"]]

    atlas = js["atlas"]["regions"]
    seoul_gu = {d["name"] for d in js["world"]["districts"]}
    soc = js["social"]
    cols = soc["cols"]
    ci = {c: i for i, c in enumerate(cols)}
    kx = math.cos(math.radians(36.5))
    sgg = []
    for u in sorted(soc["units"], key=lambda r: (r[ci["sido"]], r[ci["name"]])):
        name, sd = u[ci["name"]], u[ci["sido"]]
        if sd == "전남광주":
            sd = "광주" if name in GWANGJU_GU else "전남"
        assert sd in sido, sd
        if sd == "서울":
            assert name in seoul_gu, name
            targets, how = ["서울/" + name], "gu"
        else:
            cand = [r for r in atlas if r[0] == sd]
            targets = [f"{r[0]}/{r[1]}" for r in cand if r[1].split(" ")[0] == name]
            how = "name"
            if not targets:
                la, lo = u[ci["lat"]], u[ci["lon"]]
                best = min(cand, key=lambda r: ((r[2] - la) ** 2 + ((r[3] - lo) * kx) ** 2, r[1]))
                targets, how = [f"{best[0]}/{best[1]}"], "nearest"
        sgg.append([sd, name, int(u[ci["pop"]]), int(u[ci["age65p"]]), how, targets])

    return {
        "schema": "nationsim.kosis-calib.v1",
        "note": ("Measured inputs for regions.load_korea(calib='kosis'), copied from files already in the repo by "
                 "research/nationsim/build_kosis.py. See that script for the sigungu to region mapping."),
        "licence": LICENCE,
        "sources": {
            "sido_age": {"what": "resident registration population by sido and 5 year age (both sexes, summed to "
                                 "nationsim age bands)", "table": "KOSIS DT_1B04005N", "agency": "Ministry of the "
                         "Interior and Safety", "period": "2024-12", "via": SRC["targets"]},
            "sgg": {"what": "resident registration population and 65+ per sigungu (Korean nationals)",
                    "agency": "Ministry of the Interior and Safety (jumin.mois.go.kr)", "period": "2026-11",
                    "via": SRC["social"], "used": "shares inside the sido and 65+ share only"},
            "sido_jobs": {"what": "workers by sido, all industries and establishment types",
                          "table": "KOSIS DT_1K52D01 (Census on Establishments)", "agency": "Statistics Korea",
                          "period": "2023", "via": SRC["economy"]},
            "commute": {"what": "commuters between Seoul, Incheon and Gyeonggi (persons, rounded to thousands)",
                        "agency": "Statistics Korea, 2020 Population and Housing Census (KIRI weekly trend "
                        "2021-12-06)", "period": "2020", "via": SRC["economy"]},
            "inputs_sha256_16": _input_hashes(raw, atlas, seoul_gu),
            "hash_scope": {"atlas": "regions, first four fields per row", "world": "sorted district names",
                           "format": "UTF-8 compact JSON with LF for these two indexes, full files otherwise"},
        },
        "age_bands": list(AGE_BANDS),
        "sido": sido,
        "sido_pop": pop,
        "sido_age": age,
        "sido_jobs": jobs,
        "commute": commute,
        "sgg_cols": ["sido", "name", "pop", "age65p", "match", "targets"],
        "sgg": sgg,
    }


def dumps(d: dict | list) -> bytes:
    return (json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--out", default=str(OUT))
    a = ap.parse_args()
    b = dumps(build())
    out = Path(a.out)
    if a.check:
        same = out.exists() and out.read_bytes() == b
        print("up to date" if same else "differs")
        sys.exit(0 if same else 1)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(b)
    d = json.loads(b)
    print(json.dumps({"out": str(out), "bytes": len(b), "sgg": len(d["sgg"]), "pop": sum(d["sido_pop"]),
                      "nearest": sum(1 for r in d["sgg"] if r[4] == "nearest")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
