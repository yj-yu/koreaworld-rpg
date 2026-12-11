"""Authoritative world clock: UTC epoch milliseconds -> game time.

The game runs 90 real seconds per game hour (a game day lasts 36 real minutes). The mapping never uses the
local time zone: input is always UTC epoch milliseconds (time.time() * 1000 on the server, Date.now() in the
browser), so every server and client derives the same game time.

game_seconds = (utc_ms - origin_utc_ms) / real_ms_per_game_second
real_ms_per_game_second = real_seconds_per_game_hour * 1000 / 3600   (25 ms by default)
game_day = floor(game_seconds / 86400), game_hour = (game_seconds mod 86400) / 3600
weekday = (origin_weekday + game_day) mod 7, Monday = 0 ... Sunday = 6

Calendar (optional): with origin_date set (ISO "YYYY-MM-DD"), game day d is the calendar date origin_date + d days
(one game day = one calendar day, proleptic Gregorian), and the weekday is that date's weekday (origin_weekday
is then ignored). Without origin_date (default) nothing changes and GameTime.date is None.
"""
from __future__ import annotations

import datetime as _dt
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
    date: _dt.date | None = None   # calendar date of the game day (only with WorldClock.origin_date)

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
    origin_weekday: int = 0      # weekday of game day 0 (0 = Monday); ignored when origin_date is set
    origin_date: str = ""        # optional ISO calendar date of game day 0 ("" = no calendar)

    @property
    def date0(self) -> _dt.date | None:
        return _dt.date.fromisoformat(self.origin_date) if self.origin_date else None

    @property
    def weekday0(self) -> int:
        d0 = self.date0
        return self.origin_weekday if d0 is None else d0.weekday()

    def date_of_day(self, day: int) -> _dt.date | None:
        """Calendar date of a game day (None without origin_date)."""
        d0 = self.date0
        return None if d0 is None else d0 + _dt.timedelta(days=int(day))

    def day_of_date(self, date) -> int:
        """Game day index of a calendar date (date or ISO string); needs origin_date."""
        d0 = self.date0
        if d0 is None:
            raise ValueError("WorldClock has no origin_date")
        if isinstance(date, str):
            date = _dt.date.fromisoformat(date)
        return (date - d0).days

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
        return GameTime(game_s, day, hour, (self.weekday0 + day) % 7, self.date_of_day(day))

    def weekday_of_day(self, day: int) -> int:
        return (self.weekday0 + day) % 7

    def now(self) -> GameTime:
        return self.at(time.time() * 1000.0)
