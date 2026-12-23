// A seated person's hands lie on the trousers, however wide those are, and hands in pockets are really inside.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { openMotion, samplePose, applyPose, makePose } from '../public/avatar/motion-clips.js';
import { createLap, measureLap } from '../public/people/lap.js';
import { createDriver, pickClip } from '../public/people/actor.js';
import { STY } from '../public/npc/walk-style.js';

const file = readFileSync(new URL('../public/avatar-assets/motion.bin', import.meta.url)), bank = openMotion(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)), rigs = JSON.parse(readFileSync(new URL('./fixtures/people-rigs.json', import.meta.url), 'utf8')), pose = makePose(bank);
const ARMS = ['UpperArm.L', 'LowerArm.L', 'Wrist.L', 'UpperArm.R', 'LowerArm.R', 'Wrist.R'];
let most = 0;
for (const [name, rig] of Object.entries(rigs)) {
  const bones = {}, group = new THREE.Group(), list = Object.entries(rig.bones).map(([n, b]) => ({ name: n, parent: b.parent })), J = Object.fromEntries(Object.entries(rig.bones).map(([n, b]) => [n, { p: b.p, q: b.q }])), names = list.map(b => b.name), size = (J['UpperLeg.L'].p[1] - J['LowerLeg.L'].p[1]) / .41;
  for (const [n, b] of Object.entries(rig.bones)) { const o = bones[n] = new THREE.Bone(); o.position.fromArray(b.at); (b.parent ? bones[b.parent] : group).add(o); }
  const facing = () => { group.updateMatrixWorld(true); return ['L', 'R'].map(s => bones[`Wrist.${s}`].getWorldQuaternion(new THREE.Quaternion())); }, turns = () => ARMS.map(n => bones[n].quaternion.toArray());
  // trousers as a plain tube round each thigh
  const tube = r => { const position = [], joints = [], weights = []; for (const s of 'LR') { const a = J[`UpperLeg.${s}`].p, b = J[`LowerLeg.${s}`].p; for (let i = 0; i <= 40; i++) for (let k = 0; k < 48; k++) { const t = i / 40 * 1.1, g = k / 48 * 2 * Math.PI; position.push(a[0] + (b[0] - a[0]) * t + Math.sin(g) * r, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + Math.cos(g) * r); joints.push(names.indexOf(`UpperLeg.${s}`), 0, 0, 0); weights.push(255, 0, 0, 0); } } return [{ position, joints, weights }]; };
  const sum = {};
  for (const [kind, r] of [['none', 0], ['close', .07 * size], ['wide', .125 * size]]) {
    const lap = measureLap(J, names, r ? tube(r) : []), lay = createLap(bones, list, lap); sum[kind] = 0; if (r) assert.ok(Math.abs(lap.L.high[4 * 7 + 3] - r) < .012, `${name}: cloth measured at ${lap.L.high[4 * 7 + 3]} instead of ${r}`);
    for (const clip of ['sit', 'sitBack', 'sitTalk', 'stand', 'plain']) for (let i = 0; i < 12; i++) {
      samplePose(bank.clips.get(clip), i / 12, pose); applyPose(bank, pose, bones, rig.leg, rig.bodyY); const before = facing(), was = turns(), up = { ...lay() }, after = facing(), lifted = up.L + up.R; sum[kind] += lifted; most = Math.max(most, up.L, up.R);
      if (!r || !clip.startsWith('sit')) { assert.equal(lifted, 0, `${name}, ${clip}, ${kind}: nothing to lift`); assert.deepEqual(turns(), was); continue; }
      before.forEach((q, k) => assert.ok(q.angleTo(after[k]) < .01, `${name}, ${clip}: the hand itself must not turn`));
      const rest = lay(); if (up.L < .089 * size && up.R < .089 * size) assert.ok(Math.max(rest.L, rest.R) < .012, `${name}, ${clip}, ${kind}: still ${Math.max(rest.L, rest.R)} m deep`);
    }
    // a step lifts a thigh too, but the hand swings past it freely
    for (const c of bank.clips.values()) if (c.stride) for (let i = 0; i < 24; i++) { samplePose(c, i / 24, pose); applyPose(bank, pose, bones, rig.leg, rig.bodyY); const up = lay(); assert.equal(up.L + up.R, 0, `${name}, ${c.name}: a hand was lifted in the middle of a step`); }
  }
  // hands in the pockets are under the cloth, standing and walking, on both sides
  const lap = measureLap(J, names, tube(.115 * size)), look = { sex: 'm', wear: [{ name: 'jeans' }] }, body = { bones, list: Object.entries(rig.bones).map(([n, b]) => ({ name: n, parent: b.parent, bindP: b.p, bindQ: b.q })), leg: rig.leg, bodyY: rig.bodyY, look, lap };
  for (const s of 'LR') lap[s].pouch.forEach(x => assert.ok(x > .09 * size && x < .12 * size, `${name}: pocket measured at ${x}`));
  let seen = 0; for (const gaitMode of [0, 1]) {
    const c = { ws: STY.pocket, gaitMode }, driver = [...Array(40).keys()].map(seed => createDriver(bank, look, seed)).find(d => { d.think(0, gaitMode * 1.2, null, c, '', rig.leg); return /pocket/i.test(d.mind.clip.name); }); for (let i = 0; i < 60; i++) {
      driver.think(1 / 30, gaitMode * 1.2, null, c, '', rig.leg); driver.pose(body, 1 / 30); if (i < 15 || !/pocket/i.test(driver.mind.clip.name)) continue; seen++; group.updateMatrixWorld(true); const P = n => new THREE.Vector3().setFromMatrixPosition(bones[n].matrixWorld);
      for (const s of 'LR') for (const n of ['Middle2', 'Index2', 'Pinky2']) { const a = P(`UpperLeg.${s}`), d = P(`LowerLeg.${s}`).sub(a).normalize(), v = P(`${n}.${s}`).sub(a), out = v.addScaledVector(d, -v.dot(d)).length(); assert.ok(out < .115 * size, `${name}: ${n}.${s} is ${out.toFixed(3)} m from the thigh bone, outside the pocket`); }
    }
  }
  assert.ok(seen > 40, `${name}: hands were in the pockets for ${seen} frames only`);
  assert.ok(sum.wide > sum.close + .1, `${name}: wide trousers must lift the hands (${sum.wide} against ${sum.close})`);
}
for (const gaitMode of [0, 1]) for (let slot = 0; slot < 40; slot++) assert.doesNotMatch(pickClip(gaitMode, { gaitMode, ws: STY.pocket }, { seed: 5, slot, pockets: false }), /pocket/i, 'no hands in pockets without pockets');
console.log(`people lap ok: hands lifted up to ${(most * 1000).toFixed(0)} mm`);
