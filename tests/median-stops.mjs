// Median bus stops (public/props-ext/median-stops.js, scripts/build-median-stops.mjs): spots on the platforms, and a closed fence.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createMedianStops, fence } from '../public/props-ext/median-stops.js';
import { createShelterWait, WAIT_LONG } from '../public/npc/regional-crowd.js';

execFileSync(process.execPath, ['scripts/build-median-stops.mjs', '--check']);
const D = JSON.parse(readFileSync('public/data/median-stops.json', 'utf8'));
assert.ok(D.length > 50);
let n = 0;
for (const p of D) {
  assert.ok(p.s.length >= 2, 'at least two shelters a platform');
  n += p.s.length;
  for (const [x, z, tx, tz] of p.s) {
    assert.ok(Math.abs(Math.hypot(tx, tz) - 1) < .001);
    // The fence is behind the shelter, to the right of the bus: the shelter opens to the bus lane and nothing stands in the general lanes.
    let best = null;
    for (let i = 0; i + 3 < p.f.length; i += 2) {
      const [ax, az, bx, bz] = p.f.slice(i, i + 4), l2 = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2));
      const dx = ax + (bx - ax) * t - x, dz = az + (bz - az) * t - z, d = Math.hypot(dx, dz);
      if (!best || d < best[0]) best = [d, dx * -tz + dz * tx];
    }
    assert.ok(best[1] > .77 && best[1] < 1.2, 'fence 0.77 to 1.2 m behind the middle of the shelter: ' + best);
  }
  for (let i = 1; i < p.s.length; i++) assert.ok(Math.hypot(p.s[i][0] - p.s[i - 1][0], p.s[i][1] - p.s[i - 1][1]) > 12, 'shelters clear of each other');
}
const mean = n / D.length;
assert.ok(mean > 1.9 && mean < 2.7, 'about 2.3 shelters a stop, as in the city figures: ' + mean);

// the owner closes: the shelters are taken back
globalThis.document = { baseURI: 'http://x/' }; globalThis.fetch = async () => ({ json: async () => D });
let shut = false; const scene = { userData: {} };
createMedianStops({ THREE: {} }, scene, () => shut);
await new Promise(r => setTimeout(r, 20)); assert.equal(scene.userData.md.length, n);
const blocked = scene.userData.crossesMedian;
const bus = { platform: () => ({ queue:1, active:[{ route:{ no:'101' } }] }) };
for (const stop of scene.userData.md) {
  const { x, z, tx, tz } = stop;
  assert.equal(blocked(x, z, x - 2 * tz, z + 2 * tx), true, 'the back of the shelter is fenced');
  assert.equal(blocked(x, z, x + tz, z - tx), false, 'the bus lane is accessible');
  const wait = createShelterWait(null, { seoul:1, bus });
  const rider = { x:x + tx*60, z:z + tz*60, hs0:1 };
  const ctx = { px:x, pz:z, crossesMedian:blocked, unseen:(u,v) => Math.hypot(x-u, z-v) > 16 };
  const step = t => wait.frame(1, t, 8, [stop], [], [rider], ctx);
  for (let t = 0; t < 6; t++) step(t);
  assert.equal(wait.stats.joined, 1, 'even a curved island has an unseen approach');
  assert.ok(!blocked(rider.x, rider.z, rider.st.x, rider.st.z));
  rider.x = rider.st.x; rider.z = rider.st.z;
  step(WAIT_LONG + 7);
  assert.equal(wait.stats.gaveUp, 1);
  assert.ok(!blocked(...rider.pts), 'walk away along the platform');
}
for (const { f } of D) {
  const [x, z, u, v] = f, len = Math.hypot(u - x, v - z), tx = (u - x) / len, tz = (v - z) / len;
  const across = d => blocked(x + tx*d - tz, z + tz*d + tx, x + tx*d + tz, z + tz*d - tx);
  assert.ok(across(len / 2));
  assert.ok(!across(-1), 'the crossing beyond the first post stays open');
}
shut = true; await new Promise(r => setTimeout(r, 1100)); assert.equal(scene.userData.md.length, 0);
assert.equal(scene.userData.crossesMedian, undefined);

const ground = (x, z) => 10 + x * .02, count = near => {
  const o = fence([0, 0, 12, 0, 24, 1], ground, () => near, { P: [], N: [], C: [], I: [] });
  assert.ok(o.P.every(Number.isFinite) && o.N.every(Number.isFinite));
  for (let i = 0; i < o.P.length; i += 3) { const y = o.P[i + 1] - ground(o.P[i], 0); assert.ok(y > -.01 && y < 1.14, 'fence stands on the slab: ' + y); }
  // every face looks the way its normal says
  for (let i = 0; i < o.I.length; i += 3) {
    const v = k => o.P.slice(o.I[i + k] * 3, o.I[i + k] * 3 + 3), [a, b, c] = [v(0), v(1), v(2)], e = b.map((q, j) => q - a[j]), f = c.map((q, j) => q - a[j]), m = o.N.slice(o.I[i] * 3, o.I[i] * 3 + 3);
    assert.ok((e[1] * f[2] - e[2] * f[1]) * m[0] + (e[2] * f[0] - e[0] * f[2]) * m[1] + (e[0] * f[1] - e[1] * f[0]) * m[2] > 0, 'winding');
  }
  return o.I.length / 3;
};
const near = count(true), far = count(false);
assert.ok(far < 500 && near < 2000, `${near} / ${far} triangles for 24 m`);
console.log(`[PASS] median stops: ${D.length} platforms, ${n} shelters (${mean.toFixed(1)} each), fence ${near} / ${far} triangles per 24 m`);
