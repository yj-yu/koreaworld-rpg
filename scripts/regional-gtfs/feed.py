"""Read a single service day from a local GTFS Schedule ZIP or directory.

Reference https://gtfs.org/documentation/schedule/reference/
No archive members are extracted. Only the tables requested by the importer
are read, and stop_times.txt can be consumed one row at a time.
"""

import csv
import io
import re
import zipfile
from contextlib import contextmanager
from datetime import datetime


WEEK = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")


@contextmanager
def open_feed(path):
    if path.is_dir():
        yield Feed(lambda name: (path / name).open("rb") if (path / name).is_file() else None)
    else:
        with zipfile.ZipFile(path) as archive:
            members = archive.namelist()
            if len(set(members)) != len(members):
                raise ValueError("Duplicate archive member")
            yield Feed(lambda name: archive.open(name) if name in members else None)


class Feed:
    def __init__(self, read):
        self.read = read

    def rows(self, table, required, optional=False):
        name = table + ".txt"
        stream = self.read(name)
        if stream is None:
            if optional:
                return
            raise ValueError(f"Missing {name}")
        with io.TextIOWrapper(stream, encoding="utf-8-sig", newline="") as handle:
            rows = csv.DictReader(handle, strict=True)
            columns = rows.fieldnames or []
            missing = set(required.split()) - set(columns)
            if missing or len(set(columns)) != len(columns):
                raise ValueError(f"Invalid columns in {name}, missing {sorted(missing)}")
            for row in rows:
                if None in row or None in row.values():
                    raise ValueError(f"Wrong number of fields in {name} at line {rows.line_num}")
                yield {key: value.strip() for key, value in row.items()}


def date(value):
    if not re.fullmatch(r"[0-9]{8}", value):
        raise ValueError(f"Invalid GTFS date {value!r}")
    return datetime.strptime(value, "%Y%m%d").date()


def seconds(value):
    match = re.fullmatch(r"([0-9]{1,2}):([0-5][0-9]):([0-5][0-9])", value)
    if not match:
        raise ValueError(f"Invalid GTFS clock {value!r}")
    hour, minute, second = map(int, match.groups())
    if hour >= 48:
        raise ValueError("Trip exceeds two-day planner window")
    return hour * 3600 + minute * 60 + second


def active_services(feed, day):
    active, regular, exceptions = set(), set(), set()
    weekday = WEEK[day.weekday()]
    fields = "service_id start_date end_date " + " ".join(WEEK)
    for row in feed.rows("calendar", fields, optional=True):
        service = row["service_id"]
        if not service or service in regular:
            raise ValueError("Missing or repeated calendar service_id")
        regular.add(service)
        start, end = date(row["start_date"]), date(row["end_date"])
        if start > end or any(row[key] not in ("0", "1") for key in WEEK):
            raise ValueError(f"Invalid calendar entry for {service}")
        if start <= day <= end and row[weekday] == "1":
            active.add(service)

    for row in feed.rows("calendar_dates", "service_id date exception_type", optional=True):
        if date(row["date"]) != day:
            continue
        service = row["service_id"]
        if not service or service in exceptions:
            raise ValueError("Missing or repeated exception service_id")
        exceptions.add(service)
        if row["exception_type"] == "1":
            active.add(service)
        elif row["exception_type"] == "2":
            active.discard(service)
        else:
            raise ValueError(f"Invalid exception type for {service}")
    if not active:
        raise ValueError(f"No active service on {day.isoformat()}")
    return active


def unique(rows, key):
    result = {}
    for row in rows:
        value = row[key]
        if not value or value in result:
            raise ValueError(f"Missing or repeated {key} {value!r}")
        result[value] = row
    return result


def bus_trips(feed, day, allowed):
    services = active_services(feed, day)
    routes = unique((row for row in feed.rows("routes", "route_id route_type")
                     if row["route_type"] in ("3", "11") and
                     (not allowed or row["route_id"] in allowed)), "route_id")
    if allowed - set(routes):
        raise ValueError(f"Unknown bus route ids {sorted(allowed - set(routes))}")
    trips = unique((row for row in feed.rows("trips", "route_id service_id trip_id")
                    if row["service_id"] in services and row["route_id"] in routes), "trip_id")
    # A frequency entry makes stop_times a template. Never publish its first
    # stop time as a verified departure without expanding the frequency window.
    for row in feed.rows("frequencies", "trip_id", optional=True):
        if row["trip_id"] in trips:
            raise ValueError("Frequency-based trips need expansion before import")
    return routes, trips
