"""Opt-in, single-writer community clock and bounded observation inbox.

Only the simulation advances time. A receipt is an untrusted observation, never
an instruction to mutate a person, account or calendar. Nothing here reads a save.
"""
from __future__ import annotations

import datetime as dt
from dataclasses import dataclass
import json
import math
from pathlib import Path
import re
import sqlite3
import threading
import time
import uuid

from nationsim.clock import WorldClock
from nationsim.plans import ACT_NAMES

WORLD = "seoulworld-rpg"
VERSION = 1
SLOT_S = 900
DAY = 86400 // SLOT_S
# The engine reserves tomorrow's first departure as soon as a citizen gets
# home today. Seal day D at 18:00 on D-2, before even the earliest reservation.
LEAD = DAY + DAY // 4
HORIZON = 28 * DAY
WEEK = 7 * DAY
KEEP_WEEKS = 52
MAX_BATCH = 8
MAX_PER_SLOT = 512
AREAS = frozenset("서울 부산 대구 인천 광주 대전 울산 세종 경기 강원 충북 충남 전북 전남 경북 경남 제주".split())
KINDS = ("meal", "meet", "walk")
ID = re.compile(r"[0-9a-f]{32}")


@dataclass(frozen=True)
class ServedClock(WorldClock):
    """Stay still during model initialization. Wall clock corrections never advance a running world."""
    played: float = 0.0
    anchor: float | None = None

    def now(self):
        elapsed = time.monotonic() - self.anchor if self.anchor is not None else 0.0
        return self.from_game_seconds(self.played + elapsed * 1000 / self.real_ms_per_game_second)


class SharedWorld:
    """One private directory per world. Keep the writer off the socket thread."""

    def __init__(self, state_dir, config, *, hour_s=3600, now_ms=None):
        if not state_dir or type(hour_s) is not int or not 1 <= hour_s <= 3600:
            raise ValueError("shared world needs --state-dir and a 1..3600 second hour")
        root = Path(state_dir)
        root.mkdir(parents=True, exist_ok=True)
        path = root / "community.sqlite3"
        if not path.exists() and any((root / f).exists() for f in ("backbone-state.json", "minds-state.json")):
            raise ValueError("use a fresh --state-dir for a new shared world")
        self._lock = threading.Lock()
        self._db = sqlite3.connect(path, timeout=0.5, check_same_thread=False, isolation_level="IMMEDIATE")
        db = self._db
        try:
            db.execute("PRAGMA locking_mode=EXCLUSIVE")
            db.execute("PRAGMA synchronous=FULL")
            db.execute("BEGIN EXCLUSIVE")
            with db:
                version = db.execute("PRAGMA user_version").fetchone()[0]
                signature = json.dumps([WORLD, config, hour_s], sort_keys=True)
                if version == 0:
                    if db.execute("SELECT 1 FROM sqlite_master").fetchone():
                        raise ValueError("unrecognized shared world")
                    stamp = time.time() if now_ms is None else now_ms / 1000
                    kst = dt.datetime.fromtimestamp(stamp, dt.timezone(dt.timedelta(hours=9)))
                    seconds = kst.hour * 3600 + kst.minute * 60 + kst.second
                    db.execute("CREATE TABLE world (instance TEXT PRIMARY KEY, config TEXT, origin TEXT, played REAL)")
                    db.execute("INSERT INTO world VALUES (?,?,?,?)",
                               (uuid.uuid4().hex, signature, kst.date().isoformat(), seconds))
                    db.execute("CREATE TABLE receipts (id TEXT PRIMARY KEY, base INTEGER, area TEXT, kind TEXT, slot INTEGER)")
                    db.execute("CREATE INDEX by_slot ON receipts(slot)")
                    db.execute("CREATE TABLE samples (slot INTEGER PRIMARY KEY, home REAL, work REAL, school REAL,"
                               " shop REAL, leisure REAL, transit REAL)")
                    db.execute(f"PRAGMA user_version={VERSION}")
                elif version != VERSION:
                    raise ValueError("unsupported shared world schema")
                self.instance, saved_config, origin, played = db.execute("SELECT * FROM world").fetchone()
                if saved_config != signature or not ID.fullmatch(self.instance):
                    raise ValueError("shared world configuration changed, choose a new --state-dir")
                self._played = float(played)
                self._rev = math.floor(self._played / SLOT_S)
                # The economy can be offline while the population keeps running.
                # Only a bounded aggregate leaves the activity sampler.
                db.execute("CREATE TABLE IF NOT EXISTS weeks (slot INTEGER PRIMARY KEY, summary TEXT)")
                db.execute("CREATE TABLE IF NOT EXISTS outlook (day INTEGER PRIMARY KEY, jobs TEXT)")
                db.execute("CREATE TABLE IF NOT EXISTS latest_jobs (id INTEGER PRIMARY KEY CHECK(id=1),"
                           " instance TEXT, slot INTEGER, jobs TEXT)")
                self._latest_jobs = db.execute("SELECT slot,jobs FROM latest_jobs WHERE instance=?",
                                               (self.instance,)).fetchone()
                self.weeks = {k: json.loads(v) for k, v in db.execute("SELECT slot,summary FROM weeks")}
                self._areas = self._summarize(self._rev)
                self.plans = self._read_plans(self._rev)
                self.window = self._activity_window()
            # Re-anchor epoch to the saved simulation second, never to last shutdown UTC.
            start = time.time() * 1000 if now_ms is None else now_ms
            self.clock = ServedClock(real_seconds_per_game_hour=hour_s, origin_date=origin,
                                     origin_utc_ms=round(start - self._played * hour_s / 3.6), played=self._played)
        except BaseException:
            db.close()
            raise

    def start_clock(self):
        hour_s = self.clock.real_seconds_per_game_hour
        self.clock = ServedClock(real_seconds_per_game_hour=hour_s, origin_date=self.clock.origin_date,
                                 origin_utc_ms=round(time.time() * 1000 - self._played * hour_s / 3.6),
                                 played=self._played, anchor=time.monotonic())
        return self.clock

    def close(self):
        with self._lock:
            self._db.close()

    def _summarize(self, rev):
        # One closed seven-day window. Re-reading it is idempotent.
        rows = self._db.execute(
            "SELECT area, kind, COUNT(*) FROM receipts WHERE slot > ? AND slot <= ? GROUP BY area,kind",
            (rev - 7 * DAY, rev),
        )
        result = {}
        for area, kind, n in rows:
            # A dimensionless model input with diminishing returns, never a head count.
            result.setdefault(area, {})[kind] = round(100 * n / (24 + n))
        return result

    def snapshot(self):
        with self._lock:
            return {"v": VERSION, "world": WORLD, "instance": self.instance, "rev": self._rev,
                    "gameS": round(self._played, 3), "msPerS": self.clock.real_ms_per_game_second,
                    "weekday0": self.clock.weekday0, "date0": self.clock.origin_date,
                    "areas": {a: dict(values) for a, values in self._areas.items()}}

    def _new_jobs(self, rev, macro):
        """Keep one verified regional summary, independent of HTTP availability at 18:00."""
        week = rev // WEEK
        if (week < 1 or not isinstance(macro, dict)
                or type(macro.get("week")) is not int or macro["week"] != week):
            return
        frame, nation = macro.get("served"), macro.get("nation")
        if (not isinstance(frame, dict) or frame.get("instance") != self.instance
                or type(frame.get("v")) is not int or frame["v"] != VERSION
                or type(frame.get("rev")) is not int or not week * WEEK <= frame["rev"] <= rev
                or (self._latest_jobs and frame["rev"] <= self._latest_jobs[0])
                or not isinstance(nation, dict) or type(nation.get("week")) is not int or nation["week"] != week):
            return
        rows = nation.get("sido")
        if not isinstance(rows, list) or len(rows) > len(AREAS):
            return
        jobs = {}
        for row in rows:
            if not isinstance(row, dict):
                continue
            area, pct = row.get("short"), row.get("jobsChangePct")
            if (isinstance(area, str) and area in AREAS and type(pct) in (float, int)
                    and -100 <= pct <= 100 and area not in jobs):
                jobs[area] = pct
        if jobs:
            return frame["rev"], json.dumps(jobs)

    def _seal_jobs(self, rev, incoming):
        """Only use the last valid result from this economic week before the cutoff."""
        day = (rev + LEAD) // DAY
        cutoff = day * DAY - LEAD
        self._db.execute("DELETE FROM outlook WHERE day < ?", (day - 3,))
        # A report dated exactly 18:00 is for tomorrow's cutoff. Do not let
        # it displace the previous result when both arrive on the same tick.
        source = incoming if incoming and incoming[0] < cutoff else self._latest_jobs
        if source and cutoff // WEEK * WEEK <= source[0] < cutoff:
            self._db.execute("INSERT INTO outlook VALUES (?,?)", (day, source[1]))

    def _read_plans(self, rev):
        # make_plan can revisit an earlier plan day after a restart. Never
        # retime a segment already in flight with observations from the future.
        last = (rev + LEAD) // DAY
        plans = {}
        outlook = dict(self._db.execute("SELECT day,jobs FROM outlook WHERE day BETWEEN ? AND ?", (last - 3, last)))
        for day in range(max(2, last - 3), last + 1):
            mix = self._summarize(day * DAY - LEAD)
            if day in outlook:
                for area, pct in json.loads(outlook[day]).items():
                    if pct:
                        mix.setdefault(area, {})["jobsChangePct"] = pct
            if mix:
                plans[day] = mix
        return plans

    def _activity_window(self, end=None):
        end = self._rev if end is None else end
        row = self._db.execute("SELECT COUNT(*), AVG(home), AVG(work), AVG(school), AVG(shop),"
                               " AVG(leisure), AVG(transit) FROM samples WHERE slot > ? AND slot <= ?",
                               (end - WEEK, end)).fetchone()
        if row[0]:
            return {"samples": row[0], "activities": dict(zip(ACT_NAMES, row[1:]))}
        return None

    def due(self, game_s):
        return game_s >= (self._rev + 1) * SLOT_S or game_s - self._played >= 15 * 1000 / self.clock.real_ms_per_game_second

    def advance(self, game_s, activities=None, *, sentiment=None, macro=None):
        """Persist a completed tick. Publish a new window only after commit."""
        if not math.isfinite(game_s) or game_s < 0:
            raise ValueError("invalid game time")
        with self._lock:
            if game_s <= self._played:
                return False
            rev = math.floor(game_s / SLOT_S)
            changed = rev != self._rev
            seal = (rev + LEAD) // DAY != (self._rev + LEAD) // DAY
            closed = rev // WEEK != self._rev // WEEK
            incoming = self._new_jobs(rev, macro)
            with self._db as db:
                db.execute("UPDATE world SET played=?", (game_s,))
                if incoming:
                    db.execute("INSERT OR REPLACE INTO latest_jobs VALUES (1,?,?,?)", (self.instance, *incoming))
                if changed:
                    # Expired bases cannot be submitted again, even after compaction.
                    db.execute("DELETE FROM receipts WHERE slot < ?", (rev - HORIZON,))
                    areas = self._summarize(rev)
                    if seal:
                        self._seal_jobs(rev, incoming)
                        plans = self._read_plans(rev)
                    # Sample the server population once per observed slot.
                    # Missing intervals stay missing. Players cannot set these counts.
                    if activities:
                        counts = [activities[k] for k in ACT_NAMES]
                        total = sum(counts)
                        if total > 0:
                            db.execute("INSERT INTO samples VALUES (?,?,?,?,?,?,?)",
                                       (rev, *(n / total for n in counts)))
                    if closed:
                        # Seal before pruning. A tick just after midnight belongs to
                        # the next week. Never synthesize unobserved time slots.
                        end = (self._rev // WEEK + 1) * WEEK
                        cutoff = (rev // WEEK - KEEP_WEEKS) * WEEK
                        weeks = {k: v for k, v in self.weeks.items() if k > cutoff}
                        db.execute("DELETE FROM weeks WHERE slot <= ?", (cutoff,))
                        week = self._activity_window(end)
                        if week and end > cutoff:
                            if isinstance(sentiment, dict):
                                week["sentiment"] = {
                                    k: v for k in ("meanMood", "stressRate", "lonelyRate", "sampleCount")
                                    if type(v := sentiment.get(k)) in (float, int) and math.isfinite(v)
                                }
                            weeks[end] = week
                            db.execute("INSERT INTO weeks VALUES (?,?)", (end, json.dumps(week)))
                    db.execute("DELETE FROM samples WHERE slot <= ?", (rev - WEEK,))
                    window = self._activity_window(rev)
            if incoming:
                self._latest_jobs = incoming
            if changed:
                if closed:
                    self.weeks = weeks
                self._rev, self._areas, self.window = rev, areas, window
                if seal:
                    self.plans = plans
            self._played = game_s
            return changed

    @staticmethod
    def _valid(e):
        return (isinstance(e, dict) and e.keys() == {"id", "base", "area", "kind"}
                and isinstance(e["id"], str) and ID.fullmatch(e["id"])
                and type(e["base"]) is int and 0 <= e["base"] <= 2**53 - 1
                and isinstance(e["area"], str) and e["area"] in AREAS and e["kind"] in KINDS)

    def receive(self, msg):
        """Atomic receipt ledger. Only acknowledged IDs can leave an outbox."""
        if (not isinstance(msg, dict) or msg.keys() != {"v", "instance", "events"}
                or type(msg["v"]) is not int or msg["v"] != VERSION or msg["instance"] != self.instance):
            return {"ok": False, "error": "world"}
        events = msg["events"]
        if not (isinstance(events, list) and 1 <= len(events) <= MAX_BATCH and all(map(self._valid, events))
                and len({e["id"] for e in events}) == len(events)):
            return {"ok": False, "error": "schema"}
        ack, refused = [], {}
        with self._lock, self._db as db:
            due = self._rev + 1
            remaining = MAX_PER_SLOT - db.execute("SELECT COUNT(*) FROM receipts WHERE slot=?", (due,)).fetchone()[0]
            for e in events:
                rid, base = e["id"], e["base"]
                fields = (base, e["area"], e["kind"])
                old = db.execute("SELECT base,area,kind FROM receipts WHERE id=?", (rid,)).fetchone()
                if old is not None:
                    if fields == old:
                        ack.append(rid)
                    else:
                        refused[rid] = "conflict"
                elif base < self._rev - HORIZON:
                    refused[rid] = "expired"
                elif base > self._rev:
                    refused[rid] = "future"
                elif remaining > 0:
                    db.execute("INSERT INTO receipts VALUES (?,?,?,?,?)", (rid, *fields, due))
                    remaining -= 1
                    ack.append(rid)
                # Omitted IDs are deferred until a later revision when full.
            result = {"ok": True, "instance": self.instance, "rev": self._rev, "ack": ack, "refused": refused}
        return result
