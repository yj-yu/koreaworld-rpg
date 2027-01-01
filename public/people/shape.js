// One person as numbers: adds up body and face changes, finds the joints, and moves clothes and hair along.
// No THREE and no scene here, so the game, the wardrobe, a worker and the tests share it.

const add = (out, d, k) => { for (let i = 0; i < out.length; i++) out[i] += d[i] * k; };
function addSome(out, index, d, k) { for (let i = 0; i < index.length; i++) { const o = index[i] * 3; out[o] += d[i * 3] * k; out[o + 1] += d[i * 3 + 1] * k; out[o + 2] += d[i * 3 + 2] * k; } }

// look.shape: { heavy: .3 }, look.face: { eyeSize: -.4 } (-1..1), look.form: { round: .5 }
export function shapeBody(body, faces, look = {}) {
  const v = body.a.position.slice(), joint = body.a.joint.slice();
  for (const [k, x] of Object.entries(look.shape || {})) if (x && body.a[`shape.${k}`]) { add(v, body.a[`shape.${k}`], x); add(joint, body.a[`shape.${k}.joint`], x); }
  for (const [k, x] of Object.entries(look.face || {})) { const n = `feature.${k}${x < 0 ? '-' : '+'}`; if (x && faces.a[n]) addSome(v, faces.a[`${n}.i`], faces.a[n], Math.abs(x)); }
  for (const [k, x] of Object.entries(look.form || {})) if (x && faces.a[`form.${k}`]) addSome(v, faces.a[`form.${k}.i`], faces.a[`form.${k}`], x);
  const moved = v.slice(), was = body.a.position; for (let i = 0; i < v.length; i++) moved[i] -= was[i];
  return { v, joint, moved };
}

// Points of a piece after the body changed: each keeps its place relative to the few body points it is tied to.
export function follow(piece, moved) {
  const { position, tie, tieWeight } = piece.a, out = position.slice();
  for (let i = 0, o = 0; o < out.length; i += 4, o += 3) for (let k = 0; k < 4; k++) { const w = tieWeight[i + k] / 255, b = tie[i + k] * 3; out[o] += moved[b] * w; out[o + 1] += moved[b + 1] * w; out[o + 2] += moved[b + 2] * w; }
  if (piece.skirt) even(piece, out);
  return out;
}

// Cloth that hangs free is far from the points it follows, and its neighbours may follow others: spread the change evenly.
const HELPER = 62;          // joints from here on are the four that carry skirts
function even({ a: { position, joints, weights, weld, lod0 } }, out) {
  const n = weld.reduce((m, x) => Math.max(m, x), 0) + 1, d = new Float32Array(n * 3), sum = new Float32Array(n * 3), near = new Float32Array(n), free = new Float32Array(n); let any = false;
  for (let i = 0; i < weld.length; i++) { const g = weld[i]; let w = 0; for (let c = 0; c < 3; c++) { d[g * 3 + c] = out[i * 3 + c] - position[i * 3 + c]; any ||= Math.abs(d[g * 3 + c]) > 2e-3; } for (let k = i * 4; k < i * 4 + 4; k++) if (joints[k] >= HELPER) w += weights[k] / 255; free[g] = Math.min(1, w * 1.5); }
  if (!any) return;
  for (let r = 0; r < 60; r++) {
    sum.fill(0); near.fill(0);
    for (let i = 0; i < lod0.length; i++) { const a = weld[lod0[i]], b = weld[lod0[i % 3 === 2 ? i - 2 : i + 1]]; for (let c = 0; c < 3; c++) { sum[a * 3 + c] += d[b * 3 + c]; sum[b * 3 + c] += d[a * 3 + c]; } near[a]++; near[b]++; }
    for (let g = 0; g < n; g++) if (free[g] && near[g]) for (let c = 0; c < 3; c++) d[g * 3 + c] += free[g] * (sum[g * 3 + c] / near[g] - d[g * 3 + c]);
  }
  for (let i = 0; i < weld.length; i++) if (free[weld[i]]) for (let c = 0; c < 3; c++) out[i * 3 + c] = position[i * 3 + c] + d[weld[i] * 3 + c];
}

// Smooth normals. `same` maps every point to a shared one, so texture seams do not show.
export function normals(v, t, same, count = v.length / 3) {
  const n = new Float32Array(count * 3), out = same ? new Float32Array(v.length) : n;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3, x1 = v[b] - v[a], y1 = v[b + 1] - v[a + 1], z1 = v[b + 2] - v[a + 2], x2 = v[c] - v[a], y2 = v[c + 1] - v[a + 1], z2 = v[c + 2] - v[a + 2];
    const x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2;
    for (let j = 0; j < 3; j++) { const o = (same ? same[t[i + j]] : t[i + j]) * 3; n[o] += x; n[o + 1] += y; n[o + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = 1 / (Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1); n[i] *= l; n[i + 1] *= l; n[i + 2] *= l; }
  if (same) for (let i = 0; i < same.length; i++) { const o = same[i] * 3; out[i * 3] = n[o]; out[i * 3 + 1] = n[o + 1]; out[i * 3 + 2] = n[o + 2]; }
  return out;
}

// ---- skeleton: scripts/people/rig.py fit(), in quaternions
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
export const mulQ = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const conj = q => [-q[0], -q[1], -q[2], q[3]];
// Runs a hundred times a person and frame (poser.js), so it is written out.
export const turn = (q, v) => {
  const a = q[0], b = q[1], c = q[2], w = q[3], x = v[0], y = v[1], z = v[2], tx = (b * z - c * y) * 2, ty = (c * x - a * z) * 2, tz = (a * y - b * x) * 2;
  return [x + w * tx + (b * tz - c * ty), y + w * ty + (c * tx - a * tz), z + w * tz + (a * ty - b * tx)];
};
const arc = (a, b) => { a = unit(a); b = unit(b); const c = cross(a, b); return unit([...c, 1 + dot(a, b)]); };
const fromAxes = (x, y, z) => { // columns of a rotation
  const m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t = m[0] + m[4] + m[8]; let s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; }
  if (m[0] > m[4] && m[0] > m[8]) { s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; return [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
  if (m[4] > m[8]) { s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; return [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; }
  s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s];
};
export const HELPERS = ['Skirt.FL', 'Skirt.FR', 'Skirt.BL', 'Skirt.BR'];

// Bones in the pose the body was modelled in (bindP, bindQ, world) and at rest (offset, rest, relative to the parent).
export function fitBones(body, joint) {
  const { bones, parents, rest, tips, aim } = body, at = {}, P = {}, Q = {};
  [...bones, ...tips].forEach((n, i) => { P[n] = [joint[i * 3], joint[i * 3 + 1], joint[i * 3 + 2]]; });
  const R0 = Object.fromEntries(bones.map((n, i) => [n, rest[i]]));
  for (const n of bones) {
    let q = R0[n];
    if (aim[n]) {
      let d = sub(P[aim[n]], P[n]); const y = turn(q, [0, 1, 0]);
      if (n.startsWith('Foot')) d = [d[0], y[1] * Math.hypot(d[0], d[2]), d[2]];
      q = mulQ(n.startsWith('Wrist') ? palm(n, P, y) : arc(y, d), q);
    }
    Q[n] = q;
  }
  for (const s of 'LR') Q[`Toe.${s}`] = Q[`Foot.${s}`];
  const list = bones.map((n, i) => {
    const p = parents[i] || null; at[n] = i;
    return { name: n, parent: p, bindP: P[n], bindQ: Q[n], offset: p ? turn(conj(Q[p]), sub(P[n], P[p])) : P[n], rest: p ? mulQ(conj(R0[p]), R0[n]) : R0[n] };
  });
  // skirt helpers turn about the hip joints; at rest they do nothing
  for (const n of HELPERS) { const j = P[`UpperLeg.${n.at(-1)}`], h = list[at.Hips]; list.push({ name: n, parent: 'Hips', bindP: j, bindQ: [0, 0, 0, 1], offset: turn(conj(h.bindQ), sub(j, h.bindP)), rest: conj(R0.Hips) }); }
  return list;
}
function palm(n, P, y0) {
  const s = n.at(-1), a = unit(sub(P[`Middle2.${s}`], P[n])), frame = (a, s0) => { const k = dot(a, s0), b = unit([s0[0] - a[0] * k, s0[1] - a[1] * k, s0[2] - a[2] * k]); return fromAxes(a, b, cross(a, b)); };
  return mulQ(frame(a, sub(P[`Index2.${s}`], P[`Pinky2.${s}`])), conj(frame(y0, [0, 0, 1])));
}

// ---- what is worn over what
// hides, per body point: 1 covered, 2 would poke through, 4 cloth below may go, 8 beside an open edge.
// Triangles of the skin that no piece hides.
export function bareSkin(t, from, pieces) {
  const n = Math.max(...pieces.map(p => p.a.hides.length), 0), hide = new Uint8Array(n), out = new Uint8Array(n), seen = new Uint8Array(n);
  for (const p of pieces) { const h = p.a.hides; for (let i = 0; i < h.length; i++) { hide[i] |= h[i] & 1; out[i] |= h[i] >> 1 & 1; seen[i] |= h[i] & 8; } }
  for (let i = 0; i < n; i++) if (seen[i]) hide[i] = out[i] = 0;          // beside a neckline or cuff of any layer skin stays
  // but not inside trousers: a sweater's hem ends over them, and the skin kept there came through their seat.
  for (const p of pieces) if (p.layer === 1 && !p.skirt) { const h = p.a.hides; for (let i = 0; i < h.length; i++) if (h[i] & 1 && !(h[i] & 8)) hide[i] = 1; }
  const keep = []; for (let i = 0; i < t.length; i += 3) { const a = from[t[i]], b = from[t[i + 1]], c = from[t[i + 2]]; if (!(hide[a] && hide[b] && hide[c]) && !(out[a] || out[b] || out[c])) keep.push(t[i], t[i + 1], t[i + 2]); }
  return keep;
}
// Triangles of a piece that the pieces above it leave visible. Beside a neckline, a cuff or a hem it goes on under them, or a
// bent wrist would show skin between a sleeve and the shirt.
export function bareCloth(t, piece, above) {
  if (!above.length) return t;
  const { tie, tieWeight } = piece.a, n = tie.length / 4, gone = new Uint8Array(n), under = new Uint8Array(Math.max(...above.map(p => p.a.hides.length)));
  for (const { a: { hides } } of above) for (let i = 0; i < hides.length; i++) if ((hides[i] & 12) === 4) under[i] = 1;
  for (let i = 0; i < n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (under[tie[i * 4 + k]]) w += tieWeight[i * 4 + k]; gone[i] = w > 235; }
  const keep = []; for (let i = 0; i < t.length; i += 3) if (!(gone[t[i]] && gone[t[i + 1]] && gone[t[i + 2]])) keep.push(t[i], t[i + 1], t[i + 2]);
  return keep;
}
// Sleeves end round the forearm. Cloth that also follows the hand is torn open at the cuff as soon as the hand bends or turns,
// so what a sleeve gave to the hand and its fingers goes to the forearm, and a cuff that lay on the ball of the hand is drawn
// in to the width it has at the wrist. at: points of the piece, list: fitBones(). Changes the lists it gets.
export function cuffs(at, joints, weights, list) {
  const up = list.map(b => list.findIndex(o => o.name === b.parent)), wrist = list.map((b, i) => { while (i >= 0 && !/^Wrist/.test(list[i].name)) i = up[i]; return i; });
  const sides = new Map(), side = w => { if (!sides.has(w)) { const p = list[w].bindP, a = list[up[w]].bindP; sides.set(w, { p, along: unit(sub(p, a)), near: [], past: [] }); } return sides.get(w); };
  for (let i = 0; i < joints.length; i += 4) {
    let hand = 0, w = -1, slot = -1;
    for (let k = i; k < i + 4; k++) if (weights[k] && wrist[joints[k]] >= 0) { hand += weights[k]; w = wrist[joints[k]]; weights[k] = 0; slot = k; }
    if (!hand) continue;
    for (let k = i; k < i + 4; k++) if (weights[k] && joints[k] === up[w]) slot = k;
    joints[slot] = up[w]; weights[slot] += hand; side(w);
  }
  for (let w = 0; w < list.length; w++) if (/^Wrist/.test(list[w].name)) side(w);
  for (const [w, s] of sides) {
    for (let i = 0; i < at.length; i += 3) {
      let lead = i / 3 * 4; for (let k = lead + 1; k < i / 3 * 4 + 4; k++) if (weights[k] > weights[lead]) lead = k;
      if (joints[lead] !== up[w]) continue;
      const d = [at[i] - s.p[0], at[i + 1] - s.p[1], at[i + 2] - s.p[2]], t = dot(d, s.along), r = [d[0] - s.along[0] * t, d[1] - s.along[1] * t, d[2] - s.along[2] * t], l = Math.hypot(...r);
      if (t > -.035 && t < -.008) s.near.push(l); if (t > -.008) s.past.push([i, t, r, l]);
    }
    if (s.near.length < 8 || !s.past.length) continue; const most = s.near.sort((a, b) => a - b)[Math.floor(s.near.length * .8)];
    for (const [i, t, r, l] of s.past) { const k = Math.min(1, most / (l || 1)), e = t > 0 ? t * .5 : t; for (let c = 0; c < 3; c++) at[i + c] = s.p[c] + s.along[c] * e + r[c] * k; }
  }
}
// Trousers that reach the shoes lie on the instep. When the foot tilts up at each step the front of the hem has to rise with it, or the
// shoe comes through in a torn line. Points in front of the ankle follow the foot more the lower and the further forward they are.
export function hems(at, joints, weights, list) {
  const ease = x => (x = Math.min(1, Math.max(0, x))) * x * (3 - 2 * x);
  for (const [foot, { name, bindP: a }] of list.entries()) {
    if (!/^Foot/.test(name)) continue;
    const near = []; let low = 9;
    for (let i = 0; i < at.length; i += 3) if (at[i] * a[0] > 0 && at[i + 1] < a[1] + .06) { near.push(i); low = Math.min(low, at[i + 1]); }
    if (low > a[1] - .02) continue; // ends above the shoe
    for (const i of near) {
      const w = i / 3 * 4, share = Math.round(255 * .95 * ease((at[i + 2] - a[2] + .01) / .05) * ease((a[1] + .06 - at[i + 1]) / .06));
      let slot = w, least = w; for (let k = w; k < w + 4; k++) { if (weights[k] && joints[k] === foot) { slot = k; least = -1; break; } if (weights[k] < weights[least]) least = k; }
      const had = least < 0 ? weights[slot] : 0; if (least >= 0) slot = least;
      if (share <= had) continue;
      let rest = 0; for (let k = w; k < w + 4; k++) if (k !== slot) rest += weights[k];
      if (!rest) continue;
      let left = 255 - share, lead = -1; for (let k = w; k < w + 4; k++) if (k !== slot) { weights[k] = Math.floor(weights[k] * (255 - share) / rest); left -= weights[k]; if (lead < 0 || weights[k] > weights[lead]) lead = k; }
      weights[lead] += left; joints[slot] = foot; weights[slot] = share;
    }
  }
}
// Light that still reaches every body point after hair and clothes are on.
export function shadeOf(body, pieces) {
  const s = body.a.shade.slice(); for (const p of pieces) { const q = p.a.shade; for (let i = 0; i < q.length; i++) s[i] *= q[i]; } return s;
}

// The panels a garment was cut in, one number per point. uv is the flat pattern, so points joined by triangles share a panel.
export function panelsOf(count, ...lists) {
  const up = Int32Array.from({ length: count }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (const t of lists) if (t) for (let i = 0; i < t.length; i += 3) { const a = top(t[i]); up[top(t[i + 1])] = a; up[top(t[i + 2])] = a; }
  return up.map((_, i) => top(i));
}
