#!/usr/bin/env python3
"""Zero-Copy 51M Extension Builder for KO-Personas (Behavioral SWM + Narrative Plan + Prose).

Streams all 5 immutable core KO-Personas Parquet modules in bounded positional
chunks (CHUNK_ROWS = 500,000, Zstd level 3, gc.collect() per chunk, peak RAM
< 1 GB << 2 GB, keyed strictly by agent_id uint32 0..N-1). Works identically
for BOTH province-contiguous 51M datasets and shuffled-sido 10pct datasets
without modifying any of the 5 core Parquet files.

Outputs written inside --dir:
1. ext_behavioral_swm.parquet (22 columns, Zstd level 3):
   - agent_id (uint32)
   - Bounded rationality (2-decimal quantized float32):
     loss_aversion_lambda [1.40, 3.20], status_quo_bias [0.15, 0.95],
     decoy_sensitivity [0.10, 0.85], present_bias_beta [0.55, 0.98],
     social_desirability_bias [0.05, 0.75]
   - housing_type_id (uint8, 0..4; household-consistent via household_id;
     forbids 4=원룸고시원 for hh_size>1 or owner/other)
   - dsr_ratio (float32, 3-decimal, [0.0, 0.65]; strictly 0.0 for minors/non-earners)
   - hobby_mask_clean (uint32, 2-3 valid age/income/marital-guarded bits)
   - career_goal_id (uint8, coherent with stage/tenure/household)
   - skill_mask (uint32, 2 valid bits indexing SKILL_CATALOG_32)
   - civic_role_id (uint8, 0..5 PIANO 6 roles)
   - KMP 2024/2025 (2-decimal quantized float32 in [0.0, 1.0], 2024 <= 2025):
     digital_ai_2024, digital_ai_2025, shortform_2024, shortform_2025
   - Pre-sim behavioral history codes: hist_code_0..5 (uint8)
     order: [spending, housing, commute, civic, media, micro_econ]
2. ext_narrative_plan.parquet (10 columns, ultra-lean ~8-14 B/row at scale):
   - agent_id (uint32), narrative_seed (uint32), voice_style_id (uint8),
     life_stage_id (uint8), work_frame_id (uint8), daily_rhythm_id (uint8),
     civic_stance_id (uint8), hobby_primary_id (uint8), hobby_secondary_id (uint8),
     local_flavor_id (uint8)
3. showcase_prose_ko.parquet:
   - Stratified preview across 17 sidos x 7 age bands, ordered strictly by
     agent_id, with key joined fields + 3 Nemotron-style Korean prose columns.
4. Optional --materialize-prose:
   - Province-sharded ext_prose_ko/sido_00.parquet .. sido_16.parquet covering
     100% of rows with (agent_id, sido_id, persona, professional_persona,
     daily_civic_persona), Zstd level 3.
5. ext_swm_narrative_manifest.json:
   - Exact measured run bytes/rows/SHA-256 + honest estimated 51,217,221-row
     binary GiB (1024^3) AND decimal GB (10^9) projections (computed from
     unrounded projected byte totals) for Compact Modular Mode vs Full
     Materialized-Prose Mode, plus optional ext_energy_ev/ext_epidemiology
     accounting and all lookup catalogs.

Self-contained --smoke-n <N> mode (requires --dir explicitly) builds synthetic
5 core KO-Personas Parquet modules (exact 67-column schema, intentionally
injecting core v1.1 edge cases) and runs the identical zero-copy pipeline over
them for fast offline CI tests.
"""
from __future__ import annotations

import argparse
from concurrent.futures import ProcessPoolExecutor
import gc
import hashlib
import json
import re
import sys
import time
from pathlib import Path
from typing import Any

import numpy as np

SCRIPTS_DIR = Path(__file__).resolve().parent
REPO = SCRIPTS_DIR.parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from render_ko_personas_prose import (
    BEHAVIORAL_HISTORY_ACTIONS,
    BEHAVIORAL_HISTORY_DOMAINS,
    CAREER_GOAL_CATALOG,
    CIVIC_ROLES,
    COMMUTE_MODES,
    EDU_NAMES,
    GIVEN_NAMES_FLAT,
    HOBBY_TAGS,
    HOUSING_TENURES,
    HOUSING_TYPES,
    KSCO_NAMES,
    KSIC_CODES,
    KSIC_KR,
    LFP_NAMES,
    LIFE_STAGES,
    MARITAL_NAMES,
    PROVS,
    SKILL_CATALOG_32,
    SURNAMES_TOP40,
    VOICE_STYLES,
    render_persona_prose,
)

TARGET_51M_ROWS = 51_217_221
CHUNK_ROWS = 500_000
PROSE_RENDER_CHUNK = 50_000
BYTES_PER_GIB = float(1024 ** 3)
BYTES_PER_GB = float(10 ** 9)

CORE_FILES: tuple[str, ...] = (
    "core_demographics.parquet",
    "spatial_kinship_od.parquet",
    "economy_finance.parquet",
    "psyche_behavior.parquet",
    "health_policy_civic.parquet",
)

OPTIONAL_DOMAIN_EXTS: tuple[str, ...] = (
    "ext_energy_ev.parquet",
    "ext_epidemiology.parquet",
)

HEX64_RE = re.compile(r"\A[0-9a-fA-F]{64}\Z")

# Preschool (age <= 6) safe hobby bits: 독서(12), 영화(13), 음악감상(17), 사진(19), 여행(20), 캠핑(21), 반려동물(23)
PRESCHOOL_SAFE_HOBBY_BITS = np.array([12, 13, 17, 19, 20, 21, 23], dtype=np.uint32)
PRESCHOOL_ALLOW_MASK = np.uint32(
    (1 << 12) | (1 << 13) | (1 << 17) | (1 << 19) | (1 << 20) | (1 << 21) | (1 << 23)
)

# Metro province IDs (0..8: 서울, 부산, 대구, 인천, 광주, 대전, 울산, 세종, 경기)
METRO_SIDO_MASK = np.array([i <= 8 for i in range(17)], dtype=bool)

# Provincial shares for synthetic smoke mode (MOIS 2024-12 approximation, sums to 1.0)
SMOKE_SIDO_WEIGHTS = np.array([
    0.182, 0.064, 0.046, 0.059, 0.028, 0.028, 0.021, 0.008,
    0.268, 0.030, 0.031, 0.042, 0.034, 0.035, 0.050, 0.061, 0.013,
], dtype=np.float64)

SMOKE_DISTRICTS: tuple[str, ...] = (
    "서울-종로구", "서울-강남구", "서울-송파구", "서울-마포구", "서울-노원구",
    "부산-해운대구", "부산-부산진구", "대구-수성구", "인천-연수구", "광주-서구",
    "대전-유성구", "울산-남구", "세종-세종시", "경기-수원시", "경기-성남시",
    "경기-용인시", "강원-춘천시", "충북-청주시", "충남-천안시", "전북-전주시",
    "전남-순천시", "경북-포항시", "경남-창원시", "제주-제주시",
)

SMOKE_SIDO_TO_DISTS: dict[int, list[int]] = {
    0: [0, 1, 2, 3, 4],
    1: [5, 6],
    2: [7],
    3: [8],
    4: [9],
    5: [10],
    6: [11],
    7: [12],
    8: [13, 14, 15],
    9: [16],
    10: [17],
    11: [18],
    12: [19],
    13: [20],
    14: [21],
    15: [22],
    16: [23],
}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _safe_pick(seq: tuple[str, ...], idx: int, default: str) -> str:
    if 0 <= idx < len(seq):
        return seq[idx]
    return default


def _hash_u32(keys: np.ndarray, salt: int) -> np.ndarray:
    """Vectorized Murmur3 fmix32 over uint32 keys -> uint32 (chunk/layout independent)."""
    with np.errstate(over="ignore"):
        x = keys.astype(np.uint32, copy=True) ^ np.uint32(salt & 0xFFFFFFFF)
        x ^= (x >> np.uint32(16))
        x *= np.uint32(0x85EBCA6B)
        x ^= (x >> np.uint32(13))
        x *= np.uint32(0xC2B2AE35)
        x ^= (x >> np.uint32(16))
    return x


def _u01_f32(keys: np.ndarray, salt: int) -> np.ndarray:
    """Deterministic uniform [0, 1) float32 derived strictly from uint32 keys."""
    return (_hash_u32(keys, salt) >> np.uint32(8)).astype(np.float32) * np.float32(1.0 / 16777216.0)


def _normal_f32(keys: np.ndarray, salt1: int, salt2: int) -> np.ndarray:
    """Deterministic standard normal N(0, 1) float32 via Box-Muller on hashed keys."""
    u1 = np.maximum(_u01_f32(keys, salt1), np.float32(1e-7))
    u2 = _u01_f32(keys, salt2)
    return (np.sqrt(np.float32(-2.0) * np.log(u1)) * np.cos(np.float32(2.0 * np.pi) * u2)).astype(np.float32)


def _age_band7(age: np.ndarray) -> np.ndarray:
    return np.where(
        age < 19, 0,
        np.where(
            age < 30, 1,
            np.where(
                age < 40, 2,
                np.where(
                    age < 50, 3,
                    np.where(age < 60, 4, np.where(age < 70, 5, 6)),
                ),
            ),
        ),
    ).astype(np.int64)


def hamilton_apportion(
    weights: np.ndarray,
    total: int,
    min_quota: int = 0,
    capacities: np.ndarray | None = None,
) -> np.ndarray:
    """Hamilton apportionment with optional exact per-bin capacity water-filling."""
    n = len(weights)
    if n == 0 or int(total) <= 0:
        return np.zeros(n, dtype=np.int64)

    w_all = np.maximum(np.asarray(weights, dtype=np.float64), 0.0)
    if capacities is None:
        quotas = np.full(n, int(min_quota), dtype=np.int64)
        rem_total = int(total) - int(min_quota) * n
        if rem_total <= 0:
            return quotas
        s = float(w_all.sum())
        if s <= 0.0:
            w_all = np.ones(n, dtype=np.float64)
            s = float(n)
        exact = (w_all / s) * rem_total
        floors = np.floor(exact).astype(np.int64)
        quotas += floors
        leftover = rem_total - int(floors.sum())
        if leftover > 0:
            fracs = exact - floors
            order = np.argsort(-fracs, kind="mergesort")
            quotas[order[:leftover]] += 1
        return quotas

    caps = np.maximum(np.asarray(capacities, dtype=np.int64), 0)
    cap_sum = int(caps.sum())
    target = min(int(total), cap_sum)
    if target <= 0:
        return np.zeros(n, dtype=np.int64)
    if target == cap_sum:
        return caps.copy()

    nonempty = caps > 0
    if int(min_quota) > 0 and int(np.minimum(caps, int(min_quota)).sum()) <= target:
        quotas = np.where(nonempty, np.minimum(caps, int(min_quota)), 0).astype(np.int64)
    else:
        quotas = np.zeros(n, dtype=np.int64)

    rem = target - int(quotas.sum())
    while rem > 0:
        active = quotas < caps
        if not np.any(active):
            break
        act_idx = np.flatnonzero(active)
        w_act = w_all[act_idx]
        s = float(w_act.sum())
        if s <= 0.0:
            w_act = np.ones(len(act_idx), dtype=np.float64)
            s = float(len(act_idx))
        exact = (w_act / s) * rem
        add = np.floor(exact).astype(np.int64)
        leftover = rem - int(add.sum())
        if leftover > 0:
            fracs = exact - add
            order = np.argsort(-fracs, kind="mergesort")
            add[order[:leftover]] += 1
        spare = caps[act_idx] - quotas[act_idx]
        actual_add = np.minimum(add, spare)
        if int(actual_add.sum()) == 0:
            # Fallback: allocate 1 to first active bin with spare capacity
            quotas[act_idx[0]] += 1
            rem -= 1
        else:
            quotas[act_idx] += actual_add
            rem -= int(actual_add.sum())
    return quotas


def _popcount32(arr: np.ndarray) -> np.ndarray:
    v = arr.astype(np.uint32, copy=True)
    v = v - ((v >> np.uint32(1)) & np.uint32(0x55555555))
    v = (v & np.uint32(0x33333333)) + ((v >> np.uint32(2)) & np.uint32(0x33333333))
    v = (v + (v >> np.uint32(4))) & np.uint32(0x0F0F0F0F)
    with np.errstate(over="ignore"):
        return ((v * np.uint32(0x01010101)) >> np.uint32(24)).astype(np.uint8)


def _schemas():
    import pyarrow as pa  # type: ignore

    swm_schema = pa.schema([
        ("agent_id", pa.uint32()),
        ("loss_aversion_lambda", pa.float32()),
        ("status_quo_bias", pa.float32()),
        ("decoy_sensitivity", pa.float32()),
        ("present_bias_beta", pa.float32()),
        ("social_desirability_bias", pa.float32()),
        ("housing_type_id", pa.uint8()),
        ("dsr_ratio", pa.float32()),
        ("hobby_mask_clean", pa.uint32()),
        ("career_goal_id", pa.uint8()),
        ("skill_mask", pa.uint32()),
        ("civic_role_id", pa.uint8()),
        ("digital_ai_2024", pa.float32()),
        ("digital_ai_2025", pa.float32()),
        ("shortform_2024", pa.float32()),
        ("shortform_2025", pa.float32()),
        ("hist_code_0", pa.uint8()),
        ("hist_code_1", pa.uint8()),
        ("hist_code_2", pa.uint8()),
        ("hist_code_3", pa.uint8()),
        ("hist_code_4", pa.uint8()),
        ("hist_code_5", pa.uint8()),
    ])

    plan_schema = pa.schema([
        ("agent_id", pa.uint32()),
        ("narrative_seed", pa.uint32()),
        ("voice_style_id", pa.uint8()),
        ("life_stage_id", pa.uint8()),
        ("work_frame_id", pa.uint8()),
        ("daily_rhythm_id", pa.uint8()),
        ("civic_stance_id", pa.uint8()),
        ("hobby_primary_id", pa.uint8()),
        ("hobby_secondary_id", pa.uint8()),
        ("local_flavor_id", pa.uint8()),
    ])

    showcase_schema = pa.schema([
        ("agent_id", pa.uint32()),
        ("sido_id", pa.uint8()),
        ("sido", pa.string()),
        ("sigungu", pa.string()),
        ("sex", pa.string()),
        ("age", pa.uint8()),
        ("birth_year", pa.uint16()),
        ("full_name", pa.string()),
        ("marital_status", pa.string()),
        ("education_level", pa.string()),
        ("housing_type", pa.string()),
        ("housing_tenure", pa.string()),
        ("dsr_ratio", pa.float32()),
        ("civic_role", pa.string()),
        ("hobbies", pa.string()),
        ("skills", pa.string()),
        ("career_goal", pa.string()),
        ("persona", pa.string()),
        ("professional_persona", pa.string()),
        ("daily_civic_persona", pa.string()),
    ])

    prose_shard_schema = pa.schema([
        ("agent_id", pa.uint32()),
        ("sido_id", pa.uint8()),
        ("persona", pa.string()),
        ("professional_persona", pa.string()),
        ("daily_civic_persona", pa.string()),
    ])

    return swm_schema, plan_schema, showcase_schema, prose_shard_schema


# ---------------------------------------------------------------------------
# Self-Contained Synthetic Smoke Core Generator (Exact 67-Column Schema)
# ---------------------------------------------------------------------------

def _assign_smoke_households(
    age: np.ndarray,
    marital_id: np.ndarray,
    rng: np.random.Generator,
) -> tuple[np.ndarray, np.ndarray, int]:
    """Partition province agents into realistic households with consistent sizes.

    Guarantees:
    - Every minor (age < 19) is placed in a multi-member household (hh_size >= 2)
      whenever province population n >= 2.
    - hh_size equals the exact member count of each household_id.
    """
    n = len(age)
    if n <= 1:
        return np.zeros(n, dtype=np.int32), np.ones(n, dtype=np.uint8), max(1, n)

    hh_local = np.full(n, -1, dtype=np.int32)
    adults = np.flatnonzero(age >= 19)
    minors = np.flatnonzero(age < 19)
    married_adults = np.flatnonzero((age >= 19) & (marital_id == 1))
    other_adults = np.flatnonzero((age >= 19) & (marital_id != 1))

    hh_idx = 0
    married_hh_ids: list[int] = []
    # Pair married adults into 2-person core households
    if len(married_adults) > 0:
        m_perm = rng.permutation(married_adults)
        i = 0
        while i < len(m_perm):
            if i + 1 < len(m_perm):
                hh_local[m_perm[i]] = hh_idx
                hh_local[m_perm[i + 1]] = hh_idx
                married_hh_ids.append(hh_idx)
                hh_idx += 1
                i += 2
            else:
                if married_hh_ids:
                    hh_local[m_perm[i]] = married_hh_ids[-1]
                else:
                    hh_local[m_perm[i]] = hh_idx
                    married_hh_ids.append(hh_idx)
                    hh_idx += 1
                i += 1

    # Assign unmarried/divorced/widowed adults into 1-person (~55%) or 2-3 person households
    other_hh_ids: list[int] = []
    if len(other_adults) > 0:
        o_perm = rng.permutation(other_adults)
        i = 0
        while i < len(o_perm):
            r = rng.random()
            if r < 0.55 or i == len(o_perm) - 1:
                hh_local[o_perm[i]] = hh_idx
                other_hh_ids.append(hh_idx)
                hh_idx += 1
                i += 1
            elif r < 0.85 or i + 2 >= len(o_perm):
                hh_local[o_perm[i]] = hh_idx
                hh_local[o_perm[i + 1]] = hh_idx
                other_hh_ids.append(hh_idx)
                hh_idx += 1
                i += 2
            else:
                hh_local[o_perm[i]] = hh_idx
                hh_local[o_perm[i + 1]] = hh_idx
                hh_local[o_perm[i + 2]] = hh_idx
                other_hh_ids.append(hh_idx)
                hh_idx += 1
                i += 3

    # Attach every minor to a family household so hh_size >= 2
    if len(minors) > 0:
        if married_hh_ids:
            pool = np.array(married_hh_ids, dtype=np.int32)
            hh_local[minors] = rng.choice(pool, size=len(minors))
        elif other_hh_ids:
            pool = np.array(other_hh_ids, dtype=np.int32)
            hh_local[minors] = rng.choice(pool, size=len(minors))
        else:
            # All rows are minors (only possible in tiny synthetic slices with n >= 2)
            for idx_m, m_i in enumerate(minors):
                hh_local[m_i] = idx_m // 2
            hh_idx = (len(minors) + 1) // 2
            if len(minors) % 2 == 1 and hh_idx > 1:
                hh_local[minors[-1]] = hh_idx - 2
                hh_idx -= 1

    # Sanity check: ensure no minor is alone if n >= 2
    counts = np.bincount(hh_local, minlength=max(1, hh_idx))
    solo_minors = np.flatnonzero((age < 19) & (counts[hh_local] < 2))
    if len(solo_minors) > 0 and len(adults) > 0:
        target_hh = int(hh_local[adults[0]])
        for sm in solo_minors:
            hh_local[sm] = target_hh
        counts = np.bincount(hh_local, minlength=max(1, hh_idx))

    # Compact household IDs to 0..n_hh-1
    uniq_hh, inv = np.unique(hh_local, return_inverse=True)
    hh_local = inv.astype(np.int32)
    n_hh = len(uniq_hh)
    hh_counts = np.bincount(hh_local, minlength=n_hh)
    hh_size = np.clip(hh_counts[hh_local], 1, 255).astype(np.uint8)
    return hh_local, hh_size, n_hh


def generate_smoke_core_dataset(out_dir: Path, smoke_n: int, seed: int = 20261403) -> dict[str, Any]:
    """Generate 5 core KO-Personas Parquet modules matching exact 67-col schema.

    Intentionally injects core v1.1 edge cases so tests verify the extension
    pipeline scrubs them cleanly WITHOUT modifying any of the 5 core files:
    - surname_id == 40 ("기타")
    - raw blocked surname+given combinations (e.g. 김+정훈, 윤+상현, 이+은주)
    - raw minor debt_to_income > 0 in economy_finance.parquet
    - raw minor hobby_mask bits {3, 24, 25, 31} in psyche_behavior.parquet
    """
    import pyarrow as pa  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    if smoke_n < 17:
        raise ValueError(f"--smoke-n must be >= 17 so all 17 sidos are covered (got {smoke_n})")

    out_dir.mkdir(parents=True, exist_ok=True)
    prov_counts = hamilton_apportion(SMOKE_SIDO_WEIGHTS, smoke_n, min_quota=1)

    core_schemas = {
        "core_demographics.parquet": pa.schema([
            ("agent_id", pa.uint32()), ("sido_id", pa.uint8()), ("sigungu_id", pa.uint16()),
            ("sex", pa.uint8()), ("age", pa.uint8()), ("birth_year", pa.uint16()),
            ("marital_id", pa.uint8()), ("edu_id", pa.uint8()), ("lfp_status", pa.uint8()),
            ("ksco7_id", pa.uint8()), ("ksic_id", pa.uint8()),
            ("surname_id", pa.uint8()), ("given_name_id", pa.uint16()),
        ]),
        "spatial_kinship_od.parquet": pa.schema([
            ("agent_id", pa.uint32()), ("household_id", pa.int32()), ("hh_role", pa.uint8()),
            ("hh_size", pa.uint8()), ("spouse_id", pa.int32()), ("mother_id", pa.int32()),
            ("father_id", pa.int32()), ("home_building_id", pa.int32()), ("home_lon", pa.float32()),
            ("home_lat", pa.float32()), ("work_sido_id", pa.int8()), ("work_sigungu_id", pa.int16()),
            ("work_building_id", pa.int32()), ("work_lon", pa.float32()), ("work_lat", pa.float32()),
            ("school_idx", pa.int16()), ("commute_km", pa.float32()), ("commute_mode", pa.uint8()),
        ]),
        "economy_finance.parquet": pa.schema([
            ("agent_id", pa.uint32()), ("annual_wage_krw_k", pa.uint32()),
            ("hh_disposable_krw_k", pa.uint32()), ("income_decile", pa.uint8()),
            ("housing_tenure", pa.uint8()), ("monthly_spend_krw_k", pa.uint16()),
            ("mpc", pa.float32()), ("debt_to_income", pa.float32()), ("wfh_eligible", pa.uint8()),
        ]),
        "psyche_behavior.parquet": pa.schema([
            ("agent_id", pa.uint32()), ("b5_O", pa.float32()), ("b5_C", pa.float32()),
            ("b5_E", pa.float32()), ("b5_A", pa.float32()), ("b5_N", pa.float32()),
            ("life_satisfaction", pa.float32()), ("loneliness_prob", pa.float32()),
            ("stress_prob", pa.float32()), ("social_trust", pa.float32()),
            ("risk_aversion", pa.float32()), ("time_discount", pa.float32()),
            ("prosociality", pa.float32()), ("weather_shelter_elast", pa.float32()),
            ("price_elasticity", pa.float32()), ("speech_register_base", pa.uint8()),
            ("lifestyle_archetype", pa.uint8()), ("hobby_mask", pa.uint32()),
        ]),
        "health_policy_civic.parquet": pa.schema([
            ("agent_id", pa.uint32()), ("chronic_risk_idx", pa.float32()),
            ("mobility_impairment", pa.uint8()), ("social_ties_cnt", pa.uint8()),
            ("digital_literacy", pa.float32()), ("civic_tax_pref", pa.int8()),
            ("civic_welfare_pref", pa.int8()), ("civic_transit_pref", pa.int8()),
            ("civic_housing_pref", pa.int8()),
        ]),
    }

    writers = {
        fname: pq.ParquetWriter(out_dir / fname, sch, compression="zstd", compression_level=3)
        for fname, sch in core_schemas.items()
    }

    agent_offset = 0
    hh_offset = 0
    total_adults = 0

    try:
        for pi in range(17):
            n = int(prov_counts[pi])
            rng = np.random.default_rng(seed + 1009 * pi + 17)
            aid = np.arange(agent_offset, agent_offset + n, dtype=np.uint32)
            sido_id = np.full(n, pi, dtype=np.uint8)
            dpool = np.array(SMOKE_SIDO_TO_DISTS[pi], dtype=np.uint16)
            sex = rng.integers(0, 2, size=n, dtype=np.uint8)

            # Cover full 0..95 age distribution including preschool, K-12, adults, seniors
            age_u = rng.random(n)
            age = np.where(
                age_u < 0.05, rng.integers(0, 7, size=n),
                np.where(
                    age_u < 0.11, rng.integers(7, 13, size=n),
                    np.where(
                        age_u < 0.15, rng.integers(13, 16, size=n),
                        np.where(
                            age_u < 0.19, rng.integers(16, 19, size=n),
                            np.where(
                                age_u < 0.34, rng.integers(19, 30, size=n),
                                np.where(
                                    age_u < 0.68, rng.integers(30, 60, size=n),
                                    rng.integers(60, 96, size=n),
                                ),
                            ),
                        ),
                    ),
                ),
            ).astype(np.uint8)
            birth_year = (2025 - age.astype(np.int32)).astype(np.uint16)

            marital_id = np.where(
                age < 23, 0,
                np.where(
                    age < 35, (rng.random(n) < 0.32).astype(np.uint8),
                    np.where(
                        age < 65, np.where(rng.random(n) < 0.72, 1, np.where(rng.random(n) < 0.5, 0, 2)),
                        np.where(rng.random(n) < 0.58, 1, 2),
                    ),
                ),
            ).astype(np.uint8)

            edu_id = np.where(
                age <= 6, 0,
                np.where(
                    age <= 12, 1,
                    np.where(
                        age <= 15, 2,
                        np.where(
                            age <= 18, 3,
                            np.where(
                                age < 65, rng.choice([3, 4, 5, 5, 6], size=n),
                                rng.choice([1, 2, 3, 4, 5], size=n),
                            ),
                        ),
                    ),
                ),
            ).astype(np.uint8)

            lfp_u = rng.random(n)
            lfp_status = np.where(
                age < 19, 0,
                np.where(
                    age <= 24, np.where(lfp_u < 0.42, 0, np.where(lfp_u < 0.78, 1, 2)),
                    np.where(
                        age < 65, np.where(lfp_u < 0.74, 1, np.where(lfp_u < 0.80, 2, 3)),
                        np.where(lfp_u < 0.30, 1, 3),
                    ),
                ),
            ).astype(np.uint8)

            # Intentionally inject core v1.1 edge cases in Seoul (pi == 0)
            surname_id = np.where(rng.random(n) < 0.11, 40, rng.integers(0, 40, size=n)).astype(np.uint8)
            b_idx = np.where(
                birth_year < 1950, 0,
                np.where(birth_year < 1970, 2, np.where(birth_year < 1990, 4, np.where(birth_year < 2008, 6, 8))),
            ) + sex.astype(np.int32)
            given_name_id = (b_idx * 15 + rng.integers(0, 15, size=n)).astype(np.uint16)

            if pi == 0 and n >= 12:
                surname_id[0] = 40
                age[1], birth_year[1], sex[1], surname_id[1], given_name_id[1] = 45, 1980, 0, 0, 60
                age[2], birth_year[2], sex[2], surname_id[2], given_name_id[2] = 44, 1981, 0, 2, 60
                age[3], birth_year[3], sex[3], surname_id[3], given_name_id[3] = 46, 1979, 0, 7, 71
                age[4], birth_year[4], sex[4], surname_id[4], given_name_id[4] = 43, 1982, 1, 1, 83
                age[5], birth_year[5], sex[5], surname_id[5], given_name_id[5] = 42, 1983, 0, 0, 73
                # Ensure adults 1..5 have adult marital/edu/lfp
                for idx_e in range(1, 6):
                    edu_id[idx_e] = max(int(edu_id[idx_e]), 4)
                    if lfp_status[idx_e] == 0:
                        lfp_status[idx_e] = 1

            total_adults += int(np.sum(age >= 19))

            emp_mask = lfp_status == 1
            ksco7_id = np.zeros(n, dtype=np.uint8)
            ksic_id = np.full(n, 255, dtype=np.uint8)
            n_emp = int(emp_mask.sum())
            if n_emp > 0:
                ksco_choices = np.array([1, 2, 3, 4, 5, 6, 7, 8, 9], dtype=np.uint8)
                ksco_p = np.array([0.04, 0.22, 0.19, 0.12, 0.11, 0.04 if pi != 0 else 0.0, 0.09, 0.09, 0.10], dtype=np.float64)
                ksco_p /= ksco_p.sum()
                ksco7_id[emp_mask] = rng.choice(ksco_choices, size=n_emp, p=ksco_p)
                ksic_id[emp_mask] = rng.integers(0, 16, size=n_emp, dtype=np.uint8)
                ksic_id[ksco7_id == 6] = 0

            # Build realistic household-consistent spatial & financial attributes
            hh_local, hh_size, n_hh = _assign_smoke_households(age, marital_id, rng)
            household_id = (hh_offset + hh_local).astype(np.int32)
            hh_offset += n_hh

            hh_sgg = rng.choice(dpool, size=n_hh).astype(np.uint16)
            sigungu_id = hh_sgg[hh_local]
            hh_bldg = rng.integers(1, 50_000, size=n_hh, dtype=np.int32)
            home_bldg = hh_bldg[hh_local]
            hh_lon = (126.9 + 0.08 * pi + rng.normal(0.0, 0.05, size=n_hh)).astype(np.float32)
            hh_lat = (37.5 - 0.15 * (pi % 8) + rng.normal(0.0, 0.04, size=n_hh)).astype(np.float32)
            home_lon = hh_lon[hh_local]
            home_lat = hh_lat[hh_local]

            hh_role = np.where(age < 19, 3, np.where(hh_size == 1, 0, 1)).astype(np.uint8)
            neg1 = np.full(n, -1, dtype=np.int32)
            work_sido = np.where(emp_mask, np.int8(pi), np.int8(-1)).astype(np.int8)
            work_sgg = np.where(emp_mask, sigungu_id.astype(np.int16), np.int16(-1)).astype(np.int16)
            work_bldg = np.where(emp_mask, rng.integers(1, 50_000, size=n, dtype=np.int32), np.int32(-1)).astype(np.int32)
            work_lon = np.where(emp_mask, home_lon + rng.normal(0.0, 0.03, size=n), np.nan).astype(np.float32)
            work_lat = np.where(emp_mask, home_lat + rng.normal(0.0, 0.03, size=n), np.nan).astype(np.float32)
            school_idx = np.where((age >= 7) & (age <= 18), rng.integers(0, 400, size=n, dtype=np.int16), np.int16(-1)).astype(np.int16)
            commute_km = np.where(emp_mask, np.round(rng.uniform(0.5, 38.0, size=n), 2), 0.0).astype(np.float32)
            commute_mode = np.where(
                ~emp_mask, 0,
                np.where(commute_km < 1.2, 1, np.where(commute_km > 32.0, 4, rng.choice([2, 2, 3], size=n))),
            ).astype(np.uint8)

            # Economy & Finance (household-consistent decile, disposable income & tenure; raw unguarded minor DTI)
            annual_wage_k = np.where(emp_mask, (rng.integers(180, 1400, size=n) * 100), 0).astype(np.uint32)
            hh_disp_hh = (rng.integers(160, 1600, size=n_hh) * 100).astype(np.uint32)
            hh_disp_k = hh_disp_hh[hh_local]
            hh_decile = rng.integers(1, 11, size=n_hh, dtype=np.uint8)
            income_decile = hh_decile[hh_local]
            hh_tenure = rng.choice([0, 0, 1, 2, 3], size=n_hh).astype(np.uint8)
            housing_tenure = hh_tenure[hh_local]
            mpc = np.round(rng.uniform(0.35, 0.85, size=n), 2).astype(np.float32)
            monthly_spend_k = np.clip((hh_disp_k / 12.0 * mpc / np.maximum(hh_size, 1)), 200, 15000).astype(np.uint16)
            debt_to_income = np.round(rng.uniform(0.2, 3.8, size=n), 2).astype(np.float32)  # raw unguarded!
            wfh_eligible = np.where(emp_mask & ((ksic_id == 6) | (ksic_id == 9)), (rng.random(n) < 0.45), False).astype(np.uint8)

            # Psyche & Behavior (intentionally inject forbidden minor hobby bits {3, 24, 25, 31}!)
            b5_O = np.round(rng.normal(0.0, 1.0, size=n), 2).astype(np.float32)
            b5_C = np.round(rng.normal(0.0, 1.0, size=n), 2).astype(np.float32)
            b5_E = np.round(rng.normal(0.0, 1.0, size=n), 2).astype(np.float32)
            b5_A = np.round(rng.normal(0.0, 1.0, size=n), 2).astype(np.float32)
            b5_N = np.round(rng.normal(0.0, 1.0, size=n), 2).astype(np.float32)
            life_sat = np.round(np.clip(6.4 + rng.normal(0.0, 1.2, size=n), 0.0, 10.0), 1).astype(np.float32)
            loneliness = np.round(np.clip(rng.beta(2.0, 7.0, size=n), 0.02, 0.95), 2).astype(np.float32)
            stress = np.round(np.clip(rng.beta(2.5, 5.5, size=n), 0.03, 0.95), 2).astype(np.float32)
            trust = np.round(np.clip(5.4 + rng.normal(0.0, 1.1, size=n), 0.0, 10.0), 1).astype(np.float32)
            risk_av = np.round(np.clip(rng.uniform(0.15, 0.90, size=n), 0.05, 0.98), 2).astype(np.float32)
            time_disc = np.round(np.clip(rng.uniform(0.85, 0.99, size=n), 0.80, 0.995), 3).astype(np.float32)
            prosoc = np.round(np.clip(rng.uniform(0.15, 0.90, size=n), 0.05, 0.98), 2).astype(np.float32)
            w_elast = np.round(rng.uniform(0.20, 0.85, size=n), 2).astype(np.float32)
            p_elast = np.round(rng.uniform(-1.50, -0.25, size=n), 2).astype(np.float32)
            speech_reg = np.where(age < 13, 0, np.where(age >= 55, 2, 1)).astype(np.uint8)
            archetype = rng.integers(0, 48, size=n, dtype=np.uint8)
            hobby_mask = (
                (np.uint32(1) << rng.integers(0, 11, size=n, dtype=np.uint32))
                | (np.uint32(1) << rng.integers(11, 22, size=n, dtype=np.uint32))
                | (np.uint32(1) << rng.integers(22, 32, size=n, dtype=np.uint32))
            )
            minor_idx = np.flatnonzero(age < 19)
            if len(minor_idx) > 0:
                hobby_mask[minor_idx[: min(5, len(minor_idx))]] = (
                    np.uint32(1 << 3) | np.uint32(1 << 24) | np.uint32(1 << 31)
                )

            # Health & Civic
            chronic = np.round(np.clip(0.02 + 0.008 * age + rng.uniform(0, 0.08, size=n), 0.002, 0.995), 3).astype(np.float32)
            mob_imp = (rng.random(n) < np.where(age >= 75, 0.18, 0.01)).astype(np.uint8)
            ties_cnt = rng.integers(0, 16, size=n, dtype=np.uint8)
            dig_lit = np.round(np.clip(1.0 / (1.0 + np.exp((age.astype(np.float32) - 62.0) / 10.5)), 0.05, 0.98), 2).astype(np.float32)
            c_tax = rng.integers(-80, 81, size=n, dtype=np.int8)
            c_wel = rng.integers(-80, 81, size=n, dtype=np.int8)
            c_trn = rng.integers(-80, 81, size=n, dtype=np.int8)
            c_hsg = rng.integers(-80, 81, size=n, dtype=np.int8)

            writers["core_demographics.parquet"].write_table(pa.table({
                "agent_id": aid, "sido_id": sido_id, "sigungu_id": sigungu_id,
                "sex": sex, "age": age, "birth_year": birth_year,
                "marital_id": marital_id, "edu_id": edu_id, "lfp_status": lfp_status,
                "ksco7_id": ksco7_id, "ksic_id": ksic_id,
                "surname_id": surname_id, "given_name_id": given_name_id,
            }, schema=core_schemas["core_demographics.parquet"]))

            writers["spatial_kinship_od.parquet"].write_table(pa.table({
                "agent_id": aid, "household_id": household_id, "hh_role": hh_role, "hh_size": hh_size,
                "spouse_id": neg1, "mother_id": neg1, "father_id": neg1,
                "home_building_id": home_bldg, "home_lon": home_lon, "home_lat": home_lat,
                "work_sido_id": work_sido, "work_sigungu_id": work_sgg,
                "work_building_id": work_bldg, "work_lon": work_lon, "work_lat": work_lat,
                "school_idx": school_idx, "commute_km": commute_km, "commute_mode": commute_mode,
            }, schema=core_schemas["spatial_kinship_od.parquet"]))

            writers["economy_finance.parquet"].write_table(pa.table({
                "agent_id": aid, "annual_wage_krw_k": annual_wage_k,
                "hh_disposable_krw_k": hh_disp_k, "income_decile": income_decile,
                "housing_tenure": housing_tenure, "monthly_spend_krw_k": monthly_spend_k,
                "mpc": mpc, "debt_to_income": debt_to_income, "wfh_eligible": wfh_eligible,
            }, schema=core_schemas["economy_finance.parquet"]))

            writers["psyche_behavior.parquet"].write_table(pa.table({
                "agent_id": aid, "b5_O": b5_O, "b5_C": b5_C, "b5_E": b5_E, "b5_A": b5_A, "b5_N": b5_N,
                "life_satisfaction": life_sat, "loneliness_prob": loneliness, "stress_prob": stress,
                "social_trust": trust, "risk_aversion": risk_av, "time_discount": time_disc,
                "prosociality": prosoc, "weather_shelter_elast": w_elast, "price_elasticity": p_elast,
                "speech_register_base": speech_reg, "lifestyle_archetype": archetype, "hobby_mask": hobby_mask,
            }, schema=core_schemas["psyche_behavior.parquet"]))

            writers["health_policy_civic.parquet"].write_table(pa.table({
                "agent_id": aid, "chronic_risk_idx": chronic, "mobility_impairment": mob_imp,
                "social_ties_cnt": ties_cnt, "digital_literacy": dig_lit,
                "civic_tax_pref": c_tax, "civic_welfare_pref": c_wel,
                "civic_transit_pref": c_trn, "civic_housing_pref": c_hsg,
            }, schema=core_schemas["health_policy_civic.parquet"]))

            agent_offset += n
    finally:
        for w in writers.values():
            w.close()

    dictionaries = {
        "schema": "ko-personas-smoke/v1",
        "synthetic": True,
        "estimated": True,
        "total_agents": int(smoke_n),
        "adults_19plus": int(total_adults),
        "minors_0_18": int(smoke_n - total_adults),
        "provinces": list(PROVS),
        "districts": list(SMOKE_DISTRICTS),
        "sex": ["남자", "여자"],
        "marital": list(MARITAL_NAMES),
        "education": list(EDU_NAMES),
        "lfp_status": list(LFP_NAMES),
        "ksco7": list(KSCO_NAMES),
        "ksic16": list(KSIC_CODES),
        "ksic16_kr": list(KSIC_KR),
        "housing_tenure": list(HOUSING_TENURES),
        "commute_mode": list(COMMUTE_MODES),
        "surnames": list(SURNAMES_TOP40) + ["기타"],
        "given_names": list(GIVEN_NAMES_FLAT),
        "hobby_tags_32bit": list(HOBBY_TAGS),
    }
    (out_dir / "dictionaries.json").write_text(
        json.dumps(dictionaries, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    core_hashes: dict[str, str] = {}
    lines = []
    for fname in sorted(core_schemas.keys()):
        digest = sha256_file(out_dir / fname)
        core_hashes[fname] = digest
        lines.append(f"{digest}  {fname}\n")
    (out_dir / "SHA256SUMS").write_text("".join(lines), encoding="utf-8")
    return {"total_agents": int(smoke_n), "core_hashes": core_hashes}


# ---------------------------------------------------------------------------
# Synchronized Positional Core Validation & Bounded Streaming Reader
# ---------------------------------------------------------------------------

def _validate_core_modules_stream(data_dir: Path) -> tuple[int, np.ndarray, np.ndarray]:
    """Upfront stream-validate all 5 core modules fail-closed.

    Enforces:
    - All 5 core files exist as regular files.
    - Identical row count total_agents > 0 across all 5 files.
    - Strict Arrow uint32 agent_id with 0 nulls and exact positional 0..N-1 order.
    - Strict 0 <= sido_id <= 16 (0 nulls) in core_demographics.parquet.
    Returns (total_agents, prov_counts[17], prov_band_counts[17, 7]).
    """
    import pyarrow as pa  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    for cf in CORE_FILES:
        p = data_dir / cf
        if not p.is_file():
            raise FileNotFoundError(f"missing core module: {p}")

    total_agents: int | None = None
    prov_counts = np.zeros(17, dtype=np.int64)
    prov_band_counts = np.zeros((17, 7), dtype=np.int64)

    for cf in CORE_FILES:
        p = data_dir / cf
        with pq.ParquetFile(p) as pf:
            nrows = int(pf.metadata.num_rows)
            if total_agents is None:
                if nrows <= 0:
                    raise ValueError(f"{cf} has {nrows} rows")
                total_agents = nrows
            elif nrows != total_agents:
                raise ValueError(f"{cf}: row count mismatch ({nrows} != {total_agents})")

            if "agent_id" not in pf.schema_arrow.names:
                raise ValueError(f"{cf}: missing agent_id column")
            aid_type = pf.schema_arrow.field("agent_id").type
            if not pa.types.is_uint32(aid_type):
                raise ValueError(f"{cf}: agent_id must be uint32 (got {aid_type})")

            read_cols = ["agent_id"]
            if cf == "core_demographics.parquet":
                for col in ("sido_id", "age"):
                    if col not in pf.schema_arrow.names:
                        raise ValueError(f"{cf}: missing {col} column")
                sido_type = pf.schema_arrow.field("sido_id").type
                if not pa.types.is_integer(sido_type):
                    raise ValueError(f"{cf}: sido_id must be integer (got {sido_type})")
                age_type = pf.schema_arrow.field("age").type
                if not pa.types.is_integer(age_type):
                    raise ValueError(f"{cf}: age must be integer (got {age_type})")
                read_cols.extend(["sido_id", "age"])

            offset = 0
            for batch in pf.iter_batches(columns=read_cols, batch_size=CHUNK_ROWS):
                aid_col = batch.column(0)
                if aid_col.null_count != 0:
                    raise ValueError(f"{cf}: NULL agent_id at offset {offset}")
                ids = aid_col.to_numpy(zero_copy_only=False)
                n_b = len(ids)
                exp = np.arange(offset, offset + n_b, dtype=np.uint32)
                if ids.dtype != np.uint32 or not np.array_equal(ids, exp):
                    raise ValueError(f"{cf}: agent_id positional mismatch at row {offset}")

                if cf == "core_demographics.parquet":
                    sido_col = batch.column(1)
                    age_col = batch.column(2)
                    if sido_col.null_count != 0:
                        raise ValueError(f"{cf}: NULL sido_id at offset {offset}")
                    if age_col.null_count != 0:
                        raise ValueError(f"{cf}: NULL age at offset {offset}")
                    sids = sido_col.to_numpy(zero_copy_only=False).astype(np.int64, copy=False)
                    if np.any((sids < 0) | (sids > 16)):
                        bad_val = int(sids[(sids < 0) | (sids > 16)][0])
                        raise ValueError(f"{cf}: out-of-range sido_id={bad_val} (must be 0..16)")
                    ages = age_col.to_numpy(zero_copy_only=False).astype(np.int64, copy=False)
                    bands = _age_band7(ages)
                    prov_counts += np.bincount(sids, minlength=17)
                    flat_cell = sids * 7 + bands
                    prov_band_counts += np.bincount(flat_cell, minlength=17 * 7).reshape(17, 7)

                offset += n_b

            if offset != total_agents:
                raise ValueError(f"{cf}: truncated batch read ({offset} != {total_agents})")

    assert total_agents is not None
    return total_agents, prov_counts, prov_band_counts


class _BufferedCoreStream:
    """Slice a PyArrow ParquetFile into exact bounded chunk tables."""

    def __init__(self, pf: Any, columns: list[str], read_batch: int) -> None:
        self._it = pf.iter_batches(batch_size=read_batch, columns=columns)
        self._buf: Any = None

    def take(self, n: int) -> Any:
        import pyarrow as pa  # type: ignore

        chunks: list[Any] = []
        have = 0
        if self._buf is not None:
            chunks.append(self._buf)
            have = self._buf.num_rows
            self._buf = None
        while have < n:
            try:
                batch = next(self._it)
            except StopIteration:
                break
            tbl = pa.Table.from_batches([batch])
            chunks.append(tbl)
            have += tbl.num_rows
        if not chunks:
            return None
        combined = pa.concat_tables(chunks) if len(chunks) > 1 else chunks[0]
        if combined.num_rows > n:
            out = combined.slice(0, n)
            self._buf = combined.slice(n)
            return out
        return combined


# ---------------------------------------------------------------------------
# Vectorized Extension Computations (Zero-Copy Over 5 Core Modules)
# ---------------------------------------------------------------------------

def _compute_life_stage(
    age: np.ndarray,
    lfp: np.ndarray,
    marital: np.ndarray,
    hh_size: np.ndarray,
    edu: np.ndarray,
) -> np.ndarray:
    """Compute coherent life_stage_id (0..11). retired_senior (10) strictly requires age >= 60."""
    # Default for non-working adults: 10 (retired_senior) if age >= 60 else 11 (adult_break)
    stage = np.where(age >= 60, 10, 11).astype(np.uint8)
    stage = np.where((marital == 1) & (hh_size >= 2) & (age < 65) & (lfp == 3), 9, stage)
    stage = np.where(lfp == 2, 8, stage)
    stage = np.where((lfp == 0) | ((lfp == 3) & (age <= 25) & (edu >= 3)), 4, stage)
    stage = np.where((lfp == 1) & (age >= 55), 7, stage)
    stage = np.where((lfp == 1) & (age >= 35) & (age < 55), 6, stage)
    stage = np.where((lfp == 1) & (age < 35), 5, stage)
    stage = np.where((age >= 16) & (age <= 18), 3, stage)
    stage = np.where((age >= 13) & (age <= 15), 2, stage)
    stage = np.where((age >= 7) & (age <= 12), 1, stage)
    stage = np.where(age <= 6, 0, stage)
    return stage.astype(np.uint8)


def _compute_clean_hobbies(
    aid: np.ndarray,
    raw_mask: np.ndarray,
    age: np.ndarray,
    decile: np.ndarray,
    lfp: np.ndarray,
    marital: np.ndarray,
    hh_size: np.ndarray,
    seed: int,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    n = len(age)
    forbid = np.zeros(n, dtype=np.uint32)
    # bit 3: 골프
    forbid |= np.where((age < 28) | (decile <= 2) | ((lfp != 1) & (age < 50)), np.uint32(1 << 3), np.uint32(0))
    # bit 31: 육아커뮤니티
    forbid |= np.where((age < 25) | (age > 52) | (marital == 0) | (hh_size < 3), np.uint32(1 << 31), np.uint32(0))
    # bit 25: 부동산관심
    forbid |= np.where((age < 25) | ((decile <= 2) & (age < 30)), np.uint32(1 << 25), np.uint32(0))
    # bit 24: 주식투자
    forbid |= np.where((age < 21) | ((lfp == 0) & (decile <= 2)) | ((age >= 75) & (decile <= 2)), np.uint32(1 << 24), np.uint32(0))
    # bits 15, 16: 웹툰, 게임 (age >= 70)
    forbid |= np.where(age >= 70, np.uint32((1 << 15) | (1 << 16)), np.uint32(0))
    # Minors < 19: strictly forbid adult finance/golf/parenting
    forbid |= np.where(age < 19, np.uint32((1 << 3) | (1 << 24) | (1 << 25) | (1 << 31)), np.uint32(0))
    # Young kids < 10: forbid adult cert/club/volunteer/language
    forbid |= np.where(age < 10, np.uint32((1 << 26) | (1 << 27) | (1 << 28) | (1 << 30)), np.uint32(0))
    # Preschoolers age <= 6: restrict strictly to PRESCHOOL_ALLOW_MASK
    forbid |= np.where(age <= 6, ~PRESCHOOL_ALLOW_MASK, np.uint32(0))

    clean = raw_mask.astype(np.uint32) & (~forbid)

    pool_pre = PRESCHOOL_SAFE_HOBBY_BITS
    pool_kid = np.array([6, 7, 10, 11, 12, 13, 17, 18, 19, 20, 21, 23], dtype=np.uint32)
    pool_teen = np.array([1, 4, 6, 7, 12, 13, 15, 16, 17, 19, 20, 23], dtype=np.uint32)
    pool_adult = np.array([0, 1, 2, 5, 6, 7, 8, 9, 10, 12, 13, 14, 17, 18, 19, 20, 21, 23], dtype=np.uint32)
    pool_senior = np.array([0, 7, 8, 9, 10, 12, 13, 14, 17, 20, 22, 28, 29, 30], dtype=np.uint32)

    # Top up any row with < 2 active bits using deterministic per-agent hashing
    for pass_i in range(4):
        cnt = _popcount32(clean)
        need = cnt < 2
        if not np.any(need):
            break
        idx = np.flatnonzero(need)
        a_sub = age[idx]
        h_sub = _hash_u32(aid[idx], seed ^ (0x51A00001 + pass_i * 0x10003))
        picked = np.empty(len(idx), dtype=np.uint32)
        m_pre = a_sub <= 6
        m_kid = (a_sub > 6) & (a_sub < 10)
        m_teen = (a_sub >= 10) & (a_sub < 19)
        m_sen = a_sub >= 70
        m_ad = ~(m_pre | m_kid | m_teen | m_sen)
        if np.any(m_pre):
            picked[m_pre] = pool_pre[h_sub[m_pre] % np.uint32(len(pool_pre))]
        if np.any(m_kid):
            picked[m_kid] = pool_kid[h_sub[m_kid] % np.uint32(len(pool_kid))]
        if np.any(m_teen):
            picked[m_teen] = pool_teen[h_sub[m_teen] % np.uint32(len(pool_teen))]
        if np.any(m_sen):
            picked[m_sen] = pool_senior[h_sub[m_sen] % np.uint32(len(pool_senior))]
        if np.any(m_ad):
            picked[m_ad] = pool_adult[h_sub[m_ad] % np.uint32(len(pool_adult))]
        clean[idx] |= (np.uint32(1) << picked)

    # Deterministic fallback if hashes collided on the same bit (12=독서, 17=음악감상 are universally safe)
    still = np.flatnonzero(_popcount32(clean) < 2)
    if len(still) > 0:
        for i in still:
            clean[i] |= np.uint32(1 << 12)
            if _popcount32(clean[i:i + 1])[0] < 2:
                clean[i] |= np.uint32(1 << 17)

    # Trim if > 3 bits set (keeps lowest 3 bits)
    over = np.flatnonzero(_popcount32(clean) > 3)
    for i in over:
        m = int(clean[i])
        kept = 0
        found = 0
        for b in range(32):
            if (m >> b) & 1:
                kept |= (1 << b)
                found += 1
                if found == 3:
                    break
        clean[i] = np.uint32(kept)

    # Vectorized extraction of primary and secondary bit indices (distinct since popcount >= 2)
    lsb = clean & ((~clean) + np.uint32(1))
    b0 = np.rint(np.log2(lsb.astype(np.float64))).astype(np.uint8)
    rem = clean ^ lsb
    lsb2 = rem & ((~rem) + np.uint32(1))
    b1 = np.rint(np.log2(lsb2.astype(np.float64))).astype(np.uint8)

    swap = (_hash_u32(aid, seed ^ 0x51A09999) & np.uint32(1)) == np.uint32(1)
    h_prim = np.where(swap, b1, b0).astype(np.uint8)
    h_sec = np.where(swap, b0, b1).astype(np.uint8)
    return clean, h_prim, h_sec


def _compute_skills_and_goals(
    aid: np.ndarray,
    stage: np.ndarray,
    ksco: np.ndarray,
    ksic: np.ndarray,
    tenure: np.ndarray,
    marital: np.ndarray,
    hh_size: np.ndarray,
    age: np.ndarray,
    seed: int,
) -> tuple[np.ndarray, np.ndarray]:
    n = len(stage)
    sk0 = np.full(n, 4, dtype=np.uint32)
    sk1 = np.full(n, 8, dtype=np.uint32)
    h_sk = _hash_u32(aid, seed ^ 0x62B00011)
    h_gl = _hash_u32(aid, seed ^ 0x62B00022)

    ksco_pairs: dict[int, tuple[tuple[int, int], ...]] = {
        1: ((0, 1), (0, 2), (1, 8)),
        2: ((2, 3), (2, 4), (3, 5), (4, 5)),
        3: ((6, 7), (6, 8), (7, 8), (4, 6)),
        4: ((9, 10), (9, 11), (10, 11)),
        5: ((11, 12), (9, 11), (9, 12)),
        6: ((13, 14), (13, 15), (14, 15)),
        7: ((15, 16), (15, 5), (16, 17)),
        8: ((17, 18), (17, 5), (18, 19)),
        9: ((19, 20), (19, 16), (20, 9)),
    }
    emp = (stage >= 5) & (stage <= 7)
    for k_id, pairs in ksco_pairs.items():
        m = emp & (ksco == k_id)
        if np.any(m):
            p_arr = np.array(pairs, dtype=np.uint32)
            pick = h_sk[m] % np.uint32(len(pairs))
            sk0[m] = p_arr[pick, 0]
            sk1[m] = p_arr[pick, 1]
    m_tr = emp & (ksco == 8) & (ksic == 4)
    if np.any(m_tr):
        sk0[m_tr] = 18
        sk1[m_tr] = 19

    # Non-employed & minors by life stage (preschool stage 0 NEVER uses bit 31 동아리 협업 활동!)
    stage_pairs: dict[int, tuple[tuple[int, int], ...]] = {
        0: ((29, 27), (29, 30)),
        1: ((29, 30), (30, 31)),
        2: ((30, 31), (4, 30), (4, 31)),
        3: ((30, 31), (4, 31), (22, 31)),
        4: ((21, 22), (21, 4), (22, 4)),
        8: ((23, 24), (22, 23), (23, 4)),
        9: ((25, 26), (25, 28), (26, 28)),
        10: ((27, 28), (25, 27), (25, 28)),
        11: ((23, 25), (25, 27), (22, 27), (4, 27)),
    }
    for st_id, pairs in stage_pairs.items():
        m = stage == st_id
        if np.any(m):
            p_arr = np.array(pairs, dtype=np.uint32)
            pick = h_sk[m] % np.uint32(len(pairs))
            sk0[m] = p_arr[pick, 0]
            sk1[m] = p_arr[pick, 1]

    skill_mask = (np.uint32(1) << sk0) | (np.uint32(1) << sk1)

    def _pick_from(mask: np.ndarray, choices: list[int], dst: np.ndarray) -> None:
        if np.any(mask):
            arr = np.array(choices, dtype=np.uint8)
            dst[mask] = arr[h_gl[mask] % np.uint32(len(arr))]

    goal = np.zeros(n, dtype=np.uint8)
    goal = np.where(stage == 0, 0, goal)
    goal = np.where(stage == 1, 1, goal)
    goal = np.where(stage == 2, 2, goal)
    goal = np.where(stage == 3, 3, goal)

    _pick_from(stage == 4, [4, 5, 6], goal)
    _pick_from((stage == 8) & (age < 35), [7, 8, 9], goal)
    _pick_from((stage == 8) & (age >= 35), [10, 11, 12], goal)
    can_child = (marital == 1) & (hh_size >= 3)
    _pick_from((stage == 9) & can_child, [13, 14, 15], goal)
    _pick_from((stage == 9) & (~can_child), [13, 14], goal)
    _pick_from(stage == 10, [16, 17, 18], goal)
    _pick_from(stage == 11, [33, 34, 35], goal)
    _pick_from((stage == 5) & (tenure == 0), [20, 22], goal)
    _pick_from((stage == 5) & (tenure != 0), [19, 20, 21, 22], goal)
    _pick_from((stage == 6) & can_child, [23, 24, 25, 26], goal)
    _pick_from((stage == 6) & (~can_child), [23, 25, 26], goal)
    _pick_from((stage == 7) & (age < 65), [27, 28, 29], goal)
    _pick_from((stage == 7) & (age >= 65), [30, 31, 32], goal)

    return skill_mask, goal


def _validate_safe_sum_relpath(raw_rel: str) -> str:
    """Validate a relative path inside SHA256SUMS cleanly without mangling."""
    s = raw_rel.strip()
    if s.startswith("./"):
        s = s[2:]
    if not s or "\x00" in s or "\\" in s or s.startswith("/") or s.startswith("~"):
        raise ValueError(f"unsafe path in SHA256SUMS: {raw_rel!r}")
    parts = s.split("/")
    if any(p in ("", ".", "..") for p in parts):
        raise ValueError(f"path traversal component in SHA256SUMS: {raw_rel!r}")
    return "/".join(parts)


def _update_sha256sums(data_dir: Path, new_entries: dict[str, str]) -> Path:
    """Update SHA256SUMS safely: fail-closed on symlinks, malformed/traversal/duplicate lines, prune missing files."""
    data_dir_resolved = data_dir.resolve()
    sums_path = data_dir / "SHA256SUMS"
    entries: dict[str, str] = {}
    seen_rels: set[str] = set()
    if sums_path.is_symlink():
        raise ValueError(f"SHA256SUMS must not be a symlink: {sums_path}")
    if sums_path.exists():
        if not sums_path.is_file():
            raise ValueError(f"SHA256SUMS is not a regular file: {sums_path}")
        for lineno, raw_line in enumerate(sums_path.read_text(encoding="utf-8").splitlines(), start=1):
            line = raw_line.strip()
            if not line:
                continue
            parts = line.split(None, 1)
            if len(parts) != 2 or not HEX64_RE.match(parts[0]):
                raise ValueError(f"SHA256SUMS line {lineno}: malformed hash entry")
            rel = _validate_safe_sum_relpath(parts[1])
            if rel in seen_rels:
                raise ValueError(f"SHA256SUMS line {lineno}: duplicate entry for {rel}")
            seen_rels.add(rel)
            # Prune stale entries whose files no longer exist on disk,
            # while rejecting symlinks that escape data_dir.
            cand = data_dir / rel
            if cand.exists() or cand.is_symlink():
                try:
                    cand_resolved = cand.resolve()
                    cand_resolved.relative_to(data_dir_resolved)
                except ValueError as exc:
                    raise ValueError(
                        f"SHA256SUMS line {lineno}: path escapes dataset directory: {rel}"
                    ) from exc
                if cand_resolved.is_file():
                    entries[rel] = parts[0].lower()

    for rel, digest in new_entries.items():
        clean_rel = _validate_safe_sum_relpath(rel)
        if not HEX64_RE.match(digest):
            raise ValueError(f"invalid SHA-256 digest for {clean_rel}")
        entries[clean_rel] = digest.lower()

    ordered = "".join(f"{entries[k]}  {k}\n" for k in sorted(entries.keys()))
    sums_path.write_text(ordered, encoding="utf-8")
    return sums_path


def _measure_optional_extensions(data_dir: Path, total_agents: int) -> dict[str, dict[str, Any]]:
    """Auto-detect optional ext_energy_ev.parquet / ext_epidemiology.parquet if present."""
    import pyarrow.parquet as pq  # type: ignore

    found: dict[str, dict[str, Any]] = {}
    for fname in OPTIONAL_DOMAIN_EXTS:
        p = data_dir / fname
        if p.is_file():
            with pq.ParquetFile(p) as pf:
                nrows = int(pf.metadata.num_rows)
            if nrows != total_agents:
                raise ValueError(f"{fname}: row count mismatch ({nrows} != {total_agents})")
            sz = int(p.stat().st_size)
            bpr = sz / total_agents
            proj_bytes = bpr * TARGET_51M_ROWS
            found[fname] = {
                "rows": nrows,
                "bytes": sz,
                "bytes_per_row": round(bpr, 3),
                "sha256": sha256_file(p),
                "projected_51m_bytes": proj_bytes,
                "projected_51m_gib": round(proj_bytes / BYTES_PER_GIB, 3),
                "projected_51m_gb": round(proj_bytes / BYTES_PER_GB, 3),
            }
    return found


_PROSE_WORKER_DISTRICTS: list[str] = []


def _init_prose_worker(districts: list[str]) -> None:
    global _PROSE_WORKER_DISTRICTS
    _PROSE_WORKER_DISTRICTS = districts


def _render_prose_slice_worker(
    cols: tuple[Any, ...],
) -> tuple[list[list[int]], list[list[str]], list[list[str]], list[list[str]]]:
    (
        aid_a, sido_a, sgg_a, sex_a, age_a, by_a, mar_a, edu_a, lfp_a,
        ksco_a, ksic_a, sur_a, giv_a, hhs_a, ckm_a, cmo_a, wag_a, hhd_a,
        ten_a, wfh_a, bO_a, bC_a, bE_a, bA_a, bN_a, lon_a, tru_a, ht_a,
        dsr_a, lam_a, hob_a, goal_a, skl_a, civ_a, ai25_a, sf25_a,
        nseed_a, vsty_a, stg_a, wfr_a, dry_a, cst_a, hp_a, hs_a, lfl_a,
    ) = (arr.tolist() for arr in cols)

    dists = _PROSE_WORKER_DISTRICTS
    n_dist = len(dists)
    per_sido_aids: list[list[int]] = [[] for _ in range(17)]
    per_sido_p: list[list[str]] = [[] for _ in range(17)]
    per_sido_pr: list[list[str]] = [[] for _ in range(17)]
    per_sido_dc: list[list[str]] = [[] for _ in range(17)]

    rd: dict[str, Any] = {}
    for i in range(len(aid_a)):
        sg = sgg_a[i]
        s_i = sido_a[i]
        rd["agent_id"] = aid_a[i]
        rd["sido_id"] = s_i
        rd["sigungu_name"] = dists[sg] if 0 <= sg < n_dist else ""
        rd["sex"] = sex_a[i]
        rd["age"] = age_a[i]
        rd["birth_year"] = by_a[i]
        rd["marital_id"] = mar_a[i]
        rd["edu_id"] = edu_a[i]
        rd["lfp_status"] = lfp_a[i]
        rd["ksco7_id"] = ksco_a[i]
        rd["ksic_id"] = ksic_a[i]
        rd["surname_id"] = sur_a[i]
        rd["given_name_id"] = giv_a[i]
        rd["hh_size"] = hhs_a[i]
        rd["commute_km"] = ckm_a[i]
        rd["commute_mode"] = cmo_a[i]
        rd["annual_wage_krw_k"] = wag_a[i]
        rd["hh_disposable_krw_k"] = hhd_a[i]
        rd["housing_tenure"] = ten_a[i]
        rd["wfh_eligible"] = wfh_a[i]
        rd["b5_O"] = bO_a[i]
        rd["b5_C"] = bC_a[i]
        rd["b5_E"] = bE_a[i]
        rd["b5_A"] = bA_a[i]
        rd["b5_N"] = bN_a[i]
        rd["loneliness_prob"] = lon_a[i]
        rd["social_trust"] = tru_a[i]
        rd["housing_type_id"] = ht_a[i]
        rd["dsr_ratio"] = dsr_a[i]
        rd["loss_aversion_lambda"] = lam_a[i]
        rd["hobby_mask_clean"] = hob_a[i]
        rd["career_goal_id"] = goal_a[i]
        rd["skill_mask"] = skl_a[i]
        rd["civic_role_id"] = civ_a[i]
        rd["digital_ai_2025"] = ai25_a[i]
        rd["shortform_2025"] = sf25_a[i]
        rd["narrative_seed"] = nseed_a[i]
        rd["voice_style_id"] = vsty_a[i]
        rd["life_stage_id"] = stg_a[i]
        rd["work_frame_id"] = wfr_a[i]
        rd["daily_rhythm_id"] = dry_a[i]
        rd["civic_stance_id"] = cst_a[i]
        rd["hobby_primary_id"] = hp_a[i]
        rd["hobby_secondary_id"] = hs_a[i]
        rd["local_flavor_id"] = lfl_a[i]

        rendered = render_persona_prose(rd)
        per_sido_aids[s_i].append(aid_a[i])
        per_sido_p[s_i].append(rendered["persona"])
        per_sido_pr[s_i].append(rendered["professional_persona"])
        per_sido_dc[s_i].append(rendered["daily_civic_persona"])
    return per_sido_aids, per_sido_p, per_sido_pr, per_sido_dc


def build_extensions_for_dir(
    data_dir: Path,
    *,
    seed: int = 20261403,
    showcase_n: int = 100_000,
    materialize_prose: bool = False,
    update_checksums: bool = False,
    workers: int = 1,
) -> dict[str, Any]:
    """Zero-copy bounded-chunk positional extension builder over 5 core KO-Personas modules."""
    import pyarrow as pa  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    t0 = time.perf_counter()
    data_dir = Path(data_dir).resolve()

    # 1. Upfront stream-validate all 5 core modules (rows, uint32 positional agent_id, sido_id 0..16)
    total_agents, prov_counts, prov_band_counts = _validate_core_modules_stream(data_dir)

    districts: list[str] = []
    dict_path = data_dir / "dictionaries.json"
    if dict_path.is_file():
        try:
            d_obj = json.loads(dict_path.read_text(encoding="utf-8"))
            if isinstance(d_obj.get("districts"), list):
                districts = [str(x) for x in d_obj["districts"]]
        except Exception:
            districts = []

    # 2. Exact capped stratified showcase quotas per (sido_id, age_band) cell
    showcase_target = min(max(1, int(showcase_n)), total_agents)
    nonempty_sidos = prov_counts > 0
    min_q = 1 if showcase_target >= int(nonempty_sidos.sum()) else 0
    showcase_sido_quotas = hamilton_apportion(
        prov_counts, showcase_target, min_quota=min_q, capacities=prov_counts
    )
    rem_pop = prov_band_counts.copy()
    rem_quota = np.zeros((17, 7), dtype=np.int64)
    for s_idx in range(17):
        qs = int(showcase_sido_quotas[s_idx])
        if qs > 0:
            rem_quota[s_idx] = hamilton_apportion(
                prov_band_counts[s_idx], qs, min_quota=0, capacities=prov_band_counts[s_idx]
            )

    swm_schema, plan_schema, showcase_schema, prose_shard_schema = _schemas()
    out_swm = data_dir / "ext_behavioral_swm.parquet"
    out_plan = data_dir / "ext_narrative_plan.parquet"
    out_showcase = data_dir / "showcase_prose_ko.parquet"
    prose_dir = data_dir / "ext_prose_ko"
    if materialize_prose:
        prose_dir.mkdir(parents=True, exist_ok=True)

    w_swm = pq.ParquetWriter(out_swm, swm_schema, compression="zstd", compression_level=3)
    w_plan = pq.ParquetWriter(out_plan, plan_schema, compression="zstd", compression_level=3)
    w_showcase = pq.ParquetWriter(out_showcase, showcase_schema, compression="zstd", compression_level=3)
    shard_writers: dict[int, Any] = {}
    shard_row_counts = np.zeros(17, dtype=np.int64)
    if materialize_prose:
        for s_idx in range(17):
            shard_writers[s_idx] = pq.ParquetWriter(
                prose_dir / f"sido_{s_idx:02d}.parquet",
                prose_shard_schema,
                compression="zstd",
                compression_level=3,
            )

    opened_cores: list[Any] = []
    total_showcase_written = 0
    processed_rows = 0
    num_workers = max(1, int(workers))
    prose_pool: ProcessPoolExecutor | None = None
    if materialize_prose and num_workers > 1:
        prose_pool = ProcessPoolExecutor(
            max_workers=num_workers,
            initializer=_init_prose_worker,
            initargs=(districts,),
        )
    else:
        _init_prose_worker(districts)

    try:
        pf_core = pq.ParquetFile(data_dir / "core_demographics.parquet")
        pf_sp = pq.ParquetFile(data_dir / "spatial_kinship_od.parquet")
        pf_ec = pq.ParquetFile(data_dir / "economy_finance.parquet")
        pf_ps = pq.ParquetFile(data_dir / "psyche_behavior.parquet")
        pf_hc = pq.ParquetFile(data_dir / "health_policy_civic.parquet")
        opened_cores.extend([pf_core, pf_sp, pf_ec, pf_ps, pf_hc])

        s_core = _BufferedCoreStream(
            pf_core,
            [
                "agent_id", "sido_id", "sigungu_id", "sex", "age", "birth_year",
                "marital_id", "edu_id", "lfp_status", "ksco7_id", "ksic_id",
                "surname_id", "given_name_id",
            ],
            CHUNK_ROWS,
        )
        s_sp = _BufferedCoreStream(
            pf_sp,
            ["household_id", "hh_size", "commute_km", "commute_mode"],
            CHUNK_ROWS,
        )
        s_ec = _BufferedCoreStream(
            pf_ec,
            [
                "annual_wage_krw_k", "hh_disposable_krw_k", "income_decile",
                "housing_tenure", "debt_to_income", "wfh_eligible",
            ],
            CHUNK_ROWS,
        )
        s_ps = _BufferedCoreStream(
            pf_ps,
            [
                "b5_O", "b5_C", "b5_E", "b5_A", "b5_N",
                "loneliness_prob", "stress_prob", "social_trust",
                "speech_register_base", "hobby_mask",
            ],
            CHUNK_ROWS,
        )
        s_hc = _BufferedCoreStream(
            pf_hc,
            ["digital_literacy"],
            CHUNK_ROWS,
        )

        while True:
            t_c = s_core.take(CHUNK_ROWS)
            if t_c is None or t_c.num_rows == 0:
                break
            n = t_c.num_rows
            t_sp = s_sp.take(n)
            t_ec = s_ec.take(n)
            t_ps = s_ps.take(n)
            t_hc = s_hc.take(n)
            if t_sp is None or t_ec is None or t_ps is None or t_hc is None:
                raise ValueError(f"core module stream ended early at offset {processed_rows}")

            aid = t_c.column("agent_id").to_numpy(zero_copy_only=False).astype(np.uint32, copy=False)
            sido_id = t_c.column("sido_id").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)
            sigungu_id = t_c.column("sigungu_id").to_numpy(zero_copy_only=False).astype(np.uint16, copy=False)
            sex = t_c.column("sex").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)
            age = t_c.column("age").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)
            age_f = age.astype(np.float32)
            birth_year = t_c.column("birth_year").to_numpy(zero_copy_only=False).astype(np.uint16, copy=False)
            marital = t_c.column("marital_id").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)
            edu = t_c.column("edu_id").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)
            lfp = t_c.column("lfp_status").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)
            ksco = t_c.column("ksco7_id").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)
            ksic = t_c.column("ksic_id").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)
            surname_id = t_c.column("surname_id").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)
            given_name_id = t_c.column("given_name_id").to_numpy(zero_copy_only=False).astype(np.uint16, copy=False)

            hh_id = t_sp.column("household_id").to_numpy(zero_copy_only=False).astype(np.int64, copy=False)
            hh_size = np.maximum(t_sp.column("hh_size").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False), 1)
            comm_km = t_sp.column("commute_km").to_numpy(zero_copy_only=False).astype(np.float32, copy=False)
            comm_mode = t_sp.column("commute_mode").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)

            wage_k = t_ec.column("annual_wage_krw_k").to_numpy(zero_copy_only=False).astype(np.uint32, copy=False)
            hh_disp_k = t_ec.column("hh_disposable_krw_k").to_numpy(zero_copy_only=False).astype(np.uint32, copy=False)
            decile = np.clip(t_ec.column("income_decile").to_numpy(zero_copy_only=False).astype(np.int32, copy=False), 1, 10)
            tenure = t_ec.column("housing_tenure").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)
            raw_dti = t_ec.column("debt_to_income").to_numpy(zero_copy_only=False).astype(np.float32, copy=False)
            wfh = t_ec.column("wfh_eligible").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)

            b5_O = t_ps.column("b5_O").to_numpy(zero_copy_only=False).astype(np.float32, copy=False)
            b5_C = t_ps.column("b5_C").to_numpy(zero_copy_only=False).astype(np.float32, copy=False)
            b5_E = t_ps.column("b5_E").to_numpy(zero_copy_only=False).astype(np.float32, copy=False)
            b5_A = t_ps.column("b5_A").to_numpy(zero_copy_only=False).astype(np.float32, copy=False)
            b5_N = t_ps.column("b5_N").to_numpy(zero_copy_only=False).astype(np.float32, copy=False)
            lonely = t_ps.column("loneliness_prob").to_numpy(zero_copy_only=False).astype(np.float32, copy=False)
            stress = t_ps.column("stress_prob").to_numpy(zero_copy_only=False).astype(np.float32, copy=False)
            trust = t_ps.column("social_trust").to_numpy(zero_copy_only=False).astype(np.float32, copy=False)
            speech_reg = t_ps.column("speech_register_base").to_numpy(zero_copy_only=False).astype(np.uint8, copy=False)
            raw_hobby = t_ps.column("hobby_mask").to_numpy(zero_copy_only=False).astype(np.uint32, copy=False)

            dig_lit = t_hc.column("digital_literacy").to_numpy(zero_copy_only=False).astype(np.float32, copy=False)

            del t_c, t_sp, t_ec, t_ps, t_hc

            # --------------------------------------------------------------
            # 1. Age/employment-guarded DSR ratio (3-decimal float32)
            # --------------------------------------------------------------
            is_earner = (age >= 19) & (lfp == 1) & (wage_k > 0)
            ten_factor = np.where(
                tenure == 0, np.float32(0.145),
                np.where(tenure == 1, np.float32(0.125), np.where(tenure == 2, np.float32(0.055), np.float32(0.035))),
            )
            u_buf = _u01_f32(aid, seed ^ 0x10101011)
            dsr_raw = np.clip(raw_dti * ten_factor * (np.float32(0.75) + np.float32(0.50) * u_buf), np.float32(0.0), np.float32(0.65))
            dsr = np.where(is_earner, dsr_raw, np.float32(0.0))
            low_debt_young = (age <= 22) | ((age <= 26) & (decile <= 2))
            dsr = np.where(low_debt_young, np.minimum(dsr, np.float32(0.12)), dsr)
            senior_owner = (age >= 70) & (tenure == 0)
            dsr = np.where(senior_owner, np.minimum(dsr, np.float32(0.18)), dsr)
            dsr = np.round(np.clip(dsr, np.float32(0.0), np.float32(0.65)), 3).astype(np.float32)

            # --------------------------------------------------------------
            # 2. Bounded rationality (2-decimal quantized float32)
            # --------------------------------------------------------------
            sig_O = (np.float32(1.0) / (np.float32(1.0) + np.exp(-np.clip(b5_O, np.float32(-5.0), np.float32(5.0))))).astype(np.float32)
            sig_C = (np.float32(1.0) / (np.float32(1.0) + np.exp(-np.clip(b5_C, np.float32(-5.0), np.float32(5.0))))).astype(np.float32)
            sig_E = (np.float32(1.0) / (np.float32(1.0) + np.exp(-np.clip(b5_E, np.float32(-5.0), np.float32(5.0))))).astype(np.float32)
            sig_A = (np.float32(1.0) / (np.float32(1.0) + np.exp(-np.clip(b5_A, np.float32(-5.0), np.float32(5.0))))).astype(np.float32)
            sig_N = (np.float32(1.0) / (np.float32(1.0) + np.exp(-np.clip(b5_N, np.float32(-5.0), np.float32(5.0))))).astype(np.float32)

            inc_stress = np.where(
                decile <= 2, np.float32(0.28),
                np.where(decile <= 4, np.float32(0.12), np.where(decile >= 9, np.float32(-0.20), np.float32(0.0))),
            )
            u_buf = _u01_f32(aid, seed ^ 0x20202021)
            loss_lambda = np.round(
                np.clip(
                    np.float32(2.12) + np.float32(0.60) * (sig_N - np.float32(0.5))
                    + np.float32(0.42) * dsr + inc_stress + np.float32(0.16) * (stress > np.float32(0.45))
                    + (np.float32(-0.45) + np.float32(0.90) * u_buf),
                    np.float32(1.40),
                    np.float32(3.20),
                ),
                2,
            ).astype(np.float32)

            u_buf = _u01_f32(aid, seed ^ 0x20202022)
            status_quo = np.round(
                np.clip(
                    np.float32(0.46) + np.float32(0.22) * (sig_C - np.float32(0.5))
                    - np.float32(0.14) * (sig_O - np.float32(0.5))
                    + np.float32(0.0042) * (age_f - np.float32(42.0))
                    + (np.float32(-0.14) + np.float32(0.28) * u_buf),
                    np.float32(0.15),
                    np.float32(0.95),
                ),
                2,
            ).astype(np.float32)

            u_buf = _u01_f32(aid, seed ^ 0x20202023)
            decoy_sens = np.round(
                np.clip(
                    np.float32(0.44) + np.float32(0.18) * (np.float32(1.0) - sig_C)
                    + np.float32(0.14) * (sig_E - np.float32(0.5))
                    + np.float32(0.08) * (sig_N - np.float32(0.5))
                    + (np.float32(-0.13) + np.float32(0.26) * u_buf),
                    np.float32(0.10),
                    np.float32(0.85),
                ),
                2,
            ).astype(np.float32)

            u_buf = _u01_f32(aid, seed ^ 0x20202024)
            present_beta = np.round(
                np.clip(
                    np.float32(0.81) - np.float32(0.14) * (np.float32(1.0) - sig_C)
                    - np.float32(0.10) * dsr - np.float32(0.06) * (stress > np.float32(0.45))
                    + np.float32(0.002) * (age_f - np.float32(35.0))
                    + (np.float32(-0.09) + np.float32(0.18) * u_buf),
                    np.float32(0.55),
                    np.float32(0.98),
                ),
                2,
            ).astype(np.float32)

            reg_bonus = np.where(
                speech_reg == 3, np.float32(0.12),
                np.where(speech_reg == 2, np.float32(0.07), np.where(speech_reg == 0, np.float32(-0.06), np.float32(0.02))),
            )
            u_buf = _u01_f32(aid, seed ^ 0x20202025)
            social_desir = np.round(
                np.clip(
                    np.float32(0.32) + np.float32(0.18) * (sig_A - np.float32(0.5))
                    + np.float32(0.06) * ((trust - np.float32(5.0)) / np.float32(5.0))
                    + reg_bonus + (np.float32(-0.08) + np.float32(0.16) * u_buf),
                    np.float32(0.05),
                    np.float32(0.75),
                ),
                2,
            ).astype(np.float32)
            del sig_O, sig_C, sig_E, sig_A, sig_N, inc_stress, reg_bonus

            # --------------------------------------------------------------
            # 3. Household-consistent Housing Type (keyed by household_id!)
            # --------------------------------------------------------------
            is_metro = METRO_SIDO_MASK[sido_id]
            hh_key_u32 = np.where(hh_id >= 0, hh_id.astype(np.uint32), aid)
            u_ht = _u01_f32(hh_key_u32, seed ^ 0x484F5553)
            p_apt = np.clip(
                np.where(is_metro, np.float32(0.54), np.float32(0.42))
                + np.float32(0.025) * (decile.astype(np.float32) - np.float32(5.0)),
                np.float32(0.25),
                np.float32(0.78),
            )
            p_villa = np.where(is_metro, np.float32(0.22), np.float32(0.18))
            p_house = np.where(is_metro, np.float32(0.11), np.float32(0.34))
            p_off = np.where((hh_size == 1) & (tenure != 0), np.float32(0.12), np.float32(0.04))

            can_oneroom = (hh_size == 1) & ((tenure == 1) | (tenure == 2))
            ht = np.where(
                u_ht < p_apt, 0,
                np.where(
                    u_ht < p_apt + p_villa, 1,
                    np.where(
                        u_ht < p_apt + p_villa + p_house, 2,
                        np.where(
                            (~can_oneroom) | (u_ht < p_apt + p_villa + p_house + p_off),
                            3,
                            4,
                        ),
                    ),
                ),
            ).astype(np.uint8)
            ht = np.where((ht == 4) & ((hh_size > 1) | (tenure == 0) | (tenure == 3)), 1, ht).astype(np.uint8)
            del u_ht, p_apt, p_villa, p_house, p_off, can_oneroom, is_metro

            # --------------------------------------------------------------
            # 4. Life stage, cleaned hobbies, skills, goals, PIANO civic roles
            # --------------------------------------------------------------
            stage = _compute_life_stage(age, lfp, marital, hh_size, edu)
            hobby_clean, h_prim, h_sec = _compute_clean_hobbies(
                aid, raw_hobby, age, decile, lfp, marital, hh_size, seed
            )
            skill_mask, career_goal_id = _compute_skills_and_goals(
                aid, stage, ksco, ksic, tenure, marital, hh_size, age, seed
            )

            u_role = _u01_f32(aid, seed ^ 0x30303031)
            civic_role = np.full(n, 5, dtype=np.uint8)
            civic_role = np.where((trust >= np.float32(5.8)) & (lonely < np.float32(0.30)) & (u_role < np.float32(0.48)), 0, civic_role)
            civic_role = np.where((lfp == 1) & ((ksco == 4) | (ksco == 5)) & (u_role < np.float32(0.62)), 1, civic_role)
            civic_role = np.where((lfp == 1) & (comm_km >= np.float32(10.0)) & (u_role >= np.float32(0.42)) & (u_role < np.float32(0.80)), 2, civic_role)
            civic_role = np.where((age >= 16) & (age <= 34) & (u_role < np.float32(0.42)), 3, civic_role)
            civic_role = np.where((age >= 60) & (u_role < np.float32(0.54)), 4, civic_role)
            civic_role = np.where((age < 16) & (u_role < np.float32(0.50)), 0, civic_role)
            civic_role = civic_role.astype(np.uint8)
            del u_role

            # --------------------------------------------------------------
            # 5. KMP 2024/2025 digital adoption (2-decimal float32, 2024 <= 2025)
            # --------------------------------------------------------------
            band6 = np.where(age < 30, 0, np.where(age < 40, 1, np.where(age < 50, 2, np.where(age < 60, 3, np.where(age < 70, 4, 5)))))
            ai24_base = np.array([0.31, 0.24, 0.15, 0.08, 0.04, 0.02], dtype=np.float32)[band6]
            ai25_base = np.array([0.62, 0.49, 0.35, 0.23, 0.13, 0.06], dtype=np.float32)[band6]
            sf24_base = np.array([0.91, 0.85, 0.76, 0.66, 0.52, 0.36], dtype=np.float32)[band6]
            sf25_base = np.array([0.97, 0.94, 0.90, 0.85, 0.78, 0.66], dtype=np.float32)[band6]

            kid_scale = np.where(age <= 6, np.float32(0.15), np.where(age <= 12, np.float32(0.60), np.float32(1.0)))
            ict_boost = np.where((ksic == 6) | (ksic == 9) | (ksic == 12), np.float32(0.10), np.float32(0.0))
            lit_adj = np.float32(0.12) * (dig_lit - np.float32(0.5))
            ai_noise = np.float32(0.06) * _normal_f32(aid, seed ^ 0x40404041, seed ^ 0x40404042)
            sf_noise = np.float32(0.05) * _normal_f32(aid, seed ^ 0x40404043, seed ^ 0x40404044)

            ai24 = np.round(np.clip((ai24_base + np.float32(0.7) * ict_boost + lit_adj + ai_noise) * kid_scale, np.float32(0.0), np.float32(0.95)), 2)
            ai25 = np.round(np.clip((ai25_base + ict_boost + lit_adj + ai_noise) * kid_scale, np.float32(0.0), np.float32(0.99)), 2)
            ai25 = np.maximum(ai24, ai25).astype(np.float32)
            ai24 = ai24.astype(np.float32)

            sf24 = np.round(np.clip((sf24_base + np.float32(0.5) * lit_adj + sf_noise) * kid_scale, np.float32(0.0), np.float32(0.98)), 2)
            sf25 = np.round(np.clip((sf25_base + np.float32(0.4) * lit_adj + sf_noise) * kid_scale, np.float32(0.0), np.float32(0.99)), 2)
            sf25 = np.maximum(sf24, sf25).astype(np.float32)
            sf24 = sf24.astype(np.float32)
            del band6, ai24_base, ai25_base, sf24_base, sf25_base, kid_scale, ict_boost, lit_adj, ai_noise, sf_noise

            # --------------------------------------------------------------
            # 6. Compact pre-sim behavioral history codes (sequential float32 buffer!)
            # Order: [spending, housing, commute, civic, media, micro_econ]
            # --------------------------------------------------------------
            u_buf = _u01_f32(aid, seed ^ 0x70000000)
            high_press = (decile <= 3) | (dsr >= np.float32(0.30)) | (loss_lambda >= np.float32(2.35))
            h0 = np.where(
                high_press, np.where(u_buf < np.float32(0.58), 0, 1),
                np.where((decile >= 9) & (u_buf < np.float32(0.42)), 3, np.where((present_beta < np.float32(0.70)) & (u_buf < np.float32(0.35)), 4, 2)),
            ).astype(np.uint8)

            u_buf = _u01_f32(aid, seed ^ 0x70000001)
            h1 = np.where(
                tenure == 0, 4,
                np.where(
                    tenure == 2, np.where(dsr > np.float32(0.32), np.where(u_buf < np.float32(0.5), 3, 1), 0),
                    np.where(tenure == 1, np.where(u_buf < np.float32(0.45), 2, 0), 0),
                ),
            ).astype(np.uint8)

            u_buf = _u01_f32(aid, seed ^ 0x70000002)
            white_collar = (lfp == 1) & ((ksco == 1) | (ksco == 2) | (ksco == 3))
            h2 = np.where(
                (lfp != 1) & (age >= 65), np.where(u_buf < np.float32(0.55), 2, 4),
                np.where(
                    white_collar & (wfh == 1) & (u_buf < np.float32(0.45)), 1,
                    np.where(comm_mode == 3, 3, np.where(comm_mode == 1, 2, np.where((comm_km >= np.float32(18.0)) & (u_buf < np.float32(0.40)), 4, 0))),
                ),
            ).astype(np.uint8)

            u_buf = _u01_f32(aid, seed ^ 0x70000003)
            h3 = np.where(
                (trust >= np.float32(6.0)) & (u_buf < np.float32(0.52)), np.where(age >= 55, 1, 0),
                np.where((trust >= np.float32(4.8)) & (u_buf < np.float32(0.75)), 2, np.where((stress >= np.float32(0.50)) & (u_buf < np.float32(0.45)), 4, 3)),
            ).astype(np.uint8)

            h4 = np.where(
                (ai25 >= np.float32(0.45)) & (ai24 < np.float32(0.30)), 3,
                np.where(ai25 >= np.float32(0.45), 0, np.where(sf25 >= np.float32(0.55), 1, np.where(age >= 60, 2, 4))),
            ).astype(np.uint8)

            u_buf = _u01_f32(aid, seed ^ 0x70000005)
            h5 = np.where(
                status_quo >= np.float32(0.58), np.where(u_buf < np.float32(0.65), 0, 1),
                np.where(
                    (trust >= np.float32(5.5)) & (u_buf < np.float32(0.52)), 2,
                    np.where(
                        (loss_lambda >= np.float32(2.55)) & (u_buf < np.float32(0.50)), 5,
                        np.where((status_quo < np.float32(0.42)) & (u_buf < np.float32(0.50)), 3, 4),
                    ),
                ),
            ).astype(np.uint8)
            del u_buf, high_press, white_collar

            # --------------------------------------------------------------
            # 7. Factorized Narrative Plan (10 ultra-lean columns)
            # --------------------------------------------------------------
            narrative_seed = _hash_u32(aid, seed ^ 0x8899AABB)
            voice_style_id = (narrative_seed & np.uint32(3)).astype(np.uint8)
            work_frame_id = ((narrative_seed >> np.uint32(4)) & np.uint32(7)).astype(np.uint8)
            daily_rhythm_id = ((narrative_seed >> np.uint32(8)) & np.uint32(7)).astype(np.uint8)
            civic_stance_id = civic_role.copy()
            local_flavor_id = ((narrative_seed >> np.uint32(12)) & np.uint32(7)).astype(np.uint8)

            # Write SWM & Narrative Plan directly for this bounded <= 500k chunk
            w_swm.write_table(pa.table({
                "agent_id": aid,
                "loss_aversion_lambda": loss_lambda,
                "status_quo_bias": status_quo,
                "decoy_sensitivity": decoy_sens,
                "present_bias_beta": present_beta,
                "social_desirability_bias": social_desir,
                "housing_type_id": ht,
                "dsr_ratio": dsr,
                "hobby_mask_clean": hobby_clean,
                "career_goal_id": career_goal_id,
                "skill_mask": skill_mask,
                "civic_role_id": civic_role,
                "digital_ai_2024": ai24,
                "digital_ai_2025": ai25,
                "shortform_2024": sf24,
                "shortform_2025": sf25,
                "hist_code_0": h0,
                "hist_code_1": h1,
                "hist_code_2": h2,
                "hist_code_3": h3,
                "hist_code_4": h4,
                "hist_code_5": h5,
            }, schema=swm_schema))

            w_plan.write_table(pa.table({
                "agent_id": aid,
                "narrative_seed": narrative_seed,
                "voice_style_id": voice_style_id,
                "life_stage_id": stage,
                "work_frame_id": work_frame_id,
                "daily_rhythm_id": daily_rhythm_id,
                "civic_stance_id": civic_stance_id,
                "hobby_primary_id": h_prim,
                "hobby_secondary_id": h_sec,
                "local_flavor_id": local_flavor_id,
            }, schema=plan_schema))

            def _row_dict(i: int) -> dict[str, Any]:
                sg = int(sigungu_id[i])
                return {
                    "agent_id": int(aid[i]),
                    "sido_id": int(sido_id[i]),
                    "sigungu_name": districts[sg] if 0 <= sg < len(districts) else "",
                    "sex": int(sex[i]),
                    "age": int(age[i]),
                    "birth_year": int(birth_year[i]),
                    "marital_id": int(marital[i]),
                    "edu_id": int(edu[i]),
                    "lfp_status": int(lfp[i]),
                    "ksco7_id": int(ksco[i]),
                    "ksic_id": int(ksic[i]),
                    "surname_id": int(surname_id[i]),
                    "given_name_id": int(given_name_id[i]),
                    "hh_size": int(hh_size[i]),
                    "commute_km": float(comm_km[i]),
                    "commute_mode": int(comm_mode[i]),
                    "annual_wage_krw_k": int(wage_k[i]),
                    "hh_disposable_krw_k": int(hh_disp_k[i]),
                    "housing_tenure": int(tenure[i]),
                    "wfh_eligible": int(wfh[i]),
                    "b5_O": float(b5_O[i]),
                    "b5_C": float(b5_C[i]),
                    "b5_E": float(b5_E[i]),
                    "b5_A": float(b5_A[i]),
                    "b5_N": float(b5_N[i]),
                    "loneliness_prob": float(lonely[i]),
                    "social_trust": float(trust[i]),
                    "housing_type_id": int(ht[i]),
                    "dsr_ratio": float(dsr[i]),
                    "loss_aversion_lambda": float(loss_lambda[i]),
                    "hobby_mask_clean": int(hobby_clean[i]),
                    "career_goal_id": int(career_goal_id[i]),
                    "skill_mask": int(skill_mask[i]),
                    "civic_role_id": int(civic_role[i]),
                    "digital_ai_2025": float(ai25[i]),
                    "shortform_2025": float(sf25[i]),
                    "narrative_seed": int(narrative_seed[i]),
                    "voice_style_id": int(voice_style_id[i]),
                    "life_stage_id": int(stage[i]),
                    "work_frame_id": int(work_frame_id[i]),
                    "daily_rhythm_id": int(daily_rhythm_id[i]),
                    "civic_stance_id": int(civic_stance_id[i]),
                    "hobby_primary_id": int(h_prim[i]),
                    "hobby_secondary_id": int(h_sec[i]),
                    "local_flavor_id": int(local_flavor_id[i]),
                }

            # --------------------------------------------------------------
            # 8. Exact Stratified Showcase Sampling (Knuth Algorithm S, sorted agent_id)
            # --------------------------------------------------------------
            ab = _age_band7(age)
            u_sc = _u01_f32(aid, seed ^ 0x99AABBCC)
            sel_indices: list[int] = []
            for i in range(n):
                s_i = int(sido_id[i])
                b_i = int(ab[i])
                rq = int(rem_quota[s_i, b_i])
                rp = int(rem_pop[s_i, b_i])
                if rq > 0 and rp > 0:
                    if rq >= rp or float(u_sc[i]) * rp < rq:
                        sel_indices.append(i)
                        rem_quota[s_i, b_i] = rq - 1
                if rp > 0:
                    rem_pop[s_i, b_i] = rp - 1
            del ab, u_sc

            if sel_indices:
                sc_cols: dict[str, list[Any]] = {f.name: [] for f in showcase_schema}
                for ii in sel_indices:
                    rd = _row_dict(ii)
                    rendered = render_persona_prose(rd)
                    s_i = int(sido_id[ii])
                    hm = int(hobby_clean[ii])
                    h_list = [HOBBY_TAGS[b] for b in range(32) if (hm >> b) & 1]
                    sm = int(skill_mask[ii])
                    s_list = [SKILL_CATALOG_32[b] for b in range(32) if (sm >> b) & 1]
                    sc_cols["agent_id"].append(int(aid[ii]))
                    sc_cols["sido_id"].append(s_i)
                    sc_cols["sido"].append(_safe_pick(PROVS, s_i, "서울"))
                    sc_cols["sigungu"].append(rd["sigungu_name"] or _safe_pick(PROVS, s_i, "서울"))
                    sc_cols["sex"].append("여자" if int(sex[ii]) == 1 else "남자")
                    sc_cols["age"].append(int(age[ii]))
                    sc_cols["birth_year"].append(int(birth_year[ii]))
                    sc_cols["full_name"].append(rendered["full_name"])
                    sc_cols["marital_status"].append(_safe_pick(MARITAL_NAMES, int(marital[ii]), "미혼"))
                    sc_cols["education_level"].append(_safe_pick(EDU_NAMES, int(edu[ii]), "고등"))
                    sc_cols["housing_type"].append(_safe_pick(HOUSING_TYPES, int(ht[ii]), "아파트"))
                    sc_cols["housing_tenure"].append(_safe_pick(HOUSING_TENURES, int(tenure[ii]), "월세"))
                    sc_cols["dsr_ratio"].append(float(dsr[ii]))
                    sc_cols["civic_role"].append(_safe_pick(CIVIC_ROLES, int(civic_role[ii]), "quiet_observer"))
                    sc_cols["hobbies"].append(", ".join(h_list))
                    sc_cols["skills"].append(", ".join(s_list))
                    sc_cols["career_goal"].append(_safe_pick(CAREER_GOAL_CATALOG, int(career_goal_id[ii]), CAREER_GOAL_CATALOG[0]))
                    sc_cols["persona"].append(rendered["persona"])
                    sc_cols["professional_persona"].append(rendered["professional_persona"])
                    sc_cols["daily_civic_persona"].append(rendered["daily_civic_persona"])
                w_showcase.write_table(pa.table(sc_cols, schema=showcase_schema))
                total_showcase_written += len(sel_indices)

            # --------------------------------------------------------------
            # 9. Optional Full Materialized Prose Fan-Out (17 sido shards)
            # --------------------------------------------------------------
            if materialize_prose:
                slices: list[tuple[Any, ...]] = []
                for st in range(0, n, PROSE_RENDER_CHUNK):
                    ed = min(st + PROSE_RENDER_CHUNK, n)
                    slices.append((
                        aid[st:ed], sido_id[st:ed], sigungu_id[st:ed], sex[st:ed], age[st:ed],
                        birth_year[st:ed], marital[st:ed], edu[st:ed], lfp[st:ed],
                        ksco[st:ed], ksic[st:ed], surname_id[st:ed], given_name_id[st:ed],
                        hh_size[st:ed], comm_km[st:ed], comm_mode[st:ed], wage_k[st:ed], hh_disp_k[st:ed],
                        tenure[st:ed], wfh[st:ed], b5_O[st:ed], b5_C[st:ed], b5_E[st:ed], b5_A[st:ed], b5_N[st:ed],
                        lonely[st:ed], trust[st:ed], ht[st:ed], dsr[st:ed], loss_lambda[st:ed],
                        hobby_clean[st:ed], career_goal_id[st:ed], skill_mask[st:ed], civic_role[st:ed],
                        ai25[st:ed], sf25[st:ed], narrative_seed[st:ed], voice_style_id[st:ed],
                        stage[st:ed], work_frame_id[st:ed], daily_rhythm_id[st:ed], civic_stance_id[st:ed],
                        h_prim[st:ed], h_sec[st:ed], local_flavor_id[st:ed],
                    ))
                results_iter = prose_pool.map(_render_prose_slice_worker, slices) if prose_pool is not None else map(_render_prose_slice_worker, slices)
                for per_sido_aids, per_sido_p, per_sido_pr, per_sido_dc in results_iter:
                    for s_i in range(17):
                        cnt_s = len(per_sido_aids[s_i])
                        if cnt_s == 0:
                            continue
                        shard_writers[s_i].write_table(pa.table({
                            "agent_id": pa.array(per_sido_aids[s_i], type=pa.uint32()),
                            "sido_id": np.full(cnt_s, s_i, dtype=np.uint8),
                            "persona": pa.array(per_sido_p[s_i], type=pa.string()),
                            "professional_persona": pa.array(per_sido_pr[s_i], type=pa.string()),
                            "daily_civic_persona": pa.array(per_sido_dc[s_i], type=pa.string()),
                        }, schema=prose_shard_schema))
                        shard_row_counts[s_i] += cnt_s

            processed_rows += n
            if total_agents >= 1_000_000:
                dt_now = max(time.perf_counter() - t0, 1e-6)
                rate = processed_rows / dt_now
                eta_min = max(0.0, (total_agents - processed_rows) / max(rate, 1.0) / 60.0)
                print(
                    f"[swm-narrative] {processed_rows:,}/{total_agents:,} ({processed_rows * 100.0 / total_agents:.1f}%) "
                    f"| {rate:,.0f} rows/s | elapsed {dt_now / 60.0:.1f}m | eta {eta_min:.1f}m",
                    file=sys.stderr,
                    flush=True,
                )

            del aid, sido_id, sigungu_id, sex, age, age_f, birth_year, marital, edu, lfp, ksco, ksic
            del surname_id, given_name_id, hh_id, hh_size, comm_km, comm_mode, wage_k, hh_disp_k, decile
            del tenure, raw_dti, wfh, b5_O, b5_C, b5_E, b5_A, b5_N, lonely, stress, trust, speech_reg
            del raw_hobby, dig_lit, dsr, loss_lambda, status_quo, decoy_sens, present_beta, social_desir
            del ht, stage, hobby_clean, h_prim, h_sec, skill_mask, career_goal_id, civic_role
            del ai24, ai25, sf24, sf25, h0, h1, h2, h3, h4, h5
            del narrative_seed, voice_style_id, work_frame_id, daily_rhythm_id, civic_stance_id, local_flavor_id
            gc.collect()

        if processed_rows != total_agents:
            raise ValueError(f"processed row count mismatch ({processed_rows} != {total_agents})")

        if materialize_prose:
            empty_shard = pa.table(
                {f.name: pa.array([], type=f.type) for f in prose_shard_schema},
                schema=prose_shard_schema,
            )
            for s_idx in range(17):
                if int(shard_row_counts[s_idx]) == 0:
                    shard_writers[s_idx].write_table(empty_shard)
    finally:
        if prose_pool is not None:
            prose_pool.shutdown(wait=True)
        w_swm.close()
        w_plan.close()
        w_showcase.close()
        for sw in shard_writers.values():
            sw.close()
        for pf in opened_cores:
            try:
                pf.close()
            except Exception:
                pass

    elapsed = round(time.perf_counter() - t0, 3)

    shard_stats: dict[str, dict[str, Any]] = {}
    if materialize_prose:
        for s_idx in range(17):
            sp = prose_dir / f"sido_{s_idx:02d}.parquet"
            sz = int(sp.stat().st_size)
            rc = int(shard_row_counts[s_idx])
            shard_stats[f"ext_prose_ko/sido_{s_idx:02d}.parquet"] = {
                "rows": rc,
                "bytes": sz,
                "bytes_per_row": round(sz / max(rc, 1), 3) if rc > 0 else 0.0,
                "sha256": sha256_file(sp),
            }

    # Measure exact file bytes and hashes
    core_measured: dict[str, dict[str, Any]] = {}
    core_total_bytes = 0
    for cf in CORE_FILES:
        p = data_dir / cf
        sz = int(p.stat().st_size)
        core_total_bytes += sz
        core_measured[cf] = {
            "rows": total_agents,
            "bytes": sz,
            "bytes_per_row": round(sz / total_agents, 3),
            "sha256": sha256_file(p),
        }

    ext_files_measured: dict[str, dict[str, Any]] = {}
    for fname, rcount in [
        ("ext_behavioral_swm.parquet", total_agents),
        ("ext_narrative_plan.parquet", total_agents),
        ("showcase_prose_ko.parquet", total_showcase_written),
    ]:
        p = data_dir / fname
        sz = int(p.stat().st_size)
        ext_files_measured[fname] = {
            "rows": int(rcount),
            "bytes": sz,
            "bytes_per_row": round(sz / max(rcount, 1), 3),
            "sha256": sha256_file(p),
        }

    opt_measured = _measure_optional_extensions(data_dir, total_agents)

    prose_total_bytes = sum(v["bytes"] for v in shard_stats.values()) if materialize_prose else 0
    prose_bpr = (prose_total_bytes / total_agents) if (materialize_prose and total_agents > 0) else None

    core_bpr = core_total_bytes / total_agents
    swm_bpr = ext_files_measured["ext_behavioral_swm.parquet"]["bytes"] / total_agents
    plan_bpr = ext_files_measured["ext_narrative_plan.parquet"]["bytes"] / total_agents
    showcase_bpr = ext_files_measured["showcase_prose_ko.parquet"]["bytes"] / max(total_showcase_written, 1)

    # Exact unrounded byte projections FIRST (zero component rounding drift!)
    proj_core_bytes = core_bpr * TARGET_51M_ROWS
    proj_swm_bytes = swm_bpr * TARGET_51M_ROWS
    proj_plan_bytes = plan_bpr * TARGET_51M_ROWS
    proj_showcase_100k_bytes = showcase_bpr * 100_000
    proj_compact_bytes = proj_core_bytes + proj_swm_bytes + proj_plan_bytes + proj_showcase_100k_bytes

    if prose_bpr is not None:
        proj_prose_bytes = prose_bpr * TARGET_51M_ROWS
        prose_basis = "measured_materialized_shards"
    else:
        proj_prose_bytes = (showcase_bpr * 0.72) * TARGET_51M_ROWS
        prose_basis = "estimated_from_showcase_ratio"
    proj_full_bytes = proj_compact_bytes + proj_prose_bytes

    proj_opt_bytes = sum(v["projected_51m_bytes"] for v in opt_measured.values())
    proj_compact_with_opt_bytes = proj_compact_bytes + proj_opt_bytes
    proj_full_with_opt_bytes = proj_full_bytes + proj_opt_bytes

    opt_public: dict[str, dict[str, Any]] = {
        k: {
            "rows": v["rows"],
            "bytes": v["bytes"],
            "bytes_per_row": v["bytes_per_row"],
            "sha256": v["sha256"],
            "projected_51m_gib": v["projected_51m_gib"],
            "projected_51m_gb": v["projected_51m_gb"],
        }
        for k, v in opt_measured.items()
    }

    manifest: dict[str, Any] = {
        "schema": "ko-personas-swm-narrative/1.2",
        "synthetic": True,
        "estimated": True,
        "pii_free": True,
        "target_full_population": TARGET_51M_ROWS,
        "measured_run": {
            "measured": True,
            "seed": int(seed),
            "total_agents": int(total_agents),
            "showcase_rows": int(total_showcase_written),
            "materialized_prose": bool(materialize_prose),
            "elapsed_s": elapsed,
            "core_modules": core_measured,
            "extension_modules": ext_files_measured,
            "optional_domain_extensions": opt_public,
            "prose_shards": shard_stats,
            "totals": {
                "core_bytes": int(core_total_bytes),
                "core_bytes_per_row": round(core_bpr, 3),
                "ext_behavioral_swm_bytes": int(ext_files_measured["ext_behavioral_swm.parquet"]["bytes"]),
                "ext_behavioral_swm_bytes_per_row": round(swm_bpr, 3),
                "ext_narrative_plan_bytes": int(ext_files_measured["ext_narrative_plan.parquet"]["bytes"]),
                "ext_narrative_plan_bytes_per_row": round(plan_bpr, 3),
                "showcase_bytes": int(ext_files_measured["showcase_prose_ko.parquet"]["bytes"]),
                "showcase_bytes_per_row": round(showcase_bpr, 3),
                "ext_prose_ko_bytes": int(prose_total_bytes),
                "ext_prose_ko_bytes_per_row": round(prose_bpr, 3) if prose_bpr is not None else None,
                "optional_domain_extensions_bytes": int(sum(v["bytes"] for v in opt_measured.values())),
            },
        },
        "projections_51m": {
            "estimated": True,
            "synthetic": True,
            "target_rows": TARGET_51M_ROWS,
            "units": {
                "gib": "binary gibibytes (1024^3 = 1,073,741,824 B)",
                "gb": "decimal gigabytes (10^9 = 1,000,000,000 B)",
            },
            "optional_extensions_detected": sorted(opt_measured.keys()),
            "optional_extensions_included_in_base_totals": False,
            "note": (
                "Linear bytes/row projection from measured_run Zstd level-3 Parquet outputs. "
                "Totals are rounded from exact unrounded projected bytes (zero component rounding drift) "
                "and reported in both binary GiB (1024^3 B) and decimal GB (10^9 B). "
                "Base Compact Modular Mode and Full Materialized-Prose Mode totals cover "
                "core_5 + ext_behavioral_swm + ext_narrative_plan + showcase_100k (+ ext_prose_ko) "
                "and explicitly exclude optional ext_energy_ev.parquet and ext_epidemiology.parquet "
                "(reported separately and combined under optional_domain_extensions when detected). "
                "Small-N runs include fixed Parquet footer and dictionary metadata overhead, "
                "so actual 51,217,221-row bytes/row is slightly lower at full scale."
            ),
            "compact_modular_mode": {
                "core_5_modules_gib": round(proj_core_bytes / BYTES_PER_GIB, 3),
                "core_5_modules_gb": round(proj_core_bytes / BYTES_PER_GB, 3),
                "ext_behavioral_swm_gib": round(proj_swm_bytes / BYTES_PER_GIB, 3),
                "ext_behavioral_swm_gb": round(proj_swm_bytes / BYTES_PER_GB, 3),
                "ext_narrative_plan_gib": round(proj_plan_bytes / BYTES_PER_GIB, 3),
                "ext_narrative_plan_gb": round(proj_plan_bytes / BYTES_PER_GB, 3),
                "showcase_100k_gib": round(proj_showcase_100k_bytes / BYTES_PER_GIB, 4),
                "showcase_100k_gb": round(proj_showcase_100k_bytes / BYTES_PER_GB, 4),
                "total_gib": round(proj_compact_bytes / BYTES_PER_GIB, 3),
                "total_gb": round(proj_compact_bytes / BYTES_PER_GB, 3),
            },
            "full_materialized_prose_mode": {
                "prose_projection_basis": prose_basis,
                "ext_prose_ko_17shards_gib": round(proj_prose_bytes / BYTES_PER_GIB, 3),
                "ext_prose_ko_17shards_gb": round(proj_prose_bytes / BYTES_PER_GB, 3),
                "total_gib": round(proj_full_bytes / BYTES_PER_GIB, 3),
                "total_gb": round(proj_full_bytes / BYTES_PER_GB, 3),
            },
            "optional_domain_extensions": {
                "detected": sorted(opt_measured.keys()),
                "modules": {
                    k: {
                        "projected_51m_gib": v["projected_51m_gib"],
                        "projected_51m_gb": v["projected_51m_gb"],
                    }
                    for k, v in opt_measured.items()
                },
                "subtotal_gib": round(proj_opt_bytes / BYTES_PER_GIB, 3),
                "subtotal_gb": round(proj_opt_bytes / BYTES_PER_GB, 3),
                "with_optional_extensions_compact_total_gib": round(proj_compact_with_opt_bytes / BYTES_PER_GIB, 3),
                "with_optional_extensions_compact_total_gb": round(proj_compact_with_opt_bytes / BYTES_PER_GB, 3),
                "with_optional_extensions_full_total_gib": round(proj_full_with_opt_bytes / BYTES_PER_GIB, 3),
                "with_optional_extensions_full_total_gb": round(proj_full_with_opt_bytes / BYTES_PER_GB, 3),
            },
        },
        "catalogs": {
            "provinces": list(PROVS),
            "housing_types": list(HOUSING_TYPES),
            "housing_tenures": list(HOUSING_TENURES),
            "civic_roles": list(CIVIC_ROLES),
            "life_stages": list(LIFE_STAGES),
            "voice_styles": list(VOICE_STYLES),
            "hobby_tags_32bit": list(HOBBY_TAGS),
            "skill_catalog_32": list(SKILL_CATALOG_32),
            "career_goal_catalog": list(CAREER_GOAL_CATALOG),
            "behavioral_history_domains": list(BEHAVIORAL_HISTORY_DOMAINS),
            "behavioral_history_actions": {k: list(v) for k, v in BEHAVIORAL_HISTORY_ACTIONS.items()},
        },
    }

    manifest_path = data_dir / "ext_swm_narrative_manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if update_checksums:
        new_sums: dict[str, str] = {
            cf: core_measured[cf]["sha256"] for cf in CORE_FILES
        }
        new_sums.update({
            "ext_behavioral_swm.parquet": ext_files_measured["ext_behavioral_swm.parquet"]["sha256"],
            "ext_narrative_plan.parquet": ext_files_measured["ext_narrative_plan.parquet"]["sha256"],
            "showcase_prose_ko.parquet": ext_files_measured["showcase_prose_ko.parquet"]["sha256"],
            "ext_swm_narrative_manifest.json": sha256_file(manifest_path),
        })
        for rel, info in shard_stats.items():
            new_sums[rel] = info["sha256"]
        for opt_name, info in opt_measured.items():
            new_sums[opt_name] = info["sha256"]
        _update_sha256sums(data_dir, new_sums)

    return manifest


def materialize_prose_sido_range(
    data_dir: Path,
    *,
    sido: int,
    offset: int = 0,
    limit: int | None = None,
    out_file: Path | None = None,
    workers: int = 2,
) -> dict[str, Any]:
    """Resumably materialize ext_prose_ko for one sido (or a row slice of it) using prebuilt core+swm+plan."""
    import duckdb  # type: ignore
    import pyarrow as pa  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    t0 = time.perf_counter()
    data_dir = Path(data_dir).resolve()
    sido_i = int(sido)
    if sido_i < 0 or sido_i > 16:
        raise ValueError(f"sido must be in 0..16 (got {sido})")

    districts: list[str] = []
    dict_path = data_dir / "dictionaries.json"
    if dict_path.is_file():
        d_obj = json.loads(dict_path.read_text(encoding="utf-8"))
        if isinstance(d_obj.get("districts"), list):
            districts = [str(x) for x in d_obj["districts"]]

    _, _, _, prose_shard_schema = _schemas()
    prose_dir = data_dir / "ext_prose_ko"
    prose_dir.mkdir(parents=True, exist_ok=True)
    target_path = Path(out_file).resolve() if out_file is not None else (prose_dir / f"sido_{sido_i:02d}.parquet")
    tmp_path = target_path.with_suffix(".parquet.tmp")

    def _q(name: str) -> str:
        return str((data_dir / name).resolve()).replace("'", "''")

    con = duckdb.connect()
    try:
        offset_sql = ""
        limit_sql = ""
        rows_b = con.execute(
            f"SELECT MIN(agent_id), MAX(agent_id), COUNT(*) FROM read_parquet('{_q('core_demographics.parquet')}') WHERE sido_id = {sido_i}"
        ).fetchall()
        bounds = rows_b[0] if rows_b else None
        if bounds is None or bounds[0] is None or int(bounds[2]) == 0:
            aid_lo, aid_hi = 0, -1
        else:
            aid_lo, aid_hi = int(bounds[0]), int(bounds[1])
            if int(offset) > 0:
                aid_lo = aid_lo + int(offset)
            if limit is not None and int(limit) > 0:
                aid_hi = min(aid_hi, aid_lo + int(limit) - 1)
            # Only push tight slice bounds when sido rows are contiguous (cnt == max - min + 1)
            if int(bounds[2]) == (int(bounds[1]) - int(bounds[0]) + 1):
                offset_sql = ""
                limit_sql = ""
            else:
                aid_lo, aid_hi = int(bounds[0]), int(bounds[1])
                offset_sql = f"OFFSET {int(offset)}" if int(offset) > 0 else ""
                limit_sql = f"LIMIT {int(limit)}" if (limit is not None and int(limit) > 0) else ""

        q = f"""
            SELECT c.agent_id, c.sido_id, c.sigungu_id, c.sex, c.age, c.birth_year,
                   c.marital_id, c.edu_id, c.lfp_status, c.ksco7_id, c.ksic_id,
                   c.surname_id, c.given_name_id,
                   s.hh_size, s.commute_km, s.commute_mode,
                   e.annual_wage_krw_k, e.hh_disposable_krw_k, e.housing_tenure, e.wfh_eligible,
                   p.b5_O, p.b5_C, p.b5_E, p.b5_A, p.b5_N, p.loneliness_prob, p.social_trust,
                   b.housing_type_id, b.dsr_ratio, b.loss_aversion_lambda, b.hobby_mask_clean,
                   b.career_goal_id, b.skill_mask, b.civic_role_id, b.digital_ai_2025, b.shortform_2025,
                   n.narrative_seed, n.voice_style_id, n.life_stage_id, n.work_frame_id,
                   n.daily_rhythm_id, n.civic_stance_id, n.hobby_primary_id, n.hobby_secondary_id, n.local_flavor_id
            FROM (SELECT * FROM read_parquet('{_q("core_demographics.parquet")}') WHERE sido_id = {sido_i} AND agent_id BETWEEN {aid_lo} AND {aid_hi}) c
            JOIN (SELECT agent_id, hh_size, commute_km, commute_mode FROM read_parquet('{_q("spatial_kinship_od.parquet")}') WHERE agent_id BETWEEN {aid_lo} AND {aid_hi}) s USING(agent_id)
            JOIN (SELECT agent_id, annual_wage_krw_k, hh_disposable_krw_k, housing_tenure, wfh_eligible FROM read_parquet('{_q("economy_finance.parquet")}') WHERE agent_id BETWEEN {aid_lo} AND {aid_hi}) e USING(agent_id)
            JOIN (SELECT agent_id, b5_O, b5_C, b5_E, b5_A, b5_N, loneliness_prob, social_trust FROM read_parquet('{_q("psyche_behavior.parquet")}') WHERE agent_id BETWEEN {aid_lo} AND {aid_hi}) p USING(agent_id)
            JOIN (SELECT agent_id, housing_type_id, dsr_ratio, loss_aversion_lambda, hobby_mask_clean, career_goal_id, skill_mask, civic_role_id, digital_ai_2025, shortform_2025 FROM read_parquet('{_q("ext_behavioral_swm.parquet")}') WHERE agent_id BETWEEN {aid_lo} AND {aid_hi}) b USING(agent_id)
            JOIN (SELECT agent_id, narrative_seed, voice_style_id, life_stage_id, work_frame_id, daily_rhythm_id, civic_stance_id, hobby_primary_id, hobby_secondary_id, local_flavor_id FROM read_parquet('{_q("ext_narrative_plan.parquet")}') WHERE agent_id BETWEEN {aid_lo} AND {aid_hi}) n USING(agent_id)
            ORDER BY c.agent_id
            {limit_sql} {offset_sql}
        """
        rel = con.sql(q)
        reader = rel.to_arrow_reader(batch_size=CHUNK_ROWS) if hasattr(rel, "to_arrow_reader") else rel.fetch_record_batch(CHUNK_ROWS)

        num_workers = max(1, int(workers))
        prose_pool: ProcessPoolExecutor | None = None
        if num_workers > 1:
            prose_pool = ProcessPoolExecutor(
                max_workers=num_workers,
                initializer=_init_prose_worker,
                initargs=(districts,),
            )
        else:
            _init_prose_worker(districts)

        writer = pq.ParquetWriter(tmp_path, prose_shard_schema, compression="zstd", compression_level=3)
        written = 0
        try:
            while True:
                try:
                    batch = reader.read_next_batch()
                except StopIteration:
                    break
                n = batch.num_rows
                if n == 0:
                    continue
                col_arrays = [batch.column(ci).to_numpy(zero_copy_only=False) for ci in range(45)]
                slices = [
                    tuple(arr[st:min(st + PROSE_RENDER_CHUNK, n)] for arr in col_arrays)
                    for st in range(0, n, PROSE_RENDER_CHUNK)
                ]
                results_iter = (
                    prose_pool.map(_render_prose_slice_worker, slices)
                    if prose_pool is not None
                    else map(_render_prose_slice_worker, slices)
                )
                for per_sido_aids, per_sido_p, per_sido_pr, per_sido_dc in results_iter:
                    aids_s = per_sido_aids[sido_i]
                    cnt_s = len(aids_s)
                    if cnt_s == 0:
                        continue
                    writer.write_table(pa.table({
                        "agent_id": pa.array(aids_s, type=pa.uint32()),
                        "sido_id": np.full(cnt_s, sido_i, dtype=np.uint8),
                        "persona": pa.array(per_sido_p[sido_i], type=pa.string()),
                        "professional_persona": pa.array(per_sido_pr[sido_i], type=pa.string()),
                        "daily_civic_persona": pa.array(per_sido_dc[sido_i], type=pa.string()),
                    }, schema=prose_shard_schema))
                    written += cnt_s
                dt = max(time.perf_counter() - t0, 1e-6)
                print(
                    f"[prose sido={sido_i:02d}] written={written:,} | {written / dt:,.0f} rows/s | elapsed {dt:.1f}s",
                    file=sys.stderr,
                    flush=True,
                )
            if written == 0:
                writer.write_table(pa.table(
                    {f.name: pa.array([], type=f.type) for f in prose_shard_schema},
                    schema=prose_shard_schema,
                ))
        finally:
            if prose_pool is not None:
                prose_pool.shutdown(wait=True)
            writer.close()
    finally:
        con.close()

    tmp_path.replace(target_path)
    elapsed = round(time.perf_counter() - t0, 2)
    return {
        "ok": True,
        "sido": sido_i,
        "offset": int(offset),
        "limit": limit,
        "rows": written,
        "bytes": int(target_path.stat().st_size),
        "out": str(target_path),
        "elapsed_s": elapsed,
    }


def finalize_prose_manifest(data_dir: Path, *, update_checksums: bool = True) -> dict[str, Any]:
    """Update ext_swm_narrative_manifest.json and SHA256SUMS after all 17 ext_prose_ko shards exist."""
    import pyarrow.parquet as pq  # type: ignore

    data_dir = Path(data_dir).resolve()
    manifest_path = data_dir / "ext_swm_narrative_manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    mr = manifest["measured_run"]
    total_agents = int(mr["total_agents"])
    prose_dir = data_dir / "ext_prose_ko"

    shard_stats: dict[str, dict[str, Any]] = {}
    total_prose_rows = 0
    total_prose_bytes = 0
    for s_idx in range(17):
        sp = prose_dir / f"sido_{s_idx:02d}.parquet"
        if not sp.is_file():
            raise FileNotFoundError(f"missing prose shard: {sp}")
        with pq.ParquetFile(sp) as pf:
            rc = int(pf.metadata.num_rows)
        sz = int(sp.stat().st_size)
        total_prose_rows += rc
        total_prose_bytes += sz
        shard_stats[f"ext_prose_ko/sido_{s_idx:02d}.parquet"] = {
            "rows": rc,
            "bytes": sz,
            "bytes_per_row": round(sz / max(rc, 1), 3) if rc > 0 else 0.0,
            "sha256": sha256_file(sp),
        }
    if total_prose_rows != total_agents:
        raise ValueError(f"prose shard total rows mismatch ({total_prose_rows} != {total_agents})")

    prose_bpr = total_prose_bytes / total_agents
    mr["materialized_prose"] = True
    mr["prose_shards"] = shard_stats
    mr["totals"]["ext_prose_ko_bytes"] = int(total_prose_bytes)
    mr["totals"]["ext_prose_ko_bytes_per_row"] = round(prose_bpr, 3)

    core_bpr = mr["totals"]["core_bytes"] / total_agents
    swm_bpr = mr["totals"]["ext_behavioral_swm_bytes"] / total_agents
    plan_bpr = mr["totals"]["ext_narrative_plan_bytes"] / total_agents
    showcase_bpr = mr["totals"]["showcase_bytes"] / max(int(mr["showcase_rows"]), 1)
    proj_compact_bytes = (core_bpr + swm_bpr + plan_bpr) * TARGET_51M_ROWS + showcase_bpr * 100_000
    proj_prose_bytes = prose_bpr * TARGET_51M_ROWS
    proj_full_bytes = proj_compact_bytes + proj_prose_bytes
    opt_measured = _measure_optional_extensions(data_dir, total_agents)
    proj_opt_bytes = sum(v["projected_51m_bytes"] for v in opt_measured.values())

    fm = manifest["projections_51m"]["full_materialized_prose_mode"]
    fm["prose_projection_basis"] = "measured_materialized_shards"
    fm["ext_prose_ko_17shards_gib"] = round(proj_prose_bytes / BYTES_PER_GIB, 3)
    fm["ext_prose_ko_17shards_gb"] = round(proj_prose_bytes / BYTES_PER_GB, 3)
    fm["total_gib"] = round(proj_full_bytes / BYTES_PER_GIB, 3)
    fm["total_gb"] = round(proj_full_bytes / BYTES_PER_GB, 3)

    od = manifest["projections_51m"]["optional_domain_extensions"]
    od["with_optional_extensions_full_total_gib"] = round((proj_full_bytes + proj_opt_bytes) / BYTES_PER_GIB, 3)
    od["with_optional_extensions_full_total_gb"] = round((proj_full_bytes + proj_opt_bytes) / BYTES_PER_GB, 3)

    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if update_checksums:
        new_sums = {rel: info["sha256"] for rel, info in shard_stats.items()}
        new_sums["ext_swm_narrative_manifest.json"] = sha256_file(manifest_path)
        _update_sha256sums(data_dir, new_sums)

    return {
        "ok": True,
        "total_agents": total_agents,
        "ext_prose_ko_bytes": total_prose_bytes,
        "ext_prose_ko_gib": round(total_prose_bytes / BYTES_PER_GIB, 3),
        "ext_prose_ko_gb": round(total_prose_bytes / BYTES_PER_GB, 3),
        "ext_prose_ko_bpr": round(prose_bpr, 3),
        "full_with_optional_gib": od["with_optional_extensions_full_total_gib"],
        "full_with_optional_gb": od["with_optional_extensions_full_total_gb"],
    }


def run_cli(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(
        description="Build zero-copy SWM behavioral & Nemotron-style Korean narrative extensions for KO-Personas."
    )
    ap.add_argument("--scale", choices=["10pct", "51m"], default="51m", help="Default target scale when --dir is omitted")
    ap.add_argument("--dir", default=None, help="Target dataset directory (required when --smoke-n is set)")
    ap.add_argument("--smoke-n", type=int, default=None, help="Self-contained synthetic smoke core size N (>= 17; requires --dir)")
    ap.add_argument("--showcase-n", type=int, default=100_000, help="Stratified showcase preview rows (auto-clamped to N)")
    ap.add_argument("--materialize-prose", action="store_true", help="Write 17 province-sharded ext_prose_ko/sido_XX.parquet files")
    ap.add_argument("--materialize-sido", type=int, default=None, help="Resumably materialize ext_prose_ko for a single sido_id (0..16)")
    ap.add_argument("--sido-offset", type=int, default=0, help="Row offset within --materialize-sido")
    ap.add_argument("--sido-limit", type=int, default=None, help="Row limit within --materialize-sido")
    ap.add_argument("--shard-out", default=None, help="Custom Parquet output path for --materialize-sido slice")
    ap.add_argument("--finalize-prose", action="store_true", help="Update manifest and SHA256SUMS after all 17 sido prose shards exist")
    ap.add_argument("--update-checksums", action="store_true", help="Update SHA256SUMS cleanly preserving core hashes")
    ap.add_argument("--seed", type=int, default=20261403, help="Deterministic RNG seed")
    ap.add_argument("--workers", type=int, default=1, help="Parallel worker processes for --materialize-prose (default 1)")
    args = ap.parse_args(argv)

    if args.smoke_n is not None and not args.dir:
        raise ValueError("--dir is required when --smoke-n is specified (refusing to overwrite default data/ directory)")

    if args.dir:
        target_dir = Path(args.dir)
    else:
        sub = "ko-personas-10pct" if args.scale == "10pct" else "ko-personas-51m"
        target_dir = REPO / "data" / sub

    if args.materialize_sido is not None:
        res = materialize_prose_sido_range(
            target_dir,
            sido=args.materialize_sido,
            offset=args.sido_offset,
            limit=args.sido_limit,
            out_file=Path(args.shard_out) if args.shard_out else None,
            workers=args.workers,
        )
        print(json.dumps(res, ensure_ascii=False, indent=2))
        return 0

    if args.finalize_prose:
        res = finalize_prose_manifest(target_dir, update_checksums=True)
        print(json.dumps(res, ensure_ascii=False, indent=2))
        return 0

    if args.smoke_n is not None:
        generate_smoke_core_dataset(target_dir, args.smoke_n, seed=args.seed)

    manifest = build_extensions_for_dir(
        target_dir,
        seed=args.seed,
        showcase_n=args.showcase_n,
        materialize_prose=args.materialize_prose,
        update_checksums=args.update_checksums,
        workers=args.workers,
    )
    m_tot = manifest["measured_run"]["totals"]
    p_cmp = manifest["projections_51m"]["compact_modular_mode"]
    p_full = manifest["projections_51m"]["full_materialized_prose_mode"]
    p_opt = manifest["projections_51m"]["optional_domain_extensions"]
    print(
        json.dumps(
            {
                "ok": True,
                "dir": str(target_dir),
                "total_agents": manifest["measured_run"]["total_agents"],
                "showcase_rows": manifest["measured_run"]["showcase_rows"],
                "materialized_prose": manifest["measured_run"]["materialized_prose"],
                "elapsed_s": manifest["measured_run"]["elapsed_s"],
                "measured_bytes_per_row": {
                    "core_5": m_tot["core_bytes_per_row"],
                    "ext_behavioral_swm": m_tot["ext_behavioral_swm_bytes_per_row"],
                    "ext_narrative_plan": m_tot["ext_narrative_plan_bytes_per_row"],
                    "showcase": m_tot["showcase_bytes_per_row"],
                    "ext_prose_ko": m_tot["ext_prose_ko_bytes_per_row"],
                },
                "projected_51m_gib": {
                    "compact_modular_total_gib": p_cmp["total_gib"],
                    "full_materialized_prose_total_gib": p_full["total_gib"],
                    "optional_domain_extensions_gib": p_opt["subtotal_gib"],
                },
                "projected_51m_gb": {
                    "compact_modular_total_gb": p_cmp["total_gb"],
                    "full_materialized_prose_total_gb": p_full["total_gb"],
                    "optional_domain_extensions_gb": p_opt["subtotal_gb"],
                },
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(run_cli())
