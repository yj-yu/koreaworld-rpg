// Brings a recorded gait back to how people walk. The takes come out of the retarget with bent standing knees (25 to 38 degrees in
// the middle of a step, where people have about 10), forearms turned until the palm looks ahead, arms that hardly swing, and a limp or a waddle of
// the one actor that every loop repeats. What is right in a take stays: where the feet go, how the pelvis and the back turn.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { fk } from './pose.mjs';
import { mirrorPose } from './source.mjs';
import { contacts, flatFeet, lockFeet, toFloor } from './loop.mjs';

const RAD = Math.PI / 180, TAU = 2 * Math.PI, X = new Vector3(1, 0, 0), clone = p => ({ root: p.root.clone(), q: p.q.map(q => q.clone()) });
const mod = (k, n) => ((k % n) + n) % n;
// a table over one stride, read between its entries
export const curve = (t, u) => { const f = mod(u, 1) * t.length, a = Math.floor(f), k = f - a; return t[a % t.length] * (1 - k) + t[(a + 1) % t.length] * k; };

// Knee of the leg that stands, in degrees, from its heel strike to toe-off at .6 of the stride, in eighths of that: it gives a little
// under the weight, then straightens (Winter 1991, Perry and Burnfield 2010; rounded).
const STANCE = [6, 15, 16, 12, 8, 6, 8, 16, 34];
// How much earlier the heel comes up than in the takes, in degrees about the ball of the foot, over the same stride in tenths up to .7.
// With bent knees the actors roll off late; a straight leg behind the body stands on the ball by the time the other heel lands.
const ROLL = [0, 0, 0, 1, 7, 13, 15, 5, 0, 0];
// The swing of an arm over one stride, 0 furthest back, 1 furthest forward, from the heel strike of the other side's foot. Mean of both
// arms in seven walks of the CMU database at 1.3 to 1.6 m/s (07_01, 07_02, 08_01, 08_02, 39_01, 39_02, 43_01), smoothed.
const SWING = [.97, .99, .87, .69, .56, .44, .30, .15, .03, 0, .05, .16, .35, .55, .73, .88];
const ELBOW = [.79, .91, .98, .86, .62, .37, .22, .15, .10, .05, .01, .02, .08, .22, .43, .62];

const stance = u => { const f = u / .6 * 8, a = Math.min(7, Math.floor(f)); return STANCE[a] + (STANCE[a + 1] - STANCE[a]) * (f - a); };
export function mean(list) { return list.reduce((a, b) => a + b, 0) / list.length; }
const frame = (x, z) => { const a = x.clone().normalize(), c = z.clone().addScaledVector(a, -z.dot(a)).normalize(); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(a, new Vector3().crossVectors(c, a), c)); };
const setWorld = (skel, p, W, i, q) => { p.q[i] = W.Q[skel.parent[i]].clone().invert().multiply(q).normalize(); };
// how far a joint leans forward from the pose the body was modelled in, in degrees
export const pitchOf = (S, W, name) => { const i = S.skel.names.indexOf(name), v = new Vector3(0, 1, 0).applyQuaternion(W.Q[i].clone().multiply(S.restWorld.Q[i].clone().invert())); return Math.atan2(v.z, v.y) / RAD; };

// One arm. fore: the upper arm ahead of straight down, out: away from the body, bend: the elbow, all in degrees. The palm faces the thigh,
// turned back by `palm`.
export function hangArm(S, p, s, { fore, out, bend, inward = 22, palm = 30, yaw = 0 }) {
  const { skel, restWorld: R } = S, side = s === 'L' ? 1 : -1, [sh, el, wr] = ['UpperArm.', 'LowerArm.', 'Wrist.'].map(n => skel.names.indexOf(n + s)), Z = new Vector3(0, 0, 1);
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw), a = fore * RAD, o = out * RAD, e = bend * RAD, i = inward * RAD;
  const d = new Vector3(side * Math.sin(o), -Math.cos(o) * Math.cos(a), Math.cos(o) * Math.sin(a)).applyQuaternion(turn), f = new Vector3(-side * Math.sin(i), 0, Math.cos(i)).applyQuaternion(turn); f.addScaledVector(d, -f.dot(d)).normalize();
  const h = d.clone().multiplyScalar(Math.cos(e)).addScaledVector(f, Math.sin(e)), g = d.clone().multiplyScalar(-Math.sin(e)).addScaledVector(f, Math.cos(e)), roll = k => g.clone().applyAxisAngle(h, side * palm * k * RAD);
  const upper = R.P[el].clone().sub(R.P[sh]), lower = R.P[wr].clone().sub(R.P[el]), put = (b, x, z, rest) => setWorld(skel, p, fk(skel, p), b, frame(x, z).multiply(frame(rest, Z).invert()).multiply(R.Q[b]));
  put(sh, d, f, upper); put(el, h, roll(.5), lower); put(wr, h, roll(1), lower);
}

// Which way each knee points, frame by frame. A nearly straight leg does not say, so the way ahead always has a say in it: without
// that the knee plane of some takes turned over for a frame, and the leg twitched.
function knees(S, frames) {
  const { skel, B } = S; return frames.map(p => { const W = fk(skel, p), ahead = new Vector3(0, 0, .06).applyQuaternion(W.Q[0].clone().multiply(S.restWorld.Q[0].clone().invert())); return Object.fromEntries(['L', 'R'].map(s => { const [h, k, f] = B.leg[s].map(i => W.P[i]), d = f.clone().sub(h).normalize(), v = k.clone().sub(h); v.addScaledVector(d, -v.dot(d)); if (v.z < 0) v.multiplyScalar(-1); return [s, v.add(ahead).setY(0).normalize()]; })); }).map((_, i, all) => Object.fromEntries(['L', 'R'].map(s => { const v = new Vector3(); for (let d = -2; d <= 2; d++) v.addScaledVector(all[mod(i + d, all.length)][s], 3 - Math.abs(d)); return [s, v.normalize()]; })));
}
// One leg from the hip to an ankle at P with the foot turned as Q, thigh and shin in one plane with the knee towards `pole`.
function bendLeg(S, p, s, P, Q, pole) {
  const { skel, B, restWorld: R } = S, [h, k, f] = B.leg[s], W = fk(skel, p), a = skel.offset[k].length(), b = skel.offset[f].length(), to = P.clone().sub(W.P[h]), d = Math.min(to.length(), (a + b) * .9995), x = (a * a - b * b + d * d) / (2 * d), Z = new Vector3(0, 0, 1);
  to.normalize(); const side = pole.clone().addScaledVector(to, -pole.dot(to)).normalize(), thigh = to.clone().multiplyScalar(x).addScaledVector(side, Math.sqrt(Math.max(0, a * a - x * x))), shin = to.clone().multiplyScalar(d).sub(thigh);
  for (const [i, j, dir] of [[h, k, thigh], [k, f, shin]]) setWorld(skel, p, fk(skel, p), i, frame(dir, side).multiply(frame(R.P[j].clone().sub(R.P[i]), Z).invert()).multiply(R.Q[i])); setWorld(skel, p, fk(skel, p), f, Q);
}

// Leans the back about the waist and lifts or lowers the gaze, both by a fixed angle, so the recorded sway of them stays.
function straighten(S, frames, lean, gaze) {
  const { skel } = S, id = n => skel.names.indexOf(n), turn = (names, a) => { for (const p of frames) for (const n of names) { const W = fk(skel, p); setWorld(skel, p, W, id(n), new Quaternion().setFromAxisAngle(X, a * RAD / names.length).multiply(W.Q[id(n)])); } };
  const at = n => mean(frames.map(p => pitchOf(S, fk(skel, p), n)));
  // each joint above carries its own share plus those below it
  if (lean != null) turn(['Hips', 'Abdomen', 'Torso'], lean - at('Torso')); if (gaze != null) turn(['Neck', 'Head'], gaze - at('Head'));
}

// Height of the pelvis over a walk: as high as the standing legs carry it with the knee they should have, twice up and down a stride.
function carry(S, clip, feet, bob, soft) {
  const { skel, B } = S, n = clip.frames.length, W = clip.frames.map(p => fk(skel, p)), long = s => { const [, b, c] = B.leg[s]; return [skel.offset[b].length(), skel.offset[c].length()]; };
  const high = (k, s, knee) => { const [a, b] = long(s), h = W[k].P[B.leg[s][0]], t = feet[s][k].P, d2 = a * a + b * b + 2 * a * b * Math.cos(knee * RAD), f = (h.x - t.x) ** 2 + (h.z - t.z) ** 2; return t.y + Math.sqrt(Math.max(.01, d2 - f)) - h.y + clip.frames[k].root.y; };
  // least squares on a mean and one wave per step
  let c0 = 0, a = 0, b = 0, m = 0; const want = []; for (let k = 0; k < n; k++) for (const [s, o] of [['L', 0], ['R', .5]]) { const u = mod(k / n - o, 1); if (u < .5) want.push([k, high(k, s, soft + stance(u))]); }
  c0 = mean(want.map(w => w[1])); for (const [k, y] of want) { a += (y - c0) * Math.cos(2 * TAU * k / n); b += (y - c0) * Math.sin(2 * TAU * k / n); m++; } a *= 2 / m; b *= 2 / m;
  const size = Math.hypot(a, b), k0 = size > 1e-6 ? Math.max(.65 * bob / 2 / size, Math.min(1, bob / 2 / size)) : 0, wave = k => k0 * (a * Math.cos(2 * TAU * k / n) + b * Math.sin(2 * TAU * k / n));
  let over = 0; for (let k = 0; k < n; k++) for (const [s, o] of [['L', 0], ['R', .5]]) if (mod(k / n - o, 1) < .51) over = Math.max(over, c0 + wave(k) - high(k, s, 5)); // both legs reach
  return Array.from({ length: n }, (_, k) => c0 + wave(k) - over);
}

// A faster run than the take: each foot stands for less of the stride and the flight between two steps is longer, as when people speed up.
function lengthen(S, clip, stride, reach) {
  const n = clip.frames.length, half = n / 2, on = contacts(S.skel, clip, S.B, { slow: 1.6, high: .05 }), any = Array.from({ length: n }, (_, k) => on.L.some(o => o[k])), start = any.findIndex((v, k) => v && !any[mod(k - 1, n)]); let long = 0; while (any[mod(start + long, n)]) long++;
  const c = Math.min(.42, long / n), now = c * reach * clip.stride / stride, src = u => (u < now ? u / now * c : c + (u - now) / (.5 - now) * (.5 - c)), at = f => { const a = Math.floor(f), k = f - a, p = clip.frames[mod(a, n)], q = clip.frames[mod(a + 1, n)]; return { root: p.root.clone().lerp(q.root, k), q: p.q.map((x, i) => x.clone().slerp(q.q[i], k)) }; };
  const smooth = f => { const p = at(f - .5), q = at(f + .5); return { root: p.root.lerp(q.root, .5), q: p.q.map((x, i) => x.slerp(q.q[i], .5)) }; };
  const frames = Array.from({ length: n }, (_, k) => { const u = mod(k - start, half) / n, side = mod(k - start, n) >= half ? half : 0; return smooth(start + side + src(u) * n); });
  return { ...clip, frames, stride: clip.stride * reach, real: stride };
}

// Lifts the heel of a foot by `a` more degrees about the joint of the toes, which stay as they lie. W: the pose the foot came from.
function rollOn(S, W, f, s, a) {
  const { B } = S, t = B.sole[s][2].b, toe = f.toe ? f.Q.clone().multiply(f.toe) : W.Q[t].clone(), q = new Quaternion().setFromAxisAngle(X, a * RAD);
  const c = W.P[t].clone().sub(W.P[B.leg[s][2]]).applyQuaternion(W.Q[B.leg[s][2]].clone().invert()).applyQuaternion(f.Q).add(f.P);
  f.P.sub(c).applyQuaternion(q).add(c); f.Q.premultiply(q); f.toe = f.Q.clone().invert().multiply(toe).normalize(); f.t = t;
}

// spec: gait.mjs. Changes the frames of a clip, its stride (metres) and T.
export function natural(S, clip, spec) {
  const { skel, B, leg } = S, run = !!spec.run, n = clip.frames.length;
  // the same on both sides: a frame, and the mirrored one half a stride later
  if (spec.even) { const old = clip.frames.map(clone); clip.frames.forEach((p, k) => { const m = mirrorPose(skel, old[(k + n / 2) % n]); p.root.lerp(m.root, spec.even / 2); p.q.forEach((q, i) => { if (spec.hold && spec.hold.test(skel.names[i])) return; q.slerp(m.q[i], spec.even / 2); }); }); }
  const stride = spec.stride * leg; if (run && spec.reach) Object.assign(clip, lengthen(S, clip, stride, spec.reach));
  straighten(S, clip.frames, spec.lean, spec.gaze);
  // where the feet go: steps of the wanted length, about a hand between the heels
  const at = clip.frames.map(p => fk(skel, p)), k = run ? spec.reach || 1 : stride / clip.stride, gap = mean(at.map(W => W.P[B.leg.L[2]].x - W.P[B.leg.R[2]].x)), feet = {}, middle = mean(at.map(W => W.P[0].z));
  for (const [s, side] of [['L', 1], ['R', -1]]) feet[s] = at.map(W => { const P = W.P[B.leg[s][2]].clone(); P.z = middle + (P.z - middle) * k; if (spec.width != null) P.x += side * (spec.width / 100 - gap) / 2; return { P, Q: W.Q[B.leg[s][2]].clone() }; });
  if (!run) { // the heel comes up in time, and the hips are halfway between the feet when a heel lands
    const roll = Math.min(1, spec.stride / 1.6) * (spec.roll ?? 1);
    for (const [s, o] of [['L', 0], ['R', .5]]) for (let i = 0; i < n; i++) { const a = curve(ROLL, i / n - o) * roll; if (a > .1) rollOn(S, at[i], feet[s][i], s, a); }
    const ahead = (s, i) => feet[s][i].P.z - at[i].P[B.leg[s][0]].z, move = (ahead('L', 0) + ahead('R', 0) + ahead('R', n / 2) + ahead('L', n / 2)) / 4 * .9; clip.frames.forEach(p => { p.root.z += move; });
  }
  const pole = knees(S, clip.frames), xs = clip.frames.map(p => p.root.x), sway = (Math.max(...xs) - Math.min(...xs)) * 100, kx = spec.sway != null ? Math.min(1.5, spec.sway / (sway || 1)) : 1, mx = mean(xs); clip.frames.forEach(p => { p.root.x = mx + (p.root.x - mx) * kx; });
  if (run) { if (spec.bob) { const y = clip.frames.map(p => p.root.y), m = mean(y), b = spec.bob / 100 / (Math.max(...y) - Math.min(...y)); clip.frames.forEach(p => { p.root.y = m + (p.root.y - m) * b; }); } }
  else { const y = carry(S, clip, feet, spec.bob / 100, spec.soft || 0); clip.frames.forEach((p, i) => { p.root.y = y[i]; }); }
  // a leg in the air never snaps straight: near its full length the foot comes a little closer to the hip instead
  if (!run) clip.frames.forEach((p, i) => { const W = fk(skel, p); for (const s of 'LR') { const h = W.P[B.leg[s][0]], t = feet[s][i].P, d = t.distanceTo(h), full = B.leg[s].slice(1).reduce((a, j) => a + skel.offset[j].length(), 0), near = full * .982, room = full * .015; if (d > near && mod(i / n - (s === 'L' ? 0 : .5), 1) > .5) t.sub(h).multiplyScalar((near + room * (1 - Math.exp(-(d - near) / room))) / d).add(h); } });
  clip.frames.forEach((p, i) => { for (const s of 'LR') { const f = feet[s][i]; bendLeg(S, p, s, f.P, f.Q, pole[i][s]); if (f.toe) p.q[f.t] = f.toe; } });
  if (!run || !spec.reach) clip.stride = stride; else clip.stride = spec.stride * leg;
  clip.T = clip.stride / spec.speed;
  flatFeet(skel, clip, B); toFloor(skel, clip, B); lockFeet(skel, clip, B, contacts(skel, clip, B), 3);
  // pushing off, the knee is already on its way to the swing: the heel comes up about the ball as far as that takes
  clip.frames.forEach((p, i) => { for (const s of 'LR') { const [h, l, t] = B.leg[s], W = fk(skel, p), f = { P: W.P[t].clone(), Q: W.Q[t].clone() }, u = mod(i / n - (s === 'L' ? 0 : .5), 1);
    if (!run && u > .46 && u < .72) { const a = skel.offset[l].length(), b = skel.offset[t].length(), want = 8 + (u - .46) * 150, far = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(want * RAD)); for (let k = 0; k < 20 && f.P.distanceTo(W.P[h]) > far; k++) rollOn(S, W, f, s, 1);
      const d = f.P.distanceTo(W.P[h]), free = Math.min(1, Math.max(0, (u - .61) / .06)); if (d > far) f.P.sub(W.P[h]).multiplyScalar(1 + (far / d - 1) * free).add(W.P[h]); }
    // the whole sole is on the ground by a tenth of the stride, the toes until they leave it
    const level = (i, q) => { const way = new Vector3(0, 0, 1).applyQuaternion(q.clone().multiply(S.restWorld.Q[i].clone().invert())); return new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(way.x, way.z)).multiply(S.restWorld.Q[i]); }, ramp = (a, b) => { const k = Math.min(1, Math.max(0, (u - a) / (b - a))); return k * k * (3 - 2 * k); };
    const sole = run ? 0 : ramp(.02, .12) * ramp(.4, .3); f.Q.slerp(level(t, f.Q), sole); f.P.y += (S.restWorld.P[t].y - f.P.y) * sole;
    const j = B.sole[s][2].b, lie = run ? 0 : ramp(.02, .12) * ramp(.74, .62), was = f.toe ? f.Q.clone().multiply(f.toe) : W.Q[j].clone(), flat = level(j, was);
    bendLeg(S, p, s, f.P, f.Q, pole[i][s]); p.q[j] = f.Q.clone().invert().multiply(was.slerp(flat, lie)).normalize(); } });
  // and what is on the ground stays where it is while the body goes over it
  if (!run) for (const [s, o] of [['L', 0], ['R', .5]]) { const t = B.leg[s][2], j = B.sole[s][2].b, list = clip.frames.map((p, i) => { const W = fk(skel, p), u = mod(i / n - o, 1); return { p, i, W, u, x: W.P[j].x, z: W.P[j].z + u * clip.stride }; }), on = list.filter(e => e.u > .12 && e.u < .58), x = mean(on.map(e => e.x)), z = mean(on.map(e => e.z));
    for (const e of list) { const k = Math.min(1, Math.max(0, (e.u - .02) / .08)) * Math.min(1, Math.max(0, (.72 - e.u) / .1)); if (k) bendLeg(S, e.p, s, e.W.P[t].clone().add(new Vector3((x - e.x) * k, 0, (z - e.z) * k)), e.W.Q[t].clone(), pole[e.i][s]); } }
  // toes straighten over a few frames once they are off the ground, not in one
  if (!run) for (const [s, o] of [['L', 0], ['R', .5]]) for (let t = B.sole[s][2].b, r = 0; r < 4; r++) { const old = clip.frames.map(p => p.q[t].clone()); clip.frames.forEach((p, i) => { const u = mod(i / n - o, 1); if (u > .61 && u < .97) p.q[t].slerp(old[mod(i - 1, n)].clone().slerp(old[mod(i + 1, n)], .5), .5); }); }
  // arms last: they hang from where the shoulders ended up
  for (const [s, side, from] of [['L', 1, .5], ['R', -1, 0]]) if (spec.arms?.includes(s)) {
    const a = spec.arm, own = 1 - side * (a.uneven ?? .08) * -1; // people swing the left arm a little further
    clip.frames.forEach((p, i) => { const W = fk(skel, p), l = W.P[skel.names.indexOf('UpperArm.L')], r = W.P[skel.names.indexOf('UpperArm.R')], u = i / n - from - (a.late || 0), mid = (a.fore[0] + a.fore[1]) / 2, half = (a.fore[1] - a.fore[0]) / 2 * own, w = curve(SWING, u), e = curve(ELBOW, u);
      hangArm(S, p, s, { fore: mid + (w * 2 - 1) * half, out: a.out ?? 7, bend: a.bend[0] + (a.bend[1] - a.bend[0]) * e, inward: a.inward, palm: a.palm, yaw: Math.atan2(-(l.z - r.z), l.x - r.x) * .6 }); });
  }
  return clip;
}
