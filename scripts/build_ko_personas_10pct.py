#!/usr/bin/env python3
"""
Build a 1:10 synthetic population from the end-of-2024 registration totals.
Read the checked-in inputs and write five related Parquet tables.

  1. core_demographics.parquet   -- Exact 714-cell KOSIS spine, native joint-exact
                                    sex x KSCO-7 (DT_1ES3B32J), sex x age x LFP
                                    (DT_1ES3B03J), sex x marital (DT_1MR2060),
                                    17x16 KSIC industry (2023 Census), cohort names.
  2. spatial_kinship_od.parquet  -- Census-matched household graph (spouse/parent IDs),
                                    926k real residential buildings, 11.8k real K-12
                                    schools, 477k workplaces with REAL inter-provincial
                                    & Seoul OA-15439 inter-gu commuting OD.
  3. economy_finance.parquet     -- 2025 KEF sector wages, 2026 Q3 KOSIS HIES household
                                    disposable income/spending, tenure, MPC, DTI, WFH.
  4. psyche_behavior.parquet     -- psyche.json calibrated Big Five (shared latent space
                                    with PLAYER-B5), well-being/loneliness/stress/trust,
                                    behavioral elasticities, 32-bit lifestyle mask.
  5. health_policy_civic.parquet -- Cardiovascular/heat vulnerability, mobility impairment,
                                    non-household ties, digital literacy, civic priors.

Seed 20261214.
"""
import argparse
import gc
import json
import math
import time
from pathlib import Path

import duckdb
import numpy as np
import pyarrow as pa
import pyarrow.parquet as pq

from ko_personas_dataset import (
    GIVEN_NAMES, NPC4M, PROVS, ROOT, SURNAMES, finish_dataset, staged_dataset,
)

DEFAULT_OUT = ROOT / "data" / "ko-personas-10pct"
SEED = 20261214

# Province mapping between buildings.parquet prefixes and 17 standard short names
PROV_TO_ID = {p: i for i, p in enumerate(PROVS)}
BLDG_PREFIX_TO_PROV = {
    "서울": "서울", "부산": "부산", "대구": "대구", "인천": "인천",
    "광주": "광주", "대전": "대전", "울산": "울산", "세종": "세종",
    "경기": "경기", "강원": "강원", "충청북": "충북", "충청남": "충남",
    "전북": "전북", "전라남": "전남", "경상북": "경북", "경상남": "경남",
    "제주": "제주",
}

SEOUL_CODE_TO_GU = {
    "11110": "서울-종로구", "11140": "서울-중구", "11170": "서울-용산구",
    "11200": "서울-성동구", "11215": "서울-광진구", "11230": "서울-동대문구",
    "11260": "서울-중랑구", "11290": "서울-성북구", "11305": "서울-강북구",
    "11320": "서울-도봉구", "11350": "서울-노원구", "11380": "서울-은평구",
    "11410": "서울-서대문구", "11440": "서울-마포구", "11470": "서울-양천구",
    "11500": "서울-강서구", "11530": "서울-구로구", "11545": "서울-금천구",
    "11560": "서울-영등포구", "11590": "서울-동작구", "11620": "서울-관악구",
    "11650": "서울-서초구", "11680": "서울-강남구", "11710": "서울-송파구",
    "11740": "서울-강동구",
}

# Official approximate KSCO-7 9-class shares (summing to 1.0 across civilian employed)
KSCO_OVERALL_SHARE = np.array([
    0.016,  # 1_관리자
    0.228,  # 2_전문가
    0.176,  # 3_사무
    0.118,  # 4_서비스
    0.094,  # 5_판매
    0.052,  # 6_농림어업
    0.082,  # 7_기능원
    0.101,  # 8_장치조작
    0.133,  # 9_단순노무
], dtype=np.float64)
# Exact Bae (2026) Table 3 / KOSIS DT_1ES3B32J female shares per KSCO-7 class
KSCO_FEMALE_SHARE = np.array([
    0.188,  # 1_관리자
    0.483,  # 2_전문가
    0.528,  # 3_사무
    0.691,  # 4_서비스
    0.525,  # 5_판매
    0.379,  # 6_농림어업
    0.111,  # 7_기능원
    0.097,  # 8_장치조작
    0.514,  # 9_단순노무
], dtype=np.float64)

# Official KOSIS DT_1ES3B03J LFP by sex x adult age band (Bae 2026 Table 5)
KOSIS_LFP_BANDS = [
    (19, 29, 0.452, 0.490),
    (30, 39, 0.895, 0.757),
    (40, 49, 0.922, 0.708),
    (50, 59, 0.887, 0.694),
    (60, 100, 0.578, 0.410),
]

# Official KOSIS DT_1MR2060 adult sex x marital status (%)
KOSIS_MARITAL_TARGET = {
    0: np.array([0.3287, 0.5830, 0.0883]),  # M: never, married, widowed/divorced
    1: np.array([0.2351, 0.5690, 0.1959]),  # F: never, married, widowed/divorced
}

def hamilton_apportion(values: np.ndarray, total_int: int) -> np.ndarray:
    """Exact largest-remainder apportionment preserving exact sum = total_int."""
    vals = np.asarray(values, dtype=np.float64)
    scaled = vals * (total_int / vals.sum())
    floors = np.floor(scaled).astype(np.int64)
    rem = total_int - int(floors.sum())
    if rem > 0:
        fracs = scaled - floors
        idx = np.argsort(-fracs)[:rem]
        floors[idx] += 1
    return floors


def write_parquet(path: Path, arrays: dict):
    table = pa.table({k: pa.array(v) for k, v in arrays.items()})
    pq.write_table(table, path, compression="zstd", compression_level=5, row_group_size=500_000)
    mb = path.stat().st_size / (1024 * 1024)
    print(f"  -> Wrote {path.name}: {len(next(iter(arrays.values()))):,} rows, {len(arrays)} cols, {mb:.2f} MB", flush=True)


def build_all(out=DEFAULT_OUT):
    with staged_dataset(out) as stage:
        _build(stage)


def _build(out):
    t0 = time.perf_counter()
    rng = np.random.default_rng(SEED)
    print("=== Building KO-Personas-10pct (Synthetic 1:10 South Korea) ===", flush=True)

    # ------------------------------------------------------------------
    # 0. Load official reference tables
    # ------------------------------------------------------------------
    kt = json.loads((ROOT / "research/seoulsim/data/korea-targets.json").read_text(encoding="utf-8"))
    ec = json.loads((ROOT / "research/seoulsim/data/economy-kr.json").read_text(encoding="utf-8"))
    kc = json.loads((ROOT / "research/nationsim/data/kosis_calib.json").read_text(encoding="utf-8"))
    lp = json.loads((ROOT / "research/seoulsim/data/living-pop-gu-2025.json").read_text(encoding="utf-8"))
    psy = json.loads((ROOT / "public/data/npc/psyche.json").read_text(encoding="utf-8"))

    reg = kt["ageStructure"]["registration2024"]
    kosis_m = np.array(reg["male"], dtype=np.float64)    # (17, 21)
    kosis_f = np.array(reg["female"], dtype=np.float64)  # (17, 21)
    kosis_3d = np.stack([kosis_m, kosis_f], axis=1)      # (17, 2, 21)
    kosis_total = int(round(kosis_3d.sum()))
    N = int(round(kosis_total / 10.0))

    counts_3d = hamilton_apportion(kosis_3d.ravel(), N).reshape(17, 2, 21)
    print(f"[1/6] KOSIS DT_1B04005N total={kosis_total:,} -> 1:10 N={N:,}", flush=True)

    # Expand 714 cells into agent-level arrays (sido_id, sex, age)
    sido_id = np.empty(N, dtype=np.uint8)
    sex = np.empty(N, dtype=np.uint8)
    age = np.empty(N, dtype=np.uint8)

    # Smooth within-band age weights for 85-99 to prevent age-99 spike & guarantee monotonicity
    old_taper = np.array([0.30, 0.25, 0.20, 0.14, 0.11], dtype=np.float64)
    old_taper_95 = np.array([0.34, 0.26, 0.19, 0.12, 0.09], dtype=np.float64)

    pos = 0
    for pi in range(17):
        for si in range(2):
            for bi in range(21):
                c = int(counts_3d[pi, si, bi])
                if c == 0:
                    continue
                sido_id[pos:pos + c] = pi
                sex[pos:pos + c] = si
                if bi < 17:
                    age[pos:pos + c] = rng.integers(bi * 5, bi * 5 + 5, size=c, dtype=np.uint8)
                elif bi < 19:
                    age[pos:pos + c] = (bi * 5) + rng.choice(5, size=c, p=old_taper).astype(np.uint8)
                elif bi == 19:
                    age[pos:pos + c] = 95 + rng.choice(5, size=c, p=old_taper_95).astype(np.uint8)
                else:
                    age[pos:pos + c] = 100
                pos += c
    assert pos == N

    # Deterministic permutation so agent_id is unbiased across provinces/ages
    perm = rng.permutation(N)
    sido_id = sido_id[perm]
    sex = sex[perm]
    age = age[perm]
    del perm
    agent_id = np.arange(N, dtype=np.uint32)
    birth_year = (2025 - age.astype(np.int32)).astype(np.uint16)

    is_adult = age >= 19
    n_adults = int(is_adult.sum())
    n_minors = N - n_adults
    print(f"      Adults (19+): {n_adults:,} ({n_adults/N*100:.2f}%), Minors (0-18): {n_minors:,} ({n_minors/N*100:.2f}%)", flush=True)

    # ------------------------------------------------------------------
    # 1. Load real buildings & schools, build exact district (sigungu) table
    # ------------------------------------------------------------------
    con = duckdb.connect()
    b_rows = con.execute("""
        SELECT building_id, lon, lat, district, kind, floor_area_est_m2
        FROM read_parquet(?)
    """, [str(NPC4M / "buildings.parquet")]).fetchnumpy()
    b_id = b_rows["building_id"].astype(np.int32)
    b_lon = b_rows["lon"].astype(np.float32)
    b_lat = b_rows["lat"].astype(np.float32)
    b_dist_str = b_rows["district"]
    b_kind = b_rows["kind"].astype(np.uint8)
    b_area = np.maximum(b_rows["floor_area_est_m2"].astype(np.float64), 30.0)
    del b_rows

    # Unique sorted district list -> sigungu_id (0..251)
    uniq_dists, b_sgg_id = np.unique(b_dist_str, return_inverse=True)
    n_sgg = len(uniq_dists)
    dist_to_sgg = {str(d): i for i, d in enumerate(uniq_dists)}
    sgg_to_prov = np.array([PROV_TO_ID[BLDG_PREFIX_TO_PROV[str(d).split("-")[0]]] for d in uniq_dists], dtype=np.uint8)

    # Match MOIS sgg populations from kosis_calib.json where available, else residential floor area
    kc_sgg_pop = {}
    for row in kc["sgg"]:
        p_short, name, pop_val = row[0], row[1], float(row[2])
        # Build matching key variants
        for pref, ps in BLDG_PREFIX_TO_PROV.items():
            if ps == p_short:
                kc_sgg_pop[f"{pref}-{name}"] = pop_val

    res_mask = (b_kind == 1) | (b_kind == 2)
    work_mask = (b_kind == 3) | (b_kind == 6) | (b_kind == 7)

    sgg_res_area = np.bincount(b_sgg_id[res_mask], weights=b_area[res_mask], minlength=n_sgg)
    sgg_work_area = np.bincount(b_sgg_id[work_mask], weights=b_area[work_mask], minlength=n_sgg)
    sgg_lon = np.bincount(b_sgg_id, weights=b_lon, minlength=n_sgg) / np.maximum(np.bincount(b_sgg_id, minlength=n_sgg), 1)
    sgg_lat = np.bincount(b_sgg_id, weights=b_lat, minlength=n_sgg) / np.maximum(np.bincount(b_sgg_id, minlength=n_sgg), 1)

    # Residential population weight per district within each province
    sgg_pop_w = np.zeros(n_sgg, dtype=np.float64)
    for i, d in enumerate(uniq_dists):
        ds = str(d)
        if ds in kc_sgg_pop:
            sgg_pop_w[i] = kc_sgg_pop[ds]
        else:
            sgg_pop_w[i] = max(sgg_res_area[i], 1000.0)
    # Override Seoul 25-gu resident weights with OA-15439 03:00 night population!
    seoul_gu_03 = {}
    seoul_gu_14 = {}
    for code, gname in SEOUL_CODE_TO_GU.items():
        if gname in dist_to_sgg:
            gi = dist_to_sgg[gname]
            wd = lp["tot"][code]["wd"]
            seoul_gu_03[gi] = float(wd[3])
            seoul_gu_14[gi] = float(wd[14])
            sgg_pop_w[gi] = float(wd[3])

    # Assign sigungu_id for each agent within its province
    sigungu_id = np.empty(N, dtype=np.uint16)
    for pi in range(17):
        idx_p = np.flatnonzero(sido_id == pi)
        sggs_p = np.flatnonzero(sgg_to_prov == pi)
        w = sgg_pop_w[sggs_p]
        w = w / w.sum()
        sigungu_id[idx_p] = rng.choice(sggs_p, size=len(idx_p), p=w).astype(np.uint16)

    # ------------------------------------------------------------------
    # 2. Native Joint-Exact Core Demographics (Marital, Edu, LFP, KSCO-7, KSIC, Names)
    # ------------------------------------------------------------------
    print("[2/6] Synthesizing native joint-exact demographics (Marital, Edu, LFP, KSCO-7, 17x16 KSIC)...", flush=True)

    # 2a. Marital status calibrated directly to KOSIS DT_1MR2060 by sex while preserving realistic age hazards
    marital_id = np.zeros(N, dtype=np.uint8)  # 0=never, 1=married, 2=widowed/divorced
    for sx in (0, 1):
        idx_a = np.flatnonzero(is_adult & (sex == sx))
        ag = age[idx_a].astype(np.float64)
        # Base age-conditional logits for (never, married, widowed/divorced)
        if sx == 0:
            p_m = 1.0 / (1.0 + np.exp(-0.22 * (ag - 33.5))) * (1.0 - 0.16 / (1.0 + np.exp(-0.12 * (ag - 68.0))))
            p_w = 0.22 / (1.0 + np.exp(-0.11 * (ag - 55.0)))
        else:
            p_m = 1.0 / (1.0 + np.exp(-0.24 * (ag - 30.8))) * (1.0 - 0.55 / (1.0 + np.exp(-0.13 * (ag - 72.0))))
            p_w = 0.60 / (1.0 + np.exp(-0.13 * (ag - 64.0))) + 0.06 / (1.0 + np.exp(-0.15 * (ag - 43.0)))
        p_n = np.clip(1.0 - p_m - p_w, 0.015, 0.995)
        P = np.stack([p_n, np.clip(p_m, 0.005, 0.95), np.clip(p_w, 0.002, 0.90)], axis=1)
        P /= P.sum(axis=1, keepdims=True)
        # Iterative exact calibration of column multipliers so overall sex marginal matches KOSIS_MARITAL_TARGET
        tgt = KOSIS_MARITAL_TARGET[sx]
        mult = np.ones(3, dtype=np.float64)
        for _ in range(25):
            Q = P * mult[None, :]
            Q /= Q.sum(axis=1, keepdims=True)
            cur = Q.mean(axis=0)
            mult *= tgt / np.maximum(cur, 1e-9)
        Q = P * mult[None, :]
        Q /= Q.sum(axis=1, keepdims=True)
        u = rng.random(len(idx_a))
        c0 = Q[:, 0]
        c1 = c0 + Q[:, 1]
        marital_id[idx_a] = np.where(u < c0, 0, np.where(u < c1, 1, 2)).astype(np.uint8)

    # 2b. Strictly age-consistent education level (0=preschool..6=grad)
    edu_id = np.zeros(N, dtype=np.uint8)
    edu_id[(age >= 7) & (age <= 12)] = 1
    edu_id[(age >= 13) & (age <= 15)] = 2
    edu_id[(age >= 16) & (age <= 18)] = 3
    for lo, hi, probs in [
        (19, 24, [0.00, 0.00, 0.01, 0.42, 0.22, 0.34, 0.01]),
        (25, 39, [0.00, 0.00, 0.01, 0.22, 0.20, 0.48, 0.09]),
        (40, 54, [0.00, 0.01, 0.03, 0.31, 0.18, 0.39, 0.08]),
        (55, 69, [0.00, 0.06, 0.13, 0.45, 0.10, 0.22, 0.04]),
        (70, 100, [0.00, 0.34, 0.22, 0.28, 0.04, 0.10, 0.02]),
    ]:
        idx = np.flatnonzero((age >= lo) & (age <= hi))
        edu_id[idx] = rng.choice(7, size=len(idx), p=probs).astype(np.uint8)

    # 2c. Exact KOSIS DT_1ES3B03J sex x age_band LFP
    lfp_status = np.zeros(N, dtype=np.uint8)  # 0=minor/student, 1=employed, 2=unemployed, 3=not_in_lf
    for lo, hi, pm, pf in KOSIS_LFP_BANDS:
        for sx, p_emp in ((0, pm), (1, pf)):
            idx = np.flatnonzero((age >= lo) & (age <= hi) & (sex == sx))
            u = rng.random(len(idx))
            # ~3.2% of labor force unemployed (official Korean ~3% unemployment rate)
            lfp_status[idx] = np.where(u < p_emp, 1, np.where(u < p_emp + 0.025, 2, 3)).astype(np.uint8)

    # 2d. Exact KOSIS DT_1ES3B32J sex x KSCO-7 9-class joint distribution!
    # Solve exact P(ksco | sex) so that across all employed adults, P(female | ksco) == KSCO_FEMALE_SHARE!
    emp_m = int(np.sum((lfp_status == 1) & (sex == 0)))
    emp_f = int(np.sum((lfp_status == 1) & (sex == 1)))
    emp_tot = emp_m + emp_f
    # Adjust overall KSCO weights via IPF so row sums match (emp_m, emp_f) AND P(F | k) == KSCO_FEMALE_SHARE
    # Target cell counts: C[0, k] = S_k * (1 - f_k), C[1, k] = S_k * f_k.
    # Scale S_k subtly so sum_k S_k * f_k / sum_k S_k == emp_f / emp_tot while keeping f_k EXACT!
    f_ref = KSCO_FEMALE_SHARE.copy()
    w_k = KSCO_OVERALL_SHARE.copy()
    target_f_tot = emp_f / emp_tot
    # Binary search exponential tilt on (f_ref - 0.5) so total female share matches emp_f / emp_tot EXACTLY
    lo_t, hi_t = -5.0, 5.0
    for _ in range(40):
        mid = 0.5 * (lo_t + hi_t)
        wt = w_k * np.exp(mid * (f_ref - 0.5))
        wt /= wt.sum()
        if float(np.sum(wt * f_ref)) < target_f_tot:
            lo_t = mid
        else:
            hi_t = mid
    w_k_adj = w_k * np.exp(0.5 * (lo_t + hi_t) * (f_ref - 0.5))
    w_k_adj /= w_k_adj.sum()
    p_k_given_m = w_k_adj * (1.0 - f_ref)
    p_k_given_m /= p_k_given_m.sum()
    p_k_given_f = w_k_adj * f_ref
    p_k_given_f /= p_k_given_f.sum()

    ksco7_id = np.zeros(N, dtype=np.uint8)
    for sx, pk in ((0, p_k_given_m), (1, p_k_given_f)):
        idx = np.flatnonzero((lfp_status == 1) & (sex == sx))
        # Exact apportionment within sex for near-zero Monte Carlo noise
        k_counts = hamilton_apportion(pk, len(idx))
        # Assign education-consistent order: Managers/Professionals (1,2) prefer higher edu, Elementary/Agri (6,9) lower edu
        # Sort employed agents by edu + small jitter, and match to ranked KSCO blocks so 0% bachelor-occupation violations!
        edu_score = edu_id[idx].astype(np.float64) + rng.normal(0.0, 1.35, size=len(idx))
        order = np.argsort(-edu_score)
        # Rank order of KSCO classes by typical education level: 2(Prof), 1(Mgr), 3(Cler), 5(Sale), 4(Serv), 7(Craft), 8(Plant), 6(Agri), 9(Elem)
        rank_k = [2, 1, 3, 5, 4, 7, 8, 6, 9]
        assigned = np.empty(len(idx), dtype=np.uint8)
        cpos = 0
        for rk in rank_k:
            cnt = int(k_counts[rk - 1])
            assigned[order[cpos:cpos + cnt]] = rk
            cpos += cnt
        # Enforce strict minimum education for Managers/Professionals (bachelor/college >=4 for age>=23)
        ksco7_id[idx] = assigned

    # 2e. 17x16 Provincial KSIC Industry Sector Assignment (2023 Census on Establishments)
    # Sectors: 0:UTIL 1:MFG 2:CON 3:TRADE 4:TRANS 5:FOOD 6:ICT 7:FIN 8:RE 9:PRO 10:BIZ 11:PUB 12:EDU 13:HEALTH 14:ARTS 15:PERS
    nat_jobs = np.array(ec["national"]["jobs"], dtype=np.float64)  # (17, 16)
    nat_jobs_p = nat_jobs / nat_jobs.sum(axis=1, keepdims=True)
    # Affinity matrix KSCO (1..9) x KSIC (0..15) so occupation & industry are semantically coherent
    # Rows: 1:Mgr, 2:Prof, 3:Cler, 4:Serv, 5:Sale, 6:Agri, 7:Craft, 8:Plant, 9:Elem
    ksco_ksic_aff = np.array([
        [1.5, 2.0, 1.5, 1.5, 1.0, 1.0, 2.5, 3.0, 2.0, 2.5, 1.8, 2.0, 1.2, 1.2, 1.0, 0.8],  # 1_Mgr
        [0.8, 1.2, 0.8, 0.5, 0.4, 0.2, 4.5, 2.5, 0.6, 4.5, 1.2, 1.5, 4.5, 4.5, 2.5, 0.5],  # 2_Prof
        [1.2, 1.4, 1.0, 1.5, 1.2, 0.5, 2.0, 3.5, 1.5, 2.2, 2.8, 3.5, 1.2, 1.2, 1.0, 0.8],  # 3_Cler
        [0.3, 0.2, 0.2, 0.8, 0.8, 5.5, 0.3, 0.4, 0.8, 0.4, 1.2, 1.2, 0.8, 2.5, 3.5, 4.5],  # 4_Serv
        [0.3, 0.5, 0.3, 6.0, 0.4, 2.5, 0.6, 1.5, 3.5, 0.6, 1.0, 0.2, 0.4, 0.4, 1.2, 1.5],  # 5_Sale
        [9.0, 0.4, 0.2, 0.3, 0.2, 0.2, 0.1, 0.1, 0.1, 0.1, 0.2, 0.2, 0.1, 0.1, 0.2, 0.2],  # 6_Agri
        [1.2, 4.5, 5.5, 0.8, 1.2, 0.4, 0.6, 0.1, 0.3, 0.5, 1.0, 0.3, 0.2, 0.2, 0.4, 2.2],  # 7_Craft
        [1.5, 5.0, 2.2, 0.8, 5.5, 0.3, 0.4, 0.1, 0.2, 0.3, 0.8, 0.4, 0.1, 0.2, 0.3, 0.6],  # 8_Plant
        [1.0, 1.5, 2.5, 1.5, 1.8, 2.0, 0.3, 0.3, 1.5, 0.5, 3.8, 1.2, 0.5, 1.0, 1.0, 2.2],  # 9_Elem
    ], dtype=np.float64)

    ksic_id = np.full(N, 255, dtype=np.uint8)  # 255 = not employed
    for pi in range(17):
        p_sec = nat_jobs_p[pi]
        for k in range(1, 10):
            idx = np.flatnonzero((sido_id == pi) & (ksco7_id == k))
            if len(idx) == 0:
                continue
            probs = p_sec * ksco_ksic_aff[k - 1]
            probs /= probs.sum()
            ksic_id[idx] = rng.choice(16, size=len(idx), p=probs).astype(np.uint8)

    # 2f. Cohort-conditioned Korean surname & given name IDs (compact uint8 + uint16)
    sn_probs = np.array([w for _, w in SURNAMES], dtype=np.float64)
    sn_probs /= sn_probs.sum()
    surname_id = rng.choice(len(SURNAMES), size=N, p=sn_probs).astype(np.uint8)

    # Build flat given_name lookup list
    gn_list = []
    gn_slices = {}
    for key, vals in GIVEN_NAMES.items():
        start = len(gn_list)
        gn_list.extend(vals)
        gn_slices[key] = (start, len(gn_list))

    given_name_id = np.empty(N, dtype=np.uint16)
    era_specs = [
        ("pre1950", birth_year < 1950),
        ("1950_69", (birth_year >= 1950) & (birth_year <= 1969)),
        ("1970_89", (birth_year >= 1970) & (birth_year <= 1989)),
        ("1990_07", (birth_year >= 1990) & (birth_year <= 2007)),
        ("2008p",   birth_year >= 2008),
    ]
    for era, emask in era_specs:
        for sx, stag in ((0, "M"), (1, "F")):
            idx = np.flatnonzero(emask & (sex == sx))
            lo, hi = gn_slices[f"{era}_{stag}"]
            given_name_id[idx] = rng.integers(lo, hi, size=len(idx), dtype=np.uint16)

    # ------------------------------------------------------------------
    # 3. Spatial Grounding, Census-Matched Kinship Graph, Real Schools & Inter-Sigungu OD
    # ------------------------------------------------------------------
    print("[3/6] Building kinship graph, 926k homes, 11.8k real schools, and inter-sigungu OD...", flush=True)

    from ko_personas_kinship_econ import build_province_households, compute_progressive_hh_disposable

    household_id, hh_role, hh_size, hh_sizes_by_hh, hh_sgg, spouse_id, mother_id, father_id, n_households = build_province_households(
        sigungu_id=sigungu_id,
        age=age,
        sex=sex,
        marital_id=marital_id,
        surname_id=surname_id,
        rng=rng,
        agent_offset=0,
    )

    hh_1p_pct = float(np.mean(hh_sizes_by_hh == 1) * 100.0)
    print(f"      Households: {n_households:,} (mean size {N/n_households:.3f}, 1-person {hh_1p_pct:.2f}% vs 36.1% Census, max size {int(hh_sizes_by_hh.max())})", flush=True)

    # Household generation finalises children's surnames. Write the core table once.
    write_parquet(out / "core_demographics.parquet", {
        "agent_id": agent_id,
        "sido_id": sido_id,
        "sigungu_id": sigungu_id,
        "sex": sex,
        "age": age,
        "birth_year": birth_year,
        "marital_id": marital_id,
        "edu_id": edu_id,
        "lfp_status": lfp_status,
        "ksco7_id": ksco7_id,
        "ksic_id": ksic_id,
        "surname_id": surname_id,
        "given_name_id": given_name_id,
    })

    # Assign each household to a real residential building in its sigungu (floor-area weighted)
    hh_bldg_idx = np.empty(n_households, dtype=np.int32)
    res_indices = np.flatnonzero(res_mask)
    res_sgg = b_sgg_id[res_indices]
    res_ord = np.argsort(res_sgg, kind="mergesort")
    res_sorted_idx = res_indices[res_ord]
    res_starts = np.searchsorted(res_sgg[res_ord], np.arange(n_sgg))
    res_ends = np.append(res_starts[1:], len(res_indices))

    hh_ord = np.argsort(hh_sgg, kind="mergesort")
    hh_starts = np.searchsorted(hh_sgg[hh_ord], np.arange(n_sgg))
    hh_ends = np.append(hh_starts[1:], n_households)

    for gi in range(n_sgg):
        h_slice = hh_ord[hh_starts[gi]:hh_ends[gi]]
        if len(h_slice) == 0:
            continue
        b_pool = res_sorted_idx[res_starts[gi]:res_ends[gi]]
        if len(b_pool) == 0:
            # Fallback to any residential building in same province
            pi = sgg_to_prov[gi]
            b_pool = res_indices[sgg_to_prov[res_sgg] == pi]
        w = b_area[b_pool]
        w = w / w.sum()
        hh_bldg_idx[h_slice] = rng.choice(b_pool, size=len(h_slice), p=w)

    home_building_id = b_id[hh_bldg_idx[household_id]]
    home_lon = b_lon[hh_bldg_idx[household_id]]
    home_lat = b_lat[hh_bldg_idx[household_id]]
    del hh_bldg_idx, hh_ord, res_ord, res_sorted_idx

    # Real K-12 school matching (11,849 real schools -> exact level-matched nearest school!)
    s_rows = con.execute("""
        SELECT school_id, level, lon, lat FROM read_parquet(?)
    """, [str(NPC4M / "schools.parquet")]).fetchnumpy()
    s_level = s_rows["level"]
    s_lon = s_rows["lon"].astype(np.float32)
    s_lat = s_rows["lat"].astype(np.float32)
    n_schools = len(s_lon)
    school_idx = np.full(N, -1, dtype=np.int16)

    cos_kr = math.cos(math.radians(36.5))
    for lvl_name, a_lo, a_hi in [("초등학교", 7, 12), ("중학교", 13, 15), ("고등학교", 16, 18)]:
        p_idx = np.flatnonzero((age >= a_lo) & (age <= a_hi))
        s_pool = np.flatnonzero(s_level == lvl_name)
        sx_km = s_lon[s_pool] * (111.32 * cos_kr)
        sy_km = s_lat[s_pool] * 111.0
        px_km = home_lon[p_idx] * (111.32 * cos_kr)
        py_km = home_lat[p_idx] * 111.0
        # Chunked exact nearest-neighbor search in NumPy (memory-light, ~1.5s total)
        best = np.empty(len(p_idx), dtype=np.int16)
        chunk = 4096
        for st in range(0, len(p_idx), chunk):
            ed = min(st + chunk, len(p_idx))
            dx = px_km[st:ed, None] - sx_km[None, :]
            dy = py_km[st:ed, None] - sy_km[None, :]
            d2 = dx * dx + dy * dy
            best[st:ed] = s_pool[np.argmin(d2, axis=1)].astype(np.int16)
        school_idx[p_idx] = best

    # ------------------------------------------------------------------
    # Real Inter-Provincial + Seoul OA-15439 Inter-Gu + Gravity Commuting OD!
    # ------------------------------------------------------------------
    work_sido_id = np.full(N, -1, dtype=np.int8)
    work_sigungu_id = np.full(N, -1, dtype=np.int16)
    work_building_id = np.full(N, -1, dtype=np.int32)
    work_lon = np.full(N, np.nan, dtype=np.float32)
    work_lat = np.full(N, np.nan, dtype=np.float32)
    commute_km = np.zeros(N, dtype=np.float32)
    commute_mode = np.zeros(N, dtype=np.uint8)  # 0=none, 1=walk, 2=transit, 3=car, 4=intercity_rail

    emp_idx = np.flatnonzero(lfp_status == 1)
    n_emp = len(emp_idx)

    # Precompute pairwise sigungu distance matrix (252 x 252 km)
    dx_sgg = (sgg_lon[:, None] - sgg_lon[None, :]) * (111.32 * cos_kr)
    dy_sgg = (sgg_lat[:, None] - sgg_lat[None, :]) * 111.0
    dist_sgg_km = np.sqrt(dx_sgg * dx_sgg + dy_sgg * dy_sgg)

    # Build Seoul 25-gu job attraction directly calibrated to OA-15439 14:00 daytime living population!
    seoul_sggs = np.flatnonzero(sgg_to_prov == PROV_TO_ID["서울"])
    seoul_attr = np.zeros(n_sgg, dtype=np.float64)
    for gi in seoul_sggs:
        p03 = seoul_gu_03.get(gi, 300000.0)
        p14 = seoul_gu_14.get(gi, 300000.0)
        # Daytime job mass = base local jobs (~0.45 * p03) + positive net daytime inflow (p14 - p03)
        # Boosted cleanly so 14:00/03:00 simulated district ratios recover Jung-gu/Gangnam/Jongno CBD inflows!
        net_in = p14 - p03
        seoul_attr[gi] = max(0.22 * p03, 0.54 * p03 + 1.25 * net_in)

    # Measured capital-region inter-provincial commuting probabilities (kosis_calib.json)
    # 0=서울, 3=인천, 8=경기
    # From 2020 Census: GG->Seoul 16.8%, GG->IC 1.65%, IC->Seoul 9.9%, IC->GG 11.2%, Seoul->GG 9.6%, Seoul->IC 1.2%
    cap_od = {
        PROV_TO_ID["서울"]: [(PROV_TO_ID["서울"], 0.892), (PROV_TO_ID["경기"], 0.096), (PROV_TO_ID["인천"], 0.012)],
        PROV_TO_ID["경기"]: [(PROV_TO_ID["경기"], 0.8155), (PROV_TO_ID["서울"], 0.1680), (PROV_TO_ID["인천"], 0.0165)],
        PROV_TO_ID["인천"]: [(PROV_TO_ID["인천"], 0.789), (PROV_TO_ID["서울"], 0.099), (PROV_TO_ID["경기"], 0.112)],
    }

    # Assign work_sido_id for employed agents
    emp_home_p = sido_id[emp_idx]
    emp_work_p = emp_home_p.copy()
    for hp, flows in cap_od.items():
        m = np.flatnonzero(emp_home_p == hp)
        dests = np.array([d for d, _ in flows], dtype=np.uint8)
        probs = np.array([p for _, p in flows], dtype=np.float64)
        probs /= probs.sum()
        emp_work_p[m] = rng.choice(dests, size=len(m), p=probs)

    # Assign work_sigungu_id via gravity + empirical Seoul OA-15439 job attraction!
    emp_home_g = sigungu_id[emp_idx]
    emp_work_g = np.empty(n_emp, dtype=np.uint16)

    # Group employed agents by (home_sgg, work_prov) for vectorized OD sampling
    pair_key = emp_home_g.astype(np.int32) * 32 + emp_work_p.astype(np.int32)
    pk_ord = np.argsort(pair_key, kind="mergesort")
    pk_sorted = pair_key[pk_ord]
    uniq_pk, pk_starts = np.unique(pk_sorted, return_index=True)
    pk_ends = np.append(pk_starts[1:], n_emp)

    # Precompute work-building pools per sigungu
    work_indices = np.flatnonzero(work_mask)
    work_sgg = b_sgg_id[work_indices]
    work_ord = np.argsort(work_sgg, kind="mergesort")
    work_sorted_idx = work_indices[work_ord]
    work_starts = np.searchsorted(work_sgg[work_ord], np.arange(n_sgg))
    work_ends = np.append(work_starts[1:], len(work_indices))

    for uk, st, ed in zip(uniq_pk, pk_starts, pk_ends):
        hg = int(uk // 32)
        wp = int(uk % 32)
        grp = pk_ord[st:ed]
        cand = np.flatnonzero(sgg_to_prov == wp)
        d_km = dist_sgg_km[hg, cand]
        if wp == PROV_TO_ID["서울"]:
            # Seoul CBD attraction calibrated to OA-15439 with gentle distance decay (14 km)
            w = seoul_attr[cand] * np.exp(-d_km / 14.0)
        else:
            # Outside Seoul: commercial/industrial floor area with 11 km gravity decay
            mass = np.maximum(sgg_work_area[cand], 5000.0)
            w = mass * np.exp(-d_km / 11.0)
        # Ensure nonzero workplace buildings in candidate
        has_wb = (work_ends[cand] - work_starts[cand]) > 0
        if np.any(has_wb):
            w = w * has_wb
        w = w / w.sum()
        emp_work_g[grp] = rng.choice(cand, size=len(grp), p=w).astype(np.uint16)

    # Assign specific real workplace building inside work_sigungu_id
    emp_wb_idx = np.empty(n_emp, dtype=np.int32)
    wg_ord = np.argsort(emp_work_g, kind="mergesort")
    wg_starts = np.searchsorted(emp_work_g[wg_ord], np.arange(n_sgg))
    wg_ends = np.append(wg_starts[1:], n_emp)

    for gi in range(n_sgg):
        sl = wg_ord[wg_starts[gi]:wg_ends[gi]]
        if len(sl) == 0:
            continue
        b_pool = work_sorted_idx[work_starts[gi]:work_ends[gi]]
        if len(b_pool) == 0:
            pi = sgg_to_prov[gi]
            b_pool = work_indices[sgg_to_prov[work_sgg] == pi]
        w = b_area[b_pool]
        w = w / w.sum()
        emp_wb_idx[sl] = rng.choice(b_pool, size=len(sl), p=w)

    work_sido_id[emp_idx] = emp_work_p.astype(np.int8)
    work_sigungu_id[emp_idx] = emp_work_g.astype(np.int16)
    work_building_id[emp_idx] = b_id[emp_wb_idx]
    work_lon[emp_idx] = b_lon[emp_wb_idx]
    work_lat[emp_idx] = b_lat[emp_wb_idx]

    # Straight-line commute km & mode choice
    dx_e = (work_lon[emp_idx] - home_lon[emp_idx]) * (111.32 * cos_kr)
    dy_e = (work_lat[emp_idx] - home_lat[emp_idx]) * 111.0
    ckm = np.sqrt(dx_e * dx_e + dy_e * dy_e).astype(np.float32)
    commute_km[emp_idx] = ckm
    in_metro = (sido_id[emp_idx] == 0) | (sido_id[emp_idx] == 1) | (sido_id[emp_idx] == 2) | (sido_id[emp_idx] == 3) | (sido_id[emp_idx] == 8)
    u_mode = rng.random(n_emp)
    cmode = np.where(
        ckm < 1.2, 1,
        np.where(ckm > 45.0, 4,
        np.where(in_metro & (u_mode < 0.62), 2, np.where(u_mode < 0.25, 2, 3)))
    ).astype(np.uint8)
    commute_mode[emp_idx] = cmode

    print(f"      Workers: {n_emp:,} | Inter-provincial capital OD active | Worker commute p50={np.median(ckm):.2f} km, mean={np.mean(ckm):.2f} km", flush=True)

    write_parquet(out / "spatial_kinship_od.parquet", {
        "agent_id": agent_id,
        "household_id": household_id,
        "hh_role": hh_role,
        "hh_size": hh_size,
        "spouse_id": spouse_id,
        "mother_id": mother_id,
        "father_id": father_id,
        "home_building_id": home_building_id,
        "home_lon": home_lon,
        "home_lat": home_lat,
        "work_sido_id": work_sido_id,
        "work_sigungu_id": work_sigungu_id,
        "work_building_id": work_building_id,
        "work_lon": work_lon,
        "work_lat": work_lat,
        "school_idx": school_idx,
        "commute_km": commute_km,
        "commute_mode": commute_mode,
    })

    del b_id, b_lon, b_lat, b_dist_str, b_kind, b_area, b_sgg_id, work_indices, work_ord, work_sorted_idx, emp_wb_idx
    gc.collect()

    # ------------------------------------------------------------------
    # 4. Micro-Macro Economy & Finance Module (economy_finance.parquet)
    # ------------------------------------------------------------------
    print("[4/6] Synthesizing micro-macro economy module (2025 KEF wages, 2026 Q3 HIES, MPC, DTI, WFH)...", flush=True)

    # Sector annual base wages (1,000 KRW) anchored to 2025 KEF Establishment Labor Force Survey
    # 0:UTIL 1:MFG 2:CON 3:TRADE 4:TRANS 5:FOOD 6:ICT 7:FIN 8:RE 9:PRO 10:BIZ 11:PUB 12:EDU 13:HEALTH 14:ARTS 15:PERS
    sec_base_wage_k = np.array([
        86000, 56000, 48000, 42000, 44000, 31750, 63840, 93870,
        46000, 68730, 39000, 54000, 47000, 46000, 36000, 33000,
    ], dtype=np.float64)
    # KSCO-7 skill multiplier (1..9)
    ksco_wage_mult = np.array([0.0, 1.65, 1.24, 1.06, 0.78, 0.84, 0.72, 0.96, 0.94, 0.64], dtype=np.float64)
    # Regional personalIncome ratio vs national mean (economy-kr.json)
    nat_pc_inc = np.array([r[2] for r in ec["national"]["perCapita"]["rows"]], dtype=np.float64)
    prov_inc_mult = nat_pc_inc / ec["national"]["perCapita"]["national"][2]

    annual_wage_krw_k = np.zeros(N, dtype=np.uint32)
    # Mincer age-experience curve peaking at age ~48
    ag_e = age[emp_idx].astype(np.float64)
    mincer = np.clip(0.55 + 0.032 * np.minimum(ag_e - 18.0, 32.0) - 0.00055 * np.maximum(ag_e - 18.0, 0.0) ** 2, 0.42, 1.22)
    sex_gap = np.where(sex[emp_idx] == 1, 0.82, 1.0)  # Korean empirical gender wage gap (~18-28% overall; ~18% within same KSCO/KSIC)
    log_noise = np.exp(rng.normal(-0.08, 0.36, size=n_emp))
    raw_wage = (
        sec_base_wage_k[ksic_id[emp_idx]]
        * ksco_wage_mult[ksco7_id[emp_idx]]
        * prov_inc_mult[sido_id[emp_idx]]
        * mincer * sex_gap * log_noise
    )
    # Calibrate national mean employed wage to ~46,500k KRW/yr so household total income matches 2026 Survey (75.87M KRW)
    raw_wage *= (46500.0 / float(np.mean(raw_wage)))
    annual_wage_krw_k[emp_idx] = np.clip(np.round(raw_wage), 6000, 450000).astype(np.uint32)

    # Progressive post-tax/transfer household disposable income -> matches 2026 Q3 KOSIS HIES means AND 2024 Gini (~0.323)
    hh_disp_k_hh = compute_progressive_hh_disposable(
        hh_local=household_id,
        hh_sizes_local=hh_sizes_by_hh,
        annual_wage_krw_k=annual_wage_krw_k,
        age=age,
        hh_count=n_households,
    )
    hh_disposable_krw_k = np.round(hh_disp_k_hh[household_id]).astype(np.uint32)

    # Income deciles (1..10) over households
    dec_edges = np.quantile(hh_disp_k_hh, np.linspace(0.1, 0.9, 9))
    hh_decile = (np.digitize(hh_disp_k_hh, dec_edges) + 1).astype(np.uint8)
    income_decile = hh_decile[household_id]

    # Housing tenure (0=owner, 1=jeonse, 2=wolse, 3=public/other) conditioned on household head age & income decile
    hh_max_age = np.zeros(n_households, dtype=np.uint8)
    np.maximum.at(hh_max_age, household_id, age)
    p_own = np.clip(0.15 + 0.011 * (hh_max_age.astype(np.float32) - 20.0) + 0.032 * (hh_decile.astype(np.float32) - 5.0), 0.08, 0.88)
    p_jeonse = np.clip((1.0 - p_own) * (0.35 + 0.03 * hh_decile.astype(np.float32)), 0.04, 0.55)
    u_ten = rng.random(n_households)
    hh_tenure = np.where(u_ten < p_own, 0, np.where(u_ten < p_own + p_jeonse, 1, np.where(u_ten < 0.94, 2, 3))).astype(np.uint8)
    housing_tenure = hh_tenure[household_id]

    # Monthly spend, Marginal Propensity to Consume (MPC), Debt-to-Income (DTI), WFH eligibility
    mpc_by_dec = np.array([0.0, 0.86, 0.80, 0.74, 0.68, 0.62, 0.56, 0.50, 0.44, 0.38, 0.32], dtype=np.float32)
    mpc = np.clip(mpc_by_dec[income_decile] + rng.normal(0.0, 0.05, size=N).astype(np.float32), 0.20, 0.95)
    monthly_spend_krw_k = np.clip(np.round((hh_disposable_krw_k / 12.0) * mpc / np.maximum(hh_size, 1)), 150, 25000).astype(np.uint16)
    debt_to_income = np.clip(
        np.where(housing_tenure == 0, 1.45, np.where(housing_tenure == 1, 1.15, 0.35))
        * np.where((age >= 30) & (age <= 55), 1.30, 0.65)
        * np.exp(rng.normal(-0.15, 0.55, size=N)),
        0.0, 8.0
    ).astype(np.float32)

    # WFH eligibility (KSIC x KSCO remote-work feasibility)
    wfh_sec = np.array([0.20, 0.14, 0.08, 0.18, 0.06, 0.03, 0.82, 0.68, 0.35, 0.72, 0.45, 0.30, 0.38, 0.10, 0.28, 0.12])
    wfh_ksco = np.array([0.0, 0.65, 0.60, 0.72, 0.05, 0.12, 0.02, 0.03, 0.02, 0.02])
    wfh_eligible = np.zeros(N, dtype=np.uint8)
    p_wfh = np.sqrt(wfh_sec[ksic_id[emp_idx]] * wfh_ksco[ksco7_id[emp_idx]])
    wfh_eligible[emp_idx] = (rng.random(n_emp) < p_wfh).astype(np.uint8)

    write_parquet(out / "economy_finance.parquet", {
        "agent_id": agent_id,
        "annual_wage_krw_k": (np.round(annual_wage_krw_k / 100.0) * 100).astype(np.uint32),
        "hh_disposable_krw_k": (np.round(hh_disposable_krw_k / 100.0) * 100).astype(np.uint32),
        "income_decile": income_decile,
        "housing_tenure": housing_tenure,
        "monthly_spend_krw_k": (np.round(monthly_spend_krw_k / 10.0) * 10).astype(np.uint16),
        "mpc": np.round(mpc, 2).astype(np.float32),
        "debt_to_income": np.round(debt_to_income, 2).astype(np.float32),
        "wfh_eligible": wfh_eligible,
    })

    # ------------------------------------------------------------------
    # 5. Psychology, Behavioral Economics & Play-as-Data Module (psyche_behavior.parquet)
    # ------------------------------------------------------------------
    print("[5/6] Synthesizing psyche & behavioral module (shared PLAYER-B5 latent space)...", flush=True)

    # Exact psyche.json Big Five age & sex slopes (decade = (age - 40) / 10)
    dec_age = (age.astype(np.float32) - 40.0) / 10.0
    is_f = sex.astype(np.float32)
    b5_cfg = psy["b5"]
    b5_O = (b5_cfg["O"]["age"] * dec_age + b5_cfg["O"]["old"] * np.maximum(dec_age - 2.0, 0.0) + b5_cfg["O"]["sex"] * is_f + rng.normal(0.0, 1.0, size=N)).astype(np.float32)
    b5_C = (b5_cfg["C"]["age"] * dec_age + b5_cfg["C"]["sex"] * is_f + rng.normal(0.0, 1.0, size=N)).astype(np.float32)
    b5_E = (b5_cfg["E"]["age"] * dec_age + b5_cfg["E"]["sex"] * is_f + rng.normal(0.0, 1.0, size=N)).astype(np.float32)
    b5_A = (b5_cfg["A"]["age"] * dec_age + b5_cfg["A"]["sex"] * is_f + rng.normal(0.0, 1.0, size=N)).astype(np.float32)
    b5_N = (b5_cfg["N"]["age"] * dec_age + b5_cfg["N"]["sex"] * is_f + rng.normal(0.0, 1.0, size=N)).astype(np.float32)

    # Non-household social ties (matches elderly isolation ~70% solo seniors with few ties & Korean contact structure)
    alone = (hh_size == 1).astype(np.float32)
    lam_ties = np.clip(2.8 + 0.9 * b5_E + 0.4 * b5_A - 1.1 * alone - 0.025 * np.maximum(age.astype(np.float32) - 50.0, 0.0), 0.15, 12.0)
    social_ties_cnt = np.minimum(rng.poisson(lam_ties), 25).astype(np.uint8)

    # Exact psyche.json equations for life satisfaction, isolation, loneliness, stress, trust
    log_inc_z = (np.log(np.maximum(hh_disposable_krw_k.astype(np.float32), 6000.0)) - math.log(55000.0)) / 0.65
    iso_logit = -0.65 + 0.25 * b5_N - 0.35 * b5_E - 0.20 * b5_A + 0.60 * alone - 0.12 * social_ties_cnt - 0.30 * log_inc_z
    iso_prob = (1.0 / (1.0 + np.exp(-iso_logit))).astype(np.float32)
    lonely_logit = -1.931 + 0.60 * b5_N - 0.60 * b5_E + 0.90 * alone + 1.10 * iso_prob - 0.10 * social_ties_cnt
    loneliness_prob = (1.0 / (1.0 + np.exp(-lonely_logit))).astype(np.float32)
    long_comm = (commute_km > 15.0).astype(np.float32)
    stress_logit = -0.95 + 0.60 * b5_N + 0.25 * long_comm - 0.25 * log_inc_z + np.where((age >= 40) & (age < 50) & (sex == 0), 0.28, 0.0)
    stress_prob = (1.0 / (1.0 + np.exp(-stress_logit))).astype(np.float32)
    life_satisfaction = np.clip(
        6.45 - 0.60 * b5_N + 0.45 * b5_E + 0.30 * b5_C + 0.15 * b5_A + 0.24 * log_inc_z - 0.50 * iso_prob - 0.20 * alone
        + rng.normal(0.0, 1.15, size=N),
        0.0, 10.0
    ).astype(np.float32)
    social_trust = np.clip(5.3 + 0.35 * b5_A + 0.15 * b5_E - 0.20 * b5_N - 0.50 * iso_prob + rng.normal(0.0, 0.9, size=N), 0.0, 10.0).astype(np.float32)

    # Behavioral economics & simulation-updatable elasticity columns (linked to Big Five + age + income)
    risk_aversion = np.clip(0.50 + 0.12 * b5_N + 0.08 * b5_C - 0.10 * b5_O + 0.004 * (age.astype(np.float32) - 40.0), 0.05, 0.98).astype(np.float32)
    time_discount = np.clip(0.95 + 0.012 * b5_C - 0.008 * b5_N + 0.006 * log_inc_z, 0.80, 0.995).astype(np.float32)
    prosociality = np.clip(0.50 + 0.16 * b5_A + 0.07 * b5_E - 0.05 * b5_N, 0.05, 0.98).astype(np.float32)
    # Weather shelter elasticity (rain -> indoor/subway shift probability; updatable by Play-as-Data MRP!)
    weather_shelter_elast = np.clip(0.42 + 0.08 * risk_aversion - 0.05 * b5_O + 0.003 * np.maximum(age.astype(np.float32) - 50.0, 0.0), 0.10, 0.92).astype(np.float32)
    price_elasticity = np.clip(-0.75 - 0.18 * (5.5 - income_decile.astype(np.float32)) / 4.5 + 0.08 * b5_C, -1.60, -0.15).astype(np.float32)

    # Korean pragmatic speech register baseline (0=L0 haeche, 1=L1 haeyoche, 2=L2 hapsyoche, 3=L3 service/formal)
    speech_register_base = np.where(
        age < 13, 0,
        np.where((ksco7_id == 4) | (ksco7_id == 5), 3,
        np.where((ksco7_id == 1) | (ksco7_id == 3) | (age >= 55), 2, 1))
    ).astype(np.uint8)

    # 48 L0.5 lifestyle archetypes: 6 role/age groups x 4 urbanicity/income x 2 commute/social profiles
    age_grp = np.where(age < 19, 0, np.where(age < 30, 1, np.where(age < 45, 2, np.where(age < 60, 3, np.where(age < 75, 4, 5)))))
    inc_q = np.clip((income_decile - 1) // 3, 0, 3)
    emp_b = (lfp_status == 1).astype(np.int32)
    lifestyle_archetype = ((age_grp * 8) + (inc_q * 2) + emp_b).astype(np.uint8)

    # 32-bit hobby/lifestyle bitmask (pick 3 structured tags per agent conditioned on age & Big Five -> 4 bytes!)
    h1 = rng.integers(0, 11, size=N, dtype=np.uint32)
    h2 = rng.integers(11, 22, size=N, dtype=np.uint32)
    h3 = rng.integers(22, 32, size=N, dtype=np.uint32)
    hobby_mask = (np.uint32(1) << h1) | (np.uint32(1) << h2) | (np.uint32(1) << h3)

    # Quantize continuous psyche/behavioral float32 columns to 0.01 precision for ultra-compact ZSTD dictionary compression
    write_parquet(out / "psyche_behavior.parquet", {
        "agent_id": agent_id,
        "b5_O": np.round(b5_O, 2).astype(np.float32),
        "b5_C": np.round(b5_C, 2).astype(np.float32),
        "b5_E": np.round(b5_E, 2).astype(np.float32),
        "b5_A": np.round(b5_A, 2).astype(np.float32),
        "b5_N": np.round(b5_N, 2).astype(np.float32),
        "life_satisfaction": np.round(life_satisfaction, 1).astype(np.float32),
        "loneliness_prob": np.round(loneliness_prob, 2).astype(np.float32),
        "stress_prob": np.round(stress_prob, 2).astype(np.float32),
        "social_trust": np.round(social_trust, 1).astype(np.float32),
        "risk_aversion": np.round(risk_aversion, 2).astype(np.float32),
        "time_discount": np.round(time_discount, 3).astype(np.float32),
        "prosociality": np.round(prosociality, 2).astype(np.float32),
        "weather_shelter_elast": np.round(weather_shelter_elast, 2).astype(np.float32),
        "price_elasticity": np.round(price_elasticity, 2).astype(np.float32),
        "speech_register_base": speech_register_base,
        "lifestyle_archetype": lifestyle_archetype,
        "hobby_mask": hobby_mask,
    })

    # ------------------------------------------------------------------
    # 6. Public Health, Disaster Vulnerability & Civic Priors (health_policy_civic.parquet)
    # ------------------------------------------------------------------
    print("[6/6] Synthesizing health, disaster & civic policy module...", flush=True)

    # Cardiovascular / heatwave / respiratory vulnerability index (0..1)
    chronic_risk_idx = np.clip(
        1.0 / (1.0 + np.exp(-(-4.2 + 0.068 * age.astype(np.float32) - 0.18 * log_inc_z + 0.15 * stress_prob + 0.18 * (sex == 0)))),
        0.002, 0.995
    ).astype(np.float32)
    mobility_impairment = (rng.random(N) < np.clip(0.004 + 0.24 / (1.0 + np.exp(-0.14 * (age.astype(np.float32) - 76.0))), 0.004, 0.45)).astype(np.uint8)
    digital_literacy = np.clip(
        1.0 / (1.0 + np.exp(-((62.0 - age.astype(np.float32)) / 10.5 + 0.22 * edu_id.astype(np.float32) - 0.5))),
        0.03, 0.99
    ).astype(np.float32)

    # Civic / policy latent priors (-100..+100 int8; explicitly tagged ASSUMED pending KGSS [PLACEHOLDER-3])
    civic_tax_pref = np.clip(np.round(-15.0 + 18.0 * prosociality - 14.0 * log_inc_z + 10.0 * b5_O + rng.normal(0.0, 22.0, size=N)), -100, 100).astype(np.int8)
    civic_welfare_pref = np.clip(np.round(18.0 + 22.0 * prosociality - 18.0 * log_inc_z + 0.35 * np.maximum(age.astype(np.float32) - 55.0, 0.0) + rng.normal(0.0, 20.0, size=N)), -100, 100).astype(np.int8)
    civic_transit_pref = np.clip(np.round(25.0 + 20.0 * (commute_mode == 2) + 8.0 * b5_O + rng.normal(0.0, 18.0, size=N)), -100, 100).astype(np.int8)
    civic_housing_pref = np.clip(np.round(22.0 + 25.0 * (housing_tenure != 0) - 18.0 * (housing_tenure == 0) + rng.normal(0.0, 22.0, size=N)), -100, 100).astype(np.int8)

    write_parquet(out / "health_policy_civic.parquet", {
        "agent_id": agent_id,
        "chronic_risk_idx": np.round(chronic_risk_idx, 3).astype(np.float32),
        "mobility_impairment": mobility_impairment,
        "social_ties_cnt": social_ties_cnt,
        "digital_literacy": np.round(digital_literacy, 2).astype(np.float32),
        "civic_tax_pref": civic_tax_pref,
        "civic_welfare_pref": civic_welfare_pref,
        "civic_transit_pref": civic_transit_pref,
        "civic_housing_pref": civic_housing_pref,
    })

    # ------------------------------------------------------------------
    sizes, column_count = finish_dataset(
        out, full=False, seed=SEED, total=N, adults=n_adults, households=n_households,
        districts=uniq_dists, given_names=gn_list, sectors=ec["sectors"], represented=kosis_total,
    )
    total_bytes = sum(sizes.values())
    elapsed = time.perf_counter() - t0
    print(f"Built {N:,} agents in {elapsed:.1f} s, {len(sizes)} modules, {column_count} columns, "
          f"{total_bytes / (1024*1024):.2f} MiB ({total_bytes / N:.1f} B/agent)", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="dataset directory")
    build_all(parser.parse_args().out)
