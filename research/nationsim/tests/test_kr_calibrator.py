"""Tests for KoreanStatsCalibrator, panel-diversity RealityAuditor checks, and
MacroCoupler closed-loop calibration / panel survey integration.

Runnable both directly via:
    python3 research/nationsim/tests/test_kr_calibrator.py
and via pytest.
"""
from __future__ import annotations

import asyncio
import json
import shutil
import socket
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

# Ensure research/ is importable when executed directly as a script
_RESEARCH_DIR = Path(__file__).resolve().parents[2]
if str(_RESEARCH_DIR) not in sys.path:
    sys.path.insert(0, str(_RESEARCH_DIR))

from nationsim import backbone, regions  # noqa: E402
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
        "anchors_reload_received": [],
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
            elif path == "/anchors/reload":
                box["anchors_reload_received"].append(body)
                custom = box.get("anchors_reload_response")
                if custom is not None:
                    code, resp_obj = custom
                    self._send_json(code, resp_obj)
                else:
                    self._send_json(200, {"ok": True, "reloaded": True, "reloadCount": len(box["anchors_reload_received"])})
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


class TestAnchorHotReload(unittest.TestCase):
    def _default_anchors_path(self) -> Path:
        return _RESEARCH_DIR / "seoulsim" / "data" / "kr-calibration-anchors.json"

    def test_calibrator_and_auditor_reload_and_corrupt_preservation(self):
        with tempfile.TemporaryDirectory() as td:
            tmp_anchors = Path(td) / "kr-calibration-anchors.json"
            shutil.copyfile(self._default_anchors_path(), tmp_anchors)

            cal = KoreanStatsCalibrator(anchors_path=tmp_anchors)
            aud = RealityAuditor(anchors_path=tmp_anchors)
            self.assertAlmostEqual(cal.ref_cpi_yoy_pct, 2.7, places=3)
            self.assertAlmostEqual(aud.ref_cpi_yoy_pct, 2.7, places=3)
            self.assertAlmostEqual(aud.ref_loneliness_rate, 0.211, places=4)
            initial_cal_sources = list(cal.sources)
            initial_aud_sources = list(aud.sources)

            # Update economy, demography, and psyche values atomically
            data = json.loads(tmp_anchors.read_text(encoding="utf-8"))
            data["updatedAt"] = "2026-12-23"
            data["economy"]["cpiYoYPct"] = 2.95
            data["demography"]["nationalTfr"] = 0.78
            data["psycheAndSocial"]["lonelinessRate"] = 0.225
            data["psycheAndSocial"]["meanLifeSatisfaction10"] = 6.55
            tmp_anchors.write_text(json.dumps(data, indent=2), encoding="utf-8")

            c_res = cal.reload_anchors()
            a_res = aud.reload_references()
            self.assertTrue(c_res["ok"])
            self.assertTrue(c_res["reloaded"])
            self.assertEqual(c_res["reload_count"], 1)
            self.assertEqual(c_res["updated_at"], "2026-12-23")
            self.assertIn("ref_cpi_yoy_pct", c_res["changed_fields"])
            self.assertAlmostEqual(cal.ref_cpi_yoy_pct, 2.95, places=3)
            self.assertAlmostEqual(cal.ref_tfr, 0.78, places=3)
            self.assertAlmostEqual(cal.ref_lonely_rate, 0.225, places=4)
            self.assertAlmostEqual(cal.ref_life_sat_10, 6.55, places=3)
            self.assertEqual(len(cal.sources), len(initial_cal_sources))
            self.assertEqual(len(cal.sources), len(set(cal.sources)))

            self.assertTrue(a_res["ok"])
            self.assertTrue(a_res["reloaded"])
            self.assertEqual(a_res["reload_count"], 1)
            self.assertIn("ref_cpi_yoy_pct", a_res["changed_fields"])
            self.assertAlmostEqual(aud.ref_cpi_yoy_pct, 2.95, places=3)
            self.assertAlmostEqual(aud.ref_tfr, 0.78, places=3)
            self.assertAlmostEqual(aud.ref_loneliness_rate, 0.225, places=4)
            self.assertAlmostEqual(aud.ref_life_sat_10, 6.55, places=3)
            self.assertEqual(len(aud.sources), len(initial_aud_sources))
            self.assertEqual(len(aud.sources), len(set(aud.sources)))

            # Verify evaluate() reflects reloaded measured anchors
            rep = aud.evaluate(
                _base_world_snap(),
                macro_state={"economy": {"cpiYoY": 2.95, "unemploymentRate": 0.035}},
                sentiment={"sampleCount": 50, "lonelyRate": 0.225, "stressRate": 0.259},
            )
            cpi_chk = next(c for c in rep["checks"] if c["id"] == "macro_cpi_yoy")
            lonely_chk = next(c for c in rep["checks"] if c["id"] == "sentiment_loneliness_rate")
            self.assertAlmostEqual(cpi_chk["measured"]["reference_pct"], 2.95, places=3)
            self.assertAlmostEqual(lonely_chk["measured"]["reference_rate"], 0.225, places=4)

            # Corrupt JSON -> reload fails cleanly without mutating in-memory anchors
            tmp_anchors.write_text("{broken json", encoding="utf-8")
            c_bad = cal.reload_anchors()
            a_bad = aud.reload_references()
            self.assertFalse(c_bad["ok"])
            self.assertFalse(c_bad["reloaded"])
            self.assertFalse(a_bad["ok"])
            self.assertFalse(a_bad["reloaded"])
            self.assertAlmostEqual(cal.ref_cpi_yoy_pct, 2.95, places=3)
            self.assertAlmostEqual(aud.ref_cpi_yoy_pct, 2.95, places=3)

            # Out-of-bounds value -> reload fails cleanly without mutating in-memory anchors
            bad_bounds = dict(data)
            bad_bounds["economy"] = dict(data["economy"], cpiYoYPct=99.0)
            tmp_anchors.write_text(json.dumps(bad_bounds), encoding="utf-8")
            self.assertFalse(cal.reload_anchors()["ok"])
            self.assertFalse(aud.reload_references()["ok"])
            self.assertAlmostEqual(cal.ref_cpi_yoy_pct, 2.95, places=3)
            self.assertAlmostEqual(aud.ref_cpi_yoy_pct, 2.95, places=3)

    def test_macro_http_client_post_anchors_reload(self):
        srv, _thr, url, box = _make_mock_macro_calib_server()
        try:
            mc = MacroHttpClient(url, timeout=2.0)
            res = mc.post_anchors_reload({"force": False})
            self.assertIsNotNone(res)
            self.assertTrue(res["ok"])
            self.assertTrue(res["reloaded"])
            self.assertEqual(len(box["anchors_reload_received"]), 1)
        finally:
            srv.shutdown()
            srv.server_close()

        dead_port = _unused_local_port()
        mc_dead = MacroHttpClient(f"http://127.0.0.1:{dead_port}", timeout=0.25)
        self.assertIsNone(mc_dead.post_anchors_reload({}))
        self.assertFalse(mc_dead.connected)

    def test_backbone_post_api_calibration_reload_online_offline_and_corrupt(self):
        from nationsim import population
        from nationsim.backend import Backend
        from nationsim.clock import WorldClock
        from nationsim.engine import Engine
        from nationsim.server import TileHub

        macro_srv, _thr, macro_url, macro_box = _make_mock_macro_calib_server()
        macro_closed = False

        def _http_call(url: str, *, method: str = "GET", body: dict | None = None, token: str = "") -> tuple[int, dict]:
            headers = {"Accept": "application/json"}
            data = None
            if body is not None:
                data = json.dumps(body).encode("utf-8")
                headers["Content-Type"] = "application/json"
            if token:
                headers["Authorization"] = f"Bearer {token}"
            req = urllib.request.Request(url, data=data, headers=headers, method=method)
            try:
                with urllib.request.urlopen(req, timeout=5.0) as resp:
                    return resp.status, json.loads(resp.read().decode("utf-8"))
            except urllib.error.HTTPError as exc:
                return exc.code, json.loads(exc.read().decode("utf-8"))

        with tempfile.TemporaryDirectory() as td:
            tmp_anchors = Path(td) / "kr-calibration-anchors.json"
            shutil.copyfile(self._default_anchors_path(), tmp_anchors)
            tok = "reload-unit-secret"

            reg = regions.synthetic(2, 2)
            pop = population.build(reg, 200, seed=7)
            eng = Engine(pop, Backend("numpy"), t_start=12.0 * 3600.0)
            hub = TileHub(eng, WorldClock(), push_every=0.5, regions=reg)

            async def _exercise():
                nonlocal macro_closed
                srv = backbone.BackboneServer(
                    hub,
                    profile="rtx5080-dev",
                    tick_real_s=0.5,
                    idle_tick_s=2.0,
                    heartbeat_s=60.0,
                    token=tok,
                    macro_url=macro_url,
                    macro_every=60.0,
                    audit_every=60.0,
                    calibrate_every=60.0,
                    anchors_path=str(tmp_anchors),
                    log=lambda _m: None,
                )
                bound: list[int] = []
                ready_ev = asyncio.Event()

                def _on_ready(p: int):
                    bound.append(p)
                    ready_ev.set()

                task = asyncio.create_task(srv.run("127.0.0.1", 0, ready=_on_ready))
                await asyncio.wait_for(ready_ev.wait(), timeout=5.0)
                base = f"http://127.0.0.1:{bound[0]}"
                loop = asyncio.get_running_loop()
                try:
                    # 1. Unauthorized -> 401
                    code_unauth, _ = await loop.run_in_executor(
                        None,
                        lambda: _http_call(f"{base}/api/calibration/reload", method="POST", body={}),
                    )
                    self.assertEqual(code_unauth, 401)

                    # 2. Online reload -> 200, degraded=False, forwarded to macro-service
                    d1 = json.loads(tmp_anchors.read_text(encoding="utf-8"))
                    d1["updatedAt"] = "2026-12-23"
                    d1["economy"]["cpiYoYPct"] = 2.95
                    tmp_anchors.write_text(json.dumps(d1, indent=2), encoding="utf-8")

                    code_ok, res_ok = await loop.run_in_executor(
                        None,
                        lambda: _http_call(f"{base}/api/calibration/reload", method="POST", body={}, token=tok),
                    )
                    self.assertEqual(code_ok, 200)
                    self.assertTrue(res_ok["ok"])
                    self.assertTrue(res_ok["reloaded"])
                    self.assertFalse(res_ok["degraded"])
                    self.assertTrue(res_ok["macro"]["ok"])
                    self.assertEqual(len(macro_box["anchors_reload_received"]), 1)
                    self.assertAlmostEqual(res_ok["anchors_measured"]["cpi_yoy_pct"], 2.95, places=3)

                    code_cal, cal_json = await loop.run_in_executor(
                        None,
                        lambda: _http_call(f"{base}/api/calibration", method="GET", token=tok),
                    )
                    self.assertEqual(code_cal, 200)
                    self.assertAlmostEqual(cal_json["anchors_measured"]["cpi_yoy_pct"], 2.95, places=3)

                    # 3. Macro-service offline -> HTTP 200 graceful degradation (degraded=True)
                    macro_srv.shutdown()
                    macro_srv.server_close()
                    macro_closed = True

                    d2 = json.loads(tmp_anchors.read_text(encoding="utf-8"))
                    d2["updatedAt"] = "2026-12-24"
                    d2["economy"]["cpiYoYPct"] = 3.05
                    tmp_anchors.write_text(json.dumps(d2, indent=2), encoding="utf-8")

                    code_deg, res_deg = await loop.run_in_executor(
                        None,
                        lambda: _http_call(f"{base}/api/calibration/reload", method="POST", body={}, token=tok),
                    )
                    self.assertEqual(code_deg, 200)
                    self.assertTrue(res_deg["ok"])
                    self.assertTrue(res_deg["reloaded"])
                    self.assertTrue(res_deg["degraded"])
                    self.assertFalse(res_deg["macro"]["ok"])
                    self.assertAlmostEqual(res_deg["anchors_measured"]["cpi_yoy_pct"], 3.05, places=3)

                    # 4. Corrupt anchors file -> HTTP 400 and preserves previous 3.05 value
                    tmp_anchors.write_text("{corrupt", encoding="utf-8")
                    code_bad, res_bad = await loop.run_in_executor(
                        None,
                        lambda: _http_call(f"{base}/api/calibration/reload", method="POST", body={}, token=tok),
                    )
                    self.assertEqual(code_bad, 400)
                    self.assertFalse(res_bad["ok"])
                    self.assertAlmostEqual(srv.calibrator.ref_cpi_yoy_pct, 3.05, places=3)
                    self.assertAlmostEqual(srv.auditor.ref_cpi_yoy_pct, 3.05, places=3)
                finally:
                    srv.stop()
                    await asyncio.wait_for(task, timeout=5.0)

            try:
                asyncio.run(_exercise())
            finally:
                if not macro_closed:
                    macro_srv.shutdown()
                    macro_srv.server_close()

    def test_strict_validation_parity_custom_source_mask_and_dynamic_notes(self):
        with tempfile.TemporaryDirectory() as td:
            tmp_anchors = Path(td) / "kr-calibration-anchors.json"
            shutil.copyfile(self._default_anchors_path(), tmp_anchors)

            cal = KoreanStatsCalibrator(anchors_path=tmp_anchors)
            aud = RealityAuditor(anchors_path=tmp_anchors)

            # Custom path outside repo_root must be masked (never leaking full /tmp host path)
            self.assertIn("custom:kr-calibration-anchors.json", cal.sources)
            self.assertIn("custom:kr-calibration-anchors.json", aud.sources)
            self.assertFalse(any(str(tmp_anchors) in s for s in cal.sources))
            self.assertFalse(any(str(tmp_anchors) in s for s in aud.sources))

            # Canonical economy.unemploymentRatePct = 0.8 must be accepted as 0.8 (not 80.0)
            base_data = json.loads(tmp_anchors.read_text(encoding="utf-8"))
            d_valid = json.loads(json.dumps(base_data))
            d_valid["updatedAt"] = "2026-12-23"
            d_valid["economy"]["unemploymentRatePct"] = 0.8
            d_valid["economy"]["bokInflationTargetPct"] = 2.5
            d_valid["demography"]["nationalTfr"] = 0.82
            d_valid["psycheAndSocial"]["lonelinessRate"] = 0.235
            tmp_anchors.write_text(json.dumps(d_valid, indent=2), encoding="utf-8")

            c_ok = cal.reload_anchors()
            a_ok = aud.reload_references()
            self.assertTrue(c_ok["ok"], msg=f"expected 0.8 accepted: {c_ok}")
            self.assertTrue(a_ok["ok"], msg=f"expected 0.8 accepted: {a_ok}")
            self.assertAlmostEqual(cal.ref_unemployment_pct, 0.8, places=4)
            self.assertAlmostEqual(aud.ref_unemployment_pct, 0.8, places=4)

            # Dynamic reference values must appear in audit check notes
            rep = aud.evaluate(
                _base_world_snap(),
                macro_state={"economy": {"cpiYoY": 2.7, "unemploymentRate": 0.035}, "demography": {"tfr": 0.82}},
                sentiment={"sampleCount": 50, "lonelyRate": 0.235, "stressRate": 0.259},
            )
            cpi_chk = next(c for c in rep["checks"] if c["id"] == "macro_cpi_yoy")
            tfr_chk = next(c for c in rep["checks"] if c["id"] == "macro_demography_tfr")
            lonely_chk = next(c for c in rep["checks"] if c["id"] == "sentiment_loneliness_rate")
            self.assertIn("2.5%", cpi_chk["note"])
            self.assertIn("0.82", tfr_chk["note"])
            self.assertIn("23.5%", lonely_chk["note"])

            # Adversarial payloads that must ALL be rejected by both calibrator and auditor
            bad_payloads: list[tuple[str, str]] = []

            # 1. Canonical out-of-bounds rate bypass attempts
            for label, sec, key, val in [
                ("unemp_0.05", "economy", "unemploymentRatePct", 0.05),
                ("lonely_1.5", "psycheAndSocial", "lonelinessRate", 1.5),
                ("lonely_50", "psycheAndSocial", "lonelinessRate", 50),
                ("stress_85", "psycheAndSocial", "stressPerceptionRate", 85),
                ("str_cpi", "economy", "cpiYoYPct", "3.14"),
                ("str_ws", "economy", "baseRatePct", " 4.0 "),
                ("str_underscore", "economy", "baseRatePct", "1_0"),
            ]:
                mut = json.loads(json.dumps(d_valid))
                mut[sec][key] = val
                bad_payloads.append((label, json.dumps(mut)))

            # 2. Missing schema key
            no_schema = json.loads(json.dumps(d_valid))
            del no_schema["schema"]
            bad_payloads.append(("missing_schema", json.dumps(no_schema)))

            # 3. Unchecked NaN and Infinity constants
            bad_payloads.append(
                (
                    "nan_seoul_tfr",
                    json.dumps(d_valid).replace('"seoulTfr": 0.58', '"seoulTfr": NaN'),
                )
            )
            bad_payloads.append(
                (
                    "inf_min_wage",
                    json.dumps(d_valid).replace('"minWageKrw": 10320', '"minWageKrw": Infinity'),
                )
            )

            # 4. Banned punctuation (literal em-dash and JSON-escaped em-dash)
            emdash = chr(0x2014)
            mut_punct = json.loads(json.dumps(d_valid))
            mut_punct["note"] = f"bad{emdash}punctuation"
            bad_payloads.append(("banned_punct_literal", json.dumps(mut_punct, ensure_ascii=False)))
            bad_payloads.append(("banned_punct_escaped", json.dumps(mut_punct, ensure_ascii=True)))

            for label, raw_json in bad_payloads:
                tmp_anchors.write_text(raw_json, encoding="utf-8")
                c_res = cal.reload_anchors()
                a_res = aud.reload_references()
                self.assertFalse(c_res["ok"], msg=f"calibrator unexpectedly accepted {label}: {c_res}")
                self.assertFalse(a_res["ok"], msg=f"auditor unexpectedly accepted {label}: {a_res}")
                self.assertAlmostEqual(cal.ref_unemployment_pct, 0.8, places=4)
                self.assertAlmostEqual(aud.ref_unemployment_pct, 0.8, places=4)

    def test_backbone_atomic_staging_and_online_macro_rejection_zero_split_brain(self):
        from nationsim import population
        from nationsim.backend import Backend
        from nationsim.clock import WorldClock
        from nationsim.engine import Engine
        from nationsim.server import TileHub

        macro_srv, _thr, macro_url, macro_box = _make_mock_macro_calib_server()
        macro_closed = False

        def _http_call(url: str, *, method: str = "GET", body: dict | None = None, token: str = "") -> tuple[int, dict]:
            headers = {"Accept": "application/json"}
            data = None
            if body is not None:
                data = json.dumps(body).encode("utf-8")
                headers["Content-Type"] = "application/json"
            if token:
                headers["Authorization"] = f"Bearer {token}"
            req = urllib.request.Request(url, data=data, headers=headers, method=method)
            try:
                with urllib.request.urlopen(req, timeout=5.0) as resp:
                    return resp.status, json.loads(resp.read().decode("utf-8"))
            except urllib.error.HTTPError as exc:
                return exc.code, json.loads(exc.read().decode("utf-8"))

        with tempfile.TemporaryDirectory() as td:
            tmp_anchors = Path(td) / "kr-calibration-anchors.json"
            shutil.copyfile(self._default_anchors_path(), tmp_anchors)
            tok = "reload-splitbrain-secret"

            reg = regions.synthetic(2, 2)
            pop = population.build(reg, 200, seed=11)
            eng = Engine(pop, Backend("numpy"), t_start=12.0 * 3600.0)
            hub = TileHub(eng, WorldClock(), push_every=0.5, regions=reg)

            async def _exercise():
                nonlocal macro_closed
                srv = backbone.BackboneServer(
                    hub,
                    profile="rtx5080-dev",
                    tick_real_s=0.5,
                    idle_tick_s=2.0,
                    heartbeat_s=60.0,
                    token=tok,
                    macro_url=macro_url,
                    macro_every=60.0,
                    audit_every=60.0,
                    calibrate_every=60.0,
                    anchors_path=str(tmp_anchors),
                    log=lambda _m: None,
                )
                bound: list[int] = []
                ready_ev = asyncio.Event()

                def _on_ready(p: int):
                    bound.append(p)
                    ready_ev.set()

                task = asyncio.create_task(srv.run("127.0.0.1", 0, ready=_on_ready))
                await asyncio.wait_for(ready_ev.wait(), timeout=5.0)
                base = f"http://127.0.0.1:{bound[0]}"
                loop = asyncio.get_running_loop()
                try:
                    # Baseline health call so macro_client starts connected=True
                    await loop.run_in_executor(None, lambda: srv.macro_client.healthz())
                    self.assertTrue(srv.macro_client.connected)

                    # 1. Online macro-service HTTP 400 -> HTTP 400, connected stays True, error preserved, ZERO split-brain
                    macro_box["anchors_reload_response"] = (
                        400,
                        {"ok": False, "reloaded": False, "error": "outlier jump for economy.cpiYoYPct"},
                    )
                    d1 = json.loads(tmp_anchors.read_text(encoding="utf-8"))
                    d1["updatedAt"] = "2026-12-23"
                    d1["economy"]["cpiYoYPct"] = 8.0
                    tmp_anchors.write_text(json.dumps(d1, indent=2), encoding="utf-8")

                    code_400, res_400 = await loop.run_in_executor(
                        None,
                        lambda: _http_call(f"{base}/api/calibration/reload", method="POST", body={}, token=tok),
                    )
                    self.assertEqual(code_400, 400)
                    self.assertFalse(res_400["ok"])
                    self.assertFalse(res_400["reloaded"])
                    self.assertFalse(res_400["degraded"])
                    self.assertEqual(res_400["error"], "outlier jump for economy.cpiYoYPct")
                    self.assertEqual(res_400["macro"]["status"], 400)
                    self.assertEqual(res_400["macro"]["error"], "outlier jump for economy.cpiYoYPct")
                    self.assertTrue(srv.macro_client.connected)
                    self.assertAlmostEqual(srv.calibrator.ref_cpi_yoy_pct, 2.7, places=3)
                    self.assertAlmostEqual(srv.auditor.ref_cpi_yoy_pct, 2.7, places=3)

                    # 2. Online macro-service HTTP 200 {ok: false, error: "macro_schema_mismatch"} -> HTTP 400, error preserved, zero split-brain
                    macro_box["anchors_reload_response"] = (
                        200,
                        {"ok": False, "reloaded": False, "error": "macro_schema_mismatch"},
                    )
                    code_200f, res_200f = await loop.run_in_executor(
                        None,
                        lambda: _http_call(f"{base}/api/calibration/reload", method="POST", body={}, token=tok),
                    )
                    self.assertEqual(code_200f, 400)
                    self.assertFalse(res_200f["ok"])
                    self.assertFalse(res_200f["reloaded"])
                    self.assertFalse(res_200f["degraded"])
                    self.assertEqual(res_200f["error"], "macro_schema_mismatch")
                    self.assertEqual(res_200f["macro"]["error"], "macro_schema_mismatch")
                    self.assertTrue(srv.macro_client.connected)
                    self.assertAlmostEqual(srv.calibrator.ref_cpi_yoy_pct, 2.7, places=3)
                    self.assertAlmostEqual(srv.auditor.ref_cpi_yoy_pct, 2.7, places=3)

                    # 3. Atomic (calibrator, auditor) staging: if auditor staging fails after calibrator stages, BOTH stay untouched
                    macro_box["anchors_reload_response"] = None
                    orig_stage_aud = srv.auditor.stage_reload_references

                    def _fail_aud_stage(*, raw_text=None):
                        return None, {"ok": False, "reloaded": False, "error": "injected_auditor_failure"}

                    srv.auditor.stage_reload_references = _fail_aud_stage
                    try:
                        code_atom, res_atom = await loop.run_in_executor(
                            None,
                            lambda: _http_call(f"{base}/api/calibration/reload", method="POST", body={}, token=tok),
                        )
                    finally:
                        srv.auditor.stage_reload_references = orig_stage_aud

                    self.assertEqual(code_atom, 400)
                    self.assertFalse(res_atom["ok"])
                    self.assertFalse(res_atom["reloaded"])
                    self.assertAlmostEqual(srv.calibrator.ref_cpi_yoy_pct, 2.7, places=3)
                    self.assertAlmostEqual(srv.auditor.ref_cpi_yoy_pct, 2.7, places=3)

                    # 4. Offline macro-service still degrades gracefully with HTTP 200 degraded=True and commits both
                    macro_srv.shutdown()
                    macro_srv.server_close()
                    macro_closed = True

                    d2 = json.loads(tmp_anchors.read_text(encoding="utf-8"))
                    d2["updatedAt"] = "2026-12-25"
                    d2["economy"]["cpiYoYPct"] = 3.1
                    tmp_anchors.write_text(json.dumps(d2, indent=2), encoding="utf-8")

                    code_off, res_off = await loop.run_in_executor(
                        None,
                        lambda: _http_call(f"{base}/api/calibration/reload", method="POST", body={}, token=tok),
                    )
                    self.assertEqual(code_off, 200)
                    self.assertTrue(res_off["ok"])
                    self.assertTrue(res_off["reloaded"])
                    self.assertTrue(res_off["degraded"])
                    self.assertFalse(res_off["macro"]["ok"])
                    self.assertAlmostEqual(srv.calibrator.ref_cpi_yoy_pct, 3.1, places=3)
                    self.assertAlmostEqual(srv.auditor.ref_cpi_yoy_pct, 3.1, places=3)
                finally:
                    srv.stop()
                    await asyncio.wait_for(task, timeout=5.0)

            try:
                asyncio.run(_exercise())
            finally:
                if not macro_closed:
                    macro_srv.shutdown()
                    macro_srv.server_close()


class TestCalibrationPunctuationHygiene(unittest.TestCase):
    def test_no_forbidden_unicode_punctuation(self):
        forbidden = ("\u2014", "\u2013", "\u00b7")
        nationsim_dir = _RESEARCH_DIR / "nationsim"
        targets = [
            nationsim_dir / "kr_calibrator.py",
            nationsim_dir / "sim_audit.py",
            nationsim_dir / "macro_bridge.py",
            nationsim_dir / "backbone.py",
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
