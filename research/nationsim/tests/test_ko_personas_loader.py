"""Tests for NationSim KO-Personas Parquet loader and KOSIS-MRP Play-as-Data calibration."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from nationsim import population, regions, talk
from nationsim.archetypes import ArchetypeBrain, Context
from nationsim.backend import Backend
from nationsim.clock import WorldClock
from nationsim.engine import Engine
from nationsim.play_calibration import (
    KOSIS_STRATA_WEIGHTS,
    SCHEMA_ID,
    CalibratedArchetypeBrain,
    load_play_calibration,
    mrp_poststratify,
    validate_play_summary,
)
from nationsim.run_server import build_args, make_hub


def test_load_ko_personas_and_lazy_talk_card(personas_10pct):
    R = regions.load_korea()
    pop = population.load_ko_personas(personas_10pct, R, n=2000, seed=2026)
    assert pop.n == 2000
    assert pop.estimated is True
    assert pop.meta["estimated_regions"] == int(R.estimated.sum())
    ids = pop.meta["ko_personas"]["agent_ids"]
    expected = np.random.default_rng(2026).choice(pop.meta["ko_personas"]["total_rows"], 2000, replace=False)
    np.testing.assert_array_equal(ids, np.sort(expected))
    assert pop.meta["placement"] == "ko_personas_parquet"
    assert abs(pop.meta["people_represented"] - 51_217_221.0) < 1.0
    assert np.isfinite(pop.home_x).all() and np.isfinite(pop.work_x).all()

    eng = Engine(pop, Backend("numpy"), clock=WorldClock(), t_start=8.5 * 3600)
    eng.step(300.0)
    info = talk.agent_info(eng, R, 0)
    assert info is not None
    assert info["estimated"] is True
    assert "ko_persona" in info
    kp = info["ko_persona"]
    assert kp["agent_id"] == int(ids[0])
    assert kp["estimated"] is True
    assert kp["name"] and len(kp["name"]) >= 2
    assert kp["sex"] in ("남자", "여자")
    assert len(kp["big5"]) == 5
    assert 0.0 <= kp["weather_shelter_elast"] <= 1.0


def test_play_calibration_privacy_mrp_and_trust_region(personas_10pct):
    # 1. Privacy contract rejects PII and fine coordinates
    bad_rec = {
        "schema": SCHEMA_ID,
        "privacy": {"pii": False, "spatialBinMeters": 500},
        "stratum": {"band": 0, "sx": 0},
        "behavior": {"rainShelterRate": 0.4},
        "lat": 37.5665,
    }
    ok, errs = validate_play_summary(bad_rec)
    assert not ok and any("lat" in e for e in errs)

    bad_bin = {
        "schema": SCHEMA_ID,
        "privacy": {"pii": False, "spatialBinMeters": 100},
        "stratum": {"band": 0, "sx": 0},
        "behavior": {"rainShelterRate": 0.4},
    }
    ok2, _ = validate_play_summary(bad_bin)
    assert not ok2

    # 2. Severe gamer bias (85% young males with low rain sheltering = 0.30, seniors = 0.85)
    # True national KOSIS weighted mean is much higher than naive gamer mean!
    true_by_band = {0: 0.30, 1: 0.45, 2: 0.62, 3: 0.74, 4: 0.85}
    true_nat = sum(w * true_by_band[b] for (b, _), w in KOSIS_STRATA_WEIGHTS.items())

    records = []
    # 400 skewed young-male gamers + modest coverage of other strata (20 per cell)
    for _ in range(400):
        records.append({
            "schema": SCHEMA_ID,
            "privacy": {"pii": False, "spatialBinMeters": 500},
            "stratum": {"band": 0, "sx": 0},
            "behavior": {"rainShelterRate": 0.30, "socialRate": 3.0, "exploreRate": 12.0, "shopRate": 1.5},
        })
    for (b, sx) in KOSIS_STRATA_WEIGHTS:
        for _ in range(25):
            records.append({
                "schema": SCHEMA_ID,
                "privacy": {"pii": False, "spatialBinMeters": 500},
                "stratum": {"band": b, "sx": sx},
                "behavior": {"rainShelterRate": true_by_band[b], "socialRate": 2.0, "exploreRate": 8.0, "shopRate": 1.2},
            })

    res = mrp_poststratify(records, prior_strength=4.0)
    naive_err = abs(res["naive"]["rain_shelter_rate"] - true_nat)
    mrp_err = abs(res["mrp"]["rain_shelter_rate"] - true_nat)
    assert res["n_valid"] == len(records) and res["n_rejected"] == 0
    assert mrp_err < naive_err * 0.25, f"MRP must strongly debias: naive_err={naive_err:.4f}, mrp_err={mrp_err:.4f}"

    # 3. Trust-region +-35% enforcement on CalibratedArchetypeBrain
    extreme = {"mrp": {"rain_shelter_rate": 0.01, "social_rate_norm": 1.0, "explore_radius_norm": 1.0, "shop_rate_norm": 0.01}}
    base = ArchetypeBrain()
    cal = CalibratedArchetypeBrain(extreme, base_brain=base, trust_region=0.35)
    ctx = Context(weekday=2, weather="rain")
    t_base = base.table(ctx)
    t_cal = cal.table(ctx)
    for col_name, mult in cal.multipliers.items():
        assert 0.65 - 1e-6 <= mult <= 1.35 + 1e-6, f"trust region breached for {col_name}: {mult}"
    assert t_cal.shape == t_base.shape

    # 4. End-to-end run_server --personas --play-calib wiring
    with tempfile.TemporaryDirectory() as td:
        jf = Path(td) / "play.json"
        jf.write_text(json.dumps(records[:60]), encoding="utf8")
        cal2 = load_play_calibration(jf)
        assert isinstance(cal2, CalibratedArchetypeBrain)
        args = build_args(["--personas", personas_10pct, "--agents", "500", "--play-calib", str(jf)])
        hub = make_hub(args)
        assert hub.engine.n == 500
        assert isinstance(hub.engine.brain, CalibratedArchetypeBrain)


if __name__ == "__main__":
    test_load_ko_personas_and_lazy_talk_card("10pct")
    test_play_calibration_privacy_mrp_and_trust_region("10pct")
    print("[PASS] test_ko_personas_loader: KO-Personas Parquet loader, lazy talk card, KOSIS-MRP debiasing, +-35% trust region, run_server CLI")
