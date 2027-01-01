"""Comprehensive deterministic test suite for Paper 4 strict-DP calibration stack
(sim2real2sim_robust.py + play_calibration.py + NationSim Engine closed-loop rollout).

Covers Features F1-F8 and F16 (zero U+00B7 hygiene), runnable directly via:
  PYTHONPATH=/home/antigravity/seoulworld-rpg-ralph/research /opt/pyenv/shims/python3 \
      research/nationsim/tests/test_sim2real2sim_robust.py
"""
from __future__ import annotations

import json
import math
import pathlib
import tempfile
import time
import warnings

import numpy as np

from nationsim import plans, population, regions
from nationsim.archetypes import ArchetypeBrain, C, Context
from nationsim.backend import Backend
from nationsim.engine import Engine, WorldClock
from nationsim.play_calibration import (
    KOSIS_STRATA_WEIGHTS,
    METRIC_KEYS,
    PRIOR_TARGETS,
    SCHEMA_ID,
    STRATA_ORDER,
    CalibratedArchetypeBrain,
    StrictDPCalibrator,
    _extract_behavior_dict,
    _extract_metrics,
    _extract_real_metrics,
    load_play_calibration,
    robust_mrp_poststratify,
    validate_play_summary,
)
from nationsim.schedule import DaySchedule
from nationsim.sim2real2sim_robust import (
    AdaptiveHierarchicalMRP,
    CVDefenseConfig,
    CoVerifiedBTRMRP,
    FactorDPMRP,
    MultivariateCovarianceMRP,
    PerformativeDebiasedLoop,
    RenyiDPAccountant,
    SVTCadenceController,
    compute_grounded_coherence,
    coordinate_median_mrp,
    dp_huber_mrp,
    geometric_median_mrp,
    iterative_filtering_mrp,
    trimmed_mean_and_count,
)


# ==============================================================================
# Deterministic Test Data Builders
# ==============================================================================

def _make_hierarchy(
    rng: np.random.Generator,
    n_samples: int,
    n_l1: int = 20,
    n_l2: int = 80,
    n_l3: int = 320,
    skew_strength: float = 2.0,
) -> dict[str, np.ndarray | float]:
    """Build a synthetic 3-level hierarchy (20 -> 80 -> 320) with realistic gamer skew."""
    p21 = np.repeat(np.arange(n_l1, dtype=np.int64), n_l2 // n_l1)
    p32 = np.repeat(np.arange(n_l2, dtype=np.int64), n_l3 // n_l2)

    w_l3 = rng.dirichlet(np.full(n_l3, 2.5))
    w_l2 = np.bincount(p32, weights=w_l3, minlength=n_l2)
    w_l1 = np.bincount(p21, weights=w_l2, minlength=n_l1)

    # Skewed participation weights (gamers over-represented in early strata)
    skew = np.exp(-skew_strength * np.linspace(0.0, 1.0, n_l3))
    p_l3 = (w_l3 * skew)
    p_l3 /= p_l3.sum()

    # Structured hierarchical true cell means
    eff_l1 = np.linspace(-0.18, 0.18, n_l1)
    eff_l2 = rng.normal(0.0, 0.04, size=n_l2)
    eff_l3 = rng.normal(0.0, 0.02, size=n_l3)
    mu_l3 = np.clip(0.50 + eff_l1[p21[p32]] + eff_l2[p32] + eff_l3, 0.05, 0.95)
    true_kosis = float(np.sum(w_l3 * mu_l3))

    if n_samples > 0:
        s3 = rng.choice(n_l3, size=n_samples, p=p_l3)
        s2 = p32[s3]
        s1 = p21[s2]
        y = np.clip(mu_l3[s3] + rng.normal(0.0, 0.07, size=n_samples), 0.0, 1.0)
    else:
        s3 = np.empty(0, dtype=np.int64)
        s2 = np.empty(0, dtype=np.int64)
        s1 = np.empty(0, dtype=np.int64)
        y = np.empty(0, dtype=np.float64)

    return {
        "y": y,
        "s1": s1,
        "w1": w_l1,
        "s2": s2,
        "w2": w_l2,
        "s3": s3,
        "w3": w_l3,
        "p32": p32,
        "p21": p21,
        "mu_l3": mu_l3,
        "true_kosis": true_kosis,
    }


def _make_play_record(
    band: int,
    sx: int | None,
    rain: float = 0.62,
    heat: float = 0.48,
    social_rate: float = 1.65,
    explore_rate: float = 4.6,
    shop_rate: float = 1.45,
    *,
    cohort: str = "treatment",
    big5_mu: list[float] | None = None,
    real_rain: float | None = None,
    coherence: float | None = None,
    hours: float = 2.0,
    explore_cells: float | None = None,
) -> dict:
    """Build a valid koop.playdata.v1 record matching public/god/playlog.js."""
    beh: dict[str, float] = {
        "hours": float(hours),
        "rainShelterRate": float(np.clip(rain, 0.0, 1.0)),
        "heatShelterRate": float(np.clip(heat, 0.0, 1.0)),
        "socialRate": float(max(0.0, social_rate)),
        "exploreRate": float(max(0.0, explore_rate)),
        "shopRate": float(max(0.0, shop_rate)),
    }
    if explore_cells is not None:
        beh["exploreCells500m"] = float(explore_cells)
    rec: dict = {
        "schema": SCHEMA_ID,
        "privacy": {"pii": False, "spatialBinMeters": 500},
        "stratum": {"band": int(band), "sx": sx},
        "behavior": beh,
        "cohort": cohort,
    }
    if big5_mu is not None:
        rec["big5"] = {"mu": list(big5_mu), "rel": [0.8] * 5}
    if real_rain is not None:
        rec["realBehavior"] = {
            "rainShelterRate": float(np.clip(real_rain, 0.0, 1.0)),
            "heatShelterRate": float(np.clip(heat, 0.0, 1.0)),
            "socialRate": float(max(0.0, social_rate)),
            "exploreRate": float(max(0.0, explore_rate)),
            "shopRate": float(max(0.0, shop_rate)),
        }
    if coherence is not None:
        rec["coherence"] = float(coherence)
    return rec


# ==============================================================================
# Tests 1-4: Feature F1 (Strict Add/Remove DP Leak Fixes)
# ==============================================================================

def test_f1_empty_and_boundary_dp_noise_first():
    """Verify noise-first strict DP on empty arrays and boundary continuity at n_lo=9 vs 10."""
    empty_y = np.empty(0, dtype=np.float64)
    empty_s = np.empty(0, dtype=np.int64)
    w10 = np.full(10, 0.1, dtype=np.float64)
    sig_dp = RenyiDPAccountant.calibrate_sigma(2.0, n_epochs=1, delta=1e-5)

    # 1. Non-DP cleanly returns prior on empty input
    assert AdaptiveHierarchicalMRP.estimate_fixed_level(empty_y, empty_s, w10, 0.61, sigma_dp=0.0) == 0.61
    assert CoVerifiedBTRMRP.estimate(empty_y, empty_s, w10, 0.61, sigma_dp=0.0)["estimate"] == 0.61
    assert PerformativeDebiasedLoop.estimate_delta_eco_dp(empty_y, empty_y, sigma_ae=0.0) == 0.0

    # 2. Strict DP on empty arrays MUST advance RNG state and avoid deterministic early exit
    h_empty = _make_hierarchy(np.random.default_rng(1), n_samples=0)
    fixed_vals = []
    hier_vals = []
    auto_vals = []
    for seed in range(15):
        rng_a = np.random.default_rng(100 + seed)
        s0 = rng_a.bit_generator.state
        v_fix = AdaptiveHierarchicalMRP.estimate_fixed_level(empty_y, empty_s, w10, 0.61, sigma_dp=sig_dp, rng=rng_a)
        assert rng_a.bit_generator.state != s0
        assert 0.0 <= v_fix <= 1.0 and math.isfinite(v_fix)
        fixed_vals.append(v_fix)

        rng_b = np.random.default_rng(200 + seed)
        v_hier = AdaptiveHierarchicalMRP.estimate_hierarchical(
            h_empty["y"], h_empty["s1"], h_empty["s2"], h_empty["s3"],
            h_empty["w3"], h_empty["p32"], h_empty["p21"], 20, 80, 0.61,
            sigma_dp=sig_dp, rng=rng_b,
        )
        assert 0.0 <= v_hier <= 1.0 and math.isfinite(v_hier)
        hier_vals.append(v_hier)

        rng_c = np.random.default_rng(300 + seed)
        v_auto, depth = AdaptiveHierarchicalMRP.estimate_auto_depth(
            h_empty["y"], h_empty["s1"], h_empty["w1"], h_empty["s2"], h_empty["w2"],
            h_empty["s3"], h_empty["w3"], h_empty["p32"], h_empty["p21"],
            0.61, eps_public=2.0, sigma_dp=sig_dp, rng=rng_c,
        )
        assert depth in {"L1", "L2", "AP-MRP-3L"} and 0.0 <= v_auto <= 1.0
        auto_vals.append(v_auto)

    assert float(np.std(fixed_vals)) > 1e-6
    assert float(np.std(hier_vals)) > 1e-6
    assert float(np.std(auto_vals)) > 1e-6

    # Check RNG advances on empty input for CV-BTR-MRP, RC-DT, AE, MV, FactorDP, and 4 baselines
    for fn in (
        lambda r: CoVerifiedBTRMRP.estimate(empty_y, empty_s, w10, 0.55, sigma_dp=sig_dp, rng=r)["estimate"],
        lambda r: PerformativeDebiasedLoop.estimate_delta_eco_dp(empty_y, empty_y, sigma_ae=sig_dp, rng=r),
        lambda r: PerformativeDebiasedLoop.identify_conformity_and_debias(
            0.55, 0.45, empty_y, empty_y, 0.2, 0.8, sigma_dp_ctrl=sig_dp, rng=r
        )[0],
        lambda r: MultivariateCovarianceMRP.fit_multivariate_mrp(
            np.empty((0, 3)), empty_s, w10, np.full(3, 0.5), np.eye(3) * 0.03, sigma_dp=sig_dp, rng=r
        )[0][0],
        lambda r: FactorDPMRP.fit(
            np.empty((0, 3)), empty_s, w10, np.full(3, 0.5), np.eye(3) * 0.03, rank=2, sigma_dp=sig_dp, rng=r
        )["mu"][0],
        lambda r: coordinate_median_mrp(empty_y, empty_s, w10, 0.5, sigma_dp=sig_dp, rng=r),
        lambda r: geometric_median_mrp(empty_y, empty_s, w10, 0.5, sigma_dp=sig_dp, rng=r),
        lambda r: iterative_filtering_mrp(empty_y, empty_s, w10, 0.5, sigma_dp=sig_dp, rng=r),
        lambda r: dp_huber_mrp(empty_y, empty_s, w10, 0.5, sigma_dp=sig_dp, rng=r),
    ):
        rng_x = np.random.default_rng(77)
        before = rng_x.bit_generator.state
        val = fn(rng_x)
        assert rng_x.bit_generator.state != before
        assert math.isfinite(float(val))

    # 3. Boundary continuity at n_lo=9 vs n_lo=10 in identify_conformity_and_debias (NO raw threshold)
    sig_ctrl = RenyiDPAccountant.calibrate_sigma(4.0, n_epochs=1, delta=1e-5)
    y_lo_9 = np.full(9, 0.35)
    y_hi_9 = np.full(9, 0.70)
    y_lo_10 = np.full(10, 0.35)
    y_hi_10 = np.full(10, 0.70)
    etas_9 = []
    etas_10 = []
    for seed in range(30):
        _, e9 = PerformativeDebiasedLoop.identify_conformity_and_debias(
            0.55, 0.50, y_lo_9, y_hi_9, 0.20, 0.80, sigma_dp_ctrl=sig_ctrl, rng=np.random.default_rng(500 + seed)
        )
        _, e10 = PerformativeDebiasedLoop.identify_conformity_and_debias(
            0.55, 0.50, y_lo_10, y_hi_10, 0.20, 0.80, sigma_dp_ctrl=sig_ctrl, rng=np.random.default_rng(600 + seed)
        )
        etas_9.append(e9)
        etas_10.append(e10)
    assert float(np.std(etas_9)) > 1e-4, "n_lo=9 must NOT deterministically freeze at eta_prior in DP mode"
    assert float(np.std(etas_10)) > 1e-4


def test_f1_auto_depth_no_private_len_branching():
    """Verify Auto-AP-MRP uses public n_plan deterministically or privatized count stochastically."""
    rng = np.random.default_rng(12)
    h_small = _make_hierarchy(rng, n_samples=11999)
    h_large = _make_hierarchy(rng, n_samples=12001)
    sig_dp = RenyiDPAccountant.calibrate_sigma(1.0, n_epochs=1, delta=1e-5)

    # Public n_plan=5000.0 fixes depth to L1 regardless of raw len(y)
    _, d_s = AdaptiveHierarchicalMRP.estimate_auto_depth(
        h_small["y"], h_small["s1"], h_small["w1"], h_small["s2"], h_small["w2"],
        h_small["s3"], h_small["w3"], h_small["p32"], h_small["p21"],
        0.55, eps_public=1.0, sigma_dp=sig_dp, rng=np.random.default_rng(1),
        thresh_l1_l2=12000.0, n_plan=5000.0,
    )
    _, d_l = AdaptiveHierarchicalMRP.estimate_auto_depth(
        h_large["y"], h_large["s1"], h_large["w1"], h_large["s2"], h_large["w2"],
        h_large["s3"], h_large["w3"], h_large["p32"], h_large["p21"],
        0.55, eps_public=1.0, sigma_dp=sig_dp, rng=np.random.default_rng(2),
        thresh_l1_l2=12000.0, n_plan=5000.0,
    )
    assert d_s == "L1" and d_l == "L1"

    # Without public n_plan right at boundary (12000 * 1.0 == 12000.0), BOTH L1 and L2 must occur
    h_bdy = _make_hierarchy(np.random.default_rng(19), n_samples=12000)
    depths = set()
    for seed in range(40):
        _, d_k = AdaptiveHierarchicalMRP.estimate_auto_depth(
            h_bdy["y"], h_bdy["s1"], h_bdy["w1"], h_bdy["s2"], h_bdy["w2"],
            h_bdy["s3"], h_bdy["w3"], h_bdy["p32"], h_bdy["p21"],
            0.55, eps_public=1.0, sigma_dp=sig_dp, rng=np.random.default_rng(1000 + seed),
            thresh_l1_l2=12000.0, n_plan=None,
        )
        depths.add(d_k)
    assert "L1" in depths and "L2" in depths, f"Expected stochastic boundary switching, got {depths}"


def test_f1_coverified_unclipped_totals_and_mv_occ_gate():
    """Verify unclipped n_tot_p avoids phantom surges and MV enforces 1.5*sig_n gate."""
    w = np.full(20, 0.05)
    base_p = np.full(20, 0.05)
    sig_high = 5.0

    # Mostly empty strata under high noise should not trigger false phantom surges
    empty_y = np.empty(0, dtype=np.float64)
    empty_s = np.empty(0, dtype=np.int64)
    surges = 0.0
    for seed in range(20):
        res = CoVerifiedBTRMRP.estimate(
            empty_y, empty_s, w, prior=0.55, base_part_share=base_p,
            sigma_dp=sig_high, rng=np.random.default_rng(400 + seed),
        )
        assert 0.0 <= res["estimate"] <= 1.0
        surges += res["n_surged_strata"]
    assert surges == 0.0, f"Unexpected phantom surges on empty data: {surges}"

    # MultivariateCovarianceMRP on empty/tiny data with high noise stays SPD and anchored
    prior_mu = np.array([0.5, 0.5, 0.5])
    prior_cov = np.eye(3) * 0.025
    mu_e, cov_e = MultivariateCovarianceMRP.fit_multivariate_mrp(
        np.empty((0, 3)), empty_s, w, prior_mu, prior_cov,
        sigma_dp=sig_high, rng=np.random.default_rng(42),
    )
    assert np.all(np.isfinite(mu_e)) and np.all(np.isfinite(cov_e))
    assert np.all(np.linalg.eigvalsh(cov_e) > 0.0)
    assert np.max(np.abs(cov_e - prior_cov)) < 0.05


def test_f1_dp_monotonic_noise_and_finite_bounds():
    """Verify strict-DP RMSE decreases monotonically as eps_total rises from 0.2 to 5.0."""
    rng_data = np.random.default_rng(33)
    h = _make_hierarchy(rng_data, n_samples=2000)
    true_val = float(h["true_kosis"])

    def _rmse_for_eps(eps: float) -> tuple[float, float, float]:
        sig = RenyiDPAccountant.calibrate_sigma(eps, n_epochs=1, delta=1e-5)
        e_fix, e_hier, e_cv = [], [], []
        for s in range(12):
            r = np.random.default_rng(700 + s)
            v1 = AdaptiveHierarchicalMRP.estimate_fixed_level(h["y"], h["s1"], h["w1"], 0.65, sigma_dp=sig, rng=r)
            v2 = AdaptiveHierarchicalMRP.estimate_hierarchical(
                h["y"], h["s1"], h["s2"], h["s3"], h["w3"], h["p32"], h["p21"],
                20, 80, 0.65, sigma_dp=sig, rng=r,
            )
            v3 = CoVerifiedBTRMRP.estimate(h["y"], h["s1"], h["w1"], 0.65, sigma_dp=sig, rng=r)["estimate"]
            for v in (v1, v2, v3):
                assert 0.0 <= v <= 1.0 and math.isfinite(v)
            e_fix.append((v1 - true_val) ** 2)
            e_hier.append((v2 - true_val) ** 2)
            e_cv.append((v3 - true_val) ** 2)
        return math.sqrt(float(np.mean(e_fix))), math.sqrt(float(np.mean(e_hier))), math.sqrt(float(np.mean(e_cv)))

    r02 = _rmse_for_eps(0.2)
    r10 = _rmse_for_eps(1.0)
    r50 = _rmse_for_eps(5.0)
    assert r50[0] < r02[0] and r10[0] < r02[0]
    assert r50[1] < r02[1]
    assert r50[2] < r02[2]


# ==============================================================================
# Tests 5-7: Feature F2 (Core Math & Sensitivity Fixes)
# ==============================================================================

def test_f2_hierarchical_centering_variance_fix():
    """Verify fixed ((parent_mu - 0.5)^2)*sig_n^2 prevents over-shrinkage near 0.5."""
    rng = np.random.default_rng(55)
    sig_dp = RenyiDPAccountant.calibrate_sigma(2.0, n_epochs=1, delta=1e-5)
    errs = []
    for seed in range(10):
        h = _make_hierarchy(np.random.default_rng(800 + seed), n_samples=8000, skew_strength=1.5)
        est = AdaptiveHierarchicalMRP.estimate_hierarchical(
            h["y"], h["s1"], h["s2"], h["s3"], h["w3"], h["p32"], h["p21"],
            20, 80, prior=0.72, sigma_dp=sig_dp, rng=rng,
        )
        errs.append(abs(est - float(h["true_kosis"])))
    mae = float(np.mean(errs))
    assert mae < 0.04, f"Expected hierarchical MAE < 0.04, got {mae:.4f}"


def test_f2_adaptive_eb_scaling_multidomain_variance():
    """Verify adaptive_eb=True handles both low-variance continuous and high-variance binary traits."""
    sig_dp = RenyiDPAccountant.calibrate_sigma(2.0, n_epochs=1, delta=1e-5)
    n_cells = 20
    w = np.full(n_cells, 1.0 / n_cells)
    p = np.exp(-1.5 * np.linspace(0.0, 1.0, n_cells))
    p /= p.sum()

    # Low-variance continuous trait (std ~ 0.07)
    mu_low = np.linspace(0.45, 0.65, n_cells)
    true_low = float(np.sum(w * mu_low))
    # High-variance binary trait (Bernoulli, std ~ 0.48)
    mu_bin = np.linspace(0.45, 0.85, n_cells)
    true_bin = float(np.sum(w * mu_bin))

    errs_low, errs_bin = [], []
    for seed in range(10):
        r = np.random.default_rng(900 + seed)
        s = r.choice(n_cells, size=4000, p=p)
        y_low = np.clip(mu_low[s] + r.normal(0.0, 0.07, size=4000), 0.0, 1.0)
        y_bin = r.binomial(1, mu_bin[s]).astype(np.float64)
        e_low = AdaptiveHierarchicalMRP.estimate_fixed_level(
            y_low, s, w, prior=0.40, sigma_dp=sig_dp, rng=r, adaptive_eb=True,
        )
        e_bin = AdaptiveHierarchicalMRP.estimate_fixed_level(
            y_bin, s, w, prior=0.40, sigma_dp=sig_dp, rng=r, adaptive_eb=True,
        )
        errs_low.append(abs(e_low - true_low))
        errs_bin.append(abs(e_bin - true_bin))

    assert float(np.mean(errs_low)) < 0.04
    assert float(np.mean(errs_bin)) < 0.04

    # Also verify adaptive_eb=True on empty input in DP mode (strict DP)
    r_empty = np.random.default_rng(999)
    h_empty = _make_hierarchy(r_empty, n_samples=0)
    v_h = AdaptiveHierarchicalMRP.estimate_hierarchical(
        h_empty["y"], h_empty["s1"], h_empty["s2"], h_empty["s3"],
        h_empty["w3"], h_empty["p32"], h_empty["p21"], 20, 80, 0.50,
        sigma_dp=sig_dp, rng=r_empty, adaptive_eb=True,
    )
    assert 0.0 <= v_h <= 1.0 and math.isfinite(v_h)


def test_f2_eta_cap_parameterization():
    """Verify eta_cap cleanly parameterizes conformity inversion ceiling."""
    rng = np.random.default_rng(71)
    phi_star = 0.50
    eta_true = 0.80
    theta_t = 0.30
    theta_lo, theta_hi = 0.15, 0.75
    n_arm = 800
    y_lo = np.clip((1.0 - eta_true) * phi_star + eta_true * theta_lo + rng.normal(0.0, 0.06, n_arm), 0.0, 1.0)
    y_hi = np.clip((1.0 - eta_true) * phi_star + eta_true * theta_hi + rng.normal(0.0, 0.06, n_arm), 0.0, 1.0)
    phi_treat = (1.0 - eta_true) * phi_star + eta_true * theta_t

    # Non-DP (moderate shrink_n so 0.80 is not over-shrunk toward 0.15)
    _, eta_72 = PerformativeDebiasedLoop.identify_conformity_and_debias(
        phi_treat, theta_t, y_lo, y_hi, theta_lo, theta_hi, shrink_n=30.0, eta_cap=0.72,
    )
    phi_90, eta_90 = PerformativeDebiasedLoop.identify_conformity_and_debias(
        phi_treat, theta_t, y_lo, y_hi, theta_lo, theta_hi, shrink_n=30.0, eta_cap=0.90,
    )
    assert eta_72 <= 0.72 + 1e-9
    assert eta_90 > 0.75
    assert abs(phi_90 - phi_star) < 0.08

    # Strict-DP mode with eta_cap=0.90 vs eta_cap=0.72
    sig_dp = RenyiDPAccountant.calibrate_sigma(3.0, n_epochs=1, delta=1e-5)
    _, eta_dp_72 = PerformativeDebiasedLoop.identify_conformity_and_debias(
        phi_treat, theta_t, y_lo, y_hi, theta_lo, theta_hi,
        sigma_dp_ctrl=sig_dp, rng=np.random.default_rng(72), eta_cap=0.72,
    )
    phi_dp_90, eta_dp_90 = PerformativeDebiasedLoop.identify_conformity_and_debias(
        phi_treat, theta_t, y_lo, y_hi, theta_lo, theta_hi,
        sigma_dp_ctrl=sig_dp, rng=np.random.default_rng(72), eta_cap=0.90,
    )
    assert eta_dp_72 <= 0.72 + 1e-9
    assert eta_dp_90 > 0.75
    assert abs(phi_dp_90 - phi_star) < 0.08


# ==============================================================================
# Tests 8-9: Feature F3 (Exact Analytic Gaussian / GDP & Unified Cadence Law)
# ==============================================================================

def test_f3_rdp_and_analytic_gaussian_accounting():
    """Verify exact RDP, Analytic Gaussian / GDP tightness, round-trips, and numerical stability."""
    sig_5 = RenyiDPAccountant.calibrate_sigma(eps_total=2.0, n_epochs=5, delta=1e-5, method="rdp")
    sig_20 = RenyiDPAccountant.calibrate_sigma(eps_total=2.0, n_epochs=20, delta=1e-5, method="rdp")
    assert sig_20 > sig_5 > 0.0
    eps_rdp, _ = RenyiDPAccountant.eps_from_sigma(sig_20, n_epochs=20, delta=1e-5, method="rdp")
    assert abs(eps_rdp - 2.0) < 1e-3

    # Exact precision-split RDP identity
    weights = (0.55, 0.30, 0.15)
    sens = (1.0, 2.0, 0.5)
    sigs = RenyiDPAccountant.split_sigmas(sig_5, weights, sens)
    rdp_sum = sum(RenyiDPAccountant.rdp_gaussian(4.0, s, d) for s, d in zip(sigs, sens))
    rdp_tot = RenyiDPAccountant.rdp_gaussian(4.0, sig_5, 1.0)
    assert abs(rdp_sum - rdp_tot) < 1e-12

    # Exact Balle & Wang (2018) Table 1 benchmark: T=1, eps=1.0, delta=1e-5 -> 3.730632
    sig_bw = RenyiDPAccountant.calibrate_sigma(1.0, n_epochs=1, delta=1e-5, method="analytic_gaussian")
    assert abs(sig_bw - 3.730632) < 1e-4

    # Analytic Gaussian / GDP strictly tighter than Mironov RDP and round-trips accurately
    for eps_t, n_ep in ((0.5, 10), (2.0, 15), (4.0, 20)):
        s_rdp = RenyiDPAccountant.calibrate_sigma(eps_t, n_ep, delta=1e-5, method="rdp")
        s_ag = RenyiDPAccountant.calibrate_sigma(eps_t, n_ep, delta=1e-5, method="analytic_gaussian")
        s_gdp = RenyiDPAccountant.calibrate_sigma(eps_t, n_ep, delta=1e-5, method="gdp")
        assert abs(s_ag - s_gdp) < 1e-12
        assert s_ag < s_rdp
        eps_chk, mu_chk = RenyiDPAccountant.eps_from_sigma(s_ag, n_ep, delta=1e-5, method="analytic_gaussian")
        assert abs(eps_chk - eps_t) < 1e-3
        assert RenyiDPAccountant.delta_from_eps_mu(eps_t, mu_chk) <= 1e-5 + 1e-12

    # Extreme-regime stability (zero overflow/NaN)
    d_ext1 = RenyiDPAccountant.delta_from_eps_mu(1000.0, 0.1)
    d_ext2 = RenyiDPAccountant.delta_from_eps_mu(1e-4, 1e-4)
    assert math.isfinite(d_ext1) and d_ext1 == 0.0
    assert math.isfinite(d_ext2) and 0.0 < d_ext2 < 1e-4


def test_f3_unified_cadence_law_contribution_models():
    """Verify Theorem 2 unified cadence scaling across contribution models, EMA, and M_eff."""
    # repeated_play: T* propto eps^(1/2)
    t1 = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 0.8, 25.0, contribution_model="repeated_play")
    t2 = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 3.2, 25.0, contribution_model="repeated_play")
    assert abs((t2 / t1) - 2.0) < 1e-6

    # parallel: T* propto eps^(2/3) -> (8)^(2/3) == 4.0
    tp1 = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 0.5, 25.0, contribution_model="parallel")
    tp2 = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 4.0, 25.0, contribution_model="parallel")
    assert abs((tp2 / tp1) - 4.0) < 1e-6

    # k_bounded limits: k_max=1 -> parallel, k_max=1e9 -> repeated_play
    tk_low = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 2.0, 25.0, contribution_model="k_bounded", k_max=1.0)
    tk_mid = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 2.0, 25.0, contribution_model="k_bounded", k_max=4.0)
    tk_hi = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 2.0, 25.0, contribution_model="k_bounded", k_max=1e9)
    t_par = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 2.0, 25.0, contribution_model="parallel")
    t_rep = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 2.0, 25.0, contribution_model="repeated_play")
    assert abs(tk_low - t_par) < 1e-6
    assert abs(tk_hi - t_rep) < 1e-6
    assert tk_low >= tk_mid >= tk_hi

    # EMA damping & delta_z scaling
    lam = 0.55
    t_ema = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 2.0, 25.0, ema_lambda=lam)
    expected_ratio = ((1.0 + (1.0 - lam) ** 2) / (lam ** 2)) ** 0.25
    assert abs((t_ema / t_rep) - expected_ratio) < 1e-6
    t_dz = RenyiDPAccountant.optimal_cadence_theory(0.10, 16000.0, 2.0, 25.0, delta_z=0.25)
    assert t_dz > t_rep

    # EB effective mismatch strictly smaller than raw mismatch on skewed strata
    w = np.full(10, 0.1)
    p = np.array([0.22, 0.20, 0.16, 0.12, 0.10, 0.08, 0.05, 0.04, 0.02, 0.01])
    raw_m = float(np.sum((w ** 2) / (p ** 2)))
    eff_m = RenyiDPAccountant.effective_mismatch(w, p, n_ep=400.0, sigma_s=3.5)
    assert 0.0 < eff_m < raw_m


# ==============================================================================
# Tests 10-11: Feature F4 (Event-Triggered SVT-Cadence)
# ==============================================================================

def test_f4_svt_cadence_budget_and_trigger_invariant():
    """Verify exact Lyu-Su-Li budget identity, hard trigger cap, state privacy, and detection."""
    svt = SVTCadenceController(
        eps_total=2.0, delta=1e-5, threshold=0.06, c_max=3, svt_frac=0.15,
        n_ref=500.0, clip_residual=0.5, rng=np.random.default_rng(21),
    )
    summary = svt.privacy_summary()
    eps_svt_check = svt.c_max * (svt.delta_q / svt.b_threshold + 2.0 * svt.delta_q / svt.b_query)
    assert abs(eps_svt_check - svt.eps_svt) < 1e-12
    assert abs((svt.eps_svt + svt.eps_upd) - svt.eps_total) < 1e-12
    assert summary["eps_total"] == 2.0

    # Empty input must work cleanly without leaking raw drift keys
    trig_e, state_e = svt.step(np.empty(0, dtype=np.float64), ref_value=0.50)
    assert isinstance(trig_e, bool)
    for forbidden in ("query_val", "n", "t_noisy", "rho", "noisy_query"):
        assert forbidden not in state_e
    assert state_e["eps_spent"] <= svt.eps_total + 1e-3

    # Hard cap: 100 huge-drift queries must NEVER exceed c_max triggers
    svt.reset()
    total_trigs = 0
    for _ in range(100):
        t_flag, st = svt.check_query(1.0)
        if t_flag:
            total_trigs += 1
        assert st["n_triggers"] <= svt.c_max
        assert st["eps_spent"] <= svt.eps_total + 1e-3
    assert total_trigs == svt.c_max

    # Low false-alarm rate under zero shift vs rapid detection after 0.25 step shock
    rng = np.random.default_rng(44)
    svt_det = SVTCadenceController(
        eps_total=2.0, delta=1e-5, threshold=0.06, c_max=3, svt_frac=0.15,
        n_ref=500.0, rng=np.random.default_rng(45),
    )
    false_alarms = 0
    for _ in range(10):
        y_null = np.clip(0.50 + rng.normal(0.0, 0.08, size=500), 0.0, 1.0)
        t_f, _ = svt_det.step(y_null, ref_value=0.50)
        false_alarms += int(t_f)
    assert false_alarms <= 1

    detected_within_2 = False
    for _ in range(2):
        y_shock = np.clip(0.75 + rng.normal(0.0, 0.08, size=500), 0.0, 1.0)
        t_f, _ = svt_det.step(y_shock, ref_value=0.50)
        if t_f:
            detected_within_2 = True
            break
    assert detected_within_2, "SVT should trigger rapidly on a 0.25 step shock"


def test_f4_svt_dominates_periodic_under_sparse_shock():
    """40-epoch single-shock tracking under matched (eps=2.0, delta=1e-5): SVT beats T=40 periodic."""
    n_horizon = 40
    n_batch = 500
    w = np.full(10, 0.1)
    p = np.array([0.20, 0.18, 0.14, 0.12, 0.10, 0.08, 0.07, 0.05, 0.03, 0.03])
    offsets = np.linspace(-0.08, 0.08, 10)
    sig_periodic = RenyiDPAccountant.calibrate_sigma(2.0, n_epochs=n_horizon, delta=1e-5, method="analytic_gaussian")

    sq_err_svt = []
    sq_err_per = []
    for seed in range(8):
        rng_d = np.random.default_rng(1200 + seed)
        rng_svt = np.random.default_rng(1300 + seed)
        rng_per = np.random.default_rng(1400 + seed)

        svt = SVTCadenceController(
            eps_total=2.0, delta=1e-5, threshold=0.08, c_max=2, svt_frac=0.20,
            n_ref=float(n_batch), accounting_method="analytic_gaussian", rng=rng_svt,
        )
        theta_svt = 0.50
        theta_per = 0.50
        for t in range(n_horizon):
            true_base = 0.50 if t < 20 else 0.72
            s_t = rng_d.choice(10, size=n_batch, p=p)
            y_t = np.clip(true_base + offsets[s_t] + rng_d.normal(0.0, 0.07, size=n_batch), 0.0, 1.0)
            true_mean = float(np.sum(w * np.clip(true_base + offsets, 0.0, 1.0)))

            # Periodic update every epoch at sig_periodic
            theta_per = AdaptiveHierarchicalMRP.estimate_fixed_level(
                y_t, s_t, w, prior=0.45, sigma_dp=sig_periodic, rng=rng_per,
            )
            # SVT event-triggered update against public stratum-adjusted reference
            trig, _ = svt.step(y_t, ref_value=np.clip(theta_svt + offsets[s_t], 0.0, 1.0))
            if trig:
                theta_svt = AdaptiveHierarchicalMRP.estimate_fixed_level(
                    y_t, s_t, w, prior=0.45, sigma_dp=svt.sigma_update, rng=rng_svt,
                )
            sq_err_per.append((theta_per - true_mean) ** 2)
            sq_err_svt.append((theta_svt - true_mean) ** 2)

    rmse_svt = math.sqrt(float(np.mean(sq_err_svt)))
    rmse_per = math.sqrt(float(np.mean(sq_err_per)))
    assert rmse_svt < rmse_per, f"Expected SVT RMSE ({rmse_svt:.4f}) < Periodic ({rmse_per:.4f})"


# ==============================================================================
# Tests 12-14: Feature F5 (DPS-RC-DT & Optimal 4-Cohort Allocation)
# ==============================================================================

def test_f5_performative_homogeneous_and_heterogeneous_simpson():
    """Verify homogeneous strict-DP RC-DT and heterogeneous Simpson bias elimination."""
    # Part (a): Homogeneous strict-DP RC-DT + Alter-Ego
    rng = np.random.default_rng(7)
    phi_star = 0.52
    eta_true = 0.40
    delta_eco = -0.05
    theta_t = 0.36
    theta_lo, theta_hi = 0.18, 0.54
    n_arm = 400
    sig_dp = RenyiDPAccountant.calibrate_sigma(2.0, n_epochs=10, delta=1e-5)

    y_lo = np.clip((1 - eta_true) * phi_star + eta_true * theta_lo + delta_eco + rng.normal(0, 0.08, n_arm), 0, 1)
    y_hi = np.clip((1 - eta_true) * phi_star + eta_true * theta_hi + delta_eco + rng.normal(0, 0.08, n_arm), 0, 1)
    y_ae_virt = np.clip((1 - eta_true) * phi_star + eta_true * theta_t + delta_eco + rng.normal(0, 0.08, 400), 0, 1)
    y_ae_real = np.clip((1 - eta_true) * phi_star + eta_true * theta_t + rng.normal(0, 0.06, 400), 0, 1)

    delta_hat = PerformativeDebiasedLoop.estimate_delta_eco_dp(y_ae_virt, y_ae_real, sigma_ae=sig_dp, rng=rng)
    assert abs(delta_hat - delta_eco) < 0.03

    phi_treat = (1 - eta_true) * phi_star + eta_true * theta_t + delta_eco - delta_hat
    phi_deb, eta_hat = PerformativeDebiasedLoop.identify_conformity_and_debias(
        phi_treat, theta_t, y_lo - delta_hat, y_hi - delta_hat, theta_lo, theta_hi,
        sigma_dp_ctrl=sig_dp, rng=rng,
    )
    assert abs(eta_hat - eta_true) < 0.12
    assert abs(phi_deb - phi_star) < 0.06

    # Part (b): Heterogeneous Simpson-bias probe (Cov_w(eta_c, phi_c*) > 0 + gamer skew)
    rng2 = np.random.default_rng(77)
    w = np.array([0.20, 0.20, 0.20, 0.20, 0.20])
    p_gamer = np.array([0.45, 0.25, 0.15, 0.10, 0.05])
    phi_c = np.array([0.25, 0.38, 0.52, 0.68, 0.82])
    eta_c = np.array([0.10, 0.22, 0.35, 0.55, 0.70])
    phi_true_w = float(np.sum(w * phi_c))
    theta_cur = 0.25
    t_lo, t_hi = 0.10, 0.75
    phi_treat_cells = (1.0 - eta_c) * phi_c + eta_c * theta_cur
    phi_treat_mrp = float(np.sum(w * phi_treat_cells))

    n_c = 1500
    s_lo = rng2.choice(5, size=n_c, p=p_gamer)
    s_hi = rng2.choice(5, size=n_c, p=p_gamer)
    y_lo_h = np.clip((1.0 - eta_c[s_lo]) * phi_c[s_lo] + eta_c[s_lo] * t_lo + rng2.normal(0.0, 0.04, n_c), 0.0, 1.0)
    y_hi_h = np.clip((1.0 - eta_c[s_hi]) * phi_c[s_hi] + eta_c[s_hi] * t_hi + rng2.normal(0.0, 0.04, n_c), 0.0, 1.0)

    phi_unw, _ = PerformativeDebiasedLoop.identify_conformity_and_debias(
        phi_treat_mrp, theta_cur, y_lo_h, y_hi_h, t_lo, t_hi,
    )
    phi_dps, _ = PerformativeDebiasedLoop.identify_conformity_and_debias(
        phi_treat_mrp, theta_cur, y_lo_h, y_hi_h, t_lo, t_hi,
        strata_lo=s_lo, strata_hi=s_hi, weights=w,
    )
    assert abs(phi_dps - phi_true_w) < abs(phi_unw - phi_true_w), (
        f"DPS-RC-DT error ({abs(phi_dps - phi_true_w):.4f}) must beat unweighted ({abs(phi_unw - phi_true_w):.4f})"
    )


def test_f5_optimal_4cohort_allocation():
    """Verify exact convex KKT minimax-optimal 4-cohort allocation properties."""
    a_wide = PerformativeDebiasedLoop.optimal_cohort_allocation(
        n_tot=10000.0, eps_total=2.0, gap=0.40, m_mismatch=12.0, min_frac=0.02,
    )
    a_narrow = PerformativeDebiasedLoop.optimal_cohort_allocation(
        n_tot=10000.0, eps_total=2.0, gap=0.15, m_mismatch=12.0, min_frac=0.02,
    )
    a_skew = PerformativeDebiasedLoop.optimal_cohort_allocation(
        n_tot=10000.0, eps_total=2.0, gap=0.40, m_mismatch=80.0, min_frac=0.02,
    )
    for alloc in (a_wide, a_narrow, a_skew):
        pis = [alloc["pi_tr"], alloc["pi_lo"], alloc["pi_hi"], alloc["pi_ae"]]
        assert all(p >= 0.02 - 1e-12 for p in pis)
        assert abs(sum(pis) - 1.0) < 1e-9
        assert abs(alloc["pi_lo"] - alloc["pi_hi"]) < 1e-9
        assert alloc["expected_mse_proxy"] > 0.0

    # Narrower control gap requires larger control allocation; higher mismatch requires larger treatment
    assert (a_narrow["pi_lo"] + a_narrow["pi_hi"]) > (a_wide["pi_lo"] + a_wide["pi_hi"])
    assert a_skew["pi_tr"] > a_wide["pi_tr"]


def test_f5_performative_non_dp_and_degenerate_gap():
    """Verify non-DP accuracy and finite bounded outputs under degenerate gap."""
    rng = np.random.default_rng(101)
    phi_star = 0.60
    eta_true = 0.35
    delta_eco = 0.08
    t_lo, t_hi = 0.20, 0.70
    y_v = np.clip(0.60 + delta_eco + rng.normal(0.0, 0.02, 1000), 0.0, 1.0)
    y_r = np.clip(0.60 + rng.normal(0.0, 0.02, 1000), 0.0, 1.0)
    d_hat = PerformativeDebiasedLoop.estimate_delta_eco_dp(y_v, y_r, sigma_ae=0.0)
    assert abs(d_hat - delta_eco) < 0.02

    y_lo = np.clip((1 - eta_true) * phi_star + eta_true * t_lo + rng.normal(0.0, 0.02, 2000), 0.0, 1.0)
    y_hi = np.clip((1 - eta_true) * phi_star + eta_true * t_hi + rng.normal(0.0, 0.02, 2000), 0.0, 1.0)
    phi_tr = (1 - eta_true) * phi_star + eta_true * 0.45
    phi_deb, eta_hat = PerformativeDebiasedLoop.identify_conformity_and_debias(
        phi_tr, 0.45, y_lo, y_hi, t_lo, t_hi, shrink_n=10.0, sigma_dp_ctrl=0.0,
    )
    assert abs(eta_hat - eta_true) < 0.02
    assert abs(phi_deb - phi_star) < 0.02

    # Degenerate gap theta_hi == theta_lo must still yield finite bounded outputs
    p_deg, e_deg = PerformativeDebiasedLoop.identify_conformity_and_debias(
        0.55, 0.50, y_lo, y_hi, 0.50, 0.50,
    )
    assert math.isfinite(p_deg) and 0.0 <= p_deg <= 1.0
    assert math.isfinite(e_deg) and 0.0 <= e_deg <= 0.85


# ==============================================================================
# Tests 15-17: Feature F6 (4-Cohort Sybil Defense, Grounded Coherence & Baselines)
# ==============================================================================

def test_f6_coverified_4cohort_sybil_and_ablations():
    """Verify stealth-bot defense in DP/non-DP and full 4-cohort Sybil neutralization."""
    rng = np.random.default_rng(11)
    w = np.full(10, 0.1)
    base_p = np.array([0.16, 0.16, 0.15, 0.15, 0.12, 0.10, 0.08, 0.04, 0.02, 0.02])
    n_leg = 2000
    s_leg = rng.choice(10, size=n_leg, p=base_p)
    y_leg = np.clip(0.55 + rng.normal(0, 0.08, size=n_leg), 0, 1)
    c_leg = np.clip(rng.normal(0.85, 0.07, size=n_leg), 0.4, 0.99)

    s_bot = rng.choice([8, 9], size=300)
    y_bot = np.full(300, 0.25)
    c_bot = np.clip(rng.normal(0.30, 0.08, size=300), 0.05, 0.55)

    y_all = np.concatenate([y_leg, y_bot])
    s_all = np.concatenate([s_leg, s_bot])
    c_all = np.concatenate([c_leg, c_bot])

    sig_dp = RenyiDPAccountant.calibrate_sigma(2.0, n_epochs=1, delta=1e-5)
    res_dp = CoVerifiedBTRMRP.estimate(
        y_all, s_all, w, prior=0.58, coherence=c_all, base_part_share=base_p, sigma_dp=sig_dp, rng=rng,
    )
    assert res_dp["n_surged_strata"] >= 2.0
    assert abs(res_dp["estimate"] - 0.55) < 0.05

    res_nondp = CoVerifiedBTRMRP.estimate(
        y_all, s_all, w, prior=0.58, coherence=c_all, base_part_share=base_p, sigma_dp=0.0,
    )
    assert res_nondp["n_surged_strata"] >= 2.0
    assert abs(res_nondp["estimate"] - 0.55) < 0.04

    # Naive MRP without defense gets heavily pulled down in sparse strata 8 & 9
    naive_est = AdaptiveHierarchicalMRP.estimate_fixed_level(y_all, s_all, w, prior=0.58, sigma_dp=0.0, kappa=0.0)
    assert abs(res_dp["estimate"] - 0.55) < abs(naive_est - 0.55)

    # 4-cohort adversary: signed Alter-Ego poisoning in [-0.35, +0.35] neutralized by CV-BTR-MRP
    n_ae = 500
    s_ae_l = rng.choice(10, size=n_ae, p=base_p)
    y_ae_r_l = np.clip(0.55 + rng.normal(0.0, 0.05, n_ae), 0.0, 1.0)
    y_ae_v_l = np.clip(y_ae_r_l - 0.06 + rng.normal(0.0, 0.03, n_ae), 0.0, 1.0)
    c_ae_l = np.clip(rng.normal(0.88, 0.05, n_ae), 0.5, 0.99)

    s_ae_b = rng.choice([8, 9], size=120)
    y_ae_r_b = np.full(120, 0.20)
    y_ae_v_b = np.full(120, 0.55)  # +0.35 poisoned diff
    c_ae_b = np.clip(rng.normal(0.20, 0.06, 120), 0.05, 0.40)

    delta_undef = PerformativeDebiasedLoop.estimate_delta_eco_dp(
        np.concatenate([y_ae_v_l, y_ae_v_b]), np.concatenate([y_ae_r_l, y_ae_r_b]),
        sigma_ae=sig_dp, rng=rng, strata_ae=np.concatenate([s_ae_l, s_ae_b]), weights=w,
    )
    delta_def = PerformativeDebiasedLoop.estimate_delta_eco_dp(
        np.concatenate([y_ae_v_l, y_ae_v_b]), np.concatenate([y_ae_r_l, y_ae_r_b]),
        sigma_ae=sig_dp, rng=rng, strata_ae=np.concatenate([s_ae_l, s_ae_b]), weights=w,
        coherence_ae=np.concatenate([c_ae_l, c_ae_b]), base_part_share=base_p, cv_cfg=CVDefenseConfig(),
    )
    assert abs(delta_def - (-0.06)) < abs(delta_undef - (-0.06))
    assert abs(delta_def - (-0.06)) < 0.05


def test_f6_grounded_multichannel_coherence_and_locality():
    """Verify grounded coherence separation, NaN/zero-std safety, and strict user-locality."""
    rng = np.random.default_rng(16)
    expected = np.array([0.60, 0.50, 0.45])
    stds = np.array([0.12, 0.12, 0.12])
    obs_human = expected + rng.normal(0.0, 0.06, size=(200, 3))
    obs_bot = expected + np.array([0.35, -0.32, 0.30]) + rng.normal(0.0, 0.05, size=(200, 3))

    c_human = compute_grounded_coherence(obs_human, expected, stds)
    c_bot = compute_grounded_coherence(obs_bot, expected, stds)
    assert np.all((c_human > 0.0) & (c_human <= 1.0))
    assert np.all((c_bot >= 0.0) & (c_bot <= 1.0))
    assert float(np.mean(c_human)) > 0.75
    assert float(np.mean(c_bot)) < 0.40

    # Strict user-locality: modifying row 0 leaves rows 1..N-1 bit-for-bit identical
    obs_mod = obs_human.copy()
    obs_mod[0] = np.array([9.9, -9.9, 5.5])
    c_mod = compute_grounded_coherence(obs_mod, expected, stds)
    assert np.array_equal(c_human[1:], c_mod[1:])

    # Edge cases: empty, 1D, zero std, all-NaN row (conservative 0.5, NOT 1.0)
    assert compute_grounded_coherence(np.empty((0, 3)), expected, stds).size == 0
    c_1d = compute_grounded_coherence(np.array([0.5, 0.9]), 0.5, 0.0)
    assert np.all(np.isfinite(c_1d)) and c_1d[0] > c_1d[1]
    c_nan = compute_grounded_coherence(np.array([[np.nan, np.nan, np.nan]]), expected, stds)
    assert abs(float(c_nan[0]) - 0.5) < 1e-12


def test_f6_sota_robust_dp_baselines():
    """Verify all 4 pure-NumPy SOTA baselines in non-DP and DP modes (1D and 2D)."""
    rng = np.random.default_rng(66)
    w = np.full(5, 0.2)
    n_clean = 800
    n_bad = 200
    s_clean = rng.integers(0, 5, size=n_clean)
    s_bad = rng.integers(0, 5, size=n_bad)
    s_all = np.concatenate([s_clean, s_bad])

    # 1D corrupted dataset (true mean 0.55, 20% extreme boundary bots at 0.0)
    y_1d = np.concatenate([np.clip(0.55 + rng.normal(0.0, 0.05, n_clean), 0.0, 1.0), np.zeros(n_bad)])
    naive_1d = float(np.mean(y_1d))  # ~0.44 (error ~0.11)
    sig_dp = RenyiDPAccountant.calibrate_sigma(3.0, n_epochs=1, delta=1e-5)

    for fn in (coordinate_median_mrp, geometric_median_mrp, iterative_filtering_mrp, dp_huber_mrp):
        est_ndp = fn(y_1d, s_all, w, prior=0.55, sigma_dp=0.0)
        est_dp = fn(y_1d, s_all, w, prior=0.55, sigma_dp=sig_dp, rng=np.random.default_rng(70))
        assert isinstance(est_ndp, float) and 0.0 <= est_ndp <= 1.0
        assert isinstance(est_dp, float) and 0.0 <= est_dp <= 1.0
        assert abs(est_ndp - 0.55) < abs(naive_1d - 0.55)
        assert abs(est_dp - 0.55) < abs(naive_1d - 0.55)

    # 2D corrupted dataset
    Y_2d = np.vstack([
        np.clip(np.array([0.55, 0.60]) + rng.normal(0.0, 0.05, size=(n_clean, 2)), 0.0, 1.0),
        np.zeros((n_bad, 2)),
    ])
    for fn in (coordinate_median_mrp, geometric_median_mrp, iterative_filtering_mrp, dp_huber_mrp):
        v2_ndp = fn(Y_2d, s_all, w, prior=np.array([0.55, 0.60]), sigma_dp=0.0)
        v2_dp = fn(Y_2d, s_all, w, prior=np.array([0.55, 0.60]), sigma_dp=sig_dp, rng=np.random.default_rng(72))
        assert isinstance(v2_ndp, np.ndarray) and v2_ndp.shape == (2,) and np.all(np.isfinite(v2_ndp))
        assert isinstance(v2_dp, np.ndarray) and v2_dp.shape == (2,) and np.all(np.isfinite(v2_dp))


# ==============================================================================
# Tests 18-19: Feature F7 (Tight Upper-Tri MV DP Ledoit-Wolf & Factor-DP-MRP)
# ==============================================================================

def test_f7_multivariate_upper_tri_dp_ledoit_wolf_w2():
    """Verify MultivariateCovarianceMRP SPD, W2 axioms, and DP Ledoit-Wolf at d=4."""
    rng = np.random.default_rng(81)
    d = 4
    w = np.full(10, 0.1)
    B = np.array([[0.12, 0.02], [0.11, -0.03], [0.09, 0.05], [-0.08, 0.09]])
    cov_true = B @ B.T + np.diag([0.004] * d)
    mu_true = np.array([0.48, 0.52, 0.46, 0.54])

    Y = np.clip(rng.multivariate_normal(mu_true, cov_true, size=4000), 0.0, 1.0)
    s = rng.integers(0, 10, size=4000)
    prior_mu = np.full(d, 0.50)
    prior_cov = np.eye(d) * 0.025

    # W2 identity & symmetry
    assert MultivariateCovarianceMRP.gaussian_w2(mu_true, cov_true, mu_true, cov_true) < 1e-7
    w2_ab = MultivariateCovarianceMRP.gaussian_w2(mu_true, cov_true, prior_mu, prior_cov)
    w2_ba = MultivariateCovarianceMRP.gaussian_w2(prior_mu, prior_cov, mu_true, cov_true)
    assert abs(w2_ab - w2_ba) < 1e-10

    # Non-DP accuracy
    mu_ndp, cov_ndp = MultivariateCovarianceMRP.fit_multivariate_mrp(
        Y, s, w, prior_mu, prior_cov, sigma_dp=0.0, shrinkage="dp_ledoit_wolf",
    )
    assert np.all(np.linalg.eigvalsh(cov_ndp) > 0.0)
    assert MultivariateCovarianceMRP.gaussian_w2(mu_true, cov_true, mu_ndp, cov_ndp) < 0.04

    # Strict DP beats diagonal-only covariance
    sig_dp = RenyiDPAccountant.calibrate_sigma(2.0, n_epochs=1, delta=1e-5)
    mu_dp, cov_dp = MultivariateCovarianceMRP.fit_multivariate_mrp(
        Y, s, w, prior_mu, prior_cov, sigma_dp=sig_dp, rng=rng, shrinkage="dp_ledoit_wolf",
    )
    assert np.allclose(cov_dp, cov_dp.T, atol=1e-10)
    assert np.all(np.linalg.eigvalsh(cov_dp) > 0.0)
    w2_mv = MultivariateCovarianceMRP.gaussian_w2(mu_true, cov_true, mu_dp, cov_dp)
    w2_diag = MultivariateCovarianceMRP.gaussian_w2(mu_true, cov_true, mu_dp, np.diag(np.diag(cov_dp)))
    assert w2_mv < w2_diag


def test_f7_factor_dp_mrp_beats_full_cov_high_d():
    """On d=8 rank-2 covariance under strict DP (eps=2.0), Factor-DP-MRP beats full MV MRP."""
    d = 8
    r = 2
    n_strata = 20
    w = np.full(n_strata, 1.0 / n_strata)
    p = np.exp(-1.2 * np.linspace(0.0, 1.0, n_strata))
    p /= p.sum()

    rng_struct = np.random.default_rng(123)
    B = rng_struct.normal(0.0, 0.10, size=(d, r))
    cov_true = B @ B.T + np.eye(d) * 0.005
    mu_true = np.full(d, 0.50)
    prior_mu = np.full(d, 0.55)
    prior_cov = np.eye(d) * 0.03
    sig_dp = RenyiDPAccountant.calibrate_sigma(2.0, n_epochs=1, delta=1e-5)

    w2_fac, w2_full = [], []
    frob_fac, frob_full = [], []
    for seed in range(6):
        rng_d = np.random.default_rng(2000 + seed)
        s = rng_d.choice(n_strata, size=2500, p=p)
        Y = np.clip(rng_d.multivariate_normal(mu_true, cov_true, size=2500), 0.0, 1.0)
        res_f = FactorDPMRP.fit_factor_dp_mrp(
            Y, s, w, prior_mu, prior_cov, rank=r, sigma_dp=sig_dp, rng=np.random.default_rng(2100 + seed),
        )
        mu_m, cov_m = MultivariateCovarianceMRP.fit_multivariate_mrp(
            Y, s, w, prior_mu, prior_cov, sigma_dp=sig_dp, rng=np.random.default_rng(2200 + seed),
        )
        U = res_f["factors"]
        assert U.shape == (d, r)
        assert np.allclose(U.T @ U, np.eye(r), atol=1e-10)
        assert np.all(np.linalg.eigvalsh(res_f["cov"]) > 0.0)
        w2_fac.append(MultivariateCovarianceMRP.gaussian_w2(mu_true, cov_true, res_f["mu"], res_f["cov"]))
        w2_full.append(MultivariateCovarianceMRP.gaussian_w2(mu_true, cov_true, mu_m, cov_m))
        frob_fac.append(float(np.linalg.norm(res_f["cov"] - cov_true, ord="fro")))
        frob_full.append(float(np.linalg.norm(cov_m - cov_true, ord="fro")))

    assert float(np.mean(w2_fac)) < float(np.mean(w2_full)), (
        f"Factor-DP W2 ({np.mean(w2_fac):.4f}) must beat full MV ({np.mean(w2_full):.4f})"
    )
    assert float(np.mean(frob_fac)) < float(np.mean(frob_full))


# ==============================================================================
# Tests 20-23: Feature F8 (NationSim play_calibration.py & Live Engine Rollout)
# ==============================================================================

def test_f8_robust_mrp_poststratify_and_dp_certificate():
    """Verify robust_mrp_poststratify certificate, zero raw leakage, sx=None, and Brain consumption."""
    rng = np.random.default_rng(202)
    records = []
    for i in range(600):
        band = int(rng.choice(5, p=[0.40, 0.25, 0.15, 0.12, 0.08]))
        sx = None if (i % 7 == 0) else int(rng.integers(0, 2))
        rain = float(np.clip(0.55 + 0.07 * band + rng.normal(0.0, 0.05), 0.0, 1.0))
        records.append(_make_play_record(band, sx, rain=rain, heat=0.45 + 0.04 * band, big5_mu=[0.55, 0.6, 0.5, 0.6, 0.5]))

    # Add PII-tainted record that must be rejected silently
    bad = _make_play_record(0, 0, rain=0.9)
    bad["email"] = "leak@example.com"
    records.append(bad)

    payload = robust_mrp_poststratify(records, eps_total=2.0, delta=1e-5, seed=99)
    for forbidden_raw in ("naive", "cell_counts", "effective_n", "n_valid", "n_rejected"):
        assert forbidden_raw not in payload, f"Strict DP payload must NOT expose raw key {forbidden_raw!r}"

    assert set(payload["mrp"].keys()) == set(METRIC_KEYS)
    assert all(0.0 <= v <= 1.0 for v in payload["mrp"].values())
    assert all(0.65 - 1e-9 <= v <= 1.35 + 1e-9 for v in payload["multipliers"].values())

    cert = payload["dp_certificate"]
    assert cert["strict_dp"] is True
    assert cert["eps_spent"] <= 2.0 + 1e-3
    assert cert["n_metrics_composed"] == 5
    assert cert["no_raw_outputs_exposed"] is True

    brain = CalibratedArchetypeBrain(payload)
    tbl = brain.table(Context(2, "rain"))
    assert tbl.shape == (64, 16) and tbl.dtype == np.float32 and np.all(np.isfinite(tbl))


def test_f8_strict_dp_calibrator_multiepoch_and_budget_guard():
    """Verify multi-epoch StrictDPCalibrator accounting, budget exhaustion guard, and loader wiring."""
    rng = np.random.default_rng(303)
    cal = StrictDPCalibrator(eps_total=2.0, delta=1e-5, n_epochs=3, use_alter_ego=True, seed=7)

    batch = []
    for i in range(320):
        band = int(i % 5)
        sx = int((i // 5) % 2)
        if i < 200:
            cohort = "treatment"
        elif i < 240:
            cohort = "control_lo"
        elif i < 280:
            cohort = "control_hi"
        else:
            cohort = "alter_ego"
        batch.append(_make_play_record(
            band, sx, rain=0.68, heat=0.50, cohort=cohort,
            real_rain=0.64 if cohort == "alter_ego" else None,
        ))

    for ep in range(1, 4):
        out = cal.calibrate(batch, theta_t=0.60, theta_lo=0.30, theta_hi=0.80)
        assert out["dp_certificate"]["epochs_used"] == ep
        assert out["dp_certificate"]["eps_spent"] <= 2.0 + 1e-3
        assert cal.remaining_epochs == 3 - ep

    # 4th epoch MUST raise RuntimeError
    exhausted_raised = False
    try:
        cal.calibrate(batch)
    except RuntimeError:
        exhausted_raised = True
    assert exhausted_raised, "Expected RuntimeError after exhausting StrictDPCalibrator n_epochs"

    brain = cal.to_brain()
    assert isinstance(brain, CalibratedArchetypeBrain)

    # Verify load_play_calibration supports both legacy default and opt-in strict_dp=True
    with tempfile.TemporaryDirectory() as td:
        fp = pathlib.Path(td) / "play.jsonl"
        fp.write_text("\n".join(json.dumps(r) for r in batch[:120]), encoding="utf8")
        b_legacy = load_play_calibration(fp)
        b_dp = load_play_calibration(fp, strict_dp=True, eps_total=2.0, seed=7)
        assert "naive" in b_legacy.mrp_result
        assert "dp_certificate" in b_dp.mrp_result and b_dp.mrp_result["dp_certificate"]["strict_dp"] is True
        assert "naive" not in b_dp.mrp_result


def test_f8_play_calibration_sybil_defense_end_to_end():
    """Verify end-to-end koop.playdata.v1 Sybil defense flags sparse-stratum surges."""
    rng = np.random.default_rng(404)
    base_p = np.array([0.16, 0.16, 0.15, 0.15, 0.12, 0.10, 0.08, 0.04, 0.02, 0.02])
    records = []
    # 1200 legitimate users with true rain_shelter_rate ~ 0.65 and consistent Big5
    for _ in range(1200):
        c = int(rng.choice(10, p=base_p))
        band, sx = STRATA_ORDER[c]
        r_val = float(np.clip(0.65 + rng.normal(0.0, 0.05), 0.0, 1.0))
        records.append(_make_play_record(
            band, sx, rain=r_val, heat=float(np.clip(r_val - 0.14, 0.0, 1.0)),
            big5_mu=[0.50, 0.65, 0.50, 0.60, 0.65], hours=2.0, explore_rate=4.5, explore_cells=9.0,
        ))
    # 300 stealth Sybil bots targeting sparse 60+ strata (4, 0) and (4, 1) with contradictory signals
    for _ in range(300):
        sx = int(rng.integers(0, 2))
        records.append(_make_play_record(
            4, sx, rain=0.05, heat=0.95,
            big5_mu=[0.95, 0.95, 0.95, 0.95, 0.95], hours=2.0, explore_rate=28.0, explore_cells=1.0,
        ))

    naive_rain = float(np.mean([r["behavior"]["rainShelterRate"] for r in records]))
    payload = robust_mrp_poststratify(
        records, eps_total=2.0, delta=1e-5, use_coherence=True,
        use_performative_debias=False, base_part_share=base_p, seed=17,
    )
    assert payload["surged_strata"]["rain_shelter_rate"] >= 1
    assert abs(payload["mrp"]["rain_shelter_rate"] - 0.65) < abs(naive_rain - 0.65)


def test_f8_nationsim_engine_closed_loop_rollout():
    """Lightweight live NationSim Engine closed-loop rollout with strict-DP calibrated Brain."""
    rng = np.random.default_rng(2026)
    # High rain-sheltering player logs (0.88 vs PRIOR 0.62) -> weather_sens multiplier > 1.05
    records = []
    for _ in range(800):
        c = int(rng.choice(10))
        band, sx = STRATA_ORDER[c]
        records.append(_make_play_record(
            band, sx,
            rain=float(np.clip(0.88 + rng.normal(0.0, 0.03), 0.0, 1.0)),
            heat=0.55, social_rate=1.65, explore_rate=4.6, shop_rate=1.45,
        ))

    payload = robust_mrp_poststratify(records, eps_total=3.0, delta=1e-5, use_performative_debias=False, seed=2026)
    ws_mult = payload["multipliers"]["weather_sens"]
    assert 1.05 < ws_mult <= 1.35 + 1e-9, f"Expected weather_sens multiplier in (1.05, 1.35], got {ws_mult}"

    base_brain = ArchetypeBrain()
    cal_brain = CalibratedArchetypeBrain(payload, base_brain=base_brain)
    rain_ctx = Context(2, "rain")
    t_base = base_brain.table(rain_ctx)
    t_cal = cal_brain.table(rain_ctx)
    assert float(np.mean(t_cal[:, C["weather_sens"]])) > float(np.mean(t_base[:, C["weather_sens"]]))

    # Run two fast 400-agent 6-hour rainy-day NationSim Engine rollouts
    R = regions.synthetic(3, 3)
    pop_base = population.build(R, 400, seed=2026)
    pop_cal = population.build(R, 400, seed=2026)

    sched0 = DaySchedule(["all"])
    sched0.set_day(0, weather="rain")
    sched1 = DaySchedule(["all"])
    sched1.set_day(0, weather="rain")

    e_base = Engine(pop_base, Backend("numpy"), brain=base_brain, clock=WorldClock(), t_start=11.0 * 3600.0, schedule=sched0)
    e_cal = Engine(pop_cal, Backend("numpy"), brain=cal_brain, clock=WorldClock(), t_start=11.0 * 3600.0, schedule=sched1)
    e_base.step(6.0 * 3600.0)
    e_cal.step(6.0 * 3600.0)

    assert e_cal.stats["events"] > 0 and e_base.stats["events"] > 0
    for k in ("fx", "fz", "tx", "tz"):
        assert np.all(np.isfinite(e_cal.s[k]))
    home_base = float(np.mean(e_base.s["act"] == plans.HOME))
    home_cal = float(np.mean(e_cal.s["act"] == plans.HOME))
    assert home_cal >= home_base, f"Expected rain-calibrated home rate ({home_cal:.3f}) >= base ({home_base:.3f})"


# ==============================================================================
# Test 24: Feature F16 (Global Zero U+00B7 Middle-Dot Hygiene)
# ==============================================================================

def test_f16_zero_middle_dot_hygiene():
    """Assert strictly zero occurrences of Unicode U+00B7 across all M1 files."""
    here = pathlib.Path(__file__).resolve()
    nationsim_dir = here.parent.parent
    targets = [
        nationsim_dir / "sim2real2sim_robust.py",
        nationsim_dir / "play_calibration.py",
        here,
    ]
    hits = [str(p) for p in targets if "\u00b7" in p.read_text(encoding="utf8")]
    assert not hits, f"Forbidden U+00B7 found in: {hits}"


# ==============================================================================
# Tests 25-30: Iteration 2 Adversarial Regression Suite (All 6 Fixed Defects)
# ==============================================================================

def test_reg1_play_calibration_malformed_and_nan_safety():
    """Verify validate_play_summary, extractors, and StrictDPCalibrator resist NaN/Inf/malformed JSON."""
    def _base_rec(cohort="treatment", rain=0.7, real_rain=0.65):
        r = {
            "schema": SCHEMA_ID,
            "privacy": {"pii": False, "spatialBinMeters": 500},
            "stratum": {"band": 0, "sx": 0},
            "cohort": cohort,
            "behavior": {
                "rainShelterRate": rain, "heatShelterRate": 0.5,
                "socialRate": 2.0, "exploreRate": 5.0, "shopRate": 2.0,
            },
        }
        if cohort == "alter_ego":
            r["realBehavior"] = {
                "rainShelterRate": real_rain, "heatShelterRate": 0.5,
                "socialRate": 1.8, "exploreRate": 4.0, "shopRate": 1.5,
            }
        return r

    # Malformed records MUST return (False, errors) and NEVER raise
    bad_cases = [
        {"schema": SCHEMA_ID, "privacy": "bad", "stratum": {"band": 0, "sx": 0}, "behavior": {}},
        {"schema": SCHEMA_ID, "privacy": {"pii": False, "spatialBinMeters": "bad"}, "stratum": {"band": 0, "sx": 0}, "behavior": {}},
        {"schema": SCHEMA_ID, "privacy": {"pii": False, "spatialBinMeters": True}, "stratum": {"band": 0, "sx": 0}, "behavior": {}},
        {"schema": SCHEMA_ID, "privacy": {"pii": False, "spatialBinMeters": float("nan")}, "stratum": {"band": 0, "sx": 0}, "behavior": {}},
        {"schema": SCHEMA_ID, "privacy": {"pii": False, "spatialBinMeters": 500}, "stratum": "bad", "behavior": {}},
        {"schema": SCHEMA_ID, "privacy": {"pii": False, "spatialBinMeters": 500}, "stratum": {"band": True, "sx": 0}, "behavior": {}},
        {"schema": SCHEMA_ID, "privacy": {"pii": False, "spatialBinMeters": 500}, "stratum": {"band": 0, "sx": False}, "behavior": {}},
        {"schema": SCHEMA_ID, "privacy": {"pii": False, "spatialBinMeters": 500}, "stratum": {"band": 0, "sx": 0}, "behavior": "bad"},
        _base_rec(rain="bad_float"),
        _base_rec(rain=True),
        _base_rec(rain=float("nan")),
        _base_rec(rain=float("inf")),
        _base_rec("alter_ego", real_rain=float("nan")),
        _base_rec("alter_ego", real_rain="bad_float"),
        {**_base_rec(), "realBehavior": "not_a_dict"},
        {**_base_rec(), "alterEgoCorrections": ["bad"]},
        {**_base_rec(), "alterEgoCorrections": {"rain": float("nan")}},
        {**_base_rec(), "alterEgoCorrections": {"rain": True}},
        {**_base_rec(), "behavior": {"rainShelterRate": 0.5, "socialRate": "bad_float"}},
        {**_base_rec(), "behavior": {"rainShelterRate": 0.5, "socialRate": float("nan")}},
        {**_base_rec(), "behavior": {"rainShelterRate": 0.5, "hours": float("inf")}},
    ]
    for rec in bad_cases:
        ok, errs = validate_play_summary(rec)
        assert not ok and len(errs) >= 1, f"Expected rejection for {rec!r}"

    # Extractors must return None (never NaN or silent 0.0) on non-finite/bool/string fields
    ext_bad = _extract_metrics({
        "behavior": {
            "rainShelterRate": float("nan"), "heatShelterRate": True,
            "socialRate": float("nan"), "exploreRate": float("inf"), "shopRate": "bad",
        },
        "alterEgoCorrections": ["bad"],
    })
    assert all(v is None for v in ext_bad.values()), f"Expected all None, got {ext_bad}"
    ext_beh = _extract_behavior_dict({"rainShelterRate": float("nan"), "socialRate": float("nan")})
    assert ext_beh["rain_shelter_rate"] is None and ext_beh["social_rate_norm"] is None

    # Reproducer 1A: 1 NaN realBehavior among 100 valid AE records must NEVER poison DP output
    recs = (
        [_base_rec("treatment") for _ in range(100)]
        + [_base_rec("alter_ego") for _ in range(100)]
        + [_base_rec("alter_ego", real_rain=float("nan"))]
        + bad_cases
    )
    out = robust_mrp_poststratify(recs, eps_total=2.0, use_alter_ego=True, seed=42)
    assert all(math.isfinite(v) for v in out["mrp"].values())
    assert all(math.isfinite(v) for v in out["multipliers"].values())
    assert all(math.isfinite(d["delta_eco"]) and math.isfinite(d["eta_hat"]) for d in out["performative"].values())

    # Broken iterable must NOT burn an epoch in StrictDPCalibrator
    cal = StrictDPCalibrator(eps_total=2.0, n_epochs=1, seed=1)
    def _boom():
        yield _base_rec()
        raise ValueError("stream failure")
    raised = False
    try:
        cal.calibrate(_boom())
    except ValueError:
        raised = True
    assert raised and cal.epochs_used == 0 and cal.remaining_epochs == 1


def test_reg2_user_local_nan_and_inf_minus_inf_safety():
    """Verify single-record NaN and inf-inf never cause NaN outputs, LinAlgError, or warnings."""
    rng = np.random.default_rng(2026)
    w = np.full(10, 0.1)
    sig = RenyiDPAccountant.calibrate_sigma(2.0, 1, 1e-5)
    s = rng.integers(0, 10, size=200)
    y = np.clip(rng.normal(0.5, 0.1, size=200), 0.0, 1.0)
    y[0] = np.nan
    y[1] = np.inf
    y[2] = -np.inf

    # 1. estimate_delta_eco_dp inf - inf -> finite in DP and non-DP, unstrat and strat
    inf_arr = np.full(30, np.inf)
    for sig_ae in (0.0, sig):
        v_un = PerformativeDebiasedLoop.estimate_delta_eco_dp(inf_arr, inf_arr, sigma_ae=sig_ae, rng=np.random.default_rng(1))
        v_st = PerformativeDebiasedLoop.estimate_delta_eco_dp(
            inf_arr, inf_arr, sigma_ae=sig_ae, rng=np.random.default_rng(2),
            strata_ae=np.arange(30) % 10, weights=w,
        )
        assert math.isfinite(v_un) and math.isfinite(v_st)

    # 2. AdaptiveHierarchicalMRP (fixed, hierarchical, auto_depth)
    h = _make_hierarchy(np.random.default_rng(7), n_samples=200)
    y_h = np.asarray(h["y"], dtype=np.float64).copy()
    y_h[0] = np.nan
    for sig_use in (0.0, sig):
        ef = AdaptiveHierarchicalMRP.estimate_fixed_level(y, s, w, 0.5, sigma_dp=sig_use, rng=np.random.default_rng(3))
        eh = AdaptiveHierarchicalMRP.estimate_hierarchical(
            y_h, h["s1"], h["s2"], h["s3"], h["w3"], h["p32"], h["p21"],
            len(h["w1"]), len(h["w2"]), 0.5, sigma_dp=sig_use, rng=np.random.default_rng(4),
        )
        ea, _ = AdaptiveHierarchicalMRP.estimate_auto_depth(
            y_h, h["s1"], h["w1"], h["s2"], h["w2"], h["s3"], h["w3"], h["p32"], h["p21"],
            0.5, eps_public=2.0, n_plan=200, sigma_dp=sig_use, rng=np.random.default_rng(5),
        )
        assert all(math.isfinite(v) and 0.0 <= v <= 1.0 for v in (ef, eh, ea))

    # 3. CoVerifiedBTRMRP with NaN y, NaN/Inf coherence, negative gamma, unnormalized weights
    coh = np.full(200, 0.85)
    coh[0] = np.nan
    coh[1] = np.inf
    cfg_neg = CVDefenseConfig(coherence_gamma=-3.0)
    w_unnorm = np.full(10, 5.0)
    for sig_use in (0.0, sig):
        res_cv = CoVerifiedBTRMRP.estimate(
            y, s, w_unnorm, 0.5, coherence=coh, sigma_dp=sig_use, rng=np.random.default_rng(6), cfg=cfg_neg,
        )
        assert math.isfinite(float(res_cv["estimate"])) and 0.0 <= float(res_cv["estimate"]) <= 1.0

    # 4. PerformativeDebiasedLoop.identify_conformity_and_debias (unstrat, strat, phi_treat_cells)
    y_hi = np.clip(rng.normal(0.65, 0.08, size=200), 0.0, 1.0)
    y_hi[0] = np.nan
    pt_cells = np.full(10, 0.55)
    pt_cells[0] = np.nan
    for sig_use in (0.0, sig):
        p1, e1 = PerformativeDebiasedLoop.identify_conformity_and_debias(
            0.55, 0.45, y, y_hi, 0.2, 0.8, sigma_dp_ctrl=sig_use, rng=np.random.default_rng(7),
        )
        p2, e2 = PerformativeDebiasedLoop.identify_conformity_and_debias(
            0.55, 0.45, y, y_hi, 0.2, 0.8, sigma_dp_ctrl=sig_use, rng=np.random.default_rng(8),
            strata_lo=s, strata_hi=s, weights=w, phi_treat_cells=pt_cells,
        )
        assert all(math.isfinite(v) for v in (p1, e1, p2, e2))

    # 5. All 4 SOTA baselines (with zero RuntimeWarning on coordinate_median_mrp!)
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always", RuntimeWarning)
        for sig_use in (0.0, sig):
            cm = coordinate_median_mrp(y, s, w, 0.5, sigma_dp=sig_use, rng=np.random.default_rng(9))
            gm = geometric_median_mrp(y, s, w, 0.5, sigma_dp=sig_use, rng=np.random.default_rng(10))
            it = iterative_filtering_mrp(y, s, w, 0.5, sigma_dp=sig_use, rng=np.random.default_rng(11))
            hb = dp_huber_mrp(y, s, w, 0.5, sigma_dp=sig_use, rng=np.random.default_rng(12))
            assert all(math.isfinite(float(v)) for v in (cm, gm, it, hb))
        # Also verify compute_grounded_coherence produces zero RuntimeWarnings on 1e308 / inf / NaN scale
        obs_ext = np.array([[1e308, np.inf, np.nan], [-1e308, 0.5, 0.2]])
        exp_ext = np.array([[-1e308, np.inf, 0.0], [1e308, 0.5, 0.2]])
        coh_ext = compute_grounded_coherence(obs_ext, exp_ext, np.array([1e-6, 1.0, 0.5]), scale=float("nan"))
        assert np.all(np.isfinite(coh_ext)) and np.all((coh_ext >= 0.0) & (coh_ext <= 1.0))
    rt_warns = [w_i for w_i in caught if issubclass(w_i.category, RuntimeWarning)]
    assert not rt_warns, f"Unexpected RuntimeWarnings: {[str(w_i.message) for w_i in rt_warns]}"

    # 6. MultivariateCovarianceMRP & FactorDPMRP with single NaN (no LinAlgError)
    Y4 = np.clip(rng.normal(0.5, 0.1, size=(200, 4)), 0.0, 1.0)
    Y4[0, 0] = np.nan
    for sig_use in (0.0, sig):
        mu_m, cov_m = MultivariateCovarianceMRP.fit_multivariate_mrp(
            Y4, s, w, np.full(4, 0.5), np.eye(4) * 0.03, sigma_dp=sig_use, rng=np.random.default_rng(13),
        )
        res_f = FactorDPMRP.fit(
            Y4, s, w, np.full(4, 0.5), np.eye(4) * 0.03, rank=2, sigma_dp=sig_use, rng=np.random.default_rng(14),
        )
        assert np.all(np.isfinite(mu_m)) and np.all(np.isfinite(cov_m)) and np.all(np.linalg.eigvalsh(cov_m) > 0.0)
        assert np.all(np.isfinite(res_f["mu"])) and np.all(np.isfinite(res_f["cov"])) and np.all(np.linalg.eigvalsh(res_f["cov"]) > 0.0)

    # 7. SVT compute_bounded_drift & check_query with NaN/Inf
    ctrl = SVTCadenceController(eps_total=2.0, rng=np.random.default_rng(15))
    q_nan = ctrl.compute_bounded_drift(np.array([np.nan, 0.5, 0.9]), float("nan"))
    assert math.isfinite(q_nan) and q_nan >= 0.0
    trig_nan, _ = ctrl.check_query(float("nan"))
    assert isinstance(trig_nan, bool)


def test_reg3_noisy_hist_median_unbiased_bin_edges():
    """Verify DP coordinate_median_mrp bin-edge interpolation removes -0.5/n_bins bias."""
    w = np.full(10, 0.1)
    sig = RenyiDPAccountant.calibrate_sigma(2.0, 1, 1e-5)
    for n_bins in (10, 20):
        errs = []
        for seed in range(40):
            r = np.random.default_rng(15000 + seed)
            s = r.integers(0, 10, size=4000)
            y = np.clip(0.50 + r.normal(0.0, 0.08, size=4000), 0.0, 1.0)
            est = float(coordinate_median_mrp(
                y, s, w, 0.50, sigma_dp=sig, rng=np.random.default_rng(16000 + seed), n_bins=n_bins,
            ))
            errs.append(est - 0.50)
        mean_bias = float(np.mean(errs))
        assert abs(mean_bias) < 0.005, f"Expected |bias| < 0.005 at n_bins={n_bins}, got {mean_bias:.5f}"


def test_reg4_performative_zero_and_negative_gap_fallback():
    """Verify zero/inverted gap falls back cleanly to eta_prior across all 4 modes."""
    rng = np.random.default_rng(777)
    y_lo = np.clip(0.45 + rng.normal(0.0, 0.05, 500), 0.0, 1.0)
    y_hi = np.clip(0.455 + rng.normal(0.0, 0.05, 500), 0.0, 1.0)
    s_lo = rng.integers(0, 5, size=500)
    s_hi = rng.integers(0, 5, size=500)
    w = np.full(5, 0.2)
    sig = RenyiDPAccountant.calibrate_sigma(2.0, 1, 1e-5)
    eta_prior = 0.15
    expected_phi = (0.50 - eta_prior * 0.60) / (1.0 - eta_prior)

    for t_lo, t_hi in ((0.5, 0.5), (0.7, 0.3)):
        for sig_use in (0.0, sig):
            # Unstratified
            p_u, e_u = PerformativeDebiasedLoop.identify_conformity_and_debias(
                0.50, 0.60, y_lo, y_hi, theta_lo=t_lo, theta_hi=t_hi,
                eta_prior=eta_prior, sigma_dp_ctrl=sig_use, rng=np.random.default_rng(1),
            )
            # Stratified
            p_s, e_s = PerformativeDebiasedLoop.identify_conformity_and_debias(
                0.50, 0.60, y_lo, y_hi, theta_lo=t_lo, theta_hi=t_hi,
                eta_prior=eta_prior, sigma_dp_ctrl=sig_use, rng=np.random.default_rng(2),
                strata_lo=s_lo, strata_hi=s_hi, weights=w,
            )
            assert abs(e_u - eta_prior) < 1e-12 and abs(p_u - expected_phi) < 1e-12
            assert abs(e_s - eta_prior) < 1e-12 and abs(p_s - expected_phi) < 1e-12


def test_reg5_rdp_calibrate_sigma_small_sensitivity_roundtrip():
    """Verify RDP calibrate_sigma handles small sensitivity (<1e-4) and zero sensitivity accurately."""
    assert RenyiDPAccountant.calibrate_sigma(2.0, 1, 1e-5, sensitivity=0.0, method="rdp") == 0.0
    assert RenyiDPAccountant.calibrate_sigma(2.0, 1, 1e-5, sensitivity=0.0, method="analytic_gaussian") == 0.0

    for sens in (1e-4, 1e-5, 1e-8):
        sig = RenyiDPAccountant.calibrate_sigma(10.0, 1, 1e-5, sensitivity=sens, method="rdp")
        eps_back, _ = RenyiDPAccountant.eps_from_sigma(sig, 1, 1e-5, sensitivity=sens, method="rdp")
        rel_err = abs(eps_back - 10.0) / 10.0
        assert eps_back <= 10.0 + 1e-9
        assert rel_err < 1e-9, f"RDP small-sens roundtrip failed at sens={sens}: eps_back={eps_back}, rel_err={rel_err}"


def test_reg6_multivariate_and_factor_1d_input_d1():
    """Verify d=1 1D Y inputs work cleanly for MultivariateCovarianceMRP and FactorDPMRP."""
    Y = np.linspace(0.2, 0.8, 50)
    s = np.arange(50) % 10
    w = np.full(10, 0.1)
    prior_mu = np.array([0.5])
    prior_cov = np.array([[0.03]])
    sig = RenyiDPAccountant.calibrate_sigma(2.0, 1, 1e-5)

    for sig_use in (0.0, sig):
        mu_m, cov_m = MultivariateCovarianceMRP.fit_multivariate_mrp(
            Y, s, w, prior_mu, prior_cov, sigma_dp=sig_use, rng=np.random.default_rng(1),
        )
        res_f = FactorDPMRP.fit(
            Y, s, w, prior_mu, prior_cov, rank=1, sigma_dp=sig_use, rng=np.random.default_rng(2),
        )
        assert mu_m.shape == (1,) and cov_m.shape == (1, 1)
        assert np.all(np.isfinite(mu_m)) and np.all(np.isfinite(cov_m)) and float(cov_m[0, 0]) > 0.0
        assert res_f["mu"].shape == (1,) and res_f["cov"].shape == (1, 1)
        assert np.all(np.isfinite(res_f["mu"])) and np.all(np.isfinite(res_f["cov"])) and float(res_f["cov"][0, 0]) > 0.0


# ==============================================================================
# Tests 31-36: Tier-5 Adversarial Hardening & Zero-Coverage Path Suite
# ==============================================================================

def _assert_raises_value_error(fn, *args, **kwargs):
    raised = False
    try:
        fn(*args, **kwargs)
    except ValueError:
        raised = True
    assert raised, f"Expected ValueError from {fn.__name__}(*{args!r}, **{kwargs!r})"


def test_tier5_bug1_nan_invalid_rejection_no_hang():
    """BUG-1 & NIT-5: NaN/invalid inputs reject immediately with ValueError (zero hang / fail-open)."""
    nan = float("nan")
    inf = float("inf")

    # RenyiDPAccountant.mu_from_sigma
    _assert_raises_value_error(RenyiDPAccountant.mu_from_sigma, nan, 1, 1.0)
    _assert_raises_value_error(RenyiDPAccountant.mu_from_sigma, inf, 1, 1.0)
    _assert_raises_value_error(RenyiDPAccountant.mu_from_sigma, 1.0, 1, nan)
    _assert_raises_value_error(RenyiDPAccountant.mu_from_sigma, 1.0, 1, -0.5)

    # RenyiDPAccountant.delta_from_eps_mu
    _assert_raises_value_error(RenyiDPAccountant.delta_from_eps_mu, nan, 1.0)
    _assert_raises_value_error(RenyiDPAccountant.delta_from_eps_mu, inf, 1.0)
    _assert_raises_value_error(RenyiDPAccountant.delta_from_eps_mu, 1.0, nan)
    assert RenyiDPAccountant.delta_from_eps_mu(1.0, inf) == 1.0

    # RenyiDPAccountant.eps_from_sigma across all 3 methods (analytic_gaussian previously hung!)
    for meth in ("rdp", "analytic_gaussian", "gdp"):
        _assert_raises_value_error(RenyiDPAccountant.eps_from_sigma, nan, 1, 1e-5, 1.0, meth)
        _assert_raises_value_error(RenyiDPAccountant.eps_from_sigma, inf, 1, 1e-5, 1.0, meth)
        _assert_raises_value_error(RenyiDPAccountant.eps_from_sigma, 2.0, 1, 1e-5, nan, meth)
        _assert_raises_value_error(RenyiDPAccountant.eps_from_sigma, 2.0, 1, 1e-5, -1.0, meth)

    # RenyiDPAccountant.calibrate_sigma (previously fail-open sigma=1e-6 / 1e-12 on NaN!)
    for meth in ("rdp", "analytic_gaussian", "gdp"):
        _assert_raises_value_error(RenyiDPAccountant.calibrate_sigma, nan, 1, 1e-5, 1.0, meth)
        _assert_raises_value_error(RenyiDPAccountant.calibrate_sigma, -inf, 1, 1e-5, 1.0, meth)
        _assert_raises_value_error(RenyiDPAccountant.calibrate_sigma, 1.0, 1, 1e-5, nan, meth)
        _assert_raises_value_error(RenyiDPAccountant.calibrate_sigma, 1.0, 1, 1e-5, inf, meth)
        _assert_raises_value_error(RenyiDPAccountant.calibrate_sigma, 1.0, 1, 1e-5, -1.0, meth)
        assert RenyiDPAccountant.calibrate_sigma(inf, 1, 1e-5, 1.0, meth) == 0.0
        assert RenyiDPAccountant.calibrate_sigma(1e6, 1, 1e-5, 1.0, meth) == 0.0

    # RenyiDPAccountant.optimal_cadence_theory
    _assert_raises_value_error(RenyiDPAccountant.optimal_cadence_theory, nan, 1000.0, 1.0, 10.0)
    _assert_raises_value_error(RenyiDPAccountant.optimal_cadence_theory, 0.1, inf, 1.0, 10.0)
    _assert_raises_value_error(RenyiDPAccountant.optimal_cadence_theory, 0.1, 1000.0, nan, 10.0)
    _assert_raises_value_error(RenyiDPAccountant.optimal_cadence_theory, 0.1, 1000.0, 1.0, nan)

    # SVTCadenceController.__init__ (BUG-1 & NIT-5)
    _assert_raises_value_error(SVTCadenceController, eps_total=nan, c_max=2)
    _assert_raises_value_error(SVTCadenceController, eps_total=-1.0, c_max=2)
    _assert_raises_value_error(SVTCadenceController, eps_total=1.0, threshold=nan)
    _assert_raises_value_error(SVTCadenceController, eps_total=1.0, delta_q=nan)
    _assert_raises_value_error(SVTCadenceController, eps_total=1.0, n_ref=nan)
    _assert_raises_value_error(SVTCadenceController, eps_total=1.0, clip_residual=nan)
    _assert_raises_value_error(SVTCadenceController, eps_total=1.0, contribution_model="k_bounded", k_max=0)
    _assert_raises_value_error(SVTCadenceController, eps_total=1.0, k_max=-2)


def test_tier5_bug2_adaptive_mrp_weight_normalization_and_nit1():
    """BUG-2 & NIT-1: Weight normalization parity in AdaptiveHierarchicalMRP and n_plan validation."""
    rng = np.random.default_rng(501)
    y = np.clip(rng.normal(0.55, 0.08, size=120), 0.0, 1.0)
    s = np.arange(120) % 4
    w_norm = np.array([0.1, 0.2, 0.3, 0.4])
    w_raw = w_norm * 1000.0

    for sig in (0.0, 1.0):
        e_norm = AdaptiveHierarchicalMRP.estimate_fixed_level(
            y, s, w_norm, 0.5, sigma_dp=sig, rng=np.random.default_rng(11),
        )
        e_raw = AdaptiveHierarchicalMRP.estimate_fixed_level(
            y, s, w_raw, 0.5, sigma_dp=sig, rng=np.random.default_rng(11),
        )
        assert 0.0 <= e_raw <= 1.0
        assert abs(e_norm - e_raw) < 1e-12

    h = _make_hierarchy(np.random.default_rng(502), n_samples=200)
    for sig in (0.0, 1.5):
        h_norm = AdaptiveHierarchicalMRP.estimate_hierarchical(
            h["y"], h["s1"], h["s2"], h["s3"], h["w3"], h["p32"], h["p21"],
            len(h["w1"]), len(h["w2"]), 0.5, sigma_dp=sig, rng=np.random.default_rng(12),
        )
        h_raw = AdaptiveHierarchicalMRP.estimate_hierarchical(
            h["y"], h["s1"], h["s2"], h["s3"], h["w3"] * 1000.0, h["p32"], h["p21"],
            len(h["w1"]), len(h["w2"]), 0.5, sigma_dp=sig, rng=np.random.default_rng(12),
        )
        assert 0.0 <= h_raw <= 1.0
        assert abs(h_norm - h_raw) < 1e-12

    # Invalid weights rejected across estimators
    for bad_w in (np.array([]), np.zeros(4), np.array([-0.1, 0.5, 0.3, 0.3]), np.array([0.25, np.nan, 0.25, 0.5])):
        _assert_raises_value_error(AdaptiveHierarchicalMRP.estimate_fixed_level, y, s, bad_w, 0.5)
        _assert_raises_value_error(CoVerifiedBTRMRP.estimate, y, s, bad_w, 0.5)
        _assert_raises_value_error(coordinate_median_mrp, y, s, bad_w, 0.5)

    # NIT-1: estimate_auto_depth rejects NaN / inf / negative n_plan, accepts n_plan=0.0
    for bad_np in (float("nan"), float("inf"), -10.0):
        _assert_raises_value_error(
            AdaptiveHierarchicalMRP.estimate_auto_depth,
            h["y"], h["s1"], h["w1"], h["s2"], h["w2"], h["s3"], h["w3"], h["p32"], h["p21"],
            0.5, eps_public=2.0, n_plan=bad_np, sigma_dp=1.0, rng=np.random.default_rng(13),
        )
    est0, lvl0 = AdaptiveHierarchicalMRP.estimate_auto_depth(
        h["y"], h["s1"], h["w1"], h["s2"], h["w2"], h["s3"], h["w3"], h["p32"], h["p21"],
        0.5, eps_public=2.0, n_plan=0.0, sigma_dp=1.0, rng=np.random.default_rng(14),
    )
    assert math.isfinite(est0) and lvl0 == "L1"


def test_tier5_bug3_deep_list_pii_and_nit2_calibrator_validation():
    """BUG-3 & NIT-2: PII at list index >= 50 caught; nesting depth guarded; invalid calibrator args rejected."""
    rec_deep_pii = {
        "schema": SCHEMA_ID,
        "privacy": {"pii": False, "spatialBinMeters": 500},
        "stratum": {"band": 2, "sx": 1},
        "behavior": {"rainShelterRate": 0.6},
        "extra": [0] * 55 + [{"email": "hidden@leak.com"}],
    }
    ok, errs = validate_play_summary(rec_deep_pii)
    assert ok is False and any("email" in e for e in errs), f"Expected deep-list PII rejection, got {(ok, errs)}"

    # Nesting depth guard (>32 levels) returns (False, errs) cleanly without RecursionError
    nested: dict = {"leaf": 1}
    for _ in range(40):
        nested = {"wrap": nested}
    rec_nested = {
        "schema": SCHEMA_ID,
        "privacy": {"pii": False, "spatialBinMeters": 500},
        "stratum": {"band": 1, "sx": 0},
        "behavior": {"rainShelterRate": 0.5},
        "deep": nested,
    }
    ok_n, errs_n = validate_play_summary(rec_nested)
    assert ok_n is False and any("nesting depth" in e for e in errs_n)

    # NIT-2: negative / non-finite strata_weights, trust_region, base_part_share rejected
    bad_sw = dict(KOSIS_STRATA_WEIGHTS)
    bad_sw[(0, 0)] = -0.1
    _assert_raises_value_error(StrictDPCalibrator, eps_total=2.0, strata_weights=bad_sw)
    bad_sw_nan = dict(KOSIS_STRATA_WEIGHTS)
    bad_sw_nan[(0, 0)] = float("nan")
    _assert_raises_value_error(StrictDPCalibrator, eps_total=2.0, strata_weights=bad_sw_nan)
    _assert_raises_value_error(StrictDPCalibrator, eps_total=2.0, trust_region=-0.2)
    _assert_raises_value_error(StrictDPCalibrator, eps_total=2.0, trust_region=float("nan"))
    bad_bp = np.full(10, 0.1)
    bad_bp[0] = -0.05
    _assert_raises_value_error(StrictDPCalibrator, eps_total=2.0, base_part_share=bad_bp)


def test_tier5_bug4_non_spd_prior_cov_projected_empty_nondp():
    """BUG-4: Non-SPD prior_cov is projected to min_eig >= 1e-6 even on empty non-DP input."""
    w4 = np.full(4, 0.25)
    prior_mu = np.full(4, 0.5)
    empty_Y = np.empty((0, 4), dtype=np.float64)
    empty_s = np.empty(0, dtype=np.int64)

    bad_priors = [
        np.zeros((4, 4)),
        -0.05 * np.eye(4),
        np.diag([0.05, 0.02, -0.02, 0.01]),
        np.ones((4, 4)) * 0.02,
        np.array([[0.01, 0.2, 0.0, 0.0], [0.0, 0.01, 0.0, 0.0], [0.0, 0.0, 0.02, 0.0], [0.0, 0.0, 0.0, 0.02]]),
    ]
    for bad in bad_priors:
        _, c1 = MultivariateCovarianceMRP.fit_multivariate_mrp(empty_Y, empty_s, w4, prior_mu, bad, sigma_dp=0.0)
        c2 = FactorDPMRP.fit(empty_Y, empty_s, w4, prior_mu, bad, rank=2, sigma_dp=0.0)["cov"]
        assert np.allclose(c1, c1.T, atol=1e-12) and float(np.linalg.eigvalsh(c1).min()) >= 1e-6 - 1e-12
        assert np.allclose(c2, c2.T, atol=1e-12) and float(np.linalg.eigvalsh(c2).min()) >= 1e-6 - 1e-12

    # Non-finite prior_cov raises ValueError
    nan_cov = np.eye(4) * 0.02
    nan_cov[0, 1] = np.nan
    _assert_raises_value_error(MultivariateCovarianceMRP.fit_multivariate_mrp, empty_Y, empty_s, w4, prior_mu, nan_cov)
    _assert_raises_value_error(FactorDPMRP.fit, empty_Y, empty_s, w4, prior_mu, nan_cov)

    # Already-SPD prior_cov stays bit-for-bit identical
    spd = np.eye(4) * 0.03
    _, c_id = MultivariateCovarianceMRP.fit_multivariate_mrp(empty_Y, empty_s, w4, prior_mu, spd, sigma_dp=0.0)
    assert np.array_equal(c_id, spd)


def test_tier5_bug5_svt_delta_q_guard_and_zero_var_tau():
    """BUG-5: SVT sensitivity mismatch raises ValueError on step/drift; obs_var=0 & tau_sq=0 has zero NaN/warnings."""
    # (5a) Under-calibrated delta_q rejected in compute_bounded_drift & step(), direct check_query allowed
    ctrl = SVTCadenceController(
        eps_total=1.0, delta_q=1e-4, n_ref=400.0, clip_residual=0.5, rng=np.random.default_rng(1),
    )
    _assert_raises_value_error(ctrl.compute_bounded_drift, np.array([1.0]), 0.5)
    _assert_raises_value_error(ctrl.step, np.array([1.0]), 0.5)
    trig, st = ctrl.check_query(0.01)
    assert isinstance(trig, bool) and st["step"] == 1

    # (5b) obs_var=0.0 and tau_sq=0.0 yields finite output with zero RuntimeWarnings
    y = np.full(40, 0.5)
    s = np.arange(40) % 4
    w = np.full(4, 0.25)
    h = _make_hierarchy(np.random.default_rng(505), n_samples=200)
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always", RuntimeWarning)
        e_fix = AdaptiveHierarchicalMRP.estimate_fixed_level(
            y, s, w, 0.5, sigma_dp=0.0, obs_var=0.0, tau_sq=0.0, adaptive_eb=True,
        )
        e_hier = AdaptiveHierarchicalMRP.estimate_hierarchical(
            h["y"], h["s1"], h["s2"], h["s3"], h["w3"], h["p32"], h["p21"],
            len(h["w1"]), len(h["w2"]), 0.5, sigma_dp=0.0, obs_var=0.0, tau_sq_levels=(0.0, 0.0, 0.0),
        )
    assert math.isfinite(e_fix) and 0.0 <= e_fix <= 1.0
    assert math.isfinite(e_hier) and 0.0 <= e_hier <= 1.0
    rt_warns = [w_i for w_i in caught if issubclass(w_i.category, RuntimeWarning)]
    assert not rt_warns, f"Unexpected RuntimeWarnings: {[str(w_i.message) for w_i in rt_warns]}"


def test_tier5_gap1_zero_coverage_production_paths():
    """GAP-1: Exercise all 6 previously zero-coverage production paths end-to-end."""
    rng = np.random.default_rng(601)

    # Path 1: estimate_hierarchical(..., adaptive_eb=True, sigma_dp>0) on populated data
    h = _make_hierarchy(rng, n_samples=4000)
    sig_dp = RenyiDPAccountant.calibrate_sigma(2.0, n_epochs=1, delta=1e-5)
    eh_adapt = AdaptiveHierarchicalMRP.estimate_hierarchical(
        h["y"], h["s1"], h["s2"], h["s3"], h["w3"], h["p32"], h["p21"],
        len(h["w1"]), len(h["w2"]), 0.5, sigma_dp=sig_dp, rng=np.random.default_rng(602), adaptive_eb=True,
    )
    assert math.isfinite(eh_adapt) and abs(eh_adapt - float(h["true_kosis"])) < 0.15

    # Path 2: SVTCadenceController with parallel, k_bounded, and non-DP eps_total >= 1e6
    for cm in ("parallel", "k_bounded"):
        svt_c = SVTCadenceController(
            eps_total=2.0, threshold=0.01, c_max=3, contribution_model=cm, k_max=2,
            rng=np.random.default_rng(603),
        )
        for _ in range(5):
            _, st_c = svt_c.step(np.full(500, 0.95), 0.10)
            assert st_c["eps_spent"] <= 2.0 + 1e-6
        assert svt_c.privacy_summary()["contribution_model"] == cm
    svt_ndp = SVTCadenceController(eps_total=1e7, threshold=0.05, c_max=2, rng=np.random.default_rng(604))
    trig_ndp, st_ndp = svt_ndp.step(np.full(400, 0.8), 0.5)
    assert trig_ndp is True and st_ndp["eps_spent"] == 0.0 and svt_ndp.sigma_update == 0.0

    # Path 3: identify_conformity_and_debias (non-DP Sybil, DP sparse-arm global fallback, stratified 9v10)
    w5 = np.full(5, 0.2)
    s_lo = rng.integers(0, 5, size=200)
    s_hi = rng.integers(0, 5, size=200)
    y_lo = np.clip(0.35 + rng.normal(0.0, 0.05, size=200), 0.0, 1.0)
    y_hi = np.clip(0.55 + rng.normal(0.0, 0.05, size=200), 0.0, 1.0)
    p_ndp_syb, e_ndp_syb = PerformativeDebiasedLoop.identify_conformity_and_debias(
        0.50, 0.45, y_lo, y_hi, 0.20, 0.70, sigma_dp_ctrl=0.0,
        strata_lo=s_lo, strata_hi=s_hi, weights=w5, cv_cfg=CVDefenseConfig(),
    )
    assert math.isfinite(p_ndp_syb) and 0.0 <= e_ndp_syb <= 0.85

    # DP sparse-arm global fallback (pop_w <= 0.25 with high noise / tiny sample)
    p_sp, e_sp = PerformativeDebiasedLoop.identify_conformity_and_debias(
        0.50, 0.45, np.array([0.4, 0.5]), np.array([0.6, 0.7]), 0.20, 0.70,
        sigma_dp_ctrl=8.0, rng=np.random.default_rng(605),
        strata_lo=np.array([0, 1]), strata_hi=np.array([0, 1]), weights=w5,
    )
    assert math.isfinite(p_sp) and math.isfinite(e_sp)

    # Stratified n_lo=9 vs 10 DP continuity (randomized, no hard raw count cutoff)
    etas_9 = [
        PerformativeDebiasedLoop.identify_conformity_and_debias(
            0.55, 0.50, np.full(9, 0.35), np.full(20, 0.65), 0.20, 0.80,
            sigma_dp_ctrl=2.0, rng=np.random.default_rng(610 + k),
            strata_lo=np.arange(9) % 5, strata_hi=np.arange(20) % 5, weights=w5,
        )[1]
        for k in range(15)
    ]
    assert float(np.std(etas_9)) > 1e-6

    # Path 4: MultivariateCovarianceMRP.fit_factor_dp_mrp delegation & shrinkage="linear"
    Y4 = np.clip(rng.normal(0.5, 0.1, size=(400, 4)), 0.0, 1.0)
    s4 = rng.integers(0, 5, size=400)
    pmu4 = np.full(4, 0.5)
    pcov4 = np.eye(4) * 0.025
    fac_del = MultivariateCovarianceMRP.fit_factor_dp_mrp(
        Y4, s4, w5, pmu4, pcov4, rank=2, sigma_dp=sig_dp, rng=np.random.default_rng(630),
    )
    assert fac_del["cov"].shape == (4, 4) and float(np.linalg.eigvalsh(fac_del["cov"]).min()) > 0.0
    for sig_use in (0.0, sig_dp):
        mu_l, cov_l = MultivariateCovarianceMRP.fit_multivariate_mrp(
            Y4, s4, w5, pmu4, pcov4, sigma_dp=sig_use, rng=np.random.default_rng(631), shrinkage="linear",
        )
        assert np.all(np.isfinite(mu_l)) and float(np.linalg.eigvalsh(cov_l).min()) > 0.0

    # Path 5: play_calibration.py string alterEgoCorrections, certificate() at ep0/non-DP, non-uniform metric_weights, json/dir load
    ae_str_rec = {
        "alterEgoCorrections": {"rain": "shelter", "social": "talk", "spend": "generous"},
    }
    ext_r = _extract_real_metrics(ae_str_rec)
    assert ext_r["rain_shelter_rate"] == 0.85 and ext_r["social_rate_norm"] == 0.78 and ext_r["shop_rate_norm"] == 0.75

    cal_ep0 = StrictDPCalibrator(eps_total=2.0, n_epochs=2, metric_weights=(0.4, 0.15, 0.15, 0.15, 0.15), seed=5)
    cert0 = cal_ep0.certificate()
    assert cert0["epochs_used"] == 0 and cert0["eps_spent"] == 0.0 and isinstance(cert0["sigma_per_metric"], dict)

    cal_ndp = StrictDPCalibrator(eps_total=1e9, n_epochs=1, seed=5)
    cert_ndp = cal_ndp.certificate()
    assert cert_ndp["strict_dp"] is False and cert_ndp["eps_spent"] == 0.0

    with tempfile.TemporaryDirectory() as td:
        p_dir = pathlib.Path(td)
        rec_one = _make_play_record(1, 0, rain=0.72)
        f_dict = p_dir / "single.json"
        f_dict.write_text(json.dumps(rec_one), encoding="utf8")
        f_list = p_dir / "batch.json"
        f_list.write_text(json.dumps([rec_one, _make_play_record(2, 1, rain=0.68)]), encoding="utf8")
        b_dict = load_play_calibration(f_dict, strict_dp=True, eps_total=2.0, seed=1)
        b_list = load_play_calibration(f_list, strict_dp=True, eps_total=2.0, seed=2)
        b_dir = load_play_calibration(p_dir, strict_dp=True, eps_total=2.0, seed=3)
        for br in (b_dict, b_list, b_dir):
            assert isinstance(br, CalibratedArchetypeBrain) and br.mrp_result["dp_certificate"]["strict_dp"] is True

    # Path 6: trimmed_mean_and_count & estimate_fixed_level(q_trim=0.2, sigma_dp=0.0)
    assert trimmed_mean_and_count(np.array([]), 0.2) == (0.0, 0)
    tm_small_v, tm_small_n = trimmed_mean_and_count(np.array([0.2, 0.4, 0.6]), 0.2)
    assert abs(tm_small_v - 0.4) < 1e-12 and tm_small_n == 3
    tm_med, tm_n = trimmed_mean_and_count(np.array([0.1, 0.2, 0.5, 0.8, 0.9]), 0.5)
    assert abs(tm_med - 0.5) < 1e-12 and tm_n == 1
    tm_val, tm_cnt = trimmed_mean_and_count(np.array([0.0, 0.4, 0.5, 0.6, 1.0]), 0.2)
    assert abs(tm_val - 0.5) < 1e-12 and tm_cnt == 3
    e_trim = AdaptiveHierarchicalMRP.estimate_fixed_level(
        np.concatenate([np.full(40, 0.5), np.array([0.0, 0.0, 1.0, 1.0])]),
        np.arange(44) % 4, np.full(4, 0.25), 0.5, sigma_dp=0.0, q_trim=0.2,
    )
    assert math.isfinite(e_trim) and abs(e_trim - 0.5) < 0.05


def test_tier5_c2_fail_closed_sigma_dp_tiny_weights_and_nits():
    """Tier-5 Cycle 2 regression: C2-BUG-1 (fail-closed sigma_dp across all 12 DP estimators),
    C2-BUG-2 (near-zero positive weight normalization parity), and C2-NIT-1..3."""
    y = np.full(40, 0.7, dtype=np.float64)
    s = np.arange(40, dtype=np.int64) % 4
    w_norm = np.full(4, 0.25, dtype=np.float64)
    w_tiny = np.full(4, 1e-15, dtype=np.float64)
    s1 = s % 2
    s2 = s
    s3 = s
    w1 = np.full(2, 0.5, dtype=np.float64)
    w2 = w_norm.copy()
    p21 = np.array([0, 1, 0, 1], dtype=np.int64)
    p32 = np.arange(4, dtype=np.int64)
    Y2 = np.column_stack([y, np.full(40, 0.6, dtype=np.float64)])
    prior_mu = np.array([0.5, 0.5], dtype=np.float64)
    prior_cov = np.eye(2, dtype=np.float64) * 0.04
    y_lo = np.full(40, 0.4, dtype=np.float64)
    y_hi = np.full(40, 0.55, dtype=np.float64)

    # 1. C2-BUG-1: ALL 12 DP estimators must reject NaN, negative, and +inf sigma_dp
    for bad_sig in (float("nan"), -1.0, float("inf"), float("-inf")):
        rng_i = np.random.default_rng(101)
        estimators_12 = [
            ("estimate_fixed_level", lambda bs=bad_sig: AdaptiveHierarchicalMRP.estimate_fixed_level(
                y, s, w_norm, 0.5, sigma_dp=bs, rng=rng_i)),
            ("estimate_hierarchical", lambda bs=bad_sig: AdaptiveHierarchicalMRP.estimate_hierarchical(
                y, s1, s2, s3, w_norm, p32, p21, 2, 4, 0.5, sigma_dp=bs, rng=rng_i)),
            ("estimate_auto_depth", lambda bs=bad_sig: AdaptiveHierarchicalMRP.estimate_auto_depth(
                y, s1, s2, s3, w1, w2, w_norm, p32, p21, 0.5, eps_public=1.0, sigma_dp=bs, rng=rng_i, n_plan=40.0)),
            ("CoVerifiedBTRMRP.estimate", lambda bs=bad_sig: CoVerifiedBTRMRP.estimate(
                y, s, w_norm, 0.5, sigma_dp=bs, rng=rng_i)),
            ("coordinate_median_mrp", lambda bs=bad_sig: coordinate_median_mrp(
                y, s, w_norm, 0.5, sigma_dp=bs, rng=rng_i)),
            ("geometric_median_mrp", lambda bs=bad_sig: geometric_median_mrp(
                y, s, w_norm, 0.5, sigma_dp=bs, rng=rng_i)),
            ("iterative_filtering_mrp", lambda bs=bad_sig: iterative_filtering_mrp(
                y, s, w_norm, 0.5, sigma_dp=bs, rng=rng_i)),
            ("dp_huber_mrp", lambda bs=bad_sig: dp_huber_mrp(
                y, s, w_norm, 0.5, sigma_dp=bs, rng=rng_i)),
            ("estimate_delta_eco_dp", lambda bs=bad_sig: PerformativeDebiasedLoop.estimate_delta_eco_dp(
                y, np.full(40, 0.5), sigma_ae=bs, rng=rng_i, strata_ae=s, weights=w_norm)),
            ("identify_conformity_and_debias", lambda bs=bad_sig: PerformativeDebiasedLoop.identify_conformity_and_debias(
                0.65, 0.5, y_lo, y_hi, 0.25, 0.75, sigma_dp_ctrl=bs, rng=rng_i, strata_lo=s, strata_hi=s, weights=w_norm)),
            ("fit_multivariate_mrp", lambda bs=bad_sig: MultivariateCovarianceMRP.fit_multivariate_mrp(
                Y2, s, w_norm, prior_mu, prior_cov, sigma_dp=bs, rng=rng_i)),
            ("FactorDPMRP.fit", lambda bs=bad_sig: FactorDPMRP.fit(
                Y2, s, w_norm, prior_mu, prior_cov, rank=2, sigma_dp=bs, rng=rng_i)),
        ]
        assert len(estimators_12) == 12
        for name, call in estimators_12:
            raised = False
            try:
                call()
            except ValueError:
                raised = True
            assert raised, f"{name} failed to raise ValueError for sigma_dp={bad_sig}"

    # 2. C2-BUG-2: Near-zero positive weights np.full(4, 1e-15) must match normalized weights to < 1e-9
    e_fl_n = AdaptiveHierarchicalMRP.estimate_fixed_level(y, s, w_norm, 0.5, sigma_dp=0.0)
    e_fl_t = AdaptiveHierarchicalMRP.estimate_fixed_level(y, s, w_tiny, 0.5, sigma_dp=0.0)
    assert abs(e_fl_n - e_fl_t) < 1e-9

    e_hi_n = AdaptiveHierarchicalMRP.estimate_hierarchical(y, s1, s2, s3, w_norm, p32, p21, 2, 4, 0.5, sigma_dp=0.0)
    e_hi_t = AdaptiveHierarchicalMRP.estimate_hierarchical(y, s1, s2, s3, w_tiny, p32, p21, 2, 4, 0.5, sigma_dp=0.0)
    assert abs(e_hi_n - e_hi_t) < 1e-9

    cv_n = CoVerifiedBTRMRP.estimate(y, s, w_norm, 0.5, sigma_dp=0.0)["estimate"]
    cv_t = CoVerifiedBTRMRP.estimate(y, s, w_tiny, 0.5, sigma_dp=0.0)["estimate"]
    assert abs(cv_n - cv_t) < 1e-9

    mv_mu_n, mv_cov_n = MultivariateCovarianceMRP.fit_multivariate_mrp(Y2, s, w_norm, prior_mu, prior_cov, sigma_dp=0.0)
    mv_mu_t, mv_cov_t = MultivariateCovarianceMRP.fit_multivariate_mrp(Y2, s, w_tiny, prior_mu, prior_cov, sigma_dp=0.0)
    assert np.allclose(mv_mu_n, mv_mu_t, atol=1e-9) and np.allclose(mv_cov_n, mv_cov_t, atol=1e-9)

    f_n = FactorDPMRP.fit(Y2, s, w_norm, prior_mu, prior_cov, rank=2, sigma_dp=0.0)
    f_t = FactorDPMRP.fit(Y2, s, w_tiny, prior_mu, prior_cov, rank=2, sigma_dp=0.0)
    assert np.allclose(f_n["mu"], f_t["mu"], atol=1e-9) and np.allclose(f_n["cov"], f_t["cov"], atol=1e-9)

    ae_n = PerformativeDebiasedLoop.estimate_delta_eco_dp(y, np.full(40, 0.5), sigma_ae=0.0, strata_ae=s, weights=w_norm)
    ae_t = PerformativeDebiasedLoop.estimate_delta_eco_dp(y, np.full(40, 0.5), sigma_ae=0.0, strata_ae=s, weights=w_tiny)
    assert abs(ae_n - ae_t) < 1e-9

    deb_n = PerformativeDebiasedLoop.identify_conformity_and_debias(
        0.65, 0.5, y_lo, y_hi, 0.25, 0.75, sigma_dp_ctrl=0.0, strata_lo=s, strata_hi=s, weights=w_norm
    )
    deb_t = PerformativeDebiasedLoop.identify_conformity_and_debias(
        0.65, 0.5, y_lo, y_hi, 0.25, 0.75, sigma_dp_ctrl=0.0, strata_lo=s, strata_hi=s, weights=w_tiny
    )
    assert abs(deb_n[0] - deb_t[0]) < 1e-9 and abs(deb_n[1] - deb_t[1]) < 1e-9

    for base_fn in (coordinate_median_mrp, geometric_median_mrp, iterative_filtering_mrp, dp_huber_mrp):
        b_n = base_fn(y, s, w_norm, 0.5, sigma_dp=0.0)
        b_t = base_fn(y, s, w_tiny, 0.5, sigma_dp=0.0)
        assert abs(b_n - b_t) < 1e-9, f"{base_fn.__name__} tiny-weight mismatch: {b_n} vs {b_t}"

    # 3. C2-NIT-1: Tuple PII payload rejected by validate_play_summary
    rec_tup = _make_play_record(1, 0, rain=0.70)
    rec_tup["extra"] = ({"email": "t@x.com"},)
    ok_t, errs_t = validate_play_summary(rec_tup)
    assert (not ok_t) and any("forbidden PII" in e for e in errs_t)

    # 4. C2-NIT-2: eta_cap=nan rejected by identify_conformity_and_debias and StrictDPCalibrator
    for bad_eta in (float("nan"), float("inf"), float("-inf")):
        raised_deb = False
        try:
            PerformativeDebiasedLoop.identify_conformity_and_debias(
                0.65, 0.5, y_lo, y_hi, 0.25, 0.75, eta_cap=bad_eta
            )
        except ValueError:
            raised_deb = True
        assert raised_deb, f"identify_conformity_and_debias did not reject eta_cap={bad_eta}"

    for bad_eta in (float("nan"), float("inf"), -0.1, 0.0, 1.0, 1.2):
        raised_cal = False
        try:
            StrictDPCalibrator(eps_total=2.0, n_epochs=1, eta_cap=bad_eta)
        except ValueError:
            raised_cal = True
        assert raised_cal, f"StrictDPCalibrator did not reject eta_cap={bad_eta}"

    # 5. C2-NIT-3: effective_mismatch zero-denom, auto-depth (inf, 0.0), and ultra-small eps RDP calibrate_sigma
    mm_zero = RenyiDPAccountant.effective_mismatch(w_norm, w_norm, n_ep=100.0, sigma_s=0.0, obs_var=0.0, tau_sq=0.0)
    assert math.isfinite(mm_zero) and mm_zero == 0.0

    _, lvl_ndp = AdaptiveHierarchicalMRP.estimate_auto_depth(
        y, s1, s2, s3, w1, w2, w_norm, p32, p21, 0.5, eps_public=float("inf"), sigma_dp=0.0, n_plan=0.0,
    )
    _, lvl_dp = AdaptiveHierarchicalMRP.estimate_auto_depth(
        y, s1, s2, s3, w1, w2, w_norm, p32, p21, 0.5,
        eps_public=float("inf"), sigma_dp=1.0, rng=np.random.default_rng(7), n_plan=0.0,
    )
    assert lvl_ndp == "L1" and lvl_dp == "L1"

    sig_tiny_eps = RenyiDPAccountant.calibrate_sigma(1e-9, 1, 1e-5, method="rdp")
    assert math.isfinite(sig_tiny_eps) and sig_tiny_eps > 0.0
    eps_rt, _ = RenyiDPAccountant.eps_from_sigma(sig_tiny_eps, 1, 1e-5, method="rdp")
    assert math.isfinite(eps_rt) and eps_rt <= 1e-9 * 1.01


# ==============================================================================
# Direct Runner (Zero pytest dependency)
# ==============================================================================

TESTS = [
    test_f1_empty_and_boundary_dp_noise_first,
    test_f1_auto_depth_no_private_len_branching,
    test_f1_coverified_unclipped_totals_and_mv_occ_gate,
    test_f1_dp_monotonic_noise_and_finite_bounds,
    test_f2_hierarchical_centering_variance_fix,
    test_f2_adaptive_eb_scaling_multidomain_variance,
    test_f2_eta_cap_parameterization,
    test_f3_rdp_and_analytic_gaussian_accounting,
    test_f3_unified_cadence_law_contribution_models,
    test_f4_svt_cadence_budget_and_trigger_invariant,
    test_f4_svt_dominates_periodic_under_sparse_shock,
    test_f5_performative_homogeneous_and_heterogeneous_simpson,
    test_f5_optimal_4cohort_allocation,
    test_f5_performative_non_dp_and_degenerate_gap,
    test_f6_coverified_4cohort_sybil_and_ablations,
    test_f6_grounded_multichannel_coherence_and_locality,
    test_f6_sota_robust_dp_baselines,
    test_f7_multivariate_upper_tri_dp_ledoit_wolf_w2,
    test_f7_factor_dp_mrp_beats_full_cov_high_d,
    test_f8_robust_mrp_poststratify_and_dp_certificate,
    test_f8_strict_dp_calibrator_multiepoch_and_budget_guard,
    test_f8_play_calibration_sybil_defense_end_to_end,
    test_f8_nationsim_engine_closed_loop_rollout,
    test_f16_zero_middle_dot_hygiene,
    test_reg1_play_calibration_malformed_and_nan_safety,
    test_reg2_user_local_nan_and_inf_minus_inf_safety,
    test_reg3_noisy_hist_median_unbiased_bin_edges,
    test_reg4_performative_zero_and_negative_gap_fallback,
    test_reg5_rdp_calibrate_sigma_small_sensitivity_roundtrip,
    test_reg6_multivariate_and_factor_1d_input_d1,
    test_tier5_bug1_nan_invalid_rejection_no_hang,
    test_tier5_bug2_adaptive_mrp_weight_normalization_and_nit1,
    test_tier5_bug3_deep_list_pii_and_nit2_calibrator_validation,
    test_tier5_bug4_non_spd_prior_cov_projected_empty_nondp,
    test_tier5_bug5_svt_delta_q_guard_and_zero_var_tau,
    test_tier5_gap1_zero_coverage_production_paths,
    test_tier5_c2_fail_closed_sigma_dp_tiny_weights_and_nits,
]


if __name__ == "__main__":
    t_all = time.perf_counter()
    for fn in TESTS:
        t0 = time.perf_counter()
        fn()
        dt_ms = (time.perf_counter() - t0) * 1000.0
        print(f"[PASS] {fn.__name__} ({dt_ms:.1f} ms)")
    tot_s = time.perf_counter() - t_all
    print(f"ALL {len(TESTS)} TESTS PASSED in {tot_s:.2f} s")
