#!/usr/bin/env python3
"""
KO-Personas-Full-51M Builder (Exact 1:1 National Synthetic Population of South Korea)
===================================================================================
Stream 17 provinces of synthetic agents with one row per person in the
end-of-2024 registration totals. Individuals and relationships are estimates.

Keyed globally by `agent_id` (uint32, 0..51,217,220), `household_id` (int32),
and global `spouse_id`/`mother_id`/`father_id` (int32).
Seed 20265121.
"""
import argparse
from contextlib import ExitStack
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
    GIVEN_NAMES, NPC4M, PROVS, ROOT, SURNAMES, finish_dataset, staged_dataset, write_json,
)

DEFAULT_OUT = ROOT / "data" / "ko-personas-51m"
SEED = 20265121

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

KSCO_OVERALL_SHARE = np.array([0.016, 0.228, 0.176, 0.118, 0.094, 0.052, 0.082, 0.101, 0.133], dtype=np.float64)
KSCO_FEMALE_SHARE = np.array([0.188, 0.483, 0.528, 0.691, 0.525, 0.379, 0.111, 0.097, 0.514], dtype=np.float64)
KOSIS_LFP_BANDS = [
    (19, 29, 0.452, 0.490),
    (30, 39, 0.895, 0.757),
    (40, 49, 0.922, 0.708),
    (50, 59, 0.887, 0.694),
    (60, 100, 0.578, 0.410),
]
KOSIS_MARITAL_TARGET = {
    0: np.array([0.3287, 0.5830, 0.0883]),
    1: np.array([0.2351, 0.5690, 0.1959]),
}


def hamilton_apportion(values: np.ndarray, total_int: int) -> np.ndarray:
    vals = np.asarray(values, dtype=np.float64)
    scaled = vals * (total_int / vals.sum())
    floors = np.floor(scaled).astype(np.int64)
    rem = total_int - int(floors.sum())
    if rem > 0:
        idx = np.argsort(-(scaled - floors))[:rem]
        floors[idx] += 1
    return floors


def build_full_51m(out=DEFAULT_OUT):
    with staged_dataset(out) as stage, ExitStack() as files:
        _build(stage, files)


def _build(out, files):
    t0 = time.perf_counter()
    print("=== Streaming Build: KO-Personas-Full-51M (Exact 1:1 South Korea = 51,217,221) ===", flush=True)

    kt = json.loads((ROOT / "research/seoulsim/data/korea-targets.json").read_text(encoding="utf-8"))
    ec = json.loads((ROOT / "research/seoulsim/data/economy-kr.json").read_text(encoding="utf-8"))
    kc = json.loads((ROOT / "research/nationsim/data/kosis_calib.json").read_text(encoding="utf-8"))
    lp = json.loads((ROOT / "research/seoulsim/data/living-pop-gu-2025.json").read_text(encoding="utf-8"))
    psy = json.loads((ROOT / "public/data/npc/psyche.json").read_text(encoding="utf-8"))

    reg = kt["ageStructure"]["registration2024"]
    kosis_3d = np.stack([
        np.round(np.array(reg["male"], dtype=np.float64)).astype(np.int64),
        np.round(np.array(reg["female"], dtype=np.float64)).astype(np.int64),
    ], axis=1)  # (17, 2, 21) exact integer counts!
    N_TOTAL = int(kosis_3d.sum())
    print(f"Exact 1:1 MOIS DT_1B04005N total = {N_TOTAL:,} residents across 17 provinces", flush=True)

    # Pre-load shared compact building & school tables (~45 MB RAM total)
    con = duckdb.connect()
    b_rows = con.execute("SELECT building_id, lon, lat, district, kind, floor_area_est_m2 FROM read_parquet(?)", [str(NPC4M / "buildings.parquet")]).fetchnumpy()
    b_id = b_rows["building_id"].astype(np.int32)
    b_lon = b_rows["lon"].astype(np.float32)
    b_lat = b_rows["lat"].astype(np.float32)
    b_dist_str = b_rows["district"]
    b_kind = b_rows["kind"].astype(np.uint8)
    b_area = np.maximum(b_rows["floor_area_est_m2"].astype(np.float64), 30.0)
    del b_rows

    uniq_dists, b_sgg_id = np.unique(b_dist_str, return_inverse=True)
    n_sgg = len(uniq_dists)
    dist_to_sgg = {str(d): i for i, d in enumerate(uniq_dists)}
    sgg_to_prov = np.array([PROV_TO_ID[BLDG_PREFIX_TO_PROV[str(d).split("-")[0]]] for d in uniq_dists], dtype=np.uint8)

    res_mask = (b_kind == 1) | (b_kind == 2)
    work_mask = (b_kind == 3) | (b_kind == 6) | (b_kind == 7)
    sgg_res_area = np.bincount(b_sgg_id[res_mask], weights=b_area[res_mask], minlength=n_sgg)
    sgg_work_area = np.bincount(b_sgg_id[work_mask], weights=b_area[work_mask], minlength=n_sgg)
    sgg_lon = np.bincount(b_sgg_id, weights=b_lon, minlength=n_sgg) / np.maximum(np.bincount(b_sgg_id, minlength=n_sgg), 1)
    sgg_lat = np.bincount(b_sgg_id, weights=b_lat, minlength=n_sgg) / np.maximum(np.bincount(b_sgg_id, minlength=n_sgg), 1)

    kc_sgg_pop = {}
    for row in kc["sgg"]:
        for pref, ps in BLDG_PREFIX_TO_PROV.items():
            if ps == row[0]:
                kc_sgg_pop[f"{pref}-{row[1]}"] = float(row[2])

    sgg_pop_w = np.array([kc_sgg_pop.get(str(d), max(sgg_res_area[i], 1000.0)) for i, d in enumerate(uniq_dists)], dtype=np.float64)
    seoul_gu_03, seoul_gu_14 = {}, {}
    for code, gname in SEOUL_CODE_TO_GU.items():
        if gname in dist_to_sgg:
            gi = dist_to_sgg[gname]
            wd = lp["tot"][code]["wd"]
            seoul_gu_03[gi] = float(wd[3])
            seoul_gu_14[gi] = float(wd[14])
            sgg_pop_w[gi] = float(wd[3])

    seoul_sggs = np.flatnonzero(sgg_to_prov == PROV_TO_ID["서울"])
    seoul_attr = np.zeros(n_sgg, dtype=np.float64)
    for gi in seoul_sggs:
        p03 = seoul_gu_03.get(gi, 300000.0)
        p14 = seoul_gu_14.get(gi, 300000.0)
        seoul_attr[gi] = max(0.22 * p03, 0.54 * p03 + 1.25 * (p14 - p03))

    cos_kr = math.cos(math.radians(36.5))
    dx_sgg = (sgg_lon[:, None] - sgg_lon[None, :]) * (111.32 * cos_kr)
    dy_sgg = (sgg_lat[:, None] - sgg_lat[None, :]) * 111.0
    dist_sgg_km = np.sqrt(dx_sgg * dx_sgg + dy_sgg * dy_sgg)

    res_indices = np.flatnonzero(res_mask)
    res_sgg = b_sgg_id[res_indices]
    res_ord = np.argsort(res_sgg, kind="mergesort")
    res_sorted_idx = res_indices[res_ord]
    res_starts = np.searchsorted(res_sgg[res_ord], np.arange(n_sgg))
    res_ends = np.append(res_starts[1:], len(res_indices))

    work_indices = np.flatnonzero(work_mask)
    work_sgg = b_sgg_id[work_indices]
    work_ord = np.argsort(work_sgg, kind="mergesort")
    work_sorted_idx = work_indices[work_ord]
    work_starts = np.searchsorted(work_sgg[work_ord], np.arange(n_sgg))
    work_ends = np.append(work_starts[1:], len(work_indices))

    s_rows = con.execute("SELECT level, lon, lat FROM read_parquet(?)", [str(NPC4M / "schools.parquet")]).fetchnumpy()
    s_level = s_rows["level"]
    s_lon = s_rows["lon"].astype(np.float32)
    s_lat = s_rows["lat"].astype(np.float32)
    sch_pools = {}
    for lvl_name in ("초등학교", "중학교", "고등학교"):
        sp_idx = np.flatnonzero(s_level == lvl_name)
        sch_pools[lvl_name] = (sp_idx, s_lon[sp_idx] * (111.32 * cos_kr), s_lat[sp_idx] * 111.0)

    # Static lookup arrays
    nat_jobs = np.array(ec["national"]["jobs"], dtype=np.float64)
    nat_jobs_p = nat_jobs / nat_jobs.sum(axis=1, keepdims=True)
    ksco_ksic_aff = np.array([
        [1.5, 2.0, 1.5, 1.5, 1.0, 1.0, 2.5, 3.0, 2.0, 2.5, 1.8, 2.0, 1.2, 1.2, 1.0, 0.8],
        [0.8, 1.2, 0.8, 0.5, 0.4, 0.2, 4.5, 2.5, 0.6, 4.5, 1.2, 1.5, 4.5, 4.5, 2.5, 0.5],
        [1.2, 1.4, 1.0, 1.5, 1.2, 0.5, 2.0, 3.5, 1.5, 2.2, 2.8, 3.5, 1.2, 1.2, 1.0, 0.8],
        [0.3, 0.2, 0.2, 0.8, 0.8, 5.5, 0.3, 0.4, 0.8, 0.4, 1.2, 1.2, 0.8, 2.5, 3.5, 4.5],
        [0.3, 0.5, 0.3, 6.0, 0.4, 2.5, 0.6, 1.5, 3.5, 0.6, 1.0, 0.2, 0.4, 0.4, 1.2, 1.5],
        [9.0, 0.4, 0.2, 0.3, 0.2, 0.2, 0.1, 0.1, 0.1, 0.1, 0.2, 0.2, 0.1, 0.1, 0.2, 0.2],
        [1.2, 4.5, 5.5, 0.8, 1.2, 0.4, 0.6, 0.1, 0.3, 0.5, 1.0, 0.3, 0.2, 0.2, 0.4, 2.2],
        [1.5, 5.0, 2.2, 0.8, 5.5, 0.3, 0.4, 0.1, 0.2, 0.3, 0.8, 0.4, 0.1, 0.2, 0.3, 0.6],
        [1.0, 1.5, 2.5, 1.5, 1.8, 2.0, 0.3, 0.3, 1.5, 0.5, 3.8, 1.2, 0.5, 1.0, 1.0, 2.2],
    ], dtype=np.float64)
    sec_base_wage_k = np.array([86000, 56000, 48000, 42000, 44000, 31750, 63840, 93870, 46000, 68730, 39000, 54000, 47000, 46000, 36000, 33000], dtype=np.float64)
    ksco_wage_mult = np.array([0.0, 1.65, 1.24, 1.06, 0.78, 0.84, 0.72, 0.96, 0.94, 0.64], dtype=np.float64)
    nat_pc_inc = np.array([r[2] for r in ec["national"]["perCapita"]["rows"]], dtype=np.float64)
    prov_inc_mult = nat_pc_inc / ec["national"]["perCapita"]["national"][2]
    hies_annual_k = {1: 38767.0, 2: 63673.0, 3: 90236.0, 4: 102754.0, 5: 109476.0}
    mpc_by_dec = np.array([0.0, 0.86, 0.80, 0.74, 0.68, 0.62, 0.56, 0.50, 0.44, 0.38, 0.32], dtype=np.float32)
    wfh_sec = np.array([0.20, 0.14, 0.08, 0.18, 0.06, 0.03, 0.82, 0.68, 0.35, 0.72, 0.45, 0.30, 0.38, 0.10, 0.28, 0.12])
    wfh_ksco = np.array([0.0, 0.65, 0.60, 0.72, 0.05, 0.12, 0.02, 0.03, 0.02, 0.02])
    cap_od = {
        PROV_TO_ID["서울"]: [(PROV_TO_ID["서울"], 0.892), (PROV_TO_ID["경기"], 0.096), (PROV_TO_ID["인천"], 0.012)],
        PROV_TO_ID["경기"]: [(PROV_TO_ID["경기"], 0.8155), (PROV_TO_ID["서울"], 0.1680), (PROV_TO_ID["인천"], 0.0165)],
        PROV_TO_ID["인천"]: [(PROV_TO_ID["인천"], 0.789), (PROV_TO_ID["서울"], 0.099), (PROV_TO_ID["경기"], 0.112)],
    }
    sn_probs = np.array([w for _, w in SURNAMES], dtype=np.float64)
    sn_probs /= sn_probs.sum()
    gn_list, gn_slices = [], {}
    for key, vals in GIVEN_NAMES.items():
        st = len(gn_list)
        gn_list.extend(vals)
        gn_slices[key] = (st, len(gn_list))
    old_taper = np.array([0.30, 0.25, 0.20, 0.14, 0.11], dtype=np.float64)
    old_taper_95 = np.array([0.34, 0.26, 0.19, 0.12, 0.09], dtype=np.float64)
    b5_cfg = psy["b5"]

    writers = {}

    def append_parquet(name: str, arrays: dict):
        tbl = pa.table({k: pa.array(v) for k, v in arrays.items()})
        if name not in writers:
            writers[name] = files.enter_context(
                pq.ParquetWriter(out / name, tbl.schema, compression="zstd", compression_level=3)
            )
        # Write in 1M-row chunks so row groups are uniform and fast for DuckDB predicate pushdown
        n_rows = len(next(iter(arrays.values())))
        for st in range(0, n_rows, 1_000_000):
            writers[name].write_table(tbl.slice(st, min(1_000_000, n_rows - st)))

    agent_offset = 0
    hh_offset = 0
    tot_adults = 0
    tot_minors = 0
    tot_workers = 0
    tot_1p_hh = 0

    for pi in range(17):
        tp = time.perf_counter()
        rng = np.random.default_rng(SEED + pi * 997)
        Np = int(kosis_3d[pi].sum())
        agent_id = np.arange(agent_offset, agent_offset + Np, dtype=np.uint32)
        sido_id = np.full(Np, pi, dtype=np.uint8)
        sex = np.empty(Np, dtype=np.uint8)
        age = np.empty(Np, dtype=np.uint8)

        pos = 0
        for si in range(2):
            for bi in range(21):
                c = int(kosis_3d[pi, si, bi])
                if c == 0:
                    continue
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
        perm = rng.permutation(Np)
        sex = sex[perm]
        age = age[perm]
        del perm
        birth_year = (2025 - age.astype(np.int32)).astype(np.uint16)
        is_adult = age >= 19
        tot_adults += int(is_adult.sum())
        tot_minors += int(Np - is_adult.sum())

        # Sigungu within province
        sggs_p = np.flatnonzero(sgg_to_prov == pi)
        w_sgg = sgg_pop_w[sggs_p] / sgg_pop_w[sggs_p].sum()
        sigungu_id = rng.choice(sggs_p, size=Np, p=w_sgg).astype(np.uint16)

        # Marital calibrated to KOSIS DT_1MR2060
        marital_id = np.zeros(Np, dtype=np.uint8)
        for sx in (0, 1):
            idx_a = np.flatnonzero(is_adult & (sex == sx))
            ag = age[idx_a].astype(np.float64)
            if sx == 0:
                p_m = 1.0 / (1.0 + np.exp(-0.22 * (ag - 33.5))) * (1.0 - 0.16 / (1.0 + np.exp(-0.12 * (ag - 68.0))))
                p_w = 0.22 / (1.0 + np.exp(-0.11 * (ag - 55.0)))
            else:
                p_m = 1.0 / (1.0 + np.exp(-0.24 * (ag - 30.8))) * (1.0 - 0.55 / (1.0 + np.exp(-0.13 * (ag - 72.0))))
                p_w = 0.60 / (1.0 + np.exp(-0.13 * (ag - 64.0))) + 0.06 / (1.0 + np.exp(-0.15 * (ag - 43.0)))
            p_n = np.clip(1.0 - p_m - p_w, 0.015, 0.995)
            P = np.stack([p_n, np.clip(p_m, 0.005, 0.95), np.clip(p_w, 0.002, 0.90)], axis=1)
            P /= P.sum(axis=1, keepdims=True)
            tgt = KOSIS_MARITAL_TARGET[sx]
            mult = np.ones(3, dtype=np.float64)
            for _ in range(20):
                Q = P * mult[None, :]
                Q /= Q.sum(axis=1, keepdims=True)
                mult *= tgt / np.maximum(Q.mean(axis=0), 1e-9)
            Q = P * mult[None, :]
            Q /= Q.sum(axis=1, keepdims=True)
            u = rng.random(len(idx_a))
            marital_id[idx_a] = np.where(u < Q[:, 0], 0, np.where(u < Q[:, 0] + Q[:, 1], 1, 2)).astype(np.uint8)
            del P, Q, ag, u

        # Age-consistent education
        edu_id = np.zeros(Np, dtype=np.uint8)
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

        # Exact KOSIS sex x age LFP
        lfp_status = np.zeros(Np, dtype=np.uint8)
        for lo, hi, pm, pf in KOSIS_LFP_BANDS:
            for sx, p_emp in ((0, pm), (1, pf)):
                idx = np.flatnonzero((age >= lo) & (age <= hi) & (sex == sx))
                u = rng.random(len(idx))
                lfp_status[idx] = np.where(u < p_emp, 1, np.where(u < p_emp + 0.025, 2, 3)).astype(np.uint8)

        # Exact KOSIS sex x KSCO-7 9-class
        emp_m = int(np.sum((lfp_status == 1) & (sex == 0)))
        emp_f = int(np.sum((lfp_status == 1) & (sex == 1)))
        f_ref = KSCO_FEMALE_SHARE
        tgt_f = emp_f / max(emp_m + emp_f, 1)
        lo_t, hi_t = -5.0, 5.0
        for _ in range(35):
            mid = 0.5 * (lo_t + hi_t)
            wt = KSCO_OVERALL_SHARE * np.exp(mid * (f_ref - 0.5))
            wt /= wt.sum()
            if float(np.sum(wt * f_ref)) < tgt_f:
                lo_t = mid
            else:
                hi_t = mid
        w_adj = KSCO_OVERALL_SHARE * np.exp(0.5 * (lo_t + hi_t) * (f_ref - 0.5))
        w_adj /= w_adj.sum()
        pk_m = (w_adj * (1.0 - f_ref)); pk_m /= pk_m.sum()
        pk_f = (w_adj * f_ref); pk_f /= pk_f.sum()

        ksco7_id = np.zeros(Np, dtype=np.uint8)
        rank_k = [2, 1, 3, 5, 4, 7, 8, 6, 9]
        for sx, pk in ((0, pk_m), (1, pk_f)):
            idx = np.flatnonzero((lfp_status == 1) & (sex == sx))
            if len(idx) == 0:
                continue
            k_cnts = hamilton_apportion(pk, len(idx))
            order = np.argsort(-(edu_id[idx].astype(np.float32) + rng.normal(0.0, 1.35, size=len(idx)).astype(np.float32)))
            assigned = np.empty(len(idx), dtype=np.uint8)
            cpos = 0
            for rk in rank_k:
                cnt = int(k_cnts[rk - 1])
                assigned[order[cpos:cpos + cnt]] = rk
                cpos += cnt
            ksco7_id[idx] = assigned
            del order, assigned

        # 17x16 KSIC industry
        ksic_id = np.full(Np, 255, dtype=np.uint8)
        p_sec = nat_jobs_p[pi]
        for k in range(1, 10):
            idx = np.flatnonzero(ksco7_id == k)
            if len(idx) == 0:
                continue
            probs = p_sec * ksco_ksic_aff[k - 1]
            probs /= probs.sum()
            ksic_id[idx] = rng.choice(16, size=len(idx), p=probs).astype(np.uint8)

        # Names
        surname_id = rng.choice(len(SURNAMES), size=Np, p=sn_probs).astype(np.uint8)
        given_name_id = np.empty(Np, dtype=np.uint16)
        for era, emask in [
            ("pre1950", birth_year < 1950),
            ("1950_69", (birth_year >= 1950) & (birth_year <= 1969)),
            ("1970_89", (birth_year >= 1970) & (birth_year <= 1989)),
            ("1990_07", (birth_year >= 1990) & (birth_year <= 2007)),
            ("2008p",   birth_year >= 2008),
        ]:
            for sx, stag in ((0, "M"), (1, "F")):
                idx = np.flatnonzero(emask & (sex == sx))
                lo, hi = gn_slices[f"{era}_{stag}"]
                given_name_id[idx] = rng.integers(lo, hi, size=len(idx), dtype=np.uint16)

        # Kinship & Households (within each sigungu in province pi, v1.1 zero-overflow Census-calibrated)
        from ko_personas_kinship_econ import build_province_households, compute_progressive_hh_disposable

        hh_local, hh_role, hh_size, hh_sizes_local, hh_sgg, spouse_id, mother_id, father_id, hh_c = build_province_households(
            sigungu_id=sigungu_id,
            age=age,
            sex=sex,
            marital_id=marital_id,
            surname_id=surname_id,
            rng=rng,
            agent_offset=agent_offset,
        )
        tot_1p_hh += int(np.sum(hh_sizes_local == 1))
        household_id = (hh_local + hh_offset).astype(np.int32)

        # Write Module 1: core_demographics
        append_parquet("core_demographics.parquet", {
            "agent_id": agent_id, "sido_id": sido_id, "sigungu_id": sigungu_id,
            "sex": sex, "age": age, "birth_year": birth_year,
            "marital_id": marital_id, "edu_id": edu_id, "lfp_status": lfp_status,
            "ksco7_id": ksco7_id, "ksic_id": ksic_id,
            "surname_id": surname_id, "given_name_id": given_name_id,
        })
        del birth_year, surname_id, given_name_id, marital_id

        # Residential buildings per household
        hh_bldg_idx = np.empty(hh_c, dtype=np.int32)
        h_ord = np.argsort(hh_sgg, kind="mergesort")
        uh, h_st = np.unique(hh_sgg[h_ord], return_index=True)
        h_ed = np.append(h_st[1:], hh_c)
        for gi, st, ed in zip(uh, h_st, h_ed):
            b_pool = res_sorted_idx[res_starts[gi]:res_ends[gi]]
            if len(b_pool) == 0:
                b_pool = res_indices[sgg_to_prov[res_sgg] == pi]
            w = b_area[b_pool]; w = w / w.sum()
            hh_bldg_idx[h_ord[st:ed]] = rng.choice(b_pool, size=ed - st, p=w)
        del h_ord, hh_sgg
        home_building_id = b_id[hh_bldg_idx[hh_local]]
        home_lon = b_lon[hh_bldg_idx[hh_local]]
        home_lat = b_lat[hh_bldg_idx[hh_local]]
        del hh_bldg_idx

        # Nearest K-12 schools (restricted to province bbox + 0.25 deg margin -> exact same nearest school, ~12x faster!)
        school_idx = np.full(Np, -1, dtype=np.int16)
        min_x = float(home_lon.min() - 0.25) * (111.32 * cos_kr)
        max_x = float(home_lon.max() + 0.25) * (111.32 * cos_kr)
        min_y = float(home_lat.min() - 0.25) * 111.0
        max_y = float(home_lat.max() + 0.25) * 111.0
        for lvl_name, a_lo, a_hi in [("초등학교", 7, 12), ("중학교", 13, 15), ("고등학교", 16, 18)]:
            p_idx = np.flatnonzero((age >= a_lo) & (age <= a_hi))
            if len(p_idx) == 0:
                continue
            s_pool, sx_km, sy_km = sch_pools[lvl_name]
            in_box = (sx_km >= min_x) & (sx_km <= max_x) & (sy_km >= min_y) & (sy_km <= max_y)
            if np.any(in_box):
                s_pool_p, sx_p, sy_p = s_pool[in_box], sx_km[in_box], sy_km[in_box]
            else:
                s_pool_p, sx_p, sy_p = s_pool, sx_km, sy_km
            px_km = home_lon[p_idx] * (111.32 * cos_kr)
            py_km = home_lat[p_idx] * 111.0
            best = np.empty(len(p_idx), dtype=np.int16)
            for st in range(0, len(p_idx), 4096):
                ed = min(st + 4096, len(p_idx))
                dx = px_km[st:ed, None] - sx_p[None, :]
                dy = py_km[st:ed, None] - sy_p[None, :]
                best[st:ed] = s_pool_p[np.argmin(dx * dx + dy * dy, axis=1)].astype(np.int16)
            school_idx[p_idx] = best

        # Inter-provincial & Seoul OA-15439 inter-gu OD workplaces
        work_sido_id = np.full(Np, -1, dtype=np.int8)
        work_sigungu_id = np.full(Np, -1, dtype=np.int16)
        work_building_id = np.full(Np, -1, dtype=np.int32)
        work_lon = np.full(Np, np.nan, dtype=np.float32)
        work_lat = np.full(Np, np.nan, dtype=np.float32)
        commute_km = np.zeros(Np, dtype=np.float32)
        commute_mode = np.zeros(Np, dtype=np.uint8)

        emp_idx = np.flatnonzero(lfp_status == 1)
        n_emp = len(emp_idx)
        tot_workers += n_emp
        if pi in cap_od:
            dests = np.array([d for d, _ in cap_od[pi]], dtype=np.uint8)
            probs = np.array([p for _, p in cap_od[pi]], dtype=np.float64); probs /= probs.sum()
            emp_work_p = rng.choice(dests, size=n_emp, p=probs)
        else:
            emp_work_p = np.full(n_emp, pi, dtype=np.uint8)

        emp_home_g = sigungu_id[emp_idx]
        emp_work_g = np.empty(n_emp, dtype=np.uint16)
        pk = emp_home_g.astype(np.int32) * 32 + emp_work_p.astype(np.int32)
        pk_ord = np.argsort(pk, kind="mergesort")
        upk, pk_st = np.unique(pk[pk_ord], return_index=True)
        pk_ed = np.append(pk_st[1:], n_emp)
        for uk, st, ed in zip(upk, pk_st, pk_ed):
            hg, wp = int(uk // 32), int(uk % 32)
            cand = np.flatnonzero(sgg_to_prov == wp)
            d_km = dist_sgg_km[hg, cand]
            if wp == PROV_TO_ID["서울"]:
                w = seoul_attr[cand] * np.exp(-d_km / 14.0)
            else:
                w = np.maximum(sgg_work_area[cand], 5000.0) * np.exp(-d_km / 11.0)
            has_wb = (work_ends[cand] - work_starts[cand]) > 0
            if np.any(has_wb):
                w = w * has_wb
            w = w / w.sum()
            emp_work_g[pk_ord[st:ed]] = rng.choice(cand, size=ed - st, p=w).astype(np.uint16)
        del pk, pk_ord

        emp_wb_idx = np.empty(n_emp, dtype=np.int32)
        wg_ord = np.argsort(emp_work_g, kind="mergesort")
        uwg, wg_st = np.unique(emp_work_g[wg_ord], return_index=True)
        wg_ed = np.append(wg_st[1:], n_emp)
        for gi, st, ed in zip(uwg, wg_st, wg_ed):
            b_pool = work_sorted_idx[work_starts[gi]:work_ends[gi]]
            if len(b_pool) == 0:
                b_pool = work_indices[sgg_to_prov[work_sgg] == sgg_to_prov[gi]]
            w = b_area[b_pool]; w = w / w.sum()
            emp_wb_idx[wg_ord[st:ed]] = rng.choice(b_pool, size=ed - st, p=w)
        del wg_ord

        work_sido_id[emp_idx] = emp_work_p.astype(np.int8)
        work_sigungu_id[emp_idx] = emp_work_g.astype(np.int16)
        work_building_id[emp_idx] = b_id[emp_wb_idx]
        work_lon[emp_idx] = b_lon[emp_wb_idx]
        work_lat[emp_idx] = b_lat[emp_wb_idx]
        del emp_wb_idx, emp_work_p, emp_work_g

        dx_e = (work_lon[emp_idx] - home_lon[emp_idx]) * (111.32 * cos_kr)
        dy_e = (work_lat[emp_idx] - home_lat[emp_idx]) * 111.0
        ckm = np.sqrt(dx_e * dx_e + dy_e * dy_e).astype(np.float32)
        commute_km[emp_idx] = np.round(ckm, 2)
        in_metro = pi in (0, 1, 2, 3, 8)
        um = rng.random(n_emp)
        commute_mode[emp_idx] = np.where(ckm < 1.2, 1, np.where(ckm > 45.0, 4, np.where(in_metro & (um < 0.62), 2, np.where(um < 0.25, 2, 3)))).astype(np.uint8)
        del dx_e, dy_e, ckm, um

        # Write Module 2: spatial_kinship_od
        append_parquet("spatial_kinship_od.parquet", {
            "agent_id": agent_id, "household_id": household_id, "hh_role": hh_role, "hh_size": hh_size,
            "spouse_id": spouse_id, "mother_id": mother_id, "father_id": father_id,
            "home_building_id": home_building_id, "home_lon": home_lon, "home_lat": home_lat,
            "work_sido_id": work_sido_id, "work_sigungu_id": work_sigungu_id,
            "work_building_id": work_building_id, "work_lon": work_lon, "work_lat": work_lat,
            "school_idx": school_idx, "commute_km": commute_km, "commute_mode": commute_mode,
        })
        del household_id, hh_role, spouse_id, mother_id, father_id, home_building_id, home_lon, home_lat
        del work_sido_id, work_sigungu_id, work_building_id, work_lon, work_lat, school_idx

        # Module 3: Economy & Finance
        annual_wage_krw_k = np.zeros(Np, dtype=np.uint32)
        ag_e = age[emp_idx].astype(np.float64)
        mincer = np.clip(0.55 + 0.032 * np.minimum(ag_e - 18.0, 32.0) - 0.00055 * np.maximum(ag_e - 18.0, 0.0) ** 2, 0.42, 1.22)
        sex_gap = np.where(sex[emp_idx] == 1, 0.82, 1.0)
        raw_w = sec_base_wage_k[ksic_id[emp_idx]] * ksco_wage_mult[ksco7_id[emp_idx]] * prov_inc_mult[pi] * mincer * sex_gap * np.exp(rng.normal(-0.08, 0.36, size=n_emp))
        raw_w *= (46500.0 * prov_inc_mult[pi] / max(float(np.mean(raw_w)), 1.0))
        annual_wage_krw_k[emp_idx] = (np.round(np.clip(raw_w, 6000, 450000) / 100.0) * 100).astype(np.uint32)
        del ag_e, mincer, sex_gap, raw_w

        hh_disp = compute_progressive_hh_disposable(
            hh_local=hh_local,
            hh_sizes_local=hh_sizes_local,
            annual_wage_krw_k=annual_wage_krw_k,
            age=age,
            hh_count=hh_c,
        ) * prov_inc_mult[pi]
        hh_disp = np.clip(hh_disp, 8000.0, 450000.0)
        hh_disposable_krw_k = (np.round(hh_disp[hh_local] / 100.0) * 100).astype(np.uint32)
        dec_edges = np.quantile(hh_disp, np.linspace(0.1, 0.9, 9))
        hh_dec = (np.digitize(hh_disp, dec_edges) + 1).astype(np.uint8)
        income_decile = hh_dec[hh_local]

        hh_max_a = np.zeros(hh_c, dtype=np.uint8)
        np.maximum.at(hh_max_a, hh_local, age)
        p_own = np.clip(0.15 + 0.011 * (hh_max_a.astype(np.float32) - 20.0) + 0.032 * (hh_dec.astype(np.float32) - 5.0), 0.08, 0.88)
        p_je = np.clip((1.0 - p_own) * (0.35 + 0.03 * hh_dec.astype(np.float32)), 0.04, 0.55)
        ut = rng.random(hh_c)
        hh_ten = np.where(ut < p_own, 0, np.where(ut < p_own + p_je, 1, np.where(ut < 0.94, 2, 3))).astype(np.uint8)
        housing_tenure = hh_ten[hh_local]
        del hh_disp, hh_dec, hh_max_a, p_own, p_je, ut, hh_ten, hh_local, hh_sizes_local

        mpc = np.round(np.clip(mpc_by_dec[income_decile] + rng.normal(0.0, 0.05, size=Np).astype(np.float32), 0.20, 0.95), 2).astype(np.float32)
        monthly_spend_krw_k = (np.round(np.clip((hh_disposable_krw_k / 12.0) * mpc / np.maximum(hh_size, 1), 150, 25000) / 10.0) * 10).astype(np.uint16)
        debt_to_income = np.round(np.clip(np.where(housing_tenure == 0, 1.45, np.where(housing_tenure == 1, 1.15, 0.35)) * np.where((age >= 30) & (age <= 55), 1.30, 0.65) * np.exp(rng.normal(-0.15, 0.55, size=Np)), 0.0, 8.0), 2).astype(np.float32)
        wfh_eligible = np.zeros(Np, dtype=np.uint8)
        wfh_eligible[emp_idx] = (rng.random(n_emp) < np.sqrt(wfh_sec[ksic_id[emp_idx]] * wfh_ksco[ksco7_id[emp_idx]])).astype(np.uint8)

        append_parquet("economy_finance.parquet", {
            "agent_id": agent_id, "annual_wage_krw_k": annual_wage_krw_k,
            "hh_disposable_krw_k": hh_disposable_krw_k, "income_decile": income_decile,
            "housing_tenure": housing_tenure, "monthly_spend_krw_k": monthly_spend_krw_k,
            "mpc": mpc, "debt_to_income": debt_to_income, "wfh_eligible": wfh_eligible,
        })
        del annual_wage_krw_k, monthly_spend_krw_k, mpc, debt_to_income, wfh_eligible, emp_idx, ksic_id

        # Module 4: Psyche & Behavior
        dec_age = (age.astype(np.float32) - 40.0) / 10.0
        is_f = sex.astype(np.float32)
        b5_O = np.round(b5_cfg["O"]["age"] * dec_age + b5_cfg["O"]["old"] * np.maximum(dec_age - 2.0, 0.0) + b5_cfg["O"]["sex"] * is_f + rng.normal(0.0, 1.0, size=Np).astype(np.float32), 2)
        b5_C = np.round(b5_cfg["C"]["age"] * dec_age + b5_cfg["C"]["sex"] * is_f + rng.normal(0.0, 1.0, size=Np).astype(np.float32), 2)
        b5_E = np.round(b5_cfg["E"]["age"] * dec_age + b5_cfg["E"]["sex"] * is_f + rng.normal(0.0, 1.0, size=Np).astype(np.float32), 2)
        b5_A = np.round(b5_cfg["A"]["age"] * dec_age + b5_cfg["A"]["sex"] * is_f + rng.normal(0.0, 1.0, size=Np).astype(np.float32), 2)
        b5_N = np.round(b5_cfg["N"]["age"] * dec_age + b5_cfg["N"]["sex"] * is_f + rng.normal(0.0, 1.0, size=Np).astype(np.float32), 2)

        alone = (hh_size == 1).astype(np.float32)
        lam_ties = np.clip(2.8 + 0.9 * b5_E + 0.4 * b5_A - 1.1 * alone - 0.025 * np.maximum(age.astype(np.float32) - 50.0, 0.0), 0.15, 12.0)
        social_ties_cnt = np.minimum(rng.poisson(lam_ties), 25).astype(np.uint8)

        log_inc_z = (np.log(np.maximum(hh_disposable_krw_k.astype(np.float32), 6000.0)) - math.log(55000.0)) / 0.65
        iso_prob = (1.0 / (1.0 + np.exp(-(-0.65 + 0.25 * b5_N - 0.35 * b5_E - 0.20 * b5_A + 0.60 * alone - 0.12 * social_ties_cnt - 0.30 * log_inc_z)))).astype(np.float32)
        loneliness_prob = np.round(1.0 / (1.0 + np.exp(-(-1.931 + 0.60 * b5_N - 0.60 * b5_E + 0.90 * alone + 1.10 * iso_prob - 0.10 * social_ties_cnt))), 2).astype(np.float32)
        stress_prob = np.round(1.0 / (1.0 + np.exp(-(-0.95 + 0.60 * b5_N + 0.25 * (commute_km > 15.0).astype(np.float32) - 0.25 * log_inc_z + np.where((age >= 40) & (age < 50) & (sex == 0), 0.28, 0.0)))), 2).astype(np.float32)
        life_satisfaction = np.round(np.clip(6.45 - 0.60 * b5_N + 0.45 * b5_E + 0.30 * b5_C + 0.15 * b5_A + 0.24 * log_inc_z - 0.50 * iso_prob - 0.20 * alone + rng.normal(0.0, 1.15, size=Np).astype(np.float32), 0.0, 10.0), 1)
        social_trust = np.round(np.clip(5.3 + 0.35 * b5_A + 0.15 * b5_E - 0.20 * b5_N - 0.50 * iso_prob + rng.normal(0.0, 0.9, size=Np).astype(np.float32), 0.0, 10.0), 1)

        risk_aversion = np.round(np.clip(0.50 + 0.12 * b5_N + 0.08 * b5_C - 0.10 * b5_O + 0.004 * (age.astype(np.float32) - 40.0), 0.05, 0.98), 2).astype(np.float32)
        time_discount = np.round(np.clip(0.95 + 0.012 * b5_C - 0.008 * b5_N + 0.006 * log_inc_z, 0.80, 0.995), 3).astype(np.float32)
        prosociality = np.round(np.clip(0.50 + 0.16 * b5_A + 0.07 * b5_E - 0.05 * b5_N, 0.05, 0.98), 2).astype(np.float32)
        weather_shelter_elast = np.round(np.clip(0.42 + 0.08 * risk_aversion - 0.05 * b5_O + 0.003 * np.maximum(age.astype(np.float32) - 50.0, 0.0), 0.10, 0.92), 2).astype(np.float32)
        price_elasticity = np.round(np.clip(-0.75 - 0.18 * (5.5 - income_decile.astype(np.float32)) / 4.5 + 0.08 * b5_C, -1.60, -0.15), 2).astype(np.float32)
        speech_register_base = np.where(age < 13, 0, np.where((ksco7_id == 4) | (ksco7_id == 5), 3, np.where((ksco7_id == 1) | (ksco7_id == 3) | (age >= 55), 2, 1))).astype(np.uint8)
        age_grp = np.where(age < 19, 0, np.where(age < 30, 1, np.where(age < 45, 2, np.where(age < 60, 3, np.where(age < 75, 4, 5)))))
        lifestyle_archetype = ((age_grp * 8) + (np.clip((income_decile - 1) // 3, 0, 3) * 2) + (lfp_status == 1).astype(np.int32)).astype(np.uint8)
        hobby_mask = (np.uint32(1) << rng.integers(0, 11, size=Np, dtype=np.uint32)) | (np.uint32(1) << rng.integers(11, 22, size=Np, dtype=np.uint32)) | (np.uint32(1) << rng.integers(22, 32, size=Np, dtype=np.uint32))

        append_parquet("psyche_behavior.parquet", {
            "agent_id": agent_id, "b5_O": b5_O, "b5_C": b5_C, "b5_E": b5_E, "b5_A": b5_A, "b5_N": b5_N,
            "life_satisfaction": life_satisfaction, "loneliness_prob": loneliness_prob,
            "stress_prob": stress_prob, "social_trust": social_trust,
            "risk_aversion": risk_aversion, "time_discount": time_discount,
            "prosociality": prosociality, "weather_shelter_elast": weather_shelter_elast,
            "price_elasticity": price_elasticity, "speech_register_base": speech_register_base,
            "lifestyle_archetype": lifestyle_archetype, "hobby_mask": hobby_mask,
        })
        del b5_C, b5_E, b5_A, b5_N, life_satisfaction, loneliness_prob, social_trust, risk_aversion, time_discount
        del weather_shelter_elast, price_elasticity, speech_register_base, lifestyle_archetype, hobby_mask, iso_prob, alone, lam_ties

        # Module 5: Health, Disaster & Civic Policy
        chronic_risk_idx = np.round(np.clip(1.0 / (1.0 + np.exp(-(-4.2 + 0.068 * age.astype(np.float32) - 0.18 * log_inc_z + 0.15 * stress_prob + 0.18 * (sex == 0)))), 0.002, 0.995), 3).astype(np.float32)
        mobility_impairment = (rng.random(Np) < np.clip(0.004 + 0.24 / (1.0 + np.exp(-0.14 * (age.astype(np.float32) - 76.0))), 0.004, 0.45)).astype(np.uint8)
        digital_literacy = np.round(np.clip(1.0 / (1.0 + np.exp(-((62.0 - age.astype(np.float32)) / 10.5 + 0.22 * edu_id.astype(np.float32) - 0.5))), 0.03, 0.99), 2).astype(np.float32)
        civic_tax_pref = np.clip(np.round(-15.0 + 18.0 * prosociality - 14.0 * log_inc_z + 10.0 * b5_O + rng.normal(0.0, 22.0, size=Np)), -100, 100).astype(np.int8)
        civic_welfare_pref = np.clip(np.round(18.0 + 22.0 * prosociality - 18.0 * log_inc_z + 0.35 * np.maximum(age.astype(np.float32) - 55.0, 0.0) + rng.normal(0.0, 20.0, size=Np)), -100, 100).astype(np.int8)
        civic_transit_pref = np.clip(np.round(25.0 + 20.0 * (commute_mode == 2) + 8.0 * b5_O + rng.normal(0.0, 18.0, size=Np)), -100, 100).astype(np.int8)
        civic_housing_pref = np.clip(np.round(22.0 + 25.0 * (housing_tenure != 0) - 18.0 * (housing_tenure == 0) + rng.normal(0.0, 22.0, size=Np)), -100, 100).astype(np.int8)

        append_parquet("health_policy_civic.parquet", {
            "agent_id": agent_id, "chronic_risk_idx": chronic_risk_idx,
            "mobility_impairment": mobility_impairment, "social_ties_cnt": social_ties_cnt,
            "digital_literacy": digital_literacy, "civic_tax_pref": civic_tax_pref,
            "civic_welfare_pref": civic_welfare_pref, "civic_transit_pref": civic_transit_pref,
            "civic_housing_pref": civic_housing_pref,
        })

        agent_offset += Np
        hh_offset += hh_c
        print(f"  [{pi+1:2d}/17] {PROVS[pi]:2s}: {Np:10,d} residents | {hh_c:9,d} hh | {time.perf_counter()-tp:5.1f}s (cum {agent_offset:,})", flush=True)

        del agent_id, sido_id, sigungu_id, sex, age, edu_id, lfp_status, ksco7_id, hh_size, commute_km, commute_mode
        del hh_disposable_krw_k, income_decile, housing_tenure, b5_O, stress_prob, prosociality, log_inc_z
        del chronic_risk_idx, mobility_impairment, social_ties_cnt, digital_literacy, civic_tax_pref, civic_welfare_pref, civic_transit_pref, civic_housing_pref
        gc.collect()

    files.close()
    sizes, column_count = finish_dataset(
        out, full=True, seed=SEED, total=N_TOTAL, adults=tot_adults, households=hh_offset,
        districts=uniq_dists, given_names=gn_list, sectors=ec["sectors"], represented=N_TOTAL,
    )
    tot_b = sum(sizes.values())
    summary = {
        "dataset": "KO-Personas-Full-51M",
        "scale": f"1:1 synthetic population of South Korea ({N_TOTAL:,} agents)",
        "estimated": True,
        "total_agents": N_TOTAL,
        "adults_19plus": tot_adults,
        "minors_0_18": tot_minors,
        "total_households": hh_offset,
        "one_person_hh_pct": round(tot_1p_hh / hh_offset * 100.0, 2),
        "total_workers": tot_workers,
        "module_sizes_mb": {name: round(n / (1024 * 1024), 2) for name, n in sizes.items()},
        "total_gb": round(tot_b / (1024 ** 3), 3),
        "total_columns_across_modules": column_count,
        "bytes_per_agent": round(tot_b / N_TOTAL, 2),
        "build_elapsed_s": round(time.perf_counter() - t0, 1),
    }
    write_json(out / "summary.json", summary)
    print(f"\n=== KO-Personas-Full-51M COMPLETE in {summary['build_elapsed_s']}s ===", flush=True)
    print(json.dumps(summary, ensure_ascii=False, indent=2), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="dataset directory")
    build_full_51m(parser.parse_args().out)
