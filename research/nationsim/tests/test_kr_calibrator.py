"""Tests for KoreanStatsCalibrator, panel-diversity RealityAuditor checks, and
MacroCoupler closed-loop calibration / panel survey integration.

Runnable both directly via:
    python3 research/nationsim/tests/test_kr_calibrator.py
and via pytest.
"""
from __future__ import annotations

import json
import socket
import sys
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

# Ensure research/ is importable when executed directly as a script
_RESEARCH_DIR = Path(__file__).resolve().parents[2]
if str(_RESEARCH_DIR) not in sys.path:
    sys.path.insert(0, str(_RESEARCH_DIR))

from nationsim.kr_calibrator import (  # noqa: E402
    DEFAULT_KOSIS_SIDO_POP,
    SIDO_WEIGHT_MAX,
    SIDO_WEIGHT_MIN,
    KoreanStatsCalibrator,
)
from nationsim.macro_bridge import MacroCoupler, MacroHttpClient, MindSocialClient  # noqa: E402
from nationsim.sim_audit import RealityAuditor  # noqa: E402


def _unused_local_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def _base_world_snap() -> dict:
    return {
        "clock": {"day": 2, "hour": 14.0, "weekday": 2, "weekend": False, "game_s": 2 * 86400 + 14 * 3600},
        "agents": 10000,
        "activities": {
            "home": 3200,
            "work": 3600,
            "school": 1100,
            "shop": 900,
            "leisure": 600,
            "transit": 600,
        },
        "hot_tiles": [["0,0", 400], ["1,0", 350]],
    }


def _healthy_panel_survey() -> dict:
    return {
        "sampleCount": 120,
        "weighted": {
            "meanLifeSat": 6.35,
            "lonelyRate": 0.22,
            "stressRate": 0.26,
        },
        "diversity": {
            "meanOpinionSd": 1.18,
            "sdRatioVsRef": 0.88,
            "likertEntropyMean": 2.05,
            "modeCollapseRisk": "low",
            "testRetestConsistency": 0.84,
        },
        "behavioralGames": {
            "dictatorShareMean": 0.31,
            "publicGoodsContribMean": 0.52,
        },
    }


def _make_mock_macro_calib_server():
    box = {
        "calibrate_received": [],
        "micro_received": [],
        "state": {
            "economy": {"cpiYoY": 2.4, "unemploymentRate": 0.036},
            "governance": {
                "seoul": {"satisfaction": 62.0},
                "national": {"satisfaction": 59.0},
            },
            "shocks": [],
        },
        "directives": {
            "worldBrief": {"headline": "Korean economy stable."},
            "scheduleOverrides": [],
        },
        "news": [{"id": "n1", "headline": "CPI stable near 2.4%."}],
        "calibration": {"ok": True, "cycles": 0, "estimated": True},
    }

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            return

        def _send_json(self, code: int, obj):
            body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def _read_body(self) -> dict:
            length = int(self.headers.get("Content-Length", "0") or 0)
            raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
            return json.loads(raw or "{}")

        def do_GET(self):
            path = self.path.split("?", 1)[0]
            if path == "/healthz":
                self._send_json(200, {"ok": True})
            elif path == "/state":
                self._send_json(200, box["state"])
            elif path == "/directives":
                self._send_json(200, box["directives"])
            elif path == "/news":
                self._send_json(200, {"ok": True, "items": box["news"]})
            elif path == "/calibration":
                self._send_json(200, box["calibration"])
            else:
                self._send_json(404, {"ok": False})

        def do_POST(self):
            path = self.path.split("?", 1)[0]
            body = self._read_body()
            if path == "/micro":
                box["micro_received"].append(body)
                self._send_json(200, {"ok": True})
            elif path == "/calibrate":
                box["calibrate_received"].append(body)
                box["calibration"]["cycles"] += 1
                box["state"]["economy"]["cpiYoY"] = 2.1
                self._send_json(200, {"ok": True, "applied": True, "gainK": body.get("gainK")})
            else:
                self._send_json(404, {"ok": False})

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, thread, f"http://127.0.0.1:{server.server_address[1]}", box


def _make_mock_mind_calib_server():
    box = {
        "panel_requests": [],
        "calibrate_received": [],
        "grounding_queries": [],
        "social_ticks": [],
        "briefs": [],
        "sentiment": {
            "sampleCount": 80,
            "meanMood": 0.10,
            "lonelyRate": 0.36,
            "stressRate": 0.42,
        },
        "panel_survey": {
            "sampleCount": 80,
            "weighted": {
                "meanLifeSat": 5.2,
                "lonelyRate": 0.36,
                "stressRate": 0.42,
            },
            "diversity": {
                "meanOpinionSd": 1.05,
                "sdRatioVsRef": 0.80,
                "likertEntropyMean": 1.95,
                "modeCollapseRisk": "low",
                "testRetestConsistency": 0.81,
            },
            "behavioralGames": {
                "dictatorShareMean": 0.29,
                "publicGoodsContribMean": 0.48,
            },
        },
        "calibration": {"ok": True, "cycles": 0, "estimated": True},
    }

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            return

        def _send_json(self, code: int, obj):
            body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def _read_body(self) -> dict:
            length = int(self.headers.get("Content-Length", "0") or 0)
            raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
            return json.loads(raw or "{}")

        def do_GET(self):
            path, _, query = self.path.partition("?")
            if path == "/sentiment":
                self._send_json(200, box["sentiment"])
            elif path == "/grounding":
                box["grounding_queries"].append(query)
                self._send_json(200, {"ok": True, "query": query, "grounded": True})
            elif path == "/panel-survey/latest":
                self._send_json(200, box["panel_survey"])
            elif path == "/calibration":
                self._send_json(200, box["calibration"])
            else:
                self._send_json(404, {"ok": False})

        def do_POST(self):
            path = self.path.split("?", 1)[0]
            body = self._read_body()
            if path == "/social-tick":
                box["social_ticks"].append(body)
                self._send_json(200, {"ok": True})
            elif path == "/world-brief":
                box["briefs"].append(body)
                self._send_json(200, {"ok": True})
            elif path == "/panel-survey":
                box["panel_requests"].append(body)
                self._send_json(200, box["panel_survey"])
            elif path == "/calibrate":
                box["calibrate_received"].append(body)
                box["calibration"]["cycles"] += 1
                # Simulate mind-service shifting closer to Korean benchmarks after calibration
                box["sentiment"]["lonelyRate"] = 0.24
                box["sentiment"]["stressRate"] = 0.28
                self._send_json(200, {"ok": True, "applied": True, "gainK": body.get("gainK")})
            else:
                self._send_json(404, {"ok": False})

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, thread, f"http://127.0.0.1:{server.server_address[1]}", box


class TestRealityAuditorPanelDiversity(unittest.TestCase):
    def setUp(self):
        self.auditor = RealityAuditor()
        self.snap = _base_world_snap()

    def test_healthy_panel_survey_passes_all_panel_diversity_checks(self):
        rep = self.auditor.evaluate(self.snap, panel_survey=_healthy_panel_survey())
        self.assertTrue(rep["ok"])
        self.assertEqual(rep["status"], "ok")
        self.assertEqual(rep["score"], 100)
        by_id = {c["id"]: c for c in rep["checks"]}
        for cid in (
            "panel_variance_ratio",
            "panel_test_retest",
            "panel_kosis_life_sat",
            "panel_kosis_lonely",
        ):
            self.assertIn(cid, by_id)
            self.assertEqual(by_id[cid]["domain"], "panel_diversity")
            self.assertEqual(by_id[cid]["status"], "ok")
            self.assertNotEqual(by_id[cid]["measured"], by_id[cid]["estimated"])

    def test_variance_collapsed_panel_triggers_alerts(self):
        collapsed = {
            "sampleCount": 90,
            "weighted": {
                "meanLifeSat": 3.5,   # |3.5 - 6.4| = 2.9 > 1.5 -> alert
                "lonelyRate": 0.55,   # |0.55 - 0.211| = 0.339 > 0.16 -> alert
                "stressRate": 0.60,
            },
            "diversity": {
                "meanOpinionSd": 0.22,
                "sdRatioVsRef": 0.25,          # < 0.45 -> alert (variance compression)
                "likertEntropyMean": 0.55,
                "modeCollapseRisk": "high",
                "testRetestConsistency": 0.40, # < 0.50 -> alert
            },
        }
        rep = self.auditor.evaluate(self.snap, panel_survey=collapsed)
        self.assertEqual(rep["status"], "alert")
        by_id = {c["id"]: c for c in rep["checks"]}
        self.assertEqual(by_id["panel_variance_ratio"]["status"], "alert")
        self.assertEqual(by_id["panel_test_retest"]["status"], "alert")
        self.assertEqual(by_id["panel_kosis_life_sat"]["status"], "alert")
        self.assertEqual(by_id["panel_kosis_lonely"]["status"], "alert")

        # Also check mid-range drift thresholds
        drifted = {
            "sampleCount": 60,
            "weighted": {"meanLifeSat": 5.3, "lonelyRate": 0.33},
            "diversity": {"sdRatioVsRef": 0.55, "testRetestConsistency": 0.60},
        }
        rep_d = self.auditor.evaluate(self.snap, panel_survey=drifted)
        by_id_d = {c["id"]: c for c in rep_d["checks"]}
        self.assertEqual(by_id_d["panel_variance_ratio"]["status"], "drift")
        self.assertEqual(by_id_d["panel_test_retest"]["status"], "drift")
        self.assertEqual(by_id_d["panel_kosis_life_sat"]["status"], "drift")
        self.assertEqual(by_id_d["panel_kosis_lonely"]["status"], "drift")

    def test_panel_checks_skipped_when_none_or_zero_samples(self):
        rep_none = self.auditor.evaluate(self.snap, panel_survey=None)
        rep_zero = self.auditor.evaluate(
            self.snap,
            panel_survey={
                "sampleCount": 0,
                "weighted": {"meanLifeSat": 0.0, "lonelyRate": 0.0},
                "diversity": {"sdRatioVsRef": 0.0, "testRetestConsistency": 0.0},
            },
        )
        for rep in (rep_none, rep_zero):
            panel_ids = [c["id"] for c in rep["checks"] if c["domain"] == "panel_diversity"]
            self.assertEqual(panel_ids, [])
            self.assertEqual(rep["status"], "ok")


class TestKoreanStatsCalibrator(unittest.TestCase):
    def test_kosis_sido_weights_normalization_bounds_and_tvd(self):
        cal = KoreanStatsCalibrator()

        # 1. Exact KOSIS distribution -> weights all ~1.0, TVD ~0.0
        exact = cal.compute_kosis_sido_weights(DEFAULT_KOSIS_SIDO_POP)
        self.assertTrue(exact["ok"])
        self.assertTrue(exact["estimated"])
        self.assertLess(exact["tvd"], 0.005)
        self.assertAlmostEqual(exact["weighted_mean_weight"], 1.0, places=3)
        for w in exact["weights"].values():
            self.assertGreaterEqual(w, SIDO_WEIGHT_MIN)
            self.assertLessEqual(w, SIDO_WEIGHT_MAX)
            self.assertAlmostEqual(w, 1.0, places=2)

        # 2. Heavily skewed sample (95% Seoul, tiny rest) -> clamped to [0.25, 4.0], normalized mean 1.0, TVD reduced
        skewed_counts = {sd: 10 for sd in DEFAULT_KOSIS_SIDO_POP}
        skewed_counts["서울"] = 5000
        skewed = cal.compute_kosis_sido_weights(skewed_counts)
        self.assertTrue(skewed["ok"])
        self.assertGreater(skewed["tvd"], 0.5)
        self.assertLess(skewed["post_tvd"], skewed["tvd"])
        self.assertAlmostEqual(skewed["weighted_mean_weight"], 1.0, places=3)
        for sd, w in skewed["weights"].items():
            self.assertGreaterEqual(w, SIDO_WEIGHT_MIN, msg=f"Weight below min for {sd}")
            self.assertLessEqual(w, SIDO_WEIGHT_MAX, msg=f"Weight above max for {sd}")
        self.assertLess(skewed["weights"]["서울"], skewed["weights"]["경기"])

        # 3. Empty counts degrade cleanly
        empty = cal.compute_kosis_sido_weights({})
        self.assertFalse(empty["ok"])
        self.assertEqual(empty["weights"], {})
        self.assertIsNone(empty["tvd"])

    def test_plan_calibration_normal_vs_shock_dampened_and_ring_buffer(self):
        cal = KoreanStatsCalibrator(base_gain_k=0.25, shock_dampen=0.25, max_history=5)
        audit_rep = {"status": "drift", "score": 80}
        panel = {
            "sampleCount": 100,
            "weighted": {
                "meanLifeSat": 4.0,   # measured 6.4 -> diff +2.4 -> clipped to +2.0
                "lonelyRate": 0.511,  # measured 0.211 -> diff -0.30 -> clipped to -0.20
                "stressRate": 0.159,  # measured 0.259 -> diff +0.10 -> within [-0.20, 0.20]
            },
        }

        # Normal (no shocks): gain_k = 0.25
        plan_norm = cal.plan_calibration(
            audit_rep,
            macro_state={"shocks": []},
            panel_survey=panel,
        )
        self.assertEqual(plan_norm["cycle"], 1)
        self.assertAlmostEqual(plan_norm["gain_k"], 0.25, places=4)
        self.assertFalse(plan_norm["shock_dampened"])
        self.assertEqual(plan_norm["macro_payload"], {"gainK": 0.25, "force": False})
        mp = plan_norm["mind_payload"]
        self.assertAlmostEqual(mp["gainK"], 0.25, places=3)
        self.assertFalse(mp["shockDampened"])
        self.assertAlmostEqual(mp["lonelyDelta"], -0.05, places=4)
        self.assertAlmostEqual(mp["stressDelta"], 0.025, places=4)
        self.assertAlmostEqual(mp["lifeSatDelta"], 0.5, places=4)
        self.assertEqual(mp["varianceFloor"], 0.30)
        self.assertAlmostEqual(mp["measuredAnchors"]["lifeSat10"], 6.4, places=3)
        self.assertTrue(plan_norm["estimated"])

        # Active shock dampens gain_k to 0.25 * 0.25 = 0.0625
        plan_shock = cal.plan_calibration(
            audit_rep,
            macro_state={"shocks": [{"id": "s1", "type": "typhoon"}]},
            panel_survey=panel,
            force=False,
        )
        self.assertAlmostEqual(plan_shock["gain_k"], 0.0625, places=4)
        self.assertTrue(plan_shock["shock_dampened"])
        self.assertTrue(plan_shock["mind_payload"]["shockDampened"])
        self.assertAlmostEqual(plan_shock["mind_payload"]["lonelyDelta"], -0.0125, places=4)

        # force=True bypasses shock dampening
        plan_forced = cal.plan_calibration(
            audit_rep,
            macro_state={"shocks": [{"id": "s1", "type": "typhoon"}]},
            panel_survey=panel,
            force=True,
        )
        self.assertAlmostEqual(plan_forced["gain_k"], 0.25, places=4)
        self.assertFalse(plan_forced["shock_dampened"])
        self.assertTrue(plan_forced["macro_payload"]["force"])

        # Record 8 cycles into max_history=5 ring buffer
        for i in range(8):
            cal.record_cycle(
                plan_norm,
                macro_result={"ok": True},
                mind_result={"ok": i % 2 == 0},
                audit_before={"score": 70 + i},
                audit_after={"score": 80 + i},
            )
        self.assertEqual(len(cal.history), 5)
        self.assertEqual(cal.history[0]["cycle"], 4)
        self.assertEqual(cal.history[-1]["cycle"], 8)
        self.assertEqual(cal.history[-1]["audit_score_before"], 77)
        self.assertEqual(cal.history[-1]["audit_score_after"], 87)

        snap = cal.snapshot()
        self.assertTrue(snap["ok"])
        self.assertEqual(snap["cycles"], 8)
        self.assertTrue(snap["estimated"])
        self.assertTrue(snap["anchors_measured"]["measured"])
        self.assertEqual(len(snap["history"]), 5)
        self.assertEqual(snap["latest"]["cycle"], 8)
        self.assertIsInstance(json.dumps(snap, ensure_ascii=False), str)

    def test_missing_files_fallback_and_custom_anchors_override(self):
        with tempfile.TemporaryDirectory() as td:
            # Completely empty directory: falls back cleanly to documented constants
            cal_empty = KoreanStatsCalibrator(repo_root=td)
            self.assertEqual(cal_empty.sources, [])
            self.assertEqual(len(cal_empty.kosis_sido_shares), 17)
            self.assertAlmostEqual(cal_empty.ref_lonely_rate, 0.211, places=3)
            self.assertAlmostEqual(cal_empty.ref_life_sat_10, 6.4, places=2)

            # Write optional kr-calibration-anchors.json and verify override
            anc_path = Path(td) / "research" / "seoulsim" / "data" / "kr-calibration-anchors.json"
            anc_path.parent.mkdir(parents=True, exist_ok=True)
            anc_path.write_text(
                json.dumps(
                    {
                        "psyche": {
                            "lonelyRate": {"value": 0.205, "measured": True},
                            "stressRate": {"value": 0.248, "measured": True},
                            "lifeSat10": {"value": 6.5, "measured": True},
                        }
                    }
                ),
                encoding="utf-8",
            )
            cal_custom = KoreanStatsCalibrator(repo_root=td)
            self.assertIn("research/seoulsim/data/kr-calibration-anchors.json", cal_custom.sources)
            self.assertAlmostEqual(cal_custom.ref_lonely_rate, 0.205, places=4)
            self.assertAlmostEqual(cal_custom.ref_stress_rate, 0.248, places=4)
            self.assertAlmostEqual(cal_custom.ref_life_sat_10, 6.5, places=3)


class TestMacroCouplerCalibrationLoop(unittest.TestCase):
    def setUp(self):
        self.macro_srv, self.macro_thr, self.macro_url, self.macro_box = _make_mock_macro_calib_server()
        self.mind_srv, self.mind_thr, self.mind_url, self.mind_box = _make_mock_mind_calib_server()

    def tearDown(self):
        self.macro_srv.shutdown()
        self.macro_srv.server_close()
        self.mind_srv.shutdown()
        self.mind_srv.server_close()

    def test_closed_loop_panel_survey_calibration_and_periodic_sync(self):
        mc = MacroHttpClient(self.macro_url, timeout=2.0)
        msc = MindSocialClient(self.mind_url, timeout=2.0)
        aud = RealityAuditor()
        cal = KoreanStatsCalibrator()
        coupler = MacroCoupler(
            mc,
            mind_social_client=msc,
            auditor=aud,
            calibrator=cal,
            macro_every_s=15.0,
            social_every_s=20.0,
            audit_every_s=30.0,
            panel_every_s=45.0,
            calibrate_every_s=60.0,
            auto_calibrate=True,
        )

        # Direct client helper coverage
        g = msc.get_grounding("citizen_001")
        self.assertTrue(g["grounded"])
        self.assertIn("id=citizen_001", self.mind_box["grounding_queries"][0])
        self.assertIsNotNone(msc.get_panel_survey_latest())
        self.assertIsNotNone(msc.get_calibration())
        self.assertIsNotNone(mc.get_calibration())

        snap = _base_world_snap()

        # First sync_step triggers panel survey, audit (with panel_survey), and calibration on both mock servers
        out1 = coupler.sync_step(snap, now_mono=100.0)
        self.assertTrue(out1["ok"])
        self.assertTrue(out1["panel_due"])
        self.assertTrue(out1["calibrate_due"])
        self.assertEqual(len(self.mind_box["panel_requests"]), 1)
        self.assertEqual(len(self.macro_box["calibrate_received"]), 1)
        self.assertEqual(len(self.mind_box["calibrate_received"]), 1)
        self.assertEqual(coupler.panel_runs, 1)
        self.assertEqual(coupler.calibration_cycles, 1)
        self.assertIsNotNone(coupler.panel_survey)
        self.assertIsNotNone(coupler.calibration_result)
        self.assertTrue(coupler.calibration_result["macro_applied"])
        self.assertTrue(coupler.calibration_result["mind_applied"])

        # Audit report received panel_diversity checks
        panel_check_ids = {
            c["id"] for c in coupler.audit_report["checks"] if c["domain"] == "panel_diversity"
        }
        self.assertIn("panel_variance_ratio", panel_check_ids)
        self.assertIn("panel_kosis_life_sat", panel_check_ids)

        # Within cadence window -> no duplicate panel or calibration POSTs
        out2 = coupler.sync_step(snap, now_mono=120.0)
        self.assertFalse(out2["panel_due"])
        self.assertFalse(out2["calibrate_due"])
        self.assertEqual(len(self.mind_box["panel_requests"]), 1)
        self.assertEqual(len(self.macro_box["calibrate_received"]), 1)
        self.assertEqual(len(self.mind_box["calibrate_received"]), 1)

        # After calibrate_every_s (60s) -> runs second panel survey and second calibration
        out3 = coupler.sync_step(snap, now_mono=170.0)
        self.assertTrue(out3["panel_due"])
        self.assertTrue(out3["calibrate_due"])
        self.assertEqual(len(self.mind_box["panel_requests"]), 2)
        self.assertEqual(len(self.macro_box["calibrate_received"]), 2)
        self.assertEqual(len(self.mind_box["calibrate_received"]), 2)
        self.assertEqual(coupler.panel_runs, 2)
        self.assertEqual(coupler.calibration_cycles, 2)

        # Explicit run_panel_survey and run_calibration calls
        p_out = coupler.run_panel_survey({"sampleSize": 50})
        self.assertTrue(p_out["ok"])
        self.assertEqual(coupler.panel_runs, 3)

        c_out = coupler.run_calibration(snap, force=True)
        self.assertTrue(c_out["ok"])
        self.assertEqual(coupler.calibration_cycles, 3)
        self.assertEqual(cal.snapshot()["cycles"], 3)

        # Status telemetry includes new fields
        st = coupler.status()
        self.assertEqual(st["calibration_cycles"], 3)
        self.assertEqual(st["panel_runs"], 3)
        self.assertTrue(st["has_panel_survey"])
        self.assertTrue(st["auto_calibrate"])

    def test_offline_degradation_never_raises(self):
        dead_1 = _unused_local_port()
        dead_2 = _unused_local_port()
        mc = MacroHttpClient(f"http://127.0.0.1:{dead_1}", timeout=0.25)
        msc = MindSocialClient(f"http://127.0.0.1:{dead_2}", timeout=0.25)
        aud = RealityAuditor()
        cal = KoreanStatsCalibrator()
        coupler = MacroCoupler(
            mc,
            mind_social_client=msc,
            auditor=aud,
            calibrator=cal,
            auto_calibrate=True,
        )

        snap = _base_world_snap()
        out = coupler.sync_step(snap, now_mono=10.0)
        self.assertTrue(out["ok"])
        self.assertFalse(out["macro_connected"])
        self.assertFalse(out["mind_connected"])
        self.assertEqual(coupler.panel_runs, 0)
        self.assertEqual(coupler.calibration_cycles, 1)
        self.assertFalse(coupler.calibration_result["macro_applied"])
        self.assertFalse(coupler.calibration_result["mind_applied"])

        p_res = coupler.run_panel_survey()
        self.assertFalse(p_res["ok"])

        c_res = coupler.run_calibration(snap)
        self.assertTrue(c_res["ok"])
        self.assertFalse(c_res["macro_applied"])
        self.assertFalse(c_res["mind_applied"])


class TestCalibrationPunctuationHygiene(unittest.TestCase):
    def test_no_forbidden_unicode_punctuation(self):
        forbidden = ("\u2014", "\u2013", "\u00b7")
        nationsim_dir = _RESEARCH_DIR / "nationsim"
        targets = [
            nationsim_dir / "kr_calibrator.py",
            nationsim_dir / "sim_audit.py",
            nationsim_dir / "macro_bridge.py",
            nationsim_dir / "tests" / "test_kr_calibrator.py",
        ]
        for path in targets:
            text = path.read_text(encoding="utf-8")
            for ch in forbidden:
                self.assertNotIn(
                    ch,
                    text,
                    msg=f"Forbidden character U+{ord(ch):04X} found in {path}",
                )


if __name__ == "__main__":
    unittest.main(verbosity=2)
