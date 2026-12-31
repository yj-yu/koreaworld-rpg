// The feel of suit flight: pose, camera, near misses, contact and its sound. Movement itself is in flight-contacts.mjs.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFlightFeel, buffet, sides, NEAR, LEVEL as FEEL_LEVEL } from '../public/app-ext/flight-feel.js';
import { createRush, SHUTTER } from '../public/app-ext/rush-blur.js';
import { sightTarget, trace, way, windName, metres } from '../public/app-ext/suit-view.js';
import { createFlightStep, LEVEL } from '../src/autofly.js';
import { suitMix } from '../public/sfx/sfx-core.js';

// Reference the full 3D scan, including angular ties and near-vertical views.
{
  const eye = new THREE.Vector3(20, 200, -40);
  const terrain = (x, z) => 120 + Math.cos(x / 40) * 100 + Math.sin(z / 32) * 80;
  const names = Array.from({ length: 720 }, (_, i) => ({
    name: String(i), x: eye.x + Math.cos(i) * (120 + i), z: eye.z + Math.sin(i) * (120 + i), h: i % 210,
  }));
  let reads = 0;
  for (const pitch of [-1.57, -1.52, -.8, -.2, 0, .15, 1.5, 1.57]) {
    for (let yaw = 0; yaw < 36; yaw++) {
      const f = new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - pitch, yaw * Math.PI / 18);
      let best = .055, expected = null;
      for (const n of names) {
        const y = terrain(n.x, n.z) + (n.h || 20) * .6;
        const v = new THREE.Vector3(n.x, y, n.z).sub(eye);
        const d = Math.hypot(v.x, v.y, v.z);
        const a = Math.acos(Math.min(1, Math.max(-1, v.dot(f) / d)));
        if (d >= 120 && a < best && (n.h || 20) / d > .012) {
          best = a;
          expected = { x:n.x, y, z:n.z, d, tall:n.h, name:n.name };
        }
      }
      const actual = sightTarget(names, eye, f, (x, z) => { if (!pitch) reads++; return terrain(x,z); });
      assert.deepEqual(actual, expected);
    }
  }
  assert.ok(reads < names.length * 36 / 20, 'level flight samples terrain only near the view direction');
  const above = { x:eye.x-1, z:eye.z, h:50, name:'first' };
  const up = new THREE.Vector3(.01,1,0).normalize();
  assert.equal(sightTarget([above, { ...above, name:'second' }], eye, up, () => 400).name, 'first');
  console.log('[PASS] suit landmark selection, level terrain reads', reads, 'of', names.length * 36);
}

const cues = [], calls = {}, count = n => (...a) => { (calls[n] ||= []).push(a); };
globalThis.__koopSfx = { cue: (n, g, x, z, o) => { cues.push([n, g, o]); return true; } };
const fx = { wash: count('wash'), thump: count('thump'), tips: count('tips'), skim: count('skim') };
function world({ y = 100, wall = null, floor = 0, water = false } = {}) {
  const pos = new THREE.Vector3(0, y, 0), st = { pos, flyVel: new THREE.Vector3(), camPitch: 0, camYaw: 0, camDist: 12, yaw: Math.PI };
  const coll = { lastRoof: 'kept', roofAt(x, z, top) { this.lastRoof = null; return top > 1e4 && wall?.(x, z) ? 300 : -1e9; }, roadCeilAt: () => Infinity, push() {} };
  const go = createFlightStep(st, new THREE.Vector3(), coll, () => floor, () => (water ? 3 : 0), () => floor, () => {});
  const feel = createFlightFeel(THREE, fx), person = new THREE.Group(), camera = new THREE.PerspectiveCamera(65, 1.7, .3, 1e4), at = new THREE.Vector3();
  for (const n of ['la', 'ra', 'll', 'rl']) person.userData[n] = new THREE.Object3D();
  let told = 0;
  const run = (keys, n) => { let f; for (let i = 0; i < n; i++) {
    f = go(1 / 60, keys, pos.y - floor); if (f.land !== null) { feel.land(st); break; }
    coll.lastRoof = 'kept'; told ||= feel.step(1 / 60, st, coll, 6); feel.pose(person, st, 1 / 60);
    at.copy(pos).y += 1.5; camera.position.set(at.x + Math.sin(st.camYaw) * 12, at.y, at.z + Math.cos(st.camYaw) * 12);
    feel.view(camera, at, st, 1 / 60, coll); camera.lookAt(at); feel.lean(camera, st, 1 / 60); assert.equal(coll.lastRoof, 'kept', 'the roof the step found stays');
    for (const v of [...camera.position, ...camera.quaternion.toArray(), ...person.position, ...person.quaternion.toArray()]) assert.ok(Number.isFinite(v));
  } return f; };
  return { st, coll, feel, person, camera, at, run, get told() { return told; } };
}
const axis = (o, x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(o.quaternion);

{ // hanging: upright. Fast: head first along the flight, which goes towards -z here
  const w = world(); w.run([0, 0, false, 0], 60);
  assert.ok(axis(w.person, 0, 1, 0).y > .97);
  const d0 = w.camera.position.distanceTo(w.at);
  w.run([1, 0, true, 0], 30); assert.ok(w.camera.position.distanceTo(w.at) > d0 + .8, 'the camera falls behind when the suit shoots off');
  w.run([1, 0, true, 0], 300); assert.ok(axis(w.person, 0, 1, 0).z < -.9, 'head first');
  // Turning right: the right shoulder (-x of the model) goes down, the horizon tips the same way, less.
  w.run([1, 1, true, 0], 50);
  assert.ok(axis(w.person, -1, 0, 0).y < -.5, 'right shoulder down'); const r = axis(w.camera, 1, 0, 0).y; assert.ok(r < -.1 && r > -.35, 'horizon ' + r);
  assert.ok(calls.tips.length > 0);
}
{ // flat out the camera comes nearer and looks down on the back, slow flight keeps the place the player chose
  const w = world(); w.run([0, 0, false, 0], 60);
  const seen = () => { const d = w.camera.position.clone().sub(w.st.pos); return [d.length(), d.y / d.length()]; }, [far, low] = seen();
  w.run([1, 0, true, 0], 400); const [near, high] = seen();
  assert.ok(near < far * .8 && near > 4, 'near ' + near); assert.ok(high > low + .15 && high < .8, 'high ' + high);
}
{ // motion blur: only the standing city, only in fast flight, by the way flown while the shutter is open
  const camera = new THREE.PerspectiveCamera(65, 1.7, .3, 1e4); camera.position.set(0, 102, 8); camera.lookAt(0, 101, 0); camera.updateMatrixWorld();
  const st = { pos: new THREE.Vector3(0, 100, 0), flyVel: new THREE.Vector3() }; let on = st;
  const m = createRush(THREE, camera, () => on), { rush, flyer, nearer } = m.uniforms;
  st.flyVel.z = -20; assert.equal(m.update(), false); assert.equal(rush.value.length(), 0);
  st.flyVel.z = -278; assert.equal(m.update(), true);
  assert.ok(Math.abs(rush.value.length() - 278 * SHUTTER) < 1e-6 && rush.value.z < -2.5, 'straight ahead'); assert.equal(nearer.value, 1);
  const { x, y, z } = flyer.value; assert.ok(Math.abs(x - .5) < 1e-6 && Math.abs(y - .5) < .01 && Math.abs(z - 8.06) < .1, 'the pilot stays sharp');
  on = null; assert.equal(m.update(), false); assert.equal(rush.value.length() + nearer.value, 0, 'off on foot, in photos and in cars');
}
{ // the body never gets smaller in the picture because the view opens up
  const w = world(); w.run([1, 0, true, 0], 300); w.camera.fov = 82; const wide = []; w.run([1, 0, true, 0], 90);
  wide.push(w.camera.position.distanceTo(w.at)); w.camera.fov = 65; w.run([1, 0, true, 0], 1); assert.ok(w.camera.position.distanceTo(w.at) > wide[0] * 1.2);
}
{ // near misses: one whoosh for each building on the right, a count once the row ends, silence when slow
  const wall = (x, z) => x > 3 && x < 20 && ((-z % 120) + 120) % 120 < 25 && z < -100 && z > -640; cues.length = 0;
  const w = world({ wall }); w.st.flyVel.set(0, 0, -90); w.run([1, 0, true, 0], 300);
  const air = cues.filter(c => c[0] === 'suit_air'); assert.ok(air.length >= 4 && air.length <= 5, 'whooshes ' + air.length); assert.ok(air.every(c => c[2].pan > 0), 'heard on the right');
  w.run([0, 0, false, 0], 60 * (NEAR.streak + 1)); assert.equal(w.told, air.length);
  cues.length = 0; const slow = world({ wall: x => x > 3 }); slow.run([1, 0, false, 0], 20); assert.equal(cues.length, 0);
}
{ // the camera does not sit inside a house
  const w = world({ wall: (x, z) => z > 6 && Math.abs(x) < 40 }); w.run([0, 0, false, 0], 90); assert.ok(w.camera.position.z < 6.3, 'camera at ' + w.camera.position.z);
}
{ // flying along a wall it keeps clear of the facade, and comes back without a jump once the wall ends
  const w = world(); w.coll.push = (p, r) => { if (p.z > -60 && p.x < r) p.x = r; }; w.st.pos.x = .6; w.st.flyVel.set(0, 0, -20); let x = 9, jump = 0;
  for (let i = 0; i < 240; i++) { w.run([1, 0, false, 0], 1); const c = w.camera.position; if (c.z > -60) assert.ok(c.x >= NEAR.eye - 1e-6, 'clear of the wall ' + c.x); else jump = Math.max(jump, Math.abs(c.x - x)); x = c.x; }
  assert.ok(jump < .1 && Math.abs(x - w.st.pos.x) < .3, 'returns softly ' + [jump, x, w.st.pos.x]);
}
{ // coming down: dust below, a soft step. Falling hard: a thump and a shake
  calls.wash = []; calls.thump = []; cues.length = 0;
  const w = world({ y: 25 }); assert.equal(w.run([0, 0, false, -1], 600).land, 0); assert.ok(calls.wash.length > 5); assert.equal(calls.thump.length, 1); assert.equal(cues.at(-1)[0], 'step_land');
  const h = world({ y: 25 }); h.st.flyVel.set(0, -60, -20); h.run([1, 0, true, 0], 40); assert.ok(cues.some(c => c[0] === 'crash_small' || c[0] === 'crash_big'));
  calls.skim = []; calls.wash = []; const s = world({ y: 5, water: true }); s.st.flyVel.set(0, 0, -60); s.run([1, 0, true, 0], 30); assert.ok(calls.skim.length > 20 && !calls.wash.length, 'water sprays, no dust');
}
{ // a landing with force: down on one knee, up again, the street is told. A soft one goes straight on
  const told = []; globalThis.__koopStreetEvents = { post: (kind, x, z, o) => told.push({ kind, x, z, ...o }) }; cues.length = 0;
  const w = world({ y: 60 }), f = w.run([0, 0, true, -1], 600); assert.ok(f.touch > 40);
  assert.ok(told.some(q => q.kind === 'land' && q.power > .7)); assert.ok(cues.some(c => c[0] === 'crash_big'));
  let low = 0, n = 0; w.feel.land(w.st); while (w.feel.rise(w.person, w.st, 1 / 60) > 0 && n++ < 200) low = Math.min(low, w.person.position.y - w.st.pos.y);
  assert.ok(low < -.25 && n > 40 && n < 80 && Math.abs(w.person.position.y - w.st.pos.y) < .02);
  const s = world({ y: 20 }); s.run([0, 0, false, -1], 600); assert.equal(s.feel.land(s.st), 0); told.length = 0;
  const p = world({ y: 12, floor: 4 }); p.st.flyVel.set(0, 0, -80); p.run([1, 0, true, 0], 60); assert.ok(told.length >= 2 && told.length <= 4 && told.every(q => q.kind === 'pass' && Math.abs(q.y - 4) < 1e-6 && q.vz < -50 && q.power > .5));
  told.length = 0; const high = world({ y: 90 }); high.st.flyVel.set(0, 0, -80); high.run([1, 0, true, 0], 60); assert.equal(told.length, 0); delete globalThis.__koopStreetEvents;
}
assert.deepEqual(sides(x => (x < -4 ? 50 : 0), { x: 0, y: 10, z: 0 }, 0, -1, []).map(v => v > 0), [true, false], 'a wall on the left');
assert.ok(buffet(40, 100) === 0 && buffet(278, 5) > buffet(278, 200) && buffet(278, 200) > buffet(140, 200));
const still = suitMix({ thrust: .24 }), quick = suitMix({ speed: 278, thrust: .8 }), brush = suitMix({ speed: 120, near: 1 });
assert.ok(quick.air > still.air * 10 && quick.airRate > still.airRate && quick.jet > still.jet && brush.air > suitMix({ speed: 120 }).air * 1.3 && suitMix({ speed: 60, skim: 1 }).skim === .5);
for (const v of Object.values(suitMix({ speed: NaN, thrust: undefined, near: null }))) assert.ok(Number.isFinite(v));
{ // first person: the eye sits in the head, looks where the suit flies, and the body leaves the picture; the last frame of the glide back brings it again
  assert.equal(FEEL_LEVEL, LEVEL, 'both files level out at the same angle');
  const w = world(); w.run([0, 0, false, 0], 60); globalThis.window ||= globalThis; const was = globalThis.__game; globalThis.__game = { cj: { fp: true } };
  w.run([1, 0, true, 0], 90); assert.equal(w.feel.inside, 1); assert.equal(w.person.visible, false);
  assert.ok(w.camera.position.distanceTo(w.st.pos) < 2.2, 'eye ' + w.camera.position.distanceTo(w.st.pos));
  const see = new THREE.Vector3(); w.camera.getWorldDirection(see); assert.ok(see.dot(w.st.flyVel.clone().normalize()) > .95, 'looks along the flight');
  globalThis.__game.cj.fp = false; w.run([0, 0, false, 0], 40); assert.equal(w.feel.inside, 0); assert.equal(w.person.visible, true); assert.ok(w.camera.position.distanceTo(w.st.pos) > 4);
  globalThis.__game.cj.fp = true; w.run([0, 0, false, 0], 40); w.feel.stop(w.person); assert.equal(w.person.visible, true, 'landing gives the body back'); globalThis.__game = was;
}
{ // what the assistant works out: the first thing ahead, the way round it, the wind
  const P = { x: 0, y: 20, z: 0 }, wall = (x, z) => (z < -100 && z > -140 && x > -200 && x < 20 ? 120 : -Infinity), ground = () => 0;
  const h = trace(wall, ground, P, 0, 0, -1, 700); assert.equal(h.kind, 'wall'); assert.ok(Math.abs(h.d - 100) < 1, 'd ' + h.d); assert.equal(h.top, 120);
  assert.equal(way(wall, ground, P, 0, 0, -50, h), 'right', 'the wall ends on the right');
  assert.equal(way((x, z) => wall(-x, z), ground, P, 0, 0, -50, h), 'left');
  assert.equal(way(wall, ground, { ...P, y: 110 }, 0, 0, -50, h), 'up', 'a low top is flown over');
  const g = trace(() => -Infinity, ground, P, 0, -.5, -Math.sqrt(.75), 700); assert.equal(g.kind, 'ground'); assert.ok(Math.abs(g.d - 40) < 1); assert.equal(way(wall, ground, P, 0, -20, -30, g), 'up');
  assert.equal(trace(() => -Infinity, ground, P, 0, 0, -1, 700).d, Infinity);
  assert.deepEqual([0, 44, 270, 359, -90].map(windName), ['북풍', '북동풍', '서풍', '북풍', '서풍']); assert.equal(metres(1840), '1.8 km'); assert.equal(metres(142), '140 m');
}

console.log('[PASS] flight feel: pose, camera lag, tilt and walls, near misses by side and in a row, dust, thumps, spray, wind');
