"""Korean calendar for the world: game day -> calendar date, public holidays, school vacations, regional festivals,
daylight. Built in data only (no downloads, no keys).

    cal = Calendar("2026-09-21")                     # game day 0 = Monday 21 September 2026
    sched = cal.schedule(regions, range(0, 14))      # DaySchedule: holidays nationwide, festivals by sido
    eng = Engine(pop, B, schedule=sched)             # the default clock follows sched.origin_date

One game day is one calendar day (WorldClock.origin_date). Per day the calendar sets:
- nationally: event "holiday" (public holidays and substitute holidays) and "vacation" (school vacations,
  ESTIMATED); a day with both carries both (Context.extra);
- per sido: event "festival" for the curated festivals of FESTIVALS (dates APPROXIMATE), merged with the national
  events (merge=True), so a holiday plus the Busan fireworks gives Busan both and every other sido the holiday only;
- weather: only through the optional hook weather(date, sido or None) -> "rain" | ... | None (no network);
  without it the engine keeps its placeholder weather_for_day.

Data sources:
- Public holidays: 공휴일에 관한 법률 and 관공서의 공휴일에 관한 규정 (fixed solar days, Seollal, Buddha's Birthday,
  Chuseok, election days) with the substitute holiday rules (대체공휴일: Seollal and Chuseok on Sunday or on another
  holiday; Children's Day on Saturday, Sunday or another holiday; since 2021 and 2023 also Independence Movement
  Day, Liberation Day, National Foundation Day, Hangul Day, Buddha's Birthday and Christmas on Saturday or Sunday).
  Substitute days are COMPUTED from those rules (tested against the expected list). Lunar dates 2026 to 2028 are
  transcribed from the Korean lunisolar calendar (KASI 월력요항) and checked in tests against a computed new moon in
  KST (Meeus, Astronomical Algorithms ch. 49): Seollal = new moon day, Buddha's Birthday = 4/8, Chuseok = 8/15.
  Not included: ad hoc temporary holidays (임시공휴일, declared weeks ahead), Workers' Day (5/1, not a public holiday
  for offices), Constitution Day (7/17, not a public holiday in this table).
- School vacations: ESTIMATED typical dates (schools set their own; many now run one combined winter vacation from
  early January to the new school year on 2 March).
- Festivals: curated, dates APPROXIMATE (typical recurring dates; real editions move, some years are cancelled).
- Daylight: sunrise and sunset computed (NOAA solar position approximation, about a minute), not used by the rule
  brain yet (a hook for outing times, see day_info).
"""
from __future__ import annotations

import datetime as dt
import math
import warnings

from .clock import WorldClock
from .schedule import DaySchedule

# --- public holidays ------------------------------------------------------------------------------------------
# (month, day, korean, english, substitute trigger): "weekend" = Saturday or Sunday, None = no substitute holiday
FIXED_SOLAR = (
    (1, 1, "신정", "New Year's Day", None),
    (3, 1, "삼일절", "Independence Movement Day", "weekend"),
    (5, 5, "어린이날", "Children's Day", "weekend"),
    (6, 6, "현충일", "Memorial Day", None),
    (8, 15, "광복절", "Liberation Day", "weekend"),
    (10, 3, "개천절", "National Foundation Day", "weekend"),
    (10, 9, "한글날", "Hangul Day", "weekend"),
    (12, 25, "성탄절", "Christmas Day", "weekend"),
)
# Solar dates of lunar holidays (Korean calendar, KST). Seollal and Chuseok are three day breaks (day before, day,
# day after). Source: KASI lunisolar calendar, transcribed; verified against new moons in tests/test_calendar.py.
LUNAR = {
    2026: {"seollal": "2026-02-17", "buddha": "2026-05-24", "chuseok": "2026-09-25"},
    2027: {"seollal": "2027-02-07", "buddha": "2027-05-13", "chuseok": "2027-09-15"},
    2028: {"seollal": "2028-01-27", "buddha": "2028-05-02", "chuseok": "2028-10-03"},
}
# Election days are public holidays (공직선거법 / 관공서의 공휴일에 관한 규정). No substitute.
ELECTIONS = {
    "2026-06-03": ("전국동시지방선거", "Local elections"),
    "2028-04-12": ("국회의원선거", "National Assembly election"),
}
_LUNAR_NAMES = {"seollal": ("설날", "Seollal"), "buddha": ("부처님오신날", "Buddha's Birthday"),
                "chuseok": ("추석", "Chuseok")}

# --- school vacations (ESTIMATED) -----------------------------------------------------------------------------
# (start month, day, end month, day, korean, english), inclusive, same every year (supports year wrap: Dec 24 to Mar 1
# reflects late-December winter break start observed in Seoul OA-22784 kid cohort on 2026-12-26).
SCHOOL_VACATIONS = (
    (12, 24, 3, 1, "겨울방학", "school winter vacation (estimated)"),
    (7, 25, 8, 17, "여름방학", "school summer vacation (estimated)"),
)

# --- regional festivals (fallback rules APPROXIMATE; exact years below from TourAPI KorService2 / KTO DataLab) -
# (sido, korean, english, rule, days). rule ("fixed", month, day) or ("nth", month, n, weekday 0 = Monday).
FESTIVALS = (
    ("부산", "부산불꽃축제", "Busan Fireworks Festival", ("nth", 11, 2, 5), 1),
    ("서울", "서울세계불꽃축제", "Seoul International Fireworks Festival", ("nth", 10, 1, 5), 1),
    ("경남", "진해군항제", "Jinhae Gunhangje Cherry Blossom Festival", ("fixed", 3, 27), 10),
    ("경남", "진주남강유등축제", "Jinju Namgang Yudeung Lantern Festival", ("fixed", 10, 5), 14),
    ("충남", "보령머드축제", "Boryeong Mud Festival", ("fixed", 7, 25), 10),
    ("경북", "안동국제탈춤페스티벌", "Andong Mask Dance Festival", ("fixed", 9, 26), 10),
    ("경북", "포항국제불빛축제", "Pohang International Fireworks Festival", ("fixed", 5, 30), 3),
    ("강원", "화천산천어축제", "Hwacheon Sancheoneo Ice Festival", ("nth", 1, 2, 5), 23),
    ("강원", "태백산눈축제", "Taebaek Mountain Snow Festival", ("fixed", 1, 20), 13),
    ("대구", "대구치맥페스티벌", "Daegu Chimac Festival", ("fixed", 7, 2), 5),
    ("전북", "전주국제영화제", "Jeonju International Film Festival", ("fixed", 4, 30), 10),
    ("전남", "함평나비대축제", "Hampyeong Butterfly Festival", ("fixed", 4, 25), 11),
    ("인천", "인천펜타포트락페스티벌", "Incheon Pentaport Rock Festival", ("nth", 8, 1, 4), 3),
    ("제주", "탐라문화제", "Tamna Cultural Festival", ("fixed", 10, 4), 5),
    # East Coast and Jeju New Year sunrise pre-positioning (Dec 31 eve + Jan 1 morning, KTO DataLab 2.25x to 5.85x)
    ("강원", "동해안 새해 해맞이", "East Coast New Year Sunrise", ("fixed", 12, 31), 2),
    ("경북", "호미곶 새해 해맞이", "Homigot New Year Sunrise", ("fixed", 12, 31), 2),
    ("울산", "간절곶 새해 해맞이", "Ganjeolgot New Year Sunrise", ("fixed", 12, 31), 2),
    ("부산", "해운대 새해 해맞이", "Haeundae New Year Sunrise", ("fixed", 12, 31), 2),
    ("제주", "성산일출봉 새해 해맞이", "Seongsan Ilchulbong New Year Sunrise", ("fixed", 12, 31), 2),
)

# Measured year-specific festival windows verified via TourAPI KorService2 and KTO DataLab:
# (korean_name, start_year) -> (start_date, duration_days). Falls back to FESTIVALS rule for other years.
FESTIVAL_YEAR_OVERRIDES = {
    ("부산불꽃축제", 2026): (dt.date(2026, 11, 7), 1),
    ("포항국제불빛축제", 2026): (dt.date(2026, 11, 21), 1),
    ("안동국제탈춤페스티벌", 2026): (dt.date(2026, 9, 24), 11),
    ("태백산눈축제", 2026): (dt.date(2026, 1, 24), 9),
    ("화천산천어축제", 2027): (dt.date(2027, 1, 9), 23),
}

# Approximate sido reference points (lat, lon) for daylight (provincial capital or main city).
SIDO_LATLON = {
    "서울": (37.566, 126.978), "부산": (35.180, 129.075), "대구": (35.871, 128.601), "인천": (37.456, 126.705),
    "광주": (35.160, 126.851), "대전": (36.350, 127.385), "울산": (35.539, 129.311), "세종": (36.480, 127.289),
    "경기": (37.275, 127.009), "강원": (37.881, 127.730), "충북": (36.635, 127.491), "충남": (36.659, 126.673),
    "전북": (35.820, 127.109), "전남": (34.816, 126.463), "경북": (36.576, 128.506), "경남": (35.238, 128.692),
    "제주": (33.499, 126.531),
}


def _date(d) -> dt.date:
    return dt.date.fromisoformat(d) if isinstance(d, str) else d


def _nth_weekday(year: int, month: int, n: int, weekday: int) -> dt.date:
    d = dt.date(year, month, 1)
    return d + dt.timedelta(days=(weekday - d.weekday()) % 7 + 7 * (n - 1))


def season_of(date) -> str:
    """Meteorological season (Korea): spring Mar to May, summer Jun to Aug, autumn Sep to Nov, winter Dec to Feb."""
    m = _date(date).month
    return ("winter", "spring", "summer", "autumn")[(m % 12) // 3]


def holidays_of_year(year: int) -> dict[dt.date, list[tuple[str, str]]]:
    """Public holidays of a year: date -> [(korean, english), ...], substitute holidays included. Lunar holidays only
    for years in LUNAR (others get the fixed solar days and elections only)."""
    days: dict[dt.date, list[tuple[str, str, str | None]]] = {}

    def add(d, ko, en, trig):
        days.setdefault(d, []).append((ko, en, trig))

    for m, d, ko, en, trig in FIXED_SOLAR:
        add(dt.date(year, m, d), ko, en, trig)
    for iso, (ko, en) in ELECTIONS.items():
        if int(iso[:4]) == year:
            add(_date(iso), ko, en, None)
    lun = LUNAR.get(year, {})
    for key in ("seollal", "chuseok"):
        if key in lun:
            ko, en = _LUNAR_NAMES[key]
            c = _date(lun[key])
            for off, (pk, pe) in ((-1, ("연휴", "eve")), (0, ("", "")), (1, ("연휴", "day after"))):
                add(c + dt.timedelta(days=off), f"{ko} {pk}".strip(), f"{en} {pe}".strip(), "sunday")
    if "buddha" in lun:
        add(_date(lun["buddha"]), *_LUNAR_NAMES["buddha"], "weekend")
    # Children's Day: Saturday, Sunday or another holiday; other "weekend" days: Saturday or Sunday; Seollal and
    # Chuseok: Sunday or another holiday. Lost days are made up on the next days that are not Saturday, Sunday or a
    # holiday (in date order).
    out = {d: [(ko, en) for ko, en, _ in v] for d, v in days.items()}
    taken = set(out)
    for d in sorted(days):
        v = days[d]
        trig = [t for _, _, t in v if t]
        if not trig:
            continue
        wd = d.weekday()
        lost = 1 if (wd == 6 or (wd == 5 and "weekend" in trig)) else 0
        lost += len(v) - 1
        for _ in range(lost):
            s = d + dt.timedelta(days=1)
            while s in taken or s.weekday() >= 5:
                s += dt.timedelta(days=1)
            taken.add(s)
            ko, en, _ = next(x for x in v if x[2])
            out[s] = [("대체공휴일 " + ko.split()[0], "Substitute holiday for " + en.split(" eve")[0]
                       .split(" day after")[0])]
    return dict(sorted(out.items()))


def school_vacation(date) -> tuple[str, str] | None:
    d = _date(date)
    for m0, d0, m1, d1, ko, en in SCHOOL_VACATIONS:
        if (m0, d0) <= (m1, d1):
            if dt.date(d.year, m0, d0) <= d <= dt.date(d.year, m1, d1):
                return ko, en
        else:
            if d >= dt.date(d.year, m0, d0) or d <= dt.date(d.year, m1, d1):
                return ko, en
    return None


def festivals_on(date, festivals=FESTIVALS, year_overrides=FESTIVAL_YEAR_OVERRIDES) -> list[tuple[str, str, str]]:
    """[(sido, korean, english), ...] of the festivals running on date (uses TourAPI overrides when present)."""
    d = _date(date)
    out = []
    for sido, ko, en, rule, n in festivals:
        for y in (d.year - 1, d.year):  # a festival may start in the previous year
            ov = year_overrides.get((ko, y)) if year_overrides else None
            if ov is not None:
                s, dur = ov
            else:
                s = dt.date(y, rule[1], rule[2]) if rule[0] == "fixed" else _nth_weekday(y, rule[1], rule[2], rule[3])
                dur = n
            if s <= d < s + dt.timedelta(days=dur):
                out.append((sido, ko, en))
                break
    return out


def sun_times(date, lat: float, lon: float, tz_h: float = 9.0) -> tuple[float, float]:
    """(sunrise, sunset) in local hours (default KST) from the NOAA solar position approximation (about a minute;
    standard refraction, no terrain)."""
    d = _date(date)
    g = 2 * math.pi / 365.0 * (d.timetuple().tm_yday - 1)
    eqt = 229.18 * (0.000075 + 0.001868 * math.cos(g) - 0.032077 * math.sin(g) - 0.014615 * math.cos(2 * g)
                    - 0.040849 * math.sin(2 * g))
    decl = (0.006918 - 0.399912 * math.cos(g) + 0.070257 * math.sin(g) - 0.006758 * math.cos(2 * g)
            + 0.000907 * math.sin(2 * g) - 0.002697 * math.cos(3 * g) + 0.00148 * math.sin(3 * g))
    phi = math.radians(lat)
    c = math.cos(math.radians(90.833)) / (math.cos(phi) * math.cos(decl)) - math.tan(phi) * math.tan(decl)
    ha = math.degrees(math.acos(max(-1.0, min(1.0, c))))
    noon = 720 - 4 * lon - eqt + tz_h * 60
    return (noon - 4 * ha) / 60.0, (noon + 4 * ha) / 60.0


def new_moon_kst(k: int) -> dt.datetime:
    """Mean lunation k (k = 0 near 2000-01-06) -> new moon instant in KST (Meeus ch. 49, main terms, about a
    minute; dynamical time taken as UT + 69 s). Used to check the LUNAR table."""
    T = k / 1236.85
    jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4
    E = 1 - 0.002516 * T - 0.0000074 * T * T
    r = math.radians
    M = r((2.5534 + 29.10535670 * k - 0.0000014 * T * T - 0.00000011 * T ** 3) % 360)
    Mp = r((201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T ** 3 - 0.000000058 * T ** 4) % 360)
    F = r((160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * T ** 3 + 0.000000011 * T ** 4) % 360)
    Om = r((124.7746 - 1.56375588 * k + 0.0020672 * T * T + 0.00000215 * T ** 3) % 360)
    s = math.sin
    jde += (-0.40720 * s(Mp) + 0.17241 * E * s(M) + 0.01608 * s(2 * Mp) + 0.01039 * s(2 * F)
            + 0.00739 * E * s(Mp - M) - 0.00514 * E * s(Mp + M) + 0.00208 * E * E * s(2 * M) - 0.00111 * s(Mp - 2 * F)
            - 0.00057 * s(Mp + 2 * F) + 0.00056 * E * s(2 * Mp + M) - 0.00042 * s(3 * Mp) + 0.00042 * E * s(M + 2 * F)
            + 0.00038 * E * s(M - 2 * F) - 0.00024 * E * s(2 * Mp - M) - 0.00017 * s(Om) - 0.00007 * s(Mp + 2 * M))
    return dt.datetime(2000, 1, 1, 12) + dt.timedelta(days=jde - 2451545.0, hours=9, seconds=-69)


class Calendar:
    """Real calendar for the world: game day d = origin_date + d days. Produces DaySchedules (see module notes)."""

    def __init__(self, origin_date="2026-01-01", holidays: bool = True, vacations: bool = True,
                 festivals=FESTIVALS, weather=None):
        self.origin = _date(origin_date)
        self.origin_date = self.origin.isoformat()
        self.use_holidays, self.use_vacations = holidays, vacations
        self.festivals = tuple(festivals or ())
        self.weather = weather  # optional hook weather(date, sido or None) -> str | None (no network)
        self._years: dict[int, dict] = {}

    def clock(self, **kw) -> WorldClock:
        return WorldClock(origin_date=self.origin_date, **kw)

    def date_of_day(self, day: int) -> dt.date:
        return self.origin + dt.timedelta(days=int(day))

    def day_of_date(self, date) -> int:
        return (_date(date) - self.origin).days

    def holidays_on(self, date) -> list[tuple[str, str]]:
        d = _date(date)
        if d.year not in self._years:
            if d.year not in LUNAR:
                warnings.warn(f"calendar_kr: no lunar holiday data for {d.year} (Seollal, Chuseok, Buddha's Birthday "
                              "missing); covered years: " + ", ".join(map(str, LUNAR)))
            self._years[d.year] = holidays_of_year(d.year)
        return self._years[d.year].get(d, [])

    def national_events(self, date) -> list[tuple[str, str]]:
        """[(event, event_name), ...] of the day nationwide, holiday first."""
        ev = []
        if self.use_holidays:
            h = self.holidays_on(date)
            if h:
                ev.append(("holiday", ", ".join(f"{en} ({ko})" for ko, en in h)))
        if self.use_vacations:
            v = school_vacation(date)
            if v:
                ev.append(("vacation", v[1]))
        return ev

    def regional_festivals(self, date) -> dict[str, list[str]]:
        out: dict[str, list[str]] = {}
        for sido, ko, en in festivals_on(date, self.festivals):
            out.setdefault(sido, []).append(f"{en} ({ko}, dates approximate)")
        return out

    def day_info(self, day: int, sido: str = "서울") -> dict:
        d = self.date_of_day(day)
        lat, lon = SIDO_LATLON.get(sido, SIDO_LATLON["서울"])
        rise, sset = sun_times(d, lat, lon)
        return {"day": int(day), "date": d.isoformat(), "weekday": d.weekday(), "month": d.month,
                "season": season_of(d), "holidays": self.holidays_on(d) if self.use_holidays else [],
                "vacation": school_vacation(d) if self.use_vacations else None,
                "festivals": festivals_on(d, self.festivals), "sunrise_h": round(rise, 3), "sunset_h": round(sset, 3)}

    def fill(self, sched: DaySchedule, days) -> DaySchedule:
        """Write the calendar's days into sched (national events, festivals and hook weather by group)."""
        if sched.origin_date and sched.origin_date != self.origin_date:
            raise ValueError(f"schedule origin_date {sched.origin_date!r} differs from {self.origin_date!r}")
        sched.origin_date = self.origin_date
        for day in days:
            d = self.date_of_day(day)
            nat = self.national_events(d)
            w = self.weather(d, None) if self.weather else None
            if nat or w:
                (e, n), more = (nat[0], nat[1:]) if nat else ((None, None), ())
                sched.set_day(day, weather=w, event=e, event_name=n, more=more)
            fest = self.regional_festivals(d)
            for g in sched.groups:
                names = fest.get(g, [])
                wg = self.weather(d, g) if self.weather else None
                if names or wg:
                    sched.set_region(day, g, weather=wg, event="festival" if names else None,
                                     event_name=names[0] if names else None,
                                     more=[("festival", n) for n in names[1:]], merge=True)
        return sched

    def schedule(self, regions, days=None) -> DaySchedule:
        """DaySchedule by sido for regions, filled for days (default: one year from the origin)."""
        return self.fill(DaySchedule.for_regions(regions), range(366) if days is None else days)
