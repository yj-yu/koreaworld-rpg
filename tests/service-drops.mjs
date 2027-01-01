// Wires of the alley poles (public/app-ext/service-drops.js, src/street-poles.js, `pole` of public/app-ext/road-models.js): spans, telecom bundles,
// service drops, ties between rows, all in one line mesh, and the pole they hang on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { BANK, BUNDLES, POWER, drops, fill, lay, span } from '../public/app-ext/service-drops.js';
import { roadModel } from '../public/app-ext/road-models.js';
import { placePoles } from '../src/street-poles.js';
const src = readFileSync('public/props/street-poles.js', 'utf8');
const box = (x0, z0, x1, z1, top) => ({ x0, z0, x1, z1, top, pts: [x0, z0, x1, z0, x1, z1, x0, z1] });
const at = blds => (x, z) => blds.filter(b => x > b.x0 - 20 && x < b.x1 + 20 && z > b.z0 - 20 && z < b.z1 + 20);
const pole = (x, z, blds = [], more) => ({ x, y: 20, z, yaw: 0, at: at(blds), ...more });

// Drops: power wires of 24 numbers each, from the rack to the walls, none through a house
const run = blds => { const p = pole(0, 0, blds), [far] = drops(p), o = []; for (let i = 0; i < far.length; i += 24) o.push([...far.slice(i, i + 24)]); o.ends = p.ends; return o; };
const house = box(3, -5, 12, 5, 30), across = box(-20, -5, -9, 5, 29), two = run([house, across]);
assert.equal(two.length, 2); assert.equal(two.ends.length, 2, 'a bracket for each');
assert.ok(Math.abs(two[0][21] - 2.7) < 1e-4 && Math.abs(two[1][21] + 8.7) < 1e-4, 'they end at the brackets on the walls, the nearest first');
for (const d of two) { assert.ok(Math.abs(d[1] - 27.94) < 1e-4, 'from the low voltage rack'); assert.ok(d[22] > 24 && d[22] < 27.3, 'at the second or third floor'); }
assert.equal(run([box(3, -5, 12, 5, 60)]).length, 0, 'a tall building takes its power underground');
assert.equal(run([box(3, -5, 12, 5, 22)]).length, 0, 'nor to a low shed');
assert.equal(run([box(3, -5, 4, 5, 29), box(6, -5, 12, 5, 29)]).length, 1, 'no wire through one house to the next');
assert.ok(drops(pole(0, 0, [house]))[1].length >= 48, 'telephone and cable reach the house too');

// The first span between the old 20% and 40% probes can cross a
// narrow wall. Aim for another corner, or omit the lead if none clears.
{
  const target = box(12, -2, 20, 2, 30);
  const obstacle = (top, z1 = 1) => ({ ...box(3.43, -1, 3.53, z1, top), tank: true });
  for (const x of [0, 215000, -153000]) {
    const shift = b => ({ ...b, x0: b.x0 + x, x1: b.x1 + x, pts: b.pts.map((v, i) => i % 2 ? v : x + v) });
    const from = b => pole(x, 0, [target, b].map(shift));
    const blocked = from(obstacle(29)), [main, phone] = drops(blocked);
    assert.equal(main.length + phone.length, 0);
    assert.deepEqual(blocked.ends, []);
    const alternate = from(obstacle(29, 0));
    drops(alternate);
    assert.equal(alternate.ends.length, 1);
    assert.ok(alternate.ends[0].z > 0, 'a free corner remains');
    const [high, low] = drops(from(obstacle(26.6)));
    assert.equal(high.length, 24, 'power clears the lower roof');
    assert.equal(low.length, 0, 'telecom does not clear the roof');
    assert.ok(drops(from(obstacle(24))).every(a => a.length), 'both clear a short obstacle');
  }
  // A crest sampled above a short roof cannot supply a positive slab
  // height. It must not make the floor search count down forever.
  const previous = globalThis.__game;
  try {
    globalThis.__game = { heightAt: () => 31 };
    assert.deepEqual(drops(pole(0, 0, [target])).map(a => a.length), [0, 0]);
  } finally {
    globalThis.__game = previous;
  }
}

// Spans: heights by the KEPCO rules, at both ends on the insulators
const a = pole(0, 0), b = pole(0, 35), [far, near] = span(a, b), ys = v => [...v].filter((_, i) => i % 3 === 1);
assert.equal(far.length / 36, POWER.length + BUNDLES.length * 4, 'each bundle keeps four cables in the distance');
assert.ok(near.length / 36 >= BUNDLES.reduce((n, q) => n + q[3] - 4, 0), 'and is thicker close up');
for (const L of [20, 40, 52]) { const s = span(a, pole(0, L)); assert.ok(Math.min(...ys(s[0]), ...ys(s[1])) > 25, `telecom hangs 5 m or more above the alley over ${L} m`); }
const low = Math.min(...POWER.filter(p => p[1] < 9).map(p => p[1])), top = Math.max(...BUNDLES.map(q => q[1]));
assert.ok(low - top > .6, 'telecom at least 0.6 m under the low voltage');
assert.equal(span(pole(0, 0, [box(-3, 10, 3, 25, 40)]), pole(0, 35, [box(-3, 10, 3, 25, 40)])), null, 'no line through a building');

// Rows are tied to each other over a crossing, once, and the buffer is never overrun
const row = z => { const o = []; for (let k = 0; k < 3; k++) o.push(pole(0, z + k * 35, [], k ? { prev: o[k - 1] } : {})); o.forEach(lay); return o; };
const all = [...row(0), ...row(100)], out = new Float32Array(20000), n = fill(all, 0, 85, out), per = v => v[0].length + v[1].length;
assert.equal(n, all.filter(p => p.prev).reduce((s, p) => s + per(p.lines[1]), 0) + per(span(all[2], all[3])), 'four spans and one tie of 30 m');
// While a street loads its poles are laid out anew, one map tile after the other. The old ones go: a tie used to keep the pole it
//   led to, that one the pole before it, and with each the houses around it (40 visits to a home left 96 such layouts, 15 MB)
{
  (await import('node:v8')).setFlagsFromString('--expose_gc');
  const gc = (await import('node:vm')).runInNewContext('gc'), old = [], lay3 = z => { const r = row(z); for (const p of r) old.push(new WeakRef(p)); return r; };
  let A = lay3(0), B = lay3(100), m = 0;
  for (let i = 0; i < 20; i++) { if (i % 2) A = lay3(0); else B = lay3(100); m = fill([...A, ...B], 0, i % 2 ? 60 : 110, out); }
  assert.equal(m, n, 'the same wires after every new layout');
  for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, 20)); gc(); }
  assert.equal(old.filter(r => r.deref()).length, A.length + B.length, 'only the poles in use stay in memory');
}
const small = new Float32Array(500); assert.ok(fill(all, 0, 85, small) <= 500);
const away = fill(all, 1000, 0, out); assert.ok(away > 0 && away < n, 'fewer cables in the distance');
assert.ok(BANK > 0 && BANK < 1);

// The pole: 11.6 m of the 14 m pole above ground, 190 mm at the top, 1/75 taper, transformers folded away until asked for
for (const level of [0, 1, 2]) {
  const g = roadModel(THREE, 'pole', level), P = g.attributes.position, [one, bank] = g.morphAttributes.position;
  let base = 0, up = 0, single = 0, more = 0;
  for (let i = 0; i < P.count; i++) {
    const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)], f1 = Math.hypot(one.getX(i), one.getY(i), one.getZ(i)), f2 = Math.hypot(bank.getX(i), bank.getY(i), bank.getZ(i));
    if (f1 || f2) { assert.ok(!x && y === 7 && !z && !(f1 && f2), 'a folded vertex belongs to one part'); f1 ? single++ : more++; if (y + (f1 ? one : bank).getY(i) < 8.1 && f2) assert.fail("transformers hang above the telecom lines"); continue; }
    if (Math.abs(y - 11.6) < .001) up = Math.max(up, Math.hypot(x, z)); if (y < -.1) base = Math.max(base, Math.hypot(x, z));
  }
  assert.ok(up <= .096 && up > .05 && base > .17 && base < .18, `190 mm at the top, 35 cm at the ground (${up}, ${base})`);
  assert.ok(single && more, 'one transformer, or a bank of three');
}

// Placement: a refused place is tried again a little further on, and none stands on the pavement of a main street
const go = roads => placePoles({ roads, heightAt: () => 0, isBlocked: () => false });
const alley = { c: 5, w: 6, pts: [[0, 0], [190, 0]] }, lane = { c: 5, w: 4, pts: [[52, 0], [52, 60]] };
const row1 = go([alley, lane]).filter(p => Math.abs(p.z) < 6);
assert.ok(row1.length >= 4 && row1.slice(1).every(p => p.prev), 'the line goes on past a side lane');
assert.equal(go([{ c: 5, w: 4, pts: [[0, 0], [160, 0]] }, { c: 1, w: 16, pts: [[0, 14], [160, 14]] }]).filter(p => p.z > 0).length, 0, 'none on the pavement of a main street');
assert.match(src, /coverAt\(x, z\) === 3\) return true/, 'no pole in the water');
// The brackets (public/props-ext/drop-fittings.js) are drawn at every end, also on a machine so slow that each wall uses up the time of its turn.
{
  const { createDropFittings } = await import('../public/props-ext/drop-fittings.js'), { FACE } = await import('../public/props-ext/facade-relief.js');
  const every = globalThis.setInterval, now = performance.now, frame = globalThis.requestAnimationFrame, stop = globalThis.cancelAnimationFrame, game = globalThis.__game;
  let tick = null, clock = 0;
  globalThis.setInterval = f => { tick = f; return 0; };
  globalThis.requestAnimationFrame = f => { f(); return 0; };
  globalThis.cancelAnimationFrame = () => {};
  performance.now = () => clock += 5;
  try {
    const homes = [house, across, box(-2, 6, 2, 12, 30)], p = pole(0, 0, homes), scene = new THREE.Scene(), F = new Float32Array(FACE);
    for (const b of homes) b.k = 2;
    lay(p);
    assert.equal(p.ends.length, 3);
    const { boxPool } = await import('../public/props-ext/box-pool.js');
    const pool = boxPool(THREE, scene);
    globalThis.__game = { st: { pos: { x: 0, z: 0 } }, streetPoles: { items: [p] }, heightAt: () => 20 };
    const parts = createDropFittings({ THREE }, scene, { faces: () => F });
    for (let i = 0; i < 6; i++) tick();
    const st = scene.userData.dropFittings;
    assert.equal(st.ends.length, 3);
    assert.ok(st.boxes > 18 && st.boxes <= 160 && pool.count === st.boxes);
    parts.dispose();
    assert.equal(pool.count, 0);
    pool.release();
  } finally { globalThis.setInterval = every; performance.now = now; globalThis.requestAnimationFrame = frame; globalThis.cancelAnimationFrame = stop; globalThis.__game = game; }
}
// A covered market street: no wire through its roof or under it, the high voltage over it stays (street-poles.js roofNear)
{
  const roof = top => (x, z) => Math.abs(z - 15) < 4 ? 20 + top : -Infinity, two = more => [pole(0, 0, [], more), pole(0, 30, [], more)];
  const free = span(...two()), low = span(...two({ roof: roof(7) })), high = span(...two({ roof: roof(11.5) }));
  assert.ok(low && low[0].length < free[0].length, 'the telecom bundle does not run through the roof');
  for (const a of low) for (let k = 0; k < a.length; k += 3) assert.ok(Math.abs(a[k + 2] - 15) >= 4 || a[k + 1] > 27);
  assert.equal(high, null, 'no line where the roof is as high as the wires');
  const under = pole(0, 0, [house], { roof: () => 27.5 });
  drops(under); assert.equal(under.ends.length, 0, 'no drop to a wall under the roof');
}
console.log('[PASS] service drops: spans, telecom bundles, ties, drops on the walls, the 14 m pole and its transformers');
