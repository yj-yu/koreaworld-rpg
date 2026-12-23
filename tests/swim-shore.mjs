import assert from 'node:assert/strict';
import { Vector3, Raycaster } from 'three';
import { createSwim } from '../public/swim/swim.js';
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
console.log('[PASS] Bounded shore search, high quay, northern step, climb and cooldown');
