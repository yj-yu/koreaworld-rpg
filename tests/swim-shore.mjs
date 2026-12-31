import assert from 'node:assert/strict';
import { Vector3, Raycaster, Mesh, MeshBasicMaterial, BufferAttribute } from 'three';
import { createSwim } from '../public/swim/swim.js';
import { makeLakeGeo } from '../src/streamer.js';
import { bankGuide, findBank } from '../public/swim/shore.js';

const wet = { S: 0, deep: true };
const water = x => x < 2 ? wet : null;
function scan(sample, height) {
  const search = findBank(0, 0, 0, 1.7, sample, height);
  for (let i = 0; i <= 192; i++) {
    const result = search.next();
    if (result.done) return result.value;
  }
  assert.fail('scan exceeded its budget');
}
assert.equal(scan(water, () => 1.7).x, 2);
assert.equal(scan(water, x => x < 3 ? 3 : 0), null, 'do not look through a wall');
assert.equal(scan(water, () => NaN), null);
assert.equal(scan(() => wet, () => 0), null);
assert.equal(scan(x => x < 2 ? { S: 10, deep: true } : null, () => 0), null);
assert.equal(scan(water, () => 1.701), null);

let probes = 0;
const notes = [];
const guide = bankGuide(() => { probes++; return wet; }, () => 0, 1.7, t => notes.push(t));
const pos = { x: 0, z: 0 };
guide.update(pos, 0, false, 0);
assert.equal(probes, 0);
guide.update(pos, 0, true, 0);
assert.equal(probes, 4);
guide.update({ x: 5, z: 0 }, 0, false, 1);
assert.equal(probes, 4, 'stale scan cancelled');
for (let i = 0; i < 120; i++) {
  const before = probes;
  guide.update(pos, 0, true, i / 60);
  assert.ok(probes - before <= 4);
}
assert.equal(notes.length, 1);
assert.match(notes[0], /다른 곳/);

// A length earns fun. Floating in place doesn't.
{
  const actions = [], st = { mode: 'walk', pos: new Vector3(), yaw: 0, camYaw: Math.PI };
  const G = { st, season: { month: 8 }, coverAt: () => 3, heightAt: () => 0, life: { act: fx => actions.push(fx) } };
  const swim = createSwim({ G, THREE: { Vector3, Raycaster } });
  for (let i = 0; i < 600; i++) st.swim(.05, 0, 0, false);
  assert.deepEqual(actions, []);
  for (let i = 0; i < 1000 && st.pos.z < 51; i++) st.swim(.05, 1, 0, true);
  assert.deepEqual(actions, ['fun', 'fun']);
  swim.dispose();
}

// Swim east into a 3 m quay. Its northern end has a low step.
const st = { mode: 'walk', pos: new Vector3(), yaw: Math.PI / 2, camYaw: -Math.PI / 2 };
const G = { st, season: { month: 8 }, coverAt: x => x < 8 ? 3 : 0,
  heightAt: (x, z) => x < 8 ? 0 : z < -3 ? .8 : 3 };
const messages = [];
const swim = createSwim({ G, toast: s => messages.push(s), THREE: { Vector3, Raycaster } });
for (let i = 0; i < 150; i++) {
  assert.ok(st.swim(.1, 1, 0, true));
  assert.ok(st.pos.x < 8 && st.pos.y < 1, 'must not climb through a high quay');
}
assert.equal(messages.filter(s => s.includes('북')).length, 1, messages.join(', '));
st.camYaw = 0;
for (let i = 0; i < 44; i++) st.swim(.1, 1, 0, true);
st.camYaw = -Math.PI / 2;
for (let i = 0; i < 80 && swim.on; i++) st.swim(.1, 1, 0, true);
assert.ok(!swim.on && st.pos.x >= 8 && st.pos.z < -3);
assert.equal(st.pos.y, .8);
swim.dispose();

// A Seoul lake: the bed is dug for drawing only and heightAt stays at the surface. People swim there, but stay dry on a road over it.
const clock = performance.now.bind(performance); performance.now = () => clock() + 5e3; // the water meshes are looked up once a second
const pool = (depth, flag) => { const m = new Mesh(makeLakeGeo({ pos: new Float32Array([-60, 15, -60, -60, 15, 60, 60, 15, -60, 60, 15, 60]), bed: new Float32Array([depth, flag, depth, flag, depth, flag, depth, flag]), idx: new Uint32Array([0, 1, 2, 2, 1, 3]) }), new MeshBasicMaterial()); m.name = 'water'; m.updateMatrixWorld(); return m; };
function lake(mesh, ground, deck = 0) {
  const s = { mode: 'walk', pos: new Vector3(0, ground + deck, 0), yaw: 0, camYaw: 0, onGround: true };
  const w = createSwim({ G: { st: s, season: { month: 8 }, scene: { traverse: f => f(mesh) }, coverAt: () => 3, heightAt: () => ground, surfaceAt: () => ground + deck }, toast() {}, THREE: { Vector3, Raycaster } });
  const swims = s.swim(.1, 0, 0, false); w.dispose(); return swims;
}
assert.ok(lake(pool(.95, 1), 15) && lake(pool(.95, 1), 18), 'swims in a lake whose collision ground is at or above the surface');
assert.ok(!lake(pool(.95, 1), 15, .1), 'a road across the lake stays dry');
assert.ok(!lake(pool(0, 0), 14.8), 'a shallow stream is waded');

// The river level can differ between two terrain tiles. That step is water, not a wall. A teleport ends the climb out of the water.
{
  const s = { mode: 'walk', pos: new Vector3(-4, 0, 0), yaw: Math.PI / 2, camYaw: -Math.PI / 2 };
  const w = createSwim({ G: { st: s, season: { month: 8 }, coverAt: x => x < 30 ? 3 : 0, heightAt: x => x < 0 ? 0 : 12 }, toast() {}, THREE: { Vector3, Raycaster } });
  for (let i = 0; i < 100; i++) s.swim(.1, 1, 0, true);
  assert.ok(s.pos.x > 5 && s.pos.y > 10, 'swims past a step of the river level');
  for (let i = 0; i < 400 && s.swimP?.climb === undefined; i++) s.swim(.1, 1, 0, true);
  assert.ok(s.swimP.climb < 1); s.pos.set(500, 12, 500); s.swim(.1, 0, 0, false);
  assert.ok(s.pos.x === 500 && s.pos.z === 500, 'a teleport is not undone'); w.dispose();
}
// Looking for the waters in sight reads no vertices: a resting shape would be handed back by the card (public/lib/geometry-rest.js).
{
  const far = pool(3, 1), near = pool(3, 1), empty = pool(3, 1); far.position.x = 5000; far.updateMatrixWorld(); empty.geometry.setAttribute('position', new BufferAttribute(new Float32Array(0), 3));
  let reads = 0; const P = far.geometry.attributes.position, kept = P.array;
  Object.defineProperty(P, 'array', { get() { reads++; return kept; }, set() {}, configurable: true });
  globalThis.__koopRest = { hasData: a => (a === P ? 12 : a.array.length) > 0 };
  const s = { pos: new Vector3(0, 15, 0), mode: 'walk', vel: new Vector3() }, seen = [];
  const w = createSwim({ G: { st: s, season: { month: 8 }, scene: { traverse: f => { for (const m of [far, near, empty]) f(m); } }, coverAt: () => 0, heightAt: () => 10, surfaceAt: () => 10 }, toast() {}, THREE: { Vector3, Raycaster: class extends Raycaster { intersectObjects(list, deep) { seen.push(list.length); return super.intersectObjects(list, deep); } } } });
  s.yaw = s.camYaw = 0; s.onGround = true; for (let i = 0; i < 5; i++) s.swim(.1, 0, 0, false);
  delete globalThis.__koopRest;
  assert.ok(seen.length && seen.every(n => n === 2), 'both filled waters are candidates, the empty one is not');
  assert.equal(reads, 0, 'the water 5 km away is never read');
  w.dispose();
}
console.log('[PASS] Bounded shore search, high quay, northern step, climb and cooldown');
