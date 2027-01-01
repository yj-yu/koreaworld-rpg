// South ends of Guri Amsa and Gangdong Bridge: the roadways of the approaches run on into those painted on the deck, and the barriers
// between the roadways of Gangdong Bridge stop a car (scripts/fit-gangdong-approaches.mjs, src/han-survey.js).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { roadWorker } from '../scripts/lib/seoul-road-worker.mjs';
import { HAN_BRIDGE_PROFILES, offsetAt, pushBridgeWalls, deckYAt } from '../src/han-geo.js';
import { roadways } from '../src/han-survey.js';

execFileSync(process.execPath, ['scripts/fit-gangdong-approaches.mjs', '--check'], { cwd: new URL('..', import.meta.url) });
const build = await roadWorker(), { abs, floor, min, max } = Math;
let worst = 0, joined = 0;
for (const [bi, want] of [[24, [[-11.1, -1], [1, 11.1]]], [25, roadways[25].map(r => [offsetAt(r.in, 280), offsetAt(r.out, 280)].sort((a, b) => a - b))]]) {
  const b = HAN_BRIDGE_PROFILES[bi], s0 = b.decks[0].sA - (bi === 24 ? 14 : 30), x = b.x1 + b.ux * s0, z = b.z1 + b.uz * s0, found = new Map();
  for (const i of [-120, 0, 120]) for (const j of [-120, 0, 120]) for (const r of build(floor((x + i) / 500), floor((z + j) / 500), true)?.roadSegs || []) {
    if (r.c > 1) continue;
    for (let k = 1; k < r.pts.length; k++) {
      const at = ([px, pz]) => [(px - b.x1) * b.ux + (pz - b.z1) * b.uz, (pz - b.z1) * b.ux - (px - b.x1) * b.uz], [p, q] = [at(r.pts[k - 1]), at(r.pts[k])];
      if ((p[0] - s0) * (q[0] - s0) > 0 || p[0] === q[0]) continue;
      const l = p[1] + (q[1] - p[1]) * (s0 - p[0]) / (q[0] - p[0]);
      if (r.w > 7.6 && abs(l) < 32) found.set(l.toFixed(1), [l, r.w]);
    }
  }
  for (const [a, z] of want) {
    const near = [...found.values()].sort((p, q) => abs(p[0] - (a + z) / 2) - abs(q[0] - (a + z) / 2))[0], off = abs(near[0] - (a + z) / 2);
    assert.ok(off < .6, `bridge ${bi}: road at ${near[0].toFixed(2)}, lanes of the deck around ${((a + z) / 2).toFixed(2)}`);
    assert.ok(abs(near[1] - 1 - (z - a)) < .7, `bridge ${bi}: road ${near[1]} m wide, lanes ${(z - a).toFixed(1)} m`);
    worst = max(worst, off); joined++;
  }
}
assert.equal(joined, 5);
const b = HAN_BRIDGE_PROFILES[25], d = b.decks[0], nx = -b.uz, nz = b.ux, hit = {};
assert.equal(d.walls.length, 4);
for (const s of [300, 700, 1100]) for (const wall of d.walls) for (const side of [-1, 1]) {
  const l = offsetAt(wall, s) + side * .6, p = { x: b.x1 + b.ux * s + nx * l, z: b.z1 + b.uz * s + nz * l };
  assert.ok(pushBridgeWalls(p, 1, deckYAt(d, s), hit), 'no barrier at ' + s);
  const now = (p.x - b.x1) * nx + (p.z - b.z1) * nz - offsetAt(wall, s);
  assert.ok(now * side > 1.1, 'pushed through the barrier at ' + s);
}
// The middle of every lane is free.
for (const s of [300, 700, 1100]) for (const r of d.roadways) for (const f of [.2, .5, .8]) {
  const l = offsetAt(r.in, s) + (offsetAt(r.out, s) - offsetAt(r.in, s)) * f, p = { x: b.x1 + b.ux * s + nx * l, z: b.z1 + b.uz * s + nz * l };
  assert.ok(!pushBridgeWalls(p, 1, deckYAt(d, s), hit), `lane blocked at ${s}, ${l}`);
}
console.log(`gangdong-lanes ok: ${joined} roadways join the decks, at most ${worst.toFixed(2)} m aside`);
process.exit(0);
