#!/usr/bin/env node
// 받아 둔 원본을 저장소에 넣을 작은 입력으로 줄인다. 원본 자체는 넣지 않는다.
//   node scripts/import-regional-trains.mjs <korean-train-stats/data> <transit/countries/kr/rail>
//   나옴: data/transit/regional-trains.json (역, 열차), data/transit/korea-rail-tracks.json (여객 선로). 출처와 사용 조건은 data/transit/README.md
import fs from 'node:fs';
import path from 'node:path';
import { compact, TYPES } from './regional-trains/read-timetable.mjs';

const [src, rail] = process.argv.slice(2), OUT = path.resolve(import.meta.dirname, '../data/transit');
if (!src || !rail) { console.error('usage: import-regional-trains.mjs <korean-train-stats/data> <transit/countries/kr/rail>'); process.exit(1); }
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), rows = a => '[\n' + a.map(v => JSON.stringify(v)).join(',\n') + '\n]';
const all = read(path.join(src, 'stations/index.json')).stations, index = new Map(all.map((s, i) => [s.id, i]));
const dir = path.join(src, 'trains'), trains = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
  .map(f => compact(read(path.join(dir, f)), index)).filter(Boolean).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
// 열차가 서는 역만. 시각표 쪽에 좌표가 없는 역(정선선)은 OSM 역 위치를 쓴다
const osm = new Map(read(path.join(rail, 'stations.json')).stations.map(s => [s.name, s])), used = [...new Set(trains.flatMap(t => t[4].map(s => s[0])))].sort((a, b) => a - b);
const at = new Map(used.map((k, i) => [k, i])), stations = used.map(k => {
  const s = all[k], o = osm.get(s.name_ko), la = s.latitude ?? o?.lat, lo = s.longitude ?? o?.lng;
  if (!la) throw new Error('no position: ' + s.name_ko);
  return [s.name_ko, la, lo, s.name];
});
for (const t of trains) for (const s of t[4]) s[0] = at.get(s[0]);
const meta = read(path.join(src, 'meta.json')), tr = read(path.join(rail, 'tracks.json'));
fs.writeFileSync(path.join(OUT, 'regional-trains.json'), `{"from":"${meta.first_complete_date}","to":"${meta.last_complete_date}","types":${JSON.stringify(TYPES)},\n"stations":${rows(stations)},\n"trains":${rows(trains)}}\n`);
fs.writeFileSync(path.join(OUT, 'korea-rail-tracks.json'), `{"osm":"${tr.osmTime}","tolerance":${tr.toleranceM},"tracks":${rows(tr.tracks.map(({ tier, name, coords }) => ({ tier, name, coords })))}}\n`);
console.log(`[import-regional-trains] ${stations.length} stations, ${trains.length} trains, ${tr.tracks.length} tracks`);
