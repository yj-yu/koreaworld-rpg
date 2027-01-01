// Finds clean loops in a long take, closes the seam, takes out travel and locks the planted feet.
import { Quaternion, Vector3 } from 'three';
import { fk, facing, wrap, slerpPose } from './pose.mjs';
import { legIK } from './ik.mjs';
const Y = new Vector3(0, 1, 0), clone = p => ({ root: p.root.clone(), q: p.q.map(q => q.clone()) });
const yawBy = (p, a, about) => { const r = new Quaternion().setFromAxisAngle(Y, a); p.root.sub(about).applyQuaternion(r).add(about); p.q[0].premultiply(r); return p; };

export function analyse(skel, poses, dt, B) {
  const W = poses.map(p => fk(skel, p)), n = W.length;
  const face = W.map(w => facing(w.P, B.leg.L[0], B.leg.R[0]));
  for (let i = 1; i < n; i++) face[i] = face[i - 1] + wrap(face[i] - face[i - 1]);
  const speed = W.map((_, i) => { const a = Math.max(0, i - 6), b = Math.min(n - 1, i + 6); return Math.hypot(W[b].P[0].x - W[a].P[0].x, W[b].P[0].z - W[a].P[0].z) / ((b - a) * dt || 1); });
  // how far a foot is ahead of the hips along the direction of facing
  const ahead = s => W.map((w, i) => { const f = w.P[B.leg[s][2]], h = w.P[0]; return (f.x - h.x) * Math.sin(face[i]) + (f.z - h.z) * Math.cos(face[i]); });
  return { W, face, speed, ahead: { L: ahead('L'), R: ahead('R') } };
}

export function strikes(a, dt, minGap = .5) {
  const out = [], g = Math.round(minGap * .5 / dt);
  for (let i = g; i < a.length - g; i++) {
    let top = true; for (let k = -g; k <= g && top; k++) if (a[i + k] > a[i] || (k < 0 && a[i + k] === a[i])) top = false;
    if (top) out.push(i);
  }
  return out;
}

// Pose distance with both frames turned to face +Z: joint positions plus their velocities.
function gap(A, i, j, dt) {
  let s = 0; const n = A.W[0].P.length;
  const loc = (f, k) => { const w = A.W[f], p = w.P[k].clone().sub(w.P[0]); if (k === 0) p.set(0, w.P[0].y, 0); return p.applyAxisAngle(Y, -A.face[f]); };
  for (let k = 0; k < n; k++) {
    const a = loc(i, k), b = loc(j, k); s += a.distanceToSquared(b);
    const va = loc(i + 1, k).sub(loc(i - 1, k)), vb = loc(j + 1, k).sub(loc(j - 1, k));
    s += va.sub(vb).lengthSq() * (.15 / (2 * dt)) ** 2;
  }
  return Math.sqrt(s / n);
}

// Every full stride (left strike to left strike), best first. cost is in metres.
export function strideCandidates(A, dt, { min = .55, max = 2.2, trim = 1 } = {}) {
  const S = strikes(A.ahead.L, dt, min), t0 = trim / dt, out = [], med = [...A.speed].sort((a, b) => a - b)[A.speed.length >> 1];
  for (let k = 0; k + 1 < S.length; k++) {
    const i = S[k], j = S[k + 1], T = (j - i) * dt;
    if (i < t0 || j > A.W.length - t0 || T < min || T > max) continue;
    const turn = Math.abs(A.face[j] - A.face[i]), v = Math.hypot(A.W[j].P[0].x - A.W[i].P[0].x, A.W[j].P[0].z - A.W[i].P[0].z) / T;
    out.push({ i, j, T, v, turn, seam: gap(A, i, j, dt), cost: gap(A, i, j, dt) + turn * .25 + Math.abs(v - med) * .15 });
  }
  return out.sort((a, b) => a.cost - b.cost);
}

export function stillCandidates(A, dt, { min = 4, max = 9, trim = 1, step = 6 } = {}) {
  const out = [], n = A.W.length, t0 = Math.max(1, Math.round(trim / dt));
  for (let i = t0; i < n - t0; i += step) for (let j = i + Math.round(min / dt); j < Math.min(n - t0, i + max / dt); j += step) {
    const seam = gap(A, i, j, dt), move = [.2, .4, .6, .8, 1].reduce((m, f) => Math.max(m, A.W[i].P[0].distanceTo(A.W[Math.round(i + (j - i) * f)].P[0])), 0) + A.W[i].P[0].distanceTo(A.W[j].P[0]); // someone who wanders off is not standing
    out.push({ i, j, T: (j - i) * dt, v: 0, turn: 0, seam, cost: seam + move });
  }
  return out.sort((a, b) => a.cost - b.cost);
}

// Frames 0..n-1 of a closed loop; frame n would equal frame 0. Travel is removed at constant speed,
// the direction of travel (or, standing, the mean facing) becomes +Z.
export function closeLoop(poses, A, c, n) {
  const { i, j } = c, at = f => { const k = Math.floor(f), t = f - k; return t < 1e-6 ? clone(poses[k]) : slerpPose(poses[k], poses[k + 1], t); };
  const a = A.W[i].P[0], b = A.W[j].P[0], travel = Math.hypot(b.x - a.x, b.z - a.z), turn = A.face[j] - A.face[i];
  const out = [];
  for (let k = 0; k <= n; k++) { const p = at(i + (j - i) * k / n); out.push(yawBy(p, -turn * k / n, a)); }
  const e = out[n].root, dir = c.v > .15 ? Math.atan2(e.x - a.x, e.z - a.z) : A.face.slice(i, j).reduce((s, v) => s + v, 0) / (j - i);
  const o = new Vector3(a.x, 0, a.z), step = new Vector3(e.x - a.x, 0, e.z - a.z);
  out.forEach((p, k) => { p.root.sub(o).addScaledVector(step, -k / n); yawBy(p, -dir, new Vector3()); });
  // spread the leftover seam over the whole loop
  const z = out[0], w = out[n], dq = z.q.map((q, m) => w.q[m].clone().invert().multiply(q)), dr = z.root.clone().sub(w.root), id = new Quaternion();
  dq.forEach(q => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); });
  for (let k = 0; k < n; k++) { const t = k / n, s = t * t * (3 - 2 * t); out[k].q.forEach((q, m) => q.multiply(id.clone().slerp(dq[m], s)).normalize()); out[k].root.addScaledVector(dr, s); }
  out.length = n;
  const mx = out.reduce((s, p) => s + p.root.x, 0) / n, mz = out.reduce((s, p) => s + p.root.z, 0) / n;
  out.forEach(p => { p.root.x -= mx; p.root.z -= mz; });
  return { frames: out, T: c.T, stride: c.v > .15 ? travel : 0 };
}

// Sole points (heel, ball, tip) in the clip, with the travel put back.
const solePoint = (w, p) => p.at.clone().applyQuaternion(w.Q[p.b]).add(w.P[p.b]);
export function soles(skel, clip, B) {
  const n = clip.frames.length, W = clip.frames.map(p => fk(skel, p));
  return Object.fromEntries(['L', 'R'].map(s => [s, B.sole[s].map(p => W.map((w, k) => { const q = solePoint(w, p); q.z += clip.stride * k / n; return q; }))]));
}

// Which sole points are planted in each frame: low and slow in world space.
export function contacts(skel, clip, B, { high = .035, slow = .5 } = {}) {
  const n = clip.frames.length, dt = clip.T / n, S = soles(skel, clip, B), out = {};
  for (const s of ['L', 'R']) out[s] = S[s].map(q => {
    const on = q.map((p, k) => {
      if (clip.open) { const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1); return p.y < high && q[b].distanceTo(q[a]) / ((b - a) * dt) < slow; }
      const u = q[(k + 1) % n].clone(), d = q[(k + n - 1) % n].clone(); if (k === n - 1) u.z += clip.stride; if (k === 0) d.z -= clip.stride;
      return p.y < high && u.sub(d).length() / (2 * dt) < slow;
    });
    if (clip.open) return on.map((v, k) => v || !!(on[k - 1] && on[k + 1]));
    return on.map((v, k) => (v && (on[(k + 1) % n] || on[(k + n - 1) % n])) || (on[(k + 1) % n] && on[(k + n - 1) % n]));
  });
  return out;
}

// Puts the lowest planted sole at floor height (the recording floor and the new feet differ by a few cm).
export function toFloor(skel, clip, B) {
  const S = soles(skel, clip, B), low = clip.frames.map((_, k) => Math.min(...['L', 'R'].flatMap(s => S[s].map(q => q[k].y)))).sort((a, b) => a - b);
  const y = low[low.length >> 1]; clip.frames.forEach(p => { p.root.y -= y; }); return y;
}

// The recorded shoes and the new feet do not agree on what level is: a planted sole should lie flat.
export function flatFeet(skel, clip, B) {
  for (const s of ['L', 'R']) for (const [i, a, b] of [[0, 0, 1], [2, 1, 2]]) { // the foot by heel and ball, then the toes by ball and tip
    const bone = B.sole[s][i].b, S = soles(skel, clip, B)[s], low = Math.min(...S[1].map(p => p.y)), speed = S[1].map((p, k) => (k ? p.distanceTo(S[1][k - 1]) : 1)).map(v => v * clip.frames.length / clip.T);
    const pitch = clip.frames.map((_, k) => k).filter(k => S[1][k].y < low + .03 && speed[k] < .35 && Math.abs(S[a][k].y - S[b][k].y) < .05).map(k => Math.atan2(S[a][k].y - S[b][k].y, Math.hypot(S[a][k].x - S[b][k].x, S[a][k].z - S[b][k].z))).sort((x, y) => x - y);
    if (pitch.length < 3) continue;
    const t = Math.max(-.2, Math.min(.2, pitch[pitch.length >> 1]));
    clip.frames.forEach((p, k) => {
      const W = fk(skel, p), d = S[b][k].clone().sub(S[a][k]).setY(0).normalize(), side = new Vector3(d.z, 0, -d.x); // +t lowers the back end
      p.q[bone] = W.Q[skel.parent[bone]].clone().invert().multiply(new Quaternion().setFromAxisAngle(side, -t)).multiply(W.Q[bone]).normalize();
    });
  }
}

// Standing takes tip a few degrees back or forward as a whole; bring the head to `want` radians ahead of the ankles.
// Quiet stands barely move, and nobody stands like that for long. Repeats the loop to 10 s or more and adds a slow
// change of weight from one foot to the other with a small turn of the head. Half the frame rate is enough for it. Hand-made; the feet stay where they are.
export function shiftWeight(skel, clip, B, { side = .04, look = .22, from = 0, seconds = 10 } = {}) {
  const src = clip.frames.filter((_, k) => k % 2 === 0), times = Math.ceil(seconds / clip.T), n = src.length * times, id = b => skel.names.indexOf(b);
  const spin = (p, b, axis, a) => { const i = id(b), W = fk(skel, p); p.q[i].premultiply(new Quaternion().setFromAxisAngle(axis.clone().applyQuaternion(W.Q[skel.parent[i]].clone().invert()), a)).normalize(); };
  const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1);
  clip.frames = Array.from({ length: n }, (_, k) => {
    const p = clone(src[k % src.length]), u = 2 * Math.PI * (k / n + from), W = fk(skel, p), feet = ['L', 'R'].map(s => [W.P[B.leg[s][2]].clone(), W.Q[B.leg[s][2]].clone()]);
    const s = Math.tanh(2.2 * Math.sin(u)) / Math.tanh(2.2); // rests on a foot, then changes over
    p.root.x += side * s; p.root.y -= .006 * s * s; const r = new Quaternion().setFromAxisAngle(Z, .035 * s); p.q[0].premultiply(r);
    const turn = look * (Math.sin(u + 1.1) * .6 + Math.sin(2 * u + from * 9) * .4);
    spin(p, 'Torso', Z, -.03 * s); spin(p, 'Torso', Y, turn * .2); spin(p, 'Neck', Y, turn * .35); spin(p, 'Head', Y, turn * .45); spin(p, 'Head', X, .05 * Math.sin(2 * u + 2));
    feet.forEach(([at, q], i) => legIK(skel, p, B.leg[i ? 'R' : 'L'], at, q)); return p;
  });
  clip.T *= times;
}

// Recorded actors stand wide, or heel to heel. Brings the feet to about hip width by a fixed shift of each foot.
export function hipWidth(skel, clip, B, want = .19) {
  const at = clip.frames.map(p => fk(skel, p)).map(W => ['L', 'R'].map(s => W.P[B.leg[s][2]])), n = at.length;
  const gap = at.reduce((a, [l, r]) => a + (l.x - r.x) / n, 0), cut = gap > want || gap < want - .04 ? (gap - want) / 2 : 0;
  if (cut) clip.frames.forEach((p, k) => at[k].forEach((f, i) => legIK(skel, p, B.leg[i ? 'R' : 'L'], new Vector3(f.x + (i ? cut : -cut), f.y, f.z))));
  return gap;
}

// Brings the thighs of a take on a high stool to the height our clothes are cut for when seated: about level, shins as recorded.
// A hand on the thigh goes up with it. The waist leans forward as in the short seated clips, up to `waist` radians: seated clothes
// are picked by the angle between waist and thigh (skirts in people.js). The chest stays as recorded.
export function levelSeat(skel, clip, B, rest, want = .08, waist = .14) {
  const id = n => skel.names.indexOf(n), [hips, belly, torso] = ['Hips', 'Abdomen', 'Torso'].map(id), side = new Vector3(1, 0, 0), up = new Vector3(), pitchOf = w => { up.set(0, 1, 0).applyQuaternion(w.Q[hips].clone().multiply(rest.Q[hips].clone().invert())); return Math.atan2(up.z, up.y); };
  const lean = clip.frames.map(p => pitchOf(fk(skel, p))).sort((a, b) => a - b)[clip.frames.length >> 1], add = Math.max(0, waist - lean);
  if (add) for (const p of clip.frames) {
    const w = fk(skel, p), all = new Quaternion().setFromAxisAngle(side, add), half = new Quaternion().setFromAxisAngle(side, add / 2), h = all.multiply(w.Q[hips]), b = half.multiply(w.Q[belly]);
    p.q[hips] = w.Q[skel.parent[hips]].clone().invert().multiply(h).normalize(); p.q[belly] = h.clone().invert().multiply(b).normalize(); p.q[torso] = b.clone().invert().multiply(w.Q[torso]).normalize();
  }
  const X = new Vector3(), arm = s => ['UpperArm', 'LowerArm', 'Wrist'].map(n => skel.names.indexOf(`${n}.${s}`)), at = clip.frames.map(p => fk(skel, p)), out = {};
  for (const s of ['L', 'R']) {
    const [hip, knee] = B.leg[s], dirs = at.map(w => w.P[knee].clone().sub(w.P[hip]).normalize()), pitch = dirs.map(d => Math.asin(d.y)).sort((a, b) => a - b)[dirs.length >> 1]; out[s] = want - pitch;
    clip.frames.forEach((p, k) => {
      const w = at[k], d = dirs[k], r = new Quaternion().setFromAxisAngle(X.set(-d.z, 0, d.x).normalize(), want - pitch), near = w.P[skel.names.indexOf(`Wrist.${s}`)], v = near.clone().sub(w.P[hip]);
      const long = v.dot(d), off = v.clone().addScaledVector(d, -long).length(), hold = Math.max(0, Math.min(1, (.24 - off) / .1)) * (long > 0 ? 1 : 0);
      p.q[hip] = w.Q[skel.parent[hip]].clone().invert().multiply(r).multiply(w.Q[hip]).normalize(); p.q[knee] = r.clone().multiply(w.Q[hip]).invert().multiply(w.Q[knee]).normalize();
      if (hold) { const t = r.clone().slerp(new Quaternion(), 1 - hold), wrist = skel.names.indexOf(`Wrist.${s}`); legIK(skel, p, arm(s), v.applyQuaternion(t).add(w.P[hip]), t.clone().multiply(w.Q[wrist])); }
    });
  }
  return out;
}

export function upright(skel, clip, B, want = -.01) {
  const h = skel.names.indexOf('Head'), W = clip.frames.map(p => fk(skel, p)), n = W.length; let a = 0;
  W.forEach(w => { const f = w.P[B.leg.L[2]].clone().add(w.P[B.leg.R[2]]).multiplyScalar(.5), v = w.P[h].clone().sub(f); a += Math.atan2(v.z - .04, v.y) / n; });
  const r = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.max(-.15, Math.min(.15, want - a)));
  clip.frames.forEach(p => { p.root.applyQuaternion(r); p.q[0].premultiply(r); }); return a;
}

const runs = (on, open) => { // runs of true as [start, length], circular unless the clip is open-ended
  if (open) return on.flatMap((v, k) => { if (!v || on[k - 1]) return []; let l = 1; while (on[k + l]) l++; return [[k, l]]; });
  const n = on.length; if (on.every(Boolean)) return [[0, n]];
  const out = []; for (let k = 0; k < n; k++) if (on[k] && !on[(k + n - 1) % n]) { let l = 1; while (on[(k + l) % n]) l++; out.push([k, l]); }
  return out;
};

// Recorded shoes twist a few degrees while planted. Takes that twist out (up to `most` radians; real pivots stay).
function steadyYaw(skel, clip, B, s, on, ease, most = .2) {
  const n = clip.frames.length, foot = B.leg[s][2], [heel, ball] = B.sole[s], W = clip.frames.map(p => fk(skel, p)), any = clip.frames.map((_, k) => on.some(o => o[k])), fix = Array(n).fill(0);
  const yaw = W.map(w => { const h = solePoint(w, heel), b = solePoint(w, ball); return Math.atan2(b.x - h.x, b.z - h.z); });
  for (const [k0, len] of runs(any, clip.open)) {
    const base = yaw[(k0 + (len >> 1)) % n], d = Array.from({ length: len }, (_, l) => Math.max(-most, Math.min(most, wrap(base - yaw[(k0 + l) % n]))));
    d.forEach((v, l) => { fix[(k0 + l) % n] = v; });
    if (len < n) for (let e = 1; e <= ease; e++) {
      const w = 1 - e / (ease + 1), h = w * w * (3 - 2 * w), a = (k0 + n - e) % n, b = (k0 + len - 1 + e) % n;
      if (!any[a] && !(clip.open && k0 - e < 0)) fix[a] += d[0] * h; if (!any[b] && !(clip.open && k0 + len - 1 + e >= n)) fix[b] += d[len - 1] * h;
    }
  }
  clip.frames.forEach((p, k) => { if (!fix[k]) return; const w = W[k]; p.q[foot] = w.Q[skel.parent[foot]].clone().invert().multiply(new Quaternion().setFromAxisAngle(Y, fix[k])).multiply(w.Q[foot]).normalize(); });
}

// Holds the planted part of each foot still: the heel after it lands, then the ball while the heel lifts.
// Corrections fade over `ease` frames into the swing, and no sole point may go below the floor.
export function lockFeet(skel, clip, B, on = contacts(skel, clip, B), ease = 4) {
  const n = clip.frames.length; let miss = 0; const goals = {};
  for (const s of ['L', 'R']) steadyYaw(skel, clip, B, s, on[s], ease);
  for (const s of ['L', 'R']) {
    const S = soles(skel, clip, B)[s], fix = Array.from({ length: n }, () => new Vector3()), any = clip.frames.map((_, k) => on[s].some(o => o[k]));
    const q = (i, k0, l) => { const p = S[i][(k0 + l) % n].clone(); if (k0 + l >= n) p.z += clip.stride; return p; };
    for (const [k0, len] of runs(any, clip.open)) {
      const d = []; let pin = -1, at = null;
      for (let l = 0; l < len; l++) {
        const k = (k0 + l) % n, want = on[s][1][k] ? 1 : on[s][0][k] ? 0 : on[s][2][k] ? 2 : pin;
        if (want !== pin) { const c = l ? d[l - 1] : new Vector3(); at = q(want, k0, l).add(c); pin = want; }
        const e = at.clone().sub(q(pin, k0, l)); e.y = 0; d.push(e);
      }
      // a foot that never lifts must end where it began; otherwise share the correction around zero
      const mid = d.reduce((a, b) => a.add(b), new Vector3()).multiplyScalar(1 / len);
      d.forEach((e, l) => { fix[(k0 + l) % n].copy(e.sub(mid)); });
      if (len < n) for (let e = 1; e <= ease; e++) {
        const w = 1 - e / (ease + 1), h = w * w * (3 - 2 * w), a = (k0 + n - e) % n, b = (k0 + len - 1 + e) % n;
        if (!any[a] && !(clip.open && k0 - e < 0)) fix[a].addScaledVector(d[0], h); if (!any[b] && !(clip.open && k0 + len - 1 + e >= n)) fix[b].addScaledVector(d[len - 1], h);
      }
    }
    // height: planted points rest on the floor, all others stay above it
    const lift = clip.frames.map((_, k) => { const low = Math.min(...S.map(p => p[k].y)); return any[k] ? -low : Math.max(0, -low); });
    fix.forEach((f, k) => { f.y = Math.max(0, -Math.min(...S.map(p => p[k].y)), (lift[(k + n - 1) % n] + 2 * lift[k] + lift[(k + 1) % n]) / 4); if (!any[k] && f.y < 0) f.y = 0; if (any[k]) f.y = lift[k]; });
    goals[s] = clip.frames.map((p, k) => fk(skel, p).P[B.leg[s][2]].clone().add(fix[k]));
  }
  // if a leg cannot reach, lower the hips a little for the whole clip instead of letting the foot float
  const reach = s => { const [a, b, c] = B.leg[s]; return (skel.offset[b].length() + skel.offset[c].length()) * .998; };
  const need = clip.frames.map(p => { const W = fk(skel, p); return Math.max(0, ...['L', 'R'].map(s => { const h = W.P[B.leg[s][0]], g = goals[s][clip.frames.indexOf(p)], f = Math.hypot(h.x - g.x, h.z - g.z), r = reach(s); return (h.y - g.y) - Math.sqrt(Math.max(0, r * r - f * f)); })); });
  const drop = need.map((_, k) => { let v = 0; for (let e = -4; e <= 4; e++) v = Math.max(v, need[(k + e + n) % n] * (1 - Math.abs(e) / 5)); return v; });
  const soft = drop.map((_, k) => Math.max(need[k], (drop[(k + n - 1) % n] + drop[k] * 2 + drop[(k + 1) % n]) / 4));
  clip.frames.forEach((p, k) => { p.root.y -= soft[k]; for (const s of ['L', 'R']) miss = Math.max(miss, legIK(skel, p, B.leg[s], goals[s][k])); });
  return { on, miss, drop: Math.max(...soft) };
}

// slide: metres the weight-bearing point of the sole (heel, then ball, then tip) travels over one plant, summed frame by frame. sink: deepest sole point below the floor.
// float: highest the planted foot hangs. seam: loop jump against an ordinary frame step (1 is seamless).
export function measure(skel, clip, B, on) {
  const n = clip.frames.length, S = soles(skel, clip, B), W = clip.frames.map(p => fk(skel, p)), res = { slide: 0, sink: 0, float: 0, seam: 0 };
  for (const s of ['L', 'R']) {
    for (const [k0, len] of runs(clip.frames.map((_, k) => on[s].some(o => o[k])), clip.open)) {
      let path = 0; for (let l = 0; l < len - 1; l++) {
        const a = (k0 + l) % n, b = (k0 + l + 1) % n, c = [0, 1, 2].filter(i => on[s][i][a] && on[s][i][b]).sort((i, j) => S[s][i][a].y + S[s][i][b].y - S[s][j][a].y - S[s][j][b].y)[0];
        if (c !== undefined) path += Math.hypot(S[s][c][b].x - S[s][c][a].x, S[s][c][b].z - S[s][c][a].z + (b < a ? clip.stride : 0));
      }
      res.slide = Math.max(res.slide, path);
    }
    for (let k = 0; k < n; k++) { const low = Math.min(...S[s].map(q => q[k].y)); res.sink = Math.max(res.sink, -low); if (on[s].some(o => o[k])) res.float = Math.max(res.float, low); }
  }
  const step = (a, b) => Math.max(...W[a].P.map((p, i) => p.distanceTo(W[b].P[i]))), steps = Array.from({ length: n - 1 }, (_, k) => step(k, k + 1)).sort((a, b) => a - b);
  if (!clip.open) res.seam = step(n - 1, 0) / (steps[Math.floor(steps.length * .95)] || 1);
  return res;
}

// A movement that is played once: kept as recorded, moved to start at the origin facing +Z.
export function openClip(poses, A, i, j, dt, fps = 30) {
  const n = Math.max(2, Math.round((j - i) * dt * fps) + 1), o = new Vector3(A.W[i].P[0].x, 0, A.W[i].P[0].z), out = [];
  for (let k = 0; k < n; k++) { const f = i + (j - i) * k / (n - 1), a = Math.floor(f), t = f - a, p = t < 1e-6 ? clone(poses[a]) : slerpPose(poses[a], poses[a + 1], t); p.root.sub(o); out.push(yawBy(p, -A.face[i], new Vector3())); }
  return { frames: out, T: (j - i) * dt, stride: 0, open: true, yaw: A.face[j] - A.face[i] };
}
