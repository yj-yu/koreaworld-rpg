#!/usr/bin/env node
// 서울 밖 기차역 가운데 승강장 자료가 없는 역에 승강장을 놓는다 -> public/korea/rw_{gx}_{gz}.json의 p 줄(여섯째 칸 1 = 추정).
//   OSM에 승강장 다각형이 없거나, 고가라서 build-korea-railways.mjs가 뺀 역이다. 이런 역에서는 열차가 빈 선로에 섰다.
//   입력: public/data/small-stations.json(역), data/transit/regional-trains.json(서는 열차의 종류), 철도 타일의 선로, 건물과 도로 타일(빈터 검사)
//   자리: 선로를 따라간다(lanes.mjs), 섬식과 상대식 고르기(layout.mjs), 테두리(outline.mjs), 타일(rows.mjs). 폭, 길이, 지붕은 추정이다.
// 사용: node scripts/bake-regional-platforms.mjs [--check] [--list]   build-korea-railways.mjs를 다시 돌린 뒤에는 이것도 다시 돌린다(다시 돌려도 결과가 같다)
import fs from 'node:fs';
import path from 'node:path';
import { inPoly, near as nearCells, railOf, segD } from './lib/korea-cells.mjs';
import { alongLane, axisAt, clearOf, lanesAt, STEP } from './regional-platforms/lanes.mjs';
import { GAUGE, lengthFor, platformsFor, trim } from './regional-platforms/layout.mjs';
import { rowOf } from './regional-platforms/outline.mjs';
import { RailTiles } from './regional-platforms/rows.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
export const HAS_R = 260, REACH = 45;
const stations = read('public/data/small-stations.json').s, src = read('data/transit/regional-trains.json'), seoul = read('public/chunks/manifest.json').chunks, tiles = new RailTiles(path.join(ROOT, 'public/korea'));
const kinds = stations.map(() => new Set()); for (const t of src.trains) for (const [i] of t[4]) kinds[i].add(src.types[t[0]]);
// 빈터: 건물 밖이고 차도 밖. 고가 승강장은 땅 위의 것과 부딪히지 않으므로 보지 않는다
const open = (x, z) => !nearCells(x, z, c => c.b.some(B => inPoly(x, z, B)) || c.r.some(([hw, P]) => { for (let i = 0; i + 3 < P.length; i += 2) if (segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < hw + .5) return true; return false; }));
tiles.reset(); const done = [], none = [];
stations.forEach(([name, , x, z], i) => {
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500); if (seoul[tx + ',' + tz] || tiles.near(x, z, HAS_R).length) return;
  const rails = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) rails.push(...railOf(tx + a, tz + b));
  const first = axisAt(rails, x, z); if (!first || first.d > REACH) { none.push(name); return; }
  const len = lengthFor(kinds[i]), up = l => l.up * 2 > l.n, lay = axis => {
    const lanes = lanesAt(rails, axis, len / 2), high = lanes.filter(up).length * 2 > lanes.length, at = (k, o) => [axis.x + axis.ux * k * STEP - axis.uz * o, axis.z + axis.uz * k * STEP + axis.ux * o];
    return { axis, high, strips: platformsFor(lanes, len, (k, o) => high || open(...at(k, o)), clearOf(rails, axis, GAUGE)).map(s => trim(s, len)) };
  };
  // 갈라지는 선로가 많은 구내에서는 축이 비스듬히 잡혀 자리를 못 찾는다: 그때만 한 선로를 따라 축을 다시 잡는다
  let laid = lay(first); if (!laid.strips.length) laid = lay(alongLane(rails, first)); const { axis, high, strips } = laid; if (!strips.length) { none.push(name); return; }
  // 지붕: 고가역과 KTX가 서는 역의 섬식 승강장(추정)
  for (const s of strips) tiles.add(rowOf(s, axis, { roof: high || kinds[i].has('KTX') && s.kind === 'island', up: high })); done.push([name, high ? '고가' : '지상', strips.map(s => `${s.kind} ${(s.c.length - 1) * STEP} m x ${(s.c[0][1] - s.c[0][0]).toFixed(1)}`).join(', ')]);
});
const n = tiles.save(CHECK); console.log(`[regional-platforms] ${done.length} stations given platforms, no room: ${none.length ? none.join(' ') : 0}, ${n} tiles ${CHECK ? 'differ' : 'written'}`);
if (process.argv.includes('--list')) for (const d of done) console.log(d.join(' | ')); if (CHECK && n) process.exit(1);
