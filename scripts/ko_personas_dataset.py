"""Validate and describe both scales of the synthetic KO-Personas release."""
from contextlib import contextmanager
import hashlib
import json
from pathlib import Path
import tempfile

import numpy as np
import pyarrow.parquet as pq

ROOT = Path(__file__).resolve().parents[1]
NPC4M = ROOT / "data" / "npc-4m"

# The ids in the Parquet rows index these tables. Keep their order the same
# across both scales, even when the full build runs without a sample.
PROVS = [
    "서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종",
    "경기", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주",
]

KSCO_NAMES = [
    "0_비취업", "1_관리자", "2_전문가", "3_사무", "4_서비스",
    "5_판매", "6_농림어업", "7_기능원", "8_장치조작", "9_단순노무",
]

# 2015 Korean Census top 40 surnames (exact shares, normalized to 1.0)
SURNAMES = [
    ("김", 21.51), ("이", 14.70), ("박", 8.43), ("최", 4.70), ("정", 4.35),
    ("강", 2.37), ("조", 2.13), ("윤", 2.05), ("장", 2.00), ("임", 1.66),
    ("한", 1.56), ("오", 1.54), ("서", 1.51), ("신", 1.49), ("권", 1.42),
    ("황", 1.40), ("안", 1.38), ("송", 1.37), ("전", 1.12), ("홍", 1.12),
    ("유", 1.03), ("고", 0.96), ("문", 0.93), ("양", 0.93), ("손", 0.92),
    ("배", 0.81), ("백", 0.77), ("허", 0.66), ("남", 0.56), ("심", 0.55),
    ("노", 0.52), ("하", 0.47), ("곽", 0.42), ("성", 0.40), ("차", 0.39),
    ("주", 0.39), ("우", 0.39), ("구", 0.38), ("민", 0.35), ("진", 0.34),
    ("기타", 10.75),
]

# Birth-cohort x sex Korean given names (preserves >2,000x vintage decay for negative control)
GIVEN_NAMES = {
    "pre1950_M": ["영수", "영호", "영식", "정웅", "성호", "종수", "병철", "상철", "춘식", "만수", "광수", "영철", "동수", "재호", "기철"],
    "pre1950_F": ["영자", "정자", "순자", "춘자", "경자", "옥자", "명자", "숙자", "영숙", "정숙", "순옥", "말순", "옥순", "분순", "복순"],
    "1950_69_M": ["영수", "성수", "영철", "정수", "상훈", "성훈", "재훈", "진수", "현수", "승호", "경수", "창수", "병호", "동현", "태호"],
    "1950_69_F": ["영숙", "정숙", "미숙", "경숙", "영희", "명숙", "현숙", "경희", "은숙", "미경", "선희", "정희", "혜숙", "순희", "은희"],
    "1970_89_M": ["정훈", "성훈", "지훈", "현우", "민수", "준호", "동현", "승현", "재현", "진우", "태현", "상현", "성민", "영진", "우진"],
    "1970_89_F": ["지영", "은영", "현정", "은정", "미영", "수진", "지현", "혜진", "은주", "선영", "유진", "지혜", "수정", "소영", "민정"],
    "1990_07_M": ["민준", "서준", "도윤", "예준", "시우", "하준", "주원", "지호", "지후", "준우", "현준", "건우", "도현", "우진", "선우"],
    "1990_07_F": ["서연", "서윤", "지우", "서현", "민서", "하은", "하윤", "윤서", "지유", "지민", "채원", "지윤", "수빈", "예은", "다은"],
    "2008p_M":   ["이준", "서준", "하준", "도윤", "은우", "시우", "지호", "예준", "유준", "수호", "로한", "이안", "선우", "도현", "우주"],
    "2008p_F":   ["서아", "이서", "아윤", "지아", "지안", "서윤", "아린", "하린", "하윤", "시하", "채아", "유주", "소율", "다인", "나윤"],
}

HOBBY_TAGS = [
    "등산", "러닝", "헬스", "골프", "축구", "요가", "자전거", "수영",
    "카페탐방", "맛집", "요리", "베이킹", "독서", "영화", "드라마", "웹툰",
    "게임", "음악감상", "공연전시", "사진", "여행", "캠핑", "낚시", "반려동물",
    "주식투자", "부동산관심", "어학공부", "자격증", "봉사활동", "종교모임", "동호회", "육아커뮤니티",
]

MODULES = {
    "core_demographics.parquet": {
        "provenance": "ESTIMATED individual rows using measured totals (KOSIS DT_1B04005N, DT_1ES3B32J, DT_1ES3B03J, DT_1MR2060, 2023 Census on Establishments, 2015 Surname Census)",
        "columns": ["agent_id", "sido_id", "sigungu_id", "sex", "age", "birth_year", "marital_id", "edu_id", "lfp_status", "ksco7_id", "ksic_id", "surname_id", "given_name_id"],
    },
    "spatial_kinship_od.parquet": {
        "provenance": "MEASURED buildings/schools/OA-15439/capital-OD + ESTIMATED kinship & gravity",
        "columns": ["agent_id", "household_id", "hh_role", "hh_size", "spouse_id", "mother_id", "father_id", "home_building_id", "home_lon", "home_lat", "work_sido_id", "work_sigungu_id", "work_building_id", "work_lon", "work_lat", "school_idx", "commute_km", "commute_mode"],
    },
    "economy_finance.parquet": {
        "provenance": "MEASURED 2025 KEF wages / 2026 Q3 KOSIS HIES / 2026 Household Finances + ESTIMATED micro-heterogeneity",
        "columns": ["agent_id", "annual_wage_krw_k", "hh_disposable_krw_k", "income_decile", "housing_tenure", "monthly_spend_krw_k", "mpc", "debt_to_income", "wfh_eligible"],
    },
    "psyche_behavior.parquet": {
        "provenance": "CALIBRATED psyche.json (Statistics Korea QoL 2024 + meta-analytic Big Five slopes; shared latent space with PLAYER-B5) + ESTIMATED behavioral elasticities",
        "columns": ["agent_id", "b5_O", "b5_C", "b5_E", "b5_A", "b5_N", "life_satisfaction", "loneliness_prob", "stress_prob", "social_trust", "risk_aversion", "time_discount", "prosociality", "weather_shelter_elast", "price_elasticity", "speech_register_base", "lifestyle_archetype", "hobby_mask"],
    },
    "health_policy_civic.parquet": {
        "provenance": "ESTIMATED vulnerability/digital-literacy + ASSUMED civic priors (pending KGSS replacement)",
        "columns": ["agent_id", "chronic_risk_idx", "mobility_impairment", "social_ties_cnt", "digital_literacy", "civic_tax_pref", "civic_welfare_pref", "civic_transit_pref", "civic_housing_pref"],
    },
}


def write_json(path, value):
    path.write_bytes(json.dumps(value, ensure_ascii=False, indent=2).encode("utf-8"))


def inspect_module(path, columns, total):
    """NationSim reads these modules positionally. Check that the ids agree."""
    with pq.ParquetFile(path) as f:
        if f.metadata.num_rows != total or f.schema.names != columns:
            raise ValueError(f"{path.name}: expected {total} rows with columns {columns}")
        offset = 0
        for batch in f.iter_batches(columns=["agent_id"], batch_size=250_000):
            ids = batch.column(0).to_numpy(zero_copy_only=False)
            if not np.array_equal(ids, np.arange(offset, offset + len(ids), dtype=np.uint32)):
                raise ValueError(f"{path.name}: agent_id mismatch from row {offset}")
            offset += len(ids)
    digest = hashlib.sha256()
    with path.open("rb") as src:
        for block in iter(lambda: src.read(8 * 1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def finish_dataset(out, *, full, seed, total, adults, households, districts, given_names, sectors, represented):
    """Read the five closed files before publishing any of them or their metadata."""
    sizes, sums = {}, []
    for name, module in sorted(MODULES.items()):
        path = out / name
        digest = inspect_module(path, module["columns"], total)
        sums.append(f"{digest}  {name}\n")
        sizes[name] = path.stat().st_size
    (out / "SHA256SUMS").write_bytes("".join(sums).encode("utf-8"))

    scale = "1:1" if full else "1:10"
    dictionaries = {
        "schema": "ko-personas-51m/v1" if full else "ko-personas-10pct/v1",
        "estimated": True,
        "total_agents": total,
        "people_represented": int(represented),
        "adults_19plus": adults,
        "minors_0_18": total - adults,
        "total_households": households,
        "scale_vs_korea": f"{scale} synthetic population (MOIS DT_1B04005N 2024-12 = {represented:,})",
        "provinces": PROVS,
        "districts": [str(d) for d in districts],
        "sex": ["남자", "여자"],
        "marital": ["미혼", "유배우", "사별/이혼"],
        "education": ["미취학", "초등", "중등", "고등", "전문대", "대졸", "대학원"],
        "lfp_status": ["미성년/학생", "취업", "실업", "비경제활동"],
        "ksco7": KSCO_NAMES,
        "ksic16": sectors["ids"],
        "ksic16_kr": sectors["short"],
        "housing_tenure": ["자가", "전세", "월세", "공공/기타"],
        "commute_mode": ["비통근", "도보", "대중교통", "승용차", "광역/고속철"],
        "speech_register": ["L0_해체", "L1_해요체", "L2_하십시오체", "L3_서비스경어"],
        "surnames": [s for s, _ in SURNAMES],
        "given_names": given_names,
        "hobby_tags_32bit": HOBBY_TAGS,
    }
    write_json(out / "dictionaries.json", dictionaries)
    column_count = sum(len(m["columns"]) for m in MODULES.values())
    write_json(out / "extension_manifest.json", {
        "dataset": "KO-Personas-Full-51M" if full else "KO-Personas-10pct",
        "version": "1.0.0",
        **({} if full else {"license": "CC-BY-4.0"}),
        "seed": seed,
        "estimated": True,
        "scale": (f"{scale} synthetic population of South Korea ({total:,} agents, "
                  f"{adults:,} aged 19 or older, {total - adults:,} under 19)"),
        "extensibility_contract": (
            f"All modules share primary key `agent_id` (uint32, 0..{total - 1}). "
            "Join optional ext_<domain>.parquet modules on agent_id."
        ),
        "modules": MODULES,
        "total_columns_across_modules": column_count,
    })
    return sizes, column_count


@contextmanager
def staged_dataset(destination):
    """A failed generation must not truncate the previous release."""
    destination = Path(destination).resolve()
    if destination.exists() and not destination.is_dir():
        raise NotADirectoryError(destination)
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent, prefix=".ko-personas-") as tmp:
        stage = Path(tmp)
        yield stage
        if not destination.exists():
            stage.rename(destination)
            return
        # Leave extensions alone and publish checksums last. On Windows an
        # open reader can prevent an individual replacement partway through.
        previous = Path(tempfile.mkdtemp(dir=destination.parent, prefix=".ko-personas-old-"))
        changed = []
        try:
            for src in sorted(stage.iterdir(), key=lambda p: (p.name == "SHA256SUMS", p.name)):
                target = destination / src.name
                if target.is_file():
                    target.replace(previous / src.name)
                    changed.append(target)
                    src.replace(target)
                else:
                    src.replace(target)
                    changed.append(target)
        except BaseException:
            # Keep the backup outside the temporary stage in case the file
            # system also refuses the rollback.
            for target in reversed(changed):
                backup = previous / target.name
                if backup.exists():
                    backup.replace(target)
                else:
                    target.unlink()
            previous.rmdir()
            raise
        for backup in previous.iterdir():
            backup.unlink()
        previous.rmdir()
