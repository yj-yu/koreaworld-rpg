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
            elif path == "/social-problems":
                self._send_json(
                    200,
                    {
                        "ok": True,
                        "schema": "koop-social-problems-live-v1",
                        "week": 2,
                        "guCount": 25,
                        "vulnerabilityIndex": 43.55,
                        "domains": {
                            "ems": {"arrivalMeanMin": 5.1, "survivalRate": 0.095, "survivalPct": 9.5, "estimated": True},
                            "heat": {"vulnerable": 407817, "uncovered": 21600, "estimated": True},
                            "lonely": {
                                "alone": 407817,
                                "simNoTieRate1Week": 0.7043,
                                "surveyEquivalentIsolationRate": 0.407,
                                "surveyEquivalentIsolatedSeniors": 165982,
                                "measuredSurveyIsolation60Plus": 0.407,
                                "estimated": True,
                            },
                            "kids": {"kids": 696662, "uncovered": 254167, "clinics": 173, "incompleteOpenMapData": True, "estimated": True},
                            "care": {"kids0to4": 209416, "shortChildren": 36355, "estimated": True},
                            "commute": {"meanMin": 34.6, "over60Share": 0.094, "estimated": True},
                            "flood": {"weak": 105171, "weakFar": 25043, "estimated": True},
                        },
                        "estimated": True,
                    },
                )
            elif path == "/epidemiology":
                if state_box.get("epi_404"):
                    self._send_json(404, {"ok": False, "error": "not found"})
                else:
                    self._send_json(
                        200,
                        {
                            "ok": True,
                            "schema": "koop-epidemiology-live-v1",
                            "week": 4,
                            "guCount": 25,
                            "sidoCount": 17,
                            "seoul": {
                                "rEff": 1.08,
                                "iliPer1000": 14.2,
                                "aboveEpidemicThreshold": True,
                                "epidemicThresholdPer1000": 8.6,
                                "epidemicThresholdMeasured": True,
                                "compartments": {"S": 0.50, "E": 0.003, "I": 0.005, "R": 0.142, "V": 0.35},
                                "erSurgeUtilizationPct": 69.5,
                                "absenteeismSharePct": 2.9,
                                "vaccinatedSharePct": 35.0,
                                "heatIllnessIndex": 2.1,
                                "coldIllnessIndex": 9.4,
                                "temperatureIllnessIndex": 10.0,
                                "hubLeadLagWeeks": 1.2,
                                "topHubGu": "중구",
                                "topResidentialLagGu": "강북구",
                                "estimated": True,
                            },
                            "nation": {
                                "rEff": 1.04,
                                "iliPer1000": 12.6,
                                "aboveEpidemicThreshold": True,
                                "epidemicThresholdPer1000": 8.6,
                                "epidemicThresholdMeasured": True,
                                "compartments": {"S": 0.51, "E": 0.0025, "I": 0.0045, "R": 0.143, "V": 0.34},
                                "erSurgeUtilizationPct": 67.2,
                                "absenteeismSharePct": 2.6,
                                "heatIllnessIndex": 2.0,
                                "coldIllnessIndex": 9.0,
                                "temperatureIllnessIndex": 9.6,
                                "estimated": True,
                            },
                            "estimated": True,
                        },
                    )
            elif path == "/climate-energy":
                if state_box.get("climate_404"):
                    self._send_json(404, {"ok": False, "error": "not found"})
                else:
                    self._send_json(
                        200,
                        {
                            "ok": True,
                            "schema": "koop-climate-energy-live-v1",
                            "week": 4,
                            "seasonPhaseWeek": 0,
                            "guCount": 25,
                            "sidoCount": 17,
                            "seoul": {
                                "uhiMeanAnomalyC": 1.65,
                                "uhiMaxAnomalyC": 2.55,
                                "uhiMinAnomalyC": 0.88,
                                "hottestGu": "중구",
                                "coolestGu": "강북구",
                                "worstPm25Gu": "중구",
                                "pm25UgM3": 21.4,
                                "pm25BandKo": "보통",
                                "pm25BandEn": "moderate",
                                "outdoorActivityModifier": 0.98,
                                "outdoorModerationPct": 2.0,
                                "heatStressIndex": 5.0,
                                "coldStressIndex": 12.0,
                                "airQualityAlertActive": False,
                                "heatwaveAlertActive": False,
                                "coldWaveAlertActive": False,
                                "estimated": True,
                            },
                            "grid": {
                                "peakLoadGw": 82.4,
                                "supplyCapacityGw": 106.5,
                                "reserveGw": 24.1,
                                "reserveMarginPct": 29.25,
                                "reserveStatus": "normal",
                                "reserveStatusKo": "정상",
                                "kpxAlertStage": "정상",
                                "warningThresholdPct": 10.0,
                                "alertThresholdPct": 5.5,
                                "thresholdsMeasured": True,
                                "warningActive": False,
                                "alertActive": False,
                                "renewableSharePct": 12.4,
                                "storageSharePct": 2.5,
                                "storageCapacityGwh": 15.0,
                                "carbonIntensityGPerKwh": 405.0,
                                "carbonIntensityIndex": 67.5,
                                "estimated": True,
                            },
                            "nation": {
                                "pm25UgM3": 18.2,
                                "pm25BandKo": "보통",
                                "pm25BandEn": "moderate",
                                "heatStressIndex": 4.8,
                                "coldStressIndex": 12.4,
                                "estimated": True,
                            },
                            "estimated": True,
                        },
                    )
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
                if body.get("force_400"):
                    self._send_json(400, {"ok": False, "error": "bad_request", "detail": "unsupported shock kind"})
                    return
                state_box["directives"]["worldBrief"] = {
                    "headline": f"Shock alert: {body.get('type', body.get('kind', 'typhoon'))}",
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
            elif path == "/experiment":
                state_box.setdefault("experiment_received", []).append(body)
                weeks = body.get("weeks", 12)
                if isinstance(weeks, bool) or not isinstance(weeks, int) or weeks < 1 or weeks > 104 or body.get("force_400"):
                    self._send_json(400, {"ok": False, "error": "bad_request", "detail": "invalid experiment spec", "estimated": True})
                else:
                    self._send_json(
                        200,
                        {
                            "ok": True,
                            "experimentId": f"exp-mock-{weeks}w",
                            "weeks": weeks,
                            "liveMutated": False,
                            "matchedRng": True,
                            "ate": {"seoul": {"sat": 1.2, "commuteMin": -4.5}, "nation": {"sat": 0.4, "cpiYoY": 0.0}},
                            "seoulGuAte": [{"code": f"gu{i}", "satDelta": 1.2} for i in range(25)],
                            "sidoAte": [{"short": f"s{i}", "satDelta": 0.4} for i in range(17)],
                            "estimated": True,
                            "disclaimer": "Counterfactual model estimate, not a real-world prediction.",
                        },
                    )
            elif path == "/policy-advise":
                state_box.setdefault("policy_advise_received", []).append(body)
                weeks = body.get("weeks", 12)
                if isinstance(weeks, bool) or not isinstance(weeks, int) or weeks < 1 or weeks > 26 or body.get("force_400"):
                    self._send_json(400, {"ok": False, "error": "bad_request", "detail": "invalid policy advise spec", "estimated": True})
                else:
                    obj = str(body.get("objective") or "balanced")
                    rec = {
                        "id": "clean_grid_and_cool_city" if obj == "climate_energy" else "care_and_resilience",
                        "nameKo": "전력망 안정과 친환경 저열섬 도시" if obj == "climate_energy" else "돌봄, 안전과 고립 해소",
                        "nameEn": "Clean Power Grid and Urban Cooling Transition" if obj == "climate_energy" else "Care, Safety and Isolation Resilience",
                        "isParetoOptimal": True,
                        "dominatedBy": [],
                        "tradeOffs": {
                            "cpiYoY": 2.3,
                            "cpiYoYDelta": 0.05,
                            "unemploymentDelta": -0.04,
                            "netFiscalCostTril": 4.2,
                            "nationalTfrDelta": 0.015,
                            "extinctionRiskUnitsDelta": -2,
                            "socialVulnerabilityDelta": -6.5,
                            "governanceSatDelta": 1.8,
                            **(
                                {
                                    "seoulUhiAnomalyCDelta": -0.25,
                                    "seoulPm25UgM3Delta": -2.4,
                                    "gridPeakLoadGwDelta": -1.8,
                                    "gridReserveMarginPctDelta": 4.2,
                                    "renewableSharePctDelta": 3.5,
                                    "carbonIntensityGPerKwhDelta": -22.0,
                                }
                                if obj == "climate_energy"
                                else {}
                            ),
                        },
                    }
                    self._send_json(
                        200,
                        {
                            "ok": True,
                            "schema": "koop-policy-advisor-v1",
                            "objective": obj,
                            "weeks": weeks,
                            "liveMutated": False,
                            "matchedRng": True,
                            "candidateCount": 5,
                            "paretoCount": 3,
                            "recommended": rec,
                            "paretoFrontier": [rec],
                            "candidates": [rec],
                            "summaryKo": "[모형 추정] 반사실 정책 비교 요약입니다.",
                            "summaryEn": "[Model estimate] Counterfactual policy comparison summary.",
                            "estimated": True,
                            "disclaimer": "Pareto counterfactual policy model estimate, not a forecast.",
                        },
                    )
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
        "reflections_queries": [],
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
            path, _, qs = self.path.partition("?")
            if path == "/sentiment":
                self._send_json(200, mind_box["sentiment"])
            elif path == "/reflections":
                mind_box["reflections_queries"].append(qs)
                if "id=" in qs and qs.split("id=", 1)[1].split("&", 1)[0]:
                    mid = qs.split("id=", 1)[1].split("&", 1)[0]
                    self._send_json(
                        200,
                        {
                            "owner": mid,
                            "levels": {"l0Count": 6, "l1Count": 2, "l2Count": 1},
                            "l1": [{"id": "l1:1", "level": 1, "theme": "social", "evidenceIds": [0, 1]}],
                            "l2": [{"id": "l2:1", "level": 2, "theme": "social", "evidenceNodeIds": ["l1:1"]}],
                            "edges": [{"from": "l1:1", "to": "l2:1", "fromLevel": 1, "toLevel": 2, "live": True}],
                            "themes": {"social": 2, "work_economy": 0, "housing_place": 0, "wellbeing": 0, "civic_trust": 0},
                            "compaction": {"compactions": 0, "evictedTotal": 0, "maxMemories": 96, "currentMemories": 9},
                            "estimated": True,
                        },
                    )
                else:
                    self._send_json(400, {"error": "id required"})
            elif path == "/cognition":
                mind_box.setdefault("cognition_queries", []).append(qs)
                if "id=" in qs:
                    mid = qs.split("id=", 1)[1].split("&", 1)[0]
                    if mid:
                        self._send_json(
                            200,
                            {
                                "ok": True,
                                "id": mid,
                                "role": "neighbor_helper",
                                "activeGoal": "civic_engagement",
                                "norms": {
                                    "mutual_aid": 0.68,
                                    "senior_check_in": 0.61,
                                    "heat_safety": 0.55,
                                    "transit_etiquette": 0.50,
                                    "shop_solidarity": 0.48,
                                },
                                "replanCount": 2,
                                "plan": [{"s": 0, "e": 7, "act": "home", "what": "잠", "fixedBlock": True}],
                                "estimated": True,
                            },
                        )
                    else:
                        self._send_json(400, {"error": "valid id required"})
                else:
                    self._send_json(
                        200,
                        {
                            "ok": True,
                            "sampleCount": 48,
                            "roles": {"neighbor_helper": 12, "senior_care_ally": 8, "quiet_observer": 28},
                            "roleShares": {"neighbor_helper": 0.25, "senior_care_ally": 0.1667, "quiet_observer": 0.5833},
                            "norms": {
                                "mutual_aid": 0.62,
                                "senior_check_in": 0.58,
                                "heat_safety": 0.54,
                                "transit_etiquette": 0.51,
                                "shop_solidarity": 0.49,
                            },
                            "civicNorms": {"mutualAid": 0.62, "seniorCare": 0.564, "civicEngagement": 0.548},
                            "replanCountTotal": 14,
                            "replannedMinds": 10,
                            "replanRate": 0.2083,
                            "avgReplansPerMind": 0.2917,
                            "estimated": True,
                        },
                    )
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

    def test_post_experiment_preserves_connection_on_400_and_coupler_read_only(self):
        token = "exp-bridge-secret"
        macro_srv, _, macro_url, macro_box = _make_mock_macro_server(expected_token=token)
        mind_srv, _, mind_url, _mind_box = _make_mock_mind_server()
        try:
            mc = MacroHttpClient(macro_url, token=token, timeout=2.0)
            msc = MindSocialClient(mind_url, timeout=2.0)
            coupler = MacroCoupler(mc, mind_social_client=msc, auditor=RealityAuditor())

            # Populate live cached macro_state first
            snap = {
                "clock": {"day": 3, "hour": 14.0, "weekday": 3, "weekend": False},
                "agents": 1000,
                "activities": {"home": 350, "work": 350, "school": 100, "shop": 100, "leisure": 50, "transit": 50},
            }
            coupler.sync_step(snap, force=True)
            self.assertTrue(mc.connected)
            cached_before = json.loads(json.dumps(coupler.macro_state))
            directives_before = json.loads(json.dumps(coupler.directives))
            news_before = json.loads(json.dumps(coupler.news))

            # 200 OK experiment
            code, res = coupler.run_experiment({"weeks": 8, "treatment": {"policy": {"seoul": {"wfh": 0.3}}}})
            self.assertEqual(code, 200)
            self.assertTrue(res["ok"])
            self.assertTrue(res["available"])
            self.assertTrue(res["estimated"])
            self.assertEqual(res["weeks"], 8)
            self.assertTrue(mc.connected)
            self.assertEqual(coupler.status()["experiment_calls"], 1)

            # 400 from macro-service MUST keep mc.connected == True
            code400, res400 = coupler.run_experiment({"weeks": 8, "force_400": True})
            self.assertEqual(code400, 400)
            self.assertFalse(res400["ok"])
            self.assertTrue(res400["available"])
            self.assertTrue(res400["estimated"])
            self.assertTrue(mc.connected, "HTTP 400 must preserve MacroHttpClient.connected == True")

            # Live cached state untouched by experiments
            self.assertEqual(coupler.macro_state, cached_before)
            self.assertEqual(coupler.directives, directives_before)
            self.assertEqual(coupler.news, news_before)
            self.assertEqual(len(macro_box["experiment_received"]), 2)

            # MindSocialClient.get_reflections and get_cognition work cleanly, and MacroCoupler caches cognition
            refl = msc.get_reflections("m0")
            self.assertIsNotNone(refl)
            self.assertEqual(refl["owner"], "m0")
            self.assertEqual(refl["levels"]["l2Count"], 1)
            self.assertTrue(refl["estimated"])

            cog_agg = msc.get_cognition()
            self.assertIsNotNone(cog_agg)
            self.assertTrue(cog_agg["ok"])
            self.assertEqual(cog_agg["sampleCount"], 48)
            self.assertEqual(cog_agg["civicNorms"]["mutualAid"], 0.62)
            cog_one = msc.get_cognition("m0")
            self.assertIsNotNone(cog_one)
            self.assertEqual(cog_one["id"], "m0")
            self.assertEqual(cog_one["role"], "neighbor_helper")
            self.assertIsNotNone(coupler.cognition)
            self.assertEqual(coupler.cognition["sampleCount"], 48)
            self.assertTrue(coupler.status()["has_cognition"])

            # Offline macro returns 503 cleanly
            dead_port = _unused_local_port()
            dead_mc = MacroHttpClient(f"http://127.0.0.1:{dead_port}", timeout=0.3)
            dead_coupler = MacroCoupler(dead_mc)
            c503, r503 = dead_coupler.run_experiment({"weeks": 4})
            self.assertEqual(c503, 503)
            self.assertFalse(r503["ok"])
            self.assertFalse(r503["available"])
            self.assertTrue(r503["estimated"])
            self.assertFalse(dead_mc.connected)
        finally:
            macro_srv.shutdown()
            macro_srv.server_close()
            mind_srv.shutdown()
            mind_srv.server_close()


class TestBackboneExperimentAndReflections(unittest.TestCase):
    def _http(self, url: str, method: str = "GET", body: dict | None = None, headers: dict[str, str] | None = None):
        import urllib.error
        import urllib.request

        data = json.dumps(body).encode("utf-8") if body is not None else None
        hdrs = dict(headers or {})
        if data is not None:
            hdrs.setdefault("Content-Type", "application/json")
        req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
        try:
            with urllib.request.urlopen(req, timeout=5.0) as resp:
                return resp.status, json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            return exc.code, json.loads(exc.read().decode("utf-8"))

    def _ws_exchange(self, port: int, token: str, msg_obj: dict) -> dict:
        import base64
        import os
        import struct

        sock = socket.create_connection(("127.0.0.1", port), timeout=5.0)
        sock.settimeout(5.0)
        try:
            key = base64.b64encode(os.urandom(16)).decode("ascii")
            req = (
                f"GET /?token={token} HTTP/1.1\r\n"
                f"Host: 127.0.0.1:{port}\r\n"
                "Upgrade: websocket\r\n"
                "Connection: Upgrade\r\n"
                f"Sec-WebSocket-Key: {key}\r\n"
                "Sec-WebSocket-Version: 13\r\n\r\n"
            ).encode("ascii")
            sock.sendall(req)
            buf = bytearray()
            while b"\r\n\r\n" not in buf:
                buf.extend(sock.recv(4096))
            sep = buf.index(b"\r\n\r\n")
            del buf[:sep + 4]

            payload = json.dumps(msg_obj).encode("utf-8")
            mask = os.urandom(4)
            frame = bytearray([0x81])
            n = len(payload)
            if n < 126:
                frame.append(0x80 | n)
            else:
                frame.append(0x80 | 126)
                frame.extend(struct.pack("!H", n))
            frame.extend(mask)
            frame.extend(bytes(payload[i] ^ mask[i % 4] for i in range(n)))
            sock.sendall(bytes(frame))

            # Read server frames until matching rid arrives
            target_rid = msg_obj.get("rid")
            while True:
                while len(buf) < 2:
                    buf.extend(sock.recv(4096))
                b0, b1 = buf[0], buf[1]
                plen = b1 & 0x7F
                hdr_len = 2
                if plen == 126:
                    while len(buf) < 4:
                        buf.extend(sock.recv(4096))
                    plen = struct.unpack("!H", buf[2:4])[0]
                    hdr_len = 4
                elif plen == 127:
                    while len(buf) < 10:
                        buf.extend(sock.recv(4096))
                    plen = struct.unpack("!Q", buf[2:10])[0]
                    hdr_len = 10
                while len(buf) < hdr_len + plen:
                    buf.extend(sock.recv(4096))
                raw = bytes(buf[hdr_len:hdr_len + plen])
                del buf[:hdr_len + plen]
                if (b0 & 0x0F) == 1:
                    parsed = json.loads(raw.decode("utf-8"))
                    if parsed.get("rid") == target_rid:
                        return parsed
        finally:
            sock.close()

    def test_backbone_experiment_http_ws_and_reflections(self):
        import asyncio
        from nationsim import backbone, population, regions
        from nationsim.backend import Backend
        from nationsim.clock import WorldClock
        from nationsim.engine import Engine
        from nationsim.server import TileHub

        token = "bb-exp-secret"
        macro_srv, _, macro_url, _ = _make_mock_macro_server(expected_token=token)
        mind_srv, _, mind_url, _ = _make_mock_mind_server()
        reg = regions.synthetic(2, 2)
        pop = population.build(reg, 200, seed=11)
        eng = Engine(pop, Backend("numpy"), t_start=8.0 * 3600.0)
        hub = TileHub(eng, WorldClock())

        srv = backbone.BackboneServer(
            hub,
            token=token,
            macro_url=macro_url,
            minds_url=mind_url,
            tick_real_s=0.5,
            idle_tick_s=2.0,
            heartbeat_s=30.0,
            macro_every=60.0,
            social_every=60.0,
            audit_every=60.0,
            calibrate_every=60.0,
            panel_every=60.0,
            log=lambda *a, **k: None,
        )

        port_box: list[int] = []
        ready_evt = threading.Event()

        def _ready(bound_port):
            port_box.append(bound_port)
            ready_evt.set()

        loop_holder: list[asyncio.AbstractEventLoop] = []

        def _runner():
            loop = asyncio.new_event_loop()
            loop_holder.append(loop)
            asyncio.set_event_loop(loop)
            try:
                loop.run_until_complete(srv.run("127.0.0.1", 0, ready=_ready))
            finally:
                loop.close()

        th = threading.Thread(target=_runner, daemon=True)
        th.start()
        self.assertTrue(ready_evt.wait(timeout=5.0), "BackboneServer failed to start")
        bb_port = port_box[0]
        base = f"http://127.0.0.1:{bb_port}"
        auth = {"Authorization": f"Bearer {token}"}

        try:
            # 1. Auth required (401)
            c401, _ = self._http(f"{base}/api/experiment", method="POST", body={"weeks": 4})
            self.assertEqual(c401, 401)

            # 2. Strict local 400 validation before calling macro-service (online parity)
            parity_invalid = (
                {"weeks": 0},
                {"weeks": 105},
                {"weeks": True},
                {"weeks": 1.5},
                {"weeks": "12"},
                {"weeks": None},
                {"calibrationMode": "bogus"},
                {"calibrationMode": None},
                {"includeTrajectory": None},
                {"includeSectors": None},
                {"name": None},
                {"name": {"toString": 1}},
                {"treatment": "not-an-object"},
                {"treatment": {"policy": {"seoul": "bad"}}},
                {"treatment": {"policy": {"seoul": {"wfh": {"toString": 1}}}}},
                {"treatment": {"policy": {"economy": {"baseRate": {"toString": 1}}}}},
                {"treatment": {"policy": {"seoul": {"share": {"__proto__": {"polluted": 1}}}}}},
                {"treatment": {"policy": {"nation": {"share": {"evilKey": 0.5}}}}},
                {"treatment": {"shocks": [{} for _ in range(17)]}},
                {"shocks": [{"kind": "invalid"}]},
                {"shocks": [{"kind": "weather", "region": {"toString": 1}}]},
                {"shocks": [{"kind": "weather", "severity": float("nan")}]},
                {"treatment": {}, "policy": "bad"},
                {"weeks": 2, "policy": {"seoul": {"wfh": 10**400}}},
                {"weeks": 2, "policy": {"seoul": {"share": {"safety": 10**400}}}},
                {"weeks": 2, "shocks": [{"kind": "weather", "severity": 10**400}]},
                {"weeks": 2, "seed": 10**400},
                {"weeks": 2, "seed": 9007199254740992},
                {"policy": {"seoul": {"share": {"bad\u2014key": 0.2}}}},
            )
            for bad in parity_invalid:
                c400, r400 = self._http(f"{base}/api/experiment", method="POST", body=bad, headers=auth)
                self.assertEqual(c400, 400, f"Expected 400 for {bad}, got {c400}")
                self.assertFalse(r400["ok"])
                self.assertEqual(r400["error"], "bad_request")
                detail = str(r400.get("detail") or "")
                for ch in ("\u2013", "\u2014", "\u00b7"):
                    self.assertNotIn(ch, detail, f"Banned punctuation leaked in detail: {detail!r}")

            # 3. Valid POST /api/experiment -> 200, then verify hostile payloads preserve MacroHttpClient.connected == True
            c200, r200 = self._http(
                f"{base}/api/experiment",
                method="POST",
                body={"weeks": 6, "treatment": {"policy": {"seoul": {"wfh": 0.25}}}},
                headers=auth,
            )
            self.assertEqual(c200, 200)
            self.assertTrue(r200["ok"])
            self.assertTrue(r200["available"])
            self.assertTrue(r200["estimated"])
            self.assertEqual(len(r200["seoulGuAte"]), 25)
            self.assertEqual(len(r200["sidoAte"]), 17)
            self.assertTrue(srv.macro_client.connected)
            errors_before = srv.macro_client.errors
            for bad in parity_invalid:
                c400, _ = self._http(f"{base}/api/experiment", method="POST", body=bad, headers=auth)
                self.assertEqual(c400, 400)
            self.assertTrue(srv.macro_client.connected, "hostile experiment payloads must not disconnect MacroHttpClient")
            self.assertEqual(srv.macro_client.errors, errors_before)

            # Direct MacroHttpClient.post_experiment rejects NaN via allow_nan=False without flipping connected=False
            nan_code, nan_body, _ = srv.macro_client.post_experiment({"weeks": 2, "shocks": [{"kind": "weather", "severity": float("nan")}]})
            self.assertEqual(nan_code, 400)
            self.assertFalse(nan_body["ok"])
            self.assertTrue(srv.macro_client.connected, "local allow_nan=False encode rejection must not flip connected=False")

            # 4. WS {"experiment": {...}, "rid": 77} + huge integer 10**400 over WS -> error: "bad_request" (never OverflowError)
            ws_res = self._ws_exchange(
                bb_port,
                token,
                {"experiment": {"weeks": 4, "treatment": {"policy": {"seoul": {"wfh": 0.2}}}}, "rid": 77},
            )
            self.assertEqual(ws_res.get("rid"), 77)
            self.assertTrue(ws_res["experiment"]["ok"])
            self.assertEqual(ws_res["experiment"]["weeks"], 4)

            ws_huge = self._ws_exchange(
                bb_port,
                token,
                {"experiment": {"weeks": 2, "policy": {"seoul": {"wfh": 10**400}}}, "rid": 78},
            )
            self.assertEqual(ws_huge.get("rid"), 78)
            self.assertFalse(ws_huge["experiment"]["ok"])
            self.assertEqual(ws_huge["experiment"]["error"], "bad_request")
            self.assertTrue(ws_huge["experiment"]["estimated"])

            # Direct _validate_experiment_payload must scrub U+2014 from detail
            direct_err = backbone._validate_experiment_payload({"policy": {"seoul": {"share": {"bad\u2014key": 0.2}}}})
            self.assertIsNotNone(direct_err)
            self.assertNotIn("\u2014", direct_err)

            # 5. GET /api/reflections?id=m0 (400 missing id, 200 valid) & GET /api/cognition (401, 400, 200)
            r_miss, _ = self._http(f"{base}/api/reflections", headers=auth)
            self.assertEqual(r_miss, 400)
            r_ok, r_data = self._http(f"{base}/api/reflections?id=m0", headers=auth)
            self.assertEqual(r_ok, 200)
            self.assertEqual(r_data["owner"], "m0")
            self.assertEqual(r_data["levels"]["l2Count"], 1)
            self.assertTrue(r_data["estimated"])

            cog_unauth, _ = self._http(f"{base}/api/cognition")
            self.assertEqual(cog_unauth, 401)
            cog_empty, _ = self._http(f"{base}/api/cognition?id=", headers=auth)
            self.assertEqual(cog_empty, 400)
            cog_punct, _ = self._http(f"{base}/api/cognition?id=bad%E2%80%94id", headers=auth)
            self.assertEqual(cog_punct, 400)
            cog_agg_code, cog_agg_data = self._http(f"{base}/api/cognition", headers=auth)
            self.assertEqual(cog_agg_code, 200)
            self.assertEqual(cog_agg_data["sampleCount"], 48)
            self.assertTrue(cog_agg_data["estimated"])
            cog_one_code, cog_one_data = self._http(f"{base}/api/cognition?id=m0", headers=auth)
            self.assertEqual(cog_one_code, 200)
            self.assertEqual(cog_one_data["id"], "m0")
            self.assertEqual(cog_one_data["role"], "neighbor_helper")

            # 6. 503 when macro/minds offline, while ALL invalid parity payloads still return 400 (never 503)
            macro_srv.shutdown()
            macro_srv.server_close()
            for bad in parity_invalid:
                c400_off, r400_off = self._http(f"{base}/api/experiment", method="POST", body=bad, headers=auth)
                self.assertEqual(c400_off, 400, f"Offline expected 400 for {bad}, got {c400_off}")
                self.assertEqual(r400_off["error"], "bad_request")
            c503, r503 = self._http(f"{base}/api/experiment", method="POST", body={"weeks": 4}, headers=auth)
            self.assertEqual(c503, 503)
            self.assertFalse(r503["ok"])
            self.assertFalse(r503["available"])

            mind_srv.shutdown()
            mind_srv.server_close()
            m503, m503_data = self._http(f"{base}/api/reflections?id=m0", headers=auth)
            self.assertEqual(m503, 503)
            self.assertFalse(m503_data["ok"])
            c503_cog, c503_cog_data = self._http(f"{base}/api/cognition", headers=auth)
            self.assertEqual(c503_cog, 503)
            self.assertFalse(c503_cog_data["ok"])
            self.assertEqual(c503_cog_data["error"], "minds_unavailable")
        finally:
            if loop_holder:
                loop_holder[0].call_soon_threadsafe(srv.stop)
            th.join(timeout=5.0)
            try:
                macro_srv.shutdown()
                macro_srv.server_close()
            except Exception:
                pass
            try:
                mind_srv.shutdown()
                mind_srv.server_close()
            except Exception:
                pass


class TestWave3ContactsAndDemographyAudit(unittest.TestCase):
    def _base_snap(self):
        return {
            "clock": {"day": 1, "hour": 14.0, "weekday": 1, "weekend": False},
            "agents": 1000,
            "activities": {"home": 350, "work": 350, "school": 100, "shop": 100, "leisure": 50, "transit": 50},
        }

    def test_wave3_contacts_and_demography_ok_drift_alert_and_presence_gating(self):
        aud = RealityAuditor()
        snap = self._base_snap()

        # 1. Absent optional keys -> zero Wave 3 checks emitted (presence-gated)
        rep_absent = aud.evaluate(
            snap,
            macro_state={"nation": {"economy": {"cpiYoY": 2.3, "unemployment": 3.5}}},
            sentiment={"sampleCount": 50, "meanMood": 0.1, "lonelyRate": 0.21, "stressRate": 0.26},
        )
        ids_absent = {c["id"] for c in rep_absent["checks"]}
        self.assertNotIn("social_daily_contacts_total", ids_absent)
        self.assertNotIn("social_contacts_5layer_balance", ids_absent)
        self.assertNotIn("macro_demography_seoul_tfr", ids_absent)
        self.assertNotIn("macro_demography_extinction_risk", ids_absent)

        # 2. Healthy Wave 3 payload -> all 4 checks present and "ok"
        macro_ok = {
            "nation": {"economy": {"cpiYoY": 2.3, "unemployment": 3.5}},
            "demography": {
                "nationalTfr": 0.75,
                "seoulTfr": 0.58,
                "age65SharePct": 20.05,
                "extinctionRisk": {"units": 228, "riskUnits": 153, "highRiskUnits": 70},
            },
        }
        sent_ok = {
            "sampleCount": 80,
            "meanMood": 0.12,
            "lonelyRate": 0.21,
            "stressRate": 0.26,
            "contacts": {
                "sampleCount": 80,
                "totalPerDay": 4.82,
                "byLayer": {"household": 1.72, "work": 1.50, "school": 0.71, "community": 1.08, "transit": 0.15},
            },
        }
        rep_ok = aud.evaluate(snap, macro_state=macro_ok, sentiment=sent_ok)
        by_id = {c["id"]: c for c in rep_ok["checks"]}
        for cid in (
            "macro_demography_tfr",
            "macro_demography_seoul_tfr",
            "macro_demography_extinction_risk",
            "social_daily_contacts_total",
            "social_contacts_5layer_balance",
        ):
            self.assertIn(cid, by_id)
            self.assertEqual(by_id[cid]["status"], "ok", f"expected ok for {cid}: {by_id[cid]}")
            self.assertNotEqual(by_id[cid]["measured"], by_id[cid]["estimated"])
        self.assertEqual(by_id["social_daily_contacts_total"]["measured"]["measured"], True)
        self.assertEqual(by_id["social_contacts_5layer_balance"]["measured"]["layer_targets_measured"], False)

        # 3. Drifted Wave 3 payload -> "drift"
        macro_drift = {
            "demography": {
                "nationalTfr": 0.75,
                "seoulTfr": 0.24,
                "extinctionRisk": {"units": 228, "riskUnits": 185, "highRiskUnits": 90},
            },
        }
        sent_drift = {
            "sampleCount": 80,
            "meanMood": 0.1,
            "lonelyRate": 0.21,
            "stressRate": 0.26,
            "contacts": {
                "sampleCount": 80,
                "totalPerDay": 6.6,
                "byLayer": {"household": 3.8, "work": 0.5, "school": 0.2, "community": 0.6, "transit": 0.1},
            },
        }
        rep_drift = aud.evaluate(snap, macro_state=macro_drift, sentiment=sent_drift)
        by_id_d = {c["id"]: c for c in rep_drift["checks"]}
        self.assertEqual(by_id_d["macro_demography_seoul_tfr"]["status"], "drift")
        self.assertEqual(by_id_d["macro_demography_extinction_risk"]["status"], "drift")
        self.assertEqual(by_id_d["social_daily_contacts_total"]["status"], "drift")
        self.assertEqual(by_id_d["social_contacts_5layer_balance"]["status"], "drift")

        # 4. Extreme/broken Wave 3 payload -> "alert"
        macro_alert = {
            "demography": {
                "nationalTfr": 0.75,
                "seoulTfr": 0.05,
                "extinctionRisk": {"units": 228, "riskUnits": 220, "highRiskUnits": 225},
            },
        }
        sent_alert = {
            "sampleCount": 80,
            "meanMood": 0.1,
            "lonelyRate": 0.21,
            "stressRate": 0.26,
            "contacts": {
                "sampleCount": 80,
                "totalPerDay": 11.5,
                "byLayer": {"household": 0.01, "work": 0.01, "school": 0.01, "community": 0.01, "transit": 9.9},
            },
        }
        rep_alert = aud.evaluate(snap, macro_state=macro_alert, sentiment=sent_alert)
        by_id_a = {c["id"]: c for c in rep_alert["checks"]}
        self.assertEqual(by_id_a["macro_demography_seoul_tfr"]["status"], "alert")
        self.assertEqual(by_id_a["macro_demography_extinction_risk"]["status"], "alert")
        self.assertEqual(by_id_a["social_daily_contacts_total"]["status"], "alert")
        self.assertEqual(by_id_a["social_contacts_5layer_balance"]["status"], "alert")

        # 5. Cold-start (sampleCount == 0) skips contact checks cleanly
        rep_cold = aud.evaluate(
            snap,
            sentiment={"sampleCount": 0, "contacts": {"sampleCount": 0, "totalPerDay": 0}},
        )
        cold_ids = {c["id"] for c in rep_cold["checks"]}
        self.assertNotIn("social_daily_contacts_total", cold_ids)
        self.assertNotIn("social_contacts_5layer_balance", cold_ids)

    def test_wave3_hardening_reload_and_overflow_guards(self):
        from nationsim.kr_calibrator import KoreanStatsCalibrator

        aud = RealityAuditor()
        orig_targets = dict(aud.ref_contact_layer_targets)

        # 1. Corrupt psycheAndSocial string must be cleanly rejected without AttributeError
        res_bad_sec = aud.reload_references(
            raw_text=json.dumps({"economy": {"cpiYoYPct": 2.5}, "psycheAndSocial": "corrupt"})
        )
        self.assertFalse(res_bad_sec["ok"])
        self.assertFalse(res_bad_sec["reloaded"])
        self.assertEqual(aud.ref_contact_layer_targets, orig_targets)

        # 2. Corrupt contactLayerBaseline variants (non-dict, bad measured type, negative value, missing layer)
        bad_payloads = [
            {"economy": {"cpiYoYPct": 2.5}, "psycheAndSocial": {"contactLayerBaseline": "bad"}},
            {
                "economy": {"cpiYoYPct": 2.5},
                "psycheAndSocial": {
                    "contactLayerBaseline": {
                        "measured": "yes",
                        "household": 1.72,
                        "work": 1.50,
                        "school": 0.71,
                        "community": 1.08,
                        "transit": 0.15,
                    }
                },
            },
            {
                "economy": {"cpiYoYPct": 2.5},
                "psycheAndSocial": {
                    "contactLayerBaseline": {
                        "household": -1.0,
                        "work": 1.50,
                        "school": 0.71,
                        "community": 1.08,
                        "transit": 0.15,
                    }
                },
            },
            {
                "economy": {"cpiYoYPct": 2.5},
                "psycheAndSocial": {
                    "contactLayerBaseline": {
                        "household": 1.72,
                        "work": 1.50,
                        "school": 0.71,
                        "community": 1.08,
                    }
                },
            },
        ]
        for bad_obj in bad_payloads:
            r = aud.reload_references(raw_text=json.dumps(bad_obj))
            self.assertFalse(r["ok"], f"expected rejection for {bad_obj}")
            self.assertFalse(r["reloaded"])
            self.assertEqual(aud.ref_contact_layer_targets, orig_targets)

        # 3. Updating ONLY contactLayerBaseline reports ref_contact_layer_targets in changed_fields
        anchors_file = _RESEARCH_DIR / "seoulsim" / "data" / "kr-calibration-anchors.json"
        base_anchors = json.loads(anchors_file.read_text(encoding="utf-8"))
        base_anchors["psycheAndSocial"]["contactLayerBaseline"]["household"] = 1.85
        res_ok = aud.reload_references(raw_text=json.dumps(base_anchors))
        self.assertTrue(res_ok["ok"], f"expected clean reload, got {res_ok}")
        self.assertTrue(res_ok["reloaded"])
        self.assertIn("ref_contact_layer_targets", res_ok["changed_fields"])
        self.assertAlmostEqual(aud.ref_contact_layer_targets["household"], 1.85)

        # 4. 1e308 contact layers overflow est_sum -> skips check cleanly without bogus alert
        snap = {
            "clock": {"day": 1, "hour": 14.0, "weekday": 2, "weekend": False},
            "agents": 10000,
            "activities": {"home": 3200, "work": 3600, "school": 1100, "shop": 900, "leisure": 600, "transit": 600},
        }
        rep_ovf = aud.evaluate(
            snap,
            sentiment={
                "sampleCount": 80,
                "meanMood": 0.1,
                "lonelyRate": 0.2,
                "stressRate": 0.25,
                "contacts": {
                    "sampleCount": 80,
                    "totalPerDay": 4.8,
                    "byLayer": {
                        "household": 1e308,
                        "work": 1e308,
                        "school": 1e308,
                        "community": 1e308,
                        "transit": 1e308,
                    },
                },
            },
        )
        ovf_ids = {c["id"] for c in rep_ovf["checks"]}
        self.assertNotIn("social_contacts_5layer_balance", ovf_ids)

        # 5. Corrupt non-dict nested fields in fallback JSON files do not crash Auditor or Calibrator
        with tempfile.TemporaryDirectory() as tmpdir:
            td = Path(tmpdir)
            data_dir = td / "research" / "seoulsim" / "data"
            data_dir.mkdir(parents=True)
            (data_dir / "economy-kr.json").write_text(
                json.dumps({"policy": "bad", "assumptions": ["bad"]}), encoding="utf-8"
            )
            (data_dir / "korea-targets.json").write_text(
                json.dumps({"births2024": 123, "ageStructure": "bad"}), encoding="utf-8"
            )
            (data_dir / "demography-targets.json").write_text(
                json.dumps({"fertility": ["bad"]}), encoding="utf-8"
            )
            aud_tmp = RealityAuditor(repo_root=td)
            cal_tmp = KoreanStatsCalibrator(repo_root=td)
            self.assertGreater(aud_tmp.ref_tfr, 0.0)
            self.assertGreater(cal_tmp.ref_tfr, 0.0)

    def test_wave2_social_problems_audit_policy_advise_bridge_and_oracle(self):
        import asyncio
        from nationsim import backbone, population, regions
        from nationsim.backend import Backend
        from nationsim.clock import WorldClock
        from nationsim.engine import Engine
        from nationsim.server import TileHub

        aud = RealityAuditor()
        snap = {
            "clock": {"day": 2, "hour": 14.0, "weekday": 2, "weekend": False},
            "agents": 10000,
            "activities": {"home": 3200, "work": 3600, "school": 1100, "shop": 900, "leisure": 600, "transit": 600},
        }

        # 1. Presence-gated: absent socialProblems emits 0 social_problems checks
        rep_absent = aud.evaluate(snap, macro_state={"economy": {"cpiYoY": 2.3, "unemploymentRate": 0.035}})
        self.assertEqual([c for c in rep_absent["checks"] if c["domain"] == "social_problems"], [])

        # 2. Healthy socialProblems -> all 4 checks "ok"
        healthy_sp = {
            "vulnerabilityIndex": 43.55,
            "domains": {
                "ems": {"survivalRate": 0.095, "survivalPct": 9.5},
                "heat": {"uncovered": 21600},
                "lonely": {"surveyEquivalentIsolationRate": 0.407, "surveyEquivalentIsolatedSeniors": 165982},
                "kids": {"uncovered": 254167},
                "care": {"shortChildren": 36355},
                "commute": {"meanMin": 34.6},
                "flood": {"weakFar": 25043},
            },
        }
        rep_ok = aud.evaluate(snap, macro_state={"socialProblems": healthy_sp})
        sp_checks = {c["id"]: c for c in rep_ok["checks"] if c["domain"] == "social_problems"}
        self.assertEqual(
            set(sp_checks.keys()),
            {
                "social_ems_survival",
                "social_senior_isolation_reconciled",
                "social_commute_mean_min",
                "social_vulnerability_bounds",
            },
        )
        for cid, chk in sp_checks.items():
            self.assertEqual(chk["status"], "ok", f"expected ok for {cid}, got {chk}")

        # 3. Drifted socialProblems -> "drift"
        drift_sp = {
            "vulnerabilityIndex": 82.0,
            "domains": {
                "ems": {"survivalRate": 0.05, "survivalPct": 5.0},
                "heat": {"uncovered": 25000},
                "lonely": {"surveyEquivalentIsolationRate": 0.60, "surveyEquivalentIsolatedSeniors": 240000},
                "kids": {"uncovered": 260000},
                "care": {"shortChildren": 40000},
                "commute": {"meanMin": 58.0},
                "flood": {"weakFar": 30000},
            },
        }
        rep_drift = aud.evaluate(snap, macro_state={"socialProblems": drift_sp})
        sp_drift = {c["id"]: c for c in rep_drift["checks"] if c["domain"] == "social_problems"}
        for cid in sp_drift:
            self.assertEqual(sp_drift[cid]["status"], "drift", f"expected drift for {cid}, got {sp_drift[cid]}")

        # 4. Broken/extreme socialProblems -> "alert"
        alert_sp = {
            "vulnerabilityIndex": 96.0,
            "domains": {
                "ems": {"survivalRate": 0.01, "survivalPct": 1.0},
                "heat": {"uncovered": -5},
                "lonely": {"surveyEquivalentIsolationRate": 0.80, "surveyEquivalentIsolatedSeniors": 300000},
                "kids": {"uncovered": 100},
                "care": {"shortChildren": 100},
                "commute": {"meanMin": 75.0},
                "flood": {"weakFar": 100},
            },
        }
        rep_alert = aud.evaluate(snap, macro_state={"socialProblems": alert_sp})
        sp_alert = {c["id"]: c for c in rep_alert["checks"] if c["domain"] == "social_problems"}
        for cid in sp_alert:
            self.assertEqual(sp_alert[cid]["status"], "alert", f"expected alert for {cid}, got {sp_alert[cid]}")

        # 4b. Non-finite (NaN / Inf / -Inf) and non-numeric values in ems/lonely/commute must emit alert (never skip)
        nan_sp = {
            "vulnerabilityIndex": 45.0,
            "domains": {
                "ems": {"survivalPct": float("nan")},
                "lonely": {"surveyEquivalentIsolationRate": float("inf"), "surveyEquivalentIsolatedSeniors": 100},
                "commute": {"meanMin": float("-inf")},
                "heat": {"uncovered": 100},
                "kids": {"uncovered": 100},
                "care": {"shortChildren": 100},
                "flood": {"weakFar": 100},
            },
        }
        rep_nan = aud.evaluate(snap, macro_state={"socialProblems": nan_sp})
        self.assertEqual(rep_nan["status"], "alert")
        self.assertLess(rep_nan["score"], 100)
        sp_nan = {c["id"]: c for c in rep_nan["checks"] if c["domain"] == "social_problems"}
        gap_ids_nan = {g["id"] for g in rep_nan["gaps"]}
        for cid in ("social_ems_survival", "social_senior_isolation_reconciled", "social_commute_mean_min"):
            self.assertIn(cid, sp_nan, f"expected {cid} alert check instead of silent skip")
            self.assertEqual(sp_nan[cid]["status"], "alert")
            self.assertIsNone(sp_nan[cid]["estimated"])
            self.assertIsNone(sp_nan[cid]["delta"])
            self.assertIn(cid, gap_ids_nan)
        json.dumps(rep_nan, allow_nan=False)

        # Also test non-numeric string and invalid survivalRate alongside valid survivalPct
        bad_str_sp = {
            "vulnerabilityIndex": 45.0,
            "domains": {
                "ems": {"survivalPct": 9.5, "survivalRate": float("nan")},
                "lonely": {"surveyEquivalentIsolationRate": "not-a-number", "surveyEquivalentIsolatedSeniors": 100},
                "commute": {"meanMin": "invalid"},
                "heat": {"uncovered": 100},
                "kids": {"uncovered": 100},
                "care": {"shortChildren": 100},
                "flood": {"weakFar": 100},
            },
        }
        rep_bad_str = aud.evaluate(snap, macro_state={"socialProblems": bad_str_sp})
        sp_bad_str = {c["id"]: c for c in rep_bad_str["checks"] if c["domain"] == "social_problems"}
        for cid in ("social_ems_survival", "social_senior_isolation_reconciled", "social_commute_mean_min"):
            self.assertEqual(sp_bad_str[cid]["status"], "alert")
            self.assertIsNone(sp_bad_str[cid]["estimated"])
            self.assertIsNone(sp_bad_str[cid]["delta"])
        json.dumps(rep_bad_str, allow_nan=False)

        # 5. MacroHttpClient + MacroCoupler policy_advise & get_social_problems + Backbone HTTP/WS/Oracle
        token = "w2-bridge-secret"
        macro_srv, _, macro_url, macro_box = _make_mock_macro_server(expected_token=token)
        mind_srv, _, mind_url, _ = _make_mock_mind_server()
        try:
            mc = MacroHttpClient(macro_url, token=token, timeout=3.0)
            coupler = MacroCoupler(mc)
            sp_res = mc.get_social_problems()
            self.assertIsNotNone(sp_res)
            self.assertEqual(sp_res["guCount"], 25)
            self.assertTrue(mc.connected)

            c200, r200 = coupler.run_policy_advise({"objective": "fertility", "weeks": 8})
            self.assertEqual(c200, 200)
            self.assertTrue(r200["ok"] and r200["available"] and r200["estimated"])
            self.assertEqual(coupler.status()["policy_advise_calls"], 1)

            c400, r400 = coupler.run_policy_advise({"weeks": 8, "force_400": True})
            self.assertEqual(c400, 400)
            self.assertFalse(r400["ok"])
            self.assertTrue(mc.connected, "HTTP 400 on /policy-advise must preserve MacroHttpClient.connected == True")

            # Live BackboneServer test with mock macro_srv
            reg = regions.synthetic(2, 2)
            pop = population.build(reg, 160, seed=17)
            eng = Engine(pop, Backend("numpy"), t_start=8.0 * 3600.0)
            hub = TileHub(eng, WorldClock())
            srv = backbone.BackboneServer(
                hub,
                token=token,
                macro_url=macro_url,
                minds_url=mind_url,
                oracle_provider="local",
                tick_real_s=0.5,
                idle_tick_s=2.0,
                heartbeat_s=30.0,
                macro_every=60.0,
                social_every=60.0,
                audit_every=60.0,
                calibrate_every=60.0,
                panel_every=60.0,
                log=lambda *a, **k: None,
            )
            port_box: list[int] = []
            ready_evt = threading.Event()

            def _ready(bound_port):
                port_box.append(bound_port)
                ready_evt.set()

            def _runner():
                loop = asyncio.new_event_loop()
                asyncio.set_event_loop(loop)
                try:
                    loop.run_until_complete(srv.run("127.0.0.1", 0, ready=_ready))
                finally:
                    loop.close()

            th = threading.Thread(target=_runner, daemon=True)
            th.start()
            self.assertTrue(ready_evt.wait(timeout=5.0))
            bb_port = port_box[0]
            base = f"http://127.0.0.1:{bb_port}"
            auth = {"Authorization": f"Bearer {token}"}
            helper = TestBackboneExperimentAndReflections()
            try:
                c_unauth, _ = helper._http(f"{base}/api/social-problems")
                self.assertEqual(c_unauth, 401)
                c_sp, r_sp = helper._http(f"{base}/api/social-problems", headers=auth)
                self.assertEqual(c_sp, 200)
                self.assertTrue(r_sp["ok"] and r_sp["available"])
                self.assertEqual(r_sp["guCount"], 25)

                c_pa_401, _ = helper._http(f"{base}/api/policy/advise", method="POST", body={"weeks": 6})
                self.assertEqual(c_pa_401, 401)
                c_pa_400, r_pa_400 = helper._http(
                    f"{base}/api/policy/advise",
                    method="POST",
                    body={"customCandidates": [{"id": "bad", "policy": {"seoul": {"share": {"welfare": 0.3}}}}]},
                    headers=auth,
                )
                self.assertEqual(c_pa_400, 400)
                self.assertFalse(r_pa_400["ok"])

                c_pa_200, r_pa_200 = helper._http(
                    f"{base}/api/policy/advise",
                    method="POST",
                    body={"objective": "isolation", "weeks": 8, "maxCandidates": 5},
                    headers=auth,
                )
                self.assertEqual(c_pa_200, 200)
                self.assertTrue(r_pa_200["ok"] and r_pa_200["available"])

                # WS policy_advise
                ws_pa = helper._ws_exchange(bb_port, token, {"policy_advise": {"objective": "balanced", "weeks": 6}, "rid": 88})
                self.assertEqual(ws_pa.get("rid"), 88)
                self.assertTrue(ws_pa["policy_advise"]["ok"])

                # Oracle policy prompt enrichment
                c_orc, r_orc = helper._http(
                    f"{base}/api/oracle",
                    method="POST",
                    body={"prompt": "독거노인 고립을 줄이는 최적 정책 대안을 비교해 주세요", "scope": "city"},
                    headers=auth,
                )
                self.assertEqual(c_orc, 200)
                self.assertTrue(r_orc["ok"])
                self.assertIn("[모형 추정 / 반사실 정책 비교]", r_orc["reply"])
                self.assertEqual(r_orc["policy_advice"]["objective"], "isolation")
                self.assertEqual(r_orc["policy_advice"]["recommended"]["id"], "care_and_resilience")
                for ch in ("\u2013", "\u2014", "\u00b7"):
                    self.assertNotIn(ch, r_orc["reply"])
            finally:
                srv.stop()
                th.join(timeout=5.0)
        finally:
            macro_srv.shutdown()
            macro_srv.server_close()
            mind_srv.shutdown()
            mind_srv.server_close()


class TestWave1EpidemiologyAuditAndBridge(unittest.TestCase):
    def test_presence_gated_epidemiology_audit_ok_drift_alert_and_nonfinite(self):
        auditor = RealityAuditor(repo_root=_RESEARCH_DIR.parent)
        snap = {"clock": {"hour": 14, "weekday": 2}, "agents": 4000, "activities": {}}
        base_macro = {
            "city": {"economy": {"cpiYoY": 2.4, "unemployment": 3.4, "rate": 2.5}, "governance": {"sat": 62.0}},
            "nation": {"economy": {"cpiYoY": 2.4, "unemployment": 3.4, "rate": 2.5}, "governance": {"sat": 61.0}},
        }

        # Absent epidemiology -> 0 checks with domain == "epidemiology"
        rep_absent = auditor.evaluate(snap, macro_state=base_macro)
        self.assertEqual([c for c in rep_absent["checks"] if c["domain"] == "epidemiology"], [])

        # Healthy epidemiology -> all 4 checks "ok"
        epi_ok = {
            "ok": True,
            "guCount": 25,
            "sidoCount": 17,
            "seoul": {
                "rEff": 1.15,
                "iliPer1000": 14.2,
                "erSurgeUtilizationPct": 72.0,
                "absenteeismSharePct": 3.2,
                "heatIllnessIndex": 3.0,
                "coldIllnessIndex": 8.5,
                "compartments": {"S": 0.58, "E": 0.01, "I": 0.02, "R": 0.14, "V": 0.25},
            },
            "estimated": True,
        }
        rep_ok = auditor.evaluate(snap, macro_state={**base_macro, "epidemiology": epi_ok})
        checks_ok = {c["id"]: c for c in rep_ok["checks"] if c["domain"] == "epidemiology"}
        self.assertEqual(len(checks_ok), 4)
        for cid in ("epi_r_eff_bounds", "epi_ili_rate", "epi_hospital_er_surge", "epi_compartment_and_provenance"):
            self.assertEqual(checks_ok[cid]["status"], "ok", f"expected {cid} ok, got {checks_ok[cid]}")
        json.dumps(rep_ok, allow_nan=False)

        # Drifted epidemiology -> "drift"
        epi_drift = {
            "guCount": 25,
            "sidoCount": 17,
            "seoul": {
                "rEff": 3.2,
                "iliPer1000": 110.0,
                "erSurgeUtilizationPct": 105.0,
                "absenteeismSharePct": 22.0,
                "compartments": {"S": 0.60, "E": 0.01, "I": 0.02, "R": 0.155, "V": 0.25},
            },
            "estimated": True,
        }
        rep_drift = auditor.evaluate(snap, macro_state={**base_macro, "epidemiology": epi_drift})
        checks_drift = {c["id"]: c for c in rep_drift["checks"] if c["domain"] == "epidemiology"}
        for cid in ("epi_r_eff_bounds", "epi_ili_rate", "epi_hospital_er_surge", "epi_compartment_and_provenance"):
            self.assertEqual(checks_drift[cid]["status"], "drift", f"expected {cid} drift, got {checks_drift[cid]}")

        # Alert & non-finite anti-skip guard -> all 4 emit "alert" with JSON allow_nan=False safety
        epi_nan = {
            "guCount": 25,
            "sidoCount": 17,
            "seoul": {
                "rEff": float("nan"),
                "iliPer1000": float("inf"),
                "erSurgeUtilizationPct": "bad",
                "absenteeismSharePct": float("-inf"),
                "compartments": {"S": float("nan"), "E": 0.01, "I": 0.02, "R": 0.14, "V": 0.25},
            },
            "estimated": False,
        }
        rep_nan = auditor.evaluate(snap, macro_state={**base_macro, "epidemiology": epi_nan})
        checks_nan = {c["id"]: c for c in rep_nan["checks"] if c["domain"] == "epidemiology"}
        self.assertEqual(len(checks_nan), 4)
        for cid in ("epi_r_eff_bounds", "epi_ili_rate", "epi_hospital_er_surge", "epi_compartment_and_provenance"):
            self.assertEqual(checks_nan[cid]["status"], "alert")
            self.assertIsNone(checks_nan[cid]["estimated"])
            self.assertIsNone(checks_nan[cid]["delta"])
        json.dumps(rep_nan, allow_nan=False)

    def test_epidemiology_bridge_404_400_and_live_backbone_endpoints(self):
        import asyncio

        token = "epi-bridge-token"
        macro_srv, _, macro_url, macro_box = _make_mock_macro_server(expected_token=token)
        mind_srv, _, mind_url, _ = _make_mock_mind_server()
        try:
            client = MacroHttpClient(macro_url, token=token)
            epi = client.get_epidemiology()
            self.assertIsInstance(epi, dict)
            self.assertEqual(epi["guCount"], 25)
            self.assertTrue(client.connected)

            # 404 on older macro-service preserves connected=True
            macro_box["epi_404"] = True
            self.assertIsNone(client.get_epidemiology())
            self.assertTrue(client.connected)
            macro_box["epi_404"] = False

            # Coupler apply_shock 400 preserves connected=True and returns bad_request
            coupler = MacroCoupler(macro_client=client)
            res_400 = coupler.apply_shock({"kind": "influenza_surge", "force_400": True})
            self.assertFalse(res_400["ok"])
            self.assertEqual(res_400["error"], "bad_request")
            self.assertEqual(res_400["_http_status"], 400)
            self.assertTrue(client.connected)

            # Valid influenza_surge shock returns 200
            res_ok = coupler.apply_shock({"kind": "influenza_surge", "region": "서울", "severity": 0.6})
            self.assertTrue(res_ok["ok"])

            # In-process BackboneServer test for GET /api/epidemiology, WS epidemiology, and flu Oracle
            macro_box["state"]["epidemiology"] = epi
            from nationsim import backbone as bb_mod, population, regions
            from nationsim.backend import Backend
            from nationsim.clock import WorldClock
            from nationsim.engine import Engine
            from nationsim.server import TileHub

            reg = regions.synthetic(2, 2)
            pop = population.build(reg, 160, seed=17)
            eng = Engine(pop, Backend("numpy"), t_start=8.0 * 3600.0)
            hub = TileHub(eng, WorldClock())
            srv = bb_mod.BackboneServer(
                hub,
                token=token,
                macro_url=macro_url,
                minds_url=mind_url,
                oracle_provider="local",
                tick_real_s=0.5,
                idle_tick_s=2.0,
                heartbeat_s=30.0,
                macro_every=60.0,
                social_every=60.0,
                audit_every=60.0,
                calibrate_every=60.0,
                panel_every=60.0,
                log=lambda *a, **k: None,
            )
            port_box: list[int] = []
            ready_evt = threading.Event()

            def _ready(bound_port):
                port_box.append(bound_port)
                ready_evt.set()

            def _runner():
                loop = asyncio.new_event_loop()
                asyncio.set_event_loop(loop)
                try:
                    loop.run_until_complete(srv.run("127.0.0.1", 0, ready=_ready))
                finally:
                    loop.close()

            th = threading.Thread(target=_runner, daemon=True)
            th.start()
            self.assertTrue(ready_evt.wait(timeout=5.0))
            bb_port = port_box[0]
            base = f"http://127.0.0.1:{bb_port}"
            auth = {"Authorization": f"Bearer {token}"}
            helper = TestBackboneExperimentAndReflections()
            try:
                c_401, _ = helper._http(f"{base}/api/epidemiology")
                self.assertEqual(c_401, 401)
                c_200, r_200 = helper._http(f"{base}/api/epidemiology", headers=auth)
                self.assertEqual(c_200, 200)
                self.assertTrue(r_200["ok"] and r_200["available"])
                self.assertEqual(r_200["guCount"], 25)
                self.assertEqual(r_200["sidoCount"], 17)

                # Seed cached macro_state for WS and Oracle checks
                srv.coupler.macro_state = dict(macro_box["state"])
                ws_epi = helper._ws_exchange(bb_port, token, {"epidemiology": 1, "rid": 91})
                self.assertEqual(ws_epi.get("rid"), 91)
                self.assertTrue(ws_epi["epidemiology"]["ok"])
                self.assertEqual(ws_epi["epidemiology"]["guCount"], 25)

                c_orc, r_orc = helper._http(
                    f"{base}/api/oracle",
                    method="POST",
                    body={"prompt": "서울 독감 유행과 응급실 병상 대응을 비교해 주세요", "scope": "city"},
                    headers=auth,
                )
                self.assertEqual(c_orc, 200)
                self.assertTrue(r_orc["ok"])
                self.assertIn("공중보건, 역학 [모형 추정]", r_orc["reply"])
                self.assertIn("[모형 추정 / 반사실 정책 비교]", r_orc["reply"])
                self.assertEqual(r_orc["policy_advice"]["objective"], "social_resilience")
                for ch in ("\u2013", "\u2014", "\u00b7"):
                    self.assertNotIn(ch, r_orc["reply"])
            finally:
                srv.stop()
                th.join(timeout=5.0)
        finally:
            macro_srv.shutdown()
            macro_srv.server_close()
            mind_srv.shutdown()
            mind_srv.server_close()

    def test_epidemiology_audit_anti_skip_and_bridge_day_hardening(self):
        auditor = RealityAuditor(repo_root=_RESEARCH_DIR.parent)
        snap = {"clock": {"hour": 14, "weekday": 2}, "agents": 4000, "activities": {}}
        base_macro = {
            "city": {"economy": {"cpiYoY": 2.4, "unemployment": 3.5}, "governance": {"sat": 62.0}},
            "nation": {"economy": {"cpiYoY": 2.4, "unemployment": 3.4, "rate": 2.5}, "governance": {"sat": 61.0}},
        }
        valid_seoul = {
            "rEff": 1.05,
            "iliPer1000": 12.4,
            "erSurgeUtilizationPct": 64.0,
            "absenteeismSharePct": 3.1,
            "heatIllnessIndex": 14.0,
            "coldIllnessIndex": 11.0,
            "compartments": {"S": 0.50, "E": 0.002, "I": 0.003, "R": 0.145, "V": 0.35},
        }
        valid_nation = {
            "rEff": 1.02,
            "iliPer1000": 11.2,
            "erSurgeUtilizationPct": 60.0,
            "absenteeismSharePct": 2.8,
            "heatIllnessIndex": 12.0,
            "coldIllnessIndex": 10.0,
            "compartments": {"S": 0.51, "E": 0.002, "I": 0.003, "R": 0.135, "V": 0.35},
        }

        # Explicit None still skips for legacy snapshots
        rep_none = auditor.evaluate(snap, macro_state={**base_macro, "epidemiology": None})
        self.assertEqual([c for c in rep_none["checks"] if c["domain"] == "epidemiology"], [])

        # Non-dict epidemiology payloads must emit alert and stay allow_nan=False safe
        for bad_root in ("corrupt", [1, 2, 3], True, float("nan"), 123):
            rep = auditor.evaluate(snap, macro_state={**base_macro, "epidemiology": bad_root})
            epi_checks = [c for c in rep["checks"] if c["domain"] == "epidemiology"]
            self.assertGreaterEqual(len(epi_checks), 1, f"expected alert check for root={bad_root!r}")
            self.assertTrue(any(c["status"] == "alert" for c in epi_checks), f"expected alert for root={bad_root!r}")
            json.dumps(rep, allow_nan=False)

        # Corrupt seoul/nation/compartments containers and fractional counts must emit alert
        corrupt_cases = [
            {"estimated": True, "seoul": "corrupt"},
            {"estimated": True, "seoul": [], "nation": "bad"},
            {"estimated": True, "national": 42},
            {"estimated": True, "seoul": {"compartments": "corrupt"}},
            {"estimated": True, "seoul": {"compartments": [0.2] * 5}, "nation": dict(valid_nation)},
            {"estimated": True, "seoul": dict(valid_seoul), "nation": {**valid_nation, "compartments": None}},
            {"estimated": True, "guCount": 25.9, "sidoCount": 17, "seoul": dict(valid_seoul)},
            {"estimated": True, "guCount": 25, "sidoCount": 17.9, "seoul": dict(valid_seoul)},
            {"estimated": True, "seoul": {"rEff": None, "iliPer1000": "10.0", "erSurgeUtilizationPct": "50.0", "compartments": None}},
        ]
        for payload in corrupt_cases:
            rep = auditor.evaluate(snap, macro_state={**base_macro, "epidemiology": payload})
            epi_checks = [c for c in rep["checks"] if c["domain"] == "epidemiology"]
            self.assertTrue(any(c["status"] == "alert" for c in epi_checks), f"expected alert for {payload!r}")
            json.dumps(rep, allow_nan=False)

        # Corrupt nation metrics behind valid seoul must NEVER be masked
        rep_masked = auditor.evaluate(
            snap,
            macro_state={
                **base_macro,
                "epidemiology": {
                    "estimated": True,
                    "guCount": 25,
                    "sidoCount": 17,
                    "seoul": dict(valid_seoul),
                    "nation": {
                        "rEff": float("nan"),
                        "iliPer1000": float("inf"),
                        "erSurgeUtilizationPct": True,
                        "heatIllnessIndex": float("nan"),
                        "compartments": "corrupt",
                    },
                },
            },
        )
        checks_m = {c["id"]: c for c in rep_masked["checks"] if c["domain"] == "epidemiology"}
        for cid in ("epi_r_eff_bounds", "epi_ili_rate", "epi_hospital_er_surge", "epi_compartment_and_provenance"):
            self.assertEqual(checks_m[cid]["status"], "alert", f"nation corruption masked on {cid}")
        json.dumps(rep_masked, allow_nan=False)

        # MacroCoupler.apply_shock must not crash on day=inf / nan / bool / 10**400
        coupler = MacroCoupler(macro_client=None)
        for bad_day in (float("inf"), float("-inf"), float("nan"), True, 10**400):
            res = coupler.apply_shock({"kind": "influenza_surge", "day": bad_day})
            self.assertFalse(res["ok"])
            self.assertEqual(res["error"], "macro client not configured")
        res_def = coupler.apply_shock({"kind": "influenza_surge"}, default_day=float("inf"))
        self.assertFalse(res_def["ok"])


class TestWave2ClimateEnergyAuditAndBridge(unittest.TestCase):
    def test_presence_gated_climate_energy_audit_ok_drift_alert_and_anti_skip(self):
        auditor = RealityAuditor()
        base_snap = {"clock": {"hour": 14.0, "weekday": 2}, "agents": 1000, "activities": {"work": 450, "home": 250, "out": 200, "transit": 100}}

        # 1. Absent or None climateEnergy emits 0 climate_energy checks
        rep_absent = auditor.evaluate(base_snap, macro_state={"city": {"economy": {"cpiYoY": 2.1}}})
        self.assertEqual([c for c in rep_absent["checks"] if c["domain"] == "climate_energy"], [])
        rep_none = auditor.evaluate(base_snap, macro_state={"city": {"economy": {"cpiYoY": 2.1}}, "climateEnergy": None})
        self.assertEqual([c for c in rep_none["checks"] if c["domain"] == "climate_energy"], [])

        # 2. Healthy climateEnergy emits 4 ok checks
        healthy_ce = {
            "schema": "koop-climate-energy-live-v1",
            "guCount": 25,
            "sidoCount": 17,
            "seoul": {
                "uhiMeanAnomalyC": 1.65,
                "uhiMaxAnomalyC": 2.55,
                "uhiMinAnomalyC": 0.88,
                "pm25UgM3": 21.4,
                "pm25BandKo": "보통",
                "pm25BandEn": "moderate",
                "estimated": True,
            },
            "grid": {
                "peakLoadGw": 82.4,
                "supplyCapacityGw": 106.5,
                "reserveMarginPct": 29.25,
                "reserveStatus": "normal",
                "renewableSharePct": 12.4,
                "storageSharePct": 2.5,
                "carbonIntensityGPerKwh": 405.0,
                "carbonIntensityIndex": 67.5,
                "estimated": True,
            },
            "nation": {
                "pm25UgM3": 18.2,
                "pm25BandKo": "보통",
                "pm25BandEn": "moderate",
                "estimated": True,
            },
            "estimated": True,
        }
        rep_ok = auditor.evaluate(base_snap, macro_state={"climateEnergy": healthy_ce})
        ce_ok = {c["id"]: c for c in rep_ok["checks"] if c["domain"] == "climate_energy"}
        self.assertEqual(
            set(ce_ok.keys()),
            {
                "climate_seoul_uhi_bounds",
                "climate_pm25_air_quality",
                "climate_power_grid_reserve",
                "climate_energy_transition_and_provenance",
            },
        )
        for cid, chk in ce_ok.items():
            self.assertEqual(chk["status"], "ok", f"expected ok for {cid}, got {chk}")
        json.dumps(rep_ok, allow_nan=False)

        # 3. Drifted payload (high UHI, 매우나쁨 PM2.5 95 ug/m3 with matching band, < 10% warning reserve, low renewable, high carbon)
        drifted_ce = {
            "guCount": 25,
            "sidoCount": 17,
            "seoul": {"uhiMeanAnomalyC": 7.2, "pm25UgM3": 95.0, "pm25BandKo": "매우나쁨", "pm25BandEn": "very_bad"},
            "grid": {
                "peakLoadGw": 98.5,
                "supplyCapacityGw": 105.8,
                "reserveMarginPct": 7.4,
                "reserveStatus": "warning",
                "renewableSharePct": 2.0,
                "carbonIntensityGPerKwh": 780.0,
                "carbonIntensityIndex": 91.0,
            },
            "nation": {"pm25UgM3": 84.0, "pm25BandKo": "매우나쁨", "pm25BandEn": "very_bad"},
            "estimated": True,
        }
        rep_drift = auditor.evaluate(base_snap, macro_state={"climateEnergy": drifted_ce})
        ce_drift = {c["id"]: c for c in rep_drift["checks"] if c["domain"] == "climate_energy"}
        for cid in (
            "climate_seoul_uhi_bounds",
            "climate_pm25_air_quality",
            "climate_power_grid_reserve",
            "climate_energy_transition_and_provenance",
        ):
            self.assertEqual(ce_drift[cid]["status"], "drift", f"expected drift on {cid}, got {ce_drift[cid]}")

        # 4. Alert payload (< 5.5% reserve, mismatched MOE band, estimated=False, fractional guCount=25.9, uhiMin > uhiMax)
        alert_ce = {
            "guCount": 25.9,
            "sidoCount": 17.5,
            "seoul": {
                "uhiMeanAnomalyC": 2.0,
                "uhiMinAnomalyC": 3.5,
                "uhiMaxAnomalyC": 1.2,
                "pm25UgM3": 22.0,
                "pm25BandKo": "매우나쁨",
                "pm25BandEn": "very_bad",
            },
            "grid": {
                "peakLoadGw": 102.0,
                "supplyCapacityGw": 106.3,
                "reserveMarginPct": 4.2,
                "reserveStatus": "normal",
                "renewableSharePct": 110.0,
                "carbonIntensityGPerKwh": -5.0,
            },
            "estimated": False,
        }
        rep_alert = auditor.evaluate(base_snap, macro_state={"climateEnergy": alert_ce})
        ce_alert = {c["id"]: c for c in rep_alert["checks"] if c["domain"] == "climate_energy"}
        for cid in (
            "climate_seoul_uhi_bounds",
            "climate_pm25_air_quality",
            "climate_power_grid_reserve",
            "climate_energy_transition_and_provenance",
        ):
            self.assertEqual(ce_alert[cid]["status"], "alert", f"expected alert on {cid}, got {ce_alert[cid]}")

        # 5. Anti-skip matrix: non-dict roots, non-dict sub-containers, NaN/Inf/bool/string, masked nation/grid corruption
        for bad_root in ("corrupt", [1, 2], True, float("nan"), 123):
            rep_br = auditor.evaluate(base_snap, macro_state={"climateEnergy": bad_root})
            ce_br = [c for c in rep_br["checks"] if c["domain"] == "climate_energy"]
            self.assertEqual(len(ce_br), 1)
            self.assertEqual(ce_br[0]["status"], "alert")
            json.dumps(rep_br, allow_nan=False)

        rep_masked = auditor.evaluate(
            base_snap,
            macro_state={
                "climateEnergy": {
                    "guCount": 25,
                    "sidoCount": 17,
                    "estimated": True,
                    "seoul": {
                        "uhiMeanAnomalyC": 1.8,
                        "pm25UgM3": 20.0,
                        "pm25BandKo": "보통",
                        "pm25BandEn": "moderate",
                    },
                    "nation": {
                        "pm25UgM3": float("inf"),
                        "peakLoadGw": True,
                        "reserveMarginPct": "15.0",
                        "renewableSharePct": float("nan"),
                    },
                    "grid": {
                        "peakLoadGw": 80.0,
                        "reserveMarginPct": 22.0,
                        "renewableSharePct": 12.0,
                        "carbonIntensityGPerKwh": 410.0,
                    },
                    "airQuality": "not_a_dict",
                    "uhiMaxAnomalyC": float("nan"),
                },
            },
        )
        ce_m = {c["id"]: c for c in rep_masked["checks"] if c["domain"] == "climate_energy"}
        for cid in (
            "climate_seoul_uhi_bounds",
            "climate_pm25_air_quality",
            "climate_power_grid_reserve",
            "climate_energy_transition_and_provenance",
        ):
            self.assertEqual(ce_m[cid]["status"], "alert", f"corruption masked on {cid}: {ce_m[cid]}")
        rep_str = json.dumps(rep_masked, ensure_ascii=False, allow_nan=False)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, rep_str)

        # 6. Regression (Finding 6): valid grid must NEVER mask corrupt nation.grid, and valid nation must NEVER mask corrupt national / national.grid
        rep_bypass_a = auditor.evaluate(
            base_snap,
            macro_state={
                "climateEnergy": {
                    "guCount": 25,
                    "sidoCount": 17,
                    "estimated": True,
                    "seoul": {
                        "uhiMeanAnomalyC": 1.6,
                        "pm25UgM3": 19.0,
                        "pm25BandKo": "보통",
                        "pm25BandEn": "moderate",
                    },
                    "grid": {
                        "peakLoadGw": 80.0,
                        "supplyCapacityGw": 106.0,
                        "reserveMarginPct": 24.0,
                        "reserveStatus": "normal",
                        "renewableSharePct": 11.5,
                        "carbonIntensityGPerKwh": 410.0,
                    },
                    "nation": {
                        "pm25UgM3": 16.0,
                        "grid": {
                            "peakLoadGw": float("nan"),
                            "reserveMarginPct": -50.0,
                            "renewableSharePct": 999.0,
                            "carbonIntensityGPerKwh": float("inf"),
                        },
                    },
                },
            },
        )
        ce_ba = {c["id"]: c for c in rep_bypass_a["checks"] if c["domain"] == "climate_energy"}
        self.assertEqual(ce_ba["climate_power_grid_reserve"]["status"], "alert")
        self.assertEqual(ce_ba["climate_energy_transition_and_provenance"]["status"], "alert")
        json.dumps(rep_bypass_a, allow_nan=False)

        rep_bypass_b = auditor.evaluate(
            base_snap,
            macro_state={
                "climateEnergy": {
                    "guCount": 25,
                    "sidoCount": 17,
                    "estimated": True,
                    "seoul": {
                        "uhiMeanAnomalyC": 1.6,
                        "pm25UgM3": 19.0,
                        "pm25BandKo": "보통",
                        "pm25BandEn": "moderate",
                    },
                    "grid": {
                        "peakLoadGw": 80.0,
                        "supplyCapacityGw": 106.0,
                        "reserveMarginPct": 24.0,
                        "reserveStatus": "normal",
                        "renewableSharePct": 11.5,
                        "carbonIntensityGPerKwh": 410.0,
                    },
                    "nation": {"pm25UgM3": 16.0},
                    "national": {
                        "pm25UgM3": float("nan"),
                        "pm25BandKo": "bogus",
                        "grid": "corrupt_not_dict",
                    },
                },
            },
        )
        ce_bb = {c["id"]: c for c in rep_bypass_b["checks"] if c["domain"] == "climate_energy"}
        self.assertEqual(ce_bb["climate_pm25_air_quality"]["status"], "alert")
        self.assertEqual(ce_bb["climate_energy_transition_and_provenance"]["status"], "alert")
        self.assertIn("invalid_national_grid_container", ce_bb["climate_energy_transition_and_provenance"]["note"])
        json.dumps(rep_bypass_b, allow_nan=False)

        rep_bypass_c = auditor.evaluate(
            base_snap,
            macro_state={
                "climateEnergy": {
                    "guCount": 25,
                    "sidoCount": 17,
                    "estimated": True,
                    "grid": {
                        "peakLoadGw": 80.0,
                        "supplyCapacityGw": 106.0,
                        "reserveMarginPct": 24.0,
                        "reserveStatus": "normal",
                        "renewableSharePct": 11.5,
                        "carbonIntensityGPerKwh": 410.0,
                    },
                    "national": {
                        "grid": {
                            "peakLoadGw": float("inf"),
                            "carbonIntensityGPerKwh": -99.0,
                        },
                    },
                },
            },
        )
        ce_bc = {c["id"]: c for c in rep_bypass_c["checks"] if c["domain"] == "climate_energy"}
        self.assertEqual(ce_bc["climate_power_grid_reserve"]["status"], "alert")
        self.assertEqual(ce_bc["climate_energy_transition_and_provenance"]["status"], "alert")

        # 7. Regression (Finding 7): exact KPX reserveStatus tier contradiction checks
        for margin, status_label, expect_status, expect_contradiction in (
            (20.0, "warning", "alert", True),
            (20.0, "주의", "alert", True),
            (7.0, "alert", "alert", True),
            (7.0, "경보", "alert", True),
            (4.0, "warning", "alert", True),
            (9.9, "normal", "alert", True),
            (7.0, "warning", "drift", False),
            (20.0, "normal", "ok", False),
        ):
            rep_rs = auditor.evaluate(
                base_snap,
                macro_state={
                    "climateEnergy": {
                        "guCount": 25,
                        "sidoCount": 17,
                        "estimated": True,
                        "grid": {
                            "peakLoadGw": 85.0,
                            "supplyCapacityGw": 106.0,
                            "reserveMarginPct": margin,
                            "reserveStatus": status_label,
                            "kpxAlertStage": "normal",
                            "renewableSharePct": 11.5,
                            "carbonIntensityGPerKwh": 410.0,
                        },
                    },
                },
            )
            c_grid = next(c for c in rep_rs["checks"] if c["id"] == "climate_power_grid_reserve")
            self.assertEqual(c_grid["status"], expect_status, f"margin={margin}, status={status_label}: {c_grid}")
            if expect_contradiction:
                self.assertIn("status_contradicts_reserve", c_grid["note"])
            else:
                self.assertNotIn("status_contradicts_reserve", c_grid["note"])

    def test_climate_energy_bridge_404_world_brief_dust_and_live_backbone_endpoints(self):
        import asyncio

        token = "ce-tok"
        macro_srv, _, macro_url, state_box = _make_mock_macro_server(expected_token=token)
        mind_srv, _, mind_url, mind_box = _make_mock_mind_server()
        try:
            mc = MacroHttpClient(macro_url, token=token, timeout=3.0)
            ce_200 = mc.get_climate_energy()
            self.assertIsInstance(ce_200, dict)
            self.assertEqual(ce_200["guCount"], 25)
            self.assertEqual(ce_200["sidoCount"], 17)
            self.assertTrue(mc.connected)
            self.assertEqual(mc.errors, 0)

            state_box["climate_404"] = True
            ce_404 = mc.get_climate_energy()
            self.assertIsNone(ce_404)
            self.assertTrue(mc.connected)
            self.assertEqual(mc.errors, 0)
            state_box["climate_404"] = False

            # MacroCoupler sync_step caches macro_state["climateEnergy"] and forwards dust worldBrief intact
            state_box["state"]["climateEnergy"] = ce_200
            state_box["directives"]["worldBrief"] = {
                "gameDay": 5,
                "week": 0,
                "weather": "dust",
                "topNewsKo": "고농도 미세먼지 비상저감조치가 발령되었습니다.",
                "climateEnergy": {
                    "pm25UgM3": 58.2,
                    "pm25BandKo": "나쁨",
                    "outdoorActivityModifier": 0.81,
                    "airQualityAlertActive": True,
                },
            }
            mind_client = MindSocialClient(mind_url, timeout=3.0)
            coupler = MacroCoupler(macro_client=mc, mind_social_client=mind_client)
            coupler.sync_step(
                {"clock": {"hour": 14.0, "weekday": 2, "game_day": 5}, "agents": 500, "activities": {"work": 250, "home": 150, "out": 50, "transit": 50}},
                schedule=DaySchedule(["서울", "부산", "강원"]),
            )
            self.assertIsInstance(coupler.macro_state.get("climateEnergy"), dict)
            self.assertTrue(len(mind_box["briefs"]) >= 1)
            pushed_brief = mind_box["briefs"][-1]
            self.assertEqual(pushed_brief["weather"], "dust")
            self.assertEqual(pushed_brief["climateEnergy"]["pm25BandKo"], "나쁨")

            # MacroCoupler.apply_shock supports fine_dust and cold_wave (and handles 400 without disconnecting)
            r_dust = coupler.apply_shock({"kind": "fine_dust", "region": "서울", "severity": 0.8})
            self.assertTrue(r_dust["ok"])
            r_cold = coupler.apply_shock({"kind": "cold_wave", "region": "all", "severity": 0.7})
            self.assertTrue(r_cold["ok"])
            r_400 = coupler.apply_shock({"kind": "fine_dust", "force_400": True})
            self.assertFalse(r_400["ok"])
            self.assertTrue(mc.connected)

            # In-process BackboneServer HTTP GET /api/climate-energy, WS climate_energy, policy/advise, and Oracle
            from nationsim import backbone as bb_mod, population, regions
            from nationsim.backend import Backend
            from nationsim.clock import WorldClock
            from nationsim.engine import Engine
            from nationsim.server import TileHub

            reg = regions.synthetic(2, 2)
            pop = population.build(reg, 160, seed=19)
            eng = Engine(pop, Backend("numpy"), t_start=8.0 * 3600.0)
            hub = TileHub(eng, WorldClock())
            bsrv = bb_mod.BackboneServer(
                hub,
                token=token,
                macro_url=macro_url,
                minds_url=mind_url,
                oracle_provider="local",
                tick_real_s=0.5,
                idle_tick_s=2.0,
                heartbeat_s=30.0,
                macro_every=60.0,
                social_every=60.0,
                audit_every=60.0,
                calibrate_every=60.0,
                panel_every=60.0,
                log=lambda *a, **k: None,
            )
            port_box: list[int] = []
            ready_evt = threading.Event()

            def _ready(bound_port):
                port_box.append(bound_port)
                ready_evt.set()

            def _runner():
                loop = asyncio.new_event_loop()
                asyncio.set_event_loop(loop)
                try:
                    loop.run_until_complete(bsrv.run("127.0.0.1", 0, ready=_ready))
                finally:
                    loop.close()

            th = threading.Thread(target=_runner, daemon=True)
            th.start()
            self.assertTrue(ready_evt.wait(timeout=5.0))
            bb_port = port_box[0]
            base = f"http://127.0.0.1:{bb_port}"
            auth = {"Authorization": f"Bearer {token}"}
            helper = TestBackboneExperimentAndReflections()
            try:
                c_401, _ = helper._http(f"{base}/api/climate-energy")
                self.assertEqual(c_401, 401)
                c_200, r_200 = helper._http(f"{base}/api/climate-energy", headers=auth)
                self.assertEqual(c_200, 200)
                self.assertTrue(r_200["ok"] and r_200["available"])
                self.assertEqual(r_200["guCount"], 25)
                self.assertEqual(r_200["sidoCount"], 17)
                self.assertTrue(r_200["estimated"])

                bsrv.coupler.macro_state = dict(state_box["state"])
                ws_ce = helper._ws_exchange(bb_port, token, {"climate_energy": 1, "rid": 92})
                self.assertEqual(ws_ce.get("rid"), 92)
                self.assertTrue(ws_ce["climate_energy"]["ok"])
                self.assertEqual(ws_ce["climate_energy"]["guCount"], 25)

                c_pa, r_pa = helper._http(
                    f"{base}/api/policy/advise",
                    method="POST",
                    body={"objective": "climate_energy", "weeks": 4},
                    headers=auth,
                )
                self.assertEqual(c_pa, 200)
                self.assertEqual(r_pa["objective"], "climate_energy")

                c_or, r_or = helper._http(
                    f"{base}/api/oracle",
                    method="POST",
                    body={"prompt": "폭염전력 예비율과 서울 미세먼지 열섬 대책을 비교해 주세요", "scope": "city"},
                    headers=auth,
                )
                self.assertEqual(c_or, 200)
                self.assertIn("기후, 대기질, 전력망 [모형 추정]", r_or["reply"])
                self.assertEqual(r_or["policy_advice"]["objective"], "climate_energy")
                for ch in ("\u2013", "\u2014", "\u00b7"):
                    self.assertNotIn(ch, r_or["reply"])
            finally:
                bsrv.stop()
                th.join(timeout=5.0)
        finally:
            macro_srv.shutdown()
            macro_srv.server_close()
            mind_srv.shutdown()
            mind_srv.server_close()


class TestWave3HousingAndTransitAuditAndBridge(unittest.TestCase):
    def _world_snap(self) -> dict:
        return {
            "agents": 1000,
            "clock": {"hour": 14.0, "weekday": 2, "weekend": False},
            "activities": {"work": 500, "home": 300, "shop": 120, "transit": 80},
        }

    def _valid_housing(self) -> dict:
        return {
            "schema": "koop-housing-credit-live-v1",
            "week": 4,
            "guCount": 25,
            "sidoCount": 17,
            "macro": {"baseRatePct": 3.25, "cpiYoYPct": 2.7},
            "seoul": {
                "jeonseIdx": 0.985,
                "wolseIdx": 1.021,
                "divergencePp": 3.6,
                "conversionRatePct": 4.45,
                "wolseSharePct": 62.1,
                "dsrStressPct": 35.8,
                "highDsrSharePct": 19.8,
                "youthRirPct": 29.4,
                "highestStressGu": "강남구",
                "rateHikeStressActive": False,
                "estimated": True,
            },
            "nation": {
                "jeonseIdx": 0.99,
                "wolseIdx": 1.015,
                "divergencePp": 2.5,
                "conversionRatePct": 4.6,
                "wolseSharePct": 68.1,
                "dsrStressPct": 33.4,
                "highDsrSharePct": 16.6,
                "youthRirPct": 24.0,
                "seoulNonCapitalRirGapPp": 6.5,
                "rateHikeStressActive": False,
                "estimated": True,
            },
            "estimated": True,
        }

    def _valid_transit(self) -> dict:
        return {
            "schema": "koop-transit-logistics-live-v1",
            "week": 4,
            "hubCount": 12,
            "metroStationCount": 305,
            "portClusterCount": 3,
            "portTerminalCount": 7,
            "portIcCount": 31,
            "ktxCorridorCount": 8,
            "regionalRailLineCount": 21,
            "seoul": {
                "peakSubwayCrowdingPct": 141.2,
                "busCrowdingPct": 116.5,
                "transitDelayMin": 3.8,
                "crowdingLevel": "elevated",
                "mostCrowdedHub": "서울역",
                "estimated": True,
            },
            "ports": {
                "throughputIndex": 99.5,
                "dwellDays": 3.2,
                "totalAreaHa": 911,
                "terminalCount": 7,
                "icCount": 31,
                "estimated": True,
            },
            "rail": {
                "ktxReliabilityPct": 96.4,
                "ktxDelayMin": 2.2,
                "corridorCount": 8,
                "regionalLineCount": 21,
                "estimated": True,
            },
            "supplyChain": {
                "resilienceIndex": 97.5,
                "freightCostIndex": 100.5,
                "backlogIndex": 10.4,
                "logisticsAlertLevel": "normal",
                "portDisruptionActive": False,
                "transitStrikeActive": False,
                "estimated": True,
            },
            "estimated": True,
        }

    def test_presence_gated_housing_credit_audit_and_anti_skip(self):
        auditor = RealityAuditor(_RESEARCH_DIR.parent)

        # Absent -> 0 housing_credit checks
        rep_absent = auditor.evaluate(self._world_snap(), macro_state={"week": 1})
        self.assertEqual([c for c in rep_absent["checks"] if c["domain"] == "housing_credit"], [])

        # Valid -> 4 ok checks, zero -0, allow_nan=False, zero banned punctuation
        rep_ok = auditor.evaluate(self._world_snap(), macro_state={"week": 4, "housingCredit": self._valid_housing()})
        hc_checks = {c["id"]: c for c in rep_ok["checks"] if c["domain"] == "housing_credit"}
        self.assertEqual(set(hc_checks.keys()), {
            "housing_jeonse_wolse_bounds",
            "housing_conversion_wolse_shift",
            "housing_dsr_rir_stress",
            "housing_credit_provenance",
        })
        for cid, chk in hc_checks.items():
            self.assertEqual(chk["status"], "ok", f"{cid} should be ok: {chk}")
        wire = json.dumps(rep_ok, ensure_ascii=False, allow_nan=False)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, wire)

        # Non-dict root -> immediate alert provenance check (never silently skipped)
        rep_bad_root = auditor.evaluate(self._world_snap(), macro_state={"week": 4, "housingCredit": "bad"})
        bad_root_checks = [c for c in rep_bad_root["checks"] if c["domain"] == "housing_credit"]
        self.assertEqual(len(bad_root_checks), 1)
        self.assertEqual(bad_root_checks[0]["status"], "alert")

        # Multi-container anti-skip: valid seoul MUST NOT mask corrupt/OOB sibling nation/national or non-dict macro
        hostile = self._valid_housing()
        hostile["nation"]["jeonseIdx"] = 10**5000
        hostile["national"] = {"conversionRatePct": float("nan"), "dsrStressPct": True}
        hostile["macro"] = ["not-a-dict"]
        hostile["guCount"] = 24.5
        hostile["sidoCount"] = True
        hostile["estimated"] = 1
        rep_hostile = auditor.evaluate(self._world_snap(), macro_state={"week": 4, "housingCredit": hostile})
        h_map = {c["id"]: c for c in rep_hostile["checks"] if c["domain"] == "housing_credit"}
        self.assertEqual(h_map["housing_jeonse_wolse_bounds"]["status"], "alert")
        self.assertEqual(h_map["housing_conversion_wolse_shift"]["status"], "alert")
        self.assertEqual(h_map["housing_dsr_rir_stress"]["status"], "alert")
        self.assertEqual(h_map["housing_credit_provenance"]["status"], "alert")
        self.assertIn("invalid_macro_container", h_map["housing_credit_provenance"]["note"])
        self.assertIn("estimated_flag_not_true", h_map["housing_credit_provenance"]["note"])
        self.assertIn("guCount_ne_25", h_map["housing_credit_provenance"]["note"])
        self.assertIn("sidoCount_ne_17", h_map["housing_credit_provenance"]["note"])

        # -0.0 normalization
        neg_zero = self._valid_housing()
        neg_zero["seoul"]["divergencePp"] = -0.0
        neg_zero["seoul"]["jeonseIdx"] = 1.0
        rep_nz = auditor.evaluate(self._world_snap(), macro_state={"week": 4, "housingCredit": neg_zero})
        nz_wire = json.dumps(rep_nz, ensure_ascii=False, allow_nan=False)
        self.assertNotIn("-0.0", nz_wire)

    def test_presence_gated_transit_logistics_audit_and_anti_skip(self):
        auditor = RealityAuditor(_RESEARCH_DIR.parent)

        # Absent -> 0 transit_logistics checks
        rep_absent = auditor.evaluate(self._world_snap(), macro_state={"week": 1})
        self.assertEqual([c for c in rep_absent["checks"] if c["domain"] == "transit_logistics"], [])

        # Valid -> 4 ok checks
        rep_ok = auditor.evaluate(self._world_snap(), macro_state={"week": 4, "transitLogistics": self._valid_transit()})
        tl_checks = {c["id"]: c for c in rep_ok["checks"] if c["domain"] == "transit_logistics"}
        self.assertEqual(set(tl_checks.keys()), {
            "transit_seoul_crowding_bounds",
            "logistics_port_throughput_bounds",
            "logistics_rail_resilience_bounds",
            "transit_logistics_provenance",
        })
        for cid, chk in tl_checks.items():
            self.assertEqual(chk["status"], "ok", f"{cid} should be ok: {chk}")
        # Provenance flags: mixed OSM/rail/curated-hub counts and synthetic crowding proxy must be measured: False
        self.assertIs(tl_checks["transit_logistics_provenance"]["measured"]["measured"], False)
        self.assertIs(tl_checks["transit_logistics_provenance"]["measured"]["seoul_metro_taps_measured"], True)
        self.assertIs(tl_checks["transit_logistics_provenance"]["measured"]["port_and_rail_topology_measured"], False)
        self.assertIs(tl_checks["transit_seoul_crowding_bounds"]["measured"]["measured"], False)
        self.assertIs(tl_checks["transit_seoul_crowding_bounds"]["measured"]["seoul_metro_taps_measured"], True)
        self.assertIs(tl_checks["transit_seoul_crowding_bounds"]["measured"]["crowding_conversion_measured"], False)

        # Non-dict root -> immediate alert with measured: False provenance
        rep_bad_root = auditor.evaluate(self._world_snap(), macro_state={"week": 4, "transitLogistics": [1, 2]})
        bad_root_checks = [c for c in rep_bad_root["checks"] if c["domain"] == "transit_logistics"]
        self.assertEqual(len(bad_root_checks), 1)
        self.assertEqual(bad_root_checks[0]["status"], "alert")
        self.assertIs(bad_root_checks[0]["measured"]["measured"], False)

        # Tier contradictions (crowdingLevel & logisticsAlertLevel), corrupt sibling containers, wrong integer counts
        hostile = self._valid_transit()
        hostile["seoul"]["peakSubwayCrowdingPct"] = 182.0
        hostile["seoul"]["crowdingLevel"] = "normal"  # contradicts >= 170 severe
        hostile["supplyChain"]["resilienceIndex"] = 40.0
        hostile["supplyChain"]["logisticsAlertLevel"] = "normal"  # contradicts < 55 alert
        hostile["national"] = {"throughputIndex": float("inf")}
        hostile["nation"] = "not-a-dict"
        hostile["hubCount"] = 11
        hostile["metroStationCount"] = 304.5
        hostile["portTerminalCount"] = True
        hostile["estimated"] = "true"
        rep_hostile = auditor.evaluate(self._world_snap(), macro_state={"week": 4, "transitLogistics": hostile})
        t_map = {c["id"]: c for c in rep_hostile["checks"] if c["domain"] == "transit_logistics"}
        self.assertEqual(t_map["transit_seoul_crowding_bounds"]["status"], "alert")
        self.assertIn("crowdingLevel_contradicts_pct", t_map["transit_seoul_crowding_bounds"]["note"])
        self.assertEqual(t_map["logistics_port_throughput_bounds"]["status"], "alert")
        self.assertEqual(t_map["logistics_rail_resilience_bounds"]["status"], "alert")
        self.assertIn("logisticsAlertLevel_contradicts_resilience", t_map["logistics_rail_resilience_bounds"]["note"])
        self.assertEqual(t_map["transit_logistics_provenance"]["status"], "alert")
        self.assertIn("invalid_nation_container", t_map["transit_logistics_provenance"]["note"])
        self.assertIn("hubCount_ne_12", t_map["transit_logistics_provenance"]["note"])
        self.assertIn("metroStationCount_ne_305", t_map["transit_logistics_provenance"]["note"])
        self.assertIn("portTerminalCount_ne_7", t_map["transit_logistics_provenance"]["note"])
        self.assertIn("estimated_flag_not_true", t_map["transit_logistics_provenance"]["note"])
        wire = json.dumps(rep_hostile, ensure_ascii=False, allow_nan=False)
        for ch in ("\u2013", "\u2014", "\u00b7"):
            self.assertNotIn(ch, wire)

        # B1 Regression 1: crowdingLevel-only bogus payload must emit transit_seoul_crowding_bounds == alert (never skip)
        rep_crowd_only = auditor.evaluate(
            self._world_snap(),
            macro_state={"transitLogistics": {"estimated": True, "seoul": {"crowdingLevel": "BOGUS_LEVEL"}}},
        )
        crowd_only_map = {c["id"]: c for c in rep_crowd_only["checks"] if c["domain"] == "transit_logistics"}
        self.assertIn("transit_seoul_crowding_bounds", crowd_only_map)
        self.assertEqual(crowd_only_map["transit_seoul_crowding_bounds"]["status"], "alert")
        self.assertIn("invalid_crowdingLevel:seoul", crowd_only_map["transit_seoul_crowding_bounds"]["note"])

        # B1 Regression 2: logisticsAlertLevel-only bogus payload must emit logistics_rail_resilience_bounds == alert (never skip)
        rep_alert_only = auditor.evaluate(
            self._world_snap(),
            macro_state={"transitLogistics": {"estimated": True, "supplyChain": {"logisticsAlertLevel": "BOGUS_ALERT"}}},
        )
        alert_only_map = {c["id"]: c for c in rep_alert_only["checks"] if c["domain"] == "transit_logistics"}
        self.assertIn("logistics_rail_resilience_bounds", alert_only_map)
        self.assertEqual(alert_only_map["logistics_rail_resilience_bounds"]["status"], "alert")
        self.assertIn("invalid_logisticsAlertLevel:supplyChain", alert_only_map["logistics_rail_resilience_bounds"]["note"])

        # B1 Regression 3: cross-container crowdingLevel contradiction (seoul severe vs root normal) -> alert
        cross_crowd = self._valid_transit()
        cross_crowd["seoul"]["peakSubwayCrowdingPct"] = 190.0
        cross_crowd["seoul"]["crowdingLevel"] = "severe"
        cross_crowd["crowdingLevel"] = "normal"
        rep_cross_crowd = auditor.evaluate(self._world_snap(), macro_state={"transitLogistics": cross_crowd})
        cc_map = {c["id"]: c for c in rep_cross_crowd["checks"] if c["domain"] == "transit_logistics"}
        self.assertEqual(cc_map["transit_seoul_crowding_bounds"]["status"], "alert")
        self.assertIn("crowdingLevel_contradicts_pct:root", cc_map["transit_seoul_crowding_bounds"]["note"])

        # B1 Regression 4: cross-container logisticsAlertLevel contradiction (supplyChain alert vs nation normal) -> alert
        cross_alert = self._valid_transit()
        cross_alert["supplyChain"]["resilienceIndex"] = 30.0
        cross_alert["supplyChain"]["logisticsAlertLevel"] = "alert"
        cross_alert["nation"] = {"logisticsAlertLevel": "normal"}
        rep_cross_alert = auditor.evaluate(self._world_snap(), macro_state={"transitLogistics": cross_alert})
        ca_map = {c["id"]: c for c in rep_cross_alert["checks"] if c["domain"] == "transit_logistics"}
        self.assertEqual(ca_map["logistics_rail_resilience_bounds"]["status"], "alert")
        self.assertIn("logisticsAlertLevel_contradicts_resilience:nation", ca_map["logistics_rail_resilience_bounds"]["note"])

        # B1 Regression 5: same-container dual-alias contradiction (resilienceIndex=85.0 vs supplyChainResilienceIndex=30.0) -> alert
        dual_alias = self._valid_transit()
        dual_alias["supplyChain"]["resilienceIndex"] = 85.0
        dual_alias["supplyChain"]["supplyChainResilienceIndex"] = 30.0
        dual_alias["supplyChain"]["logisticsAlertLevel"] = "normal"
        rep_dual = auditor.evaluate(self._world_snap(), macro_state={"transitLogistics": dual_alias})
        da_map = {c["id"]: c for c in rep_dual["checks"] if c["domain"] == "transit_logistics"}
        self.assertEqual(da_map["logistics_rail_resilience_bounds"]["status"], "alert")
        self.assertIn(
            "logisticsAlertLevel_contradicts_resilience:supplyChain:supplyChain.supplyChainResilienceIndex",
            da_map["logistics_rail_resilience_bounds"]["note"],
        )

        # NB-I2-1 Regression: sibling label-only disagreement with ZERO numeric fields -> alert
        rep_crowd_disagree = auditor.evaluate(
            self._world_snap(),
            macro_state={"transitLogistics": {"estimated": True, "seoul": {"crowdingLevel": "normal"}, "crowdingLevel": "severe"}},
        )
        cd_map = {c["id"]: c for c in rep_crowd_disagree["checks"] if c["domain"] == "transit_logistics"}
        self.assertEqual(cd_map["transit_seoul_crowding_bounds"]["status"], "alert")
        self.assertIn("crowdingLevel_sibling_disagreement", cd_map["transit_seoul_crowding_bounds"]["note"])

        rep_alert_disagree = auditor.evaluate(
            self._world_snap(),
            macro_state={"transitLogistics": {"estimated": True, "supplyChain": {"logisticsAlertLevel": "normal"}, "nation": {"logisticsAlertLevel": "alert"}}},
        )
        ad_map = {c["id"]: c for c in rep_alert_disagree["checks"] if c["domain"] == "transit_logistics"}
        self.assertEqual(ad_map["logistics_rail_resilience_bounds"]["status"], "alert")
        self.assertIn("logisticsAlertLevel_sibling_disagreement", ad_map["logistics_rail_resilience_bounds"]["note"])

        # Agreeing sibling labels without numeric fields remain ok
        rep_label_agree = auditor.evaluate(
            self._world_snap(),
            macro_state={
                "transitLogistics": {
                    "estimated": True,
                    "seoul": {"crowdingLevel": "elevated"},
                    "crowdingLevel": "ELEVATED",
                    "supplyChain": {"logisticsAlertLevel": "warning"},
                    "nation": {"logisticsAlertLevel": " warning "},
                }
            },
        )
        ag_map = {c["id"]: c for c in rep_label_agree["checks"] if c["domain"] == "transit_logistics"}
        self.assertEqual(ag_map["transit_seoul_crowding_bounds"]["status"], "ok")
        self.assertEqual(ag_map["logistics_rail_resilience_bounds"]["status"], "ok")

    def test_macro_bridge_housing_and_transit_getters_200_and_404(self):
        mode = {"allow_w3": True, "nan_mode": False, "oversize_mode": False}

        class _Handler(BaseHTTPRequestHandler):
            def log_message(self, fmt, *args):
                return

            def do_GET(self):
                if self.path == "/housing-credit":
                    if mode["nan_mode"]:
                        body = b'{"schema": "koop-housing-credit-live-v1", "x": NaN, "y": Infinity, "estimated": true}'
                        self.send_response(200)
                        self.send_header("Content-Type", "application/json")
                        self.end_headers()
                        self.wfile.write(body)
                        return
                    if not mode["allow_w3"]:
                        self.send_response(404)
                        self.end_headers()
                        return
                    body = json.dumps({"schema": "koop-housing-credit-live-v1", "guCount": 25, "sidoCount": 17, "estimated": True}).encode()
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    self.wfile.write(body)
                    return
                if self.path == "/transit-logistics":
                    if mode["oversize_mode"]:
                        # 4 MiB + 1024 bytes payload exceeding _MAX_HTTP_JSON_BYTES
                        pad = "a" * (4 * 1024 * 1024 + 1024)
                        body = f'{{"schema":"koop-transit-logistics-live-v1","pad":"{pad}","estimated":true}}'.encode("utf-8")
                        self.send_response(200)
                        self.send_header("Content-Type", "application/json")
                        self.end_headers()
                        self.wfile.write(body)
                        return
                    if not mode["allow_w3"]:
                        self.send_response(404)
                        self.end_headers()
                        return
                    body = json.dumps({"schema": "koop-transit-logistics-live-v1", "hubCount": 12, "estimated": True}).encode()
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    self.wfile.write(body)
                    return
                self.send_response(404)
                self.end_headers()

        srv = ThreadingHTTPServer(("127.0.0.1", 0), _Handler)
        th = threading.Thread(target=srv.serve_forever, daemon=True)
        th.start()
        try:
            port = srv.server_address[1]
            client = MacroHttpClient(f"http://127.0.0.1:{port}")
            hc = client.get_housing_credit()
            tl = client.get_transit_logistics()
            self.assertIsNotNone(hc)
            self.assertEqual(hc["guCount"], 25)
            self.assertIsNotNone(tl)
            self.assertEqual(tl["hubCount"], 12)
            self.assertTrue(client.connected)
            self.assertEqual(client.errors, 0)

            # optional_404=True must preserve connected=True and errors=0 on older macro-service
            mode["allow_w3"] = False
            self.assertIsNone(client.get_housing_credit())
            self.assertIsNone(client.get_transit_logistics())
            self.assertTrue(client.connected)
            self.assertEqual(client.errors, 0)

            # NB1: non-standard NaN/Infinity JSON constants must be rejected without raising
            mode["allow_w3"] = True
            mode["nan_mode"] = True
            self.assertIsNone(client.get_housing_credit())
            self.assertFalse(client.connected)
            self.assertEqual(client.errors, 1)
            mode["nan_mode"] = False

            # NB1: oversized (> 4 MiB) HTTP response must be rejected without raising
            mode["oversize_mode"] = True
            self.assertIsNone(client.get_transit_logistics())
            self.assertFalse(client.connected)
            self.assertEqual(client.errors, 2)
            mode["oversize_mode"] = False
        finally:
            srv.shutdown()
            srv.server_close()


class TestPunctuationHygiene(unittest.TestCase):
    def test_no_forbidden_unicode_punctuation(self):
        forbidden = ("\u2014", "\u2013", "\u00b7")
        nationsim_dir = _RESEARCH_DIR / "nationsim"
        targets = [
            nationsim_dir / "sim_audit.py",
            nationsim_dir / "macro_bridge.py",
            nationsim_dir / "backbone.py",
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
