// A jacket on a seated person lies on top of the trousers. Its seated shape was draped on the reference body, so over thicker
// trousers, or on another build, the hem would sink into the lap. Here it is lifted out, once for every shape.
import { conj, turn } from './shape.js';

const CELL = .03, REACH = .06, GAP = .004, IRON = 5;          // metres: search grid, deepest hem that is lifted, air left between the layers; rounds of ironing
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const far = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); };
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
  const out = new Float32Array(p.length), M = moves.map(m => m && [...turn(m.q, [1, 0, 0]), ...turn(m.q, [0, 1, 0]), ...turn(m.q, [0, 0, 1]), ...m.by]);
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] + (delta ? delta[i] : 0), y = p[i + 1] + (delta ? delta[i + 1] : 0), z = p[i + 2] + (delta ? delta[i + 2] : 0); let a = 0, b = 0, c = 0, sum = 0;
    for (let k = i / 3 * 4, e = k + 4; k < e; k++) {
      const v = w[k]; if (!v) continue; sum += v; const m = M[j[k]]; if (!m) { a += x * v; b += y * v; c += z * v; continue; }
      a += (m[0] * x + m[3] * y + m[6] * z + m[9]) * v; b += (m[1] * x + m[4] * y + m[7] * z + m[10]) * v; c += (m[2] * x + m[5] * y + m[8] * z + m[11]) * v;
    }
    sum ||= 1; out[i] = a / sum; out[i + 1] = b / sum; out[i + 2] = c / sum;
  }
  return out;
}

// A seated shape was draped over thighs of the reference length. On a longer leg the cloth that bends around the knee hung on points
// further up and came too short, so the knee stood out of a skirt. Here each point goes as far along the thigh as the leg is longer.
// was: positions of the cloth and of the joints (three numbers each, in the order of `list`) on the reference body.
const KNEE = 1.3;               // the knee itself grows with the leg and stands further out still
export function lengthen(upper, delta, was, list) {
  const at = n => list.findIndex(b => b.name === n), legs = ['L', 'R'].map(s => {
    const h = at(`UpperLeg.${s}`), k = at(`LowerLeg.${s}`), h1 = list[h].bindP, h0 = Array.from(was.joints.slice(h * 3, h * 3 + 3)), a = sub(list[k].bindP, h1), b = sub(Array.from(was.joints.slice(k * 3, k * 3 + 3)), h0);
    return { h0, h1, u0: unit(b), u1: unit(a), from: Math.hypot(...b), more: (Math.hypot(...a) - Math.hypot(...b)) * KNEE };
  }), side = list.map(b => (/^(UpperLeg|Skirt)/.test(b.name) ? 'LR'.indexOf(b.name.at(-1)) : -1));
  if (legs.every(l => l.more < .002)) return;          // on shorter legs the cloth is long enough as it is
  for (let i = 0; i < delta.length; i += 3) {
    const w = [0, 0]; for (let k = i / 3 * 4, e = k + 4; k < e; k++) { const s = side[upper.joints[k]]; if (s >= 0) w[s] += upper.weights[k] / 255; }
    const add = [0, 0, 0]; for (let s = 0; s < 2; s++) if (w[s]) {
      const { h0, h1, u0, u1, from, more } = legs[s]; let a0 = 0, a1 = 0; for (let c = 0; c < 3; c++) { a0 += (was.position[i + c] + delta[i + c] - h0[c]) * u0[c]; a1 += (upper.position[i + c] + delta[i + c] - h1[c]) * u1[c]; }
      const t = Math.min(1, Math.max(0, a0 / from)), k = (a0 + more * t - a1) * Math.min(1, t * 4) * w[s]; for (let c = 0; c < 3; c++) add[c] += u1[c] * k;
    }
    for (let c = 0; c < 3; c++) delta[i + c] += add[c];
  }
}

// upper: { position, joints, weights, index, weld } of the jacket, delta: what sitting adds to it, changed in place. lowers: the
// same of what is worn under it. short: a jacket that ends at the hips. A chair may be lower or higher than the one of the draping, so two heights of the knees are
// looked at. trunk: also lift what lies on the belly; the band of a skirt stays at the waist. Returns how many points were lifted, and how many of them still had to move in the last round.
export function lift(...a) { const work = lifting(...a); for (;;) { const { done, value } = work.next(); if (done) return value; } }
// the same in steps, so that a frame can be drawn in between
export function* lifting(upper, delta, lowers, list, dirs, { short = false, gap = GAP, trunk = true } = {}) {
  if (short) { // the front of a short jacket was draped into sharp folds: turned with the thighs instead, it lies as flat as it hangs
    const z = list.find(b => b.name === 'Hips').bindP[2]; for (let i = 0; i < delta.length; i += 3) { const k = Math.min(1, Math.max(0, (upper.position[i + 2] - z + .01) / .07)), w = 1 - k * k * (3 - 2 * k); for (let c = 0; c < 3; c++) delta[i + c] *= w; }
  }
  const seam = upper.weld || Uint32Array.from({ length: delta.length / 3 }, (_, i) => i), flat = dirs.map((x, i) => (i % 3 === 1 ? x - .22 : x)), done = new Set(), laid = new Map(), away = new Uint8Array(delta.length / 3); let last = 0; if (short) once(upper, delta, null, list, dirs, seam, IRON);
  for (const [d, smooth] of [[dirs, 6], [flat, 4], [dirs, 2], [flat, 0], [dirs, 0]]) { const up = once(upper, delta, lowers, list, d, seam, smooth, { gap, trunk, laid, away }); last = up.length; for (const g of up) done.add(g); yield; }
  return [done.size, last];
}
const NONE = [], key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, cell = x => Math.floor(x / CELL);
const NEAR = [0, 1, -1, 2, -2], apart = (o, x, p) => (o > 0 ? (x + o) * CELL - p : o < 0 ? p - (x + o + 1) * CELL : 0); // cells around a point, nearest first, and how far their edge is
const UNDER = -.35;
// The nearest triangle within reach of a point in cell x, y, z. over: leave out what faces away from it. deep: how far inside the point is.
function closest(p, x, y, z, grid, wide, over = null) {
  let best = REACH, to = null, out = null;
  for (const a of NEAR) for (const b of NEAR) for (const c of NEAR) {
    const u = apart(a, x, p[0]), v = apart(b, y, p[1]), w = apart(c, z, p[2]), r = best + wide; if (u * u + v * v + w * w >= r * r) continue;
    for (const T of grid.get(key(x + a, y + b, z + c)) || NONE) {
      if (far(p, T[4]) - T[5] >= best) continue; T[3] ||= unit(cross(sub(T[1], T[0]), sub(T[2], T[0]))); if (over && dot(T[3], over) < UNDER) continue;
      const q = nearest(p, T[0], T[1], T[2]), d = far(q, p); if (d < best) { best = d; to = q; out = T[3]; }
    }
  }
  return to && { best, to, out, deep: dot(sub(to, p), out) };
}
function once(upper, delta, lowers, list, dirs, seam, smooth, { gap = GAP, trunk = true, laid = null, away = null } = {}) {
  const moves = seatedJoints(list, dirs), up = posed(upper, moves, delta); let grid = new Map();
  // only what lies near the lap: the skirt of the jacket, and its front down from a hand above the hips
  const lap = list.map(b => trunk && /^(Hips|Abdomen|Torso)$/.test(b.name)), arm = list.map(b => /^(UpperArm|LowerArm|Wrist|Thumb|Index|Middle|Ring|Pinky)/.test(b.name)), waist = list.find(b => b.name === 'UpperLeg.L').bindP[1] + .14, legs = ({ joints: j, weights: w }, i) => { let s = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (moves[j[k]] || lap[j[k]] && up[i * 3 + 1] < waist) s += w[k]; return s; };
  const low = [9, 9, 9], high = [-9, -9, -9], mine = []; for (let i = 0; i < up.length / 3; i++) if (legs(upper, i) > 200) { mine.push(i); for (let c = 0; c < 3; c++) { low[c] = Math.min(low[c], up[i * 3 + c] - REACH * 1.5); high[c] = Math.max(high[c], up[i * 3 + c] + REACH * 1.5); } }
  const known = lowers && laid.get(dirs); if (known) grid = known; else for (const l of lowers || []) {      // what lies below stays where it is, so every pose of it is sorted once
    const q = posed(l, moves), P = i => [q[i * 3], q[i * 3 + 1], q[i * 3 + 2]];
    for (let t = 0; t < l.index.length; t += 3) {
      const v = l.index[t] * 3; if (arm[l.joints[l.index[t] * 4]] || q[v] < low[0] || q[v] > high[0] || q[v + 1] < low[1] || q[v + 1] > high[1] || q[v + 2] < low[2] || q[v + 2] > high[2]) continue; const a = P(l.index[t]), b = P(l.index[t + 1]), d = P(l.index[t + 2]), mid = [(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3, (a[2] + b[2] + d[2]) / 3], T = [a, b, d, null, mid, Math.max(far(mid, a), far(mid, b), far(mid, d))];
      const k = key(cell(mid[0]), cell(mid[1]), cell(mid[2])); if (grid.has(k)) grid.get(k).push(T); else grid.set(k, [T]); grid.wide = Math.max(grid.wide || 0, T[5]);
    }
  }
  if (lowers) laid.set(dirs, grid);
  const n = seam.reduce((m, x) => Math.max(m, x), 0) + 1, push = new Float32Array(n * 3), free = new Uint8Array(n), lifted = [];          // points on a seam are one point
  // the front of a garment leaves a leg at the top, a side or the shin, never on its underside
  const hips = list.find(b => b.name === 'UpperLeg.L').bindP[2], d = unit([0, 1, 2].map(c => dirs[c] + dirs[c + 3])), over = unit(along([0, 1, 0], d, .5));
  const wide = grid.wide || 0;
  if (!lowers) iron(up, mine, seam, upper.index, push, smooth); else for (const i of mine) {
    const g = seam[i]; if (free[g]) continue; free[g] = 1; if (away?.[g]) continue; const p = [up[i * 3], up[i * 3 + 1], up[i * 3 + 2]], [x, y, z] = p.map(cell);
    let hit = closest(p, x, y, z, grid, wide); if (hit && hit.deep > 0 && upper.position[i * 3 + 2] > hips && dot(hit.out, over) < UNDER) hit = closest(p, x, y, z, grid, wide, over);
    if (away && smooth < 6 && (!hit || hit.deep < 0 && hit.best > .03)) away[g] = 1; if (!hit || hit.deep <= -gap + 1e-4 || !trunk && hit.best > .012 && hit.deep < hit.best * .8) continue; // the last: beside a crease, where the side is a guess
    for (let c = 0; c < 3; c++) push[g * 3 + c] = hit.to[c] + hit.out[c] * gap - p[c]; lifted.push(g);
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
  const held = new Map();                                                  // both sides of a seam go through the same joint, or it would open
  for (const i of mine) {
    const g = seam[i]; if (!held.has(g)) { let b = i * 4; for (let k = b + 1; k < i * 4 + 4; k++) if (upper.weights[k] > upper.weights[b]) b = k; held.set(g, upper.joints[b]); }
    const m = moves[held.get(g)], d = [push[g * 3], push[g * 3 + 1], push[g * 3 + 2]], v = m ? turn(conj(m.q), d) : d; for (let c = 0; c < 3; c++) delta[i * 3 + c] += v[c];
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

// A skirt or a long coat on somebody lying down does not keep its bell: it comes to rest on the legs and spreads on the ground beside them.
// The legs are taken as they stand, seen from the front, as a map of heights. Returns what lying adds to every point.
// over: how much higher a coat lies than the skirt or trousers under it. Its sleeves stay with the arms.
const SQUARE = .025, SLOPE = 1.3, LOOSE = .02, FOLDS = .08, GROUND = .13, ARM = 64; // metres: squares of the map, air over the skin, from the hip joint to the ground behind; how steeply cloth falls from a leg, what is left of its folds; from a quarter of its weight (of 255) on a point goes with the arm
export function resting({ position: q, joints: own, weights }, { position: v, joints }, list, over = 0) {
  const at = n => list.find(b => b.name === n).bindP, [, y0, z0] = at('UpperLeg.L'), top = y0 + .12, other = list.map(b => /Arm|Hand|Wrist|Thumb|Index|Middle|Ring|Pinky|Finger|Foot|Toe/.test(b.name)); // toes point forwards here, not up
  const W = 64, H = Math.ceil((top + .2) / SQUARE), map = new Float32Array(W * H).fill(-GROUND), out = new Float32Array(q.length), col = x => x / SQUARE + W / 2, row = y => (top - y) / SQUARE;
  for (let i = 0; i < v.length; i += 3) { const r = Math.round(row(v[i + 1])), c = Math.round(col(v[i])); if (r >= 0 && r < H && c >= 0 && c < W && !other[joints[i / 3 * 4]]) map[r * W + c] = Math.max(map[r * W + c], v[i + 2] - z0 + LOOSE); }
  const fall = SLOPE * SQUARE, pass = (i, j) => { map[i] = Math.max(map[i], map[j] - fall); };                   // cloth hangs from every high point to all sides
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { if (c) pass(r * W + c, r * W + c - 1); if (r) pass(r * W + c, r * W + c - W); }
  for (let r = H - 1; r >= 0; r--) for (let c = W - 1; c >= 0; c--) { if (c < W - 1) pass(r * W + c, r * W + c + 1); if (r < H - 1) pass(r * W + c, r * W + c + W); }
  for (let n = 0, from; n < 2; n++) { from = map.slice(); for (let r = 1; r < H - 1; r++) for (let c = 1; c < W - 1; c++) { let sum = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) sum += from[(r + a) * W + c + b]; map[r * W + c] = sum / 9; } } // no steps from square to square
  const clamp = (x, m) => Math.min(m, Math.max(0, x));
  for (let i = 0; i < q.length; i += 3) {
    const k = clamp((top - q[i + 1]) / .15, 1); if (!k) continue; let arm = 0; if (over) for (let j = i / 3 * 4, e = j + 4; j < e; j++) if (other[own[j]]) arm += weights[j]; if (arm > ARM) continue; const x = clamp(col(q[i]), W - 1.001), y = clamp(row(q[i + 1]), H - 1.001), c = Math.floor(x), r = Math.floor(y), a = x - c, b = y - r, m = r * W + c;
    const high = (map[m] * (1 - a) + map[m + 1] * a) * (1 - b) + (map[m + W] * (1 - a) + map[m + W + 1] * a) * b + over, z = q[i + 2] - z0, low = -GROUND - over / 3, to = z > high ? high + (z - high) * FOLDS : z < low ? low + (z - low) * FOLDS : z;
    out[i + 2] = (to - z) * k * k * (3 - 2 * k);
  }
  return out;
}
