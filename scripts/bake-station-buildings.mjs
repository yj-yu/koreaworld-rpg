#!/usr/bin/env node
// 서울 밖 기차역의 역사 가운데 지도 자료가 비었거나 틀린 것을 고친다. 두 가지를 다룬다.
//   1 승강장 지붕의 윤곽이 건물로 적혀 선로를 통째로 삼킨 토막(sheds.mjs) -> 고가 아래나 선로 옆의 역사로 바꾼다
//   2 둘레에 역사로 볼 건물이 하나도 없는 역 -> 선로 옆 빈터에 작은 역사를 넣는다
//   고친 것은 data/transit/station-buildings.json에 적어 두고(자리, 높이, 바꾼 건물), 건물 타일 public/korea/m_*.bin에 옮긴다. 자리와 크기는 추정이고 실제 역사의 모양이 아니다.
// 사용: node scripts/bake-station-buildings.mjs --plan(자리를 새로 정해 적는다, 고치기 전 타일에서만) | [--check] (적어 둔 것을 타일에 옮긴다, 다시 돌려도 같다)
import fs from 'node:fs';
import path from 'node:path';
import { inPoly, near, railOf, segD } from './lib/korea-cells.mjs';
import { axisAt, lanesAt, nearest } from './regional-platforms/lanes.mjs';
import { RailTiles } from './regional-platforms/rows.mjs';
import { pickStation } from './small-stations/pick-building.mjs';
import { toXZ } from './regional-trains/rail-graph.mjs';
import { EditTiles, encode } from './station-buildings/edit-tiles.mjs';
import { shedsNear } from './station-buildings/sheds.mjs';
import { beside, SIZE, under } from './station-buildings/site.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'data/transit/station-buildings.json'), CHECK = process.argv.includes('--check'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const KR = path.join(ROOT, 'public/korea'), tiles = new EditTiles(KR), sq = v => Math.floor(v / 500), centreOf = P => [P.filter((_, i) => !(i & 1)).reduce((a, v) => a + v, 0) * 2 / P.length, P.filter((_, i) => i & 1).reduce((a, v) => a + v, 0) * 2 / P.length];
if (process.argv.includes('--plan')) plan();
apply(read('data/transit/station-buildings.json').s);

function plan() {
  const stations = read('public/data/small-stations.json').s, src = read('data/transit/regional-trains.json'), seoul = read('public/chunks/manifest.json').chunks, halls = read('public/props-ext/station-halls.json').s, rows = new RailTiles(KR), out = [], none = [];
  const heroes = (read('public/data/world-static.json').heroLandmarks || []).filter(l => l.kr).map(l => [...toXZ(l.lon, l.lat), (l.exclusionRadius || 52) + 25]), calls = stations.map(() => 0); for (const t of src.trains) for (const [i] of t[4]) calls[i]++;
  stations.forEach(([name, , x, z], i) => {
    const tx = sq(x), tz = sq(z); if (seoul[tx + ',' + tz] || halls.some(h => Math.hypot(h[1] - x, h[2] - z) < 330) || heroes.some(([a, b, r]) => Math.hypot(a - x, b - z) < r)) return;
    const B = [], R = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { B.push(...tiles.buildings(tx + a, tz + b)); R.push(...railOf(tx + a, tz + b)); }
    const sheds = shedsNear(x, z, B, R), axis = axisAt(R, x, z); if (!axis || axis.d > 45) return; if (!sheds.length && (pickStation(x, z, B, R) || B.some(b => b.kind > 2 && b.P.length && Math.hypot(centreOf(b.P)[0] - x, centreOf(b.P)[1] - z) < 90 && b.h > 3 && Math.abs(shoelace(b.P)) > 700))) return;
    const lanes = lanesAt(R, axis, 80), up = lanes.filter(l => l.up * 2 > l.n).length * 2 > lanes.length, gone = new Set(sheds.map(s => s.b)), stand = B.filter(b => !gone.has(b)).map(b => b.P), plats = rows.near(x, z, 260).map(r => r[0].map(v => v / 10));
    const clear = (X, Z) => !stand.some(P => inPoly(X, Z, P)) && !plats.some(P => inPoly(X, Z, P)) && !near(X, Z, c => c.r.some(([hw, P]) => { for (let k = 0; k + 3 < P.length; k += 2) if (segD(X, Z, P[k], P[k + 1], P[k + 2], P[k + 3]) < hw + 1.5) return true; return false; })) && nearest(R, X, Z)[0] > 5;
    const road = (X, Z) => { let m = 999; near(X, Z, c => { for (const [hw, P] of c.r) for (let k = 0; k + 3 < P.length; k += 2) m = Math.min(m, segD(X, Z, P[k], P[k + 1], P[k + 2], P[k + 3]) - hw); return false; }); return m; };
    const size = sheds.length || calls[i] >= 24 ? SIZE.large : calls[i] >= 5 ? SIZE.small : SIZE.halt, site = up ? under(axis, lanes) : beside(axis, lanes, size, P => P.every(p => clear(...p)), road); if (!site) { none.push(name); return; }
    out.push({ name, up: up ? 1 : 0, P: site.P.map(v => Math.round(v * 10) / 10), h: site.h, was: sheds.map(s => [...s.c, s.A].map(v => Math.round(v * 10) / 10)) });
  });
  console.log(`[station-buildings] plan: ${out.length} stations (${out.filter(o => o.was.length).length} blocks over the tracks, ${out.filter(o => !o.was.length).length} without a building), no room: ${none.join(' ') || 0}`);
  fs.writeFileSync(OUT, `{"note":"Estimated station buildings for stations whose building is missing or wrong in the map data. up: below a viaduct. P: corners (m), h: height (m), was: the replaced outlines [x, z, area]","s":[\n${out.map(o => JSON.stringify(o)).join(',\n')}\n]}\n`);
}
function shoelace(P) { let a = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += P[j] * P[i + 1] - P[i] * P[j + 1]; return a / 2; }
function apply(list) {
  let done = 0, gone = 0;
  for (const { name, P, h, was } of list) {
    const [x, z] = centreOf(P), A = Math.abs(shoelace(P)), tx = sq(x), tz = sq(z); if (tiles.find(x, z, { A })) { done++; continue; }
    // 토막은 첫째를 새 역사로 바꾸고 나머지는 선로 옆에 남지 않게 역사 안의 작은 네모로 줄인다(번호를 지키려고 지우지 않는다)
    const olds = was.map(w => { const f = tiles.find(w[0], w[1], { near: 1.5, A: w[2] }); if (!f) throw new Error(`${name}: the block to replace is not in the tiles`); return f; });
    olds.forEach((f, k) => { const s = k ? .5 : 1, Q = P.map((v, i) => (i & 1 ? z : x) + (v - (i & 1 ? z : x)) * s); tiles.edit(f.tx, f.tz, { set: new Map([[f.i, encode(Q, h, f.tx, f.tz)]]) }); gone++; });
    if (!olds.length) tiles.edit(tx, tz, { add: [encode(P, h, tx, tz)] });
  }
  const diff = tiles.changed(); console.log(`[station-buildings] ${list.length} buildings: ${done} already there, ${gone} blocks replaced, ${diff.length} tiles ${CHECK ? 'differ' : 'to write'}`); if (CHECK) process.exit(diff.length ? 1 : 0); tiles.save();
}
