// Service drops of the alley poles (public/app-ext/service-drops.js, src/street-poles.js): wires from a pole to the walls near it, in the mesh of the street wires.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serviceDrop } from '../public/app-ext/service-drops.js';
const src = readFileSync('src/street-poles.js', 'utf8');
const box = (x0, z0, x1, z1, top) => ({ x0, z0, x1, z1, top, pts: [x0, z0, x1, z0, x1, z1, x0, z1] });
const run = (blds, p = { x: 0, y: 20, z: 0, yaw: 0 }) => {
  p.at = (x, z) => blds.filter(b => x > b.x0 - 20 && x < b.x1 + 20 && z > b.z0 - 20 && z < b.z1 + 20);
  assert.equal(serviceDrop(p), p.drop);
  const drops = [];
  for (let i = 0; i < 72; i += 24) if (p.drop[i + 1]) drops.push([...p.drop.slice(i, i + 24)]);
  drops.ends = p.ends;
  return drops;
};
const house = box(3, -5, 12, 5, 30), across = box(-20, -5, -9, 5, 29);
const two = run([house, across]);
assert.equal(two.ends.length, 2);
assert.equal(two.length, 3, 'the free place takes the telephone line of the nearest house');
assert.ok(Math.abs(two[0][21] - 2.7) < 1e-4 && Math.abs(two[1][21] + 8.7) < 1e-4 && Math.abs(two[2][21] - 2.7) < 1e-4, 'they end at the brackets on the walls, the nearest first');
for (const d of two.slice(0, 2)) { assert.ok(Math.abs(d[1] - 27.6) < 1e-4, 'from the low voltage rack'); assert.ok(d[22] > 24 && d[22] < 27, 'at the second or third floor'); }
assert.equal(run([box(3, -5, 12, 5, 60)]).length, 0, 'a tall building takes its power underground');
assert.equal(run([box(3, -5, 12, 5, 22)]).length, 0, 'nor to a low shed');
assert.equal(run([box(3, -5, 4, 5, 29), box(6, -5, 12, 5, 29)]).ends.length, 1, 'no wire through one house to the next');
assert.equal(run([house, across, box(-5, 6, 5, 12, 30), box(-5, -12, 5, -6, 30)]).length, 3, 'three at most');
assert.match(src, /coverAt\(x, z\) === 3\) return true/, 'no pole in the water');
// The brackets (public/props-ext/drop-fittings.js) are drawn at every end, also on a machine so slow that each wall uses up the time of its turn.
{
  const THREE = await import('three'), { createDropFittings } = await import('../public/props-ext/drop-fittings.js'), { FACE } = await import('../public/props-ext/facade-relief.js');
  const every = globalThis.setInterval, now = performance.now, frame = globalThis.requestAnimationFrame, stop = globalThis.cancelAnimationFrame, game = globalThis.__game;
  let tick = null, clock = 0;
  globalThis.setInterval = f => { tick = f; return 0; };
  globalThis.requestAnimationFrame = f => { f(); return 0; };
  globalThis.cancelAnimationFrame = () => {};
  performance.now = () => clock += 5;
  try {
    const homes = [house, across, box(-2, 6, 2, 12, 30)], p = { x: 0, y: 20, z: 0, at: () => homes }, scene = new THREE.Scene(), F = new Float32Array(FACE);
    for (const b of homes) b.k = 2;
    serviceDrop(p);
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
console.log('[PASS] service drops: up to three a pole, on the walls, none through a house');
