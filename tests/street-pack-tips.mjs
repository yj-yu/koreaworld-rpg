// A repeated terminal approach in one regional pack is still a single road.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findWay, streetGraph } from '../public/nav/street-graph.js';

const graph = roads => streetGraph([{ roads, regional: true, reach: 25 }]);
const trunk = [3, 8, -140, 0, 140, 0];
const arm = [2, 8, 0, .3, 0, 80];
const other = [3, 8, 0, .3, 0, 80, 40, 150];
const hasJoin = (a = arm, b = other, main = trunk, extra = []) => {
  const g = graph([main, a, b, ...extra]);
  return !!g.segs[0].cut?.some(([, n]) => n === g.segs[1].a);
};
assert.ok(hasJoin());
assert.ok(hasJoin(other, arm));
assert.ok(hasJoin(arm, arm));
assert.ok(hasJoin(arm, other, trunk, [[3, 8, -50, 80, 50, 80]]));
const reversed = graph([trunk, [2, 8, 0, 80, 0, .3], [3, 8, 40, 150, 0, 80, 0, .3]]);
assert.ok(findWay(reversed, [0, 60], [90, 0])?.end < 1);

const flagged = (line, flags) => Object.assign([...line], { flags });
for (const flags of [1, 2, 32, 50, 64, 128]) {
  assert.ok(!hasJoin(flagged(arm, flags)));
  assert.ok(!hasJoin(arm, flagged(other, flags)));
  assert.ok(!hasJoin(arm, other, flagged(trunk, flags)));
  assert.ok(!hasJoin(arm, other, trunk, [flagged([2, 8, -80, .5, 80, .5], flags)]));
}
assert.ok(!hasJoin(arm, [2, 8, .2, .3, 0, 80]), 'distinct tips inside the snap tolerance');
assert.ok(!hasJoin(arm, [2, 8, 0, .3, .1, 80]), 'distinct second vertices inside the snap tolerance');
assert.ok(!hasJoin(arm, [2, 8, 0, 80, 0, .3]), 'opposed traces');
assert.ok(!hasJoin(arm, [2, 8, 0, .3, 0, 90]), 'different lengths');
assert.ok(!hasJoin(arm, [2, 8, -40, 10, 0, .3, 0, 80]), 'interior vertex');
assert.ok(!hasJoin(arm, other, [0, ...trunk.slice(1)]), 'motorway');
assert.ok(!hasJoin(arm, other, trunk, [[2, 8, -80, .5, 80, .5]]), 'two candidate streets');
assert.ok(!hasJoin(arm, other, trunk, [[2, 8, 0, .3, 60, 75]]), 'third branch');
const parallel = [2, 8, 0, .3, 70, .3];
assert.ok(!hasJoin(parallel, parallel));
const outside = [2, 8, 0, 1, 0, 80];
assert.ok(!hasJoin(outside, outside));

// Real Pocheon pack. Classes 2 and 3 share the chord from (26727.9, -59349.7)
// to (26688.6, -59394.4). The other street passes within 0.3 m of the tip.
// Drive from the township centre towards Hwajeogyeon, whose marker is about
// 6 m from the street. An unreachable component used to end the line 977 m away.
const url = new URL('../public/korea/r_1_-4.bin', import.meta.url);
const pack = readFileSync(url);
let reply;
globalThis.fetch = async path => {
  assert.equal(path, url.href);
  return new Response(pack);
};
globalThis.self = { postMessage: message => { reply = message; } };
await import('../public/nav/street-route-worker.js');
const from = [26173, -58018], to = [25074.416, -60998.091];
for (const mode of ['drive', 'walk']) {
  reply = null;
  await self.onmessage({ data: {
    from, to, options: { mode }, tiles: [[1, -4, url.href]],
    local: { flat: new Float32Array(), ends: new Uint32Array() },
  } });
  const way = reply?.way;
  assert.ok(way && way.end < 10, mode);
  assert.ok(way.pts.some(([x, z]) => Math.hypot(x - 26727.9, z + 59349.7) < .1));
  assert.ok(way.len > 3100, 'roads have not been replaced with a short hop');
}
console.log('[PASS] Repeated SKRR tips and Pocheon driving and walking directions');
