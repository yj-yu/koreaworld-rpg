#!/usr/bin/env node
// 서울 밖 작은 기차역: 역사 건물을 고르고, 잘못 높게 추정된 역사를 낮추고, 역 이름과 이웃 역을 public/data/small-stations.json에 쓴다.
//   큰 역(station-halls.json)과 전용 모델이 있는 역은 이웃 역만 적는다. 읽는 쪽: public/props-ext/small-stations/, public/props-ext/timetable/name-board.js
//   입력: data/transit/regional-trains.json(역, 열차), public/korea/m_*.bin(건물, OSM과 Overture), public/korea/rw_*.json(선로)
//   지도에 역사가 없거나 틀린 역은 scripts/bake-station-buildings.mjs가 넣은 건물(data/transit/station-buildings.json)을 그대로 쓴다. 그것을 먼저 돌린다
//   줄: [이름, 영문, x, z, [이웃 역 번호...], 역사 0 또는 [꼭짓점(0.1 m 정수), 앞 변, 높이, 지붕 0 평지붕 또는 박공지붕의 상자 [x, z, 긴 변 방향 x, z, 긴 반변, 짧은 반변], 선로 위에 걸친 역사면 1]]
// 사용: node scripts/bake-small-stations.mjs [--check]   (다시 돌려도 결과가 같다)
import fs from 'node:fs';
import path from 'node:path';
import { railOf } from './lib/korea-cells.mjs';
import { toXZ } from './regional-trains/rail-graph.mjs';
import { boxOf, centre, clearEdge, frontEdge, lowered, pickOver, pickStation } from './small-stations/pick-building.mjs';
import { stationEnglish } from './small-stations/names.mjs';
import { neighbours } from './small-stations/neighbours.mjs';
import { Tiles } from './small-stations/tiles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/small-stations.json'), CHECK = process.argv.includes('--check');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const src = read('data/transit/regional-trains.json'), halls = new Set(read('public/props-ext/station-halls.json').s.map(s => s[0].replace(/역$/, ''))), seoul = read('public/chunks/manifest.json').chunks;
const heroes = (read('public/data/world-static.json').heroLandmarks || []).filter(l => l.kr).map(l => [...toXZ(l.lon, l.lat), (l.exclusionRadius || 52) + 5]);
const fixed = new Map(read('data/transit/station-buildings.json').s.map(s => [s.name, centre(s.P)]));
const tiles = new Tiles(path.join(ROOT, 'public/korea')), near = neighbours(src.trains, src.stations.length), stats = { built: 0, over: [], lowered: [], none: [] };
const english = stationEnglish(src.stations);
const rows = src.stations.map(([name, la, lo], i) => {
  const [x, z] = toXZ(lo, la), tx = Math.floor(x / 500), tz = Math.floor(z / 500), row = [name, english[i], Math.round(x), Math.round(z), near[i], 0];
  if (halls.has(name) || seoul[tx + ',' + tz]) return row;
  const B = [], R = []; for (let dx = -1; dx < 2; dx++) for (let dz = -1; dz < 2; dz++) if (!seoul[`${tx + dx},${tz + dz}`]) { B.push(...tiles.buildings(tx + dx, tz + dz)); R.push(...railOf(tx + dx, tz + dz)); }
  const own = fixed.get(name), b = own ? B.find(q => Math.hypot(centre(q.P)[0] - own[0], centre(q.P)[1] - own[1]) < 1) : pickStation(x, z, B, R) || pickOver(x, z, B, R), over = b?.track === -1; if (!b) { stats.none.push(name); return row; }
  const [cx, cz] = centre(b.P); if (heroes.some(([hx, hz, r]) => Math.hypot(hx - cx, hz - cz) < r)) return row;
  const h = lowered(b); if (h !== null) { stats.lowered.push(`${name} ${b.h} > ${h}`); tiles.setHeight(b.ref, h); }
  const box = boxOf(b.P), gable = b.A < 620 && (h ?? b.h) <= 6.5 && box.fill > .86 && box.hw < 8 ? [box.x, box.z, box.ux, box.uz, box.hl, box.hw].map(v => Math.round(v * 1e3) / 1e3) : 0; stats.built++; if (over) stats.over.push(name);
  row[5] = [b.P.map(v => Math.round(v * 10)), frontEdge(b.P, R, B.filter(q => q.ref !== b.ref).map(q => q.P), over ? i => clearEdge(b.P, i, R) : null), h ?? b.h, gable, ...(over ? [1] : [])]; if (row[5][1] < 0) { row[5] = 0; stats.none.push(name); } return row;
});
const text = `{"src":"Station list and neighbours: Korail timetable via korean-train-stats (CC BY 4.0); buildings and tracks (c) OpenStreetMap contributors via Overture Maps (ODbL)","s":[\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`;
const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text;
console.log(`[small-stations] ${rows.length} stations, ${stats.built} with a building, ${stats.lowered.length} heights to lower, no building: ${stats.none.length}`);
if (process.argv.includes('--list')) console.log('over the tracks', stats.over.join(' '), '\n' + stats.lowered.join('\n'), '\nnone', stats.none.join(' '));
if (CHECK) process.exit(same && !tiles.dirty.size ? 0 : 1);
fs.writeFileSync(OUT, text); console.log(`[small-stations] ${tiles.save()} building tiles, ${(text.length / 1024).toFixed(0)} KB`);
