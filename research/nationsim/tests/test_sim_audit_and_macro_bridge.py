"""Tests for RealityAuditor (sim_audit.py) and MacroCoupler / HTTP clients (macro_bridge.py).

Runnable both directly via:
    python3 research/nationsim/tests/test_sim_audit_and_macro_bridge.py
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
from types import SimpleNamespace

import numpy as np

# Ensure research/ is importable when executed directly as a script
_RESEARCH_DIR = Path(__file__).resolve().parents[2]
if str(_RESEARCH_DIR) not in sys.path:
    sys.path.insert(0, str(_RESEARCH_DIR))

from nationsim.archetypes import Context  # noqa: E402
from nationsim.macro_bridge import MacroCoupler, MacroHttpClient, MindSocialClient  # noqa: E402
from nationsim.schedule import DaySchedule  # noqa: E402
from nationsim.sim_audit import RealityAuditor  # noqa: E402


def _unused_local_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


class _FakeEngine:
    """Minimal Engine stand-in providing positions() and pop_host.region for spatial tests."""

    def __init__(self, x: np.ndarray, z: np.ndarray, region: np.ndarray | None = None):
        self._x = np.asarray(x, dtype=np.float64)
        self._z = np.asarray(z, dtype=np.float64)
        self.B = None
        self.pop_host = SimpleNamespace(region=region) if region is not None else None

    def positions(self, t=None, ids=None):
        return self._x, self._z


def _make_mock_macro_server(expected_token: str = ""):
    state_box = {
        "micro_received": [],
        "tick_received": [],
        "policy_received": [],
        "shock_received": [],
        "auth_headers": [],
        "state": {
            "economy": {"cpiYoY": 2.3, "unemploymentRate": 0.036},
            "governance": {
                "seoul": {"satisfaction": 62.5},
                "national": {"satisfaction": 58.0},
                "fiscalStress": 0.25,
                "complaintStress": 0.30,
            },
        },
        "directives": {
            "worldBrief": {
                "headline": "Seoul traffic normal and mild weather expected.",
                "weather": "clear",
            },
            "scheduleOverrides": [
                {"day": 3, "region": "강원", "weather": "rain"},
                {"day": 3, "region": "서울", "event": "festival", "event_name": "Seoul Lantern Night"},
                {"day": 3, "region": "national", "weather": "cloudy"},
                {"day": 3, "region": "없는지역", "weather": "rain"},
            ],
        },
        "news": [{"id": "n1", "headline": "Inflation steady near 2.3%."}],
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

        def _check_auth(self) -> bool:
            auth = self.headers.get("Authorization", "")
            state_box["auth_headers"].append(auth)
            if expected_token and auth != f"Bearer {expected_token}":
                self._send_json(401, {"ok": False, "error": "unauthorized"})
                return False
            return True

        def _read_body(self) -> dict:
            length = int(self.headers.get("Content-Length", "0") or 0)
            raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
            return json.loads(raw or "{}")

        def do_GET(self):
            if not self._check_auth():
                return
            path = self.path.split("?", 1)[0]
            if path == "/healthz":
                self._send_json(200, {"ok": True, "service": "macro-mock"})
            elif path == "/state":
                self._send_json(200, state_box["state"])
            elif path == "/directives":
                self._send_json(200, state_box["directives"])
            elif path == "/news":
                self._send_json(200, {"ok": True, "items": state_box["news"]})
            else:
                self._send_json(404, {"ok": False, "error": "not found"})

        def do_POST(self):
            if not self._check_auth():
                return
            path = self.path.split("?", 1)[0]
            body = self._read_body()
            if path == "/micro":
                state_box["micro_received"].append(body)
                self._send_json(200, {"ok": True, "accepted": True})
            elif path == "/tick":
                state_box["tick_received"].append(body)
                self._send_json(200, {"ok": True, "ticked": True})
            elif path == "/policy":
                state_box["policy_received"].append(body)
                state_box["state"]["economy"]["cpiYoY"] = 2.1
                state_box["directives"]["worldBrief"] = {
                    "headline": f"Policy updated: {body.get('name', 'rate')}",
                    "kind": "policy",
                }
                self._send_json(200, {"ok": True, "applied": body})
            elif path == "/shock":
                state_box["shock_received"].append(body)
                state_box["directives"]["worldBrief"] = {
                    "headline": f"Shock alert: {body.get('type', 'typhoon')}",
                    "kind": "shock",
                }
                state_box["directives"]["scheduleOverrides"] = [
                    {
                        "day": int(body.get("day", 4)),
                        "region": "부산",
                        "weather": "rain",
                        "event": "festival",
                        "event_name": "Coastal Storm Alert",
                    }
                ]
                self._send_json(200, {"ok": True, "shock": body})
            else:
                self._send_json(404, {"ok": False, "error": "not found"})

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{server.server_address[1]}"
    return server, thread, url, state_box


def _make_mock_mind_server():
    mind_box = {
        "briefs": [],
        "social_ticks": [],
        "sentiment": {
            "meanMood": 0.12,
            "lonelinessRate": 0.22,
            "stressRate": 0.26,
            "activeMinds": 48,
        },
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
            if path == "/sentiment":
                self._send_json(200, mind_box["sentiment"])
            else:
                self._send_json(404, {"ok": False})

        def do_POST(self):
            path = self.path.split("?", 1)[0]
            body = self._read_body()
            if path == "/world-brief":
                mind_box["briefs"].append(body)
                self._send_json(200, {"ok": True, "stored": True})
            elif path == "/social-tick":
                mind_box["social_ticks"].append(body)
                self._send_json(200, {"ok": True, "t": body.get("t", 0.0)})
            else:
                self._send_json(404, {"ok": False})

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{server.server_address[1]}"
    return server, thread, url, mind_box


class TestRealityAuditor(unittest.TestCase):
    def setUp(self):
        self.auditor = RealityAuditor()

    def test_calibrated_weekday_noon_and_night_ok(self):
        noon_snap = {
            "clock": {"day": 1, "hour": 14.0, "weekday": 2, "weekend": False, "game_s": 86400 + 14 * 3600},
            "agents": 10000,
            "activities": {
                "home": 3200,
                "work": 3600,
                "school": 1100,
                "shop": 900,
                "leisure": 600,
                "transit": 600,
            },
            "hot_tiles": [["0,0", 420], ["1,0", 380], ["-1,1", 310]],
        }
        macro_ok = {
            "economy": {"cpiYoY": 2.4, "unemploymentRate": 0.036},
            "governance": {
                "seoul": {"satisfaction": 61.0},
                "national": {"satisfaction": 59.0},
                "fiscalStress": 0.25,
                "complaintStress": 0.22,
            },
            "demography": {"tfr": 0.78, "age65SharePct": 20.5},
        }
        sent_ok = {"meanMood": 0.14, "lonelinessRate": 0.21, "stressRate": 0.27}

        rep_noon = self.auditor.evaluate(noon_snap, macro_state=macro_ok, sentiment=sent_ok)
        self.assertTrue(rep_noon["ok"])
        self.assertEqual(rep_noon["status"], "ok")
        self.assertEqual(rep_noon["score"], 100)
        self.assertEqual(rep_noon["gaps"], [])
        self.assertTrue(rep_noon["estimated"])
        self.assertIn("static public reference", rep_noon["disclaimer"])
        self.assertGreater(len(rep_noon["sources"]), 0)
        # Verify JSON serializability and strict measured vs estimated separation
        encoded = json.dumps(rep_noon, ensure_ascii=False)
        self.assertIsInstance(encoded, str)
        for chk in rep_noon["checks"]:
            self.assertIn("measured", chk)
            self.assertIn("estimated", chk)
            self.assertNotEqual(chk["measured"], chk["estimated"])

        night_snap = {
            "clock": {"day": 1, "hour": 3.0, "weekday": 2, "weekend": False, "game_s": 86400 + 3 * 3600},
            "agents": 10000,
            "activities": {
                "home": 9100,
                "work": 450,
                "school": 0,
                "shop": 150,
                "leisure": 150,
                "transit": 150,
            },
            "hot_tiles": [["0,0", 500], ["1,0", 450]],
        }
        rep_night = self.auditor.evaluate(night_snap, macro_state=macro_ok, sentiment=sent_ok)
        self.assertEqual(rep_night["status"], "ok")
        self.assertEqual(rep_night["score"], 100)
        self.assertEqual(rep_night["gaps"], [])

    def test_drifted_and_broken_states_produce_ranked_gaps(self):
        broken_night = {
            "clock": {"day": 2, "hour": 3.0, "weekday": 3, "weekend": False, "game_s": 2 * 86400 + 3 * 3600},
            "agents": 10000,
            "activities": {
                "home": 0,
                "work": 4000,
                "school": 0,
                "shop": 1000,
                "leisure": 500,
                "transit": 4500,
            },
            "hot_tiles": [["0,0", 9500]],
        }
        broken_macro = {
            "economy": {"cpiYoY": 25.0, "unemploymentRate": 22.0},
            "governance": {
                "seoul": {"satisfaction": 12.0},
                "national": {"satisfaction": 15.0},
                "fiscalStress": 0.92,
                "complaintStress": 0.90,
            },
        }
        broken_sent = {
            "meanMood": -0.95,
            "lonelinessRate": 0.90,
            "stressRate": 0.88,
        }

        rep = self.auditor.evaluate(broken_night, macro_state=broken_macro, sentiment=broken_sent)
        self.assertTrue(rep["ok"])
        self.assertEqual(rep["status"], "alert")
        self.assertLess(rep["score"], 40)

        gap_ids = {g["id"] for g in rep["gaps"]}
        for expected_id in (
            "circadian_night_home_share",
            "transit_share_bounds",
            "hot_tiles_concentration",
            "macro_cpi_yoy",
            "macro_unemployment_rate",
            "macro_seoul_satisfaction",
            "macro_national_satisfaction",
            "macro_fiscal_stress",
            "macro_complaint_stress",
            "sentiment_mean_mood",
            "sentiment_loneliness_rate",
            "sentiment_stress_rate",
        ):
            self.assertIn(expected_id, gap_ids)

        # Alerts must be ranked before drifts and include diagnostic actions
        severities = [g["severity"] for g in rep["gaps"]]
        self.assertEqual(severities[0], "high")
        for g in rep["gaps"]:
            self.assertTrue(g.get("action"))

    def test_missing_reference_files_graceful_fallback(self):
        with tempfile.TemporaryDirectory() as td:
            aud = RealityAuditor(repo_root=td)
            self.assertEqual(aud.sources, [])
            rep = aud.evaluate(
                {
                    "clock": {"day": 0, "hour": 14.0, "weekday": 1, "weekend": False},
                    "agents": 1000,
                    "activities": {"home": 350, "work": 350, "school": 100, "shop": 100, "leisure": 50, "transit": 50},
                },
                macro_state={"economy": {"cpiYoY": 2.2, "unemploymentRate": 0.035}},
                sentiment={"meanMood": 0.1, "lonelinessRate": 0.20, "stressRate": 0.25},
            )
            self.assertTrue(rep["ok"])
            self.assertEqual(rep["status"], "ok")

    def test_seoul_25_gu_presence_correlation_and_collapse_detection(self):
        # Build synthetic 25-gu regions matching loaded world-static + living-pop-gu-2025.json
        keys = sorted(self.auditor.seoul_gu_code_by_key.keys())
        self.assertGreaterEqual(len(keys), 25)
        n_gu = len(keys)
        # Place 25 distinct district centers on a 5x5 grid inside Seoul scale
        gx = np.array([(i % 5) * 4000.0 - 8000.0 for i in range(n_gu)], dtype=np.float64)
        gz = np.array([(i // 5) * 4000.0 - 8000.0 for i in range(n_gu)], dtype=np.float64)
        regions_obj = SimpleNamespace(keys=keys, x=gx, z=gz)

        # 1. Calibrated agent placement matching weekday 14:00 living-pop shares
        hour = 14
        weights = np.array(
            [self.auditor.seoul_living_pop[self.auditor.seoul_gu_code_by_key[k]]["wd"][hour] for k in keys],
            dtype=np.float64,
        )
        shares = weights / weights.sum()
        counts = np.maximum(1, np.round(shares * 5000).astype(int))
        xs = np.repeat(gx, counts)
        zs = np.repeat(gz, counts)
        eng_good = _FakeEngine(xs, zs)

        snap = {
            "clock": {"day": 1, "hour": 14.0, "weekday": 2, "weekend": False},
            "agents": int(xs.size),
            "activities": {"home": 1500, "work": 1800, "school": 600, "shop": 500, "leisure": 300, "transit": 300},
        }
        rep_good = self.auditor.evaluate(snap, engine=eng_good, regions_obj=regions_obj)
        by_id = {c["id"]: c for c in rep_good["checks"]}
        self.assertIn("seoul_gu_living_pop_corr", by_id)
        self.assertIn("seoul_gu_living_pop_mape", by_id)
        self.assertEqual(by_id["seoul_gu_living_pop_corr"]["status"], "ok")
        self.assertGreater(by_id["seoul_gu_living_pop_corr"]["estimated"], 0.99)
        self.assertEqual(by_id["seoul_gu_living_pop_mape"]["status"], "ok")

        # 2. Collapsed placement stacked into the smallest living-pop gu -> both corr and MAPE alert
        min_idx = int(np.argmin(weights))
        eng_bad = _FakeEngine(np.full(5000, gx[min_idx]), np.full(5000, gz[min_idx]))
        rep_bad = self.auditor.evaluate(snap, engine=eng_bad, regions_obj=regions_obj)
        by_id_bad = {c["id"]: c for c in rep_bad["checks"]}
        self.assertEqual(by_id_bad["seoul_gu_living_pop_corr"]["status"], "alert")
        self.assertEqual(by_id_bad["seoul_gu_living_pop_mape"]["status"], "alert")

    def test_macro_service_nested_shape_and_cold_start_sentiment(self):
        snap = {
            "clock": {"day": 1, "hour": 14.0, "weekday": 2, "weekend": False},
            "agents": 10000,
            "activities": {"home": 3200, "work": 3600, "school": 1100, "shop": 900, "leisure": 600, "transit": 600},
        }
        macro_service_state = {
            "city": {
                "economy": {"cpiYoY": 2.5, "unemployment": 3.4},
                "governance": {"sat": 64.2},
            },
            "nation": {
                "economy": {"cpiYoY": 2.3, "unemployment": 3.5},
                "governance": {"sat": 59.8},
            },
        }
        cold_sentiment = {
            "sampleCount": 0,
            "meanMood": 0,
            "lonelyRate": 0,
            "stressRate": 0,
        }
        rep = self.auditor.evaluate(snap, macro_state=macro_service_state, sentiment=cold_sentiment)
        self.assertEqual(rep["status"], "ok")
        check_ids = {c["id"] for c in rep["checks"]}
        self.assertIn("macro_cpi_yoy", check_ids)
        self.assertIn("macro_unemployment_rate", check_ids)
        self.assertIn("macro_seoul_satisfaction", check_ids)
        self.assertIn("macro_national_satisfaction", check_ids)
        self.assertNotIn("sentiment_loneliness_rate", check_ids)


class TestMacroBridge(unittest.TestCase):
    def setUp(self):
        self.token = "test-secret-token"
        self.macro_srv, self.macro_thr, self.macro_url, self.macro_box = _make_mock_macro_server(self.token)
        self.mind_srv, self.mind_thr, self.mind_url, self.mind_box = _make_mock_mind_server()

    def tearDown(self):
        self.macro_srv.shutdown()
        self.macro_srv.server_close()
        self.mind_srv.shutdown()
        self.mind_srv.server_close()

    def test_http_clients_and_auth_header(self):
        mc = MacroHttpClient(self.macro_url, token=self.token, timeout=2.0)
        h = mc.healthz()
        self.assertIsNotNone(h)
        self.assertTrue(h["ok"])
        self.assertTrue(mc.connected)
        self.assertEqual(mc.errors, 0)
        self.assertGreater(mc.last_ok_mono, 0.0)
        self.assertIn(f"Bearer {self.token}", self.macro_box["auth_headers"])

        # Wrong token returns None without raising and tracks errors
        mc_bad = MacroHttpClient(self.macro_url, token="wrong-token", timeout=2.0)
        self.assertIsNone(mc_bad.healthz())
        self.assertFalse(mc_bad.connected)
        self.assertEqual(mc_bad.errors, 1)
        self.assertIn("401", mc_bad.last_error)

        # Direct tick + news calls
        self.assertTrue(mc.post_tick({"day": 1})["ticked"])
        news = mc.get_news(limit=5)
        self.assertIsNotNone(news)
        self.assertEqual(len(news["items"]), 1)

        # MindSocialClient endpoints
        msc = MindSocialClient(self.mind_url, timeout=2.0)
        sent = msc.get_sentiment()
        self.assertAlmostEqual(sent["meanMood"], 0.12)
        self.assertTrue(msc.post_social_tick(14.0, {"day": 1})["ok"])
        self.assertTrue(msc.post_world_brief({"headline": "Test brief"})["ok"])
        self.assertTrue(msc.connected)
        self.assertEqual(len(self.mind_box["briefs"]), 1)

    def test_closed_loop_sync_policy_shock_and_day_schedule(self):
        mc = MacroHttpClient(self.macro_url, token=self.token, timeout=2.0)
        msc = MindSocialClient(self.mind_url, timeout=2.0)
        aud = RealityAuditor()
        coupler = MacroCoupler(
            mc,
            mind_social_client=msc,
            auditor=aud,
            macro_every_s=15.0,
            social_every_s=20.0,
            audit_every_s=30.0,
        )
        sched = DaySchedule(["서울", "부산", "강원"])
        self.assertEqual(sched.version, 0)

        snap = {
            "clock": {"day": 3, "hour": 14.0, "weekday": 2, "weekend": False, "game_s": 3 * 86400 + 14 * 3600},
            "agents": 10000,
            "activities": {"home": 3200, "work": 3600, "school": 1100, "shop": 900, "leisure": 600, "transit": 600},
            "hot_tiles": [["0,0", 400]],
        }

        # First sync step runs social, macro, schedule override application, world brief push, and audit
        out1 = coupler.sync_step(snap, schedule=sched, now_mono=100.0)
        self.assertTrue(out1["ok"])
        self.assertTrue(out1["macro_connected"])
        self.assertTrue(out1["mind_connected"])
        self.assertTrue(out1["brief_pushed"])
        self.assertEqual(out1["schedule_applied"], 3)  # national + 서울 + 강원 (unknown region ignored)
        self.assertEqual(sched.version, 3)
        self.assertEqual(coupler.sync_count, 1)
        self.assertEqual(coupler.social_ticks, 1)
        self.assertEqual(coupler.briefs_pushed, 1)
        self.assertEqual(coupler.schedule_updates, 3)
        self.assertEqual(out1["audit_report"]["status"], "ok")

        # Verify micro payload carried citizen sentiment to macro-service
        self.assertEqual(len(self.macro_box["micro_received"]), 1)
        self.assertIn("sentiment", self.macro_box["micro_received"][0])
        self.assertAlmostEqual(self.macro_box["micro_received"][0]["sentiment"]["meanMood"], 0.12)

        # Verify DaySchedule contexts actually reflect overrides
        ctxs = sched.contexts(3, Context(2, "clear"))
        self.assertEqual(ctxs[0].event, "festival")
        self.assertEqual(ctxs[0].event_name, "Seoul Lantern Night")
        self.assertEqual(ctxs[0].region, "서울")
        self.assertEqual(ctxs[1].weather, "cloudy")  # national fallback
        self.assertEqual(ctxs[2].weather, "rain")    # Gangwon override

        # Second sync within cadence window skips network calls
        out2 = coupler.sync_step(snap, schedule=sched, now_mono=105.0)
        self.assertFalse(out2["macro_due"])
        self.assertFalse(out2["social_due"])
        self.assertFalse(out2["audit_due"])
        self.assertEqual(len(self.macro_box["micro_received"]), 1)

        # Third sync after macro cadence repeats sync but does NOT redundantly bump schedule.version
        out3 = coupler.sync_step(snap, schedule=sched, now_mono=120.0)
        self.assertTrue(out3["macro_due"])
        self.assertEqual(out3["schedule_applied"], 0)
        self.assertEqual(sched.version, 3)

        # apply_policy refreshes state/directives and immediately pushes updated worldBrief
        pol_out = coupler.apply_policy({"name": "baseRate", "value": 3.0})
        self.assertTrue(pol_out["ok"])
        self.assertTrue(pol_out["brief_pushed"])
        self.assertEqual(coupler.policy_calls, 1)
        self.assertAlmostEqual(coupler.macro_state["economy"]["cpiYoY"], 2.1)
        self.assertIn("Policy updated", self.mind_box["briefs"][-1]["headline"])

        # apply_shock refreshes directives, applies new Busan override to DaySchedule, pushes worldBrief
        shock_out = coupler.apply_shock({"type": "typhoon", "day": 4}, schedule=sched)
        self.assertTrue(shock_out["ok"])
        self.assertTrue(shock_out["brief_pushed"])
        self.assertEqual(shock_out["schedule_applied"], 1)
        self.assertEqual(coupler.shock_calls, 1)
        self.assertEqual(sched.version, 4)
        ctxs4 = sched.contexts(4, Context(3, "clear"))
        self.assertEqual(ctxs4[1].weather, "rain")
        self.assertEqual(ctxs4[1].event_name, "Coastal Storm Alert")
        self.assertIn("Shock alert", self.mind_box["briefs"][-1]["headline"])

        # Compact status telemetry
        st = coupler.status()
        self.assertTrue(st["macro"]["connected"])
        self.assertTrue(st["mind_social"]["connected"])
        self.assertEqual(st["policy_calls"], 1)
        self.assertEqual(st["shock_calls"], 1)
        self.assertEqual(st["audit_status"], "ok")
        self.assertEqual(st["audit_score"], 100)

    def test_graceful_offline_degradation(self):
        dead_port_1 = _unused_local_port()
        dead_port_2 = _unused_local_port()
        mc = MacroHttpClient(f"http://127.0.0.1:{dead_port_1}", timeout=0.3)
        msc = MindSocialClient(f"http://127.0.0.1:{dead_port_2}", timeout=0.3)
        aud = RealityAuditor()
        coupler = MacroCoupler(mc, mind_social_client=msc, auditor=aud)

        snap = {
            "clock": {"day": 0, "hour": 14.0, "weekday": 1, "weekend": False},
            "agents": 1000,
            "activities": {"home": 350, "work": 350, "school": 100, "shop": 100, "leisure": 50, "transit": 50},
        }
        res = coupler.sync_step(snap, now_mono=10.0)
        self.assertTrue(res["ok"])
        self.assertFalse(res["macro_connected"])
        self.assertFalse(res["mind_connected"])
        self.assertGreater(mc.errors, 0)
        self.assertGreater(msc.errors, 0)
        self.assertTrue(mc.last_error)
        self.assertIsNotNone(res["audit_report"])
        self.assertEqual(res["audit_report"]["status"], "ok")

        pol = coupler.apply_policy({"name": "vat", "value": 0.08})
        self.assertFalse(pol["ok"])
        self.assertTrue(pol["error"])

        shk = coupler.apply_shock({"type": "heatwave"})
        self.assertFalse(shk["ok"])
        self.assertTrue(shk["error"])


class TestPunctuationHygiene(unittest.TestCase):
    def test_no_forbidden_unicode_punctuation(self):
        forbidden = ("\u2014", "\u2013", "\u00b7")
        nationsim_dir = _RESEARCH_DIR / "nationsim"
        targets = [
            nationsim_dir / "sim_audit.py",
            nationsim_dir / "macro_bridge.py",
            nationsim_dir / "tests" / "test_sim_audit_and_macro_bridge.py",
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
