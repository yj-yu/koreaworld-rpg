// What becomes of one chain: at each station a width and a shift to the right, or null when it stays as it is.
import { placeAt, stationsOf } from './chains.mjs';
import { shiftAt } from './nodes.mjs';
import { sections, smoothLine, steadyWidths } from './section.mjs';

const { abs, max, min, round } = Math;
const SHOWN = 6;         // stations that must show the whole carriageway
const SHARE = .35;       // of the chain, for a short one
const SAME_W = .9;       // a width this close to the drawn one stays
const FAR = 8;           // a line farther off than this is another road

// ctx: { claims, nodeNear(x, z), pinned(x, z): a point that stays, held(x, z): a place where nothing changes, free, why }
export function planChain(ch, { claims, nodeNear, pinned, held, free, why, strict }) {
  const S = stationsOf(ch), rows = sections(ch, S, claims).map(r => r && abs(r[1]) > FAR ? null : r), shown = rows.filter(Boolean).length;
  if (shown < min(SHOWN, 2 + S.length * SHARE) || shown < 2) return null;
  const at = S.map(s => placeAt(ch, s)), quiet = at.map(([x, z]) => held(x, z)), still = at.map(([x, z], k) => quiet[k] || pinned(x, z)), node = at.map(([x, z]) => nodeNear(x, z));
  quiet.forEach((q, k) => { if (q) rows[k] = [ch.w, 0]; });
  const W = steadyWidths(ch.w, rows, node, quiet);
  // Room on both sides, measured from today's axis.
  const half = ch.w / 2, reach = k => W[k] / 2 + abs(rows[k]?.[1] ?? 0);
  const right = at.map((p, k) => free(p, half, 1, max(half, reach(k)), ch, why, strict)), left = at.map((p, k) => free(p, half, -1, max(half, reach(k)), ch, why, strict));
  // A stretch is as wide as its narrowest tenth allows, and never narrower than it was because of a wall.
  for (let a = 0; a < W.length;) {
    let b = a; while (b < W.length && W[b] === W[a]) b++;
    const fit = right.slice(a, b).map((r, k) => r + left[a + k]).sort((x, y) => x - y)[Math.floor((b - a) * .1)];
    let w = min(W[a], max(fit, min(W[a], ch.w)));
    if (abs(w - ch.w) < SAME_W) w = ch.w;
    W.fill(round(w * 10) / 10, a, b); a = b;
  }
  quiet.forEach((q, k) => { if (q) W[k] = ch.w; });
  const lo = W.map((w, k) => min(0, w / 2 - left[k])), hi = W.map((w, k) => max(0, right[k] - w / 2));
  const C = smoothLine(rows, lo, hi, still);
  if (!W.some(w => w !== ch.w) && !C.some(c => abs(c) >= .3)) return null;
  return { S, W, C, shown: rows };
}

// Chains that would now lie on another street beside them where they did not before.
export function crowded(plans, index) {
  const out = new Set();
  for (const [ch, plan] of plans) {
    let bad = 0;
    plan.S.forEach((s, k) => {
      const [x, z, ux, uz] = placeAt(ch, s), c = plan.C[k], X = x - uz * c, Z = z + ux * c;
      for (const e of index.near(x, z, 32)) {
        if (e.ch === ch || e.ch.c > 3 || abs(e.ux * ux + e.uz * uz) < .95) continue;
        const dx = x - e.ax, dz = z - e.az, t = dx * e.ux + dz * e.uz; if (t < 0 || t > e.l) continue;
        const q = plans.get(e.ch), a = q ? shiftAt(q, e.s + t) : 0, w = q ? q.W[nearest(q.S, e.s + t)] : e.ch.w, was = abs(dz * e.ux - dx * e.uz);
        const now = abs((Z - e.az) * e.ux - (X - e.ax) * e.uz - a);
        if (was > 1.5 && now < (w + plan.W[k]) / 2 - 1 && !(was < (e.ch.w + ch.w) / 2 - 1)) { bad++; return; }
      }
    });
    if (bad > 1) out.add(ch);
  }
  return out;
}
const nearest = (S, s) => { let k = Math.round(s / (S[1] - S[0] || 1)); return max(0, min(S.length - 1, k)); };

// Some streets are in the address map twice, two lines a few metres apart. Of such a pair only the one with more lanes is
// fitted: the other keeps its place under it.
export function doubled(plans, index, claims) {
  const out = new Set();
  for (const [ch, plan] of plans) {
    const over = new Map();
    for (const s of plan.S) {
      const [x, z, ux, uz] = placeAt(ch, s), seen = new Set();
      for (const e of index.near(x, z, 16)) {
        if (e.ch === ch || seen.has(e.ch) || !plans.has(e.ch) || abs(e.ux * ux + e.uz * uz) < .95) continue;
        const dx = x - e.ax, dz = z - e.az, t = dx * e.ux + dz * e.uz; if (t < 0 || t > e.l) continue;
        if (abs(dz * e.ux - dx * e.uz) < (e.ch.w + ch.w) / 2 - 2) { seen.add(e.ch); over.set(e.ch, (over.get(e.ch) || 0) + 1); }
      }
    }
    for (const [other, n] of over) if (n * 2 > plan.S.length && !out.has(other) && weight(claims, other) >= weight(claims, ch)) { out.add(ch); break; }
  }
  return out;
}
const weight = (claims, ch) => claims.get(ch).length + ch.L / 1e6;
