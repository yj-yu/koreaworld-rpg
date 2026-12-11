from nationsim.clock import WorldClock


def test_default_rate_90s_per_hour():
    c = WorldClock()
    assert c.real_ms_per_game_second == 25.0
    g = c.at(90_000)
    assert g.day == 0 and abs(g.hour - 1.0) < 1e-12
    g = c.at(36 * 60 * 1000)  # 36 real minutes = one game day
    assert g.day == 1 and g.hour == 0.0 and g.weekday == 1


def test_origin_weekday_negative_and_roundtrip():
    c = WorldClock(origin_utc_ms=1_700_000_000_000, origin_weekday=5)
    assert c.at(1_700_000_000_000).weekend
    g = c.at(1_700_000_000_000 - 1)
    assert g.day == -1 and g.weekday == 4 and 23.99 < g.hour < 24.0
    for gs in (0.0, 12345.5, 86400.0 * 3 + 7):
        assert abs(c.game_seconds(c.utc_ms(gs)) - gs) < 1e-6


def test_rate_configurable_and_timezone_free(monkeypatch):
    monkeypatch.setenv("TZ", "America/New_York")
    c = WorldClock(real_seconds_per_game_hour=3600.0)
    g = c.at(3_600_000 * 30)
    assert g.day == 1 and abs(g.hour - 6.0) < 1e-12 and abs(g.seconds_of_day - 6 * 3600) < 1e-6
