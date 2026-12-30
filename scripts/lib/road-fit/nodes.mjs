// Where the points shared by several roads go. Each fitted chain wants a shared point moved across its own line by its own
// shift. At a crossing both wishes can be met, on a bend they are averaged. Roads that are not fitted follow with their ends.
import { keyOf, placeAt } from './chains.mjs';

const { abs, max, min, hypot } = Math;
const FOLLOW = 30;   // metres over which a road that is not fitted comes back to its old line
const ALONG = 25;    // and over which a fitted one takes up what a shared point moved along it
const MOST = 9;      // no point goes farther than this

// Shift of a plan at s metres.
export function shiftAt({ S, C }, s) {
  let a = 0, b = S.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; }
  return C[a] + (C[b] - C[a]) * max(0, min(1, (s - S[a]) / (S[b] - S[a] || 1)));
}

// Least squares: the move whose part across each line is that line's shift, and the shortest of those.
export function solve(wishes) {
  let a = 1e-3, b = 0, c = 1e-3, p = 0, q = 0;
  for (const [nx, nz, s] of wishes) { a += nx * nx; b += nx * nz; c += nz * nz; p += nx * s; q += nz * s; }
  const det = a * c - b * b; let x = (p * c - q * b) / det, z = (q * a - p * b) / det;
  const l = hypot(x, z); if (l > MOST) { x *= MOST / l; z *= MOST / l; }
  return [x, z];
}

// plans: Map chain -> plan. index: pieces of all chains. pinned: keys of points that stay. ends: end points of every ground record.
export function movePoints(plans, index, pinned, ends) {
  const wish = new Map(), add = (k, w) => { const l = wish.get(k); if (l) l.push(w); else wish.set(k, [w]); };
  const across = (ch, plan, s) => { const [, , ux, uz] = placeAt(ch, s); return [-uz, ux, shiftAt(plan, s)]; };
  for (const [ch, plan] of plans) ch.P.forEach(([x, z], i) => add(keyOf(x, z), across(ch, plan, ch.S[i])));
  // An end that stops on the asphalt of a fitted road without a point of its own there.
  for (const [k, x, z, ux, uz] of ends) {
    if (wish.has(k)) continue;
    let best = Infinity, hit;
    for (const e of index.near(x, z, 16)) {
      const plan = plans.get(e.ch); if (!plan) continue;
      const dx = x - e.ax, dz = z - e.az, t = dx * e.ux + dz * e.uz; if (t < -.5 || t > e.l + .5) continue;
      const d = abs(dz * e.ux - dx * e.uz);
      if (d < best && (d < .7 || d < e.ch.w / 2 && abs(e.ux * ux + e.uz * uz) < .8)) { best = d; hit = [e.ch, plan, e.s + t]; }
    }
    if (hit) add(k, across(...hit));
  }
  const moves = new Map();
  for (const [k, w] of wish) moves.set(k, pinned.has(k) ? [0, 0] : solve(w));
  return moves;
}

// The move at any place of a fitted chain: its shift, and near a shared point what that point does besides.
export function chainMove(ch, plan, moves) {
  const own = ch.P.map(([x, z], i) => {
    const m = moves.get(keyOf(x, z)); if (!m) return null;
    const [, , ux, uz] = placeAt(ch, ch.S[i]), c = shiftAt(plan, ch.S[i]), e = [m[0] + uz * c, m[1] - ux * c];
    return hypot(...e) > .05 ? [ch.S[i], ...e] : null;
  }).filter(Boolean);
  return s => {
    const [, , ux, uz] = placeAt(ch, s), c = shiftAt(plan, s); let x = -uz * c, z = ux * c, near = ALONG, e = null;
    for (const o of own) { const d = abs(o[0] - s); if (d < near) { near = d; e = o; } }
    if (e) { const f = 1 - near / ALONG; x += e[1] * f; z += e[2] * f; }
    return [x, z];
  };
}

// How far each point of a road that is not fitted goes: with its shared points, and back to its old line over FOLLOW metres.
function trail(p, moves) {
  const n = p.length / 2, S = [0], held = [];
  for (let i = 1; i < n; i++) S.push(S[i - 1] + hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]));
  for (let i = 0; i < n; i++) { const m = moves.get(keyOf(p[2 * i], p[2 * i + 1])); if (m) held.push([S[i], m]); }
  if (!held.some(([, m]) => hypot(...m) > .05)) return null;
  const at = s => { // between two shared points from one to the other, past the last back to nothing
    let a = null, b = null; for (const h of held) if (h[0] <= s) a = h; else { b = h; break; }
    const gap = a && b ? b[0] - a[0] : Infinity, fa = a ? max(0, 1 - (s - a[0]) / min(gap, FOLLOW)) : 0, fb = b ? max(0, 1 - (b[0] - s) / min(gap, FOLLOW)) : 0;
    return [0, 1].map(q => (a ? a[1][q] * fa : 0) + (b ? b[1][q] * fb : 0));
  };
  return { n, S, held, at };
}

// Points of such a road where others end, or where it ends itself, go along, so the next road learns of it. meets: keys of all ends.
export function passOn(p, moves, meets, pinned) {
  const t = trail(p, moves); let news = 0; if (!t) return 0;
  for (let i = 0; i < t.n; i++) {
    const k = keyOf(p[2 * i], p[2 * i + 1]); if (moves.has(k) || !meets.has(k)) continue;
    const m = pinned.has(k) ? [0, 0] : t.at(t.S[i]);
    if (pinned.has(k) || hypot(...m) > .3) { moves.set(k, m); news++; }
  }
  return news;
}

// Its new line, or null when nothing moves. An end that no move was found for stays where it is.
export function followed(p, moves) {
  const t = trail(p, moves); if (!t) return null;
  const { n, S, held, at } = t, L = S[n - 1];
  for (const [s, i] of [[0, 0], [L, n - 1]]) if (!moves.has(keyOf(p[2 * i], p[2 * i + 1]))) { held.push([s, [0, 0]]); held.sort((a, b) => a[0] - b[0]); }
  const stops = [...S]; for (const [s] of held) for (const q of [s - FOLLOW, s + FOLLOW]) if (q > 2 && q < L - 2 && !stops.some(v => abs(v - q) < 2)) stops.push(q);
  stops.sort((a, b) => a - b);
  const out = []; let i = 1;
  for (const s of stops) {
    while (i < n - 1 && S[i] < s) i++;
    const l = S[i] - S[i - 1] || 1, f = max(0, min(1, (s - S[i - 1]) / l)), [dx, dz] = at(s);
    out.push(p[2 * i - 2] + (p[2 * i] - p[2 * i - 2]) * f + dx, p[2 * i - 1] + (p[2 * i + 1] - p[2 * i - 1]) * f + dz);
  }
  return out;
}

// Metres along a chain at which other roads cross it or come up to its line, whether or not they share a point with it.
const REACH = 3;
export function meetings(ch, index) {
  const out = [], step = 16;
  for (let i = 1; i < ch.P.length; i++) {
    const [ax, az] = ch.P[i - 1], l = ch.S[i] - ch.S[i - 1], ux = (ch.P[i][0] - ax) / l, uz = (ch.P[i][1] - az) / l, seen = new Set();
    for (let s = 0; s <= l + step; s += step) for (const e of index.near(ax + ux * min(s, l), az + uz * min(s, l), step)) {
      if (e.ch === ch || e.ch.c > 4 || seen.has(e)) continue; seen.add(e);
      const det = ux * e.uz - uz * e.ux; if (abs(det) < .3) continue;
      const dx = e.ax - ax, dz = e.az - az, t = (dx * e.uz - dz * e.ux) / det, q = (dx * uz - dz * ux) / det;
      if (t > -REACH && t < l + REACH && q > -REACH && q < e.l + REACH) out.push(max(0, min(ch.L, ch.S[i - 1] + t)));
    }
  }
  return out.sort((a, b) => a - b).filter((s, i, a) => !i || s - a[i - 1] > 1);
}
