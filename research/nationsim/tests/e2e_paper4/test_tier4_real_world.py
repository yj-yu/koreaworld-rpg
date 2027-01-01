"""Tier 4 E2E Tests: 5 End-to-End Real-World Acceptance Scenarios.

All external builds (figure regeneration, Overleaf LaTeX compilation) run strictly
inside isolated tempfile.TemporaryDirectory(dir='/tmp') sandboxes with zero
working-tree pollution.
"""

from __future__ import annotations

import ast
import math
import os
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from typing import Any

import numpy as np

from nationsim.tests.e2e_paper4.helpers import (
    BANNED_AI_CLICHE_PATTERNS,
    BANNED_RAINBOW_CMAPS,
    BANNED_TRAFFIC_LIGHT_HEX,
    BREATHLESS_SUPERLATIVE_PATTERNS,
    CANONICAL_EXP_KEYS,
    DATA_PERSONAS_10PCT,
    DOMAIN_KEYWORD_GROUPS,
    EXP_SCRIPT_PATH,
    FIG_SCRIPT_PATH,
    MAIN_TEX_PATH,
    MIDDLE_DOT_CHAR,
    OVERLEAF_ZIP_PATH,
    PAPER4_DIR,
    RESULTS_JSON_PATH,
    ROBOTIC_SIGNPOST_PATTERNS,
    SNUPI_CORE_PALETTE,
    call_with_mapped_kwargs,
    collect_matching_metrics,
    count_prose_exclamation_marks,
    e2e_meta,
    extract_latex_prose,
    extract_main_body_tex,
    extract_non_docstring_string_literals,
    extract_paired_regime_comparisons,
    fail_contract,
    find_subtrees,
    iter_paper4_hygiene_files,
    load_full_tex_source,
    load_json_strict_finite,
    load_module_or_fail,
    make_playdata_record,
    require_attr,
    scan_u00b7_in_file,
    sha256_file,
    snapshot_dir,
    strip_tex_comments,
    unwrap_metric,
)

DAY_SECONDS = 86400.0


class TestTier4RealWorldScenarios(unittest.TestCase):
    """Tier 4: 5 Full End-to-End Real-World Acceptance Scenarios."""

    @e2e_meta(4, ("F1", "F8", "F9"))
    def test_scenario1_duckdb_strict_dp_engine_rollout(self) -> None:
        """Scenario 1: DuckDB query on ko-personas-10pct -> Strict-DP -> CalibratedBrain -> live Engine."""
        core_pq = DATA_PERSONAS_10PCT / "core_demographics.parquet"
        psy_pq = DATA_PERSONAS_10PCT / "psyche_behavior.parquet"
        if not core_pq.exists() or not psy_pq.exists():
            fail_contract(self, "MISSING", "F9", f"Parquet tables missing under {DATA_PERSONAS_10PCT}")

        duckdb = load_module_or_fail(self, "duckdb", "F9")
        con = duckdb.connect()
        try:
            rows = con.execute(
                f"""
                SELECT * FROM (
                    SELECT c.age, c.sex, p.weather_shelter_elast, p.social_trust, p.risk_aversion
                    FROM read_parquet('{core_pq}') c
                    JOIN read_parquet('{psy_pq}') p USING (agent_id)
                    WHERE c.age >= 19
                )
                USING SAMPLE 4000 ROWS (reservoir, 2026)
                """
            ).fetchall()
        finally:
            con.close()

        self.assertEqual(len(rows), 4000, f"[DATA][F9] Expected 4000 DuckDB adult rows, got {len(rows)}")

        # Build skewed koop.playdata.v1 telemetry batch + 20 invalid PII/fine-bin records
        rng = np.random.default_rng(2026)
        valid_records: list[dict[str, Any]] = []
        for age, sex, w_elast, s_trust, r_av in rows:
            age_i = int(age)
            band = 0 if age_i < 30 else (1 if age_i < 40 else (2 if age_i < 50 else (3 if age_i < 60 else 4)))
            # Realistic gamer selection bias favoring younger cohorts
            keep_prob = [0.65, 0.50, 0.30, 0.18, 0.10][band]
            if rng.random() > keep_prob:
                continue
            sx = 0 if int(sex) in (0, 1) and int(sex) == 0 else (1 if int(sex) == 1 else (0 if int(sex) == 2 else 1))
            rain = float(np.clip(0.35 + 0.35 * float(w_elast), 0.0, 1.0))
            heat = float(np.clip(0.28 + 0.32 * float(w_elast), 0.0, 1.0))
            social = float(np.clip(float(s_trust), 0.0, 1.0))
            explore = float(np.clip(1.0 - float(r_av), 0.0, 1.0))
            shop = float(np.clip(0.25 + 0.35 * (1.0 - float(r_av)), 0.0, 1.0))
            valid_records.append(
                make_playdata_record(
                    band=band,
                    sx=sx,
                    rain=rain,
                    heat=heat,
                    social=social,
                    explore=explore,
                    shop=shop,
                    pii=False,
                    spatial_bin_m=500,
                )
            )

        self.assertGreaterEqual(len(valid_records), 400, "[DATA][F9] Too few sampled playdata records")

        pc = load_module_or_fail(self, "nationsim.play_calibration", "F8")
        # Inject 20 invalid PII / sub-500m spatial bin records and verify rejection
        bad_records = [
            make_playdata_record(pii=True, spatial_bin_m=500) if i % 2 == 0 else make_playdata_record(pii=False, spatial_bin_m=100)
            for i in range(20)
        ]
        for rec in bad_records:
            ok, _ = pc.validate_play_summary(rec)
            self.assertFalse(ok, "[PRIVACY][F8] Invalid PII / fine-bin record unexpectedly passed validation")

        # Require production strict-DP wiring
        require_attr(self, pc, "StrictDPCalibrator", "F8")
        robust_fn = require_attr(self, pc, "robust_mrp_poststratify", "F8")

        regions = load_module_or_fail(self, "nationsim.regions", "F8")
        population = load_module_or_fail(self, "nationsim.population", "F8")
        engine_mod = load_module_or_fail(self, "nationsim.engine", "F8")
        clock_mod = load_module_or_fail(self, "nationsim.clock", "F8")
        backend_mod = load_module_or_fail(self, "nationsim.backend", "F8")

        R = regions.load_korea()
        pop_ko = population.load_ko_personas("10pct", R, n=500, seed=2026)

        # Execute 3-epoch closed-loop DP calibration + live NationSim Engine rollout
        n_epochs = 3
        eps_per_epoch = 2.0 / math.sqrt(n_epochs)
        trust_region = 0.35
        for epoch in range(n_epochs):
            payload = call_with_mapped_kwargs(
                robust_fn,
                {
                    "records": valid_records + bad_records,
                    "eps_total": eps_per_epoch,
                    "delta": 1e-5,
                    "rng": np.random.default_rng(4000 + epoch),
                },
            )
            self.assertIsInstance(payload, dict)
            self.assertIn("mrp", payload)
            brain = pc.CalibratedArchetypeBrain(payload, trust_region=trust_region)
            # Check trust-region bounds on calibrated multipliers if exposed
            if hasattr(brain, "multipliers") and isinstance(brain.multipliers, dict):
                for mkey, mval in brain.multipliers.items():
                    arr = np.asarray(mval, dtype=float)
                    self.assertTrue(np.all(np.isfinite(arr)), f"[ENGINE][F8] Non-finite multiplier {mkey}")
                    self.assertTrue(
                        np.all(arr >= 1.0 - trust_region - 1e-5) and np.all(arr <= 1.0 + trust_region + 1e-5),
                        f"[ENGINE][F8] Multiplier {mkey} violated trust_region={trust_region}",
                    )
            eng = engine_mod.Engine(
                pop_ko,
                B=backend_mod.Backend("numpy"),
                brain=brain,
                clock=clock_mod.WorldClock(),
                t_start=epoch * DAY_SECONDS + 8.0 * 3600.0,
                weather_seed=2026 + epoch,
            )
            eng.step(1800.0)
            x, z = eng.positions()
            self.assertEqual(len(x), 500)
            self.assertEqual(len(z), 500)
            self.assertTrue(np.all(np.isfinite(x)) and np.all(np.isfinite(z)))
            self.assertGreater(int(eng.stats.get("ticks", 0)), 0)

    @e2e_meta(4, ("F3", "F4", "F5", "F6", "F7", "F9", "F10", "F11"))
    def test_scenario2_sim2real2sim_bench_scientific_claims(self) -> None:
        """Scenario 2: Full Sim2Real2Sim-Bench JSON provenance & 4 core scientific acceptance claims."""
        if not RESULTS_JSON_PATH.exists():
            fail_contract(self, "MISSING", "F10", f"Results JSON missing: {RESULTS_JSON_PATH}")
        data, fin_errs = load_json_strict_finite(RESULTS_JSON_PATH)
        self.assertEqual(fin_errs, [], f"[HYGIENE][F10] Non-finite JSON entries: {fin_errs[:5]}")

        # Provenance gate
        meta = data.get("metadata")
        if not isinstance(meta, dict):
            fail_contract(self, "SCHEMA", "F11", "Missing top-level 'metadata' manifest in results JSON.")
        self.assertIs(meta.get("reportable"), True, "[PROVENANCE][F11] metadata.reportable must be True")
        self.assertEqual(int(meta.get("pool_size_adults", -1)), 4391371, "[PROVENANCE][F9] pool_size_adults must be 4391371")
        self.assertIs(meta.get("u00b7_clean"), True, "[PROVENANCE][F16] metadata.u00b7_clean must be True")
        domains = meta.get("domains", [])
        self.assertGreaterEqual(len(domains), 4, f"[PROVENANCE][F9] Expected >= 4 grounded domains, got {domains}")
        missing_exps = [k for k in CANONICAL_EXP_KEYS if k not in data]
        if missing_exps:
            fail_contract(self, "SCHEMA", "F10", f"Missing canonical experiment sections: {missing_exps}")

        def _assert_paired_claim(
            section: Any,
            prop_pat: str,
            base_pat: str,
            target_ctx_pat: str,
            claim_tag: str,
            feature_id: str,
            desc: str,
        ) -> None:
            pairs = extract_paired_regime_comparisons(section, prop_pat, base_pat)
            valid_pairs = [
                p
                for p in pairs
                if math.isfinite(p["proposed_val"]) and math.isfinite(p["baseline_val"])
            ]
            if not valid_pairs:
                prop_all = collect_matching_metrics(section, prop_pat)
                base_all = collect_matching_metrics(section, base_pat)
                fail_contract(
                    self,
                    claim_tag,
                    feature_id,
                    f"{desc}: found 0 paired regime comparisons "
                    f"(unpaired matches: proposed={len(prop_all)}, baseline={len(base_all)}).",
                )

            wins = [p for p in valid_pairs if abs(p["proposed_val"]) < abs(p["baseline_val"])]
            if not wins:
                sample = [
                    f"{p['context']}: {p['proposed_key']}={p['proposed_val']:.4g} vs "
                    f"{p['baseline_key']}={p['baseline_val']:.4g}"
                    for p in valid_pairs[:4]
                ]
                fail_contract(
                    self,
                    claim_tag,
                    feature_id,
                    f"{desc}: proposed method lost in all {len(valid_pairs)} paired regime(s): {sample}",
                )

            target_rx = re.compile(target_ctx_pat, re.IGNORECASE)
            target_pairs = [
                p
                for p in valid_pairs
                if target_rx.search(f"{p['context']} {p['proposed_key']} {p['baseline_key']}")
            ]
            if target_pairs:
                target_wins = [
                    p for p in target_pairs if abs(p["proposed_val"]) < abs(p["baseline_val"])
                ]
                if not target_wins:
                    sample = [
                        f"{p['context']}: {p['proposed_key']}={p['proposed_val']:.4g} vs "
                        f"{p['baseline_key']}={p['baseline_val']:.4g}"
                        for p in target_pairs[:4]
                    ]
                    fail_contract(
                        self,
                        claim_tag,
                        feature_id,
                        f"{desc}: proposed method failed to beat baseline in target regime(s): {sample}",
                    )

        # Claim (a): SVT-Cadence outperforms Periodic RDP under sparse/step-shock regimes (paired)
        _assert_paired_claim(
            data["exp_s2_cadence"],
            prop_pat=r"(?:svt(?:_cadence)?.*(?:mape|err|mse|rmse|loss)|(?:mape|err|mse|rmse|loss).*svt|svt_cadence)",
            base_pat=r"(?:periodic(?:_rdp)?.*(?:mape|err|mse|rmse|loss)|(?:mape|err|mse|rmse|loss).*periodic|best_periodic|periodic_rdp)",
            target_ctx_pat=r"(?:step|sparse|shock|multi_shock|abrupt|regime_shift)",
            claim_tag="CLAIM-A",
            feature_id="F4",
            desc="exp_s2_cadence SVT-Cadence vs Periodic RDP",
        )

        # Claim (b): DPS-RC-DT reduces heterogeneous Simpson bias vs unweighted RC-DT / Standard MRP (paired, |bias|)
        _assert_paired_claim(
            data["exp_s1_performative"],
            prop_pat=r"(?:dps_rc_dt|dps.*(?:mape|err|bias|mae|rmse)|(?:mape|err|bias|mae|rmse).*dps)",
            base_pat=r"(?:unweighted_rc_dt|rcdt_only|std_btr_mrp|std_mrp|standard_mrp|naive_mrp|std_mape|unweighted.*(?:mape|err|bias|mae|rmse)|(?:mape|err|bias).*unweighted)",
            target_ctx_pat=r"(?:hetero|simpson|skew)",
            claim_tag="CLAIM-B",
            feature_id="F5",
            desc="exp_s1_performative DPS-RC-DT vs unweighted/standard baseline",
        )

        # Claim (c): Factor-DP-MRP improves over Full DP covariance at higher d / small N (paired)
        _assert_paired_claim(
            data["exp_s5_multivariate"],
            prop_pat=r"(?:factor_dp.*(?:w2|err|mape|frob)|(?:w2|err|mape|frob).*factor_dp|factor_dp_mrp)",
            base_pat=r"(?:(?:full_dp|multivariate_covariance_mrp|multivariate_mrp|analyze_gauss).*(?:w2|err|mape|frob)?|(?:w2|err|mape|frob).*(?:full_dp|multivariate(?:_covariance)?_mrp|analyze_gauss))",
            target_ctx_pat=r"(?:d[_=]?8|d[_=]?12|high_d|small_n|low_n|strict)",
            claim_tag="CLAIM-C",
            feature_id="F7",
            desc="exp_s5_multivariate Factor-DP-MRP vs Full DP covariance",
        )

        # Claim (d): 4-cohort Sybil defense holds across >= 6 attack types + SOTA baselines
        s3 = data["exp_s3_sybil"]
        attacks_trees = find_subtrees(s3, r"^attacks$")
        n_attacks = 0
        for _, sub in attacks_trees:
            if isinstance(sub, (dict, list)):
                n_attacks = max(n_attacks, len(sub))
        self.assertGreaterEqual(
            n_attacks,
            6,
            f"[CLAIM-D][F6] exp_s3_sybil must evaluate >= 6 Sybil attack vectors, found {n_attacks}.",
        )
        s3_str = str(s3).lower()
        self.assertTrue(
            any(tok in s3_str for tok in ("4_cohort", "four_cohort", "all_cohort", "cohort_sybil", "control")),
            "[CLAIM-D][F6] exp_s3_sybil missing 4-cohort Sybil adversary evaluation.",
        )
        self.assertTrue(
            any(tok in s3_str for tok in ("huber", "geometric_median", "coordinate_median", "iterative_filtering")),
            "[CLAIM-D][F6] exp_s3_sybil missing SOTA robust/DP baseline comparisons.",
        )

    @e2e_meta(4, ("F12", "F13", "F16"))
    def test_scenario3_figure_regeneration_snupi_compliance(self) -> None:
        """Scenario 3: Sandboxed /tmp regeneration of gen_paper4_figures.py + PDF/PNG/SNUPI QA + zero repo mutation."""
        if not FIG_SCRIPT_PATH.exists() or not RESULTS_JSON_PATH.exists():
            fail_contract(self, "MISSING", "F13", "gen_paper4_figures.py or sim2real2sim_theory_results.json missing.")

        # Pre-check SNUPI compliance & zero fabrication before staging
        src = FIG_SCRIPT_PATH.read_text(encoding="utf-8")
        src_upper = src.upper()
        missing_tokens = [t for t in SNUPI_CORE_PALETTE if t.upper() not in src_upper]
        if missing_tokens:
            fail_contract(self, "STYLE", "F12", f"gen_paper4_figures.py missing SNUPI tokens: {missing_tokens}")

        ftree_s3 = ast.parse(src)
        lits = extract_non_docstring_string_literals(src)
        banned_cmaps = {c.lower() for c in BANNED_RAINBOW_CMAPS}
        cmap_hits = [(ln, v) for ln, v in lits if v.strip().lower() in banned_cmaps]
        for node in ast.walk(ftree_s3):
            if isinstance(node, ast.Attribute) and node.attr.lower() in banned_cmaps:
                cmap_hits.append((getattr(node, "lineno", 0), node.attr))
        if cmap_hits:
            fail_contract(self, "STYLE", "F12", f"Banned rainbow colormap(s) in figure script: {cmap_hits}")
        banned_hex = {c.lower() for c in BANNED_TRAFFIC_LIGHT_HEX}
        hex_hits = [(ln, v) for ln, v in lits if v.strip().lower() in banned_hex]
        if hex_hits:
            fail_contract(self, "STYLE", "F12", f"Banned traffic-light hex colors in figure script: {hex_hits}")

        before_snap = snapshot_dir(PAPER4_DIR)
        with tempfile.TemporaryDirectory(prefix="paper4_figs_", dir="/tmp") as tmpdir:
            troot = Path(tmpdir)
            (troot / "figures").mkdir(parents=True, exist_ok=True)
            shutil.copy2(FIG_SCRIPT_PATH, troot / FIG_SCRIPT_PATH.name)
            shutil.copy2(RESULTS_JSON_PATH, troot / RESULTS_JSON_PATH.name)
            # Copy any sibling helper .py modules (excluding experiment runner)
            for pyf in PAPER4_DIR.glob("*.py"):
                if pyf.name not in (FIG_SCRIPT_PATH.name, EXP_SCRIPT_PATH.name):
                    shutil.copy2(pyf, troot / pyf.name)

            env = os.environ.copy()
            env["MPLBACKEND"] = "Agg"
            proc = subprocess.run(
                [sys.executable, str(troot / FIG_SCRIPT_PATH.name)],
                cwd=str(troot),
                env=env,
                capture_output=True,
                text=True,
                timeout=120,
                check=False,
            )
            if proc.returncode != 0:
                fail_contract(
                    self,
                    "EXEC",
                    "F13",
                    f"gen_paper4_figures.py failed in sandbox (rc={proc.returncode}): {proc.stderr[-600:]}",
                )

            out_pdfs = sorted((troot / "figures").glob("*.pdf"))
            if not out_pdfs:
                out_pdfs = sorted(troot.glob("fig*.pdf"))
            self.assertGreaterEqual(
                len(out_pdfs),
                4,
                f"[EXEC][F13] Sandbox regeneration produced only {len(out_pdfs)} PDFs (expected >= 4).",
            )

            PIL_Image = load_module_or_fail(self, "PIL.Image", "F12")
            pdfinfo = shutil.which("pdfinfo")

            for pdf in out_pdfs:
                raw_pdf = pdf.read_bytes()
                self.assertGreater(len(raw_pdf), 5000, f"[EXEC][F13] Regenerated PDF too small: {pdf.name}")
                self.assertTrue(raw_pdf.startswith(b"%PDF-"), f"[EXEC][F13] Invalid PDF header: {pdf.name}")
                self.assertTrue(
                    (b"/TrueType" in raw_pdf) or (b"/FontFile2" in raw_pdf) or (b"/Type0" in raw_pdf),
                    f"[STYLE][F12] Vector PDF {pdf.name} missing embedded Type42/TrueType font objects.",
                )
                if pdfinfo:
                    pinfo = subprocess.run([pdfinfo, str(pdf)], capture_output=True, text=True, check=False)
                    self.assertEqual(pinfo.returncode, 0, f"[EXEC][F13] pdfinfo failed on {pdf.name}")
                    pm = re.search(r"Pages:\s+(\d+)", pinfo.stdout)
                    self.assertIsNotNone(pm)
                    self.assertEqual(int(pm.group(1)), 1, f"[EXEC][F13] Figure {pdf.name} should be 1 page, got {pm.group(1)}")

                png = pdf.with_suffix(".png")
                self.assertTrue(png.exists(), f"[EXEC][F13] Missing freshly generated PNG for {pdf.name}")
                self.assertGreater(png.stat().st_size, 5000)
                with PIL_Image.open(png) as img:
                    rgb = img.convert("RGB")
                    w_px, h_px = rgb.size
                    self.assertGreaterEqual(w_px, 800, f"[STYLE][F12] {png.name} width {w_px}px < 800px")
                    self.assertGreaterEqual(h_px, 300, f"[STYLE][F12] {png.name} height {h_px}px < 300px")
                    # 4-corner white canvas verification (#FFFFFF -> RGB >= 250)
                    corners = [
                        rgb.getpixel((2, 2)),
                        rgb.getpixel((w_px - 3, 2)),
                        rgb.getpixel((2, h_px - 3)),
                        rgb.getpixel((w_px - 3, h_px - 3)),
                    ]
                    for c_idx, px in enumerate(corners):
                        self.assertTrue(
                            all(ch >= 250 for ch in px),
                            f"[STYLE][F12] {png.name} corner {c_idx} RGB={px} is not clean #FFFFFF white canvas.",
                        )

        after_snap = snapshot_dir(PAPER4_DIR)
        self.assertEqual(
            before_snap,
            after_snap,
            "[SANDBOX][F13] Figure regeneration mutated files inside repository working tree!",
        )

    @e2e_meta(4, ("F14", "F15", "F16"))
    def test_scenario4_overleaf_zip_standalone_build(self) -> None:
        """Scenario 4: Standalone Overleaf ZIP build in fresh /tmp (pdflatex+bibtex+2x pdflatex, >=9pp, zero U+00B7)."""
        if not OVERLEAF_ZIP_PATH.exists():
            fail_contract(self, "MISSING", "F15", f"Overleaf ZIP missing: {OVERLEAF_ZIP_PATH}")

        pdflatex = shutil.which("pdflatex")
        bibtex = shutil.which("bibtex")
        if not pdflatex or not bibtex:
            fail_contract(self, "ENV", "F15", f"LaTeX toolchain missing: pdflatex={pdflatex}, bibtex={bibtex}")

        before_snap = snapshot_dir(PAPER4_DIR)
        with tempfile.TemporaryDirectory(prefix="paper4_overleaf_", dir="/tmp") as tmpdir:
            troot = Path(tmpdir)
            troot_resolved = troot.resolve()
            with zipfile.ZipFile(OVERLEAF_ZIP_PATH, "r") as zf:
                bad = zf.testzip()
                self.assertIsNone(bad, f"[ZIP][F15] Corrupt Overleaf ZIP entry: {bad}")
                # Safe extraction guarding against zip-slip path traversal and symlink entries
                for member in zf.infolist():
                    if stat.S_ISLNK(member.external_attr >> 16):
                        fail_contract(
                            self,
                            "SECURITY",
                            "F15",
                            f"Symlink entry forbidden in Overleaf ZIP: {member.filename}",
                        )
                    dest = (troot / member.filename).resolve()
                    if not dest.is_relative_to(troot_resolved):
                        fail_contract(self, "SECURITY", "F15", f"Unsafe path in Overleaf ZIP: {member.filename}")
                zf.extractall(troot)

            # Pre-compile U+00B7 hygiene check on all extracted .tex/.bib files
            u00b7_hits: list[str] = []
            for p in troot.rglob("*"):
                if p.is_file() and p.suffix.lower() in {".tex", ".bib", ".sty", ".cls"}:
                    u00b7_hits.extend(scan_u00b7_in_file(p))
            if u00b7_hits:
                fail_contract(self, "HYGIENE", "F16", f"Forbidden U+00B7 in Overleaf ZIP sources: {u00b7_hits[:6]}")

            tex_candidates = sorted(troot.rglob("main.tex"))
            if not tex_candidates:
                tex_candidates = sorted(troot.rglob("*.tex"))
            if not tex_candidates:
                fail_contract(self, "ZIP", "F15", "Overleaf ZIP contains no .tex source file.")
            main_tex = tex_candidates[0]
            build_dir = main_tex.parent
            stem = main_tex.stem

            # Full 4-pass build: pdflatex -> bibtex -> pdflatex -> pdflatex
            cmds = [
                [pdflatex, "-interaction=nonstopmode", "-halt-on-error", main_tex.name],
                [bibtex, stem],
                [pdflatex, "-interaction=nonstopmode", "-halt-on-error", main_tex.name],
                [pdflatex, "-interaction=nonstopmode", "-halt-on-error", main_tex.name],
            ]
            for step_idx, cmd in enumerate(cmds, start=1):
                proc = subprocess.run(
                    cmd,
                    cwd=str(build_dir),
                    capture_output=True,
                    text=True,
                    timeout=120,
                    check=False,
                )
                if proc.returncode != 0:
                    tail = (proc.stdout + "\n" + proc.stderr)[-800:]
                    fail_contract(
                        self,
                        "BUILD",
                        "F15",
                        f"Overleaf build step {step_idx} ({' '.join(cmd)}) failed (rc={proc.returncode}):\n{tail}",
                    )

            built_pdf = build_dir / f"{stem}.pdf"
            self.assertTrue(built_pdf.exists() and built_pdf.stat().st_size > 50_000, "[BUILD][F15] Compiled PDF missing/small")

            # Verify zero undefined citations/references in log & blg
            log_path = build_dir / f"{stem}.log"
            log_text = log_path.read_text(encoding="utf-8", errors="replace") if log_path.exists() else ""
            for pat, desc in [
                (r"Citation\s+`[^']+'\s+on page\s+\d+\s+undefined", "Undefined citation"),
                (r"Reference\s+`[^']+'\s+on page\s+\d+\s+undefined", "Undefined reference"),
                (r"There were undefined (?:references|citations)", "Undefined refs/citations"),
                (r"Label\(s\) may have changed", "Unconverged labels"),
            ]:
                m = re.search(pat, log_text)
                if m:
                    fail_contract(self, "BUILD", "F15", f"Overleaf build log warning ({desc}): {m.group(0)}")

            blg_path = build_dir / f"{stem}.blg"
            if blg_path.exists():
                blg_text = blg_path.read_text(encoding="utf-8", errors="replace")
                if "I didn't find a database entry for" in blg_text:
                    fail_contract(self, "BUILD", "F15", "Overleaf BibTeX missing database entry in .blg")

            # Verify page count >= 9 via pdfinfo
            pdfinfo = shutil.which("pdfinfo")
            if pdfinfo:
                pinfo = subprocess.run([pdfinfo, str(built_pdf)], capture_output=True, text=True, check=False)
                self.assertEqual(pinfo.returncode, 0)
                pm = re.search(r"Pages:\s+(\d+)", pinfo.stdout)
                self.assertIsNotNone(pm)
                pages = int(pm.group(1))
                self.assertGreaterEqual(
                    pages,
                    9,
                    f"[CONTRACT][F15] Standalone Overleaf PDF compiled to {pages} pages; acceptance target requires >= 9 pages.",
                )

            # Optional pdftotext check for U+00B7, [?], ??
            pdftotext = shutil.which("pdftotext")
            if pdftotext:
                pt = subprocess.run([pdftotext, str(built_pdf), "-"], capture_output=True, text=True, check=False)
                if pt.returncode == 0:
                    self.assertNotIn(MIDDLE_DOT_CHAR, pt.stdout, "[HYGIENE][F16] Compiled PDF text contains U+00B7!")
                    self.assertNotIn("[?]", pt.stdout, "[BUILD][F15] Compiled PDF text contains unresolved '[?]' citation!")
                    self.assertNotIn("??", pt.stdout, "[BUILD][F15] Compiled PDF text contains unresolved '??' reference!")

        after_snap = snapshot_dir(PAPER4_DIR)
        self.assertEqual(
            before_snap,
            after_snap,
            "[SANDBOX][F15] Standalone Overleaf ZIP build mutated files inside repository working tree!",
        )

    @e2e_meta(4, ("F1", "F9", "F11", "F13", "F15", "F16", "F18"))
    def test_scenario5_whole_repo_privacy_reproducibility_audit(self) -> None:
        """Scenario 5: Whole-repository Paper 4 privacy, provenance, anti-fabrication, wording, U+00B7 & F18 voice audit."""
        issues: list[str] = []

        # 1. Provenance SHA-256 & manifest checks
        if not RESULTS_JSON_PATH.exists() or not EXP_SCRIPT_PATH.exists():
            fail_contract(self, "MISSING", "F11", "Missing experiment script or results JSON.")
        data, fin_errs = load_json_strict_finite(RESULTS_JSON_PATH)
        if fin_errs:
            issues.append(f"Non-finite JSON entries: {fin_errs[:3]}")

        meta = data.get("metadata")
        if not isinstance(meta, dict):
            issues.append("results JSON missing 'metadata' manifest")
        else:
            actual_sha = sha256_file(EXP_SCRIPT_PATH)
            rec_sha = str(meta.get("source_sha256", "")).lower()
            if rec_sha != actual_sha.lower():
                issues.append(f"metadata.source_sha256 ({rec_sha[:12]}...) != sha256(run_sim2real2sim_experiments.py) ({actual_sha[:12]}...)")
            if meta.get("reportable") is not True:
                issues.append(f"metadata.reportable is not True ({meta.get('reportable')})")
            if meta.get("u00b7_clean") is not True:
                issues.append(f"metadata.u00b7_clean is not True ({meta.get('u00b7_clean')})")
            if int(meta.get("pool_size_adults", -1)) != 4391371:
                issues.append(f"metadata.pool_size_adults={meta.get('pool_size_adults')} != 4391371")

        # 2. Whole-repo zero U+00B7 scan
        u00b7_hits: list[str] = []
        for p in iter_paper4_hygiene_files():
            u00b7_hits.extend(scan_u00b7_in_file(p))
        if u00b7_hits:
            issues.append(f"U+00B7 hygiene violations ({len(u00b7_hits)}): {u00b7_hits[:4]}")

        # 3. Anti-fabrication & zero banned rainbow colormaps in figure script
        if FIG_SCRIPT_PATH.exists():
            fsrc = FIG_SCRIPT_PATH.read_text(encoding="utf-8")
            ftree = ast.parse(fsrc)
            for node in ast.walk(ftree):
                if isinstance(node, ast.IfExp):
                    seg = ast.get_source_segment(fsrc, node) or ""
                    if re.search(r"fixed_l\d_mape|ap_mrp_tree_mape", seg, flags=re.IGNORECASE):
                        issues.append(f"Hardcoded Fig 2B curve splicing at line {getattr(node, 'lineno', 0)}")
                        break
            flits = [v for _, v in extract_non_docstring_string_literals(fsrc)]
            banned_cmaps = {c.lower() for c in BANNED_RAINBOW_CMAPS}
            has_banned_cmap = any(v.strip().lower() in banned_cmaps for v in flits) or any(
                isinstance(n, ast.Attribute) and n.attr.lower() in banned_cmaps
                for n in ast.walk(ftree)
            )
            if has_banned_cmap:
                issues.append("Banned rainbow/diverging colormap (e.g. 'RdYlGn_r') still present in gen_paper4_figures.py")

        # 4. Honest census-grounded synthetic population wording (no false real-microdata claims)
        banned_wording = re.compile(
            r"real\s+adult\s+korean\s+microdata|4\.39m\s+real\s+(?:adult|korean)",
            re.IGNORECASE,
        )
        for p in (MAIN_TEX_PATH, EXP_SCRIPT_PATH):
            if p.exists():
                txt = p.read_text(encoding="utf-8", errors="replace")
                if p.suffix == ".tex":
                    txt = strip_tex_comments(txt)
                m = banned_wording.search(txt)
                if m:
                    issues.append(f"Overclaimed microdata wording in {p.name}: '{m.group(0)}'")

        # 5. Experiment script must NOT cap the adult pool at 300,000
        exp_src = EXP_SCRIPT_PATH.read_text(encoding="utf-8", errors="replace")
        if re.search(r"LIMIT\s+300000|load_ko_adults\(\s*300000|n_adults\s*=\s*300_?000", exp_src, flags=re.IGNORECASE):
            issues.append("run_sim2real2sim_experiments.py still caps adult pool at 300,000 instead of loading full 4.39M pool")

        # 6. Feature F18 human academic writing voice audit on main.tex
        if MAIN_TEX_PATH.exists():
            raw_tex = load_full_tex_source(MAIN_TEX_PATH)
            full_prose = extract_latex_prose(raw_tex)
            main_body_tex = extract_main_body_tex(raw_tex)
            main_prose = extract_latex_prose(main_body_tex)
            voice_hits: list[str] = []

            for label, pat in BANNED_AI_CLICHE_PATTERNS:
                if re.search(pat, full_prose, flags=re.IGNORECASE):
                    voice_hits.append(f"cliche '{label}'")
            for label, pat in ROBOTIC_SIGNPOST_PATTERNS:
                if re.search(pat, full_prose, flags=re.IGNORECASE):
                    voice_hits.append(f"robotic signpost '{label}'")
            for label, pat in BREATHLESS_SUPERLATIVE_PATTERNS:
                if re.search(pat, main_prose, flags=re.IGNORECASE):
                    voice_hits.append(f"breathless superlative '{label}'")

            words = re.findall(r"[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*", main_prose)
            word_count = max(len(words), 1)
            em_dashes = len(re.findall(r"(?<!-)---(?!-)|\u2014", main_prose))
            em_density = 1000.0 * em_dashes / word_count
            if em_density > 2.5 or em_dashes > 8:
                voice_hits.append(f"em-dash overuse ({em_dashes} total, {em_density:.2f}/1k words)")

            list_blocks = re.findall(
                r"\\begin\{(itemize|enumerate)\}(.*?)\\end\{\1\}",
                main_body_tex,
                flags=re.DOTALL,
            )
            bold_lead_lists = sum(
                1
                for _, blk in list_blocks
                if len(re.findall(r"\\item(?:\s*\[[^\]]*\])?\s*\\(?:textbf|emph)\{", blk)) >= 3
            )
            if bold_lead_lists > 1:
                voice_hits.append(f"{bold_lead_lists} repetitive bold-lead bullet lists (max 1)")

            excl = count_prose_exclamation_marks(main_prose)
            if excl > 0:
                voice_hits.append(f"{excl} prose exclamation mark(s)")

            if voice_hits:
                issues.append(f"F18 human-voice violations in main.tex: {', '.join(voice_hits[:6])}")

        if issues:
            fail_contract(self, "AUDIT", "F11/F13/F15/F16/F18", " | ".join(issues))


if __name__ == "__main__":
    unittest.main()
