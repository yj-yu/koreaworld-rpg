"""Tier 2 E2E Tests: Boundary, Corner, Strict-DP Leak & Anti-Fabrication Checks (26 tests).

Covers:
- Group A (13 tests, F1-F8): Empty inputs, private-count discontinuity leaks,
  Auto-AP-MRP raw len(y) leak & n_plan sensitivity, unclipped n_tot_p phantom-count
  bias, -0.5 centering reflection symmetry, occupancy gate & tight upper-triangular
  sensitivity, extreme eps/epochs, SVT boundary/budget cap, eta -> 0.85 & allocation
  simplex, 0%/100% Sybil, d=1/d=12/singular cov, out-of-range inputs, PII & empty
  playdata batch.
- Group B (7 tests, F10-F13, F16): AST anti-fabrication (no hardcoded curve splicing
  or literal float data arrays), banned rainbow cmaps & sequential ramp, banned
  traffic-light colors, AST #FFEE5B yellow contrast, no SNU PI logo in anonymous
  paper figures, strict finite JSON + SHA-256 + non-empty exp_s* arrays, zero U+00B7
  in experiment/JSON/figure files.
- Group C (6 tests, F14-F16, F18): main.log/main.blg zero undefined refs/citations,
  proof completeness & zero placeholders, U+00B7 scanner boundary self-test + repo
  scan, honest synthetic population wording, BibTeX syntax & field completeness,
  F18 human writing voice boundaries (em-dash density, bold-lead bullets, superlatives,
  prose exclamation marks).
"""

from __future__ import annotations

import ast
import inspect
import math
import re
import subprocess
import unittest
from typing import Any

import numpy as np

from nationsim.tests.e2e_paper4.helpers import (
    BANNED_RAINBOW_CMAPS,
    BANNED_TRAFFIC_LIGHT_HEX,
    BREATHLESS_SUPERLATIVE_PATTERNS,
    EXP_SCRIPT_PATH,
    FIGURES_DIR,
    FIG_SCRIPT_PATH,
    MAIN_BLG_PATH,
    MAIN_LOG_PATH,
    MAIN_TEX_PATH,
    MIDDLE_DOT_CHAR,
    MIDDLE_DOT_UTF8,
    REFS_BIB_PATH,
    RESULTS_JSON_PATH,
    SNUPI_COMPLEMENT_YELLOW,
    call_with_mapped_kwargs,
    count_prose_exclamation_marks,
    e2e_meta,
    extract_allocation_probs,
    extract_auto_depth,
    extract_debias,
    extract_eps,
    extract_estimate,
    extract_latex_prose,
    extract_main_body_tex,
    extract_mv,
    extract_non_docstring_string_literals,
    fail_contract,
    invoke_svt_step,
    iter_paper4_hygiene_files,
    load_full_tex_source,
    load_json_strict_finite,
    load_module_or_fail,
    make_3level_hierarchy,
    make_playdata_record,
    parse_bibtex_entries,
    require_attr,
    require_param,
    scan_u00b7_in_bytes,
    scan_u00b7_in_file,
    strip_tex_comments,
)


class TestTier2CoreDPBoundaryAndLeaks(unittest.TestCase):
    """Tier 2 Group A: Strict Add/Remove DP Leaks & Numerical Boundaries (F1-F8, 13 tests)."""

    @e2e_meta(2, ("F1",))
    def test_t2_f1_empty_input_y_size_zero_is_randomized_in_dp_mode(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F1")
        ah = require_attr(self, mod, "AdaptiveHierarchicalMRP", "F1")
        cb = require_attr(self, mod, "CoVerifiedBTRMRP", "F1")
        pdl = require_attr(self, mod, "PerformativeDebiasedLoop", "F1")
        mv = require_attr(self, mod, "MultivariateCovarianceMRP", "F1")

        empty_f = np.array([], dtype=float)
        empty_i = np.array([], dtype=int)
        w2 = np.full(4, 0.25)
        w3 = np.full(8, 0.125)
        p32 = np.arange(8, dtype=int) // 2
        p21 = np.arange(4, dtype=int) // 2

        n_trials = 40
        n_trials_cv = 200
        n_trials_ae = 150
        w_cv = np.full(20, 1.0 / 20.0)
        leaks: list[str] = []

        # 1. estimate_fixed_level
        vals_fixed = [
            extract_estimate(
                call_with_mapped_kwargs(
                    ah.estimate_fixed_level,
                    {
                        "y": empty_f,
                        "strata": empty_i,
                        "weights": w2,
                        "prior_mean": 0.42,
                        "n_strata": 4,
                        "sigma_dp": 2.0,
                        "rng": np.random.default_rng(1000 + i),
                    },
                )
            )
            for i in range(n_trials)
        ]
        self.assertTrue(all(math.isfinite(v) for v in vals_fixed))
        if float(np.std(vals_fixed)) <= 1e-12:
            leaks.append("AdaptiveHierarchicalMRP.estimate_fixed_level deterministic on y.size==0")

        # 2. estimate_hierarchical
        vals_hier = [
            extract_estimate(
                call_with_mapped_kwargs(
                    ah.estimate_hierarchical,
                    {
                        "y": empty_f,
                        "s1": empty_i,
                        "s2": empty_i,
                        "s3": empty_i,
                        "w1": np.full(2, 0.5),
                        "w2": w2,
                        "w3": w3,
                        "p21": p21,
                        "p32": p32,
                        "n_l1": 2,
                        "n_l2": 4,
                        "prior_mean": 0.42,
                        "sigma_dp": 2.0,
                        "rng": np.random.default_rng(2000 + i),
                    },
                )
            )
            for i in range(n_trials)
        ]
        self.assertTrue(all(math.isfinite(v) for v in vals_hier))
        if float(np.std(vals_hier)) <= 1e-12:
            leaks.append("AdaptiveHierarchicalMRP.estimate_hierarchical deterministic on y.size==0")

        # 3. CoVerifiedBTRMRP.estimate (dual independent 1.5*sigma gates -> n_strata=20, n_trials=200
        #    yields P(all hits == prior) = 1.7e-8 on valid strict DP, while deterministic exit gives std==0.0)
        vals_cv = [
            extract_estimate(
                call_with_mapped_kwargs(
                    cb.estimate,
                    {
                        "y": empty_f,
                        "strata": empty_i,
                        "weights": w_cv,
                        "prior_mean": 0.42,
                        "p0_gamer": w_cv,
                        "sigma_dp": 2.0,
                        "rng": np.random.default_rng(3000 + i),
                    },
                )
            )
            for i in range(n_trials_cv)
        ]
        self.assertTrue(all(math.isfinite(v) for v in vals_cv))
        if float(np.std(vals_cv)) <= 1e-12:
            leaks.append("CoVerifiedBTRMRP.estimate deterministic on y.size==0")

        # 4. PerformativeDebiasedLoop.estimate_delta_eco_dp (single 1.5*sigma gate -> n_trials=150
        #    yields P(all hits == 0) = 3.1e-5 on valid strict DP, while deterministic exit gives std==0.0)
        vals_ae = [
            extract_estimate(
                call_with_mapped_kwargs(
                    pdl.estimate_delta_eco_dp,
                    {
                        "y_virtual_ae": empty_f,
                        "y_real_ae": empty_f,
                        "sigma_ae": 2.0,
                        "rng": np.random.default_rng(4000 + i),
                    },
                )
            )
            for i in range(n_trials_ae)
        ]
        self.assertTrue(all(math.isfinite(v) for v in vals_ae))
        if float(np.std(vals_ae)) <= 1e-12:
            leaks.append("PerformativeDebiasedLoop.estimate_delta_eco_dp deterministic on empty input")

        # 5. MultivariateCovarianceMRP.fit_multivariate_mrp
        vals_mv = [
            extract_mv(
                call_with_mapped_kwargs(
                    mv.fit_multivariate_mrp,
                    {
                        "Y": np.empty((0, 2), dtype=float),
                        "strata": empty_i,
                        "weights": w2,
                        "prior_mu": np.array([0.42, 0.58]),
                        "prior_cov": 0.03 * np.eye(2),
                        "sigma_dp": 2.0,
                        "rng": np.random.default_rng(5000 + i),
                    },
                )
            )[0][0]
            for i in range(n_trials)
        ]
        self.assertTrue(all(math.isfinite(float(v)) for v in vals_mv))
        if float(np.std(vals_mv)) <= 1e-12:
            leaks.append("MultivariateCovarianceMRP.fit_multivariate_mrp deterministic on Y.shape[0]==0")

        if leaks:
            fail_contract(
                self,
                "DP-LEAK",
                "F1",
                f"Strict add/remove DP violation on empty dataset (zero variance across seeds): {leaks}",
            )

    @e2e_meta(2, ("F1",))
    def test_t2_f1_rc_dt_no_discontinuous_branch_at_n_lo_9_vs_10(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F1")
        pdl = require_attr(self, mod, "PerformativeDebiasedLoop", "F1")
        fn = require_attr(self, pdl, "identify_conformity_and_debias", "F1")

        y_lo_9 = np.full(9, 0.20)
        y_lo_10 = np.full(10, 0.20)
        y_hi_10 = np.full(10, 0.80)

        etas_9: list[float] = []
        etas_10: list[float] = []
        for seed in range(60):
            _, e9 = extract_debias(
                call_with_mapped_kwargs(
                    fn,
                    {
                        "phi_treat_mrp": 0.60,
                        "theta_t": 0.70,
                        "y_ctrl_lo": y_lo_9,
                        "y_ctrl_hi": y_hi_10,
                        "theta_lo": 0.10,
                        "theta_hi": 0.90,
                        "eta_prior": 0.15,
                        "shrink_n": 10.0,
                        "sigma_dp_ctrl": 2.0,
                        "rng": np.random.default_rng(6000 + seed),
                    },
                )
            )
            _, e10 = extract_debias(
                call_with_mapped_kwargs(
                    fn,
                    {
                        "phi_treat_mrp": 0.60,
                        "theta_t": 0.70,
                        "y_ctrl_lo": y_lo_10,
                        "y_ctrl_hi": y_hi_10,
                        "theta_lo": 0.10,
                        "theta_hi": 0.90,
                        "eta_prior": 0.15,
                        "shrink_n": 10.0,
                        "sigma_dp_ctrl": 2.0,
                        "rng": np.random.default_rng(6000 + seed),
                    },
                )
            )
            etas_9.append(e9)
            etas_10.append(e10)

        std_9 = float(np.std(etas_9))
        std_10 = float(np.std(etas_10))
        if std_9 <= 1e-12:
            fail_contract(
                self,
                "DP-LEAK",
                "F1",
                f"Discontinuous raw-count exit at n_lo=9: eta_hat had zero variance ({std_9:.2e}) vs n_lo=10 (std={std_10:.4f}).",
            )
        diff_means = abs(float(np.mean(etas_10)) - float(np.mean(etas_9)))
        self.assertLess(
            diff_means,
            0.15,
            f"[DP-LEAK][F1] Adjacent datasets n_lo=9 vs 10 show sharp discontinuity in mean eta_hat: diff={diff_means:.4f}",
        )

    @e2e_meta(2, ("F1",))
    def test_t2_f1_auto_ap_mrp_no_raw_len_y_branch_in_dp_mode(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F1")
        ah = require_attr(self, mod, "AdaptiveHierarchicalMRP", "F1")
        fn = require_attr(self, ah, "estimate_auto_depth", "F1")
        require_param(
            self,
            fn,
            "n_plan",
            "F1",
            hint="Auto-AP-MRP must support public n_plan to avoid branching on private len(y)",
        )

        d_small = make_3level_hierarchy(n=20, seed=201)
        d_large = make_3level_hierarchy(n=400, seed=202)

        # Thresholds set so private len(y)=20 (<100 -> L1) and len(y)=400 (>100 -> L2) straddle
        # thresh_l1_l2=100.0 on opposite sides, while public n_plan=500.0 forces "L2" for BOTH.
        # Ignoring n_plan causes lvl_small=="L1" != lvl_large=="L2" and fails immediately.
        _, lvl_small = extract_auto_depth(
            call_with_mapped_kwargs(
                fn,
                {
                    "y": d_small["y"],
                    "s1": d_small["s1"],
                    "s2": d_small["s2"],
                    "s3": d_small["s3"],
                    "w1": d_small["w1"],
                    "w2": d_small["w2"],
                    "w3": d_small["w3"],
                    "p21": d_small["p21"],
                    "p32": d_small["p32"],
                    "prior_mean": d_small["prior_mean"],
                    "eps_public": 1.0,
                    "n_plan": 500.0,
                    "sigma_dp": 2.0,
                    "rng": np.random.default_rng(203),
                    "thresh_l1_l2": 100.0,
                    "thresh_l2_l3": 10000.0,
                },
            )
        )
        _, lvl_large = extract_auto_depth(
            call_with_mapped_kwargs(
                fn,
                {
                    "y": d_large["y"],
                    "s1": d_large["s1"],
                    "s2": d_large["s2"],
                    "s3": d_large["s3"],
                    "w1": d_large["w1"],
                    "w2": d_large["w2"],
                    "w3": d_large["w3"],
                    "p21": d_large["p21"],
                    "p32": d_large["p32"],
                    "prior_mean": d_large["prior_mean"],
                    "eps_public": 1.0,
                    "n_plan": 500.0,
                    "sigma_dp": 2.0,
                    "rng": np.random.default_rng(204),
                    "thresh_l1_l2": 100.0,
                    "thresh_l2_l3": 10000.0,
                },
            )
        )
        self.assertEqual(
            lvl_small,
            "L2",
            f"[DP-LEAK][F1] Public n_plan=500.0 with thresh_l1_l2=100.0 must select 'L2' even when len(y)=20 (got {lvl_small!r})",
        )
        self.assertEqual(
            lvl_large,
            "L2",
            f"[DP-LEAK][F1] Public n_plan=500.0 with thresh_l1_l2=100.0 must select 'L2' when len(y)=400 (got {lvl_large!r})",
        )

        # Varying public n_plan across (50.0, 500.0, 50000.0) on identical y must switch L1 -> L2 -> 3L
        switched_levels: list[str] = []
        for idx, n_plan_val in enumerate((50.0, 500.0, 50000.0)):
            _, lvl_sw = extract_auto_depth(
                call_with_mapped_kwargs(
                    fn,
                    {
                        "y": d_large["y"],
                        "s1": d_large["s1"],
                        "s2": d_large["s2"],
                        "s3": d_large["s3"],
                        "w1": d_large["w1"],
                        "w2": d_large["w2"],
                        "w3": d_large["w3"],
                        "p21": d_large["p21"],
                        "p32": d_large["p32"],
                        "prior_mean": d_large["prior_mean"],
                        "eps_public": 1.0,
                        "n_plan": n_plan_val,
                        "sigma_dp": 2.0,
                        "rng": np.random.default_rng(206 + idx),
                        "thresh_l1_l2": 100.0,
                        "thresh_l2_l3": 10000.0,
                    },
                )
            )
            switched_levels.append(lvl_sw)
        self.assertEqual(
            switched_levels[0],
            "L1",
            f"[DP-LEAK][F1] Expected 'L1' for n_plan=50.0 on identical y, got {switched_levels}",
        )
        self.assertEqual(
            switched_levels[1],
            "L2",
            f"[DP-LEAK][F1] Expected 'L2' for n_plan=500.0 on identical y, got {switched_levels}",
        )
        self.assertTrue(
            "3L" in switched_levels[2].upper() or "L3" in switched_levels[2].upper(),
            f"[DP-LEAK][F1] Expected 3L/L3 depth for n_plan=50000.0 on identical y, got {switched_levels}",
        )

        # When n_plan is None and private len(y)*eps_public sits exactly on thresh_l1_l2,
        # strict DP must privatize the count so depth selection is randomized across seeds.
        d_edge = make_3level_hierarchy(n=100, seed=205)
        levels_seen = set()
        for seed in range(60):
            _, lvl = extract_auto_depth(
                call_with_mapped_kwargs(
                    fn,
                    {
                        "y": d_edge["y"],
                        "s1": d_edge["s1"],
                        "s2": d_edge["s2"],
                        "s3": d_edge["s3"],
                        "w1": d_edge["w1"],
                        "w2": d_edge["w2"],
                        "w3": d_edge["w3"],
                        "p21": d_edge["p21"],
                        "p32": d_edge["p32"],
                        "prior_mean": d_edge["prior_mean"],
                        "eps_public": 1.0,
                        "n_plan": None,
                        "sigma_dp": 5.0,
                        "rng": np.random.default_rng(7000 + seed),
                        "thresh_l1_l2": 100.0,
                        "thresh_l2_l3": 1000.0,
                    },
                )
            )
            levels_seen.add(lvl)
        self.assertGreaterEqual(
            len(levels_seen),
            2,
            f"[DP-LEAK][F1] With n_plan=None right on threshold (len(y)*eps == thresh_l1_l2), "
            f"depth selection was deterministic ({levels_seen}) instead of privatized.",
        )

    @e2e_meta(2, ("F1", "F6"))
    def test_t2_f1_coverified_unclipped_n_tot_p_no_phantom_count_bias(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F1")
        cb = require_attr(self, mod, "CoVerifiedBTRMRP", "F1")

        # 200 sparse strata (1 legit user each in 1..199, 12 legit in 0) + 55 Sybils in stratum 0
        # Under buggy pre-clipping of cnt_noisy before summing n_tot_p, phantom count bias inflates
        # n_tot_p from ~266 to ~960 and blinds surge detection (~0% detection).
        m = 200
        p0 = np.full(m, 0.95 / (m - 1))
        p0[0] = 0.05
        w = np.full(m, 1.0 / m)
        s = np.concatenate([np.arange(1, m, dtype=int), np.zeros(67, dtype=int)])
        y = np.concatenate([np.full(m - 1, 0.50), np.full(12, 0.50), np.full(55, 0.99)])

        detected = 0
        n_trials = 40
        for seed in range(n_trials):
            res = call_with_mapped_kwargs(
                cb.estimate,
                {
                    "y": y,
                    "strata": s,
                    "weights": w,
                    "prior_mean": 0.50,
                    "p0_gamer": p0,
                    "sigma_dp": 8.0,
                    "rng": np.random.default_rng(8000 + seed),
                },
            )
            if isinstance(res, dict) and float(res.get("n_surged_strata", 0.0)) >= 1.0:
                detected += 1

        det_rate = detected / n_trials
        self.assertGreaterEqual(
            det_rate,
            0.50,
            f"[DP-BIAS][F1/F6] Surge detection blinded under sparse high-noise DP (rate={det_rate:.2%}, {detected}/{n_trials}); "
            "indicates clipped cnt_p phantom-count inflation in n_tot_p.",
        )

    @e2e_meta(2, ("F2",))
    def test_t2_f2_hierarchical_variance_minus_05_centering_symmetry(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F2")
        ah = require_attr(self, mod, "AdaptiveHierarchicalMRP", "F2")

        # Opaque-box reflection symmetry test: y -> 1 - y, prior -> 1 - prior must yield
        # identical shrinkage behavior. Buggy (parent_mu**2) without - 0.5 induces ~0.10 asymmetry.
        s3 = np.concatenate([np.repeat([0, 2, 4, 6], 200), np.repeat([1, 3, 5, 7], 40)])
        p32 = np.arange(8, dtype=int) // 2
        p21 = np.arange(4, dtype=int) // 2
        s2 = p32[s3]
        s1 = p21[s2]
        w3 = np.array([0.025, 0.225] * 4)
        w2 = np.bincount(p32, weights=w3, minlength=4)
        w1 = np.bincount(p21, weights=w2, minlength=2)

        y_hi = np.concatenate([np.full(800, 0.95), np.full(160, 0.50)])
        y_lo = 1.0 - y_hi

        hi_vals: list[float] = []
        lo_refl: list[float] = []
        for seed in range(80):
            eh = extract_estimate(
                call_with_mapped_kwargs(
                    ah.estimate_hierarchical,
                    {
                        "y": y_hi,
                        "s1": s1,
                        "s2": s2,
                        "s3": s3,
                        "w1": w1,
                        "w2": w2,
                        "w3": w3,
                        "p21": p21,
                        "p32": p32,
                        "n_l1": 2,
                        "n_l2": 4,
                        "prior_mean": 0.50,
                        "sigma_dp": 1.5,
                        "rng": np.random.default_rng(9000 + seed),
                    },
                )
            )
            el = extract_estimate(
                call_with_mapped_kwargs(
                    ah.estimate_hierarchical,
                    {
                        "y": y_lo,
                        "s1": s1,
                        "s2": s2,
                        "s3": s3,
                        "w1": w1,
                        "w2": w2,
                        "w3": w3,
                        "p21": p21,
                        "p32": p32,
                        "n_l1": 2,
                        "n_l2": 4,
                        "prior_mean": 0.50,
                        "sigma_dp": 1.5,
                        "rng": np.random.default_rng(9000 + seed),
                    },
                )
            )
            hi_vals.append(eh)
            lo_refl.append(1.0 - el)

        asym = abs(float(np.mean(hi_vals)) - float(np.mean(lo_refl)))
        self.assertLess(
            asym,
            0.025,
            f"[MATH][F2] Reflection symmetry broken in estimate_hierarchical: "
            f"mean(est(y))={np.mean(hi_vals):.4f} vs mean(1-est(1-y))={np.mean(lo_refl):.4f} (diff={asym:.4f}); "
            "indicates missing - 0.5 centering in parent variance term.",
        )

    @e2e_meta(2, ("F1", "F2"))
    def test_t2_f1_f2_multivariate_occupancy_gate_and_tight_sensitivity(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F1")
        mv = require_attr(self, mod, "MultivariateCovarianceMRP", "F1")
        fit_fn = require_attr(self, mv, "fit_multivariate_mrp", "F1")

        # Part A: Sparse cell n=3 under strong DP noise sigma_dp=10.0 across 200 seeds.
        # Valid 1.5*sig_n occupancy gate yields ~8.3% deviation rate & population std ~0.0356,
        # whereas broken ungated (nc >= 2.0) yields ~51.5% deviation rate & population std ~0.1783.
        Y = np.full((3, 4), 0.90)
        s = np.zeros(3, dtype=int)
        w = np.array([1.0])
        prior_mu = np.full(4, 0.50)
        prior_cov = 0.02 * np.eye(4)

        mus: list[np.ndarray] = []
        n_gate_trials = 200
        for seed in range(n_gate_trials):
            res = call_with_mapped_kwargs(
                fit_fn,
                {
                    "Y": Y,
                    "strata": s,
                    "weights": w,
                    "prior_mu": prior_mu,
                    "prior_cov": prior_cov,
                    "sigma_dp": 10.0,
                    "rng": np.random.default_rng(10000 + seed),
                },
            )
            mu, cov = extract_mv(res)
            self.assertTrue(np.all(np.isfinite(mu)) and np.all(np.isfinite(cov)))
            self.assertTrue(np.all(np.linalg.eigvalsh(cov) > 0.0))
            mus.append(mu)

        frac_deviating = float(np.mean([np.max(np.abs(m - prior_mu)) > 1e-9 for m in mus]))
        mean_std = float(np.mean(np.std(np.vstack(mus), axis=0)))
        self.assertLess(
            frac_deviating,
            0.20,
            f"[DP-GATE][F1] Sparse cell (n=3, sigma_dp=10) occupancy-gate pass rate={frac_deviating:.1%} "
            f"(>= 20%); expected 1.5*sig_n gate (~8.3% vs ungated ~51.5%).",
        )
        self.assertLess(
            mean_std,
            0.075,
            f"[DP-GATE][F1/F2] Sparse cell (n=3, sigma_dp=10) mean std={mean_std:.4f} too large "
            "(>= 0.075); expected 1.5*sig_n occupancy gate + count-noise variance shrinkage.",
        )

        # Part B: Tight upper-triangular covariance sensitivity 0.25 * sqrt(d * (d + 1) / 2)
        # Check explicit sensitivity helper if exposed, plus empirical DP covariance noise scaling.
        for helper_name in ("cov_sensitivity", "upper_tri_sensitivity"):
            if hasattr(mv, helper_name) and callable(getattr(mv, helper_name)):
                sens_fn = getattr(mv, helper_name)
                for d_val in (1, 4, 8, 12):
                    expected = 0.25 * math.sqrt(d_val * (d_val + 1) / 2.0)
                    self.assertAlmostEqual(
                        float(sens_fn(d_val)),
                        expected,
                        places=6,
                        msg=f"[MATH][F2] {helper_name}({d_val}) must equal tight upper-tri sensitivity {expected:.6f}",
                    )

        rng_sens = np.random.default_rng(10500)
        tri_stds: dict[int, float] = {}
        n_sens = 3000
        s_sens = np.zeros(n_sens, dtype=int)
        w_sens = np.array([1.0])
        for d_val in (1, 4, 8, 12):
            # High-signal correlated data so DP Ledoit-Wolf shrinkage is near zero and
            # empirical upper-triangular DP noise std directly reflects sens_cov(d) / sens_cov(1).
            # Use 600 seeds for the cheap scalar d=1 baseline denominator (SE ~ 2.9%)
            # and 60 seeds for d in (4, 8, 12) so tight vs loose 0.25*d separation is sharp.
            z_lat = rng_sens.normal(0.0, 0.22, size=(n_sens, 1))
            Y_sens = np.clip(0.5 + z_lat + rng_sens.normal(0.0, 0.12, size=(n_sens, d_val)), 0.0, 1.0)
            p_mu = np.full(d_val, 0.5)
            p_cov = 0.005 * np.eye(d_val)
            n_draws = 600 if d_val == 1 else 60
            cov_draws = []
            for seed in range(n_draws):
                _, cov_s = extract_mv(
                    call_with_mapped_kwargs(
                        fit_fn,
                        {
                            "Y": Y_sens,
                            "strata": s_sens,
                            "weights": w_sens,
                            "prior_mu": p_mu,
                            "prior_cov": p_cov,
                            "kappa_cov": 1.0,
                            "sigma_dp": 1.0,
                            "rng": np.random.default_rng(10600 + d_val * 1000 + seed),
                        },
                    )
                )
                cov_draws.append(cov_s)
            stack = np.stack(cov_draws, axis=0)
            iu = np.triu_indices(d_val)
            tri_stds[d_val] = float(np.mean(np.std(stack[:, iu[0], iu[1]], axis=0)))
            self.assertGreater(tri_stds[d_val], 0.0, f"[MATH][F2] Expected non-zero DP cov noise at d={d_val}")

        # Compare empirical noise ratio tri_std(d)/tri_std(1) against tight sqrt(d(d+1)/2) vs loose d
        for d_val in (4, 8, 12):
            emp_ratio = tri_stds[d_val] / tri_stds[1]
            tight_ratio = math.sqrt(d_val * (d_val + 1) / 2.0)
            mult_tol = 1.18 if d_val == 4 else 1.15
            self.assertLess(
                emp_ratio,
                0.90 * float(d_val),
                f"[MATH][F2] DP covariance noise scaling at d={d_val} (ratio={emp_ratio:.3f}) exceeds "
                f"tight upper-triangular bound (expected ~{tight_ratio:.3f} vs loose 0.25*d ratio {d_val:.1f}).",
            )
            self.assertLessEqual(
                emp_ratio,
                mult_tol * tight_ratio,
                f"[MATH][F2] DP covariance noise ratio at d={d_val} ({emp_ratio:.3f}) exceeded "
                f"{mult_tol:.2f}*sqrt(d(d+1)/2)={mult_tol * tight_ratio:.3f}.",
            )

    @e2e_meta(2, ("F3",))
    def test_t2_f3_extreme_eps_005_and_10_0_and_n_epochs_1(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F3")
        acc = require_attr(self, mod, "RenyiDPAccountant", "F3")
        eps_fn = require_attr(self, acc, "eps_from_sigma", "F3")
        cal_fn = require_attr(self, acc, "calibrate_sigma", "F3")
        require_param(self, cal_fn, "method", "F3")
        require_param(self, eps_fn, "method", "F3")

        for method in ("rdp", "analytic_gaussian"):
            s_tight = float(cal_fn(eps_total=0.05, n_epochs=1, delta=1e-5, sensitivity=1.0, method=method))
            s_loose = float(cal_fn(eps_total=10.0, n_epochs=1, delta=1e-5, sensitivity=1.0, method=method))
            self.assertTrue(math.isfinite(s_tight) and s_tight > 0.0)
            self.assertTrue(math.isfinite(s_loose) and s_loose > 0.0)
            self.assertGreater(
                s_tight,
                s_loose * 10.0,
                f"[MATH][F3] ({method}) sigma at eps=0.05 ({s_tight:.3f}) must vastly exceed eps=10.0 ({s_loose:.3f})",
            )
            e_rt_tight = extract_eps(eps_fn(s_tight, n_epochs=1, delta=1e-5, sensitivity=1.0, method=method))
            e_rt_loose = extract_eps(eps_fn(s_loose, n_epochs=1, delta=1e-5, sensitivity=1.0, method=method))
            self.assertAlmostEqual(e_rt_tight, 0.05, delta=0.01)
            self.assertAlmostEqual(e_rt_loose, 10.0, delta=0.15)

        # Analytic Gaussian must never be looser than Mironov RDP
        s_rdp_05 = float(cal_fn(eps_total=0.05, n_epochs=1, delta=1e-5, sensitivity=1.0, method="rdp"))
        s_ana_05 = float(cal_fn(eps_total=0.05, n_epochs=1, delta=1e-5, sensitivity=1.0, method="analytic_gaussian"))
        self.assertLessEqual(s_ana_05, s_rdp_05 + 1e-6)

    @e2e_meta(2, ("F4",))
    def test_t2_f4_svt_zero_drift_vs_sharp_shock_and_budget_cap(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F4")
        cls = require_attr(self, mod, "SVTCadenceController", "F4")

        def _make_ctrl(seed: int, c_max: int = 2) -> Any:
            sig = inspect.signature(cls.__init__)
            kw: dict[str, Any] = {}
            for k, v in [
                ("eps_total", 2.0),
                ("eps_svt", 0.5),
                ("delta", 1e-5),
                ("threshold", 0.08),
                ("max_triggers", c_max),
                ("c_max", c_max),
                ("sensitivity", 0.005),
                ("svt_frac", 0.25),
                ("rng", np.random.default_rng(seed)),
            ]:
                if k in sig.parameters:
                    kw[k] = v
            return cls(**kw)

        def _invoke(ctrl: Any, drift: float, seed: int) -> bool:
            try:
                trig, _ = invoke_svt_step(
                    ctrl,
                    drift_val=drift,
                    y=np.full(400, float(np.clip(0.45 + drift, 0.0, 1.0)), dtype=float),
                    ref_value=0.45,
                    rng=np.random.default_rng(seed),
                )
                return trig
            except Exception as exc:
                fail_contract(self, "CONTRACT", "F4", f"SVTCadenceController trigger call failed: {exc}")
                return False

        # Compare trigger counts on zero-drift stream vs sharp-shock stream, enforcing c_max cap
        zero_triggers = 0
        shock_triggers = 0
        for trial in range(25):
            c0 = _make_ctrl(11000 + trial, c_max=2)
            c1 = _make_ctrl(12000 + trial, c_max=2)
            t0 = sum(1 for k in range(10) if _invoke(c0, 0.0, 13000 + trial * 20 + k))
            t1 = sum(1 for k in range(10) if _invoke(c1, 0.35 if k in (3, 7) else 0.0, 14000 + trial * 20 + k))
            self.assertLessEqual(t0, 2, f"[DP-BUDGET][F4] SVT exceeded c_max=2 triggers on zero-drift ({t0})")
            self.assertLessEqual(t1, 2, f"[DP-BUDGET][F4] SVT exceeded c_max=2 triggers on shock stream ({t1})")
            zero_triggers += t0
            shock_triggers += t1

        self.assertGreater(
            shock_triggers,
            zero_triggers,
            f"[CONTRACT][F4] SVT must trigger more on sharp shocks ({shock_triggers}) than zero drift ({zero_triggers})",
        )

    @e2e_meta(2, ("F5",))
    def test_t2_f5_eta_approaching_085_and_extreme_gap(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F5")
        pdl = require_attr(self, mod, "PerformativeDebiasedLoop", "F5")
        deb_fn = require_attr(self, pdl, "identify_conformity_and_debias", "F5")
        alloc_fn = require_attr(self, pdl, "optimal_cohort_allocation", "F5")
        require_param(self, deb_fn, "eta_cap", "F5")

        # Extreme conformity -> capped at eta_cap=0.85, finite debiased output
        phi_deb, eta_hat = extract_debias(
            call_with_mapped_kwargs(
                deb_fn,
                {
                    "phi_treat_mrp": 0.72,
                    "theta_t": 0.80,
                    "y_ctrl_lo": np.full(1500, 0.12),
                    "y_ctrl_hi": np.full(1500, 0.92),
                    "theta_lo": 0.10,
                    "theta_hi": 0.90,
                    "shrink_n": 5.0,
                    "eta_cap": 0.85,
                    "sigma_dp_ctrl": 0.0,
                },
            )
        )
        self.assertTrue(math.isfinite(phi_deb) and math.isfinite(eta_hat))
        self.assertLessEqual(eta_hat, 0.85 + 1e-9)
        self.assertGreaterEqual(eta_hat, 0.75)

        # Tiny / zero gap edge case in identify_conformity_and_debias (no ZeroDivisionError)
        phi_zero, eta_zero = extract_debias(
            call_with_mapped_kwargs(
                deb_fn,
                {
                    "phi_treat_mrp": 0.55,
                    "theta_t": 0.55,
                    "y_ctrl_lo": np.full(50, 0.55),
                    "y_ctrl_hi": np.full(50, 0.55),
                    "theta_lo": 0.50,
                    "theta_hi": 0.50,
                    "eta_cap": 0.85,
                    "sigma_dp_ctrl": 1.0,
                    "rng": np.random.default_rng(209),
                },
            )
        )
        self.assertTrue(math.isfinite(phi_zero) and math.isfinite(eta_zero))

        # Extreme gaps in optimal_cohort_allocation still return valid finite open-simplex probabilities
        for gap in (0.05, 0.90):
            res = call_with_mapped_kwargs(
                alloc_fn,
                {"n_tot": 10000, "eps_total": 1.5, "gap": gap, "m_mismatch": 50.0, "sigma_obs": 0.15},
            )
            probs = extract_allocation_probs(res)
            self.assertEqual(len(probs), 4, f"[CONTRACT][F5] Expected 4 cohort weights for gap={gap}, got {probs}")
            for p_idx, p_val in enumerate(probs):
                self.assertTrue(
                    math.isfinite(p_val) and 0.0 < p_val < 1.0,
                    f"[MATH][F5] Cohort probability[{p_idx}]={p_val} out of open interval (0, 1) at gap={gap}",
                )
            self.assertAlmostEqual(
                sum(probs),
                1.0,
                places=5,
                msg=f"[MATH][F5] Cohort allocation probs {probs} must sum to 1.0 at gap={gap}",
            )

    @e2e_meta(2, ("F6",))
    def test_t2_f6_sybil_rates_0pct_and_100pct(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F6")
        cb = require_attr(self, mod, "CoVerifiedBTRMRP", "F6")
        rng = np.random.default_rng(210)
        m = 8
        w = np.full(m, 1.0 / m)

        # 0% Sybil: accurate finite estimate close to 0.48
        s0 = rng.integers(0, m, size=600)
        y0 = np.clip(0.48 + rng.normal(0.0, 0.04, size=600), 0.0, 1.0)
        est0 = extract_estimate(
            call_with_mapped_kwargs(
                cb.estimate,
                {
                    "y": y0,
                    "strata": s0,
                    "weights": w,
                    "prior_mean": 0.50,
                    "p0_gamer": w,
                    "coherence": np.full(600, 0.95),
                    "sigma_dp": 1.0,
                    "rng": np.random.default_rng(211),
                },
            )
        )
        self.assertTrue(math.isfinite(est0))
        self.assertLess(abs(est0 - 0.48), 0.08)

        # 100% Sybil: all observations extreme 0.99 with very low coherence -> bounded & finite
        s100 = np.zeros(400, dtype=int)
        y100 = np.full(400, 0.99)
        est100 = extract_estimate(
            call_with_mapped_kwargs(
                cb.estimate,
                {
                    "y": y100,
                    "strata": s100,
                    "weights": w,
                    "prior_mean": 0.48,
                    "p0_gamer": w,
                    "coherence": np.full(400, 0.02),
                    "sigma_dp": 1.0,
                    "rng": np.random.default_rng(212),
                },
            )
        )
        self.assertTrue(math.isfinite(est100))
        self.assertTrue(0.0 <= est100 <= 1.0)
        self.assertLess(
            est100,
            0.85,
            f"[ROBUST][F6] Under 100% low-coherence single-stratum Sybil attack, estimate ({est100:.3f}) should remain anchored near prior.",
        )

    @e2e_meta(2, ("F7",))
    def test_t2_f7_multivariate_and_factor_d1_d12_and_singular_cov(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F7")
        mv = require_attr(self, mod, "MultivariateCovarianceMRP", "F7")
        fdp = require_attr(self, mod, "FactorDPMRP", "F7")
        fit_mv = require_attr(self, mv, "fit_multivariate_mrp", "F7")
        fit_f = require_attr(self, fdp, "fit_factor_dp_mrp", "F7")

        rng = np.random.default_rng(213)
        for d in (1, 12):
            n = 300
            strata = rng.integers(0, 4, size=n)
            weights = np.full(4, 0.25)
            # Rank-1 singular data matrix (all columns identical)
            col = np.clip(0.5 + rng.normal(0.0, 0.08, size=(n, 1)), 0.0, 1.0)
            Y = np.repeat(col, d, axis=1)
            prior_mu = np.full(d, 0.5)
            prior_cov = 0.02 * np.eye(d)

            mu1, cov1 = extract_mv(
                call_with_mapped_kwargs(
                    fit_mv,
                    {
                        "Y": Y,
                        "strata": strata,
                        "weights": weights,
                        "prior_mu": prior_mu,
                        "prior_cov": prior_cov,
                        "sigma_dp": 1.5,
                        "rng": np.random.default_rng(214 + d),
                    },
                )
            )
            mu2, cov2 = extract_mv(
                call_with_mapped_kwargs(
                    fit_f,
                    {
                        "Y": Y,
                        "strata": strata,
                        "weights": weights,
                        "prior_mu": prior_mu,
                        "prior_cov": prior_cov,
                        "rank": min(2, d),
                        "sigma_dp": 1.5,
                        "rng": np.random.default_rng(224 + d),
                    },
                )
            )
            for tag, mu, cov in [("full", mu1, cov1), ("factor", mu2, cov2)]:
                self.assertEqual(mu.shape, (d,), f"[MATH][F7] ({tag}, d={d}) wrong mu shape")
                self.assertEqual(cov.shape, (d, d), f"[MATH][F7] ({tag}, d={d}) wrong cov shape")
                self.assertTrue(np.all(np.isfinite(mu)) and np.all(np.isfinite(cov)))
                self.assertTrue(np.allclose(cov, cov.T, atol=1e-6))
                self.assertTrue(
                    np.all(np.linalg.eigvalsh(cov) > 0.0),
                    f"[MATH][F7] ({tag}, d={d}) covariance not SPD on rank-1 singular input",
                )

    @e2e_meta(2, ("F1", "F6"))
    def test_t2_f1_f6_negative_and_out_of_range_inputs(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F1")
        ah = require_attr(self, mod, "AdaptiveHierarchicalMRP", "F1")
        cb = require_attr(self, mod, "CoVerifiedBTRMRP", "F6")

        # Out-of-range y values (-5.0, 12.0) must be safely clipped/bounded in [0, 1] DP estimators
        y_wild = np.array([-5.0, -1.0, 0.2, 0.8, 3.0, 12.0] * 20, dtype=float)
        strata = np.arange(len(y_wild), dtype=int) % 4
        weights = np.full(4, 0.25)

        est_fixed = extract_estimate(
            call_with_mapped_kwargs(
                ah.estimate_fixed_level,
                {
                    "y": y_wild,
                    "strata": strata,
                    "weights": weights,
                    "prior_mean": 0.5,
                    "n_strata": 4,
                    "sigma_dp": 1.0,
                    "rng": np.random.default_rng(230),
                },
            )
        )
        est_cv = extract_estimate(
            call_with_mapped_kwargs(
                cb.estimate,
                {
                    "y": y_wild,
                    "strata": strata,
                    "weights": weights,
                    "prior_mean": 0.5,
                    "p0_gamer": weights,
                    "sigma_dp": 1.0,
                    "rng": np.random.default_rng(231),
                },
            )
        )
        self.assertTrue(math.isfinite(est_fixed) and 0.0 <= est_fixed <= 1.0)
        self.assertTrue(math.isfinite(est_cv) and 0.0 <= est_cv <= 1.0)

    @e2e_meta(2, ("F8",))
    def test_t2_f8_play_calibration_pii_rejection_and_empty_batch(self) -> None:
        pc = load_module_or_fail(self, "nationsim.play_calibration", "F8")

        # 1. PII=True must be rejected
        rec_pii = make_playdata_record(pii=True, spatial_bin_m=500)
        ok_pii, errs_pii = pc.validate_play_summary(rec_pii)
        self.assertFalse(ok_pii, "[PRIVACY][F8] Record with privacy.pii=True must be rejected")
        self.assertGreater(len(errs_pii), 0)

        # 2. spatialBinMeters < 500 must be rejected
        rec_fine = make_playdata_record(pii=False, spatial_bin_m=250)
        ok_fine, errs_fine = pc.validate_play_summary(rec_fine)
        self.assertFalse(ok_fine, "[PRIVACY][F8] Record with spatialBinMeters=250 (<500) must be rejected")
        self.assertGreater(len(errs_fine), 0)

        # 3. Forbidden PII fields (e.g. email / lat / lng) rejected
        rec_leak = make_playdata_record(pii=False, spatial_bin_m=500)
        rec_leak["email"] = "user@example.com"
        ok_leak, _ = pc.validate_play_summary(rec_leak)
        self.assertFalse(ok_leak, "[PRIVACY][F8] Record with forbidden PII field 'email' must be rejected")

        # 4. StrictDPCalibrator / robust_mrp_poststratify must handle empty batch without crashing
        robust_fn = require_attr(self, pc, "robust_mrp_poststratify", "F8")
        payload_empty = call_with_mapped_kwargs(
            robust_fn,
            {"records": [], "eps_total": 2.0, "delta": 1e-5, "rng": np.random.default_rng(232)},
        )
        self.assertIsInstance(payload_empty, dict)
        self.assertIn("mrp", payload_empty)


class TestTier2AntiFabricationVisualAndJSONHygiene(unittest.TestCase):
    """Tier 2 Group B: Anti-Fabrication, SNUPI Visual & JSON Hygiene (F10-F13, F16, 7 tests)."""

    @e2e_meta(2, ("F13",))
    def test_t2_no_hardcoded_curve_splicing_in_figure_script(self) -> None:
        if not FIG_SCRIPT_PATH.exists():
            fail_contract(self, "MISSING", "F13", f"Figure script missing: {FIG_SCRIPT_PATH}")
        src = FIG_SCRIPT_PATH.read_text(encoding="utf-8")
        tree = ast.parse(src)

        # 1. Detect ternary IfExp splicing across fixed_*_mape / ap_mrp_tree_mape
        splicing_lines: list[int] = []
        for node in ast.walk(tree):
            if isinstance(node, ast.IfExp):
                seg = ast.get_source_segment(src, node) or ""
                if re.search(r"fixed_l\d_mape|ap_mrp_tree_mape", seg, flags=re.IGNORECASE):
                    splicing_lines.append(getattr(node, "lineno", 0))
        if splicing_lines:
            fail_contract(
                self,
                "FABRICATION",
                "F13",
                f"Detected hardcoded curve splicing (IfExp across fixed_l*_mape/ap_mrp_tree_mape) at lines {splicing_lines}.",
            )

        # 2. Require positive JSON key binding to auto_ap_mrp*
        str_lits = [val for _, val in extract_non_docstring_string_literals(src)]
        has_auto_key = any("auto_ap_mrp" in s.lower() for s in str_lits)
        self.assertTrue(
            has_auto_key,
            "[FABRICATION][F13] gen_paper4_figures.py must plot Auto-AP-MRP directly from JSON key 'auto_ap_mrp*'.",
        )

        # 3. Reject hardcoded float-array data curves (>= 5 float literals, including negative
        #    floats, np.array([...]), and variable aliases assigned to literal float arrays)
        def _is_float_literal(expr: ast.AST) -> bool:
            if isinstance(expr, ast.Constant) and isinstance(expr.value, float):
                return True
            if (
                isinstance(expr, ast.UnaryOp)
                and isinstance(expr.op, (ast.USub, ast.UAdd))
                and isinstance(expr.operand, ast.Constant)
                and isinstance(expr.operand.value, float)
            ):
                return True
            return False

        def _count_literal_floats(expr: ast.AST) -> int:
            if isinstance(expr, (ast.List, ast.Tuple)):
                total = 0
                for el in expr.elts:
                    if _is_float_literal(el):
                        total += 1
                    elif isinstance(el, (ast.List, ast.Tuple)):
                        total += _count_literal_floats(el)
                return total
            return 0

        def _is_hardcoded_float_seq(expr: ast.AST) -> bool:
            if isinstance(expr, (ast.List, ast.Tuple)):
                return _count_literal_floats(expr) >= 5
            if isinstance(expr, ast.Call):
                fname = ""
                if isinstance(expr.func, ast.Attribute):
                    fname = expr.func.attr
                elif isinstance(expr.func, ast.Name):
                    fname = expr.func.id
                if fname in ("array", "asarray", "asanyarray", "float64", "float32") and expr.args:
                    return _is_hardcoded_float_seq(expr.args[0])
            return False

        hardcoded_vars: set[str] = set()
        assign_edges: list[tuple[str, str]] = []
        for node in ast.walk(tree):
            if isinstance(node, ast.Assign):
                if _is_hardcoded_float_seq(node.value):
                    for tgt in node.targets:
                        if isinstance(tgt, ast.Name):
                            hardcoded_vars.add(tgt.id)
                elif isinstance(node.value, ast.Name):
                    for tgt in node.targets:
                        if isinstance(tgt, ast.Name):
                            assign_edges.append((tgt.id, node.value.id))
            elif isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name) and node.value is not None:
                if _is_hardcoded_float_seq(node.value):
                    hardcoded_vars.add(node.target.id)
                elif isinstance(node.value, ast.Name):
                    assign_edges.append((node.target.id, node.value.id))

        # Fixed-point alias propagation for hardcoded float-array variables
        changed = True
        while changed:
            changed = False
            for dst, src_name in assign_edges:
                if src_name in hardcoded_vars and dst not in hardcoded_vars:
                    hardcoded_vars.add(dst)
                    changed = True

        coord_plot_methods = {"plot", "bar", "barh", "scatter", "errorbar", "fill_between"}
        plot_methods = coord_plot_methods | {"imshow"}
        hardcoded_calls: list[int] = []
        for node in ast.walk(tree):
            if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute):
                method_name = node.func.attr
                if method_name in plot_methods:
                    data_args: list[ast.AST] = []
                    kw_names = {kw.arg for kw in node.keywords if kw.arg is not None}
                    if method_name == "imshow":
                        data_args.extend(node.args[0:1])
                    elif len(node.args) >= 2:
                        if (
                            method_name == "plot"
                            and len(node.args) == 2
                            and isinstance(node.args[1], ast.Constant)
                            and isinstance(node.args[1].value, str)
                        ):
                            data_args.extend(node.args[0:1])
                        else:
                            data_args.extend(node.args[1:3])
                    elif len(node.args) == 1:
                        if not (kw_names & {"y", "height", "width"}):
                            data_args.extend(node.args[0:1])
                    for kw in node.keywords:
                        if kw.arg in ("y", "height", "width", "yerr", "xerr", "X"):
                            data_args.append(kw.value)
                    for arg in data_args:
                        if _is_hardcoded_float_seq(arg) or (isinstance(arg, ast.Name) and arg.id in hardcoded_vars):
                            hardcoded_calls.append(getattr(node, "lineno", 0))
                            break
        if hardcoded_calls:
            fail_contract(
                self,
                "FABRICATION",
                "F13",
                f"Found hardcoded float data arrays passed to plotting calls at lines {hardcoded_calls}.",
            )

    @e2e_meta(2, ("F12", "F13"))
    def test_t2_no_banned_rainbow_colormaps_and_sequential_ramp_present(self) -> None:
        if not FIG_SCRIPT_PATH.exists():
            fail_contract(self, "MISSING", "F12", f"Figure script missing: {FIG_SCRIPT_PATH}")
        src = FIG_SCRIPT_PATH.read_text(encoding="utf-8")
        tree = ast.parse(src)
        lits = extract_non_docstring_string_literals(src)
        banned_lower = {c.lower(): c for c in BANNED_RAINBOW_CMAPS}
        hits = [(ln, val) for ln, val in lits if val.strip().lower() in banned_lower]
        for node in ast.walk(tree):
            if isinstance(node, ast.Attribute) and node.attr.lower() in banned_lower:
                hits.append((getattr(node, "lineno", 0), node.attr))
        if hits:
            fail_contract(
                self,
                "STYLE",
                "F12",
                f"Banned rainbow/diverging colormap(s) found in gen_paper4_figures.py: {hits}",
            )
        if "imshow" in src or "pcolormesh" in src:
            has_seq = ("LinearSegmentedColormap" in src) or ("ListedColormap" in src)
            self.assertTrue(
                has_seq,
                "[STYLE][F13] Heatmap must use custom SNUPI sequential colormap (LinearSegmentedColormap/ListedColormap).",
            )

    @e2e_meta(2, ("F12",))
    def test_t2_no_banned_traffic_light_colors(self) -> None:
        if not FIG_SCRIPT_PATH.exists():
            fail_contract(self, "MISSING", "F12", f"Figure script missing: {FIG_SCRIPT_PATH}")
        src = FIG_SCRIPT_PATH.read_text(encoding="utf-8")
        lits = extract_non_docstring_string_literals(src)
        banned = {c.lower() for c in BANNED_TRAFFIC_LIGHT_HEX}
        hits = [(ln, val) for ln, val in lits if val.strip().lower() in banned]
        if hits:
            fail_contract(
                self,
                "STYLE",
                "F12",
                f"Banned off-brand traffic-light hex colors found in gen_paper4_figures.py: {hits}",
            )

    @e2e_meta(2, ("F12",))
    def test_t2_complement_yellow_never_paired_with_white_text(self) -> None:
        if not FIG_SCRIPT_PATH.exists():
            fail_contract(self, "MISSING", "F12", f"Figure script missing: {FIG_SCRIPT_PATH}")
        src = FIG_SCRIPT_PATH.read_text(encoding="utf-8")
        tree = ast.parse(src)

        def _direct_dict_entries(expr: ast.AST) -> dict[str, ast.AST] | None:
            if isinstance(expr, ast.Dict):
                out: dict[str, ast.AST] = {}
                for k_node, v_node in zip(expr.keys, expr.values):
                    if isinstance(k_node, ast.Constant) and isinstance(k_node.value, str):
                        out[k_node.value] = v_node
                return out
            if isinstance(expr, ast.Call) and isinstance(expr.func, ast.Name) and expr.func.id == "dict":
                return {kw.arg: kw.value for kw in expr.keywords if kw.arg}
            return None

        def _resolve_strs(
            expr: ast.AST | None,
            s_env: dict[str, set[str]],
            d_env: dict[str, list[dict[str, ast.AST]]],
            depth: int = 0,
        ) -> set[str]:
            if expr is None or depth > 8:
                return set()
            if isinstance(expr, ast.Constant) and isinstance(expr.value, str):
                return {expr.value}
            if isinstance(expr, ast.Name):
                return set(s_env.get(expr.id, ()))
            if isinstance(expr, ast.Subscript) and isinstance(expr.value, ast.Name):
                dmaps = d_env.get(expr.value.id, [])
                if dmaps:
                    key_vals = _resolve_strs(expr.slice, s_env, d_env, depth + 1)
                    out: set[str] = set()
                    for dmap in dmaps:
                        for ks in key_vals:
                            if ks in dmap:
                                out.update(_resolve_strs(dmap[ks], s_env, d_env, depth + 1))
                    return out
            return set()

        def _extract_dict_candidates(
            expr: ast.AST | None,
            d_env: dict[str, list[dict[str, ast.AST]]],
        ) -> list[dict[str, ast.AST]]:
            if expr is None:
                return []
            direct = _direct_dict_entries(expr)
            if direct is not None:
                return [direct]
            if isinstance(expr, ast.Name) and expr.id in d_env:
                return list(d_env[expr.id])
            return []

        def _fork_env(
            s_env: dict[str, set[str]],
            d_env: dict[str, list[dict[str, ast.AST]]],
        ) -> tuple[dict[str, set[str]], dict[str, list[dict[str, ast.AST]]]]:
            return (
                {k: set(v) for k, v in s_env.items()},
                {k: [dict(d) for d in v] for k, v in d_env.items()},
            )

        def _merge_envs(
            envs: list[tuple[dict[str, set[str]], dict[str, list[dict[str, ast.AST]]]]],
        ) -> tuple[dict[str, set[str]], dict[str, list[dict[str, ast.AST]]]]:
            merged_s: dict[str, set[str]] = {}
            merged_d: dict[str, list[dict[str, ast.AST]]] = {}
            for s_e, d_e in envs:
                for k, vals in s_e.items():
                    merged_s.setdefault(k, set()).update(vals)
                for k, dlist in d_e.items():
                    bucket = merged_d.setdefault(k, [])
                    for d in dlist:
                        if d not in bucket:
                            bucket.append(dict(d))
            return merged_s, merged_d

        def _apply_binding(
            target: ast.AST,
            val_node: ast.AST,
            s_env: dict[str, set[str]],
            d_env: dict[str, list[dict[str, ast.AST]]],
        ) -> None:
            if isinstance(target, ast.Name):
                name = target.id
                d_ent = _direct_dict_entries(val_node)
                if d_ent is not None:
                    d_env[name] = [d_ent]
                    s_env.pop(name, None)
                elif isinstance(val_node, ast.Name) and val_node.id in d_env:
                    d_env[name] = [dict(d) for d in d_env[val_node.id]]
                    s_env.pop(name, None)
                else:
                    resolved = _resolve_strs(val_node, s_env, d_env)
                    if resolved:
                        s_env[name] = resolved
                        d_env.pop(name, None)
                    else:
                        s_env.pop(name, None)
                        d_env.pop(name, None)
            elif isinstance(target, ast.Subscript) and isinstance(target.value, ast.Name):
                dname = target.value.id
                if dname in d_env:
                    key_vals = _resolve_strs(target.slice, s_env, d_env)
                    if key_vals:
                        updated: list[dict[str, ast.AST]] = []
                        for d in d_env[dname]:
                            dc = dict(d)
                            for ks in key_vals:
                                dc[ks] = val_node
                            updated.append(dc)
                        d_env[dname] = updated

        # Pre-pass: collect module-level global bindings (excluding function/class bodies)
        # so functions defined above module constants still resolve PAL/color globals.
        mod_raw_assigns: list[tuple[str, ast.AST]] = []

        def _collect_mod_assigns(stmts: list[ast.stmt]) -> None:
            for st in stmts:
                if isinstance(st, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                    continue
                if isinstance(st, ast.Assign):
                    for tgt in st.targets:
                        if isinstance(tgt, ast.Name):
                            mod_raw_assigns.append((tgt.id, st.value))
                elif isinstance(st, ast.AnnAssign) and isinstance(st.target, ast.Name) and st.value is not None:
                    mod_raw_assigns.append((st.target.id, st.value))
                else:
                    for attr in ("body", "orelse", "finalbody"):
                        sub = getattr(st, attr, None)
                        if isinstance(sub, list):
                            _collect_mod_assigns(sub)
                    if isinstance(st, ast.Try):
                        for h in st.handlers:
                            _collect_mod_assigns(h.body)

        _collect_mod_assigns(tree.body)
        mod_globals_s: dict[str, set[str]] = {}
        mod_globals_d: dict[str, list[dict[str, ast.AST]]] = {}
        for _ in range(10):
            progressed = False
            for name, val_node in mod_raw_assigns:
                d_ent = _direct_dict_entries(val_node)
                if d_ent is not None:
                    bucket = mod_globals_d.setdefault(name, [])
                    if d_ent not in bucket:
                        bucket.append(d_ent)
                        progressed = True
                elif isinstance(val_node, ast.Name) and val_node.id in mod_globals_d:
                    bucket = mod_globals_d.setdefault(name, [])
                    for d in mod_globals_d[val_node.id]:
                        if d not in bucket:
                            bucket.append(dict(d))
                            progressed = True
                resolved_set = _resolve_strs(val_node, mod_globals_s, mod_globals_d)
                if resolved_set:
                    cur = mod_globals_s.setdefault(name, set())
                    if not resolved_set.issubset(cur):
                        cur.update(resolved_set)
                        progressed = True
            if not progressed:
                break

        yellow_hex = SNUPI_COMPLEMENT_YELLOW.lower()
        white_tokens = {"#ffffff", "#fff", "white", "w"}
        violations: list[int] = []

        def _check_calls_in_node(
            expr_or_stmt: ast.AST,
            s_env: dict[str, set[str]],
            d_env: dict[str, list[dict[str, ast.AST]]],
        ) -> None:
            for sub in ast.walk(expr_or_stmt):
                if not isinstance(sub, ast.Call):
                    continue
                kw_map = {kw.arg: kw.value for kw in sub.keywords if kw.arg}
                txt_colors = {
                    c.strip().lower()
                    for c in _resolve_strs(
                        kw_map.get("color") or kw_map.get("c") or kw_map.get("textcolor"),
                        s_env,
                        d_env,
                    )
                }
                if not (txt_colors & white_tokens):
                    continue
                # Case 1: text/annotate with bbox facecolor/fc=#FFEE5B and color/c/textcolor=white
                bbox_node = kw_map.get("bbox")
                if bbox_node is not None:
                    matched_yellow = False
                    for bbox_entries in _extract_dict_candidates(bbox_node, d_env):
                        fc_vals: set[str] = set()
                        for fc_key in ("facecolor", "fc"):
                            if fc_key in bbox_entries:
                                fc_vals.update(
                                    c.strip().lower()
                                    for c in _resolve_strs(bbox_entries.get(fc_key), s_env, d_env)
                                )
                        if yellow_hex in fc_vals:
                            violations.append(getattr(sub, "lineno", 0))
                            matched_yellow = True
                            break
                    if matched_yellow:
                        continue
                # Case 2: direct facecolor/fc=#FFEE5B and color/c/textcolor=white in same call
                fc_vals = set()
                for fc_key in ("facecolor", "fc"):
                    if fc_key in kw_map:
                        fc_vals.update(
                            c.strip().lower()
                            for c in _resolve_strs(kw_map.get(fc_key), s_env, d_env)
                        )
                if yellow_hex in fc_vals:
                    violations.append(getattr(sub, "lineno", 0))

        def _walk_stmts(
            stmts: list[ast.stmt],
            s_env: dict[str, set[str]],
            d_env: dict[str, list[dict[str, ast.AST]]],
            in_func: bool = False,
        ) -> tuple[dict[str, set[str]], dict[str, list[dict[str, ast.AST]]]]:
            for st in stmts:
                if isinstance(st, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    for dec in st.decorator_list:
                        _check_calls_in_node(dec, s_env, d_env)
                    fn_s, fn_d = _fork_env(mod_globals_s, mod_globals_d)
                    if in_func:
                        for k, v in s_env.items():
                            fn_s[k] = set(v)
                        for k, v in d_env.items():
                            fn_d[k] = [dict(d) for d in v]
                    _walk_stmts(st.body, fn_s, fn_d, in_func=True)
                elif isinstance(st, ast.ClassDef):
                    cls_s, cls_d = _fork_env(s_env, d_env)
                    _walk_stmts(st.body, cls_s, cls_d, in_func=in_func)
                elif isinstance(st, ast.If):
                    _check_calls_in_node(st.test, s_env, d_env)
                    then_s, then_d = _fork_env(s_env, d_env)
                    then_s, then_d = _walk_stmts(st.body, then_s, then_d, in_func=in_func)
                    else_s, else_d = _fork_env(s_env, d_env)
                    if st.orelse:
                        else_s, else_d = _walk_stmts(st.orelse, else_s, else_d, in_func=in_func)
                    s_env, d_env = _merge_envs([(then_s, then_d), (else_s, else_d)])
                elif isinstance(st, (ast.For, ast.AsyncFor)):
                    _check_calls_in_node(st.iter, s_env, d_env)
                    b_s, b_d = _fork_env(s_env, d_env)
                    b_s, b_d = _walk_stmts(st.body, b_s, b_d, in_func=in_func)
                    o_s, o_d = _fork_env(s_env, d_env)
                    if st.orelse:
                        o_s, o_d = _walk_stmts(st.orelse, o_s, o_d, in_func=in_func)
                    s_env, d_env = _merge_envs([(s_env, d_env), (b_s, b_d), (o_s, o_d)])
                elif isinstance(st, ast.While):
                    _check_calls_in_node(st.test, s_env, d_env)
                    b_s, b_d = _fork_env(s_env, d_env)
                    b_s, b_d = _walk_stmts(st.body, b_s, b_d, in_func=in_func)
                    o_s, o_d = _fork_env(s_env, d_env)
                    if st.orelse:
                        o_s, o_d = _walk_stmts(st.orelse, o_s, o_d, in_func=in_func)
                    s_env, d_env = _merge_envs([(s_env, d_env), (b_s, b_d), (o_s, o_d)])
                elif isinstance(st, (ast.With, ast.AsyncWith)):
                    for item in st.items:
                        _check_calls_in_node(item.context_expr, s_env, d_env)
                    s_env, d_env = _walk_stmts(st.body, s_env, d_env, in_func=in_func)
                elif isinstance(st, ast.Try):
                    branches: list[tuple[dict[str, set[str]], dict[str, list[dict[str, ast.AST]]]]] = []
                    b_s, b_d = _fork_env(s_env, d_env)
                    b_s, b_d = _walk_stmts(st.body, b_s, b_d, in_func=in_func)
                    if st.orelse:
                        b_s, b_d = _walk_stmts(st.orelse, b_s, b_d, in_func=in_func)
                    branches.append((b_s, b_d))
                    for h in st.handlers:
                        h_s, h_d = _fork_env(s_env, d_env)
                        h_s, h_d = _walk_stmts(h.body, h_s, h_d, in_func=in_func)
                        branches.append((h_s, h_d))
                    s_env, d_env = _merge_envs(branches)
                    if st.finalbody:
                        s_env, d_env = _walk_stmts(st.finalbody, s_env, d_env, in_func=in_func)
                elif isinstance(st, ast.Assign):
                    _check_calls_in_node(st.value, s_env, d_env)
                    for tgt in st.targets:
                        _apply_binding(tgt, st.value, s_env, d_env)
                elif isinstance(st, ast.AnnAssign):
                    if st.value is not None:
                        _check_calls_in_node(st.value, s_env, d_env)
                        _apply_binding(st.target, st.value, s_env, d_env)
                else:
                    _check_calls_in_node(st, s_env, d_env)
                    # Handle dict.update(...) mutations on tracked bbox dicts
                    if (
                        isinstance(st, ast.Expr)
                        and isinstance(st.value, ast.Call)
                        and isinstance(st.value.func, ast.Attribute)
                        and st.value.func.attr == "update"
                        and isinstance(st.value.func.value, ast.Name)
                        and st.value.func.value.id in d_env
                    ):
                        dname = st.value.func.value.id
                        patch_entries: dict[str, ast.AST] = {}
                        if st.value.args:
                            d_arg = _direct_dict_entries(st.value.args[0])
                            if d_arg is not None:
                                patch_entries.update(d_arg)
                        for kw in st.value.keywords:
                            if kw.arg:
                                patch_entries[kw.arg] = kw.value
                        if patch_entries:
                            d_env[dname] = [{**d, **patch_entries} for d in d_env[dname]]
            return s_env, d_env

        _walk_stmts(tree.body, {}, {})
        violations = sorted(set(violations))

        if violations:
            fail_contract(
                self,
                "STYLE",
                "F12",
                f"SNUPI contrast violation: #FFEE5B yellow paired with white text at lines {violations} (must use #232833).",
            )

    @e2e_meta(2, ("F12",))
    def test_t2_no_snupi_logo_in_anonymous_paper_figures(self) -> None:
        if not FIG_SCRIPT_PATH.exists():
            fail_contract(self, "MISSING", "F12", f"Figure script missing: {FIG_SCRIPT_PATH}")
        src = FIG_SCRIPT_PATH.read_text(encoding="utf-8")
        tree = ast.parse(src)
        lits = extract_non_docstring_string_literals(src)
        logo_str_rx = re.compile(r"(snupi.*logo|lab.*logo|logo.*\.(png|svg|pdf|jpg))", re.IGNORECASE)
        hits: list[tuple[int, str]] = [(ln, val) for ln, val in lits if logo_str_rx.search(val)]

        # Also inspect AST Name/Attribute/alias usage of OffsetImage / AnnotationBbox paired with logo args
        offset_targets = {"offsetimage", "annotationbbox"}
        offset_aliases: set[str] = set()
        logo_hint_rx = re.compile(r"(logo|snupi|watermark|emblem|brand)", re.IGNORECASE)
        has_offset_symbol = False
        for node in ast.walk(tree):
            if isinstance(node, (ast.Import, ast.ImportFrom)):
                for alias in node.names:
                    if alias.name.split(".")[-1].lower() in offset_targets:
                        has_offset_symbol = True
                        offset_aliases.add((alias.asname or alias.name.split(".")[-1]).lower())
            elif isinstance(node, ast.Name) and node.id.lower() in offset_targets:
                has_offset_symbol = True
            elif isinstance(node, ast.Attribute) and node.attr.lower() in offset_targets:
                has_offset_symbol = True

        # Track variable assignments whose RHS mentions logo assets
        logo_vars: set[str] = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Assign):
                seg = ast.get_source_segment(src, node.value) or ""
                if logo_hint_rx.search(seg):
                    for tgt in node.targets:
                        if isinstance(tgt, ast.Name):
                            logo_vars.add(tgt.id)

        all_offset_names = offset_targets | offset_aliases
        for node in ast.walk(tree):
            if isinstance(node, ast.Call):
                callee = ""
                if isinstance(node.func, ast.Name):
                    callee = node.func.id.lower()
                elif isinstance(node.func, ast.Attribute):
                    callee = node.func.attr.lower()
                if callee in all_offset_names:
                    seg = ast.get_source_segment(src, node) or ""
                    arg_names = {n.id for n in ast.walk(node) if isinstance(n, ast.Name)}
                    if logo_hint_rx.search(seg) or (arg_names & logo_vars):
                        hits.append((getattr(node, "lineno", 0), seg.strip()[:80]))

        if has_offset_symbol and not hits:
            # Check if OffsetImage/AnnotationBbox co-occurs with any logo identifier/string in script
            if any(logo_hint_rx.search(val) for _, val in lits) or logo_vars:
                hits.append((0, "OffsetImage/AnnotationBbox paired with logo reference"))

        if hits:
            fail_contract(
                self,
                "ANONYMITY",
                "F12",
                f"Anonymous review paper figures must NOT embed lab logo assets: {hits}",
            )

    @e2e_meta(2, ("F10", "F11"))
    def test_t2_json_numeric_hygiene_zero_nan_inf_valid_sha256_nonempty(self) -> None:
        if not RESULTS_JSON_PATH.exists():
            fail_contract(self, "MISSING", "F10", f"Results JSON missing: {RESULTS_JSON_PATH}")
        data, fin_errs = load_json_strict_finite(RESULTS_JSON_PATH)
        self.assertEqual(fin_errs, [], f"[HYGIENE][F10] Non-finite numeric JSON constants found: {fin_errs[:8]}")

        # Reject empty lists or empty dicts inside exp_s* experiment sections (and non-empty top-level metadata)
        empties: list[str] = []

        def _check_empty(obj: Any, path: str) -> None:
            if isinstance(obj, dict):
                if len(obj) == 0:
                    empties.append(path)
                for k, v in obj.items():
                    _check_empty(v, f"{path}.{k}")
            elif isinstance(obj, list):
                if len(obj) == 0:
                    empties.append(path)
                for idx, v in enumerate(obj):
                    _check_empty(v, f"{path}[{idx}]")

        self.assertIsInstance(data, dict)
        self.assertGreater(len(data), 0, "[HYGIENE][F10] Results JSON top-level object is empty.")
        for k, v in data.items():
            if str(k).startswith("exp_s"):
                _check_empty(v, f"$.{k}")
        if "metadata" in data and isinstance(data["metadata"], dict) and len(data["metadata"]) == 0:
            empties.append("$.metadata")
        self.assertEqual(empties, [], f"[HYGIENE][F10] Empty dict/list containers in results JSON: {empties[:8]}")

        meta = data.get("metadata")
        if not isinstance(meta, dict) or "source_sha256" not in meta:
            fail_contract(self, "SCHEMA", "F11", "Missing metadata.source_sha256 in results JSON.")
        self.assertRegex(
            str(meta["source_sha256"]),
            r"^[0-9a-fA-F]{64}$",
            f"[HYGIENE][F11] Invalid SHA-256 format: {meta['source_sha256']}",
        )

    @e2e_meta(2, ("F16",))
    def test_t2_zero_middle_dot_in_experiment_json_and_figure_script(self) -> None:
        targets = [EXP_SCRIPT_PATH, RESULTS_JSON_PATH, FIG_SCRIPT_PATH]
        hits: list[str] = []
        for p in targets:
            if p.exists():
                hits.extend(scan_u00b7_in_file(p))
        if hits:
            fail_contract(self, "HYGIENE", "F16", f"Forbidden U+00B7 found in benchmark/figure files: {hits[:8]}")

    @e2e_meta(2, ("F13", "F15"))
    def test_t2_f13_figure_legend_privacy_and_strata_consistency(self) -> None:
        fig4_pdf = FIGURES_DIR / "fig4_multivariate_w2_and_phase_atlas.pdf"
        fig2_pdf = FIGURES_DIR / "fig2_rdp_cadence_and_granularity.pdf"
        if not fig4_pdf.exists() or not fig2_pdf.exists():
            fail_contract(self, "MISSING", "F13", f"Missing figure PDFs: {fig2_pdf}, {fig4_pdf}")
        data, fin_errs = load_json_strict_finite(RESULTS_JSON_PATH)
        self.assertEqual(fin_errs, [], f"[HYGIENE][F13] Non-finite JSON constants: {fin_errs[:4]}")
        act = data.get("metadata", {}).get("active_strata", {})
        if not all(k in act for k in ("L1", "L2", "L3")):
            fail_contract(self, "SCHEMA", "F13", f"metadata.active_strata missing L1/L2/L3: {act}")

        def _pdf_text(p):
            proc = subprocess.run(["pdftotext", str(p), "-"], capture_output=True, text=True, check=True)
            return proc.stdout

        txt4 = _pdf_text(fig4_pdf)
        if "Naive (DP)" in txt4:
            fail_contract(
                self, "FABRICATION", "F13",
                "fig4_multivariate_w2_and_phase_atlas.pdf mislabels non-DP naive reference as 'Naive (DP)'",
            )
        if "Naive (No DP)" not in txt4:
            fail_contract(
                self, "CONTRACT", "F13",
                "fig4_multivariate_w2_and_phase_atlas.pdf must label non-DP naive reference as 'Naive (No DP)'",
            )

        txt2 = _pdf_text(fig2_pdf)
        for forbidden_nom in ("Fixed L2 (80)", "Fixed L3 (320)"):
            if forbidden_nom in txt2:
                fail_contract(
                    self, "CONSISTENCY", "F13",
                    f"fig2_rdp_cadence_and_granularity.pdf uses nominal label {forbidden_nom!r} conflicting with Table 2 active strata {act}",
                )
        for lvl in ("L1", "L2", "L3"):
            expected_lbl = f"Fixed {lvl} ({act[lvl]})"
            if expected_lbl not in txt2:
                fail_contract(
                    self, "CONSISTENCY", "F13",
                    f"fig2_rdp_cadence_and_granularity.pdf missing active strata legend label {expected_lbl!r}",
                )


class TestTier2ManuscriptBibTeXAndHygieneBoundary(unittest.TestCase):
    """Tier 2 Group C: Manuscript Log, Proof Completeness, Wording, BibTeX & Voice Boundaries (F14-F16, F18, 6 tests)."""

    @e2e_meta(2, ("F15",))
    def test_t2_f15_main_log_zero_undefined_citations_and_refs(self) -> None:
        if not MAIN_LOG_PATH.exists():
            fail_contract(self, "MISSING", "F15", f"LaTeX log file missing: {MAIN_LOG_PATH}")
        log_text = MAIN_LOG_PATH.read_text(encoding="utf-8", errors="replace")
        bad_patterns = [
            (r"Citation\s+`[^']+'\s+on page\s+\d+\s+undefined", "Undefined citation"),
            (r"Reference\s+`[^']+'\s+on page\s+\d+\s+undefined", "Undefined reference"),
            (r"There were undefined (?:references|citations)", "Undefined refs/citations summary"),
            (r"Label\(s\) may have changed", "Unconverged LaTeX labels (rerun pdflatex)"),
            (r"LaTeX Warning: Label `[^']+' multiply defined", "Multiply defined label"),
        ]
        issues: list[str] = []
        for pat, desc in bad_patterns:
            m = re.search(pat, log_text)
            if m:
                issues.append(f"{desc}: {m.group(0)}")
        if MAIN_BLG_PATH.exists():
            blg_text = MAIN_BLG_PATH.read_text(encoding="utf-8", errors="replace")
            if re.search(r"I didn't find a database entry for", blg_text):
                issues.append("BibTeX missing database entry in main.blg")
        if MAIN_TEX_PATH.exists():
            tex = strip_tex_comments(load_full_tex_source(MAIN_TEX_PATH))
            if re.search(r"\[\?\]|\?\?", tex):
                issues.append("Literal '??' or '[?]' found in main.tex")
        if issues:
            fail_contract(self, "LATEX", "F15", f"LaTeX/BibTeX log/source integrity issues: {issues}")

    @e2e_meta(2, ("F14",))
    def test_t2_f14_proof_completeness_and_zero_placeholders(self) -> None:
        if not MAIN_TEX_PATH.exists():
            fail_contract(self, "MISSING", "F14", f"main.tex missing: {MAIN_TEX_PATH}")
        tex = strip_tex_comments(load_full_tex_source(MAIN_TEX_PATH))
        n_theorems = len(re.findall(r"\\begin\{theorem\}", tex))
        proofs = re.findall(r"\\begin\{proof\}(?:\[[^\]]*\])?(.*?)\\end\{proof\}", tex, flags=re.DOTALL)

        required_proofs = max(5, n_theorems)
        self.assertGreaterEqual(
            len(proofs),
            required_proofs,
            f"[CONTRACT][F14] Expected >= {required_proofs} complete \\begin{{proof}} environments, found {len(proofs)}.",
        )
        short_proofs = [
            idx + 1
            for idx, body in enumerate(proofs)
            if len(re.sub(r"\s+", "", body)) < 150
        ]
        self.assertEqual(
            short_proofs,
            [],
            f"[CONTRACT][F14] Trivial/incomplete proofs (<150 non-whitespace chars) at indices {short_proofs}.",
        )
        placeholder_rx = re.compile(r"\b(TODO|TBD|FIXME|XXX)\b|proof\s+omitted|\?\?", re.IGNORECASE)
        matches = placeholder_rx.findall(tex)
        self.assertEqual(
            matches,
            [],
            f"[CONTRACT][F14] Unfinished proof/text placeholders found in main.tex: {matches[:6]}",
        )

    @e2e_meta(2, ("F16",))
    def test_t2_f16_u00b7_boundary_bytes_comments_and_json_strings(self) -> None:
        # 1. In-memory self-verification of scanner across comments, JSON \u00b7 escape,
        #    \textperiodcentered, and negative control (\cdot must NOT trigger).
        py_comment = f"# comment with {MIDDLE_DOT_CHAR}\n".encode("utf-8")
        tex_comment = f"% tex comment {MIDDLE_DOT_CHAR}\n".encode("utf-8")
        json_escaped = b'{"label": "a \\u00b7 b"}'
        tex_macro = rb"Use \textperiodcentered here."
        tex_cdot_ok = rb"$\alpha \cdot \beta = 1$"

        self.assertGreater(len(scan_u00b7_in_bytes(py_comment, "mem.py")), 0)
        self.assertGreater(len(scan_u00b7_in_bytes(tex_comment, "mem.tex", is_tex=True)), 0)
        self.assertGreater(len(scan_u00b7_in_bytes(json_escaped, "mem.json", is_json=True)), 0)
        self.assertGreater(len(scan_u00b7_in_bytes(tex_macro, "mem2.tex", is_tex=True)), 0)
        self.assertEqual(scan_u00b7_in_bytes(tex_cdot_ok, "mem3.tex", is_tex=True), [])

        # 2. Full Paper 4 repository scan (bytes + decoded JSON + TeX macros)
        hits: list[str] = []
        for path in iter_paper4_hygiene_files():
            hits.extend(scan_u00b7_in_file(path))
        if hits:
            fail_contract(self, "HYGIENE", "F16", f"U+00B7 boundary scan violations: {hits[:8]}")

    @e2e_meta(2, ("F15",))
    def test_t2_f15_honest_synthetic_population_wording_boundary(self) -> None:
        banned_rx = re.compile(
            r"real\s+adult\s+korean\s+microdata|"
            r"4\.39m\s+real\s+(?:adult|korean)|"
            r"real\s+korean\s+(?:adult\s+)?microdata\s+records",
            re.IGNORECASE,
        )
        violations: list[str] = []
        for p in (MAIN_TEX_PATH, EXP_SCRIPT_PATH):
            if p.exists():
                txt = p.read_text(encoding="utf-8", errors="replace")
                if p.suffix == ".tex":
                    txt = strip_tex_comments(txt)
                for m in banned_rx.finditer(txt):
                    violations.append(f"{p.name}: '{m.group(0)}'")
        if violations:
            fail_contract(
                self,
                "INTEGRITY",
                "F15",
                f"Overclaimed 'real microdata' wording found (must honestly describe census-grounded synthetic population): {violations}",
            )

        if not MAIN_TEX_PATH.exists():
            fail_contract(self, "MISSING", "F15", f"main.tex missing: {MAIN_TEX_PATH}")
        tex = strip_tex_comments(load_full_tex_source(MAIN_TEX_PATH))
        has_synthetic = bool(re.search(r"synthetic", tex, flags=re.IGNORECASE))
        has_grounded = bool(re.search(r"census-grounded|kosis|monte\s+carlo", tex, flags=re.IGNORECASE))
        self.assertTrue(
            has_synthetic and has_grounded,
            "[INTEGRITY][F15] main.tex must explicitly describe the adult pool as a census-grounded/KOSIS synthetic population.",
        )

    @e2e_meta(2, ("F15",))
    def test_t2_f15_bibtex_syntax_and_field_completeness_boundary(self) -> None:
        if not REFS_BIB_PATH.exists():
            fail_contract(self, "MISSING", "F15", f"references.bib missing: {REFS_BIB_PATH}")
        bib_text = REFS_BIB_PATH.read_text(encoding="utf-8")
        entries, dupes = parse_bibtex_entries(bib_text)
        self.assertEqual(dupes, [], f"[BIBTEX][F15] Duplicate keys: {dupes}")
        self.assertGreater(len(entries), 0, "[BIBTEX][F15] references.bib parsed 0 entries")

        errors: list[str] = []
        for key, fields in entries.items():
            if not fields.get("_balanced", False):
                errors.append(f"{key}: unbalanced braces")
            etype = str(fields.get("_type", "")).lower()
            if etype in ("book", "proceedings", "misc", "manual", "techreport"):
                auth_val = ""
                for cand in ("author", "editor", "organization", "institution"):
                    v = str(fields.get(cand, "")).strip()
                    if v:
                        auth_val = v
                        break
                if not auth_val:
                    errors.append(f"{key}: missing 'author' (or editor/organization/institution)")
                elif re.search(r"\b(TODO|TBD|FIXME)\b", auth_val, flags=re.IGNORECASE):
                    errors.append(f"{key}: placeholder in authorship field: {auth_val}")
            else:
                auth_val = str(fields.get("author", "")).strip()
                if not auth_val:
                    errors.append(f"{key}: missing 'author'")
                elif re.search(r"\b(TODO|TBD|FIXME)\b", auth_val, flags=re.IGNORECASE):
                    errors.append(f"{key}: placeholder in 'author': {auth_val}")
            for req in ("title", "year"):
                val = str(fields.get(req, "")).strip()
                if not val:
                    errors.append(f"{key}: missing '{req}'")
                elif re.search(r"\b(TODO|TBD|FIXME)\b", val, flags=re.IGNORECASE):
                    errors.append(f"{key}: placeholder in '{req}': {val}")
            year_str = str(fields.get("year", "")).strip()
            ym = re.search(r"(19\d{2}|20\d{2})", year_str)
            if not ym:
                errors.append(f"{key}: invalid year '{year_str}'")
            else:
                yr = int(ym.group(1))
                if not (1950 <= yr <= 2027):
                    errors.append(f"{key}: out-of-range year {yr}")

        if errors:
            fail_contract(self, "BIBTEX", "F15", f"BibTeX syntax/field completeness errors: {errors[:10]}")

    @e2e_meta(2, ("F18",))
    def test_t2_f18_em_dash_density_bold_bullets_and_prose_ratio(self) -> None:
        if not MAIN_TEX_PATH.exists():
            fail_contract(self, "MISSING", "F18", f"main.tex missing: {MAIN_TEX_PATH}")
        raw_tex = load_full_tex_source(MAIN_TEX_PATH)
        main_body_tex = extract_main_body_tex(raw_tex)
        main_prose = extract_latex_prose(main_body_tex)
        issues: list[str] = []

        # 1. Em-dash density in main-body prose (--- and Unicode U+2014)
        words = re.findall(r"[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*", main_prose)
        word_count = max(len(words), 1)
        em_dashes = len(re.findall(r"(?<!-)---(?!-)|\u2014", main_prose))
        em_density = 1000.0 * em_dashes / word_count
        if em_density > 2.5 or em_dashes > 8:
            issues.append(
                f"em-dash overuse in main body: {em_dashes} em-dashes across {word_count} prose words "
                f"({em_density:.2f}/1k words; limits <= 2.5/1k and <= 8 total)"
            )

        # 2. Repetitive bold-lead bullet lists in main body (allow at most 1 compact contributions list)
        list_blocks = re.findall(
            r"\\begin\{(itemize|enumerate)\}(.*?)\\end\{\1\}",
            main_body_tex,
            flags=re.DOTALL,
        )
        bold_lead_lists = 0
        for _, blk in list_blocks:
            bold_items = re.findall(
                r"\\item(?:\s*\[[^\]]*\])?\s*\\(?:textbf|emph)\{",
                blk,
            )
            if len(bold_items) >= 3:
                bold_lead_lists += 1
        if bold_lead_lists > 1:
            issues.append(
                f"found {bold_lead_lists} repetitive bold-lead bullet lists (>=3 bold/emph items) in main body (max 1 allowed)"
            )

        # 3. Prose-to-bullet sanity in main body
        total_items = len(re.findall(r"\\item\b", main_body_tex))
        sentences = [s for s in re.split(r"[.!?]+(?:\s+|$)", main_prose) if len(s.split()) >= 4]
        n_sentences = max(len(sentences), 1)
        item_ratio = total_items / n_sentences
        if item_ratio >= 0.15 and total_items > 18:
            issues.append(
                f"excessive bullet density in main body: {total_items} \\item entries across {n_sentences} sentences "
                f"({item_ratio:.1%}; must be < 15% or <= 18 items)"
            )

        # 4. Zero breathless superlative adverbs in main-body prose
        for label, pat in BREATHLESS_SUPERLATIVE_PATTERNS:
            found = re.findall(pat, main_prose, flags=re.IGNORECASE)
            if found:
                issues.append(f"breathless superlative '{label}' (x{len(found)})")

        # 5. Zero prose exclamation marks (math / LaTeX \! / color!45 / snupi_indigo!10 already stripped)
        excl = count_prose_exclamation_marks(main_prose)
        if excl > 0:
            issues.append(f"found {excl} exclamation mark(s) in prose (avoid artificial dramatic emphasis)")

        if issues:
            fail_contract(self, "AI-VOICE", "F18", "; ".join(issues))


if __name__ == "__main__":
    unittest.main()
