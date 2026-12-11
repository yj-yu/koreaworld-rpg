import json

import numpy as np

from nationsim.archetypes import (C, K, ArchetypeBrain, Context, LLMArchetypeBrain, WORKER, N_VARIANTS, BOUNDS,
                                  weather_for_day)


def test_rule_table_shape_bounds_and_context():
    b = ArchetypeBrain()
    wd = b.table(Context(0))
    we = b.table(Context(6))
    rain = b.table(Context(0, "rain"))
    fest = b.table(Context(4, "clear", "festival"))
    assert wd.shape == (K, len(C)) and wd.dtype == np.float32
    for name, (lo, hi) in BOUNDS.items():
        assert (wd[:, C[name]] >= lo - 1e-6).all() and (wd[:, C[name]] <= hi + 1e-6).all()
    w = WORKER * N_VARIANTS
    assert we[w, C["commute_p"]] < 0.2 < wd[w, C["commute_p"]]
    assert rain[w, C["evening_p"]] < wd[w, C["evening_p"]] < fest[w, C["evening_p"]]
    assert weather_for_day(1, 5) == weather_for_day(1, 5)


def test_llm_brain_disabled_without_env(monkeypatch, tmp_path):
    monkeypatch.delenv("NSIM_LLM_BASE_URL", raising=False)
    b = LLMArchetypeBrain(cache_dir=tmp_path, transport=lambda *a: (_ for _ in ()).throw(AssertionError("network")))
    assert not b.enabled
    assert np.array_equal(b.table(Context(0)), ArchetypeBrain().table(Context(0)))


def test_llm_brain_cache_and_clamp(tmp_path):
    calls = []

    def fake(url, payload, headers):
        calls.append(url)
        return {"choices": [{"message": {"content": json.dumps({"evening_p": 5.0, "dep_mean_h": 7.0})}}]}

    b = LLMArchetypeBrain(cache_dir=tmp_path, base_url="http://fake/v1", model="m", transport=fake)
    t = b.table(Context(2, "rain"))
    assert len(calls) == K and calls[0] == "http://fake/v1/chat/completions"
    assert (t[:, C["evening_p"]] == 1.0).all() and (t[:, C["dep_mean_h"]] == 7.0).all()
    b2 = LLMArchetypeBrain(cache_dir=tmp_path, base_url="http://fake/v1", model="m", transport=fake)
    assert np.array_equal(b2.table(Context(2, "rain")), t) and len(calls) == K  # served from disk cache


def test_llm_brain_failure_falls_back(tmp_path):
    def broken(url, payload, headers):
        raise OSError("down")

    b = LLMArchetypeBrain(cache_dir=tmp_path, base_url="http://fake/v1", transport=broken)
    assert np.array_equal(b.table(Context(1)), ArchetypeBrain().table(Context(1)))
    assert not list(tmp_path.iterdir())
