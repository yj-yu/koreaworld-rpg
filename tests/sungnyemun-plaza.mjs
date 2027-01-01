// node tests/sungnyemun-plaza.mjs : the gate stands on its real spot and bearing, the plaza is open and nothing overlaps.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { GATE, PLAN, REAR, SAND, SHRUBS, TILES, bands, plaza, world } from '../public/sites/namdaemun-alleys-plaza.js';
import * as W from '../scripts/lib/sungnyemun-walls.mjs';
import { OPEN_LAWN, isSmallPark } from '../public/props-ext/small-parks-seoul.js';

execFileSync(process.execPath, ['scripts/fit-sungnyemun.mjs', '--check'], { stdio: 'pipe' });
const read = p => JSON.parse(readFileSync('public/data/' + p)), { meta, specs } = read('landmarks-meta.json'), gate = read('world-static.json').heroLandmarks.find(m => m.id === 'sungnyemun');
assert.deepEqual([GATE.x, GATE.z, GATE.yaw], [...W.GATE, W.RY], 'the drill and the model share one gate');
assert.ok(Math.hypot((gate.lon - 126.978) * 88237.38 - GATE.x, (37.5665 - gate.lat) * 110950 - GATE.z) < .05);
assert.equal(specs.HANYANG_GATE_SPECS.sungnyemun.ry, GATE.yaw);
// front line of the stone base on the map: OpenStreetMap way 767663127
for (const [x, want] of [[-13.85, [-248, 724]], [13.85, [-227, 742]]]) { const p = world(PLAN.x + x, PLAN.z + 6.5); assert.ok(Math.hypot(p[0] - want[0], p[1] - want[1]) < 1, 'front line ' + p); }
const area = P => Math.abs(P.reduce((s, [a, b], i) => { const [c, d] = P[(i + 1) % P.length]; return s + a * d - c * b; }, 0)) / 2;
for (const P of [SAND, REAR, ...TILES, ...SHRUBS]) {
  assert.ok(P.every(p => Number.isInteger(p[1])), 'whole metres');
  const got = bands(P).reduce((s, [, a, b, c, d]) => s + (b - a + d - c) / 2, 0); assert.ok(Math.abs(got - area(P)) < .5, 'area ' + got + ' of ' + area(P));
}
const inside = (x, z, P) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) o = !o; } return o; };
for (const S of SHRUBS) for (const T of [SAND, ...TILES]) assert.ok(!S.some(([x, z]) => inside(x, z, T)), 'a shrub on the paving');
const s = { p: [], n: [], u: [], i: [], quad(a, b, c, d) { const k = this.p.length / 3; for (const e of [a, b, c, d]) { this.p.push(...e); this.n.push(0, 1, 0); this.u.push(0, 0); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this; } };
const C = [0, 0, .25, .25]; for (const _ of plaza(s, { sand: C, tile: C, leaf: C }, () => 45));
assert.ok(s.i.length / 3 < 9000, 'triangles ' + s.i.length / 3); assert.ok(s.p.every(Number.isFinite) && s.u.every(v => v >= 0 && v <= .25));
// ground faces look up
for (let i = 0; i < s.i.length; i += 3) { const [a, b, c] = [0, 1, 2].map(j => s.p.slice(s.i[i + j] * 3, s.i[i + j] * 3 + 3)), up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); assert.ok(up > -1e-3, 'faces down ' + a); }
const park = read('seoul-small-parks.json').p.find(p => p[0] === '숭례문광장')[2], X = park.filter((_, i) => !(i % 2)), Z = park.filter((_, i) => i % 2);
assert.ok(!OPEN_LAWN.has('숭례문광장') && !isSmallPark({ nm: '숭례문광장', x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }), 'no trees, pergola or machines');
const wall = meta.find(m => m.id === 'sungnyemun-walls'); assert.ok(wall.coll.length > 20 && wall.coll.every(c => c.h > 0 && c.h < 9));
// the way through the arch and over the yard stays free of the walls
const step = (x, z) => { const p = world(x, z); return wall.coll.some(c => inside(p[0] + 240, p[1] - 757, c.pts)); };
for (let z = 705; z < 760; z++) for (const x of [-2, 0, 2]) assert.ok(!step(PLAN.x + x, z), 'wall in the way at ' + z);
console.log('sungnyemun-plaza ok,', s.i.length / 3, 'triangles on the ground');
