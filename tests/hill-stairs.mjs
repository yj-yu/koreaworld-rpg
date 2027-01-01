// Stairs of hillside alleys (public/props-ext/hill-stairs.js): only steep paths between houses, level treads over the ground, box budget, a floor to walk on.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MAX, createHillStairs, stretches, track, treads } from '../public/props-ext/hill-stairs.js';
import { solidsOf } from '../public/traffic-ext/moving-solids.js';

assert.deepEqual(stretches(40, t => t * .1, () => true), [], 'a gentle lane stays a ramp');
assert.deepEqual(stretches(40, t => t * 1.2, () => true), [], 'a cliff in the ground map is no stair');
assert.equal(stretches(40, t => t * .35, () => true).length, 1);
assert.equal(stretches(40, t => -t * .35, t => Math.abs(t - 20) > 2).length, 2, 'open where a street crosses');
for (const g of [.26, .4, .7]) {
  const r = Math.max(.15, Math.min(.2, g * .32)), s = t => t * g + .03 * Math.sin(t), T = treads(12, s, r);
  assert.ok(T.length > 10);
  T.forEach(([a, b, y], i) => {
    for (let t = a; t < b - .08; t += .05) assert.ok(y > s(t) - .03, 'the slope does not come through a tread');
    if (i) assert.ok(y - T[i - 1][2] < .24 && y >= T[i - 1][2] && Math.abs(a - T[i - 1][1]) < 1e-9);
  });
  assert.ok(T.at(-1)[2] - s(12) < .06, 'ends level with the way above');
}
const [x, , ux, uz] = track([[0, 0], [5, 0], [5, 5]]).at(5);
assert.ok(x === 5 && Math.abs(ux - uz) < 1e-9, 'turns with a bend');

// a small world: a path uphill along z with a house on its left, a street at the foot, a path along a second street
const H = (x, z) => 50 + Math.max(0, Math.min(20, z - 10)) * .36, P = { x: 100, y: 50, z: 6 };
const house = (x0, z0, x1, z1) => ({ pts: new Float32Array([x0, z0, x1, z0, x1, z1, x0, z1]), x0, z0, x1, z1, top: 70, k: 2 });
const roads = [
  { c: 7, w: 2.6, pts: [[100, 2], [100, 36]] },
  { c: 5, w: 3.4, pts: [[60, 2], [140, 2]] },
  { c: 7, w: 2.6, pts: [[60, 2], [60, 36]] }, { c: 7, w: 2.6, pts: [[62.4, 2], [62.4, 36]] },
  { c: 4, w: 6, pts: [[130, 0], [130, 40]] }, { c: 7, w: 2.6, pts: [[134.5, 0], [134.5, 40]] },
];
const list = [house(65, 12, 72, 24), house(90, 12, 98.9, 24), house(104, 12, 112, 24)];
const collider = { byChunk: { get: k => k === '0,0' ? list : undefined }, roadAt: () => -Infinity, roadReady: () => true };
globalThis.requestAnimationFrame = f => setTimeout(f, 0); globalThis.cancelAnimationFrame = clearTimeout;
globalThis.__game = { heightAt: H, st: { pos: P }, streamer: { collider, roadsOfChunk: (a, b) => a || b ? [] : roads, hasTerrainAt: () => true } };
const scene = new THREE.Scene(), part = createHillStairs({ THREE }, scene);
await new Promise(r => setTimeout(r, 900));
const st = scene.userData.hillStairs, F = st.all[0];
assert.equal(st.flights, 1, 'no stairs on the pavement of a steep street');
assert.ok(st.boxes > 30 && st.boxes <= MAX && MAX * 12 <= 2000);
for (const [x, y, z, , , w, h, d] of F.steps) {
  assert.ok(x - w / 2 > 98.66 && x + w / 2 < 101.7, 'between the walls');
  assert.ok(Math.abs((h * 20) % 1 - .046) < 1e-6 && w > .9 && d > .15, 'told apart by box-surface.js');
  assert.ok(y - h / 2 < H(x, z - d / 2), 'reaches into the ground');
}
const S = solidsOf(collider);
for (let z = 11; z < 29; z += .5) {
  const y = S.top(100, z, H(100, z) + 1);
  assert.ok(y > H(100, z) - .05 && y < H(100, z) + .3, `floor on the stairs ${z}`);
  const p = { x: 100, z }; S.push(p, .35, y + .5, y + .5, {});
  assert.ok(p.x === 100 && p.z === z, 'free to walk up the middle');
}
const rail = F.solid.find(q => q.rail), p = { x: rail.x, z: rail.z };
S.push(p, .35, (rail.y0 + rail.y1) / 2 - .4, 0, {});
assert.ok(Math.hypot(p.x - rail.x, p.z - rail.z) > .3, 'the handrail stops people');
const drawn = st.boxes;
P.x = 5000; await new Promise(r => setTimeout(r, 700));
assert.equal(S.list.length, 0);
part.dispose();
console.log(`hill-stairs: ok (${F.steps.length} treads, ${drawn} boxes)`);
process.exit(0);
