import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { columnBoxes, columnWalls } from '../public/props-ext/stair-columns.js';
import { grade } from '../scripts/fit-seoul-station-yard.mjs';

// a wall of 13 bays and 11 storeys, x0 z0 x1 z1 y0 y1 u0 u1 v0 v1 D0 D1 nx nz, colours, number, roof edge
const wall = (L, storeys, rgb, seed, turn = 0) => turn ? [0, 0, 0, L, 40, 40 + storeys * 3, 0, Math.round(L / 2.9), 0, storeys, 7, 7, 1, 0, ...rgb, ...rgb, seed, 40 + storeys * 3 + 2]
  : [0, 0, L, 0, 40, 40 + storeys * 3, 0, Math.round(L / 2.9), 0, storeys, 7, 7, 0, 1, ...rgb, ...rgb, seed, 40 + storeys * 3 + 2];
const run = (F, road = () => false) => { const g = columnWalls(F, road); let r; do r = g.next(); while (!r.done); return r.value; };
const tile = [.89, .84, .73], long = wall(38, 11, tile, 30), side = wall(20, 11, tile, 30, 1);
assert.deepEqual(run([...side, ...long]).map(q => q.L), [38], 'one column a building, on its longest wall');
assert.deepEqual(run([...side, ...long], (x, z, nx) => nx === 1).map(q => q.L), [20], 'a wall at a road goes first');
assert.equal(run([...wall(38, 4, tile, 1), ...wall(12, 11, tile, 2)]).length, 0, 'low and narrow walls get none');

// c_13_5/371 on the east side of Seongsu Yeonbang. The buried
// foundation makes a two-storey building span 2.486 window rows.
// Its gate falls on the edge of the third bay, behind a stair column.
const court = [6975.4, 2767.3, 6970.8, 2779.3, 16.066, 23.650, 18, 14,
  23055.514, 23058, -1.753, -1.723, -.93374, -.35794,
  .3535, .3203, .287, .5702, .5166, .4629, 22, 24.55];
const street = F => run(F, () => true);
assert.equal(street(court).length, 0, 'a low house keeps its gate clear');
const three = court.slice();
three[5] += 3.05; three[9]++; three[21] += 3.05;
assert.equal(street(three).length, 1, 'three floors still have landings');
const office = court.slice();
office[8] += 512; office[9] += 512;
assert.equal(street(office).length, 1, 'office grid preserved');
const overShops = three.slice();
overShops[4] = 20.6; overShops[8] = 23057; overShops[10] = overShops[11] = 3;
assert.equal(street(overShops).length, 1, 'two upper rows above a shop');

const rows = Array.from({ length: 11 }, (_, i) => [40.7 + i * 3, 42.4 + i * 3]), boxes = columnBoxes(rows, 40, 73, 2.9, tile, 5);
assert.ok(boxes.length <= 26 && boxes.every(b => b.every((v, i) => i === 6 || Number.isFinite(v)) && b[3] > 0 && b[4] > 0 && b[5] > 0));
const panes = boxes.filter(b => Math.abs(b[5] - .0627) < 1e-6);
assert.ok(panes.length >= 9, 'a window on every landing');
for (const p of panes) { const r = rows.findIndex(([a, b]) => p[1] > a && p[1] < b); assert.equal(r, -1, 'half a storey off the rooms'); }

// Seoul Station: the yard is fitted, no pillar stands in a track, no platform is buried or a storey high
execFileSync(process.execPath, ['scripts/fit-seoul-station-yard.mjs', '--check'], { cwd: new URL('..', import.meta.url), stdio: 'pipe' });
const yard = JSON.parse(fs.readFileSync(new URL('../data/transit/seoul-station-yard.json', import.meta.url)));
const off = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a - t * dx, z - b - t * dz) / 10; };
for (let i = 0; i < yard.pillars.length; i += 2) for (const t of yard.tracks) for (let k = 2; k < t.length; k += 2) assert.ok(off(yard.pillars[i], yard.pillars[i + 1], t[k - 2], t[k - 1], t[k], t[k + 1]) > 1.9, 'pillar in a track');
for (const q of yard.platforms) for (let i = 1; i < q[0].length; i += 2) { const up = q[2] / 10 - .6 - grade(q[0][i] / 10); assert.ok(up > .3 && up < 1.5, `platform ${up} m over its track`); }
console.log('[PASS] stair columns and the yard of Seoul Station');
