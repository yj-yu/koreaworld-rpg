// Runs the mocap pipeline on a made-up walker with known stride, so it needs no recordings.
import assert from 'node:assert/strict';
import { Quaternion, Vector3 } from 'three';
import { parseBVH } from '../scripts/motion/lib/bvh.mjs';
import { bvhPose, bvhSkel, fk } from '../scripts/motion/lib/pose.mjs';
import { makeRetarget } from '../scripts/motion/lib/retarget.mjs';
import { analyse, strideCandidates, closeLoop, toFloor, contacts, lockFeet, measure } from '../scripts/motion/lib/loop.mjs';

const leg = s => { const x = s === 'L' ? 9 : -9, n = s === 'L' ? 'Left' : 'Right';
  return `JOINT ${n}Hip { OFFSET ${x} 0 0 CHANNELS 3 Yrotation Xrotation Zrotation JOINT ${n}Knee { OFFSET 0 -42 0 CHANNELS 3 Yrotation Xrotation Zrotation JOINT ${n}Ankle { OFFSET 0 -40 0 CHANNELS 3 Yrotation Xrotation Zrotation JOINT ${n}Toe { OFFSET 0 -6 13 CHANNELS 3 Yrotation Xrotation Zrotation End Site { OFFSET 0 0 5 } } } } }`; };
const head = `HIERARCHY ROOT Hips { OFFSET 0 0 0 CHANNELS 6 Xposition Yposition Zposition Yrotation Xrotation Zrotation JOINT Chest { OFFSET 0 40 0 CHANNELS 3 Yrotation Xrotation Zrotation End Site { OFFSET 0 20 0 } } ${leg('L')} ${leg('R')} }`
  .replace(/([{}])/g, '\n$1\n').replace(/(OFFSET|CHANNELS|JOINT|ROOT|End Site)/g, '\n$1');
// Swing and bend are smooth curves, not a real plant, so the raw feet skate a little on purpose.
const T = 1.1, dt = 1 / 60, N = 600, yaw = 30, V = 118; // cm/s
const rows = Array.from({ length: N }, (_, f) => {
  const t = f * dt, p = 2 * Math.PI * t / T, y = yaw * Math.PI / 180, r = [Math.sin(y) * V * t, 86 + Math.cos(2 * p), Math.cos(y) * V * t, yaw, 0, 0, 0, 0, 0];
  for (const o of [0, Math.PI]) { const a = 17 * Math.sin(p + o), k = 6 + 12 * (1 + Math.cos(p + o)) / 2; r.push(0, -a - k * .4, 0, 0, k, 0, 0, a - k * .6, 0, 0, 0, 0); }
  return r.map(x => x.toFixed(5)).join(' ');
});
const bvh = parseBVH(`${head}\nMOTION\nFrames: ${N}\nFrame Time: ${dt}\n${rows.join('\n')}`);
assert.equal(bvh.joints.length, 10); assert.equal(bvh.frames.length, N);

const src = bvhSkel(bvh, .01), poses = bvh.frames.map((_, i) => bvhPose(bvh, i, .01));
// Target: other names, 10% longer legs, and a rest pose with the bones turned.
const names = ['hips', 'spine', 'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'leftToes', 'rightUpperLeg', 'rightLowerLeg', 'rightFoot', 'rightToes'];
const from = ['Hips', 'Chest', 'LeftHip', 'LeftKnee', 'LeftAnkle', 'LeftToe', 'RightHip', 'RightKnee', 'RightAnkle', 'RightToe'];
const flip = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI), one = new Quaternion();
const dst = { names, parent: src.parent, rest: names.map(n => (/UpperLeg/.test(n) ? flip.clone() : one.clone())),
  offset: src.offset.map((o, i) => { const v = o.clone().multiplyScalar(1.1); return /LowerLeg|Foot|Toes/.test(names[i]) ? v.applyQuaternion(flip) : v; }) };
const rt = makeRetarget(src, dst, Object.fromEntries(names.map((n, i) => [n, from[i]])), {}, ['leftUpperLeg', 'leftLowerLeg', 'leftFoot']);
assert.ok(Math.abs(rt.scale - 1.1) < 1e-9, 'leg scale');
const out = poses.map(p => rt.pose(p));
for (const f of [0, 77, 301]) { // same shape, 1.1 times the size
  const a = fk(src, poses[f]).P, b = fk(dst, out[f]).P;
  a.forEach((p, i) => assert.ok(p.clone().multiplyScalar(1.1).distanceTo(b[i]) < 1e-6, `retarget ${names[i]}`));
}
const pt = (b, x, y, z) => ({ b, at: new Vector3(x, y, z) }); // under the ankle, at the ball, at the tip
const sole = f => [pt(f, 0, -.066, -.05), pt(f, 0, -.066, .143), pt(f + 1, 0, 0, .055)];
const B = { leg: { L: [2, 3, 4], R: [6, 7, 8] }, sole: { L: sole(4), R: sole(8) } };
const A = analyse(dst, out, dt, B), c = strideCandidates(A, dt)[0];
assert.ok(c && Math.abs(c.T - T) < .03, `stride time ${c?.T}`);
const clip = closeLoop(out, A, c, 32);
assert.ok(Math.abs(clip.stride - 1.18 * T * 1.1) < .04, `stride length ${clip.stride}`);
toFloor(dst, clip, B);
const on = contacts(dst, clip, B), before = measure(dst, clip, B, on);
const { miss } = lockFeet(dst, clip, B, on), after = measure(dst, clip, B, on);
console.log({ before, after, miss, planted: [on.L, on.R].map(o => o.map(p => p.filter(Boolean).length)) });
assert.ok(on.L.flat().some(Boolean) && on.R.flat().some(Boolean), 'both feet plant');
assert.ok(before.slide > .01, 'fixture skates before the lock');
assert.ok(after.slide < .005, `foot slide ${after.slide}`);
assert.ok(after.seam < 1.6, `seam ${after.seam}`);
console.log('motion pipeline ok');
