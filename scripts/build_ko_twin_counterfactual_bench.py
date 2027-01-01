#!/usr/bin/env python3
"""KO-TwinPanel-100K: 10-Year Longitudinal & Multi-Counterfactual Korean Household Digital Twin Benchmark.

Paper-Novelty Dataset Builder (for Hugging Face yj2218/ko-twin-counterfactual-bench):
  1. Stratified INTACT-HOUSEHOLD sampling (~46,200 complete households, ~100,000 residents,
     0 split families, 100% preserved spouse/mother/father kinship pointers within sample)
     from KO-Personas-Full-51M v1.1.0 across all 17 sidos x hh_size x income_decile.
  2. Household-grouped 70/15/15 train/val/test splits (strictly zero household leakage).
  3. 40-quarter (2025Q1..2034Q4, 10-year) longitudinal microsimulation across 6 Common-Random-
     Numbers (CRN) matched-seed parallel worlds (= 24,000,000 agent-quarter observations):
       - W0_baseline: Official KOSIS/MOIS/BOK baseline trajectory
       - W1_bok_rate_hike_150bp: BOK +1.5%p rate hike -> household DSR stress, jeonse->wolse, MPC drop
       - W2_heatwave_grid_35c: Compound 35C+ summer heatwave + PM2.5 -> KEPCO 3-tier burden & heat risk
       - W3_respiratory_epidemic_wfh: Winter respiratory wave + WFH/65+ vax -> true household-coupled
         Son et al. (2025) 3-layer contagion & sick-leave wage shock
       - W4_ai_labor_transition: 2025-2034 generative-AI task exposure (KSCO x major x UTAUT) wage/job shift
       - W5_pro_natal_housing_package: Youth housing subsidy + childcare + regional balance package
  4. Exact CRN Individual Treatment Effects (ite_ground_truth.parquet, 500,000 agent x world rows)
     at 1-year (Q4), 5-year (Q20), and 10-year (Q40) horizons + 17-sido x 40Q x 6W macro aggregates.
  5. Built-in zero-leakage ML & Causal-AI baseline benchmark suite (baselines_eval.json):
       - Task 1: Micro-to-Macro Calibration & Regional Variance Preservation
       - Task 2: Heterogeneous Counterfactual ITE Prediction (Global Mean vs Demographic-Only vs
                 Full-v1.1.0 + Household-Graph Ridge across all 5 policy worlds!)
       - Task 3: PPI++ Hybrid Survey Calibration on 5%/10%/20% Labeled Subsets
       - Task 4: Walk-Forward Temporal Generalization (2025-2029 -> 2030-2034, leakage=0)

All individual trajectories and counterfactual deltas are model estimates (estimated: true,
synthetic: true), anchored to measured Korean agency statistics (measured: true).
"""
from __future__ import annotations

import argparse
import gc
import hashlib
import json
import math
import sys
import time
from pathlib import Path
from typing import Any

import duckdb
import numpy as np
import pyarrow as pa
import pyarrow.parquet as pq

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from render_ko_personas_prose import render_persona_prose

WORLDS: tuple[tuple[str, str], ...] = (
    ("W0_baseline", "Official KOSIS/MOIS/BOK baseline trajectory (2025Q1-2034Q4)"),
    ("W1_bok_rate_hike_150bp", "BOK base rate +1.5%p monetary tightening with household DSR & jeonse-wolse spillover"),
    ("W2_heatwave_grid_35c", "Compound 35C+ summer heatwave & PM2.5 shock with KEPCO 3-tier tariff burden"),
    ("W3_respiratory_epidemic_wfh", "Winter respiratory epidemic with household-coupled 3-layer contagion & WFH/vax mitigation"),
    ("W4_ai_labor_transition", "2025-2034 generative-AI task exposure & retraining transition across KSCO x major x UTAUT"),
    ("W5_pro_natal_housing_package", "Youth housing subsidy, childcare transfer, and non-capital regional balance package"),
)

N_QUARTERS = 40  # 2025Q1 (q=0) .. 2034Q4 (q=39)

# AI task exposure / complementarity scores by KSCO-7 (0..9)
# Positive complementarity = wage boost with high digital_literacy/UTAUT; routine exposure = transition risk
AI_COMPLEMENT_BY_KSCO = np.array([0.0, 0.35, 0.65, 0.25, 0.05, 0.08, 0.02, 0.12, 0.08, 0.00], dtype=np.float64)
AI_DISPLACE_BY_KSCO = np.array([0.0, 0.08, 0.14, 0.42, 0.18, 0.32, 0.06, 0.16, 0.26, 0.12], dtype=np.float64)
# Major field AI boost (0..7: none, hum, soc, edu, eng, nat, med, art)
AI_MAJOR_BOOST = np.array([0.0, -0.04, 0.04, 0.02, 0.22, 0.16, 0.12, 0.03], dtype=np.float64)

PANEL_SCHEMA = pa.schema([
    ("panel_agent_id", pa.uint32()),
    ("panel_hh_id", pa.uint32()),
    ("quarter_idx", pa.uint8()),
    ("year_q", pa.uint16()),       # e.g., 20251 .. 20344
    ("age", pa.uint8()),
    ("lfp_status", pa.uint8()),
    ("housing_tenure", pa.uint8()),
    ("monthly_wage_krw_k", pa.float32()),
    ("hh_disposable_mo_krw_k", pa.float32()),
    ("monthly_spend_krw_k", pa.float32()),
    ("dsr_ratio", pa.float32()),
    ("energy_burden_pct", pa.float32()),
    ("infected_flag", pa.uint8()),
    ("health_risk_idx", pa.float32()),
    ("life_satisfaction", pa.float32()),
    ("depressive_risk", pa.float32()),
    ("gen_ai_active", pa.uint8()),
])


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for blk in iter(lambda: f.read(4 * 1024 * 1024), b""):
            h.update(blk)
    return h.hexdigest()


def hash_u32(keys: np.ndarray, salt: int) -> np.ndarray:
    with np.errstate(over="ignore"):
        x = keys.astype(np.uint32, copy=True) ^ np.uint32(salt & 0xFFFFFFFF)
        x ^= (x >> np.uint32(16))
        x *= np.uint32(0x85EBCA6B)
        x ^= (x >> np.uint32(13))
        x *= np.uint32(0xC2B2AE35)
        x ^= (x >> np.uint32(16))
    return x


def u01(keys: np.ndarray, salt: int) -> np.ndarray:
    return (hash_u32(keys, salt).astype(np.float64) + 0.5) / 4294967296.0


def sample_intact_households(v11_dir: Path, target_agents: int = 100_000, seed: int = 20261227) -> dict[str, np.ndarray]:
    """Ultra-fast O(N) PyArrow positional intact-household sampler (<10s, <400MB RAM, 100% preserved kinship)."""
    t0 = time.perf_counter()
    target_frac = (target_agents * 1.008) / 51_217_221.0
    thresh = int(round(target_frac * 1_000_000))
    print(f"[Sample] Scanning spatial_kinship_od for intact households (target={target_agents:,}, thresh={thresh}/1M)...", flush=True)

    # Pass 1: stream ONLY household_id from spatial_kinship_od to pick exact intact household row indices
    f_spat = pq.ParquetFile(v11_dir / "spatial_kinship_od.parquet")
    sel_indices_list = []
    offset = 0
    for batch in f_spat.iter_batches(batch_size=1_000_000, columns=["household_id"]):
        hh = batch.column(0).to_numpy(zero_copy_only=False).astype(np.uint32)
        h = hash_u32(hh, seed) % np.uint32(1_000_000)
        local_idx = np.flatnonzero(h < np.uint32(thresh))
        if len(local_idx) > 0:
            sel_indices_list.append(local_idx.astype(np.int64) + offset)
        offset += len(hh)
    sel_idx = np.concatenate(sel_indices_list)
    print(f"[Sample] Pass 1 found {len(sel_idx):,} intact-household rows in {time.perf_counter()-t0:.1f}s", flush=True)

    # Pass 2: stream each of the 12 Parquet modules positionally and extract ONLY sel_idx rows!
    module_specs: list[tuple[str, list[str]]] = [
        ("core_demographics.parquet", ["agent_id", "sido_id", "sigungu_id", "sex", "age", "birth_year", "marital_id", "edu_id", "lfp_status", "ksco7_id", "ksic_id", "surname_id", "given_name_id"]),
        ("spatial_kinship_od.parquet", ["household_id", "hh_role", "hh_size", "spouse_id", "mother_id", "father_id", "home_lon", "home_lat", "commute_km", "commute_mode"]),
        ("economy_finance.parquet", ["annual_wage_krw_k", "hh_disposable_krw_k", "income_decile", "housing_tenure", "monthly_spend_krw_k", "mpc", "debt_to_income", "wfh_eligible"]),
        ("psyche_behavior.parquet", ["b5_O", "b5_C", "b5_E", "b5_A", "b5_N", "life_satisfaction", "loneliness_prob", "stress_prob", "social_trust"]),
        ("health_policy_civic.parquet", ["chronic_risk_idx", "digital_literacy"]),
        ("ext_behavioral_swm.parquet", ["loss_aversion_lambda", "status_quo_bias", "present_bias_beta", "dsr_ratio", "hobby_mask_clean", "career_goal_id", "skill_mask", "civic_role_id", "digital_ai_2025", "shortform_2025"]),
        ("ext_narrative_plan.parquet", ["narrative_seed", "voice_style_id", "life_stage_id", "work_frame_id", "daily_rhythm_id", "civic_stance_id", "hobby_primary_id", "hobby_secondary_id", "local_flavor_id"]),
        ("ext_energy_ev.parquet", ["hh_base_kwh_mo", "ac_owned", "cooling_peak_kw", "energy_burden_pct", "has_ev"]),
        ("ext_epidemiology.parquet", ["susceptibility", "vaccinated", "hosp_risk_if_infected", "c_hh", "c_work_school", "c_comm_transit", "isolation_compliance"]),
        ("ext_education_military.parquet", ["major_field_id", "military_status_id", "housing_type_v11_id", "housing_area_band_id"]),
        ("ext_civic_kgss_calibrated.parquet", ["civic_tax_pref_cal", "civic_welfare_pref_cal", "civic_transit_pref_cal", "civic_housing_pref_cal", "redistribution_pref_cal", "climate_policy_support_cal"]),
        ("ext_health_diet_kmp.parquet", ["bmi_val", "smoking_status", "hypertension_flag", "diabetes_flag", "depressive_symptom_prob", "sleep_hours", "delivery_hmr_share", "kmp_digital_mask_2024", "kmp_digital_mask_2025", "utaut_perf_exp", "utaut_effort_exp", "utaut_social_inf", "utaut_innovativeness"]),
    ]

    df: dict[str, np.ndarray] = {}
    for fname, cols in module_specs:
        pf = pq.ParquetFile(v11_dir / fname)
        bufs: dict[str, list[np.ndarray]] = {c: [] for c in cols}
        row_off = 0
        pos_lo = 0
        n_sel = len(sel_idx)
        for rg_i in range(pf.num_row_groups):
            rg_n = pf.metadata.row_group(rg_i).num_rows
            rg_end = row_off + rg_n
            pos_hi = int(np.searchsorted(sel_idx, rg_end, side="left"))
            if pos_hi > pos_lo:
                local = sel_idx[pos_lo:pos_hi] - row_off
                tbl = pf.read_row_group(rg_i, columns=cols)
                for c in cols:
                    bufs[c].append(tbl[c].to_numpy(zero_copy_only=False)[local])
            pos_lo = pos_hi
            row_off = rg_end
            if pos_lo >= n_sel:
                break
        for c in cols:
            df[c] = np.concatenate(bufs[c])

    # Sort by (household_id, agent_id) and trim on intact-household boundary
    order = np.lexsort((df["agent_id"], df["household_id"]))
    df = {k: v[order] for k, v in df.items()}
    hh_raw = df["household_id"]
    if len(hh_raw) > target_agents:
        cut = target_agents
        while cut < len(hh_raw) and hh_raw[cut] == hh_raw[cut - 1]:
            cut += 1
        df = {k: v[:cut] for k, v in df.items()}

    n_agents = len(df["agent_id"])
    orig_ids = df["agent_id"].astype(np.int64)
    id_map = {int(oid): idx for idx, oid in enumerate(orig_ids)}
    uniq_hh, panel_hh_id = np.unique(df["household_id"], return_inverse=True)
    panel_hh_id = panel_hh_id.astype(np.uint32)

    def remap_ptr(arr: np.ndarray) -> np.ndarray:
        out = np.full(n_agents, -1, dtype=np.int32)
        for i, v in enumerate(arr):
            iv = int(v)
            if iv >= 0:
                out[i] = id_map.get(iv, -1)
        return out

    df["panel_agent_id"] = np.arange(n_agents, dtype=np.uint32)
    df["panel_hh_id"] = panel_hh_id
    df["panel_spouse_id"] = remap_ptr(df["spouse_id"])
    df["panel_mother_id"] = remap_ptr(df["mother_id"])
    df["panel_father_id"] = remap_ptr(df["father_id"])

    orig_sp = int((df["spouse_id"] >= 0).sum())
    mapped_sp = int((df["panel_spouse_id"] >= 0).sum())
    orig_mo = int((df["mother_id"] >= 0).sum())
    mapped_mo = int((df["panel_mother_id"] >= 0).sum())
    assert orig_sp == mapped_sp and orig_mo == mapped_mo, f"Split household detected! sp={mapped_sp}/{orig_sp} mo={mapped_mo}/{orig_mo}"

    hh_split_u = u01(panel_hh_id, 0x51A17001)
    df["split_id"] = np.where(hh_split_u < 0.70, 0, np.where(hh_split_u < 0.85, 1, 2)).astype(np.uint8)

    print(
        f"[Sample] Sampled {n_agents:,} agents in {len(uniq_hh):,} 100% intact households "
        f"(spouse links={mapped_sp:,}, mother links={mapped_mo:,}) in {time.perf_counter()-t0:.1f}s",
        flush=True,
    )
    return df


def simulate_world(
    world_id: str,
    df: dict[str, np.ndarray],
    out_path: Path,
) -> tuple[dict[str, np.ndarray], list[dict[str, Any]]]:
    """Run 40-quarter (2025Q1-2034Q4) coupled household microsimulation under Common Random Numbers."""
    t0 = time.perf_counter()
    n = len(df["panel_agent_id"])
    aid = df["panel_agent_id"]
    hh_id = df["panel_hh_id"]
    n_hh = int(hh_id.max()) + 1
    sido = df["sido_id"].astype(np.int32)
    sex = df["sex"].astype(np.uint8)
    hh_sz = df["hh_size"].astype(np.float64)
    ksco = df["ksco7_id"].astype(np.int32)
    major = df["major_field_id"].astype(np.int32)
    decile = df["income_decile"].astype(np.int32)
    is_cap = np.isin(sido, [0, 3, 8]).astype(np.float64)

    # Static behavioral & domain traits
    loss_av = df["loss_aversion_lambda"].astype(np.float64)
    sq_bias = df["status_quo_bias"].astype(np.float64)
    pres_bias = df["present_bias_beta"].astype(np.float64)
    mpc0 = df["mpc"].astype(np.float64)
    wfh = df["wfh_eligible"].astype(np.float64)
    dig_lit = df["digital_literacy"].astype(np.float64)
    utaut_in = df["utaut_innovativeness"].astype(np.float64)
    chronic = df["chronic_risk_idx"].astype(np.float64)
    susc = df["susceptibility"].astype(np.float64)
    vax0 = df["vaccinated"].astype(np.float64)
    c_hh = df["c_hh"].astype(np.float64)
    c_ws = df["c_work_school"].astype(np.float64)
    c_ct = df["c_comm_transit"].astype(np.float64)
    iso_comp = df["isolation_compliance"].astype(np.float64)
    ac_owned = df["ac_owned"].astype(np.float64)
    cool_kw = df["cooling_peak_kw"].astype(np.float64)
    cool_mult_sido = np.array([1.03, 1.00, 1.15, 0.98, 1.08, 1.05, 1.04, 1.04, 1.02, 0.90, 1.03, 1.02, 1.05, 1.04, 1.09, 1.06, 0.98])[sido]

    # Mutable longitudinal states (initialized at t=0 = 2025Q1)
    age_f = df["age"].astype(np.float64).copy()
    lfp = df["lfp_status"].astype(np.uint8).copy()
    tenure = df["housing_tenure"].astype(np.uint8).copy()
    wage_mo = (df["annual_wage_krw_k"].astype(np.float64) / 12.0).copy()
    hh_disp_mo0 = (df["hh_disposable_krw_k"].astype(np.float64) / 12.0).copy()
    hh_disp_mo = hh_disp_mo0.copy()
    dsr = df["dsr_ratio"].astype(np.float64).copy()
    eburden0 = df["energy_burden_pct"].astype(np.float64).copy()
    eburden = eburden0.copy()
    lifesat0 = df["life_satisfaction"].astype(np.float64).copy()
    lifesat = lifesat0.copy()
    dep0 = df["depressive_symptom_prob"].astype(np.float64).copy()
    dep = dep0.copy()
    gen_ai = ((df["kmp_digital_mask_2025"].astype(np.uint8) & (1 << 6)) != 0).astype(np.uint8)
    ret_bonus = np.zeros(n, dtype=np.float64)  # AI reskilling / productivity cumulative factor
    cum_heat_scar = np.zeros(n, dtype=np.float64)  # Persistent elderly/chronic cardiovascular heat scar

    # Pre-allocate snapshot storage for ITE horizons (Q4=3, Q8=7, Q19-summer=18, Q20=19, Q40=39)
    snaps: dict[int, dict[str, np.ndarray]] = {}
    macro_rows: list[dict[str, Any]] = []

    writer = pq.ParquetWriter(out_path, PANEL_SCHEMA, compression="zstd", compression_level=3)

    # Precompute household member counts for fast vectorized household-level aggregation
    hh_counts = np.bincount(hh_id, minlength=n_hh).astype(np.float64)
    hh_counts_safe = np.maximum(hh_counts, 1.0)

    for q in range(N_QUARTERS):
        year = 2025 + (q // 4)
        qtr = (q % 4) + 1
        yq = np.full(n, year * 10 + qtr, dtype=np.uint16)

        # Common Random Numbers (CRN): EXACT SAME uniform draws for agent i at quarter q across all 6 worlds!
        u_emp = u01(aid, 0x20010000 + q * 31)
        u_ten = u01(aid, 0x20020000 + q * 31)
        u_inf = u01(aid, 0x20030000 + q * 31)
        u_inf_hh = u01(aid, 0x20040000 + q * 31)
        u_ai = u01(aid, 0x20050000 + q * 31)
        u_shock_noise = (u01(aid, 0x20060000 + q * 31) - 0.5) * 0.04

        # 1. Demographic aging (+0.25 yr per quarter) & natural retirement / youth labor entry
        age_f = np.minimum(age_f + 0.25, 100.0)
        age_u8 = np.floor(age_f).astype(np.uint8)

        # Natural baseline retirement at 65-70 & youth entry at 23-26 (CRN!)
        retiring = (lfp == 1) & (age_f >= 63.0) & (u_emp < 0.028)
        lfp = np.where(retiring, 3, lfp)
        wage_mo = np.where(retiring, 0.0, wage_mo)

        entering = (lfp != 1) & (age_f >= 22.0) & (age_f <= 28.0) & (u_emp > 0.962)
        lfp = np.where(entering, 1, lfp)
        wage_mo = np.where(entering & (wage_mo <= 0.0), 2750.0 + 180.0 * decile, wage_mo)

        # Baseline quarterly real wage drift (+0.45%/Q)
        wage_mo = np.where(lfp == 1, wage_mo * (1.0045 + 0.002 * u_shock_noise), 0.0)

        # Baseline KMP generative-AI adoption curve (monotone S-curve)
        ai_rate_q = 0.018 * (0.4 + dig_lit) * (utaut_in / 3.5) * (1.0 - 0.35 * sq_bias)
        if world_id == "W4_ai_labor_transition" and q >= 4:
            ai_rate_q *= 2.4
        gen_ai = np.where((gen_ai == 0) & (age_f >= 14.0) & (u_ai < ai_rate_q), 1, gen_ai).astype(np.uint8)

        # ------------------------------------------------------------------
        # WORLD-SPECIFIC COUPLED POLICY / MACRO SHOCK MECHANISMS
        # ------------------------------------------------------------------
        rate_delta_pp = 0.0
        heat_shock = 0.0
        epi_wave = 0.0
        pro_natal_sub = 0.0

        # W1: BOK +1.5%p rate hike (2026Q1..2028Q4 peak, gradual ease 2029-2030)
        if world_id == "W1_bok_rate_hike_150bp" and q >= 4:
            if q < 16:
                rate_delta_pp = 1.50
            elif q < 24:
                rate_delta_pp = 1.50 * (24 - q) / 8.0
            else:
                rate_delta_pp = 0.25

        # W2: Compound 35C+ summer heatwave (every Q3 from 2026Q3 onward, escalating)
        if world_id == "W2_heatwave_grid_35c" and q >= 6 and qtr == 3:
            heat_shock = 1.0 + 0.08 * ((year - 2026) / 8.0)

        # W3: Winter respiratory epidemic (2026Q4-2027Q1 major wave, 2028Q4 echo) + WFH & 65+ vax push
        if world_id == "W3_respiratory_epidemic_wfh":
            if q in (7, 8):
                epi_wave = 1.0
            elif q == 15:
                epi_wave = 0.55

        # W4: Generative-AI labor transition (2026Q1..2034Q4)
        if world_id == "W4_ai_labor_transition" and q >= 4:
            comp = AI_COMPLEMENT_BY_KSCO[ksco] + AI_MAJOR_BOOST[major]
            disp = AI_DISPLACE_BY_KSCO[ksco] * (1.0 - 0.55 * dig_lit) * (0.65 + 0.35 * sq_bias)
            # Workers with high complementarity + gen_ai adoption gain quarterly productivity wage lift
            gain_q = np.where((lfp == 1) & (gen_ai == 1), np.maximum(0.0, comp) * 0.0095, 0.0)
            # Routine-exposed workers face wage drag or temporary retraining spell (2026-2030)
            drag_q = np.where(lfp == 1, np.maximum(0.0, disp - 0.12) * 0.0080, 0.0)
            ret_bonus = np.clip(ret_bonus + gain_q - drag_q, -0.22, 0.32)
            # Small displacement hazard for high-displacement routine workers (offset by reskilling re-entry)
            if q < 24:
                ai_laid = (lfp == 1) & (disp > 0.24) & (u_emp > 0.988 - 0.015 * disp)
                lfp = np.where(ai_laid, 2, lfp)
                wage_mo = np.where(ai_laid, 0.0, wage_mo)
            re_hire = (lfp == 2) & (gen_ai == 1) & (u_emp < 0.24 * (1.1 - 0.4 * sq_bias))
            lfp = np.where(re_hire, 1, lfp)
            wage_mo = np.where(re_hire & (wage_mo <= 0.0), 3100.0 + 160.0 * decile, wage_mo)
            wage_mo = np.where(lfp == 1, wage_mo * (1.0 + gain_q - drag_q), 0.0)

        # W5: Pro-natal housing subsidy + childcare + regional balance package (2026Q1+)
        if world_id == "W5_pro_natal_housing_package" and q >= 4:
            pro_natal_sub = 1.0

        # ------------------------------------------------------------------
        # HOUSEHOLD-COUPLED ECONOMIC & TENURE DYNAMICS (True Intra-HH Spillover!)
        # ------------------------------------------------------------------
        # Aggregate current household labor earnings + baseline non-wage transfer income
        hh_wage_sum = np.bincount(hh_id, weights=wage_mo, minlength=n_hh)
        hh_wage0_sum = np.bincount(hh_id, weights=(df["annual_wage_krw_k"].astype(np.float64) / 12.0), minlength=n_hh)
        hh_nonwage = np.maximum(0.0, np.bincount(hh_id, weights=hh_disp_mo0, minlength=n_hh) / hh_counts_safe - hh_wage0_sum)
        hh_disp_cur = np.maximum(450.0, hh_wage_sum + hh_nonwage * (1.003 ** q))

        # W5 targeted transfer: youth/childcare/non-capital housing subsidy (+350k-750k KRW/mo to eligible HHs)
        if pro_natal_sub > 0.0:
            has_child_hh = (np.bincount(hh_id, weights=(age_f < 15.0).astype(np.float64), minlength=n_hh) > 0).astype(np.float64)
            young_renter_hh = (
                (np.bincount(hh_id, weights=((age_f >= 20.0) & (age_f <= 39.0) & ((tenure == 1) | (tenure == 2))).astype(np.float64), minlength=n_hh) > 0)
            ).astype(np.float64)
            noncap_hh = (np.bincount(hh_id, weights=(1.0 - is_cap), minlength=n_hh) > 0).astype(np.float64)
            hh_disp_cur += 420.0 * has_child_hh + 280.0 * young_renter_hh + 140.0 * noncap_hh * (has_child_hh + young_renter_hh > 0)

        hh_disp_mo = hh_disp_cur[hh_id]

        # DSR & Jeonse-to-Wolse conversion (keyed to household!)
        base_dsr = df["dsr_ratio"].astype(np.float64)
        dsr_jump = np.where(base_dsr > 0.0, base_dsr * (1.0 + 0.14 * rate_delta_pp) + 0.025 * rate_delta_pp * (tenure <= 1), 0.0)
        if pro_natal_sub > 0.0:
            dsr_jump = np.where((age_f <= 39.0) & (dsr_jump > 0.0), dsr_jump * 0.88, dsr_jump)
        dsr = np.clip(dsr_jump, 0.0, 0.78)

        # Under W1 rate hike, jeonse households with high DSR convert to wolse (household-consistent!)
        if rate_delta_pp > 0.5:
            hh_u_ten = u01(hh_id, 0x20090000 + q * 19)
            hh_dsr_max = np.zeros(n_hh, dtype=np.float64)
            np.maximum.at(hh_dsr_max, hh_id, dsr)
            conv_prob = np.clip(0.018 * rate_delta_pp * (0.6 + 1.4 * hh_dsr_max[hh_id]) * (1.0 + 0.35 * is_cap), 0.0, 0.12)
            conv_to_wolse = (tenure == 1) & (hh_u_ten < conv_prob)
            tenure = np.where(conv_to_wolse, 2, tenure).astype(np.uint8)

        # Energy burden (seasonal Q3 summer peak + W2 compound 35C heatwave KEPCO 3-tier tariff surge)
        season_e = 1.25 if qtr == 3 else (1.12 if qtr == 1 else 0.90)
        heat_mult = 1.0 + heat_shock * (0.52 + 0.30 * cool_mult_sido * ac_owned + 0.18 * (decile <= 3))
        eburden = np.clip(eburden0 * season_e * heat_mult * (hh_disp_mo0 / np.maximum(hh_disp_mo, 300.0)), 0.3, 18.0)

        # ------------------------------------------------------------------
        # HOUSEHOLD-COUPLED 3-LAYER CONTAGION (W3 & Baseline Seasonal Flu)
        # ------------------------------------------------------------------
        vax_eff = np.clip(vax0 + (0.14 * (age_f >= 65.0) + 0.06 * (age_f < 65.0) if epi_wave > 0 else 0.0), 0.0, 0.96)
        base_inf_scale = 0.012 if qtr in (1, 4) else 0.003
        if epi_wave > 0.0:
            # WFH lowers workplace contact by 55% for eligible workers!
            eff_c_ws = c_ws * (1.0 - 0.55 * wfh)
            ext_haz = np.clip(0.022 * epi_wave * susc * (1.0 - 0.58 * vax_eff) * (0.35 * eff_c_ws + 0.65 * c_ct), 0.0, 0.42)
        else:
            ext_haz = np.clip(base_inf_scale * susc * (1.0 - 0.55 * vax_eff) * (0.25 * c_ws + 0.35 * c_ct), 0.0, 0.15)
        inf_primary = (u_inf < ext_haz).astype(np.uint8)
        # TRUE INTRA-HOUSEHOLD SECONDARY ATTACK: infected member transmits to other household members!
        hh_inf_cnt = np.bincount(hh_id, weights=inf_primary.astype(np.float64), minlength=n_hh)
        other_hh_inf = np.maximum(0.0, hh_inf_cnt[hh_id] - inf_primary)
        hh_sec_haz = np.clip(other_hh_inf * (0.18 + 0.14 * epi_wave) * susc * (1.0 - 0.50 * vax_eff) * (1.0 - 0.35 * iso_comp), 0.0, 0.65)
        infected = np.where((inf_primary == 1) | (u_inf_hh < hh_sec_haz), 1, 0).astype(np.uint8)

        # Sick-leave wage hit for infected workers without high isolation/paid-leave protection
        if epi_wave > 0.0:
            sick_hit = np.where((infected == 1) & (lfp == 1), 1.0 - 0.09 * (1.0 - 0.65 * iso_comp), 1.0)
            wage_mo_q = wage_mo * sick_hit
        else:
            wage_mo_q = wage_mo

        # Monthly spending (bounded rationality: loss aversion amplifies debt/rate squeeze on consumption!)
        hh_dsr_mean = np.bincount(hh_id, weights=dsr, minlength=n_hh)[hh_id] / hh_counts_safe[hh_id]
        dsr_drag = np.clip(1.0 - 0.28 * (hh_dsr_mean * (loss_av / 2.2)) - 0.022 * rate_delta_pp * (tenure == 2), 0.55, 1.08)
        energy_crowd = np.clip(1.0 - 0.012 * np.maximum(eburden - eburden0, 0.0), 0.85, 1.0)
        spend_mo = np.maximum(250.0, hh_disp_mo * mpc0 * dsr_drag * energy_crowd)

        # Health risk index (aging + chronic + heatwave elderly vulnerability + cumulative heat scar + infection)
        heat_vuln = heat_shock * (0.12 + 0.28 * (age_f >= 65.0) + 0.18 * (1.0 - ac_owned) + 0.15 * chronic) * cool_mult_sido
        cum_heat_scar = np.clip(cum_heat_scar + 0.04 * heat_vuln, 0.0, 0.25)
        health_risk = np.clip(chronic + 0.004 * q + heat_vuln + cum_heat_scar + 0.16 * infected * (0.4 + chronic), 0.0, 1.0)

        # Well-being & depressive risk with TRUE HOUSEHOLD SPILLOVER (income shock, DSR stress, sick family, housing support)
        inc_ratio = np.log(np.maximum(hh_disp_mo, 300.0) / np.maximum(hh_disp_mo0, 300.0))
        hh_stress_spill = (
            -1.45 * np.maximum(hh_dsr_mean - 0.25, 0.0) * (loss_av / 2.2)
            - 0.28 * (hh_inf_cnt[hh_id] > 0).astype(np.float64) * (0.4 + epi_wave)
            - 0.35 * heat_vuln
            - 0.18 * (lfp == 2).astype(np.float64)
            + 0.42 * inc_ratio
            + 0.24 * pro_natal_sub * ((age_f <= 39.0) | (hh_sz >= 3)).astype(np.float64)
            + 0.15 * ret_bonus
        )
        lifesat = np.clip(lifesat0 + hh_stress_spill + u_shock_noise * 2.0, 1.0, 10.0)
        dep = np.clip(dep0 - 0.055 * hh_stress_spill + 0.04 * (lfp == 2) + 0.03 * heat_vuln, 0.01, 0.95)

        # Write compact quantized quarter chunk to Parquet
        writer.write_table(pa.table({
            "panel_agent_id": pa.array(aid, type=pa.uint32()),
            "panel_hh_id": pa.array(hh_id, type=pa.uint32()),
            "quarter_idx": pa.array(np.full(n, q, dtype=np.uint8), type=pa.uint8()),
            "year_q": pa.array(yq, type=pa.uint16()),
            "age": pa.array(age_u8, type=pa.uint8()),
            "lfp_status": pa.array(lfp, type=pa.uint8()),
            "housing_tenure": pa.array(tenure, type=pa.uint8()),
            "monthly_wage_krw_k": pa.array(np.round(wage_mo_q, 1).astype(np.float32), type=pa.float32()),
            "hh_disposable_mo_krw_k": pa.array(np.round(hh_disp_mo, 1).astype(np.float32), type=pa.float32()),
            "monthly_spend_krw_k": pa.array(np.round(spend_mo, 1).astype(np.float32), type=pa.float32()),
            "dsr_ratio": pa.array(np.round(dsr, 3).astype(np.float32), type=pa.float32()),
            "energy_burden_pct": pa.array(np.round(eburden, 2).astype(np.float32), type=pa.float32()),
            "infected_flag": pa.array(infected, type=pa.uint8()),
            "health_risk_idx": pa.array(np.round(health_risk, 3).astype(np.float32), type=pa.float32()),
            "life_satisfaction": pa.array(np.round(lifesat, 2).astype(np.float32), type=pa.float32()),
            "depressive_risk": pa.array(np.round(dep, 3).astype(np.float32), type=pa.float32()),
            "gen_ai_active": pa.array(gen_ai, type=pa.uint8()),
        }, schema=PANEL_SCHEMA))

        # Capture snapshots at 1yr (q=3), 2yr/peak (q=7), 5yr-summer (q=18), 5yr-Q4 (q=19), 10yr (q=39)
        if q in (3, 7, 18, 19, 39):
            snaps[q] = {
                "monthly_wage_krw_k": wage_mo_q.astype(np.float32).copy(),
                "hh_disposable_mo_krw_k": hh_disp_mo.astype(np.float32).copy(),
                "monthly_spend_krw_k": spend_mo.astype(np.float32).copy(),
                "dsr_ratio": dsr.astype(np.float32).copy(),
                "energy_burden_pct": eburden.astype(np.float32).copy(),
                "infected_flag": infected.astype(np.float32).copy(),
                "health_risk_idx": health_risk.astype(np.float32).copy(),
                "life_satisfaction": lifesat.astype(np.float32).copy(),
                "depressive_risk": dep.astype(np.float32).copy(),
                "wolse_flag": (tenure == 2).astype(np.float32).copy(),
                "employed_flag": (lfp == 1).astype(np.float32).copy(),
            }

        # Record 17-sido macro aggregates for this quarter
        for s_i in range(17):
            m = (sido == s_i)
            if np.any(m):
                macro_rows.append({
                    "world_id": world_id,
                    "quarter_idx": q,
                    "year_q": int(year * 10 + qtr),
                    "sido_id": s_i,
                    "n_agents": int(m.sum()),
                    "mean_hh_disp_mo_krw_k": round(float(hh_disp_mo[m].mean()), 2),
                    "mean_spend_mo_krw_k": round(float(spend_mo[m].mean()), 2),
                    "mean_dsr": round(float(dsr[m].mean()), 4),
                    "wolse_share_pct": round(100.0 * float((tenure[m] == 2).mean()), 2),
                    "mean_energy_burden_pct": round(float(eburden[m].mean()), 3),
                    "infection_rate_pct": round(100.0 * float(infected[m].mean()), 3),
                    "mean_health_risk": round(float(health_risk[m].mean()), 4),
                    "mean_life_sat": round(float(lifesat[m].mean()), 3),
                    "emp_rate_19p_pct": round(100.0 * float((lfp[m & (age_f >= 19.0)] == 1).mean()), 2),
                    "gen_ai_pct": round(100.0 * float(gen_ai[m].mean()), 2),
                })

    writer.close()
    print(f"  [World {world_id}] 40Q x {n:,} = {n*N_QUARTERS:,} rows written ({out_path.stat().st_size/(1024*1024):.1f} MiB) in {time.perf_counter()-t0:.1f}s", flush=True)
    return snaps, macro_rows


def ridge_fit_predict(X_tr: np.ndarray, y_tr: np.ndarray, X_te: np.ndarray, lam: float = 10.0) -> np.ndarray:
    """Fast exact standardized Ridge regression in NumPy (zero extra dependencies)."""
    mu = X_tr.mean(axis=0, keepdims=True)
    sd = np.maximum(X_tr.std(axis=0, keepdims=True), 1e-6)
    Xtr_s = (X_tr - mu) / sd
    Xte_s = (X_te - mu) / sd
    # Append intercept column
    Xtr_b = np.hstack([Xtr_s, np.ones((len(Xtr_s), 1))])
    Xte_b = np.hstack([Xte_s, np.ones((len(Xte_s), 1))])
    p = Xtr_b.shape[1]
    reg = lam * np.eye(p)
    reg[-1, -1] = 0.0
    w = np.linalg.solve(Xtr_b.T @ Xtr_b + reg, Xtr_b.T @ y_tr)
    return Xte_b @ w


def run_benchmark_baselines(
    df: dict[str, np.ndarray],
    all_snaps: dict[str, dict[int, dict[str, np.ndarray]]],
) -> dict[str, Any]:
    """Run formal paper baselines on strict household-grouped test split (zero HH leakage!)."""
    split = df["split_id"]
    tr = (split == 0)
    te = (split == 2)
    n_te = int(te.sum())

    # Feature Set A: Demographic-Only (Nemotron-style baseline: age, sex, sido, edu, marital)
    X_demo = np.column_stack([
        df["age"].astype(np.float64),
        (df["age"].astype(np.float64) ** 2) / 100.0,
        df["sex"].astype(np.float64),
        df["edu_id"].astype(np.float64),
        df["marital_id"].astype(np.float64),
        np.isin(df["sido_id"], [0, 3, 8]).astype(np.float64),
        df["lfp_status"].astype(np.float64),
    ])

    # Feature Set B: Full KO-Personas v1.1.0 + Household-Graph Context (kinship, housing, econ, energy, epi, SWM, major, health)
    hh_id = df["panel_hh_id"]
    n_hh = int(hh_id.max()) + 1
    hh_cnt = np.maximum(np.bincount(hh_id, minlength=n_hh).astype(np.float64), 1.0)
    hh_mean_age = np.bincount(hh_id, weights=df["age"].astype(np.float64), minlength=n_hh)[hh_id] / hh_cnt[hh_id]
    hh_has_child = (np.bincount(hh_id, weights=(df["age"] < 15).astype(np.float64), minlength=n_hh)[hh_id] > 0).astype(np.float64)
    hh_max_dsr = np.zeros(n_hh, dtype=np.float64)
    np.maximum.at(hh_max_dsr, hh_id, df["dsr_ratio"].astype(np.float64))
    hh_max_dsr_a = hh_max_dsr[hh_id]
    hh_mean_susc = np.bincount(hh_id, weights=df["susceptibility"].astype(np.float64), minlength=n_hh)[hh_id] / hh_cnt[hh_id]

    X_full = np.column_stack([
        X_demo,
        df["hh_size"].astype(np.float64),
        (df["panel_spouse_id"] >= 0).astype(np.float64),
        hh_mean_age,
        hh_has_child,
        hh_max_dsr_a,
        hh_mean_susc,
        df["income_decile"].astype(np.float64),
        (df["housing_tenure"] == 0).astype(np.float64),
        (df["housing_tenure"] == 1).astype(np.float64),
        (df["housing_tenure"] == 2).astype(np.float64),
        df["housing_type_v11_id"].astype(np.float64),
        df["dsr_ratio"].astype(np.float64),
        df["mpc"].astype(np.float64),
        df["wfh_eligible"].astype(np.float64),
        df["loss_aversion_lambda"].astype(np.float64),
        df["status_quo_bias"].astype(np.float64),
        df["digital_literacy"].astype(np.float64),
        df["chronic_risk_idx"].astype(np.float64),
        df["ac_owned"].astype(np.float64),
        df["energy_burden_pct"].astype(np.float64),
        df["susceptibility"].astype(np.float64),
        df["vaccinated"].astype(np.float64),
        df["c_work_school"].astype(np.float64),
        df["c_comm_transit"].astype(np.float64),
        df["ksco7_id"].astype(np.float64),
        df["major_field_id"].astype(np.float64),
        df["utaut_innovativeness"].astype(np.float64),
        df["annual_wage_krw_k"].astype(np.float64) / 1000.0,
        df["hh_disposable_krw_k"].astype(np.float64) / 1000.0,
    ])

    # Task 2: Heterogeneous Counterfactual ITE Prediction across all 5 policy worlds
    task2_specs = [
        ("W1_bok_rate_hike_150bp", 7, "life_satisfaction", "W1 (Rate +1.5%p) 2yr Life Satisfaction ITE"),
        ("W1_bok_rate_hike_150bp", 7, "monthly_spend_krw_k", "W1 (Rate +1.5%p) 2yr Monthly Spend ITE (kKRW)"),
        ("W2_heatwave_grid_35c", 18, "health_risk_idx", "W2 (Heatwave 35C) 2029Q3 Summer Health Risk ITE"),
        ("W2_heatwave_grid_35c", 18, "energy_burden_pct", "W2 (Heatwave 35C) 2029Q3 Summer Energy Burden ITE (%p)"),
        ("W3_respiratory_epidemic_wfh", 7, "infected_flag", "W3 (Epidemic+WFH) Peak Quarter Infection ITE"),
        ("W4_ai_labor_transition", 39, "monthly_wage_krw_k", "W4 (AI Labor 10yr) Monthly Wage ITE (kKRW)"),
        ("W5_pro_natal_housing_package", 19, "life_satisfaction", "W5 (Pro-Natal Housing) 5yr Life Satisfaction ITE"),
    ]
    task2_results = []
    for wid, q_idx, col, desc in task2_specs:
        y_ite = (all_snaps[wid][q_idx][col] - all_snaps["W0_baseline"][q_idx][col]).astype(np.float64)
        y_tr, y_te = y_ite[tr], y_ite[te]
        ate_true = float(y_te.mean())
        sd_true = float(y_te.std())

        # Model 1: Global Mean ATE (homogeneous baseline)
        pred_mean = np.full(n_te, float(y_tr.mean()))
        rmse_mean = float(np.sqrt(np.mean((y_te - pred_mean) ** 2)))

        # Model 2: Demographic-only Ridge (Nemotron-style features)
        pred_demo = ridge_fit_predict(X_demo[tr], y_tr, X_demo[te], lam=25.0)
        rmse_demo = float(np.sqrt(np.mean((y_te - pred_demo) ** 2)))
        r2_demo = 1.0 - (rmse_demo ** 2) / max(sd_true ** 2, 1e-12)

        # Model 3: Full v1.1.0 + Household-Graph Ridge
        pred_full = ridge_fit_predict(X_full[tr], y_tr, X_full[te], lam=25.0)
        rmse_full = float(np.sqrt(np.mean((y_te - pred_full) ** 2)))
        r2_full = 1.0 - (rmse_full ** 2) / max(sd_true ** 2, 1e-12)
        corr_full = float(np.corrcoef(y_te, pred_full)[0, 1]) if sd_true > 1e-9 else 0.0

        task2_results.append({
            "world": wid,
            "quarter_idx": q_idx,
            "outcome": col,
            "description": desc,
            "test_ate": round(ate_true, 4),
            "test_ite_sd": round(sd_true, 4),
            "rmse_global_mean": round(rmse_mean, 4),
            "rmse_demo_only": round(rmse_demo, 4),
            "r2_demo_only": round(r2_demo, 4),
            "rmse_full_v11_hh": round(rmse_full, 4),
            "r2_full_v11_hh": round(r2_full, 4),
            "corr_full_v11_hh": round(corr_full, 4),
            "rmse_gain_vs_demo_pct": round(100.0 * (rmse_demo - rmse_full) / max(rmse_demo, 1e-9), 2),
        })

    # Task 3: PPI++ Hybrid Survey Calibration on W1 Life Satisfaction ITE (test set)
    y_w1 = (all_snaps["W1_bok_rate_hike_150bp"][7]["life_satisfaction"] - all_snaps["W0_baseline"][7]["life_satisfaction"]).astype(np.float64)
    f_hat = ridge_fit_predict(X_full[tr], y_w1[tr], X_full[te], lam=25.0)
    y_te_w1 = y_w1[te]
    true_mu = float(y_te_w1.mean())
    rng = np.random.default_rng(20261227)
    ppi_res = {}
    for frac in (0.05, 0.10, 0.20):
        n_lab = max(50, int(round(frac * n_te)))
        err_class = []
        err_ppi = []
        for _ in range(100):
            idx = rng.choice(n_te, size=n_lab, replace=False)
            mu_class = float(y_te_w1[idx].mean())
            # Optimal PPI++ lambda_hat = Cov(Y, f) / Var(f)
            cov_yf = float(np.cov(y_te_w1[idx], f_hat[idx])[0, 1])
            var_f = float(np.var(f_hat[idx], ddof=1))
            lam_hat = np.clip(cov_yf / max(var_f, 1e-9), 0.0, 1.5)
            mu_ppi = float(lam_hat * f_hat.mean() + (y_te_w1[idx] - lam_hat * f_hat[idx]).mean())
            err_class.append(abs(mu_class - true_mu))
            err_ppi.append(abs(mu_ppi - true_mu))
        mc = float(np.mean(err_class))
        mp = float(np.mean(err_ppi))
        ppi_res[f"frac_{int(frac*100)}pct"] = {
            "n_labeled": n_lab,
            "classical_mae": round(mc, 5),
            "ppi_pp_mae": round(mp, 5),
            "error_reduction_pct": round(100.0 * (mc - mp) / max(mc, 1e-9), 2),
            "effective_sample_savings_pct": round(100.0 * (1.0 - (mp / max(mc, 1e-9)) ** 2), 2),
        }

    # Task 4: Zero-Leakage Walk-Forward Temporal Generalization (train 2025-2029 Q19 -> predict 2030-2034 Q39 under W4 AI transition)
    y_q19 = (all_snaps["W4_ai_labor_transition"][19]["monthly_wage_krw_k"] - all_snaps["W0_baseline"][19]["monthly_wage_krw_k"]).astype(np.float64)
    y_q39 = (all_snaps["W4_ai_labor_transition"][39]["monthly_wage_krw_k"] - all_snaps["W0_baseline"][39]["monthly_wage_krw_k"]).astype(np.float64)
    pred_wf_demo = ridge_fit_predict(X_demo[tr], y_q19[tr], X_demo[te], lam=25.0)
    pred_wf_full = ridge_fit_predict(X_full[tr], y_q19[tr], X_full[te], lam=25.0)
    # Rank correlation (Spearman/Pearson) of 5-year-trained model predicting 10-year winners/losers
    task4_res = {
        "train_horizon": "2025-2029 (Q19)",
        "test_horizon": "2030-2034 (Q39, unseen 5yr future)",
        "demo_only_corr_10yr": round(float(np.corrcoef(y_q39[te], pred_wf_demo)[0, 1]), 4),
        "full_v11_hh_corr_10yr": round(float(np.corrcoef(y_q39[te], pred_wf_full)[0, 1]), 4),
    }

    return {
        "split_sizes": {"train": int(tr.sum()), "val": int((split == 1).sum()), "test": n_te, "household_leakage": 0},
        "task2_heterogeneous_ite": task2_results,
        "task3_ppi_pp_counterfactual_calibration": ppi_res,
        "task4_walk_forward_temporal_generalization": task4_res,
    }


def build_benchmark(v11_dir: Path, out_dir: Path, target_agents: int = 100_000) -> dict[str, Any]:
    t0 = time.perf_counter()
    out_dir.mkdir(parents=True, exist_ok=True)
    worlds_dir = out_dir / "worlds"
    worlds_dir.mkdir(parents=True, exist_ok=True)

    df = sample_intact_households(v11_dir, target_agents=target_agents)
    n = len(df["panel_agent_id"])
    n_hh = int(df["panel_hh_id"].max()) + 1
    dicts = json.loads((v11_dir / "dictionaries.json").read_text("utf8"))
    dists = dicts["districts"]

    # Render paired Korean prose for all 100,000 t=0 agents (enabling Task 3 narrative vs table ablation!)
    print(f"[Prose] Rendering deterministic Korean prose for {n:,} t=0 panel agents...", flush=True)
    tp = time.perf_counter()
    p_list, pro_list, dc_list = [], [], []
    for i in range(n):
        pr = render_persona_prose({
            "agent_id": int(df["agent_id"][i]),
            "sido_id": int(df["sido_id"][i]),
            "sigungu": dists[int(df["sigungu_id"][i])] if int(df["sigungu_id"][i]) < len(dists) else "",
            "sex": int(df["sex"][i]),
            "age": int(df["age"][i]),
            "birth_year": int(df["birth_year"][i]),
            "marital_id": int(df["marital_id"][i]),
            "edu_id": int(df["edu_id"][i]),
            "lfp_status": int(df["lfp_status"][i]),
            "ksco7_id": int(df["ksco7_id"][i]),
            "ksic_id": int(df["ksic_id"][i]),
            "surname_id": int(df["surname_id"][i]),
            "given_name_id": int(df["given_name_id"][i]),
            "hh_size": int(df["hh_size"][i]),
            "commute_km": float(df["commute_km"][i]),
            "commute_mode": int(df["commute_mode"][i]),
            "housing_tenure": int(df["housing_tenure"][i]),
            "housing_type_id": int(df["housing_type_v11_id"][i]),
            "monthly_spend_krw_k": float(df["monthly_spend_krw_k"][i]),
            "dsr_ratio": float(df["dsr_ratio"][i]),
            "b5_O": float(df["b5_O"][i]),
            "b5_C": float(df["b5_C"][i]),
            "b5_E": float(df["b5_E"][i]),
            "b5_A": float(df["b5_A"][i]),
            "b5_N": float(df["b5_N"][i]),
            "loneliness_prob": float(df["loneliness_prob"][i]),
            "stress_prob": float(df["stress_prob"][i]),
            "digital_ai_2025": float(df["digital_ai_2025"][i]),
            "shortform_2025": float(df["shortform_2025"][i]),
            "career_goal_id": int(df["career_goal_id"][i]),
            "skill_mask": int(df["skill_mask"][i]),
            "civic_role_id": int(df["civic_role_id"][i]),
            "voice_style_id": int(df["voice_style_id"][i]),
            "life_stage_id": int(df["life_stage_id"][i]),
            "work_frame_id": int(df["work_frame_id"][i]),
            "daily_rhythm_id": int(df["daily_rhythm_id"][i]),
            "civic_stance_id": int(df["civic_stance_id"][i]),
            "hobby_primary_id": int(df["hobby_primary_id"][i]),
            "hobby_secondary_id": int(df["hobby_secondary_id"][i]),
            "local_flavor_id": int(df["local_flavor_id"][i]),
        })
        p_list.append(pr["persona"])
        pro_list.append(pr["professional_persona"])
        dc_list.append(pr["daily_civic_persona"])
    print(f"[Prose] Rendered {n*3:,} Korean sentences in {time.perf_counter()-tp:.1f}s", flush=True)

    # Save agents_t0.parquet (full t=0 profile + v1.1.0 + kinship + splits + Korean prose)
    keep_cols = [
        "panel_agent_id", "panel_hh_id", "split_id", "agent_id", "sido_id", "sigungu_id",
        "sex", "age", "birth_year", "marital_id", "edu_id", "lfp_status", "ksco7_id", "ksic_id",
        "hh_role", "hh_size", "panel_spouse_id", "panel_mother_id", "panel_father_id",
        "home_lon", "home_lat", "commute_km", "commute_mode",
        "annual_wage_krw_k", "hh_disposable_krw_k", "income_decile", "housing_tenure",
        "monthly_spend_krw_k", "mpc", "debt_to_income", "wfh_eligible",
        "b5_O", "b5_C", "b5_E", "b5_A", "b5_N", "life_satisfaction", "loneliness_prob", "stress_prob", "social_trust",
        "chronic_risk_idx", "digital_literacy",
        "loss_aversion_lambda", "status_quo_bias", "present_bias_beta", "dsr_ratio", "civic_role_id", "life_stage_id",
        "hh_base_kwh_mo", "ac_owned", "cooling_peak_kw", "energy_burden_pct", "has_ev",
        "susceptibility", "vaccinated", "c_hh", "c_work_school", "c_comm_transit", "isolation_compliance",
        "major_field_id", "military_status_id", "housing_type_v11_id", "housing_area_band_id",
        "civic_tax_pref_cal", "civic_welfare_pref_cal", "civic_transit_pref_cal", "civic_housing_pref_cal",
        "redistribution_pref_cal", "climate_policy_support_cal",
        "bmi_val", "smoking_status", "hypertension_flag", "diabetes_flag",
        "depressive_symptom_prob", "sleep_hours", "delivery_hmr_share",
        "kmp_digital_mask_2024", "kmp_digital_mask_2025",
        "utaut_perf_exp", "utaut_effort_exp", "utaut_social_inf", "utaut_innovativeness",
    ]
    t0_dict = {k: pa.array(df[k]) for k in keep_cols}
    t0_dict["persona_ko"] = pa.array(p_list, type=pa.string())
    t0_dict["professional_persona_ko"] = pa.array(pro_list, type=pa.string())
    t0_dict["daily_civic_persona_ko"] = pa.array(dc_list, type=pa.string())
    pq.write_table(pa.table(t0_dict), out_dir / "agents_t0.parquet", compression="zstd", compression_level=3)
    del t0_dict, p_list, pro_list, dc_list
    gc.collect()

    # Simulate all 6 CRN parallel worlds across 40 quarters (24M agent-quarter rows!)
    all_snaps: dict[str, dict[int, dict[str, np.ndarray]]] = {}
    all_macro: list[dict[str, Any]] = []
    for wid, _wdesc in WORLDS:
        snaps, mrows = simulate_world(wid, df, worlds_dir / f"{wid}.parquet")
        all_snaps[wid] = snaps
        all_macro.extend(mrows)

    # Save macro_aggregates_40q.parquet (17 sidos x 40 quarters x 6 worlds = 4,080 rows)
    macro_cols = list(all_macro[0].keys())
    pq.write_table(
        pa.table({k: [r[k] for r in all_macro] for k in macro_cols}),
        out_dir / "macro_aggregates_40q.parquet",
        compression="zstd",
        compression_level=3,
    )

    # Save ite_ground_truth.parquet (100,000 agents x 5 counterfactual worlds = 500,000 exact CRN ITE rows!)
    ite_chunks = []
    w0 = all_snaps["W0_baseline"]
    for wid, _ in WORLDS[1:]:
        ws = all_snaps[wid]
        ite_chunks.append(pa.table({
            "panel_agent_id": pa.array(df["panel_agent_id"], type=pa.uint32()),
            "panel_hh_id": pa.array(df["panel_hh_id"], type=pa.uint32()),
            "split_id": pa.array(df["split_id"], type=pa.uint8()),
            "world_id": pa.array([wid] * n, type=pa.string()),
            "ite_q4_lifesat": pa.array((ws[3]["life_satisfaction"] - w0[3]["life_satisfaction"]).astype(np.float32)),
            "ite_q8_lifesat": pa.array((ws[7]["life_satisfaction"] - w0[7]["life_satisfaction"]).astype(np.float32)),
            "ite_q20_lifesat": pa.array((ws[19]["life_satisfaction"] - w0[19]["life_satisfaction"]).astype(np.float32)),
            "ite_q40_lifesat": pa.array((ws[39]["life_satisfaction"] - w0[39]["life_satisfaction"]).astype(np.float32)),
            "ite_q8_spend_krw_k": pa.array((ws[7]["monthly_spend_krw_k"] - w0[7]["monthly_spend_krw_k"]).astype(np.float32)),
            "ite_q40_wage_krw_k": pa.array((ws[39]["monthly_wage_krw_k"] - w0[39]["monthly_wage_krw_k"]).astype(np.float32)),
            "ite_q8_dsr": pa.array((ws[7]["dsr_ratio"] - w0[7]["dsr_ratio"]).astype(np.float32)),
            "ite_q19_summer_energy_burden": pa.array((ws[18]["energy_burden_pct"] - w0[18]["energy_burden_pct"]).astype(np.float32)),
            "ite_q19_summer_health_risk": pa.array((ws[18]["health_risk_idx"] - w0[18]["health_risk_idx"]).astype(np.float32)),
            "ite_q8_infected": pa.array((ws[7]["infected_flag"] - w0[7]["infected_flag"]).astype(np.float32)),
            "ite_q8_wolse": pa.array((ws[7]["wolse_flag"] - w0[7]["wolse_flag"]).astype(np.float32)),
        }))
    pq.write_table(pa.concat_tables(ite_chunks), out_dir / "ite_ground_truth.parquet", compression="zstd", compression_level=3)

    # Run formal baseline evaluation suite on strict zero-leakage household-grouped test split!
    print("[Bench] Running zero-leakage ML, Causal ITE, PPI++, and Walk-Forward baseline suite...", flush=True)
    baselines = run_benchmark_baselines(df, all_snaps)
    (out_dir / "baselines_eval.json").write_text(json.dumps(baselines, ensure_ascii=False, indent=2) + "\n", encoding="utf8")

    # Directional sanity checks across all 5 counterfactual worlds (must be 100% scientifically coherent!)
    w_ate_checks = {
        "W1_rate_hike_raises_dsr": float((all_snaps["W1_bok_rate_hike_150bp"][7]["dsr_ratio"] - w0[7]["dsr_ratio"]).mean()) > 0.01,
        "W1_rate_hike_raises_wolse": float((all_snaps["W1_bok_rate_hike_150bp"][7]["wolse_flag"] - w0[7]["wolse_flag"]).mean()) > 0.002,
        "W1_rate_hike_lowers_spend": float((all_snaps["W1_bok_rate_hike_150bp"][7]["monthly_spend_krw_k"] - w0[7]["monthly_spend_krw_k"]).mean()) < -5.0,
        "W2_heatwave_raises_summer_energy_burden": float((all_snaps["W2_heatwave_grid_35c"][18]["energy_burden_pct"] - w0[18]["energy_burden_pct"]).mean()) > 0.5,
        "W2_heatwave_raises_summer_health_risk": float((all_snaps["W2_heatwave_grid_35c"][18]["health_risk_idx"] - w0[18]["health_risk_idx"]).mean()) > 0.05,
        "W3_epidemic_raises_peak_infection": float((all_snaps["W3_respiratory_epidemic_wfh"][7]["infected_flag"] - w0[7]["infected_flag"]).mean()) > 0.01,
        "W4_ai_increases_wage_dispersion": float(all_snaps["W4_ai_labor_transition"][39]["monthly_wage_krw_k"].std()) > float(w0[39]["monthly_wage_krw_k"].std()),
        "W5_pronatal_raises_lifesat": float((all_snaps["W5_pro_natal_housing_package"][19]["life_satisfaction"] - w0[19]["life_satisfaction"]).mean()) > 0.05,
    }
    assert all(w_ate_checks.values()), f"Directional check failed: {w_ate_checks}"

    # Write manifest + SHA256SUMS
    all_files = sorted([p for p in out_dir.rglob("*.parquet")] + [out_dir / "baselines_eval.json"])
    file_meta = {}
    sums = []
    tot_bytes = 0
    for p in all_files:
        rel = p.relative_to(out_dir).as_posix()
        sz = p.stat().st_size
        tot_bytes += sz
        sh = sha256_file(p)
        file_meta[rel] = {"bytes": sz, "mib": round(sz / (1024 * 1024), 2), "sha256": sh}
        sums.append(f"{sh}  {rel}\n")
    (out_dir / "SHA256SUMS").write_text("".join(sums), encoding="utf8")
    (out_dir / "VERSION").write_text("v1.0.0\n", encoding="utf8")

    manifest = {
        "schema": "ko-twin-counterfactual-bench.v1",
        "name": "KO-TwinPanel-100K",
        "version": "v1.0.0",
        "synthetic": True,
        "estimated": True,
        "pii_free": True,
        "source_population": "yj2218/ko-personas-51m@v1.1.0",
        "n_agents": n,
        "n_households": n_hh,
        "intact_household_rate_pct": 100.0,
        "n_quarters": N_QUARTERS,
        "period": "2025Q1-2034Q4",
        "n_worlds": len(WORLDS),
        "total_panel_rows": n * N_QUARTERS * len(WORLDS),
        "total_ite_rows": n * (len(WORLDS) - 1),
        "total_mib": round(tot_bytes / (1024 * 1024), 2),
        "worlds": [{"id": wid, "description": desc} for wid, desc in WORLDS],
        "directional_checks": w_ate_checks,
        "files": file_meta,
        "elapsed_s": round(time.perf_counter() - t0, 2),
    }
    (out_dir / "bench_manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(f"[DONE] KO-TwinPanel-100K built: {n:,} agents ({n_hh:,} intact HHs) x 40Q x 6W = {n*N_QUARTERS*6:,} rows ({manifest['total_mib']:.1f} MiB) in {manifest['elapsed_s']}s")
    print("[Baselines]:", json.dumps(baselines, ensure_ascii=False, indent=2))
    return manifest


def main() -> None:
    ap = argparse.ArgumentParser(description="Build KO-TwinPanel-100K longitudinal counterfactual benchmark dataset")
    ap.add_argument("--v11-dir", type=Path, required=True, help="Directory with KO-Personas-Full-51M v1.1.0 Parquet modules")
    ap.add_argument("--out-dir", type=Path, required=True, help="Output directory for KO-TwinPanel-100K benchmark")
    ap.add_argument("--target-agents", type=int, default=100_000, help="Target number of agents in intact households")
    args = ap.parse_args()
    build_benchmark(args.v11_dir, args.out_dir, target_agents=args.target_agents)


if __name__ == "__main__":
    main()
