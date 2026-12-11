"""Authoritative world clock: UTC epoch milliseconds -> game time.

The game runs 90 real seconds per game hour (a game day lasts 36 real minutes). The mapping never uses the
local time zone: input is always UTC epoch milliseconds (time.time() * 1000 on the server, Date.now() in the
browser), so every server and client derives the same game time.

game_seconds = (utc_ms - origin_utc_ms) / real_ms_per_game_second
real_ms_per_game_second = real_seconds_per_game_hour * 1000 / 3600   (25 ms by default)
game_day = floor(game_seconds / 86400), game_hour = (game_seconds mod 86400) / 3600
weekday = (origin_weekday + game_day) mod 7, Monday = 0 ... Sunday = 6
"""
from __future__ import annotations

import math
import time
from dataclasses import dataclass

DAY_S = 86400.0
WEEKDAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")


@dataclass(frozen=True)
class GameTime:
    game_s: float      # absolute game seconds since the clock origin
    day: int           # game day index (may be negative before the origin)
    hour: float        # [0, 24)
    weekday: int       # 0 = Monday

    @property
    def weekend(self) -> bool:
        return self.weekday >= 5

    @property
    def seconds_of_day(self) -> float:
        return self.game_s - self.day * DAY_S


@dataclass(frozen=True)
class WorldClock:
    real_seconds_per_game_hour: float = 90.0
    origin_utc_ms: int = 0       # UTC epoch ms at which game time is day 0, 00:00
    origin_weekday: int = 0      # weekday of game day 0 (0 = Monday)

    @property
    def real_ms_per_game_second(self) -> float:
        return self.real_seconds_per_game_hour * 1000.0 / 3600.0

    def game_seconds(self, utc_ms: float) -> float:
        return (utc_ms - self.origin_utc_ms) / self.real_ms_per_game_second

    def utc_ms(self, game_s: float) -> float:
        return self.origin_utc_ms + game_s * self.real_ms_per_game_second

    def at(self, utc_ms: float) -> GameTime:
        return self.from_game_seconds(self.game_seconds(utc_ms))

    def from_game_seconds(self, game_s: float) -> GameTime:
        day = math.floor(game_s / DAY_S)
        hour = (game_s - day * DAY_S) / 3600.0
        return GameTime(game_s, day, hour, (self.origin_weekday + day) % 7)

    def weekday_of_day(self, day: int) -> int:
        return (self.origin_weekday + day) % 7

    def now(self) -> GameTime:
        return self.at(time.time() * 1000.0)
