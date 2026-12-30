#!/usr/bin/env node
// 받아 둔 원본을 저장소에 넣을 줄임 파일로 바꾼다: data/bus/tago/coach.json. 원본 자체는 넣지 않는다.
//   node scripts/fetch-tago-coach.mjs && node scripts/import-tago-coach.mjs      다음: node scripts/bake-tago-coach.mjs
// 남기는 것: 터미널의 TAGO 번호와 이름, OSM 객체 번호와 자리(있을 때), 터미널 쌍마다 걸리는 시간의 범위, 등급별 요금, 출발마다 [분, 걸리는 분, 등급 번호].
// 형식: { source, commit, hash, built, sample, license, grades, terminals: [[번호, 이름, osm, 위도, 경도]], routes: [[종류, 기점, 종점, 가장 짧게, 가장 길게, { 등급: 요금 }, [출발...], 시각 없는 출발 수]] }
import fs from 'node:fs';
import path from 'node:path';
import { readRaw, verify } from './fetch-tago-coach.mjs';
import { PIN, parseUpstream } from './tago-coach/upstream.mjs';

const OUT = path.resolve(import.meta.dirname, '../data/bus/tago/coach.json');
const bytes = readRaw(PIN.routes), places = readRaw(PIN.terminals), { hash } = verify(bytes, places, JSON.parse(readRaw(PIN.files[2])), JSON.parse(readRaw(PIN.files[3])));
const { routes, terminals, skipped, builtAt, sampleDate } = parseUpstream(JSON.parse(bytes), JSON.parse(places));
const grades = [...new Set(routes.flatMap(r => r.deps.map(d => d[2]).concat(Object.keys(r.fares))))].sort();
const line = v => JSON.stringify(v);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, `{
"source": ${line(`https://github.com/${PIN.repo}/blob/${PIN.sha}/${PIN.routes}`)},
"commit": ${line(PIN.sha)},
"hash": ${line(hash)},
"built": ${line(builtAt)},
"sample": ${line(sampleDate)},
"license": "MOLIT TAGO express bus information and intercity bus information, KOGL Type 1. Terminal positions and OSM ids are (c) OpenStreetMap contributors, ODbL-1.0",
"grades": ${line(grades)},
"terminals": [
${[...terminals.values()].sort((a, b) => (a.id < b.id ? -1 : 1)).map(t => line([t.id, t.name, t.osm, t.lat, t.lon])).join(',\n')}
],
"routes": [
${routes.map(r => line([r.kind, r.from, r.to, r.min, r.max, r.fares, r.deps.map(([m, dur, g]) => [m, dur, grades.indexOf(g)]), r.untimed])).join(',\n')}
]
}
`);
console.log(`[import-tago-coach] ${routes.length} routes, ${terminals.size} terminals, ${routes.reduce((n, r) => n + r.deps.length, 0)} timed departures, ${routes.reduce((n, r) => n + r.untimed, 0)} without a time, skipped: ${[...skipped].map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}`);
