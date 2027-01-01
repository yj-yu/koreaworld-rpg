// The reserve training centres outside the Seocho site: every row makes a plan one can walk, on level ground of its own, and every kind of town is a fair exercise.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { RESERVE } from '../public/visit/reserve/sites.js';
import { REGIONS } from '../public/visit/reserve/regions/index.js';
import { regionPlan, walls } from '../public/visit/reserve/grounds/region.js';
import { edge } from '../public/visit/reserve/grounds/plan.js';
import { build } from '../public/visit/reserve/grounds/shapes.js';
import * as R from '../public/visit/reserve/miles-rules.js';
import { createGround, createBout, TICK } from '../public/visit/reserve/miles-squad.js';

const { hypot, abs, max, min } = Math, english = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
const outside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; if (c) return 0;
  let d = Infinity; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], t = max(0, min(1, ((x - p[j]) * dx + (z - p[j + 1]) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(x - p[j] - t * dx, z - p[j + 1] - t * dz)); } return d; };

function check(row) {
  const P = regionPlan(row), T = P.town, W = walls(P), low = W.filter(w => w.low < T.level + 1.8), [x0, z0, x1, z1] = P.yard, S = .5, say = `${row.id} (${row.side}, town ${row.town})`;
  // everything stands on the graded yard
  for (const q of [...W.map(w => w.pts), ...Object.values(P.doors).map(d => [d.x, d.z]), [P.gate.x, P.gate.z], [P.stand.x, P.stand.z]]) for (let i = 0; i < q.length; i += 2) assert.ok(q[i] >= x0 && q[i] <= x1 && q[i + 1] >= z0 && q[i + 1] <= z1, `${say}: something stands off the yard`);
  // on foot from the gate to every door, start, desk, flag and house
  const nx = Math.ceil((x1 - x0) / S), nz = Math.ceil((z1 - z0) / S), shut = new Uint8Array(nx * nz), cell = p => Math.round((p.z - z0) / S) * nx + Math.round((p.x - x0) / S);
  for (const { pts } of low) { const X = pts.filter((_, i) => !(i & 1)), Z = pts.filter((_, i) => i & 1); for (let j = max(0, Math.floor((min(...Z) - 1 - z0) / S)); j <= min(nz - 1, (max(...Z) + 1 - z0) / S); j++) for (let i = max(0, Math.floor((min(...X) - 1 - x0) / S)); i <= min(nx - 1, (max(...X) + 1 - x0) / S); i++) if (outside(pts, x0 + i * S, z0 + j * S) < .35) shut[j * nx + i] = 1; }
  const seen = new Uint8Array(nx * nz), queue = [cell(P.gate)]; seen[queue[0]] = 1;
  for (let q = 0; q < queue.length; q++) { const c = queue[q], i = c % nx; for (const d of [i && -1, i < nx - 1 && 1, -nx, nx]) { const k = c + d; if (d && k >= 0 && k < nx * nz && !seen[k] && !shut[k]) { seen[k] = 1; queue.push(k); } } }
  const near = p => { const c = cell(p); return [0, 1, -1, nx, -nx].some(d => seen[c + d]); };
  for (const [n, p] of Object.entries({ ...P.doors, blue: T.starts.blue, red: T.starts.red, flag: T.flag, desk: { x: T.desk.x, z: T.desk.z + Math.cos(T.desk.yaw) * .5 }, ...Object.fromEntries(P.houses.map(q => [q.id, { x: T.x + (q.u0 + q.u1) / 2, z: T.z + (q.v0 + q.v1) / 2 }])) })) assert.ok(near(p), `${say}: ${n} cannot be reached from the gate`);
  // a door spot stands in front of its hall and looks away from it
  for (const h of P.halls) { const d = P.doors[h.id], e = edge(h.pts, h.e); assert.ok(abs(outside(h.pts, d.x, d.z) - 1.6) < .01 && Math.sin(d.yaw) * e.nx + Math.cos(d.yaw) * e.nz > .99, `${say}: door of ${h.id}`); }
  // the drones need 25 m ahead and 6 m to each side
  { const d = P.doors.drone; for (const w of low) for (let a = 0; a <= 25; a++) for (const r of [-6, -3, 0, 3, 6]) assert.ok(w.what !== 'wall' && w.what !== 'hall' || outside(w.pts, d.x + Math.sin(d.yaw) * a + Math.cos(d.yaw) * r, d.z + Math.cos(d.yaw) * a - Math.sin(d.yaw) * r) > 0, `${say}: a wall in the drone yard`); }
  assert.ok(abs(hypot(T.flag.x - T.starts.blue.x, T.flag.z - T.starts.blue.z) - hypot(T.flag.x - T.starts.red.x, T.flag.z - T.starts.red.z)) < .1, 'the flag is equally far from both squads');
  // houses, cover and halls do not run into each other
  const solid = P.houses.map(q => [T.x + q.u0, T.z + q.v0, T.x + q.u1, T.z + q.v1]); for (let i = 0; i < solid.length; i++) for (let j = 0; j < i; j++) { const [a, b] = [solid[i], solid[j]]; assert.ok(a[0] >= b[2] || b[0] >= a[2] || a[1] >= b[3] || b[1] >= a[3], `${say}: two houses overlap`); }
  for (const c of P.cover) for (const w of low) if (w.what === 'wall') assert.ok(outside(w.pts, c.x, c.z) > .2, `${say}: ${c.k} stands in a wall`);
  const B = build(P, { ground: () => T.level }); assert.ok(B.triangles <= 16000 && B.triangles + B.shade <= 19000, `${say}: ${B.triangles} + ${B.shade} triangles`); assert.ok([B.p, B.n, B.c, B.t].every(a => a.every(Number.isFinite)));
  return P;
}
// every arrangement on every side, whether a centre uses it yet or not
for (let town = 0; town < 6; town++) for (const side of 'nsew') check({ id: 'any', name: '-', lat: 36.5, lon: 127.5, level: 40, side, town });
const ids = new Set();
for (const p of REGIONS) {
  assert.ok(!ids.has(p.id) && /^[a-z][a-z-]*$/.test(p.id), p.id + ' twice, or not a plain word'); ids.add(p.id); assert.ok('nsew'.includes(p.side) && p.town in [0, 1, 2, 3, 4, 5]);
  assert.ok(p.lat > 33 && p.lat < 38.7 && p.lon > 125 && p.lon < 131); assert.ok(english[p.name], `${p.name} has no English name`); check(p);
  const site = RESERVE.find(r => r[0] === 'reserve-' + p.id); assert.ok(site?.length === 5 && p.label, p.id + ' is not in the list of places');
}
// a fair exercise in each of the six towns
for (let town = 0; town < 6; town++) {
  const P = regionPlan({ id: 'any', name: '-', lat: 36.5, lon: 127.5, level: 40, side: 's', town }), A = P.arena, world = R.createWorld(walls(P)), place = { bounds: A.bounds, ground: A.y(), starts: [A.starts.blue, A.starts.red], flag: A.flag }, ground = createGround(place, world), won = [0, 0], time = [];
  for (let i = 0; i < 24; i++) { const b = createBout(place, world, ground, 1e8 + i * 37); for (let s = 0; s < 20; s++) b.prepare(s); let o = null; for (let t = 0; t <= R.RULE.bout + 1 && !o; t += TICK) o = b.advance(t, new Map()); assert.ok(o); if (o.won != null) won[o.won]++; time.push(o.at); }
  time.sort((a, b) => a - b); console.log(`town ${town}: blue ${won[0]}, red ${won[1]}, median ${time[12]} s`); assert.ok(min(...won) >= 5, `one side always wins in town ${town}`); assert.ok(time[12] > 80 && time[12] < 320);
}
execFileSync(process.execPath, ['scripts/level-reserve-regions.mjs', '--check'], { stdio: 'pipe' });
console.log(`reserve regions ok (${REGIONS.length} centres)`);
