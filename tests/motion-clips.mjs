// The shipped motion.bin on the shared skeleton: feet, loop seams, pace, crowd bake and clip choice.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openMotion, addMotion, makePose, samplePose, mixPose, maskOf, phaseStep, naturalSpeed, makeRig, boneMatrices, bakeCrowd } from '../public/avatar/motion-clips.js';
import { WALK, walkClip, standClip, sitClip, timing, unlike } from '../public/npc/motion-pick.js';
import { STYLES } from '../public/npc/walk-style.js';

const bank = openMotion(fs.readFileSync('public/avatar-assets/motion.bin')), rigs = JSON.parse(fs.readFileSync('tests/fixtures/motion-rigs.json'));
assert.equal(bank.bones.length, 23); assert.ok(fs.statSync('public/avatar-assets/motion.bin').size < 450 * 1024, 'size');
const pose = makePose(bank), id = n => bank.bones.indexOf(n), at = (m, b, p) => [0, 1, 2].map(r => m[b * 12 + r * 4] * p[0] + m[b * 12 + r * 4 + 1] * p[1] + m[b * 12 + r * 4 + 2] * p[2] + m[b * 12 + r * 4 + 3]);
const worst = {};
for (const [who, bones] of Object.entries(rigs)) {
  const rig = makeRig(bank, bones), W = new Float32Array(bank.bones.length * 12), soles = {};
  // the skinning matrices are the identity in the rest pose
  const rest = makePose(bank); bank.bones.forEach((b, i) => rest.q.set(Object.values(bones[b].quaternion), i * 4)); rest.root[0] = 0; rest.root[1] = 0; rest.root[2] = rig.bodyZ / rig.leg;
  boneMatrices(rig, rest, W);
  for (const s of 'LR') { const f = [3, 7, 11].map(k => W[id(`Foot.${s}`) * 12 + k]), t = [3, 7, 11].map(k => W[id(`Toe.${s}`) * 12 + k]);
    const local = (b, p) => at(rig.inv, id(b), p); soles[s] = [[`Foot.${s}`, local(`Foot.${s}`, [f[0], 0, f[2] - .045])], [`Foot.${s}`, local(`Foot.${s}`, [t[0], 0, t[2]])], [`Toe.${s}`, local(`Toe.${s}`, [t[0], 0, t[2] + .06])]]; }
  for (const c of bank.clips.values()) {
    if (!c.stride) continue;
    const N = 96, P = Array.from({ length: N + 1 }, (_, k) => { samplePose(c, k / N, pose); boneMatrices(rig, pose, W); return Object.fromEntries([...'LR'].map(s => [s, soles[s].map(([b, p]) => { const q = at(W, id(b), p); q[2] += c.stride * rig.leg * k / N; return q; })])); });
    for (const s of 'LR') for (let i = 0; i < 3; i++) { // how far each part of the sole drifts from touching down to lifting off
      const slow = k => { const a = P[k][s][i], b = P[k + 1][s][i]; return a[1] < .012 && b[1] < .012 && Math.hypot(a[0] - b[0], a[2] - b[2]) * N / c.T < .4; };
      let run = [], drift = 0; for (let k = 0; k < N; k++) {
        assert.ok(P[k][s][i][1] > -.025, `${who} ${c.name} foot below the floor`);
        if (slow(k)) run.push(P[k][s][i]); else run = [];
        for (const q of run) drift = Math.max(drift, Math.hypot(q[0] - P[k][s][i][0], q[2] - P[k][s][i][2]));
      }
      if (process.env.V) console.log(who, c.name, 'heel ball tip'.split(' ')[i], (drift * 100).toFixed(1));
      worst[who] = Math.max(worst[who] || 0, drift); assert.ok(drift < .03, `${who} ${c.name} slides ${(drift * 100).toFixed(1)} cm`);
    }
  }
  const crowd = bakeCrowd(bank, rig); assert.equal(crowd.data.length, crowd.width * crowd.height * 4); assert.ok(crowd.data.every(Number.isFinite));
  if (who === 'woman') console.log(`crowd texture ${crowd.width} x ${crowd.height}, ${(crowd.data.length * 2 / 1024).toFixed(0)} KB as half floats`);
}
// loops close: the last step is no bigger than the steps inside
for (const c of bank.clips.values()) if (!c.once) {
  const a = makePose(bank), d = p => { samplePose(c, p, pose); samplePose(c, p + 1 / c.n, a); return Math.max(...pose.q.map((v, i) => { const o = i - i % 4; const s = [0, 1, 2, 3].reduce((t, k) => t + pose.q[o + k] * a.q[o + k], 0) < 0 ? -1 : 1; return Math.abs(v - s * a.q[i]); })); };
  const all = Array.from({ length: c.n - 1 }, (_, k) => d(k / c.n)); assert.ok(d((c.n - 1) / c.n) <= Math.max(...all) * 1.6 + .01, `${c.name} seam`);
}
// pace: one stride of phase covers one stride of ground whatever the frame rate
const w = bank.clips.get('plain'), v = naturalSpeed(w, .82); assert.ok(v > 1.1 && v < 1.4, `street pace ${v}`);
let ph = 0; for (let i = 0; i < 60; i++) ph += phaseStep(w, 1 / 60, 1.2, .82); assert.ok(Math.abs(ph * w.stride * .82 - 1.2) < 1e-6);
// upper-body layer leaves the legs alone
const p1 = samplePose(w, .3, makePose(bank)), legs = p1.q.slice(id('UpperLeg.L') * 4); mixPose(p1, samplePose(bank.clips.get('standCall'), 0, makePose(bank)), 1, maskOf(bank)); assert.deepEqual(p1.q.slice(id('UpperLeg.L') * 4), legs);
// every existing walk style has motion, and every choice names a real clip
for (const s of STYLES) assert.ok(WALK[s[0]], `style ${s[0]}`);
const seen = new Set();
for (let seed = 1; seed < 4000; seed += 7) for (const s of STYLES) for (const c of [walkClip(s[0], { seed, female: seed & 1 }), standClip(s[0], { seed, slot: seed % 5, waiting: seed & 2 }), standClip(s[0], { seed, talking: 1 + (seed & 1) }), sitClip({ seed, slot: seed % 5, back: seed & 1 }), sitClip({ phone: true }), walkClip(s[0], { running: seed % 5 }), walkClip(s[0], { cane: 1 })]) { assert.ok(bank.clips.has(c), c); seen.add(c); }
// neighbours: different clip where one is free, and different timing always
const near = new Set(), five = Array.from({ length: 5 }, (_, i) => { const c = unlike(near, k => standClip('plain', { seed: 100 + i, slot: k, waiting: true }), 0, 12); near.add(c); return c; });
assert.ok(new Set(five).size >= 4, five.join()); const t = [1, 2, 3, 4].map(timing); assert.equal(new Set(t.map(x => x.phase.toFixed(2))).size, 4);
// people walk over a nearly straight leg, and swing both arms by the same amount: gait.mjs has been run on the file
assert.ok(bank.even, 'run scripts/motion/gait.mjs'); { const rig = makeRig(bank, rigs.man), W = new Float32Array(bank.bones.length * 12), joint = b => [3, 7, 11].map(r => W[id(b) * 12 + r]), angle = (a, b, c) => { const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - b[i]); return Math.acos(u.reduce((s, x, i) => s + x * v[i], 0) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };
  for (const name of ['plain', 'plain2', 'plain3', 'plain4', 'lively', 'kid', 'call']) for (const [s, o] of [['L', 0], ['R', .5]]) for (const u of [.3, .36]) { samplePose(bank.clips.get(name), (u + o) % 1, pose); boneMatrices(rig, pose, W); const knee = angle(joint(`UpperLeg.${s}`), joint(`LowerLeg.${s}`), joint(`Foot.${s}`)); assert.ok(knee < 20, `${name}: the standing knee is bent by ${knee.toFixed(0)} degrees`); }
  const swing = s => { let a = 9, b = -9; for (let k = 0; k < 32; k++) { samplePose(bank.clips.get('plain'), k / 32, pose); boneMatrices(rig, pose, W); const z = joint(`Wrist.${s}`)[2] - joint(`UpperArm.${s}`)[2]; a = Math.min(a, z); b = Math.max(b, z); } return b - a; }; assert.ok(swing('L') > .2 && swing('R') > .2 && Math.abs(swing('L') - swing('R')) < .1, `arms swing by ${swing('L')} and ${swing('R')}`); }
console.log(`motion clips ok: ${bank.clips.size} clips, ${seen.size} in use by the chooser, worst foot slide in a step`, Object.fromEntries(Object.entries(worst).map(([k, x]) => [k, `${(x * 100).toFixed(1)} cm`])));

// motion-more.bin: long quiet recordings that arrive after the start. The same joints; feet and seams hold; each has a short stand-in for people further away.
const file = 'public/avatar-assets/motion-more.bin', more = openMotion(fs.readFileSync(file)), short = new Set(bank.clips.keys()); assert.ok(fs.statSync(file).size < 400 * 1024, 'size of the long recordings');
const chosen = more => { const all = new Set(); for (let seed = 1; seed < 6000; seed += 7) for (const female of [true, false]) for (const o of [{}, { waiting: true }, { talking: 1 }, { talking: 2 }, { talking: 2, merry: true }]) { const n = { seed, slot: seed % 9, female, more, ...o }; all.add(standClip('plain', n)); all.add(sitClip({ ...n, back: seed & 1 })); } return all; };
for (const c of chosen(false)) assert.ok(short.has(c), `${c} is asked for before the long recordings are there`);
assert.throws(() => addMotion({ ...bank, bones: [...bank.bones].reverse() }, more)); addMotion(bank, more); assert.ok(bank.more); const now = chosen(true);
for (const c of now) assert.ok(bank.clips.has(c), c); for (const c of more.clips.values()) assert.ok(now.has(c.name), `${c.name} is never chosen`);
for (let seed = 1; seed < 900; seed++) assert.match(sitClip({ seed, slot: seed, skirt: 'short', more: true, female: true }), /^sit$/, 'a short skirt keeps the seat its cloth is cut for');
let slip = 0, gap = 0; for (const [who, bones] of Object.entries(rigs)) {
  const rig = makeRig(bank, bones), W = new Float32Array(bank.bones.length * 12);
  for (const c of more.clips.values()) {
    assert.ok(short.has(c.far) && bank.clips.get(c.far).kind === c.kind && !c.stride && c.T > 6, `${c.name} from afar`);
    const N = Math.round(c.T * 30), feet = Array.from({ length: N + 1 }, (_, k) => { samplePose(c, k / N, pose); boneMatrices(rig, pose, W); return [...'LR'].map(s => [3, 7, 11].map(r => W[id(`Foot.${s}`) * 12 + r])); });
    for (let k = 0; k < N; k++) for (const i of [0, 1]) { const a = feet[k][i], b = feet[k + 1][i]; gap = Math.max(gap, Math.hypot(...a.map((x, j) => x - b[j]))); if (a[1] < feet[0][i][1] + .01 && b[1] < feet[0][i][1] + .01) slip = Math.max(slip, Math.hypot(a[0] - b[0], a[2] - b[2]) * 30); }
  }
}
assert.ok(slip < .2 && gap < .03, `feet ${slip} ${gap}`); // a weight shift rolls the ankle at about .17 m/s in the short clips as well
console.log(`long recordings ok: ${more.clips.size} clips, a planted ankle moves at most ${(slip * 100).toFixed(1)} cm a second, any ankle ${(gap * 100).toFixed(1)} cm in a thirtieth`);
