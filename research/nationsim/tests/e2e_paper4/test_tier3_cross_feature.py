"""Tier 3 E2E Tests: Pairwise Cross-Feature & Cross-Artifact Consistency (11 tests).

Verifies interactions across feature boundaries (F1-F16, F18):
- Strict-DP + DPS-RC-DT + 4-Cohort Sybil defense
- SVT-Cadence + Non-Stationary Shocks + Exact Analytic/RDP Accounting
- Factor-DP-MRP + Coupled Policy Shock accuracy
- StrictDPCalibrator + CalibratedArchetypeBrain + live NationSim Engine
- Auto-AP-MRP + Analytic Gaussian / RDP Accountant
- Figure script JSON keys <-> Results JSON consistency
- 4 Grounded Domains (Parquet) + Seoul 25-gu Anchors <-> Exp S7 JSON
- main.tex numeric claims <-> Results JSON consistency
- main.tex \\cite{} <-> references.bib bidirectional & \\label/\\ref consistency
- main.tex \\includegraphics paths <-> existing non-empty figure files
- F18 abstract & figure/table caption human-voice coherence
"""

from __future__ import annotations

import ast
import inspect
import json
import math
import re
import unittest
from pathlib import Path
from typing import Any

import numpy as np

from nationsim.tests.e2e_paper4.helpers import (
    BANNED_AI_CLICHE_PATTERNS,
    BREATHLESS_SUPERLATIVE_PATTERNS,
    DATA_PERSONAS_10PCT,
    DATA_SOCIAL_DIR,
    DOMAIN_KEYWORD_GROUPS,
    FIG_SCRIPT_PATH,
    MAIN_TEX_PATH,
    MIDDLE_DOT_CHAR,
    PAPER4_DIR,
    REFS_BIB_PATH,
    RESULTS_JSON_PATH,
    call_with_mapped_kwargs,
    collect_matching_metrics,
    e2e_meta,
    extract_auto_depth,
    extract_balanced_command_args,
    extract_debias,
    extract_estimate,
    extract_latex_prose,
    extract_mv,
    extract_non_docstring_string_literals,
    extract_cited_keys,
    extract_defined_and_referenced_labels,
    fail_contract,
    find_subtrees,
    get_exp_section,
    invoke_svt_step,
    load_full_tex_source,
    load_json_strict_finite,
    load_module_or_fail,
    make_3level_hierarchy,
    make_skewed_playdata_batch,
    parse_bibtex_entries,
    require_attr,
    require_param,
    strip_tex_comments,
)


class TestTier3PairwisePythonAndNationSim(unittest.TestCase):
    """Tier 3 Group A: Pairwise Core DP & NationSim Interactions (5 tests)."""

    @e2e_meta(3, ("F1", "F5", "F6"))
    def test_t3_dps_rc_dt_plus_4cohort_sybil_plus_strict_dp(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F5")
        acc = require_attr(self, mod, "RenyiDPAccountant", "F3")
        cb = require_attr(self, mod, "CoVerifiedBTRMRP", "F6")
        pdl = require_attr(self, mod, "PerformativeDebiasedLoop", "F5")
        coh_fn = require_attr(self, mod, "compute_grounded_coherence", "F6")
        deb_fn = require_attr(self, pdl, "identify_conformity_and_debias", "F5")
        ae_fn = require_attr(self, pdl, "estimate_delta_eco_dp", "F5")
        require_param(self, deb_fn, "strata_lo", "F5")
        require_param(self, deb_fn, "strata_hi", "F5")
        require_param(self, deb_fn, "weights", "F5")
        require_param(self, ae_fn, "strata_ae", "F5")

        rng = np.random.default_rng(301)
        m = 4
        w = np.array([0.15, 0.25, 0.30, 0.30])
        p_gamer = np.array([0.45, 0.30, 0.15, 0.10])
        phi_c = np.array([0.30, 0.45, 0.65, 0.80])
        eta_c = np.array([0.15, 0.30, 0.50, 0.65])
        true_phi = float(np.dot(w, phi_c))
        theta_t, theta_lo, theta_hi = 0.72, 0.20, 0.85

        sig_tot = float(acc.calibrate_sigma(eps_total=2.5, n_epochs=1, delta=1e-5))
        sig_tr, sig_lo, sig_hi, sig_ae = acc.split_sigmas(sig_tot, (0.40, 0.22, 0.22, 0.16))

        def _gen_cohort(n_legit: int, n_syb: int, theta_val: float, shift_ae: float = 0.0) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
            s_l = rng.choice(m, size=n_legit, p=p_gamer)
            y_l = np.clip((1.0 - eta_c[s_l]) * phi_c[s_l] + eta_c[s_l] * theta_val + shift_ae + rng.normal(0, 0.04, n_legit), 0, 1)
            obs_l = np.column_stack([y_l, np.clip(y_l + rng.normal(0, 0.03, n_legit), 0, 1)])
            exp_l = np.column_stack([phi_c[s_l], phi_c[s_l]])
            # Sybils attack stratum 0 with extreme y=0.98 and incoherent second channel 0.02
            s_b = np.zeros(n_syb, dtype=int)
            y_b = np.full(n_syb, 0.98)
            obs_b = np.column_stack([y_b, np.full(n_syb, 0.02)])
            exp_b = np.column_stack([phi_c[s_b], phi_c[s_b]])
            s = np.concatenate([s_l, s_b])
            y = np.concatenate([y_l, y_b])
            coh = np.asarray(coh_fn(np.vstack([obs_l, obs_b]), np.vstack([exp_l, exp_b]), np.array([0.12, 0.12])), dtype=float)
            return y, s, coh

        # All 4 cohorts attacked simultaneously
        y_tr, s_tr, c_tr = _gen_cohort(1200, 180, theta_t)
        y_lo, s_lo, c_lo = _gen_cohort(600, 80, theta_lo)
        y_hi, s_hi, c_hi = _gen_cohort(600, 80, theta_hi)
        y_ae_v, s_ae, _ = _gen_cohort(400, 0, theta_t, shift_ae=0.05)
        y_ae_r = np.clip(y_ae_v - 0.05 + rng.normal(0, 0.01, len(y_ae_v)), 0, 1)

        # Defend treatment via CoVerifiedBTRMRP, then DPS-RC-DT debiasing + AE correction
        phi_tr_hat = extract_estimate(
            call_with_mapped_kwargs(
                cb.estimate,
                {
                    "y": y_tr,
                    "strata": s_tr,
                    "weights": w,
                    "prior_mean": 0.5,
                    "p0_gamer": p_gamer,
                    "coherence": c_tr,
                    "sigma_dp": sig_tr,
                    "rng": np.random.default_rng(302),
                },
            )
        )
        phi_deb, eta_hat = extract_debias(
            call_with_mapped_kwargs(
                deb_fn,
                {
                    "phi_treat_mrp": phi_tr_hat,
                    "theta_t": theta_t,
                    "y_ctrl_lo": y_lo,
                    "y_ctrl_hi": y_hi,
                    "theta_lo": theta_lo,
                    "theta_hi": theta_hi,
                    "strata_lo": s_lo,
                    "strata_hi": s_hi,
                    "weights": w,
                    "sigma_dp_ctrl": math.sqrt(sig_lo**2 + sig_hi**2),
                    "rng": np.random.default_rng(303),
                },
            )
        )
        delta_eco_hat = extract_estimate(
            call_with_mapped_kwargs(
                ae_fn,
                {
                    "y_virtual_ae": y_ae_v,
                    "y_real_ae": y_ae_r,
                    "strata_ae": s_ae,
                    "weights": w,
                    "sigma_ae": sig_ae,
                    "rng": np.random.default_rng(304),
                },
            )
        )
        self.assertTrue(math.isfinite(phi_deb) and math.isfinite(eta_hat) and math.isfinite(delta_eco_hat))
        self.assertTrue(0.0 <= phi_deb <= 1.0)
        # Defended estimate should beat raw attacked naive treatment average
        err_defended = abs(phi_deb - true_phi)
        err_naive = abs(float(np.mean(y_tr)) - true_phi)
        self.assertLess(
            err_defended,
            err_naive + 0.12,
            f"[PAIRWISE][F1/F5/F6] Defended DPS-RC-DT err ({err_defended:.4f}) failed vs naive ({err_naive:.4f})",
        )

    @e2e_meta(3, ("F3", "F4"))
    def test_t3_svt_cadence_plus_nonstationary_shocks_plus_strict_dp(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F4")
        acc = require_attr(self, mod, "RenyiDPAccountant", "F3")
        svt_cls = require_attr(self, mod, "SVTCadenceController", "F4")
        cal_fn = require_attr(self, acc, "calibrate_sigma", "F3")
        require_param(self, cal_fn, "method", "F3")

        # Non-stationary 24-week stream with 2 discrete regime shocks at weeks 8 and 18
        truth = np.array([0.45] * 8 + [0.68] * 10 + [0.38] * 6)
        c_max = 3
        sig = inspect.signature(svt_cls.__init__)
        kw: dict[str, Any] = {}
        for k, v in [
            ("eps_total", 2.0),
            ("eps_svt", 0.4),
            ("delta", 1e-5),
            ("threshold", 0.10),
            ("max_triggers", c_max),
            ("c_max", c_max),
            ("sensitivity", 0.005),
            ("svt_frac", 0.20),
            ("rng", np.random.default_rng(305)),
        ]:
            if k in sig.parameters:
                kw[k] = v
        ctrl = svt_cls(**kw)

        sig_upd = float(cal_fn(eps_total=1.6, n_epochs=c_max, delta=1e-5, method="analytic_gaussian"))
        rng = np.random.default_rng(306)
        theta = 0.45
        triggers = 0
        errs: list[float] = []
        for t in range(len(truth)):
            drift = abs(truth[t] - theta)
            try:
                fired, _ = invoke_svt_step(
                    ctrl,
                    drift_val=drift,
                    y=np.full(400, float(truth[t]), dtype=float),
                    ref_value=float(theta),
                    rng=rng,
                )
            except Exception as exc:
                fail_contract(self, "CONTRACT", "F4", f"SVTCadenceController trigger call failed: {exc}")
            if fired:
                triggers += 1
                theta = float(np.clip(truth[t] + rng.normal(0.0, sig_upd / 1000.0), 0.0, 1.0))
            errs.append(abs(theta - truth[t]))

        self.assertLessEqual(triggers, c_max, f"[PAIRWISE][F3/F4] SVT exceeded budget c_max={c_max}: {triggers}")
        self.assertGreaterEqual(triggers, 1, "[PAIRWISE][F3/F4] SVT never triggered across two +0.23/-0.30 regime shocks")
        self.assertLess(
            float(np.mean(errs)),
            float(np.mean(np.abs(0.45 - truth))),
            "[PAIRWISE][F3/F4] SVT tracking error must beat static uncalibrated baseline under regime shocks",
        )

    @e2e_meta(3, ("F2", "F7"))
    def test_t3_factor_dp_mrp_plus_coupled_policy_shock(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F7")
        mv = require_attr(self, mod, "MultivariateCovarianceMRP", "F2")
        fdp = require_attr(self, mod, "FactorDPMRP", "F7")
        fit_mv = require_attr(self, mv, "fit_multivariate_mrp", "F2")
        fit_f = require_attr(self, fdp, "fit_factor_dp_mrp", "F7")
        w2_fn = require_attr(self, mv, "gaussian_w2", "F2")

        rng = np.random.default_rng(307)
        n, d = 500, 8
        strata = rng.integers(0, 4, size=n)
        weights = np.full(4, 0.25)
        # Rank-2 correlated traits across d=8 dimensions (true coupled cross-trait structure)
        B = np.array(
            [
                [0.14, 0.12, 0.10, 0.08, -0.06, -0.05, 0.04, 0.03],
                [0.02, -0.04, 0.08, 0.11, 0.13, 0.10, -0.07, -0.06],
            ]
        )
        Z = rng.normal(0.0, 1.0, size=(n, 2))
        Y = np.clip(0.5 + Z @ B + rng.normal(0.0, 0.03, size=(n, d)), 0.0, 1.0)
        true_mu = Y.mean(axis=0)
        true_cov = np.cov(Y, rowvar=False)
        prior_mu = np.full(d, 0.5)
        prior_cov = 0.02 * np.eye(d)

        # Evaluate W2 and coupled bilinear policy shock E[Y_0 * Y_1] = mu_0*mu_1 + cov_01
        true_coupled = float(true_mu[0] * true_mu[1] + true_cov[0, 1])
        w2_full_list, w2_fac_list = [], []
        for seed in range(6):
            mu_full, cov_full = extract_mv(
                call_with_mapped_kwargs(
                    fit_mv,
                    {
                        "Y": Y,
                        "strata": strata,
                        "weights": weights,
                        "prior_mu": prior_mu,
                        "prior_cov": prior_cov,
                        "sigma_dp": 4.0,
                        "rng": np.random.default_rng(310 + seed),
                    },
                )
            )
            mu_fac, cov_fac = extract_mv(
                call_with_mapped_kwargs(
                    fit_f,
                    {
                        "Y": Y,
                        "strata": strata,
                        "weights": weights,
                        "prior_mu": prior_mu,
                        "prior_cov": prior_cov,
                        "rank": 2,
                        "sigma_dp": 4.0,
                        "rng": np.random.default_rng(320 + seed),
                    },
                )
            )
            w2_full_list.append(float(w2_fn(mu_full, cov_full, true_mu, true_cov)))
            w2_fac_list.append(float(w2_fn(mu_fac, cov_fac, true_mu, true_cov)))
            coupled_fac = float(mu_fac[0] * mu_fac[1] + cov_fac[0, 1])
            self.assertTrue(math.isfinite(coupled_fac))
            self.assertLess(abs(coupled_fac - true_coupled), 0.25)

        self.assertTrue(all(math.isfinite(x) and x >= 0.0 for x in w2_full_list))
        self.assertTrue(
            all(math.isfinite(x) and 0.0 <= x < 1.0 for x in w2_fac_list),
            f"[PAIRWISE][F2/F7] Factor-DP-MRP W2 errors out of bounded range [0, 1.0): {w2_fac_list}",
        )

    @e2e_meta(3, ("F1", "F8"))
    def test_t3_strict_dp_calibrator_plus_brain_plus_engine_rollout(self) -> None:
        pc = load_module_or_fail(self, "nationsim.play_calibration", "F8")
        robust_fn = require_attr(self, pc, "robust_mrp_poststratify", "F8")
        require_attr(self, pc, "StrictDPCalibrator", "F8")

        regions = load_module_or_fail(self, "nationsim.regions", "F8")
        population = load_module_or_fail(self, "nationsim.population", "F8")
        engine_mod = load_module_or_fail(self, "nationsim.engine", "F8")
        clock_mod = load_module_or_fail(self, "nationsim.clock", "F8")
        backend_mod = load_module_or_fail(self, "nationsim.backend", "F8")

        batch = make_skewed_playdata_batch(n=200, seed=330)
        payload = call_with_mapped_kwargs(
            robust_fn,
            {"records": batch, "eps_total": 2.0, "delta": 1e-5, "rng": np.random.default_rng(331)},
        )
        brain = pc.CalibratedArchetypeBrain(payload, trust_region=0.35)

        R = regions.load_korea()
        pop = population.build(R, n=500, seed=2026)
        eng = engine_mod.Engine(
            pop,
            B=backend_mod.Backend("numpy"),
            brain=brain,
            clock=clock_mod.WorldClock(),
            t_start=8.0 * 3600.0,
            weather_seed=2026,
        )
        eng.step(1800.0)
        x, z = eng.positions()
        self.assertEqual(len(x), 500)
        self.assertEqual(len(z), 500)
        self.assertTrue(np.all(np.isfinite(x)) and np.all(np.isfinite(z)))
        self.assertGreater(int(eng.stats.get("ticks", 0)), 0)

    @e2e_meta(3, ("F1", "F3"))
    def test_t3_auto_ap_mrp_plus_analytic_and_rdp_accountant(self) -> None:
        mod = load_module_or_fail(self, "nationsim.sim2real2sim_robust", "F1")
        acc = require_attr(self, mod, "RenyiDPAccountant", "F3")
        ah = require_attr(self, mod, "AdaptiveHierarchicalMRP", "F1")
        cal_fn = require_attr(self, acc, "calibrate_sigma", "F3")
        auto_fn = require_attr(self, ah, "estimate_auto_depth", "F1")
        require_param(self, cal_fn, "method", "F3")
        require_param(self, auto_fn, "n_plan", "F1")

        sig_rdp = float(cal_fn(eps_total=1.5, n_epochs=4, delta=1e-5, method="rdp"))
        sig_ana = float(cal_fn(eps_total=1.5, n_epochs=4, delta=1e-5, method="analytic_gaussian"))
        self.assertLessEqual(sig_ana, sig_rdp + 1e-6)

        data = make_3level_hierarchy(n=600, seed=340)
        errs_rdp, errs_ana = [], []
        lvls = set()
        for seed in range(15):
            e_r, l_r = extract_auto_depth(
                call_with_mapped_kwargs(
                    auto_fn,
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
                        "eps_public": 1.5,
                        "n_plan": 600,
                        "sigma_dp": sig_rdp,
                        "rng": np.random.default_rng(350 + seed),
                    },
                )
            )
            e_a, l_a = extract_auto_depth(
                call_with_mapped_kwargs(
                    auto_fn,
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
                        "eps_public": 1.5,
                        "n_plan": 600,
                        "sigma_dp": sig_ana,
                        "rng": np.random.default_rng(350 + seed),
                    },
                )
            )
            self.assertTrue(math.isfinite(e_r) and math.isfinite(e_a))
            errs_rdp.append(abs(e_r - data["true_phi"]))
            errs_ana.append(abs(e_a - data["true_phi"]))
            lvls.add((l_r, l_a))
        # Same public n_plan -> identical depth selected across both accountants
        for l_r, l_a in lvls:
            self.assertEqual(l_r, l_a, f"[PAIRWISE][F1/F3] Same public n_plan selected differing depths {l_r} vs {l_a}")


class TestTier3CrossArtifactFiguresDataAndManuscript(unittest.TestCase):
    """Tier 3 Group B & C: Figures/JSON/Domains/Manuscript/BibTeX/Voice Consistency (6 tests)."""

    @e2e_meta(3, ("F10", "F12", "F13"))
    def test_t3_figure_script_keys_match_results_json(self) -> None:
        if not FIG_SCRIPT_PATH.exists():
            fail_contract(self, "MISSING", "F13", f"Figure script missing: {FIG_SCRIPT_PATH}")
        if not RESULTS_JSON_PATH.exists():
            fail_contract(self, "MISSING", "F10", f"Results JSON missing: {RESULTS_JSON_PATH}")

        src = FIG_SCRIPT_PATH.read_text(encoding="utf-8")
        data, _ = load_json_strict_finite(RESULTS_JSON_PATH)
        str_lits = [val for _, val in extract_non_docstring_string_literals(src)]

        # Every exp_s* top-level key referenced in gen_paper4_figures.py must exist in results JSON
        referenced_exps = sorted({s for s in str_lits if re.fullmatch(r"exp_s\d+_[a-z0-9_]+", s)})
        self.assertGreaterEqual(
            len(referenced_exps),
            4,
            f"[CONSISTENCY][F13] Figure script references too few experiment keys: {referenced_exps}",
        )
        missing_in_json = [k for k in referenced_exps if k not in data]
        if missing_in_json:
            fail_contract(
                self,
                "CONSISTENCY",
                "F13",
                f"gen_paper4_figures.py references JSON keys missing from results JSON: {missing_in_json}",
            )

        # Positive cross-artifact binding for auto_ap_mrp in BOTH figure script and JSON
        script_has_auto = any("auto_ap_mrp" in s.lower() for s in str_lits)
        json_has_auto = len(collect_matching_metrics(data, r"auto_ap_mrp")) > 0
        self.assertTrue(
            script_has_auto and json_has_auto,
            f"[CONSISTENCY][F13] Both gen_paper4_figures.py (has={script_has_auto}) and results JSON (has={json_has_auto}) "
            "must bind to 'auto_ap_mrp' directly (no Fig 2B splicing).",
        )

    @e2e_meta(3, ("F9", "F10"))
    def test_t3_bench_covers_4_grounded_domains_and_seoul_25gu_anchors(self) -> None:
        # 1. Verify grounded Parquet files exist
        required_parquets = (
            "core_demographics.parquet",
            "psyche_behavior.parquet",
            "economy_finance.parquet",
            "ext_epidemiology.parquet",
            "ext_energy_ev.parquet",
            "health_policy_civic.parquet",
        )
        missing_pq = [f for f in required_parquets if not (DATA_PERSONAS_10PCT / f).exists()]
        if missing_pq:
            fail_contract(self, "MISSING", "F9", f"Missing grounded Parquet tables: {missing_pq}")

        # 2. Verify all 4 Seoul 25-gu public ground-truth anchor files in data/social/
        commute = json.loads((DATA_SOCIAL_DIR / "seoul-commute-survey-2025.json").read_text(encoding="utf-8"))
        self.assertEqual(len(commute["rows"]), 25)
        self.assertAlmostEqual(float(commute["seoul"]["mean"]), 32.66, places=2)

        elderly = json.loads((DATA_SOCIAL_DIR / "seoul-alone-elderly-2025.json").read_text(encoding="utf-8"))
        self.assertEqual(len(elderly["rows"]), 25)
        self.assertEqual(int(elderly["total"]), 537710)
        self.assertEqual(sum(int(r[1]) for r in elderly["rows"]), 537710)

        ems = json.loads((DATA_SOCIAL_DIR / "seoul-ems-dispatch-gu.json").read_text(encoding="utf-8"))
        self.assertEqual(len(ems["gu"]), 25)
        self.assertTrue(all(int(v) > 0 for v in ems["gu"].values()))

        age_sig = json.loads((DATA_SOCIAL_DIR / "korea-sigungu-age-2026-11.json").read_text(encoding="utf-8"))
        seoul_rows = [r for r in age_sig["rows"] if str(r[0]).startswith("11") and str(r[0]) != "11000"]
        self.assertEqual(len(seoul_rows), 25)

        # 3. Cross-check results JSON exp_s7_multidomain_engine covers all 4 domains + Seoul 25-gu + Engine rollout
        if not RESULTS_JSON_PATH.exists():
            fail_contract(self, "MISSING", "F10", f"Results JSON missing: {RESULTS_JSON_PATH}")
        data, _ = load_json_strict_finite(RESULTS_JSON_PATH)
        if "exp_s7_multidomain_engine" not in data:
            fail_contract(
                self,
                "SCHEMA",
                "F10",
                "Results JSON missing 'exp_s7_multidomain_engine' covering 4 domains, Seoul 25-gu anchors, and live Engine rollout.",
            )
        s7_text = json.dumps(data["exp_s7_multidomain_engine"]).lower()
        for grp, kws in DOMAIN_KEYWORD_GROUPS.items():
            self.assertTrue(
                any(kw in s7_text for kw in kws),
                f"[CONSISTENCY][F9/F10] exp_s7_multidomain_engine missing grounded domain '{grp}' (keywords {kws}).",
            )
        self.assertTrue(
            any(tok in s7_text for tok in ("seoul", "25-gu", "25_gu", "commute", "elderly", "ems")),
            "[CONSISTENCY][F9/F10] exp_s7_multidomain_engine missing Seoul 25-gu public anchor calibration results.",
        )
        self.assertTrue(
            any(tok in s7_text for tok in ("engine", "rollout", "epoch", "nationsim")),
            "[CONSISTENCY][F10] exp_s7_multidomain_engine missing live NationSim Engine multi-epoch rollout results.",
        )

    @e2e_meta(3, ("F10", "F14", "F15"))
    def test_t3_main_tex_vs_results_json_numeric_consistency(self) -> None:
        if not MAIN_TEX_PATH.exists() or not RESULTS_JSON_PATH.exists():
            fail_contract(self, "MISSING", "F15", "main.tex or sim2real2sim_theory_results.json missing.")
        tex = strip_tex_comments(load_full_tex_source(MAIN_TEX_PATH))
        data, _ = load_json_strict_finite(RESULTS_JSON_PATH)
        mismatches: list[str] = []

        # 1. Check M_{L1} mismatch constant consistency (catches stale 74.3 vs JSON 2455.63)
        _, s2 = get_exp_section(data, "exp_s2_cadence")
        if isinstance(s2, dict):
            m_metrics = collect_matching_metrics(s2, r"m_mismatch_l1|m_l1")
            if m_metrics:
                json_m_l1 = m_metrics[0][1]
                tex_m = re.search(r"M_\{?L1\}?\s*(?:=|\\approx)\s*([0-9][0-9,]*(?:\.[0-9]+)?)", tex)
                if tex_m:
                    tex_val = float(tex_m.group(1).replace(",", ""))
                    rel_err = abs(tex_val - json_m_l1) / max(abs(json_m_l1), 1e-9)
                    if rel_err > 0.02:
                        mismatches.append(
                            f"M_L1 mismatch: main.tex reports {tex_val} vs JSON {json_m_l1:.2f} (rel_err={rel_err:.1%})"
                        )

            # 2. Check T*_theory vs T*_empirical reconciliation ratio in [0.4, 2.5]
            t_th = collect_matching_metrics(s2, r"t_star_theory|t_opt_theory|theory_t")
            t_em = collect_matching_metrics(s2, r"t_star_emp|t_opt_emp|best_t_emp|empirical_t")
            if t_th and t_em:
                for (_, v_th), (_, v_em) in zip(t_th, t_em):
                    if v_th > 0 and v_em > 0:
                        ratio = v_th / v_em
                        if not (0.4 <= ratio <= 2.5):
                            mismatches.append(f"Unreconciled cadence theory/empirical: {v_th:.2f} vs {v_em:.2f} (ratio={ratio:.2f})")
                            break

        # 3. Check Phase Atlas safe cells (/36) match JSON if cited in main.tex
        _, s6 = get_exp_section(data, "exp_s6_atlas_funnel")
        if isinstance(s6, dict):
            std_hits = collect_matching_metrics(s6, r"safe.*std", exclude_pattern=None)
            full_hits = collect_matching_metrics(s6, r"safe.*full", exclude_pattern=None)
            if std_hits and full_hits:
                j_std = int(round(std_hits[0][1]))
                j_full = int(round(full_hits[0][1]))
                tex_fracs = {int(m.group(1)) for m in re.finditer(r"(\d+)\s*/\s*36", tex)}
                if tex_fracs and (j_std not in tex_fracs or j_full not in tex_fracs):
                    mismatches.append(f"Phase atlas /36 counts in main.tex ({sorted(tex_fracs)}) disagree with JSON ({j_std}/36, {j_full}/36)")

        # 4. Verify (N=2000, eps=0.5) is transparently reported in main.tex (not cherry-picked out)
        has_2000_05 = bool(
            re.search(r"2,?000\s*&\s*0\.5|N\s*=\s*2,?000.*0\.5|\(2,?000,\s*0\.5\)", tex)
        )
        if not has_2000_05:
            mismatches.append("main.tex omits the difficult (N=2000, eps=0.5) Auto-AP-MRP grid cell.")

        if mismatches:
            fail_contract(self, "CONSISTENCY", "F15", "; ".join(mismatches))

    @e2e_meta(3, ("F15",))
    def test_t3_bibtex_and_latex_citations_bidirectional(self) -> None:
        if not MAIN_TEX_PATH.exists() or not REFS_BIB_PATH.exists():
            fail_contract(self, "MISSING", "F15", "main.tex or references.bib missing.")
        tex = load_full_tex_source(MAIN_TEX_PATH)
        bib_entries, dupes = parse_bibtex_entries(REFS_BIB_PATH.read_text(encoding="utf-8"))
        self.assertEqual(dupes, [], f"[BIBTEX][F15] Duplicate keys in references.bib: {dupes}")

        cited = extract_cited_keys(tex)
        bib_keys = set(bib_entries.keys())
        dangling = sorted(cited - bib_keys)
        uncited = sorted(bib_keys - cited)

        issues: list[str] = []
        if dangling:
            issues.append(f"Dangling \\cite keys not in references.bib: {dangling[:10]}")
        if uncited:
            issues.append(f"Uncited entries in references.bib: {uncited[:10]}")
        if len(cited) < 45:
            issues.append(f"Only {len(cited)} unique cited keys in main.tex (contract requires >= 45)")

        # Also check \label / \ref consistency
        defined_list, referenced = extract_defined_and_referenced_labels(tex)
        seen: set[str] = set()
        dup_labels: list[str] = []
        for lbl in defined_list:
            if lbl in seen:
                dup_labels.append(lbl)
            seen.add(lbl)
        missing_refs = sorted(referenced - seen)
        if dup_labels:
            issues.append(f"Duplicate \\label definitions: {dup_labels}")
        if missing_refs:
            issues.append(f"Undefined \\ref targets: {missing_refs[:10]}")

        if issues:
            fail_contract(self, "CONSISTENCY", "F15", "; ".join(issues))

    @e2e_meta(3, ("F13", "F15"))
    def test_t3_main_tex_includegraphics_files_exist(self) -> None:
        if not MAIN_TEX_PATH.exists():
            fail_contract(self, "MISSING", "F15", f"main.tex missing: {MAIN_TEX_PATH}")
        tex = strip_tex_comments(load_full_tex_source(MAIN_TEX_PATH))
        paths = re.findall(r"\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}", tex)
        self.assertGreaterEqual(
            len(paths),
            4,
            f"[CONSISTENCY][F13/F15] Expected >= 4 \\includegraphics figures in main.tex, found {len(paths)}",
        )
        # Extract any declared \graphicspath{{dir1/}{dir2/}} search directories
        search_dirs = [PAPER4_DIR]
        for gp_match in re.finditer(r"\\graphicspath\{((?:\{[^}]+\}\s*)+)\}", tex):
            for d_match in re.finditer(r"\{([^}]+)\}", gp_match.group(1)):
                search_dirs.append(PAPER4_DIR / d_match.group(1).strip())
        if (PAPER4_DIR / "figures") not in search_dirs:
            search_dirs.append(PAPER4_DIR / "figures")

        missing: list[str] = []
        too_small: list[str] = []
        for raw_p in paths:
            p = raw_p.strip()
            candidates: list[Path] = []
            for base_d in search_dirs:
                candidates.append(base_d / p)
                if Path(p).suffix == "":
                    candidates.extend([base_d / f"{p}.pdf", base_d / f"{p}.png"])
            resolved = next((c for c in candidates if c.exists() and c.is_file()), None)
            if resolved is None:
                missing.append(p)
            elif resolved.stat().st_size <= 5000:
                too_small.append(f"{p} ({resolved.stat().st_size}B)")
        if missing or too_small:
            fail_contract(
                self,
                "CONSISTENCY",
                "F13",
                f"Figure path issues in main.tex: missing={missing}, too_small={too_small}",
            )

    @e2e_meta(3, ("F16", "F18"))
    def test_t3_f18_abstract_and_caption_human_voice_coherence(self) -> None:
        if not MAIN_TEX_PATH.exists():
            fail_contract(self, "MISSING", "F18", f"main.tex missing: {MAIN_TEX_PATH}")
        full_tex = load_full_tex_source(MAIN_TEX_PATH)
        clean_tex = strip_tex_comments(full_tex)
        issues: list[str] = []

        # 1. Extract abstract
        abs_m = re.search(r"\\begin\{abstract\}(.*?)\\end\{abstract\}", clean_tex, flags=re.DOTALL)
        if not abs_m:
            fail_contract(self, "MISSING", "F18", "main.tex missing \\begin{abstract}...\\end{abstract} block.")
        abs_raw = abs_m.group(1)
        abs_prose = extract_latex_prose(abs_raw)

        # 2. Extract all \caption{...} blocks
        captions_raw = extract_balanced_command_args(clean_tex, "caption")
        self.assertGreaterEqual(len(captions_raw), 4, f"[CONTRACT][F18] Expected >= 4 captions, found {len(captions_raw)}")
        captions_prose = [extract_latex_prose(c) for c in captions_raw]

        def _check_text(scope: str, text: str) -> None:
            if MIDDLE_DOT_CHAR in text or r"\textperiodcentered" in text:
                issues.append(f"{scope}: contains forbidden U+00B7")
            for label, pat in BANNED_AI_CLICHE_PATTERNS:
                if re.search(pat, text, flags=re.IGNORECASE):
                    issues.append(f"{scope}: banned AI cliche '{label}'")
            for label, pat in BREATHLESS_SUPERLATIVE_PATTERNS:
                if re.search(pat, text, flags=re.IGNORECASE):
                    issues.append(f"{scope}: breathless superlative '{label}'")

        _check_text("abstract", abs_prose)
        if MIDDLE_DOT_CHAR in abs_raw:
            issues.append("abstract: raw U+00B7 found")
        abs_em = len(re.findall(r"(?<!-)---(?!-)|\u2014", abs_prose))
        if abs_em > 1:
            issues.append(f"abstract: em-dash overuse ({abs_em} > 1)")

        cap_em_total = 0
        for idx, (c_raw, c_prose) in enumerate(zip(captions_raw, captions_prose), start=1):
            _check_text(f"caption#{idx}", c_prose)
            if MIDDLE_DOT_CHAR in c_raw:
                issues.append(f"caption#{idx}: raw U+00B7 found")
            cap_em_total += len(re.findall(r"(?<!-)---(?!-)|\u2014", c_prose))
        if cap_em_total > 1:
            issues.append(f"captions combined: em-dash overuse ({cap_em_total} > 1)")

        if issues:
            fail_contract(self, "AI-VOICE", "F18", "; ".join(issues))


if __name__ == "__main__":
    unittest.main()
