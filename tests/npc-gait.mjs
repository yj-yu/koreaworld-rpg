import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { idleCue, stepGait, stepPosture, writeFade } from '../public/npc/gait.js';
import { getArchetypeCadence, stepNeighborGreeting } from '../public/npc/core.js';
import { faceGuest, seeGuest } from '../public/npc/citizen-ties.js';
import { create as places } from '../public/npc/npc-places.js';
import { rainWalk } from '../public/npc/walking.js';

const tpl = JSON.parse(fs.readFileSync('public/data/npc/templates.json'));
const previous = new THREE.InstancedBufferAttribute(new Float32Array(4), 4);
for (const [index, arch] of tpl.ar.entries()) for (const hz of [30, 60, 120]) {
  const a = { p: .25, arch, hs: 1.07, wf: .95 }, dt = 1 / hz;
  const stride = getArchetypeCadence(arch).strideLen * a.hs * a.wf;
  // A step back from an embrace keeps the facing direction. Run the
  // same foot contacts in reverse, including across phase zero.
  const backing = { ...a, p: .06, st: { scene: 'friend', go: -1 } };
  for (let i = 0; i < hz / 3; i++) stepGait(backing, stride * dt, dt, true);
  assert.ok(Math.abs(backing.p - (1.06 - 1 / 3)) < 1e-6, 'backwards stride');
  assert.ok(backing.gaitSpeed > 0 && backing.gaitMode === 1);
  backing.st.go = 1;
  for (let i = 0; i < hz / 3; i++) stepGait(backing, stride * dt, dt, true);
  assert.ok(Math.abs(backing.p - .06) < 1e-6);
  for (let i = 0; i < hz; i++) stepGait(a, stride * dt, dt, true);
  assert.ok(Math.abs(a.p - .25) < 1e-6);
  assert.equal(a.gaitMode, 1);
  stepGait(a, 3 * dt, dt, true);
  assert.equal(a.gaitMode, 2);
  stepGait(a, 2.4 * dt, dt, true);
  assert.equal(a.gaitMode, 2, 'no chatter around the walk/run threshold');
  for (let i=0; i<hz; i++) stepGait(a, 3 * dt, dt, true);
  stepGait(a, 0, dt, false);
  stepGait(a, 3 * dt, dt, true);
  writeFade(a, previous, 0, index);
  assert.ok(previous.getZ(0) < .15, 'an interrupted stop keeps the running pose');
  stepGait(a, 0, dt, false);
  stepGait(a, stride * dt, dt, true);
  assert.equal(a.fadeMode, 2, 'decelerating through a pivot keeps the dominant running pose');
  for (let i = 0; i < hz; i++) stepGait(a, stride * dt, dt, true);
  const foot = a.p;
  for (const mode of [-3, -2, -1, 0]) {
    let last = 1;
    for (let i = 0; i < hz; i++) {
      stepGait(a, 0, dt, false, mode);
      assert.equal(a.p, foot, 'idle poses keep support leg phase');
      assert.equal(a.gaitSpeed, 0);
      writeFade(a, previous, 0, index);
      const weight = previous.getZ(0);
      assert.ok(weight <= last && weight >= 0);
      if (!i) assert.ok(weight > .8 && weight < 1);
      if (weight) for (const row of [previous.getX(0), previous.getY(0)]) {
        assert.ok(row >= index * 48 && row < (index + 1) * 48, 'never sample another skeleton');
      }
      last = weight;
    }
    assert.equal(last, 0);
  }
}

const greeter = {x:0,y:0,z:0,yaw:0}, guest = {x:0,y:0,z:5};
assert.equal(seeGuest(greeter,guest,{hits:p=>p.z===1.5}),false);
assert.equal(seeGuest(greeter,{...guest,x:1},{hits:()=>false,kindAt:(x,z)=>z>3 && z<4 ? 1 : 2}),false);
assert.equal(seeGuest(greeter,{...guest,y:5},{}),false);
faceGuest(greeter,guest,8,.033,true,false);
assert.equal(greeter.nodAt,8);
faceGuest(greeter,guest,9,.033,false,false);
assert.ok(!greeter.wv,'a nod counts, no second greeting as the rain stops');

const scene = new THREE.Scene();
const props = await places({ getJ: async p => JSON.parse(fs.readFileSync('public/'+p)), scene, THREE,
  toX:x=>x, toZ:z=>z, wx:()=> 'rain', ok:()=>true, ar:{} });
props.props([],true);
const umbrella = scene.children[0], matrix = new THREE.Matrix4();
// The umbrella passes from one hand to the other over a companion: it never jumps, stays clear of the face, covers both and comes back.
for (const [hM, width] of [[1.74, 1.2], [1.61, .82]]) for (const side of [-1, 1]) for (const lag of [false, true]) {
  const pos = new THREE.Vector3(1320, 15, -211), turn = p => p.applyAxisAngle(new THREE.Vector3(0, 1, 0), 1.7);
  const pair = rainWalk(() => true), dt = lag ? 1/30 : 1/60;
  const a = { ...pos, yaw:1.7, hM, wf:width, _walk:{}, npc:{uuid:'rain0', age:26}, p:.15 };
  const peer = turn(new THREE.Vector3(side * (lag ? 1.05 : .9), 0, lag ? -.71 : 0)).add(pos), move = turn(new THREE.Vector3(0, 0, 1.4 * dt));
  const top = new THREE.Vector3(), last = new THREE.Vector3();
  let shared = false, returned = false;
  for (let i = 0; i * dt < 2.65; i++) {
    a._walk.x = a.x; a._walk.z = a.z;
    const walking = (a.gaitMode = i * dt < 1.15 ? 1 : 0);
    if (walking) { a.x += move.x; a.z += move.z; a.p = (a.p + dt) % 1; peer.add(move); }
    if (i) pair.step(a, peer, walking * move.x, walking * move.z, i * dt, dt);
    pair.place(peer);
    props.props([a], true, i * dt);
    assert.equal(umbrella.count, 1);
    umbrella.getMatrixAt(0, matrix);
    top.setFromMatrixPosition(matrix);
    if (i) assert.ok(top.distanceTo(last) < .10, 'no sudden jump on offering or taking back');
    last.copy(top);
    assert.ok(Math.hypot(top.x - a.x, top.z - a.z) > .25, 'carry the shaft clear of the face');
    if (pair.cover === 1 && a.passGrip?.t === 1) {
      assert.ok(Math.hypot(top.x - peer.x, top.z - peer.z) < .831, 'keep the companion under the canopy');
      shared = true;
    }
    if (shared && !pair.cover && a.soloCanopy && !a.passGrip) returned = true;
  }
  assert.ok(shared && returned);
  props.props([a], false, 2.65);
  assert.ok(!a.passGrip && a.soloCanopy && umbrella.count === 1, 'after the exchange close the solo canopy');
  props.props([a], false, 4.65);
  assert.equal(umbrella.count, 0, 'fully closed umbrella returned to pool');
  assert.ok(!a.passGrip && !a.soloCanopy);
}
// A quiet nod while walking: a small smooth lean that settles back, with the mood kept.
const lean = q => q < .5 ? -q * .14 : (q - .5) * .44;
for (const [stoop, lift] of [[0,0], [.95,0], [0,.6], [0,.98]]) {
  const a = { yaw:1.7, hdY:1.05, gaitMode:1, gesture:'none', nodAt:7 }, base = stepPosture(a, 6.9, stoop, lift);
  let crowd = lean(base), peak = 0;
  for (let f = 0; f <= 40; f++) {
    const q = stepPosture(a, 7 + f / 60, stoop, lift);
    assert.equal(a.pq, base, 'keep the underlying mood');
    assert.ok(q >= 0 && q < 1 && Math.abs(lean(q) - crowd) < .015, 'continuous lean');
    crowd = lean(q); peak = Math.max(peak, a.nodWeight);
  }
  assert.ok(peak > .5 && a.nodWeight === 0, 'the nod shows and settles ' + peak);
}
// The shortest greeting used to begin with a sudden lean. Both people
// return to their own posture before the pause is over, .2 s apart.
for (const hz of [15, 30, 60, 120]) for (const id of [1, 61]) {
  const dt = 1 / hz, group = [0, 1].map(x => ({ hs0: x ? id : 1, x, z: 0, gu: 'centre', pts: [0, 0, 2, 0] }));
  assert.equal(stepNeighborGreeting(group, 21, dt), 1);
  const prev = group.map(a => lean(stepPosture(a, 21, 0, .7))), start = prev.slice(), peaks = [-1, -1];
  for (let i = 1; i <= 2 * hz; i++) {
    stepNeighborGreeting(group, 21 + i * dt, dt);
    for (const p of group) {
      const q = lean(stepPosture(p, 21 + i * dt, 0, .7));
      assert.ok(Math.abs(q - prev[p.x]) < dt, 'ease across the forward and backward lean encodings');
      if (q > .18 && peaks[p.x] < 0) peaks[p.x] = i;
      if (!p.grT) assert.equal(q, start[p.x]);
      prev[p.x] = q;
    }
  }
  assert.ok(peaks[0] > 0 && Math.abs((peaks[1] - peaks[0]) * dt - .2) < dt);
}
console.log('npc-gait ok: 9 crowd rigs at 30/60/120 Hz, umbrella pass, nod');

for (const hz of [30, 60, 120]) {
  const a = { hs0: 413, wt: 8, ph: true, npc: { age: 35 } };
  const cue = (busy = false) => a.gesture = idleCue(a, 1 / hz, busy, false, 13);
  for (let i = 0; i < hz * 5; i++) assert.equal(cue(), 'phone');
  for (let i = 0; i < hz; i++) cue();
  assert.equal(a.gesture, 'none');
  assert.equal(a.wt, 8);
  cue(true);
  assert.notEqual(cue(), 'phone');
  a.xg = 1;
  assert.equal(cue(), 'none');
}
const rest = (data, wet = false) => idleCue({ wt: 7, hs0: 1, ...data }, .02, false, wet, 13);
assert.equal(rest({ ph: true, wt: 1 }), 'none');
assert.equal(rest({ activity: 'park_leisure' }), 'shade');
assert.equal(rest({ activity: 'commute_transit' }), 'watch');
assert.notEqual(rest({ ph: true }, true), 'phone');
assert.notEqual(rest({ ph: true, npc: { age: 8 } }), 'phone');
assert.equal(rest({ sit: true }), 'none');
const arrivals = new Set();
for (let i = 0; i < 32; i++) {
  const a = { hs0: i, wt: 1e9, ph: true };
  assert.equal(idleCue(a, .01, false, false, 13), 'none');
  arrivals.add(a.restIn);
}
assert.ok(arrivals.size > 15);
console.log('[PASS] staggered rest cues, interruptions, weather, daylight and age');

// A listener's laugh tips the head and shoulders back and bounces, then
// returns to the same posture. It never crosses into the stooped range.
{
  const a = { lauAt: 10 }, base = stepPosture(a, 9, 0, .2), qs = [];
  for (let t = 10; t < 11.3; t += 1 / 60) qs.push(stepPosture(a, t, 0, .2));
  assert.ok(Math.max(...qs) < .5 && Math.max(...qs) > base + .1, 'leans back while laughing');
  let turns = 0; for (let i = 2; i < qs.length; i++) if ((qs[i] - qs[i - 1]) * (qs[i - 1] - qs[i - 2]) < 0) turns++;
  assert.ok(turns >= 6, 'shoulders bounce with the laugh');
  assert.equal(stepPosture(a, 11.4, 0, .2), base);
  assert.ok(a.lauW === 0);
}

await import('./crowd-grip.mjs');
