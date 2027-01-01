// Plays the recorded motion in motion.bin. No THREE and no scene here: poses are plain arrays, so the
// near rigs, the crowd bake and the tests all read the same numbers.
// Recordings: 100STYLE by Ian Mason, Sebastian Starke and Taku Komura (CC BY 4.0), and the CMU Graphics
// Lab Motion Capture Database (mocap.cs.cmu.edu, funded by NSF EIA-0196217). motion-more.bin: Microsoft
// Rocketbox (Copyright (c) 2020 Microsoft, MIT). See LICENSE-DATA.md.

export function openMotion(buf) {
  const u = new Uint8Array(buf), dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  if (String.fromCharCode(u[0], u[1], u[2], u[3]) !== 'KMO1') throw new Error('not a motion file');
  const hl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + hl))), W = 3 + head.bones.length * 3;
  const at = 8 + hl, N = (u.length - at) / 2, clips = new Map(); let o = 0;
  for (const c of head.clips) {
    const m = new Int16Array(c.n * W);
    for (let w = 0; w < W; w++) { let v = 0; for (let k = 0; k < c.n; k++, o++) { const z = u[at + o] | u[at + N + o] << 8; v += (z >>> 1) ^ -(z & 1); m[k * W + w] = v; } }
    clips.set(c.name, { ...c, m });
  }
  return { ...head, W, clips };
}
export const loadMotion = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`motion ${r.status}`); return openMotion(await r.arrayBuffer()); };

// Puts the clips of a second file beside those of the first. The same joints in the same order, or nothing is taken over.
export function addMotion(bank, more) {
  if (more.W !== bank.W || more.bones.join() !== bank.bones.join()) throw new Error('motion for another skeleton');
  for (const [name, c] of more.clips) if (!bank.clips.has(name)) bank.clips.set(name, c); bank.more = true; return bank;
}

export const makePose = bank => ({ root: new Float32Array(3), q: new Float32Array(bank.bones.length * 4) });

// Pose at `phase` (0..1). Loops wrap, one-off movements stop at the end.
export function samplePose(clip, phase, out) {
  const n = clip.n, W = clip.m.length / n, f = clip.once ? Math.min(1, Math.max(0, phase)) * (n - 1) : (phase - Math.floor(phase)) * n;
  const a = Math.min(n - 1, Math.floor(f)), b = clip.once ? Math.min(n - 1, a + 1) : (a + 1) % n, t = f - a, m = clip.m, A = a * W, B = b * W;
  for (let i = 0; i < 3; i++) out.root[i] = (m[A + i] + (m[B + i] - m[A + i]) * t) / 8192;
  for (let i = 3, o = 0; i < W; i += 3, o += 4) {
    const x = m[A + i] / 32767, y = m[A + i + 1] / 32767, z = m[A + i + 2] / 32767, w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z));
    let X = m[B + i] / 32767, Y = m[B + i + 1] / 32767, Z = m[B + i + 2] / 32767, V = Math.sqrt(Math.max(0, 1 - X * X - Y * Y - Z * Z));
    if (x * X + y * Y + z * Z + w * V < 0) { X = -X; Y = -Y; Z = -Z; V = -V; }
    put(out.q, o, x + (X - x) * t, y + (Y - y) * t, z + (Z - z) * t, w + (V - w) * t);
  }
  return out;
}
function put(q, o, x, y, z, w) { const l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); q[o] = x * l; q[o + 1] = y * l; q[o + 2] = z * l; q[o + 3] = w * l; }

// Mixes pose b into a by k (0..1). `mask` holds one weight per bone, for upper-body layers.
export function mixPose(a, b, k, mask) {
  const r = mask ? k * mask[0] : k; for (let i = 0; i < 3; i++) a.root[i] += (b.root[i] - a.root[i]) * r;
  for (let o = 0, i = 0; o < a.q.length; o += 4, i++) {
    const w = mask ? k * mask[i] : k; if (!w) continue;
    const p = a.q, q = b.q, s = p[o] * q[o] + p[o + 1] * q[o + 1] + p[o + 2] * q[o + 2] + p[o + 3] * q[o + 3] < 0 ? -w : w, v = 1 - w;
    put(p, o, p[o] * v + q[o] * s, p[o + 1] * v + q[o + 1] * s, p[o + 2] * v + q[o + 2] * s, p[o + 3] * v + q[o + 3] * s);
  }
  return a;
}
const UPPER = /^(Abdomen|Torso|Chest|Neck|Head|Shoulder|UpperArm|LowerArm|Wrist)/;
export const maskOf = (bank, test = UPPER) => Float32Array.from(bank.bones, b => (test.test(b) ? 1 : 0));

// Phase to add for a step of dt seconds. The feet hold only if phase follows the distance walked:
// leg is this body's leg length in metres, speed is in metres a second.
export const phaseStep = (clip, dt, speed = 0, leg = 1) => (clip.stride > 0 ? speed * dt / (clip.stride * leg) : dt / clip.T);
export const naturalSpeed = (clip, leg) => clip.stride * leg / clip.T;

// Writes a pose onto bones ({ position, quaternion }, by name). `leg` is thigh plus shin and `bodyY` the rest
// height of Body on this body, both in metres, so one clip stands level on people of any height.
export function applyPose(bank, pose, bones, leg, bodyY) {
  bank.bones.forEach((n, i) => { const b = bones[n]; if (b) b.quaternion.set(pose.q[i * 4], pose.q[i * 4 + 1], pose.q[i * 4 + 2], pose.q[i * 4 + 3]); });
  bones.Body?.position.set(pose.root[0] * leg, bodyY + pose.root[1] * leg, pose.root[2] * leg);
}
export function applyHands(bank, bones, name = 'relaxed', side = '') {
  for (const [n, q] of Object.entries(bank.hands[name] || {})) if (!side || n.endsWith(side)) bones[n]?.quaternion.set(q[0], q[1], q[2], q[3]);
}
// The hands that belong to a clip: relaxed, and closed around the phone on the side that holds one.
export function clipHands(bank, bones, clip) { applyHands(bank, bones); if (clip.grip) applyHands(bank, bones, 'phone', clip.grip); }

// Crowd version. `rig` is this body's own rest pose: for each bank bone its parent index, offset and the
// inverse of its rest matrix. Fingers follow the wrist, so a crowd mesh needs only the bank's 23 bones.
const mul = (o, A, a, B, b) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = A[a + r * 4] * B[b + c] + A[a + r * 4 + 1] * B[b + 4 + c] + A[a + r * 4 + 2] * B[b + 8 + c] + (c === 3 ? A[a + r * 4 + 3] : 0); };
const compose = (o, at, q, i, x, y, z) => {
  const X = q[i], Y = q[i + 1], Z = q[i + 2], W = q[i + 3];
  o[at] = 1 - 2 * (Y * Y + Z * Z); o[at + 1] = 2 * (X * Y - Z * W); o[at + 2] = 2 * (X * Z + Y * W); o[at + 3] = x;
  o[at + 4] = 2 * (X * Y + Z * W); o[at + 5] = 1 - 2 * (X * X + Z * Z); o[at + 6] = 2 * (Y * Z - X * W); o[at + 7] = y;
  o[at + 8] = 2 * (X * Z - Y * W); o[at + 9] = 2 * (Y * Z + X * W); o[at + 10] = 1 - 2 * (X * X + Y * Y); o[at + 11] = z;
};
// bones: { name: { parent: name, position: {x,y,z}, quaternion: {x,y,z,w} } } in the rest pose (THREE bones work, parent is a bone there)
export function makeRig(bank, bones) {
  const n = bank.bones.length, rig = { parent: new Int16Array(n), offset: new Float32Array(n * 3), inv: new Float32Array(n * 12), leg: 0, bodyY: 0 }, rest = new Float32Array(n * 4);
  bank.bones.forEach((b, i) => {
    const o = bones[b], p = o.parent?.name ?? o.parent; rig.parent[i] = bank.bones.findIndex(k => k === p || k.replace('.', '') === p);
    rig.offset.set([o.position.x, o.position.y, o.position.z], i * 3); rest.set([o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w], i * 4);
  });
  const len = b => Math.hypot(...rig.offset.subarray(bank.bones.indexOf(b) * 3, bank.bones.indexOf(b) * 3 + 3));
  rig.leg = len('LowerLeg.L') + len('Foot.L'); rig.bodyY = rig.offset[1]; rig.bodyZ = rig.offset[2];
  const W = world(rig, rest, rig.offset[0], rig.offset[1], rig.offset[2]);
  for (let i = 0; i < n; i++) { // inverse of a rotation and a move
    const a = i * 12, m = W, v = rig.inv; for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) v[a + r * 4 + c] = m[a + c * 4 + r]; v[a + r * 4 + 3] = -(m[a + r] * m[a + 3] + m[a + 4 + r] * m[a + 7] + m[a + 8 + r] * m[a + 11]); }
  }
  return rig;
}
const L = new Float32Array(12);
function world(rig, q, x, y, z, out = new Float32Array(rig.parent.length * 12)) {
  for (let i = 0; i < rig.parent.length; i++) {
    const p = rig.parent[i];
    if (p < 0) compose(out, i * 12, q, i * 4, x, y, z);
    else { compose(L, 0, q, i * 4, rig.offset[i * 3], rig.offset[i * 3 + 1], rig.offset[i * 3 + 2]); mul(out.subarray(i * 12, i * 12 + 12), out, p * 12, L, 0); }
  }
  return out;
}
export const boneMatrices = (rig, pose, out) => world(rig, pose.q, pose.root[0] * rig.leg, rig.bodyY + pose.root[1] * rig.leg, pose.root[2] * rig.leg, out);

// One texture row per frame, three RGBA texels (a 3x4 skinning matrix) per bone. `rows` gives each clip's
// first row and row count; the last row repeats the first for loops, so plain linear filtering closes them.
export function bakeCrowd(bank, rig, names = [...bank.clips.keys()], perSecond = 12) {
  const nb = bank.bones.length, rows = {}, pose = makePose(bank); let h = 0;
  for (const n of names) { const c = bank.clips.get(n), k = c.stride ? 16 : Math.max(4, Math.round(c.T * perSecond)); rows[n] = { row: h, n: k, T: c.T, stride: c.stride * rig.leg }; h += k + 1; }
  const data = new Float32Array(h * nb * 12), W = new Float32Array(nb * 12);
  for (const n of names) for (let k = 0; k <= rows[n].n; k++) {
    const c = bank.clips.get(n); samplePose(c, c.once ? k / rows[n].n : (k % rows[n].n) / rows[n].n, pose); boneMatrices(rig, pose, W);
    const at = (rows[n].row + k) * nb * 12; for (let b = 0; b < nb; b++) mul(data.subarray(at + b * 12, at + b * 12 + 12), W, b * 12, rig.inv, b * 12);
  }
  return { data, width: nb * 3, height: h, rows };
}
