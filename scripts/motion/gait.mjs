#!/usr/bin/env node
// Corrects every walk and run of motion.bin by lib/natural.mjs. Runs once on the file that bake.mjs writes:
//   node scripts/motion/gait.mjs [--in file] [--out public/avatar-assets/motion.bin]
import fs from 'node:fs';
import { Quaternion, Vector3 } from 'three';
import { openMotion } from '../../public/avatar/motion-clips.js';
import { packMotion } from './lib/pack.mjs';
import { plainSkeleton } from './lib/skeleton.mjs';
import { natural } from './lib/natural.mjs';

// stride: in leg lengths (people of 1.65 to 1.75 m: 1.37 m at 1.25 m/s, step length and rate both rising with the root of the speed).
// speed: m/s on a leg of .82 m, only for showing a clip by itself. bob, sway: how far the pelvis goes up and down and from side to side, cm.
// width: between the heels, cm. lean: of the back, gaze: of the head, degrees forward. fore, bend: the arm furthest back and forward, elbow least and most.
// from: another take that has the legs for it.
// Ranges for grown-ups at a street pace: Winter 1991, Perry and Burnfield 2010, Hejrati et al. 2016. How far a style departs from them is an estimate.
const BOTH = 'LR', HELD = /Shoulder|UpperArm|LowerArm|Wrist|Neck|Head/;
const walk = (stride, speed, more = {}) => ({ even: 1, stride, speed, bob: 1.4 * stride * stride, sway: 3.6, width: 9, lean: 4, gaze: 2, arms: BOTH, ...more, arm: { fore: [-19, 9], bend: [16, 36], ...more.arm } });
const run = (stride, speed, more = {}) => ({ run: true, even: 1, stride, speed, sway: 2, width: 6, lean: 10, gaze: 3, arms: BOTH, ...more, arm: { fore: [-48, 6], bend: [82, 104], out: 11, inward: 30, palm: 0, ...more.arm } });
export const GAITS = {
  plain: walk(1.66, 1.25), plain2: walk(1.7, 1.3, { lean: 2, arm: { fore: [-22, 13], bend: [14, 40] } }), plain3: walk(1.7, 1.3, { lean: 5, gaze: 5, arm: { fore: [-18, 7], bend: [22, 38], out: 9 } }), plain4: walk(1.62, 1.22, { lean: 3, arm: { fore: [-15, 7], bend: [18, 32] } }),
  reserved: walk(1.58, 1.2, { gaze: 6, arm: { fore: [-12, 4], bend: [16, 26], out: 5 } }), lively: walk(1.76, 1.36, { bob: 5, lean: 2, gaze: -1, arm: { fore: [-25, 17], bend: [16, 48] } }),
  brisk: walk(1.86, 1.52, { lean: 6, arm: { fore: [-27, 16], bend: [18, 56] } }), power: walk(1.9, 1.65, { lean: 6, arm: { fore: [-34, 16], bend: [62, 88], inward: 26 } }),
  pocket: walk(1.6, 1.2, { gaze: 5, arms: '' }), shuffle: walk(1.26, .85, { bob: 2, sway: 5, width: 11, soft: 3, lean: 8, gaze: 9, arm: { fore: [-10, 6], bend: [26, 38] } }),
  swagger: walk(1.76, 1.32, { sway: 5, width: 12, lean: 1, gaze: -2, arm: { fore: [-24, 12], bend: [20, 40], out: 13 } }), kid: walk(1.62, 1.35, { bob: 4.4, lean: 3, gaze: 0, soft: 2, arm: { fore: [-26, 17], bend: [14, 44], out: 9 } }),
  call: walk(1.6, 1.2, { arms: 'R', hold: HELD, gaze: null, arm: { fore: [-15, 7] } }), callR: walk(1.6, 1.2, { arms: 'L', hold: HELD, gaze: null, arm: { fore: [-15, 7] } }), screen: walk(1.46, 1.02, { arms: 'R', hold: HELD, lean: 6, gaze: null, arm: { fore: [-12, 5], bend: [16, 28] } }),
  stroll: walk(1.52, 1.08, { sway: 4.4, lean: 1, gaze: 0, arm: { fore: [-15, 6], bend: [14, 28] } }), low: walk(1.5, 1.05, { sway: 5, soft: 4, lean: 11, gaze: 15, arm: { fore: [-10, 3], bend: [12, 22] } }),
  heavy: walk(1.58, 1.18, { sway: 5, width: 12, lean: 2, arm: { fore: [-16, 8], bend: [20, 34], out: 15 } }), tired: walk(1.46, 1.02, { sway: 4.6, soft: 4, lean: 9, gaze: 12, arm: { fore: [-11, 5], bend: [12, 24] } }),
  behind: walk(1.44, 1, { from: 'stroll', sway: 4.6, width: 11, gaze: 0, lean: 6, arm: { fore: [-27, -24], bend: [70, 72], out: 14, inward: 88, palm: 0 } }), narrow: walk(1.6, 1.2, { width: 5, sway: 3, lean: 2, arm: { fore: [-18, 10], bend: [18, 36], out: 9 } }), proud: walk(1.76, 1.4, { lean: 0, gaze: -3, arm: { fore: [-22, 11], bend: [16, 36] } }),
  old: walk(1.24, .85, { bob: 2, sway: 5, width: 11, soft: 4, lean: 10, gaze: 10, arm: { fore: [-10, 6], bend: [28, 40] } }), stooped: walk(1.08, .7, { bob: 1.6, sway: 5, width: 12, soft: 9, lean: 26, gaze: 18, arm: { fore: [-6, 8], bend: [36, 48] } }),
  caneR: walk(1.3, .85, { even: 0, bob: 2, sway: 5, soft: 4, gaze: 6, lean: null, arms: 'L', arm: { fore: [-10, 6], bend: [22, 32] } }), caneL: walk(1.3, .85, { even: 0, bob: 2, sway: 5, soft: 4, gaze: 6, lean: null, arms: 'R', arm: { fore: [-10, 6], bend: [22, 32] } }),
  tipsy: walk(1.42, 1, { even: .4, sway: 8, width: 13, soft: 4, lean: 6, gaze: 8, arm: { fore: [-15, 9], bend: [16, 34], out: 11 } }), folded: walk(1.62, 1.22, { arms: '', gaze: 3 }), angry: walk(1.94, 1.7, { lean: 8, gaze: 5, arm: { fore: [-30, 17], bend: [22, 54] } }),
  jog: run(2.5, 2.65, { bob: 8 }), run: run(2.78, 3.05, { bob: 8 }), sprint: run(4.05, 5, { reach: 1.12, bob: 8, lean: 12, arm: { fore: [-58, 16], bend: [78, 108] } }), runKid: run(2.7, 2.6, { bob: 8, lean: 8, arm: { fore: [-50, 12], bend: [70, 100] } }),
};

export function correct(bank, S) {
  const { leg, skel } = S, W = bank.W, up = skel.offset[0].y;
  return [...bank.clips.values()].map(c => (GAITS[c.name]?.from && !bank.even ? { ...bank.clips.get(GAITS[c.name].from), name: c.name } : c)).map(({ m, name, n, T, stride, once, yaw, ...meta }) => {
    const frames = Array.from({ length: n }, (_, k) => ({ root: new Vector3(m[k * W] / 8192 * leg, m[k * W + 1] / 8192 * leg + up, m[k * W + 2] / 8192 * leg), q: bank.bones.map((_, b) => { const o = k * W + 3 + b * 3, x = m[o] / 32767, y = m[o + 1] / 32767, z = m[o + 2] / 32767; return new Quaternion(x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))); }) }));
    const clip = { name, T, stride: stride * leg, frames, open: !!once, yaw, meta }; return GAITS[name] && !bank.even ? natural(S, clip, GAITS[name]) : clip;
  });
}

if (process.argv[1]?.endsWith('gait.mjs')) {
  const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, out = arg('out', 'public/avatar-assets/motion.bin');
  const bank = openMotion(fs.readFileSync(arg('in', out))); if (bank.even) throw new Error('these gaits have been corrected already: start from the file of bake.mjs');
  const S = plainSkeleton(JSON.parse(fs.readFileSync(new URL('../../tests/fixtures/motion-rigs.json', import.meta.url))).woman), { clips, W, more, ...head } = bank, bin = packMotion({ ...head, even: 1 }, correct(bank, S), S.leg, S.skel.offset[0].y);
  fs.writeFileSync(out, bin); console.log(`${bank.clips.size} clips, ${Object.keys(GAITS).length} gaits corrected, ${(bin.length / 1024).toFixed(0)} KB`);
}
