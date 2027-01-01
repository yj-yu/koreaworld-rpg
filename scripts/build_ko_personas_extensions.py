#!/usr/bin/env python3
"""Build Official Zero-Copy Extension Modules for KO-Personas (10pct & Full-51M).

Generates two domain extension Parquet tables keyed solely by agent_id (uint32)
without modifying any of the 5 core KO-Personas v1.1 Parquet modules:

1. ext_energy_ev.parquet (KEPCO 2024 Residential Power + MOLIT 2024 BEV Stock):
   - hh_base_kwh_mo (float32): Household baseline monthly electricity (kWh)
   - ac_owned (uint8): Household air-conditioning ownership (0/1)
   - cooling_peak_kw (float32): 35C heatwave 15:00 household cooling draw (kW)
   - energy_burden_pct (float32): Summer residential electricity bill / monthly HH disposable (%)
     using Korea's real 3-tier KEPCO summer progressive tariff (0-300 / 300-450 / >450 kWh)
   - has_ev (uint8): Household BEV ownership (0/1, calibrated to MOLIT 2024 ~684k BEVs, Jeju ~9.5%)
   - ev_charge_peak_kw (float32): Evening 19:00-21:00 home EV charging load (kW)
   - solar_pv_kw (float32): Residential rooftop/balcony solar PV capacity (kW)

2. ext_epidemiology.parquet (KDCA 2024-25 Immunization + Son et al. 2025 Korean Contacts):
   - susceptibility (float32): Biological susceptibility index (0.15-1.0)
   - vaccinated (uint8): Seasonal respiratory vaccination status (0/1, KDCA age-stratified)
   - hosp_risk_if_infected (float32): Conditional severe hospitalization risk given infection
   - c_hh (float32): Expected daily household contacts
   - c_work_school (float32): Expected daily workplace or school contacts
   - c_comm_transit (float32): Expected daily community and transit contacts
   - isolation_compliance (float32): Paid-sick-leave / socioeconomic self-isolation compliance (0-1)

All household-level variables in ext_energy_ev are strictly identical across members
sharing the same household_id. Province-streaming execution keeps peak RAM < 2 GB.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import time
from pathlib import Path

import duckdb
import numpy as np
import pyarrow as pa
import pyarrow.parquet as pq

REPO = Path(__file__).resolve().parents[1]

# MOLIT 2024 provincial BEV household adoption multipliers (Jeju ~9.5%, Sejong ~4.8%, national ~2.89% of HH = ~685k BEVs)
# Indexed by sido_id 0..16:
# 0:Seoul, 1:Busan, 2:Daegu, 3:Incheon, 4:Gwangju, 5:Daejeon, 6:Ulsan, 7:Sejong,
# 8:Gyeonggi, 9:Gangwon, 10:Chungbuk, 11:Chungnam, 12:Jeonbuk, 13:Jeonnam, 14:Gyeongbuk, 15:Gyeongnam, 16:Jeju
SIDO_EV_BASE_HH = np.array([
    0.023, 0.025, 0.036, 0.031, 0.025, 0.029, 0.024, 0.048,
    0.029, 0.028, 0.029, 0.029, 0.028, 0.030, 0.029, 0.028, 0.095,
], dtype=np.float64)

# Regional summer cooling-degree-day intensity multiplier (Daegu/Gyeongbuk/Gyeongnam/Gwangju hotter; Gangwon/Jeju milder)
SIDO_HEAT_MULT = np.array([
    1.03, 1.00, 1.15, 0.98, 1.08, 1.05, 1.04, 1.04,
    1.02, 0.90, 1.03, 1.02, 1.05, 1.04, 1.09, 1.06, 0.98,
], dtype=np.float64)

# KEPCO 2024 summer residential progressive tariff (July-Aug, KRW):
# Tier 1: <=300 kWh @ 120.0 KRW + 910 base
# Tier 2: 301-450 kWh @ 214.6 KRW + 1,600 base
# Tier 3: >450 kWh @ 307.3 KRW + 7,300 base
# Plus ~13.7% VAT & electric power industry fund + climate/fuel adjustment (~14 KRW/kWh)
def kepco_summer_bill_krw_k(kwh: np.ndarray) -> np.ndarray:
    k = np.maximum(kwh, 0.0)
    t1 = np.minimum(k, 300.0) * 120.0
    t2 = np.clip(k - 300.0, 0.0, 150.0) * 214.6
    t3 = np.maximum(k - 450.0, 0.0) * 307.3
    base = np.where(k <= 300.0, 910.0, np.where(k <= 450.0, 1600.0, 7300.0))
    subtotal = (base + t1 + t2 + t3 + k * 14.0) * 1.137
    return (subtotal / 1000.0).astype(np.float32)  # thousand KRW


ENERGY_SCHEMA = pa.schema([
    ("agent_id", pa.uint32()),
    ("hh_base_kwh_mo", pa.float32()),
    ("ac_owned", pa.uint8()),
    ("cooling_peak_kw", pa.float32()),
    ("energy_burden_pct", pa.float32()),
    ("has_ev", pa.uint8()),
    ("ev_charge_peak_kw", pa.float32()),
    ("solar_pv_kw", pa.float32()),
])

EPI_SCHEMA = pa.schema([
    ("agent_id", pa.uint32()),
    ("susceptibility", pa.float32()),
    ("vaccinated", pa.uint8()),
    ("hosp_risk_if_infected", pa.float32()),
    ("c_hh", pa.float32()),
    ("c_work_school", pa.float32()),
    ("c_comm_transit", pa.float32()),
    ("isolation_compliance", pa.float32()),
])


def build_for_dir(data_dir: Path, seed: int = 20261214) -> dict:
    t0 = time.perf_counter()
    con = duckdb.connect()
    out_energy = data_dir / "ext_energy_ev.parquet"
    out_epi = data_dir / "ext_epidemiology.parquet"

    w_energy = pq.ParquetWriter(out_energy, ENERGY_SCHEMA, compression="zstd", compression_level=3)
    w_epi = pq.ParquetWriter(out_epi, EPI_SCHEMA, compression="zstd", compression_level=3)

    total_agents = 0
    total_hh = 0
    total_ev_hh = 0
    sum_kwh_hh = 0.0
    sum_cooling_gw = 0.0
    sum_contacts = 0.0
    cnt_65 = 0
    cnt_65_vax = 0

    for sido in range(17):
        q = f"""
            SELECT c.agent_id, c.sido_id, c.sex, c.age, c.lfp_status,
                   s.household_id, s.hh_role, s.hh_size, s.commute_km, s.commute_mode,
                   e.hh_disposable_krw_k, e.income_decile, e.housing_tenure, e.wfh_eligible,
                   p.b5_C, p.b5_E, p.social_trust,
                   h.chronic_risk_idx, h.social_ties_cnt
            FROM read_parquet('{data_dir}/core_demographics.parquet') c
            JOIN read_parquet('{data_dir}/spatial_kinship_od.parquet') s USING(agent_id)
            JOIN read_parquet('{data_dir}/economy_finance.parquet') e USING(agent_id)
            JOIN read_parquet('{data_dir}/psyche_behavior.parquet') p USING(agent_id)
            JOIN read_parquet('{data_dir}/health_policy_civic.parquet') h USING(agent_id)
            WHERE c.sido_id = {sido}
            ORDER BY c.agent_id
        """
        cols = con.execute(q).fetchnumpy()
        n = len(cols["agent_id"])
        if n == 0:
            continue
        rng = np.random.default_rng(seed + sido * 9973)

        aid = cols["agent_id"].astype(np.uint32)
        age = cols["age"].astype(np.float64)
        lfp = cols["lfp_status"].astype(np.int64)
        hh_id = cols["household_id"].astype(np.int64)
        hh_size = cols["hh_size"].astype(np.int64)
        comm_km = cols["commute_km"].astype(np.float64)
        comm_mode = cols["commute_mode"].astype(np.int64)
        hh_disp = cols["hh_disposable_krw_k"].astype(np.float64)
        decile = cols["income_decile"].astype(np.int64)
        tenure = cols["housing_tenure"].astype(np.int64)
        wfh = cols["wfh_eligible"].astype(np.int64)
        b5_c = cols["b5_C"].astype(np.float64)
        b5_e = cols["b5_E"].astype(np.float64)
        trust = cols["social_trust"].astype(np.float64)
        chronic = cols["chronic_risk_idx"].astype(np.float64)
        ties = cols["social_ties_cnt"].astype(np.float64)

        # ------------------------------------------------------------------
        # 1. ext_energy_ev (strictly household-consistent!)
        # ------------------------------------------------------------------
        uniq_hh, first_idx, inv_hh = np.unique(hh_id, return_index=True, return_inverse=True)
        n_hh = len(uniq_hh)
        hh_sz_u = hh_size[first_idx]
        hh_dec_u = decile[first_idx]
        hh_ten_u = tenure[first_idx]  # 0=own, 1=jeonse, 2=wolse, 3=other
        hh_disp_u = hh_disp[first_idx]

        # Head age approximation: max age in household (for elderly solo-senior AC ownership realism)
        hh_max_age = np.zeros(n_hh, dtype=np.float64)
        np.maximum.at(hh_max_age, inv_hh, age)
        hh_max_comm = np.zeros(n_hh, dtype=np.float64)
        np.maximum.at(hh_max_comm, inv_hh, comm_km)
        hh_has_car_comm = np.zeros(n_hh, dtype=np.int8)
        np.maximum.at(hh_has_car_comm, inv_hh, (comm_mode == 2).astype(np.int8))

        # Baseline monthly kWh by household size (KEPCO 2024: 1p~220, 2p~310, 3p~375, 4p~425, 5p~465)
        sz_kwh_base = np.array([0.0, 218.0, 308.0, 372.0, 422.0, 465.0])[np.clip(hh_sz_u, 1, 5)]
        inc_mult = 0.86 + 0.032 * hh_dec_u
        noise_kwh = rng.lognormal(0.0, 0.16, size=n_hh)
        hh_base_u = np.clip(sz_kwh_base * inc_mult * noise_kwh, 65.0, 1100.0)

        # AC ownership (~94% national, lower for decile 1-2 elderly solo seniors ~72-80%)
        p_ac = np.full(n_hh, 0.965, dtype=np.float64)
        p_ac -= np.where(hh_dec_u == 1, 0.14, np.where(hh_dec_u == 2, 0.08, np.where(hh_dec_u == 3, 0.03, 0.0)))
        p_ac -= np.where((hh_sz_u == 1) & (hh_max_age >= 65), 0.11, 0.0)
        p_ac -= np.where(hh_ten_u == 2, 0.025, 0.0)
        p_ac = np.clip(p_ac, 0.55, 0.995)
        ac_u = (rng.random(n_hh) < p_ac).astype(np.uint8)

        # Heatwave 35C afternoon 15:00 cooling peak (kW) and summer monthly kWh surge
        heat_m = SIDO_HEAT_MULT[sido]
        # Low-income households ration AC usage even if owned
        use_intensity = np.clip(0.55 + 0.055 * hh_dec_u + rng.normal(0.0, 0.08, size=n_hh), 0.35, 1.20)
        unit_kw = np.where(hh_sz_u == 1, 0.82, np.where(hh_sz_u == 2, 1.12, 1.38 + 0.14 * (hh_sz_u - 3)))
        cool_peak_u = np.where(ac_u == 1, np.clip(unit_kw * heat_m * use_intensity, 0.35, 3.20), 0.0)

        # Summer monthly electricity consumption = base + cooling kWh (~135 kWh per kW peak across hot Aug)
        summer_kwh_u = hh_base_u + cool_peak_u * 135.0
        summer_bill_k = kepco_summer_bill_krw_k(summer_kwh_u)
        monthly_disp_k = np.maximum(hh_disp_u / 12.0, 400.0)
        burden_u = np.clip(100.0 * summer_bill_k / monthly_disp_k, 0.1, 35.0)

        # EV adoption calibrated to MOLIT 2024 (~2.89% of households nationally, Jeju ~9.5%)
        ev_score = (
            (0.25 + 0.17 * hh_dec_u)
            * np.where(hh_ten_u == 0, 1.35, np.where(hh_ten_u == 1, 1.05, 0.45))
            * np.where(hh_sz_u >= 2, 1.25, 0.55)
            * np.where(hh_has_car_comm == 1, 1.65, 0.72)
        )
        ev_prob = np.clip(SIDO_EV_BASE_HH[sido] * ev_score / np.mean(ev_score), 0.001, 0.55)
        has_ev_u = (rng.random(n_hh) < ev_prob).astype(np.uint8)

        # Evening 19:00-21:00 home EV charging peak kW (coincidence factor * charger kW scaled by commute distance)
        # Daily round-trip kWh = 2 * comm_km * 0.17 kWh/km + 2.5 kWh errands; home charger 7 kW
        # Evening 19:00-21:00 expected power draw across fleet (probabilistic coincidence)
        daily_ev_kwh = np.where(has_ev_u == 1, np.clip(2.0 * hh_max_comm * 0.17 + 2.6, 2.2, 24.0), 0.0)
        # ~62% of EV charging happens in evening 19-21h peak window (~2h window -> kW = 0.62 * kWh / 2.0)
        ev_peak_u = np.where(has_ev_u == 1, np.clip(0.62 * daily_ev_kwh / 2.0 * rng.uniform(0.75, 1.25, size=n_hh), 0.4, 7.0), 0.0)

        # Residential solar PV (higher in non-capital detached owned homes: ~5-8% rural, ~1.5% Seoul)
        solar_base = 0.015 if sido in (0, 1, 2, 3) else 0.065
        p_solar = np.clip(solar_base * np.where(hh_ten_u == 0, 1.8, 0.15), 0.002, 0.25)
        solar_u = np.where(rng.random(n_hh) < p_solar, rng.choice([0.6, 3.0, 3.0, 5.0], size=n_hh), 0.0)

        # Broadcast household arrays back to all agents in province
        hh_base_a = hh_base_u[inv_hh].astype(np.float32)
        ac_a = ac_u[inv_hh].astype(np.uint8)
        cool_peak_a = cool_peak_u[inv_hh].astype(np.float32)
        burden_a = burden_u[inv_hh].astype(np.float32)
        has_ev_a = has_ev_u[inv_hh].astype(np.uint8)
        ev_peak_a = ev_peak_u[inv_hh].astype(np.float32)
        solar_a = solar_u[inv_hh].astype(np.float32)

        w_energy.write_table(
            pa.table(
                {
                    "agent_id": aid,
                    "hh_base_kwh_mo": hh_base_a,
                    "ac_owned": ac_a,
                    "cooling_peak_kw": cool_peak_a,
                    "energy_burden_pct": burden_a,
                    "has_ev": has_ev_a,
                    "ev_charge_peak_kw": ev_peak_a,
                    "solar_pv_kw": solar_a,
                },
                schema=ENERGY_SCHEMA,
            )
        )

        # Accumulate household summary stats (counted once per household!)
        total_hh += n_hh
        total_ev_hh += int(has_ev_u.sum())
        sum_kwh_hh += float(hh_base_u.sum())
        sum_cooling_gw += float(cool_peak_u.sum()) / 1e6

        # ------------------------------------------------------------------
        # 2. ext_epidemiology (KDCA 2024-25 + Son et al. 2025 Korean Contacts)
        # ------------------------------------------------------------------
        # KDCA seasonal respiratory vaccination probabilities by age
        p_vax = np.where(
            age >= 65,
            0.825,
            np.where(age <= 12, 0.71, np.where(age <= 18, 0.42, 0.26 + 0.14 * chronic + 0.015 * decile)),
        )
        p_vax = np.clip(p_vax, 0.10, 0.94)
        vax = (rng.random(n) < p_vax).astype(np.uint8)

        # Biological susceptibility (vaccine confers ~45% infection protection + individual variance)
        susc = np.clip((1.0 - 0.45 * vax) * rng.uniform(0.78, 1.18, size=n), 0.15, 1.0).astype(np.float32)

        # Conditional hospitalization risk given infection (KDCA steep age + chronic gradient, vaccine -65% severe)
        base_hosp = np.clip(0.0012 * np.exp(0.068 * np.maximum(age - 15.0, 0.0)) * (0.65 + 1.45 * chronic), 0.0005, 0.38)
        hosp_risk = np.clip(base_hosp * np.where(vax == 1, 0.35, 1.0), 0.0002, 0.35).astype(np.float32)

        # 5-layer Korean Contact Matrix calibrated to Son et al. (2025): total ~4.81-4.87/day
        # Household layer (~1.72 mean: scales with hh_size - 1; note average hh_size across persons is ~2.75 -> hh_size-1 ~ 1.75)
        c_hh = np.clip((hh_size - 1.0) * rng.uniform(0.88, 1.08, size=n), 0.0, 5.0).astype(np.float32)

        # Work + School layer (~1.50 work + 0.71 school = 2.21 population mean)
        is_worker = lfp == 1
        is_student = (age >= 7) & (age <= 18) & (~is_worker)
        is_univ = (age >= 19) & (age <= 24) & (lfp == 2)
        c_ws = np.zeros(n, dtype=np.float64)
        c_ws = np.where(
            is_worker,
            np.clip(2.68 * (1.0 - 0.12 * wfh) * rng.lognormal(0.0, 0.32, size=n), 0.3, 12.0),
            c_ws,
        )
        c_ws = np.where(is_student, np.clip(5.95 * rng.lognormal(0.0, 0.25, size=n), 1.5, 14.0), c_ws)
        c_ws = np.where(is_univ, np.clip(3.20 * rng.lognormal(0.0, 0.30, size=n), 0.5, 10.0), c_ws)
        c_ws = c_ws.astype(np.float32)

        # Community + Transit layer (~1.08 comm + 0.15 transit = 1.23 population mean)
        transit_bonus = np.where(comm_mode == 1, 0.48, np.where(comm_mode == 0, 0.12, 0.04)) * is_worker
        c_ct = np.clip(
            (0.68 + 0.065 * ties + 0.10 * np.clip(b5_e, -2.5, 2.5) + transit_bonus)
            * rng.lognormal(0.0, 0.28, size=n),
            0.05,
            8.0,
        ).astype(np.float32)

        # Self-isolation compliance (paid-sick-leave inequality: WFH & higher deciles comply far better)
        iso = np.clip(
            0.42
            + 0.22 * wfh
            + 0.025 * decile
            + 0.05 * np.clip(b5_c, -2.5, 2.5)
            + 0.015 * (trust - 5.0)
            + rng.normal(0.0, 0.06, size=n),
            0.12,
            0.98,
        ).astype(np.float32)

        w_epi.write_table(
            pa.table(
                {
                    "agent_id": aid,
                    "susceptibility": susc,
                    "vaccinated": vax,
                    "hosp_risk_if_infected": hosp_risk,
                    "c_hh": c_hh,
                    "c_work_school": c_ws,
                    "c_comm_transit": c_ct,
                    "isolation_compliance": iso,
                },
                schema=EPI_SCHEMA,
            )
        )

        total_agents += n
        sum_contacts += float((c_hh + c_ws + c_ct).sum())
        m65 = age >= 65
        cnt_65 += int(m65.sum())
        cnt_65_vax += int(vax[m65].sum())

    w_energy.close()
    w_epi.close()
    elapsed = time.perf_counter() - t0

    def sha256(p: Path) -> str:
        h = hashlib.sha256()
        with p.open("rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        return h.hexdigest()

    e_mb = out_energy.stat().st_size / (1024**2)
    p_mb = out_epi.stat().st_size / (1024**2)
    summary = {
        "dir": str(data_dir),
        "total_agents": total_agents,
        "total_households": total_hh,
        "elapsed_s": round(elapsed, 2),
        "ext_energy_ev": {
            "size_mb": round(e_mb, 2),
            "bytes_per_agent": round(out_energy.stat().st_size / total_agents, 2),
            "mean_hh_base_kwh_mo": round(sum_kwh_hh / total_hh, 2),
            "ev_households": total_ev_hh,
            "ev_hh_share_pct": round(100.0 * total_ev_hh / total_hh, 3),
            "heatwave_cooling_peak_gw": round(sum_cooling_gw, 3),
            "sha256": sha256(out_energy),
        },
        "ext_epidemiology": {
            "size_mb": round(p_mb, 2),
            "bytes_per_agent": round(out_epi.stat().st_size / total_agents, 2),
            "mean_daily_contacts": round(sum_contacts / total_agents, 3),
            "vax_65plus_pct": round(100.0 * cnt_65_vax / max(cnt_65, 1), 2),
            "sha256": sha256(out_epi),
        },
    }
    print(
        f"[OK] {data_dir.name}: {total_agents:,} agents in {elapsed:.1f}s | "
        f"energy={e_mb:.1f}MB ({summary['ext_energy_ev']['bytes_per_agent']}B/ag, "
        f"kWh={summary['ext_energy_ev']['mean_hh_base_kwh_mo']}, EV={total_ev_hh:,} [{summary['ext_energy_ev']['ev_hh_share_pct']}%], "
        f"35C cool={sum_cooling_gw:.2f}GW) | "
        f"epi={p_mb:.1f}MB ({summary['ext_epidemiology']['bytes_per_agent']}B/ag, "
        f"contacts={summary['ext_epidemiology']['mean_daily_contacts']}/d, 65+ vax={summary['ext_epidemiology']['vax_65plus_pct']}%)"
    )
    return summary


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--scale", choices=["10pct", "51m", "both"], default="both")
    args = ap.parse_args()
    out = {}
    if args.scale in ("10pct", "both"):
        out["10pct"] = build_for_dir(REPO / "data" / "ko-personas-10pct")
    if args.scale in ("51m", "both"):
        out["51m"] = build_for_dir(REPO / "data" / "ko-personas-51m")
    (REPO / "paper" / "ko_personas_extensions_build_summary.json").write_text(
        json.dumps(out, indent=2), encoding="utf-8"
    )


if __name__ == "__main__":
    main()
