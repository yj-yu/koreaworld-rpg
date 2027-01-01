// Bukchon: views, visiting hours, noise, the knot, the things at the walls, and the words in English. Fast, no browser.
import assert from 'node:assert/strict';
import * as R from '../public/visit/bukchon-core.js';
import { rows } from '../public/props-ext/sharosu-gil.js';

assert.equal(R.visitors(9.99), false); assert.equal(R.visitors(10), true); assert.equal(R.visitors(16.99), true); assert.equal(R.visitors(17), false);

// views: the camera looks along -yaw, and only from the foot mark
assert.equal(R.VIEWS.length, 8);
for (const v of R.VIEWS) {
  const yaw = -v.h * Math.PI / 180;
  assert.equal(R.aim(v, v.x, v.z, yaw, .1), 'ok'); assert.equal(R.aim(v, v.x, v.z, yaw + 4 * Math.PI, .1), 'ok', 'turning on the spot does not matter');
  assert.equal(R.aim(v, v.x, v.z, yaw + .5), 'right'); assert.equal(R.aim(v, v.x, v.z, yaw - .5), 'left'); assert.equal(R.aim(v, v.x + 3, v.z, yaw), 'far'); assert.equal(R.aim(v, v.x, v.z, yaw, .9), 'up');
  assert.equal(!!v.red, R.inQuarter(v.x, v.z) && v.n !== 8, `view ${v.n} in or out of the lanes with hours`);
}
{ const kept = {}; let last; for (const v of R.VIEWS) last = R.stamp(kept, v.n); assert.deepEqual(last, { first: true, all: true, n: 8 }); assert.deepEqual(R.stamp(kept, 3), { first: false, all: false, n: 8 }); }

// noise: walking never, a short run past a door never, running on does, sooner after hours, and a neighbour is not called twice in a row
{
  const run = (o, s) => { const q = R.createQuiet(); for (let t = 0; t < s; t += .05) if (q.step(.05, { d: 5, ...o })) return t; return null; };
  assert.equal(run({ speed: 1.4, h: 22 }, 60), null); assert.equal(run({ speed: 5, h: 22 }, 2), null);
  const night = run({ speed: 5, h: 22 }, 20), day = run({ speed: 5, h: 12 }, 20); assert.ok(night > 2 && night < 4 && day > night); assert.ok(run({ shout: true, h: 23 }, 1) !== null); assert.equal(run({ speed: 5, h: 22, d: 40 }, 20), null);
  const q = R.createQuiet(); let n = 0; for (let t = 0; t < 40; t += .05) n += q.step(.05, { speed: 5, d: 3, h: 22 }); assert.equal(n, 1);
}
// the knot
{
  const even = R.createKnot(); let t = 0; assert.equal(even.hand('R', t), 'wrong'); assert.equal(even.hand('L', t += 1), 'loop'); assert.equal(even.hand('R', t += 1), 'loop');
  let r; for (let i = 0; i < 16; i++) r = even.hand(i & 1 ? 'R' : 'L', t += 1); assert.equal(r, 'done'); assert.equal(even.stars(), 3);
  const hasty = R.createKnot(); t = 0; hasty.hand('L', t += 1); hasty.hand('R', t += 1); let n = 0; while (hasty.hand(n++ & 1 ? 'R' : 'L', t += .1) !== 'done') assert.ok(n < 40); assert.equal(hasty.stars() < 3, true);
  const lop = R.createKnot(); lop.hand('L', 1); lop.hand('R', 2); let k = 0; while (lop.hand('L', 3 + k) !== 'skew') assert.ok(++k < 9); assert.ok(lop.L < .6, 'one cord alone does not close it');
  const w = K => { const X = R.cordLine(K).slice(20, -20).map(p => p[0]); return Math.max(...X) - Math.min(...X); }; assert.ok(w(even) < .7 * w(lop), 'the knot gets smaller as it is drawn tight'); assert.ok(R.cordLine(even).flat().every(Number.isFinite));
}
// things at the walls: a straight lane between two walls with one gate
{
  const box = (x0, x1, z0, z1, h) => ({ pts: [x0, z0, x1, z0, x1, z1, x0, z1], x0, x1, z0, z1, h }), L = rows([[0, 0], [0, -60]], 1.2), polys = [box(-9, -3, -62, 2, 4), box(3, 9, -62, 2, 4), box(2.7, 3.4, -31, -28.4, 3)];
  const d = R.dress(L, polys); assert.equal(d.items.filter(i => i.kind === 'gate').length, 1); assert.equal(d.items.filter(i => i.kind === 'plate').length, 1);
  for (const i of d.items) { assert.ok(Math.abs(i.x) < 3.01 && Math.abs(i.x) > 2.5, i.kind); if (!['gate', 'plate', 'lamp'].includes(i.kind) && i.x > 0) assert.ok(i.z < -32 || i.z > -27.4, 'nothing before a gate'); assert.ok(Math.sin(i.yaw) * i.x < 0, 'looks into the lane'); }
  assert.ok(d.items.length > 8); assert.deepEqual(R.dress(L, polys).items, d.items);
}
console.log('visit-bukchon ok');
