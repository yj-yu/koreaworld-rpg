// Sightseeing boat (public/traffic-ext/river-cruiser-*.js, public/hanriver/cruiser-aboard.js): walk everywhere from the gate, on the rules of the
// game's own walker, and check that every seat can be reached, the crew's part and the river cannot, and that the rooms fit the hull.
// Run: node tests/river-cruiser.mjs
import assert from 'node:assert/strict';
import { SHAPES, solidsOf } from '../public/traffic-ext/moving-solids.js';
import { cruiserAboard } from '../public/traffic-ext/river-cruiser-cabin.js';
import * as C from '../public/traffic-ext/river-cruiser-plan.js';
import { company, share } from '../public/hanriver/cruiser-aboard.js';
import { riverCruiser } from '../public/traffic-ext/boat-details.js';
import { ChunkCollider } from '../src/streamer.js';

const { hypot, sin, cos, PI, round, abs } = Math;
for (const make of [undefined, open => riverCruiser(open)]) {
  const A = cruiserAboard(make, SHAPES.riverCruiser[0]), g = A.G, n = g.p.length / 3;
  assert.ok(g.p.every(Number.isFinite) && g.n.length === n * 3 && g.c.length === n * 3 && g.s.length === n * 2 && g.i.every(i => i < n), 'geometry');
  assert.ok(g.i.length / 3 < 50000, 'triangles ' + g.i.length / 3); assert.ok(g.gate > 0 && g.gate % 3 === 0 && g.gate < g.i.length, 'gate range');
}
const A = cruiserAboard(undefined, SHAPES.riverCruiser[0]), coll = new ChunkCollider();
globalThis.__game = { streamer: { collider: coll }, st: null };
const S = solidsOf(), b = S.add(SHAPES.riverCruiser); S.move(b, 0, 0, 0, 0, 1);
function flood(parts, from) {
  b.parts = parts; const seen = new Map(), key = p => round(p.x / .3) + ',' + round(p.z / .3) + ',' + round(p.y / .8), todo = [{ x: from[0], y: from[1], z: from[2] }]; seen.set(key(todo[0]), todo[0]);
  while (todo.length) {
    const o = todo.pop();
    for (let k = 0; k < 8; k++) {
      const p = { ...o }, a = k * PI / 4;
      for (let i = 0; i < 4; i++) { p.x += sin(a) * .1; p.z += cos(a) * .1; coll.push(p, .35, p.y + .5); p.y = S.top(p.x, p.z, p.y + 1.2); if (!(p.y > 0)) break; }
      if (!(p.y > 0)) { p.y = -1; seen.set('out', p); continue; }
      const q = key(p); if (!seen.has(q)) { seen.set(q, p); todo.push(p); }
    }
  }
  return seen;
}
const shut = flood([...A.solids, ...A.gates], [0, C.Y1, -29]), at = [...shut.values()];
assert.ok(!shut.has('out'), `under way nobody falls off: ${JSON.stringify(shut.get('out'))}`);
for (const p of at) if (p.y < C.Y1 + .1) assert.ok(abs(p.x) < C.halfAt(p.z) + .1, 'inside the rail');
const reach = (x, y, z, r, m) => assert.ok(at.some(p => abs(p.y - y) < .7 && hypot(p.x - x, p.z - z) < r), `${m} ${[x, y, z]}`);
for (const s of C.SEATS) reach(...s.at, .95, 'seat');
for (const y of [C.Y1, C.Y2, C.Y3]) { const k = at.filter(p => abs(p.y - y) < .1).length * .09; assert.ok(k > 60, `deck ${y}: ${k} m2`); console.log(`deck ${y}: about ${round(k)} m2 to walk on`); }
reach(0, C.Y1, 28, .6, 'bow'); reach(0, C.Y1 + C.STAGE.h, 13.5, 1.2, 'stage');
assert.ok(!at.some(p => p.y > C.Y3 - .2 && p.z > C.CREW + .4), 'the wheelhouse is for the crew');
const open = flood(A.solids, [0, C.Y1, -29]); assert.ok(open.has('out'), 'at the pier the gate is open');
for (const d of SHAPES.riverCruiser.doors) assert.ok([...open.values()].some(p => hypot(p.x - d.x, p.z - d.z) < 1.1), 'gate ' + d.x);
assert.deepEqual(SHAPES.riverCruiser.doors, C.DOORS);
// passengers: nobody at night, seats used once, everyone on a deck
assert.equal(company(0, 5, 3).length, 0); assert.ok(share(20) > share(12));
for (let i = 0; i < 40; i++) { const q = company(i % 2, i, 19); assert.ok(q.length > 8 && q.length <= 45, 'company ' + q.length); assert.equal(new Set(q.map(p => p.id)).size, q.length); for (const p of q) if (!p.duty && p.mode === 'stand') reach(...p.at, .6, 'standing passenger'); }
console.log(`[PASS] river cruiser: ${C.SEATS.length} seats reached, ${A.solids.length} solids`);
