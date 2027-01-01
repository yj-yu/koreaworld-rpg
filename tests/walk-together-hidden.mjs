// node tests/walk-together-hidden.mjs
// Walking together (npc-sim.js): a family member is moved next to a relative
// only where the player cannot see either of them. Distance from the camera
// alone let a walker 36 m ahead, in plain view, jump to a relative.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { create } from '../public/npc/npc-sim.js';

const raw = fs.readFileSync('public/data/citizens/capacity.bin');
const cam = new THREE.PerspectiveCamera(70, 16 / 9, .3, 3000); cam.position.set(0, 1.7, 0);
const sim = create(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), { econ: false, cam });
sim.so.J = JSON.parse(fs.readFileSync('public/data/npc/social.json', 'utf8'));
let id = 0;
// one family: two replicas of the same model citizen, both 50 m from the camera
const family = () => {
  const agent = ++id;
  return [[50, 0], [0, 50]].map(([x, z], replica) => ({
    isCrowd: true, hs0: agent * 2 + replica, x, y: 0, z, spd: 1.2, yaw: 0, ch: {}, pts: [],
    npc: { uuid: agent + ':' + replica, displayName: '김' + replica, sim: { agent, replica } },
  }));
};
const run = unseen => {
  sim.o.unseen = unseen;
  const [a, b] = family(), before = [b.x, b.z];
  a._tv = b._tv = 2;
  sim.tick([a, b], .6);
  return { a, b, moved: b.x !== before[0] || b.z !== before[1] };
};

// both out of sight: the pair is brought together
let r = run(() => true);
assert.ok(r.moved && r.a._cp === r.b && Math.hypot(r.b.x - r.a.x, r.b.z - r.a.z) < 1, 'hidden pair walks together');
assert.equal(r.a._tv, -1);
assert.equal(r.b._tv, -1);
// the walker who would vanish is in view: stays where it is
r = run((x, z) => !(x === 0 && z === 50));
assert.ok(!r.moved && !r.a._cp && !r.b._cp, 'visible walker is not moved');
// the place it would appear is in view: no one is moved either
r = run((x, z) => !(x === 50 && z === 0));
assert.ok(!r.moved && !r.a._cp && !r.b._cp, 'no one appears in view');
// Both starts are hidden, but the shoulder next to either person would
// be visible, or would be outside the pavement.
const starts = (x, z) => x === 50 && z === 0 || x === 0 && z === 50;
r = run(starts);
assert.ok(!r.a._cp && !r.b._cp && r.a.x === 50 && !r.moved, 'do not step into view');
sim.o.ok = starts;
r = run(() => true);
assert.ok(!r.a._cp && !r.b._cp && r.a.x === 50 && !r.moved, 'no space beside the walker');
delete sim.o.ok;
// A boarding, an escort or a navigation route owns its walker even if
// the other member of the family has just appeared.
for (const state of [{ _rd: 1 }, { _rb: {} }, { _np: {} }, { _nq: [] }, { _g: [20,0] }, { cmp: 'leader' }, { _escort: {} }, { sit: true }]) {
  const [first, second] = family();
  Object.assign(second, state);
  sim.tick([first, second], .6);
  assert.ok(!first._cp && !second._cp && first.x === 50 && second.z === 50, Object.keys(state)[0]);
}
// the feet height goes to the view check when known
const feet = [];
run((x, z, y) => (feet.push(y), true));
assert.deepEqual(feet.slice(0, 2), [0, 0]);
// without a view check (older callers) distance from the camera still decides
delete sim.o.unseen;
cam.position.x = 45;
r = run(undefined);
assert.ok(!r.moved, 'within hideR of the camera');
console.log('walk together only out of sight: ok');
