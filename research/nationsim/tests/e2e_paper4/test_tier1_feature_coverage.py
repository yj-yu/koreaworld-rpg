"""Tier 1 E2E Tests: Feature Coverage across F1-F16, F18 (32 tests).

Every test is opaque-box and requirement-driven from PROJECT.md and TEST_INFRA.md.
Missing M1-M4 symbols, kwargs, JSON keys, or LaTeX elements fail cleanly with
structured [CONTRACT]/[SCHEMA]/[HYGIENE] diagnostics (never unhandled ERRORs).
"""

from __future__ import annotations

import ast
import inspect
import json
import math
import re
import shutil
import subprocess
import unittest
import zipfile
from typing import Any

import numpy as np

from nationsim.tests.e2e_paper4.helpers import (
    BANNED_AI_CLICHE_PATTERNS,
    CANONICAL_EXP_KEYS,
    DOMAIN_KEYWORD_GROUPS,
    FIG_SCRIPT_PATH,
    FIGURES_DIR,
    MAIN_TEX_PATH,
    OVERLEAF_ZIP_PATH,
    PAPER_PDF_PATH,
    REFS_BIB_PATH,
    RESULTS_JSON_PATH,
    ROBOTIC_SIGNPOST_PATTERNS,
    SNUPI_CORE_PALETTE,
    UNIT_TEST_PATH,
    call_with_mapped_kwargs,
    collect_matching_metrics,
    e2e_meta,
    extract_auto_depth,
    extract_debias,
    extract_eps,
    extract_estimate,
    extract_latex_prose,
    extract_mv,
    extract_allocation_probs,
    fail_contract,
    invoke_svt_step,
    iter_paper4_hygiene_files,
    load_full_tex_source,
    load_json_strict_finite,
    load_module_or_fail,
    make_3level_hierarchy,
    make_playdata_record,
    make_skewed_playdata_batch,
    parse_bibtex_entries,
    parse_latex_tabular_spec_and_body,
    require_attr,
    require_param,
    scan_u00b7_in_file,
    strip_tex_comments,
)


class TestTier1CoreDPAndNationSim(unittest.TestCase):
    """Tier 1 Group A: Core Strict-DP Algorithms & NationSim Wiring (F1-F8, 18 tests)."""

    @e2e_meta(1, ("F1",))
    def test_t1_f1_strict_dp_public_api_execution(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F1")
        ah = require_attr(self, mod, "AdaptiveHierarchicalMRP", "F1")
        cb = require_attr(self, mod, "CoVerifiedBTRMRP", "F1")
        pdl = require_attr(self, mod, "PerformativeDebiasedLoop", "F1")
        mv = require_attr(self, mod, "MultivariateCovarianceMRP", "F1")

        data = make_3level_hierarchy(n=400, seed=101)
        rng = np.random.default_rng(101)

        est_fixed = extract_estimate(
            call_with_mapped_kwargs(
                ah.estimate_fixed_level,
                {
                    "y": data["y"],
                    "strata": data["s2"],
                    "weights": data["w2"],
                    "prior_mean": data["prior_mean"],
                    "n_strata": data["n_l2"],
                    "sigma_dp": 2.0,
                    "rng": rng,
                },
            )
        )
        est_hier = extract_estimate(
            call_with_mapped_kwargs(
                ah.estimate_hierarchical,
                {
                    "y": data["y"],
                    "s1": data["s1"],
                    "s2": data["s2"],
                    "s3": data["s3"],
                    "w1": data["w1"],
                    "w2": data["w2"],
                    "w3": data["w3"],
                    "p21": data["p21"],
                    "p32": data["p32"],
                    "n_l1": data["n_l1"],
                    "n_l2": data["n_l2"],
                    "prior_mean": data["prior_mean"],
                    "sigma_dp": 2.0,
                    "rng": rng,
                },
            )
        )
        est_cv = extract_estimate(
            call_with_mapped_kwargs(
                cb.estimate,
                {
                    "y": data["y"],
                    "strata": data["s2"],
                    "weights": data["w2"],
                    "prior_mean": data["prior_mean"],
                    "p0_gamer": data["w2"],
                    "sigma_dp": 2.0,
                    "rng": rng,
                },
            )
        )
        delta_ae = extract_estimate(
            call_with_mapped_kwargs(
                pdl.estimate_delta_eco_dp,
                {
                    "y_virtual_ae": data["y"][:60],
                    "y_real_ae": np.clip(data["y"][:60] + 0.05, 0.0, 1.0),
                    "sigma_ae": 1.5,
                    "rng": rng,
                },
            )
        )
        Y = np.column_stack([data["y"], np.clip(1.0 - data["y"] + 0.05, 0.0, 1.0)])
        mu, cov = extract_mv(
            call_with_mapped_kwargs(
                mv.fit_multivariate_mrp,
                {
                    "Y": Y,
                    "strata": data["s1"],
                    "weights": data["w1"],
                    "prior_mu": np.array([0.5, 0.5]),
                    "prior_cov": 0.05 * np.eye(2),
                    "sigma_dp": 2.0,
                    "rng": rng,
                },
            )
        )
        for name, val in [
            ("estimate_fixed_level", est_fixed),
            ("estimate_hierarchical", est_hier),
            ("CoVerifiedBTRMRP.estimate", est_cv),
            ("estimate_delta_eco_dp", delta_ae),
        ]:
            self.assertTrue(math.isfinite(val), f"[CONTRACT][F1] {name} returned non-finite {val}")
        self.assertEqual(mu.shape, (2,))
        self.assertEqual(cov.shape, (2, 2))
        self.assertTrue(np.all(np.isfinite(mu)) and np.all(np.isfinite(cov)))

    @e2e_meta(1, ("F1",))
    def test_t1_f1_auto_depth_accepts_public_n_plan(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F1")
        ah = require_attr(self, mod, "AdaptiveHierarchicalMRP", "F1")
        fn = require_attr(self, ah, "estimate_auto_depth", "F1")
        require_param(
            self,
            fn,
            "n_plan",
            "F1",
            hint="Strict add/remove DP Auto-AP-MRP must accept public n_plan instead of branching on raw len(y)",
        )
        data = make_3level_hierarchy(n=300, seed=102)
        res = call_with_mapped_kwargs(
            fn,
            {
                "y": data["y"],
                "s1": data["s1"],
                "s2": data["s2"],
                "s3": data["s3"],
                "w1": data["w1"],
                "w2": data["w2"],
                "w3": data["w3"],
                "p21": data["p21"],
                "p32": data["p32"],
                "prior_mean": data["prior_mean"],
                "eps_public": 1.0,
                "n_plan": 50000,
                "sigma_dp": 2.0,
                "rng": np.random.default_rng(102),
            },
        )
        est, lvl = extract_auto_depth(res)
        self.assertTrue(math.isfinite(est), f"[CONTRACT][F1] estimate_auto_depth returned non-finite {est}")
        self.assertTrue(len(lvl) > 0, "[CONTRACT][F1] estimate_auto_depth returned empty level label")

    @e2e_meta(1, ("F2",))
    def test_t1_f2_hierarchical_eb_accuracy_and_eta_cap_param(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F2")
        ah = require_attr(self, mod, "AdaptiveHierarchicalMRP", "F2")
        pdl = require_attr(self, mod, "PerformativeDebiasedLoop", "F2")
        debias_fn = require_attr(self, pdl, "identify_conformity_and_debias", "F2")

        data = make_3level_hierarchy(n=1200, seed=103)
        est = extract_estimate(
            call_with_mapped_kwargs(
                ah.estimate_hierarchical,
                {
                    "y": data["y"],
                    "s1": data["s1"],
                    "s2": data["s2"],
                    "s3": data["s3"],
                    "w1": data["w1"],
                    "w2": data["w2"],
                    "w3": data["w3"],
                    "p21": data["p21"],
                    "p32": data["p32"],
                    "n_l1": data["n_l1"],
                    "n_l2": data["n_l2"],
                    "prior_mean": data["prior_mean"],
                    "sigma_dp": 0.0,
                    "rng": np.random.default_rng(103),
                },
            )
        )
        naive = float(np.mean(data["y"]))
        err_mrp = abs(est - data["true_phi"])
        err_naive = abs(naive - data["true_phi"])
        self.assertLess(
            err_mrp,
            err_naive,
            f"[MATH][F2] Non-DP hierarchical MRP err ({err_mrp:.4f}) should beat skewed naive mean err ({err_naive:.4f})",
        )

        # Contract requirement: eta_cap must be parameterized (not hardcoded 0.72)
        require_param(
            self,
            debias_fn,
            "eta_cap",
            "F2",
            hint="PerformativeDebiasedLoop.identify_conformity_and_debias must parameterize eta_cap",
        )
        _, eta_85 = extract_debias(
            call_with_mapped_kwargs(
                debias_fn,
                {
                    "phi_treat_mrp": 0.65,
                    "theta_t": 0.70,
                    "y_ctrl_lo": np.full(1500, 0.20),
                    "y_ctrl_hi": np.full(1500, 0.90),
                    "theta_lo": 0.15,
                    "theta_hi": 0.95,
                    "shrink_n": 5.0,
                    "eta_cap": 0.85,
                    "sigma_dp_ctrl": 0.0,
                },
            )
        )
        self.assertGreater(
            eta_85,
            0.73,
            f"[CONTRACT][F2] With eta_cap=0.85 and strong conformity (~0.875), eta_hat ({eta_85:.4f}) should exceed old 0.72 cap",
        )
        self.assertLessEqual(eta_85, 0.85 + 1e-9)

    @e2e_meta(1, ("F2",))
    def test_t1_f2_multivariate_upper_tri_sensitivity_contract(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F2")
        mv = require_attr(self, mod, "MultivariateCovarianceMRP", "F2")
        w2_fn = require_attr(self, mv, "gaussian_w2", "F2")
        fit_fn = require_attr(self, mv, "fit_multivariate_mrp", "F2")

        # Verify gaussian_w2 basic metric properties
        mu0 = np.array([0.4, 0.6, 0.5])
        cov0 = np.array([[0.04, 0.01, 0.0], [0.01, 0.05, 0.01], [0.0, 0.01, 0.03]])
        self.assertAlmostEqual(float(w2_fn(mu0, cov0, mu0, cov0)), 0.0, places=6)
        w2_shift = float(w2_fn(mu0, cov0, mu0 + np.array([0.1, 0.0, 0.0]), cov0))
        self.assertAlmostEqual(w2_shift, 0.1, places=4)

        # Verify symmetric SPD output at d=4 under DP
        rng = np.random.default_rng(104)
        n, d = 500, 4
        strata = rng.integers(0, 4, size=n)
        weights = np.full(4, 0.25)
        Y = np.clip(0.5 + rng.normal(0.0, 0.12, size=(n, d)), 0.0, 1.0)
        res = call_with_mapped_kwargs(
            fit_fn,
            {
                "Y": Y,
                "strata": strata,
                "weights": weights,
                "prior_mu": np.full(d, 0.5),
                "prior_cov": 0.02 * np.eye(d),
                "sigma_dp": 1.5,
                "rng": np.random.default_rng(105),
            },
        )
        mu, cov = extract_mv(res)
        self.assertEqual(mu.shape, (d,))
        self.assertEqual(cov.shape, (d, d))
        self.assertTrue(np.allclose(cov, cov.T, atol=1e-7), "[MATH][F2] Covariance matrix not symmetric")
        eigs = np.linalg.eigvalsh(cov)
        self.assertTrue(np.all(eigs > 0.0), f"[MATH][F2] Covariance not SPD: min eig={eigs.min()}")

        # If metadata reports cov sensitivity, verify tight upper-tri bound 0.25*sqrt(d*(d+1)/2)
        if isinstance(res, dict):
            for k in ("sens_cov", "cov_sensitivity", "sensitivity_cov"):
                if k in res:
                    expected = 0.25 * math.sqrt(d * (d + 1) / 2.0)
                    self.assertLessEqual(
                        float(res[k]),
                        expected + 1e-6,
                        f"[MATH][F2] Reported {k}={res[k]} exceeds tight upper-tri sensitivity {expected:.4f}",
                    )

    @e2e_meta(1, ("F2",))
    def test_t1_f2_multiscale_trait_eb_generalization(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F2")
        ah = require_attr(self, mod, "AdaptiveHierarchicalMRP", "F2")

        sig_h = inspect.signature(ah.estimate_hierarchical)
        has_eb_param = any(
            p in sig_h.parameters
            for p in ("adaptive_eb", "obs_var", "tau_sq_levels", "eb_scale", "tau_mode")
        )
        self.assertTrue(
            has_eb_param,
            f"[CONTRACT][F2] estimate_hierarchical must expose data-adaptive EB variance scaling params; found {list(sig_h.parameters.keys())}",
        )

        # Evaluate across two distinct multi-domain variance scales in [0, 1]:
        # (a) wide binary/macro trait spanning [0.05, 0.95], (b) narrow energy/mobility trait in [0.42, 0.58]
        for label, scale, offset in [("wide_domain", 0.90, 0.05), ("narrow_domain", 0.16, 0.42)]:
            data = make_3level_hierarchy(n=1200, seed=105, scale=scale, offset=offset)
            est = extract_estimate(
                call_with_mapped_kwargs(
                    ah.estimate_hierarchical,
                    {
                        "y": np.clip(data["y"], 0.0, 1.0),
                        "s1": data["s1"],
                        "s2": data["s2"],
                        "s3": data["s3"],
                        "w1": data["w1"],
                        "w2": data["w2"],
                        "w3": data["w3"],
                        "p21": data["p21"],
                        "p32": data["p32"],
                        "n_l1": data["n_l1"],
                        "n_l2": data["n_l2"],
                        "prior_mean": data["prior_mean"],
                        "sigma_dp": 0.0,
                        "adaptive_eb": True,
                        "rng": np.random.default_rng(105),
                    },
                )
            )
            naive = float(np.mean(np.clip(data["y"], 0.0, 1.0)))
            self.assertTrue(math.isfinite(est), f"[MATH][F2] ({label}) non-finite estimate")
            self.assertLess(
                abs(est - data["true_phi"]),
                abs(naive - data["true_phi"]),
                f"[MATH][F2] ({label}) adaptive_eb hierarchical MRP err ({abs(est - data['true_phi']):.4f}) "
                f"should beat skewed naive mean err ({abs(naive - data['true_phi']):.4f})",
            )

    @e2e_meta(1, ("F3",))
    def test_t1_f3_rdp_and_analytic_gaussian_accounting(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F3")
        acc = require_attr(self, mod, "RenyiDPAccountant", "F3")
        eps_fn = require_attr(self, acc, "eps_from_sigma", "F3")
        cal_fn = require_attr(self, acc, "calibrate_sigma", "F3")

        require_param(
            self,
            eps_fn,
            "method",
            "F3",
            hint="eps_from_sigma must support method='rdp' and method='analytic_gaussian'/'gdp'",
        )
        require_param(
            self,
            cal_fn,
            "method",
            "F3",
            hint="calibrate_sigma must support method='rdp' and method='analytic_gaussian'/'gdp'",
        )

        sig_rdp = float(cal_fn(eps_total=2.0, n_epochs=5, delta=1e-5, sensitivity=1.0, method="rdp"))
        sig_ana = float(cal_fn(eps_total=2.0, n_epochs=5, delta=1e-5, sensitivity=1.0, method="analytic_gaussian"))
        self.assertTrue(math.isfinite(sig_rdp) and sig_rdp > 0.0)
        self.assertTrue(math.isfinite(sig_ana) and sig_ana > 0.0)
        # Analytic Gaussian / GDP must be at least as tight as Mironov RDP
        self.assertLessEqual(
            sig_ana,
            sig_rdp + 1e-6,
            f"[MATH][F3] Analytic Gaussian sigma ({sig_ana:.4f}) should be <= Mironov RDP sigma ({sig_rdp:.4f})",
        )

        # Round-trip calibration check
        eps_rdp_rt = extract_eps(eps_fn(sig_rdp, n_epochs=5, delta=1e-5, sensitivity=1.0, method="rdp"))
        eps_ana_rt = extract_eps(eps_fn(sig_ana, n_epochs=5, delta=1e-5, sensitivity=1.0, method="analytic_gaussian"))
        self.assertAlmostEqual(eps_rdp_rt, 2.0, delta=0.05)
        self.assertAlmostEqual(eps_ana_rt, 2.0, delta=0.05)

    @e2e_meta(1, ("F3",))
    def test_t1_f3_unified_cadence_theory_contract(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F3")
        acc = require_attr(self, mod, "RenyiDPAccountant", "F3")
        fn = require_attr(self, acc, "optimal_cadence_theory", "F3")

        for pname in ("p_z", "delta_z", "ema_lambda", "contribution_model"):
            require_param(
                self,
                fn,
                pname,
                "F3",
                hint="Unified Cadence Law must reconcile p_z, delta_z, ema_lambda, and contribution_model",
            )

        t_rep = float(
            fn(
                delta_shift=0.015,
                n_tot=100000.0,
                eps_total=2.0,
                m_mismatch=120.0,
                delta=1e-5,
                p_z=0.80,
                delta_z=0.5,
                ema_lambda=1.0,
                contribution_model="repeated_play",
            )
        )
        t_par = float(
            fn(
                delta_shift=0.015,
                n_tot=100000.0,
                eps_total=2.0,
                m_mismatch=120.0,
                delta=1e-5,
                p_z=0.80,
                delta_z=0.5,
                ema_lambda=1.0,
                contribution_model="parallel",
            )
        )
        self.assertTrue(math.isfinite(t_rep) and t_rep > 0.0)
        self.assertTrue(math.isfinite(t_par) and t_par > 0.0)
        # Parallel disjoint users incur no multi-epoch composition penalty -> higher optimal cadence
        self.assertGreater(
            t_par,
            t_rep,
            f"[MATH][F3] Parallel contribution model cadence ({t_par:.2f}) should exceed repeated_play ({t_rep:.2f})",
        )

    @e2e_meta(1, ("F4",))
    def test_t1_f4_svt_cadence_controller_contract(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F4")
        cls = require_attr(
            self,
            mod,
            "SVTCadenceController",
            "F4",
            hint="Event-triggered DP AboveThreshold drift controller",
        )
        # Instantiate with reasonable defaults / documented budget split
        sig = inspect.signature(cls.__init__)
        init_kwargs: dict[str, Any] = {}
        for k, val in [
            ("eps_total", 2.0),
            ("eps_svt", 0.4),
            ("delta", 1e-5),
            ("threshold", 0.05),
            ("max_triggers", 3),
            ("c_max", 3),
            ("sensitivity", 0.01),
            ("svt_frac", 0.2),
            ("rng", np.random.default_rng(106)),
        ]:
            if k in sig.parameters:
                init_kwargs[k] = val
        ctrl = cls(**init_kwargs)
        try:
            triggered, _ = invoke_svt_step(
                ctrl,
                drift_val=0.0,
                y=np.full(400, 0.45, dtype=float),
                ref_value=0.45,
                rng=np.random.default_rng(107),
            )
        except Exception as exc:
            fail_contract(self, "CONTRACT", "F4", f"SVTCadenceController trigger invocation failed: {exc}")
        self.assertIsInstance(
            triggered,
            (bool, np.bool_),
            f"[CONTRACT][F4] SVTCadenceController trigger output must be bool, got {type(triggered).__name__}",
        )

    @e2e_meta(1, ("F5",))
    def test_t1_f5_dps_rc_dt_poststratified_control_and_ae(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F5")
        pdl = require_attr(self, mod, "PerformativeDebiasedLoop", "F5")
        ae_fn = require_attr(self, pdl, "estimate_delta_eco_dp", "F5")
        deb_fn = require_attr(self, pdl, "identify_conformity_and_debias", "F5")

        require_param(self, ae_fn, "strata_ae", "F5", hint="DPS-RC-DT Alter-Ego post-stratification")
        require_param(self, ae_fn, "weights", "F5", hint="DPS-RC-DT Alter-Ego KOSIS weights")
        require_param(self, deb_fn, "strata_lo", "F5", hint="DPS-RC-DT Control-Lo post-stratification")
        require_param(self, deb_fn, "strata_hi", "F5", hint="DPS-RC-DT Control-Hi post-stratification")
        require_param(self, deb_fn, "weights", "F5", hint="DPS-RC-DT Control KOSIS weights")

        # Heterogeneous Simpson scenario: stratum 0 (high gamer share, low eta=0.1, phi*=0.3),
        # stratum 1 (low gamer share, high eta=0.7, phi*=0.8)
        rng = np.random.default_rng(108)
        w = np.array([0.4, 0.6])
        theta_t, theta_lo, theta_hi = 0.75, 0.20, 0.85
        phi_c = np.array([0.30, 0.80])
        eta_c = np.array([0.10, 0.70])

        # Gamer skew: 80% stratum 0, 20% stratum 1
        s_lo = rng.choice(2, size=600, p=[0.8, 0.2])
        s_hi = rng.choice(2, size=600, p=[0.8, 0.2])
        y_lo = np.clip((1.0 - eta_c[s_lo]) * phi_c[s_lo] + eta_c[s_lo] * theta_lo + rng.normal(0, 0.02, 600), 0, 1)
        y_hi = np.clip((1.0 - eta_c[s_hi]) * phi_c[s_hi] + eta_c[s_hi] * theta_hi + rng.normal(0, 0.02, 600), 0, 1)

        phi_treat_true = float(np.dot(w, (1.0 - eta_c) * phi_c + eta_c * theta_t))
        true_phi = float(np.dot(w, phi_c))

        phi_dps, eta_dps = extract_debias(
            call_with_mapped_kwargs(
                deb_fn,
                {
                    "phi_treat_mrp": phi_treat_true,
                    "theta_t": theta_t,
                    "y_ctrl_lo": y_lo,
                    "y_ctrl_hi": y_hi,
                    "theta_lo": theta_lo,
                    "theta_hi": theta_hi,
                    "strata_lo": s_lo,
                    "strata_hi": s_hi,
                    "weights": w,
                    "sigma_dp_ctrl": 0.0,
                },
            )
        )
        phi_unw, _ = extract_debias(
            call_with_mapped_kwargs(
                deb_fn,
                {
                    "phi_treat_mrp": phi_treat_true,
                    "theta_t": theta_t,
                    "y_ctrl_lo": y_lo,
                    "y_ctrl_hi": y_hi,
                    "theta_lo": theta_lo,
                    "theta_hi": theta_hi,
                    "sigma_dp_ctrl": 0.0,
                },
            )
        )
        self.assertTrue(math.isfinite(phi_dps) and math.isfinite(eta_dps))
        self.assertLess(
            abs(phi_dps - true_phi),
            abs(phi_unw - true_phi) + 0.02,
            f"[MATH][F5] DPS-RC-DT err ({abs(phi_dps - true_phi):.4f}) should improve over unweighted RC-DT ({abs(phi_unw - true_phi):.4f})",
        )

    @e2e_meta(1, ("F5",))
    def test_t1_f5_optimal_cohort_allocation_contract(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F5")
        pdl = require_attr(self, mod, "PerformativeDebiasedLoop", "F5")
        alloc_fn = require_attr(
            self,
            pdl,
            "optimal_cohort_allocation",
            "F5",
            hint="Analytic minimax-optimal 4-cohort allocation (pi_tr, pi_lo, pi_hi, pi_ae)",
        )
        res = call_with_mapped_kwargs(
            alloc_fn,
            {
                "n_tot": 20000,
                "eps_total": 2.0,
                "gap": 0.4,
                "m_mismatch": 80.0,
                "sigma_obs": 0.15,
            },
        )
        pi_tr, pi_lo, pi_hi, pi_ae = extract_allocation_probs(res)
        for name, p in [("pi_tr", pi_tr), ("pi_lo", pi_lo), ("pi_hi", pi_hi), ("pi_ae", pi_ae)]:
            self.assertGreater(p, 0.0, f"[MATH][F5] {name} must be > 0, got {p}")
            self.assertLess(p, 1.0, f"[MATH][F5] {name} must be < 1, got {p}")
        self.assertAlmostEqual(pi_tr + pi_lo + pi_hi + pi_ae, 1.0, places=5)

    @e2e_meta(1, ("F6",))
    def test_t1_f6_coverified_btr_mrp_surge_and_coherence(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F6")
        cb = require_attr(self, mod, "CoVerifiedBTRMRP", "F6")
        rng = np.random.default_rng(109)
        m = 10
        w = np.full(m, 1.0 / m)
        n_legit = 500
        s_legit = rng.integers(0, m, size=n_legit)
        y_legit = np.clip(0.45 + rng.normal(0.0, 0.05, size=n_legit), 0.0, 1.0)
        coh_legit = np.full(n_legit, 0.92)

        # Inject 200 sybils into strata 0 and 1 pushing y -> 0.98 with low coherence
        s_syb = rng.integers(0, 2, size=200)
        y_syb = np.full(200, 0.98)
        coh_syb = np.full(200, 0.08)

        s_all = np.concatenate([s_legit, s_syb])
        y_all = np.concatenate([y_legit, y_syb])
        coh_all = np.concatenate([coh_legit, coh_syb])

        res = call_with_mapped_kwargs(
            cb.estimate,
            {
                "y": y_all,
                "strata": s_all,
                "weights": w,
                "prior_mean": 0.45,
                "p0_gamer": w,
                "coherence": coh_all,
                "sigma_dp": 1.0,
                "rng": np.random.default_rng(110),
            },
        )
        est = extract_estimate(res)
        naive_attacked = float(np.mean(y_all))
        self.assertTrue(math.isfinite(est))
        self.assertLess(
            abs(est - 0.45),
            abs(naive_attacked - 0.45),
            f"[ROBUST][F6] CoVerifiedBTRMRP err ({abs(est - 0.45):.4f}) must beat attacked naive mean ({abs(naive_attacked - 0.45):.4f})",
        )

    @e2e_meta(1, ("F6",))
    def test_t1_f6_grounded_coherence_helper_contract(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F6")
        fn = require_attr(
            self,
            mod,
            "compute_grounded_coherence",
            "F6",
            hint="Empirically grounded multi-channel behavioral coherence helper",
        )
        obs_legit = np.array([[0.50, 0.40, 0.60], [0.52, 0.39, 0.58]])
        obs_sybil = np.array([[0.99, 0.01, 0.99], [0.02, 0.98, 0.01]])
        expected = np.array([[0.50, 0.40, 0.60], [0.50, 0.40, 0.60]])
        stds = np.array([0.10, 0.10, 0.10])

        c_legit = np.asarray(fn(obs_legit, expected, stds), dtype=float)
        c_sybil = np.asarray(fn(obs_sybil, expected, stds), dtype=float)
        self.assertEqual(c_legit.shape, (2,))
        self.assertEqual(c_sybil.shape, (2,))
        self.assertTrue(np.all(c_legit >= 0.0) and np.all(c_legit <= 1.0))
        self.assertTrue(np.all(c_sybil >= 0.0) and np.all(c_sybil <= 1.0))
        self.assertGreater(
            float(np.mean(c_legit)),
            float(np.mean(c_sybil)) + 0.25,
            f"[CONTRACT][F6] Legit coherence ({c_legit.mean():.3f}) must substantially exceed sybil residual coherence ({c_sybil.mean():.3f})",
        )

    @e2e_meta(1, ("F6",))
    def test_t1_f6_sota_robust_dp_baselines_exported(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F6")
        names = (
            "coordinate_median_mrp",
            "geometric_median_mrp",
            "iterative_filtering_mrp",
            "dp_huber_mrp",
        )
        rng = np.random.default_rng(111)
        y = np.clip(0.50 + rng.normal(0.0, 0.06, size=300), 0.0, 1.0)
        y[:30] = 0.99
        strata = rng.integers(0, 6, size=300)
        weights = np.full(6, 1.0 / 6.0)

        for fn_name in names:
            fn = require_attr(
                self,
                mod,
                fn_name,
                "F6",
                hint="Required SOTA robust/DP baseline exported from sim2real2sim_robust.py",
            )
            sig = inspect.signature(fn)
            kw: dict[str, Any] = {}
            for k, v in [
                ("y", y),
                ("Y", y[:, None]),
                ("strata", strata),
                ("weights", weights),
                ("prior_mean", 0.5),
                ("prior", 0.5),
                ("sigma_dp", 1.0),
                ("rng", np.random.default_rng(112)),
            ]:
                if k in sig.parameters:
                    kw[k] = v
            res = fn(**kw)
            est = extract_estimate(res)
            self.assertTrue(math.isfinite(est), f"[CONTRACT][F6] {fn_name} returned non-finite {est}")

    @e2e_meta(1, ("F7",))
    def test_t1_f7_factor_dp_mrp_contract(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F7")
        cls = require_attr(
            self,
            mod,
            "FactorDPMRP",
            "F7",
            hint="DP-PCA / Low-Rank Factor Covariance MRP class",
        )
        fn = require_attr(self, cls, "fit_factor_dp_mrp", "F7")
        rng = np.random.default_rng(113)
        n, d = 600, 8
        strata = rng.integers(0, 4, size=n)
        weights = np.full(4, 0.25)
        # Low-rank factor signal + small idiosyncratic noise
        z = rng.normal(0.0, 0.10, size=(n, 2))
        loadings = rng.normal(0.0, 0.5, size=(2, d))
        Y = np.clip(0.5 + z @ loadings + rng.normal(0.0, 0.04, size=(n, d)), 0.0, 1.0)

        res = call_with_mapped_kwargs(
            fn,
            {
                "Y": Y,
                "strata": strata,
                "weights": weights,
                "prior_mu": np.full(d, 0.5),
                "prior_cov": 0.02 * np.eye(d),
                "rank": 2,
                "sigma_dp": 2.0,
                "rng": np.random.default_rng(114),
            },
        )
        mu, cov = extract_mv(res)
        self.assertEqual(mu.shape, (d,))
        self.assertEqual(cov.shape, (d, d))
        self.assertTrue(np.all(np.isfinite(mu)) and np.all(np.isfinite(cov)))
        self.assertTrue(np.allclose(cov, cov.T, atol=1e-6), "[MATH][F7] FactorDPMRP covariance must be symmetric")
        eigs = np.linalg.eigvalsh(cov)
        self.assertTrue(np.all(eigs > 0.0), f"[MATH][F7] FactorDPMRP covariance must be SPD; min eig={eigs.min()}")

    @e2e_meta(1, ("F7",))
    def test_t1_f7_dp_ledoit_wolf_shrinkage_contract(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F7")
        mv = require_attr(self, mod, "MultivariateCovarianceMRP", "F7")
        fit_fn = require_attr(self, mv, "fit_multivariate_mrp", "F7")
        require_param(
            self,
            fit_fn,
            "shrinkage",
            "F7",
            hint="fit_multivariate_mrp must accept shrinkage='dp_ledoit_wolf'",
        )
        rng = np.random.default_rng(115)
        n, d = 400, 4
        strata = rng.integers(0, 4, size=n)
        weights = np.full(4, 0.25)
        Y = np.clip(0.5 + rng.normal(0.0, 0.1, size=(n, d)), 0.0, 1.0)
        res = call_with_mapped_kwargs(
            fit_fn,
            {
                "Y": Y,
                "strata": strata,
                "weights": weights,
                "prior_mu": np.full(d, 0.5),
                "prior_cov": 0.02 * np.eye(d),
                "sigma_dp": 2.0,
                "rng": np.random.default_rng(116),
                "shrinkage": "dp_ledoit_wolf",
            },
        )
        mu, cov = extract_mv(res)
        self.assertEqual(mu.shape, (d,))
        self.assertEqual(cov.shape, (d, d))
        self.assertTrue(np.all(np.linalg.eigvalsh(cov) > 0.0))

    @e2e_meta(1, ("F8",))
    def test_t1_f8_strict_dp_calibrator_and_robust_mrp_wiring(self) -> None:
        pc = load_module_or_fail(self, "nationsim.play_calibration", "F8")
        cal_cls = require_attr(
            self,
            pc,
            "StrictDPCalibrator",
            "F8",
            hint="Production strict-DP calibrator wired in play_calibration.py",
        )
        robust_fn = require_attr(
            self,
            pc,
            "robust_mrp_poststratify",
            "F8",
            hint="Strict-DP MRP post-stratification entrypoint compatible with CalibratedArchetypeBrain",
        )
        batch = make_skewed_playdata_batch(n=250, seed=117)
        payload = call_with_mapped_kwargs(
            robust_fn,
            {
                "records": batch,
                "eps_total": 2.0,
                "delta": 1e-5,
                "rng": np.random.default_rng(118),
            },
        )
        self.assertIsInstance(payload, dict, "[CONTRACT][F8] robust_mrp_poststratify must return a dict payload")
        self.assertIn("mrp", payload, "[CONTRACT][F8] Payload must include 'mrp' key for CalibratedArchetypeBrain")
        brain = pc.CalibratedArchetypeBrain(payload, trust_region=0.35)
        tbl = brain.table(pc.Context(weekday=2, weather="rain"))
        self.assertEqual(tbl.shape, (64, 16))
        self.assertTrue(np.all(np.isfinite(tbl)))
        self.assertTrue(callable(cal_cls))

    @e2e_meta(1, ("F8",))
    def test_t1_f8_play_calibration_schema_and_archetype_table(self) -> None:
        pc = load_module_or_fail(self, "nationsim.play_calibration", "F8")
        batch = make_skewed_playdata_batch(n=120, seed=119)
        ok, errs = pc.validate_play_summary(batch[0])
        self.assertTrue(ok, f"[CONTRACT][F8] Valid koop.playdata.v1 record failed validation: {errs}")
        res = pc.mrp_poststratify(batch)
        self.assertIn("mrp", res)
        brain = pc.CalibratedArchetypeBrain(res, trust_region=0.35)
        tbl = brain.table(pc.Context(weekday=2, weather="rain"))
        self.assertEqual(tbl.shape, (64, 16))
        self.assertTrue(np.all(np.isfinite(tbl)))
        self.assertTrue(np.all(tbl >= 0.0), "[CONTRACT][F8] Archetype activity rates must be non-negative")
        row_sums = tbl.sum(axis=1)
        self.assertTrue(np.all(row_sums > 0.0), "[CONTRACT][F8] Each archetype row must have strictly positive total activity rate")

    @e2e_meta(1, ("F8",))
    def test_t1_f8_unit_test_suite_minimum_count(self) -> None:
        if not UNIT_TEST_PATH.exists():
            fail_contract(self, "MISSING", "F8", f"Unit test file not found: {UNIT_TEST_PATH}")
        tree = ast.parse(UNIT_TEST_PATH.read_text(encoding="utf-8"))
        test_funcs = [
            node.name
            for node in ast.walk(tree)
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and node.name.startswith("test_")
        ]
        self.assertGreaterEqual(
            len(test_funcs),
            20,
            f"[COVERAGE][F8] test_sim2real2sim_robust.py has only {len(test_funcs)} test_* functions; contract requires >= 20.",
        )


class TestTier1BenchJSONAndSNUPIFigures(unittest.TestCase):
    """Tier 1 Group B: Sim2Real2Sim-Bench JSON & SNUPI Tech Indigo Figures (F9-F13, 7 tests)."""

    @e2e_meta(1, ("F9", "F11"))
    def test_t1_json_metadata_manifest_contract(self) -> None:
        if not RESULTS_JSON_PATH.exists():
            fail_contract(self, "MISSING", "F11", f"Results JSON missing: {RESULTS_JSON_PATH}")
        data, fin_errs = load_json_strict_finite(RESULTS_JSON_PATH)
        self.assertEqual(fin_errs, [], f"[HYGIENE][F11] Non-finite JSON values: {fin_errs[:5]}")
        if "metadata" not in data or not isinstance(data["metadata"], dict):
            fail_contract(
                self,
                "SCHEMA",
                "F11",
                f"Results JSON missing top-level 'metadata' dict. Found keys: {list(data.keys())}",
            )
        meta = data["metadata"]
        required_keys = (
            "version",
            "timestamp_utc",
            "source_sha256",
            "pool_size_adults",
            "domains",
            "seeds",
            "wall_s",
            "reportable",
            "u00b7_clean",
        )
        missing = [k for k in required_keys if k not in meta]
        if missing:
            fail_contract(self, "SCHEMA", "F11", f"metadata missing required keys: {missing}")

        self.assertRegex(str(meta["source_sha256"]), r"^[0-9a-fA-F]{64}$")
        self.assertEqual(
            int(meta["pool_size_adults"]),
            4391371,
            f"[CONTRACT][F9] metadata.pool_size_adults must be 4391371 (full 10pct adult pool), got {meta['pool_size_adults']}",
        )
        domains = meta["domains"]
        self.assertIsInstance(domains, list)
        self.assertGreaterEqual(len(domains), 4, f"[CONTRACT][F9] metadata.domains must list >= 4 domains, got {domains}")
        joined = " ".join(str(d).lower() for d in domains)
        for grp, kws in DOMAIN_KEYWORD_GROUPS.items():
            self.assertTrue(
                any(kw in joined for kw in kws),
                f"[CONTRACT][F9] metadata.domains missing domain group '{grp}' (expected one of {kws} in {domains})",
            )
        self.assertTrue(float(meta["wall_s"]) > 0.0)
        self.assertIs(meta["reportable"], True, "[CONTRACT][F11] metadata.reportable must be True")
        self.assertIs(meta["u00b7_clean"], True, "[CONTRACT][F16] metadata.u00b7_clean must be True")

    @e2e_meta(1, ("F10",))
    def test_t1_json_top_level_experiments_s1_to_s7(self) -> None:
        if not RESULTS_JSON_PATH.exists():
            fail_contract(self, "MISSING", "F10", f"Results JSON missing: {RESULTS_JSON_PATH}")
        data, _ = load_json_strict_finite(RESULTS_JSON_PATH)
        missing = [k for k in CANONICAL_EXP_KEYS if k not in data]
        if missing:
            fail_contract(
                self,
                "SCHEMA",
                "F10",
                f"sim2real2sim_theory_results.json missing canonical experiment keys {missing}. Found: {list(data.keys())}",
            )
        for k in CANONICAL_EXP_KEYS:
            self.assertIsInstance(data[k], dict, f"[SCHEMA][F10] {k} must be a dict")
            self.assertGreater(len(data[k]), 0, f"[SCHEMA][F10] {k} must be non-empty")

    @e2e_meta(1, ("F11",))
    def test_t1_json_statistical_rigor_cis_and_pvalues(self) -> None:
        if not RESULTS_JSON_PATH.exists():
            fail_contract(self, "MISSING", "F11", f"Results JSON missing: {RESULTS_JSON_PATH}")
        data, _ = load_json_strict_finite(RESULTS_JSON_PATH)

        ci_exp_count = 0
        pval_hits: list[tuple[str, float]] = []
        ci_rx = re.compile(r"(ci95|ci_95|ci_lo|ci_hi|ci_low|ci_high|conf_int|bootstrap_ci)", re.IGNORECASE)
        p_rx = re.compile(r"(p_val|pval|wilcoxon_p|perm_p|p_value)", re.IGNORECASE)

        for k, v in data.items():
            if not k.startswith("exp_s"):
                continue
            has_ci = False

            def _scan(obj: Any, path: str) -> None:
                nonlocal has_ci
                if isinstance(obj, dict):
                    for ck, cv in obj.items():
                        cpath = f"{path}.{ck}"
                        if ci_rx.search(str(ck)):
                            has_ci = True
                        if p_rx.search(str(ck)):
                            if isinstance(cv, (int, float)) and not isinstance(cv, bool):
                                pval_hits.append((cpath, float(cv)))
                        _scan(cv, cpath)
                elif isinstance(obj, list):
                    for idx, item in enumerate(obj):
                        _scan(item, f"{path}[{idx}]")

            _scan(v, f"$.{k}")
            if has_ci:
                ci_exp_count += 1

        self.assertGreaterEqual(
            ci_exp_count,
            3,
            f"[STATS][F11] Expected 95% confidence intervals in >= 3 experiments, found only {ci_exp_count}.",
        )
        self.assertGreaterEqual(
            len(pval_hits),
            2,
            f"[STATS][F11] Expected paired statistical test p-values (>= 2), found {len(pval_hits)}.",
        )
        for ppath, pval in pval_hits:
            self.assertTrue(
                0.0 <= pval <= 1.0,
                f"[STATS][F11] Invalid p-value {pval} at {ppath} (must be in [0, 1])",
            )

    @e2e_meta(1, ("F10",))
    def test_t1_exp_s4_includes_2000_05_and_auto_ap_mrp(self) -> None:
        if not RESULTS_JSON_PATH.exists():
            fail_contract(self, "MISSING", "F10", f"Results JSON missing: {RESULTS_JSON_PATH}")
        data, _ = load_json_strict_finite(RESULTS_JSON_PATH)
        if "exp_s4_hierarchy" not in data:
            fail_contract(
                self,
                "SCHEMA",
                "F10",
                f"Missing canonical 'exp_s4_hierarchy' key (found keys: {list(data.keys())}).",
            )
        sec = data["exp_s4_hierarchy"]
        # Search for (N=2000, eps=0.5) entry in grid or dict
        found_2000_05 = False
        auto_vals: list[float] = []

        def _walk(obj: Any) -> None:
            nonlocal found_2000_05
            if isinstance(obj, dict):
                n_val = obj.get("N", obj.get("n", obj.get("n_sessions")))
                e_val = obj.get("eps", obj.get("epsilon"))
                if n_val is not None and e_val is not None:
                    try:
                        if int(float(n_val)) == 2000 and abs(float(e_val) - 0.5) < 1e-6:
                            found_2000_05 = True
                    except (ValueError, TypeError):
                        pass
                for k, v in obj.items():
                    if "2000" in str(k) and ("0.5" in str(k) or "0_5" in str(k)):
                        found_2000_05 = True
                    if "auto_ap_mrp" in str(k).lower():
                        metrics = collect_matching_metrics({k: v}, r"auto_ap_mrp|mape|mean|value")
                        auto_vals.extend(val for _, val in metrics)
                    _walk(v)
            elif isinstance(obj, list):
                for item in obj:
                    _walk(item)

        _walk(sec)
        self.assertTrue(
            found_2000_05,
            "[CONTRACT][F10] exp_s4_hierarchy must transparently include the (N=2000, eps=0.5) grid cell.",
        )
        self.assertGreater(
            len(auto_vals),
            0,
            "[CONTRACT][F10] exp_s4_hierarchy must report finite auto_ap_mrp_mape metrics.",
        )

    @e2e_meta(1, ("F12",))
    def test_t1_snupi_tech_indigo_palette_tokens(self) -> None:
        if not FIG_SCRIPT_PATH.exists():
            fail_contract(self, "MISSING", "F12", f"Figure script missing: {FIG_SCRIPT_PATH}")
        src = FIG_SCRIPT_PATH.read_text(encoding="utf-8")
        src_upper = src.upper()
        missing = [tok for tok in SNUPI_CORE_PALETTE if tok.upper() not in src_upper]
        if missing:
            fail_contract(
                self,
                "STYLE",
                "F12",
                f"gen_paper4_figures.py missing SNUPI Lab Tech Indigo palette tokens: {missing}",
            )

    @e2e_meta(1, ("F12",))
    def test_t1_snupi_matplotlib_rcparams_and_borderless_legend(self) -> None:
        if not FIG_SCRIPT_PATH.exists():
            fail_contract(self, "MISSING", "F12", f"Figure script missing: {FIG_SCRIPT_PATH}")
        src = FIG_SCRIPT_PATH.read_text(encoding="utf-8")
        tree = ast.parse(src)

        self.assertRegex(
            src,
            r"""["']pdf\.fonttype["']\s*:\s*42|pdf\.fonttype\s*=\s*42""",
            "[STYLE][F12] gen_paper4_figures.py must set pdf.fonttype=42 for Type 42 vector fonts.",
        )
        self.assertRegex(
            src,
            r"""axes\.spines\.top["']\s*:\s*False|spines\[["']top["']\]\.set_visible\(\s*False\s*\)""",
            "[STYLE][F12] Top spine must be disabled.",
        )
        self.assertRegex(
            src,
            r"""axes\.spines\.right["']\s*:\s*False|spines\[["']right["']\]\.set_visible\(\s*False\s*\)""",
            "[STYLE][F12] Right spine must be disabled.",
        )

        # Check legend frameon: zero frameon=True calls, and borderless legend configured
        frameon_true_lines: list[int] = []
        has_frameon_false = bool(
            re.search(r"""["']legend\.frameon["']\s*:\s*False|frameon\s*=\s*False""", src)
        )
        for node in ast.walk(tree):
            if isinstance(node, ast.Call):
                for kw in node.keywords:
                    if kw.arg == "frameon" and isinstance(kw.value, ast.Constant) and kw.value.value is True:
                        frameon_true_lines.append(getattr(node, "lineno", 0))
        if frameon_true_lines:
            fail_contract(
                self,
                "STYLE",
                "F12",
                f"SNUPI template requires borderless legends (frameon=False); found frameon=True at lines {frameon_true_lines}.",
            )
        self.assertTrue(
            has_frameon_false,
            "[STYLE][F12] gen_paper4_figures.py must explicitly enable borderless legends (legend.frameon=False or frameon=False).",
        )

    @e2e_meta(1, ("F12", "F13"))
    def test_t1_figures_pdf_and_png_exist_nonempty(self) -> None:
        if not FIGURES_DIR.exists():
            fail_contract(self, "MISSING", "F13", f"Figures directory missing: {FIGURES_DIR}")
        pdfs = sorted(FIGURES_DIR.glob("*.pdf"))
        self.assertGreaterEqual(
            len(pdfs),
            4,
            f"[CONTRACT][F13] Expected >= 4 vector PDF figures in {FIGURES_DIR}, found {len(pdfs)}",
        )
        for pdf in pdfs:
            self.assertGreater(pdf.stat().st_size, 5000, f"[CONTRACT][F13] PDF too small: {pdf.name}")
            header = pdf.read_bytes()[:8]
            self.assertTrue(header.startswith(b"%PDF-"), f"[CONTRACT][F13] Invalid PDF header in {pdf.name}")
            png = pdf.with_suffix(".png")
            self.assertTrue(png.exists(), f"[CONTRACT][F13] Missing companion PNG preview for {pdf.name}")
            self.assertGreater(png.stat().st_size, 5000, f"[CONTRACT][F13] PNG too small: {png.name}")
            self.assertEqual(png.read_bytes()[:8], b"\x89PNG\r\n\x1a\n", f"[CONTRACT][F13] Invalid PNG magic in {png.name}")


class TestTier1ManuscriptBibTeXAndHygiene(unittest.TestCase):
    """Tier 1 Group C: Manuscript, Theorems, Bibliography, Packaging, Hygiene & Voice (F14-F16, F18, 7 tests)."""

    @e2e_meta(1, ("F14",))
    def test_t1_f14_five_theorems_and_five_appendices(self) -> None:
        if not MAIN_TEX_PATH.exists():
            fail_contract(self, "MISSING", "F14", f"main.tex missing: {MAIN_TEX_PATH}")
        tex = strip_tex_comments(load_full_tex_source(MAIN_TEX_PATH))
        n_thm_begin = len(re.findall(r"\\begin\{theorem\}", tex))
        n_thm_end = len(re.findall(r"\\end\{theorem\}", tex))
        self.assertEqual(
            n_thm_begin,
            n_thm_end,
            f"[LATEX][F14] Unbalanced theorem environments: {n_thm_begin} begin vs {n_thm_end} end",
        )
        self.assertGreaterEqual(
            n_thm_begin,
            5,
            f"[CONTRACT][F14] Manuscript must contain >= 5 formal \\begin{{theorem}} environments, found {n_thm_begin}.",
        )

        app_match = re.search(r"\\appendix\b", tex)
        if not app_match:
            fail_contract(self, "CONTRACT", "F14", "Manuscript missing \\appendix declaration for Technical Appendices A-E.")
        after_app = tex[app_match.end() :]
        app_sections = re.findall(r"\\section\*?\{([^}]+)\}", after_app)
        self.assertGreaterEqual(
            len(app_sections),
            5,
            f"[CONTRACT][F14] Technical Appendices must have >= 5 \\section blocks (Appendices A-E), found {len(app_sections)}.",
        )

    @e2e_meta(1, ("F15",))
    def test_t1_f15_table1_positioning_matrix(self) -> None:
        if not MAIN_TEX_PATH.exists():
            fail_contract(self, "MISSING", "F15", f"main.tex missing: {MAIN_TEX_PATH}")
        tex = strip_tex_comments(load_full_tex_source(MAIN_TEX_PATH))
        tables = re.findall(r"\\begin\{table\*?\}(.*?)\\end\{table\*?\}", tex, flags=re.DOTALL)
        if not tables:
            fail_contract(self, "CONTRACT", "F15", "No table environments found in main.tex.")
        t1 = tables[0]
        # Must NOT be the old Exp S4 AP-MRP granularity table
        if "tab:apmrp" in t1.lower() or "fixed l1" in t1.lower() and "fixed l3" in t1.lower():
            fail_contract(
                self,
                "CONTRACT",
                "F15",
                "Table 1 is still the Exp S4 AP-MRP granularity table instead of a Related-Work Positioning Matrix.",
            )
        # Verify tabular / tabular* / tabularx columns >= 5 and rows >= 4 + citations or positioning markers
        parsed_tab = parse_latex_tabular_spec_and_body(t1)
        if parsed_tab is None:
            fail_contract(self, "CONTRACT", "F15", "Table 1 missing tabular/tabular*/tabularx environment.")
        col_count, body = parsed_tab
        data_rows = [r for r in body.split(r"\\") if "&" in r]
        self.assertGreaterEqual(col_count, 5, f"[CONTRACT][F15] Table 1 Positioning Matrix must have >= 5 columns, found {col_count}.")
        self.assertGreaterEqual(len(data_rows), 4, f"[CONTRACT][F15] Table 1 Positioning Matrix must have >= 4 rows, found {len(data_rows)}.")
        has_markers_or_cites = bool(
            re.search(r"\\cite|\\checkmark|\\times|\\ding|Yes|No|Ours|Full|Partial", body, flags=re.IGNORECASE)
        )
        self.assertTrue(
            has_markers_or_cites,
            "[CONTRACT][F15] Table 1 must compare prior work axes using citations and/or positioning markers.",
        )

    @e2e_meta(1, ("F15",))
    def test_t1_f15_snupi_latex_color_definitions(self) -> None:
        if not MAIN_TEX_PATH.exists():
            fail_contract(self, "MISSING", "F15", f"main.tex missing: {MAIN_TEX_PATH}")
        tex = strip_tex_comments(load_full_tex_source(MAIN_TEX_PATH))
        tex_upper = tex.upper()
        required_hex = ("5B6CFF", "2F46D9", "232833", "F2F4FF")
        missing = [h for h in required_hex if h not in tex_upper]
        if missing:
            fail_contract(
                self,
                "STYLE",
                "F15",
                f"main.tex preamble missing SNUPI Lab Tech Indigo LaTeX color hex definitions: {missing}",
            )
        has_table_color = bool(
            re.search(r"\\usepackage(?:\[[^\]]*\])?\{colortbl\}|\\usepackage\[[^\]]*table[^\]]*\]\{xcolor\}", tex)
        )
        self.assertTrue(
            has_table_color,
            "[STYLE][F15] main.tex must load colortbl or [table]{xcolor} for SNUPI #F2F4FF table headers.",
        )
        defined_names = re.findall(r"\\definecolor\{([^}]+)\}\{HTML\}\{(?:5B6CFF|2F46D9|232833|F2F4FF)\}", tex, flags=re.IGNORECASE)
        used = [nm for nm in set(defined_names) if re.search(rf"\b{re.escape(nm)}\b", tex.split(r"\begin{document}")[-1])]
        self.assertGreaterEqual(
            len(used),
            2,
            f"[STYLE][F15] At least 2 defined SNUPI colors must be used in document body; used={used}",
        )

    @e2e_meta(1, ("F15",))
    def test_t1_f15_compiled_pdf_and_overleaf_zip_exist(self) -> None:
        if not PAPER_PDF_PATH.exists():
            fail_contract(self, "MISSING", "F15", f"Compiled PDF missing: {PAPER_PDF_PATH}")
        self.assertGreater(PAPER_PDF_PATH.stat().st_size, 50_000, "[CONTRACT][F15] Compiled PDF must exceed 50 KB")
        self.assertTrue(PAPER_PDF_PATH.read_bytes()[:5] == b"%PDF-", "[CONTRACT][F15] Invalid PDF header")

        pdfinfo = shutil.which("pdfinfo")
        if pdfinfo:
            proc = subprocess.run([pdfinfo, str(PAPER_PDF_PATH)], capture_output=True, text=True, check=False)
            self.assertEqual(proc.returncode, 0, f"[CONTRACT][F15] pdfinfo failed: {proc.stderr}")
            m = re.search(r"Pages:\s+(\d+)", proc.stdout)
            self.assertIsNotNone(m, "[CONTRACT][F15] Could not parse Pages from pdfinfo")
            pages = int(m.group(1))
            self.assertGreaterEqual(
                pages,
                9,
                f"[CONTRACT][F15] Acceptance-ready manuscript PDF must be >= 9 pages (main + appendices), found {pages} pages.",
            )

        if not OVERLEAF_ZIP_PATH.exists():
            fail_contract(self, "MISSING", "F15", f"Overleaf ZIP missing: {OVERLEAF_ZIP_PATH}")
        self.assertGreater(OVERLEAF_ZIP_PATH.stat().st_size, 50_000, "[CONTRACT][F15] Overleaf ZIP must exceed 50 KB")
        with zipfile.ZipFile(OVERLEAF_ZIP_PATH, "r") as zf:
            bad = zf.testzip()
            self.assertIsNone(bad, f"[CONTRACT][F15] Corrupt entry in Overleaf ZIP: {bad}")
            names = zf.namelist()
            self.assertTrue(any(n.endswith(".tex") for n in names), "[CONTRACT][F15] Overleaf ZIP missing .tex")
            self.assertTrue(any(n.endswith(".bib") for n in names), "[CONTRACT][F15] Overleaf ZIP missing .bib")
            self.assertTrue(
                any(n.lower().endswith((".pdf", ".png")) and "fig" in n.lower() for n in names),
                "[CONTRACT][F15] Overleaf ZIP missing figure files",
            )

    @e2e_meta(1, ("F15",))
    def test_t1_f15_references_bib_count_and_snupi_citations(self) -> None:
        if not REFS_BIB_PATH.exists():
            fail_contract(self, "MISSING", "F15", f"references.bib missing: {REFS_BIB_PATH}")
        bib_text = REFS_BIB_PATH.read_text(encoding="utf-8")
        entries, dupes = parse_bibtex_entries(bib_text)
        self.assertEqual(dupes, [], f"[BIBTEX][F15] Duplicate BibTeX keys found: {dupes}")
        self.assertGreaterEqual(
            len(entries),
            45,
            f"[CONTRACT][F15] references.bib must have >= 45 verified unique references, found {len(entries)}.",
        )
        raw_lower = bib_text.lower()
        self.assertTrue(
            "koop2026flagship" in {k.lower() for k in entries} or "koreaworld" in raw_lower or "seoulworld" in raw_lower,
            "[CONTRACT][F15] references.bib missing KO-OP flagship citation.",
        )
        self.assertTrue(
            "2610.02089" in raw_lower or "humanoidtoolbench" in raw_lower or "humanoid tool bench" in raw_lower,
            "[CONTRACT][F15] references.bib missing HumanoidToolBench (arXiv:2610.02089) citation.",
        )
        # Count distinct SNU PI Lab papers (authors such as Youngjae Yu / Y. Yu / SNU PI Lab works)
        snupi_hits = 0
        for key, fields in entries.items():
            author = str(fields.get("author", "")).lower()
            title = str(fields.get("title", "")).lower()
            if (
                "youngjae yu" in author
                or "yu, youngjae" in author
                or "y. yu" in author
                or "humanoidtoolbench" in title
                or "snupi" in key.lower()
            ):
                snupi_hits += 1
        self.assertGreaterEqual(
            snupi_hits,
            6,
            f"[CONTRACT][F15] references.bib must include >= 6 distinct SNU PI Lab papers, found {snupi_hits}.",
        )

    @e2e_meta(1, ("F16",))
    def test_t1_f16_global_zero_u00b7_hygiene(self) -> None:
        files = iter_paper4_hygiene_files()
        self.assertGreater(len(files), 0, "[HYGIENE][F16] No Paper 4 files found to scan.")
        all_hits: list[str] = []
        for path in files:
            all_hits.extend(scan_u00b7_in_file(path))
        if all_hits:
            fail_contract(
                self,
                "HYGIENE",
                "F16",
                f"Found {len(all_hits)} forbidden U+00B7 middle-dot occurrence(s): {all_hits[:8]}",
            )

    @e2e_meta(1, ("F18",))
    def test_t1_f18_anti_ai_cliche_vocabulary_and_signposting(self) -> None:
        if not MAIN_TEX_PATH.exists():
            fail_contract(self, "MISSING", "F18", f"main.tex missing: {MAIN_TEX_PATH}")
        prose = extract_latex_prose(load_full_tex_source(MAIN_TEX_PATH))
        hits: list[str] = []
        for label, pat in BANNED_AI_CLICHE_PATTERNS:
            found = re.findall(pat, prose, flags=re.IGNORECASE)
            if found:
                hits.append(f"cliche '{label}' (x{len(found)})")
        for label, pat in ROBOTIC_SIGNPOST_PATTERNS:
            found = re.findall(pat, prose, flags=re.IGNORECASE)
            if found:
                hits.append(f"robotic signpost '{label}' (x{len(found)})")
        if hits:
            fail_contract(
                self,
                "AI-VOICE",
                "F18",
                f"AI-sounding cliches/signposting detected in main.tex prose: {hits}",
            )


if __name__ == "__main__":
    unittest.main()
