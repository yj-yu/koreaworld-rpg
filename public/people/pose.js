// One moving body as numbers: recorded clips in, one 3x4 matrix per joint out. The same code moves near people every frame
// and bakes the walks of the far crowd.
import { samplePose, applyPose, makePose, mixPose } from '../avatar/motion-clips.js';
import { skirts } from './people.js';
import { createHands } from './hands.js';
import { createPoser } from './poser.js';
import { at as moment, inPockets } from './gestures.js';
import { LIVE_BONES } from './batch.js';
import { createLap } from './lap.js';
import { FAR_BONES } from './parts-layout.js';

const invert = (p, q, out = new Float32Array(12)) => { // inverse of a rotation and a move
  const [x, y, z, w] = q, m = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
  for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) out[r * 4 + c] = m[r * 3 + c]; out[r * 4 + 3] = -(m[r * 3] * p[0] + m[r * 3 + 1] * p[1] + m[r * 3 + 2] * p[2]); } return out;
};
// a product of two 3x4 matrices, written out: it runs a few thousand times a frame
const times = (o, at, A, a, B, b) => {
  const b0 = B[b], b1 = B[b + 1], b2 = B[b + 2], b3 = B[b + 3], b4 = B[b + 4], b5 = B[b + 5], b6 = B[b + 6], b7 = B[b + 7], b8 = B[b + 8], b9 = B[b + 9], b10 = B[b + 10], b11 = B[b + 11];
  let x = A[a], y = A[a + 1], z = A[a + 2]; o[at] = x * b0 + y * b4 + z * b8; o[at + 1] = x * b1 + y * b5 + z * b9; o[at + 2] = x * b2 + y * b6 + z * b10; o[at + 3] = x * b3 + y * b7 + z * b11 + A[a + 3];
  x = A[a + 4]; y = A[a + 5]; z = A[a + 6]; o[at + 4] = x * b0 + y * b4 + z * b8; o[at + 5] = x * b1 + y * b5 + z * b9; o[at + 6] = x * b2 + y * b6 + z * b10; o[at + 7] = x * b3 + y * b7 + z * b11 + A[a + 7];
  x = A[a + 8]; y = A[a + 9]; z = A[a + 10]; o[at + 8] = x * b0 + y * b4 + z * b8; o[at + 9] = x * b1 + y * b5 + z * b9; o[at + 10] = x * b2 + y * b6 + z * b10; o[at + 11] = x * b3 + y * b7 + z * b11 + A[a + 11];
};
export const farNames = (bank, names) => [...bank.bones, ...names.filter(n => n.startsWith('Skirt.'))];

export function createBody(THREE, bank, { bones: list, leg, bodyY, skirt = -1, seats = {}, knees = 9, lies, lap = null, seed, age }, rig = null, scale = 1) {
  // Nothing here reads angles, and working them out after every turn of a joint cost as much as the pose itself.
  const n = list.length, bones = {}, order = list.map(b => { const o = new THREE.Group(); o.name = b.name; o.quaternion._onChange(() => {}); o.position.fromArray(b.offset); o.quaternion.fromArray(b.rest); return bones[b.name] = o; });
  const parent = Int16Array.from(list, b => (b.parent ? list.findIndex(x => x.name === b.parent) : -1)), inverse = new Float32Array(n * 12), W = new Float32Array(n * 12), L = new Float32Array(12);
  list.forEach((b, i) => inverse.set(invert(b.bindP, b.bindQ), i * 12));
  const names = list.map(b => b.name), shared = farNames(bank, names).map(x => names.indexOf(x)), far = new Float32Array(FAR_BONES * 12); if (rig) farNames(bank, rig.bones.map(b => b.name)).forEach((x, i) => { const b = rig.bones.find(y => y.name === x); far.set(invert(b.bindP, b.bindQ).map(v => v * scale), i * 12); });
  const hang = skirt >= 0 ? skirts(THREE, bones, list, skirt, Object.entries(seats).map(([name, at]) => ({ name, at })), knees, lies) : null, pose = makePose(bank), before = makePose(bank), hands = createHands(list, bones, { seed, age }), headAt = list.findIndex(b => b.name === 'Head'), spot = [0, 0, 0], lay = lap && createLap(bones, list, lap); let held = null, poser = null;
  const body = {
    bones, hands, leg, bodyY, names,
    // clip and phase, and for a moment the clip before it
    play(clip, phase, last, lastPhase, k = 1) {
      samplePose(clip, phase, pose); if (last && k < 1) { samplePose(last, lastPhase, before); mixPose(pose, before, 1 - k); }
      if (held !== clip) { held = clip; hands.clip(bank, clip); } applyPose(bank, pose, bones, leg, bodyY);
      // the shared bodies of the far crowd; near people get their pockets from their driver (actor.js)
      if (!lap && inPockets(clip.name)) (poser ||= createPoser(bank, { bones, list, leg, bodyY })).apply({}, ['L', 'R'].map(side => moment('pocket', 1, { side })));
      if (clip.holds) (poser ||= createPoser(bank, { bones, list, leg, bodyY })).apply({}, clip.holds.map(h => moment(h.name, 1, { side: h.side })));          // far-things.js
    },
    settle() { lay?.(); return hang?.() || ''; },          // hands off the cloth (lap.js); the name of the sitting shape that fits this pose, if any
    // joint matrices with the person standing at x, y, z and turned by yaw. size: for small children, whom the shapes alone leave too tall
    world(x = 0, y = 0, z = 0, yaw = 0, size = 1) {
      const c = Math.cos(yaw) * size, s = Math.sin(yaw) * size;
      for (let i = 0; i < n; i++) {
        const b = order[i], p = parent[i], o = i * 12;
        if (b.matrixAutoUpdate) { const q = b.quaternion, X = q.x, Y = q.y, Z = q.z, w = q.w, t = b.position; L[0] = 1 - 2 * (Y * Y + Z * Z); L[1] = 2 * (X * Y - Z * w); L[2] = 2 * (X * Z + Y * w); L[3] = t.x; L[4] = 2 * (X * Y + Z * w); L[5] = 1 - 2 * (X * X + Z * Z); L[6] = 2 * (Y * Z - X * w); L[7] = t.y; L[8] = 2 * (X * Z - Y * w); L[9] = 2 * (Y * Z + X * w); L[10] = 1 - 2 * (X * X + Y * Y); L[11] = t.z; }
        else { const e = b.matrix.elements; for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) L[r * 4 + k] = e[k * 4 + r]; }
        if (p < 0) for (let k = 0; k < 4; k++) { const a = L[k], d = L[8 + k]; W[o + k] = c * a + s * d + (k === 3 ? x : 0); W[o + 4 + k] = L[4 + k] * size + (k === 3 ? y : 0); W[o + 8 + k] = c * d - s * a + (k === 3 ? z : 0); } else times(W, o, W, p * 12, L, 0);
      }
      return W;
    },
    write(out, at) { for (let i = 0; i < n; i++) times(out, at + i * 12, W, i * 12, inverse, i * 12); if (rig) for (let i = 0; i < FAR_BONES; i++) times(out, at + (n + i) * 12, W, shared[i] * 12, far, i * 12); },
    writeFar(out, at) { for (let i = 0; i < FAR_BONES; i++) times(out, at + i * 12, W, shared[i] * 12, inverse, shared[i] * 12); },
    // x, z and facing of the head after world()
    head() { const i = headAt * 12; spot[0] = W[i + 3]; spot[1] = W[i + 11]; spot[2] = Math.atan2(W[i + 2], W[i + 10]); return spot; },
    joint(name, m) { const i = names.indexOf(name) * 12; return i < 0 ? null : m.set(W[i], W[i + 1], W[i + 2], W[i + 3], W[i + 4], W[i + 5], W[i + 6], W[i + 7], W[i + 8], W[i + 9], W[i + 10], W[i + 11], 0, 0, 0, 1); },
  };
  if (n + FAR_BONES >= LIVE_BONES) throw new Error('people: more joints than a row holds'); return body;
}
