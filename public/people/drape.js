// A jacket on a seated person lies on top of the trousers. Its seated shape was draped on the reference body, so over thicker
// trousers, or on another build, the hem would sink into the lap. Here it is lifted out, once for every shape.
import { conj, turn } from './shape.js';

const CELL = .03, REACH = .06, GAP = .004, IRON = 5;          // metres: search grid, deepest hem that is lifted, air left between the layers; rounds of ironing
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, arc = (a, b) => { a = unit(a); b = unit(b); return unit([...cross(a, b), 1 + dot(a, b)]); };
const along = (a, u, k) => [a[0] + u[0] * k, a[1] + u[1] * k, a[2] + u[2] * k];

// The point of a triangle that is nearest to p
function nearest(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return b; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return along(a, ab, d1 / (d1 - d3));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return c; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return along(a, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 >= d3 && d5 >= d6) return along(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6)); const k = 1 / (va + vb + vc); return along(along(a, ab, vb * k), ac, vc * k);
}

// How every joint has moved since the modelled pose when the thighs point along `dirs` (left, right) and the calves hang down.
// Each is a turn and a shift; what is not a leg stays. Seated, the four skirt helpers go with the thighs (people.js skirts()).
export function seatedJoints(list, dirs) {
  const at = Object.fromEntries(list.map(b => [b.name, b])), legs = {};
  for (const [i, s] of ['L', 'R'].entries()) { const hip = at[`UpperLeg.${s}`].bindP, knee = at[`LowerLeg.${s}`].bindP, q = arc(sub(knee, hip), dirs.slice(i * 3, i * 3 + 3)), by = sub(hip, turn(q, hip)); legs[s] = { thigh: { q, by }, calf: { q: [0, 0, 0, 1], by: sub(along(by, turn(q, knee), 1), knee) } }; }
  return list.map(({ name: n }) => { const l = legs[n.at(-1)]; return !l ? null : /^(UpperLeg|Skirt)/.test(n) ? l.thigh : /^(LowerLeg|Foot|Toe)/.test(n) ? l.calf : null; });
}
function posed({ position: p, joints: j, weights: w }, moves, delta) {
  const out = new Float32Array(p.length);
  for (let i = 0; i < p.length / 3; i++) {
    const v = [0, 1, 2].map(c => p[i * 3 + c] + (delta ? delta[i * 3 + c] : 0)); let sum = 0;
    for (let k = i * 4; k < i * 4 + 4; k++) if (w[k]) { const m = moves[j[k]], x = m ? along(turn(m.q, v), m.by, 1) : v; for (let c = 0; c < 3; c++) out[i * 3 + c] += x[c] * w[k]; sum += w[k]; }
    for (let c = 0; c < 3; c++) out[i * 3 + c] /= sum || 1;
  }
  return out;
}

// upper: { position, joints, weights, index, weld } of the jacket, delta: what sitting adds to it, changed in place. lowers: the
// same of what is worn under it. short: a jacket that ends at the hips. A chair may be lower or higher than the one of the draping, so two heights of the knees are
// looked at. Returns how many points were lifted, and how many of them still had to move in the last round.
export function lift(upper, delta, lowers, list, dirs, short = false) {
  if (short) { // the front of a short jacket was draped into sharp folds: turned with the thighs instead, it lies as flat as it hangs
    const z = list.find(b => b.name === 'Hips').bindP[2]; for (let i = 0; i < delta.length; i += 3) { const k = Math.min(1, Math.max(0, (upper.position[i + 2] - z + .01) / .07)), w = 1 - k * k * (3 - 2 * k); for (let c = 0; c < 3; c++) delta[i + c] *= w; }
  }
  const seam = upper.weld || Uint32Array.from({ length: delta.length / 3 }, (_, i) => i), flat = dirs.map((x, i) => (i % 3 === 1 ? x - .22 : x)), done = new Set(); let last = 0; if (short) once(upper, delta, null, list, dirs, seam, IRON);
  for (const [d, smooth] of [[dirs, 6], [flat, 4], [dirs, 2], [flat, 0], [dirs, 0]]) { const up = once(upper, delta, lowers, list, d, seam, smooth); last = up.length; for (const g of up) done.add(g); }
  return [done.size, last];
}
function once(upper, delta, lowers, list, dirs, seam, smooth) {
  const moves = seatedJoints(list, dirs), up = posed(upper, moves, delta), grid = new Map(), tris = [], key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, cell = x => Math.floor(x / CELL);
  // only what lies near the lap: the skirt of the jacket, and its front down from a hand above the hips
  const lap = list.map(b => /^(Hips|Abdomen|Torso)$/.test(b.name)), waist = list.find(b => b.name === 'UpperLeg.L').bindP[1] + .14, legs = ({ joints: j, weights: w }, i) => { let s = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (moves[j[k]] || lap[j[k]] && up[i * 3 + 1] < waist) s += w[k]; return s; };
  const low = [9, 9, 9], high = [-9, -9, -9], mine = []; for (let i = 0; i < up.length / 3; i++) if (legs(upper, i) > 200) { mine.push(i); for (let c = 0; c < 3; c++) { low[c] = Math.min(low[c], up[i * 3 + c] - REACH); high[c] = Math.max(high[c], up[i * 3 + c] + REACH); } }
  for (const l of lowers || []) {
    const q = posed(l, moves), P = i => [q[i * 3], q[i * 3 + 1], q[i * 3 + 2]];
    for (let t = 0; t < l.index.length; t += 3) {
      const a = P(l.index[t]); if (a.some((x, c) => x < low[c] || x > high[c])) continue; const b = P(l.index[t + 1]), d = P(l.index[t + 2]), n = tris.push([a, b, d, unit(cross(sub(b, a), sub(d, a)))]) - 1;
      const m = [0, 1, 2].map(c => cell((a[c] + b[c] + d[c]) / 3)), k = key(...m); if (grid.has(k)) grid.get(k).push(n); else grid.set(k, [n]);
    }
  }
  const n = seam.reduce((m, x) => Math.max(m, x), 0) + 1, push = new Float32Array(n * 3), free = new Uint8Array(n), lifted = [];          // points on a seam are one point
  if (!lowers) iron(up, mine, seam, upper.index, push, smooth); else for (const i of mine) {
    const g = seam[i]; if (free[g]) continue; free[g] = 1; const p = [up[i * 3], up[i * 3 + 1], up[i * 3 + 2]], [x, y, z] = p.map(cell); let best = REACH, to = null, out = null, deep = 0;
    for (let a = x - 2; a <= x + 2; a++) for (let b = y - 2; b <= y + 2; b++) for (let c = z - 2; c <= z + 2; c++) for (const t of grid.get(key(a, b, c)) || []) { const T = tris[t], q = nearest(p, T[0], T[1], T[2]), d = Math.hypot(...sub(q, p)); if (d < best) { best = d; to = q; out = T[3]; deep = dot(sub(q, p), out); } }
    if (!to || deep <= -GAP + 1e-4) continue; for (let c = 0; c < 3; c++) push[g * 3 + c] = to[c] + out[c] * GAP - p[c]; lifted.push(g);
  }
  if (lowers && !lifted.length) return lifted;
  // the cloth beside a lifted point comes along, so that no crease is torn into the hem
  const sum = new Float32Array(n * 3), near = new Uint16Array(n), kept = push.slice(), long = (a, g) => Math.hypot(a[g * 3], a[g * 3 + 1], a[g * 3 + 2]), { index } = upper;
  if (lowers) for (let r = 0; r < smooth; r++) {
    sum.fill(0); near.fill(0);
    for (let i = 0; i < index.length; i++) { const a = seam[index[i]], b = seam[index[i % 3 === 2 ? i - 2 : i + 1]]; for (let c = 0; c < 3; c++) { sum[a * 3 + c] += push[b * 3 + c]; sum[b * 3 + c] += push[a * 3 + c]; } near[a]++; near[b]++; }
    for (let g = 0; g < n; g++) { if (!free[g] || !near[g]) continue; const was = long(kept, g), k = long(sum, g) / near[g]; for (let c = 0; c < 3; c++) push[g * 3 + c] = k > was ? sum[g * 3 + c] / near[g] : kept[g * 3 + c]; }
  }
  // back into the modelled pose, through the joint that holds the point most
  for (const i of mine) {
    const g = seam[i]; let b = i * 4; for (let k = b + 1; k < i * 4 + 4; k++) if (upper.weights[k] > upper.weights[b]) b = k;
    const m = moves[upper.joints[b]], d = [push[g * 3], push[g * 3 + 1], push[g * 3 + 2]], v = m ? turn(conj(m.q), d) : d; for (let c = 0; c < 3; c++) delta[i * 3 + c] += v[c];
  }
  return lifted;
}

// The hem of a draped jacket can lie in small sharp folds, which look torn once it is drawn. Points move towards their
// neighbours; those on the edge of the cloth only along that edge, so it keeps its length.
function iron(up, mine, seam, index, push, rounds) {
  const n = push.length / 3, at = new Float32Array(n * 3), was = new Float32Array(n * 3), here = new Uint8Array(n), seen = new Map(); for (let i = 0; i < seam.length; i++) for (let c = 0; c < 3; c++) at[seam[i] * 3 + c] = up[i * 3 + c];
  was.set(at); for (const i of mine) here[seam[i]] = 1;
  for (let i = 0; i < index.length; i++) { const a = seam[index[i]], b = seam[index[i % 3 === 2 ? i - 2 : i + 1]], k = a < b ? a * n + b : b * n + a; if (a !== b && (here[a] || here[b])) seen.set(k, (seen.get(k) || 0) + 1); }
  const edge = new Uint8Array(n), pairs = [...seen].map(([k, count]) => { const a = Math.floor(k / n), b = k % n; if (count === 1) edge[a] = edge[b] = 1; return [a, b, count === 1]; }), sum = new Float32Array(n * 3), near = new Uint16Array(n);
  for (let r = 0; r < rounds; r++) {
    sum.fill(0); near.fill(0);
    for (const [a, b, rim] of pairs) { if (rim || !edge[a]) { for (let c = 0; c < 3; c++) sum[a * 3 + c] += at[b * 3 + c]; near[a]++; } if (rim || !edge[b]) { for (let c = 0; c < 3; c++) sum[b * 3 + c] += at[a * 3 + c]; near[b]++; } }
    for (let g = 0; g < n; g++) if (here[g] && near[g]) for (let c = 0; c < 3; c++) at[g * 3 + c] += .7 * (sum[g * 3 + c] / near[g] - at[g * 3 + c]);
  }
  for (let i = 0; i < push.length; i++) push[i] = at[i] - was[i];
}
