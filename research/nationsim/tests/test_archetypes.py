import json
from pathlib import Path

import numpy as np
import pytest

from nationsim.archetypes import (C, K, USED, ArchetypeBrain, Context, LLMArchetypeBrain, WORKER, CHILD, RETIREE,
                                  N_VARIANTS, BOUNDS, FACTORS, factors_to_row, parse_reply, validate_factors,
                                  validate_row, weather_for_day, weather_venue_factor, precip_dose, cold_dose)


def test_rule_table_shape_bounds_and_context():
    b = ArchetypeBrain()
    wd = b.table(Context(0))
    we = b.table(Context(6))
    rain = b.table(Context(0, "rain"))
    cold = b.table(Context(0, "cold"))
    fest = b.table(Context(4, "clear", "festival"))
    assert wd.shape == (K, len(C)) and wd.dtype == np.float32
    for name, (lo, hi) in BOUNDS.items():
        assert (wd[:, C[name]] >= lo - 1e-6).all() and (wd[:, C[name]] <= hi + 1e-6).all()
    w = WORKER * N_VARIANTS
    assert we[w, C["commute_p"]] < 0.2 < wd[w, C["commute_p"]]
    assert rain[w, C["evening_p"]] < cold[w, C["evening_p"]] < wd[w, C["evening_p"]] < fest[w, C["evening_p"]]
    # Empirical weather calibration (Seoul Dec 2026 OA-22784): child > worker > retiree sensitivity,
    # bad weather shrinks outdoor leisure radius while expanding indoor shopping radius.
    assert wd[CHILD * N_VARIANTS, C["weather_sens"]] > wd[w, C["weather_sens"]] > wd[RETIREE * N_VARIANTS, C["weather_sens"]]
    assert cold[w, C["leisure_radius_m"]] < wd[w, C["leisure_radius_m"]]
    assert cold[w, C["shop_radius_m"]] > wd[w, C["shop_radius_m"]]
    assert weather_venue_factor("cold", "indoor_hub") > 1.0 > weather_venue_factor("cold", "tourist_district")
    assert weather_venue_factor("rain", "heritage") < weather_venue_factor("rain", "indoor_hub") < 1.0
    assert weather_for_day(1, 5) == weather_for_day(1, 5)


def test_continuous_dose_response_and_weekday_interaction():
    b = ArchetypeBrain()
    w = WORKER * N_VARIANTS
    # Continuous Hill precipitation dose-response increases monotonically and saturates smoothly
    assert precip_dose(0.0) == 0.0
    assert 0.2 < precip_dose(1.0) < precip_dose(5.0) < precip_dose(20.0) < precip_dose(50.0) <= 1.01
    # Acclimatized winter cold threshold: 0 C / +1 C mild winter days trigger zero cold damp; -8.7 C reaches 1.0
    assert cold_dose(1.0) == 0.0 and cold_dose(-2.0) == 0.0
    assert 0.0 < cold_dose(-5.0) < cold_dose(-8.7) <= 1.01

    # Weekday commute anchoring vs weekend discretionary elasticity at identical rainfall
    wd_clear = b.table(Context(2, "clear"))[w, C["outing_p"]]
    wd_rain = b.table(Context(2, "rain", precip_mm=20.0))[w, C["outing_p"]]
    we_clear = b.table(Context(5, "clear"))[w, C["outing_p"]]
    we_rain = b.table(Context(5, "rain", precip_mm=20.0))[w, C["outing_p"]]
    wd_drop = (wd_clear - wd_rain) / wd_clear
    we_drop = (we_clear - we_rain) / we_clear
    assert 0.0 < wd_drop < we_drop * 0.45

    # Mild winter temperature (+0.5 C) with temp_c passed produces zero cold damping
    we_mild = b.table(Context(5, "cold", temp_c=0.5))[w, C["outing_p"]]
    we_severe = b.table(Context(5, "cold", temp_c=-8.7))[w, C["outing_p"]]
    assert np.isclose(we_mild, we_clear, atol=1e-6) and we_severe < we_clear

    # Venue factor supports weekday/weekend interaction and continuous rainfall/temperature
    assert weather_venue_factor("rain", "heritage", weekday=5, precip_mm=50.0) < weather_venue_factor("rain", "heritage", weekday=5, precip_mm=2.0) < 1.0
    assert weather_venue_factor("rain", "heritage", weekday=5, precip_mm=20.0) < weather_venue_factor("rain", "heritage", weekday=2, precip_mm=20.0) < 1.0
    assert weather_venue_factor("cold", "indoor_hub", weekday=5, temp_c=-8.7) > weather_venue_factor("cold", "indoor_hub", weekday=2, temp_c=-8.7) > 1.0
    assert weather_venue_factor("cold", "heritage", weekday=5, temp_c=0.5) == 1.0
    # Discrete context key unchanged when precip_mm and temp_c are None
    assert Context(2, "rain").key == "2|rain|"
    assert Context(2, "rain", precip_mm=15.0).key == "2|rain||p=15.0"


def test_llm_brain_disabled_without_env(monkeypatch, tmp_path):
    monkeypatch.delenv("NSIM_LLM_BASE_URL", raising=False)
    b = LLMArchetypeBrain(cache_dir=tmp_path, transport=lambda *a: (_ for _ in ()).throw(AssertionError("network")))
    assert not b.enabled
    assert np.array_equal(b.table(Context(0)), ArchetypeBrain().table(Context(0)))


def _factors(**over):
    d = {"reason": "test", **{k: (1.0 if k.endswith("factor") else 0.0) for k in FACTORS}}
    d.update(over)
    return json.dumps(d)


def test_llm_brain_cache_and_clamp(tmp_path):
    calls = []

    def fake(url, payload, headers):
        calls.append(url)
        assert payload["messages"][0]["role"] == "system"
        return {"choices": [{"message": {"content": "```json\n" + _factors(evening_factor=50.0, commute_factor=0.0,
                                                                            outing_factor="x") + "\n```"}}]}

    ctx = Context(2, "rain")
    rule = ArchetypeBrain().table(ctx)
    b = LLMArchetypeBrain(cache_dir=tmp_path, base_url="http://fake/v1", model="m", transport=fake)
    t = b.table(ctx)
    assert len(calls) == USED and calls[0] == "http://fake/v1/chat/completions"
    lo, hi = BOUNDS["evening_p"]
    assert (t[:USED, C["evening_p"]] <= np.minimum(hi, rule[:USED, C["evening_p"]] + 0.35 * (hi - lo)) + 1e-6).all()
    assert (t[:USED, C["evening_p"]] > rule[:USED, C["evening_p"]]).any()          # moved, inside trust region
    w = WORKER * N_VARIANTS
    assert t[w, C["commute_p"]] < rule[w, C["commute_p"]]                          # commute factor 0, trust bound
    rep = b.report[f"{ctx.key}/worker/standard"]
    assert rep["clamped"] == ["evening_factor"] and rep["invalid"] == ["outing_factor"]
    assert np.array_equal(t[USED:], rule[USED:])                                    # spare rows: rule
    for name, (lo, hi) in BOUNDS.items():
        assert (t[:, C[name]] >= lo - 1e-6).all() and (t[:, C[name]] <= hi + 1e-6).all()
    b2 = LLMArchetypeBrain(cache_dir=tmp_path, base_url="http://fake/v1", model="m", transport=fake)
    assert np.array_equal(b2.table(ctx), t) and len(calls) == USED  # served from disk cache
    ro = LLMArchetypeBrain(cache_path=tmp_path / "llm_cache.json", read_only=True)
    assert ro.enabled and np.array_equal(ro.table(ctx), t)
    assert json.loads((tmp_path / "llm_cache.json").read_text())["generated"] is True


def test_llm_brain_failure_falls_back(tmp_path):
    def broken(url, payload, headers):
        raise OSError("down")

    b = LLMArchetypeBrain(cache_dir=tmp_path, base_url="http://fake/v1", transport=broken)
    assert np.array_equal(b.table(Context(1)), ArchetypeBrain().table(Context(1)))
    assert not list(tmp_path.iterdir())

    class Garbage:
        name = "stub"

        def complete_many(self, batch):
            return ["no json here", None, '{"dep_mean_h": "early"}'] + ["{}"] * (len(batch) - 3)

    g = LLMArchetypeBrain(cache_dir=tmp_path, backend=Garbage())
    assert np.array_equal(g.table(Context(6, "snow")), ArchetypeBrain().table(Context(6, "snow")))
    assert not list(tmp_path.iterdir())


def test_parse_and_validate():
    assert parse_reply('Here: {"a": {"b": 1}, "c": 2} trailing') == {"a": {"b": 1}, "c": 2}
    assert parse_reply("{broken") is None and parse_reply(None) is None
    f, rep = validate_factors({"commute_factor": -1, "speed_factor": True, "evening_factor": 2.0})
    assert f is None and rep["valid"] == 2
    f, _ = validate_factors(json.loads(_factors(commute_factor=-1)))
    assert f["commute_factor"] == 0.0
    assert np.array_equal(factors_to_row(json.loads(_factors()), ArchetypeBrain()._base[3]),
                          ArchetypeBrain()._base[3].astype(np.float64))
    rule = ArchetypeBrain().table(Context(0))[0]
    row, rep = validate_row({**{c: float(rule[C[c]]) for c in C}, "commute_p": float("nan"), "speed_scale": 99.0},
                            rule)
    assert row is not None and "speed_scale" in rep["clamped"] and rep["valid"] == len(C) - 1
    assert row[C["commute_p"]] == rule[C["commute_p"]]


def test_example_cache_serves_three_contexts_without_model():
    path = Path(__file__).resolve().parents[1] / "data" / "llm_archetypes_example.json"
    if not path.exists():
        pytest.skip("example cache not generated")
    data = json.loads(path.read_text())
    assert data["generated"] is True
    b = LLMArchetypeBrain(cache_path=path, read_only=True)
    ctxs = {e["context"] for e in data["entries"].values()}
    assert len(ctxs) >= 3
    by_key = {}
    for e in data["entries"].values():
        by_key.setdefault(e["context"], 0)
        by_key[e["context"]] += 1
    for key in ctxs:
        parts = key.split("|")
        ctx = Context(int(parts[0]), parts[1], parts[2], *(parts[3:5] if len(parts) > 3 else ()))
        t = b.table(ctx)
        for name, (lo, hi) in BOUNDS.items():
            assert (t[:, C[name]] >= lo - 1e-6).all() and (t[:, C[name]] <= hi + 1e-6).all()
        assert by_key[key] >= USED * 0.8
    assert b.calls == 0
