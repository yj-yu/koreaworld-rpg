"""Offline, opt-in Korea Tourism Organization track input.

Read only reviewed course exports. Keep the original response, service key,
and GPX on the build host. No network or XML links are followed.
"""
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

from geometry import distance, stages

SOURCE = 'https://www.data.go.kr/data/15101974/openapi.do'
COURSE = re.compile(r'(해파랑길|남파랑길|서해랑길|DMZ 평화의 길) ([1-9][0-9]{0,2}(?:-[1-9])?)코스')
MAX_BYTES = 8 * 1024 * 1024


def tracks(raw):
    if len(raw) > MAX_BYTES:
        raise ValueError('Track exceeds import limit')
    text = raw.decode('utf-8-sig')
    if re.search(r'<!DOCTYPE|<!ENTITY', text, re.I) or '\x00' in text:
        raise ValueError('Unsupported GPX declarations')
    root = ET.fromstring(text)
    if root.tag not in ('gpx', '{http://www.topografix.com/GPX/1/0}gpx',
                        '{http://www.topografix.com/GPX/1/1}gpx'):
        raise ValueError('Expected GPX 1.0 or 1.1')
    ns = root.tag[:-3]
    count = 0
    for segment in root.findall(f'{ns}trk/{ns}trkseg'):
        points = []
        for point in segment.findall(ns + 'trkpt'):
            lat, lon = (float(point.attrib[field]) for field in ('lat', 'lon'))
            if not (32 <= lat <= 39 and 124 <= lon <= 132):
                raise ValueError('Coordinate outside the survey area')
            p = round(lat, 5), round(lon, 5)
            if points and points[-1] == p:
                continue
            if points and distance(points[-1], p) > 150:
                raise ValueError('Unresolved gap inside GPX segment')
            points.append(p)
            count += 1
            if count > 50000:
                raise ValueError('Excessive sample count')
        # Never connect two track segments or substitute route waypoints.
        if len(points) < 2:
            raise ValueError('Segment has no usable line')
        yield points
    if not count:
        raise ValueError('No track segments')


def reviewed_courses(manifest):
    path = Path(manifest).resolve()
    meta = json.loads(path.read_text(encoding='utf-8-sig'))
    if meta.get('source') != SOURCE or not isinstance(meta.get('courses'), list):
        raise ValueError('Expected a Durunubi review manifest')
    names = set()
    for record in meta['courses']:
        name = record['crsKorNm']
        if not COURSE.fullmatch(name) or name in names:
            raise ValueError('Unknown or duplicate course')
        names.add(name)
        if record.get('publicAccessReviewed') is not True:
            raise ValueError('Check access restrictions before publishing')
        file = (path.parent / record['file']).resolve()
        if file.parent != path.parent or file.suffix.lower() != '.gpx':
            raise ValueError('Expected an adjacent GPX export')
        if file.stat().st_size > MAX_BYTES:
            raise ValueError('Track exceeds import limit')
        raw = file.read_bytes()
        if hashlib.sha256(raw).hexdigest() != record['sha256']:
            raise ValueError('Review the changed export before rebuilding')
        # Stable numeric namespace separate from OSM relation identifiers.
        family, number = COURSE.fullmatch(name).groups()
        major, _, sub = number.partition('-')
        series = ['해파랑길', '남파랑길', '서해랑길', 'DMZ 평화의 길'].index(family)
        course = 900000000000 + series * 10000 + int(major) * 10 + int(sub or 0)
        group = 'peace' if family.startswith('DMZ') else 'coast'
        for run, points in enumerate(tracks(raw), 1):
            legs = list(stages(points, 5500))
            if not legs:
                raise ValueError('Segment too short for a playable stage')
            yield course, name, group, run, legs


def append_reviewed(manifest, rows, paths, dem, pack, prefetch):
    seen = set(paths)
    for course, name, group, run, legs in reviewed_courses(manifest):
        if len(rows) + len(legs) > 1000:
            raise ValueError('Catalog exceeds the client budget')
        prefetch(dem, (p for leg in legs for p in leg))
        for part, leg in enumerate(legs, 1):
            key = f'{course}-{run}-{part}'
            if key in seen:
                raise ValueError('Overlapping course identifiers')
            seen.add(key)
            row = pack(key, leg, dem, [], paths)
            row.update(name=name, group=group, run=run, part=part,
                       parts=len(legs), source='durunubi')
            rows.append(row)
